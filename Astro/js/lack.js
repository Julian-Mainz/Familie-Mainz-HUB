// Astro räumt auf – Lack für die Tierschiffe (Teil 12, T12-6). Farben in js/daten/lack.js, die Struktur im Lack kommt weiter aus js/kern/oberflaeche.js.
// lackieren() tauscht die Materialien eines Modells aus. Beim Umlackieren (Umlackierung) läuft eine Naht vom Bug zum Heck, davor alt, dahinter neu, zwei Drohnen sprühen.
import * as THREE from '../three.module.min.js';
import { lackDef } from './daten/lack.js';

// Lacke, die buildShip() ohne weitere Angabe nimmt: Spielstand des Spielers (setzt js/main.js)
export const LACKWAHL = { st: null };
const FERTIG = new Map(), LACKBAR = ['haut_hell', 'haut_mittel', 'haut_signal', 'container_petrol', 'haut_dunkel'], AKZENT = ['haut_signal', 'container_petrol'];
export const lackbar = n => LACKBAR.includes(n);
const farbe = (basis, schiff, lack) => { const l = lackDef(schiff, lack), f = l && l.farben && l.farben[basis.name]; return f == null ? basis.color : FARBEN[f] || (FARBEN[f] = new THREE.Color(f)); }, FARBEN = {};
function material(basis, schiff, lack) {
    const l = lackDef(schiff, lack); if (!l || !l.farben || l.farben[basis.name] == null) return basis;
    const k = basis.uuid + lack; let m = FERTIG.get(k); if (!m) { m = basis.clone(); m.color.copy(farbe(basis, schiff, lack)); m.lampen = basis.lampen; FERTIG.set(k, m); } return m;
}
// Alle lackierten Flächen eines Modells: fn(mesh, Grundmaterial). In der Schleusenkammer (und innen, akzente = true) wechseln nur die Akzente, der Bug vor der Cockpitscheibe ganz
function flaechen(wurzel, akzente, fn) {
    const lauf = (o, nur) => { nur = o.name === 'KAMMER' ? true : o.name === 'BUG' ? false : nur; if (o.isMesh && !Array.isArray(o.material) && !o.isInstancedMesh) { const b = o.userData.grund || o.material; if (b.isFlaeche && (nur ? AKZENT : LACKBAR).includes(b.name)) { o.userData.grund = b; fn(o, b); } } for (const c of o.children) lauf(c, nur); };
    lauf(wurzel, akzente);
}
export function lackieren(wurzel, schiff, lack, akzente = false) { if (lackDef(schiff, lack)) flaechen(wurzel, akzente, (o, b) => { o.material = material(b, schiff, lack); }); return wurzel; }

// ---------- Umlackieren mit Naht und Drohnen ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), _q = V(), NEBEL = 260;
export class Umlackierung {
    // drohne() baut eine kleine Lackdrohne (Bug nach +z), eltern = Gruppe des Schiffs (Bug nach +z), laenge/breite/hoehe in Metern
    constructor(G, { eltern, huelle, schiff, von, nach, laenge, breite, hoehe, drohne, fertig }) {
        Object.assign(this, { G, eltern, huelle, schiff, nach, fertig, laenge, t: 0, dauer: 2.2 + laenge * 0.075, ton: 0 }); const M = this.mat = new Map(), glut = new THREE.Color((lackDef(schiff, nach).feld || ['#fff'])[0]).lerp(new THREE.Color(0xffffff), 0.35);
        flaechen(huelle, false, (o, b) => { let m = M.get(b); if (!m) { m = material(b, schiff, nach).clone(); m.lampen = b.lampen; m.naht = { alt: { value: farbe(b, schiff, von).clone() }, z: { value: laenge }, glut: { value: glut } }; M.set(b, m); } o.material = m; });
        this.mass = [breite, hoehe]; this.drohnen = [-1, 1].map(s => { const d = drohne(); d.userData.seite = s; eltern.add(d); return d; });
        const g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(NEBEL * 3).fill(-999), 3); g.setAttribute('position', this.P); this.teil = Array.from({ length: NEBEL }, () => ({ v: V(), l: 0 })); this.nr = 0;
        const f = new THREE.Color((lackDef(schiff, nach).feld)[0]).lerp(new THREE.Color(0xffffff), 0.25); this.nebel = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, color: f, map: nebelBild(), transparent: true, opacity: 0.16, depthWrite: false })); this.nebel.frustumCulled = false; eltern.add(this.nebel);
    }
    update(dt, hoerbar) {
        this.t += dt; const k = Math.min(1, this.t / this.dauer), z = this.laenge * (0.56 - k * 1.12), [b, h] = this.mass; for (const m of this.mat.values()) m.naht.z.value = z;
        for (const d of this.drohnen) { const s = d.userData.seite, w = this.t * 2.6 + (s > 0 ? 0 : 1.4), x = s * (b * 0.5 + 1.7 + Math.sin(this.t * 5) * 0.1), y = h * (0.52 + 0.36 * Math.sin(w)); d.position.set(x, y, z + 0.3); d.lookAt(d.parent.localToWorld(_p.set(0, h * 0.5, z)));
            for (let i = 0; i < 5; i++) { const q = this.teil[this.nr], j = this.nr; this.nr = (this.nr + 1) % NEBEL; q.l = 0.3 + Math.random() * 0.3; q.v.set(-s * (3.4 + Math.random() * 2), (h * 0.5 - y) * 0.5 + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2.6); const w0 = Math.random(); this.P.setXYZ(j, x - s * (0.6 + w0 * 1.2), y, z + 0.1); } }
        this.teil.forEach((q, j) => { if (q.l <= 0) return; q.l -= dt; if (q.l <= 0) this.P.setXYZ(j, 0, -999, 0); else this.P.setXYZ(j, this.P.getX(j) + q.v.x * dt, this.P.getY(j) + q.v.y * dt, this.P.getZ(j) + q.v.z * dt); }); this.P.needsUpdate = true;
        if (hoerbar > 0 && (this.ton -= dt) <= 0) { this.ton = 0.16; this.G.sound.noise(0.2, 3200 + Math.random() * 900, 0.05 * hoerbar); }
        if (k >= 1) { this.ende(); return false; } return true;
    }
    ende() { if (this.aus) return; this.aus = true; lackieren(this.huelle, this.schiff, this.nach); for (const m of this.mat.values()) m.dispose(); for (const d of this.drohnen) d.removeFromParent(); this.nebel.removeFromParent(); this.nebel.geometry.dispose(); this.nebel.material.dispose(); if (this.fertig) this.fertig(); }
}
let NEBELBILD = null;
function nebelBild() { if (NEBELBILD) return NEBELBILD; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return NEBELBILD = new THREE.CanvasTexture(c); }
