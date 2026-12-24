// Astro räumt auf – Der Markt: Preise bewegen sich (Teil 13, T13-6; ohne three.js, läuft auch in Node).
// Zwei Dinge bewegen einen Preis: der Kurs (jede Station und jede Ware schwankt langsam für sich, immer gleich für dieselbe Uhrzeit) und Astros eigene Verkäufe.
// Wer viel vom Gleichen an einer Stelle verkauft, drückt dort den Preis. Der Druck halbiert sich alle MARKT.halb Sekunden, auch wenn das Spiel zu ist.
// Spielstand: st.markt = { 'biber:barren:eisen': [Druck in Kisten, Zeit in ms], … }. Wer was zu welchem Grundpreis kauft, steht in ankauf.js.
import { ERZE, KISTE } from './erz.js';

export const MARKT = {
    boden: 0.5,                 // tiefer als die Hälfte fällt der Preis durch eigene Verkäufe nie
    halb: 2400,                 // Sekunden, bis die Hälfte des Drucks weg ist
    welle: 0.1,                 // so weit schwankt der Kurs von selbst nach oben und unten
    menge: { eisen: 280, kupfer: 240, titan: 160, platin: 80, helium: 40 },     // Kisten: je größer, desto langsamer fällt der Preis. So lohnen sich auch volle Laderäume großer Bergbauschiffe
};
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const schluessel = (ort, ware, art) => `${ort}:${art}:${ware}`;

let AKTIV = {};                                                            // Markt des laufenden Spielstands
export function marktSauber(m) { const o = {}; if (m && typeof m === 'object') for (const [k, v] of Object.entries(m)) if (Array.isArray(v) && v[0] > 0 && isFinite(v[0]) && isFinite(v[1])) o[k] = [Math.min(+v[0], 2000), +v[1]]; return o; }
// Spielstand anmelden, danach rechnen alle Preise mit seinen Verkäufen
export function marktAnmelden(st) { return (AKTIV = st.markt = marktSauber(st.markt)); }

// Kurs um 1 herum: eine lange und eine kurze Welle, für jede Ware an jedem Ort anders versetzt
export function kurs(ort, ware, art = 'barren', jetzt = Date.now()) {
    const k = schluessel(ort, ware, art), t = jetzt / 1000, lang = 9000 + hash(k + 'a') * 7200, kurz = 2700 + hash(k + 'b') * 1500;
    return 1 + MARKT.welle * (0.65 * Math.sin(t / lang * 6.2832 + hash(k + 'c') * 6.2832) + 0.35 * Math.sin(t / kurz * 6.2832 + hash(k + 'd') * 6.2832));
}
// Druck in Kisten: so viel hat Astro dort zuletzt verkauft. Vor dem letzten Verkauf und bei zurückgestellter Uhr gilt der volle Wert nicht mehr als einmal
export function druck(ort, ware, art = 'barren', jetzt = Date.now()) { const d = AKTIV[schluessel(ort, ware, art)]; return d ? d[0] * 0.5 ** (Math.max(0, jetzt - d[1]) / 1000 / MARKT.halb) : 0; }
// Anteil vom Grundpreis für die nächste Kiste
export const faktor = (ort, ware, art = 'barren', jetzt = Date.now()) => kurs(ort, ware, art, jetzt) * (MARKT.boden + (1 - MARKT.boden) * Math.exp(-druck(ort, ware, art, jetzt) / MARKT.menge[ware]));
// Wert von n Kisten in Grundpreisen: Der Preis sinkt schon während des Verkaufs, nicht erst danach
export function summe(ort, ware, art, n, jetzt = Date.now()) { const S = MARKT.menge[ware], p = druck(ort, ware, art, jetzt); return kurs(ort, ware, art, jetzt) * (MARKT.boden * n + (1 - MARKT.boden) * S * (Math.exp(-p / S) - Math.exp(-(p + n) / S))); }
export function verkauft(ort, art, mengen, jetzt = Date.now()) { for (const e of ERZE) { const n = ((mengen || {})[e.id] || 0) / KISTE.stueck; if (n > 0) AKTIV[schluessel(ort, e.id, art)] = [+(druck(ort, e.id, art, jetzt) + n).toFixed(3), jetzt]; } }
// Wohin geht der Preis in der nächsten halben Stunde? 1 steigt, -1 fällt, 0 bleibt etwa gleich
export function trend(ort, ware, art = 'barren', jetzt = Date.now()) { const q = faktor(ort, ware, art, jetzt + 1800e3) / faktor(ort, ware, art, jetzt); return q > 1.012 ? 1 : q < 0.988 ? -1 : 0; }
// Verlauf der letzten Stunden für die Kurstafel, als Anteile vom Grundpreis (alt → neu)
export function verlauf(ort, ware, art = 'barren', stunden = 6, punkte = 40, jetzt = Date.now()) {
    const d = AKTIV[schluessel(ort, ware, art)], S = MARKT.menge[ware]; return Array.from({ length: punkte }, (_, i) => { const t = jetzt - (1 - i / (punkte - 1)) * stunden * 3600e3, p = d && t >= d[1] ? druck(ort, ware, art, t) : 0; return kurs(ort, ware, art, t) * (MARKT.boden + (1 - MARKT.boden) * Math.exp(-p / S)); });
}
