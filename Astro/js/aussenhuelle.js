// Astro räumt auf – Außenhaut des Hauptzylinders (Teil 5, T5-1), eigener Entwurf von Depot-01: dunkle Grundschale, Querspanten, versetzte Hüllplatten,
// offene Leitungsgräben mit Lichtlinien, aufgemalte Scheinwerferkegel für die Nachtseite und das Sortierrad an der Ostseite.
// Winkel a in Grad ab Scheitel (0 = oben, 90 = Seite, 180 = unten), s = Seite (+1 Norden, −1 Süden). Alles sitzt nur dort, wo die Grundschale geschlossen ist.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { ZYLINDER as Z } from './daten/station.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
const P = (x, a, s, r) => V(x, Z.y + r * Math.cos(a * D), Z.z + s * r * Math.sin(a * D)), N = (a, s) => V(0, Math.cos(a * D), s * Math.sin(a * D));
export const SPANTEN = Array.from({ length: 11 }, (_, i) => -107 + i * 21.4);
export const PLATTE = 0.42, SPANT = 0.95;                                  // so hoch stehen Platten und Spanten über der Grundschale
export const RAD = { x: [109.35, 111.1], r: [20.2, 27.6] };              // Sortierrad: Dicke und Radien (Lounge D liegt mit Dachrand innen im freien Kreis, Ecke bei 19,7)
const FELD = [-20.1, 62.9, 46.2, 65];                                           // ruhiges Feld für den Schriftzug (Süden): x0, x1, a0, a1

// sammelt Dreiecke, jede Fläche mit eigener Normale
export class Flaechen {
    constructor() { this.p = []; this.n = []; this.u = []; }
    vier(a, b, c, d, na, nb = na, nc = na, nd = na) {
        const g = V(0, 0, 0).crossVectors(b.clone().sub(a), c.clone().sub(a)); const L = g.dot(na) < 0 ? [[a, na], [c, nc], [b, nb], [a, na], [d, nd], [c, nc]] : [[a, na], [b, nb], [c, nc], [a, na], [c, nc], [d, nd]];
        for (const [q, m] of L) { this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.u.push(q.x / 4, (q.y + q.z) / 4); }
    }
    // gewölbte Platte auf dem Zylinder: Grundfläche x0..x1, a0..a1, Oberseite bei r1, Fase f
    schale(x0, x1, a0, a1, s, r0, r1, f = 0.09) {
        f = Math.min(f, (a1 - a0) * D * r1 / 4, (x1 - x0) / 4);                       // schmale Leisten: Fase nie breiter als die Leiste, sonst klappt sie um
        const n = Math.max(1, Math.ceil((a1 - a0) / 3.2)), fa = f / r1 / D, X = V(1, 0, 0), M = V(-1, 0, 0), A = i => a0 + (a1 - a0) * i / n, I = i => Math.min(a1 - fa, Math.max(a0 + fa, A(i)));
        for (let i = 0; i < n; i++) { const p = A(i), q = A(i + 1), pi = I(i), qi = I(i + 1), np = N(p, s), nq = N(q, s);
            this.vier(P(x0 + f, pi, s, r1), P(x1 - f, pi, s, r1), P(x1 - f, qi, s, r1), P(x0 + f, qi, s, r1), np, np, nq, nq);
            for (const [xa, xi, m] of [[x0, x0 + f, M], [x1, x1 - f, X]]) this.vier(P(xa, p, s, r0), P(xi, pi, s, r1), P(xi, qi, s, r1), P(xa, q, s, r0), m); }
        for (const [a, i, w] of [[a0, a0 + fa, -90], [a1, a1 - fa, 90]]) this.vier(P(x0, a, s, r0), P(x1, a, s, r0), P(x1 - f, i, s, r1), P(x0 + f, i, s, r1), N(a + w, s));
    }
    // Ringstück auf einer Stirnseite: r0..r1, Winkel w0..w1 (0 = Norden, 90 = oben), von xi (Wand) bis xa (vorn)
    sektor(xi, xa, r0, r1, w0, w1) {
        const n = Math.max(1, Math.ceil((w1 - w0) / 7)), vorn = V(Math.sign(xa - xi), 0, 0), Q = (x, r, w) => V(x, Z.y + r * Math.sin(w * D), Z.z + r * Math.cos(w * D)), R = w => V(0, Math.sin(w * D), Math.cos(w * D));
        for (let i = 0; i < n; i++) { const a = w0 + (w1 - w0) * i / n, b = w0 + (w1 - w0) * (i + 1) / n; this.vier(Q(xa, r0, a), Q(xa, r1, a), Q(xa, r1, b), Q(xa, r0, b), vorn);
            this.vier(Q(xi, r1, a), Q(xa, r1, a), Q(xa, r1, b), Q(xi, r1, b), R(a), R(a), R(b), R(b)); this.vier(Q(xi, r0, a), Q(xa, r0, a), Q(xa, r0, b), Q(xi, r0, b), R(a).negate()); }
        for (const [w, d] of [[w0, -90], [w1, 90]]) this.vier(Q(xi, r0, w), Q(xi, r1, w), Q(xa, r1, w), Q(xa, r0, w), R(w + d));
    }
    geo() { const g = new THREE.BufferGeometry(); for (const [k, L, m] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(L, m)); return g; }
}

// offen(x0, x1, a0, a1, s): 0 = Grundschale überall zu, 1 = teilweise offen, 2 = ganz offen. put(material, geometrie) wie in station.js
export function zylinderHaut(put, lage, rnd) {
    const F = {}, f = k => F[k] || (F[k] = new Flaechen()), R = Z.r;
    // Platte setzen; liegt sie an einer Öffnung, in vier Stücke teilen und nur die geschlossenen nehmen
    const setze = (k, x0, x1, a0, a1, s, h, tiefe = 2) => { const z = lage(x0, x1, a0, a1, s); if (z === 2) return false; if (!z) { f(k).schale(x0, x1, a0, a1, s, R - 0.05, R + h); return true; }
        if (!tiefe || x1 - x0 < 1.6) return false; const xm = (x0 + x1) / 2, am = (a0 + a1) / 2; for (const [p, q, b, c] of [[x0, xm, a0, am], [xm, x1, a0, am], [x0, xm, am, a1], [xm, x1, am, a1]]) setze(k, p, q, b, c, s, h, tiefe - 1); return false; };
    const leiste = (k, x0, x1, a, s, breit, h) => { const w = breit / R / D / 2; for (let x = x0; x < x1 - 0.2; x += 3) setze(k, x, Math.min(x1, x + 3), a - w, a + w, s, h, 0); };
    const leitung = (k, x0, x1, a, s, r, h) => { for (let x = x0; x < x1 - 0.2; x += 3) { const e = Math.min(x1, x + 3); if (lage(x, e, a - 0.6, a + 0.6, s)) continue; const m = P((x + e) / 2, a, s, R + h); put(k, new THREE.CylinderGeometry(r, r, e - x, 8, 1, true).rotateZ(Math.PI / 2).translate(m.x, m.y, m.z)); } };
    const imFeld = (x0, x1, a0, a1, s) => s < 0 && x1 > FELD[0] && x0 < FELD[1] && a1 > FELD[2] && a0 < FELD[3];
    for (const s of [1, -1]) {
        // Querspanten mit Lampen und Klammern
        for (const x of SPANTEN) for (let a = 22; a < 179.9; a += 4) { const b = Math.min(180, a + 4); if (imFeld(x - 1.1, x + 1.1, a, b, s)) continue; if (!setze('spant', x - 1.1, x + 1.1, a, b, s, SPANT, 0)) continue;
            const n = Math.round((a - 22) / 4); if (n % 3 === 1) { f('anthrazit').schale(x - 0.62, x + 0.62, a + 0.9, a + 3.1, s, R + SPANT - 0.05, R + SPANT + 0.16); f(n % 2 ? 'weisslicht' : 'bernstein').schale(x - 0.4, x + 0.4, a + 1.85, a + 2.15, s, R + SPANT, R + SPANT + 0.2, 0.02); } }
        // Bänder [von, bis, Reihen] zwischen den Gräben
        for (let i = 0; i < SPANTEN.length - 1; i++) { const x0 = SPANTEN[i] + 1.25, x1 = SPANTEN[i + 1] - 1.25;
            for (const [A0, E, rh] of [[29.5, 39, 2], [39.4, 46, 1], [50, 60, 2], [60.4, 73, 2], [84, 99, 2], [99.4, 110, 1], [114.5, 127, 2], [127.4, 140, 1], [140.4, 160, 2], [160.4, 179.8, 2]]) { let x = x0; const A = imFeld(x0, x1, A0, E, s) && E > FELD[3] ? FELD[3] + 0.3 : A0;   // unter dem Schriftfeld nur der Rest des Bandes

                while (x < x1 - 0.1) { let w = [3, 4.6, 6.2, 8][Math.floor(rnd() * 4)]; if (x1 - x - w < 2.5) w = x1 - x; const t = rnd(), k = t < 0.78 ? 'hautHell' : t < 0.975 ? 'hautMittel' : 'signal', teil = rnd() < 0.55 ? rh : 1, da = (E - A) / teil, l = rnd(), l2 = rnd(), x2 = x; x += w;
                    if (imFeld(x2, x2 + w, A, E, s)) continue;
                    for (let r = 0; r < teil; r++) { const a0 = A + da * r, h = PLATTE - (teil > 1 && (r + i) % 2 ? 0.12 : 0); if (!setze(k === 'signal' && r ? 'hautMittel' : k, x2 + 0.07, x2 + w - 0.07, a0 + (r ? 0.12 : 0), a0 + da - (r < teil - 1 ? 0.12 : 0), s, h)) continue; const am = a0 + da / 2;
                        if (l < 0.3) f('anthrazit').schale(x2 + w * 0.2, x2 + w * 0.2 + 1.1, am - 0.7, am + 0.7, s, R + h - 0.05, R + h + 0.1, 0.03);                                             // Luke
                        else if (l < 0.48 && w > 4) for (let q = 0; q < 4; q++) f('anthrazit').schale(x2 + w * 0.28, x2 + w * 0.72, am - 1.6 + q * 0.9, am - 1.3 + q * 0.9, s, R + h - 0.05, R + h + 0.1, 0.03);   // Lüftungsschlitze
                        else if (l < 0.6) f('signal').schale(x2 + 0.4, x2 + w - 0.4, a0 + 0.7, a0 + 1.15, s, R + h - 0.05, R + h + 0.04, 0.02);                                             // Farbstreifen
                        if (l2 < 0.3 && w > 4 && da > 4 && a0 < 112) for (let q = 1; q < Math.floor(w / 1.1); q++) if (rnd() < 0.75) f('fensterZ').schale(x2 + q * 1.1 - 0.25, x2 + q * 1.1 + 0.25, a0 + da * 0.3 - 0.35, a0 + da * 0.3 + 0.35, s, R + h - 0.05, R + h + 0.05, 0.02); } } }   // kleine Fenster
            // Gräben: Leitungen, Kästen, Lichtlinien
            for (const [k, a, r, h] of [['metall', 25.2, 0.34, 0.45], ['signal', 26.8, 0.2, 0.32], ['metall', 28, 0.26, 0.38], ['metall', 47.3, 0.24, 0.3], ['signal', 48.8, 0.15, 0.22], ['metall', 111.6, 0.3, 0.38], ['signal', 113.1, 0.17, 0.25]]) if (!imFeld(x0, x1, a - 1, a + 1, s)) leitung(k, x0, x1, a, s, r, h);
            for (const [k, a] of [['padRing', 46.35], ['padRing', 49.7], ['padRing', 83.6], ['bernstein', 110.4]]) if (!imFeld(x0, x1, a - 0.2, a + 0.2, s)) leiste(k, x0 + 0.2, x1 - 0.2, a, s, 0.13, 0.12);
            for (const [a, n] of [[26.6, 3], [48, 2], [112.3, 2]]) for (let q = 0; q < n; q++) { const x = x0 + 1 + rnd() * (x1 - x0 - 5); if (!imFeld(x, x + 3, a - 1, a + 1, s)) setze('hautMittel', x, x + 1.6 + rnd() * 1.6, a - 1.1, a + 1.1, s, 0.8, 0); } } }
    // ruhiges Feld für den Schriftzug: große helle Platten
    for (let x = FELD[0]; x < FELD[1] - 1; x += (FELD[1] - FELD[0]) / 6) for (const [a, b] of [[FELD[2], 55], [55.15, FELD[3]]]) setze('hautHell', x + 0.05, x + (FELD[1] - FELD[0]) / 6 - 0.05, a, b, -1, PLATTE);
    // Stirnseiten: Sektorplatten um den Gang herum, im Osten zwischen Rad und Achse
    for (const [xw, d] of [[Z.x[0] + 0.3, -1], [Z.x[1] - 0.3, 1]]) for (const [r0, r1, n] of d > 0 ? [[9.4, 16.6, 12]] : [[9.4, 16.6, 12], [17, 23, 18], [23.3, 29, 24]]) {
        for (let k = 0; k < n; k++) { const w0 = k * 360 / n + 0.5, w1 = (k + 1) * 360 / n - 0.5, ecke = [w0, (w0 + w1) / 2, w1].some(w => [r0, (r0 + r1) / 2, r1].some(r => { const y = Z.y + r * Math.sin(w * D), z = Z.z + r * Math.cos(w * D); return Math.abs(z) < 15 && y > -2.5 && y < 9; })); if (ecke) continue;
            f(rnd() < 0.6 ? 'hautHell' : 'hautMittel').sektor(xw, xw + d * 0.4, r0, r1, w0, w1); if (rnd() < 0.3) f('anthrazit').sektor(xw + d * 0.35, xw + d * 0.5, (r0 + r1) / 2 - 0.6, (r0 + r1) / 2 + 0.6, w0 + 6, w1 - 6); } }
    for (const [k, q] of Object.entries(F)) if (q.p.length) put(k, q.geo());
}

// Scheinwerferkegel, auf die Haut gemalt (additiv, ein Körper): je Feld einer unter dem Graben, damit die Nachtseite nicht schwarz ist
export function lichtkegel(lage, dazu = []) {   // dazu: Lichtflecken der Anbauten (gleiches Bild, ein Körper)
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 16, 2, 64, 36, 84); v.addColorStop(0, 'rgb(255,238,212)'); v.addColorStop(0.35, 'rgb(112,98,78)'); v.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const L = [...dazu];
    for (const s of [1, -1]) for (let i = 0; i < SPANTEN.length - 1; i++) for (const [a0, b] of [[30, 26], [84, 26]]) { const xm = (SPANTEN[i] + SPANTEN[i + 1]) / 2; if (lage(xm - 4, xm + 4, a0 + 1, a0 + b * 0.5, s)) continue;
        const w = new THREE.PlaneGeometry(18, 1, 1, 9).toNonIndexed(), p = w.attributes.position; for (let k = 0; k < p.count; k++) { const q = P(xm + p.getX(k), a0 + (0.5 - p.getY(k)) * b, s, Z.r + PLATTE + 0.2); p.setXYZ(k, q.x, q.y, q.z); } L.push(w); }
    const o = new THREE.Mesh(mergeGeometries(L, false), new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22, side: THREE.DoubleSide })); o.name = 'lichtkegel'; o.renderOrder = 3; return o;
}

// Sortierrad an der Ostseite: zwei Ringe, zwölf Fächer in Orange und Hellgrau, Lampen; dreht sich langsam um die Achse des Zylinders. M = Materialien der Station
export function sortierrad(M) {
    const F = {}, f = k => F[k] || (F[k] = new Flaechen()), [x0, x1] = RAD.x, [r0, r1] = RAD.r;
    f('spant').sektor(x0, x1, r1 - 1.5, r1, 0, 360); f('spant').sektor(x0, x1, r0, r0 + 1.2, 0, 360); f('padRing').sektor(x1, x1 + 0.06, r1 - 0.85, r1 - 0.65, 0, 360); f('padRing').sektor(x1, x1 + 0.06, r0 + 0.5, r0 + 0.65, 0, 360);
    for (let k = 0; k < 12; k++) { const w = k * 30; f('anthrazit').sektor(x0 + 0.2, x1 - 0.1, r0 + 1.2, r1 - 1.5, w - 1.1, w + 1.1); f(k % 3 === 0 ? 'signal' : k % 3 === 1 ? 'hautHell' : 'hautMittel').sektor(x0 + 0.3, x1 - 0.5, r0 + 1.7, r1 - 2.1, w + 3, w + 27);
        for (let q = 0; q < 3; q++) f('anthrazit').sektor(x1 - 0.55, x1 - 0.35, r0 + 2.4 + q * 1.05, r0 + 2.8 + q * 1.05, w + 7, w + 23); f('weisslicht').sektor(x1, x1 + 0.1, r1 - 0.95, r1 - 0.5, w + 14.2, w + 15.8); }
    const G = new THREE.Group(); G.name = 'sortierrad'; G.position.set(0, Z.y, Z.z);
    for (const [k, q] of Object.entries(F)) { const o = new THREE.Mesh(q.geo().translate(0, -Z.y, -Z.z), M[k]); o.castShadow = !['padRing', 'weisslicht'].includes(k); o.receiveShadow = true; G.add(o); }
    return G;
}
