// ============================================================================
// CITIES/ESKILSTUNA.JS – Eskilstuna i riktig skala
// Gatorna, ån och kanalerna, de 10 000 husen och parkerna kommer från
// OpenStreetMap (se eskilstuna_karta.js och tools/esk_convert.py). Replikerna,
// scenariot och resten av innehållet är samma som i den gamla miniatyren, som
// finns kvar som "Eskilstuna (klassisk)". Marken är platt tills vi får höjddata.
// Koordinater i meter. x = öster, y = söder.
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
const D = MT.ESK_DATA, OLD = MT.CITIES.eskilstuna_klassisk;
const P = D.poi, S = D.snap, LM = D.lm;
const PARKKIND = { p: {}, f: { field: true }, w: { forest: true } };
const at = (n) => ({ x: S[n][0], y: S[n][1] });
const rd = (n) => P[n];

// Pitcher's: scenariot flyttas till den riktiga puben
const pit = rd("Pitcher's"), ps = S["Pitcher's"];
const OS = OLD.scenarios[0], ob = OS.bar;
const sc = Object.assign({}, OS, {
    start: { x: ps[0], y: ps[1], angle: ps[2] + Math.PI },
    bar: { x: Math.round(pit[0]), y: Math.round(pit[1]), door: [Math.round(pit[0]), Math.round(pit[1]) + 3] },
    crowd: OS.crowd.map((c) => [Math.round(c[0] - ob.x + pit[0]), Math.round(c[1] - ob.y + pit[1])])
});

const stops = [
    ['Eskilstuna C', 'station'], ['Fristadstorget', 'city'], ['Kungsgatan', 'city'], ['Rademachersmedjorna', 'sight'],
    ['Munktellmuseet', 'sight'], ['Munktellarenan', 'event'], ['Klosters kyrka', 'sight'], ['Fors kyrka', 'sight'],
    ['Tunavallen', 'event'], ['Parken Zoo', 'fun'], ['Tuna Park', 'shop'], ['ReTuna Återbruksgalleria', 'shop'],
    ["Pitcher's", 'pub'], ['Triangeln, Tunafors', 'home'], ['Nyforstorget', 'home'], ['Årby', 'home'], ['Vilsta', 'nature'],
    ['Mälarsjukhuset', 'home'], ['Busstationen', 'city'], ['Lagersberg', 'home'], ['Gallerian', 'city'], ['Klosters, Smörparken', 'park']
].map(([n, kind]) => Object.assign({ name: n, kind }, at(n)));
const alias = { 'Stadsparken': 'Klosters, Smörparken', 'Väster': 'Vilsta', 'Idunplan': 'Årby', 'Tegelbruksgatan': 'Nyforstorget',
    'Östra Storgatan': 'Klosters, Smörparken', 'Tunaforsgatan': 'Triangeln, Tunafors', 'Fröslunda': 'Mälarsjukhuset',
    'Köpmangatan, Gamla staden': 'Nyforstorget', 'Stadshotellet': 'Gallerian', 'Drottninggatan': 'Kungsgatan',
    'Vilsta naturreservat': 'Vilsta' };
const names = new Set(stops.map((s) => s.name));
for (const k in alias) if (!names.has(k)) stops.push({ name: k, kind: k === 'Stadshotellet' ? 'hotel' : k === 'Stadsparken' ? 'park' : k === 'Vilsta naturreservat' ? 'nature' : 'home', x: at(alias[k]).x, y: at(alias[k]).y });
const sc2 = Object.assign({}, sc, { homes: sc.homes.filter((h) => stops.some((s) => s.name === h)), pickups: sc.pickups.filter((h) => stops.some((s) => s.name === h)) });

const lmk = [];
const addLm = (id, w, d) => { if (LM[id]) lmk.push({ id, x: LM[id][0], y: LM[id][1], w: Math.max(w, LM[id][2]), d: Math.max(d, LM[id][3]) }); };
addLm('kloster', 20, 20); addLm('fors', 20, 20); addLm('station', 20, 20);

const cars = at('Eskilstuna C');
MT.CITIES.eskilstuna = Object.assign({}, OLD, {
    id: 'eskilstuna',
    order: 20,
    name: 'Eskilstuna',
    tagline: 'Ån, Klosters kyrka, Munktellstaden och Parken Zoo – på riktigt',
    terrain: D.terrain,
    start: {
        pos: { x: cars.x, y: cars.y, angle: S['Eskilstuna C'][2] },
        area: 'Eskilstuna C',
        toast: 'Passet har börjat vid Eskilstuna C. Ån, Munktellstaden och Fristadstorget ligger precis intill.',
        intro: { x: cars.x + 100, y: cars.y - 80, r: 520 }
    },
    bells: { x: P['Klosters kyrka'][0], y: P['Klosters kyrka'][1] },
    airport: Object.assign({}, OLD.airport, { box: [D.W - 260, 20, D.W + 40, 240], back: { x: D.W - 120, y: 130, h: Math.PI } }),
    chargeRace: { title: 'Laddracet till Tuna Park', fade: 'Laddkön vid Busstationen\nFörst till laddplatsen vid Tuna Park laddar billigast', arch: 'START · LADDRACET TILL TUNA PARK', signs: [] },
    adSites: [],
    scenarios: [sc2],
    hotspots: ['Fristadstorget', 'Eskilstuna C', 'Munktellarenan', 'Tunavallen', 'Tuna Park', 'Parken Zoo', 'Kungsgatan', 'Busstationen'],
    map: {
        W: D.W, H: D.H,
        land: [{ name: 'Eskilstuna', pts: [[0, 0], [D.W, 0], [D.W, D.H], [0, D.H]] }],
        lakes: [],
        waterMask: D.mask,
        footprints: D.foot,
        facades: {},
        parks: D.parks.map((p) => {
            const pts = [];
            for (let q = 1; q + 1 < p.length; q += 2) pts.push([p[q], p[q + 1]]);
            return Object.assign({ name: 'Park', pts }, PARKKIND[p[0]]);
        }),
        roads: D.roads,
        districts: Object.keys(D.dist).map((k) => Object.assign({ id: k, name: { centrum: 'Centrum', munktell: 'Munktellstaden', kloster: 'Kloster', tunafors: 'Tunafors', nyfors: 'Nyfors', zoo: 'Tunavallen', lagersberg: 'Lagersberg', arby: 'Årby', vaster: 'Väster' }[k], rect: D.dist[k],
            h: [10, 20], fp: [4, 7], density: 1, pitched: 0.3, cols: ['#d9b27c', '#c9a27a', '#b8643f', '#e3d0ac'], roofs: ['#3e4248', '#5a3a30'] })),
        fallbackDistrict: 'vaster',
        towers: [],
        landmarks: lmk,
        stops,
        airport: { name: 'Arlanda flygplats', x: D.W - 6, y: 130 },
        chargers: D.chargers.map((c) => Object.assign({}, c, c.name === 'Laddplats Tuna Park' ? { race: true } : {})),
        chargeRace: { start: [S['Busstationen'][0], S['Busstationen'][1]] },
        hotspots: ['Fristadstorget', 'Eskilstuna C', 'Munktellarenan', 'Tunavallen', 'Tuna Park', 'Parken Zoo', 'Kungsgatan', 'Busstationen'],
        ferryDocks: [], ferryRoute: [], boatLoops: [], mooredBoats: [], signs: [], rapids: []
    },
    landmarks: {}
});
})();
