// ============================================================================
// SCENARIO.JS – Särskilda pass med egna regler
// Just nu: "Nattkaos vid Pitcher's" i Eskilstuna. Lördag natt, fulla kunder
// som ska korta sträckor, kunder som aldrig dyker upp, två som båda påstår att
// de heter Axel, och ett illamående som växer om man kör ryckigt.
// Inställningarna (plats, tider, repliker) står i stadsfilen under scenarios.
// ============================================================================
(function () {
    const U = MT.util, $ = (id) => document.getElementById(id);
    const G = MT.Game;

    // Kläder som syns både i appen och på figurerna utanför puben
    const COATS = [['röd jacka', '#b3262e'], ['grön jacka', '#2f6b4f'], ['blå jacka', '#2d5f8b'], ['gul jacka', '#d8a32a'], ['svart jacka', '#2a2a2a'], ['lila jacka', '#7a4fa0']];
    const HATS = [['gul mössa', '#f1c40f'], ['röd mössa', '#c0392b'], ['vit mössa', '#ecf0f1'], ['mörkblå mössa', '#2c3e50']];
    const NAMES = ['Axel', 'Peter', 'Jonna', 'Sanna', 'Ahmed', 'Linnea', 'Kalle', 'Emma', 'Jocke', 'Elin', 'Nisse', 'Fredrik', 'Sara', 'Niklas', 'Tove', 'Ali', 'Hanna', 'Robin', 'Jessica', 'Mira', 'Oskar', 'Leila'];
    const CLAIMS = [
        'Det är jag som är {namn}! Jag beställde för tio minuter sen!',
        'Nej nej, JAG är {namn}. Med stort N. Eller stort A. Du fattar.',
        'Jag har varit {namn} hela kvällen, fråga vem som helst!',
        'Tjena chaffis! {namn} här. Jag har till och med appen. Någonstans.',
        '{namn}? Ja, det är jag. Det har det alltid varit.'
    ];
    const LIES = [
        'Till… {fel}. Eller dit du ska. Vi är ju vänner nu.',
        'Hem! Till mitt hem. Det ligger i Eskilstuna. Typ.',
        '{fel}! Nej vänta. Vad sa du att jag skulle svara?',
        'Ingen aning, men jag betalar med en halv korv med bröd.'
    ];

    const dress = (fig, coat, hat) => {
        fig.traverse((m) => {
            if (!m.isMesh) return;
            const p = m.geometry.parameters || {};
            if (m.geometry.type === 'BoxGeometry' && Math.abs(p.height - 0.72) < 0.01) m.material.color.set(coat);
            if (m.geometry.type === 'CylinderGeometry') m.material.color.set(hat);
        });
    };
    const clockText = (h) => { h = ((h % 24) + 24) % 24; return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };

    Object.assign(G, {
        scenarioDef(id) { return (MT.CITY.scenarios || []).find((s) => s.id === id); },

        // ---------- Start och slut ----------
        startScenario(id) {
            const D = this.scenarioDef(id);
            if (!D) return;
            const S = this.S, P = S.P;
            if (S.trip) this.clearTrip();
            if (S.race) this.endChargeRace();
            if (S.duel) this.endDuel();
            S.offer = null; MT.UI.offer(null);
            this.scen = { def: D, timeLeft: D.minutes * 60, over: false, stats: { rides: 0, earned: 0, noShows: 0, right: 0, wrong: 0, sick: 0, changes: 0 }, money0: S.money };
            this.clockScale = ((D.endHour - D.hour) * 60) / (D.minutes * 60) / CFG().gameMinutesPerSecond;
            Object.assign(P, { x: D.start.x, y: D.start.y, h: D.start.angle, vx: 0, vy: 0, v: 0 });
            P.battery = Math.max(P.battery, 75);
            S.hour = D.hour;
            S.offerT = 2.5;
            this.snapCamera();
            this.buildCrowd();
            $('scen-line').classList.remove('hidden');
            document.body.classList.add('scen-on');
            MT.UI.area(D.title);
            MT.UI.toast('Lördag natt, klockan ' + clockText(D.hour) + '. Kön utanför Pitcher\'s ringlar sig runt hörnet.', '', 4.5);
            setTimeout(() => MT.UI.toast('Kör mjukt – fulla kunder mår illa av ryck. Öppna falkvingarna (F) för frisk luft.', '', 5), 2500);
        },

        endScenario(again) {
            const sc = this.scen;
            if (!sc) return;
            this.dilemmaClose();
            if (again) { this.startScenario(sc.def.id); return; }
            this.scen = null;
            this.clockScale = 1;
            $('scen-line').classList.add('hidden');
            document.body.classList.remove('scen-on');
            if (this.crowd) this.crowd.visible = false;
            this.S.offerT = 4;
            MT.UI.toast('Vanligt pass igen. Stan har lugnat ner sig.', '', 3);
            this.save();
        },

        // ---------- Kön utanför puben ----------
        buildCrowd() {
            const D = this.scen.def;
            if (!this.crowd) {
                this.crowd = new THREE.Group();
                const rng = U.rng(2024);
                D.crowd.forEach(([x, y], i) => {
                    const f = MT.Vehicles.makePassenger(rng);
                    const c = U.pick(rng, COATS), h = U.pick(rng, HATS);
                    dress(f, c[1], h[1]);
                    f.position.set(x + (rng() - 0.5) * 1.2, MT.LAND_Y, y + (rng() - 0.5) * 1.2);
                    f.rotation.y = rng() * 6.28;
                    f.userData.ph = rng() * 6.28;
                    f.userData.i = i;
                    this.crowd.add(f);
                });
                this.scene.add(this.crowd);
            }
            this.crowd.visible = true;
        },

        // ---------- Erbjudanden under nattkaoset ----------
        scenarioOffer() {
            const D = this.scen.def, S = this.S, P = S.P, rng = this.rng;
            const stop = (n) => MT.MAP.stops.find((s) => s.name === n);
            const pk = stop(U.pick(rng, D.pickups));
            if (!pk) return null;
            const homes = D.homes.map(stop).filter((s) => s && s !== pk);
            const shortHop = rng() < 0.18;
            let pool = homes.filter((s) => { const d = Math.hypot(s.px - pk.px, s.py - pk.py); return shortHop ? d > 150 && d < 450 : d > 350 && d < 2300; });
            if (!pool.length) pool = homes;
            const dest = U.pick(rng, pool);
            const r1 = this.graph.route(P.x, P.y, pk.px, pk.py), r2 = this.graph.route(pk.px, pk.py, dest.px, dest.py);
            if (!r1 || !r2) return null;
            const fare = Math.round((CFG().fare.base + CFG().fare.perMeter * r2.len) * CFG().fare.nightMul * 1.3);
            const pickup = Object.assign({}, pk, { kind: 'pub' });
            const name = U.pick(rng, NAMES);
            const passenger = { name, rating: Math.round((3.9 + rng() * 0.9) * 100) / 100, seed: Math.floor(rng() * 1e6), voice: Math.floor(rng() * 4), pitch: 0.8 + rng() * 0.45, drunk: 0.45 + rng() * 0.55 };
            // vad som händer vid upphämtningen
            const r = rng();
            const ev = r < 0.2 ? 'noshow' : r < 0.3 ? 'late' : r < 0.6 ? 'dilemma' : 'normal';
            return { pickup, dest, passenger, fare, toPickLen: r1.len, tripLen: r2.len, surge: 1.3, night: true, t: CFG().offerTimeout, scen: { ev, shortHop } };
        },

        // ---------- Varje bildruta ----------
        scenarioTick(dt, st) {
            const sc = this.scen;
            // kön svajar (syns även vanliga nätter i Eskilstuna)
            if (this.crowd && this.crowd.visible) {
                const P = this.S.P;
                const near = Math.hypot(P.x - sc.def.bar.x, P.y - sc.def.bar.y) < 700;
                this.crowd.children.forEach((f) => {
                    f.visible = near;
                    const ph = f.userData.ph + this.time * (1.1 + (f.userData.i % 3) * 0.25);
                    f.rotation.z = Math.sin(ph) * 0.09;
                    f.rotation.x = Math.cos(ph * 0.7) * 0.05;
                });
            }
            const S = this.S, P = S.P, T = S.trip;
            // nedräkning
            if (!sc.over) {
                sc.timeLeft -= dt;
                if (Math.floor(sc.timeLeft / 60) !== Math.floor((sc.timeLeft + dt) / 60) && sc.timeLeft > 1 && sc.timeLeft < 170) MT.UI.toast(Math.ceil(sc.timeLeft / 60) + ' minut' + (sc.timeLeft > 61 ? 'er' : '') + ' kvar av nattkaoset.', '', 2.5);
                if (sc.timeLeft <= 0) {
                    sc.over = true;
                    S.offer = null; MT.UI.offer(null);
                    MT.UI.toast(T ? 'Pitcher\'s har stängt! Kör hem sista kunden.' : 'Pitcher\'s har stängt för natten!', '', 3.5);
                }
            }
            if (sc.over && !S.trip && !this.dilemma && !sc.summary) { sc.summary = true; this.scenarioSummary(); return; }
            if (!sc.over && !S.trip && !S.offer && S.offerT > 2.2) S.offerT = 1 + this.rng() * 1.2;   // kön tar aldrig slut
            const left = Math.max(0, sc.timeLeft);
            $('scen-line').textContent = sc.over ? 'NATTKAOS · stängt' : 'NATTKAOS · ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') + ' kvar · ' + sc.stats.rides + ' körningar';
            if (!T || !T.scen) return;
            const sp = Math.abs(P.v);

            // framme vid upphämtningen
            if (T.phase === 'pickup' && Math.hypot(P.x - T.pickup.px, P.y - T.pickup.py) < 20 && sp < 2.5) {
                if ((T.scen.ev === 'noshow' || T.scen.ev === 'late') && !T.waited) { T.phase = 'waiting'; T.wait = 0; T.waited = true; return; }
                if (T.scen.ev === 'dilemma' && !T.decided) { this.dilemmaOpen(T); return; }
            }
            if (T.phase === 'waiting') {
                T.wait += dt;
                if (Math.hypot(P.x - T.pickup.px, P.y - T.pickup.py) > 45) {
                    MT.UI.toast('Du åkte innan ' + T.passenger.name + ' kom ut. Ingen avgift.', 'warn', 3);
                    this.clearTrip(); S.offerT = 1.5; return;
                }
                if (T.scen.ev === 'late') {
                    if (T.wait > 3.5 && !T.runner) {
                        T.runner = true;
                        const d = sc.def.bar.door;
                        this.passenger.position.set(d[0], MT.LAND_Y, d[1]);
                        this.passenger.visible = true;
                        T.runFrom = this.passenger.position.clone();
                        MT.UI.toast('”VÄNTA! Jag kommer! Jag skulle bara säga hejdå till alla!”', 'quote', 3.5);
                    }
                    if (T.runner) {
                        const k = U.smooth(3.5, 6.0, T.wait);
                        const to = new THREE.Vector3(T.pickup.px, MT.LAND_Y, T.pickup.py);
                        this.passenger.position.lerpVectors(T.runFrom, to, k);
                        this.passenger.lookAt(to.x, MT.LAND_Y, to.z);
                    }
                    if (T.wait > 6.2) T.phase = 'pickup';
                } else if (T.wait > 7.5) {
                    sc.stats.noShows++;
                    S.money += 40; S.earned += 40; sc.stats.earned += 40;
                    MT.UI.toast(T.passenger.name + ' dök aldrig upp. Bomkörningsavgift +40 kr.', 'warn', 3.5);
                    this.clearTrip(); S.offerT = 1.5;
                }
                return;
            }

            // under resan: illamående och adressbyten
            if (T.phase === 'riding') {
                // ryck = hur snabbt hastigheten ändras (inbromsningar, gaspådrag, tvära svängar)
                const vx = P.vx, vy = P.vy;
                if (!T.sickInit) { T.sickInit = true; T.sick = 0; T.acc = 0; T.lastHits = T.collisions; this.scenPrevV = { x: vx, y: vy }; }
                const pv = this.scenPrevV;
                const raw = Math.hypot(vx - pv.x, vy - pv.y) / Math.max(dt, 1e-3);
                this.scenPrevV = { x: vx, y: vy };
                T.acc += (Math.min(raw, 30) - T.acc) * (1 - Math.exp(-dt * 6));
                const dr = T.passenger.drunk;
                let rate = Math.max(0, T.acc - 4.5) * 0.02 * dr;
                if (sp > 17) rate += 0.012 * dr;
                let bump = 0;
                if (T.collisions > T.lastHits) { bump = 0.16 * (T.collisions - T.lastHits); T.lastHits = T.collisions; }
                const calm = this.doors > 0.3 ? 0.11 : sp < 1 ? 0.06 : T.acc < 3 ? 0.022 : 0;
                T.sick = U.clamp(T.sick + rate * dt + bump - calm * dt, 0, 1.05);
                if (T.sick > 0.6 && !T.warn1) { T.warn1 = true; MT.UI.toast('”Kör… lite… lugnare…”', 'quote', 3); MT.Audio.say('Kör lite lugnare', { voice: T.passenger.voice, pitch: T.passenger.pitch, rate: 0.8 }); }
                if (T.sick > 0.85 && !T.warn2) { T.warn2 = true; MT.UI.toast('”STANNA! Eller öppna dörrarna, NU!”', 'warn', 3); }
                if (T.sick < 0.4) { T.warn1 = false; T.warn2 = false; }
                if (T.sick >= 1 && !T.sickDone) {
                    T.sickDone = true; T.starCap = 1; T.noTip = true;
                    sc.stats.sick++;
                    S.money -= 250; S.earned -= 250; sc.stats.earned -= 250;
                    MT.UI.toast('Oj. Det där kommer kosta. Sanering av baksätet −250 kr.', 'warn', 4.5);
                    MT.Audio.say('Förlåt. Förlåt förlåt förlåt.', { voice: T.passenger.voice, pitch: T.passenger.pitch, rate: 0.85 });
                }
                // byter adress mitt i resan
                if (T.scen.change == null) T.scen.change = this.rng() < 0.28 ? 6 + this.rng() * 9 : -1;
                if (T.scen.change > 0 && T.elapsed > T.scen.change && !T.changed) {
                    T.changed = true;
                    const stop = (n) => MT.MAP.stops.find((s) => s.name === n);
                    const opts = sc.def.homes.map(stop).filter((s) => s && s !== T.dest && Math.hypot(s.px - P.x, s.py - P.y) > 300 && Math.hypot(s.px - P.x, s.py - P.y) < 1900);
                    if (opts.length) {
                        const nd = U.pick(this.rng, opts);
                        const r = this.graph.route(P.x, P.y, nd.px, nd.py);
                        if (r) {
                            T.dest = nd;
                            T.fare = Math.round(T.fare + CFG().fare.perMeter * r.len * CFG().fare.nightMul * 0.6);
                            T.eta = T.elapsed + r.len / 10.5 + 25;
                            this.setRoute(nd.px, nd.py, '#3ea6ff');
                            sc.stats.changes++;
                            const q = U.pick(this.rng, sc.def.changes).replace('{dest}', nd.name);
                            MT.UI.toast('”' + q + '”', 'quote', 4.5);
                            MT.Audio.say(q, { voice: T.passenger.voice, pitch: T.passenger.pitch, rate: 0.92 });
                        }
                    }
                }
            }
        },

        // ---------- Vem är Axel? ----------
        dilemmaOpen(T) {
            const rng = this.rng, sc = this.scen;
            T.decided = true;
            const real = T.passenger.name;
            let imp = U.pick(rng, NAMES.filter((n) => n !== real));
            const coat = U.pick(rng, COATS), hat = U.pick(rng, HATS);
            // bedragaren delar ett klädesplagg med den riktiga kunden
            const sameCoat = rng() < 0.5;
            const iCoat = sameCoat ? coat : U.pick(rng, COATS.filter((c) => c !== coat));
            const iHat = sameCoat ? U.pick(rng, HATS.filter((h) => h !== hat)) : hat;
            const type = rng() < 0.55 ? 'look' : 'dest';
            const stop = (n) => MT.MAP.stops.find((s) => s.name === n);
            const wrongDest = U.pick(rng, sc.def.homes.map(stop).filter((s) => s && s !== T.dest));
            // figurerna: den riktiga och bedragaren står bredvid varandra
            dress(this.passenger, coat[1], hat[1]);
            if (!this.decoy) { this.decoy = MT.Vehicles.makePassenger(U.rng(91)); this.scene.add(this.decoy); }
            dress(this.decoy, iCoat[1], iHat[1]);
            const p = T.pickup, tx = -p.side.y, ty = p.side.x;
            this.decoy.position.set(p.px + tx * 1.7, MT.LAND_Y, p.py + ty * 1.7);
            this.decoy.rotation.y = this.passenger.rotation.y;
            this.decoy.visible = true;
            const realFirst = rng() < 0.5;
            const ia = Math.floor(rng() * CLAIMS.length), ib = (ia + 1 + Math.floor(rng() * (CLAIMS.length - 1))) % CLAIMS.length;
            const A = { real: true, coat, hat, line: CLAIMS[ia].replace('{namn}', real) };
            const B = { real: false, coat: iCoat, hat: iHat, line: CLAIMS[ib].replace('{namn}', real) };
            this.dilemma = { T, real, imp, type, cands: realFirst ? [A, B] : [B, A], asked: false, wrongDest };
            MT.Audio.duck = 0.25; MT.Audio.applyVolumes();
            this.dilemmaRender();
        },
        dilemmaRender() {
            const Dm = this.dilemma, T = Dm.T, el = $('dilemma');
            el.querySelector('.convo-kicker').textContent = 'Två kunder vid bilen · spelet är pausat';
            el.querySelector('.convo-names').textContent = 'Vem är ' + Dm.real + '?';
            const log = el.querySelector('.convo-log');
            log.textContent = '';
            const app = document.createElement('div');
            app.className = 'dl-app';
            const lines = ['I appen: ' + Dm.real + ' ★ ' + T.passenger.rating.toFixed(2).replace('.', ',')];
            const look = Dm.cands.find((c) => c.real);
            if (Dm.type === 'look') lines.push('Profilbild: ' + look.coat[0] + ' och ' + look.hat[0]);
            else lines.push('Ska till: ' + T.dest.name + ' (profilbilden är en solnedgång)');
            app.textContent = lines.join(' · ');
            log.appendChild(app);
            const desc = (c) => 'den i ' + c.coat[0] + ' och ' + c.hat[0];
            const col = (c) => (c.coat[1] === '#2a2a2a' ? '#cfd3d8' : c.coat[1] === '#2d5f8b' ? '#6fa8dc' : c.coat[1]);
            const say = (who, text, col) => {
                const row = document.createElement('div');
                row.className = 'convo-line';
                const b = document.createElement('b'); b.textContent = who; b.style.color = col;
                const t = document.createElement('span'); t.textContent = text;
                row.append(b, t);
                log.appendChild(row);
            };
            Dm.cands.forEach((c, i) => {
                say(desc(c).replace(/^den/, 'Den'), c.line, col(c));
                if (Dm.asked) say(desc(c).replace(/^den/, 'Den') + ', om vart', c.real ? 'Till ' + T.dest.name + '! Det står ju i appen, kolla!' : U.pick(U.rng(T.passenger.seed + i), LIES).replace('{fel}', Dm.wrongDest ? Dm.wrongDest.name : 'Torshälla'), col(c));
            });
            const btns = el.querySelector('.convo-btns');
            btns.textContent = '';
            const opts = Dm.cands.map((c, i) => ({ t: 'Ta med ' + desc(c), f: () => this.dilemmaPick(i) }));
            if (!Dm.asked) opts.push({ t: 'Fråga båda: ”Vart ska du?” (tar lite tid)', f: () => { Dm.asked = true; Dm.T.eta -= 10; MT.Audio.click(); this.dilemmaRender(); } });
            this.dilemmaOpts = opts;
            opts.forEach((o, k) => {
                const b = document.createElement('button');
                b.className = 'convo-choice';
                b.textContent = (k + 1) + '. ' + o.t;
                b.addEventListener('click', (e) => { e.stopPropagation(); o.f(); });
                btns.appendChild(b);
            });
            el.classList.remove('hidden');
            if (!Dm.spoken) {
                Dm.spoken = true;
                MT.Audio.say(Dm.cands[0].line, { voice: 1, pitch: 0.9, rate: 1.05 });
                setTimeout(() => this.dilemma === Dm && MT.Audio.say(Dm.cands[1].line, { voice: 2, pitch: 1.15, rate: 1.05 }), 2600);
            }
        },
        dilemmaPick(i) {
            const Dm = this.dilemma;
            if (!Dm) return;
            const c = Dm.cands[i], T = Dm.T, sc = this.scen;
            MT.Audio.click();
            // den valda går in i bilen, den andra blir kvar
            dress(this.passenger, c.coat[1], c.hat[1]);
            const other = Dm.cands[1 - i];
            dress(this.decoy, other.coat[1], other.hat[1]);
            if (c.real) {
                sc.stats.right++;
                T.rightPick = true;
                MT.UI.toast('Rätt ' + Dm.real + '! Den andra vinkar surt efter nästa taxi.', 'money', 3.5);
            } else {
                sc.stats.wrong++;
                T.wrongPick = Dm.imp;
                T.realName = Dm.real;
                T.passenger.name = Dm.imp;
                MT.UI.toast('”Tack chaffis!” säger ' + Dm.imp + ' och kliver in. Hmm.', '', 3.5);
            }
            const decoy = this.decoy;
            setTimeout(() => { if (decoy) decoy.visible = false; }, 6000);
            this.dilemmaClose();
        },
        dilemmaClose() {
            if (!this.dilemma) return;
            this.dilemma = null;
            $('dilemma').classList.add('hidden');
            MT.Audio.duck = 1; MT.Audio.applyVolumes();
        },

        // ---------- Sammanfattning ----------
        scenarioSummary() {
            const sc = this.scen, s = sc.stats, el = $('dilemma');
            const title = s.sick >= 2 ? 'Saneringsmästare' : s.right >= 3 && !s.wrong ? 'Axel-detektiven' : s.rides >= 10 ? "Pitcher's-legend" : s.rides >= 6 ? 'Nattuggla med stil' : 'Lugnt i baksätet';
            el.querySelector('.convo-kicker').textContent = 'Klockan är ' + clockText(this.S.hour) + ' · spelet är pausat';
            el.querySelector('.convo-names').textContent = 'Nattkaoset är över: ' + title;
            const log = el.querySelector('.convo-log');
            log.textContent = '';
            const rows = [
                ['Körningar', s.rides], ['Intjänat', U.kr(s.earned)], ['Rätt kund av två', s.right + ' av ' + (s.right + s.wrong)],
                ['Kunder som aldrig kom', s.noShows], ['Bytte adress i baksätet', s.changes], ['Saneringar', s.sick]
            ];
            const box = document.createElement('div');
            box.className = 'dl-sum';
            for (const [k, v] of rows) { const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = v; box.append(a, b); }
            log.appendChild(box);
            const btns = el.querySelector('.convo-btns');
            btns.textContent = '';
            this.dilemmaOpts = [{ t: 'Kör nattkaoset igen', f: () => this.endScenario(true) }, { t: 'Fortsätt köra som vanligt', f: () => this.endScenario(false) }];
            this.dilemmaOpts.forEach((o, k) => {
                const b = document.createElement('button');
                b.className = 'convo-choice';
                b.textContent = (k + 1) + '. ' + o.t;
                b.addEventListener('click', (e) => { e.stopPropagation(); o.f(); });
                btns.appendChild(b);
            });
            this.dilemma = { summary: true };
            el.classList.remove('hidden');
            MT.Audio.cash();
            this.save();
        }
    });

    const CFG = () => MT.CFG;

    // ---------- Krokar in i resten av spelet ----------
    const baseOffer = G.makeOffer;
    G.makeOffer = function () {
        if (this.scen) return this.scen.over ? null : this.scenarioOffer();
        return baseOffer.call(this);
    };
    const baseAccept = G.acceptOffer;
    G.acceptOffer = function () {
        const o = this.S.offer;
        baseAccept.call(this);
        const T = this.S.trip;
        if (T && o && o.scen) {
            T.scen = o.scen;
            if (o.scen.ev === 'noshow' || o.scen.ev === 'late') this.passenger.visible = false;
            if (o.scen.shortHop) setTimeout(() => MT.UI.toast('Resan är ' + Math.round(o.tripLen) + ' meter. Fulla människor går inte. De åker.', '', 3.5), 1200);
        }
    };
    const baseMissions = G.missions;
    G.missions = function (dt, st) {
        if (this.scen) this.scenarioTick(dt, st);
        if (this.dilemma) return;
        baseMissions.call(this, dt, st);
    };
    const basePayout = G.payout;
    G.payout = function (T, st) {
        const before = this.S.money;
        if (T.wrongPick) { T.fare = Math.round(T.fare * 0.6); T.starCap = 1; T.noTip = true; }
        basePayout.call(this, T, st);
        if (T.rightPick) { this.S.money += 25; this.S.earned += 25; setTimeout(() => MT.UI.toast('”Tack för att du inte lät någon sno min taxi!” +25 kr', 'money', 3), 900); }
        if (T.wrongPick) setTimeout(() => MT.UI.toast('Det var ' + T.wrongPick + ', inte ' + T.realName + '! Riktiga ' + T.realName + ' gav dig en stjärna i appen.', 'warn', 5), 1200);
        if (this.scen && T.scen) { this.scen.stats.rides++; this.scen.stats.earned += this.S.money - before; }
    };
    // Laddrace och dueller får vänta under nattkaoset
    for (const fn of ['startDuel', 'startChargeRace']) {
        const base = G[fn];
        G[fn] = function (...a) {
            if (this.scen) { MT.UI.toast('Inte nu – det är nattkaos vid Pitcher\'s!', 'warn', 2.5); return; }
            return base.apply(this, a);
        };
    }
    // Fulla kunder pratar som fulla kunder
    const baseQuote = MT.PASSENGERS.quoteFor;
    MT.PASSENGERS.quoteFor = function (dest, pickup, night, rng) {
        const g = MT.Game;
        if (g.scen && g.S.trip && g.S.trip.scen) return MT.cityText(U.pick(rng, g.scen.def.quotes));
        return baseQuote.call(this, dest, pickup, night, rng);
    };

    // Tangenter i kortet: 1, 2, 3 (eller Enter = första valet)
    addEventListener('keydown', (e) => {
        const g = MT.Game;
        if (!g.dilemma || !g.dilemmaOpts) return;
        const k = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2, Enter: 0 }[e.code];
        e.stopImmediatePropagation();
        if (k != null && g.dilemmaOpts[k]) { e.preventDefault(); g.dilemmaOpts[k].f(); }
    }, true);
})();
