// Astro räumt auf – Wirtschaft (Fahrplan Schritt 6). Alle laufenden Kosten und Gebühren an einer Stelle, nur in Sternmünzen.
// Dazu eine Durchrechnung (durchrechnen): ein typischer Spielverlauf im Schrottfeld, Minute für Minute, mit Nachschub, Einnahmen, Käufen
// und laufenden Kosten. Der Test Astro/tests/twirtschaft.mjs prüft damit, dass Preise und Einnahmen zusammenpassen.
// Keine Abhängigkeit von three.js, damit Node die Datei direkt laden kann.
import { ROVER } from './daten/rover.js';
import { KINDS, SECTORS, UP, MISSIONS, WRECK_TYPES, EXTRA_WRACKS, wreckHp } from './data.js';
import { MODULE } from './daten/betrieb.js';
import { NACHSCHUB, drohnenRate, drohnenEinsatz, teilwertIn } from './daten/schrott.js';
import { SCHNITT } from './daten/bodenerz.js';
import { LASER, ausbeute, aderZeit } from './daten/bohrlaser.js';
import { grundPreis } from './daten/ankauf.js';
import { MARKT } from './daten/markt.js';
import { LIEFER, strecke } from './daten/lieferung.js';
import { REISE } from './daten/planet.js';
import { wegZwischen } from './daten/orte.js';
import { ERZ, ERZ_FELDER, ERZFELD, KISTE, ANZUG_KISTEN, rohpreis, feldPlan, inhalt, wertVon } from './daten/erz.js';

// ---------- Schiffe: Kaufpreis und volle Tankfüllung ----------
export const SCHIFF_PREIS = { k1: 200000, b1: 700000, mf40: 1200000, l3: 1200000, s8: 4000000, w56: 7000000, m5: 600000, r40: 5500000 };
export const TANK_PREIS = { k1: 2500, b1: 9000, mf40: 25000, l3: 8000, s8: 18000, w56: 40000, m5: 9000, r40: 34000 };      // eine volle Tankfüllung (Grundtank)

// ---------- Laufende Kosten und Gebühren ----------
export const PREIS = {
    strom: 0.15,                // ★ je Energie im Anzug-Akku
    grundstrom: 0.25,           // so viel Akku lädt Kowalski immer gratis, auch ohne Münzen
    notrufAnteil: 0.03, notrufMin: 25, notrufMax: 8000,     // Notruf: 3 % vom Guthaben, mindestens 25, höchstens 8.000 ★
    schleppAnteil: 0.01,        // Abschleppen: 1 % vom Schiffspreis
    teleAnteil: 0.1,            // Rucksack-Teleporter: 10 % vom Wert
};
export const stromKosten = energie => Math.ceil(Math.max(0, energie) * PREIS.strom);
export const notrufGebuehr = credits => Math.min(Math.max(0, credits), Math.max(PREIS.notrufMin, Math.min(PREIS.notrufMax, Math.round(credits * PREIS.notrufAnteil))));
export const schleppGebuehr = id => Math.round((SCHIFF_PREIS[id] || 0) * PREIS.schleppAnteil);
// Tanken: Anteil (0–1) des Tanks auffüllen; tankFaktor = 1 + Ausbau. Liefert Kosten in ★.
export const tankKosten = (id, anteil, tankFaktor = 1) => Math.ceil((TANK_PREIS[id] || 0) * Math.max(0, anteil) * tankFaktor);

// ---------- Durchrechnung ----------
export { teilwertIn };
export const TEILWERT = teilwertIn(SECTORS[0]);

// Einkaufsliste eines typischen Spielers, der Reihe nach: [Art, id, Stufe]. up = Ausrüstung und Drohnen, modul = Station ausbauen (ab dem ersten Schiff)
export const SPIELPLAN = [
    ['up', 'bag', 1], ['up', 'vac', 1], ['up', 'jet', 1], ['up', 'bag', 2], ['up', 'net', 1], ['up', 'drones', 1], ['up', 'laser', 1], ['up', 'vac', 2], ['up', 'akku', 1], ['up', 'jet', 2], ['up', 'rec', 1], ['up', 'bag', 3], ['up', 'drones', 2], ['up', 'scan', 1],
    ['up', 'dspd', 1], ['up', 'vac', 3], ['up', 'jet', 3], ['up', 'gate', 1], ['up', 'laser', 2], ['up', 'beam', 1], ['up', 'nade', 1], ['up', 'boom', 1], ['up', 'drones', 5], ['up', 'bohr', 1], ['up', 'bag', 4], ['up', 'rec', 2], ['up', 'akku', 2], ['up', 'tele', 1],
    ['up', 'dcap', 1], ['up', 'vac', 4], ['up', 'rec', 3], ['up', 'bohr', 2], ['up', 'bag', 5], ['up', 'drones', 8], ['up', 'beam', 2], ['up', 'dscout', 1], ['up', 'dspd', 2],
    ['schiff', 'k1'], ['modul', 'solar', 1], ['modul', 'batterie', 1], ['modul', 'hydro', 1], ['modul', 'recycler', 1], ['up', 'rep', 1], ['up', 'jet', 4], ['up', 'laser', 3], ['up', 'drones', 10], ['up', 'dcap', 2], ['up', 'akku', 3], ['up', 'rec', 4], ['up', 'dspd', 3], ['ausbau', 'k1', 2], ['up', 'vac', 5], ['up', 'nade', 2], ['up', 'boom', 2], ['up', 'scan', 2], ['up', 'dgreif', 1],
    ['schiff', 'b1'], ['modul', 'lager', 1], ['modul', 'repdrohne', 1], ['modul', 'raffinerie', 1], ['up', 'rec', 5], ['up', 'laser', 4], ['up', 'beam', 3], ['up', 'bohr', 3], ['up', 'schuerf', 1], ['up', 'drones', 15], ['up', 'dcap', 3], ['up', 'akku', 4], ['up', 'scan', 3], ['up', 'dgreif', 2], ['ausbau', 'b1', 2],
    ['schiff', 'mf40'], ['up', 'harp', 1], ['modul', 'solar', 3], ['modul', 'batterie', 3], ['modul', 'hydro', 3], ['modul', 'wohn', 2], ['modul', 'reaktor', 1], ['up', 'bag', 6], ['up', 'jet', 5], ['up', 'drones', 20], ['up', 'dspd', 4], ['up', 'laser', 5], ['up', 'nade', 3], ['up', 'boom', 3], ['ausbau', 'mf40', 2],
    ['schiff', 'l3'], ['modul', 'schild', 1], ['up', 'sgen', 1], ['up', 'strahl', 2], ['up', 'harp', 2], ['schiff', 's8'],
    ['up', 'beam', 4], ['up', 'nade', 4], ['up', 'jet', 6], ['up', 'akku', 5], ['up', 'drones', 30], ['up', 'dcap', 5], ['up', 'dspd', 5], ['up', 'boom', 4], ['up', 'dgreif', 5], ['up', 'dscout', 3], ['up', 'schuerf', 3], ['modul', 'solar', 5], ['modul', 'batterie', 4], ['modul', 'reaktor', 3], ['modul', 'hydro', 4], ['modul', 'recycler', 3], ['modul', 'lager', 4], ['modul', 'repdrohne', 3], ['modul', 'raffinerie', 3], ['modul', 'wohn', 4], ['modul', 'schild', 2], ['up', 'sgen', 2], ['up', 'harp', 3],
];
// Ausbau-Preise je Schiff (Anteile am Schiffspreis wie SCHIFF_AUSBAU in ships.js: Tank 8/16 %, Lader 10/20 %, Düse 10/20 %)
const AUSBAU_ANTEIL = [0.08 + 0.1 + 0.1, 0.16 + 0.2 + 0.2];
const SCHIFF_EFFIZIENZ = 0.35;   // ein Schiff saugt selten mit voller Leistung: Anflug, Zielen, lockere Wolke
const SCHIFF = { k1: { cargo: 2500, speed: 70, rate: 160, tank: 180 }, b1: { cargo: 8000, speed: 60, rate: 260, tank: 240 }, mf40: { cargo: 120000, speed: 50, rate: 700, tank: 360 }, s8: { cargo: 40000, speed: 80, rate: 450, tank: 300 } };
const WRACK_ZEIT = 0.25, WRACK_TREFF = 0.6;     // so viel Zeit geht in Wracks, so oft trifft der Laser

function preisVon(p, st) {
    const [art, id, stufe] = p;
    if (art === 'modul') { const m = MODULE.find(x => x.id === id); let s = 0; for (let l = st.mod[id] || 0; l < stufe; l++) s += m.preise[l]; return s; }
    if (art === 'up') { const u = UP[id]; let s = 0; for (let l = st.up[id] || 0; l < stufe && l < u.costs.length; l++) s += u.costs[l]; return s; }
    if (art === 'schiff') return st.schiffe.includes(id) ? 0 : SCHIFF_PREIS[id];
    if (art === 'ausbau') { let s = 0; for (let l = st.ausbau[id] || 0; l < stufe; l++) s += SCHIFF_PREIS[id] * AUSBAU_ANTEIL[l]; return Math.round(s); }
    return 0;
}
function kaufen(p, st) { const [art, id, stufe] = p; if (art === 'up') st.up[id] = Math.max(st.up[id] || 0, stufe); else if (art === 'schiff') st.schiffe.push(id); else if (art === 'ausbau') st.ausbau[id] = stufe; else st.mod[id] = Math.max(st.mod[id] || 0, stufe); }

// Sammelleistung in Stück pro Sekunde und Kosten je Stück (Strom/Treibstoff) in einer Zone
function leistung(st, s) {
    const v = (k, i) => UP[k].vals[st.up[k] ?? i ?? 0], weg = 2 * (s.dist - s.r * 0.6 - 60);   // bis in den vorderen Teil der Zone, ab dem Abgabeport
    // zu Fuß: Hin- und Rückflug mit Boost, dann Saugen (oder Kescher ~2 Stück/s), Abgabe 8 s
    const sammel = Math.max(2, v('vac') * 0.7 + (st.up.beam ? v('beam') * 0.3 : 0)), bag = v('bag');
    // mit Rucksack-Teleporter entfällt der Heimweg (10 % Gebühr), der Hinweg zählt nur alle paar Füllungen
    // Der Anzug-Akku muss für die ganze Runde reichen, mit einem Viertel Reserve: notfalls ohne Boost, sonst ist die Zone noch zu weit weg
    const tele = st.up.tele > 0, akku = v('akku') * 0.75, runde = boost => { const jet = v('jet') * (boost ? 1.7 : 1), flug = weg / jet, je = boost ? 2.4 : 0.8;
        return { stueck: bag, zeit: (tele ? flug / 6 : flug) + bag / sammel + (tele ? 2 : 8), energie: (tele ? flug / 6 : flug) * je + bag / sammel * (st.up.vac ? 1.5 : 0.15), reicht: flug * (tele ? 0.6 : 1) * je + bag / sammel * (st.up.vac ? 1.5 : 0.15) <= akku }; };
    let fuss = runde(true); if (!fuss.reicht) fuss = runde(false); if (!fuss.reicht) fuss.stueck *= 0.01;
    const energie = fuss.energie;
    fuss.rate = fuss.stueck / fuss.zeit; fuss.kosten = stromKosten(energie) / bag + (tele ? teilwertIn(s) * s.per * PREIS.teleAnteil : 0);
    // Schiff: das beste vorhandene
    let schiff = null;
    for (const id of ['mf40', 's8', 'b1', 'k1']) if (st.schiffe.includes(id)) { const d = SCHIFF[id], f = 1 + 0.5 * (st.ausbau[id] || 0), ladung = d.cargo * f, rate = d.rate * (1 + 0.4 * (st.ausbau[id] || 0));
        const zeit = weg / d.speed + ladung / (rate * SCHIFF_EFFIZIENZ) + 12, tankSek = d.tank * f, verbrauch = (weg / d.speed * 1.4 + ladung / (rate * SCHIFF_EFFIZIENZ)) / tankSek;
        schiff = { stueck: ladung, zeit, rate: ladung / zeit, kosten: tankKosten(id, verbrauch, f) / ladung }; break; }
    const spieler = schiff && schiff.rate > fuss.rate ? schiff : fuss;
    return { rate: spieler.rate, kosten: spieler.kosten, schiff: !!schiff && spieler === schiff };
}

// Bergbau mit dem Anzug (T13-3): eine Runde sind drei volle Erzkisten. Ertrag in ★ je Sekunde für eins der vier Felder (Nummer in ERZ_FELDER). Zu Fuß hin geht es nur mit dem Sprungtor, ins Fernfeld gar nicht
const ERZ_WAHL = 1.2;                                                      // mit dem Scanner sucht man sich die besseren Asteroiden aus
export function bergbau(st, zone) {
    const v = k => UP[k].vals[st.up[k] || 0], bohr = v('bohr'); if (!bohr) return { rate: 0, zeit: 0 }; const Z = ERZ_FELDER[zone], g = Object.entries(Z.gewichte), summe = g.reduce((a, x) => a + x[1], 0), menge = ANZUG_KISTEN * KISTE.stueck;
    const jeBrocken = g.reduce((a, [id, n]) => a + n * ERZ[id].stueck, 0) / summe, wert = g.reduce((a, [id, n]) => a + n * ERZ[id].stueck * rohpreis(id) / KISTE.stueck, 0) / summe * (st.up.scan ? ERZ_WAHL : 1), brocken = menge / jeBrocken;
    const jet = v('jet') * 1.7, tor = st.up.gate > 0 && Z.tor, rein = (ERZFELD.nah + ERZFELD.fern) / 2 - ERZFELD.boje - 150, hin = rein / jet + 14, heim = 14, arbeit = brocken * (4 / bohr + 2.2) + brocken / 4 * 6;
    const energie = brocken * 12 / bohr + (rein / jet + arbeit * .2) * 2.4, laden = Math.max(0, energie / (v('akku') * .9) - 1) * (rein / jet * 2 + 12), zeit = hin + arbeit + heim + laden + 6; return { rate: tor ? brocken * wert / zeit : 0, zeit, arbeit, wert: brocken * wert, stueck: menge, energie };
}
// Bergbau mit Raffinerie (T13-4): Das Schiff wartet am Feld, der Laderaum wird Kiste für Kiste zu Fuß gefüllt (höchstens TOUR Kisten), dann zu Nyra's Hochofen und mit den Barren vom letzten Mal zu Biber.
// Ertrag in ★ je Sekunde, dazu der Anteil in Stück, den Biber nimmt. Gewartet wird nicht: Die Öfen schmelzen, während der Spieler wieder gräbt
// Seit T13-6 geben die Preise nach: Wer Runde um Runde das Gleiche bringt, bekommt den mittleren Preis aus dauerTeil. Platin und Helium-3 gehen zur Handelsstation, das kostet einen Umweg
// Flugzeit zwischen zwei Orten: fast alles im Reiseflug, je 400 m am Anfang und am Ende im normalen Tempo (Sekunden)
export const flugZeit = (m, tempo) => Math.min(m, 800) / tempo + Math.max(0, m - 800) / (tempo * REISE.faktor);
const reiseUm = (tempo, ...orte) => orte.slice(1).reduce((a, o, i) => a + flugZeit(wegZwischen(orte[i], o), tempo), 0), tourZeit = (tempo, edel, feld) => edel ? reiseUm(tempo, feld, 'raffinerie', 'werft', 'handel', feld) : reiseUm(tempo, feld, 'raffinerie', 'werft', feld);
const TOUR = 24, HALTE = 3 * 45;                                              // Feld, Raffinerie, Werft, (Handelsstation,) Feld: dreimal Landen und Umladen
export const dauerTeil = (ware, kisten, zeit) => { if (!(kisten > 0)) return 1; const q = 0.5 ** (zeit / MARKT.halb), p = kisten * q / (1 - q), S = MARKT.menge[ware]; return MARKT.boden + (1 - MARKT.boden) * S / kisten * (Math.exp(-p / S) - Math.exp(-(p + kisten) / S)); };
export function barrenTour(st, zone) {
    const B = bergbau(st, zone), id = ['mf40', 's8', 'b1', 'k1'].find(x => st.schiffe.includes(x)); if (!B.arbeit || !id) return { rate: 0, zeit: 0, stueck: 0, biber: 0 }; const g = Object.entries(ERZ_FELDER[zone].gewichte).filter(x => x[1] > 0), summe = g.reduce((a, [e, n]) => a + n * ERZ[e].stueck, 0);
    const kisten = Math.min(TOUR, SCHIFF[id].cargo / KISTE.teile), edel = g.some(([e]) => !grundPreis('biber', e)), zeit = B.arbeit * kisten / ANZUG_KISTEN + kisten / ANZUG_KISTEN * 25 + tourZeit(SCHIFF[id].speed, edel, ERZ_FELDER[zone].id) + HALTE + (edel ? 45 : 0);
    const jeKiste = g.reduce((a, [e, n]) => { const teil = n * ERZ[e].stueck / summe; return a + teil * (grundPreis('biber', e) || grundPreis('handel', e)) * dauerTeil(e, kisten * teil, zeit); }, 0) * (st.up.scan ? ERZ_WAHL : 1);
    return { rate: kisten * jeKiste / zeit, zeit, stueck: kisten * KISTE.stueck, biber: g.reduce((a, [e, n]) => a + (grundPreis('biber', e) ? n * ERZ[e].stueck : 0), 0) / summe };
}
// Bergbau zu Fuß auf dem Planeten (T15-4): Das Schiff steht zwischen den Erzfelsen, je drei Kisten geht es zurück zur Rampe. g = Gegend aus js/daten/bodenerz.js, weg = Meter bis zum Hochofen.
// Danach dieselbe Runde wie bei barrenTour, damit sich beides vergleichen lässt. roh = Verkauf ohne Schmelzen am Recycler im Depot
// Mit dem Rover (T15-5) steht die Pritsche für zwölf Kisten gleich neben dem Fels, dafür fährt er alle zwölf Kisten rund 250 m zum Schiff und zurück
export function bodenTour(st, g, weg = 9000, rover = false) {
    const bohr = UP.bohr.vals[st.up.bohr || 0], id = ['mf40', 's8', 'b1', 'k1'].find(x => st.schiffe.includes(x)); if (!bohr || !id) return { rate: 0, zeit: 0 }; const L = Object.entries(g.gewichte).filter(x => x[1] > 0), summe = L.reduce((a, x) => a + x[1], 0), jeBrocken = L.reduce((a, [e, n]) => a + n * ERZ[e].stueck, 0) / summe;
    const tempo = 6, brocken = KISTE.stueck / jeBrocken, kiste = brocken * (4 / bohr + 1.9) + brocken / SCHNITT.brocken * SCHNITT.weg(g) / tempo + (rover ? (2 * 15 / tempo + 4) / ANZUG_KISTEN + (2 * 250 / 13 + 20) / ROVER.kisten : (2 * 75 / tempo + 4) / ANZUG_KISTEN), S = SCHIFF[id], kisten = Math.min(TOUR, S.cargo / KISTE.teile), edel = L.some(([e]) => !grundPreis('biber', e));
    const arbeit = kiste * kisten, zeit = arbeit + 2 * flugZeit(weg, S.speed) + reiseUm(S.speed, ...(edel ? ['raffinerie', 'werft', 'handel', 'raffinerie'] : ['raffinerie', 'werft', 'raffinerie'])) + HALTE + (edel ? 45 : 0), anteil = ([e, n]) => n * ERZ[e].stueck / (summe * jeBrocken), wahl = st.up.scan ? ERZ_WAHL : 1;
    const wert = L.reduce((a, x) => a + anteil(x) * (grundPreis('biber', x[0]) || grundPreis('handel', x[0])) * dauerTeil(x[0], kisten * anteil(x), zeit), 0) * wahl, rohWert = L.reduce((a, x) => a + anteil(x) * rohpreis(x[0]), 0) * wahl;
    return { rate: kisten * wert / zeit, roh: kisten * rohWert / (arbeit + 2 * flugZeit(weg, S.speed) + 90), zeit, arbeit, kisten };
}
// Lieferaufträge mit Fracht (T13-6): Lohn und Zeit einer mittleren Fahrt. Neue Angebote kommen nur alle LIEFER.neuAlle Sekunden, das begrenzt den Verdienst je Stunde
export function lieferTour(id) { const S = SCHIFF[id], n = Math.max(1, S.cargo / KISTE.teile * 0.65), km = strecke('handel', 'depot'), lohn = LIEFER.je_km * km * n ** 0.42, zeit = flugZeit(km * 1000, S.speed) + 2 * 45; return { lohn, zeit, jeStunde: lohn * Math.min(3600 / LIEFER.neuAlle, 3600 / zeit) }; }
// Bergbau mit dem Schiff (T13-5): eine Runde ist ein voller Laderaum. S = SHIPS-Eintrag mit bohrlaser, treffer = Anteil der Adern, die sauber brechen. Schiffe ohne Bohrlaser nehmen den Bohrer am Arm (Skorpion).
// Ertrag in ★ je Sekunde: roh gleich an der Waage oder als Barren auf derselben Runde wie barrenTour (Feld, Raffinerie, Biber, mit Platin oder Helium-3 auch Handelsstation, Feld)
// Seit T14-3 liegen Biber und der Silberhafen weit weg: Wer einen Frachter hat (MF-40), schmilzt Ladung um Ladung und holt die gesammelten Barren damit auf einmal ab. Gezählt wird, was mehr bringt
const FRACHTER = SCHIFF.mf40, FRACHTFLUG = reiseUm(FRACHTER.speed, 'depot', 'raffinerie', 'werft', 'handel', 'depot') + 4 * 45;
export function schiffBergbau(S, zone, treffer = 0.85) {
    const feld = ERZ_FELDER[zone].id, L = feldPlan(zone).flatMap(a => a.vorkommen), je = f => L.reduce((a, v) => a + v.n * f(v), 0) / L.length, stueck = je(v => ERZ[v.erz].stueck), rohWert = je(v => ERZ[v.erz].stueck * rohpreis(v.erz)) / stueck, B = S.bohrlaser, n = je(() => 1);
    // je Ader: aufheizen, aufreißen, einsaugen, zur nächsten. Der Bohrer am Arm löst jeden Brocken einzeln und muss dafür dicht heran
    const ader = B ? treffer * ausbeute(stueck, 'bruch', B) + (1 - treffer) * ausbeute(stueck, 'geplatzt', B) : stueck, zeit = B ? LASER.traege * 1.4 + aderZeit(n, B) + 4 + 7 : n * 2.1 + 14, voll = S.cargo / KISTE.teile * KISTE.stueck, arbeit = voll / ader * zeit, weg = reiseUm(S.speed, feld, 'raffinerie'), edel = L.some(v => !grundPreis('biber', v.erz)), direkt = arbeit + tourZeit(S.speed, edel, feld) + HALTE + (edel ? 45 : 0), runde = Math.min(direkt, arbeit + 2 * weg + 75 + FRACHTFLUG * voll / (FRACHTER.cargo / KISTE.teile * KISTE.stueck));
    const anteil = {}; for (const v of L) anteil[v.erz] = (anteil[v.erz] || 0) + v.n * ERZ[v.erz].stueck / (stueck * L.length); const wert = Object.entries(anteil).reduce((a, [e, t]) => a + t * (grundPreis('biber', e) || grundPreis('handel', e)) * dauerTeil(e, voll / KISTE.stueck * t, runde), 0);   // mittlerer Preis, wenn man Runde um Runde verkauft (T13-6)
    return { stueck: voll, arbeit, barren: voll * wert / KISTE.stueck / runde, roh: voll * rohWert / KISTE.stueck / (arbeit + 2 * weg + 75) };
}
// eine Schürfdrohne: eine Kiste je Flug abwechselnd aus dem Depot-Feld und dem Hochofen-Feld
export const schuerfRate = () => { const w = [0, 1].reduce((a, z) => { const g = Object.entries(ERZ_FELDER[z].gewichte); return a + g.reduce((s, [id, n]) => s + n * rohpreis(id), 0) / g.reduce((s, x) => s + x[1], 0) / 2; }, 0); return w / (2 * 34 + 9 * 8 + 5); };

// Unterhalt der Station je Stunde Spielzeit (Lieferungen von Ersatzteilen, Filtern, Nahrung) – Schätzung
export const UNTERHALT = 20000;
// Typischer Spielverlauf in Minutenschritten: Der Spieler arbeitet immer in der Zone, die gerade am meisten bringt, ein Viertel der Zeit an Wracks.
// Mit dem Bohrer geht es ins Asteroidenfeld, wenn das gerade mehr bringt als Schrott (und für die ersten Kisten, die der Auftrag verlangt).
// Das Feld füllt sich dabei auf, die Drohnen sammeln mit, Aufträge zahlen aus, gekauft wird der Reihe nach nach SPIELPLAN.
export function durchrechnen(stunden = 24) {
    const st = { credits: 0, up: Object.fromEntries(Object.keys(UP).map(k => [k, 0])), schiffe: [], ausbau: {}, mod: {}, total: 0, droneTarget: -1, droneZonen: null }, stat = { caught: 0, sold: 0, wrecks: 0, shipFlights: 0, riesen: 0, zone: SECTORS.map(() => 0) };
    const voll = SECTORS.map(s => s.count), hp = SECTORS.map(s => { const lv = (s.wracks.stufen[0] + s.wracks.stufen[1]) / 2, fest = (s.wracks.fest || []).filter(Boolean), schnitt = WRECK_TYPES.reduce((a, t) => a + t.hp, 0) / WRECK_TYPES.length;
        return fest.filter(id => !EXTRA_WRACKS[id].riesig).reduce((a, id) => a + wreckHp(lv, EXTRA_WRACKS[id]), 0) + (s.wracks.anzahl - fest.length) * wreckHp(lv, { hp: schnitt }); }), wrackDa = hp.slice();
    const kaeufe = [], stundenZeilen = [], missionen = [], offen = SPIELPLAN.slice(), erzVoll = ERZ_FELDER.map((_, k) => feldPlan(k).reduce((a, x) => a + wertVon(inhalt(x)), 0)), erzDa = erzVoll.slice(), arten = new Set(), sum = { teile: 0, wracks: 0, erz: 0, drohnen: 0, auftraege: 0, laufend: 0 }; let z = null, fertig = null, fahrt = 0;
    for (let min = 1; min <= stunden * 60; min++) {
        const rec = UP.rec.vals[st.up.rec];
        SECTORS.forEach((s, i) => { voll[i] = Math.min(s.count, voll[i] + s.count * 60 / NACHSCHUB.dauer); wrackDa[i] = Math.min(hp[i], wrackDa[i] + hp[i] * 60 / NACHSCHUB.wrack); });
        const ziel = { rand500: 0, mitte500: 1, kern1000: 2 }[(MISSIONS[missionen.length] || {}).id];   // schickt der laufende Auftrag in eine Zone, arbeitet der Spieler dort
        // beste Zone: Wert der Teile (dünn besetzte Zonen gehen langsamer) und der Wracks
        const las = UP.laser.vals[st.up.laser] * (st.schiffe.length ? 1.5 : 1) * 60 * WRACK_ZEIT * WRACK_TREFF;
        const wahl = SECTORS.map((s, i) => { const L = leistung(st, s), n = Math.min(voll[i], L.rate * 60 * (las ? 1 - WRACK_ZEIT : 1) * Math.min(1, 0.25 + voll[i] / s.count)), h = Math.min(wrackDa[i], las), teile = n * s.per * teilwertIn(s) * rec, wracks = h * 1.2 * 1.3 * rec; return { i, n, h, teile, wracks, kosten: n * L.kosten, netto: teile + wracks - n * L.kosten, schiff: L.schiff }; }).sort((a, b) => (b.i === ziel) - (a.i === ziel) || b.netto - a.netto)[0];
        erzVoll.forEach((v, k) => { erzDa[k] = Math.min(v, erzDa[k] + v * 60 / ERZFELD.nachwachsen); });
        const gang = erzDa.map((v, k) => { const B = bergbau(st, k), T = barrenTour(st, k), q = T.rate > B.rate ? T : B, mal = q === T ? T.rate * T.zeit / T.stueck / (B.wert / B.stueck) : 1;   // mal = so viel mehr bringt ein Stück als Barren
            return { k, mal, v: k === 3 && !st.up.strahl ? 0 : Math.min(v * mal, q.rate * 60 * Math.min(1, .4 + v / erzVoll[k])), stueck: q.zeit ? q.stueck / q.zeit * 60 : 0, biber: q === T ? T.biber : 0, tour: q === T }; }).sort((a, b) => b.v - a.v)[0], mussErz = st.up.bohr && ((st.schiffe.length && ['barren1', 'metall1', 'markt1'].includes((MISSIONS[missionen.length] || {}).id)) || (stat.erzVerkauft || 0) < 100 || (st.up.bohr > 1 && !arten.has('titan'))), graebt = gang.v > wahl.netto || (mussErz && gang.v > 0);
        if (graebt) { erzDa[gang.k] -= gang.v / gang.mal; if (gang.tour) { stat.barren = (stat.barren || 0) + gang.stueck; stat.metallBiber = (stat.metallBiber || 0) + gang.stueck * gang.biber; if (gang.biber < 1) stat.handelVerkauft = (stat.handelVerkauft || 0) + 1; } else stat.erzVerkauft = (stat.erzVerkauft || 0) + gang.stueck; arten.add('eisen'); if (gang.k) arten.add('titan'); Object.assign(wahl, { n: 0, h: 0, teile: 0, wracks: 0, kosten: 0, netto: gang.v, schiff: false }); }
        if ((MISSIONS[missionen.length] || {}).id === 'liefer1' && st.schiffe.length) { const F = lieferTour(st.schiffe[st.schiffe.length - 1] in SCHIFF ? st.schiffe[st.schiffe.length - 1] : 'k1'); fahrt++; Object.assign(wahl, { n: 0, h: 0, teile: 0, wracks: 0, kosten: 0, netto: 0, schiff: true }); if (fahrt * 60 >= F.zeit) { fahrt = 0; stat.lieferungen = (stat.lieferungen || 0) + 1; wahl.netto = F.lohn; } }
        const i = wahl.i, s = SECTORS[i]; voll[i] -= wahl.n; wrackDa[i] -= wahl.h;
        let dn = 0, dv = 0; drohnenEinsatz(st).forEach((k, j) => { const m = Math.min(voll[j] * SECTORS[j].per, drohnenRate(st, j, k) * 60); dn += m; dv += m * teilwertIn(SECTORS[j], 1) * rec; voll[j] -= m / SECTORS[j].per; });
        const erzD = Math.min(erzDa[0] + erzDa[1], UP.schuerf.vals[st.up.schuerf] * schuerfRate() * 60); erzDa[1] -= erzD / 2; erzDa[0] -= erzD / 2; const miete = st.schiffe.length ? 8 * 40 * 0.7 - UNTERHALT / 60 : 0;
        st.credits += wahl.netto + dv + erzD + miete; st.total += wahl.n * s.per + dn; stat.caught += wahl.n; stat.sold += wahl.n; stat.zone[i] += wahl.n * s.per; if (wahl.h) stat.wrecks += wahl.h / (hp[i] / s.wracks.anzahl); if (wahl.schiff) stat.shipFlights++; if (st.up.harp && min % 30 === 0) stat.riesen++;
        if (st.schiffe.length && st.total > 60000) { stat.biber = 1; stat.probeflug = 1; }          // nach dem ersten Schiff einmal zur Werft (Teil 12)
        const sicht = { up: st.up, total: st.total, stat, ships: st.schiffe, found: min >= 30 ? [0] : [], betrieb: st.schiffe.length ? { mod: st.mod } : null, erzArten: [...arten], schauFunde: st.schiffe.length && st.total > 60000 ? ['wettersat'] : [] };
        let lohn = 0; for (let m = MISSIONS[missionen.length]; m && m.check(sicht); m = MISSIONS[missionen.length]) { lohn += m.reward; missionen.push([m.id, min]); } st.credits += lohn;
        sum.teile += wahl.teile; sum.wracks += wahl.wracks; sum.erz += graebt ? gang.v : 0; sum.drohnen += dv + erzD; sum.auftraege += lohn; sum.laufend += wahl.kosten;
        while (offen.length) { const p = preisVon(offen[0], st); if (p > st.credits) break; st.credits -= p; kaufen(offen[0], st); kaeufe.push([offen.shift().join(' '), min, p]); }
        if (!offen.length && !fertig) fertig = min;
        if (!z) z = { zonen: [0, 0, 0], erzMin: 0, teile: 0, wracks: 0, erz: 0, drohnen: 0, auftraege: 0, laufend: 0, kaeufe: kaeufe.length };
        if (graebt) { z.erzMin++; z.erz += gang.v; } else z.zonen[i]++; z.teile += wahl.teile; z.wracks += wahl.wracks; z.drohnen += dv + erzD; z.auftraege += lohn; z.laufend += wahl.kosten;
        if (min % 60 === 0) { z.stunde = min / 60; z.neu = kaeufe.slice(z.kaeufe).map(k => k[0]); z.konto = st.credits; z.voll = voll.map((v, k) => v / SECTORS[k].count); stundenZeilen.push(z); z = null; }
        if (fertig && min % 60 === 0) break;
    }
    return { stunden: stundenZeilen, kaeufe, missionen, offen, sum, st, fertig, wann: name => (kaeufe.find(k => k[0] === name) || [])[1] };
}
