// ============================================================================
// RADIO.JS – Bilradio med procedurell musik (inga ljudfiler!)
// Tre kanaler som komponeras i realtid: synthwave, lo-fi och schlager
// ============================================================================
(function () {
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

    const STATIONS = [
        { name: 'P-Krut Synthwave', freq: '101,6', bpm: 100, swing: 0, prog: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]], style: 'synth' },
        { name: 'Nattkanalen Lo-fi', freq: '93,8', bpm: 78, swing: 0.58, prog: [[50, [0, 3, 7, 10, 14]], [43, [0, 4, 10, 14, 21]], [48, [0, 4, 7, 11, 14]], [45, [0, 3, 7, 10]]], style: 'lofi' },
        { name: 'Schlagerradion Söder', freq: '107,1', bpm: 126, swing: 0, prog: [[48, [0, 4, 7]], [43, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]]], style: 'schlager' }
    ];

    const R = (MT.Radio = {
        stations: STATIONS,
        index: -1,
        timer: null,

        name() { return this.index < 0 ? 'Radio av' : STATIONS[this.index].freq + ' ' + STATIONS[this.index].name; },

        setup() {
            const A = MT.Audio;
            if (!A.ctx || this.out) return;
            const c = A.ctx;
            this.out = c.createGain(); this.out.gain.value = 0.0; this.out.connect(A.musicBus);
            this.delay = c.createDelay(1); this.delayFb = c.createGain(); this.delayOut = c.createGain();
            this.delayFb.gain.value = 0.35; this.delayOut.gain.value = 0.3;
            this.delay.connect(this.delayFb); this.delayFb.connect(this.delay); this.delay.connect(this.delayOut); this.delayOut.connect(this.out);
            this.rev = c.createGain(); this.rev.gain.value = 0.35; this.rev.connect(A.reverb);
            // lite "bilradio"-färg
            this.tone = c.createBiquadFilter(); this.tone.type = 'peaking'; this.tone.frequency.value = 2500; this.tone.gain.value = 2;
        },

        play(i) {
            const A = MT.Audio;
            if (!A.ctx) return;
            this.setup();
            this.stop(true);
            this.index = i;
            if (i < 0) return;
            const S = STATIONS[i];
            this.delay.delayTime.value = (60 / S.bpm) * 0.75;
            this.step = 0; this.bar = 0;
            this.next = A.ctx.currentTime + 0.1;
            this.out.gain.setTargetAtTime(0.9, A.ctx.currentTime, 0.4);
            this.phrase = null;
            this.timer = setInterval(() => this.tick(), 25);
        },

        stop(quick) {
            if (this.timer) clearInterval(this.timer);
            this.timer = null;
            if (this.out && MT.Audio.ctx) this.out.gain.setTargetAtTime(0, MT.Audio.ctx.currentTime, quick ? 0.05 : 0.3);
        },

        cycle() {
            const n = this.index + 1;
            this.play(n >= STATIONS.length ? -1 : n);
            return this.name();
        },

        tick() {
            const A = MT.Audio, c = A.ctx;
            if (!c || this.index < 0) return;
            const S = STATIONS[this.index];
            const sixteenth = 60 / S.bpm / 4;
            while (this.next < c.currentTime + 0.15) {
                let t = this.next;
                if (S.swing && this.step % 2 === 1) t += sixteenth * (S.swing - 0.5) * 2;
                this.playStep(S, this.step, this.bar, t, sixteenth);
                this.next += sixteenth;
                this.step++;
                if (this.step >= 16) { this.step = 0; this.bar++; }
            }
        },

        // ---------- instrument ----------
        env(g, t, a, peak, d) {
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(peak, t + a);
            g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
        },
        o(type, f, t, dur, peak, dest, a = 0.005, detune = 0) {
            const c = MT.Audio.ctx, o = c.createOscillator(), g = c.createGain();
            o.type = type; o.frequency.value = f; o.detune.value = detune;
            this.env(g, t, a, peak, dur);
            o.connect(g); g.connect(dest || this.out);
            o.start(t); o.stop(t + a + dur + 0.05);
            return { o, g };
        },
        nz(t, dur, peak, type, f, q, dest) {
            const A = MT.Audio, c = A.ctx, s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
            s.buffer = A.white; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
            this.env(g, t, 0.002, peak, dur);
            s.connect(fl); fl.connect(g); g.connect(dest || this.out);
            s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
        },
        kick(t, k = 1) {
            const c = MT.Audio.ctx, o = c.createOscillator(), g = c.createGain();
            o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
            this.env(g, t, 0.003, 0.75 * k, 0.32);
            o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.4);
        },
        snare(t, k = 1) { this.nz(t, 0.18, 0.28 * k, 'bandpass', 1900, 0.8); this.nz(t, 0.3, 0.1 * k, 'highpass', 3000, 0.5, this.rev); this.o('triangle', 190, t, 0.08, 0.15 * k); },
        clap(t, k = 1) { for (let i = 0; i < 3; i++) this.nz(t + i * 0.011, 0.09, 0.2 * k, 'bandpass', 1300, 1.2); this.nz(t + 0.03, 0.2, 0.08 * k, 'bandpass', 1300, 1, this.rev); },
        hat(t, open, k = 1) { this.nz(t, open ? 0.22 : 0.045, (open ? 0.08 : 0.07) * k, 'highpass', 8200, 0.6); },
        bass(t, m, dur, k = 1, sine) {
            const c = MT.Audio.ctx, f = c.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.setValueAtTime(sine ? 900 : 1100, t); f.frequency.exponentialRampToValueAtTime(sine ? 400 : 260, t + dur); f.Q.value = 6;
            f.connect(this.out);
            this.o(sine ? 'sine' : 'sawtooth', mtof(m), t, dur, 0.22 * k, f, 0.005);
            if (!sine) this.o('square', mtof(m - 12), t, dur, 0.08 * k, f, 0.005);
        },
        pad(t, notes, dur, k = 1) {
            const c = MT.Audio.ctx, f = c.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.5;
            f.connect(this.out); f.connect(this.rev);
            for (const m of notes) for (const d of [-9, 9]) {
                const { g } = this.o('sawtooth', mtof(m), t, dur, 0.025 * k, f, 0.35, d);
                g.gain.cancelScheduledValues(t);
                g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.025 * k, t + 0.4);
                g.gain.setValueAtTime(0.025 * k, t + dur - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
            }
        },
        arp(t, m, k = 1) {
            const c = MT.Audio.ctx, f = c.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.value = 2600; f.connect(this.out); f.connect(this.delay);
            this.o('square', mtof(m), t, 0.11, 0.045 * k, f, 0.003);
        },
        ep(t, notes, dur, k = 1) {
            for (const m of notes) {
                const a = this.o('sine', mtof(m), t, dur, 0.05 * k, null, 0.006);
                this.o('triangle', mtof(m + 12), t, dur * 0.35, 0.012 * k, null, 0.004);
                a.g.connect(this.rev);
            }
        },
        lead(t, m, dur, k = 1) {
            const c = MT.Audio.ctx, f = c.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.value = 3200; f.connect(this.out); f.connect(this.delay);
            const { o } = this.o('square', mtof(m), t, dur, 0.05 * k, f, 0.01);
            const l = c.createOscillator(), lg = c.createGain();
            l.frequency.value = 5.5; lg.gain.value = 6; l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 0.1);
            this.o('sawtooth', mtof(m), t, dur, 0.018 * k, f, 0.01, 7);
        },
        crackle(t) { if (Math.random() < 0.5) this.nz(t + Math.random() * 0.05, 0.004, 0.05 + Math.random() * 0.06, 'highpass', 2500, 0.5); },

        makePhrase(scale, len) {
            const ph = [];
            let idx = Math.floor(scale.length / 2);
            for (let i = 0; i < len; i++) {
                idx = Math.max(0, Math.min(scale.length - 1, idx + Math.floor(Math.random() * 5) - 2));
                ph.push(Math.random() < 0.2 ? null : scale[idx]);
            }
            return ph;
        },

        playStep(S, st, bar, t, six) {
            const ci = bar % 4;
            const [root, iv] = S.prog[ci];
            const section = Math.floor(bar / 8) % 4;
            if (S.style === 'synth') {
                const full = section !== 0;
                if (st % 8 === 0 || (full && st % 4 === 0 && section === 2)) this.kick(t);
                if (st === 4 || st === 12) this.snare(t, full ? 1 : 0.6);
                if (st % 2 === 0) this.hat(t, st === 14, 0.8);
                if (st % 2 === 0) this.bass(t, root + (st % 4 === 2 ? 12 : 0), six * 1.8, 1);
                if (full) { const arpN = [0, 1, 2, 1, 2, 3, 2, 1]; const m = root + 24 + (iv.concat([12]))[arpN[st % 8] % (iv.length + 1)]; this.arp(t, m, 0.9); }
                if (st === 0) this.pad(t, iv.map((x) => root + 12 + x), six * 16, 1);
                if (section === 3 && st % 2 === 0) {
                    if (!this.phrase || (bar % 4 === 0 && st === 0)) this.phrase = this.makePhrase([57, 60, 62, 64, 67, 69, 72, 74], 32);
                    const n = this.phrase[(bar % 4) * 8 + st / 2];
                    if (n && st % 4 === 0) this.lead(t, n, six * 3);
                }
            } else if (S.style === 'lofi') {
                if (st === 0 || st === 10 || (st === 7 && bar % 2)) this.kick(t, 0.55);
                if (st === 4 || st === 12) this.snare(t, 0.4);
                if (st % 2 === 0) this.hat(t, false, 0.5);
                if (st === 0) this.ep(t, iv.map((x) => root + 12 + x), six * 9, 1);
                if (st === 10 && bar % 2 === 0) this.ep(t, iv.slice(1, 4).map((x) => root + 12 + x), six * 5, 0.7);
                if (st === 0 || st === 6 || st === 11) this.bass(t, root - 12 + (st === 11 ? 7 : 0), six * 3, 1.2, true);
                this.crackle(t);
                if (section >= 2 && st % 4 === 2 && Math.random() < 0.45) this.o('sine', mtof(root + 24 + iv[Math.floor(Math.random() * iv.length)]), t, six * 3, 0.03, this.rev);
            } else {
                const key = Math.floor(bar / 16) % 2;
                const r = root + key;
                if (st % 4 === 0) this.kick(t, 0.95);
                if (st === 4 || st === 12) this.clap(t);
                if (st % 4 === 2) this.hat(t, true, 0.9);
                if (st % 2 === 0) this.bass(t, r + (st % 4 === 2 ? 12 : 0), six * 1.6, 0.9);
                if (st % 4 === 2) this.ep(t, iv.map((x) => r + 12 + x), six * 1.5, 1.4);
                if (st === 0) this.pad(t, iv.map((x) => r + 24 + x), six * 16, 0.7);
                if (section !== 0) {
                    if (!this.phrase || (bar % 8 === 0 && st === 0)) this.phraseA = this.makePhrase([60, 62, 64, 67, 69, 72, 74, 76], 16), this.phraseB = this.makePhrase([62, 64, 67, 69, 72, 74, 76, 79], 16), (this.phrase = 1);
                    const ph = (bar % 4 === 2) ? this.phraseB : this.phraseA;
                    if (st % 2 === 0) { const n = ph[((bar % 2) * 8) + st / 2]; if (n) this.lead(t, n + key, six * 1.8, 1.1); }
                }
            }
        }
    });
})();
