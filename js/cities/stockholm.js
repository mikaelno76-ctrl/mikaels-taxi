// ============================================================================
// CITIES/STOCKHOLM.JS – Stockholms innerstad i riktig skala
// Gatorna, kajerna, vattnet och de 13 000 husen (med höjder) kommer från
// OpenStreetMap och backarna från Lantmäteriets höjdmodell (se
// stockholm_karta.js och tools/sthlm_convert.py). Landmärkena är egna modeller
// som står där de riktiga står. Den gamla påhittade miniatyrversionen finns
// kvar som "Stockholm (klassisk)".
// Koordinater i meter. x = öster, y = söder.
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
const DATA = MT.STHLM_DATA;
// Husen som Claude Sonnet har beskrivit från gatubilderna (tools/bildbeskrivningar.py):
// våningar ger höjden, och färg, fönsterrytm, butiker och takfärg går före stadens påhittade.
const PHOTO = MT.STHLM_PHOTO || { fac: {} };
const FACADES = Object.assign({}, MT.STHLM_FACADES || {});
for (const k in PHOTO.fac) {
    const e = PHOTO.fac[k], old = FACADES[k] || {};
    FACADES[k] = { c: e.c || old.c, w: e.w || old.w, s: e.s !== undefined ? e.s : old.s, r: e.r, m: e.m };
}
const FOOT = DATA.foot.map((f, i) => {
    const e = PHOTO.fac[i];
    if (!e) return f;
    let h = f[0];
    if (e.f) h = e.f * 3.2 + 0.6;                       // exakt antal våningar
    else if (e.fm && e.fm * 3.2 > h) h = e.fm * 3.2 + 0.6; // minst så här många
    return h === f[0] ? f : [Math.round(h * 10) / 10].concat(f.slice(1));
});
const POI = DATA.poi;
const PARKKIND = { p: {}, f: { field: true }, w: { forest: true } };
MT.CITIES.stockholm = {
    id: 'stockholm',
    order: 1,
    name: 'Stockholm',
    title: 'STOCKHOLM',
    tagline: 'Riktiga gator, riktiga hus och Söders backar – från Hagastaden till Globen',
    terrain: DATA.terrain,
    mapVersion: 2,
    credits: 'Kartdata: © OpenStreetMaps bidragsgivare (ODbL) · Höjddata: Lantmäteriet',

    // Var passet börjar och vad som visas då
    start: {
        pos: { x: 4144, y: 3924, angle: -3.009 },     // Stadsgårdsleden västerut mot Slussen
        area: 'Stadsgårdskajen',
        toast: 'Passet har börjat på Stadsgårdsleden. Finlandsfärjorna ligger vid kaj till höger om dig.',
        intro: { x: 3300, y: 3100, r: 900 }            // kameran cirklar här bakom startskärmen
    },
    bells: { x: 3247, y: 3071 },                           // Storkyrkans klockor slår varje hel timme
    cityDistricts: ['Norrmalm / City', 'Östermalm', 'Gamla stan'],
    loading: { water: 'Fyller Mälaren och Saltsjön…', landmarks: 'Bygger Stadshuset, Globen och Kaknästornet…' },

    // Flygresan: kör ut på E4 norrut (Uppsalavägen vid kartkanten) så går det fort
    airport: {
        name: 'Arlanda flygplats', badge: 'Arlanda', fare: 690,
        box: [1150, -250, 1460, 40],
        fade: 'E4 norrut mot Arlanda…\n38 minuter senare',
        hours: 1.3, km: 84, battery: 30,
        back: { x: 1325, y: 105, h: 0.83 },
        backToast: 'Tillbaka vid Norrtull. Arlanda-resan gav extra mil på mätaren!'
    },

    // Laddracet: start, skyltar och vilka som tävlar
    chargeRace: {
        title: 'Laddracet på Folkungagatan',
        fade: 'Laddkön på Folkungagatan\nFörst till Supercharger Danvikstull laddar billigast',
        arch: 'START · LADDRACET MOT DANVIKSTULL',
        signs: [{ x: 4220, y: 4176, road: [4099, 4187, 4353, 4166], text: '222  VÄRMDÖ · NACKA', bg: '#1f5fbf' }]
    },
    racers: ['Bolt-ligan', 'Stockholm Kurir', 'City V.I.P.', 'Laddkö-Lasse', 'Nattugglan Taxi', 'Söderekipaget', 'Snabba Svennes Limo'],
    rivals: ['Bolt-ligan', 'Stockholm Kurir', 'City V.I.P.'],
    ferryToasts: { leave: 'Finlandsfärjan tutar – avgång mot Helsingfors', arrive: 'Finlandsfärjan anländer till Stadsgården' },

    // Ord som byts ut i reklamtexter och samtal i baksätet
    words: { stad: 'Stockholm', fint: 'Danderyd', folkligt: 'Hägersten' },

    // Reklamtavlor: gata, hur långt längs gatan (0–1), sida (1 = höger i gatans riktning)
    adSites: [
        { road: 'Stadsgårdsleden', t: 0.55, side: -1 },
        { road: 'Strandvägen', t: 0.62, side: 1 },
        { road: 'Sveavägen', t: 0.16, side: 1 },
        { road: 'Söder Mälarstrand', t: 0.5, side: 1 },
        { road: 'Folkungagatan', t: 0.66, side: -1 },
        { road: 'Valhallavägen', t: 0.8, side: 1 },
        { road: 'Norr Mälarstrand', t: 0.78, side: 1 },
        { road: 'Hammarby allé', t: 0.45, side: -1 },
        { road: 'Nynäsvägen', t: 0.55, side: 1 }
    ],

    // Repliker som passar stan (väljs efter vart kunden ska; from_<typ> = där kunden kliver på)
    quotes: {
        generic: [
            'Wow, äkta falkvingedörrar! Har bilen verkligen gått 43 000 mil?',
            'Kör mig till mötet som borde ha varit ett mejl, tack.',
            'Är det du som är Micke? Jag har hört talas om Krutgumman.',
            'Vilken skön stämning i kupén, rena VIP-loungen ju!',
            'Kan vi ta vägen förbi Slussen? Jag vill se om de är klara snart.',
            'Ingen stress, men jag är sen sedan i tisdags.',
            'Luktar det soppshake här inne? Det gör det. Jag gillar det.',
            'Är det här bilen som har varit runt jorden tio gånger?',
            'Jag har betygsatt alla förare i stan. Du ligger bra till.',
            'Har du laddsladd till en telefon från 2014?',
            'Jag tar en femma om du kör som i en reklamfilm.',
            'Min mamma sa att jag inte får åka med främlingar. Du är väl ingen främling?'
        ],
        from_ferry: [
            'Tre dygn på Åland. Jag minns ingenting, men jag har köpt fyra kilo lakrits.',
            'Båten gungade hela natten. Kan du köra extra mjukt?',
            'Jag har taxfree-påsar för en mindre kommun. Får de plats?',
            'Karaoken i baren igår var en mänsklig rättighetskränkning.'
        ],
        ferry: [
            'Vi ska till Finlandsbåten! Jag har packat bastuhatten.',
            'Om vi missar båten får du följa med till Helsingfors.',
            'Ska bara köpa lite choklad på båten. Och en tv.'
        ],
        event: [
            'Är det konsert eller hockey ikväll? Båda gör lika ont i öronen.',
            'Jag har biljetter på rad 47. Ta med kikare nästa gång.',
            'Om de spelar extranummer kommer jag gråta. Kör snabbt.'
        ],
        fun: [
            'Gröna Lund! Jag ska åka fritt fall och sedan ångra mitt liv.',
            'Det är min första dejt. Vi ska åka pariserhjulet. Säg att det går bra.',
            'Jag vill vinna en gigantisk nalle i lotteriet.'
        ],
        oster: [
            'Kan du köra lite mer diskret? Grannarna har också Model X.',
            'Stureplan, tack. Vi ska ha en lugn kväll. Ha ha. Nej.',
            'Jag skulle egentligen ta helikoptern men den var på service.'
        ],
        soder: [
            'Har du havremjölk i minikylen? Eller ens en minikyl?',
            'Jag bor på Söder sedan 2009, innan det var Söder.',
            'Kör förbi ett antikvariat, jag behöver en bok jag aldrig kommer att läsa.'
        ],
        airport: [
            'Arlanda, och planet går om femtio minuter. Är det lugnt?',
            'Jag ska till Thailand. Du får gärna följa med och köra där också.',
            'Har du kört till Arlanda förut? Bra. Kör som om du inte har det.'
        ],
        night: [
            'Jag ska bara hem och sova. Eller äta kebab. Eller båda.',
            'Det var den sämsta afterworken i mänsklighetens historia.',
            'Kan du sätta på nattradion? Jag vill känna mig som i en film.'
        ],
        nature: [
            'Nyckelviken! Jag ska titta på stjärnor och tänka på livet.',
            'Där ute finns inga mejl. Bara rådjur.'
        ],
        sight: [
            'Är det här Gamla stan? Det ser nyare ut än jag trodde.',
            'Jag är turist från Göteborg. Vad är det här för stort vatten?',
            'Kan du stanna så jag får ta en bild på Stadshuset? Nej? Okej.'
        ]
    },
    reviews: {
        4: ['Helt okej, lite sladdigt på Söder.', 'Bra resa, men lite väl mycket schlager.', 'Fyra stjärnor. Femman sparar jag till Gud.'],
        2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade vid Slussen.']
    },

    map: {
        W: DATA.W,
        H: DATA.H,
        land: [{ name: 'Stockholm', pts: [[0, 0], [DATA.W, 0], [DATA.W, DATA.H], [0, DATA.H]] }],
        lakes: [],
        waterMask: DATA.mask,           // allt vatten: Mälaren, Riddarfjärden, Saltsjön, Hammarby sjö…
        footprints: FOOT,               // de riktiga husen: [höjd, sort, x1, y1, x2, y2, …]
        facades: FACADES,               // fasader från Mickes gatubilder (tools/facades.py och tools/bildbeskrivningar.py)
        photoTrees: PHOTO.trees, signals: PHOTO.signals, crossings: PHOTO.cross, signs: PHOTO.signs,
        lamps: (MT.STHLM_DETAILS || {}).lamps,      // riktiga gatlyktor, bänkar och spårvägar (tools/sthlm_details.py)
        benches: (MT.STHLM_DETAILS || {}).benches,
        trams: (MT.STHLM_DETAILS || {}).trams,
        parks: DATA.parks.map((p) => {
            const pts = [];
            for (let q = 1; q + 1 < p.length; q += 2) pts.push([p[q], p[q + 1]]);
            return Object.assign({ name: 'Park', pts }, PARKKIND[p[0]]);
        }),
        roads: DATA.roads,

        districts: [
            { id: 'gamla', name: 'Gamla stan', rect: [3120, 2880, 3620, 3420] },
            { id: 'djurg', name: 'Djurgården', rect: [4250, 2500, 6870, 3550] },
            { id: 'city', name: 'Norrmalm / City', rect: [2300, 1750, 3500, 2880] },
            { id: 'oster', name: 'Östermalm', rect: [3500, 800, 5200, 2450] },
            { id: 'vasa', name: 'Vasastan', rect: [1450, 350, 3000, 1750] },
            { id: 'kungsh', name: 'Kungsholmen', rect: [0, 1750, 2300, 3200] },
            { id: 'haga', name: 'Hagastaden', rect: [800, 0, 1900, 900] },
            { id: 'gardet', name: 'Gärdet', rect: [5200, 0, 6870, 2500] },
            { id: 'hammarby', name: 'Hammarby sjöstad', rect: [4400, 5100, 6200, 6100] },
            { id: 'lilje', name: 'Liljeholmen', rect: [0, 4600, 1500, 6000] },
            { id: 'johann', name: 'Johanneshov', rect: [2500, 5600, 6870, 7424] },
            { id: 'soder', name: 'Södermalm', rect: [0, 3550, 6870, 5600] },
            { id: 'soderort', name: 'Söderort', rect: [0, 0, 6870, 7424] }
        ].map((d) => Object.assign({ h: [16, 24], fp: [4, 7], density: 1, pitched: 0.3, cols: ['#d9b27c'], roofs: ['#3e4248'] }, d)),
        fallbackDistrict: 'soderort',
        towers: [],

        // --- Landmärken (ytan reserveras, utseendet byggs nedan) ---
        landmarks: [
            { id: 'stadshuset', x: 2359, y: 2936, w: 96, d: 84 },
            { id: 'slottet', x: 3340, y: 2954, w: 100, d: 80 },
            { id: 'storkyrkan', x: 3247, y: 3071, w: 26, d: 46 },
            { id: 'tyskakyrkan', x: 3344, y: 3262, w: 20, d: 34 },
            { id: 'riddarholmskyrkan', x: 3008, y: 3248, w: 20, d: 46 },
            { id: 'riksdagen', x: 3119, y: 2851, w: 44, d: 30 },
            { id: 'hotorget', x: 2716, y: 2152, w: 30, d: 68 },
            { id: 'sergel', x: 2864, y: 2379, w: 8, d: 8 },
            { id: 'katarinahissen', x: 3470, y: 3723, w: 10, d: 10 },
            { id: 'globen', x: 4126, y: 6647, w: 96, d: 96 },
            { id: 'kaknas', x: 6256, y: 1932, w: 16, d: 16 },
            { id: 'gronalund', x: 4738, y: 3311, w: 140, d: 36 },
            { id: 'vasamuseet', x: 4424, y: 2775, w: 46, d: 40 },
            { id: 'terminalA', x: 4369, y: 3927, w: 90, d: 14 },
            { id: 'terminalB', x: 4801, y: 4053, w: 70, d: 14 },
            { id: 'kastellet', x: 4436, y: 3373, w: 30, d: 26 }
        ],

        // --- Hållplatser där kunder hämtas/lämnas ---
        stops: [
            { name: 'T-Centralen', x: POI['T-Centralen'][0], y: POI['T-Centralen'][1], kind: 'city' },
            { name: 'Sergels torg', x: POI['Sergels torg'][0], y: POI['Sergels torg'][1], kind: 'city' },
            { name: 'Hötorget', x: POI['Hötorget'][0], y: POI['Hötorget'][1], kind: 'city' },
            { name: 'Stureplan', x: POI.Stureplan[0], y: POI.Stureplan[1], kind: 'oster' },
            { name: 'Östermalmstorg', x: POI['Östermalmstorg'][0], y: POI['Östermalmstorg'][1], kind: 'oster' },
            { name: 'Karlaplan', x: POI.Karlaplan[0], y: POI.Karlaplan[1], kind: 'oster' },
            { name: 'Nybroplan', x: POI.Nybroplan[0], y: POI.Nybroplan[1], kind: 'oster' },
            { name: 'Strandvägen', x: POI['Strandvägen'][0], y: POI['Strandvägen'][1], kind: 'oster' },
            { name: 'Odenplan', x: POI.Odenplan[0], y: POI.Odenplan[1], kind: 'vasa' },
            { name: 'Sankt Eriksplan', x: POI['Sankt Eriksplan'][0], y: POI['Sankt Eriksplan'][1], kind: 'vasa' },
            { name: 'Hagastaden', x: POI.Hagastaden[0], y: POI.Hagastaden[1], kind: 'modern' },
            { name: 'Fridhemsplan', x: POI.Fridhemsplan[0], y: POI.Fridhemsplan[1], kind: 'kungs' },
            { name: 'Rådhuset', x: POI['Rådhuset'][0], y: POI['Rådhuset'][1], kind: 'kungs' },
            { name: 'Stadshuset', x: POI.Stadshuset[0], y: POI.Stadshuset[1], kind: 'sight' },
            { name: 'Kungsträdgården', x: POI['Kungsträdgården'][0], y: POI['Kungsträdgården'][1], kind: 'city' },
            { name: 'Gamla stan, Skeppsbron', x: 3470, y: 3130, kind: 'gamla' },
            { name: 'Kungliga slottet', x: POI['Kungliga slottet'][0], y: POI['Kungliga slottet'][1], kind: 'sight' },
            { name: 'Moderna museet, Skeppsholmen', x: POI['Moderna museet'][0], y: POI['Moderna museet'][1], kind: 'sight' },
            { name: 'Slussen', x: POI.Slussen[0], y: POI.Slussen[1], kind: 'soder' },
            { name: 'Fotografiska', x: POI.Fotografiska[0], y: POI.Fotografiska[1], kind: 'sight' },
            { name: 'Stadsgårdsterminalen (Finlandsfärjan)', x: POI['Stadsgårdsterminalen'][0], y: POI['Stadsgårdsterminalen'][1], kind: 'ferry' },
            { name: 'Medborgarplatsen', x: POI.Medborgarplatsen[0], y: POI.Medborgarplatsen[1], kind: 'soder' },
            { name: 'Mariatorget', x: POI.Mariatorget[0], y: POI.Mariatorget[1], kind: 'soder' },
            { name: 'Hornstull', x: POI.Hornstull[0], y: POI.Hornstull[1], kind: 'soder' },
            { name: 'Skanstull', x: POI.Skanstull[0], y: POI.Skanstull[1], kind: 'soder' },
            { name: 'Globen', x: POI.Globen[0], y: POI.Globen[1], kind: 'event' },
            { name: 'Hammarby sjöstad', x: POI['Hammarby sjöstad'][0], y: POI['Hammarby sjöstad'][1], kind: 'modern' },
            { name: 'Liljeholmen', x: POI.Liljeholmen[0], y: POI.Liljeholmen[1], kind: 'modern' },
            { name: 'Gröna Lund', x: POI['Gröna Lund'][0], y: POI['Gröna Lund'][1], kind: 'fun' },
            { name: 'Vasamuseet', x: POI.Vasamuseet[0], y: POI.Vasamuseet[1], kind: 'sight' },
            { name: 'Skansen', x: POI.Skansen[0], y: POI.Skansen[1], kind: 'sight' },
            { name: 'Kaknästornet', x: POI['Kaknästornet'][0], y: POI['Kaknästornet'][1], kind: 'sight' }
        ],

        // Specialresmål utanför kartan (kör ut på E4 norrut)
        airport: { name: 'Arlanda flygplats', x: 1290, y: 10 },

        // --- Laddare (kr per procent) ---
        chargers: [
            { name: 'Supercharger City', x: 2830, y: 1990, price: 4.5 },
            { name: 'Supercharger Kungsholmen', x: 980, y: 2450, price: 4 },
            { name: 'Supercharger Östermalm', x: 4450, y: 1650, price: 4.5 },
            { name: 'Supercharger Södermalm', x: 3500, y: 4420, price: 3.5 },
            { name: 'Supercharger Hammarby sjöstad', x: 5243, y: 5600, price: 3.5 },
            { name: 'Supercharger Liljeholmen', x: 800, y: 4950, price: 3.5 },
            { name: 'Djurgården – nattladdning vid Gröna Lund', x: 4650, y: 3160, price: 1.5 },
            { name: 'Supercharger Danvikstull', x: 5560, y: 4880, price: 4.5, race: true }
        ],

        // --- Laddracet: startplats på Folkungagatan (österut mot Danvikstull) ---
        chargeRace: { start: [3800, 4270] },

        // --- Heta zoner för prishöjning (som i förarappen) ---
        hotspots: ['Stureplan', 'T-Centralen', 'Stadsgårdsterminalen (Finlandsfärjan)', 'Medborgarplatsen', 'Globen', 'Gröna Lund', 'Odenplan', 'Slussen', 'Hornstull'],

        // --- Finlandsfärjor & båtar ---
        ferryDocks: [
            { x: 4369, y: 3877, name: 'M/S AURORA', style: 'red' },
            { x: 4801, y: 3983, name: 'M/S SJÖJUNGFRUN', style: 'blue' }
        ],
        ferryRoute: [[4801, 3983], [5300, 3800], [5800, 3750], [6870, 3700], [7600, 3650]],
        boatLoops: [
            [[2500, 3300], [2800, 3350], [3000, 3450], [2700, 3500], [2300, 3450], [2100, 3350]],
            [[3700, 3300], [3900, 3500], [4200, 3600], [4400, 3550], [4000, 3350], [3750, 3150]]
        ],
        mooredBoats: [],
        signs: [],
        outskirts: { buildings: 0, trees: 0 }
    },

    landmarks: {
        // Lådformade delar som får fönster via husshadern
        boxes({ byId, B }) {
            let L = byId('stadshuset');
            {
                const { x: cx, y: cy } = L, brick = '#97462f', cu = '#5f7d68';
                B(cx - 48, cy - 42, 96, 12, 24, brick, cu);
                B(cx - 48, cy - 30, 12, 60, 24, brick, cu);
                B(cx + 36, cy - 30, 12, 48, 24, brick, cu);
                B(cx - 48, cy + 30, 74, 12, 20, brick, cu);
                B(cx + 26, cy + 20, 22, 22, 72, brick, cu);
            }
            L = byId('slottet');
            {
                const { x: cx, y: cy } = L, c = '#c4a27a', r = '#4f5d55';
                B(cx - 50, cy - 40, 100, 16, 27, c, r, 0);
                B(cx - 50, cy + 24, 100, 16, 27, c, r, 0);
                B(cx - 50, cy - 24, 16, 48, 27, c, r, 0);
                B(cx + 34, cy - 24, 16, 48, 27, c, r, 0);
            }
            L = byId('storkyrkan');
            B(L.x - 11, L.y - 11, 22, 33, 18, '#d6b68a', '#3f3f42', 2, { pitched: 7 });
            B(L.x - 6, L.y - 23, 12, 12, 46, '#d6b68a', '#3f3f42');
            L = byId('tyskakyrkan');
            B(L.x - 8, L.y - 6, 16, 23, 16, '#a64c32', '#4a5b50', 2, { pitched: 6 });
            B(L.x - 5, L.y - 17, 10, 10, 36, '#a64c32', '#4a5b50');
            L = byId('riddarholmskyrkan');
            B(L.x - 9, L.y - 10, 18, 33, 18, '#8f4532', '#3a3a3a', 2, { pitched: 6 });
            B(L.x - 6, L.y - 23, 12, 12, 34, '#8f4532', '#3a3a3a');
            L = byId('riksdagen');
            B(L.x - 22, L.y - 15, 44, 30, 22, '#cfc0a2', '#53605a', 0);
            L = byId('hotorget');
            for (let k = 0; k < 5; k++) B(L.x - 14, L.y - 34 + k * 14, 28, 9, 72, '#8b98a3', '#2f3338', 1);
            L = byId('terminalA');
            B(L.x - 45, L.y - 7, 90, 14, 12, '#d9dde2', '#3b3f45', 1);
            L = byId('terminalB');
            B(L.x - 35, L.y - 7, 70, 14, 11, '#cfd6dd', '#3b3f45', 1);
            L = byId('vasamuseet');
            B(L.x - 23, L.y - 20, 46, 40, 16, '#5b4a3e', '#3d4a45', 2, { pitched: 10 });
            L = byId('kastellet');
            B(L.x - 9, L.y - 7, 18, 14, 9, '#c0533c', '#3a3a3a', 2);
        },

        // Specialformer – torn, spiror, Globen, Gröna Lund, master...
        build({ scene, map, byId, Y, lam, add, gold, nightMats, anim, U, gantry }) {
            // Stadshusets tornspira med tre kronor
            let L = byId('stadshuset');
            {
                const tx = L.x + 37, tz = L.y + 31, top = Y + 72;
                const cu = lam('#6f8f7a');
                add(new THREE.BoxGeometry(14, 10, 14), cu, tx, top + 5, tz);
                add(new THREE.CylinderGeometry(3.8, 5.5, 9, 8), cu, tx, top + 14.5, tz);
                add(new THREE.ConeGeometry(2.2, 7, 8), cu, tx, top + 22.5, tz);
                const crown = new THREE.TorusGeometry(1.0, 0.22, 6, 12);
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    const m = add(crown, gold, tx + Math.cos(a) * 1.2, top + 27.2, tz + Math.sin(a) * 1.2);
                    m.rotation.y = a;
                }
                add(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 4), gold, tx, top + 26, tz);
                // strålkastare på tornet nattetid
                const flood = new THREE.Mesh(new THREE.BoxGeometry(22.4, 70, 22.4), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
                flood.position.set(tx, Y + 36, tz);
                scene.add(flood);
                anim.push({ night: (n) => (flood.material.opacity = n * 0.12) });
            }
            L = byId('storkyrkan');
            {
                const cap = new THREE.SphereGeometry(6.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
                const m = add(cap, lam('#5e4234'), L.x, Y + 46, L.y - 17);
                m.scale.y = 1.4;
                add(new THREE.CylinderGeometry(1.2, 1.6, 5, 8), lam('#5e4234'), L.x, Y + 57, L.y - 17);
                add(new THREE.ConeGeometry(1.1, 5, 8), gold, L.x, Y + 62, L.y - 17);
            }
            L = byId('tyskakyrkan');
            add(new THREE.ConeGeometry(5.4, 42, 8), lam('#5f8f72'), L.x, Y + 36 + 21, L.y - 12);
            L = byId('riddarholmskyrkan');
            {
                const spire = new THREE.ConeGeometry(5.6, 40, 8, 6, true);
                add(spire, new THREE.MeshLambertMaterial({ color: '#2a2b2e', wireframe: true }), L.x, Y + 34 + 20, L.y - 17);
                add(new THREE.ConeGeometry(3.2, 26, 8), lam('#2a2b2e'), L.x, Y + 34 + 13, L.y - 17);
            }
            L = byId('riksdagen');
            add(new THREE.SphereGeometry(6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#6f8f7a'), L.x, Y + 22, L.y);

            // Sergels torg – glasobelisken
            L = byId('sergel');
            {
                const glass = new THREE.MeshPhongMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.75, shininess: 120, specular: 0xffffff });
                glass.userData.night = new THREE.Color(0x9fd8ff); nightMats.push(glass);
                add(new THREE.BoxGeometry(3.2, 37, 3.2), glass, L.x, Y + 18.5, L.y, Math.PI / 4);
                add(new THREE.CylinderGeometry(5.5, 5.8, 0.8, 24), lam('#2f3a44'), L.x, Y + 0.4, L.y);
            }

            // Katarinahissen
            L = byId('katarinahissen');
            {
                const steel = lam('#3d4246', '#223344');
                add(new THREE.BoxGeometry(5, 36, 5), steel, L.x, Y + 18, L.y);
                add(new THREE.BoxGeometry(3.2, 3.2, 44), steel, L.x, Y + 34.4, L.y + 23);
                add(new THREE.BoxGeometry(5.4, 3, 5.4), lam('#1a2530', '#ffd27a'), L.x, Y + 32, L.y);
            }

            // Globen
            L = byId('globen');
            {
                const gm = lam('#f1f1ee', '#cfdcff');
                const g = add(new THREE.SphereGeometry(46, 48, 24), gm, L.x, Y + 30, L.y);
                const wire = new THREE.Mesh(new THREE.SphereGeometry(46.3, 24, 12), new THREE.MeshBasicMaterial({ color: 0x8a9096, wireframe: true, transparent: true, opacity: 0.35 }));
                wire.position.copy(g.position);
                scene.add(wire);
            }

            // Kaknästornet
            L = byId('kaknas');
            {
                const conc = lam('#a19e96');
                add(new THREE.BoxGeometry(13, 128, 13), conc, L.x, Y + 64, L.y);
                add(new THREE.BoxGeometry(20, 14, 20), conc, L.x, Y + 135, L.y);
                add(new THREE.BoxGeometry(20.4, 4, 20.4), lam('#1b2530', '#ffd08a'), L.x, Y + 134, L.y);
                add(new THREE.CylinderGeometry(0.7, 1.3, 40, 6), lam('#e8e8e8'), L.x, Y + 162, L.y);
                const redMat = new THREE.MeshBasicMaterial({ color: 0x330000 });
                for (const h of [100, 142, 181]) add(new THREE.SphereGeometry(1.1, 8, 6), redMat, L.x + 6.8, Y + h, L.y);
                anim.push({ t: (t) => redMat.color.setHex(Math.sin(t * 2.5) > 0.2 ? 0xff2200 : 0x330000) });
            }

            // Vasamuseets master
            L = byId('vasamuseet');
            {
                const wood = lam('#4a3a2c');
                [[-12, 50], [0, 57], [11, 44]].forEach(([dx, h]) => {
                    add(new THREE.CylinderGeometry(0.45, 0.7, h, 6), wood, L.x + dx, Y + h / 2, L.y);
                    for (const yy of [0.55, 0.78]) add(new THREE.BoxGeometry(0.4, 0.4, 14 * (1.1 - yy)), wood, L.x + dx, Y + h * yy, L.y);
                });
            }

            // Kastellet
            L = byId('kastellet');
            {
                add(new THREE.CylinderGeometry(3.2, 3.4, 15, 10), lam('#c0533c'), L.x + 6, Y + 7.5, L.y);
                const flag = add(new THREE.BoxGeometry(0.1, 2.2, 3.4), lam('#2a5db0'), L.x + 6, Y + 18, L.y + 1.7);
                const cross = add(new THREE.BoxGeometry(0.12, 0.5, 3.45), lam('#f2c230'), L.x + 6, Y + 18, L.y + 1.7);
                const cross2 = add(new THREE.BoxGeometry(0.12, 2.25, 0.5), lam('#f2c230'), L.x + 6, Y + 18, L.y + 0.9);
                add(new THREE.CylinderGeometry(0.08, 0.08, 5, 4), lam('#ddd'), L.x + 6, Y + 17, L.y);
                anim.push({ t: (t) => { const a = Math.sin(t * 3) * 0.15; flag.rotation.y = a; cross.rotation.y = a; cross2.rotation.y = a; } });
            }

            // Gröna Lund
            L = byId('gronalund');
            {
                const gx = L.x, gz = L.y;
                const rng = U.rng(55);
                const bulbs = [], bcol = [];
                const bulb = (x, y, z, c) => { bulbs.push(x, y, z); const cc = new THREE.Color(c); bcol.push(cc.r, cc.g, cc.b); };
                const palette = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff'];
                for (let k = 0; k < 7; k++) {
                    const w = 8 + rng() * 10, h = 4 + rng() * 5;
                    const x = gx - 62 + k * 19, z = gz + 8 + rng() * 6;
                    add(new THREE.BoxGeometry(w, h, 8), lam(U.pick(rng, ['#e85d75', '#f4d35e', '#5fb49c', '#f0efe9', '#4a7fb5'])), x, Y + h / 2, z);
                    for (let b = 0; b < 6; b++) bulb(x - w / 2 + (b / 5) * w, Y + h + 0.3, z - 4, U.pick(rng, palette));
                }
                // Fritt fall
                const tx = gx + 45, tz = gz - 4;
                add(new THREE.CylinderGeometry(1.6, 2.4, 112, 10), lam('#e9e9e9'), tx, Y + 56, tz);
                add(new THREE.CylinderGeometry(3, 2, 4, 10), lam('#d62828', '#ff3344'), tx, Y + 114, tz);
                const ring = add(new THREE.CylinderGeometry(4.6, 4.6, 2.6, 18, 1, true), new THREE.MeshLambertMaterial({ color: '#ffb703', side: THREE.DoubleSide }), tx, Y + 6, tz);
                for (let h = 10; h < 110; h += 6) bulb(tx + 1.8, Y + h, tz, h % 12 === 0 ? '#ff4d6d' : '#ffd166');
                let phase = 0;
                anim.push({ dt: (dt) => {
                    phase = (phase + dt / 22) % 1;
                    let y;
                    if (phase < 0.6) y = 6 + (phase / 0.6) * 98;
                    else if (phase < 0.72) y = 104;
                    else if (phase < 0.78) { const p = (phase - 0.72) / 0.06; y = 104 - p * p * 98; }
                    else y = 6;
                    ring.position.y = Y + y;
                } });
                // Pariserhjul
                const wx = gx - 42, wz = gz - 2, wy = Y + 22;
                const wheel = new THREE.Group();
                wheel.position.set(wx, wy, wz);
                scene.add(wheel);
                const wmat = lam('#f0f0f0');
                wheel.add(new THREE.Mesh(new THREE.TorusGeometry(17, 0.45, 6, 40), wmat));
                for (let k = 0; k < 8; k++) {
                    const sp = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 0.3), wmat);
                    sp.rotation.z = (k / 8) * Math.PI;
                    wheel.add(sp);
                }
                const gondolas = [];
                for (let k = 0; k < 12; k++) {
                    const a = (k / 12) * Math.PI * 2;
                    const gd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), lam(palette[k % palette.length]));
                    gd.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0);
                    wheel.add(gd);
                    gondolas.push(gd);
                }
                for (const s of [-1, 1]) {
                    const leg = add(new THREE.BoxGeometry(0.8, 26, 0.8), wmat, wx, Y + 11, wz + s * 3);
                    leg.rotation.x = s * 0.12;
                }
                const wheelBulbs = new THREE.Group();
                wheel.add(wheelBulbs);
                anim.push({ dt: (dt) => { wheel.rotation.z += dt * 0.12; for (const gd of gondolas) gd.rotation.z = -wheel.rotation.z; } });
                // Berg-och-dalbana
                const pts = [];
                for (let k = 0; k < 24; k++) {
                    const a = (k / 24) * Math.PI * 2;
                    pts.push(new THREE.Vector3(gx + 8 + Math.cos(a) * 30, Y + 8 + Math.abs(Math.sin(a * 2)) * 14 + (k % 5 === 0 ? 6 : 0), gz - 4 + Math.sin(a) * 12));
                }
                const curve = new THREE.CatmullRomCurve3(pts, true);
                add(new THREE.TubeGeometry(curve, 160, 0.55, 6, true), lam('#c0392b'), 0, 0, 0);
                for (let k = 0; k < 24; k += 2) {
                    const p = pts[k];
                    add(new THREE.CylinderGeometry(0.25, 0.25, p.y - Y, 4), lam('#7f8c8d'), p.x, (p.y + Y) / 2, p.z);
                }
                for (let k = 0; k < 90; k++) { const p = curve.getPoint(k / 90); bulb(p.x, p.y + 0.7, p.z, palette[k % palette.length]); }
                const bg = new THREE.BufferGeometry();
                bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
                bg.setAttribute('color', new THREE.Float32BufferAttribute(bcol, 3));
                const bm = new THREE.PointsMaterial({ size: 2.6, vertexColors: true, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                const bp = new THREE.Points(bg, bm);
                bp.frustumCulled = false;
                scene.add(bp);
                // lampor på hjulet
                const wb = [], wc = [];
                for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; wb.push(Math.cos(a) * 17, Math.sin(a) * 17, 0.5); const cc = new THREE.Color(palette[k % 6]); wc.push(cc.r, cc.g, cc.b); }
                const wg = new THREE.BufferGeometry();
                wg.setAttribute('position', new THREE.Float32BufferAttribute(wb, 3));
                wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
                const wp = new THREE.Points(wg, bm);
                wp.frustumCulled = false;
                wheelBulbs.add(wp);
                anim.push({ night: (n) => (bm.opacity = 0.25 + n * 0.75), t: (t) => (bm.size = 2.4 + Math.sin(t * 6) * 0.4) });
            }

            // af Chapman vid Skeppsholmen
            {
                const sx = 3818, sz = 3141;
                const ship = new THREE.Group();
                ship.position.set(sx, MT.WATER_Y, sz);
                ship.rotation.y = Math.PI / 2;
                scene.add(ship);
                const white = lam('#f4f4f0'), dark = lam('#2b2b2b'), wood = lam('#6b4b33');
                const hull = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 11), white); hull.position.y = 2; ship.add(hull);
                const stripe = new THREE.Mesh(new THREE.BoxGeometry(70.2, 0.8, 11.2), dark); stripe.position.y = 3.4; ship.add(stripe);
                const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 20, 6), wood); bow.rotation.z = Math.PI / 2 - 0.25; bow.position.set(42, 7, 0); ship.add(bow);
                [[-20, 40], [0, 46], [20, 42]].forEach(([dx, h]) => {
                    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, h, 6), wood); mast.position.set(dx, 5 + h / 2, 0); ship.add(mast);
                    for (const yy of [0.35, 0.55, 0.75]) { const yard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 18 * (1.15 - yy)), wood); yard.position.set(dx, 5 + h * yy, 0); ship.add(yard); }
                });
            }

            // Vägskylt: E4 mot Arlanda (Uppsalavägen vid norra kartkanten)
            {
                const tex = U.textTexture('E4  ARLANDA  ↑', { w: 512, h: 96, bg: '#1f5fbf', color: '#fff', font: '800 50px Barlow, Arial' });
                const sm = new THREE.MeshBasicMaterial({ map: tex });
                const x = 1385, y = 175;
                const sign = add(new THREE.BoxGeometry(16, 3, 0.3), [lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), sm, sm], x, Y + 8.5, y, 0.75);
                sign.renderOrder = 1;
            }

            // Gångbryggor till färjorna
            for (const id of ['terminalA', 'terminalB']) {
                L = byId(id);
                add(new THREE.BoxGeometry(4.2, 3.6, 18), lam('#cfd6dd', '#ffe0a0'), L.x - 10, Y + 9, L.y - 15);
            }
        }
    }
};
})();
