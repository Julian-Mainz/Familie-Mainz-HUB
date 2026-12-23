// Astro räumt auf – Sonnensturm (Teil 2, T2-7, Lagrange-Punkt L1): was man davon sieht und hört.
// Die Logik (Ruhe → Warnung → Sturm) steht in daten/betrieb.js. Hier: Sonnenwind als schnelle Lichtstreifen von der Sonne her
// rund um die Kamera, ein glühender Rand am Bildschirm, stärkerer Glanz (Bloom), Knistern im Funk; in der Warnung blinkt der Rand.
import * as THREE from '../three.module.min.js';
import { SUN_DIR } from './gfx.js';
import { sturmPhase } from './daten/betrieb.js';

const N = 700, BOX = 60, TEMPO = 160, LAENGE = 9;

export class Sonnensturm {
    constructor(G) {
        this.G = G; this.k = 0; this.phase = 'ruhe';
        this.pos = new Float32Array(N * 6); this.seed = Array.from({ length: N }, () => [Math.random(), Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
        const geo = new THREE.BufferGeometry(), farbe = new Float32Array(N * 6); for (let i = 0; i < N; i++) farbe.set([1, 0.86, 0.62, 0.25, 0.08, 0], i * 6);   // Kopf hell, Schweif dunkel
        geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
        this.linien = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        this.linien.frustumCulled = false; this.linien.visible = false; G.scene.add(this.linien);
        this.weg = SUN_DIR.clone().negate(); this.t = 0;
    }
    // Meteoritenschauer (T2-9): helle, schnelle Streifen aus einer zufälligen Richtung, ohne glühenden Rand
    schauer(dauer) { this.schauerRest = dauer; this.weg2 = new THREE.Vector3(Math.random() - 0.5, -0.4 - Math.random() * 0.4, Math.random() - 0.5).normalize(); }
    update(dt) {
        const G = this.G, st = G.state, ph = st ? sturmPhase(st) : 'ruhe', draussen = G.playing && !G.inside;
        if (this.schauerRest > 0) this.schauerRest -= dt || 0; const schauer = this.schauerRest > 0;
        if (ph !== this.phase) { this.phase = ph; document.body.classList.toggle('sturm-warn', ph === 'warnung'); }
        const ziel = ph === 'sturm' ? 1 : 0; this.k += (ziel - this.k) * Math.min(1, dt * (ziel ? 1.5 : 0.6));
        document.body.classList.toggle('sturm', this.k > 0.05 && draussen); document.documentElement.style.setProperty('--sturm', (this.k * (draussen ? 1 : 0)).toFixed(3));
        if (G.gfx && G.gfx.bloom) { if (this.bloomBasis === undefined) this.bloomBasis = G.gfx.bloom.strength; G.gfx.bloom.strength = this.bloomBasis * (1 + this.k * 0.25); }
        const sicht = (this.k > 0.02 || schauer) && draussen; this.linien.visible = sicht; if (!sicht || !dt) return;
        this.t += dt; const c = G.camera.position, w = this.k > 0.02 ? this.weg : this.weg2, P = this.pos;
        for (let i = 0; i < N; i++) { const s = this.seed[i], u = ((s[0] * BOX + this.t * TEMPO * (0.7 + (i % 7) * 0.06)) % BOX + BOX) % BOX - BOX / 2;
            const x = c.x + s[1] * BOX + w.x * u, y = c.y + s[2] * BOX + w.y * u, z = c.z + s[3] * BOX + w.z * u;
            P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - w.x * LAENGE; P[i * 6 + 4] = y - w.y * LAENGE; P[i * 6 + 5] = z - w.z * LAENGE; }
        this.linien.geometry.attributes.position.needsUpdate = true; this.linien.material.opacity = Math.min(1, Math.max(1.2 * this.k, schauer ? Math.min(1, this.schauerRest / 3) * 0.9 : 0));
        this.knister = (this.knister || 0) - dt; if (this.knister <= 0 && G.sound) { this.knister = 0.08 + Math.random() * 0.25; G.sound.tone(1800 + Math.random() * 2400, 0.03, 'square', 0.012 * this.k, 1, 0); }
    }
}
