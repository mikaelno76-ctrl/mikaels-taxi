// ============================================================================
// TERRAIN.JS – Backar och höjdskillnader
// En stad kan ha en höjdkarta (city.terrain). Spelet räknar då fortfarande
// som om marken vore platt, men allt som ritas lyfts upp eller ner till rätt
// höjd i shadern. Bilen, husen, träden, vägarna och vattnet följer därmed
// backarna, och fysiken får veta hur brant det är där bilen står.
// Höjderna lagras i centimeter relativt stadens nollpunkt (t.ex. torget).
// ============================================================================
(function () {
    const uni = MT.Shaders.uniforms;
    uni.uTerr = { value: null };
    uni.uTerrBox = { value: new THREE.Vector4(0, 0, 16, 0) };
    uni.uTerrSize = { value: new THREE.Vector2(1, 1) };
    uni.uTerrOn = { value: 0 };

    // Samma uträkning i JavaScript som i shadern (bilinjär mellan rutorna)
    const T = (MT.Terrain = {
        on: false, data: null, nx: 0, ny: 0, x0: 0, y0: 0, cell: 16,
        D(x, y) {
            if (!this.on) return 0;
            let gx = (x - this.x0) / this.cell, gy = (y - this.y0) / this.cell;
            gx = Math.min(Math.max(gx, 0), this.nx - 1.0001); gy = Math.min(Math.max(gy, 0), this.ny - 1.0001);
            const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, d = this.data, n = this.nx;
            const a = d[j * n + i], b = d[j * n + i + 1], c = d[(j + 1) * n + i], e = d[(j + 1) * n + i + 1];
            return (a + (b - a) * fx) * (1 - fy) + (c + (e - c) * fx) * fy;
        },
        // lutning (meter per meter) i riktningen (dx, dy)
        slope(x, y, dx, dy) { return (this.D(x + dx * 2, y + dy * 2) - this.D(x - dx * 2, y - dy * 2)) / 4; },
        normal(x, y) {
            const e = 3, hx = (this.D(x + e, y) - this.D(x - e, y)) / (2 * e), hy = (this.D(x, y + e) - this.D(x, y - e)) / (2 * e);
            const L = Math.hypot(hx, 1, hy);
            return [-hx / L, 1 / L, -hy / L];
        },

        // Läser in höjdkartan och plattar till marken under landmärken och laddplatser
        prepare(map, grid) {
            const src = MT.CITY.terrain;
            if (!src) return;
            const bin = atob(src.b64), raw = new Int16Array(bin.length / 2);
            for (let k = 0; k < raw.length; k++) raw[k] = (bin.charCodeAt(2 * k) | (bin.charCodeAt(2 * k + 1) << 8)) << 16 >> 16;
            const data = new Float32Array(raw.length);
            for (let k = 0; k < raw.length; k++) data[k] = raw[k] / 100;
            Object.assign(this, { on: true, data, nx: src.nx, ny: src.ny, x0: src.x0, y0: src.y0, cell: src.cell });
            const pads = [];
            for (const L of map.landmarks) if (!L.slope) pads.push({ x0: L.x - L.w / 2, y0: L.y - L.d / 2, x1: L.x + L.w / 2, y1: L.y + L.d / 2 });
            for (const c of map.chargers) if (c.cx != null) pads.push({ x0: c.cx - 21, y0: c.cy - 21, x1: c.cx + 21, y1: c.cy + 21 });
            for (const p of pads) this.flatten(p);
            this.upload();
        },
        flatten(p) {
            const IN = 10, BAND = 34, n = this.nx;
            let sum = 0, cnt = 0;
            for (let y = p.y0; y <= p.y1; y += 4) for (let x = p.x0; x <= p.x1; x += 4) { sum += this.D(x, y); cnt++; }
            const target = sum / Math.max(1, cnt);
            for (let j = 0; j < this.ny; j++) for (let i = 0; i < n; i++) {
                const x = this.x0 + i * this.cell, y = this.y0 + j * this.cell;
                const dx = Math.max(p.x0 - IN - x, 0, x - p.x1 - IN), dy = Math.max(p.y0 - IN - y, 0, y - p.y1 - IN);
                const d = Math.hypot(dx, dy);
                if (d >= BAND) continue;
                let t = d / BAND; t = t * t * (3 - 2 * t);
                const k = j * n + i;
                this.data[k] = target + (this.data[k] - target) * t;
            }
        },
        upload() {
            const n = this.nx * this.ny, px = new Uint8Array(n * 4);
            for (let k = 0; k < n; k++) {
                const v = Math.max(0, Math.min(65535, Math.round(this.data[k] * 100) + 32768));
                this.data[k] = (v - 32768) / 100;      // samma avrundning som shadern ser
                px[k * 4] = v & 255; px[k * 4 + 1] = v >> 8; px[k * 4 + 3] = 255;
            }
            const tex = new THREE.DataTexture(px, this.nx, this.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
            tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false;
            tex.needsUpdate = true;
            uni.uTerr.value = tex;
            uni.uTerrBox.value.set(this.x0, this.y0, this.cell, 0);
            uni.uTerrSize.value.set(this.nx, this.ny);
            uni.uTerrOn.value = 1;
        },

        // Fordon och andra stela saker lyfts som en helhet (lutning sätts i JS)
        rigid(obj) { obj.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) m.userData.tRigid = true; }); return obj; }
    });

    // ---------- Vanliga three.js-material får också backar ----------
    const GLSL = MT.Shaders.TERRAIN_GLSL;
    THREE.Material.prototype.onBeforeCompile = function (sh) {
        if (this.isShaderMaterial) return;
        sh.uniforms.uTerr = uni.uTerr; sh.uniforms.uTerrBox = uni.uTerrBox; sh.uniforms.uTerrSize = uni.uTerrSize; sh.uniforms.uTerrOn = uni.uTerrOn;
        let v = sh.vertexShader;
        v = v.replace('#include <project_vertex>', [
            'vec4 mvPosition = vec4( transformed, 1.0 );',
            'vec4 tOrg = vec4( 0.0, 0.0, 0.0, 1.0 );',
            '#ifdef USE_INSTANCING',
            '  mvPosition = instanceMatrix * mvPosition; tOrg = instanceMatrix * tOrg;',
            '#endif',
            'vec4 tW = modelMatrix * mvPosition; tOrg = modelMatrix * tOrg;',
            (this.userData.tRigid ? 'tW.y += terrH( tOrg.xz );' : '#ifdef USE_INSTANCING\n  tW.y += terrH( tOrg.xz );\n#else\n  tW.y += terrH( tW.xz );\n#endif'),
            'mvPosition = viewMatrix * tW;',
            'gl_Position = projectionMatrix * mvPosition;'
        ].join('\n'));
        v = v.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );',
            'vec4 tSO = modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); tSO.y += terrH( tSO.xz ); vec4 mvPosition = viewMatrix * tSO;');
        sh.vertexShader = GLSL + v;
    };
    THREE.Material.prototype.customProgramCacheKey = function () { return this.userData.tRigid ? 'terrR' : 'terr'; };

    // ---------- Synlighetstestet ska räkna med att saker är upplyfta ----------
    const sph = new THREE.Sphere();
    const baseObj = THREE.Frustum.prototype.intersectsObject;
    THREE.Frustum.prototype.intersectsObject = function (o) {
        if (!T.on) return baseObj.call(this, o);
        const g = o.geometry;
        if (g.boundingSphere === null) g.computeBoundingSphere();
        sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        sph.center.y += T.D(sph.center.x, sph.center.z);
        sph.radius += 1;
        return this.intersectsSphere(sph);
    };
    const baseSpr = THREE.Frustum.prototype.intersectsSprite;
    THREE.Frustum.prototype.intersectsSprite = function (s) {
        if (!T.on) return baseSpr.call(this, s);
        sph.center.set(0, 0, 0); sph.radius = 1.2;
        sph.applyMatrix4(s.matrixWorld);
        sph.center.y += T.D(sph.center.x, sph.center.z);
        return this.intersectsSphere(sph);
    };

    // ---------- Kameran lyfts lika mycket som det den tittar på ----------
    T.cameraLift = function (cam, focus) {
        if (!T.on) return 0;
        let fx, fy;
        if (focus && Math.hypot(cam.position.x - focus.x, cam.position.z - focus.y) < 80) { fx = focus.x; fy = focus.y; }
        else {
            const dir = new THREE.Vector3();
            cam.getWorldDirection(dir);
            const t = dir.y < -0.05 ? Math.min(600, (cam.position.y - MT.LAND_Y) / -dir.y) : 200;
            fx = cam.position.x + dir.x * t; fy = cam.position.z + dir.z * t;
        }
        let lift = T.D(fx, fy);
        const floor = T.D(cam.position.x, cam.position.z) + MT.LAND_Y + 0.9;
        if (cam.position.y + lift < floor) lift = floor - cam.position.y;
        T.lastLift = lift;
        return lift;
    };
})();
