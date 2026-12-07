# Betyg på fasaderna: hur väl syns varje husvägg mot gatan i gatubilderna?
# Ingen AI behövs. För varje bild räknas
#   - vilka husväggar i kartan kameran borde se (stråle per bildkolumn, som i facades.py)
#   - hur stor varje vägg blir i bild (bildpunkter per meter fasad)
#   - hur mycket den smetas ut av farten (fart, slutartid och vinkel)
#   - hur ljus den är och hur skarpa kanterna är i just den delen av bilden
#   - om väggen bara syns i skarp vinkel, och om taket hamnar utanför bilden.
# Varje vägg mot gatan får sin bästa bild och ett betyg: grön (inget fel), orange (ett fel),
# röd (flera fel) eller grå (aldrig sedd). Felen sparas, så att kartan kan säga vad som hjälper.
#   python3 tools/fasad_kvalitet.py js/cities/stockholm_karta.js roads.json bildmapp [bildmapp …] fasader.json
import json, math, glob, sys, os
import numpy as np
from PIL import Image, ImageOps
from pyproj import Transformer

KARTA, ROADS, OUT = sys.argv[1], sys.argv[2], sys.argv[-1]
DIRS = sys.argv[3:-1]
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']
T = Transformer.from_crs(4326, 3006, always_xy=True)
TI = Transformer.from_crs(3006, 4326, always_xy=True)
CAMH = 1.25

# gränser för ett godkänt foto av en fasad
MIN_PX_PER_M = 10     # ett fönster på 1,2 m ska bli minst ca 12 bildpunkter brett
MAX_SMEAR_PX = 3      # utsmetning av farten
MIN_LUM = 45          # medelljus 0–255 på fasaden
MIN_COS = 0.5         # vinkel mot väggen: under 0,5 (60°) blir fönstren för hoptryckta
MIN_TOP = 0.7         # andel av husets höjd som ryms i bilden
REASONS = ['suddig', 'mörk', 'för liten i bild', 'bara snett', 'taket utanför bild', 'otydlig (skymd, regn eller fel plats)']

t = D['terrain']; import base64
TD = np.frombuffer(base64.b64decode(t['b64']), dtype='<i2').reshape(t['ny'], t['nx']) / 100
def terr(x, y):
    gx = min(max((x - t['x0']) / t['cell'], 0), t['nx'] - 1.001); gy = min(max((y - t['y0']) / t['cell'], 0), t['ny'] - 1.001)
    i, j = int(gx), int(gy); fx, fy = gx - i, gy - j
    return (TD[j, i] * (1 - fx) + TD[j, i + 1] * fx) * (1 - fy) + (TD[j + 1, i] * (1 - fx) + TD[j + 1, i + 1] * fx) * fy

def to_local(lon, lat):
    e, n = T.transform(lon, lat); return e - E0, N0 - n
def to_ll(x, y):
    lon, lat = TI.transform(x + E0, N0 - y); return lon, lat

# ---------------- gator (för att hitta väggarna mot gatan och gatans namn) ----------------
R = json.load(open(ROADS))['stockholm']['roads']
rseg = []                         # x1 y1 x2 y2 namnindex
names = []
for name, ow, raw in R:
    ni = len(names); names.append(name or 'Namnlös gata')
    P = [to_local(raw[i] / 1e5, raw[i + 1] / 1e5) for i in range(0, len(raw), 2)]
    for a, b in zip(P, P[1:]): rseg.append((a[0], a[1], b[0], b[1], ni))
RS = np.array(rseg)
CELL = 50
rgrid = {}
for k, (x1, y1, x2, y2, ni) in enumerate(rseg):
    for gx in range(int(min(x1, x2) // CELL), int(max(x1, x2) // CELL) + 1):
        for gy in range(int(min(y1, y2) // CELL), int(max(y1, y2) // CELL) + 1):
            rgrid.setdefault((gx, gy), []).append(k)
def near_road(x, y, r):
    """närmaste gatusegment inom r meter: (avstånd, segment) eller (inf, None)"""
    ks = set()
    for gx in range(int((x - r) // CELL), int((x + r) // CELL) + 1):
        for gy in range(int((y - r) // CELL), int((y + r) // CELL) + 1):
            ks.update(rgrid.get((gx, gy), ()))
    if not ks: return math.inf, None
    ks = np.fromiter(ks, int); S = RS[ks]
    dx, dy = S[:, 2] - S[:, 0], S[:, 3] - S[:, 1]
    L2 = np.maximum(dx * dx + dy * dy, 1e-6)
    u = np.clip(((x - S[:, 0]) * dx + (y - S[:, 1]) * dy) / L2, 0, 1)
    d = np.hypot(x - S[:, 0] - u * dx, y - S[:, 1] - u * dy)
    i = int(np.argmin(d))
    return (d[i], ks[i]) if d[i] <= r else (math.inf, None)

# ---------------- väggar ----------------
edges = []
for bi, f in enumerate(D['foot']):
    P = [(f[k], f[k + 1]) for k in range(2, len(f), 2)]
    cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
    base = terr(cx, cy)
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L <= 2.5: continue
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        nx, ny = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
        if nx * (mx - cx) + ny * (my - cy) < 0: nx, ny = -nx, -ny          # normalen pekar utåt
        edges.append((a[0], a[1], b[0], b[1], bi, f[0], base, nx, ny))
E = np.array([e[:4] for e in edges]); EH = np.array([e[5] for e in edges]); EBASE = np.array([e[6] for e in edges])
EN = np.array([e[7:9] for e in edges])
EMX, EMY = (E[:, 0] + E[:, 2]) / 2, (E[:, 1] + E[:, 3]) / 2
ELEN = np.hypot(E[:, 2] - E[:, 0], E[:, 3] - E[:, 1])

# husen som rutnät (2 m), för att se om ett annat hus står mellan väggen och gatan
from PIL import ImageDraw
BR = 2.0
bimg = Image.new('L', (int(D['W'] / BR) + 1, int(D['H'] / BR) + 1), 0)
bd = ImageDraw.Draw(bimg)
for f in D['foot']:
    bd.polygon([(f[k] / BR, f[k + 1] / BR) for k in range(2, len(f), 2)], fill=1)
BIMG = np.asarray(bimg)
def inside(x, y):
    i, j = int(x / BR), int(y / BR)
    return 0 <= j < BIMG.shape[0] and 0 <= i < BIMG.shape[1] and BIMG[j, i] > 0

# väggar mot gatan: en gata finns rakt utanför, inom 40 m, utan något hus emellan
street = np.full(len(E), -1)
for i in range(len(E)):
    if ELEN[i] < 4: continue
    blocked = False
    for k in (3, 5, 7, 9, 12, 15, 18, 22, 26, 30, 35, 40):
        if inside(EMX[i] + EN[i, 0] * k, EMY[i] + EN[i, 1] * k): blocked = True
        if blocked: break
        d, seg = near_road(EMX[i] + EN[i, 0] * k, EMY[i] + EN[i, 1] * k, 6)
        if seg is not None:
            street[i] = int(RS[seg, 4]); break
SW = np.flatnonzero(street >= 0)
print('väggar', len(E), 'mot gatan', len(SW), flush=True)

# ---------------- bilder ----------------
def dms(v): return float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
def comment(ex):
    c = ex.get(0x9286) or b''
    if isinstance(c, bytes): c = c.decode('utf-8', 'ignore')
    out = {}
    for part in c.replace('ASCII\x00\x00\x00', '').split(';'):
        if '=' in part:
            k, v = part.split('=', 1); out[k.strip('\x00 ')] = v
    return out

ph = []
for d in DIRS:
    for fn in sorted(glob.glob(d + '/**/*.jpg', recursive=True)):
        if not os.path.basename(fn).startswith('taxi_'): continue
        im = Image.open(fn); exif = im.getexif(); g = exif.get_ifd(0x8825); sub = exif.get_ifd(0x8769)
        try: lat, lon = dms(g[2]), dms(g[4])
        except Exception: continue
        c = comment(sub)
        x, y = to_local(lon, lat)
        if not (-50 < x < D['W'] + 50 and -50 < y < D['H'] + 50): continue
        et = sub.get(0x829a); iso = sub.get(0x8827)
        ph.append({'fn': fn, 'name': os.path.basename(fn), 'x': x, 'y': y, 'dir': float(g.get(17, 0)),
                   't': int(os.path.basename(fn).split('_')[-1][:-4]),
                   'hfov': float(c.get('synfalt_staende_grader', 58)), 'pitch': float(c.get('lutning_grader', 0) or 0),
                   'v': max(0.0, float(c.get('fart_kmh', 0) or 0)) / 3.6,
                   'exp': float(et) if et else 0.01, 'iso': int(iso) if iso else 0})
ph.sort(key=lambda p: p['t'])
seen = set(); ph = [p for p in ph if not (p['name'] in seen or seen.add(p['name']))]
for i, p in enumerate(ph):                       # kurs från spåret, som i facades.py
    p['head'] = p['dir']
    for q in (ph[i + 1] if i + 1 < len(ph) else None, ph[i - 1] if i > 0 else None):
        if q and abs(q['t'] - p['t']) < 12000:
            dx, dy = q['x'] - p['x'], q['y'] - p['y']
            if math.hypot(dx, dy) > 12:
                cc = math.degrees(math.atan2(dx, -dy)) % 360
                if q['t'] < p['t']: cc = (cc + 180) % 360
                if abs((cc - p['dir'] + 540) % 360 - 180) < 50: p['head'] = cc
                break
print('bilder i kartan', len(ph), flush=True)

best = {}          # vägg -> (antal fel, bitar, bild, px_per_m, smear, lum, skärpa)
nobs = {}          # vägg -> antal godkända bilder
pres = []
for n_, p in enumerate(ph):
    near = np.flatnonzero(np.hypot(EMX - p['x'], EMY - p['y']) < 90)
    im = ImageOps.exif_transpose(Image.open(p['fn'])).convert('L')
    W0 = im.size[0]
    sc = 960 / W0
    im = im.resize((960, int(im.size[1] * sc)))
    A = np.asarray(im).astype(np.float32)
    Hh, Ww = A.shape
    gy_, gx_ = np.gradient(A)
    G = np.hypot(gx_, gy_)
    hf = math.radians(p['hfov']); f = (Ww / 2) / math.tan(hf / 2); f0 = f / sc
    vf = 2 * math.atan((Hh / 2) / f)
    cxp, cyp = Ww / 2, Hh / 2
    th = math.radians(p['head']); pt = math.radians(p['pitch'])
    fwd = np.array([math.sin(th), -math.cos(th)])
    camz = terr(p['x'], p['y']) + CAMH
    walls = {}
    if len(near):
        us = np.arange(1, Ww, 2)
        ang = th + np.arctan((us - cxp) / f)
        dx, dy = np.sin(ang)[:, None], -np.cos(ang)[:, None]
        x1, y1, x2, y2 = E[near, 0], E[near, 1], E[near, 2], E[near, 3]
        ex, ey = (x2 - x1)[None, :], (y2 - y1)[None, :]
        den = dx * ey - dy * ex
        with np.errstate(divide='ignore', invalid='ignore'):
            tt = ((x1 - p['x'])[None, :] * ey - (y1 - p['y'])[None, :] * ex) / den
            uu = ((x1 - p['x'])[None, :] * dy - (y1 - p['y'])[None, :] * dx) / den
        ok = (np.abs(den) > 1e-9) & (tt > 2) & (tt < 80) & (uu >= 0) & (uu <= 1)
        tt = np.where(ok, tt, 1e9)
        k = np.argmin(tt, axis=1); dist = tt[np.arange(len(us)), k]
        for ci in np.flatnonzero(dist < 80):
            ei = int(near[k[ci]])
            if street[ei] < 0: continue
            walls.setdefault(ei, []).append((ci, dist[ci]))
    obs = []
    for ei, cols in walls.items():
        if len(cols) < 8: continue                     # för smal bit av väggen
        ci = np.array([c for c, _ in cols]); dd = np.array([d for _, d in cols])
        d = float(np.median(dd))
        u = us[ci]
        # vinkel: cos mellan strålen och väggens normal
        a_ = th + math.atan((float(np.median(u)) - cxp) / f)
        rx, ry = math.sin(a_), -math.cos(a_)
        cosv = abs(rx * EN[ei, 0] + ry * EN[ei, 1])
        ppm = f0 * cosv / d                              # originalbildpunkter per meter fasad
        sinphi = abs(math.sin(a_ - th))                  # sidledes rörelse relativt strålen
        smear = p['v'] * max(sinphi, 0.15) / d * p['exp'] * f0
        # var väggen hamnar i höjdled
        h = min(EH[ei], 30)
        def vrow(z):
            zc = EBASE[ei] + z - camz
            fw = d * math.cos(pt) + zc * math.sin(pt); up = -d * math.sin(pt) + zc * math.cos(pt)
            return cyp - f * up / max(fw, 0.5)
        vtop, vbot = vrow(h), vrow(1.0)
        span = max(vbot - vtop, 1)
        topfrac = (min(vbot, 0.62 * Hh) - max(vtop, 0)) / span
        r0, r1 = int(max(vtop, 0)), int(min(vbot, 0.62 * Hh))
        lum, shp = 0.0, 0.0
        if r1 - r0 >= 6:
            reg = A[r0:r1, int(u.min()):int(u.max()) + 1]
            gr = G[r0:r1, int(u.min()):int(u.max()) + 1]
            lum = float(reg.mean())
            shp = float(np.percentile(gr, 90) / (np.percentile(reg, 95) - np.percentile(reg, 5) + 8))
        bits = 0
        if smear > MAX_SMEAR_PX: bits |= 1
        if lum < MIN_LUM: bits |= 2
        if ppm < MIN_PX_PER_M: bits |= 4
        if cosv < MIN_COS: bits |= 8
        if topfrac < MIN_TOP: bits |= 16
        if r1 - r0 >= 6 and shp < 0.06 and not bits & 1: bits |= 32
        nb = bin(bits).count('1')
        obs.append((ei, nb, bits, ppm, smear, lum, shp))
        cur = best.get(ei)
        score = (nb, -ppm)
        if cur is None or score < (cur[0], -cur[3]):
            best[ei] = (nb, bits, len(pres), ppm, smear, lum, shp)
        if nb == 0: nobs[ei] = nobs.get(ei, 0) + 1
    # bildens eget betyg
    big = [o for o in obs if o[3] >= MIN_PX_PER_M * 0.6]
    gsh = float(np.percentile(G[: int(0.6 * Hh)], 90) / (np.percentile(A[: int(0.6 * Hh)], 95) - np.percentile(A[: int(0.6 * Hh)], 5) + 8))
    glum = float(A[: int(0.6 * Hh)].mean())
    if not big: pst, pbits = 0, 0                                    # inget att se här (motorväg, skog, bro)
    else:
        good = sum(1 for o in big if o[1] == 0)
        pbits = 0
        for o in big: pbits |= o[2]
        pst = 3 if good >= max(1, len(big) // 2) else 2 if good else 1
    psmear = p['v'] * p['exp'] * f0 * 0.6 / 12                      # typisk utsmetning: hus 12 m bort, 37° åt sidan
    pres.append([p['name'], *[round(v, 5) for v in to_ll(p['x'], p['y'])[::-1]], round(p['head']), pst, pbits, len(big),
                 round(p['exp'] * 1000, 2), p['iso'], round(psmear, 1), round(gsh, 3), round(glum)])
    if n_ % 100 == 0: print('bild', n_, 'väggar med betyg', len(best), flush=True)

# ---------------- utdata ----------------
LON0, LAT0 = 1790000, 5925000
out_w = []
for ei in SW:
    a = to_ll(E[ei, 0], E[ei, 1]); b = to_ll(E[ei, 2], E[ei, 3])
    # kompakt: första punkten relativt kartans hörn, andra som skillnad (enhet 1e-5 grader)
    ax, ay = round(a[0] * 1e5) - LON0, round(a[1] * 1e5) - LAT0
    co = [ax, ay, round(b[0] * 1e5) - LON0 - ax, round(b[1] * 1e5) - LAT0 - ay]
    if ei in best:
        nb, bits, pi, ppm, sm, lum, shp = best[ei]
        st = 3 if nb == 0 else 2 if nb == 1 else 1
        out_w.append(co + [st, bits, int(street[ei]), nobs.get(ei, 0), pi, round(ppm, 1), round(sm, 1), round(lum), round(shp, 2)])
    else:
        out_w.append(co + [0, 0, int(street[ei]), 0, -1, 0, 0, 0, 0])
used = sorted({w[6] for w in out_w}); remap = {o: i for i, o in enumerate(used)}
for w in out_w: w[6] = remap[w[6]]
res = {'origin': [LON0, LAT0], 'reasons': REASONS, 'streets': [names[i] for i in used], 'walls': out_w, 'photos': pres,
       'limits': {'px_per_m': MIN_PX_PER_M, 'smear_px': MAX_SMEAR_PX, 'lum': MIN_LUM, 'cos': MIN_COS, 'top': MIN_TOP}}
json.dump(res, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
st = np.bincount([w[4] for w in out_w], minlength=4)
print('väggar mot gatan: grå', st[0], 'röd', st[1], 'orange', st[2], 'grön', st[3])
cnt = np.zeros(len(REASONS), int)
for w in out_w:
    if w[4] in (1, 2):
        for i in range(len(REASONS)):
            if w[5] >> i & 1: cnt[i] += 1
print('orsaker', dict(zip(REASONS, cnt.tolist())))
pst = np.bincount([p[4] for p in pres], minlength=4)
print('bilder: inget att se', pst[0], 'dålig', pst[1], 'delvis', pst[2], 'bra', pst[3])
print('storlek', os.path.getsize(OUT) // 1024, 'kB')
