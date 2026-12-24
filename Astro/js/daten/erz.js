// Astro räumt auf – Teil 13 (T13-3): Asteroidenfeld und Erze als Daten, ohne three.js (läuft auch in Node).
import { ORTE } from './orte.js';

// Einheit im Spielstand ist das Stück: 100 Stück füllen eine Erzkiste. Eine Kiste belegt im Schiff so viel Platz wie 500 Teile Schrott.
export const KISTE = { stueck: 100, teile: 500 };
export const ANZUG_KISTEN = 3;                                              // so viele Kisten zieht Astro zu Fuß hinter sich her
export const ROH_ANTEIL = 0.45;                                             // Der Recycler in Depot-01 zahlt für rohes Erz weniger als die Hälfte des Barrenpreises

// Die fünf Erze. barren = Preis einer Kiste Barren (ab T13-4 aus der Raffinerie), stueck = so viel bringt ein losgebohrter Brocken.
// look: Metall, Belag, [Metallglanz, Rauheit, Leuchten]; farbe = Anzeige und Scanner
export const ERZE = [
    { id: 'eisen', name: 'Eisen', barren: 4000, stueck: 14, farbe: 0xe0784a, wo: 'überall', look: { metall: 0x77706f, belag: 0x6a3a24, werte: [0.75, 0.36, 0] } },
    { id: 'kupfer', name: 'Kupfer', barren: 7000, stueck: 12, farbe: 0xffa04d, wo: 'überall', look: { metall: 0xd97a45, belag: 0x2d8f7c, werte: [0.95, 0.30, 0] } },
    { id: 'titan', name: 'Titan', barren: 15000, stueck: 10, farbe: 0x9d8cff, wo: 'mittlerer und äußerer Teil', look: { metall: 0x59627c, belag: 0x232633, werte: [0.85, 0.22, 0] } },
    { id: 'platin', name: 'Platin', barren: 40000, stueck: 7, farbe: 0xf2f5fa, wo: 'mittlerer und äußerer Teil, selten', look: { metall: 0xe4e6ea, belag: 0x77797c, werte: [1.0, 0.20, 0] } },
    { id: 'helium', name: 'Helium-3', barren: 90000, stueck: 5, farbe: 0x7fdcff, wo: 'nur außen, sehr selten', look: { metall: 0x8fd0ee, belag: 0xe6f6ff, werte: [0.0, 0.10, 0.5] } },
];
export const ERZ = Object.fromEntries(ERZE.map((e, i) => [e.id, Object.assign(e, { i })]));
export const rohpreis = id => Math.round(ERZ[id].barren * ROH_ANTEIL / 10) * 10;             // ★ je volle Kiste, fester Preis (der Recycler-Ausbau zählt nur für Schrott)

// Laderäume: { eisen: Stück, … }
export const leer = () => Object.fromEntries(ERZE.map(e => [e.id, 0]));
export const sauber = o => Object.fromEntries(ERZE.map(e => [e.id, Math.max(0, Math.floor(+(o || {})[e.id] || 0))]));
export const stueckIn = o => ERZE.reduce((a, e) => a + ((o || {})[e.id] || 0), 0);
export const wertVon = o => Math.floor(ERZE.reduce((a, e) => a + ((o || {})[e.id] || 0) / KISTE.stueck * rohpreis(e.id), 0));
export const teileVon = o => stueckIn(o) * KISTE.teile / KISTE.stueck;                       // belegter Platz im Schiff, in Teilen
export const kistenText = n => (n / KISTE.stueck).toLocaleString('de-DE', { minimumFractionDigits: n % KISTE.stueck ? 1 : 0, maximumFractionDigits: n % 10 ? 2 : 1 });

// ---------- Das Feld ----------
// 5 km neben Nyra's Hochofen, an der Boje steht die Sonne im Rücken. Gebaut ist es als Ausschnitt eines Rings um einen gedachten Punkt (KERN):
// nah/fern = Abstand davon, winkel = halbe Breite (Bogenmaß). Der KERN liegt so, dass die Mitte des Felds auf dem Ort „erz“ sitzt (js/daten/orte.js)
export const ERZFELD = { richtung: 3.30, nah: 1900, fern: 2900, winkel: 0.36, hoehe: 130, y: 40, boje: 1790, nachwachsen: 3600, ruhe: 300 };
const MITTE = (ERZFELD.nah + ERZFELD.fern) / 2, KERN = [ORTE.erz.p[0] - Math.cos(ERZFELD.richtung) * MITTE, ORTE.erz.p[1], ORTE.erz.p[2] - Math.sin(ERZFELD.richtung) * MITTE];
// Drei Teile hintereinander. gewichte = wie oft ein Erz vorkommt
export const ERZ_ZONEN = [
    { id: 'erz-vorn', name: 'vorderer Teil', von: 1900, bis: 2230, gewichte: { eisen: 58, kupfer: 42, titan: 0, platin: 0, helium: 0 } },
    { id: 'erz-mitte', name: 'mittlerer Teil', von: 2230, bis: 2560, gewichte: { eisen: 34, kupfer: 32, titan: 27, platin: 7, helium: 0 } },
    { id: 'erz-aussen', name: 'äußerer Teil', von: 2560, bis: 2900, gewichte: { eisen: 20, kupfer: 24, titan: 28, platin: 18, helium: 10 } },
];
// Strahlung nur im äußeren Teil (0 bis 1): d = Abstand vom KERN. In 60 m steigt sie von null auf voll, außerhalb des Felds gibt es keine
export function strahlungBei(x, y, z) {
    x -= KERN[0]; y -= KERN[1]; z -= KERN[2];
    const d = Math.hypot(x, y, z), a = Math.atan2(z, x); let w = Math.abs(a - ERZFELD.richtung) % (Math.PI * 2); if (w > Math.PI) w = Math.PI * 2 - w;
    return w > ERZFELD.winkel + 0.2 ? 0 : Math.max(0, Math.min(1, (d - ERZ_ZONEN[2].von) / 60));
}
export const erzZone = (x, y, z) => { x -= KERN[0]; y -= KERN[1]; z -= KERN[2]; const d = Math.hypot(x, y, z), i = ERZ_ZONEN.findIndex(q => d < q.bis + (q.id === 'erz-aussen' ? 120 : 0)); let w = Math.abs(Math.atan2(z, x) - ERZFELD.richtung) % (Math.PI * 2); if (w > Math.PI) w = Math.PI * 2 - w; return d < ERZFELD.nah - 80 || w > ERZFELD.winkel + 0.12 || Math.abs(y - ERZFELD.y) > 420 ? -1 : i; };

const zufall = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ziehe = (r, g) => { const l = Object.entries(g).filter(x => x[1] > 0); let w = r() * l.reduce((a, x) => a + x[1], 0); for (const [id, n] of l) if ((w -= n) < 0) return id; return l[0][0]; };
const kugel = r => { const u = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a)]; };

// Der Bauplan des Felds: neun Gruppen (drei je Teil) aus einem Riesen, mittleren und kleinen Asteroiden. Immer derselbe, im Spielstand steht nur, was fehlt.
// { id, name, form 0–3, r Radius, p Mitte, q Drehung, ton Helligkeit, warm Farbstich, zone, gruppe, erze [Haupterz, Nebenerz], vorkommen [{ d Richtung, erz, n Brocken, w Drehung, s Größe }] }
let PLAN = null;
export function asteroidenPlan() {
    if (PLAN) return PLAN; const r = zufall(1303), L = [], F = ERZFELD, frei = (p, rad, luft) => L.every(a => Math.hypot(a.p[0] - p[0], a.p[1] - p[1], a.p[2] - p[2]) > a.r * 1.35 + rad * 1.35 + luft);
    const setze = (zone, gruppe, art, rad, p, erze) => {
        const i = L.length, Z = ERZ_ZONEN[zone], haupt = erze ? erze[0] : ziehe(r, Z.gewichte), neben = erze ? erze[1] : ziehe(r, Z.gewichte), q0 = kugel(r), w = r() * Math.PI, anzahl = Math.max(3, Math.min(13, Math.round(2 + rad * 0.20 + r() * 2))), vork = [];
        for (let k = 0, v = 0; k < anzahl && v < 400; v++) { const d = kugel(r); if (vork.some(x => x.d[0] * d[0] + x.d[1] * d[1] + x.d[2] * d[2] > 1 - 1.1 / anzahl)) continue; vork.push({ d, erz: r() < 0.68 ? haupt : neben, n: 3 + Math.floor(r() * 3), w: r() * 6.283, s: 0.85 + r() * 0.35 + Math.min(0.5, rad / 160) }); k++; }
        L.push({ id: i, name: art === 'mond' ? `Mondbrocken ${gruppe - 5}` : `${'ABC'[zone]}-${String(i + 1).padStart(2, '0')}`, art, form: art === 'riese' ? gruppe % 4 : Math.floor(r() * 4), r: rad, p, q: [q0[0] * Math.sin(w / 2), q0[1] * Math.sin(w / 2), q0[2] * Math.sin(w / 2), Math.cos(w / 2)], ton: 0.8 + r() * 0.4, warm: r(), zone, gruppe, erze: [haupt, neben], vorkommen: vork });
    };
    for (let g = 0; g < 9; g++) {
        const zone = Math.floor(g / 3), Z = ERZ_ZONEN[zone], a = F.richtung + ((g % 3) - 1 + (zone % 2 ? 0.28 : -0.12)) * F.winkel * 0.78 + (r() - 0.5) * 0.06, dist = (Z.von + Z.bis) / 2 + (r() - 0.5) * 60, rad = 44 + r() * 42, m = [Math.cos(a) * dist, F.y + (r() - 0.5) * F.hoehe * 1.6, Math.sin(a) * dist];
        setze(zone, g, 'riese', rad, m);
        for (const [zahl, r0, r1, art] of [[1, 11, 13, 'mond'], [6, 10, 26, 'mittel'], [5, 4, 9, 'klein']]) { if (art === 'mond' && zone < 2) continue;
            for (let k = 0, v = 0; k < zahl && v < 300; v++) { const q = r0 + (r1 - r0) * r() ** 1.6, d = kugel(r), ab = rad * 1.45 + q * 1.4 + 14 + r() * (art === 'klein' ? 70 : 105), p = [m[0] + d[0] * ab, m[1] + d[1] * ab * 0.55, m[2] + d[2] * ab], D = Math.hypot(...p); if (D < F.nah + q || D > F.fern + 60 - q || !frei(p, q, 7) || (zone < 2 && D > ERZ_ZONEN[2].von - q)) continue; setze(zone, g, art, q, p, art === 'mond' ? ['helium', 'helium'] : null); k++; } }
    }
    for (const a of L) a.p = a.p.map((v, i) => v + KERN[i]); return (PLAN = L);
}
// Was in einem Asteroiden steckt: { eisen: Stück, … } (weg = je Vorkommen eine Bitmaske der schon herausgebohrten Brocken)
export const inhalt = (a, weg = []) => { const o = leer(); a.vorkommen.forEach((v, k) => { for (let b = 0; b < v.n; b++) if (!((weg[k] | 0) & (1 << b))) o[v.erz] += ERZ[v.erz].stueck; }); return o; };
// Boje am vorderen Rand: Sprungziel, lädt Akku und Sauerstoff
export const BOJE = [KERN[0] + Math.cos(ERZFELD.richtung) * ERZFELD.boje, KERN[1] + ERZFELD.y, KERN[2] + Math.sin(ERZFELD.richtung) * ERZFELD.boje];
