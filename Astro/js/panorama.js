// Astro räumt auf – Panorama-Aufzug (Feinschliff T7-4): außen am Turm läuft ein Schacht mit Schienen über alle fünf Decks, daran fährt eine Kabine aus Glas.
// Drinnen gehen während der Fahrt die Rollläden der Kabine hoch. Die Außenwelt wird dann so gezeichnet, als hinge die Kabine an dieser Schiene (gfx.fahrtMatrix):
// man sieht Pads, Tragring, Schiffe und die Erde wirklich vorbeiziehen, nichts davon ist ein Bild oder Film.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { ETAGEN } from './daten/raeume.js';
import { INNEN_MATRIX, stationsPunkt } from './station.js';
import { DECK } from './daten/station.js';

const D = Math.PI / 180;
export const PANORAMA = { w: 45, r: 57, schiene: 52.9, von: -45.2, bis: 11.5 };   // Winkel um die Hochachse (Nordosten, zwischen Pad A2 und D1), Kabinenmitte, Schienen, Höhe von–bis
const [CW, SW] = [Math.cos(PANORAMA.w * D), Math.sin(PANORAMA.w * D)];
// Kasten am Schacht: a = nach außen (Radius), y = Höhe, q = quer
const kasten = (ha, hy, hq, a, y, q) => new THREE.BoxGeometry(ha, hy, hq).translate(a, y, q).rotateY(-PANORAMA.w * D);

// Schienen, Sprossen, Deckleuchten und Halter am Turm (feste Teile, kommen in die Außenhülle)
export function panoramaSchacht(put, station) {
    const { schiene: R, von, bis } = PANORAMA, h = bis - von, m = (von + bis) / 2;
    for (const s of [-1, 1]) { put('spant', kasten(0.8, h, 0.55, R, m, s * 1.7)); put('signal', kasten(0.12, h - 1, 0.16, R + 0.45, m, s * 1.7)); put('padRing', kasten(0.06, h - 2, 0.07, R + 0.44, m, s * 1.36)); }
    for (let y = von + 1.2; y < bis; y += 2.4) put('anthrazit', kasten(0.35, 0.3, 2.9, R - 0.1, y, 0));
    for (const Y of ETAGEN) { put('hautMittel', kasten(0.7, 0.5, 4.4, R - 0.05, Y - 0.35, 0)); for (const s of [-1, 1]) put('weisslicht', kasten(0.16, 0.24, 0.5, R + 0.42, Y - 0.35, s * 2.05)); }
    // Halter: vom Schacht waagerecht zur Turmwand (nicht vor dem Sortierrad und nicht vor den Wohnkapseln)
    for (const [y, r] of [[8.4, 40.5], [-1, 41.5], [-11.2, 43], [-20.6, 43.6], [-25, 49.6], [-34, 49.6], [-42.4, 49.6]]) for (const s of [-1, 1]) { put('spant', kasten(R - r, 0.5, 0.4, (R + r) / 2, y, s * 1.7)); put('signal', kasten(0.5, 0.7, 0.6, R - 0.6, y, s * 1.7)); }
    // Maschinenhaus oben, Puffer unten
    put('hautHell', kasten(3.4, 2.4, 5.2, R + 0.2, bis + 1.1, 0)); put('spant', kasten(3.7, 0.35, 5.5, R + 0.2, bis - 0.1, 0)); put('signal', kasten(0.12, 0.5, 4.2, R + 1.95, bis + 1.3, 0)); put('padRing', kasten(0.1, 0.1, 4.6, R + 1.95, bis + 0.6, 0));
    put('hautMittel', kasten(2.6, 1.5, 4.8, R, von - 0.6, 0)); for (const s of [-1, 1]) put('warn', kasten(0.7, 0.5, 0.9, R + 1, von + 0.3, s * 1.7));
    const M = new THREE.Matrix4().makeRotationY(-PANORAMA.w * D); station.klotz(M.clone().setPosition(R * CW, m, R * SW), 0.7, h / 2 + 1.4, 2.4); station.klotz(M.clone().setPosition((R + 0.2) * CW, bis + 1.1, (R + 0.2) * SW), 1.9, 1.4, 2.8);
}

// Kabine von außen: Glaskasten mit dunklem Rahmen, warm beleuchtet; fährt in Pausen auch von allein, damit am Turm etwas los ist
export class PanoramaKabine {
    constructor(station) {
        this.station = station; this.y = ETAGEN[0]; this.ziel = this.y; this.warte = 12; this.v = 0; const g = this.group = new THREE.Group(); g.name = 'panoramakabine'; const M = station.M, je = {}, put = (k, geo) => (je[k] = je[k] || []).push(geo);
        const { r } = PANORAMA; put('spant', kasten(3.9, 0.35, 3.9, r, -0.17, 0)); put('hautHell', kasten(3.9, 0.45, 3.9, r, 3.3, 0)); put('signal', kasten(3.95, 0.14, 3.95, r, 3.05, 0)); put('hautMittel', kasten(3.8, 0.95, 3.8, r, 0.48, 0));
        for (const a of [-1.86, 1.86]) for (const q of [-1.86, 0, 1.86]) if (a > 0 || q) put('spant', kasten(0.16, 3.2, 0.16, r + a, 1.5, q)); put('fensterZ', kasten(3.6, 2.05, 3.6, r, 1.98, 0));
        for (const q of [-1.7, 1.7]) { put('spant', kasten(2.2, 0.5, 0.45, r - 2.9, 0.5, q)); put('spant', kasten(2.2, 0.5, 0.45, r - 2.9, 2.8, q)); } put('weisslicht', kasten(0.06, 0.12, 3.2, r + 1.97, 3.3, 0)); put('padRing', kasten(3.6, 0.06, 3.6, r, -0.36, 0));
        for (const [k, l] of Object.entries(je)) { const o = new THREE.Mesh(mergeGeometries(l, false), M[k]); o.castShadow = !['weisslicht', 'padRing'].includes(k); o.receiveShadow = true; g.add(o); } station.group.add(g); this.stellen();
    }
    stellen() { this.group.position.y = this.y; }
    // fahrtY: Höhe der Kabine, in der Astro gerade steht (dann ist sie von außen nicht zu sehen, die Kamera ist darin), sonst null
    update(dt, fahrtY = null) {
        this.group.visible = fahrtY === null; if (fahrtY !== null) { this.y = this.ziel = fahrtY; this.v = 0; this.warte = 20; this.stellen(); return; }
        const d = this.ziel - this.y; if (Math.abs(d) < 0.02) { this.y = this.ziel; this.v = 0; this.warte -= dt; if (this.warte <= 0) { this.warte = 14 + Math.random() * 26; const w = ETAGEN.filter(y => y !== this.ziel); this.ziel = w[Math.floor(Math.random() * w.length)]; } }
        else { const soll = Math.min(9, Math.sqrt(2 * 4 * Math.abs(d)) + 0.05); this.v += Math.max(-6 * dt, Math.min(4 * dt, soll - this.v)); this.y += Math.sign(d) * Math.min(Math.abs(d), Math.max(0.02, this.v) * dt); }
        this.stellen();
    }
    // Kapsel für die Kollision (Stationskoordinaten außen) oder null
    kapsel() { if (!this.group.visible) return null; const p = y => new THREE.Vector3(PANORAMA.r * CW, y, PANORAMA.r * SW); return [p(this.y + 1.2), p(this.y + 2), 2.4]; }
}

// Innenkoordinaten der Kabine k → Welt, als stünde sie auf der Höhe y an der Schiene (Tür zum Turm, Rückwand nach außen)
const [MX, MZ] = DECK.mitte, A = new THREE.Matrix4(), B = new THREE.Matrix4();
export function kabinenMatrix(k, y, ziel = new THREE.Matrix4()) {
    return ziel.copy(INNEN_MATRIX).multiply(A.makeTranslation(PANORAMA.r * CW + MX, y, PANORAMA.r * SW + MZ)).multiply(B.makeRotationY(Math.atan2(-CW, -SW) - k.winkel)).multiply(A.makeTranslation(-k.cx, -ETAGEN[k.etage], -k.cz));
}
export const panoramaPunkt = y => stationsPunkt(PANORAMA.r * CW, y, PANORAMA.r * SW);
