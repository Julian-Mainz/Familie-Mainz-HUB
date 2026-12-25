// Astro räumt auf – Teil 14 (T14-1): Maße des großen Planeten und das Rechnen auf der Kugel. Ohne Grafik, damit es sich ohne Browser prüfen lässt.
// Rund um jede Station und jedes Feld gilt eine flache Welt: oben = +y, laufen, landen und stoßen ohne Krümmung. Wo die Orte liegen, steht in js/daten/orte.js.
// Weiter draußen neigt sich „oben“ nach und nach zur Senkrechten über dem Planeten, dort fliegt das Schiff um die Kugel herum (js/planet.js).
export const PLANET = {
    name: 'Planet', r: 24000, hoehe: 650, mitte: { x: 0, y: -24650, z: 0 },   // Halbmesser, Höhe der Stationen über dem Boden, Mittelpunkt vom Depot aus (m)
    flach: 1500, rund: 2500,                                                // bis hier ist die Welt flach, ab hier zählt nur noch die Kugel (Abstand vom nächsten Ort, m)
    tief: 220, hoch: 7200, anzug: 1.9, ausdrehen: 6000,                                                 // unter „tief“ endet der Reiseflug, höher als „hoch“ kommt kein Schiff (m über der glatten Kugel); so nah kommt Astro im Anzug an den Boden (m); näher als „ausdrehen“ an einem Ort dreht sich der Himmel in seine Grundstellung zurück
    raus: 1700, zuFuss: 2500,                                               // so weit von einem Ort darf man noch aus dem Schiff steigen, so weit kommt man im Anzug (m)
};
export const REISE = { faktor: 3, nah: 400, frei: 1200, ziel: 350, start: 700 };   // Reiseflug: Tempo mal 3; unter 400 m bis zum nächsten Hindernis normales Tempo, ab 1.200 m voll; endet 350 m vor einer Station, sobald man einmal 700 m weg war

// Die Welt, in der gerade gerechnet wird (js/rahmen.js): Ort, Mittelpunkt des Planeten und der Ort selbst darin
export const HIER = { id: 'depot', mitte: { ...PLANET.mitte }, ort: { x: 0, y: 0, z: 0 } };
const M = HIER.mitte;                                                     // ohne Angabe gilt überall der Mittelpunkt dieser Welt
export const weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mittenAbstand = (p, m = M) => Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z);
export const ortsAbstand = p => Math.hypot(p.x - HIER.ort.x, p.y - HIER.ort.y, p.z - HIER.ort.z);
export const hoeheUeber = p => mittenAbstand(p) - PLANET.r;
// Wie sehr zählt an dieser Stelle die Kugel? 0 = flache Welt am Ort, 1 = ganz rund
export const rundung = p => weich(PLANET.flach, PLANET.rund, ortsAbstand(p));
// Winkel zwischen zwei Orten, vom Mittelpunkt aus gesehen
export function winkel(a, b, m = M) {
    const ax = a.x - m.x, ay = a.y - m.y, az = a.z - m.z, bx = b.x - m.x, by = b.y - m.y, bz = b.z - m.z;
    return Math.atan2(Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx), ax * bx + ay * by + az * bz);
}
// Flugstrecke um die Kugel herum statt mitten hindurch (nah beieinander ist das dieselbe Zahl)
export function strecke(a, b, m = M) { const ra = mittenAbstand(a, m), rb = mittenAbstand(b, m); return Math.hypot((ra + rb) / 2 * winkel(a, b, m), ra - rb); }
// Steht der Planet zwischen zwei Punkten?
export function verdeckt(a, b, r = PLANET.r, m = M) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ox = a.x - m.x, oy = a.y - m.y, oz = a.z - m.z, l = dx * dx + dy * dy + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, -(ox * dx + oy * dy + oz * dz) / l)); return Math.hypot(ox + dx * t, oy + dy * t, oz + dz * t) < r;
}
