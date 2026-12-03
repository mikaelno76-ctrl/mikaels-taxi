// ============================================================================
// MAP.JS – Stockholm i miniatyr: öar, vatten, gator, broar, parker, hållplatser
// Koordinater i meter. x = öster, y = söder (y växer nedåt som på en karta).
// Lägg gärna till egna gator, hållplatser eller laddstationer här!
// ============================================================================
MT.MAP = {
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
    ]
};
