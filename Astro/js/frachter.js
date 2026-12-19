// Teil 2, Schritt T2-2: Versorgungsfrachter VF-2 „Pelikan“ und Frachtlager im Hangar.
// Außen fliegt der Frachter zum Hangartor und wieder weg; innen steht er hinter dem Kraftfeld und die Kisten stapeln sich im Frachtlager.
// Der Ablauf selbst (Zeiten, Kisten) steckt in daten/betrieb.js – hier wird nur gezeigt, was der Spielstand sagt.
import * as THREE from '../three.module.min.js';
import { frachterModell } from './ships.js';
import { DOCK_AUS, innenPunkt } from './station.js';
import { BESTELLUNG, FRACHT } from './daten/betrieb.js';
import { FRACHTPLATZ } from './daten/raeume.js';

const V = () => new THREE.Vector3();
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// Frachtlager im Hangar: 2 × 5 Plätze zwischen Treppe und Kraftfeld, bis zu vier Kisten hoch (mit Lagermodul bis 36 Kisten)
export const LAGERPLATZ = FRACHTPLATZ;                       // Teil 3: im Frachtlager (Strebe B)
const INNEN = { x: 80 + 15, y: 6, z: -32 };                 // angedockt hinter dem Kraftfeld, Bug zum Hangar

function kistenMat(x) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), col = '#' + x.farbe.toString(16).padStart(6, '0');
    g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 256; i += 32) g.fillRect(i, 0, 3, 256);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
    g.fillStyle = '#f4f4f0'; g.fillRect(28, 92, 200, 72); g.fillStyle = '#111827'; g.font = 'bold 34px Rajdhani, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(x.name.toUpperCase(), 128, 118); g.font = '22px Rajdhani, Arial, sans-serif'; g.fillText('VF-2 · ORBIT 1', 128, 146);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.1 });
}

export class Frachter {
    constructor(G) {
        this.G = G;
        // außen
        this.aussen = frachterModell(); this.aussen.visible = false; G.scene.add(this.aussen);
        this.out = DOCK_AUS.clone(); const side = V().crossVectors(new THREE.Vector3(0, 1, 0), this.out).normalize();
        this.dock = innenPunkt(INNEN.x, INNEN.y, INNEN.z);                // außen genau dort, wo er von innen hinter dem Kraftfeld liegt
        this.fern = this.dock.clone().addScaledVector(this.out, 1400).addScaledVector(side, 500).add(new THREE.Vector3(0, 220, 0));
        this.weg = this.dock.clone().addScaledVector(this.out, 1600).addScaledVector(side, -400).add(new THREE.Vector3(0, 300, 0));
        // innen: Frachter hinter dem Kraftfeld und Kisten im Frachtlager
        const I = G.interior; this.innen = frachterModell(); this.innen.visible = false; this.innen.rotation.y = -Math.PI / 2; I.scene.add(this.innen);
        this.kisten = new THREE.Group(); I.scene.add(this.kisten); this.mats = Object.fromEntries(BESTELLUNG.map(x => [x.id, kistenMat(x)]));
        this.geo = new THREE.BoxGeometry(LAGERPLATZ.kiste, LAGERPLATZ.kiste, LAGERPLATZ.kiste); this.lagerKey = '';
        this.blink = 0;
    }
    // aktuelle Lage außen (für Tests und Kamera)
    lage() { return this.aussen.visible ? this.aussen.position.clone() : null; }
    update(dt) {
        const st = this.G.state, b = st.betrieb, f = b && b.flug; this.blink += dt;
        // ---- außen ----
        const A = this.aussen;
        if (f && f.phase === 'anflug' && f.t < 60) { const k = ease(1 - f.t / 60), p = this.fern.clone().lerp(this.dock, k); A.position.copy(p); A.lookAt(this.dock.clone().addScaledVector(this.out, -40)); A.visible = true; }
        else if (f && f.phase === 'angedockt') { A.position.copy(this.dock); A.lookAt(this.dock.clone().addScaledVector(this.out, -40)); A.position.y += Math.sin(this.blink * 0.6) * 0.15; A.visible = true; }
        else if (f && f.phase === 'abflug') { const k = ease(1 - f.t / FRACHT.abflug) ** 1.6; A.position.copy(this.dock).lerp(this.weg, k); A.lookAt(this.weg); A.visible = true; }
        else A.visible = false;
        // ---- innen: kurz vor Ankunft gleitet er heran, beim Abflug weg ----
        const I = this.innen, ziel = new THREE.Vector3(INNEN.x, INNEN.y, INNEN.z);
        if (f && f.phase === 'anflug' && f.t < 10) { const k = ease(1 - f.t / 10); I.position.set(INNEN.x + 160 * (1 - k), INNEN.y + 20 * (1 - k), INNEN.z + 40 * (1 - k)); I.visible = true; }
        else if (f && f.phase === 'angedockt') { I.position.copy(ziel); I.position.y += Math.sin(this.blink * 0.6) * 0.1; I.visible = true; }
        else if (f && f.phase === 'abflug' && f.t > FRACHT.abflug - 10) { const k = ease((FRACHT.abflug - f.t) / 10); I.position.set(INNEN.x + 160 * k, INNEN.y + 30 * k, INNEN.z - 40 * k); I.visible = true; }
        else I.visible = false;
        // ---- Kisten im Frachtlager ----
        const key = b ? BESTELLUNG.map(x => b.lager[x.id]).join(',') : '';
        if (key !== this.lagerKey) { this.lagerKey = key; this.kistenBauen(b); }
    }
    kistenBauen(b) {
        const I = this.G.interior, hatte = this.kisten.children.length; this.kisten.clear(); I.koll.entfernen('fracht'); if (!b) { if (hatte) I.buildGrid(); return; }
        const liste = []; BESTELLUNG.forEach(x => { for (let i = 0; i < b.lager[x.id]; i++) liste.push(x.id); });
        const K = LAGERPLATZ.kiste, plaetze = []; for (const z of LAGERPLATZ.z) for (const x of LAGERPLATZ.x) plaetze.push([x, z]);
        liste.slice(0, plaetze.length * 4).forEach((id, i) => { const [x, z] = plaetze[i % plaetze.length], lage = Math.floor(i / plaetze.length);
            const m = new THREE.Mesh(this.geo, this.mats[id]); m.position.set(x, K / 2 + lage * K + 0.01, z); m.rotation.y = ((i * 37) % 7 - 3) * 0.02; m.castShadow = m.receiveShadow = true; m.userData.kiste = id; this.kisten.add(m);
            if (lage === 0) I.koll.box(x - K / 2 - 0.1, z - K / 2 - 0.1, x + K / 2 + 0.1, z + K / 2 + 0.1, 'fracht'); });
        I.buildGrid();                                   // Laufraster neu: man läuft nicht durch die Kisten
    }
}
