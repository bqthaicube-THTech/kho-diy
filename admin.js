/* Kho DIY: đăng nhập quản trị trên bản GitHub Pages.
   Mật khẩu mở khóa dữ liệu (DEK) trong keys/vault.json; dữ liệu ẩn nằm trong data/private.enc.json.
   Khi sửa: mã hóa lại toàn bộ gói và commit lên repo bằng khóa GitHub đã mã hóa trong vault. */
(function (root) {
  'use strict';
  const V = root.KhoVault;
  const REPO = 'bqthaicube-THTech/kho-diy';
  const API = 'https://api.github.com/repos/' + REPO + '/contents/';
  const SS = 'khodiy-dek';

  function utf8b64(s) { return V.b64(new TextEncoder().encode(s)); }
  function b64utf8(s) { return new TextDecoder().decode(V.unb64(s.replace(/\s/g, ''))); }

  async function gh(token, method, file, body) {
    const r = await fetch(API + file + (method === 'GET' ? '?ref=main&t=' + Date.now() : ''), {
      method, cache: 'no-store',
      headers: Object.assign({ Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, token ? { Authorization: 'Bearer ' + token } : {}, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 404 && method === 'GET') return null;
    if (!r.ok) { const e = new Error('GitHub ' + r.status + ': ' + ((await r.json().catch(() => ({}))).message || '')); e.status = r.status; throw e; }
    return r.json();
  }
  // Tệp trên 1 MB: API contents trả content rỗng (encoding "none"), nên đọc qua git/blobs (tới 100 MB).
  async function getJson(token, file) {
    const f = await gh(token, 'GET', file);
    if (!f) return null;
    let content = f.content || '';
    if (!content && (f.encoding === 'none' || f.size > 0)) {
      const r = await fetch('https://api.github.com/repos/' + REPO + '/git/blobs/' + f.sha, {
        cache: 'no-store',
        headers: Object.assign({ Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, token ? { Authorization: 'Bearer ' + token } : {})
      });
      if (!r.ok) { const e = new Error('GitHub ' + r.status + ' khi tải ' + file); e.status = r.status; throw e; }
      content = (await r.json()).content || '';
    }
    if (!content) throw new Error('Tệp ' + file + ' trên GitHub đang trống.');
    try { return { sha: f.sha, data: JSON.parse(b64utf8(content)) }; }
    catch (e) { throw new Error('Tệp ' + file + ' trên GitHub bị hỏng (không đọc được JSON).'); }
  }

  // Cơ sở dữ liệu giả lập đúng phần API mà app.js dùng: collection/orderBy/limit/onSnapshot, doc/set/update.
  function makeDb(session) {
    const listeners = new Set();
    const coll = name => session.bundle.collections[name] || {};
    const notify = () => listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    function query(name, order, lim) {
      return {
        orderBy: (f, dir) => query(name, [f, dir], lim),
        limit: n => query(name, order, n),
        onSnapshot(cb) {
          const run = () => {
            let docs = Object.entries(coll(name)).map(([id, d]) => ({ id, data: () => JSON.parse(JSON.stringify(d)), _d: d }));
            if (order) docs.sort((a, b) => String(a._d[order[0]] || '').localeCompare(String(b._d[order[0]] || '')) * (order[1] === 'desc' ? -1 : 1));
            if (lim) docs = docs.slice(0, lim);
            cb({ docs });
          };
          listeners.add(run); run(); return () => listeners.delete(run);
        }
      };
    }
    function doc(path) {
      const [c, id] = path.split('/');
      const write = op => data => { const o = { op, path, data: JSON.parse(JSON.stringify(data)) }; V.applyOp(session.bundle, o); session.pending.push(o); notify(); session.schedule(); return Promise.resolve(); };
      return {
        onSnapshot(cb) { const run = () => { const d = coll(c)[id]; cb({ exists: !!d, data: () => d && JSON.parse(JSON.stringify(d)) }); }; listeners.add(run); run(); return () => listeners.delete(run); },
        set: write('set'), update: write('update')
      };
    }
    return { collection: n => query(n), doc };
  }

  // vault.json: đọc qua API (bản mới nhất), lỗi thì đọc bản trên Pages.
  async function loadVault() {
    const f = await getJson(null, 'keys/vault.json').catch(() => undefined);
    if (f) return f.data;
    if (f === null) throw new Error('Chưa cài đặt mật khẩu. Mở trang setup.html để cài.');
    const r = await fetch('keys/vault.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('Chưa cài đặt mật khẩu. Mở trang setup.html để cài.');
    return r.json();
  }
  async function openSession(dek, onStatus) {
    const vault = await loadVault();
    if (!vault.token) throw new Error('Chưa có khóa GitHub trong vault. Mở setup.html để thêm.');
    let token, pf, bundle;
    try { token = await V.openJSON(dek, vault.token); }
    catch (e) { throw new Error('Mật khẩu đúng nhưng không mở được khóa GitHub trong vault. Mở setup.html để thêm lại khóa GitHub.'); }
    try { pf = await getJson(token, 'data/private.enc.json'); }
    catch (e) { throw new Error('Mật khẩu đúng nhưng không tải được dữ liệu ẩn từ GitHub (' + e.message + '). Thử lại sau ít phút.'); }
    if (!pf) throw new Error('Mật khẩu đúng nhưng chưa có dữ liệu ẩn trên repo. Hãy báo Claude chuyển dữ liệu vào.');
    try { bundle = await V.openJSON(dek, pf.data); }
    catch (e) { throw new Error('Mật khẩu đúng nhưng không giải mã được dữ liệu ẩn (tệp có thể bị hỏng). Hãy báo Claude kiểm tra.'); }
    const s = { dek, token, sha: pf.sha, bundle, pending: [], timer: null, saving: null, onStatus };
    s.schedule = () => { clearTimeout(s.timer); onStatus('Có thay đổi chưa lưu…'); s.timer = setTimeout(() => commit(s), 1200); };
    s.db = makeDb(s);
    return s;
  }

  async function commit(s) {
    if (s.saving) { await s.saving; if (!s.pending.length) return; }
    const ops = s.pending.slice();
    if (!ops.length) return;
    s.saving = (async () => {
      s.onStatus('Đang lưu lên GitHub…');
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          s.bundle.updatedAt = new Date().toISOString();
          const box = await V.sealJSON(s.dek, s.bundle);
          const r = await gh(s.token, 'PUT', 'data/private.enc.json', { message: 'Quản trị: cập nhật dữ liệu ẩn', content: utf8b64(JSON.stringify(box) + '\n'), sha: s.sha, branch: 'main' });
          s.sha = r.content.sha;
          const live = { exportedAt: s.bundle.updatedAt, items: V.publicItems(s.bundle) };
          const lf = await gh(s.token, 'GET', 'data/live.json');
          await gh(s.token, 'PUT', 'data/live.json', { message: 'Quản trị: cập nhật mục công khai', content: utf8b64(JSON.stringify(live, null, 1) + '\n'), sha: lf && lf.sha, branch: 'main' });
          s.pending.splice(0, ops.length);
          s.onStatus('Đã lưu · web cập nhật sau khoảng 1 phút');
          return;
        } catch (e) {
          if ((e.status === 409 || e.status === 422) && attempt < 2) {
            // Bộ quét vừa ghi: tải bản mới, áp lại các thay đổi đang chờ rồi thử lại.
            const pf = await getJson(s.token, 'data/private.enc.json');
            s.bundle = await V.openJSON(s.dek, pf.data); s.sha = pf.sha;
            for (const o of s.pending) { try { V.applyOp(s.bundle, o); } catch (err) { console.warn(err); } }
            continue;
          }
          s.onStatus('Lưu lỗi: ' + e.message, true); throw e;
        }
      }
    })().finally(() => { s.saving = null; });
    return s.saving;
  }

  async function login(password) {
    let vault;
    try { vault = await loadVault(); }
    catch (e) { throw new Error(/setup\.html/.test(e.message) ? e.message : 'Không tải được tệp khóa (keys/vault.json). Kiểm tra mạng rồi thử lại.'); }
    let dek;
    try { dek = await V.unlockPassword(vault.password, password); } catch (e) { throw new Error('Sai mật khẩu.'); }
    sessionStorage.setItem(SS, V.b64(await V.rawDek(dek)));
    return dek;
  }
  async function resume() { const k = sessionStorage.getItem(SS); return k ? V.importDek(V.unb64(k)) : null; }
  function logout() { sessionStorage.removeItem(SS); }
  async function flush(s) { clearTimeout(s.timer); return commit(s); }

  root.KhoAdmin = { login, resume, logout, openSession, flush, REPO };
})(window);
