# Slår ihop rorligt_*.json till en liten statistikfil som spelet kan använda. Inga enskilda personer eller fordon,
# inga tider längre än timhink och inga positioner följer med.
#   python3 tools/rorligt_stat.py rorligt_*.json js/cities/halleforsnas_statistik.js
import json, sys, collections, datetime
MIN = 5      # grupper mindre än så läggs i "övrigt" så att inget enskilt kan kännas igen
INS, OUT = sys.argv[1:-1], sys.argv[-1]
bilder = []
for fn in INS:
    J = json.load(open(fn)); bilder += J['bilder'] if isinstance(J, dict) else J
def tally(rows, key, near=30):
    c = collections.Counter()
    for r in rows:
        if r.get('samma_som_förra') or (r.get('avstand_m') or 0) > near: continue
        v = r.get(key); c[v if v not in (None, '', 'okänt') else 'okänt'] += 1
    return c
def share(c):
    tot = sum(c.values()) or 1
    small = sum(v for v in c.values() if v < MIN)
    d = {k: round(v / tot, 3) for k, v in c.items() if v >= MIN}
    if small: d['övrigt'] = round(small / tot, 3)
    return d
pers = [p for b in bilder for p in b.get('personer', [])]
ford = [f for b in bilder for f in b.get('fordon', [])]
parkerade = [f for f in ford if f.get('läge') == 'parkerad']
rullar = [f for f in ford if f.get('läge') != 'parkerad']
P_near = [p for p in pers if not p.get('samma_som_förra') and (p.get('avstand_m') or 0) <= 30]
hundar = sum(1 for p in P_near if p.get('hund'))
# intensitet per timhink: antal rullande fordon och personer per bild
hink = collections.defaultdict(lambda: [0, 0, 0])
for b in bilder:
    t = b.get('utc_ms')
    if not t: continue
    h = (datetime.datetime.fromtimestamp(t / 1000, datetime.timezone.utc) + datetime.timedelta(hours=1)).hour    # svensk vintertid
    hink[h][0] += 1
    hink[h][1] += sum(1 for f in b.get('fordon', []) if f.get('läge') != 'parkerad' and not f.get('samma_som_förra'))
    hink[h][2] += sum(1 for p in b.get('personer', []) if not p.get('samma_som_förra'))
out = {
    'bilder': len(bilder),
    'fordon_typ': share(tally(ford, 'typ')),
    'fordon_färg': share(tally(ford, 'färg')),
    'andel_parkerade': round(len(parkerade) / max(1, len(ford)), 3),
    'personer_grupp': share(tally(pers, 'grupp')),
    'personer_aktivitet': share(tally(pers, 'aktivitet')),
    'personer_klädsel': share(tally(pers, 'klädsel')),
    'andel_med_hund': round(hundar / max(1, len(P_near)), 3),
    'personer_per_bild': round(len(P_near) / max(1, len(bilder)), 3),
    'rullande_per_bild': round(sum(1 for f in rullar if not f.get('samma_som_förra') and (f.get('avstand_m') or 0) <= 30) / max(1, len(bilder)), 3),
    'andel_tomma_gator': round(sum(1 for b in bilder if (b.get('stämning') or {}).get('gatan_tom')) / max(1, len(bilder)), 3),
    'timme': {str(h): {'bilder': v[0], 'rullande_per_bild': round(v[1] / v[0], 2), 'personer_per_bild': round(v[2] / v[0], 2)} for h, v in sorted(hink.items()) if v[0] >= MIN},
}
open(OUT, 'w').write('// Statistik över gatulivet, sammanställd av tools/rorligt_stat.py. Bara andelar, inga enskilda personer eller fordon.\nMT.HALLE_STAT = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(json.dumps(out, ensure_ascii=False, indent=1)[:2500])
