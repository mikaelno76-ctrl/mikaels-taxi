// ============================================================================
// CHARGERACE.JS – Laddracet på 222:an
// Tryck på Snabbladda: åtta taxibilar ställer upp på Folkungagatan och racar
// via Danvikstull och Värmdöleden (väg 222) till Supercharger Nacka Forum.
// Alla får ladda, men ju bättre placering desto billigare el (kr/kWh).
// ============================================================================
(function () {
    const U = MT.util, CFG = MT.CFG;

    const RACERS = [
        { name: 'Bolt-ligan', color: '#10b981' },
        { name: 'Stockholm Kurir', color: '#f97316' },
        { name: 'City V.I.P.', color: '#8b5cf6' },
        { name: 'Laddkö-Lasse', color: '#e63946' },
        { name: 'Nattugglan Taxi', color: '#243b6b' },
        { name: 'Söderekipaget', color: '#f1f1ea' },
        { name: 'Snabba Svennes Limo', color: '#ff70a6' }
    ];
    const SKILL = [0.92, 0.95, 0.99, 1.02, 1.06, 1.1, 1.14];

    function gantry(scene, x, y, faceAngle, text, bg) {
        const Y = MT.LAND_Y;
        const grp = new THREE.Group();
        grp.position.set(x, Y, y);
        grp.rotation.y = faceAngle;
        const tex = U.textTexture(text, { w: 1024, h: 128, bg, color: '#fff', font: '800 64px Barlow, Arial' });
        const face = new THREE.MeshBasicMaterial({ map: tex });
        const side = new THREE.MeshLambertMaterial({ color: bg });
        const sign = new THREE.Mesh(new THREE.BoxGeometry(18, 2.6, 0.3), [side, side, side, side, face, face]);
        sign.position.y = 8.6;
        const steel = new THREE.MeshLambertMaterial({ color: '#8a8f94' });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 0.4, 0.4), steel);
        beam.position.y = 10.1;
        grp.add(sign, beam);
        for (const s of [-1, 1]) {
            const pole = new THREE.Mesh(new THREE.BoxGeometry(0.4, 10.2, 0.4), steel);
            pole.position.set(s * 13, 5.1, 0);
            grp.add(pole);
        }
        scene.add(grp);
        return grp;
    }

    Object.assign(MT.Game, {
        buildChargeRace() {
            const map = MT.MAP;
            this.raceCharger = map.chargers.find((c) => c.race) || map.chargers[0];
            this.racers = RACERS.map((r, i) => {
                const mesh = MT.Vehicles.makeCar('taxi', r.color);
                const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.textTexture(r.name, { w: 512, h: 96, color: '#fff', stroke: '#111', strokeWidth: 10, font: '800 50px Barlow, Arial' }), depthTest: false, transparent: true, sizeAttenuation: false }));
                label.scale.set(0.2, 0.0375, 1);
                label.position.y = 2.9;
                mesh.add(label);
                mesh.visible = false;
                this.scene.add(mesh);
                return Object.assign({ mesh, x: 0, y: 0, h: 0, s: 0, v: 0, off: 0, offT: 0, skill: SKILL[i], blockT: 0 }, r);
            });
            // Röda ljuspelare vid laddarna när batteriet är lågt
            const grad = document.createElement('canvas');
            grad.width = 4; grad.height = 128;
            const g = grad.getContext('2d');
            const gr = g.createLinearGradient(0, 0, 0, 128);
            gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
            g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
            const tex = new THREE.CanvasTexture(grad);
            this.chargerBeams = map.chargers.map((c) => {
                const m = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 140, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3344, map: tex, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
                m.position.set(c.cx, MT.LAND_Y + 70, c.cy);
                m.visible = false;
                this.scene.add(m);
                return { c, m };
            });
            // Vägskylt på 222:an och startportal på Folkungagatan
            const R = map.chargeRace;
            const a = Math.atan2(2060 - 1962, 3600 - 2980);
            gantry(this.scene, 3060, 1975, Math.atan2(-Math.cos(a), -Math.sin(a)), '222  VÄRMDÖ · NACKA', '#1f5fbf');
            this.raceArch = gantry(this.scene, R.start[0] + 86, R.start[1], -Math.PI / 2, 'START · LADDRACET PÅ 222:AN', '#c8202a');
            this.raceArch.visible = false;
        },

        nearestChargerDist() {
            const P = this.S.P;
            let best = Infinity;
            for (const c of MT.MAP.chargers) best = Math.min(best, Math.hypot(P.x - c.cx, P.y - c.cy));
            return best;
        },

        startChargeRace() {
            const S = this.S, P = S.P;
            if (!this.started || S.race) return;
            if (S.duel) { MT.UI.toast('Kör klart duellen först.', 'warn'); return; }
            if (S.trip && S.trip.phase !== 'pickup') { MT.UI.toast('Du har en kund i bilen – snabbladda efter körningen.', 'warn'); return; }
            if (P.battery > 92) { MT.UI.toast('Batteriet är redan nästan fullt. Kör några resor först!', '', 2.5); return; }
            if (S.trip) this.clearTrip();
            if (S.offer) { S.offer = null; MT.UI.offer(null); }
            const c = this.raceCharger, R = MT.MAP.chargeRace;
            const r = this.graph.route(R.start[0], R.start[1], c.cx, c.cy);
            if (!r) return;
            const pts = [{ x: R.start[0], y: R.start[1] }].concat(r.pts, [{ x: c.cx, y: c.cy }]);
            const clean = [pts[0]];
            for (const p of pts) { const q = clean[clean.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 0.5) clean.push(p); }
            S.race = { state: 'fade', pts: clean, total: U.polyLen(clean), t: 0, finished: 0, playerPos: 0, pos: 6, pS: 0, pOff: 0, startT: this.time };
            MT.Audio.click();
            MT.UI.fade('Laddkön på 222:an\nFörst till Supercharger Nacka Forum laddar billigast', true);
            setTimeout(() => this.placeRaceGrid(), 1100);
        },

        placeRaceGrid() {
            const S = this.S, D = S.race, P = S.P;
            if (!D) return;
            const slots = [];
            for (let row = 0; row < 4; row++) for (const side of [-1, 1]) slots.push({ s: 72 - row * 11, off: side * 4.6 });
            const playerSlot = CFG.chargeRace.playerSlot;
            const order = slots.map((_, i) => i).filter((i) => i !== playerSlot);
            for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
            const st = this.stats();
            this.racers.forEach((r, i) => {
                const sl = slots[order[i]];
                r.s = sl.s; r.off = r.offT = sl.off; r.v = 0; r.finished = false; r.park = null; r.blockT = 0;
                r.vmax = Math.min(33, st.maxSpeed * r.skill);
                const p = U.pointAlong(D.pts, r.s);
                r.x = p.x - p.dy * r.off; r.y = p.y + p.dx * r.off; r.h = Math.atan2(p.dy, p.dx);
                r.mesh.visible = true;
                r.mesh.position.set(r.x, MT.LAND_Y, r.y);
                r.mesh.rotation.y = -r.h;
            });
            const ps = slots[playerSlot];
            const p = U.pointAlong(D.pts, ps.s);
            Object.assign(P, { x: p.x - p.dy * ps.off, y: p.y + p.dx * ps.off, h: Math.atan2(p.dy, p.dx), vx: 0, vy: 0, v: 0, steer: 0 });
            this.doors = 0; this.doorsTarget = 0;
            this.snapCamera();
            // trafiken flyttar på sig från racesträckan
            for (const c of this.traffic.cars) {
                if (D.pts.some((q) => Math.hypot(q.x - c.rx, q.y - c.ry) < 140)) this.traffic.spawn(c, P.x, P.y, 650, 900);
            }
            this.raceArch.visible = true;
            D.state = 'countdown'; D.t = 3.4; D.last = 4;
            this.setRoute(this.raceCharger.cx, this.raceCharger.cy, '#ff4d5e');
            MT.UI.fade('', false);
            MT.UI.toast('Åtta taxibilar, sex laddstolpar. Bästa placering ger billigast el!', '', 4);
        },

        racePrice(pos) {
            const t = CFG.chargeRace.prices;
            return t[Math.min(t.length - 1, Math.max(0, pos - 1))];
        },

        raceUpdate(dt, st) {
            const S = this.S, D = S.race, P = S.P;
            // ljuspelare vid laddarna
            const low = P.battery < 35;
            for (const b of this.chargerBeams) {
                b.m.visible = D ? b.c === this.raceCharger && D.state !== 'done' : low;
                b.m.material.opacity = 0.35 + Math.sin(this.time * 3) * 0.1;
            }
            if (!D || D.state === 'fade') return;
            const c = this.raceCharger;

            // Spelarens framsteg längs sträckan
            let best = null, acc = 0;
            for (let i = 1; i < D.pts.length; i++) {
                const a = D.pts[i - 1], b = D.pts[i];
                const q = U.segDist(P.x, P.y, a.x, a.y, b.x, b.y);
                const L = Math.hypot(b.x - a.x, b.y - a.y);
                if (!best || q.d < best.d) {
                    const side = (P.x - a.x) * (-(b.y - a.y) / L) + (P.y - a.y) * ((b.x - a.x) / L);
                    best = { d: q.d, s: acc + q.t * L, off: side >= 0 ? q.d : -q.d };
                }
                acc += L;
            }
            D.pS = best.s; D.pOff = best.off;

            if (D.state === 'countdown') {
                P.lock = 0.1;
                D.t -= dt;
                const n = Math.ceil(D.t);
                if (n !== D.last) { D.last = n; MT.Audio.countdown(n > 0 ? n : 0); MT.UI.countdown(n > 0 ? String(n) : 'KÖR!'); }
                if (D.t <= 0) { D.state = 'race'; D.raceStart = this.time; setTimeout(() => MT.UI.countdown(''), 700); }
            }

            const racing = D.state === 'race' || D.state === 'done';
            const obstacles = [];
            if (racing) {
                obstacles.push({ x: P.x, y: P.y, v: Math.abs(P.v) });
                for (const r of this.racers) if (r.mesh.visible) obstacles.push({ x: r.x, y: r.y, v: r.v, r });
                for (const t of this.traffic.cars) if (Math.hypot(t.rx - P.x, t.ry - P.y) < 400) obstacles.push({ x: t.rx, y: t.ry, v: t.v });
            }
            for (const r of this.racers) {
                if (!r.mesh.visible) continue;
                if (r.park) {
                    const k = Math.min(1, dt * 1.6);
                    r.x += (r.park.x - r.x) * k; r.y += (r.park.y - r.y) * k;
                    r.h += U.angleDiff(r.h, r.park.h) * k;
                } else if (racing) {
                    const here = U.pointAlong(D.pts, r.s), ahead = U.pointAlong(D.pts, r.s + 30);
                    const turn = Math.abs(U.angleDiff(Math.atan2(here.dy, here.dx), Math.atan2(ahead.dy, ahead.dx)));
                    let tv = r.vmax * (1 - Math.min(0.62, turn / 1.3));
                    const hx = Math.cos(r.h), hy = Math.sin(r.h);
                    let blocked = false;
                    for (const o of obstacles) {
                        if (o.r === r) continue;
                        const dx = o.x - r.x, dy = o.y - r.y;
                        const fwd = dx * hx + dy * hy, lat = -dx * hy + dy * hx;
                        if (fwd > 0 && fwd < 10 && Math.abs(lat) < 2.4) { tv = Math.min(tv, o.v * 0.85); blocked = true; }
                    }
                    if (blocked) {
                        r.blockT += dt;
                        if (r.blockT > 0.5) { r.offT = r.offT > 0 ? -4.6 + this.rng() * 1.5 : 4.6 - this.rng() * 1.5; r.blockT = 0; }
                    } else r.blockT = Math.max(0, r.blockT - dt);
                    r.v += U.clamp(tv - r.v, -12 * dt, 6.5 * dt);
                    r.s += r.v * dt;
                    r.off += (r.offT - r.off) * Math.min(1, dt * 1.4);
                    const p = U.pointAlong(D.pts, r.s);
                    r.x = p.x - p.dy * r.off; r.y = p.y + p.dx * r.off;
                    r.h += U.angleDiff(r.h, Math.atan2(p.dy, p.dx)) * Math.min(1, dt * 6);
                    if (r.s >= D.total - 6) {
                        D.finished++;
                        r.finished = D.finished;
                        const k = r.finished - 1;
                        const ang = Math.atan2(c.normal.y, c.normal.x);
                        r.park = k < 6
                            ? { x: c.cx + c.dir.x * (k - 2.5) * 4.2 + c.normal.x * 3.2, y: c.cy + c.dir.y * (k - 2.5) * 4.2 + c.normal.y * 3.2, h: ang }
                            : { x: c.cx - c.normal.x * 9 + c.dir.x * (k === 6 ? -7 : 7), y: c.cy - c.normal.y * 9 + c.dir.y * (k === 6 ? -7 : 7), h: Math.atan2(c.dir.y, c.dir.x) };
                    }
                }
                r.mesh.position.set(r.x, MT.LAND_Y, r.y);
                r.mesh.rotation.y = -r.h;
                // krock mot spelaren
                const dP = Math.hypot(r.x - P.x, r.y - P.y);
                if (dP < 9) {
                    const fx = Math.cos(r.h), fy = Math.sin(r.h), half = 1.7;
                    const pts = [[P.x, P.y], [P.x + Math.cos(P.h) * 1.8, P.y + Math.sin(P.h) * 1.8], [P.x - Math.cos(P.h) * 1.8, P.y - Math.sin(P.h) * 1.8]];
                    let hit = null;
                    for (const [px, py] of pts) {
                        const q = U.segDist(px, py, r.x - fx * half, r.y - fy * half, r.x + fx * half, r.y + fy * half);
                        if (q.d < 2.0 && (!hit || q.d < hit.d)) hit = { d: q.d, nx: px - q.x, ny: py - q.y };
                    }
                    if (hit) {
                        const L = Math.hypot(hit.nx, hit.ny) || 1, nx = hit.nx / L, ny = hit.ny / L;
                        P.x += nx * (2.0 - hit.d); P.y += ny * (2.0 - hit.d);
                        const vn = P.vx * nx + P.vy * ny;
                        if (vn < 0) { P.vx -= vn * 1.3 * nx; P.vy -= vn * 1.3 * ny; this.impact(Math.abs(vn) + 1.5, true); }
                    }
                }
            }

            // Placering just nu
            if (D.state !== 'done') {
                let pos = 1;
                for (const r of this.racers) if (r.finished || r.s > D.pS) pos++;
                D.pos = pos;
            }

            // Mål för spelaren
            if (D.state === 'race' && Math.hypot(P.x - c.cx, P.y - c.cy) < 20) {
                D.finished++;
                D.playerPos = D.finished;
                D.pos = D.playerPos;
                D.state = 'done';
                const price = this.racePrice(D.playerPos);
                this.racePriceState = { c, price };
                this.raceArch.visible = false;
                this.route = null; this.routeTarget = null; this.setRouteMesh(null);
                const secs = Math.round(this.time - D.raceStart);
                if (D.playerPos <= 3) MT.Audio.win(); else MT.Audio.chime();
                const ord = ['1:a', '2:a', '3:e', '4:e', '5:e', '6:e', '7:e', '8:e'][D.playerPos - 1];
                MT.UI.toast('Du kom ' + ord + ' på ' + secs + ' s! Laddpris ' + price.toLocaleString('sv-SE', { minimumFractionDigits: 2 }) + ' kr/kWh.', 'money', 5);
                if (D.playerPos >= 7) setTimeout(() => MT.UI.toast('Alla stolpar upptagna – men Krutgumman har lång sladd. Stanna här så laddar du ändå.', '', 4.5), 1200);
                else setTimeout(() => MT.UI.toast('Stanna på laddplatsen så börjar laddningen.', '', 3), 1200);
                S.raceBest = Math.min(S.raceBest || 9, D.playerPos);
            }

            // Racet är slut när spelaren kört därifrån
            if (D.state === 'done' && Math.hypot(P.x - c.cx, P.y - c.cy) > 160) this.endChargeRace();
        },

        endChargeRace() {
            const S = this.S;
            for (const r of this.racers) r.mesh.visible = false;
            this.raceArch.visible = false;
            this.racePriceState = null;
            if (S.race && S.race.state !== 'done') { this.route = null; this.routeTarget = null; this.setRouteMesh(null); }
            S.race = null;
            MT.UI.countdown('');
            MT.UI.fade('', false);
            if (!S.trip) S.offerT = Math.max(S.offerT, 4);
        }
    });
})();
