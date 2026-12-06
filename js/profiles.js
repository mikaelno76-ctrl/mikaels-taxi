// ============================================================================
// PROFILES.JS – Sparplatser: flera förare i samma webbläsare
// Varje förare har egen kassa, egna uppgraderingar, egna bilar och egna
// utmärkelser. Allt ligger i webbläsarens localStorage, inget skickas iväg.
// Den gamla sparningen (från före sparplatserna) flyttas till förare nummer 1.
// ============================================================================
(function () {
    const U = MT.util;
    const INDEX = 'mickels-taxi-slots', ACTIVE = 'mickels-taxi-active', OLD = 'mickels-taxi-v2', PRE = 'mickels-taxi-slot-';
    const MAX = 4;
    const $ = (id) => document.getElementById(id);
    const ls = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
        del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
    };

    const P = (MT.Profiles = {
        MAX,
        list() {
            let a;
            try { a = JSON.parse(ls.get(INDEX) || '[]'); } catch (e) { a = []; }
            return Array.isArray(a) ? a.filter((x) => x && x.id) : [];
        },
        writeList(a) { ls.set(INDEX, JSON.stringify(a)); },
        activeId() { return ls.get(ACTIVE); },
        active() { const id = this.activeId(); return this.list().find((x) => x.id === id) || null; },
        setActive(id) { ls.set(ACTIVE, id); },
        read(id) { try { return JSON.parse(ls.get(PRE + id) || 'null'); } catch (e) { return null; } },
        write(id, data) {
            if (!id) return;
            ls.set(PRE + id, JSON.stringify(data));
            const a = this.list(), e = a.find((x) => x.id === id);
            if (e) {
                Object.assign(e, { updated: Date.now(), money: Math.round(data.money || 0), rides: data.rides || 0, rating: data.rating || 0, earned: Math.round(data.earned || 0), car: data.car || 'x', city: data.city || '', awards: Object.keys(data.awards || {}).length });
                this.writeList(a);
            }
        },
        create(name) {
            const a = this.list();
            if (a.length >= MAX) return null;
            const id = 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
            const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Förare ' + (a.length + 1);
            a.push({ id, name: clean, created: Date.now(), updated: Date.now(), money: MT.CFG.startMoney, rides: 0, rating: MT.CFG.startRating, earned: 0, car: 'x' });
            this.writeList(a);
            return id;
        },
        remove(id) {
            const a = this.list().filter((x) => x.id !== id);
            this.writeList(a);
            ls.del(PRE + id);
            if (this.activeId() === id) { if (a.length) this.setActive(a[0].id); else ls.del(ACTIVE); }
        },
        rename(id, name) {
            const a = this.list(), e = a.find((x) => x.id === id);
            const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 18);
            if (e && clean) { e.name = clean; this.writeList(a); }
        },
        // Ser till att det finns minst en förare och att någon är vald
        ensure() {
            let a = this.list();
            if (!a.length) {
                const old = ls.get(OLD);
                const id = this.create('Förare 1');
                this.setActive(id);
                if (old) { ls.set(PRE + id, old); try { this.write(id, JSON.parse(old)); } catch (e) { /* */ } }
                a = this.list();
            }
            if (!a.find((x) => x.id === this.activeId())) this.setActive(a[0].id);
            return this.activeId();
        },

        // ---------- Gränssnitt ----------
        chip() {
            const e = this.active();
            if (!e || !$('driver')) return;
            $('driver-name').textContent = e.name;
            const car = e.car === 'roadster' ? 'Roadster' : 'Krutgumman';
            $('driver-meta').textContent = U.kr(e.money || 0) + ' · ' + (e.rides || 0) + ' körningar · ' + car;
        },

        open(game) {
            this.g = game;
            this.draw();
            $('profiles').classList.remove('hidden');
        },
        close() { $('profiles').classList.add('hidden'); },

        draw() {
            const list = $('prof-list'), g = this.g;
            list.textContent = '';
            const act = this.activeId();
            for (const e of this.list()) {
                const row = document.createElement('div');
                row.className = 'prof' + (e.id === act ? ' on' : '');
                const who = document.createElement('div'); who.className = 'prof-who';
                const n = document.createElement('b'); n.textContent = e.name;
                const t = document.createElement('small');
                const title = MT.Garage ? MT.Garage.titleFor(e.earned || 0) : '';
                t.textContent = [title, U.kr(e.money || 0), (e.rides || 0) + ' körningar', '★ ' + (e.rating || 0).toFixed(2).replace('.', ','), e.car === 'roadster' ? 'äger Roadstern' : ''].filter(Boolean).join(' · ');
                who.append(n, t);
                const btns = document.createElement('div'); btns.className = 'prof-btns';
                if (e.id === act) {
                    const s = document.createElement('span'); s.className = 'prof-tag'; s.textContent = 'Vald';
                    btns.appendChild(s);
                } else {
                    const pick = document.createElement('button'); pick.className = 'btn-ghost'; pick.textContent = 'Kör som ' + e.name;
                    pick.addEventListener('click', () => { MT.Audio.click(); g.switchProfile(e.id); });
                    btns.appendChild(pick);
                }
                const del = document.createElement('button'); del.className = 'prof-del'; del.textContent = 'Radera';
                del.setAttribute('aria-label', 'Radera ' + e.name);
                let armed = false;
                del.addEventListener('click', () => {
                    if (!armed) { armed = true; del.textContent = 'Säker? Tryck igen'; del.classList.add('armed'); setTimeout(() => { armed = false; del.textContent = 'Radera'; del.classList.remove('armed'); }, 3500); return; }
                    const wasActive = e.id === this.activeId();
                    this.remove(e.id);
                    if (wasActive) { g.noSave = true; this.ensure(); g.switchProfile(this.activeId(), true); } else this.draw();
                });
                btns.appendChild(del);
                row.append(who, btns);
                list.appendChild(row);
            }
            const full = this.list().length >= MAX;
            $('prof-new').classList.toggle('hidden', full);
            $('prof-full').classList.toggle('hidden', !full);
        },

        bind(game) {
            this.g = game;
            $('driver').addEventListener('click', () => { MT.Audio.click(); this.open(game); });
            $('prof-new').addEventListener('submit', (ev) => {
                ev.preventDefault();
                const name = $('prof-name').value;
                const id = this.create(name);
                $('prof-name').value = '';
                if (id) game.switchProfile(id);
            });
            $('profiles').addEventListener('click', (e) => { if (e.target === $('profiles')) this.close(); });
            $('prof-close').addEventListener('click', () => this.close());
            $('m-profiles').addEventListener('click', () => { MT.Audio.click(); game.closeModals(); this.open(game); });
            this.chip();
        }
    });
})();
