/* Kho DIY core: chuẩn hóa, tìm kiếm, bộ lọc qua URL, kiểm tra trùng.
   Dùng chung cho trang (window.KhoCore) và cho bộ quét/test Node (module.exports). */
(function (root) {
  'use strict';

  // Bỏ dấu tiếng Việt, hạ chữ thường. Giữ ký tự CJK.
  function fold(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'd')
      .toLowerCase();
  }
  // Mã viết liền: "ESP32-C3 DevKitM-1" -> "esp32c3devkitm1"
  function compact(s) { return fold(s).replace(/[^a-z0-9㐀-鿿]/g, ''); }
  function tokens(s) { return fold(s).split(/[^a-z0-9㐀-鿿]+/).filter(Boolean); }
  function slug(s) { return fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

  const HC = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function haystack(item) {
    if (HC && HC.has(item)) return HC.get(item);
    const h = buildHay(item);
    if (HC) HC.set(item, h);
    return h;
  }
  function buildHay(item) {
    const kw = item.keywords || {};
    const parts = [item.nameVi, item.nameEn, item.brand, item.chip, item.summary,
      (item.codes || []).join(' '), (item.modelRefs || []).join(' '), (item.topics || []).join(' '),
      (kw.vi || []).join(' '), (kw.en || []).join(' '), (kw.zh || []).join(' ')];
    const text = fold(parts.join(' '));
    const comp = (item.codes || []).concat([item.nameEn, item.nameVi]).map(compact);
    // từ có gạch/chấm (ESP32-S3, Wi-Fi) cũng được lưu dạng viết liền
    const words = fold(parts.join(' ')).split(/\s+/).map(compact).filter(Boolean);
    // Công dụng, việc dùng, dự án: chỉ khớp yếu (điểm thấp) để không lấn tên và mã.
    const desc = fold([item.congDung, item.viecDung, (item.duAn || []).join(' ')].join(' '));
    return { text, comp, desc, toks: new Set(tokens(parts.join(' ')).concat(comp, words)) };
  }

  // Điểm tìm kiếm. 0 = không khớp.
  // Ưu tiên: đúng mã/biến thể > mã bắt đầu bằng truy vấn > khớp tên/hãng/chủ đề/từ khóa.
  function score(item, query, cache) {
    const q = String(query || '').trim();
    if (!q) return 1;
    const h = cache || haystack(item);
    const qc = compact(q);
    let best = 0;
    for (const c of (item.codes || [])) {
      const cc = compact(c);
      if (!cc) continue;
      if (cc === qc) best = Math.max(best, 1000);
      else if (cc.startsWith(qc) && qc.length >= 3) best = Math.max(best, 600 - Math.min(200, cc.length - qc.length) * 5);
    }
    if (compact(item.nameEn) === qc || compact(item.nameVi) === qc) best = Math.max(best, 900);
    const qt = tokens(q);
    let tokScore = 0, all = qt.length > 0;
    for (const t of qt) {
      let s = 0;
      if (h.toks.has(t)) s = 30;
      else if (h.comp.some(c => c.includes(t))) s = 20;
      else if (t.length >= 2 && h.text.includes(t)) s = 10;
      else if (t.length >= 3 && h.desc && h.desc.includes(t)) s = 3;
      if (!s) { all = false; break; }
      tokScore += s;
    }
    if (all) {
      // phạt mã dài hơn truy vấn nhiều (ưu tiên biến thể ngắn nhất khớp)
      const shortest = Math.min(...(item.codes || ['x']).map(c => compact(c).length || 99));
      best = Math.max(best, 100 + tokScore - Math.min(40, Math.max(0, shortest - qc.length)));
    }
    // CJK: khớp chuỗi con trực tiếp
    if (!best && /[㐀-鿿]/.test(q) && h.text.includes(fold(q))) best = 150;
    return best;
  }

  function search(items, query) {
    const q = String(query || '').trim();
    const rows = items.map(it => ({ it, s: score(it, q) })).filter(r => r.s > 0);
    rows.sort((a, b) => b.s - a.s || String(a.it.nameVi || a.it.nameEn).localeCompare(String(b.it.nameVi || b.it.nameEn)));
    return rows;
  }

  // Bộ lọc chia sẻ được qua URL: chỉ dùng chữ, số, gạch nối (yêu cầu của trình xem).
  // #linh-kien--q-esp32-c3--hang-espressif--cd-wifi--tt-an
  const KEYS = { q: 'q', hang: 'brand', cd: 'topic', tt: 'status', sx: 'sort' };
  // Truy vấn có chữ Trung (ngoài ASCII sau khi bỏ dấu) được mã hóa thành mã điểm hex: qu-6811-8393-6d3e
  const encU = v => [...String(v)].map(ch => ch.codePointAt(0).toString(16)).join('-');
  const decU = v => String(v).split('-').filter(Boolean).map(h => String.fromCodePoint(parseInt(h, 16) || 32)).join('');
  function parseHash(hash) {
    const h = String(hash || '').replace(/^#/, '');
    const segs = h.split('--').filter(Boolean);
    const view = segs.shift() || 'kho';
    const f = {};
    for (const s of segs) {
      const i = s.indexOf('-');
      const k = i < 0 ? s : s.slice(0, i), v = i < 0 ? '' : s.slice(i + 1);
      if (k === 'qu' && v) f.q = decU(v);
      else if (KEYS[k] && v) f[KEYS[k]] = v;
    }
    return { view, filters: f };
  }
  function buildHash(view, f) {
    const segs = [view];
    for (const [k, name] of Object.entries(KEYS)) {
      const v = f && f[name];
      if (!v) continue;
      if (k === 'q' && /[^\x00-\x7f]/.test(fold(v))) { segs.push('qu-' + encU(v)); continue; }
      const enc = fold(v).replace(/[^a-z0-9]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
      if (enc) segs.push(k + '-' + enc);
    }
    return '#' + segs.join('--');
  }

  function applyFilters(items, f) {
    let rows = items;
    if (f.brand) rows = rows.filter(it => slug(it.brand) === slug(f.brand));
    if (f.topic) rows = rows.filter(it => (it.topics || []).some(t => slug(t) === slug(f.topic)));
    const res = search(rows, f.q ? f.q.replace(/-/g, ' ') : '');
    if (f.sort === 'moi') res.sort((a, b) => String(b.it.dates?.discoveredAt?.date || '').localeCompare(String(a.it.dates?.discoveredAt?.date || '')));
    if (f.sort === 'cong-bo') res.sort((a, b) => String(b.it.dates?.announcedAt?.date || '').localeCompare(String(a.it.dates?.announcedAt?.date || '')));
    return res;
  }

  // ---- Kiểm tra trùng ----
  function canonicalUrl(u) {
    try {
      const x = new URL(String(u));
      x.hash = '';
      for (const p of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|amp$)/i.test(p)) x.searchParams.delete(p);
      let s = (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/amp\/?$/, '/').replace(/\/+$/, '') + (x.search || '')).toLowerCase();
      return s;
    } catch (e) { return String(u || '').trim().toLowerCase(); }
  }
  // Băm ổn định (FNV-1a 32 bit, hex) để làm khóa tài liệu.
  function hash(s) {
    let h = 0x811c9dc5;
    for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  // Rút mã linh kiện/bo mạch từ tiêu đề: có cả chữ và số, ví dụ ESP32-C6, RP2350, STM32H7S3, UNO R4.
  function extractCodes(text) {
    const out = new Set();
    const re = /\b([A-Za-z]{1,8}[\- ]?\d{1,5}[A-Za-z0-9]*(?:-[A-Za-z0-9]{1,8}){0,3}(?: [A-Z](?![A-Za-z0-9]))?)\b/g;
    let m;
    while ((m = re.exec(String(text || '')))) {
      const c = m[1];
      if (/^(19|20)\d\d$/.test(c) || /^\d+$/.test(c)) continue;
      if (/ /.test(c.split(/\d/)[0] + ' ') && / \d/.test(c) && (!/^[A-Z]/.test(c) || /\s(19|20)\d\d\b/.test(c))) continue;
      if (/^(v|x|q|h|n|p|rev|ver|gen|top|day|part)[\- ]?\d{1,2}$/i.test(c)) continue;
      if (/^(wifi|wi-fi|bluetooth|usb|pcie|hdmi|ddr\d?|lpddr\d?|gen|ubuntu|windows|part|librem)[\- ]?\d/i.test(c)) continue;
      if (compact(c).length < 4) continue;
      out.add(c.replace(/\s+/g, ' ').trim());
    }
    return [...out];
  }
  // Tìm mục đã có trùng: theo URL nguồn hoặc theo MÃ ĐẦY ĐỦ. Không bao giờ ghép theo chip.
  function findDuplicate(items, cand) {
    const cu = canonicalUrl(cand.url);
    for (const it of items) {
      for (const r of (it.sourceRecords || [])) if (canonicalUrl(r.url) === cu) return { itemId: it.id, by: 'url' };
      for (const l of (it.links || [])) if (canonicalUrl(l.url) === cu) return { itemId: it.id, by: 'url' };
    }
    const cc = (cand.codes || []).map(compact).filter(Boolean);
    for (const it of items) {
      const ic = (it.codes || []).map(compact);
      if (cc.some(c => ic.includes(c))) return { itemId: it.id, by: 'code' };
    }
    return null;
  }

  const api = { fold, compact, tokens, slug, haystack, score, search, parseHash, buildHash, applyFilters, canonicalUrl, hash, extractCodes, findDuplicate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KhoCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
