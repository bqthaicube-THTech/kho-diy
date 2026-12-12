/* Kiểm thử đầu-cuối cho đăng nhập quản trị trên bản tĩnh, với GitHub API giả lập.
   Chạy: (cd repo && python3 -m http.server 8767) rồi
   PW=$(npm root -g)/playwright node tests/admin-e2e.js http://localhost:8767/ bundle.json PRIVATE_JWK.json */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require(process.env.PW || 'playwright');
const V = require(path.join(__dirname, '..', 'vault.js'));

const [base, bundlePath, privPath] = process.argv.slice(2);
const REPO = 'bqthaicube-THTech/kho-diy';
const files = new Map(); // path -> { text, sha }
const sha = t => crypto.createHash('sha1').update(t).digest('hex');
const put = (p, text) => files.set(p, { text, sha: sha(text + Date.now() + Math.random()) });
put('keys/scanner-public.json', fs.readFileSync(path.join(__dirname, '..', 'keys/scanner-public.json'), 'utf8'));
const log = []; let ok = true;
const check = (cond, msg) => { console.log((cond ? 'OK   ' : 'FAIL ') + msg); if (!cond) ok = false; };

async function route(r) {
  const req = r.request(); const url = new URL(req.url());
  const bm = url.pathname.match(/^\/repos\/[^/]+\/[^/]+\/git\/blobs\/([0-9a-f]+)$/);
  if (bm) { const f = [...files.values()].find(x => x.sha === bm[1]); return f ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sha: f.sha, encoding: 'base64', content: Buffer.from(f.text).toString('base64') }) }) : r.fulfill({ status: 404, body: '{}' }); }
  const m = url.pathname.match(/^\/repos\/[^/]+\/[^/]+(?:\/contents\/(.+))?$/);
  if (!m) return r.fulfill({ status: 404, body: '{}' });
  if (!m[1]) return r.fulfill({ status: req.headers()['authorization'] === 'Bearer github_pat_TESTONLY' ? 200 : 401, contentType: 'application/json', body: JSON.stringify({ full_name: REPO }) });
  const p = decodeURIComponent(m[1]);
  if (req.method() === 'GET') {
    const f = files.get(p);
    if (!f) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"Not Found"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(Buffer.byteLength(f.text) > 1e6 ? { sha: f.sha, size: Buffer.byteLength(f.text), encoding: 'none', content: '' } : { sha: f.sha, size: Buffer.byteLength(f.text), encoding: 'base64', content: Buffer.from(f.text).toString('base64') }) });
  }
  if (req.method() === 'PUT') {
    if (req.headers()['authorization'] !== 'Bearer github_pat_TESTONLY') return r.fulfill({ status: 401, body: '{"message":"Bad credentials"}' });
    const b = JSON.parse(req.postData()); const f = files.get(p);
    if ((f && b.sha !== f.sha) || (!f && b.sha)) return r.fulfill({ status: 409, contentType: 'application/json', body: '{"message":"sha mismatch"}' });
    put(p, Buffer.from(b.content, 'base64').toString('utf8')); log.push('PUT ' + p);
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: { sha: files.get(p).sha } }) });
  }
  return r.fulfill({ status: 405, body: '{}' });
}
async function scannerDek() { return V.unlockScanner(JSON.parse(files.get('keys/vault.json').text).scanner, JSON.parse(fs.readFileSync(privPath, 'utf8'))); }
async function repoBundle() { return V.openJSON(await scannerDek(), JSON.parse(files.get('data/private.enc.json').text)); }

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext();
  await ctx.route('https://api.github.com/**', route);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const PW = 'mot cau mat khau dai 2026';

  // 1. Cài đặt lần đầu.
  await p.goto(base + 'setup.html'); await p.waitForSelector('#f:not([hidden])');
  await p.fill('#pw', PW); await p.fill('#pw2', PW); await p.fill('#tok', 'github_pat_TESTONLY');
  await p.click('#f button'); await p.waitForFunction(() => /Xong|lỗi|không/i.test(document.querySelector('#log').textContent), null, { timeout: 30000 });
  check(/Xong/.test(await p.textContent('#log')), 'setup tạo vault: ' + await p.textContent('#log'));
  const vault = JSON.parse(files.get('keys/vault.json').text);
  check(!JSON.stringify(vault).includes('github_pat_TESTONLY') && !JSON.stringify(vault).includes(PW), 'vault không chứa token hay mật khẩu dạng rõ');

  // 2. Bộ quét chuyển dữ liệu vào (dùng khóa riêng).
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  const dek = await scannerDek();
  put('data/private.enc.json', JSON.stringify(await V.sealJSON(dek, bundle)));
  put('data/live.json', JSON.stringify({ items: V.publicItems(bundle) }));
  check(!files.get('data/private.enc.json').text.includes('nguồn') && !files.get('data/private.enc.json').text.includes('http'), 'tệp dữ liệu ẩn chỉ có chuỗi mã hóa');

  // 3. Khách: không thấy phần ẩn.
  await p.goto(base + '#nguon'); await p.waitForTimeout(2500);
  const navGuest = await p.$$eval('nav.main a', as => as.filter(a => !a.hidden).map(a => a.dataset.v));
  check(JSON.stringify(navGuest) === '["kho","linh-kien","dang-nhap"]', 'khách thấy menu ' + navGuest);
  check(p.url().endsWith('#kho'), 'khách vào #nguon bị đưa về #kho');

  // 4. Sai mật khẩu.
  await p.goto(base + '#dang-nhap'); await p.waitForSelector('#loginform');
  await p.fill('#loginform input[name=pw]', 'sai mat khau roi'); await p.click('#loginform button');
  await p.waitForFunction(() => /Sai/.test(document.querySelector('#loginmsg').textContent), null, { timeout: 30000 });
  check(true, 'sai mật khẩu bị từ chối');

  // 5. Đúng mật khẩu.
  await p.fill('#loginform input[name=pw]', PW); await p.click('#loginform button');
  await p.waitForFunction(() => location.hash === '#duyet' && /Quản trị/.test(document.querySelector('#who').textContent), null, { timeout: 30000 });
  await p.waitForTimeout(800);
  const navAdmin = await p.$$eval('nav.main a', as => as.filter(a => !a.hidden).map(a => a.dataset.v));
  check(navAdmin.includes('duyet') && navAdmin.includes('nguon') && navAdmin.includes('video') && !navAdmin.includes('dang-nhap'), 'quản trị thấy menu ' + navAdmin);
  const pendingBtns = await p.$$('[data-act="reject"]');
  check(pendingBtns.length > 0, 'trang Duyệt có ' + pendingBtns.length + ' nút bỏ qua');

  // 6. Bỏ qua một mục chờ → lưu lên repo.
  const qid = await pendingBtns[0].getAttribute('data-id');
  await pendingBtns[0].click();
  await p.waitForFunction(() => /Đã lưu/.test(document.querySelector('#who').textContent), null, { timeout: 30000 });
  check((await repoBundle()).collections.queue[qid].status === 'rejected', 'mục chờ ' + qid + ' đã thành rejected trên repo');

  // 7. Bộ quét ghi xen giữa → trang tự gộp khi lưu lần sau.
  const rb = await repoBundle(); V.applyOp(rb, { op: 'set', path: 'scans/rTEST', data: { runId: 'rTEST', startedAt: '2026-12-11T09:00:00Z', status: 'ok' } });
  put('data/private.enc.json', JSON.stringify(await V.sealJSON(dek, rb)));
  const btn2 = (await p.$$('[data-act="reject"]'))[0]; const qid2 = await btn2.getAttribute('data-id'); await btn2.click();
  await p.waitForFunction(() => /Đã lưu|lỗi/.test(document.querySelector('#who').textContent) && !/Đang/.test(document.querySelector('#who').textContent), null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const rb2 = await repoBundle();
  check(rb2.collections.scans.rTEST && rb2.collections.queue[qid2].status === 'rejected', 'gộp được thay đổi của bộ quét và của trang');

  // 8. Ẩn một mục đã duyệt → biến khỏi live.json.
  const hideId = Object.keys(bundle.collections.items)[0];
  await p.goto(base + '#sp-' + hideId); await p.waitForSelector('[data-act="hide"]');
  await p.click('[data-act="hide"]');
  await p.waitForFunction(() => /Đã lưu/.test(document.querySelector('#who').textContent), null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const live = JSON.parse(files.get('data/live.json').text);
  check(!live.items.some(i => i.id === hideId) && live.items.length === Object.keys(bundle.collections.items).length - 1, 'mục ' + hideId + ' bị ẩn khỏi live.json (' + live.items.length + ' mục)');
  check(!JSON.stringify(live).includes('"history"'), 'live.json không có lịch sử sửa');

  // 9. Tải lại: vẫn đăng nhập trong tab; Video và Link chú ý có dữ liệu.
  await p.goto(base + '#link-chu-y'); await p.reload(); await p.waitForFunction(() => /Quản trị/.test(document.querySelector('#who').textContent), null, { timeout: 30000 });
  await p.waitForTimeout(800);
  check(/MarioMaker/.test(await p.textContent('#view')), 'Link chú ý hiện sau khi tải lại');
  await p.goto(base + '#video'); await p.waitForTimeout(1200);
  check((await p.$$('#vlist > *')).length > 0, 'Video DIY có ' + (await p.$$('#vlist > *')).length + ' thẻ');
  await p.screenshot({ path: '/tmp/kdpatch/admin-duyet.png' });

  // 10. Đăng xuất.
  await p.click('#logout'); await p.waitForTimeout(2500);
  const navOut = await p.$$eval('nav.main a', as => as.filter(a => !a.hidden).map(a => a.dataset.v));
  check(JSON.stringify(navOut) === '["kho","linh-kien","dang-nhap"]', 'đăng xuất xong về menu khách');

  check(errs.length === 0, 'không có lỗi JS: ' + errs.join(' | '));
  console.log(log.join('\n'));
  await b.close();
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
