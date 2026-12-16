#!/usr/bin/env python3
"""Tell IndexNow-enabled search engines (Bing, Yandex, ...) about changed URLs.

    python3 tools/indexnow.py            # print the URLs that would be submitted (dry run)
    python3 tools/indexnow.py --send     # POST them to https://api.indexnow.org/indexnow

URLs come from sitemap.xml. The key file lives at the site root (see KEY below); the engines fetch it to
verify the site. Run with --send after content changes, once the pages are deployed.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOST = 'richtext.online'
KEY = '84ed22f1489960b6e10d33c411ca9a9d'


def urls():
    return re.findall(r'<loc>([^<]+)</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))


def main():
    found = urls()
    key_file = ROOT / (KEY + '.txt')
    if not key_file.exists() or key_file.read_text().strip() != KEY:
        raise SystemExit('key file %s.txt missing or wrong' % KEY)
    payload = {'host': HOST, 'key': KEY, 'keyLocation': 'https://%s/%s.txt' % (HOST, KEY), 'urlList': found}
    print('%d URLs' % len(found))
    if '--send' not in sys.argv:
        print('\n'.join(found))
        print('dry run; add --send to submit')
        return
    req = urllib.request.Request('https://api.indexnow.org/indexnow', json.dumps(payload).encode(),
                                 {'Content-Type': 'application/json; charset=utf-8'})
    with urllib.request.urlopen(req, timeout=30) as r:
        print('HTTP', r.status)


if __name__ == '__main__':
    main()
