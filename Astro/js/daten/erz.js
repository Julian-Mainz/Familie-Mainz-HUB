// Astro räumt auf – Teil 13 (T13-3): Asteroidenfeld und Erze als Daten, ohne three.js (läuft auch in Node).
import { ORTE } from './orte.js';

// Einheit im Spielstand ist das Stück: 100 Stück füllen eine Erzkiste. Eine Kiste belegt im Schiff so viel Platz wie 500 Teile Schrott.
export const KISTE = { stueck: 100, teile: 500 };
export const ANZUG_KISTEN = 3;                                              // so viele Kisten zieht Astro zu Fuß hinter sich her
export const ROH_ANTEIL = 0.45;                                             // Der Recycler in Depot-01 zahlt für rohes Erz weniger als die Hälfte des Barrenpreises

// Die fünf Erze. barren = Preis einer Kiste Barren (ab T13-4 aus der Raffinerie), stueck = so viel bringt ein losgebohrter Brocken.
// look: Metall, Belag, [Metallglanz, Rauheit, Leuchten]; farbe = Anzeige und Scanner
export const ERZE = [
    { id: 'eisen', name: 'Eisen', barren: 4000, stueck: 14, farbe: 0xe0784a, wo: 'fast überall, nur nicht im Fernfeld', look: { metall: 0x77706f, belag: 0x6a3a24, werte: [0.75, 0.36, 0] } },
    { id: 'kupfer', name: 'Kupfer', barren: 7000, stueck: 12, farbe: 0xffa04d, wo: 'überall', look: { metall: 0xd97a45, belag: 0x2d8f7c, werte: [0.95, 0.30, 0] } },
    { id: 'titan', name: 'Titan', barren: 15000, stueck: 10, farbe: 0x9d8cff, wo: 'Hochofen-Feld, Hafen-Feld und Fernfeld', look: { metall: 0x59627c, belag: 0x232633, werte: [0.85, 0.22, 0] } },
    { id: 'platin', name: 'Platin', barren: 40000, stueck: 7, farbe: 0xf2f5fa, wo: 'Hafen-Feld und Fernfeld, selten im Hochofen-Feld', look: { metall: 0xe4e6ea, belag: 0x77797c, werte: [1.0, 0.20, 0] } },
    { id: 'helium', name: 'Helium-3', barren: 90000, stueck: 5, farbe: 0x7fdcff, wo: 'im Fernfeld und in der Helium-Ebene', look: { metall: 0x8fd0ee, belag: 0xe6f6ff, werte: [0.0, 0.10, 0.5] } },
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

// ---------- Die vier Felder (T14-4) ----------
// Das Erz im Boden des Planeten steht in js/daten/bodenerz.js.
// Alle Felder sind gleich gebaut: ein Ausschnitt eines Rings um einen gedachten Punkt (kern), an der Boje vorn steht die Sonne im Rücken.
// nah/fern = Abstand vom kern, winkel = halbe Breite (Bogenmaß), teile = Grenzen der drei Reihen hintereinander. Die Mitte jedes Felds sitzt auf seinem Ort (js/daten/orte.js)
export const ERZFELD = { richtung: 3.30, nah: 1900, fern: 2900, winkel: 0.36, hoehe: 130, y: 40, boje: 1790, nachwachsen: 3600, ruhe: 300, teile: [1900, 2230, 2560, 2900] };
const MITTE = (ERZFELD.nah + ERZFELD.fern) / 2, RX = Math.cos(ERZFELD.richtung), RZ = Math.sin(ERZFELD.richtung);
// gewichte = wie oft ein Erz vorkommt. ab = erste Kennung im Spielstand, saat = Zufall fürs Bauen, gruppen = belegte Plätze (0–8, je drei in einer Reihe), riese = Radius der größten [ab, dazu],
// strahlung 0 bis 1, tor = das Sprungtor führt hin, bei = nächste Station
export const ERZ_FELDER = [
    { id: 'felddepot', name: 'Depot-Feld', bei: 'depot', kurz: 'D', ab: 1000, saat: 2207, gruppen: [0, 1, 2, 4, 5], riese: [30, 24], gewichte: { eisen: 58, kupfer: 42, titan: 0, platin: 0, helium: 0 }, strahlung: 0, tor: true },
    { id: 'erz', name: 'Hochofen-Feld', bei: 'raffinerie', kurz: 'H', ab: 0, saat: 1303, gruppen: [0, 1, 2, 3, 4, 5, 6, 7, 8], riese: [44, 42], gewichte: { eisen: 34, kupfer: 32, titan: 27, platin: 7, helium: 0 }, strahlung: 0, tor: true },
    { id: 'feldhafen', name: 'Hafen-Feld', bei: 'handel', kurz: 'S', ab: 2000, saat: 3511, gruppen: [0, 1, 2, 3, 4, 5, 7], riese: [40, 40], gewichte: { eisen: 20, kupfer: 25, titan: 37, platin: 18, helium: 0 }, strahlung: 0, tor: true },
    { id: 'fernfeld', name: 'Fernfeld', bei: 'raffinerie', kurz: 'F', ab: 3000, saat: 4409, gruppen: [0, 1, 2, 3, 4, 5, 6, 7, 8], riese: [52, 46], gewichte: { eisen: 0, kupfer: 10, titan: 30, platin: 38, helium: 22 }, strahlung: 1, tor: false },
];
for (const F of ERZ_FELDER) {
    const p = ORTE[F.id].p; F.kern = [p[0] - RX * MITTE, p[1], p[2] - RZ * MITTE];
    F.boje = [F.kern[0] + RX * ERZFELD.boje, F.kern[1] + ERZFELD.y, F.kern[2] + RZ * ERZFELD.boje];         // Bergbau-Boje am vorderen Rand: Sprungziel, lädt Akku und Sauerstoff
}
export const FELD_NR = Object.fromEntries(ERZ_FELDER.map((F, i) => [F.id, i]));
// Lage im Feld: Abstand vom kern und Winkel zur Mittelachse
const imFeld = (F, x, y, z) => { x -= F.kern[0]; y -= F.kern[1]; z -= F.kern[2]; let w = Math.abs(Math.atan2(z, x) - ERZFELD.richtung) % (Math.PI * 2); if (w > Math.PI) w = Math.PI * 2 - w; return { d: Math.hypot(x, y, z), w, y }; };
// Strahlung (0 bis 1) gibt es nur im Fernfeld. In 60 m steigt sie von null auf voll, an der Boje ist man noch sicher
export function strahlungBei(x, y, z) {
    for (const F of ERZ_FELDER) { if (!F.strahlung) continue; const q = imFeld(F, x, y, z); if (q.w < ERZFELD.winkel + 0.2 && q.d < ERZFELD.fern + 300 && Math.abs(q.y) < 700) return F.strahlung * Math.max(0, Math.min(1, (q.d - ERZFELD.nah + 40) / 60)); } return 0;
}
// In welchem Feld liegt der Punkt? Nummer in ERZ_FELDER, −1 = in keinem
export const erzZone = (x, y, z) => ERZ_FELDER.findIndex(F => { const q = imFeld(F, x, y, z); return q.d > ERZFELD.nah - 160 && q.d < ERZFELD.fern + 120 && q.w < ERZFELD.winkel + 0.12 && Math.abs(q.y - ERZFELD.y) < 420; });

const zufall = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ziehe = (r, g) => { const l = Object.entries(g).filter(x => x[1] > 0); let w = r() * l.reduce((a, x) => a + x[1], 0); for (const [id, n] of l) if ((w -= n) < 0) return id; return l[0][0]; };
const kugel = r => { const u = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a)]; };

// Der Bauplan: je Feld bis zu neun Gruppen aus einem Riesen, mittleren und kleinen Asteroiden. Immer derselbe, im Spielstand steht nur, was fehlt.
// { id, name, form 0–3, r Radius, p Mitte, q Drehung, ton Helligkeit, warm Farbstich, zone Nummer des Felds, gruppe, erze [Haupterz, Nebenerz], vorkommen [{ d Richtung, erz, n Brocken, w Drehung, s Größe }] }
// Das Hochofen-Feld ist das alte Feld aus 1.70: gleiche Steine an gleicher Stelle, damit abgebaute Brocken im Spielstand weiter stimmen. Neu ist dort nur, welches Erz drinsteckt
const PLAN = []; let ALLE = null;
export const asteroidenPlan = () => ALLE || (ALLE = ERZ_FELDER.flatMap((_, k) => feldPlan(k)));
export function feldPlan(zone) {
    if (PLAN[zone]) return PLAN[zone]; const A = ERZ_FELDER[zone], r = zufall(A.saat), L = [], F = ERZFELD, T = F.teile, fernfeld = A.gewichte.helium > 0, frei = (p, rad, luft) => L.every(a => Math.hypot(a.p[0] - p[0], a.p[1] - p[1], a.p[2] - p[2]) > a.r * 1.35 + rad * 1.35 + luft);
    const setze = (gruppe, art, rad, p, erze) => {
        const i = L.length, haupt = erze ? erze[0] : ziehe(r, A.gewichte), neben = erze ? erze[1] : ziehe(r, A.gewichte), q0 = kugel(r), w = r() * Math.PI, anzahl = Math.max(3, Math.min(13, Math.round(2 + rad * 0.20 + r() * 2))), vork = [];
        for (let k = 0, v = 0; k < anzahl && v < 400; v++) { const d = kugel(r); if (vork.some(x => x.d[0] * d[0] + x.d[1] * d[1] + x.d[2] * d[2] > 1 - 1.1 / anzahl)) continue; vork.push({ d, erz: r() < 0.68 ? haupt : neben, n: 3 + Math.floor(r() * 3), w: r() * 6.283, s: 0.85 + r() * 0.35 + Math.min(0.5, rad / 160) }); k++; }
        const mond = art === 'mond' && fernfeld; L.push({ id: A.ab + i, name: mond ? `Mondbrocken ${gruppe - 5}` : `${A.kurz}-${String(i + 1).padStart(2, '0')}`, art: art === 'mond' && !mond ? 'mittel' : art, form: art === 'riese' ? gruppe % 4 : Math.floor(r() * 4), r: rad, p, q: [q0[0] * Math.sin(w / 2), q0[1] * Math.sin(w / 2), q0[2] * Math.sin(w / 2), Math.cos(w / 2)], ton: 0.8 + r() * 0.4, warm: r(), zone, gruppe, erze: [haupt, neben], vorkommen: vork });
    };
    for (const g of A.gruppen) {
        const teil = Math.floor(g / 3), a = F.richtung + ((g % 3) - 1 + (teil % 2 ? 0.28 : -0.12)) * F.winkel * 0.78 + (r() - 0.5) * 0.06, dist = (T[teil] + T[teil + 1]) / 2 + (r() - 0.5) * 60, rad = A.riese[0] + r() * A.riese[1], m = [Math.cos(a) * dist, F.y + (r() - 0.5) * F.hoehe * 1.6, Math.sin(a) * dist];
        setze(g, 'riese', rad, m);
        for (const [zahl, r0, r1, art] of [[1, 11, 13, 'mond'], [6, 10, 26, 'mittel'], [5, 4, 9, 'klein']]) { if (art === 'mond' && teil < 2) continue;
            for (let k = 0, v = 0; k < zahl && v < 300; v++) { const q = r0 + (r1 - r0) * r() ** 1.6, d = kugel(r), ab = rad * 1.45 + q * 1.4 + 14 + r() * (art === 'klein' ? 70 : 105), p = [m[0] + d[0] * ab, m[1] + d[1] * ab * 0.55, m[2] + d[2] * ab], D = Math.hypot(...p); if (D < F.nah + q || D > F.fern + 60 - q || !frei(p, q, 7) || (teil < 2 && D > T[2] - q)) continue; setze(g, art, q, p, art === 'mond' ? (fernfeld ? ['helium', 'helium'] : ['platin', 'titan']) : null); k++; } }
    }
    for (const a of L) a.p = a.p.map((v, i) => v + A.kern[i]); return (PLAN[zone] = L);
}
// Was in einem Asteroiden steckt: { eisen: Stück, … } (weg = je Vorkommen eine Bitmaske der schon herausgebohrten Brocken)
export const inhalt = (a, weg = []) => { const o = leer(); a.vorkommen.forEach((v, k) => { for (let b = 0; b < v.n; b++) if (!((weg[k] | 0) & (1 << b))) o[v.erz] += ERZ[v.erz].stueck; }); return o; };
