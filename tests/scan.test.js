/* Chạy: node --test tests/scan.test.js */
const test = require('node:test'); const assert = require('node:assert'); const path = require('path'); const fs = require('fs'); const os = require('os');
const { scan } = require(path.join(__dirname, '../tools/scan.js'));
const { describe } = require(path.join(__dirname, '../tools/congdung.js'));

test('linh kiện mới vào thẳng danh mục, có công dụng, không trùng', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-'));
  const entries = [
    { url: 'https://shop.ex/p/abc?utm_source=x', title: 'DFRobot Gravity CO2 Sensor SEN0999', nameEn: 'Gravity CO2 Sensor', codes: ['SEN0999'], price: '1.000.000đ' },
    { url: 'https://shop.ex/p/abc', title: 'trùng URL' },
    { url: 'https://shop.ex/p/xyz', title: 'Mạch hạ áp LM2596', nameEn: 'LM2596 buck converter module', congDung: 'Tự viết' }];
  fs.writeFileSync(path.join(dir, 's.entries.json'), JSON.stringify(entries));
  const sources = [{ id: 's', name: 'Shop', enabled: true, platform: 'shop', kind: 'component' }];
  const r = await scan({ sources, items: [], queue: [], bodies: dir, trigger: 'manual', runId: 't', now: '2026-12-11T00:00:00Z' });
  assert.strictEqual(r.itemDocs.length, 2);
  assert.strictEqual(r.queueDocs.length, 0);
  const a = r.itemDocs[0].data;
  assert.strictEqual(a.status, 'published');
  assert.ok(a.congDung && a.viecDung && a.duAn.length >= 1);
  assert.strictEqual(r.itemDocs[1].data.congDung, 'Tự viết');
  const r2 = await scan({ sources, items: r.itemDocs.map(d => d.data), queue: [], bodies: dir, trigger: 'manual', runId: 't2', now: '2026-12-12T00:00:00Z' });
  assert.strictEqual(r2.itemDocs.length, 0);
});

test('mô tả tiếng Việt theo loại linh kiện', () => {
  assert.match(describe({ nameEn: 'LM2596 DC-DC buck converter', origin: 'scan' }).congDung, /áp/i);
  assert.match(describe({ nameEn: 'BBC micro:bit V2', origin: 'scan' }).congDung, /micro:bit/);
});
