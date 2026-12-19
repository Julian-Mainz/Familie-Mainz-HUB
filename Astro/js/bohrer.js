// Astro räumt auf – Bohrer und Schürfdrohnen (Teil 2, T2-8, Mondorbit).
// Mondbrocken sind zu hart für Laser und Ladungen und halten keine Harpune. Auf ihnen sitzen helle Gesteinsadern mit Helium-Kristallen.
// Bohrer (Taste 9): nah ran, auf eine Ader zielen, Maustaste halten – bei 100 % bricht sie heraus und fliegt als Fundstück zu Astro.
// Wer zwischendurch auf eine andere Ader zielt, fängt dort von vorn an. Der Kern des Brockens kommt zuletzt.
// Schürfdrohnen (Automatik bei Werner): fliegen vom Hangartor zu Brocken in freigeschalteten Sektoren, bohren 45 s je Ader und liefern selbst ab.
import * as THREE from '../three.module.min.js';
import { UP } from './data.js';
import { STROM } from './tools.js';
import { DOCK } from './station.js';
import { drohnenModell } from './wartung.js';

export const BOHR = { zeit: 4, drohneZeit: 45, drohneTempo: 26 };
const V = () => new THREE.Vector3(), fmt = n => Math.round(n).toLocaleString('de-DE');

export class Bohrer {
    constructor(G) { this.G = G; this.ziel = null; this.fort = 0; this.aktiv = false; this.ray = new THREE.Raycaster(); this.knirschT = 0; }
    update(dt) {
        const G = this.G, st = G.state, lv = (st && st.up.bohr) | 0, m = G.tools && G.tools.models.bohr;
        const darf = lv > 0 && G.tools && G.tools.cur === 'bohr' && G.playing && !G.inside && !G.flying && G.wrecks;
        this.aktiv = false;
        if (!darf) { this.ziel = null; this.fort = 0; return; }
        if (!dt) return;
        if (G.mouse.l) {
            if (G.akkuLeer()) G.tools.hinweis('leer', 'Anzug-Akku leer – nur der Kescher geht noch. Taste N: Notruf', 4000);
            else {
                const range = UP.bohr.range[lv], hit = G.wrecks.pick(G.camera.position, G.player.dir, range);
                if (hit && hit.w.type.gestein) {
                    // genauer Punkt auf dem Fels unter dem Fadenkreuz
                    this.ray.set(G.camera.position, G.player.dir); this.ray.far = range + 2; const genau = this.ray.intersectObject(hit.w.mesh, true)[0], p = genau ? genau.point : hit.point;
                    if (!genau || genau.distance <= range) {
                        const s = G.wrecks.naechstesStueck(hit.w, p);
                        if (s) { if (!this.ziel || this.ziel.s !== s) { this.ziel = { w: hit.w, s }; this.fort = 0; }
                            G.strom(STROM.bohr * dt); this.fort += dt * UP.bohr.vals[lv] / BOHR.zeit; this.aktiv = true; this.punkt = p;
                            if (Math.random() < 0.6) G.wrecks.spark(p, 2.5); this.knirschT -= dt; if (this.knirschT <= 0) { this.knirschT = 0.12; G.sound.tone(90 + Math.random() * 60, 0.14, 'sawtooth', 0.03, 0.8, 0); }
                            if (this.fort >= 1) { const z = this.ziel; this.ziel = null; this.fort = 0; G.wrecks.stueckAb(z.w, z.s); } }
                    } else G.tools.hinweis('bohrNah', 'Näher ran – der Bohrer reicht nur ein paar Meter', 5000);
                } else if (hit) G.tools.hinweis('bohrNur', `${hit.w.type.name}: der Bohrer ist für Mondbrocken – hier hilft der Schneidlaser`, 6000);
                else G.tools.hinweis('bohrNah', 'Nah an einen Mondbrocken heran und auf eine helle Ader zielen', 6000);
            }
        }
        if (!this.aktiv && this.fort > 0) this.fort = Math.max(0, this.fort - dt * 0.05);   // die Bohrung bleibt, solange man nicht zu lange absetzt
        if (m && m.userData.kopf) m.userData.kopf.rotation.z += dt * (this.aktiv ? 45 : 0);
    }
}

export class Schuerfdrohnen {
    constructor(G) { this.G = G; this.drohnen = []; this.t = 0; }
    ziele(d) {
        const G = this.G, st = G.state, belegt = new Set(this.drohnen.filter(x => x !== d && x.ziel).map(x => x.ziel.s)); let best = null, bd = Infinity;
        for (const w of G.wrecks.list) { if (!w.type.gestein || w.dead || w.sec >= (st.unlocked || 1)) continue;
            const rest = w.stuecke.filter((s, k) => !w.weg.has(k) && !belegt.has(s)), wahl = rest.filter(s => !s.userData.kern).length ? rest.filter(s => !s.userData.kern) : (w.stuecke.length - w.weg.size === 1 ? rest : []);
            for (const s of wahl) { const c = new THREE.Box3().setFromObject(s).getCenter(V()), dd = c.distanceTo(d.m.position); if (dd < bd) { bd = dd; best = { w, s, p: c.clone().add(c.clone().sub(w.c).normalize().multiplyScalar(2.2)) }; } } }
        return best;
    }
    update(dt) {
        const G = this.G, st = G.state, n = st && st.betrieb ? UP.schuerf.vals[st.up.schuerf | 0] || 0 : 0;
        while (this.drohnen.length < n) { const m = drohnenModell(); m.children[0].material.color.setHex(0xd9a441); /* gelb: Schürfdrohne */ G.scene.add(m); m.position.copy(DOCK); this.drohnen.push({ m, ziel: null, fort: 0 }); }
        while (this.drohnen.length > n) G.scene.remove(this.drohnen.pop().m);
        if (!dt || !G.wrecks) return; this.t += dt;
        this.drohnen.forEach((d, k) => {
            if (d.ziel && (d.ziel.w.dead || d.ziel.s.parent !== d.ziel.w.mesh)) { d.ziel = null; d.fort = 0; }
            if (!d.ziel) { d.suchT = (d.suchT || 0) - dt; if (d.suchT <= 0) { d.suchT = 2; d.ziel = this.ziele(d); d.fort = 0; } }
            const ziel = d.ziel ? d.ziel.p : DOCK.clone().add(V().set(-6 + k * 3, -4 + Math.sin(this.t + k) * 0.3, 3)), weg = ziel.clone().sub(d.m.position), l = weg.length(), s = BOHR.drohneTempo * dt;
            if (l > 0.05) { d.m.position.addScaledVector(weg, Math.min(1, s / l)); d.m.lookAt(d.ziel && l < 1 ? d.ziel.w.c : ziel); }
            if (d.ziel && l < 1) { d.fort += dt / BOHR.drohneZeit; if (Math.random() < dt * 6) G.wrecks.spark(d.m.position.clone().lerp(d.ziel.w.c, 0.25), 2);
                if (d.fort >= 1) { const z = d.ziel; d.ziel = null; d.fort = 0; G.wrecks.stueckAb(z.w, z.s, { still: true, drohne: wert => this.abliefern(wert) }); } }
        });
    }
    abliefern(wert) {
        const G = this.G, st = G.state, v0 = Math.floor(wert * UP.rec.vals[st.up.rec]), v = G.raffinerie ? G.raffinerie(v0) : v0;
        st.credits += v; st.stat.earned += v; st.stat.schuerf = (st.stat.schuerf || 0) + 1; G.ui.ereignis && G.ui.ereignis(`Schürfdrohne: Mondgestein + ${fmt(v)} ★`, 'ok');
    }
}
