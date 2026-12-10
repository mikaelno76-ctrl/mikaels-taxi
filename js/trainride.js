// ============================================================================
// TRAINRIDE.JS – Provköra Mälartåget
// Vid Hälleforsnäs station händer det (sällan) att tåget står och föraren kommer
// springande: "Vill du provköra mitt tåg?" Då hoppar man upp i förarhytten och
// får köra upp till 200 km/h genom skog och förbi sjöar. Banan finns inte i
// verkligheten som karta, så den hittas på medan man åker (samma bana varje gång
// för samma håll). En knapp tar tillbaka till taxin, som stått kvar vid stationen.
//   ?tagforare=1 i adressen: föraren kommer alltid (för test).
// ============================================================================
(function () {
    const G = MT.Game, U = MT.util;
    if (!G || !MT.CITIES) return;

    const VMAX = 200 / 3.6;
    const R = {
        active: false, s: 0, v: 0, t: 0, dir: 1, seed: 1, bumpT: 0, lastJoint: 0,
        chunks: new Map(), shown: false, offered: -1
    };
    MT.TrainRide = R;

    // ---------- DOM ----------
    const css = document.createElement('style');
    css.textContent = `
    #ride-offer{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;width:min(92vw,420px);background:rgba(18,22,30,.94);color:#f2f4f7;border:1px solid #3a4452;border-radius:16px;padding:16px 18px;font:500 15px/1.45 system-ui,sans-serif;box-shadow:0 10px 40px #0008;display:none}
    #ride-offer b{display:block;font-size:17px;margin-bottom:6px}
    #ride-offer .row{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
    #ride-offer button,#ride-ui button{font:600 14px system-ui,sans-serif;border:0;border-radius:10px;padding:10px 14px;background:#2f6fed;color:#fff;flex:1}
    #ride-offer button.no{background:#3a4452}
    #ride-ui{position:fixed;inset:0;z-index:55;display:none;pointer-events:none;color:#f2f4f7;font-family:system-ui,sans-serif}
    #ride-ui .top{position:absolute;left:12px;right:12px;top:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
    #ride-ui .box{background:rgba(10,14,20,.62);border-radius:12px;padding:8px 12px}
    #ride-ui .spd{font:700 34px/1 system-ui,sans-serif}
    #ride-ui .spd small{font-size:13px;font-weight:500;margin-left:4px;opacity:.8}
    #ride-ui button{pointer-events:auto;background:#c8202a}
    #ride-ui .hint{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:13px;opacity:.85}
    body.rideon #hud,body.rideon #dash,body.rideon #right,body.rideon #trip,body.rideon #offer,body.rideon #area,body.rideon #stats,body.rideon #tools,body.rideon #minimap,body.rideon #ad-chip,body.rideon #toasts{display:none!important}
    `;
    document.head.appendChild(css);
    const offerEl = document.createElement('div'); offerEl.id = 'ride-offer';
    const ui = document.createElement('div'); ui.id = 'ride-ui';
    ui.innerHTML = '<div class="top"><div class="box"><div class="spd"><span id="ride-spd">0</span><small>km/h</small></div><div id="ride-sub" style="font-size:13px;opacity:.85;margin-top:2px"></div></div><button id="ride-back">Tillbaka till taxin</button></div><div class="hint">Gas = framåt · Broms = bakåt · Boost = hårdare gas</div>';
    document.body.append(offerEl, ui);
    const $ = (id) => document.getElementById(id);
    $('ride-back').addEventListener('click', () => R.end());
    addEventListener('keydown', (e) => { if (R.active && e.code === 'Escape') { R.end(); e.stopImmediatePropagation(); } }, true);

    // ---------- Banans form: en lång mjuk kurva, byggs ut efter behov ----------
    let TX = [0], TZ = [0], TH = [0];                     // prov var 2:a meter
    const theta = (s, seed) => 0.55 * Math.sin(s / 950 + seed) + 0.33 * Math.sin(s / 430 + seed * 2.1) + 0.14 * Math.sin(s / 210 + seed * 3.7);
    function ensure(i) {
        while (TX.length <= i) {
            const n = TX.length, th = theta(n * 2, R.seed);
            TH.push(th); TX.push(TX[n - 1] + Math.cos(th) * 2); TZ.push(TZ[n - 1] + Math.sin(th) * 2);
        }
    }
    function at(s) {
        const f = s / 2, i = Math.floor(f), t = f - i;
        ensure(i + 2);
        return { x: TX[i] + (TX[i + 1] - TX[i]) * t, z: TZ[i] + (TZ[i + 1] - TZ[i]) * t, th: TH[i] + (TH[i + 1] - TH[i]) * t };
    }

    // ---------- Scen ----------
    let scene, cam, ground, cabGroup, dispCanvas, dispTex, sun, amb, head;
    let proto = null;
    const mats = {};
    const box = new THREE.BoxGeometry(1, 1, 1);

    function buildProtos() {
        const m4 = (x, y, z, rx, ry, rz, sx, sy, sz) => U.m4(x, y, z, rx, ry, rz, sx, sy, sz);
        const tree = (cols) => {
            const parts = [{ geo: new THREE.CylinderGeometry(0.18, 0.26, 1.6, 5), color: '#4a3a2a', matrix: m4(0, 0.8, 0, 0, 0, 0, 1, 1, 1) }];
            [[0.0, 1.8, 2.5, 3.4], [0.0, 3.6, 2.0, 3.0], [0.0, 5.3, 1.4, 2.6]].forEach(([x, y, r, h], k) => parts.push({ geo: new THREE.ConeGeometry(r, h, 6), color: cols[k % cols.length], matrix: m4(x, y + h / 2 - 0.4, 0, 0, 0, 0, 1, 1, 1) }));
            return U.mergeColored(parts);
        };
        const birch = U.mergeColored([
            { geo: new THREE.CylinderGeometry(0.12, 0.16, 3.2, 5), color: '#d8d4c8', matrix: m4(0, 1.6, 0, 0, 0, 0, 1, 1, 1) },
            { geo: new THREE.IcosahedronGeometry(1.7, 0), color: '#7c9a4a', matrix: m4(0, 4.0, 0, 0, 0, 0, 1, 1.25, 1) }
        ]);
        const birchBare = U.mergeColored([
            { geo: new THREE.CylinderGeometry(0.12, 0.16, 3.2, 5), color: '#d8d4c8', matrix: m4(0, 1.6, 0, 0, 0, 0, 1, 1, 1) },
            { geo: new THREE.IcosahedronGeometry(1.5, 0), color: '#8c8478', matrix: m4(0, 4.2, 0, 0, 0, 0, 0.8, 1.3, 0.8) }
        ]);
        const sh = new THREE.Shape([new THREE.Vector2(-3.4, 0), new THREE.Vector2(3.4, 0), new THREE.Vector2(0, 2.4)]);
        const roofG = new THREE.ExtrudeGeometry(sh, { depth: 8.6, bevelEnabled: false }); roofG.translate(0, 0, -4.3);
        const house = U.mergeColored([
            { geo: box, color: '#8e2b1f', matrix: m4(0, 1.5, 0, 0, 0, 0, 6.2, 3.0, 8.4) },
            { geo: roofG, color: '#2f3236', matrix: m4(0, 3.0, 0, 0, 0, 0, 1, 1, 1) },
            { geo: box, color: '#f1ede4', matrix: m4(3.11, 1.7, 0, 0, 0, 0, 0.05, 1.0, 1.2) },
            { geo: box, color: '#f1ede4', matrix: m4(3.11, 1.7, 2.6, 0, 0, 0, 0.05, 1.0, 1.2) },
            { geo: box, color: '#f1ede4', matrix: m4(3.11, 1.7, -2.6, 0, 0, 0, 0.05, 1.0, 1.2) }
        ]);
        const mast = U.mergeColored([
            { geo: box, color: '#6b7076', matrix: m4(0, 3.6, 0, 0, 0, 0, 0.28, 7.2, 0.28) },
            { geo: box, color: '#6b7076', matrix: m4(-1.6, 6.6, 0, 0, 0, 0, 3.4, 0.16, 0.16) }
        ]);
        proto = { tree: tree(['#2f4a35', '#355539', '#2b4330']), birch, birchBare, house, mast };
        mats.veg = new THREE.MeshLambertMaterial({ vertexColors: true });
        mats.ballast = new THREE.MeshLambertMaterial({ color: '#6d6962' });
        mats.rail = new THREE.MeshLambertMaterial({ color: '#8c8f93' });
        mats.sleeper = new THREE.MeshLambertMaterial({ color: '#5a4636' });
        mats.wire = new THREE.MeshBasicMaterial({ color: '#2a2c2e' });
        mats.lake = new THREE.MeshLambertMaterial({ color: '#3f6f8f' });
        mats.road = new THREE.MeshLambertMaterial({ color: '#55585c' });
    }

    function buildScene() {
        scene = new THREE.Scene();
        cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 2600);
        scene.add(cam);
        amb = new THREE.AmbientLight(0xffffff, 0.7); scene.add(amb);
        sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(-60, 90, 40); scene.add(sun);
        head = new THREE.SpotLight(0xfff2c8, 0, 220, 0.4, 0.5, 1.2);
        head.position.set(0, -0.3, 0); head.target.position.set(0, -0.5, -30); cam.add(head, head.target);
        ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: '#4d6b3a' }));
        ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
        // förarhytten
        cabGroup = new THREE.Group(); cam.add(cabGroup);
        const dark = new THREE.MeshBasicMaterial({ color: '#1b1f25' }), mid = new THREE.MeshBasicMaterial({ color: '#2d333b' }), trim = new THREE.MeshBasicMaterial({ color: '#c9cdd2' });
        const add = (g, m, x, y, z, rx = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.x = rx; cabGroup.add(q); return q; };
        add(new THREE.BoxGeometry(3.6, 0.5, 1.1), dark, 0, -1.02, -0.85);                 // förarbord
        add(new THREE.BoxGeometry(3.6, 0.08, 0.7), mid, 0, -0.74, -0.72, -0.45);           // lutande panel
        add(new THREE.BoxGeometry(0.1, 2.2, 0.1), dark, -1.75, 0.2, -1.3);                 // ramstolpar
        add(new THREE.BoxGeometry(0.1, 2.2, 0.1), dark, 1.75, 0.2, -1.3);
        add(new THREE.BoxGeometry(3.6, 0.14, 0.14), dark, 0, 1.15, -1.3);                  // övre ram
        dispCanvas = document.createElement('canvas'); dispCanvas.width = 256; dispCanvas.height = 128;
        dispTex = new THREE.CanvasTexture(dispCanvas);
        const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: dispTex }));
        disp.position.set(0, -0.68, -0.64); disp.rotation.x = -0.45; cabGroup.add(disp);
        for (const dx of [-0.8, 0.8]) add(new THREE.BoxGeometry(0.22, 0.04, 0.1), trim, dx, -0.72, -0.62, -0.45);
    }

    const rnd = (c, k) => { const r = U.rng((c * 73856093) ^ (k * 19349663) ^ (R.seed * 83492791)); return r; };

    function winter() { return (G.S && G.S.snowCover > 0.3) || G.winter; }

    function buildChunk(c) {
        const CH = 200, s0 = c * CH, r = rnd(c, 7), grp = new THREE.Group(), w = winter();
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
        // räls, ballast, syllar
        const segs = CH / 4;
        const bal = new THREE.InstancedMesh(box, mats.ballast, segs), rl = new THREE.InstancedMesh(box, mats.rail, segs * 2), sl = new THREE.InstancedMesh(box, mats.sleeper, CH / 0.65);
        let ri = 0, si = 0;
        for (let i = 0; i < segs; i++) {
            const a = at(s0 + i * 4 + 2); e.set(0, -a.th, 0); q.setFromEuler(e);
            sc.set(4.3, 0.3, 3.8); p.set(a.x, 0.13, a.z); m.compose(p, q, sc); bal.setMatrixAt(i, m);
            for (const o of [-0.72, 0.72]) {
                const nx = -Math.sin(a.th) * o, nz = Math.cos(a.th) * o;
                sc.set(4.3, 0.18, 0.12); p.set(a.x + nx, 0.36, a.z + nz); m.compose(p, q, sc); rl.setMatrixAt(ri++, m);
            }
        }
        for (let k = 0; k < CH / 0.65; k++) {
            const a = at(s0 + k * 0.65); e.set(0, -a.th + Math.PI / 2, 0); q.setFromEuler(e);
            sc.set(2.6, 0.14, 0.26); p.set(a.x, 0.3, a.z); m.compose(p, q, sc); sl.setMatrixAt(si++, m);
        }
        grp.add(bal, rl, sl);
        // kontaktledning och master var 50:e meter
        const masts = new THREE.InstancedMesh(proto.mast, mats.veg, CH / 50), wires = new THREE.InstancedMesh(box, mats.wire, (CH / 50) * 2);
        let wi = 0;
        for (let k = 0; k < CH / 50; k++) {
            const sa = s0 + k * 50, a = at(sa), b = at(sa + 50);
            e.set(0, -a.th, 0); q.setFromEuler(e); sc.set(1, 1, 1);
            const px = a.x - Math.sin(a.th) * 3.2, pz = a.z + Math.cos(a.th) * 3.2;
            e.set(0, -a.th + Math.PI, 0); q.setFromEuler(e); p.set(px, 0, pz); m.compose(p, q, sc); masts.setMatrixAt(k, m);
            const len = Math.hypot(b.x - a.x, b.z - a.z), ang = Math.atan2(b.z - a.z, b.x - a.x);
            e.set(0, -ang, 0); q.setFromEuler(e);
            for (const [h, th] of [[5.5, 0.04], [6.7, 0.05]]) {
                sc.set(len, th, th); p.set((a.x + b.x) / 2, h, (a.z + b.z) / 2); m.compose(p, q, sc); wires.setMatrixAt(wi++, m);
            }
        }
        grp.add(masts, wires);
        // sjö
        const lakes = [];
        if (r() < 0.38) {
            const side = r() < 0.5 ? -1 : 1, off = 55 + r() * 70, rad = 30 + r() * 70, sa = s0 + r() * CH, a = at(sa);
            const lx = a.x - Math.sin(a.th) * off * side, lz = a.z + Math.cos(a.th) * off * side;
            const lk = new THREE.Mesh(new THREE.CircleGeometry(rad, 28), w ? new THREE.MeshLambertMaterial({ color: '#d5e3ec' }) : mats.lake);
            lk.rotation.x = -Math.PI / 2; lk.position.set(lx, 0.03, lz); lk.scale.set(1, 1 + r() * 0.6, 1); lk.rotation.z = r() * 3; grp.add(lk);
            lakes.push({ x: lx, z: lz, r: rad * 1.3 });
        }
        // träd
        const N = 230, conif = [], bir = [];
        for (let k = 0; k < N; k++) {
            const side = r() < 0.5 ? -1 : 1, off = 5.5 + Math.pow(r(), 1.7) * 110, sa = s0 + r() * CH, a = at(sa);
            const tx = a.x - Math.sin(a.th) * off * side, tz = a.z + Math.cos(a.th) * off * side;
            if (lakes.some((l) => Math.hypot(tx - l.x, tz - l.z) < l.r)) continue;
            (r() < 0.78 ? conif : bir).push([tx, tz, 0.8 + r() * 0.9, r()]);
        }
        const fill = (list, geo) => {
            if (!list.length) return;
            const im = new THREE.InstancedMesh(geo, mats.veg, list.length), col = new THREE.Color();
            list.forEach(([x, z, s, v], i) => {
                e.set(0, v * 6.28, 0); q.setFromEuler(e); sc.set(s, s * (0.9 + v * 0.3), s); p.set(x, 0, z); m.compose(p, q, sc); im.setMatrixAt(i, m);
                const t = w ? 0.85 + v * 0.15 : 0.75 + v * 0.35; col.setRGB(w ? t : t * (0.9 + v * 0.1), w ? t : t, w ? t : t * 0.9); im.setColorAt(i, col);
            });
            im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; grp.add(im);
        };
        fill(conif, proto.tree); fill(bir, w ? proto.birchBare : proto.birch);
        // stugor
        if (r() < 0.3) {
            const n = 1 + Math.floor(r() * 2), im = new THREE.InstancedMesh(proto.house, mats.veg, n);
            for (let k = 0; k < n; k++) {
                const side = r() < 0.5 ? -1 : 1, off = 28 + r() * 40, a = at(s0 + r() * CH);
                e.set(0, -a.th + (side > 0 ? 0 : Math.PI), 0); q.setFromEuler(e);
                p.set(a.x - Math.sin(a.th) * off * side, 0, a.z + Math.cos(a.th) * off * side); sc.set(1, 1, 1); m.compose(p, q, sc); im.setMatrixAt(k, m);
            }
            grp.add(im);
        }
        scene.add(grp);
        return grp;
    }

    function updateChunks() {
        const c0 = Math.floor((R.s - 300) / 200), c1 = Math.floor((R.s + 1600) / 200);
        for (let c = Math.max(0, c0); c <= c1; c++) if (!R.chunks.has(c)) R.chunks.set(c, buildChunk(c));
        for (const [c, g] of R.chunks) if (c < c0) {
            scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); R.chunks.delete(c);
        }
    }

    // ---------- Ljud ----------
    let aud = null;
    function audioStart() {
        const A = MT.Audio; if (!A || !A.ctx || A.muted) return;
        const c = A.ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let last = 0;
        for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
        const src = c.createBufferSource(); src.buffer = b; src.loop = true;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
        const g = c.createGain(); g.gain.value = 0;
        src.connect(lp); lp.connect(g); g.connect(c.destination); src.start();
        aud = { c, src, lp, g };
    }
    function audioStop() { if (!aud) return; try { aud.src.stop(); aud.g.disconnect(); } catch (e) { /* redan stoppad */ } aud = null; }
    function clack() {
        if (!aud) return; const c = aud.c, n = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = Math.min(0.5, 0.1 + R.v / 120);
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
    }

    // ---------- Start och slut ----------
    R.begin = function (dir) {
        if (R.active) return;
        R.dir = dir; R.seed = dir > 0 ? 1.3 : 4.1; TX = [0]; TZ = [0]; TH = [0];
        if (!proto) buildProtos();
        if (scene) { scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
        buildScene(); R.chunks.clear();
        R.s = 0; R.v = 0; R.t = 0; R.lastJoint = 0;
        R.active = true;
        MT.Terrain.wasOn = MT.Terrain.on; MT.Terrain.on = false; MT.Shaders.uniforms.uTerrOn.value = 0;
        document.body.classList.add('rideon'); ui.style.display = 'block'; offerEl.style.display = 'none';
        $('ride-sub').textContent = 'Hälleforsnäs → ' + (dir > 0 ? 'Flen' : 'Eskilstuna');
        ground.material.color.set(winter() ? '#e9eef2' : '#4d6b3a');
        if (MT.Audio && MT.Audio.init) { try { MT.Audio.init(); } catch (e) { /* ljud är frivilligt */ } }
        audioStart();
        updateChunks();
        MT.UI && MT.UI.toast && MT.UI.toast('Du sitter i förarhytten. Tryck gas.', '', 3);
    };
    R.end = function () {
        if (!R.active) return;
        R.active = false; audioStop();
        scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); R.chunks.clear();
        MT.Terrain.on = !!MT.Terrain.wasOn; MT.Shaders.uniforms.uTerrOn.value = MT.Terrain.on ? 1 : 0;
        document.body.classList.remove('rideon'); ui.style.display = 'none';
        for (const k in G.input) G.input[k] = false;
        G.camPos = null;                                   // kameran snäpper tillbaka till taxin
    };

    function step(dt) {
        const inp = G.input;
        R.t += dt;
        const acc = inp.up ? (inp.boost ? 2.4 : 1.2) : 0;
        if (inp.down) R.v = Math.max(0, R.v - 1.8 * dt);
        R.v += acc * dt - (0.03 + R.v * R.v * 0.00004) * dt * (acc ? 0.4 : 1);
        R.v = U.clamp(R.v, 0, VMAX);
        R.s += R.v * dt;
        updateChunks();
        const a = at(R.s), v01 = R.v / VMAX;
        // lutning i kurvor och gungning
        const curv = (at(R.s + 20).th - at(R.s - 20).th) / 40;
        const lean = U.clamp(curv * R.v * R.v / 9.81 * 0.5, -0.05, 0.05);
        const sway = Math.sin(R.t * 2.1) * 0.006 * v01 + Math.sin(R.t * 5.3 + 1) * 0.004 * v01 + Math.sin(R.t * 11.7) * 0.0016 * v01;
        if (R.s - R.lastJoint > 25) { R.lastJoint += 25; R.bumpT = 0.18; if (R.v > 2) clack(); }
        R.bumpT = Math.max(0, R.bumpT - dt);
        const bump = Math.sin(R.bumpT / 0.18 * Math.PI) * 0.014 * v01;
        cam.position.set(a.x, 3.3 + bump * 8, a.z);
        cam.lookAt(a.x + Math.cos(a.th) * 20, 3.15 + bump * 6 - v01 * 0.02, a.z + Math.sin(a.th) * 20);
        cam.rotateZ(lean + sway);
        cam.fov = 66 + v01 * 8; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
        ground.position.x = a.x; ground.position.z = a.z;
        // dag och natt
        const h = G.S ? G.S.hour : 13;
        const day = U.smooth(5, 8, h) * (1 - U.smooth(17, 21, h)), w = winter();
        const sky = new THREE.Color(w ? '#c6d3df' : '#b4cde6').lerp(new THREE.Color('#0a1226'), 1 - day);
        const dusk = Math.max(0, 1 - Math.abs(h - 18.5) / 1.6) + Math.max(0, 1 - Math.abs(h - 6.5) / 1.2);
        sky.lerp(new THREE.Color('#f0a46a'), Math.min(0.5, dusk * 0.5));
        scene.background = sky; if (!scene.fog) scene.fog = new THREE.FogExp2(0, 0.0013); scene.fog.color.copy(sky); scene.fog.density = 0.0013 + (1 - day) * 0.0008;
        amb.intensity = 0.25 + day * 0.55; sun.intensity = day * 0.95; head.intensity = (1 - day) * 2.2;
        ground.material.color.set(w ? '#e9eef2' : '#4d6b3a').multiplyScalar(0.25 + day * 0.75);
        // instrument och ljud
        const kmh = Math.round(R.v * 3.6);
        $('ride-spd').textContent = kmh;
        $('ride-sub').textContent = 'Hälleforsnäs → ' + (R.dir > 0 ? 'Flen' : 'Eskilstuna') + ' · ' + (R.s / 1000).toFixed(1).replace('.', ',') + ' km';
        const g2 = dispCanvas.getContext('2d');
        g2.fillStyle = '#0b1218'; g2.fillRect(0, 0, 256, 128);
        g2.fillStyle = '#7dffb0'; g2.font = '700 54px monospace'; g2.textAlign = 'center'; g2.fillText(kmh, 128, 62);
        g2.font = '600 16px monospace'; g2.fillText('km/h', 128, 82); g2.fillStyle = '#6aa0ff'; g2.fillRect(14, 100, (228 * R.v) / VMAX, 10);
        g2.strokeStyle = '#3a4452'; g2.strokeRect(14, 100, 228, 10); dispTex.needsUpdate = true;
        if (aud) { aud.g.gain.value = Math.min(0.55, 0.04 + v01 * 0.5); aud.lp.frequency.value = 160 + v01 * 700; }
    }

    // ---------- Krok i spelloopen ----------
    const baseUpdate = G.update, baseRender = G.render;
    G.update = function (dt) {
        if (R.active) { step(dt); return; }
        baseUpdate.call(this, dt);
        offerCheck();
    };
    G.render = function () {
        if (R.active) { G.renderer.render(scene, cam); return; }
        baseRender.call(this);
    };

    // ---------- Förarens erbjudande ----------
    const FORCE = /[?&]tagforare=1/.test(location.search);
    function hideOffer() { offerEl.style.display = 'none'; R.shown = false; }
    function offerCheck() {
        if (MT.CITY.id !== 'halleforsnas') return;
        const T = MT.TrainState; if (!T) return;
        if (!T.atStation) { if (R.shown) hideOffer(); return; }
        if (R.shown || R.offered === T.count) return;
        const P = G.S.P;
        if (Math.hypot(P.x - T.x, P.y - T.y) > 75 || Math.abs(P.v) > 4 || G.modalOpen() || G.convo) return;
        R.offered = T.count;                                  // bara ett försök per tåg
        if (!FORCE && Math.random() > 0.25) return;
        R.shown = true;
        offerEl.innerHTML = '<b>Tågföraren springer fram till taxin</b>"Hörru du! Vill du provköra mitt Mälartåg lite grann? Jag lovar att det inte går åt fel håll. Nästan."<div class="row"><button id="ro-flen">Mot Flen</button><button id="ro-esk">Mot Eskilstuna</button><button class="no" id="ro-no">Nej tack</button></div>';
        offerEl.style.display = 'block';
        $('ro-flen').onclick = () => { hideOffer(); R.begin(1); };
        $('ro-esk').onclick = () => { hideOffer(); R.begin(-1); };
        $('ro-no').onclick = hideOffer;
    }
})();
