// ============================================================================
// VEHICLES.JS – 3D-modeller: Krutgumman (svart Model X med falkvingar),
// trafikbilar, SL-bussar, Finlandsfärjor, Waxholmsbåtar och passagerare
// Bilens lokala axlar: +x = framåt, +y = upp, +z = höger sida
// ============================================================================
(function () {
    const U = MT.util;

    function extrudeProfile(profile, width, bevel) {
        const sh = new THREE.Shape(profile.map((p) => new THREE.Vector2(p[0], p[1])));
        const g = new THREE.ExtrudeGeometry(sh, {
            depth: width, curveSegments: 4,
            bevelEnabled: !!bevel, bevelThickness: bevel ? bevel.t : 0, bevelSize: bevel ? bevel.s : 0, bevelSegments: bevel ? 3 : 0
        });
        g.translate(0, 0, -width / 2);
        return g;
    }

    // Enkel himmels-envmap som uppdateras med tiden på dygnet (blank lack!)
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 128; envCanvas.height = 64;
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    function paintEnv(top, hor, gnd, night) {
        const g = envCanvas.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 0, 64);
        gr.addColorStop(0, '#' + top.getHexString());
        gr.addColorStop(0.48, '#' + hor.getHexString());
        gr.addColorStop(0.52, '#' + gnd.getHexString());
        gr.addColorStop(1, '#000000');
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 64);
        if (night > 0.3) {
            g.fillStyle = 'rgba(255,200,120,' + (0.6 * night).toFixed(2) + ')';
            for (let i = 0; i < 40; i++) g.fillRect((i * 37) % 128, 29 + ((i * 13) % 6), 2, 1);
        }
        envTex.needsUpdate = true;
    }
    paintEnv(new THREE.Color(0.2, 0.4, 0.8), new THREE.Color(0.7, 0.8, 0.9), new THREE.Color(0.25, 0.25, 0.25), 0);

    function wheel(r, w, rimCol) {
        const g = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), new THREE.MeshLambertMaterial({ color: 0x151515 }));
        tire.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.68, w + 0.02, 10), new THREE.MeshPhongMaterial({ color: rimCol, shininess: 80, specular: 0xffffff }));
        rim.rotation.x = Math.PI / 2;
        const dark = new THREE.MeshLambertMaterial({ color: 0x2a2e33 });
        g.add(tire, rim);
        for (let k = 0; k < 5; k++) {
            const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 0.08, r * 0.62, w + 0.04), dark);
            const a = (k / 5) * Math.PI * 2;
            sp.position.set(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, 0);
            sp.rotation.z = a + Math.PI / 2;
            g.add(sp);
        }
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, w + 0.06, 10), dark);
        cap.rotation.x = Math.PI / 2;
        g.add(cap);
        return g;
    }

    MT.Vehicles = {
        paintEnv,

        // ---------------- Krutgumman ----------------
        makeModelX() {
            const car = new THREE.Group();
            const body = new THREE.Group();
            car.add(body);
            const paint = new THREE.MeshPhongMaterial({ color: 0x050608, specular: 0x9aa6b4, shininess: 110, envMap: envTex, reflectivity: 0.13, combine: THREE.MixOperation });
            const glass = new THREE.MeshPhongMaterial({ color: 0x07090c, specular: 0xbfd0e0, shininess: 150, envMap: envTex, reflectivity: 0.22, combine: THREE.MixOperation });
            const lower = extrudeProfile([[-2.5, 0.32], [2.36, 0.32], [2.53, 0.48], [2.53, 0.70], [2.40, 0.88], [1.30, 1.06], [-2.22, 1.10], [-2.52, 0.96], [-2.52, 0.48]], 1.84, { t: 0.08, s: 0.07 });
            body.add(new THREE.Mesh(lower, paint));
            const green = extrudeProfile([[1.36, 1.03], [0.32, 1.63], [-0.92, 1.70], [-1.96, 1.53], [-2.40, 1.10], [-2.28, 1.03]], 1.66, { t: 0.08, s: 0.05 });
            body.add(new THREE.Mesh(green, glass));
            const roofStrip = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 1.42), paint);
            roofStrip.position.set(-1.45, 1.66, 0); roofStrip.rotation.z = 0.12;
            body.add(roofStrip);
            // B-stolpe / dörrlinje
            const trim = new THREE.MeshLambertMaterial({ color: 0x1a1d21 });
            for (const s of [-1, 1]) {
                const sill = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.04), trim);
                sill.position.set(-0.15, 0.46, s * 1.0);
                body.add(sill);
                const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.18), paint);
                mirror.position.set(1.05, 1.12, s * 1.06);
                body.add(mirror);
            }
            // Ljus
            const headMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff });
            const tailMat = new THREE.MeshBasicMaterial({ color: 0x8a0d0d });
            for (const s of [-1, 1]) {
                const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.5), headMat);
                hl.position.set(2.47, 0.83, s * 0.62); hl.rotation.y = s * 0.25;
                body.add(hl);
            }
            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.78), tailMat);
            tl.position.set(-2.55, 1.0, 0);
            body.add(tl);
            const tl2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.34), tailMat);
            for (const s of [-1, 1]) { const t = tl2.clone(); t.position.set(-2.52, 0.92, s * 0.78); body.add(t); }
            // Taxiskylt
            const signTex = U.textTexture('TAXI', { w: 128, h: 48, bg: '#ffd400', color: '#111', font: '900 34px Barlow, Arial, sans-serif' });
            const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff });
            const sign = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.64), [new THREE.MeshBasicMaterial({ color: 0xffd400 }), new THREE.MeshBasicMaterial({ color: 0xffd400 }), new THREE.MeshLambertMaterial({ color: 0xffd400 }), signMat, signMat, signMat]);
            sign.position.set(-0.35, 1.82, 0);
            body.add(sign);
            // Hjul
            const wheels = [];
            for (const [x, z] of [[1.5, -0.93], [1.5, 0.93], [-1.52, -0.93], [-1.52, 0.93]]) {
                const w = wheel(0.39, 0.27, 0xb9bdc3);
                w.position.set(x, 0.39, z);
                car.add(w);
                wheels.push(w);
            }
            // Falkvingedörrar (dold när de är stängda)
            const doors = [];
            for (const s of [-1, 1]) {
                const hinge = new THREE.Group();
                hinge.position.set(-0.62, 1.69, s * 0.06);
                const roofP = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.05, 0.82), paint);
                roofP.position.set(0, 0, s * 0.41);
                hinge.add(roofP);
                const elbow = new THREE.Group();
                elbow.position.set(0, 0, s * 0.83);
                const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.05), glass);
                win.position.set(0, -0.3, 0);
                const lowerP = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.7, 0.06), paint);
                lowerP.position.set(0, -0.93, 0.02 * s);
                const inner = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.1, 0.02), new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }));
                inner.position.set(0, -0.7, -0.04 * s);
                elbow.add(win, lowerP, inner);
                hinge.add(elbow);
                hinge.visible = false;
                car.add(hinge);
                doors.push({ hinge, elbow, s });
            }
            // Skugga
            const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.6), new THREE.MeshBasicMaterial({ map: U.glowTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0.55)'), transparent: true, depthWrite: false }));
            shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; shadow.scale.set(1, 1, 1);
            car.add(shadow);

            return {
                group: car, body, wheels, doors, headMat, tailMat, signMat, paint, shadow, nozzles: null,
                setDoors(p) {
                    for (const d of doors) {
                        d.hinge.visible = p > 0.02;
                        d.hinge.rotation.x = -d.s * p * 1.75;
                        d.elbow.rotation.x = d.s * p * 0.75;
                    }
                },
                setSign(lit, night) {
                    signMat.color.setScalar(lit ? 1 : 0.45 + (1 - night) * 0.3);
                },
                setBrake(on, night) {
                    tailMat.color.setHex(on ? 0xff2a2a : night > 0.3 ? 0xc01818 : 0x8a0d0d);
                }
            };
        },

        // ---------------- Tesla Roadster (storvinsten) ----------------
        // Låg och röd, med kallgasdysor under bilen och bakom nummerplåten.
        makeRoadster() {
            const car = new THREE.Group();
            const body = new THREE.Group();
            car.add(body);
            const paint = new THREE.MeshPhongMaterial({ color: 0xa50d1a, specular: 0xffc8c8, shininess: 120, envMap: envTex, reflectivity: 0.16, combine: THREE.MixOperation });
            const glass = new THREE.MeshPhongMaterial({ color: 0x07090c, specular: 0xbfd0e0, shininess: 150, envMap: envTex, reflectivity: 0.25, combine: THREE.MixOperation });
            const dark = new THREE.MeshLambertMaterial({ color: 0x15171a });
            const lower = extrudeProfile([[-2.2, 0.3], [2.1, 0.28], [2.26, 0.4], [2.2, 0.56], [1.62, 0.72], [0.58, 0.86], [-1.55, 0.93], [-2.05, 0.88], [-2.24, 0.74], [-2.26, 0.46]], 1.86, { t: 0.07, s: 0.07 });
            body.add(new THREE.Mesh(lower, paint));
            const canopy = extrudeProfile([[0.62, 0.84], [-0.02, 1.19], [-0.85, 1.23], [-1.6, 1.0], [-1.72, 0.9]], 1.46, { t: 0.06, s: 0.05 });
            body.add(new THREE.Mesh(canopy, glass));
            // spoilerläpp, tröskel och luftintag
            const lip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 1.7), paint);
            lip.position.set(-2.12, 0.93, 0); lip.rotation.z = -0.15;
            body.add(lip);
            for (const s of [-1, 1]) {
                const sill = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.04), dark);
                sill.position.set(-0.2, 0.36, s * 1.0);
                const intake = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.04), dark);
                intake.position.set(-1.05, 0.62, s * 0.99);
                const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.16), paint);
                mirror.position.set(0.45, 0.95, s * 0.98);
                body.add(sill, intake, mirror);
            }
            const grille = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 1.1), dark);
            grille.position.set(2.24, 0.36, 0);
            body.add(grille);
            // ljus
            const headMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff });
            const tailMat = new THREE.MeshBasicMaterial({ color: 0x8a0d0d });
            for (const s of [-1, 1]) {
                const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.36), headMat);
                hl.position.set(2.0, 0.6, s * 0.66); hl.rotation.y = s * 0.35; hl.rotation.z = -0.28;
                body.add(hl);
            }
            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.7), tailMat);
            tl.position.set(-2.25, 0.79, 0);
            body.add(tl);
            // nummerplåt (dysorna sitter bakom den)
            const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.5), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }));
            plate.position.set(-2.27, 0.56, 0);
            body.add(plate);
            // taxiskylt, lite mindre än på Krutgumman
            const signTex = U.textTexture('TAXI', { w: 128, h: 48, bg: '#ffd400', color: '#111', font: '900 34px Barlow, Arial, sans-serif' });
            const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff });
            const y = new THREE.MeshBasicMaterial({ color: 0xffd400 });
            const sign = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.52), [y, y, new THREE.MeshLambertMaterial({ color: 0xffd400 }), signMat, signMat, signMat]);
            sign.position.set(-0.55, 1.31, 0);
            body.add(sign);
            // hjul (lite större bak)
            const wheels = [];
            for (const [x, z, r] of [[1.38, -0.9, 0.35], [1.38, 0.9, 0.35], [-1.4, -0.9, 0.37], [-1.4, 0.9, 0.37]]) {
                const w = wheel(r, 0.28, 0x2b2e33);
                w.position.set(x, r, z);
                car.add(w);
                wheels.push(w);
            }
            // kallgasdysor: fyra under bilen, två bakåt
            const nozzleMat = new THREE.MeshPhongMaterial({ color: 0x8c949e, shininess: 90 });
            const down = [[1.55, 0.7], [1.55, -0.7], [-1.6, 0.7], [-1.6, -0.7]].map(([x, z]) => new THREE.Vector3(x, 0.26, z));
            const rear = [new THREE.Vector3(-2.3, 0.5, 0.18), new THREE.Vector3(-2.3, 0.5, -0.18)];
            for (const v of down) {
                const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.08, 10), nozzleMat);
                n.position.set(v.x, 0.29, v.z);
                car.add(n);
            }
            // vanliga dörrar som svänger utåt
            const doors = [];
            for (const s of [-1, 1]) {
                const hinge = new THREE.Group();
                hinge.position.set(0.55, 0.62, s * 0.985);
                const panel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.48, 0.05), paint);
                panel.position.set(-0.66, 0, 0);
                const inner = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.02), new THREE.MeshLambertMaterial({ color: 0x2a2526 }));
                inner.position.set(-0.66, 0, -s * 0.035);
                hinge.add(panel, inner);
                car.add(hinge);
                doors.push({ hinge, s });
            }
            const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.5), new THREE.MeshBasicMaterial({ map: U.glowTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0.55)'), transparent: true, depthWrite: false }));
            shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04;
            car.add(shadow);

            return {
                group: car, body, wheels, doors, headMat, tailMat, signMat, paint, shadow, roadster: true,
                nozzles: { down, rear },
                setDoors(p) { for (const d of doors) d.hinge.rotation.y = d.s * p * 1.05; },
                setSign(lit, night) { signMat.color.setScalar(lit ? 1 : 0.45 + (1 - night) * 0.3); },
                setBrake(on, night) { tailMat.color.setHex(on ? 0xff2a2a : night > 0.3 ? 0xc01818 : 0x8a0d0d); }
            };
        },

        // ---------------- Trafikbilar (en sammanslagen mesh per bil) ----------------
        makeCar(kind, color) {
            const parts = [];
            const box = new THREE.BoxGeometry(1, 1, 1);
            let L = 4.6, Wd = 1.85, H = 1.5;
            const glassC = '#11161c';
            if (kind === 'bus') {
                L = 12; Wd = 2.55; H = 3.1;
                parts.push({ geo: box, color: (MT.CITY && MT.CITY.busColor) || '#c8102e', matrix: U.m4(0, 1.75, 0, 0, 0, 0, L, 2.6, Wd) });
                parts.push({ geo: box, color: glassC, matrix: U.m4(0.2, 2.25, 0, 0, 0, 0, L - 1.2, 1.15, Wd + 0.04) });
                parts.push({ geo: box, color: glassC, matrix: U.m4(L / 2 - 0.05, 2.0, 0, 0, 0, 0, 0.12, 1.7, Wd - 0.3) });
                parts.push({ geo: box, color: '#e8e8e8', matrix: U.m4(0, 3.12, 0, 0, 0, 0, L - 0.4, 0.12, Wd - 0.2) });
                parts.push({ geo: box, color: '#222', matrix: U.m4(L / 2 - 0.1, 2.95, 0, 0, 0, 0, 0.1, 0.3, 1.6) });
            } else if (kind === 'van') {
                L = 5.2; Wd = 2.0; H = 2.3;
                parts.push({ geo: box, color, matrix: U.m4(-0.4, 1.35, 0, 0, 0, 0, 4.2, 1.9, Wd) });
                parts.push({ geo: box, color, matrix: U.m4(2.05, 0.95, 0, 0, 0, 0, 1.0, 1.1, Wd - 0.04) });
                parts.push({ geo: box, color: glassC, matrix: U.m4(1.62, 1.75, 0, 0, 0, -0.5, 0.06, 0.8, Wd - 0.2) });
                parts.push({ geo: box, color: glassC, matrix: U.m4(1.1, 1.75, 0, 0, 0, 0, 0.8, 0.6, Wd + 0.02) });
            } else {
                const suv = kind === 'suv';
                if (suv) { L = 4.8; H = 1.7; Wd = 1.92; }
                const prof = suv
                    ? [[-2.4, 0.35], [2.3, 0.35], [2.42, 0.6], [2.38, 0.95], [1.4, 1.08], [0.5, 1.66], [-1.9, 1.7], [-2.38, 1.35], [-2.42, 0.6]]
                    : [[-2.3, 0.32], [2.2, 0.32], [2.32, 0.55], [2.28, 0.82], [1.2, 0.98], [0.45, 1.44], [-1.0, 1.46], [-1.85, 1.08], [-2.32, 1.0], [-2.34, 0.55]];
                const lowerProf = suv
                    ? [[-2.4, 0.35], [2.3, 0.35], [2.42, 0.6], [2.38, 0.95], [1.4, 1.08], [-2.38, 1.12], [-2.42, 0.6]]
                    : [[-2.3, 0.32], [2.2, 0.32], [2.32, 0.55], [2.28, 0.82], [1.2, 0.98], [-1.85, 1.0], [-2.32, 1.0], [-2.34, 0.55]];
                parts.push({ geo: extrudeProfile(lowerProf, Wd, null), color });
                parts.push({ geo: extrudeProfile(prof, Wd - 0.16, null), color: glassC });
                parts.push({ geo: box, color, matrix: U.m4(suv ? -0.7 : -0.28, suv ? 1.69 : 1.455, 0, 0, 0, 0, suv ? 2.2 : 1.3, 0.04, Wd - 0.2) });
                if (kind === 'taxi') {
                    parts.push({ geo: box, color: '#ffd400', matrix: U.m4(-0.3, 1.58, 0, 0, 0, 0, 0.3, 0.2, 0.62) });
                }
            }
            // hjul
            const wr = kind === 'bus' ? 0.5 : 0.34;
            const cyl = new THREE.CylinderGeometry(wr, wr, 0.26, 10);
            const ax = kind === 'bus' ? [L / 2 - 2.2, -L / 2 + 2.6] : [L / 2 - 0.85, -L / 2 + 0.85];
            for (const x of ax) for (const z of [-Wd / 2 + 0.08, Wd / 2 - 0.08]) parts.push({ geo: cyl, color: '#141414', matrix: U.m4(x, wr, z, Math.PI / 2, 0, 0) });
            const g = U.mergeColored(parts);
            const mesh = new THREE.Mesh(g, MT.Vehicles.carMaterial || (MT.Vehicles.carMaterial = new THREE.MeshLambertMaterial({ vertexColors: true })));
            mesh.userData = { L, W: Wd, H };
            return mesh;
        },

        // ---------------- Finlandsfärja ----------------
        makeFerry(style, name) {
            const grp = new THREE.Group();
            const Lh = 172, Wh = 27;
            const accent = style === 'red' ? '#c8202a' : '#1f3f7a';
            const lowerCol = style === 'red' ? '#b3261e' : '#1c3354';
            const sh = new THREE.Shape();
            sh.moveTo(-Lh / 2, -Wh / 2);
            sh.lineTo(Lh / 2 - 34, -Wh / 2);
            sh.quadraticCurveTo(Lh / 2 - 4, -Wh / 2 + 2, Lh / 2, 0);
            sh.quadraticCurveTo(Lh / 2 - 4, Wh / 2 - 2, Lh / 2 - 34, Wh / 2);
            sh.lineTo(-Lh / 2, Wh / 2);
            sh.quadraticCurveTo(-Lh / 2 - 3, 0, -Lh / 2, -Wh / 2);
            const hullPart = (depth, y, col, scale = 1) => {
                const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
                g.rotateX(-Math.PI / 2);
                g.scale(scale, 1, scale);
                g.translate(0, y, 0);
                return { geo: g, color: col };
            };
            const parts = [hullPart(7, -3, lowerCol), hullPart(0.9, 4, accent, 1.002), hullPart(4.6, 4.9, '#f4f4f2')];
            const box = new THREE.BoxGeometry(1, 1, 1);
            // livbåtar och detaljer
            for (const s of [-1, 1]) for (let k = 0; k < 6; k++) parts.push({ geo: box, color: '#ff7a1a', matrix: U.m4(-40 + k * 14, 17.5, s * (Wh / 2 - 1.2), 0, 0, 0, 8, 2.2, 2.4) });
            parts.push({ geo: box, color: '#f4f4f2', matrix: U.m4(-48, 29, 0, 0, 0, 0, 12, 10, 7) });
            parts.push({ geo: box, color: accent, matrix: U.m4(-48, 31, 0, 0, 0, 0, 12.1, 2.5, 7.1) });
            parts.push({ geo: box, color: '#1b1b1b', matrix: U.m4(-48, 34.3, 0, 0, 0, 0, 12.2, 0.8, 7.2) });
            parts.push({ geo: box, color: '#cfd4d8', matrix: U.m4(30, 30.5, 0, 0, 0, 0, 1, 7, 1) });
            grp.add(new THREE.Mesh(U.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));

            // däck med fönster (dag- och nattextur)
            const mk = (lit) => {
                const c = document.createElement('canvas');
                c.width = 1024; c.height = 64;
                const g = c.getContext('2d');
                g.fillStyle = lit ? '#000' : '#f4f4f2';
                g.fillRect(0, 0, 1024, 64);
                for (let i = 0; i < 64; i++) {
                    const on = !lit || Math.random() < 0.75;
                    g.fillStyle = lit ? (on ? (Math.random() < 0.2 ? '#bfe0ff' : '#ffd98a') : '#000') : '#1d2a36';
                    g.fillRect(i * 16 + 3, 20, 10, 26);
                }
                if (!lit) { g.fillStyle = accent; g.fillRect(0, 56, 1024, 8); }
                const t = new THREE.CanvasTexture(c);
                t.anisotropy = 4;
                return t;
            };
            const winMat = new THREE.MeshLambertMaterial({ map: mk(false), emissiveMap: mk(true), emissive: 0x000000 });
            const white = new THREE.MeshLambertMaterial({ color: 0xf4f4f2 });
            const deckMats = [winMat, winMat, white, white, winMat, winMat];
            for (let k = 0; k < 5; k++) {
                const len = 128 - k * 9, wid = Wh - 1.5 - k * 0.7;
                const d = new THREE.Mesh(new THREE.BoxGeometry(len, 3, wid), deckMats);
                d.position.set(-4 + k * 2.2, 11 + k * 3 + 1.5, 0);
                grp.add(d);
            }
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, Wh + 1.5), [winMat, winMat, white, white, winMat, winMat]);
            bridge.position.set(50, 27.6, 0);
            grp.add(bridge);
            const front = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, Wh - 4), new THREE.MeshLambertMaterial({ color: 0x14202a }));
            front.position.set(54.7, 27.6, 0);
            grp.add(front);
            // namn på sidorna
            const nameTex = U.textTexture(name, { w: 1024, h: 96, color: accent, font: '900 78px Barlow, Arial, sans-serif' });
            const nameMat = new THREE.MeshBasicMaterial({ map: nameTex, transparent: true, depthWrite: false });
            for (const s of [-1, 1]) {
                const p = new THREE.Mesh(new THREE.PlaneGeometry(64, 6), nameMat);
                p.position.set(12, 7.2, s * (Wh / 2 + 0.08));
                if (s < 0) p.rotation.y = Math.PI;
                grp.add(p);
            }
            // däcksljus
            const lp = [];
            for (let k = 0; k < 40; k++) for (const s of [-1, 1]) lp.push(-60 + k * 3, 26.5, s * 12);
            for (let k = 0; k < 26; k++) lp.push(-60 + k * 4.4, 36, 0);
            const lg = new THREE.BufferGeometry();
            lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
            const lightMat = new THREE.PointsMaterial({ size: 2.2, map: U.glowTexture('rgba(255,255,255,1)', 'rgba(255,230,180,0.4)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: 0xfff1d0 });
            const lights = new THREE.Points(lg, lightMat);
            lights.frustumCulled = false;
            grp.add(lights);
            return {
                group: grp,
                setNight(n) { winMat.emissive.setRGB(n, n * 0.92, n * 0.8); lightMat.opacity = n; }
            };
        },

        // ---------------- Waxholmsbåt ----------------
        makeBoat() {
            const box = new THREE.BoxGeometry(1, 1, 1);
            const parts = [
                { geo: box, color: '#f2f2ee', matrix: U.m4(0, 0.9, 0, 0, 0, 0, 22, 2.4, 5.2) },
                { geo: box, color: '#1d1d1d', matrix: U.m4(0, 0.1, 0, 0, 0, 0, 22.1, 0.6, 5.3) },
                { geo: new THREE.ConeGeometry(2.6, 5, 4), color: '#f2f2ee', matrix: U.m4(12.2, 0.9, 0, 0, 0, -Math.PI / 2, 1, 1, 1) },
                { geo: box, color: '#f7f7f2', matrix: U.m4(-1, 3.1, 0, 0, 0, 0, 13, 2.2, 4.4) },
                { geo: box, color: '#1a2633', matrix: U.m4(-1, 3.3, 0, 0, 0, 0, 13.1, 0.8, 4.5) },
                { geo: box, color: '#f7f7f2', matrix: U.m4(3, 4.9, 0, 0, 0, 0, 4, 1.6, 3.6) },
                { geo: box, color: '#1a2633', matrix: U.m4(3.2, 5.1, 0, 0, 0, 0, 4.1, 0.7, 3.7) },
                { geo: box, color: '#1d1d1d', matrix: U.m4(-3, 5.6, 0, 0, 0, 0, 1.4, 3.2, 1.4) }
            ];
            const m = new THREE.Mesh(U.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
            const g = new THREE.Group();
            g.add(m);
            const wake = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshBasicMaterial({ map: U.glowTexture('rgba(255,255,255,0.8)', 'rgba(255,255,255,0.25)'), transparent: true, depthWrite: false, opacity: 0.55 }));
            wake.rotation.x = -Math.PI / 2;
            wake.position.set(-16, 0.06, 0);
            g.add(wake);
            return g;
        },

        // ---------------- Passagerare ----------------
        makePassenger(rng) {
            const g = new THREE.Group();
            const coat = new THREE.MeshLambertMaterial({ color: U.pick(rng, ['#2d5f8b', '#8b2d3a', '#2f6b4f', '#c49a3a', '#3b3b3b', '#7a4fa0', '#d06a2a']) });
            const pants = new THREE.MeshLambertMaterial({ color: 0x23262b });
            const skin = new THREE.MeshLambertMaterial({ color: U.pick(rng, ['#f1c9a5', '#d9a77e', '#a8714a', '#6b4630', '#f5d6bd']) });
            const legs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.86, 0.26), pants); legs.position.y = 0.43;
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.32), coat); torso.position.y = 1.22;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin); head.position.y = 1.74;
            const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: U.pick(rng, ['#c0392b', '#2c3e50', '#f1c40f', '#ecf0f1']) }));
            hat.position.y = 1.86;
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), coat);
            arm.position.set(0, 1.78, 0.3); arm.rotation.x = -0.35;
            const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), coat);
            arm2.position.set(0, 1.1, -0.3);
            const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.24), new THREE.MeshLambertMaterial({ color: U.pick(rng, ['#1f1f1f', '#3a5f8a', '#a83232', '#6b5b4b']) }));
            bag.position.set(0.1, 0.3, -0.55);
            g.add(legs, torso, head, hat, arm, arm2, bag);
            g.userData.arm = arm;
            return g;
        }
    };
})();
