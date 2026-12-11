/* Kho DIY vault: mã hóa dữ liệu ẩn. Dùng chung cho trang (window.KhoVault) và công cụ Node.
   - Khóa dữ liệu (DEK): AES-256-GCM ngẫu nhiên. Mọi dữ liệu ẩn mã hóa bằng khóa này.
   - Ngăn mật khẩu: DEK được khóa bằng khóa sinh từ mật khẩu (PBKDF2-SHA256, 600.000 vòng).
   - Ngăn bộ quét: DEK được khóa bằng khóa công khai RSA-OAEP của bộ quét; khóa riêng chỉ nằm
     trong thư mục dự án riêng tư của chủ sở hữu.
   - Khóa GitHub để lưu từ web: mã hóa bằng DEK. */
(function (root) {
  'use strict';
  const subtle = (root.crypto || globalThis.crypto).subtle;
  const rand = n => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));
  const ITER = 600000;

  function b64(bytes) {
    bytes = new Uint8Array(bytes); let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(s) { const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  const enc = s => new TextEncoder().encode(s);
  const dec = b => new TextDecoder().decode(b);

  async function newDek() { return subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); }
  async function importDek(raw) { return subtle.importKey('raw', raw, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']); }
  async function rawDek(key) { return new Uint8Array(await subtle.exportKey('raw', key)); }

  async function seal(key, bytes) { const iv = rand(12); const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes); return { alg: 'A256GCM', iv: b64(iv), ct: b64(ct) }; }
  async function open(key, box) { return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct))); }
  async function sealJSON(key, obj) { return seal(key, enc(JSON.stringify(obj))); }
  async function openJSON(key, box) { return JSON.parse(dec(await open(key, box))); }

  async function kek(password, salt, iterations) {
    const base = await subtle.importKey('raw', enc(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // Ngăn mật khẩu: { kdf, salt, iterations, box }
  async function passwordSlot(password, dek) {
    const salt = rand(16);
    const k = await kek(password, salt, ITER);
    return { kdf: 'PBKDF2-SHA256', salt: b64(salt), iterations: ITER, box: await seal(k, await rawDek(dek)) };
  }
  async function unlockPassword(slot, password) {
    const k = await kek(password, unb64(slot.salt), slot.iterations);
    return importDek(await open(k, slot.box)); // sai mật khẩu: ném lỗi OperationError
  }
  // Ngăn bộ quét: DEK mã hóa bằng RSA-OAEP-256
  async function scannerSlot(publicJwk, dek) {
    const pub = await subtle.importKey('jwk', publicJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    return { alg: 'RSA-OAEP-256', kid: publicJwk.kid || '', ct: b64(await subtle.encrypt({ name: 'RSA-OAEP' }, pub, await rawDek(dek))) };
  }
  async function unlockScanner(slot, privateJwk) {
    const priv = await subtle.importKey('jwk', privateJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
    return importDek(new Uint8Array(await subtle.decrypt({ name: 'RSA-OAEP' }, priv, unb64(slot.ct))));
  }
  async function scannerKeypair(kid) {
    const kp = await subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    const pub = await subtle.exportKey('jwk', kp.publicKey); const priv = await subtle.exportKey('jwk', kp.privateKey);
    pub.kid = priv.kid = kid; return { publicJwk: pub, privateJwk: priv };
  }

  // Áp thao tác kiểu cơ sở dữ liệu (set / merge / update / delete) lên gói dữ liệu ẩn.
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function deepMerge(dst, src) {
    const out = Object.assign({}, dst);
    for (const [k, v] of Object.entries(src || {})) {
      if (isObj(v) && v.__delete__ === true) delete out[k];
      else if (isObj(v) && isObj(out[k])) out[k] = deepMerge(out[k], v);
      else out[k] = v;
    }
    return out;
  }
  function applyOp(bundle, o) {
    const [col, id] = String(o.path).split('/');
    if (!col || !id) throw new Error('Đường dẫn không hợp lệ: ' + o.path);
    const c = (bundle.collections[col] = bundle.collections[col] || {});
    if (o.op === 'delete') { delete c[id]; return; }
    if (o.op === 'update' && !c[id]) throw new Error('Không có tài liệu ' + o.path);
    c[id] = o.op === 'set' ? deepMerge({}, o.data) : deepMerge(c[id] || {}, o.data);
  }
  // Bản công khai: chỉ mục đã duyệt, bỏ lịch sử và mã người dùng.
  function publicItems(bundle) {
    return Object.entries(bundle.collections.items || {})
      .filter(([, d]) => d.status === 'published')
      .map(([id, d]) => { const x = Object.assign({}, d, { id }); delete x.history; delete x.by; return x; })
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  const api = { b64, unb64, newDek, importDek, rawDek, sealJSON, openJSON, seal, open, passwordSlot, unlockPassword, scannerSlot, unlockScanner, scannerKeypair, applyOp, deepMerge, publicItems, ITER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KhoVault = api;
})(typeof window !== 'undefined' ? window : globalThis);
