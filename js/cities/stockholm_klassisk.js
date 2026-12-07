// ============================================================================
// CITIES/STOCKHOLM_KLASSISK.JS – den första, påhittade miniatyrversionen av Stockholm: öar, vatten, gator, broar,
// parker, hållplatser, landmärken och allt som är typiskt för stan.
// Koordinater i meter. x = öster, y = söder (y växer nedåt som på en karta).
// Lägg gärna till egna gator, hållplatser eller laddstationer här!
// ============================================================================
MT.CITIES = MT.CITIES || {};
MT.CITIES.stockholm_klassisk = {
    id: 'stockholm_klassisk',
    order: 60,
    name: 'Stockholm (klassisk)',
    title: 'STOCKHOLM',
    tagline: 'Söder, Gamla stan, Finlandsfärjorna och 222:an',

    // Var passet börjar och vad som visas då
    start: {
        pos: { x: 2290, y: 1846, angle: 0 },          // Stadsgårdsleden, Finlandsfärjorna till vänster
        area: 'Stadsgårdskajen',
        toast: 'Passet har börjat. Finlandsfärjorna ligger vid kaj till vänster om dig.',
        intro: { x: 1960, y: 1560, r: 560 }            // kameran cirklar här bakom startskärmen
    },
    bells: { x: 1880, y: 1505 },                       // Storkyrkans klockor slår varje hel timme
    cityDistricts: ['Norrmalm / City', 'Östermalm'],   // här låter det mer stad
    loading: { water: 'Fyller Mälaren och Saltsjön…', landmarks: 'Bygger Stadshuset, Globen och Kaknästornet…' },

    // Flygresan: kör ut på E4 norrut (kartkanten) så går det fort
    airport: {
        name: 'Arlanda flygplats', badge: 'Arlanda', fare: 690,
        box: [1670, -200, 1910, 70],
        fade: 'E4 norrut mot Arlanda…\n38 minuter senare',
        hours: 1.3, km: 84, battery: 30,
        back: { x: 1795, y: 190, h: Math.PI / 2 },
        backToast: 'Tillbaka vid Norrtull. Arlanda-resan gav extra mil på mätaren!'
    },

    // Laddracet: start, skyltar och vilka som tävlar
    chargeRace: {
        title: 'Laddracet på 222:an',
        fade: 'Laddkön på 222:an\nFörst till Supercharger Nacka Forum laddar billigast',
        arch: 'START · LADDRACET PÅ 222:AN',
        signs: [{ x: 3060, y: 1975, road: [2980, 1962, 3600, 2060], text: '222  VÄRMDÖ · NACKA', bg: '#1f5fbf' }]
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
        { road: 'Folkungagatan – Värmdöleden', t: 0.66, side: -1 },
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
        W: 3600,
        H: 3000,

        // --- Landmassor (allt annat är vatten: Mälaren, Riddarfjärden, Saltsjön...) ---
        land: [
            { name: 'Norra fastlandet', pts: [[0,0],[3600,0],[3600,1170],[2950,1175],[2790,1200],[2770,1235],[2300,1235],[2292,1168],[2186,1168],[2172,1262],[2160,1345],[2060,1350],[2045,1265],[1625,1268],[1625,722],[0,722]] },
            { name: 'Kungsholmen', pts: [[420,770],[1585,770],[1585,1245],[1565,1300],[1400,1305],[800,1310],[420,1295]] },
            { name: 'Gamla stan', pts: [[1745,1360],[1965,1355],[2000,1440],[1985,1600],[1930,1665],[1790,1670],[1748,1600],[1742,1480]] },
            { name: 'Helgeandsholmen', pts: [[1805,1298],[1920,1298],[1920,1336],[1805,1336]] },
            { name: 'Riddarholmen', pts: [[1640,1420],[1705,1412],[1708,1565],[1662,1585],[1635,1500]] },
            { name: 'Skeppsholmen', pts: [[2150,1410],[2330,1400],[2352,1490],[2250,1542],[2160,1520]] },
            { name: 'Kastellholmen', pts: [[2282,1565],[2342,1558],[2348,1598],[2288,1604]] },
            { name: 'Djurgården', pts: [[2582,1345],[2680,1292],[2860,1288],[3000,1232],[3600,1232],[3600,1520],[3200,1622],[2900,1660],[2700,1652],[2640,1565],[2592,1430]] },
            { name: 'Långholmen', pts: [[730,1650],[950,1640],[962,1742],[760,1762]] },
            { name: 'Södermalm', pts: [[1000,1725],[1862,1715],[1960,1760],[2200,1790],[2850,1800],[2930,1868],[2930,2400],[2400,2440],[2050,2445],[1500,2440],[1050,2420],[990,2200],[980,1900]] },
            { name: 'Södra fastlandet', pts: [[0,2380],[940,2400],[985,2480],[1100,2530],[2000,2530],[2950,2515],[2970,2440],[2970,1872],[3100,1840],[3600,1880],[3600,3000],[0,3000]] }
        ],

        // --- Sjöar inne i land ---
        lakes: [
            { name: 'Brunnsviken', pts: [[1880,0],[2160,0],[2130,330],[2010,400],[1915,330]] }
        ],

        // --- Parker & natur (forest: true = tät skog) ---
        parks: [
            { name: 'Hagaparken', pts: [[1420,0],[1860,0],[1880,380],[1600,400],[1420,300]] },
            { name: 'Ulriksdal', pts: [[0,0],[700,0],[650,500],[300,650],[0,650]], forest: true },
            { name: 'Vasaparken', pts: [[1580,560],[1740,560],[1740,632],[1580,632]] },
            { name: 'Observatorielunden', pts: [[1690,760],[1765,760],[1765,840],[1690,840]] },
            { name: 'Humlegården', pts: [[2180,700],[2300,700],[2300,782],[2180,782]] },
            { name: 'Kungsträdgården', pts: [[1935,1160],[1995,1160],[1995,1238],[1935,1238]] },
            { name: 'Rålambshovsparken', pts: [[560,1170],[780,1170],[780,1262],[560,1262]] },
            { name: 'Kronobergsparken', pts: [[1100,900],[1240,900],[1240,1010],[1100,1010]] },
            { name: 'Långholmen', pts: [[730,1650],[950,1640],[962,1742],[760,1762]] },
            { name: 'Skinnarviksberget', pts: [[1100,1790],[1400,1790],[1400,1835],[1100,1850]] },
            { name: 'Tantolunden', pts: [[1120,2140],[1420,2240],[1420,2400],[1100,2400],[1060,2250]] },
            { name: 'Vitabergsparken', pts: [[2380,2000],[2520,2000],[2520,2120],[2380,2120]] },
            { name: 'Djurgården', pts: [[2620,1350],[2860,1300],[3600,1245],[3600,1510],[3200,1610],[2920,1625],[2880,1588],[2700,1580],[2630,1440]] },
            { name: 'Ladugårdsgärdet', pts: [[2985,520],[3550,500],[3550,1120],[2985,1130]], field: true },
            { name: 'Nyckelviken', pts: [[3300,1880],[3600,1900],[3600,2250],[3350,2200],[3280,2080]], forest: true },
            { name: 'Nackareservatet', pts: [[3350,2450],[3600,2450],[3600,3000],[3300,3000]], forest: true },
            { name: 'Hammarbyskogen', pts: [[1100,2700],[1700,2700],[1700,3000],[1100,3000]], forest: true },
            { name: 'Västberga', pts: [[0,2650],[500,2700],[500,3000],[0,3000]], forest: true }
        ],

        // --- Gator & broar: w = bredd i meter ---
        roads: [
            { name: 'Sveavägen', w: 22, pts: [[1790,0],[1790,420],[1790,1120]] },
            { name: 'Sankt Eriksgatan – Odengatan', w: 18, pts: [[1000,1290],[1000,775],[1100,650],[2120,650]] },
            { name: 'Valhallavägen', w: 22, pts: [[1560,480],[2150,480],[2950,480],[3350,600]] },
            { name: 'Birger Jarlsgatan', w: 18, pts: [[2080,480],[2160,960],[2172,1145]] },
            { name: 'Karlavägen', w: 20, pts: [[2130,800],[2950,800],[3250,760]], trees: true },
            { name: 'Hamngatan', w: 18, pts: [[1660,1120],[1800,1120],[2240,1140]] },
            { name: 'Strandvägen', w: 20, pts: [[2240,1140],[2312,1212],[2770,1212]], trees: true },
            { name: 'Djurgårdsbron', w: 16, pts: [[2770,1212],[2780,1300]] },
            { name: 'Fleminggatan – Kungsgatan', w: 18, pts: [[430,1030],[2164,1030]] },
            { name: 'Vasagatan – Centralbron', w: 20, pts: [[1660,650],[1660,1280],[1728,1400],[1730,1600],[1800,1690],[1880,1722]] },
            { name: 'Götgatan', w: 20, pts: [[1880,1722],[1940,1900],[1990,2200],[2040,2445],[2060,2540],[2150,2700]] },
            { name: 'Norr Mälarstrand', w: 16, pts: [[1440,1275],[800,1285],[450,1272]], trees: true },
            { name: 'Västerbron', w: 20, pts: [[800,1030],[800,1285],[830,1650],[900,1730],[1020,1800],[1080,1980]] },
            { name: 'Hornsgatan', w: 18, pts: [[1880,1740],[1480,1850],[1080,1980]] },
            { name: 'Söder Mälarstrand', w: 14, pts: [[1850,1738],[1000,1766],[975,1774]] },
            { name: 'Folkungagatan – Värmdöleden', w: 20, pts: [[1940,1950],[2900,1950],[2980,1962],[3600,2060]] },
            { name: 'Stadsgårdsleden', w: 22, pts: [[1890,1748],[2100,1800],[2250,1840],[2750,1842],[2880,1850],[2915,1900],[2920,1950]] },
            { name: 'Ringvägen', w: 18, pts: [[1080,2100],[1300,2330],[1990,2380],[2600,2330],[2850,2180],[2870,1955]], trees: true },
            { name: 'Liljeholmsbron – E4 söderut', w: 22, pts: [[1080,1980],[1080,2100],[1000,2300],[920,2450],[800,2700],[700,3000]] },
            { name: 'Hammarby allé', w: 18, pts: [[2094,2600],[2400,2600],[2975,2580],[3250,2400]], trees: true },
            { name: 'Värmdövägen', w: 18, pts: [[3250,2005],[3250,2700]] },
            { name: 'Nyckelviksvägen', w: 14, pts: [[3350,2020],[3440,1930]] },
            { name: 'Djurgårdsvägen', w: 14, pts: [[2780,1300],[2700,1420],[2700,1560],[2900,1600],[3250,1560],[3450,1450],[3400,1300],[3000,1290],[2780,1300]], trees: true },
            { name: 'Galärvarvsvägen', w: 12, pts: [[2703,1415],[2665,1405]] },
            { name: 'Strömgatan', w: 14, pts: [[1660,1252],[2075,1255]] },
            { name: 'Skeppsholmsbron', w: 12, pts: [[2075,1255],[2110,1340],[2190,1430],[2260,1470]] },
            { name: 'Norrbro', w: 12, pts: [[1860,1253],[1860,1338]] },
            { name: 'Västerlånggatan', w: 11, pts: [[1860,1338],[1790,1370],[1790,1560],[1830,1660],[1880,1722]] },
            { name: 'Skeppsbron', w: 14, pts: [[1860,1338],[1955,1360],[1985,1450],[1965,1600],[1905,1668],[1880,1722]] },
            { name: 'Hantverkargatan – Klarabergsviadukten', w: 16, pts: [[800,1150],[1585,1150],[1660,1160]] },
            { name: 'Solnavägen', w: 18, pts: [[1100,650],[1250,400],[1350,250],[1400,60]] },
            { name: 'Norra Länken', w: 20, pts: [[1250,400],[1790,420]] },
            { name: 'Torsgatan', w: 14, pts: [[1560,412],[1560,650]] },
            { name: 'Lidingövägen – Djurgårdsbrunn', w: 18, pts: [[2950,480],[2950,800],[2960,1100],[3200,1130],[3210,1295]] },
            { name: 'Narvavägen', w: 18, pts: [[2550,800],[2650,1212]], trees: true },
            { name: 'Sibyllegatan', w: 14, pts: [[2350,480],[2350,1212]] },
            { name: 'Nynäsvägen', w: 18, pts: [[2150,2700],[2260,2720],[2280,3000]] },
            { name: 'Hägerstensvägen', w: 16, pts: [[920,2450],[500,2500],[100,2600]] },
            { name: 'Katarina Bangata', w: 14, pts: [[1990,2200],[2700,2200],[2760,2234]] },
            { name: 'Renstiernas gata', w: 14, pts: [[2300,1840],[2300,2354]] },
            { name: 'Sankt Paulsgatan – Tantogatan', w: 14, pts: [[1480,1850],[1490,2344]] },
            { name: 'Fridhemsgatan', w: 14, pts: [[870,1030],[870,1284]] },
            { name: 'Scheelegatan', w: 14, pts: [[1300,1030],[1300,1279]] }
        ],

        // --- Stadsdelar: byggstil, höjd (m), fotavtryck (rutor à 4 m), täthet ---
        districts: [
            { id: 'gamla', name: 'Gamla stan', rect: [1630, 1290, 2010, 1690], h: [12, 21], fp: [2, 4], density: 1, pitched: 0.75,
              cols: ['#c98a4b','#d9a441','#b5522f','#e0b872','#c46a3a','#e6c99a','#9e4a2e','#d4874a','#e8d3a8'], roofs: ['#5c3a2e','#4a5b50','#6b4a3a','#3f4f48','#7a4434'] },
            { id: 'skepps', name: 'Skeppsholmen', rect: [2140, 1390, 2360, 1610], h: [8, 14], fp: [3, 6], density: 0.4, pitched: 0.6,
              cols: ['#e8dfcf','#c9b48f','#d9cdb5','#b8a27e'], roofs: ['#4a5b50','#5c3a2e'] },
            { id: 'djurg', name: 'Djurgården', rect: [2570, 1220, 3600, 1700], h: [7, 12], fp: [3, 5], density: 0.08, pitched: 0.9,
              cols: ['#f0e6d0','#e3c98f','#c96f4a','#efe9df'], roofs: ['#5c3a2e','#3f4f48'] },
            { id: 'lang', name: 'Långholmen', rect: [720, 1630, 970, 1770], h: [8, 12], fp: [3, 6], density: 0.05, pitched: 0.9,
              cols: ['#e0b872','#c98a4b'], roofs: ['#5c3a2e'] },
            { id: 'soder', name: 'Södermalm', rect: [950, 1700, 2935, 2450], h: [14, 24], fp: [3, 7], density: 1, pitched: 0.4,
              cols: ['#b4583a','#c97b4f','#d9a27a','#e3c9a4','#a94a35','#cf8f5d','#e6d3b3','#8f4a36','#d8b48c'], roofs: ['#3a3a3e','#5a3a30','#4c5a52','#454a52'] },
            { id: 'kungsh', name: 'Kungsholmen', rect: [400, 760, 1590, 1320], h: [16, 27], fp: [4, 7], density: 1, pitched: 0.25,
              cols: ['#c9a27a','#b86a45','#d8c09a','#9e8670','#c4b89a','#a5583e','#e0cfae'], roofs: ['#3e4248','#4a5b50','#55463d'] },
            { id: 'city', name: 'Norrmalm / City', rect: [1590, 880, 2170, 1360], h: [18, 36], fp: [5, 9], density: 1, pitched: 0.05, modern: 0.35,
              cols: ['#9aa3ad','#b8b2a6','#7d8790','#c2c6cb','#8a7f72','#5f6b78','#d0c6b4'], roofs: ['#3b3f45','#4a4f55'] },
            { id: 'vasa', name: 'Vasastan', rect: [1480, 380, 2170, 880], h: [17, 25], fp: [4, 7], density: 1, pitched: 0.35,
              cols: ['#d6b98c','#c7a06a','#e2cfae','#b98c5a','#cfae7f','#a87a52','#e8dcc2'], roofs: ['#4b4f55','#4a5b50','#5a3a30'] },
            { id: 'oster', name: 'Östermalm', rect: [2170, 380, 2960, 1240], h: [19, 27], fp: [4, 8], density: 1, pitched: 0.45,
              cols: ['#e3d4b8','#d8c3a0','#c9b28a','#efe4cf','#bfa27a','#d6bfa4','#f3ecdc'], roofs: ['#4a5b50','#3f4a52','#5d4a3e'] },
            { id: 'gardet', name: 'Gärdet', rect: [2960, 0, 3600, 1200], h: [12, 22], fp: [4, 8], density: 0.35, pitched: 0.2,
              cols: ['#d9cdb5','#c2b49c','#a6927a','#e6dfd2'], roofs: ['#3e4248'] },
            { id: 'haga', name: 'Hagastaden', rect: [1480, 0, 2170, 380], h: [18, 30], fp: [5, 8], density: 0.5, pitched: 0, modern: 0.5,
              cols: ['#d9dde2','#a8b4bf','#7f8c99','#c5cdd4'], roofs: ['#3b3f45'] },
            { id: 'solna', name: 'Solna', rect: [0, 0, 1480, 722], h: [16, 38], fp: [5, 9], density: 0.75, pitched: 0, modern: 0.6,
              cols: ['#d9dde2','#a8b4bf','#7f8c99','#c5cdd4','#e8e4dc','#6d7a87','#b9a58a'], roofs: ['#3b3f45','#4a4f55'] },
            { id: 'lilje', name: 'Liljeholmen', rect: [0, 2380, 1000, 3000], h: [14, 30], fp: [5, 8], density: 0.7, pitched: 0, modern: 0.6,
              cols: ['#e9e6df','#c9c3b8','#a3b1bd','#7f8c99','#d4b48c'], roofs: ['#3b3f45'] },
            { id: 'johann', name: 'Johanneshov', rect: [1000, 2500, 2250, 3000], h: [12, 26], fp: [4, 8], density: 0.6, pitched: 0.15, modern: 0.3,
              cols: ['#d8c9ae','#c4ae8c','#9aa3ad','#e3dccd','#b5856a'], roofs: ['#3e4248'] },
            { id: 'hammarby', name: 'Hammarby sjöstad', rect: [2250, 2500, 2975, 3000], h: [16, 26], fp: [5, 8], density: 0.8, pitched: 0, modern: 0.7,
              cols: ['#e9e6df','#c9c3b8','#8d6e57','#dcd3c3','#a3b1bd','#f2efe8'], roofs: ['#3b3f45'] },
            { id: 'nacka', name: 'Nacka', rect: [2970, 1830, 3600, 3000], h: [8, 18], fp: [3, 6], density: 0.35, pitched: 0.55,
              cols: ['#ece6da','#c7b9a3','#9b7b5d','#d8d2c4','#b5523a'], roofs: ['#3e4248','#5c3a2e'] }
        ],

        // --- Höga hus som ska stå på exakt plats ---
        towers: [
            { x: 1605, y: 525, w: 22, d: 22, h: 110, col: '#a9b8c6', note: 'Norra tornen' },
            { x: 1650, y: 552, w: 20, d: 20, h: 96, col: '#c9a27a' },
            { x: 1100, y: 370, w: 24, d: 24, h: 72, col: '#8fa1b3' },
            { x: 1440, y: 560, w: 26, d: 18, h: 56, col: '#b7c3cf' },
            { x: 2125, y: 2262, w: 22, d: 22, h: 88, col: '#7f8c99', note: 'Skatteskrapan' },
            { x: 700, y: 2560, w: 20, d: 20, h: 62, col: '#d9dde2' },
            { x: 760, y: 2625, w: 18, d: 18, h: 52, col: '#a3b1bd' },
            { x: 640, y: 2650, w: 18, d: 18, h: 46, col: '#e9e6df' },
            { x: 2700, y: 2680, w: 22, d: 22, h: 42, col: '#c9c3b8' },
            { x: 3310, y: 2350, w: 22, d: 22, h: 46, col: '#d8d2c4' },
            { x: 3180, y: 2380, w: 20, d: 20, h: 40, col: '#a3b1bd' },
            { x: 2320, y: 2735, w: 24, d: 24, h: 56, col: '#9aa3ad' },
            { x: 2030, y: 2770, w: 22, d: 22, h: 46, col: '#c4ae8c' }
        ],

        // --- Landmärken (ytan reserveras, utseendet byggs i landmarks.js) ---
        landmarks: [
            { id: 'stadshuset', x: 1520, y: 1243, w: 96, d: 84 },
            { id: 'slottet', x: 1895, y: 1425, w: 100, d: 80 },
            { id: 'storkyrkan', x: 1880, y: 1505, w: 26, d: 46 },
            { id: 'tyskakyrkan', x: 1900, y: 1585, w: 20, d: 34 },
            { id: 'riddarholmskyrkan', x: 1672, y: 1495, w: 20, d: 46 },
            { id: 'riksdagen', x: 1830, y: 1317, w: 44, d: 30 },
            { id: 'hotorget', x: 1830, y: 1078, w: 30, d: 68 },
            { id: 'sergel', x: 1800, y: 1142, w: 8, d: 8 },
            { id: 'katarinahissen', x: 1990, y: 1808, w: 10, d: 10 },
            { id: 'globen', x: 2160, y: 2790, w: 96, d: 96 },
            { id: 'kaknas', x: 3290, y: 820, w: 16, d: 16 },
            { id: 'gronalund', x: 2790, y: 1630, w: 140, d: 36 },
            { id: 'vasamuseet', x: 2625, y: 1395, w: 46, d: 40 },
            { id: 'arena', x: 1165, y: 200, w: 220, d: 170 },
            { id: 'terminalA', x: 2420, y: 1808, w: 90, d: 14 },
            { id: 'terminalB', x: 2700, y: 1811, w: 70, d: 14 },
            { id: 'kastellet', x: 2315, y: 1580, w: 30, d: 26 }
        ],

        // --- Hållplatser där kunder hämtas/lämnas ---
        stops: [
            { name: 'T-Centralen', x: 1660, y: 1095, kind: 'city' },
            { name: 'Sergels torg', x: 1740, y: 1120, kind: 'city' },
            { name: 'Hötorget', x: 1790, y: 990, kind: 'city' },
            { name: 'Stureplan', x: 2160, y: 962, kind: 'oster' },
            { name: 'Östermalmstorg', x: 2350, y: 1040, kind: 'oster' },
            { name: 'Karlaplan', x: 2550, y: 805, kind: 'oster' },
            { name: 'Nybroplan', x: 2236, y: 1143, kind: 'oster' },
            { name: 'Strandvägen', x: 2520, y: 1212, kind: 'oster' },
            { name: 'Odenplan', x: 1790, y: 650, kind: 'vasa' },
            { name: 'Sankt Eriksplan', x: 1400, y: 650, kind: 'vasa' },
            { name: 'Hagastaden', x: 1560, y: 460, kind: 'modern' },
            { name: 'Fridhemsplan', x: 870, y: 1030, kind: 'kungs' },
            { name: 'Rådhuset', x: 1200, y: 1150, kind: 'kungs' },
            { name: 'Stadshuset', x: 1420, y: 1276, kind: 'sight' },
            { name: 'Kungsträdgården', x: 1965, y: 1253, kind: 'city' },
            { name: 'Stortorget, Gamla stan', x: 1790, y: 1500, kind: 'gamla' },
            { name: 'Kungliga slottet', x: 1962, y: 1378, kind: 'sight' },
            { name: 'Moderna museet, Skeppsholmen', x: 2250, y: 1466, kind: 'sight' },
            { name: 'Slussen', x: 1860, y: 1742, kind: 'soder' },
            { name: 'Fotografiska', x: 2160, y: 1815, kind: 'sight' },
            { name: 'Stadsgårdsterminalen (Finlandsfärjan)', x: 2440, y: 1841, kind: 'ferry' },
            { name: 'Medborgarplatsen', x: 1948, y: 1990, kind: 'soder' },
            { name: 'Mariatorget', x: 1600, y: 1818, kind: 'soder' },
            { name: 'Hornstull', x: 1080, y: 2010, kind: 'soder' },
            { name: 'Skanstull', x: 2035, y: 2420, kind: 'soder' },
            { name: 'Globen', x: 2150, y: 2700, kind: 'event' },
            { name: 'Hammarby sjöstad', x: 2600, y: 2595, kind: 'modern' },
            { name: 'Liljeholmen', x: 930, y: 2440, kind: 'modern' },
            { name: 'Nacka Forum', x: 3250, y: 2300, kind: 'nacka' },
            { name: 'Nyckelvikens naturreservat', x: 3436, y: 1936, kind: 'nature' },
            { name: 'Gröna Lund', x: 2790, y: 1592, kind: 'fun' },
            { name: 'Vasamuseet', x: 2668, y: 1407, kind: 'sight' },
            { name: 'Skansen', x: 3050, y: 1584, kind: 'sight' },
            { name: 'Kaknästornet', x: 3245, y: 764, kind: 'sight' },
            { name: 'Nationalarenan, Solna', x: 1322, y: 292, kind: 'event' }
        ],

        // Specialresmål utanför kartan (kör ut på E4 norrut)
        airport: { name: 'Arlanda flygplats', x: 1790, y: 14 },

        // --- Superchargers (kr per procent) ---
        chargers: [
            { name: 'Supercharger Solna', x: 1166, y: 470, price: 4 },
            { name: 'Supercharger City', x: 1706, y: 900, price: 4.5 },
            { name: 'Supercharger Östermalm', x: 2650, y: 516, price: 4.5 },
            { name: 'Supercharger Kungsholmen', x: 650, y: 1066, price: 4 },
            { name: 'Supercharger Södermalm', x: 2012, y: 2062, price: 3.5 },
            { name: 'Supercharger Hammarby sjöstad', x: 2450, y: 2636, price: 3.5 },
            { name: 'Supercharger Liljeholmen', x: 822, y: 2574, price: 3.5 },
            { name: 'Nyckelviken – nattladdning', x: 3472, y: 1904, price: 1.5 },
            { name: 'Supercharger Nacka Forum', x: 3300, y: 2240, price: 4.5, race: true }
        ],

        // --- Laddracet på 222:an: startplats på Folkungagatan (österut mot Danvikstull) ---
        chargeRace: { start: [2080, 1950] },

        // --- Heta zoner för prishöjning (som i förarappen) ---
        hotspots: ['Stureplan', 'T-Centralen', 'Stadsgårdsterminalen (Finlandsfärjan)', 'Medborgarplatsen', 'Globen', 'Nationalarenan, Solna', 'Gröna Lund', 'Odenplan', 'Slussen', 'Hornstull'],

        // --- Finlandsfärjor & båtar ---
        ferryDocks: [
            { x: 2420, y: 1771, name: 'M/S AURORA', style: 'red' },
            { x: 2700, y: 1772, name: 'M/S SJÖJUNGFRUN', style: 'blue' }
        ],
        ferryRoute: [[2700, 1772], [2820, 1752], [3200, 1748], [4100, 1748]],
        boatLoops: [
            [[2020, 1310], [2100, 1378], [2400, 1450], [2560, 1560], [2500, 1700], [2200, 1690], [2030, 1560], [2022, 1420]],
            [[1500, 1400], [1100, 1450], [900, 1560], [1200, 1660], [1600, 1610]]
        ],
        // Förtöjda båtar längs kajerna: rad från a till b, en båt var step:e meter
        mooredBoats: [
            { a: [2330, 1247], b: [2760, 1247], step: 24, ang: Math.PI / 2, angJit: 0.1, len: [10, 16], jit: [6, 3] },
            { a: [1120, 1707], b: [1820, 1707], step: 34, ang: 0, angJit: 0.01, len: [14, 20], jit: [0, -2], house: true },
            { a: [2010, 1380], b: [2010, 1600], step: 26, ang: 0.02, angJit: 0, len: [12, 17], jit: [2, 0] }
        ],
        fallbackDistrict: 'soder'
    },

    // ---------------- Landmärken ----------------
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

            // Nationalarenan
            L = byId('arena');
            {
                const bowl = add(new THREE.CylinderGeometry(1, 1, 1, 48), lam('#8f969d'), L.x, Y + 17, L.y);
                bowl.scale.set(108, 34, 82);
                const roof = add(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam('#d4dadf'), L.x, Y + 34, L.y);
                roof.scale.set(110, 9, 84);
                const band = add(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), lam('#30363c', '#ffcc33'), L.x, Y + 28, L.y);
                band.scale.set(108.6, 3.2, 82.6);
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
                const sx = 2118, sz = 1470;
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

            // Vägskylt: E4 mot Arlanda (kör norrut på Sveavägen till kartkanten)
            {
                const tex = U.textTexture('E4  ARLANDA  ↑', { w: 512, h: 96, bg: '#1f5fbf', color: '#fff', font: '800 50px Barlow, Arial' });
                const sm = new THREE.MeshBasicMaterial({ map: tex });
                for (const [y, ry] of [[130, 0], [3000 - 120, Math.PI]]) {
                    const isNorth = ry === 0;
                    const x = isNorth ? 1790 : 760;
                    const t2 = isNorth ? sm : new THREE.MeshBasicMaterial({ map: U.textTexture('E4  SÖDERTÄLJE  ↑', { w: 512, h: 96, bg: '#1f5fbf', color: '#fff', font: '800 46px Barlow, Arial' }) });
                    const sign = add(new THREE.BoxGeometry(16, 3, 0.3), [lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), t2, t2], x, Y + 8.5, isNorth ? y : y - 30, ry);
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.4, 10, 0.4), lam('#8a8f94'), x + s * 13, Y + 5, isNorth ? y : y - 30);
                    add(new THREE.BoxGeometry(26.4, 0.4, 0.4), lam('#8a8f94'), x, Y + 10, isNorth ? y : y - 30);
                    sign.renderOrder = 1;
                }
            }

            // Gångbryggor till färjorna
            for (const id of ['terminalA', 'terminalB']) {
                L = byId(id);
                add(new THREE.BoxGeometry(4.2, 3.6, 18), lam('#cfd6dd', '#ffe0a0'), L.x - 10, Y + 9, L.y - 15);
            }
        }
    }
};
