// ============================================================================
// CONFIG.JS – Alla inställningar du enkelt kan skruva på
// Ändra siffrorna här för att göra spelet lättare, svårare, snabbare...
// ============================================================================
window.MT = window.MT || {};

MT.CFG = {
    // --- Start ---
    startMoney: 450,
    startOdometerKm: 430000,      // 43 000 mil – Krutgummans ära
    startRating: 4.92,
    startHour: 15.0,              // Klockan när passet börjar (15:00 = gyllene timmen)
    // Startplats, flygresor och annat som hör till en viss stad finns i js/cities/

    // --- Tid ---
    gameMinutesPerSecond: 1.0,    // 1 sekund = 1 spelminut (ett dygn = 24 min)

    // --- Bilen (meter & sekunder) ---
    car: {
        maxSpeed: 25,             // m/s (90 km/h)
        accel: 9.5,               // m/s²
        brake: 18,
        reverseMax: 7,
        drag: 0.12,
        steerRate: 2.1,           // rad/s vid låg fart
        grip: 8.5,                // sidogrepp på torr asfalt
        snowGrip: 4.6,
        boostMul: 1.38,
        length: 5.05,
        width: 2.0
    },

    // --- Tesla Roadster (storvinsten i garaget) ---
    roadster: {
        price: 12000,             // kr
        maxSpeed: 34,             // m/s (122 km/h)
        accel: 16.5,              // m/s² – ungefär dubbla Krutgummans
        brake: 22,
        reverseMax: 8,
        drag: 0.1,
        steerRate: 2.35,
        grip: 10,
        snowGrip: 5.2,
        boostMul: 1.32,
        drainMul: 0.85,           // lättare bil, längre räckvidd
        testDrive: 120            // sekunder för en provkörning
    },

    // --- Raketpaketet (kallgasdysor, bara på Roadstern) ---
    rocket: {
        prices: [6000, 9000],     // nivå 1 och 2
        gravity: 12,              // m/s²
        lift: [0, 17.5, 19.5],    // lyftkraft per nivå
        burn: [0, 2.3, 3.4],      // sekunder full gas innan tanken är tom
        regen: [0, 0.14, 0.2],    // tanken fylls så här mycket per sekund på marken
        maxAlt: 26,               // meter – högre än så räcker inte trycket
        boostAcc: 2.3,            // kallgasboost på marken (Mellanslag)
        boostDrain: 0.28,
        airSteer: 1.4,
        airThrust: 5,
        airBrake: 7,
        hardLanding: 13,          // m/s – hårdare än så känns i ryggen
        splashFee: 350            // kr för bärgning ur vattnet
    },

    // --- Batteri ---
    battery: {
        drainPerMeter: 0.0105,    // % per meter
        boostDrainMul: 2.2,
        chargeRate: 5.5,          // % per sekund (sjunker över 80 %)
        crawlSpeed: 4.5           // m/s när batteriet är tomt
    },

    // --- Ekonomi ---
    fare: {
        base: 55,                 // grundavgift kr
        perMeter: 0.085,          // kr per meter körväg
        nightMul: 1.25,           // nattaxa 22–06
        // (fast pris till flygplatsen står i stadsfilen, t.ex. 690 kr i Stockholm)
        speedBonus: 35,
        duelPrize: 400
    },

    // --- Laddracet (kr/kWh för placering 1–8) ---
    chargeRace: {
        prices: [1.5, 2.0, 2.5, 3.0, 3.6, 4.2, 4.9, 5.9],
        playerSlot: 5             // startruta 0–7 (0 = pole position)
    },

    // --- Trafik ---
    trafficCount: 46,
    offerTimeout: 15,             // sekunder att svara på en resa

    // --- Grafik ---
    fogDay: [260, 1500],
    fogNight: [220, 1650],
    fogSnow: [120, 640]
};
