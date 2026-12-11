#!/usr/bin/env python3
"""Xuất các mục đã duyệt của kho thành data/live.json cho bản công khai.
Bản công khai chỉ có Kho DIY và Linh kiện mới, nên chỉ đưa ra mục có status=published,
bỏ lịch sử sửa và mã người dùng. Nguồn, lịch sử quét, video, hàng chờ không được xuất.
Đầu vào là tệp db_list của collection items (mỗi dòng một JSON: id, data, ...).
Dùng: python3 -I tools/export_live.py --items items.txt --out data/live.json"""
import argparse, json, datetime

def rows(path):
    out = []
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        o = json.loads(line[line.find('{'):])
        d = dict(o.get('data') or {}); d['id'] = o['id']
        out.append(d)
    return out

def clean(d):
    d.pop('history', None); d.pop('by', None)
    return d

ap = argparse.ArgumentParser()
ap.add_argument('--items', required=True)
ap.add_argument('--out', required=True)
a = ap.parse_args()
live = {
    'exportedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'items': sorted((clean(d) for d in rows(a.items) if d.get('status') == 'published'), key=lambda d: d['id']),
}
json.dump(live, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(a.out, 'items:', len(live['items']))
