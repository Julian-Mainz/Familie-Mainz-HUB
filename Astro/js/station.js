// Astro räumt auf – Wertstoffhof „Depot-01“, Teil 3: die Außenhülle aus dem Grundriss (T3-4), seit T3-9 nach Julians Vorlage.
// Jeder Raum bekommt außen eine Hülle genau um seine Wände; Fenster sind echte Öffnungen an denselben Stellen wie drinnen (von außen sieht man hinein).
// Teil 7: Um die Räume steht ein Turm mit senkrechter Achse (turmhuelle.js), fünf Decks übereinander: Oberdeck, Hauptdeck, Wohndeck, Betriebsdeck, Luxx-Deck.
// Vom Hauptdeck gehen vier kurze Streben mit Lounges zu acht Landepads, die ein Tragring von unten hält. Unten auf der Südseite sitzen die vier Abgabeports,
// daneben der Schriftzug; in der Achse der Antrieb, darüber vier Ausleger mit Solarflügeln, oben auf dem Dach Kräne, Container und Antenne.
// Eigene Koordinaten = Stationskoordinaten von innen, nur verschoben (Mitte des Hubs im Ursprung): +X zeigt zum Schrottfeld (Strebe D), +Z nach Norden (Strebe A).
import * as THREE from '../three.module.min.js';
import { flaeche } from './kern/oberflaeche.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { tiefenRang, uvEntzerren } from './kern/flaechen.js';
import { ladeModell } from './kern/asset.js';
import { prep } from './models.js';
import { STATION, DECK, HUELLE, LANDEPADS, HALLE, ZYLINDER, innenNachAussen, aussenNachInnen } from './daten/station.js';
import { PLATTE } from './aussenhuelle.js';
import { turmHaut, luxxFront, schriftband, BAND, sortierring, antrieb, lichtTurm, schildRing, imTurm, turmPunkt, PROFIL, FENSTERFRONT, KOERPER } from './turmhuelle.js';
import { panoramaSchacht, PanoramaKabine } from './panorama.js';
import { dachTechnik } from './dach.js';
import { servicePlaetze } from './padplatz.js';
import { ohneKaesten } from './kern/schneiden.js';
import { anbauHaut, TAFEL, KENNUNG } from './anbauten.js';
import { RAEUME, fensterWelt, weltBox, TUEREN, lage } from './daten/raeume.js';

const ANG = 0.35;
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ANG);     // lokal +X → Richtung Schrottfeld
const L2W = v => v.clone().applyQuaternion(ROT);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const KASTEN = Object.fromEntries(HUELLE.map(h => [h.id, h.box])), INNEN = Object.fromEntries(HUELLE.map(h => [h.id, h.innen]));
export const stationsPunkt = (x, y, z) => L2W(V3(x, y, z));
export const innenPunkt = (x, y, z) => L2W(V3(...innenNachAussen(x, y, z)));
// Innenkoordinaten → Welt (für das gemeinsame Zeichnen von innen und außen)
export const INNEN_DREHUNG = ROT.clone(), INNEN_WINKEL = -ANG;                                   // Drehung innen → Welt (um die Hochachse)
export const INNEN_MATRIX = new THREE.Matrix4().makeRotationFromQuaternion(ROT).multiply(new THREE.Matrix4().makeTranslation(-DECK.mitte[0], 0, -DECK.mitte[1]));
const RAD = Math.PI / 180, pol = (r, w, y) => V3(r * Math.cos(w * RAD), y, r * Math.sin(w * RAD));   // Punkt um die Hochachse: Radius, Winkel in Grad (0 = Osten, 90 = Norden), Höhe
const SI = INNEN.schleuse, AXM = (SI[0] + SI[3]) / 2, AZ = -34.2, AZ0 = KASTEN.schleuse[2];   // äußere Schleusentür: am Ende eines kurzen Tunnels durch die Turmhülle
const PORT_R = 50, PS = HALLE.portR;                                                             // Abgabeports auf der Südseite des Luxx-Decks, w = Winkel um die Hochachse
export const PORTS = HALLE.winkel.map(w => L2W(V3((PORT_R + 3.2) * Math.cos(w * Math.PI / 180), HALLE.portY, (PORT_R + 3.2) * Math.sin(w * Math.PI / 180))));
export const REC_POS = PORTS[1];                                                              // (für alte Aufrufe)
export const AIRLOCK = L2W(V3(AXM, 2, AZ - 3.1));                                               // vor der äußeren Schleusentür
export const AIRLOCK_AUS = L2W(V3(0, 0, -1));                                                   // Blickrichtung aus der Schleuse
export const SPAWN = L2W(V3(58, 14, -66));
export const GATE_POS = L2W(V3(58, 30, -62));
const PC2 = LANDEPADS.find(p => p.id === 'C2'), PB1 = LANDEPADS.find(p => p.id === 'B1');
export const DOCK = L2W(V3(PC2.mitte[0], 10, PC2.mitte[1]));                                    // über Pad C2 (eigenes Schiff, Drohnen)
export const DOCK_AUS = L2W(V3(-1, 0, 0));                                                      // vom Pad weg (nach Westen)
export const FRACHT_DOCK = L2W(V3(PB1.mitte[0], 6, PB1.mitte[1]));                             // der Versorgungsfrachter landet auf Pad B1
export const FRACHT_AUS = L2W(V3(-0.7, 0.35, -0.7).normalize());
export const EINSCHLAG = L2W(V3(-20, 22, -6));                                                  // Ziel trudelnder Satelliten (über dem Hub)

function stencil(lines, w, h, color = '#1e293b', bg = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(([t, size, y]) => { x.font = `700 ${size}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; x.fillText(t, w / 2, h * y); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const glowDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(c); return t; }; })();
// Glas von weitem: dunkel getönt, unten warmes Licht aus dem Raum, oben Spiegelung
const glasTex = (() => { const t = {}; return (glut = false) => { if (t[glut]) return t[glut]; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    if (glut) { g.addColorStop(0, 'rgba(40,30,20,1)'); g.addColorStop(0.55, 'rgba(120,88,52,1)'); g.addColorStop(1, 'rgba(255,205,140,1)'); } else { g.addColorStop(0, '#3a4656'); g.addColorStop(0.35, '#121a24'); g.addColorStop(1, '#0b1118'); }
    x.fillStyle = g; x.fillRect(0, 0, 64, 128); if (!glut) { x.fillStyle = 'rgba(180,200,225,.18)'; x.beginPath(); x.moveTo(8, 0); x.lineTo(26, 0); x.lineTo(4, 128); x.lineTo(-14, 128); x.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return (t[glut] = tx); }; })();
// Oberfläche eines Landepads: Plattenraster, Warnrand, Kreis, Hubplattform (ASOP) und die Kennung groß
function padTex(id, klein) {
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2;
    x.fillStyle = '#30353b'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; for (let i = 0; i <= N; i += N / 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, N); x.moveTo(0, i); x.lineTo(N, i); x.stroke(); }
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${i % 3 ? 0 : 255},${i % 3 ? 0 : 255},${i % 3 ? 0 : 255},${0.03 + (i % 7) * 0.006})`; x.fillRect((i * 397) % N, (i * 911) % N, 6 + (i % 11) * 5, 2 + (i % 5)); }
    const r = N * 0.06; x.save(); x.beginPath(); x.rect(0, 0, N, N); x.rect(r, r, N - 2 * r, N - 2 * r); x.clip('evenodd'); for (let i = -N; i < 2 * N; i += 56) { x.fillStyle = (i / 56) % 2 ? '#e3a21a' : '#1b1d20'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 28, 0); x.lineTo(i + 28 - N, N); x.lineTo(i - N, N); x.fill(); } x.restore();
    x.strokeStyle = 'rgba(235,238,240,.85)'; x.lineWidth = 10; x.beginPath(); x.arc(m, m, N * 0.36, 0, Math.PI * 2); x.stroke();
    x.setLineDash([26, 18]); x.strokeStyle = '#e3a21a'; x.lineWidth = 9; const h = N * (klein ? 0.2 : 0.16); x.strokeRect(m - h, m - h, 2 * h, 2 * h); x.setLineDash([]);
    x.fillStyle = 'rgba(235,238,240,.9)'; x.font = `700 ${N * 0.13}px "Bahnschrift", "Arial Narrow", Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(id, m, N * 0.16 + r * 0.4);
    x.font = `700 ${N * 0.035}px "Bahnschrift", Arial`; x.fillText('ASOP · DEPOT-01', m, N * 0.84 - r * 0.4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function along(geo, a, b) { const d = b.clone().sub(a), l = d.length(); geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, l, 1))); return geo; }
function cyl(r, a, b, seg = 24, open = false) { return along(new THREE.CylinderGeometry(r, r, 1, seg, 1, open), a, b); }
// Rückseite einer Fläche: umgekehrte Dreiecke, Normalen nach innen
function innenSeite(g0) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U].filter(Boolean)) { const k = A.itemSize; for (let c = 0; c < k; c++) { const t = A.array[(i + 1) * k + c]; A.array[(i + 1) * k + c] = A.array[(i + 2) * k + c]; A.array[(i + 2) * k + c] = t; } }
    if (N) for (let i = 0; i < N.array.length; i++) N.array[i] = -N.array[i]; return g; }
function uvs(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
// Quader mit Texturgröße je Seite (t Meter je Kachel)
function kiste(w, h, d, t = 6) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / t, uv.getY(k) * dims[f][1] / t); } return g; }
const kastenGeo = (b, t) => kiste(b[3] - b[0], b[4] - b[1], b[5] - b[2], t).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
// Hüllblock: Vieleck (x/z) senkrecht ausgezogen von y0 bis y1, Kanten um „fase“ abgeschrägt; aus > 0 schiebt die Wand nach außen (Gurtbänder)
function rumpfGeo(poly, y0, y1, fase, aus = 0) { const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.05, y1 - y0 - 2 * fase), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelOffset: aus - fase, bevelSegments: 1, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y0 + fase, 0); return uvs(geo, 1 / 6, 1 / 6); }
const rechteck = (x0, z0, x1, z1, e = 0) => [[x0 + e, z0], [x1 - e, z0], [x1, z0 + e], [x1, z1 - e], [x1 - e, z1], [x0 + e, z1], [x0, z1 - e], [x0, z0 + e]];   // Rechteck mit abgeschrägten Ecken
// fester Zufall je Name (gleiche Station bei jedem Start)
function zufall(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
// Rechteck [a0, a1] × [b0, b1] ohne Löcher (Rechtecke) → volle Stücke [a0, a1, b0, b1]
function ohneLoecher(a0, a1, b0, b1, loecher) {
    const L = loecher.map(([p0, p1, q0, q1]) => [Math.max(a0, p0), Math.min(a1, p1), Math.max(b0, q0), Math.min(b1, q1)]).filter(([p0, p1, q0, q1]) => p1 - p0 > 1e-3 && q1 - q0 > 1e-3);
    if (!L.length) return [[a0, a1, b0, b1]];
    const xs = [...new Set([a0, a1, ...L.flatMap(l => [l[0], l[1]])])].sort((p, q) => p - q), ys = [...new Set([b0, b1, ...L.flatMap(l => [l[2], l[3]])])].sort((p, q) => p - q), reihen = [];
    for (let j = 0; j < ys.length - 1; j++) { let s = null; const cy = (ys[j] + ys[j + 1]) / 2, r = [];
        for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, voll = !L.some(l => cx > l[0] && cx < l[1] && cy > l[2] && cy < l[3]);
            if (voll && s === null) s = xs[i]; if (!voll && s !== null) { r.push([s, xs[i]]); s = null; } }
        if (s !== null) r.push([s, xs[xs.length - 1]]); reihen.push(r.map(([p, q]) => [p, q, ys[j], ys[j + 1]])); }
    const out = []; for (const r of reihen) for (const st of r) { const o = out.find(x => Math.abs(x[0] - st[0]) < 1e-6 && Math.abs(x[1] - st[1]) < 1e-6 && Math.abs(x[3] - st[2]) < 1e-6); if (o) o[3] = st[3]; else out.push(st); }
    return out;
}
// Überschneidung zweier Kästen [x0, y0, z0, x1, y1, z1] (oder null)
const schnitt = (a, b) => { const r = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3]), Math.min(a[4], b[4]), Math.min(a[5], b[5])]; return r[3] - r[0] > 1e-3 && r[4] - r[1] > 1e-3 && r[5] - r[2] > 1e-3 ? r : null; };
// Treppenschächte (Deckenloch → Etage darüber): dort darf außen nichts stehen, sonst sieht man es von der Treppe aus
const SCHAECHTE = Object.values(RAEUME).filter(r => r.deckenloch && !r.entfernt).map(r => { const [x0, z0, x1, z1] = r.deckenloch, a = innenNachAussen(x0, 0, z0), b = innenNachAussen(x1, 0, z1); return [a[0], -0.1, a[2], b[0], 6.7, b[2]]; });
const imInnern = (x, y, z, ohne) => HUELLE.some(h => h.id !== ohne && x > h.innen[0] && x < h.innen[3] && y > h.innen[1] && y < h.innen[4] && z > h.innen[2] && z < h.innen[5]);
const FENSTER = fensterWelt().map(f => { const d = f.achse === 'z' ? DECK.mitte[0] : DECK.mitte[1], e = f.achse === 'z' ? DECK.mitte[1] : DECK.mitte[0]; return { ...f, von: f.von - d, bis: f.bis - d, at: f.at - e }; });

// Pad-Türflügel aus gefärbten Kästen [Farbe, Breite, Höhe, Dicke, u, y, leuchtet]. Alle beginnen bei ab und wachsen in Richtung hin (1 = nach draußen). u läuft entlang der Wand, sd = Seite (-1, 1), die Mittelfuge liegt bei -sd
const fluegelTeile = (L, ab, hin, drehung) => { const N = L.map(([farbe, b, h, d, u, y, leuchtet = 0]) => { const g = new THREE.BoxGeometry(b, h, d).translate(u, y, ab + hin * d / 2).toNonIndexed(), c = new THREE.Color(farbe), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); const P = g.attributes.position, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = leuchtet ? 0.9 : 0.1; uv[i * 2 + 1] = P.getY(i) / 3.1 + 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }); return mergeGeometries(N, false).rotateY(drehung); };
const WARN = (b, u, y, h, d) => Array.from({ length: 6 }, (_, i) => [i % 2 ? 0x1a1f25 : 0xe08a2b, b / 6, h, d, u + (i - 2.5) * b / 6, y]);
// Innenseite: feste Farben, weil das Licht der Räume die Außenhülle nicht erreicht. Nur sichtbar, wenn Astro in der Nähe ist (interior.js)
let tuerInnenM = null, tuerAussenM = null;
function tuerInnen(ax, n, sd) {
    sd *= ax === 'x' ? -n : n;                                                // beim Drehen in die Wand tauschen links und rechts
    const g = fluegelTeile([[0x2b333c, 1.52, 3.1, 0.02, 0, 0], [0x8d99a5, 1.3, 1.1, 0.05, 0, 0.88], [0x5d6975, 1.3, 0.5, 0.05, 0, 0.02], [0x46515c, 1.3, 1.0, 0.05, 0, -0.8], [0xe08a2b, 1.3, 0.07, 0.056, 0, 0.3], [0x7ff2de, 0.03, 2.7, 0.056, -sd * 0.71, 0], ...WARN(1.3, 0, -1.38, 0.12, 0.056)], -0.08, -1, ax === 'x' ? (n > 0 ? Math.PI / 2 : -Math.PI / 2) : (n > 0 ? 0 : Math.PI));
    { const N = g.attributes.normal, C = g.attributes.color; for (let i = 0; i < N.count; i++) { const k = N.getY(i) > 0.5 ? 1.25 : N.getY(i) < -0.5 ? 0.45 : Math.abs(ax === 'x' ? N.getZ(i) : N.getX(i)) > 0.5 ? 0.7 : 1; C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } }
    const m = new THREE.Mesh(g, tuerInnenM || (tuerInnenM = new THREE.MeshBasicMaterial({ vertexColors: true }))); m.name = 'tuer-innen'; m.visible = false; return m;
}
// Außenseite: dunkler Rahmen, helle Platten mit Fugen, Riegel, Lichtlinie an der Mittelfuge, Warnstreifen unten. Ein Zeichenaufruf je Flügel, das Leuchten kommt über eine Textur aus zwei Punkten
function tuerAussen(ax, n, sd) {
    if (!tuerAussenM) { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]), 2, 1); t.needsUpdate = true; tuerAussenM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3, envMapIntensity: 0.7, emissive: 0x2dd4bf, emissiveMap: t, emissiveIntensity: 1.8 });
        // die Leuchte über der Tür: oben hell, nach unten schwächer (auch auf der Schattenseite der Station)
        tuerAussenM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.92, 0.8) * mix(0.03, 0.26, vEmissiveMapUv.y * vEmissiveMapUv.y);'); }; }
    const seite = sd * (ax === 'x' ? -n : n), zu = u => -seite * u;                                                  // positive Werte liegen zur Mittelfuge hin
    return new THREE.Mesh(fluegelTeile([[0x2a3038, 1.52, 3.1, 0.14, 0, 0], [0x9aa2ab, 1.12, 0.92, 0.19, zu(-0.1), 0.94], [0x9aa2ab, 0.74, 0.78, 0.19, zu(-0.29), 0.03], [0x59636f, 0.32, 0.78, 0.18, zu(0.3), 0.03], [0x6b747e, 1.12, 0.6, 0.19, zu(-0.1), -0.72], [0xd9691e, 1.12, 0.05, 0.195, zu(-0.1), 0.45],
        [0x3a424c, 0.2, 0.5, 0.21, zu(0.3), 0.03], [0xc3c9cf, 0.07, 0.34, 0.25, zu(0.3), 0.03], [0x3a424c, 1.12, 0.03, 0.2, zu(-0.1), 1.2], [0x3a424c, 1.12, 0.03, 0.2, zu(-0.1), 1.08], [0x1d2228, 0.1, 2.9, 0.17, zu(0.7), 0], [0x021416, 0.035, 2.7, 0.185, zu(0.7), 0, 1], ...WARN(1.12, zu(-0.1), -1.25, 0.2, 0.19)],
        -0.07, 1, ax === 'x' ? (n > 0 ? Math.PI / 2 : -Math.PI / 2) : (n > 0 ? 0 : Math.PI)), tuerAussenM);
}

export class Station {
    constructor(scene, quality) {
        this.scene = scene; const g = this.group = new THREE.Group(); g.quaternion.copy(ROT); scene.add(g);
        this.caps = []; this.kaesten = []; this.kloetze = []; this.teile = []; this.huelle = HUELLE; this.rumpfPunkte = []; this.solarBasis = []; this.wandStuecke = {}; this.fensterMesh = {}; this.padTueren = {}; this.padWarn = {};
        const teil = (art, id = art) => this.teile.push({ art, id });            // Bauteil-Liste (Prüfung gegen den Bauplan)
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('mli', { repeat: 1, ao: true, color: 0xe2e5e8, env: 0.7 }),
            lackG: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }), lackO: pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }), lackB: pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }), paneel: pbr('paneel', { repeat: 1, ao: true, color: 0xc9ccc6, env: 0.8 }), gitter: pbr('gitter', { repeat: 1, color: 0x7a8088, env: 0.7 }),
            glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x8fb0e0, emissiveIntensity: 0.5, envMapIntensity: 1.5 }),
            innen: new THREE.MeshStandardMaterial({ color: 0x353b42, metalness: 0.4, roughness: 0.7 }),
            gruen: new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), weisslicht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 1.9 }),
            lager: new THREE.MeshStandardMaterial({ color: 0x02121a, emissive: 0x38bdf8, emissiveIntensity: 2.2 }), rot: new THREE.MeshStandardMaterial({ color: 0x1a0505, emissive: 0xef4444, emissiveIntensity: 2.5 }),
            bernstein: new THREE.MeshStandardMaterial({ color: 0x1a1005, emissive: 0xf59e0b, emissiveIntensity: 2.6 }), padRing: new THREE.MeshStandardMaterial({ color: 0x021416, emissive: 0x2dd4bf, emissiveIntensity: 2.2 }),
            schlund: new THREE.MeshStandardMaterial({ color: 0x050302, emissive: 0xff7a1a, emissiveIntensity: 0.08, roughness: 0.9 }),
        };
        { const glatt = (color, roughness, metalness) => flaeche(metalness > 0.4 ? 'haut_depotmetall' : 'haut_depot', { color, roughness, metalness, env: 0.7, vertexColors: false }); M.hautHell = glatt(0x949ba3, 0.72, 0.15); M.hautMittel = glatt(0x6b747e, 0.66, 0.25); M.rumpfZ = glatt(0x272d34, 0.5, 0.5); M.spant = glatt(0x3a424c, 0.4, 0.6); M.signal = glatt(0xd9691e, 0.45, 0.15); M.rumpf = glatt(0x9097a0, 0.72, 0.15); M.rumpfD = glatt(0x5f6872, 0.72, 0.2); }   // T5-1/T5-2: glatte Außenhaut statt Fliesentextur; seit 1.65.1 matter, sonst blendet der Sonnenglanz auf Pad-Rand und Wänden
         M.zylInnen = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });   // Innenseite des Zylinders dunkel: durch Spalten zwischen den Räumen sieht man nur Schwarz wie früher
        // T4-5: die beiden folgenden Materialien standen bis 1.40 versehentlich im Kommentar oben (Teile in rumpfD waren dadurch weiß und unbeleuchtet)
        M.fensterZ = new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xffd9a0, emissiveIntensity: 0.95, roughness: 0.3, metalness: 0.4 });
        M.gelb = pbr('lack', { repeat: 2, ao: true, color: 0xeaa81b, env: 0.8 }); M.anthrazit = pbr('metall', { repeat: 2, color: 0x2b3036, env: 0.9 });
        M.cBlau = pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }); M.cOrange = pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }); M.cGrau = pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }); M.cWeiss = pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 });
        M.gruen.emissive.setHex(0x00ff66);
        // Fenster: von weitem leuchtend (Glas mit Licht dahinter), von nahem durchsichtig (dahinter wird der Raum mitgezeichnet)
        this.glasLeucht = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, map: glasTex(), metalness: 0.6, roughness: 0.08, emissive: 0xffffff, emissiveMap: glasTex(true), emissiveIntensity: 0.9, envMapIntensity: 0.9 });
        this.glasDurch = new THREE.MeshStandardMaterial({ color: 0xa8c4dc, metalness: 0.3, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, envMapIntensity: 1.4 });
        for (const [k, m] of Object.entries(M)) tiefenRang(m, k, true);              // feste Reihenfolge für Flächen in derselben Ebene (kein Flackern)
        const byMat = {}; let ersatzArt = null; const ersatzMat = {}, ersatzPlatz = {};       // T4-5: Teile, die später ein Modell aus der Werkstatt ersetzt, kommen in eigene Gruppen
        const put = (k, geo) => { const z = ersatzArt ? (ersatzMat[ersatzArt] = ersatzMat[ersatzArt] || {}) : byMat; (z[k] = z[k] || []).push(prep(geo)); };
        const platz = (art, m) => (ersatzPlatz[art] = ersatzPlatz[art] || []).push(m);
        const own = (geo, m, cast = true, parent = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
        const bx = (k, w, h, d, x, y, z, ry = 0) => { const geo = kiste(w, h, d, 4); if (ry) geo.rotateY(ry); geo.translate(x, y, z); put(k, geo); return geo; };
        const bb = (k, b, t = 6) => put(k, kastenGeo(b, t));
        const rod = (k, a, b, r = 0.3, seg = 8) => put(k, cyl(r, a, b, seg));
        // Gitterträger zwischen zwei Punkten (vier Holme, Querstreben, Diagonalen)
        const truss = (a, b, w = 2.4, k = 'anthrazit', r = 0.22) => {
            const d = b.clone().sub(a), L = d.length(), dir = d.clone().normalize(), up = Math.abs(dir.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(w / 2), s2 = new THREE.Vector3().crossVectors(dir, s1).normalize().multiplyScalar(w / 2);
            const C = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
            C.forEach(c => rod(k, a.clone().add(c), b.clone().add(c), r, 6));
            const n = Math.max(1, Math.round(L / (w * 1.4)));
            for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(dir, L * i / n); for (let j = 0; j < 4; j++) { rod(k, p.clone().add(C[j]), p.clone().add(C[(j + 1) % 4]), r * 0.7, 5); if (i < n) rod(k, p.clone().add(C[j]), p.clone().addScaledVector(dir, L / n).add(C[(j + 1) % 4]), r * 0.55, 5); } }
        };
        const navs = [], floods = [], VOLL = (k, b) => { bb(k, b); this.kaesten.push(b); };
        const glasStuecke = {}, glas = (rid, geo) => (glasStuecke[rid] = glasStuecke[rid] || []).push(prep(geo));

        // ---- Hülle je Raum: Boden- und Dachplatte, Wände mit echten Fensteröffnungen; nichts ragt in einen anderen Raum hinein ----
        const W = DECK.wand, EPS = 0.05;
        const frei5 = q => [q[0] - EPS, q[1] - EPS, q[2] - EPS, q[3] + EPS, q[4] + EPS, q[5] + EPS];   // Nachbarräume mit 5 cm Luft aussparen: sonst liegt die Hülle genau in deren Boden und Wand und schimmert durch
        for (const h of HUELLE) {
            const [X0, Y0, Z0, X1, Y1, Z1] = h.box, [ix0, iy0, iz0, ix1, iy1, iz1] = h.innen, mat = 'rumpfZ', art = h.art === 'raum' ? 'hub' : h.art, vst = imTurm(h.box);   // vst = im Turm versteckt (ohne Außenschmuck)
            if (art !== 'hub' || !this.teile.some(t => t.art === 'hub')) teil(art, art === 'hub' ? 'hub' : h.id);
            this.kaesten.push(h.box.slice());
            // Boden- und Dachplatte: nur über dem eigenen Raum (darüber/darunter liegende Räume ausgespart), Atrium mit Glasdach
            const OL = h.id === 'atrium' && RAEUME.atrium.oberlicht ? (() => { const [a, b, c, d] = weltBox('atrium'), o = RAEUME.atrium.oberlicht, dz = b - RAEUME.atrium.grundriss[1], dx = a - RAEUME.atrium.grundriss[0], p = innenNachAussen(o[0] + dx, 0, o[1] + dz), q = innenNachAussen(o[2] + dx, 0, o[3] + dz); return [p[0], q[0], p[2], q[2]]; })() : null;
            for (const [y0, y1, dach] of [[Y0, iy0 - EPS, false], [iy1 + EPS, Y1, true]]) {
                const loecher = HUELLE.filter(o => o !== h).map(o => frei5(o.innen)).concat(SCHAECHTE).map(b => schnitt([ix0, y0, iz0, ix1, y1, iz1], b)).filter(Boolean).map(s => [s[0], s[3], s[2], s[5]]);
                if (dach && OL) loecher.push(OL);
                // Vertiefte Mitte (Atrium): die Bodenplatte bleibt darunter, sonst deckt sie die Stufen der Grube schwarz zu
                const gr = !dach && RAEUME[h.id].grube; if (gr) { const [bx, , bz] = innenNachAussen(gr.mitte[0] + lage(h.id).dx, 0, gr.mitte[1] + lage(h.id).dz), r = gr.stufen[0][0], tief = gr.stufen[gr.stufen.length - 1][1];
                    loecher.push([bx - r, bx + r, bz - r, bz + r]); bb(mat, [bx - r, y0, bz - r, bx + r, iy0 + tief - EPS, bz + r], 6); }
                for (const [a0, a1, b0, b1] of ohneLoecher(ix0, ix1, iz0, iz1, loecher)) bb(mat, [a0, y0, b0, a1, y1, b1], 6);
            }
            if (OL) { teil('oberlicht'); const [a0, a1, b0, b1] = OL, y = iy1 + 0.6; glas('atrium', new THREE.PlaneGeometry(a1 - a0, b1 - b0).rotateX(-Math.PI / 2).translate((a0 + a1) / 2, y, (b0 + b1) / 2));
                for (let x = a0; x <= a1 + 0.01; x += (a1 - a0) / 6) bb('anthrazit', [x - 0.18, iy1 + 0.1, b0, x + 0.18, Y1 + 0.35, b1], 4);
                for (const z of [b0, b1]) bb('anthrazit', [a0 - 0.3, iy1 + 0.1, z - 0.3, a1 + 0.3, Y1 + 0.45, z + 0.3], 4); for (const x of [a0, a1]) bb('anthrazit', [x - 0.3, iy1 + 0.1, b0, x + 0.3, Y1 + 0.45, b1], 4); }
            // Wände: volle Höhe (Boden- bis Dachkante), ausgespart: Fenster, Türen nach draußen und alles, was in einem anderen Raum läge
            this.wandStuecke[h.id] = [];
            for (const seite of ['x0', 'x1', 'z0', 'z1']) {
                const ax = seite[0], n = seite[1] === '0' ? -1 : 1, plat = ax === 'x' ? (n < 0 ? [X0, ix0 - EPS] : [ix1 + EPS, X1]) : (n < 0 ? [Z0, iz0 - EPS] : [iz1 + EPS, Z1]);
                const [a0, a1] = ax === 'x' ? [Z0, Z1] : [X0, X1], slab = ax === 'x' ? [plat[0], Y0, a0, plat[1], Y1, a1] : [a0, Y0, plat[0], a1, Y1, plat[1]];
                const loecher = HUELLE.filter(o => o !== h).map(o => frei5(o.innen)).concat(SCHAECHTE).map(b => schnitt(slab, b)).filter(Boolean).map(s => ax === 'x' ? [s[2], s[5], s[1], s[4]] : [s[0], s[3], s[1], s[4]]);
                const fenster = FENSTER.filter(f => f.raum === h.id && f.seite === seite);
                fenster.forEach(f => loecher.push([f.von, f.bis, f.unten, f.oben]));
                if (h.id === 'schleuse' && seite === 'z0') loecher.push([AXM - 2.3, AXM + 2.3, iy0, iy0 + 3.9]);
                if (h.art === 'padschleuse' && seite === h.tuer) { const m = ax === 'x' ? (iz0 + iz1) / 2 : (ix0 + ix1) / 2; loecher.push([m - 1.5, m + 1.5, iy0, iy0 + 3.1]); }
                const stuecke = ohneLoecher(a0, a1, Y0, Y1, loecher), aussen = n < 0 ? plat[0] : plat[1];
                for (const [p0, p1, q0, q1] of stuecke) { bb(mat, ax === 'x' ? [plat[0], q0, p0, plat[1], q1, p1] : [p0, q0, plat[0], p1, q1, plat[1]], 6);
                    this.wandStuecke[h.id].push({ seite, ax, n, aussen, a0: p0, a1: p1, y0: q0, y1: q1 }); }
                // Fenster: Glas in der Mitte der Wand, Pfosten und Bänke außen
                for (const f of fenster) { const mid = (f.von + f.bis) / 2, L = f.bis - f.von, hh = f.oben - f.unten, c = (plat[0] + plat[1]) / 2;
                    if (imInnern(ax === 'x' ? c : mid, (f.unten + f.oben) / 2, ax === 'x' ? mid : c, h.id)) continue;
                    const pane = new THREE.PlaneGeometry(L, hh); pane.applyMatrix4(new THREE.Matrix4().compose(ax === 'x' ? V3(c, f.unten + hh / 2, mid) : V3(mid, f.unten + hh / 2, c), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), ax === 'x' ? V3(n, 0, 0) : V3(0, 0, n)), V3(1, 1, 1))); glas(h.id, pane);
                    const Q = (p0, p1, y0, y1, raus = 0.34, T0 = n < 0 ? plat[0] - raus : c, T1 = n < 0 ? c : plat[1] + raus) => ax === 'x' ? [T0, y0, p0, T1, y1, p1] : [p0, y0, T0, p1, y1, T1];
                    bb('spant', Q(f.von - 0.4, f.bis + 0.4, f.unten - 0.5, f.unten + 0.04), 4); bb('spant', Q(f.von - 0.4, f.bis + 0.4, f.oben - 0.04, f.oben + 0.5), 4); for (const t of [f.von - 0.2, f.bis + 0.2]) bb('spant', Q(t - 0.2, t + 0.2, f.unten, f.oben), 4);   // T5-2: kräftiger Rahmen, schlanke Pfosten
                    const k = Math.max(1, Math.round(L / f.teilung)); for (let i = 0; i <= k; i++) { const t = f.von + i * L / k; bb('spant', Q(t - 0.11, t + 0.11, f.unten, f.oben, 0.2), 4); }
                    if (f.voll && hh > 9) bb('spant', Q(f.von, f.bis, f.unten + hh * 0.52 - 0.12, f.unten + hh * 0.52 + 0.12, 0.2), 4); }
                // Leuchtbänder an den Streben (Rippen: anbauten.js)
                const ganz = st => st.y0 <= Y0 + 0.01 && st.y1 >= Y1 - 0.01;
                if (!vst && h.art === 'strebe' && (ax === 'x') === (ix1 - ix0 < iz1 - iz0)) for (const st of this.wandStuecke[h.id].filter(s => s.seite === seite && ganz(s) && s.a1 - s.a0 > 3)) {
                    const R = n < 0 ? [aussen - 0.22, aussen] : [aussen, aussen + 0.22], y = iy0 + 3.1; put('lager', kastenGeo(ax === 'x' ? [R[0], y, st.a0 + 0.6, R[1], y + 0.14, st.a1 - 0.6] : [st.a0 + 0.6, y, R[0], st.a1 - 0.6, y + 0.14, R[1]], 4)); }
            }
            // Sockelband und Dachkante (Profile außen herum, nur wo Wand ist)
            if (!vst) for (const st of this.wandStuecke[h.id]) { const R = st.n < 0 ? [st.aussen - 0.18, st.aussen] : [st.aussen, st.aussen + 0.18], Q = (y0, y1) => st.ax === 'x' ? [R[0], y0, st.a0, R[1], y1, st.a1] : [st.a0, y0, R[0], st.a1, y1, R[1]];
                if (st.y0 <= Y0 + 0.01) bb('anthrazit', Q(Y0 + 0.25, Y0 + 0.85), 4); if (st.y1 >= Y1 - 0.01) bb('anthrazit', Q(Y1 - 0.4, Y1), 4); }
            // Streben: Spanten außen herum, Leitungen auf dem Dach, Träger darunter
            if (h.art === 'strebe' && !vst) { const lang = ix1 - ix0 > iz1 - iz0, [l0, l1] = lang ? [ix0, ix1] : [iz0, iz1];
                for (let t = l0 + 3; t < l1 - 2; t += 6) { const fp = lang ? [t - 0.6, Y0 - 0.4, Z0 - 0.4, t + 0.6, Y1 + 0.4, Z1 + 0.4] : [X0 - 0.4, Y0 - 0.4, t - 0.6, X1 + 0.4, Y1 + 0.4, t + 0.6];
                    if (HUELLE.some(o => o !== h && schnitt(fp, o.box)) ) continue;
                    const q = 0.4; if (lang) { bb('spant', [t - 0.35, Y1, Z0 - q, t + 0.35, Y1 + q, Z1 + q], 4); bb('spant', [t - 0.35, Y0 - q, Z0 - q, t + 0.35, Y0, Z1 + q], 4); bb('spant', [t - 0.35, Y0, Z0 - q, t + 0.35, Y1, Z0], 4); bb('spant', [t - 0.35, Y0, Z1, t + 0.35, Y1, Z1 + q], 4); }
                    else { bb('spant', [X0 - q, Y1, t - 0.35, X1 + q, Y1 + q, t + 0.35], 4); bb('spant', [X0 - q, Y0 - q, t - 0.35, X1 + q, Y0, t + 0.35], 4); bb('spant', [X0 - q, Y0, t - 0.35, X0, Y1, t + 0.35], 4); bb('spant', [X1, Y0, t - 0.35, X1 + q, Y1, t + 0.35], 4); } }
                const m0 = lang ? (Z0 + Z1) / 2 : (X0 + X1) / 2, P = (t, y, s) => lang ? V3(t, y, m0 + s) : V3(m0 + s, y, t);
                for (const s of [-1.3, 1.3]) { const a = P(l0 + 0.5, Y1 + 0.75, s), b = P(l1 - 0.5, Y1 + 0.75, s); rod('metall', a, b, 0.32, 10); this.caps.push([a, b, 0.4]); }
                for (let t = l0 + 6; t < l1 - 3; t += 12) bx('hautMittel', lang ? 1.2 : 3.6, 0.5, lang ? 3.6 : 1.2, lang ? t : m0, Y1 + 0.35, lang ? m0 : t);
                truss(P(l0 + 1, Y0 - 1.8, 0), P(l1 - 1, Y0 - 1.8, 0), 1.6, 'anthrazit', 0.13); { const a = P(l0 + 1, Y0 - 2.7, -0.9), b = P(l1 - 1, Y0 - 0.9, 0.9); this.kaesten.push([a.x, a.y, a.z, b.x, b.y, b.z]); } }
            // Lounges: Dachkanzel mit Positionslichtern
            if (h.art === 'lounge') { put('spant', rumpfGeo(rechteck(X0 + 1.5, Z0 + 1.5, X1 - 1.5, Z1 - 1.5, 2), Y1, Y1 + 1.1, 0.4)); put('padRing', rumpfGeo(rechteck(X0 + 3.35, Z0 + 3.35, X1 - 3.35, Z1 - 3.35, 2), Y1 + 1.1, Y1 + 1.24, 0)); put('hautMittel', rumpfGeo(rechteck(X0 + 3.5, Z0 + 3.5, X1 - 3.5, Z1 - 3.5, 2), Y1 + 1.1, Y1 + 2.2, 0.4)); this.kaesten.push([X0 + 1.5, Y1 - 0.5, Z0 + 1.5, X1 - 1.5, Y1 + 1.1, Z1 - 1.5], [X0 + 3.5, Y1, Z0 + 3.5, X1 - 3.5, Y1 + 2.2, Z1 - 3.5]);
                [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]].forEach(([x, z], i) => { if (!HUELLE.some(o => o !== h && schnitt([x - 0.6, Y1, z - 0.6, x + 0.6, Y1 + 1, z + 0.6], o.box))) navs.push([V3(x, Y1 + 0.5, z), i % 2 ? 0x22c55e : 0xef4444]); }); }
            // Pad-Schleusen: Außentür (öffnet sich, wenn Astro davorsteht), Rahmen, Lampe, Schild
            if (h.art === 'padschleuse') { const s = h.tuer, ax = s[0], n = s[1] === '0' ? -1 : 1, mx = (ix0 + ix1) / 2, mz = (iz0 + iz1) / 2, at = ax === 'x' ? (n < 0 ? X0 : X1) + n * 0.12 : (n < 0 ? Z0 : Z1) + n * 0.12;
                const B = (u0, u1, y0, y1, d = 0.3) => ax === 'x' ? [Math.min(at, at + n * d), y0, mz + u0, Math.max(at, at + n * d), y1, mz + u1] : [mx + u0, y0, Math.min(at, at + n * d), mx + u1, y1, Math.max(at, at + n * d)];
                bb('signal', B(-1.95, -1.5, 0, 3.5), 4); bb('signal', B(1.5, 1.95, 0, 3.5), 4); bb('signal', B(-1.95, 1.95, 3.1, 3.5), 4); bb('warn', B(-1.5, 1.5, -0.02, 0.06, 0.6), 2);
                // Türflügel (bewegen sich: padTuer) – außen vor der Öffnung
                const fl = sd => { const m = tuerAussen(ax, n, sd); m.castShadow = m.receiveShadow = true; m.position.set(ax === 'x' ? at + n * 0.08 : mx, 1.55, ax === 'x' ? mz : at + n * 0.08); m.userData.sd = sd; m.add(tuerInnen(ax, n, sd)); g.add(m); return m; };
                this.padTueren[h.pad] = { L: fl(-1), R: fl(1), ax, mitte: ax === 'x' ? mz : mx, auf: 0 }; this.padTuer(h.pad, 0);
                const AN = (u, y, d) => ax === 'x' ? V3(at + n * d, y, mz + u) : V3(mx + u, y, at + n * d); bb('spant', B(-1.8, 1.8, 3.72, 4.68, 0.2), 4); bb('weisslicht', B(-1.3, 1.3, 3.5, 3.58, 0.34), 4); for (const u of [-1.72, 1.72]) bb('padRing', B(u - 0.04, u + 0.04, 0.4, 3.0, 0.33), 4); navs.push([AN(1.62, 4.2, 0.28), 0xf59e0b, 0.25]);   // Schildkasten, Leuchte über der Tür, kleines Blinklicht daneben
                const sch = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.8), (t => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.8, roughness: 0.6 }))(stencil([['PAD ' + h.pad, 120, 0.55]], 512, 144, '#ffb45e', 'rgba(20,25,31,1)')));
                sch.position.copy(AN(-0.1, 4.2, 0.22)); sch.lookAt(sch.position.clone().add(ax === 'x' ? V3(n, 0, 0) : V3(0, 0, n))); g.add(sch); }
        }
        // T5-2: Platten, Kanten, Dächer und Lichtlinien auf allen Räumen, die aus dem Turm ragen; Dachränder sind fest
        const wandLicht = []; for (const h of HUELLE) { if (imTurm(h.box)) continue; const lang = b => b[3] - b[0] > b[5] - b[2];
            for (const b of anbauHaut(put, h, { waende: this.wandStuecke[h.id], fenster: FENSTER.filter(f => f.raum === h.id), kaesten: HUELLE.filter(o => o !== h).map(o => o.box).concat(SCHAECHTE), rnd: zufall('anbau-' + h.id), ohneLoecher, schnitt, imZylinder: imTurm, licht: wandLicht })) {
                const y = (b[1] + b[4]) / 2, mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2; this.caps.push(lang(b) ? [V3(b[0] + 0.5, y, mz), V3(b[3] - 0.5, y, mz), 0.6] : [V3(mx, y, b[2] + 0.5), V3(mx, y, b[5] - 0.5), 0.6]); } }
        // Fenster je Raum zu einem Teil zusammenfassen (Material wechselt: leuchtend oder durchsichtig)
        for (const [rid, list] of Object.entries(glasStuecke)) { const m = own(mergeGeometries(list, false), this.glasLeucht, false); m.userData.fenster = rid; this.fensterMesh[rid] = m; }

        // ---- Luftschleuse des Hubs: Tür in der Südwand, Rahmen, Plattform ----
        teil('luftschleuse');
        // T3-9: kurzer Tunnel von der Schleusentür im Raum bis hinaus durch die Turmhülle (Wände, Dach, Boden), außen die Tür
        for (const B of [[AXM - 4.2, -1.5, AZ, AXM - 3.0, 5.9, AZ0], [AXM + 3.0, -1.5, AZ, AXM + 4.2, 5.9, AZ0], [AXM - 4.2, 4.6, AZ, AXM + 4.2, 5.9, AZ0], [AXM - 4.2, -1.5, AZ, AXM + 4.2, -0.04, AZ0]]) VOLL('rumpfD', B);
        bb('innen', [AXM - 3.0, -0.04, AZ + 0.4, AXM - 2.95, 4.6, AZ0 - 0.1]); bb('innen', [AXM + 2.95, -0.04, AZ + 0.4, AXM + 3.0, 4.6, AZ0 - 0.1]);
        for (let z = AZ + 1.2; z < AZ0 - 0.5; z += 1.6) put('lager', new THREE.BoxGeometry(5.8, 0.08, 0.18).translate(AXM, 4.55, z));
        bb('signal', [AXM - 2.9, -0.1, AZ - 0.5, AXM - 2.3, 3.9, AZ]); bb('signal', [AXM + 2.3, -0.1, AZ - 0.5, AXM + 2.9, 3.9, AZ]); bb('signal', [AXM - 2.9, 3.6, AZ - 0.5, AXM + 2.9, 4.2, AZ]);
        this.doorL = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.hautMittel); this.doorL.position.set(AXM - 1.15, 1.75, AZ - 0.15);
        this.doorR = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.hautMittel); this.doorR.position.set(AXM + 1.15, 1.75, AZ - 0.15);
        put('warn', uvs(new THREE.BoxGeometry(5, 0.3, 0.32), 6, 1).translate(AXM, 0.05, AZ - 0.2));
        this.alLight = own(new THREE.BoxGeometry(4.6, 0.25, 0.2), M.gruen.clone(), false); this.alLight.position.set(AXM, 4.38, AZ - 0.3);
        const alt = stencil([['LUFTSCHLEUSE', 84, 0.5]], 768, 180, '#ffb45e', 'rgba(20,25,31,1)');
        const alSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), new THREE.MeshStandardMaterial({ map: alt, emissive: 0xffffff, emissiveMap: alt, emissiveIntensity: 0.8, roughness: 0.6 }));
        alSign.position.set(AXM, 4.95, AZ - 0.08); alSign.rotation.y = Math.PI; g.add(alSign);
        const PL = [AXM - 4.5, -1.5, AZ - 5.5, AXM + 4.5, -0.02, AZ]; VOLL('anthrazit', PL); put('gitter', new THREE.BoxGeometry(8.6, 0.06, 5.2).translate(AXM, 0, AZ - 2.75));
        put('signal', new THREE.BoxGeometry(9, 0.12, 0.3).translate(AXM, 0.02, AZ - 5.4));
        for (const x of [PL[0] + 0.2, PL[3] - 0.2]) { for (const z of [AZ - 0.6, AZ - 3, AZ - 5.3]) rod('signal', V3(x, 0, z), V3(x, 1.1, z), 0.06, 6); rod('signal', V3(x, 1.1, AZ - 0.6), V3(x, 1.1, AZ - 5.3), 0.05, 6); }
        floods.push([AXM - 5, 6.2, AZ - 0.6], [AXM + 5, 6.2, AZ - 0.6]);

        // ---- Landepads mit Stegen: Platte mit Markierung, Leuchtring, Kantenlichter, Flutlichtmasten, Träger zur Schleuse ----
        this.padRinge = [];
        for (const P of LANDEPADS) { teil('landepad', 'pad-' + P.id); teil('steg', 'steg-' + P.id);
            const [cx, cz] = P.mitte, s = P.s, T = -1.6;
            ersatzArt = 'pad'; platz('pad', new THREE.Matrix4().makeTranslation(cx, 0, cz).multiply(new THREE.Matrix4().makeScale(s / 20, 1, s / 20)));   // T4-6: Plattform aus der Werkstatt
            put('anthrazit', rumpfGeo(rechteck(cx - s, cz - s, cx + s, cz + s, 3), T, -0.02, 0.35)); ersatzArt = null; this.kaesten.push([cx - s, T, cz - s, cx + s, 0, cz + s]);
            const top = new THREE.Mesh(new THREE.PlaneGeometry(2 * s - 1.2, 2 * s - 1.2).rotateX(-Math.PI / 2), tiefenRang((t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0.3, emissive: 0xffe4c0, emissiveMap: t, emissiveIntensity: 0.2 }))(padTex(P.id, P.klein)), 'lack', true)); top.position.set(cx, 0.005, cz); { const w = P.weg, n = w.length; top.rotation.y = Math.atan2(-Math.sign(w[n - 1][0] - w[n - 2][0]), -Math.sign(w[n - 1][1] - w[n - 2][1])); } top.receiveShadow = true; g.add(top);   // Schrift lesbar, wenn man vom Steg kommt
            put('padRing', new THREE.TorusGeometry(s * 0.72, 0.09, 6, 96).rotateX(Math.PI / 2).translate(cx, 0.04, cz));
            { const h = (2 * s - 1.2) * (P.klein ? 0.2 : 0.16), q = []; for (const [w, d, x, z] of [[2 * h, 0.25, 0, -h], [2 * h, 0.25, 0, h], [0.25, 2 * h, -h, 0], [0.25, 2 * h, h, 0]]) q.push(new THREE.BoxGeometry(w, 0.12, d).translate(x, 0, z));
                ersatzArt = 'luke'; platz('luke', new THREE.Matrix4().makeTranslation(cx, 0, cz).multiply(new THREE.Matrix4().makeScale(h / 6.208, h / 6.208, h / 6.208))); ersatzArt = null;   // T4-6: Lukenring des Lifts (kein Ersatz im Code)
                const wm = new THREE.Mesh(mergeGeometries(q, false), new THREE.MeshStandardMaterial({ color: 0x1a1005, emissive: 0xff9a1a, emissiveIntensity: 3 })); wm.position.set(cx, 0.07, cz); wm.visible = false; g.add(wm); this.padWarn[P.id] = wm; }   // Lift-Warnrahmen um die Hubplattform
            ersatzArt = 'pad'; for (const sd of [-1, 1]) for (let t = -s + 5; t <= s - 5 + 1e-6; t += 5) { put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + t, 0.07, cz + sd * (s - 0.5))); put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + sd * (s - 0.5), 0.07, cz + t)); } ersatzArt = null;
            for (const [x, z] of P.masten) {
                rod('anthrazit', V3(x, 0, z), V3(x, 7, z), 0.16, 8); bx('lackG', 0.9, 0.4, 0.9, x, 7.1, z); floods.push([x, 7.4, z]); navs.push([V3(x, 7.6, z), 0xffffff]); this.caps.push([V3(x, 0, z), V3(x, 7.3, z), 0.6]); }
            // Steg (Gitterboden, Geländer, blaue Leuchten) und Träger darunter
            for (const S of P.stege) { const { x0, x1, z0, z1 } = S;
                VOLL('anthrazit', [x0, -0.45, z0, x1, -0.02, z1]); put('gitter', new THREE.BoxGeometry(x1 - x0 - 0.2, 0.04, z1 - z0 - 0.2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2));
                const lang = S.lang, L = lang ? x1 - x0 : z1 - z0;
                for (const sd of [-1.25, 1.25]) { const A = lang ? V3(x0 + 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z0 + 0.1), B = lang ? V3(x1 - 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z1 - 0.1);
                    if (S.erstes) { const weit = DECK.wand + 0.5; if (S.ux + S.uz > 0) A.add(V3(S.ux * weit, 0, S.uz * weit)); else B.add(V3(S.ux * weit, 0, S.uz * weit)); }   // beginnt erst vor dem Türrahmen, sonst stecken die Pfosten in den Türflügeln
                    // Geländer nur an freien Kanten: wo ein anderer Steg anschließt (Ecke vor der Tür zu Pad C2), bleibt der Weg offen
                    const N = Math.max(2, Math.round((L - 0.2) / 0.1)), q = A.clone(), belegt = i => { q.lerpVectors(A, B, i / N); return P.stege.some(o => o !== S && q.x > o.x0 + 0.3 && q.x < o.x1 - 0.3 && q.z > o.z0 + 0.3 && q.z < o.z1 - 0.3); };
                    for (let i = 0, an = -1; i <= N + 1; i++) { const frei = i <= N && !belegt(i); if (frei && an < 0) an = i; if (frei || an < 0) continue; const a = A.clone().lerp(B, an / N), b = A.clone().lerp(B, (i - 1) / N), l = a.distanceTo(b); an = -1; if (l < 0.3) continue;
                        rod('signal', a, b, 0.045, 8); rod('spant', a.clone().setY(0.6), b.clone().setY(0.6), 0.025, 6); { const m = a.clone().add(b).multiplyScalar(0.5); put('padRing', new THREE.BoxGeometry(lang ? l : 0.05, 0.04, lang ? 0.05 : l).translate(m.x - (lang ? 0 : Math.sign(sd) * 0.09), 0.035, m.z - (lang ? Math.sign(sd) * 0.09 : 0))); }   // Handlauf, Knieleiste, Lichtlinie am Boden
                        const n = Math.max(1, Math.round(l / 2)); for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); rod('spant', V3(p.x, 0, p.z), p, 0.045, 8); put('spant', new THREE.BoxGeometry(0.2, 0.05, 0.2).translate(p.x, 0.045, p.z)); } } }
                if (L > 4) truss(lang ? V3(x0 + 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z0 + 0.5), lang ? V3(x1 - 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z1 - 0.5), 1.2, 'anthrazit', 0.1); if (L > 4) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; this.kaesten.push(lang ? [x0 + 0.5, -2.1, mz - 0.7, x1 - 0.5, -0.4, mz + 0.7] : [mx - 0.7, -2.1, z0 + 0.5, mx + 0.7, -0.4, z1 - 0.5]); } }
            ersatzArt = 'pad'; put('rumpfD', cyl(1.4, V3(cx, T, cz), V3(cx, T - 4, cz), 16)); put('anthrazit', new THREE.CylinderGeometry(2.2, 1.4, 1.2, 16).translate(cx, T - 4.6, cz)); ersatzArt = null; this.caps.push([V3(cx, T, cz), V3(cx, T - 5.2, cz), 2.2]);
            this.rumpfPunkte.push({ p: V3(cx + s * 0.4, 0.05, cz - s * 0.4), n: V3(0, 1, 0) });
        }

        servicePlaetze(put, this, teil);                                                         // T7-4: an jedem Pad ein Balkon mit Lotsenkabine, Tanks oder Kisten

        // ---- Abgabeports auf der Südseite des Luxx-Decks (grüne Leuchtringe), Schriftzug daneben ----
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x8a9098, side: THREE.DoubleSide, envMapIntensity: 1 });
        HALLE.winkel.forEach((wp, k) => { teil('abgabeport', 'port-' + (k + 1)); const wa = wp * Math.PI / 180, nx = Math.cos(wa), nz = Math.sin(wa), py = HALLE.portY, P0 = V3((PORT_R + 0.2) * nx, py, (PORT_R + 0.2) * nz);
            const PM = new THREE.Matrix4().compose(P0, new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -wa), V3(PS, PS, PS)), T = geo => geo.applyMatrix4(PM);   // Portraum: +x zeigt hinaus
            ersatzArt = 'port'; platz('port', PM.clone()); const oct = new THREE.CylinderGeometry(7.6, 7.6, 4.4, 8, 1, true); oct.rotateZ(Math.PI / 2); oct.rotateX(Math.PI / 8); oct.translate(1.1, 0, 0); put('rumpfD', uvs(T(oct), 6, 1)); ersatzArt = null;
            const fun = new THREE.LatheGeometry([V3(2.6, -3.2, 0), V3(3.4, -2.4, 0), V3(4.6, -1.4, 0), V3(5.6, -0.4, 0), V3(5.8, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(3.35, 0, 0); own(T(fun), funMat);
            g.add(new THREE.Mesh(T(new THREE.CircleGeometry(2.7, 32).rotateY(Math.PI / 2).translate(0.2, 0, 0)), M.schlund));
            this.portRings.push(own(T(new THREE.TorusGeometry(6.1, 0.38, 10, 64).rotateY(Math.PI / 2).translate(3.45, 0, 0)), M.gruen.clone(), false)); this.caps.push([P0, P0.clone().add(V3(nx * 2, 0, nz * 2)), 5.6 * PS]);
            floods.push([(PORT_R + 1.5) * nx, py + 7.6, (PORT_R + 1.5) * nz]); });
        teil('schriftzug');
        const bogen = (tx, w0, w1, y0, y1, rr) => { const NX = 48, pos = [], uv = [], idx = []; for (let i = 0; i <= NX; i++) for (let j = 0; j <= 1; j++) { const w = (w0 + (w1 - w0) * i / NX) * Math.PI / 180; pos.push(rr * Math.cos(w), y0 + (y1 - y0) * j, rr * Math.sin(w)); uv.push(i / NX, j); }
            for (let i = 0; i < NX; i++) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
            const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.35 })); g.add(m); return m; };
        schriftband(put, HALLE.schrift, [-29.3, -36.9]); bogen(stencil([['WERTSTOFFHOF  DEPOT-01', 150, 0.4], ['LUNAR SALVAGE & RECYCLING · MONDORBIT', 54, 0.84]], 2048, 230, '#e8edf0'), HALLE.schrift[1], HALLE.schrift[0], -36.6, -29.6, PORT_R + BAND + 0.03);

        // ==== Teil 7: stehender Turm mit fünf Decks, Glasfront von Luxx, Sortierrad, Tragring unter den Pads, Antrieb in der Achse, Solarblüte ====
        teil('turm');
        const durch = HUELLE.filter(h => !imTurm(h.box)).map(h => [h.box[0] - 0.25, h.box[1] - 0.25, h.box[2] - 0.25, h.box[3] + 0.25, h.box[4] + 0.6, h.box[5] + 0.25]); durch.push([AXM - 4.3, -1.7, AZ - 1, AXM + 4.3, 6.1, AZ0 + 1]);
        const portLoch = p => HALLE.winkel.some(w => { const q = pol(PORT_R, w, HALLE.portY); return q.distanceTo(p) < 6.6 * PS; });
        const offen = p => (p.y > FENSTERFRONT.y[0] && p.y < FENSTERFRONT.y[1] && (p.z > FENSTERFRONT.z || p.x > FENSTERFRONT.x)) || durch.some(b => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) || (p.y < -20 && portLoch(p));
        const lageT = turmHaut(put, offen, zufall('turm'), [[8, HALLE.schrift[0] - 2, HALLE.schrift[1] + 2, 0.24, 0.7]]); this.haut = lichtTurm(lageT, wandLicht); teil('luxxfront'); luxxFront(put);
        // Kragen um das Glasdach
        put('spant', new THREE.TorusGeometry(16.4, 0.5, 6, 72).rotateX(Math.PI / 2).translate(0, 14.7, 0)); put('padRing', new THREE.TorusGeometry(15.8, 0.08, 6, 72).rotateX(Math.PI / 2).translate(0, 14.75, 0));
        teil('panoramaaufzug'); panoramaSchacht(put, this);                                      // T7-4: Schienen für die gläserne Aufzugkabine
        // Antrieb: sechs Düsen und eine große, genau in der Achse
        teil('antrieb'); this.ionGlut = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x60a5fa, emissiveIntensity: 1.6 }); antrieb(put, geo => { const o = own(geo, this.ionGlut, false); o.receiveShadow = false; });

        // ---- Dach: Kräne, Container, Antenne ----
        const DY = STATION.dach + PLATTE, CC = ['cBlau', 'cOrange', 'cGrau', 'cWeiss'];
        const behaelter = (c, x, y, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); m.farbe = M[c].color; platz('container', m); ersatzArt = 'container'; put(c, uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.3, 0).premultiply(m)), 2.4, 1)); ersatzArt = null; this.klotz(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + 1.3, z), 2.3, 1.3, 3.1); };
        { const rnd = zufall('dach7'); for (const [w, n] of [[232, 2], [243, 1], [270, 2], [281, 2], [292, 1], [345, 2], [356, 1]]) { const p = pol(28, w, 0); for (let k = 0; k < n; k++) behaelter(CC[Math.floor(rnd() * 4)], p.x, DY + k * 2.65, p.z, Math.PI / 2 - w * RAD); } }
        for (const [x, z, ry] of STATION.kraene) { teil('kran', `kran-${x}`); ersatzArt = 'kran'; platz('kran', new THREE.Matrix4().makeRotationY(ry).setPosition(x, DY, z)); bx('gelb', 1.2, 13, 1.2, x, DY + 6.5, z); ersatzArt = null; { const dx = Math.sin(ry), dz = Math.cos(ry); this.caps.push([V3(x, DY, z), V3(x, DY + 15, z), 1.3], [V3(x - dx * 5, DY + 14, z - dz * 5), V3(x + dx * 16, DY + 15, z + dz * 16), 1]); } navs.push([V3(x + Math.sin(ry) * 16, DY + 16.2, z + Math.cos(ry) * 16), 0xef4444]); }
        { teil('antenne'); const [x, z] = STATION.antenne; ersatzArt = 'antenne'; platz('antenne', new THREE.Matrix4().makeTranslation(x, DY, z)); bx('anthrazit', 1.6, 20, 1.6, x, DY + 10, z); ersatzArt = null; this.caps.push([V3(x, DY, z), V3(x, DY + 31, z), 1.2]); navs.push([V3(x, DY + 31.4, z), 0xef4444]); }

        teil('dachtechnik'); dachTechnik(put, this);                                             // T7-4: Drohnenplatz, Radarkuppel, Lüfter, Rundgang

        // ---- Tragring: liegt unter den acht Pads und trägt sie, Speichen zum Turm, Streben zum Betriebsdeck ----
        this.ringe = [];
        { const R = STATION.ring, c = V3(0, R.y, 0), k0 = R.r / 118, [rb, rd] = R.quer, br = rb * k0; teil('ring'); const eng = new THREE.Matrix4().makeScale(k0, 1, k0);
            ersatzArt = 'ring'; for (let k = 0; k < 8; k++) platz('ring', new THREE.Matrix4().makeRotationY(-k * Math.PI / 4).setPosition(c).multiply(eng)); put('rumpf', uvs(new THREE.TorusGeometry(R.r, 3, 4, 160).rotateX(Math.PI / 2).translate(c.x, c.y, c.z), 100, 1)); ersatzArt = null;
            for (let k = 0; k < 8; k++) { teil('ringknoten', 'knoten-' + k); const w = 22.5 + k * 45, rad = pol(1, w, 0), tan = V3().crossVectors(rad, V3(0, 1, 0)), B = new THREE.Matrix4().makeBasis(rad, V3(0, 1, 0), tan), p = c.clone().addScaledVector(rad, R.r);
                ersatzArt = 'knoten'; platz('knoten', B.clone().multiply(new THREE.Matrix4().makeScale(0.8, 0.85, 0.8)).setPosition(p)); put('gelb', new RoundedBoxGeometry(9, 8, 9, 2, 0.8).applyMatrix4(B.clone().setPosition(p))); ersatzArt = null; this.klotz(B.clone().setPosition(p), 4.2, 3.8, 4.2);
                { const a = pol(44, w, -17.5), b = pol(R.r - 4, w, R.y - 1.5); truss(a, b, 2.2, 'anthrazit', 0.16); this.caps.push([a, b, 1.4]); } }
            for (const P of LANDEPADS) { const v = V3(P.mitte[0], 0, P.mitte[1]), l = Math.hypot(v.x, v.z), q = v.clone().multiplyScalar(R.r / l); put('spant', cyl(2.6, V3(q.x, R.y + rd / 2, q.z), V3(q.x, -1.7, q.z), 8)); put('signal', cyl(2.9, V3(q.x, -2.5, q.z), V3(q.x, -1.7, q.z), 8)); this.caps.push([V3(q.x, R.y, q.z), V3(q.x, -2, q.z), 2.7]); }
            for (let k = 0; k < 4; k++) { teil('speiche', 'speiche-' + k); const w = k * 90, a = pol(38, w, R.y + 1), b = pol(R.r - br / 2, w, R.y + 1); ersatzArt = 'speiche'; platz('speiche', new THREE.Matrix4().makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationY((90 - w) * RAD)).multiply(new THREE.Matrix4().makeScale(1, 1, a.distanceTo(b) / 82.46))); put('rumpf', cyl(1.6, a, b, 12)); ersatzArt = null; this.caps.push([a, b, 2.2]); }
            for (let k = 0; k < 4; k++) { const w = 45 + k * 90, p = c.clone().addScaledVector(pol(1, w, 0), R.r); navs.push([p.clone().add(V3(0, 4, 0)), k % 2 ? 0x22c55e : 0xef4444]); }
            this.ringe.push({ c, n: V3(0, 1, 0), R: R.r, r: rd / 2 + 0.9 }); }

        // ---- Solarblüte: vier Ausleger unter dem Turm, je drei Flügelpaare ----
        const arm = k => { const w = 45 + k * 90, a = pol(19, w, -53), d = pol(100, w, -47).sub(a).normalize(), quer = V3().crossVectors(V3(0, 1, 0), d).normalize(); return { w, a, d, quer, hoch: V3().crossVectors(d, quer), bei: t => a.clone().addScaledVector(d, t) }; };
        // Flügelpaar i am Ausleger k: Teile [Material, Körper], Schadenspunkt und Klötze für die Kollision; ab i = 3 (Ausbau) wächst der Ausleger mit
        this.solarPaar = (k, i) => { const { d, quer, hoch, bei } = arm(k), m = bei(23 + i * 23), teile = [], klotz = []; let punkt = null;
            for (const s of [-1, 1]) { const n = hoch.clone().multiplyScalar(Math.cos(0.2)).addScaledVector(quer, -s * Math.sin(0.2)), q = V3().crossVectors(n, d).normalize(), bas = new THREE.Matrix4().makeBasis(q, n, d), x = m.clone().addScaledVector(q, s * 10.6 * Math.sign(q.dot(quer)));
                teile.push(['solar', uvs(new THREE.BoxGeometry(16, 0.14, 20.5), 5, 6).applyMatrix4(bas.clone().setPosition(x))], ['metall', cyl(0.22, m, x, 6)]); for (const e of [-10.3, 0, 10.3]) teile.push(['metall', new THREE.BoxGeometry(16.4, 0.3, 0.22).applyMatrix4(bas.clone().setPosition(x.clone().addScaledVector(d, e)))]);
                klotz.push([bas.clone().setPosition(x), 8.2, 0.3, 10.4]); punkt = { p: x.clone(), n: n.clone() }; }
            return { teile, klotz, punkt, von: bei(12 + i * 23), bis: bei(35 + i * 23) }; };
        for (let k = 0; k < 4; k++) { teil('solararm', 'solar-' + k); const { w, a, bei } = arm(k), b = bei(81.2); truss(a, b, 2, 'anthrazit', 0.15); this.caps.push([a, b, 1.3]); put('spant', cyl(2.2, pol(17, w, -53.2), pol(23, w, -52.7), 12)); navs.push([b.clone(), 0xffffff]);
            for (let i = 0; i < 3; i++) { const f = this.solarPaar(k, i); f.teile.forEach(([m, geo]) => put(m, geo)); f.klotz.forEach(q => this.klotz(...q)); if (i === 1) this.solarBasis.push(f.punkt); } }
        for (const w of [15, 100, 190, 280]) this.rumpfPunkte.push({ p: turmPunkt(PROFIL[8], PROFIL[9], w, 0.5, PLATTE + 0.05), n: pol(1, w, 0) });

        // ---- Sprungtor vor der Schleuse ----
        g.updateMatrixWorld(true);
        const gate = this.gate = new THREE.Group(); gate.position.copy(V3(58, 30, -62)); g.add(gate); gate.updateMatrixWorld(true); gate.lookAt(AIRLOCK); gate.visible = false;
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, blk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.6), M.dunkel); blk.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0); blk.rotation.z = a; blk.castShadow = true; gate.add(blk);
            const em = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.65), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xa78bfa, emissiveIntensity: 3 })); em.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0); em.rotation.z = a + Math.PI / 2; gate.add(em); }
        gate.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.35, 10, 64), M.metall));
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU), a = atan(vU.y, vU.x); float s = sin(a*6. + r*14. - t*3.)*.5+.5; float e = smoothstep(1.,.2,r); vec3 c = mix(vec3(.35,.2,.9), vec3(.6,.85,1.), s) * e * (.35 + s*.5); gl_FragColor = vec4(c*1.6, e*.8); }' }));
        gate.add(this.gateCore);

        // ---- Zusammenfügen (wenige Zeichenaufrufe) ----
        // Sicherheitsnetz: kein Dreieck der Außenhülle im Inneren eines Raums oder Treppenschachts (sonst sieht man es von drinnen)
        // Dreiecke, die nur teilweise hineinragen, werden an der Raumgrenze abgeschnitten: große Flächen wie die Stirnscheiben des Zylinders standen sonst als schwarze Keile in Gang C und D
        const drinnen = HUELLE.map(h => h.innen).concat(SCHAECHTE).map(q => q.map((v, i) => i < 3 ? v + 0.06 : v - 0.06)), ohneInnen = this.ohneInnen = geo => ohneKaesten(geo, drinnen);
        Object.entries(byMat).forEach(([k, list]) => own(uvEntzerren(ohneInnen(mergeGeometries(list, false)), M[k]), M[k], !['glas', 'weisslicht', 'lager', 'bernstein', 'padRing', 'zylInnen'].includes(k)));
        // T4-5: Kräne, Antenne, Triebwerk, Ringknoten und Andockmodule: erst das Code-Modell, nach dem Laden das Modell aus der Werkstatt
        this.ersatz = {};
        for (const [art, mats] of Object.entries(ersatzMat)) { const grp = new THREE.Group(); grp.name = 'ersatz:' + art; g.add(grp); this.ersatz[art] = grp;
            Object.entries(mats).forEach(([k, list]) => own(uvEntzerren(ohneInnen(mergeGeometries(list, false)), M[k]), M[k], !['glas', 'weisslicht', 'lager', 'bernstein', 'padRing', 'zylInnen'].includes(k), grp)); }
        this.teileLaden(ersatzPlatz);
        this.haut.geometry = ohneInnen(this.haut.geometry); g.add(this.haut); this.rad = sortierring(M); g.add(this.rad);                                     // T5-1: Scheinwerferkegel und Sortierrad
        // ---- Positionslichter und Arbeitsscheinwerfer ----
        this.blink = [];
        const lampe = (p, c, i, parent, k = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(4 * k, 4 * k, 1); parent.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.35 * k, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); parent.add(b); this.blink.push([s, b, i * 0.6]); };
        navs.forEach(([p, c, k], i) => lampe(p, c, i, g, k));
        for (const [x, y, z] of floods) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.position.set(x, y, z); s.scale.set(3, 3, 1); g.add(s); }
        // grober Kasten um alles (Abstand der Kamera zur Station)
        this.aussenKasten = this.kaesten.concat([[-50, -66, -50, 50, 15, 50]]).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
        this.dock = DOCK.clone(); this.t = 0; this.doorOpen = 0; this.doorWant = 0; this.dynCaps = []; this.gastCaps = [];   // dynCaps: eigenes Schiff am Pad, gastCaps: Aufzugkabine, Besuchsschiff
        this.capsBasis = this.caps.length; this.kloetzeBasis = this.kloetze.length; this.modGruppe = new THREE.Group(); g.add(this.modGruppe); this.ringMod = new THREE.Group(); g.add(this.ringMod); this.modKey = null; this.leds = [];
        this.solarPunkte = this.solarBasis.slice(); this.kabine = new PanoramaKabine(this);
        g.updateMatrixWorld(true);
    }
    // T4-5: Bauteile aus der Modell-Werkstatt (modelle/st-<art>.glb, drei Detailstufen) an alle Plätze setzen.
    // Alle Plätze einer Art werden je Detailstufe und Material zu einem Körper zusammengefasst (wenige Zeichenaufrufe), dann wird das Code-Modell ausgeblendet.
    // Kollision, Bauplan und Positionslichter bleiben beim Code. Fehlt eine Datei, bleibt das Code-Modell stehen.
    teileLaden(plaetze) {
        const HAUT = { rumpf_weiss: 'rumpf', rumpf_grau: 'rumpfD', lack_gelb: 'gelb', lack_orange: 'lackO', metall_dunkel: 'anthrazit', metall_blank: 'metall', warn: 'warn', innen: 'innen', gummi: 'anthrazit', container_weiss: 'cWeiss' };
        const LEUCHT = { licht: 'weisslicht', kern: 'lager', duese: 'lager', anzeige: 'lager', rot: 'rot', gruen: 'gruen', bernstein: 'bernstein' }, ABSTAND = [0, 160, 450], mats = {};
        const mat = n => mats[n] || (mats[n] = n === 'container_weiss' ? Object.assign(this.M.cWeiss.clone(), { vertexColors: true, color: new THREE.Color(1, 1, 1) }) : HAUT[n] ? Object.assign(this.M[HAUT[n]].clone(), { vertexColors: true }) : n.startsWith('leucht_') ? this.M[LEUCHT[n.slice(7)] || 'weisslicht'] : n.startsWith('glas') ? this.M.glas : null);
        this.teileGeladen = this.teileGeladen || {};
        // T4-6: Eckfarben (gebackene Verdeckung) mit der Farbe des Platzes malnehmen – ein Material für alle Container
        const faerben = (geo, c) => { const A = geo.attributes.color; if (!A) return; const k = A.itemSize, f = [c.r, c.g, c.b];
            for (let i = 0; i < A.count; i++) for (let j = 0; j < 3; j++) A.array[i * k + j] = A.normalized ? Math.round(A.array[i * k + j] * f[j]) : A.array[i * k + j] * f[j];
            A.needsUpdate = true; };
        for (const [art, liste] of Object.entries(plaetze)) ladeModell('st-' + art).then(m => { if (!m) return;
            m.updateMatrixWorld(true); const mitte = new THREE.Vector3(); liste.forEach(P => mitte.add(new THREE.Vector3().setFromMatrixPosition(P))); mitte.divideScalar(liste.length);
            const lod = new THREE.LOD(); lod.name = 'teil:' + art; lod.position.copy(mitte); const zurueck = new THREE.Matrix4().makeTranslation(-mitte.x, -mitte.y, -mitte.z); let ok = true;
            for (let i = 0; i < 3; i++) { let stufe = null; m.traverse(o => { if (!stufe && new RegExp('_LOD' + i + '$').test(o.name)) stufe = o; }); if (!stufe) { ok = false; break; }
                const je = {}; stufe.traverse(o => { if (!o.isMesh) return; const n = (o.material && o.material.name) || ''; const basis = o.geometry.clone().applyMatrix4(o.matrixWorld);
                    for (const P of liste) { const geo = this.ohneInnen(basis.clone().applyMatrix4(P).toNonIndexed()).applyMatrix4(zurueck);
                        if (P.farbe && n === 'container_weiss') faerben(geo, P.farbe); (je[n] = je[n] || []).push(geo); } });   // wie beim Code: nichts in Räumen
                const grp = new THREE.Group();
                for (const [n, geos] of Object.entries(je)) { const geo = mergeGeometries(geos, false), mt = mat(n); if (!geo) { ok = false; continue; }
                    const o = new THREE.Mesh(geo, mt || new THREE.MeshStandardMaterial({ vertexColors: true })); const hell = n.startsWith('leucht') || n.startsWith('glas'); o.castShadow = !hell; o.receiveShadow = true; grp.add(o); }
                lod.addLevel(grp, ABSTAND[i]); }
            if (!ok) return;
            this.group.add(lod); lod.updateMatrixWorld(true); if (this.ersatz[art]) this.ersatz[art].visible = false; this.teileGeladen[art] = lod; });
    }
    // gedrehter Klotz für die Kollision: Lage (Drehung und Mitte) und halbe Kantenlängen
    klotz(m, hx, hy, hz) { const e = m.elements; this.kloetze.push({ p: V3(e[12], e[13], e[14]), a: [V3(e[0], e[1], e[2]).normalize(), V3(e[4], e[5], e[6]).normalize(), V3(e[8], e[9], e[10]).normalize()], h: [hx, hy, hz], r: Math.hypot(hx, hy, hz) }); }
    // Teil 3 (T3-5): Astro schwebt knapp über einem Pad und nicht schnell nach oben → dort aufsetzen ({ id, lokal } oder null)
    padLandung(p, v) { const l = this.group.worldToLocal(p.clone()), lv = v.clone().applyQuaternion(ROT.clone().invert());
        for (const P of LANDEPADS) { const [cx, cz] = P.mitte, s = P.s - 0.6; if (Math.abs(l.x - cx) < s && Math.abs(l.z - cz) < s && l.y > 0.1 && l.y < 2.3 && lv.y < 0.8) return { id: P.id, lokal: l }; }
        return null; }
    // Lift eines Pads fährt (Warnrahmen blinkt)
    padSignal(id, an) { const m = this.padWarn[id]; if (m) { m.visible = an; m.material.emissiveIntensity = 1.5 + 2.5 * (Math.sin(this.t * 8) > 0 ? 1 : 0); } }
    // Landepads in Weltkoordinaten (Mitte auf Höhe y über der Platte)
    padPunkt(id, y = 0) { const P = LANDEPADS.find(x => x.id === id); return P ? L2W(V3(P.mitte[0], y, P.mitte[1])) : null; }
    // Außentür einer Pad-Schleuse: 0 = zu, 1 = offen (Flügel gleiten zur Seite)
    padTuer(id, auf) { const T = this.padTueren[id]; if (!T) return; T.auf = auf; for (const m of [T.L, T.R]) { const u = T.mitte + m.userData.sd * (0.76 + auf * 1.5); if (T.ax === 'x') m.position.z = u; else m.position.x = u; } }
    // ---- Fenster: durchsichtig, wenn der Raum dahinter mitgezeichnet wird, sonst leuchtend ----
    fensterDurch(an, raumNah = () => true) { for (const [rid, m] of Object.entries(this.fensterMesh)) m.material = an && raumNah(rid) ? this.glasDurch : this.glasLeucht; }
    // Kamera nah genug, um durch die Fenster in die Räume zu sehen? Dann die nahen Räume drinnen sichtbar schalten (Innenkoordinaten)
    raeumeSichtbar(cam, I, weite = 150) {
        const p = this.group.worldToLocal(cam.getWorldPosition(new THREE.Vector3())), k = this.aussenKasten, d = Math.hypot(Math.max(k[0] - p.x, 0, p.x - k[3]), Math.max(k[1] - p.y, 0, p.y - k[4]), Math.max(k[2] - p.z, 0, p.z - k[5]));
        if (d > weite || !I) return false;
        if (!this.letzteSicht || this.letzteSicht.distanceToSquared(p) > 4) { this.letzteSicht = p.clone(); const [x, y, z] = aussenNachInnen(p.x, p.y, p.z), sicht = 80;
            // T3-8: von draußen nur Räume zeichnen, in die man hineinsehen kann – Räume mit Fenstern (auch das Oberlicht) und die Pad-Schleusen mit ihren Lounges
            if (!this.aussenRaeume) { const S = this.aussenRaeume = new Set(Object.keys(this.fensterMesh)); TUEREN.filter(t => t.aussen).forEach(t => (t.zwischen || []).forEach(r => { S.add(r); (I.nachbarn(r) || []).forEach(q => S.add(q)); })); }
            I.kulisse(sicht, { x, y, z }, sicht + 10, this.aussenRaeume); this.fensterDurch(true, rid => { const [x0, z0, x1, z1] = weltBox(rid); return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(lage(rid).y0 - y, 0, y - lage(rid).y0 - 9), Math.max(z0 - z, 0, z - z1)) < sicht - 5; }); }
        return true;
    }
    // ---- Stations-Module außen (Stufen aus dem Stationsbetrieb), jedes hat seinen festen Platz am Turm (Teil 7) ----
    // Gewächshäuser am Dachrand im Westen, Wohnkapseln am Wohndeck, Batteriekästen auf der Schulter über Luxx, Wassertanks und Reaktor unter dem Turm, Container unter den Speichen,
    // Schmelzofen auf dem Dach, weitere Solarflügel an den Auslegern, kleine Triebwerke um den Antrieb, Schildplatten rund um das Wohndeck.
    ausbau(mod = {}) {
        const key = JSON.stringify(mod); if (key === this.modKey) return; this.modKey = key;
        const G0 = this.modGruppe, M = this.M; this.schildPlatten = 0; G0.clear(); this.ringMod.clear(); this.caps.length = this.capsBasis; this.kloetze.length = this.kloetzeBasis; this.leds = []; const MP = this.modPunkte = {};
        const merk = (teil, p, n) => { (MP[teil] = MP[teil] || []).push({ p: p.clone(), n: n.clone().normalize() }); };
        const lv = id => mod[id] | 0, up = V3(0, 1, 0);
        const mesh = (geo, m, p, q, parent = G0) => { const o = new THREE.Mesh(geo, m); if (p) o.position.copy(p); if (q) o.quaternion.copy(q); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
        const glas = this.hydroGlas || (this.hydroGlas = new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x86efac, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.3 }));
        const fenster = this.wohnLicht || (this.wohnLicht = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe6b0, emissiveIntensity: 2.4 }));
        const reaktorGlut = this.reaktorGlut || (this.reaktorGlut = new THREE.MeshStandardMaterial({ color: 0x02060a, emissive: 0x67e8f9, emissiveIntensity: 2.6 }));
        // Lage am Turm: x = nach außen (raus), y = oben (hoch), z = am Turm entlang (quer); neigung kippt nach außen
        const lageAm = (r, w, y, neigung = 0) => { const raus = pol(1, w, 0), quer = pol(1, w + 90, 0), n = raus.clone().multiplyScalar(Math.sin(neigung)).addScaledVector(up, Math.cos(neigung)), x = V3().crossVectors(n, quer).normalize(); const m = new THREE.Matrix4().makeBasis(x, n, quer).setPosition(pol(r, w, y)); return { m, raus, quer, n, p: pol(r, w, y), an: (a, b, c) => V3(a, b, c).applyMatrix4(m) }; };
        const bau = (L, geo, m) => mesh(geo.applyMatrix4(L.m), m);
        // Hydrokultur: Gewächshaustunnel mit grün leuchtenden Fensterbändern, halb in die Dachschräge eingelassen
        for (let i = 0; i < lv('hydro'); i++) { const L = lageAm(38.8, 157 + i * 16, 13.4, 0.56), R = 2.9, len = 8.2, roehre = (r, l, ...a) => new THREE.CylinderGeometry(r, r, l, 32, 1, ...a).rotateX(Math.PI / 2);
            bau(L, roehre(R, len), M.hautHell); for (const w of [Math.PI * 0.62, Math.PI * 0.92, Math.PI * 1.22]) bau(L, roehre(R + 0.06, len - 1, true, w, 0.62), glas).castShadow = false; for (const d of [-0.5, -0.17, 0.17, 0.5]) bau(L, new THREE.TorusGeometry(R + 0.05, 0.2, 8, 32).translate(0, 0, d * len), M.spant);
            for (const d of [-1, 1]) bau(L, new THREE.SphereGeometry(R, 24, 10).scale(1, 1, 0.35).translate(0, 0, d * len / 2), M.hautMittel); this.caps.push([L.an(0, 0, -len / 2), L.an(0, 0, len / 2), R + 0.3]); merk('hydro', L.an(0, R + 0.1, 0), L.n); }
        // Wohnmodul: Kapseln stecken rund um das Wohndeck im Fensterband und zeigen nach außen, vorn ein großes Fenster
        for (let i = 0; i < lv('wohn'); i++) { const w = 45 + i * 90, L = lageAm(44, w, -6.5), R = 2.7, len = 12, rohr = (r, l, x, ...a) => new THREE.CylinderGeometry(r, r, l, 32, 1, ...a).rotateZ(Math.PI / 2).translate(x, 0, 0);
            bau(L, rohr(R, len, 0), M.hautHell); for (const x of [-3.6, -0.4, 2.8, 6]) bau(L, new THREE.TorusGeometry(R + 0.02, 0.22, 8, 32).rotateY(Math.PI / 2).translate(x, 0, 0), M.spant); bau(L, new THREE.TorusGeometry(R - 0.35, 0.3, 8, 32).rotateY(Math.PI / 2).translate(6.15, 0, 0), M.signal);
            const f = bau(L, new THREE.CircleGeometry(R - 0.6, 32).rotateY(Math.PI / 2).translate(6.12, 0, 0), fenster); f.castShadow = false; for (const a of [0, Math.PI / 3, -Math.PI / 3]) bau(L, new THREE.BoxGeometry(0.14, 2 * R - 1, 0.16).rotateX(a).translate(6.2, 0, 0), M.spant);
            for (const x of [-2, 1.2, 4.4]) for (const s of [-1, 1]) for (const d of [-0.75, 0.75]) bau(L, new THREE.BoxGeometry(0.95, 0.62, 0.1).translate(x + d * 0.95, 0.5, s * (R - 0.02)), fenster).castShadow = false;
            this.caps.push([L.an(-4, 0, 0), L.an(4.2, 0, 0), R + 0.3]); merk('wohn', L.an(5.4, R + 0.1, 0), up); }
        // Batteriebank: Kästen mit grünen Ladeleisten auf der Schulter zwischen Betriebs- und Luxx-Deck
        for (let i = 0; i < lv('batterie'); i++) { const L = lageAm(47.3, 135 + i * 10, -21.9), m = this.ledMat || (this.ledMat = M.gruen.clone()); bau(L, new RoundedBoxGeometry(4, 3.6, 6.4, 2, 0.25), M.spant); bau(L, new THREE.BoxGeometry(0.2, 2.7, 5.6).translate(2, 0, 0), M.hautMittel);
            for (const d of [-1.9, 0, 1.9]) { const l = bau(L, new THREE.BoxGeometry(0.14, 2, 0.28).translate(2.12, 0, d), m); l.castShadow = false; this.leds.push(l); } bau(L, new THREE.BoxGeometry(3, 0.2, 5).translate(0, 1.85, 0), M.signal); this.klotz(L.m, 2.2, 2, 3.3); merk('batterie', L.an(2.2, 0.4, 0.9), L.raus); }
        // Wasser-Recycler: Kugeltanks mit blauem Band unter dem Turm
        for (let i = 0; i < lv('recycler'); i++) { const L = lageAm(31, 90 + i * 90, -51.2); bau(L, new THREE.SphereGeometry(3.2, 32, 20), M.hautHell); bau(L, new THREE.CylinderGeometry(3.28, 3.28, 0.9, 40, 1, true), M.lackB); for (const y of [-0.55, 0.55]) bau(L, new THREE.TorusGeometry(3.24, 0.12, 8, 40).rotateX(Math.PI / 2).translate(0, y, 0), M.spant);
            for (const [x, z] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) bau(L, cyl(0.2, V3(x, 0.4, z), V3(x * 1.1, 4.2, z * 1.1), 8), M.anthrazit); this.caps.push([L.p, L.p.clone().add(V3(0, 1.5, 0)), 3.5]); merk('recycler', L.an(3.3, -0.9, 0), L.raus); }
        // Solarflügel: je Stufe ein weiteres Flügelpaar außen an einem Ausleger, der Ausleger wächst mit
        this.solarPunkte = this.solarBasis.slice(); for (let i = 0; i < lv('solar'); i++) { const f = this.solarPaar(i % 4, 3 + Math.floor(i / 4)); f.teile.forEach(([m, geo]) => mesh(geo, M[m])); f.klotz.forEach(q => this.klotz(...q)); this.solarPunkte.push(f.punkt); mesh(cyl(0.55, f.von, f.bis, 8), M.anthrazit); this.caps.push([f.von, f.bis, 1]); }
        // Reaktor unter dem Turm im Osten: Druckbehälter mit leuchtenden Ringen, darunter Kühlflächen je Stufe
        if (lv('reaktor')) { const n = lv('reaktor'), L = lageAm(32, 0, -52.4), rohr = (r, a, b) => cyl(r, V3(a, 0, 0), V3(b, 0, 0), 36); bau(L, rohr(3.1, -6, 6), M.hautMittel); for (const s of [-1, 1]) bau(L, new THREE.SphereGeometry(3.1, 28, 14).translate(s * 6, 0, 0), M.hautHell); for (const x of [-4.5, 4.5]) { bau(L, cyl(0.7, V3(x, 2.4, 0), V3(x, 5.6, 0), 14), M.anthrazit); bau(L, new THREE.TorusGeometry(3.15, 0.3, 8, 36).rotateY(Math.PI / 2).translate(x, 0, 0), M.spant); }
            for (let i = 0; i < n; i++) bau(L, new THREE.TorusGeometry(3.14, 0.32, 8, 44).rotateY(Math.PI / 2).translate((i - (n - 1) / 2) * 2.4, 0, 0), reaktorGlut).castShadow = false;
            for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i - (n - 1) / 2) * 4.2; bau(L, uvs(new THREE.BoxGeometry(3.6, 7, 0.22), 1, 2).translate(x, -6.6, s * 1.6), M.kuehler); bau(L, cyl(0.16, V3(x, -2.6, s * 1.6), V3(x, -3.4, s * 1.6), 8), M.metall); this.klotz(new THREE.Matrix4().makeTranslation(...L.an(x, -6.6, s * 1.6).toArray()), 1.8, 3.5, 0.3); }
            this.caps.push([L.an(-6, 0, 0), L.an(6, 0, 0), 3.5]); for (const s of [-1, 1]) merk('reaktor', L.an(s * 3.5, 0, s * 3.3), V3(0, 0, s)); }
        // Schmelzofen auf dem Dach, glühende Öffnung, Schlote je Stufe
        if (lv('raffinerie')) { const L = lageAm(27.5, 13, STATION.dach + PLATTE + 2), glut = this.ofenGlut || (this.ofenGlut = new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 }));
            bau(L, new RoundedBoxGeometry(5, 4, 7.4, 2, 0.4), M.hautMittel); bau(L, new THREE.BoxGeometry(5.3, 0.4, 7.7).translate(0, -1.6, 0), M.spant); bau(L, new THREE.BoxGeometry(0.2, 1.3, 3.6).translate(2.5, 0.2, 0), M.spant); bau(L, new THREE.BoxGeometry(0.16, 0.8, 3.1).translate(2.6, 0.2, 0), glut).castShadow = false;
            for (let k = 0; k < lv('raffinerie'); k++) { const z = -2.4 + k * 2.4; bau(L, cyl(0.62, V3(-1.2, 1.9, z), V3(-1.2, 5.4, z), 16), M.anthrazit); bau(L, new THREE.TorusGeometry(0.64, 0.12, 8, 20).rotateX(Math.PI / 2).translate(-1.2, 5.3, z), M.signal); bau(L, new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2).translate(-1.2, 5.42, z), glut).castShadow = false; this.caps.push([L.an(-1.2, 2, z), L.an(-1.2, 5, z), 0.8]); }
            this.klotz(L.m, 2.7, 2.1, 3.9); merk('raffinerie', L.an(1, 2.05, 0), up); }
        // Strahlungsschild (T2-6): bleigraue Platten mit gelben Rändern, je Stufe ein Kranz mehr
        if (lv('schild')) { if (!this.schildM) { this.schildM = M.spant.clone(); this.schildM.color.setHex(0x59636e); this.schildRand = M.gelb.clone(); } const S = schildRing(lv('schild')); this.schildPlatten = S.n; mesh(S.platten, this.schildM, null, null, this.ringMod); mesh(S.rand, this.schildRand, null, null, this.ringMod); }
        // Antrieb: seit Teil 13 nur noch zum Ansehen (die Station bleibt am Mond), deshalb immer gleich: vier kleine Ionentriebwerke außen am Gehäuse, die Düsen glimmen
        { const n = 2; if (this.ionGlut) this.ionGlut.emissiveIntensity = 1.6; const klein = this.ionKlein || (this.ionKlein = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x93c5fd, emissiveIntensity: 3 }));
            for (let i = 0; i < 2 * n; i++) { const L = lageAm(22, 22.5 + (Math.floor(i / 2) + (i % 2) * 4) * 45, -55.5); bau(L, cyl(1.5, V3(0, 3.2, 0), V3(0, -2, 0), 24), M.hautMittel); bau(L, new THREE.SphereGeometry(1.5, 20, 10).translate(0, 3.2, 0), M.hautHell); bau(L, new THREE.TorusGeometry(1.52, 0.16, 8, 24).rotateX(Math.PI / 2), M.signal); bau(L, new THREE.BoxGeometry(2, 2.4, 0.8).translate(-1.6, 1, 0), M.spant);
                bau(L, new THREE.CylinderGeometry(1.1, 1.75, 2.6, 24, 1, true).translate(0, -3.3, 0), M.metall); const g = bau(L, new THREE.CircleGeometry(1.2, 24).rotateX(Math.PI / 2).translate(0, -2.6, 0), klein); g.castShadow = false; this.caps.push([L.an(0, 3.2, 0), L.an(0, -3.6, 0), 1.9]); merk('antrieb', L.an(1.55, 1.4, 0), L.raus); } }
        // Lagermodul: je Stufe hängt ein Gestell mit vier Containern unter einer Speiche des Tragrings
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss]; for (let i = 0; i < lv('lager'); i++) { const L = lageAm(63, 90 + i * 90, STATION.ring.y - 5); bau(L, new THREE.BoxGeometry(7.2, 0.6, 10.6), M.spant); for (const x of [-2.6, 2.6]) for (const z of [-1, 1]) bau(L, cyl(0.24, V3(x, 0.2, z * 3.6), V3(x, 4.4, z * 0.9), 8), M.anthrazit);
            for (const x of [-3.4, 3.4]) for (const z of [-5.1, 0, 5.1]) bau(L, new THREE.BoxGeometry(0.3, 5.9, 0.3).translate(x, -3, z), M.signal); for (let c = 0; c < 4; c++) bau(L, uvs(new THREE.BoxGeometry(6.2, 2.6, 4.6), 2.4, 1).translate(0, -1.65 - Math.floor(c / 2) * 2.7, (c % 2 - 0.5) * 5), CC[(i + c) % 4]);
            this.klotz(L.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -2.8, 0)), 3.8, 3.2, 5.5); merk('lager', L.an(3.3, -3, 2.5), L.raus); }
        G0.updateMatrixWorld(true);
    }
    update(dt, state) {
        this.t += dt; if (this.rad) this.rad.rotation.y = this.t * 0.02; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.portRings.forEach((r, k) => { r.material.emissiveIntensity = 0.9 + (0.5 + 0.5 * Math.sin(this.t * 3 + k)) * 0.9; });
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.M.padRing.emissiveIntensity = 1.6 + pulse * 0.8;
        this.ausbau((state.betrieb && state.betrieb.mod) || {}); if (this.ledMat) this.ledMat.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(this.t * 1.6));
        this.doorOpen += (this.doorWant - this.doorOpen) * Math.min(1, dt * 3); this.doorL.position.x = AXM - 1.15 - this.doorOpen * 2.2; this.doorR.position.x = AXM + 1.15 + this.doorOpen * 2.2;
        this.alLight.material.emissive.setHex(this.doorWant ? 0xfacc15 : 0x4ade80);
    }
    // Teil 2 (T2-5): wo ein Schaden sitzt → { p, n } in Weltkoordinaten
    schadenPunkt(sc) {
        const L = (this.modPunkte || {})[sc.teil]; let e;
        if (L && L.length) e = L[sc.i % L.length];
        else if (sc.teil === 'solar') e = this.solarPunkte[sc.s % this.solarPunkte.length];
        else e = this.rumpfPunkte[sc.s % this.rumpfPunkte.length];
        return { p: this.group.localToWorld(e.p.clone()), n: e.n.clone().applyQuaternion(this.group.quaternion) };
    }
    // Hindernisse in Stationskoordinaten: der Turm (Drehprofil), Kästen (Räume, Pads, Stege), gedrehte Klötze (Solarflügel, Container, Knoten) und Kapseln (Masten, Tanks, Module)
    trifft(origin, dir, range) {
        const o = this.group.worldToLocal(origin.clone()), d = dir.clone().applyQuaternion(ROT.clone().invert()), p = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), caps = this.caps.concat(this.dynCaps, this.gastCaps);
        for (let t = 0; t <= range; t += 0.4) { p.copy(o).addScaledVector(d, t);
            for (const b of this.kaesten) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return this.group.localToWorld(p.clone());
            for (const [a, b, r] of caps) { ab.subVectors(b, a); ap.subVectors(p, a); const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, k); if (p.distanceTo(q) < r) return this.group.localToWorld(p.clone()); }
            if (this._ring(p, q, 0)) return this.group.localToWorld(p.clone());
            if (this._turm(p) < 0 || this.kloetze.some(K => K.p.distanceToSquared(p) < K.r * K.r && K.a.every((a, i) => Math.abs(ap.subVectors(p, K.p).dot(a)) < K.h[i]))) return this.group.localToWorld(p.clone()); }
        return null;
    }
    collide(p, vel, pad = 0) {
        if (this.orte && this.orte.some(o => o.collide(p, vel, pad))) return;                // Teil 12 und 13: Nordstern-Werft und Raffinerie, weit weg von Depot-01
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const b of this.kaesten) { const tiefe = [lp.x - b[0] + pad, b[3] + pad - lp.x, lp.y - b[1] + pad, b[4] + pad - lp.y, lp.z - b[2] + pad, b[5] + pad - lp.z]; if (Math.min(...tiefe) <= 0) continue;
            const i = tiefe.indexOf(Math.min(...tiefe)); n.set(0, 0, 0).setComponent(i >> 1, i & 1 ? 1 : -1); push(n, tiefe[i]); }
        for (const [a, b, r] of this.caps.concat(this.dynCaps, this.gastCaps)) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r + pad && d > 1e-4) push(n.multiplyScalar(1 / d), r + pad - d); }
        for (const K of this.kloetze) { ap.subVectors(lp, K.p); if (ap.lengthSq() > (K.r + pad) ** 2) continue; let i = -1, t = 1e9, v = 1; K.a.forEach((a, k) => { const w = ap.dot(a), f = K.h[k] + pad - Math.abs(w); if (f < t) { t = f; i = k; v = w < 0 ? -1 : 1; } }); if (t > 0) push(n.copy(K.a[i]).multiplyScalar(v), t); }
        { const d = this._turm(lp, n); if (d < pad) push(n, pad - d); }                     // Turm: quer zur Außenwand hinaus
        const rg = this._ring(lp, q, pad); if (rg) { n.subVectors(lp, q); const d = n.length(); if (d > 1e-4) push(n.multiplyScalar(1 / d), rg.r + pad - d); }
        if (hit) { p.copy(this.group.localToWorld(lp)); vel.copy(lv.applyQuaternion(ROT)); }
    }
    // Alter Spielstand: Stelle liegt im Turm (vor dem Umbau war dort Weltall) → darüber oder daneben ins Freie setzen; true, wenn verschoben
    freistellen(p) { const l = this.group.worldToLocal(p.clone()), r = Math.hypot(l.x, l.z); if (this._turm(l) > 3) return false;
        if (l.y > -12 || r < 1) l.y = 45; else { l.x *= 75 / r; l.z *= 75 / r; } p.copy(this.group.localToWorld(l)); return true; }
    // Abstand eines Punkts zum Turm samt Antrieb (kleiner als 0 = darin); n = Richtung hinaus
    _turm(p, n = null) {
        const r = Math.hypot(p.x, p.z), y = p.y; if (y > 60 || y < -110 || r > 100) return 1e3; let best = 1e9, nr = 0, ny = 1, innen = false;
        for (let i = 0; i < KOERPER.length; i++) { const [r0, y0] = KOERPER[i], [r1, y1] = KOERPER[(i + 1) % KOERPER.length]; if ((y0 > y) !== (y1 > y) && r < r0 + (r1 - r0) * (y - y0) / (y1 - y0)) innen = !innen;
            if (!r0 && !r1) continue; const dr = r1 - r0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((r - r0) * dr + (y - y0) * dy) / (dr * dr + dy * dy))), er = r - r0 - dr * t, ey = y - y0 - dy * t, d = Math.hypot(er, ey); if (d < best) { best = d; if (d > 1e-4) { nr = er / d; ny = ey / d; } } }
        if (n) { const v = innen ? -1 : 1, k = r > 1e-4 ? nr * v / r : 0; n.set(p.x * k, ny * v, p.z * k); if (n.lengthSq() < 1e-6) n.set(0, 1, 0); n.normalize(); } return innen ? -best : best;
    }
    // nächster Ring, den ein Punkt berührt (q = nächster Punkt auf der Ringmitte) – oder null
    _ring(p, q, pad) {
        let best = null; const v = new THREE.Vector3();
        for (const R of this.ringe || []) { v.subVectors(p, R.c); const h = v.dot(R.n); v.addScaledVector(R.n, -h); const l = v.length(); if (l < 1e-4) continue;
            const cx = R.c.x + v.x / l * R.R, cy = R.c.y + v.y / l * R.R, cz = R.c.z + v.z / l * R.R, d = Math.hypot(p.x - cx, p.y - cy, p.z - cz);
            if (d < R.r + pad && (!best || d - R.r < best.d)) { best = { d: d - R.r, r: R.r }; q.set(cx, cy, cz); } }
        return best;
    }
    nearestPort(p) { let best = PORTS[0], bd = Infinity; for (const q of PORTS) { const d = p.distanceToSquared(q); if (d < bd) { bd = d; best = q; } } return best; }
    inRecycler(p) { return PORTS.some(q => p.distanceTo(q) < 5.2); }
    atAirlock(p) { return p.distanceTo(AIRLOCK) < 9; }
    // Ladefeld: an der Schleuse und den Abgabeports lädt der Anzug-Akku
    imLadefeld(p) { return p.distanceTo(AIRLOCK) < 45 || PORTS.some(q => p.distanceTo(q) < 30); }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 6; }
}
