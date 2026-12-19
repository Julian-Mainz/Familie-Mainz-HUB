// Astro räumt auf – „Wertstoffhof Orbit 1“, Teil 3 (T3-2): die neue Außenhülle.
// Stillstehendes Hauptdeck aus den Raumplänen (jeder Raum außen so groß wie innen, Fenster an denselben Stellen), darunter das Technikdeck,
// vorne die Wertstoff-Annahme mit den vier Abgabeports, hinten das offene Hangartor mit Kraftfeld, im Hof die Luftschleuse.
// Außen herum der Wohnring (Ø 340 m) mit Kabinen und Krankenstation; er dreht sich echt: eine Runde in 26 Sekunden.
// Eigene Koordinaten: +X zeigt zu den Sektoren (Sektor 1), Y nach oben, der Ring dreht sich um die X-Achse.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { prep } from './models.js';
import { STATION, DECK, RUMPF, HANGAR, innenNachAussen } from './daten/station.js';
import { RAEUME } from './daten/raeume.js';

const ANG = 0.35;
const ROLL = -0.35;                                                                           // T3-3: um die Ringachse gekippt, die Nordseite (Aussichtsdeck) neigt sich zur Erde
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ANG).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ROLL));     // lokal +X → Richtung Sektor 1
const L2W = v => v.clone().applyQuaternion(ROT);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const RG = STATION.ring, RX = RG.x, RY = RG.y, RR = RG.radius, RT = RG.rohr, RC = STATION.lagerring.radius, RCT = STATION.lagerring.rohr, LV = 3.4;   // LV: Abstand der Laufbahnen des Drehlagers
export const DREHUNG = Math.PI * 2 / RG.runde;                                                  // Winkelgeschwindigkeit des Rings (rad/s)
const AN = STATION.annahme, FX = AN[3], PZ = STATION.abgabeports, PY = STATION.portY;

// Hüllkästen der Räume (lokal): [x0, y0, z0, x1, y1, z1]; ein Hauch Versatz je Raum, damit sich gleich hohe Dächer nicht flimmernd überlagern
export const HUELLE = Object.entries(RAEUME).map(([id, r], i) => { const [a, b, c, d] = r.grundriss, p = innenNachAussen(a, 0, b), q = innenNachAussen(c, 0, d), w = DECK.wand + i * 0.012;
    return { id, r, box: [Math.min(p[0], q[0]) - w, -DECK.boden, Math.min(p[2], q[2]) - w, Math.max(p[0], q[0]) + w, r.hoehe + DECK.dach + i * 0.017, Math.max(p[2], q[2]) + w] }; });
const KASTEN = Object.fromEntries(HUELLE.map(h => [h.id, h.box]));
export const stationsPunkt = (x, y, z) => L2W(V3(x, y, z));
// Innenkoordinaten → Welt (für die gemeinsame Welt aus Innen- und Außenszene)
export const INNEN_MATRIX = new THREE.Matrix4().makeRotationFromQuaternion(ROT).multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(DECK.mitte[0], 0, DECK.mitte[1]));
export const innenPunkt = (x, y, z) => L2W(V3(...innenNachAussen(x, y, z)));
const SB = KASTEN.schleuse, AXM = (SB[0] + SB[3]) / 2, AZ = SB[5];                               // äußere Schleusentür: Südseite der Schleuse (zeigt in den Hof)
const HB = [HANGAR.aussen[0], -DECK.boden, HANGAR.aussen[1], HANGAR.aussen[2], HANGAR.dach[1], HANGAR.aussen[3]], HZM = (HB[2] + HB[5]) / 2;   // Hangar: offene Seite bei x = HB[0]
const KIEL = RUMPF.find(b => b.id === 'kiel'), KY = KIEL.y, KX = [Math.min(...KIEL.poly.map(p => p[0])), Math.max(...KIEL.poly.map(p => p[0]))];
export const PORTS = PZ.map(z => L2W(V3(FX + 3.2, PY, z)));                                     // Mündungen der Abgabeports
export const REC_POS = PORTS[1];                                                              // (für alte Aufrufe)
export const AIRLOCK = L2W(V3(AXM, 2, AZ + 3.1));                                               // vor der äußeren Schleusentür
export const AIRLOCK_AUS = L2W(V3(0, 0, 1));                                                    // Blickrichtung aus der Schleuse
export const SPAWN = L2W(V3(122, 12, -24));
export const GATE_POS = L2W(V3(34, 36, 34));
export const DOCK = L2W(V3(HB[0] - 2, 10, HZM));                                                // vor dem Hangartor (Drohnen, Schiffe)
export const DOCK_AUS = L2W(V3(-1, 0, 0));                                                      // aus dem Hangar hinaus
export const EINSCHLAG = L2W(V3(-30, 34, 30));                                                  // Ziel trudelnder Satelliten (über dem Hangardach)

function stencil(lines, w, h, color = '#1e293b', bg = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(([t, size, y]) => { x.font = `700 ${size}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; x.fillText(t, w / 2, h * y); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const glowDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(c); return t; }; })();
// Glas: dunkel getönt, unten warmes Licht aus dem Raum, oben Spiegelung
const glasTex = (() => { const t = {}; return (glut = false) => { if (t[glut]) return t[glut]; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    if (glut) { g.addColorStop(0, 'rgba(40,30,20,1)'); g.addColorStop(0.55, 'rgba(120,88,52,1)'); g.addColorStop(1, 'rgba(255,205,140,1)'); } else { g.addColorStop(0, '#3a4656'); g.addColorStop(0.35, '#121a24'); g.addColorStop(1, '#0b1118'); }
    x.fillStyle = g; x.fillRect(0, 0, 64, 128); if (!glut) { x.fillStyle = 'rgba(180,200,225,.18)'; x.beginPath(); x.moveTo(8, 0); x.lineTo(26, 0); x.lineTo(4, 128); x.lineTo(-14, 128); x.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return (t[glut] = tx); }; })();
function along(geo, a, b) { const d = b.clone().sub(a), l = d.length(); geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, l, 1))); return geo; }
function cyl(r, a, b, seg = 24, open = false) { return along(new THREE.CylinderGeometry(r, r, 1, seg, 1, open), a, b); }
function uvs(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
// Quader mit Texturgröße je Seite (t Meter je Kachel)
function kiste(w, h, d, t = 6) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / t, uv.getY(k) * dims[f][1] / t); } return g; }
const kastenGeo = (b, t) => kiste(b[3] - b[0], b[4] - b[1], b[5] - b[2], t).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
// fester Zufall je Name (gleiche Station bei jedem Start)
// Hüllblock: Vieleck (x/z) senkrecht ausgezogen von y0 bis y1, Kanten um „fase“ abgeschrägt; aus > 0 schiebt die Wand nach außen (Gurtbänder)
function rumpfGeo(poly, y0, y1, fase, aus = 0) { const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.05, y1 - y0 - 2 * fase), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelOffset: aus - fase, bevelSegments: 1, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y0 + fase, 0); return uvs(geo, 1 / 6, 1 / 6); }
// Viereck aus vier Ecken (für Laibungen und Blenden)
function viereck(a, b, c, d) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); return g; }
function zufall(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

export class Station {
    constructor(scene, quality) {
        this.scene = scene; const g = this.group = new THREE.Group(); g.quaternion.copy(ROT); scene.add(g);
        this.caps = []; this.kaesten = []; this.teile = []; this.huelle = HUELLE; this.rumpfPunkte = []; this.solarBasis = [];
        const teil = (art, id = art) => this.teile.push({ art, id });            // Bauteil-Liste (Prüfung gegen den Bauplan)
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('mli', { repeat: 1, ao: true, color: 0xe2e5e8, env: 0.7 }),
            lackG: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }), lackO: pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }), lackB: pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }), paneel: pbr('paneel', { repeat: 1, ao: true, color: 0xc9ccc6, env: 0.8 }), gitter: pbr('gitter', { repeat: 1, color: 0x7a8088, env: 0.7 }),
            glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x8fb0e0, emissiveIntensity: 0.5, envMapIntensity: 1.5 }),
            fenster: new THREE.MeshStandardMaterial({ color: 0x9fb4c8, map: glasTex(), metalness: 0.6, roughness: 0.08, emissive: 0xffffff, emissiveMap: glasTex(true), emissiveIntensity: 0.9, envMapIntensity: 0.9 }),
            innen: new THREE.MeshStandardMaterial({ color: 0x353b42, metalness: 0.4, roughness: 0.7 }),
            laibung: new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide }),
            fensterKlar: new THREE.MeshStandardMaterial({ color: 0x9fb6cc, metalness: 0.3, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.4 }),
            gruen: new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), weisslicht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 3 }),
            lager: new THREE.MeshStandardMaterial({ color: 0x02121a, emissive: 0x38bdf8, emissiveIntensity: 2.2 }), rot: new THREE.MeshStandardMaterial({ color: 0x1a0505, emissive: 0xef4444, emissiveIntensity: 2.5 }),
            schlund: new THREE.MeshStandardMaterial({ color: 0x050302, emissive: 0xff7a1a, emissiveIntensity: 0.08, roughness: 0.9 }),
        };
        M.rumpf = pbr('rumpf', { repeat: 1, ao: true, color: 0xd8dad3, env: 0.9 }); M.rumpfD = pbr('rumpf', { repeat: 1, ao: true, color: 0x8a9097, env: 0.9 });
        M.gelb = pbr('lack', { repeat: 2, ao: true, color: 0xeaa81b, env: 0.8 }); M.anthrazit = pbr('metall', { repeat: 2, color: 0x2b3036, env: 0.9 });
        M.cBlau = pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }); M.cOrange = pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }); M.cGrau = pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }); M.cWeiss = pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 });
        M.gruen.emissive.setHex(0x00ff66);
        // zwei Töpfe: das stille Deck und der drehende Ring
        const byMat = {}, byRing = {}; const put = (k, geo) => (byMat[k] = byMat[k] || []).push(prep(geo)), putR = (k, geo) => (byRing[k] = byRing[k] || []).push(prep(geo));
        const own = (geo, m, cast = true, parent = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
        const bx = (k, w, h, d, x, y, z, ry = 0, ziel = put) => { const geo = kiste(w, h, d, 4); if (ry) geo.rotateY(ry); geo.translate(x, y, z); ziel(k, geo); return geo; };
        const bb = (k, b, t = 6, ziel = put) => ziel(k, kastenGeo(b, t));
        const rod = (k, a, b, r = 0.3, seg = 8, ziel = put) => ziel(k, cyl(r, a, b, seg));
        // Gitterträger zwischen zwei Punkten (vier Holme, Querstreben, Diagonalen)
        const truss = (a, b, w = 2.4, k = 'anthrazit', r = 0.22, ziel = put) => {
            const d = b.clone().sub(a), L = d.length(), dir = d.clone().normalize(), up = Math.abs(dir.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(w / 2), s2 = new THREE.Vector3().crossVectors(dir, s1).normalize().multiplyScalar(w / 2);
            const C = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
            C.forEach(c => rod(k, a.clone().add(c), b.clone().add(c), r, 6, ziel));
            const n = Math.max(1, Math.round(L / (w * 1.4)));
            for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(dir, L * i / n); for (let j = 0; j < 4; j++) { rod(k, p.clone().add(C[j]), p.clone().add(C[(j + 1) % 4]), r * 0.7, 5, ziel); if (i < n) rod(k, p.clone().add(C[j]), p.clone().addScaledVector(dir, L / n).add(C[(j + 1) % 4]), r * 0.55, 5, ziel); } }
        };
        // Kantenprofile eines Kastens (oben umlaufend, senkrechte Ecken)
        const rahmen = (b, k = 'anthrazit', s = 0.55, unten = false) => { const [x0, y0, z0, x1, y1, z1] = b, h = s / 2;
            for (const y of unten ? [y1, y0] : [y1]) { bb(k, [x0 - h, y - s, z0 - h, x1 + h, y + 0.1, z0 + h], 4); bb(k, [x0 - h, y - s, z1 - h, x1 + h, y + 0.1, z1 + h], 4); bb(k, [x0 - h, y - s, z0 - h, x0 + h, y + 0.1, z1 + h], 4); bb(k, [x1 - h, y - s, z0 - h, x1 + h, y + 0.1, z1 + h], 4); }
            for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) bb(k, [x - h, y0, z - h, x + h, y1, z + h], 4); };
        const navs = [], navsR = [], floods = [];
        const VOLL = (k, b) => { bb(k, b); this.kaesten.push(b); };

        // ---- Die Hülle: Kiel, Achterschiff, Mittelschiff, Bug, Brücke – eine geschlossene Station, die Räume liegen drinnen ----
        this.fensterFlaechen = [];
        for (const B of RUMPF) { teil(B.id); put(B.mat, rumpfGeo(B.poly, B.y[0], B.y[1], B.fase));
            for (const [x0, z0, x1, z1] of B.kaesten) this.kaesten.push([x0, B.y[0], z0, x1, B.y[1], z1]);
            const h = B.y[1] - B.y[0]; for (const yb of B.guerte || (h > 14 ? [B.y[0] + 5.2, B.y[1] - 5] : h > 9 ? [B.y[1] - 3.4] : [])) put('anthrazit', rumpfGeo(B.poly, yb, yb + 0.6, 0.15, 0.4)); }
        this.hangarBauen(RAEUME.hangar, { put, bb, own, floods });
        // Schleusenbucht: offene Bucht im Mittelschiff, unten das Schleusenmodul mit der Tür
        teil('schleusenbucht'); { const SM = [SB[0], -DECK.boden, SB[2] - 0.4, SB[3], SB[4], SB[5]]; VOLL('rumpfD', SM); rahmen(SM, 'anthrazit', 0.45);
            for (const [x, z] of [[11.6, 3.6], [32.4, 3.6], [11.6, 20.4], [32.4, 20.4]]) navs.push([V3(x, 17.4, z), 0xfacc15]);
            for (let x = 13; x < 32; x += 4) put('weisslicht', new THREE.BoxGeometry(1.4, 0.08, 0.4).translate(x, -1.46, 20.6)); }
        // Unterseite: Tanks, Leitungen, Kästen; Vorfeld vor dem Hangar
        const rnd0 = zufall('unterdeck'), YU = KY[0];
        for (const [x0, x1, z] of [[-62, -24, -48], [-62, -24, -30], [18, 52, -50], [18, 52, -36], [-60, -20, 46], [24, 46, 40]]) { put('lack', uvs(cyl(3.2, V3(x0, YU - 3.6, z), V3(x1, YU - 3.6, z), 28), 6, 4)); for (const x of [x0, x1]) put('lack', new THREE.SphereGeometry(3.2, 20, 12).translate(x, YU - 3.6, z));
            for (let x = x0 + 4; x < x1; x += 9) { const t = new THREE.TorusGeometry(3.25, 0.28, 6, 28); t.rotateY(Math.PI / 2); t.translate(x, YU - 3.6, z); put('anthrazit', t); rod('anthrazit', V3(x, YU + 0.5, z), V3(x, YU - 1, z), 0.6, 8); } }
        for (const z of [-58, -12, 12, 30]) rod('metall', V3(KX[0] + 8, YU - 0.9, z), V3(KX[1] - 10, YU - 0.9, z), 0.45, 8);
        for (let i = 0; i < 10; i++) { const x = -70 + i * 15 + rnd0() * 4, z = (rnd0() - 0.5) * 100; if (Math.abs(x) < 10 || Math.abs(x - 73) < 14 || x < -62) continue; put('anthrazit', new THREE.BoxGeometry(4 + rnd0() * 4, 1.6, 3 + rnd0() * 3).translate(x, YU - 0.8, z)); }
        for (const z of [HB[2] + 4, HB[5] - 4]) put('gelb', new THREE.BoxGeometry(HB[0] - KX[0] - 3, 0.06, 0.5).translate((KX[0] + 3 + HB[0]) / 2, KY[1] + 0.03, z));
        for (let z = HB[2] + 6; z < HB[5] - 4; z += 8) put('weisslicht', new THREE.BoxGeometry(0.5, 0.12, 0.5).translate(KX[0] + 3, KY[1] + 0.06, z));

        // ---- Luftschleuse im Hof: Tür, Rahmen, Plattform ----
        teil('luftschleuse');
        bb('gelb', [AXM - 2.9, -0.1, AZ, AXM - 2.3, 3.9, AZ + 0.5]); bb('gelb', [AXM + 2.3, -0.1, AZ, AXM + 2.9, 3.9, AZ + 0.5]); bb('gelb', [AXM - 2.9, 3.6, AZ, AXM + 2.9, 4.2, AZ + 0.5]);
        this.doorL = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.lackG); this.doorL.position.set(AXM - 1.15, 1.75, AZ + 0.15);
        this.doorR = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.lackG); this.doorR.position.set(AXM + 1.15, 1.75, AZ + 0.15);
        put('warn', uvs(new THREE.BoxGeometry(5, 0.3, 0.32), 6, 1).translate(AXM, 0.05, AZ + 0.2));
        this.alLight = own(new THREE.BoxGeometry(4.6, 0.25, 0.2), M.gruen.clone(), false); this.alLight.position.set(AXM, 4.38, AZ + 0.3);
        const alt = stencil([['LUFTSCHLEUSE', 110, 0.5]], 768, 180, '#111827', 'rgba(234,168,27,1)');
        const alSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.08), new THREE.MeshStandardMaterial({ map: alt, emissive: 0xffffff, emissiveMap: alt, emissiveIntensity: 0.35, roughness: 0.6 }));
        alSign.position.set(AXM, 5.1, AZ + 0.06); g.add(alSign);
        const PL = [AXM - 4.5, -DECK.boden, AZ, AXM + 4.5, -0.02, AZ + 5.5]; VOLL('anthrazit', PL); put('gitter', new THREE.BoxGeometry(8.6, 0.06, 5.2).translate(AXM, 0, AZ + 2.75));
        put('gelb', new THREE.BoxGeometry(9, 0.12, 0.3).translate(AXM, 0.02, AZ + 5.4));
        for (const x of [PL[0] + 0.2, PL[3] - 0.2]) { for (const z of [AZ + 0.6, AZ + 3, AZ + 5.3]) rod('gelb', V3(x, 0, z), V3(x, 1.1, z), 0.06, 6); rod('gelb', V3(x, 1.1, AZ + 0.6), V3(x, 1.1, AZ + 5.3), 0.05, 6); }
        floods.push([AXM - 5, 6.2, AZ + 0.6], [AXM + 5, 6.2, AZ + 0.6]);
        // Fenster der Räume auf die Hülle übertragen, Rippen dazwischen, Glasdach über dem Atrium, Technik auf den Dächern
        this.fensterAussen(put, bb); this.rippen(put); this.dachTechnik(put, bx, bb, rod);

        // ---- Wertstoff-Annahme mit den vier Abgabeports ----
        for (let z = AN[2] + 8; z < AN[5] - 2; z += 8) if (PZ.every(p => Math.abs(z - p) > 8.6)) bb('anthrazit', [FX - 0.1, 2.5, z - 0.4, FX + 0.35, 14.5, z + 0.4]);
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x8a9098, side: THREE.DoubleSide, envMapIntensity: 1 });
        PZ.forEach((z, k) => {
            const hx = FX + 1.6; teil('abgabeport', 'port-' + (k + 1));
            const oct = new THREE.CylinderGeometry(7.6, 7.6, 3.4, 8, 1, true); oct.rotateZ(Math.PI / 2); oct.rotateX(Math.PI / 8); oct.translate(hx, PY, z); put('rumpfD', uvs(oct, 6, 1)); const deckel = new THREE.RingGeometry(5.7, 7.6, 8, 1); deckel.rotateZ(Math.PI / 8); deckel.rotateY(Math.PI / 2); deckel.translate(hx + 1.7, PY, z); put('rumpfD', deckel);
            const fun = new THREE.LatheGeometry([V3(2.6, -3.2, 0), V3(3.4, -2.4, 0), V3(4.6, -1.4, 0), V3(5.6, -0.4, 0), V3(5.8, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(hx + 1.75, PY, z); own(fun, funMat);
            const schl = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32), M.schlund); schl.rotation.y = Math.PI / 2; schl.position.set(hx + 1.75 - 3.15, PY, z); g.add(schl);
            const ring = new THREE.TorusGeometry(6.1, 0.38, 10, 64); ring.rotateY(Math.PI / 2); ring.translate(hx + 1.85, PY, z); this.portRings.push(own(ring, M.gruen.clone(), false));
            const rim = new THREE.TorusGeometry(6.9, 0.55, 10, 8); rim.rotateY(Math.PI / 2); rim.rotateX(Math.PI / 8); rim.translate(hx + 1.7, PY, z); put('anthrazit', rim);
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshStandardMaterial({ map: stencil([['PORT ' + (k + 1), 120, 0.42], ['ABGABE', 54, 0.82]], 512, 200, '#111827', 'rgba(234,168,27,1)'), roughness: 0.7 }));
            lbl.position.set(KX[1] + 0.06, (KY[0] + KY[1]) / 2, z); lbl.rotation.y = Math.PI / 2; g.add(lbl);
            this.caps.push([V3(FX, PY, z), V3(FX + 2, PY, z), 6.2]); floods.push([FX + 1, PY + 9, z]);
        });
        teil('schriftzug');
        const nameTex = stencil([['WERTSTOFFHOF  ORBIT 1', 150, 0.42], ['ORBITAL SALVAGE & RECYCLING · DEPOT-01', 58, 0.82]], 2048, 300, '#e5e7eb');
        const name = new THREE.Mesh(new THREE.PlaneGeometry(48, 7), new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: nameTex, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -2 }));
        name.position.set(FX + 0.06, 16.3, (PZ[0] + PZ[3]) / 2); name.rotation.y = Math.PI / 2; g.add(name);
        // Dach der Annahme: Kräne, feste Containerstapel
        const CC = ['cBlau', 'cOrange', 'cGrau', 'cWeiss'];
        for (const [x, z, ry] of STATION.kraene) { teil('kran', `kran-${z}`); const b0 = V3(x, AN[4], z); bx('anthrazit', 3, 1, 3, x, AN[4] + 0.5, z); rod('gelb', b0, b0.clone().add(V3(0, 11, 0)), 0.5, 8); const top = b0.clone().add(V3(0, 11, 0)), tip = top.clone().add(V3(Math.sin(ry) * 14, 3, Math.cos(ry) * 14)); truss(top, tip, 1.1, 'gelb', 0.12); rod('metall', tip, tip.clone().add(V3(0, -6, 0)), 0.06, 4); navs.push([tip.clone(), 0xfacc15]); }
        for (let i = 0; i < 6; i++) { const z = AN[2] + 34 + Math.floor(i / 2) * 6.8, x = AN[0] + 4 + (i % 2) * 5; put(CC[(i * 3) % 4], uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).translate(x, AN[4] + 1.3, z), 2.4, 1)); if (i % 3 === 0) put(CC[(i + 1) % 4], uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).translate(x, AN[4] + 3.95, z), 2.4, 1)); }
        navs.push([V3(FX + 0.5, AN[4] + 0.6, AN[2] + 0.5), 0xef4444], [V3(FX + 0.5, AN[4] + 0.6, AN[5] - 0.5), 0x22c55e]);

        // ---- Vier Andockschleusen an der Südwand des Hangars ----
        for (const x of STATION.andockschleusen) { teil('andockschleuse', 'dock-' + x); const z0 = HB[5]; put('rumpfD', cyl(3.4, V3(x, 3.5, z0 - 0.5), V3(x, 3.5, z0 + 8), 28)); put('anthrazit', cyl(3.9, V3(x, 3.5, z0 + 7), V3(x, 3.5, z0 + 8.4), 28));
            const t = new THREE.TorusGeometry(3.5, 0.35, 10, 40); t.translate(x, 3.5, z0 + 8.5); this.portRings.push(own(t, M.gruen.clone(), false)); put('glas', new THREE.CircleGeometry(3.0, 28).translate(x, 3.5, z0 + 8.45));
            this.caps.push([V3(x, 3.5, z0), V3(x, 3.5, z0 + 8.4), 4.1]); }

        // ---- Antennenmast auf der Leitstelle ----
        { teil('antenne'); const BR = RUMPF.find(r => r.id === 'bruecke'), b = [BR.kaesten[0][0], BR.y[0], BR.kaesten[0][1], BR.kaesten[0][2], BR.y[1], BR.kaesten[0][3]], x = (b[0] + b[3]) / 2 + 4, z = (b[2] + b[5]) / 2, y0 = b[4];
            bx('rumpfD', 5, 2, 5, x, y0 + 1, z); truss(V3(x, y0 + 2, z), V3(x, y0 + 20, z), 1.6, 'anthrazit', 0.14);
            const dish = new THREE.SphereGeometry(5, 32, 10, 0, Math.PI * 2, 0, 0.75); dish.applyMatrix4(new THREE.Matrix4().compose(V3(x - 3, y0 + 22, z), new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), V3(-0.55, 0.6, 0.58).normalize()), V3(1, 1, 1))); put('lack', dish);
            rod('metall', V3(x, y0 + 20, z), V3(x, y0 + 31, z), 0.18, 6); navs.push([V3(x, y0 + 31.4, z), 0xef4444]); this.caps.push([V3(x, y0, z), V3(x, y0 + 22, z), 3.5]);
            for (const [dx, dz] of [[-9, -6], [-8, 6]]) { rod('metall', V3(x + dx, y0, z + dz), V3(x + dx, y0 + 7, z + dz), 0.12, 6); put('lack', new THREE.SphereGeometry(0.6, 12, 8).translate(x + dx, y0 + 7.4, z + dz)); } }

        // ---- Solarflügel an Auslegern (seitlich am Technikdeck) ----
        const tilt = 0.35;
        for (const { x, seite: s, z0 } of STATION.solarausleger) {
            const y = (KY[0] + KY[1]) / 2, L = 20 + STATION.fluegelJeAusleger * 10;
            truss(V3(x, y, z0), V3(x, y, z0 + s * L), 1.8, 'anthrazit', 0.16);
            for (let k = 0; k < STATION.fluegelJeAusleger; k++) { const z = z0 + s * (16 + k * 10); for (const sx of [-1, 1]) { const p = uvs(new THREE.BoxGeometry(16, 0.12, 8), 5, 2); p.rotateZ(tilt * sx); p.translate(x + sx * 9.5, y, z); put('solar', p); rod('metall', V3(x, y, z), V3(x + sx * 17.5, y, z), 0.12, 5); }
                teil('solarfluegel', `solar-${x}-${s}-${k}`); this.solarBasis.push({ p: V3(x + 9.5, y + 0.3, z), n: V3(0, 1, 0) }); }
            this.caps.push([V3(x, y, z0), V3(x, y, z0 + s * L), 2.5]);
        }

        // ---- Drehlager (fester Teil) und Stützen zum Deck ----
        teil('lagerring');
        { const t = new THREE.TorusGeometry(RC, RCT, 14, 200); t.rotateY(Math.PI / 2); t.translate(RX - LV, RY, 0); put('rumpfD', uvs(t, 90, 2));
            const sp = new THREE.TorusGeometry(RC, 0.35, 6, 200); sp.rotateY(Math.PI / 2); sp.translate(RX, RY, 0); own(sp, M.lager, false); }
        for (const { z, seite } of STATION.stuetzen) { teil('stuetze', `stuetze-${z}-${seite}`);
            const yC = RY + seite * Math.sqrt((RC - RCT) ** 2 - z * z), x = RX - LV;
            let y0 = seite > 0 ? -Infinity : KY[0]; if (seite > 0) for (const b of this.kaesten) if (x > b[0] && x < b[3] && z > b[2] && z < b[5]) y0 = Math.max(y0, b[4]);
            const A = V3(x, y0, z), B = V3(x, yC, z);
            truss(A, B, 5, 'anthrazit', 0.34); put('rumpf', cyl(1.5, A, B, 16)); bx('rumpfD', 8, 1.2, 8, x, y0 + seite * 0.6, z);
            put('rumpfD', new RoundedBoxGeometry(9, 9, 9, 2, 1.5).translate(x, yC - seite * 2, z)); navs.push([V3(x, yC + seite * 3, z), 0xffffff]);
            this.caps.push([A, B, 3.4]); }

        // ---- Der drehende Teil: Wohnring, Speichen mit Aufzügen, Laufbahn des Lagers ----
        const ringG = this.ring = new THREE.Group(); ringG.position.set(RX, RY, 0); g.add(ringG);
        const ex = V3(1, 0, 0), radial = th => V3(0, Math.sin(th), Math.cos(th)), tang = th => V3(0, Math.cos(th), -Math.sin(th));
        const basis = (xa, ya, za, p) => new THREE.Matrix4().makeBasis(xa, ya, za).setPosition(p);
        teil('ring');
        { const tube = new THREE.TorusGeometry(RR, RT, 28, 360); tube.rotateY(Math.PI / 2); putR('rumpf', uvs(tube, 2 * Math.PI * RR / 8, 2 * Math.PI * RT / 8)); }
        const SPW = STATION.speichen.map(w => w * Math.PI / 180), nahSpeiche = (th, d) => SPW.some(s => Math.abs(((th - s) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) < d);
        for (let i = 0; i < 96; i++) { const th = (i + 0.5) / 96 * Math.PI * 2; if (nahSpeiche(th, 0.06)) continue; const t = new THREE.TorusGeometry(RT + 0.22, 0.38, 6, 40); t.applyMatrix4(basis(radial(th), ex, tang(th), radial(th).multiplyScalar(RR))); putR('anthrazit', t); }
        // Fensterbänder an beiden Seiten (Kabinen und Gang), Kabinenerker außen
        { const wins = [], phi = 1.05, step = 2.7 / (RR + RT * Math.cos(phi));
            for (const sx of [-1, 1]) for (let th = 0; th < Math.PI * 2; th += step) { if (nahSpeiche(th, 0.07) || (Math.round(th / step) % 9) === 0) continue;
                const nrm = radial(th).multiplyScalar(Math.cos(phi)).add(ex.clone().multiplyScalar(sx * Math.sin(phi))), p = radial(th).multiplyScalar(RR).addScaledVector(nrm, RT + 0.06), up = new THREE.Vector3().crossVectors(nrm, tang(th)).multiplyScalar(sx);
                const w = new THREE.PlaneGeometry(1.5, 0.95); w.applyMatrix4(basis(tang(th).multiplyScalar(sx), up, nrm, p)); wins.push(prep(w)); }
            own(mergeGeometries(wins, false), M.fenster, false, ringG);
            for (let i = 0; i < 36; i++) { const th = (i + 0.5) / 36 * Math.PI * 2; if (nahSpeiche(th, 0.09)) continue; const e = new RoundedBoxGeometry(7, 2.4, 13, 2, 0.8); e.applyMatrix4(basis(ex, radial(th), tang(th).negate(), radial(th).multiplyScalar(RR + RT + 0.6))); putR('lack', e);
                for (const sx of [-1, 1]) { const w = new THREE.PlaneGeometry(9, 0.7); w.applyMatrix4(basis(tang(th).multiplyScalar(sx), radial(th), ex.clone().multiplyScalar(sx), radial(th).multiplyScalar(RR + RT + 0.7).addScaledVector(ex, sx * 3.52))); putR('fenster', w); } } }
        // Krankenstation im Ring: weißes Segment mit rotem Kreuz
        { teil('krankenstation'); const th = STATION.krankenstation * Math.PI / 180; for (const d of [-0.05, 0.05]) { const t = new THREE.TorusGeometry(RT + 0.3, 0.55, 8, 40); t.applyMatrix4(basis(radial(th + d), ex, tang(th + d), radial(th + d).multiplyScalar(RR))); putR('rot', t); }
            const kt = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e8eaec'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#dc2626'; x.fillRect(64, 68, 120, 120 / 3); x.fillRect(104, 28, 40, 200); x.fillStyle = '#1f2937'; x.font = '700 92px "Bahnschrift", "Arial Narrow", Arial'; x.textBaseline = 'middle'; x.fillText('KRANKENSTATION', 230, 132); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
            for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshStandardMaterial({ map: kt, roughness: 0.6, emissive: 0xffffff, emissiveMap: kt, emissiveIntensity: 0.12 })); m.matrixAutoUpdate = false; m.matrix.copy(basis(tang(th).multiplyScalar(sx), radial(th), ex.clone().multiplyScalar(sx), radial(th).multiplyScalar(RR - 1.5).addScaledVector(ex, sx * (RT + 0.25)))); ringG.add(m); } }
        { const wt = stencil([['WOHNRING · KABINEN A–F', 120, 0.55]], 1536, 200, '#334155');
            for (const deg of [90, 210, 330]) { const th = deg * Math.PI / 180; for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.9), new THREE.MeshStandardMaterial({ map: wt, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); m.matrixAutoUpdate = false; m.matrix.copy(basis(tang(th).multiplyScalar(sx), radial(th), ex.clone().multiplyScalar(sx), radial(th).multiplyScalar(RR - 2).addScaledVector(ex, sx * (RT * 0.97 + 0.1)))); ringG.add(m); } } }
        // Laufbahn des Lagers (dreht mit), Speichen mit Aufzugsschacht und Kabine
        { const t = new THREE.TorusGeometry(RC, RCT, 14, 200); t.rotateY(Math.PI / 2); t.translate(LV, 0, 0); putR('anthrazit', uvs(t, 90, 2)); }
        this.speichenBasis = []; this.kabinen = [];
        SPW.forEach((a, i) => { const A = V3(LV, 0, 0).addScaledVector(radial(a), RC + RCT), B = radial(a).multiplyScalar(RR - RT + 1);
            truss(A, B, 4.2, 'anthrazit', 0.3, putR); putR('rumpf', cyl(1.45, A, B, 16)); teil('speiche', 'speiche-' + STATION.speichen[i]);
            putR('rumpfD', new RoundedBoxGeometry(6, 6, 6, 2, 1).applyMatrix4(basis(ex, radial(a), tang(a).negate(), A)));
            const node = new RoundedBoxGeometry(15, 20, 18, 2, 2); node.applyMatrix4(basis(ex, radial(a), tang(a).negate(), radial(a).multiplyScalar(RR - 3))); putR('rumpfD', node);
            for (const sx of [-1, 1]) { const w = new THREE.PlaneGeometry(10, 1.2); w.applyMatrix4(basis(tang(a).multiplyScalar(sx), radial(a), ex.clone().multiplyScalar(sx), radial(a).multiplyScalar(RR - 3).addScaledVector(ex, sx * 7.55))); putR('fenster', w); }
            navsR.push([radial(a).multiplyScalar(RR + RT + 1.5), i % 2 ? 0xef4444 : 0xffffff]);
            const kab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 3.6), M.gelb); kab.castShadow = true; ringG.add(kab); this.kabinen.push({ m: kab, A, B, ph: i * 1.7 });
            this.speichenBasis.push([A, B, 3.2]); });

        // ---- Sprungtor über dem Hof ----
        g.updateMatrixWorld(true);
        const gate = this.gate = new THREE.Group(); gate.position.copy(V3(34, 36, 34)); g.add(gate); gate.updateMatrixWorld(true); gate.lookAt(AIRLOCK); gate.visible = false;
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, blk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.6), M.dunkel); blk.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0); blk.rotation.z = a; blk.castShadow = true; gate.add(blk);
            const em = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.65), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xa78bfa, emissiveIntensity: 3 })); em.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0); em.rotation.z = a + Math.PI / 2; gate.add(em); }
        gate.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.35, 10, 64), M.metall));
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU), a = atan(vU.y, vU.x); float s = sin(a*6. + r*14. - t*3.)*.5+.5; float e = smoothstep(1.,.2,r); vec3 c = mix(vec3(.35,.2,.9), vec3(.6,.85,1.), s) * e * (.35 + s*.5); gl_FragColor = vec4(c*1.6, e*.8); }' }));
        gate.add(this.gateCore);

        // ---- Zusammenfügen (wenige Zeichenaufrufe) ----
        Object.entries(byMat).forEach(([k, list]) => { const o = own(mergeGeometries(list, false), k === 'fensterRaum' ? M.fenster : M[k], !['glas', 'fenster', 'fensterRaum', 'weisslicht', 'laibung'].includes(k)); if (k === 'fensterRaum') { this.raumFenster = o; o.renderOrder = 2; } });
        Object.entries(byRing).forEach(([k, list]) => own(mergeGeometries(list, false), M[k], !['fenster', 'rot'].includes(k), ringG));
        // ---- Positionslichter und Arbeitsscheinwerfer ----
        this.blink = [];
        navs.push([V3(KX[0] + 1, KY[1] + 0.5, -69), 0xef4444], [V3(KX[0] + 1, KY[1] + 0.5, 69), 0x22c55e], [V3(KX[1] - 1, KY[1] + 0.5, -65), 0xef4444], [V3(KX[1] - 1, KY[1] + 0.5, 27), 0x22c55e], [V3(-85, 21, -67), 0xef4444], [V3(95, 22.6, -63), 0xef4444], [V3(95, 22.6, 25), 0x22c55e], [V3(HB[0], HB[4] + 0.6, HB[2]), 0xffffff], [V3(HB[0], HB[4] + 0.6, HB[5]), 0xffffff]);
        const lampe = (p, c, i, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(4, 4, 1); parent.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); parent.add(b); this.blink.push([s, b, i * 0.6]); };
        navs.forEach(([p, c], i) => lampe(p, c, i, g)); navsR.forEach(([p, c], i) => lampe(p, c, i + 3, ringG));
        for (const [x, y, z] of floods) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.position.set(x, y, z); s.scale.set(3, 3, 1); g.add(s); }
        this.dock = DOCK.clone(); this.t = 0; this.winkel = 0; this.doorOpen = 0; this.doorWant = 0; this.dynCaps = [];
        this.capsBasis = this.caps.length; this.kaestenBasis = this.kaesten.length; this.modGruppe = new THREE.Group(); g.add(this.modGruppe); this.ringMod = new THREE.Group(); ringG.add(this.ringMod); this.modKey = null; this.leds = [];
        this.solarPunkte = this.solarBasis.slice(); this.drehen(0);
        g.updateMatrixWorld(true);
    }
    // T3-3: Werden die echten Räume mitgezeichnet? Dann sind die Fenster der Hülle klar, der Ersatz-Hangar verschwindet
    durchsicht(an) { this.durch = !!an; if (this.raumFenster) this.raumFenster.material = an ? this.M.fensterKlar : this.M.fenster; if (this.hangarInnen) this.hangarInnen.visible = !an; }
    // Sind die Räume von dieser Kamera aus zu sehen? (nah genug und die Station im Bild)
    raeumeSichtbar(cam) { const c = this.group.position, d = cam.position.distanceTo(c); if (d > 520) return false; if (d < 150) return true;
        const f = this._fr || (this._fr = new THREE.Frustum()), m = this._fm || (this._fm = new THREE.Matrix4()); cam.updateMatrixWorld(); m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.setFromProjectionMatrix(m);
        return f.intersectsSphere(this._kugel || (this._kugel = new THREE.Sphere(c.clone(), 130))); }
    // Dachhöhe der Hülle an einer Stelle (für Module, Schäden)
    dachHoehe(x, z) { let y = KY[1]; for (const b of this.kaesten) if (x > b[0] && x < b[3] && z > b[2] && z < b[5]) y = Math.max(y, b[4]); return y; }
    // Hangar: Hülle mit offener Seite und Kraftfeld, innen sichtbar (Boden, Landefeld, Licht, Container wie drinnen)
    hangarBauen(r, { put, bb, own, floods }) {  
        const M = this.M, [x0, z0, x1, z1] = HANGAR.aussen, [d0, d1] = HANGAR.dach, H = r.hoehe, Y0 = -DECK.boden; teil(this, 'hangartor');
        const p = innenNachAussen(r.grundriss[2], 0, r.grundriss[3]), q = innenNachAussen(r.grundriss[0], 0, r.grundriss[1]), iz0 = p[2], iz1 = q[2], ix1 = q[0];
        bb('rumpf', [x0, Y0, z0, x1, d0, iz0]); bb('rumpf', [x0, Y0, iz1, x1, d0, z1]); bb('rumpf', [ix1, Y0, z0, x1, d0, z1]); bb('anthrazit', [x0, Y0, z0, ix1, 0, z1]);
        put('rumpf', rumpfGeo([[x0 - 1, z0 - 1], [x1 + 1, z0 - 1], [x1 + 1, z1 + 1], [x0 - 1, z1 + 1]], d0, d1, 1.5)); put('anthrazit', rumpfGeo([[x0 - 1, z0 - 1], [x1 + 1, z0 - 1], [x1 + 1, z1 + 1], [x0 - 1, z1 + 1]], d0 - 4, d0 - 3.4, 0.15, 0.4));
        this.kaesten.push([x0, Y0, z0, x1, d1, z1]);                                   // das Kraftfeld hält auch Astro draußen
        // Torrahmen mit Warnstreifen und Lichtleisten
        put('warn', uvs(new THREE.BoxGeometry(1.2, 1.4, z1 - z0), 1, 24).translate(x0 - 0.6, H + 0.2, (z0 + z1) / 2));
        for (const [z, s2] of [[z0 + 0.5, 1], [z1 - 1, -1]]) { bb('gelb', [x0 - 1.2, -0.1, z - 0.7, x0, H, z + 0.7], 4); put('weisslicht', new THREE.BoxGeometry(0.2, H - 2, 0.3).translate(x0 - 1.25, H / 2, z + s2 * 0.9)); }
        // innen (nur sichtbar, solange die echten Räume nicht mitgezeichnet werden – sonst sieht man den echten Hangar durchs Kraftfeld)
        const HI = this.hangarInnen = new THREE.Group(); this.group.add(HI); own = (geo, m, cast = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; HI.add(o); return o; };
        put = (k, geo) => own(geo, M[k]); bb = (k, b) => own(kastenGeo(b, 4), M[k]);
        for (const e of r.ebenen || []) { const a = innenNachAussen(e.grundriss[0], 0, e.grundriss[1]), c = innenNachAussen(e.grundriss[2], 0, e.grundriss[3]); bb('anthrazit', [Math.min(a[0], c[0]), e.hoehe - 0.35, Math.min(a[2], c[2]), Math.max(a[0], c[0]), e.hoehe, Math.max(a[2], c[2])], 4); }
        // innen: Wände, Decke, Boden, Lichtbänder, Landefeld, Container an der Nordwand
        const lin = geo => own(geo, M.innen, false);
        lin(new THREE.PlaneGeometry(iz1 - iz0, H).rotateY(-Math.PI / 2).translate(ix1 - 0.02, H / 2, (iz0 + iz1) / 2));
        lin(new THREE.PlaneGeometry(ix1 - x0, H).translate((x0 + ix1) / 2, H / 2, iz0 + 0.02)); lin(new THREE.PlaneGeometry(ix1 - x0, H).rotateY(Math.PI).translate((x0 + ix1) / 2, H / 2, iz1 - 0.02));
        lin(new THREE.PlaneGeometry(ix1 - x0, iz1 - iz0).rotateX(Math.PI / 2).translate((x0 + ix1) / 2, H - 0.02, (iz0 + iz1) / 2));
        own(new THREE.PlaneGeometry(ix1 - x0, iz1 - iz0).rotateX(-Math.PI / 2).translate((x0 + ix1) / 2, 0.02, (iz0 + iz1) / 2), M.gitter);
        for (let z = iz0 + 8; z < iz1 - 4; z += 12) put('weisslicht', new THREE.BoxGeometry(ix1 - x0 - 8, 0.2, 0.6).translate((x0 + ix1) / 2, H - 0.3, z));
        const LF = r.landefeld, lp = innenNachAussen(LF.pos[0], 0, LF.pos[1]), lr = new THREE.TorusGeometry(12, 0.3, 6, 64); lr.rotateX(Math.PI / 2); lr.translate(lp[0], 0.08, lp[2]); own(lr, M.gruen.clone(), false);
        put('gelb', new THREE.BoxGeometry(ix1 - x0 - 4, 0.04, 0.5).translate((x0 + ix1) / 2, 0.06, iz1 - 3));
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss]; (r.einrichtung || []).filter(e => e.teil === 'container').forEach((e, i) => { const c = innenNachAussen(e.pos[0], 0, e.pos[1]); if (c[0] < x0 || c[0] > x1 || c[2] < z0 || c[2] > z1) return;
            const m = new THREE.Mesh(uvs(new THREE.BoxGeometry(6.1, 2.6, 2.44), 2.4, 1), CC[i % 4]); m.position.set(c[0], (e.y || 0) + 1.3, c[2] + (c[2] < (z0 + z1) / 2 ? 1.3 : -1.3)); m.castShadow = m.receiveShadow = true; HI.add(m); });
        // Kraftfeld und Schild
        this.hangarField = own(new THREE.PlaneGeometry(iz1 - iz0, H), new THREE.MeshStandardMaterial({ color: 0x0a0f1c, emissive: 0x60a5fa, emissiveIntensity: 0.6, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }), false);
        this.hangarField.rotation.y = -Math.PI / 2; this.hangarField.position.set(x0 - 0.05, H / 2, (iz0 + iz1) / 2);
        const hl = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.2), new THREE.MeshStandardMaterial({ map: stencil([['HANGAR', 150, 0.55]], 1024, 150, '#e2e8f0', '#334155'), roughness: 0.7 })); hl.position.set(x0 - 1.06, (d0 + d1) / 2, (z0 + z1) / 2); hl.rotation.y = -Math.PI / 2; this.group.add(hl);
        floods.push([x0 - 3, H + 2, z0 + 3], [x0 - 3, H + 2, z1 - 3]);
    }
    // Fenster der Räume (Raumdaten: seite, von, bis, brüstung, oben, teilung) nach außen auf die Hülle übertragen: vom Raum aus geradeaus bis zur Außenhaut
    fensterAussen(put, bb) {
        const drin = (x, y, z) => this.kaesten.some(b => x > b[0] + 1e-3 && x < b[3] - 1e-3 && y > b[1] && y < b[4] && z > b[2] + 1e-3 && z < b[5] - 1e-3), W = DECK.wand;
        const ausgang = (pt, n) => { for (let s = 0.02; s < 16; s += 0.05) { const q = pt.clone().addScaledVector(n, s); if (!drin(q.x, q.y, q.z)) return s; } return null; };
        for (const [id, r] of Object.entries(RAEUME)) for (const f of r.fenster || []) { const [gx0, gz0, gx1, gz1] = r.grundriss, ax = f.seite[0], voll = f.von == null;
            const a = voll ? (ax === 'z' ? gx0 : gz0) : f.von, e = voll ? (ax === 'z' ? gx1 : gz1) : f.bis, u = Math.max(0.3, f.bruestung || 0), o0 = voll ? r.hoehe : f.oben;
            let [la, lb] = ax === 'z' ? [DECK.mitte[0] - e, DECK.mitte[0] - a] : [DECK.mitte[1] - e, DECK.mitte[1] - a];
            const nrm = { z0: V3(0, 0, 1), z1: V3(0, 0, -1), x0: V3(1, 0, 0), x1: V3(-1, 0, 0) }[f.seite], wand = (ax === 'z' ? DECK.mitte[1] - (f.seite === 'z0' ? gz0 : gz1) : DECK.mitte[0] - (f.seite === 'x0' ? gx0 : gx1)) + (nrm.x + nrm.z) * (W - 0.05);
            const u0 = f.bruestung || 0, la0 = la, lb0 = lb, w0 = wand - (nrm.x + nrm.z) * (W - 0.08), A = (t, y, w) => ax === 'z' ? V3(t, y, w) : V3(w, y, t);
            const blende = (a1, b1, y0, y1) => { if (b1 - a1 > 0.05 && y1 - y0 > 0.05) put('laibung', viereck(A(a1, y0, w0), A(b1, y0, w0), A(b1, y1, w0), A(a1, y1, w0))); };
            const P = t => ax === 'z' ? V3(t, (u + o0) / 2, wand) : V3(wand, (u + o0) / 2, t), sm = ausgang(P((la + lb) / 2), nrm); if (sm == null) { blende(la0, lb0, u0, o0); continue; }
            const gleich = t => { const s2 = ausgang(P(t), nrm); return s2 != null && Math.abs(s2 - sm) < 0.3; };
            while (la < lb - 1 && !gleich(la + 0.3)) la += 0.5; while (lb > la + 1 && !gleich(lb - 0.3)) lb -= 0.5;
            const at = wand + (nrm.x + nrm.z) * (sm + 0.05), aussen = P((la + lb) / 2).addScaledVector(nrm, sm - 0.3), o = Math.min(o0, this.dachHoehe(aussen.x, aussen.z) - 2.2), L = lb - la, mid = (la + lb) / 2, hh = o - u; if (hh < 0.6 || L < 1) { blende(la0, lb0, u0, o0); continue; }
            const pane = new THREE.PlaneGeometry(L, hh); pane.applyMatrix4(new THREE.Matrix4().compose(ax === 'z' ? V3(mid, u + hh / 2, at) : V3(at, u + hh / 2, mid), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), nrm), V3(1, 1, 1))); put('fensterRaum', pane);
            // Laibung von der Raumwand bis zur Hülle, Blenden über die Teile des Raumfensters, die in die Hülle schauen würden
            if (Math.abs(at - w0) > 0.2) { put('laibung', viereck(A(la, u, w0), A(la, u, at), A(la, o, at), A(la, o, w0))); put('laibung', viereck(A(lb, u, w0), A(lb, u, at), A(lb, o, at), A(lb, o, w0)));
                put('laibung', viereck(A(la, o, w0), A(lb, o, w0), A(lb, o, at), A(la, o, at))); put('laibung', viereck(A(la, u, w0), A(lb, u, w0), A(lb, u, at), A(la, u, at))); }
            blende(la0, la, u0, o0); blende(lb, lb0, u0, o0); blende(la, lb, o, o0); blende(la, lb, u0, u);
            const T = 0.25, Q = (c0, c1, y0, y1) => ax === 'z' ? [c0, y0, Math.min(at, at + nrm.z * T) - 0.02, c1, y1, Math.max(at, at + nrm.z * T) + 0.02] : [Math.min(at, at + nrm.x * T) - 0.02, y0, c0, Math.max(at, at + nrm.x * T) + 0.02, y1, c1];
            bb('anthrazit', Q(la - 0.25, lb + 0.25, u - 0.4, u + 0.05), 4); bb('anthrazit', Q(la - 0.25, lb + 0.25, o - 0.05, o + 0.4), 4);
            const step = f.teilung || 4, n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) { const t = la + i * L / n; bb('anthrazit', Q(t - 0.18, t + 0.18, u, o), 4); }
            this.fensterFlaechen.push({ ax, at, la, lb, id }); }
        // Glasdach des Atriums oben auf dem Mittelschiff, dazu das Fensterband der Brücke
        const AT = RAEUME.atrium.oberlicht; if (AT) { teil(this, 'oberlicht'); const p = innenNachAussen(AT[0], 0, AT[1]), q = innenNachAussen(AT[2], 0, AT[3]), xa = Math.min(p[0], q[0]), xb = Math.max(p[0], q[0]), za = Math.min(p[2], q[2]), zb = Math.max(p[2], q[2]), y = this.dachHoehe((xa + xb) / 2, (za + zb) / 2);
            put('fensterRaum', new THREE.PlaneGeometry(xb - xa, zb - za).rotateX(-Math.PI / 2).translate((xa + xb) / 2, y + 0.5, (za + zb) / 2));
            const y0 = RAEUME.atrium.hoehe; put('laibung', viereck(V3(xa, y0, za), V3(xb, y0, za), V3(xb, y + 0.5, za), V3(xa, y + 0.5, za))); put('laibung', viereck(V3(xa, y0, zb), V3(xb, y0, zb), V3(xb, y + 0.5, zb), V3(xa, y + 0.5, zb)));
            put('laibung', viereck(V3(xa, y0, za), V3(xa, y0, zb), V3(xa, y + 0.5, zb), V3(xa, y + 0.5, za))); put('laibung', viereck(V3(xb, y0, za), V3(xb, y0, zb), V3(xb, y + 0.5, zb), V3(xb, y + 0.5, za)));
            for (let x = xa; x <= xb + 0.01; x += (xb - xa) / 6) bb('anthrazit', [x - 0.2, y, za - 0.3, x + 0.2, y + 0.75, zb + 0.3], 4);
            for (const z of [za, zb]) bb('anthrazit', [xa - 0.3, y, z - 0.3, xb + 0.3, y + 0.75, z + 0.3], 4); }
        const BR = RUMPF.find(b => b.id === 'bruecke'); if (BR) { const [x0, z0, x1, z1] = BR.kaesten[0], y0 = BR.y[0] + 3.2, y1 = BR.y[1] - 2.2, fl = (L, ...xf) => { const g = new THREE.PlaneGeometry(L, y1 - y0); g.applyMatrix4(new THREE.Matrix4().compose(...xf, V3(1, 1, 1))); put('fenster', g); }, Y = (y0 + y1) / 2;
            fl(x1 - x0 - 4, V3((x0 + x1) / 2, Y, z0 - 0.06), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI)); fl(x1 - x0 - 4, V3((x0 + x1) / 2, Y, z1 + 0.06), new THREE.Quaternion());
            fl(z1 - z0 - 4, V3(x1 + 0.06, Y, (z0 + z1) / 2), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI / 2)); fl(z1 - z0 - 4, V3(x0 - 0.06, Y, (z0 + z1) / 2), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -Math.PI / 2));
            this.fensterFlaechen.push({ ax: 'z', at: z0, la: x0, lb: x1 }, { ax: 'z', at: z1, la: x0, lb: x1 }, { ax: 'x', at: x0, la: z0, lb: z1 }, { ax: 'x', at: x1, la: z0, lb: z1 }); }
    }
    // senkrechte Rippen an den Außenwänden der Hülle (nicht über Fenstern, Ports und dem Schriftzug)
    rippen(put) {
        for (const B of RUMPF) { if (B.id === 'kiel') continue; const P = B.poly, n = P.length; let fl = 0; for (let i = 0; i < n; i++) { const [a, b] = [P[i], P[(i + 1) % n]]; fl += a[0] * b[1] - b[0] * a[1]; }
            const y0 = B.y[0] + B.fase + 0.3, y1 = B.y[1] - B.fase - 0.3; if (y1 - y0 < 2) continue;
            for (let i = 0; i < n; i++) { const [ax, az] = P[i], [bx2, bz] = P[(i + 1) % n], dx = bx2 - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 8) continue;
                const nx = (fl > 0 ? -dz : dz) / L, nz = (fl > 0 ? dx : -dx) / L;      // nach außen
                if (B.id === 'bug' && nx > 0.9) continue;
                for (let t = 5; t < L - 4; t += 9) { const x = ax + dx * t / L, z = az + dz * t / L;
                    if (this.fensterFlaechen.some(w => (w.ax === 'z' ? Math.abs(z - w.at) < 1.5 && x > w.la - 1 && x < w.lb + 1 : Math.abs(x - w.at) < 1.5 && z > w.la - 1 && z < w.lb + 1))) continue;
                    if (this.kaesten.some(k => x + nx * 1.2 > k[0] && x + nx * 1.2 < k[3] && z + nz * 1.2 > k[2] && z + nz * 1.2 < k[5] && k[4] > y0 + 2)) continue;   // grenzt an einen anderen Block
                    const g = new THREE.BoxGeometry(0.8, y1 - y0, 0.5); g.rotateY(Math.atan2(nx, nz)); g.translate(x + nx * 0.24, (y0 + y1) / 2, z + nz * 0.24); put('anthrazit', g); } } }
    }
    // Technik auf den Dächern (Lüfter, Klimakästen, Leitungen) – frei bleiben Modulplätze, Glasdach, Brücke, Kräne
    dachTechnik(put, bx, bb, rod) {
        const frei = [[33, 4, 47, 42], [34, -8, 64, 8], [42, 4, 66, 24], [2, -30, 30, -10], [18, -58, 46, -36], [74, -64, 96, 26], [-6, 34, 2, 46], [-6, -46, 2, -34], [8, 0, 36, 24]], M = this.M;
        for (const B of RUMPF.filter(b => b.id !== 'kiel' && b.id !== 'bug').concat([{ id: 'hangar', kaesten: [[HB[0] + 2, HB[2] + 2, HB[3] - 2, HB[5] - 2]], y: [0, HB[4]] }])) { const rnd = zufall(B.id);
            for (const [x0, z0, x1, z1] of B.kaesten) { const W0 = x1 - x0, D0 = z1 - z0, top = B.y[1], n = Math.min(8, Math.floor(W0 * D0 / 260));
                for (let i = 0; i < 3; i++) this.rumpfPunkte.push({ p: V3(x0 + W0 * (0.25 + rnd() * 0.5), this.dachHoehe(x0 + W0 / 2, z0 + D0 / 2) + 0.05, z0 + D0 * (0.25 + rnd() * 0.5)), n: V3(0, 1, 0) });
                for (let i = 0; i < n; i++) { const x = x0 + 4 + rnd() * (W0 - 8), z = z0 + 4 + rnd() * (D0 - 8); if (frei.some(f => x > f[0] - 3 && x < f[2] + 3 && z > f[1] - 3 && z < f[3] + 3) || this.dachHoehe(x, z) > top + 0.1) continue;
                    if (rnd() < 0.5) { bx('lackG', 2.8, 1.4, 2, x, top + 0.7, z); put('gitter', new THREE.BoxGeometry(2.2, 0.08, 1.5).translate(x, top + 1.42, z)); }
                    else { put('metall', cyl(0.8, V3(x, top, z), V3(x, top + 1.6, z), 14)); put('anthrazit', new THREE.CylinderGeometry(1.15, 1.15, 0.25, 14).translate(x, top + 1.7, z)); } } } }
    }
    // ---- Teil 2, T2-3 / Teil 3: Stations-Module außen (Stufen aus dem Stationsbetrieb), alle am stillen Deck – reparierbar ohne hinterherzufliegen ----
    // Gewächshäuser auf dem Garten, Wohnkapseln auf dem Wohnflügel, Batteriekästen auf dem Maschinenraum, Wassertanks auf dem Lager,
    // Reaktor unter dem Maschinenraum, Raffinerie und Lagercontainer auf der Annahme, Triebwerke unter dem Heck; das Strahlungsschild umhüllt den Wohnring.
    ausbau(mod = {}) {
        const key = JSON.stringify(mod); if (key === this.modKey) return; this.modKey = key;
        const G0 = this.modGruppe, M = this.M; this.schildPlatten = 0; G0.clear(); this.ringMod.clear(); this.caps.length = this.capsBasis; this.kaesten.length = this.kaestenBasis; this.leds = []; const MP = this.modPunkte = {};
        const merk = (teil, p, n) => { (MP[teil] = MP[teil] || []).push({ p: p.clone(), n: n.clone() }); };
        const lv = id => mod[id] | 0, up = V3(0, 1, 0), KB = KASTEN, mitte = b => [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2];
        const mesh = (geo, m, p, q, parent = G0) => { const o = new THREE.Mesh(geo, m); if (p) o.position.copy(p); if (q) o.quaternion.copy(q); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
        const glas = this.hydroGlas || (this.hydroGlas = new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x86efac, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.3 }));
        const fenster = this.wohnLicht || (this.wohnLicht = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe6b0, emissiveIntensity: 2.4 }));
        const reaktorGlut = this.reaktorGlut || (this.reaktorGlut = new THREE.MeshStandardMaterial({ color: 0x02060a, emissive: 0x67e8f9, emissiveIntensity: 2.6 }));
        const entlang = t => new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), t), ringQ = t => new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), t);
        const sattel = (p, t, r, len) => { for (const d of [-len * 0.3, len * 0.3]) mesh(new THREE.BoxGeometry(t.x ? 0.6 : r * 1.4, 0.9, t.z ? 0.6 : r * 1.4), M.anthrazit, p.clone().addScaledVector(t, d).add(V3(0, -r - 0.05, 0))); };
        // Hydrokultur: Gewächshäuser mit grün leuchtenden Fensterbändern (auf dem Dach des Gartens)
        { const b = KB.garten, [cx] = mitte(b), n = lv('hydro'), t = V3(1, 0, 0), q = entlang(t);
            for (let i = 0; i < n; i++) { const pz = b[2] + 5 + i * (b[5] - b[2] - 10) / 3, p = V3(cx, this.dachHoehe(cx, pz) + 3.5, pz);
                mesh(new THREE.CylinderGeometry(3, 3, 7.5, 28), M.lack, p, q); sattel(p, t, 3, 7.5); merk('hydro', p.clone().add(V3(0, 3, 0)), up); this.caps.push([p.clone().addScaledVector(t, -3.75), p.clone().addScaledVector(t, 3.75), 3.4]);
                for (const w of [-0.7, 0, 0.7]) { const o = mesh(new THREE.CylinderGeometry(3.05, 3.05, 1.6, 28, 1, true, w + Math.PI * 0.75, 0.55), glas, p, q); o.castShadow = false; }
                for (const d of [-3.8, 3.8]) mesh(new THREE.TorusGeometry(3.05, 0.25, 8, 28), M.anthrazit, p.clone().addScaledVector(t, d), ringQ(t)); } }
        // Wohnmodul: Kapseln mit erleuchteten Fenstern (auf dem Wohnflügel – Übergang zum Aufzug in den Ring)
        { const b = KB.wohnring, [cx, cz] = mitte(b), t = V3(1, 0, 0), q = entlang(t), quer = V3(0, 0, 1);
            for (let i = 0; i < lv('wohn'); i++) { const px = cx + (i % 2 ? 5.2 : -5.2), pz = cz + (i < 2 ? -3.5 : 3.5), p = V3(px, this.dachHoehe(px, pz) + 3.9, pz);
                mesh(new THREE.CylinderGeometry(3.4, 3.4, 8.5, 28), M.rumpf, p, q); sattel(p, t, 3.4, 8.5); merk('wohn', p.clone().add(V3(0, 3.4, 0)), up); this.caps.push([p.clone().addScaledVector(t, -4.25), p.clone().addScaledVector(t, 4.25), 3.8]);
                for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.8, 0.5, 0.12), fenster, p.clone().addScaledVector(t, k * 1.05).addScaledVector(quer, sd * 3.42).add(V3(0, 0.6, 0)), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), quer.clone().multiplyScalar(sd)));
                for (const d of [-4.25, 4.25]) mesh(new THREE.TorusGeometry(3.45, 0.3, 8, 28), M.gelb, p.clone().addScaledVector(t, d), ringQ(t)); } }
        // Batteriebank: Kästen mit grünen Ladeleisten (auf dem Maschinenraum)
        { const b = KB.maschinen, [, cz] = mitte(b);
            for (let i = 0; i < lv('batterie'); i++) { const px = AN[0] + 3.6 + i * 5.4, p = V3(px, this.dachHoehe(px, cz) + 1.7, cz);
                mesh(new THREE.BoxGeometry(4.4, 3.4, 7), M.anthrazit, p); merk('batterie', p.clone().add(V3(0, 1.7, 0)), up); this.caps.push([p.clone().add(V3(0, 0, -3)), p.clone().add(V3(0, 0, 3)), 2.6]);
                for (const d of [-2.2, 0, 2.2]) { const l = mesh(new THREE.BoxGeometry(4.5, 0.25, 0.3), this.ledMat || (this.ledMat = M.gruen.clone()), p.clone().add(V3(0, 0.6, d))); l.castShadow = false; this.leds.push(l); } } }
        // Wasser-Recycler: kugelige Tanks mit blauem Band (auf dem Lager)
        { const b = KB.lager, [, cz] = mitte(b);
            for (let i = 0; i < lv('recycler'); i++) { const px = b[0] + 4.6 + i * 5.3, dh = this.dachHoehe(px, cz), p = V3(px, dh + 3.9, cz);
                mesh(new THREE.SphereGeometry(3, 24, 16), M.lack, p); merk('recycler', p.clone().add(V3(0, 3, 0)), up); mesh(new THREE.TorusGeometry(3.02, 0.35, 8, 32), M.lackB, p, ringQ(V3(0, 1, 0)));
                for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) mesh(cyl(0.18, p.clone().add(V3(dx, -2, dz)), V3(p.x + dx * 1.2, dh, p.z + dz * 1.2), 6), M.anthrazit);
                this.caps.push([p, p.clone().add(V3(0, 0.1, 0)), 3.4]); } }
        // Solarflügel: weitere Flügelpaare außen an den Auslegern
        const extra = [0, 0, 0, 0], UD = { x: KX, y: KY }, ys = (KY[0] + KY[1]) / 2; this.solarPunkte = this.solarBasis.slice();
        for (let i = 0; i < lv('solar'); i++) { const a = i % 4, { x, seite: s, z0 } = STATION.solarausleger[a], y = ys, k = STATION.fluegelJeAusleger + extra[a]++, z = z0 + s * (16 + k * 10);
            for (const sx of [-1, 1]) { const p = uvs(new THREE.BoxGeometry(16, 0.12, 8), 5, 2); p.rotateZ(0.35 * sx); p.translate(x + sx * 9.5, y, z); mesh(p, M.solar); mesh(cyl(0.12, V3(x, y, z), V3(x + sx * 17.5, y, z), 5), M.metall); }
            this.solarPunkte.push({ p: V3(x + 9.5, y + 0.3, z), n: up.clone() }); }
        extra.forEach((n, a) => { if (!n) return; const { x, seite: s, z0 } = STATION.solarausleger[a], y = ys, L0 = 20 + STATION.fluegelJeAusleger * 10, L1 = L0 + n * 10;
            for (const [dy, dx] of [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]]) mesh(cyl(0.16, V3(x + dx, y + dy, z0 + s * L0), V3(x + dx, y + dy, z0 + s * L1), 6), M.anthrazit);
            this.caps.push([V3(x, y, z0 + s * L0), V3(x, y, z0 + s * L1), 2.5]); });
        // Reaktor unter dem Maschinenraum: Druckbehälter mit leuchtenden Ringen, Kühlflächen je Stufe
        if (lv('reaktor')) { const b = KB.maschinen, [x] = mitte(b), y = UD.y[0] - 5.5, z0 = b[2] + 3, z1 = b[5] - 3, zm = (z0 + z1) / 2, n = lv('reaktor');
            mesh(cyl(4, V3(x, y, z0), V3(x, y, z1), 32), M.rumpfD); for (const zz of [z0, z1]) mesh(new THREE.SphereGeometry(4, 24, 12), M.rumpfD, V3(x, y, zz));
            mesh(cyl(1, V3(x, UD.y[0], zm), V3(x, y + 3.5, zm), 12), M.anthrazit);
            for (let i = 0; i < n; i++) { const o = mesh(new THREE.TorusGeometry(4.08, 0.35, 8, 40), reaktorGlut, V3(x, y, zm + (i - (n - 1) / 2) * 4)); o.castShadow = false; }
            for (let i = 0; i < 2 * n; i++) { const sd = i % 2 ? 1 : -1, zz = zm + (Math.floor(i / 2) - (n - 1) / 2) * 5.5; const p = uvs(new THREE.BoxGeometry(12, 0.25, 4.8), 3, 1.2); p.translate(x + sd * 11, y, zz); mesh(p, M.kuehler); mesh(cyl(0.2, V3(x + sd * 4, y, zz), V3(x + sd * 5, y, zz), 6), M.metall); }
            this.caps.push([V3(x, y, z0), V3(x, y, z1), 4.4]); for (const zz of [z0 + 3, zm, z1 - 3]) merk('reaktor', V3(x, y - 4, zz), V3(0, -1, 0)); }
        // Raffinerie: Schmelzofen auf der Annahme, glühende Öffnung, Schlote je Stufe
        if (lv('raffinerie')) { const p = V3(AN[3] - 6, AN[4] + 2.2, 2), glut = this.ofenGlut || (this.ofenGlut = new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 }));
            mesh(new THREE.BoxGeometry(5, 4.4, 7), M.rumpfD, p); const o = mesh(new THREE.BoxGeometry(2.4, 0.3, 4), glut, p.clone().add(V3(0, 2.25, 0))); o.castShadow = false;
            for (let k = 0; k < lv('raffinerie'); k++) mesh(cyl(0.6, p.clone().add(V3(0, 2.2, -2.5 + k * 2.5)), p.clone().add(V3(0, 5.5, -2.5 + k * 2.5)), 12), M.anthrazit);
            this.caps.push([p.clone().add(V3(0, 0, -3)), p.clone().add(V3(0, 0, 3)), 3.2]); }
        // Strahlungsschild (T2-6): bleigraue Schalen um die Außenseite des Wohnrings, je Stufe mehr, mit gelben Rändern; frei bleiben Speichen und Krankenstation
        if (lv('schild')) { const frei = [...STATION.speichen, STATION.krankenstation], m4 = new THREE.Matrix4(), bogen = [-0.58 * Math.PI, 1.16 * Math.PI], schalen = [], raender = [];
            if (!this.schildM) { this.schildM = M.anthrazit.clone(); this.schildM.color.setHex(0x646c76); this.schildM.side = THREE.DoubleSide; this.schildRand = M.gelb.clone(); this.schildRand.side = THREE.DoubleSide; }
            const stellen = []; for (let k = 0; k < 120; k++) { const gr = k * 3 + 1.5; if (frei.every(f => Math.abs(((gr - f + 540) % 360) - 180) > 8)) stellen.push(gr); }
            const n = Math.min(stellen.length, [0, 30, 60, 96][lv('schild')]), schritt = stellen.length / n; this.schildPlatten = n;
            for (let i = 0; i < n; i++) { const a = stellen[Math.floor(i * schritt)] * Math.PI / 180, nn = V3(0, Math.sin(a), Math.cos(a)), t = V3(0, Math.cos(a), -Math.sin(a)), p = nn.clone().multiplyScalar(RR);
                m4.makeBasis(V3(0, 0, 0).crossVectors(t, nn), t, nn).setPosition(p); schalen.push(prep(new THREE.CylinderGeometry(RT + 0.45, RT + 0.45, 5.4, 20, 1, true, ...bogen).applyMatrix4(m4)));
                for (const d of [-2.6, 2.6]) raender.push(prep(new THREE.CylinderGeometry(RT + 0.55, RT + 0.55, 0.32, 20, 1, true, ...bogen).applyMatrix4(m4.clone().setPosition(p.clone().addScaledVector(t, d))))); }
            mesh(mergeGeometries(schalen, false), this.schildM, null, null, this.ringMod); mesh(mergeGeometries(raender, false), this.schildRand, null, null, this.ringMod); }
        // Antrieb: Ionentriebwerke unter dem Heck (je Stufe größer, ab Stufe 2 vier Düsen), Düsen zeigen nach hinten (−x)
        if (lv('antrieb')) { const n = lv('antrieb'), gr = 1.7 + n * 0.3, xa = UD.x[0] + 18, xb = UD.x[0] + 2, blau = this.ionGlut || (this.ionGlut = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x60a5fa, emissiveIntensity: 3 }));
            const zs = n >= 2 ? [-48, -18, 18, 48] : [-30, 30], y = UD.y[0] - 1.6 - gr;
            mesh(cyl(1.1, V3(xa + 4, UD.y[0] - 0.6, zs[0]), V3(xa + 4, UD.y[0] - 0.6, zs[zs.length - 1]), 10), M.rumpfD);
            for (const z of zs) { mesh(cyl(gr, V3(xa, y, z), V3(xb, y, z), 24), M.anthrazit); mesh(along(new THREE.CylinderGeometry(gr * 1.25, gr * 0.85, 1, 24, 1, true), V3(xb, y, z), V3(xb - 3.5, y, z)), M.metall);
                const glut = mesh(new THREE.CircleGeometry(gr * 1.05, 24), blau, V3(xb - 3.3, y, z), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(-1, 0, 0))); glut.castShadow = false;
                for (const x of [xa - 3, xb + 3]) mesh(cyl(0.45, V3(x, UD.y[0], z), V3(x, y + gr * 0.8, z), 8), M.anthrazit);
                this.caps.push([V3(xa, y, z), V3(xb - 3.5, y, z), gr * 1.3]); } }
        // Lagermodul: Container-Gestell auf der Annahme (je Stufe 2 × 2 Container)
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss];
        for (let i = 0; i < lv('lager'); i++) { const z = AN[2] + 4 + i * 7.2, x = AN[0] + 9; mesh(new THREE.BoxGeometry(11, 0.6, 6.8), M.anthrazit, V3(x, AN[4] + 0.3, z));
            for (let c = 0; c < 4; c++) { const geo = uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2), 2.4, 1); mesh(geo, CC[(i + c) % 4], V3(x - 2.4 + (c % 2) * 4.8, AN[4] + 1.9 + Math.floor(c / 2) * 2.65, z)); }
            this.caps.push([V3(x, AN[4] + 3, z - 3), V3(x, AN[4] + 3, z + 3), 5.5]); }
        G0.updateMatrixWorld(true);
    }
    // Ring drehen (Winkel in rad) und die mitdrehenden Hindernisse nachführen
    drehen(w) {
        this.winkel = w; this.ring.rotation.x = w; const q = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), w), o = V3(RX, RY, 0);
        this.dynCaps = this.speichenBasis.map(([a, b, r]) => [a.clone().applyQuaternion(q).add(o), b.clone().applyQuaternion(q).add(o), r]);
        this.kabinen.forEach(k => { const s = 0.5 + 0.5 * Math.sin(this.t * 0.11 + k.ph); k.m.position.copy(k.A).lerp(k.B, 0.04 + s * 0.9); });
    }
    update(dt, state) {
        this.t += dt; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.drehen((this.t * DREHUNG) % (Math.PI * 2));
        this.portRings.forEach((r, k) => { r.material.emissiveIntensity = 0.9 + (0.5 + 0.5 * Math.sin(this.t * 3 + k)) * 0.9; });
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.hangarField.material.emissiveIntensity = 0.45 + pulse * 0.3;
        if (state.betrieb) this.ausbau(state.betrieb.mod || {}); if (this.ledMat) this.ledMat.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(this.t * 1.6));
        this.doorOpen += (this.doorWant - this.doorOpen) * Math.min(1, dt * 3); this.doorL.position.x = AXM - 1.15 - this.doorOpen * 2.2; this.doorR.position.x = AXM + 1.15 + this.doorOpen * 2.2;
        this.alLight.material.emissive.setHex(this.doorWant ? 0xfacc15 : 0x4ade80);
    }
    // Teil 2 (T2-5): wo ein Schaden sitzt → { p, n } in Weltkoordinaten (alles am stillen Deck)
    schadenPunkt(sc) {
        const L = (this.modPunkte || {})[sc.teil]; let e;
        if (L && L.length) e = L[sc.i % L.length];
        else if (sc.teil === 'solar') e = this.solarPunkte[sc.s % this.solarPunkte.length];
        else e = this.rumpfPunkte[sc.s % this.rumpfPunkte.length];
        return { p: this.group.localToWorld(e.p.clone()), n: e.n.clone().applyQuaternion(this.group.quaternion) };
    }
    // Hindernisse in Stationskoordinaten: Kästen (Räume, Annahme, Technikdeck), Kapseln, Speichen (drehen mit), Wohnring und Drehlager (Ringe um die x-Achse)
    _ringe(p, q, pad) {
        let best = null; const dy = p.y - RY, rr = Math.hypot(dy, p.z) || 1e-4;
        for (const [x, R, r] of [[RX, RR, RT], [RX - LV, RC, RCT], [RX + LV, RC, RCT]]) { q.set(x, RY + dy / rr * R, p.z / rr * R); const d = p.distanceTo(q); if (d < r + pad && (!best || d - r < best.d - best.r)) best = { d, r, x: q.x, y: q.y, z: q.z }; }
        return best;
    }
    trifft(origin, dir, range) {
        const o = this.group.worldToLocal(origin.clone()), d = dir.clone().applyQuaternion(ROT.clone().invert()), p = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), caps = this.caps.concat(this.dynCaps);
        for (let t = 0; t <= range; t += 0.4) { p.copy(o).addScaledVector(d, t);
            for (const b of this.kaesten) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return this.group.localToWorld(p.clone());
            for (const [a, b, r] of caps) { ab.subVectors(b, a); ap.subVectors(p, a); const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, k); if (p.distanceTo(q) < r) return this.group.localToWorld(p.clone()); }
            if (this._ringe(p, q, 0)) return this.group.localToWorld(p.clone()); }
        return null;
    }
    collide(p, vel, pad = 0) {
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const b of this.kaesten) { const tiefe = [lp.x - b[0] + pad, b[3] + pad - lp.x, lp.y - b[1] + pad, b[4] + pad - lp.y, lp.z - b[2] + pad, b[5] + pad - lp.z]; if (Math.min(...tiefe) <= 0) continue;
            const i = tiefe.indexOf(Math.min(...tiefe)); n.set(0, 0, 0).setComponent(i >> 1, i & 1 ? 1 : -1); push(n, tiefe[i]); }
        for (const [a, b, r] of this.caps.concat(this.dynCaps)) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r + pad && d > 1e-4) push(n.multiplyScalar(1 / d), r + pad - d); }
        const rg = this._ringe(lp, q, pad); if (rg && rg.d > 1e-4) { n.set(lp.x - rg.x, lp.y - rg.y, lp.z - rg.z).multiplyScalar(1 / rg.d); push(n, rg.r + pad - rg.d); }
        if (hit) { p.copy(this.group.localToWorld(lp)); vel.copy(lv.applyQuaternion(ROT)); }
    }
    nearestPort(p) { let best = PORTS[0], bd = Infinity; for (const q of PORTS) { const d = p.distanceToSquared(q); if (d < bd) { bd = d; best = q; } } return best; }
    inRecycler(p) { return PORTS.some(q => p.distanceTo(q) < 5.2); }
    atAirlock(p) { return p.distanceTo(AIRLOCK) < 9; }
    // Ladefeld: an der Schleuse und den Abgabeports lädt der Anzug-Akku
    imLadefeld(p) { return p.distanceTo(AIRLOCK) < 45 || PORTS.some(q => p.distanceTo(q) < 30); }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 6; }
}
function teil(st, art, id = art) { st.teile.push({ art, id }); }
