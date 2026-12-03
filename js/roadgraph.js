// ============================================================================
// ROADGRAPH.JS – Vägnätet som graf: korsningar, GPS-rutter och trafik
// ============================================================================
(function () {
    const U = MT.util;

    MT.RoadGraph = {
        build(roads) {
            const EXT = 14, MERGE = 10;
            const nodes = [];
            const alias = [];
            const resolve = (id) => { while (alias[id] !== id) id = alias[id]; return id; };
            const nodeAt = (x, y) => {
                for (const n of nodes) if (alias[n.id] === n.id && Math.hypot(n.x - x, n.y - y) < MERGE) return n;
                const n = { id: nodes.length, x, y, edges: [] };
                nodes.push(n); alias.push(n.id);
                return n;
            };

            const lines = roads.map((r, ri) => {
                const pts = r.pts.map((p) => ({ x: p[0], y: p[1] }));
                const cum = [0];
                for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
                const closed = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1;
                return { r, ri, pts, cum, L: cum[cum.length - 1], closed, splits: [] };
            });

            const segsOf = (line, ext) => {
                const out = [];
                for (let i = 1; i < line.pts.length; i++) {
                    const a = { ...line.pts[i - 1] }, b = { ...line.pts[i] };
                    const s0 = line.cum[i - 1], L = line.cum[i] - s0;
                    const dx = (b.x - a.x) / L, dy = (b.y - a.y) / L;
                    let ea = 0, eb = 0;
                    if (ext && !line.closed && i === 1) { a.x -= dx * EXT; a.y -= dy * EXT; ea = EXT; }
                    if (ext && !line.closed && i === line.pts.length - 1) { b.x += dx * EXT; b.y += dy * EXT; eb = EXT; }
                    out.push({ a, b, s0: s0 - ea, len: L + ea + eb });
                }
                return out;
            };

            const inter = (s1, s2) => {
                const d1x = s1.b.x - s1.a.x, d1y = s1.b.y - s1.a.y, d2x = s2.b.x - s2.a.x, d2y = s2.b.y - s2.a.y;
                const den = d1x * d2y - d1y * d2x;
                if (Math.abs(den) < 1e-9) return null;
                const ex = s2.a.x - s1.a.x, ey = s2.a.y - s1.a.y;
                const t = (ex * d2y - ey * d2x) / den, u = (ex * d1y - ey * d1x) / den;
                if (t < 0 || t > 1 || u < 0 || u > 1) return null;
                return { x: s1.a.x + d1x * t, y: s1.a.y + d1y * t, t, u };
            };

            // Korsningar mellan olika gator
            const segCache = lines.map((l) => segsOf(l, true));
            for (let i = 0; i < lines.length; i++) {
                for (let j = i + 1; j < lines.length; j++) {
                    for (const s1 of segCache[i]) for (const s2 of segCache[j]) {
                        const p = inter(s1, s2);
                        if (!p) continue;
                        const n = nodeAt(p.x, p.y);
                        lines[i].splits.push({ s: U.clamp(s1.s0 + p.t * s1.len, 0, lines[i].L), node: n.id });
                        lines[j].splits.push({ s: U.clamp(s2.s0 + p.u * s2.len, 0, lines[j].L), node: n.id });
                    }
                }
            }

            // Ändpunkter som nästan når en annan gata (T-korsning)
            for (const line of lines) {
                if (line.closed) continue;
                for (const end of [0, 1]) {
                    const s = end === 0 ? 0 : line.L;
                    if (line.splits.some((sp) => Math.abs(sp.s - s) < 3)) continue;
                    const p = end === 0 ? line.pts[0] : line.pts[line.pts.length - 1];
                    let best = null;
                    for (const other of lines) {
                        if (other === line) continue;
                        for (let k = 1; k < other.pts.length; k++) {
                            const a = other.pts[k - 1], b = other.pts[k];
                            const q = U.segDist(p.x, p.y, a.x, a.y, b.x, b.y);
                            if (q.d < 15 && (!best || q.d < best.d)) best = { d: q.d, x: q.x, y: q.y, other, s: other.cum[k - 1] + q.t * (other.cum[k] - other.cum[k - 1]) };
                        }
                    }
                    if (best) {
                        const n = nodeAt(best.x, best.y);
                        best.other.splits.push({ s: best.s, node: n.id });
                        line.splits.push({ s, node: n.id });
                    }
                }
            }

            // Alltid noder i ändarna
            for (const line of lines) {
                for (const end of [0, 1]) {
                    const s = end === 0 ? 0 : line.L;
                    if (line.splits.some((sp) => Math.abs(sp.s - s) < 2)) continue;
                    const p = end === 0 ? line.pts[0] : line.pts[line.pts.length - 1];
                    line.splits.push({ s, node: nodeAt(p.x, p.y).id });
                }
            }

            // Sortera och slå ihop nästan dubbla splitpunkter
            for (const line of lines) {
                line.splits.sort((a, b) => a.s - b.s);
                const out = [];
                for (const sp of line.splits) {
                    const last = out[out.length - 1];
                    if (last && sp.s - last.s < 2) {
                        const a = resolve(last.node), b = resolve(sp.node);
                        if (a !== b) alias[b] = a;
                        continue;
                    }
                    out.push(sp);
                }
                line.splits = out;
            }

            // Bygg kanter
            const edges = [];
            const pointAtLine = (line, s) => {
                for (let i = 1; i < line.pts.length; i++) {
                    if (s <= line.cum[i] || i === line.pts.length - 1) {
                        const t = U.clamp((s - line.cum[i - 1]) / (line.cum[i] - line.cum[i - 1] || 1), 0, 1);
                        const a = line.pts[i - 1], b = line.pts[i];
                        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
                    }
                }
                return { ...line.pts[line.pts.length - 1] };
            };
            const lineJunctions = lines.map(() => []);
            for (const line of lines) {
                for (let k = 1; k < line.splits.length; k++) {
                    const A = line.splits[k - 1], B = line.splits[k];
                    const na = nodes[resolve(A.node)], nb = nodes[resolve(B.node)];
                    if (na === nb && B.s - A.s < 30) continue;
                    const pts = [{ x: na.x, y: na.y }];
                    for (let i = 1; i < line.pts.length - 1; i++) if (line.cum[i] > A.s + 1 && line.cum[i] < B.s - 1) pts.push({ ...line.pts[i] });
                    if (line.closed) { /* hörnpunkter finns redan */ }
                    pts.push({ x: nb.x, y: nb.y });
                    if (pts.length === 2 && line.pts.length > 2) {
                        const mid = pointAtLine(line, (A.s + B.s) / 2);
                        if (Math.hypot(mid.x - (na.x + nb.x) / 2, mid.y - (na.y + nb.y) / 2) > 3) pts.splice(1, 0, mid);
                    }
                    const e = { id: edges.length, a: na.id, b: nb.id, pts, len: U.polyLen(pts), w: line.r.w, name: line.r.name, road: line.ri };
                    edges.push(e);
                    na.edges.push({ e, to: nb.id, dir: 1 });
                    nb.edges.push({ e, to: na.id, dir: -1 });
                }
            }
            for (const line of lines) {
                for (const sp of line.splits) {
                    const n = nodes[resolve(sp.node)];
                    if (n.edges.length >= 3 || (n.edges.length === 2 && new Set(n.edges.map((x) => x.e.road)).size > 1)) {
                        const R = Math.max(...n.edges.map((x) => x.e.w)) / 2 + 1.5;
                        lineJunctions[line.ri].push({ s: sp.s, R });
                    }
                }
            }

            const liveNodes = nodes.filter((n) => alias[n.id] === n.id);

            const G = {
                nodes, edges, lineJunctions, liveNodes,

                nearest(x, y, filter) {
                    let best = null;
                    for (const e of edges) {
                        if (filter && !filter(e)) continue;
                        let acc = 0;
                        for (let i = 1; i < e.pts.length; i++) {
                            const a = e.pts[i - 1], b = e.pts[i];
                            const q = U.segDist(x, y, a.x, a.y, b.x, b.y);
                            const L = Math.hypot(b.x - a.x, b.y - a.y);
                            if (!best || q.d < best.d) best = { d: q.d, x: q.x, y: q.y, edge: e, s: acc + q.t * L, dx: (b.x - a.x) / (L || 1), dy: (b.y - a.y) / (L || 1) };
                            acc += L;
                        }
                    }
                    return best;
                },

                // Punkt på kant e vid sträcka s (räknat i färdriktningen dir)
                pointOn(e, s, dir) {
                    const ss = dir === 1 ? s : e.len - s;
                    const p = U.pointAlong(e.pts, U.clamp(ss, 0, e.len));
                    if (dir === -1) { p.dx = -p.dx; p.dy = -p.dy; }
                    return p;
                },

                subpath(e, s0, s1) {
                    const out = [];
                    const fwd = s1 >= s0;
                    const a = Math.min(s0, s1), b = Math.max(s0, s1);
                    out.push(U.pointAlong(e.pts, a));
                    let acc = 0;
                    for (let i = 1; i < e.pts.length; i++) {
                        acc += Math.hypot(e.pts[i].x - e.pts[i - 1].x, e.pts[i].y - e.pts[i - 1].y);
                        if (acc > a + 0.5 && acc < b - 0.5) out.push({ x: e.pts[i].x, y: e.pts[i].y });
                    }
                    out.push(U.pointAlong(e.pts, b));
                    const pts = out.map((p) => ({ x: p.x, y: p.y }));
                    return fwd ? pts : pts.reverse();
                },

                route(fx, fy, tx, ty) {
                    const A = this.nearest(fx, fy), B = this.nearest(tx, ty);
                    if (!A || !B) return null;
                    if (A.edge === B.edge) {
                        const pts = this.subpath(A.edge, A.s, B.s);
                        return { pts, len: Math.abs(B.s - A.s) + A.d + B.d };
                    }
                    const n = nodes.length;
                    const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), prevE = new Array(n), done = new Uint8Array(n);
                    const ea = A.edge;
                    dist[ea.a] = A.s; dist[ea.b] = Math.min(dist[ea.b], ea.len - A.s);
                    for (;;) {
                        let u = -1, bd = Infinity;
                        for (const nd of liveNodes) if (!done[nd.id] && dist[nd.id] < bd) { bd = dist[nd.id]; u = nd.id; }
                        if (u < 0) break;
                        done[u] = 1;
                        if (done[B.edge.a] && done[B.edge.b]) break;
                        for (const ad of nodes[u].edges) {
                            const v = ad.to, nd = dist[u] + ad.e.len;
                            if (nd < dist[v]) { dist[v] = nd; prev[v] = u; prevE[v] = ad; }
                        }
                    }
                    const eb = B.edge;
                    const c1 = dist[eb.a] + B.s, c2 = dist[eb.b] + (eb.len - B.s);
                    if (!isFinite(c1) && !isFinite(c2)) return null;
                    const endNode = c1 <= c2 ? eb.a : eb.b;
                    const chain = [];
                    let cur = endNode;
                    while (prev[cur] !== -1) { chain.push(prevE[cur]); cur = prev[cur]; }
                    chain.reverse();
                    const startNode = cur;
                    let pts = this.subpath(ea, A.s, startNode === ea.a ? 0 : ea.len);
                    for (const ad of chain) {
                        const seg = ad.dir === 1 ? ad.e.pts.map((p) => ({ ...p })) : ad.e.pts.map((p) => ({ ...p })).reverse();
                        pts = pts.concat(seg.slice(1));
                    }
                    pts = pts.concat(this.subpath(eb, endNode === eb.a ? 0 : eb.len, B.s).slice(1));
                    return { pts, len: Math.min(c1, c2) + A.d + B.d };
                }
            };
            return G;
        }
    };
})();
