// Astro räumt auf – Fundstücke, die frei im All treiben, bis man sie einholt:
//   Netzpaket  – von der Netzgranate gebündelter Schrott (Saugi, Traktorstrahl oder Kescher holen es ein)
//   Segment    – vom Schneidlaser abgetrenntes Wrackteil (Traktorstrahl oder Kescher; das Schiff greift es im Vorbeiflug)
// Fundstücke stehen im Spielstand („funde“), damit nichts verloren geht.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { UP } from './data.js';
import { pbr } from './gfx.js';
import { mats as wmats } from './werkzeug-modelle.js';
import { truemmerTeil, segmentForm, vorlage, truemmerMats } from './truemmer.js';

const V = () => new THREE.Vector3();
const fmt = n => Math.floor(n).toLocaleString('de-DE');

export class Funde {
    constructor(G) {
        this.G = G; this.list = []; this.hinweisT = 0;
        const W = wmats();
        this.M = { netz: new THREE.MeshBasicMaterial({ color: 0x2ee6c5, wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
            kern: pbr('metall', { repeat: 1, color: 0x7d8590 }), rost: pbr('w-rost', { repeat: 1, color: 0xffffff }), weiss: pbr('wrack', { repeat: 1, ao: true, color: 0xeeeef0 }),
            orange: pbr('wrack', { repeat: 1, ao: true, color: 0xe08a34 }), dunkel: pbr('metall', { repeat: 1.5, color: 0x2a2e34 }), bake: W.gruen, seil: new THREE.MeshStandardMaterial({ color: 0x1f9c86, emissive: 0x2ee6c5, emissiveIntensity: 0.3, roughness: 0.6 }) };
        this.geo = { netz: new THREE.IcosahedronGeometry(1, 1), kern: new THREE.DodecahedronGeometry(0.7, 0) };
    }
    // ---------- Anlegen ----------
    paket(pos, n, teile, wert, gold, sorten) {
        const g = new THREE.Group(), s = Math.min(2.6, 0.7 + Math.cbrt(n) * 0.28);
        if (vorlage('klumpen_a') && vorlage('netz')) this.ballen(g); else { g.add(new THREE.Mesh(this.geo.netz, this.M.netz)); const k = new THREE.Mesh(this.geo.kern, this.M.kern); k.scale.setScalar(0.85); g.add(k);
        for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.35), i % 2 ? this.M.rost : this.M.weiss); b.position.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.8); b.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(b); } }
        g.scale.setScalar(s); g.position.copy(pos); this.G.scene.add(g);
        const f = { art: 'paket', mesh: g, p: g.position, v: V(), spin: V().set(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(0.6), n, teile, wert, gold, r: s, sorten: Array.isArray(sorten) ? sorten.slice(0, 6) : null };
        this.list.push(f); return f;
    }
    // Teil 11: gepresster Schrott im geknoteten Netz (gleiche Formen wie im Trümmerfeld)
    ballen(g) {
        const netz = new THREE.Mesh(vorlage('netz')[0][0][0], this.M.seil); netz.castShadow = true; g.add(netz);
        const mat = this.M.ballen || (this.M.ballen = Object.assign(truemmerMats().w_lack.clone(), { name: 'ballen', metalness: 0.3 }));
        const teil = (n, s, p) => { const m = new THREE.Mesh(vorlage(n)[0][0][0], mat); m.scale.setScalar(s); m.position.copy(p); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); m.castShadow = m.receiveShadow = true; g.add(m); };
        const E = [[0.4, 0.12, 0.1], [-0.38, 0.16, 0.18], [0.02, -0.46, 0.05], [0, 0.1, -0.44]];      // vier Ballen füllen das Netz
        E.forEach((e, i) => teil('klumpen_' + 'abcd'[i], 1.05 + Math.random() * 0.12, V().fromArray(e)));
        for (const n of ['blech_a', 'ventil', 'minisat', 'kabel_b']) teil(n, 0.42, V().set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.6));
    }
    segment(pos, wert, typ, groesse, weg, eigen) {
        const M = this.M, r = groesse; let g = eigen, bake = null;
        if (!g) { g = new THREE.Group(); const neu = truemmerTeil(segmentForm(typ), [0, 28, 90]);
        if (neu) { neu.scale.setScalar(r); g.add(neu); bake = this.bakeNeu(g, r); }
        else { const form = ['platte', 'rohr', 'block'][Math.floor(Math.random() * 3)];
        const haut = typ === 'tank' || typ === 'stufe' ? M.orange : M.weiss;
        if (form === 'platte') { g.add(new THREE.Mesh(new RoundedBoxGeometry(r * 1.6, r * 0.25, r * 1.1, 2, r * 0.06), haut)); const t = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.12, r * 0.15), M.dunkel); t.position.y = -r * 0.18; g.add(t); }
        else if (form === 'rohr') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 1.6, 20, 1, true), haut)); const i = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, r * 1.6, 20, 1, true), M.dunkel); i.material.side = THREE.BackSide; g.add(i); }
        else { g.add(new THREE.Mesh(new RoundedBoxGeometry(r, r * 0.8, r * 0.9, 2, r * 0.08), M.dunkel)); const p = new THREE.Mesh(new THREE.BoxGeometry(r * 1.02, r * 0.3, r * 0.92), haut); p.position.y = r * 0.25; g.add(p); }
        g.children.forEach(c => { c.castShadow = c.receiveShadow = true; });
        bake = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 10, 8), M.bake); bake.position.y = r * 0.5; g.add(bake); }   // Bergungsbake
        g.position.copy(pos); g.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.G.scene.add(g); }
        const f = { art: 'seg', mesh: g, p: g.position, v: weg ? weg.clone() : V(), spin: V().set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(0.8), wert, typ, r, bake };
        this.list.push(f); return f;
    }
    // Bergungsbake: kleiner Sender auf dem Bruchstück, nur die Lampe blinkt
    bakeNeu(g, r) {
        const b = truemmerTeil('bake'), s = Math.max(1, r); b.scale.setScalar(s); b.position.set(0.06 * r, 0.1 * r, 0.02 * r); b.rotation.z = -Math.PI / 2; g.add(b);
        const lampe = b.children.find(c => c.material.name === 'leucht_tuerkis'); return lampe;
    }
    // ---------- Einholen ----------
    // Werkzeuge fragen: welche Fundstücke liegen im Kegel / auf dem Strahl / in Griffweite?
    imKegel(o, dir, range, cosA, arten) { return this.list.filter(f => !f.zug && !f.getragen && arten.includes(f.art) && (() => { const d = f.p.clone().sub(o), l = d.length(); return l - f.r < range && (l < f.r || d.dot(dir) / l >= cosA); })()); }
    aufStrahl(o, dir, range, rad, arten) { return this.list.filter(f => { if (f.zug || f.getragen || !arten.includes(f.art)) return false; const d = f.p.clone().sub(o), t = d.dot(dir); if (t < -f.r || t > range + f.r) return false; return d.lengthSq() - t * t < (rad + f.r) * (rad + f.r); }); }
    ziehen(f, dauer) { if (f.zug || f.getragen) return false; if (f.drohne) { f.drohne.fund = null; f.drohne.st = 'heim'; f.drohne = null; }   /* Astro ist schneller als der Greifer */ if (f.art === 'paket' && this.raum() <= 0) { this.hinweis(this.G.flying ? 'Laderaum voll – das Paket wartet hier' : 'Rucksack voll – das Paket wartet hier'); return false; } f.zug = { t: 0, von: f.p.clone(), dur: dauer || Math.min(1.6, 0.4 + f.p.distanceTo(this.G.camera.position) / 30) }; this.G.sound.tone(f.art === 'seg' ? 220 : 330, 0.12, 'sine', 0.05, 1.5, 0); return true; }
    raum() { const G = this.G, st = G.state; return G.flying ? Math.max(0, Math.floor(G.flight.cap - G.flight.belegt)) : G.cap() - st.bag.n; }
    einsammeln(f) {
        const G = this.G, st = G.state;
        if (f.art === 'seg') {
            const v0 = Math.floor(f.wert * UP.rec.vals[st.up.rec]), v = this.G.raffinerie ? this.G.raffinerie(v0) : v0; st.credits += v; st.stat.earned += v; st.stat.segmente = (st.stat.segmente || 0) + 1;
            G.ui.flash(`${f.typ === 'funksat' ? 'Satellitenteil' : 'Wracksegment'} geborgen: + ${fmt(v)} ★`, true); G.sound.cash(); if (f.grund) G.absturz.geholt(f); this.weg(f); return true;
        }
        const raum = this.raum(); if (raum <= 0) { f.p.copy(f.zug.von); f.zug = null; this.hinweis(G.flying ? 'Laderaum voll – das Paket wartet hier' : 'Rucksack voll – das Paket wartet hier'); return false; }
        const n = Math.min(raum, f.n), anteil = n / f.n, teile = Math.round(f.teile * anteil), wert = f.wert * anteil, gold = Math.round(f.gold * anteil);
        const ziel = G.flying ? (st.cargo || (st.cargo = { n: 0, value: 0 })) : st.bag;
        if (!G.flying) { const bk = st.bag.k || (st.bag.k = [0, 0, 0, 0, 0, 0]); if (f.sorten) { const sum = f.sorten.reduce((a, b) => a + b, 0) || 1; let rest = n; f.sorten.forEach((x, i) => { const z = i === f.sorten.length - 1 ? 0 : Math.round(n * x / sum); bk[i] += z; rest -= z; f.sorten[i] -= Math.min(x, z); }); bk[5] += Math.max(0, rest); } else bk[5] += n; }
        ziel.n += n; ziel.value += wert; st.total += teile; st.stat.caught += n; st.stat.gold += gold; st.stat.pakete = (st.stat.pakete || 0) + 1;
        G.sound.pop(gold > 0); G.onCatch(n); G.ui.flash(`Netzpaket eingeholt: ${fmt(n)} Teile`, true);
        if (n < f.n) { f.n -= n; f.teile -= teile; f.wert -= wert; f.gold -= gold; f.p.copy(f.zug.von); f.zug = null; f.v.set(0, 0, 0); this.hinweis('Voll – der Rest des Pakets treibt weiter'); return true; }
        this.weg(f); return true;
    }
    weg(f) { this.G.scene.remove(f.mesh); f.mesh.traverse(o => { if (o.geometry && o.geometry !== this.geo.netz && o.geometry !== this.geo.kern && !o.geometry.userData.fest) o.geometry.dispose(); }); this.list.splice(this.list.indexOf(f), 1); }
    hinweis(t) { if (performance.now() - this.hinweisT > 3000) { this.hinweisT = performance.now(); this.G.ui.flash(t); } }
    // Schiff: alles in Greifweite (Rumpf + 10 m) und im Saugkegel wird eingeholt
    schiff(noz, fwd, saugt, def) {
        const R = (this.G.flight.radius || 6) + 10 + ((this.G.flight.def && this.G.flight.def.greif) || 0);   // Greifarme am Eigenbau greifen weiter
        for (const f of [...this.list]) { if (f.zug || f.getragen) continue; const d = f.p.distanceTo(noz); if (d - f.r < R || (saugt && d < def.range && f.p.clone().sub(noz).normalize().dot(fwd) > Math.cos(def.cone))) this.ziehen(f, 0.8); }
    }
    // ---------- Jedes Bild ----------
    update(dt) {
        const G = this.G, ziel = G.flying && G.flight.nozzle ? G.flight.nozzle.clone().applyMatrix4(G.flight.holder.matrixWorld) : G.tools.tipWorld(V()), t = performance.now() / 1000;
        for (const f of [...this.list]) {
            if (!f.grund) { f.mesh.rotation.x += f.spin.x * dt; f.mesh.rotation.y += f.spin.y * dt; f.mesh.rotation.z += f.spin.z * dt; }
            if (f.bake) f.bake.visible = (t * 2 + f.r) % 1 < 0.2;
            if (f.zug) { f.zug.t += dt / f.zug.dur; const e = Math.min(1, f.zug.t), k = e * e; f.p.copy(f.zug.von).lerp(ziel, k); f.mesh.scale.setScalar((f.art === 'paket' ? f.r : 1) * (1 - k * 0.8)); if (e >= 1) { if (!this.einsammeln(f)) f.mesh.scale.setScalar(f.art === 'paket' ? f.r : 1); } continue; }
            if (f.getragen) continue; if (f.grund) { G.absturz.fallen(f, dt); continue; }              // auf dem Planeten fällt es zu Boden (js/absturz.js)
            if (f.v.lengthSq() > 1e-4) { f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(Math.exp(-dt * 0.6)); }
        }
    }
    // ---------- Spielstand ----------
    // Was an der Absturzstelle liegt, merkt sich js/absturz.js selbst
    speichern() { return this.list.filter(f => !f.grund).map(f => f.art === 'paket' ? { a: 'paket', p: f.p.toArray().map(x => Math.round(x * 10) / 10), n: f.n, t: f.teile, w: Math.round(f.wert), g: f.gold, k: f.sorten } : { a: 'seg', p: f.p.toArray().map(x => Math.round(x * 10) / 10), w: Math.round(f.wert), typ: f.typ, r: Math.round(f.r * 100) / 100 }); }
    laden(arr) {
        this.list.slice().forEach(f => this.weg(f));
        (Array.isArray(arr) ? arr : []).forEach(o => { const p = V().fromArray(o.p || [0, 0, 0]); if (o.a === 'paket') this.paket(p, o.n | 0, o.t | 0, +o.w || 0, o.g | 0, o.k); else if (o.a === 'seg') this.segment(p, +o.w || 0, o.typ, +o.r || 1.5); });
    }
}
