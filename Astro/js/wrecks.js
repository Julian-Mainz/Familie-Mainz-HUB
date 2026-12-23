// Astro räumt auf – Wracks (Großschrott) in den Sektoren: Raketenstufen, Satelliten, Kapseln, Tanks, Stationsmodule.
// Schneidlaser (Taste 5): zerlegt ein Wrack in Segmente, die man mit Traktorstrahl oder Kescher birgt (130 % der Prämie).
// Sprengladung (Taste 6): knackt die Panzerung von Tanks und Stationsmodulen; was sie ganz zerlegt, bringt 60 % sofort.
// Gepanzerte Wracks nimmt der Laser nur mit einem Zehntel der Kraft, bis eine Ladung sie geknackt hat.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { rng, dotTexture } from './world.js';
import { WRECK_TYPES, wreckHp, wreckReward, UP, RIESE_DAEMPFUNG, EXTRA_WRACKS } from './data.js';
import { NACHSCHUB } from './daten/schrott.js';
import { repariere, SCHAEDEN } from './daten/betrieb.js';
import { sprengladung, mats as wmats } from './werkzeug-modelle.js';
import { wrackTauschen, wennDa, truemmerTeil, notlicht, vorlage, truemmerMats } from './truemmer.js';
import { bauWerkzeug } from './werkzeug-glb.js';
export const SEGMENT_BONUS = 1.3, SPRENG_ANTEIL = 0.6, PANZER_LASER = 0.1;

let MATS = null;
function mats() {
    if (MATS) return MATS;
    MATS = { weiss: pbr('wrack', { repeat: 1, ao: true, color: 0xeeeef0 }), orange: pbr('wrack', { repeat: 1, ao: true, color: 0xe08a34 }), grau: pbr('wrack', { repeat: 1, ao: true, color: 0x7a818c }),
        metall: pbr('metall', { repeat: 1.5 }), dunkel: pbr('metall', { repeat: 1.5, color: 0x2a2e34 }), folie: pbr('folie', { repeat: 2, color: 0xdcae55 }), solar: pbr('solar', { repeat: 1 }), haut: pbr('haut', { repeat: 1, ao: true }),
        verbrannt: pbr('wrack', { repeat: 1.5, ao: true, color: 0x3a312b }) };
    MATS.weissD = MATS.weiss.clone(); MATS.weissD.side = THREE.DoubleSide;
    MATS.fels = pbr('b-beton', { repeat: 2, ao: true, color: 0x8d8a84 }); MATS.ader = pbr('b-beton', { repeat: 3, ao: true, color: 0xe9e4d6 });
    MATS.kristall = new THREE.MeshStandardMaterial({ color: 0xa8ecff, emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: 0.15, metalness: 0.1 });
    return MATS;
}
// Ausstellungsstücke (Schauraum und besondere Funde draußen, T2): Modelle aus dem Wrackbaukasten, etwas aufgehübscht
export function ausstellungsModell(art) {
    const M = mats(), g = new THREE.Group();
    if (art === 'antenne') { const f = tauschen(build('funksat', 5), 'funksat', 1), sch = f.children.find(c => c.userData.name === 'Parabolantenne'), turm = f.children.find(c => c.userData.name === 'Antennenturm'); [sch, turm].forEach(x => g.add(x)); g.children.forEach(x => x.position.y -= 1.4); }
    else { const m = build(art, art === 'sat' ? 77 : art === 'sonde' ? 9 : 3); g.add(m); if (art !== 'sonde') tauschen(m, art, 1); }
    if (art === 'sonde') { const lang = []; g.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.height > 8) lang.push(o); }); lang.forEach(o => o.parent.remove(o));   // ohne den langen Magnetometermast
        const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0xd4a84a, metalness: 1, roughness: 0.25 })); platte.rotation.z = Math.PI / 2; platte.position.set(1.52, 0, 0); g.add(platte); tauschen(g.children[0], 'sonde', 1, { ohneMast: true }); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}
// build() liefert das Code-Modell. Daran werden Trefferkugel, Panzerplatten und Stücke gemessen, danach setzt tauschen() das Modell aus der Werkstatt ein
const tauschen = (g, art, groesse, opt) => { wennDa('wracks', da => { if (da) wrackTauschen(g, art, groesse, opt); }); return g; };
function build(type, seed) {
    const M = mats(), g = new THREE.Group(), r = rng(seed), o = (geo, m, p, rot) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (rot) x.rotation.set(...rot); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    if (type === 'stufe') {
        o(new THREE.CylinderGeometry(1.6, 1.6, 10, 40, 1, true), M.weiss, [0, 0, 0]); o(new THREE.CylinderGeometry(1.62, 1.62, 1.6, 40, 1, true), M.orange, [0, 2.6, 0]);
        o(new THREE.CylinderGeometry(1.55, 1.55, 10, 40, 1, true), M.dunkel, [0, 0, 0]).material = M.dunkel;
        const bell = new THREE.LatheGeometry([new THREE.Vector2(0.5, 0), new THREE.Vector2(0.7, -0.8), new THREE.Vector2(1.2, -2.2)], 32); o(bell, M.dunkel, [0, -5, 0]);
        o(new THREE.TorusGeometry(1.62, 0.12, 8, 40), M.metall, [0, -4.9, 0], [Math.PI / 2, 0, 0]);
        const top = new THREE.CylinderGeometry(1.6, 1.6, 1.2, 40, 4, true); const p = top.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (r() - 0.5) * 1.6); top.computeVertexNormals(); o(top, M.grau, [0, 5.6, 0]);
        for (let i = 0; i < 2; i++) o(new THREE.CylinderGeometry(0.12, 0.12, 9, 8), M.metall, [1.7 * (i ? 1 : -1) * 0.7, 0, 1.2], null);
    } else if (type === 'sat') {
        o(new RoundedBoxGeometry(3, 3.6, 3, 2, 0.15), M.folie);
        [-1, 1].forEach(s => { o(new THREE.CylinderGeometry(0.08, 0.08, 2, 8), M.metall, [s * 2.4, 0, 0], [0, 0, Math.PI / 2]); const w = new THREE.BoxGeometry(7, 0.08, 2.4); o(w, M.solar, [s * 6.8, 0, 0], [0.3 * s, 0, 0]); });
        o(new THREE.SphereGeometry(1.6, 24, 8, 0, Math.PI * 2, 0, 0.9), M.weiss, [0, 2.6, 0.5], [-0.5, 0, 0]); o(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), M.metall, [0, 2.4, 0.4]);
    } else if (type === 'funksat') {
        // Riesiger Funksatellit (GEO-Friedhof): jedes Kind der Gruppe ist ein Stück, das die Harpune einzeln abreißt; der Kern kommt zuletzt
        const teil = (name, kern) => { const s = new THREE.Group(); s.userData.name = name; if (kern) s.userData.kern = true; g.add(s); return s; };
        const ot = (s, geo, m, p, rot) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (rot) x.rotation.set(...rot); x.castShadow = x.receiveShadow = true; s.add(x); return x; };
        const schuessel = (s, r, p) => { const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector2(Math.max(0.02, r * t), 0.32 * r * t * t); }); const d = ot(s, new THREE.LatheGeometry(pts, 36), M.weissD, p, [-Math.PI / 2, 0, 0]);
            ot(s, new THREE.TorusGeometry(r, 0.05, 6, 36), M.grau, [p[0], p[1], p[2] + 0.32 * r]); for (let k = 0; k < 3; k++) { const w = k * Math.PI * 2 / 3, a = new THREE.Vector3(p[0] + Math.cos(w) * r * 0.9, p[1] + Math.sin(w) * r * 0.9, p[2] + 0.3 * r), f = new THREE.Vector3(p[0], p[1], p[2] + r * 0.95);
                ot(s, new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(f), 6), M.metall, [(a.x + f.x) / 2, (a.y + f.y) / 2, (a.z + f.z) / 2]).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), f.clone().sub(a).normalize()); }
            ot(s, new THREE.CylinderGeometry(0.12, 0.18, 0.35, 12), M.dunkel, [p[0], p[1], p[2] + r * 0.95], [Math.PI / 2, 0, 0]); return d; };
        const kern = teil('Satellitenkern', true);
        ot(kern, new RoundedBoxGeometry(3, 3.4, 3, 2, 0.12), M.folie); ot(kern, new THREE.BoxGeometry(3.1, 0.2, 3.1), M.weiss, [0, 1.8, 0]); ot(kern, new THREE.BoxGeometry(3.1, 0.2, 3.1), M.weiss, [0, -1.8, 0]);
        ot(kern, new THREE.LatheGeometry([new THREE.Vector2(0.3, 0), new THREE.Vector2(0.45, -0.5), new THREE.Vector2(0.8, -1.3)], 24), M.dunkel, [0, -1.9, 0]);
        for (const [x, z] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) ot(kern, new THREE.CylinderGeometry(0.08, 0.14, 0.3, 8), M.metall, [x, -2.05, z]);
        for (const s of [-1, 1]) ot(kern, new THREE.CylinderGeometry(0.14, 0.14, 1.2, 10), M.metall, [s * 2.1, 0, 0], [0, 0, Math.PI / 2]);
        [-1, 1].forEach((s, k) => { const st = teil('Parabolantenne'); ot(st, new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), M.metall, [s * 1.1, 0.9, 1.9], [Math.PI / 2, 0, 0]); schuessel(st, 1.7 - k * 0.25, [s * 1.1, 0.9 - k * 0.2, 2.5]); });
        [-1, 1].forEach(s => [0, 1].forEach(k => { const st = teil('Solarpaneel'), x = s * (4.25 + k * 3.35);
            ot(st, new THREE.BoxGeometry(3.2, 0.07, 1.9), M.solar, [x, 0, 0], [0.25 * s, 0, 0]); ot(st, new THREE.BoxGeometry(3.25, 0.1, 0.08), M.metall, [x, 0, 0.98]); ot(st, new THREE.BoxGeometry(3.25, 0.1, 0.08), M.metall, [x, 0, -0.98]);
            ot(st, new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), M.metall, [x, 0, 0], [0, 0, Math.PI / 2]); }));
        const turm = teil('Antennenturm'); ot(turm, new THREE.CylinderGeometry(0.28, 0.35, 1.6, 12), M.weiss, [0, 2.7, 0]); schuessel(turm, 0.6, [0, 3.4, 0.2]);
        for (let k = 0; k < 3; k++) ot(turm, new THREE.ConeGeometry(0.16, 0.5, 4, 1, true), M.grau, [Math.cos(k * 2.1) * 0.45, 2.3, Math.sin(k * 2.1) * 0.45], [Math.PI, 0, 0]);
        const rad = teil('Radiator'); ot(rad, new THREE.BoxGeometry(2.8, 3, 0.1), M.metall, [0, 0, -1.62]); for (let k = -3; k <= 3; k++) ot(rad, new THREE.BoxGeometry(0.06, 2.9, 0.5), M.grau, [k * 0.38, 0, -1.9]);
        g.userData.stuecke = [...g.children];
    } else if (type === 'brocken') {
        // Mondbrocken: unregelmäßiger Fels, darauf helle Gesteinsadern mit leuchtenden Helium-Kristallen – jede Ader ist ein Stück für den Bohrer, der Kern zuletzt
        const teil = (name, kern) => { const s = new THREE.Group(); s.userData.name = name; if (kern) s.userData.kern = true; g.add(s); return s; };
        const fels = (rad, det, zack) => { const geo = new THREE.SphereGeometry(rad, 12 * (det + 1), 8 * (det + 1)), p = geo.attributes.position, v = new THREE.Vector3(), a = r() * 9, b = r() * 9;
            for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(), f = 1 + zack * (Math.sin(n.x * 3.1 + a) * Math.sin(n.y * 2.7 + b) * 0.6 + Math.sin(n.z * 5.3 + a * b) * 0.25 + (r() - 0.5) * 0.12); v.copy(n).multiplyScalar(rad * f); p.setXYZ(i, v.x, v.y, v.z); }
            geo.computeVertexNormals(); return geo; };
        const kern = teil('Brockenkern', true), km = new THREE.Mesh(fels(3, 4, 0.28), M.fels); km.scale.set(1.15, 0.85, 1); km.castShadow = km.receiveShadow = true; kern.add(km);
        for (let k = 0; k < 6; k++) { const ad = teil('Gesteinsader'), u = r() * 2 - 1, w = r() * Math.PI * 2, n = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(w), u * 0.8, Math.sqrt(1 - u * u) * Math.sin(w)).normalize(), basis = n.clone().multiplyScalar(2.75).multiply(new THREE.Vector3(1.15, 0.85, 1));
            ad.userData.ort = { p: [n.x * 3.25, n.y * 2.45, n.z * 2.9], n: n.toArray(), s: 0.85 + (w % 1) * 0.35, d: w * 3 };
            for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(fels(0.4 + r() * 0.35, 1, 0.35), M.ader); m.position.copy(basis).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.1)); m.castShadow = m.receiveShadow = true; ad.add(m); }
            for (let j = 0; j < 5; j++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 + r() * 0.12), M.kristall); c.position.copy(basis).addScaledVector(n, 0.35).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)); c.rotation.set(r() * 3, r() * 3, r() * 3); c.scale.y = 1.8; ad.add(c); } }
        g.userData.stuecke = [...g.children];
    } else if (type === 'lander') {
        // Abgestürzter Lander: achteckige Abstiegsstufe in Goldfolie, eingedrückte Kabine, drei Beine (eins abgeknickt), Triebwerksglocke
        o(new THREE.CylinderGeometry(1.7, 1.7, 1.3, 8), M.folie); o(new THREE.CylinderGeometry(1.72, 1.72, 0.1, 8), M.dunkel, [0, 0.68, 0]);
        o(new THREE.LatheGeometry([new THREE.Vector2(0.35, 0), new THREE.Vector2(0.5, -0.4), new THREE.Vector2(0.85, -1.1)], 24), M.dunkel, [0, -0.65, 0]);
        const kab = o(new RoundedBoxGeometry(2.2, 1.6, 1.9, 2, 0.15), M.weiss, [0.1, 1.5, 0], [0.08, 0.2, -0.12]); o(new THREE.BoxGeometry(0.7, 0.5, 0.05), M.dunkel, [0.3, 1.7, 0.97], [0.08, 0.2, -0.12]);
        o(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 16), M.grau, [-0.9, 1.4, -0.4], [0, 0, 0.3]); o(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), M.metall, [0.6, 2.7, 0.2]);
        const sch = new THREE.LatheGeometry(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.max(0.02, 0.6 * i / 5), 0.18 * (i / 5) ** 2)), 20); o(sch, M.weissD, [0.6, 3.25, 0.2], [0.6, 0, 0.3]);
        [[0, 0.4], [2.1, 0], [4.2, 1.1]].forEach(([w, knick]) => { const x = Math.cos(w), z = Math.sin(w), fx = x * 2.9, fz = z * 2.9, fy = -1.6 + knick * 0.9;
            const a = new THREE.Vector3(x * 1.5, 0.3, z * 1.5), f = new THREE.Vector3(fx, fy, fz), l = a.distanceTo(f); o(new THREE.CylinderGeometry(0.07, 0.07, l, 8), M.metall, [(a.x + f.x) / 2, (a.y + f.y) / 2, (a.z + f.z) / 2]).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), f.clone().sub(a).normalize());
            o(new THREE.CylinderGeometry(0.4, 0.45, 0.1, 16), M.folie, [fx, fy - 0.05, fz], [knick * 0.6, 0, knick * 0.4]); });
    } else if (type === 'sonde') {
        // Alte Raumsonde: sechseckiger Bus in Goldfolie, große Antennenschüssel, drei Radioisotopen-Ausleger, langer Magnetometermast
        o(new THREE.CylinderGeometry(1.5, 1.5, 1.1, 6), M.folie); o(new THREE.CylinderGeometry(1.52, 1.52, 0.12, 6), M.grau, [0, 0.6, 0]); o(new THREE.CylinderGeometry(0.9, 1.2, 0.8, 12), M.dunkel, [0, -0.9, 0]);
        const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector2(Math.max(0.03, 2.4 * t), 0.5 * t * t); }); o(new THREE.LatheGeometry(pts, 40), M.weissD, [0, 0.7, 0]);
        o(new THREE.TorusGeometry(2.4, 0.05, 6, 40), M.grau, [0, 1.2, 0], [Math.PI / 2, 0, 0]); o(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), M.metall, [0, 1.6, 0]); o(new THREE.CylinderGeometry(0.16, 0.08, 0.3, 10), M.dunkel, [0, 2.5, 0]);
        for (let k = 0; k < 3; k++) { const w = k * Math.PI * 2 / 3 + 0.5, x = Math.cos(w), z = Math.sin(w);
            if (k < 2) { o(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), M.metall, [x * 2.6, -0.3, z * 2.6], [0, -w, Math.PI / 2]); const r = o(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12), M.verbrannt, [x * 3.9, -0.3, z * 3.9], [0, -w, Math.PI / 2]);
                for (let f = 0; f < 6; f++) o(new THREE.BoxGeometry(0.85, 0.02, 0.3), M.grau, [x * 3.9, -0.3, z * 3.9], [f * Math.PI / 6, -w, Math.PI / 2]); }
            else o(new THREE.CylinderGeometry(0.025, 0.025, 9, 5), M.metall, [x * 6, -0.2, z * 6], [0, -w, Math.PI / 2]); }
    } else if (type === 'kapsel') {
        o(new THREE.LatheGeometry([new THREE.Vector2(0.01, 2.2), new THREE.Vector2(0.7, 2.1), new THREE.Vector2(1.9, 0), new THREE.Vector2(2.1, -0.3)], 40), M.weiss);
        o(new THREE.SphereGeometry(2.15, 40, 8, 0, Math.PI * 2, Math.PI * 0.75, Math.PI * 0.25), M.verbrannt, [0, 0.2, 0]);
        o(new RoundedBoxGeometry(0.9, 0.9, 0.2, 2, 0.08), M.grau, [0, 1, 1.45], [-0.6, 0, 0]);
    } else if (type === 'tank') {
        o(new THREE.SphereGeometry(2.6, 40, 24), M.orange); o(new THREE.TorusGeometry(2.62, 0.18, 8, 48), M.metall, [0, 0, 0], [Math.PI / 2, 0, 0]);
        o(new THREE.CylinderGeometry(0.25, 0.25, 2, 12), M.metall, [0, 3, 0]); o(new THREE.TorusGeometry(0.8, 0.12, 8, 24, Math.PI), M.metall, [1.4, 2.2, 0]);
    } else {
        o(new THREE.CylinderGeometry(2.2, 2.2, 8, 40, 1, true), M.haut); const inn = o(new THREE.CylinderGeometry(2.1, 2.1, 8, 40, 1, true), M.dunkel); inn.material = M.dunkel; inn.scale.x = -1;
        for (let k = 0; k < 4; k++) o(new THREE.TorusGeometry(2.22, 0.1, 8, 40), M.metall, [0, -3.5 + k * 2.3, 0], [Math.PI / 2, 0, 0]);
        o(new THREE.SphereGeometry(2.2, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.grau, [0, 4, 0], null).scale.y = 0.4;
        o(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -4, 1), new THREE.Vector3(0.5, -5.5, 1.4), new THREE.Vector3(-0.3, -7, 0.6)]), 20, 0.08, 6), M.dunkel);
    }
    g.traverse(x => { if (x.isMesh && x.material.side !== undefined && (type === 'stufe' || type === 'modul')) x.material.side = THREE.DoubleSide; });
    return g;
}

// Maße des Code-Modells in seinen eigenen Achsen (daran richten sich die Panzerplatten aus)
function codeKasten(m) { const b = new THREE.Box3(); m.children.forEach(c => { if (!c.geometry) return; c.geometry.computeBoundingBox(); b.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrix)); }); return b; }

export class Wrecks {
    constructor(G) {
        this.G = G; this.list = []; this.made = new Set(); this.fx = []; this.dot = dotTexture(0.3);
        // Funken (Punkte) und Laserstrahl
        const N = 240; this.sparks = { p: new Float32Array(N * 3), v: new Float32Array(N * 3), life: new Float32Array(N), n: N, i: 0 };
        const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(this.sparks.p, 3)); sg.setAttribute('life', new THREE.BufferAttribute(this.sparks.life, 1));
        this.sparkPts = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: this.dot } },
            vertexShader: 'attribute float life; varying float vL; void main(){ vL = life; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = life > 0. ? (6. + life*14.) * (8. / -mv.z) : 0.; gl_Position = projectionMatrix*mv; }',
            fragmentShader: 'uniform sampler2D map; varying float vL; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1., .55 + vL*.4, .2 + vL*.5) * 3. * t.a, t.a * min(vL*2., 1.)); }' }));
        this.sparkPts.frustumCulled = false; G.scene.add(this.sparkPts);
        this.beam_ = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); this.beam_.visible = false; G.scene.add(this.beam_);
        this.beamGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3a00, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); this.beamGlow.visible = false; G.scene.add(this.beamGlow);
        this.hitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.hitGlow.scale.set(2.2, 2.2, 1); this.hitGlow.visible = false; G.scene.add(this.hitGlow);
        this.charges = []; this.ray = new THREE.Ray(); this.tmp = new THREE.Vector3(); this.target = null;
    }
    // Wracks einer Zone anlegen (sobald sie gebaut ist); zerlegte fehlen, bis sie nachwachsen
    ensure() {
        const st = this.G.state;
        this.G.world.sectors.forEach((s, i) => { if (!s.built || this.made.has(i)) return; this.made.add(i);
            for (let j = 0; j < s.def.wracks.anzahl; j++) if (!(st.wrecks || []).includes(`${i}-${j}`)) this.anlegen(s, i, j); });
    }
    // Ein Wrack bauen: Platz, Art und Stufe hängen nur von Zone, Nummer und Generation ab (nach jedem Zerlegen kommt ein anderes)
    anlegen(s, i, j) {
        const st = this.G.state, id = `${i}-${j}`, d = s.def, Z = d.wracks, gen = ((st.wrackZeit || {})[id] || [0, 0])[1], r = rng(5000 + i * 3100 + j * 97 + gen * 7331), fest = (Z.fest || [])[j];
        const t = fest ? EXTRA_WRACKS[fest] : WRECK_TYPES[Math.floor(r() * WRECK_TYPES.length)], lv = Z.stufen[0] + Math.floor(r() * (Z.stufen[1] - Z.stufen[0] + 1)), platz = (j * 11) % Z.anzahl, a = platz * 2.39996 + r() * 0.35, b = (platz % 2 ? 0.35 : -0.35) + (r() - 0.5) * 0.3, rr = d.r * (0.25 + 0.8 * Math.sqrt((platz + 0.5) / Z.anzahl)) + (r() - 0.5) * 6;   // Plätze gleichmäßig verteilt, damit kein Wrack im anderen steckt
        // Mondbrocken wachsen nicht mit der Stufe, sonst kommt der Bohrer am Skorpion nicht mehr bis zum Kern
        const m = build(t.id, 900 + i * 50 + j), box0 = codeKasten(m), sc = t.size * (1 + (t.gestein ? 0 : lv) * 0.12); m.scale.setScalar(sc);
        const ort = (w, q) => s.punkt(Math.cos(w) * Math.cos(b) * q, Math.sin(b) * q * 0.6, Math.sin(w) * Math.cos(b) * q);
        m.position.copy(ort(a, rr)); m.rotation.set(r() * 6, r() * 6, r() * 6);
        const box = new THREE.Box3().setFromObject(m), sph = box.getBoundingSphere(new THREE.Sphere()), mitte = sph.center.clone().sub(m.position);
        // Steckt es in einem Nachbarn, rückt es abwechselnd links und rechts herum zur nächsten Lücke
        const luft = () => this.list.reduce((k, w) => w.dead ? k : Math.min(k, w.c.distanceTo(sph.center) - w.r - sph.radius * 0.85), 1e9);
        for (let k = 1; k <= 24 && luft() < 3; k++) { m.position.copy(ort(a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.12, rr)); sph.center.copy(m.position).add(mitte); }
        const rep = (st.wreckRep || []).includes(id), w = { id, sec: i, lv, type: t, mesh: m, kasten: box0, hp: wreckHp(lv, t), max: wreckHp(lv, t), reward: wreckReward(lv, t) * (rep ? 1.5 : 1), repariert: rep, repProz: rep ? 1 : 0, r: sph.radius * 0.85, c: sph.center.clone(), panzer: !!t.panzer && !(st.wreckOpen || []).includes(id), spin: new THREE.Vector3((r() - .5) * 0.06, (r() - .5) * 0.06, (r() - .5) * 0.06), flash: 0 };
        if (w.panzer) wennDa('wracks', () => { if (w.panzer && !w.dead) this.panzerung(w); });
        tauschen(m, t.id, sc);
        if (m.userData.stuecke) { w.stuecke = m.userData.stuecke; w.weg = new Set(((st.wreckStuecke || {})[id] || []).filter(k => k >= 0 && k < w.stuecke.length)); w.weg.forEach(k => m.remove(w.stuecke[k])); }
        m.userData.wreck = w; this.G.scene.add(m); this.list.push(w); return w;
    }
    // Zerlegt: merken, wann, damit es nachwächst
    merken(id) { const st = this.G.state, Z = st.wrackZeit || (st.wrackZeit = {}); (st.wrecks || (st.wrecks = [])).push(id); Z[id] = [Date.now(), (Z[id] || [0, 0])[1]]; }
    // Eine Stunde nach dem Zerlegen treibt an der Stelle ein neues Wrack, aber nie vor Astros Augen. Zählt auch, wenn das Spiel zu ist
    nachwachsen(jetzt = Date.now()) {
        const G = this.G, st = G.state, Z = st.wrackZeit || (st.wrackZeit = {}), wo = G.flying && G.flight.holder ? G.flight.holder.position : G.player.pos, neu = [];
        for (const id of (st.wrecks || []).slice()) {
            const [i, j] = id.split('-').map(Number), s = G.world.sectors[i]; if (!s || !(j < s.def.wracks.anzahl)) { st.wrecks = st.wrecks.filter(x => x !== id); continue; }
            const [seit, gen] = Z[id] || [0, 0]; if (!this.made.has(i) || (jetzt - seit) / 1000 < NACHSCHUB.wrack) continue;
            for (const k of ['wreckOpen', 'wreckRep']) st[k] = (st[k] || []).filter(x => x !== id); if (st.wreckStuecke) delete st.wreckStuecke[id];
            Z[id] = [0, gen + 1]; const w = this.anlegen(s, i, j);
            if (G.playing && !G.inside && w.c.distanceTo(wo) < NACHSCHUB.wrackRuhe) { Z[id] = [jetzt - (NACHSCHUB.wrack - 60) * 1000, gen]; G.scene.remove(w.mesh); w.dead = true; this.list.splice(this.list.indexOf(w), 1); continue; }   // Astro ist zu nah: in einer Minute noch einmal
            st.wrecks = st.wrecks.filter(x => x !== id); neu.push(w);
        }
        return neu;
    }
    // Panzerplatten mit Warnstreifen (fallen ab, wenn eine Ladung sie knackt)
    panzerung(w, b = w.kasten || codeKasten(w.mesh)) {
        const g = new THREE.Group(), M = mats(), W = wmats();
        const size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3()), R = Math.max(size.x, size.z) / 2 + 0.12, reihen = size.y > size.x * 1.5 ? [-0.22, 0.22] : [0];
        const breite = 2 * Math.PI * R / 6 * 0.78, hoehe = Math.min(size.y * 0.32, R * 1.2);
        reihen.forEach((ry, k) => { for (let i = 0; i < 6; i++) { const a = (i + k * 0.5) / 6 * Math.PI * 2, pl = new THREE.Group();
            const neu = truemmerTeil('panzerplatte'); if (neu) { neu.scale.set(breite, hoehe, 1); pl.add(neu); }
            else { const platte = new THREE.Mesh(new RoundedBoxGeometry(breite, hoehe, 0.22, 2, 0.06), M.dunkel); pl.add(platte);
            const band = new THREE.Mesh(new THREE.PlaneGeometry(breite * 0.9, hoehe * 0.14), W.streifen); band.position.set(0, hoehe * 0.38, 0.112); pl.add(band);
            for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), M.metall); n.rotation.x = Math.PI / 2; n.position.set(sx * breite * 0.4, sy * hoehe * 0.32, 0.12); pl.add(n); } }
            pl.position.set(mid.x + Math.cos(a) * R, mid.y + ry * size.y, mid.z + Math.sin(a) * R); pl.rotation.y = Math.PI / 2 - a; pl.traverse(o => { o.castShadow = o.receiveShadow = true; }); g.add(pl); } });
        w.mesh.add(g); w.platten = g;
    }
    knacken(w) {
        const G = this.G, st = G.state; if (!w.panzer) return; w.panzer = false; st.wreckOpen = st.wreckOpen || []; if (!st.wreckOpen.includes(w.id)) st.wreckOpen.push(w.id); st.stat.geknackt = (st.stat.geknackt || 0) + 1;
        if (w.platten) { w.mesh.remove(w.platten); w.platten = null; } G.ui.flash('Panzerung geknackt – jetzt mit dem Schneidlaser in Segmente zerlegen', true);
    }
    // nächstes Wrack (für den Zielmonitor im B1): { d, hp, max } oder null
    nearest(p, max = 400) { let best = null; for (const w of this.list) { if (w.hp <= 0) continue; const d = Math.max(0, w.c.distanceTo(p) - w.r); if (d < max && (!best || d < best.d)) best = { d, hp: w.hp, max: w.max }; } return best; }
    // Strahl trifft Wrack? → { w, t, point }
    pick(origin, dir, range) {
        let best = null; for (const w of this.list) { const oc = this.tmp.copy(w.c).sub(origin), t = oc.dot(dir); if (t < 0 || t > range + w.r) continue; const d2 = oc.lengthSq() - t * t; if (d2 > w.r * w.r) continue;
            const th = t - Math.sqrt(w.r * w.r - d2) * 0.7; if (th < range && (!best || th < best.t)) best = { w, t: Math.max(0.5, th), point: origin.clone().addScaledVector(dir, Math.max(0.5, th)) }; }
        return best;
    }
    damage(w, amount, viaCharge) {
        if (w.dead) return; if (w.type.riesig) amount *= RIESE_DAEMPFUNG; w.hp -= amount; w.flash = 1;
        if (w.hp <= 0) this.destroy(w, viaCharge);
    }
    destroy(w, viaCharge) {
        const G = this.G, st = G.state; w.dead = true; this.boom(w.c, w.r * 1.2, true);
        G.scene.remove(w.mesh); this.list.splice(this.list.indexOf(w), 1); this.charges = this.charges.filter(c => { if (c.w === w) { c.mesh.parent && c.mesh.parent.remove(c.mesh); return false; } return true; });
        if (!w.ereignis) this.merken(w.id); st.stat.wrecks = (st.stat.wrecks || 0) + 1; if (st.wreckStuecke) delete st.wreckStuecke[w.id]; if (viaCharge) st.stat.boomKill = (st.stat.boomKill || 0) + 1;
        if (viaCharge) { const v = Math.floor(w.reward * SPRENG_ANTEIL * UP.rec.vals[st.up.rec]); st.credits += v; st.stat.earned += v;
            G.ui.flash(`${w.type.name} zersprengt: + ${v.toLocaleString('de-DE')} ★ – mit dem Schneidlaser wäre mehr drin gewesen`, true); }
        else { const k = 4 + Math.min(3, Math.floor(w.lv / 2)) + (Math.random() < 0.5 ? 1 : 0), wert = w.reward * SEGMENT_BONUS / k, gr = Math.max(0.9, Math.min(3.2, w.r * 0.22));
            for (let j = 0; j < k; j++) { const d = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); G.funde.segment(w.c.clone().addScaledVector(d, w.r * 0.4), wert, w.type.id, gr, d.multiplyScalar(1.2 + Math.random())); }
            G.ui.flash(`${w.type.name} zerlegt: ${k} Segmente – mit Traktorstrahl oder Kescher bergen`, true); }
        G.radio('wreck', 0.7); G.save();
        if (this.target === w) this.target = null;
    }
    // Trudelnder Satellit (T2-9): fliegt in zeit Sekunden von start auf ziel zu; zerlegt bringt er die doppelte Prämie
    trudler(start, ziel, zeit, i, t) {
        const m = build(t.id, 4242 + i), sc = t.size * (1 + i * 0.12) * 1.3; m.scale.setScalar(sc); m.position.copy(start); m.rotation.set(1, 2, 0.5);
        const sph = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
        const w = { id: 'trudler', sec: 0, lv: i, type: { ...t, name: 'Trudelnder Satellit' }, mesh: m, kasten: codeKasten(m), hp: wreckHp(i, t), max: wreckHp(i, t), reward: wreckReward(i, t) * 2, repariert: false, repProz: 0, r: sph.radius * 0.85, c: sph.center.clone(), panzer: false,
            spin: new THREE.Vector3(0.35, 0.5, 0.25), flash: 0, ereignis: true, vel: ziel.clone().sub(sph.center).divideScalar(zeit) };
        m.userData.wreck = w; this.G.scene.add(m); this.list.push(w); return tauschen(m, t.id, sc), w;
    }
    einschlag(w) { w.dead = true; this.boom(w.c, w.r * 1.6, true); this.G.scene.remove(w.mesh); const k = this.list.indexOf(w); if (k >= 0) this.list.splice(k, 1); if (this.target === w) this.target = null; }
    // Harpune (T2-6): Stück am Funksatelliten, das dem Treffer am nächsten ist (der Kern zuletzt)
    naechstesStueck(w, p) {
        if (!w.stuecke) return null; const rest = w.stuecke.filter((s, k) => !w.weg.has(k)), wahl = rest.length > 1 ? rest.filter(s => !s.userData.kern) : rest, b = new THREE.Box3(), c = new THREE.Vector3(); let best = null, bd = Infinity;
        for (const s of wahl) { b.setFromObject(s).getCenter(c); const d = c.distanceTo(p); if (d < bd) { bd = d; best = s; } } return best;
    }
    // Stück abgerissen: fliegt als Fundstück zu Astro und wird dort bezahlt
    stueckAb(w, s, opt = {}) {
        const G = this.G, st = G.state, k = w.stuecke.indexOf(s); if (k < 0 || w.weg.has(k)) return; w.weg.add(k); st.wreckStuecke = st.wreckStuecke || {}; st.wreckStuecke[w.id] = [...w.weg];
        const box = new THREE.Box3().setFromObject(s), mitte = box.getCenter(new THREE.Vector3()), gr = box.getSize(new THREE.Vector3()).length() / 2;
        const huelle = new THREE.Group(); huelle.position.copy(mitte); G.scene.add(huelle); huelle.updateMatrixWorld(); huelle.attach(s);
        const wert = w.reward * SEGMENT_BONUS / w.stuecke.length;
        if (opt.drohne) { G.scene.remove(huelle); huelle.traverse(o => o.geometry && !o.geometry.userData.fest && o.geometry.dispose()); opt.drohne(wert, s.userData.name); }   // Schürfdrohne liefert selbst ab
        else { const f = G.funde.segment(mitte, wert, w.type.gestein ? 'gestein' : 'funksat', Math.max(1, gr * 0.5), null, huelle); G.funde.ziehen(f, 1.6); }
        st.stat.stuecke = (st.stat.stuecke || 0) + 1; if (!opt.drohne) { for (let j = 0; j < 24; j++) this.spark(mitte, 5); G.sound.boom && G.sound.boom(false); }
        const rest = w.stuecke.length - w.weg.size; if (!opt.still) G.ui.flash(rest ? `${s.userData.name || 'Stück'} ${w.type.gestein ? 'herausgebohrt' : 'abgerissen'} – noch ${rest} ${rest === 1 ? 'Stück' : 'Stücke'} am ${w.type.name}` : `${w.type.name} ganz geborgen`, true);
        if (!rest) this.geborgen(w); G.save();
    }
    geborgen(w) {
        const G = this.G, st = G.state; w.dead = true; G.scene.remove(w.mesh); this.list.splice(this.list.indexOf(w), 1);
        this.merken(w.id); st.stat.wrecks = (st.stat.wrecks || 0) + 1; st.stat.riesen = (st.stat.riesen || 0) + 1; if (st.wreckStuecke) delete st.wreckStuecke[w.id];
        G.radio('wreck', 1, w.type.gestein ? 'Kowalski hier: Der Brocken ist ausgeräumt. Mondgestein bringt richtig was.' : 'Kowalski hier: Ein ganzer Funksatellit, Stück für Stück. Respekt, Astro.'); if (this.target === w) this.target = null;
    }
    // Explosion: Blitz, Schockwelle, Trümmer
    boom(pos, size, big) {
        const G = this.G; G.sound.boom && G.sound.boom(big); const d = G.camera.position.distanceTo(pos); G.shake = Math.max(G.shake || 0, Math.max(0, 1 - d / (size * 12)) * (big ? 1 : 0.5));
        const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.copy(pos); G.scene.add(flash);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.copy(pos); ring.lookAt(G.camera.position); G.scene.add(ring);
        const n = big ? 70 : 24, form = vorlage(Math.random() < 0.5 ? 'blech_a' : 'schale'), geo = form ? form[1][0][0] : new THREE.TetrahedronGeometry(0.35, 0), mat = form ? truemmerMats().w_lack : pbr('wrack', { repeat: 1, color: 0xa3aab4 }), deb = new THREE.InstancedMesh(geo, mat, n); deb.frustumCulled = false; G.scene.add(deb);
        const parts = Array.from({ length: n }, () => ({ p: pos.clone(), v: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(size * (0.8 + Math.random() * 2.2)), s: 0.4 + Math.random() * size * 0.25, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: (Math.random() - .5) * 8 }));
        for (let k = 0; k < (big ? 120 : 40); k++) this.spark(pos, size * 1.5);
        this.fx.push({ t: 0, dur: big ? 2.4 : 1.2, flash, ring, deb, parts, size });
    }
    spark(p, speed = 6) { const S = this.sparks, i = S.i = (S.i + 1) % S.n; S.p.set([p.x, p.y, p.z], i * 3); const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(speed * (0.3 + Math.random())); S.v.set([v.x, v.y, v.z], i * 3); S.life[i] = 1; }
    // Sprengladung anbringen
    placeCharge() {
        const G = this.G, st = G.state; if ((st.charges || 0) <= 0) { G.ui.flash('Keine Sprengladungen mehr – gibt es bei Rumms'); G.sound.deny(); return; }
        const hit = this.pick(G.camera.position, G.player.dir, 14); if (!hit) { G.ui.flash('Kein Wrack in Reichweite (14 m)'); G.sound.deny(); return; }
        st.charges--; const m = bauWerkzeug('charge') || sprengladung(), lamp = m.userData.warnring || m.userData.anzeige, schirm = m.userData.warnring ? m.userData.anzeige : null;
        hit.w.mesh.worldToLocal(m.position.copy(hit.point)); m.scale.setScalar(2.4 / hit.w.mesh.scale.x); hit.w.mesh.add(m); m.lookAt(hit.w.mesh.localToWorld(new THREE.Vector3())); m.rotateX(-Math.PI / 2);
        this.charges.push({ w: hit.w, mesh: m, lamp, schirm, t: 3 }); G.sound.tone(660, 0.08, 'square', 0.08, 1, 0); G.ui.flash('Ladung angebracht – Abstand halten!');
    }
    // Strahl: von der Spitze aus sichtbar, Treffer entlang origin + dir
    beam(on, tip, origin, dir, range, dps, dt) {
        const G = this.G;
        if (on) {
            const hit = this.pick(origin, dir, range), end = hit ? hit.point : origin.clone().addScaledVector(dir, range);
            [this.beam_, this.beamGlow].forEach((b, k) => { b.visible = true; b.position.copy(tip).lerp(end, 0.5); b.scale.set(G.flying ? 3 : 1, tip.distanceTo(end), G.flying ? 3 : 1); b.lookAt(end); b.rotateX(Math.PI / 2); b.material.opacity = (k ? 0.3 : 0.85) + Math.sin(performance.now() / 30) * 0.1; });
            if (hit) { this.damage(hit.w, dps * dt * (hit.w.panzer ? PANZER_LASER : 1)); if (hit.w.type.riesig && G.tools) G.tools.hinweis('riese', hit.w.type.gestein ? `${hit.w.type.name}: zu hart für den Laser – mit dem Bohrer (Taste 9) die hellen Adern herausbohren` : `${hit.w.type.name}: viel zu groß für den Laser – mit der Harpune (Taste 8) Stück für Stück bergen`, 8000); if (hit.w.panzer && G.tools) G.tools.hinweis('panzer', 'Gepanzert – der Laser kommt kaum durch. Erst mit einer Sprengladung (Taste 6) aufknacken', 8000); this.hitGlow.visible = true; this.hitGlow.position.copy(end); this.hitGlow.scale.setScalar((G.flying ? 3 : 1.6) + Math.random() * 0.8); for (let k = 0; k < 3; k++) this.spark(end, 7); } else this.hitGlow.visible = false;
            G.sound.level(G.sound.laser || { g: { gain: { setTargetAtTime() {} } } }, hit ? 0.09 : 0.05, 0.05);
        } else { this.beam_.visible = this.beamGlow.visible = this.hitGlow.visible = false; if (G.sound.laser) G.sound.level(G.sound.laser, 0, 0.05); }
    }
    repStrahl(on, dt) {
        const G = this.G, st = G.state, cam = G.camera, dir = G.player.dir;
        if (!this.rep_) { this.rep_ = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); this.rep_.visible = false; G.scene.add(this.rep_); }
        if (!on) { this.rep_.visible = false; this.repZiel = null; return; }
        const tip = G.tools.tipWorld(new THREE.Vector3()), R = 14, rate = UP.rep.vals[st.up.rep] / 100, hit = this.pick(cam.position, dir, R);
        let end = null, ziel = null;
        if (hit) { const w = hit.w; end = hit.point; ziel = { art: 'wrack', w };
            if (!w.repariert) { w.repProz = Math.min(1, (w.repProz || 0) + rate * 5 * dt); if (w.repProz >= 1) { w.repariert = true; st.wreckRep = st.wreckRep || []; if (!st.wreckRep.includes(w.id)) st.wreckRep.push(w.id); G.ui.flash(`${w.type.name} repariert – zerlegt bringt es jetzt 50 % mehr`, true); G.sound.tone(990, 0.12, 'sine', 0.08, 1, 0.2); } } }
        else { const b = st.betrieb, o = cam.position;
            // Schaden im Strahl? (Teil 2, T2-5) – der Strahl muss nah an der Schadstelle vorbeigehen
            const sc = b && (b.schaeden || []).map(x => { const q = G.station.schadenPunkt(x).p, t = q.clone().sub(o).dot(dir); return { x, q, t, d: t > 0 && t < R + 2 ? o.clone().addScaledVector(dir, t).distanceTo(q) : 99 }; }).filter(q => q.d < 2.5).sort((a, c) => a.t - c.t)[0];
            if (sc) { end = sc.q; ziel = { art: 'schaden', sc: sc.x }; if (repariere(b, sc.x.id, rate * 4 * dt)) { G.ui.flash(`${SCHAEDEN[sc.x.teil].name} repariert`, true); G.sound.tone(990, 0.12, 'sine', 0.08, 1, 0.2); G.save(); } }
            else { const p = G.station.trifft(o, dir, R); if (p) { end = p; ziel = { art: 'station' }; if (b && b.z < 1) b.z = Math.min(1, b.z + rate * dt); } } }
        this.repZiel = ziel;
        if (!end) end = cam.position.clone().addScaledVector(dir, R);
        const B = this.rep_; B.visible = true; B.position.copy(tip).lerp(end, 0.5); B.scale.set(1, tip.distanceTo(end), 1); B.lookAt(end); B.rotateX(Math.PI / 2); B.material.opacity = 0.6 + Math.random() * 0.35;
        if (ziel && Math.random() < 0.7) { const S = this.sparks, i = S.i = (S.i + 1) % S.n; S.p.set([end.x, end.y, end.z], i * 3); const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(2 + Math.random() * 3); S.v.set([v.x, v.y, v.z], i * 3); S.life[i] = 1; }
    }
    update(dt, firing, tool) {
        const G = this.G, st = G.state, cam = G.camera, dir = G.player.dir;
        this.ensure(); if ((this.wachsT = (this.wachsT || 0) - dt) <= 0) { this.wachsT = 10; this.nachwachsen(); } notlicht(performance.now() / 1000);
        // Wracks trudeln, Treffer blitzen, Spieler wird weggeschoben
        for (const w of this.list) {
            w.mesh.rotation.x += w.spin.x * dt; w.mesh.rotation.y += w.spin.y * dt; w.mesh.rotation.z += w.spin.z * dt;
            if (w.vel) { w.c.addScaledVector(w.vel, dt); w.mesh.position.addScaledVector(w.vel, dt); }
            if (w.flash > 0) { w.flash = Math.max(0, w.flash - dt * 4); }
            const d = G.player.pos.distanceTo(w.c), R = w.r * 0.75 + 1 + (G.flying && G.flight ? G.flight.radius : 0); if (d < R && d > 1e-3) { const n = G.player.pos.clone().sub(w.c).multiplyScalar(1 / d); G.player.pos.addScaledVector(n, R - d); const vn = G.player.vel.dot(n); if (vn < 0) G.player.vel.addScaledVector(n, -vn * 1.2); }
        }
        // Ziel (für die Anzeige): Wrack in Blickrichtung bis 90 m
        const look = this.pick(cam.position, dir, 90); this.target = look ? look.w : null;
        // Schneidlaser (zu Fuß; im Schiff steuert der Flug den Strahl)
        const lv = st.up.laser;
        if (!G.flying) this.beam(firing && tool === 'laser' && lv > 0, G.tools.tipWorld(new THREE.Vector3()), cam.position, dir, UP.laser.range[lv], UP.laser.vals[lv], dt);
        // Reparaturgerät (Teil 2): Wrack vor dem Zerlegen reparieren oder die Station von außen
        this.repStrahl(!G.flying && G.tools.repariert && (st.up.rep | 0) > 0, dt);
        // Sprengladungen ticken
        for (let i = this.charges.length - 1; i >= 0; i--) { const c = this.charges[i]; c.t -= dt; c.lamp.material.emissiveIntensity = (c.t % 0.5) < 0.12 ? 8 : 0.5; if (c.schirm) c.schirm.zeigen('ZÜNDER', Math.max(0, c.t).toFixed(1).padStart(4, '0'), c.t / 3, '#ff6b5e'); if (c.t < 1 && Math.floor(c.t * 8) !== c.last) { c.last = Math.floor(c.t * 8); G.sound.tone(1200, 0.04, 'square', 0.05, 1, 0); }
            if (c.t <= 0) { const p = c.mesh.getWorldPosition(new THREE.Vector3()); c.mesh.parent && c.mesh.parent.remove(c.mesh); if (c.schirm) c.schirm.weg(); this.charges.splice(i, 1); this.boom(p, 3, false); this.knacken(c.w); this.damage(c.w, UP.boom.vals[st.up.boom], true); } }
        // Funken
        const S = this.sparks; for (let i = 0; i < S.n; i++) if (S.life[i] > 0) { S.life[i] = Math.max(0, S.life[i] - dt * 1.6); S.p[i * 3] += S.v[i * 3] * dt; S.p[i * 3 + 1] += S.v[i * 3 + 1] * dt; S.p[i * 3 + 2] += S.v[i * 3 + 2] * dt; }
        this.sparkPts.geometry.attributes.position.needsUpdate = true; this.sparkPts.geometry.attributes.life.needsUpdate = true;
        // Explosionen
        const tmpO = new THREE.Object3D();
        for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; const k = f.t / f.dur;
            f.flash.scale.setScalar(f.size * (1.2 + k * 3)); f.flash.material.opacity = Math.max(0, 1 - k * 5);
            f.ring.scale.setScalar(f.size * (0.6 + k * 5)); f.ring.material.opacity = Math.max(0, 0.22 - k * 0.6); f.ring.lookAt(cam.position);
            f.parts.forEach((p, j) => { p.p.addScaledVector(p.v, dt); p.r.x += p.w * dt; tmpO.position.copy(p.p); tmpO.rotation.copy(p.r); tmpO.scale.setScalar(p.s * Math.max(0, 1 - k)); tmpO.updateMatrix(); f.deb.setMatrixAt(j, tmpO.matrix); }); f.deb.instanceMatrix.needsUpdate = true;
            if (k >= 1) { [f.flash, f.ring, f.deb].forEach(o => G.scene.remove(o)); if (!f.deb.geometry.userData.fest) f.deb.geometry.dispose(); f.deb.dispose(); this.fx.splice(i, 1); } }
    }
}
