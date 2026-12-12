# Flyttar hus som ligger på eller över en väg i Hälleforsnäs bort från vägen (eller tar bort dem om de inte går att flytta).
#   python3 tools/halle_fixa_hus.py js/cities/halleforsnas_karta.js js/cities/halleforsnas_bilddata.js
import json, math, sys
def ld(f, k):
    s = open(f).read(); i = s.index(k + ' =') + len(k) + 2; return json.loads(s[i:].rstrip().rstrip(';'))
K = ld(sys.argv[1], 'MT.HALLE_DATA'); P = ld(sys.argv[2], 'MT.HALLE_PHOTO')
segs = [(a, b, r.get('w', 8)) for r in K['roads'] for a, b in zip(r['pts'], r['pts'][1:])]
def near(p):
    best = (1e9, None)
    for a, b, w in segs:
        dx, dy = b[0] - a[0], b[1] - a[1]; L = dx * dx + dy * dy or 1e-9
        u = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); qx, qy = a[0] + u * dx, a[1] + u * dy
        d = math.hypot(p[0] - qx, p[1] - qy) - w / 2
        if d < best[0]: best = (d, (qx, qy))
    return best
def samples(pts):
    out = []
    for k in range(4):
        a, b = pts[k], pts[(k + 1) % 4]
        out += [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (0, .25, .5, .75)]
    return out + [(sum(p[0] for p in pts) / 4, sum(p[1] for p in pts) / 4)]
margin = 1.0; moved = removed = 0; keep = []
for h in P['houses']:
    for _ in range(12):
        worst = min(samples(h['pts']), key=lambda s: near(s)[0]); d, q = near(worst)
        if d >= margin - 1e-6: break
        nx, ny = worst[0] - q[0], worst[1] - q[1]; L = math.hypot(nx, ny)
        if L < 1e-6:
            c = (sum(p[0] for p in h['pts']) / 4, sum(p[1] for p in h['pts']) / 4); nx, ny = c[0] - q[0], c[1] - q[1]; L = math.hypot(nx, ny) or 1
        s = margin - d + 0.05
        h['pts'] = [[round(p[0] + nx / L * s, 1), round(p[1] + ny / L * s, 1)] for p in h['pts']]
    else:
        removed += 1; continue
    if h.get('_m'): pass
    keep.append(h)
moved = sum(1 for a, b in zip(P['houses'], keep) if a is b)
P['houses'] = keep
open(sys.argv[2], 'w').write(open(sys.argv[2]).read().split('\n')[0] + '\nMT.HALLE_PHOTO = ' + json.dumps(P, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('hus kvar', len(keep), 'borttagna', removed)
