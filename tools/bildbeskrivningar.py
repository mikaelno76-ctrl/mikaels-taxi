# För in bildbeskrivningarna (JSON från bildanalysprompten) i spelets Stockholm.
#   python3 tools/bildbeskrivningar.py js/cities/stockholm_karta.js fasader.json beskrivningar_*.json js/cities/stockholm_bilddata.js
# fasader.json (från tools/fasad_kvalitet.py) ger kamerans rättade kurs per bild.
#
# Hus: rutan i bilden blir strålar från kameran. Det hus i kartan vars vägg ligger närmast
# modellens avståndsuppskattning längs strålarna får beskrivningen. Flera bilder av samma hus
# slås ihop: våningar (median av exakta), färg (medel), fönster per våning (median, bara där
# hela fasaden syntes), butiker i bottenvåningen, takfärg och mansard.
# Träd, trafikljus, övergångsställen och vägmärken placeras längs strålen på modellens avstånd,
# flyttas ut ur hus, och lika saker närmare än några meter från varandra slås ihop.
import json, math, sys, re, statistics, collections
import numpy as np
from pyproj import Transformer

KARTA, FAS, OUT = sys.argv[1], sys.argv[2], sys.argv[-1]
INS = sys.argv[3:-1]
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']
T = Transformer.from_crs(4326, 3006, always_xy=True)
def to_local(lon, lat):
    e, n = T.transform(lon, lat); return e - E0, N0 - n

HEAD = {p[0]: p[3] for p in json.load(open(FAS))['photos']}

# väggar
EW = []
for bi, f in enumerate(D['foot']):
    P = [(f[k], f[k + 1]) for k in range(2, len(f), 2)]
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5: EW.append((a[0], a[1], b[0], b[1], bi))
E = np.array(EW)
EB = E[:, 4].astype(int)
EL = np.hypot(E[:, 2] - E[:, 0], E[:, 3] - E[:, 1])

def hits(x, y, ang, rmax=260):
    """alla väggträffar längs en stråle: lista (avstånd, hus, vägg)"""
    dx, dy = math.sin(ang), -math.cos(ang)
    near = np.flatnonzero((np.abs((E[:, 0] + E[:, 2]) / 2 - x) < rmax) & (np.abs((E[:, 1] + E[:, 3]) / 2 - y) < rmax))
    if not len(near): return []
    x1, y1, x2, y2 = E[near, 0], E[near, 1], E[near, 2], E[near, 3]
    ex, ey = x2 - x1, y2 - y1
    den = dx * ey - dy * ex
    with np.errstate(divide='ignore', invalid='ignore'):
        t = ((x1 - x) * ey - (y1 - y) * ex) / den
        u = ((x1 - x) * dy - (y1 - y) * dx) / den
    ok = (np.abs(den) > 1e-9) & (t > 1.5) & (t < rmax) & (u >= 0) & (u <= 1)
    out = sorted(zip(t[ok], EB[near[ok]], near[ok]))
    return out

# inuti-hus-test via rutnät
from PIL import Image, ImageDraw
BR = 2.0
bimg = Image.new('L', (int(D['W'] / BR) + 1, int(D['H'] / BR) + 1), 0); bd = ImageDraw.Draw(bimg)
for f in D['foot']: bd.polygon([(f[k] / BR, f[k + 1] / BR) for k in range(2, len(f), 2)], fill=1)
BIMG = np.asarray(bimg)
def inside(x, y):
    i, j = int(x / BR), int(y / BR)
    return 0 <= j < BIMG.shape[0] and 0 <= i < BIMG.shape[1] and BIMG[j, i] > 0

# gator, för att lägga trafikljus och övergångsställen rätt
RS = []
for r in D['roads']:
    pts = r['p'] if isinstance(r, dict) and 'p' in r else r.get('pts') if isinstance(r, dict) else None
    if pts is None: continue
    w = r.get('w', 8)
    flat = pts if isinstance(pts[0], (int, float)) else [c for p in pts for c in p]
    for k in range(0, len(flat) - 2, 2): RS.append((flat[k], flat[k + 1], flat[k + 2], flat[k + 3], w))
RS = np.array(RS) if RS else np.zeros((0, 5))
def nearest_road(x, y):
    if not len(RS): return None
    dx, dy = RS[:, 2] - RS[:, 0], RS[:, 3] - RS[:, 1]
    L2 = np.maximum(dx * dx + dy * dy, 1e-6)
    u = np.clip(((x - RS[:, 0]) * dx + (y - RS[:, 1]) * dy) / L2, 0, 1)
    px, py = RS[:, 0] + u * dx, RS[:, 1] + u * dy
    d = np.hypot(x - px, y - py); i = int(np.argmin(d))
    L = math.sqrt(L2[i])
    return {'d': float(d[i]), 'x': float(px[i]), 'y': float(py[i]), 'tx': dx[i] / L, 'ty': dy[i] / L, 'w': float(RS[i, 4])}

def hexrgb(h):
    m = re.match(r'#?([0-9a-fA-F]{6})', h or '')
    if not m: return None
    v = int(m.group(1), 16); return ((v >> 16) & 255, (v >> 8) & 255, v & 255)

def num(v):
    if isinstance(v, (int, float)): return v
    if isinstance(v, str):
        m = re.match(r'\s*(\d+)', v); return int(m.group(1)) if m else None
    return None

houses = collections.defaultdict(list)
objs = {'tree': [], 'signal': [], 'cross': [], 'sign': []}
nimg = nh = nm = 0
for fn in INS:
    for b in json.load(open(fn))['bilder']:
        nimg += 1
        ex = b.get('exif') or {}
        if not ex.get('lat'): continue
        cx, cy = to_local(ex['lon'], ex['lat'])
        head = math.radians(HEAD.get(b['bild'], ex.get('riktning_grader', 0)))
        W = b.get('bredd') or 1440
        f = (W / 2) / math.tan(math.radians((ex.get('synfalt_staende_grader') or 58.0) / 2))   # äldre bilder (huvudkameran) saknar synfältet
        col_ang = lambda u: head + math.atan((u - W / 2) / f)
        def place(o):
            bb = o.get('bbox'); d = num(o.get('avstand_m'))
            if not bb or len(bb) != 4 or not d: return None
            a = col_ang((bb[0] + bb[2]) / 2)
            x, y = cx + math.sin(a) * d, cy - math.cos(a) * d
            k = 0
            while inside(x, y) and k < 40:       # står i ett hus: dra tillbaka mot kameran
                x -= math.sin(a) * 1.0; y += math.cos(a) * 1.0; k += 1
            return x, y, a
        # ---- hus ----
        for h in b.get('hus', []):
            nh += 1
            bb = h.get('bbox'); d = num(h.get('avstand_m'))
            if not bb or len(bb) != 4 or not d: continue
            votes = collections.Counter(); wall_at = {}
            for t in np.linspace(0.2, 0.8, 7):
                a = col_ang(bb[0] + (bb[2] - bb[0]) * t)
                seen = []
                for dist, bi, wi in hits(cx, cy, a):
                    if bi in [s_[1] for s_ in seen]: continue
                    seen.append((dist, bi, wi))
                    if len(seen) >= 3: break
                best = None
                for dist, bi, wi in seen:
                    err = abs(math.log(max(dist, 1) / max(d, 1)))
                    if err < 1.0 and (best is None or err < best[0]): best = (err, bi, wi, dist)
                if best:
                    votes[best[1]] += 1; wall_at[best[1]] = best[2]
            if not votes: continue
            bi, n = votes.most_common(1)[0]
            if n < 3: continue
            nm += 1
            houses[bi].append((h, wall_at[bi], b['bild']))
        # ---- träd ----
        for t in b.get('träd', []):
            p = place(t)
            if not p: continue
            kind = 1 if 'barr' in (t.get('typ') or '') else 0
            hm = num(t.get('höjd_m')) or 9
            n = num(t.get('antal')) or 1
            if (t.get('rad_eller_allé') or n > 1) and t.get('bbox'):
                # en rad: sprid ut träden över rutans bredd på samma avstånd
                bb = t['bbox']; d = num(t.get('avstand_m'))
                cnt = max(1, min(int(n) if n > 1 else 3, 8))
                for k in range(cnt):
                    a = col_ang(bb[0] + (bb[2] - bb[0]) * (k + 0.5) / cnt)
                    x, y = cx + math.sin(a) * d, cy - math.cos(a) * d
                    if not inside(x, y): objs['tree'].append((x, y, kind, hm))
            else:
                objs['tree'].append((p[0], p[1], kind, hm))
        # ---- trafikljus ----
        for t in b.get('trafikljus', []):
            p = place(t)
            if p: objs['signal'].append((p[0], p[1], 1 if 'gå' in (t.get('för') or '') else 0))
        # ---- övergångsställen ----
        for t in b.get('övergångsställen', []):
            p = place(t)
            if p and t.get('markering') in ('zebra', 'streckad'): objs['cross'].append((p[0], p[1]))
        # ---- vägmärken ----
        for t in b.get('vägskyltar', []):
            p = place(t)
            if not p: continue
            txt = ((t.get('betydelse') or '') + ' ' + (t.get('vägmärkeskod') or '')).lower()
            if 'hastighet' in txt or re.search(r'c31', txt): k = 1
            elif 'väjning' in txt: k = 2
            elif 'övergångsställe' in txt: k = 3
            elif 'parkering' in txt and 'förbud' not in txt: k = 4
            elif 'förbud' in txt or 'stopp' in txt: k = 5
            elif 'påbjuden' in txt or 'cirkulation' in txt or 'blå rund' in txt: k = 6
            else: k = 0
            objs['sign'].append((p[0], p[1], k, t.get('text') if k == 1 else None))

def merge(pts, r, key=lambda p: p[:2]):
    """slå ihop saker närmare än r meter (samma sak sedd i flera bilder)"""
    out = []
    for p in pts:
        for q in out:
            if math.hypot(q[0][0] - p[0], q[0][1] - p[1]) < r and q[0][2:3] == p[2:3]:
                q.append(p); break
        else: out.append([p])
    res = []
    for g in out:
        x = sum(p[0] for p in g) / len(g); y = sum(p[1] for p in g) / len(g)
        res.append((x, y) + tuple(g[0][2:]) + (len(g),))
    return res


fac = {}
for bi, lst in houses.items():
    hs = [h for h, _, _ in lst]
    exact = [h['våningar'] for h in hs if isinstance(h.get('våningar'), int) and 1 <= h['våningar'] <= 20]
    least = [num(h.get('våningar_minst')) for h in hs if num(h.get('våningar_minst'))]
    floors = int(statistics.median(exact)) if exact else None
    cols = [hexrgb(h.get('fasadfärg')) for h in hs if hexrgb(h.get('fasadfärg'))]
    c = None
    if cols:
        c = '#%02x%02x%02x' % tuple(int(sum(v[i] for v in cols) / len(cols)) for i in range(3))
    spacing = []
    for h, wi, _ in lst:
        n = h.get('fönster_per_våning')
        vis = (h.get('fasad_synlig') or '')
        if isinstance(n, int) and n >= 2 and vis.startswith('hela'):
            spacing.append(EL[wi] / n)
    prop = collections.Counter(h.get('fönster_proportion') for h in hs if h.get('fönster_proportion')).most_common(1)
    prop = prop[0][0] if prop else None
    shop = any('butik' in (h.get('bottenvåning') or '') for h in hs)
    mans = any(h.get('vind_med_kupor') is True or (h.get('takform') or '') in ('brutet', 'mansard') for h in hs)
    roofc = None
    for h in hs:
        m = re.search(r'#[0-9a-fA-F]{6}', h.get('takmaterial_färg') or '')
        if m: roofc = m.group(0); break
        t = (h.get('takmaterial_färg') or '').lower()
        if 'koppar' in t or 'ärg' in t: roofc = '#6f9e8a'; break
        if 'rött' in t or 'tegel' in t: roofc = '#9c4a34'; break
        if 'svart' in t or 'mörk' in t: roofc = '#33363b'; break
    e = {}
    if c: e['c'] = c
    if floors: e['f'] = floors
    elif least: e['fm'] = max(least)
    if spacing:
        sp = max(1.6, min(statistics.median(spacing), 6.0))
        fh = 3.2                                                  # samma våningshöjd som höjden räknas med
        ww, wh = {'högt smalt': (1.0, 1.8), 'kvadratiskt': (1.3, 1.4), 'brett': (2.0, 1.3)}.get(prop, (1.2, 1.6))
        # skuggningen vill ha fönstrets bredd och höjd som andel av rutan (fönsteravstånd × våningshöjd)
        e['w'] = [fh, round(sp, 2), round(min(0.8, ww / sp), 2), round(min(0.7, wh / fh), 2)]
    if shop: e['s'] = 1
    if mans: e['m'] = 1
    if roofc: e['r'] = roofc
    e['n'] = len(lst)
    fac[bi] = e

tree = merge(objs['tree'], 4.0)
sig = merge(objs['signal'], 6.0)
cross = merge(objs['cross'], 8.0)
sign = merge(objs['sign'], 4.0)
# övergångsställen och trafikljus läggs på gatan
cr = []
for x, y, n in cross:
    r = nearest_road(x, y)
    if r and r['d'] < 25: cr.append([round(r['x'], 1), round(r['y'], 1), round(math.atan2(r['tx'], r['ty']), 3), round(r['w'], 1)])
sg = []
for x, y, ped, n in sig:
    r = nearest_road(x, y)
    if r and r['d'] < 30:
        nx, ny = x - r['x'], y - r['y']; L = math.hypot(nx, ny) or 1
        off = r['w'] / 2 + 0.6
        sg.append([round(r['x'] + nx / L * off, 1), round(r['y'] + ny / L * off, 1), round(math.atan2(-nx / L, -ny / L), 3), ped])
out = {
    'fac': {str(k): v for k, v in fac.items()},
    'trees': [[round(x, 1), round(y, 1), k, round(h, 1)] for x, y, k, h, n in tree],
    'signals': sg, 'cross': cr,
    'signs': [[round(x, 1), round(y, 1), k, t] for x, y, k, t, n in sign],
}
open(OUT, 'w').write('// Ur gatubilderna, beskrivna av Claude Sonnet och placerade med tools/bildbeskrivningar.py\nMT.STHLM_PHOTO = '
                     + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('bilder', nimg, 'hus i bild', nh, 'kopplade', nm, 'olika hus', len(fac))
print('med våningar', sum(1 for v in fac.values() if 'f' in v), 'med fönster', sum(1 for v in fac.values() if 'w' in v))
print('träd', len(out['trees']), 'trafikljus', len(sg), 'övergångsställen', len(cr), 'vägmärken', len(out['signs']))
