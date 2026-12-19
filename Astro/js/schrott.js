// Astro räumt auf – „Der Schrott kommt wieder“ (Teil 2, T2-9): was davon in der Welt passiert.
// Nachschub legt fehlende Teile in freie Sektoren zurück (verstreut), eine Kollision dicht um einen Punkt (neues Trümmerfeld mit Segmenten).
// Ein trudelnder Satellit fliegt in 2,5 Minuten auf die Station zu – wer ihn vorher zerlegt, bekommt die doppelte Prämie, sonst gibt es Schäden.
// Ein Meteoritenschauer zieht 20 s Streifen über den Himmel und schlägt 1 bis 3 Schäden. Dazu die Tagesaufträge (Logik in daten/schrott.js).
import * as THREE from '../three.module.min.js';
import { SECTORS, WRECK_TYPES, UP } from './data.js';
import { schrottSchritt, nachschubMenge, EREIGNIS, tagPruefen, tagSchritt, heute, auftragTitel } from './daten/schrott.js';
import { neuerSchaden, SCHAEDEN } from './daten/betrieb.js';
import { EINSCHLAG } from './station.js';

const ZIEL = EINSCHLAG, fmt = n => Math.round(n).toLocaleString('de-DE');

export class Schrott {
    constructor(G) { this.G = G; this.trudler = null; this.schauerT = 0; this.tagT = 0; }
    // k Teile in einen Sektor zurücklegen – verstreut oder dicht um den Punkt nah
    zurueck(s, k, nah) {
        if (!s.built || k <= 0) return 0; const tote = []; for (let i = 0; i < s.n; i++) if (!s.alive[i]) tote.push(i); if (!tote.length) return 0;
        let wahl;
        if (nah) { const d = i => { const x = s.pos[i * 3] - nah.x, y = s.pos[i * 3 + 1] - nah.y, z = s.pos[i * 3 + 2] - nah.z; return x * x + y * y + z * z; }; wahl = tote.map(i => [d(i), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(x => x[1]); }
        else { wahl = []; for (let j = 0; j < k && tote.length; j++) { const p = Math.floor(Math.random() * tote.length); wahl.push(tote[p]); tote[p] = tote[tote.length - 1]; tote.pop(); } }
        wahl.forEach(i => s.zurueck(i)); s.lodDirty = true; this.G.state.sec[s.def.i].done = s.done; return wahl.length;
    }
    nachschub() { const st = this.G.state; let n = 0; this.G.world.sectors.forEach((s, i) => { if (i < (st.unlocked || 1) && s.built) n += this.zurueck(s, nachschubMenge(s.n, s.n - s.left)); }); return n; }
    kollision() {
        const G = this.G, st = G.state, kand = G.world.sectors.filter((s, i) => i < (st.unlocked || 1) && s.built && s.done >= s.n * 0.5);
        if (!kand.length) return false; const s = kand[Math.floor(Math.random() * kand.length)], tote = []; for (let i = 0; i < s.n; i++) if (!s.alive[i]) tote.push(i);
        const p0 = tote[Math.floor(Math.random() * tote.length)], nah = new THREE.Vector3(s.pos[p0 * 3], s.pos[p0 * 3 + 1], s.pos[p0 * 3 + 2]), k = this.zurueck(s, Math.round(s.n * EREIGNIS.kollision), nah);
        const wert = G.wrecks ? 0.25 * (400 * Math.pow(s.def.i + 1, 1.7) * 1.2 * (G.gebietFaktor || 1)) : 1000;
        for (let j = 0; j < 3; j++) G.funde.segment(nah.clone().add(new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(8)), wert, 'kollision', 1.1, null);
        this.letzteKollision = { sek: s.def.i, k, p: nah };
        G.ui.ereignis(`Kollision in Sektor ${s.def.i + 1}: neues Trümmerfeld (${fmt(k)} Teile)`, 'warn');
        G.radio('betrieb', 1, `Kowalski hier: Da sind zwei alte Satelliten zusammengekracht – in Sektor ${s.def.i + 1} „${s.def.name}“ treibt ein frisches Trümmerfeld. Und ein paar dicke Segmente.`); G.sound.deny(); return true;
    }
    trudlerStarten() {
        const G = this.G, st = G.state, i = Math.max(0, Math.min((st.unlocked || 1), SECTORS.length) - 1), a = Math.random() * Math.PI * 2, start = new THREE.Vector3(Math.cos(a), 0.25 + Math.random() * 0.3, Math.sin(a)).normalize().multiplyScalar(EREIGNIS.trudlerAbstand);
        this.trudler = G.wrecks.trudler(start, ZIEL, EREIGNIS.trudlerZeit, i, WRECK_TYPES.find(t => t.id === 'sat'));
        G.ui.ereignis('Ein Satellit trudelt auf die Station zu!', 'warn'); G.sound.deny();
        G.radio('betrieb', 1, `Kowalski hier: Alarm! Ein toter Satellit trudelt direkt auf uns zu – Einschlag in ${String(Math.round(EREIGNIS.trudlerZeit / 60 * 10) / 10).replace('.', ',')} Minuten. Zerleg ihn vorher mit dem Laser! Gibt die doppelte Prämie.`);
    }
    schauer() {
        const G = this.G; this.schauerT = EREIGNIS.schauerZeit; this.schauerSchlag = 6; G.sturm && G.sturm.schauer && G.sturm.schauer(EREIGNIS.schauerZeit);
        G.ui.ereignis('Meteoritenschauer!', 'warn'); G.radio('betrieb', 1, 'Kowalski hier: Meteoritenschauer! Kopf einziehen – gleich prasselt es auf den Rumpf.'); G.sound.deny();
    }
    update(dt) {
        const G = this.G, st = G.state; if (!dt || !st || !G.world || !G.wrecks) return;
        const r = schrottSchritt(st, dt);
        if (r.nachschub) this.nachschub();
        if (r.ereignis === 'kollision' && !this.kollision()) this.schauer();
        else if (r.ereignis === 'trudler' && !this.trudler) this.trudlerStarten();
        else if (r.ereignis === 'schauer') this.schauer();
        // Trudler
        const t = this.trudler;
        if (t) {
            if (t.dead) { this.trudler = null; G.ui.ereignis('Trudelnder Satellit zerlegt – Station gerettet', 'ok'); G.radio('betrieb', 1, 'Kowalski hier: Puh. Gerade noch. Gut gemacht, Astro – die doppelte Prämie hast du dir verdient.'); }
            else if (t.c.distanceTo(ZIEL) < 14) { this.trudler = null; G.wrecks.einschlag(t); const b = st.betrieb, neu = []; for (let k = 0; k < 2; k++) { const sc = b && neuerSchaden(b); if (sc) neu.push(sc); } if (b) b.z = Math.max(0, b.z - 0.05);
                G.shake = Math.max(G.shake || 0, 1.2); G.ui.ereignis(`Einschlag! ${neu.map(x => SCHAEDEN[x.teil].name).join(', ') || 'Zustand −5 %'}`, 'warn'); G.radio('betrieb', 1, 'Kowalski hier: Volltreffer in die Station. Das wird teuer. Nächstes Mal früher raus mit dem Laser!'); G.save(); }
        }
        // Meteoritenschauer: nach ein paar Sekunden schlagen 1 bis 3 Steine ein
        if (this.schauerT > 0) { this.schauerT -= dt; if (this.schauerSchlag !== null && (this.schauerSchlag -= dt) <= 0) { this.schauerSchlag = null; const b = st.betrieb, [a, c] = EREIGNIS.schauerSchaeden, n = a + Math.floor(Math.random() * (c - a + 1)), neu = [];
            for (let k = 0; k < n; k++) { const sc = b && neuerSchaden(b); if (sc) neu.push(sc); } if (!G.inside) G.shake = Math.max(G.shake || 0, 0.7); G.sound.boom && G.sound.boom(true);
            G.ui.ereignis(neu.length ? `Meteoritenschauer: ${neu.map(x => SCHAEDEN[x.teil].name).join(', ')}` : 'Meteoritenschauer vorbei – nichts getroffen', neu.length ? 'warn' : 'ok'); G.save(); } }
        // Tagesaufträge: Liste für heute, laufenden Auftrag zählen
        this.tagT -= dt; if (this.tagT <= 0 && st.finished && st.betrieb) { this.tagT = 2; G.world.sectors.forEach((s, i) => { if (s.built) st.sec[i].done = s.done; });
            const kand = G.wrecks.list.filter(w => !w.ereignis && !w.dead && w.sec < (st.unlocked || 1) && /^\d+-\d+$/.test(w.id)).map(w => ({ id: w.id, name: w.type.name, sec: w.sec, reward: w.reward }));
            const fehl = G.world.sectors.filter((s, i) => s.built && i < (st.unlocked || 1) && s.left > 0 && s.left <= s.n * 0.1).map(s => ({ sek: s.def.i, fehlen: s.left, count: s.n }));
            if (tagPruefen(st, heute(), kand, fehl)) G.ui.ereignis('Neue Tagesaufträge bei Kowalski', 'ok'); }
        for (const e of tagSchritt(st, dt)) {
            if (e.art === 'fertig') { G.ui.ereignis(`Tagesauftrag erledigt: ${auftragTitel(e.a)} + ${fmt(e.a.lohn)} ★`, 'ok'); G.ui.flash(`Tagesauftrag erledigt: + ${fmt(e.a.lohn)} ★`, true); G.sound.buy && G.sound.buy(); G.radio('betrieb', 1, `Kowalski hier: Auftrag erledigt – ${fmt(e.a.lohn)} Sternmünzen sind drauf.`); G.save(); }
            else { G.ui.ereignis(`Tagesauftrag verpasst: ${auftragTitel(e.a)}`, 'warn'); G.sound.deny(); }
        }
    }
}
