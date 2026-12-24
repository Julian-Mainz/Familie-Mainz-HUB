// Astro räumt auf – Tafeln und Preislisten der Handelsstation (Teil 13, T13-6 und T13-7): große Kurstafel über dem Portal und in der Halle, Ankauf, Aufträge. Malt nur, alle Werte kommen von außen.
import { ERZE, ERZ } from './daten/erz.js';
import { ANKAUF, ankaufPreis, grundPreis } from './daten/ankauf.js';
import { trend, verlauf } from './daten/markt.js';

const G = '#140b07', FELD = '#22130c', LINIE = '#4a2c18', GOLD = '#e0ac4c', LICHT = '#ffcf86', TEXT = '#f6e8cd', MATT = '#b1916c', AUF = '#a5dd7f', AB = '#ff8f73';
const fmt = n => Math.round(n).toLocaleString('de-DE'), F = (g, h) => `${g} ${Math.max(8, Math.round(h))}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`, hex = c => '#' + c.toString(16).padStart(6, '0');
const text = (c, t, x, y, h, farbe = TEXT, wo = 'left', breit, g = 700) => { c.fillStyle = farbe; c.font = F(g, h); c.textAlign = wo; c.textBaseline = 'middle'; c.fillText(t, x, y, breit); c.textAlign = 'left'; };
function pfeil(c, x, y, h, t) { c.fillStyle = t > 0 ? AUF : t < 0 ? AB : MATT; c.beginPath(); if (!t) { c.rect(x - h * .4, y - h * .08, h * .8, h * .16); } else { c.moveTo(x, y - t * h * .42); c.lineTo(x + h * .42, y + t * h * .36); c.lineTo(x - h * .42, y + t * h * .36); } c.fill(); }
function grund(c, w, h, titel, rechts, kopf) { c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = FELD; c.fillRect(0, 0, w, h * kopf); c.fillStyle = GOLD; c.fillRect(0, h * kopf, w, Math.max(2, h * .008)); text(c, titel, w * .02, h * kopf * .53, h * kopf * .66, LICHT); if (rechts) text(c, rechts, w * .98, h * kopf * .55, h * kopf * .42, MATT, 'right', undefined, 600); }
// Wo bringt ein Barren am meisten? Biber nimmt Metall, die Handelsstation den Rest
export const KAEUFER = Object.fromEntries(ERZE.map(e => [e.id, grundPreis('biber', e.id) ? 'biber' : 'handel']));
function linie(c, x, y, w, h, werte, farbe) {
    const lo = Math.min(...werte) - .02, hi = Math.max(...werte) + .02, P = i => [x + w * i / (werte.length - 1), y + h * (1 - (werte[i] - lo) / (hi - lo))]; c.beginPath(); werte.forEach((_, i) => c[i ? 'lineTo' : 'moveTo'](...P(i))); c.strokeStyle = farbe; c.lineWidth = Math.max(2, h * .07); c.lineJoin = 'round'; c.stroke(); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.globalAlpha = .16; c.fillStyle = farbe; c.fill(); c.globalAlpha = 1; const [a, b] = P(werte.length - 1); c.beginPath(); c.arc(a, b, h * .1, 0, 7); c.fillStyle = farbe; c.fill();
}
// Kurstafel: fünf Spalten, je Ware Preis, Richtung, Verlauf der letzten sechs Stunden und wer kauft
export function maleKurse(c, w, h) {
    grund(c, w, h, 'BARREN HEUTE', '★ je Kiste, Verlauf über 6 Stunden', .2); const b = w * .96 / 5;
    ERZE.forEach((e, i) => { const o = KAEUFER[e.id], x = w * .02 + i * b, y = h * .25, p = ankaufPreis(o, e.id), t = trend(o, e.id); c.fillStyle = FELD; c.fillRect(x + b * .02, y, b * .96, h * .71); c.fillStyle = hex(e.farbe); c.fillRect(x + b * .02, y, b * .96, h * .022);
        text(c, e.name.toUpperCase(), x + b * .07, y + h * .1, h * .1, TEXT, 'left', b * .8); text(c, fmt(p), x + b * .07, y + h * .27, h * .19, LICHT, 'left', b * .7); pfeil(c, x + b * .88, y + h * .27, h * .13, t); linie(c, x + b * .07, y + h * .39, b * .86, h * .16, verlauf(o, e.id), t > 0 ? AUF : t < 0 ? AB : GOLD); text(c, o === 'biber' ? 'kauft Biber' : 'kaufen wir', x + b * .07, y + h * .64, h * .068, MATT, 'left', b * .86, 600); });
}
// v = { zeilen: [{ name, farbe, preis, t, hat }], schrott, wert }
export function maleAnkauf(c, w, h, v) {
    grund(c, w, h, 'WIR KAUFEN', '★ je Kiste', .14); const z = h * .098; v.zeilen.forEach((q, i) => { const y = h * .175 + i * z; c.fillStyle = i % 2 ? G : FELD; c.fillRect(w * .02, y, w * .96, z); c.fillStyle = q.farbe; c.fillRect(w * .02, y, w * .01, z); text(c, q.name, w * .05, y + z * .53, z * .62, TEXT, 'left', w * .4); if (q.hat) text(c, q.hat, w * .63, y + z * .53, z * .46, GOLD, 'right', w * .2, 600); text(c, fmt(q.preis), w * .9, y + z * .53, z * .68, LICHT, 'right'); pfeil(c, w * .945, y + z * .5, z * .5, q.t); });
    c.fillStyle = GOLD; c.fillRect(0, h * .89, w, h * .11); text(c, v.wert ? `Deine Ladung: ${fmt(v.wert)} ★` : 'Nichts dabei, was wir kaufen', w * .02, h * .948, h * .062, G); text(c, 'F: verkaufen', w * .98, h * .948, h * .052, G, 'right');
}
// v = [{ titel, weg, lohn, zeit, laeuft }]
export function maleAuftraege(c, w, h, v) {
    grund(c, w, h, 'LIEFERAUFTRÄGE', `${v.filter(a => !a.laeuft).length} offen`, .14); const z = h * .15; v.slice(0, 5).forEach((a, i) => { const y = h * .165 + i * z; c.fillStyle = a.laeuft ? '#3a2410' : FELD; c.fillRect(w * .02, y, w * .96, z * .92); c.fillStyle = a.laeuft ? LICHT : LINIE; c.fillRect(w * .02, y, w * .01, z * .92); text(c, a.titel, w * .05, y + z * .3, z * .38, TEXT, 'left', w * .62); text(c, a.weg, w * .05, y + z * .67, z * .28, MATT, 'left', w * .62, 600); text(c, `${fmt(a.lohn)} ★`, w * .96, y + z * .3, z * .42, LICHT, 'right', w * .28); text(c, a.zeit, w * .96, y + z * .68, z * .28, a.laeuft ? LICHT : MATT, 'right', w * .28, 600); });
    if (!v.length) text(c, 'Gerade nichts da. Bald gibt es Nachschub.', w * .5, h * .5, h * .06, MATT, 'center'); text(c, 'F: Aufträge ansehen', w * .02, h * .955, h * .05, GOLD); }
// Preisvergleich für Dialoge und das Sektorenfenster
const richtung = t => t > 0 ? '<i class="auf" title="steigt">▲</i>' : t < 0 ? '<i class="ab" title="fällt">▼</i>' : '<i title="bleibt etwa gleich">■</i>';
export const preisMit = (ort, id, art = 'barren') => `${fmt(ankaufPreis(ort, id, art))} ★ ${richtung(trend(ort, id, art))}`;
export function preisTabelle() {
    const zelle = (ort, id, art) => { const p = ankaufPreis(ort, id, art); return `<td>${p ? art === 'erz' && ort !== 'handel' ? `${fmt(p)} ★` : preisMit(ort, id, art) : '–'}</td>`; };
    return `<table class="kurse"><tr><th>★ je Kiste</th><th>Barren<br>${ANKAUF.biber.name}</th><th>Barren<br>${ANKAUF.handel.name}</th><th>Erz roh<br>${ANKAUF.handel.name}</th><th>Erz roh<br>sonst überall</th></tr>${ERZE.map(e => `<tr style="--c:${hex(e.farbe)}"><td>${ERZ[e.id].name}</td>${zelle('biber', e.id, 'barren')}${zelle('handel', e.id, 'barren')}${zelle('handel', e.id, 'erz')}${zelle('raffinerie', e.id, 'erz')}</tr>`).join('')}</table>`;
}
