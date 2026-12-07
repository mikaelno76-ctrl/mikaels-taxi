// ============================================================================
// CITY.JS – Väljer vilken stad passet körs i (Stockholm eller Eskilstuna)
// Valet sparas i webbläsaren. Man kan också länka direkt: index.html#eskilstuna
// Varje stad är en egen fil i js/cities/ – vill du lägga till en ny stad,
// kopiera en av dem och lägg till en <script>-rad i index.html.
// ============================================================================
(function () {
    const KEY = 'mickels-taxi-city';
    let id = (location.hash || '').replace('#', '').toLowerCase();
    if (!MT.CITIES[id]) { try { id = localStorage.getItem(KEY) || ''; } catch (e) { id = ''; } }
    if (!MT.CITIES[id]) id = 'stockholm';
    try { localStorage.setItem(KEY, id); } catch (e) { /* ingen lagring */ }

    MT.CITY = MT.CITIES[id];
    MT.MAP = MT.CITY.map;

    // Byter {stad}, {fint} osv. i texter mot stadens egna ord
    MT.cityText = (s) => String(s).replace(/\{(\w+)\}/g, (m, k) => (MT.CITY.words && MT.CITY.words[k]) || m);

    // Byt stad: spara valet och ladda om sidan (hela 3D-staden byggs om)
    MT.switchCity = (next) => {
        if (!MT.CITIES[next] || next === MT.CITY.id) return;
        try { localStorage.setItem(KEY, next); } catch (e) { /* */ }
        location.hash = next;
        location.reload();
    };
})();

// Nyckel för var bilen stod: byts när en stads karta har ritats om
MT.placeKey = () => MT.CITY.id + (MT.CITY.mapVersion ? '@' + MT.CITY.mapVersion : '');
