// Teil 2, Schritt T2-2: Versorgungsfrachter VF-2 „Pelikan“ und Frachtlager.
// Teil 3: der Frachter landet auf Pad B1 und fliegt wieder weg (von innen durch die Fenster zu sehen); die Kisten stapeln sich im Frachtlager auf dem Betriebsdeck.
// Der Ablauf selbst (Zeiten, Kisten) steckt in daten/betrieb.js – hier wird nur gezeigt, was der Spielstand sagt.
import * as THREE from '../three.module.min.js';
import { frachterModell, DUESEN, strahlBauen, strahlSetzen } from './ships.js';
import { FRACHT_DOCK, FRACHT_AUS } from './station.js';
import { BESTELLUNG, FRACHT } from './daten/betrieb.js';
import { FRACHTPLATZ } from './daten/raeume.js';

const V = () => new THREE.Vector3();
const V3Q = r => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), r);           // Drehung: Bug (+z) in diese waagerechte Richtung
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// Frachtlager: 2 × 5 Plätze, bis zu vier Kisten hoch (mit Lagermodul bis 36 Kisten)
export const LAGERPLATZ = FRACHTPLATZ;                       // Teil 3: im Frachtlager (Betriebsdeck)

function kistenMat(x) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), col = '#' + x.farbe.toString(16).padStart(6, '0');
    g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 256; i += 32) g.fillRect(i, 0, 3, 256);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
    g.fillStyle = '#f4f4f0'; g.fillRect(28, 92, 200, 72); g.fillStyle = '#111827'; g.font = 'bold 34px Rajdhani, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(x.name.toUpperCase(), 128, 118); g.font = '22px Rajdhani, Arial, sans-serif'; g.fillText('VF-2 · MONDORBIT', 128, 146);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.1 });
}

export class Frachter {
    constructor(G) {
        this.G = G;
        // außen
        this.aussen = frachterModell(); this.aussen.visible = false; G.scene.add(this.aussen); this.strahlen = []; this.quelle = '';
        this.out = FRACHT_AUS.clone(); const side = V().crossVectors(new THREE.Vector3(0, 1, 0), this.out).normalize();
        this.dock = FRACHT_DOCK.clone(); this.dock.y -= 3.12;               // Teil 3: landet auf Pad B1 (von innen durch die Fenster zu sehen), seit T6-4 steht er dort auf seinen Landebeinen
        this.eben = V().set(-this.out.x, 0, -this.out.z).normalize(); this.qPad = V3Q(this.eben); this.qFlug = new THREE.Quaternion();   // Lage auf dem Pad: waagerecht, Bug zur Station
        this.fern = this.dock.clone().addScaledVector(this.out, 1400).addScaledVector(side, 500).add(new THREE.Vector3(0, 220, 0));
        this.weg = this.dock.clone().addScaledVector(this.out, 1600).addScaledVector(side, -400).add(new THREE.Vector3(0, 300, 0));
        // innen: Kisten im Frachtlager
        const I = G.interior;
        this.kisten = new THREE.Group(); I.raumGruppen.frachtlager.add(this.kisten);   // Raumgruppe = Bodenhöhe des Betriebsdecks
        this.mats = Object.fromEntries(BESTELLUNG.map(x => [x.id, kistenMat(x)]));
        this.geo = new THREE.BoxGeometry(LAGERPLATZ.kiste, LAGERPLATZ.kiste, LAGERPLATZ.kiste); this.lagerKey = '';
        this.blink = 0;
    }
    // aktuelle Lage außen (für Tests und Kamera)
    lage() { return this.aussen.visible ? this.aussen.position.clone() : null; }
    update(dt) {
        const st = this.G.state, b = st.betrieb, f = b && b.flug; this.blink += dt;
        // ---- außen ----
        const A = this.aussen;
        if (f && f.phase === 'anflug' && f.t < 60) { const k = ease(1 - f.t / 60); A.position.copy(this.fern).lerp(this.dock, k); A.lookAt(this.dock.clone().addScaledVector(this.out, -40)); A.quaternion.slerp(this.qPad, ease((k - 0.8) / 0.18)); A.visible = true; }   // kurz vor dem Pad waagerecht ausrichten
        else if (f && f.phase === 'angedockt') { A.position.copy(this.dock); A.quaternion.copy(this.qPad); A.visible = true; }
        else if (f && f.phase === 'abflug') { const u = 1 - f.t / FRACHT.abflug, k = ease(u) ** 1.6; A.position.copy(this.dock).lerp(this.weg, k); A.position.y += 12 * ease(u / 0.2);      // abheben, wenden, wegfliegen
            A.lookAt(this.weg); this.qFlug.copy(A.quaternion); A.quaternion.copy(this.qPad).slerp(this.qFlug, ease((u - 0.08) / 0.3)); A.visible = true; }
        else A.visible = false;
        // Triebwerksstrahl: beim Abflug voll, beim Anflug schwächer werdend, am Pad aus (neu bauen, wenn die Modelldatei das Code-Modell ablöst)
        if (A.visible && A.userData.quelle === 'glb') { if (this.quelle !== 'glb') { this.quelle = 'glb'; this.strahlen = strahlBauen(A, DUESEN.vf2); }
            strahlSetzen(this.strahlen, f.phase === 'abflug' ? 1 : f.phase === 'anflug' ? Math.min(0.7, f.t / 40) : 0); }
        // ---- Kisten im Frachtlager ----
        const key = b ? BESTELLUNG.map(x => b.lager[x.id]).join(',') : '';
        if (key !== this.lagerKey) { this.lagerKey = key; this.kistenBauen(b); }
    }
    kistenBauen(b) {
        const I = this.G.interior, hatte = this.kisten.children.length; this.kisten.clear(); I.koll.entfernen('fracht'); if (!b) { if (hatte) I.buildGrid(); return; }
        I.aktRaum = 'frachtlager'; const liste = []; BESTELLUNG.forEach(x => { for (let i = 0; i < b.lager[x.id]; i++) liste.push(x.id); });
        const K = LAGERPLATZ.kiste, plaetze = []; for (const z of LAGERPLATZ.z) for (const x of LAGERPLATZ.x) plaetze.push([x, z]);
        liste.slice(0, plaetze.length * 4).forEach((id, i) => { const [x, z] = plaetze[i % plaetze.length], lage = Math.floor(i / plaetze.length);
            const m = new THREE.Mesh(this.geo, this.mats[id]); m.position.set(x, K / 2 + lage * K + 0.01, z); m.rotation.y = ((i * 37) % 7 - 3) * 0.02; m.castShadow = m.receiveShadow = true; m.userData.kiste = id; this.kisten.add(m);
            if (lage === 0) I.koll.box(x - K / 2 - 0.1, z - K / 2 - 0.1, x + K / 2 + 0.1, z + K / 2 + 0.1, 'fracht'); });
        I.aktRaum = null; I.buildGrid();                 // Laufraster neu: man läuft nicht durch die Kisten
    }
}
