// Astro räumt auf – Asteroidenfeld (Teil 13, T13-3): Riesen, mittlere und kleine Asteroiden mit fünf Erzen, dazu loses Geröll und die Bergbau-Boje.
// Seit T14-4 gibt es vier Felder. Gebaut wird ein Feld erst, wenn man in seine Nähe kommt, gezeichnet und gerechnet wird immer nur eins (waehle).
// Tief über dem Planeten und zu Fuß dort gilt statt der Felder das Bodenerz (js/bodenerz.js): dieselben Steine, halb im Staub versunken.
// Wo was steht, sagt der Bauplan in js/daten/erz.js. Die Formen liegen als Höhengitter in modelle/asteroiden.bin (werkstatt/asteroiden.py), das Aussehen macht js/felslook.js.
// Ein Vorkommen sind drei bis fünf Erzbrocken, die aus dem Fels wachsen. Bohrer, Skorpion und Schürfdrohnen lösen sie einzeln heraus (abbauen).
// Im Spielstand (st.erzfeld) steht nur, was gescannt ist (s) und was fehlt (w: je Asteroid [Bitmasken je Vorkommen, Zeitpunkt]). Nach einer Stunde ist ein Asteroid wieder voll, aber nie vor Astros Augen.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { asteroidMaterial, geroellMaterial, fernMaterial, fernFarbe, erzMaterial, texturenDa, U } from './felslook.js';
import { feldPlan, ERZ_FELDER, ERZE, ERZ, ERZFELD, KISTE, kistenText, inhalt, erzZone, strahlungBei } from './daten/erz.js';
import { ORTE } from './daten/orte.js';
import { HIER, PLANET } from './daten/planet.js';
import { rng } from './world.js';
import { flaeche } from './kern/oberflaeche.js';
import { Bodenerz, BODENFELD } from './bodenerz.js';
import { istBoden } from './daten/bodenerz.js';

const G_ = 129, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _w = V(), _q = new THREE.Quaternion(), OBEN = V(0, 1, 0), _m = new THREE.Matrix4();
// Welches Feld ist von welchem Ort aus zu sehen? An der Werft keins, dort bleibt das letzte eingestellt
const FELD_BEI = { depot: 0, raffinerie: 1, handel: 2, ...Object.fromEntries(ERZ_FELDER.map((F, i) => [F.id, i])) };
const FERN = [420, 28], _farbe = new THREE.Color();                          // ab so vielen Metern (oder Radien) wird ein Asteroid mit den anderen seiner Form zusammen gezeichnet
export const ERZ_NAH = 340;                                                 // so nah muss ein Asteroid sein, damit seine Erzbrocken gezeichnet werden (m bis zur Oberfläche)

// ---------- Höhengitter ----------
let HOEHEN = null;                                                          // Uint16: Form × Seite × 129 × 129
const seite = (k, s, t, o) => (k === 0 ? o.set(1, -t, -s) : k === 1 ? o.set(-1, -t, s) : k === 2 ? o.set(s, 1, t) : k === 3 ? o.set(s, -1, -t) : k === 4 ? o.set(s, -t, 1) : o.set(-s, -t, -1)).normalize();
export function radius(form, d) {                                           // Abstand der Oberfläche in Richtung d (Länge egal), bei Radius 1
    if (!HOEHEN) return 1; const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z); let k, s, t;
    if (ax >= ay && ax >= az) { k = d.x > 0 ? 0 : 1; s = (d.x > 0 ? -d.z : d.z) / ax; t = -d.y / ax; } else if (ay >= az) { k = d.y > 0 ? 2 : 3; s = d.x / ay; t = (d.y > 0 ? d.z : -d.z) / ay; } else { k = d.z > 0 ? 4 : 5; s = (d.z > 0 ? d.x : -d.x) / az; t = -d.y / az; }
    const n = G_ - 1, x = Math.min(n - 1e-4, (Math.atan(s) * 4 / Math.PI + 1) / 2 * n), y = Math.min(n - 1e-4, (Math.atan(t) * 4 / Math.PI + 1) / 2 * n), i = Math.max(0, x | 0), j = Math.max(0, y | 0), fx = x - i, fy = y - j, o = ((form * 6 + k) * G_ + j) * G_ + i, H = HOEHEN;
    return ((H[o] * (1 - fx) + H[o + 1] * fx) * (1 - fy) + (H[o + G_] * (1 - fx) + H[o + G_ + 1] * fx) * fy) / 32767.5;
}
const NETZE = {}, KARTEN = {};
// Netz einer Form, stufe 0 (128 Felder je Würfelkante) bis 4 (8 Felder)
export function netz(form, stufe) {
    const id = form * 10 + stufe; if (NETZE[id]) return NETZE[id]; const s = 1 << stufe, n = 128 / s, m = n + 1, pos = new Float32Array(6 * m * m * 3), nor = new Float32Array(6 * m * m * 3), idx = new Uint32Array(6 * n * n * 6); let q = 0;
    for (let k = 0; k < 6; k++) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const o = (k * m + j) * m + i; seite(k, Math.tan((i / n * 2 - 1) * Math.PI / 4), Math.tan((j / n * 2 - 1) * Math.PI / 4), _v).multiplyScalar(HOEHEN[((form * 6 + k) * G_ + j * s) * G_ + i * s] / 32767.5).toArray(pos, o * 3);
        if (i < n && j < n) { const a = o, b = o + 1, c = o + m, d = o + m + 1; idx.set((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], q); q += 6; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    { const a = g.attributes.normal.array, summe = new Map(); for (let k = 0; k < 6; k++) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (!i || !j || i === n || j === n) { const o = ((k * m + j) * m + i) * 3, h = `${Math.round(pos[o] * 1e4)},${Math.round(pos[o + 1] * 1e4)},${Math.round(pos[o + 2] * 1e4)}`, l = summe.get(h) || summe.set(h, [0, 0, 0, []]).get(h); l[0] += a[o]; l[1] += a[o + 1]; l[2] += a[o + 2]; l[3].push(o); }   // Nähte der Würfelseiten glätten
      for (const [x, y, z, L] of summe.values()) { const e = 1 / (Math.hypot(x, y, z) || 1); for (const o of L) { a[o] = x * e; a[o + 1] = y * e; a[o + 2] = z * e; } } }
    g.boundingSphere = new THREE.Sphere(V(), 1.9); return (NETZE[id] = g);
}
function hoehenbild(form) {                                                 // für den Eigenschatten im Shader
    if (KARTEN[form]) return KARTEN[form]; const n = 96, t = new THREE.CubeTexture(Array.from({ length: 6 }, (_, k) => { const a = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = THREE.DataUtils.toHalfFloat(radius(form, seite(k, (i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1, _v))); const d = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.HalfFloatType); return d; }));
    t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return (KARTEN[form] = t);
}

export class Asteroiden {
    constructor(G) {
        this.G = G; this.q = G.settings.quality; this.nah = []; this.k = -1;
        // je Feld eine Gruppe an seinem Ort, alles darin steht relativ dazu. lose = Bruchstücke im Flug, in Weltkoordinaten
        this.felder = ERZ_FELDER.map(F => { const g = new THREE.Group(); g.name = F.name; g.position.fromArray(ORTE[F.id].p); g.visible = false; G.scene.add(g); return { F, gruppe: g, O: g.position.clone(), B: V(...F.boje), liste: [], fern: [], gerolle: [], gebaut: false }; }); this.lose = new THREE.Group(); G.scene.add(this.lose); this.boden = new Bodenerz(this, G); this.da = false; this.t = 0; this.pulsT = -1; this.nachT = 0; this.flieger = []; this.gluht = null;
        if (!G.state.erzfeld || typeof G.state.erzfeld !== 'object') G.state.erzfeld = {}; const F = G.state.erzfeld; if (!Array.isArray(F.s)) F.s = []; if (!F.w || typeof F.w !== 'object') F.w = {};
        this.fertig = Promise.all([fetch(new URL('../modelle/asteroiden.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), ladeModell('erze'), ladeModell('boje')]).then(([b, erze, boje]) => { if (!b) { console.warn('Asteroiden: Formen fehlen'); return false; } HOEHEN = new Uint16Array(b); this.bojenModell = boje; this.aufbauen(erze); return texturenDa().then(() => { this.fertigDa = true; this.zeigen(); return true; }); });
    }
    get feld() { return this.k === BODENFELD ? this.boden.feld : this.felder[Math.max(0, this.k)]; }
    get amBoden() { return this.k === BODENFELD; }
    netz(form, stufe) { return netz(form, stufe); }
    hoehenbild(form) { return hoehenbild(form); }
    get F() { return this.feld.F; }
    get gruppe() { return this.feld.gruppe; }
    get liste() { return this.feld.liste; }
    get bojeOrt() { return this.feld.B; }
    // Daten aller Steine und die gemeinsamen Netze. Die Steine selbst baut bauen() je Feld
    aufbauen(erze) {
        const st = this.G.state; this.alle = []; this.nachId = new Map();
        for (const f of this.felder) for (const a of feldPlan(ERZ_FELDER.indexOf(f.F))) { const q = new THREE.Quaternion().fromArray(a.q), x = { a, m: null, c: V(...a.p), q, r: a.r, R: a.r * 1.85, inv: q.clone().invert(), stufe: 4, brocken: null, d: 1e9 }; f.liste.push(x); this.alle.push(x); this.nachId.set(a.id, x); }
        this.vorlagen = {}; if (erze) { erze.updateMatrixWorld(true); erze.traverse(o => { const m = /^(\w+?)_(\d)_LOD(\d)$/.exec(o.name); if (!m || !o.isMesh) return; ((this.vorlagen[m[1]] || (this.vorlagen[m[1]] = []))[+m[2]] || (this.vorlagen[m[1]][+m[2]] = []))[+m[3]] = o.geometry; }); }
        // Erzbrocken und das Geröll an ihrem Fuß: je Form und Stufe ein InstancedMesh, gefüllt wird nur, was nah ist. Sie wandern mit in das Feld, in dem man gerade ist
        this.saetze = {}; const bau = (id, mat, zahl) => (this.vorlagen[id] || []).forEach((l, k) => l.forEach((geo, s) => { const g = geo.clone(); g.setAttribute('aGlut', new THREE.InstancedBufferAttribute(new Float32Array(zahl * 2), 2)); const m = new THREE.InstancedMesh(g, mat, zahl); m.count = 0; m.frustumCulled = false; m.castShadow = s === 0; m.receiveShadow = true; this.saetze[`${id}_${k}_${s}`] = m; }));
        this.erzMat = {}; for (const e of ERZE) bau(e.id, this.erzMat[e.id] = erzMaterial(e.id), 150); bau('geroell', geroellMaterial(true), 260);
        this.da = true; this.nahT = 0; this.waehle(FELD_BEI[HIER.id] ?? 0);
        const jetzt = Date.now(); for (const id of Object.keys(st.erzfeld.w)) if (!this.nachId.has(+id) && !this.boden.nachId(+id)) delete st.erzfeld.w[id]; this.nachwachsen(jetzt, true);
    }
    // Das Feld einstellen, das von hier aus zählt
    waehle(k) {
        if (k === this.k) return; if (this.amBoden) this.boden.leeren(); this.k = k; const f = this.feld; this.bauen(f); for (const m of Object.values(this.saetze)) f.gruppe.add(m); this.fernSatz = null; this.satz = null; this.nahT = 0; this.nah = []; this.marken = null; this.pulsT = -1; U.uPuls.value.w = -1; this.gluht = null; this.gezeigt = []; this.zeigen();
    }
    zeigen() { for (const f of [...this.felder, this.boden.feld]) f.gruppe.visible = !!this.fertigDa && f === this.feld; }
    // Steine, Geröll und Boje eines Felds, einmal je Feld
    bauen(f) {
        if (f.gebaut) return; f.gebaut = true;
        for (const x of f.liste) { const a = x.a, m = x.m = new THREE.Mesh(netz(a.form, 4), asteroidMaterial(a, hoehenbild(a.form), this.q)); m.position.copy(x.c).sub(f.O); m.quaternion.copy(x.q); m.scale.setScalar(a.r); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = true; m.name = 'asteroid ' + a.name; f.gruppe.add(m); }
        // weit weg: ein InstancedMesh je Form, welche Steine drin sind, entscheidet update()
        f.fern = [0, 1, 2, 3].map(k => { const n = f.liste.filter(x => x.a.form === k).length, m = new THREE.InstancedMesh(netz(k, 3), fernMaterial(k, hoehenbild(k)), Math.max(1, n)); m.setColorAt(0, fernFarbe(f.liste[0].a)); m.count = 0; m.frustumCulled = false; m.name = 'asteroiden fern ' + k; f.gruppe.add(m); return m; });
        this.geroell(f); if (this.bojenModell) this.bojeBauen(f); f.gruppe.updateMatrixWorld(true);
    }
    // Bergbau-Boje (werkstatt/boje.py): Ladepunkt und Sprungziel, das Leuchtfeuer blinkt
    bojeBauen(feld) {
        const W = { container_boje: [0xc7711c, 0.5, 0.2], haut_hell: [0xa9adb0, 0.48, 0.2], metall_boje: [0x8c9298, 0.34, 0.9], haut_dunkel: [0x25282c, 0.55, 0.5], haut_solar: [0x1b2b52, 0.24, 0.5] }, M = this.bojeMat || (this.bojeMat = {}), lod = new THREE.LOD(), m = this.bojenModell.clone();
        if (!this.blink) this.blink = new THREE.MeshStandardMaterial({ name: 'leucht_amber', color: 0x120b03, emissive: 0xffa52e, emissiveIntensity: 1.6, roughness: 0.4 }); M.leucht_amber = this.blink; M.leucht_tuerkis = M.leucht_tuerkis || new THREE.MeshStandardMaterial({ name: 'leucht_tuerkis', color: 0x03100e, emissive: 0x2ee6c5, emissiveIntensity: 1.5, roughness: 0.4 });
        const L = [0, 1].map(k => m.getObjectByName('boje_LOD' + k)); if (!L[0]) return; L.forEach((o, k) => { if (!o) return; o.removeFromParent(); o.position.set(0, 0, 0); o.traverse(t => { if (!t.isMesh) return; const n = t.material.name; t.material = M[n] || (M[n] = flaeche(n, { color: W[n][0], roughness: W[n][1], metalness: W[n][2], klarlack: n === 'container_boje' ? 0.25 : 0 })); t.castShadow = k === 0; t.receiveShadow = true; }); lod.addLevel(o, k * 55); });
        if (feld.boden) { lod.name = 'messboje'; return lod; } lod.position.copy(feld.B).sub(feld.O); lod.rotation.y = -ERZFELD.richtung + .5; lod.name = 'erzboje'; feld.gruppe.add(lod); feld.boje = lod;
    }
    bojeFuerBoden() { return this.bojenModell ? this.bojeBauen(this.boden.feld) : null; }
    // loses Geröll rund um die Riesen
    geroell(f) {
        const mat = this.geroellMat || (this.geroellMat = geroellMaterial()), o = new THREE.Object3D(), viel = this.q === 'low' ? 90 : this.q === 'mid' ? 190 : 300;
        f.liste.filter(x => x.a.art === 'riese').forEach((x, g) => { const r = rng(7700 + f.F.ab + g), je = [0, 1, 2, 3].map(() => []), alle = [];
            for (let i = 0; i < viel; i++) { const s = 0.25 + 2.6 * r() ** 4, p = V(r() - .5, (r() - .5) * .55, r() - .5).normalize().multiplyScalar(x.r * 1.25 + 6 + 150 * r() ** 1.4).add(x.c); if (f.liste.some(y => y.c.distanceToSquared(p) < (y.r * 1.5 + s) ** 2)) continue; o.position.copy(p).sub(f.O); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(s); o.updateMatrix(); je[i % 4].push(o.matrix.clone()); if (s > 0.7) alle.push({ p, r: s * 0.95 }); }
            je.forEach((L, form) => { const m = new THREE.InstancedMesh(netz(form, 4), mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.receiveShadow = true; f.gruppe.add(m); f.gerolle.push(m); }); x.geroell = alle; });
    }
    // ---------- Geometrie ----------
    lokal(x, p, o) { return o.copy(p).sub(x.c).applyQuaternion(x.inv); }
    // Höhe von p über der Oberfläche (m, innen negativ)
    hoehe(x, p) { this.lokal(x, p, _w); const l = _w.length(); return l - x.r * radius(x.a.form, l > 1e-6 ? _w : OBEN); }
    // Punkt auf der Oberfläche in Richtung d (im Stein) und die Flächenrichtung dort, in Weltkoordinaten
    oberflaeche(x, d, weite = 1) {
        const f = x.a.form, n = d.clone().normalize(), t1 = V().crossVectors(Math.abs(n.y) < .9 ? OBEN : V(1, 0, 0), n).normalize(), t2 = V().crossVectors(n, t1), e = weite / x.r, P = q => { q.normalize(); return q.multiplyScalar(radius(f, q) * x.r); };
        const p = P(n.clone()), a = P(n.clone().addScaledVector(t1, e)), b = P(n.clone().addScaledVector(t1, -e)), c = P(n.clone().addScaledVector(t2, e)), g = P(n.clone().addScaledVector(t2, -e)), nn = a.sub(b).cross(c.sub(g)).normalize(); if (nn.dot(n) < 0) nn.negate();
        return { p: p.applyQuaternion(x.q).add(x.c), n: nn.applyQuaternion(x.q) };
    }
    // Erzbrocken eines Asteroiden mit fester Lage: der größte in der Mitte, die anderen darum herum
    brockenVon(x) {
        if (x.brocken) return x.brocken; const L = []; x.fuss = [];
        x.a.vorkommen.forEach((v, k) => { const r = rng(x.a.id * 97 + k * 13 + 5), d = V(...v.d), t1 = V().crossVectors(Math.abs(d.y) < .9 ? OBEN : V(1, 0, 0), d).normalize(), t2 = V().crossVectors(d, t1), s0 = v.s * Math.min(1, x.r / 7), mitte = this.oberflaeche(x, d, 1.5);
            for (let b = 0; b < v.n; b++) { const w = v.w + b * 2.1 + r() * .5, ab = b ? (0.95 + r() * .45) * s0 / x.r : 0, o = this.oberflaeche(x, d.clone().addScaledVector(t1, Math.cos(w) * ab).addScaledVector(t2, Math.sin(w) * ab), .6), s = s0 * (b ? .58 + r() * .3 : 1.05), auf = o.n.clone().lerp(mitte.n, .5).addScaledVector(o.p.clone().sub(mitte.p), b ? .22 / s0 : 0).normalize();
                const q = new THREE.Quaternion().setFromUnitVectors(OBEN, auf).multiply(_q.setFromAxisAngle(OBEN, r() * 6.283)), p = o.p.clone().addScaledVector(o.n, -.10 * s);
                L.push({ x, k, b, erz: v.erz, p, q, s, form: Math.floor(r() * 3), mitte: p.clone().addScaledVector(auf, .42 * s), r: .62 * s, auf, glut: 0 }); }
            const q = new THREE.Quaternion().setFromUnitVectors(OBEN, mitte.n).multiply(_q.setFromAxisAngle(OBEN, r() * 6.283)); x.fuss.push({ p: mitte.p.clone().addScaledVector(mitte.n, -.04), q, s: s0 * 1.75, form: k % 3 }); });
        return (x.brocken = L);
    }
    weg(x) { const w = this.G.state.erzfeld.w[x.a.id]; return w ? w[0] : []; }
    steht(b) { return !((this.weg(b.x)[b.k] | 0) & (1 << b.b)); }
    rest(x) { return this.brockenVon(x).filter(b => this.steht(b)); }
    inhalt(x) { return inhalt(x.a, this.weg(x)); }
    gescannt(x) { return this.G.state.erzfeld.s.includes(x.a.id); }
    // ---------- Zielen ----------
    // Was liegt auf dem Strahl? { x Asteroid, p Punkt, d Entfernung, b Erzbrocken oder null }
    strahl(o, dir, weit, dick = 0) {
        if (!this.da) return null; let best = null;
        for (const x of this.liste) { const oc = _v.copy(x.c).sub(o), t = oc.dot(dir), q2 = oc.lengthSq() - t * t; if (q2 > (x.R + dick) ** 2 || t < -x.R || t - x.R > weit) continue;
            const hin = Math.max(0, t - Math.sqrt(Math.max(0, x.R * x.R - q2))), her = Math.min(weit, t + x.R); let d = hin, p = V(), h = 0, ok = false;
            for (let i = 0; i < 90 && d <= her; i++) { h = this.hoehe(x, p.copy(o).addScaledVector(dir, d)); if (h < .05) { ok = true; break; } d += Math.max(.06, h * .55); }
            if (ok && d <= weit && (!best || d < best.d)) best = { x, p, d, b: null };
            if (hin < 400) for (const b of x.brocken || (weit < 400 ? this.brockenVon(x) : [])) { const bo = _w.copy(b.mitte).sub(o), bt = bo.dot(dir), r = b.r + dick; if (bt < 0 || bt - b.r > weit || bo.lengthSq() - bt * bt > r * r || !this.steht(b)) continue; const bd = Math.max(0, bt - Math.sqrt(Math.max(0, b.r * b.r - (bo.lengthSq() - bt * bt)))); if (!best || bd < best.d + .35) best = { x, p: o.clone().addScaledVector(dir, bd), d: bd, b }; } }
        return best;
    }
    // nächster stehender Erzbrocken zu einem Punkt
    naechster(x, p, frei) { let best = null, bd = Infinity; for (const b of this.rest(x)) { if (frei && !frei(b)) continue; const d = b.mitte.distanceToSquared(p); if (d < bd) { bd = d; best = b; } } return best; }
    // ---------- Abbauen ----------
    abbauen(b) {
        const st = this.G.state, W = st.erzfeld.w, w = W[b.x.a.id] || (W[b.x.a.id] = [b.x.a.vorkommen.map(() => 0), 0]); if (!this.steht(b)) return 0;
        w[0][b.k] = (w[0][b.k] | 0) | (1 << b.b); w[1] = Date.now(); this.nahT = 0; b.glut = 0; return ERZ[b.erz].stueck;
    }
    nachwachsen(jetzt = Date.now(), sofort = false) {
        const G = this.G, W = G.state.erzfeld.w, wo = this.blick(), voll = [];
        for (const id of Object.keys(W)) { const x = this.nachId.get(+id) || this.boden.nachId(+id); const c = x && istBoden(+id) ? this.boden.lage(x.n, PLANET.r, V()) : x && x.c; if ((jetzt - W[id][1]) / 1000 < ERZFELD.nachwachsen || (!sofort && c.distanceTo(wo) - x.r < ERZFELD.ruhe)) continue; delete W[id]; voll.push(x); this.nahT = 0; } return voll;
    }
    // ---------- Scanner ----------
    // Welle vom Ort p: alle Asteroiden in Reichweite sind danach bekannt. Gibt die neu gescannten zurück, der nächste zuerst
    scan(p, weit) {
        if (!this.da) return null; const F = this.G.state.erzfeld, da = this.liste.map(x => [x, p.distanceTo(x.c) - x.r]).filter(q => q[1] < weit).sort((a, b) => a[1] - b[1]).map(q => q[0]); if (!da.length) return null;
        const neu = da.filter(x => !F.s.includes(x.a.id)); neu.forEach(x => F.s.push(x.a.id)); this.boden.merken(); this.pulsT = 0; U.uPuls.value.set(p.x, p.y, p.z, 0); this.pulsWeit = weit; this.marken = da.flatMap(x => this.rest(x).filter((b, i, L) => L.findIndex(q => q.k === b.k) === i)).filter(b => b.mitte.distanceTo(p) < weit + 20); return { da, neu };
    }
    // ---------- Kollision ----------
    anstossen(pos, vel, rad) {
        if (!this.da) return false; let hat = false;
        { const d = _v.copy(pos).sub(this.bojeOrt), q = Math.hypot(d.x, d.z), r = 1.25 + rad; if (q < r && q > 1e-4 && Math.abs(d.y) < 3.2) { const n = V(d.x / q, 0, d.z / q), v = vel.dot(n); pos.addScaledVector(n, r - q); if (v < 0) vel.addScaledVector(n, -v); hat = true; } }
        for (const x of this.nah) { if (x.c.distanceToSquared(pos) > (x.R + rad) ** 2) continue; const h = this.hoehe(x, pos) - rad;
            if (h < 0) { const o = this.oberflaeche(x, this.lokal(x, pos, V()), Math.max(.8, rad * .7)), n = o.n; pos.addScaledVector(n, -h * Math.max(.6, n.dot(_v.copy(pos).sub(x.c).normalize()))); if (this.hoehe(x, pos) < rad - .3) pos.sub(x.c).setLength(x.r * radius(x.a.form, this.lokal(x, _v.copy(pos).add(x.c), _w)) + rad).add(x.c); const v = vel.dot(n); if (v < 0) vel.addScaledVector(n, -v); hat = true; }
            if (rad < 3 && x.brocken) for (const b of x.brocken) { const dd = b.mitte.distanceTo(pos), r = b.r * .8 + rad; if (dd < r && dd > 1e-4 && this.steht(b)) { const n = _v.copy(pos).sub(b.mitte).divideScalar(dd); pos.addScaledVector(n, r - dd); const v = vel.dot(n); if (v < 0) vel.addScaledVector(n, -v); hat = true; } }
            if (x.geroell && rad < 3) for (const g of x.geroell) { const dd = g.p.distanceTo(pos), r = g.r + rad; if (dd < r && dd > 1e-4) { const n = _v.copy(pos).sub(g.p).divideScalar(dd); pos.addScaledVector(n, r - dd); const v = vel.dot(n); if (v < 0) vel.addScaledVector(n, -v); hat = true; } } }
        return hat;
    }
    blick() { const G = this.G; return G.flying && G.flight.holder ? G.flight.holder.position : G.player.pos; }
    strahlung(p) { return strahlungBei(p.x, p.y, p.z); }
    // Einmalige Nachricht für alle, die schon Erz verkauft haben: Es gibt neue Felder
    funk(dt) { const G = this.G, Z = G.state.stat; if (Z.felderFunk || !(Z.erz >= 100) || !G.playing || G.paused) return; this.funkT = (this.funkT || 0) + dt; if (this.funkT > 40) { Z.felderFunk = 1; G.ui.radio('Kowalski hier: Unsere Scouts haben neue Asteroidenfelder gefunden, jetzt sind es vier. Das nächste liegt nur 6 Kilometer vom Depot. Das wertvollste ist das Fernfeld, 30 Kilometer weit weg: Platin und Helium-3, aber harte Strahlung. Schau auf die Sternkarte im Orbi, Taste F1.'); } }
    anBoje(p) { return p.distanceTo(this.bojeOrt) < (this.amBoden ? 12 : 32); }
    // Ankunft mit dem Sprungtor: neben der Boje, Blick ins Feld
    ankunft(k = this.k) { const b = this.felder[k].B.clone(), d = V(Math.cos(ERZFELD.richtung), 0, Math.sin(ERZFELD.richtung)); return { p: b.clone().addScaledVector(d, -16).add(V(d.z * 7, 2, -d.x * 7)), d }; }
    inhaltText(x, kurz) { const o = this.inhalt(x), L = ERZE.filter(e => o[e.id]).map(e => `${e.name} ${kistenText(o[e.id])}`); return L.length ? L.join(' · ') + (kurz ? '' : ' Kisten') : 'leer geräumt'; }
    zone(p = this.blick()) { return erzZone(p.x, p.y, p.z); }
    // ---------- Jedes Bild ----------
    update(dt) {
        const G = this.G; U.uZeit.value += dt; if (!this.da) return; const cam = G.gfx.weltKamera ? G.gfx.weltKamera().position : G.camera.position; { const k = this.boden.hier(cam) ? BODENFELD : FELD_BEI[HIER.id] ?? (this.amBoden ? 0 : undefined); if (k !== undefined) this.waehle(k); if (this.amBoden) this.boden.update(cam); } this.funk(dt); this.t += dt;
        // Netze nach Entfernung: ein Feld des Netzes soll höchstens rund 10 Bildpunkte breit sein
        const grob = this.q === 'high' ? .011 : this.q === 'mid' ? .017 : .05, L = [];
        for (const x of this.liste) { x.d = Math.max(1.5, x.c.distanceTo(cam) - x.r * 1.05); let s = Math.floor(Math.log2(Math.max(1, x.d * grob / (x.r * Math.PI / 256)))); s = Math.max(this.q === 'low' ? 1 : 0, Math.min(4, s)); if (s !== x.stufe && !(s === x.stufe - 1 && x.d > 40 && x.d * grob / (x.r * Math.PI / 256) > (1 << x.stufe) * .9)) { x.stufe = s; x.m.geometry = netz(x.a.form, s); } x.m.castShadow = x.d < 90; { const ab = Math.max(FERN[0], x.r * FERN[1]); x.fern = !this.amBoden && x.d > (x.fern ? ab * .92 : ab); x.m.visible = !x.fern; } if (x.d < ERZ_NAH || x.c.distanceTo(this.blick()) < x.R + 130) L.push(x); }
        this.nah = L; { const satz = this.liste.map(x => +x.fern).join(''); if (satz !== this.fernSatz) { this.fernSatz = satz; for (const m of this.feld.fern) m.count = 0; for (const x of this.liste) if (x.fern) { const m = this.feld.fern[x.a.form]; m.setMatrixAt(m.count, x.m.matrix); m.setColorAt(m.count++, fernFarbe(x.a, _farbe)); } for (const m of this.feld.fern) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } } }
        { const f = this.feld, grobe = HIER.id === f.F.id ? 3 : 4; f.fern.forEach((m, k) => { m.geometry = netz(k, grobe); }); _w.copy(cam).sub(f.O); for (const m of f.gerolle) m.visible = m.boundingSphere.center.distanceTo(_w) < 1300; if (f.boje) f.boje.visible = f.boje.position.distanceTo(_w) < 2500; }
        if (this.blink) this.blink.emissiveIntensity = (this.t % 1.6) < .22 ? 5 : .5;
        // Scanner-Welle und leuchtende Umrisse
        if (this.pulsT >= 0) { this.pulsT += dt; const w = this.pulsT * 95; U.uPuls.value.w = w; if (this.pulsT > 9) { this.pulsT = -1; U.uPuls.value.w = -1; this.marken = null; this.nahT = 0; } }
        this.nahT -= dt; const s = L.map(x => x.a.id + (x.d < 70 ? 'n' : 'f')).join(); if (s !== this.satz || this.nahT <= 0) { this.satz = s; this.nahT = 1e9; this.fuellen(); }
        if (this.gluht || this.pulsT >= 0) this.gluehen(dt);
        for (let i = this.flieger.length - 1; i >= 0; i--) { const f = this.flieger[i]; f.t += dt / f.dur; const z = f.ziel(), e = Math.min(1, f.t); if (e >= 1) { this.lose.remove(f.m); this.flieger.splice(i, 1); f.an && f.an(); continue; } if (e > 0) { const k = e * e * (3 - 2 * e); f.m.visible = true; f.m.position.copy(f.von).addScaledVector(f.weg, Math.sin(Math.min(1, e * 1.6) * Math.PI / 2) * (1 - k)).lerp(z, k); f.m.rotation.x += dt * f.dreh; f.m.rotation.z += dt * f.dreh * .7; f.m.scale.setScalar(f.s * (1 - .45 * k)); } }
        if (dt) { this.nachT += dt; if (this.nachT > 20) { this.nachT = 0; this.nachwachsen(); } }
    }
    // Erzbrocken der nahen Asteroiden in die InstancedMeshes schreiben
    fuellen() {
        const n = {}; this.gezeigt = []; const rein = (id, p, q, s, b) => { const f = this.saetze[id], i = n[id] | 0; if (!f || i >= f.instanceMatrix.count) return; n[id] = i + 1; f.setMatrixAt(i, _m.compose(_w.copy(p).sub(this.feld.O), q, _v.setScalar(s))); f.geometry.attributes.aGlut.setXY(i, 0, 0); if (b) this.gezeigt.push([b, f, i]); };
        for (const x of [...this.nah].sort((a, b) => a.d - b.d)) { if (x.d > ERZ_NAH) continue; const s = x.d < 70 ? 0 : 1; for (const b of this.brockenVon(x)) if (this.steht(b)) rein(`${b.erz}_${b.form}_${s}`, b.p, b.q, b.s, b); if (x.d < 160) for (const f of x.fuss) rein(`geroell_${f.form}_${s}`, f.p, f.q, f.s); }
        for (const [id, f] of Object.entries(this.saetze)) { f.count = n[id] | 0; f.visible = f.count > 0; f.instanceMatrix.needsUpdate = true; f.geometry.attributes.aGlut.needsUpdate = true; }
    }
    gluehen(dt) {
        const P = U.uPuls.value; let rest = false;
        for (const [b, f, i] of this.gezeigt || []) { if (b !== this.gluht && b.glut > 0) b.glut = Math.max(0, b.glut - dt * .6); const d = this.pulsT >= 0 ? P.w - b.mitte.distanceTo(P) : -1, sc = d > 0 && d < this.pulsWeit + 700 ? Math.min(1, d / 6) * Math.max(0, 1 - this.pulsT / 9) : 0, a = f.geometry.attributes.aGlut; if (a.getX(i) !== b.glut || a.getY(i) !== sc) { a.setXY(i, b.glut, sc); a.needsUpdate = true; } if (b.glut > 0) rest = true; }
        if (!rest && this.pulsT < 0) this.gluht = null;
    }
    heiss(b, k) { b.glut = Math.max(b.glut, k); this.gluht = b; }
    // Bruchstücke fliegen vom Brocken b zum Ziel (Funktion → Ort), an = wenn das letzte da ist
    fliegen(b, ziel, zahl = 6, an) {
        const r = Math.random; for (let i = 0; i < zahl; i++) { const V0 = this.vorlagen[b.erz]; if (!V0) break; const m = new THREE.Mesh(V0[i % 3][1], this.erzMat[b.erz]), weg = V(r() - .5, r() - .5, r() - .5).multiplyScalar(1.6).addScaledVector(b.auf, 1.2 + r()); m.position.copy(b.mitte); m.rotation.set(r() * 6, r() * 6, 0); m.castShadow = true; m.visible = false; this.lose.add(m);
            this.flieger.push({ m, von: b.mitte.clone().add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(b.r)), weg, ziel, t: -.05 * i, dur: .75 + r() * .3 + Math.min(1.2, b.mitte.distanceTo(ziel()) / 25), dreh: 3 + r() * 5, s: b.s * (.16 + r() * .14), an: i === zahl - 1 ? an : null }); }
    }
}
