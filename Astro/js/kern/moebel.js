// Astro räumt auf – Einrichtung als Bausteine (Schritt 2).
// Jedes Möbel liefert wie ein Baukasten-Teil sein Aussehen und getrennt davon einfache Kollisionsformen.
// Dazu optional: bildschirme (werden belebt), sterne (Sternsplitter-Plätze), belebt(dt, G) für Bewegung.
// Lage im Teil: Mitte bei x = 0, Rückseite an der Wand bei z = 0, Vorderseite zeigt nach +Z, Boden y = 0.
import * as THREE from '../../three.module.min.js';
import { RoundedBoxGeometry } from '../../vendor/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../../vendor/utils/BufferGeometryUtils.js';
import { material, leuchtMaterial, MARKE } from './material.js';
import { pbr } from '../gfx.js';

const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
const M = n => typeof n === 'string' ? material(n) : n;
const EIGEN = new Map();
const eigen = (k, f) => { if (!EIGEN.has(k)) EIGEN.set(k, f()); return EIGEN.get(k); };
const lackFarbe = c => eigen('lack' + c, () => pbr('moebellack', { repeat: 0.6, ao: true, color: c, env: 0.8 }));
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
        b.k(W - 0.3, 0.18, d - 0.15, 0, 0.64, d / 2 - 0.03, eigen('matratze', () => pbr('stoff', { repeat: 3, ao: true, color: 0x6a7482, env: 0.3 })), 0.06);
        b.k(0.55, 0.12, 0.35, -W / 2 + 0.5, 0.79, 0.3, eigen('kissen', () => pbr('stoff', { repeat: 4, color: 0xeceee8, env: 0.3 })), 0.05);
        b.k(W * 0.55, 0.06, d - 0.2, 0.3, 0.75, d / 2, eigen('bettdecke', () => pbr('stoff', { repeat: 2, ao: true, color: 0x4d5a49, env: 0.3 })), 0.03);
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
        if (wand) { b.k(1.3, 0.8, 0.03, -W / 2 + 0.75, 1.75, 0.02, eigen('lochwand', () => pbr('w-lochblech', { repeat: 1, color: 0x8a919b, env: 0.6 })));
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
        b.box(-W / 2 - 0.06, 0, W / 2 + 0.06, tiefe); return b.fertig();
    },
    // Ausstellungssockel (Teil 2, Schauraum): runder Sockel mit violettem Lichtring, Infotafel vorne (+Z); das Fundstück setzt interior.ausstellungZeigen darauf
    ausstellung({ radius = 1.5 }) {
        const b = new Bau(); b.zyl(radius, radius + 0.12, 0.8, 0, 0.4, 0, 'panzer', 40); b.zyl(radius - 0.04, radius - 0.04, 0.06, 0, 0.83, 0, 'dunkel', 40);
        b.zyl(radius + 0.03, radius + 0.03, 0.05, 0, 0.76, 0, leuchtMaterial(0xa78bfa, 2.2, 0), 40);
        b.k(0.07, 1.05, 0.07, 0, 0.52, radius + 0.55, 'rahmen');
        const t = leinwand(640, 300, null), p = b.flaeche(1.15, 0.54, 0, 1.2, radius + 0.6, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, roughness: 0.6 }), 0, -0.35);
        b.box(-radius - 0.12, -radius - 0.12, radius + 0.12, radius + 0.7); const f = b.fertig(); f.objekt.userData.tafel = t; return f;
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
            const st = G && G.state; if (!st) return; const neu = `GESAMMELT: ${Math.floor(st.total).toLocaleString('de-DE')} TEILE  //  DROHNEN: ${st.up.drones || 0}  //  LEITSTELLE DEPOT-01  //  `;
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
    // ---------- Läden ----------
    // Ladentheke: Unterbau mit Paneelen, Metallplatte, Warnstreifen-Sockel (back = Ladenseite bei z = 0, Kundenseite +Z)
    theke({ breite = 5.5, tiefe = 0.9, hoehe = 1.1, farbe = 0xd8dad3, warn = false, kante }) {
        const b = new Bau(), W = breite, m = warn ? 'warn' : lackFarbe(farbe);
        b.k(W, hoehe - 0.08, tiefe, 0, (hoehe - 0.08) / 2, tiefe / 2, m);
        const n = Math.max(2, Math.round(W / 1.6)); for (let i = 0; i < n; i++) b.k(W / n - 0.08, hoehe - 0.36, 0.02, -W / 2 + (i + 0.5) * W / n, 0.62, tiefe + 0.01, warn ? 'dunkel' : 'panzer');
        b.k(W, 0.16, 0.02, 0, 0.1, tiefe + 0.015, 'warn');
        b.k(W + 0.12, 0.07, tiefe + 0.2, 0, hoehe - 0.035, tiefe / 2 + 0.05, 'metall');
        b.k(W - 0.2, 0.03, 0.03, 0, 0.26, tiefe + 0.03, leuchtMaterial(kante || (warn ? 0xf97316 : 0x38bdf8), 1.6));
        b.box(-W / 2 - 0.06, 0, W / 2 + 0.06, tiefe + 0.15); return b.fertig();
    },
    // Werkbank (T4-7): als Code-Modell eine graue Theke; das Modell aus der Werkstatt hat Schubladen, Holzplatte, Schraubstock und Werkzeugkasten
    werkbank(o) { return BAU.theke({ farbe: 0x6b7280, ...o }); },
    // Lochwand mit gemalten Werkzeug-Umrissen, Haken und einem Brett mit Dosen
    lochwand({ breite = 6, hoehe = 2.4, unten = 1.1 }) {
        const b = new Bau(), W = breite;
        const t = leinwand(Math.round(W * 110), Math.round(hoehe * 110), (c, Wp, Hp) => { c.fillStyle = '#6b7079'; c.fillRect(0, 0, Wp, Hp); c.fillStyle = '#3f444c'; for (let y = 9; y < Hp; y += 18) for (let x = 9; x < Wp; x += 18) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
            c.fillStyle = 'rgba(234,168,27,.55)'; for (let i = 0; i < W * 2; i++) { const x = (i + 0.5) * Wp / (W * 2), r = (i * 37) % 5; c.fillRect(x - 6, Hp * (0.15 + (r % 3) * 0.1), 12, Hp * (0.3 + r * 0.05)); } });
        b.k(W, hoehe, 0.04, 0, unten + hoehe / 2, 0.02, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0.3 }));
        b.k(W + 0.1, 0.06, 0.06, 0, unten + hoehe, 0.04, 'rahmen'); b.k(W + 0.1, 0.06, 0.06, 0, unten, 0.04, 'rahmen');
        b.k(W, 0.04, 0.3, 0, unten + hoehe + 0.35, 0.15, 'metall');
        for (let i = 0; i < Math.round(W * 1.5); i++) b.zyl(0.06, 0.06, 0.14 + (i % 3) * 0.04, -W / 2 + 0.25 + i * (W - 0.5) / Math.round(W * 1.5), unten + hoehe + 0.44 + (i % 3) * 0.02, 0.15, ['rotLack', 'gelb', 'blau', 'grau', 'weiss'][i % 5], 12);
        return b.fertig();
    },
    // Laserregal: dunkle Rückwand, Schneidlaser auf Halterungen, Sprengladungen, orange Leuchtleiste
    laserregal({ breite = 6, unten = 1.1, reihen = 3 }) {
        const b = new Bau(), W = breite, glut = leuchtMaterial(0xf97316, 2.6, 0x1a0a00);
        b.k(W, reihen * 0.75 + 0.4, 0.05, 0, unten + (reihen * 0.75 + 0.4) / 2, 0.025, 'rahmen');
        b.k(W - 0.2, 0.05, 0.05, 0, unten + reihen * 0.75 + 0.3, 0.08, glut);
        for (let r = 0; r < reihen; r++) for (let i = 0; i < 2; i++) { const y = unten + 0.4 + r * 0.75, x = (i - 0.5) * W * 0.5;
            b.zyl(0.09, 0.11, 1.5, x, y, 0.22, 'metall', 16, [0, 0, Math.PI / 2]); b.k(1.1, 0.03, 0.03, x, y + 0.11, 0.3, glut); b.zyl(0.06, 0.06, 0.3, x + 0.85, y, 0.22, glut, 12, [0, 0, Math.PI / 2]); b.zyl(0.12, 0.12, 0.2, x - 0.4, y, 0.22, 'gelb', 12, [0, 0, Math.PI / 2]);
            for (const dx of [-0.5, 0.4]) b.k(0.06, 0.18, 0.25, x + dx, y - 0.1, 0.12, 'metall'); }
        for (let i = 0; i < 4; i++) { const x = -W / 2 + 0.4 + i * 0.35; b.zyl(0.13, 0.13, 0.34, x, unten - 0.83, 0.25, 'rotLack', 14); b.k(0.08, 0.05, 0.02, x, unten - 0.75, 0.385, glut); }
        b.k(1.6, 0.06, 0.45, -W / 2 + 0.95, unten - 0.6, 0.22, 'metall'); b.koll.push({ art: 'box', x0: -W / 2, z0: 0, x1: -W / 2 + 1.8, z1: 0.5 });
        return b.fertig();
    },
    // Warnlampe in Käfig (blinkt langsam)
    warnlampe({ farbe = 0xf97316 }) {
        const b = new Bau(), m = new THREE.MeshStandardMaterial({ color: 0x220a00, emissive: farbe, emissiveIntensity: 3 });
        b.k(0.22, 0.3, 0.06, 0, 0, 0.03, 'dunkel'); const l = b.zyl(0.08, 0.08, 0.22, 0, 0, 0.13, m, 14); for (let i = 0; i < 4; i++) b.zyl(0.008, 0.008, 0.26, Math.cos(i * 1.57) * 0.1, 0, 0.13 + Math.sin(i * 1.57) * 0.1, 'dunkel', 4);
        let t = Math.random() * 6; b.belebt = dt => { t += dt; m.emissiveIntensity = 1.2 + 2.4 * Math.max(0, Math.sin(t * 2.2)); }; return b.fertig();
    },
    gasflasche({ farbe = 0x9aa3ad, hoehe = 1.4 }) {
        const b = new Bau(), m = lackFarbe(farbe); b.zyl(0.16, 0.16, hoehe - 0.2, 0, (hoehe - 0.2) / 2, 0, m, 18); b.k(0.32, 0.2, 0.32, 0, hoehe - 0.12, 0, m, 0.14);
        b.zyl(0.05, 0.05, 0.12, 0, hoehe + 0.02, 0, 'metall', 10); b.zyl(0.165, 0.165, 0.05, 0, hoehe * 0.55, 0, 'gelb', 18);
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: 0.2 }); return b.fertig();
    },
    feuerloescher({}) {
        const b = new Bau(); b.k(0.3, 0.06, 0.1, 0, 0.9, 0.05, 'dunkel'); b.zyl(0.09, 0.09, 0.55, 0, 0.72, 0.17, lackFarbe(0xc81e1e), 14); b.zyl(0.03, 0.04, 0.1, 0, 1.05, 0.17, 'dunkel', 8);
        b.zyl(0.012, 0.012, 0.35, 0.08, 0.85, 0.24, 'dunkel', 4); b.koll.push({ art: 'kreis', x: 0, z: 0.15, r: 0.12 }); return b.fertig();
    },
    // Gitterkorb mit Schrott
    korb({ radius = 0.45, hoehe = 0.9 }) {
        const b = new Bau(), R = radius;
        for (const y of [0.04, hoehe / 2, hoehe]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.018, 4, 24), material('dunkel')); r.rotation.x = Math.PI / 2; r.position.y = y; b.g.add(r); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.zyl(0.012, 0.012, hoehe, Math.cos(a) * R, hoehe / 2, Math.sin(a) * R, 'dunkel', 4); }
        for (let i = 0; i < 9; i++) { const a = i * 2.4, d = (i % 3) * R * 0.3; const o = b.k(0.18 + (i % 2) * 0.1, 0.12, 0.16, Math.cos(a) * d, 0.1 + i * 0.07, Math.sin(a) * d, ['rotLack', 'metall', 'lackO', 'gelb', 'grau'][i % 5]); o.rotation.set(i, i * 0.7, 0); }
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: R + 0.05 }); return b.fertig();
    },
    // ---------- Hangar ----------
    // Frachtcontainer (Wellblech), Länge entlang x, Türen an der +x-Seite
    container({ laenge = 6.06, hoehe = 2.6, tiefe = 2.44, farbe = MARKE.cargoBlue, aufschrift = '' }) {
        const b = new Bau(), L = laenge, m = farbe === MARKE.rustOrange ? 'containerO' : farbe === MARKE.cargoBlue ? 'container' : eigen('cont' + farbe, () => pbr('container', { repeat: 0.5, ao: true, color: farbe, env: 0.7 }));
        // Rippen in echter Größe (etwa 28 cm): Texturkoordinaten in Metern statt einmal über die ganze Wand gezogen
        const kern = b.k(L - 0.08, hoehe - 0.08, tiefe - 0.08, 0, hoehe / 2, tiefe / 2, m), uv = kern.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * (f < 2 ? tiefe : L), uv.getY(i) * (f === 2 || f === 3 ? tiefe : hoehe)); }
        // Rahmen: Holme oben und unten, Eckpfosten, Eckbeschläge
        for (const y of [0.06, hoehe - 0.06]) { for (const z of [0.05, tiefe - 0.05]) b.k(L - 0.02, 0.12, 0.1, 0, y, z, m); for (const sx of [-1, 1]) b.k(0.1, 0.12, tiefe - 0.02, sx * (L / 2 - 0.05), y, tiefe / 2, m); }
        for (const sx of [-1, 1]) for (const z of [0.07, tiefe - 0.07]) b.k(0.14, hoehe - 0.02, 0.14, sx * (L / 2 - 0.07), hoehe / 2, z, m);
        for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [0, 1]) b.k(0.18, 0.16, 0.18, sx * (L / 2 - 0.08), 0.08 + sy * (hoehe - 0.16), 0.08 + sz * (tiefe - 0.16), 'rahmen');
        for (const sz of [0.3, tiefe - 0.3]) for (const y of [0.4, hoehe - 0.4]) b.k(0.04, 0.06, 0.06, L / 2 + 0.02, y, sz, 'metall');
        for (const z of [tiefe * 0.25, tiefe * 0.5, tiefe * 0.75]) b.zyl(0.025, 0.025, hoehe - 0.3, L / 2 + 0.04, hoehe / 2, z, 'metall', 6);
        if (aufschrift) { const t = leinwand(512, 96, (c, W, H) => { c.font = FONT(700, 70); c.fillStyle = 'rgba(216,218,211,.85)'; c.textBaseline = 'middle'; c.fillText(aufschrift, 16, H / 2); });
            b.flaeche(L * 0.5, L * 0.5 * 96 / 512, -L * 0.15, hoehe * 0.62, tiefe + 0.012, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); }
        b.box(-L / 2, 0, L / 2, tiefe); return b.fertig();
    },
    // Großes Hangartor an der Wand (geschlossen): zwei Flügel mit Rippen, Warnrahmen, Statuslampen
    hangartor({ breite = 14, hoehe = 8.6 }) {
        const b = new Bau(), W = breite, H = hoehe;
        b.k(W + 1, H + 0.6, 0.3, 0, (H + 0.6) / 2, 0.15, 'warn');
        for (const sx of [-1, 1]) { b.k(W / 2 - 0.05, H, 0.25, sx * W / 4, H / 2, 0.35, 'panzer');
            for (let i = 1; i < 6; i++) b.k(W / 2 - 0.4, 0.12, 0.06, sx * W / 4, i * H / 6, 0.5, 'rahmen');
            b.k(0.3, H, 0.08, sx * 0.15, H / 2, 0.5, 'rahmen'); }
        for (const sx of [-1, 1]) b.k(0.25, 0.25, 0.08, sx * (W / 2 + 0.2), H + 0.1, 0.33, 'rot');
        return b.fertig();
    },
    // Laufkran: Brücke quer durch die Halle (entlang x), fährt entlang z; Katze mit Seil, Haken und Container
    // Laufkran: Brücke fährt ±bahn, Katze quer, Haken auf und ab. frei = Mindesthöhe der Unterkante über dem Boden (Last oder Haken),
    // damit nichts in den Boden, in Möbel oder in geparkte Schiffe fährt; Seil und Hub werden passend begrenzt.
    laufkran({ spannweite = 70, hoehe = 17, bahn = 28, seil = 6, hub = 3, last = true, frei = 3 }) {
        const unten = last ? 3.7 : 0.45, maxTief = Math.max(0.3, hoehe - 1.6 - unten - frei); seil = Math.min(seil, maxTief); hub = Math.max(0, Math.min(hub, seil, maxTief - seil));
        const b = new Bau(), S = spannweite, gelb = lackFarbe(MARKE.hazardYellow), bruecke = new THREE.Group(); b.g.add(bruecke);
        const mk = (w, h, d, x, y, z, m, par = bruecke) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(m)); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
        for (const sz of [-0.9, 0.9]) { mk(S, 0.9, 0.35, 0, hoehe, sz, gelb); mk(S, 0.12, 0.6, 0, hoehe + 0.5, sz, gelb); mk(S, 0.12, 0.6, 0, hoehe - 0.5, sz, gelb); }
        for (let x = -S / 2 + 2; x < S / 2; x += 4) mk(0.12, 0.9, 1.8, x, hoehe, 0, gelb);
        for (const sx of [-1, 1]) { mk(1.2, 1.4, 3.4, sx * (S / 2 - 0.6), hoehe + 0.2, 0, 'dunkel'); mk(0.3, 0.4, 3.4, sx * (S / 2 - 0.6), hoehe + 0.5, 0, 'warn'); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, bahn * 2 + 3.4), material('dunkel')); o.position.set(sx * (S / 2 - 0.6), hoehe + 1.1, 0); b.g.add(o); if (sz > 0) break; }
        const katze = new THREE.Group(); bruecke.add(katze); mk(2.6, 1.2, 2.4, 0, hoehe - 0.9, 0, 'dunkel', katze); mk(2.7, 0.2, 2.5, 0, hoehe - 0.2, 0, gelb, katze);
        const seilM = mk(0.05, 1, 0.05, 0, 0, 0, 'metall', katze), haken = new THREE.Group(); katze.add(haken);
        mk(1.2, 0.25, 0.6, 0, 0.2, 0, gelb, haken); mk(0.06, 0.6, 0.06, -0.4, -0.15, 0, 'metall', haken); mk(0.06, 0.6, 0.06, 0.4, -0.15, 0, 'metall', haken);
        if (last) { const l = moebel('container', { laenge: 4.2, hoehe: 2.2, tiefe: 2.2, farbe: MARKE.rustOrange }).objekt; l.position.set(0, -2.6, -1.1); haken.add(l); }
        let t = 0; const lauf = dt => { t += dt; bruecke.position.z = Math.sin(t * 0.05) * bahn; katze.position.x = Math.sin(t * 0.09 + 1) * (S / 2 - 6);
            const tief = seil + Math.sin(t * 0.13) * hub; seilM.scale.y = tief; seilM.position.y = hoehe - 1.5 - tief / 2; haken.position.y = hoehe - 1.6 - tief; };
        lauf(0); b.belebt = lauf; return b.fertig();
    },
    // ---------- Café, Aussichtsdeck, Schauraum ----------
    // Café-Theke (Bild 24): Rückwand mit Regalen und Menütafel, Kaffeemaschinen, Theke mit Leuchtkante, Vordach mit Schild
    cafetheke({ breite = 8, name = 'ORBIT-CAFÉ', sub = 'Kaffee · Snacks · Robo-Öl' }) {
        const b = new Bau(), W = breite, blau = lackFarbe(0x1c3d5a);
        b.k(W, 3.2, 0.12, 0, 1.6, 0.06, 'panzer');
        for (const y of [1.6, 2.1]) b.k(W * 0.45, 0.04, 0.3, -W * 0.22, y, 0.25, 'metall');
        for (let i = 0; i < 10; i++) b.zyl(0.05, 0.05, 0.16, -W * 0.42 + i * W * 0.04, 1.72 + (i % 2) * 0.5, 0.25, ['weiss', 'gelb', 'rotLack', 'blau'][i % 4], 10);
        b.schirm(1.6, 0.9, W * 0.22, 1.95, 0.13, (c, Wp, Hp) => { c.fillStyle = '#10161f'; c.fillRect(0, 0, Wp, Hp); c.fillStyle = '#eaa81b'; c.font = FONT(700, Hp * 0.16); c.fillText('KARTE', Wp * 0.06, Hp * 0.2);
            c.fillStyle = '#e2e8f0'; c.font = FONT(500, Hp * 0.11); ['Kaffee schwarz ........ 3 ★', 'Orbit-Latte ............ 5 ★', 'Schraubenbrezel ....... 4 ★', 'Robo-Öl (warm) ........ 2 ★'].forEach((t, i) => c.fillText(t, Wp * 0.06, Hp * (0.38 + i * 0.16))); });
        for (const x of [-W * 0.42, -W * 0.3]) { b.k(0.55, 0.7, 0.5, x, 1.35, 0.4, 'metall', 0.04); b.k(0.4, 0.06, 0.3, x, 1.0, 0.5, 'dunkel'); b.k(0.12, 0.12, 0.02, x, 1.5, 0.66, 'gruen'); }
        b.k(W, 1.05, 0.7, 0, 0.525, 1.75, blau); b.k(W + 0.1, 0.06, 0.85, 0, 1.08, 1.75, 'metall'); b.k(W - 0.2, 0.04, 0.03, 0, 0.95, 2.11, leuchtMaterial(0x38bdf8, 2));
        b.k(W + 0.4, 0.5, 1.4, 0, 3.45, 0.75, blau); b.k(W + 0.42, 0.08, 1.42, 0, 3.2, 0.75, 'warn');
        const t = leinwand(1024, 160, (c, Wp, Hp) => { c.fillStyle = '#0d1520'; c.fillRect(0, 0, Wp, Hp); c.fillStyle = '#f8fafc'; c.font = FONT(700, 74); c.textAlign = 'center'; c.fillText(name, Wp / 2, 78); c.fillStyle = '#eaa81b'; c.font = FONT(500, 34); c.fillText(sub, Wp / 2, 132); });
        b.flaeche(3.6, 0.56, 0, 3.47, 1.46, new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.2 }));
        b.box(-W / 2, 0, W / 2, 2.2); return b.fertig();
    },
    hocker({ farbe = 0x1c3d5a }) { const b = new Bau(); b.zyl(0.22, 0.26, 0.04, 0, 0.02, 0, 'dunkel', 16); b.zyl(0.035, 0.035, 0.7, 0, 0.37, 0, 'metall', 8); b.zyl(0.2, 0.2, 0.08, 0, 0.75, 0, lackFarbe(farbe), 16); b.koll.push({ art: 'kreis', x: 0, z: 0, r: 0.22 }); return b.fertig(); },
    // Sitzecke: zwei Polsterbänke mit Tisch dazwischen
    sitzecke({ breite = 1.8, farbe = 0x6b4f3a }) {
        const b = new Bau(), m = eigen('leder' + farbe, () => pbr('leder', { repeat: 2, ao: true, color: new THREE.Color(farbe).multiplyScalar(1.25), env: 0.6 }));
        for (const s of [-1, 1]) { b.k(breite, 0.45, 0.6, 0, 0.225, s * 0.95, m, 0.06); b.k(breite, 0.7, 0.18, 0, 0.7, s * 1.25, m, 0.06); }
        b.zyl(0.06, 0.08, 0.7, 0, 0.35, 0, 'metall', 10); b.k(breite - 0.3, 0.05, 0.8, 0, 0.72, 0, 'dunkel', 0.02);
        b.zyl(0.05, 0.04, 0.1, -0.3, 0.8, 0.1, 'weiss', 10); b.zyl(0.05, 0.04, 0.1, 0.35, 0.8, -0.15, 'weiss', 10);
        b.box(-breite / 2, -1.35, breite / 2, 1.35); return b.fertig();
    },
    // Lounge-Sofa (Schauraum)
    sofa({ breite = 2.4, farbe = 0x8a8f96 }) {
        const b = new Bau(), m = eigen('stoff' + farbe, () => pbr('stoff', { repeat: 2, ao: true, color: new THREE.Color(farbe).multiplyScalar(1.25), env: 0.3 }));
        b.k(breite, 0.42, 0.85, 0, 0.21, 0.45, m, 0.08); b.k(breite, 0.5, 0.2, 0, 0.62, 0.1, m, 0.08); for (const s of [-1, 1]) b.k(0.2, 0.62, 0.85, s * (breite / 2 - 0.1), 0.31, 0.45, m, 0.08);
        b.box(-breite / 2, 0, breite / 2, 0.9); return b.fertig();
    },
    tisch({ breite = 1.2, tiefe = 0.7, hoehe = 0.42 }) { const b = new Bau(); b.k(breite, 0.05, tiefe, 0, hoehe, 0, 'dunkel', 0.02); b.k(breite - 0.2, hoehe - 0.05, 0.06, 0, (hoehe - 0.05) / 2, 0, 'metall'); b.box(-breite / 2, -tiefe / 2, breite / 2, tiefe / 2); return b.fertig(); },
    // Pflanzwand (vertikaler Garten) mit Leuchtleiste
    pflanzwand({ breite = 2, hoehe = 2.8 }) {
        const b = new Bau(), t = leinwand(256, 360, (c, Wp, Hp) => { c.fillStyle = '#132016'; c.fillRect(0, 0, Wp, Hp); for (let i = 0; i < 420; i++) { const x = (i * 97) % Wp, y = (i * 53 + (i % 7) * 11) % Hp; c.fillStyle = ['#2f7d3a', '#3f9a4a', '#25602e', '#5bb35f', '#1f4d28'][i % 5]; c.beginPath(); c.ellipse(x, y, 9, 5, i, 0, 7); c.fill(); } });
        b.k(breite + 0.12, hoehe + 0.12, 0.12, 0, hoehe / 2 + 0.3, 0.06, 'rahmen'); b.flaeche(breite, hoehe, 0, hoehe / 2 + 0.3, 0.125, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
        b.k(breite, 0.05, 0.08, 0, hoehe + 0.34, 0.16, leuchtMaterial(0xe9ffe0, 1.8)); b.k(breite + 0.12, 0.3, 0.3, 0, 0.15, 0.15, 'rahmen');
        b.box(-breite / 2 - 0.06, 0, breite / 2 + 0.06, 0.32); return b.fertig();
    },
    // langer Pflanzkübel
    pflanzkuebel({ breite = 1.8 }) {
        const b = new Bau(); b.k(breite, 0.55, 0.6, 0, 0.275, 0.3, 'panzer', 0.03); b.k(breite - 0.1, 0.05, 0.5, 0, 0.53, 0.3, eigen('erde', () => new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 1 })));
        for (let i = 0; i < Math.round(breite * 5); i++) { const o = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45 + (i % 3) * 0.15, 5), eigen('blatt' + (i % 3), () => new THREE.MeshStandardMaterial({ color: [0x2f7d3a, 0x3f9a4a, 0x25602e][i % 3], roughness: 0.7 }))); o.position.set(-breite / 2 + 0.12 + i * (breite - 0.24) / Math.max(1, Math.round(breite * 5) - 1), 0.75, 0.3 + ((i % 2) - 0.5) * 0.2); o.rotation.set((i % 2 - 0.5) * 0.4, i, (i % 3 - 1) * 0.3); b.g.add(o); }
        b.box(-breite / 2, 0, breite / 2, 0.6); return b.fertig();
    },
    // Fernrohr auf Säule (zeigt nach +Z)
    fernrohr({}) {
        const b = new Bau(); b.zyl(0.28, 0.32, 0.08, 0, 0.04, 0, 'rahmen', 16); b.zyl(0.06, 0.08, 1.15, 0, 0.6, 0, 'metall', 12); b.k(0.2, 0.14, 0.2, 0, 1.2, 0, 'dunkel');
        const r = b.zyl(0.09, 0.12, 0.9, 0, 1.35, 0.1, 'weiss', 16); r.rotation.x = Math.PI / 2 - 0.25; b.zyl(0.13, 0.13, 0.08, 0, 1.46, 0.53, 'dunkel', 16).rotation.x = Math.PI / 2 - 0.25;
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: 0.3 }); return b.fertig();
    },
    // Infotafel auf Ständer (schräger Bildschirm)
    infotafel({ titel = 'INFO', zeilen = [] }) {
        const b = new Bau(); b.k(0.1, 0.95, 0.1, 0, 0.475, 0, 'rahmen'); b.k(0.5, 0.05, 0.4, 0, 0.02, 0, 'rahmen');
        const s = b.schirm(0.9, 0.55, 0, 1.15, 0.05, STATUS(titel, zeilen, '#38bdf8')); s.rotation.x = -0.5; b.k(0.98, 0.62, 0.04, 0, 1.13, 0.02, 'dunkel').rotation.x = -0.5;
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: 0.3 }); return b.fertig();
    },
    // Holo-Tafel (Schauraum): Sockel mit schwebender, durchscheinender Anzeige
    holotafel({ titel = 'SCHIFFSKATALOG', zeilen = [] }) {
        const b = new Bau(); b.k(0.6, 1.0, 0.45, 0, 0.5, 0, 'panzer', 0.03); b.k(0.5, 0.04, 0.35, 0, 1.02, 0, leuchtMaterial(0x38bdf8, 2.4, 0));
        const t = leinwand(512, 400, (c, Wp, Hp) => { c.clearRect(0, 0, Wp, Hp); c.fillStyle = 'rgba(56,189,248,.12)'; c.fillRect(0, 0, Wp, Hp); c.strokeStyle = 'rgba(125,211,252,.8)'; c.lineWidth = 4; c.strokeRect(6, 6, Wp - 12, Hp - 12);
            c.fillStyle = '#e0f2fe'; c.font = FONT(700, 44); c.fillText(titel, 24, 62); c.font = FONT(500, 30); c.fillStyle = '#bae6fd'; zeilen.forEach((z, i) => c.fillText(z, 24, 130 + i * 46));
            c.strokeStyle = 'rgba(125,211,252,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(Wp * 0.7, Hp * 0.7, 90, 40, 0, 0, 7); c.moveTo(Wp * 0.55, Hp * 0.7); c.lineTo(Wp * 0.85, Hp * 0.7); c.stroke(); });
        const p = b.flaeche(1.3, 1.0, 0, 1.75, 0, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        let tt = Math.random() * 5; b.belebt = dt => { tt += dt; p.position.y = 1.75 + Math.sin(tt * 1.3) * 0.03; p.material.opacity = 0.85 + Math.sin(tt * 3) * 0.1; };
        b.box(-0.3, -0.25, 0.3, 0.25); return b.fertig();
    },
    // Werbeposter (beleuchteter Rahmen). Das Bild des Schiffs malt js/interior.js hinein, sobald man in den Raum kommt (userData.poster)
    poster({ breite = 2, hoehe = 1.3, titel = 'LUXX', sub = '' }) {
        const b = new Bau(); b.k(breite + 0.12, hoehe + 0.12, 0.08, 0, 0, 0.04, 'rahmen');
        const zeile = (c, text, x, y, w, gewicht, px) => { c.font = FONT(gewicht, px); c.font = FONT(gewicht, px * Math.min(1, w / c.measureText(text).width)); c.fillText(text, x, y); };
        const malen = (c, Wp, Hp, bild) => { const g = c.createLinearGradient(0, 0, 0, Hp); g.addColorStop(0, '#0b1220'); g.addColorStop(1, '#1c3d5a'); c.fillStyle = g; c.fillRect(0, 0, Wp, Hp); if (bild) c.drawImage(bild, 0, Hp * 0.17, Wp, Wp * bild.height / bild.width);
            c.fillStyle = '#eaa81b'; c.fillRect(Wp * 0.06, Hp * 0.215, Wp * 0.12, 3); c.fillStyle = '#f8fafc'; zeile(c, titel, Wp * 0.06, Hp * 0.17, Wp * 0.88, 700, Hp * 0.12); c.fillStyle = '#cbd5e1'; zeile(c, sub, Wp * 0.06, Hp * 0.92, Wp * 0.88, 500, Hp * 0.08); };
        const t = b.schirm(breite, hoehe, 0, 0, 0.085, malen, 0, 0, 320).material.emissiveMap; b.g.userData.poster = bild => { const c = t.userData.canvas; malen(c.getContext('2d'), c.width, c.height, bild); t.needsUpdate = true; };
        return b.fertig();
    },
    // ---------- Krankenstation, Lager, Wohnring ----------
    // Behandlungsliege mit Scanner-Bogen und Monitor (Kopfende an der Wand, z = 0)
    medbett({}) {
        const b = new Bau(), weiss = lackFarbe(0xe8ebee);
        b.k(0.9, 0.5, 2.1, 0, 0.25, 1.15, weiss, 0.05); b.k(0.95, 0.12, 2.15, 0, 0.56, 1.15, 'rahmen');
        b.k(0.85, 0.1, 2.0, 0, 0.66, 1.15, eigen('liege', () => pbr('leder', { repeat: 2, color: 0xb2c6d6, env: 0.5 })), 0.04); b.k(0.5, 0.1, 0.3, 0, 0.76, 0.35, 'weiss', 0.04);
        const bogen = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 10, 32, Math.PI), weiss); bogen.position.set(0, 0.62, 1.2); b.g.add(bogen);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.015, 6, 32, Math.PI), leuchtMaterial(0x22d3ee, 2.4, 0)); ring.position.set(0, 0.62, 1.27); b.g.add(ring);
        b.k(0.1, 1.6, 0.1, -0.7, 0.8, 0.1, 'rahmen'); b.k(0.6, 0.4, 0.05, -0.7, 1.75, 0.15, 'dunkel');
        b.schirm(0.55, 0.35, -0.7, 1.75, 0.18, (c, W, H) => { c.fillStyle = '#04101c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#4ade80'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x < W; x += 4) { const y = H * 0.5 - (x % 60 > 40 && x % 60 < 48 ? H * 0.3 : 0) + Math.sin(x * 0.2) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#4ade80'; c.font = FONT(700, H * 0.18); c.fillText('♥ 72', W * 0.06, H * 0.22); });
        let t = Math.random() * 4; b.belebt = dt => { t += dt; ring.material.emissiveIntensity = 1.6 + Math.sin(t * 2.5) * 0.8; ring.position.z = 1.27 + Math.sin(t * 0.6) * 0.6; bogen.position.z = ring.position.z - 0.07; };
        b.box(-0.5, 0, 0.5, 2.25); return b.fertig();
    },
    // Medizinschrank: weiß mit Glastüren und rotem Kreuz
    medschrank({ breite = 1.8, hoehe = 2.1 }) {
        const b = new Bau(), W = breite, weiss = lackFarbe(0xe8ebee); b.k(W, hoehe, 0.5, 0, hoehe / 2, 0.25, weiss);
        for (let i = 0; i < 3; i++) { b.k(W - 0.1, 0.02, 0.42, 0, 0.6 + i * 0.5, 0.25, 'metall'); for (let k = 0; k < 4; k++) b.k(0.22, 0.16, 0.2, -W / 2 + 0.3 + k * (W - 0.6) / 3, 0.7 + i * 0.5, 0.25, ['weiss', 'blau', 'rotLack', 'weiss'][(i + k) % 4], 0.02); }
        b.k(W - 0.06, hoehe - 0.5, 0.02, 0, 0.25 + (hoehe - 0.5) / 2 + 0.25, 0.51, 'glas');
        b.k(0.32, 0.08, 0.02, 0, hoehe - 0.18, 0.51, 'rot'); b.k(0.08, 0.32, 0.02, 0, hoehe - 0.18, 0.51, 'rot');
        b.box(-W / 2, 0, W / 2, 0.55); return b.fertig();
    },
    // Trennwand mit Stoffbahn
    trennwand({ breite = 2.2, hoehe = 1.9 }) {
        const b = new Bau(), W = breite; for (const sx of [-1, 1]) { b.k(0.05, hoehe, 0.05, sx * W / 2, hoehe / 2, 0, 'metall'); b.k(0.35, 0.04, 0.35, sx * W / 2, 0.02, 0, 'rahmen'); }
        b.k(W, 0.04, 0.04, 0, hoehe, 0, 'metall'); b.k(W - 0.06, hoehe - 0.35, 0.02, 0, hoehe / 2 + 0.12, 0, eigen('vorhang', () => pbr('stoff', { repeat: 3, color: 0xb0dcd6, env: 0.3, side: THREE.DoubleSide })));
        b.box(-W / 2, -0.15, W / 2, 0.15); return b.fertig();
    },
    // Hochregal mit Paletten und Kisten
    hochregal({ breite = 4.5, hoehe = 6, tiefe = 1.2, ebenen = 3 }) {
        const b = new Bau(), W = breite, orange = lackFarbe(0xd9822b), blau = lackFarbe(MARKE.cargoBlue);
        for (const sx of [-W / 2, 0, W / 2]) for (const sz of [0.05, tiefe - 0.05]) b.k(0.1, hoehe, 0.1, sx, hoehe / 2, sz, blau);
        for (let e = 0; e < ebenen; e++) { const y = 0.15 + e * (hoehe - 0.3) / ebenen; b.k(W, 0.12, 0.08, 0, y, 0.05, orange); b.k(W, 0.12, 0.08, 0, y, tiefe - 0.05, orange);
            for (const sx of [-W / 4, W / 4]) { b.k(W / 2 - 0.3, 0.12, tiefe - 0.15, sx, y + 0.12, tiefe / 2, eigen('palette', () => pbr('holz', { repeat: 1, color: 0xd8c3a0, env: 0.4 })));
                const h = 0.6 + ((e + (sx > 0)) % 3) * 0.25; b.k(W / 2 - 0.5, h, tiefe - 0.3, sx, y + 0.18 + h / 2, tiefe / 2, ['container', 'lackO', 'panzer', 'containerO'][(e * 2 + (sx > 0)) % 4], 0.03); } }
        b.k(W, 0.1, 0.06, 0, 0.12, tiefe + 0.02, 'warn');
        b.box(-W / 2 - 0.05, 0, W / 2 + 0.05, tiefe); return b.fertig();
    },
    // ---- Teil 2 (T2-3): Hydrokultur und Maschinenraum ----
    // Pflanzregal: Gestell mit Wannen, Pflanzen und violettem Pflanzlicht; frei stehend (beidseitig) oder an der Wand
    hydroregal({ breite = 5, tiefe = 1.6, hoehe = 2.8, ebenen = 3, wand = false }) {
        const b = new Bau(), W = breite, z0 = wand ? 0 : -tiefe / 2, zm = z0 + tiefe / 2, rahmen = metallFarbe(0xc8ccd0);
        const blatt = eigen('blatt', () => new THREE.MeshStandardMaterial({ color: 0x3f9d4a, roughness: 0.6, emissive: 0x0f3d14, emissiveIntensity: 0.25 }));
        const blatt2 = eigen('blatt2', () => new THREE.MeshStandardMaterial({ color: 0x7cc243, roughness: 0.65, emissive: 0x1a3d0a, emissiveIntensity: 0.2 }));
        const licht = eigen('pflanzlicht', () => new THREE.MeshStandardMaterial({ color: 0x150515, emissive: 0xe879f9, emissiveIntensity: 2.6 }));
        for (const sx of [-W / 2 + 0.05, 0, W / 2 - 0.05]) for (const sz of [z0 + 0.05, z0 + tiefe - 0.05]) b.k(0.08, hoehe, 0.08, sx, hoehe / 2, sz, rahmen);
        const kugel = new THREE.IcosahedronGeometry(0.12, 1), n = Math.round(W / 0.36), reihen = wand ? 2 : 3, inst = [];
        for (let e = 0; e < ebenen; e++) { const y = 0.35 + e * (hoehe - 0.5) / ebenen;
            b.k(W - 0.1, 0.14, tiefe - 0.1, 0, y, zm, 'weiss', 0.03); b.k(W - 0.2, 0.03, tiefe - 0.2, 0, y + 0.075, zm, eigen('wasserfilm', () => new THREE.MeshStandardMaterial({ color: 0x0e3a52, roughness: 0.05, metalness: 0.2 })));
            const ly = y + (hoehe - 0.5) / ebenen - 0.12; if (e < ebenen - 1 || true) { b.k(W - 0.3, 0.05, 0.12, 0, ly, zm - tiefe * 0.2, licht); b.k(W - 0.3, 0.05, 0.12, 0, ly, zm + tiefe * 0.2, licht); }
            for (let i = 0; i < n; i++) for (let r = 0; r < reihen; r++) inst.push([-W / 2 + 0.25 + i * (W - 0.5) / Math.max(1, n - 1), y + 0.2 + ((i * 7 + r * 3 + e) % 4) * 0.025, z0 + 0.3 + r * (tiefe - 0.6) / Math.max(1, reihen - 1), (i + r + e) % 3]); }
        for (const [m, sel] of [[blatt, k => k !== 1], [blatt2, k => k === 1]]) { const L = inst.filter(q => sel(q[3])); const im = new THREE.InstancedMesh(kugel, m, L.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
            L.forEach((q, i) => { const sk = 0.7 + ((i * 13) % 5) * 0.12; S.set(sk, sk * (0.9 + ((i * 7) % 3) * 0.25), sk); Q.setFromEuler(new THREE.Euler(0, i * 1.3, 0)); M4.compose(new THREE.Vector3(q[0], q[1], q[2]), Q, S); im.setMatrixAt(i, M4); }); im.castShadow = true; b.g.add(im); }
        b.zyl(0.05, 0.05, W, 0, 0.12, z0 + 0.12, 'metall', 8, [0, 0, Math.PI / 2]);
        b.box(-W / 2 - 0.05, z0 - (wand ? 0 : 0.05), W / 2 + 0.05, z0 + tiefe + 0.05); return b.fertig();
    },
    // Fusionsreaktor: Sockel, Druckbehälter mit leuchtenden Sichtringen, Kuppel, Leitungen
    reaktor({ radius = 2.2, hoehe = 7 }) {
        const b = new Bau(), r = radius, glut = eigen('reaktorglut', () => new THREE.MeshStandardMaterial({ color: 0x02060a, emissive: 0x67e8f9, emissiveIntensity: 2.8 }));
        b.zyl(r + 0.9, r + 1.1, 0.5, 0, 0.25, 0, 'dunkel', 40); b.zyl(r + 1.12, r + 1.12, 0.08, 0, 0.52, 0, 'warn', 40);
        b.zyl(r, r, hoehe - 1.6, 0, 0.5 + (hoehe - 1.6) / 2, 0, metallFarbe(0x8a9198), 40);
        for (let i = 0; i < 3; i++) { const y = 1.6 + i * (hoehe - 2.8) / 2; b.zyl(r + 0.04, r + 0.04, 0.35, 0, y, 0, glut, 40); b.zyl(r + 0.12, r + 0.12, 0.08, 0, y + 0.24, 0, 'dunkel', 40); b.zyl(r + 0.12, r + 0.12, 0.08, 0, y - 0.24, 0, 'dunkel', 40); }
        const kuppel = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(metallFarbe(0x8a9198))); kuppel.position.y = hoehe - 1.1; kuppel.castShadow = true; b.g.add(kuppel);
        b.zyl(0.35, 0.35, 1.4, 0, hoehe + 0.6, 0, 'dunkel', 16);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, px = Math.cos(a) * (r + 0.45), pz = Math.sin(a) * (r + 0.45);       // Kühlleitungen vom Sockel bis unter die Kuppel
            b.zyl(0.16, 0.16, hoehe - 1.4, px, 0.5 + (hoehe - 1.4) / 2, pz, metallFarbe(0x5b636c), 12); for (const y of [1.2, hoehe * 0.5, hoehe - 1.3]) b.zyl(0.21, 0.21, 0.14, px, y, pz, 'gelb', 12); }
        b.koll.push({ art: 'kreis', x: 0, z: 0, r: r + 1.15 }); return b.fertig();
    },
    // Akkuschrank an der Wand: Ladeleisten und kleiner Ladestand-Bildschirm
    batterieschrank({ breite = 2.4, hoehe = 2.4, tiefe = 0.8 }) {
        const b = new Bau(), led = eigen('ladeled', () => new THREE.MeshStandardMaterial({ color: 0, emissive: 0x22c55e, emissiveIntensity: 2.6 }));
        b.k(breite, hoehe, tiefe, 0, hoehe / 2, tiefe / 2, metallFarbe(0x3a4048), 0.04);
        for (let i = 0; i < 4; i++) { b.k(breite - 0.3, 0.04, 0.02, 0, 0.35 + i * 0.45, tiefe + 0.005, 'dunkel'); b.k(0.5, 0.06, 0.02, -breite / 2 + 0.45, 0.5 + i * 0.45, tiefe + 0.01, led); }
        b.schirm(0.8, 0.45, breite / 2 - 0.6, hoehe - 0.5, tiefe + 0.012, (g, w, h) => { g.fillStyle = '#04130a'; g.fillRect(0, 0, w, h); g.fillStyle = '#22c55e'; g.font = FONT(700, 44); g.fillText('AKKU', 14, 52); g.fillRect(14, 64, w - 28, 18); });
        b.k(breite + 0.04, 0.08, tiefe + 0.04, 0, 0.04, tiefe / 2, 'warn');
        b.box(-breite / 2 - 0.02, 0, breite / 2 + 0.02, tiefe + 0.05); return b.fertig();
    },
    // Wassertank des Recyclers: stehender Tank mit blauem Band, Anzeige und Leitung zur Wand
    wassertank({ radius = 1.4, hoehe = 4 }) {
        const b = new Bau(), r = radius, z = r + 0.25;
        b.zyl(r, r, hoehe - 0.6, 0, 0.3 + (hoehe - 0.6) / 2, z, 'weiss', 32); b.zyl(r + 0.03, r + 0.03, 0.4, 0, hoehe * 0.6, z, lackFarbe(0x2f6fb3), 32);
        const kuppel = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('weiss')); kuppel.position.set(0, hoehe - 0.3, z); kuppel.scale.y = 0.4; kuppel.castShadow = true; b.g.add(kuppel);
        b.zyl(r + 0.1, r + 0.15, 0.3, 0, 0.15, z, 'dunkel', 32);
        b.zyl(0.12, 0.12, z, 0, hoehe * 0.35, z / 2, 'metall', 10, [Math.PI / 2, 0, 0]); b.zyl(0.12, 0.12, z, 0, hoehe * 0.8, z / 2, 'metall', 10, [Math.PI / 2, 0, 0]);
        b.k(0.06, hoehe * 0.6, 0.06, r * 0.72, hoehe * 0.45, z + r * 0.72, eigen('pegel', () => new THREE.MeshStandardMaterial({ color: 0x0b2540, emissive: 0x38bdf8, emissiveIntensity: 1.6 })));
        b.koll.push({ art: 'kreis', x: 0, z, r: r + 0.2 }); return b.fertig();
    },
    // Schmelzofen (T2-5): Ofenblock mit glühender Öffnung, Trichter oben, Ausgabe mit fertigen Barren
    schmelzofen({ breite = 4.6, hoehe = 3.4, tiefe = 2.2 }) {
        const b = new Bau(), glut = eigen('ofenglut', () => new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 })), ofen = metallFarbe(0x4a4f56);
        b.k(breite, hoehe - 0.6, tiefe, 0, (hoehe - 0.6) / 2, tiefe / 2, ofen, 0.06); b.k(breite + 0.1, 0.25, tiefe + 0.1, 0, 0.12, tiefe / 2, 'dunkel');
        b.k(1.4, 0.7, 0.06, -0.6, 1.3, tiefe + 0.03, glut); b.k(1.7, 0.95, 0.1, -0.6, 1.3, tiefe + 0.02, 'dunkel'); b.k(1.8, 0.12, 0.14, -0.6, 1.84, tiefe + 0.04, 'warn');
        b.zyl(0.55, 0.25, 0.8, 1.2, hoehe - 0.2, tiefe / 2, 'metall', 16); b.zyl(0.18, 0.18, 0.9, -1.6, hoehe + 0.05, tiefe * 0.3, 'dunkel', 10);
        b.k(1.2, 0.5, 0.9, 1.35, 0.55, tiefe + 0.45, 'dunkel'); for (let i = 0; i < 3; i++) b.k(0.3, 0.12, 0.6, 1.0 + i * 0.35, 0.86, tiefe + 0.45, eigen('barren', () => new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 0.9, roughness: 0.3 })));
        b.schirm(0.7, 0.4, 1.3, 2.1, tiefe + 0.011, (g, w, h) => { g.fillStyle = '#140802'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9a3c'; g.font = FONT(700, 40); g.fillText('1.480 °C', 12, 52); g.fillRect(12, 64, (w - 24) * 0.7, 14); });
        b.box(-breite / 2 - 0.05, 0, breite / 2 + 0.05, tiefe + 0.95); return b.fertig();
    },
    // Kabinentür (geschlossen) mit Nummer, Namensschild und Statuslampe
    kabinentuer({ nummer = 'W-01', name = '', frei = false }) {
        const b = new Bau(); b.k(1.6, 2.6, 0.1, 0, 1.3, 0.05, 'rahmen'); b.k(1.3, 2.3, 0.06, 0, 1.15, 0.12, 'panzer', 0.02);
        b.k(1.3, 0.12, 0.02, 0, 0.3, 0.16, 'warn'); b.k(0.06, 0.5, 0.05, 0.45, 1.15, 0.17, 'dunkel');
        b.k(0.12, 0.12, 0.03, 0.62, 2.4, 0.12, frei ? 'gruen' : 'rot');
        b.schirm(0.6, 0.24, 0, 2.05, 0.16, (c, W, H) => { c.fillStyle = '#0d1520'; c.fillRect(0, 0, W, H); c.fillStyle = '#eaa81b'; c.font = FONT(700, H * 0.5); c.fillText(nummer, W * 0.06, H * 0.5); c.fillStyle = '#cbd5e1'; c.font = FONT(500, H * 0.32); c.fillText(name, W * 0.06, H * 0.88); });
        b.box(-0.8, 0, 0.8, 0.2); return b.fertig();
    },
    // Schiffsterminal (ASOP): Konsole mit großem Bildschirm; der Inhalt kommt aus js/tafeln.js (userData.asop)
    asop({ pad = 'C2' }) {
        // zwei Materialien mit Eckfarben (Gehäuse, Licht): so braucht ein Terminal nur drei Zeichenaufrufe
        const b = new Bau(), bau = eigen('asopBau', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, envMapIntensity: 0.6 })), licht = eigen('asopLicht', () => new THREE.MeshBasicMaterial({ vertexColors: true }));
        const koerper = [], leuchten = [], t = (farbe, hell, w, h, d, x, y, z, r = 0, kipp = 0) => {
            const g0 = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), g = (g0.index ? g0.toNonIndexed() : g0).rotateX(kipp).translate(x, y, z), c = new THREE.Color(farbe).multiplyScalar(hell || 1), n = g.attributes.position.count, a = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (hell ? leuchten : koerper).push(g); };
        const HELL = 0x8b949e, MITTEL = 0x46505b, DUNKEL = 0x20252b, TUERKIS = 0x2ee6c5, ORANGE = 0xffa22e;
        t(DUNKEL, 0, 1.9, 0.12, 0.5, 0, 0.06, 0.25); t(MITTEL, 0, 1.8, 0.72, 0.4, 0, 0.48, 0.2, 0.03); t(TUERKIS, 1.15, 1.5, 0.03, 0.02, 0, 0.62, 0.405);
        for (const s of [-1, 1]) { t(HELL, 0, 0.8, 0.3, 0.02, s * 0.43, 0.32, 0.405, 0.01); t(MITTEL, 0, 0.09, 2.36, 0.24, s * 0.99, 1.18, 0.14, 0.02); t(ORANGE, 1.1, 0.022, 1.1, 0.012, s * 0.99, 1.62, 0.266); }
        t(MITTEL, 0, 1.8, 0.06, 0.36, 0, 0.9, 0.32, 0.02, 0.35); t(DUNKEL, 0, 1.86, 1.24, 0.1, 0, 1.66, 0.12, 0.02); t(HELL, 0, 2.07, 0.1, 0.3, 0, 2.33, 0.16, 0.02); t(TUERKIS, 1.15, 1.7, 0.02, 0.05, 0, 2.275, 0.27);
        for (const [L, m] of [[koerper, bau], [leuchten, licht]]) { const o = new THREE.Mesh(mergeGeometries(L, false), m); o.castShadow = m === bau; o.receiveShadow = true; b.g.add(o); }
        const s = b.flaeche(1.76, 1.1, 0, 1.66, 0.172, 'dunkel'); s.userData.asop = pad; b.box(-1.04, 0, 1.04, 0.52); return b.fertig();
    },
    // Sitzbank aus Metall mit Polster
    bank({ breite = 2.4 }) { const b = new Bau(); b.k(breite, 0.08, 0.5, 0, 0.45, 0.3, 'polster', 0.03); b.k(breite, 0.5, 0.08, 0, 0.75, 0.08, 'polster', 0.03); for (const sx of [-1, 1]) b.k(0.08, 0.45, 0.45, sx * (breite / 2 - 0.15), 0.22, 0.3, 'rahmen'); b.box(-breite / 2, 0, breite / 2, 0.6); return b.fertig(); },
    // Pinnwand mit Zetteln
    pinnwand({ breite = 1.6, hoehe = 1.1 }) {
        const b = new Bau(); b.k(breite + 0.08, hoehe + 0.08, 0.04, 0, 1.6, 0.02, 'rahmen');
        b.schirm(breite, hoehe, 0, 1.6, 0.045, (c, W, H) => { c.fillStyle = '#8a6a44'; c.fillRect(0, 0, W, H); const z = [['SCHICHTPLAN', '#fde68a'], ['Robo-Öl-Abend Fr.', '#bae6fd'], ['Fund: 1 Goldbolzen', '#fecaca'], ['Ring dreht – Tür zu!', '#d9f99d'], ['Suche Kabine W-07', '#fbcfe8']];
            z.forEach(([t, col], i) => { const x = 10 + (i % 3) * W / 3, y = 10 + Math.floor(i / 3) * H / 2; c.save(); c.translate(x, y); c.rotate((i % 2 - 0.5) * 0.1); c.fillStyle = col; c.fillRect(0, 0, W / 3 - 20, H / 2 - 20); c.fillStyle = '#1f2937'; c.font = FONT(600, H * 0.07); c.fillText(t, 6, H * 0.1); c.restore(); }); });
        return b.fertig();
    },
};

export const MOEBEL = Object.keys(BAU);
export function moebel(id, opt = {}) { const f = BAU[id]; if (!f) throw new Error(`Möbel „${id}“ gibt es nicht`); const t = f(opt); t.objekt.name = 'moebel:' + id; t.objekt.userData.moebel = id; return t; }
