// Astro räumt auf – Teil 15 (T15-3): die Absturzstelle auf dem Planeten. Der alte Frachter „Kormoran“ liegt zerbrochen in einem Krater.
// Lagen und Werte stehen in js/daten/absturz.js, die Modelle baut werkstatt/absturz.py (modelle/absturz.glb, geladen erst beim Anflug).
// Drei Rumpfteile bleiben immer liegen, durch sie kann Astro hindurchgehen: Wände und Trittflächen misst Gitter direkt aus den Modellen. Rundherum liegen Teile zum Zerlegen. Sie sind gewöhnliche Wracks (js/wrecks.js) mit dem Merkmal grund, ihre Segmente sind gewöhnliche Fundstücke (js/funde.js), nur fallen sie zu Boden.
// Alles hängt an einer Gruppe in den Achsen der Stelle. Wechselt die Welt, in der gerade gerechnet wird, legt stellen() sie neu hin und nimmt alles Lose mit.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { STELLE, TEILE, LOSE, LOSE_WERT, NEU, RUHE, FUNDORTE, bettHoehe, richtung } from './daten/absturz.js';
import { SCHAUFUNDE } from './daten/gebiete.js';
import { bodenHoehe, bodenNatur, hoehenDa } from './daten/boden.js';
import { wreckHp, wreckReward } from './data.js';
import { truemmerTeil, wennDa, vorlage } from './truemmer.js';
import { dotTexture } from './world.js';
import { wrackMats, lichtUpdate } from './absturzlicht.js';

const R = PLANET.r, LADEN = 5000, SEHEN = 7000, AN = 2400, FALL = 2.5, WEIT = [0, 70, 260], WEIT_TEIL = [0, 45, 150];   // ab hier laden, zeichnen, Teile und Loses anmelden (m); Fallbeschleunigung; Entfernungen der Modellstufen
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HOCH = V(0, 1, 0), _v = V(), _w = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _alt = new THREE.Matrix4();
const zufall = s => () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };

// ---------- Wände und Trittflächen eines Rumpfteils ----------
// Raster von 25 cm, je Säule 64 Schichten von 25 cm. Gemessen wird in den Achsen des Modells aus allen Dreiecken der feinsten Stufe
const MASCHE = 0.25, UNTEN = -1;
export class Gitter {
    constructor(teile) {
        const b = new THREE.Box3(); for (const [g] of teile) { g.computeBoundingBox(); b.union(g.boundingBox); } this.x = b.min.x - MASCHE; this.z = b.min.z - MASCHE; this.b = Math.ceil((b.max.x - this.x) / MASCHE) + 2; this.t = Math.ceil((b.max.z - this.z) / MASCHE) + 2; this.u = new Uint32Array(this.b * this.t); this.o = new Uint32Array(this.b * this.t);
        for (const [g, name] of teile) if (!name.startsWith('leucht')) this.messen(g);
    }
    messen(g) {
        const P = g.attributes.position, I = g.index, n = P.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); for (let i = 0; i < n; i++) { X[i] = (P.getX(i) - this.x) / MASCHE; Y[i] = (P.getY(i) - UNTEN) / MASCHE; Z[i] = (P.getZ(i) - this.z) / MASCHE; }
        for (let i = 0, m = I ? I.count : n; i < m; i += 3) {
            const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2, ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], vx = X[c] - X[a], vy = Y[c] - Y[a], vz = Z[c] - Z[a], k = Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)) * 1.4) || 1;
            for (let p = 0; p <= k; p++) for (let q = 0; q <= k - p; q++) { const s = p / k, t = q / k, y = Math.floor(Y[a] + uy * s + vy * t); if (y < 0 || y > 63) continue; const j = Math.floor(Z[a] + uz * s + vz * t) * this.b + Math.floor(X[a] + ux * s + vx * t); if (y < 32) this.u[j] |= 1 << y; else this.o[j] |= 1 << (y - 32); }
        }
    }
    saeule(x, z) { const i = Math.floor((x - this.x) / MASCHE), j = Math.floor((z - this.z) / MASCHE); return i < 0 || j < 0 || i >= this.b || j >= this.t ? -1 : j * this.b + i; }
    hat(j, y) { return y >= 0 && y < 64 && (y < 32 ? this.u[j] >>> y : this.o[j] >>> (y - 32)) & 1; }
    // Steht zwischen den Höhen a und b etwas im Umkreis r?
    zu(x, z, a, b, r) { const A = Math.floor((a - UNTEN) / MASCHE), B = Math.floor((b - UNTEN) / MASCHE); for (let k = 0; k < 9; k++) { const j = this.saeule(x + (k ? Math.cos(k * 0.785) * r : 0), z + (k ? Math.sin(k * 0.785) * r : 0)); if (j >= 0 && (this.u[j] || this.o[j])) for (let y = A; y <= B; y++) if (this.hat(j, y)) return true; } return false; }
    // Höchste Trittfläche unter der Höhe y, sonst null
    tritt(x, z, y) { const j = this.saeule(x, z); if (j < 0) return null; for (let k = Math.min(63, Math.floor((y - UNTEN) / MASCHE) - 1); k >= 0; k--) if (this.hat(j, k)) return UNTEN + (k + 0.6) * MASCHE; return null; }
}

export class Absturz {
    constructor(G) {
        this.G = G; const g = this.gruppe = new THREE.Group(); g.name = 'absturz'; g.visible = false; g.matrixAutoUpdate = false; G.scene.add(g); this.da = false; this.an = false; this.weit = Infinity; this.rumpf = []; this.teile = []; this.funde = []; this.t = 0; this.wachsT = 0; this.blitzT = 3; this.funkT = 0; this.lampen = [];
        this.achsen = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().fromArray(STELLE.a), V().fromArray(STELLE.n), V().fromArray(STELLE.c))); this.A = V().fromArray(STELLE.n).multiplyScalar(R); this.welt = new THREE.Quaternion(0, 0, 0, 0); this.mitte = V();
        this.ort = this.A.clone().multiplyScalar(1 + 6 / R).add(PLANET.mitte); this.ort.echt = true;                     // Mitte der Stelle auf der echten Kugel, für Karte und Marken
        this.stellen();
    }
    // Spielstand: z = [Nummer]: wann zerlegt, s = dasselbe für losen Schrott, l = liegende Segmente [x, y, z, Wert, Art, Größe], funk = Kowalski hat davon erzählt
    get st() { const s = this.G.state; let a = s.absturz; if (!a || typeof a !== 'object' || Array.isArray(a)) a = s.absturz = {}; for (const k of ['z', 's']) if (!a[k] || typeof a[k] !== 'object') a[k] = {}; if (!Array.isArray(a.l)) a.l = []; return a; }
    genommen(id) { return (this.G.state.schauFunde || []).includes(id); }
    // ---------- Lage ----------
    // Gruppe in die Welt legen, in der gerade gerechnet wird. Was lose herumliegt, kommt mit
    stellen() {
        const W = this.G.gfx.planet.welt, M = HIER.mitte; if (this.welt.equals(W) && this.mitte.x === M.x && this.mitte.y === M.y && this.mitte.z === M.z) return; const neu = this.welt.w !== 0 || this.welt.x !== 0 || this.welt.y !== 0; this.welt.copy(W); this.mitte.copy(M);
        const g = this.gruppe; _alt.copy(g.matrix).invert(); _q.copy(W).invert(); g.matrix.compose(_v.copy(this.A).applyQuaternion(_q).add(M), _q.multiply(this.achsen), _w.set(1, 1, 1)); g.updateMatrixWorld(true); _m.multiplyMatrices(g.matrix, _alt); _q.setFromRotationMatrix(_m);
        if (neu && this.G.funde) for (const f of this.G.funde.list) if (f.grund) { f.p.applyMatrix4(_m); f.mesh.quaternion.premultiply(_q); f.v.applyQuaternion(_q); if (f.zug) f.zug.von.applyMatrix4(_m); }
        for (const q of [...this.rumpf, ...this.teile]) this.messen(q);
    }
    messen(q) { q.g.updateMatrixWorld(true); q.um.copy(q.g.matrixWorld).invert(); if (q.w) q.w.c.copy(q.mitte).applyMatrix4(q.g.matrixWorld); }
    // Höhe des Bodens an der Stelle (x, z), in ihren Achsen
    hoehe(x, z) { const n = richtung(x, z); return (R + bodenHoehe(n.x, n.y, n.z)) * (n.x * STELLE.n[0] + n.y * STELLE.n[1] + n.z * STELLE.n[2]) - R; }
    // In den Boden gelegt: Ebene durch die Ecken der Grundfläche (halb so breit wie hx, halb so lang wie hz), so tief, dass keine Ecke in der Luft hängt
    hinlegen(g, x, z, gier, hx, hz = hx) {
        const s = Math.sin(gier), c = Math.cos(gier), H = (u, l) => this.hoehe(x + c * u + s * l, z - s * u + c * l), e = [H(hx, hz), H(-hx, hz), H(-hx, -hz), H(hx, -hz)], m = (e[0] + e[1] + e[2] + e[3]) / 4, a = (e[0] - e[1] - e[2] + e[3]) / 4 / hx, b = (e[0] + e[1] - e[2] - e[3]) / 4 / hz;
        const quer = V(c, a, -s).normalize(), l = V(s, b, c), hoch = l.clone().cross(quer).normalize(); l.crossVectors(quer, hoch); g.quaternion.setFromRotationMatrix(_m.makeBasis(quer, hoch, l));
        const tief = Math.min(0, e[0] - m - a * hx - b * hz, e[1] - m + a * hx - b * hz, H(0, 0) - m); g.position.set(x, m + Math.max(-0.45, tief), z); return g;
    }
    // ---------- Aufbauen ----------
    laden() { if (this.laedt || !hoehenDa()) return; this.laedt = true; wennDa('absturz', da => { if (da) this.bauen(); }); }
    bauen() {
        for (const q of STELLE.rumpf) {
            const g = new THREE.Group(), s = Math.sin(q.gier), c = Math.cos(q.gier), quer = V(c, q.quer, -s).normalize(), l = V(s, q.laengs, c), hoch = l.clone().cross(quer).normalize(); l.crossVectors(quer, hoch); g.quaternion.setFromRotationMatrix(_m.makeBasis(quer, hoch, l)); g.position.set(q.x, bettHoehe(q, 0, 0) - (q.x * q.x + q.z * q.z) / 2 / R, q.z);
            g.add(truemmerTeil(q.modell, WEIT, wrackMats())); this.gruppe.add(g); this.rumpf.push({ ...q, g, um: new THREE.Matrix4(), gitter: null, l0: q.l0, l1: q.id === 'bug' ? 15 : q.l1 });
        }
        // Rote Leuchte auf dem Mast des Bugs: Sie blinkt noch immer und ist von weitem zu sehen
        const bug = this.rumpf[2].g, s = this.feuer = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.3), color: 0xff3a20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(-1, 11.6, 6); bug.add(s);
        this.da = true; for (const q of this.rumpf) this.messen(q); this.fundeZeigen(); this.gitterT = 0;
    }
    // Teile und Loses anmelden, sobald Astro in der Nähe ist
    anmelden() {
        this.an = true; const st = this.st, jetzt = Date.now(); TEILE.forEach((t, k) => { if (!this.fort(st.z, k, jetzt)) this.teil(k); }); LOSE.forEach((p, k) => { if (!this.fort(st.s, k, jetzt)) this.loses(k); });
        for (const [x, y, z, w, typ, r] of st.l.slice(0, 80)) if ([x, y, z, w, r].every(Number.isFinite)) this.segment(_v.set(x, y, z).applyMatrix4(this.gruppe.matrix), w, String(typ), Math.max(0.3, Math.min(4, r)));
    }
    abmelden() {
        this.an = false; this.merken(); const W = this.G.wrecks; for (const q of this.teile) { q.g.removeFromParent(); const i = W.list.indexOf(q.w); if (i >= 0) W.list.splice(i, 1); if (W.target === q.w) W.target = null; } W.charges = W.charges.filter(c => !c.w.grund); this.teile.length = 0; const F = this.G.funde; for (const f of F.list.slice()) if (f.grund) F.weg(f);
    }
    // Was gerade am Boden liegt, für den Spielstand
    merken() { if (!this.teile || !this.G.funde || !this.G.funde.list.some(f => f.grund) && !this.an) return; const st = this.st; _m.copy(this.gruppe.matrix).invert(); st.l = this.G.funde.list.filter(f => f.grund && f.lose == null).map(f => [..._v.copy(f.p).applyMatrix4(_m).toArray().map(v => Math.round(v * 10) / 10), Math.round(f.wert), f.typ, Math.round(f.r * 100) / 100]); }
    fort(Z, k, jetzt) { const t = Z[k]; if (!t) return false; if (jetzt - t < NEU * 1000) return true; delete Z[k]; return false; }
    teil(k) {
        const t = TEILE[k], G = this.G, id = 'absturz-' + k, g = new THREE.Group(), m = truemmerTeil(t.m, WEIT_TEIL, wrackMats()), st = G.state; g.add(m); this.gruppe.add(g);
        const b = new THREE.Box3(); for (const [geo] of vorlage(t.m)[0]) { geo.computeBoundingBox(); b.union(geo.boundingBox); } this.hinlegen(g, t.x, t.z, t.gier, Math.min(1.4, b.max.x * 0.8), Math.min(2.6, b.max.z * 0.8)); const kugel = b.getBoundingSphere(new THREE.Sphere()), rep = (st.wreckRep || []).includes(id), typ = { id: t.seg, name: t.name, hp: t.hp, size: 1, panzer: !!t.panzer };
        const w = { id, sec: 0, lv: t.lv, type: typ, mesh: g, kasten: b, hp: wreckHp(t.lv, typ), max: wreckHp(t.lv, typ), reward: wreckReward(t.lv, typ) * (rep ? 1.5 : 1), repariert: rep, repProz: rep ? 1 : 0, r: kugel.radius * 0.8, c: V(), panzer: !!t.panzer && !(st.wreckOpen || []).includes(id), spin: V(), flash: 0, grund: true };
        const q = { k, t, g, w, um: new THREE.Matrix4(), mitte: kugel.center.clone(), b }; g.userData.wreck = w; this.teile.push(q); this.messen(q); G.wrecks.list.push(w); return q;
    }
    loses(k) { const r = zufall(700 + k * 37), [x, z] = LOSE[k], gr = 0.5 + r() * 0.45, f = this.segment(_v.set(x, this.hoehe(x, z) + gr * 0.4, z).applyMatrix4(this.gruppe.matrix), LOSE_WERT[0] + r() * (LOSE_WERT[1] - LOSE_WERT[0]), ['kapsel', 'modul', 'sat', 'stufe', 'sonde'][Math.floor(r() * 5)], gr); f.lose = k; return f; }
    segment(p, wert, typ, r) { const f = this.G.funde.segment(p, wert, typ, r); f.grund = true; return f; }
    // Ein Teil ist zerlegt (js/wrecks.js)
    zerlegt(w) {
        const i = this.teile.findIndex(q => q.w === w); if (i < 0) return; const q = this.teile[i], st = this.G.state; this.teile.splice(i, 1); this.st.z[q.k] = Date.now(); for (const k of ['wreckOpen', 'wreckRep']) st[k] = (st[k] || []).filter(x => x !== w.id); this.fundeZeigen(); this.merken();
        const f = this.funde.find(f => f.teil === q.k); if (f) setTimeout(() => { this.G.ui.flash(`Da liegt etwas: ${f.F.name}!`, true); this.G.sound.tone(880, 0.3, 'sine', 0.08, 1.5, 0.3); }, 2400);
    }
    // Loses eingesammelt (js/funde.js)
    geholt(f) { if (f.lose != null) this.st.s[f.lose] = Date.now(); }
    // Nach einer Stunde liegt Neues frei, aber nie vor Astros Augen
    nachwachsen(jetzt = Date.now()) { if (this.weit < RUHE) return; const st = this.st; TEILE.forEach((t, k) => { if (st.z[k] && !this.fort(st.z, k, jetzt) && !this.teile.some(q => q.k === k)) this.teil(k); }); LOSE.forEach((p, k) => { if (st.s[k] && !this.fort(st.s, k, jetzt)) this.loses(k); }); }
    // ---------- Funde für den Schauraum ----------
    fundeZeigen() {
        if (!this.da) return; for (const F of SCHAUFUNDE) {
            const o = FUNDORTE[F.id]; if (!o) continue; const i = this.funde.findIndex(f => f.F === F), soll = !this.genommen(F.id) && (o.teil == null || (!!this.st.z[o.teil] || !!this.st.frei)); if (soll === i >= 0) continue; if (!soll) { this.funde[i].g.removeFromParent(); this.funde.splice(i, 1); continue; }
            const g = new THREE.Group(), m = fundModell(o.modell, wrackMats()); g.add(m); if (o.rumpf) { this.rumpf.find(q => q.id === o.rumpf).g.add(g); g.position.set(...o.p); g.rotation.y = o.gier; } else { const t = TEILE[o.teil]; this.st.frei = 1; this.hinlegen(g, t.x, t.z, o.gier, 0.3); g.position.y += o.p[1]; this.gruppe.add(g); }
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.3), color: 0xffd34d, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.y = 0.35; s.scale.setScalar(1.6); g.add(s); g.updateMatrixWorld(true); this.funde.push({ F, g, s, m, teil: o.teil, label: o.label });
        }
    }
    bergen(f) {
        const G = this.G, st = G.state; if (this.genommen(f.F.id)) return; (st.schauFunde || (st.schauFunde = [])).push(f.F.id); const p = f.g.getWorldPosition(V()); for (let k = 0; k < 20; k++) G.wrecks.spark(p, 3); this.fundeZeigen(); G.sound.buy && G.sound.buy(); G.ui.flash(`Besonderer Fund geborgen: ${f.F.name}`, true); G.ui.ereignis(`${f.F.name} kommt in den Schauraum. Besucher geben jetzt mehr Trinkgeld`, 'ok'); G.radio('betrieb', 1, `Kowalski hier: ${f.F.funk}`); G.save();
    }
    // Ziele zum Laufen (js/bodenort.js), in den Metern des Landeplatzes. M = seine Lage in der Welt
    ziele(M) { if (!this.da || this.weit > 200) return []; return this.funde.map(f => { const p = f.g.getWorldPosition(_v); return { x: p.x - M.x, z: p.z - M.z, y: p.y - M.y + 0.5, r: 1.9, hoch: p.y - M.y, label: f.label, act: () => this.bergen(f) }; }); }
    // ---------- Laufen ----------
    // Lage in den Achsen eines Rumpfteils oder Teils, wenn sie in der Nähe ist
    drin(q, p, r) { const l = _w.copy(p).applyMatrix4(q.um), b = q.gitter || q.b; if (!b) return null; if (q.gitter) return l.x > b.x - r && l.z > b.z - r && l.x < b.x + b.b * MASCHE + r && l.z < b.z + b.t * MASCHE + r ? l : null; return l.x > b.min.x - r && l.x < b.max.x + r && l.z > b.min.z - r && l.z < b.max.z + r ? l : null; }
    // Kommt Astro hier nicht durch? p = seine Füße in der Welt, r = wie breit er ist
    zu(p, r) {
        if (!this.da || this.weit > 200) return false; this.stellen(); for (const q of this.rumpf) { const l = this.drin(q, p, r); if (l && q.gitter && q.gitter.zu(l.x, l.z, l.y + 0.55, l.y + 1.7, r * 0.8)) return true; }
        for (const q of this.teile) { const l = this.drin(q, p, r * 0.6 - 0.15); if (l && l.y < q.b.max.y - 0.45 && l.y > q.b.min.y - 2) return true; } return false;
    }
    // Trittfläche über dem Boden: Trümmer, Dächer, Container. p = Füße in der Welt → Höhe über den Füßen oder null
    tritt(p) {
        if (!this.da || this.weit > 200) return null; this.stellen(); let h = null; for (const q of this.rumpf) { const l = this.drin(q, p, 0); if (l && q.gitter) { const t = q.gitter.tritt(l.x, l.z, l.y + 0.5); if (t != null) h = Math.max(h ?? -1e9, t - l.y); } }
        for (const q of this.teile) { const l = this.drin(q, p, -0.1); if (l && l.y > q.b.max.y - 0.5) h = Math.max(h ?? -1e9, q.b.max.y - 0.05 - l.y); } return h;
    }
    // ---------- Fliegen ----------
    // Liegt an der Stelle n (Richtung, Rahmen des Depots) im Umkreis r ein Teil des Frachters?
    imWeg(n, r) {
        const k = n.x * STELLE.n[0] + n.y * STELLE.n[1] + n.z * STELLE.n[2]; if (k < 0.9999) return false; const x = (n.x * STELLE.a[0] + n.y * STELLE.a[1] + n.z * STELLE.a[2]) * R, z = (n.x * STELLE.c[0] + n.y * STELLE.c[1] + n.z * STELLE.c[2]) * R;
        for (const q of STELLE.rumpf) { const s = Math.sin(q.gier), c = Math.cos(q.gier), l = Math.max(q.l0, Math.min(q.id === 'bug' ? 15 : q.l1, (x - q.x) * s + (z - q.z) * c)); if (Math.hypot(x - q.x - s * l, z - q.z - c * l) < r + 6.5) return true; } const st = this.st; return TEILE.some((t, i) => !st.z[i] && Math.hypot(x - t.x, z - t.z) < r + 3);
    }
    // Schiff stößt gegen den Rumpf: Walze je Teil. Kleinere Teile schiebt es beiseite
    anstossen(p, vel, rad) {
        if (!this.da || this.weit > 400) return; for (const q of this.rumpf) { const l = _w.copy(p).applyMatrix4(q.um), z = Math.max(q.l0 + 3, Math.min(q.l1 - 3, l.z)), dx = l.x, dy = l.y - 3.3, dz = l.z - z, d = Math.hypot(dx, dy, dz), D = 5.4 + rad; if (d >= D || d < 1e-3) continue; const n = _v.set(dx / d, dy / d, dz / d).transformDirection(q.g.matrixWorld); p.addScaledVector(n, D - d); const vn = vel.dot(n); if (vn < 0) vel.addScaledVector(n, -vn * 1.2); }
    }
    // Segmente fallen und bleiben liegen (js/funde.js)
    fallen(f, dt) {
        if (f.ruht || !dt) return; const pl = this.G.gfx.planet, n = pl.senkrecht(f.p, _v), r = f.r * 0.42; f.v.addScaledVector(n, -FALL * dt); f.p.addScaledVector(f.v, dt); f.mesh.rotation.x += f.spin.x * dt; f.mesh.rotation.z += f.spin.z * dt; const h = pl.grund(f.p); if (h > r) return;
        f.p.addScaledVector(n, r - h); const vn = f.v.dot(n); if (vn < -0.8) { this.G.staub.wehen(f.p, 5, 0.4, 1.2, 0.5, 0.2); f.v.addScaledVector(n, -vn * 1.25).multiplyScalar(0.55); f.spin.multiplyScalar(0.6); } else { f.v.set(0, 0, 0); f.ruht = true; }
    }
    // ---------- Jedes Bild ----------
    leben(dt, cam) {
        const G = this.G; this.stellen(); this.weit = _v.copy(cam).applyMatrix4(_m.copy(this.gruppe.matrix).invert()).length(); if (this.weit < LADEN) this.laden(); this.gruppe.visible = this.da && this.weit < SEHEN; if (!this.da) { this.funk(dt); return; }
        if (this.weit < 1500 && this.rumpf.some(q => !q.gitter) && (this.gitterT += 1) % 3 === 0) { const q = this.rumpf.find(q => !q.gitter); q.gitter = new Gitter(vorlage(q.modell)[0]); }   // eins nach dem anderen, sonst ruckelt es
        if (!this.an && this.weit < AN && G.funde) this.anmelden(); else if (this.an && this.weit > AN + 400) this.abmelden();
        if (this.an && (this.wachsT -= dt) <= 0) { this.wachsT = 10; this.nachwachsen(); }
        this.t += dt; const an = this.t % 1.6 < 0.16; this.feuer.visible = an; this.feuer.scale.setScalar(Math.max(2.5, Math.min(60, this.weit * 0.022))); const M = rotLampe(); if (M) M.emissiveIntensity = an ? 9 : 0.5;
        for (const f of this.funde) { f.s.material.opacity = 0.25 + 0.3 * Math.max(0, Math.sin(this.t * 3)); beleben(f.m, this.t); }
        // Kabel sprühen ab und zu Funken
        if (dt && this.weit < 160 && (this.blitzT -= dt) <= 0) { const [i, x, y, z] = FUNKEN[Math.floor(Math.random() * FUNKEN.length)], p = _v.set(x, y, z).applyMatrix4(this.rumpf[i].g.matrixWorld).clone(); this.blitzT = 0.8 + Math.random() * 4; for (let k = 0; k < 7; k++) G.wrecks.spark(p, 2.4); if (G.camera.position.distanceTo(p) < 25) G.sound.noise(0.05, 3800, 0.05, 'highpass'); }
        if (this.weit < 400) lichtUpdate(this.rumpf, G.amBoden, dt || 0.016);
        this.funk(dt);
    }
    // Kowalski hat das Notsignal gehört: einmal, sobald Astro mit einem Schiff unterwegs ist
    funk(dt) { const G = this.G; if (!G.flying || G.probe || G.flight.landung || !dt || this.st.funk) return; if ((this.funkT += dt) < 45 && this.weit > 6000) return; this.st.funk = 1; G.ui.radio('Kowalski hier: Astro, ich empfange ein uraltes Notsignal, und zwar von unten, vom Planeten! Da muss ein Frachter liegen. Drück F1, auf der Sternkarte steht es als Absturzstelle.'); }
    get nah() { return this.da && this.weit < 180; }
}
const FUNKEN = [[0, 1.8, 7.0, -3.6], [0, 2.5, 3.0, -19.6], [1, 1.0, 5.4, 1.0], [1, 3.6, 5.6, -4.6], [1, 5.0, 3.6, 2.6], [2, 1.2, 5.8, -1.6]];   // Rumpfteil und Lage der Kabel

// ---------- Modelle der Funde ----------
let ROT = null; const rotLampe = () => ROT;
export function fundModell(name, T) {
    const g = new THREE.Group(); wennDa('absturz-funde', da => {
        if (!da) return; g.add(truemmerTeil(name, undefined, T)); g.traverse(o => { if (o.isMesh && o.material.name === 'leucht_rot') ROT = o.material; });
        if (name === 'kr_f_katze') { const p = new THREE.Group(); p.add(truemmerTeil('kr_f_pfote', undefined, T)); p.position.set(-0.135, 0.27, 0.03); p.name = 'pfote'; g.add(p); }
    }); return g;
}
// Die Katze winkt
export function beleben(g, t) { const p = g.getObjectByName('pfote'); if (p) p.rotation.x = -0.35 + Math.sin(t * 3.4) * 0.55; }
