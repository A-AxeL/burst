#!/usr/bin/env python3
"""Every release as "version date commit", newest first. versions.csv holds the old ones; anything newer is read from git: the first commit that carries a new VERSION is that release."""
import subprocess, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
git = lambda *a: subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True, check=True).stdout.strip()

def releases():
    out = {}
    for l in open(os.path.join(ROOT, 'versions.csv')):
        if l.strip() and l[0] != '#':
            v, d, c = l.strip().split(',')
            out[v] = (d, c)
    for c in git('log', '--reverse', '--format=%H', '--', 'VERSION').split():
        v = git('show', c + ':VERSION')
        if v and v not in out:
            out[v] = (git('log', '-1', '--format=%cs', c), c)
    return sorted(((v, *x) for v, x in out.items()), key=lambda r: [int(n) for n in r[0].split('.')], reverse=True)

if __name__ == '__main__':
    for r in releases():
        print(*r)
