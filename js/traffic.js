// ============================================================================
// TRAFFIC.JS – Stadstrafik, SL-bussar, Finlandsfärjor och Waxholmsbåtar
// ============================================================================
(function () {
    const U = MT.util;

    // Färgnamn från bildstatistiken (tools/rorligt_stat.py) till spelets kulörer
    const STAT_HEX = { vit: ['#eeeeee', '#f2f2f2'], svart: ['#111317', '#1a1c20'], grå_silver: ['#9aa0a6', '#c9ccd0', '#8e9399'], blå: ['#1f3a5f', '#3d5a73'], röd: ['#7a1f24', '#9c2b2b'], grön: ['#3f5a46', '#5b6b5a'], brun_beige: ['#a8a39a', '#7a6a55'], gul: ['#d9b94a'], orange: ['#c9702a'], annat: ['#264653'] };
    const statPick = (rng, table, map) => {          // slumpa ur en andelstabell {namn: andel}
        let r = rng() * Object.values(table).reduce((a, b) => a + b, 0);
        for (const k in table) { r -= table[k]; if (r <= 0) return map ? map(k) : k; }
        return null;
    };
    const CAR_COLORS = ['#e8e8e8', '#c9ccd0', '#8e9399', '#2b2f35', '#111317', '#1f3a5f', '#7a1f24', '#3d5a73', '#f2f2f2', '#5b6b5a', '#a8a39a', '#264653'];

    MT.Traffic = {
        build(scene, graph, grid, count) {
            const rng = U.rng(31);
            const T = { cars: [], graph, grid, scene, rng, honkCb: null };
            for (let i = 0; i < count; i++) {
                const bs = MT.CITY && MT.CITY.busShare !== undefined ? MT.CITY.busShare : 0.12;   // andel bussar i trafiken
                const r0 = rng(), r = r0 < 1 - bs ? r0 / (1 - bs) * 0.88 : 0.9;
                const kind = r < 0.42 ? 'sedan' : r < 0.66 ? 'suv' : r < 0.78 ? 'taxi' : r < 0.88 ? 'van' : 'bus';
                const ST = MT.CITY && MT.CITY.stat;
                const stCol = ST && ST.fordon_färg && kind !== 'taxi' && kind !== 'bus' ? statPick(rng, ST.fordon_färg, (k) => (STAT_HEX[k] ? U.pick(rng, STAT_HEX[k]) : null)) : null;
                const color = stCol ? stCol : kind === 'taxi' ? U.pick(rng, ['#111317', '#e8e8e8', '#2b2f35']) : kind === 'van' ? U.pick(rng, ['#f2f2f2', '#e8e8e8', '#c9ccd0']) : U.pick(rng, CAR_COLORS);
                const mesh = MT.Vehicles.makeCar(kind, color);
                if (kind === 'bus' && MT.Ads) MT.Ads.decorateBus(mesh);
                scene.add(mesh);
                T.cars.push({ mesh, kind, L: mesh.userData.L, W: mesh.userData.W, edge: null, dir: 1, s: 0, v: 0, h: 0, x: 0, y: 0, rx: 0, ry: 0, stopT: 0, honkT: 3 + rng() * 5 });
            }
            const N = count * 2;
            const mkPts = (col, size) => {
                const g = new THREE.BufferGeometry();
                g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
                const m = new THREE.PointsMaterial({ size, color: col, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0 });
                const p = new THREE.Points(g, m);
                p.frustumCulled = false;
                scene.add(p);
                return p;
            };
            T.head = mkPts(0xfff4dc, 2.6);
            T.tail = mkPts(0xff2a1a, 1.6);
            Object.assign(T, MT.Traffic.api);
            return T;
        },

        api: {
            spawn(car, px, py, minD, maxD) {
                // bussar håller sig till breda gator (finns det inga tar de vilken gata som helst)
                if (!this.wide) this.wide = this.graph.edges.filter((e) => e.w >= 18);
                const E = car.kind === 'bus' && this.wide.length ? this.wide : this.graph.edges;
                for (let tries = 0; tries < 60; tries++) {
                    const e = E[Math.floor(this.rng() * E.length)];
                    const s = this.rng() * e.len;
                    const p = U.pointAlong(e.pts, s);
                    const d = Math.hypot(p.x - px, p.y - py);
                    if ((d < minD || d > maxD) && tries < 59) continue;
                    car.edge = e; car.dir = this.rng() < 0.5 ? 1 : -1; car.s = car.dir === 1 ? s : e.len - s;
                    car.v = 6 + this.rng() * 5;
                    this.place(car, true);
                    return;
                }
            },

            place(car, snap) {
                const p = this.graph.pointOn(car.edge, car.s, car.dir);
                const lane = Math.max(2.6, car.edge.w * 0.25);
                const x = p.x - p.dy * lane, y = p.y + p.dx * lane;
                const th = Math.atan2(p.dy, p.dx);
                if (snap) { car.rx = x; car.ry = y; car.h = th; }
                car.x = x; car.y = y; car.th = th;
            },

            update(dt, P, night, fogFar) {
                const byEdge = new Map();
                for (const c of this.cars) {
                    if (!c.edge) this.spawn(c, P.x, P.y, 80, 700);
                    const k = c.edge.id * 2 + (c.dir > 0 ? 1 : 0);
                    if (!byEdge.has(k)) byEdge.set(k, []);
                    byEdge.get(k).push(c);
                }
                const hp = this.head.geometry.attributes.position, tp = this.tail.geometry.attributes.position;
                let i = 0;
                const hits = [];
                for (const c of this.cars) {
                    const dP = Math.hypot(c.rx - P.x, c.ry - P.y);
                    if (dP > 950) { this.spawn(c, P.x, P.y, 320, 750); }
                    let target = c.edge.w >= 20 ? 14 : c.edge.w >= 16 ? 11.5 : 8.5;
                    if (c.kind === 'bus') target *= 0.82;
                    // bromsa för bilen framför
                    const same = byEdge.get(c.edge.id * 2 + (c.dir > 0 ? 1 : 0));
                    if (same) for (const o of same) {
                        if (o === c) continue;
                        const gap = o.s - c.s;
                        if (gap > 0 && gap < (c.L + o.L) / 2 + 5) target = Math.min(target, o.v * 0.8);
                    }
                    // bromsa för spelaren
                    const hx = Math.cos(c.h), hy = Math.sin(c.h);
                    const dx = P.x - c.rx, dy = P.y - c.ry;
                    const ahead = dx * hx + dy * hy, lat = Math.abs(-dx * hy + dy * hx);
                    let blockedByPlayer = false;
                    if (ahead > 0 && ahead < c.L / 2 + 13 && lat < 3.4 && !(P.z > 2)) { target = 0; blockedByPlayer = true; }
                    if (c.stopT > 0) { c.stopT -= dt; target = 0; }
                    const acc = target > c.v ? 2.2 : 9;
                    c.v += U.clamp(target - c.v, -acc * dt, acc * dt);
                    if (c.v < 0) c.v = 0;
                    if (blockedByPlayer && c.v < 0.5) {
                        c.honkT -= dt;
                        if (c.honkT <= 0) { c.honkT = 4 + this.rng() * 6; if (this.honkCb) this.honkCb(dP); }
                    }
                    // framåt längs grafen
                    c.s += c.v * dt;
                    let guard = 0;
                    while (c.s >= c.edge.len && guard++ < 4) {
                        const nodeId = c.dir === 1 ? c.edge.b : c.edge.a;
                        const node = this.graph.nodes[nodeId];
                        let opts = node.edges.filter((a) => a.e !== c.edge && (c.kind !== 'bus' || a.e.w >= 16));
                        if (!opts.length) opts = node.edges;
                        const a = opts[Math.floor(this.rng() * opts.length)];
                        c.s -= c.edge.len;
                        c.edge = a.e; c.dir = a.dir;
                    }
                    this.place(c, false);
                    const k = Math.min(1, dt * 7);
                    c.rx += (c.x - c.rx) * k; c.ry += (c.y - c.ry) * k;
                    c.h += U.angleDiff(c.h, c.th) * Math.min(1, dt * 6);
                    c.mesh.position.set(c.rx, MT.LAND_Y, c.ry);
                    c.mesh.rotation.y = -c.h;
                    c.mesh.visible = dP < fogFar + 100;
                    // kollision med spelaren (bilen som en linje)
                    if (dP < 12 && !(P.z > 1.6)) {   // en flygande Roadster krockar inte
                        const fx = Math.cos(c.h), fy = Math.sin(c.h);
                        const half = c.L / 2 - 0.6;
                        const q = U.segDist(P.x, P.y, c.rx - fx * half, c.ry - fy * half, c.rx + fx * half, c.ry + fy * half);
                        const pf = { x: P.x + Math.cos(P.h) * 1.8, y: P.y + Math.sin(P.h) * 1.8 }, pb = { x: P.x - Math.cos(P.h) * 1.8, y: P.y - Math.sin(P.h) * 1.8 };
                        const q2 = U.segDist(pf.x, pf.y, c.rx - fx * half, c.ry - fy * half, c.rx + fx * half, c.ry + fy * half);
                        const q3 = U.segDist(pb.x, pb.y, c.rx - fx * half, c.ry - fy * half, c.rx + fx * half, c.ry + fy * half);
                        const minR = c.W / 2 + 1.05;
                        const best = [{ q, p: P }, { q: q2, p: pf }, { q: q3, p: pb }].sort((a, b) => a.q.d - b.q.d)[0];
                        if (best.q.d < minR) {
                            let nx = best.p.x - best.q.x, ny = best.p.y - best.q.y;
                            const L = Math.hypot(nx, ny) || 1;
                            hits.push({ car: c, nx: nx / L, ny: ny / L, depth: minR - best.q.d });
                            c.stopT = 2.5; c.v = 0;
                        }
                    }
                    // ljus
                    const rxn = -Math.sin(c.h), ryn = Math.cos(c.h);
                    const fx = Math.cos(c.h), fy = Math.sin(c.h);
                    const hl = c.L / 2, hw = c.W * 0.36;
                    const yH = c.kind === 'bus' ? 1.0 : 0.72, yT = c.kind === 'bus' ? 1.2 : 0.85;
                    for (const s of [-1, 1]) {
                        hp.setXYZ(i, c.rx + fx * hl + rxn * hw * s, MT.LAND_Y + yH, c.ry + fy * hl + ryn * hw * s);
                        tp.setXYZ(i, c.rx - fx * hl + rxn * hw * s, MT.LAND_Y + yT, c.ry - fy * hl + ryn * hw * s);
                        i++;
                    }
                }
                hp.needsUpdate = true; tp.needsUpdate = true;
                this.head.material.opacity = 0.15 + night * 0.85;
                this.tail.material.opacity = 0.35 + night * 0.65;
                return hits;
            }
        },

        // ---------------- Färjor & båtar ----------------
        buildSea(scene, map) {
            const S = { ferries: [], boats: [], hornCb: null };
            map.ferryDocks.forEach((d, i) => {
                const f = MT.Vehicles.makeFerry(d.style, d.name);
                f.group.position.set(d.x, MT.WATER_Y, d.y);
                scene.add(f.group);
                S.ferries.push({ f, dock: d, state: 'docked', x: d.x, y: d.y, h: 0, v: 0, t: 0, moving: i === 1 });
            });
            map.boatLoops.forEach((loop, i) => {
                const g = MT.Vehicles.makeBoat();
                scene.add(g);
                const pts = loop.concat([loop[0]]).map((p) => ({ x: p[0], y: p[1] }));
                S.boats.push({ g, pts, L: U.polyLen(pts), s: i * 200, h: 0 });
            });
            Object.assign(S, MT.Traffic.seaApi);
            return S;
        },

        seaApi: {
            update(dt, hour, night, P) {
                for (const F of this.ferries) {
                    F.f.setNight(night);
                    if (!F.moving) continue;
                    const d = F.dock, route = MT.MAP.ferryRoute;
                    const dist = Math.hypot(F.x - P.x, F.y - P.y);
                    if (F.state === 'docked') {
                        const dep = Math.abs(hour - 16.5) < 0.02;
                        if (dep) { F.state = 'horn'; F.t = 0; if (this.hornCb) this.hornCb(dist, 2); }
                    } else if (F.state === 'horn') {
                        F.t += dt;
                        if (F.t > 6) { F.state = 'leaving'; F.t = 0; F.seg = 1; }
                    } else if (F.state === 'leaving') {
                        F.v = Math.min(7.5, F.v + dt * 0.25);
                        const tgt = route[F.seg];
                        const dx = tgt[0] - F.x, dy = tgt[1] - F.y, L = Math.hypot(dx, dy);
                        if (L < 20 && F.seg < route.length - 1) F.seg++;
                        const th = Math.atan2(dy, dx);
                        F.h += U.angleDiff(F.h, th) * Math.min(1, dt * 0.3);
                        F.x += Math.cos(F.h) * F.v * dt; F.y += Math.sin(F.h) * F.v * dt;
                        if (F.x > 4000) { F.state = 'away'; F.f.group.visible = false; }
                    } else if (F.state === 'away') {
                        if (Math.abs(hour - 10.0) < 0.02) { F.state = 'arriving'; F.x = 4300; F.y = 1748; F.h = Math.PI; F.v = 7.5; F.f.group.visible = true; }
                    } else if (F.state === 'arriving') {
                        F.x -= F.v * dt;
                        F.h = Math.PI;
                        if (F.x < 3080) { F.state = 'turning'; F.t = 0; if (this.hornCb) this.hornCb(dist, 1); }
                    } else if (F.state === 'turning') {
                        F.t += dt;
                        F.h = Math.PI + Math.min(1, F.t / 50) * Math.PI;
                        if (F.t > 52) { F.state = 'reversing'; F.h = 0; }
                    } else if (F.state === 'reversing') {
                        const dx = d.x - F.x, dy = d.y - F.y, L = Math.hypot(dx, dy);
                        const v = Math.min(3, L * 0.05 + 0.3);
                        F.x += (dx / (L || 1)) * v * dt; F.y += (dy / (L || 1)) * v * dt;
                        if (L < 1) { F.state = 'docked'; F.x = d.x; F.y = d.y; F.v = 0; }
                    }
                    F.f.group.position.set(F.x, MT.WATER_Y, F.y);
                    F.f.group.rotation.y = -F.h;
                }
                for (const B of this.boats) {
                    B.s = (B.s + dt * 6.5) % B.L;
                    const p = U.pointAlong(B.pts, B.s);
                    const th = Math.atan2(p.dy, p.dx);
                    B.h += U.angleDiff(B.h, th) * Math.min(1, dt * 1.2);
                    B.g.position.set(p.x, MT.WATER_Y + Math.sin(B.s * 0.3) * 0.08, p.y);
                    B.g.rotation.y = -B.h;
                    B.g.rotation.z = Math.sin(B.s * 0.21) * 0.02;
                }
            }
        }
    };
})();
