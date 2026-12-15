// Astro räumt auf – Baukasten-Teile auf dem Raster 2 / 4 / 10 m (Fundament).
// Wand, Wand mit Tür, Fenster, Rahmen, Boden, Decke, Treppe, Geländer. Jedes Teil liefert sein Aussehen und
// getrennt davon einfache Kollisionsformen. Ab Schritt 2 werden die Räume daraus zusammengesteckt.
// Lage im Teil: Anfang bei x = 0, Länge entlang +X, Boden y = 0, Raumseite = +Z (Wandmitte bei z = 0).
import * as THREE from '../../three.module.min.js';
import { material } from './material.js';

export const TEIL_INFO = {
    wand: { name: 'Wand', masse: 'Länge 2/4/10 m, Höhe frei' },
    'wand-tuer': { name: 'Wand mit Tür', masse: 'Länge 4/10 m, Tür 2–6 m breit' },
    fenster: { name: 'Fenster', masse: 'Länge 4/10 m, Brüstung und Sturz frei' },
    rahmen: { name: 'Rahmen', masse: 'Türrahmen in Durchgängen' },
    boden: { name: 'Boden', masse: 'Fläche, Kacheln 1 oder 4 m' },
    decke: { name: 'Decke', masse: 'Fläche, Rippenplatten 4 m' },
    treppe: { name: 'Treppe', masse: 'Breite 2/4 m, Stufen 0,3 m hoch' },
    gelaender: { name: 'Geländer', masse: 'Länge frei, Höhe 1,05 m, gelber Handlauf' },
    saeule: { name: 'Säule', masse: '1 × 1 m, Höhe frei, grüner Leuchtstreifen' },
    terminal: { name: 'Wand-Konsole', masse: '1,2 m breit, Bildschirm und Tastenfeld' },
};

// Würfel mit Weltmaß-Texturkoordinaten (Kacheln je 4 m)
function kasten(w, h, d, x, y, z, kachel = 4) {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        if (nx > 0.5) u.setXY(i, Z / kachel, Y / kachel); else if (ny > 0.5) u.setXY(i, X / kachel, Z / kachel); else u.setXY(i, X / kachel, Y / kachel); }
    return g;
}
function flaeche(w, d, kachel) { const g = new THREE.PlaneGeometry(w, d), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / kachel, u.getY(i) * d / kachel); return g; }
const mat = m => typeof m === 'string' ? material(m) : m;
function mesh(gruppe, geo, m) { const o = new THREE.Mesh(geo, mat(m)); o.receiveShadow = true; gruppe.add(o); return o; }

const BAU = {
    wand({ laenge = 4, hoehe = 4, dicke = 0.3, m = 'wand' }) {
        const g = new THREE.Group(); mesh(g, kasten(laenge, hoehe, dicke, laenge / 2, hoehe / 2, 0), m);
        return { objekt: g, kollision: [{ art: 'box', x0: 0, z0: -dicke / 2, x1: laenge, z1: dicke / 2 }] };
    },
    'wand-tuer'({ laenge = 4, hoehe = 4, dicke = 0.3, tuer = 2, tuerHoehe = 3, m = 'wand', rahmenM = 'metall' }) {
        const g = new THREE.Group(), a = (laenge - tuer) / 2, b = a + tuer;
        if (a > 0) { mesh(g, kasten(a, hoehe, dicke, a / 2, hoehe / 2, 0), m); mesh(g, kasten(a, hoehe, dicke, b + a / 2, hoehe / 2, 0), m); }
        if (hoehe > tuerHoehe) mesh(g, kasten(tuer, hoehe - tuerHoehe, dicke, laenge / 2, (hoehe + tuerHoehe) / 2, 0), m);
        const r = BAU.rahmen({ breite: tuer, hoehe: tuerHoehe, m: rahmenM }); r.objekt.position.x = a; g.add(r.objekt);
        return { objekt: g, kollision: [{ art: 'box', x0: 0, z0: -dicke / 2, x1: a + 0.22, z1: dicke / 2 }, { art: 'box', x0: b - 0.22, z0: -dicke / 2, x1: laenge, z1: dicke / 2 }] };
    },
    fenster({ laenge = 4, hoehe = 4, dicke = 0.3, bruestung = 1, sturz = 0.5, teilung = 2, m = 'dunkel' }) {
        const g = new THREE.Group();
        if (bruestung > 0) mesh(g, kasten(laenge, bruestung, dicke + 0.2, laenge / 2, bruestung / 2, 0), m);
        mesh(g, kasten(laenge, sturz, dicke, laenge / 2, hoehe - sturz / 2, 0), m);
        const scheibe = mesh(g, new THREE.PlaneGeometry(laenge, hoehe - bruestung - sturz), 'glas'); scheibe.position.set(laenge / 2, bruestung + (hoehe - bruestung - sturz) / 2, 0);
        for (let t = 0; t <= laenge + 1e-6; t += teilung) mesh(g, kasten(0.3, hoehe, dicke + 0.1, Math.min(laenge - 0.15, Math.max(0.15, t)), hoehe / 2, 0), m);
        return { objekt: g, kollision: [{ art: 'box', x0: 0, z0: -dicke / 2, x1: laenge, z1: dicke / 2 }] };
    },
    rahmen({ breite = 2, hoehe = 3, tiefe = 0.42, staerke = 0.22, m = 'metall' }) {
        const g = new THREE.Group();
        mesh(g, kasten(staerke, hoehe, tiefe, staerke / 2, hoehe / 2, 0), m); mesh(g, kasten(staerke, hoehe, tiefe, breite - staerke / 2, hoehe / 2, 0), m);
        mesh(g, kasten(breite, staerke, tiefe, breite / 2, hoehe - staerke / 2, 0), m);
        return { objekt: g, kollision: [{ art: 'box', x0: 0, z0: -tiefe / 2, x1: staerke, z1: tiefe / 2 }, { art: 'box', x0: breite - staerke, z0: -tiefe / 2, x1: breite, z1: tiefe / 2 }] };
    },
    boden({ breite = 4, tiefe = 4, kachel = 4, m = 'boden' }) {
        const g = new THREE.Group(), o = mesh(g, flaeche(breite, tiefe, kachel), m); o.rotation.x = -Math.PI / 2; o.position.set(breite / 2, 0, tiefe / 2);
        return { objekt: g, kollision: [] };
    },
    decke({ breite = 4, tiefe = 4, hoehe = 4, kachel = 4, m = 'decke' }) {
        const g = new THREE.Group(), o = mesh(g, flaeche(breite, tiefe, kachel), m); o.rotation.x = Math.PI / 2; o.position.set(breite / 2, hoehe, tiefe / 2);
        return { objekt: g, kollision: [] };
    },
    // Stufen steigen entlang +Z an; userData.hoehe(lx, lz) gibt die Trittfläche an
    treppe({ breite = 2, stufen = 4, stufeH = 0.3, stufeT = 0.4, m = 'boden', kanteM = 'warn' }) {
        const g = new THREE.Group();
        for (let i = 0; i < stufen; i++) { const h = (i + 1) * stufeH; mesh(g, kasten(breite, h, stufeT, breite / 2, h / 2, i * stufeT + stufeT / 2, 1), m); mesh(g, kasten(breite, 0.03, 0.08, breite / 2, h + 0.015, i * stufeT + 0.04, 1), kanteM); }
        g.userData.hoehe = (lx, lz) => lx < 0 || lx > breite || lz < 0 ? null : Math.min(stufen, Math.floor(lz / stufeT) + 1) * stufeH;
        return { objekt: g, kollision: [] };
    },
    // Geländer nach Bild 21: gelber Handlauf, dunkle Pfosten mit Warnfuß
    gelaender({ laenge = 4, hoehe = 1.05, abstand = 1, m = 'gelb', pfosten = 'dunkel' }) {
        const g = new THREE.Group(), n = Math.max(1, Math.round(laenge / abstand));
        for (let i = 0; i <= n; i++) { mesh(g, kasten(0.07, hoehe, 0.07, i * laenge / n, hoehe / 2, 0), pfosten); mesh(g, kasten(0.09, 0.16, 0.09, i * laenge / n, 0.08, 0), 'warn'); }
        const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, laenge, 10), mat(m)); lauf.rotation.z = Math.PI / 2; lauf.position.set(laenge / 2, hoehe, 0); g.add(lauf);
        mesh(g, kasten(laenge, 0.05, 0.05, laenge / 2, hoehe * 0.55, 0), m);
        return { objekt: g, kollision: [{ art: 'kapsel', ax: 0, az: 0, bx: laenge, bz: 0, r: 0.12 }] };
    },
    // Säule nach Bild 21: Träger mit grünem Leuchtstreifen, Fuß und Kopf
    saeule({ hoehe = 4, breite = 0.8, licht = 0x00ff66 }) {
        const g = new THREE.Group(), b = breite;
        mesh(g, kasten(b, hoehe, b, 0, hoehe / 2, 0), 'panzer'); mesh(g, kasten(b + 0.16, 0.4, b + 0.16, 0, 0.2, 0), 'rahmen'); mesh(g, kasten(b + 0.16, 0.35, b + 0.16, 0, hoehe - 0.18, 0), 'rahmen');
        for (const s of [-1, 1]) mesh(g, kasten(0.08, hoehe - 1.2, 0.04, 0, hoehe / 2, s * (b / 2 + 0.02)), new THREE.MeshStandardMaterial({ color: 0, emissive: licht, emissiveIntensity: 1.8 }));
        mesh(g, kasten(b + 0.02, 0.12, b + 0.02, 0, 1.1, 0), 'warn');
        return { objekt: g, kollision: [{ art: 'box', x0: -b / 2 - 0.08, z0: -b / 2 - 0.08, x1: b / 2 + 0.08, z1: b / 2 + 0.08 }] };
    },
    // Wand-Konsole / Terminal nach Bild 21 (Rückseite an der Wand bei z = 0)
    terminal({ text = 'TERMINAL', zeilen = [] }) {
        const g = new THREE.Group();
        mesh(g, kasten(1.0, 1.0, 0.45, 0, 0.5, 0.225), 'panzer'); const pult = mesh(g, kasten(1.0, 0.06, 0.4, 0, 1.05, 0.3), 'dunkel'); pult.rotation.x = -0.3;
        mesh(g, kasten(1.0, 0.8, 0.12, 0, 1.6, 0.06), 'panzer'); mesh(g, kasten(0.86, 0.6, 0.02, 0, 1.6, 0.125), 'dunkel');
        const c = document.createElement('canvas'); c.width = 344; c.height = 240; const x = c.getContext('2d'); x.fillStyle = '#04101c'; x.fillRect(0, 0, 344, 240); x.fillStyle = '#4ade80'; x.font = '700 34px Bahnschrift, Arial'; x.fillText(text, 16, 46);
        x.fillStyle = '#cbd5e1'; x.font = '500 24px Bahnschrift, Arial'; zeilen.forEach((z, i) => x.fillText(z, 16, 92 + i * 34)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.56), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t })); s.position.set(0, 1.6, 0.137); g.add(s);
        mesh(g, kasten(0.5, 0.06, 0.03, 0, 2.05, 0.08), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xeaa81b, emissiveIntensity: 2 }));
        return { objekt: g, kollision: [{ art: 'box', x0: -0.5, z0: 0, x1: 0.5, z1: 0.5 }] };
    },
};

// Teil bauen: id aus dem Vertrag, Maße als Optionen
export function teil(id, opt = {}) { const b = BAU[id]; if (!b) throw new Error(`Baukasten-Teil „${id}“ gibt es nicht`); const t = b(opt); t.objekt.name = 'teil:' + id; t.objekt.userData.teil = id; return t; }

// Teil setzen: in die Szene hängen und die Kollision (gedreht) anmelden
export function setze(szene, koll, id, opt, x, y, z, ry = 0, tag = '') {
    const t = teil(id, opt); t.objekt.position.set(x, y, z); t.objekt.rotation.y = ry; szene.add(t.objekt);
    if (koll && t.kollision.length) koll.uebernehmen(t.kollision, x, z, ry, tag);
    return t.objekt;
}
