// ============================================================================
// WORLD.JS – Bygger 3D-staden: mark, kajer, vatten, gator, broar, hus,
// träd, gatlyktor, himmel, snö – och styr dag/natt-cykeln
// ============================================================================
(function () {
    const U = MT.util;
    const LAND_Y = (MT.LAND_Y = 2.0);
    const WATER_Y = (MT.WATER_Y = 0.35);
    const ROAD_Y = LAND_Y + 0.06;
    const CHUNK = 600;

    // ---------- Små geometrihjälpare ----------
    function geoFromArrays(pos, nor, extra) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k].data, extra[k].size));
        g.computeBoundingSphere();
        return g;
    }

    // Platta polygoner (parker, plattor) med normal uppåt
    function flatGeo(list, y) {
        const pos = [], nor = [], alb = [], kind = [];
        for (const it of list) {
            const contour = it.pts.map((p) => new THREE.Vector2(p[0], p[1]));
            const holes = (it.holes || []).map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
            const tris = THREE.ShapeUtils.triangulateShape(contour, holes);
            const all = contour.concat(...holes);
            for (const t of tris) {
                let a = all[t[0]], b = all[t[1]], c = all[t[2]];
                const cy = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
                if (cy < 0) { const tmp = b; b = c; c = tmp; }
                for (const v of [a, b, c]) {
                    pos.push(v.x, y, v.y); nor.push(0, 1, 0);
                    alb.push(it.alb.r, it.alb.g, it.alb.b); kind.push(it.kind);
                }
            }
        }
        return geoFromArrays(pos, nor, { aAlb: { data: alb, size: 3 }, aKind: { data: kind, size: 1 } });
    }

    // Land med kajväggar ner mot vattnet
    function landGeo(polys, holesFor, alb) {
        const pos = [], nor = [], al = [], kind = [];
        const push = (v, n) => { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); al.push(alb.r, alb.g, alb.b); kind.push(0); };
        polys.forEach((pts, pi) => {
            const holes = holesFor[pi] || [];
            const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
            const hv = holes.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
            const tris = THREE.ShapeUtils.triangulateShape(contour.slice(), hv.map((h) => h.slice()));
            const all = contour.concat(...hv);
            for (const t of tris) {
                let a = all[t[0]], b = all[t[1]], c = all[t[2]];
                const cy = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
                if (cy < 0) { const tmp = b; b = c; c = tmp; }
                for (const v of [a, b, c]) push([v.x, LAND_Y, v.y], [0, 1, 0]);
            }
            const isLand = (x, y) => U.pointInPoly(x, y, pts) && !holes.some((h) => U.pointInPoly(x, y, h));
            const rings = [pts, ...holes];
            for (const ring of rings) {
                for (let i = 0; i < ring.length; i++) {
                    const p = ring[i], q = ring[(i + 1) % ring.length];
                    const dx = q[0] - p[0], dz = q[1] - p[1];
                    const L = Math.hypot(dx, dz);
                    if (L < 0.01) continue;
                    let nx = dz / L, nz = -dx / L;
                    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
                    if (isLand(mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
                    const yT = LAND_Y, yB = LAND_Y - 6;
                    const A = [p[0], yT, p[1]], B = [q[0], yT, q[1]], C = [q[0], yB, q[1]], D = [p[0], yB, p[1]];
                    // välj vindning så att normalen pekar utåt
                    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
                    const cx = e1[1] * e2[2] - e1[2] * e2[1], cz = e1[0] * e2[1] - e1[1] * e2[0];
                    const n = [nx, 0, nz];
                    if (cx * nx + cz * nz >= 0) { push(A, n); push(B, n); push(C, n); push(A, n); push(C, n); push(D, n); }
                    else { push(A, n); push(C, n); push(B, n); push(A, n); push(D, n); push(C, n); }
                }
            }
        });
        return geoFromArrays(pos, nor, { aAlb: { data: al, size: 3 }, aKind: { data: kind, size: 1 } });
    }

    function extendPoly(pts, W, H) {
        const E = 2600;
        return pts.map(([x, y]) => [x <= 0 ? -E : x >= W ? W + E : x, y <= 0 ? -E : y >= H ? H + E : y]);
    }

    // Sadeltak (prisma), nock längs z
    function prismGeo() {
        const v = [
            [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [0, 1, 0.5]], [[-0.5, 0, -0.5], [0, 1, 0.5], [0, 1, -0.5]],
            [[0.5, 0, 0.5], [0.5, 0, -0.5], [0, 1, -0.5]], [[0.5, 0, 0.5], [0, 1, -0.5], [0, 1, 0.5]],
            [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0, 1, 0.5]], [[0.5, 0, -0.5], [-0.5, 0, -0.5], [0, 1, -0.5]]
        ];
        const pos = [];
        for (let [a, b, c] of v) {
            const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            const ctr = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 - 0.3, (a[2] + b[2] + c[2]) / 3];
            if (n[0] * ctr[0] + n[1] * ctr[1] + n[2] * ctr[2] < 0) { const t = b; b = c; c = t; }
            pos.push(...a, ...b, ...c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        return g;
    }

    // Gruppera instanser i rutor så att vi kan hoppa över det som inte syns
    function chunked(items, keyXY) {
        const map = new Map();
        for (const it of items) {
            const [x, y] = keyXY(it);
            const k = Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK);
            if (!map.has(k)) map.set(k, []);
            map.get(k).push(it);
        }
        return map;
    }
    function sphereOf(arr, fn) {
        let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
        for (const it of arr) { const [x, y] = fn(it); minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
        const c = new THREE.Vector3((minx + maxx) / 2, 30, (miny + maxy) / 2);
        return new THREE.Sphere(c, Math.hypot(maxx - minx, maxy - miny) / 2 + 140);
    }

    // ---------- Byggnader ----------
    function buildBuildings(scene, list, culls) {
        const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
        const prism = prismGeo();
        const mat = MT.Shaders.building();
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
        const c = new THREE.Color(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
        const groups = chunked(list, (b) => [b.x + b.w / 2, b.y + b.d / 2]);
        let seedN = 1;
        for (const [, arr] of groups) {
            const make = (geo, items, isRoof) => {
                const n = items.length;
                if (!n) return;
                const g = geo.clone();
                const aCol = new Float32Array(n * 3), aRoof = new Float32Array(n * 3), aInfo = new Float32Array(n * 4);
                const mesh = new THREE.InstancedMesh(g, mat, n);
                items.forEach((b, i) => {
                    const baseY = LAND_Y + (b.y0 || 0);
                    if (!isRoof) {
                        pv.set(b.x + b.w / 2, baseY, b.y + b.d / 2); sv.set(b.w, b.h, b.d);
                        m.compose(pv, q.identity(), sv);
                    } else {
                        pv.set(b.x + b.w / 2, baseY + b.h, b.y + b.d / 2);
                        if (b.w > b.d) { sv.set(b.d + 0.6, b.pitched, b.w + 0.6); m.compose(pv, qr, sv); }
                        else { sv.set(b.w + 0.6, b.pitched, b.d + 0.6); m.compose(pv, q.identity(), sv); }
                    }
                    mesh.setMatrixAt(i, m);
                    c.set(b.col); aCol[i * 3] = c.r; aCol[i * 3 + 1] = c.g; aCol[i * 3 + 2] = c.b;
                    c.set(b.roof || '#3e4248'); aRoof[i * 3] = c.r; aRoof[i * 3 + 1] = c.g; aRoof[i * 3 + 2] = c.b;
                    aInfo[i * 4] = ((seedN++ * 0.6180339) % 1);
                    aInfo[i * 4 + 1] = isRoof ? baseY + b.h : baseY;
                    aInfo[i * 4 + 2] = isRoof ? b.pitched : b.h;
                    aInfo[i * 4 + 3] = isRoof ? 3.5 : b.style || 0;
                });
                g.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
                g.setAttribute('aRoof', new THREE.InstancedBufferAttribute(aRoof, 3));
                g.setAttribute('aInfo', new THREE.InstancedBufferAttribute(aInfo, 4));
                mesh.frustumCulled = false;
                scene.add(mesh);
                const sp = sphereOf(items, (b) => [b.x + b.w / 2, b.y + b.d / 2]);
                sp.center.y = 40; sp.radius += 60;
                culls.push({ mesh, sphere: sp });
            };
            make(box, arr, false);
            make(prism, arr.filter((b) => b.pitched > 0), true);
        }
        return mat;
    }

    // ---------- Kala träd: grenar ritade på canvas ----------
    function bareTreeTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 512;
        const g = c.getContext('2d');
        g.lineCap = 'round';
        const rng = U.rng(5);
        const segs = [];
        const br = (x, y, len, ang, w, d) => {
            const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
            segs.push([x, y, x2, y2, w, d]);
            if (d <= 0) return;
            const n = d > 3 ? 2 : 3;
            for (let i = 0; i < n; i++) br(x2, y2, len * (0.66 + rng() * 0.14), ang + (rng() - 0.5) * 0.9 + (i - (n - 1) / 2) * 0.55, w * 0.66, d - 1);
        };
        br(128, 512, 165, -Math.PI / 2, 15, 6);
        for (const sg of segs) { g.strokeStyle = sg[5] > 3 ? '#3a2e28' : '#4a3d35'; g.lineWidth = Math.max(1.2, sg[4]); g.beginPath(); g.moveTo(sg[0], sg[1]); g.lineTo(sg[2], sg[3]); g.stroke(); }
        for (const sg of segs) if (sg[5] < 5 && sg[5] > 0) { g.strokeStyle = 'rgba(236,242,250,0.9)'; g.lineWidth = Math.max(1, sg[4] * 0.45); g.beginPath(); g.moveTo(sg[0], sg[1] - sg[4] * 0.4); g.lineTo(sg[2], sg[3] - sg[4] * 0.4); g.stroke(); }
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = 4;
        return t;
    }
    function crossedPlanes(w, h) {
        const pos = [], nor = [], uv = [];
        for (let k = 0; k < 3; k++) {
            const p = new THREE.PlaneGeometry(w, h).toNonIndexed();
            p.translate(0, h / 2, 0);
            p.rotateY((k * Math.PI) / 3);
            pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); uv.push(...p.attributes.uv.array);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return g;
    }

    // ---------- Träd ----------
    function buildTrees(scene, trees, culls, winter, season) {
        const trunk = new THREE.CylinderGeometry(0.22, 0.34, 4.2, 5); trunk.translate(0, 2.1, 0);
        const round = new THREE.IcosahedronGeometry(1, 0); round.scale(3.0, 3.3, 3.0); round.translate(0, 6.3, 0);
        const cone = new THREE.ConeGeometry(2.5, 8.8, 7); cone.translate(0, 7.6, 0);
        const matT = MT.Shaders.tree(true), matC = MT.Shaders.tree(false), matR = MT.Shaders.tree(false, winter);
        const bareGeo = winter ? crossedPlanes(9, 11.5) : null, matB = winter ? MT.Shaders.bare(bareTreeTexture()) : null;
        const decid = winter ? ['#6e5e55', '#5f5650', '#75645a', '#655a62']
            : season === 'autumn' ? ['#c27a2a', '#d9a02e', '#a8552a', '#7f8a35']
            : season === 'spring' ? ['#7fae4a', '#8cbf55', '#6e9e3f', '#9cc76a', '#7fae4a', '#e7a9c0']
            : ['#4f7a35', '#5e8a3a', '#3f6a2e', '#6e9440'];
        const conif = ['#24452c', '#2d5233', '#1f3d27'];
        const rng = U.rng(77);
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), ax = new THREE.Vector3(0, 1, 0);
        const groups = chunked(trees, (t) => [t.x, t.y]);
        for (const [, arr] of groups) {
            const add = (geo, mat, items, colorFn) => {
                if (!items.length) return;
                const mesh = new THREE.InstancedMesh(geo, mat, items.length);
                items.forEach((t, i) => {
                    q.setFromAxisAngle(ax, rng() * 6.28);
                    p.set(t.x, LAND_Y, t.y); s.set(t.s, t.s * (0.9 + rng() * 0.25), t.s);
                    m.compose(p, q, s);
                    mesh.setMatrixAt(i, m);
                    if (colorFn) { col.set(colorFn(t)); col.offsetHSL(0, 0, (rng() - 0.5) * 0.08); mesh.setColorAt(i, col); }
                });
                mesh.frustumCulled = false;
                scene.add(mesh);
                culls.push({ mesh, sphere: sphereOf(items, (t) => [t.x, t.y]), far: 0.85 });
            };
            if (winter) {
                add(trunk, matT, arr.filter((t) => t.kind === 1), () => '#4a3a2e');
                add(bareGeo, matB, arr.filter((t) => t.kind === 0), () => U.pick(rng, ['#ffffff', '#e8dcd0', '#d8d0cc']));
            } else {
                add(trunk, matT, arr, () => '#4a3a2e');
                add(round, matR, arr.filter((t) => t.kind === 0), () => U.pick(rng, decid));
            }
            add(cone, matC, arr.filter((t) => t.kind === 1), () => U.pick(rng, conif));
        }
    }

    // ---------- Gator ----------
    function buildRoads(map, graph) {
        const pos = [], uv = [], aj = [], nor = [], idx = [];
        let base = 0;
        map.roads.forEach((r, ri) => {
            let P = r.pts.map((p) => ({ x: p[0], y: p[1] }));
            // förläng gator som går ut över kartkanten (bara visuellt)
            const ext = (a, b) => {
                const onEdge = b.x <= 1 || b.y <= 1 || b.x >= map.W - 1 || b.y >= map.H - 1;
                if (!onEdge) return null;
                const L = Math.hypot(b.x - a.x, b.y - a.y);
                return { x: b.x + ((b.x - a.x) / L) * 1600, y: b.y + ((b.y - a.y) / L) * 1600 };
            };
            const eEnd = ext(P[P.length - 2], P[P.length - 1]);
            const eStart = ext(P[1], P[0]);
            const preLen = eStart ? 1600 : 0;
            if (eStart) P.unshift(eStart);
            if (eEnd) P.push(eEnd);
            const cum = [0];
            for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
            const J = (graph.lineJunctions[ri] || []).map((j) => ({ s: j.s + preLen, R: j.R })).sort((a, b) => a.s - b.s);
            let S = cum.slice();
            for (const j of J) S.push(j.s - j.R - 6, j.s - j.R, j.s, j.s + j.R, j.s + j.R + 6);
            for (let k = 1; k < J.length; k++) S.push((J[k - 1].s + J[k].s) / 2);
            const total = cum[cum.length - 1];
            if (MT.Terrain.on) for (let s = 6; s < total; s += 6) S.push(s);   // tätare punkter så att gatan följer backarna
            S = S.filter((s) => s >= 0 && s <= total).sort((a, b) => a - b);
            const S2 = [];
            for (const s of S) if (!S2.length || s - S2[S2.length - 1] > 0.3) S2.push(s);
            const pts = S2.map((s) => { const p = U.pointAlong(P, s); return { x: p.x, y: p.y, s }; });
            const hw = r.w / 2;
            const n = pts.length;
            for (let i = 0; i < n; i++) {
                const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)];
                let d1x = b.x - a.x, d1y = b.y - a.y, d2x = c.x - b.x, d2y = c.y - b.y;
                let l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
                if (l1 < 1e-6) { d1x = d2x; d1y = d2y; l1 = l2; }
                if (l2 < 1e-6) { d2x = d1x; d2y = d1y; l2 = l1; }
                d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
                const n1x = -d1y, n1y = d1x, n2x = -d2y, n2y = d2x;
                let mx = n1x + n2x, my = n1y + n2y;
                const ml = Math.hypot(mx, my) || 1;
                mx /= ml; my /= ml;
                const k = 1 / Math.max(0.35, mx * n1x + my * n1y);
                let jd = 999, R = 0;
                for (const j of J) { const d = Math.abs(b.s - j.s); if (d < jd) { jd = d; R = j.R; } }
                pos.push(b.x - mx * hw * k, ROAD_Y, b.y - my * hw * k, b.x + mx * hw * k, ROAD_Y, b.y + my * hw * k);
                nor.push(0, 1, 0, 0, 1, 0);
                uv.push(-hw, b.s, hw, b.s);
                aj.push(jd, R, hw, jd, R, hw);
            }
            for (let i = 0; i < n - 1; i++) {
                const A = base + i * 2, B = A + 1, C = A + 2, D = A + 3;
                idx.push(A, B, C, B, D, C);
            }
            base += n * 2;
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('aJ', new THREE.Float32BufferAttribute(aj, 3));
        g.setIndex(idx);
        g.computeBoundingSphere();
        const mat = MT.Shaders.road();
        mat.side = THREE.DoubleSide;
        return new THREE.Mesh(g, mat);
    }

    // ---------- Broar, gatlyktor, båtar ----------
    function buildBridges(map, grid) {
        const parts = [];
        const box = new THREE.BoxGeometry(1, 1, 1);
        for (const r of map.roads) {
            const P = r.pts.map((p) => ({ x: p[0], y: p[1] }));
            const L = U.polyLen(P);
            const runs = [];
            let cur = null;
            for (let s = 0; s <= L; s += 3) {
                const p = U.pointAlong(P, s);
                const w = grid.overWater(p.x, p.y) || grid.typeAt(p.x, p.y) === MT.T.WATER;
                if (w) { if (!cur) cur = { a: s, b: s }; else cur.b = s; }
                else if (cur) { runs.push(cur); cur = null; }
            }
            if (cur) runs.push(cur);
            for (const run of runs) {
                const a = Math.max(0, run.a - 8), b = Math.min(L, run.b + 8);
                const step = 6;
                for (let s = a; s < b; s += step) {
                    const s2 = Math.min(b, s + step);
                    const p1 = U.pointAlong(P, s), p2 = U.pointAlong(P, s2);
                    const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
                    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) + 0.4;
                    const ang = -Math.atan2(p2.y - p1.y, p2.x - p1.x);
                    parts.push({ geo: box, color: '#8b8d90', matrix: U.m4(mx, LAND_Y - 0.75, my, 0, ang, 0, len, 1.5, r.w + 1.4) });
                    for (const side of [-1, 1]) {
                        const ox = -Math.sin(-ang) * 0, oz = 0;
                        const nx = -(p2.y - p1.y) / len, ny = (p2.x - p1.x) / len;
                        const off = r.w / 2 + 0.45;
                        parts.push({ geo: box, color: '#2f4b3e', matrix: U.m4(mx + nx * off * side + ox, LAND_Y + 0.6, my + ny * off * side + oz, 0, ang, 0, len, 1.2, 0.3) });
                    }
                }
                const pillars = Math.floor((b - a) / 32);
                for (let k = 1; k <= pillars; k++) {
                    const s = a + ((b - a) * k) / (pillars + 1);
                    const p = U.pointAlong(P, s);
                    if (!(grid.overWater(p.x, p.y) || grid.typeAt(p.x, p.y) === MT.T.WATER)) continue;
                    const ang = -Math.atan2(p.dy, p.dx);
                    parts.push({ geo: box, color: '#77797c', matrix: U.m4(p.x, (LAND_Y + WATER_Y) / 2 - 1.5, p.y, 0, ang, 0, 3, LAND_Y - WATER_Y + 3, r.w * 0.75) });
                }
            }
        }
        if (!parts.length) return null;
        const g = U.mergeColored(parts);
        return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    }

    function buildStreetlights(scene, map, graph, culls, grid) {
        const lamps = [];
        // riktiga gatlyktor från kartan: armen pekar mot närmaste gata
        if (map.lamps) for (let k = 0; k + 1 < map.lamps.length; k += 2) {
            const x = map.lamps[k], y = map.lamps[k + 1];
            if (grid.typeAt(x, y) === MT.T.WATER) continue;
            const n = grid.nearestRoad(x, y);
            let ux = 0, uy = 1;
            if (n) { const L = Math.hypot(n.x - x, n.y - y); if (L > 0.3) { ux = (n.x - x) / L; uy = (n.y - y) / L; } }
            lamps.push({ x, y, ang: Math.atan2(-uy, ux), hx: x + ux * 1.6, hy: y + uy * 1.6 });
        }
        if (!map.lamps) map.roads.forEach((r, ri) => {
            const P = r.pts.map((p) => ({ x: p[0], y: p[1] }));
            const L = U.polyLen(P);
            const J = graph.lineJunctions[ri] || [];
            for (let s = 20; s < L; s += 40) {
                if (J.some((j) => Math.abs(j.s - s) < j.R + 4)) continue;
                const p = U.pointAlong(P, s);
                for (const side of [-1, 1]) {
                    const off = r.w / 2 + 1.1;
                    const x = p.x - p.dy * off * side, y = p.y + p.dx * off * side;
                    lamps.push({ x, y, ang: Math.atan2(p.dx * side, p.dy * side), hx: x + p.dy * 1.6 * side, hy: y - p.dx * 1.6 * side });
                }
            }
        });
        const pole = new THREE.CylinderGeometry(0.1, 0.14, 8, 5); pole.translate(0, 4, 0);
        const arm = new THREE.BoxGeometry(0.1, 0.1, 1.8); arm.translate(0, 7.9, -0.85);
        const head = new THREE.BoxGeometry(0.35, 0.18, 0.7); head.translate(0, 7.8, -1.6);
        const lampGeo = U.mergeColored([{ geo: pole, color: '#3a3d40' }, { geo: arm, color: '#3a3d40' }, { geo: head, color: '#d8d4c8' }]);
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), ax = new THREE.Vector3(0, 1, 0);
        const groups = chunked(lamps, (l) => [l.x, l.y]);
        const glowPos = [];
        for (const [, arr] of groups) {
            const mesh = new THREE.InstancedMesh(lampGeo, mat, arr.length);
            arr.forEach((l, i) => {
                q.setFromAxisAngle(ax, l.ang);
                p.set(l.x, LAND_Y, l.y);
                m.compose(p, q, s);
                mesh.setMatrixAt(i, m);
                glowPos.push(l.hx, LAND_Y + 7.55, l.hy);
            });
            mesh.frustumCulled = false;
            scene.add(mesh);
            culls.push({ mesh, sphere: sphereOf(arr, (l) => [l.x, l.y]), far: 0.7 });
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
        const glowMat = new THREE.PointsMaterial({ size: 7, map: U.glowTexture('rgba(255,240,210,1)', 'rgba(255,190,110,0.35)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0, opacity: 0 });
        const glow = new THREE.Points(g, glowMat);
        glow.frustumCulled = false;
        scene.add(glow);
        return { glowMat, count: lamps.length };
    }

    function buildMooredBoats(map) {
        const parts = [];
        const hull = new THREE.BoxGeometry(1, 1, 1);
        const rng = U.rng(9);
        const add = (x, y, ang, len, house) => {
            const w = len * 0.32;
            const col = U.pick(rng, ['#f2f2ee', '#e9e4d6', '#24364a', '#7a2c24', '#f4f4f4']);
            parts.push({ geo: hull, color: col, matrix: U.m4(x, WATER_Y + 0.7, y, 0, ang, 0, len, 1.6, w) });
            parts.push({ geo: hull, color: '#3a2a22', matrix: U.m4(x, WATER_Y + 1.55, y, 0, ang, 0, len * 1.02, 0.12, w * 1.04) });
            const cab = house ? 0.8 : 0.4;
            const cx = Math.cos(-ang) * (house ? 0 : -len * 0.12), cz = Math.sin(-ang) * (house ? 0 : -len * 0.12);
            parts.push({ geo: hull, color: house ? U.pick(rng, ['#c94f3a', '#3f6d8a', '#e2c26a', '#5b7d4a']) : '#f7f7f2', matrix: U.m4(x + cx, WATER_Y + 2.6, y + cz, 0, ang, 0, len * cab, 2.2, w * 0.82) });
        };
        // Rader av båtar längs kajerna (från stadsfilen)
        for (const row of map.mooredBoats || []) {
            const [ax, ay] = row.a, [bx, by] = row.b;
            const L = Math.hypot(bx - ax, by - ay), j = row.jit || [0, 0];
            for (let s = 0; s < L; s += row.step) {
                const t = L > 0 ? s / L : 0;
                add(ax + (bx - ax) * t + rng() * j[0], ay + (by - ay) * t + rng() * j[1], row.ang + (rng() - 0.5) * (row.angJit || 0), row.len[0] + rng() * (row.len[1] - row.len[0]), !!row.house);
            }
        }
        if (!parts.length) return null;
        return new THREE.Mesh(U.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
    }

    function buildPlazas(map) {
        const list = [];
        for (const c of map.chargers) {
            const pts = [];
            for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push([c.cx + Math.cos(a) * 20, c.cy + Math.sin(a) * 20]); }
            list.push({ pts, alb: new THREE.Color('#3b3d42'), kind: 0 });
        }
        const g = flatGeo(list, LAND_Y + 0.04);
        const mat = MT.Shaders.ground();
        mat.polygonOffset = true; mat.polygonOffsetFactor = -1.5; mat.polygonOffsetUnits = -1.5;
        return new THREE.Mesh(g, mat);
    }

    // Kulisser utanför kartan så att stan inte tar slut vid horisonten
    function outskirts(map, extLand, lakes, buildings, trees) {
        const rng = U.rng(4242);
        const O = map.outskirts || {};
        const isLand = (x, y) => extLand.some((p) => U.pointInPoly(x, y, p)) && !lakes.some((l) => U.pointInPoly(x, y, l.pts));
        let tries = 0;
        while (tries++ < 9000) {
            const x = -800 + rng() * (map.W + 1600), y = -800 + rng() * (map.H + 1600);
            const inside = x > -10 && y > -10 && x < map.W + 10 && y < map.H + 10;
            if (inside || !isLand(x, y)) continue;
            if (rng() < (O.buildings ?? 0.45)) {
                if (O.h) {
                    // landsbygd: små gårdar och villor
                    const w = O.size[0] + rng() * (O.size[1] - O.size[0]), d = O.size[0] + rng() * (O.size[1] - O.size[0]);
                    if (!isLand(x + w, y + d)) continue;
                    buildings.push({ x, y, w, d, h: O.h[0] + rng() * (O.h[1] - O.h[0]), col: U.pick(rng, O.cols), roof: U.pick(rng, O.roofs), style: 2, pitched: 2 + rng() * 1.6 });
                    continue;
                }
                const w = 14 + rng() * 22, d = 14 + rng() * 22;
                if (!isLand(x + w, y + d)) continue;
                buildings.push({ x, y, w, d, h: 9 + rng() * (rng() < 0.12 ? 50 : 18), col: U.pick(rng, ['#c9c3b8', '#d8c9ae', '#a3b1bd', '#b98c5a', '#e3dccd', '#8f4a36']), roof: '#3e4248', style: rng() < 0.3 ? 1 : 0, pitched: 0 });
            } else {
                for (let k = 0; k < (O.trees || 4); k++) trees.push({ x: x + rng() * 20, y: y + rng() * 20, s: 0.9 + rng() * 0.6, kind: rng() < 0.6 ? 1 : 0 });
            }
        }
    }

    // ---------- Mark och vatten för städer med backar ----------
    function axisList(L, step) {
        const out = [];
        for (let v = -1800; v < -400; v += 100) out.push(v);
        for (let v = -400; v < L + 400; v += step) out.push(v);
        for (let v = L + 400; v <= L + 1800; v += 100) out.push(v);
        return out;
    }
    // Marken byggs som ett rutnät. Strandlinjen räknas fram mellan rutornas hörn
    // (marching squares), och längs den sätts en kajkant ner mot vattnet.
    function terrainGround(map, grid) {
        const T = MT.Terrain, GT = MT.T;
        const step = Math.max(map.W, map.H) > 4000 ? 16 : 10;
        const xs = axisList(map.W, step), ys = axisList(map.H, step), nx = xs.length, ny = ys.length;
        const lakes = map.lakes.map((l) => {
            let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            for (const [x, y] of l.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
            return { pts: l.pts, x0, y0, x1, y1 };
        });
        const wetPt = (x, y) => {
            if (x > 0 && y > 0 && x < map.W && y < map.H) { const t = grid.typeAt(x, y); return t === GT.WATER || (t === GT.ROAD && grid.overWater(x, y)) ? 1 : 0; }
            if (map.waterMask) return MT.Grid.maskAt(map.waterMask, x, y);
            return lakes.some((l) => x > l.x0 && x < l.x1 && y > l.y0 && y < l.y1 && U.pointInPoly(x, y, l.pts)) ? 1 : 0;
        };
        const offs = step > 12 ? [-6, -2, 2, 6] : [-4, 0, 4];
        const F = new Float32Array(nx * ny);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            let s = 0;
            for (const oy of offs) for (const ox of offs) s += wetPt(xs[i] + ox, ys[j] + oy);
            F[j * nx + i] = s / (offs.length * offs.length);
        }
        const solid = (i, j) => { const t = grid.typeAt(xs[i], ys[j]); return t === GT.BUILDING; };
        const pos = [], nor = [], sink = [];
        const tiles = new Map(), TILE = 700;
        let idx = null;
        const tileOf = (x, y) => {
            const k = Math.floor(x / TILE) + ',' + Math.floor(y / TILE);
            if (!tiles.has(k)) tiles.set(k, { idx: [], x0: Math.floor(x / TILE) * TILE, y0: Math.floor(y / TILE) * TILE });
            return tiles.get(k).idx;
        };
        const vert = (x, y, n, sk) => { pos.push(x, LAND_Y, y); nor.push(n[0], n[1], n[2]); sink.push(sk); return pos.length / 3 - 1; };
        const gv = new Int32Array(nx * ny).fill(-1);
        const G = (i, j) => { const k = j * nx + i; if (gv[k] < 0) gv[k] = vert(xs[i], ys[j], T.normal(xs[i], ys[j]), 0); return gv[k]; };
        const edges = new Map();
        const E = (i0, j0, i1, j1) => {
            const kk = Math.min(j0 * nx + i0, j1 * nx + i1) * 2 + (j0 === j1 ? 0 : 1);
            if (edges.has(kk)) return edges.get(kk);
            const f0 = F[j0 * nx + i0], f1 = F[j1 * nx + i1], t = U.clamp((0.5 - f0) / (f1 - f0 || 1e-6), 0, 1);
            const x = xs[i0] + (xs[i1] - xs[i0]) * t, y = ys[j0] + (ys[j1] - ys[j0]) * t;
            const v = vert(x, y, T.normal(x, y), 0);
            edges.set(kk, v);
            return v;
        };
        const walls = [];
        for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
            idx = tileOf(xs[i], ys[j]);
            const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
            const land = C.map(([a, b]) => F[b * nx + a] < 0.5);
            const nl = land.filter(Boolean).length;
            if (!nl) continue;
            if (nl === 4) {
                if (C.every(([a, b]) => solid(a, b))) continue;           // helt under hus
                const a = G(i, j), b = G(i + 1, j), c = G(i, j + 1), d = G(i + 1, j + 1);
                idx.push(a, c, b, b, c, d);
                continue;
            }
            const out = [];
            for (let e = 0; e < 4; e++) {
                const [pi, pj] = C[e], [qi, qj] = C[(e + 1) % 4];
                if (land[e]) out.push({ v: G(pi, pj), edge: false });
                if (land[e] !== land[(e + 1) % 4]) out.push({ v: E(pi, pj, qi, qj), edge: true });
            }
            for (let k = 1; k + 1 < out.length; k++) idx.push(out[0].v, out[k + 1].v, out[k].v);
            for (let k = 0; k < out.length; k++) {
                const A = out[k], B = out[(k + 1) % out.length];
                if (A.edge && B.edge) walls.push([A.v, B.v, i, j]);
            }
        }
        // kajkanter
        for (const [a, b, i, j] of walls) {
            idx = tileOf(xs[i], ys[j]);
            const ax = pos[a * 3], ay = pos[a * 3 + 2], bx = pos[b * 3], by = pos[b * 3 + 2];
            let nx_ = by - ay, ny_ = -(bx - ax);
            const L = Math.hypot(nx_, ny_) || 1; nx_ /= L; ny_ /= L;
            const mx = (ax + bx) / 2 + nx_ * 2, my = (ay + by) / 2 + ny_ * 2;
            if (!wetPt(mx, my)) { nx_ = -nx_; ny_ = -ny_; }
            const n = [nx_, 0, ny_];
            const A = vert(ax, ay, n, 0), B = vert(bx, by, n, 0), A2 = vert(ax, ay, n, 3.4), B2 = vert(bx, by, n, 3.4);
            // framsidan ska vetta mot vattnet: (A, B, B2) har normalen (ez, 0, -ex)
            const ex = bx - ax, ez = by - ay;
            if (ez * nx_ - ex * ny_ > 0) idx.push(A, B, B2, A, B2, A2); else idx.push(A, B2, B, A, A2, B2);
        }
        const aPos = new THREE.Float32BufferAttribute(pos, 3), aNor = new THREE.Float32BufferAttribute(nor, 3), aSink = new THREE.Float32BufferAttribute(sink, 1);

        // färg per ruta: gräsmatta, trottoar, park, skog, åker, strand
        const { GW, GH, type, parkKind, noBuild } = grid, N = GW * GH;
        const px = new Uint8Array(N * 4), c = new THREE.Color();
        const nearRoad = new Uint8Array(N);
        for (let k = 0; k < N; k++) if (type[k] === GT.ROAD) {
            const i = k % GW, j = (k / GW) | 0;
            for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
                const ii = i + di, jj = j + dj;
                if (ii >= 0 && jj >= 0 && ii < GW && jj < GH) nearRoad[jj * GW + ii] = 1;
            }
        }
        const city = !!map.footprints;
        const parkC = { 1: ['#557a3e', 1], 2: ['#3c5330', 2], 3: ['#7d8a52', 1], 4: ['#86827a', 0] };
        for (let k = 0; k < N; k++) {
            const t = type[k];
            let col = city ? '#8a867f' : '#5d7b3d', kind = city ? 0 : 1;
            if (t === GT.WATER) { col = '#5e5a48'; kind = 1; }
            else if (t === GT.ROAD) { col = '#77736c'; kind = 0; }
            else if (t === GT.PARK) [col, kind] = parkC[parkKind[k]] || parkC[1];
            else if (t === GT.TREE && city) { col = '#557a3e'; kind = 1; }
            else if (t === GT.LANDMARK || noBuild[k] === 2) { col = '#8d8980'; kind = 0; }
            if (nearRoad[k] && t !== GT.ROAD && t !== GT.WATER && !(t === GT.PARK && parkKind[k] === 2)) { col = city ? '#9a958c' : '#8f8b83'; kind = 0; }
            c.set(col);
            px[k * 4] = c.r * 255; px[k * 4 + 1] = c.g * 255; px[k * 4 + 2] = c.b * 255; px[k * 4 + 3] = (kind / 2) * 255;
        }
        const tex = new THREE.DataTexture(px, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
        tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
        const outside = city ? new THREE.Color('#7f7b74') : new THREE.Color(0.25, 0.33, 0.20);
        const gmat = MT.Shaders.terrainGround(tex, GW, GH, outside, city ? 0 : 2);
        // marken delas i rutor som delar på samma hörnpunkter, så att det som inte syns kan hoppas över
        const ground = [];
        for (const t of tiles.values()) {
            if (!t.idx.length) continue;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', aPos); g.setAttribute('normal', aNor); g.setAttribute('aSink', aSink);
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(t.idx), 1));
            const m = new THREE.Mesh(g, gmat);
            m.frustumCulled = false;
            const big = t.x0 < -400 || t.y0 < -400 || t.x0 >= map.W + 400 || t.y0 >= map.H + 400;
            ground.push({ mesh: m, sphere: new THREE.Sphere(new THREE.Vector3(t.x0 + TILE / 2, 10, t.y0 + TILE / 2), TILE * 0.75 + 60), far: big ? 4 : 1.6 });
        }

        // vattnet: ett glesare rutnät som följer sjöarnas nivåer
        const wx = xs.filter((v, i) => i % 2 === 0 || i === nx - 1), wy = ys.filter((v, i) => i % 2 === 0 || i === ny - 1);
        const wp = new Float32Array(wx.length * wy.length * 3);
        for (let j = 0; j < wy.length; j++) for (let i = 0; i < wx.length; i++) { const k = (j * wx.length + i) * 3; wp[k] = wx[i]; wp[k + 1] = WATER_Y; wp[k + 2] = wy[j]; }
        const wi = [];
        for (let j = 0; j < wy.length - 1; j++) for (let i = 0; i < wx.length - 1; i++) {
            const a = j * wx.length + i, b = a + 1, cc = a + wx.length, d = cc + 1;
            wi.push(a, cc, b, b, cc, d);
        }
        const wg = new THREE.BufferGeometry();
        wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
        wg.setIndex(wi);
        wg.computeBoundingSphere();
        // avstånd från land in i vattnet (i rutor om 4 m), så att vattnet kan få skumkant, grunt och djupt
        const wd = new Uint8Array(N * 4), dist = new Uint8Array(N).fill(255), q = new Int32Array(N);
        let qh = 0, qt = 0;
        for (let k = 0; k < N; k++) if (type[k] !== GT.WATER) { dist[k] = 0; q[qt++] = k; }
        while (qh < qt) {
            const k = q[qh++], d = dist[k]; if (d >= 12) continue;
            const i = k % GW, j = (k / GW) | 0;
            if (i > 0 && dist[k - 1] > d + 1) { dist[k - 1] = d + 1; q[qt++] = k - 1; }
            if (i < GW - 1 && dist[k + 1] > d + 1) { dist[k + 1] = d + 1; q[qt++] = k + 1; }
            if (j > 0 && dist[k - GW] > d + 1) { dist[k - GW] = d + 1; q[qt++] = k - GW; }
            if (j < GH - 1 && dist[k + GW] > d + 1) { dist[k + GW] = d + 1; q[qt++] = k + GW; }
        }
        for (let k = 0; k < N; k++) { wd[k * 4] = Math.min(dist[k], 12) * 20; wd[k * 4 + 3] = 255; }
        const wdTex = new THREE.DataTexture(wd, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
        wdTex.magFilter = wdTex.minFilter = THREE.LinearFilter; wdTex.generateMipmaps = false; wdTex.needsUpdate = true;
        const water = new THREE.Mesh(wg, MT.Shaders.water(wdTex, GW, GH));
        water.frustumCulled = false;
        return { ground, water };
    }

    // ---------- Parkbänkar (riktiga platser från kartan) ----------
    function buildBenches(scene, map, grid, culls) {
        const list = [];
        for (let k = 0; k + 1 < map.benches.length; k += 2) {
            const x = map.benches[k], y = map.benches[k + 1], t = grid.typeAt(x, y);
            if (t === MT.T.WATER || t === MT.T.ROAD || t === MT.T.BUILDING) continue;
            const n = grid.nearestRoad(x, y);
            list.push({ x, y, ang: n ? Math.atan2(n.x - x, n.y - y) : 0 });
        }
        const seat = new THREE.BoxGeometry(1.8, 0.08, 0.45); seat.translate(0, 0.45, 0);
        const back = new THREE.BoxGeometry(1.8, 0.4, 0.06); back.translate(0, 0.72, -0.22);
        const legs = new THREE.BoxGeometry(1.6, 0.45, 0.35); legs.translate(0, 0.22, 0);
        const geo = U.mergeColored([{ geo: seat, color: '#7a5538' }, { geo: back, color: '#7a5538' }, { geo: legs, color: '#2f3236' }]);
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), ax = new THREE.Vector3(0, 1, 0);
        for (const [, arr] of chunked(list, (b) => [b.x, b.y])) {
            const mesh = new THREE.InstancedMesh(geo, mat, arr.length);
            arr.forEach((b, i) => { q.setFromAxisAngle(ax, b.ang); p.set(b.x, LAND_Y, b.y); m.compose(p, q, sc); mesh.setMatrixAt(i, m); });
            mesh.frustumCulled = false; scene.add(mesh);
            culls.push({ mesh, sphere: sphereOf(arr, (b) => [b.x, b.y]), far: 0.35 });
        }
    }


    // ---------- Tomtdetaljer vid husen som bara finns på gatubilderna ----------
    // staket och häckar mot gatan, brevlådor, flaggstänger och uthus
    function buildYards(scene, map, grid, culls, season, winter) {
        const rng = U.rng(70213);
        const items = new Map();          // nyckel: kluster + färg → lista med instanser
        const geos = { box: new THREE.BoxGeometry(1, 1, 1) };
        geos.box.translate(0, 0.5, 0);
        geos.sph = new THREE.IcosahedronGeometry(0.5, 1); geos.sph.translate(0, 0.5, 0);
        geos.cone = new THREE.ConeGeometry(0.5, 1, 6); geos.cone.translate(0, 0.5, 0);
        geos.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); geos.cyl.translate(0, 0.5, 0);
        const add = (kind, color, x, z, ang, sx, sy, sz, y0 = 0) => {
            const k = kind + '|' + color + '|' + Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK);
            if (!items.has(k)) items.set(k, { kind, color, list: [] });
            items.get(k).list.push({ x, z, ang, sx, sy, sz, y0 });
        };
        const FENCE = ['#efe9df', '#efe9df', '#8a5a3a', '#7a2f24', '#d9c9a0'];
        const HEDGE = '#4d6a3e';
        const BOXC = ['#8e2b1f', '#a33a2a', '#efe9df', '#7a5a3a'];
        const okAt = (x, z) => { const t = grid.typeAt(x, z); return t !== MT.T.ROAD && t !== MT.T.WATER && t !== MT.T.BUILDING; };
        // de generade småhusen (axelrätta lådor) får också tomt: fronten vänds mot närmaste gata
        const lots = map.photoHouses.slice();
        for (const b of grid.buildings) {
            if (b.h > 9 || b.w < 5 || b.d < 5 || b.style === 1) continue;
            const cx = b.x + b.w / 2, cz = b.y + b.d / 2;
            const probe = (dx, dz, half) => { for (let t = half + 0.5; t < half + 22; t += 1.5) if (grid.typeAt(cx + dx * t, cz + dz * t) === MT.T.ROAD) return t - half; return 99; };
            const dn = [probe(0, -1, b.d / 2), probe(0, 1, b.d / 2), probe(-1, 0, b.w / 2), probe(1, 0, b.w / 2)];
            const m = Math.min(...dn); if (m > 20) continue;
            const side = dn.indexOf(m), x = b.x, y = b.y, w = b.w, d = b.d;
            const pts = side === 0 ? [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]
                : side === 1 ? [[x + w, y + d], [x, y + d], [x, y], [x + w, y]]
                : side === 2 ? [[x, y + d], [x, y], [x + w, y], [x + w, y + d]]
                : [[x + w, y], [x + w, y + d], [x, y + d], [x, y]];
            lots.push({ pts });
        }
        for (const o of lots) {
            const P = o.pts;
            const tx = P[1][0] - P[0][0], tz = P[1][1] - P[0][1], W = Math.hypot(tx, tz);
            const nx0 = P[3][0] - P[0][0], nz0 = P[3][1] - P[0][1], D = Math.hypot(nx0, nz0);
            if (W < 3 || D < 3) continue;
            const ux = tx / W, uz = tz / W, nx = nx0 / D, nz = nz0 / D;      // u längs gatan, n bort från gatan
            const ang = Math.atan2(ux, uz) - Math.PI / 2;                      // BoxGeometry-längd (x) längs u
            const front = 2.4, r = rng();
            // staket eller häck längs fronten, med en lucka för grinden
            const style = r < 0.5 ? 'fence' : r < 0.75 ? 'hedge' : 'none';
            if (style !== 'none') {
                const gate = 0.25 + rng() * 0.5;
                const segs = Math.max(2, Math.round(W / 1.2));
                const col = style === 'hedge' ? HEDGE : FENCE[(rng() * FENCE.length) | 0];
                for (let k = 0; k < segs; k++) {
                    const f = (k + 0.5) / segs;
                    if (Math.abs(f - gate) < 0.6 / W + 0.02) continue;
                    const cx = P[0][0] + ux * W * f - nx * front, cz = P[0][1] + uz * W * f - nz * front;
                    if (!okAt(cx, cz)) continue;
                    if (style === 'hedge') add('box', col, cx, cz, ang, W / segs, 0.95, 0.7);
                    else add('box', col, cx, cz, ang, W / segs * 0.8, 0.95, 0.06);
                }
                // stolpar i hörnen
                if (style === 'fence') for (const f of [0, 1]) {
                    const cx = P[0][0] + ux * W * f - nx * front, cz = P[0][1] + uz * W * f - nz * front;
                    if (okAt(cx, cz)) add('box', col, cx, cz, ang, 0.14, 1.1, 0.14);
                }
                // brevlåda vid grinden
                if (rng() < 0.6) {
                    const gx = P[0][0] + ux * W * gate - nx * (front + 0.5) + ux * 0.9, gz = P[0][1] + uz * W * gate - nz * (front + 0.5) + uz * 0.9;
                    if (okAt(gx, gz)) {
                        add('box', '#5b4636', gx, gz, ang, 0.06, 1.0, 0.06);
                        add('box', BOXC[(rng() * BOXC.length) | 0], gx, gz, ang, 0.34, 0.26, 0.2, 1.0);
                    }
                }
            }
            // flaggstång
            if (rng() < 0.18) {
                const fx = P[0][0] - nx * (front - 0.6) + ux * 1.2, fz = P[0][1] - nz * (front - 0.6) + uz * 1.2;
                if (okAt(fx, fz)) {
                    add('box', '#f2f2ee', fx, fz, 0, 0.07, 7, 0.07);
                    add('box', '#1f6fb8', fx + 0.5, fz, 0, 0.9, 0.55, 0.03, 6.4);
                    add('box', '#f2c21b', fx + 0.5, fz, 0, 0.9, 0.12, 0.035, 6.62);
                }
            }
            // uthus eller garage bakom huset
            if (rng() < 0.4) {
                const sw = 3.0 + rng() * 2, sd = 2.6 + rng() * 1.2, off = D + sd / 2 + 1.2;
                const side = rng() < 0.5 ? -1 : 1;
                const sx_ = P[0][0] + ux * (W / 2 + side * (W / 2 + sw / 2 + 1.0)) + nx * (D * 0.5), sz_ = P[0][1] + uz * (W / 2 + side * (W / 2 + sw / 2 + 1.0)) + nz * (D * 0.5);
                if (okAt(sx_, sz_) && okAt(sx_ + ux * sw / 2, sz_ + uz * sw / 2) && okAt(sx_ - ux * sw / 2, sz_ - uz * sw / 2)) {
                    const col = ['#8e2b1f', '#7a2f24', '#b9a47a', '#6b6f73', '#efe9df'][(rng() * 5) | 0];
                    add('box', col, sx_, sz_, ang, sw, 2.3, sd);
                    add('box', '#34373b', sx_, sz_, ang, sw + 0.5, 0.22, sd + 0.5, 2.3);
                }
            }

            // ---- trädgården: fruktträd, bärbuskar, odlingslådor, pergola, lekplats, tvättlina, vedtravar ----
            const g = (a, b) => [P[0][0] + ux * a + nx * b, P[0][1] + uz * a + nz * b];
            const put = (kind, color, a, b, sx, sy, sz, y0 = 0, rot = 0) => {
                const [x, z] = g(a, b); if (!okAt(x, z)) return false;
                add(kind, color, x, z, ang + rot, sx, sy, sz, y0); return true;
            };
            const rnd = (lo, hi) => lo + rng() * (hi - lo);
            const summerish = !winter;
            const backB = D + 2.5;
            // grusgång från grinden mot dörren
            if (style !== 'none' || rng() < 0.6) {
                const ga = W * (0.25 + rng() * 0.5);
                for (let b = -front; b < -0.3; b += 1.0) put('box', '#b9ad96', ga, b + 0.5, 1.1, 0.04, 1.1, 0.0);
            }
            // blomsterrabatter framför huset
            if (rng() < 0.7) {
                const cols = winter ? ['#e9eef0'] : season === 'spring' ? ['#f2c6d8', '#f6e27a', '#ffffff', '#c9a7e6'] : season === 'autumn' ? ['#d9822b', '#b5412a', '#e6c04a'] : ['#e8506a', '#f1c93b', '#ffffff', '#9b6ad6', '#f08a3c'];
                const row = rng() < 0.5 ? -1.2 : 0.9;
                for (let a = 0.8; a < W - 0.8; a += 0.55) if (rng() < 0.75) put('sph', cols[(rng() * cols.length) | 0], a, row, 0.32, 0.3, 0.32, 0.05);
                put('box', winter ? '#e9eef0' : '#5b4636', W / 2, row, W - 1.2, 0.12, 0.7, 0);
            }
            // fruktträd (äpple, päron, plommon) i baktomten eller vid sidan
            const nTrees = rng() < 0.25 ? 0 : 1 + ((rng() * 3) | 0);
            for (let t = 0; t < nTrees; t++) {
                const a = rnd(-3.5, W + 3.5), b = rnd(backB, backB + 7);
                const [x, z] = g(a, b); if (!okAt(x, z) || !okAt(x + 1.5, z) || !okAt(x - 1.5, z) || !okAt(x, z + 1.5) || !okAt(x, z - 1.5)) continue;
                const sc = rnd(0.9, 1.35);
                add('cyl', '#5a4332', x, z, 0, 0.3 * sc, 1.7 * sc, 0.3 * sc);
                if (winter) {
                    for (let k = 0; k < 4; k++) add('box', '#5a4332', x + Math.cos(k * 1.6) * 0.5 * sc, z + Math.sin(k * 1.6) * 0.5 * sc, k * 1.6, 1.4 * sc, 0.1, 0.1, 2.0 * sc);
                    continue;
                }
                const leaf = season === 'spring' ? ['#f4d6df', '#f7e3e8', '#b6d68a'][(rng() * 3) | 0] : season === 'autumn' ? ['#d9a02e', '#c27a2a', '#9aa13a'][(rng() * 3) | 0] : ['#5f8f3a', '#4f7a35', '#6e9a40'][(rng() * 3) | 0];
                add('sph', leaf, x, z, 0, 3.0 * sc, 2.4 * sc, 3.0 * sc, 1.4 * sc);
                const fruit = season === 'autumn' || season === 'summer' ? ['#c7352b', '#d9c13a', '#a4b43a', '#7b2d5a'][(rng() * 4) | 0] : null;
                if (fruit) for (let k = 0; k < 7; k++) {
                    const ph = rng() * 6.28, rr = rnd(0.9, 1.45) * sc;
                    add('sph', fruit, x + Math.cos(ph) * rr, z + Math.sin(ph) * rr, 0, 0.2, 0.2, 0.2, (1.6 + rng() * 1.6) * sc);
                }
                if (season === 'autumn' && rng() < 0.6) for (let k = 0; k < 4; k++) add('sph', fruit || '#c7352b', x + rnd(-1.4, 1.4), z + rnd(-1.4, 1.4), 0, 0.18, 0.18, 0.18, 0.02);   // fallfrukt
            }
            // bärbuskar (vinbär, krusbär)
            for (let k = 0, n = (rng() * 4) | 0; k < n; k++) put('sph', winter ? '#6e5f52' : '#3e6a35', rnd(0, W), rnd(backB + 1, backB + 8), rnd(0.8, 1.2), rnd(0.7, 1.0), rnd(0.8, 1.2), 0);
            // odlingslådor
            if (rng() < 0.45) {
                const a0 = rnd(0, Math.max(1, W - 5)), b0 = rnd(backB + 1, backB + 6);
                for (let k = 0; k < 3; k++) {
                    if (!put('box', '#7a5a3a', a0 + k * 2.1, b0, 1.9, 0.35, 0.9, 0)) continue;
                    put('box', winter ? '#eef2f4' : season === 'autumn' ? '#6b4c34' : '#4a7a38', a0 + k * 2.1, b0, 1.7, 0.08, 0.7, 0.34);
                }
            }
            // pergola med bord och stolar vid husets baksida
            if (rng() < 0.4) {
                const pa = rnd(0.5, Math.max(1, W - 4.5)), pw = 3.6, pd = 3.2, pb = D + 0.3;
                const [cx0, cz0] = g(pa + pw / 2, pb + pd / 2);
                if (okAt(cx0, cz0) && okAt(g(pa, pb)[0], g(pa, pb)[1]) && okAt(g(pa + pw, pb + pd)[0], g(pa + pw, pb + pd)[1])) {
                    for (const [da, db] of [[0, 0], [pw, 0], [0, pd], [pw, pd]]) put('box', '#d8d2c4', pa + da, pb + db, 0.16, 2.5, 0.16);
                    for (let k = 0; k < 6; k++) put('box', '#d8d2c4', pa + k * pw / 5, pb + pd / 2, 0.1, 0.12, pd + 0.4, 2.5);
                    put('box', '#d8d2c4', pa + pw / 2, pb, pw + 0.4, 0.14, 0.12, 2.4); put('box', '#d8d2c4', pa + pw / 2, pb + pd, pw + 0.4, 0.14, 0.12, 2.4);
                    if (summerish && season !== 'autumn') for (let k = 0; k < 5; k++) put('box', season === 'spring' ? '#9cc76a' : '#4f7a35', pa + (k + 0.5) * pw / 5, pb + pd / 2, 0.5, 0.2, pd + 0.2, 2.62);   // klängväxt
                    put('box', '#8a6a48', pa + pw / 2, pb + pd / 2, 1.5, 0.06, 0.9, 0.72);
                    put('box', '#8a6a48', pa + pw / 2, pb + pd / 2, 0.1, 0.7, 0.1, 0);
                    for (const [da, db] of [[-1.0, 0], [1.0, 0], [0, -0.85], [0, 0.85]]) put('box', '#efe9df', pa + pw / 2 + da, pb + pd / 2 + db, 0.45, 0.06, 0.45, 0.44);
                }
            }
            // parasoll och grill på en del tomter
            if (rng() < 0.25) { const a = rnd(0, W), b = rnd(backB, backB + 3); if (put('cyl', '#7a7a7a', a, b, 0.05, 2.2, 0.05)) put('cone', ['#c7352b', '#f2f2ee', '#2f6fa8'][(rng() * 3) | 0], a, b, 2.6, 0.45, 2.6, 2.1); }
            // lekplats: studsmatta, gunga eller sandlåda
            const play = rng();
            if (play < 0.2) { const a = rnd(0, W), b = rnd(backB + 2, backB + 8); if (put('cyl', '#2a2d32', a, b, 3.0, 0.5, 3.0, 0.4)) put('cyl', '#3f6fb0', a, b, 3.1, 0.12, 3.1, 0.85); }
            else if (play < 0.34) {
                const a = rnd(0, Math.max(1, W - 2.5)), b = rnd(backB + 2, backB + 7);
                put('box', '#6b4f33', a, b, 0.14, 2.2, 0.14, 0, 0); put('box', '#6b4f33', a + 2.2, b, 0.14, 2.2, 0.14); put('box', '#6b4f33', a + 1.1, b, 2.4, 0.12, 0.12, 2.1);
                put('box', '#c7352b', a + 0.6, b, 0.4, 0.05, 0.3, 0.7); put('box', '#2f6fa8', a + 1.6, b, 0.4, 0.05, 0.3, 0.7);
            } else if (play < 0.48) { const a = rnd(0, W), b = rnd(backB + 1, backB + 6); put('box', '#8a6a48', a, b, 1.5, 0.3, 1.5, 0); put('box', winter ? '#eef2f4' : '#d9c58a', a, b, 1.3, 0.05, 1.3, 0.2); }
            // tvättlina
            if (rng() < 0.22) {
                const a = rnd(0, Math.max(1, W - 4)), b = rnd(backB + 2, backB + 8);
                if (put('box', '#6b4f33', a, b, 0.07, 2.0, 0.07) && put('box', '#6b4f33', a + 4, b, 0.07, 2.0, 0.07)) {
                    put('box', '#8f8f8f', a + 2, b, 4, 0.02, 0.02, 1.9);
                    if (!winter) for (let k = 0; k < 4; k++) put('box', ['#e8e4dc', '#3f6fb0', '#c7352b', '#f1c93b', '#7fae4a'][(rng() * 5) | 0], a + 0.7 + k * 0.85, b, 0.5, 0.7, 0.04, 1.2);
                }
            }
            // vedtrave och kompost
            if (rng() < 0.4) { const a = rnd(-3, W + 3), b = rnd(D * 0.3, D + 4); for (let r = 0; r < 3; r++) put('box', '#8a6038', a, b, 1.8, 0.28, 0.5, r * 0.3 + 0.0, 0), 0; put('box', winter ? '#eef2f4' : '#8a6038', a, b, 1.8, 0.04, 0.55, 0.9); }
            if (rng() < 0.3) put('box', '#4a5a3a', rnd(0, W), rnd(backB + 5, backB + 9), 1.1, 0.9, 1.1, 0);
            // sidoavgränsning: staket eller häck längs ena sidogränsen och bak
            const sideStyle = rng(), sa = W + 1.6, sc2 = sideStyle < 0.5 ? '#efe9df' : sideStyle < 0.8 ? HEDGE : '#8a5a3a';
            const hed = sc2 === HEDGE, hcol = hed && winter ? '#566347' : sc2;
            for (let b = -front; b < D + 12; b += 1.3) { if (rng() < 0.05) continue; if (hed) put('box', hcol, sa, b, 0.7, 1.0, 1.3, 0, Math.PI / 2); else put('box', hcol, sa, b, 0.06, 0.95, 1.05, 0, Math.PI / 2); }
            if (rng() < 0.6) for (let a = -1.6; a < sa; a += 1.3) { if (hed) put('box', hcol, a, D + 12, 1.3, 1.0, 0.7); else put('box', hcol, a, D + 12, 1.05, 0.95, 0.06); }
            // rosbåge vid grinden
            if (rng() < 0.15) { const ga = 0.25 * W; put('box', '#efe9df', ga - 0.9, -front, 0.1, 2.3, 0.1); put('box', '#efe9df', ga + 0.9, -front, 0.1, 2.3, 0.1); put('box', '#efe9df', ga, -front, 2.0, 0.1, 0.1, 2.3); if (summerish) put('sph', '#e8506a', ga, -front, 1.6, 0.35, 0.3, 2.3); }
        }
        const mats = {};
        for (const { kind, color, list } of items.values()) {
            mats[color] = mats[color] || new THREE.MeshLambertMaterial({ color });
            const mesh = new THREE.InstancedMesh(geos[kind], mats[color], list.length);
            const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0);
            list.forEach((o, i) => { q.setFromAxisAngle(ax, o.ang); p.set(o.x, LAND_Y + o.y0, o.z); sc.set(o.sx, o.sy, o.sz); m.compose(p, q, sc); mesh.setMatrixAt(i, m); });
            mesh.frustumCulled = false; scene.add(mesh);
            culls.push({ mesh, sphere: sphereOf(list, (o) => [o.x, o.z]), far: 0.3 });
        }
    }

    // ---------- Spårvägen: räls och kontaktledningar ----------
    // Trafikljus, övergångsställen och vägmärken från gatubilderna (tools/bildbeskrivningar.py)
    function buildStreetDetails(scene, map, grid, culls) {
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), ax = new THREE.Vector3(0, 1, 0);
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
        const place = (geo, list, far, y) => {
            for (const [, arr] of chunked(list, (o) => [o.x, o.y])) {
                const mesh = new THREE.InstancedMesh(geo, mat, arr.length);
                arr.forEach((o, i) => { q.setFromAxisAngle(ax, o.ang); p.set(o.x, y, o.y); m.compose(p, q, sc); mesh.setMatrixAt(i, m); });
                mesh.frustumCulled = false; scene.add(mesh);
                culls.push({ mesh, sphere: sphereOf(arr, (o) => [o.x, o.y]), far });
            }
        };
        // trafikljus: grå stolpe med svart låda och tre lampor mot gatan
        if (map.signals && map.signals.length) {
            const pole = new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6); pole.translate(0, 1.7, 0);
            const box = new THREE.BoxGeometry(0.34, 0.95, 0.26); box.translate(0, 3.1, 0.12);
            const lamp = (y, c) => { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8); g.rotateX(Math.PI / 2); g.translate(0, y, 0.27); return { geo: g, color: c }; };
            const veh = U.mergeColored([{ geo: pole, color: '#5b6066' }, { geo: box, color: '#1d1f22' }, lamp(3.4, '#d23a2a'), lamp(3.1, '#e0a020'), lamp(2.8, '#2fa84f')]);
            const pbox = new THREE.BoxGeometry(0.3, 0.65, 0.24); pbox.translate(0, 2.55, 0.12);
            const pole2 = new THREE.CylinderGeometry(0.07, 0.09, 2.9, 6); pole2.translate(0, 1.45, 0);
            const ped = U.mergeColored([{ geo: pole2, color: '#e2b51c' }, { geo: pbox, color: '#1d1f22' }, lamp(2.7, '#d23a2a'), lamp(2.4, '#2fa84f')]);
            const L = map.signals.map((s) => ({ x: s[0], y: s[1], ang: s[2], ped: s[3] }));
            place(veh, L.filter((o) => !o.ped), 0.3, LAND_Y);
            place(ped, L.filter((o) => o.ped), 0.3, LAND_Y);
        }
        // övergångsställen: vita ränder tvärs över gatan
        if (map.crossings && map.crossings.length) {
            const parts = [];
            for (let k = -3; k <= 3; k++) { const g = new THREE.BoxGeometry(0.5, 0.02, 3.0); g.translate(k * 1.0, 0, 0); parts.push({ geo: g, color: '#eceae4' }); }
            const zebra = U.mergeColored(parts);
            const L = [];
            for (const c of map.crossings) {
                // ränderna går längs gatan; täck hela bredden med flera block
                const n = Math.max(1, Math.round(c[3] / 7));
                const tx = Math.sin(c[2]), ty = Math.cos(c[2]);
                for (let k = 0; k < n; k++) {
                    const o = (k - (n - 1) / 2) * 7;
                    L.push({ x: c[0] - ty * o, y: c[1] + tx * o, ang: c[2] });
                }
            }
            place(zebra, L, 0.3, ROAD_Y + 0.02);
        }
        // vägmärken: stolpe med skylt; form och färg efter sort
        if (map.signs && map.signs.length) {
            const pole = new THREE.CylinderGeometry(0.04, 0.05, 2.6, 5); pole.translate(0, 1.3, 0);
            const disc = (face, ring) => {
                const a = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14); a.rotateX(Math.PI / 2); a.translate(0, 2.45, 0);
                const b = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14); b.rotateX(Math.PI / 2); b.translate(0, 2.45, 0.01);
                return U.mergeColored([{ geo: pole, color: '#9aa0a6' }, { geo: a, color: ring }, { geo: b, color: face }]);
            };
            const tri = (down) => {
                const t = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 3); t.rotateX(Math.PI / 2); if (down) t.rotateZ(Math.PI); t.translate(0, 2.4, 0);
                const i = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 3); i.rotateX(Math.PI / 2); if (down) i.rotateZ(Math.PI); i.translate(0, 2.4, 0.01);
                return U.mergeColored([{ geo: pole, color: '#9aa0a6' }, { geo: t, color: '#c8282a' }, { geo: i, color: '#f2c81a' }]);
            };
            const square = (face) => {
                const b = new THREE.BoxGeometry(0.6, 0.6, 0.04); b.translate(0, 2.4, 0);
                return U.mergeColored([{ geo: pole, color: '#9aa0a6' }, { geo: b, color: face }]);
            };
            const GEO = [disc('#1f5aa8', '#1f5aa8'), disc('#f4f1ea', '#c8282a'), tri(true), square('#1f5aa8'), square('#1f5aa8'), disc('#1f5aa8', '#c8282a'), disc('#1f5aa8', '#1f5aa8')];
            const by = GEO.map(() => []);
            for (const s of map.signs) {
                const ty = grid.typeAt(s[0], s[1]);
                if (ty === MT.T.WATER || ty === MT.T.BUILDING) continue;
                const n = grid.nearestRoad(s[0], s[1]);
                const ang = n ? Math.atan2(n.x - s[0], n.y - s[1]) : 0;
                by[s[2] || 0].push({ x: s[0], y: s[1], ang });
            }
            by.forEach((L, k) => { if (L.length) place(GEO[k], L, 0.25, LAND_Y); });
        }
    }

    function buildTrams(scene, map, culls) {
        const rails = [], poles = [];
        const box = new THREE.BoxGeometry(1, 1, 1);
        for (const line of map.trams) {
            const P = [];
            for (let k = 0; k + 1 < line.length; k += 2) P.push([line[k], line[k + 1]]);
            let along = 0;
            for (let i = 1; i < P.length; i++) {
                const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay);
                if (L < 0.5) continue;
                const n = Math.ceil(L / 12), ang = Math.atan2(by - ay, bx - ax), nx = -Math.sin(ang), ny = Math.cos(ang);
                for (let k = 0; k < n; k++) {
                    const t0 = k / n, t1 = (k + 1) / n, len = L / n;
                    const mx = ax + (bx - ax) * (t0 + t1) / 2, my = ay + (by - ay) * (t0 + t1) / 2;
                    for (const o of [-0.72, 0.72]) rails.push({ geo: box, color: '#8a8780', matrix: U.m4(mx + nx * o, LAND_Y + 0.1, my + ny * o, 0, -ang, 0, len + 0.05, 0.06, 0.1) });
                    rails.push({ geo: box, color: '#2a2c2e', matrix: U.m4(mx, LAND_Y + 6.2, my, 0, -ang, 0, len + 0.05, 0.035, 0.035) });   // kontaktledningen
                    along += len;
                    if (along > 32) {                                                                                                   // stolpe med utliggare
                        along = 0;
                        const px = mx + nx * 4.2, py = my + ny * 4.2;
                        poles.push({ x: px, y: py });
                        rails.push({ geo: box, color: '#4a4e52', matrix: U.m4(mx + nx * 2.1, LAND_Y + 6.45, my + ny * 2.1, 0, -ang + Math.PI / 2, 0, 4.3, 0.08, 0.08) });
                    }
                }
            }
        }
        const cyl = new THREE.CylinderGeometry(0.11, 0.15, 7, 6); cyl.translate(0, 3.5, 0);
        for (const p of poles) rails.push({ geo: cyl, color: '#4a4e52', matrix: U.m4(p.x, LAND_Y, p.y, 0, 0, 0, 1, 1, 1) });
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
        // en mesh per område, så att det som inte syns hoppas över
        const groups = new Map();
        for (const r of rails) {
            const e = r.matrix.elements, k = Math.floor(e[12] / 500) + ',' + Math.floor(e[14] / 500);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
        }
        for (const [, arr] of groups) {
            const mesh = new THREE.Mesh(U.mergeColored(arr), mat);
            mesh.frustumCulled = false; scene.add(mesh);
            culls.push({ mesh, sphere: sphereOf(arr, (r) => [r.matrix.elements[12], r.matrix.elements[14]]), far: 0.8 });
        }
    }

    // ---------- Riktiga hus från fotavtryck ----------
    function buildFootprints(scene, foot, culls) {
        const mat = MT.Shaders.footprint();
        const groups = chunked(foot, (b) => [b.cx, b.cy]);
        const PAL = [['#d9b27c', '#c98a5a', '#e6d3a3', '#b5523b', '#efe6d2', '#c2a27a', '#d6c3a5', '#9e5c43', '#e8d9b5', '#cdb38f', '#a8665a', '#f0e2c4'],
            ['#8b98a3', '#9aa5ad', '#b7bec4', '#6f7b85', '#c9cdd1'], ['#8e2b1f', '#e8c96a', '#f1ede4', '#a9b8c6', '#c96f4a'],
            ['#8a8680', '#9a8f80', '#6f6a64'], ['#c4a27a', '#a64c32', '#d6b68a']];
        const ROOF = ['#3a3d42', '#4a4e54', '#5a5e63', '#7a4a3a', '#3e4248', '#6f9e8a'];
        const c = new THREE.Color(), r = new THREE.Color();
        let seedN = 1;
        // väggar som två hus delar syns inte – hoppa över dem
        const ek = (p, q) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10) + '|' + Math.round(q[0] * 10) + ',' + Math.round(q[1] * 10);
        const edgeH = new Map();
        for (const b of foot) for (let k = 0; k < b.pts.length; k++) {
            const key = ek(b.pts[k], b.pts[(k + 1) % b.pts.length]);
            edgeH.set(key, Math.max(edgeH.get(key) || 0, b.h));
        }
        let skipped = 0;
        for (const [, arr] of groups) {
            const pos = [], nor = [], aCol = [], aRoof = [], aInfo = [], aU = [], aC = [], aWin = [], idx = [];
            for (const b of arr) {
                const h = b.h, base = LAND_Y, seed = (seedN++ * 0.6180339) % 1, hs = Math.floor(seed * 9973);
                const pal = PAL[b.kind] || PAL[0];
                // färg avläst från gatubilderna om huset finns på bild, annars ur stadens palett
                if (b.photo && b.photo.c) c.set(b.photo.c);
                else { c.set(pal[hs % pal.length]); c.offsetHSL(0, (seed - 0.5) * 0.06, ((seed * 7) % 1 - 0.5) * 0.06); }
                r.set(b.photo && b.photo.r ? b.photo.r : b.kind === 1 ? '#3b3f45' : ROOF[hs % ROOF.length]);
                let style = b.kind === 1 ? (h > 14 ? 1 : 0) : b.kind === 3 ? 3 : b.kind === 4 ? 2 : (hs % 4 === 0 ? 2 : 0);
                // bilderna visar om bottenvåningen har butiksfönster
                if (b.photo && b.kind !== 3 && b.kind !== 4 && style !== 1) style = b.photo.s ? 0 : 2;
                const win = b.photo && b.photo.w ? b.photo.w : [0, 0, 0, 0];
                const P = b.pts;
                let A = 0;
                for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }
                const sgn = A > 0 ? 1 : -1;
                const push = (x, y, z, n, u) => {
                    pos.push(x, y, z); nor.push(n[0], n[1], n[2]);
                    aCol.push(c.r, c.g, c.b); aRoof.push(r.r, r.g, r.b); aInfo.push(seed, base, h, style); aU.push(u); aC.push(b.cx, b.cy); aWin.push(win[0], win[1], win[2], win[3]);
                    return pos.length / 3 - 1;
                };
                // väggar
                let u = seed * 30;
                for (let k = 0; k < P.length; k++) {
                    const p = P[k], q = P[(k + 1) % P.length];
                    const ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey);
                    if (L < 0.05) continue;
                    if ((edgeH.get(ek(q, p)) || 0) >= h - 0.3) { u += L; skipped++; continue; }
                    // utåt: för positiv area i (x, y) är utsidan (ey, -ex)·sgn
                    const n = [(ey / L) * sgn, 0, (-ex / L) * sgn];
                    const a = push(p[0], base, p[1], n, u), bb = push(q[0], base, q[1], n, u + L);
                    const cc = push(q[0], base + h, q[1], n, u + L), d = push(p[0], base + h, p[1], n, u);
                    // framsidan mot n: (B-A) x (D-A) ska peka som n
                    const cxv = -ey * h, czv = ex * h;      // (ex,0,ey) x (0,h,0) = (-ey*h, 0, ex*h)
                    if (cxv * n[0] + czv * n[2] > 0) idx.push(a, bb, d, bb, cc, d); else idx.push(a, d, bb, bb, d, cc);
                    u += L;
                }
                // tak
                if (b.photo && b.photo.g !== undefined && P.length === 4) {
                    // sadeltak på hus som bara finns på gatubilderna: nock längs (g = 0) eller tvärs (g = 1) husets långsida
                    const e0 = P[0], e1 = P[1], e2 = P[2], e3 = P[3];
                    const mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
                    const along = b.photo.g === 0;
                    const R0 = along ? mid(e0, e3) : mid(e0, e1), R1 = along ? mid(e1, e2) : mid(e3, e2);
                    const span = along ? Math.hypot(e3[0] - e0[0], e3[1] - e0[1]) : Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
                    const rise = Math.max(1.4, Math.min(4.2, span * 0.4));
                    const top = base + h + rise, eave = base + h;
                    const tri = (a, bq, cq, n) => {
                        const ux = pos[bq * 3] - pos[a * 3], uy = pos[bq * 3 + 1] - pos[a * 3 + 1], uz = pos[bq * 3 + 2] - pos[a * 3 + 2];
                        const vx = pos[cq * 3] - pos[a * 3], vy = pos[cq * 3 + 1] - pos[a * 3 + 1], vz = pos[cq * 3 + 2] - pos[a * 3 + 2];
                        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
                        if (nx * n[0] + ny * n[1] + nz * n[2] > 0) idx.push(a, bq, cq); else idx.push(a, cq, bq);
                    };
                    const slope = (A, B, C, D) => {            // fyrhörning A,B (takfot) och C,D (nock)
                        const rx = (C[0] + D[0]) / 2 - (A[0] + B[0]) / 2, rz = (C[1] + D[1]) / 2 - (A[1] + B[1]) / 2;
                        // normalen pekar uppåt och bort från nocken
                        const out = [-(rx), 0, -(rz)];
                        const hl = Math.hypot(rx, rz) || 1;
                        const nn = [out[0] / hl * rise, Math.hypot(rx, rz), out[2] / hl * rise];
                        const nl = Math.hypot(nn[0], nn[1], nn[2]) || 1; const nrm = [nn[0] / nl, nn[1] / nl, nn[2] / nl];
                        const a = push(A[0], eave, A[1], nrm, -1.0e6), bb2 = push(B[0], eave, B[1], nrm, -1.0e6);
                        const c2 = push(C[0], top, C[1], nrm, -1.0e6), d2 = push(D[0], top, D[1], nrm, -1.0e6);
                        tri(a, bb2, d2, nrm); tri(a, d2, c2, nrm);
                    };
                    const gable = (A, B, Rm, outN) => {         // gavelns triangel
                        const L2 = Math.hypot(B[0] - A[0], B[1] - A[1]);
                        const a = push(A[0], eave, A[1], outN, u), bb2 = push(B[0], eave, B[1], outN, u + L2), c2 = push(Rm[0], top, Rm[1], outN, u + L2 / 2);
                        tri(a, bb2, c2, outN);
                    };
                    if (along) {   // nocken går e0e3 -> e1e2; takfot på sidorna e0e1 och e3e2
                        slope(e0, e1, R0, R1); slope(e3, e2, R0, R1);
                        const dx = e1[0] - e0[0], dz = e1[1] - e0[1], dl = Math.hypot(dx, dz) || 1;
                        gable(e0, e3, R0, [-dx / dl, 0, -dz / dl]); gable(e1, e2, R1, [dx / dl, 0, dz / dl]);
                    } else {
                        slope(e0, e3, R0, R1); slope(e1, e2, R0, R1);
                        const dx = e3[0] - e0[0], dz = e3[1] - e0[1], dl = Math.hypot(dx, dz) || 1;
                        gable(e0, e1, R0, [-dx / dl, 0, -dz / dl]); gable(e3, e2, R1, [dx / dl, 0, dz / dl]);
                    }
                    // skorsten
                    if (b.photo.k) {
                        const cxm = (R0[0] * 0.7 + R1[0] * 0.3), czm = (R0[1] * 0.7 + R1[1] * 0.3), s = 0.38;
                        const oc = c.clone(), orf = r.clone();
                        c.set('#8a4a38'); r.set('#3a3d42');
                        const y0 = top - 0.6, y1 = top + 1.1;
                        const cor = [[cxm - s, czm - s], [cxm + s, czm - s], [cxm + s, czm + s], [cxm - s, czm + s]];
                        for (let k = 0; k < 4; k++) {
                            const A = cor[k], B = cor[(k + 1) % 4], ex = B[0] - A[0], ez = B[1] - A[1], L3 = Math.hypot(ex, ez);
                            const nrm = [ez / L3, 0, -ex / L3];
                            const a = push(A[0], y0, A[1], nrm, 0), bb2 = push(B[0], y0, B[1], nrm, L3), c2 = push(B[0], y1, B[1], nrm, L3), d2 = push(A[0], y1, A[1], nrm, 0);
                            tri(a, bb2, c2, nrm); tri(a, c2, d2, nrm);
                        }
                        const a = push(cor[0][0], y1, cor[0][1], [0, 1, 0], -1.0e6), bb2 = push(cor[1][0], y1, cor[1][1], [0, 1, 0], -1.0e6), c2 = push(cor[2][0], y1, cor[2][1], [0, 1, 0], -1.0e6), d2 = push(cor[3][0], y1, cor[3][1], [0, 1, 0], -1.0e6);
                        tri(a, bb2, c2, [0, 1, 0]); tri(a, c2, d2, [0, 1, 0]);
                        c.copy(oc); r.copy(orf);
                    }
                } else {
                const contour = P.map((p) => new THREE.Vector2(p[0], p[1]));
                const tri = THREE.ShapeUtils.triangulateShape(contour, []);
                const first = pos.length / 3;
                for (const p of P) push(p[0], base + h, p[1], [0, 1, 0], -1.0e6);
                for (const t of tri) {
                    const [i0, i1, i2] = t;
                    const p0 = P[i0], p1 = P[i1], p2 = P[i2];
                    const cy = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
                    // normal uppåt: i (x, z) med z = y gäller att negativ kryssprodukt ger +y
                    if (cy < 0) idx.push(first + i0, first + i1, first + i2); else idx.push(first + i0, first + i2, first + i1);
                }
                }
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
            g.setAttribute('aCol', new THREE.Float32BufferAttribute(aCol, 3));
            g.setAttribute('aRoof', new THREE.Float32BufferAttribute(aRoof, 3));
            g.setAttribute('aInfo', new THREE.Float32BufferAttribute(aInfo, 4));
            g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1));
            g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 2));
            g.setAttribute('aWin', new THREE.Float32BufferAttribute(aWin, 4));
            g.setIndex(pos.length / 3 > 65000 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : idx);
            g.computeBoundingSphere();
            const mesh = new THREE.Mesh(g, mat);
            mesh.frustumCulled = false;
            scene.add(mesh);
            const sp = sphereOf(arr, (b) => [b.cx, b.cy]);
            sp.center.y = 40; sp.radius += 60;
            culls.push({ mesh, sphere: sp });
        }
        return mat;
    }

    // ---------- Dag & natt ----------
    const KEYS = [
        { h: -0.32, si: 0.22, sun: [0.42, 0.5, 0.75], sky: [0.105, 0.115, 0.19], gnd: [0.06, 0.055, 0.06], top: [0.008, 0.014, 0.045], hor: [0.085, 0.08, 0.12] },
        { h: -0.10, si: 0.16, sun: [0.45, 0.48, 0.7], sky: [0.12, 0.14, 0.24], gnd: [0.06, 0.06, 0.08], top: [0.03, 0.05, 0.14], hor: [0.24, 0.18, 0.28] },
        { h: 0.0, si: 0.5, sun: [1.0, 0.48, 0.22], sky: [0.33, 0.30, 0.38], gnd: [0.16, 0.13, 0.12], top: [0.13, 0.2, 0.42], hor: [0.97, 0.56, 0.32] },
        { h: 0.10, si: 0.9, sun: [1.0, 0.7, 0.45], sky: [0.45, 0.47, 0.56], gnd: [0.25, 0.22, 0.2], top: [0.2, 0.36, 0.66], hor: [0.98, 0.78, 0.6] },
        { h: 0.30, si: 1.0, sun: [1.0, 0.93, 0.82], sky: [0.52, 0.58, 0.69], gnd: [0.30, 0.29, 0.27], top: [0.22, 0.45, 0.80], hor: [0.68, 0.80, 0.92] },
        { h: 0.9, si: 1.05, sun: [1.0, 0.97, 0.92], sky: [0.55, 0.62, 0.72], gnd: [0.32, 0.31, 0.29], top: [0.2, 0.44, 0.82], hor: [0.66, 0.79, 0.92] }
    ];
    const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

    MT.World = {
        async build(scene, grid, graph, opts, progress) {
            const map = MT.MAP;
            const W = { culls: [], scene };
            const uni = MT.Shaders.uniforms;
            uni.uMapW.value = map.W; uni.uMapH.value = map.H;

            const texts = MT.CITY.loading || {};
            progress(texts.water || 'Fyller på vattnet…'); await U.nextFrame();
            MT.Terrain.prepare(map, grid);
            const TG = MT.Terrain.on ? terrainGround(map, grid) : null;
            if (TG) scene.add(TG.water);
            else {
                const wg = new THREE.PlaneGeometry(14000, 14000, 1, 1); wg.rotateX(-Math.PI / 2);
                const water = new THREE.Mesh(wg, MT.Shaders.water());
                water.position.set(map.W / 2, WATER_Y, map.H / 2);
                scene.add(water);
            }

            const sky = new THREE.Mesh(new THREE.SphereGeometry(2300, 32, 16), MT.Shaders.sky());
            sky.renderOrder = -10; sky.frustumCulled = false;
            scene.add(sky);
            W.sky = sky;

            progress('Lägger ut holmar och kajer…'); await U.nextFrame();
            const ext = map.land.map((l) => extendPoly(l.pts, map.W, map.H));
            // sjöar och åar blir hål i den landmassa de ligger helt inuti
            const holes = ext.map((pts) => map.lakes.filter((k) => k.pts.every((p) => U.pointInPoly(p[0], p[1], pts))).map((k) => k.pts));
            const islands = (map.islands || []).map((i) => i.pts);
            if (TG) for (const c of TG.ground) { scene.add(c.mesh); W.culls.push(c); }
            else scene.add(new THREE.Mesh(landGeo(ext.concat(islands), holes, new THREE.Color('#7b7975')), MT.Shaders.ground()));
            const parkCols = { park: new THREE.Color('#557a3e'), forest: new THREE.Color('#3f5631'), field: new THREE.Color('#7d8a52'), plaza: new THREE.Color('#8a8680') };
            const parkGeo = flatGeo(map.parks.map((p) => ({
                pts: p.pts,
                alb: p.color ? new THREE.Color(p.color) : p.forest ? parkCols.forest : p.field ? parkCols.field : p.plaza ? parkCols.plaza : parkCols.park,
                kind: p.forest ? 2 : p.plaza ? 0 : 1
            })), LAND_Y + 0.02);
            const parkMat = MT.Shaders.ground();
            parkMat.polygonOffset = true; parkMat.polygonOffsetFactor = -1; parkMat.polygonOffsetUnits = -1;
            if (!TG) scene.add(new THREE.Mesh(parkGeo, parkMat));
            scene.add(buildPlazas(map));

            progress('Asfalterar gator och målar övergångsställen…'); await U.nextFrame();
            W.roads = buildRoads(map, graph);
            scene.add(W.roads);
            const br = buildBridges(map, grid);
            if (br) scene.add(br);
            W.lights = buildStreetlights(scene, map, graph, W.culls, grid);
            if (map.benches) buildBenches(scene, map, grid, W.culls);
            if (map.trams) buildTrams(scene, map, W.culls);
            if (map.signals || map.crossings || map.signs) buildStreetDetails(scene, map, grid, W.culls);
            if (map.photoHouses && map.photoHouses.length) buildYards(scene, map, grid, W.culls, opts.season, opts.winter);

            progress('Murar upp ' + grid.buildings.length.toLocaleString('sv-SE') + ' hus…'); await U.nextFrame();
            const lmBoxes = MT.Landmarks.boxes(map);
            const extraB = [], extraT = [];
            outskirts(map, ext, map.lakes, extraB, extraT);
            // träd som syns på gatubilderna
            if (map.photoTrees) for (const t of map.photoTrees) {
                const ty = grid.typeAt(t[0], t[1]);
                if (ty === MT.T.WATER || ty === MT.T.ROAD || ty === MT.T.BUILDING) continue;
                extraT.push({ x: t[0], y: t[1], s: Math.max(0.6, Math.min(1.8, t[3] / 9)), kind: t[2] });
            }
            buildBuildings(scene, grid.buildings.concat(lmBoxes, extraB), W.culls);
            if (grid.foot && grid.foot.length) buildFootprints(scene, grid.foot, W.culls);

            progress('Planterar ' + (grid.trees.length + extraT.length).toLocaleString('sv-SE') + ' träd…'); await U.nextFrame();
            buildTrees(scene, grid.trees.concat(extraT), W.culls, opts.winter, opts.season);

            progress(texts.landmarks || 'Bygger landmärken…'); await U.nextFrame();
            W.landmarks = MT.Landmarks.build(scene, map);
            const boats = buildMooredBoats(map);
            if (boats) scene.add(boats);

            // Nederbörd
            const N = opts.quality === 'low' ? 2200 : 5000;
            const pp = new Float32Array(N * 3), rr = new Float32Array(N);
            for (let i = 0; i < N; i++) { pp[i * 3] = Math.random(); pp[i * 3 + 1] = Math.random(); pp[i * 3 + 2] = Math.random(); rr[i] = Math.random(); }
            const pg = new THREE.BufferGeometry();
            pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
            pg.setAttribute('aRnd', new THREE.BufferAttribute(rr, 1));
            W.precipMat = MT.Shaders.precip();
            W.precip = new THREE.Points(pg, W.precipMat);
            W.precip.frustumCulled = false;
            scene.add(W.precip);

            // Ljus för vanliga material (bilar, landmärken, färjor)
            W.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
            W.sun = new THREE.DirectionalLight(0xffffff, 1);
            W.sun.target.position.set(0, 0, 0);
            scene.add(W.hemi, W.sun, W.sun.target);
            scene.fog = new THREE.Fog(0xaabbcc, 300, 1500);

            // synlighetsbubblorna ska ligga på rätt höjd i backarna
            if (MT.Terrain.on) for (const c of W.culls) c.sphere.center.y += MT.Terrain.D(c.sphere.center.x, c.sphere.center.z);

            W.frustum = new THREE.Frustum();
            W.projView = new THREE.Matrix4();
            W.env = { night: 0, sunH: 0.3, overcast: 0 };
            W.quality = opts.quality;
            Object.assign(W, MT.World.api);
            return W;
        },

        api: {
            setEnvironment(hour, weather, snowCover, camera) {
                const uni = MT.Shaders.uniforms;
                const phi = ((hour - 6) / 12) * Math.PI;
                const sunDir = new THREE.Vector3(Math.cos(phi), Math.sin(phi) * 0.78, 0.45 * Math.sin(phi) + 0.28).normalize();
                const h = sunDir.y;
                let i = 0;
                while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
                const A = KEYS[i], B = KEYS[i + 1];
                const t = U.clamp((h - A.h) / (B.h - A.h), 0, 1);
                let sun = lerp3(A.sun, B.sun, t), sky = lerp3(A.sky, B.sky, t), gnd = lerp3(A.gnd, B.gnd, t), top = lerp3(A.top, B.top, t), hor = lerp3(A.hor, B.hor, t);
                let si = A.si + (B.si - A.si) * t;
                const target = weather === 'snow' || weather === 'rain' ? 1 : 0;
                this.env.overcast += (target - this.env.overcast) * 0.02;
                const oc = this.env.overcast;
                const grayize = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return [U.lerp(c[0], l * 0.95, k), U.lerp(c[1], l, k), U.lerp(c[2], l * 1.08, k)]; };
                top = grayize(top, oc * 0.85); hor = grayize(hor, oc * 0.8); sky = grayize(sky, oc * 0.4);
                top = top.map((v) => v * (1 - oc * 0.15)); hor = hor.map((v) => v * (1 - oc * 0.1));
                si *= 1 - oc * 0.6;
                const moonDir = new THREE.Vector3(-0.4, 0.55, -0.6).normalize();
                const lightDir = moonDir.clone().lerp(sunDir, U.smooth(-0.08, 0.03, h)).normalize();
                const night = Math.max(U.smooth(0.07, -0.1, h), oc * U.smooth(0.25, 0.02, h) * 0.7);
                this.env.night = night; this.env.sunH = h;

                uni.uSunDir.value.copy(lightDir);
                uni.uSunCol.value.setRGB(sun[0] * si, sun[1] * si, sun[2] * si);
                uni.uSkyAmb.value.setRGB(sky[0], sky[1], sky[2]);
                uni.uGndAmb.value.setRGB(gnd[0], gnd[1], gnd[2]);
                uni.uSkyTop.value.setRGB(top[0], top[1], top[2]);
                uni.uSkyHor.value.setRGB(hor[0], hor[1], hor[2]);
                const fog = lerp3(hor, top, 0.18);
                uni.uFogCol.value.setRGB(fog[0], fog[1], fog[2]);
                const CF = MT.CFG;
                const fd = night > 0.5 ? CF.fogNight : CF.fogDay;
                const qf = this.quality === 'low' ? 0.72 : 1;
                const fn = U.lerp(fd[0], CF.fogSnow[0], oc) * qf, ff = U.lerp(fd[1], CF.fogSnow[1], oc) * qf;
                uni.uFogNear.value = fn; uni.uFogFar.value = ff;
                uni.uNight.value = night;
                uni.uSnow.value = snowCover;
                uni.uWet.value = weather === 'rain' ? oc : 0;
                this.sky.material.uniforms.uSunDir.value.copy(sunDir);
                this.sky.material.uniforms.uOvercast.value = oc;

                this.hemi.color.setRGB(sky[0], sky[1], sky[2]);
                this.hemi.groundColor.setRGB(gnd[0], gnd[1], gnd[2]);
                this.sun.color.setRGB(sun[0] * si, sun[1] * si, sun[2] * si);
                this.scene.fog.color.copy(uni.uFogCol.value);
                this.scene.fog.near = fn; this.scene.fog.far = ff;
                if (camera) {
                    this.sun.position.copy(camera.position).addScaledVector(lightDir, 200);
                    this.sun.target.position.copy(camera.position);
                }
                this.lights.glowMat.opacity = night * 0.95;
                if (this.landmarks) this.landmarks.setNight(night);
            },

            setWeather(weather, camPos, time) {
                const m = this.precipMat.uniforms;
                const show = weather === 'snow' || weather === 'rain';
                this.precip.visible = show && this.env.overcast > 0.15;
                m.uRain.value = weather === 'rain' ? 1 : 0;
                m.uSpeed.value = weather === 'rain' ? 26 : 2.6;
                m.uSize.value = weather === 'rain' ? 2.4 : 1.25;
                m.uColor.value.setRGB(weather === 'rain' ? 0.75 : 1, weather === 'rain' ? 0.8 : 1, weather === 'rain' ? 0.9 : 1);
                m.uOpacity.value = (weather === 'rain' ? 0.45 : 0.9) * U.clamp(this.env.overcast, 0, 1);
                m.uCam.value.copy(camPos);
                m.uTime.value = time;
            },

            update(dt, camera, time) {
                const uni = MT.Shaders.uniforms;
                uni.uTime.value = time;
                this.sky.position.copy(camera.position);
                const lift = MT.Terrain.lastLift || 0;
                if (lift) { camera.position.y += lift; camera.updateMatrixWorld(); }
                this.projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
                if (lift) { camera.position.y -= lift; camera.updateMatrixWorld(); }
                this.frustum.setFromProjectionMatrix(this.projView);
                const far = uni.uFogFar.value + 200;
                const cp = camera.position;
                for (const c of this.culls) {
                    const d = Math.hypot(c.sphere.center.x - cp.x, c.sphere.center.z - cp.z) - c.sphere.radius;
                    c.mesh.visible = d < far * (c.far || 1) && this.frustum.intersectsSphere(c.sphere);
                }
                if (this.landmarks) this.landmarks.update(dt, time);
            }
        }
    };
})();
