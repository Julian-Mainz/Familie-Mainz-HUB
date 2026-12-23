// Astro räumt auf – Drohnen nach Konzeptbild 26. Drei Typen mit eigener Aufgabe:
//   D-01 „Sammler“  – kompakte Sammeldrohne: fliegt in ihre Zone (Einteilung bei Hank), sammelt Kleinschrott, bringt ihn zum Recycler (arbeitet auch offline)
//   D-02 „Greifer“  – schwere Bergungsdrohne: holt Wracksegmente und Netzpakete selbstständig zur Station
//   D-03 „Scout“    – Sensordrohne: kreist über dem Einsatzgebiet, markiert Goldbolzen und spürt Sternsplitter auf
import * as THREE from '../three.module.min.js';
import { KINDS, UP } from './data.js';
import { MOND } from './daten/gebiete.js';
import { drohnenZone, drohnenRate, drohnenEinsatz } from './daten/schrott.js';
import { pbr } from './gfx.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let MAT = null;
function mats() {
    if (MAT) return MAT; const em = (c, i = 3) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: i, roughness: 0.3 });
    MAT = { weiss: pbr('robolack', { repeat: 1.5, ao: true, color: 0xeceef0, env: 0.9 }), gelb: pbr('robolack', { repeat: 1.5, ao: true, color: 0xe6ad2e, env: 0.8 }), grau: pbr('robolack', { repeat: 1.5, ao: true, color: 0xa3aab1, env: 0.8 }),
        metall: pbr('metall', { repeat: 0.5, env: 1.1 }), dunkel: pbr('metall', { repeat: 0.5, color: 0x2f343b, env: 0.9 }), glas: new THREE.MeshStandardMaterial({ color: 0x0b1626, metalness: 0.8, roughness: 0.1, emissive: 0x0a2a3a, emissiveIntensity: 0.5 }),
        auge: em(0x22ff88, 1.4), blau: em(0x5ab8ff, 1.6), licht: em(0xfff4dd, 2), rot: em(0xef4444, 5), gruen: em(0x22c55e, 5) };
    return MAT;
}
function bauer() {
    const g = new THREE.Group(), M = mats(), jets = [];
    const add = (geo, m, p, r, s) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const jet = (p, r = [Math.PI / 2, 0, 0], gr = 0.1) => { const j = add(new THREE.CircleGeometry(gr, 16), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x8fd3ff, emissiveIntensity: 0 }), p, r); jets.push(j); return j; };
    return { g, M, add, jet, jets };
}
// D-01 Sammler (1,2 m): runder Körper, gelbe Seitenschalen, grüne Augen im Gesichtsfeld, vier runde Düsen, zwei Greifschaufeln
function sammler() {
    const { g, M, add, jet, jets } = bauer();
    add(new THREE.SphereGeometry(0.5, 24, 16), M.weiss, [0, 0, 0], null, [1, 0.88, 1]);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.505, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), M.gelb, [0, 0, 0], [0, 0, s * Math.PI / 2], [1, 0.9, 1]);
    add(new THREE.SphereGeometry(0.505, 20, 10, 0, Math.PI * 2, 0, 0.5), M.gelb, [0, 0, 0], [0, 0, 0], [1, 0.88, 1]);
    add(new RoundedBoxGeometry(0.46, 0.3, 0.12, 2, 0.05), M.dunkel, [0, 0.02, 0.46]);
    for (const x of [-0.1, 0.1]) add(new THREE.CircleGeometry(0.055, 16), M.auge, [x, 0.04, 0.525]);
    add(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.glas, [0, 0.42, 0.05]);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 0.56, z = Math.sin(a) * 0.56;
        add(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16), M.grau, [x, -0.05, z], [0, 0, 0]); add(new THREE.TorusGeometry(0.13, 0.025, 6, 16), M.dunkel, [x, 0.03, z], [Math.PI / 2, 0, 0]); jet([x, -0.14, z]); }
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.06, 0.06, 0.34), M.dunkel, [s * 0.2, -0.38, 0.36], [0.5, 0, 0]); add(new THREE.BoxGeometry(0.2, 0.05, 0.16), M.metall, [s * 0.2, -0.5, 0.52], [-0.3, 0, 0]); add(new THREE.BoxGeometry(0.2, 0.12, 0.03), M.metall, [s * 0.2, -0.46, 0.6]); }
    add(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 5), M.metall, [0.22, 0.55, -0.15]);
    add(new THREE.SphereGeometry(0.035, 8, 6), M.gruen, [0.48, 0.05, 0.2]); add(new THREE.SphereGeometry(0.035, 8, 6), M.rot, [-0.48, 0.05, 0.2]);
    g.scale.setScalar(1.35); g.userData = { typ: 'sammler', jets }; return g;
}
// D-02 Greifer (2,1 m): kastiger Körper mit Käfig, Frontscheibe, zwei Scheinwerfer, zwei große Greifarme vorn, zwei Hecktriebwerke
function greifer() {
    const { g, M, add, jet, jets } = bauer();
    add(new RoundedBoxGeometry(1.0, 0.75, 1.3, 3, 0.1), M.weiss, [0, 0, -0.1]);
    add(new RoundedBoxGeometry(1.06, 0.2, 1.36, 2, 0.05), M.grau, [0, -0.32, -0.1]);
    for (const x of [-0.53, 0.53]) for (const z of [-0.6, 0.4]) add(new THREE.BoxGeometry(0.06, 0.85, 0.06), M.dunkel, [x, 0.02, z]);
    add(new THREE.BoxGeometry(1.12, 0.06, 0.06), M.dunkel, [0, 0.42, 0.4]); add(new THREE.BoxGeometry(1.12, 0.06, 0.06), M.dunkel, [0, 0.42, -0.6]);
    add(new THREE.BoxGeometry(0.7, 0.34, 0.05), M.glas, [0, 0.12, 0.56], [-0.2, 0, 0]);
    for (const x of [-0.36, 0.36]) { add(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), M.dunkel, [x, -0.12, 0.57], [Math.PI / 2, 0, 0]); add(new THREE.CircleGeometry(0.07, 14), M.licht, [x, -0.12, 0.615]); }
    for (const s of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12), M.dunkel, [s * 0.38, -0.35, 0.5], [0, 0, Math.PI / 2]);
        add(new THREE.BoxGeometry(0.12, 0.12, 0.6), M.gelb, [s * 0.4, -0.48, 0.78], [0.4, 0, 0]);
        add(new THREE.BoxGeometry(0.1, 0.1, 0.45), M.grau, [s * 0.4, -0.55, 1.15], [-0.25, 0, 0]);
        for (const f of [-1, 0, 1]) add(new THREE.BoxGeometry(0.04, 0.05, 0.22), M.dunkel, [s * 0.4 + f * 0.06, -0.5 - Math.abs(f) * 0.02, 1.42], [0, f * 0.35, 0]);
    }
    for (const x of [-0.32, 0.32]) { add(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 16), M.grau, [x, 0.05, -0.85], [Math.PI / 2, 0, 0]); jet([x, 0.05, -1.04], [0, Math.PI, 0], 0.14); }
    add(new THREE.SphereGeometry(0.035, 8, 6), M.gruen, [0.55, 0.3, 0]); add(new THREE.SphereGeometry(0.035, 8, 6), M.rot, [-0.55, 0.3, 0]);
    g.scale.setScalar(1.45); g.userData = { typ: 'greifer', jets, greif: V(0, -0.55, 1.5) }; return g;
}
// D-03 Scout (0,9 m): schlanker Rumpf, gepfeilte Flügel mit Endplatten, Radarschüssel, Sensorauge, Kufen
function scout() {
    const { g, M, add, jet, jets } = bauer();
    add(new THREE.CapsuleGeometry(0.17, 0.6, 6, 14), M.weiss, [0, 0, 0], [Math.PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(0.1, 14, 10), M.blau, [0, -0.02, 0.45]); add(new THREE.SphereGeometry(0.05, 10, 8), M.auge, [0.08, 0.06, 0.42]);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.62, 0.03, 0.3), M.grau, [s * 0.4, 0.02, -0.08], [0, s * 0.35, 0]); add(new THREE.BoxGeometry(0.03, 0.22, 0.24), M.weiss, [s * 0.7, 0.08, -0.22]);
        add(new THREE.BoxGeometry(0.03, 0.03, 0.5), M.dunkel, [s * 0.16, -0.24, 0]); add(new THREE.BoxGeometry(0.03, 0.1, 0.03), M.dunkel, [s * 0.16, -0.18, 0.15]); add(new THREE.BoxGeometry(0.03, 0.1, 0.03), M.dunkel, [s * 0.16, -0.18, -0.15]); }
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), M.metall, [0, 0.24, -0.05]);
    const schale = add(new THREE.LatheGeometry([V(0, 0), V(0.08, 0.01), V(0.16, 0.05), V(0.2, 0.1)].map(v => new THREE.Vector2(v.x, v.y)), 18), M.grau, [0, 0.33, -0.05], [-0.6, 0, 0]);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), M.metall, [-0.1, 0.3, -0.25]);
    for (const x of [-0.09, 0.09]) jet([x, 0, -0.48], [0, Math.PI, 0], 0.06);
    g.scale.setScalar(1.6); g.userData = { typ: 'scout', jets, schale }; return g;
}
export const DROHNEN_BAU = { sammler, greifer, scout };

export class Drones {
    constructor(G) { this.G = G; this.list = []; this.proto = sammler(); this.scanT = 0; this.vorrat = MOND.zonen.map(() => 0); this.plan = ''; }
    cap() { return UP.dcap.vals[this.G.state.up.dcap]; }
    speed() { return UP.dspd.vals[this.G.state.up.dspd]; }
    anzahl(typ) { const u = this.G.state.up; return typ === 'sammler' ? u.drones || 0 : typ === 'greifer' ? u.dgreif || 0 : u.dscout || 0; }
    // Zone i als Ziel (ohne Angabe die mit den meisten Sammlern); null, wenn dort gerade nichts zu holen ist
    target(i = drohnenZone(this.G.state)) { const s = this.G.world.sectors[i]; return s && s.built && s.left > 0 ? s : null; }
    // Jeden Sammler seiner Zone zuteilen; wer schon richtig ist, bleibt dort. zone −1 = nicht eingeteilt, wartet in der Bucht
    einteilen() {
        const soll = drohnenEinsatz(this.G.state), sammler = this.list.filter(d => d.typ === 'sammler'), plan = soll.join() + '/' + sammler.length; if (plan === this.plan) return; this.plan = plan;
        const frei = soll.slice(), neu = sammler.filter(d => { if (frei[d.zone] > 0) { frei[d.zone]--; return false; } return true; });
        for (const d of neu) { const i = frei.findIndex(n => n > 0); if (i >= 0) frei[i]--; if (d.zone === i) continue; d.zone = i; if (d.st === 'go' || d.st === 'work') d.st = 'out'; }
    }
    sync() {
        for (const typ of ['sammler', 'greifer', 'scout']) {
            const soll = this.anzahl(typ), ist = this.list.filter(d => d.typ === typ);
            for (let n = ist.length; n < soll; n++) { const m = DROHNEN_BAU[typ](); m.userData.jets.forEach(j => j.material = j.material.clone()); m.position.copy(this.G.station.dock).add(V((Math.random() - .5) * 8, (Math.random() - .5) * 4, (Math.random() - .5) * 8)); this.G.scene.add(m);
                this.list.push({ typ, nr: n + 1, m, st: typ === 'scout' ? 'kreisen' : 'out', to: V(), load: 0, value: 0, winkel: Math.random() * 6.3 }); }
            for (let n = ist.length; n > soll; n--) { const d = ist[n - 1]; this.G.scene.remove(d.m); if (d.fund) d.fund.drohne = null; this.list.splice(this.list.indexOf(d), 1); }
        }
    }
    name(d) { return { sammler: 'Sammler D-01', greifer: 'Greifer D-02', scout: 'Scout D-03' }[d.typ] + (this.anzahl(d.typ) > 1 ? ' #' + d.nr : ''); }
    fliegen(d, ziel, dt, sp) {
        const m = d.m, dir = ziel.clone().sub(m.position), l = dir.length(), step = sp * dt; d.glow = 1;
        if (l <= step) { m.position.copy(ziel); return true; }
        dir.multiplyScalar(1 / l); m.position.addScaledVector(dir, step); m.lookAt(m.position.clone().add(dir)); return false;
    }
    update(dt) {
        const G = this.G, dock = G.station.dock, sp = this.speed(), einsatz = drohnenEinsatz(G.state); this.einteilen();
        einsatz.forEach((n, i) => { const rate = drohnenRate(G.state, i, n); if (n && this.target(i)) this.vorrat[i] = Math.min(this.vorrat[i] + rate * dt, Math.max(MOND.zonen[i].per, rate * 120)); });   // so viele Teile dürfen die Sammler einer Zone zusammen holen
        for (const d of this.list) {
            const m = d.m; d.glowS = (d.glowS || 0) + ((d.glow || 0) - (d.glowS || 0)) * Math.min(1, dt * 4); d.glow = 0; m.userData.jets.forEach(j => j.material.emissiveIntensity = d.glowS * 4);
            if (d.typ === 'sammler') this.sammlerTick(d, dt, dock, sp);
            else if (d.typ === 'greifer') this.greiferTick(d, dt, dock, sp * 0.8);
            else this.scoutTick(d, dt, dock, sp * 0.9);
        }
    }
    sammlerTick(d, dt, dock, sp) {
        const G = this.G, m = d.m;
        if (d.st === 'out') { const s = this.target(d.zone); if (!s) { d.st = 'idle'; return; }
            d.sec = s; const i = s.cursor < s.n ? s.cursor : 0; d.to.fromArray(s.pos, Math.min(i, s.n - 1) * 3).add(V((Math.random() - .5) * 6, (Math.random() - .5) * 6, (Math.random() - .5) * 6)); d.st = 'go'; }
        if (d.st === 'idle') { if (this.target(d.zone)) d.st = 'out'; m.position.lerp(d.zone < 0 ? dock.clone().add(V(Math.sin(d.nr * 2.4) * 7, 3 + d.nr % 3, Math.cos(d.nr * 2.4) * 7)) : dock, 1 - Math.exp(-dt)); return; }
        if (d.st === 'go' || d.st === 'back') {
            if (this.fliegen(d, d.st === 'go' ? d.to : dock, dt, sp)) {
                if (d.st === 'go') { d.st = 'work'; d.t = 6; }
                else { if (d.load) { G.droneDeliver(d.load, d.value, d.sec.def.i); G.ui.ereignis && G.ui.ereignis(`${this.name(d)}: ${d.load.toLocaleString('de-DE')} Teile ${d.sec.def.im === 'am Rand' ? 'vom Rand' : d.sec.def.im.replace('in der', 'aus der').replace('im ', 'aus dem ')} abgeliefert`, 'drohne'); } d.load = 0; d.value = 0; d.st = 'out'; }
            }
        } else if (d.st === 'work') { d.glow = 0.3; d.t -= dt; m.rotation.y += dt * 4; m.position.y += Math.sin(performance.now() / 150) * 0.02;
            if (d.t <= 0) { const per = d.sec.def.per, z = d.sec.def.i, da = this.list.filter(x => x.st === 'work' && x.sec === d.sec).length, n = Math.min(this.cap(), Math.ceil(this.vorrat[z] / per / da)); if (n < 1 || this.vorrat[z] < per) { d.t = 2; return; }   // gerade nichts frei: kurz weitersuchen
                let v = 0; const got = d.sec.takeRun(n, i => { v += KINDS[d.sec.kind[i]].value * d.sec.def.per; }); this.vorrat[z] -= got * per; d.load = got * per; d.value = v; G.onDroneTake(d.sec, got); d.st = 'back'; } }
    }
    // Greifer: nächstes freies Fundstück holen und zur Station bringen
    greiferTick(d, dt, dock, sp) {
        const G = this.G, F = G.funde, m = d.m;
        if (d.fund && !F.list.includes(d.fund)) { d.fund = null; d.st = 'heim'; }                 // jemand anderes war schneller
        if (d.st === 'out' || d.st === 'idle' || d.st === 'heim') {
            if ((d.suchT = (d.suchT || 0) - dt) <= 0) { d.suchT = 1; const frei = F ? F.list.filter(f => !f.drohne && !f.zug && f.p.distanceTo(dock) < 2500) : [];
                if (frei.length) { const f = frei.sort((a, b) => a.p.distanceTo(m.position) - b.p.distanceTo(m.position))[0]; f.drohne = d; d.fund = f; d.st = 'hin'; return; } }
            if (d.st === 'heim' && this.fliegen(d, dock, dt, sp)) d.st = 'idle';
            if (d.st !== 'heim') m.position.lerp(dock.clone().add(V(Math.sin(d.nr * 2.1) * 6, -4, Math.cos(d.nr * 2.1) * 6)), 1 - Math.exp(-dt)); return;
        }
        if (d.st === 'hin') { if (this.fliegen(d, d.fund.p.clone().add(V(0, d.fund.r + 1.2, 0)), dt, sp)) { d.st = 'zurueck'; d.fund.getragen = true; } return; }
        if (d.st === 'zurueck') {
            const f = d.fund, fertig = this.fliegen(d, dock, dt, sp * 0.75); f.p.copy(m.position).add(V(0, -f.r - 0.8, 0)); f.v.set(0, 0, 0);
            if (fertig) { const st = G.state;
                if (f.art === 'seg') { const v = G.raffinerie ? G.raffinerie(Math.floor(f.wert * UP.rec.vals[st.up.rec])) : Math.floor(f.wert * UP.rec.vals[st.up.rec]); st.credits += v; st.stat.earned += v; G.drohnenBuch && G.drohnenBuch('greifer', v); st.stat.segmente = (st.stat.segmente || 0) + 1; G.ui.ereignis && G.ui.ereignis(`${this.name(d)}: Wracksegment geborgen · + ${v.toLocaleString('de-DE')} ★`, 'greifer'); }
                else { st.total += f.teile; st.stat.drone += f.teile; G.droneDeliver(f.teile, f.wert, 'greifer'); G.ui.ereignis && G.ui.ereignis(`${this.name(d)}: Netzpaket mit ${f.n.toLocaleString('de-DE')} Teilen abgeliefert`, 'greifer'); }
                G.sound.cash && G.sound.cash(); F.weg(f); d.fund = null; d.st = 'idle'; G.save && G.save(); }
        }
    }
    // Scout: kreist über dem Einsatzgebiet (oder der Zone, in der Astro gerade ist) und ortet
    scoutTick(d, dt, dock, sp) {
        const G = this.G, st = G.state, m = d.m, s = G.world.sectorAt(G.camera.position) || this.target(); if (m.userData.schale) m.userData.schale.rotation.y += dt * 2;
        if (!s) { this.fliegen(d, dock.clone().add(V(0, 8 + d.nr * 3, 0)), dt, sp); return; }
        d.winkel += dt * sp / (s.def.r + 18); const r = s.def.r + 14 + d.nr * 4, ziel = s.center.clone().add(V(Math.cos(d.winkel) * r, Math.sin(d.winkel * 0.7) * s.def.r * 0.3 + d.nr * 3, Math.sin(d.winkel) * r));
        const unterwegs = m.position.distanceTo(ziel) > 20; if (unterwegs) this.fliegen(d, ziel, dt, sp * 1.5); else { m.position.lerp(ziel, 1 - Math.exp(-dt * 3)); m.lookAt(ziel.clone().add(V(-Math.sin(d.winkel), 0, Math.cos(d.winkel)))); d.glow = 0.5; }
        if (unterwegs || (d.ortT = (d.ortT || 6 + d.nr * 3) - dt) > 0 || !s.built || !s.grid) return; d.ortT = 15;
        const p = m.position, gold = s.sphere(p, 70, 4000).filter(i => s.kind[i] === 4 && !G.scanMarks.some(x => x.sec === s && x.i === i)).slice(0, 8);
        gold.forEach(i => G.scanMarks.push({ p: V().fromArray(s.pos, i * 3), t: 30, sec: s, i, scout: true }));
        if (gold.length) G.ui.ereignis && G.ui.ereignis(`${this.name(d)}: ${gold.length} Goldbolzen geortet`, 'scout');
        const stern = s.sterne.find(x => !st.found.includes(x.id) && p.distanceTo(x.p) < 90); if (stern && !G.scanMarks.some(x => x.star)) { const fz = p.distanceTo(stern.p) * 0.15; G.scanMarks.push({ p: stern.p.clone().add(V((Math.random() - .5) * fz, (Math.random() - .5) * fz, (Math.random() - .5) * fz)), t: 30, star: true, scout: true });
            G.ui.ereignis && G.ui.ereignis(`${this.name(d)}: Sternsplitter-Signal ${s.def.im}!`, 'scout'); }
    }
}
