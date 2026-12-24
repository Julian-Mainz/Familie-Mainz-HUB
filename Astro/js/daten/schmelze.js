// Astro räumt auf – Schmelzaufträge der Raffinerie als Daten, ohne three.js (Teil 13, T13-4; läuft auch in Node).
// Drei Öfen, je Ofen eine Erzsorte. Aus einer Kiste Erz wird eine Kiste Barren. Der Auftrag trägt seinen Startzeitpunkt, deshalb schmilzt der Ofen weiter, wenn Astro wegfliegt oder das Spiel zu ist.
// Spielstand: st.schmelze = { oefen: [null | { erz, n: Stück, start: Zeit in ms, dauer: Sekunden }], lager: { eisen: Stück, … } }, st.barren = { an: Anzug, schiff: Laderaum } in Stück wie beim Erz.
import { ERZE, ERZ, KISTE, sauber } from './erz.js';

export const OEFEN = 3, OFEN_KISTEN = 120;                                  // so viel passt in einen Ofen
export const SCHMELZ_ZEIT = { grund: 120, kiste: 5 };                       // Sekunden: anheizen, dazu je Kiste

export const schmelzDauer = n => Math.round(SCHMELZ_ZEIT.grund + SCHMELZ_ZEIT.kiste * n / KISTE.stueck);
export const barrenWert = o => Math.floor(ERZE.reduce((a, e) => a + ((o || {})[e.id] || 0) / KISTE.stueck * e.barren, 0));             // voller Barrenpreis, wer wie viel zahlt steht in ankauf.js

export function schmelzeSauber(s) {
    s = s && typeof s === 'object' ? s : {}; const O = Array.isArray(s.oefen) ? s.oefen : [];
    return { oefen: Array.from({ length: OEFEN }, (_, i) => { const o = O[i]; return o && ERZ[o.erz] && o.n > 0 && isFinite(o.start) && isFinite(o.dauer) ? { erz: o.erz, n: Math.floor(o.n), start: +o.start, dauer: Math.max(1, +o.dauer), ...(o.gemeldet ? { gemeldet: 1 } : {}) } : null; }), lager: sauber(s.lager) };
}
// Stand eines Ofens: Anteil 0 bis 1 und Restzeit in Sekunden. Eine zurückgestellte Uhr hält den Ofen nicht an, sie fängt höchstens von vorn an
export function ofenStand(o, jetzt = Date.now()) { if (!o) return null; if (o.start > jetzt) o.start = jetzt; const s = (jetzt - o.start) / 1000, rest = Math.max(0, o.dauer - s); return { anteil: Math.min(1, s / o.dauer), rest, fertig: rest <= 0 }; }
// Ofen für einen neuen Auftrag: ein leerer, sonst ein fertiger (dessen Barren wandern ins Lager der Raffinerie), sonst -1
export function freierOfen(S, jetzt = Date.now()) { const i = S.oefen.findIndex(o => !o); return i >= 0 ? i : S.oefen.findIndex(o => ofenStand(o, jetzt).fertig); }
export function auftragStarten(S, erz, n, jetzt = Date.now()) {
    const i = freierOfen(S, jetzt); n = Math.min(Math.floor(n), OFEN_KISTEN * KISTE.stueck); if (i < 0 || n <= 0 || !ERZ[erz]) return null; const alt = S.oefen[i]; if (alt) S.lager[alt.erz] += alt.n;
    return (S.oefen[i] = { erz, n, start: jetzt, dauer: schmelzDauer(n) }) && { ofen: i, n };
}
// Was liegt zum Abholen bereit? (fertige Öfen und Lager)
export function abholbereit(S, jetzt = Date.now()) { const L = { ...S.lager }; for (const o of S.oefen) if (o && ofenStand(o, jetzt).fertig) L[o.erz] += o.n; return L; }
// Bis zu platz Stück mitnehmen, das Wertvollste zuerst. Fertige Öfen werden dabei frei, was nicht mitkommt, bleibt im Lager
export function abholen(S, platz, jetzt = Date.now()) {
    S.oefen.forEach((o, i) => { if (o && ofenStand(o, jetzt).fertig) { S.lager[o.erz] += o.n; S.oefen[i] = null; } }); const L = sauber(); let n = 0;
    for (const e of [...ERZE].reverse()) { const k = Math.min(S.lager[e.id], platz - n); if (k > 0) { S.lager[e.id] -= k; L[e.id] = k; n += k; } } return { n, L };
}
export const zeitText = s => { s = Math.ceil(s); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')} h` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`; };
