// Astro räumt auf – Bergungswerkzeuge am Schiff (Teil 12, Skorpion S8): Harpune im Schwanz, Bohrer am linken Arm, Schneidlaser in der Schere.
// Die rechte Maustaste nimmt von selbst das richtige Werkzeug für das, was vor dem Bug liegt: Funksatellit → Harpune, kleiner Asteroid → Bohrer,
// alles andere → Laser. Alles läuft vom Pilotensitz aus und braucht keinen Strom aus dem Anzug. Halten genügt: Ist ein Stück ab, kommt das nächste.
// Ein Schiff mit diesen Werkzeugen hat in js/ships.js den Eintrag „bergung“ (Gelenke in Schiffskoordinaten, gleiche Zahlen wie GELENK in
// werkstatt/skorpion.py) und im Modell die Objekte BOHRER, SCHERE_A, SCHERE_B und SPEER.
import * as THREE from '../three.module.min.js';
import { HARPUNE } from './harpune.js';
import { BOHR } from './bohrer.js';
import { ERZ } from './daten/erz.js';

export const BERGUNG = { such: 340, kegel: 0.15, harpWeit: 150, harpTempo: 170, harpKraft: 3, rueck: 320, locker: 4, bohrWeit: 17, bohrKraft: 3, bohrLang: 3.1, steinGroesse: 27 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), VOR = V(0, 0, 1), EINS = new THREE.Quaternion(), weich = k => k * k * (3 - 2 * k), _q = new THREE.Quaternion();

export class Bergung {
    constructor(G) {
        this.G = G; this.W = null; this.teile = {}; this.ziel = null; this.ray = new THREE.Raycaster(); this.p = V(); this.offen = 0; this.vor = 0; this.dreh = 0; this.knarzT = 0; this.knirschT = 0; this.leeren();
        this.seil = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.5, metalness: 0.6 })); this.seil.visible = false; this.seil.frustumCulled = false; G.scene.add(this.seil);
        // Teleskopstange zwischen Handgelenk und Bohrkopf (hängt am Schiffsmodell)
        const g = new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2).translate(0, 0, 0.5), dunkel = new THREE.MeshStandardMaterial({ color: 0x2b2f35, metalness: 0.7, roughness: 0.4 }), hell = new THREE.MeshStandardMaterial({ color: 0xb9c1c9, metalness: 0.9, roughness: 0.25 });
        this.stange = new THREE.Group(); this.stange.add(new THREE.Mesh(g, dunkel), new THREE.Mesh(g, hell)); this.stange.visible = false; this.stange.traverse(o => { o.castShadow = o.receiveShadow = true; });
    }
    leeren() { this.zustand = 'bereit'; this.anker = null; this.spannung = 0; this.ruhe = 0; this.bohr = null; this.fort = 0; this.aktiv = false; this.kontakt = null; }
    get laeuft() { return this.zustand !== 'bereit' || this.vor > 0 || this.offen > 0 || !!this.ziel || this.seil.visible; }
    get fest() { return this.zustand === 'fest'; }
    // alles einfahren und in Ruhelage (Landung, Aussteigen, Schiffswechsel, Ende des Probeflugs)
    reset() {
        if (this.anker) this.wackeln(0); this.leeren(); this.ziel = null; this.vor = this.offen = 0; this.seil.visible = this.stange.visible = false;
        for (const t of Object.values(this.teile)) { t.o.position.copy(t.p); t.o.quaternion.copy(t.q); }
    }
    // neues Schiffsmodell: bewegliche Teile und ihre Ruhelage merken
    anbauen(W) {
        this.reset(); this.W = W; this.teile = {}; for (const n of ['BOHRER', 'SCHERE_A', 'SCHERE_B', 'SPEER']) { const o = W.getObjectByName(n); if (o) this.teile[n] = { o, p: o.position.clone(), q: o.quaternion.clone() }; }
        W.add(this.stange);
    }
    welt(p) { return V(...p).applyMatrix4(this.W.matrixWorld); }
    // Was liegt vor dem Bug? Kleine Wracks müssen im Fadenkreuz sein, Asteroiden und Satelliten nur ungefähr in Flugrichtung
    zielen(o, dir) {
        const wr = this.G.wrecks, hit = wr.pick(o, dir, BERGUNG.such), d = w => Math.max(0, w.c.distanceTo(o) - w.r); if (hit && !hit.w.type.riesig) return { w: hit.w, art: 'laser', d: d(hit.w), punkt: hit.point };
        let best = hit ? hit.w : null, bq = Infinity; if (!best) for (const w of wr.list) { if (!w.type.riesig || w.dead) continue; const oc = w.c.clone().sub(o), t = oc.dot(dir); if (t < 0 || t > BERGUNG.such + w.r) continue; const quer = Math.sqrt(Math.max(0, oc.lengthSq() - t * t)) - w.r; if (quer < t * BERGUNG.kegel && quer / t < bq) { bq = quer / t; best = w; } }
        if (!best) { const A = this.G.asteroiden, h = A && !A.amBoden && A.nah.length ? A.strahl(o, dir, BERGUNG.such, 1.5) : null; if (!h) return null; const zuGross = h.x.r > BERGUNG.steinGroesse, b = zuGross ? null : A.naechster(h.x, o, q => q.auf.dot(o.clone().sub(q.mitte)) > 0.5);
            return { w: { type: { name: 'Asteroid ' + h.x.a.name } }, x: h.x, b, zuGross, art: 'bohrer', d: b ? Math.max(0, b.mitte.distanceTo(o) - b.r) : h.d, punkt: h.p }; }
        return best ? { w: best, art: 'harpune', d: d(best), punkt: hit ? hit.point : best.c.clone().addScaledVector(o.clone().sub(best.c).normalize(), best.r) } : null;
    }
    update(dt, an) {
        const G = this.G, F = G.flight, d = F.def, W = G.bord.modell(F.model); if (!W) { G.wrecks.beam(an, F.nozzle.clone().applyMatrix4(F.holder.matrixWorld), G.camera.position, F.fwd, d.laserRange, d.laser, dt); return; }
        if (W !== this.W) this.anbauen(W); W.updateWorldMatrix(true, false); const B = d.bergung, auge = F.seat.clone().applyMatrix4(F.holder.matrixWorld), Z = this.ziel = this.zielen(auge, F.fwd);
        this.harpune(dt, an, Z, this.welt(B.muendung)); this.bohren(dt, an, Z, this.welt(B.bohrer));
        // Laser: nur, wenn nichts Großes vor dem Bug liegt und kein anderes Werkzeug arbeitet
        const laser = an && this.zustand === 'bereit' && !this.bohr && (!Z || Z.art === 'laser'); this.offen += Math.max(-dt / 0.4, Math.min(dt / 0.25, (laser ? 1 : 0) - this.offen)); G.wrecks.beam(laser, this.welt(B.hand), auge, F.fwd, d.laserRange, d.laser, dt); this.laser = laser;
        this.zeigen(dt, B);
    }
    hinweis(id, t, zeit = 5000) { this.G.tools.hinweis(id, t, zeit); }
    // ---------- Harpune im Schwanz ----------
    harpune(dt, an, Z, muendung) {
        const G = this.G, wr = G.wrecks;
        if (this.zustand === 'bereit' && an && Z && Z.art === 'harpune' && !this.bohr) {
            if (Z.d > BERGUNG.harpWeit) this.hinweis('s8harpWeit', `Harpune: noch ${Math.ceil(Z.d - BERGUNG.harpWeit)} m näher an den ${Z.w.type.name}`);
            else { const s = wr.naechstesStueck(Z.w, Z.punkt); if (s) { this.anker = { w: Z.w, stueck: s, lokal: s.worldToLocal(new THREE.Box3().setFromObject(s).getCenter(V())), basis: s.position.clone() }; this.p.copy(muendung); this.zustand = 'flug'; this.spannung = 0; G.sound.tone(130, 0.24, 'sawtooth', 0.1, 0.5, 0); G.sound.tone(70, 0.34, 'sine', 0.13, 1, 0); this.hinweis('s8harp', 'Harpune sitzt gleich: rechte Maustaste halten, bis das Stück abreißt', 20000); } } }
        const a = this.anker, weg = a && (a.w.dead || a.stueck.parent !== a.w.mesh); if (weg) { this.anker = null; this.spannung = 0; this.zustand = 'zurueck'; }
        if (this.zustand === 'flug') { const z = a.stueck.localToWorld(a.lokal.clone()), l = z.distanceTo(this.p), s = BERGUNG.harpTempo * dt; if (l <= s) { this.p.copy(z); this.zustand = 'fest'; this.ruhe = 0; G.sound.tone(120, 0.16, 'square', 0.09, 0.6, 0); for (let k = 0; k < 16; k++) wr.spark(z, 7); } else this.p.lerp(z, s / l); }
        else if (this.zustand === 'fest') {
            a.stueck.localToWorld(this.p.copy(a.lokal));
            if (muendung.distanceTo(this.p) > (BERGUNG.harpWeit + a.w.r) * HARPUNE.reissen) this.loesen('Seil gerissen – du warst zu weit weg');
            else if (an) { this.ruhe = 0; this.spannung = Math.min(1, this.spannung + dt * BERGUNG.harpKraft / HARPUNE.zugZeit); this.wackeln(this.spannung, muendung); if (Math.random() < 0.4 + this.spannung * 0.5) wr.spark(this.p, 4 + this.spannung * 6);
                this.knarzT -= dt; if (this.knarzT <= 0) { this.knarzT = 0.26; G.sound.tone(50 + this.spannung * 90, 0.24, 'sawtooth', 0.045, 1.3, 0); }
                if (this.spannung >= 1) { this.wackeln(0); this.anker = null; this.spannung = 0; this.zustand = 'zurueck'; wr.stueckAb(a.w, a.stueck); } }
            else { this.spannung = Math.max(0, this.spannung - dt * HARPUNE.nachlassen); this.wackeln(this.spannung, muendung); this.ruhe += dt; if (this.ruhe > BERGUNG.locker) this.loesen(); }
        }
        else if (this.zustand === 'zurueck') { const l = muendung.distanceTo(this.p), s = BERGUNG.rueck * dt; if (l <= s) { this.zustand = 'bereit'; G.sound.tone(480, 0.07, 'square', 0.05, 1, 0); } else this.p.lerp(muendung, s / l); }
    }
    loesen(text) { if (text) this.G.ui.flash(text); if (this.anker) this.wackeln(0); this.anker = null; this.spannung = 0; this.zustand = 'zurueck'; }
    wackeln(s, zu) { const a = this.anker; a.stueck.position.copy(a.basis); if (s > 0) a.stueck.position.addScaledVector(a.w.mesh.worldToLocal(zu.clone()).sub(a.basis).normalize(), s * 0.35).add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(s * 0.06)); }
    // ---------- Bohrer am linken Arm ----------
    // Nimmt sich den nächsten Erzbrocken, der zum Schiff zeigt. Das Erz fliegt in den Laderaum
    bohren(dt, an, Z, hand) {
        const G = this.G, A = G.asteroiden; this.aktiv = false; let b = this.bohr; if (b && !A.steht(b)) { b = this.bohr = null; this.fort = 0; }
        if (an && this.zustand === 'bereit' && (b || (Z && Z.art === 'bohrer'))) {
            if (!b && Z.zuGross) this.hinweis('s8bohrGross', `${Z.w.type.name} ist zu groß für den Bohrer am Arm – der schafft kleine Asteroiden`);
            else if (!b && !Z.b) this.hinweis('s8bohrLeer', `${Z.w.type.name}: auf dieser Seite ist kein Erz mehr, flieg herum`);
            else if (G.erzladung.platz() <= 0) { this.bohr = null; this.fort = 0; this.hinweis('s8bohrVoll', 'Laderaum voll – ab zur Station'); }
            else { b = b || Z.b; const dir = b.mitte.clone().sub(hand), nah = Math.max(0, dir.length() - b.r * 0.6); dir.normalize();
                if (nah <= BERGUNG.bohrWeit) {
                    if (!this.bohr) this.fort = 0; this.bohr = b; this.kontakt = this.W.worldToLocal(hand.clone().addScaledVector(dir, Math.max(0.6, nah)));
                    if (this.vor > 0.9) { this.aktiv = true; this.fort += dt * BERGUNG.bohrKraft / BOHR.zeit; A.heiss(b, Math.min(1, this.fort)); const p = hand.clone().addScaledVector(dir, nah); for (let k = 0; k < 2; k++) G.wrecks.spark(p, 4); this.knirschT -= dt; if (this.knirschT <= 0) { this.knirschT = 0.1; G.sound.tone(60 + Math.random() * 50, 0.16, 'sawtooth', 0.045, 0.8, 0); } }
                    if (this.fort >= 1) { this.bohr = null; this.fort = 0; G.bohrer.loesen(b); }
                } else { this.bohr = null; this.fort = 0; this.hinweis('s8bohrNah', `Bohrer: noch ${Math.max(1, Math.ceil(nah - BERGUNG.bohrWeit))} m näher an den Erzbrocken`); } }
        } else if (!an) this.bohr = null;
        const soll = this.bohr ? 1 : 0; this.vor += Math.max(-dt / 0.7, Math.min(dt / 0.4, soll - this.vor));
    }
    // ---------- Teile am Modell bewegen ----------
    zeigen(dt, B) {
        const T = this.teile, k = weich(this.offen) * 0.5; if (T.SCHERE_A) T.SCHERE_A.o.rotation.y = -k; if (T.SCHERE_B) T.SCHERE_B.o.rotation.y = k;
        this.dreh += dt * (this.aktiv ? 26 : this.vor > 0 ? 12 : 0); const st = this.stange; st.visible = this.vor > 0.02 && !!T.BOHRER;
        if (T.BOHRER) { const o = T.BOHRER.o, r = T.BOHRER.p; o.position.copy(r); o.quaternion.copy(EINS);
            if (this.vor > 0 && this.kontakt) { const ri = this.kontakt.clone().sub(r), l = ri.length(), e = weich(this.vor); ri.divideScalar(l || 1); _q.setFromUnitVectors(VOR, ri); o.quaternion.slerp(_q, e); o.position.addScaledVector(ri, Math.max(0, l - BERGUNG.bohrLang + this.fort * 0.7) * e);
                const w = o.position.distanceTo(r) + 0.05; st.position.copy(r); st.quaternion.copy(o.quaternion); st.children[0].scale.set(0.52, 0.52, w * 0.55); st.children[1].scale.set(0.36, 0.36, w); }
            o.rotateZ(this.dreh); }
        const S = T.SPEER, da = this.zustand !== 'bereit'; this.seil.visible = da;
        if (S) { S.o.position.copy(S.p); S.o.quaternion.copy(S.q); if (da) { const m = V(...B.muendung), p = this.W.worldToLocal(this.p.clone()), ri = p.clone().sub(m), l = ri.length(); if (l > 0.5) { ri.divideScalar(l); S.o.quaternion.setFromUnitVectors(V(0, -Math.sin(B.neig), Math.cos(B.neig)), ri); S.o.position.copy(p).addScaledVector(ri, -2); this.seilBauen(this.welt(B.muendung), this.W.localToWorld(S.o.position.clone())); } } }
    }
    seilBauen(a, b) {
        const d = a.distanceTo(b), locker = this.fest ? 1 - this.spannung : 0.4, runter = V(0, -1, 0).applyQuaternion(this.G.flight.holder.quaternion), m = a.clone().lerp(b, 0.5).addScaledVector(runter, d * 0.06 * locker);
        this.seil.geometry.dispose(); this.seil.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 20, 0.06 + this.spannung * 0.02, 6, false);
    }
    // jedes Bild: Solange niemand mit den Werkzeugen fliegt, ist alles eingefahren
    wachen() { const F = this.G.flight, def = F && F.def; if (this.laeuft && !(this.G.flying && !F.landung && def && def.bergung)) this.reset(); }
    // Anzeige oben am Bildschirm: Text, Unterzeile und Balken (0 bis 1); null = nichts vor dem Bug
    anzeige() {
        const a = this.anker, b = this.bohr, Z = this.ziel, rest = w => { const n = w.stuecke ? w.stuecke.length - w.weg.size : 0; return `noch ${n} ${n === 1 ? 'Stück' : 'Stücke'} am ${w.type.name}`; };
        if (a) return { titel: `${a.stueck.userData.name || 'Stück'} · Seil ${Math.round(this.spannung * 100)} %`, text: `Rechte Maustaste halten – ${rest(a.w)}`, wert: this.spannung };
        if (b) return { titel: `${ERZ[b.erz].name} · ${Math.round(this.fort * 100)} %`, text: `Rechte Maustaste halten – ${b.x.a.name}`, wert: Math.min(1, this.fort) };
        if (!Z || Z.art === 'laser' || Z.art === 'bohrer') return null; const weit = BERGUNG.harpWeit;
        return { titel: `${Z.w.type.name} · ${rest(Z.w).replace(/ am .*/, '')}`, text: Z.d > weit ? `Näher ran: ${Math.round(Z.d)} m, die Harpune reicht ${Math.round(weit)} m` : 'Rechte Maustaste: Harpune schießen', wert: null };
    }
}
