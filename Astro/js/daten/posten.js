// Astro räumt auf – Teil 15 (T15-6): der Außenposten „Windstille“, eine kleine Station auf dem Planeten. Hier züchtet die Gärtnerin Flora Pflanzen unter einer Glaskuppel. Ohne Grafik, läuft auch in Node.
// x und z sind Meter ab der Mitte n des Postens, y ist die Höhe über seinem ebenen Platz. Wie er aussieht, baut werkstatt/posten.py, ins Spiel bringt ihn js/posten.js, die Lieferaufträge stehen in js/daten/lieferung.js.
// Der Posten liegt auf einer Hochebene mit steilem Rand im Westen. hoehe() ebnet den Platz für js/daten/boden.js, GLSL rechnet dasselbe für js/gelaende.js, beides aus denselben Zahlen.
export const POSTEN = {
    id: 'posten', name: 'Außenposten', ruf: 'Windstille', wer: 'Flora', farbe: '#8fe07a',
    // Mitte als Richtung vom Mittelpunkt des Planeten und die Achsen x und z dazu, alles im Rahmen des Depots (12 km vom Depot). Die Sonne steht tief vor dem Eingang
    n: [-0.412739495101921, 0.8845850953733747, -0.21715275320909228], a: [-0.8769445200949343, -0.4503585919274699, -0.16776604946344661], c: [0.24619995503345743, -0.12118724239945428, -0.9616128297922919],
    h: 58.5, r1: 60, r2: 98,                                              // Höhe des Platzes; bis r1 eben, ab r2 wieder gewachsener Boden (m)
    platz: { x: 0, z: 29, r: 30 },                                        // Landeplatz
    nah: 150,                                                             // steht das Schiff näher an der Mitte, liefert Astro hier ab und Drohnen bringen die Kisten hinein
};
// Feste Körper für Schiffe: [x, z, Radius, Höhe]
export const KOERPER = [[-4, -20, 5.2, 5.4], [4, -20, 5.2, 5.4], [0, -13.6, 2.4, 3.6], [17, -20.5, 7.6, 8.4], [-14.5, -21, 5, 5.2], [-25, -12, 1.6, 15], [-12, -38, 5, 5], [0, -38, 5, 5], [12, -38, 5, 5], [27.5, -14, 3.2, 6.2], [-15, -8, 3, 2.6]];
export const FLORA = [2.3, 0.4, -21.4], TAFEL = [-3.1, 1.95, -23.62], INNEN = { y: 0.4, halle: [-6.4, -24, 6.4, -16], kuppel: [17, -20.5, 6.6] };       // Flora steht hier; Mitte der Auftragstafel; begehbare Räume
// Mit jeder Lieferung wächst das Gewächshaus: so viele Lieferungen braucht die nächste Stufe
export const WACHSTUM = [1, 3, 6, 10];
export const stufe = n => WACHSTUM.filter(w => (n || 0) >= w).length;

const R = 24000, { n, a, c } = POSTEN, weich = (p, q, x) => { const t = Math.max(0, Math.min(1, (x - p) / (q - p))); return t * t * (3 - 2 * t); }, f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
// Richtung (Länge 1) → Meter ab der Mitte, null = zu weit weg
export function lage(x, y, z) { if (x * n[0] + y * n[1] + z * n[2] < 0.99995) return null; return [(x * a[0] + y * a[1] + z * a[2]) * R, (x * c[0] + y * c[1] + z * c[2]) * R]; }
// Meter ab der Mitte → Richtung
export function richtung(x, z) { const X = x / R, Z = z / R, k = Math.sqrt(1 - X * X - Z * Z); return { x: n[0] * k + a[0] * X + c[0] * Z, y: n[1] * k + a[1] * X + c[1] * Z, z: n[2] * k + a[2] * X + c[2] * Z }; }
// Höhe des Bodens, h = gewachsener Boden, x, y, z = Richtung (Länge 1)
export function hoehe(h, x, y, z) { const d = Math.hypot(x - n[0], y - n[1], z - n[2]) * R; return d >= POSTEN.r2 ? h : h + (POSTEN.h - h) * (1 - weich(POSTEN.r1, POSTEN.r2, d)); }
// Hier liegen weder große Steine noch Erzfelsen: r = Radius
export const geraeumt = (x, y, z, r) => Math.hypot(x - n[0], y - n[1], z - n[2]) * R < (r > 0.25 ? POSTEN.r1 + 6 + r : 34);
// o = Lage ab der Mitte des Postens (auf der glatten Kugel)
export const GLSL = `float postenAnteil(vec3 o){ return 1. - smoothstep(${f(POSTEN.r1)}, ${f(POSTEN.r2)}, length(o)); }
`;
