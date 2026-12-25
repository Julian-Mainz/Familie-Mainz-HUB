// Astro räumt auf – Bedienung in der Station (Teil 8): ein Gerät anschauen und F tippen (oder klicken) drückt den Knopf, F halten gibt einen Mauszeiger,
// mit dem alles in Reichweite anklickbar ist. Das Schiffsterminal und die Decktafel im Aufzug holen die Sicht vor den Bildschirm („Ansicht“).
// Tafeln (Bildschirme mit Knöpfen) kommen aus js/tafeln.js und js/aufzug.js, Schilder für Händler und Schiff aus den Interaktionszonen (interior.inter).
import * as THREE from '../three.module.min.js';

const HALTEN = 0.18;                                                  // Sekunden: kürzer = tippen, länger = halten
const NAH = 14;                                                       // so weit weg werden Tafeln neu gemalt
const GEHEN = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

export class Bedienung {
    constructor(G) {
        this.G = G; this.f = -1; this.frei = false; this.ansicht = null; this.k = 0; this.zoom = 1; this.ueber = null; this.x = this.y = 0; this.chips = []; this.chipUeber = null; this.ziel = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
        const alt = document.getElementById('bed'); if (alt) alt.remove();   // neues Spiel in derselben Seite
        const el = this.el = document.createElement('div'); el.id = 'bed'; el.innerHTML = '<div id="bed-chips"></div><div id="zeiger"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2 L4 19 L8.6 14.9 L11.6 21.6 L14.6 20.3 L11.7 13.8 L18 13.4 Z"/></svg><span></span></div><div id="bed-tipp"></div>'; el.hidden = true; document.body.append(el);
        this.zeiger = el.querySelector('#zeiger'); this.text = el.querySelector('#zeiger span'); this.leiste = el.querySelector('#bed-chips'); this.tipp = el.querySelector('#bed-tipp');
        if (Bedienung.los) removeEventListener('keyup', Bedienung.los); addEventListener('keyup', Bedienung.los = e => { if (e.code === 'KeyF') this.fHoch(); });
        if (Bedienung.weg) removeEventListener('blur', Bedienung.weg); addEventListener('blur', Bedienung.weg = () => this.fHoch(true));
        G.player.maus = (dx, dy) => G.orbi && G.orbi.offen ? G.orbi.maus(dx, dy) : this.maus(dx, dy);
    }
    get I() { return this.G.interior; }
    // Mauszeiger sichtbar (F gehalten oder vor einem Bildschirm)
    get aktiv() { return this.frei || !!this.ansicht; }
    // ---------- Eingaben ----------
    fRunter() { if (this.ansicht) { this.verlassen(); return; } this.f = 0; }
    fHoch(still = false) { const t = this.f; this.f = -1; if (this.frei) { this.frei = false; this.zeigen(); return; } if (t >= 0 && !still && this.G.inside && !this.G.paused) this.benutzen(); }
    // E: vor einem Bildschirm zurücktreten, sonst benutzen
    taste() { if (this.ansicht) this.verlassen(); else this.benutzen(); }
    maus(dx, dy) {
        if (!this.aktiv) return false; const w = innerWidth, h = innerHeight, r = this.ansicht ? 0 : Math.min(w, h) * 0.08, nx = this.x + dx, ny = this.y + dy; this.x = Math.max(r, Math.min(w - r, nx)); this.y = Math.max(r, Math.min(h - r, ny));
        if (!this.ansicht) { const P = this.G.player, s = 0.0022 * P.set.sens; P.yaw -= (nx - this.x) * s; P.pitch = Math.max(-1.53, Math.min(1.53, P.pitch - (ny - this.y) * s)); }   // am Bildrand dreht sich die Sicht mit
        return true;
    }
    // Linksklick
    klick() { if (this.aktiv && this.chipUeber) { const c = this.chipUeber; this.klang(); c.act(); return; } if (this.ueber) this.druecken(); }
    // F tippen oder E: angeschauter Knopf, sonst das nächste Gerät oder der nächste Händler
    benutzen() { if (this.ueber && (this.ueber.knopf || this.ueber.T.ansicht)) this.druecken(); else if (this.I.near) { this.I.near.act(); } else if (this.G.amBoden) this.G.scannen(); }
    druecken() {
        const { T, knopf } = this.ueber; if (!this.aktiv && T.ansicht && (!knopf || T.erstAnsicht)) { this.betreten(T, this.ueber.netz); return; }   // großer Bildschirm: erst davor treten
        if (!knopf) { if (T.ansicht && !this.ansicht) this.betreten(T, this.ueber.netz); return; }
        if (knopf.an === false) { this.G.sound.deny(); return; }
        T.druck = knopf.id; T.druckT = 0.16; this.klang(); knopf.act && knopf.act();
    }
    klang() { const S = this.G.sound; S.tone(1450, 0.05, 'square', 0.035, 0.8, 0.1); S.noise(0.03, 3200, 0.05, 'highpass'); }
    // ---------- Ansicht: Sicht vor den Bildschirm ----------
    // Bildschirm eines Geräts öffnen (auch über die Interaktionszone): nächste Fläche der Tafel zu Astro
    oeffnen(T) { const p = this.G.camera.position; let best = null, d = 1e9; for (const m of T.netze) { const q = new THREE.Vector3().setFromMatrixPosition(m.updateWorldMatrix(true, false) || m.matrixWorld), e = q.distanceTo(p); if (e < d) { d = e; best = m; } } if (best && d < 7) this.betreten(T, best); }
    betreten(T, netz) {
        const v = new THREE.Vector3(), q = new THREE.Quaternion(); netz.updateWorldMatrix(true, false); netz.matrixWorld.decompose(v, q, new THREE.Vector3());
        const fov = this.G.settings.fov * Math.PI / 360, weit = Math.max(T.hoehe / 2 / Math.tan(fov), T.breite / 2 / (Math.tan(fov) * innerWidth / innerHeight)) * 1.16; this.ziel.p.set(0, 0, weit).applyQuaternion(q).add(v); this.ziel.q.copy(q);
        this.f = -1; this.frei = false; this.ansicht = T; this.x = innerWidth / 2; this.y = innerHeight * 0.55; this.I.vel.set(0, 0, 0); this.gehalten = new Set(this.G.player.keys); this.G.sound.tone(760, 0.12, 'sine', 0.06, 1.3, 0.2); this.zeigen();
    }
    verlassen() { if (!this.ansicht) return; this.ansicht = null; this.G.sound.tone(760, 0.1, 'sine', 0.05, 0.7, 0.2); this.zeigen(); }
    // alles beenden (Station verlassen, Pause, Laden offen)
    aus() { this.f = -1; if (this.aktiv) { this.frei = false; this.ansicht = null; this.zeigen(); } this.ueberSetzen(null); this.chipUeber = null; this.k = 0; if (this.zoom !== 1) { this.zoom = 1; this.G.gfx.setFov(this.G.settings.fov); } document.body.classList.remove('zielt'); }
    zeigen() { const an = this.aktiv; this.el.hidden = !an; document.body.classList.toggle('bedienen', an); document.body.classList.toggle('terminal', !!this.ansicht); if (!an) { this.leiste.replaceChildren(); this.chipKey = ''; this.chipUeber = null; } }
    // ---------- Jedes Bild (aus interior.update, nachdem die Kamera steht) ----------
    update(dt) {
        const G = this.G, I = this.I, cam = G.camera, P = G.player;
        if (this.f >= 0) { this.f += dt; if (!this.frei && this.f > HALTEN) { this.frei = true; const S = G.state.stat; S.zeiger = (S.zeiger || 0) + 1; this.x = innerWidth / 2; this.y = innerHeight / 2; this.zeigen(); } }
        if (this.ansicht) { for (const c of this.gehalten) if (!P.keys.has(c)) this.gehalten.delete(c); if (GEHEN.some(c => P.keys.has(c) && !this.gehalten.has(c))) this.verlassen(); }   // loslaufen beendet die Ansicht
        // Sicht gleitet vor den Bildschirm und zurück
        this.k = Math.max(0, Math.min(1, this.k + (this.ansicht ? dt : -dt) / 0.35)); if (this.k > 0) { const e = this.k * this.k * (3 - 2 * this.k); cam.position.lerp(this.ziel.p, e); cam.quaternion.slerp(this.ziel.q, e); }
        cam.updateMatrixWorld();
        const o = cam.position, nx = this.aktiv ? this.x / innerWidth * 2 - 1 : 0, ny = this.aktiv ? 1 - this.y / innerHeight * 2 : 0, d = _d.set(nx, ny, 0.5).unproject(cam).sub(o).normalize();
        // welche Tafel, welcher Knopf?
        let best = null; const auge = G.ort ? _w.set(0, cam.position.y - 1.6, 0) : I.pos;
        for (const T of this.tafeln()) { if (this.ansicht && T !== this.ansicht) continue; const h = T.treffer(o, d); if (h && (this.ansicht || h.weit < T.reichweite) && (!best || h.weit < best.weit)) best = { ...h, T }; }
        if (best) best.knopf = best.T.knopfBei(best.x, best.y); this.ueberSetzen(best);
        // Zoom beim Halten
        const soll = this.frei ? (best ? 0.72 : 0.86) : 1; if (Math.abs(this.zoom - soll) > 0.002) { this.zoom += (soll - this.zoom) * Math.min(1, dt * 9); if (Math.abs(this.zoom - soll) < 0.004) this.zoom = soll; G.gfx.setFov(G.settings.fov * this.zoom); }
        // malen: nur was in der Nähe ist
        for (const T of this.tafeln()) { if (T.fern) T.fern.visible = T.fern.position.distanceToSquared(o) < (this.G.interior.draussen ? 3600 : 25); if (T.druck && (T.druckT -= dt) <= 0) T.druck = null; if (T.netze.some(m => { const q = m.userData.ort || (m.userData.ort = new THREE.Vector3().setFromMatrixPosition((m.updateWorldMatrix(true, false), m.matrixWorld))); return Math.abs(q.y - auge.y - 1.5) < 3 && q.distanceToSquared(o) < NAH * NAH; })) T.zeichnen(); }
        if (this.aktiv) this.schilder(cam); document.body.classList.toggle('zielt', !this.aktiv && !!best);
    }
    tafeln() { return this.G.bord.an ? [] : this.G.ort ? this.G.ort.tafeln : this.I.bedienTafeln || []; }   // an Bord eines Schiffs gibt es nur Schilder (js/bord.js)
    ueberSetzen(h) {
        const id = h && h.knopf ? h.knopf.id : null, vor = this.ueber; if (vor && vor.T !== (h && h.T)) vor.T.ueber = null;
        if (h) { if (id && id !== h.T.ueber && h.knopf.an !== false && this.aktiv) this.G.sound.tone(2100, 0.025, 'sine', 0.018, 1, 0); h.T.ueber = id; } this.ueber = h;
    }
    // Hinweis in der Bildmitte (ui.js): was F gerade tut
    hinweis() {
        if (this.aktiv) return null; const u = this.ueber;
        if (u && u.T.ansicht && (u.T.erstAnsicht || !u.knopf)) return u.T.tipp(); if (u && u.knopf && u.knopf.an !== false) return u.knopf.tipp || u.T.tipp();
        return this.I.near ? this.I.near.label : null;
    }
    // ---------- Schilder zum Anklicken (F halten): Händler, eigenes Schiff, Geräte ohne Tafel im Bild ----------
    schilder(cam) {
        const I = this.I, L = []; if (this.G.bord.an) L.push(...this.G.bord.schilder()); else if (this.G.ort) L.push(...this.G.ort.schilder()); else if (!this.ansicht) {
            for (const z of I.inter) { if (!z.label || Math.abs((z.y || 0) - I.pos.y) > 2.6 || Math.hypot(I.pos.x - z.x, I.pos.z - z.z) > z.r + 0.8) continue; const T = this.tafelZu(z), a = T ? null : this.figurZu(z); if (T && this.imBild(T, cam)) continue; L.push({ text: z.label, act: z.act, p: a }); }
            if (I.near && !I.inter.includes(I.near)) L.push({ text: I.near.label, act: I.near.act, p: I.schiffMitte ? _p.set(I.schiffMitte.x, 2.4, I.schiffMitte.z).clone() : null }); }
        const key = L.map(c => c.text).join('|'); if (key !== this.chipKey) { this.chipKey = key; this.leiste.replaceChildren(...L.map(c => { const b = document.createElement('div'); b.className = 'chip'; b.textContent = c.text; return b; })); }
        let reihe = 0; this.chipUeber = null; const w = innerWidth, h = innerHeight;
        L.forEach((c, i) => { const b = this.leiste.children[i], bw = b.offsetWidth, bh = b.offsetHeight; let x = w / 2, y = null; if (c.p) { const q = c.p.clone().project(cam); if (q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.1) { x = (q.x + 1) / 2 * w; y = (1 - q.y) / 2 * h; } } if (y == null) { y = h * 0.74 + reihe++ * (bh + 10); }
            x = Math.max(bw / 2 + 12, Math.min(w - bw / 2 - 12, x)); y = Math.max(bh, Math.min(h - bh - 60, y)); b.style.transform = `translate(${Math.round(x - bw / 2)}px, ${Math.round(y - bh / 2)}px)`;
            const drauf = Math.abs(this.x - x) < bw / 2 + 4 && Math.abs(this.y - y) < bh / 2 + 4; if (drauf && !this.chipUeber) this.chipUeber = c; b.classList.toggle('an', drauf); });
        const u = this.ueber, kn = u && u.knopf && u.knopf.an !== false; this.zeiger.style.transform = `translate(${Math.round(this.x)}px, ${Math.round(this.y)}px)`; this.zeiger.classList.toggle('an', !!(kn || this.chipUeber)); this.text.textContent = !this.ansicht && kn ? u.knopf.tipp || '' : '';
        const tipp = this.ansicht ? '<kbd>Klick</kbd> wählen <kbd>F</kbd> zurück' : '<kbd>Klick</kbd> drücken <kbd>F</kbd> loslassen: umsehen'; if (this.tippAlt !== tipp) { this.tippAlt = tipp; this.tipp.innerHTML = tipp; }
    }
    // Tafel, die zu einer Interaktionszone gehört (Art und Pad gleich, nächste zu Astro)
    tafelZu(z) { let best = null, d = 1e9; for (const T of this.tafeln()) { if (T.art !== z.aktion.split(':')[0] || (z.pad && T.pad !== z.pad)) continue; for (const m of T.netze) { const e = m.userData.ort ? m.userData.ort.distanceTo(this.G.camera.position) : 1e9; if (e < d) { d = e; best = T; } } } return d < 7 ? best : null; }
    imBild(T, cam) { return T.netze.some(m => m.userData.ort && m.userData.ort.distanceTo(cam.position) < 5 && (_p.copy(m.userData.ort).project(cam), _p.z < 1 && Math.abs(_p.x) < 0.95 && Math.abs(_p.y) < 0.95)); }
    // Figur, die in einer Zone angesprochen wird: Schild über den Kopf
    figurZu(z) { const [art, ziel] = z.aktion.split(':'), I = this.I; let g = null; if (art === 'haendler' && I.robots[ziel]) g = I.robots[ziel].group; else if (art === 'schiffe' && I.robots.luxx) g = I.robots.luxx.group;
        else if (art === 'info') { let d = 4; for (const r of [...Object.values(I.robots), ...I.bewohner.map(b => b.rb)]) { const e = Math.hypot(r.group.position.x - z.x, r.group.position.z - z.z); if (e < d && Math.abs(r.group.position.y - (z.y || 0)) < 2) { d = e; g = r.group; } } }
        return g ? new THREE.Vector3(g.position.x, g.position.y + 1.35, g.position.z) : null; }
}
const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _w = new THREE.Vector3();
