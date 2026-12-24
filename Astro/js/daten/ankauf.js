// Astro räumt auf – Wer kauft Erz und Barren, und zu welchem Preis? (Teil 13, T13-4 und T13-6; ohne three.js, läuft auch in Node)
// Alle Ankaufstellen fragen hier nach: ankaufPreis(ort, ware, art) = Preis der nächsten Kiste, ankaufWert(ort, art, mengen) = Erlös für eine ganze Ladung. Barrenpreise bewegen sich (markt.js), der Rohpreis im Recycler und an der Raffinerie bleibt fest.
// ort: 'depot' (Recycler), 'raffinerie' (Waage), 'biber' (Nordstern-Werft), 'handel' (Handelsstation). art: 'erz' (roh) oder 'barren'. Verkauft wird immer über G.erzladung.verkaufen (js/erzkiste.js).
import { ERZE, ERZ, KISTE, rohpreis } from './erz.js';
import { faktor, summe } from './markt.js';

const alle = v => Object.fromEntries(ERZE.map(e => [e.id, v]));
// Zahl = Anteil vom Barrenpreis (beweglich), 'roh' = fester Rohpreis. Was nicht in der Liste steht, nimmt die Stelle nicht
export const ANKAUF = {
    depot: { name: 'Recycler', erz: alle('roh') },
    raffinerie: { name: "Nyra's Hochofen", erz: alle('roh') },
    biber: { name: 'Biber', barren: { eisen: 1, kupfer: 1, titan: 1 } },                                // Metall für neue Schiffe
    handel: { name: 'Groschens Markt', erz: alle(0.5), barren: { platin: 1, helium: 1 } },              // Handelsstation: was Biber nicht nimmt. Der Name steht nur hier (Arbeitstitel, bis Julian einen aussucht)
};
export const SCHROTT_ANTEIL = 0.9;                                          // Schrott aus dem Laderaum kauft die Handelsstation 10 % unter dem Recycler von Depot-01
const anteil = (ort, ware, art) => ((ANKAUF[ort] || {})[art] || {})[ware];
// ★ je volle Kiste ohne Markt, 0 = wird hier nicht gekauft
export function grundPreis(ort, ware, art = 'barren') { const a = anteil(ort, ware, art); return !a ? 0 : a === 'roh' ? rohpreis(ware) : Math.round(ERZ[ware].barren * a); }
export const beweglich = (ort, ware, art = 'barren') => typeof anteil(ort, ware, art) === 'number';
// ★ für die nächste volle Kiste
export function ankaufPreis(ort, ware, art = 'barren', jetzt = Date.now()) { const g = grundPreis(ort, ware, art); return beweglich(ort, ware, art) ? Math.round(g * faktor(ort, ware, art, jetzt) / 10) * 10 : g; }
export const waren = (ort, art = 'barren') => ERZE.map(e => e.id).filter(id => grundPreis(ort, id, art) > 0);
// Erlös für { eisen: Stück, … }: Bei großen Mengen sinkt der Preis schon während des Verkaufs
export const ankaufWert = (ort, art, o, jetzt = Date.now()) => Math.floor(ERZE.reduce((s, e) => { const n = ((o || {})[e.id] || 0) / KISTE.stueck, g = n > 0 ? grundPreis(ort, e.id, art) : 0; return s + (g ? g * (beweglich(ort, e.id, art) ? summe(ort, e.id, art, n, jetzt) : n) : 0); }, 0) + 1e-6);
