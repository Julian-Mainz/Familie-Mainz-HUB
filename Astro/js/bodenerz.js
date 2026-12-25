// Astro räumt auf – Teil 15 (T15-4): Erzadern im Boden des Planeten.
// Für den Rest des Spiels ist der Boden ein fünftes Asteroidenfeld (js/asteroiden.js): Seine Steine sind die Felsen aus js/daten/bodenerz.js, halb im Staub versunken. Bohrer, Scanner, Radar und Anzeige arbeiten damit wie im All.
// Anders als dort wandert die Liste mit: Sie enthält nur, was rund um die Kamera steht. Die Lagen rechnen in der Welt, die gerade gilt (HIER), und werden neu gesetzt, wenn sie wechselt.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { hoehenDa, bodenHoehe, bodenNatur } from './daten/boden.js';
import { felsenUm, fels, istBoden, gegendBei, erzText, BODEN_AB } from './daten/bodenerz.js';
import { EBENE, richtung, weg } from './daten/ebene.js';
import { asteroidMaterial } from './felslook.js';

const R = PLANET.r, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _n = V(), _q = new THREE.Quaternion(), WEIT = 330, HOCH = 260, MERKEN = 400;   // so weit sind Felsen zu sehen (m), ab dieser Höhe über dem Boden gibt es sie; so viele gescannte Felsen merkt sich der Spielstand
export const BODENFELD = 4;

export class Bodenerz {
    constructor(A, G) {
        this.A = A; this.G = G; this.steine = new Map(); this.letzt = null; this.welt = ''; const g = new THREE.Group(); g.name = 'bodenerz'; g.visible = false; G.scene.add(g);
        // gleiche Form wie die Felder in js/asteroiden.js
        this.feld = { F: { id: 'boden', name: 'Bodenerz', ab: BODEN_AB }, gruppe: g, O: g.position, B: V(), liste: [], fern: [], gerolle: [], gebaut: true, boden: true };
        const p = richtung(...EBENE.boje); this.bojeN = V(p.x, p.y, p.z); this.ort = V(...EBENE.n).multiplyScalar(R + EBENE.h + 6).add(PLANET.mitte); this.ort.echt = true;   // Mitte der Helium-Ebene für Karte und Marken
    }
    // Ist die Kamera tief genug über dem Planeten?
    hier(cam) { const pl = this.G.gfx.planet; return hoehenDa() && pl.gelaende.da && (HIER.id === 'boden' || pl.grund(cam) < HOCH); }
    // Richtung und Lage im Rahmen des Depots ↔ in der Welt, die gerade gilt
    richtung(p, o = _n) { return o.copy(p).sub(HIER.mitte).applyQuaternion(this.G.gfx.planet.welt).normalize(); }
    lage(n, r, o) { return o.copy(n).multiplyScalar(r).applyQuaternion(_q.copy(this.G.gfx.planet.welt).invert()).add(HIER.mitte); }
    // Fels für die Listen des Asteroidenfelds, einmal je Kennung
    stein(a) {
        let x = this.steine.get(a.id); if (x) return x; const q = new THREE.Quaternion().fromArray(a.q); x = { a, m: null, c: V(), q: q.clone(), echt: q, n: V(...a.n), r: a.r, R: a.r * 1.85, inv: new THREE.Quaternion(), stufe: 4, brocken: null, d: 1e9 };
        this.steine.set(a.id, x); return x;
    }
    // Stein zu einer Kennung aus dem Spielstand
    nachId(id) { const a = istBoden(id) && fels(id); return a ? this.stein(a) : null; }
    stellen(x) { this.lage(x.n, R + bodenNatur(x.n.x, x.n.y, x.n.z) + x.a.tief, x.c); x.q.copy(this.G.gfx.planet.welt).invert().multiply(x.echt); x.inv.copy(x.q).invert(); x.brocken = null; if (x.m) this.ausrichten(x); }
    ausrichten(x) { const m = x.m; m.position.copy(x.c).sub(this.feld.O); m.quaternion.copy(x.q); m.scale.setScalar(x.a.r); m.updateMatrix(); m.updateMatrixWorld(true); }
    // Vor jedem Bild, solange das Bodenfeld gilt: Liste nachführen, wenn die Kamera gewandert ist oder die Welt gewechselt hat
    update(cam, neu) {
        const pl = this.G.gfx.planet, w = HIER.id + pl.welt.toArray().map(v => v.toFixed(6)) + [HIER.mitte.x, HIER.mitte.y, HIER.mitte.z].map(v => v.toFixed(1)), welt = w !== this.welt, n = this.richtung(cam); if (!welt && !neu && this.letzt && this.letzt.distanceTo(n) * R < 12) { this.sonne(); return; }
        const f = this.feld; this.letzt = n.clone(); if (welt) { this.welt = w; f.O.copy(cam).round(); f.gruppe.updateMatrixWorld(true); this.lage(this.bojeN, R + bodenHoehe(this.bojeN.x, this.bojeN.y, this.bojeN.z), f.B); f.boje = null; }
        const L = [], alt = new Set(f.liste); for (const a of felsenUm(this.letzt, WEIT)) { const x = this.stein(a); if (welt || !alt.has(x)) { this.stellen(x); this.bauen(x); } alt.delete(x); L.push(x); }
        for (const x of alt) this.weg(x); f.liste = L; this.A.satz = null; this.A.fernSatz = null; this.sonne(true);
        if (this.steine.size > 900) for (const [id, x] of this.steine) if (!x.m) this.steine.delete(id);
        { const b = this.boje || (this.boje = this.A.bojeFuerBoden && this.A.bojeFuerBoden()); if (b) { b.visible = weg(this.letzt.x, this.letzt.y, this.letzt.z) < 1500; if (b.visible) { f.gruppe.add(b); b.position.copy(f.B).sub(f.O); b.quaternion.copy(pl.welt).invert().multiply(_q.setFromUnitVectors(_v.set(0, 1, 0), this.bojeN)); b.updateMatrixWorld(true); } } }
    }
    bauen(x) { if (!x.m) { x.m = new THREE.Mesh(this.A.netz(x.a.form, 4), asteroidMaterial(x.a, this.A.hoehenbild(x.a.form), this.A.q)); x.stufe = 4; x.m.matrixAutoUpdate = false; x.m.receiveShadow = true; x.m.name = 'erzfels ' + x.a.id; } this.ausrichten(x); this.feld.gruppe.add(x.m); }
    weg(x) { if (!x.m) return; x.m.removeFromParent(); x.m.material.dispose(); x.m = null; x.brocken = null; }
    leeren() { for (const x of this.feld.liste) this.weg(x); this.feld.liste = []; this.letzt = null; this.welt = ''; this.feld.gruppe.visible = false; }
    // Der Eigenschatten der Felsen rechnet mit der Sonne dieser Welt
    sonne(immer) { const s = this.G.gfx.planet.sonne; if (!immer && this.s && this.s.distanceToSquared(s) < 1e-8) return; this.s = s.clone(); for (const x of this.feld.liste) if (x.m) x.m.material.userData.u.uSonnO.value.copy(s).applyQuaternion(x.inv); }
    // ---------- Laufen ----------
    // Oberseite eines Felsens unter Astro (Weltkoordinaten, p = Füße) als Höhe über p, sonst null
    tritt(p, auf = 0.5) {
        let best = null; for (const x of this.feld.liste) { const dx = p.x - x.c.x, dz = p.z - x.c.z; if (dx * dx + dz * dz > x.R * x.R) continue; _v.copy(p); _v.y += auf; let h = this.A.hoehe(x, _v); if (h < 0) continue; for (let i = 0; i < 24 && h > 0.02 && _v.y > x.c.y - x.r; i++) { _v.y -= Math.max(0.03, h * 0.7); h = this.A.hoehe(x, _v); } if (h <= 0.03 && (best == null || _v.y - p.y > best)) best = _v.y - p.y; } return best;
    }
    // Steckt Astro (Füße p, Radius r) in einem Fels oder Erzbrocken?
    zu(p, r) {
        for (const x of this.feld.liste) { if (Math.abs(p.x - x.c.x) > x.R + r || Math.abs(p.z - x.c.z) > x.R + r) continue; for (const y of [0.55, 1.3]) { _v.copy(p); _v.y += y; if (this.A.hoehe(x, _v) < r * 0.8) return true; }
            for (const b of this.A.brockenVon(x)) { if (!this.A.steht(b)) continue; const dy = b.mitte.y - p.y; if (dy > 0.3 && dy < 1.9 && Math.hypot(b.mitte.x - p.x, b.mitte.z - p.z) < b.r * 0.7 + r) return true; } } return false;
    }
    // Liegt ein Erzfels im Umkreis r um die Richtung n? (js/landung.js)
    imWeg(n, r) { for (const a of felsenUm(n, r + 7)) if (Math.hypot(a.n[0] - n.x, a.n[1] - n.y, a.n[2] - n.z) * R < r + a.r * 1.3) return true; return weg(n.x, n.y, n.z) < 200 && this.bojeN.distanceTo(n) * R < r + 3; }
    // ---------- Anzeige ----------
    gegend(p) { const n = this.richtung(p); return gegendBei(n.x, n.y, n.z); }
    text(p) { const g = this.gegend(p); return `${g.name} · ${erzText(g)}`; }
    // Nur die zuletzt gescannten Felsen merken
    merken() { const F = this.G.state.erzfeld, L = F.s.filter(istBoden); if (L.length > MERKEN) { const raus = new Set(L.slice(0, L.length - MERKEN)); F.s = F.s.filter(id => !raus.has(id)); } }
}
