# Fasader från gatubilderna (Taxi Street Capture).
# För varje bild: kamerans position, riktning, lutning och synfält (från bildens kommentar).
# En stråle per bildkolumn träffar närmaste husvägg i spelets karta. Väggen "rätas ut" till
# en fasadbild i meter (0,2 m per pixel). Ur fasadbilderna räknas sedan
#   - fasadens färg (vitbalanserad, utan himmel och reflexer)
#   - fönstrens rytm: våningshöjd, avstånd mellan fönstren, fönstrens bredd och höjd
#   - om bottenvåningen har stora butiksfönster.
#   python3 tools/facades.py js/cities/stockholm_karta.js bildmapp [bildmapp …] js/cities/stockholm_fasader.js
import json, math, glob, sys, base64, colorsys, os
import numpy as np
from PIL import Image, ImageOps
from pyproj import Transformer

KARTA, OUT = sys.argv[1], sys.argv[-1]
DIRS = sys.argv[2:-1]
DEBUG = os.environ.get('FASAD_DEBUG')
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']
T = Transformer.from_crs(4326, 3006, always_xy=True)
CAMH = 1.25            # kamerans höjd över gatan
RES = 0.2              # meter per pixel i de uträtade fasaderna

# höjdkartan (backarna), så att ett hus i en slänt hamnar på rätt höjd i bilden
t = D['terrain']; TD = np.frombuffer(base64.b64decode(t['b64']), dtype='<i2').reshape(t['ny'], t['nx']) / 100
def terr(x, y):
    gx = min(max((x - t['x0']) / t['cell'], 0), t['nx'] - 1.001); gy = min(max((y - t['y0']) / t['cell'], 0), t['ny'] - 1.001)
    i, j = int(gx), int(gy); fx, fy = gx - i, gy - j
    return (TD[j, i] * (1 - fx) + TD[j, i + 1] * fx) * (1 - fy) + (TD[j + 1, i] * (1 - fx) + TD[j + 1, i + 1] * fx) * fy

# väggar
edges = []
for bi, f in enumerate(D['foot']):
    P = [(f[k], f[k + 1]) for k in range(2, len(f), 2)]
    cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
    base = terr(cx, cy)
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) > 2.5: edges.append((a[0], a[1], b[0], b[1], bi, f[0], base))
E = np.array([e[:4] for e in edges]); EB = np.array([e[4] for e in edges]); EH = np.array([e[5] for e in edges]); EBASE = np.array([e[6] for e in edges])
EMX, EMY = (E[:, 0] + E[:, 2]) / 2, (E[:, 1] + E[:, 3]) / 2
ELEN = np.hypot(E[:, 2] - E[:, 0], E[:, 3] - E[:, 1])
print('walls', len(E))

def dms(v): return float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
def comment(im):
    c = im.getexif().get_ifd(0x8769).get(0x9286) or b''
    if isinstance(c, bytes): c = c.decode('utf-8', 'ignore')
    c = c.replace('ASCII\x00\x00\x00', '')
    out = {}
    for part in c.split(';'):
        if '=' in part:
            k, v = part.split('=', 1); out[k.strip('\x00 ')] = v
    return out

ph = []
for d in DIRS:
    for fn in sorted(glob.glob(d + '/*.jpg')):
        im = Image.open(fn); g = im.getexif().get_ifd(0x8825)
        try: lat, lon = dms(g[2]), dms(g[4])
        except Exception: continue
        c = comment(im)
        e, n = T.transform(lon, lat); x, y = e - E0, N0 - n
        if not (-50 < x < D['W'] + 50 and -50 < y < D['H'] + 50): continue
        ph.append({'fn': fn, 'x': x, 'y': y, 'dir': float(g.get(17, 0)), 't': int(fn.split('_')[-1][:-4]),
                   'hfov': float(c.get('synfalt_staende_grader', 58)), 'pitch': float(c.get('lutning_grader', 0) or 0),
                   'src': c.get('riktning', '')})
ph.sort(key=lambda p: p['t'])
# riktning: GPS-kursen från spåret när bilen rör sig (kompassen störs av bilen)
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

canv = {}        # vägg -> [summa färg, antal] i fasadkoordinater
def canvas(ei, h):
    if ei not in canv:
        w = int(ELEN[ei] / RES) + 1; hh = int(min(h, 24) / RES) + 1
        canv[ei] = [np.zeros((hh, w, 3), np.float32), np.zeros((hh, w), np.float32)]
    return canv[ei]

for n_, p in enumerate(ph):
    near = np.flatnonzero(np.hypot(EMX - p['x'], EMY - p['y']) < 90)
    if not len(near): continue
    im = ImageOps.exif_transpose(Image.open(p['fn'])).convert('RGB')
    if im.size[0] > 1440: im = im.resize((1440, int(im.size[1] * 1440 / im.size[0])))
    A = np.asarray(im).astype(np.float32)
    Hh, Ww = A.shape[:2]
    top = A[: int(0.55 * Hh)].reshape(-1, 3)
    A = A * (top.mean() / (top.mean(axis=0) + 1))            # gråvärldsbalans
    ref = np.percentile(A[: int(0.55 * Hh)].mean(axis=2), 95) + 1
    hf = math.radians(p['hfov']); f = (Ww / 2) / math.tan(hf / 2); cxp, cyp = Ww / 2, Hh / 2
    th = math.radians(p['head']); pt = math.radians(p['pitch'])
    fwd = np.array([math.sin(th), -math.cos(th)]); rgt = np.array([math.cos(th), math.sin(th)])
    camz = terr(p['x'], p['y']) + CAMH
    # strålar för varannan kolumn, mot väggarna i närheten
    us = np.arange(1, Ww, 2)
    ang = th + np.arctan((us - cxp) / f)
    dx, dy = np.sin(ang)[:, None], -np.cos(ang)[:, None]
    x1, y1, x2, y2 = E[near, 0], E[near, 1], E[near, 2], E[near, 3]
    ex, ey = (x2 - x1)[None, :], (y2 - y1)[None, :]
    den = dx * ey - dy * ex
    with np.errstate(divide='ignore', invalid='ignore'):
        tt = ((x1 - p['x'])[None, :] * ey - (y1 - p['y'])[None, :] * ex) / den
        uu = ((x1 - p['x'])[None, :] * dy - (y1 - p['y'])[None, :] * dx) / den
    ok = (np.abs(den) > 1e-9) & (tt > 2) & (tt < 70) & (uu >= 0) & (uu <= 1)
    tt = np.where(ok, tt, 1e9)
    k = np.argmin(tt, axis=1); dist = tt[np.arange(len(us)), k]
    for ci in np.flatnonzero(dist < 70):
        ei = near[k[ci]]; d = dist[ci]
        # bara väggar vi ser någorlunda rakt framifrån (inte i skarp vinkel)
        wx, wy = E[ei, 2] - E[ei, 0], E[ei, 3] - E[ei, 1]
        cosv = abs(dx[ci, 0] * wy - dy[ci, 0] * wx) / ELEN[ei]
        if cosv < 0.35: continue
        sx = p['x'] + dx[ci, 0] * d; sy = p['y'] + dy[ci, 0] * d
        s_ = math.hypot(sx - E[ei, 0], sy - E[ei, 1])
        h = EH[ei]; cv = canvas(ei, h)
        xf = (sx - p['x']) * fwd[0] + (sy - p['y']) * fwd[1]
        zs = np.arange(0.4, min(h, 24) - 0.2, RES)
        zc = EBASE[ei] + zs - camz
        fw = xf * math.cos(pt) + zc * math.sin(pt); up = -xf * math.sin(pt) + zc * math.cos(pt)
        v = (cyp - f * up / fw).astype(int)
        good = (fw > 1) & (v >= 0) & (v < int(0.6 * Hh))         # ovanför instrumentbrädan
        if good.sum() < 5: continue
        col = int(s_ / RES); u = us[ci]
        rows = (zs[good] / RES).astype(int)
        px = A[v[good], u] / ref
        w8 = min(1.0, 18.0 / d)                                     # närmare bilder väger mer
        for dcol in (0, 1):
            if 0 <= col + dcol < cv[0].shape[1]:
                cv[0][rows, col + dcol] += px * w8; cv[1][rows, col + dcol] += w8
    if n_ % 100 == 0: print('photo', n_, 'walls with pixels', len(canv), flush=True)

# ---------------- avläsning per vägg ----------------
def period(prof, lo, hi):
    prof = prof - prof.mean()
    if prof.std() < 1e-4: return None, 0
    best, bl = 0, None
    for L in range(int(lo / RES), int(hi / RES) + 1):
        if L >= len(prof) // 2: break
        c = np.corrcoef(prof[:-L], prof[L:])[0, 1]
        if c > best: best, bl = c, L
    return (bl * RES if bl else None), best

res = {}
dbg = []
for ei, (S, C) in canv.items():
    filled = C > 0.05
    if filled.sum() < 300: continue
    bi = int(EB[ei]); h = EH[ei]
    img = np.where(filled[..., None], S / np.maximum(C, 1e-6)[..., None], np.nan)
    cols = np.flatnonzero(filled.mean(axis=0) > 0.4)
    if len(cols) < 20: continue
    sub = img[:, cols[0]:cols[-1] + 1]
    gray = np.nanmean(sub, axis=2)
    pix = sub[np.isfinite(gray)]
    lum = pix.mean(axis=1); mx, mn = pix.max(axis=1), pix.min(axis=1)
    wall = pix[(lum < 0.85) & ~((mx > 0.6) & (mx - mn < 0.05))]
    r = res.setdefault(bi, {'col': [], 'win': [], 'shop': []})
    if len(wall) > 50:
        # fasadens färg = den ljusare halvan (fönstren är mörka)
        bright = wall[wall.mean(axis=1) >= np.median(wall.mean(axis=1))]
        r['col'].append((np.median(bright, axis=0), len(wall)))
    # fönster: mörkare fläckar i ett regelbundet mönster
    g = np.where(np.isfinite(gray), gray, np.nanmedian(gray))
    dark = (np.nanmedian(gray) - g)
    upper = dark[int(3.2 / RES):]
    if upper.shape[0] > int(6 / RES):
        vprof = upper.mean(axis=1); hprof = upper.mean(axis=0)
        fh, cf = period(vprof, 2.6, 4.6)
        sp, cs = period(hprof, 1.5, 6.0)
        if fh and sp and cf > 0.4 and cs > 0.35 and 2.9 <= fh <= 4.4 and 1.8 <= sp <= 5.5:
            # bredd och höjd: andel av varje period som är mörkare än snittet
            hfold = np.array([hprof[i::int(sp / RES)][:len(hprof) // int(sp / RES)].mean() for i in range(int(sp / RES))]) if len(hprof) >= 2 * int(sp / RES) else None
            vfold = np.array([vprof[i::int(fh / RES)][:len(vprof) // int(fh / RES)].mean() for i in range(int(fh / RES))]) if len(vprof) >= 2 * int(fh / RES) else None
            ww = float(np.clip((hfold > hfold.mean()).mean(), 0.22, 0.8)) if hfold is not None else 0.45
            wh = float(np.clip((vfold > vfold.mean()).mean(), 0.3, 0.8)) if vfold is not None else 0.55
            r['win'].append((fh, sp, ww, wh, cf + cs, len(cols)))
    # butik i bottenvåningen: mörkt band 0,6–3 m
    gl = dark[int(0.6 / RES):int(3.0 / RES)]
    if gl.size and np.isfinite(gl).any():
        r['shop'].append(float(np.nanmean(gl)))
    if DEBUG and len(dbg) < 24 and len(cols) > 60: dbg.append((bi, sub))

out = {}
for bi, r in res.items():
    o = {}
    if r['col']:
        cs = np.array([c for c, _ in r['col']]); ws = np.array([w for _, w in r['col']], float)
        rr, gg, bb = np.average(cs, axis=0, weights=ws)
        hh, ll, ss = colorsys.rgb_to_hls(min(rr, 1), min(gg, 1), min(bb, 1))
        ss = min(0.7, ss * 1.7 + 0.03); ll = 0.36 + 0.52 * min(1, ll * 1.05)
        o['c'] = '#%02x%02x%02x' % tuple(int(v * 255) for v in colorsys.hls_to_rgb(hh, ll, ss))
    if r['win'] and sum(w[5] for w in r['win']) >= 40:      # minst 8 m fasad med tydligt mönster
        W_ = np.array(r['win']); w8 = W_[:, 4] * W_[:, 5]
        o['w'] = [round(float(np.average(W_[:, i], weights=w8)), 2) for i in range(4)]
    if r['shop'] and np.median(r['shop']) > 0.05: o['s'] = 1
    if o: out[str(bi)] = o
print('buildings:', len(out), 'with colour', sum('c' in o for o in out.values()), 'with windows', sum('w' in o for o in out.values()),
      'with shops', sum('s' in o for o in out.values()))
open(OUT, 'w').write('// Fasader avlästa från Mickes gatubilder (tools/facades.py). Nyckel = husets nummer i stockholm_karta.js\n'
                     '// c = fasadfärg, w = [våningshöjd m, fönsteravstånd m, fönsterbredd andel, fönsterhöjd andel], s = butiksfönster\n'
                     'MT.STHLM_FACADES = ' + json.dumps(out, separators=(',', ':')) + ';\n')
if DEBUG:
    import pickle; pickle.dump(dbg, open(DEBUG, 'wb'))
