// =========================================================================
// FEEDBACK.JS – Kunden betygsätter dig, och frågar sedan vad DU ger spelet.
// Visas en gång per mobil, efter första avlämnade kunden. Går alltid att hoppa över.
// Sparas anonymt i Supabase (EU): bara stjärnor, valfri kort kommentar och datum.
// =========================================================================
(function () {
    'use strict';

    const SUPABASE_URL = 'https://ydmfcogwrhcbvooinftu.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_Nm6hCgyva38fMMIPcWIBkw_jU3uJ3qY';
    const STORE = 'mt_feedback_v1';
    const MAX = 200;

    function seen() {
        try { return !!localStorage.getItem(STORE); } catch (e) { return false; }
    }
    function remember(v) {
        try { localStorage.setItem(STORE, v); } catch (e) {}
    }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    const LINES = [
        'Nu är det din tur. Vad ger du Mikaels Taxi?',
        'Rättvist är rättvist. Hur många stjärnor får spelet av dig?',
        'Jag har sagt mitt. Vad säger du om spelet?'
    ];

    const F = {
        open: false,
        el: null,
        stars: 0,

        // Anropas från payout() efter varje avslutad körning.
        afterRide(givenStars, passenger) {
            if (this.open || seen()) return;
            const name = (passenger && passenger.name) || 'Kunden';
            setTimeout(() => this.show(givenStars, name), 2600);
        },

        show(given, name) {
            if (this.open || seen()) return;
            this.open = true;
            this.stars = 0;
            const line = LINES[Math.floor(Math.random() * LINES.length)];
            const el = document.createElement('div');
            el.id = 'feedback';
            el.className = 'modal';
            el.innerHTML =
                '<div class="modal-card fb-card" role="dialog" aria-modal="true" aria-labelledby="fb-title">' +
                    '<div class="fb-given">' +
                        '<div class="fb-who">' + esc(name) + ' gav dig</div>' +
                        '<div class="fb-given-stars">' + '★'.repeat(given) + '<span>' + '★'.repeat(5 - given) + '</span></div>' +
                    '</div>' +
                    '<h2 id="fb-title" class="fb-title">”' + esc(line) + '”</h2>' +
                    '<div class="fb-stars" role="radiogroup" aria-label="Ditt betyg">' +
                        [1, 2, 3, 4, 5].map((n) => '<button type="button" class="fb-star" data-n="' + n + '" aria-label="' + n + ' stjärn' + (n === 1 ? 'a' : 'or') + '">★</button>').join('') +
                    '</div>' +
                    '<textarea id="fb-text" maxlength="' + MAX + '" rows="3" placeholder="Säg något till Mikael om du vill (frivilligt). Skriv inga namn eller telefonnummer."></textarea>' +
                    '<div class="fb-count"><span id="fb-n">0</span>/' + MAX + '</div>' +
                    '<div class="fb-row">' +
                        '<button type="button" class="btn-ghost fb-skip" id="fb-skip">Hoppa över</button>' +
                        '<button type="button" class="fb-send" id="fb-send" disabled>Skicka betyget</button>' +
                    '</div>' +
                    '<p class="fb-note">Anonymt: bara stjärnor, kommentar och datum sparas. Inget namn, ingen tid, ingen plats.</p>' +
                    '<div class="fb-msg" id="fb-msg"></div>' +
                '</div>';
            document.body.appendChild(el);
            this.el = el;

            // Tangenter i rutan ska inte styra bilen.
            el.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Escape') this.skip();
            });
            el.addEventListener('keyup', (e) => e.stopPropagation());
            el.addEventListener('click', (e) => { if (e.target === el) this.skip(); });

            el.querySelectorAll('.fb-star').forEach((b) => {
                b.addEventListener('click', () => this.pick(parseInt(b.dataset.n, 10)));
            });
            const ta = el.querySelector('#fb-text');
            ta.addEventListener('input', () => { el.querySelector('#fb-n').textContent = ta.value.length; });
            el.querySelector('#fb-skip').addEventListener('click', () => this.skip());
            el.querySelector('#fb-send').addEventListener('click', () => this.send());
        },

        pick(n) {
            this.stars = n;
            this.el.querySelectorAll('.fb-star').forEach((b) => b.classList.toggle('on', parseInt(b.dataset.n, 10) <= n));
            this.el.querySelector('#fb-send').disabled = false;
            if (MT.Audio && MT.Audio.stars) { try { MT.Audio.stars(n); } catch (e) {} }
        },

        async send() {
            if (!this.stars) return;
            const btn = this.el.querySelector('#fb-send');
            const msg = this.el.querySelector('#fb-msg');
            btn.disabled = true;
            msg.textContent = 'Skickar…';
            try {
                const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/spel_betygsatt', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
                    body: JSON.stringify({ p_spel: 'mikaels-taxi', p_stjarnor: this.stars, p_kommentar: this.el.querySelector('#fb-text').value.slice(0, MAX) })
                });
                const r = res.ok ? await res.json() : null;
                if (!r || !r.ok) throw new Error('nej');
                remember('skickat');
                this.close();
                MT.UI.toast(this.stars >= 4 ? 'Tack! Mikael läser varenda kommentar. ★' : 'Tack för ärligheten! Mikael läser varenda kommentar.', 'money', 4);
            } catch (e) {
                btn.disabled = false;
                msg.textContent = 'Kunde inte skicka just nu. Försök igen eller hoppa över.';
            }
        },

        skip() {
            remember('hoppat');
            this.close();
        },

        close() {
            this.open = false;
            if (this.el) { this.el.remove(); this.el = null; }
        }
    };

    MT.Feedback = F;
})();
