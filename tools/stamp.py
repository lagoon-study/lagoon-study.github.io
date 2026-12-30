#!/usr/bin/env python3
"""Run after every change to www/ and before uploading: python3 tools/stamp.py
Writes www/sw-files.js, the list of files that the installed app stores, with a fingerprint of each.
Large extras (recordings, full-size wallpapers) are left out; the app stores them when they are used."""
import hashlib, json, os
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(T, 'www') if os.path.isdir(os.path.join(T, 'www')) else T        # the project, or the repository of the site itself
APP = ('css/', 'data/', 'img/', 'js/')                                              # guide pages, sitemap and tools are not part of the app
files = {}
for folder, _, names in os.walk(W):
    for n in names:
        f = os.path.relpath(os.path.join(folder, n), W).replace(os.sep, '/')
        big = f.startswith('audio/') or (f.startswith('img/wall/') and not f.endswith('-s.jpg') and not f.startswith('img/wall/lagoon')) or f.startswith('img/og-') or n in ('icon-1024.png', '.DS_Store')
        if not big and (f.startswith(APP) or f in ('index.html', 'manifest.json')):
            files[f] = hashlib.sha256(open(os.path.join(W, f), 'rb').read()).hexdigest()[:10]
files = dict(sorted(files.items()))
version = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:10]
with open(os.path.join(W, 'sw-files.js'), 'w') as o:
    o.write('/* written by tools/stamp.py */\nconst FILES = ' + json.dumps({'version': version, 'files': files}, indent=1) + ';\n')
print(len(files), 'files,', round(sum(os.path.getsize(os.path.join(W, f)) for f in files) / 1e6, 1), 'MB, version', version)
