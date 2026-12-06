// Anonym trattstatistik: hur långt ett besök kommer i spelet, inget annat.
// Ingen kaka och inget sparat på enheten. Besöks-id:t slumpas i minnet och
// försvinner när sidan stängs. Servern sparar bara steget och datumet (inget klockslag).
// Respekterar "Global Privacy Control" och "Do Not Track". Skickar inget vid lokal testning.
(function () {
    var URL = 'https://ydmfcogwrhcbvooinftu.supabase.co/rest/v1/rpc/spel_steg';
    var KEY = 'sb_publishable_Nm6hCgyva38fMMIPcWIBkw_jU3uJ3qY';
    var spel = null, besok = '', t0 = 0, sett = {};
    var av = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
             location.protocol === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);

    function nyttId() {
        var tecken = 'abcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(16), s = '', i;
        try { crypto.getRandomValues(b); } catch (e) { for (i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
        for (i = 0; i < 16; i++) s += tecken[b[i] % 36];
        return s;
    }

    window.Tratt = {
        // Nytt besök (t.ex. ny passagerare på samma telefon)
        start: function (namn) { spel = namn; besok = nyttId(); t0 = Date.now(); sett = {}; },
        steg: function (namn) {
            if (av || !spel || !namn || sett[namn]) return;
            sett[namn] = true;
            try {
                fetch(URL, {
                    method: 'POST', keepalive: true,
                    headers: { 'Content-Type': 'application/json', apikey: KEY },
                    body: JSON.stringify({ p_spel: spel, p_besok: besok, p_steg: namn, p_sek: Math.round((Date.now() - t0) / 1000) })
                }).catch(function () {});
            } catch (e) {}
        }
    };
})();
