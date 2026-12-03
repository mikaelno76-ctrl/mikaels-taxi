// ============================================================================
// LANDMARKS.JS – Stockholms kända byggnader
// boxes(): lådformade delar som får fönster via husshadern
// build(): specialformer – torn, spiror, Globen, Gröna Lund, master...
// ============================================================================
(function () {
    const U = MT.util;
    const byId = (map, id) => map.landmarks.find((l) => l.id === id);

    MT.Landmarks = {
        boxes(map) {
            const out = [];
            const B = (x, y, w, d, h, col, roof, style = 2, extra = {}) => out.push(Object.assign({ x, y, w, d, h, col, roof, style, pitched: 0 }, extra));

            let L = byId(map, 'stadshuset');
            {
                const { x: cx, y: cy } = L, brick = '#97462f', cu = '#5f7d68';
                B(cx - 48, cy - 42, 96, 12, 24, brick, cu);
                B(cx - 48, cy - 30, 12, 60, 24, brick, cu);
                B(cx + 36, cy - 30, 12, 48, 24, brick, cu);
                B(cx - 48, cy + 30, 74, 12, 20, brick, cu);
                B(cx + 26, cy + 20, 22, 22, 72, brick, cu);
            }
            L = byId(map, 'slottet');
            {
                const { x: cx, y: cy } = L, c = '#c4a27a', r = '#4f5d55';
                B(cx - 50, cy - 40, 100, 16, 27, c, r, 0);
                B(cx - 50, cy + 24, 100, 16, 27, c, r, 0);
                B(cx - 50, cy - 24, 16, 48, 27, c, r, 0);
                B(cx + 34, cy - 24, 16, 48, 27, c, r, 0);
            }
            L = byId(map, 'storkyrkan');
            B(L.x - 11, L.y - 11, 22, 33, 18, '#d6b68a', '#3f3f42', 2, { pitched: 7 });
            B(L.x - 6, L.y - 23, 12, 12, 46, '#d6b68a', '#3f3f42');
            L = byId(map, 'tyskakyrkan');
            B(L.x - 8, L.y - 6, 16, 23, 16, '#a64c32', '#4a5b50', 2, { pitched: 6 });
            B(L.x - 5, L.y - 17, 10, 10, 36, '#a64c32', '#4a5b50');
            L = byId(map, 'riddarholmskyrkan');
            B(L.x - 9, L.y - 10, 18, 33, 18, '#8f4532', '#3a3a3a', 2, { pitched: 6 });
            B(L.x - 6, L.y - 23, 12, 12, 34, '#8f4532', '#3a3a3a');
            L = byId(map, 'riksdagen');
            B(L.x - 22, L.y - 15, 44, 30, 22, '#cfc0a2', '#53605a', 0);
            L = byId(map, 'hotorget');
            for (let k = 0; k < 5; k++) B(L.x - 14, L.y - 34 + k * 14, 28, 9, 72, '#8b98a3', '#2f3338', 1);
            L = byId(map, 'terminalA');
            B(L.x - 45, L.y - 7, 90, 14, 12, '#d9dde2', '#3b3f45', 1);
            L = byId(map, 'terminalB');
            B(L.x - 35, L.y - 7, 70, 14, 11, '#cfd6dd', '#3b3f45', 1);
            L = byId(map, 'vasamuseet');
            B(L.x - 23, L.y - 20, 46, 40, 16, '#5b4a3e', '#3d4a45', 2, { pitched: 10 });
            L = byId(map, 'kastellet');
            B(L.x - 9, L.y - 7, 18, 14, 9, '#c0533c', '#3a3a3a', 2);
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

            // Stadshusets tornspira med tre kronor
            let L = byId(map, 'stadshuset');
            {
                const tx = L.x + 37, tz = L.y + 31, top = Y + 72;
                const cu = lam('#6f8f7a');
                add(new THREE.BoxGeometry(14, 10, 14), cu, tx, top + 5, tz);
                add(new THREE.CylinderGeometry(3.8, 5.5, 9, 8), cu, tx, top + 14.5, tz);
                add(new THREE.ConeGeometry(2.2, 7, 8), cu, tx, top + 22.5, tz);
                const crown = new THREE.TorusGeometry(1.0, 0.22, 6, 12);
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    const m = add(crown, gold, tx + Math.cos(a) * 1.2, top + 27.2, tz + Math.sin(a) * 1.2);
                    m.rotation.y = a;
                }
                add(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 4), gold, tx, top + 26, tz);
                // strålkastare på tornet nattetid
                const flood = new THREE.Mesh(new THREE.BoxGeometry(22.4, 70, 22.4), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
                flood.position.set(tx, Y + 36, tz);
                scene.add(flood);
                anim.push({ night: (n) => (flood.material.opacity = n * 0.12) });
            }
            L = byId(map, 'storkyrkan');
            {
                const cap = new THREE.SphereGeometry(6.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
                const m = add(cap, lam('#5e4234'), L.x, Y + 46, L.y - 17);
                m.scale.y = 1.4;
                add(new THREE.CylinderGeometry(1.2, 1.6, 5, 8), lam('#5e4234'), L.x, Y + 57, L.y - 17);
                add(new THREE.ConeGeometry(1.1, 5, 8), gold, L.x, Y + 62, L.y - 17);
            }
            L = byId(map, 'tyskakyrkan');
            add(new THREE.ConeGeometry(5.4, 42, 8), lam('#5f8f72'), L.x, Y + 36 + 21, L.y - 12);
            L = byId(map, 'riddarholmskyrkan');
            {
                const spire = new THREE.ConeGeometry(5.6, 40, 8, 6, true);
                add(spire, new THREE.MeshLambertMaterial({ color: '#2a2b2e', wireframe: true }), L.x, Y + 34 + 20, L.y - 17);
                add(new THREE.ConeGeometry(3.2, 26, 8), lam('#2a2b2e'), L.x, Y + 34 + 13, L.y - 17);
            }
            L = byId(map, 'riksdagen');
            add(new THREE.SphereGeometry(6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#6f8f7a'), L.x, Y + 22, L.y);

            // Sergels torg – glasobelisken
            L = byId(map, 'sergel');
            {
                const glass = new THREE.MeshPhongMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.75, shininess: 120, specular: 0xffffff });
                glass.userData.night = new THREE.Color(0x9fd8ff); nightMats.push(glass);
                add(new THREE.BoxGeometry(3.2, 37, 3.2), glass, L.x, Y + 18.5, L.y, Math.PI / 4);
                add(new THREE.CylinderGeometry(5.5, 5.8, 0.8, 24), lam('#2f3a44'), L.x, Y + 0.4, L.y);
            }

            // Katarinahissen
            L = byId(map, 'katarinahissen');
            {
                const steel = lam('#3d4246', '#223344');
                add(new THREE.BoxGeometry(5, 36, 5), steel, L.x, Y + 18, L.y);
                add(new THREE.BoxGeometry(3.2, 3.2, 44), steel, L.x, Y + 34.4, L.y + 23);
                add(new THREE.BoxGeometry(5.4, 3, 5.4), lam('#1a2530', '#ffd27a'), L.x, Y + 32, L.y);
            }

            // Globen
            L = byId(map, 'globen');
            {
                const gm = lam('#f1f1ee', '#cfdcff');
                const g = add(new THREE.SphereGeometry(46, 48, 24), gm, L.x, Y + 30, L.y);
                const wire = new THREE.Mesh(new THREE.SphereGeometry(46.3, 24, 12), new THREE.MeshBasicMaterial({ color: 0x8a9096, wireframe: true, transparent: true, opacity: 0.35 }));
                wire.position.copy(g.position);
                scene.add(wire);
            }

            // Kaknästornet
            L = byId(map, 'kaknas');
            {
                const conc = lam('#a19e96');
                add(new THREE.BoxGeometry(13, 128, 13), conc, L.x, Y + 64, L.y);
                add(new THREE.BoxGeometry(20, 14, 20), conc, L.x, Y + 135, L.y);
                add(new THREE.BoxGeometry(20.4, 4, 20.4), lam('#1b2530', '#ffd08a'), L.x, Y + 134, L.y);
                add(new THREE.CylinderGeometry(0.7, 1.3, 40, 6), lam('#e8e8e8'), L.x, Y + 162, L.y);
                const redMat = new THREE.MeshBasicMaterial({ color: 0x330000 });
                for (const h of [100, 142, 181]) add(new THREE.SphereGeometry(1.1, 8, 6), redMat, L.x + 6.8, Y + h, L.y);
                anim.push({ t: (t) => redMat.color.setHex(Math.sin(t * 2.5) > 0.2 ? 0xff2200 : 0x330000) });
            }

            // Nationalarenan
            L = byId(map, 'arena');
            {
                const bowl = add(new THREE.CylinderGeometry(1, 1, 1, 48), lam('#8f969d'), L.x, Y + 17, L.y);
                bowl.scale.set(108, 34, 82);
                const roof = add(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam('#d4dadf'), L.x, Y + 34, L.y);
                roof.scale.set(110, 9, 84);
                const band = add(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), lam('#30363c', '#ffcc33'), L.x, Y + 28, L.y);
                band.scale.set(108.6, 3.2, 82.6);
            }

            // Vasamuseets master
            L = byId(map, 'vasamuseet');
            {
                const wood = lam('#4a3a2c');
                [[-12, 50], [0, 57], [11, 44]].forEach(([dx, h]) => {
                    add(new THREE.CylinderGeometry(0.45, 0.7, h, 6), wood, L.x + dx, Y + h / 2, L.y);
                    for (const yy of [0.55, 0.78]) add(new THREE.BoxGeometry(0.4, 0.4, 14 * (1.1 - yy)), wood, L.x + dx, Y + h * yy, L.y);
                });
            }

            // Kastellet
            L = byId(map, 'kastellet');
            {
                add(new THREE.CylinderGeometry(3.2, 3.4, 15, 10), lam('#c0533c'), L.x + 6, Y + 7.5, L.y);
                const flag = add(new THREE.BoxGeometry(0.1, 2.2, 3.4), lam('#2a5db0'), L.x + 6, Y + 18, L.y + 1.7);
                const cross = add(new THREE.BoxGeometry(0.12, 0.5, 3.45), lam('#f2c230'), L.x + 6, Y + 18, L.y + 1.7);
                const cross2 = add(new THREE.BoxGeometry(0.12, 2.25, 0.5), lam('#f2c230'), L.x + 6, Y + 18, L.y + 0.9);
                add(new THREE.CylinderGeometry(0.08, 0.08, 5, 4), lam('#ddd'), L.x + 6, Y + 17, L.y);
                anim.push({ t: (t) => { const a = Math.sin(t * 3) * 0.15; flag.rotation.y = a; cross.rotation.y = a; cross2.rotation.y = a; } });
            }

            // Gröna Lund
            L = byId(map, 'gronalund');
            {
                const gx = L.x, gz = L.y;
                const rng = U.rng(55);
                const bulbs = [], bcol = [];
                const bulb = (x, y, z, c) => { bulbs.push(x, y, z); const cc = new THREE.Color(c); bcol.push(cc.r, cc.g, cc.b); };
                const palette = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff'];
                for (let k = 0; k < 7; k++) {
                    const w = 8 + rng() * 10, h = 4 + rng() * 5;
                    const x = gx - 62 + k * 19, z = gz + 8 + rng() * 6;
                    add(new THREE.BoxGeometry(w, h, 8), lam(U.pick(rng, ['#e85d75', '#f4d35e', '#5fb49c', '#f0efe9', '#4a7fb5'])), x, Y + h / 2, z);
                    for (let b = 0; b < 6; b++) bulb(x - w / 2 + (b / 5) * w, Y + h + 0.3, z - 4, U.pick(rng, palette));
                }
                // Fritt fall
                const tx = gx + 45, tz = gz - 4;
                add(new THREE.CylinderGeometry(1.6, 2.4, 112, 10), lam('#e9e9e9'), tx, Y + 56, tz);
                add(new THREE.CylinderGeometry(3, 2, 4, 10), lam('#d62828', '#ff3344'), tx, Y + 114, tz);
                const ring = add(new THREE.CylinderGeometry(4.6, 4.6, 2.6, 18, 1, true), new THREE.MeshLambertMaterial({ color: '#ffb703', side: THREE.DoubleSide }), tx, Y + 6, tz);
                for (let h = 10; h < 110; h += 6) bulb(tx + 1.8, Y + h, tz, h % 12 === 0 ? '#ff4d6d' : '#ffd166');
                let phase = 0;
                anim.push({ dt: (dt) => {
                    phase = (phase + dt / 22) % 1;
                    let y;
                    if (phase < 0.6) y = 6 + (phase / 0.6) * 98;
                    else if (phase < 0.72) y = 104;
                    else if (phase < 0.78) { const p = (phase - 0.72) / 0.06; y = 104 - p * p * 98; }
                    else y = 6;
                    ring.position.y = Y + y;
                } });
                // Pariserhjul
                const wx = gx - 42, wz = gz - 2, wy = Y + 22;
                const wheel = new THREE.Group();
                wheel.position.set(wx, wy, wz);
                scene.add(wheel);
                const wmat = lam('#f0f0f0');
                wheel.add(new THREE.Mesh(new THREE.TorusGeometry(17, 0.45, 6, 40), wmat));
                for (let k = 0; k < 8; k++) {
                    const sp = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 0.3), wmat);
                    sp.rotation.z = (k / 8) * Math.PI;
                    wheel.add(sp);
                }
                const gondolas = [];
                for (let k = 0; k < 12; k++) {
                    const a = (k / 12) * Math.PI * 2;
                    const gd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), lam(palette[k % palette.length]));
                    gd.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0);
                    wheel.add(gd);
                    gondolas.push(gd);
                }
                for (const s of [-1, 1]) {
                    const leg = add(new THREE.BoxGeometry(0.8, 26, 0.8), wmat, wx, Y + 11, wz + s * 3);
                    leg.rotation.x = s * 0.12;
                }
                const wheelBulbs = new THREE.Group();
                wheel.add(wheelBulbs);
                anim.push({ dt: (dt) => { wheel.rotation.z += dt * 0.12; for (const gd of gondolas) gd.rotation.z = -wheel.rotation.z; } });
                // Berg-och-dalbana
                const pts = [];
                for (let k = 0; k < 24; k++) {
                    const a = (k / 24) * Math.PI * 2;
                    pts.push(new THREE.Vector3(gx + 8 + Math.cos(a) * 30, Y + 8 + Math.abs(Math.sin(a * 2)) * 14 + (k % 5 === 0 ? 6 : 0), gz - 4 + Math.sin(a) * 12));
                }
                const curve = new THREE.CatmullRomCurve3(pts, true);
                add(new THREE.TubeGeometry(curve, 160, 0.55, 6, true), lam('#c0392b'), 0, 0, 0);
                for (let k = 0; k < 24; k += 2) {
                    const p = pts[k];
                    add(new THREE.CylinderGeometry(0.25, 0.25, p.y - Y, 4), lam('#7f8c8d'), p.x, (p.y + Y) / 2, p.z);
                }
                for (let k = 0; k < 90; k++) { const p = curve.getPoint(k / 90); bulb(p.x, p.y + 0.7, p.z, palette[k % palette.length]); }
                const bg = new THREE.BufferGeometry();
                bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
                bg.setAttribute('color', new THREE.Float32BufferAttribute(bcol, 3));
                const bm = new THREE.PointsMaterial({ size: 2.6, vertexColors: true, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
                const bp = new THREE.Points(bg, bm);
                bp.frustumCulled = false;
                scene.add(bp);
                // lampor på hjulet
                const wb = [], wc = [];
                for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; wb.push(Math.cos(a) * 17, Math.sin(a) * 17, 0.5); const cc = new THREE.Color(palette[k % 6]); wc.push(cc.r, cc.g, cc.b); }
                const wg = new THREE.BufferGeometry();
                wg.setAttribute('position', new THREE.Float32BufferAttribute(wb, 3));
                wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
                const wp = new THREE.Points(wg, bm);
                wp.frustumCulled = false;
                wheelBulbs.add(wp);
                anim.push({ night: (n) => (bm.opacity = 0.25 + n * 0.75), t: (t) => (bm.size = 2.4 + Math.sin(t * 6) * 0.4) });
            }

            // af Chapman vid Skeppsholmen
            {
                const sx = 2118, sz = 1470;
                const ship = new THREE.Group();
                ship.position.set(sx, MT.WATER_Y, sz);
                ship.rotation.y = Math.PI / 2;
                scene.add(ship);
                const white = lam('#f4f4f0'), dark = lam('#2b2b2b'), wood = lam('#6b4b33');
                const hull = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 11), white); hull.position.y = 2; ship.add(hull);
                const stripe = new THREE.Mesh(new THREE.BoxGeometry(70.2, 0.8, 11.2), dark); stripe.position.y = 3.4; ship.add(stripe);
                const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 20, 6), wood); bow.rotation.z = Math.PI / 2 - 0.25; bow.position.set(42, 7, 0); ship.add(bow);
                [[-20, 40], [0, 46], [20, 42]].forEach(([dx, h]) => {
                    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, h, 6), wood); mast.position.set(dx, 5 + h / 2, 0); ship.add(mast);
                    for (const yy of [0.35, 0.55, 0.75]) { const yard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 18 * (1.15 - yy)), wood); yard.position.set(dx, 5 + h * yy, 0); ship.add(yard); }
                });
            }

            // Vägskylt: E4 mot Arlanda (kör norrut på Sveavägen till kartkanten)
            {
                const tex = U.textTexture('E4  ARLANDA  ↑', { w: 512, h: 96, bg: '#1f5fbf', color: '#fff', font: '800 50px Barlow, Arial' });
                const sm = new THREE.MeshBasicMaterial({ map: tex });
                for (const [y, ry] of [[130, 0], [3000 - 120, Math.PI]]) {
                    const isNorth = ry === 0;
                    const x = isNorth ? 1790 : 760;
                    const t2 = isNorth ? sm : new THREE.MeshBasicMaterial({ map: U.textTexture('E4  SÖDERTÄLJE  ↑', { w: 512, h: 96, bg: '#1f5fbf', color: '#fff', font: '800 46px Barlow, Arial' }) });
                    const sign = add(new THREE.BoxGeometry(16, 3, 0.3), [lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), lam('#1f5fbf'), t2, t2], x, Y + 8.5, isNorth ? y : y - 30, ry);
                    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.4, 10, 0.4), lam('#8a8f94'), x + s * 13, Y + 5, isNorth ? y : y - 30);
                    add(new THREE.BoxGeometry(26.4, 0.4, 0.4), lam('#8a8f94'), x, Y + 10, isNorth ? y : y - 30);
                    sign.renderOrder = 1;
                }
            }

            // Gångbryggor till färjorna
            for (const id of ['terminalA', 'terminalB']) {
                L = byId(map, id);
                add(new THREE.BoxGeometry(4.2, 3.6, 18), lam('#cfd6dd', '#ffe0a0'), L.x - 10, Y + 9, L.y - 15);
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
