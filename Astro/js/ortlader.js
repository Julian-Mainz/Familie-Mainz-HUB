// Astro räumt auf – Teil 14 (T14-5): Stationen erst beim Anflug laden und danach wieder freigeben.
// Laden: Modelle und Texturen einer Station kommen beim ersten Mal, wenn sie näher als LADEN ist. Sie erscheint erst, wenn alles auf der Grafikkarte liegt, damit nichts ruckt.
// Freigeben: Wer weit genug weg ist, räumt Netze und Texturen des Orts von der Grafikkarte. Im Arbeitsspeicher bleiben sie, beim nächsten Anflug kommen sie in kleinen Häppchen wieder hoch.
// Steht Astro schon da, bevor alles fertig ist (Sprungtor, Fähre, Taste H), deckt „wartet“ das Bild kurz ab.
import * as THREE from '../three.module.min.js';
import { ORTE } from './daten/orte.js';

const LADEN = 9500, FREI = 11500, WEIT = 12500, RUHE = 8, DA = 1700, LAENGSTENS = 12;           // m; ab FREI weg, wenn der Planet davor liegt, ab WEIT auf jeden Fall; s weit weg, m um den Ort, s Warten
const HAPPEN = 4, HAPPEN_WARTEN = 40;                                             // so viele ms je Bild gehen ins Hochladen
const DAHEIM = new THREE.Vector3();

const texVon = (m, S) => { for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture) S.add(t); } };
function sammeln(wurzel, T, N, ohne) {
    if (!wurzel || (ohne && ohne.has(wurzel))) return; if (wurzel.geometry) N.add(wurzel.geometry); if (wurzel.material) for (const m of [].concat(wurzel.material)) texVon(m, T); for (const k of wurzel.children) sammeln(k, T, N, ohne);
}

export class Ortlader {
    constructor(G) {
        this.G = G; this.t = 0; this.wartet = null; this.wartetSeit = 0; this.tafel = null;
        // stufe: leer (noch nie geladen) → laedt → hoch (auf dem Weg zur Grafikkarte) → da, dazu frei (weit weg, von der Grafikkarte genommen)
        this.plaetze = [{ id: 'depot', name: 'Depot-01', stufe: 'da', wurzeln: () => [G.station.group, G.interior.scene] }, ...G.orte.map(ort => ({ id: ort.kennung, name: ort.name, ort, stufe: 'leer', wurzeln: () => [ort.group] }))];
        for (const p of this.plaetze) Object.assign(p, { M: new THREE.Vector3(...ORTE[p.id].p), schlange: [], fern: 0, d: 0 });
    }
    platz(id) { return this.plaetze.find(p => p.id === id); }
    // Dieser Ort liegt gerade nicht auf der Grafikkarte (js/rahmen.js zeichnet ihn dann nicht)
    fehlt(id) { const p = this.platz(id); return !!p && p.stufe !== 'da'; }
    // wo Astro gerade ist (Schiff, zu Fuß oder in einer Station)
    get wo() { const G = this.G; return G.flying || (G.bord.an && G.bord.imAll) ? G.flight.holder.position : G.ort && !G.werft.fahrt ? G.ort.M : G.inside && !G.ort ? DAHEIM : G.player.pos; }
    // Station holen und ganz bereitstellen. sofort = ohne Hochladen in Häppchen (Laden eines Spielstands, Tests)
    async holen(id, sofort = false) {
        const p = this.platz(id); if (p.ort && p.stufe === 'leer') { p.stufe = 'laedt'; p.holt = p.ort.modelleHolen().catch(e => console.warn('Station lädt nicht: ' + id, e)).then(() => this.vorwaermen(p)); }
        if (p.holt) await p.holt; if (sofort && p.stufe !== 'da') this.fertig(p);
    }
    // Gleich geht es dorthin (Sprungtor, Fähre): schon einmal anfangen und danach nicht sofort wieder freigeben
    voraus(id) { const p = this.platz(id); if (!p) return; p.fern = -30; if (p.stufe === 'leer') this.holen(id); else if (p.stufe === 'frei') { p.stufe = 'hoch'; p.shader = true; } }
    alles() { return Promise.all(this.plaetze.map(p => this.holen(p.id, true))); }
    // Shader übersetzen (der Treiber macht das nebenher) und die Texturen anstellen
    async vorwaermen(p) {
        const G = this.G, r = G.gfx.renderer, T = new Set(), alt = r.getRenderTarget(); for (const w of p.wurzeln()) sammeln(w, T, new Set()); p.schlange = [...T]; p.stufe = 'hoch'; p.shader = false;
        let fertig = null; try { r.setRenderTarget(G.gfx.composer ? G.gfx.composer.readBuffer : null); fertig = r.compileAsync(p.ort.group, G.gfx.camera, G.gfx.scene); } catch (e) { /* dann übersetzt das erste Bild */ } finally { r.setRenderTarget(alt); }
        Promise.resolve(fertig).catch(() => {}).then(() => { p.shader = true; });
    }
    fertig(p) { p.stufe = 'da'; p.schlange = []; p.fern = Math.min(0, p.fern); if (p.ort) p.ort.da = true; }
    // Alles, was nur an diesem Ort gebraucht wird, von der Grafikkarte nehmen. Beim nächsten Zeichnen käme es von selbst wieder, vorwaermen in Häppchen ist nur ruhiger
    freigeben(p) {
        const G = this.G, r = G.gfx.renderer, T = new Set(), N = new Set(), bT = new Set(), bN = new Set(), ohne = new Set(this.plaetze.filter(q => q === p || q.stufe === 'frei').flatMap(q => q.wurzeln()));
        for (const w of p.wurzeln()) sammeln(w, T, N); for (const s of [G.scene, G.interior.scene, G.gfx.far, G.gfx.planet.scene, G.tools.vs, G.flight.cs]) sammeln(s, bT, bN, ohne);
        p.schlange = []; for (const t of T) if (!bT.has(t) && r.properties.get(t).__webglTexture) { p.schlange.push(t); t.dispose(); } for (const g of N) if (!bN.has(g)) g.dispose(); p.stufe = 'frei'; p.fern = 0; if (p.ort) p.ort.da = false;
    }
    // die nächsten Texturen auf die Grafikkarte, höchstens so viele ms lang
    hochladen(p, ms) { const r = this.G.gfx.renderer, ende = performance.now() + ms; while (p.schlange.length && performance.now() < ende) { const t = p.schlange.pop(), b = t.image; if (b && (b.width || b.length) && t.version > 0) r.initTexture(t); } return !p.schlange.length; }
    update(dt) {
        const G = this.G, wo = this.wo; if (!G.playing) return; let warten = null;
        for (const p of this.plaetze) {
            p.d = G.rahmen.weit(wo, p.M); const zuSehen = G.rahmen.sichtbar[p.id], hier = p.d < DA && !G.flying;
            if (p.stufe === 'leer' && p.d < LADEN) this.holen(p.id);
            if (p.stufe === 'frei' && p.d < LADEN) { p.stufe = 'hoch'; p.shader = true; }
            if (p.stufe === 'hoch' && this.hochladen(p, hier ? HAPPEN_WARTEN : HAPPEN) && p.shader) this.fertig(p);
            if (hier && p.stufe !== 'da') warten = p;
            if (p.stufe === 'da' && (p.d > WEIT || (p.d > FREI && !zuSehen))) { if ((p.fern += dt) > RUHE) this.freigeben(p); } else p.fern = Math.min(0, p.fern);
        }
        if (warten && this.wartetSeit > LAENGSTENS) { if (warten.ort) warten.ort.da = true; warten = null; } else this.wartetSeit = warten ? this.wartetSeit + dt : 0;
        if (warten !== this.wartet) { this.wartet = warten; this.zeigen(); }
    }
    zeigen() { const p = this.wartet, e = this.tafel || (this.tafel = document.getElementById('ortladen')); if (!e) return; if (p) e.querySelector('b').textContent = p.name; e.classList.toggle('an', !!p); }
}
