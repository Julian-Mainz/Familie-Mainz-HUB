// Astro räumt auf – Bohrlaser der Bergbauschiffe (Teil 13, T13-5, zuerst am Meißel M5): rechte Maustaste halten, mit dem Mausrad die Leistung regeln.
// Der Laser nimmt sich die Erzader vor dem Bug (ein ganzes Vorkommen, drei bis fünf Brocken) und heizt sie auf. Im grünen Bereich reißt sie sauber und das lose Erz treibt vor dem Asteroiden,
// zu heiß platzt sie und mehr als die Hälfte ist weg. Mit der linken Maustaste holt das Saugmaul die losen Brocken in den Laderaum, zu Fuß sammelt Astro sie im Vorbeischweben ein.
// Zahlen und Rechnung: js/daten/bohrlaser.js, Schiffe: Feld „bohrlaser“ in js/ships.js. Im Modell gehört dazu das Objekt MEISSEL (dreht um das Gelenk), im Cockpit LASERHEBEL und ZEIGER_0 bis 2.
// Der Rammbock R40 (T13-8) nutzt dasselbe mit eigenen Zahlen: Objekt RAMMLASER, Rammkopf aus zwei Torhälften, die vor dem Bohren aufschwenken (Feld „tore“), und 120 Erzkisten, die einzeln aufgestellt werden (Feld „plaetze“).
import * as THREE from '../three.module.min.js';
import { ERZE, ERZ, KISTE, rohpreis, stueckIn, teileVon } from './daten/erz.js';
import { LASER, HITZE_GRAD, neueAder, schritt, bereich, gruen, ausbeute, aufteilen } from './daten/bohrlaser.js';
import { maleM5, zeigerWinkel } from './m5anzeigen.js';
import { SHIPS } from './ships.js';
import { maleR40 } from './r40anzeigen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), VOR = V(0, 0, 1), RUHE = new THREE.Quaternion(), _q = new THREE.Quaternion(), _v = V(), hex = c => '#' + c.toString(16).padStart(6, '0'), grad = a => a.hitze * HITZE_GRAD;
const DUNKEL = new THREE.Color(0xff3000), HELL = new THREE.Color(0xffa040), KASTEN = { z: -4, art: ['eisen_fels', 'eisen_erz'] };
const MALER = { m5: maleM5, r40: maleR40 }, TOR = { auf: 1.5, zu: 2.2, warten: 3, frei: 0.75, weit: 520 };          // Rammkopf: Sekunden zum Öffnen und Schließen, Pause bis zum Schließen, ab diesem Anteil feuert der Laser; weit = so weit weg sieht man die Kisten

export class Bohrlaser {
    constructor(G) {
        this.G = G; this.W = null; this.meissel = null; this.leistung = 0.5; this.an = false; this.ader = null; this.ziel = null; this.lose = []; this.saugt = false; this.piepT = 0; this.knisterT = 0; this.kistenT = 0; this.dreh = new THREE.Quaternion(); this.geladen = { n: 0, erz: null, t: 0 }; this.tor = 0; this.torRest = 0; this.tore = [];
        const rohr = r => new THREE.CylinderGeometry(r, r * 0.7, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        this.strahl = new THREE.Group(); this.kern = new THREE.Mesh(rohr(0.09), mat(0xfff0cc, 0.95)); this.hof = new THREE.Mesh(rohr(0.34), mat(0xff8a1e, 0.35)); this.strahl.add(this.kern, this.hof);
        const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of [[0, 1], [0.1, 0.62], [0.22, 0.3], [0.4, 0.11], [0.62, 0.032], [0.82, 0.007], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
        const schein = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: this.scheinT || (this.scheinT = new THREE.CanvasTexture(c)), color: 0xff8a1e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.glut = schein(); this.austritt = schein();
        // Zielring um die Ader, damit man auch von außen sieht, was der Laser nimmt
        this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48, 1), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
        for (const o of [this.strahl, this.glut, this.austritt, this.ring]) { o.visible = false; o.frustumCulled = false; o.renderOrder = 4; G.scene.add(o); }
    }
    get S() { const d = this.G.flight.def; return d && d.bohrlaser || null; }
    hinweis(id, t, ms = 6000) { this.G.tools.hinweis(id, t, ms); }
    // Mausrad: hoch = mehr Leistung
    rad(dy) { if (!this.S || !dy) return; const vor = this.leistung; this.leistung = Math.round(Math.max(0.04, Math.min(1, vor - Math.sign(dy) * LASER.stufe)) * 100) / 100; if (this.leistung !== vor) this.G.sound.tone(220 + this.leistung * 380, 0.05, 'square', 0.03, 1, 0); }
    // ---------- Zielen ----------
    // Ader vor dem Bug: { x Asteroid, k Nummer des Vorkommens, L stehende Brocken, m Mitte, d Entfernung }. Der Punkt im Fadenkreuz zählt, die nächste Ader daneben wird genommen
    adernVon(x) { const A = this.G.asteroiden, M = new Map(); for (const b of A.rest(x)) { let a = M.get(b.k); if (!a) M.set(b.k, a = { x, k: b.k, erz: b.erz, L: [], m: V(), auf: V() }); a.L.push(b); a.m.add(b.mitte); a.auf.add(b.auf); } for (const a of M.values()) { a.m.divideScalar(a.L.length); a.auf.normalize(); } return [...M.values()]; }
    sichtbar(a, o) { return a.auf.dot(_v.copy(o).sub(a.m).normalize()) > 0.12; }
    zielen(o, dir) {
        const A = this.G.asteroiden, S = this.S; if (!A || !A.da || A.amBoden || !A.nah.length) return null;
        // angefangene Ader festhalten, solange sie ungefähr vor dem Bug liegt
        if (this.ader && this.an) { const a = this.adernVon(this.ader.x).find(a => a.k === this.ader.k); if (a) { const v = a.m.clone().sub(o), d = v.length(); if (v.dot(dir) / d > 0.88 && d < S.weite * 1.1 && this.sichtbar(a, o)) return { ...a, d }; } }
        const h = A.strahl(o, dir, 380, 1); if (!h) return null; let best = null, bd = Math.max(7, h.x.r * 0.45); for (const a of this.adernVon(h.x)) { if (!this.sichtbar(a, o)) continue; const d = a.m.distanceTo(h.p); if (d < bd) { bd = d; best = a; } }
        return best ? { ...best, d: best.m.distanceTo(o) } : { x: h.x, k: -1, L: [], m: h.p, d: h.d };
    }
    // ---------- Jedes Bild im Flug ----------
    update(dt, an, saugen) {
        const G = this.G, F = G.flight, S = this.S, W = G.bord.modell(F.model); this.saugt = saugen; if (!W) return; if (W !== this.W) this.anbauen(W); W.updateWorldMatrix(true, false);
        const auge = F.seat.clone().applyMatrix4(F.holder.matrixWorld), Z = this.ziel = this.zielen(auge, F.fwd), nah = !!Z && Z.k >= 0 && Z.d <= S.weite; if (Z && nah) this.hinweis('laserStart', 'Rechte Maustaste: Bohrlaser. Mit dem Mausrad die Leistung in den grünen Bereich drehen', 900000);
        const voll = this.voll; if (an && !Z && G.asteroiden.amBoden) this.hinweis('laserBoden', 'So dicht am Boden verschluckt der Staub den Bohrlaser. Lande und nimm den Bohrer, Taste 9', 8000); if (an && Z && Z.k < 0) this.hinweis('laserLeer', `${Z.x.a.name}: hier ist nur Fels, ziel auf die Erzbrocken`); else if (an && Z && !nah) this.hinweis('laserNah', `Bohrlaser: noch ${Math.ceil(Z.d - S.weite)} m näher heran`); else if (an && nah && voll) this.hinweis('laserVoll', `Laderaum voll. ${G.probe ? 'Beim Probeflug passt eine Kiste hinein' : 'Ab zur Raffinerie damit'}`);
        this.torRest = nah || an || saugen ? TOR.warten : this.torRest - dt; this.torStellen(dt, this.torRest > 0); this.an = an && !(nah && voll) && (!S.tore || this.tor > TOR.frei); const trifft = this.an && nah;
        if (Z && Z.k >= 0 && (!this.ader || this.ader.x !== Z.x || this.ader.k !== Z.k)) { if (trifft || !this.ader || this.ader.hitze < 0.08) this.ader = Object.assign(neueAder(Z.erz, Z.L.length), { x: Z.x, k: Z.k }); }
        const a = this.ader; if (a) { const meine = Z && Z.x === a.x && Z.k === a.k, r = schritt(a, trifft && meine ? this.leistung : 0, meine ? Z.d : S.weite, S, dt); if (trifft && meine) { this.arbeiten(dt, a, Z); if (r) this.brechen(a, Z, r); } else if (a.hitze < 0.02 && !meine) this.ader = null; }
        this.saugmaul(dt, saugen); this.zeigen(dt, Z, trifft, nah);
    }
    get voll() { const F = this.G.flight; return F.cap - F.belegt < KISTE.teile / KISTE.stueck; }
    arbeiten(dt, a, Z) {
        const G = this.G, b = bereich(a), k = Math.min(1, a.hitze); for (const q of Z.L) G.asteroiden.heiss(q, k); for (let i = 0; i < (b === 'heiss' ? 4 : b === 'gruen' ? 2 : 1); i++) G.wrecks.spark(Z.L[Math.floor(Math.random() * Z.L.length)].mitte, b === 'heiss' ? 11 : 5);
        this.knisterT -= dt; if (this.knisterT <= 0) { this.knisterT = b === 'heiss' ? 0.09 : 0.2 - a.riss * 0.08; G.sound.noise(0.09, b === 'heiss' ? 1900 : 700 + a.riss * 500, b === 'kalt' ? 0.03 : 0.07, 'bandpass'); }
        this.piepT -= dt; if (b === 'heiss' && this.piepT <= 0) { this.piepT = Math.max(0.09, 0.32 - a.ueber * 0.14); G.sound.tone(1180, 0.07, 'square', 0.09, 1, 0); this.hinweis('laserHeiss', 'Zu heiß! Leistung runter, sonst platzt die Ader', 9000); } if (b === 'heiss') G.shake = Math.max(G.shake || 0, 0.1 + a.ueber * 0.12);
    }
    // Ader ist durch: sauber gebrochen oder geplatzt
    brechen(a, Z, art) {
        const G = this.G, A = G.asteroiden, S = this.S, st = G.state.stat; let n = 0; for (const b of Z.L) { n += A.abbauen(b); for (let i = 0; i < (art === 'bruch' ? 14 : 34); i++) G.wrecks.spark(b.mitte, art === 'bruch' ? 6 : 17); }
        const m = ausbeute(n, art, S), raus = Z.auf.clone().multiplyScalar(art === 'bruch' ? 2.6 : 9), teile = aufteilen(m); teile.forEach(t => { const b = Z.L[Math.floor(Math.random() * Z.L.length)]; this.ablegen(a.erz, t, b, raus, art === 'bruch' ? 1.6 : 6); });
        this.ader = null; const name = ERZ[a.erz].name; st[art === 'bruch' ? 'aderSauber' : 'aderGeplatzt'] = (st[art === 'bruch' ? 'aderSauber' : 'aderGeplatzt'] || 0) + 1;
        if (art === 'bruch') { G.sound.noise(0.7, 300, 0.32, 'lowpass', 0.5); G.sound.tone(62, 0.6, 'sine', 0.24, 0.6, 0.3); G.sound.tone(880, 0.3, 'triangle', 0.08, 1.5, 0.4); G.shake = Math.max(G.shake || 0, 0.3); G.ui.flash(`Sauber gebrochen: ${m} Stück ${name}`, true); this.hinweis('laserSaug', 'Linke Maustaste: Das Saugmaul holt das lose Erz an Bord', 60000); }
        else { G.sound.boom(false); G.shake = Math.max(G.shake || 0, 0.7); G.ui.flash(`Geplatzt! Nur ${m} Stück ${name} sind übrig`); }
        if (!A.rest(a.x).length) { G.ui.flash(`${a.x.a.name} ist leer geräumt`, true); st.erzLeer = (st.erzLeer || 0) + 1; }
    }
    // ---------- Loses Erz ----------
    ablegen(erz, n, b, raus, wild) {
        const A = this.G.asteroiden, V0 = A.vorlagen && A.vorlagen[erz], r = () => Math.random() - 0.5, m = V0 ? new THREE.Mesh(V0[Math.floor(Math.random() * 3)][1] || V0[0][0], A.erzMat[erz]) : null, s = b.s * (0.5 + Math.min(0.6, n / 25)); const p = b.mitte.clone().add(V(r(), r(), r()).multiplyScalar(b.r)).addScaledVector(b.auf, 0.5);
        if (m) { m.position.copy(p); m.rotation.set(r() * 6, r() * 6, r() * 6); m.scale.setScalar(s); m.castShadow = true; A.lose.add(m); } this.lose.push({ erz, n, m, p, s, v: raus.clone().multiplyScalar(0.6 + Math.random() * 0.8).add(V(r(), r(), r()).multiplyScalar(wild)), dreh: V(r(), r(), r()).multiplyScalar(2.4), t: 0, zug: 0 });
    }
    weg(i) { const q = this.lose[i]; if (q.m) q.m.removeFromParent(); this.lose.splice(i, 1); }
    // Was vor dem Saugmaul treibt, kommt herein. Kleiner Bogen zum Maul, am Ende schrumpft der Brocken
    saugmaul(dt, saugen) {
        const F = this.G.flight, maul = F.nozzle.clone().applyMatrix4(F.holder.matrixWorld), voll = this.voll; if (saugen && voll && this.lose.length) return;
        for (let i = this.lose.length - 1; i >= 0; i--) { const q = this.lose[i], w = maul.clone().sub(q.p), d = w.length(), zieht = saugen && d < LASER.saugWeit && (d < 9 || -w.dot(F.fwd) / d > Math.cos(LASER.saugKegel)); q.zug = Math.max(0, Math.min(1, q.zug + (zieht ? dt * 0.8 : -dt * 2))); if (!zieht) continue;
            const tempo = 5 + 27 * q.zug; q.v.lerp(w.divideScalar(d || 1).multiplyScalar(tempo).add(this.G.player.vel), 1 - Math.exp(-dt * 5)); if (d < Math.max(1.8, tempo * dt * 1.2)) { if (this.einladen(q)) this.weg(i); if (this.voll) break; } else if (q.m) q.m.scale.setScalar(q.s * Math.min(1, 0.35 + d / 9)); }
    }
    einladen(q) {
        const G = this.G, st = G.state, L = this.geladen, m = G.probe ? Math.min(q.n, Math.floor((G.flight.cap - G.flight.belegt) / KISTE.teile * KISTE.stueck)) : G.erzladung.nehmen(q.erz, q.n, true); if (m <= 0) return false; q.n -= m;
        if (G.probe) { st.cargo.n += m * KISTE.teile / KISTE.stueck; st.cargo.value += m / KISTE.stueck * rohpreis(q.erz); }      // Probeflug: eine Kiste zum Rohpreis, verkauft wird am Ende
        if (L.erz && L.erz !== q.erz) this.melden(); L.erz = q.erz; L.n += m; L.t = 0.9; G.sound.pop(false); G.sound.noise(0.12, 260, 0.12); return q.n <= 0;
    }
    melden() { const L = this.geladen; if (!L.n) return; const G = this.G, o = G.state.erz.schiff; G.ui.ereignis(`+ ${L.n} ${ERZ[L.erz].name} // ${G.probe ? 'Probekiste' : 'Laderaum'} ${(G.probe ? G.state.cargo.n / KISTE.teile : stueckIn(o) / KISTE.stueck).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Kisten`, 'teile'); L.n = 0; L.erz = null; }
    // ---------- Modell, Strahl, Anzeigen ----------
    anbauen(W) { this.reset(); this.W = W; this.meissel = W.getObjectByName((this.S && this.S.objekt) || 'MEISSEL'); this.tore = (this.S && this.S.tore || []).map(([n, s]) => [W.getObjectByName(n), s]).filter(t => t[0]); }
    // Rammkopf auf- und zufahren, k = 0 zu bis 1 offen
    torStellen(dt, auf) {
        const S = this.S; if (!S || !S.tore) return; const vor = this.tor, soll = auf ? 1 : 0; if (vor === soll) return; this.tor = auf ? Math.min(1, vor + dt / TOR.auf) : Math.max(0, vor - dt / TOR.zu); const k = this.tor * this.tor * (3 - 2 * this.tor), s = this.G.sound;
        if (vor === 0 || vor === 1) { if (s.hiss) s.hiss(1.2); s.tone(auf ? 58 : 74, 1.2, 'sawtooth', 0.05, auf ? 1.5 : 0.7, 0.2); } if (this.tor === 0 || this.tor === 1) { s.tone(44, 0.4, 'sine', 0.22, 0.6, 0.1); this.G.shake = Math.max(this.G.shake || 0, 0.12); }
        for (const [o, seite] of this.tore) o.rotation.y = seite * S.offen * k;
    }
    reset() { this.an = false; this.ader = null; this.ziel = null; this.strahl.visible = this.glut.visible = this.austritt.visible = this.ring.visible = false; this.dreh.copy(RUHE); if (this.meissel) this.meissel.quaternion.copy(RUHE); this.tor = this.torRest = 0; for (const [o] of this.tore) o.rotation.y = 0; const s = this.G.sound; if (s.laser) s.level(s.laser, 0); if (s.laserTone) s.level(s.laserTone, 0); }
    zeigen(dt, Z, trifft, nah) {
        const G = this.G, F = G.flight, S = this.S, s = G.sound, a = this.ader, L = this.leistung, t = performance.now() / 1000, gel = V(...S.gelenk);
        // Ausleger folgt der Ader, weit nach links geht es nicht (Kabine): dreh = [rechts, links, hoch und runter] im Bogenmaß
        const ende = trifft || nah ? Z.m : V().copy(F.fwd).multiplyScalar(S.weite).add(this.W.localToWorld(gel.clone())), ri = this.W.worldToLocal(ende.clone()).sub(gel).normalize(), gier = Math.max(-S.dreh[0], Math.min(S.dreh[1], Math.atan2(ri.x, ri.z))), neig = Math.max(-S.dreh[2], Math.min(S.dreh[2], Math.asin(ri.y)));
        _q.setFromUnitVectors(VOR, _v.set(Math.sin(gier) * Math.cos(neig), Math.sin(neig), Math.cos(gier) * Math.cos(neig))); this.dreh.slerp(nah || this.an ? _q : RUHE, 1 - Math.exp(-dt * 6)); if (this.meissel) this.meissel.quaternion.copy(this.dreh);
        const spitze = this.W.localToWorld(gel.clone().add(V(0, 0, S.spitze).applyQuaternion(this.dreh))), flacker = 0.88 + Math.random() * 0.24; this.strahl.visible = this.austritt.visible = this.an; this.glut.visible = !!(trifft && a);
        if (this.an) { const l = spitze.distanceTo(ende); this.strahl.position.copy(spitze); this.strahl.lookAt(ende); const d = (0.35 + L * 0.95) * (S.dick || 1); this.kern.scale.set(d * flacker, d * flacker, l); this.hof.scale.set(d * 1.1, d * 1.1, l); this.hof.material.opacity = (0.14 + L * 0.26) * flacker; this.austritt.position.copy(spitze); this.austritt.scale.setScalar((1.8 + L * 2.2 * flacker) * (S.dick || 1)); }
        if (this.glut.visible) { const k = Math.min(1, a.hitze); this.glut.position.copy(Z.m).addScaledVector(Z.auf, 0.6); this.glut.scale.setScalar((5 + k * 9) * flacker); this.glut.material.color.copy(DUNKEL).lerp(HELL, k * k); }
        const zeig = nah && !F.landung; this.ring.visible = zeig; if (zeig) { this.ring.position.copy(Z.m); this.ring.quaternion.copy(G.camera.quaternion); this.ring.scale.setScalar(Math.max(1.5, Z.L.reduce((r, b) => Math.max(r, b.mitte.distanceTo(Z.m) + b.r * 1.2), 0)) * (1 + 0.03 * Math.sin(t * 4))); const b = this.an && a ? bereich(a) : ''; this.ring.material.color.setHex(b === 'heiss' ? 0xff4a2a : b === 'gruen' ? 0x8fd14f : 0xffb02e); }
        if (s.laser) s.level(s.laser, this.an ? 0.03 + L * 0.05 : 0, 0.05); if (s.laserTone && s.ctx) { s.level(s.laserTone, this.an ? 0.05 + L * 0.06 : 0, 0.06); s.laserTone.o.frequency.setTargetAtTime(46 + L * 60, s.ctx.currentTime, 0.08); }
        const T = F.ck && F.ck.teile; if (T && T.zeiger) { if (T.hebel) T.hebel.rotation.x += (0.35 - L * 0.95 - T.hebel.rotation.x) * Math.min(1, dt * 10); [a ? a.hitze : 0, a ? a.riss : 0, this.an ? 0.15 + L * 0.8 : 0.08].forEach((k, i) => { const z = T.zeiger[i]; if (z) { z.userData.k = (z.userData.k || 0) + (k + (this.an ? Math.sin(t * 23 + i) * 0.006 : 0) - (z.userData.k || 0)) * Math.min(1, dt * 7); z.rotation.z = zeigerWinkel(z.userData.k); } }); }
    }
    // Bildschirme von Eisenhart-Schiffen (Cockpit und Bohrwarte), gerufen aus Flight.drawDash
    schirme(S) {
        const G = this.G, F = G.flight, A = G.asteroiden, Z = this.ziel, a = this.ader, inv = F.holder.quaternion.clone().invert(), fremd = p => p.clone().sub(F.holder.position).applyQuaternion(inv), weit = 300, nahe = A && A.da ? A.liste.filter(x => x.c.distanceTo(F.holder.position) < weit).sort((p, q) => p.c.distanceToSquared(F.holder.position) - q.c.distanceToSquared(F.holder.position)).slice(0, 14) : [];
        const ziele = nahe.map(x => { const p = fremd(x.c), k = A.gescannt(x); return { x: p.x, z: p.z, art: 'fels', name: Z && Z.x === x ? x.a.name : '', farbe: k ? '#ffb02e' : '#a8782c' }; }); for (const o of G.orte || []) { const p = fremd(o.M), d = Math.hypot(p.x, p.z), k = Math.min(1, weit / d); ziele.push({ x: p.x * k, z: p.z * k, name: o.kurz.toUpperCase(), farbe: '#8fd14f' }); }
        let ziel = null; if (Z) { const o = A.inhalt(Z.x), n = stueckIn(o), kennt = A.gescannt(Z.x); ziel = { nr: Z.x.a.id, name: Z.x.a.name, abstand: Z.d, kisten: kennt ? n * (F.def.bohrlaser ? F.def.bohrlaser.ausbeute : 1) / KISTE.stueck : null, anteile: kennt && n ? ERZE.filter(e => o[e.id]).map(e => [e.name.toUpperCase(), o[e.id] / n, hex(e.farbe)]).sort((p, q) => q[1] - p[1]).slice(0, 3) : [] }; }
        const zeile = !Z ? ['KEIN ZIEL', 0] : Z.k < 0 ? ['NUR FELS', 0] : Z.d > F.def.bohrlaser.weite ? [`ZU WEIT: ${Math.round(Z.d)} m`, 0] : a && a.hitze > 0.05 ? [{ kalt: 'ZU KALT', gruen: `RISS ${Math.round(a.riss * 100)} %`, heiss: 'LEISTUNG RUNTER' }[bereich(a)], { kalt: 0, gruen: 1, heiss: 2 }[bereich(a)]] : ['IN REICHWEITE', 1], erz = Z && Z.k >= 0 ? Z.erz : null;
        const B = G.state.barren; (MALER[F.id] || maleM5)(S, { teile: F.belegt, jeKiste: F.cap / (F.def.bohrlaser.kisten || 20), tank: F.fuel, tempo: G.player.vel.length(), kurs: -F.yaw * 180 / Math.PI, radar: { weit, ziele }, ziel, laser: { an: this.an, zeile, leistung: this.leistung, grad: a ? grad(a) : 0, hitze: a ? a.hitze : 0, heiss: !!a && bereich(a) === 'heiss', gruen: erz ? gruen(erz) : null } });
    }
    // Anzeige in der Bildmitte (js/ui.js): fertiges HTML oder null
    anzeige() {
        const Z = this.ziel, a = this.ader, S = this.S, G = this.G, A = G.asteroiden, L = Math.round(this.leistung * 100); if (!S) return null;
        if ((!Z || Z.k < 0 || this.saugt) && !this.an && this.lose.length && !this.voll) return `Loses Erz · ${this.lose.reduce((n, q) => n + q.n, 0)} Stück<small>Linke Maustaste: einsaugen</small>`;
        if (!Z) return null;
        const kennt = A.gescannt(Z.x), was = kennt ? A.inhaltText(Z.x, true) : 'Nicht gescannt · Taste F'; if (Z.k < 0) return `Asteroid ${Z.x.a.name} · ${Math.round(Z.d)} m<small>${was}</small>`; const name = ERZ[Z.erz].name;
        if (Z.d > S.weite) return `${name} · ${Math.round(Z.d)} m<small>Näher heran, der Bohrlaser reicht ${S.weite} m</small>`;
        const meine = a && a.x === Z.x && a.k === Z.k, h = meine ? a.hitze : 0, b = meine ? bereich(a) : 'kalt', [u, o] = gruen(Z.erz), p = v => (Math.min(1, v) * 100).toFixed(1);
        const text = !this.an ? h > 0.05 ? 'Rechte Maustaste halten' : 'Rechte Maustaste: Bohrlaser, Mausrad: Leistung' : b === 'heiss' ? '<em class="heiss">Zu heiß! Leistung runter</em>' : b === 'gruen' ? '<em class="gut">Hält im grünen Bereich</em>' : 'Zu kalt, mehr Leistung';
        return `${name} · ${Math.round(Z.d)} m · Riss ${Math.floor((meine ? a.riss : 0) * 100)} %<small>${text}</small><div class="hitze ${this.an ? b : ''}"><b style="left:${p(u)}%;width:${p(o - u)}%"></b><i style="left:${p(h)}%"></i></div><div class="lz"><span>Leistung</span><div class="bar"><i style="width:${L}%;background:var(--acc)"></i></div><span>${L} %</span></div>`;
    }
    // ---------- Jedes Bild, auch zu Fuß ----------
    leben(dt) {
        const G = this.G, F = G.flight, fliegt = G.flying && !F.landung && !!this.S; if (!fliegt && (this.an || this.ader || this.ring.visible || this.ziel || this.tor > 0 || (this.meissel && this.meissel.quaternion.w < 0.99999))) this.reset(); if (!dt) { if (!fliegt || G.paused) { this.strahl.visible = this.austritt.visible = this.glut.visible = false; } return; }
        if ((this.geladen.t -= dt) <= 0) this.melden();
        const wo = G.flying ? F.holder.position : G.player.pos, fuss = G.playing && !G.inside && !G.flying && G.erzladung.anzugPlatz > 0, A = G.asteroiden;
        for (let i = this.lose.length - 1; i >= 0; i--) { const q = this.lose[i], d = q.p.distanceTo(wo); q.t += dt; if (q.t > LASER.treiben || d > 700) { this.weg(i); continue; }
            if (!q.zug) q.v.multiplyScalar(Math.exp(-dt * 0.75)); q.p.addScaledVector(q.v, dt); if (q.m) { q.m.position.copy(q.p); q.m.rotation.x += q.dreh.x * dt; q.m.rotation.y += q.dreh.y * dt; q.m.rotation.z += q.dreh.z * dt; if (!q.zug) q.m.scale.setScalar(q.s * Math.min(1, (LASER.treiben - q.t) / 4)); }
            if (fuss && d < 2.6) { const m = G.erzladung.nehmen(q.erz, q.n); q.n -= m; if (m) G.sound.pop(false); if (q.n <= 0) this.weg(i); } }
        if ((this.kistenT -= dt) <= 0) { this.kistenT = 0.5; this.kisten(); }
    }
    // Erzhaufen in den offenen Kisten am Heck: so viele, wie Erz an Bord ist. Ausstellungsschiffe zeigen alle
    kisten() {
        const G = this.G, st = G.state, F = G.flight, I = G.interior, eigen = st.shipSel && teileVon(st.erz.schiff) > 0 ? Math.min(1, teileVon(st.erz.schiff) / Math.max(1, (G.shipDef(st.shipSel) || {}).cargo || 1)) : 0, probe = G.probe ? (F.belegt > 0 ? 0.1 : 0) : eigen;
        const setzen = (m, k) => { if (!m) return; const P = plaetze(m); if (P) { this.stapeln(m, P, k); return; } const L = m.userData.erzhaufen !== undefined && m.userData.haufenQuelle === m.userData.quelle ? m.userData.erzhaufen : haufenSuchen(m); if (!L || L.k === k) return; L.k = k; for (const h of L) { const n = Math.ceil(k * h.enden.length - 1e-6); h.geo.setDrawRange(0, n ? h.enden[n - 1] : h.anfang); } };
        if (F.model) setzen(F.model, probe); if (I.hangarShip && I.hangarShip.children[0]) setzen(I.hangarShip.children[0], eigen); for (const o of G.orte || []) for (const [k, s] of Object.entries(o.schiffe)) setzen(s.huelle, k === '0' ? eigen : 1); const R = G.bord.an && G.bord.R; if (R) setzen(R.g, G.bord.fremd ? 1 : eigen);
    }
    // Schiffe mit Kistenplätzen (Rammbock): KISTE_0 und KISTE_1 aus dem Modell als Instanzen aufstellen, von vorn nach hinten gefüllt
    stapeln(m, P, k) {
        let L = m.userData.stapelQuelle === m.userData.quelle && m.userData.stapel; if (!L) {
            const teile = [0, 1].map(i => m.getObjectByName('KISTE_' + i)); if (!teile[0] || !teile[1]) return; const g = new THREE.Group(), par = teile[0].parent, M4 = new THREE.Matrix4(); par.updateWorldMatrix(true, true); g.name = 'KISTENSTAPEL'; L = { g, teile: [], n: -1 };
            teile.forEach((o, i) => { const nr = P.map((p, j) => j).filter(j => (j + (j >> 2)) % 2 === i); o.visible = false;
                o.traverse(x => { if (!x.isMesh) return; const lage = o.matrixWorld.clone().invert().multiply(x.matrixWorld), im = new THREE.InstancedMesh(x.geometry, x.material, nr.length); nr.forEach((j, n) => im.setMatrixAt(n, M4.makeTranslation(...P[j]).multiply(lage))); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; g.add(im); L.teile.push({ im, nr }); }); });
            par.add(g);
            m.userData.stapel = L; m.userData.stapelQuelle = m.userData.quelle; }
        const n = Math.ceil(k * P.length - 1e-6); if (L.n !== n) { L.n = n; for (const t of L.teile) t.im.count = t.nr.filter(j => j < n).length; } L.g.visible = n > 0 && L.g.getWorldPosition(_v).distanceTo(this.G.camera.position) < TOR.weit;
    }
}
const plaetze = m => { const d = SHIPS.find(s => s.id === m.userData.schiff); return d && d.bohrlaser && d.bohrlaser.plaetze || null; };
// Erz in den Kisten suchen: Netze aus eisen_fels und eisen_erz, die Dreiecke liegen Kiste für Kiste hintereinander (werkstatt/meissel.py). Jedes Schiff bekommt eigene Zeichenbereiche
function haufenSuchen(m) {
    const L = []; m.userData.haufenQuelle = m.userData.quelle; m.traverse(o => { if (!o.isMesh || !KASTEN.art.includes(o.material.name) || !o.geometry.index) return; const P = o.geometry.attributes.position, I = o.geometry.index, enden = []; let anfang = -1, alt = null;
        for (let i = 0; i < I.count; i += 3) { const z = (P.getZ(I.getX(i)) + P.getZ(I.getX(i + 1)) + P.getZ(I.getX(i + 2))) / 3, x = P.getX(I.getX(i)) + P.getX(I.getX(i + 1)) + P.getX(I.getX(i + 2)); if (z > KASTEN.z) continue; if (anfang < 0) anfang = i; const k = `${Math.round((-4.75 - z) / 1.28)}/${x > 0}`; if (k !== alt) { if (alt) enden.push(i); alt = k; } } if (anfang < 0) return; enden.push(I.count);
        const g = new THREE.BufferGeometry(); for (const n in o.geometry.attributes) g.setAttribute(n, o.geometry.attributes[n]); g.setIndex(I); g.boundingSphere = o.geometry.boundingSphere; o.geometry = g; L.push({ geo: g, anfang, enden }); });
    return (m.userData.erzhaufen = L.length ? L : null);
}
