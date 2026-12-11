// ============================================================================
// CITIES/ESKILSTUNA.JS – Eskilstuna i miniatyr (första utkastet)
// Ån som slingrar sig genom stan, forsarna, Klosters kyrka, Fors kyrka,
// Rademachersmedjorna, Munktellstaden, Fristadstorget, Tunavallen,
// Parken Zoo, Tuna Park och ReTuna.
// Lägena bygger på riktiga koordinater men kartan är förenklad och lite
// ihoptryckt (skala ca 3:4) så att allt får plats. Gator kan flyttas fritt.
// Koordinater i meter. x = öster, y = söder (y växer nedåt som på en karta).
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
    // ---------- Eskilstunaån: mittlinje från söder (Hjälmaren-hållet) mot norr (Mälaren) ----------
    // [x, y, halv bredd]
    const RIVER = [
        [2780, 3500, 22], [2860, 3000, 22], [2935, 2800, 21], [3005, 2640, 23],   // 0–3: Tunafors
        [3055, 2480, 20], [3080, 2300, 19], [3080, 2120, 19], [3076, 1960, 19],   // 4–7: Fors kyrka, Kungsgatan
        [3068, 1855, 20], [3040, 1785, 21], [2985, 1725, 22], [2900, 1665, 22],   // 8–11: kröken vid Stadsparken
        [2825, 1612, 32], [2752, 1556, 52], [2684, 1500, 32], [2615, 1430, 23],   // 12–15: Faktoriholmarna
        [2535, 1300, 21], [2450, 1100, 20], [2330, 850, 20], [2200, 600, 20],     // 16–19: mot Torshälla
        [2065, 340, 21], [1965, 135, 22], [1885, 0, 22], [1760, -400, 22]         // 20–23: under E20
    ];
    const dirAt = (i) => {
        const a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(RIVER.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        return [dx / L, dy / L];
    };
    // Punkt vid sidan av ån: side = +1 östra/norra stranden, -1 västra/södra
    const bank = (i, side, extra) => {
        const [dx, dy] = dirAt(i), c = RIVER[i], d = c[2] + extra;
        return [Math.round(c[0] - dy * side * d), Math.round(c[1] + dx * side * d)];
    };
    const riverPoly = () => {
        const L = [], R = [];
        RIVER.forEach((c, i) => { L.push(bank(i, 1, 0)); R.push(bank(i, -1, 0)); });
        return L.concat(R.reverse());
    };
    const ellipse = (cx, cy, a, b, ang, n = 14) => {
        const out = [];
        for (let k = 0; k < n; k++) {
            const t = (k / n) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * b;
            out.push([Math.round(cx + x * Math.cos(ang) - y * Math.sin(ang)), Math.round(cy + x * Math.sin(ang) + y * Math.cos(ang))]);
        }
        return out;
    };
    const flowAng = (i) => { const [dx, dy] = dirAt(i); return Math.atan2(dy, dx); };

    // Gator längs kajerna följer ån
    const hamngatan = [[2950, 1960], [2985, 1880], bank(9, -1, 17), bank(10, -1, 17), bank(11, -1, 17), bank(12, -1, 17), bank(13, -1, 17), [2620, 1600], [2400, 1600]];
    const strandgatan = [[2700, 1436], bank(14, 1, 16), bank(13, 1, 16), bank(12, 1, 17), bank(11, 1, 17), bank(10, 1, 18), bank(9, 1, 18), bank(8, 1, 16), [bank(7, 1, 16)[0], 1960]];

    // Båtar förtöjda vid Hamngatans kaj (gamla hamnen)
    const boatRow = (i0, i1) => {
        const a = bank(i0, -1, -6), b = bank(i1, -1, -6), ang = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        return { a, b, step: 15, ang, angJit: 0.06, len: [7, 10], jit: [0, 0] };
    };

    MT.CITIES.eskilstuna_klassisk = {
        id: 'eskilstuna_klassisk',
        order: 61,
        name: 'Eskilstuna (klassisk)',
        title: 'ESKILSTUNA',
        busColor: '#2e8b3d',   // Eskilstunas stadsbussar är gröna
        tagline: 'Ån, Klosters kyrka, Munktellstaden och Parken Zoo',

        start: {
            pos: { x: 2585, y: 1775, angle: 0 },        // taxikön på Järnvägsplan, Eskilstuna C
            area: 'Eskilstuna C',
            toast: 'Passet har börjat vid taxikön på Eskilstuna C. Klosters kyrka syns på andra sidan ån.',
            intro: { x: 2800, y: 1720, r: 520 }
        },
        bells: { x: 3040, y: 1640 },                    // Klosters kyrka slår varje hel timme
        cityDistricts: ['Centrum'],
        loading: { water: 'Fyller Eskilstunaån och forsarna…', landmarks: 'Bygger Klosters kyrka, Fors kyrka och Munktellstaden…' },

        airport: {
            name: 'Arlanda flygplats', badge: 'Arlanda', fare: 1890,
            box: [3500, 40, 3800, 220],
            fade: 'E20 österut mot Arlanda…\nLaddstopp i Arlandastad – 3 timmar senare',
            hours: 3.1, km: 300, battery: 35,
            back: { x: 3420, y: 124, h: Math.PI },
            backToast: 'Tillbaka på E20 vid Eskilstuna. Arlandaresan gav 30 mil på mätaren!'
        },

        chargeRace: {
            title: 'Laddracet till Tuna Park',
            fade: 'Laddkön på Folkparksvägen\nFörst till Supercharger Tuna Park laddar billigast',
            arch: 'START · LADDRACET TILL TUNA PARK',
            signs: [{ x: 1800, y: 1848, road: [2000, 1860, 1540, 1835], text: 'FOLKPARKSVÄGEN · TUNA PARK', bg: '#1f5fbf' }]
        },
        racers: ['Bolt-ligan', 'Smedstadens Taxi', 'Tuna Turbo', 'Laddkö-Lasse', 'Nattugglan Taxi', 'Gamla stans Ekipage', 'Snabba Svennes Limo'],
        rivals: ['Bolt-ligan', 'Smedstadens Taxi', 'Tuna Turbo'],

        words: { stad: 'Eskilstuna', fint: 'Sundbyholm', folkligt: 'Fröslunda' },

        adSites: [
            { road: 'E20', t: 0.58, side: 1 },
            { road: 'Folkparksvägen', t: 0.55, side: 1 },
            { road: 'Västerleden', t: 0.35, side: 1 },
            { road: 'Mälarvägen', t: 0.45, side: -1 },
            { road: 'Torshällavägen', t: 0.5, side: 1 },
            { road: 'Tunaforsgatan', t: 0.75, side: 1 },
            { road: 'Gredbyvägen', t: 0.5, side: -1 },
            { road: 'Carlavägen', t: 0.6, side: 1 }
        ],

        quotes: {
            generic: [
                'Wow, falkvingedörrar! Sånt ser man inte varje dag på Kungsgatan.',
                'Är det du som är Micke från Stockholm? Välkommen till Eskilstuna!',
                'Eskilstuna kallas Stålstaden. Den här bilen är ju också rätt stålig.',
                'Har bilen gått 43 000 mil? Det är ju till Torshälla och tillbaka en miljon gånger.',
                'Kan du köra längs ån? Den är så fin när forsarna brusar.',
                'Ingen stress, men jag är sen sedan i tisdags.',
                'Jag har betygsatt alla förare i stan. Du ligger bra till.',
                'Har du laddsladd till en telefon från 2014?',
                'Min morfar jobbade på Munktells i fyrtio år. Han hade älskat den här bilen.',
                'Luktar det soppshake här inne? Det gör det. Jag gillar det.',
                'Jag tar en femma om du kör som i en reklamfilm.'
            ],
            station: [
                'Centralen, tack! Tåget till Stockholm går om tolv minuter.',
                'Jag pendlar till Stockholm varje dag. Du får gärna köra hela vägen nästa gång.',
                'Om jag missar tåget får du skjutsa mig till Strängnäs.'
            ],
            from_station: [
                'Äntligen hemma i Eskilstuna! Det var trångt på tåget som i en sillburk.',
                'Jag kom med tåget från Stockholm. Det känns lugnare här direkt.'
            ],
            sight: [
                'Är det där Klosters kyrka? Tornen syns ju från halva stan.',
                'Rademachersmedjorna är från 1600-talet. Äldre än min farmors kakrecept.',
                'Jag är turist från Göteborg. Varför har ni så många forsar?',
                'Fors kyrka byggdes på 1000-talet. Lite som min gamla Volvo.'
            ],
            fun: [
                'Parken Zoo! Jag ska titta på de stora katterna och sen åka berg-och-dalbana.',
                'Barnen har pratat om Parken Zoo i tre veckor. Kör fort innan de exploderar.',
                'Om en apa snor min glass på Parken Zoo får du betygsätta apan.'
            ],
            shop: [
                'Tuna Park, tack. Jag ska bara köpa en sak. Typ fyrtio saker.',
                'ReTuna! Jag ska köpa en begagnad lampa och en ny livsstil.',
                'Allt jag har på mig kommer från ReTuna. Utom skorna. Och humöret.'
            ],
            event: [
                'Det är match på Tunavallen ikväll! Kör som en anfallare.',
                'Jag har biljetter på första raden. Ta med öronproppar nästa gång.',
                'Om de spelar förlängning kommer jag gråta. Kör snabbt.'
            ],
            gamla: [
                'Köpmangatan, tack. Jag ska fika i Gamla staden och låtsas att det är 1800-tal.',
                'Kullerstenarna där borta är snygga, men mina klackar hatar dem.'
            ],
            nature: [
                'Vilsta! Jag ska gå i skogen och tänka på livet.',
                'Där ute finns inga mejl. Bara rådjur och joggare.'
            ],
            park: ['Stadsparken, tack. Det är picknick och jag har glömt filten.'],
            pub: [
                "Pitcher's, tack! Det är quiz ikväll och vi har redan bestämt lagnamnet.",
                "Till Pitcher's. Jag ska sjunga karaoke och ingen kan stoppa mig."
            ],
            from_pub: [
                'Vi var på Pitcher\'s och sjöng karaoke. Jag vann. Tror jag.',
                'Jag har bara druckit tre öl. Och en pitcher. Det räknas som en.'
            ],
            hotel: ['Stadshotellet, tack. Jag har konferens och har redan ätit tre kanelbullar.'],
            home: [
                'Hem, tack. Jag har jobbat tolv timmar och vill bara sova.',
                'Hem till soffan. Den har saknat mig.'
            ],
            airport: [
                'Arlanda? Från Eskilstuna? Ja, jag vet. Jag bokade fel flyg.',
                'Jag ska till Thailand. Tåget var fullt, så nu får du köra.',
                'Har du kört till Arlanda förut? Det är som till Stockholm, fast längre.'
            ],
            night: [
                'Jag ska bara hem och sova. Eller äta kebab vid torget. Eller båda.',
                'Det var den sämsta afterworken i Eskilstunas historia.',
                'Kan du sätta på nattradion? Jag vill känna mig som i en film.'
            ]
        },
        // ---------- Scenario: Nattkaos vid Pitcher's (se js/scenario.js) ----------
        scenarios: [{
            id: 'pitchers',
            title: "Nattkaos vid Pitcher's",
            blurb: 'Lördag natt. Fulla kunder, korta resor och två som båda heter Axel.',
            start: { x: 2835, y: 2042, angle: -Math.PI / 2 },   // Kriebsensgatan, nosen mot Pitcher's
            hour: 1.5, endHour: 3.5, minutes: 7,                 // 01:30–03:30 på sju riktiga minuter
            bar: { x: 2862, y: 2008, door: [2858, 1998] },
            crowd: [[2848, 1992], [2851, 1998], [2848, 2004], [2853, 2008], [2850, 2015], [2858, 2018], [2864, 2021], [2870, 2017],
                    [2876, 2022], [2857, 2026], [2867, 2028], [2861, 2013], [2874, 2028], [2880, 2016]],
            pickups: ["Pitcher's", "Pitcher's", "Pitcher's", 'Fristadstorget', 'Kungsgatan', 'Drottninggatan', 'Stadshotellet'],
            homes: ['Östra Storgatan', 'Idunplan', 'Årby', 'Tegelbruksgatan', 'Tunaforsgatan', 'Väster', 'Fröslunda', 'Lagersberg',
                    'Köpmangatan, Gamla staden', 'Stadsparken', 'Fors kyrka', 'Eskilstuna C', 'Fristadstorget', 'Kungsgatan', 'Munktellmuseet'],
            quotes: [
                'Du är världens bästa chaufför. Jag älskar dig. Inte på det sättet.',
                'Vi var på Pitcher\'s och sjöng karaoke. Jag vann. Tror jag.',
                'Jag har bara druckit tre öl. Och en pitcher. Det räknas som en.',
                'Är det här en Tesla? Den luktar inte bensin. Är det jag som är full?',
                'Sätt på Kent! De är ju härifrån. Eller är det jag som är härifrån?',
                'Kör inte för fort nu, för då kommer kebaben tillbaka.',
                'Jag ska bara hem och sova. Eller äta. Eller sova på en pizza.',
                'Vet du vad? Eskilstuna är världens bästa stad. Jag har sagt det till alla på Pitcher\'s.',
                'Får jag öppna de där vingdörrarna? Jag vill flyga hem.',
                'Jag har tappat min mobil. Nej vänta, jag pratar i den.',
                'Min kompis sa att jag inte fick åka hem själv. Så nu åker jag med dig. Smart, va?',
                'Jag är inte full, jag är bara väldigt glad på ett sluddrigt sätt.'
            ],
            changes: [
                'Vänta! Jag bor inte där längre. Kör till {dest} i stället.',
                'Nej förresten, jag sover hos min syster i natt. Hon bor vid {dest}.',
                'Oj, fel adress. Det där var min gamla adress. Från 2014. Kör till {dest}.'
            ]
        }],

        reviews: {
            4: ['Helt okej, lite sladdigt i rondellen.', 'Bra resa, men lite väl mycket schlager.', 'Fyra stjärnor. Femman sparar jag till Gud.'],
            2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade på Nybron.']
        },

        map: {
            W: 3600,
            H: 3000,

            land: [{ name: 'Eskilstuna (klassisk)', pts: [[0, 0], [3600, 0], [3600, 3000], [0, 3000]] }],
            lakes: [{ name: 'Eskilstunaån', pts: riverPoly() }],
            islands: [{ name: 'Faktoriholmarna', pts: ellipse(2752, 1556, 36, 17, flowAng(13)) }],

            parks: [
                { name: 'Fristadstorget', plaza: true, color: '#8f8b84', pts: [[2680, 1897], [2802, 1897], [2802, 1952], [2680, 1952]] },
                { name: 'Stadsparken', pts: [[2935, 1600], [3060, 1555], [3170, 1630], [3190, 1800], [3125, 1830], [3060, 1765]] },
                { name: 'Rothoffsparken', pts: [[2462, 1622], [2545, 1622], [2545, 1690], [2462, 1690]] },
                { name: 'Strömsholmen', pts: [[2630, 1612], [2700, 1612], [2705, 1660], [2632, 1662]] },
                { name: 'Fors kyrkopark', pts: [[2962, 2150], [3060, 2150], [3060, 2288], [2962, 2288]] },
                { name: 'Tuna Parks parkering', plaza: true, color: '#45474c', pts: [[840, 1952], [1080, 1952], [1080, 2008], [840, 2008]] },
                { name: 'Vilsta naturreservat', forest: true, pts: [[2300, 2700], [2905, 2780], [2840, 3000], [2300, 3000]] },
                { name: 'Skogen vid Parken Zoo', forest: true, pts: [[1330, 1480], [1760, 1470], [1790, 1790], [1700, 1812], [1350, 1812]] },
                { name: 'Stenbykullen', forest: true, pts: [[0, 1700], [560, 1750], [600, 2300], [0, 2300]] },
                { name: 'Åkrarna vid Ekeby', field: true, pts: [[600, 210], [1350, 190], [1350, 480], [700, 500]] },
                { name: 'Skogen vid ån', forest: true, pts: [[1700, 190], [1960, 200], [2080, 520], [1820, 560], [1650, 400]] },
                { name: 'Åslänten', forest: true, pts: [[2090, 260], [2250, 420], [2360, 790], [2260, 830], [2130, 520]] },
                { name: 'Ekbacken', pts: [[3240, 1350], [3400, 1340], [3400, 1440], [3240, 1450]] }
            ],

            roads: [
                { name: 'E20', w: 24, pts: [[0, 150], [700, 140], [1400, 118], [1965, 128], [2600, 142], [3150, 132], [3600, 118]] },
                { name: 'Västerleden', w: 20, pts: [[430, 145], [440, 520], [520, 1100], [640, 1650], [720, 1950], [770, 2400], [830, 3000]] },
                { name: 'Folkestaleden', w: 14, pts: [[440, 520], [130, 560]] },
                { name: 'Ekebyvägen', w: 14, pts: [[478, 800], [1000, 780], [1300, 1050]] },
                { name: 'Kungsvägen', w: 16, pts: [[520, 1100], [1300, 1050], [1900, 880]] },
                { name: 'Bolindervägen', w: 18, pts: [[2300, 1000], [1900, 880], [1600, 560], [1480, 125]] },
                { name: 'Lagersbergsvägen', w: 14, pts: [[1300, 1050], [1450, 760], [1600, 560]] },
                { name: 'Gredbyvägen', w: 16, pts: [[2390, 2412], [2390, 1880], [2400, 1600], [2380, 1250], [2300, 1000]] },
                { name: 'Folkparksvägen', w: 18, trees: true, pts: [[720, 1950], [1100, 1885], [1540, 1835], [2000, 1860], [2390, 1880]] },
                { name: 'Fröslundavägen', w: 14, pts: [[1300, 1050], [1340, 1500], [1300, 1860], [1250, 2400], [1210, 3000]] },
                { name: 'Gunborg Nymans väg', w: 12, pts: [[1100, 1885], [1100, 2150], [760, 2200]] },
                { name: 'Hagnäsvägen', w: 14, pts: [[770, 2450], [1250, 2420], [1990, 2400], [2600, 2420]] },
                { name: 'Bälsta allé', w: 12, trees: true, pts: [[1990, 1860], [1990, 2400]] },
                { name: 'Kungsgatan', w: 13, trees: true, pts: [[2390, 1960], [2700, 1960], [3076, 1960], [3205, 1960]] },
                { name: 'Drottninggatan', w: 12, pts: [[2390, 2070], [2950, 2070]] },
                { name: 'Kriebsensgatan', w: 11, pts: [[2835, 1960], [2835, 2070]] },
                { name: 'Rademachergatan', w: 12, pts: [[2660, 1960], [2652, 1850], [2646, 1720], [2640, 1600]] },
                { name: 'Järnvägsplan', w: 12, pts: [[2400, 1775], [2646, 1775]] },
                { name: 'Hamngatan', w: 13, pts: hamngatan },
                { name: 'Nybrogatan – Nybron', w: 13, pts: [[2812, 1960], [2802, 1915], [2870, 1872], [2950, 1800], [3012, 1742], [3060, 1700], [bank(9, 1, 18)[0], bank(9, 1, 18)[1]]] },
                { name: 'Strandgatan', w: 12, pts: strandgatan },
                { name: 'Portgatan', w: 14, pts: [[2580, 1600], [2620, 1520], [2690, 1440], [2780, 1400], [2900, 1372], [3000, 1322], [3135, 1292]] },
                { name: 'Kyrkogatan', w: 12, pts: [[2950, 1960], [2950, 2480]] },
                { name: 'Nygatan', w: 12, pts: [[2660, 2300], [2950, 2300], [3205, 2300], [3420, 2300]] },
                { name: 'Tunaforsgatan', w: 13, pts: [[2950, 2480], [2850, 2560], [2840, 2700], [2900, 2760], [3060, 2775], [3300, 2710], [3600, 2690]] },
                { name: 'Vasavägen', w: 14, pts: [[2700, 2070], [2660, 2300], [2560, 2550], [2450, 2750], [2350, 3000]] },
                { name: 'Köpmangatan', w: 11, pts: [[3205, 1800], [3205, 2300], [3218, 2735]] },
                { name: 'Smedjegatan', w: 10, pts: [[strandgatan[7][0], 1880], [3420, 1880]] },
                { name: 'Bruksgatan', w: 10, pts: [[3205, 2130], [3420, 2130]] },
                { name: 'Östra Storgatan', w: 12, pts: [[3205, 1800], [3330, 1700], [3600, 1665]] },
                { name: 'Tegelbruksgatan', w: 12, pts: [[3420, 1680], [3420, 2700]] },
                { name: 'Zetterbergsgatan', w: 12, pts: [[3205, 2470], [3600, 2470]] },
                { name: 'Västergatan', w: 12, pts: [[bank(9, 1, 18)[0], bank(9, 1, 18)[1]], [3110, 1500], [3150, 1292], [3180, 1185]] },
                { name: 'Mälarvägen', w: 20, pts: [[3180, 1185], [3120, 800], [3060, 420], [3030, 130]] },
                { name: 'Torshällavägen', w: 16, pts: [[3180, 1185], [2900, 1000], [2620, 720], [2440, 430], [2320, 130], [2260, 0]] },
                { name: 'Carlavägen', w: 18, pts: [[3180, 1185], [3400, 1240], [3600, 1280]] },
                { name: 'Kapellgatan', w: 12, pts: [[2900, 1000], [3600, 960]] },
                { name: 'Årbyleden', w: 14, pts: [[2440, 430], [3060, 420], [3600, 450]] }
            ],

            districts: [
                { id: 'gamla', name: 'Gamla staden', rect: [3100, 1800, 3420, 2250], h: [6, 10], fp: [2, 4], density: 1, pitched: 0.95,
                  cols: ['#a8432e', '#9e3b2a', '#b5512f', '#d9b35a', '#e6cf8f', '#efe6d2', '#8fa37a', '#c7a06a'], roofs: ['#5c3a2e', '#4a3a33', '#3f3f42', '#7a4434'] },
                { id: 'munktell', name: 'Munktellstaden', rect: [2620, 1300, 3000, 1540], h: [12, 19], fp: [6, 11], density: 0.85, pitched: 0.35,
                  cols: ['#9e3f2c', '#a84a33', '#8f3a28', '#b55a3e', '#7f3426'], roofs: ['#3a3a3e', '#4a3a33'] },
                { id: 'centrum', name: 'Centrum', rect: [2380, 1580, 3060, 2160], h: [13, 23], fp: [4, 7], density: 1, pitched: 0.25, modern: 0.2,
                  cols: ['#d9b88a', '#c9a27a', '#e3d0ac', '#b8643f', '#a54d34', '#e8dcc2', '#cfc6b8', '#9aa3ad'], roofs: ['#3e4248', '#5a3a30', '#4c5a52'] },
                { id: 'kloster', name: 'Kloster', rect: [3000, 1150, 3600, 1800], h: [11, 19], fp: [4, 7], density: 0.85, pitched: 0.35,
                  cols: ['#e3c98f', '#d8b48c', '#c97b4f', '#efe4cf', '#b98c5a', '#d6bfa4'], roofs: ['#4a5b50', '#5c3a2e', '#3e4248'] },
                { id: 'soder', name: 'Söder', rect: [3100, 2250, 3300, 3000], h: [12, 19], fp: [4, 6], density: 0.95, pitched: 0.2,
                  cols: ['#d8c9ae', '#c4ae8c', '#e3dccd', '#b5856a', '#cfae7f'], roofs: ['#3e4248', '#5a3a30'] },
                { id: 'nyfors', name: 'Nyfors', rect: [3300, 1800, 3600, 3000], h: [12, 24], fp: [4, 8], density: 0.8, pitched: 0.15, modern: 0.3,
                  cols: ['#e9e6df', '#c9c3b8', '#d8c9ae', '#a3b1bd', '#b5856a'], roofs: ['#3b3f45'] },
                { id: 'tunafors', name: 'Tunafors', rect: [2650, 2160, 3100, 3000], h: [9, 17], fp: [4, 8], density: 0.75, pitched: 0.4,
                  cols: ['#a84a33', '#c97b4f', '#e3c98f', '#d8c9ae', '#9e3f2c'], roofs: ['#3e4248', '#5c3a2e'] },
                { id: 'arby', name: 'Årby', rect: [2400, 0, 3600, 600], h: [12, 30], fp: [5, 9], density: 0.5, pitched: 0.1, modern: 0.5,
                  cols: ['#e9e6df', '#c9c3b8', '#d8c9ae', '#a3b1bd', '#b5856a', '#f2efe8'], roofs: ['#3b3f45'] },
                { id: 'norr', name: 'Norr', rect: [2400, 600, 3600, 1150], h: [7, 15], fp: [3, 6], density: 0.42, pitched: 0.75,
                  cols: ['#efe9df', '#e3c98f', '#c96f4a', '#d8d2c4', '#b5523a', '#9fb3a0'], roofs: ['#3e4248', '#5c3a2e'] },
                { id: 'gredby', name: 'Gredby', rect: [2000, 1000, 2620, 1580], h: [8, 15], fp: [6, 10], density: 0.5, pitched: 0.2, modern: 0.4,
                  cols: ['#9aa3ad', '#b8b2a6', '#c2c6cb', '#a84a33', '#8a7f72'], roofs: ['#3b3f45', '#4a4f55'] },
                { id: 'vaster', name: 'Väster', rect: [1700, 1580, 2700, 2700], h: [9, 17], fp: [4, 7], density: 0.62, pitched: 0.4,
                  cols: ['#d6b98c', '#c7a06a', '#e2cfae', '#b98c5a', '#e8dcc2', '#c97b4f'], roofs: ['#4b4f55', '#5a3a30'] },
                { id: 'lagersberg', name: 'Lagersberg', rect: [1000, 0, 2400, 1580], h: [12, 30], fp: [5, 9], density: 0.42, pitched: 0.05, modern: 0.45,
                  cols: ['#e9e6df', '#c9c3b8', '#a3b1bd', '#d4b48c', '#b5856a'], roofs: ['#3b3f45'] },
                { id: 'ekeby', name: 'Ekeby', rect: [0, 0, 1000, 1100], h: [7, 12], fp: [8, 14], density: 0.34, pitched: 0, modern: 0.85,
                  cols: ['#9aa3ad', '#c2c6cb', '#7d8790', '#d9dde2', '#b8b2a6'], roofs: ['#3b3f45'] },
                { id: 'tunapark', name: 'Tuna Park', rect: [0, 1100, 1350, 2400], h: [6, 12], fp: [8, 14], density: 0.3, pitched: 0, modern: 0.8,
                  cols: ['#9aa3ad', '#c2c6cb', '#d9dde2', '#b8b2a6', '#8fa1b3'], roofs: ['#3b3f45'] },
                { id: 'froslunda', name: 'Fröslunda', rect: [0, 2400, 2700, 3000], h: [12, 28], fp: [5, 8], density: 0.5, pitched: 0.05, modern: 0.4,
                  cols: ['#e9e6df', '#c9c3b8', '#d8c9ae', '#a3b1bd', '#c4ae8c'], roofs: ['#3b3f45'] }
            ],
            fallbackDistrict: 'vaster',

            towers: [
                { x: 3460, y: 2580, w: 18, d: 18, h: 42, col: '#d8d2c4' },
                { x: 2700, y: 300, w: 20, d: 20, h: 38, col: '#e9e6df' },
                { x: 2800, y: 330, w: 18, d: 18, h: 34, col: '#c9c3b8' },
                { x: 1180, y: 2700, w: 20, d: 20, h: 36, col: '#e9e6df' }
            ],

            landmarks: [
                { id: 'kloster', x: 3040, y: 1640, w: 74, d: 28 },
                { id: 'fors', x: 3012, y: 2215, w: 52, d: 20 },
                { id: 'rademacher', x: 2590, y: 1660, w: 76, d: 40 },
                { id: 'station', x: 2560, y: 1733, w: 130, d: 34 },
                { id: 'stadshuset', x: 2742, y: 1868, w: 72, d: 30 },
                { id: 'fontan', x: 2742, y: 1926, w: 12, d: 12 },
                { id: 'stadshotellet', x: 2900, y: 1790, w: 36, d: 30 },
                { id: 'munktell', x: 2800, y: 1440, w: 60, d: 34 },
                { id: 'arena', x: 2905, y: 1440, w: 70, d: 52 },
                { id: 'stadsmuseet', x: 2752, y: 1556, w: 30, d: 12 },
                { id: 'tunafors', x: 2935, y: 2600, w: 56, d: 70 },
                { id: 'tunavallen', x: 2088, y: 1957, w: 150, d: 104 },
                { id: 'parkenzoo', x: 1540, y: 1731, w: 200, d: 170 },
                { id: 'tunapark', x: 930, y: 2060, w: 180, d: 100 },
                { id: 'retuna', x: 250, y: 450, w: 120, d: 60 },
                { id: 'pitchers', x: 2865, y: 2008, w: 40, d: 46 }
            ],

            stops: [
                { name: 'Eskilstuna C', x: 2560, y: 1782, kind: 'station' },
                { name: 'Fristadstorget', x: 2742, y: 1955, kind: 'city' },
                { name: 'Kungsgatan', x: 2540, y: 1968, kind: 'city' },
                { name: 'Rademachersmedjorna', x: 2600, y: 1690, kind: 'sight' },
                { name: 'Stadsmuseet, Faktoriholmarna', x: 2730, y: 1625, kind: 'sight' },
                { name: 'Munktellmuseet', x: 2790, y: 1480, kind: 'sight' },
                { name: 'Munktellarenan', x: 2930, y: 1400, kind: 'event' },
                { name: 'Klosters kyrka', x: 3010, y: 1610, kind: 'sight' },
                { name: 'Stadsparken', x: 3120, y: 1760, kind: 'park' },
                { name: 'Stadshotellet', x: 2930, y: 1760, kind: 'hotel' },
                { name: 'Köpmangatan, Gamla staden', x: 3210, y: 2010, kind: 'gamla' },
                { name: 'Fors kyrka', x: 2958, y: 2215, kind: 'sight' },
                { name: 'Tunaforsgatan', x: 2850, y: 2620, kind: 'home' },
                { name: 'Tegelbruksgatan', x: 3420, y: 2420, kind: 'home' },
                { name: 'Östra Storgatan', x: 3300, y: 1700, kind: 'home' },
                { name: 'Idunplan', x: 3200, y: 1200, kind: 'home' },
                { name: 'Årby', x: 3080, y: 430, kind: 'home' },
                { name: 'Tunavallen', x: 2088, y: 1872, kind: 'event' },
                { name: 'Parken Zoo', x: 1540, y: 1826, kind: 'fun' },
                { name: 'Tuna Park', x: 930, y: 1945, kind: 'shop' },
                { name: 'ReTuna Återbruksgalleria', x: 250, y: 530, kind: 'shop' },
                { name: 'Fröslunda', x: 1250, y: 2560, kind: 'home' },
                { name: 'Väster', x: 1995, y: 2150, kind: 'home' },
                { name: 'Vilsta naturreservat', x: 2470, y: 2740, kind: 'nature' },
                { name: 'Lagersberg', x: 1440, y: 780, kind: 'home' },
                { name: "Pitcher's", x: 2842, y: 2001, kind: 'pub' },
                { name: 'Drottninggatan', x: 2780, y: 2078, kind: 'city' }
            ],

            // Flygresa: kör österut på E20 till kartkanten
            airport: { name: 'Arlanda flygplats', x: 3595, y: 118 },

            chargers: [
                { name: 'Supercharger Tuna Park', x: 1000, y: 1935, price: 3.5, race: true },
                { name: 'Supercharger Munktellstaden', x: 3010, y: 1360, price: 4.5 },
                { name: 'Supercharger ReTuna', x: 330, y: 585, price: 3 },
                { name: 'Supercharger Årby', x: 3110, y: 455, price: 4 },
                { name: 'Supercharger Nyfors', x: 3480, y: 2500, price: 3.5 },
                { name: 'Supercharger Väster', x: 2025, y: 2250, price: 4 },
                { name: 'Vilsta – nattladdning', x: 2520, y: 2690, price: 1.5 }
            ],

            chargeRace: { start: [2360, 1879] },

            hotspots: ['Fristadstorget', 'Eskilstuna C', 'Munktellarenan', 'Tunavallen', 'Tuna Park', 'Parken Zoo', 'Kungsgatan', 'Köpmangatan, Gamla staden'],

            ferryDocks: [],
            ferryRoute: [],
            boatLoops: [],
            mooredBoats: [boatRow(10, 11), boatRow(11, 12)],

            // Vägportaler med skyltar (dir = färdriktningen skylten möter)
            signs: [
                { x: 3380, y: 127, dir: [1, 0], text: 'E20  STOCKHOLM · ARLANDA  →' },
                { x: 240, y: 147, dir: [-1, 0], text: 'E20  ARBOGA · ÖREBRO  ←' },
                { x: 2290, y: 70, dir: [-0.2, -1], text: 'TORSHÄLLA  ↑' }
            ],

            // Forsar med vitt skummande vatten: [index i ån, längd i flödesriktningen]
            rapids: [[3, 26], [12, 16]]
        },

        // ---------------- Landmärken ----------------
        landmarks: {
            boxes({ byId, B }) {
                const brick = '#8f3b2a', copper = '#4f6b5c';
                // Klosters kyrka: rött tegel, långhus mot öster, två torn i väster
                let L = byId('kloster');
                {
                    const { x, y } = L;
                    B(x - 24, y - 10, 54, 20, 22, brick, copper, 3, { pitched: 9 });
                    B(x + 30, y - 7, 6, 14, 17, brick, copper, 3, { pitched: 5 });
                    B(x - 36, y - 13, 9, 9, 44, brick, copper, 3);
                    B(x - 36, y + 4, 9, 9, 44, brick, copper, 3);
                    B(x - 34, y - 4, 10, 8, 24, brick, copper, 3, { pitched: 5 });
                }
                // Fors kyrka: vitputsad medeltidskyrka med tornet i väster
                L = byId('fors');
                {
                    const { x, y } = L, white = '#ece6d8', roof = '#34363a';
                    B(x - 16, y - 8, 36, 16, 12, white, roof, 3, { pitched: 7 });
                    B(x + 20, y - 6, 6, 12, 10, white, roof, 3, { pitched: 4 });
                    B(x - 26, y - 6, 11, 12, 27, white, roof, 3);
                }
                // Rademachersmedjorna: två rader små röda smedjor från 1600-talet
                L = byId('rademacher');
                for (let i = 0; i < 6; i++) {
                    B(L.x - 37 + i * 12.6, L.y - 19, 10, 9, 4.2, '#8e2b1f', '#2f2a28', 3, { pitched: 3.2 });
                    B(L.x - 37 + i * 12.6, L.y + 9, 10, 9, 4.2, '#8e2b1f', '#2f2a28', 3, { pitched: 3.2 });
                }
                // Eskilstuna C
                L = byId('station');
                B(L.x - 24, L.y + 3, 48, 13, 11, '#d9c08f', '#4a4f55', 2, { pitched: 4 });
                B(L.x - 32, L.y + 5, 8, 10, 8, '#d9c08f', '#4a4f55', 2);
                B(L.x + 24, L.y + 5, 8, 10, 8, '#d9c08f', '#4a4f55', 2);
                // Stadshuset vid Fristadstorget
                L = byId('stadshuset');
                B(L.x - 36, L.y - 15, 72, 28, 17, '#c8a37a', '#3e4248', 2);
                B(L.x - 12, L.y + 9, 24, 6, 20, '#c8a37a', '#3e4248', 2);
                // Stadshotellet
                L = byId('stadshotellet');
                B(L.x - 18, L.y - 15, 36, 30, 20, '#e6d8b8', '#3f4a52', 2, { pitched: 5 });
                // Munktellmuseet och Munktellarenan
                L = byId('munktell');
                B(L.x - 30, L.y - 17, 60, 34, 12, '#9a3c2a', '#3a3a3e', 2, { pitched: 6 });
                L = byId('arena');
                B(L.x - 35, L.y - 26, 70, 52, 17, '#8f3b2a', '#3b3f45', 3, { pitched: 5 });
                // Stadsmuseet i gamla gevärsfaktoriet på Faktoriholmarna
                L = byId('stadsmuseet');
                B(L.x - 15, L.y - 6, 30, 12, 11, '#d8b66a', '#7a3b2e', 2, { pitched: 4 });
                // Tunafors fabriker och kraftstation
                L = byId('tunafors');
                B(L.x - 28, L.y - 35, 30, 70, 14, '#9e3f2c', '#3a3a3e', 0);
                B(L.x + 6, L.y - 18, 20, 28, 10, '#a84a33', '#3a3a3e', 3, { pitched: 4 });
                // Tuna Park och ReTuna
                L = byId('tunapark');
                B(L.x - 90, L.y - 44, 180, 94, 13, '#cfd3d8', '#3b3f45', 3);
                B(L.x - 18, L.y - 50, 36, 8, 15, '#8fa1b3', '#3b3f45', 1);
                L = byId('retuna');
                B(L.x - 60, L.y - 30, 120, 60, 9, '#b7c2a4', '#3e4248', 3);
                // Pitcher's – puben på Kriebsensgatan
                L = byId('pitchers');
                B(L.x - 5, L.y - 23, 25, 26, 11, '#2e3b2f', '#33302d', 0);
            },

            build({ scene, map, byId, Y, lam, add, gold, nightMats, anim, U }) {
                const WY = MT.WATER_Y;
                const sign = (text, x, y, z, ry, w, h, bg, color = '#fff') => {
                    const tex = U.textTexture(text, { w: 1024, h: Math.round((1024 * h) / w), bg, color, font: '800 ' + Math.round((1024 * h) / w * 0.62) + 'px Barlow, Arial' });
                    const face = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
                    face.userData.night = new THREE.Color(0xffffff); nightMats.push(face);
                    const side = lam(bg);
                    return add(new THREE.BoxGeometry(w, h, 0.3), [side, side, side, side, face, face], x, y, z, ry);
                };
                const flood = (w, h, d, x, y, z, col, k) => {
                    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
                    m.position.set(x, y, z);
                    scene.add(m);
                    anim.push({ night: (n) => (m.material.opacity = n * k) });
                };

                // ---- Klosters kyrka: tornhuvar med förgyllda kulor ----
                let L = byId('kloster');
                {
                    const cu = lam('#5f8f72'), brick = lam('#8f3b2a');
                    for (const dz of [-8.5, 8.5]) {
                        const tx = L.x - 31.5, tz = L.y + dz;
                        add(new THREE.BoxGeometry(6.4, 5, 6.4), brick, tx, Y + 46.5, tz);
                        const spire = add(new THREE.ConeGeometry(4.2, 9, 4), cu, tx, Y + 53.5, tz, Math.PI / 4);
                        spire.scale.set(1, 1, 1);
                        add(new THREE.SphereGeometry(1.6, 12, 8), gold, tx, Y + 59.6, tz);
                        add(new THREE.BoxGeometry(0.25, 2.2, 0.25), gold, tx, Y + 62, tz);
                    }
                    // rosettfönster och port mot väster
                    add(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 16), lam('#2a2f45', '#ffbe66'), L.x - 39.2, Y + 17, L.y, 0).rotation.z = Math.PI / 2;
                    add(new THREE.BoxGeometry(0.4, 6, 3.6), lam('#3a2a20'), L.x - 39.2, Y + 3, L.y);
                    flood(80, 64, 32, L.x - 2, Y + 32, L.y, 0xffb070, 0.07);
                }

                // ---- Fors kyrka: barockspira från 1676 ----
                L = byId('fors');
                {
                    const dark = lam('#2f3033'), tx = L.x - 20.5, tz = L.y;
                    add(new THREE.BoxGeometry(9, 3, 9), dark, tx, Y + 28.5, tz);
                    add(new THREE.CylinderGeometry(2.6, 4.2, 5, 8), dark, tx, Y + 32.5, tz);
                    add(new THREE.SphereGeometry(2.6, 10, 8), dark, tx, Y + 35.5, tz);
                    add(new THREE.ConeGeometry(1.8, 14, 8), dark, tx, Y + 44, tz);
                    add(new THREE.SphereGeometry(0.7, 8, 6), gold, tx, Y + 51.4, tz);
                    add(new THREE.BoxGeometry(0.2, 1.8, 0.2), gold, tx, Y + 52.8, tz);
                    flood(14, 54, 14, tx, Y + 27, tz, 0xffc890, 0.08);
                }

                // ---- Rademachersmedjorna: skorstenar och glödande smedjor ----
                L = byId('rademacher');
                {
                    const sootMat = lam('#3b3533'), glow = lam('#3a1c10', '#ff8a2a'), white = lam('#efe9dc');
                    for (let i = 0; i < 6; i++) {
                        for (const row of [-14.5, 13.5]) {
                            const hx = L.x - 32 + i * 12.6;
                            add(new THREE.BoxGeometry(1.1, 3, 1.1), sootMat, hx + 2.5, Y + 7.6, L.y + row);
                            add(new THREE.BoxGeometry(1.6, 2.2, 0.15), glow, hx - 1.5, Y + 1.3, L.y + row + (row < 0 ? 4.6 : -4.6));
                            add(new THREE.BoxGeometry(1.0, 2.0, 0.15), white, hx + 2.2, Y + 1.1, L.y + row + (row < 0 ? 4.6 : -4.6));
                        }
                    }
                    sign('RADEMACHERSMEDJORNA', L.x, Y + 3.2, L.y + 21, 0, 11, 1.1, '#5a1d14');
                }

                // ---- Eskilstuna C: plattform, tak, spår och ett regionaltåg ----
                L = byId('station');
                {
                    const rail = lam('#5a5148'), steel = lam('#7e848a'), conc = lam('#a9a59c');
                    add(new THREE.BoxGeometry(126, 0.9, 6), conc, L.x, Y + 0.45, L.y - 2);
                    for (const tz of [-9, -15]) for (const dz of [-0.75, 0.75]) add(new THREE.BoxGeometry(130, 0.18, 0.15), rail, L.x, Y + 0.12, L.y + tz + dz);
                    add(new THREE.BoxGeometry(100, 0.35, 8), lam('#3f454c'), L.x, Y + 5.2, L.y - 2.5);
                    for (let k = -4; k <= 4; k++) add(new THREE.BoxGeometry(0.3, 4.6, 0.3), steel, L.x + k * 11.5, Y + 2.9, L.y - 2.5);
                    // tåget
                    const red = lam('#b8282e'), white = lam('#f2f2ee'), glass = lam('#1b2430', '#ffe2a8');
                    for (let c = 0; c < 3; c++) {
                        const cx = L.x - 30 + c * 25.6;
                        add(new THREE.BoxGeometry(25, 2.2, 3.1), red, cx, Y + 1.7, L.y - 9);
                        add(new THREE.BoxGeometry(25, 1.4, 3.1), white, cx, Y + 3.5, L.y - 9);
                        add(new THREE.BoxGeometry(23, 0.9, 3.16), glass, cx, Y + 3.45, L.y - 9);
                        add(new THREE.BoxGeometry(25, 0.5, 2.8), lam('#4b4f55'), cx, Y + 4.45, L.y - 9);
                    }
                    sign('ESKILSTUNA C', L.x, Y + 9.5, L.y + 16.2, 0, 14, 1.8, '#1d3557');
                }

                // ---- Fristadstorget: fontän med vattenstrålar ----
                L = byId('fontan');
                {
                    const granite = lam('#8b8781');
                    add(new THREE.CylinderGeometry(5.6, 5.9, 0.9, 28), granite, L.x, Y + 0.45, L.y);
                    const water = new THREE.MeshPhongMaterial({ color: 0x6fa8c8, transparent: true, opacity: 0.85, shininess: 90 });
                    add(new THREE.CylinderGeometry(5.1, 5.1, 0.2, 28), water, L.x, Y + 0.8, L.y);
                    add(new THREE.CylinderGeometry(0.9, 1.3, 3.2, 12), granite, L.x, Y + 2.2, L.y);
                    const jetMat = new THREE.MeshBasicMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.55, depthWrite: false });
                    const jets = [];
                    for (let k = 0; k < 8; k++) {
                        const a = (k / 8) * Math.PI * 2;
                        const j = add(new THREE.ConeGeometry(0.22, 3.2, 6), jetMat, L.x + Math.cos(a) * 2.6, Y + 2.4, L.y + Math.sin(a) * 2.6);
                        j.rotation.z = Math.cos(a) * 0.45; j.rotation.x = -Math.sin(a) * 0.45;
                        jets.push(j);
                    }
                    const mid = add(new THREE.ConeGeometry(0.35, 5, 8), jetMat, L.x, Y + 5.5, L.y);
                    anim.push({ t: (t) => { const s = 0.9 + Math.sin(t * 3.1) * 0.1; mid.scale.y = s; for (const j of jets) j.scale.y = 0.85 + Math.sin(t * 4 + j.position.x) * 0.15; } });
                }

                // ---- Stadshotellet: skylt ----
                L = byId('stadshotellet');
                sign('STADSHOTELLET', L.x, Y + 17.2, L.y - 15.3, 0, 13, 1.4, '#2a2622', '#f1d38a');

                // ---- Munktellstaden: skorsten och skyltar ----
                L = byId('munktell');
                {
                    const b = lam('#8a3626');
                    add(new THREE.CylinderGeometry(1.5, 2.4, 46, 12), b, L.x + 24, Y + 23, L.y - 10);
                    add(new THREE.CylinderGeometry(1.7, 1.7, 1.4, 12), lam('#e9e4d8'), L.x + 24, Y + 40, L.y - 10);
                    sign('MUNKTELLMUSEET', L.x - 6, Y + 9.5, L.y + 17.3, 0, 16, 1.6, '#5a1d14');
                }
                L = byId('arena');
                sign('MUNKTELLARENAN', L.x, Y + 13.5, L.y + 26.3, 0, 22, 2.2, '#1d1f24', '#ffd400');

                // ---- Tunafors: kraftstationens skorsten och dammluckor ----
                L = byId('tunafors');
                add(new THREE.CylinderGeometry(1.2, 1.9, 34, 10), lam('#8a3626'), L.x - 18, Y + 17, L.y + 26);

                // ---- Forsar: damm och vitt skummande vatten ----
                {
                    const c = document.createElement('canvas');
                    c.width = 64; c.height = 256;
                    const g = c.getContext('2d');
                    g.fillStyle = 'rgba(255,255,255,0)'; g.fillRect(0, 0, 64, 256);
                    const rr = U.rng(3);
                    for (let k = 0; k < 120; k++) {
                        g.fillStyle = 'rgba(255,255,255,' + (0.35 + rr() * 0.6).toFixed(2) + ')';
                        g.fillRect(rr() * 64, rr() * 256, 1 + rr() * 3, 6 + rr() * 26);
                    }
                    const tex = new THREE.CanvasTexture(c);
                    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
                    const foam = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false });
                    const weir = lam('#9b9890');
                    for (const [i, len] of map.rapids || []) {
                        const c0 = RIVER[i], [dx, dy] = dirAt(i), w = c0[2] * 2;
                        const ang = -Math.atan2(dy, dx);
                        const p = new THREE.Mesh(new THREE.PlaneGeometry(len, w), foam);
                        p.rotation.x = -Math.PI / 2; p.rotation.z = ang;
                        p.position.set(c0[0] + dx * len * 0.5, WY + 0.12, c0[1] + dy * len * 0.5);
                        scene.add(p);
                        add(new THREE.BoxGeometry(2, 1.6, w), weir, c0[0], WY + 0.5, c0[1], ang);
                    }
                    tex.repeat.set(2, 1);
                    anim.push({ dt: (dt) => { tex.offset.x -= dt * 0.9; } });
                }

                // ---- Tunavallen ----
                L = byId('tunavallen');
                {
                    const pc = document.createElement('canvas');
                    pc.width = 512; pc.height = 330;
                    const g = pc.getContext('2d');
                    for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? '#3f7d3a' : '#468a40'; g.fillRect((k * 512) / 12, 0, 512 / 12 + 1, 330); }
                    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3;
                    g.strokeRect(8, 8, 496, 314); g.beginPath(); g.moveTo(256, 8); g.lineTo(256, 322); g.stroke();
                    g.beginPath(); g.arc(256, 165, 46, 0, Math.PI * 2); g.stroke();
                    g.strokeRect(8, 95, 70, 140); g.strokeRect(434, 95, 70, 140);
                    const ptex = new THREE.CanvasTexture(pc);
                    const pmat = new THREE.MeshLambertMaterial({ map: ptex, emissiveMap: ptex, emissive: 0x000000 });
                    pmat.userData.night = new THREE.Color(0x9a9a90); nightMats.push(pmat);
                    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(96, 62), pmat);
                    pitch.rotation.x = -Math.PI / 2;
                    pitch.position.set(L.x, Y + 0.06, L.y);
                    scene.add(pitch);
                    const seat = lam('#9a2530'), conc = lam('#a7a49d'), roof = lam('#3b3f45');
                    for (const s of [-1, 1]) {
                        add(new THREE.BoxGeometry(104, 9, 14), seat, L.x, Y + 4.5, L.y + s * 41);
                        add(new THREE.BoxGeometry(106, 0.8, 18), roof, L.x, Y + 13, L.y + s * 43);
                        add(new THREE.BoxGeometry(14, 5, 56), conc, L.x + s * 58, Y + 2.5, L.y);
                    }
                    const heads = [];
                    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
                        const mx = L.x + sx * 66, mz = L.y + sz * 44;
                        add(new THREE.CylinderGeometry(0.45, 0.7, 34, 6), lam('#8a8f94'), mx, Y + 17, mz);
                        add(new THREE.BoxGeometry(5, 3, 1), lam('#2a2d31', '#fff8e0'), mx, Y + 34, mz, Math.atan2(sz, sx));
                        heads.push(mx, Y + 34, mz);
                    }
                    const hg = new THREE.BufferGeometry();
                    hg.setAttribute('position', new THREE.Float32BufferAttribute(heads, 3));
                    const hm = new THREE.PointsMaterial({ size: 16, color: 0xfff4d6, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                    const hp = new THREE.Points(hg, hm);
                    hp.frustumCulled = false;
                    scene.add(hp);
                    anim.push({ night: (n) => (hm.opacity = n * 0.9) });
                    sign('TUNAVALLEN', L.x, Y + 15.5, L.y + 52.2, 0, 20, 2.2, '#7a1f24');
                }

                // ---- Parken Zoo ----
                L = byId('parkenzoo');
                {
                    const gx = L.x, gz = L.y;
                    const rng = U.rng(66);
                    const bulbs = [], bcol = [];
                    const bulb = (x, y, z, c) => { bulbs.push(x, y, z); const cc = new THREE.Color(c); bcol.push(cc.r, cc.g, cc.b); };
                    const palette = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff'];
                    // entréportal mot Folkparksvägen
                    const gate = lam('#2f6b45');
                    const gy = gz + 82;
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(2.2, 9, 2.2), gate, gx + s * 11, Y + 4.5, gy);
                    add(new THREE.BoxGeometry(26, 2.6, 2.4), gate, gx, Y + 9.8, gy);
                    sign('PARKEN ZOO', gx, Y + 9.8, gy + 1.3, 0, 20, 2.4, '#2f6b45', '#ffe066');
                    for (let k = 0; k <= 12; k++) bulb(gx - 12 + k * 2, Y + 11.3, gy + 1.4, palette[k % palette.length]);
                    // träd, damm och hägn inne i parken
                    const pine = new THREE.ConeGeometry(2.4, 8.5, 7), trunk = new THREE.CylinderGeometry(0.25, 0.35, 2.4, 5);
                    const pineMat = lam('#24452c'), trunkMat = lam('#4a3a2e');
                    for (let k = 0; k < 46; k++) {
                        const tx = gx - 95 + rng() * 190, tz = gz - 84 + rng() * 150;
                        if (Math.abs(tx - gx) < 18 && tz > gz + 40) continue;
                        if (Math.hypot(tx - (gx - 45), (tz - (gz - 25)) * 1.8) < 42 || Math.hypot(tx - (gx + 40), tz - (gz + 20)) < 14 || (tx > gx + 5 && tx < gx + 60 && tz > gz - 55 && tz < gz - 10)) continue;
                        const sc = 0.8 + rng() * 0.6;
                        const tr = add(trunk, trunkMat, tx, Y + 1.2 * sc, tz); tr.scale.setScalar(sc);
                        const pn = add(pine, pineMat, tx, Y + 6.2 * sc, tz); pn.scale.setScalar(sc);
                    }
                    const pond = new THREE.Mesh(new THREE.CircleGeometry(13, 28), new THREE.MeshPhongMaterial({ color: 0x3c6e8f, shininess: 80 }));
                    pond.rotation.x = -Math.PI / 2; pond.position.set(gx - 20, Y + 0.08, gz + 30);
                    scene.add(pond);
                    const fence = lam('#6b4b33');
                    for (const [fx, fz, fw, fd] of [[gx + 32, gz - 32, 56, 46], [gx - 75, gz + 40, 30, 30]]) {
                        add(new THREE.BoxGeometry(fw, 1.3, 0.25), fence, fx, Y + 0.65, fz - fd / 2);
                        add(new THREE.BoxGeometry(fw, 1.3, 0.25), fence, fx, Y + 0.65, fz + fd / 2);
                        add(new THREE.BoxGeometry(0.25, 1.3, fd), fence, fx - fw / 2, Y + 0.65, fz);
                        add(new THREE.BoxGeometry(0.25, 1.3, fd), fence, fx + fw / 2, Y + 0.65, fz);
                    }
                    // elefanter i hägnet till vänster
                    const grey = lam('#7d7f82');
                    for (const [ex, ez, ry] of [[gx - 80, gz + 36, 0.3], [gx - 70, gz + 46, 2.2]]) {
                        const el = new THREE.Group(); el.position.set(ex, Y, ez); el.rotation.y = ry; scene.add(el);
                        const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 2.4), grey); body.position.y = 3.2; el.add(body);
                        const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.8), grey); head.position.set(2.6, 3.6, 0); el.add(head);
                        const trunkE = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), grey); trunkE.position.set(3.3, 2.3, 0); trunkE.rotation.z = 0.25; el.add(trunkE);
                        for (const sz of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 1.4), grey); ear.position.set(2.1, 3.8, sz * 1.3); el.add(ear); }
                        for (const [lx, lz] of [[-1.4, -0.8], [-1.4, 0.8], [1.4, -0.8], [1.4, 0.8]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2, 0.8), grey); leg.position.set(lx, 1, lz); el.add(leg); }
                    }
                    // kiosker
                    for (let k = 0; k < 5; k++) {
                        const w = 6 + rng() * 5;
                        add(new THREE.BoxGeometry(w, 3.6, 5), lam(U.pick(rng, ['#e85d75', '#f4d35e', '#5fb49c', '#f0efe9', '#4a7fb5'])), gx - 50 + k * 22, Y + 1.8, gz + 52);
                    }
                    // berg-och-dalbana
                    const pts = [];
                    for (let k = 0; k < 20; k++) {
                        const a = (k / 20) * Math.PI * 2;
                        pts.push(new THREE.Vector3(gx - 45 + Math.cos(a) * 34, Y + 6 + Math.abs(Math.sin(a * 2)) * 11 + (k % 4 === 0 ? 4 : 0), gz - 25 + Math.sin(a) * 18));
                    }
                    const curve = new THREE.CatmullRomCurve3(pts, true);
                    add(new THREE.TubeGeometry(curve, 140, 0.5, 6, true), lam('#2e8b57'), 0, 0, 0);
                    for (let k = 0; k < 20; k += 2) { const p = pts[k]; add(new THREE.CylinderGeometry(0.22, 0.22, p.y - Y, 4), lam('#7f8c8d'), p.x, (p.y + Y) / 2, p.z); }
                    for (let k = 0; k < 70; k++) { const p = curve.getPoint(k / 70); bulb(p.x, p.y + 0.6, p.z, palette[k % palette.length]); }
                    const train = add(new THREE.BoxGeometry(5, 1.4, 1.8), lam('#ffd166'), 0, 0, 0);
                    let ct = 0;
                    anim.push({ dt: (dt) => { ct = (ct + dt * 0.06) % 1; const p = curve.getPoint(ct), q = curve.getPoint((ct + 0.01) % 1); train.position.set(p.x, p.y + 1, p.z); train.lookAt(q.x, q.y + 1, q.z); train.rotateY(Math.PI / 2); } });
                    // karusell
                    const car = new THREE.Group();
                    car.position.set(gx + 40, Y, gz + 20);
                    scene.add(car);
                    const base = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.8, 24), lam('#f0efe9')); base.position.y = 0.4; car.add(base);
                    const roofC = document.createElement('canvas'); roofC.width = 256; roofC.height = 16;
                    const rg = roofC.getContext('2d');
                    for (let k = 0; k < 16; k++) { rg.fillStyle = k % 2 ? '#e63946' : '#f1faee'; rg.fillRect(k * 16, 0, 16, 16); }
                    const cone = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4, 16), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(roofC) })); cone.position.y = 7.6; car.add(cone);
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 6, 8), gold); pole.position.y = 3.6; car.add(pole);
                    for (let k = 0; k < 8; k++) {
                        const a = (k / 8) * Math.PI * 2;
                        const horse = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.6), lam(palette[k % 5]));
                        horse.position.set(Math.cos(a) * 6, 2.2, Math.sin(a) * 6); horse.rotation.y = -a;
                        car.add(horse);
                        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 4), gold); rod.position.set(Math.cos(a) * 6, 3.2, Math.sin(a) * 6); car.add(rod);
                        bulb(gx + 40 + Math.cos(a) * 8.4, Y + 5.6, gz + 20 + Math.sin(a) * 8.4, palette[k % 6]);
                    }
                    anim.push({ dt: (dt) => { car.rotation.y += dt * 0.5; } });
                    // giraffer
                    const giraffeTex = (() => {
                        const c = document.createElement('canvas'); c.width = c.height = 64;
                        const g = c.getContext('2d'); g.fillStyle = '#e2b45a'; g.fillRect(0, 0, 64, 64);
                        g.fillStyle = '#8a5a2b'; const r2 = U.rng(8);
                        for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(r2() * 64, r2() * 64, 4 + r2() * 4, 0, Math.PI * 2); g.fill(); }
                        return new THREE.CanvasTexture(c);
                    })();
                    const gm = new THREE.MeshLambertMaterial({ map: giraffeTex });
                    const necks = [];
                    for (const [ox, oz, ry] of [[22, -40, 0.4], [34, -28, 2.6], [46, -44, 1.2]]) {
                        const gr = new THREE.Group();
                        gr.position.set(gx + ox, Y, gz + oz); gr.rotation.y = ry; gr.scale.setScalar(1.5);
                        scene.add(gr);
                        const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 1.1), gm); body.position.y = 3.1; gr.add(body);
                        for (const [lx, lz] of [[-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 0.28), gm); leg.position.set(lx, 1.3, lz); gr.add(leg); }
                        const neck = new THREE.Group(); neck.position.set(1.1, 3.4, 0); gr.add(neck);
                        const nm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.4, 0.5), gm); nm.position.y = 1.7; neck.add(nm);
                        const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), gm); head.position.set(0.35, 3.5, 0); neck.add(head);
                        neck.rotation.z = -0.3;
                        necks.push(neck);
                    }
                    anim.push({ t: (t) => necks.forEach((n, i) => (n.rotation.z = -0.3 + Math.sin(t * 0.7 + i * 2) * 0.12)) });
                    // lampor
                    const bg = new THREE.BufferGeometry();
                    bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
                    bg.setAttribute('color', new THREE.Float32BufferAttribute(bcol, 3));
                    const bm = new THREE.PointsMaterial({ size: 2.4, vertexColors: true, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                    const bp = new THREE.Points(bg, bm);
                    bp.frustumCulled = false;
                    scene.add(bp);
                    anim.push({ night: (n) => (bm.opacity = 0.2 + n * 0.8), t: (t) => (bm.size = 2.2 + Math.sin(t * 6) * 0.35) });
                }

                // ---- Tuna Park och ReTuna: skyltar ----
                L = byId('tunapark');
                sign('TUNA PARK', L.x, Y + 11, L.y - 54.2, 0, 24, 3.2, '#0f4c81');
                L = byId('retuna');
                sign('ReTuna  ÅTERBRUKSGALLERIA', L.x, Y + 7.5, L.y + 30.2, 0, 30, 2.4, '#2e7d32');

                // ---- Pitcher's: skylt, varma fönster och terrassvärmare ----
                L = byId('pitchers');
                {
                    const fx = L.x - 5.2, mx = L.x + 7.5, cz = L.y - 10, sz = L.y + 3.2;
                    sign("PITCHER'S", fx, Y + 5.6, cz, Math.PI / 2, 12, 1.8, '#1f2a20', '#f3c14b');
                    sign("PITCHER'S", mx, Y + 6.2, sz, 0, 14, 2.1, '#1f2a20', '#f3c14b');
                    sign("PITCHER'S", mx, Y + 13.4, L.y - 10, Math.PI / 2, 16, 2.6, '#1f2a20', '#f3c14b');
                    const warm = lam('#3a2412', '#ffb35c');
                    for (const dz of [-10, -5, 5, 9]) add(new THREE.BoxGeometry(0.2, 2.2, 3.2), warm, fx - 0.05, Y + 1.8, cz + dz);
                    for (const dx of [-8, -3, 3, 8]) add(new THREE.BoxGeometry(3.2, 2.2, 0.2), warm, mx + dx, Y + 1.8, sz + 0.05);
                    add(new THREE.BoxGeometry(0.2, 2.6, 2.2), lam('#2a1a10', '#ffcf8a'), fx - 0.05, Y + 1.3, cz);
                    add(new THREE.BoxGeometry(0.9, 0.12, 8), lam('#4a2a18'), fx - 0.7, Y + 3.1, cz);
                    // uteservering med räcke och terrassvärmare
                    const rail = lam('#3b2a1c');
                    add(new THREE.BoxGeometry(30, 1, 0.15), rail, L.x + 3, Y + 0.5, L.y + 22);
                    add(new THREE.BoxGeometry(0.15, 1, 18), rail, L.x + 18.5, Y + 0.5, L.y + 13);
                    const heatPos = [];
                    for (const [hx, hz] of [[-2, 10], [10, 10], [-2, 19], [10, 19]]) {
                        add(new THREE.CylinderGeometry(0.08, 0.2, 2.3, 6), lam('#6a6f75'), L.x + hx, Y + 1.15, L.y + hz);
                        add(new THREE.CylinderGeometry(0.55, 0.2, 0.25, 10), lam('#3a2412', '#ff7a2a'), L.x + hx, Y + 2.4, L.y + hz);
                        heatPos.push(L.x + hx, Y + 2.3, L.y + hz);
                    }
                    const hg = new THREE.BufferGeometry();
                    hg.setAttribute('position', new THREE.Float32BufferAttribute(heatPos, 3));
                    const hm = new THREE.PointsMaterial({ size: 5, color: 0xff8a3a, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                    const hp = new THREE.Points(hg, hm); hp.frustumCulled = false; scene.add(hp);
                    anim.push({ night: (n) => (hm.opacity = 0.25 + n * 0.75) });
                }
            }
        }
    };
})();
