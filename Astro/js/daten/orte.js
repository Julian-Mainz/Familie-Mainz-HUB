// Astro räumt auf – Teil 14 (T14-3): wo die Stationen und Felder rund um den Planeten liegen, und das Umrechnen zwischen ihnen. Ohne Grafik, läuft auch in Node.
// Jeder Ort hat seine eigene flache Welt: Achsen gerade, oben = +y, der Planet genau darunter. So bleiben Laufen, Landen und Stoßen überall so einfach wie am Depot.
// Die Welten liegen auf einem großen Kartenblatt nebeneinander (km und Grad vom Depot, 0° = Norden = −z, 90° = Osten = +x), deshalb kommt sich nichts in die Quere.
// Unterwegs zählt immer die Welt des nächsten Orts (HIER). Beim Wechsel rechnet js/rahmen.js alles um, was mitfliegt; echt = Lage auf der Kugel, vom Depot aus gemessen.
import { PLANET, strecke } from './planet.js';
import { POSTEN } from './posten.js';

const GRAD = Math.PI / 180, R = PLANET.r + PLANET.hoehe, O = PLANET.mitte;
// km = Weg über die Kugel vom Depot, hoch = Meter über (oder unter) der üblichen Höhe
export const ORTE = {
    depot: { km: 0, grad: 0, hoch: 0 }, werft: { km: 13, grad: 100, hoch: 300 }, raffinerie: { km: 16, grad: 335, hoch: -60 }, handel: { km: 20, grad: 215, hoch: 140 },
    // Asteroidenfelder, jeweils die Mitte (js/daten/erz.js). „erz“ ist das Feld beim Hochofen
    felddepot: { km: 6, grad: 50, hoch: 0 }, erz: { km: 17.5, grad: 353, hoch: 0 }, feldhafen: { km: 18, grad: 232, hoch: 0 }, fernfeld: { km: 30, grad: 315, hoch: 0 },
};
export const ORT_IDS = Object.keys(ORTE), FESTE = [...ORT_IDS], NAH_BEI = 4500;                 // so weit um einen Ort herum gilt eine Lage auf dem Kartenblatt als seine (m)
for (const o of Object.values(ORTE)) {
    const s = Math.sin(o.grad * GRAD), c = Math.cos(o.grad * GRAD), w = o.km * 1000 / R; o.p = [Math.round(o.km * 1000 * s), o.hoch, Math.round(-o.km * 1000 * c)];
    o.mitte = { x: o.p[0], y: O.y, z: o.p[2] };                           // Mittelpunkt des Planeten in der Welt dieses Orts
    o.q = [-c * Math.sin(w / 2), 0, -s * Math.sin(w / 2), Math.cos(w / 2)];   // Drehung aus der Welt dieses Orts in die des Depots: auf dem kürzesten Weg um die Kugel gekippt
}
// ---------- Drehungen als [x, y, z, w] ----------
export const kehr = q => [-q[0], -q[1], -q[2], q[3]];
export const mal = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function drehe(q, x, y, z, o) {
    const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
    o.x = x + w * tx + b * tz - c * ty; o.y = y + w * ty + c * tx - a * tz; o.z = z + w * tz + a * ty - b * tx; return o;
}
// ---------- Umrechnen ----------
export function insEchte(p, id, o = {}) { const L = ORTE[id], m = L.mitte; drehe(L.q, p.x - m.x, p.y - m.y, p.z - m.z, o); o.x += O.x; o.y += O.y; o.z += O.z; return o; }
export function ausEchtem(p, id, o = {}) { const L = ORTE[id], m = L.mitte; drehe(kehr(L.q), p.x - O.x, p.y - O.y, p.z - O.z, o); o.x += m.x; o.y += m.y; o.z += m.z; return o; }
export const richtungInsEchte = (v, id, o = {}) => drehe(ORTE[id].q, v.x, v.y, v.z, o);
// Drehung von einer Welt in eine andere
export const wechselDrehung = (von, nach) => mal(kehr(ORTE[nach].q), ORTE[von].q);
// Zu welchem Ort gehört eine Lage auf dem Kartenblatt? Weit weg von allen: Welt des Depots
export function ortBei(p) { let best = 'depot', d = NAH_BEI; for (const id of ORT_IDS) { const q = ORTE[id].p, e = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]); if (e < d) { d = e; best = id; } } return best; }
const PUNKT = Object.fromEntries(ORT_IDS.map(id => { const [x, y, z] = ORTE[id].p; return [id, insEchte({ x, y, z }, id)]; }));
{ const k = PLANET.r + POSTEN.h; PUNKT.posten = { x: POSTEN.n[0] * k + O.x, y: POSTEN.n[1] * k + O.y, z: POSTEN.n[2] * k + O.z }; }                          // der Außenposten liegt fest auf dem Boden, eine eigene Welt braucht er nicht (js/posten.js)
export const ortEcht = id => PUNKT[id];
// ---------- Landeplatz auf dem Boden (T15-2) ----------
// Solange ein Schiff auf dem Planeten steht, gibt es einen Ort mehr: „boden“. Er hat wie jeder andere seine eigene flache Welt und liegt auf einer freien Ecke des Kartenblatts, egal wo auf der Kugel er wirklich ist.
// q = Drehung aus seiner Welt in die des Depots (sein +y zeigt vom Mittelpunkt weg), h = Höhe des Bodens über der glatten Kugel. Ohne q verschwindet er wieder
const ECKE = [14000, 16000];
export function bodenOrt(q, h = 0) {
    const i = ORT_IDS.indexOf('boden'); if (!q) { if (i >= 0) ORT_IDS.splice(i, 1); delete ORTE.boden; delete PUNKT.boden; return null; }
    const p = [ECKE[0], O.y + PLANET.r + h, ECKE[1]], L = ORTE.boden = { km: 0, grad: 0, hoch: p[1], p, mitte: { x: p[0], y: O.y, z: p[2] }, q }; PUNKT.boden = insEchte({ x: p[0], y: p[1], z: p[2] }, 'boden'); if (i < 0) ORT_IDS.push('boden'); return L;
}
// Weg um die Kugel zwischen zwei Orten in Metern
export const wegZwischen = (a, b) => strecke(PUNKT[a], PUNKT[b], O);
// Nächster Ort zu einer echten Lage. Wer nicht knapp dazwischen liegt, bleibt bei dem, der schon gilt (jetzt)
export function naechsterOrt(e, jetzt) { let best = jetzt, d = jetzt ? strecke(e, PUNKT[jetzt], O) - 120 : Infinity; for (const id of ORT_IDS) { const w = strecke(e, PUNKT[id], O); if (w < d) { d = w; best = id; } } return best; }
