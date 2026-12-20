#!/usr/bin/env python3
"""Smoke tests that need no packages: static HTML checks, then a headless-Chrome run.

    python3 tools/smoke_test.py            # both
    python3 tools/smoke_test.py --static   # HTML checks only (no browser needed)

The browser part serves the repo over localhost, loads tools/smoke.html (which opens every
page in an iframe and exercises autosave, the counter, sharing, Markdown mode and embed
isolation) and reads the JSON result from the dumped DOM. It needs Chrome/Chromium and
internet access (the page loads its CDN libraries).
"""
import glob, html, http.server, json, os, re, shutil, socketserver, subprocess, sys, threading
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class Scan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.ids, self.refs, self.errors = [], [], [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.append(a['id'])
        for k in ('href', 'src'):
            if a.get(k):
                self.refs.append(a[k])
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack or self.stack[-1][0] != tag:
            self.errors.append('line %d: unexpected </%s> (open: %s)' % (self.getpos()[0], tag, self.stack[-1] if self.stack else None))
            if tag in [t for t, _ in self.stack]:
                while self.stack and self.stack[-1][0] != tag:
                    self.stack.pop()
                self.stack.pop()
        else:
            self.stack.pop()


def static_checks():
    problems = []
    pages = sorted(glob.glob(os.path.join(ROOT, '*.html')) + glob.glob(os.path.join(ROOT, '*', 'index.html')))
    pages = [p for p in pages if '/tools/' not in p and '/node_modules/' not in p and not p.endswith('smoke.html')]
    for path in pages:
        rel = os.path.relpath(path, ROOT)
        s = Scan()
        s.feed(open(path, encoding='utf-8').read())
        s.close()
        for e in s.errors:
            problems.append('%s: %s' % (rel, e))
        for t, line in s.stack:
            problems.append('%s: <%s> opened on line %d is never closed' % (rel, t, line))
        dup = sorted({i for i in s.ids if s.ids.count(i) > 1})
        if dup:
            problems.append('%s: duplicate ids %s' % (rel, dup))
        for ref in s.refs:
            if re.match(r'^(https?:|//|mailto:|tel:|data:|#|javascript:)', ref):
                continue
            target = ref.split('#')[0].split('?')[0]
            if not target:
                continue
            fs = os.path.join(ROOT, target.lstrip('/')) if target.startswith('/') else os.path.join(os.path.dirname(path), target)
            if os.path.isdir(fs):
                fs = os.path.join(fs, 'index.html')
            if not os.path.exists(fs):
                problems.append('%s: broken local reference %s' % (rel, ref))
    # every icon used by a page or by editor.js must exist in the sprite inlined in that page
    used = set()
    for path in pages:
        text = open(path, encoding='utf-8').read()
        if '<use href="#i-' not in text:
            continue
        sprite = set(re.findall(r'<symbol id="(i-[^"]+)"', text))
        found = set(re.findall(r'<use href="#(i-[a-z0-9-]+)"', text))
        used |= found
        for missing in sorted(found - sprite):
            problems.append('%s: no <symbol> for %s (run tools/build_icons.py, then tools/build_i18n.py build)' % (os.path.relpath(path, ROOT), missing))
    js = set(re.findall(r'<use href="#(i-[a-z0-9-]+)"', open(os.path.join(ROOT, 'editor.js'), encoding='utf-8').read()))
    index_sprite = set(re.findall(r'<symbol id="(i-[^"]+)"', open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()))
    for missing in sorted(js - index_sprite):
        problems.append('editor.js uses icon %s that is not in the sprite' % missing)
    used |= js
    print('static: %d pages scanned, %d icons used' % (len(pages), len(used)))
    return problems


def browser_checks():
    chrome = next((c for c in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser') if shutil.which(c)), None)
    if not chrome:
        return ['no Chrome/Chromium found on PATH']
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)
        def log_message(self, *a):
            pass
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Quiet)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    m = None
    try:
        # the page loads real CDN scripts under headless Chrome's virtual clock, which occasionally
        # stalls before the harness finishes, so retry a stalled run a few times
        for attempt in range(12):
            out = subprocess.run([chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=120000',
                                  '--dump-dom', 'http://localhost:%d/tools/smoke.html' % port],
                                 capture_output=True, text=True, timeout=240).stdout
            m = re.search(r'<pre id="out">(.*?)</pre>', out, re.S)
            if m and m.group(1) != 'pending':
                break
            print('browser run stalled (attempt %d), retrying' % (attempt + 1))
    finally:
        srv.shutdown()
    if not m or m.group(1) == 'pending':
        return ['browser run did not finish (harness result missing)']
    results = json.loads(html.unescape(m.group(1)))
    bad = ['%s %s' % (r['name'], r['detail']) for r in results if not r['ok']]
    print('browser: %d checks, %d failed' % (len(results), len(bad)))
    return bad


if __name__ == '__main__':
    problems = static_checks()
    if '--static' not in sys.argv:
        problems += browser_checks()
    for p in problems:
        print('FAIL', p)
    sys.exit(1 if problems else 0)
