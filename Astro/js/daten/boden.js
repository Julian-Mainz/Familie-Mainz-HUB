// Astro räumt auf – Teil 15 (T15-1): die echten Höhen des Planetenbodens. Ohne Grafik, läuft auch in Node.
// Das Bild tex/planet-boden.jpg (Neigung und Helligkeit) und modelle/planet-hoehe.bin (Höhen) kommen aus derselben Rechnung (tex/erzeugen_planet.py). Deshalb liegt jeder Krater, den man von oben sieht, unten genau dort.
// Wie das Bild liegt auch die Höhe in mehreren Größen übereinander, jede aus drei Richtungen auf die Kugel gelegt. js/gelaende.js rechnet im Shader genau dasselbe: Wer hier etwas ändert, ändert es dort mit (LAGEN).
// Alle Richtungen hier gelten im Rahmen des Depots (echt), Ursprung im Mittelpunkt des Planeten.
import { PLANET } from './planet.js';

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
// Höhe des Bodens über (oder unter) der glatten Kugel in Metern. x, y, z = Richtung vom Mittelpunkt, Länge egal. Ohne Höhenkarte ist der Planet glatt
export function bodenHoehe(x, y, z) {
    if (!H) return 0; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let a = Math.abs(x) ** 6, b = Math.abs(y) ** 6, c = Math.abs(z) ** 6; const s = a + b + c, R = PLANET.r; a /= s; b /= s; c /= s; let h = 0;
    for (const q of L) {
        const f = R / q.g, X = x * f, Y = y * f, Z = z * f; let v = 0;
        if (a > 1e-5) v += a * probe(q.c * Z - q.s * Y + q.d, q.s * Z + q.c * Y + q.d);
        if (b > 1e-5) v += b * probe(q.c * X - q.s * Z + q.d * 1.7, q.s * X + q.c * Z + q.d * 1.7);
        if (c > 1e-5) v += c * probe(q.c * X - q.s * Y + q.d * 2.3, q.s * X + q.c * Y + q.d * 2.3);
        h += v * q.m;
    }
    return h;
}
