// ============================================================================
// PARTNERS.JS – Lokala samarbetspartner (pizzerior, restauranger, caféer)
// - Partnerns skylt visar namnet, eller logotypen när det finns en bild
//   (lägg bilden i img/partners/ och skriv sökvägen i stadsfilens partners)
// - Skylten lyser upp och en ljuspelare visar vägen när resan går dit
// - En femstjärnig resa dit ger partnerns erbjudande, om partnern har ett
// - Demoläge för säljmöten: index.html?demo#halleforsnas visar exempel-
//   erbjudanden (tydligt märkta som exempel)
// Partnerna och deras erbjudanden skrivs in i stadsfilen (fältet partners).
// ============================================================================
(function () {
    const U = MT.util;
    const $ = (id) => document.getElementById(id);

    MT.Partners = {
        demo: /[?&]demo\b/.test(location.search),
        signs: [],

        get(id) { return (MT.CITY.partners || {})[id] || null; },

        // Erbjudandet som gäller just nu (riktigt, eller exempel i demoläget)
        offerFor(id) {
            const p = this.get(id);
            if (!p) return null;
            if (p.offer) return Object.assign({ demo: false }, p.offer);
            if (this.demo && p.demo) return { text: p.demo, demo: true };
            return null;
        },

        // Skylt: namn och undertitel, eller logotypen om den finns
        signCanvas(p, w = 1024, h = 256) {
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const g = c.getContext('2d');
            const draw = (img) => {
                g.fillStyle = p.bg; g.fillRect(0, 0, w, h);
                g.strokeStyle = p.accent || p.fg; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
                if (img) {
                    const s = Math.min((w * 0.9) / img.width, (h * 0.8) / img.height);
                    g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
                    return;
                }
                g.fillStyle = p.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
                let fs = h * (p.sub ? 0.42 : 0.5);
                g.font = '800 ' + fs + 'px Barlow, Arial, sans-serif';
                while (g.measureText(p.sign).width > w * 0.88 && fs > 20) { fs -= 4; g.font = '800 ' + fs + 'px Barlow, Arial, sans-serif'; }
                g.fillText(p.sign, w / 2, p.sub ? h * 0.42 : h / 2);
                if (p.sub) {
                    g.font = '600 ' + Math.round(h * 0.16) + 'px Barlow, Arial, sans-serif';
                    g.globalAlpha = 0.85; g.fillStyle = p.fg;
                    g.fillText(p.sub, w / 2, h * 0.76);
                    g.globalAlpha = 1;
                }
            };
            draw(null);
            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 8;
            if (p.logo) {
                const img = new Image();
                // När spelet öppnas som fil (file://) räknas bilden som främmande och
                // kan inte skickas till grafikkortet. Prova först på en testduk och
                // behåll textskylten om det inte går.
                img.onload = () => {
                    try {
                        const t = document.createElement('canvas'); t.width = t.height = 2;
                        const tg = t.getContext('2d'); tg.drawImage(img, 0, 0, 2, 2); tg.getImageData(0, 0, 1, 1);
                        draw(img); tex.needsUpdate = true;
                    } catch (e) { /* textskylten står kvar */ }
                };
                img.src = p.logo;
            }
            return tex;
        },

        // Skyltfasad med markis, fönster, uteservering, ljusslinga och ljuspelare.
        // o: { x, z (husets mitt), d (husets djup), w (fasadens bredd), h (höjd),
        //      front: [fx, fz] riktning ut mot gatan }
        storefront(ctx, id, o) {
            const p = this.get(id);
            if (!p) return;
            const { scene, lam, Y, anim } = ctx;
            const g = new THREE.Group();
            g.position.set(o.x, Y, o.z);
            g.rotation.y = Math.atan2(o.front[0], o.front[1]);
            scene.add(g);
            const put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
            const fz = o.d / 2;
            const sw = Math.min(o.w * 0.86, 15), sh = sw / 4;
            const sy = Math.min(o.h + sh * 0.55, Math.max(4.2, o.h - 0.6));

            // skylten
            const tex = this.signCanvas(p);
            const face = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
            const side = lam(p.bg);
            const sign = put(new THREE.BoxGeometry(sw, sh, 0.35), [side, side, side, side, face, side], 0, sy, fz + 0.3);
            // fönster och dörr
            put(new THREE.BoxGeometry(o.w * 0.78, 2.1, 0.15), lam('#1d2733', '#ffd79a'), 0, 1.9, fz + 0.08);
            put(new THREE.BoxGeometry(1.5, 2.4, 0.2), lam('#3b2a20'), o.w * 0.3, 1.2, fz + 0.12);
            // markis med ränder i partnerns färger
            const ac = document.createElement('canvas'); ac.width = 128; ac.height = 8;
            const ag = ac.getContext('2d');
            for (let k = 0; k < 16; k++) { ag.fillStyle = k % 2 ? '#f6f1e6' : (p.accent || p.bg); ag.fillRect(k * 8, 0, 8, 8); }
            const awn = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 0.8, 2.2), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(ac), side: THREE.DoubleSide }));
            awn.position.set(0, 3.35, fz + 1.0); awn.rotation.x = -Math.PI / 2 + 0.45; g.add(awn);
            // uteservering: bord, stolar och parasoller
            const wood = lam('#6b4b33'), metal = lam('#2b2f33'), umb = lam(p.accent || p.bg);
            const nT = Math.max(2, Math.min(4, Math.floor(o.w / 7)));
            for (let k = 0; k < nT; k++) {
                const tx = (k - (nT - 1) / 2) * (o.w / nT), tz = fz + 5.2;
                put(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), wood, tx, 0.78, tz);
                put(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 6), metal, tx, 0.39, tz);
                for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.42, 0.45, 0.42), wood, tx + s * 0.85, 0.23, tz);
                put(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), metal, tx, 1.5, tz);
                put(new THREE.ConeGeometry(1.4, 0.55, 8), umb, tx, 2.6, tz);
            }
            // blomlådor vid dörren
            for (const s of [-1, 1]) {
                put(new THREE.BoxGeometry(1.2, 0.55, 0.5), lam('#5a4636'), s * o.w * 0.42, 0.28, fz + 0.6);
                put(new THREE.SphereGeometry(0.45, 8, 6), lam('#3f7d3a'), s * o.w * 0.42, 0.75, fz + 0.6);
                put(new THREE.SphereGeometry(0.16, 6, 4), lam('#e2556b'), s * o.w * 0.42 + 0.2, 1.02, fz + 0.7);
            }
            // ljusslinga mellan två stolpar över uteserveringen
            const half = o.w / 2;
            for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6), metal, s * half, 1.8, fz + 7.6);
            g.updateMatrixWorld(true);
            const bpos = [];
            for (let k = 0; k <= 18; k++) {
                const t = k / 18, v = new THREE.Vector3(-half + t * o.w, 3.5 - Math.sin(t * Math.PI) * 0.7, fz + 7.6 - Math.sin(t * Math.PI * 2) * 0.4);
                v.applyMatrix4(g.matrixWorld);
                bpos.push(v.x, v.y, v.z);
            }
            const bg = new THREE.BufferGeometry();
            bg.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
            const bm = new THREE.PointsMaterial({ size: 1.6, color: 0xffd38a, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2 });
            const bulbsPts = new THREE.Points(bg, bm); bulbsPts.frustumCulled = false; scene.add(bulbsPts);
            // ljuspelaren som syns när resan går hit
            const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.accent || '#ffd400'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 60, 16, 1, true), beamMat);
            beam.position.set(0, 30, fz + 5); g.add(beam);
            const entry = { id, face, bulbs: bm, beam: beamMat, hl: 0, night: 0 };
            this.signs.push(entry);
            anim.push({ night: (n) => { entry.night = n; } });
        },

        // Varje bildruta: skylten lyser, mer när resan går hit
        update(dt, g) {
            const T = g.S.trip, t = g.time || 0;
            const target = T && T.dest && T.dest.partner;
            for (const s of this.signs) {
                const want = target === s.id ? 1 : 0;
                s.hl += (want - s.hl) * Math.min(1, dt * 2.5);
                const pulse = 0.5 + 0.5 * Math.sin(t * 4);
                s.face.emissive.setScalar(0.25 + s.night * 0.7 + s.hl * (0.25 + 0.35 * pulse));
                s.bulbs.opacity = 0.18 + s.night * 0.82;
                s.beam.opacity = s.hl * (0.1 + 0.08 * pulse) * (0.5 + s.night * 0.6);
            }
        }
    };

    // ---------- Kopplas in i spelmotorn ----------
    const G = MT.Game;

    // Fler resor går till partnerna (ungefär var fjärde)
    const baseOffer = G.makeOffer;
    G.makeOffer = function () {
        const o = baseOffer.call(this);
        if (!o || !MT.CITY.partners || this.scen || o.passenger.couple || o.dest.kind === 'airport') return o;
        if (this.rng() > 0.27) return o;
        const cands = MT.MAP.stops.filter((s) => s.partner && s !== o.pickup && Math.hypot(s.px - o.pickup.px, s.py - o.pickup.py) > 250);
        if (!cands.length) return o;
        const d = cands[Math.floor(this.rng() * cands.length)];
        const r = this.graph.route(o.pickup.px, o.pickup.py, d.px, d.py);
        if (!r) return o;
        const CFG = MT.CFG;
        o.dest = d;
        o.tripLen = r.len;
        o.fare = Math.round((CFG.fare.base + CFG.fare.perMeter * r.len) * (o.night ? CFG.fare.nightMul : 1) * o.surge);
        return o;
    };

    // Femstjärnig resa till en partner ger erbjudandet
    const basePayout = G.payout;
    G.payout = function (T, st) {
        basePayout.call(this, T, st);
        const id = T.dest && T.dest.partner;
        if (!id || T.stars !== 5) return;
        const off = MT.Partners.offerFor(id);
        if (off) setTimeout(() => this.couponShow(id, off), 1700);
    };

    const baseAds = G.adsUpdate;
    G.adsUpdate = function (dt) {
        baseAds.call(this, dt);
        if (MT.Partners.signs.length) MT.Partners.update(this.realDt || dt, this);
    };

    Object.assign(G, {
        couponShow(id, off) {
            const p = MT.Partners.get(id);
            if (!p || this.coupon) return;
            let el = $('coupon');
            if (!el) {
                el = document.createElement('div');
                el.id = 'coupon';
                el.className = 'hidden';
                document.body.appendChild(el);
                addEventListener('keydown', (e) => {
                    if (!this.coupon) return;
                    if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); this.couponClose(); }
                    else if (e.code !== 'Tab') e.stopImmediatePropagation();
                }, true);
            }
            const code = off.code || (off.demo ? 'DEMO-' + Math.random().toString(36).slice(2, 6).toUpperCase() : '');
            el.textContent = '';
            const card = document.createElement('div'); card.className = 'coupon-card';
            card.style.setProperty('--cp-bg', p.bg); card.style.setProperty('--cp-fg', p.fg); card.style.setProperty('--cp-ac', p.accent || p.fg);
            const kick = document.createElement('div'); kick.className = 'coupon-kicker'; kick.textContent = '★★★★★ Femstjärnig resa · spelet är pausat';
            const head = document.createElement('div'); head.className = 'coupon-head';
            if (p.logo) { const img = document.createElement('img'); img.src = p.logo; img.alt = p.name; img.onerror = () => { img.remove(); head.textContent = p.name; }; head.appendChild(img); }
            else head.textContent = p.name;
            const lead = document.createElement('p'); lead.className = 'coupon-lead'; lead.textContent = 'Tack för att du körde hit så fint! ' + p.name + ' bjuder på:';
            const offer = document.createElement('div'); offer.className = 'coupon-offer'; offer.textContent = off.text;
            card.append(kick, head, lead, offer);
            if (code) {
                const c = document.createElement('div'); c.className = 'coupon-code'; c.textContent = code;
                card.appendChild(c);
            }
            const fine = document.createElement('p'); fine.className = 'coupon-fine';
            fine.textContent = off.demo
                ? 'EXEMPEL – så här kan ett erbjudande se ut. Det här är inget riktigt erbjudande än.'
                : (off.valid ? off.valid + '. ' : '') + 'Visa koden i kassan. En per person.';
            card.appendChild(fine);
            const row = document.createElement('div'); row.className = 'coupon-btns';
            if (code && !off.demo) {
                const cb = document.createElement('button'); cb.className = 'btn-primary'; cb.textContent = 'Kopiera koden';
                cb.addEventListener('click', (e) => {
                    e.stopPropagation();
                    try { navigator.clipboard.writeText(code); cb.textContent = 'Kopierad ✓'; } catch (err) { cb.textContent = code; }
                });
                row.appendChild(cb);
            }
            const ok = document.createElement('button'); ok.className = code && !off.demo ? 'btn-ghost' : 'btn-primary'; ok.textContent = 'Kör vidare';
            ok.addEventListener('click', (e) => { e.stopPropagation(); this.couponClose(); });
            row.appendChild(ok);
            card.appendChild(row);
            el.appendChild(card);
            el.classList.remove('hidden');
            this.coupon = { id, code };
            const S = this.S;
            S.coupons = (S.coupons || []).concat([{ id, name: p.name, text: off.text, code, demo: !!off.demo, t: Date.now() }]).slice(-20);
            MT.Audio.duck = 0.3; MT.Audio.applyVolumes();
            MT.Audio.stars && MT.Audio.stars(5);
            this.save();
        },
        couponClose() {
            if (!this.coupon) return;
            this.coupon = null;
            const el = $('coupon');
            if (el) el.classList.add('hidden');
            MT.Audio.duck = 1; MT.Audio.applyVolumes();
            MT.Audio.click();
        }
    });
})();
