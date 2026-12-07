# Fasadfärger från gatubilderna: varje bild tittar längs kamerans riktning,
# träffar närmaste husvägg och läser av färgen på väggen i bilden.
import json, math, glob, sys, numpy as np
from PIL import Image, ImageOps
from pyproj import Transformer
KARTA, PHOTOS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']
T = Transformer.from_crs(4326, 3006, always_xy=True)
HFOV = math.radians(58)
VFOV = 2 * math.atan(math.tan(HFOV / 2) * 960 / 720)
HORIZON = float(sys.argv[4]) if len(sys.argv) > 4 else 0.50
CAMH = 1.25
# väggar
edges = []
for bi, f in enumerate(D['foot']):
    P = [(f[k], f[k + 1]) for k in range(2, len(f), 2)]
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        edges.append((a[0], a[1], b[0], b[1], bi, f[0]))
E = np.array([e[:4] for e in edges]); EB = np.array([e[4] for e in edges]); EH = np.array([e[5] for e in edges])
# bilder i tidsordning, kurs från GPS-spåret när bilen rör sig

def dms(v): return float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
ph = []
for fn in sorted(glob.glob(PHOTOS + '/*.jpg')):
    g = Image.open(fn).getexif().get_ifd(0x8825)
    lat, lon = dms(g[2]), dms(g[4])
    e, n = T.transform(lon, lat); x, y = e - E0, N0 - n
    if not (-50 < x < D['W'] + 50 and -50 < y < D['H'] + 50): continue
    ph.append({'fn': fn, 'x': x, 'y': y, 'dir': float(g.get(17, 0)), 'spd': float(g.get(13, 0)), 't': int(fn.split('_')[-1][:-4])})
for i, p in enumerate(ph):
    p['head'] = p['dir']
    for q in (ph[i + 1] if i + 1 < len(ph) else None, ph[i - 1] if i > 0 else None):
        if q and abs(q['t'] - p['t']) < 12000:
            dx, dy = q['x'] - p['x'], q['y'] - p['y']
            if math.hypot(dx, dy) > 12:
                c = math.degrees(math.atan2(dx, -dy)) % 360
                if q['t'] < p['t']: c = (c + 180) % 360
                if abs((c - p['dir'] + 540) % 360 - 180) < 50: p['head'] = c
                break
print('photos in map', len(ph))
samples = {}
def ray(px, py, ang, maxd=70):
    dx, dy = math.sin(ang), -math.cos(ang)
    x1, y1, x2, y2 = E[:, 0], E[:, 1], E[:, 2], E[:, 3]
    ex, ey = x2 - x1, y2 - y1
    den = dx * ey - dy * ex
    with np.errstate(divide='ignore', invalid='ignore'):
        t = ((x1 - px) * ey - (y1 - py) * ex) / den
        u = ((x1 - px) * dy - (y1 - py) * dx) / den
    ok = (np.abs(den) > 1e-9) & (t > 1.5) & (t < maxd) & (u >= 0) & (u <= 1)
    if not ok.any(): return None
    i = np.argmin(np.where(ok, t, 1e9)); return i, t[i]
dbg = []
for p in ph:
    near = np.hypot((E[:, 0] + E[:, 2]) / 2 - p['x'], (E[:, 1] + E[:, 3]) / 2 - p['y']) < 110
    if not near.any(): continue
    Esave = E
    im = np.asarray(ImageOps.exif_transpose(Image.open(p['fn'])).convert('RGB')).astype(np.float32)
    Hh, Ww = im.shape[:2]
    fv = (Hh / 2) / math.tan(VFOV / 2); vh = HORIZON * Hh
    top = im[: int(0.6 * Hh)].reshape(-1, 3)
    im = im * (top.mean() / (top.mean(axis=0) + 1))          # gråvärldsbalans: bort med det blå skymningsljuset
    ref = np.percentile(im[: int(0.6 * Hh)].mean(axis=2), 92) + 1
    hits = []
    for u in range(8, Ww, 12):
        a = math.radians(p['head']) + (u / Ww - 0.5) * HFOV
        globals()['E'] = Esave
        r = ray(p['x'], p['y'], a, 45)
        if not r: continue
        i, t = r; d = t * math.cos(a - math.radians(p['head']))
        bi, h = EB[i], EH[i]
        z0, z1 = 3.0, min(h - 1.5, 10)
        if z1 <= z0 + 0.5: continue
        v0 = int(vh - fv * (z1 - CAMH) / d); v1 = int(vh - fv * (z0 - CAMH) / d)
        v0 = max(0, v0); v1 = min(int(0.6 * Hh), v1)
        if v1 - v0 < 6: continue
        col = im[v0:v1:3, max(0, u - 4):u + 5:3].reshape(-1, 3)
        col = col / ref
        mx, mn = col.max(axis=1), col.min(axis=1)
        col = col[(col.mean(axis=1) < 0.72) & ~((mx > 0.6) & (mx - mn < 0.05))]   # bort med himmel och reflexer
        if len(col) > 4: samples.setdefault(int(bi), []).append(np.median(col, axis=0, keepdims=True).repeat(len(col), 0))
        hits.append((u, v0, v1, int(bi)))
    dbg.append((p['fn'], hits, p))
import colorsys
out = {}
for bi, arr in samples.items():
    a = np.concatenate(arr)
    if len(a) < 40: continue
    r, g, b = np.median(a, axis=0)
    h, l, s_ = colorsys.rgb_to_hls(min(r, 1), min(g, 1), min(b, 1))
    s_ = min(0.75, s_ * 1.9 + 0.04); l = 0.38 + 0.5 * min(1, l * 1.15)
    rr, gg, bb = colorsys.hls_to_rgb(h, l, s_)
    out[bi] = '#%02x%02x%02x' % (int(rr * 255), int(gg * 255), int(bb * 255))
print('buildings coloured', len(out))
open(OUT, 'w').write('// Fasadfärger avlästa från gatubilderna (tools/facades.py). Nyckel = husets nummer i stockholm_karta.js\nMT.STHLM_FACADES = ' + json.dumps(out) + ';\n')
json.dump([(f, h, p['head']) for f, h, p in dbg], open('/tmp/fas/dbg.json', 'w'))
