// Astro räumt auf – die Schiffe von Luxx (nach der Flottenübersicht „Luxx Schiffe – Entsorgung & Recycling“):
// Kehrfix K1 (~12 m, Einsteiger mit Saugdüse), Bergungsschlepper B1 (~30 m, Greifarme, Winde, Schneidlaser),
// Müllfrachter MF-40 (~54 m, Containerfrachter mit Gitterrücken). Nase zeigt nach +Z, Unterkante auf y = 0.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr } from './gfx.js';

export const SHIPS = [
    { id: 'k1', name: 'Kehrfix K1', sub: 'Compact Salvage', price: 250000, cargo: 2500, speed: 70, rate: 160, range: 32, cone: 0.5, laser: 0,
        specs: [['Länge', '≈ 12 m'], ['Besatzung', '1'], ['Laderaum', '2.500 Teile'], ['Saugdüse', '160 Teile/s'], ['Tempo', '70 m/s']],
        text: 'Kompakter Abfallsammler und Einsteiger-Flitzer. Vorne die Saugdüse mit Magnetring, unten der Laderaum – nie wieder mit dem Rucksack zurückfliegen.' },
    { id: 'b7', name: 'Bergungsschlepper B1', sub: 'Towing & Salvage', price: 1200000, cargo: 8000, speed: 60, rate: 260, range: 38, cone: 0.5, laser: 2500, laserRange: 90,
        specs: [['Länge', '≈ 30 m'], ['Besatzung', '2–3'], ['Laderaum', '8.000 Teile'], ['Greifarme', '2, magnetisch'], ['Schneidlaser', '2.500 Schaden/s'], ['Tempo', '60 m/s']],
        text: 'Schwerer Bergungsschlepper mit verstärkter Brücke, Suchscheinwerfern, Schleppwinde und zwei Greifarmen. Zerlegt Wracks, bevor du „Rumms“ sagen kannst.' },
    { id: 'mf40', name: 'Müllfrachter MF-40', sub: 'Heavy Cargo', price: 5000000, cargo: 120000, speed: 50, rate: 700, range: 55, cone: 0.62, laser: 0,
        specs: [['Länge', '≈ 54 m'], ['Besatzung', '3–4'], ['Laderaum', '120.000 Teile'], ['Saugdüse', '700 Teile/s, breit'], ['Triebwerke', '4 Schwerlast'], ['Tempo', '50 m/s']],
        text: 'Das Arbeitstier für Massengut: Gitterrücken mit sechzehn Containern, Hilfskran, Andockkragen und vier Schwerlast-Triebwerken. Null Kompromisse.' },
];

let MAT = null;
function mats() {
    if (MAT) return MAT;
    const lack = (c, r = 2) => pbr('lack', { repeat: r, ao: true, color: c, env: 0.9 }), haut = c => pbr('rumpf', { repeat: 0.3, ao: true, color: c, env: 1 });
    MAT = {
        weiss: haut(0xe4e5e0), grau: haut(0x7a8087), gelb: lack(0xeaa81b), orange: lack(0xb34d22), blau: lack(0x1c3d5a),
        dunkel: pbr('metall', { repeat: 1, color: 0x2b2f35, env: 1 }), metall: pbr('metall', { repeat: 1, env: 1.2 }), warn: pbr('warn', { repeat: 1, env: 0.6 }),
        cOrange: pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }), cBlau: pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }), cGrau: pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }), cWeiss: pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 }),
        glas: new THREE.MeshStandardMaterial({ color: 0x0b1626, metalness: 0.9, roughness: 0.06, envMapIntensity: 2.2, emissive: 0x1a3550, emissiveIntensity: 0.35 }),
        duese: new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x7cc4ff, emissiveIntensity: 3 }),
        kern: new THREE.MeshStandardMaterial({ color: 0x020608, emissive: 0x67e8f9, emissiveIntensity: 2.2 }),
        licht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff4dd, emissiveIntensity: 5 }),
        navR: new THREE.MeshStandardMaterial({ color: 0, emissive: 0xef4444, emissiveIntensity: 5 }), navG: new THREE.MeshStandardMaterial({ color: 0, emissive: 0x22c55e, emissiveIntensity: 5 }),
    };
    return MAT;
}
// Texturkoordinaten aus der Lage (Würfelprojektion, Kachel in Metern) – passt für alle Grundkörper
function projUV(g, tile = 2) {
    const p = g.attributes.position, n = g.attributes.normal; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        if (ax >= ay && ax >= az) u.setXY(i, Z / tile, Y / tile); else if (ay >= az) u.setXY(i, X / tile, Z / tile); else u.setXY(i, X / tile, Y / tile); }
    return g;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z);
class SB {
    constructor() { this.g = new THREE.Group(); this.parts = new Map(); this.M = mats(); }
    // Teil hinzufügen (wird mit allen Teilen desselben Materials zusammengefasst)
    add(m, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
        geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(M4.compose(V(...p), Q.setFromEuler(E.set(...r)), V(...s))); projUV(geo);
        Object.keys(geo.attributes).forEach(a => { if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a); });
        if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(geo); return geo;
    }
    // eigenständiges Teil (leuchtende Düsen, Lichter)
    own(m, geo, p = [0, 0, 0], r = [0, 0, 0]) { const o = new THREE.Mesh(geo, this.M[m]); o.position.set(...p); o.rotation.set(...r); this.g.add(o); return o; }
    box(m, w, h, d, p, r, rad = 0.06) { return this.add(m, rad > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d), p, r); }
    cylZ(m, r1, r2, len, p, seg = 24, open = false) { return this.add(m, new THREE.CylinderGeometry(r2, r1, len, seg, 1, open), p, [Math.PI / 2, 0, 0]); }       // r1 hinten (-z), r2 vorne
    cylX(m, r, len, p, seg = 20) { return this.add(m, new THREE.CylinderGeometry(r, r, len, seg), p, [0, 0, Math.PI / 2]); }
    cylY(m, r, len, p, seg = 16) { return this.add(m, new THREE.CylinderGeometry(r, r, len, seg), p); }
    torusZ(m, R, t, p, seg = 40) { return this.add(m, new THREE.TorusGeometry(R, t, 8, seg), p); }
    // Stab zwischen zwei Punkten
    rod(m, a, b, r = 0.08, seg = 8) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); const geo = new THREE.CylinderGeometry(r, r, l, seg); geo.applyMatrix4(M4.compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return this.add(m, geo); }
    // Triebwerk: Gondel, Einlass mit Lüfterrad, Düse mit Glühen; zeigt nach -z
    engine(r, len, p, band = 'gelb') {
        const [x, y, z] = p, z0 = z - len / 2, z1 = z + len / 2;
        this.cylZ('grau', r * 0.95, r, len, p, 28);
        this.torusZ('dunkel', r, r * 0.12, [x, y, z1], 32); this.add('dunkel', new THREE.CircleGeometry(r * 0.9, 28), [x, y, z1 - 0.05]);
        this.cylZ('metall', r * 0.25, r * 0.3, r * 0.4, [x, y, z1 - 0.1], 12); for (let i = 0; i < 8; i++) this.box('metall', r * 0.08, r * 0.8, 0.05, [x + Math.cos(i * 0.785) * r * 0.45, y + Math.sin(i * 0.785) * r * 0.45, z1 - 0.12], [0, 0, i * 0.785 + 0.4], 0);
        this.torusZ(band, r * 1.01, r * 0.07, [x, y, z + len * 0.15], 32);
        this.add('dunkel', new THREE.LatheGeometry([new THREE.Vector2(r * 0.7, 0), new THREE.Vector2(r * 0.8, -r * 0.5), new THREE.Vector2(r * 0.9, -r * 0.9)], 28), [x, y, z0], [-Math.PI / 2, 0, 0]);
        this.own('duese', new THREE.CircleGeometry(r * 0.72, 28), [x, y, z0 - r * 0.15], [0, Math.PI, 0]);
    }
    nav(p, green) { this.own(green ? 'navG' : 'navR', new THREE.SphereGeometry(0.12, 8, 6), p); }
    done() {
        for (const [m, list] of this.parts) { const geo = mergeGeometries(list); geo.computeBoundingSphere(); const o = new THREE.Mesh(geo, this.M[m]); o.castShadow = o.receiveShadow = true; this.g.add(o); }
        this.g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        return this.g;
    }
}

// ---------- Kehrfix K1 ----------
function k1() {
    const b = new SB();
    for (const s of [-1, 1]) { b.cylZ('dunkel', 0.08, 0.08, 4.8, [s * 1.05, 0.08, -0.2], 10); b.box('dunkel', 0.14, 0.16, 0.3, [s * 1.05, 0.1, 2.25]); for (const z of [-1.6, 1.2]) b.box('dunkel', 0.13, 0.62, 0.13, [s * 1.05, 0.42, z], [0, 0, -s * 0.15]); }
    // Laderaum (orange) mit Rahmen, Warnstreifen und Magnetklammern
    b.add('cOrange', new RoundedBoxGeometry(2.3, 1.15, 3.8, 2, 0.12), [0, 1.27, -0.3]);
    for (const z of [-2.2, 1.6]) b.box('dunkel', 2.45, 1.25, 0.16, [0, 1.27, z]);
    b.box('warn', 2.34, 0.2, 3.84, [0, 0.8, -0.3], [0, 0, 0], 0);
    for (const s of [-1, 1]) for (const z of [-1.5, 0.9]) { b.box('gelb', 0.3, 0.55, 0.45, [s * 1.25, 1.75, z]); b.box('dunkel', 0.34, 0.12, 0.5, [s * 1.27, 2.05, z]); }
    // Rumpf, Unterseite, Rücken
    b.box('weiss', 2.5, 2.1, 6.6, [0, 2.85, 0.3], [0, 0, 0], 0.35);
    b.box('grau', 2.1, 0.4, 5.8, [0, 1.85, 0.4], [0, 0, 0], 0.15);
    b.box('grau', 1.1, 0.45, 4.4, [0, 4.0, -1.1], [0, 0, 0], 0.15);
    for (const s of [-1, 1]) { b.box('gelb', 0.05, 0.28, 3.2, [s * 1.27, 3.35, 0.4], [0, 0, 0], 0); b.box('dunkel', 0.04, 0.6, 0.8, [s * 1.27, 2.6, -1.6], [0, 0, 0], 0); for (let k = 0; k < 4; k++) b.box('dunkel', 0.05, 0.05, 0.6, [s * 1.28, 2.4 + k * 0.12, -1.6], [0, 0, 0], 0); }
    // Kanzel (facettiert) mit Rahmen
    b.add('glas', new THREE.CylinderGeometry(0.95, 1.15, 2.7, 6, 1), [0, 3.75, 2.25], [Math.PI / 2, 0, 0], [1, 1, 0.68]);
    b.box('dunkel', 0.09, 0.09, 2.7, [0, 4.42, 2.25], [0, 0, 0], 0); for (const s of [-1, 1]) b.box('dunkel', 0.08, 0.08, 2.6, [s * 0.86, 3.95, 2.25], [0, 0, 0], 0);
    b.box('dunkel', 2.0, 0.08, 0.08, [0, 4.05, 3.55], [0, 0, 0], 0);
    // Nase und Saugdüse mit Magnetring
    b.box('weiss', 2.1, 1.75, 1.5, [0, 2.6, 4.25], [0, 0, 0], 0.3);
    for (const s of [-1, 1]) b.box('gelb', 0.05, 0.6, 1.2, [s * 1.06, 2.75, 4.2], [0, 0, 0], 0);
    b.add('metall', new THREE.LatheGeometry([new THREE.Vector2(0.55, 0), new THREE.Vector2(0.62, 0.45), new THREE.Vector2(0.88, 0.95), new THREE.Vector2(1.15, 1.2), new THREE.Vector2(1.2, 1.25)], 32), [0, 2.2, 4.95], [Math.PI / 2, 0, 0]);
    b.torusZ('dunkel', 1.2, 0.14, [0, 2.2, 6.2], 40);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box('gelb', 0.26, 0.2, 0.45, [Math.cos(a) * 1.32, 2.2 + Math.sin(a) * 1.32, 6.05], [0, 0, a], 0.04); }
    b.own('kern', new THREE.CircleGeometry(0.58, 28), [0, 2.2, 5.0]); b.own('kern', new THREE.TorusGeometry(0.95, 0.04, 6, 40), [0, 2.2, 6.15]);
    // Seitentriebwerke an Auslegern
    for (const s of [-1, 1]) { b.box('grau', 1.2, 0.35, 1.7, [s * 1.6, 3.05, -2.4], [0, 0, 0], 0.1); b.engine(0.72, 3.6, [s * 2.45, 3.05, -2.6]); }
    // Leitwerke mit orangen Spitzen
    for (const s of [-1, 1]) { const rz = -s * 0.32; b.box('weiss', 0.14, 1.5, 1.4, [s * 0.75, 4.7, -3.0], [0.25, 0, rz], 0.05); b.box('orange', 0.16, 0.45, 1.0, [s * (0.75 + Math.sin(-rz) * 0.85), 4.7 + Math.cos(rz) * 0.85, -3.25], [0.25, 0, rz], 0.04); }
    // Steuerdüsen, Lichter
    for (const s of [-1, 1]) { b.box('dunkel', 0.3, 0.3, 0.3, [s * 1.15, 3.6, 4.6]); b.nav([s * 3.2, 3.05, -1.0], s > 0); }
    b.own('licht', new THREE.CircleGeometry(0.16, 12), [0.7, 3.1, 5.01]); b.own('licht', new THREE.CircleGeometry(0.16, 12), [-0.7, 3.1, 5.01]);
    return b.done();
}

// ---------- Bergungsschlepper B1 ----------
function b1() {
    const b = new SB();
    // Landebeine
    for (const [x, z] of [[-3.4, -6], [3.4, -6], [-3.4, 6], [3.4, 6]]) { b.box('dunkel', 0.45, 2.6, 0.45, [x, 1.4, z], [0, 0, x > 0 ? -0.2 : 0.2]); b.box('dunkel', 1.3, 0.2, 1.6, [x + Math.sign(x) * 0.3, 0.1, z]); b.cylX('metall', 0.18, 0.6, [x, 2.5, z]); }
    // Rumpf mit Panzerplatten
    b.box('weiss', 7.5, 5.4, 17, [0, 5.3, -1], [0, 0, 0], 0.5);
    b.box('grau', 6.8, 0.5, 14, [0, 8.2, -1.5], [0, 0, 0], 0.15);
    for (const s of [-1, 1]) { for (const z of [-6.5, -1, 4.5]) b.box('grau', 0.3, 3.4, 5, [s * 3.85, 5.2, z], [0, 0, 0], 0.08); b.box('gelb', 0.12, 0.42, 15, [s * 3.88, 7.25, -1], [0, 0, 0], 0); b.box('warn', 0.1, 0.4, 6, [s * 3.95, 3.2, -6.5], [0, 0, 0], 0); }
    b.box('dunkel', 6.2, 1.2, 15, [0, 2.4, -1], [0, 0, 0], 0.2);
    // Brücke vorne (verstärkt), drei Scheiben, Suchscheinwerfer
    b.box('weiss', 6.6, 4.4, 4.6, [0, 5.7, 9.6], [0, 0, 0], 0.45);
    b.box('grau', 6.4, 2.3, 0.7, [0, 6.6, 11.85], [-0.45, 0, 0], 0.12);
    [-2.1, 0, 2.1].forEach(x => { b.box('glas', 1.75, 1.15, 0.12, [x, 6.7, 12.05], [-0.45, 0, 0], 0.04); b.box('dunkel', 1.9, 0.12, 0.2, [x, 7.25, 11.85], [-0.45, 0, 0], 0); });
    b.box('gelb', 6.65, 0.35, 0.1, [0, 4.8, 11.92], [0, 0, 0], 0);
    for (const s of [-1, 1]) { b.cylZ('dunkel', 0.5, 0.5, 0.7, [s * 2.7, 4.2, 12.1], 16); b.own('licht', new THREE.CircleGeometry(0.42, 16), [s * 2.7, 4.2, 12.46]); }
    b.cylZ('dunkel', 0.35, 0.35, 0.5, [0, 8.25, 11.4], 12); b.own('licht', new THREE.CircleGeometry(0.3, 12), [0, 8.25, 11.66]);
    // Greifarme mit Magnetklauen
    for (const s of [-1, 1]) { const x = s * 2.6;
        b.box('dunkel', 1.3, 1.3, 1.3, [x, 3.0, 10.9]); b.cylX('metall', 0.45, 1.5, [x, 3.0, 10.9]);
        b.box('gelb', 0.8, 0.8, 4.6, [x, 2.3, 13.1], [0.35, 0, 0], 0.1); b.cylX('dunkel', 0.4, 1.0, [x, 1.5, 15.2]);
        b.box('gelb', 0.7, 0.7, 3.6, [x, 1.7, 16.9], [-0.35, 0, 0], 0.1); b.cylZ('dunkel', 0.5, 0.6, 0.6, [x, 2.3, 18.6], 16);
        for (let f = 0; f < 3; f++) { const a = f / 3 * Math.PI * 2 + 0.5; b.box('dunkel', 0.22, 0.22, 1.7, [x + Math.cos(a) * 0.45, 2.3 + Math.sin(a) * 0.45, 19.6], [-Math.sin(a) * 0.35, Math.cos(a) * 0.35, 0], 0.05); } }
    // Triebwerke hinten (zwei groß, zwei klein oben)
    for (const s of [-1, 1]) { b.box('grau', 2.4, 1.3, 3.4, [s * 4.4, 5.6, -8.6], [0, 0, 0], 0.15); b.engine(1.7, 6, [s * 5.7, 5.6, -9.2]); b.box('grau', 1.2, 0.8, 2.4, [s * 2.4, 8.7, -9.6], [0, 0, 0], 0.1); b.engine(0.95, 4, [s * 2.4, 9.5, -10]); }
    // Schleppwinde auf einem Gittergestell
    for (const x of [-2.2, 2.2]) for (const z of [-4, -10]) b.box('metall', 0.22, 2.4, 0.22, [x, 9.6, z], [0, 0, 0], 0);
    for (const x of [-2.2, 2.2]) b.box('metall', 0.22, 0.22, 6.2, [x, 10.8, -7], [0, 0, 0], 0);
    b.cylX('gelb', 0.95, 3.6, [0, 10.4, -7], 24); for (let i = 0; i < 6; i++) b.add('dunkel', new THREE.TorusGeometry(0.97, 0.06, 6, 24), [-1.4 + i * 0.56, 10.4, -7], [0, Math.PI / 2, 0]);
    b.rod('metall', [-2.2, 8.4, -4], [2.2, 10.8, -10], 0.08); b.rod('metall', [2.2, 8.4, -4], [-2.2, 10.8, -10], 0.08);
    // Wartungsgang an den Seiten, Leiter
    for (const s of [-1, 1]) { b.box('metall', 0.08, 0.08, 12, [s * 4.25, 8.6, -1], [0, 0, 0], 0); for (let z = -6.5; z <= 4.5; z += 2.2) b.box('metall', 0.06, 0.6, 0.06, [s * 4.25, 8.3, z], [0, 0, 0], 0); }
    for (const s of [-1, 1]) b.box('metall', 0.08, 4.6, 0.08, [4.0, 2.5, 3.4 + s * 0.3], [0, 0, 0], 0); for (let y = 0.6; y < 4.8; y += 0.45) b.box('metall', 0.06, 0.06, 0.6, [4.0, y, 3.4], [0, 0, 0], 0);
    b.nav([-3.9, 7.8, 7], false); b.nav([3.9, 7.8, 7], true);
    return b.done();
}

// ---------- Müllfrachter MF-40 ----------
function mf40() {
    const b = new SB(), C = ['cBlau', 'cOrange', 'cGrau', 'cWeiss', 'cOrange', 'cBlau', 'cWeiss', 'cGrau'];
    // Landebeine
    for (const z of [-13, 0, 13]) for (const s of [-1, 1]) { b.box('dunkel', 0.5, 2.3, 0.5, [s * 3.6, 1.2, z], [0, 0, -s * 0.15]); b.box('dunkel', 1.4, 0.2, 1.8, [s * 3.8, 0.1, z]); }
    // Gitterrücken: Hauptträger, Seitenholme, Streben
    b.box('dunkel', 2.4, 2.4, 36, [0, 5.9, 0], [0, 0, 0], 0.1);
    for (const s of [-1, 1]) for (const y of [2.5, 9.3]) b.box('metall', 0.35, 0.35, 36, [s * 4.2, y, 0], [0, 0, 0], 0);
    for (let z = -16.5; z <= 16.5; z += 5.5) for (const s of [-1, 1]) { b.box('metall', 0.3, 7.1, 0.3, [s * 4.2, 5.9, z], [0, 0, 0], 0); if (z < 16) b.rod('metall', [s * 4.2, 2.5, z], [s * 4.2, 9.3, z + 5.5], 0.1); }
    for (let z = -16.5; z <= 16.5; z += 5.5) { b.box('metall', 8.4, 0.3, 0.3, [0, 2.5, z], [0, 0, 0], 0); b.box('metall', 8.4, 0.3, 0.3, [0, 9.3, z], [0, 0, 0], 0); }
    // Container: 4 Abschnitte × 2 Seiten × 2 Lagen, mit Eckpfosten
    let i = 0;
    for (let seg = 0; seg < 4; seg++) for (const s of [-1, 1]) for (const ly of [0, 1]) {
        const z = -12.45 + seg * 8.3, x = s * 2.65, y = 4.55 + ly * 2.75;
        b.add(C[i++ % C.length], new THREE.BoxGeometry(2.6, 2.65, 8.0), [x, y, z]);
        for (const dx of [-1.25, 1.25]) for (const dz of [-3.95, 3.95]) b.box('dunkel', 0.14, 2.7, 0.14, [x + dx, y, z + dz], [0, 0, 0], 0);
    }
    // Brückenmodul vorne mit Fensterband
    b.box('weiss', 7.4, 6.2, 7.6, [0, 5.4, 21.2], [0, 0, 0], 0.6);
    b.box('weiss', 6.6, 3.8, 3.4, [0, 4.6, 26.0], [0.22, 0, 0], 0.5);
    b.box('glas', 5.6, 0.95, 0.12, [0, 6.75, 25.2], [-0.5, 0, 0], 0.04); for (const s of [-1, 1]) b.box('glas', 0.1, 0.9, 2.2, [s * 3.72, 6.4, 22.6], [0, 0, 0], 0.03);
    for (const s of [-1, 1]) { b.box('gelb', 0.08, 0.5, 6.8, [s * 3.72, 4.1, 21.2], [0, 0, 0], 0); b.cylZ('dunkel', 0.45, 0.45, 0.6, [s * 2.4, 3.2, 27.5], 14); b.own('licht', new THREE.CircleGeometry(0.38, 14), [s * 2.4, 3.2, 27.82]); }
    b.box('warn', 7.45, 0.4, 0.1, [0, 2.6, 25.0], [0, 0, 0], 0);
    // Saugdüse unter der Brücke
    b.add('metall', new THREE.LatheGeometry([new THREE.Vector2(1.2, 0), new THREE.Vector2(1.3, 0.6), new THREE.Vector2(1.9, 1.4), new THREE.Vector2(2.2, 1.6)], 32), [0, 1.9, 26.4], [Math.PI / 2, 0, 0]); b.torusZ('dunkel', 2.2, 0.2, [0, 1.9, 28.0], 40); b.own('kern', new THREE.CircleGeometry(1.15, 28), [0, 1.9, 26.45]);
    // Antriebsblock mit vier Schwerlast-Triebwerken
    b.box('grau', 9.2, 8.2, 6.2, [0, 5.8, -21.1], [0, 0, 0], 0.5);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { b.box('grau', 1.6, 1.6, 2.8, [sx * 4.6, 5.8 + sy * 2.4, -22], [0, 0, 0], 0.1); b.engine(1.75, 5.6, [sx * 5.9, 5.8 + sy * 2.45, -23.4]); }
    // Seitentanks, Hilfskran, Andockkragen, Magnetschienen
    for (const s of [-1, 1]) { b.add('weiss', new THREE.CapsuleGeometry(1.25, 11, 8, 20), [s * 5.6, 2.6, 4], [Math.PI / 2, 0, 0]); for (const z of [-1, 4, 9]) b.torusZ('gelb', 1.27, 0.08, [s * 5.6, 2.6, z], 24); b.box('gelb', 0.25, 0.4, 30, [s * 4.45, 1.4, 0], [0, 0, 0], 0.05); }
    b.cylY('gelb', 0.7, 1.4, [0, 10.1, 9]); b.box('gelb', 0.5, 0.5, 9, [0, 11.6, 12.6], [-0.35, 0, 0], 0.08); b.box('gelb', 0.5, 2.2, 0.5, [0, 11, 9]); b.cylY('dunkel', 0.03, 3, [0, 10.6, 16.8], 6); b.add('dunkel', new THREE.TorusGeometry(0.3, 0.07, 6, 12, Math.PI * 1.4), [0, 9.0, 16.8]);
    for (const z of [-14, 14]) { b.cylY('dunkel', 1.4, 0.8, [0, 9.9, z], 24); b.add('gelb', new THREE.TorusGeometry(1.4, 0.15, 8, 32), [0, 10.3, z], [Math.PI / 2, 0, 0]); }
    b.nav([-4.6, 9.4, 24.5], false); b.nav([4.6, 9.4, 24.5], true); b.nav([0, 10.2, -24], false);
    return b.done();
}

export function buildShip(id) { return id === 'k1' ? k1() : id === 'mf40' ? mf40() : b1(); }
