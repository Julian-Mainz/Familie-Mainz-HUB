// Astro räumt auf – Klänge, im Spiel erzeugt (keine Audiodateien): Einfangen, Saugen, Kasse, Jetpack, Scanner, ruhige Weltraum-Musik.
export class Sound {
    constructor() { this.ctx = null; this.sfx = 0.7; this.music = 0.35; this.combo = 0; this.comboT = 0; }
    init() {
        if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.master.connect(c.destination);
        this.fx = c.createGain(); this.fx.gain.value = this.sfx; this.fx.connect(this.master);
        this.mus = c.createGain(); this.mus.gain.value = this.music * 0.5; this.mus.connect(this.master);
        // Hall
        const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
        this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.35; this.verb.connect(vg); vg.connect(this.master);
        // Rauschen
        const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noiseBuf = nb;
        // Dauergeräusche: Sauger, Jetpack
        this.vac = this.loopNoise('bandpass', 900, 0); this.jet = this.loopNoise('lowpass', 420, 0); this.beam = this.loopTone(110, 0); this.laser = this.loopNoise('highpass', 3200, 0); this.laserTone = this.loopTone(55, 0);
        this.startMusic();
    }
    setVol(sfx, music) { this.sfx = sfx; this.music = music; if (this.ctx) { this.fx.gain.value = sfx; this.mus.gain.value = music * 0.5; } }
    loopNoise(type, f, g) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = 0.8; const gn = c.createGain(); gn.gain.value = g; s.connect(fl); fl.connect(gn); gn.connect(this.fx); s.start(); return { g: gn, f: fl }; }
    loopTone(f, g) { const c = this.ctx, o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 600; const gn = c.createGain(); gn.gain.value = g; o.connect(fl); fl.connect(gn); gn.connect(this.fx); o.start(); return { g: gn, o, f: fl }; }
    level(node, v, t = 0.08) { if (!this.ctx) return; node.g.gain.setTargetAtTime(v, this.ctx.currentTime, t); }
    tone(freq, dur, type = 'sine', vol = 0.25, slide = 0, wet = 0.3) {
        if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.fx); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); } o.start(t); o.stop(t + dur + 0.05);
    }
    // Teil gefangen: Ton steigt bei schnellen Fängen hintereinander
    pop(gold) {
        const now = performance.now(); if (now - this.comboT > 600) this.combo = 0; this.comboT = now; this.combo = Math.min(this.combo + 1, 24);
        if (this._lastPop && now - this._lastPop < 28) return; this._lastPop = now;
        const f = 520 * Math.pow(2, (this.combo % 12) / 12) * (this.combo >= 12 ? 2 : 1);
        if (gold) { this.tone(1320, 0.35, 'triangle', 0.22, 1.02, 0.5); this.tone(1760, 0.45, 'sine', 0.16, 1, 0.5); } else this.tone(f, 0.09, 'sine', 0.16, 1.4, 0.15);
    }
    swing() { this.noise(0.18, 1800, 0.12, 'bandpass', 4); }
    noise(dur, f, vol, type = 'lowpass', sweep = 1) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (sweep !== 1) fl.frequency.exponentialRampToValueAtTime(f * sweep, t + dur); const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(this.fx); s.start(t); s.stop(t + dur + 0.05); }
    cash() { [988, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.14, 1, 0.4), i * 55)); this.noise(0.25, 5000, 0.06, 'highpass'); }
    buy() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'square', 0.07, 1, 0.3), i * 70)); }
    deny() { this.tone(180, 0.22, 'square', 0.08, 0.7, 0.1); }
    full() { this.tone(330, 0.18, 'triangle', 0.15, 0.8, 0.2); setTimeout(() => this.tone(262, 0.3, 'triangle', 0.15, 0.8, 0.2), 140); }
    radio() { this.noise(0.12, 2400, 0.05, 'bandpass'); this.tone(1500, 0.06, 'square', 0.04, 1, 0); }
    star() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.6, 'sine', 0.13, 1, 0.7), i * 90)); }
    ping(near) { this.tone(near ? 1600 : 1100, 0.12, 'sine', 0.12, 1, 0.5); }
    nade() { this.noise(0.4, 900, 0.2, 'lowpass', 0.3); this.tone(140, 0.3, 'sine', 0.2, 0.5, 0.2); }
    // Luftschleuse: Zischen und Pumpen
    hiss(dur = 2.5) { this.noise(dur, 1400, 0.14, 'bandpass', 0.35); this.tone(70, dur * 0.8, 'sine', 0.12, 0.7, 0.2); setTimeout(() => this.tone(140, 0.25, 'square', 0.06, 0.6, 0.3), dur * 1000); }
    // Explosion (im All gedämpft, man „fühlt“ sie über den Anzug)
    boom(big) { this.noise(big ? 2.2 : 1.1, big ? 260 : 420, big ? 0.55 : 0.35, 'lowpass', 0.25); this.tone(big ? 48 : 70, big ? 1.6 : 0.8, 'sine', big ? 0.45 : 0.3, 0.5, 0.5); this.noise(0.3, 3000, 0.08, 'highpass', 0.4); }
    // Roboterstimme: kurze Pieptöne als „Sprache“
    voice(pitch = 1, n = 6) { for (let i = 0; i < n; i++) setTimeout(() => this.tone((380 + Math.random() * 380) * pitch, 0.06 + Math.random() * 0.05, 'square', 0.035, 0.9 + Math.random() * 0.3, 0.15), i * 75 + Math.random() * 30); }
    door() { this.noise(0.6, 600, 0.12, 'lowpass', 2); this.tone(90, 0.5, 'triangle', 0.08, 1.3, 0.2); }
    warp() { this.tone(200, 1.2, 'sawtooth', 0.08, 6, 0.6); this.noise(1.2, 300, 0.12, 'bandpass', 12); }
    // Musik: langsame Akkorde mit weichem Klang, ganz leise
    // ---- T3-8: Raumklang und Übergänge ----
    // art: 'innen' (Lüftung und Stationsbrummen), 'anzug' (draußen im Raumanzug: leises Anzugsummen), 'aus' (Schiff, Menü) – weich überblendet
    raum(art, t = 0.7) {
        if (!this.ctx) return;
        if (!this.hum) { this.hum = this.loopTone(55, 0); this.hum.f.frequency.value = 170; this.luft = this.loopNoise('lowpass', 480, 0); this.anzug = this.loopNoise('bandpass', 240, 0); this.anzug.f.Q.value = 2.5; }
        if (art === this.raumArt) return; this.raumArt = art;
        this.level(this.hum, art === 'innen' ? 0.03 : 0, t); this.level(this.luft, art === 'innen' ? 0.05 : 0, t); this.level(this.anzug, art === 'anzug' ? 0.025 : 0, t);
    }
    // Rauschen mit gleitendem Filter (von f0 nach f1)
    gleit(dur, f0, f1, vol, type = 'lowpass') { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(fl); fl.connect(g); g.connect(this.fx); s.start(t); s.stop(t + dur + 0.05); }
    // durch die Pad-Schleuse: hinaus = Luft weicht, Anzug dichtet ab (Klick); hinein = Luft strömt zurück, Klang kommt wieder
    druck(raus) { if (raus) { this.gleit(1.1, 2200, 160, 0.16); setTimeout(() => this.tone(1250, 0.05, 'square', 0.05, 1, 0), 380); this.tone(140, 0.5, 'sine', 0.08, 0.6, 0.1); }
        else { this.gleit(0.9, 220, 2600, 0.13); this.tone(95, 0.35, 'triangle', 0.08, 1.2, 0.2); } }
    // Anzugdüsen zünden (vom Pad-Rand ins All)
    duesen() { this.gleit(0.45, 1600, 500, 0.12, 'bandpass'); this.tone(180, 0.25, 'sine', 0.06, 0.8, 0.1); }
    // auf einem Pad aufsetzen: Magnetstiefel greifen
    aufsetzen() { this.tone(70, 0.3, 'sine', 0.2, 0.6, 0.15); this.noise(0.12, 300, 0.18); setTimeout(() => this.tone(480, 0.12, 'triangle', 0.08, 0.75, 0.3), 60); }
    // Pad-Lift fährt: Motor läuft hoch, hält, läuft aus (sek Fahrzeit)
    lift(sek = 4) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(74, t + 0.8); o.frequency.setValueAtTime(74, t + sek - 0.6); o.frequency.linearRampToValueAtTime(40, t + sek);
        fl.type = 'lowpass'; fl.frequency.value = 260; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.5); g.gain.setValueAtTime(0.07, t + sek - 0.5); g.gain.linearRampToValueAtTime(0, t + sek); o.connect(fl); fl.connect(g); g.connect(this.fx); o.start(t); o.stop(t + sek + 0.05);
        this.noise(0.5, 180, 0.12); setTimeout(() => { this.noise(0.35, 260, 0.14); this.tone(60, 0.3, 'sine', 0.12, 0.7, 0.2); }, sek * 1000 - 150); }
    startMusic() {
        const c = this.ctx, chords = [[220, 277.2, 329.6, 415.3], [196, 246.9, 293.7, 370], [174.6, 220, 261.6, 329.6], [196, 246.9, 311.1, 392]]; let k = 0;
        const play = () => {
            if (!this.ctx) return; const t = c.currentTime, ch = chords[k++ % chords.length];
            ch.forEach((f, i) => { const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f / 2; o2.frequency.value = f * 1.003; fl.type = 'lowpass'; fl.frequency.value = 900;
                g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 / (1 + i * 0.3), t + 2.5); g.gain.linearRampToValueAtTime(0, t + 9.5);
                o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(this.mus); const w = c.createGain(); w.gain.value = 0.6; g.connect(w); w.connect(this.verb); [o, o2].forEach(x => { x.start(t); x.stop(t + 10); }); });
            if (Math.random() < 0.7) { const f = ch[Math.floor(Math.random() * 4)] * 2; setTimeout(() => { if (this.ctx) { const tt = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.03, tt + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, tt + 3); o.connect(g); g.connect(this.mus); const w = c.createGain(); w.gain.value = 0.9; g.connect(w); w.connect(this.verb); o.start(tt); o.stop(tt + 3.2); } }, 2000 + Math.random() * 4000); }
            this.musT = setTimeout(play, 8000);
        };
        play();
    }
}
