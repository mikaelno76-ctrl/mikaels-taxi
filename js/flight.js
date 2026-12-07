// ============================================================================
// FLIGHT.JS – Höjdled och raketpaketet
// - Höjdkarta: hur högt varje hus, tak och landmärke är (sadeltak lutar)
// - Bilen har en höjd (P.z): den kan stå på platta tak, glida av sadeltak
//   och plaska i vattnet (bärgning kostar)
// - Kallgasdysor: håll J (eller RAKET) för att lyfta, Mellanslag ger kallgasboost
// - Vita gasmoln från dysorna, väsande ljud och mätare för tanken
// ============================================================================
(function () {
    const U = MT.util, CFG = MT.CFG, G = MT.Game, T = MT.T, R = CFG.rocket, $ = (id) => document.getElementById(id);
    let H = null;

    // ---------- Höjdkarta ----------
    function buildHeights(grid, map) {
        const { cs, GW, GH, type } = grid, N = GW * GH;
        const bIdx = new Int32Array(N).fill(-1);
        const top = new Float32Array(N);
        const lm = MT.Landmarks.boxes(map);
        const list = grid.buildings.concat(lm);
        const roofMax = (b) => (b.y0 || 0) + b.h + (b.pitched || 0);
        list.forEach((b, n) => {
            const i0 = Math.max(0, Math.ceil(b.x / cs - 0.5)), i1 = Math.min(GW - 1, Math.floor((b.x + b.w) / cs - 0.5));
            const j0 = Math.max(0, Math.ceil(b.y / cs - 0.5)), j1 = Math.min(GH - 1, Math.floor((b.y + b.d) / cs - 0.5));
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
                const k = j * GW + i;
                if (type[k] === T.ROAD || type[k] === T.WATER) continue;
                if (bIdx[k] < 0 || roofMax(list[bIdx[k]]) < roofMax(b)) bIdx[k] = n;
            }
        });
        // Riktiga hus (fotavtryck): rutorna vet redan vilket hus de tillhör
        if (grid.foot && grid.footIdx) {
            const base = list.length;
            for (const f of grid.foot) list.push({ x: f.x, y: f.y, w: f.w, d: f.d, h: f.h, pitched: 0 });
            for (let k = 0; k < N; k++) { const n = grid.footIdx[k]; if (n >= 0 && bIdx[k] < 0) bIdx[k] = base + n; }
        }
        // Landmärken: delar utan lådor (torn, spiror, gårdar) får en egen höjd.
        // Har landmärket lådor är resten en låg gård (staket), annars en hög pelare.
        for (const L of map.landmarks) {
            const x0 = L.x - L.w / 2, y0 = L.y - L.d / 2, x1 = x0 + L.w, y1 = y0 + L.d;
            let hasBox = false;
            for (const b of lm) if (b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.d > y0) { hasBox = true; break; }
            const t = L.top || (hasBox ? 1.2 : 18);
            const i0 = Math.max(0, Math.floor(x0 / cs)), i1 = Math.min(GW - 1, Math.floor((x1 - 0.01) / cs));
            const j0 = Math.max(0, Math.floor(y0 / cs)), j1 = Math.min(GH - 1, Math.floor((y1 - 0.01) / cs));
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * GW + i; if (type[k] === T.LANDMARK && bIdx[k] < 0) top[k] = Math.max(top[k], t); }
        }
        return { grid, bIdx, top, list };
    }

    // Takets yta i en punkt (sadeltak: nocken längs husets långsida)
    function surf(b, x, y) {
        let h = (b.y0 || 0) + b.h;
        if (b.pitched > 0) {
            const wide = b.w > b.d;
            const across = wide ? Math.abs(y - (b.y + b.d / 2)) : Math.abs(x - (b.x + b.w / 2));
            const half = (wide ? b.d : b.w) / 2 + 0.3;
            h += b.pitched * Math.max(0, 1 - across / half);
        }
        return h;
    }
    // Hur högt något stoppar bilen (vägg, träd, vatten, kant av kartan)
    function topAt(x, y) {
        const gr = H.grid, k = gr.idx(x, y);
        if (k < 0) return 999;
        if (H.bIdx[k] >= 0) return surf(H.list[H.bIdx[k]], x, y);
        const t = gr.type[k];
        if (t === T.WATER) return 1.0;
        if (t === T.TREE) return 7;
        if (t === T.LANDMARK) return H.top[k] || 1.2;
        if (t === T.BUILDING) return 12;
        return 0;
    }
    // Vad bilen kan stå på
    function supportAt(x, y) {
        const gr = H.grid, k = gr.idx(x, y);
        if (k < 0) return 0;
        if (H.bIdx[k] >= 0) return surf(H.list[H.bIdx[k]], x, y);
        if (gr.type[k] === T.WATER) return -1.6;
        return 0;
    }
    // Bilen vilar där mitten av den är: hänger mitten över en takkant tippar den ner
    function groundAt(x, y) { return supportAt(x, y); }
    function roofUnder(x, y) {
        const k = H.grid.idx(x, y);
        return k >= 0 && H.bIdx[k] >= 0 ? H.list[H.bIdx[k]] : null;
    }
    MT.Flight = { topAt: (x, y) => (H ? topAt(x, y) : 0), groundAt: (x, y, h) => (H ? groundAt(x, y, h) : 0) };

    // ---------- Kollision i höjdled ----------
    const PTS = [[2.35, 0.92], [2.35, -0.92], [-2.35, 0.92], [-2.35, -0.92], [0, 1.0], [0, -1.0], [2.55, 0], [-2.55, 0], [1.2, 1.0], [-1.2, -1.0], [1.2, -1.0], [-1.2, 1.0]];
    const baseBlocked = G.carBlocked;
    G.carBlocked = function (x, y, h) {
        if (!H) return baseBlocked.call(this, x, y, h);
        const z = (this.S && this.S.P.z) || 0;
        const c = Math.cos(h), s = Math.sin(h);
        // taket man står på stoppar inte bilen (sadeltak lutar upp mot nocken)
        const P = this.S.P, kc = H.grid.idx(P.x, P.y), k0 = H.grid.idx(x, y);
        const own = z > 0.5 && kc >= 0 ? H.bIdx[kc] : -2, own2 = z > 0.5 && k0 >= 0 ? H.bIdx[k0] : -2;
        for (const [lx, ly] of PTS) {
            const px = x + c * lx - s * ly, py = y + s * lx + c * ly;
            if (own >= 0 || own2 >= 0) { const k = H.grid.idx(px, py); if (k >= 0 && H.bIdx[k] >= 0 && (H.bIdx[k] === own || H.bIdx[k] === own2)) continue; }
            if (topAt(px, py) > z + 0.6) return true;
        }
        return false;
    };
    function unstick(g, P) {
        if (!g.carBlocked(P.x, P.y, P.h)) return true;
        for (let r = 1.5; r <= 48; r += 1.5) for (let a = 0; a < 16; a++) {
            const tx = P.x + Math.cos(a * 0.3927) * r, ty = P.y + Math.sin(a * 0.3927) * r;
            if (!g.carBlocked(tx, ty, P.h)) { P.x = tx; P.y = ty; return true; }
        }
        return false;
    }

    // ---------- Gasmoln ----------
    const NP = 260;
    function buildPuffs(scene) {
        const pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
        for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -999;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.6, map: U.glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        pts.frustumCulled = false;
        scene.add(pts);
        return { pts, pos, col, vel: new Float32Array(NP * 3), life: new Float32Array(NP), max: new Float32Array(NP), next: 0 };
    }
    const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
    function emit(F, p, v, life) {
        const i = F.next; F.next = (F.next + 1) % NP;
        F.pos[i * 3] = p.x; F.pos[i * 3 + 1] = p.y; F.pos[i * 3 + 2] = p.z;
        F.vel[i * 3] = v.x; F.vel[i * 3 + 1] = v.y; F.vel[i * 3 + 2] = v.z;
        F.life[i] = F.max[i] = life;
    }
    function puffUpdate(g, dt) {
        const F = g.puffs;
        if (!F) return;
        const car = g.car, P = g.S.P;
        const n = g.thrusting ? 7 : 0, nr = g.puffRear ? 3 : 0;
        if ((n || nr) && car.nozzles) {
            car.group.updateMatrixWorld();
            for (let k = 0; k < n; k++) {
                const nz = car.nozzles.down[k % 4];
                tmp.copy(nz); car.group.localToWorld(tmp);
                dir.set((Math.random() - 0.5) * 4, -16 - Math.random() * 6, (Math.random() - 0.5) * 4);
                emit(F, tmp, dir, 0.5 + Math.random() * 0.4);
            }
            for (let k = 0; k < nr; k++) {
                const nz = car.nozzles.rear[k % 2];
                tmp.copy(nz); car.group.localToWorld(tmp);
                dir.set(-Math.cos(P.h) * 18 + P.vx * 0.3, 0.5 + Math.random(), -Math.sin(P.h) * 18 + P.vy * 0.3);
                dir.x += (Math.random() - 0.5) * 3; dir.z += (Math.random() - 0.5) * 3;
                emit(F, tmp, dir, 0.45 + Math.random() * 0.3);
            }
        }
        const floor = MT.LAND_Y + Math.max(0, g.groundZ || 0) + 0.15;
        const drag = Math.exp(-dt * 3.2);
        for (let i = 0; i < NP; i++) {
            if (F.life[i] <= 0) { if (F.pos[i * 3 + 1] > -900) { F.pos[i * 3 + 1] = -999; F.col[i * 3] = F.col[i * 3 + 1] = F.col[i * 3 + 2] = 0; } continue; }
            F.life[i] -= dt;
            const a = i * 3;
            F.vel[a] *= drag; F.vel[a + 1] = F.vel[a + 1] * drag + 1.5 * dt; F.vel[a + 2] *= drag;
            F.pos[a] += F.vel[a] * dt; F.pos[a + 1] += F.vel[a + 1] * dt; F.pos[a + 2] += F.vel[a + 2] * dt;
            // gasen slår i marken och sprids åt sidorna
            if (F.pos[a + 1] < floor) {
                F.pos[a + 1] = floor;
                const sp = Math.abs(F.vel[a + 1]) * 0.8, ang = Math.random() * 6.283;
                F.vel[a] += Math.cos(ang) * sp; F.vel[a + 2] += Math.sin(ang) * sp; F.vel[a + 1] = 0.5;
            }
            const k = Math.max(0, F.life[i] / F.max[i]);
            const night = g.world ? g.world.env.night : 0;
            const b = (0.32 + 0.25 * (1 - night)) * k;
            F.col[a] = b * 0.92; F.col[a + 1] = b * 0.96; F.col[a + 2] = b;
        }
        F.pts.geometry.attributes.position.needsUpdate = true;
        F.pts.geometry.attributes.color.needsUpdate = true;
    }

    // ---------- Ljud: väsande kallgas och plask ----------
    MT.Audio.thrust = function (level) {
        if (!this.ready || !this.ctx) return;
        if (!this.thr) {
            const g = this.gain(0, this.sfxBus);
            const f = this.filt('bandpass', 1500, 0.7, g);
            this.loop(this.white).connect(f);
            const g2 = this.gain(0, this.sfxBus);
            const f2 = this.filt('lowpass', 220, 0.8, g2);
            this.loop(this.brown).connect(f2);
            this.thr = { g, f, g2 };
        }
        const t = this.ctx.currentTime;
        this.thr.g.gain.setTargetAtTime(level * 0.16, t, 0.04);
        this.thr.g2.gain.setTargetAtTime(level * 0.35, t, 0.06);
        this.thr.f.frequency.setTargetAtTime(1200 + level * 900, t, 0.1);
    };
    MT.Audio.splash = function () {
        if (!this.ok || !this.ok()) return;
        const t = this.ctx.currentTime;
        this.noise(t, 1.2, 0.3, 'lowpass', 1400, 0.7, null, 200);
        for (let i = 0; i < 8; i++) this.noise(t + 0.1 + Math.random() * 0.8, 0.06, 0.05, 'bandpass', 2000 + Math.random() * 3000, 5);
    };

    // ---------- Fysik ----------
    const LAND_LINES = [
        'Taklandning! Grannen tappade kaffekoppen.',
        'Parkerat på taket. Här uppe finns inga P-vakter.',
        'Snyggt! Det här hamnar i lokala Facebookgruppen inom en timme.',
        'Roadstern står på taket. Det här förklarar man inte för försäkringsbolaget.',
        'Mjuklandning. Takpappen klarade sig – nästan.'
    ];
    const SLIDE_LINES = ['Sadeltak! Roadstern glider ner som en pulka.', 'Villatak är inga landningsbanor – hon glider av.', 'Brant tak. Takpannorna skramlar, bilen åker kana.'];
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const basePhysics = G.physics;
    G.physics = function (dt, st) {
        const S = this.S, P = S.P, I = this.input;
        if (P.z == null) { P.z = 0; P.vz = 0; }
        if (!H) return basePhysics.call(this, dt, st);
        if (this.splashing) { P.vx = P.vy = P.v = 0; P.vz = 0; return; }
        const lvl = this.rocketLevel();
        if (S.gas == null) S.gas = 1;
        const locked = P.lock > 0 || (S.duel && S.duel.state === 'countdown') || (S.race && S.race.state === 'countdown');
        const thrust = lvl > 0 && I.rocket && S.gas > 0.02 && !locked;
        if (lvl > 0 && I.rocket && S.gas <= 0.02 && (!this.gasNagT || this.time - this.gasNagT > 4)) { this.gasNagT = this.time; MT.UI.toast('Kallgastanken är tom. Den fylls på när du står på marken eller ett tak.', 'warn', 3); }
        this.thrusting = thrust;
        this.puffRear = false;
        const g0 = groundAt(P.x, P.y, P.h);
        const grounded = P.z <= g0 + 0.06 && P.vz <= 0.05;

        if (grounded && !thrust) {
            // ---- på marken eller på ett tak: vanlig körfysik ----
            P.z = g0; P.vz = 0;
            if (this.air) this.air = false;
            basePhysics.call(this, dt, st);
            const g1 = groundAt(P.x, P.y, P.h);
            if (g1 < P.z - 0.35) { this.air = true; this.airFrom = P.z; }   // körde över takkanten
            else P.z = g1;
            // sadeltak: bilen glider nedför som på is (däcken greppar inte på takpannor)
            const b = P.z > 1 ? roofUnder(P.x, P.y) : null;
            const sl = this.slideV || (this.slideV = { x: 0, y: 0 });
            if (b && b.pitched > 0) {
                const wide = b.w > b.d, half = (wide ? b.d : b.w) / 2 + 0.3;
                const off = wide ? P.y - (b.y + b.d / 2) : P.x - (b.x + b.w / 2);
                const sgn = Math.abs(off) < 0.15 ? (Math.sin(P.h * 7) >= 0 ? 1 : -1) : Math.sign(off);
                const a = 11 * (b.pitched / half);
                if (wide) sl.y += sgn * a * dt; else sl.x += sgn * a * dt;
                const nx = P.x + sl.x * dt, ny = P.y + sl.y * dt;
                if (!this.carBlocked(nx, ny, P.h)) { P.x = nx; P.y = ny; } else { sl.x = sl.y = 0; }
                const g2 = groundAt(P.x, P.y, P.h);
                if (g2 < P.z - 0.35) { this.air = true; this.airFrom = P.z; P.vx += sl.x; P.vy += sl.y; sl.x = sl.y = 0; }
                else P.z = g2;
                if (!this.slideB || this.slideB !== b) { this.slideB = b; MT.UI.toast(pick(SLIDE_LINES), 'quote', 3); }
            } else { sl.x = sl.y = 0; }
            if (lvl > 0) {
                if (this.boosting && S.gas > 0.05) { S.gas = Math.max(0, S.gas - R.boostDrain * dt); this.puffRear = true; }
                else S.gas = Math.min(1, S.gas + R.regen[lvl] * dt);
            }
            if (P.z < 0.5 && !this.carBlocked(P.x, P.y, P.h)) this.lastGround = { x: P.x, y: P.y, h: P.h };
            this.groundZ = P.z;
            return;
        }

        // ---- i luften ----
        if (!this.air) { this.air = true; this.airFrom = P.z; }
        if (thrust && grounded) { S.hops = (S.hops || 0) + 1; P.vz = Math.max(P.vz, 3.5); this.slideB = null; }
        this.boosting = false;
        if (thrust) {
            const fade = 1 - U.smooth(R.maxAlt - 7, R.maxAlt, P.z);
            P.vz += R.lift[lvl] * fade * dt;
            S.gas = Math.max(0, S.gas - dt / R.burn[lvl]);
        }
        P.vz = Math.max(-45, P.vz - R.gravity * dt);
        // mjukt tak: trycket räcker inte högre än maxAlt
        if (P.vz > 0) P.vz = Math.min(P.vz, Math.max(0, R.maxAlt - P.z) * 0.9 + 1);
        // styrning i luften: nosen vrids och farten följer med
        const steerIn = (I.right ? 1 : 0) - (I.left ? 1 : 0);
        P.steer += (steerIn - P.steer) * Math.min(1, dt * 7);
        const dh = P.steer * R.airSteer * dt;
        P.h += dh;
        const cr = Math.cos(dh * 0.85), sr = Math.sin(dh * 0.85);
        const rvx = P.vx * cr - P.vy * sr, rvy = P.vx * sr + P.vy * cr;
        P.vx = rvx; P.vy = rvy;
        const fx = Math.cos(P.h), fy = Math.sin(P.h);
        if (I.up && lvl > 0 && S.gas > 0.02) { P.vx += fx * R.airThrust * dt; P.vy += fy * R.airThrust * dt; S.gas = Math.max(0, S.gas - dt * 0.05); this.puffRear = true; }
        if (I.down) { const sp = Math.hypot(P.vx, P.vy); if (sp > 0.1) { const k = Math.max(0, sp - R.airBrake * dt) / sp; P.vx *= k; P.vy *= k; } }
        P.vx *= 1 - 0.05 * dt; P.vy *= 1 - 0.05 * dt;
        // sidled med kollision på den höjd bilen är
        const before = Math.hypot(P.vx, P.vy);
        const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
        if (!this.carBlocked(nx, ny, P.h)) { P.x = nx; P.y = ny; }
        else if (!this.carBlocked(nx, P.y, P.h)) { P.x = nx; P.vy *= -0.3; }
        else if (!this.carBlocked(P.x, ny, P.h)) { P.y = ny; P.vx *= -0.3; }
        else { P.vx *= -0.3; P.vy *= -0.3; }
        const after = Math.hypot(P.vx, P.vy);
        if (before - after > 3) this.impact(before - after, false);
        // höjdled
        P.z += P.vz * dt;
        const g = groundAt(P.x, P.y, P.h);
        this.groundZ = g;
        if (g < -0.5 && P.z < 0.45) { this.splash(); return; }
        if (P.z <= g) {
            const hard = -P.vz;
            P.z = g; P.vz = 0;
            this.land(g, hard);
        }
        if (this.carBlocked(P.x, P.y, P.h) && !unstick(this, P)) this.rescue();
        P.v = P.vx * fx + P.vy * fy;
        const moved = Math.hypot(P.vx, P.vy) * dt;
        S.odo += moved / 1000;
        P.battery = Math.max(0, P.battery - moved * CFG.battery.drainPerMeter * st.drainMul * 0.4);
    };

    G.land = function (g, hard) {
        const S = this.S;
        this.air = false;
        if (hard > R.hardLanding) {
            this.impact(Math.min(14, hard * 0.6), false);
            const T = S.trip;
            MT.UI.toast(T && T.phase === 'riding' ? 'Duns! Det där kände ' + T.passenger.name + ' i ryggen.' : 'Duns! Håll J på väg ner så landar du mjukare.', 'warn', 2.5);
        } else if (hard > 4) MT.Audio.bump(Math.min(0.5, hard / 20));
        if (g > 2.5) {
            const b = roofUnder(this.S.P.x, this.S.P.y);
            if (b && !(b.pitched > 0)) {
                S.roofs = (S.roofs || 0) + 1;
                if (!this.landT || this.time - this.landT > 6) { this.landT = this.time; MT.UI.toast(pick(LAND_LINES), 'quote', 3.5); }
            }
        }
    };

    G.splash = function () {
        const S = this.S, P = S.P;
        if (this.splashing) return;
        this.splashing = true;
        S.splashes = (S.splashes || 0) + 1;
        const fee = R.splashFee;
        S.money = Math.max(0, S.money - fee);
        MT.Audio.splash();
        MT.Audio.thrust(0);
        P.z = -1.3; P.vx = P.vy = P.vz = 0;
        const T = S.trip;
        if (T && (T.phase === 'riding' || T.phase === 'boarding')) {
            S.rating = Math.max(1, (S.rating * S.ratingN + 1) / (S.ratingN + 1));
            MT.UI.toast('”' + T.passenger.name + ' simmar resten av vägen. En stjärna.”', 'quote', 4);
            this.clearTrip();
            S.offerT = 8;
        }
        MT.UI.fade('PLASK!', true);
        setTimeout(() => {
            this.splashing = false;
            this.air = false;
            this.rescue();
            P.z = 0; P.vz = 0;
            MT.UI.fade('', false);
            MT.UI.toast('Bärgaren fiskade upp bilen för ' + U.kr(fee) + '. Elbilar och vatten är inga bästa kompisar.', 'warn', 5);
            this.save();
        }, 1500);
    };

    // ---------- Bilen i luften: lutning och skugga ----------
    const basePlace = G.placeCar;
    G.placeCar = function () {
        basePlace.call(this);
        const P = this.S.P, car = this.car;
        if (!car || !car.shadow) return;
        const z = P.z || 0;
        const g = this.groundZ != null && this.started ? this.groundZ : z;
        if (this.air) car.body.rotation.z = U.lerp(car.body.rotation.z, U.clamp(P.vz * 0.022, -0.28, 0.28), 0.15);
        else if (z > 1 && H) {
            // luta bilen efter taket den står på
            const b = roofUnder(P.x, P.y);
            if (b && b.pitched > 0) {
                const gx = (surf(b, P.x + 0.5, P.y) - surf(b, P.x - 0.5, P.y)), gy = (surf(b, P.x, P.y + 0.5) - surf(b, P.x, P.y - 0.5));
                const fx = Math.cos(P.h), fy = Math.sin(P.h);
                car.body.rotation.z = Math.atan(gx * fx + gy * fy);
                car.body.rotation.x = -Math.atan(-gx * fy + gy * fx);
            }
        }
        // på ett tak i en backe: huset står plant på sin mittpunkt, bilen följer huset
        if (MT.Terrain.on && z > 0.5 && H) {
            const b = roofUnder(P.x, P.y);
            if (b) car.group.position.y += MT.Terrain.D(b.x + b.w / 2, b.y + b.d / 2) - MT.Terrain.D(P.x, P.y);
        }
        const hgt = Math.max(0, z - Math.max(g, -1.6));
        car.shadow.position.y = -hgt + 0.04;
        const s = 1 + hgt * 0.025;
        car.shadow.scale.set(s, s, 1);
        car.shadow.material.opacity = U.clamp(1 - hgt / 28, 0.15, 1);
    };

    // ---------- Start, uppdatering och mätare ----------
    const baseMarkers = G.buildMarkers;
    G.buildMarkers = function () {
        baseMarkers.call(this);
        H = buildHeights(this.grid, MT.MAP);
        this.puffs = buildPuffs(this.scene);
    };

    const baseUpdate = G.update;
    G.update = function (dt) {
        baseUpdate.call(this, dt);
        puffUpdate(this, dt);
        MT.Audio.thrust(this.thrusting ? 1 : this.puffRear ? 0.45 : 0);
        // tankmätare och höjd
        const lvl = this.rocketLevel();
        this.gasT = (this.gasT || 0) - dt;
        if (lvl && this.gasT <= 0) {
            this.gasT = 0.08;
            const S = this.S, P = S.P;
            $('gas-fill').style.width = Math.round(S.gas * 100) + '%';
            const alt = Math.max(0, P.z);
            $('gas-alt').textContent = alt > 0.6 ? Math.round(alt) + ' m' : 'Kallgas';
            $('gas').classList.toggle('low', S.gas < 0.2);
            $('gas').classList.toggle('fly', this.thrusting);
        }
        if (!!lvl !== !!this.lastLvl) { this.lastLvl = lvl; this.carLabels(); }
    };

    // Trafiken krockar inte med en bil som flyger över den
    const baseRescue = G.rescue;
    G.rescue = function () { const P = this.S.P; P.z = 0; P.vz = 0; this.air = false; baseRescue.call(this); };
})();
