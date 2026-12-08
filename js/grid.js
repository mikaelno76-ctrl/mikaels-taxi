// ============================================================================
// GRID.JS – Gör om kartan till ett rutnät (4 x 4 m per ruta)
// Används för kollision, var husen får stå, träd, parker och vatten.
// ============================================================================
(function () {
    const U = MT.util;
    const T = (MT.T = { WATER: 0, LAND: 1, ROAD: 2, PARK: 3, BUILDING: 4, LANDMARK: 5, TREE: 6 });

    MT.Grid = {
        build(map) {
            const cs = 4;
            const GW = Math.ceil(map.W / cs), GH = Math.ceil(map.H / cs), N = GW * GH;
            const type = new Uint8Array(N);       // 0 = vatten
            const noBuild = new Uint8Array(N);
            const parkKind = new Uint8Array(N);   // 1 park, 2 skog, 3 fält
            const under = new Uint8Array(N);      // väg som går över vatten (bro)
            const waterDist = new Uint8Array(N);  // avstånd till vatten i rutor (max 60)
            const roadIdx = new Int16Array(N).fill(-1);

            const fillPoly = (pts, fn) => {
                for (let j = 0; j < GH; j++) {
                    const y = (j + 0.5) * cs;
                    const xs = [];
                    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
                        const xi = pts[i][0], yi = pts[i][1], xk = pts[k][0], yk = pts[k][1];
                        if (yi > y !== yk > y) xs.push(xi + ((y - yi) * (xk - xi)) / (yk - yi));
                    }
                    xs.sort((a, b) => a - b);
                    for (let q = 0; q + 1 < xs.length; q += 2) {
                        const i0 = Math.max(0, Math.ceil(xs[q] / cs - 0.5));
                        const i1 = Math.min(GW - 1, Math.floor(xs[q + 1] / cs - 0.5));
                        for (let i = i0; i <= i1; i++) fn(j * GW + i);
                    }
                }
            };

            // 1. Land
            for (const L of map.land) fillPoly(L.pts, (k) => (type[k] = T.LAND));
            // 2. Sjöar och åar – och holmar mitt i dem
            for (const L of map.lakes) fillPoly(L.pts, (k) => (type[k] = T.WATER));
            for (const L of map.islands || []) fillPoly(L.pts, (k) => (type[k] = T.LAND));
            // Vattenmask (4 m-rutor, från OpenStreetMap och höjddata)
            if (map.waterMask) {
                const M = MT.Grid.mask(map.waterMask);
                const oi = Math.round(-M.x0 / cs), oj = Math.round(-M.y0 / cs);
                for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
                    const mi = i + oi, mj = j + oj;
                    if (mi >= 0 && mj >= 0 && mi < M.w && mj < M.h && M.data[mj * M.w + mi]) type[j * GW + i] = T.WATER;
                }
            }
            // 3. Parker (plaza = stenlagt torg eller parkering, utan träd)
            for (const P of map.parks) {
                const kind = P.forest ? 2 : P.field ? 3 : P.plaza ? 4 : 1;
                fillPoly(P.pts, (k) => {
                    if (type[k] === T.LAND) { type[k] = T.PARK; parkKind[k] = kind; }
                });
            }

            // 4. Avstånd till vatten (BFS)
            {
                waterDist.fill(255);
                const q = new Int32Array(N);
                let qh = 0, qt = 0;
                for (let k = 0; k < N; k++) if (type[k] === T.WATER) { waterDist[k] = 0; q[qt++] = k; }
                while (qh < qt) {
                    const k = q[qh++];
                    const d = waterDist[k];
                    if (d >= 60) continue;
                    const i = k % GW, j = (k / GW) | 0;
                    const nb = [i > 0 ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, j > 0 ? k - GW : -1, j < GH - 1 ? k + GW : -1];
                    for (const n of nb) if (n >= 0 && waterDist[n] > d + 1) { waterDist[n] = d + 1; q[qt++] = n; }
                }
                for (let k = 0; k < N; k++) if (type[k] !== T.WATER && waterDist[k] <= 3) noBuild[k] = 1; // kajpromenad
            }

            // 5. Vägar (inkl. trottoarer)
            const SIDEWALK = 5;
            map.roads.forEach((r, ri) => {
                const hw = r.w / 2;
                for (let s = 1; s < r.pts.length; s++) {
                    const [ax, ay] = r.pts[s - 1], [bx, by] = r.pts[s];
                    const pad = hw + SIDEWALK;
                    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad) / cs)), i1 = Math.min(GW - 1, Math.ceil((Math.max(ax, bx) + pad) / cs));
                    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - pad) / cs)), j1 = Math.min(GH - 1, Math.ceil((Math.max(ay, by) + pad) / cs));
                    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
                        const k = j * GW + i;
                        const d = U.segDist((i + 0.5) * cs, (j + 0.5) * cs, ax, ay, bx, by).d;
                        if (d < hw) {
                            if (type[k] === T.WATER) under[k] = 1;
                            type[k] = T.ROAD; roadIdx[k] = ri; noBuild[k] = 1;
                        } else if (d < pad && type[k] !== T.WATER && type[k] !== T.ROAD) {
                            noBuild[k] = 1;
                        }
                    }
                }
            });

            // Smala remsor mellan gata och vatten blir kajpromenad (inga hus)
            {
                const roadDist = new Uint8Array(N).fill(255);
                const q = new Int32Array(N);
                let qh = 0, qt = 0;
                for (let k = 0; k < N; k++) if (type[k] === T.ROAD) { roadDist[k] = 0; q[qt++] = k; }
                while (qh < qt) {
                    const k = q[qh++];
                    const d = roadDist[k];
                    if (d >= 12) continue;
                    const i = k % GW, j = (k / GW) | 0;
                    const nb = [i > 0 ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, j > 0 ? k - GW : -1, j < GH - 1 ? k + GW : -1];
                    for (const n of nb) if (n >= 0 && roadDist[n] > d + 1) { roadDist[n] = d + 1; q[qt++] = n; }
                }
                for (let k = 0; k < N; k++) {
                    if (type[k] === T.WATER || type[k] === T.ROAD) continue;
                    if (waterDist[k] <= 9 && roadDist[k] <= 9 && waterDist[k] + roadDist[k] <= 12) noBuild[k] = 1;
                }
            }

            // Glesbygd: mark långt från gatorna blir skog (husen står längs gatorna)
            if (map.forestFar) {
                const far = Math.ceil(map.forestFar / cs), dist = new Uint8Array(N).fill(255), q = new Int32Array(N);
                let qh = 0, qt = 0;
                for (let k = 0; k < N; k++) if (type[k] === T.ROAD) { dist[k] = 0; q[qt++] = k; }
                while (qh < qt) {
                    const k = q[qh++], d = dist[k];
                    if (d > far) continue;
                    const i = k % GW, j = (k / GW) | 0;
                    const nb = [i > 0 ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, j > 0 ? k - GW : -1, j < GH - 1 ? k + GW : -1];
                    for (const n of nb) if (n >= 0 && dist[n] > d + 1) { dist[n] = d + 1; q[qt++] = n; }
                }
                for (let k = 0; k < N; k++) if (type[k] === T.LAND && dist[k] > far) { type[k] = T.PARK; parkKind[k] = 2; }
            }

            const idx = (x, y) => {
                const i = Math.floor(x / cs), j = Math.floor(y / cs);
                if (i < 0 || j < 0 || i >= GW || j >= GH) return -1;
                return j * GW + i;
            };
            const markRect = (x0, y0, x1, y1, fn) => {
                const i0 = Math.max(0, Math.floor(x0 / cs)), i1 = Math.min(GW - 1, Math.floor((x1 - 0.01) / cs));
                const j0 = Math.max(0, Math.floor(y0 / cs)), j1 = Math.min(GH - 1, Math.floor((y1 - 0.01) / cs));
                for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * GW + i);
            };
            const markCircle = (cx, cy, r, fn) => {
                markRect(cx - r, cy - r, cx + r, cy + r, (k) => {
                    const i = k % GW, j = (k / GW) | 0;
                    if (Math.hypot((i + 0.5) * cs - cx, (j + 0.5) * cs - cy) <= r) fn(k);
                });
            };

            // Närmaste punkt på någon väg
            // närmaste gata: vägbitarna sorteras i 100 m-rutor så att sökningen går fort även i en stor stad
            const SEGC = 100, segBuckets = new Map();
            map.roads.forEach((r) => {
                for (let s = 1; s < r.pts.length; s++) {
                    const [ax, ay] = r.pts[s - 1], [bx, by] = r.pts[s];
                    const i0 = Math.floor(Math.min(ax, bx) / SEGC), i1 = Math.floor(Math.max(ax, bx) / SEGC);
                    const j0 = Math.floor(Math.min(ay, by) / SEGC), j1 = Math.floor(Math.max(ay, by) / SEGC);
                    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
                        const k = i + ',' + j;
                        if (!segBuckets.has(k)) segBuckets.set(k, []);
                        segBuckets.get(k).push([r, ax, ay, bx, by]);
                    }
                }
            });
            const nearestRoad = (x, y) => {
                let best = null;
                const ci = Math.floor(x / SEGC), cj = Math.floor(y / SEGC);
                for (let ring = 0; ring < 60; ring++) {
                    for (let i = ci - ring; i <= ci + ring; i++) for (let j = cj - ring; j <= cj + ring; j++) {
                        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue;
                        for (const [r, ax, ay, bx, by] of segBuckets.get(i + ',' + j) || []) {
                            const q = U.segDist(x, y, ax, ay, bx, by);
                            if (!best || q.d < best.d) {
                                const L = Math.hypot(bx - ax, by - ay) || 1;
                                best = { d: q.d, x: q.x, y: q.y, dx: (bx - ax) / L, dy: (by - ay) / L, w: r.w, road: r };
                            }
                        }
                    }
                    if (best && best.d < ring * SEGC) break;
                }
                return best;
            };

            // 6. Landmärken
            for (const L of map.landmarks) {
                markRect(L.x - L.w / 2, L.y - L.d / 2, L.x + L.w / 2, L.y + L.d / 2, (k) => {
                    noBuild[k] = 1;
                    if (type[k] !== T.ROAD && type[k] !== T.WATER) type[k] = T.LANDMARK;
                });
                // fri yta mellan fasaden och gatan (inga hus som skymmer skylten)
                if (L.front && L.apron) {
                    const [fx, fy] = L.front, a = L.apron, x0 = L.x - L.w / 2, y0 = L.y - L.d / 2, x1 = L.x + L.w / 2, y1 = L.y + L.d / 2;
                    const r = fx > 0 ? [x1, y0 - 4, x1 + a, y1 + 4] : fx < 0 ? [x0 - a, y0 - 4, x0, y1 + 4] : fy > 0 ? [x0 - 4, y1, x1 + 4, y1 + a] : [x0 - 4, y0 - a, x1 + 4, y0];
                    markRect(r[0], r[1], r[2], r[3], (k) => { if (type[k] === T.LAND || type[k] === T.PARK) { noBuild[k] = Math.max(noBuild[k], 1); if (type[k] === T.PARK && parkKind[k] === 2) type[k] = T.LAND; } });
                }
            }

            // 7. Hållplatser: lägg dem på trottoaren bredvid närmaste gata
            for (const s of map.stops) {
                const n = nearestRoad(s.x, s.y);
                let nx = s.x - n.x, ny = s.y - n.y;
                const L = Math.hypot(nx, ny);
                if (L < 0.5) { nx = -n.dy; ny = n.dx; } else { nx /= L; ny /= L; }
                s.road = { x: n.x, y: n.y, dx: n.dx, dy: n.dy, w: n.w };
                // i stan med riktiga hus står kunden vid trottoarkanten (husen går ända fram)
                const off = map.footprints ? n.w / 2 - 0.4 : n.w / 2 + 2.6;
                s.px = n.x + nx * off;
                s.py = n.y + ny * off;
                s.side = { x: nx, y: ny };
                markCircle(s.px, s.py, 7, (k) => { noBuild[k] = 2; if (type[k] === T.PARK) type[k] = T.LAND; });
            }

            // 8. Superchargers: platta bredvid gatan
            for (const c of map.chargers) {
                const n = nearestRoad(c.x, c.y);
                let nx = c.x - n.x, ny = c.y - n.y;
                const L = Math.hypot(nx, ny) || 1;
                nx /= L; ny /= L;
                c.cx = n.x + nx * (n.w / 2 + 15);
                c.cy = n.y + ny * (n.w / 2 + 15);
                c.dir = { x: n.dx, y: n.dy };
                c.normal = { x: nx, y: ny };
                markCircle(c.cx, c.cy, 21, (k) => {
                    noBuild[k] = 2;
                    if (type[k] === T.PARK) type[k] = T.LAND;
                    if (type[k] === T.WATER) { /* låt vatten vara */ }
                });
                // infart mot gatan
                for (let t = 0; t <= 16; t += 2) markCircle(c.cx - nx * t, c.cy - ny * t, 9, (k) => { noBuild[k] = 2; if (type[k] === T.PARK) type[k] = T.LAND; });
            }

            // 8b. Riktiga hus (fotavtryck från OpenStreetMap) – ersätter de påhittade husen
            const foot = [], footIdx = (map.footprints || map.photoHouses) ? new Int32Array(N).fill(-1) : null;
            if (map.footprints) {
                const lms = map.landmarks.map((L) => [L.x - L.w / 2 - 6, L.y - L.d / 2 - 6, L.x + L.w / 2 + 6, L.y + L.d / 2 + 6]);
                const pads = map.chargers.map((c) => [c.cx, c.cy]);
                for (let src = 0; src < map.footprints.length; src++) {
                    const f = map.footprints[src];
                    const pts = [];
                    for (let q = 2; q + 1 < f.length; q += 2) pts.push([f[q], f[q + 1]]);
                    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
                    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
                    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
                    if (lms.some((r) => cx > r[0] && cx < r[2] && cy > r[1] && cy < r[3])) continue;
                    if (pads.some(([px, py]) => px > x0 - 22 && px < x1 + 22 && py > y0 - 22 && py < y1 + 22 && U.pointInPoly(px, py, pts) || Math.hypot(px - cx, py - cy) < 24)) continue;
                    const n = foot.length;
                    foot.push({ pts, h: f[0], kind: f[1], x: x0, y: y0, w: x1 - x0, d: y1 - y0, cx, cy, src, photo: map.facades && map.facades[src] });
                    fillPoly(pts, (k) => {
                        if (type[k] === T.ROAD || type[k] === T.WATER || type[k] === T.LANDMARK) return;
                        type[k] = T.BUILDING; noBuild[k] = 1; footIdx[k] = n;
                    });
                }
            }
            // 8c. Hus som bara finns på gatubilderna (orter utan husritningar i kartan): vridna rektanglar
            if (map.photoHouses) {
                const lms = map.landmarks.map((L) => [L.x - L.w / 2 - 4, L.y - L.d / 2 - 4, L.x + L.w / 2 + 4, L.y + L.d / 2 + 4]);
                for (const o of map.photoHouses) {
                    const pts = o.pts;
                    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
                    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
                    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
                    if (lms.some((r) => cx > r[0] && cx < r[2] && cy > r[1] && cy < r[3])) continue;
                    const n = foot.length;
                    foot.push({ pts, h: o.h, kind: 0, x: x0, y: y0, w: x1 - x0, d: y1 - y0, cx, cy, src: -1, photo: o });
                    fillPoly(pts, (k) => {
                        if (type[k] === T.ROAD || type[k] === T.WATER || type[k] === T.LANDMARK) return;
                        type[k] = T.BUILDING; noBuild[k] = 1; footIdx[k] = n;
                    });
                }
            }

            const fallback = map.districts.find((d) => d.id === map.fallbackDistrict) || map.districts[0];
            const districtAt = (x, y) => {
                for (const d of map.districts) {
                    const r = d.rect;
                    if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return d;
                }
                return fallback;
            };

            // 9. Höga torn
            const buildings = [];
            const rng = U.rng(20161217);
            for (const t of map.towers) {
                const x0 = t.x - t.w / 2, y0 = t.y - t.d / 2;
                markRect(x0, y0, x0 + t.w, y0 + t.d, (k) => { if (type[k] !== T.ROAD && type[k] !== T.WATER) { type[k] = T.BUILDING; noBuild[k] = 1; } });
                buildings.push({ x: x0, y: y0, w: t.w, d: t.d, h: t.h, col: t.col, roof: '#3b3f45', style: 1, pitched: 0 });
            }

            // 10. Vanliga hus – girig packning i varje kvarter
            const used = new Uint8Array(N);
            const trees = [];
            const free = (k) => type[k] === T.LAND && !noBuild[k] && !used[k];
            for (let j = 0; j < GH; j++) {
                for (let i = 0; i < GW; i++) {
                    const k = j * GW + i;
                    if (map.footprints || !free(k)) continue;
                    const x = (i + 0.5) * cs, y = (j + 0.5) * cs;
                    const D = districtAt(x, y);
                    let fw = U.randInt(rng, D.fp[0], D.fp[1]), fd = U.randInt(rng, D.fp[0], D.fp[1]);
                    const fits = (w, d) => {
                        if (i + w > GW || j + d > GH) return false;
                        for (let jj = j; jj < j + d; jj++) for (let ii = i; ii < i + w; ii++) if (!free(jj * GW + ii)) return false;
                        return true;
                    };
                    while (fw > 1 || fd > 1) {
                        if (fits(fw, fd)) break;
                        if (fw >= fd && fw > 1) fw--; else fd--;
                    }
                    if (fw < 2 || fd < 2 || !fits(fw, fd)) { used[k] = 1; continue; }
                    for (let jj = j; jj < j + fd; jj++) for (let ii = i; ii < i + fw; ii++) used[jj * GW + ii] = 1;

                    const bx = i * cs, by = j * cs, bw = fw * cs, bd = fd * cs;
                    if (rng() > D.density) {
                        // gård / trädgård
                        if (rng() < 0.7) {
                            const tx = bx + bw / 2 + (rng() - 0.5) * bw * 0.5, ty = by + bd / 2 + (rng() - 0.5) * bd * 0.5;
                            trees.push({ x: tx, y: ty, s: U.randRange(rng, 0.8, 1.25), kind: rng() < 0.35 ? 1 : 0 });
                            const tk = idx(tx, ty);
                            if (tk >= 0) type[tk] = T.TREE;
                        }
                        continue;
                    }
                    let h = U.randRange(rng, D.h[0], D.h[1]);
                    let style = 0;
                    if (D.modern && rng() < D.modern) { style = 1; if (rng() < 0.18) h *= U.randRange(rng, 1.4, 2.1); }
                    else if (rng() < 0.25) style = 2;
                    const col = new THREE.Color(U.pick(rng, D.cols));
                    col.offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.06);
                    const pitched = style !== 1 && h < 30 && rng() < D.pitched;
                    for (let jj = j; jj < j + fd; jj++) for (let ii = i; ii < i + fw; ii++) type[jj * GW + ii] = T.BUILDING;
                    buildings.push({ x: bx, y: by, w: bw, d: bd, h, col: '#' + col.getHexString(), roof: U.pick(rng, D.roofs), style, pitched: pitched ? U.clamp(Math.min(bw, bd) * 0.38, 3, 7.5) : 0 });
                }
            }

            // 11. Träd i parker och skogar
            for (let j = 0; j < GH; j++) {
                for (let i = 0; i < GW; i++) {
                    const k = j * GW + i;
                    if (type[k] !== T.PARK || noBuild[k]) continue;
                    const pk = parkKind[k];
                    const p = pk === 2 ? 0.05 : pk === 3 ? 0.004 : pk === 4 ? 0 : 0.026;
                    if (rng() > p) continue;
                    const x = (i + rng()) * cs, y = (j + rng()) * cs;
                    trees.push({ x, y, s: U.randRange(rng, 0.8, pk === 2 ? 1.5 : 1.3), kind: rng() < (pk === 2 ? 0.6 : 0.22) ? 1 : 0 });
                    type[k] = T.TREE;
                }
            }
            // Alléer
            for (const r of map.roads) {
                if (!r.trees) continue;
                for (let s = 1; s < r.pts.length; s++) {
                    const [ax, ay] = r.pts[s - 1], [bx, by] = r.pts[s];
                    const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
                    for (let t = 8; t < L - 8; t += 15) {
                        for (const side of [-1, 1]) {
                            const off = r.w / 2 + 2.4;
                            const x = ax + dx * t - dy * off * side, y = ay + dy * t + dx * off * side;
                            const k = idx(x, y);
                            if (k < 0 || noBuild[k] === 2 || (type[k] !== T.LAND && type[k] !== T.PARK)) continue;
                            trees.push({ x, y, s: U.randRange(rng, 0.85, 1.1), kind: 0, avenue: true });
                            type[k] = T.TREE;
                        }
                    }
                }
            }

            const G = {
                cs, GW, GH, type, noBuild, parkKind, under, waterDist, roadIdx, buildings, trees, foot, footIdx,
                idx, districtAt, nearestRoad,
                typeAt(x, y) { const k = idx(x, y); return k < 0 ? -1 : type[k]; },
                blocked(x, y) {
                    const k = idx(x, y);
                    if (k < 0) return true;
                    const t = type[k];
                    return t === T.WATER || t === T.BUILDING || t === T.LANDMARK || t === T.TREE;
                },
                isRoad(x, y) { const k = idx(x, y); return k >= 0 && type[k] === T.ROAD; },
                overWater(x, y) { const k = idx(x, y); return k >= 0 && under[k] === 1; },
                waterNear(x, y) { const k = idx(x, y); return k < 0 ? 0 : waterDist[k] * cs; }
            };
            return G;
        },

        // Avkodar en vattenmask: rad för rad, längder som växlar land/vatten
        mask(m) {
            if (m._data) return m._data;
            const bin = atob(m.b64), runs = new Uint16Array(bin.length / 2);
            for (let k = 0; k < runs.length; k++) runs[k] = bin.charCodeAt(2 * k) | (bin.charCodeAt(2 * k + 1) << 8);
            const data = new Uint8Array(m.w * m.h);
            let p = 0;
            for (let j = 0; j < m.h; j++) {
                const n = runs[p++];
                let x = 0, wet = 0;
                for (let r = 0; r < n; r++) { const L = runs[p++]; if (wet) data.fill(1, j * m.w + x, j * m.w + x + L); x += L; wet ^= 1; }
            }
            m._data = { x0: m.x0, y0: m.y0, cell: m.cell, w: m.w, h: m.h, data };
            return m._data;
        },
        maskAt(m, x, y) {
            const M = MT.Grid.mask(m), i = Math.floor((x - M.x0) / M.cell), j = Math.floor((y - M.y0) / M.cell);
            return i >= 0 && j >= 0 && i < M.w && j < M.h ? M.data[j * M.w + i] : 0;
        }
    };
})();
