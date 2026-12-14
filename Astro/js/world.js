// Astro räumt auf – die Welt: Weltraum, Planet, Sektoren voller Schrott (Instanzen), Suchgitter, Sternsplitter.
import * as THREE from '../three.module.min.js';
import { KINDS, SECTORS } from './data.js';

// ---------- Zufall mit festem Startwert (die Welt ist bei jedem Start gleich, damit der Spielstand passt) ----------
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// ---------- Drehen der Teile im Shader (jedes Teil trudelt um eine eigene Achse, ohne dass die CPU etwas tun muss) ----------
export const U_TIME = { value: 0 };
function spinMaterial(mat, key) {
    mat.onBeforeCompile = sh => {
        sh.uniforms.uTime = U_TIME;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform float uTime;
mat3 jmSpin() {
    float id = float(gl_InstanceID);
    vec3 ax = normalize(vec3(fract(sin(id * 12.9898) * 43758.5453) - .5, fract(sin(id * 78.233) * 12345.678) - .5, fract(sin(id * 39.425) * 24634.6345) - .5) + 1e-4);
    float sp = .15 + fract(sin(id * 4.1414) * 9876.54) * .55; float a = uTime * sp + id;
    float c = cos(a), s = sin(a), t = 1. - c;
    return mat3(t*ax.x*ax.x + c, t*ax.x*ax.y + s*ax.z, t*ax.x*ax.z - s*ax.y,  t*ax.x*ax.y - s*ax.z, t*ax.y*ax.y + c, t*ax.y*ax.z + s*ax.x,  t*ax.x*ax.z + s*ax.y, t*ax.y*ax.z - s*ax.x, t*ax.z*ax.z + c);
}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat3 jmR = jmSpin(); objectNormal = jmR * objectNormal;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = jmR * transformed;');
    };
    mat.customProgramCacheKey = () => 'jmspin-' + key;
    return mat;
}

// ---------- Formen der Schrottarten ----------
function geoms() {
    const bolt = new THREE.CylinderGeometry(0.22, 0.22, 1, 6); bolt.scale(0.6, 1, 0.6);
    const head = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 6); head.translate(0, 0.5, 0);
    const screw = mergeSimple([bolt, head]);
    const sheet = new THREE.BoxGeometry(1, 0.07, 0.72, 2, 1, 1); bend(sheet, 0.18);
    const cable = new THREE.TorusGeometry(0.42, 0.11, 4, 9); cable.scale(1, 0.75, 1);
    const panel = mergeSimple([new THREE.BoxGeometry(1.25, 0.05, 0.75), (() => { const g = new THREE.BoxGeometry(0.1, 0.1, 0.5); g.translate(0, 0, 0.6); return g; })()]);
    const gold = mergeSimple([new THREE.CylinderGeometry(0.2, 0.2, 0.9, 6), (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 6); g.translate(0, 0.45, 0); return g; })()]);
    const lump = new THREE.IcosahedronGeometry(0.6, 0); jitter(lump, 0.22, 7);
    return { screw, sheet, cable, panel, gold, lump };
}
function bend(g, k) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + k * p.getX(i) * p.getX(i)); g.computeVertexNormals(); }
function jitter(g, k, seed) { const r = rng(seed), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!m.has(key)) m.set(key, 1 + (r() - .5) * 2 * k); const f = m.get(key); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); }
function mergeSimple(list) {
    const gs = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; gs.forEach(g => n += g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    gs.forEach(g => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}

// ---------- Weiche, runde Lichtpunkte (für Sterne und Staubwolken) ----------
export function dotTexture(soft = 0.5) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(soft, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Ein Sektor ----------
const CELL = 5;
const ckey = (x, y, z) => ((Math.floor(x / CELL) + 1024) * 2048 + (Math.floor(y / CELL) + 1024)) * 2048 + (Math.floor(z / CELL) + 1024);

export class Sector {
    constructor(def, world) {
        this.def = def; this.world = world; this.n = def.count; this.built = false; this.near = false;
        this.center = new THREE.Vector3(def.cx, def.cy, def.cz);
        this.alive = new Uint8Array(this.n).fill(1); this.left = this.n; this.cursor = 0;
    }
    // Erzeugen: Positionen (Wolken mit Klümpchen), Arten, nach Raumkurve sortiert (benachbarte Teile = benachbarte Nummern)
    generate() {
        const d = this.def, n = this.n, r = rng(1000 + d.i * 7919);
        const pos = new Float32Array(n * 3), kind = new Uint8Array(n), scl = new Float32Array(n);
        const clusters = Array.from({ length: 6 + Math.floor(r() * 6) + d.i * 3 }, () => { const a = r() * Math.PI * 2, b = (r() - .5) * 0.9, rr = d.r * (0.15 + r() * 0.65); return [Math.cos(a) * rr, Math.sin(b) * rr * 0.6, Math.sin(a) * rr, d.r * (0.07 + r() * 0.12)]; });
        const wsum = KINDS.reduce((a, k) => a + k.weight, 0);
        for (let i = 0; i < n; i++) {
            let x, y, z;
            if (r() < 0.72) { const c = clusters[Math.floor(r() * clusters.length)]; x = c[0] + gauss(r) * c[3]; y = c[1] + gauss(r) * c[3] * 0.7; z = c[2] + gauss(r) * c[3]; }
            else { const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = d.r * Math.pow(r(), 0.55), s = Math.sqrt(1 - u * u); x = Math.cos(a) * s * rr; y = u * rr * 0.55; z = Math.sin(a) * s * rr; }
            pos[i * 3] = d.cx + x; pos[i * 3 + 1] = d.cy + y; pos[i * 3 + 2] = d.cz + z;
            let w = r() * wsum, k = 0; while (k < KINDS.length - 1 && (w -= KINDS[k].weight) > 0) k++;
            kind[i] = k; scl[i] = KINDS[k].size * (0.7 + r() * 0.7) * (d.per > 1 ? 2.2 + d.per * 0.25 : 1);
        }
        // Morton-Reihenfolge
        const order = new Uint32Array(n).map((_, i) => i), keys = new Float64Array(n), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[i * 3 + a]); mx[a] = Math.max(mx[a], pos[i * 3 + a]); }
        const sp = v => { v &= 1023; v = (v | (v << 16)) & 0x30000ff; v = (v | (v << 8)) & 0x300f00f; v = (v | (v << 4)) & 0x30c30c3; v = (v | (v << 2)) & 0x9249249; return v; };
        for (let i = 0; i < n; i++) { const q = a => Math.floor((pos[i * 3 + a] - mn[a]) / (mx[a] - mn[a] + 1e-6) * 1023); keys[i] = sp(q(0)) | (sp(q(1)) << 1) | (sp(q(2)) << 2); }
        order.sort((a, b) => keys[a] - keys[b]);
        this.pos = new Float32Array(n * 3); this.kind = new Uint8Array(n); this.scl = new Float32Array(n); this.rot = new Float32Array(n * 4);
        const q = new THREE.Quaternion(), e = new THREE.Euler();
        for (let j = 0; j < n; j++) { const i = order[j]; this.pos.set(pos.subarray(i * 3, i * 3 + 3), j * 3); this.kind[j] = kind[i]; this.scl[j] = scl[i]; e.set(r() * 6.3, r() * 6.3, r() * 6.3); q.setFromEuler(e); this.rot.set([q.x, q.y, q.z, q.w], j * 4); }
        // Sternsplitter: irgendwo im Sektor, gern etwas abseits
        const a = r() * Math.PI * 2, b = (r() - .5) * 1.2, rr = d.r * (0.45 + r() * 0.5);
        this.star = new THREE.Vector3(d.cx + Math.cos(a) * Math.cos(b) * rr, d.cy + Math.sin(b) * rr * 0.6, d.cz + Math.sin(a) * Math.cos(b) * rr);
    }
    // Suchgitter
    buildGrid() {
        const cnt = new Map(); for (let i = 0; i < this.n; i++) { const k = ckey(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); cnt.set(k, (cnt.get(k) || 0) + 1); }
        this.grid = new Map(); cnt.forEach((c, k) => this.grid.set(k, { a: new Int32Array(c), n: 0 }));
        for (let i = 0; i < this.n; i++) { const g = this.grid.get(ckey(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2])); g.a[g.n++] = i; }
    }
    // Instanzen (nah) – eine Instanz-Gruppe pro Schrottart
    buildMeshes() {
        const W = this.world, lump = this.def.per > 1; this.meshes = []; this.local = new Int32Array(this.n); this.mkind = new Uint8Array(this.n);
        const counts = KINDS.map(() => 0); for (let i = 0; i < this.n; i++) { this.local[i] = counts[this.kind[i]]++; }
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), r = rng(77 + this.def.i);
        KINDS.forEach((k, ki) => {
            if (!counts[ki]) { this.meshes.push(null); return; }
            const geo = lump ? W.geo.lump : W.geo[['screw', 'sheet', 'cable', 'panel', 'gold'][ki]];
            const mesh = new THREE.InstancedMesh(geo, W.mats[ki], counts[ki]); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            this.meshes.push(mesh);
        });
        for (let i = 0; i < this.n; i++) {
            const mesh = this.meshes[this.kind[i]], li = this.local[i];
            if (this.alive[i]) { p.fromArray(this.pos, i * 3); q.fromArray(this.rot, i * 4); const sc = this.scl[i]; s.set(sc, sc, sc); m4.compose(p, q, s); } else m4.makeScale(0, 0, 0);
            mesh.setMatrixAt(li, m4);
            const cs = KINDS[this.kind[i]].colors; col.setHex(cs[Math.floor(r() * cs.length)]); if (lump) col.offsetHSL(0, -0.1, (r() - .5) * 0.15); else col.offsetHSL(0, 0, (r() - .5) * 0.08); mesh.setColorAt(li, col);
        }
        this.meshes.forEach(m => { if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } });
        this.group = new THREE.Group(); this.meshes.forEach(m => m && this.group.add(m)); this.dirty = KINDS.map(() => [Infinity, -1]);
    }
    // Staubwolke (fern)
    buildFar() {
        const N = Math.min(4000, this.n), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); geo.setDrawRange(0, 0);
        const mat = new THREE.PointsMaterial({ size: 2.6 + this.def.per * 0.6, map: this.world.dot, color: new THREE.Color(this.def.tint).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
        this.far = new THREE.Points(geo, mat); this.far.frustumCulled = false; this.farMax = N; this.refreshFar();
    }
    refreshFar() {
        if (!this.far) return; const a = this.far.geometry.attributes.position, step = Math.max(1, Math.floor(this.n / this.farMax)); let k = 0;
        for (let i = 0; i < this.n && k < this.farMax; i += step) if (this.alive[i]) { a.setXYZ(k++, this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); }
        a.needsUpdate = true; this.far.geometry.setDrawRange(0, k); this.farLeft = this.left;
    }
    build() {
        if (this.built) return; this.generate(); this.buildGrid(); this.buildMeshes(); this.buildFar(); this.built = true;
        const sm = this.world.starMesh.clone(); sm.position.copy(this.star); sm.visible = !this.world.state.found.includes(this.def.i); this.starObj = sm; this.world.scene.add(sm);
    }
    // Ein Teil entfernen (gefangen). Gibt true zurück, wenn es noch da war
    take(i) {
        if (!this.alive[i]) return false; this.alive[i] = 0; this.left--;
        if (this.meshes) { const k = this.kind[i], li = this.local[i]; this.meshes[k].setMatrixAt(li, ZERO); const d = this.dirty[k]; if (li < d[0]) d[0] = li; if (li > d[1]) d[1] = li; }
        return true;
    }
    flush() {
        if (!this.meshes) return;
        this.meshes.forEach((m, k) => { const d = this.dirty[k]; if (!m || d[1] < 0) return; const a = m.instanceMatrix; if (a.addUpdateRange) { a.clearUpdateRanges && a.clearUpdateRanges(); a.addUpdateRange(d[0] * 16, (d[1] - d[0] + 1) * 16); } a.needsUpdate = true; d[0] = Infinity; d[1] = -1; });
        if (this.far && (this.farLeft - this.left) > this.n * 0.01) this.refreshFar();
    }
    // Alle lebenden Teile im Umkreis (Kugel) – Rückgabe: Indizes
    sphere(c, rad, max, out = []) {
        const r2 = rad * rad, x0 = Math.floor((c.x - rad) / CELL), x1 = Math.floor((c.x + rad) / CELL), y0 = Math.floor((c.y - rad) / CELL), y1 = Math.floor((c.y + rad) / CELL), z0 = Math.floor((c.z - rad) / CELL), z1 = Math.floor((c.z + rad) / CELL);
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
            const g = this.grid.get(((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024)); if (!g) continue;
            for (let j = 0; j < g.n; j++) { const i = g.a[j]; if (!this.alive[i]) continue; const dx = this.pos[i * 3] - c.x, dy = this.pos[i * 3 + 1] - c.y, dz = this.pos[i * 3 + 2] - c.z; if (dx * dx + dy * dy + dz * dz <= r2) { out.push(i); if (out.length >= max) return out; } }
        }
        return out;
    }
    // Kegel vor dem Spieler: Reichweite, halber Öffnungswinkel (cos)
    cone(o, dir, range, cosA, max, out = []) {
        const tmp = []; this.sphere(o, range, 1e9, tmp);
        const cand = [];
        for (const i of tmp) { const dx = this.pos[i * 3] - o.x, dy = this.pos[i * 3 + 1] - o.y, dz = this.pos[i * 3 + 2] - o.z, l = Math.hypot(dx, dy, dz) || 1e-6; if ((dx * dir.x + dy * dir.y + dz * dir.z) / l >= cosA) cand.push([l, i]); }
        cand.sort((a, b) => a[0] - b[0]); for (let j = 0; j < cand.length && out.length < max; j++) out.push(cand[j][1]); return out;
    }
    // Strahl: Teile nah an der Linie (radius), nächste zuerst
    ray(o, dir, range, rad, max, out = []) {
        const seen = new Set(), cand = [], c = new THREE.Vector3();
        for (let t = 0; t <= range; t += rad * 1.5) { c.copy(o).addScaledVector(dir, t); const tmp = this.sphere(c, rad, 1e9, []); for (const i of tmp) if (!seen.has(i)) { seen.add(i); cand.push([t, i]); } if (cand.length > max * 4) break; }
        cand.sort((a, b) => a[0] - b[0]); for (let j = 0; j < cand.length && out.length < max; j++) out.push(cand[j][1]); return out;
    }
    // Drohnen nehmen zusammenhängende Teile (Nummern liegen räumlich beieinander)
    takeRun(max, onTake) {
        let got = 0, guard = 0; if (this.left <= 0) return 0;
        while (got < max && this.left > 0 && guard++ < this.n * 2) { if (this.cursor >= this.n) this.cursor = 0; const i = this.cursor++; if (this.take(i)) { got++; onTake && onTake(i); } }
        return got;
    }
    get done() { return this.n - this.left; }
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// ---------- Spielstand der Sektoren: welche Teile fehlen (Lauflängen, kompakt) ----------
export function encodeAlive(a) {
    const out = []; let cur = 1, run = 0; const push = v => { while (v >= 128) { out.push((v & 127) | 128); v = Math.floor(v / 128); } out.push(v); };
    for (let i = 0; i < a.length; i++) { if (a[i] === cur) run++; else { push(run); cur = a[i]; run = 1; } } push(run);
    let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode.apply(null, out.slice(i, i + 8192)); return btoa(s);
}
export function decodeAlive(str, n) {
    const a = new Uint8Array(n).fill(1); if (!str) return a; const b = atob(str); let p = 0, i = 0, cur = 1;
    const rd = () => { let v = 0, m = 1, c; do { c = b.charCodeAt(p++); v += (c & 127) * m; m *= 128; } while (c & 128 && p < b.length); return v; };
    while (p < b.length && i < n) { const run = rd(); if (!cur) a.fill(0, i, Math.min(n, i + run)); i += run; cur ^= 1; }
    return a;
}

// ---------- Die ganze Welt ----------
export class World {
    constructor(scene, state, quality) {
        this.scene = scene; this.state = state; this.q = quality;
        this.geo = geoms(); this.dot = dotTexture();
        this.mats = KINDS.map((k, i) => spinMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: k.id === 'gold' ? 0.9 : k.id === 'panel' ? 0.35 : 0.55, roughness: k.id === 'gold' ? 0.25 : 0.5, emissive: k.id === 'gold' ? 0x7a4a00 : k.id === 'panel' ? 0x0a1a4a : 0x000000, emissiveIntensity: 0.6 }), k.id));
        const star = new THREE.Group();
        star.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })));
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffd76a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.1, 1.1, 1); star.add(glow);
        this.starMesh = star;
        this.sectors = SECTORS.map(d => new Sector(d, this));
        this.sky(); this.planet();
    }
    sky() {
        const r = rng(4242), N = 5000, p = new Float32Array(N * 3), c = new Float32Array(N * 3), col = new THREE.Color();
        for (let i = 0; i < N; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), R = 4200; p.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3); col.setHSL(0.55 + r() * 0.2, 0.4 * r(), 0.65 + r() * 0.35); c.set([col.r, col.g, col.b], i * 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: this.dot, transparent: true, depthWrite: false })); this.stars.frustumCulled = false; this.scene.add(this.stars);
        // Nebel im Hintergrund
        const neb = [[0x6d28d9, -2600, 900, -2400, 2600], [0x0ea5e9, 2900, -300, 1200, 2200], [0xdb2777, 400, 1500, 3200, 1800]];
        neb.forEach(([color, x, y, z, s]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.15), color, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); this.scene.add(sp); });
        // Sonne
        const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.25), color: 0xfff1c9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sun.position.set(2600, 1400, -1800); sun.scale.set(700, 700, 1); this.scene.add(sun);
        const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.6), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); core.position.copy(sun.position); core.scale.set(160, 160, 1); this.scene.add(core);
    }
    planet() {
        const mat = new THREE.ShaderMaterial({
            uniforms: { uSun: { value: new THREE.Vector3(2600, 1400, -1800).normalize() }, uTime: U_TIME },
            vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
            fragmentShader: `uniform vec3 uSun; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vW;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s; }
void main(){
  vec3 p = normalize(vP); float land = fbm(p*3.2 + 1.7); float cl = fbm(p*6. + vec3(uTime*.004,0.,0.));
  vec3 sea = mix(vec3(.08,.12,.42), vec3(.16,.28,.68), fbm(p*9.));
  vec3 ground = mix(vec3(.36,.24,.62), vec3(.55,.42,.82), fbm(p*12.));
  vec3 col = land > .53 ? ground : sea; col = mix(col, vec3(.92,.9,1.), smoothstep(.55,.8,cl)*.75);
  vec3 N = normalize(vN); vec3 L = normalize((viewMatrix * vec4(uSun,0.)).xyz); float d = max(dot(N,L), 0.);
  col *= .08 + d*1.05;
  float rim = pow(1. - max(dot(N, vec3(0,0,1)), 0.), 2.5); col += vec3(.45,.55,1.) * rim * (.25 + d*.9);
  gl_FragColor = vec4(col, 1.); }`,
        });
        const pl = new THREE.Mesh(new THREE.SphereGeometry(1500, 96, 64), mat); pl.position.set(-400, -2300, 900); this.scene.add(pl); this.planetMesh = pl;
        const atm = new THREE.Mesh(new THREE.SphereGeometry(1580, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'varying vec3 vN; void main(){ float r = pow(max(0., .72 - dot(vN, vec3(0,0,-1.)) ), 3.); gl_FragColor = vec4(vec3(.45,.5,1.)*r*1.6, r); }' }));
        atm.position.copy(pl.position); this.scene.add(atm);
        const moon = new THREE.Mesh(new THREE.SphereGeometry(160, 48, 32), new THREE.MeshStandardMaterial({ color: 0xb9b3c9, roughness: 1, metalness: 0 })); moon.position.set(1900, -500, 2900); this.scene.add(moon);
    }
    // Sektoren nach Bedarf bauen; nah = Instanzen, fern = Staubwolke
    update(cam, dt) {
        const st = this.state;
        this.sectors.forEach((s, i) => {
            const open = i < st.unlocked;
            if (!s.built) { if (!open && i > st.unlocked) return; s.build(); this.scene.add(s.far); }
            const d = cam.distanceTo(s.center), nearD = s.def.r + (this.q === 'low' ? 180 : this.q === 'high' ? 420 : 280);
            const near = d < nearD && s.left > 0;
            if (near !== s.near) { s.near = near; if (near) this.scene.add(s.group); else this.scene.remove(s.group); }
            s.far.visible = !near && s.left > 0; s.far.material.opacity = open ? 0.75 : 0.28;
            if (s.starObj) { s.starObj.visible = !st.found.includes(i) && d < 700; s.starObj.rotation.y += dt * 1.5; }
            s.flush();
        });
    }
    sectorAt(p) { for (const s of this.sectors) if (s.built && p.distanceTo(s.center) < s.def.r * 1.35 + 10) return s; return null; }
}
