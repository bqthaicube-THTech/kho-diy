{
'use strict';
const C = window.KhoCore;
const S = { db: null, user: null, mcp: null, owner: false, uid: null, items: [], sources: [], scans: [], queue: [], errors: [], requests: [], lock: null, settings: null, loaded: false, err: null, view: '', catalog: [], dbItems: [], dbIds: new Set(), byId: new Map(), catalogState: 'Đang tải danh mục…', limit: 60 };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const https = u => (/^https:\/\//i.test(String(u || '')) ? String(u) : '');
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtDate = s => { if (!s) return ''; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(s); };
const fmtTime = s => { if (!s) return ''; const d = new Date(s); return isNaN(d) ? String(s) : d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }); };
const list = s => String(s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 3800); }

const KIND = { component: 'Linh kiện', build: 'DIY hoàn thiện', video: 'Video DIY' };
const LINK_TYPES = { maker: 'Hãng', seller: 'Nhà bán', datasheet: 'Datasheet', video: 'Video', project: 'Dự án / bài viết', sim: 'Mô phỏng', etsy: 'Etsy', marketplace: 'Sàn khác' };
const REL = { 'chinh-xac': 'Đúng sản phẩm', 'lien-quan': 'Liên quan', 'tham-khao': 'Tham khảo' };
const PLATFORMS = [['Etsy', 'https://www.etsy.com/search?q='], ['AliExpress', 'https://www.aliexpress.com/wholesale?SearchText='], ['Shopee VN', 'https://shopee.vn/search?keyword='], ['Lazada VN', 'https://www.lazada.vn/catalog/?q='], ['LCSC', 'https://www.lcsc.com/search?q='], ['DigiKey', 'https://www.digikey.com/en/products/result?keywords='], ['Mouser', 'https://www.mouser.com/c/?q='], ['GitHub', 'https://github.com/search?q='], ['YouTube', 'https://www.youtube.com/results?search_query='], ['Hackster', 'https://www.hackster.io/search?q=']];
const MOTIFS = { board: 'Bo phát triển', chip: 'Chip', pico: 'Bo dài kiểu DIP', uno: 'Bo khổ UNO', build: 'Thành phẩm lắp ráp' };

/* ---------- Minh họa SVG (luôn có nhãn) ---------- */
function art(it) {
  const m = window.KhoArt ? KhoArt.pick(it) : ((it.image && it.image.motif) || (it.kind === 'build' ? 'build' : 'board'));
  const special = window.KhoArt && KhoArt.draw(m);
  if (special) {
    let lab = String((it.codes && it.codes[0]) || it.nameEn || it.nameVi || ''); if (lab.length > 40) lab = lab.slice(0, 38) + '…';
    return `<svg viewBox="0 0 320 180" role="img" aria-label="Minh họa ${esc(KhoArt.names[m] || '')}" style="color:var(--mute)"><defs><pattern id="g" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="rgba(120,160,255,.18)"/></pattern></defs><rect width="320" height="180" fill="url(#g)"/>${special}<text x="160" y="172" fill="currentColor" font-family="IBM Plex Mono,monospace" font-size="12" text-anchor="middle">${esc(lab)}</text></svg>`;
  }
  const hue = parseInt(C.hash(it.id || it.nameEn || 'x').slice(0, 2), 16) % 40;
  const pcb = `hsl(${200 + hue} 70% 32%)`, pcb2 = `hsl(${200 + hue} 70% 24%)`;
  const label = esc((it.codes && it.codes[0]) || it.nameEn || '');
  const grid = '<defs><pattern id="g" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="rgba(120,160,255,.18)"/></pattern></defs><rect width="320" height="180" fill="url(#g)"/>';
  const pins = (x, y, n, dx, dy, w, h) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * dx}" y="${y + i * dy}" width="${w}" height="${h}" rx="1" fill="#d9c27a"/>`).join('');
  let body = '';
  if (m === 'chip') body = `<rect x="104" y="36" width="112" height="112" rx="8" fill="#1b2233"/>${pins(112, 26, 8, 13, 0, 7, 10)}${pins(112, 148, 8, 13, 0, 7, 10)}${pins(94, 44, 8, 0, 13, 10, 7)}${pins(216, 44, 8, 0, 13, 10, 7)}<circle cx="120" cy="52" r="4" fill="#3a4660"/><text x="160" y="98" fill="#e6eeff" font-family="IBM Plex Mono,monospace" font-size="14" text-anchor="middle">${label}</text>`;
  else if (m === 'pico') body = `<rect x="30" y="58" width="260" height="68" rx="6" fill="${pcb}"/><rect x="30" y="58" width="260" height="8" fill="${pcb2}"/>${pins(40, 60, 20, 12.5, 0, 6, 6)}${pins(40, 118, 20, 12.5, 0, 6, 6)}<rect x="132" y="74" width="40" height="36" rx="3" fill="#1b2233"/><rect x="20" y="78" width="22" height="26" rx="3" fill="#b8c2d6"/><rect x="200" y="78" width="34" height="26" rx="2" fill="#2a3146"/><text x="160" y="148" fill="currentColor" font-family="IBM Plex Mono,monospace" font-size="13" text-anchor="middle">${label}</text>`;
  else if (m === 'uno') body = `<path d="M40 30H266l14 14V150H40Z" fill="${pcb}"/>${pins(110, 36, 18, 8, 0, 5, 9)}${pins(130, 138, 14, 8, 0, 5, 9)}<rect x="28" y="52" width="40" height="30" rx="3" fill="#b8c2d6"/><rect x="28" y="104" width="44" height="30" rx="3" fill="#1b2233"/><rect x="150" y="78" width="60" height="36" rx="3" fill="#1b2233"/><g fill="#ff8c6b">${Array.from({ length: 8 }, (_, i) => `<circle cx="${226 + (i % 4) * 8}" cy="${80 + Math.floor(i / 4) * 8}" r="2.4"/>`).join('')}</g><text x="160" y="170" fill="currentColor" font-family="IBM Plex Mono,monospace" font-size="13" text-anchor="middle">${label}</text>`;
  else if (m === 'build') body = `<rect x="70" y="40" width="180" height="104" rx="12" fill="#2a3146"/><rect x="86" y="54" width="92" height="56" rx="4" fill="#7fb2ff"/><circle cx="214" cy="80" r="18" fill="#1b2233" stroke="#9fb0d4" stroke-width="3"/><rect x="92" y="120" width="136" height="10" rx="5" fill="#ff8c6b"/><text x="160" y="168" fill="currentColor" font-family="IBM Plex Mono,monospace" font-size="13" text-anchor="middle">${label}</text>`;
  else body = `<rect x="56" y="40" width="208" height="100" rx="6" fill="${pcb}"/>${pins(66, 44, 20, 10, 0, 5, 7)}${pins(66, 129, 20, 10, 0, 5, 7)}<rect x="140" y="58" width="78" height="62" rx="3" fill="#c7ccd8"/><rect x="146" y="64" width="66" height="10" fill="#9aa3b8"/><rect x="40" y="76" width="22" height="24" rx="3" fill="#b8c2d6"/><circle cx="96" cy="90" r="6" fill="#ff8c6b"/><text x="160" y="164" fill="currentColor" font-family="IBM Plex Mono,monospace" font-size="13" text-anchor="middle">${label}</text>`;
  return `<svg viewBox="0 0 320 180" role="img" aria-label="Minh họa ${esc(MOTIFS[m] || '')}" style="color:var(--mute)">${grid}${body}</svg>`;
}
function picture(it) {
  const im = it.image || {};
  const src = https(im.sourceUrl);
  const kindName = window.KhoArt ? (KhoArt.names[KhoArt.pick(it)] || '') : '';
  return `${art(it)}<span class="tag" title="Hình minh họa theo loại linh kiện, không phải ảnh của đúng sản phẩm">${esc(src ? (im.label || 'Minh họa') + ' · có ảnh gốc tại nguồn' : 'Minh họa' + (kindName ? ' · ' + kindName : ''))}</span>`;
}

/* ---------- Dữ liệu ---------- */
function visible(it) { return it.status === 'published' || (S.owner && S.showHidden && it.status === 'hidden'); }
function itemById(id) { return S.byId.get(id); }
// Lớp danh mục tĩnh (catalog.json) + lớp cơ sở dữ liệu: mục cùng mã kho trong db ghi đè mục danh mục.
function merge() {
  const map = new Map();
  for (const it of S.catalog) map.set(it.id, it);
  for (const it of S.dbItems) map.set(it.id, it);
  S.items = [...map.values()];
  S.byId = map;
  S.dbIds = new Set(S.dbItems.map(i => i.id));
}
async function loadCatalog() {
  try {
    const r = await fetch('catalog.json');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const reader = r.body && r.body.getReader ? r.body.getReader() : null;
    let text = '';
    if (reader) {
      const dec = new TextDecoder(); let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; text += dec.decode(value, { stream: true }); S.catalogState = `Đang tải danh mục… ${(got / 1048576).toFixed(1)} MB`; const c = $('#count'); if (c && !S.catalog.length) c.textContent = S.catalogState; }
      text += dec.decode();
    } else text = await r.text();
    let basics = { items: [], alsoBasic: [] };
    try { const rb = await fetch('basics.json'); if (rb.ok) basics = await rb.json(); } catch (e) { }
    const also = new Set(basics.alsoBasic || []);
    S.catalog = basics.items.concat(JSON.parse(text)).map(it => Object.assign({ function: '', principle: '', uses: '', chip: '', specs: [], links: [], sourceRecords: [], examples: [], modelRefs: [], codes: [] }, it, also.has(it.id) ? { tier: 'co-ban', topics: ['Linh kiện cơ bản'].concat(it.topics || []) } : {}));
    S.catalogState = '';
  } catch (e) { S.catalogState = 'Không tải được danh mục: ' + (e.message || e); }
  merge(); render(true);
}
function sub(ref, cb, label) {
  return ref.onSnapshot(snap => { cb(snap); S.loaded = true; render(true); }, err => { S.err = (label || '') + ': ' + (err && err.message || err); render(true); });
}
const PUBLIC_VIEWS = ['kho', 'linh-kien'];
const publicView = v => PUBLIC_VIEWS.includes(v) || v.startsWith('sp-') || v === 'dang-nhap';
async function boot() {
  S.static = !(window.claude && window.claude.use);
  S.adminBooting = S.static && !!sessionStorage.getItem('khodiy-dek');
  render();
  if (S.static) $$('nav.main a').forEach(a => (a.hidden = !PUBLIC_VIEWS.concat(['dang-nhap']).includes(a.dataset.v)));
  else $$('nav.main a[data-v="dang-nhap"]').forEach(a => (a.hidden = true));
  loadCatalog(); if (!S.static) { loadVideos(); loadLinks(); }
  const timer = setTimeout(() => { if (!S.loaded) { S.err = 'Chưa nhận được dữ liệu sau 10 giây. Hãy mở trang trong Claude khi đã đăng nhập.'; render(); } }, 10000);
  if (!window.claude || !window.claude.use) { clearTimeout(timer); return bootStatic(); }
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  S.db = db; S.user = user;
  if (user) { try { S.owner = !!(await user.isOwner()); S.uid = await user.id(); } catch (e) { } }
  $('#who').textContent = S.owner ? 'Chủ sở hữu' : (user ? 'Người xem' : 'Chưa đăng nhập');
  $$('.own').forEach(a => (a.hidden = !S.owner));
  if (!db) { S.err = 'Không mở được cơ sở dữ liệu cho phiên xem này.'; clearTimeout(timer); render(); return; }
  subscribeAll(db, timer);
}
function subscribeAll(db, timer) {
  sub(db.collection('items'), s => { if (timer) clearTimeout(timer); S.dbItems = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); merge(); }, 'Mục');
  sub(db.collection('sources'), s => { S.sources = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Nguồn');
  sub(db.collection('scans').orderBy('startedAt', 'desc').limit(25), s => { S.scans = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Lịch sử quét');
  sub(db.collection('scanErrors').orderBy('at', 'desc').limit(40), s => { S.errors = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Lỗi quét');
  sub(db.doc('locks/scan'), s => { S.lock = s.exists ? s.data() : null; }, 'Khóa quét');
  sub(db.collection('videos'), s => { S.dbVideos = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Video');
  sub(db.doc('settings/scan'), s => { S.settings = s.exists ? s.data() : null; }, 'Cấu hình quét');
  if (S.owner) {
    sub(db.collection('queue'), s => { S.queue = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Hàng chờ');
    sub(db.collection('scanRequests').orderBy('requestedAt', 'desc').limit(10), s => { S.requests = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); }, 'Yêu cầu quét');
  }
}
/* Bản tĩnh (GitHub Pages): đọc bản xuất data/live.json thay cho cơ sở dữ liệu, chỉ xem. */
async function bootStatic() {
  S.static = true;
  $('#who').textContent = 'Bản công khai';
  try {
    const r = await fetch('data/live.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    S.dbItems = d.items || [];
    S.exportedAt = d.exportedAt || '';
    const f = $('footer .wrap'); if (f && S.exportedAt) f.append(' Dữ liệu cập nhật lúc ' + fmtTime(S.exportedAt) + '.');
    S.loaded = true; merge(); render(true);
  } catch (e) { S.err = 'Không tải được dữ liệu kho: ' + (e.message || e); render(); }
  try { const dek = await KhoAdmin.resume(); if (dek) await adminUnlock(dek); } catch (e) { console.warn(e); KhoAdmin.logout(); S.adminBooting = false; setWho('Bản công khai'); toast('Phiên đăng nhập hết hạn: ' + (e.message || e)); render(); }
}
/* Quản trị trên web: mở khóa bằng mật khẩu, đọc dữ liệu ẩn, sửa và lưu lên GitHub. */
function setWho(msg, bad) {
  const w = $('#who'); if (!w) return;
  w.innerHTML = S.admin ? `Quản trị · <span class="${bad ? 'hot' : ''}">${esc(msg || 'Đã mở khóa')}</span> · <a href="#" id="logout" style="color:inherit">Đăng xuất</a>` : esc(msg || 'Bản công khai');
}
async function adminUnlock(dek) {
  S.adminBooting = true; setWho('Đang mở khóa…');
  const ses = await KhoAdmin.openSession(dek, (m, bad) => setWho(m, bad));
  S.session = ses; S.db = ses.db; S.admin = true; S.owner = true; S.uid = 'admin'; S.adminBooting = false;
  S.videos = ses.bundle.videoCatalog || []; S.videoState = '';
  S.links = ses.bundle.links || []; S.linkState = '';
  $$('nav.main a').forEach(a => (a.hidden = a.dataset.v === 'dang-nhap'));
  setWho('Đã mở khóa');
  subscribeAll(S.db, null);
  render();
}
function viewLogin() {
  if (S.admin) return `<section class="wrap band"><h1>Đã đăng nhập</h1><p class="lead">Bạn đang ở chế độ quản trị.</p></section>`;
  return `<section class="wrap band" style="max-width:520px"><h1>Đăng nhập quản trị</h1>
   <p class="lead">Nhập mật khẩu để mở các phần ẩn và sửa, duyệt dữ liệu.</p>
   <form id="loginform" class="panel" autocomplete="off"><label>Mật khẩu<br><input type="password" name="pw" required autocomplete="current-password" style="width:100%"></label>
   <p><button type="submit" class="btn">Đăng nhập</button></p><p class="meta" id="loginmsg" role="status"></p></form>
   <p class="meta">Mật khẩu không gửi đi đâu: trang dùng nó ngay trên máy bạn để mở khóa dữ liệu. Phiên đăng nhập hết khi đóng tab.</p></section>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'loginform') return;
  e.preventDefault();
  const msg = $('#loginmsg'); const btn = e.target.querySelector('button');
  btn.disabled = true; msg.textContent = 'Đang kiểm tra mật khẩu…';
  try {
    const dek = await KhoAdmin.login(e.target.pw.value);
    msg.textContent = 'Đang tải dữ liệu…';
    history.replaceState(null, '', '#duyet');
    await adminUnlock(dek);
  } catch (err) { KhoAdmin.logout(); msg.textContent = err.message || String(err); btn.disabled = false; }
});
document.addEventListener('click', async e => {
  if (e.target.id !== 'logout') return;
  e.preventDefault();
  if (S.session && S.session.pending.length) { try { await KhoAdmin.flush(S.session); } catch (err) { toast('Chưa lưu được, thử lại sau'); return; } }
  KhoAdmin.logout(); location.hash = '#kho'; location.reload();
});
window.addEventListener('beforeunload', e => { if (S.session && S.session.pending.length) { e.preventDefault(); e.returnValue = ''; } });
async function save(path, data, how) {
  if (S.static && !S.admin) throw new Error('Cần đăng nhập để sửa.');
  if (!S.db) throw new Error('Chưa có cơ sở dữ liệu');
  const ref = S.db.doc(path);
  return how === 'update' ? ref.update(data) : ref.set(data);
}
const hist = (it, action) => (it.history || []).concat([{ at: new Date().toISOString(), action, by: S.uid || '' }]).slice(-30);

/* ---------- Điều hướng ---------- */
let lastView = null;
window.addEventListener('hashchange', () => render());
function setHash(h) { if (location.hash !== h) { location.hash = h; } }
function render(fromData) {
  if (S.static && !S.admin && !publicView(C.parseHash(location.hash).view)) history.replaceState(null, '', S.adminBooting ? location.hash : '#kho');
  const { view, filters } = C.parseHash(location.hash);
  $$('nav.main a').forEach(a => { if (a.dataset.v === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const isList = ['kho', 'linh-kien', 'thanh-pham'].includes(view);
  // Đang gõ ở ô tìm của cùng trang: chỉ vẽ lại danh sách, giữ con trỏ.
  const focusIn = document.activeElement && document.activeElement.closest && document.activeElement.closest('form, .toolbar');
  if (isList && lastView === view && $('#list') && (!fromData || focusIn)) { syncFilters(filters); renderList(view, filters); return; }
  if (view === 'video' && $('#vlist') && (fromData || lastView === 'video')) { syncV(filters); renderVideos(); return; }
  if (fromData && (focusIn || $('#itemform'))) return; // không xóa form đang nhập
  if (fromData && view === 'radar' && $('#rq')) { renderRadar(filters); return; }
  lastView = view;
  const v = $('#view');
  let html;
  if (S.err && !S.loaded) html = `<div class="wrap band"><div class="note hot">${esc(S.err)}</div></div>`;
  else if (isList) html = viewList(view, filters);
  else if (view.startsWith('sp-')) html = viewDetail(view.slice(3));
  else if (view === 'tong-hop') html = viewAggregate(filters);
  else if (view === 'link-chu-y') html = viewLinks(filters);
  else if (view === 'dang-nhap') html = viewLogin();
  else if (view === 'nguon') html = viewSources();
  else if (view === 'radar') html = viewRadar(filters);
  else if (view === 'them') html = viewForm(null, null);
  else if (view.startsWith('sua-')) html = viewForm(itemById(view.slice(4)), null);
  else if (view.startsWith('tao-')) html = viewForm(null, S.queue.find(q => q.id === view.slice(4)));
  else if (view === 'duyet') html = viewReview();
  else if (view === 'video') html = viewVideo(filters);
  else html = `<div class="wrap band"><p>Không có trang này. <a href="#kho">Về Kho DIY</a></p></div>`;
  v.innerHTML = html;
  if (isList) { syncFilters(filters); renderList(view, filters); }
  if (view === 'radar') renderRadar(filters);
  if (view === 'video') { syncV(filters); renderVideos(); }
  if (!fromData) window.scrollTo(0, 0);
}

/* ---------- Danh sách ---------- */
function viewList(view, f) {
  const pub = S.items.filter(i => i.status === 'published');
  const brands = [...new Set(S.items.map(i => i.brand).filter(Boolean))].sort();
  const topics = [...new Set(S.items.flatMap(i => i.topics || []))].sort((a, b) => a.localeCompare(b, 'vi'));
  const title = { kho: 'Kho DIY', 'linh-kien': 'Linh kiện mới', 'thanh-pham': 'DIY hoàn thiện' }[view];
  const hero = view === 'kho' ? `<section class="hero band"><div class="wrap"><div>
     <h1>Kho linh kiện và thành phẩm tự làm</h1>
     <p class="lead">Tra theo mã viết liền hoặc có gạch, tên tiếng Việt, Anh hay Trung, hãng và chủ đề. Mỗi thông số đi kèm nguồn đã đối chiếu.</p>
     <p><a class="btn" href="#linh-kien--cd-linh-kien-co-ban">Linh kiện, mạch, module cơ bản (${pub.filter(i => i.tier === 'co-ban').length})</a></p>
     <div class="stats"><div class="stat"><b>${pub.filter(i => i.kind === 'component').length.toLocaleString('vi-VN')}</b><span>linh kiện</span></div><div class="stat"><b>${pub.filter(i => i.kind === 'build').length}</b><span>thành phẩm</span></div>${S.static && !S.admin ? '' : `<div class="stat"><b>${S.sources.filter(s => s.enabled).length}</b><span>nguồn đang theo dõi</span></div>`}</div>
    </div><div class="heroart">${art({ id: 'hero', image: { motif: 'board' }, codes: ['KHO-DIY'] })}<span class="tag">Minh họa</span></div></div></section>` : '';
  return `${hero}<section class="wrap band">${view !== 'kho' ? `<h1>${title}</h1>` : ''}
   <div class="toolbar" role="search">
    <label style="flex:3 1 260px">Tìm kiếm<input id="fq" type="search" placeholder="VD: esp32c3, Pico 2 W, vi điều khiển, 开发板" autocomplete="off"></label>
    <label>Hãng<select id="fb"><option value="">Tất cả hãng</option>${brands.map(b => `<option value="${esc(C.slug(b))}">${esc(b)}</option>`).join('')}</select></label>
    <label>Chủ đề<select id="ft"><option value="">Tất cả chủ đề</option>${topics.map(t => `<option value="${esc(C.slug(t))}">${esc(t)}</option>`).join('')}</select></label>
    <label>Sắp xếp<select id="fs"><option value="">Độ khớp</option><option value="moi">Mới phát hiện</option><option value="cong-bo">Mới công bố</option></select></label>
    <button class="ghost" id="copyf" type="button">Sao chép liên kết lọc</button>
   </div>
   ${S.owner ? `<label class="meta"><input type="checkbox" id="fh" style="width:auto;min-height:0" ${S.showHidden ? 'checked' : ''}> Hiện cả mục đang ẩn</label>` : ''}
   <p class="meta" id="count" aria-live="polite"></p><div id="list"></div></section>`;
}
function syncFilters(f) {
  const set = (id, v) => { const el = $(id); if (el && document.activeElement !== el && el.value !== v) el.value = v; };
  set('#fq', (f.q || '').replace(/-/g, ' ')); set('#fb', f.brand || ''); set('#ft', f.topic || ''); set('#fs', f.sort || '');
}
function currentFilters() { return { q: $('#fq')?.value || '', brand: $('#fb')?.value || '', topic: $('#ft')?.value || '', sort: $('#fs')?.value || '' }; }
function renderList(view, f) {
  let items = S.items.filter(visible);
  if (view === 'linh-kien') items = items.filter(i => i.kind === 'component');
  if (view === 'thanh-pham') items = items.filter(i => i.kind === 'build');
  const rows = C.applyFilters(items, f);
  if (!f.q && !f.sort) rows.sort((a, b) => ((b.it.tier === 'co-ban') - (a.it.tier === 'co-ban')) || ((a.it.rank ?? 9999) - (b.it.rank ?? 9999)));
  $('#count').textContent = `${rows.length} mục${f.q ? ` khớp “${f.q.replace(/-/g, ' ')}”` : ''}`;
  const shown = rows.slice(0, S.limit);
  if (S.catalogState) $('#count').textContent += ' · ' + S.catalogState;
  $('#list').innerHTML = rows.length ? `<div class="grid">${shown.map(r => card(r.it, f.q)).join('')}</div>${rows.length > shown.length ? `<p style="text-align:center;margin-top:18px"><button class="ghost" id="more">Xem thêm (còn ${rows.length - shown.length})</button></p>` : ''}`
    : `<div class="empty">${S.loaded ? (view === 'thanh-pham' && !f.q ? 'Chưa có thành phẩm nào. <a href="#them">Thêm thành phẩm đầu tiên</a>.' : (S.static && !S.admin ? 'Không có mục khớp. Thử mã viết liền hoặc tên tiếng Anh.' : 'Không có mục khớp. Thử mã viết liền, tên tiếng Anh, hoặc <a href="' + esc(C.buildHash('radar', { q: f.q })) + '">tra SourceRadar</a>.')) : 'Đang tải…'}</div>`;
}
function why(it, q) {
  if (!q) return '';
  const qc = C.compact(q.replace(/-/g, ' '));
  if ((it.codes || []).some(c => C.compact(c) === qc)) return 'Đúng mã';
  if ((it.codes || []).some(c => C.compact(c).startsWith(qc))) return 'Biến thể của mã';
  return 'Khớp từ khóa';
}
function card(it, q) {
  const d = it.dates || {};
  const w = why(it, q);
  return `<a class="card" href="#sp-${esc(it.id)}"><div class="art">${picture(it)}</div><div class="body">
   <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="pill">${esc(KIND[it.kind] || it.kind)}</span>${it.tier === 'co-ban' ? '<span class="pill ok">Cơ bản</span>' : ''}${it.status === 'hidden' ? '<span class="pill hid">Đang ẩn</span>' : ''}${w ? `<span class="pill ok">${esc(w)}</span>` : ''}</div>
   <h3 style="margin:0">${esc(it.nameVi || it.nameEn)}</h3>
   <div>${(it.codes || []).map(c => `<span class="code">${esc(c)}</span>`).join(' ')}${!(it.codes || []).length ? (it.modelRefs || []).slice(0, 3).map(c => `<span class="code" style="opacity:.75">${esc(c)}</span>`).join(' ') : ''}</div>
   <div class="meta">${esc([it.brand, it.group, it.chip ? 'chip ' + it.chip : ''].filter(Boolean).join(' · '))}${it.origin === 'catalog' || it.origin === 'co-ban' ? ' · ' + esc(it.verification || 'Chưa xác minh') : ''}</div>
   <div style="font-size:15px">${esc(it.summary || '')}</div>
   <div class="meta" style="margin-top:auto">Phát hiện ${esc(fmtDate(d.discoveredAt?.date) || '—')} · Công bố ${d.announcedAt?.date ? esc(fmtDate(d.announcedAt.date)) : 'chưa có bằng chứng'}</div>
  </div></a>`;
}
document.addEventListener('input', e => {
  if (['fq'].includes(e.target.id)) { const { view } = C.parseHash(location.hash); S.limit = 60; const cf = currentFilters(); history.replaceState(null, '', C.buildHash(view, cf)); renderList(view, cf); }
  if (e.target.id === 'rq') { history.replaceState(null, '', C.buildHash('radar', { q: e.target.value })); renderRadar({ q: e.target.value }); }
});
document.addEventListener('change', e => {
  if (['fb', 'ft', 'fs'].includes(e.target.id)) { S.limit = 60; const { view } = C.parseHash(location.hash); setHash(C.buildHash(view, currentFilters())); }
  if (e.target.id === 'fh') { S.showHidden = e.target.checked; const p = C.parseHash(location.hash); renderList(p.view, p.filters); }
});

/* ---------- Chi tiết ---------- */
function searchButtons(term) {
  const t = encodeURIComponent(term);
  return `<div class="chips">${PLATFORMS.map(([n, u]) => `<a class="chip" href="${esc(u + t)}" target="_blank" rel="noopener">Tìm “${esc(term)}” trên ${esc(n)}</a>`).join('')}</div>`;
}
function linkRow(l) {
  const u = https(l.url);
  return `<tr><td data-l="Loại">${esc(LINK_TYPES[l.type] || l.type)}</td><td data-l="Liên kết">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l.label || host(u))}</a>` : esc(l.label || '')}<div class="meta">${esc(host(u))}</div></td><td data-l="Mức liên quan"><span class="rel-${esc(l.relevance)}">${esc(REL[l.relevance] || 'Chưa đánh giá')}</span></td></tr>`;
}
/* Công dụng, dùng vào việc gì, dự án thực tế: trường congDung/viecDung/duAn; mục cũ dùng function/uses/examples. */
function usesPanel(it) {
  const cd = it.congDung || it.function || '';
  const vd = it.viecDung || it.uses || '';
  const da = (it.duAn || []).length ? it.duAn : (it.examples || []);
  const ex = (it.duAn || []).length ? (it.examples || []) : [];
  return `<div class="panel uses"><h3>Công dụng</h3><p>${esc(cd || 'Chưa có mô tả')}</p>
    <h3>Dùng vào việc gì</h3><p>${esc(vd || 'Chưa có mô tả')}</p>
    <h3>Dự án thực tế có thể làm</h3>${da.length ? `<ul>${da.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="meta">Chưa có gợi ý.</p>'}
    ${it.principle ? `<h3>Nguyên lý</h3><p>${esc(it.principle)}</p>` : ''}
    ${ex.length ? `<h3>Ví dụ</h3><ul>${ex.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${it.price ? `<p class="meta">Giá tham khảo tại nguồn: ${esc(it.price)}</p>` : ''}
    ${it.origin === 'scan' || it.origin === 'catalog' ? '<p class="meta">Công dụng và dự án gợi ý viết theo loại linh kiện, chưa kiểm chứng thông số của đúng sản phẩm.</p>' : ''}</div>`;
}
function viewDetail(id) {
  const it = itemById(id);
  if (!it) return `<div class="wrap band"><div class="empty">${S.loaded ? 'Không tìm thấy mục này.' : 'Đang tải…'} <a href="#kho">Về Kho DIY</a></div></div>`;
  if (it.status !== 'published' && !S.owner) return `<div class="wrap band"><div class="empty">Mục này đang ẩn.</div></div>`;
  const d = it.dates || {}, kw = it.keywords || {};
  const etsy = (it.links || []).filter(l => l.type === 'etsy');
  const mk = (it.links || []).filter(l => l.type === 'marketplace' || l.type === 'seller');
  const sameChip = S.items.filter(o => o.id !== it.id && it.chip && o.chip && C.compact(o.chip) === C.compact(it.chip) && visible(o));
  const term = (it.codes && it.codes[0]) || it.nameEn;
  const img = https(it.image?.sourceUrl);
  return `<section class="wrap band">
  <p class="meta"><a href="#${it.kind === 'build' ? (S.static && !S.admin ? 'kho' : 'thanh-pham') : 'linh-kien'}">${esc(KIND[it.kind])}</a> › ${esc(it.nameVi || it.nameEn)}</p>
  ${it.status === 'hidden' ? '<div class="note hot">Mục đang ẩn: chỉ chủ sở hữu nhìn thấy.</div>' : ''}
  <div class="detail"><div>
   <div class="heroart">${picture(it)}</div>
   ${img ? `<p class="meta">Ảnh gốc tại nguồn: <a href="${esc(img)}" target="_blank" rel="noopener">${esc(it.image.credit || host(img))}</a></p>` : '<p class="meta">Chưa gắn ảnh nguồn; hình trên là minh họa.</p>'}
   <div class="panel"><h3>Định danh</h3><dl class="kv">
    <dt>Mã sản phẩm</dt><dd>${(it.codes || []).map(c => `<span class="code">${esc(c)}</span>`).join(' ') || '—'}</dd>
    ${(it.modelRefs || []).length ? `<dt>Mã tham chiếu</dt><dd>${it.modelRefs.map(c => `<span class="code">${esc(c)}</span>`).join(' ')} <span class="meta">chip, dòng hoặc SKU theo danh mục; không dùng để gộp mục</span></dd>` : ''}
    <dt>Mức xác minh</dt><dd>${esc(it.verification || (it.origin === 'catalog' ? 'Chưa xác minh' : 'Đối chiếu nguồn chính thức'))}</dd>${it.origin === 'co-ban' ? '<dt>Nguồn dữ liệu</dt><dd>Nhóm linh kiện cơ bản của Kho DIY: mô tả nguyên lý chung, chưa có thông số</dd>' : ''}
    ${it.difficulty ? `<dt>Độ khó</dt><dd>${esc(it.difficulty)}</dd>` : ''}
    ${it.origin === 'catalog' ? `<dt>Nguồn dữ liệu</dt><dd>Danh mục DIY Lab (${esc(it.catalog?.sheet || '')}, ${esc(it.catalog?.status || '')})</dd>` : ''}
    <dt>Hãng</dt><dd>${esc(it.brand || '—')}</dd><dt>Chip chính</dt><dd>${esc(it.chip || '—')}</dd>
    <dt>Loại</dt><dd>${esc(KIND[it.kind])}</dd><dt>Mã kho</dt><dd class="mono">${esc(it.id)}</dd>
    <dt>Chủ đề</dt><dd>${(it.topics || []).map(t => `<a class="chip" href="${esc(C.buildHash('kho', { topic: t }))}">${esc(t)}</a>`).join(' ')}</dd></dl></div>
   <div class="panel"><h3>Ngày tháng</h3><div class="dates">
    <div><span class="meta">Ngày phát hiện</span><b>${esc(fmtDate(d.discoveredAt?.date) || '—')}</b><span class="meta">${esc(d.discoveredAt?.evidence || '')}</span></div>
    <div><span class="meta">Ngày công bố</span><b>${d.announcedAt?.date ? esc(fmtDate(d.announcedAt.date)) : 'Chưa có'}</b><span class="meta">${d.announcedAt?.date ? `Bằng chứng: <a href="${esc(https(d.announcedAt.sourceUrl))}" target="_blank" rel="noopener">${esc(d.announcedAt.sourceLabel || host(d.announcedAt.sourceUrl))}</a>` : 'Không hiển thị ngày khi chưa có nguồn.'}</span></div></div></div>
   <div class="panel"><h3>Từ khóa ba ngôn ngữ</h3><dl class="kv"><dt>Tiếng Việt</dt><dd>${esc((kw.vi || []).join(', ') || '—')}</dd><dt>English</dt><dd>${esc((kw.en || []).join(', ') || '—')}</dd><dt>中文</dt><dd>${esc((kw.zh || []).join('、') || '—')}</dd></dl></div>
   ${S.owner ? `<div class="panel"><h3>Chủ sở hữu</h3><div class="chips"><a class="btn sm" href="#sua-${esc(it.id)}">Sửa mục</a>${it.status === 'hidden' ? `<button class="sm" data-act="restore" data-id="${esc(it.id)}">Khôi phục</button>` : `<button class="sm warn" data-act="hide" data-id="${esc(it.id)}">Ẩn mục</button>`}</div>
     <details><summary class="meta">Lịch sử thay đổi (${(it.history || []).length})</summary><ul class="meta">${(it.history || []).slice().reverse().map(h => `<li>${esc(fmtTime(h.at))}: ${esc(h.action)}</li>`).join('') || '<li>Chưa có</li>'}</ul></details></div>` : ''}
  </div><div>
   <h1 style="font-size:clamp(28px,4vw,40px)">${esc(it.nameVi || it.nameEn)}</h1>
   <p class="lead">${esc(it.nameEn && it.nameEn !== it.nameVi ? it.nameEn + ' · ' : '')}${esc(it.summary || '')}</p>
   ${it.summaryNote ? `<p class="meta">${esc(it.summaryNote)}.</p>` : ''}
   ${usesPanel(it)}
   ${it.kind === 'build' && (it.components || []).length ? `<div class="panel"><h3>Linh kiện sử dụng</h3><ul>${it.components.map(cid => { const c = itemById(cid); return `<li>${c ? `<a href="#sp-${esc(c.id)}">${esc(c.nameVi || c.nameEn)}</a>` : esc(cid)}</li>`; }).join('')}</ul></div>` : ''}
   <div class="panel"><h3>Thông số đã kiểm chứng</h3>${(it.specs || []).length ? `<table class="stack"><thead><tr><th>Thông số</th><th>Giá trị</th><th>Nguồn</th></tr></thead><tbody>${it.specs.map(s => `<tr><td data-l="Thông số">${esc(s.label)}</td><td data-l="Giá trị"><b>${esc(s.value)}</b></td><td data-l="Nguồn">${https(s.source) ? `<a href="${esc(s.source)}" target="_blank" rel="noopener">${esc(host(s.source))}</a>` : '<span class="pill hid">Thiếu nguồn</span>'}</td></tr>`).join('')}</tbody></table>` : '<p class="meta">Chưa có thông số có nguồn.</p>'}</div>
   <div class="panel"><h3>Liên kết</h3>${(it.links || []).length ? `<table class="stack"><thead><tr><th>Loại</th><th>Liên kết</th><th>Mức liên quan</th></tr></thead><tbody>${it.links.map(linkRow).join('')}</tbody></table>` : '<p class="meta">Chưa có liên kết.</p>'}</div>
   <div class="panel"><h3>Etsy và các sàn khác</h3>
    ${etsy.length ? `<ul>${etsy.map(l => `<li><a href="${esc(https(l.url))}" target="_blank" rel="noopener">${esc(l.label || 'Sản phẩm trên Etsy')}</a> <span class="rel-${esc(l.relevance)}">${esc(REL[l.relevance] || '')}</span></li>`).join('')}</ul>` : '<p class="meta">Chưa có link đúng sản phẩm trên Etsy.</p>'}
    ${mk.length ? `<ul>${mk.map(l => `<li><a href="${esc(https(l.url))}" target="_blank" rel="noopener">${esc(l.label || host(l.url))}</a> <span class="rel-${esc(l.relevance)}">${esc(REL[l.relevance] || '')}</span></li>`).join('')}</ul>` : '<p class="meta">Chưa có link đúng sản phẩm trên sàn khác.</p>'}
    <p class="meta">Nút dưới đây chỉ là tìm theo từ khóa, không phải link sản phẩm đã đối chiếu:</p>${searchButtons(term)}</div>
   <div class="panel"><h3>Dữ liệu nguồn đã đối chiếu</h3>${(it.sourceRecords || []).length ? `<table class="stack"><thead><tr><th>Nguồn</th><th>Trường đã đối chiếu</th><th>Ngày kiểm</th></tr></thead><tbody>${it.sourceRecords.map(r => `<tr><td data-l="Nguồn"><a href="${esc(https(r.url))}" target="_blank" rel="noopener">${esc(r.title || host(r.url))}</a></td><td data-l="Trường">${esc((r.fields || []).join(', '))}</td><td data-l="Ngày kiểm" class="num">${esc(fmtDate(r.checkedAt))}</td></tr>`).join('')}</tbody></table>` : '<p class="meta">Chưa gắn nguồn đối chiếu.</p>'}</div>
   ${(it.related || []).length || sameChip.length ? `<div class="panel"><h3>Mục liên quan</h3><ul>${(it.related || []).map(r => { const o = itemById(r.id); return o && visible(o) ? `<li><a href="#sp-${esc(o.id)}">${esc(o.nameVi || o.nameEn)}</a> <span class="meta">${esc(r.note || '')}</span></li>` : ''; }).join('')}</ul>
     ${sameChip.length ? `<p class="meta">Cùng chip ${esc(it.chip)} nhưng là sản phẩm riêng, không gộp: ${sameChip.map(o => `<a href="#sp-${esc(o.id)}">${esc(o.nameEn || o.nameVi)}</a>`).join(', ')}.</p>` : ''}</div>` : ''}
  </div></div></section>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (b) { e.preventDefault(); b.disabled = true; try { await act(b.dataset.act, b.dataset.id, b); } catch (err) { toast('Không lưu được: ' + (err.message || err)); } finally { b.disabled = false; } }
  if (e.target.id === 'more') { S.limit += 60; const p = C.parseHash(location.hash); renderList(p.view, Object.assign({}, p.filters, currentFilters())); return; }
  if (e.target.id === 'copyf') { const url = location.href; try { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết bộ lọc'); } catch (err) { toast('Liên kết: ' + location.hash); } }
});
async function act(a, id, btn) {
  const it = itemById(id);
  if (a === 'hide' || a === 'restore') {
    const patch = { status: a === 'hide' ? 'hidden' : 'published', history: hist(it, a === 'hide' ? 'Ẩn mục' : 'Khôi phục mục') };
    if (S.dbIds.has(id)) await save('items/' + id, patch, 'update');
    else { const full = Object.assign({}, it, patch); delete full.id; await save('items/' + id, full); } // mục danh mục: ghi bản ghi đè
    toast(a === 'hide' ? 'Đã ẩn mục' : 'Đã khôi phục mục');
  }
  if (a === 'reject') { await save('queue/' + id, { status: 'rejected', decidedAt: new Date().toISOString() }, 'update'); toast('Đã bỏ qua mục chờ'); }
  if (a === 'requeue') { await save('queue/' + id, { status: 'pending', decidedAt: null }, 'update'); toast('Đã đưa lại hàng chờ'); }
  if (a === 'attach') {
    const q = S.queue.find(x => x.id === id); const target = itemById(q.possibleMatch.itemId);
    const rec = { url: q.url, title: q.title, checkedAt: today(), fields: ['Tin liên quan từ bộ quét'], sourceId: q.sourceId, runId: q.runId };
    await save('items/' + target.id, { sourceRecords: (target.sourceRecords || []).concat([rec]), links: (target.links || []).concat([{ type: 'project', label: q.title.slice(0, 120), url: q.url, relevance: 'lien-quan' }]), history: hist(target, 'Gắn nguồn từ hàng chờ ' + q.id) }, 'update');
    await save('queue/' + id, { status: 'approved', itemId: target.id, decidedAt: new Date().toISOString() }, 'update');
    toast('Đã gắn nguồn vào ' + (target.nameEn || target.id));
  }
  if (a === 'toggle-src') { const s = S.sources.find(x => x.id === id); await save('sources/' + id, { enabled: !s.enabled }, 'update'); toast(s.enabled ? 'Đã tắt nguồn' : 'Đã bật nguồn'); }
  if (a === 'scan') await requestScan();
  if (a === 'publish-draft') await publishDraft(id);
}

/* ---------- Quét tay ---------- */
async function requestScan() {
  const now = new Date();
  const lock = S.lock;
  if (lock && lock.holder && lock.expiresAt && new Date(lock.expiresAt) > now) { toast('Đang có lượt quét giữ khóa đến ' + fmtTime(lock.expiresAt)); return; }
  const rid = 'q' + now.toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  await save('scanRequests/' + rid, { requestedAt: now.toISOString(), by: S.uid || '', status: 'queued', trigger: 'manual' });
  const tid = S.settings && S.settings.manualTriggerId;
  let fired = false;
  if (tid) {
    try { S.mcp = S.mcp || await claude.use('mcp'); if (S.mcp) { await S.mcp.callTool('Claude Code Remote', 'fire_trigger', { trigger_id: tid, text: 'Yêu cầu quét tay ' + rid }); fired = true; } } catch (err) { console.warn(err); }
  }
  await save('scanRequests/' + rid, { status: fired ? 'fired' : 'queued' }, 'update').catch(() => { });
  toast(fired ? 'Đã gửi lệnh quét. Kết quả hiện ở Lịch sử quét khi xong.' : 'Đã ghi yêu cầu quét. Lượt quét tay sẽ xử lý yêu cầu đang chờ (xem hướng dẫn).');
}

/* ---------- Tổng hợp nguồn ---------- */
/* ---------- Tổng hợp các link chú ý ---------- */
S.links = []; S.linkState = 'Đang tải…';
async function loadLinks() {
  try { const r = await fetch('data/links.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); S.links = await r.json(); S.linkState = ''; }
  catch (e) { S.linkState = 'Không tải được danh sách link: ' + (e.message || e); }
  render(true);
}
function viewLinks(f) {
  const t = f.topic || '';
  const topics = [...new Set(S.links.map(l => l.topic).filter(Boolean))];
  const rows = S.links.filter(l => !t || C.slug(l.topic) === t).sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
  return `<section class="wrap band"><h1>Tổng hợp các link chú ý</h1><p class="lead">Link tham khảo chủ sở hữu gửi, kèm tóm tắt ngắn nội dung trang. Tóm tắt dựa trên nội dung đọc được vào ngày kiểm tra.</p>
   ${topics.length > 1 ? `<div class="chips">${[['', 'Tất cả']].concat(topics.map(x => [C.slug(x), x])).map(([k, v]) => `<a class="chip" aria-pressed="${t === k}" href="${esc(C.buildHash('link-chu-y', { topic: k }))}">${esc(v)}</a>`).join('')}</div>` : ''}
   <p class="meta">${S.linkState || rows.length + ' link'}</p>
   ${rows.map(l => `<article class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${l.topic ? `<span class="pill">${esc(l.topic)}</span>` : ''}<span class="meta mono">${esc(host(l.url))}</span></div>
     <h3 style="margin:8px 0 4px"><a href="${esc(https(l.url))}" target="_blank" rel="noopener">${esc(l.title)}</a></h3>
     ${l.site ? `<div class="meta">${esc(l.site)}</div>` : ''}
     <p style="margin:8px 0">${esc(l.summary)}</p>
     ${l.why ? `<p class="meta"><b>Vì sao chú ý:</b> ${esc(l.why)}</p>` : ''}
     <p class="meta">Thêm ngày ${esc(fmtDate(l.addedAt))} · Kiểm tra nội dung ngày ${esc(fmtDate(l.checkedAt))}</p></article>`).join('')}
  </section>`;
}
function viewAggregate(f) {
  const rows = [];
  for (const it of S.items.filter(visible)) {
    for (const l of it.links || []) rows.push({ it, type: l.type, label: l.label, url: l.url, rel: l.relevance, kind: 'link' });
    for (const r of it.sourceRecords || []) rows.push({ it, type: 'record', label: r.title, url: r.url, rel: 'doi-chieu', fields: r.fields, date: r.checkedAt });
  }
  const byHost = {};
  rows.forEach(r => { const h = host(r.url); byHost[h] = (byHost[h] || 0) + 1; });
  const hosts = Object.entries(byHost).sort((a, b) => b[1] - a[1]);
  const max = hosts.length ? hosts[0][1] : 1;
  const t = f.topic || '';
  const shown = rows.filter(r => !t || (t === 'doi-chieu' ? r.type === 'record' : C.slug(r.type) === t));
  return `<section class="wrap band"><h1>Tổng hợp nguồn</h1><p class="lead">Mọi liên kết và dữ liệu nguồn đã đối chiếu của các mục đang hiển thị, gom theo trang và loại.</p>
   <div class="detail"><div class="panel"><h3>Theo trang nguồn</h3>${hosts.map(([h, n]) => `<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><span class="mono" style="font-size:14px">${esc(h)}</span><span class="num">${n}</span></div><div style="height:8px;background:var(--blue2);border-radius:4px"><div style="height:8px;border-radius:4px;background:var(--blue);width:${(n / max * 100).toFixed(1)}%"></div></div></div>`).join('') || '<p class="meta">Chưa có dữ liệu.</p>'}</div>
   <div><div class="chips">${[['', 'Tất cả'], ['doi-chieu', 'Dữ liệu đối chiếu'], ...Object.entries(LINK_TYPES).map(([k, v]) => [k, v])].map(([k, v]) => `<a class="chip" aria-pressed="${t === k}" href="${esc(C.buildHash('tong-hop', { topic: k }))}">${esc(v)}</a>`).join('')}</div>
   <div class="scroll"><table class="stack"><thead><tr><th>Mục</th><th>Loại</th><th>Liên kết</th><th>Mức liên quan</th></tr></thead><tbody>${shown.map(r => `<tr><td data-l="Mục"><a href="#sp-${esc(r.it.id)}">${esc(r.it.nameEn || r.it.nameVi)}</a></td><td data-l="Loại">${esc(r.type === 'record' ? 'Đối chiếu' : (LINK_TYPES[r.type] || r.type))}</td><td data-l="Liên kết"><a href="${esc(https(r.url))}" target="_blank" rel="noopener">${esc(r.label || host(r.url))}</a>${r.fields ? `<div class="meta">${esc(r.fields.join(', '))}</div>` : ''}</td><td data-l="Mức">${r.type === 'record' ? `<span class="rel-chinh-xac">Đã đối chiếu ${esc(fmtDate(r.date))}</span>` : `<span class="rel-${esc(r.rel)}">${esc(REL[r.rel] || 'Chưa đánh giá')}</span>`}</td></tr>`).join('') || '<tr><td colspan="4">Không có dòng nào.</td></tr>'}</tbody></table></div></div></div></section>`;
}

/* ---------- Nguồn theo dõi + lịch sử quét ---------- */
function viewSources() {
  const lock = S.lock; const now = new Date();
  const locked = lock && lock.holder && lock.expiresAt && new Date(lock.expiresAt) > now;
  return `<section class="wrap band"><h1>Nguồn theo dõi</h1>
   <p class="lead">Bộ quét chỉ gọi các nguồn đang bật dưới đây. Mỗi nguồn lưu trạng thái và lỗi riêng của lượt gần nhất.</p>
   <div class="panel"><div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
    <div><b>Khóa quét:</b> ${locked ? `<span class="pill err">Đang khóa</span> <span class="meta">bởi ${esc(lock.runId || lock.holder)} đến ${esc(fmtTime(lock.expiresAt))}</span>` : '<span class="pill ok">Đang trống</span>'}
     <div class="meta">Quét định kỳ: ${esc(S.settings?.schedule || 'chưa cấu hình')} · Lượt gần nhất: ${S.scans[0] ? esc(fmtTime(S.scans[0].startedAt)) : 'chưa có'}</div></div>
    ${S.owner ? `<button data-act="scan" ${locked ? 'disabled' : ''}>Yêu cầu quét ngay</button>` : ''}</div>
    ${S.owner && S.requests.length ? `<p class="meta">Yêu cầu quét gần đây: ${S.requests.slice(0, 5).map(r => `${esc(fmtTime(r.requestedAt))} (${esc(r.status)})`).join(' · ')}</p>` : ''}</div>
   <div class="scroll"><table class="stack"><thead><tr><th>Nguồn</th><th>Loại</th><th>Trạng thái</th><th>Lượt gần nhất</th><th>Lỗi gần nhất</th>${S.owner ? '<th></th>' : ''}</tr></thead><tbody>
   ${S.sources.map(s => `<tr><td data-l="Nguồn"><b>${esc(s.name)}</b><div class="meta mono">${esc(s.url)}</div><div class="meta">${esc(s.note || '')}</div></td><td data-l="Loại">${esc(s.type)} · ${esc(KIND[s.kind] || '')}</td>
    <td data-l="Trạng thái">${s.enabled ? '<span class="pill ok">Đang bật</span>' : '<span class="pill">Đang tắt</span>'} ${s.lastStatus ? `<span class="pill ${s.lastStatus === 'error' ? 'err' : 'ok'}">${esc(s.lastStatus === 'error' ? 'Lỗi' : 'Ổn')}</span>` : ''}</td>
    <td data-l="Lượt gần nhất">${s.lastRunAt ? `${esc(fmtTime(s.lastRunAt))}<div class="meta">tải ${esc(s.lastFetched ?? 0)}, mới ${esc(s.lastNew ?? 0)}</div>` : '—'}</td>
    <td data-l="Lỗi">${s.lastError ? `<span style="color:var(--hot)">${esc(s.lastError)}</span>` : '—'}</td>
    ${S.owner ? `<td><button class="sm ghost" data-act="toggle-src" data-id="${esc(s.id)}">${s.enabled ? 'Tắt' : 'Bật'}</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="6">${S.loaded ? 'Chưa cấu hình nguồn nào.' : 'Đang tải…'}</td></tr>`}</tbody></table></div>
   ${S.owner ? `<details class="panel" open><summary><b>Thêm nguồn</b></summary><p class="meta">Dán địa chỉ trang có danh sách sản phẩm mới (cửa hàng, trang tin, RSS). Lượt quét sau sẽ đọc trang này, tự thêm linh kiện mới vào Danh mục (bỏ trùng) kèm công dụng và dự án gợi ý.</p>
    <form id="srcform" class="f" style="margin-top:10px">
    <div class="row2"><label>Tên nguồn<input name="name" required placeholder="vd: Hshop - sản phẩm mới"></label><label>Địa chỉ trang<input name="url" type="url" required pattern="https://.*" placeholder="https://..."></label></div>
    <div class="row2"><label>Kiểu nguồn<select name="type"><option value="web-page">Trang web có danh sách sản phẩm</option><option value="rss">RSS/Atom (trang tin)</option><option value="web-search">Tìm theo từ khóa trên trang này</option><option value="github-releases">GitHub releases</option></select></label>
     <label>Loại trang<select name="platform"><option value="shop">Cửa hàng (có giá bán)</option><option value="maker">Hãng sản xuất</option><option value="news">Trang tin, blog, dự án</option></select></label></div>
    <div class="row2"><label>Từ khóa tìm <span class="hint">chỉ cho kiểu "tìm theo từ khóa"; cách nhau bằng dấu phẩy</span><input name="queries" placeholder="vd: máy tạo khói, sò nóng lạnh, pin 21V"></label>
     <label>Ghi chú cho bộ quét <span class="hint">không bắt buộc</span><input name="note" placeholder="vd: chỉ lấy module, bỏ phụ kiện"></label></div>
    <button>Lưu và bật nguồn</button></form></details>` : ''}
   <h2 style="margin-top:28px">Lịch sử quét</h2>
   ${S.scans.length ? S.scans.map(r => `<details class="panel"><summary><b>${esc(fmtTime(r.startedAt))}</b> · ${esc(r.trigger === 'scheduled' ? 'Định kỳ' : 'Quét tay')} · <span class="pill ${r.status === 'ok' ? 'ok' : r.status === 'failed' ? 'err' : 'hid'}">${esc({ ok: 'Thành công', partial: 'Một phần lỗi', failed: 'Lỗi', empty: 'Không gọi nguồn nào' }[r.status] || r.status)}</span> · mới ${esc(r.totals?.newItems ?? 0)}, trùng ${esc(r.totals?.duplicates ?? 0)}, lỗi ${esc(r.totals?.errors ?? 0)} <span class="meta mono">${esc(r.runId)}</span></summary>
     <table class="stack"><thead><tr><th>Nguồn</th><th>Kết quả</th><th>Tải</th><th>Khớp</th><th>Mới</th><th>Trùng</th></tr></thead><tbody>${(r.sources || []).map(s => `<tr><td data-l="Nguồn">${esc(s.name)}</td><td data-l="Kết quả">${s.status === 'error' ? `<span style="color:var(--hot)">Lỗi: ${esc(s.error)}</span>` : s.status === 'skipped' ? esc(s.note || 'Bỏ qua') : 'Ổn'}</td><td class="num" data-l="Tải">${esc(s.fetched ?? '')}</td><td class="num" data-l="Khớp">${esc(s.matched ?? '')}</td><td class="num" data-l="Mới">${esc(s.newCount ?? '')}</td><td class="num" data-l="Trùng">${esc(s.dupCount ?? '')}</td></tr>`).join('')}</tbody></table></details>`).join('') : `<div class="empty">${S.loaded ? 'Chưa có lượt quét nào.' : 'Đang tải…'}</div>`}
   ${S.errors.length ? `<h2 style="margin-top:28px">Nhật ký lỗi theo nguồn</h2><table class="stack"><thead><tr><th>Lúc</th><th>Nguồn</th><th>Lỗi</th></tr></thead><tbody>${S.errors.map(e => `<tr><td data-l="Lúc">${esc(fmtTime(e.at))}</td><td data-l="Nguồn">${esc(e.sourceName || e.sourceId)}</td><td data-l="Lỗi">${esc(e.message)}</td></tr>`).join('')}</tbody></table>` : ''}
  </section>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id === 'srcform') {
    e.preventDefault(); const fd = new FormData(e.target);
    const url = String(fd.get('url') || '').trim();
    let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (err) { toast('Địa chỉ không hợp lệ'); return; }
    let id = C.slug(fd.get('name') || host).slice(0, 40) || C.slug(host);
    if (S.sources.some(s => s.id === id)) id = id + '-' + C.hash(url).slice(0, 4);
    if (S.sources.some(s => C.canonicalUrl(s.url) === C.canonicalUrl(url))) { toast('Nguồn này đã có trong danh sách'); return; }
    const type = fd.get('type');
    try { await save('sources/' + id, { name: fd.get('name'), type, kind: 'component', url, platform: fd.get('platform') || 'web', match: [],
      queries: type === 'web-search' ? list(fd.get('queries')) : [], domains: type === 'web-search' ? [host] : [],
      enabled: true, note: [fd.get('note'), 'Thêm bởi chủ sở hữu ' + today()].filter(Boolean).join(' · ') }); toast('Đã lưu và bật nguồn. Lượt quét sau sẽ đọc nguồn này.'); e.target.reset(); } catch (err) { toast('Không lưu được: ' + err.message); }
  }
  if (e.target.id === 'itemform') { e.preventDefault(); await submitItem(e.target); }
});

/* ---------- SourceRadar ---------- */
function viewRadar(f) {
  return `<section class="hero band"><div class="wrap" style="grid-template-columns:1fr"><div>
   <h1>Tra cứu SourceRadar</h1><p class="lead">Nhập mã, tên hay từ khóa. Radar xếp đúng biến thể lên đầu, cho biết vì sao khớp, rồi mở tìm kiếm theo từ khóa trên các sàn và kho dự án.</p>
   <div class="searchbox"><input id="rq" type="search" placeholder="VD: ESP32C3DevKitM1, pico-2-w, uno r4, 树莓派" value="${esc((f.q || '').replace(/-/g, ' '))}" autocomplete="off" aria-label="Mã hoặc từ khóa"></div></div></div></section>
   <section class="wrap band"><div id="rres"></div></section>`;
}
function renderRadar(f) {
  const q = (f.q || '').replace(/-/g, ' ').trim();
  const out = $('#rres'); if (!out) return;
  if (!q) { out.innerHTML = '<div class="empty">Nhập mã hoặc từ khóa để tra.</div>'; return; }
  const rows = C.search(S.items.filter(visible), q);
  const qrows = S.owner ? S.queue.filter(x => x.status === 'pending' && C.score({ codes: x.codes, nameEn: x.title, summary: x.summary }, q) > 0) : [];
  out.innerHTML = `<h2>Trong kho (${rows.length})</h2>${rows.length ? `<table class="stack"><thead><tr><th>Mục</th><th>Mã</th><th>Vì sao khớp</th><th>Điểm</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td data-l="Mục"><a href="#sp-${esc(r.it.id)}">${esc(r.it.nameVi || r.it.nameEn)}</a>${i === 0 && r.s >= 1000 ? ' <span class="pill ok">Biến thể đúng</span>' : ''}<div class="meta">${esc(r.it.brand || '')}${r.it.chip ? ' · chip ' + esc(r.it.chip) : ''}</div></td><td data-l="Mã">${(r.it.codes || []).map(c => `<span class="code">${esc(c)}</span>`).join(' ')}</td><td data-l="Vì sao">${esc(why(r.it, q))}</td><td class="num" data-l="Điểm">${r.s}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Chưa có trong kho.</div>'}
   ${S.owner ? `<h2 style="margin-top:24px">Trong hàng chờ duyệt (${qrows.length})</h2>${qrows.map(x => `<p><a href="${esc(https(x.url))}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="meta">${esc(x.sourceName)}</span> · <a href="#tao-${esc(x.id)}">Tạo mục</a></p>`).join('') || '<p class="meta">Không có.</p>'}` : ''}
   <h2 style="margin-top:24px">Tìm theo từ khóa trên các nền tảng</h2><p class="meta">Đây là liên kết tìm kiếm, chưa phải sản phẩm đã đối chiếu.</p>${searchButtons(q)}`;
}

/* ---------- Form thêm / sửa ---------- */
function repSpec(s = {}) { return `<div class="rep" data-rep="spec"><input aria-label="Thông số" placeholder="Thông số" value="${esc(s.label || '')}"><input aria-label="Giá trị" placeholder="Giá trị" value="${esc(s.value || '')}"><input aria-label="URL nguồn" type="url" placeholder="https://… nguồn kiểm chứng" value="${esc(s.source || '')}"><button type="button" class="sm ghost" data-del>Xóa</button></div>`; }
function repLink(l = {}) { return `<div class="rep l" data-rep="link"><select aria-label="Loại">${Object.entries(LINK_TYPES).map(([k, v]) => `<option value="${k}" ${l.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select><input aria-label="Tên" placeholder="Tên liên kết" value="${esc(l.label || '')}"><input aria-label="URL" type="url" placeholder="https://…" value="${esc(l.url || '')}"><select aria-label="Mức liên quan">${Object.entries(REL).map(([k, v]) => `<option value="${k}" ${l.relevance === k ? 'selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="sm ghost" data-del>Xóa</button></div>`; }
function viewForm(it, q) {
  if (!S.owner && !S.loaded) return '<div class="wrap band"><p class="meta">Đang tải…</p></div>';
  const editing = !!it;
  const d = it || { kind: 'build', codes: q ? q.codes : [], nameEn: q ? q.title : '', summary: q ? q.summary : '', links: q ? [{ type: 'project', label: q.title, url: q.url, relevance: 'chinh-xac' }] : [], specs: [], keywords: {}, image: { kind: 'illustration', motif: q && q.kind === 'component' ? 'board' : 'build' } };
  if (q && !it) d.kind = q.kind || 'component';
  const comps = S.items.filter(i => i.kind === 'component' && i.status === 'published');
  const ann = it?.dates?.announcedAt || (q && q.publishedAt ? { date: q.publishedAt, sourceUrl: q.url, sourceLabel: 'Ngày đăng của ' + q.sourceName } : {});
  return `<section class="wrap band"><h1>${editing ? 'Sửa mục' : q ? 'Tạo mục từ hàng chờ' : 'Thêm thành phẩm'}</h1>
   ${q ? `<div class="note">Từ hàng chờ: <a href="${esc(https(q.url))}" target="_blank" rel="noopener">${esc(q.title)}</a> · ${esc(q.sourceName)} · phát hiện ${esc(fmtTime(q.discoveredAt))}${q.possibleMatch ? `<br>Có thể trùng với <a href="#sp-${esc(q.possibleMatch.itemId)}">${esc(q.possibleMatch.itemId)}</a>: chỉ tạo mục mới nếu đây là sản phẩm khác.` : ''}</div>` : ''}
   ${!S.owner ? '<div class="note">Bạn không phải chủ sở hữu: mục sẽ vào hàng chờ duyệt.</div>' : ''}
   <form class="f" id="itemform" data-edit="${esc(it ? it.id : '')}" data-queue="${esc(q ? q.id : '')}" novalidate>
    <div class="row2"><label>Loại<select name="kind"><option value="build" ${d.kind === 'build' ? 'selected' : ''}>DIY hoàn thiện</option><option value="component" ${d.kind === 'component' ? 'selected' : ''}>Linh kiện</option></select></label>
     <label>Hãng / tác giả<input name="brand" value="${esc(d.brand || '')}"></label></div>
    <div class="row2"><label>Tên tiếng Việt *<input name="nameVi" required value="${esc(d.nameVi || '')}"></label><label>Tên tiếng Anh<input name="nameEn" value="${esc(d.nameEn || '')}"></label></div>
    <div class="row2"><label>Mã / biến thể <span class="hint">cách nhau bằng dấu phẩy, ghi đúng biến thể</span><input name="codes" value="${esc((d.codes || []).join(', '))}"></label><label>Chip chính <span class="hint">chỉ để tham khảo, không dùng để gộp mục</span><input name="chip" value="${esc(d.chip || '')}"></label></div>
    <label>Chủ đề <span class="hint">cách nhau bằng dấu phẩy</span><input name="topics" value="${esc((d.topics || []).join(', '))}"></label>
    <label>Tóm tắt<textarea name="summary">${esc(d.summary || '')}</textarea></label>
    <div class="row2"><label>Chức năng<textarea name="function">${esc(d.function || '')}</textarea></label><label>Nguyên lý<textarea name="principle">${esc(d.principle || '')}</textarea></label></div>
    <div class="row2"><label>Công dụng<textarea name="uses">${esc(d.uses || '')}</textarea></label><label>Ví dụ <span class="hint">mỗi dòng một ví dụ</span><textarea name="examples">${esc((d.examples || []).join('\n'))}</textarea></label></div>
    <div class="row2"><label>Công dụng (ngắn gọn)<textarea name="congDung">${esc(d.congDung || '')}</textarea></label><label>Dùng vào việc gì<textarea name="viecDung">${esc(d.viecDung || '')}</textarea></label></div>
    <label>Dự án thực tế có thể làm <span class="hint">mỗi dòng một dự án</span><textarea name="duAn">${esc((d.duAn || []).join('\n'))}</textarea></label>
    ${comps.length ? `<fieldset><legend>Linh kiện sử dụng</legend><div class="chips">${comps.map(c => `<label class="chip" style="font-weight:400"><input type="checkbox" name="components" value="${esc(c.id)}" style="width:auto;min-height:0;margin-right:6px" ${(d.components || []).includes(c.id) ? 'checked' : ''}>${esc(c.nameEn || c.nameVi)}</label>`).join('')}</div></fieldset>` : ''}
    <fieldset><legend>Thông số đã kiểm chứng</legend><p class="hint">Mỗi thông số phải có URL nguồn https. Dòng thiếu nguồn sẽ không được lưu.</p><div id="specs">${(d.specs || []).map(repSpec).join('') || repSpec()}</div><button type="button" class="sm ghost" data-add="spec">+ Thêm thông số</button></fieldset>
    <fieldset><legend>Liên kết (hãng, nhà bán, datasheet, video, dự án, mô phỏng, Etsy, sàn khác)</legend><div id="links">${(d.links || []).map(repLink).join('') || repLink()}</div><button type="button" class="sm ghost" data-add="link">+ Thêm liên kết</button></fieldset>
    <fieldset><legend>Từ khóa ba ngôn ngữ</legend><div class="row2"><label>Tiếng Việt<input name="kwvi" value="${esc((d.keywords?.vi || []).join(', '))}"></label><label>English<input name="kwen" value="${esc((d.keywords?.en || []).join(', '))}"></label><label>中文<input name="kwzh" value="${esc((d.keywords?.zh || []).join(', '))}"></label></div></fieldset>
    <fieldset><legend>Ảnh</legend><div class="row2"><label>Minh họa<select name="motif">${Object.entries(MOTIFS).map(([k, v]) => `<option value="${k}" ${d.image?.motif === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>Link ảnh gốc tại nguồn <span class="hint">trang chứa ảnh đúng sản phẩm, nếu có</span><input name="imgsrc" type="url" value="${esc(d.image?.sourceUrl || '')}"></label></div><label>Ghi công ảnh<input name="imgcredit" value="${esc(d.image?.credit || '')}"></label></fieldset>
    <fieldset><legend>Ngày công bố</legend><p class="hint">Chỉ nhập khi có bằng chứng. Ngày phát hiện được ghi tự động.</p><div class="row2"><label>Ngày công bố<input name="annDate" type="date" value="${esc(ann.date || '')}"></label><label>URL bằng chứng<input name="annUrl" type="url" value="${esc(ann.sourceUrl || '')}"></label></div><label>Mô tả bằng chứng<input name="annLabel" value="${esc(ann.sourceLabel || '')}"></label></fieldset>
    <label style="font-weight:400"><span><input type="checkbox" name="notdup" style="width:auto;min-height:0"> Tôi đã kiểm tra: đây là sản phẩm khác dù có mã hoặc nguồn giống mục đã có</span></label>
    <div id="formerr" role="alert"></div>
    <div class="chips">${S.owner ? `<button name="go" value="publish">${editing ? 'Lưu thay đổi' : 'Đăng ngay'}</button>${editing ? '' : '<button name="go" value="queue" class="ghost">Đưa vào hàng chờ duyệt</button>'}` : '<button name="go" value="queue">Gửi vào hàng chờ</button>'}<a class="btn ghost" href="${it ? '#sp-' + esc(it.id) : '#kho'}">Hủy</a></div>
   </form></section>`;
}
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]'); if (add) { e.preventDefault(); $(add.dataset.add === 'spec' ? '#specs' : '#links').insertAdjacentHTML('beforeend', add.dataset.add === 'spec' ? repSpec() : repLink()); }
  const del = e.target.closest('[data-del]'); if (del) { e.preventDefault(); del.closest('.rep').remove(); }
});
let submitter = 'publish';
document.addEventListener('click', e => { const b = e.target.closest('#itemform button[name=go]'); if (b) submitter = b.value; });
async function submitItem(form) {
  const fd = new FormData(form); const errs = [];
  const editId = form.dataset.edit, qid = form.dataset.queue;
  const old = editId ? itemById(editId) : null;
  const q = qid ? S.queue.find(x => x.id === qid) : null;
  const specs = $$('[data-rep=spec]', form).map(r => { const [a, b, c] = $$('input', r).map(i => i.value.trim()); return { label: a, value: b, source: c }; }).filter(s => s.label || s.value);
  const bad = specs.filter(s => !https(s.source)); if (bad.length) errs.push(`${bad.length} thông số thiếu URL nguồn https.`);
  const links = $$('[data-rep=link]', form).map(r => { const [t, rel] = $$('select', r).map(s => s.value); const [label, url] = $$('input', r).map(i => i.value.trim()); return { type: t, label, url, relevance: rel }; }).filter(l => l.url || l.label);
  if (links.some(l => !https(l.url))) errs.push('Mọi liên kết phải bắt đầu bằng https://.');
  if (!String(fd.get('nameVi')).trim()) errs.push('Cần tên tiếng Việt.');
  const annDate = fd.get('annDate'), annUrl = String(fd.get('annUrl') || '').trim();
  if (annDate && !https(annUrl)) errs.push('Ngày công bố cần URL bằng chứng.');
  const codes = list(fd.get('codes'));
  const draft = { codes, links };
  const others = S.items.filter(i => i.id !== editId);
  const dup = C.findDuplicate(others, Object.assign({}, draft, { url: links[0]?.url || '' }));
  if (dup && !fd.get('notdup')) errs.push(`Có thể trùng với mục “${dup.itemId}” (theo ${dup.by === 'url' ? 'liên kết' : 'mã'}). Kiểm tra rồi đánh dấu ô xác nhận nếu là sản phẩm khác.`);
  if (errs.length) { $('#formerr').innerHTML = `<div class="note hot">${errs.map(esc).join('<br>')}</div>`; return; }
  const now = new Date().toISOString();
  const nameVi = String(fd.get('nameVi')).trim(), nameEn = String(fd.get('nameEn') || '').trim();
  let id = editId || C.slug(codes[0] ? (fd.get('brand') + ' ' + codes[0]) : (nameEn || nameVi)).slice(0, 60) || ('muc-' + Date.now());
  if (!editId && S.items.some(i => i.id === id)) id += '-' + C.hash(now).slice(0, 4);
  const item = {
    kind: fd.get('kind'), nameVi, nameEn, codes, brand: String(fd.get('brand') || '').trim(), chip: String(fd.get('chip') || '').trim(),
    topics: list(fd.get('topics')), summary: fd.get('summary'), function: fd.get('function'), principle: fd.get('principle'), uses: fd.get('uses'), congDung: fd.get('congDung') || '', viecDung: fd.get('viecDung') || '', duAn: String(fd.get('duAn') || '').split('\n').map(x => x.trim()).filter(Boolean),
    examples: String(fd.get('examples') || '').split('\n').map(s => s.trim()).filter(Boolean), components: fd.getAll('components'),
    specs: specs.filter(s => https(s.source)), links,
    keywords: { vi: list(fd.get('kwvi')), en: list(fd.get('kwen')), zh: list(fd.get('kwzh')) },
    image: { kind: https(fd.get('imgsrc')) ? 'source-link' : 'illustration', motif: fd.get('motif'), sourceUrl: https(fd.get('imgsrc')) || null, credit: fd.get('imgcredit') || null, label: 'Minh họa, không phải ảnh sản phẩm' },
    dates: {
      discoveredAt: old?.dates?.discoveredAt || (q ? { date: String(q.discoveredAt).slice(0, 10), evidence: 'Bộ quét, lượt ' + q.runId + ' (' + q.sourceName + ')' } : { date: today(), evidence: 'Thêm tay qua form' }),
      announcedAt: annDate ? { date: annDate, sourceUrl: annUrl, sourceLabel: String(fd.get('annLabel') || '').trim() || host(annUrl) } : null
    },
    sourceRecords: (old?.sourceRecords || []).concat(q ? [{ url: q.url, title: q.title, checkedAt: today(), fields: ['Tiêu đề', 'Ngày đăng'], sourceId: q.sourceId, runId: q.runId }] : []),
    related: old?.related || [],
  };
  try {
    if (submitter === 'queue' || !S.owner) {
      const key = 'f' + C.hash(id + now);
      await save('queue/' + key, { status: 'pending', origin: 'form', kind: item.kind, title: nameVi, url: links[0]?.url || '', summary: item.summary || '', codes, discoveredAt: now, dedupeKey: key, sourceName: 'Form thêm thành phẩm', draft: item, possibleMatch: dup ? { itemId: dup.itemId, by: dup.by } : null, by: S.uid || '' });
      toast('Đã đưa vào hàng chờ duyệt'); setHash(S.owner ? '#duyet' : '#kho'); return;
    }
    item.status = old ? old.status : 'published';
    item.history = (old?.history || []).concat([{ at: now, action: old ? 'Sửa mục' : (q ? 'Tạo từ hàng chờ ' + q.id : 'Thêm qua form'), by: S.uid || '' }]);
    await save('items/' + id, item);
    if (q) await save('queue/' + q.id, { status: 'approved', itemId: id, decidedAt: now }, 'update');
    toast(old ? 'Đã lưu thay đổi' : 'Đã đăng mục'); setHash('#sp-' + id);
  } catch (err) { $('#formerr').innerHTML = `<div class="note hot">Không lưu được: ${esc(err.message || err)}</div>`; }
}

/* ---------- Duyệt (chủ sở hữu) ---------- */
function viewReview() {
  if (!S.owner) return '<div class="wrap band"><div class="note hot">Chỉ chủ sở hữu mở được trang duyệt.</div></div>';
  const pend0 = S.queue.filter(x => x.status === 'pending').sort((a, b) => String(b.discoveredAt).localeCompare(String(a.discoveredAt)));
  const pend = pend0;
  const done = S.queue.filter(x => x.status !== 'pending').sort((a, b) => String(b.decidedAt || '').localeCompare(String(a.decidedAt || ''))).slice(0, 30);
  const hidden = S.items.filter(i => i.status === 'hidden');
  const qcard = x => `<div class="panel"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill">${esc({ form: 'Từ form', catalog: 'Từ danh mục' }[x.origin] || 'Từ bộ quét')}</span>${x.verification ? `<span class="pill">${esc(x.verification)}</span>` : ''}<span class="pill">${esc(KIND[x.kind] || '')}</span>${x.possibleMatch ? `<span class="pill hid">Có thể trùng: ${esc(x.possibleMatch.itemId)}</span>` : ''}</div>
    <h3 style="margin:8px 0 4px;color:var(--ink)">${https(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</h3>
    <p class="meta">${esc(x.sourceName || '')} · Phát hiện ${esc(fmtTime(x.discoveredAt))}${x.publishedAt ? ' · Nguồn đăng ngày ' + esc(fmtDate(x.publishedAt)) : ''}${(x.codes || []).length ? ' · Mã: ' + x.codes.map(c => `<span class="code">${esc(c)}</span>`).join(' ') : ''}</p>
    ${x.summary ? `<p style="font-size:15px">${esc(x.summary)}</p>` : ''}
    <div class="chips">${x.draft ? `<button class="sm" data-act="publish-draft" data-id="${esc(x.id)}">Duyệt và đăng</button>` : `<a class="btn sm" href="#tao-${esc(x.id)}">Tạo mục</a>`}${x.possibleMatch ? `<button class="sm ghost" data-act="attach" data-id="${esc(x.id)}">Gắn làm nguồn của ${esc(x.possibleMatch.itemId)}</button>` : ''}<button class="sm ghost" data-act="reject" data-id="${esc(x.id)}">Bỏ qua</button></div></div>`;
  return `<section class="wrap band"><h1>Duyệt và quản lý</h1>
   <p class="lead">${pend.length} mục chờ duyệt · ${hidden.length} mục đang ẩn. Mục từ bộ quét chỉ vào kho khi bạn tạo hoặc gắn.</p>
   <h2>Hàng chờ duyệt</h2>${pend.map(qcard).join('') || '<div class="empty">Hàng chờ trống.</div>'}
   <h2 style="margin-top:28px">Mục đang ẩn</h2>${hidden.length ? `<table class="stack"><thead><tr><th>Mục</th><th>Lần đổi cuối</th><th></th></tr></thead><tbody>${hidden.map(i => `<tr><td data-l="Mục"><a href="#sp-${esc(i.id)}">${esc(i.nameVi || i.nameEn)}</a></td><td data-l="Lần đổi">${esc(fmtTime((i.history || []).slice(-1)[0]?.at))}</td><td><button class="sm" data-act="restore" data-id="${esc(i.id)}">Khôi phục</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Không có mục ẩn.</div>'}
   <h2 style="margin-top:28px">Đã xử lý gần đây</h2>${done.length ? `<table class="stack"><thead><tr><th>Mục chờ</th><th>Kết quả</th><th></th></tr></thead><tbody>${done.map(x => `<tr><td data-l="Mục chờ">${esc(x.title)}</td><td data-l="Kết quả">${x.status === 'approved' ? x.videoId ? `Đã đăng vào <a href="#video">Video DIY</a>` : `Đã duyệt${x.itemId ? ` → <a href="#sp-${esc(x.itemId)}">${esc(x.itemId)}</a>` : ''}` : 'Đã bỏ qua'}</td><td>${x.status === 'rejected' ? `<button class="sm ghost" data-act="requeue" data-id="${esc(x.id)}">Đưa lại hàng chờ</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="meta">Chưa có.</p>'}
  </section>`;
}
async function publishDraft(id) {
  {
    const x = S.queue.find(q => q.id === id); const now = new Date().toISOString();
    if (x.kind === 'video') {
      const vd = Object.assign({}, x.draft); const vid = vd.id; delete vd.id;
      if (allVideos().some(v => v.id === vid && v.status !== 'hidden')) { await save('queue/' + id, { status: 'rejected', decidedAt: now, note: 'Đã có trong Video DIY' }, 'update'); toast('Video này đã có, đã bỏ khỏi hàng chờ'); return; }
      await save('videos/' + vid, Object.assign(vd, { status: 'published', history: [{ at: now, action: 'Duyệt từ hàng chờ ' + id, by: S.uid || '' }] }));
      await save('queue/' + id, { status: 'approved', videoId: vid, decidedAt: now }, 'update');
      toast('Đã đăng vào Video DIY'); return;
    }
    let iid = x.draft.id && !S.byId.has(x.draft.id) ? x.draft.id : C.slug(x.draft.codes?.[0] ? x.draft.brand + ' ' + x.draft.codes[0] : (x.draft.nameEn || x.draft.nameVi)).slice(0, 60) || 'muc-' + Date.now();
    if (S.items.some(i => i.id === iid)) iid += '-' + C.hash(now).slice(0, 4);
    const dd = Object.assign({}, x.draft); delete dd.id;
    await save('items/' + iid, Object.assign(dd, { status: 'published', history: [{ at: now, action: 'Duyệt từ hàng chờ ' + id, by: S.uid || '' }] }));
    await save('queue/' + id, { status: 'approved', itemId: iid, decidedAt: now }, 'update');
    toast('Đã duyệt và đăng');
  }
}

/* ---------- Video DIY máy móc lạ ---------- */
const VTOPIC = { 'khoi-suong': 'Máy khói, sương, tạo ẩm', 'lam-mat': 'Điều hòa, làm lạnh, Peltier', 'nuoc': 'Nước từ không khí, lọc nước biển', 'nhien-lieu': 'Nhiên liệu, khí gỗ, HHO', 'loc-xoay': 'Lốc xoáy, khí động', 'lien-lac': 'Liên lạc, LoRa, vô tuyến', 'robot': 'Robot, máy tự động', 'che-tao': 'Chế tạo, khuôn, in 3D, thiết kế', 'sinh-ton': 'Sinh tồn, vật liệu', 'khac': 'Máy lạ khác' };
const VTYPE = { video: 'Video', 'bai-viet': 'Bài hướng dẫn trên web', 'tim-kiem': 'Gợi ý tìm kiếm' };
const VFMT = { 'huong-dan': 'Hướng dẫn làm', xem: 'Video để xem', 'bai-bao': 'Bài giới thiệu', tim: 'Tìm kiếm' };
const VPLAT = { youtube: 'YouTube', instructables: 'Instructables', hackaday: 'Hackaday', 'hackaday.io': 'Hackaday.io', hackster: 'Hackster', makezine: 'Make:', adafruit: 'Adafruit Learn', offgridweb: 'OffGridWeb', tiktok: 'TikTok', facebook: 'Facebook', bilibili: 'Bilibili', web: 'Trang web khác' };
const VSEARCH = [['YouTube', 'https://www.youtube.com/results?search_query='], ['Google Video', 'https://www.google.com/search?tbm=vid&q='], ['Bilibili', 'https://search.bilibili.com/all?keyword='], ['TikTok', 'https://www.tiktok.com/search?q='], ['Instructables', 'https://www.instructables.com/search/?q='], ['Hackaday', 'https://hackaday.com/?s='], ['Hackster', 'https://www.hackster.io/search?q=']];
const VIDEAS = { 'khoi-suong': ['DIY fog machine', 'máy tạo khói tự chế', '自制烟雾机'], 'lam-mat': ['DIY air conditioner', 'điều hòa mini tự chế', '自制空调'], 'nuoc': ['DIY water from air', 'lọc nước biển thành nước ngọt', '空气取水'], 'nhien-lieu': ['DIY wood gas generator', 'máy khí hóa củi', '自制木煤气'], 'loc-xoay': ['DIY tornado machine', 'máy tạo lốc xoáy', '龙卷风制造机'], 'lien-lac': ['DIY LoRa long range', 'tự làm bộ đàm LoRa', 'LoRa 远距离 DIY'], 'robot': ['DIY robot build', 'tự chế robot', '自制机器人'], 'che-tao': ['DIY injection mold', 'tự làm khuôn nhựa', '自制注塑模具'], 'sinh-ton': ['DIY survival gadget', 'đồ sinh tồn tự chế', '野外生存 DIY'], 'khac': ['strange DIY machine', 'chế máy lạ', '奇怪的发明'] };
S.videos = []; S.dbVideos = []; S.videoState = 'Đang tải danh sách video…';
function ytId(u) { const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; }
function vPlatform(u) { const h = host(u); if (/youtube\.com$|youtu\.be$/.test(h)) return 'youtube'; for (const k of ['instructables', 'hackster', 'makezine', 'adafruit', 'tiktok', 'facebook', 'bilibili']) if (h.includes(k)) return k; if (h === 'hackaday.io') return 'hackaday.io'; if (h.includes('hackaday')) return 'hackaday'; return 'web'; }
function allVideos() { const m = new Map(); for (const v of S.videos) m.set(v.id, v); for (const v of S.dbVideos) m.set(v.id, Object.assign({}, m.get(v.id) || {}, v)); return [...m.values()]; }
async function loadVideos() {
  try { const r = await fetch('videos.json'); if (!r.ok) throw new Error('HTTP ' + r.status); S.videos = await r.json(); S.videoState = ''; } catch (e) { S.videoState = 'Không tải được danh sách video: ' + (e.message || e); }
  if (C.parseHash(location.hash).view === 'video') renderVideos();
}
function vHay(v) { return C.fold([v.title, v.channel, VTOPIC[v.topic], v.topic, VPLAT[v.platform], v.note, ytId(v.url), (v.tags || []).join(' ')].join(' ')); }
function vArt(v) {
  const hue = parseInt(C.hash(v.topic || 'x').slice(0, 2), 16) % 50;
  const ic = { 'khoi-suong': '<g fill="#cfe0ff" opacity=".85"><circle cx="210" cy="70" r="16"/><circle cx="232" cy="58" r="20"/><circle cx="258" cy="70" r="15"/></g><rect x="150" y="80" width="56" height="40" rx="6" fill="#2a3146"/><rect x="200" y="94" width="16" height="10" fill="#9fb0d4"/>',
    'lam-mat': '<rect x="170" y="56" width="90" height="64" rx="8" fill="#2a3146"/><g stroke="#7fd1ff" stroke-width="3"><path d="M215 64v48M195 76l40 24M235 76l-40 24"/></g>',
    'nuoc': '<path d="M215 50c18 26 28 40 28 54a28 28 0 0 1-56 0c0-14 10-28 28-54Z" fill="#5fb0ff"/>',
    'nhien-lieu': '<rect x="186" y="60" width="40" height="64" rx="4" fill="#2a3146"/><path d="M206 58c-12-14 6-22 0-34 14 10 14 22 6 34Z" fill="#ff8c6b"/><path d="M226 80h30v10" stroke="#9fb0d4" stroke-width="5" fill="none"/>',
    'loc-xoay': '<g stroke="#cfe0ff" stroke-width="4" fill="none"><path d="M180 56h70M188 72h54M196 88h38M204 104h22M210 118h10"/></g>',
    'lien-lac': '<rect x="196" y="64" width="34" height="56" rx="5" fill="#2a3146"/><path d="M213 64V40" stroke="#9fb0d4" stroke-width="4"/><g stroke="#7fd1ff" stroke-width="3" fill="none"><path d="M236 44a20 20 0 0 1 0 24M244 38a30 30 0 0 1 0 36"/></g>',
    robot: '<rect x="188" y="52" width="50" height="36" rx="8" fill="#2a3146"/><circle cx="203" cy="70" r="5" fill="#7fd1ff"/><circle cx="223" cy="70" r="5" fill="#7fd1ff"/><rect x="196" y="92" width="34" height="30" rx="4" fill="#3a4660"/>',
    'che-tao': '<rect x="176" y="54" width="80" height="60" rx="4" fill="none" stroke="#9fb0d4" stroke-width="4"/><rect x="204" y="70" width="24" height="24" fill="#ff8c6b"/><path d="M216 54v16" stroke="#9fb0d4" stroke-width="4"/>',
    'sinh-ton': '<path d="M176 118l40-64 40 64Z" fill="#2a3146" stroke="#9fb0d4" stroke-width="3"/>' }[v.topic] || '<g fill="#9fb0d4"><circle cx="196" cy="88" r="14"/><circle cx="236" cy="88" r="14"/></g><path d="M196 88h40" stroke="#ff8c6b" stroke-width="4"/>';
  const play = v.type === 'tim-kiem' ? '<circle cx="96" cy="84" r="24" fill="none" stroke="#fff" stroke-width="6"/><path d="M114 102l20 20" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' : v.type === 'video' ? '<rect x="58" y="58" width="80" height="56" rx="12" fill="#ff3b30"/><path d="M90 72v28l24-14Z" fill="#fff"/>' : '<rect x="64" y="50" width="64" height="76" rx="4" fill="#f4f7ff"/><g stroke="#8a96b3" stroke-width="3"><path d="M74 66h44M74 78h44M74 90h30M74 102h40"/></g>';
  const grid = '<defs><pattern id="gv" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="rgba(160,190,255,.16)"/></pattern></defs>';
  return `<svg viewBox="0 0 320 180" role="img" aria-label="Minh họa ${esc(VTOPIC[v.topic] || '')}">${grid}<rect width="320" height="180" fill="hsl(${215 + hue} 55% 22%)"/><rect width="320" height="180" fill="url(#gv)"/>${play}${ic}<text x="160" y="160" fill="#dfe8ff" font-family="IBM Plex Mono,monospace" font-size="12" text-anchor="middle">${esc(VPLAT[v.platform] || host(v.url))}</text></svg>`;
}
function viewVideo(f) {
  return `<section class="hero band"><div class="wrap"><div>
    <h1>Video DIY máy móc lạ</h1>
    <p class="lead">Video hướng dẫn và video để xem về các máy tự chế lạ, mới: máy khói, điều hòa mini, lấy nước từ không khí, khí gỗ, lốc xoáy, LoRa… gom từ YouTube và các trang DIY. Tiêu đề và kênh chỉ ghi khi đã kiểm tra; gợi ý tìm kiếm được tách riêng.</p>
    <div class="stats" id="vstats"></div></div>
    <div class="heroart">${vArt({ topic: 'khoi-suong', type: 'video', platform: 'youtube', url: '' })}<span class="tag">Minh họa</span></div></div></section>
   <section class="wrap band">
   <div class="toolbar" role="search">
    <label style="flex:3 1 260px">Tìm video<input id="vq" type="search" placeholder="VD: fog machine, điều hòa mini, NightHawkInLight, 烟雾机" autocomplete="off"></label>
    <label>Chủ đề<select id="vt"><option value="">Tất cả chủ đề</option>${Object.entries(VTOPIC).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
    <label>Loại<select id="vk"><option value="">Tất cả loại</option>${Object.entries(VTYPE).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
    <label>Nguồn<select id="vp"><option value="">Tất cả nguồn</option>${Object.entries(VPLAT).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
    <button class="ghost" id="vcopy" type="button">Sao chép liên kết lọc</button>
   </div>
   ${S.owner ? `<label class="meta"><input type="checkbox" id="vh" style="width:auto;min-height:0" ${S.showHiddenV ? 'checked' : ''}> Hiện cả video đang ẩn</label>` : ''}
   <p class="meta" id="vcount" aria-live="polite"></p><div id="vlist"></div>
   <div class="panel" style="margin-top:28px"><h2>Tìm thêm video trên các nền tảng</h2><p class="meta">Liên kết tìm kiếm theo từ khóa, chưa phải video đã kiểm tra.</p><div id="vmore"></div></div>
   ${S.owner ? `<details class="panel" id="vadd"><summary><b>Thêm video hoặc bài hướng dẫn</b></summary><form id="vform" class="f" style="margin-top:10px">
     <label>URL <span class="hint">YouTube, TikTok, Facebook, Bilibili, Instructables, Hackaday…</span><input name="url" type="url" required pattern="https://.*" placeholder="https://www.youtube.com/watch?v=…"></label>
     <div class="row2"><label>Tiêu đề <span class="hint">chép đúng tiêu đề trên trang</span><input name="title" required></label><label>Kênh / tác giả<input name="channel"></label></div>
     <div class="row2"><label>Chủ đề<select name="topic">${Object.entries(VTOPIC).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label><label>Dạng<select name="format">${Object.entries(VFMT).filter(([k]) => k !== 'tim').map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label></div>
     <label>Ghi chú <span class="hint">vd: dùng linh kiện gì, lưu ý an toàn</span><input name="note"></label>
     <label class="meta"><input type="checkbox" name="checked" style="width:auto;min-height:0"> Tôi đã mở liên kết và kiểm tra tiêu đề, kênh</label>
     <button>Lưu video</button></form></details>` : ''}
   </section>`;
}
function vFilters() { return { q: $('#vq')?.value || '', topic: $('#vt')?.value || '', status: $('#vk')?.value || '', brand: $('#vp')?.value || '' }; }
function syncV(f) { const set = (id, v) => { const el = $(id); if (el && document.activeElement !== el && el.value !== v) el.value = v; }; set('#vq', (f.q || '').replace(/-/g, ' ')); set('#vt', f.topic || ''); set('#vk', f.status || ''); set('#vp', f.brand || ''); }
function vCard(v) {
  const hidden = v.status === 'hidden';
  const u = https(v.url);
  return `<article class="card vcard"><a class="art" href="${esc(u)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${vArt(v)}<span class="tag">Minh họa, xem video tại nguồn</span></a><div class="body">
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill">${esc(VTYPE[v.type] || v.type)}</span><span class="pill">${esc(VFMT[v.format] || '')}</span>${v.verified ? '<span class="pill ok">Đã kiểm tra</span>' : '<span class="pill hid">Chưa kiểm tra</span>'}${hidden ? '<span class="pill err">Đang ẩn</span>' : ''}</div>
   <h3 style="margin:0"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(v.title || (v.type === 'video' ? 'Video chưa rõ tiêu đề (' + (ytId(v.url) || host(v.url)) + ')' : host(v.url)))}</a></h3>
   <div class="meta">${esc([v.channel, VPLAT[v.platform] || host(v.url), VTOPIC[v.topic]].filter(Boolean).join(' · '))}</div>
   ${v.note ? `<div style="font-size:15px">${esc(v.note)}</div>` : ''}
   <div class="meta" style="margin-top:auto">${esc(v.check || '')}${v.origin ? ' · Nguồn gợi ý: ' + esc(v.origin) : ''} · Thêm vào kho ${esc(fmtDate(v.addedAt))}</div>
   ${S.owner ? `<div class="chips">${hidden ? `<button class="sm" data-act="v-restore" data-id="${esc(v.id)}">Khôi phục</button>` : `<button class="sm warn" data-act="v-hide" data-id="${esc(v.id)}">Ẩn</button>`}</div>` : ''}
  </div></article>`;
}
function renderVideos() {
  const out = $('#vlist'); if (!out) return;
  const f = C.parseHash(location.hash).filters;
  const all = allVideos();
  const vis = all.filter(v => v.status !== 'hidden' || (S.owner && S.showHiddenV));
  const q = C.fold((f.q || '').replace(/-/g, ' ')).trim();
  const qt = q.split(/\s+/).filter(Boolean);
  let rows = vis.filter(v => (!f.topic || v.topic === f.topic) && (!f.status || v.type === f.status) && (!f.brand || v.platform === f.brand));
  if (qt.length) rows = rows.map(v => { const h = vHay(v); const hc = C.compact(h); const hit = qt.filter(t => h.includes(t) || hc.includes(C.compact(t))).length; return { v, s: hit + (h.includes(q) ? 2 : 0) }; }).filter(r => r.s >= qt.length).sort((a, b) => b.s - a.s).map(r => r.v);
  else { const ord = { video: 0, 'bai-viet': 1, 'tim-kiem': 2 }; rows.sort((a, b) => (ord[a.type] - ord[b.type]) || String(a.topic).localeCompare(String(b.topic))); }
  const st = $('#vstats'); if (st) st.innerHTML = `<div class="stat"><b>${all.filter(v => v.type === 'video' && v.verified && v.status !== 'hidden').length}</b><span>video đã kiểm tra</span></div><div class="stat"><b>${all.filter(v => v.type === 'bai-viet' && v.status !== 'hidden').length}</b><span>bài hướng dẫn web</span></div><div class="stat"><b>${new Set(all.map(v => v.topic)).size}</b><span>chủ đề</span></div>`;
  $('#vcount').textContent = `${rows.length} mục${f.q ? ` khớp “${f.q.replace(/-/g, ' ')}”` : ''}${S.videoState ? ' · ' + S.videoState : ''}`;
  out.innerHTML = rows.length ? `<div class="grid">${rows.map(vCard).join('')}</div>` : `<div class="empty">${S.videoState || 'Không có video khớp. Thử tìm trên các nền tảng ở dưới.'}</div>`;
  const terms = f.q ? [f.q.replace(/-/g, ' ')] : (VIDEAS[f.topic] || ['DIY strange machine', 'chế tạo máy lạ', '奇葩 DIY 发明']);
  $('#vmore').innerHTML = terms.map(t => `<div class="chips">${VSEARCH.map(([n, u]) => `<a class="chip" href="${esc(u + encodeURIComponent(t))}" target="_blank" rel="noopener">“${esc(t)}” trên ${esc(n)}</a>`).join('')}</div>`).join('');
}
document.addEventListener('input', e => { if (e.target.id === 'vq') { history.replaceState(null, '', C.buildHash('video', vFilters())); renderVideos(); } });
document.addEventListener('change', e => {
  if (['vt', 'vk', 'vp'].includes(e.target.id)) setHash(C.buildHash('video', vFilters()));
  if (e.target.id === 'vh') { S.showHiddenV = e.target.checked; renderVideos(); }
});
document.addEventListener('click', async e => {
  if (e.target.id === 'vcopy') { const u = location.href; try { await navigator.clipboard.writeText(u); toast('Đã sao chép liên kết lọc'); } catch (err) { toast(u); } }
  const b = e.target.closest('[data-act^="v-"]'); if (!b) return;
  const v = allVideos().find(x => x.id === b.dataset.id); if (!v) return;
  b.disabled = true;
  try { const status = b.dataset.act === 'v-hide' ? 'hidden' : 'published'; await save('videos/' + v.id, Object.assign({}, v, { status, history: (v.history || []).concat([{ at: new Date().toISOString(), action: status === 'hidden' ? 'Ẩn' : 'Khôi phục', by: S.uid || '' }]).slice(-20) })); toast(status === 'hidden' ? 'Đã ẩn video' : 'Đã khôi phục video'); }
  catch (err) { toast('Không lưu được: ' + err.message); b.disabled = false; }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'vform') return;
  e.preventDefault(); const fd = new FormData(e.target);
  const url = https(fd.get('url')); if (!url) { toast('URL phải bắt đầu bằng https://'); return; }
  const yid = ytId(url);
  const canon = yid ? 'https://www.youtube.com/watch?v=' + yid : url;
  const dup = allVideos().find(v => (yid && ytId(v.url) === yid) || C.canonicalUrl(v.url) === C.canonicalUrl(canon));
  if (dup) { toast('Đã có trong danh sách: ' + (dup.title || dup.url)); return; }
  const id = yid ? 'yt-' + yid : 'web-' + C.hash(C.canonicalUrl(canon));
  const now = new Date().toISOString();
  const plat = vPlatform(url);
  const doc = { type: plat === 'youtube' || ['tiktok', 'facebook', 'bilibili'].includes(plat) ? 'video' : 'bai-viet', platform: plat, url: canon, title: String(fd.get('title')).trim(), channel: String(fd.get('channel') || '').trim(), topic: fd.get('topic'), format: fd.get('format'), note: String(fd.get('note') || '').trim(), verified: !!fd.get('checked'), check: fd.get('checked') ? 'Chủ sở hữu mở và kiểm tra ngày ' + fmtDate(today()) : 'Chủ sở hữu thêm, chưa đánh dấu đã kiểm tra', origin: 'Chủ sở hữu thêm', addedAt: today(), status: 'published', history: [{ at: now, action: 'Thêm', by: S.uid || '' }] };
  try { await save('videos/' + id, doc); toast('Đã lưu video'); e.target.reset(); } catch (err) { toast('Không lưu được: ' + err.message); }
});

boot();
}
