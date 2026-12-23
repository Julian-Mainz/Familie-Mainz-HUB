// Astro räumt auf – die Zonen des Schrottfelds (im Code „Sektoren“): Erzeugen, Instanzen in räumlichen Blöcken (nah fein, weiter weg grob,
// ganz fern als Staubwolke), Suchgitter, Sternsplitter, kompakter Spielstand.
import * as THREE from '../three.module.min.js';
import { KINDS, SECTORS } from './data.js';
import { FELD_BREITE } from './daten/gebiete.js';
import { junkMaterials, junkShapes, lumpShapes, werkstattFormen } from './models.js';
import { wennDa } from './truemmer.js';

// ---------- Zufall mit festem Startwert (die Welt ist bei jedem Start gleich, damit der Spielstand passt) ----------
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// ---------- Trudeln im Shader (jedes Teil dreht sich um eine eigene Achse, ohne CPU-Arbeit) ----------
export const U_TIME = { value: 0 };
const SPIN_GLSL = `
uniform float uTime;
float jmSeed() { return instanceMatrix[0][3]; }
mat4 jmIM() { mat4 m = instanceMatrix; m[0][3] = 0.; m[1][3] = 0.; m[2][3] = 0.; return m; }
mat3 jmSpin() {
    float id = jmSeed();
    vec3 ax = normalize(vec3(fract(sin(id * 12.9898) * 43758.5453) - .5, fract(sin(id * 78.233) * 12345.678) - .5, fract(sin(id * 39.425) * 24634.6345) - .5) + 1e-4);
    float sp = .08 + fract(sin(id * 4.1414) * 9876.54) * .35; float a = uTime * sp + id;
    float c = cos(a), s = sin(a), t = 1. - c;
    return mat3(t*ax.x*ax.x + c, t*ax.x*ax.y + s*ax.z, t*ax.x*ax.z - s*ax.y,  t*ax.x*ax.y - s*ax.z, t*ax.y*ax.y + c, t*ax.y*ax.z + s*ax.x,  t*ax.x*ax.z + s*ax.y, t*ax.y*ax.z - s*ax.x, t*ax.z*ax.z + c);
}
#define instanceMatrix jmIM()`;
export function spin(mat, key) {
    mat.onBeforeCompile = sh => {
        sh.uniforms.uTime = U_TIME;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SPIN_GLSL)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat3 jmR = jmSpin(); objectNormal = jmR * objectNormal;\n#ifdef USE_TANGENT\nobjectTangent = jmR * objectTangent;\n#endif')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = jmR * transformed;');
    };
    mat.customProgramCacheKey = () => 'jmspin-' + key;
    return mat;
}
// Schatten der trudelnden Teile
function spinDepth() {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = sh => { sh.uniforms.uTime = U_TIME; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SPIN_GLSL).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = jmSpin() * transformed;'); };
    m.customProgramCacheKey = () => 'jmspin-depth'; return m;
}

// ---------- Weiche, runde Lichtpunkte (Staubwolken in der Ferne) ----------
export function dotTexture(soft = 0.5) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(soft, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const STERNE = [[0, 1], [2, 3, 4], [5, 6, 7]];                        // Sternsplitter je Zone
const CELL = 5;
const ckey = (x, y, z) => ((Math.floor(x / CELL) + 1024) * 2048 + (Math.floor(y / CELL) + 1024)) * 2048 + (Math.floor(z / CELL) + 1024);
const ZERO16 = new Float32Array(16);

export class Sector {
    constructor(def, world) {
        this.def = def; this.world = world; this.n = def.count; this.built = false; this.near = false;
        this.center = new THREE.Vector3(def.cx, def.cy, def.cz);
        this.alive = new Uint8Array(this.n).fill(1); this.left = this.n; this.cursor = 0;
    }
    // Punkt in der Zone: x von der Station weg, z quer (vor der Verbreiterung), Rückgabe in Weltkoordinaten
    punkt(x, y, z) { const d = this.def, q = z * FELD_BREITE; return new THREE.Vector3(d.cx + x * d.ux - q * d.uz, d.cy + y, d.cz + x * d.uz + q * d.ux); }
    // Abstand zur Mitte, quer gestaucht: kleiner als def.r = mittendrin
    abstand(p) { const d = this.def, x = p.x - d.cx, y = p.y - d.cy, z = p.z - d.cz; return Math.hypot(x * d.ux + z * d.uz, y, (z * d.ux - x * d.uz) / FELD_BREITE); }
    // Füllstand 0 bis 1
    get voll() { return this.left / this.n; }
    // Positionen (Wolken mit Klümpchen), Art und Form, nach Raumkurve sortiert (benachbarte Teile = benachbarte Nummern)
    generate() {
        const d = this.def, n = this.n, r = rng(1000 + d.i * 7919);
        const pos = new Float32Array(n * 3), kind = new Uint8Array(n), scl = new Float32Array(n);
        const clusters = Array.from({ length: 6 + Math.floor(r() * 6) + d.i * 3 }, () => { const a = r() * Math.PI * 2, b = (r() - .5) * 0.9, rr = d.r * (0.15 + r() * 0.65); return [Math.cos(a) * rr, Math.sin(b) * rr * 0.6, Math.sin(a) * rr, d.r * (0.05 + r() * 0.08)]; });
        const gew = KINDS.map(k => (d.gewichte && d.gewichte[k.id]) ?? k.weight), wsum = gew.reduce((a, g) => a + g, 0), nest = d.nest;
        for (let i = 0; i < n; i++) {
            let x, y, z;                                                     // x = von der Station weg, z = quer dazu (dort ist die Zone breiter)
            if (nest && i < nest.stueck) { x = -nest.vor + gauss(r) * nest.r * 0.5; y = gauss(r) * nest.r * 0.35; z = gauss(r) * nest.r * 0.5 / FELD_BREITE; }
            else if (r() < 0.84) { const c = clusters[Math.floor(r() * clusters.length)]; x = c[0] + gauss(r) * c[3]; y = c[1] + gauss(r) * c[3] * 0.7; z = c[2] + gauss(r) * c[3]; }
            else { const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = d.r * Math.pow(r(), 0.55), s = Math.sqrt(1 - u * u); x = Math.cos(a) * s * rr; y = u * rr * 0.55; z = Math.sin(a) * s * rr; }
            z *= FELD_BREITE; pos[i * 3] = d.cx + x * d.ux - z * d.uz; pos[i * 3 + 1] = d.cy + y; pos[i * 3 + 2] = d.cz + x * d.uz + z * d.ux;
            let w = r() * wsum, k = 0; while (k < KINDS.length - 1 && (w -= gew[k]) > 0) k++;
            kind[i] = k; scl[i] = KINDS[k].size * (0.7 + r() * 0.7) * (d.per > 1 ? 2.2 + d.per * 0.25 : 1);
        }
        const order = new Uint32Array(n).map((_, i) => i), keys = new Float64Array(n), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[i * 3 + a]); mx[a] = Math.max(mx[a], pos[i * 3 + a]); }
        const sp = v => { v &= 1023; v = (v | (v << 16)) & 0x30000ff; v = (v | (v << 8)) & 0x300f00f; v = (v | (v << 4)) & 0x30c30c3; v = (v | (v << 2)) & 0x9249249; return v; };
        for (let i = 0; i < n; i++) { const q = a => Math.floor((pos[i * 3 + a] - mn[a]) / (mx[a] - mn[a] + 1e-6) * 1023); keys[i] = sp(q(0)) | (sp(q(1)) << 1) | (sp(q(2)) << 2); }
        order.sort((a, b) => keys[a] - keys[b]);
        this.pos = new Float32Array(n * 3); this.kind = new Uint8Array(n); this.scl = new Float32Array(n); this.rot = new Float32Array(n * 4); this.vari = new Uint8Array(n);
        const q = new THREE.Quaternion(), e = new THREE.Euler(), shapes = this.world.shapesFor(d);
        for (let j = 0; j < n; j++) {
            const i = order[j]; this.pos.set(pos.subarray(i * 3, i * 3 + 3), j * 3); this.kind[j] = kind[i]; this.scl[j] = scl[i]; e.set(r() * 6.3, r() * 6.3, r() * 6.3); q.setFromEuler(e); this.rot.set([q.x, q.y, q.z, q.w], j * 4);
            const vs = shapes[kind[i]], tw = vs.reduce((a, v) => a + v.w, 0); let w = r() * tw, v = 0; while (v < vs.length - 1 && (w -= vs[v].w) > 0) v++; this.vari[j] = v;
        }
        // Sternsplitter: feste Plätze, je Zone STERNE[i] (Nummern 0 bis 7 über das ganze Feld)
        this.sterne = STERNE[d.i].map(id => { const a = r() * Math.PI * 2, b = (r() - .5) * 1.2, rr = d.r * (0.35 + r() * 0.55); return { id, p: this.punkt(Math.cos(a) * Math.cos(b) * rr, Math.sin(b) * rr * 0.6, Math.sin(a) * Math.cos(b) * rr) }; });
    }
    buildGrid() {
        const cnt = new Map(); for (let i = 0; i < this.n; i++) { const k = ckey(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); cnt.set(k, (cnt.get(k) || 0) + 1); }
        this.grid = new Map(); cnt.forEach((c, k) => this.grid.set(k, { a: new Int32Array(c), n: 0 }));
        for (let i = 0; i < this.n; i++) { const g = this.grid.get(ckey(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2])); g.a[g.n++] = i; }
    }
    // Instanzen je Form in drei Stufen: „mini“ enthält alle Teile (einfacher Körper), „lo“ und „hi“ nur die Teile in der Nähe.
    // Alle paar Zehntelsekunden wird neu verteilt (über das Suchgitter, nur Teile im Umkreis).
    buildMeshes() {
        const W = this.world, shapes = W.shapesFor(this.def), n = this.n, r = rng(77 + this.def.i);
        this.group = new THREE.Group(); this.mat16 = new Float32Array(n * 16); this.col = new Float32Array(n * 3);
        this.keyOf = new Uint8Array(n); this.miniLocal = new Int32Array(n); this.bucket = new Uint8Array(n); this.bl = new Int32Array(n).fill(-1); this.cur = [];
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
        const keyIdx = new Map(), members = [];
        for (let i = 0; i < n; i++) {
            const key = this.kind[i] * 16 + this.vari[i]; let k = keyIdx.get(key); if (k === undefined) { k = members.length; keyIdx.set(key, k); members.push({ key, list: [] }); }
            this.keyOf[i] = k; this.miniLocal[i] = members[k].list.length; members[k].list.push(i);
            p.fromArray(this.pos, i * 3); q.fromArray(this.rot, i * 4); const sc = this.scl[i] * (this.def.per > 1 ? 0.85 : 1); s.set(sc, sc, sc); m4.compose(p, q, s);
            m4.elements[3] = (i * 0.61803) % 997 + 1;                          // Startwert fürs Trudeln (bleibt beim Wechsel der Stufe gleich)
            this.mat16.set(m4.elements, i * 16);
            const sh = shapes[this.kind[i]][this.vari[i]], cs = sh.colors; c.setHex(cs[Math.floor(r() * cs.length)]).offsetHSL(0, 0, (r() - .5) * 0.06); this.col.set([c.r, c.g, c.b], i * 3);
        }
        const mk = (geo, mat, cnt, cap) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = cnt; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = W.depthMat; m.matrixAutoUpdate = false; m.receiveShadow = W.q !== 'low'; m.setColorAt(0, c); this.group.add(m); return m; };
        this.keys = members.map(({ key, list }) => {
            const sh = shapes[key >> 4][key & 15], mat = Array.isArray(sh.mat) ? sh.mat.map(k => W.mats[k]) : W.mats[sh.mat];
            [sh.hi, sh.lo, sh.mini].forEach(g => { if (Array.isArray(mat) && !g.groups.length) g.addGroup(0, g.attributes.position.count, 0); });
            const L = list.length, Q = W.q, mini = mk(sh.mini, mat, L, L), lo = mk(sh.lo, mat, 0, Math.min(L, Q === 'high' ? 40000 : Q === 'low' ? 6000 : 20000)), hi = mk(sh.hi, mat, 0, Math.min(L, Q === 'high' ? 6000 : Q === 'low' ? 800 : 3000));
            const ia = mini.instanceMatrix.array, ca = mini.instanceColor.array;
            list.forEach((i, li) => { if (this.alive[i]) ia.set(this.mat16.subarray(i * 16, i * 16 + 16), li * 16); ca.set(this.col.subarray(i * 3, i * 3 + 3), li * 3); });
            mini.instanceMatrix.needsUpdate = true; mini.instanceColor.needsUpdate = true; mini.computeBoundingSphere(); mini.boundingSphere.radius += 3;
            lo.frustumCulled = hi.frustumCulled = false;
            return { key, list: Int32Array.from(list), mini, lo, hi, mr: [Infinity, -1] };
        });
        this.lastCam = new THREE.Vector3(1e9, 0, 0); this.refreshT = 0;
    }
    // Teil 11: Formen aus modelle/schrott.glb sind da → in schon gebauten Sektoren nur Geometrie und Material wechseln (Lage, Nummern und Farben bleiben)
    formenTauschen() {
        if (!this.keys) return; const shapes = this.world.shapesFor(this.def);
        for (const K of this.keys) { const sh = shapes[K.key >> 4][K.key & 15], mat = Array.isArray(sh.mat) ? sh.mat.map(k => this.world.mats[k]) : this.world.mats[sh.mat]; [[K.hi, sh.hi], [K.lo, sh.lo], [K.mini, sh.mini]].forEach(([m, g]) => { m.geometry = g; m.material = mat; }); K.mini.computeBoundingSphere(); K.mini.boundingSphere.radius += 3; }
    }
    // Neu verteilen: wer nah ist, kommt in „hi“ (mit Schatten) oder „lo“, alle anderen bleiben in „mini“
    lod(cam, q, dt) {
        this.refreshT -= dt; if (this.refreshT > 0 && cam.distanceToSquared(this.lastCam) < 2.25 && !this.lodDirty) return;
        this.refreshT = 0.25; this.lastCam.copy(cam); this.lodDirty = false;
        const k = this.def.per > 1 ? 0.6 : 1, hiD = (q === 'low' ? 14 : q === 'high' ? 40 : 28) * k, loD = (q === 'low' ? 55 : q === 'high' ? 110 : 80) * k, hi2 = hiD * hiD;
        const HB = q === 'low' ? 800 : q === 'high' ? 6000 : 3000, LB = q === 'low' ? 6000 : q === 'high' ? 40000 : 20000;   // Höchstzahl fein / mittel
        const cand = this.sphere(cam, loD, 200000), nb = this.bucket, d2a = this.d2a || (this.d2a = new Float32Array(this.n));
        for (const i of cand) { const dx = this.pos[i * 3] - cam.x, dy = this.pos[i * 3 + 1] - cam.y, dz = this.pos[i * 3 + 2] - cam.z; d2a[i] = dx * dx + dy * dy + dz * dz; }
        if (cand.length > HB) cand.sort((a, b) => d2a[a] - d2a[b]);
        let nHi = 0, nLo = 0;
        // vorher nah, jetzt nicht mehr → zurück in „mini“
        const next = new Uint8Array(0); const isNew = new Set(cand);
        for (const i of this.cur) if (!isNew.has(i)) { nb[i] = 0; this.bl[i] = -1; if (this.alive[i]) this.miniSet(i, true); }
        this.keys.forEach(K => { K.hi.count = 0; K.lo.count = 0; });
        for (const i of cand) {
            const K = this.keys[this.keyOf[i]];
            let b = d2a[i] < hi2 && nHi < HB ? 2 : nLo < LB ? 1 : 0, M = b === 2 ? K.hi : K.lo;
            if (b && M.count >= M.instanceMatrix.count) { b = b === 2 && K.lo.count < K.lo.instanceMatrix.count && nLo < LB ? 1 : 0; M = K.lo; }
            if (b === 2) nHi++; else if (b === 1) nLo++;
            if (b === 0) { if (nb[i] !== 0) { nb[i] = 0; this.bl[i] = -1; this.miniSet(i, true); } continue; }
            const li = M.count++; M.instanceMatrix.array.set(this.mat16.subarray(i * 16, i * 16 + 16), li * 16); M.instanceColor.array.set(this.col.subarray(i * 3, i * 3 + 3), li * 3);
            if (nb[i] === 0) this.miniSet(i, false); nb[i] = b; this.bl[i] = li;
        }
        this.cur = cand;
        const shadows = q !== 'low';
        this.keys.forEach(K => { [K.hi, K.lo].forEach(M => { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }); K.hi.castShadow = shadows; });
    }
    miniSet(i, on) { const K = this.keys[this.keyOf[i]], li = this.miniLocal[i]; K.mini.instanceMatrix.array.set(on ? this.mat16.subarray(i * 16, i * 16 + 16) : ZERO16, li * 16); if (li < K.mr[0]) K.mr[0] = li; if (li > K.mr[1]) K.mr[1] = li; }
    // Staubwolke (fern): glitzernde Punkte in Metall-/Foliefarben
    buildFar() {
        const N = Math.min(5000, this.n), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
        const cols = new Float32Array(N * 3), r = rng(5 + this.def.i), c = new THREE.Color(); for (let i = 0; i < N; i++) { c.setHSL(r() < 0.25 ? 0.11 : 0.6, r() * 0.25, 0.25 + Math.pow(r(), 3) * 0.6); cols.set([c.r, c.g, c.b], i * 3); }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setDrawRange(0, 0);
        const mat = new THREE.PointsMaterial({ size: 0.9 + this.def.per * 0.35, map: this.world.dot, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
        this.far = new THREE.Points(geo, mat); this.far.frustumCulled = false; this.farMax = N; this.refreshFar();
    }
    refreshFar() {
        if (!this.far) return; const a = this.far.geometry.attributes.position, step = Math.max(1, Math.floor(this.n / this.farMax)); let k = 0;
        for (let i = 0; i < this.n && k < this.farMax; i += step) if (this.alive[i]) { a.setXYZ(k++, this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); }
        a.needsUpdate = true; this.far.geometry.setDrawRange(0, k); this.farLeft = this.left;
    }
    build() {
        if (this.built) return; this.generate(); this.buildGrid(); this.buildMeshes(); this.buildFar(); this.built = true;
        for (const t of this.sterne) { t.obj = this.world.starMesh.clone(); t.obj.position.copy(t.p); t.obj.visible = !this.world.state.found.includes(t.id); this.world.scene.add(t.obj); }
    }
    take(i) {
        if (!this.alive[i]) return false; this.alive[i] = 0; this.left--;
        if (this.keys) {
            const K = this.keys[this.keyOf[i]], b = this.bucket[i];
            if (b === 0) this.miniSet(i, false);
            else { const M = b === 2 ? K.hi : K.lo, li = this.bl[i]; if (li >= 0 && li < M.count) { M.instanceMatrix.array.set(ZERO16, li * 16); M.instanceMatrix.needsUpdate = true; } }
        }
        return true;
    }
    // Der Schrott kommt wieder: ein fehlendes Teil zurücklegen
    zurueck(i) {
        if (this.alive[i]) return false; this.alive[i] = 1; this.left++;
        if (this.keys) { this.bucket[i] = 0; this.bl[i] = -1; this.miniSet(i, true); this.lodDirty = true; }
        return true;
    }
    flush() {
        if (!this.keys) return;
        this.keys.forEach(K => { const d = K.mr; if (d[1] < 0) return; const a = K.mini.instanceMatrix; if (a.addUpdateRange) { a.clearUpdateRanges && a.clearUpdateRanges(); a.addUpdateRange(d[0] * 16, (d[1] - d[0] + 1) * 16); } a.needsUpdate = true; d[0] = Infinity; d[1] = -1; });
        if (this.far && (Math.abs(this.farLeft - this.left) > this.n * 0.01 || (this.farLeft === 0 && this.left > 0))) this.refreshFar();
    }
    sphere(c, rad, max, out = []) {
        const r2 = rad * rad, x0 = Math.floor((c.x - rad) / CELL), x1 = Math.floor((c.x + rad) / CELL), y0 = Math.floor((c.y - rad) / CELL), y1 = Math.floor((c.y + rad) / CELL), z0 = Math.floor((c.z - rad) / CELL), z1 = Math.floor((c.z + rad) / CELL);
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
            const g = this.grid.get(((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024)); if (!g) continue;
            for (let j = 0; j < g.n; j++) { const i = g.a[j]; if (!this.alive[i]) continue; const dx = this.pos[i * 3] - c.x, dy = this.pos[i * 3 + 1] - c.y, dz = this.pos[i * 3 + 2] - c.z; if (dx * dx + dy * dy + dz * dz <= r2) { out.push(i); if (out.length >= max) return out; } }
        }
        return out;
    }
    cone(o, dir, range, cosA, max, out = []) {
        const tmp = []; this.sphere(o, range, 1e9, tmp); const cand = [];
        for (const i of tmp) { const dx = this.pos[i * 3] - o.x, dy = this.pos[i * 3 + 1] - o.y, dz = this.pos[i * 3 + 2] - o.z, l = Math.hypot(dx, dy, dz) || 1e-6; if ((dx * dir.x + dy * dir.y + dz * dir.z) / l >= cosA) cand.push([l, i]); }
        cand.sort((a, b) => a[0] - b[0]); for (let j = 0; j < cand.length && out.length < max; j++) out.push(cand[j][1]); return out;
    }
    ray(o, dir, range, rad, max, out = []) {
        const seen = new Set(), cand = [], c = new THREE.Vector3();
        for (let t = 0; t <= range; t += rad * 1.5) { c.copy(o).addScaledVector(dir, t); const tmp = this.sphere(c, rad, 1e9, []); for (const i of tmp) if (!seen.has(i)) { seen.add(i); cand.push([t, i]); } if (cand.length > max * 4) break; }
        cand.sort((a, b) => a[0] - b[0]); for (let j = 0; j < cand.length && out.length < max; j++) out.push(cand[j][1]); return out;
    }
    takeRun(max, onTake) {
        let got = 0, guard = 0; if (this.left <= 0) return 0;
        while (got < max && this.left > 0 && guard++ < this.n * 2) { if (this.cursor >= this.n) this.cursor = 0; const i = this.cursor++; if (this.take(i)) { got++; onTake && onTake(i); } }
        return got;
    }
    get done() { return this.n - this.left; }
}

// ---------- Spielstand der Zonen: welche Stücke fehlen (ein Bit je Stück, damit bleibt der Spielstand immer klein) ----------
export function encodeAlive(a) {
    const b = new Uint8Array(Math.ceil(a.length / 8)); for (let i = 0; i < a.length; i++) if (!a[i]) b[i >> 3] |= 1 << (i & 7);
    let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s);
}
export function decodeAlive(str, n) {
    const a = new Uint8Array(n).fill(1); if (!str) return a; let b; try { b = atob(str); } catch (e) { return a; }
    for (let i = 0; i < n && (i >> 3) < b.length; i++) if (b.charCodeAt(i >> 3) >> (i & 7) & 1) a[i] = 0;
    return a;
}

// ---------- Das ganze Feld ----------
export class World {
    constructor(scene, state, quality) {
        this.scene = scene; this.state = state; this.q = quality; this.dot = dotTexture();
        this.mats = junkMaterials(spin); this.depthMat = spinDepth();
        this.shapes = junkShapes(); this.lumps = lumpShapes();
        wennDa('schrott', da => { if (!da) return; this.formen = werkstattFormen(this.shapes.flat()) + werkstattFormen(this.lumps); this.sectors && this.sectors.forEach(s => s.formenTauschen()); });
        // Sternsplitter: kleiner, warm leuchtender Kristall
        const star = new THREE.Group();
        star.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffd27a, emissiveIntensity: 5, roughness: 0.2 })));
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffd76a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.3, 1.3, 1); star.add(glow);
        this.starMesh = star;
        this.sectors = SECTORS.map(d => new Sector(d, this));
    }
    // In Sektoren mit Klumpen sehen alle Teile wie Klumpen aus (je Art dieselben Klumpenformen)
    shapesFor(def) { return def.per > 1 ? KINDS.map(() => this.lumps) : this.shapes; }
    update(cam, dt) {
        const st = this.state;
        this.sectors.forEach((s, i) => {
            if (!s.built) { s.build(); this.scene.add(s.far); }
            // Der Rand liegt gleich vor der Station: dort wird er erst später fein gezeichnet, damit es an den Pads flüssig bleibt
            const d = s.abstand(cam), nearD = s.def.r + (i ? { low: 160, high: 380 }[this.q] || 260 : { low: 130, high: 230 }[this.q] || 180);
            const near = d < nearD && s.left > 0;
            if (near !== s.near) { s.near = near; s.lodDirty = true; if (near) this.scene.add(s.group); else this.scene.remove(s.group); }
            if (near) s.lod(cam, this.q, dt || 0.016);
            s.far.visible = !near && s.left > 0; 
            for (const t of s.sterne) { t.obj.visible = d < 700 && !st.found.includes(t.id); t.obj.rotation.y += dt * 1.5; t.obj.rotation.x += dt * 0.7; }
            s.flush();
        });
    }
    // Zone an einem Punkt (die Zonen gehen ineinander über: es gilt die, in der man am tiefsten steckt); weit draußen null
    sectorAt(p) { let best = null, bd = 1.35; for (const s of this.sectors) { if (!s.built) continue; const q = (s.abstand(p) - 10) / s.def.r; if (q < bd) { bd = q; best = s; } } return best; }
}
