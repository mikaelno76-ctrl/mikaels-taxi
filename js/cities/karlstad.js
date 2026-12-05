// ============================================================================
// CITIES/KARLSTAD.JS – Karlstad i miniatyr (första utkastet)
// Klarälven som delar sig vid Sandgrundsudden, Tingvallaön med Stora torget,
// Domkyrkan och Rådhuset, Östra bron (Sveriges längsta stenvalvsbro),
// Sola i Kallsta vid Stadshotellet, Inre hamn med Löfbergs kaffeskrapa,
// Mariebergsskogen, Löfbergs Arena, universitetet, Bergvik och Vänern.
// Lägena bygger på riktiga koordinater men kartan är förenklad och lite
// ihoptryckt (skala ca 3:4 i centrum, mer i ytterkanterna).
// Koordinater i meter. x = öster, y = söder (y växer nedåt som på en karta).
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
    // ---------- Klarälven: [x, y, halv bredd] längs mittlinjen, i flödesriktningen ----------
    const MAIN = [[2085, -20, 50], [2060, 200, 50], [2030, 420, 50], [1995, 640, 50], [1980, 820, 50], [1985, 1000, 48], [1995, 1140, 48], [1998, 1200, 46]];
    // Västra älvgrenen: västerut norr om centrum, sedan söderut förbi Klara och Mariebergsskogen
    const WEST = [[1998, 1200, 36], [1940, 1240, 36], [1840, 1270, 36], [1700, 1292, 36], [1540, 1325, 36], [1390, 1385, 36], [1265, 1470, 36],
        [1175, 1570, 36], [1120, 1690, 36], [1095, 1830, 36], [1090, 1990, 38], [1075, 2160, 40], [1040, 2330, 44], [1000, 2480, 50], [960, 2620, 60]];
    // Östra älvgrenen: sydost förbi Tingvalla, under Östra bron, runt Gubbholmen ut i Vänern
    const EAST = [[1998, 1200, 34], [2060, 1250, 34], [2160, 1310, 34], [2290, 1375, 36], [2410, 1440, 40], [2490, 1510, 44], [2530, 1590, 44],
        [2555, 1690, 40], [2570, 1800, 38], [2585, 1920, 38], [2610, 2060, 40], [2650, 2200, 44], [2690, 2340, 54], [2720, 2480, 60], [2740, 2620, 64]];

    const dirOf = (P, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        return [dx / L, dy / L];
    };
    const ribbon = (P) => {
        const L = [], R = [];
        P.forEach((c, i) => {
            const [dx, dy] = dirOf(P, i);
            L.push([Math.round(c[0] - dy * c[2]), Math.round(c[1] + dx * c[2])]);
            R.push([Math.round(c[0] + dy * c[2]), Math.round(c[1] - dx * c[2])]);
        });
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
    const inPoly = (x, y, P) => {
        let c = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
            const [xi, yi] = P[i], [xj, yj] = P[j];
            if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
        }
        return c;
    };

    const EAST_POLY = ribbon(EAST);
    const gubbAng = Math.atan2(EAST[13][1] - EAST[11][1], EAST[13][0] - EAST[11][0]);

    // Östra bron: gatan och var den går över vattnet (räknas ut från ån)
    const OSTRA_BRON = [[2425, 1560], [2700, 1567]];
    const bronSpan = (() => {
        const [[ax, ay], [bx, by]] = OSTRA_BRON, L = Math.hypot(bx - ax, by - ay);
        let a = -1, b = -1;
        for (let s = 0; s <= L; s += 1) {
            const x = ax + ((bx - ax) * s) / L, y = ay + ((by - ay) * s) / L;
            if (inPoly(x, y, EAST_POLY)) { if (a < 0) a = s; b = s; }
        }
        return { a, b, L, ang: Math.atan2(by - ay, bx - ax) };
    })();

    MT.CITIES.karlstad = {
        id: 'karlstad',
        name: 'Karlstad',
        title: 'KARLSTAD',
        tagline: 'Klarälven, Stora torget, Östra bron och Löfbergs Arena',

        start: {
            pos: { x: 1790, y: 1735, angle: 0 },         // taxikön på Järnvägsgatan, Karlstad C
            area: 'Karlstad C',
            toast: 'Passet har börjat vid taxikön på Karlstad C. Det luktar nyrostat kaffe från Inre hamn.',
            intro: { x: 2050, y: 1480, r: 560 }
        },
        bells: { x: 2160, y: 1505 },                    // Domkyrkans klockor slår varje hel timme
        cityDistricts: ['Tingvallastaden'],
        loading: { water: 'Fyller Klarälven och Vänern…', landmarks: 'Bygger Domkyrkan, Östra bron och Löfbergs Arena…' },

        // Flygresan: kör E18 västerut (kartkanten) mot Karlstad Airport
        airport: {
            name: 'Karlstad Airport', badge: 'Flyget', fare: 495,
            box: [-200, 1460, 40, 1660],
            fade: 'E18 västerut mot Karlstad Airport…\n35 minuter senare',
            hours: 0.6, km: 34, battery: 7,
            back: { x: 90, y: 1551, h: 0 },
            backToast: 'Tillbaka på E18 vid Bergvik. Flygresan gav 3,4 mil på mätaren!'
        },

        chargeRace: {
            title: 'Laddracet till Bergvik',
            fade: 'Laddkön på E18 vid Våxnäs\nFörst till Supercharger Bergvik laddar billigast',
            arch: 'START · LADDRACET TILL BERGVIK',
            signs: [{ x: 900, y: 1170, road: [1100, 1010, 700, 1330], text: 'E18  BERGVIK · OSLO', bg: '#1f5fbf' }]
        },
        racers: ['Bolt-ligan', 'Solstadens Ekipage', 'Klarälvs-Kurir', 'Laddkö-Lasse', 'Nattugglan Taxi', 'Färjestads-Fräsen', 'Snabba Svennes Limo'],
        rivals: ['Bolt-ligan', 'Solstadens Ekipage', 'Klarälvs-Kurir'],

        words: { stad: 'Karlstad', fint: 'Sommarro', folkligt: 'Kronoparken' },

        adSites: [
            { road: 'E18', t: 0.45, side: 1 },
            { road: 'Ullebergsleden', t: 0.45, side: 1 },
            { road: 'Norra infarten', t: 0.35, side: 1 },
            { road: 'Östra infarten', t: 0.5, side: -1 },
            { road: 'Tingvallagatan', t: 0.3, side: 1 },
            { road: 'Drottninggatan', t: 0.62, side: -1 },
            { road: 'Tormestadsvägen', t: 0.5, side: 1 },
            { road: 'Välsviksleden', t: 0.4, side: 1 }
        ],

        quotes: {
            generic: [
                'Wow, falkvingedörrar! Sånt ser man inte varje dag i Kallsta.',
                'Är det du som är Micke från Stockholm? Välkommen till Solstaden!',
                'Karlstad har flest soltimmar i Sverige. Det säger vi i alla fall. Varje år.',
                'Har bilen gått 43 000 mil? Det är ju till Kristinehamn och tillbaka en miljon gånger.',
                'Kan du köra över Östra bron? Den är längst i Sverige och jag vill känna mig lite stor.',
                'Känner du doften? Det är Löfbergs. Hela stan luktar frukost.',
                'Jag har betygsatt alla förare i Värmland. Du ligger bra till.',
                'Har du laddsladd till en telefon från 2014?',
                'Min farfar flottade timmer på Klarälven. Han hade älskat den här bilen. Den flyter väl inte?',
                'Man säger inte Karlstad här. Man säger Kallsta. Och man säger det glatt.',
                'Jag tar en femma om du kör som i en reklamfilm.'
            ],
            station: [
                'Centralen, tack! Tåget till Stockholm går om tolv minuter.',
                'Jag ska till Oslo. Tåget är långsamt, men utsikten är gratis.',
                'Om jag missar tåget får du skjutsa mig till Kristinehamn.'
            ],
            from_station: [
                'Äntligen hemma i Kallsta! Det var trångt på tåget som i en sillburk.',
                'Jag kom med tåget från Göteborg. Här skiner ju solen! Nej förresten, det är gatlyktorna.'
            ],
            sight: [
                'Är det där Domkyrkan? Den klarade stadsbranden 1865. Det gjorde inte min frisyr.',
                'Östra bron är 168 meter lång och har tolv valv. Jag har räknat. Två gånger.',
                'Sola i Kallsta var en glad värdshusvärdinna. Jag vill också ha en staty för att jag är glad.',
                'Värmlands museum, tack. Jag ska titta på Färjestads guldhjälm och känna mig som en mästare.',
                'Jag ska till Lars Lerin på Sandgrund och gråta lite åt akvareller.'
            ],
            city: [
                'Stora torget, tack. Jag ska stå vid Fredsmonumentet och se klok ut.',
                'Drottninggatan, tack. Jag ska bara titta i en butik. Och en till. Och en till.'
            ],
            fun: [
                'Mariebergsskogen! Jag ska klappa getter och åka minitåget. Barnen får följa med om de sköter sig.',
                'Det är julmarknad i Mariebergsskogen. Jag ska köpa en tomte. Och en till tomte.',
                'Om en get äter upp min biljett får du betygsätta geten.'
            ],
            shop: [
                'Bergvik, tack. Jag ska bara köpa en sak. Typ fyrtio saker.',
                'Jag ska till det stora blå varuhuset och köpa en hylla med ett namn jag inte kan uttala.',
                'Välsviken eller Bergvik? Spelar ingen roll, plånboken gråter på båda.'
            ],
            event: [
                'Karlstad CCC, tack! Jag ska på konferens om konferenser.',
                'Det är konsert ikväll! Jag har biljett längst fram och öronproppar i fickan.'
            ],
            hockey: [
                'Löfbergs Arena! Det är match och Färjestad ska vinna. Kör som i powerplay.',
                'Jag har haft samma halsduk på varje match sedan 1998. Tvätta den? Aldrig.',
                'Om det blir straffar kommer jag gråta. Kör snabbt.'
            ],
            from_hockey: [
                'Vi vann! Eller förlorade. Jag skrek så mycket att jag missade slutet.',
                'Domaren borde åka taxi hem. Till Kristinehamn. Till fots.'
            ],
            hamn: [
                'Inre hamn, tack. Jag ska fika vid Löfbergs och låtsas att jag bor på en båt.',
                'Det luktar nyrostat kaffe ända hit. Jag blir pigg bara av att andas.'
            ],
            from_hamn: ['Jag har druckit fyra koppar kaffe vid Löfbergs. Jag kan höra färger nu.'],
            opera: [
                'Wermland Opera, tack. Jag ska sjunga med. Tyst. Inuti.',
                'Det är musikal ikväll. Om jag börjar sjunga i bilen får du stänga av mig.'
            ],
            uni: [
                'Universitetet, tack. Tentan börjar om tio minuter och jag har läst en sida.',
                'Jag pluggar på Kau. Jag kan allt om nationalekonomi och ingenting om att laga mat.'
            ],
            work: ['Yttre hamnen, tack. Det kommer en båt med virke och jag ska räkna plankorna.'],
            nature: [
                'Skutberget! Jag ska bada i Vänern. Ja, även i november.',
                'Där ute finns inga mejl. Bara Vänern och en badbrygga.'
            ],
            park: ['Stadsträdgården, tack. Jag ska läsa en bok och somna efter två sidor.'],
            hotel: ['Stadshotellet, tack. Jag ska bo där Sola står och vinkar.'],
            home: [
                'Hem, tack. Jag har jobbat tolv timmar och vill bara sova.',
                'Hem till soffan. Den har saknat mig.'
            ],
            airport: [
                'Karlstad Airport, tack. Jag ska till Gran Canaria och bli solig på riktigt.',
                'Flyget går om en timme. Hinner vi köpa en kanelbulle? Nej? Okej.',
                'Har du kört till flygplatsen förut? Det är som till Bergvik, fast längre och med flygplan.'
            ],
            night: [
                'Jag ska bara hem och sova. Eller äta en tunnbrödsrulle. Eller båda.',
                'Det var den sämsta afterworken i Värmlands historia.',
                'Kan du sätta på nattradion? Jag vill känna mig som i en film.'
            ]
        },

        reviews: {
            4: ['Helt okej, lite sladdigt i rondellen.', 'Bra resa, men lite väl mycket schlager.', 'Fyra stjärnor. Femman sparar jag till Sola.'],
            2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade på Östra bron.']
        },

        map: {
            W: 3600,
            H: 3000,

            land: [{ name: 'Karlstad', pts: [[0, 0], [3600, 0], [3600, 3000], [0, 3000]] }],
            lakes: [
                { name: 'Klarälven', pts: ribbon(MAIN) },
                { name: 'Västra älvgrenen', pts: ribbon(WEST) },
                { name: 'Östra älvgrenen', pts: EAST_POLY },
                { name: 'Vänern', pts: [[-10, 2470], [300, 2445], [600, 2465], [880, 2530], [1000, 2560], [1120, 2490], [1300, 2470], [1640, 2480], [1850, 2480],
                    [2200, 2470], [2300, 2470], [2560, 2500], [2700, 2560], [2820, 2510], [3100, 2470], [3350, 2430], [3610, 2440], [3610, 3010], [-10, 3010]] },
                { name: 'Mariebergsviken', pts: [[1640, 2490], [1650, 2300], [1700, 2215], [1790, 2205], [1845, 2265], [1852, 2490]] },
                { name: 'Inre hamn', pts: [[2200, 1880], [2300, 1880], [2300, 2490], [2200, 2490]] },
                { name: 'Pråmkanalen', pts: [[2290, 1876], [2580, 1872], [2580, 1894], [2290, 1898]] }
            ],
            islands: [
                { name: 'Gubbholmen', pts: ellipse(2690, 2340, 70, 18, gubbAng) },
                { name: 'Hammarö', pts: [[-10, 2760], [250, 2700], [520, 2730], [700, 2820], [760, 2930], [700, 3010], [-10, 3010]] },
                { name: 'Holme', pts: ellipse(1500, 2800, 60, 30, 0.3) },
                { name: 'Holme', pts: ellipse(2300, 2860, 40, 25, 0) },
                { name: 'Kaplansholmen', pts: ellipse(3000, 2750, 90, 40, -0.2) },
                { name: 'Holme', pts: ellipse(3450, 2650, 50, 25, 0.4) }
            ],

            parks: [
                { name: 'Stora torget', plaza: true, color: '#9a948a', pts: [[1935, 1558], [2075, 1558], [2075, 1658], [1935, 1658]] },
                { name: 'Residenstorget', plaza: true, color: '#938d84', pts: [[1225, 1570], [1330, 1568], [1330, 1655], [1215, 1655]] },
                { name: 'Stadsträdgården', pts: [[1380, 1568], [1540, 1566], [1540, 1656], [1380, 1656]] },
                { name: 'Sandgrundsparken', pts: [[1990, 1240], [2050, 1265], [2130, 1330], [2130, 1370], [1920, 1350], [1940, 1285]] },
                { name: 'Domkyrkoparken', pts: [[2100, 1470], [2215, 1470], [2215, 1540], [2100, 1540]] },
                { name: 'Mariebergsskogen', forest: true, pts: [[1120, 2015], [1630, 2010], [1640, 2490], [1100, 2490]] },
                { name: 'Skutberget', forest: true, pts: [[0, 2300], [480, 2290], [600, 2470], [0, 2480]] },
                { name: 'Åkrarna vid Färjestad', field: true, pts: [[1100, 80], [1580, 60], [1560, 520], [1150, 560]] },
                { name: 'Älvkullen', pts: [[2100, 900], [2280, 900], [2280, 1150], [2100, 1150]] },
                { name: 'Skogen vid Kronoparken', forest: true, pts: [[3300, 0], [3600, 0], [3600, 350], [3350, 380]] },
                { name: 'Strandpromenaden', pts: [[2600, 1600], [2660, 1600], [2700, 2100], [2640, 2100]] },
                { name: 'Hammarö', forest: true, pts: [[-10, 2760], [250, 2700], [520, 2730], [700, 2820], [760, 2930], [700, 3010], [-10, 3010]] },
                { name: 'Gubbholmen', forest: true, pts: ellipse(2690, 2340, 70, 18, gubbAng) },
                { name: 'Holmar', forest: true, pts: ellipse(1500, 2800, 60, 30, 0.3) },
                { name: 'Holmar', forest: true, pts: ellipse(2300, 2860, 40, 25, 0) },
                { name: 'Kaplansholmen', forest: true, pts: ellipse(3000, 2750, 90, 40, -0.2) },
                { name: 'Holmar', forest: true, pts: ellipse(3450, 2650, 50, 25, 0.4) },
                { name: 'Arenaparkeringen', plaza: true, color: '#45474c', pts: [[1700, 450], [1890, 450], [1890, 505], [1700, 505]] }
            ],

            roads: [
                { name: 'E18', w: 24, pts: [[0, 1560], [300, 1530], [700, 1330], [1100, 1010], [1500, 860], [1980, 820], [2400, 820], [2900, 860], [3300, 900], [3600, 920]] },
                { name: 'Norra infarten', w: 18, pts: [[1450, 1100], [1500, 860], [1600, 580], [1690, 380], [1750, 0]] },
                { name: 'Färjestadsvägen', w: 13, pts: [[1600, 580], [1300, 600], [1100, 700], [1100, 1010]] },
                { name: 'Herrhagsgatan', w: 13, trees: true, pts: [[1690, 1225], [1640, 1170], [1520, 1120], [1450, 1100], [1300, 1150], [1000, 1360]] },
                { name: 'Våxnäsgatan', w: 14, pts: [[1090, 1470], [1000, 1360], [930, 1250], [900, 1170]] },
                { name: 'Ullebergsleden', w: 16, pts: [[1000, 1360], [800, 1500], [550, 1630], [300, 1660], [0, 1670]] },
                { name: 'Bergviksvägen', w: 14, pts: [[420, 1470], [420, 1646], [420, 1960], [583, 1960]] },
                { name: 'Gruvlyckegatan', w: 12, pts: [[550, 1630], [580, 1900], [600, 2250]] },
                { name: 'Sandbäcksgatan', w: 12, pts: [[1090, 1470], [1105, 1560], [1065, 1680], [1045, 1800], [1030, 1950], [1010, 2100]] },
                { name: 'Gruvlyckevägen', w: 12, pts: [[1010, 2100], [900, 2200], [600, 2250], [300, 2280], [0, 2300]] },
                { name: 'Västra bron', w: 13, pts: [[1300, 1560], [1090, 1470]] },
                { name: 'Tingvallagatan', w: 14, trees: true, pts: [[1300, 1560], [1600, 1552], [2000, 1550], [2425, 1560]] },
                { name: 'Älvgatan', w: 12, pts: [[1300, 1560], [1210, 1640], [1185, 1760], [1178, 1900], [1180, 2015]] },
                { name: 'Kungsgatan', w: 12, trees: true, pts: [[1420, 1460], [1700, 1460], [2000, 1460], [2300, 1460], [2330, 1469]] },
                { name: 'Norra Strandgatan', w: 11, pts: [[1420, 1460], [1540, 1385], [1700, 1348], [1840, 1326], [1925, 1340]] },
                { name: 'Klaraborgsbron', w: 12, pts: [[1700, 1460], [1700, 1348], [1690, 1225]] },
                { name: 'Östra Strandgatan', w: 11, pts: [[1925, 1340], [2010, 1352], [2150, 1378], [2270, 1432], [2380, 1500], [2425, 1560]] },
                { name: 'Tingvallabron', w: 13, pts: [[2230, 1460], [2252, 1395], [2280, 1300], [2300, 1230]] },
                { name: 'Råtorpsvägen', w: 13, pts: [[2300, 1230], [2330, 1050], [2360, 820], [2380, 600], [2420, 300], [2450, 0]] },
                { name: 'Drottninggatan', w: 14, trees: true, pts: [[1204, 1665], [1600, 1665], [2000, 1665], [2440, 1665]] },
                { name: 'Järnvägsgatan', w: 11, pts: [[1190, 1735], [1500, 1735], [2140, 1735]] },
                { name: 'Västra Torggatan', w: 10, pts: [[1925, 1340], [1925, 1460], [1925, 1550], [1925, 1665], [1925, 1735]] },
                { name: 'Östra Torggatan', w: 10, pts: [[2080, 1460], [2080, 1550], [2080, 1665], [2080, 1735]] },
                { name: 'Hamngatan', w: 12, pts: [[2140, 1665], [2140, 1735], [2140, 1810], [2145, 1880], [2150, 1990]] },
                { name: 'Tolagsgatan', w: 11, pts: [[2140, 1810], [2440, 1810]] },
                { name: 'Långövägen', w: 11, trees: true, pts: [[2150, 1990], [1800, 1995], [1420, 2005], [1180, 2015]] },
                { name: 'Tage Erlandergatan', w: 13, pts: [[2425, 1560], [2440, 1665], [2440, 1810], [2440, 1935], [2440, 2150]] },
                { name: 'Tynäsgatan', w: 10, pts: [[2440, 2150], [2340, 2150], [2335, 1935], [2440, 1935]] },
                { name: 'Östra bron', w: 13, pts: OSTRA_BRON },
                { name: 'Östra infarten', w: 16, pts: [[2700, 1567], [2850, 1450], [2950, 1250], [3000, 1050], [2950, 864]] },
                { name: 'Universitetsvägen', w: 14, pts: [[2950, 864], [3050, 700], [3150, 560], [3260, 500], [3400, 600], [3300, 900]] },
                { name: 'Norrstrandsgatan', w: 12, trees: true, pts: [[2700, 1567], [2690, 1700], [2680, 1800], [2700, 2000], [2730, 2150]] },
                { name: 'Tormestadsvägen', w: 13, pts: [[2680, 1800], [3000, 1800], [3350, 1800], [3600, 1800]] },
                { name: 'Hamnleden', w: 14, pts: [[2730, 2150], [2900, 2250], [3150, 2330], [3360, 2350]] },
                { name: 'Välsviksleden', w: 14, pts: [[3300, 900], [3320, 1300], [3350, 1800], [3360, 2350]] }
            ],

            districts: [
                { id: 'tingvalla', name: 'Tingvallastaden', rect: [1150, 1250, 2560, 1880], h: [13, 22], fp: [4, 7], density: 1, pitched: 0.3, modern: 0.15,
                  cols: ['#e8d9b5', '#d9c08f', '#efe6d2', '#c9a27a', '#e3cfa4', '#d8b48c', '#b8643f', '#f2eadb', '#c7bfb0'], roofs: ['#3e4248', '#4a3a33', '#5a3a30'] },
                { id: 'inrehamn', name: 'Inre hamn', rect: [1850, 1880, 2560, 2500], h: [15, 30], fp: [4, 8], density: 0.85, pitched: 0.05, modern: 0.6,
                  cols: ['#ece9e2', '#cfc8bc', '#9aa3ad', '#b5523a', '#7a5a43', '#f2efe8'], roofs: ['#3b3f45'] },
                { id: 'marieberg', name: 'Marieberg', rect: [1100, 1880, 1850, 2500], h: [6, 10], fp: [3, 6], density: 0.35, pitched: 0.85,
                  cols: ['#9e2f24', '#b5523a', '#e8dcc2', '#c9a27a'], roofs: ['#3f3f42', '#5c3a2e'] },
                { id: 'klara', name: 'Klara', rect: [600, 1300, 1100, 2100], h: [11, 19], fp: [4, 7], density: 0.8, pitched: 0.35, modern: 0.25,
                  cols: ['#e3d0ac', '#d9b88a', '#efe6d2', '#a3b1bd', '#c9c3b8'], roofs: ['#3e4248', '#5a3a30'] },
                { id: 'herrhagen', name: 'Herrhagen', rect: [1100, 900, 1990, 1300], h: [9, 16], fp: [4, 7], density: 0.7, pitched: 0.55,
                  cols: ['#e3c98f', '#d8b48c', '#c97b4f', '#efe4cf', '#b98c5a', '#d6bfa4'], roofs: ['#4a5b50', '#5c3a2e', '#3e4248'] },
                { id: 'farjestad', name: 'Färjestad', rect: [1100, 0, 1990, 900], h: [6, 10], fp: [3, 6], density: 0.45, pitched: 0.85,
                  cols: ['#efe9df', '#e3c98f', '#c96f4a', '#d8d2c4', '#b5523a', '#9fb3a0'], roofs: ['#3e4248', '#5c3a2e'] },
                { id: 'ratorp', name: 'Råtorp', rect: [2040, 850, 2700, 1350], h: [6, 11], fp: [3, 6], density: 0.5, pitched: 0.8,
                  cols: ['#efe9df', '#e3c98f', '#c96f4a', '#d8d2c4', '#b5523a', '#9fb3a0'], roofs: ['#3e4248', '#5c3a2e'] },
                { id: 'kronoparken', name: 'Kronoparken', rect: [2040, 0, 3600, 850], h: [15, 30], fp: [5, 9], density: 0.5, pitched: 0.05, modern: 0.5,
                  cols: ['#e9e6df', '#c9c3b8', '#d8c9ae', '#a3b1bd', '#b5856a'], roofs: ['#3b3f45'] },
                { id: 'valsviken', name: 'Välsviken', rect: [3150, 850, 3600, 1200], h: [7, 12], fp: [8, 14], density: 0.35, pitched: 0, modern: 0.85,
                  cols: ['#9aa3ad', '#c2c6cb', '#7d8790', '#d9dde2', '#b8b2a6'], roofs: ['#3b3f45'] },
                { id: 'yttrehamn', name: 'Yttre hamnen', rect: [2560, 2200, 3600, 2600], h: [8, 16], fp: [8, 14], density: 0.45, pitched: 0, modern: 0.8,
                  cols: ['#9aa3ad', '#b8b2a6', '#a84a33', '#7d8790'], roofs: ['#3b3f45', '#4a4f55'] },
                { id: 'norrstrand', name: 'Norrstrand', rect: [2560, 1200, 3600, 2200], h: [10, 20], fp: [4, 7], density: 0.7, pitched: 0.45, modern: 0.2,
                  cols: ['#d6b98c', '#c7a06a', '#e2cfae', '#b98c5a', '#e8dcc2', '#c97b4f', '#efe6d2'], roofs: ['#4b4f55', '#5a3a30'] },
                { id: 'bergvik', name: 'Bergvik', rect: [0, 1450, 600, 2050], h: [7, 12], fp: [8, 14], density: 0.3, pitched: 0, modern: 0.85,
                  cols: ['#9aa3ad', '#c2c6cb', '#d9dde2', '#b8b2a6', '#8fa1b3'], roofs: ['#3b3f45'] },
                { id: 'rud', name: 'Rud', rect: [0, 0, 1100, 1450], h: [8, 18], fp: [4, 8], density: 0.45, pitched: 0.4, modern: 0.3,
                  cols: ['#e9e6df', '#d8c9ae', '#c96f4a', '#a3b1bd', '#efe9df'], roofs: ['#3b3f45', '#5c3a2e'] },
                { id: 'gruvlyckan', name: 'Gruvlyckan', rect: [0, 1900, 1100, 2650], h: [6, 12], fp: [3, 6], density: 0.5, pitched: 0.75,
                  cols: ['#efe9df', '#e3c98f', '#c96f4a', '#d8d2c4', '#b5523a'], roofs: ['#3e4248', '#5c3a2e'] },
                { id: 'hammaro', name: 'Hammarö', rect: [0, 2650, 1200, 3000], h: [5, 9], fp: [3, 5], density: 0.25, pitched: 0.9,
                  cols: ['#9e2f24', '#efe9df', '#e3c98f'], roofs: ['#3e4248', '#5c3a2e'] }
            ],
            fallbackDistrict: 'norrstrand',

            towers: [
                { x: 950, y: 1560, w: 22, d: 22, h: 42, col: '#c9c3b8', note: 'Karolinen' },
                { x: 2700, y: 300, w: 20, d: 20, h: 42, col: '#e9e6df' },
                { x: 2790, y: 340, w: 18, d: 18, h: 36, col: '#c9c3b8' },
                { x: 3050, y: 250, w: 22, d: 22, h: 46, col: '#d8c9ae' }
            ],

            landmarks: [
                { id: 'domkyrkan', x: 2160, y: 1505, w: 76, d: 40 },
                { id: 'radhuset', x: 1890, y: 1605, w: 46, d: 56 },
                { id: 'fredsmonumentet', x: 2005, y: 1608, w: 8, d: 8 },
                { id: 'stadshotellet', x: 1805, y: 1395, w: 60, d: 36 },
                { id: 'sola', x: 1782, y: 1318, w: 4, d: 4 },
                { id: 'sandgrund', x: 1965, y: 1302, w: 34, d: 22 },
                { id: 'museum', x: 2045, y: 1318, w: 46, d: 30 },
                { id: 'station', x: 1844, y: 1775, w: 130, d: 34 },
                { id: 'lofbergs', x: 2245, y: 1855, w: 26, d: 26 },
                { id: 'ccc', x: 2482, y: 1745, w: 50, d: 80 },
                { id: 'isstadion', x: 2505, y: 2040, w: 70, d: 90 },
                { id: 'opera', x: 1030, y: 1570, w: 44, d: 32 },
                { id: 'arena', x: 1830, y: 400, w: 110, d: 80 },
                { id: 'universitet', x: 3260, y: 420, w: 220, d: 110 },
                { id: 'bergvik', x: 290, y: 1800, w: 200, d: 70 },
                { id: 'varuhus', x: 290, y: 1900, w: 140, d: 80 },
                { id: 'marieberg', x: 1420, y: 2042, w: 44, d: 24 },
                { id: 'mariegard', x: 1360, y: 2170, w: 120, d: 80 },
                { id: 'yttrehamn', x: 3150, y: 2400, w: 220, d: 90 }
            ],

            stops: [
                { name: 'Karlstad C', x: 1844, y: 1745, kind: 'station' },
                { name: 'Stora torget', x: 2000, y: 1560, kind: 'city' },
                { name: 'Drottninggatan', x: 1700, y: 1672, kind: 'city' },
                { name: 'Residenstorget', x: 1290, y: 1575, kind: 'city' },
                { name: 'Domkyrkan', x: 2160, y: 1540, kind: 'sight' },
                { name: 'Sola i Kallsta, Stadshotellet', x: 1782, y: 1338, kind: 'sight' },
                { name: 'Stadshotellet', x: 1810, y: 1452, kind: 'hotel' },
                { name: 'Värmlands museum', x: 2045, y: 1346, kind: 'sight' },
                { name: 'Sandgrund Lars Lerin', x: 1965, y: 1332, kind: 'sight' },
                { name: 'Östra bron', x: 2410, y: 1575, kind: 'sight' },
                { name: 'Karlstad CCC', x: 2452, y: 1740, kind: 'event' },
                { name: 'Inre hamn', x: 2160, y: 1900, kind: 'hamn' },
                { name: 'Tingvalla isstadion', x: 2450, y: 2045, kind: 'event' },
                { name: 'Stadsträdgården', x: 1450, y: 1658, kind: 'park' },
                { name: 'Mariebergsskogen', x: 1420, y: 2022, kind: 'fun' },
                { name: 'Wermland Opera', x: 1090, y: 1572, kind: 'opera' },
                { name: 'Klara', x: 1052, y: 1720, kind: 'home' },
                { name: 'Herrhagen', x: 1550, y: 1145, kind: 'home' },
                { name: 'Löfbergs Arena', x: 1700, y: 420, kind: 'hockey' },
                { name: 'Färjestad', x: 1300, y: 612, kind: 'home' },
                { name: 'Rud', x: 1090, y: 850, kind: 'home' },
                { name: 'Råtorp', x: 2320, y: 1100, kind: 'home' },
                { name: 'Norrstrand', x: 2700, y: 1750, kind: 'home' },
                { name: 'Tormestad', x: 3200, y: 1808, kind: 'home' },
                { name: 'Kronoparken', x: 3000, y: 1000, kind: 'home' },
                { name: 'Karlstads universitet', x: 3240, y: 510, kind: 'uni' },
                { name: 'Välsviken', x: 3310, y: 1100, kind: 'shop' },
                { name: 'Bergvik köpcenter', x: 410, y: 1790, kind: 'shop' },
                { name: 'Gruvlyckan', x: 590, y: 2100, kind: 'home' },
                { name: 'Skutberget', x: 250, y: 2295, kind: 'nature' },
                { name: 'Yttre hamnen', x: 3150, y: 2340, kind: 'work' }
            ],

            // Flygresa: kör E18 västerut till kartkanten
            airport: { name: 'Karlstad Airport', x: 4, y: 1560 },

            chargers: [
                { name: 'Supercharger Bergvik', x: 470, y: 1800, price: 3.5, race: true },
                { name: 'Supercharger Välsviken', x: 3360, y: 1150, price: 4 },
                { name: 'Supercharger Inre hamn', x: 2110, y: 1950, price: 4.5 },
                { name: 'Supercharger Kronoparken', x: 2950, y: 830, price: 4 },
                { name: 'Supercharger Färjestad', x: 1640, y: 470, price: 4 },
                { name: 'Mariebergsskogen – nattladdning', x: 1290, y: 2030, price: 1.5 }
            ],

            chargeRace: { start: [1470, 871] },

            hotspots: ['Stora torget', 'Karlstad C', 'Drottninggatan', 'Löfbergs Arena', 'Bergvik köpcenter', 'Inre hamn', 'Karlstad CCC', 'Mariebergsskogen'],

            ferryDocks: [],
            ferryRoute: [],
            // Båtbussar ute på Vänern
            boatLoops: [
                [[2250, 2520], [2280, 2640], [2050, 2700], [1750, 2650], [1700, 2560], [1950, 2540]],
                [[2620, 2700], [3200, 2650], [3400, 2800], [2800, 2860]]
            ],
            mooredBoats: [
                { a: [2207, 1905], b: [2207, 2430], step: 17, ang: -Math.PI / 2, angJit: 0.05, len: [7, 10], jit: [0, 0] },
                { a: [2293, 1915], b: [2293, 2430], step: 19, ang: -Math.PI / 2, angJit: 0.05, len: [7, 11], jit: [0, 0] }
            ],

            signs: [
                { x: 3350, y: 903, dir: [1, 0.05], text: 'E18  KRISTINEHAMN · STOCKHOLM  →' },
                { x: 200, y: 1540, dir: [-1, 0.1], text: 'E18  OSLO · KARLSTAD AIRPORT  ←' },
                { x: 1729, y: 130, dir: [0.15, -1], text: 'RV 62  FORSHAGA · TORSBY  ↑' }
            ]
        },

        // ---------------- Landmärken ----------------
        landmarks: {
            boxes({ byId, B }) {
                const white = '#f1ede4', dark = '#34373b';
                // Domkyrkan: vitputsad korskyrka med tornet i väster
                let L = byId('domkyrkan');
                {
                    const { x, y } = L;
                    B(x - 26, y - 9, 56, 18, 15, white, dark, 3, { pitched: 7 });
                    B(x - 9, y - 20, 18, 40, 15, white, dark, 3, { pitched: 7 });
                    B(x - 38, y - 6, 12, 12, 30, white, dark, 3);
                }
                // Rådhuset vid Stora torget (fasaden mot torget i öster)
                L = byId('radhuset');
                B(L.x - 23, L.y - 28, 46, 56, 17, '#ece2c8', '#3e4248', 2, { pitched: 5 });
                // Stadshotellet vid älven
                L = byId('stadshotellet');
                B(L.x - 30, L.y - 18, 60, 36, 21, '#efe4c9', '#3f4a52', 2, { pitched: 5 });
                // Sandgrund – gamla danspalatset, nu Lars Lerins konsthall
                L = byId('sandgrund');
                B(L.x - 17, L.y - 11, 34, 22, 7, '#f3f0e8', '#d9d5cc', 0);
                // Värmlands museum: Cyrillushuset (1929) och Nyrénhuset (1998)
                L = byId('museum');
                B(L.x - 23, L.y - 13, 22, 26, 8, '#efe9dc', '#2f3236', 3);
                B(L.x + 1, L.y - 11, 22, 24, 10, '#8fa1b3', '#3b3f45', 1);
                // Karlstad C
                L = byId('station');
                B(L.x - 26, L.y - 17, 52, 14, 11, '#e2cf9f', '#4a4f55', 2, { pitched: 4 });
                B(L.x - 34, L.y - 15, 8, 11, 8, '#e2cf9f', '#4a4f55', 2);
                B(L.x + 26, L.y - 15, 8, 11, 8, '#e2cf9f', '#4a4f55', 2);
                // Löfbergs kaffeskrapa i Inre hamn
                L = byId('lofbergs');
                B(L.x - 12, L.y - 12, 24, 24, 44, '#d9d1c2', '#3b3f45', 2);
                // Karlstad CCC
                L = byId('ccc');
                B(L.x - 25, L.y - 40, 50, 80, 15, '#c9c3b8', '#3b3f45', 1);
                // Tingvalla isstadion
                L = byId('isstadion');
                B(L.x - 35, L.y - 45, 70, 90, 12, '#b9bec4', '#5a6068', 0, { pitched: 4 });
                // Wermland Opera – Karlstads teater från 1893
                L = byId('opera');
                B(L.x - 22, L.y - 16, 44, 32, 15, '#f4f1ea', '#5d6b73', 2, { pitched: 6 });
                // Löfbergs Arena
                L = byId('arena');
                B(L.x - 55, L.y - 40, 110, 80, 19, '#3a3f46', '#2a2e33', 0);
                // Karlstads universitet
                L = byId('universitet');
                B(L.x - 110, L.y - 50, 70, 40, 14, '#a84a33', '#3b3f45', 2);
                B(L.x - 30, L.y - 55, 60, 50, 18, '#d9d2c4', '#3b3f45', 2);
                B(L.x + 40, L.y - 45, 70, 45, 12, '#8fa1b3', '#3b3f45', 1);
                // Bergvik köpcenter och det stora blå varuhuset
                L = byId('bergvik');
                B(L.x - 100, L.y - 35, 200, 70, 11, '#cfd3d8', '#3b3f45', 3);
                L = byId('varuhus');
                B(L.x - 70, L.y - 40, 140, 80, 14, '#1f4fa0', '#2b2f35', 3);
                // Mariebergsskogen: röda trähus i friluftsmuseet
                L = byId('mariegard');
                for (const [dx, dy, w, d] of [[-50, -30, 16, 10], [-28, -32, 12, 9], [-50, 6, 14, 10], [20, -30, 18, 10]]) {
                    B(L.x + dx, L.y + dy, w, d, 4.5, '#8e2b1f', '#2f2a28', 3, { pitched: 3.2 });
                }
                // Yttre hamnen: magasin
                L = byId('yttrehamn');
                B(L.x - 100, L.y - 40, 80, 28, 10, '#8a8f94', '#3b3f45', 0, { pitched: 3 });
                B(L.x - 10, L.y - 40, 60, 24, 9, '#a84a33', '#3b3f45', 0, { pitched: 3 });
                B(L.x + 60, L.y - 40, 40, 24, 12, '#c2c6cb', '#3b3f45', 0);
            },

            build({ scene, byId, Y, lam, add, gold, nightMats, anim, U }) {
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
                const glowPoints = (pos, size, color, base = 0.15) => {
                    const g = new THREE.BufferGeometry();
                    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
                    const m = new THREE.PointsMaterial({ size, color, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p);
                    anim.push({ night: (n) => (m.opacity = base + n * (1 - base)) });
                    return p;
                };
                // Enkel staty: klänning, kropp, huvud
                const statue = (x, z, y0, mat, s = 1) => {
                    const g = new THREE.Group(); g.position.set(x, y0, z); g.scale.setScalar(s); scene.add(g);
                    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 10), mat); dress.position.y = 0.95; g.add(dress);
                    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.8, 8), mat); body.position.y = 2.2; g.add(body);
                    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), mat); head.position.y = 2.85; g.add(head);
                    return g;
                };

                // ---- Domkyrkan: tornhuv i koppar, lanternin och förgylld kula ----
                let L = byId('domkyrkan');
                {
                    const cu = lam('#5f8f72'), white = lam('#f1ede4'), tx = L.x - 32, tz = L.y;
                    add(new THREE.BoxGeometry(10.5, 1.2, 10.5), white, tx, Y + 30.6, tz);
                    add(new THREE.CylinderGeometry(3.6, 5.2, 4.5, 8), cu, tx, Y + 33.4, tz, Math.PI / 8);
                    add(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 8), white, tx, Y + 37.2, tz);
                    add(new THREE.SphereGeometry(2.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), cu, tx, Y + 38.8, tz);
                    add(new THREE.ConeGeometry(0.9, 7, 8), cu, tx, Y + 43.5, tz);
                    add(new THREE.SphereGeometry(0.6, 10, 8), gold, tx, Y + 47.4, tz);
                    add(new THREE.BoxGeometry(0.2, 2.2, 0.2), gold, tx, Y + 48.9, tz);
                    add(new THREE.BoxGeometry(0.2, 0.2, 1.2), gold, tx, Y + 49.4, tz);
                    // urtavlor på tornet
                    const clock = lam('#1d2733', '#fff1c8');
                    for (const [dx, dz, ry] of [[-6.1, 0, Math.PI / 2], [6.1, 0, Math.PI / 2], [0, -6.1, 0], [0, 6.1, 0]]) {
                        const c = add(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 18), clock, tx + dx, Y + 25, tz + dz);
                        c.rotation.x = Math.PI / 2; c.rotation.z = ry;
                    }
                    flood(82, 54, 44, L.x - 4, Y + 26, L.y, 0xffd9a0, 0.06);
                }

                // ---- Rådhuset: kolonner och de två gjutjärnsörnarna mot torget ----
                L = byId('radhuset');
                {
                    const fx = L.x + 23, col = lam('#f6f1e4'), bronze = lam('#3d3a33');
                    for (let k = -2; k <= 2; k++) add(new THREE.CylinderGeometry(0.55, 0.6, 9, 10), col, fx + 1.6, Y + 4.5, L.y + k * 3.4);
                    add(new THREE.BoxGeometry(3.2, 1.2, 18), col, fx + 1.6, Y + 9.6, L.y);
                    const ped = add(new THREE.CylinderGeometry(6, 6, 18, 3, 1), lam('#ece2c8'), fx + 0.8, Y + 11.4, L.y);
                    ped.rotation.x = Math.PI / 2; ped.scale.set(1, 1, 0.12); ped.rotation.z = Math.PI / 2;
                    for (const dz of [-11, 11]) {
                        const e = new THREE.Group(); e.position.set(fx - 1, Y + 17.6, L.y + dz); scene.add(e);
                        const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), bronze); body.scale.set(1, 1.3, 0.8); e.add(body);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), bronze); head.position.set(0.5, 1.3, 0); e.add(head);
                        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6), lam('#8a6a2a')); beak.position.set(0.95, 1.25, 0); beak.rotation.z = -Math.PI / 2; e.add(beak);
                        for (const s of [-1, 1]) {
                            const wing = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, 2.2), bronze);
                            wing.position.set(-0.1, 0.9, s * 1.4); wing.rotation.x = s * 0.6; e.add(wing);
                        }
                        e.rotation.y = 0;
                    }
                    flood(52, 24, 60, L.x, Y + 11, L.y, 0xffe2b0, 0.05);
                }

                // ---- Fredsmonumentet: kvinnan med det brutna svärdet ----
                L = byId('fredsmonumentet');
                {
                    const granite = lam('#8b8781'), bronze = lam('#4d6b5c');
                    add(new THREE.BoxGeometry(3.6, 3.4, 3.6), granite, L.x, Y + 1.7, L.y);
                    add(new THREE.BoxGeometry(4.6, 0.6, 4.6), granite, L.x, Y + 0.3, L.y);
                    statue(L.x, L.y, Y + 3.4, bronze, 1.2);
                    const arm = add(new THREE.BoxGeometry(0.22, 1.3, 0.22), bronze, L.x + 0.3, Y + 3.4 + 3.5, L.y);
                    arm.rotation.z = -0.5;
                    const blade = add(new THREE.BoxGeometry(0.12, 1.1, 0.06), lam('#9aa0a6'), L.x + 0.75, Y + 3.4 + 4.4, L.y);
                    blade.rotation.z = -0.5;
                    flood(6, 10, 6, L.x, Y + 5, L.y, 0xfff0d0, 0.12);
                }

                // ---- Stadshotellet och Sola i Kallsta ----
                L = byId('stadshotellet');
                sign('STADSHOTELLET', L.x, Y + 18, L.y - 18.3, 0, 15, 1.6, '#2a2622', '#f1d38a');
                L = byId('sola');
                {
                    const brass = new THREE.MeshPhongMaterial({ color: 0xb38b4d, shininess: 70 });
                    add(new THREE.CylinderGeometry(1.3, 1.4, 0.7, 14), lam('#8b8781'), L.x, Y + 0.35, L.y);
                    statue(L.x, L.y, Y + 0.7, brass, 0.9);
                    const tray = add(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 12), brass, L.x + 0.55, Y + 0.7 + 2.0, L.y);
                    tray.rotation.z = 0.1;
                    add(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 8), brass, L.x + 0.55, Y + 0.7 + 2.14, L.y);
                    glowPoints([L.x, Y + 4.2, L.y], 7, 0xffd27a, 0.1);
                }

                // ---- Sandgrund: stora fönster mot älven ----
                L = byId('sandgrund');
                {
                    const glass = lam('#2b3a46', '#ffe0a6');
                    add(new THREE.BoxGeometry(32, 3.2, 0.2), glass, L.x, Y + 3.6, L.y - 11.1);
                    add(new THREE.BoxGeometry(32, 3.2, 0.2), glass, L.x, Y + 3.6, L.y + 11.1);
                    add(new THREE.BoxGeometry(35, 0.5, 23), lam('#d9d5cc'), L.x, Y + 7.25, L.y);
                    sign('SANDGRUND  LARS LERIN', L.x, Y + 6.2, L.y + 11.3, 0, 16, 1.2, '#1f2a33', '#f6f1e4');
                }

                // ---- Värmlands museum: pagodtaket på Cyrillushuset ----
                L = byId('museum');
                {
                    const roof = lam('#2f3236'), cx = L.x - 12, cz = L.y;
                    const r1 = add(new THREE.ConeGeometry(17, 3.4, 4), roof, cx, Y + 9.7, cz, Math.PI / 4); r1.scale.set(1, 1, 1.15);
                    const r2 = add(new THREE.ConeGeometry(9.5, 3.2, 4), roof, cx, Y + 12.6, cz, Math.PI / 4); r2.scale.set(1, 1, 1.15);
                    add(new THREE.BoxGeometry(11, 1.4, 13), lam('#efe9dc'), cx, Y + 11.2, cz);
                    add(new THREE.SphereGeometry(0.5, 8, 6), gold, cx, Y + 14.5, cz);
                    flood(26, 14, 28, L.x + 12, Y + 6, L.y, 0xbfe2ff, 0.08);
                    sign('VÄRMLANDS MUSEUM', L.x + 8, Y + 8.2, L.y + 13.2, 0, 13, 1.2, '#2a3a4a');
                }

                // ---- Karlstad C: plattform, tak, spår och ett regionaltåg ----
                L = byId('station');
                {
                    const rail = lam('#5a5148'), steel = lam('#7e848a'), conc = lam('#a9a59c');
                    add(new THREE.BoxGeometry(126, 0.9, 6), conc, L.x, Y + 0.45, L.y + 2);
                    for (const tz of [9, 15]) for (const dz of [-0.75, 0.75]) add(new THREE.BoxGeometry(130, 0.18, 0.15), rail, L.x, Y + 0.12, L.y + tz + dz);
                    add(new THREE.BoxGeometry(100, 0.35, 8), lam('#3f454c'), L.x, Y + 5.2, L.y + 2.5);
                    for (let k = -4; k <= 4; k++) add(new THREE.BoxGeometry(0.3, 4.6, 0.3), steel, L.x + k * 11.5, Y + 2.9, L.y + 2.5);
                    const blue = lam('#1d4f91'), white = lam('#eef1f4'), glass = lam('#1b2430', '#ffe2a8');
                    for (let c = 0; c < 3; c++) {
                        const cx = L.x - 30 + c * 25.6;
                        add(new THREE.BoxGeometry(25, 2.2, 3.1), white, cx, Y + 1.7, L.y + 9);
                        add(new THREE.BoxGeometry(25, 1.4, 3.1), blue, cx, Y + 3.5, L.y + 9);
                        add(new THREE.BoxGeometry(23, 0.9, 3.16), glass, cx, Y + 3.45, L.y + 9);
                        add(new THREE.BoxGeometry(25, 0.5, 2.8), lam('#4b4f55'), cx, Y + 4.45, L.y + 9);
                    }
                    sign('KARLSTAD C', L.x, Y + 9.5, L.y - 17.2, 0, 14, 1.8, '#1d3557');
                }

                // ---- Löfbergs kaffeskrapa: lila krona, skyltar och kaffedoft ----
                L = byId('lofbergs');
                {
                    const purple = lam('#5b2a86', '#7a3cc0');
                    add(new THREE.BoxGeometry(25, 4.6, 25), purple, L.x, Y + 42, L.y);
                    for (const [dx, dz, ry] of [[0, -12.7, 0], [0, 12.7, Math.PI], [-12.7, 0, -Math.PI / 2], [12.7, 0, Math.PI / 2]]) {
                        sign('LÖFBERGS', L.x + dx, Y + 42, L.y + dz, ry, 18, 2.8, '#5b2a86', '#ffffff');
                    }
                    add(new THREE.BoxGeometry(24.4, 4, 24.4), lam('#2b2620', '#ffcf8a'), L.x, Y + 2.2, L.y);
                    // kaffedoft som stiger ur taket
                    const N = 40, pos = new Float32Array(N * 3), seed = [];
                    const rr = U.rng(1906);
                    for (let k = 0; k < N; k++) seed.push({ x: (rr() - 0.5) * 10, z: (rr() - 0.5) * 10, t: rr() });
                    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    const m = new THREE.PointsMaterial({ size: 7, color: 0xc8a47a, map: U.glowTexture('rgba(255,255,255,0.9)', 'rgba(255,240,220,0.25)'), transparent: true, depthWrite: false, opacity: 0.35 });
                    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p);
                    anim.push({ dt: (dt) => {
                        for (let k = 0; k < N; k++) {
                            const s = seed[k]; s.t = (s.t + dt * 0.05) % 1;
                            pos[k * 3] = L.x + s.x + s.t * 14; pos[k * 3 + 1] = Y + 46 + s.t * 30; pos[k * 3 + 2] = L.y + s.z - s.t * 6;
                        }
                        g.attributes.position.needsUpdate = true;
                    } });
                }

                // ---- Karlstad CCC: skylt och brygga mot älven ----
                L = byId('ccc');
                {
                    sign('KARLSTAD CCC', L.x - 25.3, Y + 12.5, L.y - 20, -Math.PI / 2, 18, 2, '#1d1f24', '#f2c94c');
                    add(new THREE.BoxGeometry(22, 0.4, 40), lam('#8a6a4a'), L.x + 34, Y - 0.2, L.y);
                    add(new THREE.BoxGeometry(50.4, 3.6, 80.4), lam('#22303c', '#ffe7b8'), L.x, Y + 2, L.y);
                }

                // ---- Tingvalla isstadion ----
                L = byId('isstadion');
                sign('TINGVALLA ISSTADION', L.x - 35.3, Y + 9, L.y, -Math.PI / 2, 22, 2, '#1d3a5f');

                // ---- Wermland Opera: kolonner, kupol och strålkastare ----
                L = byId('opera');
                {
                    const fx = L.x + 22, col = lam('#ffffff'), cu = lam('#5f8f72');
                    for (let k = -3; k <= 3; k++) add(new THREE.CylinderGeometry(0.5, 0.55, 8, 10), col, fx + 1.5, Y + 4, L.y + k * 2.6);
                    add(new THREE.BoxGeometry(3, 1.2, 20), col, fx + 1.5, Y + 8.6, L.y);
                    add(new THREE.SphereGeometry(5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), cu, L.x, Y + 18, L.y);
                    add(new THREE.CylinderGeometry(5.1, 5.1, 2.4, 14), lam('#f4f1ea'), L.x, Y + 17, L.y);
                    add(new THREE.SphereGeometry(0.5, 8, 6), gold, L.x, Y + 23.3, L.y);
                    sign('WERMLAND OPERA', fx + 0.2, Y + 12, L.y, Math.PI / 2, 15, 1.6, '#1f1a2a', '#f1d38a');
                    flood(50, 30, 40, L.x, Y + 12, L.y, 0xfff0d8, 0.08);
                }

                // ---- Löfbergs Arena: Färjestads grönt, skyltar och strålkastare ----
                L = byId('arena');
                {
                    add(new THREE.BoxGeometry(110.6, 1.6, 80.6), lam('#e9ecef', '#ffffff'), L.x, Y + 15, L.y);
                    add(new THREE.BoxGeometry(110.8, 1.2, 80.8), lam('#1d7a46', '#27b866'), L.x, Y + 12.6, L.y);
                    sign('LÖFBERGS ARENA', L.x - 55.4, Y + 8, L.y, -Math.PI / 2, 34, 3.4, '#1d1f24', '#ffffff');
                    sign('LÖFBERGS ARENA', L.x, Y + 8, L.y - 40.4, Math.PI, 34, 3.4, '#1d1f24', '#ffffff');
                    const heads = [];
                    for (const sx of [-1, 1]) for (const sz of [-1, 1]) heads.push(L.x + sx * 52, Y + 21, L.y + sz * 37);
                    glowPoints(heads, 14, 0xfff4d6, 0.05);
                    flood(116, 26, 86, L.x, Y + 10, L.y, 0xcfe8ff, 0.05);
                }

                // ---- Karlstads universitet ----
                L = byId('universitet');
                sign('KARLSTADS UNIVERSITET', L.x, Y + 14, L.y + 55.3, 0, 28, 2.4, '#1d3a5f', '#ffd54a');

                // ---- Bergvik ----
                L = byId('bergvik');
                sign('BERGVIK', L.x + 100.3, Y + 9, L.y, Math.PI / 2, 22, 3, '#0f4c81');

                // ---- Mariebergsskogen: entréport, får och minitåg ----
                L = byId('marieberg');
                {
                    const gate = lam('#6b3a24');
                    const gz = L.y - 10;
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.4, 7, 1.4), gate, L.x + s * 10, Y + 3.5, gz);
                    add(new THREE.BoxGeometry(22, 1.6, 1.6), gate, L.x, Y + 7.4, gz);
                    sign('MARIEBERGSSKOGEN', L.x, Y + 7.4, gz - 0.9, Math.PI, 19, 1.5, '#2f5a36', '#f6e7a6');
                }
                L = byId('mariegard');
                {
                    const fence = lam('#6b4b33'), fx = L.x + 25, fz = L.y + 20, fw = 44, fd = 28;
                    add(new THREE.BoxGeometry(fw, 1.1, 0.2), fence, fx, Y + 0.55, fz - fd / 2);
                    add(new THREE.BoxGeometry(fw, 1.1, 0.2), fence, fx, Y + 0.55, fz + fd / 2);
                    add(new THREE.BoxGeometry(0.2, 1.1, fd), fence, fx - fw / 2, Y + 0.55, fz);
                    add(new THREE.BoxGeometry(0.2, 1.1, fd), fence, fx + fw / 2, Y + 0.55, fz);
                    const wool = lam('#f1eee6'), face = lam('#2b2724'), rr = U.rng(29);
                    for (let k = 0; k < 9; k++) {
                        const sx = fx + (rr() - 0.5) * (fw - 6), sz = fz + (rr() - 0.5) * (fd - 6), ry = rr() * Math.PI * 2;
                        const sh = new THREE.Group(); sh.position.set(sx, Y, sz); sh.rotation.y = ry; scene.add(sh);
                        const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.8), wool); b.position.y = 0.75; sh.add(b);
                        const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.4), face); h.position.set(0.8, 0.95, 0); sh.add(h);
                    }
                    // minitåget runt gården
                    const pts = [];
                    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; pts.push(new THREE.Vector3(L.x - 15 + Math.cos(a) * 38, Y + 0.3, L.y + Math.sin(a) * 28)); }
                    const curve = new THREE.CatmullRomCurve3(pts, true);
                    add(new THREE.TubeGeometry(curve, 120, 0.18, 4, true), lam('#5a5148'), 0, 0, 0);
                    const cars = [];
                    const carCols = ['#c8202a', '#ffd166', '#2f6b45', '#4a7fb5'];
                    for (let c = 0; c < 4; c++) cars.push(add(new THREE.BoxGeometry(2.6, 1.3, 1.4), lam(carCols[c]), 0, 0, 0));
                    let ct = 0;
                    anim.push({ dt: (dt) => {
                        ct = (ct + dt * 0.02) % 1;
                        cars.forEach((m, i) => {
                            const t = (ct + 1 - i * 0.016) % 1, p = curve.getPoint(t), q = curve.getPoint((t + 0.005) % 1);
                            m.position.set(p.x, p.y + 0.75, p.z); m.lookAt(q.x, q.y + 0.75, q.z); m.rotateY(Math.PI / 2);
                        });
                    } });
                }

                // ---- Yttre hamnen: kranar och ett lastfartyg ----
                L = byId('yttrehamn');
                {
                    const crane = lam('#d9902a'), qz = L.y + 38;
                    for (const dx of [-80, -20, 50]) {
                        const cx = L.x + dx;
                        for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.8, 22, 0.8), crane, cx + sx * 3, Y + 11, qz);
                        add(new THREE.BoxGeometry(8, 3, 3.6), crane, cx, Y + 23, qz);
                        add(new THREE.BoxGeometry(1, 1, 56), crane, cx, Y + 24.5, qz + 26);
                        add(new THREE.BoxGeometry(0.08, 14, 0.08), lam('#2b2b2b'), cx, Y + 17.5, qz + 44);
                    }
                    const rr = U.rng(77), cc = ['#c8202a', '#1d4f91', '#2f6b45', '#d9902a', '#7d8790'];
                    for (let k = 0; k < 22; k++) add(new THREE.BoxGeometry(6, 2.6, 2.4), lam(U.pick(rr, cc)), L.x - 90 + (k % 11) * 16, Y + 1.3 + Math.floor(k / 11) * 2.6, L.y + 14 + (rr() < 0.5 ? 0 : 4));
                    // fartyget vid kajen
                    const sx = L.x - 10, sz = L.y + 104;
                    add(new THREE.BoxGeometry(90, 5, 15), lam('#1f2f4a'), sx, WY + 2, sz);
                    add(new THREE.BoxGeometry(90.2, 0.8, 15.2), lam('#b0302a'), sx, WY + 0.2, sz);
                    add(new THREE.BoxGeometry(14, 7, 12), lam('#f1f1ee', '#ffe2a8'), sx + 34, WY + 8, sz);
                    add(new THREE.BoxGeometry(2, 4, 2), lam('#2b2b2b'), sx + 38, WY + 13, sz);
                    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(14, 2.4, 11), lam('#6b4b33'), sx - 30 + k * 16, WY + 5.7, sz);
                }

                // ---- Östra bron: stenvalv, kraftiga räcken och lyktor ----
                if (bronSpan.a >= 0) {
                    const [[ax, ay]] = OSTRA_BRON, { a, b, ang } = bronSpan;
                    const s0 = a - 6, s1 = b + 6, len = s1 - s0, mid = (s0 + s1) / 2;
                    const cx = ax + Math.cos(ang) * mid, cz = ay + Math.sin(ang) * mid;
                    const nx = -Math.sin(ang), nz = Math.cos(ang), off = 13 / 2 + 1.05;
                    // fasadtextur med tolv valv som lyser varmt på kvällen
                    const mk = (glow) => {
                        const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
                        const g = c.getContext('2d');
                        g.fillStyle = glow ? '#000' : '#8d877d'; g.fillRect(0, 0, 1024, 64);
                        if (!glow) {
                            const r = U.rng(1761);
                            for (let k = 0; k < 260; k++) { g.fillStyle = 'rgba(' + (60 + r() * 60 | 0) + ',' + (58 + r() * 55 | 0) + ',' + (52 + r() * 50 | 0) + ',0.35)'; g.fillRect(r() * 1024, r() * 64, 14 + r() * 26, 6 + r() * 8); }
                        }
                        const span = 1024 / 12;
                        for (let k = 0; k < 12; k++) {
                            const x0 = k * span + span * 0.14, x1 = (k + 1) * span - span * 0.14, xm = (x0 + x1) / 2, rx = (x1 - x0) / 2;
                            g.fillStyle = glow ? '#ffc070' : '#1d1f22';
                            g.beginPath(); g.moveTo(x0, 64); g.lineTo(x0, 34); g.ellipse(xm, 34, rx, 24, 0, Math.PI, 0); g.lineTo(x1, 64); g.closePath(); g.fill();
                        }
                        const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
                    };
                    const face = new THREE.MeshLambertMaterial({ map: mk(false), emissiveMap: mk(true), emissive: 0x000000 });
                    face.userData.night = new THREE.Color(0xffb060); nightMats.push(face);
                    const stone = lam('#8d877d');
                    const h = MT.LAND_Y - WY + 1.25;
                    for (const sd of [-1, 1]) {
                        const px = cx + nx * off * sd, pz = cz + nz * off * sd;
                        add(new THREE.BoxGeometry(len, h, 0.5), [stone, stone, stone, stone, face, face], px, WY + h / 2 - 0.1, pz, -ang);
                        add(new THREE.BoxGeometry(len + 1, 0.35, 0.9), lam('#a39d93'), px, MT.LAND_Y + 1.3, pz, -ang);
                    }
                    // lyktor längs räckena (elbelysning sedan 1909)
                    const lamps = [];
                    for (let s = s0 + 4; s <= s1 - 4; s += 13) {
                        for (const sd of [-1, 1]) {
                            const lx = ax + Math.cos(ang) * s + nx * off * sd, lz = ay + Math.sin(ang) * s + nz * off * sd;
                            add(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6), lam('#2b2f33'), lx, MT.LAND_Y + 2.9, lz);
                            add(new THREE.BoxGeometry(0.5, 0.6, 0.5), lam('#2b2f33', '#ffd89a'), lx, MT.LAND_Y + 4.6, lz);
                            lamps.push(lx, MT.LAND_Y + 4.6, lz);
                        }
                    }
                    glowPoints(lamps, 4.5, 0xffd89a, 0);
                }
            }
        }
    };
})();
