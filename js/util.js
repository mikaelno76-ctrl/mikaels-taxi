// ============================================================================
// UTIL.JS – Små hjälpfunktioner som alla andra filer använder
// ============================================================================
(function () {
    const U = (MT.util = {});

    U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    U.lerp = (a, b, t) => a + (b - a) * t;
    U.smooth = (e0, e1, x) => {
        const t = U.clamp((x - e0) / (e1 - e0), 0, 1);
        return t * t * (3 - 2 * t);
    };
    U.rng = function (seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    };
    U.pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
    U.randRange = (r, a, b) => a + (b - a) * r();
    U.randInt = (r, a, b) => Math.floor(a + (b - a + 1) * r());
    U.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

    U.angleDiff = (a, b) => {
        let d = b - a;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        return d;
    };

    // Avstånd från punkt till segment, med t (0..1) och närmaste punkt
    U.segDist = (px, py, ax, ay, bx, by) => {
        const dx = bx - ax, dy = by - ay;
        const l2 = dx * dx + dy * dy;
        let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const x = ax + dx * t, y = ay + dy * t;
        return { d: Math.hypot(px - x, py - y), t, x, y };
    };

    U.pointInPoly = (x, y, pts) => {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
            if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    };

    U.polyLen = (pts) => {
        let L = 0;
        for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        return L;
    };

    // Punkt på polylinje ({x,y}-punkter) vid sträcka s
    U.pointAlong = (pts, s) => {
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i];
            const L = Math.hypot(b.x - a.x, b.y - a.y);
            if (s <= L || i === pts.length - 1) {
                const t = L > 0 ? U.clamp(s / L, 0, 1) : 0;
                return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / (L || 1), dy: (b.y - a.y) / (L || 1) };
            }
            s -= L;
        }
        const p = pts[pts.length - 1];
        return { x: p.x, y: p.y, dx: 1, dy: 0 };
    };

    U.kr = (n) => Math.round(n).toLocaleString('sv-SE') + ' kr';
    U.km = (m) => (m / 1000).toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';
    U.clock = (h) => {
        h = ((h % 24) + 24) % 24;
        const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
        return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    };

    U.nextFrame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));

    // Canvas-textur med text (för skyltar)
    U.textTexture = (text, opts = {}) => {
        const c = document.createElement('canvas');
        const w = opts.w || 256, h = opts.h || 64;
        c.width = w; c.height = h;
        const g = c.getContext('2d');
        if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
        g.font = opts.font || 'bold 40px Barlow, Arial, sans-serif';
        g.fillStyle = opts.color || '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (opts.stroke) { g.lineWidth = opts.strokeWidth || 6; g.strokeStyle = opts.stroke; g.strokeText(text, w / 2, h / 2); }
        g.fillText(text, w / 2, h / 2);
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = 4;
        return t;
    };

    // Radiell glödtextur för ljus
    U.glowTexture = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,220,160,0.35)') => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, inner);
        gr.addColorStop(0.25, mid);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    };

    // Slå ihop geometrier (med vertexfärger) till en enda – färre draw calls
    U.mergeColored = (parts) => {
        // parts: [{geo, color, matrix}]
        let total = 0;
        const prepared = parts.map((p) => {
            let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
            if (p.matrix) g.applyMatrix4(p.matrix);
            total += g.attributes.position.count;
            return { g, color: new THREE.Color(p.color), emissive: p.emissive || 0 };
        });
        const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
        let o = 0;
        for (const p of prepared) {
            const pa = p.g.attributes.position.array, na = p.g.attributes.normal.array;
            pos.set(pa, o * 3);
            nor.set(na, o * 3);
            const n = p.g.attributes.position.count;
            for (let i = 0; i < n; i++) {
                col[(o + i) * 3] = p.color.r;
                col[(o + i) * 3 + 1] = p.color.g;
                col[(o + i) * 3 + 2] = p.color.b;
            }
            o += n;
            p.g.dispose();
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        out.setAttribute('color', new THREE.BufferAttribute(col, 3));
        out.computeBoundingSphere();
        return out;
    };

    U.m4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
        const m = new THREE.Matrix4();
        m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
        return m;
    };
})();
