# Hälleforsnäs saknar husritningar i OpenStreetMap, så husen byggs ur bildbeskrivningarna.
#   python3 tools/halle_bilder.py js/cities/halleforsnas_karta.js beskrivningar_*.json js/cities/halleforsnas_bilddata.js
# Varje hus som syns på en bild blir en rektangel: fasadens mitt ligger på modellens avstånd längs
# strålen genom rutan, huset går bakåt (bort från gatan) så djupt som modellen uppskattar, och
# långsidan läggs längs närmaste gata. Samma hus på flera bilder slås ihop. Träd, trafikljus,
# övergångsställen och vägmärken placeras som i tools/bildbeskrivningar.py.
import json, math, sys, re, statistics, collections
import numpy as np
from pyproj import Transformer

KARTA, OUT = sys.argv[1], sys.argv[-1]
INS = sys.argv[2:-1]
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']
T = Transformer.from_crs(4326, 3006, always_xy=True)
def to_local(lon, lat):
    e, n = T.transform(lon, lat); return e - E0, N0 - n

RS = []
for r in D['roads']:
    pts = r['pts']; w = r.get('w', 8)
    for k in range(len(pts) - 1): RS.append((pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], w))
RS = np.array(RS)
def nearest_road(x, y):
    dx, dy = RS[:, 2] - RS[:, 0], RS[:, 3] - RS[:, 1]
    L2 = np.maximum(dx * dx + dy * dy, 1e-6)
    u = np.clip(((x - RS[:, 0]) * dx + (y - RS[:, 1]) * dy) / L2, 0, 1)
    px, py = RS[:, 0] + u * dx, RS[:, 1] + u * dy
    d = np.hypot(x - px, y - py); i = int(np.argmin(d)); L = math.sqrt(L2[i])
    return {'d': float(d[i]), 'x': float(px[i]), 'y': float(py[i]), 'tx': dx[i] / L, 'ty': dy[i] / L, 'w': float(RS[i, 4])}

def hexrgb(h):
    m = re.match(r'#?([0-9a-fA-F]{6})', h or '')
    if not m: return None
    v = int(m.group(1), 16); return ((v >> 16) & 255, (v >> 8) & 255, v & 255)
def num(v):
    if isinstance(v, (int, float)): return v
    if isinstance(v, str):
        m = re.match(r'\s*(\d+(?:[.,]\d+)?)', v); return float(m.group(1).replace(',', '.')) if m else None
    return None

raw = []          # husobservationer
objs = {'tree': [], 'signal': [], 'cross': [], 'sign': []}
nimg = nh = 0
for fn in INS:
    J = json.load(open(fn))
    for b in (J['bilder'] if isinstance(J, dict) else J):
        nimg += 1
        ex = b.get('exif') or {}
        if not ex.get('lat'): continue
        cx, cy = to_local(ex['lon'], ex['lat'])
        head = math.radians(ex.get('riktning_grader', 0))
        W = b.get('bredd') or 1440
        f = (W / 2) / math.tan(math.radians((ex.get('synfalt_staende_grader') or 58.0) / 2))
        col_ang = lambda u: head + math.atan((u - W / 2) / f)
        def place(o):
            bb = o.get('bbox'); d = num(o.get('avstand_m'))
            if not bb or len(bb) != 4 or not d: return None
            a = col_ang((bb[0] + bb[2]) / 2)
            return cx + math.sin(a) * d, cy - math.cos(a) * d, a
        for h in b.get('hus', []):
            nh += 1
            bb = h.get('bbox'); d = num(h.get('avstand_m'))
            if not bb or len(bb) != 4 or not d or d > 70 or h.get('sakerhet') == 'låg': continue
            a = col_ang((bb[0] + bb[2]) / 2)
            fx, fy = cx + math.sin(a) * d, cy - math.cos(a) * d          # fasadens mitt
            # synlig bredd ur rutan om modellen inte angav den
            wm = num(h.get('bredd_m')) or max(5.0, min(30.0, abs(col_ang(bb[2]) - col_ang(bb[0])) * d))
            dm = num(h.get('djup_m')) or max(5.0, min(10.0, wm * 0.7))
            raw.append((h, fx, fy, min(wm, 40.0), min(dm, 20.0), b['bild']))
        for t in b.get('träd', []):
            p = place(t)
            if not p: continue
            kind = 1 if 'barr' in (t.get('typ') or '') else 0
            hm = num(t.get('höjd_m')) or 9; n = num(t.get('antal')) or 1
            if (t.get('rad_eller_allé') or n > 1) and t.get('bbox'):
                bb = t['bbox']; d = num(t.get('avstand_m')); cnt = max(1, min(int(n) if n > 1 else 3, 8))
                for k in range(cnt):
                    a = col_ang(bb[0] + (bb[2] - bb[0]) * (k + 0.5) / cnt)
                    objs['tree'].append((cx + math.sin(a) * d, cy - math.cos(a) * d, kind, hm))
            else: objs['tree'].append((p[0], p[1], kind, hm))
        for t in b.get('trafikljus', []):
            p = place(t)
            if p: objs['signal'].append((p[0], p[1], 1 if 'gå' in (t.get('för') or '') else 0))
        for t in b.get('övergångsställen', []):
            p = place(t)
            if p and t.get('markering') in ('zebra', 'streckad'): objs['cross'].append((p[0], p[1]))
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

def merge(pts, r):
    out = []
    for p in pts:
        for q in out:
            if math.hypot(q[0][0] - p[0], q[0][1] - p[1]) < r and q[0][2:3] == p[2:3]: q.append(p); break
        else: out.append([p])
    res = []
    for g in out:
        res.append((sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)) + tuple(g[0][2:]) + (len(g),))
    return res

# ---- hus: gruppera observationer av samma hus (fasadmitt nära varandra) ----
groups = []
for o in raw:
    h, fx, fy, wm, dm, img = o
    for g in groups:
        gx = sum(p[1] for p in g) / len(g); gy = sum(p[2] for p in g) / len(g)
        gw = statistics.median(p[3] for p in g)
        if math.hypot(gx - fx, gy - fy) < max(5.0, 0.6 * (gw + wm) / 2): g.append(o); break
    else: groups.append([o])

houses = []
for g in groups:
    hs = [o[0] for o in g]
    fx = sum(o[1] for o in g) / len(g); fy = sum(o[2] for o in g) / len(g)
    wm = statistics.median(o[3] for o in g); dm = statistics.median(o[4] for o in g)
    r = nearest_road(fx, fy)
    if r['d'] < 0.5: continue
    tx, ty = r['tx'], r['ty']
    nx, ny = fx - r['x'], fy - r['y']; L = math.hypot(nx, ny) or 1; nx, ny = nx / L, ny / L
    # fasaden ska ligga utanför gatans kant
    margin = r['w'] / 2 + 2.0
    if r['d'] < margin: fx += nx * (margin - r['d']); fy += ny * (margin - r['d'])
    cx_, cy_ = fx + nx * dm / 2, fy + ny * dm / 2
    pts = [(cx_ + tx * sx * wm / 2 + nx * sy * dm / 2, cy_ + ty * sx * wm / 2 + ny * sy * dm / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    exact = [h['våningar'] for h in hs if isinstance(h.get('våningar'), (int, float)) and 1 <= h['våningar'] <= 12]
    least = [num(h.get('våningar_minst')) for h in hs if num(h.get('våningar_minst'))]
    floors = int(statistics.median(exact)) if exact else (int(max(least)) if least else 2)
    cols = [hexrgb(h.get('fasadfärg')) for h in hs if hexrgb(h.get('fasadfärg'))]
    e = {'h': round(floors * 3.0 + 0.6, 1), 'pts': [[round(x, 1), round(y, 1)] for x, y in pts], 'n': len(g)}
    if cols: e['c'] = '#%02x%02x%02x' % tuple(int(sum(v[i] for v in cols) / len(cols)) for i in range(3))
    sp = []
    for h in hs:
        n = h.get('fönster_per_våning'); vis = (h.get('fasad_synlig') or '')
        if isinstance(n, int) and n >= 2 and vis.startswith('hela'): sp.append(wm / n)
    if sp:
        prop = collections.Counter(h.get('fönster_proportion') for h in hs if h.get('fönster_proportion')).most_common(1)
        ww, wh = {'högt smalt': (0.9, 1.5), 'kvadratiskt': (1.1, 1.2), 'brett': (1.6, 1.2)}.get(prop[0][0] if prop else None, (1.0, 1.4))
        spv = max(1.6, min(statistics.median(sp), 6.0))
        e['w'] = [3.0, round(spv, 2), round(min(0.8, ww / spv), 2), round(min(0.7, wh / 3.0), 2)]
    if any('butik' in (h.get('bottenvåning') or '') for h in hs): e['s'] = 1
    roofc = None
    for h in hs:
        t = (h.get('takmaterial_färg') or '').lower()
        m = re.search(r'#[0-9a-fA-F]{6}', t)
        if m: roofc = m.group(0); break
        if 'tegel' in t or 'rött' in t or 'röd' in t: roofc = '#8e3f2f'; break
        if 'svart' in t or 'mörk' in t or 'betong' in t: roofc = '#33363b'; break
    if roofc: e['r'] = roofc
    # sadeltak på småhus: nock längs gatan om inte bilden visar att gaveln vetter mot gatan
    tk = ' '.join(((h.get('takform') or '') + ' ' + (h.get('tak_riktning') or '')).lower() for h in hs)
    if floors <= 3 and wm <= 22 and 'platt' not in tk:
        e['g'] = 1 if 'tvärs' in tk else 0
        e['k'] = 1 if (len(e['pts']) and int(abs(fx * 7 + fy * 13)) % 3 != 0) else 0    # skorsten på två av tre
    houses.append(e)

tree = merge(objs['tree'], 4.0); sig = merge(objs['signal'], 6.0); cross = merge(objs['cross'], 8.0); sign = merge(objs['sign'], 4.0)
# träd får inte stå i hus eller på vägen
def in_house(x, y):
    for e in houses:
        xs = [p[0] for p in e['pts']]; ys = [p[1] for p in e['pts']]
        if min(xs) - 1 < x < max(xs) + 1 and min(ys) - 1 < y < max(ys) + 1: return True
    return False
tree = [t for t in tree if not in_house(t[0], t[1]) and nearest_road(t[0], t[1])['d'] > nearest_road(t[0], t[1])['w'] / 2 + 0.5]
cr = []
for x, y, n in cross:
    r = nearest_road(x, y)
    if r['d'] < 25: cr.append([round(r['x'], 1), round(r['y'], 1), round(math.atan2(r['tx'], r['ty']), 3), round(r['w'], 1)])
sg = []
for x, y, ped, n in sig:
    r = nearest_road(x, y)
    if r['d'] < 30:
        nx, ny = x - r['x'], y - r['y']; L = math.hypot(nx, ny) or 1; off = r['w'] / 2 + 0.6
        sg.append([round(r['x'] + nx / L * off, 1), round(r['y'] + ny / L * off, 1), round(math.atan2(-nx / L, -ny / L), 3), ped])
out = {'houses': houses,
       'trees': [[round(x, 1), round(y, 1), k, round(h, 1)] for x, y, k, h, n in tree],
       'signals': sg, 'cross': cr, 'signs': [[round(x, 1), round(y, 1), k, t] for x, y, k, t, n in sign]}
open(OUT, 'w').write('// Ur gatubilderna, beskrivna av Claude Sonnet och placerade med tools/halle_bilder.py\nMT.HALLE_PHOTO = '
                     + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('bilder', nimg, 'hus i bild', nh, 'olika hus', len(houses), 'med fönster', sum(1 for h in houses if 'w' in h))
print('träd', len(out['trees']), 'trafikljus', len(sg), 'övergångsställen', len(cr), 'vägmärken', len(out['signs']))
