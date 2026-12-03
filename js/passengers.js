// ============================================================================
// PASSENGERS.JS – Kunderna: namn, repliker och omdömen
// Lägg gärna till egna repliker – de väljs utifrån vart kunden ska.
// ============================================================================
MT.PASSENGERS = {
    names: ['Agnes', 'Oskar', 'Fatima', 'Jonas', 'Elsa', 'Mehmet', 'Saga', 'Lars-Erik', 'Ingrid', 'Ali', 'Wilma', 'Hugo', 'Nora', 'Kenneth', 'Birgitta', 'Sven', 'Leila', 'Viktor', 'Maja', 'Pelle', 'Annika', 'Rasmus', 'Yusuf', 'Sofia', 'Tove', 'Gunnar', 'Amira', 'Jesper', 'Linnea', 'Matteo', 'Siv', 'Omar', 'Klara', 'Bengt', 'Nadia', 'Ebba', 'Tobias', 'Ulla', 'Kalle', 'Zainab'],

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
        ferry: [
            'Tre dygn på Åland. Jag minns ingenting, men jag har köpt fyra kilo lakrits.',
            'Båten gungade hela natten. Kan du köra extra mjukt?',
            'Jag har taxfree-påsar för en mindre kommun. Får de plats?',
            'Karaoken i baren igår var en mänsklig rättighetskränkning.'
        ],
        toFerry: [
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

    thanks: ['Tack för skjutsen!', 'Tusen tack, hej då!', 'Ha det fint, Micke!', 'Tack, du är bäst!', 'Det här var stort. Hej!'],

    review: {
        5: ['Bästa taxin i stan!', 'Femma! Och en kram om det var tillåtet.', 'Jag ska berätta för alla om falkvingarna.', 'Snabbt, mjukt och snyggt. Som en svan.'],
        4: ['Helt okej, lite sladdigt på Söder.', 'Bra resa, men lite väl mycket schlager.', 'Fyra stjärnor. Femman sparar jag till Gud.'],
        3: ['Vi lever i alla fall.', 'Kaffet hamnade i knät, men okej.', 'Spännande. På fel sätt.'],
        2: ['Jag har aldrig bett så mycket i en bil.', 'Mitt hjärta stannade vid Slussen.'],
        1: ['Jag går resten av vägen. Till fots. Hela livet.']
    },

    quoteFor(dest, pickup, night, rng) {
        const Q = this.quotes;
        const pool = [];
        if (pickup.kind === 'ferry') pool.push(...Q.ferry, ...Q.ferry);
        if (dest.kind === 'ferry') pool.push(...Q.toFerry, ...Q.toFerry);
        if (dest.kind === 'airport') pool.push(...Q.airport, ...Q.airport, ...Q.airport);
        if (dest.kind === 'event') pool.push(...Q.event);
        if (dest.kind === 'fun') pool.push(...Q.fun, ...Q.fun);
        if (dest.kind === 'oster') pool.push(...Q.oster);
        if (dest.kind === 'soder') pool.push(...Q.soder);
        if (dest.kind === 'nature') pool.push(...Q.nature, ...Q.nature);
        if (dest.kind === 'sight') pool.push(...Q.sight);
        if (night) pool.push(...Q.night);
        pool.push(...Q.generic);
        return pool[Math.floor(rng() * pool.length)];
    }
};
