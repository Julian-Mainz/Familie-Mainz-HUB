// Astro räumt auf – Leben an den Landepads (Feinschliff T7-4): ein Lotse je Pad, der Schiffe einwinkt, Landefeuer am Padrand, Frachtdrohnen zwischen Dach und Pads
// und das Pendelschiff PS-1 „Möwe“, das ab und zu auf einem freien kleinen Pad landet. Dazu die Lüfter und das Radar auf dem Dach (dach.js).
// Alles hängt an der Außenhülle (Stationskoordinaten außen). Wenige Zeichenaufrufe: gleiche Teile als ein Körper je Art, Farben in den Eckfarben.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { LANDEPADS, SERVICE, SERVICEPLAETZE, DECK } from './daten/station.js';
import { raumBei } from './daten/raeume.js';
import { DachDreher, DROHNENPLATZ } from './dach.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), HALB = Math.PI / 2;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), gegen = (a, b, k) => a + (b - a) * Math.min(1, k), winkel = d => Math.atan2(Math.sin(d), Math.cos(d));
const GAST = { pads: ['A1', 'B2', 'D2'], erst: 40, pause: [70, 130], steht: [45, 75], anflug: 15, sinken: 6, abflug: 11, hoch: 26 };

// sammelt Körper mit Farbe in den Ecken: matt (beleuchtet) und licht (leuchtet, k = Stärke)
export class Farben {
    constructor() { this.matt = []; this.licht = []; }
    add(g, farbe, k = 0) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(farbe), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(k ? [c.r * k, c.g * k, c.b * k] : [c.r, c.g, c.b], i * 3); for (const q of Object.keys(g.attributes)) if (q !== 'position' && q !== 'normal') g.deleteAttribute(q); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (k ? this.licht : this.matt).push(g); return this; }
    box(w, h, d, x, y, z, farbe, k = 0) { return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), farbe, k); }
    geo(art) { return mergeGeometries(this[art], false); }
}
const WEISS = 0xc9ced4, GRAU = 0x7b858f, DUNKEL = 0x272d34, ORANGE = 0xd9691e, GELB = 0xe3a21a, TUERKIS = 0x2ee6c5;

// Lotse: gebaut wie die anderen Roboter der Station (Schwebesockel, Bildschirmgesicht), orange Weste mit Leuchtstreifen
function lotse() {
    const F = new Farben(); F.add(new THREE.CylinderGeometry(0.3, 0.38, 0.14, 20).translate(0, 0.14, 0), DUNKEL).add(new THREE.TorusGeometry(0.33, 0.028, 6, 24).rotateX(HALB).translate(0, 0.07, 0), TUERKIS, 2.4);
    F.add(new THREE.LatheGeometry([[0.2, 0], [0.24, 0.1], [0.2, 0.5], [0.26, 0.72], [0.18, 0.78]].map(p => new THREE.Vector2(...p)), 20).translate(0, 0.19, 0), GRAU);
    F.add(new RoundedBoxGeometry(0.74, 0.62, 0.46, 3, 0.1).translate(0, 1.27, 0), ORANGE); F.box(0.755, 0.05, 0.475, 0, 1.12, 0, 0xf2f6d8, 0.4); for (const x of [-0.22, 0.22]) F.box(0.05, 0.6, 0.475, x, 1.28, 0, 0xf2f6d8, 0.4);
    F.add(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 12).translate(0, 1.63, 0), DUNKEL).add(new RoundedBoxGeometry(0.5, 0.36, 0.38, 3, 0.08).translate(0, 1.87, 0), WEISS).box(0.42, 0.26, 0.02, 0, 1.87, 0.19, 0x0b1216); for (const x of [-0.09, 0.09]) F.box(0.06, 0.11, 0.012, x, 1.88, 0.205, 0xffe08a, 2.6);
    F.add(new THREE.SphereGeometry(0.27, 18, 8, 0, Math.PI * 2, 0, HALB).scale(1, 0.75, 0.9).translate(0, 2.03, 0), GELB).add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10).translate(0, 2.26, 0), ORANGE, 3);
    const A = new Farben(); A.add(new THREE.SphereGeometry(0.11, 14, 10), DUNKEL).add(new THREE.CylinderGeometry(0.06, 0.055, 0.38, 12).translate(0, -0.21, 0), GRAU).add(new RoundedBoxGeometry(0.13, 0.36, 0.13, 2, 0.04).translate(0, -0.58, 0), ORANGE).box(0.12, 0.1, 0.12, 0, -0.8, 0, DUNKEL);
    A.add(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8).translate(0, -0.9, 0), DUNKEL).add(new THREE.CylinderGeometry(0.045, 0.04, 0.55, 10).translate(0, -1.23, 0), 0xff7a1e, 3.4); return [F, A];
}
// Frachtdrohne FD-4: flacher Rumpf, vier Ringdüsen, Greifer darunter
export function drohne() {
    const F = new Farben(); F.add(new RoundedBoxGeometry(1.15, 0.36, 1.5, 3, 0.14), WEISS).box(0.5, 0.12, 1.56, 0, 0.14, 0, ORANGE).add(new RoundedBoxGeometry(0.8, 0.24, 0.9, 2, 0.08).translate(0, -0.24, 0), DUNKEL).box(0.44, 0.09, 0.03, 0, 0.02, 0.755, 0x9ff5e6, 2.6).box(0.3, 0.07, 0.03, 0, 0.02, -0.755, 0xff3b30, 2.4);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = [x * 1.0, 0.02, z * 0.78]; F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8).rotateZ(HALB).translate(x * 0.62, 0.02, z * 0.62), DUNKEL).add(new THREE.CylinderGeometry(0.38, 0.33, 0.24, 20, 1, true).translate(...m), GRAU).add(new THREE.TorusGeometry(0.38, 0.045, 6, 20).rotateX(HALB).translate(m[0], 0.14, m[2]), ORANGE).add(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 18).translate(m[0], 0, m[2]), 0x7fd8ff, 1.7); }
    for (const s of [-1, 1]) F.box(0.08, 0.5, 0.12, s * 0.6, -0.42, 0, GELB).box(0.16, 0.06, 0.4, s * 0.55, -0.66, 0, GELB); return F;
}
export function kiste() { const F = new Farben(); F.add(new RoundedBoxGeometry(1.08, 0.95, 1.08, 2, 0.06), 0xffffff); for (const s of [-1, 1]) F.box(0.09, 0.98, 1.11, s * 0.3, 0, 0, 0x444b53).box(1.11, 0.1, 1.11, 0, s * 0.43, 0, 0x555d66); F.box(0.34, 0.2, 1.12, 0, 0.02, 0, 0x9ff5e6, 1.2); return F; }
// Pendelschiff PS-1 „Möwe“, eigener Entwurf: kurzer, hoher Rumpf mit abgeflachten Kanten, Glasbug, zwei Triebwerksgondeln an Stummelflügeln. Bug = +z, Unterkante der Beine y = 0
function pendler() {
    const F = new Farben(), glas = [], prisma = (pts, z0, z1, f = 0.18) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * f, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, z0 + f); };
    const spitz = (g, z0, z1, k, runter) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = Math.max(0, Math.min(1, (P.getZ(i) - z0) / (z1 - z0))), q = 1 - (1 - k) * t; P.setXYZ(i, P.getX(i) * q, 1.15 + (P.getY(i) - 1.15) * q - runter * t, P.getZ(i)); } const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
    const Q = [[-1.05, 0.95], [1.05, 0.95], [1.5, 1.5], [1.5, 2.6], [0.95, 3.25], [-0.95, 3.25], [-1.5, 2.6], [-1.5, 1.5]];
    F.add(prisma(Q, -3.6, 1.7), WEISS).add(spitz(prisma(Q, 1.62, 4.7, 0.12), 1.62, 4.7, 0.46, 0.1), WEISS).add(prisma([[-1.2, 0.75], [1.2, 0.75], [1.35, 1.05], [-1.35, 1.05]], -3.3, 2.2, 0.08), DUNKEL).add(prisma([[-1.1, 1.3], [1.1, 1.3], [1.2, 2.9], [-1.2, 2.9]], -4.1, -3.4, 0.12), DUNKEL);
    for (const s of [-1, 1]) { F.box(0.05, 0.22, 4.9, s * 1.5, 2.28, -0.95, ORANGE).box(0.05, 0.08, 4.6, s * 1.505, 2.05, -0.95, DUNKEL); for (let i = 0; i < 4; i++) F.box(0.04, 0.42, 0.62, s * 1.505, 1.72, 0.6 - i * 0.95, 0xffd9a0, 1.5); F.box(0.05, 1.25, 1.0, s * 1.49, 1.75, -3.0 + 0.1, GRAU).box(0.06, 0.05, 1.0, s * 1.51, 2.42, -2.9, TUERKIS, 2);
        F.add(prisma([[0, -0.12], [1.5, -0.08], [1.5, 0.1], [0, 0.2]], -2.4, 0.2, 0.05).applyMatrix4(new THREE.Matrix4().makeRotationY(s < 0 ? Math.PI : 0)).translate(s * 1.4, 2.2, s < 0 ? -2.2 : 0), GRAU);
        F.add(new THREE.CylinderGeometry(0.62, 0.5, 2.9, 20).rotateX(HALB).translate(s * 3.1, 2.25, -1.1), WEISS).add(new THREE.TorusGeometry(0.62, 0.09, 8, 24).translate(s * 3.1, 2.25, 0.36), ORANGE).add(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 18).rotateX(HALB).translate(s * 3.1, 2.25, 0.36), DUNKEL).add(new THREE.CylinderGeometry(0.42, 0.56, 0.5, 18, 1, true).rotateX(HALB).translate(s * 3.1, 2.25, -2.75), DUNKEL).add(new THREE.CircleGeometry(0.42, 20).rotateY(Math.PI).translate(s * 3.1, 2.25, -2.62), 0x8fd0ff, 3).box(0.1, 0.1, 0.1, s * 3.75, 2.25, -0.4, s > 0 ? 0x2bff6a : 0xff3226, 4);
        for (const z of [-2.6, 1.6]) { F.add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 10).rotateZ(s * 0.25).translate(s * 1.2, 0.5, z), GRAU).add(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 14).translate(s * 1.32, 0.05, z), DUNKEL); } }
    F.box(1.4, 0.1, 2.2, 0, 3.27, -1.2, GRAU).box(0.9, 0.06, 0.06, 0, 1.0, 4.6, 0xfff2d6, 3.5).add(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 6).translate(0.5, 3.7, -2.6), DUNKEL).box(0.12, 0.12, 0.12, 0.5, 4.15, -2.6, 0xff3226, 4); for (const s of [-1, 1]) F.box(0.7, 0.75, 0.08, s * 0.55, 2.1, -4.12, 0x8fd0ff, 1.6);
    glas.push(spitz(prisma([[-0.98, 2.15], [0.98, 2.15], [1.28, 2.3], [1.2, 2.72], [0.88, 3.1], [-0.88, 3.1], [-1.2, 2.72], [-1.28, 2.3]], 1.9, 4.45, 0.06).translate(0, 0.17, 0.12), 1.62, 4.7, 0.46, 0.1)); return [F, mergeGeometries(glas, false)];
}

// Pendelschiff als eigene Gruppe (Fähre zur Nordstern-Werft, js/werft.js)
export function pendelschiff(G) {
    const [F, glas] = pendler(), W = new THREE.Group(), P = G.padleben.gastM; W.name = 'faehre'; for (const k of ['matt', 'licht']) W.add(new THREE.Mesh(F.geo(k), P.children[k === 'matt' ? 0 : 1].material)); W.add(new THREE.Mesh(glas, P.children[2].material)); W.children[0].castShadow = W.children[0].receiveShadow = true; return W;
}

export class PadLeben {
    constructor(G) {
        this.G = G; const S = this.station = G.station, g = this.group = new THREE.Group(); g.name = 'padleben'; S.group.add(g); this.t = 0; this.m = new THREE.Matrix4(); this.b = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.eins = V(1, 1, 1);
        const matt = this.matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.25, envMapIntensity: 0.9 }); matt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.17, .15, .12);'); };   // Flutlicht der Pads: auch im Schatten des Turms noch zu erkennen
        const licht = this.licht = new THREE.MeshBasicMaterial({ vertexColors: true });
        const viele = (F, n) => ['matt', 'licht'].filter(k => F[k].length).map(k => { const o = new THREE.InstancedMesh(F.geo(k), k === 'matt' ? matt : licht, n); o.frustumCulled = false; o.castShadow = k === 'matt'; o.receiveShadow = k === 'matt'; g.add(o); return o; });
        const [L, A] = lotse(); this.koerper = viele(L, SERVICEPLAETZE.length); this.arme = viele(A, SERVICEPLAETZE.length * 2);
        this.lotsen = SERVICEPLAETZE.map((q, i) => { const P = LANDEPADS.find(p => p.id === q.id), [x, z] = q.platz(...SERVICE.lotse), yaw = Math.atan2(P.mitte[0] - x, P.mitte[1] - z); return { id: q.id, x, z, yaw, grund: yaw, winkt: 0, i }; });
        this.feuer = this.feuerBauen(); g.add(this.feuer); this.dreher = new DachDreher(g, S.M);
        // Drohnen: fünf Stück, jede mit eigenem Stellplatz auf dem Dach
        const N = DROHNENPLATZ.plaetze.length; this.drohnenM = viele(drohne(), N); this.kistenM = viele(kiste(), N + SERVICEPLAETZE.length); const FARBEN = [0x3f78a8, 0xd0692f, 0x9aa3ab, 0xd8b03a, 0x4f8f6a].map(c => new THREE.Color(c)); for (let i = 0; i < N + SERVICEPLAETZE.length; i++) this.kistenM.forEach((o, k) => o.setColorAt(i, k ? new THREE.Color(1, 1, 1) : FARBEN[i % 5]));
        this.palette = SERVICEPLAETZE.map((q, i) => i % 2 === 0); this.drohnen = DROHNENPLATZ.plaetze.map(([x, z], i) => ({ i, heim: V(x, DROHNENPLATZ.y + 0.85, z), p: V(x, DROHNENPLATZ.y + 0.85, z), yaw: i, neig: 0, phase: 'laden', t: 4 + i * 5, ziel: null, kiste: true }));
        // Pendelschiff
        const [F, glas] = pendler(), W = this.gastM = new THREE.Group(); W.name = 'pendelschiff'; for (const k of ['matt', 'licht']) { const o = new THREE.Mesh(F.geo(k), k === 'matt' ? matt : licht); o.castShadow = o.receiveShadow = k === 'matt'; W.add(o); } const o = new THREE.Mesh(glas, S.M.glas); o.castShadow = true; W.add(o); W.visible = false; W.position.set(0, 200, 900); g.add(W);
        this.gast = { phase: 'weg', t: GAST.erst, pad: null, p: V(), yaw: 0 }; this.matrizen(); }
    // Landefeuer: kurze Lichtleisten rund um jedes Pad; ruhig türkis, bei Anflug oder Lift laufen helle Lichter im Kreis
    feuerBauen() {
        const L = []; LANDEPADS.forEach((P, k) => { const [cx, cz] = P.mitte, r = P.s - 1.5, n = Math.round(2 * r / 2.2), alle = 4 * n; for (let i = 0; i < alle; i++) { const s = Math.floor(i / n), t = -r + (i % n + 0.5) * 2 * r / n, [x, z] = [[t, -r], [r, t], [-t, r], [-r, -t]][s], b = new THREE.BoxGeometry(s % 2 ? 0.14 : 1.1, 0.05, s % 2 ? 1.1 : 0.14).translate(cx + x, 0.045, cz + z).toNonIndexed(), c = b.attributes.position.count; b.deleteAttribute('uv'); b.deleteAttribute('normal'); b.setAttribute('lauf', new THREE.BufferAttribute(new Float32Array(c * 2).map((_, j) => j % 2 ? k : i / alle), 2)); L.push(b); } });
        const m = new THREE.Mesh(mergeGeometries(L, false), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, an: { value: new Array(LANDEPADS.length).fill(0) } },
            vertexShader: `attribute vec2 lauf; uniform float t; uniform float an[${LANDEPADS.length}]; varying vec3 f; void main(){ float a = an[int(lauf.y + .5)], w = fract(lauf.x * 4. - t * .55), p = pow(w, 7.); f = mix(vec3(.05,.42,.36) * (.75 + .25 * sin(t * 1.4 + lauf.x * 12.56)), vec3(.25,.12,.02) + vec3(3.4,2.3,1.1) * p, a); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
            fragmentShader: 'varying vec3 f; void main(){ gl_FragColor = vec4(f, 1.); }' })); m.name = 'landefeuer'; m.frustumCulled = false; return m; }
    // Stationskoordinaten außen der Kamera, des Astronauten zu Fuß (null, wenn er nicht draußen steht) und des eigenen Schiffs im Flug
    orte() { const G = this.G, I = G.interior, inn = G.inside, [mx, mz] = DECK.mitte; const fuss = inn && I.draussen ? V(I.pos.x - mx, I.pos.y, I.pos.z - mz) : null, frei = !inn && G.playing ? this.station.group.worldToLocal(G.player.pos.clone()) : null; return { fuss, frei }; }
    // Von hier zu sehen? In Räumen ohne Fenster nach draußen und im Atrium (nur Glasdach) wird nichts gezeichnet
    sichtbar() { const G = this.G, I = G.interior; if (!G.inside || I.draussen || (I.aufzug && I.aufzug.aussicht)) return true; const r = raumBei(I.pos.x, I.pos.z, I.pos.y) || ''; if (this.raum !== r) { this.raum = r; this.raumSicht = r !== 'atrium' && (/^(gang|pad)/.test(r) || !!this.station.fensterMesh[r]); } return this.raumSicht; }
    padNr(id) { return LANDEPADS.findIndex(p => p.id === id); }
    // Braucht das Pad gerade Platz für Astros Schiff? Dann hebt das Pendelschiff sofort ab. Rückgabe: Sekunden, die der Lift wartet
    raeumen(pad) { const g = this.gast; if (g.pad !== pad || g.phase === 'weg') return 0; if (g.phase === 'abflug') return Math.max(0, 3 - (GAST.abflug - g.t)); this.starten(); return 3; }
    starten() { const g = this.gast; g.phase = 'abflug'; g.t = GAST.abflug; g.von = g.p.clone(); g.yaw0 = g.yaw; }
    // Steht das Pendelschiff im Weg? (Innenkoordinaten, für das Laufen auf den Pads)
    imWeg(x, z) { const g = this.gast; if (g.phase === 'weg' || g.p.y > 2.6) return false; const dx = x - DECK.mitte[0] - g.p.x, dz = z - DECK.mitte[1] - g.p.z, c = Math.cos(g.yaw), s = Math.sin(g.yaw), u = dx * c - dz * s, w = dx * s + dz * c; return (Math.abs(u) < 1.95 && w > -4.6 && w < 5.1); }
    update(dt) {
        const G = this.G; this.t += dt; const { fuss, frei } = this.orte(), st = G.state; this.gastUpdate(dt, fuss, frei); this.drohnenUpdate(dt);
        const caps = this.station.gastCaps; caps.length = 0; const k = this.station.kabine.kapsel(); if (k) caps.push(k); const g = this.gast; if (g.phase !== 'weg') { const v = V(Math.sin(g.yaw), 0, Math.cos(g.yaw)); caps.push([g.p.clone().addScaledVector(v, -2.4).setY(g.p.y + 2), g.p.clone().addScaledVector(v, 3.2).setY(g.p.y + 1.9), 1.9]); }
        const an = this.group.visible = this.sichtbar(); if (!an) { this.station.kabine.group.visible = false; return; }
        this.feuer.material.uniforms.t.value = this.t; this.dreher.update(dt);
        // Lotsen: winken, wenn auf ihrem Pad etwas ankommt oder losfliegt, sonst schauen sie Astro an oder aufs Pad
        const F = st.betrieb && st.betrieb.flug, lift = G.interior.lift, feuer = this.feuer.material.uniforms.an.value;
        for (const L of this.lotsen) { const P = LANDEPADS[this.padNr(L.id)]; let ziel = null, wink = false; if (lift && lift.pad === L.id) { wink = true; ziel = P.mitte; } if (g.phase !== 'weg' && g.phase !== 'steht' && g.pad === L.id && g.p.y < 90) { wink = true; ziel = [g.p.x, g.p.z]; }
            if (L.id === 'B1' && F && (F.phase === 'abflug' || (F.phase === 'anflug' && F.t < 22))) wink = true; if (frei && G.flying && Math.hypot(frei.x - P.mitte[0], frei.z - P.mitte[1]) < 85 && frei.y > -6 && frei.y < 90 && this.naechstes(frei) === L.id) { wink = true; ziel = [frei.x, frei.z]; }
            if (!ziel && fuss && Math.hypot(fuss.x - L.x, fuss.z - L.z) < 9) ziel = [fuss.x, fuss.z]; const w = ziel ? Math.atan2(ziel[0] - L.x, ziel[1] - L.z) : L.grund + 0.5 * Math.sin(this.t * 0.23 + L.i * 2.1); L.yaw += winkel(w - L.yaw) * Math.min(1, dt * 2.5); L.winkt = gegen(L.winkt, wink ? 1 : 0, dt * 3); const n = this.padNr(L.id); feuer[n] = gegen(feuer[n], wink ? 1 : 0, dt * 2.5); }
        this.matrizen();
    }
    naechstes(p) { let b = null, d = 1e9; for (const P of LANDEPADS) { const q = Math.hypot(p.x - P.mitte[0], p.z - P.mitte[1]); if (q < d) { d = q; b = P.id; } } return b; }
    matrizen() {
        const { m, b, q, e, eins } = this, setze = (M, i) => M.forEach(o => o.setMatrixAt(i, m)), p = V();
        this.lotsen.forEach((L, i) => { const wipp = 0.05 + 0.03 * Math.sin(this.t * 1.7 + i); b.makeRotationY(L.yaw).setPosition(L.x, wipp, L.z); m.copy(b); setze(this.koerper, i);
            [-1, 1].forEach((s, k) => { const hoch = L.winkt * (2.25 + 0.55 * Math.sin(this.t * 4.6)), ruhe = 0.12 + 0.03 * Math.sin(this.t * 1.1 + i); q.setFromEuler(e.set(-0.18 * (1 - L.winkt), 0, s * (ruhe * (1 - L.winkt) + hoch))); m.compose(p.set(s * 0.45, 1.45, 0), q, eins).premultiply(b); setze(this.arme, i * 2 + k); }); });
        const N = this.drohnen.length; this.drohnen.forEach((D, i) => { const w = D.phase === 'laden' ? 0 : 0.06 * Math.sin(this.t * 2.3 + i * 2); m.compose(p.copy(D.p).setY(D.p.y + w), q.setFromEuler(e.set(D.neig, D.yaw, 0)), eins); setze(this.drohnenM, i);
            if (D.kiste) m.multiply(b.makeTranslation(0, -0.95, 0)); else m.makeScale(0, 0, 0); if (D.kiste && D.phase === 'laden') m.multiply(b.makeTranslation(0, 0.18, 0)); setze(this.kistenM, i); });
        SERVICEPLAETZE.forEach((S, i) => { if (this.palette[i]) { const [x, z] = S.platz(...SERVICE.palette); m.makeRotationY(i * 0.3 - 0.8).setPosition(x, 0.62, z); } else m.makeScale(0, 0, 0); setze(this.kistenM, N + i); });
        for (const o of [...this.koerper, ...this.arme, ...this.drohnenM, ...this.kistenM]) o.instanceMatrix.needsUpdate = true;
        const g = this.gast; this.gastM.visible = g.phase !== 'weg'; if (g.phase !== 'weg') { this.gastM.position.copy(g.p); this.gastM.rotation.set(g.neig || 0, g.yaw, g.roll || 0, 'YXZ'); }
    }
    // ---- Frachtdrohnen: laden → Flug zum Pad → Kiste absetzen oder abholen → zurück aufs Dach ----
    drohnenUpdate(dt) {
        for (const D of this.drohnen) { D.t -= dt;
            if (D.phase === 'laden' || D.phase === 'absetzen') { if (D.phase === 'laden') { D.p.copy(D.heim); D.neig = 0; if (D.neu && D.t < 4) { D.neu = false; const voll = this.palette.filter(v => v).length + this.drohnen.filter(o => o !== D && o.kiste).length; D.kiste = voll < 5 + Math.random() * 3; } }   // oben umladen: Kiste mitnehmen, wenn unten Platz ist, sonst leer hinunter zum Abholen
                if (D.t > 0) { if (D.phase === 'absetzen' && !D.fertig && D.t < 1.8) { D.fertig = true; this.palette[D.ziel] = D.kiste; D.kiste = !D.kiste; } continue; }
                const hin = D.phase === 'laden'; if (hin) { const frei = SERVICEPLAETZE.map((_, i) => i).filter(i => this.drohnen.every(o => o.ziel !== i) && this.palette[i] !== D.kiste); if (!frei.length) { D.t = 6; D.neu = true; continue; } D.ziel = frei[Math.floor(Math.random() * frei.length)]; }
                const S = SERVICEPLAETZE[D.ziel], [x, z] = S.platz(...SERVICE.palette), am = V(x, 1.57, z), aussen = am.clone().add(V(S.o[0] * 16, 26, S.o[1] * 16)), auf = D.heim.clone().add(V(0, 44, 0));
                D.bahn = new THREE.CubicBezierCurve3(...(hin ? [D.heim.clone(), auf, aussen, am] : [am, aussen, auf, D.heim.clone()])); D.lang = D.bahn.getLength(); D.dauer = D.t = D.lang / 9 + 4; D.phase = hin ? 'hin' : 'rueck'; continue; }
            const k = ease(1 - D.t / D.dauer), alt = D.p.clone(); D.bahn.getPointAt(Math.min(1, k), D.p); const dx = D.p.x - alt.x, dz = D.p.z - alt.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (v > 0.8) D.yaw += winkel(Math.atan2(dx, dz) - D.yaw) * Math.min(1, dt * 3); D.neig = gegen(D.neig, Math.min(0.32, v * 0.03), dt * 3);
            if (D.t <= 0) { if (D.phase === 'hin') { D.phase = 'absetzen'; D.t = 3.6; D.fertig = false; } else { D.phase = 'laden'; D.ziel = null; D.t = 7 + Math.random() * 14; D.yaw = winkel(D.yaw); D.neu = true; } } }
    }
    // ---- Pendelschiff: Anflug aus der Ferne, senkrecht landen, stehen, senkrecht starten und wegfliegen ----
    padFrei(id, fuss, frei) { const G = this.G, st = G.state, I = G.interior, P = LANDEPADS[this.padNr(id)], nah = (p, r) => p && Math.hypot(p.x - P.mitte[0], p.z - P.mitte[1]) < r && Math.abs(p.y) < r; return !(st.shipAt === 'hangar' && st.shipPad === id) && !(I.lift && I.lift.pad === id) && !nah(fuss, P.s + 1) && !nah(frei, G.flying ? 110 : P.s + 14); }
    gastUpdate(dt, fuss, frei) {
        const g = this.gast; g.t -= dt; if (g.phase === 'weg') { if (g.t > 0) return; const w = GAST.pads.filter(id => id !== g.letztes && this.padFrei(id, fuss, frei)); if (!w.length || (this.G.state.betrieb && this.G.state.betrieb.reise)) { g.t = 12; return; }
            g.pad = g.letztes = w[Math.floor(Math.random() * w.length)]; const P = LANDEPADS[this.padNr(g.pad)], S = SERVICEPLAETZE[this.padNr(g.pad)], o = V(P.mitte[0], 0, P.mitte[1]).normalize(); g.mitte = V(P.mitte[0], 0.02, P.mitte[1]); g.raus = o; g.gier = Math.atan2(-S.o[0], -S.o[1]) + HALB;   // steht längs zur Kante mit dem Serviceplatz
            g.fern = g.mitte.clone().addScaledVector(o, 620).add(V(-o.z * 160, 150, o.x * 160)); g.oben = g.mitte.clone().setY(GAST.hoch); g.bahn = new THREE.QuadraticBezierCurve3(g.fern, g.mitte.clone().addScaledVector(o, 170).setY(48), g.oben); g.phase = 'anflug'; g.t = GAST.anflug; g.p.copy(g.fern); g.yaw = Math.atan2(-o.x, -o.z); g.neig = g.roll = 0; }
        const frei0 = this.padFrei(g.pad, fuss, frei);
        if (g.phase === 'anflug') { const u = 1 - Math.max(0, g.t) / GAST.anflug, k = 1 - (1 - u) ** 2.2, alt = g.p.clone(); g.bahn.getPoint(k, g.p); const r = g.p.clone().sub(alt); if (u < 0.75 && r.lengthSq() > 1e-6) g.yaw += winkel(Math.atan2(r.x, r.z) - g.yaw) * Math.min(1, dt * 4); else g.yaw += winkel(g.gier - g.yaw) * Math.min(1, dt * 1.3); g.neig = gegen(g.neig, u > 0.45 && u < 0.92 ? -0.13 : 0, dt * 2);
            if (g.t <= 0) { if (frei0) { g.phase = 'landen'; g.t = GAST.sinken; } else if (g.t < -14) this.starten(); else { g.p.copy(g.oben); g.p.y += 0.25 * Math.sin(this.t * 1.4); } } }
        else if (g.phase === 'landen') { if (!frei0 && g.p.y > 5) { this.starten(); return; } g.neig = gegen(g.neig, 0, dt * 3); g.yaw += winkel(g.gier - g.yaw) * Math.min(1, dt * 2); g.p.lerpVectors(g.oben, g.mitte, ease(1 - Math.max(0, g.t) / GAST.sinken)); if (g.t <= 0) { g.p.copy(g.mitte); g.yaw = g.gier; g.neig = 0; g.phase = 'steht'; g.t = GAST.steht[0] + Math.random() * (GAST.steht[1] - GAST.steht[0]); } }
        else if (g.phase === 'steht') { const schiffKommt = frei && this.G.flying && !frei0; if (schiffKommt || (g.t <= 0 && !(fuss && fuss.distanceTo(g.p) < 9))) this.starten(); }
        else if (g.phase === 'abflug') { const s = GAST.abflug - Math.max(0, g.t), auf = Math.min(s, 4), weg = Math.max(0, s - 2.6); g.p.copy(g.von); g.p.y += 1.35 * auf * auf + 10.8 * Math.max(0, s - 4) * 0.8; g.p.addScaledVector(g.raus, 4.6 * weg * weg); g.yaw += winkel(Math.atan2(g.raus.x, g.raus.z) - g.yaw) * Math.min(1, dt * (s > 1.2 ? 1.6 : 0)); g.neig = gegen(g.neig, weg > 0 ? 0.1 : 0, dt * 2); if (g.t <= 0) { g.phase = 'weg'; g.pad = null; g.t = GAST.pause[0] + Math.random() * (GAST.pause[1] - GAST.pause[0]); } }
    }
}
