// Astro räumt auf – Einrichtung als Bausteine (Schritt 2).
// Jedes Möbel liefert wie ein Baukasten-Teil sein Aussehen und getrennt davon einfache Kollisionsformen.
// Dazu optional: bildschirme (werden belebt), sterne (Sternsplitter-Plätze), belebt(dt, G) für Bewegung.
// Lage im Teil: Mitte bei x = 0, Rückseite an der Wand bei z = 0, Vorderseite zeigt nach +Z, Boden y = 0.
import * as THREE from '../../three.module.min.js';
import { RoundedBoxGeometry } from '../../vendor/geometries/RoundedBoxGeometry.js';
import { material, leuchtMaterial, MARKE } from './material.js';
import { pbr } from '../gfx.js';

const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
const M = n => typeof n === 'string' ? material(n) : n;
const EIGEN = new Map();
const eigen = (k, f) => { if (!EIGEN.has(k)) EIGEN.set(k, f()); return EIGEN.get(k); };
const lackFarbe = c => eigen('lack' + c, () => pbr('lack', { repeat: 0.6, ao: true, color: c, env: 0.8 }));
const metallFarbe = c => eigen('metall' + c, () => pbr('metall', { repeat: 0.6, color: c, env: 1 }));

export function leinwand(w, h, malen) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.canvas = c;
    if (malen) { malen(c.getContext('2d'), w, h); t.needsUpdate = true; } return t;
}

class Bau {
    constructor() { this.g = new THREE.Group(); this.koll = []; this.bildschirme = []; this.sterne = []; this.belebt = null; }
    k(w, h, d, x, y, z, m, r = 0) { const geo = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d); const o = new THREE.Mesh(geo, M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }
    zyl(r1, r2, h, x, y, z, m, seg = 16, rot) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), M(m)); o.position.set(x, y, z); if (rot) o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }
    flaeche(w, h, x, y, z, m, ry = 0, rx = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M(m)); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); this.g.add(o); return o; }
    // Bildschirm: art = 'welle' | 'radar' (belebt) oder Zeichenfunktion (fest)
    schirm(w, h, x, y, z, art, ry = 0, rx = 0, px = 200) {
        const t = leinwand(Math.round(w * px), Math.round(h * px), typeof art === 'function' ? art : null);
        const o = this.flaeche(w, h, x, y, z, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1, roughness: 0.6, metalness: 0 }), ry, rx);
        if (typeof art === 'string') this.bildschirme.push({ t, kind: art, seed: Math.random() * 10 }); return o;
    }
    box(x0, z0, x1, z1) { this.koll.push({ art: 'box', x0, z0, x1, z1 }); }
    fertig() { return { objekt: this.g, kollision: this.koll, bildschirme: this.bildschirme, sterne: this.sterne, belebt: this.belebt }; }
}

// kleine Bildschirm-Inhalte
const STATUS = (titel, zeilen, farbe = '#4ade80') => (c, W, H) => { c.fillStyle = '#04101c'; c.fillRect(0, 0, W, H); c.strokeStyle = farbe; c.globalAlpha = 0.5; c.strokeRect(4, 4, W - 8, H - 8); c.globalAlpha = 1;
    c.fillStyle = farbe; c.font = FONT(700, H * 0.13); c.fillText(titel, W * 0.06, H * 0.2); c.font = FONT(500, H * 0.1); c.fillStyle = '#cbd5e1'; zeilen.forEach((z, i) => c.fillText(z, W * 0.06, H * (0.38 + i * 0.15))); };

const BAU = {
    // ---------- Quartier ----------
    // Schlafkoje in der Wand: Nische mit Matratze, Leselicht, kleinem Bildschirm, Staufächer darüber
    koje({ breite = 2.4, hoehe = 2.7, tiefe = 1.3 }) {
        const b = new Bau(), W = breite, rahmen = 'panzer', d = tiefe;
        b.k(W, 0.55, d, 0, 0.275, d / 2, rahmen);                                         // Sockel mit Schubladen
        for (const sx of [-0.55, 0.55]) b.k(0.9, 0.36, 0.02, sx, 0.3, d + 0.01, 'dunkel');
        b.k(W, 0.12, d, 0, 1.75, d / 2, rahmen);                                          // Decke der Nische
        for (const sx of [-1, 1]) b.k(0.12, 1.75, d, sx * (W / 2 - 0.06), 0.875, d / 2, rahmen);
        b.k(W - 0.24, 1.2, 0.05, 0, 1.15, 0.03, 'polster');                               // Rückwand gepolstert
        b.k(W - 0.3, 0.18, d - 0.15, 0, 0.64, d / 2 - 0.03, eigen('matratze', () => new THREE.MeshStandardMaterial({ color: 0x5b6470, roughness: 0.95 })), 0.06);
        b.k(0.55, 0.12, 0.35, -W / 2 + 0.5, 0.79, 0.3, eigen('kissen', () => new THREE.MeshStandardMaterial({ color: 0xd8dad3, roughness: 0.9 })), 0.05);
        b.k(W * 0.55, 0.06, d - 0.2, 0.3, 0.75, d / 2, eigen('decke', () => new THREE.MeshStandardMaterial({ color: 0x3f4a3c, roughness: 0.95 })), 0.03);
        b.k(W - 0.6, 0.05, 0.06, 0, 1.66, 0.25, leuchtMaterial(0xfff1d6, 1.6));            // Leselicht
        b.schirm(0.42, 0.26, 0.55, 1.15, 0.07, STATUS('ASTRO', ['Akku 100 %', 'Schicht 07:00']));
        for (let i = 0; i < 3; i++) { b.k(0.74, 0.82, 0.5, -W / 2 + 0.42 + i * 0.78, 2.25, 0.25, 'panzer', 0.03); b.k(0.12, 0.12, 0.01, -W / 2 + 0.42 + i * 0.78, 2.45, 0.505, 'warnLicht'); }   // Staufächer
        b.zyl(0.025, 0.025, 1.4, W / 2 + 0.12, 1.1, d - 0.1, 'gelb');                    // Haltegriff
        b.box(-W / 2 - 0.15, 0, W / 2 + 0.2, d); return b.fertig();
    },
    // Spindreihe (Deep Cargo Blue) mit Lüftungsschlitzen und Griffen
    spind({ tueren = 3, hoehe = 2.1, tiefe = 0.55, farbe = MARKE.cargoBlue }) {
        const b = new Bau(), W = tueren * 0.52, m = lackFarbe(farbe);
        b.k(W, hoehe, tiefe, 0, hoehe / 2, tiefe / 2, m);
        for (let i = 0; i < tueren; i++) { const x = -W / 2 + 0.26 + i * 0.52;
            b.k(0.46, hoehe - 0.1, 0.02, x, hoehe / 2, tiefe + 0.01, m);
            for (let s = 0; s < 5; s++) b.k(0.3, 0.02, 0.01, x, hoehe - 0.25 - s * 0.06, tiefe + 0.025, 'dunkel');
            b.k(0.03, 0.18, 0.03, x + 0.16, hoehe * 0.52, tiefe + 0.035, 'metall'); b.k(0.1, 0.07, 0.005, x, hoehe * 0.68, tiefe + 0.022, 'warnLicht'); }
        b.box(-W / 2, 0, W / 2, tiefe); return b.fertig();
    },
    // Schreibtisch mit Rollcontainer, zwei Bildschirmen, Tastatur, Becher und Werkzeugwand dahinter
    schreibtisch({ breite = 2.6, wand = true, text = 'ASTROS ERFOLGE' }) {
        const b = new Bau(), W = breite;
        b.k(W, 0.06, 0.8, 0, 0.78, 0.4, 'metall'); b.k(0.5, 0.74, 0.7, -W / 2 + 0.3, 0.37, 0.4, 'lack'); for (let i = 0; i < 3; i++) b.k(0.44, 0.2, 0.01, -W / 2 + 0.3, 0.16 + i * 0.23, 0.755, 'dunkel');
        b.k(0.05, 0.74, 0.7, W / 2 - 0.05, 0.37, 0.4, 'dunkel');
        b.k(0.62, 0.38, 0.03, -0.25, 1.12, 0.22, 'dunkel'); b.schirm(0.58, 0.34, -0.25, 1.12, 0.24, STATUS(text, ['E = ansehen', 'Teile · Sternsplitter'], '#fde68a'));
        b.k(0.42, 0.26, 0.03, 0.42, 1.08, 0.25, 'dunkel'); b.schirm(0.38, 0.22, 0.42, 1.08, 0.27, 'radar');
        b.k(0.5, 0.02, 0.16, -0.25, 0.82, 0.52, 'dunkel'); b.zyl(0.04, 0.035, 0.1, 0.75, 0.86, 0.55, 'weiss');
        if (wand) { b.k(1.3, 0.8, 0.03, -W / 2 + 0.75, 1.75, 0.02, eigen('lochwand', () => pbr('gitter', { repeat: 1, color: 0x6b7280, env: 0.6 })));
            [['rotLack', -0.35], ['gelb', -0.15], ['metall', 0.05], ['blau', 0.25]].forEach(([m, x]) => b.k(0.05, 0.32, 0.04, -W / 2 + 0.75 + x, 1.72, 0.05, m)); }
        b.box(-W / 2, 0, W / 2, 0.85); return b.fertig();
    },
    // Metallregal mit Kisten und Dosen
    regal({ breite = 1.2, hoehe = 1.9, tiefe = 0.45, boeden = 4 }) {
        const b = new Bau(), W = breite, farben = ['lackO', 'blau', 'gelb', 'rotLack', 'grau'];
        for (const sx of [-1, 1]) for (const sz of [0.03, tiefe - 0.03]) b.k(0.04, hoehe, 0.04, sx * (W / 2 - 0.02), hoehe / 2, sz, 'dunkel');
        for (let i = 0; i < boeden; i++) { const y = 0.1 + i * (hoehe - 0.15) / (boeden - 1); b.k(W, 0.03, tiefe, 0, y, tiefe / 2, 'metall');
            if (i < boeden - 1) for (let k = 0; k < 3; k++) { const s = 0.18 + ((i * 3 + k) % 3) * 0.06; b.k(s * 1.3, s, s, -W / 2 + 0.22 + k * 0.38, y + s / 2 + 0.02, tiefe / 2, farben[(i + k) % farben.length], 0.01); } }
        b.box(-W / 2, 0, W / 2, tiefe); return b.fertig();
    },
    // Trophäenregal an der Wand: Glasfront, Pokale, Fortschrittstafel (wird vom Raum mit dem Spielstand bemalt)
    trophaeen({ breite = 2.2, hoehe = 1.9, unten = 1.55 }) {
        const b = new Bau(), W = breite, y0 = unten, tiefe = 0.4;
        b.k(W + 0.12, 0.08, tiefe, 0, y0, tiefe / 2, 'rahmen'); b.k(W + 0.12, 0.08, tiefe, 0, y0 + hoehe, tiefe / 2, 'rahmen');
        for (const sx of [-1, 1]) b.k(0.06, hoehe, tiefe, sx * (W / 2 + 0.03), y0 + hoehe / 2, tiefe / 2, 'rahmen');
        b.k(W, hoehe, 0.02, 0, y0 + hoehe / 2, 0.01, 'decke');
        b.k(W - 0.1, 0.04, 0.04, 0, y0 + hoehe - 0.08, 0.32, leuchtMaterial(0xffe2a8, 2));
        for (const y of [0.62, 1.2]) b.k(W, 0.03, tiefe - 0.05, 0, y0 + y, tiefe / 2, 'glas');
        const gold = material('gold'); [[-0.7, 1.23], [-0.2, 1.23], [0.35, 1.23], [0.75, 1.23], [-0.55, 0.65], [0.6, 0.65]].forEach(([x, y], i) => {
            b.zyl(0.07, 0.09, 0.05, x, y0 + y + 0.04, 0.2, gold); b.zyl(0.025, 0.025, 0.14, x, y0 + y + 0.13, 0.2, gold);
            if (i % 2) b.k(0.12, 0.12, 0.04, x, y0 + y + 0.27, 0.2, gold); else b.zyl(0.09, 0.05, 0.13, x, y0 + y + 0.27, 0.2, gold, 12); });
        const tafel = b.schirm(1.2, 0.36, -0.05, y0 + 0.33, 0.25, null); tafel.userData.fortschritt = true;
        b.k(W, hoehe, 0.01, 0, y0 + hoehe / 2, tiefe, 'glas');
        return b.fertig();
    },
    // Sternsplitter-Vitrine: Schrank mit Glashaube, 8 Plätze (leuchten, wenn gefunden)
    vitrine({ breite = 1.6, tiefe = 0.8 }) {
        const b = new Bau(), W = breite;
        b.k(W, 0.95, tiefe, 0, 0.475, tiefe / 2, 'panzer', 0.03); b.k(W + 0.06, 0.06, tiefe + 0.06, 0, 0.98, tiefe / 2, 'rahmen');
        for (const sx of [-0.38, 0.38]) b.k(0.7, 0.6, 0.01, sx, 0.5, tiefe + 0.005, 'dunkel');
        b.k(0.3, 0.04, 0.01, 0, 0.86, tiefe + 0.01, 'gruen');
        b.k(W - 0.1, 0.06, tiefe - 0.1, 0, 1.04, tiefe / 2, 'polster');
        for (let i = 0; i < 8; i++) { const x = -W / 2 + 0.2 + (i % 4) * (W - 0.4) / 3, z = tiefe / 2 + (i < 4 ? -0.15 : 0.15);
            const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xbfe8ff, emissiveIntensity: 0, roughness: 0.2 })); st.position.set(x, 1.15, z); st.scale.y = 1.6; b.g.add(st); b.sterne.push(st); }
        b.k(W - 0.04, 0.5, tiefe - 0.04, 0, 1.32, tiefe / 2, 'glas');
        b.box(-W / 2, 0, W / 2, tiefe); return b.fertig();
    },
    kiste({ breite = 0.7, hoehe = 0.5, tiefe = 0.5, farbe = MARKE.hazardYellow }) {
        const b = new Bau(), m = lackFarbe(farbe); b.k(breite, hoehe, tiefe, 0, hoehe / 2, tiefe / 2, m, 0.03);
        b.k(breite + 0.02, 0.05, tiefe + 0.02, 0, hoehe - 0.06, tiefe / 2, 'dunkel'); for (const sx of [-1, 1]) b.k(0.12, 0.04, 0.04, sx * breite * 0.3, hoehe * 0.65, tiefe + 0.01, 'dunkel');
        b.box(-breite / 2, 0, breite / 2, tiefe); return b.fertig();
    },
    // Wand-Haltegriff (gelb)
    griff({ laenge = 1.2 }) { const b = new Bau(); b.zyl(0.03, 0.03, laenge, 0, 0.9 + laenge / 2, 0.12, 'gelb'); for (const y of [0.9, 0.9 + laenge]) b.k(0.05, 0.05, 0.12, 0, y, 0.06, 'dunkel'); return b.fertig(); },
    // Schrift auf dem Boden (Schablone)
    bodentext({ text = 'TEXT', breite = 4, hoehe = 0.6, farbe = 'rgba(234,179,8,.8)' }) {
        const b = new Bau(), t = leinwand(Math.round(breite * 120), Math.round(hoehe * 120), (c, W, H) => { let fs = H * 0.7; c.font = FONT(700, fs); const tw = c.measureText(text).width; if (tw > W * 0.96) { fs *= W * 0.96 / tw; c.font = FONT(700, fs); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = farbe; c.fillText(text, W / 2, H / 2); });
        const o = b.flaeche(breite, hoehe, 0, 0.006, hoehe / 2, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -Math.PI / 2); o.receiveShadow = true;
        return b.fertig();
    },
    // ---------- Leitstelle ----------
    // Konsole: Pult mit schrägen Bildschirmen und Tastenfeld
    konsole({ breite = 2.2, schirme = 2, arten = ['welle', 'radar'] }) {
        const b = new Bau(), W = breite, m = lackFarbe(0x3a4a5e);
        b.k(W, 0.75, 0.7, 0, 0.375, 0.35, m, 0.03); b.k(W + 0.1, 0.06, 0.85, 0, 0.78, 0.42, 'rahmen', 0.02);
        const pult = b.k(W, 0.05, 0.45, 0, 0.88, 0.48, 'dunkel'); pult.rotation.x = -0.35;
        for (let i = 0; i < 14; i++) b.k(0.05, 0.02, 0.05, -W / 2 + 0.25 + (i % 7) * (W - 0.5) / 6, 0.9 + Math.floor(i / 7) * 0.04, 0.55 - Math.floor(i / 7) * 0.1, ['gruen', 'warnLicht', 'rot', 'strip'][i % 4]);
        const sw = (W - 0.2) / schirme;
        for (let i = 0; i < schirme; i++) { const x = -W / 2 + 0.1 + sw * (i + 0.5);
            b.k(sw - 0.06, 0.5, 0.05, x, 1.25, 0.12, 'dunkel'); b.schirm(sw - 0.12, 0.44, x, 1.25, 0.147, arten[i % arten.length]); }
        b.box(-W / 2 - 0.05, 0, W / 2 + 0.05, 0.85); return b.fertig();
    },
    // Bürostuhl
    stuhl({}) {
        const b = new Bau(), m = 'polster'; b.zyl(0.32, 0.32, 0.04, 0, 0.06, 0, 'dunkel', 5); b.zyl(0.035, 0.035, 0.42, 0, 0.29, 0, 'metall');
        b.k(0.5, 0.09, 0.48, 0, 0.52, 0, m, 0.03); b.k(0.46, 0.55, 0.08, 0, 0.88, -0.24, m, 0.03);
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: 0.3 }); return b.fertig();
    },
    // Holo-Tisch: runder Tisch mit Leuchtring, schwebendes Stationsbild und Laufschrift-Ring
    holotisch({ radius = 2.6 }) {
        const b = new Bau(), R = radius;
        b.zyl(R, R + 0.25, 0.95, 0, 0.475, 0, lackFarbe(0x2f3b4a), 48); b.zyl(R + 0.08, R + 0.08, 0.08, 0, 0.99, 0, 'rahmen', 48);
        const glas = b.zyl(R - 0.25, R - 0.25, 0.04, 0, 1.03, 0, new THREE.MeshStandardMaterial({ color: 0x0a1a2a, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.2 }), 48);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.035, 8, 96), leuchtMaterial(0x38bdf8, 2.4, 0)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.05; b.g.add(ring);
        // Kegel aus Licht und das Stationsbild
        const kegel = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.75, R - 0.3, 3, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); kegel.position.y = 2.6; b.g.add(kegel);
        const holo = new THREE.Group(); holo.position.y = 2.6; b.g.add(holo);
        const hm = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: true });
        holo.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.9, 12, 4), hm).rotateX(Math.PI / 2));
        const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 6, 32), hm); ringH.position.z = -0.1; holo.add(ringH);
        for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.35), hm); f.position.set(s * 0.9, 0, 0.5); holo.add(f); }
        const bahn = [1.4, 1.9].map((r, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 4, 96), new THREE.MeshBasicMaterial({ color: i ? 0x4ade80 : 0x38bdf8, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); t.rotation.x = Math.PI / 2 + (i ? 0.25 : -0.15); holo.add(t); return t; });
        // Laufschrift-Ring über dem Tisch
        const lt = leinwand(2048, 96); const band = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.42, 64, 1, true), new THREE.MeshBasicMaterial({ map: lt, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        band.position.y = 4.9; b.g.add(band);
        let text = '', t = 0;
        b.belebt = (dt, G) => { t += dt; holo.rotation.y += dt * 0.25; bahn.forEach((r, i) => r.rotation.z += dt * (i ? -0.4 : 0.3)); band.rotation.y -= dt * 0.12; glas.material.emissiveIntensity = 0.45 + Math.sin(t * 2) * 0.08;
            const st = G && G.state; if (!st) return; const neu = `SEKTOR-STATUS: ${st.unlocked}/8 OFFEN  //  ORBIT-SCHROTT: ${Math.floor(st.total).toLocaleString('de-DE')} TEILE  //  DROHNEN: ${st.up.drones || 0}  //  LEITSTELLE ORBIT 1  //  `;
            if (neu !== text) { text = neu; const c = lt.userData.canvas, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.font = FONT(700, 56); x.fillStyle = '#7dd3fc'; x.textBaseline = 'middle'; const w = x.measureText(text).width; for (let p = 0; p < c.width; p += w) x.fillText(text, p, 50); lt.needsUpdate = true; } };
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: R + 0.3 }); return b.fertig();
    },
    // Bildschirmwand: Rahmen mit mehreren Bildschirmen (der große in der Mitte kann die Lagekarte sein)
    bildschirmwand({ breite = 14, hoehe = 4.2, unten = 1.4, gross = 6 }) {
        const b = new Bau(), W = breite;
        b.k(W + 0.3, hoehe + 0.3, 0.2, 0, unten + hoehe / 2, 0.1, 'rahmen');
        const seite = (W - gross - 0.4) / 2;
        for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
            const w = seite / 2 - 0.12, h = hoehe / 2 - 0.12, x = s * (gross / 2 + 0.2 + seite / 4 + c * seite / 2), y = unten + hoehe / 4 + r * hoehe / 2;
            b.schirm(w, h, x, y, 0.21, ['welle', 'radar'][(r + c + (s > 0)) % 2]); }
        b.k(gross + 0.1, hoehe - 0.1, 0.05, 0, unten + hoehe / 2, 0.2, 'dunkel');
        b.box(-W / 2 - 0.15, 0, W / 2 + 0.15, 0.25); return b.fertig();
    },
};

export const MOEBEL = Object.keys(BAU);
export function moebel(id, opt = {}) { const f = BAU[id]; if (!f) throw new Error(`Möbel „${id}“ gibt es nicht`); const t = f(opt); t.objekt.name = 'moebel:' + id; t.objekt.userData.moebel = id; return t; }
