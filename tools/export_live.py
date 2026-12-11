#!/usr/bin/env python3
"""Gộp các tệp db_list (mỗi dòng một JSON: id, data, ...) thành data/live.json cho bản tĩnh.
Chỉ giữ mục/video đã duyệt (status=published), bỏ lịch sử sửa và mã người dùng.
Dùng: python3 -I tools/export_live.py --items F --videos F --sources F --scans F --out data/live.json"""
import argparse, json, datetime

def rows(path):
    if not path: return []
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
for k in ('items', 'videos', 'sources', 'scans'): ap.add_argument('--' + k)
ap.add_argument('--out', required=True)
a = ap.parse_args()
live = {
    'exportedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'items': [clean(d) for d in rows(a.items) if d.get('status') == 'published'],
    'videos': [clean(d) for d in rows(a.videos) if d.get('status') == 'published'],
    'sources': [clean(d) for d in rows(a.sources)],
    'scans': sorted([clean(d) for d in rows(a.scans)], key=lambda s: s.get('startedAt', ''), reverse=True)[:25],
}
json.dump(live, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(a.out, {k: len(v) for k, v in live.items() if isinstance(v, list)})
