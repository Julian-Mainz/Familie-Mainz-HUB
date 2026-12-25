// Astro räumt auf – Teil 15 (T15-4): die Helium-Ebene, eine große dunkle Fläche, in deren Staub Helium-3 steckt. Ohne Grafik, läuft auch in Node.
// Hier hat alter Staub die Hügel fast zugedeckt: Der Boden folgt dem gewachsenen Gelände nur noch schwach. hoehe() rechnet das für js/daten/boden.js, GLSL dasselbe für js/gelaende.js, beides aus denselben Zahlen.
// Was dort im Boden steckt, steht in js/daten/bodenerz.js.
export const EBENE = {
    id: 'ebene', name: 'Helium-Ebene', farbe: '#7fdcff',
    n: [-0.1811070606218860, 0.7317362449337484, -0.6570862199461787],                                                // Mitte als Richtung vom Mittelpunkt des Planeten, im Rahmen des Depots
    h: -10.5, rest: 0.2, r1: 520, r2: 1050,                                   // Höhe des Staubs, so viel ist von den Hügeln noch zu sehen; bis r1 ganz eben, ab r2 wieder gewachsenes Gelände (m)
    platz: 34,                                                            // in der Mitte bleibt dieser Umkreis frei von Erz, dort ist gut landen
    boje: [46, -30],                                                      // Messboje: lädt Akku und Sauerstoff (m ab der Mitte, Achsen a und c)
};
const R = 24000, [X, Y, Z] = EBENE.n, l = Math.hypot(1 - X * X, -X * Y, -X * Z), a = [(1 - X * X) / l, -X * Y / l, -X * Z / l], c = [Y * a[2] - Z * a[1], Z * a[0] - X * a[2], X * a[1] - Y * a[0]];
const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
// Abstand einer Richtung (Länge 1) von der Mitte in Metern
export const weg = (x, y, z) => Math.hypot(x - X, y - Y, z - Z) * R;
// Wie sehr der Punkt zur Ebene gehört: 1 = mittendrin, 0 = außerhalb
export function anteil(x, y, z) { const d = weg(x, y, z); if (d >= EBENE.r2) return 0; const t = Math.max(0, Math.min(1, (d - EBENE.r1) / (EBENE.r2 - EBENE.r1))); return 1 - t * t * (3 - 2 * t); }
// Höhe des Bodens, h = gewachsener Boden
export function hoehe(h, x, y, z) { const k = anteil(x, y, z); return k ? h + (EBENE.h + (h - EBENE.h) * EBENE.rest - h) * k : h; }
// Meter ab der Mitte → Richtung
export function richtung(u, v) { const k = Math.sqrt(1 - (u * u + v * v) / R / R); return { x: X * k + (a[0] * u + c[0] * v) / R, y: Y * k + (a[1] * u + c[1] * v) / R, z: Z * k + (a[2] * u + c[2] * v) / R }; }
// o = Lage ab der Mitte der Ebene (auf der glatten Kugel)
export const GLSL = `float ebeneAnteil(vec3 o){ return 1. - smoothstep(${f(EBENE.r1)}, ${f(EBENE.r2)}, length(o)); }
float ebeneHoehe(float h, float k){ return mix(h, ${f(EBENE.h)} + (h - ${f(EBENE.h)}) * ${f(EBENE.rest)}, k); }
`;
