// ============================================================================
// CITIES/HALLEFORSNAS.JS – Hälleforsnäs, bruksorten i Sörmland
// Gatorna, sjöarna, järnvägen och skogarna kommer från OpenStreetMap och
// backarna från Lantmäteriets höjdmodell (se halleforsnas_karta.js och
// tools/halle_convert.py). Nollnivån är Coop vid Celsings allé.
// Bruket med Kolhuset, Bruksrestaurangen och Jürss ligger vid Bruksdammen
// i väster, stationen i norr och Stora Tallsjön i sydväst.
// Platser som saknas i kartdatan (kyrkan, Folkets hus, Edströmsvallen,
// Västgötastugorna, caféet) är utplacerade ungefär där de kan ligga.
// Koordinater i meter. x = öster, y = söder.
// ============================================================================
MT.CITIES = MT.CITIES || {};
(function () {
    const DATA = MT.HALLE_DATA;
    // Hus, träd, skyltar och övergångsställen som Claude Sonnet har beskrivit från gatubilderna (tools/halle_bilder.py)
    const PHOTO = MT.HALLE_PHOTO || {};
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
    // Järnvägen (Eskilstuna–Flen) genom stationen i norr
    // Kartfilen har banan dubblerad de första 36 punkterna (ut och tillbaka); här används den riktiga linjen, från nordväst (Eskilstuna) mot sydost (Flen)
    const RAIL = DATA.rail.slice(36);
    // Varåt fasaden vetter (mot närmaste gata)
    const FRONT = {"kolhuset": [0, -1], "bruksrestaurangen": [1, 0], "jurss": [0, 1], "gjuteriet": [1, 0], "museet": [1, 0], "herrgarden": [1, 0], "centrumhuset": [0, -1], "frklarssons": [0, -1], "maestro": [0, -1], "folketshus": [-1, 0], "kyrkan": [1, 0], "skolan": [0, -1], "vallen": [0, 1], "station": [0, -1], "stugorna": [0, 1]};

    MT.CITIES.halleforsnas = {
        id: 'halleforsnas',
        order: 0,
        name: 'Hälleforsnäs',
        title: 'HÄLLEFORSNÄS',
        stat: MT.HALLE_STAT || null,   // gatulivets statistik (bilfärger, människor), se tools/rorligt_stat.py
        noMissions: true,   // tills vidare inga Uber-uppdrag i Hälleforsnäs, bara att åka runt
        busColor: '#2e8b3d', busShare: 0.015,   // Sörmlandstrafikens gröna bussar, de går bara några gånger om dagen
        tagline: 'Riktiga gator och riktiga backar: Bruket, Kolhuset, Bruksdammen och stationen',
        terrain: DATA.terrain,
        mapVersion: 2,
        credits: 'Kartdata: © OpenStreetMaps bidragsgivare (ODbL) · Höjddata: Lantmäteriet',

        start: {
            pos: { x: 2052, y: 1039, angle: 0.29 },      // hemma på Rosenholmsvägen, en bit från laddaren
            area: 'Hemma',
            toast: 'Passet har börjat hemma på uppfarten. Hela byn har redan sett att Krutgumman är ute.',
            intro: { x: 1400, y: 1350, r: 720 }
        },
        bells: { x: 1560, y: 1130 },
        cityDistricts: ['Centrum'],
        loading: { water: 'Fyller Bruksdammen och mäter upp backarna…', landmarks: 'Bygger Bruket, Kolhuset och Edströmsvallen…' },

        // Flygresan: Flensvägen österut mot Skavsta
        airport: {
            name: 'Skavsta flygplats', badge: 'Skavsta', fare: 1150,
            box: [2580, 2340, 2720, 2520],
            fade: 'Flensvägen österut mot Skavsta…\nen timme och en halv senare',
            hours: 1.5, km: 130, battery: 20,
            back: { x: 2640, y: 2400, h: 3.73 },
            backToast: 'Hemma i Hälleforsnäs igen. Skavstaresan gav 13 mil på mätaren!'
        },

        chargeRace: {
            title: 'Laddracet till Bruket',
            fade: 'Laddkön på Flensvägen\nFörst till laddstolparna vid Bruket laddar billigast',
            arch: 'START · LADDRACET TILL BRUKET',
            signs: [{ x: 1900, y: 1874, road: [2209, 2083, 1810, 1813], text: 'BRUKET · KATRINEHOLM', bg: '#1f5fbf' }]
        },
        racers: ['Bolt-ligan', 'Brukstaxin', 'Sörmlandsskjutsen', 'Gjuteri-Gunnar', 'Kolhus-Kalle', 'Mellösa Express', 'Bäckåsens Bud'],
        rivals: ['Bolt-ligan', 'Brukstaxin', 'Sörmlandsskjutsen'],

        words: { stad: 'Hälleforsnäs', fint: 'Harpsund', folkligt: 'Flen' },

        adSites: [
            { road: 'Flensvägen', t: 0.55, side: 1 },
            { road: 'Centralvägen', t: 0.45, side: -1 },
            { road: 'Stationsvägen', t: 0.5, side: 1 },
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
                'Västgötastugorna, tack. Där bodde smederna. Jag vill se hur trångt de hade det.',
                'Kruttornet, tack. Där förvarade de krutet förr. Nu förvarar de mest utsikt.',
                'Jag ska till Kruttornet och fotografera. Jag har ingen kamera, men jag har gott minne.'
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
                'Bruksdammen, tack. Jag ska sitta i vindskyddet och tänka på livet.',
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
            W: DATA.W,
            H: DATA.H,
            forestFar: 46,      // mark längre än så från en gata blir skog

            land: [{ name: 'Hälleforsnäs', pts: [[0, 0], [DATA.W, 0], [DATA.W, DATA.H], [0, DATA.H]] }],
            lakes: DATA.lakes,
            islands: [],

            parks: [
                { name: 'Järnvägen', plaza: true, color: '#6f6a62', pts: ribbon(RAIL, 6) },
                ...DATA.forests.map((pts) => ({ name: 'Skog', forest: true, pts }))
            ],

            roads: DATA.roads,

            districts: [
                { id: 'bruket', name: 'Bruket', rect: [820, 1330, 1130, 1620], h: [7, 12], fp: [4, 8], density: 0.75, pitched: 0.6,
                  cols: ['#9a4a33', '#a85a3c', '#8a3f2c', '#d9c38f', '#b9b2a4'], roofs: ['#2f3236', '#3e4248'] },
                { id: 'centrum', name: 'Centrum', rect: [1280, 1300, 1820, 1720], h: [6.5, 10], fp: [3, 6], density: 0.5, pitched: 0.65,
                  cols: ['#efe6d2', '#e8d6a8', '#d9c08f', '#f2eadb', '#c9a27a', '#e3cfa4'], roofs: ['#3e4248', '#8a3b2a', '#2f3236'] },
                { id: 'stationen', name: 'Stationsområdet', rect: [1560, 280, 2000, 480], h: [6, 9], fp: [3, 5], density: 0.5, pitched: 0.95,
                  cols: ['#8e2b1f', '#e8c96a', '#efe9df', '#a33a2a', '#d9c38f'], roofs: ['#2f3236', '#8a3b2a', '#3e4248'] },
                { id: 'villor', name: 'Villaområdet', rect: [0, 0, 2700, 2800], h: [4.5, 7.5], fp: [2, 4], density: 0.29, pitched: 0.97,
                  cols: ['#8e2b1f', '#a33a2a', '#e8c96a', '#f1ede4', '#a9b8c6', '#b9c9a3', '#e3d3b3', '#c96f4a', '#efe9df'],
                  roofs: ['#2f3236', '#8a3b2a', '#3e4248', '#4a3a33'] }
            ],
            fallbackDistrict: 'villor',
            towers: [],

            landmarks: [
                { id: 'kolhuset', x: 1004, y: 1398, w: 60, d: 22, front: [0, -1], apron: 32 },
                { id: 'bruksrestaurangen', x: 1024, y: 1462, w: 50, d: 24, front: [1, 0], apron: 24 },
                { id: 'jurss', x: 1042, y: 1498, w: 30, d: 20, front: [0, 1], apron: 13 },
                { id: 'gjuteriet', x: 930, y: 1500, w: 58, d: 34, front: [1, 0], apron: 47 },
                { id: 'museet', x: 956, y: 1542, w: 36, d: 24, front: [1, 0], apron: 11 },
                { id: 'herrgarden', x: 1139, y: 1459, w: 36, d: 20, front: [1, 0], apron: 10 },
                { id: 'centrumhuset', x: 1397, y: 1414, w: 60, d: 26, front: [0, -1], apron: 14 },
                { id: 'frklarssons', x: 1449, y: 1416, w: 30, d: 22, front: [0, -1], apron: 14 },
                { id: 'maestro', x: 1399, y: 1662, w: 34, d: 22, front: [0, -1], apron: 16 },
                { id: 'folketshus', x: 1480, y: 1330, w: 44, d: 30, front: [-1, 0], apron: 18 },
                { id: 'kyrkan', x: 1560, y: 1130, w: 30, d: 44, front: [1, 0], apron: 14 },
                { id: 'skolan', x: 1300, y: 1470, w: 70, d: 36, front: [0, -1], apron: 43 },
                { id: 'vallen', x: 1117, y: 1131, w: 110, d: 70, front: [0, 1], apron: 21 },
                { id: 'station', x: 1739, y: 397, w: 80, d: 8, front: [0, -1], apron: 24 },
                { id: 'stugorna', x: 870, y: 1640, w: 70, d: 14, front: [0, 1], apron: 43 }
            ],

            stops: [
                { name: 'Hälleforsnäs station', x: 1809, y: 378, kind: 'station' },
                { name: 'Torget', x: 1745, y: 1470, kind: 'city' },
                { name: 'Coop', x: 1397, y: 1394, kind: 'shop' },
                { name: 'Frk Larssons Café', x: 1449, y: 1400, kind: 'cafe', partner: 'frklarssons' },
                { name: 'Maestro Pizzeria', x: 1399, y: 1646, kind: 'pizza', partner: 'maestro' },
                { name: 'Bruksrestaurangen', x: 1044, y: 1462, kind: 'restaurant', partner: 'bruksrestaurangen' },
                { name: 'Femhundra grader', x: 942, y: 1566, kind: 'restaurant' },
                { name: 'Kolhusteatern', x: 1004, y: 1382, kind: 'theater' },
                { name: 'Gjuterimuseet', x: 978, y: 1542, kind: 'sight' },
                { name: 'Jürss Mejeri', x: 1042, y: 1514, kind: 'sight' },
                { name: 'Kruttornet', x: 540, y: 1530, kind: 'sight' },
                { name: 'Celsings allé', x: 1533, y: 1210, kind: 'sight' },
                { name: 'Västgötastugorna', x: 870, y: 1652, kind: 'sight' },
                { name: 'Folkets hus', x: 1454, y: 1330, kind: 'event' },
                { name: 'Kyrkan', x: 1580, y: 1130, kind: 'church' },
                { name: 'Bruksskolan', x: 1300, y: 1448, kind: 'school' },
                { name: 'Edströmsvallen', x: 1117, y: 1171, kind: 'sport' },
                { name: 'Bruksdammen', x: 262, y: 1490, kind: 'nature' },
                { name: 'Stora Tallsjön, badplatsen', x: 700, y: 2330, kind: 'nature' },
                { name: 'Kvarngatan', x: 2000, y: 2050, kind: 'home' },
                { name: 'Kärrgatan', x: 1300, y: 1080, kind: 'home' },
                { name: 'Rosenholmsvägen', x: 1990, y: 1020, kind: 'home' },
                { name: 'Malmvägen', x: 700, y: 1670, kind: 'home' },
                { name: 'Linnévägen', x: 1600, y: 1600, kind: 'home' },
                { name: 'Edströms väg', x: 1000, y: 965, kind: 'home' },
                { name: 'Annebergsvägen', x: 870, y: 1800, kind: 'home' },
                { name: 'Alpnäsvägen', x: 1686, y: 766, kind: 'home' },
                { name: 'Gjutaren', x: 1630, y: 1008, kind: 'home' },
                { name: 'Parkgatan', x: 1710, y: 1758, kind: 'home' },
                { name: 'Åsgatan', x: 2400, y: 2220, kind: 'home' }
            ],

            airport: { name: 'Skavsta flygplats', x: 2696, y: 2438 },

            chargers: [
                { name: 'Laddstolparna vid Bruket', x: 1185, y: 1605, price: 3.5, race: true },
                { name: 'Laddplatsen vid Coop', x: 1345, y: 1345, price: 4 },
                { name: 'Hemma på uppfarten', x: 2075, y: 1075, price: 1.2 }
            ],

            chargeRace: { start: [2300, 2152] },

            hotspots: ['Torget', 'Hälleforsnäs station', 'Maestro Pizzeria', 'Bruksrestaurangen', 'Frk Larssons Café', 'Coop', 'Kolhusteatern', 'Edströmsvallen'],

            ferryDocks: [],
            ferryRoute: [],
            // Kanoter på Bruksdammen
            boatLoops: [[[300, 1000], [480, 1080], [560, 1250], [420, 1270], [300, 1230], [200, 1100]]],
            mooredBoats: [],
            signs: PHOTO.signs || [],
            signals: PHOTO.signals, crossings: PHOTO.cross,
            photoTrees: PHOTO.trees, photoHouses: PHOTO.houses,
            // Utanför kartan: skog, åkrar och en och annan röd gård
            outskirts: { buildings: 0.06, h: [4.5, 7], size: [9, 15], cols: ['#8e2b1f', '#a33a2a', '#efe9df', '#e8c96a'], roofs: ['#2f3236', '#8a3b2a'], trees: 7 }
        },

        // ---------------- Landmärken ----------------
        landmarks: {
            boxes({ byId: find, B }) {
                const brick = '#9a4a33', dark = '#2f3236';
                const box = (id, h, col, roof, style, pitched) => {
                    const L = find(id);
                    B(L.x - L.w / 2, L.y - L.d / 2, L.w, L.d, h, col, roof, style, pitched ? { pitched } : undefined);
                };
                box('kolhuset', 8, '#7f776a', dark, 0);   // väggarna; tunnvalvet byggs i build()          // stora kolhuset från 1800-talet, nu sommarteater
                box('bruksrestaurangen', 8, brick, dark, 2, 4);
                box('gjuteriet', 13, '#a85a3c', dark, 0, 4);          // gjuterihallen
                box('museet', 8, '#8a3f2c', dark, 2, 3);              // Gjuterimuseet
                box('jurss', 6, '#f1ede4', '#3e4248', 2, 3);
                box('herrgarden', 7.5, '#c8733d', '#2f3236', 2, 5.5);    // bruksherrgården
                box('centrumhuset', 6, '#d9d2c4', '#3e4248', 2);      // Coop och butikerna
                box('frklarssons', 6.5, '#f6efe4', '#5a4a44', 2, 3);
                box('maestro', 5.5, '#efe6d2', '#3e4248', 2, 3);
                box('folketshus', 9, '#e8d6a8', '#3e4248', 2, 4);
                box('kyrkan', 9, '#9a5a44', dark, 3, 9);
                box('skolan', 8, '#c96f4a', '#3e4248', 2, 4);
                const S = find('stugorna');                           // Västgötastugorna, smedernas hus
                for (let k = 0; k < 4; k++) B(S.x - 34 + k * 18, S.y - 4.5, 13, 9, 3.6, '#8e2b1f', '#2f3236', 3, { pitched: 3 });
            },

            build({ scene, byId: find, Y, lam, add, gold, nightMats, anim, U }) {
                const WY = MT.WATER_Y;
                const sign = (text, x, y, z, ry, w, h, bg, color = '#fff') => {
                    const tex = U.textTexture(text, { w: 1024, h: Math.round((1024 * h) / w), bg, color, font: '800 ' + Math.round((1024 * h) / w * 0.62) + 'px Barlow, Arial' });
                    const face = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
                    face.userData.night = new THREE.Color(0xffffff); nightMats.push(face);
                    const side = lam(bg);
                    return add(new THREE.BoxGeometry(w, h, 0.3), [side, side, side, side, face, face], x, y, z, ry);
                };
                // skylt på den fasad som vetter mot gatan
                const face = (id, text, yy, w, h, bg, color, shift = 0) => {
                    const L = find(id), f = FRONT[id];
                    if (f[1] !== 0) return sign(text, L.x + shift, Y + yy, L.y + f[1] * (L.d / 2 + 0.2), f[1] < 0 ? Math.PI : 0, w, h, bg, color);
                    return sign(text, L.x + f[0] * (L.w / 2 + 0.2), Y + yy, L.y + shift, f[0] > 0 ? Math.PI / 2 : -Math.PI / 2, w, h, bg, color);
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
                const shop = (id, h) => {
                    const L = find(id), f = FRONT[id];
                    MT.Partners.storefront(ctx, id, { x: L.x, z: L.y, w: f[1] !== 0 ? L.w : L.d, d: f[1] !== 0 ? L.d : L.w, h, front: f });
                };

                // ---- Partnernas skyltfasader ----
                shop('maestro', 5.5);
                face('maestro', 'LIVS', 4.4, 4, 1, '#2f8f46', '#fff', 12);
                shop('bruksrestaurangen', 8);
                shop('frklarssons', 6.5);

                // ---- Coop och butikerna ----
                face('centrumhuset', 'COOP', 4.6, 10, 2, '#1f7a43', '#fff', -16);
                face('centrumhuset', 'HÅRSTUDIO', 4.4, 9, 1, '#2b2f35', '#f1ede4', 6);
                face('centrumhuset', 'MOBILSERVICE', 4.4, 9, 1, '#2b2f35', '#f1ede4', 19);

                // ---- Bruket ----
                {
                    const L = find('gjuteriet'), br = lam('#8a3f2c');
                    const cx = L.x + L.w / 2 - 6, cz = L.y + L.d / 2 - 6;
                    add(new THREE.CylinderGeometry(1.7, 2.6, 34, 14), br, cx, Y + 17, cz);
                    add(new THREE.CylinderGeometry(1.9, 1.9, 1, 14), lam('#5a2a20'), cx, Y + 34.4, cz);
                    face('gjuteriet', 'HÄLLEFORSNÄS BRUK · 1659', 11.5, 22, 1.8, '#2a2622', '#f1d38a');
                }
                face('kolhuset', 'KOLHUSTEATERN', 8.6, 18, 1.8, '#3b2a20', '#f6e7a6');
                face('museet', 'GJUTERIMUSEET', 6.6, 14, 1.4, '#2a2622', '#f1d38a');
                face('jurss', 'JÜRSS MEJERI', 5.4, 11, 1.2, '#2f5a36', '#f6f1e4');
                face('folketshus', 'FOLKETS HUS', 7.4, 14, 1.6, '#b3202a');
                face('skolan', 'BRUKSSKOLAN', 6.4, 14, 1.4, '#2b3a46', '#f1ede4');

                // ---- Kolhuset: stenhus med tunnvalv och rundbågiga portar i gaveln ----
                {
                    const L = find('kolhuset'), stone = lam('#7f776a'), roofM = lam('#2f3236'), door = lam('#2b221b'), niche = lam('#6b645a'), light = lam('#cfc7b6');
                    const rx = L.d / 2 + 0.4, ry = 7.5, pts = [];
                    for (let k = 0; k <= 14; k++) { const t = Math.PI * k / 14; pts.push(new THREE.Vector2(Math.cos(t) * rx, Math.sin(t) * ry)); }
                    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: L.w + 0.8, bevelEnabled: false });
                    g.translate(0, 0, -(L.w + 0.8) / 2);
                    const vault = add(g, [stone, roofM], L.x, Y + 8, L.y, Math.PI / 2);
                    const arch = (w, h, dp) => {
                        const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, h - w / 2); sh.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); sh.lineTo(w / 2, 0); sh.closePath();
                        return new THREE.ExtrudeGeometry(sh, { depth: dp, bevelEnabled: false });
                    };
                    const ex = L.x + L.w / 2 + 0.02;                           // gaveln mot gården: två portar och tre blinda nischer
                    for (const dz of [-5.2, 5.2]) {
                        add(arch(4.6, 5.6, 0.1), light, ex, Y, L.y + dz, Math.PI / 2);
                        add(arch(3.4, 4.8, 0.2), door, ex + 0.02, Y, L.y + dz, Math.PI / 2);
                    }
                    for (const dz of [-9, 0, 9]) add(arch(2.2, 4.4, 0.08), niche, ex, Y + 2.2, L.y + dz, Math.PI / 2);
                    for (let k = -2; k <= 2; k++) add(arch(2.4, 4.2, 0.08), niche, L.x + k * 11, Y + 1.5, L.y - L.d / 2 - 0.02, 0);   // långsidans blinda nischer
                }

                // ---- Herrgården: mittrisalit med gavel, spetsbågefönster och fialer ----
                {
                    const L = find('herrgarden'), wall = lam('#c8733d'), roofM = lam('#2f3236'), white = lam('#efe9dc'), glass = lam('#2a3340');
                    const z0 = L.y - L.d / 2;                                  // fasaden mot norr, mot Kolhuset och dammen
                    add(new THREE.BoxGeometry(12, 11, 3), wall, L.x, Y + 5.5, z0 - 1.5);
                    const tri = new THREE.Shape([new THREE.Vector2(-6.4, 0), new THREE.Vector2(6.4, 0), new THREE.Vector2(0, 4.2)]);
                    const tg = new THREE.ExtrudeGeometry(tri, { depth: 3.6, bevelEnabled: false });
                    add(tg, [wall, roofM], L.x, Y + 11, z0 - 3.2, 0);
                    for (const sx of [-6.1, 6.1]) { add(new THREE.BoxGeometry(0.6, 11.4, 0.5), white, L.x + sx, Y + 5.7, z0 - 3.05); add(new THREE.ConeGeometry(0.55, 2.4, 4), white, L.x + sx, Y + 12.4, z0 - 3.05, Math.PI / 4); }
                    const arch = (w, h) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, h - w / 2); sh.lineTo(0, h); sh.lineTo(w / 2, h - w / 2); sh.lineTo(w / 2, 0); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); };
                    for (const dx of [-3.4, 0, 3.4]) { add(arch(1.5, 2.8), white, L.x + dx, Y + 7.4, z0 - 3.04, 0); add(arch(1.1, 2.4), glass, L.x + dx, Y + 7.5, z0 - 3.1, 0); }
                }

                // herrgården: flaggstång med vajande flagga
                {
                    const L = find('herrgarden'), fx = L.x + L.w / 2 + 8;
                    add(new THREE.CylinderGeometry(0.1, 0.12, 12, 6), lam('#f1f1ee'), fx, Y + 6, L.y);
                    const flag = add(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshLambertMaterial({ color: 0x1f5fbf, side: THREE.DoubleSide }), fx + 1.3, Y + 11.2, L.y);
                    const cross = add(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshLambertMaterial({ color: 0xffcc00, side: THREE.DoubleSide }), fx + 1.3, Y + 11.2, L.y + 0.01);
                    const vcross = add(new THREE.PlaneGeometry(0.32, 1.6), new THREE.MeshLambertMaterial({ color: 0xffcc00, side: THREE.DoubleSide }), fx + 0.9, Y + 11.2, L.y + 0.02);
                    anim.push({ t: (t) => { const w = Math.sin(t * 2.2) * 0.25; flag.rotation.y = w; cross.rotation.y = w; vcross.rotation.y = w; } });
                }

                // ---- Kyrkan och klockstapeln ----
                {
                    const L = find('kyrkan');
                    const tx = L.x + L.w / 2 + 7, tz = L.y - L.d / 2 + 6, wood = lam('#3b2a20');
                    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new THREE.BoxGeometry(0.5, 16, 0.5), wood, tx + sx * 1.8, Y + 8, tz + sz * 1.8);
                    add(new THREE.BoxGeometry(4.4, 4, 4.4), lam('#4a3a2e'), tx, Y + 14, tz);
                    add(new THREE.ConeGeometry(3.4, 6, 4), lam('#2f3236'), tx, Y + 19, tz, Math.PI / 4);
                    add(new THREE.BoxGeometry(0.15, 2.4, 0.15), gold, tx, Y + 23, tz);
                    add(new THREE.BoxGeometry(1.2, 0.15, 0.15), gold, tx, Y + 23.5, tz);
                }

                // ---- Edströmsvallen: plan, mål, läktare och strålkastare ----
                {
                    const L = find('vallen');
                    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(96, 56, 12, 8), new THREE.MeshLambertMaterial({ color: 0x3f8a3c }));
                    pitch.rotation.x = -Math.PI / 2; pitch.position.set(L.x, Y + 0.05, L.y); scene.add(pitch);
                    const white = lam('#f4f4f0');
                    add(new THREE.BoxGeometry(96, 0.04, 0.3), white, L.x, Y + 0.08, L.y - 27.5);
                    add(new THREE.BoxGeometry(96, 0.04, 0.3), white, L.x, Y + 0.08, L.y + 27.5);
                    add(new THREE.BoxGeometry(0.3, 0.04, 56), white, L.x, Y + 0.08, L.y);
                    for (const s of [-1, 1]) {
                        add(new THREE.BoxGeometry(0.15, 2.4, 7.3), white, L.x + s * 46, Y + 1.2, L.y);
                        add(new THREE.BoxGeometry(0.15, 0.15, 7.3), white, L.x + s * 46, Y + 2.4, L.y);
                    }
                    add(new THREE.BoxGeometry(40, 3, 4), lam('#1f4f91'), L.x, Y + 1.5, L.y + 31.5);
                    sign('EDSTRÖMSVALLEN · BRUKETS BLÅ', L.x, Y + 4.4, L.y + 33.7, 0, 22, 1.6, '#1f4f91');
                    const heads = [];
                    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
                        add(new THREE.CylinderGeometry(0.2, 0.3, 16, 6), lam('#7e848a'), L.x + sx * 52, Y + 8, L.y + sz * 31);
                        heads.push(L.x + sx * 52, Y + 16.4, L.y + sz * 31);
                    }
                    glowPoints(heads, 12, 0xfff4d6, 0.04);
                }

                // ---- Stationen: plattform, väderskydd och skylt ----
                {
                    const L = find('station');
                    add(new THREE.BoxGeometry(L.w, 0.8, L.d), lam('#a9a59c'), L.x, Y + 0.4, L.y);
                    add(new THREE.BoxGeometry(10, 0.3, 4), lam('#3f454c'), L.x - 20, Y + 3.2, L.y);
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 2.6, 0.2), lam('#7e848a'), L.x - 20 + s * 4.6, Y + 1.9, L.y + 1.6);
                    sign('HÄLLEFORSNÄS', L.x + 10, Y + 3.2, L.y + 2.6, 0, 9, 1.1, '#1d3557');
                }

                // ---- Järnvägen med plankorsning och tåg som går förbi ----
                {
                    const parts = [], box = new THREE.BoxGeometry(1, 1, 1);
                    const segs = [];
                    let total = 0;
                    for (let i = 0; i < RAIL.length - 1; i++) {
                        const [ax, ay] = RAIL[i], [bx, by] = RAIL[i + 1], len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
                        segs.push({ ax, ay, bx, by, len, ang, s0: total });
                        total += len;
                        const mx = (ax + bx) / 2, mz = (ay + by) / 2, nx = -Math.sin(ang), nz = Math.cos(ang);
                        for (const off of [-0.72, 0.72]) parts.push({ geo: box, color: '#5a5148', matrix: U.m4(mx + nx * off, Y + 0.2, mz + nz * off, 0, -ang, 0, len + 0.1, 0.16, 0.12) });
                        parts.push({ geo: box, color: '#4a3a2e', matrix: U.m4(mx, Y + 0.1, mz, 0, -ang, 0, len + 0.1, 0.08, 2.6) });
                    }
                    scene.add(new THREE.Mesh(U.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
                    const at = (s) => {
                        s = Math.max(0, Math.min(total, s));
                        const g = segs.find((q) => s <= q.s0 + q.len) || segs[segs.length - 1];
                        const t = (s - g.s0) / g.len;
                        return { x: g.ax + (g.bx - g.ax) * t, z: g.ay + (g.by - g.ay) * t, ang: g.ang };
                    };
                    // plankorsningen vid Eskilstunavägen
                    const cx = 2122, cz = 409, blink = [];
                    for (const s of [-1, 1]) {
                        const px = cx + s * 9, pz = cz + s * 6;
                        add(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 6), lam('#f1f1ee'), px, Y + 1.7, pz);
                        const x1 = add(new THREE.BoxGeometry(1.8, 0.22, 0.05), lam('#c8202a'), px, Y + 3.2, pz); x1.rotation.z = 0.7;
                        const x2 = add(new THREE.BoxGeometry(1.8, 0.22, 0.05), lam('#c8202a'), px, Y + 3.2, pz); x2.rotation.z = -0.7;
                        for (const d of [-0.3, 0.3]) {
                            const m = new THREE.MeshBasicMaterial({ color: 0x441010 });
                            const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); b.position.set(px + d, Y + 2.5, pz); scene.add(b);
                            blink.push({ m, d });
                        }
                    }
                    // Tåget: Mälartågs regionaltåg, tre vagnar. Går efter klockan i spelet.
                    // PRELIMINÄR tidtabell (minuter efter midnatt vid stationen). Byt mot den riktiga när den finns:
                    //   mot Flen (sydost, +1) och mot Eskilstuna (nordväst, -1).
                    const hm = (h, m) => h * 60 + m;
                    const TIDTABELL = [];
                    for (let h = 6; h <= 22; h += 2) TIDTABELL.push({ t: hm(h, 29), dir: 1 });        // mot Flen
                    for (let h = 7; h <= 21; h += 2) TIDTABELL.push({ t: hm(h, 30), dir: -1 });       // mot Eskilstuna
                    TIDTABELL.push({ t: hm(20, 30), dir: -1 });
                    const cars = [];
                    const white = lam('#eceff2'), blue = lam('#1f4e8c'), glass = lam('#1b2430', '#ffe2a8'), grey = lam('#5a5f66'), dark = lam('#2b2f35');
                    for (let c = 0; c < 3; c++) {
                        const grp = new THREE.Group();
                        const add2 = (g, m, y, z = 0, x = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); grp.add(q); return q; };
                        add2(new THREE.BoxGeometry(24, 2.7, 3.1), white, 2.15);                    // vagnskropp
                        add2(new THREE.BoxGeometry(24.05, 0.75, 3.14), blue, 1.15);                // blått band
                        add2(new THREE.BoxGeometry(21.6, 0.85, 3.16), glass, 2.55);                // fönsterband
                        add2(new THREE.BoxGeometry(23.4, 0.35, 2.7), grey, 3.65);                  // tak
                        add2(new THREE.BoxGeometry(24, 0.5, 2.2), dark, 0.55);                     // underrede
                        if (c === 1) {                                                           // strömavtagare på mittvagnen
                            add2(new THREE.BoxGeometry(0.15, 1.5, 0.15), dark, 4.5, 0, 0);
                            add2(new THREE.BoxGeometry(0.2, 0.08, 2.0), dark, 5.3, 0, 0);
                        }
                        if (c === 0 || c === 2) {                                                // förarhytt: snedställd framruta och lykta
                            const f = c === 0 ? 1 : -1;
                            add2(new THREE.BoxGeometry(0.4, 1.3, 2.7), glass, 2.5, 0, f * 12.1);
                            add2(new THREE.BoxGeometry(0.2, 0.3, 0.5), lam('#fff6d8', '#fff6d8'), 1.1, 0.9, f * 12.15);
                            add2(new THREE.BoxGeometry(0.2, 0.3, 0.5), lam('#fff6d8', '#fff6d8'), 1.1, -0.9, f * 12.15);
                        }
                        grp.visible = false; scene.add(grp); cars.push(grp);
                    }
                    // vilken sträcka längs banan (m) som stationen ligger vid
                    let sSt = 0, best = 1e9;
                    for (const q of segs) for (let k = 0; k <= 10; k++) {
                        const px = q.ax + (q.bx - q.ax) * k / 10, py = q.ay + (q.by - q.ay) * k / 10, d = Math.hypot(px - 1739, py - 380);
                        if (d < best) { best = d; sSt = q.s0 + q.len * k / 10; }
                    }
                    const stP = at(sSt); MT.TrainState = { atStation: false, count: 0, x: stP.x, y: stP.z };   // läses av provkörningen (js/trainride.js)
                    let lastKey = null;
                    const V = 24, DEC = 1.0, TD = V / DEC, DW = 30;                              // fart m/s, bromsning m/s², stopptid s
                    const dist = (tau) => {                                                      // sträcka framför stoppläget som funktion av tiden (s) från mitten av uppehållet
                        const a = Math.abs(tau) - DW / 2;
                        if (a <= 0) return 0;
                        const d = a <= TD ? 0.5 * DEC * a * a : 0.5 * DEC * TD * TD + V * (a - TD);
                        return tau < 0 ? -d : d;
                    };
                    const secPerGameMin = () => 60 / (MT.CFG.gameMinutesPerSecond * ((MT.Game && MT.Game.clockScale) || 1));
                    let near = false;
                    anim.push({ dt: () => {
                        const G = MT.Game; if (!G || !G.S) return;
                        const now = G.S.hour * 60, k = secPerGameMin();
                        let act = null;
                        for (const e of TIDTABELL) {
                            let dm = now - e.t; if (dm > 720) dm -= 1440; if (dm < -720) dm += 1440;
                            const tau = dm * k;
                            if (Math.abs(tau) < DW / 2 + TD + 14) { act = { e, tau }; break; }
                        }
                        const key = act ? act.e.t + ':' + act.e.dir : null;
                        if (key !== lastKey) { lastKey = key; if (key) MT.TrainState.count++; }
                        MT.TrainState.atStation = !!act && Math.abs(act.tau) < DW / 2;
                        cars.forEach((grp) => { grp.visible = !!act; });
                        near = false;
                        if (act) {
                            const sc = sSt + act.e.dir * dist(act.tau);                        // mittvagnens läge längs banan
                            cars.forEach((grp, i) => {
                                const p = at(sc + act.e.dir * (1 - i) * 24.6);                  // vagn 0 går först
                                grp.position.set(p.x, Y + 0.2, p.z); grp.rotation.y = -p.ang + (act.e.dir < 0 ? Math.PI : 0);
                            });
                            const f = at(sSt + act.e.dir * dist(act.tau));
                            near = Math.hypot(f.x - cx, f.z - cz) < 260;
                        }
                        const ph = Math.floor(performance.now() / 400) % 2;
                        blink.forEach((b, i) => b.m.color.setHex(near && (i % 2) === ph ? 0xff2a2a : 0x441010));
                    } });
                }

                // ---- Vindskyddet vid Bruksdammen ----
                add(new THREE.BoxGeometry(5, 2.2, 3), lam('#6b4b33'), 232, Y + 1.1, 1462);

                // ---- Stora Tallsjön: badbrygga och stege ----
                {
                    const wood = lam('#8a6a4a');
                    add(new THREE.BoxGeometry(2.4, 0.3, 26), wood, 655, WY + 0.9, 2380);
                    add(new THREE.BoxGeometry(8, 0.3, 2.4), wood, 655, WY + 0.9, 2392);
                    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 5), wood, 656.3, WY + 0.2, 2370 + k * 7);
                }

                // ---- Västgötastugorna: vita knutar ----
                {
                    const L = find('stugorna');
                    for (let k = 0; k < 4; k++) {
                        const x0 = L.x - 34 + k * 18;
                        for (const dx of [0, 13]) add(new THREE.BoxGeometry(0.3, 3.6, 0.3), lam('#f1ede4'), x0 + dx, Y + 1.8, L.y - 4.5);
                    }
                }
            }
        }
    };
})();
