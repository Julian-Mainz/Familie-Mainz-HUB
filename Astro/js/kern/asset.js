// Astro räumt auf – zentraler Modell-Lader (Fundament).
// Jedes Objekt kann aus Code gebaut oder als .glb-Datei geladen werden. Liegt eine Datei in Astro/modelle/<id>.glb,
// ersetzt sie das Code-Modell ohne Umbau. normalizeAsset bringt fremde Modelle (z. B. aus Meshy oder Tripo)
// auf Zielgröße und Richtung: Bug nach +Z, Boden auf y = 0, Mitte über dem Ursprung. Kein Modell wird von Hand nachgedreht.
import * as THREE from '../../three.module.min.js';
import { GLTFLoader } from '../../vendor/loaders/GLTFLoader.js';

// Modell-Liste: Datei, Zielgröße [Breite x, Höhe y, Länge z] in Metern, Vorwärtsachse der Datei, Kollisionsform
export const MODELLE = {
    'test-kiste': { datei: 'modelle/test-kiste.glb', groesse: [1.6, 1.2, 2.4], vorwaerts: '-x', kollision: 'box' },
    // Teil 4: Schiffe aus der Modell-Werkstatt (Astro/werkstatt, Blender-Bauskripte), Maße nach Bauplan
    'k1': { datei: 'modelle/k1.glb', groesse: [8.2, 4.1, 12.9], vorwaerts: '+z', kollision: 'box' },
    'b1': { datei: 'modelle/b1.glb', groesse: [18.5, 7.8, 28], vorwaerts: '+z', kollision: 'box' },
    'mf40': { datei: 'modelle/mf40.glb', groesse: [16.4, 11.2, 56], vorwaerts: '+z', kollision: 'box' },
    'l3': { datei: 'modelle/l3.glb', groesse: [17, 5.26, 16.88], vorwaerts: '+z', kollision: 'box' },                           // Teil 12: Kundschafter Libelle von der Nordstern-Werft
    's8': { datei: 'modelle/s8.glb', groesse: [19.14, 15.97, 37.81], vorwaerts: '+z', kollision: 'box' },                        // Teil 12: Bergungsschiff Skorpion
    'm5': { datei: 'modelle/m5.glb', groesse: [11.38, 7.26, 24.12], vorwaerts: '+z', kollision: 'box' },                         // Teil 13: Bergbauschiff Meißel
    'r40': { datei: 'modelle/r40.glb', groesse: [15.48, 11.81, 39.72], vorwaerts: '+z', kollision: 'box' },                      // Teil 13: schweres Bergbauschiff Rammbock
    'w56': { datei: 'modelle/w56.glb', groesse: [27.3, 17.85, 56], vorwaerts: '+z', kollision: 'box' },                          // Teil 12: Flaggschiff Wal
    'vf2': { datei: 'modelle/vf2.glb', groesse: [9, 7, 25], vorwaerts: '+z', kollision: 'box' },                            // T6-4: Versorgungsfrachter „Pelikan“
    'bauteile': { datei: 'modelle/bauteile.glb', roh: true },                                                                  // T6-4: Teile der Werkstatt für eigene Schiffe
    'wracks': { datei: 'modelle/wracks.glb', roh: true }, 'schrott': { datei: 'modelle/schrott.glb', roh: true }, 'absturz': { datei: 'modelle/absturz.glb', roh: true }, 'absturz-funde': { datei: 'modelle/absturz-funde.glb', roh: true },             // Teil 11: Wracks, Segmente und Kleinteile (js/truemmer.js)
    'posten': { datei: 'modelle/posten.glb', roh: true },                                                                                                                        // T15-6: Außenposten auf dem Planeten (js/posten.js)
    'rover': { datei: 'modelle/rover.glb', roh: true },                                                                                                                          // T15-5: Geländerover (js/rover.js)
    'erze': { datei: 'modelle/erze.glb', roh: true }, 'boje': { datei: 'modelle/boje.glb', roh: true },                                                                          // T13-3: Erzbrocken und Erzkiste (js/asteroiden.js, js/erzkiste.js)
    'cp-k1': { datei: 'modelle/cp-k1.glb', roh: true }, 'cp-b1': { datei: 'modelle/cp-b1.glb', roh: true }, 'cp-mf40': { datei: 'modelle/cp-mf40.glb', roh: true }, 'cp-l3': { datei: 'modelle/cp-l3.glb', roh: true }, 'cp-s8': { datei: 'modelle/cp-s8.glb', roh: true }, 'cp-m5': { datei: 'modelle/cp-m5.glb', roh: true }, 'cp-r40': { datei: 'modelle/cp-r40.glb', roh: true }, 'cp-w56': { datei: 'modelle/cp-w56.glb', roh: true },   // Teil 6: Cockpit von innen (js/cockpit.js)
    'si-b1': { datei: 'modelle/si-b1.glb', roh: true }, 'si-mf40': { datei: 'modelle/si-mf40.glb', roh: true }, 'si-l3': { datei: 'modelle/si-l3.glb', roh: true }, 'si-s8': { datei: 'modelle/si-s8.glb', roh: true }, 'si-m5': { datei: 'modelle/si-m5.glb', roh: true }, 'si-r40': { datei: 'modelle/si-r40.glb', roh: true }, 'si-w56': { datei: 'modelle/si-w56.glb', roh: true },                                                                        // T6-5: Schiffsinnenräume (js/bord.js)
    'werft': { datei: 'modelle/werft.glb', roh: true }, 'werft-halle': { datei: 'modelle/werft-halle.glb', roh: true }, 'werft-leben': { datei: 'modelle/werft-leben.glb', roh: true },          // Teil 12: Nordstern-Werft (js/werft.js)
    'raffinerie': { datei: 'modelle/raffinerie.glb', roh: true }, 'raffinerie-halle': { datei: 'modelle/raffinerie-halle.glb', roh: true }, 'handel': { datei: 'modelle/handel.glb', roh: true }, 'handel-halle': { datei: 'modelle/handel-halle.glb', roh: true },   // Teil 13: Raffinerie mit Halle von Eisenhart Industrie (js/raffinerie.js)
    // T4-5: Bauteile der Station (roh: schon im richtigen Rahmen gebaut, nicht verschieben oder skalieren)
    'st-kran': { datei: 'modelle/st-kran.glb', roh: true }, 'st-antenne': { datei: 'modelle/st-antenne.glb', roh: true }, 'st-triebwerk': { datei: 'modelle/st-triebwerk.glb', roh: true },
    'st-knoten': { datei: 'modelle/st-knoten.glb', roh: true }, 'st-modul': { datei: 'modelle/st-modul.glb', roh: true },
    'st-ring': { datei: 'modelle/st-ring.glb', roh: true }, 'st-speiche': { datei: 'modelle/st-speiche.glb', roh: true }, 'st-mast': { datei: 'modelle/st-mast.glb', roh: true }, 'st-port': { datei: 'modelle/st-port.glb', roh: true },
    'st-pad': { datei: 'modelle/st-pad.glb', roh: true }, 'st-luke': { datei: 'modelle/st-luke.glb', roh: true }, 'st-container': { datei: 'modelle/st-container.glb', roh: true },   // T4-6
    // T4-7: Geräte und Möbel innen (roh, im Rahmen des Möbels; js/kern/moebel-glb.js setzt die Teile)
    ...Object.fromEntries(['m-terminal', 'm-konsole', 'm-theke', 'm-werkbank', 'm-reaktor', 'm-akku', 'm-tank', 'm-ofen'].map(id => [id, { datei: `modelle/${id}.glb`, roh: true }])),
    'werkzeuge': { datei: 'modelle/werkzeuge.glb', roh: true }, 'hand': { datei: 'modelle/hand.glb', roh: true },              // Teil 10: Werkzeuge und Handschuhe (js/werkzeug-glb.js)
};

const ACHSEN = { '+z': 0, '-x': Math.PI / 2, '-z': Math.PI, '+x': -Math.PI / 2 };       // Drehung um Y, damit die Achse nach +Z zeigt

// Modell auf Größe und Richtung bringen. ziel: Zahl (längste Seite) oder [x, y, z] (genaue Maße je Achse).
// Gibt eine Gruppe zurück; userData.kollision enthält eine einfache Form im Grundriss (lokal).
export function normalizeAsset(modell, ziel, vorwaerts = '+z', opt = {}) {
    const dreh = new THREE.Group(), skal = new THREE.Group(), aussen = new THREE.Group();
    dreh.add(modell); dreh.rotation.y = ACHSEN[vorwaerts] ?? 0; skal.add(dreh); aussen.add(skal);
    aussen.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(skal); const g = bb.getSize(new THREE.Vector3());          // Maße nach dem Drehen (Weltachsen)
    if (Array.isArray(ziel)) skal.scale.set(ziel[0] / (g.x || 1), ziel[1] / (g.y || 1), ziel[2] / (g.z || 1));
    else if (ziel) skal.scale.setScalar(ziel / Math.max(g.x, g.y, g.z, 1e-6));
    aussen.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(skal); const c = bb.getCenter(new THREE.Vector3());
    skal.position.set(-c.x, -bb.min.y, -c.z);                                                          // Mitte über den Ursprung, Boden auf y = 0
    aussen.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(aussen);
    const m = bb.getSize(new THREE.Vector3());
    aussen.userData.masse = [m.x, m.y, m.z];
    aussen.userData.kollision = opt.kollision === 'kreis' ? [{ art: 'kreis', x: 0, z: 0, r: Math.max(m.x, m.z) / 2 }] : [{ art: 'box', x0: bb.min.x, z0: bb.min.z, x1: bb.max.x, z1: bb.max.z }];
    // Leuchtteile: Materialien mit Namen „leucht…“ oder mit Leuchtfarbe bekommen eine feste Leuchtstärke; „glas…“ wird durchsichtig
    if (opt.quelle === 'glb') aussen.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
        for (const mt of [].concat(o.material)) { const n = (mt.name || '').toLowerCase();
            if (n.startsWith('leucht') || (mt.emissive && mt.emissive.getHex() !== 0)) { mt.emissiveIntensity = Math.max(mt.emissiveIntensity || 1, opt.leucht || 2.2); if (mt.emissive.getHex() === 0) mt.emissive.copy(mt.color); }
            if (n.startsWith('glas')) { mt.transparent = true; mt.opacity = Math.min(mt.opacity, 0.25); mt.depthWrite = false; } } });
    return aussen;
}

const lader = new GLTFLoader(), CACHE = new Map();
// Datei laden (einmal je Datei), fertig ausgerichtet; Fehler → null
export function ladeModell(id) {
    const d = MODELLE[id]; if (!d) return Promise.resolve(null);
    if (!CACHE.has(id)) CACHE.set(id, new Promise(ok => lader.load(d.datei, gltf => ok(gltf.scene), undefined, () => ok(null))));
    return CACHE.get(id).then(szene => szene ? (d.roh ? szene.clone(true) : normalizeAsset(szene.clone(true), d.groesse, d.vorwaerts, { ...d, quelle: 'glb' })) : null);
}

// Platzhalter: steht sofort mit dem Code-Modell (oder einer Rahmenbox) da; sobald die .glb-Datei geladen ist, wird getauscht.
// fertig(modell, quelle) wird danach aufgerufen; quelle = 'glb' oder 'code'.
export function platzhalter(id, codeModell, fertig) {
    const d = MODELLE[id] || {}, slot = new THREE.Group(); slot.name = 'platzhalter:' + id; slot.userData.quelle = 'code';
    const ersatz = codeModell ? normalizeAsset(codeModell, d.groesse, '+z', d) : rahmenBox(d.groesse || [1, 1, 1]);
    slot.add(ersatz); slot.userData.kollision = ersatz.userData.kollision;
    ladeModell(id).then(m => { if (m) { slot.clear(); slot.add(m); slot.userData.quelle = 'glb'; slot.userData.kollision = m.userData.kollision; } fertig && fertig(slot, slot.userData.quelle); });
    return slot;
}
function rahmenBox([x, y, z]) {
    const g = new THREE.Group(), e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(x, y, z)), new THREE.LineBasicMaterial({ color: 0xeaa81b }));
    e.position.y = y / 2; g.add(e); g.userData.masse = [x, y, z]; g.userData.kollision = [{ art: 'box', x0: -x / 2, z0: -z / 2, x1: x / 2, z1: z / 2 }]; return g;
}
