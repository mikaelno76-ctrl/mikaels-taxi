// ============================================================================
// ADS.JS – Reklam för Mickes egna projekt, på ett naturligt sätt i spelet
// - Reklamtavlor längs gator och kajer: "Kika på reklamen" ger slow motion
//   och ett kort där man kan kopiera länken, dela den eller öppna sidan
// - Par i baksätet: spelet pausar och man pratar med dem (med svarsalternativ)
// - Radioreklam på P-Krut och reklam på sidan av SL-bussarna
// Lägg till nya annonser (t.ex. Projektträdet) i MT.ADS.list nedan.
// ============================================================================
MT.ADS = {
    list: [
        {
            id: 'relationspiloten',
            title: 'Relationspiloten',
            tagline: 'Hitta människor som verkligen går ihop med dig.',
            sub: 'AI-rollspelet som matchar likasinnade – kärlek eller vänskap',
            url: 'https://relationspiloten.pages.dev/',
            short: 'relationspiloten.pages.dev',
            spoken: 'relationspiloten punkt pages punkt dev',
            bg: ['#1d2147', '#40204f'], accent: '#ff7a7a', icon: 'heart',
            bus: 'Relationspiloten – hitta någon som går ihop med dig'
        }
    ],

    // Platser för reklamtavlor: gata, hur långt längs gatan (0–1), sida (1 = höger i gatans riktning)
    billboards: [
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

    radio: [
        'Du lyssnar på P-Krut. Söker du någon som faktiskt går ihop med dig? Prova Relationspiloten, rollspelet som hittar likasinnade. {spoken}.',
        'Reklam. Sluta svajpa, börja prata. Relationspiloten. {spoken}.',
        'Ensam i Stockholm? Det är fler än du tror. Relationspiloten hittar människor som tänker som du. {spoken}.'
    ],

    // Par och vänner i baksätet. p = vem som pratar (0 eller 1), choices = Mickes svar
    couples: [
        {
            id: 'sara-jonas', ad: 'relationspiloten', names: 'Sara & Jonas',
            people: [{ n: 'Sara', pitch: 1.18, voice: 0, col: '#ff9fb5' }, { n: 'Jonas', pitch: 0.82, voice: 1, col: '#8ecae6' }],
            steps: [
                { p: 0, t: 'Micke, vet du vad? Vi firar ett år tillsammans ikväll!' },
                { choices: [
                    { t: 'Grattis! Hur träffades ni?', reply: [{ p: 1, t: 'Det är det bästa: via Relationspiloten.' }] },
                    { t: 'Ett helt år? Då har ni överlevt en svensk vinter ihop.', reply: [{ p: 1, t: 'Och en IKEA-garderob. Vi träffades via Relationspiloten, förresten.' }] }
                ] },
                { p: 0, t: 'Jag var skeptisk. Ett AI-rollspel som skulle hitta rätt person åt mig? Jag trodde det skulle matcha mig med en brödrost.' },
                { p: 1, t: 'Men det brydde sig inte om våra hobbys. Det kollade på hur vi ser på livet.' },
                { choices: [
                    { t: 'Och det stämde?', reply: [{ p: 0, t: 'Vi gillar helt olika saker. Han spelar padel, jag virkar. Men vi vill samma saker med livet.' }] },
                    { t: 'Vad sa den om vem som ska tömma diskmaskinen?', reply: [{ p: 1, t: 'Den frågan undvek den klokt nog.' }, { p: 0, t: 'Han ställer glasen upp och ner, Micke. Upp och ner!' }] }
                ] },
                { p: 0, t: 'Om du känner någon som är ensam – tipsa om relationspiloten.pages.dev.' }
            ]
        },
        {
            id: 'birgitta-larserik', ad: 'relationspiloten', names: 'Birgitta & Lars-Erik',
            people: [{ n: 'Birgitta', pitch: 1.05, voice: 0, col: '#ffd166' }, { n: 'Lars-Erik', pitch: 0.75, voice: 1, col: '#a0c4ff' }],
            steps: [
                { p: 1, t: 'Ursäkta att vi pussas i baksätet, Micke. Vi är 72 båda två, vi har inte tid att vänta.' },
                { choices: [
                    { t: 'Kör på, jag tittar på vägen!', reply: [{ p: 0, t: 'Vilken snäll pojke.' }] },
                    { t: 'Hur länge har ni varit ihop?', reply: [{ p: 0, t: 'Sju månader. Barnbarnen satte upp mig på Relationspiloten.' }] }
                ] },
                { p: 0, t: 'Jag trodde datorn skulle para ihop mig med en golfspelare från Danderyd. Den gav mig en snickare från Hägersten.' },
                { p: 1, t: 'Vi läser samma böcker och skrattar åt samma saker. Det räcker långt, det.' },
                { choices: [
                    { t: 'Det låter som en riktigt bra match.', reply: [{ p: 1, t: 'Den förstod oss bättre än vi själva, faktiskt.' }] },
                    { t: 'Har ni något tips till oss yngre?', reply: [{ p: 0, t: 'Sluta svajpa, börja prata.' }] }
                ] },
                { p: 0, t: 'Adressen är relationspiloten.pages.dev. Skriv upp den, unge man.' }
            ]
        },
        {
            id: 'amira-klara', ad: 'relationspiloten', names: 'Amira & Klara',
            people: [{ n: 'Amira', pitch: 1.1, voice: 0, col: '#cdb4db' }, { n: 'Klara', pitch: 1.25, voice: 2, col: '#95d5b2' }],
            steps: [
                { p: 0, t: 'Vi är inte ett par, innan du undrar. Vi är bästa vänner sedan i våras.' },
                { choices: [
                    { t: 'Hur träffades ni?', reply: [{ p: 1, t: 'Relationspiloten. Den hittar inte bara kärlek – den hittar likasinnade.' }] },
                    { t: 'Vad hittar ni på ikväll?', reply: [{ p: 1, t: 'Brädspel och alldeles för mycket te. Vi hittades av Relationspiloten, förresten.' }] }
                ] },
                { p: 0, t: 'Jag hade flyttat hit från Göteborg och kände ingen. Det var tyst i lägenheten i ett halvår.' },
                { p: 1, t: 'Och jag hade bott här i trettio år och kände ingen ändå. Stockholm, alltså.' },
                { choices: [
                    { t: 'Det är fler som känner så än man tror.', reply: [{ p: 0, t: 'Precis. Därför tycker vi att alla borde prova.' }] },
                    { t: 'Behöver ni en tredje till brädspelet?', reply: [{ p: 1, t: 'Du har ju en taxi att köra! Men tack, Micke.' }] }
                ] },
                { p: 0, t: 'Kolla relationspiloten.pages.dev. Ensamhet är inget man ska behöva stå ut med.' }
            ]
        }
    ],
    coupleChance: 0.14,       // andel resor som blir ett par/vänner i baksätet
    radioEvery: 300           // sekunder mellan radioreklam (när radion är på)
};

(function () {
    const U = MT.util;
    const $ = (id) => document.getElementById(id);
    const adById = (id) => MT.ADS.list.find((a) => a.id === id) || MT.ADS.list[0];

    // ---------- Reklambilder ritade på canvas ----------
    function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function drawIcon(g, ad, cx, cy, R) {
        g.save();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = R * 0.08;
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
        for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 - Math.PI / 2;
            g.fillStyle = k === 0 ? ad.accent : 'rgba(255,255,255,0.85)';
            g.beginPath();
            g.moveTo(cx + Math.cos(a) * R * 1.32, cy + Math.sin(a) * R * 1.32);
            g.lineTo(cx + Math.cos(a + 0.22) * R * 0.98, cy + Math.sin(a + 0.22) * R * 0.98);
            g.lineTo(cx + Math.cos(a - 0.22) * R * 0.98, cy + Math.sin(a - 0.22) * R * 0.98);
            g.closePath(); g.fill();
        }
        const s = R * 0.5;
        g.fillStyle = ad.accent;
        g.beginPath();
        g.moveTo(cx, cy + s * 0.9);
        g.bezierCurveTo(cx - s * 1.6, cy - s * 0.2, cx - s * 0.7, cy - s * 1.3, cx, cy - s * 0.45);
        g.bezierCurveTo(cx + s * 0.7, cy - s * 1.3, cx + s * 1.6, cy - s * 0.2, cx, cy + s * 0.9);
        g.fill();
        g.restore();
    }
    function wrap(g, text, maxW) {
        const words = text.split(' '), lines = [];
        let line = '';
        for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
        if (line) lines.push(line);
        return lines;
    }
    function billboardCanvas(ad) {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 512;
        const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 1024, 512);
        gr.addColorStop(0, ad.bg[0]); gr.addColorStop(1, ad.bg[1]);
        g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
        const glow = g.createRadialGradient(860, 120, 10, 860, 120, 420);
        glow.addColorStop(0, ad.accent + '88'); glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = glow; g.fillRect(0, 0, 1024, 512);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '700 24px Barlow, Arial, sans-serif'; g.textAlign = 'left';
        g.fillText('ANNONS', 40, 52);
        drawIcon(g, ad, 840, 220, 105);
        g.fillStyle = '#fff'; g.font = '800 92px Barlow, Arial, sans-serif';
        g.fillText(ad.title, 40, 170);
        g.font = '700 42px Barlow, Arial, sans-serif';
        wrap(g, ad.tagline, 640).forEach((l, i) => g.fillText(l, 40, 245 + i * 52));
        g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '500 28px Barlow, Arial, sans-serif';
        wrap(g, ad.sub, 640).forEach((l, i) => g.fillText(l, 40, 365 + i * 36));
        g.font = '800 34px Barlow, Arial, sans-serif';
        const w = g.measureText(ad.short).width + 56;
        g.fillStyle = ad.accent; roundRect(g, 40, 418, w, 62, 31); g.fill();
        g.fillStyle = '#1a1020'; g.fillText(ad.short, 68, 461);
        return c;
    }
    function busCanvas(ad) {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 104;
        const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 1024, 0);
        gr.addColorStop(0, ad.bg[0]); gr.addColorStop(1, ad.bg[1]);
        g.fillStyle = gr; g.fillRect(0, 0, 1024, 104);
        drawIcon(g, ad, 56, 52, 28);
        g.textAlign = 'left';
        let fs = 42;
        g.font = '800 ' + fs + 'px Barlow, Arial, sans-serif';
        while (g.measureText(ad.bus).width > 860 && fs > 22) { fs -= 2; g.font = '800 ' + fs + 'px Barlow, Arial, sans-serif'; }
        g.fillStyle = '#fff'; g.fillText(ad.bus, 110, 50);
        g.fillStyle = ad.accent; g.font = '800 28px Barlow, Arial, sans-serif';
        g.fillText(ad.short, 110, 88);
        return c;
    }

    MT.Ads = {
        canvases: {},
        texture(ad) {
            if (!this.canvases[ad.id]) this.canvases[ad.id] = billboardCanvas(ad);
            const t = new THREE.CanvasTexture(this.canvases[ad.id]);
            t.anisotropy = 8;
            return t;
        },
        decorateBus(mesh) {
            const ad = MT.ADS.list[Math.floor(Math.random() * MT.ADS.list.length)];
            if (!this.busMat) this.busMat = {};
            if (!this.busMat[ad.id]) this.busMat[ad.id] = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(busCanvas(ad)) });
            const L = mesh.userData.L, W = mesh.userData.W;
            for (const s of [-1, 1]) {
                const p = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.62), this.busMat[ad.id]);
                p.position.set(-L * 0.05, 1.33, s * (W / 2 + 0.03));
                if (s < 0) p.rotation.y = Math.PI;
                mesh.add(p);
            }
        },

        async copy(ad, btn) {
            const text = ad.url;
            let ok = false;
            try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
                try {
                    const ta = document.createElement('textarea');
                    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
                    document.body.appendChild(ta); ta.select();
                    ok = document.execCommand('copy');
                    ta.remove();
                } catch (e2) { ok = false; }
            }
            MT.Audio.click();
            if (ok && btn) { const old = btn.textContent; btn.textContent = 'Kopierad ✓ – klistra in var du vill'; btn.classList.add('done'); setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 2600); }
            if (ok) MT.UI.toast('Länken är kopierad! Klistra in den i Anteckningar eller skicka den till någon som behöver den.', 'money', 4);
            else { const inp = document.querySelector('.ad-url'); if (inp) { inp.focus(); inp.select(); } MT.UI.toast('Kunde inte kopiera automatiskt – markera adressen och kopiera den själv.', 'warn', 4); }
            MT.Game.S.adCopies = (MT.Game.S.adCopies || 0) + 1;
        },
        canShare() { return !!navigator.share; },
        async share(ad) {
            try { await navigator.share({ title: ad.title, text: ad.tagline, url: ad.url }); }
            catch (e) { if (e && e.name !== 'AbortError') this.copy(ad); }
        },

        // Knappar för en annons (används i kortet, samtalet och radiochippet)
        actions(ad, onDone, doneLabel) {
            const row = document.createElement('div');
            row.className = 'ad-actions';
            const b = (label, cls, fn) => { const x = document.createElement('button'); x.className = cls; x.textContent = label; x.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); row.appendChild(x); return x; };
            const cb = b('Kopiera länken', 'btn-primary', () => this.copy(ad, cb));
            if (this.canShare()) b('Dela', 'btn-ghost', () => this.share(ad));
            const a = document.createElement('a');
            a.className = 'btn-ghost'; a.href = ad.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Öppna sidan';
            row.appendChild(a);
            if (onDone) b(doneLabel || 'Klar', 'btn-ghost', onDone);
            return row;
        },
        urlField(ad) {
            const i = document.createElement('input');
            i.className = 'ad-url'; i.readOnly = true; i.value = ad.url;
            i.addEventListener('focus', () => i.select());
            return i;
        }
    };

    // ---------- Kopplas in i spelmotorn ----------
    const G = MT.Game;
    Object.assign(G, {
        buildAds() {
            const map = MT.MAP, grid = this.grid, Y = MT.LAND_Y;
            this.billboards = [];
            this.couplesUsed = 0; this.ridesSinceCouple = 3;
            this.radioAdT = 120; this.radioAdIdx = 0;
            const frame = new THREE.MeshLambertMaterial({ color: 0x2b2f35 });
            MT.ADS.billboards.forEach((site, i) => {
                const road = map.roads.find((r) => r.name === site.road);
                if (!road) return;
                const pts = road.pts.map((p) => ({ x: p[0], y: p[1] }));
                const L = U.polyLen(pts);
                let placed = null;
                for (const dt of [0, 0.03, -0.03, 0.06, -0.06, 0.09, -0.09, 0.12]) {
                    const t = U.clamp(site.t + dt, 0.05, 0.95);
                    const p = U.pointAlong(pts, t * L);
                    const nx = -p.dy * site.side, ny = p.dx * site.side;
                    const a = road.w / 2 + 2.5;
                    let ok = true;
                    for (let o = a; o <= a + 11; o += 1.5) {
                        const tt = grid.typeAt(p.x + nx * o, p.y + ny * o);
                        if (tt === MT.T.BUILDING || tt === MT.T.LANDMARK || tt === MT.T.WATER || tt === MT.T.ROAD || tt < 0) { ok = false; break; }
                    }
                    if (ok) { placed = { x: p.x + nx * (a + 5.5), y: p.y + ny * (a + 5.5), nx, ny, dx: p.dx, dy: p.dy }; break; }
                }
                if (!placed) return;
                const ad = MT.ADS.list[i % MT.ADS.list.length];
                const tex = MT.Ads.texture(ad);
                const face = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x333333 });
                const grp = new THREE.Group();
                grp.position.set(placed.x, Y, placed.y);
                grp.rotation.y = -Math.atan2(placed.ny, placed.nx);
                const panel = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 0.35), [frame, frame, frame, frame, face, face]);
                panel.position.y = 7.4;
                grp.add(panel);
                const trim = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.25, 0.5), frame);
                trim.position.y = 4.55;
                grp.add(trim);
                for (const s of [-1, 1]) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.6, 8), frame);
                    pole.position.set(s * 3.6, 2.3, 0);
                    grp.add(pole);
                    const k = grid.idx(placed.x + placed.nx * s * 3.6, placed.y + placed.ny * s * 3.6);
                    if (k >= 0 && grid.type[k] !== MT.T.ROAD) grid.type[k] = MT.T.LANDMARK;
                }
                this.scene.add(grp);
                this.billboards.push({ ad, x: placed.x, y: placed.y, face, grp });
            });
            this.adCompanion = null;
            this.bindAdUI();
        },

        bindAdUI() {
            $('ad-peek').addEventListener('click', (e) => { e.stopPropagation(); this.peekAd(); });
            addEventListener('keydown', (e) => {
                if (this.convo) {
                    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); this.convoAdvance(0); }
                    else if (e.code === 'Digit1' || e.code === 'Numpad1') { e.stopImmediatePropagation(); this.convoAdvance(0); }
                    else if (e.code === 'Digit2' || e.code === 'Numpad2') { e.stopImmediatePropagation(); this.convoAdvance(1); }
                    else if (e.code === 'Escape') { e.stopImmediatePropagation(); this.convoEnd(); }
                    else if (e.code !== 'Tab') e.stopImmediatePropagation();
                    return;
                }
                if (this.peek && (e.code === 'Escape' || e.code === 'KeyK')) { e.stopImmediatePropagation(); this.closePeek(); return; }
                if (this.started && e.code === 'KeyK' && !e.repeat) { e.stopImmediatePropagation(); this.peekAd(); }
            }, true);
        },

        nearBillboard() {
            const P = this.S.P;
            const fx = Math.cos(P.h), fy = Math.sin(P.h);
            let best = null;
            for (const b of this.billboards) {
                const dx = b.x - P.x, dy = b.y - P.y, d = Math.hypot(dx, dy);
                if (d > 95 || d < 6) continue;
                if ((dx * fx + dy * fy) / d < 0.3) continue;
                if (!best || d < best.d) best = { b, d };
            }
            return best && best.b;
        },

        // ---------- Kika på reklamen (slow motion) ----------
        peekAd() {
            if (this.peek || this.convo || !this.started) return;
            const b = this.nearBillboard();
            if (!b) { MT.UI.toast('Ingen reklamtavla i sikte just nu.', '', 1.8); return; }
            this.peek = { b, t: 0 };
            this.S.adPeeks = (this.S.adPeeks || 0) + 1;
            MT.Audio.duck = 0.3; MT.Audio.applyVolumes();
            MT.Audio.tone && MT.Audio.ok() && MT.Audio.tone('sine', 660, MT.Audio.ctx.currentTime, 0.6, 0.05, null, 330);
            const ad = b.ad, card = $('ad-card');
            const body = card.querySelector('.ad-body');
            body.textContent = '';
            const img = document.createElement('img');
            img.className = 'ad-img'; img.alt = ad.title + ' – reklamtavla';
            img.src = MT.Ads.canvases[ad.id].toDataURL('image/jpeg', 0.85);
            const tag = document.createElement('div'); tag.className = 'ad-tag'; tag.textContent = 'Annons · ett av Mickes egna projekt';
            const h = document.createElement('h3'); h.textContent = ad.title;
            const p = document.createElement('p'); p.textContent = ad.tagline + ' ' + ad.sub + '.';
            const joke = document.createElement('p'); joke.className = 'ad-joke'; joke.textContent = 'Krutgumman rullar i slow motion medan du läser. Gör aldrig så här i verkligheten.';
            body.append(img, tag, h, p, MT.Ads.urlField(ad), MT.Ads.actions(ad, () => this.closePeek(), 'Tillbaka till ratten'), joke);
            card.classList.remove('hidden');
            $('ad-peek').classList.add('hidden');
        },
        closePeek() {
            if (!this.peek) return;
            this.peek = null;
            $('ad-card').classList.add('hidden');
            MT.Audio.duck = 1; MT.Audio.applyVolumes();
        },
        peekCam() {
            if (!this.peek) return false;
            const P = this.S.P, b = this.peek.b, cam = this.camera, dt = this.realDt || 0.016;
            this.peek.t += dt;
            const fx = Math.cos(this.camH), fy = Math.sin(this.camH);
            const want = new THREE.Vector3(P.x - fx * 7, MT.LAND_Y + 3.2, P.y - fy * 7);
            const look = new THREE.Vector3(b.x, MT.LAND_Y + 7.4, b.y);
            // flytta blicken så att tavlan syns bredvid kortet (höger på dator, nederkant på mobil)
            const dist = Math.hypot(b.x - this.camPos.x, b.y - this.camPos.z);
            if (cam.aspect > 1.1) { const vx = b.x - this.camPos.x, vz = b.y - this.camPos.z, vl = Math.hypot(vx, vz) || 1; look.x += (-vz / vl) * dist * 0.3; look.z += (vx / vl) * dist * 0.3; }
            else look.y -= dist * 0.38;
            const k = 1 - Math.exp(-dt * 2.5);
            this.camPos.lerp(want, k);
            this.camLook.lerp(look, k);
            cam.position.copy(this.camPos);
            cam.lookAt(this.camLook);
            this.car.group.visible = true;
            return true;
        },

        // ---------- Samtal i baksätet ----------
        convoStart(T) {
            const sc = MT.ADS.couples.find((c) => c.id === T.passenger.couple);
            if (!sc) return;
            T.convoDone = true;
            this.convo = { sc, T, i: 0, queue: [], ad: adById(sc.ad) };
            $('ad-peek').classList.add('hidden');
            MT.Audio.duck = 0.25; MT.Audio.applyVolumes();
            const el = $('convo');
            el.querySelector('.convo-names').textContent = sc.names + ' i baksätet';
            el.querySelector('.convo-log').textContent = '';
            el.classList.remove('hidden');
            this.convoNext();
        },
        convoLine(p, text, me) {
            const log = $('convo').querySelector('.convo-log');
            const row = document.createElement('div');
            row.className = 'convo-line' + (me ? ' me' : '');
            const who = document.createElement('b');
            const person = me ? { n: 'Micke', col: '#ffd400' } : this.convo.sc.people[p];
            who.textContent = person.n;
            who.style.color = person.col;
            const t = document.createElement('span'); t.textContent = text;
            row.append(who, t);
            log.appendChild(row);
            while (log.children.length > 4) log.removeChild(log.firstChild);
            if (!me) MT.Audio.say(text, { pitch: person.pitch, voice: person.voice, rate: 1.05 });
        },
        convoNext() {
            const C = this.convo;
            if (!C) return;
            const btns = $('convo').querySelector('.convo-btns');
            btns.textContent = '';
            if (C.queue.length) { const l = C.queue.shift(); this.convoLine(l.p, l.t); return this.convoWait(); }
            const step = C.sc.steps[C.i];
            if (!step) return this.convoAd();
            C.i++;
            if (step.choices) {
                C.choices = step.choices;
                step.choices.forEach((ch, k) => {
                    const b = document.createElement('button');
                    b.className = 'convo-choice';
                    b.textContent = (k + 1) + '. ' + ch.t;
                    b.addEventListener('click', (e) => { e.stopPropagation(); this.convoAdvance(k); });
                    btns.appendChild(b);
                });
                return;
            }
            this.convoLine(step.p, step.t);
            this.convoWait();
        },
        convoWait() {
            const C = this.convo;
            C.choices = null;
            const btns = $('convo').querySelector('.convo-btns');
            btns.textContent = '';
            const b = document.createElement('button');
            b.className = 'btn-primary convo-go';
            b.textContent = 'Fortsätt';
            b.addEventListener('click', (e) => { e.stopPropagation(); this.convoAdvance(0); });
            btns.appendChild(b);
        },
        convoAdvance(k) {
            const C = this.convo;
            if (!C || C.adShown) { if (C && C.adShown && k === 0) this.convoEnd(); return; }
            MT.Audio.click();
            if (C.choices) {
                const ch = C.choices[k] || C.choices[0];
                C.choices = null;
                this.convoLine(0, ch.t, true);
                C.queue.push(...ch.reply);
                return this.convoNext();
            }
            this.convoNext();
        },
        convoAd() {
            const C = this.convo;
            C.adShown = true;
            const btns = $('convo').querySelector('.convo-btns');
            btns.textContent = '';
            const box = document.createElement('div');
            box.className = 'convo-ad';
            const tag = document.createElement('div'); tag.className = 'ad-tag'; tag.textContent = 'Annons · ' + C.ad.title + ' är ett av Mickes egna projekt';
            box.append(tag, MT.Ads.urlField(C.ad), MT.Ads.actions(C.ad, () => this.convoEnd(), 'Kör vidare'));
            btns.appendChild(box);
        },
        convoEnd() {
            if (!this.convo) return;
            this.convo = null;
            $('convo').classList.add('hidden');
            MT.Audio.duck = 1; MT.Audio.applyVolumes();
            try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* */ }
            MT.UI.toast('Kärleksdricks utlovad – kör dem säkert fram!', '', 2.5);
        },

        // ---------- Radioreklam ----------
        radioAd() {
            const ad = MT.ADS.list[this.radioAdIdx % MT.ADS.list.length];
            const line = MT.ADS.radio[this.radioAdIdx % MT.ADS.radio.length].replace('{spoken}', ad.spoken);
            this.radioAdIdx++;
            const A = MT.Audio;
            if (A.ok()) { const t = A.ctx.currentTime; [784, 988, 1175].forEach((f, i) => A.tone('triangle', f, t + i * 0.12, 0.4, 0.05)); }
            setTimeout(() => A.say(line, { pitch: 0.95, rate: 1.0, voice: 3 }), 600);
            this.showAdChip(ad);
        },
        showAdChip(ad) {
            const el = $('ad-chip');
            el.textContent = '';
            const t = document.createElement('span'); t.className = 'ad-chip-t'; t.textContent = 'Annons på P-Krut · ' + ad.title;
            const b = document.createElement('button'); b.textContent = 'Kopiera länken';
            b.addEventListener('click', (e) => { e.stopPropagation(); MT.Ads.copy(ad, b); });
            const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Stäng');
            x.addEventListener('click', (e) => { e.stopPropagation(); el.classList.add('hidden'); });
            el.append(t, b, x);
            el.classList.remove('hidden');
            clearTimeout(this.chipT);
            this.chipT = setTimeout(() => el.classList.add('hidden'), 14000);
        },

        // ---------- Varje bildruta ----------
        adsUpdate(dt) {
            const S = this.S, T = S.trip, rdt = this.realDt || dt;
            // tavlorna lyser på kvällen
            const n = this.world.env.night;
            for (const b of this.billboards) b.face.emissive.setScalar(0.22 + n * 0.75);
            // knappen "Kika på reklamen"
            const near = !this.peek && !this.convo && this.nearBillboard();
            $('ad-peek').classList.toggle('hidden', !near);
            // sällskap i baksätet följer huvudpassageraren
            const couple = T && T.passenger.couple;
            if (couple && !this.adCompanion) {
                this.adCompanion = MT.Vehicles.makePassenger(U.rng(T.passenger.seed + 7));
                this.scene.add(this.adCompanion);
            }
            if (this.adCompanion) {
                const p = this.passenger;
                this.adCompanion.visible = !!couple && p.visible;
                if (couple) {
                    const r = p.rotation.y;
                    this.adCompanion.position.set(p.position.x + Math.cos(r) * 0.85, p.position.y, p.position.z - Math.sin(r) * 0.85);
                    this.adCompanion.rotation.y = r;
                } else { this.scene.remove(this.adCompanion); this.adCompanion = null; }
            }
            if (couple && T.phase === 'riding' && !T.convoDone && T.elapsed > 4) this.convoStart(T);
            // radioreklam
            if (MT.Radio.index >= 0 && MT.Audio.voices && !this.convo && !this.peek) {
                this.radioAdT -= rdt;
                if (this.radioAdT <= 0) { this.radioAdT = MT.ADS.radioEvery; this.radioAd(); }
            }
        }
    });

    // Par/vänner som kunder ibland
    const baseOffer = G.makeOffer;
    G.makeOffer = function () {
        const o = baseOffer.call(this);
        if (!o || o.dest.kind === 'airport') return o;
        this.ridesSinceCouple = (this.ridesSinceCouple || 0) + 1;
        if (this.ridesSinceCouple >= 3 && this.rng() < MT.ADS.coupleChance * 2) {
            const sc = MT.ADS.couples[(this.couplesUsed || 0) % MT.ADS.couples.length];
            this.couplesUsed = (this.couplesUsed || 0) + 1;
            this.ridesSinceCouple = 0;
            o.passenger.name = sc.names;
            o.passenger.couple = sc.id;
            o.passenger.rating = 4.97;
        }
        return o;
    };
    const basePayout = G.payout;
    G.payout = function (T, st) {
        basePayout.call(this, T, st);
        if (T.passenger.couple) {
            this.S.money += 40; this.S.earned += 40;
            setTimeout(() => MT.UI.toast('Kärleksdricks från ' + T.passenger.name + ': +40 kr', 'money', 3), 900);
        }
    };
})();
