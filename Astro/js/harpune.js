// Astro räumt auf – Harpune (Teil 2, T2-6), für die Funksatelliten im Kern des Schrottfelds.
// Die Funksatelliten dort sind zu groß für Schneidlaser und Ladungen. Linksklick schießt den Speer ins Wrack, er hakt sich
// am nächsten Stück fest (Parabolantenne, Solarpaneel, Antennenturm, Radiator, zuletzt der Kern). Maustaste halten zieht am
// Seil: die Spannung steigt, das Stück ruckelt, Funken fliegen – bei voller Spannung reißt es ab und fliegt als Fundstück zu Astro.
// Loslassen lässt die Spannung langsam nach. Wer sich zu weit entfernt, reißt das Seil. Zustände: bereit → flug → fest → zurueck.
import * as THREE from '../three.module.min.js';
import { UP } from './data.js';
import { STROM } from './tools.js';
import { harpunenSpeer } from './werkzeug-modelle.js';
import { ladeWerkzeuge, bauSpeer } from './werkzeug-glb.js';

export const HARPUNE = { tempo: 90, zugZeit: 3, nachlassen: 0.35, rueck: 140, reissen: 1.4 };
const V = () => new THREE.Vector3();

export class Harpune {
    constructor(G) {
        this.G = G; this.zustand = 'bereit'; this.spannung = 0; this.vorher = false; this.anker = null; this.p = V(); this.v = V();
        this.speer = harpunenSpeer(); this.speer.scale.setScalar(2.6); this.speer.visible = false; G.scene.add(this.speer);
        ladeWerkzeuge().then(() => { const neu = bauSpeer(); if (neu) { neu.scale.setScalar(2.6); neu.visible = this.speer.visible; G.scene.remove(this.speer); G.scene.add(neu); this.speer = neu; } });          // Teil 10: Speer aus der Werkstatt
        this.seil = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8c79c, roughness: 0.85, metalness: 0.05 }));
        this.seil.visible = false; this.seil.frustumCulled = false; G.scene.add(this.seil);
    }
    get fest() { return this.zustand === 'fest'; }
    handSpeer(an) { const m = this.G.tools && this.G.tools.models.harp; if (m && m.userData.speer) m.userData.speer.visible = an; }
    reset() { if (this.anker) this.wackeln(0); this.zustand = 'bereit'; this.anker = null; this.spannung = 0; this.speer.visible = this.seil.visible = false; this.handSpeer(true); }
    loesen(text) { if (text) this.G.ui.flash(text); if (this.anker) this.wackeln(0); this.anker = null; this.spannung = 0; this.zustand = 'zurueck'; }
    schiessen(tip) {
        const G = this.G, st = G.state, lv = st.up.harp | 0, range = UP.harp.range[lv];
        G.strom(STROM.harpSchuss, 'harp'); this.ziel = G.wrecks.pick(G.camera.position, G.player.dir, range);
        this.p.copy(tip); this.v.copy(G.player.dir).multiplyScalar(HARPUNE.tempo); this.weg = 0; this.max = this.ziel ? this.ziel.t : range; this.zustand = 'flug'; this.handSpeer(false);
        G.sound.tone(160, 0.2, 'sawtooth', 0.08, 0.5, 0); G.sound.tone(90, 0.28, 'sine', 0.1, 1, 0);
    }
    treffen(h) {
        const G = this.G, w = h.w;
        if (w.type.gestein) { G.ui.flash(`${w.type.name}: Fels hält die Harpune nicht – nimm den Bohrer (Taste 9)`); for (let k = 0; k < 6; k++) G.wrecks.spark(h.point, 5); this.zustand = 'zurueck'; return; }
        if (!w.type.riesig) { G.ui.flash(`${w.type.name}: zu klein für die Harpune – das macht der Schneidlaser (Taste 5)`); for (let k = 0; k < 6; k++) G.wrecks.spark(h.point, 5); this.zustand = 'zurueck'; return; }
        const stueck = G.wrecks.naechstesStueck(w, h.point); if (!stueck) { this.zustand = 'zurueck'; return; }
        const p = new THREE.Box3().setFromObject(stueck).getCenter(V()).lerp(h.point, 0.3);
        this.anker = { w, stueck, lokal: stueck.worldToLocal(p.clone()), basis: stueck.position.clone() };
        this.p.copy(p); this.zustand = 'fest'; this.spannung = 0; G.sound.tone(140, 0.15, 'square', 0.08, 0.6, 0); for (let k = 0; k < 14; k++) G.wrecks.spark(p, 6);
        G.tools.hinweis('harpZug', `Harpune sitzt im ${stueck.userData.name || 'Wrack'} – Maustaste halten und ziehen, bis es abreißt`, 15000);
    }
    // Stück ruckelt zur Seite des Seils (in den Koordinaten des Wracks)
    wackeln(s) {
        const a = this.anker; if (!a) return; if (s <= 0) { a.stueck.position.copy(a.basis); return; }
        const zu = a.w.mesh.worldToLocal(this.G.camera.position.clone()).sub(a.basis).normalize();
        a.stueck.position.copy(a.basis).addScaledVector(zu, s * 0.35).add(V().set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(s * 0.06));
    }
    abreissen() { const G = this.G, a = this.anker; a.stueck.position.copy(a.basis); this.anker = null; this.spannung = 0; this.zustand = 'zurueck'; G.wrecks.stueckAb(a.w, a.stueck); }
    seilBauen(a, b) {
        const d = a.distanceTo(b), locker = this.fest ? 1 - this.spannung : 0.5, runter = V().set(0, -1, 0).applyQuaternion(this.G.camera.quaternion);
        const mitte = a.clone().lerp(b, 0.5).addScaledVector(runter, d * 0.09 * locker);
        this.seil.geometry.dispose(); this.seil.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.clone(), mitte, b.clone()), 20, 0.03 + this.spannung * 0.012, 5, false);
    }
    update(dt) {
        const G = this.G, st = G.state, lv = (st && st.up.harp) | 0;
        const darf = lv > 0 && G.tools && G.tools.cur === 'harp' && G.playing && !G.inside && !G.flying && G.wrecks;
        if (!darf) { if (this.zustand !== 'bereit' || this.speer.visible) this.reset(); this.vorher = false; return; }
        if (!dt) return;
        const down = !!G.mouse.l, druck = down && !this.vorher, tip = G.tools.tipWorld(V()), range = UP.harp.range[lv], leer = G.akkuLeer(); this.vorher = down;
        if (this.zustand === 'bereit') {
            if (druck) { if (leer) G.tools.hinweis('leer', 'Anzug-Akku leer – nur der Kescher geht noch. Taste N: Notruf', 4000); else this.schiessen(tip); }
        } else if (this.zustand === 'flug') {
            this.p.addScaledVector(this.v, dt); this.weg += HARPUNE.tempo * dt;
            if (this.weg >= this.max) { const h = this.ziel; if (h && !h.w.dead && G.wrecks.list.includes(h.w)) this.treffen(h); else this.zustand = 'zurueck'; }
        } else if (this.zustand === 'fest') {
            const a = this.anker;
            if (!a || a.w.dead || a.stueck.parent !== a.w.mesh) this.loesen();
            else {
                a.stueck.localToWorld(this.p.copy(a.lokal));
                if (G.camera.position.distanceTo(this.p) > range * HARPUNE.reissen) this.loesen('Seil gerissen – du warst zu weit weg');
                else if (down && !leer) {
                    this.spannung = Math.min(1, this.spannung + dt * UP.harp.vals[lv] / HARPUNE.zugZeit); G.strom(STROM.harp * dt, 'harp'); this.wackeln(this.spannung);
                    if (Math.random() < 0.3 + this.spannung * 0.5) G.wrecks.spark(this.p, 3 + this.spannung * 5);
                    this.knarzT = (this.knarzT || 0) - dt; if (this.knarzT <= 0) { this.knarzT = 0.32; G.sound.tone(60 + this.spannung * 110, 0.22, 'sawtooth', 0.035, 1.3, 0); }
                    if (this.spannung >= 1) this.abreissen();
                } else { if (down && leer) G.tools.hinweis('leer', 'Anzug-Akku leer – die Seilwinde zieht nicht mehr. Taste N: Notruf', 4000); this.spannung = Math.max(0, this.spannung - dt * HARPUNE.nachlassen); this.wackeln(this.spannung); }
            }
        }
        if (this.zustand === 'zurueck') {
            const d = tip.clone().sub(this.p), l = d.length(), s = HARPUNE.rueck * dt;
            if (l <= s) { this.zustand = 'bereit'; this.handSpeer(true); G.sound.tone(520, 0.06, 'square', 0.04, 1, 0); } else this.p.addScaledVector(d, s / l);
        }
        // Speer und Seil zeigen
        const sicht = this.zustand !== 'bereit'; this.speer.visible = this.seil.visible = sicht;
        if (sicht) { const vor = this.zustand === 'flug' ? this.v.clone() : this.p.clone().sub(tip); this.speer.position.copy(this.p); if (vor.lengthSq() > 1e-6) this.speer.lookAt(this.p.clone().sub(vor)); this.seilBauen(tip, this.p); }
    }
}
