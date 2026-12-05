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
