// ============================================================================
// UI.JS – HUD, minikarta, stora kartan, reseerbjudanden, garage, meny
// ============================================================================
(function () {
    const U = MT.util;
    const $ = (id) => document.getElementById(id);
    const fmtStars = (r) => '★ ' + r.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const UI = (MT.UI = {
        init(game, grid) {
            this.g = game;
            this.grid = grid;
            this.mini = $('minimap');
            this.mctx = this.mini.getContext('2d');
            this.prerender(grid);
            this.labels = this.districtLabels(grid);
            this.hudT = 0;

            const click = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); MT.Audio.click(); fn(); });
            click('b-map', () => game.toggleMap());
            click('b-shop', () => game.openShop());
            click('b-radio', () => game.cycleRadio());
            click('b-cam', () => game.cycleCamera());
            click('b-duel', () => game.startDuel());
            click('b-charge', () => game.startChargeRace());
            $('t-charge').addEventListener('pointerdown', (e) => { e.preventDefault(); game.startChargeRace(); });
            click('b-menu', () => game.openMenu());
            click('b-accept', () => game.acceptOffer());
            click('b-decline', () => game.declineOffer());
            click('b-cancel', () => game.cancelTrip());
            click('b-bigmap-close', () => game.toggleMap(false));
            this.mini.addEventListener('click', () => game.toggleMap(true));
            $('bigmap-c').addEventListener('click', () => game.toggleMap(false));
            document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => game.closeModals()));
            document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) game.closeModals(); }));

            // Pekkontroller
            const hold = (id, key) => {
                const el = $(id);
                const on = (e) => { e.preventDefault(); game.input[key] = true; el.classList.add('on'); if (key === 'horn') MT.Audio.hornOn(); };
                const off = (e) => { game.input[key] = false; el.classList.remove('on'); if (key === 'horn') MT.Audio.hornOff(); };
                el.addEventListener('pointerdown', on);
                el.addEventListener('pointerup', off);
                el.addEventListener('pointercancel', off);
                el.addEventListener('pointerleave', off);
                el.addEventListener('contextmenu', (e) => e.preventDefault());
            };
            hold('t-left', 'left'); hold('t-right', 'right'); hold('t-gas', 'up'); hold('t-brake', 'down'); hold('t-boost', 'boost'); hold('t-horn', 'horn'); hold('t-rocket', 'rocket');
            click('goal', () => game.openShop());
            $('t-wings').addEventListener('pointerdown', (e) => { e.preventDefault(); game.toggleWings(); });

            // Meny
            const A = MT.Audio;
            const bindRange = (id, key) => {
                const el = $(id);
                el.value = A.vol[key];
                el.addEventListener('input', () => { A.vol[key] = parseFloat(el.value); if (key === 'sfx') A.vol.engine = A.vol.sfx; A.applyVolumes(); game.saveSettings(); });
            };
            bindRange('v-master', 'master'); bindRange('v-music', 'music'); bindRange('v-sfx', 'sfx');
            $('m-voices').addEventListener('change', (e) => { A.voices = e.target.checked; game.saveSettings(); });
            $('m-touch').addEventListener('change', (e) => { game.settings.touch = e.target.checked; game.settings.touchAuto = false; this.showTouch(game.settings.touch); game.saveSettings(); });
            $('m-mute').addEventListener('change', (e) => { A.muted = e.target.checked; A.applyVolumes(); });
            document.querySelectorAll('#m-weather button').forEach((b) => b.addEventListener('click', () => { game.setWeatherMode(b.dataset.w); this.syncMenu(); }));
            document.querySelectorAll('#m-time button').forEach((b) => b.addEventListener('click', () => { game.S.hour = parseFloat(b.dataset.h); this.toast('Klockan är nu ' + U.clock(game.S.hour)); }));
            $('m-rescue').addEventListener('click', () => game.rescue());
            let resetArmed = false;
            $('m-reset').addEventListener('click', () => {
                if (!resetArmed) { resetArmed = true; $('m-reset-confirm').textContent = 'Tryck igen för att radera allt sparat.'; setTimeout(() => { resetArmed = false; $('m-reset-confirm').textContent = ''; }, 4000); return; }
                game.resetSave();
            });
        },

        // ---------- Pass, tid och årstid på startskärmen ----------
        startOptions(g) {
            const S = g.settings, scen = MT.CITY.scenarios || [];
            const pick = $('mode-pick');
            const modes = [{ id: 'normal', title: 'Vanligt pass', blurb: 'Kör när du vill, välj tid och årstid' }].concat(scen);
            if (!scen.find((x) => x.id === S.mode)) S.mode = 'normal';
            const draw = () => {
                pick.textContent = '';
                for (const m of modes) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = m.id === S.mode ? 'on' : '';
                    const n = document.createElement('b'); n.textContent = m.title;
                    const t = document.createElement('span'); t.textContent = m.blurb;
                    b.append(n, t);
                    b.addEventListener('click', () => { S.mode = m.id; g.saveSettings(); draw(); });
                    pick.appendChild(b);
                }
                $('set-hour').style.display = S.mode === 'normal' ? '' : 'none';
            };
            pick.classList.toggle('hidden', !scen.length);
            draw();
            const hour = $('opt-hour');
            hour.value = S.hour != null && hour.querySelector('option[value="' + S.hour + '"]') ? String(S.hour) : '15';
            hour.addEventListener('change', () => { S.hour = hour.value; g.saveSettings(); });
            const season = $('opt-season');
            season.value = S.season || 'auto';
            season.addEventListener('change', () => {
                S.season = season.value; g.saveSettings();
                // träden och snön byggs när stan laddas, så sidan laddas om
                this.loading({ winter: 'Det börjar snöa…', spring: 'Knopparna brister…', summer: 'Sommaren kommer…', autumn: 'Löven gulnar…', auto: 'Byter årstid…' }[season.value], 0.05);
                $('loading').classList.remove('hidden'); $('start-ready').classList.add('hidden');
                setTimeout(() => location.reload(), 300);
            });
        },

        // ---------- Stadsväljare (startskärm och meny) ----------
        cityPicker() {
            const pick = $('city-pick');
            if (pick) {
                pick.textContent = '';
                for (const C of Object.values(MT.CITIES).sort((a, b) => (a.order ?? 50) - (b.order ?? 50))) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = C.id === MT.CITY.id ? 'on' : '';
                    b.setAttribute('aria-pressed', C.id === MT.CITY.id ? 'true' : 'false');
                    const n = document.createElement('b'); n.textContent = C.name;
                    const t = document.createElement('span'); t.textContent = C.tagline || '';
                    b.append(n, t);
                    b.addEventListener('click', () => { if (C.id !== MT.CITY.id) { this.loading('Kör till ' + C.name + '…', 0.05); MT.switchCity(C.id); } });
                    pick.appendChild(b);
                }
                // källor för kartdata (krävs av OpenStreetMaps licens)
                let cr = $('city-credits');
                if (!cr) { cr = document.createElement('p'); cr.id = 'city-credits'; pick.after(cr); }
                cr.textContent = MT.CITY.credits || '';
            }
            const seg = $('m-city');
            if (seg) {
                seg.textContent = '';
                for (const C of Object.values(MT.CITIES).sort((a, b) => (a.order ?? 50) - (b.order ?? 50))) {
                    const b = document.createElement('button');
                    b.textContent = C.name;
                    b.className = C.id === MT.CITY.id ? 'on' : '';
                    b.addEventListener('click', () => { if (C.id !== MT.CITY.id) { MT.UI.fade('Kör till ' + C.name + '…', true); this.g && this.g.save && this.g.save(); setTimeout(() => MT.switchCity(C.id), 400); } });
                    seg.appendChild(b);
                }
            }
        },

        // ---------- Start / laddning ----------
        loading(text, pct) { $('load-text').textContent = text; $('load-fill').style.width = Math.round(pct * 100) + '%'; },
        ready() { $('loading').classList.add('hidden'); $('start-ready').classList.remove('hidden'); },
        hideStart() { $('start').classList.add('hidden'); $('hud').classList.remove('hidden'); },
        showTouch(on) { $('touch').classList.toggle('hidden', !on); document.body.classList.toggle('touch-on', !!on); },

        // ---------- Kartbild ----------
        prerender(grid) {
            const c = document.createElement('canvas');
            c.width = grid.GW; c.height = grid.GH;
            const ctx = c.getContext('2d');
            const img = ctx.createImageData(grid.GW, grid.GH);
            const col = { 0: [16, 40, 62], 1: [40, 44, 50], 2: [110, 118, 130], 3: [33, 60, 40], 4: [55, 60, 68], 5: [80, 84, 92], 6: [33, 60, 40] };
            const d = img.data;
            for (let k = 0; k < grid.type.length; k++) {
                const t = grid.type[k];
                const cc = t === 2 && grid.under[k] ? [130, 138, 150] : col[t] || col[1];
                d[k * 4] = cc[0]; d[k * 4 + 1] = cc[1]; d[k * 4 + 2] = cc[2]; d[k * 4 + 3] = 255;
            }
            ctx.putImageData(img, 0, 0);
            this.mapImg = c;
        },

        districtLabels(grid) {
            const out = [];
            for (const D of MT.MAP.districts) {
                let sx = 0, sy = 0, n = 0;
                const [x0, y0, x1, y1] = D.rect;
                for (let y = Math.max(0, y0); y < Math.min(MT.MAP.H, y1); y += 16) for (let x = Math.max(0, x0); x < Math.min(MT.MAP.W, x1); x += 16) {
                    const t = grid.typeAt(x, y);
                    if (t !== MT.T.WATER && t >= 0) { sx += x; sy += y; n++; }
                }
                if (n) out.push({ name: D.name, x: sx / n, y: sy / n });
            }
            return out;
        },

        // ---------- Minikarta ----------
        drawMinimap(st) {
            const cv = this.mini;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const cssW = cv.clientWidth || 150;
            if (cv.width !== Math.round(cssW * dpr)) { cv.width = cv.height = Math.round(cssW * dpr); }
            const S = cv.width, ctx = this.mctx, P = st.P;
            const range = 230 + Math.min(260, Math.abs(P.v) * 7);
            const k = S / 2 / range;
            const th = -Math.PI / 2 - st.camH;
            const cos = Math.cos(th), sin = Math.sin(th);
            const toS = (x, y) => { const dx = (x - P.x) * k, dy = (y - P.y) * k; return [S / 2 + dx * cos - dy * sin, S / 2 + dx * sin + dy * cos]; };
            ctx.save();
            ctx.clearRect(0, 0, S, S);
            ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); ctx.clip();
            ctx.fillStyle = 'rgb(16,40,62)'; ctx.fillRect(0, 0, S, S);
            ctx.save();
            ctx.translate(S / 2, S / 2); ctx.rotate(th); ctx.scale(k, k); ctx.translate(-P.x, -P.y);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(this.mapImg, 0, 0, MT.MAP.W, MT.MAP.H);
            for (const z of st.surge) {
                ctx.fillStyle = 'rgba(255,80,50,0.13)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
            }
            if (st.routePts && st.routePts.length > 1) {
                ctx.strokeStyle = st.routeColor; ctx.lineWidth = 7 / k; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(st.routePts[0].x, st.routePts[0].y);
                for (const p of st.routePts) ctx.lineTo(p.x, p.y);
                ctx.stroke();
            }
            ctx.restore();
            const pin = (x, y, color, r = 6, clamp = true) => {
                let [sx, sy] = toS(x, y);
                const dx = sx - S / 2, dy = sy - S / 2, L = Math.hypot(dx, dy), lim = S / 2 - r - 3;
                if (L > lim) { if (!clamp) return; sx = S / 2 + (dx / L) * lim; sy = S / 2 + (dy / L) * lim; }
                ctx.fillStyle = color; ctx.strokeStyle = '#0b0e13'; ctx.lineWidth = 2 * dpr;
                ctx.beginPath(); ctx.arc(sx, sy, r * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            };
            for (const c of MT.MAP.chargers) pin(c.cx, c.cy, '#ff4d5e', 3.5, false);
            for (const r of st.rivals) if (r.visible) pin(r.x, r.y, r.color, 4.5, true);
            for (const t of st.targets) pin(t.x, t.y, t.color, 6, true);
            ctx.restore();
            // spelaren
            ctx.save();
            ctx.translate(S / 2, S / 2);
            ctx.rotate(P.h - st.camH);
            ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#0b0e13'; ctx.lineWidth = 2 * dpr;
            ctx.beginPath(); ctx.moveTo(0, -9 * dpr); ctx.lineTo(6.5 * dpr, 7 * dpr); ctx.lineTo(0, 3.5 * dpr); ctx.lineTo(-6.5 * dpr, 7 * dpr); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
            // N
            const [nx, ny] = (() => { const a = th - Math.PI / 2; return [S / 2 + Math.cos(a) * (S / 2 - 11 * dpr), S / 2 + Math.sin(a) * (S / 2 - 11 * dpr)]; })();
            ctx.fillStyle = '#fff'; ctx.font = `800 ${11 * dpr}px Barlow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('N', nx, ny);
        },

        // ---------- Stora kartan ----------
        drawBigMap(st) {
            const cv = $('bigmap-c');
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
            const ctx = cv.getContext('2d');
            const pad = 20 * dpr, W = cv.width, H = cv.height - 60 * dpr;
            const k = Math.min((W - pad * 2) / MT.MAP.W, (H - pad * 2) / MT.MAP.H);
            const ox = (W - MT.MAP.W * k) / 2, oy = pad;
            const X = (x) => ox + x * k, Y = (y) => oy + y * k;
            ctx.fillStyle = '#071019'; ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(this.mapImg, ox, oy, MT.MAP.W * k, MT.MAP.H * k);
            for (const z of st.surge) {
                ctx.fillStyle = 'rgba(255,80,50,0.25)'; ctx.beginPath(); ctx.arc(X(z.x), Y(z.y), z.r * k, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffb0a0'; ctx.font = `800 ${12 * dpr}px Barlow, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('×' + z.mul.toFixed(1).replace('.', ','), X(z.x), Y(z.y));
            }
            if (st.routePts && st.routePts.length > 1) {
                ctx.strokeStyle = st.routeColor; ctx.lineWidth = 4 * dpr; ctx.lineJoin = 'round';
                ctx.beginPath(); ctx.moveTo(X(st.routePts[0].x), Y(st.routePts[0].y));
                for (const p of st.routePts) ctx.lineTo(X(p.x), Y(p.y));
                ctx.stroke();
            }
            ctx.textAlign = 'center';
            ctx.font = `800 ${Math.round(U.clamp(k * 42, 9, 15) * dpr)}px 'Barlow Condensed', Arial, sans-serif`;
            for (const L of this.labels) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(L.name.toUpperCase(), X(L.x), Y(L.y)); }
            const small = k * 1000 > 0.18 * dpr * 1000;
            ctx.font = `600 ${10 * dpr}px Barlow, Arial, sans-serif`;
            for (const s of MT.MAP.stops) {
                ctx.fillStyle = '#d6dde6'; ctx.beginPath(); ctx.arc(X(s.px), Y(s.py), 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
                if (small) { ctx.fillStyle = 'rgba(214,221,230,0.7)'; ctx.fillText(s.name.replace(/ \(.*\)/, ''), X(s.px), Y(s.py) - 5 * dpr); }
            }
            for (const c of MT.MAP.chargers) { ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.arc(X(c.cx), Y(c.cy), 4 * dpr, 0, Math.PI * 2); ctx.fill(); }
            for (const t of st.targets) { ctx.fillStyle = t.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(X(t.x), Y(t.y), 7 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
            ctx.save();
            ctx.translate(X(st.P.x), Y(st.P.y)); ctx.rotate(st.P.h + Math.PI / 2);
            ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * dpr;
            ctx.beginPath(); ctx.moveTo(0, -11 * dpr); ctx.lineTo(8 * dpr, 9 * dpr); ctx.lineTo(0, 4 * dpr); ctx.lineTo(-8 * dpr, 9 * dpr); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
            ctx.fillStyle = '#fff'; ctx.font = `800 ${18 * dpr}px 'Barlow Condensed', Arial, sans-serif`; ctx.textAlign = 'left';
            ctx.fillText(MT.CITY.title, ox + 10 * dpr, oy + 24 * dpr);
        },

        // ---------- HUD ----------
        hud(st, dt) {
            this.hudT -= dt;
            if (this.hudT > 0) return;
            this.hudT = 0.1;
            const P = st.P;
            $('s-money').textContent = U.kr(st.money);
            $('s-rating').textContent = fmtStars(st.rating);
            $('s-rides').textContent = st.rides;
            $('s-odo').textContent = (st.odo / 10).toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' mil';
            $('clock-time').textContent = U.clock(st.hour);
            $('clock-wx').textContent = { clear: st.hour > 6 && st.hour < 18 ? 'Klart' : 'Stjärnklart', snow: 'Snöfall', rain: 'Regn' }[st.weather] + ' · ' + (st.temp > 0 ? '+' : '') + st.temp + '°';
            $('speed').textContent = Math.round(Math.abs(P.v) * 3.6);
            const gear = Math.abs(P.v) < 0.2 && !st.input.up && !st.input.down ? 'P' : P.v < -0.2 ? 'R' : 'D';
            document.querySelectorAll('.gears span').forEach((s) => s.classList.toggle('on', s.dataset.g === gear));
            const b = Math.max(0, P.battery);
            $('batt-fill').style.width = b + '%';
            $('batt-fill').style.background = b > 40 ? 'var(--green)' : b > 15 ? '#f5c518' : 'var(--red)';
            $('batt-pct').textContent = Math.round(b) + ' %';
            $('range').textContent = '≈ ' + U.km(st.rangeM) + ' kvar · laddare ' + U.km(st.chargerDist);
            $('b-charge').classList.toggle('low', b < 30 && !st.race);
            $('b-charge').classList.toggle('off', !!st.race);
            $('t-charge').classList.toggle('low', b < 30 && !st.race);
            $('t-charge').classList.toggle('off', !!st.race);
            $('radio-name').textContent = MT.Radio.name();
        },

        trip(st) {
            const el = $('trip');
            const T = st.trip, D = st.duel, R = st.race;
            if (!T && !D && !R) { el.classList.add('hidden'); return; }
            $('trip-sick').classList.add('hidden');
            el.classList.remove('hidden');
            el.classList.toggle('dest', !!T && T.phase !== 'pickup' && T.phase !== 'boarding');
            el.classList.toggle('duel', !!D || (!!R && !T));
            if (R && !T && !D) {
                const kwh = (v) => v.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr/kWh';
                const done = R.state === 'done';
                $('trip-phase').textContent = done ? 'Laddracet är klart' : MT.CITY.chargeRace.title;
                $('trip-fare').textContent = kwh(st.racePrice);
                $('trip-title').textContent = done ? 'Du kom ' + ['1:a', '2:a', '3:e', '4:e', '5:e', '6:e', '7:e', '8:e'][R.playerPos - 1] + ' av 8' : 'Placering ' + R.pos + ' av 8';
                const goal = this.g && this.g.raceCharger ? this.g.raceCharger.name : 'laddaren';
                $('trip-sub').textContent = R.state === 'countdown' ? 'Gör dig redo – motorerna surrar…' : done ? 'Stanna vid ' + goal + ' för racepriset' : 'Mål: ' + goal;
                $('trip-dist').textContent = done ? 'Gäller tills du kör iväg' : U.km(Math.max(0, R.total - R.pS));
                $('trip-eta').textContent = done ? '' : 'Etta får ' + kwh(MT.CFG.chargeRace.prices[0]);
                $('b-cancel').textContent = 'Lämna kön';
                $('b-cancel').style.display = done ? 'none' : '';
                return;
            }
            if (D) {
                $('trip-phase').textContent = 'Duell mot ' + D.rival.name;
                $('trip-fare').textContent = U.kr(D.prize);
                $('trip-title').textContent = D.finish.name;
                $('trip-sub').textContent = D.state === 'countdown' ? 'Gör dig redo…' : 'Först till målet vinner!';
                $('trip-dist').textContent = U.km(st.routeLen || 0);
                $('trip-eta').textContent = 'Rival: ' + U.km(Math.max(0, D.total - D.s));
                $('b-cancel').textContent = 'Ge upp';
                $('b-cancel').style.display = '';
                return;
            }
            const pick = T.phase === 'pickup' || T.phase === 'boarding' || T.phase === 'waiting';
            $('trip-phase').textContent = T.phase === 'waiting' ? 'Väntar på kunden…' : pick ? 'Hämta kund' : T.phase === 'alighting' ? 'Framme!' : 'Kör till';
            const sick = $('trip-sick');
            sick.classList.toggle('hidden', !(T.sick != null && T.phase === 'riding'));
            if (T.sick != null) { sick.querySelector('b').style.width = Math.round(Math.min(1, T.sick) * 100) + '%'; sick.classList.toggle('hot', T.sick > 0.6); }
            $('trip-fare').textContent = U.kr(T.fare);
            $('trip-title').textContent = pick ? T.pickup.name : T.dest.name;
            $('trip-sub').textContent = T.passenger.name + ' ' + fmtStars(T.passenger.rating) + (T.surge > 1 ? ' · prishöjning ×' + T.surge.toFixed(1).replace('.', ',') : '');
            $('trip-dist').textContent = U.km(st.routeLen || 0);
            if (!pick && T.phase === 'riding') {
                const left = Math.max(0, T.eta - T.elapsed);
                $('trip-eta').textContent = left > 0 ? 'Bonus: ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') : 'Ingen tidsbonus';
            } else $('trip-eta').textContent = '';
            $('b-cancel').textContent = 'Avbryt';
            $('b-cancel').style.display = '';
        },

        toast(text, kind = '', dur = 3.2) {
            const box = $('toasts');
            const d = document.createElement('div');
            d.className = 'toast ' + kind;
            if (typeof text === 'string') d.textContent = text; else d.append(text);
            box.appendChild(d);
            while (box.children.length > 4) box.removeChild(box.firstChild);
            setTimeout(() => { d.style.transition = 'opacity .4s'; d.style.opacity = '0'; setTimeout(() => d.remove(), 450); }, dur * 1000);
        },
        reviewToast(stars, text, amount) {
            const f = document.createDocumentFragment();
            const s = document.createElement('div'); s.className = 'stars'; s.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
            const q = document.createElement('div'); q.textContent = '”' + text + '”';
            const m = document.createElement('div'); m.style.color = 'var(--green)'; m.style.fontWeight = '800'; m.textContent = '+ ' + U.kr(amount);
            f.append(s, q, m);
            this.toast(f, 'money', 4.5);
        },
        area(name) {
            const el = $('area');
            el.textContent = name;
            el.classList.add('on');
            clearTimeout(this.areaT);
            this.areaT = setTimeout(() => el.classList.remove('on'), 2200);
        },
        countdown(txt) { $('countdown').textContent = txt || ''; },
        fade(text, on) { $('fade-text').textContent = text || ''; $('fade').classList.toggle('on', on); },

        // ---------- Erbjudande ----------
        offer(o) {
            const el = $('offer');
            if (!o) { el.classList.add('hidden'); return; }
            el.classList.remove('hidden');
            $('offer-fare').textContent = '≈ ' + U.kr(o.fare);
            const badges = $('offer-badges');
            badges.textContent = '';
            const badge = (t, c) => { const b = document.createElement('span'); b.className = 'badge ' + (c || ''); b.textContent = t; badges.appendChild(b); };
            if (o.surge > 1) badge('×' + o.surge.toFixed(1).replace('.', ','));
            if (o.night) badge('Nattaxa', 'night');
            if (o.dest.kind === 'airport') badge(MT.CITY.airport.badge || 'Flyg', 'air');
            if (o.passenger.couple) badge('2 personer', 'night');
            if (o.passenger.drunk) badge(o.passenger.drunk > 0.8 ? 'Mycket glad' : 'Berusad', 'drunk');
            if (o.dest.partner && MT.Partners && MT.Partners.offerFor(o.dest.partner)) badge('Erbjudande vid 5 ★', 'partner');
            $('offer-pass').textContent = o.passenger.name + ' ' + fmtStars(o.passenger.rating);
            $('offer-pick').textContent = o.pickup.name;
            $('offer-pick-meta').textContent = Math.max(1, Math.round(o.toPickLen / 11 / 60)) + ' min · ' + U.km(o.toPickLen) + ' bort';
            $('offer-dest').textContent = o.dest.name;
            $('offer-dest-meta').textContent = Math.max(1, Math.round(o.tripLen / 11 / 60)) + ' min · ' + U.km(o.tripLen);
        },
        offerRing(frac) { $('offer-ring').style.strokeDashoffset = String(106.8 * (1 - frac)); },

        charge(c) {
            const el = $('charge');
            if (!c) { el.classList.add('hidden'); return; }
            el.classList.remove('hidden');
            $('charge-name').textContent = c.name;
            $('charge-pct').textContent = Math.round(c.batt) + ' %';
            $('charge-cost').textContent = U.kr(c.cost) + ' · ' + c.price.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr/kWh';
            $('charge-fill').style.width = c.batt + '%';
        },

        // ---------- Garage ----------
        shop(st, ups) {
            $('shop-money').textContent = 'Kassa: ' + U.kr(st.money);
            const list = $('shop-list');
            list.textContent = '';
            for (const u of ups) {
                const lvl = st.upgrades[u.id] || 0, max = lvl >= u.max, cost = this.g.upgradeCost(u);
                const card = document.createElement('div'); card.className = 'up';
                const h = document.createElement('h3'); h.textContent = u.name;
                const p = document.createElement('p'); p.textContent = u.desc;
                const pips = document.createElement('div'); pips.className = 'pips';
                for (let i = 0; i < u.max; i++) { const pi = document.createElement('i'); if (i < lvl) pi.className = 'on'; pips.appendChild(pi); }
                const foot = document.createElement('div'); foot.className = 'up-foot';
                const c = document.createElement('span'); c.className = 'up-cost'; c.textContent = max ? 'Maxad' : U.kr(cost);
                const b = document.createElement('button'); b.textContent = max ? 'Klar' : 'Köp';
                b.disabled = max || st.money < cost;
                b.addEventListener('click', () => this.g.buy(u));
                foot.append(c, b);
                card.append(h, p, pips, foot);
                list.appendChild(card);
            }
        },

        syncMenu() {
            const g = this.g, A = MT.Audio;
            $('v-master').value = A.vol.master; $('v-music').value = A.vol.music; $('v-sfx').value = A.vol.sfx;
            $('m-voices').checked = A.voices; $('m-touch').checked = !!g.settings.touch; $('m-mute').checked = A.muted;
            document.querySelectorAll('#m-weather button').forEach((b) => b.classList.toggle('on', b.dataset.w === g.S.weatherMode));
            const s = g.S;
            $('m-stats').textContent = `${s.rides} körningar · ${U.kr(s.earned)} intjänat · ${s.duelsWon} dueller vunna · ${s.arlanda} flygresor`;
        }
    });
})();
