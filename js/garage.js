// ============================================================================
// GARAGE.JS – Bilarna, storvinsten och belöningarna
// - Bilar: Krutgumman (Model X) och Tesla Roadster (storvinsten)
// - Raketpaketet till Roadstern (själva flygandet finns i flight.js)
// - Provkörning: två minuter i Roadstern innan man har råd
// - Mål i panelen uppe till vänster, "du har råd med…" och puls på garaget
// - Utmärkelser med pengabonus och förartitlar
// - Garagets nya utseende (ersätter MT.UI.shop)
// ============================================================================
(function () {
    const U = MT.util, CFG = MT.CFG, G = MT.Game, $ = (id) => document.getElementById(id);
    const RK = CFG.rocket;

    const CARS = [
        { id: 'x', name: 'Krutgumman', model: 'Tesla Model X', desc: 'Svart, trogen och 43 000 mil på mätaren. Falkvingarna får hela kvarteret att titta upp.' },
        { id: 'roadster', name: 'Tesla Roadster', model: 'Storvinsten', price: CFG.roadster.price, desc: 'Noll till hundra innan kunden hunnit spänna fast sig. Låg, röd och helt orimlig som taxi – kunden sitter med knäna vid öronen och älskar varje sekund.' }
    ];
    const ROCKET = {
        name: 'Raketpaketet',
        desc: 'Kallgasdysor under bilen och bakom nummerplåten. Håll J (eller RAKET-knappen) så lyfter Roadstern. Landa på platta tak, flyg över kön och ta genvägar i duellerna.',
        levels: ['Nivå 1: hopp upp på taken och kallgasboost på Mellanslag', 'Nivå 2: längre flygturer, större tank och snabbare påfyllning']
    };
    // Vad nästa nivå ger, i klartext
    const EFFECT = {
        ludicrous: '+14 km/h toppfart och snabbare acceleration',
        battery: '20 % längre räckvidd',
        tires: 'Bättre grepp, även i snömodd',
        cooler: '+25 % dricks',
        spiris: '+60 kr på varje körning',
        tint: '+0,15 stjärnor på varje omdöme',
        sc: '25 % billigare laddning'
    };

    const TITLES = [[0, 'Nybörjare'], [1500, 'Pålitlig chaufför'], [5000, 'Stadens taxihjälte'], [12000, 'Taxikung'], [25000, 'Raketföraren'], [50000, 'Legend bakom ratten']];

    // Utmärkelser: test(S, g) – pengarna betalas ut direkt när de klaras
    const AWARDS = [
        { id: 'first', name: 'Första kunden', desc: 'Kör din första resa', reward: 100, test: (S) => S.rides >= 1 },
        { id: 'r10', name: 'Stammisföraren', desc: '10 körningar', reward: 300, test: (S) => S.rides >= 10 },
        { id: 'r25', name: 'Taxiveteran', desc: '25 körningar', reward: 700, test: (S) => S.rides >= 25 },
        { id: 'r50', name: 'Halvsekel', desc: '50 körningar', reward: 1500, test: (S) => S.rides >= 50 },
        { id: 'r100', name: 'Hundra resor', desc: '100 körningar', reward: 3000, test: (S) => S.rides >= 100 },
        { id: 's5', name: 'Femstjärnigt', desc: '5 resor med fem stjärnor', reward: 250, test: (S) => S.fiveStars >= 5 },
        { id: 's25', name: 'Stjärnregn', desc: '25 resor med fem stjärnor', reward: 900, test: (S) => S.fiveStars >= 25 },
        { id: 'duel1', name: 'Duellvinnare', desc: 'Vinn en duell mot en rival', reward: 200, test: (S) => S.duelsWon >= 1 },
        { id: 'duel5', name: 'Rivalskräck', desc: 'Vinn 5 dueller', reward: 700, test: (S) => S.duelsWon >= 5 },
        { id: 'race1', name: 'Laddkung', desc: 'Kom först i laddracet', reward: 300, test: (S) => S.raceBest === 1 },
        { id: 'air', name: 'Flygtaxi', desc: 'Kör någon till flygplatsen', reward: 300, test: (S) => S.arlanda >= 1 },
        { id: 'night', name: 'Nattuggla', desc: '5 resor mellan 22 och 06', reward: 350, test: (S) => S.nightRides >= 5 },
        { id: 'km', name: 'Mätaren snurrar', desc: 'Kör 50 km i spelet', reward: 400, test: (S) => S.odo - CFG.startOdometerKm >= 50 },
        { id: 'local', name: 'Lokalpatriot', desc: 'Få en kupong hos ett partnerställe', reward: 200, test: (S) => (S.coupons || []).length >= 1 },
        { id: 'cities', name: 'Rikstäckande', desc: 'Kör i alla städer', reward: 800, test: (S) => Object.keys(S.cities || {}).length >= Object.keys(MT.CITIES).length },
        { id: 'kit', name: 'Fullt utrustad', desc: 'Minst nivå 1 på alla uppgraderingar', reward: 600, test: (S, g) => G.UPGRADES.every((u) => g.lvl(u.id) >= 1) },
        { id: 'k10', name: 'Tiotusenklubben', desc: 'Tjäna 10 000 kr på resor', reward: 1000, test: (S) => S.earned >= 10000 },
        { id: 'roadster', name: 'Drömbilen', desc: 'Köp Tesla Roadster', reward: 0, test: (S) => !!(S.cars && S.cars.roadster) },
        { id: 'roof', name: 'Taklandning', desc: 'Landa Roadstern på ett tak', reward: 500, test: (S) => S.roofs >= 1 },
        { id: 'hop20', name: 'Kallgaspilot', desc: '20 raketlyft', reward: 800, test: (S) => S.hops >= 20 }
    ];

    const ROADSTER_QUOTES = [
        'Är det här en taxi eller en raket?',
        'Var ska jag ha väskan? I handskfacket?',
        'Jag beställde en vanlig taxi, inte en rymdfärd.',
        'Mina knän sitter vid öronen, men det är det värt.',
        'Om du lyfter mot taken vill jag ha det på film.',
        'Min mamma kommer aldrig att tro på det här.',
        'Har den verkligen raketer? Visa! Nej, vänta, visa inte.',
        'Den här bilen luktar nytt och lite farligt.'
    ];

    const Garage = (MT.Garage = {
        CARS, AWARDS, TITLES,
        titleFor(earned) { let t = TITLES[0][1]; for (const [n, name] of TITLES) if (earned >= n) t = name; return t; },
        nextTitle(earned) { for (const [n, name] of TITLES) if (earned < n) return { n, name }; return null; }
    });

    // ---------- Bilar ----------
    G.rocketLevel = function () {
        if (this.testDrive) return 2;
        if (this.activeCar !== 'roadster') return 0;
        return this.S.upgrades.rocket || 0;
    };

    G.setCar = function (id, silent) {
        const want = id === 'roadster' ? 'roadster' : 'x';
        if (this.car && (this.activeCar || 'x') === want) { this.activeCar = want; this.carLabels(); return; }
        if (this.car) this.scene.remove(this.car.group);
        this.car = want === 'roadster' ? MT.Vehicles.makeRoadster() : MT.Vehicles.makeModelX();
        this.scene.add(this.car.group);
        this.activeCar = want;
        this.doors = 0; this.doorsTarget = 0;
        this.carLabels();
        if (!silent && this.started) MT.Audio.wings(false);
    };
    G.carLabels = function () {
        const r = this.activeCar === 'roadster';
        if ($('car-name')) $('car-name').textContent = r ? (this.testDrive ? 'Roadster · provkörning' : 'Roadstern') : 'Krutgumman';
        if ($('t-wings')) $('t-wings').textContent = r ? 'Dörrar' : 'Falkvingar';
        const rl = this.rocketLevel();
        if ($('t-rocket')) $('t-rocket').classList.toggle('hidden', !rl);
        if ($('gas')) $('gas').classList.toggle('hidden', !rl);
        document.body.classList.toggle('has-rocket', !!rl);
    };

    // Bilbyte bara när ingen kund sitter i bilen och man står still på marken
    G.canSwap = function () {
        const S = this.S, T = S.trip, P = S.P;
        if (T && T.phase !== 'pickup') return 'Kunden sitter redan i bilen – byt efter resan.';
        if (S.duel || (S.race && S.race.state !== 'done')) return 'Kör klart duellen eller racet först.';
        if (P.z > 0.5 || this.air) return 'Landa först.';
        if (this.testDrive) return 'Du provkör redan.';
        return '';
    };
    G.driveCar = function (id) {
        const why = this.canSwap();
        if (why) { MT.UI.toast(why, 'warn'); return; }
        if (!this.S.cars[id]) return;
        this.S.car = id;
        this.closeModals();
        MT.UI.fade(id === 'roadster' ? 'Roadstern rullar ut ur garaget' : 'Krutgumman tar över passet', true);
        setTimeout(() => {
            this.setCar(id);
            this.snapCamera();
            MT.UI.fade('', false);
            MT.UI.toast(id === 'roadster' ? 'Roadstern är redo. Mellanslag för boost' + (this.rocketLevel() ? ', håll J för raketlyft.' : '.') : 'Tillbaka i Krutgumman. Falkvingarna har saknat dig.');
            this.save();
        }, 700);
    };
    G.buyCar = function (id) {
        const C = CARS.find((c) => c.id === id), S = this.S;
        if (!C || !C.price || S.cars[id] || S.money < C.price) return;
        S.money -= C.price;
        S.cars[id] = true;
        MT.Audio.cash();
        setTimeout(() => MT.Audio.win(), 300);
        this.closeModals();
        this.endTestDrive(true);
        MT.UI.fade('Grattis! ' + C.name + ' är din.', true);
        setTimeout(() => {
            MT.UI.fade('', false);
            if (!this.canSwap()) { this.S.car = id; this.setCar(id); this.snapCamera(); }
            MT.UI.toast('Nycklarna är dina. Nästa mål: Raketpaketet – då kan Roadstern lyfta.', 'money', 6);
            this.save();
        }, 1600);
    };
    G.buyRocket = function () {
        const S = this.S, lvl = S.upgrades.rocket || 0;
        if (!S.cars.roadster || lvl >= RK.prices.length) return;
        const c = RK.prices[lvl];
        if (S.money < c) return;
        S.money -= c;
        S.upgrades.rocket = lvl + 1;
        S.gas = 1;
        MT.Audio.cash();
        MT.UI.toast(lvl === 0 ? 'Raketpaketet är monterat! Kör Roadstern och håll J (eller RAKET) för att lyfta.' : 'Raketpaketet nivå 2: större tank och längre flygturer.', 'money', 6);
        this.carLabels();
        MT.UI.shop(S, G.UPGRADES);
        this.save();
    };

    // ---------- Provkörning ----------
    G.startTestDrive = function () {
        const S = this.S;
        if (S.cars.roadster) return;
        const why = this.canSwap();
        if (why) { MT.UI.toast(why, 'warn'); return; }
        if (this.lastTestT && this.time - this.lastTestT < 300) {
            const m = Math.ceil((300 - (this.time - this.lastTestT)) / 60);
            MT.UI.toast('Bilhandlaren vill se dig köra några resor först. Nästa provkörning om ' + m + ' min.', 'warn', 4);
            return;
        }
        this.closeModals();
        if (S.offer) { S.offer = null; MT.UI.offer(null); }
        if (S.trip) this.clearTrip();
        this.testDrive = { t: CFG.roadster.testDrive };
        S.gas = 1;
        MT.UI.fade('Provkörning: Tesla Roadster med raketpaket', true);
        setTimeout(() => {
            this.setCar('roadster');
            this.snapCamera();
            MT.UI.fade('', false);
            MT.UI.toast('Två minuter i storvinsten! Mellanslag ger kallgasboost, håll J (eller RAKET) för att lyfta. Försök landa på ett platt tak.', '', 7);
        }, 900);
    };
    G.endTestDrive = function (bought) {
        if (!this.testDrive) return;
        this.testDrive = null;
        this.lastTestT = this.time;
        if (bought) return;
        const S = this.S;
        MT.UI.fade('Provkörningen är slut', true);
        setTimeout(() => {
            this.setCar(S.car || 'x');
            const P = S.P;
            if (P.z > 0.5) this.rescue();
            this.snapCamera();
            MT.UI.fade('', false);
            const left = Math.max(0, CFG.roadster.price - S.money);
            MT.UI.toast('Roadstern rullade tillbaka till handlaren. ' + (left ? 'Det fattas ' + U.kr(left) + ' – kör några resor till!' : 'Du har råd! Öppna garaget.'), 'money', 6);
            S.offerT = 4;
        }, 1100);
    };

    // ---------- Mål, "du har råd" och utmärkelser ----------
    G.goal = function () {
        const S = this.S;
        if (!S.cars.roadster) return { name: 'Tesla Roadster', cost: CFG.roadster.price };
        const rl = S.upgrades.rocket || 0;
        if (rl < RK.prices.length) return { name: 'Raketpaketet' + (rl ? ' nivå 2' : ''), cost: RK.prices[rl] };
        let best = null;
        for (const u of G.UPGRADES) if (this.lvl(u.id) < u.max) { const c = this.upgradeCost(u); if (!best || c < best.cost) best = { name: u.name, cost: c }; }
        return best;
    };
    G.affordable = function () {
        const S = this.S, out = [];
        for (const u of G.UPGRADES) if (this.lvl(u.id) < u.max && S.money >= this.upgradeCost(u)) out.push({ id: u.id + this.lvl(u.id), name: u.name });
        if (!S.cars.roadster && S.money >= CFG.roadster.price) out.push({ id: 'roadster', name: 'Tesla Roadster – storvinsten' });
        const rl = S.upgrades.rocket || 0;
        if (S.cars.roadster && rl < RK.prices.length && S.money >= RK.prices[rl]) out.push({ id: 'rocket' + rl, name: 'Raketpaketet' });
        return out;
    };

    G.rewardsUpdate = function (dt) {
        this.rewT = (this.rewT || 0) - dt;
        if (this.rewT > 0) return;
        this.rewT = 1;
        const S = this.S;
        // utmärkelser (en åt gången så att de syns)
        if (!this.awardQ) this.awardQ = [];
        for (const a of AWARDS) {
            if (S.awards[a.id] || this.awardQ.includes(a)) continue;
            if (a.test(S, this)) this.awardQ.push(a);
        }
        if (this.awardQ.length && (!this.awardT || this.time - this.awardT > 3.2)) {
            const a = this.awardQ.shift();
            S.awards[a.id] = Date.now();
            if (a.reward) S.money += a.reward;
            this.awardT = this.time;
            MT.UI.award(a);
            MT.Audio.chime();
            this.save();
        }
        // ny titel
        const title = Garage.titleFor(S.earned);
        if (this.lastTitle && title !== this.lastTitle) { MT.UI.toast('Ny titel: ' + title + '!', 'money', 4.5); MT.Audio.win(); }
        this.lastTitle = title;
        // har råd med något nytt?
        const aff = this.affordable();
        const seen = this.affSeen || new Set(aff.map((x) => x.id));
        const fresh = aff.filter((x) => !seen.has(x.id));
        if (fresh.length && this.started) {
            MT.UI.toast('Nu har du råd med ' + fresh[0].name + '! Öppna garaget (G eller skiftnyckeln).', 'money', 5);
            $('b-shop').classList.add('ready');
        }
        if (!aff.length) $('b-shop').classList.remove('ready');
        this.affSeen = new Set(aff.map((x) => x.id));
        MT.UI.goal(this);
    };

    // ---------- Krokar i spelet ----------
    const baseUpdate = G.update;
    G.update = function (dt) {
        baseUpdate.call(this, dt);
        this.rewardsUpdate(dt);
        if (this.testDrive) {
            const TD = this.testDrive;
            TD.t -= dt;
            if (TD.t <= 0 && !(this.air || this.S.P.z > 0.5)) this.endTestDrive(false);
            else if (TD.t <= -10) this.endTestDrive(false);
        }
    };

    const basePayout = G.payout;
    G.payout = function (T, st) {
        basePayout.call(this, T, st);
        const S = this.S;
        if (T.stars === 5) S.fiveStars = (S.fiveStars || 0) + 1;
        if (this.isNight()) S.nightRides = (S.nightRides || 0) + 1;
    };

    const baseShop = G.openShop;
    G.openShop = function () { $('b-shop').classList.remove('ready'); baseShop.call(this); };

    const baseQuote = MT.PASSENGERS.quoteFor;
    MT.PASSENGERS.quoteFor = function (dest, pickup, night, rng) {
        if (G.activeCar === 'roadster' && rng() < 0.45) return ROADSTER_QUOTES[Math.floor(rng() * ROADSTER_QUOTES.length)];
        return baseQuote.call(this, dest, pickup, night, rng);
    };

    // ---------- Gränssnitt ----------
    const UI = MT.UI;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

    UI.award = function (a) {
        const f = document.createDocumentFragment();
        f.append(el('div', 'award-kicker', 'Utmärkelse'), el('div', 'award-name', a.name), el('div', 'award-desc', a.desc + (a.reward ? ' · +' + U.kr(a.reward) : '')));
        this.toast(f, 'award', 4.5);
    };

    UI.goal = function (g) {
        const box = $('goal');
        if (!box) return;
        const S = g.S;
        if (g.testDrive) {
            const t = Math.max(0, Math.ceil(g.testDrive.t));
            $('goal-name').textContent = 'Provkörning';
            $('goal-num').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' kvar';
            $('goal-fill').style.width = (100 * t / CFG.roadster.testDrive) + '%';
            box.classList.add('test');
            return;
        }
        box.classList.remove('test');
        const goal = g.goal();
        if (!goal) { $('goal-name').textContent = Garage.titleFor(S.earned); $('goal-num').textContent = 'Alla mål klara'; $('goal-fill').style.width = '100%'; return; }
        $('goal-name').textContent = 'Mål: ' + goal.name;
        $('goal-num').textContent = U.kr(Math.min(S.money, goal.cost)) + ' / ' + U.kr(goal.cost);
        $('goal-fill').style.width = Math.min(100, (100 * S.money) / goal.cost) + '%';
        box.classList.toggle('ready', S.money >= goal.cost);
    };

    // 0–80 km/h med den accelerationskurva som körfysiken använder
    function zeroTo(st, v1) {
        let v = 0, t = 0;
        const maxV = st.maxSpeed;
        if (maxV <= v1) return null;
        while (v < v1 && t < 30) { v += st.accel * Math.max(0, 1 - Math.pow(v / maxV, 2)) * 0.02; v -= v * st.base.drag * 0.02; t += 0.02; }
        return t;
    }

    UI.shop = function (S, ups) {
        const g = this.g;
        $('shop-money').textContent = 'Kassa: ' + U.kr(S.money) + ' · ' + Garage.titleFor(S.earned);

        // --- Bilar ---
        const cars = $('shop-cars');
        cars.textContent = '';
        const active = g.activeCar || 'x';
        for (const C of CARS) {
            const owned = !!S.cars[C.id];
            const card = el('div', 'car-card' + (C.id === 'roadster' ? ' hero' : '') + (active === C.id ? ' on' : ''));
            const top = el('div', 'car-top');
            top.append(el('span', 'car-kicker', C.model), el('h3', '', C.name));
            card.append(top, el('p', '', C.desc));
            const foot = el('div', 'car-foot');
            if (owned) {
                if (active === C.id && !g.testDrive) foot.append(el('span', 'car-tag', 'Du kör den'));
                else { const b = el('button', 'btn-primary small', 'Kör ' + (C.id === 'x' ? 'Krutgumman' : 'Roadstern')); b.addEventListener('click', () => g.driveCar(C.id)); foot.append(b); }
            } else {
                const prog = el('div', 'car-prog');
                const bar = el('i'); bar.style.width = Math.min(100, (100 * S.money) / C.price) + '%';
                prog.append(bar);
                const price = el('span', 'car-price', U.kr(C.price));
                const buy = el('button', 'btn-primary small', S.money >= C.price ? 'Köp drömbilen' : 'Fattas ' + U.kr(C.price - S.money));
                buy.disabled = S.money < C.price;
                buy.addEventListener('click', () => g.buyCar(C.id));
                const test = el('button', 'btn-ghost small', g.testDrive ? 'Provkörs nu' : 'Provkör 2 min');
                test.disabled = !!g.testDrive;
                test.addEventListener('click', () => g.startTestDrive());
                foot.append(price, test, buy);
                card.append(prog);
            }
            card.append(foot);
            cars.appendChild(card);
        }
        // Raketpaketet
        {
            const lvl = S.upgrades.rocket || 0, max = lvl >= RK.prices.length, cost = RK.prices[Math.min(lvl, RK.prices.length - 1)];
            const card = el('div', 'car-card rocket' + (S.cars.roadster ? '' : ' locked'));
            const top = el('div', 'car-top');
            top.append(el('span', 'car-kicker', 'Tillbehör till Roadstern'), el('h3', '', ROCKET.name));
            card.append(top, el('p', '', ROCKET.desc));
            const pips = el('div', 'pips');
            for (let i = 0; i < RK.prices.length; i++) { const p = el('i'); if (i < lvl) p.className = 'on'; pips.appendChild(p); }
            card.append(pips, el('small', 'car-next', max ? 'Fullt utbyggt.' : ROCKET.levels[lvl]));
            const foot = el('div', 'car-foot');
            if (!S.cars.roadster) foot.append(el('span', 'car-tag dim', 'Kräver Roadstern'), el('span', 'car-price', U.kr(RK.prices[0])));
            else if (max) foot.append(el('span', 'car-tag', 'Maxad'));
            else {
                const b = el('button', 'btn-primary small', 'Köp ' + U.kr(cost));
                b.disabled = S.money < cost;
                b.addEventListener('click', () => g.buyRocket());
                foot.append(el('span', 'car-price', U.kr(cost)), b);
            }
            card.append(foot);
            cars.appendChild(card);
        }

        // --- Bilens värden ---
        const st = g.stats();
        const box = $('shop-stats');
        box.textContent = '';
        box.append(el('h3', 'shop-h', (active === 'roadster' ? 'Roadstern' : 'Krutgumman') + ' just nu'));
        const z = zeroTo(st, 22.2);
        const rows = [
            ['Toppfart', Math.round(st.maxSpeed * 3.6) + ' km/h', st.maxSpeed / 50],
            ['0–80 km/h', z ? z.toFixed(1).replace('.', ',') + ' s' : '–', z ? Math.min(1, 1.6 / z) : 0],
            ['Räckvidd', U.km(100 / (CFG.battery.drainPerMeter * st.drainMul)), Math.min(1, 100 / (CFG.battery.drainPerMeter * st.drainMul) / 22000)],
            ['Grepp', Math.round(st.grip * 10) / 10 + '', Math.min(1, st.grip / 15)]
        ];
        if (g.rocketLevel()) rows.push(['Raketlyft', 'nivå ' + g.rocketLevel(), g.rocketLevel() / 2]);
        for (const [k, v, f] of rows) {
            const r = el('div', 'stat-row');
            const bar = el('div', 'stat-bar'); const i = el('i'); i.style.width = Math.round(U.clamp(f, 0.04, 1) * 100) + '%'; bar.append(i);
            r.append(el('span', 'stat-k', k), bar, el('b', 'stat-v', v));
            box.appendChild(r);
        }

        // --- Uppgraderingar ---
        const list = $('shop-list');
        list.textContent = '';
        for (const u of ups) {
            const lvl = S.upgrades[u.id] || 0, max = lvl >= u.max, cost = g.upgradeCost(u);
            const card = el('div', 'up' + (!max && S.money >= cost ? ' can' : ''));
            card.append(el('h3', '', u.name), el('p', '', u.desc));
            const pips = el('div', 'pips');
            for (let i = 0; i < u.max; i++) { const pi = el('i'); if (i < lvl) pi.className = 'on'; pips.appendChild(pi); }
            card.append(pips);
            if (!max) card.append(el('small', 'up-next', 'Nästa nivå: ' + EFFECT[u.id]));
            const foot = el('div', 'up-foot');
            const b = el('button', '', max ? 'Klar' : 'Köp');
            b.disabled = max || S.money < cost;
            b.addEventListener('click', () => g.buy(u));
            foot.append(el('span', 'up-cost', max ? 'Maxad' : U.kr(cost)), b);
            card.append(foot);
            list.appendChild(card);
        }

        // --- Utmärkelser ---
        const aw = $('shop-awards');
        aw.textContent = '';
        let n = 0;
        for (const a of AWARDS) {
            const done = !!S.awards[a.id];
            if (done) n++;
            const c = el('div', 'aw' + (done ? ' done' : ''));
            c.append(el('b', '', a.name), el('span', '', a.desc), el('small', '', a.reward ? (done ? 'Fick ' : '') + '+' + U.kr(a.reward) : 'Äran'));
            aw.appendChild(c);
        }
        $('shop-award-n').textContent = n + ' av ' + AWARDS.length;
        const nt = Garage.nextTitle(S.earned);
        $('shop-title').textContent = 'Titel: ' + Garage.titleFor(S.earned) + (nt ? ' · nästa, ' + nt.name + ', vid ' + U.kr(nt.n) + ' intjänat' : '');
    };
})();
