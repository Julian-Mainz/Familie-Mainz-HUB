// Astro räumt auf – Teil 14 (T14-1): Maße des großen Planeten und das Rechnen auf der Kugel. Ohne Grafik, damit es sich ohne Browser prüfen lässt.
// Der Planet steht fest unter Depot-01 (Depot = Nullpunkt der Welt, oben = +y). Rund um das Depot gilt eine flache Welt: laufen, landen und stoßen wie bisher.
// Weiter draußen neigt sich „oben“ nach und nach zur Senkrechten über dem Planeten, dort fliegt das Schiff um die Kugel herum (js/planet.js).
export const PLANET = {
    name: 'Planet', r: 24000, hoehe: 650, mitte: { x: 0, y: -24650, z: 0 },   // Halbmesser, Höhe der Stationen über dem Boden, Mittelpunkt (m)
    flach: 3000, rund: 6500,                                                // bis hier ist die Welt flach, ab hier zählt nur noch die Kugel (Abstand vom Depot, m)
    tief: 220, hoch: 7200, ausdrehen: 12000,                                                // tiefer und höher kommt kein Schiff (m über dem Boden); näher als „ausdrehen“ am Depot dreht sich der Himmel in seine Grundstellung zurück
    raus: 3200,                                                             // so weit vom Depot darf man noch aus dem Schiff steigen (m)
};
export const REISE = { faktor: 3, nah: 400, frei: 1200, ziel: 350, start: 700 };   // Reiseflug: Tempo mal 3; unter 400 m bis zum nächsten Hindernis normales Tempo, ab 1.200 m voll; endet 350 m vor einer Station, sobald man einmal 700 m weg war

const M = PLANET.mitte;
export const weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mittenAbstand = p => Math.hypot(p.x - M.x, p.y - M.y, p.z - M.z);
export const hoeheUeber = p => mittenAbstand(p) - PLANET.r;
// Wie sehr zählt an dieser Stelle die Kugel? 0 = flache Welt am Depot, 1 = ganz rund
export const rundung = p => weich(PLANET.flach, PLANET.rund, Math.hypot(p.x, p.y, p.z));
// Winkel zwischen zwei Orten, vom Mittelpunkt aus gesehen
export function winkel(a, b) {
    const ax = a.x - M.x, ay = a.y - M.y, az = a.z - M.z, bx = b.x - M.x, by = b.y - M.y, bz = b.z - M.z;
    return Math.atan2(Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx), ax * bx + ay * by + az * bz);
}
// Flugstrecke um die Kugel herum statt mitten hindurch (nah beieinander ist das dieselbe Zahl)
export function strecke(a, b) { const ra = mittenAbstand(a), rb = mittenAbstand(b); return Math.hypot((ra + rb) / 2 * winkel(a, b), ra - rb); }
// Steht der Planet zwischen zwei Punkten?
export function verdeckt(a, b, r = PLANET.r) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ox = a.x - M.x, oy = a.y - M.y, oz = a.z - M.z, l = dx * dx + dy * dy + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, -(ox * dx + oy * dy + oz * dz) / l)); return Math.hypot(ox + dx * t, oy + dy * t, oz + dz * t) < r;
}
