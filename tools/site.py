#!/usr/bin/env python3
"""Puts the website together: python3 tools/site.py <empty folder>. The newest version is the front page, every older one stays playable under versions/<version>/, and version.json tells running copies what the newest is."""
import sys, os, json, re, html, shutil, subprocess
from history import releases, ROOT

out = sys.argv[1]
os.makedirs(out + '/versions', exist_ok=True)
new = open(ROOT + '/VERSION').read().strip()
shutil.copy(ROOT + '/dist/index.html', out + '/index.html')
open(out + '/.nojekyll', 'w').close()

# what changed, by version
log, cur = {}, None
for l in open(ROOT + '/CHANGELOG.md'):
    m = re.match(r'## ([\d.]+)', l)
    if m: cur = m[1]; log[cur] = []
    elif cur and l.startswith('- '): log[cur].append(l[2:].strip())

rows, date = [], ''
for v, d, c in releases():
    os.makedirs(f'{out}/versions/{v}', exist_ok=True)
    with open(f'{out}/versions/{v}/index.html', 'wb') as f:
        subprocess.run(['git', '-C', ROOT, 'show', c + ':dist/index.html'], stdout=f, check=True)
    items = ''.join('<li>' + re.sub(r'`([^`]*)`', r'<code>\1</code>', html.escape(x)) + '</li>' for x in log.get(v, []))
    rows.append(f'<section><h2>{v}</h2><p><time>{d}</time> <a href="{v}/">Play</a> <a href="https://github.com/A-AxeL/burst/tree/{c}">Code</a></p>' + (f'<details><summary>What changed</summary><ul>{items}</ul></details>' if items else '') + '</section>')
    if v == new: date = d
json.dump({'version': new, 'date': date}, open(out + '/version.json', 'w'))
open(out + '/versions/index.html', 'w').write(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Burst, every version</title>
<style>body{{margin:0;background:#141816;color:#f2eddd;font:17px/1.45 'Barlow Semi Condensed','Arial Narrow',system-ui,sans-serif}}main{{max-width:640px;margin:0 auto;padding:36px 18px 80px}}h1{{font-size:32px;line-height:1.1;margin:0 0 8px}}section{{padding:16px 0;border-top:1px solid #36423d}}h2{{margin:0;font-size:23px}}p{{margin:2px 0 0}}time{{color:#a9b3a8;margin-right:14px}}a{{color:#f0ae38;margin-right:12px;text-underline-offset:3px}}summary{{cursor:pointer;color:#a9b3a8;margin-top:6px}}li{{margin:7px 0}}</style>
<main><h1>Every version of Burst</h1><p style="margin-bottom:22px"><a href="../">Play the newest, {new}</a></p>{''.join(rows)}</main></html>''')
print(new, date, len(rows), 'versions')
