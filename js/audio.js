// ============================================================================
// AUDIO.JS – Allt ljud syntetiseras i realtid med Web Audio API
// Elmotor, däckbrus, vind, stad, måsar, kyrkklockor, färjetuta, effekter
// och passagerare som pratar (talsyntes på svenska om webbläsaren har det).
// ============================================================================
(function () {
    const A = (MT.Audio = {
        ctx: null, ready: false, muted: false, voices: true,
        vol: { master: 0.9, sfx: 0.9, music: 0.55, engine: 0.8 },

        init() {
            if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const c = (this.ctx = new AC());
            this.master = c.createGain();
            const comp = c.createDynamicsCompressor();
            comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
            this.master.connect(comp); comp.connect(c.destination);
            this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
            this.engBus = c.createGain(); this.engBus.connect(this.master);
            this.ambBus = c.createGain(); this.ambBus.connect(this.master);
            this.musicBus = c.createGain(); this.musicBus.connect(this.master);
            this.duck = 1;
            // efterklang (stad / kaj)
            this.reverb = c.createConvolver();
            this.reverb.buffer = this.impulse(2.4, 2.2);
            this.revGain = c.createGain(); this.revGain.gain.value = 0.25;
            this.reverb.connect(this.revGain); this.revGain.connect(this.master);
            this.white = this.noiseBuf('white');
            this.brown = this.noiseBuf('brown');
            this.pink = this.noiseBuf('pink');
            this.buildEngine();
            this.buildAmbience();
            this.applyVolumes();
            this.ready = true;
        },

        impulse(sec, decay) {
            const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const d = b.getChannelData(ch);
                for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
            }
            return b;
        },

        noiseBuf(kind) {
            const c = this.ctx, n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
            let last = 0, b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < n; i++) {
                const w = Math.random() * 2 - 1;
                if (kind === 'white') d[i] = w;
                else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
                else { b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.02) * 2.2; }
            }
            return b;
        },

        loop(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 2); return s; },
        gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; },
        filt(type, f, q, to) { const x = this.ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; if (to) x.connect(to); return x; },
        osc(type, f, to) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; if (to) o.connect(to); o.start(); return o; },

        buildEngine() {
            const E = (this.eng = {});
            E.out = this.gain(0, this.engBus);
            E.humG = this.gain(0.0, E.out);
            E.humF = this.filt('lowpass', 500, 3, E.humG);
            E.hum = this.osc('sawtooth', 50, E.humF);
            E.hum2 = this.osc('triangle', 25, E.humG);
            E.whineG = this.gain(0, E.out);
            E.whine = this.osc('sine', 300, E.whineG);
            E.whine2G = this.gain(0, E.out);
            E.whine2 = this.osc('sine', 900, E.whine2G);
            E.roadG = this.gain(0, E.out);
            E.roadF = this.filt('lowpass', 300, 0.7, E.roadG);
            this.loop(this.brown).connect(E.roadF);
            E.hissG = this.gain(0, E.out);
            E.hissF = this.filt('bandpass', 2500, 0.6, E.hissG);
            this.loop(this.pink).connect(E.hissF);
            E.windG = this.gain(0, E.out);
            E.windF = this.filt('bandpass', 700, 0.4, E.windG);
            this.loop(this.white).connect(E.windF);
            E.avasG = this.gain(0, E.out);
            E.avas = this.osc('triangle', 210, E.avasG);
            const lfo = this.osc('sine', 5.5);
            const lfoG = this.gain(18); lfo.connect(lfoG); lfoG.connect(E.avas.frequency);
            E.chargeG = this.gain(0, E.out);
            this.osc('sine', 100, E.chargeG);
            this.osc('sine', 300.5, this.gain(0.4, E.chargeG));
            this.osc('sawtooth', 4000, this.filt('bandpass', 4000, 8, this.gain(0.15, E.chargeG)));
        },

        buildAmbience() {
            const M = (this.amb = {});
            M.cityG = this.gain(0, this.ambBus);
            this.loop(this.brown).connect(this.filt('lowpass', 260, 0.5, M.cityG));
            M.waterG = this.gain(0, this.ambBus);
            const wf = this.filt('bandpass', 480, 0.6, M.waterG);
            this.loop(this.pink).connect(wf);
            const lfo = this.osc('sine', 0.22);
            const lg = this.gain(0.012); lfo.connect(lg); lg.connect(M.waterG.gain);
            M.rainG = this.gain(0, this.ambBus);
            this.loop(this.white).connect(this.filt('highpass', 1400, 0.5, M.rainG));
            M.snowG = this.gain(0, this.ambBus);
            this.loop(this.pink).connect(this.filt('lowpass', 900, 0.5, M.snowG));
            M.gullT = 4; M.honkT = 8;
        },

        applyVolumes() {
            if (!this.ctx) return;
            const t = this.ctx.currentTime;
            this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.master, t, 0.05);
            this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
            this.engBus.gain.setTargetAtTime(this.vol.engine, t, 0.05);
            this.ambBus.gain.setTargetAtTime(this.vol.sfx * 0.9, t, 0.05);
            this.musicBus.gain.setTargetAtTime(this.vol.music * this.duck, t, 0.2);
        },

        toggleMute() { this.muted = !this.muted; this.applyVolumes(); return this.muted; },

        // Körs varje bildruta
        update(dt, s) {
            if (!this.ready) return;
            const t = this.ctx.currentTime, E = this.eng, M = this.amb;
            const v = Math.abs(s.speed), vn = Math.min(1, v / 30);
            const load = s.throttle ? 1 : s.braking ? 0.6 : 0.25;
            const tc = 0.06;
            E.out.gain.setTargetAtTime(s.inCar ? 1 : 0, t, 0.3);
            E.hum.frequency.setTargetAtTime(38 + v * 9, t, tc);
            E.hum2.frequency.setTargetAtTime(19 + v * 4.5, t, tc);
            E.humF.frequency.setTargetAtTime(300 + v * 40 + load * 300, t, tc);
            E.humG.gain.setTargetAtTime((0.025 + vn * 0.05) * (0.5 + load * 0.6), t, tc);
            E.whine.frequency.setTargetAtTime(220 + v * 62 + (s.boost ? 400 : 0), t, tc);
            E.whineG.gain.setTargetAtTime((0.006 + vn * 0.016) * (0.35 + load) * (s.boost ? 2.2 : 1), t, tc);
            E.whine2.frequency.setTargetAtTime(1200 + v * 140, t, tc);
            E.whine2G.gain.setTargetAtTime(vn * 0.004 * load, t, tc);
            E.roadF.frequency.setTargetAtTime(180 + v * 28, t, tc);
            E.roadG.gain.setTargetAtTime(vn * 0.42 * (s.snow ? 1.15 : 1), t, tc);
            E.hissG.gain.setTargetAtTime(vn * vn * 0.05 + (s.snow ? vn * 0.04 : 0) + (s.skid ? 0.09 : 0), t, 0.05);
            E.windF.frequency.setTargetAtTime(500 + v * 25, t, tc);
            E.windG.gain.setTargetAtTime(vn * vn * 0.12, t, tc);
            E.avasG.gain.setTargetAtTime(v > 0.3 && v < 7 ? 0.018 : 0, t, 0.2);
            E.avas.frequency.setTargetAtTime(190 + v * 25, t, tc);
            E.chargeG.gain.setTargetAtTime(s.charging ? 0.03 : 0, t, 0.3);
            // omgivning
            const nearW = s.waterDist < 120 ? 1 - s.waterDist / 120 : 0;
            M.cityG.gain.setTargetAtTime(0.09 * (1 - nearW * 0.4) * (s.night ? 0.6 : 1), t, 0.5);
            M.waterG.gain.setTargetAtTime(0.03 * nearW + 0.002, t, 0.5);
            M.rainG.gain.setTargetAtTime(s.weather === 'rain' ? 0.06 : 0, t, 1);
            M.snowG.gain.setTargetAtTime(s.weather === 'snow' ? 0.035 : 0, t, 1);
            M.gullT -= dt;
            if (M.gullT <= 0) {
                M.gullT = 2 + Math.random() * 9;
                if (nearW > 0.25 && !s.night) this.seagull(0.5 + nearW * 0.5);
            }
            M.honkT -= dt;
            if (M.honkT <= 0) { M.honkT = 10 + Math.random() * 25; if (s.city) this.distantHonk(); }
        },

        env(g, t0, a, peak, d, end = 0.0001) {
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(peak, t0 + a);
            g.gain.exponentialRampToValueAtTime(end, t0 + a + d);
        },
        tone(type, f, t0, dur, peak, to, f2) {
            const c = this.ctx, o = c.createOscillator(), g = c.createGain();
            o.type = type; o.frequency.setValueAtTime(f, t0);
            if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
            this.env(g, t0, Math.min(0.02, dur * 0.2), peak, dur);
            o.connect(g); g.connect(to || this.sfxBus);
            o.start(t0); o.stop(t0 + dur + 0.05);
            return g;
        },
        noise(t0, dur, peak, type, f, q, to, f2) {
            const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
            s.buffer = this.white; fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
            if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
            this.env(g, t0, Math.min(0.01, dur * 0.1), peak, dur);
            s.connect(fl); fl.connect(g); g.connect(to || this.sfxBus);
            s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
            return g;
        },
        ok() { return this.ready && !this.muted; },

        // ---------------- Effekter ----------------
        wings(open) {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
            o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
            o.frequency.setValueAtTime(open ? 90 : 140, t);
            o.frequency.linearRampToValueAtTime(open ? 150 : 85, t + 1.1);
            f.frequency.setValueAtTime(open ? 600 : 900, t);
            f.frequency.linearRampToValueAtTime(open ? 1100 : 500, t + 1.1);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.1);
            g.gain.setValueAtTime(0.09, t + 1.0); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
            o.connect(f); f.connect(g); g.connect(this.sfxBus);
            o.start(t); o.stop(t + 1.3);
            this.tone('sine', open ? 520 : 440, t, 0.25, 0.03, null, open ? 760 : 300);
            this.noise(t, 1.1, 0.02, 'bandpass', 3000, 1.5);
            this.thunk(t + 1.15, open ? 0.6 : 1);
        },
        thunk(t, k = 1) {
            if (!this.ok()) return;
            t = t || this.ctx.currentTime;
            this.tone('sine', 120, t, 0.18, 0.18 * k, null, 55);
            this.noise(t, 0.08, 0.08 * k, 'lowpass', 900, 0.7);
        },
        cash() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            this.noise(t, 0.05, 0.12, 'highpass', 3000, 0.7);
            [2093, 2637, 3136, 4186].forEach((f, i) => { this.tone('sine', f, t + 0.06 + i * 0.03, 0.9, 0.06); this.tone('sine', f * 2.76, t + 0.06 + i * 0.03, 0.4, 0.012); });
            for (let i = 0; i < 8; i++) this.tone('triangle', 3000 + Math.random() * 3000, t + 0.15 + Math.random() * 0.5, 0.08, 0.025);
        },
        chime() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            this.tone('sine', 880, t, 0.5, 0.09); this.tone('sine', 1318.5, t + 0.14, 0.7, 0.09);
            this.tone('sine', 1760, t + 0.14, 0.7, 0.025);
        },
        accept() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            [659, 830, 988, 1318].forEach((f, i) => this.tone('triangle', f, t + i * 0.07, 0.35, 0.07));
        },
        decline() { if (!this.ok()) return; const t = this.ctx.currentTime; this.tone('sine', 520, t, 0.15, 0.06, null, 300); },
        click() { if (!this.ok()) return; this.tone('square', 1800, this.ctx.currentTime, 0.03, 0.02); },
        bump(k) {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            k = Math.min(1, k);
            this.tone('sine', 90, t, 0.35, 0.35 * k, null, 40);
            this.noise(t, 0.25, 0.25 * k, 'lowpass', 1200, 0.8, null, 300);
            this.noise(t, 0.4, 0.07 * k, 'bandpass', 2400, 6);
            if (k > 0.5) for (let i = 0; i < 5; i++) this.noise(t + 0.05 + Math.random() * 0.25, 0.04, 0.04 * k, 'bandpass', 3500 + Math.random() * 3000, 4);
        },
        hornOn() {
            if (!this.ok() || this.hornNode) return;
            const c = this.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.value = 2200;
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
            const o1 = c.createOscillator(), o2 = c.createOscillator();
            o1.type = 'square'; o2.type = 'square'; o1.frequency.value = 415; o2.frequency.value = 523;
            o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfxBus); g.connect(this.reverb);
            o1.start(); o2.start();
            this.hornNode = { g, o1, o2 };
        },
        hornOff() {
            if (!this.hornNode) return;
            const t = this.ctx.currentTime, h = this.hornNode;
            h.g.gain.setTargetAtTime(0.0001, t, 0.03);
            h.o1.stop(t + 0.2); h.o2.stop(t + 0.2);
            this.hornNode = null;
        },
        distantHonk() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime, f = 330 + Math.random() * 200;
            const g = this.gain(0.0, this.reverb);
            const o = this.osc('square', f, this.filt('lowpass', 1200, 0.7, g));
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.02); g.gain.setValueAtTime(0.03, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
            o.stop(t + 0.5);
        },
        trafficHonk(dist) {
            if (!this.ok()) return;
            const t = this.ctx.currentTime, k = Math.max(0.15, 1 - dist / 40);
            const g = this.gain(0, this.sfxBus); g.connect(this.reverb);
            const f = this.filt('lowpass', 1800, 0.7, g);
            const o1 = this.osc('square', 370, f), o2 = this.osc('square', 466, f);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * k, t + 0.02);
            g.gain.setValueAtTime(0.1 * k, t + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
            g.gain.exponentialRampToValueAtTime(0.1 * k, t + 0.3); g.gain.setValueAtTime(0.1 * k, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
            o1.stop(t + 0.7); o2.stop(t + 0.7);
        },
        boost() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            this.noise(t, 0.7, 0.08, 'bandpass', 400, 1.2, null, 3000);
            this.tone('sawtooth', 160, t, 0.5, 0.03, null, 900);
        },
        chargeStart() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            this.thunk(t, 0.7);
            [523, 659, 784].forEach((f, i) => this.tone('sine', f, t + 0.15 + i * 0.09, 0.3, 0.05));
        },
        lowBattery() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            this.tone('sine', 988, t, 0.25, 0.08); this.tone('sine', 740, t + 0.28, 0.4, 0.08);
        },
        countdown(n) {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            if (n > 0) this.tone('square', 660, t, 0.18, 0.07); else { this.tone('square', 1320, t, 0.5, 0.08); this.tone('square', 1980, t, 0.5, 0.03); }
        },
        win() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone('square', f, t + i * 0.1, 0.25, 0.05));
            this.cash();
        },
        lose() {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            [392, 370, 349, 262].forEach((f, i) => this.tone('triangle', f, t + i * 0.22, 0.35, 0.07));
        },
        stars(n) {
            if (!this.ok()) return;
            const t = this.ctx.currentTime;
            for (let i = 0; i < n; i++) this.tone('sine', 880 * Math.pow(1.122, i * 2), t + i * 0.09, 0.4, 0.05);
        },
        seagull(k) {
            if (!this.ok()) return;
            const c = this.ctx;
            let t = c.currentTime;
            const pan = c.createStereoPanner ? c.createStereoPanner() : null;
            const out = this.gain(1, pan || this.ambBus);
            if (pan) { pan.pan.value = Math.random() * 2 - 1; pan.connect(this.ambBus); }
            out.connect(this.reverb);
            const n = 2 + Math.floor(Math.random() * 4), base = 1100 + Math.random() * 500;
            for (let i = 0; i < n; i++) {
                const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
                o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = base * 1.6; f.Q.value = 2;
                const d = 0.18 + Math.random() * 0.12;
                o.frequency.setValueAtTime(base * 0.8, t);
                o.frequency.linearRampToValueAtTime(base * 1.35, t + d * 0.3);
                o.frequency.linearRampToValueAtTime(base * 0.95, t + d);
                g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035 * k, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
                o.connect(f); f.connect(g); g.connect(out);
                o.start(t); o.stop(t + d + 0.05);
                t += d + 0.05 + Math.random() * 0.12;
            }
        },
        ferryHorn(dist, blasts = 2) {
            if (!this.ready) return;
            const c = this.ctx, k = Math.max(0.05, Math.min(1, 900 / (dist + 300)));
            let t = c.currentTime + 0.1;
            for (let b = 0; b < blasts; b++) {
                const len = b === 0 ? 2.6 : 1.4;
                const g = c.createGain(), f = c.createBiquadFilter();
                f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 1.5;
                g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * k, t + 0.25);
                g.gain.setValueAtTime(0.3 * k, t + len - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
                for (const fr of [73.4, 110, 146.8, 220.5]) {
                    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr * (1 + (Math.random() - 0.5) * 0.004);
                    o.connect(f); o.start(t); o.stop(t + len + 0.1);
                }
                f.connect(g); g.connect(this.sfxBus); g.connect(this.reverb);
                t += len + 0.7;
            }
        },
        bell(k, strokes = 3) {
            if (!this.ok()) return;
            const c = this.ctx;
            for (let s = 0; s < strokes; s++) {
                const t = c.currentTime + s * 2.2;
                [[1, 0.5], [2.0, 0.25], [2.76, 0.2], [5.4, 0.08], [8.93, 0.04]].forEach(([r, a]) => {
                    const g = this.tone('sine', 220 * r, t, 4.5 / Math.sqrt(r), 0.12 * a * k, this.ambBus);
                    g.connect(this.reverb);
                });
            }
        },

        // ---------------- Tal ----------------
        say(text, opts = {}) {
            if (!this.voices || this.muted || !window.speechSynthesis) return;
            try {
                const synth = window.speechSynthesis;
                synth.cancel();
                const u = new SpeechSynthesisUtterance(text);
                const vs = synth.getVoices();
                const sv = vs.filter((v) => /^sv/i.test(v.lang));
                if (sv.length) { u.voice = sv[(opts.voice || 0) % sv.length]; u.lang = u.voice.lang; } else u.lang = 'sv-SE';
                u.pitch = opts.pitch || 1; u.rate = opts.rate || 1.02; u.volume = 1;
                this.duck = 0.35; this.applyVolumes();
                u.onend = u.onerror = () => { this.duck = 1; this.applyVolumes(); };
                synth.speak(u);
            } catch (e) { /* tal stöds inte här */ }
        }
    });
})();
