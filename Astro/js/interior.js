// Astro räumt auf – das Innere der Station: Luftschleuse, Gang, Promenade, Läden (Werner, Rumms), Schauraum (Luxx),
// Leitstelle (Kowalski), Aussichtsdeck mit Glasboden, Quartier, Hangar (Hank). Laufen mit künstlicher Schwerkraft,
// Zusammenstöße über ein Raster, Gespräche mit den Robotern, Schleusen-Ablauf.
// Teil 3 (T3-3): neuer Grundriss mit Hub, vier Streben und zwei Etagen. Die Räume werden aus ihren Vorlagen gebaut und dann an ihren Platz
// in der Station geschoben (daten/raeume.js: LAGE); Wände, Böden und Laufraster entstehen gleich in Stationskoordinaten, je Etage.
import * as THREE from '../three.module.min.js';
import { Lichtgitter, Raumspiegel } from './lichtgitter.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { MOEBEL_GLB, moebelTauschen } from './kern/moebel-glb.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { pbr, tex } from './gfx.js';
import { Robot } from './robots.js';
import { buildShip, SHIPS, eigenesModell } from './ships.js';
import { VENDORS, SECTORS } from './data.js';
import { dress, Life, STYLE, wboxGeo } from './deko.js';
import { RAEUME, TUEREN, grenzen, raumBei, lage, weltBox, WELT_IDS, ETAGEN, etageVon, vorlageBei, PADS, LAGE } from './daten/raeume.js';
import { stationsMaterial, wandMaterial, material } from './kern/material.js';
import { Kollision } from './kern/kollision.js';
import { laufkarte, amSchiffZu, freierPlatz } from './kern/laufkarte.js';
import { tiefenRang, uvEntzerren } from './kern/flaechen.js';
import { setze, teil, TEIL_INFO } from './kern/baukasten.js';
import { moebel } from './kern/moebel.js';
import { ausstellungsModell } from './wrecks.js';
import { beleben } from './absturz.js';
import { SCHAUFUNDE, FELD_BREITE } from './daten/gebiete.js';
import { platzhalter } from './kern/asset.js';
import { Aufzug } from './aufzug.js';
import { baueTafeln, schiffBild } from './tafeln.js';
import { Bedienung } from './bedienung.js';
import { serviceKollision } from './padplatz.js';
import { FLAECHEN, LANDEPADS, DECK, innenNachAussen, aussenNachInnen } from './daten/station.js';

// Räume aus den Daten: id → [x0, z0, x1, z1, Höhe]
const ROOMS = Object.fromEntries(Object.entries(RAEUME).map(([id, r]) => [id, [...r.grundriss, r.hoehe]]));
// Räume in Stationskoordinaten: id → [x0, z0, x1, z1, Höhe] (nur Räume, die in der Station stehen)
const WROOMS = Object.fromEntries(WELT_IDS.map(id => [id, [...weltBox(id), RAEUME[id].hoehe]]));
// Fenster einer Vorlage in Stationskoordinaten (von–bis verschoben)
const weltFenster = (k, f) => { const L = lage(k); if (f.von == null) return f; const d = f.seite[0] === 'z' ? L.dx : L.dz; return { ...f, von: f.von + d, bis: f.bis + d }; };
// Durchgänge je Etage: [Achse ('z' = Wand bei z = at, läuft in x), at, von, bis, Höhe, Fenster, Tür]
const OPEN = ETAGEN.map(() => []);
for (const t of TUEREN) OPEN[t.etage || 0].push([t.achse, t.bei, t.von, t.bis, t.hoehe, null, t]);
// Fenster mit Bereich (von–bis) an jeder Wand: werden wie Öffnungen behandelt, darunter Brüstung, darüber Wand
const SEITE = (k, seite) => { const [x0, z0, x1, z1] = WROOMS[k]; return { x0: ['x', x0, 1], x1: ['x', x1, -1], z0: ['z', z0, 1], z1: ['z', z1, -1] }[seite]; };
for (const k of WELT_IDS) for (const f0 of RAEUME[k].fenster || []) if (f0.von != null) { const f = weltFenster(k, f0), [ax, at, dir] = SEITE(k, f.seite); OPEN[etageVon(k)].push([ax, at, f.von, f.bis, f.oben, { ...f, raum: k, dir }]); }
// T3-8: Nachbarn je Raum – Türen, Fenster und offene Stellen zwischen Räumen, offene Verbindungen zwischen den Etagen (hohe Räume, Boden- und Deckenlöcher)
const NACHBARN = (() => {
    const N = Object.fromEntries(WELT_IDS.map(id => [id, new Set()])), add = (a, b) => { if (a && b && a !== b && N[a] && N[b]) { N[a].add(b); N[b].add(a); } }, an = (id, ax, at, m) => { const [x0, z0, x1, z1] = WROOMS[id];
        return ax === 'z' ? (Math.abs(z0 - at) < 0.05 || Math.abs(z1 - at) < 0.05) && x0 < m && x1 > m : (Math.abs(x0 - at) < 0.05 || Math.abs(x1 - at) < 0.05) && z0 < m && z1 > m; };
    TUEREN.forEach(t => t.zwischen && add(t.zwischen[0], t.zwischen[1]));
    OPEN.forEach((liste, e) => liste.forEach(([ax, at, a, b]) => { const m = (a + b) / 2, r = WELT_IDS.filter(id => (etageVon(id) === e || (e === 1 && WROOMS[id][4] > ETAGEN[1] + 0.5)) && an(id, ax, at, m)); r.forEach(p => r.forEach(q => add(p, q))); }));
    for (const a of WELT_IDS) for (const b of WELT_IDS) { if (etageVon(a) !== 0 || etageVon(b) !== 1) continue; const A = WROOMS[a], B = WROOMS[b], ox = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), oz = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
        if ((ox > 0.5 && oz > 0.5 && (A[4] > ETAGEN[1] + 0.5 || RAEUME[a].deckenloch || RAEUME[b].bodenloch)) || (A[4] > ETAGEN[1] + 0.5 && ((ox > 1 && Math.abs(oz) < 0.05) || (oz > 1 && Math.abs(ox) < 0.05)))) add(a, b); }   // auch Galerie am Rand des hohen Atriums
    return N;
})();
export { NACHBARN };
// T3-8: feste Teile unter root je Material (und Feld) zu einem Körper zusammenfassen. Nur sichtbare, undurchsichtige Teile ohne eigene Merkmale (userData) auf dem Weg bis root;
// root selbst und alles andere bleibt, wie es ist. Gibt [Teile vorher, Körper nachher] zurück.
function buendel(root, zelle = () => '') {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), toepfe = new Map(), weg = []; let vorher = 0, nachher = 0;
    const frei = o => { for (let q = o; q && q !== root; q = q.parent) { if (!q.visible) return false; for (const k in q.userData) if (k !== 'teil') return false; } return true; };
    root.traverse(o => {
        if (!o.isMesh || o === root || o.isInstancedMesh || o.isSkinnedMesh || !frei(o)) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material], g0 = o.geometry, A = g0.attributes;
        if (mats.some(m => !m || m.transparent || !m.visible) || !A.position || !A.normal || !A.uv || Object.keys(A).length !== 3 || g0.morphAttributes.position) return;
        if (Array.isArray(o.material) && !g0.groups.length) return;
        const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), z = zelle(o) + '|' + (o.castShadow ? 1 : 0);
        const rein = (m, geo) => { const k = m.uuid + '|' + z; let t = toepfe.get(k); if (!t) toepfe.set(k, t = { m, cast: o.castShadow, liste: [] }); t.liste.push(geo); vorher++; };
        if (Array.isArray(o.material)) for (const gr of g0.groups) { const m = mats[gr.materialIndex]; if (!m || !gr.count) continue; const teil = new THREE.BufferGeometry();
            for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n]; teil.setAttribute(n, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, Math.min(gr.start + gr.count, a.count) * a.itemSize), a.itemSize)); } rein(m, teil); }
        else rein(o.material, g);
        weg.push(o);
    });
    if (toepfe.size >= weg.length) return [0, 0];                                  // lohnt nicht
    for (const o of weg) { const p = o.parent; p.remove(o); for (let q = p; q && q !== root && !q.children.length; ) { const r = q.parent; r.remove(q); q = r; } }
    for (const t of toepfe.values()) { const g = t.liste.length === 1 ? t.liste[0] : mergeGeometries(t.liste, false); if (!g) continue; uvEntzerren(g, t.m); g.computeBoundingSphere(); g.computeBoundingBox();
        const o = new THREE.Mesh(g, t.m); o.castShadow = t.cast; o.receiveShadow = true; root.add(o); nachher++; }
    return [vorher, nachher];
}
const G0 = grenzen(3), CELL = 0.2;
const GRUNDRISS = 7;                                        // steht im Spielstand: Koordinaten aus einem anderen Grundriss gelten nicht mehr (7 = Turm, Teil 7)
const etageBei = y => ETAGEN.reduce((b, Y, i) => Y <= y + (i ? 0.8 : 1.5) && (b < 0 || Y > ETAGEN[b]) ? i : b, -1);   // Teil 7: Deck nach Höhe der Füße (Hauptdeck mit der vertieften Mitte des Atriums, −1,2 m)
// Teil 3 (T3-5): begehbare Flächen draußen (Pads und Stege) gehören mit ins Laufraster des Erdgeschosses
const BX = [Math.min(G0.bx[0], ...FLAECHEN.map(f => f.r[0] - 3)), Math.max(G0.bx[1], ...FLAECHEN.map(f => f.r[2] + 3))], BZ = [Math.min(G0.bz[0], ...FLAECHEN.map(f => f.r[1] - 3)), Math.max(G0.bz[1], ...FLAECHEN.map(f => f.r[3] + 3))];
const flaecheBei = (x, z) => FLAECHEN.find(f => x > f.r[0] && x < f.r[2] && z > f.r[1] && z < f.r[3]) || null;
const SCHAURAUM = etageVon('schauraum');                     // dort stehen die Schiffe von Luxx
// Steht (x, z) in der Tür t, höchstens innen Meter davor oder aussen Meter dahinter?
const inTuer = (t, x, z, innen, aussen) => { const a = ((t.achse === 'z' ? z : x) - t.bei) * t.n, u = t.achse === 'z' ? x : z; return a > -innen && a < aussen && u > t.von - 0.2 && u < t.bis + 0.2; };
// n = Richtung nach draußen entlang der Achse. Die Türflügel stehen außen vor der Wand, 0,9 bis 1,1 m vor der Türlinie
const PAD_TUEREN = TUEREN.filter(t => t.aussen).map(t => { const [x0, z0, x1, z1] = weltBox(t.zwischen[0]); return { ...t, n: Math.sign(t.bei - (t.achse === 'z' ? z0 + z1 : x0 + x1) / 2) }; }), TUER_OFFEN = 4;   // Sekunden, bis eine Pad-Tür schließt, wenn niemand mehr davorsteht
// Grube im Atrium (Stufen zur Holo-Erde) und innere Schleusentür in Stationskoordinaten
const GRUBEN = WELT_IDS.filter(id => RAEUME[id].grube).map(id => { const G = RAEUME[id].grube, L = lage(id); return { x: G.mitte[0] + L.dx, z: G.mitte[1] + L.dz, stufen: G.stufen }; });
const SCHLEUSE_INNEN = TUEREN.find(t => t.id === 'schleuse-innen');

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.canvas = c; return t; }

export class Interior {
    constructor(G) {
        this.G = G; this.scene = new THREE.Scene(); this.inside = false;
        this.pos = new THREE.Vector3(0, 0, 3); this.vel = new THREE.Vector3(); this.onGround = true; this.bob = 0; this.vy = 0;
        this.robots = {}; this.inter = []; this.slots = []; this.modelle = {}; this.belebt = []; this.tafeln = []; this.hoehen = []; this.ebenen = []; this.bewohner = []; this.ausgestellt = []; this.starSlots = []; this.lifeObj = { screens: [], ads: [] }; this.greeted = {}; this.screens = []; this.shipObjs = [];
        this.M = stationsMaterial(); this.koll = new Kollision(); this.padAuf = {}; this.padOffen = {}; G.bedienung = new Bedienung(G); this.rasterGrenzen = { bx: BX, bz: BZ }; this.koll.abbild = f => this.kollAbbild(f); this.modulTeile = []; this.modKey = null; this.etage = 0; this.aktRaum = null;
        this.buildRooms(); this.buildProps(); this.buildFromData(); this.aufzug = new Aufzug(this); this.bedienTafeln = [...baueTafeln(this), ...this.aufzug.tafeln]; dress(this, ROOMS); for (const P of LANDEPADS) for (const [a, b] of P.masten) { const [x, , z] = aussenNachInnen(a, 0, b); this.koll.box(x - 0.16, z - 0.16, x + 0.16, z + 0.16, 'mast', [-0.2, 7]); } this.buildLights(); this.einordnen(); this.modulZeigen((G.state.betrieb && G.state.betrieb.mod) || {}); serviceKollision(this.koll); this.buildGrid(); this.life = new Life(this); this.life.dust && (this.life.dust.userData.raum = 'atrium'); this.einordnen(); this.buendeln();
        this.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) tiefenRang(m, m.name || (/^(b|d|w)-|paneel|rippen/.test(m.userData.textur || '') ? 'wand' : '')); });   // Teil 3: auch das Leben im Atrium an seinen Platz
        this.airlock = { state: 'idle', t: 0, inner: 0, innerWant: 0 };
    }
    // ---------- Teil 3: Vorlagen an ihren Platz in der Station ----------
    // Punkt einer Raumvorlage → Stationskoordinaten [x, z, Bodenhöhe]
    inWelt(rid, x, z) { const L = lage(rid), r = RAEUME[rid]; return r.neu ? [x, z, L.y0] : [x + L.dx, z + L.dz, L.y0]; }
    // Höhenfunktion einer Vorlage (Galerie, Treppe) für die Station: verschoben, auf Etagenhöhe; alle = gilt auf beiden Etagen (Treppenhaus)
    hoeheFuer(rid, f, alle = false) { const L = lage(rid), r = RAEUME[rid], dx = r.neu ? 0 : L.dx, dz = r.neu ? 0 : L.dz;
        this.hoehen.push({ etage: etageVon(rid), alle, f: (x, z) => { const h = f(x - dx, z - dz); return h == null ? null : h + L.y0; } }); }
    // Kollisionsform beim Anmelden einordnen: Vorlage → verschieben, Höhe der Etage; Formen aus entfernten Räumen verwerfen
    kollAbbild(f) {
        if (f.fest) return true;
        const cx = f.art === 'kreis' ? f.x : f.art === 'kapsel' ? (f.ax + f.bx) / 2 : (f.x0 + f.x1) / 2, cz = f.art === 'kreis' ? f.z : f.art === 'kapsel' ? (f.az + f.bz) / 2 : (f.z0 + f.z1) / 2;
        let rid = this.aktRaum || vorlageBei(cx, cz, 0.5);
        if (rid) { const r = RAEUME[rid], L = lage(rid); if (!L) return false; if (!r.neu) Kollision.schieben(f, L.dx, L.dz); f.y0 = L.y0 - 0.2; f.y1 = L.y0 + r.hoehe; f.raum = rid; return true; }
        if (this.etY != null) { f.y0 = this.etY - 0.2; f.y1 = this.etY + 5; return true; }
        const w = raumBei(cx, cz); if (w) { const L = lage(w); f.y0 = L.y0 - 0.2; f.y1 = L.y0 + RAEUME[w].hoehe; }
        return true;
    }
    // Alles, was aus Vorlagen gebaut wurde, in die Gruppe seines Raums hängen (Gruppe = Lage des Raums); Teile entfernter Räume löschen
    einordnen() {
        const G = this.raumGruppen || (this.raumGruppen = {}), v = new THREE.Vector3(), box = new THREE.Box3();
        this.scene.updateMatrixWorld(true);
        for (const o of [...this.scene.children]) {
            if (o.userData.welt) continue;
            let rid = o.userData.raumBau || o.userData.raum || null;
            if (!rid) { box.setFromObject(o); if (box.isEmpty()) v.copy(o.position); else box.getCenter(v); rid = vorlageBei(v.x, v.z, 1.2); if (!rid) { o.userData.welt = true; continue; } }
            const r = RAEUME[rid], L = r && lage(rid); if (!r) continue;
            if (!L) { this.scene.remove(o); continue; }
            const dx = r.neu ? 0 : L.dx, dz = r.neu ? 0 : L.dz;   // auch Räume ohne Versatz bekommen eine Gruppe – für das Ausblenden ferner Räume
            if (o.isLight) { o.position.x += dx; o.position.y += L.y0; o.position.z += dz; o.userData.welt = true; continue; }   // Lichter nie in eine Raumgruppe (Ausblenden würde die Shader neu bauen)
            let g = G[rid]; if (!g) { g = G[rid] = new THREE.Group(); g.position.set(dx, L.y0, dz); g.userData.welt = true; g.userData.raumGruppe = rid; this.scene.add(g); }
            g.add(o);
        }
    }
    // Ferne Räume ausblenden (Wände, Böden und Lichter bleiben): spart Zeichenaufrufe in der großen Station
    // Teil 3: ferne Teile nicht zeichnen (spart Zeichenaufrufe in der großen Station). Lichter bleiben immer an.
    // Raumgruppen und Figuren über visible (niemand sonst schaltet sie), Wände/Böden der Etagen über Ebenen (layers), damit nichts anderes überschrieben wird.
    // pos: von wo aus (Innenkoordinaten; von draußen die Kamera), teile: Reichweite für Wände und Böden (von draußen weiter, damit hinter Fenstern nichts fehlt)
    kulisse(sicht = 45, pos = this.pos, teile = sicht + 25, nur = null) {
        const p = pos, s2 = sicht * sicht, t2 = teile * teile, abst = (x0, z0, x1, z1) => { const dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1); return dx * dx + dz * dz; }, weit = (...b) => abst(...b) >= s2;
        // Teil 7: drinnen zählt nur das eigene Deck (Haupt- und Oberdeck gehören über das hohe Atrium zusammen), von draußen auch der Höhenabstand
        const innen = pos === this.pos, paar = e => e < 2 ? 0 : e, hoehe = e => { const d = Math.max(ETAGEN[e] - p.y, 0, p.y - ETAGEN[e] - 9); return d * d; }, deckZu = (e, q, r2) => innen ? paar(e) !== paar(this.etage) : q + hoehe(e) >= r2;
        const S = nur || (pos === this.pos ? this.sichtRaeume(pos) : null);   // drinnen: nur Räume, die man durch Türen und Fenster sehen kann (zwei Räume weit)
        for (const [rid, g] of Object.entries(this.raumGruppen || {})) g.visible = !weit(...weltBox(rid)) && !deckZu(etageVon(rid), abst(...weltBox(rid)), s2) && !(S && NACHBARN[rid] && !S.has(rid));
        if (!this.kulisseTeile) {
            const b = new THREE.Box3(); this.kulisseTeile = [];
            (this.etagen || []).forEach((eg, e) => { eg.updateMatrixWorld(true); eg.children.forEach(o => { let licht = false; o.traverse(c => { if (c.isLight) licht = true; }); if (licht) return; b.setFromObject(o); if (b.isEmpty()) return; this.kulisseTeile.push({ o, e, b: [b.min.x, b.min.z, b.max.x, b.max.z], f: false }); }); });
        }
        for (const t of this.kulisseTeile) { const q = abst(...t.b), f = q >= t2 || deckZu(t.e, q, t2); if (f !== t.f) { t.f = f; t.o.traverse(m => m.layers.set(f ? 1 : 0)); } }
        const figur = g => { if (g) g.visible = !deckZu(etageBei(g.position.y), 0, s2) && !weit(g.position.x - 1, g.position.z - 1, g.position.x + 1, g.position.z + 1); };
        this.bewohner.forEach(b => figur(b.rb && b.rb.group)); Object.values(this.robots).forEach(r => figur(r.group));
    }
    // T3-8: feste Teile der Etagen (Wände, Böden, Decken, Türrahmen, Lichtleisten) je Material und Feld (24 m) zu einem Körper zusammenfassen – spart Zeichenaufrufe.
    // Vor dem ersten kulisse(), damit das Ausblenden ferner Teile je Feld weiter greift.
    buendeln(feld = 24) {
        const v = new THREE.Vector3(), box = new THREE.Box3(), stat = this.buendelStat || (this.buendelStat = { vorher: 0, nachher: 0 });
        for (const eg of this.etagen || []) { const [a, b] = buendel(eg, o => { box.setFromObject(o); box.getCenter(v); return Math.floor(v.x / feld) + ',' + Math.floor(v.z / feld); }); stat.vorher += a; stat.nachher += b; }
        this.kulisseTeile = null; return stat;
    }
    nachbarn(rid) { return NACHBARN[rid] ? [...NACHBARN[rid]] : []; }
    // T3-8: Räume, die man vom Standort aus sehen kann – der eigene Raum, seine Nachbarn und deren Nachbarn; draußen (kein Raum) null = nur nach Entfernung
    sichtRaeume(p = this.pos, tiefe = 2) { const r0 = raumBei(p.x, p.z, (p.y || 0) + 0.5); if (!r0 || !NACHBARN[r0]) return null; const S = new Set([r0]); let rand = [r0];
        for (let d = 0; d < tiefe; d++) { const neu = []; rand.forEach(r => NACHBARN[r].forEach(q => { if (!S.has(q)) { S.add(q); neu.push(q); } })); rand = neu; } return S; }
    // Raum nah genug, dass er gezeichnet wird (für durchsichtige Außenfenster)
    raumNah(rid, sicht = 40, p = this.pos) { const b = weltBox(rid); return !!b && Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.z, 0, p.z - b[3])) < sicht; }
    wallMat(k) { const st = STYLE[k]; if (RAEUME[k].stil.look === 'depot') return material('depotWand'); return st.wtex ? wandMaterial(st.wton, st.wtex) : wandMaterial(st.wall); }   // jede Raumwand hat ihre eigene Textur (Farbe steckt in der Textur)
    add(geo, m, p, r, parent = this.scene, cast = false) { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
    box(w, h, d, m, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h; u.setXY(i, u.getX(i) * sx / 4, u.getY(i) * sy / 4); } return this.add(g, m, [x, y, z], [0, ry, 0]); }
    // ---------- Räume: Böden, Decken, Lichtleisten; Wände je Linie nur einmal (gemeinsame Wände mittig, je Seite eigenes Material) ----------
    // Teil 3: je Etage eine eigene Gruppe (auf Bodenhöhe der Etage); Böden, Decken, Wände und Fenster in Stationskoordinaten
    buildRooms() {
        this.walls = []; this.segs = []; this.etagen = []; const szene = this.scene;
        ETAGEN.forEach((Y, e) => { const g = new THREE.Group(); g.position.y = Y; g.userData.welt = true; szene.add(g); this.etagen.push(g);
            this.scene = g; this.etY = Y; this.baueEtage(e, Y); });
        this.scene = szene; this.etY = null;
    }
    // Rechteck ohne Aussparung (Treppenloch) → bis zu vier Rechtecke
    static ohne(x0, z0, x1, z1, L) { if (!L) return [[x0, z0, x1, z1]]; const [a0, b0, a1, b1] = L; return [[x0, z0, x1, b0], [x0, b1, x1, z1], [x0, b0, a0, b1], [a1, b0, x1, b1]].filter(([p, q, r, t]) => r - p > 0.01 && t - q > 0.01); }
    baueEtage(e, Y) {
        const T = 0.3, M = this.M, R = WELT_IDS.filter(id => etageVon(id) === e).map(id => [id, WROOMS[id]]), edges = [], OP = OPEN[e];
        R.forEach(([k, [x0, z0, x1, z1, h]]) => {
            const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
            const st = STYLE[k], R0 = RAEUME[k], fm = pbr(st.floor, { ao: true, color: st.fcol, env: 0.9 });
            if (R0.glasboden) { const fz = z0 + d * R0.glasboden; this.floor(x0, z0, x1, fz, fm, st.ftile); this.add(new THREE.PlaneGeometry(w, z1 - fz), M.glas, [cx, 0.01, (fz + z1) / 2], [-Math.PI / 2, 0, 0]); this.glassFloor = [x0, fz, x1, z1];
                for (let x = x0 + 2; x < x1; x += 4) this.box(0.12, 0.1, z1 - fz, M.dunkel, x, 0.05, (fz + z1) / 2); }
            else if (R0.grube) { const L = lage(k), gx = R0.grube.mitte[0] + L.dx, gz = R0.grube.mitte[1] + L.dz, r = R0.grube.stufen[0][0], sh = new THREE.Shape([new THREE.Vector2(x0, -z0), new THREE.Vector2(x1, -z0), new THREE.Vector2(x1, -z1), new THREE.Vector2(x0, -z1)]);
                sh.holes.push(new THREE.Path(Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + k * Math.PI / 4; return new THREE.Vector2(gx + Math.cos(a) * r, -(gz + Math.sin(a) * r)); })));
                const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / st.ftile, p.getY(i) / st.ftile);
                this.add(g, fm, [0, 0, 0], [-Math.PI / 2, 0, 0]); }
            else for (const [a0, b0, a1, b1] of Interior.ohne(x0, z0, x1, z1, R0.bodenloch)) this.floor(a0, b0, a1, b1, fm, st.ftile);
            const cm = st.ctex ? pbr(st.ctex, { ao: true, color: new THREE.Color(st.ceil).multiplyScalar(2.6), env: 0.5 }) : pbr('rippen', { ao: true, color: st.ceil, env: 0.6 });
            const part = (a0, b0, a1, b1) => setze(this.scene, null, 'decke', { breite: a1 - a0, tiefe: b1 - b0, hoehe: h, m: cm }, a0, 0, b0);   // Baukasten: Decke
            const L0 = lage(k), OL = R0.oberlicht && [R0.oberlicht[0] + L0.dx, R0.oberlicht[1] + L0.dz, R0.oberlicht[2] + L0.dx, R0.oberlicht[3] + L0.dz];
            if (OL) { const S = this.sky = OL;                                              // Glasdach (Atrium)
                part(x0, z0, x1, S[1]); part(x0, S[3], x1, z1); part(x0, S[1], S[0], S[3]); part(S[2], S[1], x1, S[3]);
                const scx = (S[0] + S[2]) / 2, scz = (S[1] + S[3]) / 2; this.add(new THREE.PlaneGeometry(S[2] - S[0], S[3] - S[1]), new THREE.MeshPhysicalMaterial({ color: 0x9fb8d8, roughness: 0.05, transparent: true, opacity: 0.1, envMapIntensity: 0.25, depthWrite: false }), [scx, h + 0.5, scz], [Math.PI / 2, 0, 0]);
                for (let x = S[0]; x <= S[2] + 0.01; x += 4) this.box(0.4, 0.7, S[3] - S[1], M.dunkel, x, h + 0.15, scz); for (let z = S[1]; z <= S[3] + 0.01; z += 4) this.box(S[2] - S[0], 0.7, 0.4, M.dunkel, scx, h + 0.15, z);
                for (let x = S[0] + 2; x < S[2]; x += 4) this.box(0.25, 0.4, S[3] - S[1], M.dunkel, x, h + 0.3, scz);
                [[S[0] - 0.2, 0], [S[2] + 0.2, 0]].forEach(([x]) => this.box(0.4, 1.2, S[3] - S[1] + 0.4, M.dunkel, x, h + 0.4, scz)); [S[1] - 0.2, S[3] + 0.2].forEach(z => this.box(S[2] - S[0] + 0.4, 1.2, 0.4, M.dunkel, scx, h + 0.4, z));
                this.add(new THREE.PlaneGeometry(S[2] - S[0] + 1, S[3] - S[1] + 1), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide }), [scx, h + 1.05, scz], [Math.PI / 2, 0, 0]).visible = false;
            } else for (const [a0, b0, a1, b1] of Interior.ohne(x0, z0, x1, z1, R0.deckenloch)) part(a0, b0, a1, b1);
            // Deckenloch (Treppe nach oben): Schachtrand zwischen Decke und dem Boden darüber schließen – sonst sieht man durch den Spalt hinaus
            if (R0.deckenloch && !e) { const [a0, b0, a1, b1] = R0.deckenloch, y0 = h - 0.05, y1 = ETAGEN[1] - 0.03, hy = (y0 + y1) / 2, d = y1 - y0, t = 0.12; const sm = this.wallMat(k);
                this.box(a1 - a0 + 2 * t, d, t, sm, (a0 + a1) / 2, hy, b0 - t / 2); this.box(a1 - a0 + 2 * t, d, t, sm, (a0 + a1) / 2, hy, b1 + t / 2);
                this.box(t, d, b1 - b0, sm, a0 - t / 2, hy, (b0 + b1) / 2); this.box(t, d, b1 - b0, sm, a1 + t / 2, hy, (b0 + b1) / 2); }
            const strips = R0.stil.eigeneDecke ? 0 : Math.max(1, Math.round(w / 5)); for (let i = 0; i < strips; i++) { const sx = x0 + (i + 0.5) * w / strips; const S = OL || R0.deckenloch; if (S && sx > S[0] - 0.5 && sx < S[2] + 0.5) { for (const [za, zb] of [[z0 + 0.6, S[1] - 0.1], [S[3] + 0.1, z1 - 0.6]]) if (zb - za > 0.5) this.box(0.35, 0.06, zb - za, M.stripW, sx, h - 0.04, (za + zb) / 2); continue; } this.box(0.35, 0.06, d - 1.2, R0.stil.licht === 'warm' ? M.stripW : M.strip, sx, h - 0.04, cz); }
            // dir: auf welcher Seite der Linie der Raum liegt
            edges.push({ ax: 'z', at: z0, a: x0, b: x1, k, h, dir: 1 }, { ax: 'z', at: z1, a: x0, b: x1, k, h, dir: -1 }, { ax: 'x', at: x0, a: z0, b: z1, k, h, dir: 1 }, { ax: 'x', at: x1, a: z0, b: z1, k, h, dir: -1 });
        });
        // Sonderwände: Glaswand am Aussichtsdeck, Kraftfeld im Hangar
        // Fenster laut Raumdaten: seite 'z1' = Nordwand, 'x1' = Ostwand (bisher nur obere Kanten)
        const GLASS = R.flatMap(([k]) => (RAEUME[k].fenster || []).filter(f => f.von == null).map(f => [k, f.seite[0], 1, f]));
        const glassEdge = (k, ax) => { const [x0, z0, x1, z1, h] = WROOMS[k]; return ax === 'z' ? { at: z1, a: x0, b: x1, h } : { at: x1, a: z0, b: z1, h }; };
        for (const [k, ax, , F] of GLASS) { const { at, a, b, h } = glassEdge(k, ax), mid = (a + b) / 2, L = b - a, sill = F.bruestung || 0;
            const pane = this.add(new THREE.PlaneGeometry(L, h - sill), M.glas); if (ax === 'z') { pane.position.set(mid, sill + (h - sill) / 2, at); pane.rotation.y = Math.PI; } else { pane.position.set(at, sill + (h - sill) / 2, mid); pane.rotation.y = -Math.PI / 2; }
            const step = F.teilung || 4; for (let t = a + step / 2; t < b; t += step) { if (ax === 'z') this.box(0.35, h, 0.4, M.dunkel, t, h / 2, at); else this.box(0.4, h, 0.35, M.dunkel, at, h / 2, t); }
            if (ax === 'z') { this.box(L, 0.5, T, M.dunkel, mid, h - 0.25, at); if (sill) this.box(L, sill, 0.5, M.dunkel, mid, sill / 2, at); if (sill) this.box(L, 0.3, 0.4, M.dunkel, mid, h * 0.55, at); }
            else { this.box(T, 0.5, L, M.dunkel, at, h - 0.25, mid); if (sill) this.box(0.5, sill, L, M.dunkel, at, sill / 2, mid); if (sill) this.box(0.4, 0.3, L, M.dunkel, at, h * 0.55, mid); }
            this.walls.push([ax, at, a, b, h]); }
        const KF = R.map(([k]) => k).find(k => RAEUME[k].kraftfeld === 'x1');                       // Kraftfeld (früher Hangar)
        if (KF) { const [, hz0, hx1, hz1, hh] = WROOMS[KF], hcz = (hz0 + hz1) / 2;
        this.add(new THREE.PlaneGeometry(hz1 - hz0 - 4, hh - 3), new THREE.MeshStandardMaterial({ color: 0x0a1428, emissive: 0x3b82f6, emissiveIntensity: 0.25, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), [hx1, (hh - 3) / 2 + 1.5, hcz], [0, -Math.PI / 2, 0]);
        this.box(T, 1.5, hz1 - hz0, M.wandD, hx1, 0.75, hcz); this.box(T, 1.5, hz1 - hz0, M.wandD, hx1, hh - 0.75, hcz); this.box(T, hh, 2, M.wandD, hx1, hh / 2, hz0 + 1); this.box(T, hh, 2, M.wandD, hx1, hh / 2, hz1 - 1);
        this.box(0.5, 0.5, hz1 - hz0 - 4, M.warn, hx1 - 0.1, 1.75, hcz); this.walls.push(['x', hx1, hz0, hz1, hh]); }
        const special = e => GLASS.some(([k, ax]) => e.k === k && e.ax === ax && e.at === glassEdge(k, ax).at) || (KF && e.k === KF && e.ax === 'x' && e.at === WROOMS[KF][2]);
        // Obergeschoss: Wandstücke, die schon eine höhere Wand des Erdgeschosses abdeckt, nicht doppelt bauen
        const unten = e === 1 ? WELT_IDS.filter(id => etageVon(id) === 0).map(id => WROOMS[id]) : [];
        const gedeckt = (ax, at, a, b, top) => unten.some(([x0, z0, x1, z1, h]) => h >= top - 0.01 && (ax === 'z' ? (Math.abs(z0 - at) < 1e-6 || Math.abs(z1 - at) < 1e-6) && x0 <= a + 1e-6 && x1 >= b - 1e-6 : (Math.abs(x0 - at) < 1e-6 || Math.abs(x1 - at) < 1e-6) && z0 <= a + 1e-6 && z1 >= b - 1e-6));
        // Linien sammeln
        const lines = new Map(); edges.filter(e => !special(e)).forEach(e => { const key = e.ax + e.at; if (!lines.has(key)) lines.set(key, []); lines.get(key).push(e); });
        const mat = k => !k ? M.dunkel : this.wallMat(k);   // Teil 3: Wandstücke aller Etagen sammeln (vorher blieb nur die obere übrig)
        for (const list of lines.values()) {
            const { ax, at } = list[0], ops = OP.filter(o => o[0] === ax && Math.abs(o[1] - at) < 1e-6);
            const ecken = unten.filter(([x0, z0, x1, z1]) => ax === 'z' ? Math.abs(z0 - at) < 1e-6 || Math.abs(z1 - at) < 1e-6 : Math.abs(x0 - at) < 1e-6 || Math.abs(x1 - at) < 1e-6).flatMap(([x0, z0, x1, z1]) => ax === 'z' ? [x0, x1] : [z0, z1]);   // Obergeschoss: an Kanten der Räume darunter teilen
            const pts = [...new Set(list.flatMap(e => [e.a, e.b]).concat(ops.flatMap(o => [o[2], o[3]]), ecken))].sort((p, q) => p - q);
            const segs = [];
            for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i], p1 = pts[i + 1], m = (p0 + p1) / 2; if (p1 - p0 < 1e-3) continue;
                const cov = list.filter(e => e.a < m && e.b > m); if (!cov.length) continue;
                const plus = cov.find(e => e.dir > 0), minus = cov.find(e => e.dir < 0), H = Math.max(...cov.map(e => e.h)), op = ops.find(o => o[2] < m && o[3] > m), y0 = op ? op[4] : 0;
                if (y0 >= H) continue;
                const key = `${plus && plus.k}|${minus && minus.k}|${y0}|${H}|${e && gedeckt(ax, at, p0, p1, Y + H)}`, last = segs[segs.length - 1];
                if (last && last.key === key && Math.abs(last.b - p0) < 1e-6) last.b = p1; else segs.push({ key, a: p0, b: p1, y0, H, plus, minus });
            }
            segs.forEach(g => {
                if (e && gedeckt(ax, at, g.a, g.b, Y + g.H)) return;
                const len = g.b - g.a, mid = (g.a + g.b) / 2, hh = g.H - g.y0, yc = (g.y0 + g.H) / 2, d = M.dunkel;
                // Erdgeschoss-Wand, an die oben ein Raum grenzt (z. B. Atrium unter der Galerie): diese Seite bekommt dessen Wand und Verkleidung
                const drueber = sd => { if (e) return null; const r = WELT_IDS.find(id => { if (etageVon(id) !== 1) return false; const [x0, z0, x1, z1] = WROOMS[id], lo = ax === 'z' ? x0 : z0, hi = ax === 'z' ? x1 : z1, kante = ax === 'z' ? (sd > 0 ? z0 : z1) : (sd > 0 ? x0 : x1);
                    return Math.abs(kante - at) < 1e-6 && lo < mid && hi > mid; }); if (!r) return null; const [x0, z0, x1, z1, h] = WROOMS[r], Y1 = ETAGEN[1];
                    if (g.H < Y1 + 0.5) return null; this.segs.push({ ax, at, a: Math.max(g.a, ax === 'z' ? x0 : z0), b: Math.min(g.b, ax === 'z' ? x1 : z1), y0: 0, H: h, plus: sd > 0 ? { k: r } : null, minus: sd < 0 ? { k: r } : null, basis: Y1 }); return r; };
                const dp = drueber(1), dm = drueber(-1), mp = mat(g.plus ? g.plus.k : dp), mm = mat(g.minus ? g.minus.k : dm);   // immer beide Seiten: auch über einem niedrigen Raum bekommt die Wand oben ihren Sockel
                // Materialreihenfolge der Box: +x, -x, +y, -y, +z, -z
                const geo = ax === 'x' ? wboxGeo(T, hh, len, at, yc, mid) : wboxGeo(len, hh, T, mid, yc, at);
                this.add(geo, ax === 'x' ? [mp, mm, d, d, d, d] : [d, d, d, d, mp, mm]);
                this.segs.push({ ax, at, a: g.a, b: g.b, y0: g.y0, H: g.H, plus: g.plus, minus: g.minus, basis: Y });
                if (g.y0 === 0) this.walls.push([ax, at, g.a, g.b, g.H]);
                else if (!e && g.H > ETAGEN[1] + 0.5) { const hh = [ETAGEN[1] - 0.2, g.H]; if (ax === 'z') this.koll.box(g.a, at, g.b, at, 'wand', hh); else this.koll.box(at, g.a, at, g.b, 'wand', hh); }   // hohe Wand über einer Tür: oben ist sie zu (Galerie, Aussichtsdeck)
            });
            ops.forEach(o => o[5] ? this.fensterBauen(ax, at, o[2], o[3], o[4], o[5]) : this.doorFrame(ax, at, o[2], o[3], o[4], o[6] && o[6].rahmen));
        }
        this.walls.filter(w => !w.fertig).forEach(w => { const [ax, at, a, b, H] = w; w.fertig = true; const hh = [Y - 0.2, Y + (H || 4)]; if (ax === 'z') this.koll.box(a, at, b, at, 'wand', hh); else this.koll.box(at, a, at, b, 'wand', hh); });
    }
    // Teilfenster: Brüstung (mit Kollision), Scheibe, Rahmen und Sprossen
    fensterBauen(ax, at, a, b, oben, f) {
        const M = this.M, L = b - a, mid = (a + b) / 2, unten = f.bruestung || 0, h = oben - unten, T = 0.5, rot = ax === 'z' ? (f.dir > 0 ? 0 : Math.PI) : (f.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        const at2 = (x, y, z) => ax === 'z' ? [x, y, z] : [z, y, x];                    // (entlang, y, quer) → Welt
        const kasten = (l, hh, d, e, y, q, m) => { const [x, yy, z] = at2(e, y, q); return ax === 'z' ? this.box(l, hh, d, m, x, yy, z) : this.box(d, hh, l, m, x, yy, z); };
        if (unten > 0) { kasten(L, unten, T, mid, unten / 2, at, RAEUME[f.raum].stil.look === 'depot' ? material('depotBoden') : this.wallMat(f.raum)); kasten(L + 0.1, 0.08, T + 0.15, mid, unten, at, M.dunkel); }
        const pane = this.add(new THREE.PlaneGeometry(L, h), material('fensterglas')); pane.position.set(...at2(mid, unten + h / 2, at)); pane.rotation.y = rot;
        kasten(L, 0.18, 0.4, mid, oben - 0.09, at, M.dunkel); kasten(L, 0.12, 0.4, mid, unten + 0.06, at, M.dunkel);
        const n = Math.max(1, Math.round(L / (f.teilung || 2))); for (let i = 0; i <= n; i++) kasten(i === 0 || i === n ? 0.25 : 0.14, h, 0.4, a + Math.min(L - 0.12, Math.max(0.12, i * L / n)), unten + h / 2, at, M.dunkel);
        const hh = [(this.etY || 0) - 0.2, (this.etY || 0) + oben]; if (ax === 'z') this.koll.box(a, at - 0.25, b, at + 0.25, 'fenster', hh); else this.koll.box(at - 0.25, a, at + 0.25, b, 'fenster', hh);
    }
    // Baukasten: Boden und Türrahmen
    floor(x0, z0, x1, z1, m = this.M.boden, tile = 4) { setze(this.scene, null, 'boden', { breite: x1 - x0, tiefe: z1 - z0, kachel: tile, m }, x0, 0, z0); }
    doorFrame(ax, at, a, b, h, m = 'metall') { setze(this.scene, this.koll, 'rahmen', { breite: b - a, hoehe: h, m, staerke: m === 'warn' ? 0.3 : 0.22 }, ax === 'z' ? a : at, 0, ax === 'z' ? at : a, ax === 'z' ? 0 : -Math.PI / 2, 'rahmen'); }
    // Schild: dunkle Platte mit hinterleuchteter Schrift (ry: Blickrichtung der Schrift)
    plate(text, color, x, y, z, ry, w, h, opt = {}) {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.userData.schild = text; this.scene.add(g);
        const px = 220, cw = Math.min(2048, Math.round(w * px)), ch = Math.round(cw * h / w);
        const t = canvasTex(cw, ch, (c, W, H) => {
            const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#141a26'); gr.addColorStop(1, '#0a0e16'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
            c.fillStyle = color; c.fillRect(0, H - Math.max(4, H * 0.06), W, Math.max(4, H * 0.06));
            const F = sz => `700 ${sz}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; let sz = Math.round(H * (opt.sub ? 0.5 : 0.62)); c.font = F(sz); const mw = c.measureText(text).width; if (mw > W * 0.88) { sz = Math.floor(sz * W * 0.88 / mw); c.font = F(sz); }
            c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.shadowColor = color; c.shadowBlur = sz * 0.25; c.fillText(text, W / 2, H * (opt.sub ? 0.4 : 0.47));
            if (opt.sub) { c.shadowBlur = 0; c.fillStyle = '#cbd5e1'; c.font = `500 ${Math.round(H * 0.2)}px Bahnschrift, Arial, sans-serif`; c.fillText(opt.sub, W / 2, H * 0.76); }
        });
        this.add(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.08), this.M.dunkel, [0, 0, 0], null, g);
        this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.55, metalness: 0 }), [0, 0, 0.042], null, g);
        if (opt.hang) { for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) this.add(new THREE.CylinderGeometry(0.012, 0.012, opt.hang, 6), this.M.metall, [sx, h / 2 + opt.hang / 2, 0], null, g); }
        return g;
    }
    // ---------- Einrichtung ----------
    buildProps() {
        const I = this;
        const M = this.M, add = this.add.bind(this), box = this.box.bind(this);
        const block = (x0, z0, x1, z1) => this.koll.box(x0, z0, x1, z1);     // Hindernisse als Kollisionsformen
        // --- Luftschleuse ---
        // äußere Tür mit Bullauge (geschlossen)
        { const dm = pbr('paneel', { ao: true, color: 0xb4bac2, env: 0.8 }); box(3.6, 3.8, 0.35, dm, 0, 1.9, 0.33); box(4.2, 0.4, 0.5, M.dunkel, 0, 3.95, 0.3); for (const sx of [-1, 1]) box(0.4, 4.1, 0.5, M.dunkel, sx * 2.0, 2.05, 0.3);
            box(3.6, 0.28, 0.05, M.warn, 0, 0.45, 0.53); add(new THREE.TorusGeometry(0.42, 0.09, 10, 32), M.metall, [0, 2.2, 0.53]); add(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ color: 0x0b1626, emissive: 0xbfdcff, emissiveIntensity: 1.3 }), [0, 2.2, 0.52]);
            for (const sy of [-1, 1]) box(1.4, 0.12, 0.08, M.dunkel, 0, 2.2 + sy * 0.7, 0.53); }
        this.alLamp = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 4.25, 0.6]);
        { const dt = canvasTex(1024, 512, (c, W, H) => { c.fillStyle = '#c9ccd0'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(40,44,50,.5)'; c.lineWidth = 4; for (const y of [H * 0.18, H * 0.62]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
                c.fillStyle = '#f97316'; c.fillRect(0, H * 0.66, W, H * 0.05); c.fillStyle = '#2b3036'; c.font = '700 120px Bahnschrift, "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHLEUSE 1', W / 2, H * 0.4);
                for (let x = -40; x < W; x += 60) { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(x, H); c.lineTo(x + 30, H * 0.86); c.lineTo(x + 60, H * 0.86); c.lineTo(x + 30, H); c.fill(); } c.fillStyle = '#111'; c.fillRect(0, H * 0.84, W, 6); });
            const dmat = new THREE.MeshStandardMaterial({ map: dt, roughness: 0.55, metalness: 0.4 }), half = (u0) => { const g = new THREE.BoxGeometry(1.9, 3.6, 0.35), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (i >= 20 ? 0.5 - u0 : u0) + uv.getX(i) * 0.5); return g; };   // Rückseite (−Z): Hälften tauschen, damit die Schrift von beiden Seiten stimmt
            this.innerL = add(half(0), [dmat, dmat, M.dunkel, M.dunkel, dmat, dmat], [-0.95, 1.8, 6]); this.innerR = add(half(0.5), [dmat, dmat, M.dunkel, M.dunkel, dmat, dmat], [0.95, 1.8, 6]);
            for (const sx of [-1, 1]) { box(0.5, 4.5, 0.7, M.dunkel, sx * 2.15, 2.25, 6); box(0.08, 3.6, 0.72, M.warn, sx * 1.92, 1.8, 6); } box(4.8, 0.6, 0.7, M.dunkel, 0, 4.2, 6);
            [[0x22c55e, 2.6], [0xf59e0b, 2.3], [0xef4444, 2.0]].forEach(([c, y]) => add(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 3 }), [2.42, y, 6.36])); }
        this.alLamp2 = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 3.95, 5.6]);
        box(0.16, 1, 0.7, M.dunkel, 2.77, 1.4, 3); this.alScreen = this.screen(0.6, 0.45, [2.68, 1.5, 3], [0, -Math.PI / 2, 0], (x, w, h) => { x.fillStyle = '#04120a'; x.fillRect(0, 0, w, h); x.fillStyle = '#4ade80'; x.font = `700 ${h * 0.21}px Bahnschrift, Arial`; x.textAlign = 'center'; x.fillText('SCHLEUSE 1', w / 2, h * 0.45); x.font = `${h * 0.14}px Bahnschrift, Arial`; x.fillText('DRUCK OK', w / 2, h * 0.75); });
        // Haltestangen; rechts mit Lücke, sonst laufen sie quer vor dem Bildschirm vorbei
        for (const y of [1.1, 1.7]) { box(0.1, 0.1, 4.6, M.metall, -2.55, y, 3.2); for (const [z, l] of [[1.65, 1.5], [4.5, 2]]) box(0.1, 0.1, l, M.metall, 2.55, y, z); }
        // --- Gang ---
        
        // --- Promenade ---
        // Vertiefte Mitte nach Bild 24: Stufen hinunter zur Holo-Erde, gelbe Geländer am Rand (Öffnungen an vier Seiten)
        const GR = RAEUME.atrium.grube, [gx, gz] = GR.mitte, tief = GR.stufen[GR.stufen.length - 1][1];
        const holo = this.holo = new THREE.Group(); holo.position.set(gx, tief, gz); this.scene.add(holo);
        { const pm = material('depotBoden'), em = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x2ee6c5, emissiveIntensity: 1.8 });
            // je Stufe: Ring als Trittfläche, Stufenkante (Setzstufe) nach innen, unten der Boden der Grube
            const wand = material('depotStufe').clone(); wand.side = THREE.DoubleSide; const uvXY = g => { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3, p.getY(i) / 3); return g; };
            const S = GR.stufen; let oben = 0;
            S.forEach(([r, h], i) => { const innen = i < S.length - 1 ? S[i + 1][0] : 0;
                this.add(new THREE.CylinderGeometry(r, r, oben - h, 8, 1, true), wand, [gx, (oben + h) / 2, gz], [0, Math.PI / 8, 0]);                    // Kante von der Stufe darüber
                this.add(uvXY(innen ? new THREE.RingGeometry(innen, r, 8, 1, Math.PI / 8) : new THREE.CircleGeometry(r, 8, Math.PI / 8)), pm, [gx, h, gz], [-Math.PI / 2, 0, 0]);
                add(new THREE.TorusGeometry(r * 0.998, 0.025, 4, 8), em, [gx, oben - 0.02, gz], [Math.PI / 2, 0, Math.PI / 8]); oben = h; });
            const R = GR.stufen[0][0] - 0.12;
            for (let i = 0; i < 8; i += 2) { const a0 = i / 8 * Math.PI * 2 + Math.PI / 8, a1 = a0 + Math.PI / 4, x0 = gx + Math.cos(a0) * R, z0 = gz + Math.sin(a0) * R, x1 = gx + Math.cos(a1) * R, z1 = gz + Math.sin(a1) * R;
                buendel(setze(this.scene, this.koll, 'gelaender', { laenge: Math.hypot(x1 - x0, z1 - z0), abstand: 1.4 }, x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0), 'grube')); } }
        add(new THREE.CylinderGeometry(3, 3.4, 0.8, 48), M.dunkel, [0, 0.4, 0], null, holo); add(new THREE.TorusGeometry(3.05, 0.06, 8, 64), M.strip, [0, 0.82, 0], [Math.PI / 2, 0, 0], holo);
        const earth = this.holoEarth = add(new THREE.SphereGeometry(2.2, 64, 32), new THREE.MeshStandardMaterial({ map: tex('erde-tag.jpg'), emissive: 0xffffff, emissiveMap: tex('erde-tag.jpg'), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), [0, 4.2, 0], null, holo);
        add(new THREE.SphereGeometry(2.35, 48, 24), new THREE.MeshBasicMaterial({ color: 0x4f8fff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 4.2, 0], null, holo);
        add(new THREE.CylinderGeometry(0.05, 2.6, 3, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [0, 2.4, 0], [Math.PI, 0, 0], holo);
        block(gx - 3.4, gz - 3.4, gx + 3.4, gz + 3.4);
        // Bänke und Pflanzkübel
        [[-9, 24], [9, 24], [-9, 36], [9, 36]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); box(3, 0.08, 0.95, M.metall, x, 0.25, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        [[-18, 20], [18, 20], [-18, 40], [18, 40]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(1, 0.8, 1, 8), material('depotBoden'), [x, 0.5, z]); add(new THREE.CylinderGeometry(1.012, 1.0, 0.05, 8, 1, true), material('depotKante'), [x, 0.93, z]); const pl = new THREE.Group(); pl.position.set(x, 1, z); this.scene.add(pl);
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new THREE.ConeGeometry(0.16, 1.6 + (i % 3) * 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x2f7d3a + (i % 3) * 0x050a05, roughness: 0.7 }), [Math.cos(a) * 0.45, 0.8, Math.sin(a) * 0.45], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], pl); }
            block(x - 1.1, z - 1.1, x + 1.1, z + 1.1); });
        // Werbebildschirme
        // --- Schauraum: Schiffe auf begehbaren Podesten, Luxx ---
        const podestOben = pbr('b-olisar', { ao: true, color: 0xd6dbe2, env: 0.9 }), podest = (g, x, z) => { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 4, P.getY(i) / 4); add(g, podestOben, [x, 0.402, z], [-Math.PI / 2, 0, 0]); };
        const ringMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xe9e2ff, emissiveIntensity: 2.2 });
        RAEUME.schauraum.schiffe.forEach(({ schiff: id, pos: [x, z], blick: ry, r, w, d }) => { const k = SHIPS.findIndex(s => s.id === id);
            const platM = new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.55, metalness: 0.4 });
            if (r) { add(new THREE.CylinderGeometry(r, r + 0.3, 0.4, 96), platM, [x, 0.2, z]); podest(new THREE.CircleGeometry(r, 96), x, z); add(new THREE.TorusGeometry(r - 0.3, 0.07, 8, 160), ringMat, [x, 0.41, z], [Math.PI / 2, 0, 0]); this.hoeheFuer('schauraum', (a, b) => Math.hypot(a - x, b - z) < r + 0.1 ? 0.4 : null); }
            else { box(w, 0.4, d, platM, x, 0.2, z); podest(new THREE.PlaneGeometry(w, d), x, z); box(w - 1, 0.06, 0.12, ringMat, x, 0.42, z - d / 2 + 0.6); box(w - 1, 0.06, 0.12, ringMat, x, 0.42, z + d / 2 - 0.6); this.hoeheFuer('schauraum', (a, b) => Math.abs(a - x) < w / 2 && Math.abs(b - z) < d / 2 ? 0.4 : null); }
            { const [wx, wz] = this.inWelt('schauraum', x, z); this.ausgestellt.push({ id, x: wx, z: wz, gier: ry }); }
            const ship = buildShip(id); ship.position.set(x, 0.42, z); ship.rotation.y = ry; this.scene.add(ship); this.shipObjs.push(ship);
            const S = SHIPS[k], sy = 12.5; this.plate(`${S.name.toUpperCase()} – ${S.sub.toUpperCase()}`, '#facc15', r ? x : x, sy, r ? z - r * 0.3 : z - 2, -Math.PI / 2 + (r ? 0.5 : 0) * 0, 9, 1.4, { sub: 'Luxx Schiffe · ' + S.price.toLocaleString('de-DE') + ' ★', hang: 18 - sy - 0.7 });
            this.inter.push(this.zone(r ? { pos: [x, z], r: r + 2, text: `${S.name} ansehen`, aktion: 'schiff:' + id } : { pos: [x, z - d / 2 - 3], r: 9, text: `${S.name} ansehen`, aktion: 'schiff:' + id }));
        });
        // --- Aussichtsdeck: Geländer, Bänke ---
        [[9, 47.5], [19, 47.5]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        // --- Hangar: Landefelder, Drohnen, Kisten, Kran, Hank ---
        // --- Drohnenbucht (südlich vom Atrium): 12 Startplätze für Hanks Drohnen ---
        this.dronePads = []; const DP = RAEUME.drohnenbucht.drohnenplaetze;
        for (let i = 0; i < 12; i++) { const x = DP.x0 + (i % DP.spalten) * DP.dx, z = DP.z0 + Math.floor(i / DP.spalten) * DP.dz; add(new THREE.CylinderGeometry(1.4, 1.4, 0.06, 32), material('depotStufe'), [x, 0.03, z]); add(new THREE.TorusGeometry(1.35, 0.04, 6, 40), M.strip, [x, 0.07, z], [Math.PI / 2, 0, 0]); this.dronePads.push([x, z]); }
        for (let i = 0; i < 6; i++) box(1.6, 1.4, 1.6, i % 3 ? M.lack : M.lackO, -25.9 + (i % 2) * 1.7, 0.7 + Math.floor(i / 4) * 1.4, 272 + (i % 3) * 1.8);
        block(-26.8, 271.1, -23.3, 276.5);
        this.droneGroup = new THREE.Group(); this.droneGroup.userData.welt = true; this.scene.add(this.droneGroup);
        // Landepad C2 vor der Lounge C: dort steht das eigene Schiff (durchs Fenster zu sehen); das Pad selbst gehört zur Außenhülle (station.js)
        const PC = PADS.C2, PAD = this.shipPad = { x: PC.pos[0], z: PC.pos[1], r: PC.groesse / 2 };
        this.hangarShip = new THREE.Group(); this.hangarShip.userData.welt = true; this.scene.add(this.hangarShip);
        // Werkstatt: Montageplatz mit Holo-Ring, darauf der Eigenbau als Modell
        const MO = RAEUME.werkstatt && RAEUME.werkstatt.montage;
        if (MO) { const [mx, mz] = MO.pos; add(new THREE.CylinderGeometry(MO.r, MO.r, 0.12, 64), material('depotStufe'), [mx, 0.06, mz]); add(new THREE.TorusGeometry(MO.r - 0.15, 0.05, 8, 120), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x22d3ee, emissiveIntensity: 1.6 }), [mx, 0.13, mz], [Math.PI / 2, 0, 0]);
            for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.5, 0.05, 2.2), M.strip, [mx + Math.cos(k * Math.PI / 2) * (MO.r - 1.5), 0.14, mz + Math.sin(k * Math.PI / 2) * (MO.r - 1.5)], [0, -k * Math.PI / 2, 0]);
            this.hoeheFuer('werkstatt', (a, b) => Math.hypot(a - mx, b - mz) < MO.r ? 0.12 : null); this.montage = { x: mx, z: mz, r: MO.r, g: new THREE.Group() }; this.montage.g.position.set(mx, 0.12, mz); this.scene.add(this.montage.g); this.setWerkstattSchiff(); }
    }
    // Eigenbau auf dem Montageplatz (verkleinert, dreht sich langsam). Ohne Bau: leerer Holo-Rahmen.
    setWerkstattSchiff() {
        const W = this.montage; if (!W) return; W.g.clear(); this.koll.entfernen('montage'); const bau = this.G.state && this.G.state.bau, q = W.r * 0.62;       // nur ein Eigenbau steht im Weg, durch den Holo-Rahmen kann man laufen
        if (bau && bau.teile && bau.teile.length) { const m = eigenesModell(bau.teile), bb = new THREE.Box3().setFromObject(m), s = bb.getSize(new THREE.Vector3()), k = Math.min(0.8, (W.r * 1.25) / Math.max(s.x, s.z), 4.5 / s.y);
            m.scale.setScalar(k); m.position.y = -bb.min.y * k + 0.9; W.g.add(m); W.schild = null; this.koll.box(W.x - q, W.z - q, W.x + q, W.z + q, 'montage'); }
        else { const r = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 2.4, 9)), new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 })); r.position.y = 1.5; W.g.add(r); }
        if (this.grids) this.buildGrid();
    }
    // ---------- Aus den Raumdaten: Figuren, Interaktionszonen, Schilder, Geländer, Modell-Plätze ----------
    buildFromData() {
        const I = this;
        for (const [rid, r] of Object.entries(RAEUME)) {
            if (!lage(rid)) continue; this.aktRaum = rid; const vorher = new Set(this.scene.children);
            (r.figuren || []).forEach(f => { const [x, z, y] = this.inWelt(rid, f.pos[0], f.pos[1]); this.robot(f.id, x, z, f.blick, y); });
            (r.zonen || []).forEach(z => { const e = this.zone(z), [x, zz, y] = this.inWelt(rid, e.x, e.z); e.x = x; e.z = zz; e.y = y; e.raum = rid; this.inter.push(e); });
            (r.schilder || []).forEach(t => this.plate(t.text, t.farbe, ...this.schildPos(rid, t), t.blick, t.w, t.h, { ...(t.sub ? { sub: t.sub } : {}), ...(t.haengen ? { hang: t.haengen } : {}) }));
            (r.gelaender || []).forEach(g => { const [ax, az] = g.von, [bx, bz] = g.bis; buendel(setze(this.scene, this.koll, 'gelaender', { laenge: Math.hypot(bx - ax, bz - az), abstand: g.abstand || 1 }, ax, 0, az, -Math.atan2(bz - az, bx - ax), 'gelaender')); });
            (r.einrichtung || []).forEach(e => this.einrichten(rid, e));
            (r.bewohner || []).forEach(b0 => { const weg = b0.weg.map(([x, z]) => this.inWelt(rid, x, z).slice(0, 2)), b = { ...b0, weg }, rb = new Robot(b.id), [x, z] = weg[0], y0 = lage(rid).y0; rb.group.position.set(x, y0, z); rb.group.rotation.y = b.blick || 0; rb.group.userData.welt = true; this.scene.add(rb.group);
                this.bewohner.push({ ...b, rb, x, z, i: 0, dir: 1, warte: 0, yaw: b.blick || 0, raum: rid, etage: etageVon(rid), strecke: 0 }); });
            (r.ebenen || []).forEach(e => this.ebeneBauen(rid, e));
            (r.treppen || []).forEach(t => { const o = setze(this.scene, null, 'treppe', { breite: t.breite, stufen: t.stufen, stufeH: t.stufeH || 0.3, stufeT: t.stufeT || 0.45, ...(t.m ? { m: t.m, kanteM: t.kanteM || 'warn' } : {}) }, t.pos[0], 0, t.pos[1], t.blick || 0); buendel(o);
                o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), v = new THREE.Vector3(), f = o.userData.hoehe;
                // hinter der letzten Stufe ist Schluss, sonst reicht die Höhe des oberen Podests als unsichtbare Wand bis hinaus auf Pad C1
                this.hoeheFuer(rid, (x, z) => { v.set(x, 0, z).applyMatrix4(inv); return v.z > t.stufen * (t.stufeT || 0.45) + 0.6 ? null : f(v.x, v.z); }, !!(r.deckenloch || r.bodenloch));
                // Handläufe halten seitlich (sonst bleibt man an der Wand hängen oder läuft neben die Treppe); unten bleibt der Antritt frei
                { const L = t.stufen * (t.stufeT || 0.45); for (const sx of [-0.06, t.breite + 0.06]) { const a = v.set(sx, 0, 0.2).applyMatrix4(o.matrixWorld).clone(), b = v.set(sx, 0, L).applyMatrix4(o.matrixWorld).clone(); this.koll.kapsel(a.x, a.z, b.x, b.z, 0.06, 'treppe'); } }
                // Seitenwangen der Treppe
                for (const sx of [-0.06, t.breite + 0.06]) { const L = t.stufen * (t.stufeT || 0.45), H = t.stufen * (t.stufeH || 0.3), w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, Math.hypot(L, H) + 0.2), this.M.dunkel);
                    w.position.set(sx, H / 2 + 0.5, L / 2); w.rotation.x = -Math.atan2(H, L); o.add(w); } });
            if (r.werkzeuge) this.werkzeugeZeigen(r.werkzeuge);
            if (r.lagekarte) { const k = r.lagekarte; this.mapScreen = this.screen(k.w, k.h, k.pos, [0, k.blick || 0, 0], () => {}); this.drawMap(); }
            (r.modelle || []).forEach(m => { const slot = platzhalter(m.modell, null, (sl, quelle) => { this.modelle[m.modell] = quelle; this.koll.entfernen('modell:' + m.modell); const alt = this.aktRaum; this.aktRaum = rid; this.koll.uebernehmen(sl.userData.kollision, m.pos[0], m.pos[1], m.blick || 0, 'modell:' + m.modell); this.aktRaum = alt; this.buildGrid(); });
                slot.position.set(m.pos[0], 0, m.pos[1]); slot.rotation.y = m.blick || 0; slot.userData.raum = rid; this.scene.add(slot); this.slots.push(slot);
                this.koll.uebernehmen(slot.userData.kollision, m.pos[0], m.pos[1], m.blick || 0, 'modell:' + m.modell); });
            for (const o of this.scene.children) if (!vorher.has(o) && !o.userData.welt && !o.userData.raumBau) o.userData.raumBau = rid;
            this.aktRaum = null;
        }
    }
    // Echte Werkzeug-Modelle an der Lochwand (Werner)
    werkzeugeZeigen({ pos: [x, z], blick = 0, ids, hoehe = 2.3, abstand = 1.5 }) {
        const T = this.G.tools; if (!T) return;
        // Die Modelle sind in echter Größe (Bild 16): längs an der Wand aufgehängt, der Kescher steht hochkant – nichts ragt durch die Wand
        ids.forEach((id, i) => { const m = T.models[id].clone(); m.visible = true; m.scale.setScalar(1); m.rotation.order = 'YXZ'; const along = (i - (ids.length - 1) / 2) * abstand, ab = id === 'vac' ? 0.36 : 0.3;
            m.position.set(x + Math.cos(blick) * along + Math.sin(blick) * ab, id === 'net' ? hoehe - 1.25 : hoehe, z - Math.sin(blick) * along + Math.cos(blick) * ab);
            if (id === 'net') m.rotation.set(Math.PI / 2, blick + Math.PI, 0); else m.rotation.set(0, blick + Math.PI / 2, 0);
            m.userData.werkzeugAnzeige = id; this.scene.add(m); });
    }
    // Einrichtung aus den Daten: Möbel setzen, Kollision anmelden, Bildschirme, Sterne, Bewegung übernehmen
    einrichten(rid, e) {
        const t = TEIL_INFO[e.teil] ? { bildschirme: [], sterne: [], ...teil(e.teil, e) } : moebel(e.teil, e), [x, z] = e.pos, ry = e.blick || 0; t.objekt.position.set(x, e.y || 0, z); t.objekt.rotation.y = ry; t.objekt.userData.raum = rid; t.objekt.userData.einrichtung = { raum: rid, teil: e.teil }; this.scene.add(t.objekt);
        const tag = e.modul ? `modul:${e.modul}:${this.modulTeile.length}` : 'moebel:' + e.teil;
        if (t.kollision.length && !e.ohneKollision) this.koll.uebernehmen(t.kollision, x, z, ry, tag);
        if (e.teil === 'asop') t.objekt.traverse(o => { if (o.userData.asop) o.userData.asopRaum = rid; });
        if (e.fund) (this.ausstellungen || (this.ausstellungen = [])).push({ obj: t.objekt, fund: SCHAUFUNDE.find(f => f.id === e.fund), da: null });
        if (e.modul) { t.objekt.userData.modul = { id: e.modul, ab: e.ab || 1 }; this.modulTeile.push({ obj: t.objekt, e, koll: e.ohneKollision ? [] : t.kollision, tag, an: true }); }
        t.bildschirme.forEach(b => this.lifeObj.screens.push({ ...b, raum: rid }));
        this.starSlots.push(...t.sterne); if (t.belebt) this.belebt.push({ raum: rid, f: t.belebt }); if (e.schiff) { let nr = 0; this.belebt.push({ raum: rid, f: () => { const b = schiffBild(this, e.schiff); if (b && b.nr !== nr) { nr = b.nr; t.objekt.userData.poster(b.c); } } }); }
        t.objekt.traverse(o => { if (o.userData.fortschritt) this.tafeln.push(o); });
        if (!t.belebt && !(t.sterne || []).length && !e.fund) { const [a, b] = buendel(t.objekt); const st = this.buendelStat || (this.buendelStat = { vorher: 0, nachher: 0 }); st.vorher += a; st.nachher += b; }   // T3-8: feste Möbel zu wenigen Körpern
        if (MOEBEL_GLB[e.teil]) { const st = this.moebelStat || (this.moebelStat = { offen: 0, getauscht: 0, je: {} }); st.offen++; this.moebelFertig = false;   // T4-7: Modell aus der Werkstatt
            moebelTauschen(t.objekt, e.teil, e).then(ok => { st.offen--; if (ok) { st.getauscht++; st.je[e.teil] = (st.je[e.teil] || 0) + 1; } if (!st.offen) this.moebelFertig = true; }); }
        return t.objekt;
    }
    // Teil 2: besondere Funde auf ihre Sockel im Schauraum stellen (sobald geborgen), Infotafel beschriften
    ausstellungZeigen(liste = []) {
        const key = liste.join(); if (key === this.fundKey || !this.ausstellungen) return; this.fundKey = key;
        for (const a of this.ausstellungen) { const da = liste.includes(a.fund.id);
            if (da && !a.modell && a.fund.wo) { const m = ausstellungsModell(a.fund.modell), halter = new THREE.Group(); m.scale.setScalar(2); m.position.y = 0.87; halter.add(m); halter.userData.dreht = true; a.obj.add(halter); a.modell = halter; a.lebt = m; }   // kleine Stücke, doppelt so groß
            if (da && !a.modell) { const m = ausstellungsModell(a.fund.modell), box = new THREE.Box3().setFromObject(m), gr = box.getSize(new THREE.Vector3()), s = ({ sat: 3.4, antenne: 2.8, sonde: 2.8, lander: 2.8 }[a.fund.modell] || 2.6) / Math.max(gr.x, gr.y, gr.z), c = box.getCenter(new THREE.Vector3());
                m.scale.setScalar(s); m.position.set(-c.x * s, 0.86 + gr.y * s / 2 - c.y * s + 0.15, -c.z * s); const halter = new THREE.Group(); halter.add(m); halter.userData.dreht = true; a.obj.add(halter); a.modell = halter; }
            if (a.modell) a.modell.visible = da;
            if (a.da === da) continue; a.da = da; const t = a.obj.userData.tafel, c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height, F = (w, s) => `${w} ${s}px "Bahnschrift", "Arial Narrow", Arial, sans-serif`;
            x.fillStyle = '#0b0a16'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(167,139,250,.7)'; x.lineWidth = 4; x.strokeRect(8, 8, W - 16, H - 16);
            x.fillStyle = '#a78bfa'; x.font = F(600, 26); x.fillText(('Herkunft: ' + a.fund.herkunft).toUpperCase(), 30, 52);
            if (da) { x.fillStyle = '#f5f3ff'; x.font = F(700, 40); x.fillText(a.fund.name, 30, 112); x.fillStyle = '#c4b5fd'; x.font = F(500, 27);
                const woerter = a.fund.text.split(' '); let z = '', y = 170; for (const w of woerter) { if (x.measureText(z + w).width > W - 70) { x.fillText(z, 30, y); y += 36; z = ''; } z += w + ' '; } x.fillText(z, 30, y); }
            else { x.fillStyle = '#6b6488'; x.font = F(700, 40); x.fillText('Noch leer', 30, 112); x.font = F(500, 27); x.fillText(a.fund.wo ? 'Liegt noch an der Absturzstelle auf dem Planeten.' : `Treibt nach ${a.fund.ab.toLocaleString('de-DE')} Teilen im Schrottfeld.`, 30, 170); }
            t.needsUpdate = true; }
    }
    // Teil 2 (T2-3): Einrichtung der Module zeigen, sobald die Ausbaustufe erreicht ist (Kollision und Laufraster mit)
    modulZeigen(mod = {}) {
        const key = JSON.stringify(mod); if (key === this.modKey) return false; this.modKey = key; let neu = false;
        for (const m of this.modulTeile) { const an = (mod[m.e.modul] | 0) >= (m.e.ab || 1); m.obj.visible = an; if (an === m.an) continue; m.an = an; neu = true;
            if (an) { this.aktRaum = m.obj.userData.raum; this.koll.uebernehmen(m.koll, m.e.pos[0], m.e.pos[1], m.e.blick || 0, m.tag); this.aktRaum = null; } else this.koll.entfernen(m.tag); }
        if (neu && this.grid) this.buildGrid(); return neu;
    }
    // Begehbare Ebene (Galerie): fester Block bis zur Lauffläche, Kante mit Warnstreifen, Geländer laut Daten
    ebeneBauen(rid, e) {
        const [x0, z0, x1, z1] = e.grundriss, h = e.hoehe, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, M = this.M;
        this.add(wboxGeo(w, h - 0.1, d, cx, (h - 0.1) / 2, cz), RAEUME[rid].stil.look === 'depot' ? material('depotBoden') : this.wallMat(rid));
        setze(this.scene, null, 'boden', { breite: w, tiefe: d, kachel: 1, m: pbr('gitter', { ao: true, color: 0xc9ced6, env: 0.9 }) }, x0, h, z0);
        this.box(w, 0.1, d, M.dunkel, cx, h - 0.05, cz);
        for (const [kx, kz, kw, kd] of [[cx, z0, w, 0.04], [cx, z1, w, 0.04], [x0, cz, 0.04, d], [x1, cz, 0.04, d]]) this.box(kw + 0.02, 0.16, kd + 0.02, M.warn, kx, h - 0.1, kz);   // Warnkante
        (e.gelaender || []).forEach(g => { const [ax, az] = g.von, [bx, bz] = g.bis; buendel(setze(this.scene, this.koll, 'gelaender', { laenge: Math.hypot(bx - ax, bz - az), abstand: 1.2 }, ax, h, az, -Math.atan2(bz - az, bx - ax), 'gelaender')); });
        this.hoeheFuer(rid, (x, z) => x > x0 && x < x1 && z > z0 && z < z1 ? h : null);
        this.ebenen.push({ ...e, raum: rid });
    }
    // Wandschilder mit genug Abstand zur Wand (Wand 0,15 m, an Fensterbrüstungen und Rohren mehr) – sonst stecken sie in der Wand
    schildPos(rid, t) {
        const r = RAEUME[rid], [x0, z0, x1, z1] = r.grundriss, [x, y, z] = t.pos; if (t.haengen) return [x, y, z];
        const nx = Math.round(Math.sin(t.blick || 0) * 1000) / 1000, nz = Math.round(Math.cos(t.blick || 0) * 1000) / 1000, anX = Math.abs(nx) > Math.abs(nz);
        const wand = anX ? (nx > 0 ? x0 : x1) : (nz > 0 ? z0 : z1), ab = anX ? Math.abs(x - wand) : Math.abs(z - wand); if (ab > 1.2) return [x, y, z];   // frei im Raum
        const seite = anX ? (nx > 0 ? 'x0' : 'x1') : (nz > 0 ? 'z0' : 'z1'), entlang = anX ? z : x, halb = t.w / 2;
        const fenster = (r.fenster || []).some(f => f.seite === seite && entlang + halb > f.von && entlang - halb < f.bis), rohr = (r.ausstattung || {}).rohre && y + t.h / 2 > r.hoehe - 1.1;
        const soll = rohr ? 0.68 : fenster ? 0.34 : 0.22; if (ab >= soll) return [x, y, z];
        return anX ? [wand + Math.sign(nx) * soll, y, z] : [x, y, wand + Math.sign(nz) * soll];
    }
    // Interaktionszone aus den Daten → Eintrag mit Text und Aktion
    zone(z) {
        const [art, ziel] = z.aktion.split(':'), I = this, e = { x: z.pos[0], z: z.pos[1], r: z.r, label: z.text, aktion: z.aktion };
        if (art === 'schleuse-raus') e.act = () => this.startExit();
        else if (art === 'haendler') e.act = () => this.G.openVendor(ziel);
        else if (art === 'erfolge') e.act = () => this.G.openVendor('quartier');
        else if (art === 'schiffe') e.act = () => this.G.showShips(-1);
        else if (art === 'schiff') e.act = () => this.G.showShips(SHIPS.findIndex(s => s.id === ziel));
        else if (art === 'info') e.act = () => this.G.ui.flash(z.info || z.text);
        else if (art === 'werkstatt') e.act = () => this.G.openWerkstatt();
        else if (art === 'landefeld') { Object.defineProperty(e, 'label', { get: () => I.padLabel(z.pad) }); e.act = () => { const T = this.bedienTafeln.find(q => q.name === 'asop-' + z.pad); if (T) this.G.bedienung.oeffnen(T); }; }
        return e;
    }
    counter(x, z, len, mat) { const M = this.M; this.box(1.2, 1.1, len, M[mat] || M.lack, x, 0.55, z); this.box(1.4, 0.08, len + 0.2, M.metall, x, 1.14, z); this.box(0.06, 0.06, len, M.strip, x + 0.62, 0.3, z); }
    shelf(x, z, len, ry, tools) {
        const M = this.M; for (let k = 0; k < 3; k++) this.box(0.6, 0.06, len, M.metall, x + 0.2, 1 + k * 1.1, z);
        this.box(0.06, 3.6, len, M.dunkel, x - 0.1, 1.8, z);
        const T = this.G.tools; if (!T) return;
        tools.forEach((id, i) => { const m = T.models[id].clone(); m.visible = true; m.scale.setScalar(id === 'net' ? 1.6 : 2.2); m.position.set(x + 0.25, 1.35 + (i % 2) * 1.1, z - len / 2 + 1.5 + i * 2); m.rotation.set(0, Math.PI / 2, 0); this.scene.add(m); });
    }
    robot(id, x, z, ry, y = 0) { const ar = this.aktRaum, ey = this.etY; this.aktRaum = null; this.etY = y; this.koll.kreis(x, z, 0.45, 'figur:' + id); this.aktRaum = ar; this.etY = ey; const r = new Robot(id); r.group.userData.welt = true; r.group.position.set(x, y, z); r.group.rotation.y = ry; this.scene.add(r.group); this.robots[id] = r; }
    screen(w, h, p, r, draw) { const t = canvasTex(Math.round(w * 320), Math.round(h * 320), draw); const m = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1, roughness: 0.75, metalness: 0, envMapIntensity: 0.15 }), p, r); m.userData.tex = t; this.screens.push(m); return m; }
    drawMap() {
        this.drawTafeln(); if (!this.mapScreen) return;
        const t = this.mapScreen.material.emissiveMap, c = t.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height, st = this.G.state;
        x.fillStyle = '#020617'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(96,165,250,.15)'; x.lineWidth = 1; for (let i = 0; i < w; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += 40) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
        x.font = '700 40px Bahnschrift, Arial'; x.fillStyle = '#93c5fd'; x.fillText('LAGEKARTE SCHROTTFELD', 30, 56);
        const cx = w * 0.08, cy = h * 0.3, sc = w * 0.52 / 900;
        x.fillStyle = '#fde68a'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill(); x.font = '24px Bahnschrift, Arial'; x.fillText('Station', cx + 14, cy + 8);
        SECTORS.forEach((d, i) => { const sx = cx + d.cx * sc, sy = cy + d.cz * sc, voll = st ? 1 - Math.min(1, (st.sec[i].done || 0) / d.count) : 1, form = k => { x.beginPath(); x.ellipse(sx, sy, d.r * sc * k, d.r * FELD_BREITE * sc * k, Math.atan2(d.uz, d.ux), 0, 7); };   // Fläche = Füllstand
            x.strokeStyle = x.fillStyle = '#' + d.tint.toString(16).padStart(6, '0'); x.lineWidth = 4; form(1); x.stroke(); x.globalAlpha = 0.4; form(Math.sqrt(voll)); x.fill(); x.globalAlpha = 1;
            x.fillStyle = '#e2e8f0'; x.textAlign = 'center'; x.fillText(d.name, sx, sy); x.fillText(Math.floor(voll * 100) + ' %', sx, sy + 30); x.textAlign = 'left'; });
        if (st) { x.fillStyle = '#e2e8f0'; x.font = '700 34px Bahnschrift, Arial'; x.fillText(`${Math.floor(st.total).toLocaleString('de-DE')}`, w * 0.7, h * 0.25); x.font = '26px Bahnschrift, Arial'; x.fillStyle = '#94a3b8'; x.fillText('Teile gesammelt', w * 0.7, h * 0.33); x.fillText(`Drohnen: ${st.up.drones}`, w * 0.7, h * 0.45); x.fillText(`Sternsplitter: ${st.found.length} / 8`, w * 0.7, h * 0.53); }
        t.needsUpdate = true;
    }
    // Fortschrittstafeln (Trophäenregal im Quartier): 1.000.000 Teile mit Balken
    drawTafeln() {
        const st = this.G.state; if (!st) return;
        for (const o of this.tafeln) { const t = o.material.emissiveMap, c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height, p = Math.min(1, st.total / 1e6);
            x.fillStyle = '#17130a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d4a84a'; x.lineWidth = 4; x.strokeRect(3, 3, W - 6, H - 6);
            x.fillStyle = '#fde68a'; x.font = `700 ${H * 0.38}px Bahnschrift, Arial`; x.textAlign = 'center'; x.fillText('1.000.000 TEILE', W / 2, H * 0.45);
            x.fillStyle = '#3b3220'; x.fillRect(W * 0.08, H * 0.62, W * 0.84, H * 0.16); x.fillStyle = '#eaa81b'; x.fillRect(W * 0.08, H * 0.62, W * 0.84 * p, H * 0.16);
            x.font = `500 ${H * 0.14}px Bahnschrift, Arial`; x.fillStyle = '#cbd5e1'; x.fillText(`ENDZIEL // ${Math.floor(st.total).toLocaleString('de-DE')} (${(p * 100).toFixed(1).replace('.', ',')} %)`, W / 2, H * 0.94); x.textAlign = 'left'; t.needsUpdate = true; }
    }
    buildLights() {
        const s = this.scene; for (const l of [new THREE.HemisphereLight(0xc8d4ec, 0x2a2c32, 1.2), new THREE.AmbientLight(0x505868, 0.6)]) { l.userData.welt = true; s.add(l); }
        // T3-8: die Lichter der Räume sind nur Daten; gezeichnet wird mit einem festen Satz Lampen (Anzahl je Grafikstufe), die jedes Bild die Lichter übernehmen,
        // die man gerade sieht (Lichtkugel im Blickfeld, Raum sichtbar, die nächsten zuerst). Die Anzahl bleibt gleich, damit kein Shader neu gebaut wird.
        this.lichtDaten = [];
        for (const rid of WELT_IDS) for (const [x, y, z, c, i, d] of RAEUME[rid].lichter || []) { const [wx, wz, y0] = this.inWelt(rid, x, z); this.lichtDaten.push({ raum: rid, p: new THREE.Vector3(wx, y + y0, wz), c: new THREE.Color(c), i: i * 2.8, d: d * 1.4 }); }
        const q = this.G.settings && this.G.settings.quality, K = q === 'high' ? 16 : 12;   // T17: Streulicht steckt im Lichtgitter, die Lampen geben nur noch Glanz und etwas Nahlicht (vorher 32 / 20 / 12)
        this.lichtPool = Array.from({ length: K }, () => { const l = new THREE.PointLight(0xffffff, 0, 1, 1.4); l.userData.welt = true; l.userData.pool = true; s.add(l); return l; });
    }
    // T3-8: Lampen auf die sichtbaren Lichter setzen (cam in Innenkoordinaten: drinnen die Kamera, von draußen die zweite Kamera)
    // Weich: Lichter blenden über eine Drittelsekunde ein und aus (dt: Zeit seit dem letzten Aufruf; ohne = sofort). Zwei Lampen bleiben frei für ausblendende Lichter.
    lichterWaehlen(cam, dt = 1) {
        const D = this.lichtDaten, P = this.lichtPool; if (!D || !P) return;
        const fr = this._fr || (this._fr = new THREE.Frustum()), m = this._fm || (this._fm = new THREE.Matrix4()), k = this._fk || (this._fk = new THREE.Sphere()), RG = this.raumGruppen || {}, cp = cam.position, wahl = this._wahl || (this._wahl = []);
        cam.updateMatrixWorld(); fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); wahl.length = 0;
        for (const L of D) { L.soll = false; const g = RG[L.raum]; if (g && !g.visible) continue; k.center.copy(L.p); k.radius = L.d; if (!fr.intersectsSphere(k)) continue; L.abst = L.p.distanceToSquared(cp); wahl.push(L); }
        wahl.sort((a, b) => a.abst - b.abst); const frei = Math.max(1, P.length - 2); for (let i = 0; i < Math.min(frei, wahl.length); i++) wahl[i].soll = true;
        const sprung = !this._lcp || this._lcp.distanceToSquared(cp) > 9; (this._lcp || (this._lcp = new THREE.Vector3())).copy(cp);   // nach einem Sprung (Betreten, Teleport) sofort
        const schritt = dt >= 0.5 || sprung ? 1 : dt * 3, an = this._an || (this._an = []); an.length = 0;
        for (const L of D) { L.w = L.w || 0; L.w = L.soll ? Math.min(1, L.w + schritt) : Math.max(0, L.w - schritt); if (L.w > 0) an.push(L); }
        an.sort((a, b) => (b.soll - a.soll) || (b.w - a.w));
        for (let i = 0; i < P.length; i++) { const l = P[i], L = an[i]; if (!L) { l.intensity = 0; continue; } l.position.copy(L.p); l.color.copy(L.c); l.intensity = L.i * L.w * L.w * (3 - 2 * L.w); l.distance = L.d; }
        this.lichterAn = Math.min(an.length, P.length); this.lichterGesehen = wahl.length; this.lichtBild(Math.min(dt, 0.1), this.G.inside);
    }
    // T17: vorausberechnetes Licht und Spiegelbild je Raum (js/lichtgitter.js)
    async lichtLaden(renderer) {
        const q = this.G.settings && this.G.settings.quality, g = this.lichtgitter = new Lichtgitter('depot-innen'); this.spiegel = new Raumspiegel(this.scene, g, q); this.lichtRenderer = renderer;
        const a = this.lichtAussen = new Lichtgitter('depot-aussen', { lampen: 1, welt: this.G.gfx.innenInv, vor: 1 });
        try { await Promise.all([g.laden(), a.laden()]); g.szene(this.scene); a.szene(this.G.station.group); } catch (e) { console.warn('Lichtgitter fehlt, es bleibt beim einfachen Licht:', e.message); }
    }
    lichtBild(dt, drin) {   // jedes Bild
        const g = this.lichtgitter; if (!g || !g.fertig) return; this.gitterT = (this.gitterT || 0) - dt; if (this.gitterT <= 0) { this.gitterT = 2; g.szene(this.scene); this.lichtAussen.szene(this.G.station.group); }
        this.spiegel.grund = this.grundEnv; if (!drin) return; const id = raumBei(this.pos.x, this.pos.z, this.pos.y + 0.5);
        if (id) this.spiegel.update(this.lichtRenderer, id, dt, m => { const L = [...this.lichtPool], alt = L.map(l => [l.position.clone(), l.intensity, l.distance, l.color.clone()]), D = this.lichtDaten.filter(l => l.raum === id); L.forEach((l, i) => { const d = D[i]; if (!d) { l.intensity = 0; return; } l.position.copy(d.p); l.color.copy(d.c); l.intensity = d.i; l.distance = d.d; });
            return () => L.forEach((l, i) => { const a = alt[i]; l.position.copy(a[0]); l.intensity = a[1]; l.distance = a[2]; l.color.copy(a[3]); }); });
    }
    // Umgebungsbild für Spiegelungen (einmal, nach dem Aufbau) – mit allen Lichtern der Räume, wie früher
    bakeEnv(renderer) { const alle = this.lichtDaten.map(L => { const l = new THREE.PointLight(L.c, L.i, L.d, 1.4); l.position.copy(L.p); this.scene.add(l); return l; }), pool = this.lichtPool.map(l => l.visible); this.lichtPool.forEach(l => { l.visible = false; });
        const pm = new THREE.PMREMGenerator(renderer); this.grundEnv = this.scene.environment = pm.fromScene(this.scene, 0.04, 0.1, 200).texture; pm.dispose(); alle.forEach(l => this.scene.remove(l)); this.lichtPool.forEach((l, i) => { l.visible = pool[i]; }); }
    // ---------- Laufraster ----------
    // Laufraster je Etage (Formen der Etage, Räume der Etage); this.grid = Erdgeschoss (für Prüfungen)
    buildGrid() {
        this.grids = ETAGEN.map((Y, e) => { const ids = WELT_IDS.filter(id => etageVon(id) === e).map(id => WROOMS[id]);
            const innen = (x, z) => { for (const [x0, z0, x1, z1] of ids) if (x > x0 && x < x1 && z > z0 && z < z1) return true; return !e && !!flaecheBei(x, z); };
            return this.koll.raster(BX, BZ, CELL, 0.45, innen, Y + 1); });
        this.grid = this.grids[0].g; this.GW = this.grids[0].W; this.GH = this.grids[0].H;
    }
    // Bodenhöhe auf einer Etage: Etagenboden (außer im Treppenloch), Stufen der Grube im Atrium, Galerien und Treppen
    ground(x, z, e = this.etage) {
        let g = e ? null : 0;
        if (e) for (const id of WELT_IDS) { if (etageVon(id) !== e) continue; const [x0, z0, x1, z1] = WROOMS[id]; if (x > x0 && x < x1 && z > z0 && z < z1) { const L = RAEUME[id].bodenloch; if (!(L && x > L[0] && x < L[2] && z > L[1] && z < L[3])) g = lage(id).y0; break; } }
        if (!e) for (const G of GRUBEN) { const d = Math.hypot(x - G.x, z - G.z); for (const [rr, h] of G.stufen) if (d < rr) g = h; }   // Stufen von außen nach innen
        for (const H of this.hoehen) { if (H.etage !== e && !(H.alle && e < 2)) continue; const h = H.f(x, z); if (h != null && (g == null || h > g)) g = h; }
        return g == null ? ETAGEN[e] : g;
    }
    free(x, z, e = this.etage) {
        if (this.aufzug.zu(x, z, e)) return false; if (!e && this.G.bord && this.G.bord.sperrt(x, z)) return false; if (!e && this.pos.y > 0.15 && this.G.bord && this.G.bord.hoeheAussen(x, z) != null) return true; if (!e && this.G.padleben && this.G.padleben.imWeg(x, z)) return false; if (!e && this.parkSchiff && amSchiffZu(this.parkSchiff.id, this.parkSchiff.x, this.parkSchiff.z, this.parkSchiff.gier, x, z)) return false; if (e === SCHAURAUM && this.ausgestellt.some(s => amSchiffZu(s.id, s.x, s.z, s.gier, x, z))) return false;   // Aufzugtür, begehbares Schiff (oben in Kammer und auf der Rampe zählt nur dessen eigene Sperre, nicht das grobe Raster), Pendelschiff auf einem Pad
        if (!e && !this.innerOpen && Math.abs(z - SCHLEUSE_INNEN.bei) < 0.5 && x > SCHLEUSE_INNEN.von - 0.2 && x < SCHLEUSE_INNEN.bis + 0.2) return false;          // innere Schleusentür zu
        if (!e) for (const t of PAD_TUEREN) if ((this.padAuf[t.pad] || 0) < 0.85) if (inTuer(t, x, z, 0.5, 1.45)) return false;   // Außentür einer Pad-Schleuse zu
        const G = this.grids[e], i = Math.floor((x - BX[0]) / CELL), j = Math.floor((z - BZ[0]) / CELL); if (i < 0 || j < 0 || i >= G.W || j >= G.H) return false; return G.g[j * G.W + i] === 1;
    }
    // draußen auf einem Pad oder Steg (nicht in einem Raum)?
    flaeche(x = this.pos.x, z = this.pos.z) { return this.etage ? null : (raumBei(x, z, 0) ? null : flaecheBei(x, z)); }
    get innerOpen() { return this.airlock.inner > 0.85; }
    // ---------- Betreten / Verlassen ----------
    enter(saved) {
        this.inside = true; this.greeted = {}; const G = this.G;
        if (saved && (saved.plan !== GRUNDRISS || (!raumBei(saved.x, saved.z, saved.y || 0) && !flaecheBei(saved.x, saved.z)))) saved = { ...this.startPunkt('quartier'), yaw: Math.PI };   // alter Spielstand (vor dem letzten Umbau): im Quartier aufwachen, Blick zur Tür
        if (saved) { const y = saved.y || 0; this.etage = etageBei(y); this.pos.set(saved.x, this.ground(saved.x, saved.z), saved.z); G.player.yaw = saved.yaw; G.player.pitch = 0; this.airlock.inner = this.airlock.innerWant = 1; this.airlock.state = 'idle'; }
        else { const S = RAEUME.schleuse.start, [sx, sz] = this.inWelt('schleuse', S.pos[0], S.pos[1]); this.etage = 0; this.pos.set(sx, 0, sz); G.player.yaw = S.blick; G.player.pitch = 0; this.airlock.inner = 0; this.airlock.innerWant = 0; this.airlock.state = 'cycleIn'; this.airlock.t = 2.6; G.sound.hiss && G.sound.hiss(2.4); }
        this.vel.set(0, 0, 0); this.vy = 0; this.syncDrones(); this.drawMap(); this.updateStars();
    }
    // Teil 3 (T3-5): aus dem All auf einem Pad aufsetzen – ohne Schleuse, ohne Abblenden (x, z: Innenkoordinaten)
    betreten(x, z, vx = 0, vz = 0) {
        this.inside = true; this.greeted = {}; this.etage = 0; this.draussen = flaecheBei(x, z); this.pos.set(x, 0, z); this.vel.set(vx, 0, vz); this.vy = 0; this.onGround = true;
        this.airlock.inner = this.airlock.innerWant = 1; this.airlock.state = 'idle'; this.syncDrones(); this.drawMap(); this.updateStars(); this.kulisse();
    }
    // Für Prüfungen: Punkt einer Vorlage → Station [x, z, Etage] (Punkte außerhalb der Vorlagen bleiben), Station → Vorlage des Raums [x, y, z]
    ausVorlage(x, z, e = 0) { const rid = vorlageBei(x, z, 0); if (!rid || RAEUME[rid].neu) return [x, z, e]; const L = lage(rid); return L ? [x + L.dx, z + L.dz, etageVon(rid)] : [x, z, e]; }
    inVorlage(x, y, z) { const rid = raumBei(x, z, y), r = rid && RAEUME[rid]; if (!r || r.neu) return [x, y, z]; const L = lage(rid); return [x - L.dx, y - L.y0, z - L.dz]; }
    platz(x, z, e) { this.etage = e; this.pos.set(x, this.ground(x, z, e), z); this.vel.set(0, 0, 0); this.vy = 0; }
    // Mitte eines Raums in Stationskoordinaten (zum Hinstellen)
    startPunkt(rid) { const [x0, z0, x1, z1] = weltBox(rid); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: lage(rid).y0 }; }
    startExit() { if (this.airlock.state !== 'idle') return; if (raumBei(this.pos.x, this.pos.z, this.pos.y) !== 'schleuse') { this.G.ui.flash('Erst in die Schleuse gehen'); return; } this.airlock.state = 'cycleOut'; this.airlock.innerWant = 0; this.airlock.t = 3; this.G.sound.hiss && this.G.sound.hiss(2.6); }
    syncDrones() {
        this.droneGroup.clear(); const n = Math.min(12, this.G.state.up.drones), proto = this.G.drones && this.G.drones.proto;
        if (!proto) return; for (let i = 0; i < n; i++) { const d = proto.clone(); const [x, z] = this.dronePads[i]; d.position.set(x, 0.75, z); d.rotation.y = Math.PI; this.droneGroup.add(d); }
    }
    updateStars() { (this.starSlots || []).forEach((s, i) => { s.material.emissiveIntensity = this.G.state.found.includes(i) ? 4 : 0; }); }
    // ---------- Jedes Bild ----------
    update(dt) {
        const G = this.G, P = G.player, k = P.keys, cam = G.camera; if (G.ort) { G.ort.update(dt); return; } if (G.bord.an) { G.bord.update(dt); return; }   // T6-5: an Bord des eigenen Schiffs
        this.modulZeigen((G.state.betrieb && G.state.betrieb.mod) || {}); this.ausstellungZeigen(G.state.schauFunde || []);
        this.kulisseT = (this.kulisseT || 0) - dt; if (this.kulisseT <= 0) { this.kulisseT = 0.25; this.kulisse(); }
        (this.ausstellungen || []).forEach(a => { if (!a.modell || !a.modell.visible) return; if (a.lebt) { a.modell.rotation.y = Math.sin(performance.now() / 4000) * 0.5; beleben(a.lebt, performance.now() / 1000); } else a.modell.rotation.y += dt * 0.2; });
        if (this.montage) this.montage.g.rotation.y += dt * 0.25;
        // Schleuse
        const al = this.airlock; al.inner += (al.innerWant - al.inner) * Math.min(1, dt * 3);
        this.innerL.position.x = -0.95 - al.inner * 1.9; this.innerR.position.x = 0.95 + al.inner * 1.9;
        if (al.state === 'cycleIn') { al.t -= dt; this.lamp(al.t > 0.6 ? 'rot' : 'gruen'); if (al.t <= 0) { al.state = 'idle'; al.innerWant = 1; G.sound.tone(880, 0.15, 'sine', 0.1, 1, 0.3); } }
        else if (al.state === 'cycleOut') { al.t -= dt; this.lamp('rot'); if (al.t <= 0) { al.state = 'idle'; G.exitStation(); return; } }
        else this.lamp('gruen');
        // Außentüren der Pad-Schleusen (Teil 8): öffnen auf Knopfdruck, bleiben offen, solange Astro in der Nähe ist, und schließen dann von selbst
        for (const t of PAD_TUEREN) { const mx = t.achse === 'z' ? (t.von + t.bis) / 2 : t.bei, mz = t.achse === 'z' ? t.bei : (t.von + t.bis) / 2, vorher = this.padAuf[t.pad] || 0; let offen = this.padOffen[t.pad] || 0;
            if (offen > 0) offen = !this.etage && Math.hypot(this.pos.x - mx, this.pos.z - mz) < 3.4 ? TUER_OFFEN : Math.max(0, offen - dt); if (this.inPadTuer(t) && vorher > 0.05) offen = Math.max(offen, 0.5);   // nie zu, solange jemand in der Tür steht
            this.padOffen[t.pad] = offen; const auf = this.padAuf[t.pad] = vorher + ((offen > 0 ? 1 : 0) - vorher) * Math.min(1, dt * 4); if (G.station && G.station.padTuer) { G.station.padTuer(t.pad, auf); const T = G.station.padTueren[t.pad], nah = !this.etage && Math.hypot(this.pos.x - mx, this.pos.z - mz) < 22; if (T) T.L.children[0].visible = T.R.children[0].visible = nah && !this.draussen; } }
        // draußen auf Pad oder Steg: Hinweis beim ersten Schritt hinaus
        { const fl = this.flaeche(); if (!!fl !== !!this.draussen && G.sound.druck) G.sound.druck(!!fl);   // T3-8: Druckwechsel hörbar
          if (fl && !this.draussen) { this.draussen = fl; if (!this.draussenGemeldet) { this.draussenGemeldet = true; G.ui.flash(`Draußen an Pad ${fl.pad} – Schwerkraft an, Luft aus dem Anzug. Über den Rand des Pads schwebst du ins All.`); } } else if (!fl) this.draussen = null; else this.draussen = fl; }
        // Laufen (Etage nach Höhe der Füße)
        P.look(); this.aufzug.update(dt); this.life.update(dt); this.etage = etageBei(this.pos.y);
        const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const sprint = k.has('ShiftLeft') || k.has('ShiftRight'), sp = (sprint ? 6.5 : 3.8) * (al.state === 'cycleOut' || G.bedienung.ansicht ? 0 : 1);
        const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
        let wx = fx * f + rx * r, wz = fz * f + rz * r; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
        const a = 1 - Math.exp(-dt * 10); this.vel.x += (wx * sp - this.vel.x) * a; this.vel.z += (wz * sp - this.vel.z) * a;
        const nx = this.pos.x + this.vel.x * dt, z0 = this.pos.z, nz = z0 + this.vel.z * dt;
        // über den Rand eines Pads: ins All schweben (Teil 3, T3-5)
        if (this.draussen && this.draussen.art === 'pad' && !flaecheBei(nx, nz) && !raumBei(nx, nz, 0)) { const R = this.draussen.r; if (nx <= R[0] || nx >= R[2] || nz <= R[1] || nz >= R[3]) { G.schweben && G.schweben(); return; } }
        // Körper (Radius 0,4) gegen Höhen prüfen: keine Stufe über 0,45 m, auch nicht am Rand des Körpers (Galerie, Treppenwangen)
        // (der Rand zählt ab der eigenen Stufe – sonst stockt man auf Treppen bei jeder Stufe)
        const stufe = (x, z) => { const g0 = this.ground(x, z); return g0 - this.pos.y <= 0.45 && Math.max(this.ground(x + 0.4, z), this.ground(x - 0.4, z), this.ground(x, z + 0.4), this.ground(x, z - 0.4)) - Math.max(g0, Math.min(this.pos.y, g0 + 0.45)) <= 0.45; };
        const can = (x, z) => this.free(x, z) && this.bewohner.every(b => b.etage !== this.etage || Math.hypot(x - b.x, z - b.z) > 0.85) && stufe(x, z);
        // Kante gestreift (Türrahmen, Handlauf): bis 0,5 m seitlich vorbeigleiten statt hängen bleiben
        const gleiten = (a, quer) => { if (Math.abs(a === 'x' ? wx : wz) < 0.5 || Math.abs(quer) > 0.5) return; for (let o = 0.1; o <= 0.51; o += 0.1) for (const s of [-1, 1]) { const x = this.pos.x + (a === 'x' ? 0 : s * o), z = this.pos.z + (a === 'x' ? s * o : 0);
            if (!can(x, z) || !can(a === 'x' ? nx : x, a === 'x' ? z : nz)) continue; const d = s * Math.min(o, 2.2 * dt); if (a === 'x') { if (can(this.pos.x, this.pos.z + d)) this.pos.z += d; } else if (can(this.pos.x + d, this.pos.z)) this.pos.x += d; return; } };
        if (!this.etage && this.draussen && !this.free(this.pos.x, this.pos.z)) { const q = freierPlatz((x, z) => this.free(x, z) && !!flaecheBei(x, z), this.pos.x, this.pos.z, dt * 5); if (q) { [this.pos.x, this.pos.z] = q; this.vel.set(0, 0, 0); } }      // ein Schiff oder die Rampe ist da, wo Astro steht: zur Seite
        if (can(nx, this.pos.z)) this.pos.x = nx; else { this.vel.x = 0; gleiten('x', wz); }
        const wegZ = nz - z0 + this.pos.z;   // seitliches Gleiten aus der Zeile davor behalten
        if (can(this.pos.x, wegZ)) this.pos.z = wegZ; else { this.vel.z = 0; gleiten('z', wx); }
        const gy = this.ground(this.pos.x, this.pos.z), vorher = this.pos.y; if (this.pos.y < gy) { this.pos.y = gy; this.vy = Math.max(0, this.vy); }
        else if (this.onGround && this.vy <= 0 && this.pos.y - gy <= 0.45) this.pos.y = gy;             // Stufe hinunter: aufsetzen statt fallen
        this.stufe = Math.max(-0.6, Math.min(0.6, (this.stufe || 0) + vorher - this.pos.y)) * Math.exp(-dt * 11);   // Blick gleitet über die Stufe (kein Ruckeln auf der Treppe)
        if (k.has('Space') && this.onGround && !G.bedienung.ansicht) { this.vy = 4.2; this.onGround = false; }
        this.vy -= 9.81 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= gy) { this.pos.y = gy; this.vy = 0; if (!this.onGround) G.sound.noise(0.08, 400, 0.12); this.onGround = true; }
        const moving = Math.hypot(this.vel.x, this.vel.z) > 0.5 && this.onGround; this.bob += dt * (moving ? (sprint ? 11 : 8) : 0);
        if (moving && Math.floor(this.bob / Math.PI) !== this.step) { this.step = Math.floor(this.bob / Math.PI); G.sound.noise(0.05, 900 + Math.random() * 300, 0.05); }
        cam.position.set(this.pos.x, this.pos.y + 1.65 + this.stufe + this.aufzug.ruck + (G.settings.bob ? Math.sin(this.bob) * 0.035 : 0), this.pos.z);
        this.bewohnerBewegen(dt, cam.position);
        // Roboter, Holo-Erde, Schiffe
        for (const [id, rb] of Object.entries(this.robots)) { rb.update(dt, cam.position); const d = rb.group.position.distanceTo(this.pos); if (d < 4.8 && !this.greeted[id]) { this.greeted[id] = true; rb.talk(2.6); G.vendorHello(id); } }
        this.holoEarth.rotation.y += dt * 0.15; { const rr = raumBei(this.pos.x, this.pos.z, this.pos.y); for (const b of this.belebt) if (b.raum === rr) b.f(dt, G); }
        this.mapT = (this.mapT || 0) - dt; if (this.mapT <= 0) { this.mapT = 2; this.drawMap(); }
        // Was ist in der Nähe?
        this.near = null; let best = 1e9;
        for (const it of this.inter) { const d = Math.hypot(this.pos.x - it.x, this.pos.z - it.z); if (d < it.r && d < best && it.label && Math.abs((it.y || 0) - this.pos.y) < 2.6) { best = d; this.near = it; } }
        this.liftUpdate(dt);
        { const st = G.state; if (!this.lift && st.shipAt === 'hangar' && st.shipPad && this.schiffMitte && this.draussen && this.draussen.pad === st.shipPad && Math.hypot(this.pos.x - this.schiffMitte.x, this.pos.z - this.schiffMitte.z) < this.schiffR + 3.2) {
            const name = G.shipDef(st.shipSel).name; this.near = { label: `In ${name} einsteigen und starten`, act: () => G.einsteigen && G.einsteigen() }; } }
        if (raumBei(this.pos.x, this.pos.z, this.pos.y) === 'schauraum') G.state.stat.showroom = (G.state.stat.showroom || 0) + (this.inShow ? 0 : 1), this.inShow = true; else this.inShow = false;
        { const h = G.bord.hinweisAussen(); if (h !== undefined) this.near = h; } G.bedienung.update(dt); G.bord.aussen(dt);
    }
    // Bewohner: laufen ihre Wege aus den Raumdaten (pendel = hin und zurück, runde = im Kreis, ein Punkt = stehen); warten, wenn der Spieler im Weg steht
    bewohnerBewegen(dt, cam) {
        for (const b of this.bewohner) {
            const rb = b.rb, n = b.weg.length; rb.update(dt, cam);
            if (n > 1) {
                if (b.warte > 0) b.warte -= dt;
                else { const [tx, tz] = b.weg[b.i], dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz), sp = (b.tempo || 1.2) * dt;
                    const px = this.pos.x - b.x, pz = this.pos.z - b.z, pd = Math.hypot(px, pz), vorn = d > 0 && (px * dx + pz * dz) / (d * (pd || 1)) > 0.3;
                    if (pd < 1.3 && vorn) { b.blockiert = (b.blockiert || 0) + dt; }                                     // Spieler steht im Weg: warten
                    else if (d <= sp) { b.x = tx; b.z = tz; b.strecke += d; b.blockiert = 0;
                        if (b.art === 'runde') b.i = (b.i + 1) % n; else { if (b.i + b.dir < 0 || b.i + b.dir >= n) b.dir *= -1; b.i += b.dir; }
                        if (b.pause && (b.i === 0 || b.i === n - 1 || b.art === 'runde')) b.warte = b.pause; }
                    else { b.x += dx / d * sp; b.z += dz / d * sp; b.strecke += sp; b.blockiert = 0;
                        const w = Math.atan2(dx, dz), dy = Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)); b.yaw += dy * Math.min(1, dt * 5); } } }
            rb.group.position.set(b.x, this.ground(b.x, b.z, b.etage), b.z); rb.group.rotation.y = b.yaw;
            if (!this.greeted['bew:' + b.id] && Math.hypot(this.pos.x - b.x, this.pos.z - b.z) < 3 && b.etage === this.etage) { this.greeted['bew:' + b.id] = true; rb.talk(2); }
        }
    }
    // ---- Teil 3 (T3-6): ASOP – Schiff auf ein Pad rufen (Lift fährt hoch), einlagern (Lift fährt runter), am Pad einsteigen ----
    schiffMass(id) { this.massCache = this.massCache || {}; if (this.massCache[id] == null || id === 'eigen') { const m = buildShip(id), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()); this.massCache[id] = Math.max(s.x, s.z); } return this.massCache[id]; }
    padPasst(pad, id) { if (pad === 'B1') return false; const P = PADS[pad]; return !!P && this.schiffMass(id) <= P.groesse * 1.15; }
    freiesPad(id, lieber = 'C2') { return [lieber, 'C2', 'C1', 'D1', 'A2', 'A1', 'B2', 'D2'].find(p => this.padPasst(p, id)) || 'C1'; }
    padLabel(pad = 'C2') { return `Schiffsterminal · Pad ${pad}`; }
    // Teil 8: eigenes Schiff auf ein Pad rufen. Steht noch eins oben, fährt es erst hinunter. Gibt true zurück, wenn es losgeht.
    rufen(id, pad) {
        const G = this.G, st = G.state; if (this.lift || !(st.ships || []).includes(id) || !this.padPasst(pad, id) || (st.shipSel === id && st.shipAt === 'hangar' && st.shipPad === pad)) { G.sound.deny(); return false; }
        const los = () => { if (st.shipAt !== 'hangar') { G.ui.radio(st.shipSel === id ? `Mach ich! Dein Schiff kommt gleich auf Pad ${pad} hoch.` : `${G.shipDef(st.shipSel).name} hole ich rein, ${G.shipDef(id).name} kommt auf Pad ${pad}.`, { n: 'Hank', job: 'Werft', id: 'hank' }); if (st.shipSel !== id && G.ladungAnBord()) G.flight.sell(true); G.flight.setShip(null); }
            else if (st.shipSel !== id && G.ladungAnBord()) G.flight.sell(true);
            st.shipSel = id; st.shipAt = 'hangar'; st.shipPos = null; st.shipPad = pad; this.liftStart(pad, true); G.save(); };
        if (st.shipAt === 'hangar' && st.shipPad) this.liftStart(st.shipPad, false, los); else los(); return true;
    }
    einlagern() { const st = this.G.state; if (this.lift || st.shipAt !== 'hangar' || !st.shipPad) { this.G.sound.deny(); return false; } this.liftStart(st.shipPad, false); return true; }
    // Knopf an einer Pad-Tür: öffnen oder schließen
    tuerSchalten(pad) {
        const G = this.G, t = PAD_TUEREN.find(q => q.pad === pad); if (!t) return; if (!(this.padOffen[pad] > 0)) { this.padOffen[pad] = TUER_OFFEN; G.sound.hiss && G.sound.hiss(0.9); return; }
        if (this.inPadTuer(t)) { G.ui.flash('Bitte aus der Tür treten'); G.sound.deny(); return; } this.padOffen[pad] = 0; G.sound.door();
    }
    inPadTuer(t) { return !this.etage && inTuer(t, this.pos.x, this.pos.z, 0.9, 1.7); }
    liftStart(pad, hoch, danach = null) { const G = this.G; this.lift = { pad, hoch, t: this.G.padleben ? -this.G.padleben.raeumen(pad) : 0, danach }; if (hoch) this.setHangarShip(G.state.shipSel, pad, true); if (G.sound.lift) G.sound.lift(4); else G.sound.noise(1.2, 180, 0.18); G.ui.flash(hoch ? `Pad ${pad}: Lift fährt hoch` : `Pad ${pad}: Schiff wird eingelagert`); }
    liftUpdate(dt) {
        const L = this.lift; if (!L) return; L.t += dt; const k = Math.max(0, Math.min(1, L.t / 4)), e = k * k * (3 - 2 * k), tief = -9;
        this.hangarShip.position.y = L.hoch ? tief * (1 - e) : tief * e; if (this.G.station && this.G.station.padSignal) this.G.station.padSignal(L.pad, k < 1);
        if (k < 1) return; const st = this.G.state; this.lift = null;
        if (L.hoch) this.setHangarShip(st.shipSel, L.pad); else { st.shipPad = null; this.setHangarShip(null); if (!L.danach) this.G.ui.flash('Eingelagert – rufen geht an jedem Schiffsterminal'); }
        this.G.save(); if (L.danach) L.danach();
    }
    // Ausrichtung eines Schiffs auf dem Pad: quer zum Steg (so ragt auch ein langes Schiff nie über den Steg)
    padGier(pad, id) { const L = LANDEPADS.find(x => x.id === pad), w = L.weg, n = w.length, P = PADS[pad]; return Math.atan2(-Math.sign(w[n - 1][0] - w[n - 2][0]), -Math.sign(w[n - 1][1] - w[n - 2][1])) + (this.langParken(pad, id) ? 0 : Math.PI / 2); }
    // Pads mit eigener Regel für lange Schiffe (länger als 40 m): längs zum Steg und verschoben (P.lang)
    langParken(pad, id) { const P = PADS[pad]; return !!(P && P.lang && id && this.schiffMass(id) > 40); }
    parkPunkt(pad, id) { const P = PADS[pad], v = this.langParken(pad, id) ? P.lang.versatz : [0, 0]; return [P.pos[0] + v[0], P.pos[1] + v[1]]; }
    // geparktes Schiff draußen fest machen (Kapseln längs im Rumpf, Stationskoordinaten außen)
    schiffAussen(bb, m) {
        if (!this.G.station) return; const s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), laengsX = Math.abs(Math.sin(m.rotation.y)) > 0.7, L = laengsX ? s.x : s.z, B = laengsX ? s.z : s.x, r = Math.max(0.8, s.y * 0.42), h = Math.max(0.1, L * 0.46 - r), q = Math.max(0, B * 0.4 - r);
        this.G.station.dynCaps = (q > 0.5 ? [-q, q] : [0]).map(o => { const P = k => new THREE.Vector3(...innenNachAussen(c.x + (laengsX ? k * h : o), c.y, c.z + (laengsX ? o : k * h))); return [P(-1), P(1), r]; });
    }
    // Schiff auf ein Pad stellen (pad: Kennung; unten: noch im Lift, ohne Kollision)
    setHangarShip(id, pad = this.G.state.shipPad || 'C2', unten = false) {
        this.hangarShip.clear(); this.koll.entfernen('schiff'); if (this.G.station) this.G.station.dynCaps = []; this.schiffMitte = null; this.parkSchiff = null; if (this.G.bord) this.G.bord._von = null; this.hangarShip.position.y = unten ? -9 : 0;
        if (id && pad) { const P = PADS[pad], m = buildShip(id), [px, pz] = this.parkPunkt(pad, id);
            m.position.set(px, 0.13, pz); m.rotation.y = this.padGier(pad, id); this.hangarShip.add(m); m.updateMatrixWorld(true); this.shipPad = { x: px, z: pz, r: P.groesse / 2, id: pad, gier: m.rotation.y };
            const bb = new THREE.Box3().setFromObject(m); this.schiffMitte = bb.getCenter(new THREE.Vector3()); this.schiffR = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
            if (!unten) this.parkSchiff = { id, x: px, z: pz, gier: m.rotation.y };                  // js/kern/laufkarte.js weiß, wo es im Weg steht
            if (!unten && !laufkarte('schiff_' + id)) this.koll.box(bb.min.x - 0.5, bb.min.z - 0.5, bb.max.x + 0.5, bb.max.z + 0.5, 'schiff'); if (!unten) this.schiffAussen(bb, m); this.padR = this.schiffR + 4; }
        else this.padR = 12;
        if (!unten) this.buildGrid();
    }
    lamp(c) { const m = c === 'rot' ? 0xef4444 : 0x4ade80; this.alLamp.material.emissive.setHex(m); this.alLamp2.material.emissive.setHex(m); }
    interact() { if (this.near) this.near.act(); }
    save() { return { x: Math.round(this.pos.x * 100) / 100, z: Math.round(this.pos.z * 100) / 100, y: Math.round(this.pos.y * 100) / 100, yaw: this.G.player.yaw, raum: raumBei(this.pos.x, this.pos.z, this.pos.y), plan: GRUNDRISS }; }
}
