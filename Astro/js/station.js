// Astro räumt auf – „Wertstoffhof Orbit 1“, Teil 3: die Außenhülle aus dem Grundriss (T3-4), seit T3-9 nach Julians Vorlage.
// Jeder Raum bekommt außen eine Hülle genau um seine Wände; Fenster sind echte Öffnungen an denselben Stellen wie drinnen (von außen sieht man hinein).
// Darüber liegt der Hauptzylinder längs der Streben C und D (Hub, Werkstatt, Annahme darin); wo Räume herausragen, ist er offen. Auf der Südseite
// die vier Abgabeports und der Schriftzug, oben ein Dachdeck mit Containern und Kränen, am Westende der Triebwerksblock, darunter der große Ring
// mit gelben Knoten, Andockmodulen und Speichen, Solarmasten oben und unten. Vier Streben mit Lounges, acht offene Landepads mit Stegen.
// Eigene Koordinaten = Stationskoordinaten von innen, nur verschoben (Mitte des Hubs im Ursprung): +X zeigt zu Sektor 1 (Strebe D), +Z nach Norden (Strebe A).
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { tiefenRang, uvEntzerren } from './kern/flaechen.js';
import { ladeModell } from './kern/asset.js';
import { prep } from './models.js';
import { STATION, DECK, HUELLE, LANDEPADS, HALLE, ZYLINDER, innenNachAussen, aussenNachInnen } from './daten/station.js';
import { zylinderHaut, lichtkegel, sortierrad, SPANTEN, PLATTE, RAD } from './aussenhuelle.js';
import { ohneKaesten } from './kern/schneiden.js';
import { anbauHaut, TAFEL, KENNUNG } from './anbauten.js';
import { RAEUME, fensterWelt, weltBox, TUEREN, lage } from './daten/raeume.js';

const ANG = 0.35;
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ANG);     // lokal +X → Richtung Sektor 1
const L2W = v => v.clone().applyQuaternion(ROT);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const KASTEN = Object.fromEntries(HUELLE.map(h => [h.id, h.box])), INNEN = Object.fromEntries(HUELLE.map(h => [h.id, h.innen]));
export const stationsPunkt = (x, y, z) => L2W(V3(x, y, z));
export const innenPunkt = (x, y, z) => L2W(V3(...innenNachAussen(x, y, z)));
// Innenkoordinaten → Welt (für das gemeinsame Zeichnen von innen und außen)
export const INNEN_DREHUNG = ROT.clone(), INNEN_WINKEL = -ANG;                                   // Drehung innen → Welt (um die Hochachse)
export const INNEN_MATRIX = new THREE.Matrix4().makeRotationFromQuaternion(ROT).multiply(new THREE.Matrix4().makeTranslation(-DECK.mitte[0], 0, -DECK.mitte[1]));
const ZY = ZYLINDER, ZR = ZY.r;
// Punkt und Richtung auf dem Hauptzylinder: Winkel ph von +z (Süd/Nord-Seite) nach +y (oben) gemessen
const zylP = (x, ph, r = ZR) => V3(x, ZY.y + r * Math.sin(ph), ZY.z + r * Math.cos(ph)), zylN = ph => V3(0, Math.sin(ph), Math.cos(ph));
const zylZ = (y, seite = -1) => ZY.z + seite * Math.sqrt(Math.max(0, ZR * ZR - (y - ZY.y) ** 2));   // Außenfläche bei Höhe y (Süd −1, Nord +1)
// Kasten ganz im Zylinder (von außen nicht zu sehen)?
const imZylinder = b => { const ny = [b[1], b[4]], nz = [b[2], b[5]]; return b[0] >= ZY.x[0] - 2.5 && b[3] <= ZY.x[1] + 2.5 && ny.every(y => nz.every(z => Math.hypot(y - ZY.y, z - ZY.z) <= ZR - 0.3)); };
const zylKern = b => b[3] > ZY.x[0] && b[0] < ZY.x[1] && Math.hypot(Math.max(b[1] - ZY.y, 0, ZY.y - b[4]), Math.max(b[2] - ZY.z, 0, ZY.z - b[5])) < ZR + 0.5;   // Kasten berührt den Zylinder
const SI = INNEN.schleuse, AXM = (SI[0] + SI[3]) / 2, AZ = zylZ(2) - 0.7, AZ0 = KASTEN.schleuse[2];   // äußere Schleusentür: am Ende eines kurzen Tunnels durch die Zylinderhülle
const HZ = HALLE.portZ, PS = HALLE.portR, PY = HALLE.portY;                                     // Abgabeports auf der Südseite des Zylinders
export const PORTS = HALLE.ports.map(x => L2W(V3(x, PY, HZ - 3.2 * PS)));                       // Mündungen der Abgabeports
export const REC_POS = PORTS[1];                                                              // (für alte Aufrufe)
export const AIRLOCK = L2W(V3(AXM, 2, AZ - 3.1));                                               // vor der äußeren Schleusentür
export const AIRLOCK_AUS = L2W(V3(0, 0, -1));                                                   // Blickrichtung aus der Schleuse
export const SPAWN = L2W(V3(38, 10, -70));
export const GATE_POS = L2W(V3(30, 26, -84));
const PC2 = LANDEPADS.find(p => p.id === 'C2'), PB1 = LANDEPADS.find(p => p.id === 'B1');
export const DOCK = L2W(V3(PC2.mitte[0], 10, PC2.mitte[1]));                                    // über Pad C2 (eigenes Schiff, Drohnen)
export const DOCK_AUS = L2W(V3(-1, 0, 0));                                                      // vom Pad weg (nach Westen)
export const FRACHT_DOCK = L2W(V3(PB1.mitte[0], 6, PB1.mitte[1]));                             // der Versorgungsfrachter landet auf Pad B1
export const FRACHT_AUS = L2W(V3(-0.7, 0.35, -0.7).normalize());
export const EINSCHLAG = L2W(V3(-60, 42, 4));                                                  // Ziel trudelnder Satelliten (über dem Hub)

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

export class Station {
    constructor(scene, quality) {
        this.scene = scene; const g = this.group = new THREE.Group(); g.quaternion.copy(ROT); scene.add(g);
        this.caps = []; this.kaesten = []; this.teile = []; this.huelle = HUELLE; this.rumpfPunkte = []; this.solarBasis = []; this.wandStuecke = {}; this.fensterMesh = {}; this.padTueren = {}; this.padWarn = {};
        const teil = (art, id = art) => this.teile.push({ art, id });            // Bauteil-Liste (Prüfung gegen den Bauplan)
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('mli', { repeat: 1, ao: true, color: 0xe2e5e8, env: 0.7 }),
            lackG: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }), lackO: pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }), lackB: pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }), paneel: pbr('paneel', { repeat: 1, ao: true, color: 0xc9ccc6, env: 0.8 }), gitter: pbr('gitter', { repeat: 1, color: 0x7a8088, env: 0.7 }),
            glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x8fb0e0, emissiveIntensity: 0.5, envMapIntensity: 1.5 }),
            innen: new THREE.MeshStandardMaterial({ color: 0x353b42, metalness: 0.4, roughness: 0.7 }),
            gruen: new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), weisslicht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 3 }),
            lager: new THREE.MeshStandardMaterial({ color: 0x02121a, emissive: 0x38bdf8, emissiveIntensity: 2.2 }), rot: new THREE.MeshStandardMaterial({ color: 0x1a0505, emissive: 0xef4444, emissiveIntensity: 2.5 }),
            bernstein: new THREE.MeshStandardMaterial({ color: 0x1a1005, emissive: 0xf59e0b, emissiveIntensity: 2.6 }), padRing: new THREE.MeshStandardMaterial({ color: 0x021416, emissive: 0x2dd4bf, emissiveIntensity: 2.2 }),
            schlund: new THREE.MeshStandardMaterial({ color: 0x050302, emissive: 0xff7a1a, emissiveIntensity: 0.08, roughness: 0.9 }),
        };
        { const glatt = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.7 }); M.hautHell = glatt(0xa9b0b7, 0.5, 0.25); M.hautMittel = glatt(0x727b85, 0.45, 0.35); M.rumpfZ = glatt(0x272d34, 0.5, 0.5); M.spant = glatt(0x3a424c, 0.4, 0.6); M.signal = glatt(0xd9691e, 0.45, 0.15); M.rumpf = glatt(0xa4abb2, 0.5, 0.25); M.rumpfD = glatt(0x5f6872, 0.45, 0.4); }   // T5-1/T5-2: glatte Außenhaut statt Fliesentextur
         M.zylInnen = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });   // Innenseite des Zylinders dunkel: durch Spalten zwischen den Räumen sieht man nur Schwarz wie früher
        // T4-5: die beiden folgenden Materialien standen bis 1.40 versehentlich im Kommentar oben (Teile in rumpfD waren dadurch weiß und unbeleuchtet)
        M.fensterZ = new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xffd9a0, emissiveIntensity: 1.3, roughness: 0.3, metalness: 0.4 });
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
            const [X0, Y0, Z0, X1, Y1, Z1] = h.box, [ix0, iy0, iz0, ix1, iy1, iz1] = h.innen, mat = 'rumpfZ', art = h.art === 'raum' ? 'hub' : h.art, vst = imZylinder(h.box);   // T3-9: vst = im Hauptzylinder versteckt (ohne Außenschmuck)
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
            // obere Etage auf Stützen, wo darunter kein Raum ist
            if (h.y0 > 0.1) { const pts = []; for (let x = X0 + 1.2; x <= X1 - 1.19; x += Math.max(6, (X1 - X0 - 2.4) / Math.ceil((X1 - X0 - 2.4) / 11))) for (const z of [Z0 + 1.2, Z1 - 1.2]) pts.push([x, z]);
                for (const [x, z] of pts) { if (HUELLE.some(o => o.y0 < 0.1 && x > o.box[0] - 0.8 && x < o.box[3] + 0.8 && z > o.box[2] - 0.8 && z < o.box[5] + 0.8) || imInnern(x, 2, z)) continue;
                    put('anthrazit', cyl(0.55, V3(x, -1.5, z), V3(x, Y0, z), 12)); bx('rumpfD', 1.8, 0.6, 1.8, x, Y0 - 0.3, z); bx('rumpfD', 1.6, 0.5, 1.6, x, -1.25, z); this.caps.push([V3(x, -1.5, z), V3(x, Y0, z), 0.6]); } }
            // Streben: Spanten außen herum, Leitungen auf dem Dach, Träger darunter
            if (h.art === 'strebe' && !vst) { const lang = ix1 - ix0 > iz1 - iz0, [l0, l1] = lang ? [ix0, ix1] : [iz0, iz1];
                for (let t = l0 + 3; t < l1 - 2; t += 6) { const fp = lang ? [t - 0.6, Y0 - 0.4, Z0 - 0.4, t + 0.6, Y1 + 0.4, Z1 + 0.4] : [X0 - 0.4, Y0 - 0.4, t - 0.6, X1 + 0.4, Y1 + 0.4, t + 0.6];
                    if (HUELLE.some(o => o !== h && schnitt(fp, o.box)) || zylKern(fp)) continue;
                    const q = 0.4; if (lang) { bb('spant', [t - 0.35, Y1, Z0 - q, t + 0.35, Y1 + q, Z1 + q], 4); bb('spant', [t - 0.35, Y0 - q, Z0 - q, t + 0.35, Y0, Z1 + q], 4); bb('spant', [t - 0.35, Y0, Z0 - q, t + 0.35, Y1, Z0], 4); bb('spant', [t - 0.35, Y0, Z1, t + 0.35, Y1, Z1 + q], 4); }
                    else { bb('spant', [X0 - q, Y1, t - 0.35, X1 + q, Y1 + q, t + 0.35], 4); bb('spant', [X0 - q, Y0 - q, t - 0.35, X1 + q, Y0, t + 0.35], 4); bb('spant', [X0 - q, Y0, t - 0.35, X0, Y1, t + 0.35], 4); bb('spant', [X1, Y0, t - 0.35, X1 + q, Y1, t + 0.35], 4); } }
                const m0 = lang ? (Z0 + Z1) / 2 : (X0 + X1) / 2, P = (t, y, s) => lang ? V3(t, y, m0 + s) : V3(m0 + s, y, t);
                for (const s of [-1.3, 1.3]) { const a = P(l0 + 0.5, Y1 + 0.75, s), b = P(l1 - 0.5, Y1 + 0.75, s); rod('metall', a, b, 0.32, 10); this.caps.push([a, b, 0.4]); }
                for (let t = l0 + 6; t < l1 - 3; t += 12) bx('hautMittel', lang ? 1.2 : 3.6, 0.5, lang ? 3.6 : 1.2, lang ? t : m0, Y1 + 0.35, lang ? m0 : t);
                truss(P(l0 + 1, Y0 - 1.8, 0), P(l1 - 1, Y0 - 1.8, 0), 1.6, 'anthrazit', 0.13); { const a = P(l0 + 1, Y0 - 2.7, -0.9), b = P(l1 - 1, Y0 - 0.9, 0.9); this.kaesten.push([a.x, a.y, a.z, b.x, b.y, b.z]); } }
            // Lounges: Dachkanzel mit Positionslichtern
            if (h.art === 'lounge') { put('spant', rumpfGeo(rechteck(X0 + 1.5, Z0 + 1.5, X1 - 1.5, Z1 - 1.5, 2), Y1, Y1 + 1.1, 0.4)); put('padRing', rumpfGeo(rechteck(X0 + 3.35, Z0 + 3.35, X1 - 3.35, Z1 - 3.35, 2), Y1 + 1.1, Y1 + 1.24, 0)); put('hautMittel', rumpfGeo(rechteck(X0 + 3.5, Z0 + 3.5, X1 - 3.5, Z1 - 3.5, 2), Y1 + 1.1, Y1 + 2.2, 0.4)); this.kaesten.push([X0 + 1.5, Y1 - 0.5, Z0 + 1.5, X1 - 1.5, Y1 + 1.1, Z1 - 1.5], [X0 + 3.5, Y1, Z0 + 3.5, X1 - 3.5, Y1 + 2.2, Z1 - 3.5]);
                [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]].forEach(([x, z], i) => navs.push([V3(x, Y1 + 0.5, z), i % 2 ? 0x22c55e : 0xef4444])); }
            // Pad-Schleusen: Außentür (öffnet sich, wenn Astro davorsteht), Rahmen, Lampe, Schild
            if (h.art === 'padschleuse') { const s = h.tuer, ax = s[0], n = s[1] === '0' ? -1 : 1, mx = (ix0 + ix1) / 2, mz = (iz0 + iz1) / 2, at = ax === 'x' ? (n < 0 ? X0 : X1) + n * 0.12 : (n < 0 ? Z0 : Z1) + n * 0.12;
                const B = (u0, u1, y0, y1, d = 0.3) => ax === 'x' ? [Math.min(at, at + n * d), y0, mz + u0, Math.max(at, at + n * d), y1, mz + u1] : [mx + u0, y0, Math.min(at, at + n * d), mx + u1, y1, Math.max(at, at + n * d)];
                bb('signal', B(-1.95, -1.5, 0, 3.5), 4); bb('signal', B(1.5, 1.95, 0, 3.5), 4); bb('signal', B(-1.95, 1.95, 3.1, 3.5), 4); bb('warn', B(-1.5, 1.5, -0.02, 0.06, 0.6), 2);
                // Türflügel (bewegen sich: padTuer) – außen vor der Öffnung
                const fl = sd => { const T = (b, h, d, u, y) => new THREE.BoxGeometry(ax === 'x' ? d : b, h, ax === 'x' ? b : d).translate(ax === 'x' ? 0 : u, y, ax === 'x' ? u : 0), m = own(mergeGeometries([T(1.52, 3.1, 0.1, 0, 0), T(1.3, 1.2, 0.16, 0, 0.8), T(1.3, 0.5, 0.16, 0, -0.2), T(1.3, 0.75, 0.16, 0, -1)], false), M.hautMittel); m.position.set(ax === 'x' ? at + n * 0.08 : mx, 1.55, ax === 'x' ? mz : at + n * 0.08); m.userData.sd = sd; return m; };
                this.padTueren[h.pad] = { L: fl(-1), R: fl(1), ax, mitte: ax === 'x' ? mz : mx, auf: 0 }; this.padTuer(h.pad, 0);
                const AN = (u, y, d) => ax === 'x' ? V3(at + n * d, y, mz + u) : V3(mx + u, y, at + n * d); bb('spant', B(-1.8, 1.8, 3.72, 4.68, 0.2), 4); bb('weisslicht', B(-1.3, 1.3, 3.5, 3.58, 0.34), 4); for (const u of [-1.72, 1.72]) bb('padRing', B(u - 0.04, u + 0.04, 0.4, 3.0, 0.33), 4); navs.push([AN(1.62, 4.2, 0.28), 0xf59e0b, 0.25]);   // Schildkasten, Leuchte über der Tür, kleines Blinklicht daneben
                const sch = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.8), (t => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.8, roughness: 0.6 }))(stencil([['PAD ' + h.pad, 120, 0.55]], 512, 144, '#ffb45e', 'rgba(20,25,31,1)')));
                sch.position.copy(AN(-0.1, 4.2, 0.22)); sch.lookAt(sch.position.clone().add(ax === 'x' ? V3(n, 0, 0) : V3(0, 0, n))); g.add(sch); }
        }
        // T5-2: Platten, Kanten, Dächer und Lichtlinien auf allen Räumen, die aus dem Hauptzylinder ragen; Dachränder sind fest
        const wandLicht = []; for (const h of HUELLE) { if (imZylinder(h.box)) continue; const lang = b => b[3] - b[0] > b[5] - b[2];
            for (const b of anbauHaut(put, h, { waende: this.wandStuecke[h.id], fenster: FENSTER.filter(f => f.raum === h.id), kaesten: HUELLE.filter(o => o !== h).map(o => o.box).concat(SCHAECHTE), rnd: zufall('anbau-' + h.id), ohneLoecher, schnitt, imZylinder, licht: wandLicht })) {
                const y = (b[1] + b[4]) / 2, mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2; this.caps.push(lang(b) ? [V3(b[0] + 0.5, y, mz), V3(b[3] - 0.5, y, mz), 0.6] : [V3(mx, y, b[2] + 0.5), V3(mx, y, b[5] - 0.5), 0.6]); } }
        // Fenster je Raum zu einem Teil zusammenfassen (Material wechselt: leuchtend oder durchsichtig)
        for (const [rid, list] of Object.entries(glasStuecke)) { const m = own(mergeGeometries(list, false), this.glasLeucht, false); m.userData.fenster = rid; this.fensterMesh[rid] = m; }

        // ---- Luftschleuse des Hubs: Tür in der Südwand, Rahmen, Plattform ----
        teil('luftschleuse');
        // T3-9: kurzer Tunnel von der Schleusentür im Raum bis hinaus durch die Zylinderhülle (Wände, Dach, Boden), außen die Tür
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
            const top = new THREE.Mesh(new THREE.PlaneGeometry(2 * s - 1.2, 2 * s - 1.2).rotateX(-Math.PI / 2), tiefenRang(new THREE.MeshStandardMaterial({ map: padTex(P.id, P.klein), roughness: 0.82, metalness: 0.3 }), 'lack', true)); top.position.set(cx, 0.005, cz); { const w = P.weg, n = w.length; top.rotation.y = Math.atan2(-Math.sign(w[n - 1][0] - w[n - 2][0]), -Math.sign(w[n - 1][1] - w[n - 2][1])); } top.receiveShadow = true; g.add(top);   // Schrift lesbar, wenn man vom Steg kommt
            put('padRing', new THREE.TorusGeometry(s * 0.72, 0.09, 6, 96).rotateX(Math.PI / 2).translate(cx, 0.04, cz));
            { const h = (2 * s - 1.2) * (P.klein ? 0.2 : 0.16), q = []; for (const [w, d, x, z] of [[2 * h, 0.25, 0, -h], [2 * h, 0.25, 0, h], [0.25, 2 * h, -h, 0], [0.25, 2 * h, h, 0]]) q.push(new THREE.BoxGeometry(w, 0.12, d).translate(x, 0, z));
                ersatzArt = 'luke'; platz('luke', new THREE.Matrix4().makeTranslation(cx, 0, cz).multiply(new THREE.Matrix4().makeScale(h / 6.208, h / 6.208, h / 6.208))); ersatzArt = null;   // T4-6: Lukenring des Lifts (kein Ersatz im Code)
                const wm = new THREE.Mesh(mergeGeometries(q, false), new THREE.MeshStandardMaterial({ color: 0x1a1005, emissive: 0xff9a1a, emissiveIntensity: 3 })); wm.position.set(cx, 0.07, cz); wm.visible = false; g.add(wm); this.padWarn[P.id] = wm; }   // Lift-Warnrahmen um die Hubplattform
            ersatzArt = 'pad'; for (const sd of [-1, 1]) for (let t = -s + 5; t <= s - 5 + 1e-6; t += 5) { put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + t, 0.07, cz + sd * (s - 0.5))); put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + sd * (s - 0.5), 0.07, cz + t)); } ersatzArt = null;
            // Flutlichtmasten an den Ecken weg vom Steg (Ankunftsrichtung = letztes Stück des Stegs)
            const weg = P.weg, wl = weg.length, dx = Math.sign(weg[wl - 1][0] - weg[wl - 2][0]), dz = Math.sign(weg[wl - 1][1] - weg[wl - 2][1]); for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (ex === -dx && dx || ez === -dz && dz) continue; const x = cx + ex * (s - 1.6), z = cz + ez * (s - 1.6);
                rod('anthrazit', V3(x, 0, z), V3(x, 7, z), 0.16, 8); bx('lackG', 0.9, 0.4, 0.9, x, 7.1, z); floods.push([x, 7.4, z]); navs.push([V3(x, 7.6, z), 0xffffff]); this.caps.push([V3(x, 0, z), V3(x, 7.3, z), 0.6]); }
            // Steg (Gitterboden, Geländer, blaue Leuchten) und Träger darunter
            for (const S of P.stege) { const { x0, x1, z0, z1 } = S;
                VOLL('anthrazit', [x0, -0.45, z0, x1, -0.02, z1]); put('gitter', new THREE.BoxGeometry(x1 - x0 - 0.2, 0.04, z1 - z0 - 0.2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2));
                const lang = S.lang, L = lang ? x1 - x0 : z1 - z0;
                for (const sd of [-1.25, 1.25]) { const A = lang ? V3(x0 + 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z0 + 0.1), B = lang ? V3(x1 - 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z1 - 0.1); 
                    // Geländer nur an freien Kanten: wo ein anderer Steg anschließt (Ecke vor der Tür zu Pad C2), bleibt der Weg offen
                    const N = Math.max(2, Math.round((L - 0.2) / 0.1)), q = A.clone(), belegt = i => { q.lerpVectors(A, B, i / N); return P.stege.some(o => o !== S && q.x > o.x0 + 0.3 && q.x < o.x1 - 0.3 && q.z > o.z0 + 0.3 && q.z < o.z1 - 0.3); };
                    for (let i = 0, an = -1; i <= N + 1; i++) { const frei = i <= N && !belegt(i); if (frei && an < 0) an = i; if (frei || an < 0) continue; const a = A.clone().lerp(B, an / N), b = A.clone().lerp(B, (i - 1) / N), l = a.distanceTo(b); an = -1; if (l < 0.3) continue;
                        rod('signal', a, b, 0.045, 8); rod('spant', a.clone().setY(0.6), b.clone().setY(0.6), 0.025, 6); { const m = a.clone().add(b).multiplyScalar(0.5); put('padRing', new THREE.BoxGeometry(lang ? l : 0.05, 0.04, lang ? 0.05 : l).translate(m.x - (lang ? 0 : Math.sign(sd) * 0.09), 0.035, m.z - (lang ? Math.sign(sd) * 0.09 : 0))); }   // Handlauf, Knieleiste, Lichtlinie am Boden
                        const n = Math.max(1, Math.round(l / 2)); for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); rod('spant', V3(p.x, 0, p.z), p, 0.045, 8); put('spant', new THREE.BoxGeometry(0.2, 0.05, 0.2).translate(p.x, 0.045, p.z)); } } }
                if (L > 4) truss(lang ? V3(x0 + 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z0 + 0.5), lang ? V3(x1 - 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z1 - 0.5), 1.2, 'anthrazit', 0.1); if (L > 4) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; this.kaesten.push(lang ? [x0 + 0.5, -2.1, mz - 0.7, x1 - 0.5, -0.4, mz + 0.7] : [mx - 0.7, -2.1, z0 + 0.5, mx + 0.7, -0.4, z1 - 0.5]); } }
            ersatzArt = 'pad'; put('rumpfD', cyl(1.4, V3(cx, T, cz), V3(cx, T - 4, cz), 16)); put('anthrazit', new THREE.CylinderGeometry(2.2, 1.4, 1.2, 16).translate(cx, T - 4.6, cz)); ersatzArt = null; this.caps.push([V3(cx, T, cz), V3(cx, T - 5.2, cz), 2.2]);
            this.rumpfPunkte.push({ p: V3(cx + s * 0.4, 0.05, cz - s * 0.4), n: V3(0, 1, 0) });
        }

        // ---- T3-9: Abgabeports auf der Südseite des Hauptzylinders (grüne Leuchtringe), Schriftzug darüber ----
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x8a9098, side: THREE.DoubleSide, envMapIntensity: 1 });
        HALLE.ports.forEach((px, k) => { teil('abgabeport', 'port-' + (k + 1));
            const PM = new THREE.Matrix4().compose(V3(px, PY, HZ), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI / 2), V3(PS, PS, PS)), T = geo => geo.applyMatrix4(PM);   // Portraum: +x zeigt hinaus
            ersatzArt = 'port'; platz('port', PM.clone());
            const oct = new THREE.CylinderGeometry(7.6, 7.6, 4.4, 8, 1, true); oct.rotateZ(Math.PI / 2); oct.rotateX(Math.PI / 8); oct.translate(1.1, 0, 0); put('rumpfD', uvs(T(oct), 6, 1)); const deckel = new THREE.RingGeometry(5.7, 7.6, 8, 1); deckel.rotateZ(Math.PI / 8); deckel.rotateY(Math.PI / 2); deckel.translate(3.3, 0, 0); put('rumpfD', T(deckel)); ersatzArt = null;
            const fun = new THREE.LatheGeometry([V3(2.6, -3.2, 0), V3(3.4, -2.4, 0), V3(4.6, -1.4, 0), V3(5.6, -0.4, 0), V3(5.8, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(3.35, 0, 0); own(T(fun), funMat);
            const schl = new THREE.Mesh(T(new THREE.CircleGeometry(2.7, 32).rotateY(Math.PI / 2).translate(0.2, 0, 0)), M.schlund); g.add(schl);
            this.portRings.push(own(T(new THREE.TorusGeometry(6.1, 0.38, 10, 64).rotateY(Math.PI / 2).translate(3.45, 0, 0)), M.gruen.clone(), false));
            const rim = new THREE.TorusGeometry(6.9, 0.55, 10, 8); rim.rotateY(Math.PI / 2); rim.rotateX(Math.PI / 8); rim.translate(3.3, 0, 0); ersatzArt = 'port'; put('anthrazit', T(rim)); ersatzArt = null;
            // Schild unter dem Port, an die Hülle geschmiegt
            const ly = PY - 8.2, lz = zylZ(ly), nrm = V3(0, (ly - ZY.y) / ZR, (lz - ZY.z) / ZR);
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshStandardMaterial({ map: stencil([['PORT ' + (k + 1), 120, 0.42], ['ABGABE', 54, 0.82]], 512, 200, '#111827', 'rgba(234,168,27,1)'), roughness: 0.7 }));
            lbl.position.copy(V3(px, ly, lz).addScaledVector(nrm, 0.1)); lbl.lookAt(lbl.position.clone().add(nrm)); g.add(lbl);
            this.caps.push([V3(px, PY, HZ), V3(px, PY, HZ - 2 * PS), 5.6 * PS]);
            // achteckiger Rahmen
            for (let i = 0; i < 8; i++) { const E = j => { const a = (j + 0.5) * Math.PI / 4; return V3(px + Math.cos(a) * 7 * PS, PY + Math.sin(a) * 7 * PS, HZ - 2.7 * PS); }; this.caps.push([E(i), E(i + 1), 1.1 * PS]); } floods.push([px, PY + 8.5, zylZ(PY + 8.5) - 1]); });
        teil('schriftzug');
        { const nameTex = stencil([['WERTSTOFFHOF  ORBIT 1', 150, 0.44], ['ORBITAL SALVAGE & RECYCLING · DEPOT-01', 54, 0.86]], 2048, 230, '#1f2937');
            const xa = 59.4, xb = -16.6, p1 = Math.PI - 0.47, p0 = p1 - 0.29, NX = 40, NP = 8, pos = [], uv = [], idx = [];
            for (let i = 0; i <= NX; i++) for (let j = 0; j <= NP; j++) { const x = xa + (xb - xa) * i / NX, ph = p0 + (p1 - p0) * j / NP, q = zylP(x, ph, ZR + PLATTE + 0.08); pos.push(q.x, q.y, q.z); uv.push(i / NX, 1 - j / NP); }
            for (let i = 0; i < NX; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, b = a + NP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
            g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }))); }

        // ---- Technik auf den Dächern (Lüfter, Klimakästen) – frei bleiben Modulplätze, Glasdach, Masten ----
        const frei = ['garten', 'maschinen', 'lager', 'gangA', 'werkstatt', 'leitstelle'].map(id => KASTEN[id]).concat([[-26, 0, -16, 26, 40, 16], KENNUNG]);   // KENNUNG: Feld mit der „01“ auf dem Schauraum
        const inZyl = (x, y, z) => x > ZY.x[0] - 1 && x < ZY.x[1] + 1 && Math.hypot(y - ZY.y, z - ZY.z) < ZR + 2.5;
        for (const h of HUELLE) { if (h.art !== 'raum' || h.hoehe < 4 || imZylinder(h.box)) continue; const [x0, , z0, x1, top, z1] = h.box, rnd = zufall(h.id), W0 = x1 - x0, D0 = z1 - z0, n = Math.min(8, Math.floor(W0 * D0 / 200));
            for (let i = 0; i < 2; i++) { const px = x0 + W0 * (0.25 + rnd() * 0.5), pz = z0 + D0 * (0.25 + rnd() * 0.5), py = this.dachHoehe(x0 + W0 / 2, z0 + D0 / 2) + TAFEL + 0.05; if (!inZyl(px, py, pz)) this.rumpfPunkte.push({ p: V3(px, py, pz), n: V3(0, 1, 0) }); }
            for (let i = 0; i < n; i++) { const x = x0 + 3 + rnd() * (W0 - 6), z = z0 + 3 + rnd() * (D0 - 6); if (frei.some(f => x > f[0] - 2 && x < f[3] + 2 && z > f[2] - 2 && z < f[5] + 2) || this.dachHoehe(x, z) > top + 0.1 || inZyl(x, top + 1, z)) continue;
                if (rnd() < 0.5) { bx('hautMittel', 2.8, 1.4, 2, x, top + 0.7, z); bx('spant', 3.1, 0.3, 2.3, x, top + 0.2, z); this.caps.push([V3(x - 0.6, top + 0.5, z), V3(x + 0.6, top + 0.5, z), 1]); put('gitter', new THREE.BoxGeometry(2.2, 0.08, 1.5).translate(x, top + 1.42, z)); }
                else { put('hautMittel', cyl(0.8, V3(x, top, z), V3(x, top + 1.6, z), 20)); this.caps.push([V3(x, top, z), V3(x, top + 1, z), 0.9]); put('spant', new THREE.CylinderGeometry(1.15, 1.15, 0.25, 20).translate(x, top + 1.7, z)); } } }

        // ==== T3-9: Außen nach Vorlage – Hauptzylinder, Ring mit Knoten und Speichen, Triebwerksblock, Dachdeck mit Containern und Kränen, Solarmasten ====
        // ---- Hauptzylinder: Hülle aus Platten; offen, wo Räume herausragen, über dem Glasdach, an Ports und Schleusentunnel ----
        teil('hauptzylinder');
        { const NA = ZY.segA, xs = []; for (let x = ZY.x[0]; x < ZY.x[1] - 1e-6; x += ZY.segX) xs.push(x); xs.push(ZY.x[1]);
            const L = STATION.luke, offen = [...HUELLE.map(h => [h.box[0] - 0.2, h.box[1] - 0.2, h.box[2] - 0.2, h.box[3] + 0.2, h.box[4] + 0.2, h.box[5] + 0.2])];
            offen.push([L[0], 10, L[1], L[2], 50, L[3]], [AXM - 4.4, -2, AZ - 1, AXM + 4.4, 6.2, AZ0 + 1]);
            const portLoch = (x, y, z) => z < ZY.z && HALLE.ports.some(px => Math.hypot(x - px, y - PY) < 6.4 * PS + 0.4);
            const zu = this.zylZu = [];                                  // zu[i][j]: Platte da (für Kragen)
            const pos = [], nor = [], uv = [], dPh = Math.PI * 2 / NA;
            for (let i = 0; i < xs.length - 1; i++) { zu.push([]); const x0 = xs[i], x1 = xs[i + 1];
                for (let j = 0; j < NA; j++) { const p0 = j * dPh, p1 = p0 + dPh, pm = p0 + dPh / 2, A = zylP(x0, p0), B = zylP(x1, p0), C = zylP(x1, p1), D = zylP(x0, p1), m = zylP((x0 + x1) / 2, pm), mi = zylP((x0 + x1) / 2, pm, ZR - 0.8);
                    const bx0 = Math.min(A.y, D.y, mi.y), bx1 = Math.max(A.y, D.y, m.y), bz0 = Math.min(A.z, D.z, mi.z), bz1 = Math.max(A.z, D.z, m.z);
                    const weg = offen.some(b => x1 > b[0] && x0 < b[3] && bx1 > b[1] && bx0 < b[4] && bz1 > b[2] && bz0 < b[5]) || portLoch(m.x, m.y, m.z);
                    zu[i].push(!weg); if (weg) continue;
                    const nA = zylN(p0), nD = zylN(p1), u0 = x0 / 13, u1 = x1 / 13, v0 = p0 * ZR / 9, v1 = p1 * ZR / 9;
                    for (const [P, N, U, Vv] of [[A, nA, u0, v0], [B, nA, u1, v0], [C, nD, u1, v1], [A, nA, u0, v0], [C, nD, u1, v1], [D, nD, u0, v1]]) { pos.push(P.x, P.y, P.z); nor.push(N.x, N.y, N.z); uv.push(U, Vv); } } }
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            put('rumpfZ', geo); put('zylInnen', innenSeite(geo));
            // Teil 5 (T5-1): Außenhaut nach eigenem Entwurf (aussenhuelle.js). lage: 0 = Schale dort zu, 1 = teilweise offen, 2 = ganz offen; Winkel a ab Scheitel, s = Seite
            const lage = (x0, x1, a0, a1, s) => { let auf = 0, da = 0; const i0 = Math.max(0, Math.floor((x0 - ZY.x[0]) / ZY.segX + 1e-6)), i1 = Math.min(zu.length - 1, Math.floor((x1 - ZY.x[0]) / ZY.segX - 1e-6)), g = 180 / Math.PI, p0 = 90 - s * (s > 0 ? a1 : a0), p1 = 90 - s * (s > 0 ? a0 : a1), dg = dPh * g;
                for (let i = i0; i <= i1; i++) for (let j = Math.floor(p0 / dg + 1e-6); j <= Math.floor(p1 / dg - 1e-6); j++) { if (zu[i][((j % NA) + NA) % NA]) da++; else auf++; } return auf ? (da ? 1 : 2) : 0; };
            zylinderHaut(put, lage, zufall('haut')); this.haut = lichtkegel(lage, wandLicht);
            // Rahmen um die Luke über dem Glasdach
            for (const z of [L[1], L[3]]) { const y = zylP(0, Math.acos((z - ZY.z) / ZR)).y; bb('anthrazit', [L[0] - 0.6, y - 0.4, z - 0.6, L[2] + 0.6, y + 0.8, z + 0.6], 4); }
            for (const x of [L[0], L[2]]) { const n = 8; for (let k = 0; k < n; k++) { const za = L[1] + (L[3] - L[1]) * k / n, zb = L[1] + (L[3] - L[1]) * (k + 1) / n, ya = zylP(0, Math.acos((za - ZY.z) / ZR)).y, yb = zylP(0, Math.acos((zb - ZY.z) / ZR)).y; rod('anthrazit', V3(x, ya + 0.2, za), V3(x, yb + 0.2, zb), 0.45, 6); } }
            // Stirnseiten: Scheiben mit Aussparung für den Gang (die Lounge davor schließt außen ab)
            for (const [xc, gid] of [[ZY.x[0] + 0.3, 'gangC'], [ZY.x[1] - 0.3, 'gangD']]) { const gb = KASTEN[gid], sh = new THREE.Shape(); for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; sh.lineTo(ZY.z + ZR * Math.cos(a), ZY.y + ZR * Math.sin(a)); }
                const loch = new THREE.Path([new THREE.Vector2(gb[2] - 0.1, gb[1] - 0.1), new THREE.Vector2(gb[5] + 0.1, gb[1] - 0.1), new THREE.Vector2(gb[5] + 0.1, gb[4] + 0.1), new THREE.Vector2(gb[2] - 0.1, gb[4] + 0.1)]); sh.holes.push(loch);
                const sg = new THREE.ShapeGeometry(sh, 4), P = sg.attributes.position, U = sg.attributes.uv; for (let k = 0; k < P.count; k++) { const a = P.getX(k), b = P.getY(k); P.setXYZ(k, xc, b, a); U.setXY(k, a / 6, b / 6); } sg.computeVertexNormals(); const nx = sg.attributes.normal.getX(0); put('rumpfZ', (nx > 0) === (xc > 0) ? sg : innenSeite(sg)); put('zylInnen', (nx > 0) === (xc > 0) ? innenSeite(sg) : sg);
                put('anthrazit', new THREE.TorusGeometry(ZR + 0.1, 0.7, 6, 96).rotateY(Math.PI / 2).translate(xc, ZY.y, ZY.z)); }
            this.walzen = [{ x0: ZY.x[0], x1: ZY.x[1], y: ZY.y, z: ZY.z, r: ZR + 0.6 }, { x0: ZY.x[1], x1: RAD.x[1] + 0.3, y: ZY.y, z: ZY.z, r: RAD.r[1] + 0.3 }];
            // Positionslichter oben und unten, Schadenspunkte auf der Hülle
            for (const x of [-100, -50, 50, 100]) { navs.push([zylP(x, Math.PI / 2, ZR + 0.8), 0xffffff]); navs.push([zylP(x, -Math.PI / 2, ZR + 0.8), 0xef4444]); }
            // Fensterreihen an den Flanken (einige erleuchtet) und kleine Aufbauten (Lüfter, Kästen) – nur wo die Hülle zu ist, nicht auf Schrift und Deck
            const zuBei = (x, ph) => { const i = Math.floor((x - ZY.x[0]) / ZY.segX), j = Math.floor((((ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / dPh); return !!(zu[i] && zu[i][j] && zu[Math.min(zu.length - 1, i + 1)][j] && zu[Math.max(0, i - 1)][j]); };
            const auf = (k, w, h, d, x, ph, r = ZR + PLATTE) => { const n = zylN(ph), t = V3(0, -Math.cos(ph), Math.sin(ph)), geo = new THREE.BoxGeometry(w, h, d); geo.applyMatrix4(new THREE.Matrix4().makeBasis(V3(1, 0, 0), n, t).setPosition(zylP(x, ph, r + h / 2 - 0.05))); put(k, geo); };
            { const rnd = zufall('zylinder'), belegt = []; for (const [ph, xmax] of [[Math.PI - 0.2, 46], [0.2, 104]]) for (let x = -102; x <= xmax; x += 3.6) if (!SPANTEN.some(xk => Math.abs(x - xk) < 2.2) && zuBei(x, ph) && zuBei(x + 1.8, ph) && zuBei(x - 1.8, ph)) { auf(rnd() < 0.45 ? 'fensterZ' : 'glas', 1.0, 0.1, 1.3, x, ph, ZR + 0.06); auf('spant', 1.5, 0.12, 1.8, x, ph, ZR); }
                for (let k = 0; k < 45; k++) { const x = -104 + rnd() * 208, seite = rnd() < 0.5 ? 1 : -1, ph = Math.PI / 2 + seite * (0.42 + rnd() * 0.75);
                    if (!zuBei(x, ph) || (seite > 0 && ph > Math.PI - 0.8 && x > -24 && x < 66) || SPANTEN.some(xk => Math.abs(x - xk) < 3.6) || belegt.some(([bx, bp]) => Math.abs(x - bx) < 5 && Math.abs(ph - bp) * ZR < 4)) continue; belegt.push([x, ph]);
                    const w = 1.4 + rnd() * 3, d = 1.2 + rnd() * 2.4, h = 0.45 + rnd() * 0.45, art = rnd(); if (art < 0.25) { const n = zylN(ph), q0 = zylP(x, ph, ZR + PLATTE - 0.05); put('hautMittel', cyl(0.95, q0, q0.clone().addScaledVector(n, 0.8), 20)); put('spant', cyl(0.7, q0.clone().addScaledVector(n, 0.8), q0.clone().addScaledVector(n, 1.05), 20)); }
                    else { auf('hautMittel', w, h, d, x, ph); auf('spant', w * 0.72, 0.16, d * 0.66, x, ph, ZR + PLATTE + h - 0.05); auf('spant', w + 0.3, 0.16, d + 0.3, x, ph); if (art > 0.7) auf('padRing', w * 0.5, 0.05, 0.1, x, ph, ZR + PLATTE + h + 0.1); }
                    const q1 = zylP(x, ph, ZR + PLATTE), r1 = Math.min(w, d) / 2; this.caps.push([q1, q1.clone().addScaledVector(zylN(ph), Math.max(0.1, (art < 0.25 ? 1 : h) - r1)), r1]); } }
            for (const [x, ph] of [[-90, 1.2], [-60, 2.2], [-30, 2.6], [20, 2.4], [55, 2.0], [95, 0.9], [-80, -2.4], [30, -2.0], [70, 0.6]]) { const q = zylP(x, ph); if (zu[Math.max(0, Math.min(zu.length - 1, Math.round((x - ZY.x[0]) / ZY.segX)))][Math.floor(((ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / dPh)]) this.rumpfPunkte.push({ p: q.addScaledVector(zylN(ph), PLATTE + 0.05), n: zylN(ph) }); } }

        // ---- Dachdeck oben auf dem Zylinder: Containerreihen, Kräne, Antenne ----
        teil('dachdeck'); const DD = STATION.dachdeck, DY = DD.y, CC = ['cBlau', 'cOrange', 'cGrau', 'cWeiss'];
        // T4-6: Container (4,6 × 2,6 × 6,2, ry = 0 lang in z) aus der Werkstatt, Farbe je Stück; bis zum Laden der Kasten aus dem Code
        const behaelter = (c, x, y, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); m.farbe = M[c].color; platz('container', m); ersatzArt = 'container'; put(c, uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.3, 0).premultiply(m)), 2.4, 1)); ersatzArt = null; };
        for (const [x0, x1] of DD.x) { VOLL('anthrazit', [x0, DY - 0.8, DD.z[0], x1, DY, DD.z[1]]); put('gitter', new THREE.BoxGeometry(x1 - x0 - 0.6, 0.05, DD.z[1] - DD.z[0] - 0.6).translate((x0 + x1) / 2, DY + 0.02, (DD.z[0] + DD.z[1]) / 2));
            for (const z of DD.z) { const yz = zylP(0, Math.acos((z - ZY.z) / ZR)).y; bb('rumpfD', [x0, yz - 0.5, z - 0.4, x1, DY - 0.8, z + 0.4], 4); for (let x = x0 + 1; x <= x1 - 1 + 1e-6; x += (x1 - x0 - 2) / Math.round((x1 - x0 - 2) / 4)) put('bernstein', new THREE.BoxGeometry(0.4, 0.12, 0.4).translate(x, DY + 0.06, z + Math.sign(z - ZY.z) * -0.3)); }
            for (let x = x0 + 6; x < x1 - 3; x += 12) for (const z of DD.z) { const yz = zylP(0, Math.acos((z - ZY.z) / ZR)).y; rod('anthrazit', V3(x, yz, z), V3(x, DY - 0.8, z), 0.35, 6); } }
        { const rnd = zufall('dachdeck'), sperr = [[-42, 6], [-74, 6], [-95, 6], [44, 6], [84, 6]], modPlatz = [52, 100];   // frei: Mast, Kräne, Antenne; Ostdeck ab x 52 für Module
            for (const [x0, x1] of DD.x) for (let x = x0 + 3.4; x < x1 - 3; x += 5.2) { if (sperr.some(([sx, r]) => Math.abs(x - sx) < r) || (x > modPlatz[0] && x < modPlatz[1])) continue;
                for (const z of [DD.z[0] + 3.8, DD.z[1] - 3.8]) { if (rnd() < 0.18) continue; const n = rnd() < 0.35 ? 2 : 1; for (let k = 0; k < n; k++) behaelter(CC[Math.floor(rnd() * 4)], x, DY + k * 2.65, z, 0); this.kaesten.push([x - 2.3, DY, z - 3.1, x + 2.3, DY + n * 2.65, z + 3.1]); } } }
        // Kollision eines Krans (Maße aus werkstatt/station.py): Turm, Spitze, Ausleger, Gegengewicht, Seil mit Haken
        const kranKoll = m => { for (const [a, b, r] of [[[0, 0, 0], [0, 14.5, 0], 1.5], [[0, 15, 0], [0, 19, 0], 0.5], [[0, 13.9, 0.6], [0, 15.4, 15.6], 0.9], [[0, 13.9, -0.6], [0, 13.6, -5], 1.4], [[0, 8.4, 15.4], [0, 14.7, 15.4], 0.6]]) this.caps.push([V3(...a).applyMatrix4(m), V3(...b).applyMatrix4(m), r]); };
        for (const [x, z, ry] of STATION.kraene) { teil('kran', `kran-${x}`); ersatzArt = 'kran'; platz('kran', new THREE.Matrix4().makeRotationY(ry).setPosition(x, DY, z)); const b0 = V3(x, DY, z); bx('anthrazit', 3, 1, 3, x, DY + 0.5, z); rod('gelb', b0, b0.clone().add(V3(0, 13, 0)), 0.55, 8); truss(b0.clone().add(V3(0, 1, 0)), b0.clone().add(V3(0, 13, 0)), 1.4, 'gelb', 0.1);
            const top2 = b0.clone().add(V3(0, 13, 0)), tip = top2.clone().add(V3(Math.sin(ry) * 16, 2.5, Math.cos(ry) * 16)), back = top2.clone().add(V3(-Math.sin(ry) * 5, 0.5, -Math.cos(ry) * 5)); truss(top2, tip, 1.2, 'gelb', 0.12); truss(top2, back, 1.2, 'gelb', 0.12); bx('anthrazit', 2.6, 2, 2.6, back.x, back.y, back.z);
            bx('lackG', 2.2, 2, 2.2, top2.x, top2.y + 1, top2.z); rod('metall', tip, tip.clone().add(V3(0, -7, 0)), 0.06, 4); bx('gelb', 1.2, 0.6, 1.2, tip.x, tip.y - 7.3, tip.z); navs.push([tip.clone().add(V3(0, 0.6, 0)), 0xef4444]); kranKoll(new THREE.Matrix4().makeRotationY(ry).setPosition(x, DY, z)); ersatzArt = null; }
        { teil('antenne'); const x = -95, z = ZY.z, y0 = DY; ersatzArt = 'antenne'; platz('antenne', new THREE.Matrix4().makeTranslation(x, y0, z)); bx('rumpfD', 5, 2, 5, x, y0 + 1, z); truss(V3(x, y0 + 2, z), V3(x, y0 + 20, z), 1.6, 'anthrazit', 0.14);
            const dish = new THREE.SphereGeometry(5, 32, 10, 0, Math.PI * 2, 0, 0.75); dish.applyMatrix4(new THREE.Matrix4().compose(V3(x - 3, y0 + 22, z), new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), V3(-0.55, 0.6, -0.58).normalize()), V3(1, 1, 1))); put('lack', dish);
            rod('metall', V3(x, y0 + 20, z), V3(x, y0 + 31, z), 0.18, 6); navs.push([V3(x, y0 + 31.4, z), 0xef4444]); this.kaesten.push([x - 2.5, y0, z - 2.5, x + 2.5, y0 + 2, z + 2.5]); this.caps.push([V3(x, y0, z), V3(x, y0 + 21, z), 1.4], [V3(x, y0 + 21, z), V3(x, y0 + 31, z), 0.4]);
            { const n = V3(-0.55, 0.6, -0.58).normalize(), c = V3(x - 3, y0 + 22, z).addScaledVector(n, 0.8), u = V3(0, 1, 0).cross(n).normalize(), w = n.clone().cross(u);   // Schüssel: vier Speichen in ihrer Ebene
                for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, d = u.clone().multiplyScalar(Math.cos(a) * 3.8).addScaledVector(w, Math.sin(a) * 3.8); this.caps.push([c.clone().sub(d), c.clone().add(d), 1.2]); } this.caps.push([c.clone(), c.clone().addScaledVector(n, 3.8), 0.6]); } ersatzArt = null; }

        // ---- Großer Ring unter der Achse: Kastenprofil, gelbe Knotenblöcke, Andockmodule, Speichen zum Zylinder ----
        this.ringe = [];
        { const R = STATION.ring, c = V3(...R.mitte), [rb, rd] = R.quer; teil('ring');
            ersatzArt = 'ring'; for (let k = 0; k < 8; k++) platz('ring', new THREE.Matrix4().makeRotationY(-k * Math.PI / 4).setPosition(c));
            put('rumpf', uvs(new THREE.LatheGeometry([V3(R.r - rb / 2, -rd / 2, 0), V3(R.r + rb / 2, -rd / 2, 0), V3(R.r + rb / 2, rd / 2, 0), V3(R.r - rb / 2, rd / 2, 0), V3(R.r - rb / 2, -rd / 2, 0)], 240).translate(c.x, c.y, c.z), 150, 1));
            for (const sd of [-1, 1]) put('anthrazit', new THREE.TorusGeometry(R.r + rb / 2 + 0.05, 0.28, 4, 240).rotateX(Math.PI / 2).translate(c.x, c.y + sd * (rd / 2 - 0.25), c.z));
            put('lager', new THREE.TorusGeometry(R.r - rb / 2 - 0.08, 0.18, 4, 240).rotateX(Math.PI / 2).translate(c.x, c.y + 0.6, c.z));
                        for (let i = 0; i < 48; i++) { if (i % 6 === 0) continue; const a = i / 48 * Math.PI * 2, r0 = V3(Math.cos(a), 0, Math.sin(a)), pp = c.clone().addScaledVector(r0, R.r); const b = new THREE.BoxGeometry(rb + 0.5, 0.5, 1.2); b.applyMatrix4(new THREE.Matrix4().makeBasis(r0, V3(0, 1, 0), V3().crossVectors(r0, V3(0, 1, 0))).setPosition(pp.x, c.y - rd / 2 - 0.25, pp.z)); put('gelb', b); }
            ersatzArt = null;
            for (let k = 0; k < R.knoten; k++) { teil('ringknoten', 'knoten-' + k); const a = k / R.knoten * Math.PI * 2, rad = V3(Math.cos(a), 0, Math.sin(a)), tan = V3().crossVectors(rad, V3(0, 1, 0)), B = new THREE.Matrix4().makeBasis(rad, V3(0, 1, 0), tan), p = c.clone().addScaledVector(rad, R.r);
                ersatzArt = 'knoten'; platz('knoten', B.clone().setPosition(p));
                put('gelb', new RoundedBoxGeometry(rb + 4, rd + 4, 11, 2, 0.8).applyMatrix4(B.clone().setPosition(p))); put('anthrazit', new THREE.BoxGeometry(rb + 4.3, 0.6, 11.3).applyMatrix4(B.clone().setPosition(p.clone().add(V3(0, 0.9, 0)))));
                for (const s of [-1, 1]) put('rumpfD', new THREE.BoxGeometry(rb + 4.2, rd + 2, 1).applyMatrix4(B.clone().setPosition(p.clone().addScaledVector(tan, s * 5.6)))); ersatzArt = null;
                this.kaesten.push([p.x - 7, p.y - rd / 2 - 2, p.z - 7, p.x + 7, p.y + rd / 2 + 2, p.z + 7]); if (k % 2) for (const s of [-1, 1]) for (const t of [-1, 1]) { const e = p.clone().addScaledVector(rad, s * 5.2).addScaledVector(tan, t * 4.9); this.caps.push([e.clone().add(V3(0, -3.7, 0)), e.clone().add(V3(0, 4, 0)), 1.3]); }   // schräg stehende Blöcke: Ecken
                navs.push([p.clone().addScaledVector(rad, rb / 2 + 2.6).add(V3(0, rd / 2 + 2.4, 0)), k % 2 ? 0x22c55e : 0xef4444]);
                if (R.module.includes(k)) { teil('andockmodul', 'modul-' + k); const m0 = p.clone().addScaledVector(rad, rb / 2 + 2), m1 = m0.clone().addScaledVector(rad, 14); ersatzArt = 'modul'; platz('modul', B.clone().setPosition(p));
                    put('rumpf', uvs(cyl(3.6, m0, m1, 24), 4, 2)); put('rumpfD', cyl(4.1, m0.clone().addScaledVector(rad, 1), m0.clone().addScaledVector(rad, 2.6), 24)); put('rumpfD', cyl(4.1, m1.clone().addScaledVector(rad, -2.6), m1.clone().addScaledVector(rad, -1), 24));
                    put('anthrazit', cyl(2.4, m1, m1.clone().addScaledVector(rad, 1.6), 16)); put('lager', cyl(2.5, m1.clone().addScaledVector(rad, 1.6), m1.clone().addScaledVector(rad, 1.75), 16));
                    for (let w = 0; w < 4; w++) { const pf = m0.clone().addScaledVector(rad, 5 + w * 2.2).add(V3(0, 3.55, 0)); put('weisslicht', new THREE.BoxGeometry(0.9, 0.1, 0.5).applyMatrix4(B.clone().setPosition(pf))); }
                    ersatzArt = null; this.caps.push([m0, m1.clone().addScaledVector(rad, 1.8), 4.3]); navs.push([m1.clone().addScaledVector(rad, 2).add(V3(0, 2.6, 0)), 0xffffff]); }
                // Stützen zu Lounges darüber (Strebe B, C, D)
                for (const lid of ['loungeB', 'loungeC', 'loungeD']) { const lb = KASTEN[lid]; if (p.x > lb[0] && p.x < lb[3] && p.z > lb[2] && p.z < lb[5]) { truss(p.clone().add(V3(0, rd / 2 + 2, 0)), V3(p.x, lb[1], p.z), 2.6, 'gelb', 0.16); this.caps.push([p.clone(), V3(p.x, lb[1], p.z), 2]); } } }
            this.ringe.push({ c, n: V3(0, 1, 0), R: R.r, r: Math.max(rb, rd) / 2 + 0.9 });
            for (const [x, sd] of STATION.speichen) { teil('speiche', `speiche-${x}-${sd}`); const a = V3(x, c.y, zylZ(c.y, sd) - sd * 0.5), b = V3(x, c.y, c.z + sd * Math.sqrt((R.r - rb / 2) ** 2 - x * x));
                ersatzArt = 'speiche'; platz('speiche', new THREE.Matrix4().makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationY(sd > 0 ? 0 : Math.PI)).multiply(new THREE.Matrix4().makeScale(1, 1, a.distanceTo(b) / 82.46)));
                truss(a, b, 3.4, 'gelb', 0.2); put('rumpf', cyl(1.1, a, b, 12)); for (const q of [a, b]) put('rumpfD', new RoundedBoxGeometry(5, 5, 5, 2, 0.6).translate(q.x, q.y, q.z)); ersatzArt = null; this.caps.push([a, b, 2.4]); } }

        // ---- Triebwerksblock am Westende über der Lounge C: Gehäuse, Bänder, vier Düsen nach −x ----
        { teil('triebwerk'); const T = STATION.triebwerk, b = T.box, xe = b[0]; ersatzArt = 'triebwerk'; platz('triebwerk', new THREE.Matrix4().makeTranslation((b[0] + b[3]) / 2, 0, (b[2] + b[5]) / 2));
            put('rumpf', new RoundedBoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2], 3, 1.6).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2)); this.kaesten.push(b.slice());
            for (const x of [b[0] + 4, b[0] + 12]) bb('rumpfD', [x, b[1] - 0.3, b[2] - 0.3, x + 1.6, b[4] + 0.3, b[5] + 0.3], 4);
            bb('anthrazit', [b[3] - 3, b[1] - 3, b[2] + 6, b[3], b[1], b[5] - 6], 4); for (const zz of [b[2] + 8, b[5] - 8]) rod('anthrazit', V3(b[3] - 1.5, b[1], zz), V3(b[3] - 1.5, -0.2, zz), 0.7, 8); this.kaesten.push([b[3] - 3, b[1] - 3, b[2] + 6, b[3], b[1], b[5] - 6]); for (const zz of [b[2] + 8, b[5] - 8]) this.caps.push([V3(b[3] - 1.5, b[1], zz), V3(b[3] - 1.5, -0.2, zz), 0.8]);
            this.ionGlut = this.ionGlut || new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x60a5fa, emissiveIntensity: 0.6 });
            for (const [y, z] of T.duesen) { teil('duese', `duese-${y}-${z}`); const r = T.r;
                put('rumpfD', cyl(r + 0.7, V3(xe + 0.5, y, z), V3(xe - 1.5, y, z), 24)); put('anthrazit', along(new THREE.CylinderGeometry(r, r * 0.62, 1, 28, 1, true), V3(xe - 1.5, y, z), V3(xe - 7.5, y, z)));
                put('metall', along(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 1, 20, 1, true), V3(xe - 1.4, y, z), V3(xe - 2.2, y, z)));
                const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.62, 28), this.ionGlut); gl.position.set(xe - 1.6, y, z); gl.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(-1, 0, 0)); g.add(gl);
                this.caps.push([V3(xe, y, z), V3(xe - 7.5, y, z), r + 0.4]); }
            navs.push([V3(b[0] + 1, b[4] + 0.8, b[2] + 1), 0xef4444], [V3(b[0] + 1, b[4] + 0.8, b[5] - 1), 0x22c55e]); ersatzArt = null; }

        // ---- Frachtdeck am Pad D1 (Müllfrachter): Plattform außen am Pad, Containerreihen, Kran ----
        { teil('frachtdeck'); const P = LANDEPADS.find(q => q.id === 'D1'), [cx, cz] = P.mitte, s = P.s, x0 = cx + s + 0.4, x1 = x0 + 9, z0 = cz - s + 2, z1 = cz + s - 2, rnd = zufall('frachtdeck');
            put('anthrazit', rumpfGeo(rechteck(x0, z0, x1, z1, 1.5), -1.6, -0.02, 0.3)); this.kaesten.push([x0, -1.6, z0, x1, 0, z1]);
            for (let z = z0 + 3.6; z < z1 - 3; z += 6.6) { const n = 1 + Math.floor(rnd() * 2.4); for (let k = 0; k < n; k++) behaelter(CC[Math.floor(rnd() * 4)], x0 + 4.6, k * 2.65, z, Math.PI / 2); this.kaesten.push([x0 + 1.5, 0, z - 2.3, x0 + 7.7, n * 2.65, z + 2.3]); }
            for (let z = z0 + 1; z <= z1 - 1; z += 4) put('bernstein', new THREE.BoxGeometry(0.4, 0.14, 0.4).translate(x1 - 0.4, 0.07, z));
            const b0 = V3(x1 - 1.5, 0, z1 - 1.5); ersatzArt = 'kran'; platz('kran', new THREE.Matrix4().makeRotationY(Math.atan2(-15, -6)).setPosition(b0.x, b0.y, b0.z)); rod('gelb', b0, b0.clone().add(V3(0, 14, 0)), 0.5, 8); truss(b0, b0.clone().add(V3(0, 14, 0)), 1.3, 'gelb', 0.1); const tip = b0.clone().add(V3(-15, 16, -6)); truss(b0.clone().add(V3(0, 14, 0)), tip, 1.1, 'gelb', 0.1); rod('metall', tip, tip.clone().add(V3(0, -8, 0)), 0.06, 4); ersatzArt = null;   // T4-6: Kran an D1 = Kran aus der Werkstatt
            navs.push([tip.clone().add(V3(0, 0.6, 0)), 0xef4444]); kranKoll(new THREE.Matrix4().makeRotationY(Math.atan2(-15, -6)).setPosition(b0.x, b0.y, b0.z)); floods.push([x1 - 0.5, 7, z0 + 1], [x1 - 0.5, 7, z1 - 1]);
            for (const z of [z0 + 1, z1 - 1]) { rod('anthrazit', V3(x1 - 0.5, 0, z), V3(x1 - 0.5, 6.6, z), 0.16, 8); } }

        // ---- Solarmasten: Gittermast oben auf dem Dachdeck, einer unter der Mitte; Flügelpaare quer zur Achse ----
        this.solarFluegel = (m, k) => { const d = V3(...m.dir), q = V3(0, 0, 1), c = V3(...m.p).addScaledVector(d, 30 + k * 22), out = [];
            for (const sx of [-1, 1]) for (const lage of [0, 1]) { const pnl = uvs(new THREE.BoxGeometry(0.14, 9, 13), 2, 6); pnl.translate(0, (lage - 0.5) * 9.6, sx * (5 + 6.5)); pnl.translate(c.x, c.y, c.z); out.push(['solar', pnl]); }
            for (const sx of [-1, 1]) out.push(['metall', cyl(0.16, c, c.clone().addScaledVector(q, sx * 18.5), 5)]); out.push(['anthrazit', new THREE.BoxGeometry(1.2, 20, 1.2).translate(c.x, c.y, c.z)]);
            return { teile: out, punkt: { p: c.clone().addScaledVector(q, 11).add(V3(-0.2, 0, 0)), n: V3(-1, 0, 0) }, koll: [-1, 1].map(s => [c.x - 0.25, c.y - 9.4, c.z + Math.min(s * 5, s * 18), c.x + 0.25, c.y + 9.4, c.z + Math.max(s * 5, s * 18)]) }; };
        for (const [mi, m] of STATION.solarmasten.entries()) { teil('solarmast', 'mast-' + mi); const d = V3(...m.dir), a = V3(...m.p), b = a.clone().addScaledVector(d, m.laenge);
            ersatzArt = 'mast'; platz('mast', new THREE.Matrix4().makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationX(d.y < 0 ? Math.PI : 0)));
            truss(a, b, 4.6, 'anthrazit', 0.22); bx('rumpfD', 6, 3, 6, a.x, a.y + d.y * 1.5, a.z); ersatzArt = null;
            for (let k = 0; k < STATION.fluegelJeMast; k++) { const f = this.solarFluegel(m, k); f.teile.forEach(([mk, geo]) => put(mk, geo)); teil('solarfluegel', `solar-${mi}-${k}`); this.solarBasis.push(f.punkt); this.kaesten.push(...f.koll); }
            this.caps.push([a, b, 3.4]); navs.push([b.clone().addScaledVector(d, 1), 0xef4444]); }


        // ---- Sprungtor vor der Schleuse ----
        g.updateMatrixWorld(true);
        const gate = this.gate = new THREE.Group(); gate.position.copy(V3(30, 26, -84)); g.add(gate); gate.updateMatrixWorld(true); gate.lookAt(AIRLOCK); gate.visible = false;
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
        this.haut.geometry = ohneInnen(this.haut.geometry); g.add(this.haut); this.rad = sortierrad(M); g.add(this.rad);                                     // T5-1: Scheinwerferkegel und Sortierrad
        // ---- Positionslichter und Arbeitsscheinwerfer ----
        this.blink = [];
        const lampe = (p, c, i, parent, k = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(4 * k, 4 * k, 1); parent.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.35 * k, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); parent.add(b); this.blink.push([s, b, i * 0.6]); };
        navs.forEach(([p, c, k], i) => lampe(p, c, i, g, k));
        for (const [x, y, z] of floods) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.position.set(x, y, z); s.scale.set(3, 3, 1); g.add(s); }
        // grober Kasten um alles (Abstand der Kamera zur Station)
        this.aussenKasten = this.kaesten.concat((this.walzen || []).map(W => [W.x0, W.y - W.r, W.z - W.r, W.x1, W.y + W.r, W.z + W.r])).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
        this.dock = DOCK.clone(); this.t = 0; this.doorOpen = 0; this.doorWant = 0; this.dynCaps = [];
        this.capsBasis = this.caps.length; this.kaestenBasis = this.kaesten.length; this.modGruppe = new THREE.Group(); g.add(this.modGruppe); this.ringMod = new THREE.Group(); g.add(this.ringMod); this.modKey = null; this.leds = [];
        this.solarPunkte = this.solarBasis.slice();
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
    // Dachhöhe der Hülle an einer Stelle (für Module, Schäden)
    dachHoehe(x, z) { let y = -1.5; for (const b of this.kaesten) if (x > b[0] && x < b[3] && z > b[2] && z < b[5]) y = Math.max(y, b[4]); return y; }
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
        if (!this.letzteSicht || this.letzteSicht.distanceToSquared(p) > 4) { this.letzteSicht = p.clone(); const [x, , z] = aussenNachInnen(p.x, p.y, p.z), sicht = 80;
            // T3-8: von draußen nur Räume zeichnen, in die man hineinsehen kann – Räume mit Fenstern (auch das Oberlicht) und die Pad-Schleusen mit ihren Lounges
            if (!this.aussenRaeume) { const S = this.aussenRaeume = new Set(Object.keys(this.fensterMesh)); TUEREN.filter(t => t.aussen).forEach(t => (t.zwischen || []).forEach(r => { S.add(r); (I.nachbarn(r) || []).forEach(q => S.add(q)); })); }
            I.kulisse(sicht, { x, z }, sicht + 10, this.aussenRaeume); this.fensterDurch(true, rid => { const [x0, z0, x1, z1] = weltBox(rid); return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < sicht - 5; }); }
        return true;
    }
    // ---- Teil 2, T2-3 / Teil 3: Stations-Module außen (Stufen aus dem Stationsbetrieb) ----
    // Gewächshäuser auf dem Garten, Wohnkapseln auf Strebe A, Batteriekästen auf dem Maschinenraum, Wassertanks auf dem Lager, Reaktor unter dem Maschinenraum,
    // Raffinerie und Lagercontainer auf der Wertstoffhalle, Triebwerke unter dem Technikdeck; das Strahlungsschild panzert Strebe A mit Lounge, Kabinen und Krankenstation.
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
        // Wohnmodul: Kapseln mit erleuchteten Fenstern längs auf dem Dach von Strebe A
        { const b = KB.gangA, cx = b[0] + 2.4, t = V3(0, 0, 1), q = entlang(t), quer = V3(1, 0, 0);
            for (let i = 0; i < lv('wohn'); i++) { const pz = b[5] - 12 - i * 10.5, p = V3(cx, this.dachHoehe(cx, pz) + 3.9, pz);
                mesh(new THREE.CylinderGeometry(3.4, 3.4, 8.5, 28), M.rumpf, p, q); sattel(p, t, 3.4, 8.5); merk('wohn', p.clone().add(V3(0, 3.4, 0)), up); this.caps.push([p.clone().addScaledVector(t, -4.25), p.clone().addScaledVector(t, 4.25), 3.8]);
                for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.12, 0.5, 0.8), fenster, p.clone().addScaledVector(t, k * 1.05).addScaledVector(quer, sd * 3.42).add(V3(0, 0.6, 0)));
                for (const d of [-4.25, 4.25]) mesh(new THREE.TorusGeometry(3.45, 0.3, 8, 28), M.gelb, p.clone().addScaledVector(t, d), ringQ(t)); } }
        // Batteriebank: Kästen mit grünen Ladeleisten (auf dem Maschinenraum)
        { const b = KB.maschinen, [, cz] = mitte(b);
            for (let i = 0; i < lv('batterie'); i++) { const px = b[0] + 3.6 + i * 5.4, p = V3(px, this.dachHoehe(px, cz) + 1.7, cz);
                mesh(new THREE.BoxGeometry(4.4, 3.4, 7), M.anthrazit, p); merk('batterie', p.clone().add(V3(0, 1.7, 0)), up); this.caps.push([p.clone().add(V3(0, 0, -3)), p.clone().add(V3(0, 0, 3)), 2.6]);
                for (const d of [-2.2, 0, 2.2]) { const l = mesh(new THREE.BoxGeometry(4.5, 0.25, 0.3), this.ledMat || (this.ledMat = M.gruen.clone()), p.clone().add(V3(0, 0.6, d))); l.castShadow = false; this.leds.push(l); } } }
        // Wasser-Recycler: kugelige Tanks mit blauem Band (auf dem Lager)
        { const b = KB.lager, [, cz] = mitte(b);
            for (let i = 0; i < lv('recycler'); i++) { const px = b[0] + 4.6 + i * 5.3, dh = this.dachHoehe(px, cz), p = V3(px, dh + 3.9, cz);
                mesh(new THREE.SphereGeometry(3, 24, 16), M.lack, p); merk('recycler', p.clone().add(V3(0, 3, 0)), up); mesh(new THREE.TorusGeometry(3.02, 0.35, 8, 32), M.lackB, p, ringQ(V3(0, 1, 0)));
                for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) mesh(cyl(0.18, p.clone().add(V3(dx, -2, dz)), V3(p.x + dx * 1.2, dh, p.z + dz * 1.2), 6), M.anthrazit);
                this.caps.push([p, p.clone().add(V3(0, 0.1, 0)), 3.4]); } }
        // Solarflügel: weitere Flügelpaare an den Masten (die Masten wachsen mit)
        const extra = STATION.solarmasten.map(() => 0); this.solarPunkte = this.solarBasis.slice();
        for (let i = 0; i < lv('solar'); i++) { const a = i % extra.length, m = STATION.solarmasten[a], f = this.solarFluegel(m, STATION.fluegelJeMast + extra[a]++); f.teile.forEach(([mk, geo]) => mesh(geo, M[mk])); this.solarPunkte.push(f.punkt); this.kaesten.push(...f.koll); }
        extra.forEach((n, a) => { if (!n) return; const m = STATION.solarmasten[a], d = V3(...m.dir), A = V3(...m.p).addScaledVector(d, m.laenge), B = A.clone().addScaledVector(d, n * 22);
            for (const [dx, dz] of [[2.1, 2.1], [2.1, -2.1], [-2.1, 2.1], [-2.1, -2.1]]) mesh(cyl(0.2, A.clone().add(V3(dx, 0, dz)), B.clone().add(V3(dx, 0, dz)), 6), M.anthrazit);
            this.caps.push([A, B, 3.4]); });
        // Reaktor unter dem Maschinenraum: Druckbehälter mit leuchtenden Ringen, Kühlflächen je Stufe
        if (lv('reaktor')) { const b = KB.maschinen, [x] = mitte(b), y = b[1] - 5.5, z0 = b[2] + 3, z1 = b[5] - 3, zm = (z0 + z1) / 2, n = lv('reaktor');
            mesh(cyl(4, V3(x, y, z0), V3(x, y, z1), 32), M.rumpfD); for (const zz of [z0, z1]) mesh(new THREE.SphereGeometry(4, 24, 12), M.rumpfD, V3(x, y, zz));
            mesh(cyl(1, V3(x, b[1], zm), V3(x, y + 3.5, zm), 12), M.anthrazit);
            for (let i = 0; i < n; i++) { const o = mesh(new THREE.TorusGeometry(4.08, 0.35, 8, 40), reaktorGlut, V3(x, y, zm + (i - (n - 1) / 2) * 4)); o.castShadow = false; }
            for (let i = 0; i < 2 * n; i++) { const sd = i % 2 ? 1 : -1, zz = zm + (Math.floor(i / 2) - (n - 1) / 2) * 5.5; const p = uvs(new THREE.BoxGeometry(12, 0.25, 4.8), 3, 1.2); p.translate(x + sd * 11, y, zz); mesh(p, M.kuehler); this.kaesten.push([x + sd * 11 - 6, y - 0.25, zz - 2.4, x + sd * 11 + 6, y + 0.25, zz + 2.4]); mesh(cyl(0.2, V3(x + sd * 4, y, zz), V3(x + sd * 5, y, zz), 6), M.metall); }
            this.caps.push([V3(x, y, z0), V3(x, y, z1), 4.4]); for (const zz of [z0 + 3, zm, z1 - 3]) merk('reaktor', V3(x, y - 4, zz), V3(0, -1, 0)); }
        // Raffinerie: Schmelzofen auf der Wertstoffhalle, glühende Öffnung, Schlote je Stufe
        if (lv('raffinerie')) { const p = V3(94, STATION.dachdeck.y + 2.2, 8), glut = this.ofenGlut || (this.ofenGlut = new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 }));
            mesh(new THREE.BoxGeometry(5, 4.4, 7), M.rumpfD, p); const o = mesh(new THREE.BoxGeometry(2.4, 0.3, 4), glut, p.clone().add(V3(0, 2.25, 0))); o.castShadow = false;
            for (let k = 0; k < lv('raffinerie'); k++) mesh(cyl(0.6, p.clone().add(V3(0, 2.2, -2.5 + k * 2.5)), p.clone().add(V3(0, 5.5, -2.5 + k * 2.5)), 12), M.anthrazit);
            this.caps.push([p.clone().add(V3(0, 0, -3)), p.clone().add(V3(0, 0, 3)), 3.2]); }
        // Strahlungsschild (T2-6): bleigraue Platten mit gelben Rändern außen an Strebe A, Lounge A, Kabinengang und Krankenstation (je Stufe mehr)
        if (lv('schild')) {
            if (!this.schildM) { this.schildM = M.anthrazit.clone(); this.schildM.color.setHex(0x646c76); this.schildRand = M.gelb.clone(); }
            const stellen = []; for (const rid of ['gangA', 'loungeA', 'wohnring', 'krankenstation', 'quartier']) for (const st of this.wandStuecke[rid] || []) { if (st.y1 - st.y0 < 3) continue;
                for (let t = st.a0 + 1; t <= st.a1 - 1; t += 1.5) for (const y of [st.y0 + 1.2, st.y0 + 3.4]) if (y + 1.1 < st.y1 - 0.2) stellen.push({ st, t, y }); }
            const n = Math.min(stellen.length, [0, 30, 60, 96][lv('schild')]), schritt = stellen.length / n, platten = [], raender = []; this.schildPlatten = n;
            for (let i = 0; i < n; i++) { const { st, t, y } = stellen[Math.floor(i * schritt)], o = st.aussen + st.n * 0.14, B = (w, h, d, dy = 0) => { const geo = new THREE.BoxGeometry(st.ax === 'x' ? d : w, h, st.ax === 'x' ? w : d); geo.translate(st.ax === 'x' ? o : t, y + dy, st.ax === 'x' ? t : o); return prep(geo); };
                platten.push(B(1.3, 2.0, 0.24)); raender.push(B(1.34, 0.12, 0.3, 1.02), B(1.34, 0.12, 0.3, -1.02)); }
            mesh(mergeGeometries(platten, false), this.schildM, null, null, this.ringMod); mesh(mergeGeometries(raender, false), this.schildRand, null, null, this.ringMod); }
        // Antrieb (T3-9): die vier Düsen des Triebwerksblocks glühen je Stufe heller, dazu je Stufe zwei kleine Ionentriebwerke unten am Block
        { const n = lv('antrieb'), T = STATION.triebwerk, b = T.box; if (this.ionGlut) this.ionGlut.emissiveIntensity = 0.6 + n * 1.1;
            const klein = this.ionKlein || (this.ionKlein = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x93c5fd, emissiveIntensity: 3 }));
            for (let i = 0; i < 2 * n; i++) { const z = b[2] + 3 + i * (b[5] - b[2] - 6) / Math.max(1, 2 * n - 1), y = b[1] + 3, xe = b[0], gr = 1.4;
                mesh(cyl(gr, V3(xe + 2, y, z), V3(xe - 1, y, z), 16), M.anthrazit); mesh(along(new THREE.CylinderGeometry(gr * 1.2, gr * 0.8, 1, 16, 1, true), V3(xe - 1, y, z), V3(xe - 3.2, y, z)), M.metall);
                const gl = mesh(new THREE.CircleGeometry(gr, 16), klein, V3(xe - 1.1, y, z), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(-1, 0, 0))); gl.castShadow = false; merk('antrieb', V3(xe - 1, y + gr + 0.2, z), up);
                this.caps.push([V3(xe + 2, y, z), V3(xe - 3.2, y, z), gr * 1.3]); } }
        // Lagermodul: Container-Gestell auf der Wertstoffhalle (je Stufe 2 × 2 Container)
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss];
        const DY = STATION.dachdeck.y; for (let i = 0; i < lv('lager'); i++) { const z = -3.4 + i * 7.2, x = 66; mesh(new THREE.BoxGeometry(11, 0.6, 6.8), M.anthrazit, V3(x, DY + 0.3, z));
            for (let c = 0; c < 4; c++) { const geo = uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2), 2.4, 1); mesh(geo, CC[(i + c) % 4], V3(x - 2.4 + (c % 2) * 4.8, DY + 1.9 + Math.floor(c / 2) * 2.65, z)); }
            this.caps.push([V3(x, DY + 3, z - 3), V3(x, DY + 3, z + 3), 5.5]); }
        G0.updateMatrixWorld(true);
    }
    update(dt, state) {
        this.t += dt; if (this.rad) this.rad.rotation.x = this.t * 0.035; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.portRings.forEach((r, k) => { r.material.emissiveIntensity = 0.9 + (0.5 + 0.5 * Math.sin(this.t * 3 + k)) * 0.9; });
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.M.padRing.emissiveIntensity = 1.6 + pulse * 0.8;
        if (state.betrieb) this.ausbau(state.betrieb.mod || {}); if (this.ledMat) this.ledMat.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(this.t * 1.6));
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
    // Hindernisse in Stationskoordinaten: Kästen (Räume, Halle, Pads, Stege, Technikdeck) und Kapseln (Masten, Tanks, Module)
    trifft(origin, dir, range) {
        const o = this.group.worldToLocal(origin.clone()), d = dir.clone().applyQuaternion(ROT.clone().invert()), p = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), caps = this.caps.concat(this.dynCaps);
        for (let t = 0; t <= range; t += 0.4) { p.copy(o).addScaledVector(d, t);
            for (const b of this.kaesten) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return this.group.localToWorld(p.clone());
            for (const [a, b, r] of caps) { ab.subVectors(b, a); ap.subVectors(p, a); const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, k); if (p.distanceTo(q) < r) return this.group.localToWorld(p.clone()); }
            if (this._ring(p, q, 0)) return this.group.localToWorld(p.clone());
            for (const W of this.walzen || []) if (p.x > W.x0 && p.x < W.x1 && Math.hypot(p.y - W.y, p.z - W.z) < W.r) return this.group.localToWorld(p.clone()); }
        return null;
    }
    collide(p, vel, pad = 0) {
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const b of this.kaesten) { const tiefe = [lp.x - b[0] + pad, b[3] + pad - lp.x, lp.y - b[1] + pad, b[4] + pad - lp.y, lp.z - b[2] + pad, b[5] + pad - lp.z]; if (Math.min(...tiefe) <= 0) continue;
            const i = tiefe.indexOf(Math.min(...tiefe)); n.set(0, 0, 0).setComponent(i >> 1, i & 1 ? 1 : -1); push(n, tiefe[i]); }
        for (const [a, b, r] of this.caps.concat(this.dynCaps)) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r + pad && d > 1e-4) push(n.multiplyScalar(1 / d), r + pad - d); }
        // T3-9: Hauptzylinder (Walze): radial hinaus oder über die Stirnseite, was näher ist
        for (const W of this.walzen || []) { const dy = lp.y - W.y, dz = lp.z - W.z, d = Math.hypot(dy, dz), ea = lp.x - (W.x0 - pad), eb = W.x1 + pad - lp.x; if (ea <= 0 || eb <= 0 || d >= W.r + pad) continue;
            const ra = W.r + pad - d; if (ra <= Math.min(ea, eb) && d > 1e-4) push(n.set(0, dy / d, dz / d), ra); else if (ea < eb) push(n.set(-1, 0, 0), ea); else push(n.set(1, 0, 0), eb); }
        const rg = this._ring(lp, q, pad); if (rg) { n.subVectors(lp, q); const d = n.length(); if (d > 1e-4) push(n.multiplyScalar(1 / d), rg.r + pad - d); }
        if (hit) { p.copy(this.group.localToWorld(lp)); vel.copy(lv.applyQuaternion(ROT)); }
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
