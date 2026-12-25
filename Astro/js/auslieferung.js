// Astro räumt auf – Lieferaufträge im Spiel (Teil 13, T13-6): lädt Fracht und liefert ab, sobald Astro an der richtigen Station steht, zählt die Zeit und sagt Bescheid. Regeln und Zahlen: js/daten/lieferung.js.
import { ERZ, KISTE, kistenText } from './daten/erz.js';
import { ANKAUF } from './daten/ankauf.js';
import { angebote, annehmen, abbrechen, anStation, zeitLaeuft, laufende, lieferSauber, titel, schritt, frachtKisten, ZIELE } from './daten/lieferung.js';
import { SCHIFF_AUSBAU, ausbauStufe } from './ships.js';

const fmt = n => Math.round(n).toLocaleString('de-DE'), WER = { n: 'Groschen', job: ANKAUF.handel.name, id: 'groschen' };

export class Auslieferung {
    constructor(G) { this.G = G; G.state.liefer = lieferSauber(G.state.liefer); this.t = 0; }
    // Laderaum eines Schiffs in Teilen, mit Ausbau
    raum(id) { const D = this.G.shipDef(id); return D ? Math.round(D.cargo * (1 + SCHIFF_AUSBAU.find(x => x.id === 'lader').faktor * ausbauStufe(this.G.state, id, 'lader'))) : 0; }
    get groesster() { return Math.floor(Math.max(0, ...(this.G.state.ships || []).map(id => this.raum(id))) / KISTE.teile); }      // Kisten im größten eigenen Schiff
    // Station, auf der Astro gerade ist: Kennung wie in ZIELE oder null
    get ort() { const G = this.G; return G.ort ? G.werft.fahrt ? null : G.ort === G.boden && G.posten.hier ? 'posten' : G.ort.kennung : G.inside && !(G.bord.an && G.bord.imAll) ? 'depot' : null; }
    get schiffHier() { const st = this.G.state, o = this.ort; return !!o && !!this.G.shipDef(st.shipSel) && st.shipAt === (o === 'depot' ? 'hangar' : o === 'posten' ? 'boden' : o); }
    get frei() { const st = this.G.state; return this.schiffHier ? Math.floor((this.raum(st.shipSel) - this.G.flight.belegt) / KISTE.teile) : -1; }
    auffuellen() { return angebote(this.G.state, this.groesster); }
    annehmen(id) {
        const G = this.G, st = G.state, a = st.liefer.liste.find(x => x.id === id), grund = annehmen(st, id, this.groesster); if (grund) { G.ui.flash(grund); G.sound.deny(); return false; }
        G.sound.buy(); G.ui.ereignis(`Lieferauftrag angenommen: ${titel(a)} // ${schritt(a).text}`, 'ok'); this.pruefen(); G.save(); return true;
    }
    abbrechen(id) { const G = this.G, a = abbrechen(G.state, id); if (!a) return false; G.ui.ereignis(`Lieferauftrag abgebrochen: ${titel(a)}${a.trost ? ` // + ${fmt(a.trost)} ★ für das Gelieferte` : a.geladen ? ' // die Fracht geht zurück' : ''}`, 'port'); G.save(); return true; }
    // Laden und abliefern
    pruefen() {
        const G = this.G, st = G.state, ort = this.ort; if (!ort || G.probe || !laufende(st).length) return []; const B = st.barren, out = anStation(st, ort, this.schiffHier ? [B.schiff, B.an] : [B.an], this.frei); let neu = false;
        for (const { was, a, n } of out) {
            if (was === 'zuvoll') { if (a.voll !== ort) { a.voll = ort; G.ui.flash(`Kein Platz für ${titel(a)}: Es fehlen ${n} Kisten im Laderaum`); G.sound.full(); } continue; } neu = true; delete a.voll;
            if (was === 'geladen') { G.ui.flash(`Fracht an Bord: ${titel(a)}`, true); G.ui.ereignis(`Fracht geladen // ${schritt(a).text}`, 'ok'); G.sound.noise(0.3, 500, 0.12); }
            else if (was === 'teil') { G.ui.flash(`${kistenText(n)} Kisten ${ERZ[a.ware].name}-Barren geliefert`, true); G.ui.ereignis(`Lieferung: ${schritt(a).text}`, 'ok'); G.sound.noise(0.3, 500, 0.12); }
            else { G.ui.flash(`Geliefert: ${titel(a)} + ${fmt(a.lohn)} ★`, true); G.sound.cash(); if (a.ziel === 'posten') G.posten.geliefert(a); else if (st.stat.lieferungen === 1) setTimeout(() => G.ui.radio('Pünktlich und nichts verbeult! Das spricht sich herum. An meiner Tafel hängen immer neue Aufträge.', WER), 1800); }
        }
        if (neu) { G.flight.drawDash && G.flight.def && G.flight.drawDash(true); G.save(); } return out;
    }
    // Kleineres Schiff gewählt: Fracht, die nicht mehr passt, bringt die alte Station zurück (js/erzkiste.js ruft das vor allem anderen auf). Gibt die frei gewordenen Teile zurück
    zurueck(zuviel) { let frei = 0; for (const a of laufende(this.G.state)) if (a.geladen && frei < zuviel) { a.geladen = false; frei += a.n * KISTE.teile; this.G.ui.ereignis(`Laderaum zu klein: ${titel(a)} steht wieder ${ZIELE[a.von].bei}`, 'port'); } return frei; }
    get fracht() { return frachtKisten(this.G.state) * KISTE.teile; }                    // belegter Platz in Teilen
    // Zeilen für die Anzeige unten rechts und die Zielmarken
    get zeilen() { return laufende(this.G.state).map(a => ({ a, text: titel(a), schritt: schritt(a), rest: a.rest })); }
    get ziele() { return new Set(laufende(this.G.state).map(a => schritt(a).ort)); }
    update(dt) {
        const G = this.G, st = G.state; if (!dt || !G.playing) return; for (const a of zeitLaeuft(st, dt)) { G.ui.flash(`Lieferzeit abgelaufen: ${titel(a)}`); G.ui.ereignis(a.trost ? `Für das Gelieferte gibt es noch ${fmt(a.trost)} ★` : a.geladen ? 'Die Fracht holt sich der Kunde zurück' : 'An der Auftragstafel hängen neue Aufträge', 'port'); G.sound.deny(); }
        this.t -= dt; if (this.t > 0) return; this.t = 0.5; this.pruefen(); if (this.ort === 'handel' && this.auffuellen()) this.neu = (this.neu || 0) + 1; if (this.ort === 'posten') G.posten.auffuellen();
    }
}
