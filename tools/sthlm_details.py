# Småsaker från OpenStreetMap till Stockholm: riktiga gatlyktor, bänkar och spårvägar (med kontaktledningar).
#   python3 tools/sthlm_details.py export.geojson js/cities/stockholm_karta.js js/cities/stockholm_detaljer.js
import json, sys, math
from pyproj import Transformer
OSM, KARTA, OUT = sys.argv[1:4]
s = open(KARTA).read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
E0, N0 = D['origin']; W, H = D['W'], D['H']
T = Transformer.from_crs(4326, 3006, always_xy=True)
def g(lon, lat):
    e, n = T.transform(lon, lat); return (round(e - E0, 1), round(N0 - n, 1))
if OSM.endswith('.pkl'):
    import pickle; feats = pickle.load(open(OSM, 'rb'))
else:
    feats = json.load(open(OSM))['features']
lamps, benches, trams = [], [], []
inside = lambda p: 0 <= p[0] <= W and 0 <= p[1] <= H
for f in feats:
    p = f['properties']; gm = f['geometry']
    if gm['type'] == 'Point':
        q = g(*gm['coordinates'][:2])
        if not inside(q): continue
        if p.get('highway') == 'street_lamp': lamps += q
        elif p.get('amenity') == 'bench': benches += q
    elif gm['type'] == 'LineString' and p.get('railway') in ('tram', 'light_rail') and p.get('tunnel') not in ('yes',) and p.get('layer', '0') not in ('-1', '-2'):
        pts = [g(*c) for c in gm['coordinates']]
        if any(inside(q) for q in pts):
            trams.append([v for q in pts for v in q])
print('lamps', len(lamps) // 2, 'benches', len(benches) // 2, 'tram lines', len(trams))
open(OUT, 'w').write('// Genererad av tools/sthlm_details.py från OpenStreetMap (© OpenStreetMaps bidragsgivare, ODbL)\n'
                     'MT.STHLM_DETAILS = ' + json.dumps({'lamps': lamps, 'benches': benches, 'trams': trams}, separators=(',', ':')) + ';\n')
