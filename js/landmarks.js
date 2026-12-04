// ============================================================================
// LANDMARKS.JS – Stadens kända byggnader
// Själva byggnaderna ritas i stadsfilerna (js/cities/*.js). Här finns
// gemensamma hjälpfunktioner och koden som anropar rätt stad.
// boxes(): lådformade delar som får fönster via husshadern
// build(): specialformer – torn, spiror, kupoler, berg-och-dalbanor...
// ============================================================================
(function () {
    const U = MT.util;
    const finder = (map) => (id) => map.landmarks.find((l) => l.id === id) || { id, x: -9999, y: -9999, w: 0, d: 0, missing: true };

    // Vägportal med skylt (som på motorvägar)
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
    // Vinkel så att en portal står tvärs över en väg som går i riktningen (dx, dy)
    const faceFor = (dx, dy) => { const a = Math.atan2(dy, dx); return Math.atan2(-Math.cos(a), -Math.sin(a)); };

    MT.Landmarks = {
        gantry,
        faceFor,

        boxes(map) {
            const out = [];
            const B = (x, y, w, d, h, col, roof, style = 2, extra = {}) => out.push(Object.assign({ x, y, w, d, h, col, roof, style, pitched: 0 }, extra));
            const L = MT.CITY.landmarks;
            if (L && L.boxes) L.boxes({ map, byId: finder(map), B, U });
            return out;
        },

        build(scene, map) {
            const Y = MT.LAND_Y;
            const nightMats = [];
            const anim = [];
            const lam = (c, night) => {
                const m = new THREE.MeshLambertMaterial({ color: c });
                if (night) { m.userData.night = new THREE.Color(night); nightMats.push(m); }
                return m;
            };
            const add = (geo, mat, x, y, z, ry = 0) => {
                const m = new THREE.Mesh(geo, mat);
                m.position.set(x, y, z); m.rotation.y = ry;
                scene.add(m);
                return m;
            };
            const gold = lam('#d4a83a', '#ffcc55');

            const byId = finder(map);
            const C = MT.CITY.landmarks;
            if (C && C.build) C.build({ scene, map, byId, Y, lam, add, gold, nightMats, anim, U, gantry, faceFor });

            // Vägskyltar som staden vill ha (t.ex. mot Arlanda eller Torshälla)
            for (const sg of map.signs || []) {
                const d = sg.dir || [1, 0];
                gantry(scene, sg.x, sg.y, faceFor(d[0], d[1]), sg.text, sg.bg || '#1f5fbf');
            }

            return {
                setNight(n) {
                    for (const m of nightMats) m.emissive.copy(m.userData.night).multiplyScalar(n * 0.85);
                    for (const a of anim) if (a.night) a.night(n);
                },
                update(dt, t) { for (const a of anim) { if (a.dt) a.dt(dt); if (a.t) a.t(t); } }
            };
        }
    };
})();
