// Astro räumt auf – Teil 14 (T14-2): Rechnen für die Sternkarte im Orbi. Ohne Grafik, damit es sich ohne Browser prüfen lässt.
// Blick = { lat, lon, d }: Ort unter der Bildmitte (Norden = −z, Osten = +x, Depot-01 = 0/0) und Abstand der Kamera davon in Metern. Punkte sind echte Lagen auf der Kugel, vom Depot aus (insEchte in js/daten/orte.js).
import { PLANET, REISE, weich, verdeckt, strecke } from './planet.js';

export const KARTE = { nah: 1600, fern: 58000, winkel: 40, rand: 1.35 };       // engster und weitester Abstand (m), Bildwinkel (Grad), höchste Breite (Bogenmaß, damit Norden oben bleibt)
const M = PLANET.mitte, TAN = Math.tan(KARTE.winkel * Math.PI / 360), klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, misch = (a, s, b, t) => ({ x: a.x * s + b.x * t, y: a.y * s + b.y * t, z: a.z * s + b.z * t });

export const wegKarte = (a, b) => strecke(a, b, M);                              // Weg um die Kugel (m)
export function ortZu(p) { const x = p.x - M.x, y = p.y - M.y, z = p.z - M.z, l = Math.hypot(x, y, z) || 1; return { lat: Math.asin(klemme(-z / l, -1, 1)), lon: Math.atan2(x, y) }; }
export function blickSauber(b) { b.lat = klemme(b.lat, -KARTE.rand, KARTE.rand); b.lon = Math.atan2(Math.sin(b.lon), Math.cos(b.lon)); b.d = klemme(b.d, KARTE.nah, KARTE.fern); return b; }
// Punkt über einem Ort, h = Höhe über dem Boden
export function punktAuf(n, h = PLANET.hoehe) { const r = PLANET.r + h; return { x: M.x + n.x * r, y: M.y + n.y * r, z: M.z + n.z * r }; }
// Kamera zum Blick: nah schaut sie schräg über die Landschaft, weit weg senkrecht auf die ganze Kugel
export function kamera(b, seite) {
    const cl = Math.cos(b.lat), sl = Math.sin(b.lat), co = Math.cos(b.lon), so = Math.sin(b.lon), n = { x: cl * so, y: cl * co, z: -sl }, nord = { x: -sl * so, y: -sl * co, z: -cl }, ost = { x: co, y: -so, z: 0 };
    const t = 0.72 * (1 - weich(6000, 42000, b.d)), c = misch(n, Math.cos(t), nord, -Math.sin(t)), f = punktAuf(n);
    return { p: { x: f.x + c.x * b.d, y: f.y + c.y * b.d, z: f.z + c.z * b.d }, rechts: ost, hoch: misch(nord, Math.cos(t), n, Math.sin(t)), vor: { x: -c.x, y: -c.y, z: -c.z }, tan: TAN, seite, d: b.d };
}
// Punkt aufs Bild: x und y von −1 bis 1, hinten = der Planet steht davor
export function aufsBild(k, q) {
    const v = { x: q.x - k.p.x, y: q.y - k.p.y, z: q.z - k.p.z }, z = dot(v, k.vor); if (z <= 1) return null;
    return { x: dot(v, k.rechts) / (z * k.tan * k.seite), y: dot(v, k.hoch) / (z * k.tan), hinten: verdeckt(k.p, q, PLANET.r - 60, M) };
}
// Karte mit der Maus schieben: Bildpunkte, h = Höhe der Karte in Bildpunkten
export function schieben(b, dx, dy, h) { const m = 2 * b.d * TAN / h, r = PLANET.r + PLANET.hoehe, g = b.d > r ? 0.75 : 1; b.lon -= dx * m * g / (r * Math.max(0.25, Math.cos(b.lat))); b.lat += dy * m * g / r; return blickSauber(b); }
// Punkte auf dem kürzesten Weg um die Kugel, in der Mitte leicht gewölbt
export function bogen(a, b, n = 48) {
    const u = p => { const x = p.x - M.x, y = p.y - M.y, z = p.z - M.z, l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l, l }; }, A = u(a), B = u(b), w = Math.acos(klemme(dot(A, B), -1, 1)), s = Math.sin(w), L = [];
    for (let i = 0; i <= n; i++) { const t = i / n, e = s < 1e-6 ? misch(A, 1 - t, B, t) : misch(A, Math.sin((1 - t) * w) / s, B, Math.sin(t * w) / s), r = A.l + (B.l - A.l) * t + Math.sin(Math.PI * t) * w * PLANET.r * 0.05; L.push({ x: M.x + e.x * r, y: M.y + e.y * r, z: M.z + e.z * r }); }
    return L;
}
// Kreis auf dem Boden um einen Ort (Abstand r in m)
export function kreis(p, r, n = 72, h) {
    const { lat, lon } = ortZu(p), cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), so = Math.sin(lon), N = { x: cl * so, y: cl * co, z: -sl }, U = { x: -sl * so, y: -sl * co, z: -cl }, O = { x: co, y: -so, z: 0 }, w = r / (PLANET.r + PLANET.hoehe), L = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, t = misch(U, Math.cos(a), O, Math.sin(a)); L.push(punktAuf(misch(N, Math.cos(w), t, Math.sin(w)), h)); } return L;
}
// Flug über weg Meter: Sekunden mit Reiseflug und Anteil vom vollen Tank. Die letzten Meter vor einer Station gehen im normalen Tempo
export function flug(weg, { tempo, tank, spar = 0 }) {
    const langsam = Math.min(weg, REISE.start), sek = langsam / tempo + (weg - langsam) / (tempo * REISE.faktor) + (weg > REISE.start ? 3 : 2); return { sek, tank: sek / tank * (1 - spar) };
}
export const reichweite = (fuel, { tempo, tank, spar = 0 }) => fuel * tank / (1 - spar) * tempo * REISE.faktor;   // so weit trägt der Tank im Reiseflug (m)
export const wegText = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
export const flugzeit = s => s < 60 ? `${Math.max(5, Math.round(s / 5) * 5)} s` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0').replace('60', '59')} min`;
