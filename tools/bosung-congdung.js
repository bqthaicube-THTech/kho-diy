#!/usr/bin/env node
/* Bổ sung "Công dụng", "Dùng vào việc gì", "Dự án thực tế" cho linh kiện đã có.
   node tools/bosung-congdung.js [--catalog catalog.json] [--basics basics.json] [--bundle bundle.json] [--force]
   - catalog.json: điền congDung/viecDung/duAn theo loại linh kiện; thay câu mô tả mẫu cũ ("Công dụng chính: …") bằng công dụng mới.
   - basics.json: dùng mô tả riêng sẵn có (function/uses/examples), chỉ thêm dự án gợi ý khi khớp loại.
   - bundle.json (dữ liệu ẩn đã giải mã): điền cho mục linh kiện còn thiếu.
   Không ghi đè trường đã có, trừ khi --force. */
'use strict';
const fs = require('fs');
const path = require('path');
const D = require(path.join(__dirname, 'congdung.js'));

function args(argv) { const a = {}; for (let i = 2; i < argv.length; i++) { const k = argv[i].replace(/^--/, ''); a[k] = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true; } return a; }
const a = args(process.argv);
const force = !!a.force;
const NOTE = 'Công dụng và dự án gợi ý viết theo loại linh kiện, chưa kiểm chứng thông số của đúng sản phẩm';

function fill(it, { basic } = {}) {
  if (it.kind && it.kind !== 'component') return false;
  if (!force && it.congDung && it.viecDung && (it.duAn || []).length) return false;
  const d = D.describe(it);
  if (basic) {
    it.congDung = it.function || d.congDung;
    it.viecDung = it.uses || d.viecDung;
    it.duAn = d.rule >= 0 ? d.duAn : (it.examples || []).slice();
  } else {
    if (force || !it.congDung) it.congDung = it.function || d.congDung;
    if (force || !it.viecDung) it.viecDung = it.uses || d.viecDung;
    if (force || !(it.duAn || []).length) it.duAn = d.duAn;
  }
  return true;
}

let n = 0;
if (a.catalog) {
  const cat = JSON.parse(fs.readFileSync(a.catalog, 'utf8'));
  for (const it of cat) {
    if (!fill(it)) continue;
    n++;
    if (/^Công dụng chính:/.test(it.summary || '') || force) { it.summary = it.congDung; it.summaryNote = NOTE; }
  }
  fs.writeFileSync(a.catalog, JSON.stringify(cat));
  console.log('catalog:', cat.length, 'mục, đã bổ sung', n);
}
if (a.basics) {
  const b = JSON.parse(fs.readFileSync(a.basics, 'utf8'));
  let m = 0;
  for (const it of b.items) if (fill(it, { basic: true })) m++;
  fs.writeFileSync(a.basics, JSON.stringify(b));
  console.log('basics:', b.items.length, 'mục, đã bổ sung', m);
}
if (a.bundle) {
  const b = JSON.parse(fs.readFileSync(a.bundle, 'utf8'));
  let m = 0;
  for (const it of Object.values(b.collections.items || {})) if (fill(it)) m++;
  fs.writeFileSync(a.bundle, JSON.stringify(b, null, 1));
  console.log('bundle items:', Object.keys(b.collections.items || {}).length, 'mục, đã bổ sung', m);
}
