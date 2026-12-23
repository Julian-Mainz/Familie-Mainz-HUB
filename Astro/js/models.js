// Astro räumt auf – Modelle, im Spiel erzeugt: Schrott (je Art mehrere Formen, nah fein / fern grob), Materialien.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { vorlage } from './truemmer.js';

export const rnd = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Hilfen: alles nicht-indiziert mit position/normal/uv, damit es sich zusammenfügen lässt
export function prep(g) { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); ['color', 'uv1', 'uv2'].forEach(a => g.deleteAttribute && g.attributes[a] && g.deleteAttribute(a)); return g; }
export function merge(list, groups = false) { const g = mergeGeometries(list.map(prep), groups); g.computeBoundingSphere(); return g; }
function xf(g, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) { g.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s))); return g; }
function uvScale(g, k) { const uv = g.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k); return g; }
function noiseDisplace(g, amp, freq, seed) { const r = rnd(seed), off = [r() * 100, r() * 100, r() * 100], p = g.attributes.position, v = new THREE.Vector3();
    const n = (x, y, z) => Math.sin(x * freq + off[0]) * Math.cos(y * freq * 1.3 + off[1]) + Math.sin(z * freq * 0.7 + off[2]) * 0.6 + Math.sin((x + z) * freq * 2.1) * 0.3;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const l = v.length() || 1; const d = 1 + n(v.x, v.y, v.z) * amp; p.setXYZ(i, v.x * d, v.y * d, v.z * d); } g.computeVertexNormals(); return g; }

// ---------- Schrauben & Co. ----------
function bolt(hi) {
    const head = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 6); xf(head, { p: [0, 0.5, 0] });
    const prof = [V3(0, -0.5, 0)], n = hi ? 14 : 2;
    for (let i = 0; i <= n; i++) { const y = -0.5 + i / n * 0.88; prof.push(V3(hi ? (i % 2 ? 0.2 : 0.17) : 0.19, y, 0)); }
    prof.push(V3(0.2, 0.38, 0), V3(0, 0.38, 0));
    const shaft = new THREE.LatheGeometry(prof, hi ? 10 : 6); uvScale(shaft, 0.6);
    const washer = new THREE.CylinderGeometry(0.46, 0.46, 0.05, hi ? 20 : 8); xf(washer, { p: [0, 0.35, 0] });
    return merge([head, shaft, washer]);
}
function nut(hi) {
    const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.5, Math.sin(a) * 0.5); }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.24, 0, Math.PI * 2, true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: hi, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: hi ? 14 : 6 }); uvScale(g, 0.8); g.center(); return g;
}
function bracket(hi) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1, 0); s.lineTo(1, 0.12); s.lineTo(0.12, 0.12); s.lineTo(0.12, 0.8); s.lineTo(0, 0.8); s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: hi, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); uvScale(g, 0.7); g.center(); return g;
}
// ---------- Bleche ----------
function tornPanel(hi, seed) {
    const r = rnd(seed), s = new THREE.Shape(), pts = [], W = 0.6, H = 0.42, n = hi ? 28 : 12;
    for (let i = 0; i < n; i++) { const t = i / n, a = t * Math.PI * 2, ex = Math.cos(a), ey = Math.sin(a), k = Math.max(Math.abs(ex) / W, Math.abs(ey) / H), j = 0.75 + r() * 0.35 - (r() < 0.2 ? 0.25 : 0); pts.push([ex / k * j, ey / k * j]); }
    pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 1 }); uvScale(g, 0.9);
    const p = g.attributes.position, bend = 0.25 + r() * 0.4, twist = (r() - 0.5) * 0.6;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + bend * x * x + twist * x * y + Math.sin(x * 7 + y * 5) * 0.015); }
    g.computeVertexNormals(); g.center(); return g;
}
function hull(hi, seed) {
    const r = rnd(seed), th = 0.7 + r() * 0.5;
    const skin = new THREE.CylinderGeometry(1.1, 1.1, 0.8, hi ? 16 : 6, 1, true, 0, th);
    const inner = new THREE.CylinderGeometry(1.06, 1.06, 0.8, hi ? 16 : 6, 1, true, 0, th); const ip = inner.attributes.normal; for (let i = 0; i < ip.count; i++) ip.setXYZ(i, -ip.getX(i), -ip.getY(i), -ip.getZ(i));
    const idx = inner.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
    const parts = [skin, inner];
    if (hi) for (let k = 0; k < 3; k++) { const rib = new THREE.TorusGeometry(1.05, 0.025, 4, 12, th); xf(rib, { p: [0, -0.35 + k * 0.35, 0], r: [Math.PI / 2, 0, 0] }); parts.push(rib); }
    const g = merge(parts); uvScale(g, 1.2); g.center(); return g;
}
function foil(hi, seed) { const g = new THREE.IcosahedronGeometry(0.45, hi ? 3 : 1); noiseDisplace(g, 0.35, 7 + seed % 5, seed); xf(g, { s: [1, 0.55, 0.85] }); uvScale(g, 1.5); return g; }
// ---------- Kabel ----------
function cable(hi, seed, plugs) {
    const r = rnd(seed), parts = [];
    for (let k = 0; k < (hi ? 2 : 1); k++) {
        if (hi && k === 1 && !plugs) break;
        const pts = Array.from({ length: 9 }, () => V3((r() - 0.5) * 0.9, (r() - 0.5) * 0.6, (r() - 0.5) * 0.9));
        const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
        const t = new THREE.TubeGeometry(curve, hi ? 36 : 14, 0.034, hi ? 5 : 3, false); uvScale(t, 1); parts.push(t);
        if (plugs && hi) [0, 1].forEach(e => { const p = curve.getPoint(e), d = curve.getTangent(e); const c = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8); c.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d), V3(1, 1, 1))); parts.push(c); });
    }
    return merge(parts);
}
// ---------- Solarpaneele & Satelliten ----------
function solarFrag(hi, seed) {
    const r = rnd(seed), s = new THREE.Shape(), W = 0.65, H = 0.4; s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, H * (0.2 + r() * 0.6));
    const n = hi ? 8 : 3; for (let i = 1; i < n; i++) s.lineTo(W - i / n * 2 * W * (0.6 + r() * 0.2), H * (0.3 + r() * 0.7)); s.lineTo(-W, H); s.lineTo(-W, -H);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }); uvScale(g, 0.75); g.center();
    if (!hi) return g;
    const frame = new THREE.BoxGeometry(1.32, 0.05, 0.06); xf(frame, { p: [0, -0.4, 0] });
    return merge([g, xf(frame, { r: [Math.PI / 2, 0, 0] })], true);
}
function satellite(hi, seed) {
    const r = rnd(seed), body = new RoundedBoxGeometry(0.55, 0.55, 0.7, hi ? 2 : 1, 0.05); uvScale(body, 0.9);
    const wing = s => { const w = new THREE.BoxGeometry(0.9, 0.025, 0.5); uvScale(w, 0.8); return xf(w, { p: [s * 0.78, 0, 0], r: [0, 0, s * (r() - 0.5) * 0.6] }); };
    const rod = new THREE.CylinderGeometry(0.012, 0.012, 0.6, 5); xf(rod, { p: [0, 0.55, 0.1] });
    const dish = new THREE.SphereGeometry(0.22, hi ? 16 : 6, hi ? 6 : 3, 0, Math.PI * 2, 0, 0.9); xf(dish, { p: [0, 0.05, 0.5], r: [Math.PI / 2, 0, 0] });
    const g = mergeGeometries([prep(body), prep(merge([wing(1), wing(-1)])), prep(merge([rod, dish]))], true); g.computeBoundingSphere(); return g;
}
// Klumpen: zusammengepresste Teile
function lump(hi, seed, kinds) {
    const r = rnd(seed), parts = [[], [], [], []];
    for (let k = 0; k < (hi ? 5 : 3); k++) {
        const t = Math.floor(r() * 4), g = t === 0 ? bolt(false) : t === 1 ? (r() < 0.5 ? tornPanel(false, seed + k) : foil(false, seed + k)) : t === 2 ? cable(false, seed + k) : solarFrag(false, seed + k);
        const s = 0.45 + r() * 0.5; xf(g, { p: [(r() - .5) * 0.7, (r() - .5) * 0.5, (r() - .5) * 0.7], r: [r() * 6, r() * 6, r() * 6], s: [s, s, s] }); parts[t].push(prep(g));
    }
    const core = new THREE.IcosahedronGeometry(0.42, hi ? 1 : 0); noiseDisplace(core, 0.25, 5, seed); parts[1].push(prep(core));
    const used = parts.map((p, i) => p.length ? i : -1).filter(i => i >= 0);
    const g = mergeGeometries(used.map(i => mergeGeometries(parts[i], false)), true); g.groups.forEach((gr, j) => gr.materialIndex = used[j]); g.computeBoundingSphere(); return g;
}

// ---------- Material-Satz für den Schrott (mit Drehen im Shader) ----------
const farbig = m => { m.vertexColors = true; return m; };
export function junkMaterials(spin) {
    const M = {
        // Teil 11: Formen aus der Werkstatt haben Farbe, Ruß und Schatten in den Eckfarben, deshalb reicht ein Material je Form
        w_metall: spin(farbig(pbr('metall', { repeat: 1, env: 1.1, metal: 0.62 })), 'w_metall'), w_lack: spin(farbig(new THREE.MeshStandardMaterial({ map: tex('kabel.jpg', true, 1), roughness: 0.52, metalness: 0.22, envMapIntensity: 0.9 })), 'w_lack'), w_folie: spin(farbig(pbr('folie', { repeat: 1, env: 1.2, ns: 0.8, metal: 0.72 })), 'w_folie'),
        w_kabel: spin(farbig(pbr('kabel', { repeat: 1, env: 0.6 })), 'w_kabel'), w_solar: spin(farbig(new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.35, envMapIntensity: 1.2 })), 'w_solar'), w_gold: spin(farbig(pbr('metall', { repeat: 1, env: 1.6, metal: 0.8, color: 0xffc04a, emissive: 0x4a2c00, ei: 1 })), 'w_gold'),
        metall: spin(pbr('metall', { repeat: 1, env: 1.1 }), 'metall'),
        lack: spin(pbr('lack', { repeat: 1, ao: true, env: 0.8 }), 'lack'),
        lack2: spin(pbr('lack', { repeat: 1, ao: true, env: 0.8, side: THREE.DoubleSide }), 'lack2'),
        folie: spin(pbr('folie', { repeat: 1.5, env: 1.0, ns: 1.2 }), 'folie'),
        kabel: spin(pbr('kabel', { repeat: 1, env: 0.5 }), 'kabel'),
        solar: spin(pbr('solar', { repeat: 1, env: 1.2 }), 'solar'),
        gold: spin(pbr('metall', { repeat: 1, env: 1.6, color: 0xffd27a, emissive: 0x3a2200, ei: 1 }), 'gold'),
    };
    M.gold.roughness = 0.6;
    return M;
}

// Formen je Schrottart: { hi, lo, mat (Name oder Liste), w (Gewicht), colors }
export function junkShapes() {
    const steel = [0xc9ccd0, 0xa9adb3, 0x8a8f96, 0x6c7178, 0xb9a67a], paint = [0xf1f1ec, 0xf1f1ec, 0xd4d6d9, 0xb5b8bc, 0xe08a3c, 0x50555c, 0x2f5fa8, 0xa63d32];
    const foilC = [0xe0b04e, 0xd7a03c, 0xdfe3e8, 0xc4c9cf, 0xc77d48], cab = [0xc0392b, 0x2563eb, 0x1f2328, 0xeab308, 0xf1f5f9, 0x16a34a, 0xea580c], sol = [0xffffff, 0xffe2b0, 0xd8e4ff];
    const v = (hi, lo, mat, w, colors, form, matW) => ({ hi, lo, mat, w, colors, form, matW });   // form = Name in modelle/schrott.glb, matW = Material dazu
    const out = [
        [v(bolt(true), bolt(false), 'metall', 3.4, steel, 'bolzen', 'w_metall'), v(nut(true), nut(false), 'metall', 2.2, steel, 'mutter', 'w_metall'), v(bracket(true), bracket(false), 'metall', 1.3, steel, 'winkel', 'w_metall'), v(nut(true), nut(false), 'metall', 0.6, steel, 'feder', 'w_metall'), v(bolt(true), bolt(false), 'metall', 0.8, steel, 'ventil', 'w_metall')],
        [v(tornPanel(true, 11), tornPanel(false, 11), 'lack', 2, paint, 'blech_a', 'w_lack'), v(tornPanel(true, 12), tornPanel(false, 12), 'lack', 2, paint, 'blech_b', 'w_lack'), v(hull(true, 13), hull(false, 13), 'lack2', 1.2, paint, 'schale', 'w_lack'), v(foil(true, 14), foil(false, 14), 'folie', 1.6, foilC, 'folie_a', 'w_folie'), v(foil(true, 15), foil(false, 15), 'folie', 1.2, foilC, 'folie_b', 'w_folie')],
        [v(cable(true, 21), cable(false, 21), 'kabel', 2, cab, 'kabel_a', 'w_kabel'), v(cable(true, 22), cable(false, 22), 'kabel', 2, cab, 'kabel_b', 'w_kabel'), v(cable(true, 23, true), cable(false, 23), 'kabel', 1, cab, 'kabel_c', 'w_kabel')],
        [v(solarFrag(true, 31), solarFrag(false, 31), ['solar', 'metall'], 2, sol, 'solar_a', 'w_solar'), v(solarFrag(true, 32), solarFrag(false, 32), ['solar', 'metall'], 2, sol, 'solar_b', 'w_solar'), v(satellite(true, 33), satellite(false, 33), ['folie', 'solar', 'metall'], 1, [0xffffff, 0xf4ecd8, 0xe8eef8], 'minisat', 'w_solar')],
        [v(bolt(true), bolt(false), 'gold', 1, [0xffffff], 'bolzen', 'w_gold')],
    ];
    out.forEach((list, k) => addMini(list, k === 1 || k === 3)); return out;
}
// Kleinste Detailstufe (weit weg): einfacher Körper in Größe der Form
export function addMini(list, box) {
    list.forEach(v => { v.hi.computeBoundingBox(); const b = v.hi.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
        const g = box ? new THREE.BoxGeometry(Math.max(s.x, 0.05), Math.max(s.y, 0.05), Math.max(s.z, 0.05)) : new THREE.IcosahedronGeometry(0.5, 0).scale(s.x, s.y, s.z); g.translate(c.x, c.y, c.z);
        v.mini = prep(g); if (Array.isArray(v.mat)) v.mini.addGroup(0, v.mini.attributes.position.count, 0); });
    return list;
}
export function lumpShapes() {
    return addMini([0, 1, 2, 3].map(k => ({ hi: lump(true, 100 + k), lo: lump(false, 200 + k), mat: ['metall', 'lack', 'kabel', 'solar'], w: 1, colors: [0xffffff, 0xe8e2d6, 0xd6dbe2, 0xf0d8b0], form: 'klumpen_' + 'abcd'[k], matW: 'w_lack' })), false);
}
// Formen aus der Werkstatt einsetzen (nah, mittel, fern); ohne Datei bleiben die Code-Formen
export function werkstattFormen(liste) {
    let n = 0; for (const v of liste) { const f = v.form && vorlage(v.form); if (!f || f.length < 3) continue; [v.hi, v.lo, v.mini] = f.map(t => t[0][0]); v.mat = v.matW; n++; } return n;
}
export { tex };
