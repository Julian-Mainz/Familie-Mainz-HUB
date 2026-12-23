// Astro räumt auf – Ausstattung und Leben in der Station: Wandverkleidung (Sockel, Leitstreifen, Pfeiler, Rohre, Gesimse),
// Deckenträger, Bodenmarkierungen, Schablonen-Beschriftung, Möbel und Geräte, dazu alles, was sich bewegt
// (Putzroboter, Wartungsdrohnen, Laufschrift, wechselnde Werbung, Staub im Licht, Kran, Dampf, Warnleuchten).
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr } from './gfx.js';
import { dotTexture } from './world.js';
import { SECTORS } from './data.js';
import { RAEUME, raumBei, vorlageBei, lage } from './daten/raeume.js';
import { material } from './kern/material.js';
import { uvEntzerren } from './kern/flaechen.js';
import { DEPOT, istGang, gangBauen, wandFlach, wandHoch, wandBetrieb, betriebDecke, wohnDecke, istSchleuse, schleuseBauen, atriumTore, istLounge, loungeBauen, sammler } from './depot.js';

// Raumstil aus den Raumdaten: Wandfarbe, Leitfarbe (Streifen, Lichter), Boden, Deckenfarbe
export const STYLE = Object.fromEntries(Object.entries(RAEUME).map(([id, r]) => [id, { wall: r.stil.wand, acc: r.stil.akzent, floor: r.stil.boden, ftile: r.stil.kachel, fcol: r.stil.bodenFarbe, ceil: r.stil.decke, wtex: r.stil.wandTextur, wton: r.stil.wandTon ?? 0xffffff, ctex: r.stil.deckeTextur }]));
const mit = was => Object.keys(RAEUME).filter(id => (RAEUME[id].ausstattung || {})[was]);
const PILLARS = mit('pfeiler'), PIPES = mit('rohre');
const OLISAR = id => RAEUME[id] && RAEUME[id].stil.look === 'olisar';   // Teil 3 (T3-7): neuer Innen-Look
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Würfel mit Weltkoordinaten als Texturkoordinaten (Kacheln laufen über Stöße hinweg weiter)
export function wboxGeo(w, h, d, x, y, z, tile = 4) {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        if (nx > 0.5) u.setXY(i, Z / tile, Y / tile); else if (ny > 0.5) u.setXY(i, X / tile, Z / tile); else u.setXY(i, X / tile, Y / tile); }
    return g;
}
// Zusammenfassen vieler kleiner Teile je Material zu einem Körper (wenige Zeichenaufrufe)
class Batch {
    constructor() { this.m = new Map(); this.mat = new THREE.Matrix4(); this.welt = null; }
    put(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        if (x || y || z || rx || ry || rz) geo.applyMatrix4(this.mat.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
        // Teil 3: Teile aus Raumvorlagen an ihren Platz in der Station schieben (welt = Etagenhöhe für Teile, die schon in Stationskoordinaten liegen)
        if (this.welt != null) { if (this.welt) geo.translate(0, this.welt, 0); }
        else { geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(V(0, 0, 0)), rid = vorlageBei(c.x, c.z, 1.0);
            if (rid) { const L = lage(rid); if (!L) return; if (RAEUME[rid].neu) geo.translate(0, L.y0, 0); else geo.translate(L.dx, L.y0, L.dz); } }
        geo = geo.index ? geo.toNonIndexed() : geo; Object.keys(geo.attributes).forEach(a => { if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a); });
        if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(geo);
    }
    flush(scene) { for (const [mat, list] of this.m) { const g = uvEntzerren(mergeGeometries(list), mat); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.userData.welt = true; scene.add(o); } this.m.clear(); }
}
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.canvas = c; t.userData.draw = draw; return t; }
const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
const hex = c => '#' + c.toString(16).padStart(6, '0');

// ======================================================================================
export function dress(I, ROOMS) {
    const M = I.M, B = new Batch(), S = I.scene, block = (x0, z0, x1, z1) => I.koll.box(x0, z0, x1, z1);
    const keeps = I.keeps = I.keeps || [];                                 // Wandstellen ohne Pfeiler: [Achse, Linie, von, bis]
    const keep = (ax, at, a0, a1) => { const m = (a0 + a1) / 2, rid = ax === 'z' ? vorlageBei(m, at, 1.0) : vorlageBei(at, m, 1.0), L = rid && !RAEUME[rid].neu && lage(rid);   // Vorlage → Station
        if (L) { if (ax === 'z') { at += L.dz; a0 += L.dx; a1 += L.dx; } else { at += L.dx; a0 += L.dz; a1 += L.dz; } } keeps.push([ax, at, a0, a1]); };
    const mat = {};                                                          // zentrale Materialien (kern/material.js)
    for (const k of ['sockel', 'pfeiler', 'gesims', 'rohrG', 'rohr', 'traeger', 'weiss', 'blau', 'gelb', 'grau', 'samt', 'gold']) mat[k] = material(k);
    mat.rot = material('rotLack'); mat.dunkel = M.dunkel; mat.metall = M.metall;

    const acc = {}; const accMat = k => acc[k] || (acc[k] = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: STYLE[k].acc, emissiveIntensity: 0.9, roughness: 0.4 }));
    const glowMat = {}; const glow = k => glowMat[k] || (glowMat[k] = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: STYLE[k].acc, emissiveIntensity: 1.8 }));
    I.matsD = mat;

    // ---------- Geräte und Möbel zuerst (sie melden Wandstellen ohne Pfeiler an) ----------
    props(I, B, mat, block, keep); atrium(I, B, mat, block);
    if (I.einordnen) I.einordnen();                                          // Teil 3: Vorlagen an ihren Platz, bevor Wandstellen gesucht werden
    // Möbel und Schilder aus den Raumdaten, die an einer Wand stehen: dort keine Wandpfeiler (sonst stecken sie ineinander)
    S.updateMatrixWorld(true);
    S.traverse(o => { const u = o.userData; if (!(u.schild || (u.einrichtung && !['laufkran', 'bodentext'].includes(u.einrichtung.teil)))) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return;
        for (const g of I.segs) { if (g.y0 !== 0) continue; if (g.ax === 'x') { if (Math.min(Math.abs(b.min.x - g.at), Math.abs(b.max.x - g.at)) < 0.9 && b.max.z > g.a && b.min.z < g.b) keep('x', g.at, b.min.z - 0.35, b.max.z + 0.35); }
            else if (Math.min(Math.abs(b.min.z - g.at), Math.abs(b.max.z - g.at)) < 0.9 && b.max.x > g.a && b.min.x < g.b) keep('z', g.at, b.min.x - 0.35, b.max.x + 0.35); } });

    // ---------- Wandverkleidung je Wandstück und Raumseite ----------
    const voute = material('panzer'), lichtW = M.stripW, lichtK = M.strip, rahmen = material('rahmen'), depot = {};
    for (const g of I.segs) {
        B.welt = g.basis || 0;
        for (const [e, sd] of [[g.plus, 1], [g.minus, -1]]) {
            if (!e || RAEUME[e.k].kabine) continue; const k = e.k, h = ROOMS[k][4], face = g.at + sd * 0.15, len = g.b - g.a, mid = (g.a + g.b) / 2;
            if (DEPOT(k)) { if (!istGang(k)) { const K = depot[k] || (depot[k] = sammler(STYLE[k].acc, RAEUME[k].stil.licht === 'warm')); const frei = (u, halb = 0.45) => !keeps.some(([ax, at, a0, a1]) => ax === g.ax && Math.abs(at - g.at) < 0.6 && u + halb > a0 && u - halb < a1); if (RAEUME[k].stil.wandArt === 'betrieb') wandBetrieb(K, g, h, sd, frei); else if (h > 8) wandHoch(K, g, h, sd, frei); else wandFlach(K, g, h, sd, frei); } continue; }   // Teil 5: neuer Look (depot.js)
            const put = (m, along, off, y, w, hh, d, tile = 4) => { const c = face + sd * (off + d / 2); if (g.ax === 'x') B.put(m, wboxGeo(d, hh, w, c, y, along, tile)); else B.put(m, wboxGeo(w, hh, d, along, y, c, tile)); };
            if (OLISAR(k)) { const ind = RAEUME[k].stil.wandTextur === 'w-olisar-d';   // Betriebsräume: dunkle Paneele, statt Voute Gesims und Rohre
                olisarWand(B, g, k, h, sd, face, len, mid, put, { voute, rahmen, acc: accMat(k), licht: RAEUME[k].stil.licht === 'warm' ? lichtW : lichtK, ind, gesims: mat.gesims }, keeps);
                if (!(ind && PIPES.includes(k) && g.y0 === 0)) continue; }
            else if (g.y0 !== 0) continue;
            if (!OLISAR(k)) {
            put(mat.sockel, mid, 0, 0.525, len, 1.05, 0.05, 2);
            put(accMat(k), mid, 0, 1.12, len, 0.07, 0.035);
            put(mat.gesims, mid, 0, h - 0.16, len, 0.32, 0.14); }
            if (PIPES.includes(k)) {
                const cyl = (r, y, off, m) => { const c = face + sd * off, geo = new THREE.CylinderGeometry(r, r, len, 14, 1, true); if (g.ax === 'x') B.put(m, geo, c, y, mid, Math.PI / 2, 0, 0); else B.put(m, geo, mid, y, c, 0, 0, Math.PI / 2); };
                const y1 = h - (h > 5 ? 0.62 : 0.5), y2 = h - (h > 5 ? 0.92 : 0.72);
                cyl(0.07, y1, 0.24, mat.rohrG); cyl(0.1, y2, 0.36, mat.rohr);
                for (let t = g.a + 1; t < g.b - 0.5; t += 2) put(mat.traeger, t, 0, (y1 + y2) / 2, 0.06, 0.55, 0.5);
            }
            if (PILLARS.includes(k) && !OLISAR(k) && len >= 1.4) {
                const pos = [g.a + 0.35, g.b - 0.35], inner = Math.max(0, Math.round((len - 0.7) / 4.5) - 1);
                for (let i = 1; i <= inner; i++) pos.push(g.a + 0.35 + (len - 0.7) * i / (inner + 1));
                pos.forEach((p, i) => {
                    if (keeps.some(([ax, at, a0, a1]) => ax === g.ax && Math.abs(at - g.at) < 0.6 && p + 0.3 > a0 && p - 0.3 < a1)) return;
                    put(mat.pfeiler, p, 0, h / 2, 0.46, h, 0.17); put(mat.traeger, p, 0, 0.2, 0.56, 0.4, 0.22); put(mat.traeger, p, 0, h - 0.5, 0.56, 0.3, 0.22);
                    if (i % 2 === 0 || inner === 0) put(glow(k), p, 0.17, h / 2 + 0.3, 0.07, Math.max(1, h - 3.4), 0.02);
                });
            }
        }
    }
    B.welt = null;
    for (const [k, K] of Object.entries(depot)) { const r = RAEUME[k]; if (r.stil.wandArt === 'betrieb') betriebDecke(K, k); if (r.stil.eigeneDecke === 'platten') wohnDecke(K, k); if (istSchleuse(k)) schleuseBauen(I, K, k);
        // in die Gruppe des Raums (ferne Räume werden mit ausgeblendet); die Gruppe hat schon die Lage der Vorlage, also hier abziehen
        const o = K.koerper(), L = lage(k); if (!r.neu) o.position.set(-L.dx, 0, -L.dz); o.name = 'depot:' + k; o.userData.raumBau = k; S.add(o); }
    if (DEPOT('atrium')) atriumTore(I);
    Object.keys(ROOMS).filter(k => DEPOT(k) && istLounge(k)).forEach(k => loungeBauen(I, k));
    Object.keys(ROOMS).filter(k => DEPOT(k) && istGang(k)).forEach(k => gangBauen(I, k));
    if (I.einordnen) I.einordnen();
    // ---------- Deckenträger ----------
    for (const k of mit('traeger')) {
        const [x0, z0, x1, z1, h] = ROOMS[k];
        for (let z = z0 + 4; z < z1 - 1; z += 4) B.put(mat.traeger, wboxGeo(x1 - x0 - 0.3, 0.45, 0.32, (x0 + x1) / 2, h - 0.25, z));
        if (RAEUME[k].ausstattung.traeger === 'gitter') for (let x = x0 + 6; x < x1 - 1; x += 6) B.put(mat.traeger, wboxGeo(0.32, 0.3, z1 - z0 - 0.3, x, h - 0.6, (z0 + z1) / 2));
    }
    // Kabelrinne im Gang und in der Schleuse
    corridor(I, B, mat, block);
    B.flush(S);

    // ---------- Bodenmarkierungen ----------
    floorMarks(I, ROOMS);
    // ---------- Schablonen an den Wänden ----------
    [['x', -24, 1, 17.4, 'P-01'], ['x', -24, 1, 42.6, 'P-02'], ['x', 24, -1, 18.4, 'P-03'], ['x', 24, -1, 42.6, 'P-04'], ['z', 44, -1, -20.6, 'P-05'], ['z', 16, 1, -9.4, 'P-06'], ['z', 16, 1, 21.5, 'P-07'],
        ['x', 6, 1, -21, 'H-01'], ['x', 6, 1, 15, 'H-02'], ['z', -56, 1, 30, 'H-03'], ['z', 16, 1, 30, 'S-01'], ['z', 16, 1, 90, 'S-02'],
        ['x', -3, 1, 8.1, 'DRUCKSCHOTT 07'], ['x', 3, -1, 14.4, 'C-01'], ['x', -3, 1, 4.6, 'SCHLEUSE 1']].forEach(([ax, at, sd, along, text]) => stencil(I, ax, at, sd, along, 2.15, text));
}

// Teil 3 (T3-7): Wand im Olisar-Stil – Sockelleiste mit Leitfarbe, Voute (45°-Schräge an der Decke) mit Lichtband, Lichtlisenen alle ~6 m
function olisarWand(B, g, k, h, sd, face, len, mid, put, M, keeps) {
    const oben = g.H >= h - 0.01, unten = g.y0 === 0;
    if (oben && M.ind) put(M.gesims, mid, 0, h - 0.16, len, 0.32, 0.14);
    if (oben && len > 0.3 && !M.ind) {   // Voute: Platte schräg von der Wand (0,66 m unter der Decke) bis zur Decke (0,66 m vor der Wand), darunter ein Lichtband
        const s = 0.66, c = face + sd * s / 2, y = h - s / 2, geo = wboxGeo(g.ax === 'x' ? 0.05 : len, s * Math.SQRT2, g.ax === 'x' ? len : 0.05, 0, 0, 0, 2);
        if (g.ax === 'x') B.put(M.voute, geo, c, y, mid, 0, 0, -sd * Math.PI / 4); else B.put(M.voute, geo, mid, y, c, sd * Math.PI / 4, 0, 0);
        put(M.licht, mid, 0, h - s - 0.05, len, 0.06, 0.04); put(M.rahmen, mid, 0, h - s - 0.12, len, 0.08, 0.06);
    }
    if (!unten) return;
    put(M.rahmen, mid, 0, 0.16, len, 0.32, 0.06); put(M.acc, mid, 0.01, 0.345, len, 0.03, 0.04);   // Sockel und Leitfarbe
    if (len < 2.4 || !oben) return;                                                      // Lisenen nur auf Wandstücken über die ganze Raumhöhe
    const n = Math.max(1, Math.round(len / 6)), top = M.ind ? h - (PIPES.includes(k) ? 1.25 : 0.5) : h - 0.86;
    for (let i = 0; i < n; i++) { const p = g.a + len * (i + 0.5) / n;
        if (keeps.some(([ax, at, a0, a1]) => ax === g.ax && Math.abs(at - g.at) < 0.6 && p + 0.3 > a0 && p - 0.3 < a1)) continue;
        put(M.rahmen, p, 0, (0.36 + top) / 2, 0.42, top - 0.36, 0.07); put(M.licht, p, 0.07, (0.7 + top - 0.3) / 2, 0.06, top - 1.0, 0.02); }
}

// Schablonen-Schrift direkt auf der Wand
function stencil(I, ax, at, sd, along, y, text) {
    const w = 0.22 * text.length + 0.3, h = 0.42, t = canvasTex(Math.round(w * 200), Math.round(h * 200), (c, W, H) => {
        c.clearRect(0, 0, W, H); c.font = FONT(700, H * 0.78); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(30,34,40,.82)'; c.fillText(text, W / 2, H * 0.54);
        c.fillStyle = 'rgba(234,179,8,.85)'; c.fillRect(0, 0, H * 0.18, H); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
    const rid = ax === 'x' ? vorlageBei(at + sd * 0.5, along, 0) : vorlageBei(along, at + sd * 0.5, 0), c = at + sd * (rid && DEPOT(rid) ? 0.216 : 0.152); if (ax === 'x') { m.position.set(c, y, along); m.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; } else { m.position.set(along, y, c); m.rotation.y = sd > 0 ? 0 : Math.PI; }
    I.scene.add(m);
}

// Bodenmarkierungen als ein durchsichtiges Bild je Raum
function decal(I, x0, z0, x1, z1, ppm, draw) {
    const w = x1 - x0, d = z1 - z0, t = canvasTex(Math.min(4096, Math.round(w * ppm)), Math.min(4096, Math.round(d * ppm)), (c, W, H) => { c.clearRect(0, 0, W, H); draw(c, W / w, (x, z) => [(x - x0) * W / w, (z - z0) * H / d]); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); I.scene.add(m);
}
function label(c, s, [x, y], text, dir, size, color = 'rgba(226,232,240,.8)') {
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dir[0], -dir[1])); c.font = FONT(700, size * s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 0, 0); c.restore();
}
function arrow(c, s, [x, y], dir, len, color) {
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dir[0], -dir[1])); c.fillStyle = color; c.beginPath();
    const L = len * s, W = 0.28 * s; c.moveTo(0, -L / 2); c.lineTo(W * 1.6, -L / 2 + W * 2); c.lineTo(W * 0.5, -L / 2 + W * 2); c.lineTo(W * 0.5, L / 2); c.lineTo(-W * 0.5, L / 2); c.lineTo(-W * 0.5, -L / 2 + W * 2); c.lineTo(-W * 1.6, -L / 2 + W * 2); c.closePath(); c.fill(); c.restore();
}
function floorMarks(I, ROOMS) {
    const teal = 'rgba(45,212,191,.75)', yel = 'rgba(234,179,8,.85)', wht = 'rgba(226,232,240,.75)';
    // Promenade: Laufbereich, Kreis um die Holo-Erde, Wegweiser
    let [x0, z0, x1, z1] = ROOMS.atrium;
    decal(I, x0, z0, x1, z1, 48, (c, s, P) => {
        c.strokeStyle = 'rgba(226,232,240,.32)'; c.lineWidth = 0.08 * s; c.setLineDash([0.9 * s, 0.6 * s]);
        const a = P(x0 + 1.3, z0 + 1.3), b = P(x1 - 1.3, z1 - 1.3); c.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.setLineDash([]);
        c.strokeStyle = teal; c.lineWidth = 0.12 * s; const h = P(0, 30); c.beginPath(); c.arc(h[0], h[1], 7.8 * s, 0, Math.PI * 2); c.stroke(); c.lineWidth = 0.05 * s; c.beginPath(); c.arc(h[0], h[1], 8.2 * s, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = teal; c.lineWidth = 0.1 * s; c.beginPath(); let q = P(0, 16.4); c.moveTo(q[0], q[1]); q = P(0, 21.8); c.lineTo(q[0], q[1]); c.stroke();
        [[[-15, 22.4], [-1, 0], '◄ WERFT · WERKZEUG · SCHROTT-WAFFEN'], [[15, 30], [1, 0], 'WERTSTOFFHOF ►'], [[-14, 40.6], [0, 1], 'TREPPE'], [[-8.5, 40.6], [0, 1], 'AUFZUG'], [[0, 40.6], [0, 1], 'PADS A'], [[6, 19.6], [0, -1], 'PADS B']].forEach(([p, d, t]) => {
            const sp = P(p[0] + d[0] * -1.8, p[1] + d[1] * -1.8); if (t.length < 14) arrow(c, s, sp, d, 1.6, teal); label(c, s, P(...p), t, d, t.length > 14 ? 0.5 : t.length > 12 ? 0.4 : 0.62, wht); });
        label(c, s, P(0, 18.2), 'WERTSTOFFHOF DEPOT-01', [0, 1], 0.7, 'rgba(226,232,240,.5)');
    });
    // Hangar: Landefelder, gelbe Fahrlinien, Gefahrenstreifen am Kraftfeld
    [x0, z0, x1, z1] = ROOMS.hangar;
    decal(I, x0, z0, x1, z1, 40, (c, s, P) => {
        I.dronePads.forEach(([x, z], i) => { const p = P(x, z); c.strokeStyle = yel; c.lineWidth = 0.1 * s; c.strokeRect(p[0] - 1.9 * s, p[1] - 1.9 * s, 3.8 * s, 3.8 * s); label(c, s, P(x, z + 1.65), 'H-' + String(i + 1).padStart(2, '0'), [0, -1], 0.34, yel); });
        const L = P(48, -20); c.strokeStyle = 'rgba(74,222,128,.7)'; c.lineWidth = 0.25 * s; c.beginPath(); c.arc(L[0], L[1], 31 * s, 0, Math.PI * 2); c.stroke(); for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2; c.beginPath(); c.arc(L[0], L[1], 32 * s, a0, a0 + 0.2); c.stroke(); }
        label(c, s, P(48, 12.6), 'LANDEFELD L-1', [0, -1], 1.2, 'rgba(74,222,128,.8)');
        c.strokeStyle = yel; c.lineWidth = 0.14 * s; c.setLineDash([1.2 * s, 0.8 * s]); let a = P(17.2, 16), b = P(17.2, -55.5); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
        const f0 = P(78.4, -54), f1 = P(79.8, 14); c.save(); c.beginPath(); c.rect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]); c.clip(); for (let y = f0[1] - 100; y < f1[1]; y += 0.8 * s) { c.fillStyle = 'rgba(234,179,8,.85)'; c.beginPath(); c.moveTo(f0[0], y); c.lineTo(f1[0], y + 0.6 * s); c.lineTo(f1[0], y + 1.0 * s); c.lineTo(f0[0], y + 0.4 * s); c.fill(); } c.restore();
        label(c, s, P(76.5, -20), 'ACHTUNG · KRAFTFELD', [1, 0], 1.0, yel);
    });
    // Schleuse und Gang
    decal(I, -3, 0, 3, 16, 60, (c, s, P) => {
        c.save(); const a = P(-2.7, 0.3), b = P(2.7, 5.6); c.lineWidth = 0.22 * s; c.strokeStyle = yel; c.setLineDash([0.35 * s, 0.35 * s]); c.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.restore();
        label(c, s, P(0, 2.2), 'SCHLEUSE 1', [0, 1], 0.5, yel); label(c, s, P(0, 3.3), 'DRUCKAUSGLEICH ABWARTEN', [0, 1], 0.24, wht);
        c.strokeStyle = 'rgba(249,115,22,.85)'; c.lineWidth = 0.09 * s; [-1.6, 1.6].forEach(x => { const p = P(x, 6.4), q = P(x, 15.9); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); });
        for (let z = 7; z < 16; z += 1.5) for (const x of [-2.4, 2.4]) { const p = P(x, z); c.fillStyle = 'rgba(234,179,8,.8)'; c.save(); c.translate(p[0], p[1]); c.rotate(x > 0 ? 0.5 : -0.5); c.fillRect(-0.25 * s, -0.08 * s, 0.5 * s, 0.16 * s); c.restore(); }
        arrow(c, s, P(0, 9.5), [0, 1], 1.2, 'rgba(249,115,22,.8)'); arrow(c, s, P(-1.0, 13.6), [-1, 0], 0.9, 'rgba(249,115,22,.7)'); arrow(c, s, P(1.0, 13.6), [1, 0], 0.9, 'rgba(249,115,22,.7)');
        label(c, s, P(0, 14.8), 'ANZUG GESCHLOSSEN HALTEN', [0, 1], 0.32, 'rgba(249,115,22,.85)');
    });
}

// ======================================================================================
// Geräte, Möbel, Kleinkram
function props(I, B, mat, block, keep) {
    const S = I.scene, M = I.M;
    const mesh = (geo, m, x, y, z, ry = 0, parent = S) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
    const screenMat = (w, h, draw) => { const t = canvasTex(w, h, draw); return { t, m: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1, roughness: 0.6, metalness: 0 }) }; };
    const life = I.lifeObj = I.lifeObj || { screens: [], ads: [] };
    // --- Getränkeautomat „Schrottbar“ an der Südwand der Promenade ---
    { const x = -7, z = 16.15 + 0.42; B.put(mat.grau, new RoundedBoxGeometry(1.3, 2.3, 0.8, 3, 0.05), x, 1.15, z); keep('z', 16, x - 0.7, x + 0.7); block(x - 0.7, 16, x + 0.7, z + 0.45);
        const sc = screenMat(260, 420, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e293b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
            c.fillStyle = '#22d3ee'; c.font = FONT(700, 34); c.textAlign = 'center'; c.fillText('SCHROTTBAR', W / 2, 44); c.font = FONT(500, 17); c.fillStyle = '#94a3b8'; c.fillText('Kühles für Roboter', W / 2, 70);
            const cols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#e5e7eb']; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const xx = 30 + k * 72, yy = 96 + r * 64; c.fillStyle = '#0b1220'; c.fillRect(xx, yy, 60, 54); c.fillStyle = cols[(r * 3 + k) % 6]; c.fillRect(xx + 18, yy + 6, 24, 40); c.fillStyle = '#e2e8f0'; c.font = FONT(500, 11); c.fillText(['ÖL', 'KÜHLM.', 'STROM'][k] + ' ' + (r + 1), xx + 30, yy + 52); }
            c.fillStyle = '#facc15'; c.font = FONT(700, 20); c.fillText('3 ★', W / 2, H - 22); });
        mesh(new THREE.PlaneGeometry(1.08, 1.75), sc.m, x - 0.04, 1.35, z + 0.402); mesh(new THREE.BoxGeometry(0.16, 0.2, 0.04), M.strip, x + 0.48, 0.95, z + 0.41); }
    // --- Infosäule bei der Promenade ---
    { const x = 16.5, z = 18.6; B.put(mat.dunkel, new THREE.CylinderGeometry(0.22, 0.32, 1.1, 20), x, 0.55, z); B.put(mat.dunkel, new THREE.BoxGeometry(1.0, 0.7, 0.08), x, 1.35, z, -0.45); block(x - 0.5, z - 0.4, x + 0.5, z + 0.4);
        const sc = screenMat(320, 220, () => {}); const m = mesh(new THREE.PlaneGeometry(0.92, 0.62), sc.m, x, 1.355, z + 0.045); m.rotation.x = -0.45; life.kiosk = sc.t; drawKiosk(sc.t, I.G); }
    // --- Wertstofftonnen (Metall, Kabel, Rest) an der Südwand neben dem Automaten ---
    [[mat.blau, 'METALL'], [mat.gelb, 'KABEL'], [mat.grau, 'REST']].forEach(([m, t], i) => { const x = -11.2 + i * 0.62, z = 16.5;
        B.put(mat.dunkel, new THREE.CylinderGeometry(0.27, 0.24, 0.95, 18), x, 0.48, z); B.put(m, new THREE.CylinderGeometry(0.29, 0.29, 0.07, 18), x, 0.99, z);
        const lt = canvasTex(128, 64, (c, W, H) => { c.fillStyle = '#111827'; c.fillRect(0, 0, W, H); c.fillStyle = '#e5e7eb'; c.font = FONT(700, 22); c.textAlign = 'center'; c.fillText(t, W / 2, 40); });
        mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.6 }), x, 0.7, z + 0.265); });
    keep('z', 16, -11.6, -9.6); block(-11.55, 16.15, -9.6, 16.85);
    // --- Feuerlöscher-Kästen ---
    [['z', 16, 1, 3.5], ['x', 24, -1, 19.4], ['x', 6, 1, 4], ['z', 44, -1, 23.1], ['x', -24, 1, 43.2], ['z', 16, 1, 50]].forEach(([ax, at, sd, along]) => {
        const c = at + sd * (0.15 + 0.1); const g = new THREE.Group(); if (ax === 'x') { g.position.set(c, 1.55, along); g.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; } else { g.position.set(along, 1.55, c); g.rotation.y = sd > 0 ? 0 : Math.PI; } S.add(g);
        mesh(new THREE.BoxGeometry(0.42, 0.72, 0.2), mat.rot, 0, 0, 0, 0, g); mesh(new THREE.BoxGeometry(0.34, 0.5, 0.01), new THREE.MeshPhysicalMaterial({ color: 0xaac4dd, transparent: true, opacity: 0.25, roughness: 0.05 }), 0, 0.04, 0.105, 0, g);
        mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 14), mat.rot, 0, 0.0, 0.02, 0, g); mesh(new THREE.BoxGeometry(0.3, 0.08, 0.01), M.strip, 0, -0.29, 0.105, 0, g); keep(ax, at, along - 0.25, along + 0.25); });
    // --- Absperrpfosten mit Samtseil um die Schiffe ---
    for (const s of I.shipSpots || []) {
        let n, R, posts = [];
        if (s.r) { n = Math.round(s.r * 1.6); R = s.r + 0.6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; posts.push([s.x + Math.cos(a) * R, s.z + Math.sin(a) * R]); } }
        else { const hw = s.w / 2 + 0.6, hd = s.d / 2 + 0.6; for (let x = -hw; x < hw; x += 4) posts.push([s.x + x, s.z - hd]); for (let z = -hd; z < hd; z += 4) posts.push([s.x + hw, s.z + z]); for (let x = hw; x > -hw; x -= 4) posts.push([s.x + x, s.z + hd]); for (let z = hd; z > -hd; z -= 4) posts.push([s.x - hw, s.z + z]); n = posts.length; }
        posts.forEach(([x, z], i) => { if (i === 3) return; B.put(mat.gold, new THREE.CylinderGeometry(0.035, 0.05, 0.95, 10), x, 0.475, z); B.put(mat.gold, new THREE.SphereGeometry(0.06, 10, 8), x, 0.97, z); B.put(mat.dunkel, new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16), x, 0.02, z);
            const [x2, z2] = posts[(i + 1) % n]; if ((i + 1) % n === 3) return; const curve = new THREE.QuadraticBezierCurve3(V(x, 0.9, z), V((x + x2) / 2, 0.68, (z + z2) / 2), V(x2, 0.9, z2)); B.put(mat.samt, new THREE.TubeGeometry(curve, 8, 0.022, 6)); });
        if (s.r) I.koll.kreis(s.x, s.z, R + 0.1); else I.koll.box(s.x - s.w / 2 - 0.7, s.z - s.d / 2 - 0.7, s.x + s.w / 2 + 0.7, s.z + s.d / 2 + 0.7);
    }
    // --- Hangar: Treibstofftanks, Werkzeugwagen, Schlauch ---
    [12, 15.6].forEach(x => { const z = -50; B.put(mat.weiss, new THREE.CapsuleGeometry(0.75, 2.2, 8, 20), x, 1.05, z, Math.PI / 2); B.put(mat.gelb, new THREE.CylinderGeometry(0.77, 0.77, 0.2, 20), x, 1.05, z, Math.PI / 2);
        for (const dz of [-0.9, 0.9]) B.put(mat.traeger, new THREE.BoxGeometry(1.4, 0.35, 0.2), x, 0.18, z + dz); });
    block(11.1, -52, 16.5, -48);
    B.put(mat.rot, new RoundedBoxGeometry(1.2, 0.9, 0.7, 2, 0.04), 21.5, 0.75, 6.2); B.put(mat.dunkel, new THREE.BoxGeometry(1.25, 0.05, 0.75), 21.5, 1.22, 6.2); for (const [dx, dz] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) B.put(mat.dunkel, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), 21.5 + dx, 0.12, 6.2 + dz, 0, 0, Math.PI / 2);
    block(20.8, 5.75, 22.2, 6.65);
    B.put(mat.dunkel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(15.6, 0.6, -48.2), V(16, 0.06, -46.5), V(17.2, 0.06, -44), V(19.5, 0.06, -41.5), V(21.5, 0.15, -40)]), 40, 0.05, 8));
    // --- Gang: Spinde ---
    for (let i = 0; i < 3; i++) { const z = 9.4 + i * 0.62; B.put(mat.blau, new RoundedBoxGeometry(0.55, 2.1, 0.6, 2, 0.03), -2.52, 1.05, z); B.put(mat.metall, new THREE.BoxGeometry(0.02, 0.18, 0.04), -2.235, 1.2, z + 0.18); for (let k = 0; k < 4; k++) B.put(mat.dunkel, new THREE.BoxGeometry(0.01, 0.02, 0.3), -2.24, 1.75 + k * 0.05, z); }
    block(-2.85, 9.0, -2.2, 10.9);
    // --- Werners Werkzeugwand, Rumms' Warnschild ---
    {
        const wt = canvasTex(300, 200, (c, W, H) => { c.fillStyle = '#facc15'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; c.beginPath(); c.moveTo(W / 2, 20); c.lineTo(W / 2 + 60, 120); c.lineTo(W / 2 - 60, 120); c.closePath(); c.fill(); c.fillStyle = '#facc15'; c.font = FONT(700, 60); c.textAlign = 'center'; c.fillText('!', W / 2, 108);
            c.fillStyle = '#111'; c.font = FONT(700, 26); c.fillText('SPRENGSTOFF', W / 2, 155); c.font = FONT(500, 18); c.fillText('Abstand halten · Rauchen verboten', W / 2, 182); });
        mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.6 }), -33.83, 2.4, 40.9, Math.PI / 2); }
    // --- Werbetafeln (wechseln alle paar Sekunden) ---
    [[0, 6.2, 44 - 0.29, Math.PI, 'z', 44], [6.3, 6.4, 16 + 0.29, 0, 'z', 16], [-19.5, 6.2, 16 + 0.29, 0, 'z', 16]].forEach(([x, y, z, ry, ax, at], i) => {
        B.put(mat.dunkel, new THREE.BoxGeometry(5.2, 3, 0.06), x - Math.sin(ry) * 0.035, y, z - Math.cos(ry) * 0.035, 0, ry); keep(ax, at, x - 2.7, x + 2.7);
        const sc = screenMat(800, 448, () => {}); mesh(new THREE.PlaneGeometry(5, 2.8), sc.m, x, y, z, ry); life.ads.push({ t: sc.t, k: i, n: i }); drawAd(sc.t, i); });
}

// Gang und Schleuse: U-Rahmen, Kabelrinnen, Rohre, Terminals, Werkbank, Wandlampen
function corridor(I, B, mat, block) {
    const S = I.scene, M = I.M, h = 4.5;
    for (const z of [1.2, 4.8, 7.2, 9.0, 11.2, 13.4, 15.4]) {
        for (const sx of [-1, 1]) { B.put(mat.pfeiler, new THREE.BoxGeometry(0.3, h, 0.36), sx * 2.7, h / 2, z); B.put(mat.gelb, new THREE.BoxGeometry(0.31, 0.12, 0.37), sx * 2.7, 1.0, z);
            B.put(mat.pfeiler, new THREE.BoxGeometry(0.3, 1.1, 0.36), sx * 2.25, h - 0.42, z, 0, 0, sx * 0.785); block(sx > 0 ? 2.5 : -2.9, z - 0.2, sx > 0 ? 2.9 : -2.5, z + 0.2); }
        B.put(mat.pfeiler, new THREE.BoxGeometry(5.4, 0.3, 0.36), 0, h - 0.15, z);
    }
    // Decke: zwei Kabelrinnen, gelbe und rote Rohre, Lüftungsgitter
    for (const sx of [-1, 1]) { B.put(mat.traeger, wboxGeo(0.7, 0.08, 15.6, sx * 1.15, 4.05, 8)); for (let i = 0; i < 3; i++) B.put(i === 1 ? mat.rot : mat.grau, new THREE.CylinderGeometry(0.04, 0.04, 15.6, 8), sx * (0.95 + i * 0.18), 4.13, 8, Math.PI / 2);
        B.put(mat.rohrG, new THREE.CylinderGeometry(0.13, 0.13, 15.6, 14), sx * 2.3, 3.75, 8, Math.PI / 2); for (let z = 0.6; z < 16; z += 1.8) B.put(mat.traeger, new THREE.BoxGeometry(0.4, 0.06, 0.08), sx * 2.3, 3.62, z); }
    for (let z = 2; z < 16; z += 4) B.put(mat.dunkel, wboxGeo(1.2, 0.04, 0.8, 0, 4.47, z));
    // Wandlampen (schräg oben, warm)
    const lm = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffe2b0, emissiveIntensity: 2.4 });
    for (const [x, z] of [[2.55, 8.1], [2.55, 12.3], [-2.55, 12.3]]) { B.put(mat.dunkel, new THREE.BoxGeometry(0.2, 0.2, 1.3), x, 3.1, z, 0, 0, x > 0 ? 0.6 : -0.6); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), lm); l.rotation.x = Math.PI / 2; l.position.set(x - Math.sign(x) * 0.1, 3.0, z); S.add(l); }
    // Terminal mit Status, Notfallkasten, Werkbank mit Regal
    const scr = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w * 400); c.height = Math.round(h * 400); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1 }); };
    B.put(mat.dunkel, new THREE.BoxGeometry(0.12, 1.0, 1.4), -2.79, 1.75, 12.3);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.85), scr(1.25, 0.85, (c, W, H) => { c.fillStyle = '#1a0e02'; c.fillRect(0, 0, W, H); c.fillStyle = '#f59e0b'; c.font = '700 54px Bahnschrift, Arial'; c.fillText('SCHLEUSE 1', 26, 70); c.font = '500 34px Bahnschrift, Arial'; c.fillStyle = '#fde68a';
        ['Druck innen   101,3 kPa', 'Druck außen     0,0 kPa', 'Dichtung        OK', 'Zyklus          bereit'].forEach((t, i) => c.fillText(t, 26, 130 + i * 48)); }));
    st.position.set(-2.72, 1.75, 12.3); st.rotation.y = Math.PI / 2; S.add(st); B.put(mat.dunkel, new THREE.BoxGeometry(0.3, 0.12, 1.1), -2.65, 1.18, 12.3);
    B.put(mat.rot, new THREE.BoxGeometry(0.12, 0.6, 0.45), -2.79, 1.6, 14.4);
    B.put(mat.blau, new RoundedBoxGeometry(0.7, 0.95, 1.8, 2, 0.04), 2.45, 0.48, 10.1); B.put(mat.metall, new THREE.BoxGeometry(0.75, 0.05, 1.85), 2.45, 0.98, 10.1); block(2.05, 9.1, 2.9, 11.1);
    for (let k = 0; k < 3; k++) B.put(mat.metall, new THREE.BoxGeometry(0.45, 0.04, 1.6), 2.6, 1.6 + k * 0.55, 10.1); B.put(mat.dunkel, new THREE.BoxGeometry(0.05, 1.7, 1.6), 2.83, 2.1, 10.1);
    for (let k = 0; k < 5; k++) B.put([mat.rot, mat.gelb, mat.blau, mat.grau, mat.orange || mat.gelb][k], new THREE.BoxGeometry(0.25, 0.22, 0.25), 2.6, 1.74 + (k % 2) * 0.55, 9.6 + k * 0.25);
    // hängende Statusanzeige
    B.put(mat.dunkel, new THREE.BoxGeometry(2.4, 0.55, 0.14), 0, 3.6, 10.2); for (const sx of [-1, 1]) B.put(mat.metall, new THREE.CylinderGeometry(0.015, 0.015, 0.6, 5), sx * 1.0, 4.17, 10.2);
    for (const [z, ry] of [[10.28, 0], [10.12, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.46), scr(2.3, 0.46, (c, W, H) => { c.fillStyle = '#120a02'; c.fillRect(0, 0, W, H); c.fillStyle = '#f59e0b'; c.font = '700 64px Bahnschrift, Arial'; c.fillText(ry ? '◄ SCHLEUSE 1 · DRUCK OK' : 'ATRIUM ► · LÄDEN · AUFZUG', 24, 112); }));
        m.position.set(0, 3.6, z); m.rotation.y = ry; S.add(m); }
}
// Atrium: Galerie mit Geländer, Kisten, Wagen
function atrium(I, B, mat, block) {
    const y = 9.2, D = 2.8, rail = (a, b) => { const A = V(...a), Bv = V(...b), L = A.distanceTo(Bv), n = Math.max(1, Math.round(L / 1.6));
        for (let i = 0; i <= n; i++) { const p = A.clone().lerp(Bv, i / n); B.put(mat.metall, new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), p.x, y + 0.55, p.z); }
        for (const yy of [0.55, 1.08]) { const g = new THREE.CylinderGeometry(0.03, 0.03, L, 6); g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5).setY(y + yy), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1))); B.put(yy > 1 ? mat.gelb : mat.metall, g); } };
    const lm = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff1da, emissiveIntensity: 2 });
    const slab = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0; B.put(I.matsGitter || (I.matsGitter = pbr('gitter', { color: 0xb8bec6 })), wboxGeo(w, 0.12, d, (x0 + x1) / 2, y, (z0 + z1) / 2, 1)); B.put(mat.traeger, wboxGeo(w, 0.35, d, (x0 + x1) / 2, y - 0.25, (z0 + z1) / 2));
        const lmesh = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w - 1 : 0.12, 0.04, w > d ? 0.12 : d - 1), lm); lmesh.position.set((x0 + x1) / 2, y - 0.44, (z0 + z1) / 2); I.scene.add(lmesh); };
    slab(-23.85, 44 - 0.15 - D, 23.85, 43.85); slab(-23.85, 16.15, -23.85 + D, 44 - 0.15 - D); slab(23.85 - D, 16.15, 23.85, 44 - 0.15 - D);
    rail([-23.85 + D, y, 16.4], [-23.85 + D, y, 44 - 0.15 - D]); rail([-23.85 + D, y, 44 - 0.15 - D], [23.85 - D, y, 44 - 0.15 - D]); rail([23.85 - D, y, 44 - 0.15 - D], [23.85 - D, y, 16.4]);
    // Konsolen unter der Galerie
    for (let x = -20; x <= 20; x += 8) B.put(mat.traeger, new THREE.BoxGeometry(0.2, 0.2, 2.6), x, y - 1.0, 44 - 1.6, -0.55, 0, 0);
    for (let z = 20; z <= 40; z += 8) for (const sx of [-1, 1]) B.put(mat.traeger, new THREE.BoxGeometry(2.6, 0.2, 0.2), sx * (24 - 1.6), y - 1.0, z, 0, 0, sx * 0.55);
    // Frachtkisten (Ecke Süd-Ost) und Transportwagen (Ecke Nord-West)
    [[21.4, 17.2, 0], [22.6, 17.2, 0], [21.4, 18.4, 0], [22.0, 17.6, 1]].forEach(([x, z, l]) => B.put(l ? mat.orange || mat.gelb : mat.grau, new RoundedBoxGeometry(1.1, 0.95, 1.1, 2, 0.05), x, 0.48 + l * 0.95, z)); block(20.8, 16.5, 23.2, 19.1);
    B.put(mat.gelb, new RoundedBoxGeometry(1.4, 0.35, 2.2, 2, 0.05), -21.6, 0.42, 42.2); for (const [dx, dz] of [[-0.55, -0.8], [0.55, -0.8], [-0.55, 0.8], [0.55, 0.8]]) B.put(mat.dunkel, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), -21.6 + dx, 0.15, 42.2 + dz, 0, 0, Math.PI / 2);
    B.put(mat.grau, new RoundedBoxGeometry(1.1, 0.8, 1.6, 2, 0.05), -21.6, 1.0, 42.1); B.put(mat.blau, new RoundedBoxGeometry(0.9, 0.5, 0.9, 2, 0.05), -21.6, 1.65, 42.3); block(-22.4, 40.9, -20.8, 43.4);
}

// Werbung: wechselnde Motive
const ADS = [
    [['SAUGI 3000', 110, 0.32], ['Jetzt mit 25 % mehr Saugkraft.', 46, 0.55], ['Bei Werner – links vorne.', 40, 0.8], ['#7c2d12', '#ea580c'], '#fff7ed'],
    [['KEHRFIX K1', 110, 0.32], ['Nie wieder Rucksack.', 46, 0.55], ['Bei Luxx – Aufzug, Deck −3.', 40, 0.8], ['#1e1b4b', '#6d28d9'], '#ede9fe'],
    [['RUMMS!', 130, 0.36], ['Wracks zerlegen wie ein Profi.', 46, 0.6], ['Schrottbrecher – links hinten.', 40, 0.82], ['#450a0a', '#b91c1c'], '#fee2e2'],
    [['SCHROTTBAR', 100, 0.32], ['Öl, Kühlmittel, frischer Strom.', 46, 0.55], ['Gleich hier an der Südwand.', 40, 0.8], ['#083344', '#0e7490'], '#ecfeff'],
    [['HANK SAGT:', 90, 0.3], ['Mehr Drohnen = mehr Feierabend.', 44, 0.55], ['Drohnenbucht – an der Südwand.', 40, 0.8], ['#052e16', '#15803d'], '#f0fdf4'],
    [['DEPOT-01', 120, 0.34], ['Gemeinsam für einen sauberen Himmel.', 42, 0.58], ['Ihre Leitstelle · Kowalski', 38, 0.82], ['#0f172a', '#1d4ed8'], '#e0e7ff'],
];
function drawAd(t, n) {
    const c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height, a = ADS[n % ADS.length];
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, a[3][0]); g.addColorStop(1, a[3][1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.12; x.fillStyle = '#fff'; for (let i = -H; i < W; i += 60) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H * 0.6, 0); x.lineTo(i + H * 0.6 + 22, 0); x.lineTo(i + 22, H); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = a[4]; x.textAlign = 'left'; [a[0], a[1], a[2]].forEach(([s, sz, yy]) => { x.font = FONT(700, sz); x.fillText(s, 40, H * yy); });
    t.needsUpdate = true;
}
function drawKiosk(t, G) {
    const c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#04121a'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2dd4bf'; x.font = FONT(700, 24); x.fillText('WILLKOMMEN AUF DEPOT-01', 14, 34); x.fillStyle = '#94a3b8'; x.font = FONT(500, 15);
    ['◄ Werner, Rumms (Westseite)', '► Luxx · Schiffe (Ostseite)', '▲ Leitstelle, Aussichtsdeck', '▼ Quartier, Pads, Schleuse'].forEach((s, i) => x.fillText(s, 14, 68 + i * 26));
    const st = G && G.state; if (st) { x.fillStyle = '#facc15'; x.font = FONT(700, 18); x.fillText(`Orbit gereinigt: ${(st.total / 10000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} %`, 14, 196); }
    t.needsUpdate = true;
}

// ======================================================================================
// Bewegte Dinge
export class Life {
    constructor(I) {
        this.I = I; this.t = 0; const S = I.scene, M = I.M, L = I.lifeObj; this.L = L; this.adT = 9; this.scrT = 0; this.kioskT = 0;
        const mat = I.matsD;
        // Putzroboter „Putzi“
        const p = this.putzi = new THREE.Group(); S.add(p);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.32, 28), mat.gelb); body.position.y = 0.22; p.add(body);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.grau); top.position.y = 0.38; p.add(top);
        this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xf97316, emissiveIntensity: 4 })); this.beacon.position.y = 0.7; p.add(this.beacon);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32), mat.metall); pole.position.y = 0.53; p.add(pole);
        this.brushes = [-0.28, 0.28].map(x => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), mat.blau); b.position.set(x, 0.04, 0.32); p.add(b); return b; });
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x67e8f9, emissiveIntensity: 3 })); eye.position.set(0, 0.3, 0.41); p.add(eye);
        this.path = [V(-13.5, 0, 21), V(13.5, 0, 21), V(13.5, 0, 39.5), V(-13.5, 0, 39.5)]; this.pi = 1; p.position.copy(this.path[0]);
        // Wartungsdrohnen
        this.drones = [[0, 11.3, 30, 15, 9, 0.11, 0.17], [6, 8.2, 34, 10, 6, 0.14, 0.09], [24, 8, -6, 10, 14, 0.1, 0.15], [42, 8, 33, 12, 12, 0.08, 0.12]].map(([cx, cy, cz, ax, az, fa, fb], i) => {
            const g = new THREE.Group(); g.userData.raum = vorlageBei(cx, cz, 0) || 'atrium'; S.add(g); g.add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.16, 0.5, 2, 0.05), mat.weiss));   // Teil 3: Raum fest, sonst landet die Drohne in der falschen Raumgruppe
            for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 20), mat.dunkel); r.rotation.x = Math.PI / 2; r.position.set(dx, 0.04, dz); g.add(r); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.45), mat.dunkel); arm.position.set(dx / 2, 0.02, dz / 2); arm.lookAt(dx, 0.02, dz); g.add(arm); }
            const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: i % 2 ? 0xef4444 : 0x22c55e, emissiveIntensity: 4 })); l.position.y = -0.1; g.add(l);
            return { g, l, cx, cy, cz, ax, az, fa, fb, ph: i * 1.7 };
        });
        // Laufschrift-Ring über der Holo-Erde
        const rc = canvasTex(2048, 64, () => {}); rc.wrapS = THREE.RepeatWrapping; this.ringTex = rc;
        this.ring = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.55, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: rc, emissiveIntensity: 1.2, side: THREE.DoubleSide, transparent: true, alphaMap: null }));
        this.ring.position.set(0, 9.6, 30); S.add(this.ring);
        const rb = new THREE.Mesh(new THREE.CylinderGeometry(4.36, 4.36, 0.7, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.4, side: THREE.BackSide })); rb.position.copy(this.ring.position); S.add(rb);
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4, c = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.1, 6), mat.metall); c.position.set(Math.cos(a) * 4.3, 11.45, 30 + Math.sin(a) * 4.3); S.add(c); }
        this.drawRing();
        // Holo-Erde: Umlaufbahnen mit kleinen Satelliten, Abtastring
        const hg = this.holoRings = new THREE.Group(); hg.position.set(0, 5.1, 30); S.add(hg);
        const hm = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
        this.orbits = [[2.8, 0.4, 0.6], [3.2, -0.5, 0.4], [2.6, 1.2, 0.9]].map(([r, tilt, sp]) => { const o = new THREE.Group(); o.rotation.set(tilt, 0, tilt * 0.6); hg.add(o); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 4, 96), hm); ring.rotation.x = Math.PI / 2; o.add(ring);
            const sat = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfde68a })); sat.position.x = r; const pv = new THREE.Group(); pv.add(sat); o.add(pv); return { pv, sp }; });
        this.scan = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.012, 4, 96), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); this.scan.rotation.x = Math.PI / 2; hg.add(this.scan);
        // Staub im Licht (Promenade und Schauraum)
        const N = 700, pos = new Float32Array(N * 3), seed = new Float32Array(N);
        for (let i = 0; i < N; i++) { const inS = false; /* Teil 3: Staub nur noch im Atrium */ pos.set(inS ? [25 + Math.random() * 36, 0.5 + Math.random() * 10, 17 + Math.random() * 34] : [-23 + Math.random() * 46, 0.4 + Math.random() * 12, 16.5 + Math.random() * 27], i * 3); seed[i] = Math.random() * 100; }
        const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
        this.dustU = { t: { value: 0 }, map: { value: dotTexture(0.6) } };
        this.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: this.dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: 'attribute float seed; uniform float t; varying float vA; void main(){ vec3 p = position + vec3(sin(t*.11+seed)*.6, sin(t*.07+seed*1.3)*.4, cos(t*.09+seed*.7)*.6); vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 26. / -mv.z; vA = .25 + .25*sin(t*.5+seed); gl_Position = projectionMatrix*mv; }',
            fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(vec3(1., .97, .9)*a*vA*.5, a*vA*.5); }' }));
        this.dust.frustumCulled = false; S.add(this.dust);
        // Flackernde Lampe im Gang
        this.flick = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 1.6), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff1da, emissiveIntensity: 2.4 })); this.flick.position.set(0.9, 4.42, 12); S.add(this.flick);
        // Hangar: Kran mit Laufkatze, Dampf aus dem Bodengitter, Lauflichter an den Landefeldern
        this.padLamps = I.dronePads.map(([x, z]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x4ade80, emissiveIntensity: 0 })); l.position.set(x + 1.9, 0.07, z + 1.9); S.add(l); return l; });
        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.8), pbr('gitter', { color: 0x9aa3ad })); vent.position.set(17.2, 0.02, 13); S.add(vent);
        this.steam = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.9), color: 0xdfe6ee, transparent: true, depthWrite: false, opacity: 0 })); S.add(s); return { s, t: i / 14 * 3 }; });
        // Warnleuchten in der Schleuse
        this.beacons = [[-2.75, 3.9, 1.2], [2.75, 3.9, 4.8]].map(([x, y, z]) => { const g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
            g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 14), mat.dunkel)); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a1a05, emissive: 0xf97316, emissiveIntensity: 0.3, transparent: true, opacity: 0.85 })); dome.position.y = 0.06; g.add(dome);
            const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.2), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); fl.position.y = 0.12; g.add(fl); return { g, dome, fl }; });
        this.alLight = new THREE.PointLight(0xf97316, 0, 9, 1.6); this.alLight.position.set(0, 3.6, 3); S.add(this.alLight);
    }
    drawRing() {
        const t = this.ringTex, c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height, st = this.I.G.state;
        x.fillStyle = '#020617'; x.fillRect(0, 0, W, H);
        const items = st ? [`ORBIT GEREINIGT ${(st.total / 10000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} %`, `${Math.floor(st.total).toLocaleString('de-DE')} TEILE`, `DROHNEN IM EINSATZ: ${st.up.drones}`,
            `SCHROTTFELD: ${SECTORS.map((s, i) => `${s.name.toUpperCase()} ${100 - Math.floor((st.sec[i].done || 0) / s.count * 100)} %`).join(' · ')}`, `STERNSPLITTER: ${st.found.length} / 8`, 'RUMMS: LADUNGEN IM ANGEBOT', 'SCHROTTBAR AN DER SÜDWAND', 'BITTE NICHT AUF DIE HOLO-ERDE KLETTERN'] : ['WERTSTOFFHOF DEPOT-01'];
        x.font = FONT(700, 40); x.textBaseline = 'middle'; let px = 20; let i = 0;
        while (px < W) { const s = items[i++ % items.length]; x.fillStyle = i % 2 ? '#5eead4' : '#fde68a'; x.fillText(s, px, H / 2 + 2); px += x.measureText(s).width + 30; x.fillStyle = '#f97316'; x.fillText('◆', px, H / 2); px += 60; }
        // LED-Raster
        x.fillStyle = 'rgba(0,0,0,.35)'; for (let yy = 0; yy < H; yy += 4) x.fillRect(0, yy, W, 1);
        t.needsUpdate = true;
    }
    drawScreen(s, t) {
        const c = s.t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#020617'; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(96,165,250,.2)'; x.lineWidth = 1; for (let i = 0; i < W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
        if (s.kind === 'welle') { ['#60a5fa', '#22d3ee', '#a78bfa'].forEach((col, k) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= W; i += 4) { const y = H * (0.3 + k * 0.2) + Math.sin(i * 0.05 + t * (2 + k) + s.seed) * 12 * Math.sin(t * 0.7 + k); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); }); }
        else { const cx = W / 2, cy = H / 2, r = H * 0.42; x.strokeStyle = '#22c55e'; x.lineWidth = 1.5; [1, 0.66, 0.33].forEach(f => { x.beginPath(); x.arc(cx, cy, r * f, 0, 7); x.stroke(); });
            const a = t * 1.6 + s.seed; x.strokeStyle = '#4ade80'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke();
            x.fillStyle = '#facc15'; for (let k = 0; k < 6; k++) { const b = s.seed * 3 + k * 1.1, d = r * (0.3 + (k % 3) * 0.22); x.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.cos(a - b)); x.fillRect(cx + Math.cos(b) * d - 3, cy + Math.sin(b) * d - 3, 6, 6); } x.globalAlpha = 1; }
        x.fillStyle = '#94a3b8'; x.font = FONT(500, 14); x.fillText(s.kind === 'welle' ? 'FUNK · SCHROTTFELD' : 'RADAR · NAHBEREICH', 8, 18);
        s.t.needsUpdate = true;
    }
    update(dt) {
        const I = this.I, t = this.t += dt;
        // Putzi fährt seine Runde und weicht Astro aus
        const p = this.putzi, to = this.path[this.pi], d = to.clone().sub(p.position); d.y = 0; const L = d.length();
        const og = p.parent || p, px = p.position.x + (og !== p ? og.position.x : 0), pz = p.position.z + (og !== p ? og.position.z : 0), gleich = !I.etage;   // Teil 3: Putzi hängt in der Raumgruppe (Vorlage + Versatz)
        const near = gleich && Math.hypot(I.pos.x - px, I.pos.z - pz) < 1.3;
        if (L < 0.1) this.pi = (this.pi + 1) % this.path.length; else if (!near) { const want = Math.atan2(d.x, d.z); let dr = want - p.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); p.rotation.y += Math.max(-dt * 1.5, Math.min(dt * 1.5, dr)); if (Math.abs(dr) < 0.4) p.position.addScaledVector(d.normalize(), Math.min(L, dt * 0.9)); }
        this.brushes.forEach((b, i) => b.rotation.y += dt * (near ? 0 : 14) * (i ? 1 : -1)); this.beacon.material.emissiveIntensity = (t % 1) < 0.15 ? 6 : 0.4;
        if (near && !this.hupT) { this.hupT = 2.5; I.G.sound && I.G.sound.tone(880, 0.08, 'square', 0.04, 1, 0); setTimeout(() => I.G.sound && I.G.sound.tone(660, 0.1, 'square', 0.04, 1, 0), 110); }
        this.hupT = Math.max(0, (this.hupT || 0) - dt); if (this.hupT === 0) this.hupT = undefined;
        const pd = gleich ? Math.hypot(I.pos.x - px, I.pos.z - pz) : 9; if (pd < 0.75 && pd > 1e-3) { const k = (0.75 - pd) / pd; const nx = I.pos.x + (I.pos.x - px) * k, nz = I.pos.z + (I.pos.z - pz) * k; if (I.free(nx, nz, 0)) { I.pos.x = nx; I.pos.z = nz; } }
        // Drohnen
        for (const dr of this.drones) { const a = t * dr.fa + dr.ph, b = t * dr.fb + dr.ph; const nx = dr.cx + Math.sin(a) * dr.ax, nz = dr.cz + Math.sin(b) * dr.az, ny = dr.cy + Math.sin(t * 0.5 + dr.ph) * 0.4;
            const dx = nx - dr.g.position.x, dz = nz - dr.g.position.z; dr.g.position.set(nx, ny, nz); if (dx * dx + dz * dz > 1e-8) dr.g.rotation.set(dz * 3, Math.atan2(dx, dz), -dx * 3); dr.l.material.emissiveIntensity = (t * 2 + dr.ph) % 1 < 0.12 ? 6 : 0.3; }
        // Ring, Holo, Staub
        this.ring.rotation.y -= dt * 0.12; this.orbits.forEach(o => o.pv.rotation.y += dt * o.sp); this.scan.position.y = Math.sin(t * 0.8) * 2; this.scan.scale.setScalar(Math.sqrt(Math.max(0.02, 1 - (this.scan.position.y / 2.25) ** 2)));
        this.dustU.t.value = t;
        if ((this.ringT = (this.ringT || 0) - dt) <= 0) { this.ringT = 12; this.drawRing(); }
        // Werbung wechseln, Bildschirme
        if ((this.adT -= dt) <= 0) { this.adT = 9; this.L.ads.forEach(a => { a.n += 3; drawAd(a.t, a.n); }); }
        if ((this.scrT -= dt) <= 0) { this.scrT = 0.12; const r = raumBei(I.pos.x, I.pos.z, I.pos.y), hier = this.L.screens.filter(s => s.raum === r);   // je Takt höchstens 6 Bildschirme neu malen
            for (let k = 0; k < Math.min(6, hier.length); k++) this.drawScreen(hier[(this.scrN = (this.scrN || 0) + 1) % hier.length], t); }
        if ((this.kioskT -= dt) <= 0) { this.kioskT = 5; if (this.L.kiosk) drawKiosk(this.L.kiosk, I.G); }
        // Flackern
        const fl = Math.sin(t * 37) + Math.sin(t * 13.3) > 1.3 || (t % 7) < 0.25; this.flick.material.emissiveIntensity = fl ? 0.2 : 2.4;
        // Hangar
        
        this.padLamps.forEach((l, i) => { l.material.emissiveIntensity = ((t * 4 - i) % this.padLamps.length + this.padLamps.length) % this.padLamps.length < 1 ? 5 : 0.4; });
        this.steam.forEach(o => { o.t += dt; const k = (o.t % 3) / 3; o.s.position.set(17.2 + Math.sin(o.t * 3 + k * 6) * 0.3 * k, 0.1 + k * 3.2, 13 + Math.cos(o.t * 2) * 0.25 * k); o.s.scale.setScalar(0.4 + k * 2.2); o.s.material.opacity = Math.sin(k * Math.PI) * 0.18; });
        // Schleuse: Warnleuchten drehen, solange sie arbeitet
        const busy = I.airlock && I.airlock.state !== 'idle';
        this.beacons.forEach((b, i) => { b.fl.rotation.y += dt * 9; b.fl.material.opacity = busy ? 0.9 : 0; b.dome.material.emissiveIntensity = busy ? 3 : 0.3; });
        this.alLight.intensity = busy ? 4 + Math.sin(t * 9) * 3 : 0;
    }
}
