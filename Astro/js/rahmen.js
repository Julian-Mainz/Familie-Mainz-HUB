// Astro räumt auf – Teil 14 (T14-3): von einer Welt in die nächste. Jede Station und jedes Feld hat seine eigene flache Welt (js/daten/orte.js), gerechnet wird immer in der des nächsten Orts.
// Im Flug wechselt sie auf halber Strecke: Schiff, Tempo und Kamera werden gemeinsam gedreht und verschoben, zu sehen ist davon nichts. Zu Fuß, nach Sprüngen und beim Laden stimmt die Lage schon.
// Orte einer anderen Welt stehen für alles außer dem Zeichnen an ihrem eigenen Platz. Nur für das Bild (zeigen, danach zurueck) rücken sie dorthin, wo man sie von hier aus sieht.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER, verdeckt, strecke } from './daten/planet.js';
import { ORTE, ORT_IDS, FESTE, insEchte, ausEchtem, wechselDrehung, ortBei, naechsterOrt } from './daten/orte.js';

const SICHT = 14500;                                                      // weiter weg steht immer der Planet dazwischen oder der Ort ist nur ein Punkt (m)
const _e = {}, _q = new THREE.Quaternion(), _d = new THREE.Vector3();

export class Rahmen {
    constructor(G) { this.G = G; this.dinge = Object.fromEntries([...FESTE, 'boden'].map(id => [id, []])); this.versetzt = []; this.sichtbar = {}; this.setze('depot'); }
    get id() { return HIER.id; }
    // Ein Ding, das zu einem Ort gehört und auch aus der Nachbarwelt zu sehen sein soll. fern = false: aus einer anderen Welt gar nicht zeichnen
    dazu(id, holen, fern = true) { this.dinge[id].push({ holen: typeof holen === 'function' ? holen : () => holen, fern }); }
    // Welt wählen, ohne etwas umzurechnen
    setze(id) { if (HIER.id === id && this.bereit) return false; this.bereit = true; this.G.gfx.planet.wechsel(id); if (this.G.absturz) this.G.absturz.stellen(); if (this.G.posten) this.G.posten.stellen(); return true; }
    // Lage auf dem Kartenblatt (Station, Zielmarke, Boje …) → so liegt sie in der Welt, in der gerade gerechnet wird
    // p.echt: Die Lage ist schon die auf der echten Kugel (Stellen im freien Gelände, js/landung.js)
    hier(p, o = new THREE.Vector3()) { if (p.echt) return ausEchtem(p, HIER.id, o); const id = ortBei(p); return id === HIER.id ? o.copy(p) : ausEchtem(insEchte(p, id, _e), HIER.id, o); }
    // eigene Lage (Schiff, Astro, Kamera) auf der echten Kugel
    echt(p, o = new THREE.Vector3()) { return insEchte(p, HIER.id, o); }
    // Lage auf dem Kartenblatt auf der echten Kugel
    ortEcht(p, o = new THREE.Vector3()) { return insEchte(p, ortBei(p), o); }
    weit(von, ziel) { return strecke(von, this.hier(ziel, _d)); }
    // Zu Fuß, nach einem Sprung, in einer Station: es gilt die Welt, in der p liegt
    zuFuss(p) { if (this.setze(ortBei(p))) this.G.gfx.planet.setze(p); }
    // Im Flug: ist ein anderer Ort näher, wechselt die Welt, und alles, was mitfliegt, kommt mit
    flug(p) {
        const nach = naechsterOrt(insEchte(p, HIER.id, _e), HIER.id); return nach === HIER.id ? false : this.wechsle(nach, p);
    }
    // Mit allem, was mitfliegt, in die Welt eines bestimmten Orts. p = Lage des Schiffs
    wechsle(nach, p) {
        const von = HIER.id, G = this.G, F = G.flight, P = G.player, pl = G.gfx.planet, q = _q.fromArray(wechselDrehung(von, nach)).clone(), um = v => ausEchtem(insEchte(v, von, _e), nach, v), fertig = new Set();
        const lage = v => { if (v && !fertig.has(v)) { fertig.add(v); um(v); } };
        for (const v of [p, P.pos, F.holder.position, G.camera.position, pl.ort]) lage(v);
        for (const v of [P.vel, P.dir, F.fwd, F.up, F.right]) v.applyQuaternion(q);
        G.camera.quaternion.premultiply(q); F.holder.quaternion.premultiply(q); pl.oben.premultiply(q); F.holder.updateMatrixWorld(true); G.camera.updateMatrixWorld();
        for (const d of G.walbord.drohnen) if (d) { lage(d.m.position); d.m.quaternion.premultiply(q); d.vel.applyQuaternion(q); }
        F.flyers.length = 0; G.scanMarks = []; pl.wechsel(nach); if (G.absturz) G.absturz.stellen(); if (G.posten) G.posten.stellen(); return true;
    }
    // ---------- Zeichnen ----------
    // Kurz vor dem Bild: Dinge der anderen Orte an die Stelle rücken, an der man sie von hier aus sieht, oder weglassen
    zeigen(cam) {
        const F = this.G.flight; if (F && F.holder.visible && !this.G.flying && !this.G.bord.imAll && ortBei(F.holder.position) !== HIER.id) { F.holder.visible = false; this.versetzt.push({ o: F.holder }); }   // das eigene Schiff wartet woanders
        for (const id of ORT_IDS) {
            this.sichtbar[id] = id === HIER.id; if (id === HIER.id) continue; const L = this.dinge[id]; if (!L.length) continue;
            const [x, y, z] = ORTE[id].p; ausEchtem(insEchte({ x, y, z }, id, _e), HIER.id, _d); const nah = _d.distanceTo(cam) < SICHT, da = nah && !verdeckt(cam, _d, PLANET.r - 200) && !(this.G.lader && this.G.lader.fehlt(id)); this.sichtbar[id] = nah && !verdeckt(cam, _d, PLANET.r - 40); const q = da ? _q.fromArray(wechselDrehung(id, HIER.id)) : null;
            for (const t of L) for (const o of [].concat(t.holen() || [])) {
                if (!o || !o.visible) continue; const a = { o, p: null, q: null }; this.versetzt.push(a); if (!da || !t.fern) { o.visible = false; continue; }
                a.p = o.position.clone(); a.q = o.quaternion.clone(); ausEchtem(insEchte(o.position, id, _e), HIER.id, o.position); o.quaternion.premultiply(q); if (!o.matrixAutoUpdate) o.updateMatrix();
            }
        }
    }
    // Gleich nach dem Bild steht alles wieder an seinem eigenen Platz
    zurueck() { for (const a of this.versetzt) { if (a.p) { a.o.position.copy(a.p); a.o.quaternion.copy(a.q); a.o.updateMatrixWorld(true); } else a.o.visible = true; } this.versetzt.length = 0; }
}
