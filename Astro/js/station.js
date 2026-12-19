// Astro räumt auf – „Wertstoffhof Orbit 1“, Teil 3 (T3-4): die neue Außenhülle aus dem Grundriss.
// Jeder Raum bekommt außen eine Hülle genau um seine Wände; Fenster sind echte Öffnungen an denselben Stellen wie drinnen (von außen sieht man hinein).
// Hub in der Mitte (zwei Etagen, Glasdach über dem Atrium), vier Streben mit Lounges, acht offene Landepads mit Stegen, an Strebe D die
// Wertstoffhalle mit den vier Abgabeports. Darunter das Technikdeck, oben Solarmasten. Kein Wohnring, kein Hangar mehr.
// Eigene Koordinaten = Stationskoordinaten von innen, nur verschoben (Mitte des Hubs im Ursprung): +X zeigt zu Sektor 1 (Strebe D), +Z nach Norden (Strebe A).
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { prep } from './models.js';
import { STATION, DECK, HUELLE, LANDEPADS, HALLE, innenNachAussen, aussenNachInnen } from './daten/station.js';
import { RAEUME, fensterWelt, weltBox, TUEREN } from './daten/raeume.js';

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
const SI = INNEN.schleuse, AXM = (SI[0] + SI[3]) / 2, AZ = KASTEN.schleuse[2];                 // äußere Schleusentür: Südwand der Schleuse (Außenfläche)
const HB = HALLE.box, HZ = HB[2], PS = HALLE.portR, PY = HALLE.portY;                           // Wertstoffhalle, Ports in der Südwand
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
export const EINSCHLAG = L2W(V3(-18, 30, -2));                                                  // Ziel trudelnder Satelliten (über dem Hub)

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
        M.rumpf = pbr('rumpf', { repeat: 1, ao: true, color: 0xd8dad3, env: 0.9 }); M.rumpfD = pbr('rumpf', { repeat: 1, ao: true, color: 0x8a9097, env: 0.9 });
        M.gelb = pbr('lack', { repeat: 2, ao: true, color: 0xeaa81b, env: 0.8 }); M.anthrazit = pbr('metall', { repeat: 2, color: 0x2b3036, env: 0.9 });
        M.cBlau = pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }); M.cOrange = pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }); M.cGrau = pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }); M.cWeiss = pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 });
        M.gruen.emissive.setHex(0x00ff66);
        // Fenster: von weitem leuchtend (Glas mit Licht dahinter), von nahem durchsichtig (dahinter wird der Raum mitgezeichnet)
        this.glasLeucht = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, map: glasTex(), metalness: 0.6, roughness: 0.08, emissive: 0xffffff, emissiveMap: glasTex(true), emissiveIntensity: 0.9, envMapIntensity: 0.9 });
        this.glasDurch = new THREE.MeshStandardMaterial({ color: 0xa8c4dc, metalness: 0.3, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, envMapIntensity: 1.4 });
        const byMat = {}; const put = (k, geo) => (byMat[k] = byMat[k] || []).push(prep(geo));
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
        for (const h of HUELLE) {
            const [X0, Y0, Z0, X1, Y1, Z1] = h.box, [ix0, iy0, iz0, ix1, iy1, iz1] = h.innen, mat = h.dunkel ? 'rumpfD' : 'rumpf', art = h.art === 'raum' ? 'hub' : h.art;
            if (art !== 'hub' || !this.teile.some(t => t.art === 'hub')) teil(art, art === 'hub' ? 'hub' : h.id);
            this.kaesten.push(h.box.slice());
            // Boden- und Dachplatte: nur über dem eigenen Raum (darüber/darunter liegende Räume ausgespart), Atrium mit Glasdach
            const OL = h.id === 'atrium' && RAEUME.atrium.oberlicht ? (() => { const [a, b, c, d] = weltBox('atrium'), o = RAEUME.atrium.oberlicht, dz = b - RAEUME.atrium.grundriss[1], dx = a - RAEUME.atrium.grundriss[0], p = innenNachAussen(o[0] + dx, 0, o[1] + dz), q = innenNachAussen(o[2] + dx, 0, o[3] + dz); return [p[0], q[0], p[2], q[2]]; })() : null;
            for (const [y0, y1, dach] of [[Y0, iy0 - EPS, false], [iy1 + EPS, Y1, true]]) {
                const loecher = HUELLE.filter(o => o !== h).map(o => schnitt([ix0, y0, iz0, ix1, y1, iz1], o.innen)).filter(Boolean).map(s => [s[0], s[3], s[2], s[5]]);
                if (dach && OL) loecher.push(OL);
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
                const loecher = HUELLE.filter(o => o !== h).map(o => schnitt(slab, o.innen)).filter(Boolean).map(s => ax === 'x' ? [s[2], s[5], s[1], s[4]] : [s[0], s[3], s[1], s[4]]);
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
                    const T0 = n < 0 ? plat[0] - 0.12 : c, T1 = n < 0 ? c : plat[1] + 0.12, Q = (p0, p1, y0, y1) => ax === 'x' ? [T0, y0, p0, T1, y1, p1] : [p0, y0, T0, p1, y1, T1];
                    bb('anthrazit', Q(f.von - 0.2, f.bis + 0.2, f.unten - 0.35, f.unten + 0.04), 4); bb('anthrazit', Q(f.von - 0.2, f.bis + 0.2, f.oben - 0.04, f.oben + 0.3), 4);
                    const k = Math.max(1, Math.round(L / f.teilung)); for (let i = 0; i <= k; i++) { const t = f.von + i * L / k; bb('anthrazit', Q(t - 0.16, t + 0.16, f.unten, f.oben), 4); }
                    if (f.voll && hh > 9) bb('anthrazit', Q(f.von, f.bis, f.unten + hh * 0.52 - 0.12, f.unten + hh * 0.52 + 0.12), 4); }
                // Rippen an hohen Wänden, Leuchtbänder an den Streben
                const ganz = st => st.y0 <= Y0 + 0.01 && st.y1 >= Y1 - 0.01;
                if (h.art === 'raum' && h.hoehe >= 8) for (const st of this.wandStuecke[h.id].filter(s => s.seite === seite && ganz(s) && s.a1 - s.a0 > 6)) for (let t = st.a0 + 3.5; t < st.a1 - 2.5; t += 8) {
                    const R = n < 0 ? [aussen - 0.42, aussen] : [aussen, aussen + 0.42]; bb('anthrazit', ax === 'x' ? [R[0], Y0 + 0.4, t - 0.35, R[1], Y1 - 0.5, t + 0.35] : [t - 0.35, Y0 + 0.4, R[0], t + 0.35, Y1 - 0.5, R[1]], 4); }
                if (h.art === 'strebe' && (ax === 'x') === (ix1 - ix0 < iz1 - iz0)) for (const st of this.wandStuecke[h.id].filter(s => s.seite === seite && ganz(s) && s.a1 - s.a0 > 3)) {
                    const R = n < 0 ? [aussen - 0.1, aussen] : [aussen, aussen + 0.1], y = iy0 + 3.1; put('lager', kastenGeo(ax === 'x' ? [R[0], y, st.a0 + 0.6, R[1], y + 0.14, st.a1 - 0.6] : [st.a0 + 0.6, y, R[0], st.a1 - 0.6, y + 0.14, R[1]], 4)); }
            }
            // Sockelband und Dachkante (Profile außen herum, nur wo Wand ist)
            for (const st of this.wandStuecke[h.id]) { const R = st.n < 0 ? [st.aussen - 0.18, st.aussen] : [st.aussen, st.aussen + 0.18], Q = (y0, y1) => st.ax === 'x' ? [R[0], y0, st.a0, R[1], y1, st.a1] : [st.a0, y0, R[0], st.a1, y1, R[1]];
                if (st.y0 <= Y0 + 0.01) bb('anthrazit', Q(Y0 + 0.25, Y0 + 0.85), 4); if (st.y1 >= Y1 - 0.01) bb('anthrazit', Q(Y1 - 0.4, Y1), 4); }
            // obere Etage auf Stützen, wo darunter kein Raum ist
            if (h.y0 > 0.1) { const pts = []; for (let x = X0 + 1.2; x <= X1 - 1.19; x += Math.max(6, (X1 - X0 - 2.4) / Math.ceil((X1 - X0 - 2.4) / 11))) for (const z of [Z0 + 1.2, Z1 - 1.2]) pts.push([x, z]);
                for (const [x, z] of pts) { if (HUELLE.some(o => o.y0 < 0.1 && x > o.box[0] - 0.8 && x < o.box[3] + 0.8 && z > o.box[2] - 0.8 && z < o.box[5] + 0.8) || imInnern(x, 2, z)) continue;
                    put('anthrazit', cyl(0.55, V3(x, -1.5, z), V3(x, Y0, z), 12)); bx('rumpfD', 1.8, 0.6, 1.8, x, Y0 - 0.3, z); bx('rumpfD', 1.6, 0.5, 1.6, x, -1.25, z); this.caps.push([V3(x, -1.5, z), V3(x, Y0, z), 0.6]); } }
            // Streben: Spanten außen herum, Leitungen auf dem Dach, Träger darunter
            if (h.art === 'strebe') { const lang = ix1 - ix0 > iz1 - iz0, [l0, l1] = lang ? [ix0, ix1] : [iz0, iz1];
                for (let t = l0 + 3; t < l1 - 2; t += 6) { const fp = lang ? [t - 0.6, Y0 - 0.4, Z0 - 0.4, t + 0.6, Y1 + 0.4, Z1 + 0.4] : [X0 - 0.4, Y0 - 0.4, t - 0.6, X1 + 0.4, Y1 + 0.4, t + 0.6];
                    if (HUELLE.some(o => o !== h && schnitt(fp, o.box)) || schnitt(fp, HB)) continue;
                    const q = 0.4; if (lang) { bb('anthrazit', [t - 0.35, Y1, Z0 - q, t + 0.35, Y1 + q, Z1 + q], 4); bb('anthrazit', [t - 0.35, Y0 - q, Z0 - q, t + 0.35, Y0, Z1 + q], 4); bb('anthrazit', [t - 0.35, Y0, Z0 - q, t + 0.35, Y1, Z0], 4); bb('anthrazit', [t - 0.35, Y0, Z1, t + 0.35, Y1, Z1 + q], 4); }
                    else { bb('anthrazit', [X0 - q, Y1, t - 0.35, X1 + q, Y1 + q, t + 0.35], 4); bb('anthrazit', [X0 - q, Y0 - q, t - 0.35, X1 + q, Y0, t + 0.35], 4); bb('anthrazit', [X0 - q, Y0, t - 0.35, X0, Y1, t + 0.35], 4); bb('anthrazit', [X1, Y0, t - 0.35, X1 + q, Y1, t + 0.35], 4); } }
                const m0 = lang ? (Z0 + Z1) / 2 : (X0 + X1) / 2, P = (t, y, s) => lang ? V3(t, y, m0 + s) : V3(m0 + s, y, t);
                for (const s of [-1.3, 1.3]) rod('metall', P(l0 + 0.5, Y1 + 0.75, s), P(l1 - 0.5, Y1 + 0.75, s), 0.32, 10);
                for (let t = l0 + 6; t < l1 - 3; t += 12) bx('lackG', lang ? 1.2 : 3.6, 0.5, lang ? 3.6 : 1.2, lang ? t : m0, Y1 + 0.35, lang ? m0 : t);
                truss(P(l0 + 1, Y0 - 1.8, 0), P(l1 - 1, Y0 - 1.8, 0), 1.6, 'anthrazit', 0.13); }
            // Lounges: Dachkanzel mit Positionslichtern
            if (h.art === 'lounge') { put('anthrazit', rumpfGeo(rechteck(X0 + 1.5, Z0 + 1.5, X1 - 1.5, Z1 - 1.5, 2), Y1, Y1 + 1.1, 0.4)); put('rumpf', rumpfGeo(rechteck(X0 + 3.5, Z0 + 3.5, X1 - 3.5, Z1 - 3.5, 2), Y1 + 1.1, Y1 + 2.2, 0.4));
                [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]].forEach(([x, z], i) => navs.push([V3(x, Y1 + 0.5, z), i % 2 ? 0x22c55e : 0xef4444])); }
            // Pad-Schleusen: Außentür (öffnet sich, wenn Astro davorsteht), Rahmen, Lampe, Schild
            if (h.art === 'padschleuse') { const s = h.tuer, ax = s[0], n = s[1] === '0' ? -1 : 1, mx = (ix0 + ix1) / 2, mz = (iz0 + iz1) / 2, at = ax === 'x' ? (n < 0 ? X0 : X1) + n * 0.12 : (n < 0 ? Z0 : Z1) + n * 0.12;
                const B = (u0, u1, y0, y1, d = 0.3) => ax === 'x' ? [Math.min(at, at + n * d), y0, mz + u0, Math.max(at, at + n * d), y1, mz + u1] : [mx + u0, y0, Math.min(at, at + n * d), mx + u1, y1, Math.max(at, at + n * d)];
                bb('gelb', B(-1.95, -1.5, 0, 3.5), 4); bb('gelb', B(1.5, 1.95, 0, 3.5), 4); bb('gelb', B(-1.95, 1.95, 3.1, 3.5), 4); bb('warn', B(-1.5, 1.5, -0.02, 0.06, 0.6), 2);
                // Türflügel (bewegen sich: padTuer) – außen vor der Öffnung
                const fl = sd => { const m = own(new THREE.BoxGeometry(ax === 'x' ? 0.16 : 1.52, 3.1, ax === 'x' ? 1.52 : 0.16), M.lackG); m.position.set(ax === 'x' ? at + n * 0.08 : mx, 1.55, ax === 'x' ? mz : at + n * 0.08); m.userData.sd = sd; return m; };
                this.padTueren[h.pad] = { L: fl(-1), R: fl(1), ax, mitte: ax === 'x' ? mz : mx, auf: 0 }; this.padTuer(h.pad, 0);
                const lp = ax === 'x' ? V3(at + n * 0.35, 3.85, mz) : V3(mx, 3.85, at + n * 0.35); navs.push([lp, 0xf59e0b]);
                const sch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.MeshStandardMaterial({ map: stencil([['PAD ' + h.pad, 140, 0.55]], 512, 144, '#111827', 'rgba(234,168,27,1)'), roughness: 0.7 }));
                sch.position.copy(lp).add(V3(0, 1.05, 0)); sch.lookAt(sch.position.clone().add(ax === 'x' ? V3(n, 0, 0) : V3(0, 0, n))); g.add(sch); }
        }
        // Fenster je Raum zu einem Teil zusammenfassen (Material wechselt: leuchtend oder durchsichtig)
        for (const [rid, list] of Object.entries(glasStuecke)) { const m = own(mergeGeometries(list, false), this.glasLeucht, false); m.userData.fenster = rid; this.fensterMesh[rid] = m; }

        // ---- Technikdeck unter dem Hub: Tanks, Leitungen, Kästen ----
        teil('unterdeck'); const UD = STATION.unterdeck, YU = UD.y[0];
        put('rumpfD', rumpfGeo(UD.poly, UD.y[0], UD.y[1], 1.6)); put('anthrazit', rumpfGeo(UD.poly, UD.y[1] - 2.6, UD.y[1] - 2, 0.15, 0.35));
        { const xs = UD.poly.map(p => p[0]), zs = UD.poly.map(p => p[1]), ux0 = Math.min(...xs), ux1 = Math.max(...xs), uz0 = Math.min(...zs), uz1 = Math.max(...zs); this.kaesten.push([ux0, UD.y[0], uz0, ux1, UD.y[1], uz1]);
            for (const z of [uz0 + 9, uz0 + 25, uz1 - 9]) { const x0 = ux0 + 6, x1 = ux1 - 22; put('lack', uvs(cyl(3.2, V3(x0, YU - 3.6, z), V3(x1, YU - 3.6, z), 28), 6, 4)); for (const x of [x0, x1]) put('lack', new THREE.SphereGeometry(3.2, 20, 12).translate(x, YU - 3.6, z));
                for (let x = x0 + 4; x < x1; x += 9) { const t = new THREE.TorusGeometry(3.25, 0.28, 6, 28); t.rotateY(Math.PI / 2); t.translate(x, YU - 3.6, z); put('anthrazit', t); rod('anthrazit', V3(x, YU + 0.5, z), V3(x, YU - 1, z), 0.6, 8); }
                this.caps.push([V3(x0, YU - 3.6, z), V3(x1, YU - 3.6, z), 3.4]); }
            for (const z of [uz0 + 3, uz1 - 3]) rod('metall', V3(ux0 + 2, YU - 0.9, z), V3(ux1 - 2, YU - 0.9, z), 0.45, 8);
            const rnd0 = zufall('unterdeck'); for (let i = 0; i < 8; i++) { const x = ux1 - 18 + rnd0() * 14, z = uz0 + 6 + rnd0() * (uz1 - uz0 - 12); put('anthrazit', new THREE.BoxGeometry(4 + rnd0() * 4, 1.6, 3 + rnd0() * 3).translate(x, YU - 0.8, z)); }
            for (let i = 0; i < 3; i++) this.rumpfPunkte.push({ p: V3(ux0 + 8 + i * 18, YU - 0.05, (uz0 + uz1) / 2), n: V3(0, -1, 0) }); }

        // ---- Luftschleuse des Hubs: Tür in der Südwand, Rahmen, Plattform ----
        teil('luftschleuse');
        bb('gelb', [AXM - 2.9, -0.1, AZ - 0.5, AXM - 2.3, 3.9, AZ]); bb('gelb', [AXM + 2.3, -0.1, AZ - 0.5, AXM + 2.9, 3.9, AZ]); bb('gelb', [AXM - 2.9, 3.6, AZ - 0.5, AXM + 2.9, 4.2, AZ]);
        this.doorL = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.lackG); this.doorL.position.set(AXM - 1.15, 1.75, AZ - 0.15);
        this.doorR = own(new THREE.BoxGeometry(2.3, 3.5, 0.3), M.lackG); this.doorR.position.set(AXM + 1.15, 1.75, AZ - 0.15);
        put('warn', uvs(new THREE.BoxGeometry(5, 0.3, 0.32), 6, 1).translate(AXM, 0.05, AZ - 0.2));
        this.alLight = own(new THREE.BoxGeometry(4.6, 0.25, 0.2), M.gruen.clone(), false); this.alLight.position.set(AXM, 4.38, AZ - 0.3);
        const alt = stencil([['LUFTSCHLEUSE', 110, 0.5]], 768, 180, '#111827', 'rgba(234,168,27,1)');
        const alSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), new THREE.MeshStandardMaterial({ map: alt, emissive: 0xffffff, emissiveMap: alt, emissiveIntensity: 0.35, roughness: 0.6 }));
        alSign.position.set(AXM, 4.95, AZ - 0.08); alSign.rotation.y = Math.PI; g.add(alSign);
        const PL = [AXM - 4.5, -1.5, AZ - 5.5, AXM + 4.5, -0.02, AZ]; VOLL('anthrazit', PL); put('gitter', new THREE.BoxGeometry(8.6, 0.06, 5.2).translate(AXM, 0, AZ - 2.75));
        put('gelb', new THREE.BoxGeometry(9, 0.12, 0.3).translate(AXM, 0.02, AZ - 5.4));
        for (const x of [PL[0] + 0.2, PL[3] - 0.2]) { for (const z of [AZ - 0.6, AZ - 3, AZ - 5.3]) rod('gelb', V3(x, 0, z), V3(x, 1.1, z), 0.06, 6); rod('gelb', V3(x, 1.1, AZ - 0.6), V3(x, 1.1, AZ - 5.3), 0.05, 6); }
        floods.push([AXM - 5, 6.2, AZ - 0.6], [AXM + 5, 6.2, AZ - 0.6]);

        // ---- Landepads mit Stegen: Platte mit Markierung, Leuchtring, Kantenlichter, Flutlichtmasten, Träger zur Schleuse ----
        this.padRinge = [];
        for (const P of LANDEPADS) { teil('landepad', 'pad-' + P.id); teil('steg', 'steg-' + P.id);
            const [cx, cz] = P.mitte, s = P.s, T = -1.6;
            put('anthrazit', rumpfGeo(rechteck(cx - s, cz - s, cx + s, cz + s, 3), T, -0.02, 0.35)); this.kaesten.push([cx - s, T, cz - s, cx + s, 0, cz + s]);
            const top = new THREE.Mesh(new THREE.PlaneGeometry(2 * s - 1.2, 2 * s - 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: padTex(P.id, P.klein), roughness: 0.82, metalness: 0.3 })); top.position.set(cx, 0.005, cz); { const w = P.weg, n = w.length; top.rotation.y = Math.atan2(-Math.sign(w[n - 1][0] - w[n - 2][0]), -Math.sign(w[n - 1][1] - w[n - 2][1])); } top.receiveShadow = true; g.add(top);   // Schrift lesbar, wenn man vom Steg kommt
            put('padRing', new THREE.TorusGeometry(s * 0.72, 0.09, 6, 96).rotateX(Math.PI / 2).translate(cx, 0.04, cz));
            { const h = (2 * s - 1.2) * (P.klein ? 0.2 : 0.16), q = []; for (const [w, d, x, z] of [[2 * h, 0.25, 0, -h], [2 * h, 0.25, 0, h], [0.25, 2 * h, -h, 0], [0.25, 2 * h, h, 0]]) q.push(new THREE.BoxGeometry(w, 0.12, d).translate(x, 0, z));
                const wm = new THREE.Mesh(mergeGeometries(q, false), new THREE.MeshStandardMaterial({ color: 0x1a1005, emissive: 0xff9a1a, emissiveIntensity: 3 })); wm.position.set(cx, 0.07, cz); wm.visible = false; g.add(wm); this.padWarn[P.id] = wm; }   // Lift-Warnrahmen um die Hubplattform
            for (const sd of [-1, 1]) for (let t = -s + 5; t <= s - 5 + 1e-6; t += 5) { put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + t, 0.07, cz + sd * (s - 0.5))); put('bernstein', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(cx + sd * (s - 0.5), 0.07, cz + t)); }
            // Flutlichtmasten an den Ecken weg vom Steg (Ankunftsrichtung = letztes Stück des Stegs)
            const weg = P.weg, wl = weg.length, dx = Math.sign(weg[wl - 1][0] - weg[wl - 2][0]), dz = Math.sign(weg[wl - 1][1] - weg[wl - 2][1]); for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (ex === -dx && dx || ez === -dz && dz) continue; const x = cx + ex * (s - 1.6), z = cz + ez * (s - 1.6);
                rod('anthrazit', V3(x, 0, z), V3(x, 7, z), 0.16, 8); bx('lackG', 0.9, 0.4, 0.9, x, 7.1, z); floods.push([x, 7.4, z]); navs.push([V3(x, 7.6, z), 0xffffff]); this.caps.push([V3(x, 0, z), V3(x, 7.3, z), 0.6]); }
            // Steg (Gitterboden, Geländer, blaue Leuchten) und Träger darunter
            for (const S of P.stege) { const { x0, x1, z0, z1 } = S;
                VOLL('anthrazit', [x0, -0.45, z0, x1, -0.02, z1]); put('gitter', new THREE.BoxGeometry(x1 - x0 - 0.2, 0.04, z1 - z0 - 0.2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2));
                const lang = S.lang, L = lang ? x1 - x0 : z1 - z0;
                for (const sd of [-1.25, 1.25]) { const A = lang ? V3(x0 + 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z0 + 0.1), B = lang ? V3(x1 - 0.1, 1.1, (z0 + z1) / 2 + sd) : V3((x0 + x1) / 2 + sd, 1.1, z1 - 0.1); rod('gelb', A, B, 0.05, 6);
                    for (let t = 0.1; t <= L - 0.1 + 1e-6; t += Math.max(1, (L - 0.2) / Math.max(1, Math.round((L - 0.2) / 2)))) { const p = A.clone().lerp(B, Math.min(1, t / L)); rod('gelb', V3(p.x, 0, p.z), p, 0.05, 6); put('lager', new THREE.BoxGeometry(0.22, 0.08, 0.22).translate(p.x, 0.05, p.z)); } }
                if (L > 4) truss(lang ? V3(x0 + 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z0 + 0.5), lang ? V3(x1 - 0.5, -1.4, (z0 + z1) / 2) : V3((x0 + x1) / 2, -1.4, z1 - 0.5), 1.2, 'anthrazit', 0.1); }
            put('rumpfD', cyl(1.4, V3(cx, T, cz), V3(cx, T - 4, cz), 16)); put('anthrazit', new THREE.CylinderGeometry(2.2, 1.4, 1.2, 16).translate(cx, T - 4.6, cz)); this.caps.push([V3(cx, T, cz), V3(cx, T - 5.2, cz), 2.2]);
            this.rumpfPunkte.push({ p: V3(cx + s * 0.4, 0.05, cz - s * 0.4), n: V3(0, 1, 0) });
        }

        // ---- Wertstoffhalle an Strebe D mit den vier Abgabeports (Südwand) ----
        teil('wertstoffhalle'); VOLL('rumpfD', HB);
        put('rumpfD', rumpfGeo(rechteck(HB[0] - 0.6, HB[2] - 0.6, HB[3] + 0.6, HB[5] - 0.3, 1.2), HB[4] - 1.4, HB[4] + 0.6, 0.5));
        for (const y of [3.2, 16.4]) put('anthrazit', rumpfGeo(rechteck(HB[0], HB[2], HB[3], HB[5] - 0.1), y, y + 0.6, 0.15, 0.4));
        for (let x = HB[0] + 2; x < HB[3] - 1; x += 6.75) if (HALLE.ports.every(p => Math.abs(x - p) > 6.2)) bb('anthrazit', [x - 0.4, 3.8, HZ - 0.35, x + 0.4, 16.4, HZ + 0.1]);
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x8a9098, side: THREE.DoubleSide, envMapIntensity: 1 });
        HALLE.ports.forEach((px, k) => { teil('abgabeport', 'port-' + (k + 1));
            const PM = new THREE.Matrix4().compose(V3(px, PY, HZ), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI / 2), V3(PS, PS, PS)), T = geo => geo.applyMatrix4(PM);   // Portraum: +x zeigt hinaus
            const oct = new THREE.CylinderGeometry(7.6, 7.6, 3.4, 8, 1, true); oct.rotateZ(Math.PI / 2); oct.rotateX(Math.PI / 8); oct.translate(1.6, 0, 0); put('rumpfD', uvs(T(oct), 6, 1)); const deckel = new THREE.RingGeometry(5.7, 7.6, 8, 1); deckel.rotateZ(Math.PI / 8); deckel.rotateY(Math.PI / 2); deckel.translate(3.3, 0, 0); put('rumpfD', T(deckel));
            const fun = new THREE.LatheGeometry([V3(2.6, -3.2, 0), V3(3.4, -2.4, 0), V3(4.6, -1.4, 0), V3(5.6, -0.4, 0), V3(5.8, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(3.35, 0, 0); own(T(fun), funMat);
            const schl = new THREE.Mesh(T(new THREE.CircleGeometry(2.7, 32).rotateY(Math.PI / 2).translate(0.2, 0, 0)), M.schlund); g.add(schl);
            this.portRings.push(own(T(new THREE.TorusGeometry(6.1, 0.38, 10, 64).rotateY(Math.PI / 2).translate(3.45, 0, 0)), M.gruen.clone(), false));
            const rim = new THREE.TorusGeometry(6.9, 0.55, 10, 8); rim.rotateY(Math.PI / 2); rim.rotateX(Math.PI / 8); rim.translate(3.3, 0, 0); put('anthrazit', T(rim));
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshStandardMaterial({ map: stencil([['PORT ' + (k + 1), 120, 0.42], ['ABGABE', 54, 0.82]], 512, 200, '#111827', 'rgba(234,168,27,1)'), roughness: 0.7 }));
            lbl.position.set(px, 1.05, HZ - 0.07); lbl.rotation.y = Math.PI; g.add(lbl);
            this.caps.push([V3(px, PY, HZ), V3(px, PY, HZ - 2 * PS), 6.2 * PS]); floods.push([px, PY + 8.5, HZ - 1]); });
        teil('schriftzug');
        const nameTex = stencil([['WERTSTOFFHOF  ORBIT 1', 150, 0.42], ['ORBITAL SALVAGE & RECYCLING · DEPOT-01', 58, 0.82]], 2048, 300, '#e5e7eb');
        const name = new THREE.Mesh(new THREE.PlaneGeometry(44, 6.4), new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: nameTex, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -2 }));
        name.position.set((HB[0] + HB[3]) / 2, 21.4, HZ - 0.06); name.rotation.y = Math.PI; g.add(name);
        // Dach der Halle: Kräne, feste Containerstapel
        const CC = ['cBlau', 'cOrange', 'cGrau', 'cWeiss'], HT = HB[4];
        for (const [x, z, ry] of STATION.kraene) { teil('kran', `kran-${x}`); const b0 = V3(x, HT, z); bx('anthrazit', 3, 1, 3, x, HT + 0.5, z); rod('gelb', b0, b0.clone().add(V3(0, 11, 0)), 0.5, 8); const top2 = b0.clone().add(V3(0, 11, 0)), tip = top2.clone().add(V3(Math.sin(ry) * 14, 3, Math.cos(ry) * 14)); truss(top2, tip, 1.1, 'gelb', 0.12); rod('metall', tip, tip.clone().add(V3(0, -6, 0)), 0.06, 4); navs.push([tip.clone(), 0xfacc15]); this.caps.push([b0, top2, 1]); }
        for (let i = 0; i < 6; i++) { const x = 76 + (i % 2) * 5, z = HB[2] + 6 + Math.floor(i / 2) * 6.8; put(CC[(i * 3) % 4], uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).translate(x, HT + 1.3, z), 2.4, 1)); if (i % 3 === 0) put(CC[(i + 1) % 4], uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2).translate(x, HT + 3.95, z), 2.4, 1)); }
        navs.push([V3(HB[0] + 0.5, HT + 0.6, HZ + 0.5), 0xef4444], [V3(HB[3] - 0.5, HT + 0.6, HZ + 0.5), 0x22c55e]);
        for (let i = 0; i < 3; i++) this.rumpfPunkte.push({ p: V3(HB[0] + 10 + i * 15, HT + 0.05, -10), n: V3(0, 1, 0) });

        // ---- Technik auf den Dächern (Lüfter, Klimakästen) – frei bleiben Modulplätze, Glasdach, Masten ----
        const frei = ['garten', 'maschinen', 'lager', 'gangA', 'werkstatt', 'leitstelle'].map(id => KASTEN[id]).concat([[-26, 0, -16, 26, 40, 16]]);
        for (const h of HUELLE) { if (h.art !== 'raum' || h.hoehe < 4) continue; const [x0, , z0, x1, top, z1] = h.box, rnd = zufall(h.id), W0 = x1 - x0, D0 = z1 - z0, n = Math.min(8, Math.floor(W0 * D0 / 200));
            for (let i = 0; i < 2; i++) this.rumpfPunkte.push({ p: V3(x0 + W0 * (0.25 + rnd() * 0.5), this.dachHoehe(x0 + W0 / 2, z0 + D0 / 2) + 0.05, z0 + D0 * (0.25 + rnd() * 0.5)), n: V3(0, 1, 0) });
            for (let i = 0; i < n; i++) { const x = x0 + 3 + rnd() * (W0 - 6), z = z0 + 3 + rnd() * (D0 - 6); if (frei.some(f => x > f[0] - 2 && x < f[3] + 2 && z > f[2] - 2 && z < f[5] + 2) || this.dachHoehe(x, z) > top + 0.1) continue;
                if (rnd() < 0.5) { bx('lackG', 2.8, 1.4, 2, x, top + 0.7, z); put('gitter', new THREE.BoxGeometry(2.2, 0.08, 1.5).translate(x, top + 1.42, z)); }
                else { put('metall', cyl(0.8, V3(x, top, z), V3(x, top + 1.6, z), 14)); put('anthrazit', new THREE.CylinderGeometry(1.15, 1.15, 0.25, 14).translate(x, top + 1.7, z)); } } }

        // ---- Antennenmast auf der Werkstatt ----
        { teil('antenne'); const b = KASTEN.werkstatt, x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, y0 = b[4];
            bx('rumpfD', 5, 2, 5, x, y0 + 1, z); truss(V3(x, y0 + 2, z), V3(x, y0 + 20, z), 1.6, 'anthrazit', 0.14);
            const dish = new THREE.SphereGeometry(5, 32, 10, 0, Math.PI * 2, 0, 0.75); dish.applyMatrix4(new THREE.Matrix4().compose(V3(x - 3, y0 + 22, z), new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), V3(-0.55, 0.6, 0.58).normalize()), V3(1, 1, 1))); put('lack', dish);
            rod('metall', V3(x, y0 + 20, z), V3(x, y0 + 31, z), 0.18, 6); navs.push([V3(x, y0 + 31.4, z), 0xef4444]); this.caps.push([V3(x, y0, z), V3(x, y0 + 22, z), 3.5]);
            for (const [dx, dz] of [[-8, -6], [-7, 6]]) { rod('metall', V3(x + dx, y0, z + dz), V3(x + dx, y0 + 7, z + dz), 0.12, 6); put('lack', new THREE.SphereGeometry(0.6, 12, 8).translate(x + dx, y0 + 7.4, z + dz)); } }

        // ---- Mittelturm (Port-Olisar-Art): oben auf vier Beinen über dem Glasdach, unten unter dem Technikdeck; Scheiben mit Fensterband ----
        teil('turm'); const TU = STATION.turm, TR = TU.r;
        put('rumpf', cyl(TR, V3(0, TU.oben[0], 0), V3(0, TU.oben[1], 0), 20)); put('rumpf', cyl(TR, V3(0, TU.unten[0], 0), V3(0, TU.unten[1], 0), 20));
        for (const [a, b] of [TU.oben, TU.unten]) { truss(V3(0, a, 0), V3(0, b, 0), TR * 2 + 2.2, 'anthrazit', 0.2); this.caps.push([V3(0, a, 0), V3(0, b, 0), TR + 1.4]);
            put('rumpfD', new THREE.SphereGeometry(TR + 2.2, 20, 12).translate(0, b, 0)); navs.push([V3(0, b + Math.sign(b) * (TR + 2.6), 0), 0xef4444]); }
        put('rumpfD', new THREE.CylinderGeometry(7, 9, 3, 24).translate(0, TU.oben[0] + 1.5, 0)); this.kaesten.push([-8.5, TU.oben[0], -8.5, 8.5, TU.oben[0] + 3, 8.5]);
        { const AI = INNEN.atrium; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const fuss = V3(sx * (AI[3] - 3), KASTEN.atrium[4], sz * (AI[5] - 3)), kopf = V3(sx * 6, TU.oben[0] + 0.5, sz * 6);
            truss(fuss, kopf, 1.6, 'anthrazit', 0.14); put('rumpf', cyl(0.7, fuss, kopf, 10)); bx('rumpfD', 3, 1, 3, fuss.x, fuss.y + 0.5, fuss.z); this.caps.push([fuss, kopf, 1.4]); } }
        for (const y of TU.scheiben) { const gross = Math.abs(y) < 70 ? 12 : 9; put('rumpf', rumpfGeo(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * gross, Math.sin(i / 12 * Math.PI * 2) * gross]), y - 2.4, y + 2.4, 0.9));
            put('anthrazit', rumpfGeo(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * gross, Math.sin(i / 12 * Math.PI * 2) * gross]), y - 0.35, y + 0.35, 0.05, 0.25));
            put('weisslicht', new THREE.CylinderGeometry(gross - 0.32, gross - 0.32, 0.5, 12, 1, true).translate(0, y + 1.15, 0)); this.kaesten.push([-gross * 0.97, y - 2.4, -gross * 0.97, gross * 0.97, y + 2.4, gross * 0.97]);
            for (let i = 0; i < 3; i++) this.rumpfPunkte.push({ p: V3(Math.cos(i * 2.1) * gross * 0.6, y + 2.45, Math.sin(i * 2.1) * gross * 0.6), n: V3(0, 1, 0) }); }
        // ---- Drei große Ringe um die Station (Kastenprofil, Knoten, Lichtband innen); zwei stehen schräg über Kreuz, einer liegt waagrecht über den Streben ----
        this.ringe = [];
        { const [rb, rd] = STATION.ringQuerschnitt;
            STATION.ringe.forEach((R, k) => { teil('ring', 'ring-' + k); const c = V3(...R.mitte), n = V3(...R.achse).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), T = geo => geo.applyQuaternion(q).translate(c.x, c.y, c.z);
                put(k < 2 ? 'rumpf' : 'rumpfD', uvs(T(new THREE.LatheGeometry([V3(R.r - rb / 2, -rd / 2, 0), V3(R.r + rb / 2, -rd / 2, 0), V3(R.r + rb / 2, rd / 2, 0), V3(R.r - rb / 2, rd / 2, 0), V3(R.r - rb / 2, -rd / 2, 0)], 200)), 120, 1));
                for (const sd of [-1, 1]) put('anthrazit', T(new THREE.TorusGeometry(R.r + rb / 2 + 0.05, 0.22, 4, 200).rotateX(Math.PI / 2).translate(0, sd * (rd / 2 - 0.2), 0)));
                put('lager', T(new THREE.TorusGeometry(R.r - rb / 2 - 0.08, 0.16, 4, 200).rotateX(Math.PI / 2)));
                for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rad = V3(Math.cos(a), 0, Math.sin(a)), kn = new RoundedBoxGeometry(5.5, rd + 1.6, 4.5, 2, 0.6);
                    kn.applyMatrix4(new THREE.Matrix4().makeBasis(rad, V3(0, 1, 0), V3().crossVectors(rad, V3(0, 1, 0))).setPosition(rad.clone().multiplyScalar(R.r))); put('rumpfD', T(kn));
                    if (i % 6 === 0) navs.push([V3(Math.cos(a) * (R.r + rb / 2 + 1), 0, Math.sin(a) * (R.r + rb / 2 + 1)).applyQuaternion(q).add(c), i % 12 ? 0xffffff : 0xef4444]); }
                this.ringe.push({ c, n, R: R.r, r: Math.max(rb, rd) / 2 + 0.9 }); });
            // Speichen vom Turm zum liegenden Ring (dort, wo ihn die schrägen Ringe kreuzen)
            const HR = STATION.ringe[2]; for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = V3(dx, 0, dz).normalize(), a = V3(0, HR.mitte[1], 0).addScaledVector(d, TR + 1), b = V3(0, HR.mitte[1], 0).addScaledVector(d, HR.r - 1.8);
                truss(a, b, 2.6, 'anthrazit', 0.2); put('rumpf', cyl(0.9, a, b, 10)); this.caps.push([a, b, 1.9]); put('rumpfD', new RoundedBoxGeometry(8, 7, 8, 2, 1).translate(b.x + d.x * 1.8, b.y, b.z + d.z * 1.8)); } }
        // ---- Solarausleger am Mittelturm: oben zwei nach Ost/West, unten zwei nach Nord/Süd; Flügelpaare quer ----
        this.solarFluegel = (m, k) => { const d = V3(...m.dir), q = V3(-d.z, 0, d.x), c = V3(...m.p).addScaledVector(d, TR + 16 + k * 10), B = new THREE.Matrix4().makeBasis(q, V3(0, 1, 0), d).setPosition(c), out = [];
            for (const sx of [-1, 1]) { const pnl = uvs(new THREE.BoxGeometry(16, 0.12, 8), 5, 2); pnl.rotateZ(0.35 * sx); pnl.translate(sx * 9.5, 0, 0); out.push(['solar', pnl.applyMatrix4(B)]); out.push(['metall', cyl(0.12, c, c.clone().addScaledVector(q, sx * 17.5), 5)]); }
            return { teile: out, punkt: { p: c.clone().addScaledVector(q, 9.5).add(V3(0, 0.3, 0)), n: V3(0, 1, 0) } }; };
        for (const m of STATION.solarmasten) { teil('solarmast', `mast-${m.dir.join('')}-${m.p[1]}`); const d = V3(...m.dir), a = V3(...m.p).addScaledVector(d, TR), L = 20 + STATION.fluegelJeMast * 10, b = a.clone().addScaledVector(d, L);
            truss(a, b, 1.8, 'anthrazit', 0.16); bx('rumpfD', 4, 4, 4, a.x, a.y, a.z);
            for (let k = 0; k < STATION.fluegelJeMast; k++) { const f = this.solarFluegel(m, k); f.teile.forEach(([mk, geo]) => put(mk, geo)); teil('solarfluegel', `solar-${m.dir.join('')}-${k}`); this.solarBasis.push(f.punkt); }
            this.caps.push([a, b, 2.2]); navs.push([b.clone().addScaledVector(d, 0.8), 0xef4444]); }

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
        Object.entries(byMat).forEach(([k, list]) => own(mergeGeometries(list, false), M[k], !['glas', 'weisslicht', 'lager', 'bernstein', 'padRing'].includes(k)));
        // ---- Positionslichter und Arbeitsscheinwerfer ----
        this.blink = [];
        const lampe = (p, c, i, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(4, 4, 1); parent.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); parent.add(b); this.blink.push([s, b, i * 0.6]); };
        navs.forEach(([p, c], i) => lampe(p, c, i, g));
        for (const [x, y, z] of floods) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.position.set(x, y, z); s.scale.set(3, 3, 1); g.add(s); }
        // grober Kasten um alles (Abstand der Kamera zur Station)
        this.aussenKasten = this.kaesten.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
        this.dock = DOCK.clone(); this.t = 0; this.doorOpen = 0; this.doorWant = 0; this.dynCaps = [];
        this.capsBasis = this.caps.length; this.kaestenBasis = this.kaesten.length; this.modGruppe = new THREE.Group(); g.add(this.modGruppe); this.ringMod = new THREE.Group(); g.add(this.ringMod); this.modKey = null; this.leds = [];
        this.solarPunkte = this.solarBasis.slice();
        g.updateMatrixWorld(true);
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
        // Solarflügel: weitere Flügelpaare an den Auslegern (die Ausleger wachsen mit)
        const extra = [0, 0, 0, 0]; this.solarPunkte = this.solarBasis.slice();
        for (let i = 0; i < lv('solar'); i++) { const a = i % 4, m = STATION.solarmasten[a], f = this.solarFluegel(m, STATION.fluegelJeMast + extra[a]++); f.teile.forEach(([mk, geo]) => mesh(geo, M[mk])); this.solarPunkte.push(f.punkt); }
        extra.forEach((n, a) => { if (!n) return; const m = STATION.solarmasten[a], d = V3(...m.dir), TRr = STATION.turm.r, L0 = 20 + STATION.fluegelJeMast * 10, A = V3(...m.p).addScaledVector(d, TRr + L0), B = A.clone().addScaledVector(d, n * 10), q = V3(-d.z, 0, d.x);
            for (const [dy, dq] of [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]]) mesh(cyl(0.16, A.clone().add(V3(0, dy, 0)).addScaledVector(q, dq), B.clone().add(V3(0, dy, 0)).addScaledVector(q, dq), 6), M.anthrazit);
            this.caps.push([A, B, 2.2]); });
        // Reaktor unter dem Maschinenraum: Druckbehälter mit leuchtenden Ringen, Kühlflächen je Stufe
        if (lv('reaktor')) { const b = KB.maschinen, [x] = mitte(b), y = b[1] - 5.5, z0 = b[2] + 3, z1 = b[5] - 3, zm = (z0 + z1) / 2, n = lv('reaktor');
            mesh(cyl(4, V3(x, y, z0), V3(x, y, z1), 32), M.rumpfD); for (const zz of [z0, z1]) mesh(new THREE.SphereGeometry(4, 24, 12), M.rumpfD, V3(x, y, zz));
            mesh(cyl(1, V3(x, b[1], zm), V3(x, y + 3.5, zm), 12), M.anthrazit);
            for (let i = 0; i < n; i++) { const o = mesh(new THREE.TorusGeometry(4.08, 0.35, 8, 40), reaktorGlut, V3(x, y, zm + (i - (n - 1) / 2) * 4)); o.castShadow = false; }
            for (let i = 0; i < 2 * n; i++) { const sd = i % 2 ? 1 : -1, zz = zm + (Math.floor(i / 2) - (n - 1) / 2) * 5.5; const p = uvs(new THREE.BoxGeometry(12, 0.25, 4.8), 3, 1.2); p.translate(x + sd * 11, y, zz); mesh(p, M.kuehler); mesh(cyl(0.2, V3(x + sd * 4, y, zz), V3(x + sd * 5, y, zz), 6), M.metall); }
            this.caps.push([V3(x, y, z0), V3(x, y, z1), 4.4]); for (const zz of [z0 + 3, zm, z1 - 3]) merk('reaktor', V3(x, y - 4, zz), V3(0, -1, 0)); }
        // Raffinerie: Schmelzofen auf der Wertstoffhalle, glühende Öffnung, Schlote je Stufe
        if (lv('raffinerie')) { const p = V3(HB[3] - 6, HB[4] + 2.2, HB[5] - 8), glut = this.ofenGlut || (this.ofenGlut = new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 }));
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
        // Antrieb: Ionentriebwerke unter dem Technikdeck (je Stufe größer, ab Stufe 2 vier Düsen), Düsen zeigen nach hinten (−x)
        if (lv('antrieb')) { const n = lv('antrieb'), gr = 1.7 + n * 0.3, UD = STATION.unterdeck, ux0 = Math.min(...UD.poly.map(p => p[0])), xa = ux0 + 18, xb = ux0 + 2, YU = UD.y[0], blau = this.ionGlut || (this.ionGlut = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x60a5fa, emissiveIntensity: 3 }));
            const zs = n >= 2 ? [1, 17, 29, 41] : [17, 29], y = YU - 1.6 - gr;
            mesh(cyl(1.1, V3(xa + 4, YU - 0.6, zs[0]), V3(xa + 4, YU - 0.6, zs[zs.length - 1]), 10), M.rumpfD);
            for (const z of zs) { mesh(cyl(gr, V3(xa, y, z), V3(xb, y, z), 24), M.anthrazit); mesh(along(new THREE.CylinderGeometry(gr * 1.25, gr * 0.85, 1, 24, 1, true), V3(xb, y, z), V3(xb - 3.5, y, z)), M.metall);
                const glut = mesh(new THREE.CircleGeometry(gr * 1.05, 24), blau, V3(xb - 3.3, y, z), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(-1, 0, 0))); glut.castShadow = false;
                for (const x of [xa - 3, xb + 3]) mesh(cyl(0.45, V3(x, YU, z), V3(x, y + gr * 0.8, z), 8), M.anthrazit);
                this.caps.push([V3(xa, y, z), V3(xb - 3.5, y, z), gr * 1.3]); } }
        // Lagermodul: Container-Gestell auf der Wertstoffhalle (je Stufe 2 × 2 Container)
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss];
        for (let i = 0; i < lv('lager'); i++) { const z = HB[2] + 4 + i * 7.2, x = HB[0] + 9; mesh(new THREE.BoxGeometry(11, 0.6, 6.8), M.anthrazit, V3(x, HB[4] + 0.3, z));
            for (let c = 0; c < 4; c++) { const geo = uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2), 2.4, 1); mesh(geo, CC[(i + c) % 4], V3(x - 2.4 + (c % 2) * 4.8, HB[4] + 1.9 + Math.floor(c / 2) * 2.65, z)); }
            this.caps.push([V3(x, HB[4] + 3, z - 3), V3(x, HB[4] + 3, z + 3), 5.5]); }
        G0.updateMatrixWorld(true);
    }
    update(dt, state) {
        this.t += dt; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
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
            if (this._ring(p, q, 0)) return this.group.localToWorld(p.clone()); }
        return null;
    }
    collide(p, vel, pad = 0) {
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const b of this.kaesten) { const tiefe = [lp.x - b[0] + pad, b[3] + pad - lp.x, lp.y - b[1] + pad, b[4] + pad - lp.y, lp.z - b[2] + pad, b[5] + pad - lp.z]; if (Math.min(...tiefe) <= 0) continue;
            const i = tiefe.indexOf(Math.min(...tiefe)); n.set(0, 0, 0).setComponent(i >> 1, i & 1 ? 1 : -1); push(n, tiefe[i]); }
        for (const [a, b, r] of this.caps.concat(this.dynCaps)) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r + pad && d > 1e-4) push(n.multiplyScalar(1 / d), r + pad - d); }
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
