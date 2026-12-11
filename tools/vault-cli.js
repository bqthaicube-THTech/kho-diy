#!/usr/bin/env node
/* Công cụ cho bộ quét Kho DIY: đọc, sửa và ghi dữ liệu ẩn đã mã hóa trong repo.
   Khóa riêng của bộ quét nằm ngoài repo, trong thư mục dự án riêng tư.

   node tools/vault-cli.js keygen  --private PRIV.json --public keys/scanner-public.json
   node tools/vault-cli.js decrypt --key PRIV.json [--repo .] --out bundle.json
   node tools/vault-cli.js encrypt --key PRIV.json [--repo .] --in bundle.json      (ghi data/private.enc.json và data/live.json)
   node tools/vault-cli.js apply   --bundle bundle.json --ops out.json              (ops: mảng hoặc { ops: [...] })
   node tools/vault-cli.js collections --bundle bundle.json --dir DIR               (sources/items/queue/db-videos.json cho scan.js)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const V = require(path.join(__dirname, '..', 'vault.js'));

function args(argv) { const a = { _: argv[2] }; for (let i = 3; i < argv.length; i++) { const k = argv[i].replace(/^--/, ''); a[k] = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true; } return a; }
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, o, pretty) => { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o, null, pretty ? 1 : 0) + '\n'); };
const need = (a, k) => { if (!a[k]) { console.error('Thiếu --' + k); process.exit(2); } return a[k]; };

async function dek(a) {
  const repo = a.repo || '.';
  const vault = readJson(path.join(repo, 'keys/vault.json'));
  if (!vault.scanner) throw new Error('keys/vault.json chưa có ngăn bộ quét');
  return V.unlockScanner(vault.scanner, readJson(need(a, 'key')));
}

(async () => {
  const a = args(process.argv);
  if (a._ === 'keygen') {
    const kid = 'scanner-' + new Date().toISOString().slice(0, 10);
    const { publicJwk, privateJwk } = await V.scannerKeypair(kid);
    writeJson(need(a, 'private'), privateJwk); fs.chmodSync(a.private, 0o600);
    writeJson(need(a, 'public'), publicJwk, true);
    console.log('Đã tạo cặp khóa', kid);
  } else if (a._ === 'decrypt') {
    const repo = a.repo || '.';
    const bundle = await V.openJSON(await dek(a), readJson(path.join(repo, 'data/private.enc.json')));
    writeJson(need(a, 'out'), bundle, true);
    console.log('Đã giải mã:', Object.entries(bundle.collections).map(([k, v]) => k + ' ' + Object.keys(v).length).join(', '));
  } else if (a._ === 'encrypt') {
    const repo = a.repo || '.';
    const bundle = readJson(need(a, 'in'));
    bundle.updatedAt = new Date().toISOString();
    writeJson(path.join(repo, 'data/private.enc.json'), await V.sealJSON(await dek(a), bundle));
    const live = { exportedAt: bundle.updatedAt, items: V.publicItems(bundle) };
    writeJson(path.join(repo, 'data/live.json'), live, true);
    console.log('Đã mã hóa; mục công khai:', live.items.length);
  } else if (a._ === 'apply') {
    const b = need(a, 'bundle'); const bundle = readJson(b);
    const o = readJson(need(a, 'ops')); const ops = Array.isArray(o) ? o : o.ops;
    for (const op of ops) V.applyOp(bundle, op);
    writeJson(b, bundle, true); console.log('Đã áp', ops.length, 'thao tác');
  } else if (a._ === 'collections') {
    const bundle = readJson(need(a, 'bundle')); const dir = need(a, 'dir');
    const arr = c => Object.entries(bundle.collections[c] || {}).map(([id, d]) => Object.assign({}, d, { id }));
    writeJson(path.join(dir, 'sources.json'), arr('sources'), true);
    writeJson(path.join(dir, 'items.json'), arr('items'), true);
    writeJson(path.join(dir, 'queue.json'), arr('queue'), true);
    writeJson(path.join(dir, 'db-videos.json'), arr('videos'), true);
    writeJson(path.join(dir, 'scanRequests.json'), arr('scanRequests'), true);
    console.log('Đã ghi các tệp vào', dir);
  } else { console.error('Lệnh: keygen | decrypt | encrypt | apply | collections'); process.exit(2); }
})().catch(e => { console.error('Lỗi:', e.message || e); process.exit(1); });
