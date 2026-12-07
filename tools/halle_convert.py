# Konverterar OSM-uttag + Lantmäteriets höjddata (50 m grid, xyz) till spelets Hälleforsnäs-data
import json, sys, io, base64, math
import numpy as np
from pyproj import Transformer
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter, distance_transform_edt
from matplotlib.path import Path

OSM, XYZ, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
E0, N0, W, H = 584200.0, 6559400.0, 2700.0, 2800.0
T = Transformer.from_crs(4326, 3006, always_xy=True)
def g(lon, lat):
    e, n = T.transform(lon, lat); return (e - E0, N0 - n)

d = json.load(open(OSM))
WIDTH = {'secondary': 12, 'tertiary': 10, 'unclassified': 9, 'residential': 8, 'living_street': 7, 'service': 6}

# ---------- vägar ----------
ways = []
for f in d['features']:
    p = f['properties']; gm = f['geometry']
    if gm['type'] != 'LineString' or p.get('highway') not in WIDTH: continue
    if p['highway'] == 'service' and not p.get('name'): continue
    ways.append({'name': p.get('name') or '', 'cls': p['highway'], 'pts': [g(*q) for q in gm['coordinates']]})

def key(pt): return (round(pt[0], 2), round(pt[1], 2))
# slå ihop vägstumpar med samma namn som möts i ändpunkterna
changed = True
while changed:
    changed = False
    for i in range(len(ways)):
        a = ways[i]
        if a is None or not a['name']: continue
        for j in range(len(ways)):
            b = ways[j]
            if i == j or b is None or b['name'] != a['name']: continue
            A, B = a['pts'], b['pts']
            if key(A[-1]) == key(B[0]): a['pts'] = A + B[1:]
            elif key(A[-1]) == key(B[-1]): a['pts'] = A + B[::-1][1:]
            elif key(A[0]) == key(B[-1]): a['pts'] = B + A[1:]
            elif key(A[0]) == key(B[0]): a['pts'] = B[::-1] + A[1:]
            else: continue
            if WIDTH[b['cls']] > WIDTH[a['cls']]: a['cls'] = b['cls']
            ways[j] = None; changed = True
    ways = [w for w in ways if w]

def clip_line(pts, x0, y0, x1, y1):
    out, cur = [], []
    def inside(p): return x0 <= p[0] <= x1 and y0 <= p[1] <= y1
    for k in range(1, len(pts)):
        a, b = pts[k - 1], pts[k]
        dx, dy = b[0] - a[0], b[1] - a[1]
        t0, t1 = 0.0, 1.0; ok = True
        for pp, q in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dy, a[1] - y0), (dy, y1 - a[1])):
            if pp == 0:
                if q < 0: ok = False; break
            else:
                r = q / pp
                if pp < 0: t0 = max(t0, r)
                else: t1 = min(t1, r)
        if not ok or t0 > t1:
            if cur: out.append(cur); cur = []
            continue
        pa = (a[0] + dx * t0, a[1] + dy * t0); pb = (a[0] + dx * t1, a[1] + dy * t1)
        if not cur: cur = [pa]
        cur.append(pb)
        if t1 < 1:
            out.append(cur); cur = []
    if cur: out.append(cur)
    return out

def dpring(pts, tol):
    h = len(pts) // 2
    return dp(list(pts[:h + 1]), tol)[:-1] + dp(list(pts[h:]) + [pts[0]], tol)[:-1]

def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); ab = b - a; L = np.hypot(*ab) or 1
    best, bi = 0, 0
    for i in range(1, len(pts) - 1):
        q = np.array(pts[i]); dd = abs(ab[0] * (q[1] - a[1]) - ab[1] * (q[0] - a[0])) / L
        if dd > best: best, bi = dd, i
    if best < tol: return [pts[0], pts[-1]]
    return dp(pts[:bi + 1], tol)[:-1] + dp(pts[bi:], tol)

roads = []
for w in ways:
    for piece in clip_line(w['pts'], 0, 0, W, H):
        piece = dp(piece, 1.2)
        L = sum(math.hypot(piece[k][0] - piece[k - 1][0], piece[k][1] - piece[k - 1][1]) for k in range(1, len(piece)))
        if L < 25: continue
        roads.append({'name': w['name'] or ('Skogsvägen' if w['cls'] in ('unclassified', 'tertiary', 'secondary') else 'Gata'), 'w': WIDTH[w['cls']], 'cls': w['cls'], 'pts': [[round(x, 1), round(y, 1)] for x, y in piece]})
roads.sort(key=lambda r: -r['w'])

# ---------- vatten, skog, järnväg ----------
def clip_poly(pts, x0, y0, x1, y1):
    def clip(P, inside, inter):
        out = []
        for i in range(len(P)):
            cur, prev = P[i], P[i - 1]
            if inside(cur):
                if not inside(prev): out.append(inter(prev, cur))
                out.append(cur)
            elif inside(prev): out.append(inter(prev, cur))
        return out
    P = pts
    for ax, val, keep in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        if not P: break
        ins = lambda p, ax=ax, val=val, keep=keep: (p[ax] - val) * keep >= 0
        def it(a, b, ax=ax, val=val):
            t = (val - a[ax]) / (b[ax] - a[ax]); return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        P = clip(P, ins, it)
    return P

M = 1400
lakes, forests, rails = [], [], []
for f in d['features']:
    p = f['properties']; gm = f['geometry']
    if gm['type'] == 'Polygon':
        ring = [g(*q) for q in gm['coordinates'][0]]
        if p.get('natural') == 'water':
            c = clip_poly(ring, -M, -M, W + M, H + M)
            if len(c) > 3: lakes.append({'name': p.get('name') or 'Tjärn', 'pts': [[round(x), round(y)] for x, y in dpring(c, 2.0)]})
        elif p.get('landuse') == 'forest' or p.get('natural') == 'wood':
            c = clip_poly(ring, 0, 0, W, H)
            if len(c) > 3: forests.append([[round(x), round(y)] for x, y in dpring(c, 3.0)])
    elif gm['type'] == 'LineString' and p.get('railway') == 'rail':
        for piece in clip_line([g(*q) for q in gm['coordinates']], -600, -600, W + 600, H + 600):
            rails.append(piece)
# huvudspåret: kedja ihop spårbitar som möts och ta den längsta kedjan
def plen(r): return sum(math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]) for k in range(1, len(r)))
chains = [list(r) for r in rails]
merged = True
while merged:
    merged = False
    for i in range(len(chains)):
        for j in range(len(chains)):
            if i == j or not chains[i] or not chains[j]: continue
            A, B = chains[i], chains[j]
            near = lambda p, q: math.hypot(p[0] - q[0], p[1] - q[1]) < 4
            if near(A[-1], B[0]): chains[i] = A + B[1:]
            elif near(A[-1], B[-1]): chains[i] = A + B[::-1][1:]
            elif near(A[0], B[-1]): chains[i] = B + A[1:]
            elif near(A[0], B[0]): chains[i] = B[::-1] + A[1:]
            else: continue
            chains[j] = None; merged = True
    chains = [c for c in chains if c]
main = max(chains, key=plen)
main = dp(main, 1.5)
# tät punktning längs spåret så att det följer backarna
def densify(pts, step):
    out = [pts[0]]
    for k in range(1, len(pts)):
        a, b = pts[k - 1], pts[k]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L // step))
        for i in range(1, n + 1): out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out
if main[0][0] > main[-1][0]: main = main[::-1]
rail = [[round(x, 1), round(y, 1)] for x, y in densify(main, 20)]

# ---------- höjd ----------
a = np.loadtxt(io.StringIO(open(XYZ).read().replace(',', '.')))
m = (a[:, 0] > E0 - 2000) & (a[:, 0] < E0 + W + 2000) & (a[:, 1] < N0 + 2000) & (a[:, 1] > N0 - H - 2000)
a = a[m]
CELL, PAD = 16.0, 800.0
gx = np.arange(-PAD, W + PAD + 0.1, CELL); gy = np.arange(-PAD, H + PAD + 0.1, CELL)
GX, GY = np.meshgrid(gx, gy)
Z = griddata(a[:, :2], a[:, 2], (GX + E0, N0 - GY), method='cubic')
Z = np.where(np.isnan(Z), np.nanmean(Z), Z)
Z = gaussian_filter(Z, 1.2)
# sjöarna platta på sin egen nivå, mjuk strand ut från dem
pts2 = np.c_[GX.ravel(), GY.ravel()]
for lk in lakes:
    inside = Path(lk['pts']).contains_points(pts2).reshape(Z.shape)
    if inside.sum() < 3: lk['level'] = None; continue
    lvl = float(np.percentile(Z[inside], 15))
    lk['level'] = lvl
    dist = distance_transform_edt(~inside) * CELL
    band = np.clip(dist / 48.0, 0, 1); band = band * band * (3 - 2 * band)
    Z = np.where(inside, lvl, np.where(dist < 48, np.maximum(lvl + 0.3 * band, lvl + (Z - lvl) * band), Z))
ref_e, ref_n = 585582 - E0, N0 - 6557993   # Coop vid torget = nollnivå
from scipy.interpolate import RegularGridInterpolator
ref = float(RegularGridInterpolator((gy, gx), Z)((ref_n, ref_e)))
D = Z - ref
print('ref', ref, 'D range', D.min(), D.max(), 'grid', D.shape)
cm = np.clip(np.round(D * 100), -32000, 32000).astype('<i2')
terrain = {'x0': -PAD, 'y0': -PAD, 'cell': CELL, 'nx': int(len(gx)), 'ny': int(len(gy)), 'ref': round(ref, 2),
           'b64': base64.b64encode(cm.tobytes()).decode()}
for lk in lakes:
    if lk.get('level') is not None: lk['level'] = round(lk['level'] - ref, 2)

# ---------- platser ----------
pois = {}
for f in d['features']:
    p = f['properties']; gm = f['geometry']
    nm = p.get('name')
    o = []
    def walk(co):
        if isinstance(co[0], (int, float)): o.append(co)
        else:
            for k in co: walk(k)
    walk(gm['coordinates'])
    xy = [g(*q) for q in o]; cx = sum(q[0] for q in xy) / len(xy); cy = sum(q[1] for q in xy) / len(xy)
    if not (-50 < cx < W + 50 and -50 < cy < H + 50): continue
    tag = p.get('amenity') or p.get('shop') or p.get('highway') or p.get('railway') or p.get('building')
    if nm or tag in ('restaurant', 'level_crossing', 'station'):
        pois.setdefault((nm or tag), []).append([round(cx), round(cy), tag])

out = {'W': W, 'H': H, 'origin': [E0, N0], 'roads': [{k: r[k] for k in ('name', 'w', 'pts')} for r in roads],
       'lakes': lakes, 'forests': forests, 'rail': rail, 'terrain': terrain}
with open(OUT, 'w') as fh:
    fh.write('// Genererad av tools/halle_convert.py från OpenStreetMap (ODbL) och Lantmäteriets\n')
    fh.write('// höjddata (Markhöjdmodell 50 m, CC0). Redigera inte för hand – kör skriptet igen.\n')
    fh.write('MT.HALLE_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump({k: v for k, v in pois.items()}, open('/tmp/out/pois.json', 'w'), ensure_ascii=False, indent=0)
print('roads', len(roads), 'lakes', [(l['name'], l.get('level')) for l in lakes], 'forests', len(forests), 'rail pts', len(rail))
