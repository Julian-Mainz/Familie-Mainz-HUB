// Astro räumt auf – Teil 14 (T14-2): die Seiten im Orbi außer der Sternkarte. Jede Seite baut ihr HTML aus dem Spielstand; O = der Orbi (js/orbi.js).
// Neue Seite: { id, name, html(O) } an SEITEN anhängen, Reiter und Zifferntaste kommen von selbst. Knöpfe: data-o="ziel:<Ort>" setzt das Ziel, data-o="zeig:<Ort>" zeigt ihn auf der Karte.
import { ROVER, passt } from './daten/rover.js';
import { ERZE, ERZ, KISTE, stueckIn, kistenText, rohpreis } from './daten/erz.js';
import { ofenStand, abholbereit, zeitText, SCHMELZ_ZEIT, OFEN_KISTEN } from './daten/schmelze.js';
import { laufende, titel, schritt, weg, LIEFER } from './daten/lieferung.js';
import { ANKAUF, ankaufPreis, ankaufWert, waren } from './daten/ankauf.js';
import { preisTabelle, preisMit, KAEUFER } from './handelstafeln.js';
import { MISSIONS, auftragJetzt, UP } from './data.js';
import { auftragTitel, fortschritt } from './daten/schrott.js';
import { SCHIFF_AUSBAU, ausbauStufe } from './ships.js';
import { reichweite, wegText } from './daten/karte.js';

const fmt = n => Math.floor(n).toLocaleString('de-DE'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), hex = c => '#' + c.toString(16).padStart(6, '0');
const uhr = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')} min`, kisten = n => `${kistenText(n)} ${n === KISTE.stueck ? 'Kiste' : 'Kisten'}`, liste = L => L.join(', ').replace(/, ([^,]*)$/, ' und $1'), namen = ids => liste(ids.map(id => ERZ[id].name));
const balken = (a, farbe) => `<div class="o-balken"><i style="width:${(Math.max(0, Math.min(1, a)) * 100).toFixed(1)}%${farbe ? `;background:${farbe}` : ''}"></i></div>`;
export const zielKnopf = (O, id, text) => O.zielId === id ? '<button type="button" class="o-knopf an" data-o="ziel:">Ziel löschen</button>' : `<button type="button" class="o-knopf" data-o="ziel:${id}">${text || 'Ziel setzen'}</button>`;
const summe = (a, b) => Object.fromEntries(ERZE.map(e => [e.id, a[e.id] + b[e.id]]));

function auftraege(O) {
    const G = O.G, st = G.state, m = auftragJetzt(st), L = laufende(st), t = st.tag, offen = st.liefer.liste.filter(a => a.status === 'offen' && !a.tafel).length;
    const haupt = m ? `<div class="o-karteikarte"><small>Kowalski · ${st.missionen.length + 1} von ${MISSIONS.length}</small><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p><b class="o-geld">${fmt(m.reward)} ★</b></div>` : '<div class="o-karteikarte"><small>Kowalski</small><h3>Alle Aufträge erledigt</h3><p>Jeden Tag gibt es drei neue Tagesaufträge.</p></div>';
    const lief = L.length ? L.map(a => { const s = schritt(a); return `<div class="o-karteikarte${a.rest < 180 ? ' eilig' : ''}"><small>${esc(weg(a))}</small><h3>${esc(titel(a))}</h3><p>Als Nächstes: ${esc(s.text)}</p>${balken(a.rest / a.zeit, a.rest < 180 ? '#ff6b5e' : '')}<div class="o-zeile"><span>noch <b>${uhr(a.rest)}</b></span><b class="o-geld">${fmt(a.lohn)} ★</b>${zielKnopf(O, s.ort)}</div></div>`; }).join('') : `<p class="o-leer">Gerade ist keine Lieferung unterwegs. ${offen === 1 ? 'Ein Auftrag hängt' : `${offen || 'Bald wieder neue'} Aufträge hängen`} an der Tafel im ${ANKAUF.handel.name}, bis zu ${LIEFER.laufend} gehen gleichzeitig.</p>${zielKnopf(O, 'handel', `Ziel: ${ANKAUF.handel.name}`)}`;
    const tag = t ? t.liste.map(a => { const p = fortschritt(st, a), wie = { fertig: 'erledigt', verpasst: 'verpasst', laeuft: `noch ${uhr(a.rest)}` }[a.status] || `${uhr(a.zeit)} Zeit`; return `<div class="o-tag ${a.status}"><span><b>${esc(auftragTitel(a))}</b><small>${wie}</small></span><b class="o-geld">${fmt(a.lohn)} ★</b>${a.status === 'laeuft' ? balken(p) : ''}</div>`; }).join('') + (t.liste.some(a => a.status === 'offen') ? '<p class="o-klein">Annehmen geht bei Kowalski in Depot-01.</p>' : '') : '<p class="o-leer">Tagesaufträge gibt es, sobald du die Station mitbetreibst.</p>';
    return `<div class="o-spalten"><section><h2>Auftrag</h2>${haupt}<h2>Heute</h2>${tag}</section><section><h2>Lieferungen</h2>${lief}</section></div>`;
}
function preise(O) {
    const st = O.G.state, erz = summe(st.erz.an, st.erz.schiff), bar = summe(st.barren.an, st.barren.schiff), z = (farbe, name, n, wo, w) => `<div class="o-ware" style="--c:${farbe}"><span><b>${name}</b><small>${n}</small></span><span><b class="o-geld">${fmt(w)} ★</b><small>${wo}</small></span></div>`, L = [];
    for (const e of ERZE) { if (bar[e.id]) { const o = KAEUFER[e.id]; L.push(z(hex(e.farbe), `${e.name}-Barren`, kisten(bar[e.id]), `bei ${o === 'handel' ? ANKAUF.handel.wer : ANKAUF[o].name}`, ankaufWert(o, 'barren', { [e.id]: bar[e.id] }))); } if (erz[e.id]) L.push(z(hex(e.farbe), `${e.name}-Erz`, kisten(erz[e.id]), 'als Barren wert', erz[e.id] / KISTE.stueck * e.barren)); }
    const rec = UP.rec.vals[st.up.rec], schrott = (st.bag.value + (st.cargo ? st.cargo.value : 0)) * rec, n = st.bag.n + (st.cargo ? st.cargo.n : 0); if (n) L.push(z('#a3b3bc', 'Schrott', `${fmt(n)} Teile`, 'im Recycler von Depot-01', schrott));
    return `<div class="o-spalten breit"><section><h2>Was zahlt wer?</h2>${preisTabelle()}<p class="o-klein">Barrenpreise bewegen sich. Wer viel auf einmal verkauft, drückt den Preis, nach etwa 40 Minuten hat er sich zur Hälfte erholt. Rohes Erz bringt nur etwa die Hälfte.</p></section><section><h2>Das hast du dabei</h2>${L.join('') || '<p class="o-leer">Gerade nichts zum Verkaufen.</p>'}</section></div>`;
}
// Welcher Schritt beim Raffinieren ist gerade dran? 0 = Erz holen … 4 = verkaufen
export function schmelzSchritt(st, jetzt = Date.now()) {
    const erz = stueckIn(st.erz.an) + stueckIn(st.erz.schiff), bar = stueckIn(st.barren.an) + stueckIn(st.barren.schiff); if (stueckIn(abholbereit(st.schmelze, jetzt))) return 3; if (bar) return 4; if (erz) return 1; return st.schmelze.oefen.some(Boolean) ? 2 : 0;
}
function oefen(O) {
    const G = O.G, st = G.state, S = st.schmelze, jetzt = Date.now(), da = abholbereit(S, jetzt), n = stueckIn(da), dran = schmelzSchritt(st, jetzt), bar = summe(st.barren.an, st.barren.schiff), zuBiber = waren('biber').some(id => bar[id]), zuGroschen = waren('handel').some(id => bar[id]);
    const O3 = S.oefen.map((o, i) => { const s = ofenStand(o, jetzt); return `<div class="o-ofen${s ? s.fertig ? ' fertig' : ' an' : ''}" style="--c:${o ? hex(ERZ[o.erz].farbe) : 'transparent'}"><small>Ofen ${i + 1}</small><h3>${o ? ERZ[o.erz].name : 'frei'}</h3><p>${o ? `${kisten(o.n)} · ${s.fertig ? '<b>fertig</b>' : `noch <b>${zeitText(s.rest)}</b>`}` : 'wartet auf Erz'}</p>${balken(s ? s.anteil : 0, s && s.fertig ? '#5fe08a' : '#ffa22e')}</div>`; }).join('');
    const SCHRITTE = [
        ['Erz holen', 'Flieg zu einem Asteroidenfeld, das Hochofen-Feld liegt am nächsten am Ofen. Zu Fuß bohrst du mit dem Bohrer und ziehst bis zu drei Kisten. Ein Bergbauschiff von Eisenhart füllt gleich den ganzen Laderaum.', 'erz'],
        ["Zu Nyra's Hochofen bringen", 'Lande direkt dort, dann zählt alles im Laderaum mit. Die Schmelzmeisterei ist links neben der Halle.', 'raffinerie'],
        ['Einschmelzen', `Stell dich vor den Bildschirm der Schmelzmeisterei und drück F. Bei deinem Erz auf „Einschmelzen“ klicken. Je Ofen eine Sorte, bis ${OFEN_KISTEN} Kisten. Dauert ${SCHMELZ_ZEIT.grund / 60} Minuten und ${SCHMELZ_ZEIT.kiste} Sekunden je Kiste, auch wenn du wegfliegst oder das Spiel zu ist.`, null],
        ['Barren abholen', 'Am selben Bildschirm auf „In den Laderaum“ klicken. Ohne Schiff kommen die Kisten an den Anzug.', 'raffinerie'],
        ['Barren verkaufen', `${namen(waren('biber'))} kauft Biber auf der Nordstern-Werft. ${namen(waren('handel'))} kauft Groschen im ${ANKAUF.handel.name}.`, zuGroschen && !zuBiber ? 'handel' : 'werft'],
    ];
    return `<div class="o-spalten breit"><section><h2>So wird aus Erz Geld</h2><ol class="o-schritte">${SCHRITTE.map(([t, d, ort], i) => `<li class="${i === dran ? 'dran' : ''}"><b>${t}</b><p>${d}</p>${i === dran && ort ? zielKnopf(O, ort) : ''}</li>`).join('')}</ol></section>
        <section><h2>Öfen in ${G.raff.name}</h2>${O3}<h2>Zum Abholen</h2>${n ? ERZE.filter(e => da[e.id]).map(e => `<div class="o-ware" style="--c:${hex(e.farbe)}"><span><b>${e.name}-Barren</b><small>${kisten(da[e.id])}</small></span><span><b class="o-geld">${preisMit(KAEUFER[e.id], e.id)}</b><small>je Kiste</small></span></div>`).join('') : '<p class="o-leer">Noch nichts fertig.</p>'}<p class="o-klein">Lohnt sich: Eine Kiste Titan bringt roh ${fmt(rohpreis('titan'))} ★, als Barren rund ${fmt(ERZ.titan.barren)} ★.</p></section></div>`;
}
export function schiffWo(O) {
    const G = O.G, st = G.state; if (G.flying || (G.bord.an && G.bord.imAll)) return 'Du bist an Bord'; if (st.shipAt === 'hangar') return `Steht in Depot-01${st.shipPad ? ` auf Pad ${st.shipPad}` : ''}`;
    const o = G.orte.find(x => x.kennung === st.shipAt); if (o) return `Steht bei: ${o.name}`; if (st.shipAt === 'boden') return `Steht auf dem Planeten, ${G.boden.figur}`; return `Wartet im All, ${wegText(O.wegZu('schiff'))} von dir`;
}
function schiff(O) {
    const G = O.G, st = G.state, F = G.flight, d = G.shipDef(st.shipSel); if (!d) return '<div class="o-mitte"><h3>Noch kein Schiff</h3><p class="o-leer">Luxx im Hangar von Depot-01 verkauft dir dein erstes. Der Kehrfix K1 ist der günstigste.</p></div>';
    const fuel = (st.shipFuel || {})[d.id] ?? 1, fak = art => 1 + SCHIFF_AUSBAU.find(x => x.id === art).faktor * ausbauStufe(st, d.id, art), cap = Math.round(d.cargo * fak('lader')), W = { tempo: d.speed, tank: d.tank * fak('tank'), spar: d.spar || 0 }, bel = F.belegt, inh = [];
    if (st.cargo && st.cargo.n) inh.push(['Schrott', `${fmt(st.cargo.n)} Teile`]); for (const e of ERZE) { if (st.erz.schiff[e.id]) inh.push([`${e.name}-Erz`, kisten(st.erz.schiff[e.id])]); if (st.barren.schiff[e.id]) inh.push([`${e.name}-Barren`, kisten(st.barren.schiff[e.id])]); } for (const a of laufende(st)) if (a.geladen) inh.push(['Fracht', titel(a)]);
    const andere = (st.ships || []).filter(id => id !== d.id && G.shipDef(id));
    return `<div class="o-spalten"><section><h2>Dein Schiff</h2><div class="o-karteikarte gross"><small>${esc(d.sub || '')}</small><h3>${esc(d.name)}</h3><p>${esc(schiffWo(O))}</p>${st.shipAt === 'space' && !G.flying ? `<div class="o-zeile">${zielKnopf(O, 'schiff')}<button type="button" class="o-knopf" data-o="zeig:schiff">Auf der Karte zeigen</button></div>` : ''}</div>
            <div class="o-wert"><span>Tank</span><b>${Math.round(fuel * 100)} %</b>${balken(fuel, fuel < 0.2 ? '#ff6b5e' : '')}<small>reicht im Reiseflug noch für rund ${wegText(Math.round(reichweite(fuel, W) / 1000) * 1000).replace(',0', '')}</small></div>
            <div class="o-wert"><span>Laderaum</span><b>${fmt(bel / KISTE.teile)} von ${fmt(cap / KISTE.teile)} Kisten</b>${balken(bel / cap, bel >= cap ? '#ffa22e' : '')}</div>
            <div class="o-wert"><span>Tempo</span><b>${fmt(d.speed)} m/s</b><small>im Reiseflug bis ${fmt(d.speed * 3)} m/s</small></div></section>
        <section><h2>An Bord</h2>${st.rover.hat ? `<div class="o-ware"><span><b>Rover ${ROVER.name}</b></span><span>${G.rover.aus ? `steht draußen, ${G.rover.kisten ? kisten(G.rover.kisten) + ' geladen' : 'leer'}` : passt(d) ? 'im Laderaum' : 'passt hier nicht hinein'}</span></div>` : ''}${inh.map(([a, b]) => `<div class="o-ware"><span><b>${esc(a)}</b></span><span>${esc(b)}</span></div>`).join('') || '<p class="o-leer">Der Laderaum ist leer.</p>'}${andere.length ? `<h2>Außerdem in deiner Flotte</h2><p class="o-leer">${esc(liste(andere.map(id => G.shipDef(id).name)))}. Holen kannst du sie im Hangar oder bei jeder Station.</p>` : ''}</section></div>`;
}
export const SEITEN = [{ id: 'karte', name: 'Sternkarte' }, { id: 'auftraege', name: 'Aufträge', html: auftraege }, { id: 'preise', name: 'Preise', html: preise }, { id: 'oefen', name: 'Öfen', html: oefen }, { id: 'schiff', name: 'Schiff', html: schiff }];
