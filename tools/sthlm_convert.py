# Konverterar ett OpenStreetMap-uttag (GeoJSON från overpass turbo) och Lantmäteriets
# höjddata (Markhöjdmodell 50 m, xyz) till spelets Stockholmskarta.
#   python3 tools/sthlm_convert.py export.geojson 65_6.xyz js/cities/stockholm_karta.js
# Vatten = OSM:s vattenytor + låg mark (< 1,2 m ö.h.) där det inte står hus eller går gator.
import json, sys, io, math, base64, time
import numpy as np
from pyproj import Transformer
from scipy.interpolate import griddata, RegularGridInterpolator
from scipy.ndimage import gaussian_filter, label, binary_dilation, zoom
from PIL import Image, ImageDraw

OSM, XYZ, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
LON0, LON1, LAT0, LAT1 = 18.015, 18.130, 59.288, 59.352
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
BL = (LON0 - 0.03, LAT0 - 0.015, LON1 + 0.03, LAT1 + 0.015)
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
ways, landlines = [], []
for f in feats:
    p = f['properties']; gm = f['geometry']
    if gm['type'] != 'LineString' or 'highway' not in p: continue
    hw = p['highway']
    xy = [g(*q) for q in gm['coordinates']]
    tunnel = p.get('tunnel') in ('yes', 'building_passage', 'covered') or p.get('covered') == 'yes'
    bridge = p.get('bridge') not in (None, 'no')
    if not tunnel and not bridge: landlines.append((xy, 6 if hw in WIDTH else 3))
    if hw not in WIDTH or tunnel or p.get('area') == 'yes' or p.get('access') in ('no', 'private'): continue
    ways.append({'name': p.get('name') or '', 'cls': hw, 'pts': xy})
def key(pt): return (round(pt[0], 2), round(pt[1], 2))
# slå ihop stumpar med samma namn (via ändpunkterna)
ends = {}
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
        if t1 < 1: out.append(cur); cur = []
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

# ---------------- höjd (16 m) ----------------
a = np.load(XYZ) if XYZ.endswith('.npy') else np.loadtxt(io.StringIO(open(XYZ).read().replace(',', '.')))
CELL, PAD = 16.0, 1200.0
gx = np.arange(-PAD, W + PAD + 0.1, CELL); gy = np.arange(-PAD, H + PAD + 0.1, CELL)
GX, GY = np.meshgrid(gx, gy)
Z = griddata(a[:, :2], a[:, 2], (GX + E0, N0 - GY), method='cubic')
Z = np.where(np.isnan(Z), 0.5, Z)
print('dem', Z.shape, round(time.time() - t0, 1))

# ---------------- vattenmask (4 m) ----------------
MC = 4.0
mx0, my0 = -PAD, -PAD
MW, MH = int((W + 2 * PAD) / MC), int((H + 2 * PAD) / MC)
def px(P): return [((x - mx0) / MC, (y - my0) / MC) for x, y in P]
zi = RegularGridInterpolator((gy, gx), Z, bounds_error=False, fill_value=0.5)
my, mxx = np.mgrid[0:MH, 0:MW]
Z4 = zi(np.c_[(my.ravel() + 0.5) * MC + my0, (mxx.ravel() + 0.5) * MC + mx0]).reshape(MH, MW)
low = Z4 < 1.25
img_w = Image.new('L', (MW, MH), 0); dw = ImageDraw.Draw(img_w)
img_l = Image.new('L', (MW, MH), 0); dl = ImageDraw.Draw(img_l)
blds = []
for f in feats:
    p = f['properties']; gm = f['geometry']
    if (p.get('natural') == 'water' or p.get('waterway') in ('dock', 'riverbank', 'canal')) and gm['type'] in ('Polygon', 'MultiPolygon'):
        polys = [gm['coordinates']] if gm['type'] == 'Polygon' else gm['coordinates']
        for poly in polys:
            for ri, r in enumerate(poly):          # första ringen är vatten, resten är holmar (t.ex. Kungsholmen i Mälaren)
                P = px([g(*q) for q in r])
                if len(P) > 2: dw.polygon(P, fill=0 if ri else 255)
    if 'building' in p and p['building'] not in ('roof',) and p.get('layer', '0') not in ('-1', '-2') and p.get('location') != 'underground':
        for r in rings(gm):
            xy = [g(*q) for q in r]
            if len(xy) > 2:
                dl.polygon(px(xy), fill=255)
                blds.append((xy, p))
for xy, wd in landlines:
    dl.line(px(xy), fill=255, width=max(1, int(wd / MC)))
osmwater = np.array(img_w) > 0
landev = binary_dilation(np.array(img_l) > 0, iterations=2)
water = osmwater | (low & ~landev)
# städa: små vattenpölar bort, små landplättar utan hus bort
lab, n = label(water)
sizes = np.bincount(lab.ravel())
keepw = sizes * MC * MC > 2500; keepw[0] = False
osm_lab = np.unique(lab[osmwater])
keepw[osm_lab] = True
water = keepw[lab]
lab, n = label(~water)
sizes = np.bincount(lab.ravel())
small = (sizes * MC * MC < 900); small[0] = False
water = water | small[lab]
print('water share in map', water[int(PAD / MC):int((PAD + H) / MC), int(PAD / MC):int((PAD + W) / MC)].mean(), round(time.time() - t0, 1))
# RLE per rad: [antal, längd, längd …] med start på land
runs = []
for j in range(MH):
    row = water[j]; ch = np.flatnonzero(np.diff(row.astype(np.int8))) + 1
    edges = np.r_[0, ch, MW]; lens = np.diff(edges).tolist()
    if row[0]: lens = [0] + lens
    runs.append(len(lens)); runs.extend(lens)
mask = {'x0': mx0, 'y0': my0, 'cell': MC, 'w': MW, 'h': MH,
        'b64': base64.b64encode(np.array(runs, dtype='<u2').tobytes()).decode()}

# ---------------- höjdkartan för backarna ----------------
w16 = zoom(water.astype(float), (len(gy) / MH, len(gx) / MW), order=1) > 0.5
w16 = w16[:len(gy), :len(gx)]
D = np.maximum(Z - 2.0, 0.0)
D = gaussian_filter(D, 1.0)
D[w16] = 0.0
D = np.clip(D, 0, None)
cm = np.clip(np.round(D * 100), -32000, 32000).astype('<i2')
terrain = {'x0': -PAD, 'y0': -PAD, 'cell': CELL, 'nx': int(len(gx)), 'ny': int(len(gy)), 'ref': 2.0,
           'b64': base64.b64encode(cm.tobytes()).decode()}
print('D max', D.max())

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
    if b in ('apartments', 'residential', 'office', 'commercial', 'hotel', 'university', 'school'): return 19
    return 16 if ar > 300 else 7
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
      ('natural', 'grassland'): 'f', ('leisure', 'pitch'): 'f'}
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

# ---------------- platser ----------------
POI = {
    'stadshuset': (18.05430, 59.32745), 'slottet': (18.07150, 59.32685), 'storkyrkan': (18.06977, 59.32584),
    'tyskakyrkan': (18.07132, 59.32409), 'riddarholmskyrkan': (18.06510, 59.32468), 'riksdagen': (18.06766, 59.32791),
    'hotorget': (18.06120, 59.33430), 'sergel': (18.06360, 59.33220), 'katarinahissen': (18.07316, 59.31990),
    'globen': (18.08229, 59.29341), 'kaknas': (18.12350, 59.33480), 'gronalund': (18.09500, 59.32380),
    'vasamuseet': (18.09066, 59.32801), 'terminalA': (18.08875, 59.31770), 'terminalB': (18.09597, 59.31618),
    'kastellet': (18.09039, 59.32264), 'chapman': (18.08037, 59.32496),
    'T-Centralen': (18.06094, 59.33189), 'Sergels torg': (18.06460, 59.33391), 'Hötorget': (18.06266, 59.33527),
    'Stureplan': (18.07470, 59.33430), 'Östermalmstorg': (18.08000, 59.33632), 'Karlaplan': (18.09036, 59.33837),
    'Nybroplan': (18.07746, 59.33288), 'Strandvägen': (18.08600, 59.33230), 'Odenplan': (18.05055, 59.34302),
    'Sankt Eriksplan': (18.03938, 59.33957), 'Hagastaden': (18.03660, 59.34799), 'Fridhemsplan': (18.02920, 59.33270),
    'Rådhuset': (18.04414, 59.33062), 'Stadshuset': (18.05454, 59.32795), 'Kungsträdgården': (18.07027, 59.33278),
    'Stortorget': (18.07125, 59.32522), 'Kungliga slottet': (18.07532, 59.32581), 'Moderna museet': (18.08559, 59.32514),
    'Slussen': (18.07328, 59.31909), 'Fotografiska': (18.08550, 59.31770), 'Stadsgårdsterminalen': (18.09587, 59.31678),
    'Medborgarplatsen': (18.07525, 59.31434), 'Mariatorget': (18.06272, 59.31881), 'Hornstull': (18.03400, 59.31497),
    'Skanstull': (18.07592, 59.30756), 'Globen': (18.07828, 59.29445), 'Hammarby sjöstad': (18.10274, 59.30252),
    'Liljeholmen': (18.02520, 59.31029), 'Gröna Lund': (18.09703, 59.32547), 'Vasamuseet': (18.09576, 59.32892),
    'Skansen': (18.10161, 59.32400), 'Kaknästornet': (18.12517, 59.33371), 'Tesla City': (18.06303, 59.33559)
}
poi = {k: [round(v, 1) for v in g(*ll)] for k, ll in POI.items()}

out = {'W': W, 'H': H, 'origin': [E0, N0], 'roads': roads, 'mask': mask, 'terrain': terrain,
       'foot': foot, 'parks': parks, 'poi': poi}
with open(OUT, 'w') as fh:
    fh.write('// Genererad av tools/sthlm_convert.py från OpenStreetMap (© OpenStreetMaps bidragsgivare, ODbL)\n')
    fh.write('// och Lantmäteriets höjddata (Markhöjdmodell 50 m). Redigera inte för hand – kör skriptet igen.\n')
    fh.write('MT.STHLM_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
np.save('/tmp/sth/water.npy', water)
print('done', round(time.time() - t0, 1))
