#!/usr/bin/env node
/* Bộ quét Kho DIY.
   Đọc cấu hình nguồn + dữ liệu đã có, phân tích nội dung từng nguồn đã bật,
   lọc theo từ khóa, kiểm tra trùng, và in ra JSON gồm: bản ghi lượt quét,
   linh kiện mới (vào thẳng Danh mục, đã duyệt), mục hàng chờ (thành phẩm, video),
   cập nhật trạng thái/lỗi từng nguồn, và danh sách thao tác ghi.

   Nguồn linh kiện (kind "component", type rss | web-page | web-search): mỗi phần tử trong
   <id>.entries.json là một SẢN PHẨM, phiên quét điền sẵn càng nhiều càng tốt:
     { url, title, nameEn?, nameVi?, codes?, brand?, group?, price?, imageUrl?, publishedAt?, summary?,
       congDung?, viecDung?, duAn?: [..], keywordsVi?: [..], keywordsZh?: [..] }
   Trường tiếng Việt bỏ trống thì bộ quét tự điền theo loại linh kiện (tools/congdung.js).
   Linh kiện mới được ghi thẳng vào items với status "published"; trùng (URL, mã đầy đủ hoặc tên) thì bỏ.

   node scanner/scan.js --sources S.json --items I.json [--queue Q.json] --bodies DIR
        [--fetch] --trigger manual|scheduled [--run-id ID] [--now ISO] [--out OUT.json]

   Trong DIR, mỗi nguồn <id> có thể có một trong:
     <id>.xml | <id>.json      nội dung thô (RSS/Atom hoặc JSON GitHub releases)
     <id>.entries.json        mảng [{title,url,publishedAt?,summary?}] đã trích sẵn
     <id>.error.txt           lỗi khi tải (người/agent chạy quét ghi lại)

   Nguồn kind "video" (type web-search): <id>.entries.json là mảng
     [{url,title,channel,topic,check}] mà phiên quét đã tìm (WebSearch) và kiểm tiêu đề/kênh qua oEmbed.
     Mục chưa có tiêu đề kiểm chứng bị bỏ. Trùng được so với --videos site/videos.json và --db-videos.
*/
'use strict';
const fs = require('fs');
const path = require('path');
const C = require(path.join(__dirname, '..', 'core.js'));
const D = require(path.join(__dirname, 'congdung.js'));

function args(argv) {
  const a = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) a[k] = argv[++i]; else a[k] = true;
  }
  return a;
}
const readJson = (p, d) => (p && fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}
function tag(block, name) {
  const m = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i'));
  return m ? m[1] : '';
}
function isoDate(s) {
  if (!s) return null;
  const d = new Date(String(s).trim());
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}
function parseFeed(xml) {
  const out = [];
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  for (const b of items) {
    out.push({ title: decode(tag(b, 'title')), url: decode(tag(b, 'link')) || decode(tag(b, 'guid')),
      publishedAt: isoDate(decode(tag(b, 'pubDate')) || decode(tag(b, 'dc:date'))), summary: decode(tag(b, 'description')).slice(0, 400) });
  }
  const entries = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of entries) {
    const l = b.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i) || b.match(/<link[^>]*href=["']([^"']+)["']/i);
    out.push({ title: decode(tag(b, 'title')), url: l ? l[1] : '',
      publishedAt: isoDate(decode(tag(b, 'published')) || decode(tag(b, 'updated'))), summary: decode(tag(b, 'summary') || tag(b, 'content')).slice(0, 400) });
  }
  return out;
}
function parseGithubReleases(json) {
  return (Array.isArray(json) ? json : []).map(r => ({ title: (r.name || r.tag_name || '').trim(), url: r.html_url,
    publishedAt: isoDate(r.published_at), summary: decode(r.body || '').slice(0, 400) }));
}

async function loadSource(src, dir, allowFetch) {
  const base = path.join(dir || '.', src.id);
  if (fs.existsSync(base + '.error.txt')) throw new Error(fs.readFileSync(base + '.error.txt', 'utf8').trim().slice(0, 500));
  if (fs.existsSync(base + '.entries.json')) return readJson(base + '.entries.json', []);
  if (fs.existsSync(base + '.xml')) return parseFeed(fs.readFileSync(base + '.xml', 'utf8'));
  if (fs.existsSync(base + '.json')) return parseGithubReleases(readJson(base + '.json', []));
  if (!allowFetch) throw new Error('Không có dữ liệu tải về cho nguồn này trong lượt quét');
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(src.url, { signal: ctl.signal, headers: { 'user-agent': 'KhoDIY-scanner/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const body = await r.text();
    return src.type === 'github-releases' ? parseGithubReleases(JSON.parse(body)) : parseFeed(body);
  } finally { clearTimeout(t); }
}

function ytId(u) { const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; }
const VTOPICS = ['khoi-suong', 'lam-mat', 'nuoc', 'nhien-lieu', 'loc-xoay', 'lien-lac', 'robot', 'che-tao', 'sinh-ton', 'khac'];
function vPlatform(u) { let h = ''; try { h = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { } if (/youtube\.com$|youtu\.be$/.test(h)) return 'youtube'; for (const k of ['instructables', 'hackster', 'makezine', 'adafruit', 'tiktok', 'facebook', 'bilibili']) if (h.includes(k)) return k; if (h === 'hackaday.io') return 'hackaday.io'; if (h.includes('hackaday')) return 'hackaday'; return 'web'; }
function videoKey(u) { const y = ytId(u); return y ? 'yt:' + y : 'url:' + C.canonicalUrl(u); }
function videoDraft(e, src, now) {
  const y = ytId(e.url); const url = y ? 'https://www.youtube.com/watch?v=' + y : e.url;
  const plat = vPlatform(url);
  return { id: y ? 'yt-' + y : 'web-' + C.hash(C.canonicalUrl(url)), type: ['youtube', 'tiktok', 'facebook', 'bilibili'].includes(plat) ? 'video' : 'bai-viet', platform: plat, url,
    title: String(e.title).slice(0, 300), channel: String(e.channel || '').slice(0, 120), topic: VTOPICS.includes(e.topic) ? e.topic : 'khac', format: e.format || 'huong-dan',
    verified: true, check: String(e.check || 'Tiêu đề và kênh kiểm qua oEmbed').slice(0, 200), origin: 'Bộ quét: ' + src.name, addedAt: now.slice(0, 10) };
}

function matches(src, e) {
  const kws = (src.match || []).map(C.fold).filter(Boolean);
  if (!kws.length) return true;
  const text = C.fold(e.title + ' ' + (e.summary || ''));
  return kws.some(k => text.includes(k));
}


/* ---------- Linh kiện: tạo mục danh mục và kiểm tra trùng ---------- */
const clean = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 300);
const list = (v, n) => (Array.isArray(v) ? v : v ? [v] : []).map(x => clean(x, n || 200)).filter(Boolean);
// Khóa tên để bỏ trùng: viết liền, bỏ dấu, bỏ chữ chung chung.
function nameKey(s) {
  return C.fold(s).replace(/\b(module|board|breakout|mach|cam bien|bo|the|for|with|and|kit|stemma qt|qwiic|pack of \d+|v\d+(\.\d+)?)\b/g, ' ').replace(/[^a-z0-9]+/g, '');
}
function buildIndex(items) {
  const ix = { urls: new Set(), codes: new Set(), names: new Set(), ids: new Set() };
  for (const it of items) addToIndex(ix, it);
  return ix;
}
function addToIndex(ix, it, url) {
  ix.ids.add(it.id);
  if (url) ix.urls.add(C.canonicalUrl(url));
  for (const r of (it.sourceRecords || [])) if (r.url) ix.urls.add(C.canonicalUrl(r.url));
  for (const l of (it.links || [])) if (l.url && l.relevance === 'chinh-xac') ix.urls.add(C.canonicalUrl(l.url));
  for (const c of (it.codes || [])) { const k = C.compact(c); if (k.length >= 4) ix.codes.add(k); }
  for (const n of [it.nameEn, it.nameVi]) { const k = nameKey(n); if (k.length >= 6) ix.names.add(k); }
}
function findDup(ix, it, url) {
  if (url && ix.urls.has(C.canonicalUrl(url))) return 'url';
  if ((it.codes || []).some(c => ix.codes.has(C.compact(c)))) return 'code';
  if ([it.nameEn, it.nameVi].some(n => { const k = nameKey(n); return k.length >= 6 && ix.names.has(k); })) return 'name';
  return null;
}
function componentItem(e, src, runId, now) {
  const nameEn = clean(e.nameEn || e.title, 200);
  const nameVi = clean(e.nameVi || nameEn, 200);
  // Mã đầy đủ chỉ lấy khi phiên quét ghi rõ (e.codes). Mã rút từ tên (thường là tên chip, chuẩn giao tiếp) chỉ làm mã tham chiếu, không dùng để gộp.
  const codes = list(e.codes, 60);
  const refs = C.extractCodes(nameEn).filter(c => !codes.some(k => C.compact(k) === C.compact(c))).slice(0, 4);
  const base = { nameEn, nameVi, codes, modelRefs: refs, origin: 'scan', group: D.GROUPS.includes(e.group) ? e.group : '' };
  const d = D.describe(base);
  const group = base.group || d.group || 'Linh kiện mới';
  const congDung = clean(e.congDung, 600) || d.congDung;
  const viecDung = clean(e.viecDung, 600) || d.viecDung;
  const duAn = list(e.duAn, 200).slice(0, 6);
  const day = now.slice(0, 10);
  const linkType = src.linkType || (src.platform === 'shop' ? 'seller' : src.platform === 'news' ? 'project' : 'maker');
  const img = /^https:\/\//.test(e.imageUrl || '') ? e.imageUrl : '';
  return {
    id: 'sc-' + (C.slug(nameEn).slice(0, 60) || 'muc') + '-' + C.hash(C.canonicalUrl(e.url)).slice(0, 4),
    kind: 'component', status: 'published', origin: 'scan',
    nameVi, nameEn, codes, modelRefs: refs, brand: clean(e.brand, 60), chip: clean(e.chip, 60),
    topics: [group], group,
    summary: congDung,
    summaryNote: 'Tự động thêm từ ' + src.name + '. Công dụng và dự án gợi ý do bộ quét viết theo loại linh kiện, chưa kiểm chứng thông số',
    congDung, viecDung, duAn: duAn.length ? duAn : d.duAn,
    function: '', principle: '', uses: '', examples: [], specs: [],
    price: clean(e.price, 60),
    keywords: { vi: [nameVi].concat(list(e.keywordsVi, 80)).slice(0, 6), en: [nameEn], zh: list(e.keywordsZh, 80).slice(0, 4) },
    image: Object.assign({ kind: 'illustration', motif: 'board', label: 'Minh họa, không phải ảnh sản phẩm' }, img ? { sourceUrl: img, credit: src.name } : {}),
    dates: { discoveredAt: { date: day, evidence: 'Bộ quét tìm thấy tại ' + src.name + ', lượt ' + runId },
      announcedAt: e.publishedAt ? { date: String(e.publishedAt).slice(0, 10), sourceUrl: e.url, sourceLabel: src.name } : null },
    verification: 'Tự động thêm từ nguồn, chưa xác minh thông số',
    difficulty: '',
    links: [{ type: linkType, label: clean(src.name + ': ' + (e.title || nameEn), 200), url: e.url, relevance: 'chinh-xac' }],
    sourceRecords: [{ url: e.url, title: clean(e.title || nameEn, 200), fields: ['tên'].concat(e.price ? ['giá'] : []), checkedAt: day }],
    scan: { runId, sourceId: src.id }
  };
}

async function scan({ sources, items, queue, videos, bodies, allowFetch, trigger, runId, now }) {
  const startedAt = now;
  const existingKeys = new Set((queue || []).map(q => q.dedupeKey));
  const videoKeys = new Set((videos || []).map(v => videoKey(v.url)));
  for (const q of queue || []) if (q.kind === 'video' && q.url) videoKeys.add(videoKey(q.url));
  const perSource = [], queueDocs = [], itemDocs = [], sourceUpdates = [], errorDocs = [];
  const index = buildIndex(items || []);
  for (const src of sources) {
    if (!src.enabled) { perSource.push({ sourceId: src.id, name: src.name, status: 'skipped', note: 'Nguồn đang tắt: không gọi' }); continue; }
    const rec = { sourceId: src.id, name: src.name, status: 'ok', fetched: 0, matched: 0, newCount: 0, dupCount: 0, error: null };
    try {
      const entries = (await loadSource(src, bodies, allowFetch)).map(e => e && !e.title && (e.nameEn || e.nameVi) ? Object.assign({ title: e.nameEn || e.nameVi }, e) : e).filter(e => e && e.title && /^https:\/\//.test(e.url || ''));
      rec.fetched = entries.length;
      for (const e of entries) {
        if (src.kind === 'video') {
          rec.matched++;
          const vk = videoKey(e.url); const key = C.hash(vk);
          if (videoKeys.has(vk) || existingKeys.has(key)) { rec.dupCount++; continue; }
          videoKeys.add(vk); existingKeys.add(key); rec.newCount++;
          const draft = videoDraft(e, src, now);
          queueDocs.push({ id: key, data: { status: 'pending', origin: 'scan', kind: 'video', runId, sourceId: src.id, sourceName: src.name, platform: draft.platform,
            title: draft.title, url: draft.url, summary: [draft.channel, draft.check].filter(Boolean).join(' · '), codes: [], publishedAt: null, publishedEvidence: null,
            discoveredAt: now, dedupeKey: key, possibleMatch: null, draft } });
          continue;
        }
        const curated = !!(e.nameEn || e.nameVi);
        if (!curated && !matches(src, e)) continue;
        rec.matched++;
        const key = C.hash(C.canonicalUrl(e.url));
        if ((src.kind || 'component') === 'component') {
          const it = componentItem(e, src, runId, now);
          const dup = findDup(index, it, e.url);
          if (dup) { rec.dupCount++; continue; }
          addToIndex(index, it, e.url);
          rec.newCount++;
          itemDocs.push({ id: it.id, data: it });
          continue;
        }
        const codes = C.extractCodes(e.title);
        const dup = C.findDuplicate(items, { url: e.url, codes });
        if (existingKeys.has(key) || (dup && dup.by === 'url')) { rec.dupCount++; continue; }
        existingKeys.add(key);
        rec.newCount++;
        queueDocs.push({ id: key, data: {
          status: 'pending', origin: 'scan', kind: src.kind || 'build', runId, sourceId: src.id, sourceName: src.name, platform: src.platform || 'web',
          title: e.title.slice(0, 300), url: e.url, summary: (e.summary || '').slice(0, 400), codes,
          publishedAt: e.publishedAt || null, publishedEvidence: e.publishedAt ? e.url : null,
          discoveredAt: now, dedupeKey: key,
          possibleMatch: dup ? { itemId: dup.itemId, by: dup.by, note: 'Khớp mã đầy đủ: kiểm tra có phải cùng sản phẩm, không ghép chỉ vì chung chip' } : null } });
      }
    } catch (err) {
      rec.status = 'error'; rec.error = String(err && err.message || err).slice(0, 500);
      errorDocs.push({ id: runId + '-' + src.id, data: { runId, sourceId: src.id, sourceName: src.name, at: now, message: rec.error } });
    }
    perSource.push(rec);
    sourceUpdates.push({ id: src.id, data: { lastRunId: runId, lastRunAt: now, lastStatus: rec.status, lastError: rec.error, lastFetched: rec.fetched, lastNew: rec.newCount } });
  }
  const called = perSource.filter(s => s.status !== 'skipped');
  const errs = called.filter(s => s.status === 'error').length;
  const run = { runId, trigger, startedAt, finishedAt: new Date().toISOString(),
    status: !called.length ? 'empty' : errs === 0 ? 'ok' : errs === called.length ? 'failed' : 'partial',
    sources: perSource, totals: { called: called.length, errors: errs, newItems: itemDocs.length + queueDocs.length, newComponents: itemDocs.length, queued: queueDocs.length, duplicates: called.reduce((a, s) => a + (s.dupCount || 0), 0) } };
  const ops = [{ op: 'set', path: 'scans/' + runId, data: run }]
    .concat(itemDocs.map(d => ({ op: 'set', path: 'items/' + d.id, data: d.data })))
    .concat(queueDocs.map(q => ({ op: 'set', path: 'queue/' + q.id, data: q.data })))
    .concat(errorDocs.map(e => ({ op: 'set', path: 'scanErrors/' + e.id, data: e.data })))
    .concat(sourceUpdates.map(u => ({ op: 'merge', path: 'sources/' + u.id, data: u.data })));
  return { run, itemDocs, queueDocs, errorDocs, sourceUpdates, ops };
}

module.exports = { scan, parseFeed, parseGithubReleases, decode, ytId, videoKey, componentItem, nameKey };

if (require.main === module) {
  (async () => {
    const a = args(process.argv);
    const now = a.now || new Date().toISOString();
    const runId = a['run-id'] || ('r' + now.replace(/[^0-9]/g, '').slice(0, 14));
    const items = readJson(a.items, []).concat(readJson(a.catalog, [])).concat((readJson(a.basics, {}).items) || []); // --basics site/basics.json: nhóm linh kiện cơ bản // --catalog site/catalog.json: lớp danh mục, để kiểm tra trùng
    const videos = readJson(a.videos, []).concat(readJson(a['db-videos'], [])); // --videos site/videos.json --db-videos (bản db), để kiểm tra trùng video
    const res = await scan({ sources: readJson(a.sources, []), items, queue: readJson(a.queue, []), videos,
      bodies: a.bodies, allowFetch: !!a.fetch, trigger: a.trigger || 'manual', runId, now });
    const out = JSON.stringify(res, null, 1);
    if (a.out) fs.writeFileSync(a.out, out); else process.stdout.write(out + '\n');
    process.stderr.write(`Lượt ${runId}: ${res.run.status}, linh kiện mới ${res.run.totals.newComponents}, hàng chờ ${res.run.totals.queued}, trùng ${res.run.totals.duplicates}, lỗi ${res.run.totals.errors}\n`);
  })().catch(e => { console.error(e); process.exit(1); });
}
