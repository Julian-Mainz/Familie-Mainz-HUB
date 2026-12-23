// Astro räumt auf – die neun Werkzeuge aus der Modell-Werkstatt (Teil 10, Astro/werkstatt/werkzeuge.py → modelle/werkzeuge.glb)
// und die Handschuhe (Astro/werkstatt/hand.py → modelle/hand.glb).
// Solange die Dateien laden (oder wenn sie fehlen), stehen die Code-Modelle aus werkzeug-modelle.js da.
// Namen in der Datei: „<id>“ = fester Körper, „<id>__<teil>“ = bewegliches oder leuchtendes Teil mit eigenem Drehpunkt.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { glattLack } from './ships.js';
import { pbr, KLARLACK } from './gfx.js';
import { FARBE, FONT } from './tafeln.js';

export const TUERKIS = 0x2ee6c5, HEISS = 0xff7a1a, ROT = 0xff3b30;
const leucht = (c, i) => new THREE.MeshStandardMaterial({ color: 0x030506, emissive: c, emissiveIntensity: i, roughness: 0.4 });
const fest = (color, roughness, metalness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...o });

// feine Körnung für Gummi und Stoff (einmal gezeichnet): Höhenbild → Normalen
function koernung(n, hoehe, staerke) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), b = x.createImageData(n, n), h = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = hoehe(i, j, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const H = (a, d) => h[((d + n) % n) * n + (a + n) % n], dx = (H(i - 1, j) - H(i + 1, j)) * staerke, dy = (H(i, j - 1) - H(i, j + 1)) * staerke, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
        b.data[k] = (dx / l * 0.5 + 0.5) * 255; b.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; b.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; b.data[k + 3] = 255; }
    x.putImageData(b, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

let M = null;
function materialien() {
    if (M) return M;
    const gewebe = koernung(128, (i, j) => { const a = Math.sin(i / 128 * Math.PI * 32), b = Math.sin(j / 128 * Math.PI * 32); return (Math.floor(i / 8) + Math.floor(j / 8)) % 2 ? Math.abs(a) : Math.abs(b); }, 0.32);
    const noppen = koernung(128, (i, j) => { const u = (i % 16) / 8 - 1, v = ((j + (Math.floor(i / 16) % 2) * 8) % 16) / 8 - 1; return Math.max(0, 1 - u * u - v * v); }, 1.6);
    const mal = (t, r) => { const k = t.clone(); k.repeat.set(r, r); k.needsUpdate = true; return k; };
    M = { ...Object.fromEntries(['haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal'].map(n => [n, glattLack(n, { innen: true, mass: 0.1 })])),
        metall_blank: fest(0xb9c0c7, 0.28, 0.95, { envMapIntensity: 1.2 }), kupfer: fest(0xc77a3e, 0.32, 0.95, { envMapIntensity: 1.2 }), schrott: fest(0x8b8f94, 0.5, 0.7),
        gummi: fest(0x15181b, 0.85, 0.05, { normalMap: mal(noppen, 1.5), envMapIntensity: 0.5 }), warn: Object.assign(pbr('warn', { repeat: 1, env: 0.8 }), { vertexColors: true }),
        stoff: fest(0x2b3238, 0.88, 0.02, { normalMap: mal(gewebe, 2), envMapIntensity: 0.6 }), stoff_hell: fest(0xaeb4b8, 0.9, 0.0, { normalMap: mal(gewebe, 2), envMapIntensity: 0.6 }),
        leucht_tuerkis: leucht(TUERKIS, 2.2), leucht_kern: leucht(0x67e8f9, 2.2), leucht_bernstein: leucht(0xffb21c, 2.4), leucht_rot: leucht(ROT, 2.4),
        glas_tank: new (KLARLACK.an ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: 0x9fd8d8, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2.4 }) };
    M.haut_hell.envMapIntensity = 1.05;
    return M;
}
const LEUCHTTEIL = /^(led|lampe\d|leds\d|duese|spule\d|kern|hitze|plasma|linse|ring)$/;     // ihre Leuchtstärke ändert das Spiel, deshalb eigenes Material je Teil

let VORLAGE = null, HAND = null, LADEN = null;
export const werkzeugeDa = () => !!VORLAGE;
export function ladeWerkzeuge() {
    return LADEN || (LADEN = Promise.all([ladeModell('werkzeuge'), ladeModell('hand')]).then(([w, h]) => { VORLAGE = w; HAND = h; return !!w; }));
}
function kopie(quelle, eigen) {
    const o = quelle.clone(true), m = materialien();
    o.traverse(c => { if (!c.isMesh) return; const n = c.material.name; let neu = m[n]; if (!neu) { if (n !== 'schirm') console.warn('Werkzeug: Material fehlt', n); neu = m.haut_mittel; }
        c.material = eigen && n.startsWith('leucht') ? neu.clone() : neu; if (n === 'glas_tank') c.renderOrder = 2; });
    return o;
}
const leuchtNetz = o => { let r = null; o.traverse(c => { if (c.isMesh && c.material.emissive && c.material.emissive.getHex() && !r) r = c; }); return r; };

// Bildschirm am Werkzeug: Name, große Zahl, Balken. Eine Leinwand je Werkzeug, neu gezeichnet nur bei Änderung
export class Anzeige {
    constructor(w = 256, h = 160) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.t.flipY = false;
        this.mat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: this.t, emissiveIntensity: 1.15, roughness: 0.25 }); this.alt = ''; this.zeigen('', '', 0); }
    weg() { this.t.dispose(); this.mat.dispose(); }
    zeigen(titel, wert, anteil, farbe = FARBE.tuerkis) {
        const s = [titel, wert, Math.round(anteil * 40), farbe].join('|'); if (s === this.alt) return; this.alt = s;
        const x = this.c.getContext('2d'), w = this.c.width, h = this.c.height; x.fillStyle = FARBE.grund; x.fillRect(0, 0, w, h); x.fillStyle = farbe; x.fillRect(0, 0, w, 6);
        x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = FARBE.matt; x.font = FONT(600, 27); x.fillText(titel, 14, 32); x.fillStyle = farbe; x.font = FONT(700, 72); x.fillText(wert, 12, 88, w - 24);
        for (let i = 0; i < 12; i++) { x.fillStyle = i < Math.round(anteil * 12) ? farbe : FARBE.feld2; x.fillRect(14 + i * 19.2, 132, 15, 16); }
        this.t.needsUpdate = true;
    }
}

// Energienetz im Fangring: gewölbter Beutel mit Sechseck-Maschen
let NETZ = null;
export function netzMaterial() {
    return NETZ || (NETZ = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uStark: { value: 1 }, uFarbe: { value: new THREE.Color(TUERKIS) } },
        vertexShader: 'varying vec2 vU; varying float vR; void main(){ vU = position.xy; vR = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float uT, uStark; uniform vec3 uFarbe; varying vec2 vU; varying float vR;
float waben(vec2 p){ const vec2 s = vec2(1., 1.7320508); vec4 h = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5; vec4 q = vec4(p - h.xy * s, p - (h.zw + .5) * s); vec2 a = abs(dot(q.xy, q.xy) < dot(q.zw, q.zw) ? q.xy : q.zw); return max(dot(a, s * .5), a.x); }
void main(){ float d = .5 - waben(vU * 24.), b = fwidth(d); float faden = 1. - smoothstep(.02, .02 + max(b * 1.4, .035), d); float welle = .55 + .45 * sin(vR * 16. + uT * 5.);
 float a = faden * (.42 + .5 * welle) + .07 + .22 * smoothstep(.8, 1., vR); gl_FragColor = vec4(uFarbe * a * uStark * 1.25, 1.); }` }));
}
function beutel(R) {                                                          // Achteck mit Rand am Ring, Tiefe nach +z (zum Spieler)
    const N = 8, L = 14, pos = [], uv = [], idx = [], tief = R * 0.62;
    for (let l = 0; l <= L; l++) for (let i = 0; i < N * 4; i++) { const a = i / (N * 4) * Math.PI * 2, r = l / L, ab = ((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8, eck = Math.cos(Math.PI / 8) / Math.cos(ab); const k = R * r * (1 + (eck * 1.03 - 1) * r);
        pos.push(Math.cos(a) * k, Math.sin(a) * k, tief * (1 - r * r)); uv.push(r, i / 32); }
    for (let l = 0; l < L; l++) for (let i = 0; i < N * 4; i++) { const j = (i + 1) % (N * 4), a = l * 32 + i, b = l * 32 + j; idx.push(a, a + 32, b, b, a + 32, b + 32); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Mündung (dahin fliegen die Teile) in Metern
const SPITZE = { net: [0, 0.25, -1.5], vac: [0, 0, -0.84], beam: [0, 0, -0.7], nade: [0, 0, 0], laser: [0, 0, -0.98], charge: [0, 0, 0], rep: [0, 0, -0.6], harp: [0, 0.044, -0.82], bohr: [0, 0, -0.93] };

// Ein Werkzeug aus der Datei bauen; null, solange sie nicht geladen ist
export function bauWerkzeug(id) {
    if (!VORLAGE) return null; const koerper = VORLAGE.getObjectByName(id); if (!koerper) return null;
    const g = new THREE.Group(), T = {}, u = g.userData; u.glb = true; u.id = id; u.teile = T; g.add(kopie(koerper));
    for (const o of VORLAGE.children) { if (!o.name.startsWith(id + '__')) continue; const n = o.name.slice(id.length + 2), k = kopie(o, LEUCHTTEIL.test(n)); T[n] = k; if (n !== 'zange') g.add(k); }
    if (T.schirm) { u.anzeige = new Anzeige(); T.schirm.traverse(c => { if (c.isMesh) c.material = u.anzeige.mat; }); }
    const L = n => leuchtNetz(T[n]);
    if (T.led) u.led = L('led');
    if (id === 'net') { const n = new THREE.Mesh(beutel(0.212), netzMaterial()); n.position.y = 0.257; n.renderOrder = 3; T.kopf.add(n); T.kopf.rotation.x = -0.62; u.kopf = T.kopf; u.netz = n; }
    if (id === 'vac') { u.duese = [L('duese')]; u.lampen = [L('lampe0'), L('lampe1')]; }
    if (id === 'beam') { u.spulen = [0, 1, 2].map(i => L('spule' + i)); u.kern = L('kern'); u.zangen = [0, 1, 2].map(i => { const a = new THREE.Group(), z = i ? T.zange.clone() : T.zange; a.rotation.z = i * Math.PI * 2 / 3; a.add(z); g.add(a); return z; }); }
    if (id === 'nade') u.ring = L('ring');
    if (id === 'laser') { u.plasma = L('plasma'); u.linse = L('linse'); u.hitze = L('hitze'); }
    if (id === 'rep') u.linse = L('linse');
    if (id === 'charge') { u.leds = [1, 2, 3].map(i => L('leds' + i)); u.warnring = L('leds0'); }
    if (id === 'harp') u.speer = T.speer;
    if (id === 'bohr') u.kopf = T.kopf;
    u.tip = new THREE.Vector3(...SPITZE[id]);
    return g;
}
// der Speer allein (fliegt durch die Welt); Spitze nach −z, Ende im Ursprung
export function bauSpeer() {
    const o = VORLAGE && VORLAGE.getObjectByName('harp__speer'); if (!o) return null; const g = new THREE.Group(), k = kopie(o); k.position.set(0, 0, 0.04); g.add(k); return g;
}
// Hände: haltung = 'abzug' (Zeigefinger am Abzug), 'faust' (Griff umfassen), 'kapsel' (dicker Zylinder). p = Mitte der Faust, daumen = Richtung der Daumenseite
// (entlang des Griffs), hinten = Richtung zum Handgelenk, ellbogen = Punkt, auf den der Unterarm zeigt, auge = dorthin dreht sich die Armschiene. Die linke Hand ist die gespiegelte rechte.
export function bauHand(haltung, links, p, daumen, hinten, ellbogen, auge = [-0.3, 1, 0.5]) {
    const h = HAND && HAND.getObjectByName('hand_' + haltung), a = HAND && HAND.getObjectByName('hand_arm'); if (!h || !a) return null;
    const g = new THREE.Group(), arm = kopie(a), y = new THREE.Vector3(...daumen).normalize(), z = new THREE.Vector3(...hinten); z.addScaledVector(y, -z.dot(y)).normalize();
    g.name = 'hand'; g.add(kopie(h), arm); g.position.set(...p); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); if (links) g.scale.x = -1; g.updateMatrix();
    const um = g.matrix.clone().invert(), zu = new THREE.Vector3(...ellbogen).applyMatrix4(um).sub(arm.position).normalize(), oben = new THREE.Vector3(...auge).applyMatrix4(um).sub(arm.position).normalize().addScaledVector(new THREE.Vector3(0, 1, 0).transformDirection(um), 0.6);
    const x = oben.cross(zu).normalize(); arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, zu.clone().cross(x), zu)); if (links) arm.scale.x = -1;          // links zurückgespiegelt, damit die Schrift lesbar bleibt
    return g;
}
// Wo die Hände greifen (Meter im Rahmen des Werkzeugs): [Haltung, links?, Mitte, Daumenseite, zum Handgelenk]
const AB = (y = 0, z = 0) => ['abzug', false, [0, y - 0.1, z], [0, 1, -0.16], [0, 0, 1]], VORN = (y, z) => ['faust', true, [0, y, z], [0, 1, -0.1], [-0.35, -0.1, 1]];
export const GRIFFE = {
    net: [AB()], vac: [AB(-0.055, 0.035), ['faust', true, [0, -0.18, -0.445], [0, 0, -1], [-1, -0.2, 0]]], beam: [AB(), VORN(-0.135, -0.205)], nade: [['kapsel', false, [0, 0, 0], [0, 1, 0], [0.15, 0, 1]]],
    laser: [AB(), VORN(-0.132, -0.295)], charge: [['faust', false, [0.01, 0.005, 0.178], [-1, 0, 0], [0, -0.25, 1]]], rep: [AB(0, 0.01)], harp: [AB(), VORN(-0.132, -0.255)], bohr: [AB(-0.01), ['faust', true, [-0.168, 0, -0.2], [1, 0, 0], [0, -0.45, 1]]] };
const ELLBOGEN = [[0.4, -0.62, 0.02], [-0.2, -0.66, -0.06]];                      // rechts, links, vor der Kamera
// lage = { s, p, r } aus tools.js: daraus folgt, wo die Ellbogen im Rahmen des Werkzeugs liegen
export function haende(g, id, lage) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...lage.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...lage.r)), new THREE.Vector3(1, 1, 1).multiplyScalar(lage.s)).invert();
    for (const [art, links, p, d, h] of GRIFFE[id] || []) { const hand = bauHand(art, links, p, d, h, new THREE.Vector3(...ELLBOGEN[links ? 1 : 0]).applyMatrix4(m).toArray(), new THREE.Vector3().applyMatrix4(m).toArray()); if (hand) g.add(hand); }
    return g;
}

// ---------- Leben im Werkzeug: jedes Bild. z = Zustand { dt, t, akku, saugt, strahlt, brennt, repariert, bohrt, spannung, rucksack, reichweite, fort, blink } ----------
const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100) + ' %';
export function beleben(g, z) {
    const u = g.userData, T = u.teile, id = u.id, knapp = z.akku < 0.2, dt = z.dt, gleiten = (k, ziel, tempo) => (u[k] = (u[k] ?? 0) + (ziel - (u[k] ?? 0)) * Math.min(1, dt * tempo));
    const zeig = (titel, wert, anteil, farbe) => knapp && id !== 'net' && id !== 'charge' ? u.anzeige.zeigen('AKKU', pct(z.akku), z.akku, FARBE.rot) : u.anzeige.zeigen(titel, wert, anteil, farbe);
    if (u.led) { u.led.material.emissive.setHex(knapp ? ROT : TUERKIS); u.led.material.emissiveIntensity = knapp ? (z.blink ? 5 : 0.2) : 2.2; }
    if (id === 'net') { NETZ.uniforms.uT.value = z.t; NETZ.uniforms.uStark.value = 1 + (1 - z.schwung) * 1.2; zeig('RUCKSACK', pct(z.rucksack), z.rucksack, z.rucksack >= 1 ? FARBE.orange : undefined); }
    if (id === 'vac') { const w = gleiten('w', z.saugt ? 1 : 0.03, 2.5); T.rotor.rotation.z -= dt * 34 * w; T.schrott.rotation.z += dt * 9 * w; u.duese[0].material.emissiveIntensity = 1.6 + w * (3 + Math.sin(z.t * 30)); u.lampen.forEach((l, i) => { l.material.emissiveIntensity = z.saugt ? ((z.t * 6 + i) % 1 < 0.5 ? 4.5 : 0.4) : 1.6; }); zeig('RUCKSACK', pct(z.rucksack), z.rucksack, z.rucksack >= 1 ? FARBE.orange : undefined); }
    if (id === 'beam') { const w = gleiten('w', z.strahlt ? 1 : 0, 7); u.zangen.forEach((k, i) => { k.rotation.x = -0.02 + w * (0.24 + Math.sin(z.t * 22 + i * 2) * 0.012); }); T.kernring.rotation.x += dt * (0.5 + w * 12); T.kernring.rotation.y += dt * (0.8 + w * 7);
        u.kern.material.emissiveIntensity = 1.8 + w * (2.6 + Math.sin(z.t * 40) * 0.8); T.kern.scale.setScalar(1 + w * (0.25 + Math.sin(z.t * 40) * 0.08) + Math.sin(z.t * 2) * 0.03); u.spulen.forEach((s, i) => { s.material.emissiveIntensity = 1.5 + w * (2.2 + Math.sin(z.t * 25 - i * 1.6) * 2); }); zeig('STRAHL', z.reichweite + ' m', z.strahlt ? 1 : 0.35, z.strahlt ? FARBE.orange : undefined); }
    if (id === 'nade') u.ring.material.emissiveIntensity = z.blink ? 3.4 : 1.5;
    if (id === 'laser') { const h = gleiten('hz', z.brennt ? 1 : 0, z.brennt ? 0.7 : 0.45); u.plasma.material.emissive.setHex(z.brennt ? 0xffa030 : TUERKIS); u.plasma.material.emissiveIntensity = z.brennt ? 6 + Math.sin(z.t * 60) * 2 : 1.6; T.plasma.scale.set(z.brennt ? 1.5 : 1, z.brennt ? 1.5 : 1, 1);
        u.linse.material.emissive.setHex(z.brennt ? 0xffa030 : TUERKIS); u.linse.material.emissiveIntensity = z.brennt ? 8 : 2; u.hitze.material.emissive.setHex(0x0c4a44).lerp(HITZE, Math.min(1, h * 1.6)); u.hitze.material.emissiveIntensity = 0.7 + h * 2.6; zeig('HITZE', pct(h), h, h > 0.45 ? FARBE.orange : undefined); }
    if (id === 'rep') { const w = gleiten('w', z.repariert ? 1 : 0, 8); T.spule.rotation.x -= dt * 7 * w; u.linse.material.emissiveIntensity = 1.6 + w * (5 + Math.random() * 3); zeig('SCHWEISSEN', z.repariert ? 'AN' : 'BEREIT', z.repariert ? 1 : 0.2, z.repariert ? FARBE.orange : undefined); }
    if (id === 'charge') { u.leds.forEach((l, i) => { l.material.emissiveIntensity = (z.t * 1.5 + i * 0.33) % 1 < 0.3 ? 4 : 0.6; }); u.warnring.material.emissiveIntensity = 1.4 + Math.sin(z.t * 3) * 0.6; u.anzeige.zeigen('ZÜNDER', '03.0', 1, FARBE.orange); }
    if (id === 'harp') { T.trommel.rotation.x += dt * z.seil; zeig(z.fest ? 'SPANNUNG' : 'HARPUNE', z.fest ? pct(z.spannung) : z.speer ? 'BEREIT' : 'LOS', z.fest ? z.spannung : z.speer ? 1 : 0, z.fest && z.spannung > 0.6 ? FARBE.orange : undefined); }
    if (id === 'bohr') zeig('BOHRUNG', z.fort > 0 ? pct(z.fort) : 'BEREIT', z.fort, z.bohrt ? FARBE.orange : undefined);
}
const HITZE = new THREE.Color(0xff5a14);
