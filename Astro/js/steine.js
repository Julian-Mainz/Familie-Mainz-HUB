// Astro räumt auf – Teil 15 (T15-2): was unten auf dem Planeten liegt und fliegt. Steine und Brocken, dazu der Staub beim Landen und Astros Fußspuren.
// Die Steine liegen überall auf der Kugel fest: Sie ist in Felder von rund 24 m geteilt, und was in einem Feld liegt, folgt aus seiner Nummer. Gezeichnet wird nur, was in der Nähe ist, kleine Steine verschwinden früher als große.
// Alles steht im Rahmen des Depots (echt) ab einem Anker in der Nähe, deshalb stimmt es in jeder Welt.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { bodenHoehe, bodenNatur, platte, hoehenDa } from './daten/boden.js';
import { lage, geraeumt } from './daten/absturz.js';
import { geraeumt as amPosten } from './daten/posten.js';
import { tex } from './gfx.js';
import { SCHEIN, SCHEIN_GLSL, scheinUniforms, scheinSetzen, scheinAus } from './roverlicht.js';
import { mergeVertices } from '../vendor/utils/BufferGeometryUtils.js';

const R = PLANET.r, FELD = 24, WEIT = 260, KLEIN = 0.4, FORMEN = 4, MENGE = [1500, 260], AB_HIER = 170;   // Feldgröße, Sichtweite (m), Grenze zwischen kleinen und großen Steinen, Formen, Plätze je Form, Höhe, ab der die Steine erscheinen
const zufall = s => () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
const HOCH = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Vector3();
const reicht = r => Math.min(WEIT, 45 + r * 230);                       // so weit weg ist ein Stein noch zu sehen (m)

// Ein Brocken: Kugel, von der Ebenen Stücke abschneiden, mit leichten Dellen. fein = Unterteilung
function form(nr, fein) {
    const r = zufall(991 + nr * 77), ge = mergeVertices(new THREE.IcosahedronGeometry(1, fein).deleteAttribute('normal').deleteAttribute('uv')), q = ge.attributes.position, E = Array.from({ length: 9 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.6 + r() * 0.3]), s = r() * 50, k = [0.85 + r() * 0.5, 0.6 + r() * 0.3, 0.85 + r() * 0.5];
    for (let i = 0; i < q.count; i++) { _v.fromBufferAttribute(q, i); let l = 1; for (const [e, t] of E) { const c = _v.dot(e); if (c > 0.01) l = Math.min(l, t / c); } l *= 1 + 0.05 * Math.sin(_v.x * 9 + s) * Math.sin(_v.y * 8 + s * 2) + 0.03 * Math.sin(_v.z * 21 + s); q.setXYZ(i, _v.x * l * k[0], _v.y * l * k[1], _v.z * l * k[2]); }
    ge.computeVertexNormals(); ge.computeBoundingBox(); return ge;
}
// Eine Gruppe an einen Anker A (echt, ab Mittelpunkt) in die Welt legen, in der gerade gerechnet wird
function legen(g, A, planet) { _q.copy(planet.welt).invert(); g.position.copy(A).applyQuaternion(_q).add(HIER.mitte); g.quaternion.copy(_q); g.updateMatrixWorld(true); }

export class Steine {
    constructor(G) {
        this.G = G; this.gruppe = new THREE.Group(); this.gruppe.name = 'steine'; this.gruppe.visible = false; G.scene.add(this.gruppe); this.felder = new Map(); this.A = new THREE.Vector3(); this.letzt = null; this.k = 0; this.P = null; this.nah = [];
        const U = G.gfx.planet.boden.material.uniforms; this.uAnker = { value: new THREE.Vector3() };
        const mat = this.mat = new THREE.ShaderMaterial({ uniforms: { tB: U.tB, uSonne: U.uSonne, tF: { value: tex('ast-fels.jpg', false) }, uAnker: this.uAnker, uAuge: { value: new THREE.Vector3() }, ...scheinUniforms() },
            vertexShader: `uniform vec3 uAnker; varying vec3 vN, vO, vM, vL; varying float vH;
void main(){ mat3 m = mat3(instanceMatrix); vec3 q = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); vN = normalize(m * (normal / max(q, 1e-6))); vO = position * sqrt(q.x); vH = position.y; vec4 p = instanceMatrix * vec4(position, 1.); vL = p.xyz; vM = p.xyz + uAnker; gl_Position = projectionMatrix * modelViewMatrix * p; }`,
            fragmentShader: `${SCHEIN_GLSL}uniform sampler2D tB, tF; uniform vec3 uSonne, uAuge; varying vec3 vN, vO, vM, vL; varying float vH;
float gross(vec3 p, vec3 w, float gr, float dreh){ float c = cos(dreh), s = sin(dreh); mat2 D = mat2(c, s, -s, c); vec3 q = p / gr; return dot(vec3(texture2D(tB, D * q.zy + dreh).z, texture2D(tB, D * q.xz + dreh * 1.7).z, texture2D(tB, D * q.xy + dreh * 2.3).z), w) - .5; }
void main(){
  vec3 n = normalize(vM), a = pow(abs(n), vec3(6.)); a /= a.x + a.y + a.z; float A = gross(vM, a, 7300., .4), meer = smoothstep(-.10, .13, gross(vM, a, 31000., 1.2) + A * .35);
  vec3 N = normalize(vN), w = pow(abs(N), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vO / 1.7; float f = dot(texture2D(tF, q.zy).rgb * w.x + texture2D(tF, q.xz).rgb * w.y + texture2D(tF, q.xy).rgb * w.z, vec3(.33));
  N = normalize(N + (vec3(dFdx(f), dFdy(f), 0.) * 2.));
  vec3 V = normalize(uAuge - vL); float s = dot(N, uSonne), l = (s + sqrt(s * s + .006)) * .5, v = max(dot(N, V), .0);
  vec3 farbe = mix(vec3(.118, .119, .128), vec3(.300, .287, .268), meer) * (1. + A * 1.1) * (.55 + f * 1.45);
  float mond = l * mix(1., 2. / max(l + v, .28) * .62, .35), ecke = smoothstep(-.35, .35, vH) * .6 + .4;
  gl_FragColor = vec4(max(farbe * (mond * vec3(1., .955, .885) * 1.75 + vec3(.03, .034, .042) * ecke + vec3(1., .93, .80) * 2.1 * schein(vL, N) * (1. - .75 * min(1., l * 1.6))), 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
        this.netze = [1, 4].map((fein, g) => Array.from({ length: FORMEN }, (_, i) => { const m = new THREE.InstancedMesh(form(i, fein), mat, MENGE[g]); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.gruppe.add(m); return m; }));
        this.hoch = this.netze[1].map(m => m.geometry.boundingBox.max.y);
    }
    // Feld der Kugel, in dem die Richtung n liegt: Seite des Würfels und zwei Nummern
    feldBei(n) { const a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z), s = a >= b && a >= c ? 0 : b >= c ? 1 : 2, h = s === 0 ? n.x : s === 1 ? n.y : n.z, u = s === 0 ? n.y : n.x, v = s === 2 ? n.y : n.z, f = R / FELD; return [s * 2 + (h < 0 ? 1 : 0), Math.floor(Math.atan2(u, Math.abs(h)) * f), Math.floor(Math.atan2(v, Math.abs(h)) * f)]; }
    feld([s, i, j]) {
        const k = s + ',' + i + ',' + j, da = this.felder.get(k); if (da) return da; const r = zufall((Math.imul(s + 1, 73856093) ^ Math.imul(i, 19349663) ^ Math.imul(j, 83492791)) | 0), L = [], voll = r(), n = Math.floor(2 + 7 * voll * voll + (voll > 0.9 ? 9 : 0)), f = FELD / R, h = s & 1 ? -1 : 1, seite = s >> 1; r();
        for (let q = 0; q < n; q++) {
            const u = Math.tan((i + r()) * f), v = Math.tan((j + r()) * f), g = r(), p = new THREE.Vector3(...(seite === 0 ? [h, u, v] : seite === 1 ? [u, h, v] : [u, v, h])).normalize(), gr = 0.07 + 0.42 * g ** 3 + (r() > 0.955 ? 0.4 + 1.9 * r() ** 2 : 0), form = Math.floor(r() * FORMEN), dreh = r() * 6.283, tief = 0.1 + r() * 0.25;
            const q0 = lage(p.x, p.y, p.z); if (q0 && geraeumt(q0[0], q0[1], gr) || amPosten(p.x, p.y, p.z, gr)) continue;                          // an der Absturzstelle hat der Frachter den Boden freigefegt
            const hoehe = bodenNatur(p.x, p.y, p.z) + gr * (0.45 - tief); L.push({ n: p.clone(), p: p.multiplyScalar(R + hoehe), r: gr, form, dreh });
        }
        this.felder.set(k, L); return L;
    }
    // Alle Steine im Umkreis weit um die Richtung n, die mindestens r groß sind
    *um(n, weit, ab = 0) {
        const x = _c.set(1, 0, 0); if (Math.abs(n.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(n, -x.dot(n)).normalize(); const X = x.clone(), Z = new THREE.Vector3().crossVectors(X, n), da = new Set(), w = weit + FELD, st = FELD * 0.6, d = new THREE.Vector3();
        for (let a = -w; a <= w; a += st) for (let b = -w; b <= w; b += st) { if (a * a + b * b > w * w) continue; d.copy(n).multiplyScalar(R).addScaledVector(X, a).addScaledVector(Z, b); const f = this.feldBei(d), k = f.join(); if (da.has(k)) continue; da.add(k); for (const s of this.feld(f)) if (s.r >= ab) yield s; }
    }
    // Liegt ein großer Brocken im Umkreis r? (js/landung.js)
    imWeg(n, r) { for (const s of this.um(n, r, 1)) if (s.n.distanceTo(n) * R < r + s.r) return true; return false; }
    // Steckt der Stein im Landeplatz, haben ihn die Landedüsen weggeblasen: 1 = liegt noch da, 0 = weg
    rest(s) { const P = platte(); return P && Math.hypot(s.n.x - P.x, s.n.y - P.y, s.n.z - P.z) * R < P.r2 ? 1 - P.k : 1; }
    // Jedes Bild. cam = Lage der Kamera in der Welt
    update(cam) {
        const G = this.G, pl = G.gfx.planet, g = this.gruppe; if (!hoehenDa() || !pl.gelaende.da || (HIER.id !== 'boden' && pl.grund(cam) > AB_HIER)) { if (g.visible) { g.visible = false; this.letzt = null; if (this.felder.size > 600) this.felder.clear(); } return; }
        const c = _v.copy(cam).sub(HIER.mitte).applyQuaternion(pl.welt), P = platte(), k = P ? Math.round(P.k * 8) : 0;
        if (!this.letzt || this.letzt.distanceToSquared(c) > 64 || k !== this.k || P !== this.P) { this.k = k; this.P = P; this.letzt = (this.letzt || new THREE.Vector3()).copy(c); this.bauen(c); }
        this.mat.uniforms.uAuge.value.copy(c).sub(this.A); legen(g, this.A, pl); scheinSetzen(this.mat.uniforms, SCHEIN.an ? scheinAus(g.matrixWorld) : g.matrixWorld); for (const L of this.netze) for (const m of L) m.matrixWorld.copy(g.matrixWorld); g.visible = true;
    }
    bauen(c) {
        if (this.felder.size > 2600) this.felder.clear(); this.A.copy(c).round(); this.uAnker.value.copy(this.A); const n = _n.copy(c).normalize().clone(), zahl = [0, 1].map(() => new Array(FORMEN).fill(0)); this.nah.length = 0;
        for (const s of this.um(n, WEIT)) {
            const d = s.p.distanceTo(c), w = reicht(s.r), k = (1 - Math.max(0, (d - w * 0.75) / (w * 0.25))) * this.rest(s); if (k <= 0.02) continue; const g = s.r > KLEIN ? 1 : 0, i = zahl[g][s.form]++; if (i >= MENGE[g]) { zahl[g][s.form]--; continue; }
            _q.setFromUnitVectors(HOCH, s.n).multiply(_p.setFromAxisAngle(HOCH, s.dreh)); this.netze[g][s.form].setMatrixAt(i, _m.compose(_c.copy(s.p).sub(this.A), _q, _s.setScalar(s.r * k))); if (s.r > 0.3 && d < 40) this.nah.push(s);
        }
        this.netze.forEach((L, g) => L.forEach((m, i) => { m.count = zahl[g][i]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }));
    }
}

// ---------- Staub ----------
// Beim Landen und Abheben weht er flach vom Schiff weg, bei harten Sprüngen gibt es ein Wölkchen. Ohne Luft fällt er in Bögen zu Boden, statt zu schweben
const STAUB = 420;
export class Staub {
    constructor(G) {
        this.G = G; this.i = 0; this.L = Array.from({ length: STAUB }, () => ({ t: 1, d: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 1 })); this.gruppe = new THREE.Group(); this.A = new THREE.Vector3(0, R, 0); this.lebt = 0;
        const b = this.netz = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSonne: G.gfx.planet.boden.material.uniforms.uSonne },
            vertexShader: `attribute float dicht; varying vec2 vU; varying float vD; void main(){ vU = uv; vD = dicht; vec4 m = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); m.xy += position.xy * length(instanceMatrix[0].xyz); gl_Position = projectionMatrix * m; m.z += min(length(instanceMatrix[0].xyz) * .8, -m.z * .5); vec4 q = projectionMatrix * m; gl_Position.z = q.z / q.w * gl_Position.w; }`,       // Tiefe etwas näher, sonst schneidet der Boden die Wölkchen hart ab
            fragmentShader: `varying vec2 vU; varying float vD; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float r(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){ vec2 c = vU * 2. - 1.; float d = length(c), n = r(vU * 4. + vD * 40.) * .6 + r(vU * 9. + vD * 17.) * .4, a = smoothstep(1., .15, d + (n - .5) * .7) * vD; if (a < .004) discard; gl_FragColor = vec4(vec3(.50, .48, .44) * (.6 + .6 * n), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }), STAUB);
        b.frustumCulled = false; b.count = 0; b.renderOrder = 6; b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.dicht = new THREE.InstancedBufferAttribute(new Float32Array(STAUB), 1); this.dicht.setUsage(THREE.DynamicDrawUsage); b.geometry.setAttribute('dicht', this.dicht); this.gruppe.add(b); this.gruppe.visible = false; G.scene.add(this.gruppe);
    }
    // n Wölkchen rund um einen Punkt am Boden (p in der Welt): r = Abstand zur Mitte, v = Tempo nach außen (m/s), g = Größe, dicht = Deckkraft
    wehen(p, n, r, v, g, dicht = 0.3) {
        const pl = this.G.gfx.planet, c = _v.copy(p).sub(HIER.mitte).applyQuaternion(pl.welt); if (!this.lebt) this.A.copy(c); const up = _n.copy(c).normalize().clone(), x = _c.set(1, 0, 0); if (Math.abs(up.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(up, -x.dot(up)).normalize(); const X = x.clone(), Z = new THREE.Vector3().crossVectors(X, up), m = c.clone().sub(this.A);
        for (let i = 0; i < n; i++) { const q = this.L[this.i = (this.i + 1) % STAUB], a = Math.random() * 6.283, e = Math.sqrt(Math.random()), t = v * (0.5 + Math.random() * 0.7), ca = Math.cos(a), sa = Math.sin(a); q.p.copy(m).addScaledVector(X, ca * e * r).addScaledVector(Z, sa * e * r).addScaledVector(up, 0.2); q.v.set(0, 0, 0).addScaledVector(X, ca * t).addScaledVector(Z, sa * t).addScaledVector(up, 0.5 + Math.random() * v * 0.16); q.up = up; q.t = 0; q.d = 1.1 + Math.random() * 1.5; q.g = g * (0.6 + Math.random() * 0.8); q.a = dicht; }
    }
    update(dt) {
        let n = 0; for (const q of this.L) { if (q.t >= 1) continue; q.t += dt / q.d; if (q.t >= 1) continue; q.v.addScaledVector(q.up, -1.6 * dt).multiplyScalar(Math.exp(-dt * 0.5)); q.p.addScaledVector(q.v, dt); const s = q.g * (0.5 + 1.8 * q.t); this.netz.setMatrixAt(n, _m.makeScale(s, s, s).setPosition(q.p)); this.dicht.setX(n, q.a * Math.min(1, q.t * 8) * (1 - q.t) ** 1.4); n++; }
        this.lebt = n; this.netz.count = n; this.gruppe.visible = n > 0; if (!n) return; this.netz.instanceMatrix.needsUpdate = this.dicht.needsUpdate = true; legen(this.gruppe, this.A, this.G.gfx.planet);
    }
}

// Reifen: schräge Stollen links und rechts, dazwischen ein glatt gedrückter Streifen. Oben und unten schließt das Muster an
function profil(x) { x.fillStyle = 'rgba(0,0,0,.30)'; x.fillRect(4, 0, 56, 128); x.fillStyle = 'rgba(0,0,0,.55)'; for (const s of [0, 1]) for (let i = -1; i < 7; i++) { const y = i * 21.33 + s * 10.7, a = s ? 60 : 4, b = s ? 35 : 29; x.beginPath(); x.moveTo(a, y); x.lineTo(b, y + 9); x.lineTo(b, y + 20); x.lineTo(a, y + 11); x.fill(); } }

// ---------- Fußspuren ----------
// Die letzten Abdrücke, in den Metern des Landeplatzes. gruppe = Gruppe, in die sie gehören. reifen = Profil der Roverreifen statt Stiefelsohlen
const SPUREN = 260;
export class Spuren {
    constructor(gruppe, reifen = false) {
        this.zahl = reifen ? 900 : SPUREN;
        const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.62)'; if (reifen) profil(x); else { const oval = (y, w, h) => { x.beginPath(); x.ellipse(32, y, w, h, 0, 0, 7); x.fill(); }; oval(42, 21, 36); oval(102, 16, 20); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 9; i++) x.fillRect(8, 12 + i * 13, 48, 5); }
        const t = new THREE.CanvasTexture(c), g = new THREE.PlaneGeometry(...(reifen ? [0.5, 0.62] : [0.17, 0.36])).rotateX(-Math.PI / 2); this.netz = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), this.zahl); this.netz.count = 0; this.netz.frustumCulled = false; this.netz.renderOrder = -4; this.i = 0; gruppe.add(this.netz);
    }
    // Abdruck an der Stelle (x, y, z), Blick gier, Boden zeigt nach n
    setzen(x, y, z, gier, n) { _q.setFromUnitVectors(HOCH, n).multiply(_p.setFromAxisAngle(HOCH, gier)); this.netz.setMatrixAt(this.i % this.zahl, _m.compose(_v.set(x, y, z).addScaledVector(n, 0.03), _q, _s.setScalar(1))); this.i++; this.netz.count = Math.min(this.zahl, this.i); this.netz.instanceMatrix.needsUpdate = true; }
    leeren() { this.i = 0; this.netz.count = 0; }
}
