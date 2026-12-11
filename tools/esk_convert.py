# Konverterar ett OpenStreetMap-uttag (GeoJSON från overpass turbo) till spelets Eskilstunakarta.
#   python3 tools/esk_convert.py export.geojson js/cities/eskilstuna_karta.js
# Inga höjddata än: marken är platt. Vattnet (Eskilstunaån, kanalerna, sjöar) ritas från OSM:s vattenytor och älvlinjer.
import json, sys, math, base64, time
import numpy as np
from pyproj import Transformer
from PIL import Image, ImageDraw
from scipy.ndimage import zoom

OSM, OUT = sys.argv[1], sys.argv[2]
XYZ = sys.argv[3:]   # valfritt: Lantmäteriets Markhöjdmodell 50 m (.xyz, kommatecken som decimal)
LON0, LON1, LAT0, LAT1 = 16.440, 16.585, 59.340, 59.400
T = Transformer.from_crs(4326, 3006, always_xy=True)
cs = [T.transform(lo, la) for lo in (LON0, LON1) for la in (LAT0, LAT1)]
E0 = round(min(c[0] for c in cs)); E1 = round(max(c[0] for c in cs))
N1 = round(min(c[1] for c in cs)); N0 = round(max(c[1] for c in cs))
W, H = float(E1 - E0), float(N0 - N1)
print('origin', E0, N0, 'size', W, H)
def g(lon, lat):
    e, n = T.transform(lon, lat); return (e - E0, N0 - n)

t0 = time.time()
d = json.load(open(OSM))
BL = (LON0 - 0.03, LAT0 - 0.02, LON1 + 0.03, LAT1 + 0.02)
def pts(co, o):
    if isinstance(co[0], (int, float)): o.append(co)
    else:
        for k in co: pts(k, o)
feats = []
for f in d['features']:
    o = []; pts(f['geometry']['coordinates'], o)
    lo = [p[0] for p in o]; la = [p[1] for p in o]
    if max(lo) < BL[0] or min(lo) > BL[2] or max(la) < BL[1] or min(la) > BL[3]: continue
    feats.append(f)
del d
print('features', len(feats), round(time.time() - t0, 1))

def rings(gm):
    if gm['type'] == 'Polygon': return [gm['coordinates'][0]]
    if gm['type'] == 'MultiPolygon': return [p[0] for p in gm['coordinates']]
    return []
def dp(P, tol):
    if len(P) < 3: return P
    a, b = np.array(P[0]), np.array(P[-1]); ab = b - a; L = math.hypot(*ab)
    best, bi = 0, 0
    for i in range(1, len(P) - 1):
        q = np.array(P[i])
        dd = abs(ab[0] * (q[1] - a[1]) - ab[1] * (q[0] - a[0])) / L if L > 1e-9 else math.hypot(*(q - a))
        if dd > best: best, bi = dd, i
    if best < tol: return [P[0], P[-1]]
    return dp(P[:bi + 1], tol)[:-1] + dp(P[bi:], tol)
def dpring(P, tol):
    if len(P) > 1 and P[0] == P[-1]: P = P[:-1]
    if len(P) < 4: return P
    h = len(P) // 2
    return dp(list(P[:h + 1]), tol)[:-1] + dp(list(P[h:]) + [P[0]], tol)[:-1]
def area(P): return abs(sum(P[i][0] * P[i - 1][1] - P[i - 1][0] * P[i][1] for i in range(len(P)))) / 2

# ---------------- vägar ----------------
WIDTH = {'motorway': 15, 'trunk': 15, 'primary': 14, 'secondary': 12, 'tertiary': 10, 'unclassified': 8,
         'residential': 7.5, 'living_street': 6, 'motorway_link': 7, 'trunk_link': 7, 'primary_link': 7,
         'secondary_link': 7, 'tertiary_link': 7}
ways = []
for f in feats:
    p = f['properties']; gm = f['geometry']
    if gm['type'] != 'LineString' or 'highway' not in p: continue
    hw = p['highway']
    if hw not in WIDTH: continue
    tunnel = p.get('tunnel') in ('yes', 'building_passage', 'covered') or p.get('covered') == 'yes'
    if tunnel or p.get('area') == 'yes' or p.get('access') in ('no', 'private'): continue
    ways.append({'name': p.get('name') or '', 'cls': hw, 'pts': [g(*q) for q in gm['coordinates']]})
def key(pt): return (round(pt[0], 2), round(pt[1], 2))
changed = True
while changed:
    changed = False
    ends = {}
    for i, w in enumerate(ways):
        if w is None or not w['name']: continue
        for e in (0, -1): ends.setdefault((w['name'], key(w['pts'][e])), []).append(i)
    for i, a in enumerate(ways):
        if a is None or not a['name']: continue
        for e in (0, -1):
            cand = [j for j in ends.get((a['name'], key(a['pts'][e])), []) if j != i and ways[j] is not None]
            if not cand: continue
            j = cand[0]; b = ways[j]; A, B = a['pts'], b['pts']
            if key(A[-1]) == key(B[0]): a['pts'] = A + B[1:]
            elif key(A[-1]) == key(B[-1]): a['pts'] = A + B[::-1][1:]
            elif key(A[0]) == key(B[-1]): a['pts'] = B + A[1:]
            elif key(A[0]) == key(B[0]): a['pts'] = B[::-1] + A[1:]
            else: continue
            if WIDTH[b['cls']] > WIDTH[a['cls']]: a['cls'] = b['cls']
            ways[j] = None; changed = True
            break
ways = [w for w in ways if w]

def clip_line(P, x0, y0, x1, y1):
    out, cur = [], []
    for k in range(1, len(P)):
        a, b = P[k - 1], P[k]; dx, dy = b[0] - a[0], b[1] - a[1]
        t0_, t1_ = 0.0, 1.0; ok = True
        for pp, q in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dy, a[1] - y0), (dy, y1 - a[1])):
            if pp == 0:
                if q < 0: ok = False; break
            else:
                r = q / pp
                if pp < 0: t0_ = max(t0_, r)
                else: t1_ = min(t1_, r)
        if not ok or t0_ > t1_:
            if cur: out.append(cur); cur = []
            continue
        pa = (a[0] + dx * t0_, a[1] + dy * t0_); pb = (a[0] + dx * t1_, a[1] + dy * t1_)
        if not cur: cur = [pa]
        cur.append(pb)
        if t1_ < 1: out.append(cur); cur = []
    if cur: out.append(cur)
    return out
roads = []
for w in ways:
    for piece in clip_line(w['pts'], 0, 0, W, H):
        piece = dp(piece, 1.0)
        L = sum(math.hypot(piece[k][0] - piece[k - 1][0], piece[k][1] - piece[k - 1][1]) for k in range(1, len(piece)))
        if L < 20 or (L < 45 and not w['name']): continue
        roads.append({'name': w['name'] or 'Gata', 'w': WIDTH[w['cls']], 'pts': [[round(x, 1), round(y, 1)] for x, y in piece]})
roads.sort(key=lambda r: -r['w'])
print('roads', len(roads), round(time.time() - t0, 1))

# ---------------- vattenmask (4 m) ----------------
MC, PAD = 4.0, 400.0
mx0, my0 = -PAD, -PAD
MW, MH = int((W + 2 * PAD) / MC), int((H + 2 * PAD) / MC)
def px(P): return [((x - mx0) / MC, (y - my0) / MC) for x, y in P]
img_w = Image.new('L', (MW, MH), 0); dw = ImageDraw.Draw(img_w)
RIVER_W = {'river': 46, 'canal': 18}
blds = []
for f in feats:
    p = f['properties']; gm = f['geometry']
    if (p.get('natural') == 'water' or p.get('waterway') in ('dock', 'riverbank', 'canal')) and gm['type'] in ('Polygon', 'MultiPolygon'):
        polys = [gm['coordinates']] if gm['type'] == 'Polygon' else gm['coordinates']
        for poly in polys:
            for ri, r in enumerate(poly):
                P = px([g(*q) for q in r])
                if len(P) > 2: dw.polygon(P, fill=0 if ri else 255)
    elif gm['type'] == 'LineString' and p.get('waterway') in RIVER_W:
        dw.line(px([g(*q) for q in gm['coordinates']]), fill=255, width=max(2, int(RIVER_W[p['waterway']] / MC)))
    if 'building' in p and p['building'] not in ('roof',) and p.get('layer', '0') not in ('-1', '-2') and p.get('location') != 'underground':
        for r in rings(gm):
            xy = [g(*q) for q in r]
            if len(xy) > 2: blds.append((xy, p))
water = np.array(img_w) > 0
print('water share', water[int(PAD / MC):int((PAD + H) / MC), int(PAD / MC):int((PAD + W) / MC)].mean())
runs = []
for j in range(MH):
    row = water[j]; ch = np.flatnonzero(np.diff(row.astype(np.int8))) + 1
    edges = np.r_[0, ch, MW]; lens = np.diff(edges).tolist()
    if row[0]: lens = [0] + lens
    runs.append(len(lens)); runs.extend(lens)
mask = {'x0': mx0, 'y0': my0, 'cell': MC, 'w': MW, 'h': MH, 'b64': base64.b64encode(np.array(runs, dtype='<u2').tobytes()).decode()}

# ---------------- hus ----------------
def bh(p, ar):
    for k in ('height', 'building:height'):
        if k in p:
            try: return max(3.0, min(160.0, float(str(p[k]).split()[0].replace(',', '.'))))
            except: pass
    if 'building:levels' in p:
        try: return max(3.0, float(str(p['building:levels']).replace(',', '.')) * 3.2 + 1.2)
        except: pass
    b = p['building']
    if b in ('shed', 'garage', 'garages', 'allotment_house', 'hut', 'kiosk', 'carport', 'service', 'toilets'): return 3.2
    if b in ('house', 'detached', 'semidetached_house'): return 7.5
    if b in ('church', 'cathedral'): return 20
    if b in ('apartments', 'residential', 'office', 'commercial', 'hotel', 'university', 'school'): return 16
    return 14 if ar > 400 else 7
KIND = {'office': 1, 'commercial': 1, 'retail': 1, 'hotel': 1, 'university': 1, 'hospital': 1, 'industrial': 3, 'warehouse': 3,
        'house': 2, 'detached': 2, 'allotment_house': 2, 'shed': 2, 'church': 4, 'cathedral': 4, 'chapel': 4, 'palace': 4, 'castle': 4}
foot = []
for xy, p in blds:
    cx = sum(q[0] for q in xy) / len(xy); cy = sum(q[1] for q in xy) / len(xy)
    if not (0 < cx < W and 0 < cy < H): continue
    P = dpring(xy, 0.7)
    if len(P) < 3: continue
    ar = area(P)
    if ar < 18: continue
    foot.append([round(bh(p, ar), 1), KIND.get(p['building'], 0)] + [v for q in P for v in (round(q[0], 1), round(q[1], 1))])
print('buildings', len(foot))

# ---------------- parker ----------------
PK = {('landuse', 'grass'): 'p', ('landuse', 'meadow'): 'f', ('landuse', 'forest'): 'w', ('natural', 'wood'): 'w',
      ('landuse', 'cemetery'): 'p', ('landuse', 'allotments'): 'p', ('landuse', 'recreation_ground'): 'p',
      ('landuse', 'village_green'): 'p', ('leisure', 'park'): 'p', ('leisure', 'garden'): 'p', ('natural', 'scrub'): 'w',
      ('natural', 'grassland'): 'f', ('leisure', 'pitch'): 'f', ('landuse', 'farmland'): 'f'}
def clip_poly(P, x0, y0, x1, y1):
    for ax, val, keep in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        if not P: break
        out = []
        for i in range(len(P)):
            cur, prev = P[i], P[i - 1]
            ci = (cur[ax] - val) * keep >= 0; pi = (prev[ax] - val) * keep >= 0
            if ci != pi:
                t = (val - prev[ax]) / (cur[ax] - prev[ax]); out.append((prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t))
            if ci: out.append(cur)
        P = out
    return P
parks = []
for f in feats:
    p = f['properties']; gm = f['geometry']
    kind = None
    for k in ('landuse', 'leisure', 'natural'):
        if (k, p.get(k)) in PK: kind = PK[(k, p.get(k))]
    if not kind: continue
    for r in rings(gm):
        P = clip_poly([g(*q) for q in r], 0, 0, W, H)
        if len(P) < 3 or area(P) < 300: continue
        P = dpring(P, 1.5)
        if len(P) >= 3: parks.append([kind] + [v for q in P for v in (round(q[0]), round(q[1]))])
print('parks', len(parks))

# ---------------- hjälp: närmaste väg ----------------
def snap(x, y):
    best = (1e18, x, y, 0.0)
    for r in roads:
        P = r['pts']
        for k in range(1, len(P)):
            ax, ay = P[k - 1]; bx, by = P[k]; dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy or 1e-9
            t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / l2)); qx, qy = ax + dx * t, ay + dy * t
            dd = (qx - x) ** 2 + (qy - y) ** 2
            if dd < best[0]: best = (dd, qx, qy, math.atan2(dy, dx))
    return best

# ---------------- platser ----------------
PL = {   # namn: (lon, lat)
    'Eskilstuna C': (16.50569, 59.36922), 'Fristadstorget': (16.5138, 59.3708), 'Kungsgatan': (16.5125, 59.3716),
    'Rademachersmedjorna': (16.5076, 59.3736), 'Munktellmuseet': (16.5108, 59.3779), 'Munktellarenan': (16.50829, 59.37758),
    'Klosters kyrka': (16.5184, 59.37494), 'Fors kyrka': (16.51612, 59.36731), 'Tunavallen': (16.49485, 59.37065),
    'Parken Zoo': (16.4815, 59.3712), 'Tuna Park': (16.4704, 59.37168), 'ReTuna Återbruksgalleria': (16.45123, 59.38869),
    "Pitcher's": (16.51228, 59.372), 'Triangeln, Tunafors': (16.5178, 59.35941), 'Nyforstorget': (16.50018, 59.37037),
    'Årby': (16.51944, 59.38464), 'Vilsta': (16.50921, 59.35084), 'Mälarsjukhuset': (16.53377, 59.36447),
    'Busstationen': (16.51167, 59.36714), 'Lagersberg': (16.4672, 59.3944), 'Gallerian': (16.5168, 59.37046),
    'Klosters, Smörparken': (16.51872, 59.3699),
}
poi = {}
for k, (lo, la) in PL.items():
    x, y = g(lo, la); poi[k] = [round(x, 1), round(y, 1)]
snapped = {}
for k, (x, y) in poi.items():
    _, qx, qy, ang = snap(x, y); snapped[k] = [round(qx), round(qy), round(ang, 3)]
CH = {   # riktiga laddstationer (OSM), namn: (lon, lat, kr per procent)
    'Laddplats Tuna Park': (16.47016, 59.37147, 3.5), 'Laddplats Munktellstorget': (16.51313, 59.37711, 4.5),
    'Laddplats ReTuna': (16.45275, 59.38795, 3.0), 'Laddplats Årby': (16.51944, 59.38464, 4.0),
    'Laddplats Nyforstorget': (16.50018, 59.37037, 3.5), 'Laddplats Vilsta': (16.50921, 59.35084, 1.5),
    'Laddplats Busstationen': (16.51167, 59.36714, 4.0), 'Laddplats Mälarsjukhuset': (16.53377, 59.36447, 4.0)}
chargers = []
for k, (lo, la, pr) in CH.items():
    x, y = g(lo, la); _, qx, qy, _a = snap(x, y); chargers.append({'name': k, 'x': round(qx), 'y': round(qy), 'price': pr})
# landmärken: byggnadsytans mått där det finns en namngiven byggnad
def poly_of(name, tag=None):
    for xy, p in blds:
        if p.get('name') == name or (tag and p.get(tag[0]) == tag[1] and name == '*'): return xy
    return None
LMN = {'kloster': 'Klosters kyrka', 'fors': 'Fors kyrka', 'station': 'Eskilstuna Central', 'tunavallen': 'Tunavallen', 'tunapark': 'Tuna Park', 'arena': 'Munktellarenan', 'retuna': 'ReTuna Återbruksgalleria'}
lm = {}
for lid, nm in LMN.items():
    xy = None
    for p in blds:
        if p[1].get('name') == nm and (p[1].get('building') not in (None,)): xy = p[0]; 
        if xy and lid != 'tunapark': break
    if xy:
        xs = [q[0] for q in xy]; ys = [q[1] for q in xy]
        lm[lid] = [round((min(xs) + max(xs)) / 2), round((min(ys) + max(ys)) / 2), round(max(xs) - min(xs)), round(max(ys) - min(ys))]
print('landmark boxes', lm)
# stadsdelar (rektanglar från lon/lat)
DIST = {'centrum': (16.500, 59.364, 16.527, 59.374), 'munktell': (16.498, 59.374, 16.520, 59.382), 'kloster': (16.516, 59.372, 16.548, 59.386),
        'tunafors': (16.498, 59.348, 16.535, 59.364), 'nyfors': (16.486, 59.364, 16.502, 59.374), 'zoo': (16.440, 59.362, 16.490, 59.378),
        'lagersberg': (16.440, 59.383, 16.500, 59.400), 'arby': (16.500, 59.383, 16.585, 59.400), 'vaster': (16.440, 59.340, 16.500, 59.362)}
dist = {}
for k, (a, b, c, e) in DIST.items():
    x0, y1 = g(a, b); x1, y0 = g(c, e); dist[k] = [round(x0), round(y0), round(x1), round(y1)]
terrain = None
if XYZ:
    import io
    from scipy.interpolate import RegularGridInterpolator
    from scipy.ndimage import gaussian_filter
    rows = []
    for fn in XYZ:
        a = np.loadtxt(io.StringIO(open(fn).read().replace(',', '.')))
        m = (a[:, 0] > E0 - 2000) & (a[:, 0] < E1 + 2000) & (a[:, 1] > N1 - 2000) & (a[:, 1] < N0 + 2000)
        rows.append(a[m])
    a = np.vstack(rows)
    CELL, PADT = 16.0, 1200.0
    gx = np.arange(-PADT, W + PADT + 0.1, CELL); gy = np.arange(-PADT, H + PADT + 0.1, CELL)
    # rutnätet är lagrat i x = öst, y = söder
    from scipy.interpolate import griddata
    px_, py_ = a[:, 0] - E0, N0 - a[:, 1]
    GX, GY = np.meshgrid(gx, gy)
    Z = griddata((px_, py_), a[:, 2], (GX, GY), method='linear')
    Zn = griddata((px_, py_), a[:, 2], (GX, GY), method='nearest')
    Z = np.where(np.isnan(Z), Zn, Z)
    # vattenytans nivå: median där masken säger vatten
    zi = RegularGridInterpolator((gy, gx), Z, bounds_error=False, fill_value=None)
    wy, wx = np.nonzero(water[::2, ::2])
    sel = (wy * 2 * MC + my0 > 0) & (wy * 2 * MC + my0 < H) & (wx * 2 * MC + mx0 > 0) & (wx * 2 * MC + mx0 < W)
    wz = zi(np.c_[wy[sel] * 2 * MC + my0, wx[sel] * 2 * MC + mx0])
    ref = float(np.percentile(wz, 40))
    print('vattennivå', ref, 'Z min/max', Z.min(), Z.max())
    w16 = zoom(water.astype(float), (len(gy) / MH, len(gx) / MW), order=1) > 0.5
    w16 = w16[:len(gy), :len(gx)]
    Dm = gaussian_filter(np.maximum(Z - ref, 0.0), 1.0)
    Dm[w16] = 0.0
    cm = np.clip(np.round(Dm * 100), 0, 32000).astype('<i2')
    terrain = {'x0': -PADT, 'y0': -PADT, 'cell': CELL, 'nx': int(len(gx)), 'ny': int(len(gy)), 'ref': ref,
               'b64': base64.b64encode(cm.tobytes()).decode()}
    print('D max', Dm.max())
out = {'W': W, 'H': H, 'origin': [E0, N0], 'roads': roads, 'mask': mask, 'foot': foot, 'parks': parks,
       'poi': poi, 'snap': snapped, 'chargers': chargers, 'lm': lm, 'dist': dist, 'terrain': terrain}
with open(OUT, 'w') as fh:
    fh.write('// Genererad av tools/esk_convert.py från OpenStreetMap (© OpenStreetMaps bidragsgivare, ODbL)\n')
    fh.write('// Redigera inte för hand – kör skriptet igen.\n')
    fh.write('MT.ESK_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('done', round(time.time() - t0, 1))
