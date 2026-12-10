// ============================================================================
// GAME.JS – Spelmotorn: körfysik, kollisioner, resor, betyg, dueller,
// laddning, kamera, väder, dygn och sparning. Kopplar ihop alla andra filer.
// ============================================================================
(function () {
    const U = MT.util, CFG = MT.CFG, $ = (id) => document.getElementById(id);
    const SAVE_KEY = 'mickels-taxi-v2';  // inställningar (sparplatserna finns i profiles.js)
    const SAVE_FIELDS = ['money', 'odo', 'rides', 'rating', 'ratingN', 'earned', 'hour', 'day', 'upgrades', 'duelsWon', 'duelsLost', 'arlanda', 'weatherMode',
        'cars', 'car', 'gas', 'awards', 'cities', 'fiveStars', 'nightRides', 'roofs', 'hops', 'splashes', 'coupons', 'raceBest'];

    const UPGRADES = [
        { id: 'ludicrous', name: 'Ludicrous+ Elmotorer', desc: 'Högre toppfart och råare acceleration från rödljusen. Passagerarna tappar hattarna.', cost: 350, max: 3 },
        { id: 'battery', name: '100D Batteripack & Värmepump', desc: '20 % lägre förbrukning per nivå – perfekt för 12-timmarspass i minusgrader.', cost: 300, max: 3 },
        { id: 'tires', name: 'Örby Gummi – nya vinterdäck', desc: 'Sitter som klister i kurvorna runt stan, även i snömodd.', cost: 250, max: 3 },
        { id: 'cooler', name: 'Chefens Minikyl: Soppshake & Dubbelkaffe', desc: '50/50 Xtra & Änglamark plus soppshake ger gladare chef och +25 % dricks.', cost: 400, max: 3 },
        { id: 'spiris', name: 'Spiris Automat-Bokföring i Bilen', desc: 'Ingen uppskjuten bokföring! +60 kr i avdragsbonus per körning.', cost: 500, max: 2 },
        { id: 'tint', name: 'Tonade rutor & ambientbelysning', desc: 'Passagerarna slappnar av. +0,15 stjärnor på varje omdöme.', cost: 320, max: 2 },
        { id: 'sc', name: 'Supercharger-abonnemang', desc: '25 % lägre laddpris på alla stationer per nivå.', cost: 450, max: 2 }
    ];

    const RIVAL_LOOK = [{ color: '#10b981', kind: 'suv' }, { color: '#f97316', kind: 'sedan' }, { color: '#8b5cf6', kind: 'suv' }];
    const RIVALS = (MT.CITY.rivals || ['Bolt-ligan', 'Kurirtaxi', 'City V.I.P.']).map((name, i) => Object.assign({ name }, RIVAL_LOOK[i % RIVAL_LOOK.length]));

    const G = (MT.Game = {
        input: { up: false, down: false, left: false, right: false, boost: false, horn: false, rocket: false },
        settings: { quality: 'auto' },
        started: false,
        paused: false,

        // ================= Start =================
        async boot() {
            this.loadSettings();
            MT.UI.cityPicker();
            MT.UI.startOptions(this);
            document.title = 'Mickels Taxi – ' + MT.CITY.name;
            const q = $('opt-quality');
            q.value = this.settings.quality || 'auto';
            $('opt-voices').checked = MT.Audio.voices;
            const coarse = matchMedia('(pointer: coarse)').matches;
            const quality = this.settings.quality === 'auto' ? (coarse || innerWidth < 800 ? 'low' : 'high') : this.settings.quality;
            this.quality = quality;
            if (this.settings.touch === undefined || this.settings.touchAuto) { this.settings.touch = coarse || 'ontouchstart' in window; this.settings.touchAuto = true; }

            const canvas = $('c');
            const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' }));
            this.maxPR = Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : 1.3);
            r.setPixelRatio(this.maxPR);
            r.setSize(innerWidth, innerHeight, false);
            this.scene = new THREE.Scene();
            this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.8, 3200);
            addEventListener('resize', () => this.resize());
            this.resize();

            const prog = (t, p) => MT.UI.loading(t, p);
            prog('Ritar upp ' + MT.CITY.name + '…', 0.08); await U.nextFrame();
            this.grid = MT.Grid.build(MT.MAP);
            prog('Kopplar ihop gator och korsningar…', 0.18); await U.nextFrame();
            this.graph = MT.RoadGraph.build(MT.MAP.roads);
            // årstid: vald på startskärmen, annars samma som i verkligheten
            const month = new Date().getMonth();
            const real = month >= 10 || month <= 2 ? 'winter' : month <= 4 ? 'spring' : month <= 7 ? 'summer' : 'autumn';
            this.season = ['winter', 'spring', 'summer', 'autumn'].includes(this.settings.season) ? this.settings.season : real;
            this.winter = this.season === 'winter';
            let step = 0.22;
            this.world = await MT.World.build(this.scene, this.grid, this.graph, { quality, winter: this.winter, season: this.season }, (t) => { step += 0.09; prog(t, Math.min(0.9, step)); });

            prog('Polerar Krutgumman…', 0.92); await U.nextFrame();
            this.car = MT.Vehicles.makeModelX();
            this.scene.add(this.car.group);
            this.spot = new THREE.SpotLight(0xfff2dd, 0, 95, 0.62, 0.6, 1);
            this.scene.add(this.spot, this.spot.target);
            this.traffic = MT.Traffic.build(this.scene, this.graph, this.grid, quality === 'low' ? 30 : CFG.trafficCount);
            this.traffic.honkCb = (d) => MT.Audio.trafficHonk(d);
            this.sea = MT.Traffic.buildSea(this.scene, MT.MAP);
            this.sea.hornCb = (d, n) => {
                MT.Audio.ferryHorn(d, n);
                const ft = MT.CITY.ferryToasts;
                if (this.started && d < 2200 && ft) MT.UI.toast(n > 1 ? ft.leave : ft.arrive);
            };
            this.buildMarkers();
            this.buildChargers();
            this.buildRivals();
            this.buildChargeRace();
            this.buildAds();
            this.routeMesh = null;

            MT.Profiles.ensure();
            this.newState();
            this.load();
            if (this.setCar) this.setCar(this.S.car || 'x', true);
            MT.UI.init(this, this.grid);
            MT.Profiles.bind(this);
            MT.UI.showTouch(false);
            this.bindKeys();
            document.addEventListener('visibilitychange', () => { if (document.hidden) { this.paused = true; MT.Radio.stop(); } else { this.paused = false; if (this.started && this.radioIdx >= 0) MT.Radio.play(this.radioIdx); } });

            prog('Klart! Mätaren står på ' + Math.round(this.S.odo / 10).toLocaleString('sv-SE') + ' mil.', 1);
            this.camIntroA = 0;
            this.last = performance.now();
            this.loop();
            MT.UI.ready();
            $('b-start').addEventListener('click', () => this.begin());
            q.addEventListener('change', () => { this.settings.quality = q.value; this.saveSettings(); MT.UI.loading('Grafikläget används nästa gång sidan laddas.', 1); });
        },

        newState() {
            this.S = {
                money: CFG.startMoney, odo: CFG.startOdometerKm, rides: 0, rating: CFG.startRating, ratingN: 60, earned: 0,
                hour: CFG.startHour, day: 1, weather: this.winter ? 'snow' : 'clear', weatherMode: 'auto', weatherT: 4, snowCover: this.winter ? 0.6 : 0, temp: this.winter ? -3 : 12,
                P: { x: MT.CITY.start.pos.x, y: MT.CITY.start.pos.y, h: MT.CITY.start.pos.angle, vx: 0, vy: 0, v: 0, steer: 0, battery: 82, lock: 0, z: 0, vz: 0 },
                upgrades: {}, duelsWon: 0, duelsLost: 0, arlanda: 0,
                cars: { x: true }, car: 'x', gas: 1, awards: {}, cities: {}, fiveStars: 0, nightRides: 0, roofs: 0, hops: 0, splashes: 0, coupons: [],
                offer: null, trip: null, duel: null, offerT: 3.5, surge: [], surgeT: 0
            };
            this.doors = 0; this.doorsTarget = 0;
            this.camMode = 'chase';
            this.camH = 0;
            this.rng = U.rng((Date.now() % 100000) + 7);
        },

        // vald starttid på startskärmen (15:00 om inget annat valts)
        startHourPick() { const h = Number(this.settings.hour); return isFinite(h) && h >= 0 && h < 24 ? h : CFG.startHour; },

        begin() {
            MT.Audio.voices = $('opt-voices').checked;
            MT.Audio.init();
            MT.Audio.applyVolumes();
            this.saveSettings();
            MT.UI.hideStart();
            MT.UI.showTouch(!!this.settings.touch);
            this.started = true;
            this.camMode = 'chase';
            this.snapCamera();
            this.radioIdx = this.settings.radio != null ? this.settings.radio : 0;
            setTimeout(() => { MT.Radio.play(this.radioIdx); }, 1200);
            const d = this.grid.districtAt(this.S.P.x, this.S.P.y);
            this.lastDistrict = d.name;
            const sd = this.settings.mode && this.scenarioDef ? this.scenarioDef(this.settings.mode) : null;
            if (!sd) {
                const atStart = Math.hypot(this.S.P.x - MT.CITY.start.pos.x, this.S.P.y - MT.CITY.start.pos.y) < 60;
                MT.UI.area(atStart ? MT.CITY.start.area : d.name);
                setTimeout(() => MT.UI.toast(atStart ? MT.CITY.start.toast : 'Passet fortsätter i ' + MT.CITY.name + ' – välkommen tillbaka bakom ratten!'), 1500);
                if (!('ontouchstart' in window)) setTimeout(() => MT.UI.toast('Tips: håll Mellanslag för Ludicrous-boost, F för falkvingarna.'), 5500);
            }
            this.S.hour = this.startHourPick();
            this.S.cities[MT.CITY.id] = true;
            this.refreshSurge();
            if (sd) this.startScenario(sd.id);
            this.lastHourInt = Math.floor(this.S.hour);
        },

        resize() {
            const w = innerWidth, h = innerHeight;
            this.renderer.setSize(w, h, false);
            this.camera.aspect = w / h;
            this.camera.fov = w / h < 0.8 ? 74 : w / h < 1.2 ? 66 : 58;
            this.camera.updateProjectionMatrix();
        },

        // ================= Inmatning =================
        bindKeys() {
            const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'boost', ShiftLeft: 'boost', KeyJ: 'rocket' };
            addEventListener('keydown', (e) => {
                if (!this.started) return;
                if (map[e.code]) { this.input[map[e.code]] = true; e.preventDefault(); }
                if (e.repeat) return;
                switch (e.code) {
                    case 'KeyH': MT.Audio.hornOn(); break;
                    case 'KeyF': this.toggleWings(); break;
                    case 'KeyR': this.startDuel(); break;
                    case 'KeyL': this.startChargeRace(); break;
                    case 'KeyC': this.cycleCamera(); break;
                    case 'KeyM': this.toggleMap(); break;
                    case 'KeyG': this.openShop(); break;
                    case 'KeyQ': this.cycleRadio(); break;
                    case 'Enter': case 'KeyY': this.acceptOffer(); break;
                    case 'KeyN': this.declineOffer(); break;
                    case 'Escape': if (this.modalOpen()) this.closeModals(); else this.openMenu(); break;
                }
            });
            addEventListener('keyup', (e) => {
                if (map[e.code]) this.input[map[e.code]] = false;
                if (e.code === 'KeyH') MT.Audio.hornOff();
            });
            addEventListener('blur', () => { for (const k in this.input) this.input[k] = false; MT.Audio.hornOff(); });
        },

        modalOpen() { return !$('shop').classList.contains('hidden') || !$('menu').classList.contains('hidden') || !$('bigmap').classList.contains('hidden') || !$('profiles').classList.contains('hidden'); },
        closeModals() { $('shop').classList.add('hidden'); $('menu').classList.add('hidden'); $('bigmap').classList.add('hidden'); $('profiles').classList.add('hidden'); },
        openShop() { this.closeModals(); MT.UI.shop(this.S, UPGRADES); $('shop').classList.remove('hidden'); },
        openMenu() { this.closeModals(); MT.UI.syncMenu(); $('menu').classList.remove('hidden'); },
        toggleMap(force) {
            const el = $('bigmap');
            const open = force != null ? force : el.classList.contains('hidden');
            this.closeModals();
            if (open) { el.classList.remove('hidden'); MT.UI.drawBigMap(this.uiState()); }
        },
        cycleCamera() {
            this.camMode = this.camMode === 'chase' ? 'heli' : this.camMode === 'heli' ? 'hood' : 'chase';
            MT.UI.toast({ chase: 'Kamera: bakom bilen', heli: 'Kamera: helikopter', hood: 'Kamera: förarplats' }[this.camMode], '', 1.5);
        },
        cycleRadio() {
            MT.Audio.init();
            const n = MT.Radio.cycle();
            this.radioIdx = MT.Radio.index;
            this.settings.radio = this.radioIdx; this.saveSettings();
            MT.UI.toast(n, '', 2);
        },
        toggleWings() {
            const P = this.S.P;
            if (Math.abs(P.v) > 6) { MT.UI.toast('Stanna först – falkvingarna är inga luftbromsar.', 'warn', 2); return; }
            this.doorsTarget = this.doorsTarget > 0.5 ? 0 : 1;
            MT.Audio.wings(this.doorsTarget > 0.5);
        },
        setWeatherMode(m) {
            const S = this.S;
            S.weatherMode = m;
            if (m !== 'auto') S.weather = m;
            this.save();
        },

        rescue() {
            const P = this.S.P;
            const n = this.graph.nearest(P.x, P.y);
            if (!n) return;
            Object.assign(P, { x: n.x - n.dy * 3, y: n.y + n.dx * 3, h: Math.atan2(n.dy, n.dx), vx: 0, vy: 0, v: 0, z: 0, vz: 0 });
            if (this.carBlocked(P.x, P.y, P.h)) { P.x = n.x; P.y = n.y; }
            this.snapCamera();
            this.closeModals();
            MT.UI.toast('Bärgaren flyttade Krutgumman till ' + n.edge.name + '.');
        },

        adaptResolution(dt) {
            this.playT = (this.playT || 0) + dt;
            if (this.playT < 6) return;
            this.fpsAcc = (this.fpsAcc || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
            if (this.fpsAcc < 3) return;
            const avg = this.fpsAcc / this.fpsN;
            this.fpsAcc = 0; this.fpsN = 0;
            const r = this.renderer, pr = r.getPixelRatio();
            if (avg > 1 / 26 && pr > 0.8) { r.setPixelRatio(Math.max(0.8, pr - 0.15)); this.resize(); }
            else if (avg < 1 / 55 && pr < this.maxPR) { r.setPixelRatio(Math.min(this.maxPR, pr + 0.1)); this.resize(); }
        },

        // ================= Uppgraderingar =================
        lvl(id) { return this.S.upgrades[id] || 0; },
        upgradeCost(u) { return Math.round(u.cost * Math.pow(1.5, this.lvl(u.id))); },
        buy(u) {
            const c = this.upgradeCost(u);
            if (this.S.money < c || this.lvl(u.id) >= u.max) return;
            this.S.money -= c;
            this.S.upgrades[u.id] = this.lvl(u.id) + 1;
            MT.Audio.cash();
            MT.UI.toast(u.name + ' – nivå ' + this.S.upgrades[u.id] + '!', 'money');
            MT.UI.shop(this.S, UPGRADES);
            this.save();
        },
        stats() {
            const L = this.lvl.bind(this);
            // Roadstern har egna grundvärden; uppgraderingarna gäller båda bilarna
            const C = this.activeCar === 'roadster' ? CFG.roadster : CFG.car;
            const rl = this.rocketLevel ? this.rocketLevel() : 0;
            return {
                base: C,
                boostAcc: rl > 0 && this.S.gas > 0.05 ? CFG.rocket.boostAcc : 1.35,
                maxSpeed: C.maxSpeed + 4 * L('ludicrous'),
                accel: C.accel + 1.8 * L('ludicrous'),
                drainMul: Math.pow(0.8, L('battery')) * (C.drainMul || 1),
                grip: C.grip + 1.2 * L('tires'),
                snowGrip: C.snowGrip + 1.4 * L('tires'),
                tipMul: 1 + 0.25 * L('cooler'),
                flat: 60 * L('spiris'),
                starBonus: 0.15 * L('tint'),
                chargeMul: 1 - 0.25 * L('sc')
            };
        },

        // ================= Markörer, laddare, rivaler =================
        buildMarkers() {
            const grad = document.createElement('canvas');
            grad.width = 4; grad.height = 128;
            const g = grad.getContext('2d');
            const gr = g.createLinearGradient(0, 0, 0, 128);
            gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
            g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
            const tex = new THREE.CanvasTexture(grad);
            const make = (color) => {
                const grp = new THREE.Group();
                const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 80, 20, 1, true), new THREE.MeshBasicMaterial({ color, map: tex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
                beam.position.y = 40;
                const ring = new THREE.Mesh(new THREE.RingGeometry(8.5, 10.5, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
                ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25;
                grp.add(beam, ring);
                grp.visible = false;
                grp.userData = { ring, beam };
                this.scene.add(grp);
                return grp;
            };
            this.mkPick = make(0x36d67c);
            this.mkDest = make(0x3ea6ff);
            this.mkDuel = make(0xff5a3c);
            this.passenger = MT.Vehicles.makePassenger(U.rng(3));
            this.passenger.visible = false;
            this.scene.add(this.passenger);
        },

        buildChargers() {
            const Y = MT.LAND_Y;
            const parts = [];
            const box = new THREE.BoxGeometry(1, 1, 1);
            const glowPos = [];
            for (const c of MT.MAP.chargers) {
                const ang = -Math.atan2(c.dir.y, c.dir.x);
                for (let k = 0; k < 6; k++) {
                    const o = (k - 2.5) * 4.2;
                    const x = c.cx + c.dir.x * o + c.normal.x * 7, y = c.cy + c.dir.y * o + c.normal.y * 7;
                    parts.push({ geo: box, color: '#f2f2f2', matrix: U.m4(x, Y + 1.0, y, 0, ang, 0, 0.45, 2.0, 0.75) });
                    parts.push({ geo: box, color: '#c8202a', matrix: U.m4(x, Y + 1.75, y, 0, ang, 0, 0.47, 0.35, 0.77) });
                    glowPos.push(x, Y + 2.1, y);
                }
                const sx = c.cx - c.normal.x * 14 + c.dir.x * 16, sy = c.cy - c.normal.y * 14 + c.dir.y * 16;
                parts.push({ geo: box, color: '#2a2d31', matrix: U.m4(sx, Y + 3.5, sy, 0, 0, 0, 0.3, 7, 0.3) });
                const tex = U.textTexture('SUPERCHARGER', { w: 512, h: 96, bg: '#c8202a', color: '#fff', font: '800 54px Barlow, Arial' });
                const sign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 0.2), new THREE.MeshBasicMaterial({ map: tex }));
                sign.position.set(sx, Y + 7.3, sy);
                sign.rotation.y = -Math.atan2(c.normal.y, c.normal.x) + Math.PI / 2;
                this.scene.add(sign);
            }
            this.scene.add(new THREE.Mesh(U.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
            const gg = new THREE.BufferGeometry();
            gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
            this.chargeGlow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.8, color: 0xff3344, map: U.glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
            this.scene.add(this.chargeGlow);
        },

        buildRivals() {
            this.rivals = RIVALS.map((r) => {
                const mesh = MT.Vehicles.makeCar(r.kind, r.color);
                const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.textTexture(r.name, { w: 512, h: 96, color: '#fff', stroke: r.color, strokeWidth: 10, font: '800 56px Barlow, Arial' }), depthTest: false, transparent: true, sizeAttenuation: false }));
                label.scale.set(0.22, 0.042, 1);
                label.position.y = 3.2;
                mesh.add(label);
                mesh.visible = false;
                this.scene.add(mesh);
                return Object.assign({ mesh, x: 0, y: 0, h: 0 }, r);
            });
            this.rivalIdx = 0;
        },

        // ================= Spara / ladda =================
        // Sparas på den förare som är vald (se profiles.js)
        save() {
            if (this.noSave) return;
            try {
                const S = this.S, P = S.P;
                const data = { P: { x: P.x, y: P.y, h: P.h, battery: P.battery }, city: MT.CITY.id };
                for (const k of SAVE_FIELDS) data[k] = S[k];
                // står bilen på ett tak sparas senaste platsen på marken
                const here = P.z > 0.5 ? this.lastGround : { x: P.x, y: P.y, h: P.h };
                data.places = Object.assign({}, this.places || {}, here ? { [MT.placeKey()]: here } : {});
                MT.Profiles.write(MT.Profiles.activeId(), data);
            } catch (e) { /* lagring saknas */ }
        },
        load() {
            try {
                const d = MT.Profiles.read(MT.Profiles.activeId());
                if (!d) return;
                const S = this.S;
                Object.assign(S, { money: d.money, odo: d.odo, rides: d.rides, rating: d.rating, ratingN: d.ratingN, earned: d.earned || 0, day: d.day || 1, upgrades: d.upgrades || {}, duelsWon: d.duelsWon || 0, duelsLost: d.duelsLost || 0, arlanda: d.arlanda || 0, weatherMode: d.weatherMode || 'auto' });
                for (const k of SAVE_FIELDS) if (d[k] != null && S[k] == null) S[k] = d[k];
                for (const k of ['cars', 'car', 'awards', 'cities', 'fiveStars', 'nightRides', 'roofs', 'hops', 'splashes', 'coupons', 'raceBest']) if (d[k] != null) S[k] = d[k];
                if (!S.cars || !S.cars[S.car]) S.car = 'x';
                // Var bilen står sparas per stad; batteriet följer med mellan städerna
                this.places = d.places || (d.P ? { stockholm: { x: d.P.x, y: d.P.y, h: d.P.h } } : {});
                const here = this.places[MT.placeKey()];
                if (here && !this.grid.blocked(here.x, here.y)) Object.assign(S.P, { x: here.x, y: here.y, h: here.h });
                if (d.P && d.P.battery != null) S.P.battery = d.P.battery;
                if (S.weatherMode !== 'auto') S.weather = S.weatherMode;
            } catch (e) { /* trasig sparfil */ }
        },
        // Börja om: nollställer bara den förare som är vald
        resetSave() {
            this.places = {};
            const keepHour = this.S.hour;
            this.newState();
            this.S.hour = keepHour;
            if (this.setCar) this.setCar('x', true);
            this.save();
            this.clearTrip(); this.endDuel();
            this.closeModals();
            MT.UI.toast('Nytt pass! Kassan är tillbaka på 450 kr.');
        },
        // Byt förare. Mitt i ett pass laddas sidan om så att allt börjar rent.
        switchProfile(id, skipSave) {
            if (skipSave) this.noSave = true;
            if (this.started) {
                this.save();
                this.noSave = true;   // inget mer sparas innan sidan laddats om
                MT.Profiles.setActive(id);
                MT.UI.fade('Byter förare…', true);
                setTimeout(() => location.reload(), 400);
                return;
            }
            MT.Profiles.setActive(id);
            this.noSave = false;
            this.places = {};
            this.newState();
            this.load();
            if (this.setCar) this.setCar(this.S.car || 'x', true);
            this.placeCar();
            MT.Profiles.chip();
            MT.Profiles.close();
        },

        // Kunder kliver bara in och ur på gatan, inte uppe på ett tak
        onRoof(d) {
            const P = this.S.P;
            if (!(P.z > 0.5)) return true;
            if (!this.roofNagT || this.time - this.roofNagT > 5) { this.roofNagT = this.time; MT.UI.toast('Kunden står nere på gatan och vinkar. Landa först!', 'warn', 3); }
            return false;
        },

        loadSettings() {
            try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SAVE_KEY + '-settings') || '{}')); } catch (e) { /* */ }
            const A = MT.Audio;
            if (this.settings.vol) Object.assign(A.vol, this.settings.vol);
            if (this.settings.voices != null) A.voices = this.settings.voices;
        },
        saveSettings() {
            this.settings.vol = MT.Audio.vol;
            this.settings.voices = MT.Audio.voices;
            try { localStorage.setItem(SAVE_KEY + '-settings', JSON.stringify(this.settings)); } catch (e) { /* */ }
        },

        // ================= Spelloop =================
        loop() {
            requestAnimationFrame(() => this.loop());
            const now = performance.now();
            const dt = Math.min(0.05, (now - this.last) / 1000);
            this.last = now;
            this.time = (this.time || 0) + dt;
            if (!this.started) { this.intro(dt); return; }
            if (this.paused) return;
            this.realDt = dt;
            const frozen = !$('shop').classList.contains('hidden') || !$('menu').classList.contains('hidden') || !$('profiles').classList.contains('hidden') || !!this.convo || !!this.dilemma || !!this.coupon;
            if (!frozen) this.update(dt * (this.peek ? 0.15 : 1));
            this.render();
            this.adaptResolution(dt);
        },

        intro(dt) {
            this.camIntroA += dt * 0.035;
            const sd = this.settings.mode && this.scenarioDef ? this.scenarioDef(this.settings.mode) : null;
            const I = sd ? { x: sd.bar.x, y: sd.bar.y, r: 260 } : MT.CITY.start.intro, cx = I.x, cy = I.y, R = I.r;
            this.camera.position.set(cx + Math.cos(this.camIntroA) * R, sd ? 90 : 170, cy + Math.sin(this.camIntroA) * R);
            this.camera.lookAt(cx, sd ? 10 : 30, cy);
            this.S.hour = sd ? sd.hour : this.startHourPick();
            this.envUpdate(dt);
            this.world.update(dt, this.camera, this.time);
            this.sea.update(dt, this.S.hour, this.world.env.night, this.S.P);
            this.traffic.update(dt, { x: cx, y: cy, h: 0, v: 0 }, this.world.env.night, MT.Shaders.uniforms.uFogFar.value);
            this.placeCar();
            this.render();
        },

        render() {
            // städer med backar: kameran lyfts lika mycket som marken den tittar på
            const cam = this.camera, P = this.S && this.S.P;
            const lift = MT.Terrain.on ? MT.Terrain.cameraLift(cam, P) : 0;
            if (lift) {
                cam.position.y += lift; cam.updateMatrixWorld();
                if (this.world && this.world.precipMat) this.world.precipMat.uniforms.uCam.value.y += lift;
            }
            this.renderer.render(this.scene, this.camera);
            if (lift) { cam.position.y -= lift; cam.updateMatrixWorld(); }
        },

        update(dt) {
            const S = this.S, P = S.P;
            // tid
            S.hour += (dt * CFG.gameMinutesPerSecond * (this.clockScale || 1)) / 60;
            if (S.hour >= 24) { S.hour -= 24; S.day++; }
            const hi = Math.floor(S.hour);
            if (hi !== this.lastHourInt) {
                this.lastHourInt = hi;
                const bells = MT.CITY.bells;
                const d = bells ? Math.hypot(P.x - bells.x, P.y - bells.y) : 1e9;
                if (d < 1100) MT.Audio.bell(Math.max(0.15, 1 - d / 1100), 3);
                if (hi % 2 === 0) this.refreshSurge();
            }
            this.weatherUpdate(dt);

            const st = this.stats();
            this.physics(dt, st);
            const hits = this.traffic.update(dt, P, this.world.env.night, MT.Shaders.uniforms.uFogFar.value);
            for (const h of hits) {
                P.x += h.nx * h.depth; P.y += h.ny * h.depth;
                const vn = P.vx * h.nx + P.vy * h.ny;
                if (vn < 0) { P.vx -= vn * 1.4 * h.nx; P.vy -= vn * 1.4 * h.ny; }
                this.impact(Math.abs(vn) + 2, true);
            }
            this.doors += U.clamp(this.doorsTarget - this.doors, -dt * 0.9, dt * 0.9);
            if (Math.abs(P.v) > 7 && this.doorsTarget > 0 && !(S.trip && (S.trip.phase === 'boarding' || S.trip.phase === 'alighting'))) { this.doorsTarget = 0; MT.Audio.wings(false); }

            this.missions(dt, st);
            this.duelUpdate(dt, st);
            this.raceUpdate(dt, st);
            this.adsUpdate(dt);
            this.charging(dt, st);
            this.camUpdate(dt);
            this.placeCar();
            this.envUpdate(dt);
            this.world.update(dt, this.camera, this.time);
            this.sea.update(dt, S.hour, this.world.env.night, P);
            this.markers(dt);

            // distrikt
            this.distT = (this.distT || 0) - dt;
            if (this.distT <= 0) {
                this.distT = 0.6;
                const d = this.grid.districtAt(P.x, P.y).name;
                if (d !== this.lastDistrict) { this.lastDistrict = d; MT.UI.area(d); }
            }
            // ljud
            const wd = this.grid.waterNear(P.x, P.y);
            MT.Audio.update(dt, {
                speed: P.v, throttle: this.input.up && P.battery > 0, braking: this.input.down, boost: this.boosting, inCar: true,
                snow: S.snowCover > 0.3, skid: this.skid, charging: !!this.chargeState, night: this.world.env.night > 0.5,
                waterDist: wd, weather: S.weather, city: (MT.CITY.cityDistricts || []).includes(this.lastDistrict)
            });
            if (this.input.boost && !this.wasBoost && this.boosting) MT.Audio.boost();
            this.wasBoost = this.input.boost && this.boosting;
            // gränssnitt
            const us = this.uiState();
            MT.UI.hud(us, dt);
            MT.UI.trip(us);
            this.miniT = (this.miniT || 0) - dt;
            if (this.miniT <= 0) { this.miniT = 1 / 30; MT.UI.drawMinimap(us); }
            if (!$('bigmap').classList.contains('hidden')) { this.bigT = (this.bigT || 0) - dt; if (this.bigT <= 0) { this.bigT = 0.5; MT.UI.drawBigMap(us); } }
            this.saveT = (this.saveT || 10) - dt;
            if (this.saveT <= 0) { this.saveT = 10; this.save(); }
        },

        uiState() {
            const S = this.S, st = this.stats();
            const targets = [];
            const T = S.trip;
            if (T) {
                if (T.phase === 'pickup' || T.phase === 'boarding' || T.phase === 'waiting') targets.push({ x: T.pickup.px, y: T.pickup.py, color: '#36d67c' });
                else targets.push({ x: T.dest.px, y: T.dest.py, color: '#3ea6ff' });
            }
            if (S.duel) targets.push({ x: S.duel.finish.px, y: S.duel.finish.py, color: '#ff5a3c' });
            if (S.race) targets.push({ x: this.raceCharger.cx, y: this.raceCharger.cy, color: '#ff4d5e' });
            return {
                P: S.P, money: S.money, rating: S.rating, rides: S.rides, odo: S.odo, hour: S.hour, weather: S.weather, temp: S.temp,
                input: this.input, trip: S.trip, duel: S.duel, surge: S.surge, camH: this.camH,
                routePts: this.route && this.route.pts, routeLen: this.route ? this.route.len : 0, routeColor: this.routeColor || '#3ea6ff',
                targets, rivals: this.rivals.concat(this.racers).map((r) => ({ x: r.x, y: r.y, color: r.color, visible: r.mesh.visible })),
                race: S.race, racePrice: S.race ? this.racePrice(S.race.pos) : 0, chargerDist: this.nearestChargerDist(),
                rangeM: Math.max(0, S.P.battery) / (CFG.battery.drainPerMeter * st.drainMul)
            };
        },

        // ================= Körfysik =================
        carBlocked(x, y, h) {
            const c = Math.cos(h), s = Math.sin(h);
            const pts = [[2.35, 0.92], [2.35, -0.92], [-2.35, 0.92], [-2.35, -0.92], [0, 1.0], [0, -1.0], [2.55, 0], [-2.55, 0], [1.2, 1.0], [-1.2, -1.0], [1.2, -1.0], [-1.2, 1.0]];
            for (const [lx, ly] of pts) if (this.grid.blocked(x + c * lx - s * ly, y + s * lx + c * ly)) return true;
            return false;
        },

        physics(dt, st) {
            const S = this.S, P = S.P, I = this.input, C = st.base || CFG.car;
            const locked = P.lock > 0 || (S.duel && S.duel.state === 'countdown');
            if (P.lock > 0) P.lock -= dt;
            const fx = Math.cos(P.h), fy = Math.sin(P.h);
            let vF = P.vx * fx + P.vy * fy;
            let vS = -P.vx * fy + P.vy * fx;
            const onPark = this.grid.typeAt(P.x, P.y) === MT.T.PARK;
            const racing = S.race && S.race.state !== 'done';
            const empty = P.battery <= 0 && !racing;
            this.boosting = !locked && I.boost && I.up && P.battery > 5;
            let maxV = empty ? CFG.battery.crawlSpeed : st.maxSpeed * (this.boosting ? C.boostMul : 1);
            if (onPark) maxV = Math.min(maxV, 11);
            if (this.doors > 0.3) maxV = Math.min(maxV, 4);
            const steerIn = (I.right ? 1 : 0) - (I.left ? 1 : 0);
            P.steer += (steerIn - P.steer) * Math.min(1, dt * 7);
            if (locked) {
                vF *= Math.max(0, 1 - dt * 6);
            } else {
                if (I.up) {
                    if (vF < -0.5) vF += C.brake * dt;
                    else {
                        const a = st.accel * (this.boosting ? st.boostAcc : 1) * Math.max(0, 1 - Math.pow(Math.max(0, vF) / maxV, 2));
                        vF += a * dt;
                    }
                } else if (I.down) {
                    if (vF > 0.5) vF -= C.brake * dt;
                    else vF = Math.max(-C.reverseMax, vF - st.accel * 0.6 * dt);
                } else {
                    vF *= 1 - dt * 0.45;
                    if (Math.abs(vF) < 0.15) vF = 0;
                }
                if (vF > maxV) vF -= (vF - maxV) * Math.min(1, dt * 2);
            }
            // backar: tyngdkraften drar bilen nedför, uppför går det trögare
            let grade = 0;
            if (MT.Terrain.on && !(P.z > 0.3)) { grade = MT.Terrain.slope(P.x, P.y, fx, fy); vF -= 9.81 * grade * dt; }
            this.grade = grade;
            vF -= vF * C.drag * dt * (onPark ? 4 : 1);
            const grip = S.snowCover > 0.3 ? U.lerp(st.grip, st.snowGrip, Math.min(1, S.snowCover)) : st.grip;
            vS *= Math.exp(-grip * dt);
            this.skid = Math.abs(vS) > 3.5;
            // styrning
            const sp = Math.abs(vF);
            const rate = C.steerRate * P.steer * U.clamp(sp / 4.5, 0, 1) * (1 - 0.5 * U.clamp(sp / 32, 0, 1)) * (vF >= 0 ? 1 : -1);
            const oldH = P.h;
            P.h += rate * dt;
            if (this.carBlocked(P.x, P.y, P.h) && !this.carBlocked(P.x, P.y, oldH)) P.h = oldH;
            const nfx = Math.cos(P.h), nfy = Math.sin(P.h);
            P.vx = nfx * vF - nfy * vS;
            P.vy = nfy * vF + nfx * vS;
            // flytta med kollision
            const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
            const before = Math.hypot(P.vx, P.vy);
            if (!this.carBlocked(nx, ny, P.h)) { P.x = nx; P.y = ny; }
            else if (!this.carBlocked(nx, P.y, P.h)) { P.x = nx; P.vy *= -0.2; P.vx *= 0.7; }
            else if (!this.carBlocked(P.x, ny, P.h)) { P.y = ny; P.vx *= -0.2; P.vy *= 0.7; }
            else { P.vx *= -0.25; P.vy *= -0.25; }
            const after = Math.hypot(P.vx, P.vy);
            if (before - after > 3) this.impact(before - after, false);
            // om vi ändå fastnat (t.ex. snurrat in i ett hörn): knuffa ut
            if (this.carBlocked(P.x, P.y, P.h)) {
                for (let r = 1; r < 12; r++) {
                    let done = false;
                    for (let a = 0; a < 8; a++) {
                        const tx = P.x + Math.cos(a * 0.785) * r, ty = P.y + Math.sin(a * 0.785) * r;
                        if (!this.carBlocked(tx, ty, P.h)) { P.x = tx; P.y = ty; done = true; break; }
                    }
                    if (done) break;
                }
            }
            P.v = P.vx * nfx + P.vy * nfy;
            // batteri & mätare
            const moved = Math.hypot(P.vx, P.vy) * dt;
            S.odo += moved / 1000;
            P.battery -= moved * CFG.battery.drainPerMeter * st.drainMul * (this.boosting ? CFG.battery.boostDrainMul : 1) * U.clamp(1 + grade * (vF >= 0 ? 4 : -4), 0.4, 1.8) + dt * 0.002;
            if (P.battery < 0) P.battery = 0;
            if (racing && P.battery < 0.5) P.battery = 0.5;
            if (P.battery < 15 && !this.lowWarned) { this.lowWarned = true; MT.Audio.lowBattery(); MT.UI.toast('Batteriet under 15 %! Tryck på Snabbladda för laddracet på 222:an, eller följ de röda ljuspelarna till närmaste Supercharger.', 'warn', 6); }
            if (P.battery > 25) this.lowWarned = false;
            if (P.battery <= 0 && !this.emptyWarned) { this.emptyWarned = true; MT.UI.toast('Batteriet är slut! Krutgumman kryper fram till närmaste laddare.', 'warn', 5); }
            if (P.battery > 2) this.emptyWarned = false;
        },

        impact(k, car) {
            const S = this.S;
            if (k < 2.5) return;
            MT.Audio.bump(k / 14);
            this.shake = Math.min(1, (this.shake || 0) + k / 16);
            const T = S.trip;
            if (T && T.phase === 'riding' && k > 4) {
                T.collisions++;
                const lines = ['Aj! Min latte!', 'Hallå, det där var en husvägg!', 'Jag betalade inte för krocktest.', 'Var det där verkligen nödvändigt?', 'Mitt nackskydd har nackspärr nu.'];
                if (!this.yelpT || this.time - this.yelpT > 3) { this.yelpT = this.time; MT.UI.toast('”' + lines[Math.floor(this.rng() * lines.length)] + '”', 'quote', 2.5); }
            }
        },

        placeCar() {
            const S = this.S, P = S.P, car = this.car;
            car.group.position.set(P.x, MT.LAND_Y + (P.z || 0), P.y);
            car.group.rotation.y = -P.h;
            const sp = P.v;
            const lean = U.clamp(-P.steer * Math.abs(sp) / 30, -1, 1);
            car.body.rotation.x = lean * 0.04;
            const acc = (sp - (this.prevV || 0)) / Math.max(0.001, this.lastDt || 0.016);
            this.prevV = sp;
            car.body.rotation.z = U.lerp(car.body.rotation.z, U.clamp(-acc * 0.004, -0.04, 0.04), 0.1);
            for (let i = 0; i < 4; i++) {
                const w = car.wheels[i];
                w.rotation.z -= (sp / 0.39) * (this.lastDt || 0.016);
                if (i < 2) w.rotation.y = -P.steer * 0.45;
            }
            car.setDoors(this.easeDoor(this.doors));
            const night = this.world.env.night;
            car.setSign(!(S.trip && S.trip.phase !== 'pickup'), night);
            car.setBrake(this.input.down && sp > 0.5, night);
        },
        easeDoor(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; },

        // ================= Väder & miljö =================
        weatherUpdate(dt) {
            const S = this.S;
            if (S.weatherMode === 'auto') {
                S.weatherT -= (dt * CFG.gameMinutesPerSecond) / 60;
                if (S.weatherT <= 0) {
                    S.weatherT = 3 + this.rng() * 6;
                    const r = this.rng();
                    const nw = this.winter ? (r < 0.55 ? 'snow' : 'clear') : r < 0.3 ? 'rain' : 'clear';
                    if (nw !== S.weather) { S.weather = nw; MT.UI.toast({ snow: 'Det börjar snöa över ' + MT.CITY.name + '.', rain: 'Regnet kommer – håll avståndet.', clear: 'Det klarnar upp.' }[nw], '', 3); }
                }
            } else S.weather = S.weatherMode;
            if (this.winter || S.weather === 'snow') {
                const target = S.weather === 'snow' ? 1 : this.winter ? 0.6 : 0;
                S.snowCover += U.clamp(target - S.snowCover, -dt * 0.004, dt * 0.01);
            } else S.snowCover = Math.max(0, S.snowCover - dt * 0.01);
            const base = { winter: -6, spring: 8, summer: 19, autumn: 7 }[this.season] || 10;
            S.temp = Math.round(base + 5 * Math.sin(((S.hour - 9) / 24) * Math.PI * 2) + (S.weather === 'snow' && !this.winter ? -base - 1 : S.weather === 'snow' ? 1 : 0));
        },

        envUpdate(dt) {
            const S = this.S, W = this.world;
            W.setEnvironment(S.hour, S.weather, S.snowCover, this.camera);
            W.setWeather(S.weather, this.camera.position, this.time);
            const night = W.env.night, P = S.P;
            const uni = MT.Shaders.uniforms;
            const fx = Math.cos(P.h), fy = Math.sin(P.h);
            const dCar = MT.Terrain.D(P.x, P.y);
            uni.uHeadPos.value.set(P.x + fx * 2.3, MT.LAND_Y + 0.85 + dCar + (P.z || 0), P.y + fy * 2.3);
            uni.uHeadDir.value.set(fx, -0.13, fy).normalize();
            uni.uHeadOn.value = this.started ? U.smooth(0.25, 0.7, night) : 0;
            this.spot.position.copy(uni.uHeadPos.value);
            this.spot.target.position.set(P.x + fx * 25, MT.LAND_Y + MT.Terrain.D(P.x + fx * 25, P.y + fy * 25), P.y + fy * 25);
            this.spot.intensity = this.started ? night * 1.6 : 0;
            this.envPaintT = (this.envPaintT || 0) - dt;
            if (this.envPaintT <= 0) {
                this.envPaintT = 1.5;
                MT.Vehicles.paintEnv(uni.uSkyTop.value, uni.uSkyHor.value, uni.uGndAmb.value.clone().multiplyScalar(1.4), night);
            }
            this.chargeGlow.material.opacity = 0.35 + night * 0.65;
        },

        // ================= Kamera =================
        snapCamera() {
            const P = this.S.P;
            this.camH = P.h;
            this.camPos = new THREE.Vector3(P.x - Math.cos(P.h) * 11, MT.LAND_Y + 5, P.y - Math.sin(P.h) * 11);
            this.camLook = new THREE.Vector3(P.x, MT.LAND_Y + 1.2, P.y);
        },

        camUpdate(dt) {
            const P = this.S.P, cam = this.camera;
            if (!this.camPos) this.snapCamera();
            this.lastDt = dt;
            if (this.peekCam && this.peekCam()) return;
            if (this.debugCam) {
                const d = this.debugCam;
                cam.position.set(d.x, d.y, d.z); cam.lookAt(d.lx, d.ly, d.lz);
                this.car.group.visible = true;
                return;
            }
            const sp = Math.abs(P.v);
            let target = P.h;
            if (P.v < -1.5) target = P.h;
            this.camH += U.angleDiff(this.camH, target) * Math.min(1, dt * (this.camMode === 'hood' ? 20 : 3.2));
            const fx = Math.cos(this.camH), fy = Math.sin(this.camH);
            const Y = MT.LAND_Y + (P.z || 0);
            let dist, hgt, lookAhead, lookH;
            if (this.camMode === 'heli') { dist = 38; hgt = 62; lookAhead = 14; lookH = 0; }
            else if (this.camMode === 'hood') { dist = -0.2; hgt = 1.45; lookAhead = 30; lookH = 1.1; }
            else { dist = 10.5 + sp * 0.09; hgt = 4.1 + sp * 0.025; lookAhead = 7; lookH = 1.3; }
            if (this.camMode === 'chase' && !(P.z > 0.8)) {
                for (let d = 2; d < dist; d += 1) {
                    const x = P.x - fx * d, y = P.y - fy * d;
                    const t = this.grid.typeAt(x, y);
                    if (t === MT.T.BUILDING || t === MT.T.LANDMARK) { dist = Math.max(3, d - 1.2); hgt += 2.5; break; }
                }
            }
            const want = new THREE.Vector3(P.x - fx * dist, Y + hgt, P.y - fy * dist);
            const look = new THREE.Vector3(P.x + fx * lookAhead, Y + lookH, P.y + fy * lookAhead);
            const k = this.camMode === 'hood' ? 1 : 1 - Math.exp(-dt * 6);
            this.camPos.lerp(want, k);
            this.camLook.lerp(look, this.camMode === 'hood' ? 1 : 1 - Math.exp(-dt * 8));
            cam.position.copy(this.camPos);
            if (this.shake > 0) {
                cam.position.x += (Math.random() - 0.5) * this.shake * 0.6;
                cam.position.y += (Math.random() - 0.5) * this.shake * 0.4;
                this.shake = Math.max(0, this.shake - dt * 2.5);
            }
            cam.lookAt(this.camLook);
            const baseFov = cam.aspect < 0.8 ? 74 : cam.aspect < 1.2 ? 66 : 58;
            const fov = baseFov + (this.boosting ? 8 : 0) + Math.min(6, sp * 0.12);
            if (Math.abs(cam.fov - fov) > 0.1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
            this.car.group.visible = this.camMode !== 'hood';
        },

        // ================= Prishöjning =================
        refreshSurge() {
            const S = this.S, hs = MT.MAP.hotspots.slice();
            S.surge = [];
            const n = 2 + Math.floor(this.rng() * 2);
            for (let i = 0; i < n && hs.length; i++) {
                const name = hs.splice(Math.floor(this.rng() * hs.length), 1)[0];
                const s = MT.MAP.stops.find((x) => x.name === name);
                if (!s) continue;
                S.surge.push({ name, x: s.px, y: s.py, r: 200 + this.rng() * 140, mul: Math.round((1.2 + this.rng() * 0.9) * 10) / 10 });
            }
        },
        surgeAt(x, y) {
            let m = 1;
            for (const z of this.S.surge) if (Math.hypot(x - z.x, y - z.y) < z.r) m = Math.max(m, z.mul);
            return m;
        },

        // ================= Resor =================
        isNight() { const h = this.S.hour; return h >= 22 || h < 6; },

        makeOffer() {
            const S = this.S, P = S.P, stops = MT.MAP.stops, rng = this.rng;
            const near = stops.filter((s) => { const d = Math.hypot(s.px - P.x, s.py - P.y); return d > 120 && d < 1500; });
            const pool = near.length ? near : stops;
            pool.sort((a, b) => Math.hypot(a.px - P.x, a.py - P.y) - Math.hypot(b.px - P.x, b.py - P.y));
            const pickup = pool[Math.floor(Math.pow(rng(), 1.6) * pool.length)];
            let dest;
            if (rng() < 0.07) {
                const A = MT.MAP.airport;
                dest = { name: A.name, px: A.x, py: A.y, kind: 'airport' };
            } else {
                const far = stops.filter((s) => s !== pickup && Math.hypot(s.px - pickup.px, s.py - pickup.py) > 550);
                dest = far[Math.floor(rng() * far.length)];
            }
            const r1 = this.graph.route(P.x, P.y, pickup.px, pickup.py);
            const r2 = this.graph.route(pickup.px, pickup.py, dest.px, dest.py);
            if (!r1 || !r2) return null;
            const surge = this.surgeAt(pickup.px, pickup.py);
            const night = this.isNight();
            let fare = dest.kind === 'airport' ? MT.CITY.airport.fare : CFG.fare.base + CFG.fare.perMeter * r2.len;
            fare *= (night ? CFG.fare.nightMul : 1) * surge;
            const PS = MT.PASSENGERS;
            const passenger = {
                name: PS.names[Math.floor(rng() * PS.names.length)],
                rating: Math.round((4.55 + rng() * 0.45) * 100) / 100,
                seed: Math.floor(rng() * 1e6),
                voice: Math.floor(rng() * 4), pitch: 0.85 + rng() * 0.4
            };
            return { pickup, dest, passenger, fare: Math.round(fare), toPickLen: r1.len, tripLen: r2.len, surge, night, t: CFG.offerTimeout };
        },

        acceptOffer() {
            const S = this.S, o = S.offer;
            if (!o) return;
            S.offer = null;
            MT.UI.offer(null);
            MT.Audio.accept();
            const rng = U.rng(o.passenger.seed);
            this.scene.remove(this.passenger);
            this.passenger = MT.Vehicles.makePassenger(rng);
            this.scene.add(this.passenger);
            const p = o.pickup;
            this.passenger.position.set(p.px, MT.LAND_Y, p.py);
            this.passenger.rotation.y = Math.atan2(-p.side.x, -p.side.y);
            this.passenger.visible = true;
            S.trip = { phase: 'pickup', pickup: o.pickup, dest: o.dest, passenger: o.passenger, fare: o.fare, surge: o.surge, tripLen: o.tripLen, collisions: 0, elapsed: 0, eta: o.tripLen / 10.5 + 25, t: 0 };
            this.setRoute(p.px, p.py, '#36d67c');
            MT.UI.toast('Kör till ' + p.name + ' och hämta ' + o.passenger.name + '.');
        },

        declineOffer() {
            const S = this.S;
            if (!S.offer) return;
            S.offer = null;
            MT.UI.offer(null);
            MT.Audio.decline();
            S.offerT = 5 + this.rng() * 5;
        },

        cancelTrip() {
            const S = this.S;
            if (S.duel) { this.endDuel(); MT.UI.toast('Du gav upp duellen. Rivalen skrattar hela vägen hem.', 'warn'); S.duelsLost++; return; }
            if (S.race && S.race.state !== 'done' && !S.trip) { this.endChargeRace(); MT.UI.toast('Du lämnade laddkön. Laddlasse tackar för platsen.', 'warn'); return; }
            if (!S.trip) return;
            if (S.trip.phase === 'riding') { S.rating = Math.max(1, (S.rating * S.ratingN + 3) / (S.ratingN + 1)); MT.UI.toast(S.trip.passenger.name + ' fick kliva av. Betyget sjönk lite.', 'warn'); }
            else MT.UI.toast('Resan avbokad.');
            this.clearTrip();
            S.offerT = 6;
        },

        clearTrip() {
            this.S.trip = null;
            this.passenger.visible = false;
            this.route = null;
            this.setRouteMesh(null);
        },

        setRoute(x, y, color) {
            this.routeTarget = { x, y };
            this.routeColor = color;
            this.routeT = 0;
            this.updateRoute();
        },
        updateRoute() {
            const P = this.S.P, t = this.routeTarget;
            if (!t) return;
            const r = this.graph.route(P.x, P.y, t.x, t.y);
            if (!r) return;
            r.pts.unshift({ x: P.x, y: P.y });
            r.pts.push({ x: t.x, y: t.y });
            this.route = r;
            this.setRouteMesh(r.pts, this.routeColor);
        },
        setRouteMesh(pts, color) {
            if (this.routeMesh) { this.scene.remove(this.routeMesh); this.routeMesh.geometry.dispose(); this.routeMesh = null; }
            if (!pts || pts.length < 2) return;
            const clean = [pts[0]];
            for (const p of pts) { const q = clean[clean.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 0.5) clean.push(p); }
            if (clean.length < 2) return;
            const pos = [], uv = [], idx = [];
            const hw = 1.7;
            let acc = 0;
            for (let i = 0; i < clean.length; i++) {
                const a = clean[Math.max(0, i - 1)], b = clean[i], c = clean[Math.min(clean.length - 1, i + 1)];
                if (i > 0) acc += Math.hypot(b.x - a.x, b.y - a.y);
                let d1x = b.x - a.x, d1y = b.y - a.y, d2x = c.x - b.x, d2y = c.y - b.y;
                let l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
                if (l1 < 1e-6) { d1x = d2x; d1y = d2y; l1 = l2; }
                if (l2 < 1e-6) { d2x = d1x; d2y = d1y; l2 = l1; }
                d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
                let mx = -d1y - d2y, my = d1x + d2x;
                let ml = Math.hypot(mx, my);
                let k;
                if (d1x * d2x + d1y * d2y < -0.2 || ml < 0.3) { mx = -d2y; my = d2x; k = 1; }
                else { mx /= ml; my /= ml; k = Math.min(1.8, 1 / Math.max(0.55, mx * -d1y + my * d1x)); }
                pos.push(b.x - mx * hw * k, MT.LAND_Y + 0.16, b.y - my * hw * k, b.x + mx * hw * k, MT.LAND_Y + 0.16, b.y + my * hw * k);
                uv.push(0, acc, 1, acc);
                if (i < clean.length - 1) { const A = i * 2; idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); }
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            g.setIndex(idx);
            g.computeBoundingSphere();
            if (!this.routeMat) { this.routeMat = MT.Shaders.route(); this.routeMat.side = THREE.DoubleSide; }
            this.routeMat.uniforms.uColor.value.set(color);
            this.routeMesh = new THREE.Mesh(g, this.routeMat);
            this.routeMesh.frustumCulled = false;
            this.routeMesh.renderOrder = 2;
            this.scene.add(this.routeMesh);
        },

        missions(dt, st) {
            const S = this.S, P = S.P;
            // rutten följer med
            if (this.routeTarget && (S.trip || S.duel || (S.race && S.race.state !== 'done'))) {
                this.routeT -= dt;
                if (this.routeT <= 0) { this.routeT = 1.0; this.updateRoute(); }
            }
            if (this.routeMat) this.routeMat.uniforms.uTime.value = this.time;
            // nya erbjudanden
            if (!S.trip && !S.duel && (!S.race || S.race.state === 'done')) {
                if (S.offer) {
                    S.offer.t -= dt;
                    MT.UI.offerRing(S.offer.t / CFG.offerTimeout);
                    if (S.offer.t <= 0) { S.offer = null; MT.UI.offer(null); S.offerT = 6 + this.rng() * 6; MT.UI.toast('Resan gick till en annan förare.', '', 2); }
                } else if (!(MT.CITY && MT.CITY.noMissions)) {
                    S.offerT -= dt;
                    if (S.offerT <= 0) {
                        const o = this.makeOffer();
                        if (o) { S.offer = o; MT.UI.offer(o); MT.UI.offerRing(1); MT.Audio.chime(); }
                        else S.offerT = 3;
                    }
                }
            }
            const T = S.trip;
            if (!T) return;
            const sp = Math.abs(P.v);
            T.t += dt;
            if (T.phase === 'pickup') {
                const d = Math.hypot(P.x - T.pickup.px, P.y - T.pickup.py);
                this.passenger.userData.arm.rotation.z = Math.sin(this.time * 8) * 0.3;
                if (d < 20 && sp < 2.5 && this.onRoof(d)) {
                    T.phase = 'boarding'; T.t = 0;
                    P.lock = 3.2;
                    this.doorsTarget = 1; MT.Audio.wings(true);
                    T.from = this.passenger.position.clone();
                }
            } else if (T.phase === 'boarding') {
                const side = this.sideToward(T.pickup.px, T.pickup.py);
                const door = new THREE.Vector3(P.x - Math.cos(P.h) * 0.6 - Math.sin(P.h) * 1.6 * side, MT.LAND_Y, P.y - Math.sin(P.h) * 0.6 + Math.cos(P.h) * 1.6 * side);
                if (T.t > 0.9 && T.t < 2.3) {
                    const k = U.smooth(0.9, 2.2, T.t);
                    this.passenger.position.lerpVectors(T.from, door, k);
                    this.passenger.lookAt(door.x, MT.LAND_Y, door.z);
                }
                if (T.t > 2.3 && this.passenger.visible) { this.passenger.visible = false; this.doorsTarget = 0; MT.Audio.wings(false); }
                if (T.t > 3.3) {
                    T.phase = 'riding'; T.elapsed = 0;
                    this.setRoute(T.dest.px, T.dest.py, '#3ea6ff');
                    if (!T.passenger.couple) {
                        const q = MT.PASSENGERS.quoteFor(T.dest, T.pickup, this.isNight(), this.rng);
                        MT.UI.toast('”' + q + '”', 'quote', 5);
                        MT.Audio.say(q, { voice: T.passenger.voice, pitch: T.passenger.pitch });
                    }
                    MT.UI.toast('Kör ' + T.passenger.name + ' till ' + T.dest.name + '.', '', 3);
                }
            } else if (T.phase === 'riding') {
                T.elapsed += dt;
                if (T.dest.kind === 'airport') {
                    const b = MT.CITY.airport.box;
                    if (P.x > b[0] && P.y > b[1] && P.x < b[2] && P.y < b[3]) this.arlanda();
                    return;
                }
                const d = Math.hypot(P.x - T.dest.px, P.y - T.dest.py);
                if (d < 20 && sp < 2.5 && this.onRoof(d)) {
                    T.phase = 'alighting'; T.t = 0;
                    P.lock = 3;
                    this.doorsTarget = 1; MT.Audio.wings(true);
                }
            } else if (T.phase === 'alighting') {
                const side = this.sideToward(T.dest.px, T.dest.py);
                const door = new THREE.Vector3(P.x - Math.cos(P.h) * 0.6 - Math.sin(P.h) * 1.6 * side, MT.LAND_Y, P.y - Math.sin(P.h) * 0.6 + Math.cos(P.h) * 1.6 * side);
                const out = new THREE.Vector3(T.dest.px, MT.LAND_Y, T.dest.py);
                if (T.t > 1.0) {
                    this.passenger.visible = true;
                    const k = U.smooth(1.0, 2.4, T.t);
                    this.passenger.position.lerpVectors(door, out, k);
                    this.passenger.lookAt(out.x, MT.LAND_Y, out.z);
                }
                if (T.t > 2.4 && !T.paid) { T.paid = true; this.payout(T, st); this.doorsTarget = 0; MT.Audio.wings(false); }
                if (T.t > 3.4) { this.clearTrip(); S.offerT = 4 + this.rng() * 4; }
            }
        },

        sideToward(x, y) {
            const P = this.S.P;
            const rx = -Math.sin(P.h), ry = Math.cos(P.h);
            return (x - P.x) * rx + (y - P.y) * ry >= 0 ? 1 : -1;
        },

        payout(T, st) {
            const S = this.S;
            const late = T.elapsed > T.eta;
            let stars = 5 - 0.7 * T.collisions - (late ? 0.6 : 0) + st.starBonus;
            stars = Math.round(U.clamp(stars, 1, 5));
            if (T.starCap) stars = Math.min(stars, T.starCap);
            T.stars = stars;
            const tip = T.noTip ? 0 : stars >= 5 ? T.fare * 0.15 * st.tipMul : stars === 4 ? T.fare * 0.06 * st.tipMul : 0;
            const bonus = late ? 0 : CFG.fare.speedBonus;
            const total = Math.round(T.fare + tip + bonus + st.flat);
            S.money += total; S.earned += total; S.rides++;
            S.rating = (S.rating * S.ratingN + stars) / (S.ratingN + 1);
            S.ratingN = Math.min(150, S.ratingN + 1);
            MT.Audio.cash();
            setTimeout(() => MT.Audio.stars(stars), 500);
            const R = MT.PASSENGERS.reviewFor(stars);
            MT.UI.reviewToast(stars, R[Math.floor(this.rng() * R.length)], total);
            const parts = ['Taxa ' + U.kr(T.fare)];
            if (tip) parts.push('dricks ' + U.kr(tip));
            if (bonus) parts.push('tidsbonus ' + U.kr(bonus));
            if (st.flat) parts.push('Spiris ' + U.kr(st.flat));
            MT.UI.toast(parts.join(' · '), '', 4);
            MT.Audio.say(MT.PASSENGERS.thanks[Math.floor(this.rng() * MT.PASSENGERS.thanks.length)], { voice: T.passenger.voice, pitch: T.passenger.pitch });
            this.save();
        },

        arlanda() {
            const S = this.S, T = S.trip;
            if (T.flying) return;
            T.flying = true;
            const st = this.stats();
            const A = MT.CITY.airport;
            MT.UI.fade(A.fade, true);
            setTimeout(() => {
                T.elapsed = 0; T.eta = 999;
                this.payout(T, st);
                S.arlanda++;
                S.hour = (S.hour + A.hours) % 24;
                S.P.battery = Math.max(3, S.P.battery - A.battery);
                S.odo += A.km;
                Object.assign(S.P, { x: A.back.x, y: A.back.y, h: A.back.h, vx: 0, vy: 0, v: 0, z: 0, vz: 0 });
                this.snapCamera();
                this.clearTrip();
                S.offerT = 5;
                setTimeout(() => { MT.UI.fade('', false); MT.UI.toast(A.backToast); }, 900);
            }, 1600);
        },

        // ================= Laddning =================
        charging(dt, st) {
            const S = this.S, P = S.P;
            let at = null;
            for (const c of MT.MAP.chargers) if (Math.hypot(P.x - c.cx, P.y - c.cy) < 20) { at = c; break; }
            if (at && Math.abs(P.v) < 1 && P.battery < 99.9 && !(P.z > 0.5)) {
                if (!this.chargeState || this.chargeState.c !== at) { this.chargeState = { c: at, cost: 0, start: P.battery }; MT.Audio.chargeStart(); }
                const rate = CFG.battery.chargeRate * (P.battery < 80 ? 1 : 0.35);
                const add = Math.min(rate * dt, 100 - P.battery);
                const raced = this.racePriceState && this.racePriceState.c === at;
                const price = (raced ? this.racePriceState.price : at.price) * st.chargeMul;
                const cost = add * price;
                if (S.money >= cost) { P.battery += add; S.money -= cost; this.chargeState.cost += cost; }
                else if (!this.brokeWarned) { this.brokeWarned = true; MT.UI.toast('Kassan räcker inte för mer laddning. Kör en resa först!', 'warn'); }
                MT.UI.charge({ name: at.name + (raced ? ' · racepris' : ''), batt: P.battery, cost: this.chargeState.cost, price: Math.round(price * 100) / 100 });
            } else if (this.chargeState) {
                const cs = this.chargeState;
                if (P.battery - cs.start > 0.5) MT.UI.toast('Laddade ' + Math.round(P.battery - cs.start) + ' % för ' + U.kr(cs.cost) + '.', 'money', 3);
                this.chargeState = null; this.brokeWarned = false;
                MT.UI.charge(null);
            }
        },

        // ================= Rivalduell =================
        startDuel() {
            const S = this.S, P = S.P;
            if (S.duel) return;
            if (S.race) { MT.UI.toast('Du står i laddkön – racea klart först.', 'warn'); return; }
            if (S.trip && S.trip.phase !== 'pickup') { MT.UI.toast('Du har en kund i bilen – duellera efter körningen.', 'warn'); return; }
            if (S.trip) this.clearTrip();
            if (S.offer) { S.offer = null; MT.UI.offer(null); }
            const stops = MT.MAP.stops.filter((s) => { const d = Math.hypot(s.px - P.x, s.py - P.y); return d > 650 && d < 1700; });
            if (!stops.length) return;
            const finish = stops[Math.floor(this.rng() * stops.length)];
            const rv = this.rivals[this.rivalIdx++ % this.rivals.length];
            const n = this.graph.nearest(P.x, P.y);
            const rx = -Math.sin(P.h), ry = Math.cos(P.h);
            let sx = P.x + rx * 3.6, sy = P.y + ry * 3.6;
            if (this.grid.blocked(sx, sy)) { sx = P.x - rx * 3.6; sy = P.y - ry * 3.6; }
            if (this.grid.blocked(sx, sy)) { sx = n.x; sy = n.y; }
            const r = this.graph.route(sx, sy, finish.px, finish.py);
            if (!r) return;
            const pts = [{ x: sx, y: sy }].concat(r.pts, [{ x: finish.px, y: finish.py }]);
            rv.x = sx; rv.y = sy; rv.h = P.h;
            rv.mesh.visible = true;
            const st = this.stats();
            S.duel = { rival: rv, finish, pts, total: U.polyLen(pts), s: 0, v: 0, vmax: Math.min(31, st.maxSpeed * 0.88), state: 'countdown', t: 3.2, last: 4, prize: CFG.fare.duelPrize + 100 * Math.min(4, S.duelsWon) };
            this.setRoute(finish.px, finish.py, '#ff5a3c');
            MT.Audio.hornOn(); setTimeout(() => MT.Audio.hornOff(), 250);
            MT.UI.toast(rv.name + ' utmanar dig! Först till ' + finish.name + ' vinner ' + U.kr(S.duel.prize) + '.', '', 4);
        },

        endDuel() {
            const S = this.S;
            if (S.duel) S.duel.rival.mesh.visible = false;
            S.duel = null;
            MT.UI.countdown('');
            if (!S.trip) { this.route = null; this.routeTarget = null; this.setRouteMesh(null); }
            S.offerT = 6;
        },

        duelUpdate(dt) {
            const S = this.S, D = S.duel, P = S.P;
            if (!D) return;
            const R = D.rival;
            if (D.state === 'countdown') {
                D.t -= dt;
                const n = Math.ceil(D.t);
                if (n !== D.last) { D.last = n; MT.Audio.countdown(n > 0 ? n : 0); MT.UI.countdown(n > 0 ? String(n) : 'KÖR!'); }
                if (D.t <= 0) { D.state = 'race'; setTimeout(() => MT.UI.countdown(''), 700); }
            } else if (D.state === 'race') {
                const here = U.pointAlong(D.pts, D.s), ahead = U.pointAlong(D.pts, D.s + 28);
                const turn = Math.abs(U.angleDiff(Math.atan2(here.dy, here.dx), Math.atan2(ahead.dy, ahead.dx)));
                const tv = D.vmax * (1 - Math.min(0.6, turn / 1.4));
                D.v += U.clamp(tv - D.v, -14 * dt, 7 * dt);
                D.s += D.v * dt;
                if (D.s >= D.total) {
                    D.state = 'done';
                    S.duelsLost++;
                    MT.Audio.lose();
                    MT.UI.toast(R.name + ' hann först till ' + D.finish.name + '. Revansch? Tryck R.', 'warn', 4);
                    this.endDuel();
                    return;
                }
                if (Math.hypot(P.x - D.finish.px, P.y - D.finish.py) < 24) {
                    S.money += D.prize; S.earned += D.prize; S.duelsWon++;
                    MT.Audio.win();
                    MT.UI.toast('Du vann duellen mot ' + R.name + '! +' + U.kr(D.prize), 'money', 4);
                    this.endDuel();
                    this.save();
                    return;
                }
            }
            const p = U.pointAlong(D.pts, D.s);
            const lane = 2.4;
            const x = p.x - p.dy * lane, y = p.y + p.dx * lane;
            R.x += (x - R.x) * Math.min(1, dt * 8); R.y += (y - R.y) * Math.min(1, dt * 8);
            R.h += U.angleDiff(R.h, Math.atan2(p.dy, p.dx)) * Math.min(1, dt * 5);
            R.mesh.position.set(R.x, MT.LAND_Y, R.y);
            R.mesh.rotation.y = -R.h;
        },

        // ================= Markörer =================
        markers(dt) {
            const S = this.S, T = S.trip, t = this.time;
            const show = (m, on, x, y) => {
                m.visible = on;
                if (!on) return;
                m.position.set(x, MT.LAND_Y, y);
                const s = 1 + Math.sin(t * 3) * 0.08;
                m.userData.ring.scale.set(s, s, s);
                m.userData.beam.material.opacity = 0.4 + Math.sin(t * 2) * 0.12;
            };
            show(this.mkPick, !!T && T.phase === 'pickup', T && T.pickup.px, T && T.pickup.py);
            show(this.mkDest, !!T && T.phase === 'riding' && T.dest.kind !== 'airport', T && T.dest.px, T && T.dest.py);
            show(this.mkDuel, !!S.duel, S.duel && S.duel.finish.px, S.duel && S.duel.finish.py);
        }
    });

    G.UPGRADES = UPGRADES;
    window.addEventListener('load', () => G.boot().catch((e) => {
        console.error(e);
        const t = document.getElementById('load-text');
        if (t) t.textContent = 'Något gick fel: ' + e.message;
    }));
})();
