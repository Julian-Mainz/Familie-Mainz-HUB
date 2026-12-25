// Astro räumt auf – Teil 15 (T15-5): der Geländerover „Steinbock G6“ (G.rover). Gekauft wird er bei Amboss (js/raffinerie.js), im Laderaum fährt er mit und unten auf dem Planeten setzt ihn der Traktorstrahl neben dem Schiff ab.
// Er steht und fährt in den Metern des Landeplatzes (js/bodenort.js), y = Boden unter der Mitte. Bug = +z des Modells, gier = 0 zeigt nach +z der Welt, der Fahrer sitzt links.
// Fahren: sechs Räder tasten das Gelände ab, daraus folgen Höhe und Neigung. Solange sechs Räder greifen, lenkt und bremst er, über Kuppen hebt er kurz ab. Maße und Grenzwerte: js/daten/rover.js.
// Spielstand: st.rover = { hat, erz }, st.boden.rover = { x, z, gier }, solange er draußen steht. Beim Abheben kommt er von selbst wieder an Bord.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { spielMaterialien } from './ships.js';
import { eisenMaterialien } from './eisenlook.js';
import { kistenMaterial } from './erzkiste.js';
import { bauHand } from './werkzeug-glb.js';
import { ROVER, ACHSEN, SPUR, RADIUS, LAGER, NABE, SITZ, LENKRAD, PRITSCHE, HAELFTE, passt, roverSauber, platzSauber } from './daten/rover.js';
import { ERZE, KISTE, stueckIn, kistenText } from './daten/erz.js';
import { PLANET } from './daten/planet.js';
import { SCHEIN } from './roverlicht.js';
import { Spuren } from './steine.js';
import { RADIUS as BREIT } from './ort.js';
import { rng } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HOCH = V(0, 1, 0), X = V(1, 0, 0), _v = V(), _w = V(), _n = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _m = new THREE.Matrix4(), _a = new THREE.Matrix4(), ARM = Math.hypot(...NABE), EINS = V(1, 1, 1), UM = new THREE.Quaternion().setFromAxisAngle(HOCH, Math.PI);
const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), weich = k => k * k * (3 - 2 * k), fmt = n => Math.round(n).toLocaleString('de-DE');
const RAEDER = ACHSEN.flatMap(z => [[1, z], [-1, z]]), MITTE = ACHSEN.reduce((a, z) => a + z, 0) / 3, STREU = ACHSEN.reduce((a, z) => a + (z - MITTE) ** 2, 0) * 2;      // Räder: Seite (1 = links), Achse
const UMRISS = [[1.45, 3.1], [-1.45, 3.1], [0, 3.2], [1.6, 1.1], [-1.6, 1.1], [1.6, -1], [-1.6, -1], [1.5, -3.2], [-1.5, -3.2], [0, -3.3]], DAUER = 2.6, FEDERWEG = [-0.24, 0.27], FALL = 5.5, ZIEHT = 22;   // Punkte am Umriss, die nirgends anstoßen dürfen; Sekunden im Traktorstrahl; Federweg; Fallen und Haften (m/s²). Er fällt schneller als Astro, sonst flöge er bei vollem Tempo mehr, als er fährt
const PLAETZE = Array.from({ length: ROVER.kisten }, (_, i) => [(i % 2 ? -1 : 1) * 0.635, PRITSCHE.y + 0.02 + Math.floor(i / 6) * 0.865, PRITSCHE.z[0] + 0.52 + (Math.floor(i / 2) % 3) * 0.93]), HAUFEN = 13;
const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;

const matrix = (i, hub, lenk, rad, lod) => {                            // Lage von Rad i und seiner Schwinge im Rover
    const [s, z] = RAEDER[i], w = Math.asin(klemm((hub + NABE[1]) / ARM, -1, 1)) - Math.asin(NABE[1] / ARM), x = LAGER[0] + ARM * Math.cos(Math.atan2(NABE[1], NABE[0]) + w) + (SPUR - LAGER[0] - NABE[0]); _q.setFromAxisAngle(HOCH, z === ACHSEN[0] ? lenk : z === ACHSEN[2] ? -lenk * 0.45 : 0).multiply(_p.setFromAxisAngle(X, rad)); if (s < 0) _q.multiply(UM);
    _m.compose(_v.set(s * x, RADIUS + hub, z), _q, EINS); if (!lod) _a.compose(_v.set(s * LAGER[0], LAGER[1], z), _q.setFromEuler(_e.set(0, s < 0 ? Math.PI : 0, w)), EINS);
};
// Netze eines Objekts mehrfach zeichnen (sechs Räder, sechs Schwingen)
const mehrfach = (o, zahl, wohin) => { const L = []; o.traverse(q => { if (!q.isMesh) return; const i = new THREE.InstancedMesh(q.geometry, q.material, zahl); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; wohin.add(i); L.push(i); }); return L; };

// Ausstellungsstück in der Halle von Eisenhart Industrie: steht nur da. licht = Lampen der Halle
export function ausstellungsRover(licht) {
    return ladeModell('rover').then(m => { if (!m) return null; const q = m.clone(true), g = new THREE.Group(); spielMaterialien(q, 'rover'); eisenMaterialien(q, { kachel: 2, eigen: 0.14, licht }); for (const n of ['ROVER_LOD0', 'LENKRAD']) { const o = q.getObjectByName(n); o.removeFromParent(); o.position.set(0, 0, 0); if (n === 'LENKRAD') { o.position.set(...LENKRAD); o.rotation.x = 0.42; } g.add(o); }
        const R = mehrfach(q.getObjectByName('RAD_LOD0'), 6, g), A = mehrfach(q.getObjectByName('ARM'), 6, g); RAEDER.forEach((_, i) => { matrix(i, 0, 0.32, i * 0.7, 0); R.forEach(o => o.setMatrixAt(i, _m)); A.forEach(o => o.setMatrixAt(i, _a)); }); g.traverse(o => { o.castShadow = false; }); g.name = 'ausstellungsrover'; return g; });
}

export class Rover {
    constructor(G) {
        this.G = G; G.state.rover = roverSauber(G.state.rover); this.g = new THREE.Group(); this.g.name = 'rover'; this.g.visible = false; this.g.rotation.order = 'YXZ'; G.boden.group.add(this.g); this.spuren = new Spuren(G.boden.group, true);
        this.aus = false; this.faehrt = false; this.phase = null; this.x = this.z = this.y = this.gier = 0; this.vx = this.vz = this.vy = 0; this.nick = this.roll = 0; this.lenk = 0; this.feder = this.federV = 0; this.duck = 0; this.rad = 0; this.luft = false; this.hub = RAEDER.map(() => 0); this.weg = 0; this.ansicht = 'sitz'; this.warnT = 0; this.stossT = 0; this.staubT = 0; this.schirmT = 0; this.stand = ''; this.voll = false; this.da = false; this.motor = 0;
        this.fertig = Promise.all([ladeModell('rover'), ladeModell('erze'), ladeModell('hand'), G.asteroiden.fertig]).then(([m, e]) => { if (m) this.bauen(m, e); });
    }
    get st() { return this.G.state.rover; }
    get B() { return this.G.boden; }
    get tempo() { return Math.hypot(this.vx, this.vz); }
    get weitVomSchiff() { return Math.hypot(this.x, this.z); }
    get kisten() { return stueckIn(this.st.erz); }
    get platz() { return ROVER.kisten * KISTE.stueck - this.kisten; }
    // ---------- Modell ----------
    bauen(m, erze) {
        const g = m.clone(true); spielMaterialien(g, 'rover'); eisenMaterialien(g, { kachel: 2, eigen: 0.07 }); const n = k => { const o = g.getObjectByName(k); o.position.set(0, 0, 0); return o; }, dazu = (o, wohin = this.g) => { o.removeFromParent(); wohin.add(o); return o; };
        const alle = (o, zahl) => mehrfach(o, zahl, this.g).map(i => { i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return i; });
        this.rumpf = [dazu(n('ROVER_LOD0')), dazu(n('ROVER_LOD1'))]; this.fahrer = dazu(n('FAHRER')); this.raeder = [alle(n('RAD_LOD0'), 6), alle(n('RAD_LOD1'), 6)]; this.arme = alle(n('ARM'), 6);
        const s = this.saeule = new THREE.Group(); s.position.set(...LENKRAD); s.rotation.x = 0.42; this.g.add(s); this.rund = new THREE.Group(); s.add(this.rund); const lr = dazu(n('LENKRAD'), this.rund); lr.traverse(q => { if (q.isMesh && q.material.name === 'stoff_leder') { const f = q.material = q.material.clone(); f.color.setHex(0x4a3426); f.normalScale.setScalar(0.35); for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (f[t]) { f[t] = f[t].clone(); f[t].repeat.multiplyScalar(4); } } });
        // Hände am Lenkrad: Astro schaut nach +z, die Hände rechnen mit Blick nach −z
        const h = this.haende = new THREE.Group(); h.rotation.y = Math.PI; for (const [l, k] of [[false, 1], [true, -1]]) { const o = bauHand('faust', l, [k * 0.182, 0.035, 0.012], [-k * 0.12, 1, 0.02], [k * 0.2, -0.32, 1], [k * 0.38, -0.3, 0.52], [0, 0.6, 0.6]); if (o) h.add(o); } this.griff = new THREE.Group(); this.griff.add(h); s.add(this.griff);
        // Bildschirm auf dem Armaturenbrett
        const c = document.createElement('canvas'); c.width = 440; c.height = 260; this.bild = c.getContext('2d'); this.textur = new THREE.CanvasTexture(c); this.textur.colorSpace = THREE.SRGBColorSpace; this.textur.anisotropy = 4; this.schirm = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.26), new THREE.MeshBasicMaterial({ map: this.textur, color: 0xe6e6e6 })); this.schirm.position.set(-0.02, 1.845, 1.565); this.schirm.rotation.set(-0.42, Math.PI, 0, 'YXZ'); this.g.add(this.schirm);
        this.kistenBauen(erze);
        // Traktorstrahl beim Ausladen
        this.strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1, 1, 28, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT, uK; varying vec2 vU; void main(){ float w = .5 + .5 * sin(vU.y * 46. + uT * 9.); gl_FragColor = vec4(vec3(.18, .95, .82), uK * (.10 + .16 * w * w) * smoothstep(0., .12, vU.y) * smoothstep(1., .8, vU.y)); }' })); this.strahl.visible = false; this.strahl.renderOrder = 7; this.strahl.frustumCulled = false; this.B.group.add(this.strahl);
        this.da = true; this.stufe(0); this.laden(); this.stellen();
    }
    kistenBauen(erze) {
        let k = null; if (erze) erze.traverse(o => { if (o.name === 'kiste_LOD0') k = o; }); this.kastenNetze = []; this.erzNetze = {}; if (!k) return; k.updateMatrixWorld(true); const um = new THREE.Matrix4().copy(k.matrixWorld).invert(), mats = {}, A = this.G.asteroiden;
        k.traverse(o => { if (!o.isMesh) return; const n = o.material.name, i = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(_m.multiplyMatrices(um, o.matrixWorld)), mats[n] || (mats[n] = kistenMaterial(n)), ROVER.kisten); i.count = 0; i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.g.add(i); this.kastenNetze.push(i); PLAETZE.forEach((p, j) => i.setMatrixAt(j, _m.makeTranslation(...p))); });
        for (const e of ERZE) { const L = A.vorlagen[e.id]; if (!L) continue; const ge = L[1][1].clone(); ge.setAttribute('aGlut', new THREE.InstancedBufferAttribute(new Float32Array(ROVER.kisten * HAUFEN * 2), 2)); const i = this.erzNetze[e.id] = new THREE.InstancedMesh(ge, A.erzMat[e.id], ROVER.kisten * HAUFEN); i.count = 0; i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.g.add(i); }
        const r = rng(871); this.haufen = Array.from({ length: HAUFEN }, (_, j) => ({ p: V(((j % 5) / 4 - 0.5) * 0.72 + (r() - 0.5) * 0.08, 0, ((Math.floor(j / 5) % 3) / 2 - 0.5) * 0.4 + (r() - 0.5) * 0.06), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), s: 0.27 + r() * 0.08 }));
    }
    // Kisten zeigen: erst die untere Lage, dann die obere. Erz liegt nur in Kisten, in die man hineinsehen kann
    laden() {
        if (!this.da) return; const L = []; for (const e of ERZE) for (let i = 0; i < this.st.erz[e.id]; i++) L.push(e.id); const zahl = Math.ceil(L.length / KISTE.stueck), n = {}; for (const i of this.kastenNetze) i.count = zahl;
        for (let k = 0; k < zahl; k++) { if (k < 6 && zahl > k + 6) continue; const teil = L.slice(k * KISTE.stueck, (k + 1) * KISTE.stueck), voll = teil.length / KISTE.stueck, [x, y, z] = PLAETZE[k]; this.haufen.forEach((h, j) => { const id = teil[Math.floor((j + 0.5) / HAUFEN * teil.length)], i = this.erzNetze[id]; if (!i) return; const c = n[id] | 0; n[id] = c + 1; i.setMatrixAt(c, _m.compose(_v.set(x + h.p.x, y + 0.16 + 0.5 * voll, z + h.p.z), h.q, _w.setScalar(h.s))); }); }
        for (const [id, i] of Object.entries(this.erzNetze)) { i.count = n[id] | 0; i.visible = i.count > 0; i.instanceMatrix.needsUpdate = true; }
    }
    // 0 = nah mit allen Teilen, 1 = fern
    stufe(k) { this.lod = k; this.rumpf.forEach((o, i) => { o.visible = i === k; }); this.raeder.forEach((L, i) => L.forEach(o => { o.visible = i === k; })); for (const o of this.arme) o.visible = !k; this.saeule.visible = this.schirm.visible = !k; }
    // ---------- Aus- und einladen ----------
    // Freier Platz neben dem Schiff, gegenüber der Rampe; liegt da ein Brocken, etwas weiter vorn, hinten oder auf der anderen Seite
    platzBeimSchiff() {
        const s = this.B.schiffe[0]; if (!s) return null; const p = s.g.position, k = Math.sin(s.gier), c = Math.cos(s.gier), alt = [this.x, this.z, this.gier, this.y]; let best = null;
        for (const [a, l] of [[1, 0], [1, 5], [1, -5], [1, 9], [1, -9], [-1, -9], [-1, 9]]) { const x = a * (s.breite + 3.4), z = l, wx = p.x + x * c + z * k, wz = p.z - x * k + z * c; [this.x, this.z, this.gier] = [wx, wz, s.gier]; this.y = this.B.genau(wx, wz); if (!this.stoesst(wx, wz, s.gier).n) { best = { x: wx, z: wz, gier: s.gier, y: this.y }; break; } if (!best) best = { x: wx, z: wz, gier: s.gier, y: this.y }; }
        [this.x, this.z, this.gier, this.y] = alt; return best;
    }
    get dabei() { return this.st.hat && this.B.steht && passt(this.G.shipDef(this.G.state.shipSel)); }                     // im Laderaum oder unten bei diesem Schiff
    ausladen() {
        const G = this.G, p = this.da && this.dabei && !this.aus && !this.phase && this.platzBeimSchiff(); if (!p) return; this.setzen(p); this.aus = true; this.phase = { art: 'aus', t: 0 }; G.sound.lift(DAUER); G.sound.tone(520, 0.3, 'sine', 0.08, 1.4, 0.3); G.state.stat.rover = (G.state.stat.rover || 0) + 1;
        if (G.state.stat.rover === 1) G.radio('landen', 1, 'Kowalski hier. Ein Steinbock! Mit W und S fährst du, mit A und D lenkst du, die Leertaste ist die Handbremse. Deine Erzkisten wandern von selbst auf die Pritsche, wenn du daneben stehst.');
    }
    einladen() { const G = this.G; if (!this.aus || this.phase || this.faehrt) return; this.phase = { art: 'ein', t: 0 }; this.vx = this.vz = this.vy = 0; G.sound.lift(DAUER); G.sound.tone(660, 0.3, 'sine', 0.08, 0.7, 0.3); }
    // Beim Abheben: Der Rover kommt mit, egal wo er steht
    verladen() { if (!this.aus) return; const fern = this.weitVomSchiff > this.B.radius + 25; if (this.faehrt) this.aussteigen(true); this.umladen(true); this.wegstellen(); this.G.ui.ereignis(fern ? 'Der Rover ist allein zurückgefahren und steht im Laderaum' : 'Der Rover steht wieder im Laderaum', 'ok'); }
    wegstellen() { this.aus = this.faehrt = false; this.phase = null; this.vx = this.vz = this.vy = 0; this.g.visible = false; if (this.strahl) this.strahl.visible = false; this.spuren.leeren(); SCHEIN.an = 0; this.klang(0); document.body.classList.remove('rover'); if (this.G.state.boden) delete this.G.state.boden.rover; }
    setzen(p) { this.x = p.x; this.z = p.z; this.gier = p.gier; this.vx = this.vz = this.vy = this.lenk = this.feder = this.federV = 0; const h = this.tasten(this.x, this.z, this.gier); this.y = h.y; this.nick = h.nick; this.roll = h.roll; this.luft = false; this.hub = h.hub; this.merken(); this.stellen(); }
    // Für den Spielstand
    merken() { const b = this.G.state.boden; if (!b) return; if (this.aus && !(this.phase && this.phase.art === 'ein')) b.rover = { x: +this.x.toFixed(2), z: +this.z.toFixed(2), gier: +wrap(this.gier).toFixed(3) }; else delete b.rover; if (this.faehrt && this.G.state.inside && this.G.state.inside.boden) { const [x, z] = this.neben(); Object.assign(this.G.state.inside, { x, z }); } }
    // Nach dem Laden eines Spielstands (js/bodenort.js, wieder)
    wieder(p) { const q = platzSauber(p); if (q && this.dabei) { this.setzen(q); this.aus = true; } }
    // ---------- Kisten ----------
    // Vom Anzug auf die Pritsche und am Schiff in den Laderaum
    umladen(still = false) {
        const G = this.G, st = G.state, E = G.erzladung; if (!E || !this.aus || this.phase) return; const nah = this.faehrt || (G.amBoden && Math.hypot(this.B.pos.x - this.x, this.B.pos.z - this.z) < ROVER.laden && Math.abs(this.B.pos.y - this.y) < 4);
        if (nah && stueckIn(st.erz.an) && !this.B.beladen) { let frei = this.platz, m = 0; for (const e of [...ERZE].reverse()) { const k = Math.min(st.erz.an[e.id], frei); st.erz.an[e.id] -= k; this.st.erz[e.id] += k; frei -= k; m += k; } if (m) { this.laden(); this.voll = false; G.ui.ereignis(`${kistenText(m)} Kisten auf den Rover geladen // ${kistenText(this.kisten)} von ${ROVER.kisten}`, 'ok'); G.sound.tone(300, 0.12, 'triangle', 0.08, 0.8, 0.1); } else if (!this.voll) { this.voll = true; G.ui.flash('Die Pritsche ist voll. Fahr zum Schiff, dort wandern die Kisten in den Laderaum'); } }
        if (this.kisten && st.shipAt === 'boden' && (still || this.weitVomSchiff < this.B.radius + 8)) { let frei = E.schiffPlatz, m = 0; for (const e of [...ERZE].reverse()) { const k = Math.min(this.st.erz[e.id], frei); this.st.erz[e.id] -= k; st.erz.schiff[e.id] += k; frei -= k; m += k; } if (m) { this.laden(); G.ui.ereignis(`${kistenText(m)} Kisten vom Rover in den Laderaum geladen`, 'ok'); G.sound.tone(240, 0.16, 'triangle', 0.09, 0.8, 0.1); } if (this.kisten && !this.rest) { this.rest = true; G.ui.flash('Der Laderaum ist voll. Der Rest bleibt auf dem Rover'); } } else this.rest = false;
    }
    // ---------- Ein- und Aussteigen ----------
    orte() {
        const B = this.B, s = B.schiffe[0], L = []; if (!this.st.hat || !s || this.phase || !this.da) return L; if (!this.aus) { if (!this.dabei) return L; const p = this.ziel && this.ziel.s === s ? this.ziel.p : (this.ziel = { s, p: this.platzBeimSchiff() }).p; if (p) L.push({ x: p.x, z: p.z, r: 3.4, y: 1.6, label: 'Rover ausladen', act: () => this.ausladen() }); return L; }
        L.push({ x: this.x, z: this.z, r: ROVER.umsteigen, y: this.y + 1.9, label: `Mit dem ${ROVER.name} fahren`, act: () => this.einsteigen() }); if (this.weitVomSchiff < B.radius + 14) { const k = Math.sin(this.gier), c = Math.cos(this.gier); L.push({ x: this.x - k * 4.4, z: this.z - c * 4.4, r: 1.7, y: this.y + 1.5, label: 'Rover in den Laderaum einladen', act: () => this.einladen() }); } return L;
    }
    einsteigen() {
        const G = this.G, P = G.player; if (!this.aus || this.phase || this.faehrt) return; this.faehrt = true; this.vx = this.vz = this.vy = 0; G.bedienung.aus(); G.interior.near = this.B.near = null; G.wrecks.update(0, false, ''); G.wrecks.beam(false); if (G.bohrer) G.bohrer.sicht = null; G.mouse.l = G.mouse.r = false; P.yaw = this.gier + Math.PI; P.pitch = this.ansicht === 'sitz' ? -0.14 : -0.12; document.body.classList.add('rover'); G.sound.noise(0.12, 420, 0.12); G.sound.tone(90, 0.5, 'sawtooth', 0.04, 1.5, 0.1); G.ui.roverbar(); this.kamera(0);
        G.state.stat.roverFahrt = (G.state.stat.roverFahrt || 0) + 1;
    }
    // Freie Stelle neben dem Rover, zuerst links beim Fahrer
    neben() { const k = Math.sin(this.gier), c = Math.cos(this.gier); for (const [x, z] of [[2.35, 0.7], [-2.35, 0.7], [2.35, -2.2], [-2.35, -2.2], [0, -4.3], [0, 4.3], [3.6, 0], [-3.6, 0]]) { const wx = this.x + x * c + z * k, wz = this.z - x * k + z * c, y = this.B.pos.y; this.B.pos.y = this.B.gelaende(wx, wz); const frei = !this.B.imWeg(wx, wz) && !this.B.imSchiff(this.B.schiffe[0], wx, wz); this.B.pos.y = y; if (frei) return [wx, wz]; } return [this.x + 2.35 * c, this.z - 2.35 * k]; }
    aussteigen(sofort = false) {
        const G = this.G, B = this.B, P = G.player; if (!this.faehrt) return; if (this.tempo > 3 && !sofort) { G.ui.flash('Erst anhalten, dann aussteigen'); return; } const [x, z] = this.neben(); this.faehrt = false; this.vx = this.vz = 0; this.klang(0); document.body.classList.remove('rover'); B.pos.set(x, B.gelaende(x, z), z); B.vel.set(0, 0, 0); B.vy = 0; B.stufe = 0; B.letzt = null; P.yaw = this.gier + Math.PI; P.pitch = 0; B.kamera(0); G.tools.select(G.state.tool); G.sound.noise(0.12, 420, 0.12); this.merken();
    }
    // Tasten beim Fahren (js/main.js). true = verbraucht
    taste(code) { if (!this.faehrt) return false; if (code === 'KeyE') this.aussteigen(); else if (code === 'KeyV') { this.ansicht = this.ansicht === 'sitz' ? 'aussen' : 'sitz'; this.G.player.yaw = this.gier + Math.PI; this.G.player.pitch = this.ansicht === 'sitz' ? -0.14 : -0.12; } else if (code === 'KeyF') this.G.scannen(); return true; }
    // ---------- Fahren ----------
    // Fahrbahn: Gelände, kleine Steine überrollt er
    bahn(x, z) { let h = this.B.genau(x, z); for (const s of this.B.brocken(this.x, this.z)) { const d = Math.hypot(s.x - x, s.z - z), r = s.r * 0.95 + 0.15; if (d < r && s.oben - h < 0.62) h = Math.max(h, h + (s.oben - h) * (1 - (d / r) ** 2)); } return h; }
    // Alle sechs Räder: Höhe, Neigung und wie weit jedes Rad einfedert
    tasten(x, z, gier) {
        const k = Math.sin(gier), c = Math.cos(gier), H = RAEDER.map(([s, l]) => this.bahn(x + s * SPUR * c + l * k, z - s * SPUR * k + l * c)); let m = 0, b = 0, q = 0; H.forEach((h, i) => { const [s, l] = RAEDER[i]; m += h / 6; b += (l - MITTE) * h / STREU; q += s * h / (6 * SPUR); });
        let y = m - b * MITTE; const uebrig = H.map((h, i) => h - (y + b * RAEDER[i][1] + q * RAEDER[i][0] * SPUR)), zu = Math.max(...uebrig) - FEDERWEG[1]; if (zu > 0) y += zu; return { y, nick: Math.atan(b), roll: Math.atan(q), steig: b, quer: q, hub: uebrig.map(u => klemm(u - Math.max(0, zu), ...FEDERWEG)) };
    }
    // Stößt der Umriss irgendwo an? { n: Zahl der Punkte, x, z: Mitte der Treffer }
    stoesst(x, z, gier) {
        const G = this.G, B = this.B, k = Math.sin(gier), c = Math.cos(gier), s0 = B.schiffe[0], schiffNah = s0 && Math.hypot(x, z) < s0.laenge + 8; let n = 0, sx = 0, sz = 0;
        for (const [a, l] of UMRISS) { const wx = x + a * c + l * k, wz = z - a * k + l * c; let da = false; for (const s of B.brocken(x, z)) if (Math.hypot(s.x - wx, s.z - wz) < s.r * 0.78 + 0.1 && s.oben - this.y > 0.62) { da = true; break; } if (!da && schiffNah && B.imSchiff(s0, wx, wz)) da = true; if (!da) { _w.set(wx + B.M.x, this.y + 0.25 + B.M.y, wz + B.M.z); da = G.asteroiden.boden.zu(_w, 0.3) || G.absturz.zu(_w, 0.3) || G.posten.zu(_w, 0.3); } if (da) { n++; sx += wx; sz += wz; } }
        return n ? { n, x: sx / n, z: sz / n } : { n: 0 };
    }
    schritt(h, gas, lenken, hand, schnell) {
        const k = Math.sin(this.gier), c = Math.cos(this.gier); let v = this.vx * k + this.vz * c, w = this.vx * c - this.vz * k; const R = PLANET.r, steig = this.steig + (this.x * k + this.z * c) / R, quer = this.quer + (this.x * c - this.z * k) / R, max = schnell ? ROVER.schnell : ROVER.tempo, voll = (this.kisten / KISTE.stueck) * 0.012;
        const soll = lenken * 0.52 / (1 + (Math.abs(v) / 8.5) ** 1.35); this.lenk += (soll - this.lenk) * Math.min(1, h * 6);
        if (!this.luft) {
            let a; if (hand) a = -Math.sign(v) * Math.min(ROVER.bremse * 0.8, Math.abs(v) / h); else if (gas) { const ziel = gas > 0 ? max : -ROVER.zurueck, gegen = gas * v < -0.3, kraft = gegen ? ROVER.bremse : ROVER.zug * (1 - voll) * (1 - klemm((steig * gas - ROVER.steil + 0.3) / 0.3, 0, 1)); a = klemm((ziel - v) * 1.4, -(gas < 0 || gegen ? kraft : 5), gas > 0 || gegen ? kraft : 3); a -= 2.6 * steig; } else a = -klemm(v * 0.9 / 1, -2.2, 2.2) - (Math.abs(v) > 0.5 ? 2.6 * steig : 0);
            v += a * h; if (!gas && Math.abs(v) < 0.25 && Math.abs(steig) < ROVER.steil) v = 0; if (Math.abs(steig) > ROVER.steil + 0.05 && steig * v >= -0.5) v -= Math.sign(steig) * 4 * h; this.duck += (klemm(a, -9, 9) * 0.0065 - this.duck) * Math.min(1, h * 6);
            w *= Math.exp(-h * (hand ? 1.1 : 5.5)); if (Math.abs(quer) > 0.75) w -= Math.sign(quer) * 5 * h;
            let dreh = v * Math.tan(this.lenk) / 2.7 * (hand ? 1.35 : 1); const griff = 8.5 / Math.max(1, Math.abs(v)); dreh = klemm(dreh, -griff, griff); this.drehen(dreh * h);
        } else this.drehen(klemm(this.lenk * 0.9, -0.5, 0.5) * h);
        // Reifen führen: Tempo in die neue Richtung
        const k2 = Math.sin(this.gier), c2 = Math.cos(this.gier); this.vx = v * k2 + w * c2; this.vz = v * c2 - w * k2; this.rad += v * h / RADIUS; this.vor = v;
        // Weiter als 3 km vom Schiff geht es nicht
        const r = Math.hypot(this.x, this.z); if (r > ROVER.weit - 150) { const nx = this.x / r, nz = this.z / r, raus = this.vx * nx + this.vz * nz, darf = Math.max(0, (ROVER.weit - r) * 0.15); if (raus > darf) { this.vx -= nx * (raus - darf); this.vz -= nz * (raus - darf); } if (this.warnT <= 0) { this.warnT = 10; this.G.ui.flash('Weiter weg reißt der Funk zum Schiff ab. Hier ist für den Rover Schluss'); } }
        this.bewegen(h);
    }
    drehen(d) { if (!d) return; const g = this.gier + d; if (this.stoesst(this.x, this.z, g).n > this.klemmt) return; this.gier = g; if (this.faehrt) this.G.player.yaw += d; }
    get klemmt() { return this._k || 0; }
    bewegen(h) {
        const nx = this.x + this.vx * h, nz = this.z + this.vz * h, hier = this.stoesst(this.x, this.z, this.gier); this._k = hier.n; let da = this.stoesst(nx, nz, this.gier);
        if (hier.n) { const dx = this.x - hier.x, dz = this.z - hier.z, l = Math.hypot(dx, dz) || 1; this.x += dx / l * 1.6 * h; this.z += dz / l * 1.6 * h; if (this.vx * dx + this.vz * dz < 0) { this.vx = this.vz = 0; } else { this.x = nx; this.z = nz; } return; }      // steckt fest: langsam hinausschieben
        if (!da.n) { this.x = nx; this.z = nz; return; }
        const dx = nx - da.x, dz = nz - da.z, l = Math.hypot(dx, dz) || 1, ax = dx / l, az = dz / l, auf = -(this.vx * ax + this.vz * az); if (auf > 0) { this.vx += ax * auf * 1.25; this.vz += az * auf * 1.25; this.vx *= 0.8; this.vz *= 0.8; } this.stoss(auf); const px = this.x + this.vx * h, pz = this.z + this.vz * h; if (!this.stoesst(px, pz, this.gier).n) { this.x = px; this.z = pz; } else this.vx = this.vz = 0;
    }
    stoss(v) { if (v < 1.5 || this.stossT > 0) return; this.stossT = 0.5; const G = this.G; G.shake = Math.max(G.shake || 0, Math.min(0.5, v * 0.03)); G.sound.noise(0.18, 240, Math.min(0.35, 0.08 + v * 0.02)); G.sound.tone(90, 0.2, 'triangle', Math.min(0.2, v * 0.015), 0.6, 0.1); this.federV -= v * 0.05; }
    // Höhe und Neigung nach dem Schritt
    aufBoden(dt) {
        const T = this.tasten(this.x, this.z, this.gier), alt = this.y; this.steig = T.steig; this.quer = T.quer; const ueber = this.y - T.y; this.vy -= (ueber < 0.9 && this.vy < 2.2 ? ZIEHT : FALL) * dt; let y = this.y + this.vy * dt;
        if (y <= T.y) { const auf = (T.y - alt) / Math.max(dt, 1e-3), hart = this.luft ? auf - this.vy : 0; if (hart > 1.2) { this.federV -= Math.min(2.2, hart * 0.45); this.G.sound.noise(0.12, 200, Math.min(0.3, hart * 0.05)); if (this.faehrt) this.G.shake = Math.max(this.G.shake || 0, Math.min(0.3, hart * 0.03)); this.staub(8, 0.3); } y = T.y; this.vy = klemm(auf, -9, 2.4); this.luft = false; } else this.luft = y - T.y > 0.3;
        this.y = y; const f = Math.min(1, dt * (this.luft ? 0.8 : 11)); this.nick += (T.nick - this.nick) * f; this.roll += (T.roll - this.roll) * f; for (let i = 0; i < 6; i++) this.hub[i] += ((this.luft ? FEDERWEG[0] : T.hub[i]) - this.hub[i]) * Math.min(1, dt * 16);
        this.federV += (-this.feder * 95 - this.federV * 8.5) * Math.min(dt, 0.04); this.feder = klemm(this.feder + this.federV * Math.min(dt, 0.04), -0.17, 0.12);
    }
    fahren(dt) {
        const G = this.G, B = this.B, P = G.player, t = P.keys, zu = G.orbi && G.orbi.offen, f = zu ? 0 : (t.has('KeyW') || t.has('ArrowUp') ? 1 : 0) - (t.has('KeyS') || t.has('ArrowDown') ? 1 : 0), l = zu ? 0 : (t.has('KeyA') || t.has('ArrowLeft') ? 1 : 0) - (t.has('KeyD') || t.has('ArrowRight') ? 1 : 0), hand = !zu && t.has('Space'), schnell = t.has('ShiftLeft') || t.has('ShiftRight');
        this.warnT -= dt; const n = Math.max(1, Math.ceil(Math.max(this.tempo * dt / 0.4, dt / 0.034))), x = this.x, z = this.z; for (let i = 0; i < n; i++) { this.schritt(dt / n, f, l, hand, schnell && f > 0); this.aufBoden(dt / n); }
        const w = Math.hypot(this.x - x, this.z - z); this.weg += w; G.state.stat.roverWeg = (G.state.stat.roverWeg || 0) + w; this.spur(); this.motor += ((f ? 1 : 0.25) - this.motor) * Math.min(1, dt * 4); this.klang(1);
        if (!this.luft && this.tempo > 3.5) { this.staubT += dt * this.tempo * (hand ? 2.4 : 1.1); const m = Math.floor(this.staubT); this.staubT -= m; if (m) this.staub(m, 0.2); }
        // Astro sitzt drin: Der Rover versorgt den Anzug
        const st = G.state; B.pos.set(this.x, this.y, this.z); B.vel.set(this.vx, 0, this.vz); B.vy = 0; B.weit = this.weitVomSchiff; G.laden(8 * dt, true); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.03 * dt); P.vel.set(this.vx, this.vy, this.vz); P.moving = false; G.interior.near = B.near = null; G.interior.draussen = { pad: B.pad }; this.stellen(); this.kamera(dt); G.funde.update(dt);
    }
    staub(n, dicht) { const k = Math.sin(this.gier), c = Math.cos(this.gier); for (let i = 0; i < n; i++) { const s = Math.random() < 0.5 ? 1 : -1, l = -2.4 - Math.random() * 0.8; this.G.staub.wehen(_n.set(this.x + s * SPUR * c + l * k, this.y, this.z - s * SPUR * k + l * c).add(this.B.M), 1, 0.25, 0.7 + this.tempo * 0.05, 0.42 + this.tempo * 0.022, dicht); } }
    // Reifenspuren: links und rechts alle halbe Meter ein Stück
    spur() { if (this.luft) { this.weg = 0; return; } if (this.weg < 0.56) return; this.weg = 0; const k = Math.sin(this.gier), c = Math.cos(this.gier), n = _n.set(-this.steig * k - this.quer * c, 1, -this.steig * c + this.quer * k).normalize().clone(); for (const s of [1, -1]) { const x = this.x + s * SPUR * c - 2.4 * k, z = this.z - s * SPUR * k - 2.4 * c; this.spuren.setzen(x, this.B.genau(x, z), z, this.gier, n); } }
    klang(an) { const S = this.G.sound; if (!S.ctx) return; if (!S.motor) S.motor = S.loopTone(40, 0); const v = Math.abs(this.vor || 0); S.level(S.motor, an ? 0.03 + this.motor * 0.035 : 0, 0.12); if (an) S.motor.o.frequency.setTargetAtTime(34 + v * 4.6 + this.motor * 14, S.ctx.currentTime, 0.09); if (S.jet) S.level(S.jet, an && !this.luft ? Math.min(0.1, v * 0.006) : 0, 0.1); }
    // ---------- Bild ----------
    stellen() {
        this.g.position.set(this.x, this.y + this.feder, this.z); this.g.rotation.set(-this.nick - this.duck, this.gier, this.roll); this.g.updateMatrix(); if (!this.da) return; const L = this.raeder[this.lod];
        for (let i = 0; i < 6; i++) { matrix(i, this.hub[i] - this.feder, this.lenk, this.rad, this.lod); for (const o of L) o.setMatrixAt(i, _m); if (!this.lod) for (const o of this.arme) o.setMatrixAt(i, _a); }
        for (const o of L) o.instanceMatrix.needsUpdate = true; if (!this.lod) for (const o of this.arme) o.instanceMatrix.needsUpdate = true; this.rund.rotation.z = -klemm(this.lenk * 2.4, -1.1, 1.1); this.griff.rotation.z = this.rund.rotation.z * 0.3;
    }
    kamera(dt) {
        const G = this.G, P = G.player, cam = G.camera, M = this.B.M; this.g.updateMatrix(); _q.copy(this.g.quaternion);
        if (this.ansicht === 'sitz') { let r = wrap(P.yaw - this.gier - Math.PI); const e = klemm(r, -2.3, 2.3); if (e !== r) { P.yaw += e - r; r = e; } P.pitch = klemm(P.pitch, -1.15, 1.2); cam.position.set(SITZ[0] + Math.sin(r) * -0.05, SITZ[1], SITZ[2]).applyMatrix4(this.g.matrix).add(M); cam.quaternion.copy(_q).multiply(UM).multiply(_p.setFromEuler(_e.set(P.pitch, r, 0))); }
        else { P.pitch = klemm(P.pitch, -1.2, 0.5); this.B.neigung(this.x, this.z, _q); cam.quaternion.copy(_q).multiply(_p.setFromEuler(_e.set(P.pitch, P.yaw, 0))); const o = _v.set(0, 0, 8.6).applyQuaternion(cam.quaternion); this.kamY = this.kamY == null || !dt ? this.y : this.kamY + (this.y - this.kamY) * Math.min(1, dt * 9); cam.position.set(this.x + o.x, this.kamY + 2.5 + o.y, this.z + o.z); const b = this.B.gelaende(cam.position.x, cam.position.z) + 0.7; if (cam.position.y < b) cam.position.y = b; cam.position.add(M); }
        if (G.shake > 0) { cam.position.add(_n.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(G.shake * 0.15)); G.shake = Math.max(0, G.shake - dt * 1.5); } cam.updateMatrixWorld(); P.pos.copy(cam.position); cam.getWorldDirection(P.dir);
    }
    schirmMalen() {
        const G = this.G, x = this.bild, v = Math.round(this.tempo * 3.6), wv = `${v}`, weit = this.weitVomSchiff, kurs = wrap(Math.atan2(-this.x, -this.z) - this.gier), sig = [v, Math.round(weit / 10), Math.round(kurs * 12), this.kisten].join(); if (sig === this.stand) return; this.stand = sig;
        x.fillStyle = '#0a1012'; x.fillRect(0, 0, 440, 260); x.fillStyle = '#ffa52e'; x.fillRect(0, 0, 440, 5); x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = FONT(600, 22); x.fillStyle = '#8b8474'; x.fillText('STEINBOCK G6', 18, 30); x.textAlign = 'right'; x.fillText('EISENHART', 422, 30);
        x.textAlign = 'left'; x.fillStyle = '#ffd9a0'; x.font = FONT(700, 104); x.fillText(wv, 16, 104); const b = x.measureText(wv).width; x.font = FONT(600, 26); x.fillStyle = '#8b8474'; x.fillText('km/h', 26 + b, 130);
        x.save(); x.translate(358, 96); x.strokeStyle = '#3b3527'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke(); x.rotate(-kurs); x.fillStyle = '#fde68a'; x.beginPath(); x.moveTo(0, -38); x.lineTo(20, 20); x.lineTo(0, 8); x.lineTo(-20, 20); x.fill(); x.restore(); x.textAlign = 'center'; x.font = FONT(600, 24); x.fillStyle = '#fde68a'; x.fillText(weit < 1000 ? `Schiff ${Math.round(weit / 10) * 10} m` : `Schiff ${(weit / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`, 346, 164);
        x.textAlign = 'left'; x.fillStyle = '#8b8474'; x.font = FONT(600, 22); x.fillText('KISTEN', 18, 196); x.fillStyle = '#ffd9a0'; x.fillText(`${kistenText(this.kisten)} / ${ROVER.kisten}`, 104, 196); const n = this.kisten / KISTE.stueck; for (let i = 0; i < ROVER.kisten; i++) { x.fillStyle = '#231f16'; x.fillRect(18 + i * 34, 216, 28, 26); x.fillStyle = '#ffa52e'; x.fillRect(18 + i * 34, 216, 28 * klemm(n - i, 0, 1), 26); } this.textur.needsUpdate = true;
    }
    // ---------- Astro zu Fuß ----------
    // Steht der Rover an der Stelle im Weg?
    imWeg(x, z) { if (!this.aus || this.faehrt) return false; const dx = x - this.x, dz = z - this.z, k = Math.sin(this.gier), c = Math.cos(this.gier); return Math.abs(dx * c - dz * k) < HAELFTE[0] + BREIT * 0.6 && Math.abs(dx * k + dz * c) < HAELFTE[1] + BREIT * 0.6 && this.B.pos.y < this.y + 2.7; }
    // Wie weit steht er von der Stelle weg?
    abstand(x, z) { return this.aus ? Math.hypot(x - this.x, z - this.z) : Infinity; }
    markenPunkt(o = _w) { return o.set(this.x, this.y + 3.6, this.z).add(this.B.M); }
    // ---------- Jedes Bild, auch wenn Astro nicht fährt ----------
    leben(dt) {
        const G = this.G, B = this.B; if (!this.aus || !B.steht) { if (this.g.visible) this.g.visible = false; SCHEIN.an = 0; return; } if (!this.da) return;
        if (this.phase) this.strahlen(dt); else { if (!this.faehrt && dt) { if (this.luft || Math.abs(this.feder) > 0.002 || this.vy) this.aufBoden(dt); this.lenk *= Math.exp(-dt * 4); if (!this.gestellt) { const T = this.tasten(this.x, this.z, this.gier); this.y = T.y; this.nick = T.nick; this.roll = T.roll; this.hub = T.hub; this.steig = T.steig; this.quer = T.quer; } this.gestellt = !this.luft && G.gfx.planet.gelaende.da; } else this.gestellt = false; this.umladen(); }
        if (!this.aus) return; const d = G.camera.position.distanceTo(_v.set(this.x, this.y, this.z).add(B.M)), k = d > 70 ? 1 : 0; this.g.visible = d < 1500; if (k !== this.lod) this.stufe(k); if (this.stossT > 0) this.stossT -= dt; if (!this.phase) this.stellen(); const sitz = this.faehrt && this.ansicht === 'sitz'; this.fahrer.visible = this.faehrt && !sitz; this.haende.visible = sitz && !(G.orbi && G.orbi.k > 0.02); this.schirmT -= dt; if (this.schirmT <= 0 && d < 14) { this.schirmT = 0.12; this.schirmMalen(); }
        // Scheinwerfer: brennen, solange jemand fährt
        SCHEIN.an += ((this.faehrt ? 1 : 0) - SCHEIN.an) * Math.min(1, dt * 5); if (SCHEIN.an < 0.01) SCHEIN.an = 0; else { this.g.updateWorldMatrix(true, false); SCHEIN.p.set(0, 1.5, 2.9).applyMatrix4(this.g.matrixWorld); SCHEIN.r.set(0, -0.1, 1).transformDirection(this.g.matrixWorld); }
    }
    // Der Traktorstrahl trägt ihn aus dem Rumpf auf den Boden und zurück
    strahlen(dt) {
        const F = this.phase, s = this.B.schiffe[0]; F.t += dt; const k = klemm(F.t / DAUER, 0, 1), e = weich(F.art === 'aus' ? k : 1 - k); if (!s) { this.phase = null; return; } const hoch = Math.min(6, Math.max(2.2, (s.hoch || 5) * 0.55)), von = _n.set(s.g.position.x + (this.x - s.g.position.x) * 0.35, this.y + hoch, s.g.position.z + (this.z - s.g.position.z) * 0.35).clone(), zu = V(this.x, this.y, this.z), y = this.y, x = this.x, z = this.z;
        this.x = von.x + (zu.x - von.x) * Math.min(1, e * 1.5); this.z = von.z + (zu.z - von.z) * Math.min(1, e * 1.5); this.y = von.y + (y - von.y) * weich(klemm((e - 0.35) / 0.65, 0, 1)); this.hub.fill(FEDERWEG[0] * klemm((this.y - y) * 2, 0, 1)); this.g.scale.setScalar(0.25 + 0.75 * weich(klemm(e * 2.2, 0, 1))); this.stellen(); this.g.visible = true;
        const o = this.strahl; o.visible = k < 1; o.material.uniforms.uT.value += dt; o.material.uniforms.uK.value = Math.min(1, F.t * 4, (DAUER - F.t) * 4); const oben = von.clone().setY(von.y + 1.2), ab = V(this.x, this.y, this.z).sub(oben); o.position.copy(oben); o.quaternion.setFromUnitVectors(_v.set(0, -1, 0), ab.clone().normalize()); o.scale.set(2.9, Math.max(0.5, ab.length()), 2.9); this.x = x; this.z = z; this.y = y;
        if (k < 1) return; this.phase = null; o.visible = false; this.g.scale.setScalar(1); if (F.art === 'ein') { this.umladen(true); this.wegstellen(); this.G.ui.flash('Der Rover steht wieder im Laderaum'); this.G.save(); return; } this.federV = -1; this.gestellt = false; this.staub(14, 0.32); this.G.sound.aufsetzen(); this.G.ui.flash(`${ROVER.name} steht bereit`); this.G.save();
    }
}
