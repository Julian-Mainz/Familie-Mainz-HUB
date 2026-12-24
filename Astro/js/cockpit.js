// Astro räumt auf – Cockpits von innen aus der Modell-Werkstatt (Teil 6, werkstatt/cockpit.py).
// Die Datei modelle/cp-<schiff>.glb bringt Kanzelrahmen, Pult, Hebel und den Bug vor der Scheibe mit. Bildschirme und Schwebeanzeige zeichnet das Spiel.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { spielMaterialien, haendlerVon } from './ships.js';
import { eisenMaterialien } from './eisenlook.js';
import { SCHIRME_M5 } from './m5anzeigen.js';
import { SCHIRME_R40 } from './r40anzeigen.js';

// Bildschirme: Mitte, Größe, Neigung nach oben, Drehung zum Piloten (gleiche Zahlen wie in werkstatt/cockpit.py)
export const SCHIRME = {
    k1: { saug: [[-0.565, -0.405, -0.86], [0.44, 0.27], -0.42, 0.46], lader: [[0, -0.425, -0.98], [0.5, 0.25], -0.42, 0], radar: [[0.565, -0.405, -0.86], [0.44, 0.27], -0.42, -0.46] },
    b1: { winde: [[-0.755, -0.405, -0.82], [0.33, 0.24], -0.42, 0.62], lader: [[-0.405, -0.415, -0.965], [0.31, 0.24], -0.42, 0.25], ziel: [[0, -0.415, -1.0], [0.41, 0.27], -0.42, 0], radar: [[0.405, -0.415, -0.965], [0.31, 0.24], -0.42, -0.25], licht: [[0.755, -0.405, -0.82], [0.33, 0.24], -0.42, -0.62] },
    l3: { saug: [[-0.55, -0.43, -0.86], [0.4, 0.25], -0.42, 0.46], radar: [[0, -0.44, -0.97], [0.5, 0.27], -0.42, 0], lader: [[0.55, -0.43, -0.86], [0.4, 0.25], -0.42, -0.46] },
    s8: { harpune: [[-0.765, -0.405, -0.82], [0.34, 0.25], -0.42, 0.62], lader: [[-0.405, -0.415, -0.965], [0.3, 0.24], -0.42, 0.22], ziel: [[0, -0.415, -1.0], [0.42, 0.27], -0.42, 0], radar: [[0.405, -0.415, -0.965], [0.3, 0.24], -0.42, -0.22], bohrer: [[0.765, -0.405, -0.82], [0.34, 0.25], -0.42, -0.62] },
    w56: { drohnen: [[-0.79, -0.405, -0.83], [0.37, 0.26], -0.42, 0.62], lader: [[-0.415, -0.415, -0.98], [0.3, 0.24], -0.42, 0.22], nav: [[0, -0.415, -1.02], [0.43, 0.27], -0.42, 0], radar: [[0.415, -0.415, -0.98], [0.3, 0.24], -0.42, -0.22], recycler: [[0.79, -0.405, -0.83], [0.37, 0.26], -0.42, -0.62] },
    mf40: { container: [[-0.765, -0.4, -0.815], [0.35, 0.25], -0.42, 0.62], lader: [[-0.405, -0.415, -0.97], [0.29, 0.24], -0.42, 0.2], nav: [[0, -0.415, -1.0], [0.44, 0.27], -0.42, 0], kran: [[0.405, -0.415, -0.97], [0.29, 0.24], -0.42, -0.2], radar: [[0.765, -0.4, -0.815], [0.35, 0.25], -0.42, -0.62] },
    m5: SCHIRME_M5, r40: SCHIRME_R40,
};
function leinwand(px, w, h) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// Baut Licht, Bildschirme und Schwebeanzeige sofort, das Modell kommt nach. Fehlt die Datei, ruft es ersatz() auf, sonst am Ende fertig().
export function cockpitBauen(gfx, id, eigen, fertig, ersatz) {
    const s = new THREE.Scene(), ck = { scene: s, id, schirme: {}, teile: {}, modern: true };
    s.add(new THREE.HemisphereLight(0x8fa3bd, 0x2a323c, 1.9)); ck.sun = new THREE.DirectionalLight(0xfff1dc, 1.9); s.add(ck.sun); if (gfx) gfx.envSetzen(s);
    const eisen = haendlerVon(id) === 'eisenhart', pult = new THREE.PointLight(eisen ? 0xffb860 : 0x7fe9e2, eisen ? 0.25 : 0.2, 1.8, 2); pult.position.set(0, -0.22, -0.72); s.add(pult);          // Schein der Bildschirme auf Pult und Holmen
    for (const [name, [p, [w, h], rx, ry]] of Object.entries(SCHIRME[id])) {
        const t = leinwand(640, w, h), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
        m.position.set(...p); m.rotation.set(rx, ry, 0, 'YXZ'); s.add(m); ck.schirme[eigen && name === 'radar' ? 'bauplan' : name] = t; }
    // Schwebeanzeige: beim MF-40 über dem Horizont, darunter liegt das Frachtdeck
    const t = leinwand(768, 0.6, 0.15), holo = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    holo.position.set(0, id === 'mf40' ? 0.42 : -0.165, -1.12); holo.rotation.x = -0.2; holo.renderOrder = 5; s.add(holo); ck.schirme.holo = t;
    ladeModell('cp-' + id).then(m => { if (!m) return ersatz(); spielMaterialien(m, id, true); if (eisen) eisenMaterialien(m, { kachel: 0.5, nah: 1 });
        m.traverse(o => { if (o.isMesh && o.material.name === 'leucht_kern') ck.teile.duese = o; });
        ck.teile.hebel = m.getObjectByName('LASERHEBEL'); ck.teile.zeiger = [0, 1, 2].map(i => m.getObjectByName('ZEIGER_' + i)).filter(Boolean);      // Schiffe mit Bohrlaser: Hebel und Uhren bewegt js/bohrlaser.js
        const bug = m.getObjectByName('BUG'); if (bug && eigen) bug.visible = false; s.add(m); ck.modell = m; fertig(); });
    return ck;
}
