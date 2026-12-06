// ============================================================================
// PASSENGERS.JS – Kunderna: namn, tack och omdömen
// Lägg gärna till egna repliker i stadsfilerna – de väljs utifrån vart kunden ska.
// ============================================================================
MT.PASSENGERS = {
    names: ['Agnes', 'Oskar', 'Fatima', 'Jonas', 'Elsa', 'Mehmet', 'Saga', 'Lars-Erik', 'Ingrid', 'Ali', 'Wilma', 'Hugo', 'Nora', 'Kenneth', 'Birgitta', 'Sven', 'Leila', 'Viktor', 'Maja', 'Pelle', 'Annika', 'Rasmus', 'Yusuf', 'Sofia', 'Tove', 'Gunnar', 'Amira', 'Jesper', 'Linnea', 'Matteo', 'Siv', 'Omar', 'Klara', 'Bengt', 'Nadia', 'Ebba', 'Tobias', 'Ulla', 'Kalle', 'Zainab'],

    // Repliker finns i stadsfilerna (js/cities/*.js, fältet quotes) så att de
    // passar stan. quotes.generic används överallt, quotes.<typ> när kunden ska
    // till en hållplats av den typen och quotes.from_<typ> när kunden kliver på där.

    thanks: ['Tack för skjutsen!', 'Tusen tack, hej då!', 'Ha det fint, Micke!', 'Tack, du är bäst!', 'Det här var stort. Hej!'],

    review: {
        5: ['Bästa taxin i stan!', 'Femma! Och en kram om det var tillåtet.', 'Jag ska berätta för alla om falkvingarna.', 'Snabbt, mjukt och snyggt. Som en svan.'],
        4: ['Helt okej, lite sladdigt i kurvorna.', 'Bra resa, men lite väl mycket schlager.', 'Fyra stjärnor. Femman sparar jag till Gud.'],
        3: ['Vi lever i alla fall.', 'Kaffet hamnade i knät, men okej.', 'Spännande. På fel sätt.'],
        2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade i rondellen.'],
        1: ['Jag går resten av vägen. Till fots. Hela livet.']
    },

    // Stadens egna omdömen (om den har några) går före de vanliga
    reviewFor(stars) { const c = MT.CITY.reviews; return (c && c[stars]) || this.review[stars]; },

    quoteFor(dest, pickup, night, rng) {
        const Q = MT.CITY.quotes || {};
        const pool = [];
        const add = (arr, n = 1) => { if (arr) for (let i = 0; i < n; i++) pool.push(...arr); };
        add(Q['from_' + pickup.kind], 2);
        add(Q[dest.kind], dest.kind === 'airport' ? 3 : 2);
        if (night) add(Q.night);
        add(Q.generic);
        if (!pool.length) pool.push('Hej! Kör försiktigt nu.');
        return MT.cityText(pool[Math.floor(rng() * pool.length)]);
    }
};
