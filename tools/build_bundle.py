#!/usr/bin/env python3
"""Tạo gói dữ liệu ẩn (chưa mã hóa) từ các tệp db_list của artifact Kho DIY.
Dùng một lần khi chuyển dữ liệu từ bản Claude sang repo.
python3 -I tools/build_bundle.py --dump collection=FILE ... --videos videos.json --links links.json --out bundle.json"""
import argparse, json, datetime

ap = argparse.ArgumentParser()
ap.add_argument('--dump', action='append', default=[], help='collection=tệp db_list')
ap.add_argument('--videos'); ap.add_argument('--links'); ap.add_argument('--out', required=True)
a = ap.parse_args()
cols = {c: {} for c in ('items', 'queue', 'sources', 'scans', 'scanErrors', 'videos', 'settings', 'scanRequests')}
for spec in a.dump:
    name, path = spec.split('=', 1)
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        o = json.loads(line[line.find('{'):])
        cols.setdefault(name, {})[o['id']] = o.get('data') or {}
bundle = {
    'version': 1,
    'createdAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'collections': cols,
    'videoCatalog': json.load(open(a.videos, encoding='utf-8')) if a.videos else [],
    'links': json.load(open(a.links, encoding='utf-8')) if a.links else [],
}
json.dump(bundle, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(a.out, {k: len(v) for k, v in cols.items()}, 'videoCatalog', len(bundle['videoCatalog']), 'links', len(bundle['links']))
