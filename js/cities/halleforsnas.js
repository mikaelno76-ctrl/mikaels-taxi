// ============================================================================
// CITIES/HALLEFORSNAS.JS – Hälleforsnäs, bruksorten i Sörmland (första utkastet)
// Mest småhus och villaträdgårdar. Bruket med Kolhuset, gjuteriet och
// skorstenen vid Bruksdammen i sydväst, Hälleforsån genom byn, Celsings allé
// upp till herrgården, Torget med Coop, Folkets hus, kyrkan, Edströmsvallen,
// stationen i norr med tåg som går förbi, och Stora Tallsjön med badbrygga.
// Lokala partner (pizzerian, restaurangen och caféet) har egna skyltfasader.
// Kartan är en skiss byggd på kommunens och turistbyråns beskrivningar,
// så gatorna går ungefär rätt men inte exakt.
// Koordinater i meter. x = öster, y = söder.
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
    const dirOf = (P, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        return [dx / L, dy / L];
    };
    // band längs en linje: [x, y, halv bredd] eller fast halv bredd
    const ribbon = (P, hw0) => {
        const L = [], R = [];
        P.forEach((c, i) => {
            const [dx, dy] = dirOf(P, i), hw = c[2] || hw0;
            L.push([Math.round(c[0] - dy * hw), Math.round(c[1] + dx * hw)]);
            R.push([Math.round(c[0] + dy * hw), Math.round(c[1] - dx * hw)]);
        });
        return L.concat(R.reverse());
    };
    const ellipse = (cx, cy, a, b, ang = 0, n = 12) => {
        const out = [];
        for (let k = 0; k < n; k++) {
            const t = (k / n) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * b;
            out.push([Math.round(cx + x * Math.cos(ang) - y * Math.sin(ang)), Math.round(cy + x * Math.sin(ang) + y * Math.cos(ang))]);
        }
        return out;
    };

    // Hälleforsån rinner ut ur Bruksdammen vid bruket och vidare österut genom byn
    const RIVER = [[600, 2010, 10], [680, 2050, 9], [850, 2110, 9], [1050, 2160, 9], [1250, 2220, 9], [1500, 2290, 10], [1750, 2350, 10], [2000, 2420, 10], [2250, 2480, 11], [2430, 2525, 11]];
    const DAMMEN = [[60, 1580], [300, 1520], [520, 1600], [640, 1760], [665, 1940], [640, 2040], [560, 2160], [420, 2320], [220, 2400], [80, 2300], [40, 2000]];
    const TALLSJON = [[2100, 900], [2250, 860], [2420, 880], [2420, 1480], [2260, 1500], [2130, 1420], [2080, 1250], [2090, 1050]];
    // Järnvägen (TGOJ-banan) norr om byn
    const RAIL = [[-30, 145], [600, 230], [1100, 300], [1450, 340], [1900, 420], [2430, 545]];
    const ISLETS = [ellipse(330, 1820, 70, 40, 0.3), ellipse(430, 2000, 50, 30, -0.2), ellipse(250, 2050, 50, 30, 0.5)];
    // Spången runt Bruksdammen (Sörmlandsleden går här)
    const SPANG = [[650, 1720], [520, 1700], [400, 1650], [260, 1640], [150, 1720], [100, 1900], [120, 2100], [220, 2250], [380, 2250], [520, 2120], [620, 2000]];

    MT.CITIES.halleforsnas = {
        id: 'halleforsnas',
        order: 0,
        name: 'Hälleforsnäs',
        title: 'HÄLLEFORSNÄS',
        tagline: 'Bruket, Kolhuset, Torget, Edströmsvallen och Stora Tallsjön',

        start: {
            pos: { x: 1700, y: 935, angle: Math.PI / 2 },      // hemma, en bit från laddaren på uppfarten
            area: 'Hemma',
            toast: 'Passet har börjat hemma på uppfarten. Hela byn har redan sett att Krutgumman är ute.',
            intro: { x: 1150, y: 1650, r: 620 }
        },
        bells: { x: 1392, y: 1150 },
        cityDistricts: ['Centrum'],
        loading: { water: 'Fyller Bruksdammen och Hälleforsån…', landmarks: 'Bygger Bruket, Kolhuset och Edströmsvallen…' },

        // Flygresan: Flensvägen österut mot Skavsta
        airport: {
            name: 'Skavsta flygplats', badge: 'Skavsta', fare: 1150,
            box: [2360, 1600, 2600, 1800],
            fade: 'Flensvägen österut mot Skavsta…\nen timme och en halv senare',
            hours: 1.5, km: 130, battery: 20,
            back: { x: 2320, y: 1702, h: Math.PI },
            backToast: 'Hemma i Hälleforsnäs igen. Skavstaresan gav 13 mil på mätaren!'
        },

        chargeRace: {
            title: 'Laddracet till Bruket',
            fade: 'Laddkön på Flensvägen\nFörst till laddstolparna vid Bruket laddar billigast',
            arch: 'START · LADDRACET TILL BRUKET',
            signs: [{ x: 1500, y: 1790, road: [1800, 1760, 1240, 1800], text: 'BRUKET · KATRINEHOLM', bg: '#1f5fbf' }]
        },
        racers: ['Bolt-ligan', 'Brukstaxin', 'Sörmlandsskjutsen', 'Gjuteri-Gunnar', 'Kolhus-Kalle', 'Mellösa Express', 'Bäckåsens Bud'],
        rivals: ['Bolt-ligan', 'Brukstaxin', 'Sörmlandsskjutsen'],

        words: { stad: 'Hälleforsnäs', fint: 'Harpsund', folkligt: 'Flen' },

        adSites: [
            { road: 'Flensvägen', t: 0.55, side: 1 },
            { road: 'Centralvägen', t: 0.45, side: -1 },
            { road: 'Katrineholmsvägen', t: 0.5, side: 1 },
            { road: 'Storgatan', t: 0.3, side: -1 }
        ],

        // ---------------- Lokala partner ----------------
        // logo: sökväg till en bild, till exempel 'img/partners/maestro.png'
        // offer: { text, code, valid } när partnern har gått med på ett erbjudande
        // demo: exempel som bara visas i demoläget (index.html?demo#halleforsnas)
        partners: {
            maestro: {
                name: 'Maestro Pizzeria', sign: 'MAESTRO PIZZERIA', sub: 'och Hälleforsnäs Livs',
                bg: '#b3202a', fg: '#fff6e0', accent: '#2f8f46', logo: null, offer: null,
                demo: 'Exempel: 10 % rabatt på valfri pizza'
            },
            bruksrestaurangen: {
                name: 'Bruksrestaurangen', sign: 'BRUKSRESTAURANGEN', sub: 'Pizzabageri Femhundra Grader',
                bg: '#26272b', fg: '#f1d38a', accent: '#c8642a', logo: null, offer: null,
                demo: 'Exempel: Kaffe och kaka på köpet till lunchen'
            },
            frklarssons: {
                name: 'Frk Larssons Café', sign: 'FRK LARSSONS CAFÉ', sub: 'Fika · Bakverk · Smörgåsar',
                bg: '#f3dde3', fg: '#5a2a3a', accent: '#c96d88', logo: null, offer: null,
                demo: 'Exempel: Gratis kaffe till kanelbullen'
            }
        },

        quotes: {
            generic: [
                'Wow, falkvingedörrar! Det här kommer hela Hälleforsnäs prata om till jul.',
                'Är det du som är Micke? Jag trodde du körde i Stockholm. Det gör du ju. Fast hemma.',
                'Här känner alla alla. Så kör snyggt, för min moster står i fönstret.',
                'Har bilen gått 43 000 mil? Det är ju till Flen och tillbaka fjortontusen gånger.',
                'Min morfar göt grytor på bruket i fyrtio år. Han hade gillat den här bilen. Den är ju också av metall.',
                'Brukets blå spelade bandy i högsta serien i tjugoen säsonger. Jag har sett varenda match. I huvudet.',
                'Vet du att bruket göt kanoner på 1600-talet? Nu gjuter vi mest planer.',
                'Det är så tyst här att man hör Teslan tänka.',
                'Har du laddsladd till en telefon från 2014?',
                'Jag tar en femma om du kör som i en reklamfilm.'
            ],
            station: [
                'Till stationen, tack. Tåget till Eskilstuna går om sju minuter, och det väntar inte.',
                'Jag ska till Norrköping. Tåget är bekvämt, men det har inga falkvingar.',
                'Om jag missar tåget får du köra mig till Eskilstuna. Det är bara tre mil.'
            ],
            from_station: [
                'Äntligen hemma! Eskilstuna var för stort. Där fanns det tre rondeller.',
                'Jag har pendlat i tjugo år. Konduktören hälsar på mig med förnamn.'
            ],
            city: [
                'Torget, tack. Jag ska bara säga hej till alla. Det tar ungefär två timmar.',
                'Släpp av mig vid Torget. Därifrån hör jag allt som händer i byn.'
            ],
            shop: [
                'Coop, tack. Jag har glömt mjölken. Igen. För tredje gången idag.',
                'Jag ska bara köpa en sak. Och sedan prata med alla jag känner i kön.'
            ],
            cafe: [
                'Till caféet, tack. Jag ska fika och höra vad som hänt i byn sedan i morse.',
                'Kanelbulle och kaffe. Det är min medicin. Och mitt nyhetsprogram.',
                'Frk Larssons! Jag har längtat efter en räksmörgås sedan i tisdags.'
            ],
            from_cafe: ['Jag har ätit tre bullar. Det var två för mycket och en för lite.'],
            pizza: [
                'Till pizzerian, tack! Jag har bestämt mig: det blir en kebabpizza. Som alltid.',
                'Fredagspizza! Familjen väntar hemma, så vi tar den snabbaste vägen dit.',
                'Jag beställde fem pizzor. Vi är två. Fråga inte.'
            ],
            from_pizza: [
                'Jag har en familjepizza i knät. Kör mjukt, den är fortfarande varm.',
                'Det luktar pizza i hela bilen nu. Det är ditt problem, inte mitt.'
            ],
            restaurant: [
                'Bruksrestaurangen, tack. Jag har hört att hamburgaren är värd hela resan.',
                'Vi ska äta på Bruket. Min fru har bokat bord, och hon bokar aldrig bord.',
                'Pizzabageriet vid Bruket! Femhundra grader, säger de. Lite som min bastu.'
            ],
            sight: [
                'Till Gjuterimuseet, tack. Jag ska se var de gjöt kanoner och grytor.',
                'Celsings allé är så vacker. Kör sakta, jag ska fotografera varje träd.',
                'Jag ska köpa ost på Jürss. Den har vunnit priser. Jag har aldrig vunnit något, men jag har köpt osten.',
                'Västgötastugorna, tack. Där bodde smederna. Jag vill se hur trångt de hade det.'
            ],
            theater: [
                'Kolhusteatern har premiär ikväll. Jag spelar ett träd. Ett väldigt viktigt träd.',
                'Jag ska se föreställningen i Kolhuset. Min granne spelar kung. Han har övat på att bestämma hela sommaren.'
            ],
            church: ['Till kyrkan, tack. Det är konsert och jag sjunger i kören. Lågt. Väldigt lågt.'],
            event: [
                'Folkets hus, tack. Det är bingo ikväll och jag har tur. Det känner jag i knäna.',
                'Det är dans i Folkets hus! Jag har övat i köket hela veckan.'
            ],
            school: ['Till skolan, tack. Jag ska på föräldramöte och sitta på en stol för sjuåringar.'],
            sport: [
                'Edströmsvallen, tack! Det är match och jag är både publik och domare. Inofficiellt.',
                'Förr spelade vi bandy här. Nu spelar vi fotboll. Snart spelar vi padel, som alla andra.'
            ],
            nature: [
                'Bruksdammen, tack. Jag ska gå hela spången och tänka på livet.',
                'Stora Tallsjön! Jag ska bada. Ja, även i december.',
                'Jag ska gå en bit på Sörmlandsleden. Typ hundra meter. Sedan ringer jag dig.'
            ],
            home: [
                'Hem, tack. Det är tre minuter dit, men jag har så tunga kassar.',
                'Hem till soffan. Den har saknat mig.'
            ],
            airport: [
                'Skavsta, tack. Jag ska till Malaga och bli brun på riktigt.',
                'Flyget går om två timmar. Är det långt till Skavsta? Ja? Då kör vi nu.',
                'Har du kört till Skavsta förut? Det är som till Flen, fast mycket längre.'
            ],
            night: [
                'Jag ska bara hem och sova. Eller äta en pizza. Eller båda.',
                'Det var den sämsta afterworken i Hälleforsnäs historia. Vi var tre.',
                'Kan du sätta på nattradion? Jag vill känna mig som i en film.'
            ]
        },

        reviews: {
            4: ['Bra resa, men nu vet hela byn att jag åkte taxi.', 'Fyra stjärnor. Femman sparar jag till Brukets blå.'],
            2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade på bron över ån.']
        },

        map: {
            W: 2400,
            H: 2800,

            land: [{ name: 'Hälleforsnäs', pts: [[0, 0], [2400, 0], [2400, 2800], [0, 2800]] }],
            lakes: [
                { name: 'Bruksdammen', pts: DAMMEN },
                { name: 'Hälleforsån', pts: ribbon(RIVER) },
                { name: 'Stora Tallsjön', pts: TALLSJON }
            ],
            islands: ISLETS.map((pts) => ({ name: 'Holme i Bruksdammen', pts })),

            parks: [
                { name: 'Torget', plaza: true, color: '#9a948a', pts: [[1290, 1492], [1365, 1492], [1365, 1560], [1290, 1560]] },
                { name: 'Järnvägen', plaza: true, color: '#6f6a62', pts: ribbon(RAIL, 7) },
                { name: 'Tallsjöbadet', plaza: true, color: '#d9c79a', pts: [[2045, 1095], [2095, 1095], [2090, 1265], [2045, 1255]] },
                { name: 'Herrgårdsparken', pts: [[1000, 1690], [1120, 1690], [1120, 1790], [1000, 1790]] },
                { name: 'Kyrkparken', pts: [[1335, 1110], [1440, 1110], [1440, 1200], [1335, 1200]] },
                { name: 'Gamla folkets park', forest: true, pts: [[700, 2300], [960, 2280], [960, 2650], [700, 2650]] },
                { name: 'Skogen vid Bruksdammen', forest: true, pts: [[0, 1300], [500, 1320], [660, 1560], [700, 1700], [0, 1700]] },
                { name: 'Skogen i sydväst', forest: true, pts: [[0, 2250], [700, 2250], [700, 2800], [0, 2800]] },
                { name: 'Skogen i nordväst', forest: true, pts: [[0, 320], [640, 340], [700, 700], [600, 1200], [0, 1250]] },
                { name: 'Åkrarna norr om banan', field: true, pts: [[0, 0], [1420, 0], [1420, 250], [600, 205], [0, 125]] },
                { name: 'Skogen i nordost', forest: true, pts: [[1620, 0], [2400, 0], [2400, 500], [1900, 390], [1620, 350]] },
                { name: 'Åkrarna vid Tallsjön', field: true, pts: [[2100, 1500], [2400, 1490], [2400, 1680], [2100, 1700]] },
                { name: 'Skogen i sydost', forest: true, pts: [[1870, 1790], [2400, 1720], [2400, 2440], [2120, 2400], [1870, 2150]] },
                { name: 'Södra åkrarna', field: true, pts: [[1250, 2600], [2400, 2620], [2400, 2800], [1250, 2800]] },
                ...ISLETS.map((pts) => ({ name: 'Mosse', forest: true, pts }))
            ],

            roads: [
                { name: 'Bäckåsvägen', w: 12, pts: [[1480, 0], [1460, 180], [1440, 330]] },
                { name: 'Centralvägen', w: 12, trees: true, pts: [[1440, 330], [1420, 420], [1380, 700], [1340, 1000], [1316, 1180], [1300, 1300]] },
                { name: 'Storgatan', w: 12, pts: [[1300, 1300], [1278, 1480], [1259, 1640], [1240, 1800]] },
                { name: 'Katrineholmsvägen', w: 12, pts: [[1240, 1800], [1200, 2150], [1186, 2320], [1179, 2440], [1173, 2650], [1170, 2800]] },
                { name: 'Flensvägen', w: 12, pts: [[1240, 1800], [1500, 1790], [1700, 1770], [1800, 1760], [2100, 1720], [2410, 1700]] },
                { name: 'Bruksallén', w: 10, trees: true, pts: [[1240, 1800], [1100, 1860], [960, 1920], [820, 1960], [720, 1985]] },
                { name: 'Gjutmästarebacken', w: 8, pts: [[720, 1985], [690, 1900], [760, 1840], [900, 1830], [1000, 1850], [1100, 1860]] },
                { name: 'Annebergsvägen', w: 9, trees: true, pts: [[960, 1920], [980, 2100], [1000, 2400], [1040, 2600], [1173, 2650]] },
                { name: 'Kilgatan', w: 8, pts: [[1000, 2400], [1179, 2440]] },
                { name: 'Celsings allé', w: 9, trees: true, pts: [[1259, 1640], [1160, 1680], [1095, 1705], [1105, 1790], [1100, 1860]] },
                { name: 'Torggatan', w: 10, pts: [[1000, 1480], [1278, 1480], [1560, 1480]] },
                { name: 'Skolgatan', w: 9, pts: [[1560, 1300], [1560, 1480], [1560, 1786]] },
                { name: 'Edströms väg', w: 10, pts: [[1560, 1300], [1700, 1300], [1800, 1300], [1950, 1350], [2000, 1550], [2000, 1733]] },
                { name: 'Badvägen', w: 8, pts: [[1900, 1000], [2010, 1080], [2040, 1200], [1950, 1350]] },
                { name: 'Östmarksvägen', w: 9, pts: [[1340, 1000], [1600, 985], [1700, 990], [1900, 1000]] },
                { name: 'Karlavägen', w: 8, pts: [[1700, 720], [1700, 990], [1700, 1300]] },
                { name: 'Skogsborgsvägen', w: 8, pts: [[1380, 700], [1700, 720], [1900, 780], [1900, 1000]] },
                { name: 'Ölmstorpsvägen', w: 8, pts: [[1420, 420], [1750, 510], [1950, 620], [1900, 780]] },
                { name: 'Stationsvägen', w: 8, pts: [[1420, 420], [1000, 520], [700, 560]] },
                { name: 'Malmvägen', w: 8, pts: [[700, 560], [780, 750], [800, 900]] },
                { name: 'Torsbovägen', w: 8, pts: [[800, 900], [1100, 905], [1352, 905]] },
                { name: 'Västmarksgatan', w: 8, pts: [[800, 900], [820, 1180], [860, 1350], [900, 1480], [1000, 1480]] },
                { name: 'Styckgjutarvägen', w: 8, pts: [[820, 1180], [1100, 1180], [1316, 1180]] },
                { name: 'Masmästarvägen', w: 8, pts: [[860, 1350], [1100, 1342], [1295, 1340]] },
                { name: 'Kärrgatan', w: 8, pts: [[1700, 1770], [1710, 2000], [1760, 2200], [1800, 2400]] },
                { name: 'Kvarngatan', w: 8, pts: [[1186, 2320], [1500, 2340], [1800, 2400], [2100, 2470], [2410, 2565]] }
            ],

            districts: [
                { id: 'bruket', name: 'Bruket', rect: [640, 1780, 1060, 2100], h: [7, 12], fp: [4, 8], density: 0.75, pitched: 0.6,
                  cols: ['#9a4a33', '#a85a3c', '#8a3f2c', '#d9c38f', '#b9b2a4'], roofs: ['#2f3236', '#3e4248'] },
                { id: 'celsing', name: 'Celsings allé', rect: [1080, 1580, 1250, 1700], h: [9, 11.5], fp: [4, 6], density: 0.85, pitched: 0.9,
                  cols: ['#efe0a8', '#ead9a0', '#f2e6b8'], roofs: ['#3e4248', '#8a3b2a'] },
                { id: 'centrum', name: 'Centrum', rect: [1150, 1380, 1600, 1820], h: [6.5, 10], fp: [3, 6], density: 0.7, pitched: 0.65,
                  cols: ['#efe6d2', '#e8d6a8', '#d9c08f', '#f2eadb', '#c9a27a', '#e3cfa4'], roofs: ['#3e4248', '#8a3b2a', '#2f3236'] },
                { id: 'edstrom', name: 'Edströms väg', rect: [1560, 1280, 2000, 1460], h: [8, 11], fp: [4, 7], density: 0.7, pitched: 0.7,
                  cols: ['#e3d3b3', '#c7a06a', '#efe6d2', '#d6b98c'], roofs: ['#3e4248', '#8a3b2a'] },
                { id: 'stationen', name: 'Stationsområdet', rect: [640, 360, 1700, 720], h: [6, 9], fp: [3, 5], density: 0.55, pitched: 0.95,
                  cols: ['#8e2b1f', '#e8c96a', '#efe9df', '#a33a2a', '#d9c38f'], roofs: ['#2f3236', '#8a3b2a', '#3e4248'] },
                { id: 'anneberg', name: 'Anneberg', rect: [880, 2180, 1880, 2800], h: [5, 8], fp: [2, 4], density: 0.38, pitched: 1,
                  cols: ['#efe0a8', '#f1ede4', '#8e2b1f', '#e3d3b3', '#b9c9a3', '#a9b8c6'], roofs: ['#2f3236', '#8a3b2a', '#3e4248'] },
                { id: 'villor', name: 'Villaområdet', rect: [0, 0, 2400, 2800], h: [4.5, 7.5], fp: [2, 4], density: 0.34, pitched: 0.97,
                  cols: ['#8e2b1f', '#a33a2a', '#e8c96a', '#f1ede4', '#a9b8c6', '#b9c9a3', '#e3d3b3', '#c96f4a', '#efe9df'],
                  roofs: ['#2f3236', '#8a3b2a', '#3e4248', '#4a3a33'] }
            ],
            fallbackDistrict: 'villor',
            towers: [],

            landmarks: [
                { id: 'kolhuset', x: 830, y: 1895, w: 72, d: 24 },
                { id: 'bruksrestaurangen', x: 928, y: 1897, w: 52, d: 34, bx: 930, by: 1892 },
                { id: 'gjuteriet', x: 800, y: 2020, w: 58, d: 34 },
                { id: 'museet', x: 900, y: 2025, w: 36, d: 24 },
                { id: 'jurss', x: 1040, y: 2010, w: 30, d: 20 },
                { id: 'herrgarden', x: 1060, y: 1720, w: 36, d: 20 },
                { id: 'centrumhuset', x: 1415, y: 1514, w: 90, d: 50, bx: 1415, by: 1525 },
                { id: 'frklarssons', x: 1495, y: 1511, w: 34, d: 44, bx: 1495, by: 1522 },
                { id: 'maestro', x: 1287, y: 1690, w: 40, d: 28, bx: 1290, by: 1690 },
                { id: 'folketshus', x: 1205, y: 1514, w: 50, d: 50, bx: 1205, by: 1525 },
                { id: 'kyrkan', x: 1392, y: 1150, w: 44, d: 50 },
                { id: 'skolan', x: 1650, y: 1390, w: 80, d: 40 },
                { id: 'vallen', x: 1800, y: 1400, w: 110, d: 70 },
                { id: 'station', x: 1515, y: 362, w: 90, d: 8 },
                { id: 'stugorna', x: 1560, y: 140, w: 70, d: 36 }
            ],

            stops: [
                { name: 'Hälleforsnäs station', x: 1450, y: 360, kind: 'station' },
                { name: 'Torget', x: 1330, y: 1490, kind: 'city' },
                { name: 'Coop', x: 1420, y: 1490, kind: 'shop' },
                { name: 'Frk Larssons Café', x: 1495, y: 1490, kind: 'cafe', partner: 'frklarssons' },
                { name: 'Maestro Pizzeria', x: 1262, y: 1690, kind: 'pizza', partner: 'maestro' },
                { name: 'Bruksrestaurangen', x: 930, y: 1915, kind: 'restaurant', partner: 'bruksrestaurangen' },
                { name: 'Kolhusteatern', x: 830, y: 1845, kind: 'theater' },
                { name: 'Gjuterimuseet', x: 880, y: 1955, kind: 'sight' },
                { name: 'Celsings allé', x: 1180, y: 1665, kind: 'sight' },
                { name: 'Jürss Mejeri', x: 1000, y: 2005, kind: 'sight' },
                { name: 'Västgötastugorna', x: 1490, y: 140, kind: 'sight' },
                { name: 'Folkets hus', x: 1205, y: 1490, kind: 'event' },
                { name: 'Kyrkan', x: 1330, y: 1150, kind: 'church' },
                { name: 'Skolan', x: 1570, y: 1390, kind: 'school' },
                { name: 'Edströmsvallen', x: 1800, y: 1310, kind: 'sport' },
                { name: 'Bruksdammen', x: 690, y: 1860, kind: 'nature' },
                { name: 'Stora Tallsjön, badplatsen', x: 2035, y: 1160, kind: 'nature' },
                { name: 'Anneberg', x: 1010, y: 2500, kind: 'home' },
                { name: 'Kvarngatan', x: 1500, y: 2345, kind: 'home' },
                { name: 'Kärrgatan', x: 1715, y: 2000, kind: 'home' },
                { name: 'Skogsborgsvägen', x: 1600, y: 718, kind: 'home' },
                { name: 'Ölmstorpsvägen', x: 1850, y: 565, kind: 'home' },
                { name: 'Malmvägen', x: 760, y: 700, kind: 'home' },
                { name: 'Torsbovägen', x: 1000, y: 912, kind: 'home' },
                { name: 'Styckgjutarvägen', x: 1000, y: 1188, kind: 'home' },
                { name: 'Masmästarvägen', x: 1000, y: 1350, kind: 'home' },
                { name: 'Edströms väg', x: 1900, y: 1325, kind: 'home' },
                { name: 'Östmarksvägen', x: 1500, y: 995, kind: 'home' }
            ],

            airport: { name: 'Skavsta flygplats', x: 2404, y: 1700 },

            chargers: [
                { name: 'Laddstolparna vid Bruket', x: 1030, y: 1930, price: 3.5, race: true },
                { name: 'Laddplatsen vid Coop', x: 1440, y: 1460, price: 4 },
                { name: 'Hemma på uppfarten', x: 1716, y: 858, price: 1.2 }
            ],

            chargeRace: { start: [2200, 1712] },

            hotspots: ['Torget', 'Hälleforsnäs station', 'Maestro Pizzeria', 'Bruksrestaurangen', 'Frk Larssons Café', 'Coop', 'Kolhusteatern', 'Edströmsvallen'],

            ferryDocks: [],
            ferryRoute: [],
            // Kanoter på Bruksdammen (kanotuthyrningen vid Bruket)
            boatLoops: [[[300, 1700], [480, 1720], [560, 1880], [500, 2100], [350, 2200], [180, 2150], [160, 1850]]],
            mooredBoats: [],
            signs: [],
            // Utanför kartan: skog, åkrar och en och annan röd gård
            outskirts: { buildings: 0.08, h: [4.5, 7], size: [9, 15], cols: ['#8e2b1f', '#a33a2a', '#efe9df', '#e8c96a'], roofs: ['#2f3236', '#8a3b2a'], trees: 7 }
        },

        // ---------------- Landmärken ----------------
        landmarks: {
            boxes({ byId: find, B }) {
                // partner och centrumhus: tomten räcker ut till gatan, huset står längst in
                const byId = (id) => { const L = find(id); return L.bx ? { x: L.bx, y: L.by } : L; };
                const brick = '#9a4a33', dark = '#2f3236';
                let L = byId('kolhuset');      // stora kolhuset från 1800-talet, nu sommarteater
                B(L.x - 36, L.y - 12, 72, 24, 11, '#7a3b2a', dark, 0, { pitched: 6 });
                L = byId('bruksrestaurangen');
                B(L.x - 25, L.y - 12, 50, 24, 8, brick, dark, 2, { pitched: 4 });
                L = byId('gjuteriet');         // gjuterihallen
                B(L.x - 29, L.y - 17, 58, 34, 13, '#a85a3c', dark, 0, { pitched: 4 });
                L = byId('museet');            // Gjuterimuseet i gamla rördelslagret
                B(L.x - 18, L.y - 12, 36, 24, 8, '#8a3f2c', dark, 2, { pitched: 3 });
                L = byId('jurss');
                B(L.x - 15, L.y - 10, 30, 20, 6, '#f1ede4', '#3e4248', 2, { pitched: 3 });
                L = byId('herrgarden');        // bruksherrgården
                B(L.x - 18, L.y - 10, 36, 20, 10, '#efe0a8', '#3e4248', 2, { pitched: 5 });
                L = byId('centrumhuset');      // Coop och butikerna
                B(L.x - 45, L.y - 14, 90, 28, 6, '#d9d2c4', '#3e4248', 2);
                L = byId('frklarssons');
                B(L.x - 15, L.y - 11, 30, 22, 6.5, '#f6efe4', '#5a4a44', 2, { pitched: 3 });
                L = byId('maestro');
                B(L.x - 17, L.y - 11, 34, 22, 5.5, '#efe6d2', '#3e4248', 2, { pitched: 3 });
                L = byId('folketshus');
                B(L.x - 25, L.y - 15, 50, 30, 9, '#e8d6a8', '#3e4248', 2, { pitched: 4 });
                L = byId('kyrkan');            // kyrkan från 1965
                B(L.x - 22, L.y - 20, 30, 44, 9, '#9a5a44', dark, 3, { pitched: 9 });
                L = byId('skolan');
                B(L.x - 40, L.y - 20, 80, 40, 8, '#c96f4a', '#3e4248', 2, { pitched: 4 });
                L = byId('stugorna');          // Västgötastugorna, smedernas hus
                for (let k = 0; k < 4; k++) B(L.x - 34 + k * 18, L.y - 6, 13, 9, 3.6, '#8e2b1f', '#2f3236', 3, { pitched: 3 });
            },

            build({ scene, byId: find, Y, lam, add, gold, nightMats, anim, U }) {
                const byId = (id) => { const L = find(id); return L.bx ? { x: L.bx, y: L.by } : L; };
                const WY = MT.WATER_Y;
                const sign = (text, x, y, z, ry, w, h, bg, color = '#fff') => {
                    const tex = U.textTexture(text, { w: 1024, h: Math.round((1024 * h) / w), bg, color, font: '800 ' + Math.round((1024 * h) / w * 0.62) + 'px Barlow, Arial' });
                    const face = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
                    face.userData.night = new THREE.Color(0xffffff); nightMats.push(face);
                    const side = lam(bg);
                    return add(new THREE.BoxGeometry(w, h, 0.3), [side, side, side, side, face, face], x, y, z, ry);
                };
                const glowPoints = (pos, size, color, base = 0.15) => {
                    const g = new THREE.BufferGeometry();
                    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
                    const m = new THREE.PointsMaterial({ size, color, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p);
                    anim.push({ night: (n) => (m.opacity = base + n * (1 - base)) });
                    return m;
                };
                const ctx = { scene, lam, Y, anim };

                // ---- Partnernas skyltfasader ----
                let L = byId('maestro');
                MT.Partners.storefront(ctx, 'maestro', { x: L.x, z: L.y, d: 34, w: 22, h: 5.5, front: [-1, 0] });
                sign('LIVS', L.x - 17.2, Y + 4.4, L.y + 8.5, -Math.PI / 2, 4, 1, '#2f8f46');
                L = byId('bruksrestaurangen');
                MT.Partners.storefront(ctx, 'bruksrestaurangen', { x: L.x, z: L.y, d: 24, w: 50, h: 8, front: [0, 1] });
                L = byId('frklarssons');
                MT.Partners.storefront(ctx, 'frklarssons', { x: L.x, z: L.y, d: 22, w: 30, h: 6.5, front: [0, -1] });

                // ---- Coop och butikerna i centrumhuset ----
                L = byId('centrumhuset');
                sign('COOP', L.x - 22, Y + 4.6, L.y - 14.2, Math.PI, 10, 2, '#1f7a43');
                add(new THREE.BoxGeometry(86, 2.4, 0.2), lam('#1d2733', '#ffe9b8'), L.x, Y + 1.8, L.y - 14.1);
                for (const [dx, t] of [[10, 'HÅRSTUDIO'], [24, 'FOTVÅRD'], [37, 'MOBILSERVICE']]) sign(t, L.x + dx, Y + 4.4, L.y - 14.2, Math.PI, 9, 1, '#2b2f35', '#f1ede4');

                // ---- Bruket: skorstenen, gjuteriet och dammluckan ----
                L = byId('gjuteriet');
                {
                    const br = lam('#8a3f2c');
                    const cx = L.x + 22, cz = L.y + 22;
                    add(new THREE.CylinderGeometry(1.7, 2.6, 34, 14), br, cx, Y + 17, cz);
                    add(new THREE.CylinderGeometry(1.9, 1.9, 1, 14), lam('#5a2a20'), cx, Y + 34.4, cz);
                    for (let k = 0; k < 10; k++) add(new THREE.BoxGeometry(1.6, 3, 0.2), lam('#2b2620', '#ffb070'), L.x - 25 + k * 5.6, Y + 7, L.y + 17.1);
                    sign('HÄLLEFORSNÄS BRUK · 1659', L.x, Y + 11.5, L.y - 17.2, Math.PI, 22, 1.8, '#2a2622', '#f1d38a');
                }
                L = byId('kolhuset');
                sign('KOLHUSTEATERN', L.x, Y + 8.6, L.y - 12.2, Math.PI, 18, 1.8, '#3b2a20', '#f6e7a6');
                L = byId('museet');
                sign('GJUTERIMUSEET', L.x, Y + 6.6, L.y - 12.2, Math.PI, 14, 1.4, '#2a2622', '#f1d38a');
                L = byId('jurss');
                sign('JÜRSS MEJERI', L.x, Y + 5.4, L.y - 10.2, Math.PI, 11, 1.2, '#2f5a36', '#f6f1e4');
                // dammluckan där ån rinner ut, med forsande vatten
                {
                    const stone = lam('#7c776e');
                    add(new THREE.BoxGeometry(4, 2.2, 26), stone, 650, WY + 0.8, 2030, -0.5);
                    const foam = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
                    foam.rotation.x = -Math.PI / 2; foam.rotation.z = 0.5; foam.position.set(662, WY + 0.06, 2036); scene.add(foam);
                    anim.push({ t: (t) => { foam.material.opacity = 0.32 + 0.12 * Math.sin(t * 6); } });
                }
                // herrgården: vita knutar, flaggstång
                L = byId('herrgarden');
                add(new THREE.CylinderGeometry(0.1, 0.12, 12, 6), lam('#f1f1ee'), L.x + 26, Y + 6, L.y);
                {
                    const flag = add(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshLambertMaterial({ color: 0x1f5fbf, side: THREE.DoubleSide }), L.x + 27.3, Y + 11.2, L.y);
                    const cross = add(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshLambertMaterial({ color: 0xffcc00, side: THREE.DoubleSide }), L.x + 27.3, Y + 11.2, L.y + 0.01);
                    const vcross = add(new THREE.PlaneGeometry(0.32, 1.6), new THREE.MeshLambertMaterial({ color: 0xffcc00, side: THREE.DoubleSide }), L.x + 26.9, Y + 11.2, L.y + 0.02);
                    anim.push({ t: (t) => { const w = Math.sin(t * 2.2) * 0.25; flag.rotation.y = w; cross.rotation.y = w; vcross.rotation.y = w; } });
                }

                // ---- Kyrkan och klockstapeln ----
                L = byId('kyrkan');
                {
                    const tx = L.x + 16, tz = L.y - 14, wood = lam('#3b2a20');
                    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new THREE.BoxGeometry(0.5, 16, 0.5), wood, tx + sx * 1.8, Y + 8, tz + sz * 1.8);
                    add(new THREE.BoxGeometry(4.4, 4, 4.4), lam('#4a3a2e'), tx, Y + 14, tz);
                    add(new THREE.ConeGeometry(3.4, 6, 4), lam('#2f3236'), tx, Y + 19, tz, Math.PI / 4);
                    add(new THREE.BoxGeometry(0.15, 2.4, 0.15), gold, tx, Y + 23, tz);
                    add(new THREE.BoxGeometry(1.2, 0.15, 0.15), gold, tx, Y + 23.5, tz);
                    add(new THREE.BoxGeometry(1.4, 4.5, 0.2), lam('#2b3a46', '#ffe0a6'), L.x - 7, Y + 4, L.y + 2.1);
                }

                // ---- Folkets hus ----
                L = byId('folketshus');
                sign('FOLKETS HUS', L.x, Y + 7.4, L.y - 15.2, Math.PI, 14, 1.6, '#b3202a');

                // ---- Skolan ----
                L = byId('skolan');
                {
                    const fence = lam('#3f4a3c');
                    for (let k = 0; k < 2; k++) {
                        const gx = L.x - 20 + k * 40;
                        add(new THREE.BoxGeometry(0.15, 2.6, 0.15), lam('#d9d5cc'), gx - 1.2, Y + 1.3, L.y + 28);
                        add(new THREE.BoxGeometry(0.15, 2.6, 0.15), lam('#d9d5cc'), gx + 1.2, Y + 1.3, L.y + 28);
                    }
                    add(new THREE.BoxGeometry(80, 0.9, 0.12), fence, L.x, Y + 0.45, L.y + 34);
                }

                // ---- Edströmsvallen: plan, mål, läktare och strålkastare ----
                L = byId('vallen');
                {
                    const grass = new THREE.MeshLambertMaterial({ color: 0x3f8a3c });
                    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(100, 62), grass);
                    pitch.rotation.x = -Math.PI / 2; pitch.position.set(L.x, Y + 0.05, L.y); scene.add(pitch);
                    const white = lam('#f4f4f0');
                    add(new THREE.BoxGeometry(100, 0.04, 0.3), white, L.x, Y + 0.08, L.y - 30.5);
                    add(new THREE.BoxGeometry(100, 0.04, 0.3), white, L.x, Y + 0.08, L.y + 30.5);
                    add(new THREE.BoxGeometry(0.3, 0.04, 62), white, L.x, Y + 0.08, L.y);
                    for (const s of [-1, 1]) {
                        add(new THREE.BoxGeometry(0.15, 2.4, 7.3), white, L.x + s * 49, Y + 1.2, L.y);
                        add(new THREE.BoxGeometry(0.15, 0.15, 7.3), white, L.x + s * 49, Y + 2.4, L.y);
                    }
                    add(new THREE.BoxGeometry(40, 3, 6), lam('#1f4f91'), L.x, Y + 1.5, L.y - 38);
                    sign('EDSTRÖMSVALLEN · BRUKETS BLÅ', L.x, Y + 4.4, L.y - 41.2, Math.PI, 22, 1.6, '#1f4f91');
                    const heads = [];
                    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
                        add(new THREE.CylinderGeometry(0.2, 0.3, 16, 6), lam('#7e848a'), L.x + sx * 54, Y + 8, L.y + sz * 34);
                        heads.push(L.x + sx * 54, Y + 16.4, L.y + sz * 34);
                    }
                    glowPoints(heads, 12, 0xfff4d6, 0.04);
                }

                // ---- Stationen: plattform, väderskydd och skylt ----
                L = byId('station');
                {
                    add(new THREE.BoxGeometry(90, 0.8, 8), lam('#a9a59c'), L.x, Y + 0.4, L.y);
                    add(new THREE.BoxGeometry(10, 0.3, 4), lam('#3f454c'), L.x - 20, Y + 3.2, L.y + 1);
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 2.6, 0.2), lam('#7e848a'), L.x - 20 + s * 4.6, Y + 1.9, L.y + 2.6);
                    sign('HÄLLEFORSNÄS', L.x + 10, Y + 3.2, L.y + 3.6, 0, 9, 1.1, '#1d3557');
                }

                // ---- Järnvägen med plankorsning och tåg som går förbi ----
                {
                    const rail = lam('#5a5148'), sleeper = lam('#4a3a2e');
                    const segs = [];
                    let total = 0;
                    for (let i = 0; i < RAIL.length - 1; i++) {
                        const [ax, ay] = RAIL[i], [bx, by] = RAIL[i + 1], len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
                        segs.push({ ax, ay, bx, by, len, ang, s0: total });
                        total += len;
                        const mx = (ax + bx) / 2, mz = (ay + by) / 2, nx = -Math.sin(ang), nz = Math.cos(ang);
                        for (const off of [-0.72, 0.72]) add(new THREE.BoxGeometry(len, 0.16, 0.12), rail, mx + nx * off, Y + 0.2, mz + nz * off, -ang);
                        add(new THREE.BoxGeometry(len, 0.08, 2.6), sleeper, mx, Y + 0.1, mz, -ang);
                    }
                    const at = (s) => {
                        s = Math.max(0, Math.min(total, s));
                        const g = segs.find((q) => s <= q.s0 + q.len) || segs[segs.length - 1];
                        const t = (s - g.s0) / g.len;
                        return { x: g.ax + (g.bx - g.ax) * t, z: g.ay + (g.by - g.ay) * t, ang: g.ang };
                    };
                    // plankorsningen vid Centralvägen
                    const cx = 1438, cz = 338, blink = [];
                    for (const s of [-1, 1]) {
                        const px = cx + s * 9, pz = cz + s * 5;
                        add(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 6), lam('#f1f1ee'), px, Y + 1.7, pz);
                        const x1 = add(new THREE.BoxGeometry(1.8, 0.22, 0.05), lam('#c8202a'), px, Y + 3.2, pz); x1.rotation.z = 0.7;
                        const x2 = add(new THREE.BoxGeometry(1.8, 0.22, 0.05), lam('#c8202a'), px, Y + 3.2, pz); x2.rotation.z = -0.7;
                        for (const d of [-0.3, 0.3]) {
                            const m = new THREE.MeshBasicMaterial({ color: 0x441010 });
                            const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); b.position.set(px + d, Y + 2.5, pz); scene.add(b);
                            blink.push({ m, d });
                        }
                    }
                    // tåget: tre vagnar, rött och vitt
                    const cars = [];
                    const red = lam('#c8202a'), white = lam('#eef1f4'), glass = lam('#1b2430', '#ffe2a8');
                    for (let c = 0; c < 3; c++) {
                        const grp = new THREE.Group();
                        const body = new THREE.Mesh(new THREE.BoxGeometry(24, 2.4, 3.1), white); body.position.y = 1.9; grp.add(body);
                        const band = new THREE.Mesh(new THREE.BoxGeometry(24.05, 0.7, 3.15), red); band.position.y = 1.1; grp.add(band);
                        const win = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 3.16), glass); win.position.y = 2.4; grp.add(win);
                        const roof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 2.8), lam('#5a5f66')); roof.position.y = 3.3; grp.add(roof);
                        grp.visible = false; scene.add(grp); cars.push(grp);
                    }
                    const PERIOD = 160, SPEED = 24;
                    let clock = 40, dir = 1;
                    anim.push({ dt: (dt) => {
                        clock += dt;
                        if (clock > PERIOD) { clock = 0; dir = -dir; }
                        const travel = (total + 160) / SPEED;
                        const on = clock < travel;
                        let s = clock * SPEED - 80;
                        if (dir < 0) s = total - s;
                        cars.forEach((grp, i) => {
                            grp.visible = on;
                            if (!on) return;
                            const p = at(s - dir * i * 24.6);
                            grp.position.set(p.x, Y + 0.2, p.z); grp.rotation.y = -p.ang;
                        });
                        // plankorsningen blinkar när tåget är nära
                        const near = on && Math.hypot(at(s).x - cx, at(s).z - cz) < 260;
                        const ph = Math.floor(clock * 2.5) % 2;
                        blink.forEach((b, i) => b.m.color.setHex(near && (i % 2) === ph ? 0xff2a2a : 0x441010));
                    } });
                }

                // ---- Spången runt Bruksdammen ----
                {
                    const plank = lam('#7a5a3c');
                    for (let i = 0; i < SPANG.length - 1; i++) {
                        const [ax, ay] = SPANG[i], [bx, by] = SPANG[i + 1], len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
                        add(new THREE.BoxGeometry(len, 0.18, 1.8), plank, (ax + bx) / 2, WY + 0.55, (ay + by) / 2, -ang);
                        for (let s = 6; s < len; s += 12) add(new THREE.CylinderGeometry(0.1, 0.1, 1, 5), plank, ax + Math.cos(ang) * s, WY + 0.15, ay + Math.sin(ang) * s);
                    }
                    // vindskydd vid spången
                    add(new THREE.BoxGeometry(5, 2.2, 3), lam('#6b4b33'), 120, Y + 1.1, 1640);
                }

                // ---- Stora Tallsjön: badbrygga och stege ----
                {
                    const wood = lam('#8a6a4a');
                    add(new THREE.BoxGeometry(26, 0.3, 2.4), wood, 2105, WY + 0.9, 1160);
                    add(new THREE.BoxGeometry(2.4, 0.3, 8), wood, 2117, WY + 0.9, 1160);
                    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 5), wood, 2094 + k * 7, WY + 0.2, 1161.3);
                    sign('TALLSJÖBADET', 2062, Y + 2.4, 1130, Math.PI / 2, 7, 1, '#1f5fbf');
                }

                // ---- Västgötastugorna: vita knutar ----
                L = byId('stugorna');
                for (let k = 0; k < 4; k++) {
                    const x0 = L.x - 34 + k * 18;
                    for (const dx of [0, 13]) add(new THREE.BoxGeometry(0.3, 3.6, 0.3), lam('#f1ede4'), x0 + dx, Y + 1.8, L.y - 6);
                }
            }
        }
    };
})();
