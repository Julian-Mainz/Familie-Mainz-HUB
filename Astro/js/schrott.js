// Astro räumt auf – das Schrottfeld füllt sich laufend auf (Teil 13, vorher T2-9): was davon in der Welt passiert.
// Nachschub legt fehlende Teile in die Zonen zurück (verstreut, nie direkt neben Astro), eine Kollision dicht um einen Punkt (neues Trümmerfeld mit Segmenten).
// Ein trudelnder Satellit fliegt in 2,5 Minuten auf die Station zu – wer ihn vorher zerlegt, bekommt die doppelte Prämie, sonst gibt es Schäden.
// Ein Meteoritenschauer zieht 20 s Streifen über den Himmel und schlägt 1 bis 3 Schäden. Dazu die Tagesaufträge (Logik in daten/schrott.js).
import * as THREE from '../three.module.min.js';
import { KINDS, WRECK_TYPES, wreckReward } from './data.js';
import { schrottSchritt, nachschubMenge, drohnenRate, drohnenEinsatz, DROHNEN, NACHSCHUB, EREIGNIS, tagPruefen, tagSchritt, heute, auftragTitel } from './daten/schrott.js';
import { neuerSchaden, SCHAEDEN } from './daten/betrieb.js';
import { EINSCHLAG } from './station.js';

const ZIEL = EINSCHLAG, fmt = n => Math.round(n).toLocaleString('de-DE');

export class Schrott {
    constructor(G) { this.G = G; this.trudler = null; this.schauerT = 0; this.tagT = 0; }
    // k Stücke in eine Zone zurücklegen – verstreut oder dicht um den Punkt nah; meide = Punkt, um den herum nichts auftaucht
    zurueck(s, k, nah, meide) {
        if (!s.built || k <= 0) return 0; const abst = (i, q) => { const x = s.pos[i * 3] - q.x, y = s.pos[i * 3 + 1] - q.y, z = s.pos[i * 3 + 2] - q.z; return x * x + y * y + z * z; }, r2 = NACHSCHUB.ruhe * NACHSCHUB.ruhe;
        if (meide && s.abstand(meide) > s.def.r * 1.5 + NACHSCHUB.ruhe) meide = null;
        const tote = []; for (let i = 0; i < s.n; i++) if (!s.alive[i] && !(meide && abst(i, meide) < r2)) tote.push(i); if (!tote.length) return 0;
        let wahl;
        if (nah) wahl = tote.map(i => [abst(i, nah), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(x => x[1]);
        else if (k >= tote.length) wahl = tote;
        else { wahl = []; for (let j = 0; j < k; j++) { const p = Math.floor(Math.random() * tote.length); wahl.push(tote[p]); tote[p] = tote[tote.length - 1]; tote.pop(); } }
        wahl.forEach(i => s.zurueck(i)); s.lodDirty = true; this.G.state.sec[s.def.i].done = s.done; return wahl.length;
    }
    nachschub(sek = NACHSCHUB.takt, meide) { let n = 0; this.G.world.sectors.forEach(s => { if (s.built) n += this.zurueck(s, nachschubMenge(s.n, s.n - s.left, sek), null, meide); }); return n; }
    // Was passiert ist, während das Spiel zu war: Das Feld füllt sich auf, die Sammler arbeiten halb so schnell (höchstens 8 Stunden). Gibt { parts, value, zonen: [{ parts, value }], sec } der Drohnen zurück oder null
    nachholen(sek) {
        const G = this.G, st = G.state, W = G.world; if (!(sek >= 60)) return null; const drohnen = Math.min(sek, DROHNEN.hoechstens), stueck = 600, zonen = W.sectors.map(() => ({ parts: 0, value: 0, rest: 0 })), einsatz = drohnenEinsatz(st);
        for (let t = 0; t < drohnen; t += stueck) { const dt = Math.min(stueck, drohnen - t); this.nachschub(dt);
            W.sectors.forEach((s, i) => { const z = zonen[i]; z.rest += drohnenRate(st, i, einsatz[i]) * DROHNEN.offline * dt / s.def.per;
                const n = Math.floor(z.rest); if (n > 0) { const got = s.takeRun(n, j => { z.value += KINDS[s.kind[j]].value * s.def.per; }); z.parts += got * s.def.per; z.rest -= n; } }); }
        if (sek > drohnen) this.nachschub(Math.min(NACHSCHUB.dauer, sek - drohnen));
        W.sectors.forEach((s, i) => { st.sec[i].done = s.done; }); const parts = zonen.reduce((a, z) => a + z.parts, 0);
        return parts ? { parts, value: zonen.reduce((a, z) => a + z.value, 0), zonen, sec: drohnen } : null;
    }
    // Zwei Satelliten krachen zusammen: frisches, dichtes Trümmerfeld und drei Segmente, in einer Zone, in der Astro schon etwas ausrichten kann
    kollision() {
        const G = this.G, st = G.state, weit = (st.ships || []).length ? 2 : (st.stat.zone || [])[1] > 0 ? 1 : 0, kand = G.world.sectors.filter((s, i) => i <= weit && s.built && s.left > 0);
        if (!kand.length) return false; const s = kand[Math.floor(Math.random() * kand.length)], wo = G.flying && G.flight.holder ? G.flight.holder.position : G.player.pos, liste = []; for (let i = 0; i < s.n; i++) if (!s.alive[i]) liste.push(i);
        const nah = new THREE.Vector3(); for (let v = 0; v < 12; v++) { nah.fromArray(s.pos, (liste.length ? liste[Math.floor(Math.random() * liste.length)] : Math.floor(Math.random() * s.n)) * 3); if (nah.distanceTo(wo) > NACHSCHUB.ruhe * 1.5) break; }
        const k = this.zurueck(s, Math.round(s.n * EREIGNIS.kollision), nah, wo), [lo, hi] = s.def.wracks.stufen, wert = 0.25 * wreckReward((lo + hi) / 2, { hp: 1 });
        for (let j = 0; j < 3; j++) G.funde.segment(nah.clone().add(new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(8)), wert, 'kollision', 1.1, null);
        this.letzteKollision = { sek: s.def.i, k, p: nah };
        G.ui.ereignis(`Kollision ${s.def.im}: neues Trümmerfeld${k ? ` (${fmt(k * s.def.per)} Teile)` : ''}`, 'warn');
        G.radio('betrieb', 1, `Kowalski hier: Da sind zwei alte Satelliten zusammengekracht, ${s.def.im} vom Schrottfeld. Da treiben frische Trümmer und ein paar dicke Segmente.`); G.sound.deny(); return true;
    }
    trudlerStarten() {
        const G = this.G, st = G.state, i = Math.min(7, 2 + (st.ships || []).length), a = Math.random() * Math.PI * 2, start = new THREE.Vector3(Math.cos(a), 0.25 + Math.random() * 0.3, Math.sin(a)).normalize().multiplyScalar(EREIGNIS.trudlerAbstand);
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
        if (r.nachschub) this.nachschub(r.nachschub, G.flying && G.flight.holder ? G.flight.holder.position : G.player.pos);
        if (r.ereignis === 'kollision') this.kollision();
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
        this.tagT -= dt; if (this.tagT <= 0 && st.betrieb) { this.tagT = 2;
            const kand = G.wrecks.list.filter(w => !w.ereignis && !w.dead && !w.type.riesig && /^\d+-\d+$/.test(w.id)).map(w => ({ id: w.id, name: w.type.name, sec: w.sec, reward: w.reward }));
            if (tagPruefen(st, heute(), kand)) G.ui.ereignis('Neue Tagesaufträge bei Kowalski', 'ok'); }
        for (const e of tagSchritt(st, dt)) {
            if (e.art === 'fertig') { G.ui.ereignis(`Tagesauftrag erledigt: ${auftragTitel(e.a)} + ${fmt(e.a.lohn)} ★`, 'ok'); G.ui.flash(`Tagesauftrag erledigt: + ${fmt(e.a.lohn)} ★`, true); G.sound.buy && G.sound.buy(); G.radio('betrieb', 1, `Kowalski hier: Auftrag erledigt – ${fmt(e.a.lohn)} Sternmünzen sind drauf.`); G.save(); }
            else { G.ui.ereignis(`Tagesauftrag verpasst: ${auftragTitel(e.a)}`, 'warn'); G.sound.deny(); }
        }
    }
}
