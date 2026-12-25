// Astro räumt auf – Lieferaufträge als Daten (Teil 13, T13-6; ohne three.js, läuft auch in Node). Spielseite: js/auslieferung.js, Auftragstafel: Handelsstation (js/handelsstation.js).
// Zwei Arten: 'fracht' = fertige Kisten von einer Station zur anderen fahren (braucht ein Schiff), 'barren' = eine Station bestellt Barren, die Astro selbst besorgt.
// Geladen und abgeliefert wird von selbst, sobald Astro an der richtigen Station steht. Die Zeit läuft nur, solange gespielt wird. Wer sie verpasst, verliert nur den Auftrag.
// Spielstand: st.liefer = { liste: [{ id, art, was | ware, n: Kisten, von, ziel, lohn, zeit, rest, status: 'offen' | 'laeuft', da: gelieferte Stücke, geladen, seit }], neu: Zeit des nächsten Angebots, nr }
import { ERZE, ERZ, KISTE } from './erz.js';
import { ANKAUF } from './ankauf.js';
import { ORTE, wegZwischen } from './orte.js';
import { POSTEN } from './posten.js';

export const LIEFER = { angebote: 5, laufend: 3, neuAlle: 600, altNach: 7200, fracht: 1500, barren: 4500, je_km: 1400, barren_km: 400, zuschlag: 1.3, boden: 1.35, posten: 3 };     // neuAlle/altNach in Sekunden (Uhrzeit), fracht/barren = Frist in Sekunden Spielzeit; boden = Aufschlag, weil Landen auf dem Planeten länger dauert; posten = Angebote an Floras Tafel
// Kennung der Stationen wie in js/ort.js; bei = „abholen …“, nach = „bring es …“
export const ZIELE = {
    depot: { name: 'Depot-01', bei: 'bei Depot-01', nach: 'zu Depot-01', p: ORTE.depot.p }, werft: { name: 'Nordstern-Werft', bei: 'bei der Nordstern-Werft', nach: 'zur Nordstern-Werft', p: ORTE.werft.p },
    raffinerie: { name: ANKAUF.raffinerie.name, bei: `bei ${ANKAUF.raffinerie.name}`, nach: `zu ${ANKAUF.raffinerie.name}`, p: ORTE.raffinerie.p }, handel: { get name() { return ANKAUF.handel.name; }, get bei() { return `im ${ANKAUF.handel.name}`; }, get nach() { return `zum ${ANKAUF.handel.name}`; }, p: ORTE.handel.p },
    posten: { name: `${POSTEN.name} ${POSTEN.ruf}`, bei: `beim ${POSTEN.name}`, nach: `zum ${POSTEN.name}` },          // auf dem Planeten (js/posten.js): Das Schiff muss auf dem Landeplatz davor stehen
};
export const strecke = (a, b) => wegZwischen(a, b) / 1000;     // Weg um den Planeten in km
const FRACHT = [
    ['handel', 'depot', ['Kaffee und Nudeln', 'Saatgut für den Garten', 'Kissen und Decken', 'Gewürze und Tee']], ['handel', 'werft', ['Honig und Holzleim', 'Lack in 40 Farben', 'Polsterstoff']], ['handel', 'raffinerie', ['Schamottsteine', 'Arbeitshandschuhe', 'Eintopf in Dosen']],
    ['depot', 'handel', ['Gebrauchte Solarzellen', 'Recycelte Kabel', 'Fundstücke aus dem Schrottfeld']], ['werft', 'handel', ['Schiffsmodelle aus Holz', 'Reste vom Rumpfbau']], ['raffinerie', 'handel', ['Schlackesteine', 'Gussformen']], ['raffinerie', 'werft', ['Niete und Bolzen', 'Stahlplatten']],
    ['handel', 'posten', ['Blumenerde', 'Saatgut', 'Dünger und Gießkannen']], ['depot', 'posten', ['Wasserfilter', 'Ersatzscheiben für die Kuppel', 'Post und Kaffee']], ['raffinerie', 'posten', ['Heizrohre', 'Winkel und Schrauben']], ['posten', 'handel', ['Frischer Salat', 'Tomaten', 'Topfpflanzen']], ['posten', 'depot', ['Kräuter für die Kantine', 'Sonnenblumen']],
];
const BESTELLT = [['werft', ['eisen', 'kupfer', 'titan'], 'Biber baut an einem neuen Rumpf'], ['depot', ['kupfer', 'titan', 'eisen'], 'Kowalski flickt die Außenhülle'], ['handel', ['platin', 'helium'], 'Ein Sammler zahlt gut'], ['handel', ['titan', 'kupfer', 'eisen'], 'Eine Kundin vom Mars wartet darauf'], ['posten', ['kupfer', 'eisen', 'titan'], 'Flora baut neue Rohre für das Gewächshaus']];
const HOECHSTENS = { eisen: 24, kupfer: 20, titan: 14, platin: 8, helium: 4 };
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))], runde = v => Math.max(500, Math.round(v / 500) * 500);

// Was kann dieser Spieler überhaupt? laderaum = Kisten, die in sein größtes Schiff passen (0 = noch keins)
// nur = Kennung einer Station: Das Angebot hängt an ihrer eigenen Tafel und hat mit ihr zu tun
export function neuesAngebot(st, laderaum, jetzt = Date.now(), r = Math.random, nur = null) {
    const L = st.liefer, id = L.nr = (L.nr || 0) + 1, offen = L.liste.filter(a => a.status === 'offen' && (a.tafel || null) === nur), wege = nur ? FRACHT.filter(f => f[0] === nur || f[1] === nur) : FRACHT, kennt = ERZE.map(e => e.id).filter(e => e === 'eisen' || e === 'kupfer' || (st.erzArten || []).includes(e)), grund = { id, status: 'offen', da: 0, seit: jetzt, ...(nur ? { tafel: nur } : {}) };
    const fracht = laderaum >= 2 && offen.filter(a => a.art === 'fracht').length < 3 && r() < 0.62;
    if (fracht) {
        let [von, ziel, was] = pick(wege, r); for (let v = 0; v < 8 && offen.some(a => a.von === von && a.ziel === ziel); v++) [von, ziel, was] = pick(wege, r);
        const n = Math.max(1, Math.min(480, Math.round(laderaum * (0.35 + r() * 0.6)))); return { ...grund, art: 'fracht', was: pick(was, r), von, ziel, n, zeit: LIEFER.fracht, lohn: runde(LIEFER.je_km * strecke(von, ziel) * n ** 0.42 * (von === 'posten' || ziel === 'posten' ? LIEFER.boden : 1)) };
    }
    const wahl = BESTELLT.filter(b => (!nur || b[0] === nur) && b[1].some(w => kennt.includes(w))); let [ziel, waren, wer] = pick(wahl, r), ware = pick(waren.filter(w => kennt.includes(w)), r); for (let v = 0; v < 8 && offen.some(a => a.ziel === ziel && a.ware === ware); v++) { [ziel, waren, wer] = pick(wahl, r); ware = pick(waren.filter(w => kennt.includes(w)), r); }
    const max = laderaum ? Math.min(HOECHSTENS[ware] * (laderaum > 100 ? 2 : 1), Math.max(3, laderaum)) : Math.min(3, HOECHSTENS[ware]), n = Math.max(1, Math.round(max * (0.4 + r() * 0.6)));
    return { ...grund, art: 'barren', ware, wer, ziel, n, zeit: LIEFER.barren, lohn: runde(ERZ[ware].barren * n * LIEFER.zuschlag + LIEFER.barren_km * strecke('raffinerie', ziel)) };
}
// Tafel auffüllen: anfangs voll, danach alle zehn Minuten ein neues Angebot; liegen gebliebene verschwinden nach zwei Stunden. Gibt true zurück, wenn sich etwas geändert hat
export function angebote(st, laderaum, jetzt = Date.now(), r = Math.random) {
    const L = st.liefer, vor = L.liste.length; if (L.neu > jetzt + LIEFER.neuAlle * 1000) L.neu = jetzt; L.liste = L.liste.filter(a => a.status !== 'offen' || a.tafel || (jetzt - a.seit < LIEFER.altNach * 1000 && a.seit <= jetzt + 60000)); let neu = L.liste.length !== vor; const offen = () => L.liste.filter(a => a.status === 'offen' && !a.tafel).length;
    if (!L.neu) { while (offen() < LIEFER.angebote) L.liste.push(neuesAngebot(st, laderaum, jetzt, r)); L.neu = jetzt + LIEFER.neuAlle * 1000; return true; }
    for (; L.neu <= jetzt; L.neu += LIEFER.neuAlle * 1000) { if (offen() >= LIEFER.angebote) { L.neu = jetzt + LIEFER.neuAlle * 1000; break; } L.liste.push(neuesAngebot(st, laderaum, jetzt, r)); neu = true; } return neu;
}
// Floras Tafel am Außenposten: genauso, nur kleiner und mit eigener Uhr (P = st.posten)
export function postenAngebote(st, P, laderaum, jetzt = Date.now(), r = Math.random) {
    const L = st.liefer, vor = L.liste.length; L.liste = L.liste.filter(a => a.status !== 'offen' || a.tafel !== 'posten' || (jetzt - a.seit < LIEFER.altNach * 1000 && a.seit <= jetzt + 60000)); let neu = L.liste.length !== vor; const offen = () => L.liste.filter(a => a.status === 'offen' && a.tafel === 'posten').length, dazu = () => { L.liste.push(neuesAngebot(st, laderaum, jetzt, r, 'posten')); neu = true; };
    if (!(P.neu > 0)) { while (offen() < LIEFER.posten) dazu(); P.neu = jetzt + LIEFER.neuAlle * 1000; return neu; } if (P.neu > jetzt + LIEFER.neuAlle * 1000) P.neu = jetzt;
    for (; P.neu <= jetzt; P.neu += LIEFER.neuAlle * 1000) { if (offen() >= LIEFER.posten) { P.neu = jetzt + LIEFER.neuAlle * 1000; break; } dazu(); } return neu;
}
export function lieferSauber(l) {
    l = l && typeof l === 'object' ? l : {}; const gut = a => a && a.id && ZIELE[a.ziel] && a.n > 0 && a.lohn >= 0 && a.zeit > 0 && ['offen', 'laeuft'].includes(a.status) && (a.art === 'fracht' ? ZIELE[a.von] && a.was : a.art === 'barren' && ERZ[a.ware]);
    return { liste: (Array.isArray(l.liste) ? l.liste : []).filter(gut).slice(0, 14).map(a => ({ ...a, da: Math.max(0, Math.floor(+a.da || 0)), rest: Math.max(0, isFinite(a.rest) ? +a.rest : a.zeit), seit: +a.seit || 0 })), neu: +l.neu || 0, nr: Math.floor(+l.nr || 0) };
}
export const laufende = st => st.liefer.liste.filter(a => a.status === 'laeuft');
export const frachtKisten = st => laufende(st).reduce((s, a) => s + (a.geladen ? a.n : 0), 0);          // liegt gerade im Laderaum
export function annehmen(st, id, laderaum = Infinity) {
    const a = st.liefer.liste.find(x => x.id === id); if (!a || a.status !== 'offen') return 'Dieser Auftrag ist schon weg'; if (laufende(st).length >= LIEFER.laufend) return `Mehr als ${LIEFER.laufend} Lieferungen gleichzeitig gehen nicht`; if (a.art === 'fracht' && a.n > laderaum) return `Dafür brauchst du ein Schiff mit Platz für ${a.n} Kisten`;
    a.status = 'laeuft'; a.rest = a.zeit; a.da = 0; a.geladen = false; return null;
}
// Auftrag streichen. Schon gelieferte Barren einer Bestellung werden zum einfachen Preis bezahlt (a.trost)
function streichen(st, a) { st.liefer.liste.splice(st.liefer.liste.indexOf(a), 1); a.trost = a.da ? Math.floor(a.da / KISTE.stueck * ERZ[a.ware].barren) : 0; st.credits += a.trost; st.stat.earned = (st.stat.earned || 0) + a.trost; return a; }
export function abbrechen(st, id) { const a = laufende(st).find(x => x.id === id); return a ? streichen(st, a) : null; }
// Astro steht an einer Station. quellen = Laderäume, aus denen Barren genommen werden dürfen, frei = freie Kisten im Schiff, das hier steht (-1 = kein Schiff hier). Gibt zurück, was passiert ist: [{ was: 'geladen' | 'zuvoll' | 'teil' | 'fertig', a, n }]
export function anStation(st, ort, quellen, frei) {
    const out = []; for (const a of laufende(st)) {
        if (a.art === 'fracht') { if (a.geladen && a.ziel === ort && frei >= 0) { a.geladen = false; frei += a.n; out.push({ was: 'fertig', a }); } else if (!a.geladen && a.von === ort && frei >= 0) { if (frei >= a.n) { a.geladen = true; frei -= a.n; out.push({ was: 'geladen', a }); } else out.push({ was: 'zuvoll', a, n: a.n - frei }); } continue; }
        if (a.ziel !== ort) continue; let n = 0; for (const q of quellen) { const k = Math.min(q[a.ware], a.n * KISTE.stueck - a.da); if (k > 0) { q[a.ware] -= k; a.da += k; n += k; } } if (a.da >= a.n * KISTE.stueck) out.push({ was: 'fertig', a }); else if (n) out.push({ was: 'teil', a, n });
    }
    for (const { was, a } of out) if (was === 'fertig') { st.liefer.liste.splice(st.liefer.liste.indexOf(a), 1); st.credits += a.lohn; st.stat.earned = (st.stat.earned || 0) + a.lohn; st.stat.lieferungen = (st.stat.lieferungen || 0) + 1; } return out;
}
// Zeit läuft (dt in Sekunden Spielzeit), gibt die verpassten Aufträge zurück
export const zeitLaeuft = (st, dt) => laufende(st).filter(a => (a.rest -= dt) <= 0).map(a => streichen(st, a));
export const titel = a => a.art === 'fracht' ? `${a.n} ${a.n === 1 ? 'Kiste' : 'Kisten'} ${a.was}` : `${a.n} ${a.n === 1 ? 'Kiste' : 'Kisten'} ${ERZ[a.ware].name}-Barren`;
export const weg = a => a.art === 'fracht' ? `${ZIELE[a.von].name} – ${ZIELE[a.ziel].name}` : ZIELE[a.ziel].name;
// Was ist als Nächstes zu tun? (für Anzeige und Zielmarke)
export const schritt = a => a.art === 'fracht' ? a.geladen ? { ort: a.ziel, text: `ausliefern ${ZIELE[a.ziel].nach}` } : { ort: a.von, text: `abholen ${ZIELE[a.von].bei}` } : { ort: a.ziel, text: a.da ? `noch ${((a.n * KISTE.stueck - a.da) / KISTE.stueck).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Kisten ${ZIELE[a.ziel].nach}` : `bringen ${ZIELE[a.ziel].nach}` };
