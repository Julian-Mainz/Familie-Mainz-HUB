// Astro räumt auf – Wer kauft Erz und Barren, und zu welchem Preis? (Teil 13, T13-4; ohne three.js, läuft auch in Node)
// Alle Ankaufstellen fragen hier nach: ankaufPreis(ort, ware, art). Heute sind die Preise fest, bewegliche Preise (T13-6) gehören in diese eine Funktion.
// ort: 'depot' (Recycler), 'raffinerie' (Waage), 'biber' (Nordstern-Werft). art: 'erz' (roh) oder 'barren'. Verkauft wird immer über G.erzladung.verkaufen (js/erzkiste.js).
import { ERZE, ERZ, KISTE, rohpreis } from './erz.js';

const ALLES = Object.fromEntries(ERZE.map(e => [e.id, 'roh']));
// Zahl = Anteil vom Barrenpreis, 'roh' = fester Rohpreis. Was nicht in der Liste steht, nimmt die Stelle nicht
export const ANKAUF = {
    depot: { name: 'Recycler', erz: ALLES },
    raffinerie: { name: "Nyra's Hochofen", erz: ALLES, barren: { platin: 0.8, helium: 0.8 } },          // Platin und Helium-3, bis es die Handelsstation gibt (T13-7)
    biber: { name: 'Biber', barren: { eisen: 1, kupfer: 1, titan: 1 } },                                // Metall für neue Schiffe, zum vollen Preis
};
// ★ je volle Kiste, 0 = wird hier nicht gekauft
export function ankaufPreis(ort, ware, art = 'barren') { const a = ((ANKAUF[ort] || {})[art] || {})[ware]; return !a ? 0 : a === 'roh' ? rohpreis(ware) : Math.round(ERZ[ware].barren * a); }
export const waren = (ort, art = 'barren') => ERZE.map(e => e.id).filter(id => ankaufPreis(ort, id, art) > 0);
export const ankaufWert = (ort, art, o) => Math.floor(ERZE.reduce((s, e) => s + ((o || {})[e.id] || 0) / KISTE.stueck * ankaufPreis(ort, e.id, art), 0));
