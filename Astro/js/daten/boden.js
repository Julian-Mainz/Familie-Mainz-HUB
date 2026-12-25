// Astro räumt auf – Teil 15 (T15-1): die echten Höhen des Planetenbodens. Ohne Grafik, läuft auch in Node.
// Das Bild tex/planet-boden.jpg (Neigung und Helligkeit) und modelle/planet-hoehe.bin (Höhen) kommen aus derselben Rechnung (tex/erzeugen_planet.py). Deshalb liegt jeder Krater, den man von oben sieht, unten genau dort.
// Wie das Bild liegt auch die Höhe in mehreren Größen übereinander, jede aus drei Richtungen auf die Kugel gelegt. js/gelaende.js rechnet im Shader genau dasselbe: Wer hier etwas ändert, ändert es dort mit (LAGEN).
// Alle Richtungen hier gelten im Rahmen des Depots (echt), Ursprung im Mittelpunkt des Planeten.
import { PLANET, weich } from './planet.js';
import { lage, hoehe } from './absturz.js';
import { hoehe as ebene } from './ebene.js';
import { hoehe as posten } from './posten.js';

export const HOEHEN_N = 1024, HOCH = 0.025;                               // Kantenlänge der Höhenkarte; größter Ausschlag in Kachelbreiten
// [Kachelgröße in m, Drehung, Stärke]: die ersten vier wie im Bild des Planeten, die fünfte nur aus der Nähe
export const LAGEN = [[7300, 0.4, 0.55], [1730, 2.1, 0.55], [390, 4.4, 0.48], [83, 5.3, 0.42], [19, 1.1, 0.30]];
export const VERSATZ = [1, 1.7, 2.3];                                     // so weit ist die Kachel je Richtung verschoben (mal Drehung)
const N = HOEHEN_N, L = LAGEN.map(([g, d, s]) => ({ g, d, m: g * s, c: Math.cos(d), s: Math.sin(d) }));
let H = null;

// Datei → Höhen in Kachelbreiten (Zeile 0 = oberer Bildrand)
export function hoehenSetzen(puffer) { const a = new Int16Array(puffer); if (a.length !== N * N) throw new Error('Höhenkarte: falsche Größe'); H = new Float32Array(N * N); for (let i = 0; i < a.length; i++) H[i] = a[i] / 32767 * HOCH; return H; }
export const hoehenDa = () => !!H;
function probe(u, v) {
    u = (u - Math.floor(u)) * N - 0.5; v = (1 - (v - Math.floor(v))) * N - 0.5; const a = Math.floor(u), b = Math.floor(v), x = u - a, y = v - b, i = a & 1023, j = (a + 1) & 1023, k = (b & 1023) * N, l = ((b + 1) & 1023) * N;
    return (H[k + i] * (1 - x) + H[k + j] * x) * (1 - y) + (H[l + i] * (1 - x) + H[l + j] * x) * y;
}
// Landeplatz (T15-2): Wo ein Schiff aufsetzt, drücken die Landedüsen den Staub flach. { x, y, z = Richtung (Länge 1), h = Höhe, r1 = so weit ist es eben (m), r2 = ab hier wieder das gewachsene Gelände, k = 0 bis 1, so weit ist er fertig }. Es gibt immer nur einen
let P = null;
export const platteSetzen = p => { P = p; }, platte = () => P;
// Ebene Fläche an der Stelle n (Länge 1): Mittel der Höhen, dazu ein sanfter Rand
export function platteFuer(n, r1) { const m = messen(n, r1); return { x: n.x, y: n.y, z: n.z, h: m.mittel, r1, r2: r1 + Math.max(7, m.weit * 3.5), k: 1 }; }
// Gelände im Umkreis r um die Richtung n: mittlere Höhe und Unterschied zwischen höchstem und tiefstem Punkt (m), immer vom gewachsenen Boden
export function messen(n, r) {
    let ax = Math.abs(n.x) > 0.8 ? 0 : 1, az = 1 - ax, d = ax * n.x + az * n.z; const u = [ax - n.x * d, -n.y * d, az - n.z * d], l = Math.hypot(...u); u.forEach((v, i) => { u[i] = v / l / PLANET.r; });
    const v = [n.y * u[2] - n.z * u[1], n.z * u[0] - n.x * u[2], n.x * u[1] - n.y * u[0]]; let a = Infinity, b = -Infinity, s = 0, k = 0;
    for (const [t, m] of [[0, 1], [0.5, 8], [1, 12]]) for (let i = 0; i < m; i++) { const w = i / m * Math.PI * 2 + t, c = Math.cos(w) * t * r, e = Math.sin(w) * t * r, h = bodenNatur(n.x + u[0] * c + v[0] * e, n.y + u[1] * c + v[1] * e, n.z + u[2] * c + v[2] * e); a = Math.min(a, h); b = Math.max(b, h); s += h; k++; }
    return { mittel: s / k, weit: b - a };
}
// Höhe des Bodens über (oder unter) der glatten Kugel in Metern. x, y, z = Richtung vom Mittelpunkt, Länge egal
export function bodenHoehe(x, y, z) {
    const h = bodenNatur(x, y, z); if (!P || P.k <= 0) return h; const l = Math.hypot(x, y, z) || 1, d = Math.hypot(x / l - P.x, y / l - P.y, z / l - P.z) * PLANET.r; return d >= P.r2 ? h : h + (P.h - h) * P.k * (1 - weich(P.r1, P.r2, d));
}
// Der gewachsene Boden, ohne den Landeplatz unter dem Schiff. Ohne Höhenkarte ist der Planet glatt. An der Absturzstelle (js/daten/absturz.js) gehören Landeplatz und Schleifspur fest dazu, in der Helium-Ebene (js/daten/ebene.js) der tiefe Staub, am Außenposten (js/daten/posten.js) der ebene Platz
export function bodenNatur(x, y, z) {
    if (!H) return 0; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let a = Math.abs(x) ** 6, b = Math.abs(y) ** 6, c = Math.abs(z) ** 6; const s = a + b + c, R = PLANET.r; a /= s; b /= s; c /= s; let h = 0;
    for (const q of L) {
        const f = R / q.g, X = x * f, Y = y * f, Z = z * f; let v = 0;
        if (a > 1e-5) v += a * probe(q.c * Z - q.s * Y + q.d, q.s * Z + q.c * Y + q.d);
        if (b > 1e-5) v += b * probe(q.c * X - q.s * Z + q.d * 1.7, q.s * X + q.c * Z + q.d * 1.7);
        if (c > 1e-5) v += c * probe(q.c * X - q.s * Y + q.d * 2.3, q.s * X + q.c * Y + q.d * 2.3);
        h += v * q.m;
    }
    const s0 = lage(x, y, z); return s0 ? hoehe(h, s0[0], s0[1]) : posten(ebene(h, x, y, z), x, y, z);
}
