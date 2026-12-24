// Astro räumt auf – die Schiffe von Luxx (nach der Flottenübersicht „Luxx Schiffe – Entsorgung & Recycling“):
// Maße nach dem 3D-Bauplan: Kehrfix K1 12,9 × 8,2 × 4,1 m, Bergungsschlepper B1 28 × 18,5 × 7,8 m,
// Müllfrachter MF-40 56 × 16,4 × 11,2 m. Nase zeigt nach +Z, Unterkante auf y = 0.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, KLARLACK } from './gfx.js';
import { SCHIFF_PREIS, TANK_PREIS } from './wirtschaft.js';
import { ZELLE, schiffWerte, sauber } from './daten/bauteile.js';
import { ladeModell } from './kern/asset.js';
import { flaeche, werkstoff } from './kern/oberflaeche.js';
import { LACKE, lackVon } from './daten/lack.js';
import { LACKWAHL, lackieren, lackbar } from './lack.js';
import { eisenMaterialien } from './eisenlook.js';
import { GELENK_M5, DUESEN_M5 } from './daten/eisenhart.js';
import { GELENK_R40, PLAETZE_R40, DUESEN_R40 } from './daten/rammbock.js';

// Ausbaustufen je Schiff (bei Luxx): je zwei Stufen, Preis als Anteil am Schiffspreis
export const SCHIFF_AUSBAU = [
    { id: 'tank', name: 'Großer Tank', wirkung: '+50 % Treibstoff je Stufe', faktor: 0.5, preis: [0.08, 0.16] },
    { id: 'lader', name: 'Laderaum-Erweiterung', wirkung: '+50 % Laderaum je Stufe', faktor: 0.5, preis: [0.1, 0.2] },
    { id: 'duese', name: 'Turbo-Saugdüse', wirkung: '+40 % Saugleistung je Stufe', faktor: 0.4, preis: [0.1, 0.2] },
];
export const ausbauStufe = (st, schiff, art) => ((st.shipUp || {})[schiff] || {})[art] || 0;
export const SHIPS = [
    { id: 'k1', name: 'Kehrfix K1', sub: 'Compact Salvage', price: SCHIFF_PREIS.k1, cargo: 2500, speed: 70, rate: 160, range: 32, cone: 0.5, laser: 0, tank: 180, kollision: { laenge: 12.9, radius: 4.2 },
        specs: [['Maße', '12,9 × 8,2 × 4,1 m'], ['Besatzung', '1'], ['Laderaum', '2.500 Teile'], ['Saugdüse', '160 Teile/s'], ['Tempo', '70 m/s']],
        text: 'Kompakter Abfallsammler und Einsteiger-Flitzer. Vorne die Saugdüse mit Magnetring, unten der Laderaum – nie wieder mit dem Rucksack zurückfliegen.' },
    { id: 'b1', name: 'Bergungsschlepper B1', sub: 'Towing & Salvage', price: SCHIFF_PREIS.b1, cargo: 8000, speed: 60, rate: 260, range: 38, cone: 0.5, laser: 2500, laserRange: 90, tank: 240, kollision: { laenge: 28, radius: 9.3 },
        specs: [['Maße', '28 × 18,5 × 7,8 m'], ['Besatzung', '2–3'], ['Laderaum', '8.000 Teile'], ['Greifarme', '2, magnetisch'], ['Schneidlaser', '2.500 Schaden/s'], ['Tempo', '60 m/s']],
        text: 'Schwerer Bergungsschlepper mit verstärkter Brücke, Suchscheinwerfern, Schleppwinde und zwei Greifarmen. Zerlegt Wracks, bevor du „Rumms“ sagen kannst.' },
    { id: 'mf40', name: 'Müllfrachter MF-40', sub: 'Heavy Cargo', price: SCHIFF_PREIS.mf40, cargo: 120000, speed: 50, rate: 700, range: 55, cone: 0.62, laser: 0, tank: 360, kollision: { laenge: 56, radius: 8.4 },
        specs: [['Maße', '56 × 16,4 × 11,2 m'], ['Besatzung', '3–4'], ['Laderaum', '120.000 Teile'], ['Saugdüse', '700 Teile/s, breit'], ['Triebwerke', '4 Schwerlast'], ['Tempo', '50 m/s']],
        text: 'Das Arbeitstier für Massengut: Gittermast-Träger mit 24 Containern, Hilfskran, Andockkragen und vier Schwerlast-Triebwerken. Null Kompromisse.' },
    // Teil 12: Schiffe der Nordstern-Werft (Händler Biber, js/werft.js)
    { id: 'l3', haendler: 'biber', name: 'Libelle L3', sub: 'Kundschafter', price: SCHIFF_PREIS.l3, cargo: 6000, speed: 130, rate: 240, range: 36, cone: 0.52, laser: 0, tank: 260, scan: 400, goldsieb: 1.5, agi: 2.6, acc: 1.5, kollision: { laenge: 17, radius: 3.6 },
        specs: [['Maße', '17 × 17 × 5,3 m'], ['Besatzung', '1'], ['Laderaum', '6.000 Teile'], ['Saugring', '240 Teile/s, mit Goldsieb'], ['Scanner', 'Gold und Splitter bis 400 m'], ['Tempo', '130 m/s']],
        text: 'Der schnellste Kundschafter im Orbit. Vier Flügel voller Solarzellen, zwei Glasaugen mit freier Sicht und ein Scanner, der Goldbolzen und Sternsplitter auf 400 m findet. Das Goldsieb holt aus jedem Goldbolzen die Hälfte mehr heraus.' },
    // bergung = Werkzeuge vom Pilotensitz aus (js/bergung.js): Gelenke in Schiffskoordinaten, wie GELENK in werkstatt/skorpion.py; sitz und duese ebenso
    { id: 's8', haendler: 'biber', name: 'Skorpion S8', sub: 'Berger', price: SCHIFF_PREIS.s8, cargo: 40000, speed: 80, rate: 450, range: 48, cone: 0.55, laser: 8000, laserRange: 120, tank: 300, agi: 1.5, acc: 0.95, greif: 6, kollision: { laenge: 38, radius: 8 }, hoehe: 16, sichtbar: true,
        sitz: [0, 6.2, 8.3], duese: [0, 3.3, 12.4], bergung: { hand: [-6, 4.6, 17.4], bohrer: [6, 4.6, 17.35], muendung: [0, 14.0, -1.6], neig: 0.22 },
        specs: [['Maße', '38 × 19 × 16 m'], ['Laderaum', '40.000 Teile'], ['Saugdüse', '450 Teile/s'], ['Schneidlaser', '8.000 Schaden/s'], ['Harpune und Bohrer', 'vom Pilotensitz aus'], ['Tempo', '80 m/s']],
        text: 'Der Berger fürs Grobe. Im Schwanz sitzt die schwere Harpune, am linken Arm der Bohrer, in der Schere der Schneidlaser. Funksatelliten zerlegst du vom Pilotensitz aus, und aus kleinen Asteroiden bohrst du das Erz direkt in den Laderaum, ohne Strom aus dem Anzug. Innen warten Brücke, Werkstatt und Laderaum.' },
    // drohnen = Landeplätze der vier Schiffsdrohnen (wie PLATZ in werkstatt/wal.py), recycler = Gebühr der Anlage im Laderaum; beides läuft in js/walbord.js
    { id: 'w56', haendler: 'biber', name: 'Wal W56', sub: 'Flaggschiff', price: SCHIFF_PREIS.w56, cargo: 250000, speed: 65, rate: 1100, range: 75, cone: 0.7, laser: 0, tank: 480, agi: 0.8, acc: 0.6, kollision: { laenge: 56, radius: 9 }, hoehe: 18,
        sitz: [0, 10, 22.4], duese: [0, 5, 28.2], drohnen: [[10.1, 4.94, 4.74], [12.41, 4.44, 1.86], [-10.1, 4.94, 4.74], [-12.41, 4.44, 1.86]], recycler: 0.1,
        specs: [['Maße', '56 × 27 × 18 m'], ['Laderaum', '250.000 Teile, 500 Kisten'], ['Maul mit Barten', '1.100 Teile/s, sehr breit'], ['Schiffsdrohnen', '4, sammeln rund ums Schiff'], ['Recycler an Bord', 'verkauft unterwegs, 10 % Gebühr'], ['Tempo', '65 m/s']],
        text: 'Das Flaggschiff: ein Zuhause zum Mitnehmen. Das Maul schluckt ganze Wolken, vier Drohnen starten von den Flossen und sammeln um dich herum, und der Recycler an Bord verkauft die Ladung unterwegs. Innen warten Panoramadeck, Quartier, Drohnendeck, Laderaum und Maschinenraum.' },
    // Teil 13: Industrieschiffe von Eisenhart Industrie (Händler Amboss, js/raffinerie.js). bohrlaser = Werte für js/bohrlaser.js, Erklärung in js/daten/bohrlaser.js. erzscan = so weit durchleuchtet der Scanner an Bord Asteroiden
    { id: 'm5', haendler: 'eisenhart', name: 'Meißel M5', sub: 'Bergbauschiff', price: SCHIFF_PREIS.m5, cargo: 10000, speed: 55, rate: 200, range: 40, cone: 0.5, laser: 0, tank: 300, agi: 1.7, acc: 1, erzscan: 380, kollision: { laenge: 24, radius: 5 }, hoehe: 7.5, sichtbar: true,
        sitz: [1.55, 3.7, 6.15], duese: [1.55, 1.45, 8.3], bohrlaser: { gelenk: GELENK_M5, spitze: 7.3, dreh: [0.5, 0.1, 0.3], weite: 90, kraft: 1.15, tempo: 1.2, ausbeute: 2 },
        specs: [['Maße', '24 × 11,4 × 7,3 m'], ['Besatzung', '1'], ['Laderaum', '10.000 Teile, 20 Erzkisten'], ['Bohrlaser', 'regelbar, bis 90 m'], ['Erzscanner', 'bis 380 m'], ['Tempo', '55 m/s']],
        text: 'Der Einstieg in den Bergbau. Rechts neben der Kabine sitzt der Bohrlaser, die Leistung regelst du mit dem Mausrad. Triffst du den grünen Bereich, bricht die Ader sauber und gibt doppelt so viel Erz her wie mit dem Handbohrer. Drehst du zu weit auf, platzt sie. Das Saugmaul unter der Kabine holt die Brocken in die 20 Kisten im Heck.' },
    // tore, offen = Hälften des Rammkopfs (Objekt, Seite) und ihr Winkel; objekt = was sich im Modell zum Ziel dreht; plaetze = Lage der sichtbaren Erzkisten; dick = Stärke des Strahls
    { id: 'r40', haendler: 'eisenhart', name: 'Rammbock R40', sub: 'Schweres Bergbauschiff', price: SCHIFF_PREIS.r40, cargo: 60000, speed: 48, rate: 520, range: 55, cone: 0.62, laser: 0, tank: 420, agi: 0.95, acc: 0.65, erzscan: 600, kollision: { laenge: 39.7, radius: 7.6 }, hoehe: 12, sichtbar: true,
        sitz: [0, 8.75, 10.3], duese: [0, 4.2, 14.5], bohrlaser: { objekt: 'RAMMLASER', gelenk: GELENK_R40.laser, tore: GELENK_R40.tore, offen: GELENK_R40.offen, spitze: 5.6, dreh: [0.26, 0.26, 0.2], dick: 1.9, weite: 140, kraft: 1.5, tempo: 2.4, ausbeute: 4, kisten: 120, plaetze: PLAETZE_R40 },
        specs: [['Maße', '40 × 15,5 × 12 m'], ['Laderaum', '60.000 Teile, 120 Erzkisten'], ['Bohrlaser', 'schwer, bis 140 m'], ['Erzscanner', 'bis 600 m'], ['Innen', 'Brücke, Quartier, Arbeitsdeck, Laserraum'], ['Tempo', '48 m/s']],
        text: 'Der große Bruder vom Meißel. Vorn sitzt ein Rammkopf aus zwei gepanzerten Hälften. Zum Bohren schwenken sie auf und geben den schweren Laser frei, der doppelt so schnell arbeitet und viermal so viel Erz aus einer Ader holt wie der Handbohrer. Hinten stehen 120 Erzkisten links und rechts vom Kistengang, vorn oben hast du von der Brücke alles im Blick.' },
];
export const haendlerVon = id => (SHIPS.find(s => s.id === id) || {}).haendler || 'luxx';

let MAT = null;
const HAUT = { k1: ['rumpf', 0.3, 0], b1: ['rumpf-b1', 0.3, 0], mf40: ['rumpf-mf40', 0.25, 0], l3: ['rumpf', 0.3, 0], s8: ['rumpf', 0.3, 0], w56: ['rumpf', 0.3, 0], m5: ['rumpf', 0.3, 0], r40: ['rumpf', 0.3, 0], eigen: ['bauteil', 1, 0.5] };   // jedes Schiff hat seine eigene Außenhaut
const MATS = {};
function mats(art = 'k1') {
    if (MATS[art]) return MATS[art];
    const [hn, hr, ho] = HAUT[art] || HAUT.k1, basis = basisMats();
    return (MATS[art] = { ...basis, weiss: pbr(hn, { repeat: hr, offset: ho, ao: true, color: 0xe4e5e0, env: 1 }), grau: pbr(hn, { repeat: hr, offset: ho, ao: true, color: 0x7a8087, env: 1 }) });
}
function basisMats() {
    if (MAT) return MAT;
    const lack = (c, r = 2) => pbr('lack', { repeat: r, ao: true, color: c, env: 0.9, klarlack: [0.7, 0.18] }), haut = c => pbr('rumpf', { repeat: 0.3, ao: true, color: c, env: 1, klarlack: [0.35, 0.3] });   // T4-4: Klarlack
    MAT = {
        weiss: haut(0xe4e5e0), grau: haut(0x7a8087), gelb: lack(0xeaa81b), orange: lack(0xb34d22), blau: lack(0x1c3d5a),
        dunkel: pbr('metall', { repeat: 1, color: 0x2b2f35, env: 1 }), metall: pbr('metall', { repeat: 1, env: 1.2 }), warn: pbr('warn', { repeat: 1, env: 0.6 }),
        cOrange: pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }), cBlau: pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }), cGrau: pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }), cWeiss: pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 }),
        glas: new THREE.MeshStandardMaterial({ color: 0x0b1626, metalness: 0.9, roughness: 0.06, envMapIntensity: 2.2, emissive: 0x1a3550, emissiveIntensity: 0.35 }),
        duese: new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x7cc4ff, emissiveIntensity: 3 }),
        kern: new THREE.MeshStandardMaterial({ color: 0x020608, emissive: 0x67e8f9, emissiveIntensity: 2.2 }),
        licht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff4dd, emissiveIntensity: 5 }),
        gruen: new THREE.MeshStandardMaterial({ color: 0, emissive: 0x00ff66, emissiveIntensity: 3 }), laserL: new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff8a2a, emissiveIntensity: 4 }), schildL: new THREE.MeshStandardMaterial({ color: 0, emissive: 0xa78bfa, emissiveIntensity: 3.2 }),
        solar: new THREE.MeshStandardMaterial({ color: 0x14306e, metalness: 0.6, roughness: 0.25, emissive: 0x0a1a40, emissiveIntensity: 0.4 }),
        navR: new THREE.MeshStandardMaterial({ color: 0, emissive: 0xef4444, emissiveIntensity: 5 }), navG: new THREE.MeshStandardMaterial({ color: 0, emissive: 0x22c55e, emissiveIntensity: 5 }),
    };
    return MAT;
}
// Texturkoordinaten aus der Lage (Würfelprojektion, Kachel in Metern) – passt für alle Grundkörper
function projUV(g, tile = 2) {
    const p = g.attributes.position, n = g.attributes.normal; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        if (ax >= ay && ax >= az) u.setXY(i, Z / tile, Y / tile); else if (ay >= az) u.setXY(i, X / tile, Z / tile); else u.setXY(i, X / tile, Y / tile); }
    return g;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z);
class SB {
    constructor(art) { this.g = new THREE.Group(); this.parts = new Map(); this.M = mats(art); }
    // Teil hinzufügen (wird mit allen Teilen desselben Materials zusammengefasst)
    add(m, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
        geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(M4.compose(V(...p), Q.setFromEuler(E.set(...r)), V(...s))); projUV(geo);
        Object.keys(geo.attributes).forEach(a => { if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a); });
        if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(geo); return geo;
    }
    // eigenständiges Teil (leuchtende Düsen, Lichter)
    own(m, geo, p = [0, 0, 0], r = [0, 0, 0]) { const o = new THREE.Mesh(geo, this.M[m]); o.position.set(...p); o.rotation.set(...r); this.g.add(o); return o; }
    box(m, w, h, d, p, r, rad = 0.06) { return this.add(m, rad > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d), p, r); }
    cylZ(m, r1, r2, len, p, seg = 24, open = false) { return this.add(m, new THREE.CylinderGeometry(r2, r1, len, seg, 1, open), p, [Math.PI / 2, 0, 0]); }       // r1 hinten (-z), r2 vorne
    cylX(m, r, len, p, seg = 20) { return this.add(m, new THREE.CylinderGeometry(r, r, len, seg), p, [0, 0, Math.PI / 2]); }
    cylY(m, r, len, p, seg = 16) { return this.add(m, new THREE.CylinderGeometry(r, r, len, seg), p); }
    torusZ(m, R, t, p, seg = 40) { return this.add(m, new THREE.TorusGeometry(R, t, 8, seg), p); }
    // Stab zwischen zwei Punkten
    rod(m, a, b, r = 0.08, seg = 8) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); const geo = new THREE.CylinderGeometry(r, r, l, seg); geo.applyMatrix4(M4.compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return this.add(m, geo); }
    // Triebwerk: Gondel, Einlass mit Lüfterrad, Düse mit Glühen; zeigt nach -z
    engine(r, len, p, band = 'gelb') {
        const [x, y, z] = p, z0 = z - len / 2, z1 = z + len / 2;
        this.cylZ('grau', r * 0.95, r, len, p, 28);
        this.torusZ('dunkel', r, r * 0.12, [x, y, z1], 32); this.add('dunkel', new THREE.CircleGeometry(r * 0.9, 28), [x, y, z1 - 0.05]);
        this.cylZ('metall', r * 0.25, r * 0.3, r * 0.4, [x, y, z1 - 0.1], 12); for (let i = 0; i < 8; i++) this.box('metall', r * 0.08, r * 0.8, 0.05, [x + Math.cos(i * 0.785) * r * 0.45, y + Math.sin(i * 0.785) * r * 0.45, z1 - 0.12], [0, 0, i * 0.785 + 0.4], 0);
        this.torusZ(band, r * 1.01, r * 0.07, [x, y, z + len * 0.15], 32);
        this.add('dunkel', new THREE.LatheGeometry([new THREE.Vector2(r * 0.7, 0), new THREE.Vector2(r * 0.8, -r * 0.5), new THREE.Vector2(r * 0.9, -r * 0.9)], 28), [x, y, z0], [-Math.PI / 2, 0, 0]);
        this.own('duese', new THREE.CircleGeometry(r * 0.72, 28), [x, y, z0 - r * 0.15], [0, Math.PI, 0]);
    }
    nav(p, green) { this.own(green ? 'navG' : 'navR', new THREE.SphereGeometry(0.12, 8, 6), p); }
    done() {
        for (const [m, list] of this.parts) { const geo = mergeGeometries(list); geo.computeBoundingSphere(); const o = new THREE.Mesh(geo, this.M[m]); o.castShadow = o.receiveShadow = true; this.g.add(o); }
        this.g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        return this.g;
    }
}

// ---------- Kehrfix K1 (12,9 × 8,2 × 4,1 m): Hauptzylinder, zwei Triebwerksgondeln, Saugdüse (Kegelstumpf + Ring),
// Pyramiden-Kanzel, Frachtbehälter unten ----------
function k1() {
    const b = new SB('k1'), Y = 2.2;
    for (const s of [-1, 1]) { b.cylZ('dunkel', 0.08, 0.08, 5.4, [s * 1.1, 0.08, 0], 10); b.box('dunkel', 0.14, 0.16, 0.3, [s * 1.1, 0.1, 2.75]); for (const z of [-1.8, 1.6]) b.box('dunkel', 0.13, 0.7, 0.13, [s * 1.1, 0.42, z], [0, 0, -s * 0.12]); }
    // Frachtbehälter
    b.add('cOrange', new RoundedBoxGeometry(2.4, 1.0, 4.2, 2, 0.12), [0, 1.05, -0.2]); for (const z of [-2.3, 1.9]) b.box('dunkel', 2.55, 1.1, 0.16, [0, 1.05, z]);
    b.box('warn', 2.44, 0.18, 4.24, [0, 0.62, -0.2], [0, 0, 0], 0); for (const s of [-1, 1]) for (const z of [-1.3, 0.9]) b.box('gelb', 0.28, 0.45, 0.4, [s * 1.28, 1.35, z]);
    // Hauptzylinder mit Bändern, Bug und Heck
    b.cylZ('weiss', 1.25, 1.35, 9, [0, Y, 0.5], 28); for (const z of [-2.6, 0.6, 3.4]) b.torusZ('grau', 1.36, 0.06, [0, Y, z], 28);
    b.add('grau', new THREE.SphereGeometry(1.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), [0, Y, -4.0], [-Math.PI / 2, 0, 0], [1, 1, 0.5]);
    for (const s of [-1, 1]) { b.box('gelb', 0.05, 0.3, 4.2, [s * 1.33, Y + 0.35, 1.2], [0, 0, 0], 0); b.box('dunkel', 0.06, 0.7, 1.1, [s * 1.3, Y - 0.2, -1.6], [0, 0, 0], 0); }
    // Kanzel als gestreckte Pyramide
    b.add('glas', new THREE.CylinderGeometry(0.42, 1.0, 0.56, 4), [0, Y + 1.6, 2.4], [0, Math.PI / 4, 0], [1, 1, 2.4]);
    b.add('dunkel', new THREE.CylinderGeometry(0.45, 1.04, 0.08, 4), [0, Y + 1.31, 2.4], [0, Math.PI / 4, 0], [1, 1, 2.45]);
    // Saugdüse: Kegelstumpf mit Ring und Magnetklammern
    b.add('metall', new THREE.CylinderGeometry(1.2, 0.8, 1.4, 32, 1, true), [0, Y - 0.2, 5.65], [Math.PI / 2, 0, 0]);
    b.torusZ('dunkel', 1.22, 0.16, [0, Y - 0.2, 6.35], 40); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box('gelb', 0.26, 0.2, 0.45, [Math.cos(a) * 1.36, Y - 0.2 + Math.sin(a) * 1.36, 6.2], [0, 0, a], 0.04); }
    b.own('kern', new THREE.CircleGeometry(0.78, 28), [0, Y - 0.2, 5.0]); b.own('kern', new THREE.TorusGeometry(1.0, 0.04, 6, 40), [0, Y - 0.2, 6.3]);
    // Triebwerksgondeln an Auslegern
    for (const s of [-1, 1]) { b.box('grau', 2.2, 0.4, 1.8, [s * 2.2, Y + 0.1, -2.6], [0, 0, 0], 0.1); b.engine(0.85, 4.4, [s * 3.3, Y + 0.1, -3.2]); b.box('weiss', 1.4, 0.1, 1.1, [s * 3.3, Y + 0.95, -1.6], [0, 0, -s * 0.25], 0.03); }
    // Heckflossen
    for (const s of [-1, 1]) { const rz = -s * 0.35; b.box('weiss', 0.12, 0.95, 1.3, [s * 0.55, Y + 1.5, -3.3], [0.3, 0, rz], 0.04); b.box('orange', 0.14, 0.3, 0.8, [s * (0.55 + Math.sin(-rz) * 0.5), Y + 1.5 + Math.cos(rz) * 0.5, -3.45], [0.3, 0, rz], 0.03); }
    // Steuerdüsen, Lichter
    for (const s of [-1, 1]) { b.box('dunkel', 0.3, 0.3, 0.3, [s * 1.25, Y + 0.8, 4.4]); b.nav([s * 4.15, Y + 0.1, -1.6], s > 0); }
    b.own('licht', new THREE.CircleGeometry(0.15, 12), [0.75, Y + 0.6, 5.05]); b.own('licht', new THREE.CircleGeometry(0.15, 12), [-0.75, Y + 0.6, 5.05]);
    return b.done();
}

// ---------- Bergungsschlepper B1 (28 × 18,5 × 7,8 m): abgeschrägtes Zentral-Chassis, Brückenkabine, Doppeltriebwerke,
// Greifarme mit Gelenken, Schleppwinden ----------
function b1() {
    const b = new SB('b1');
    for (const [x, z] of [[-3.2, -6], [3.2, -6], [-3.2, 4], [3.2, 4]]) { b.box('dunkel', 0.45, 1.6, 0.45, [x, 0.9, z], [0, 0, x > 0 ? -0.2 : 0.2]); b.box('dunkel', 1.3, 0.2, 1.6, [x + Math.sign(x) * 0.2, 0.1, z]); }
    // Zentral-Chassis (abgeschrägt), Panzerplatten, Streifen
    const ch = new THREE.CylinderGeometry(3.4, 4.2, 15.5, 8, 1); ch.rotateY(Math.PI / 8); b.add('weiss', ch, [0, 4.1, -1.2], [Math.PI / 2, 0, 0], [1, 1, 0.72]);
    b.box('grau', 6.2, 0.45, 13, [0, 6.55, -1.5], [0, 0, 0], 0.12);
    for (const s of [-1, 1]) { for (const z of [-6.5, -1.5, 3.5]) b.box('grau', 0.3, 2.6, 4.4, [s * 4.0, 4.0, z], [0, 0, s * 0.12], 0.08); b.box('gelb', 0.12, 0.38, 14, [s * 3.75, 5.5, -1.2], [0, 0, s * 0.35], 0); b.box('warn', 0.1, 0.35, 5, [s * 4.15, 2.6, -6.5], [0, 0, 0], 0); }
    b.box('dunkel', 5.6, 1.1, 14, [0, 1.8, -1.2], [0, 0, 0], 0.2);
    // Brückenkabine (vorn abgeschrägt) mit Scheiben und Scheinwerfern
    b.box('weiss', 6.0, 3.6, 3.8, [0, 4.6, 8.3], [0, 0, 0], 0.4); b.box('grau', 5.8, 2.0, 0.7, [0, 5.4, 10.4], [-0.5, 0, 0], 0.12);
    [-1.9, 0, 1.9].forEach(x => { b.box('glas', 1.6, 1.05, 0.12, [x, 5.5, 10.6], [-0.5, 0, 0], 0.04); b.box('dunkel', 1.75, 0.12, 0.2, [x, 6.0, 10.4], [-0.5, 0, 0], 0); });
    b.box('gelb', 6.05, 0.3, 0.1, [0, 3.6, 10.22], [0, 0, 0], 0); b.cylY('dunkel', 0.5, 0.5, [0, 6.6, 8.3], 12);
    for (const s of [-1, 1]) { b.cylZ('dunkel', 0.45, 0.45, 0.6, [s * 2.4, 3.2, 10.4], 16); b.own('licht', new THREE.CircleGeometry(0.38, 16), [s * 2.4, 3.2, 10.72]); }
    // Greifarme: Schultergelenk, Ober- und Unterarm, Ellbogengelenk, Klaue
    for (const s of [-1, 1]) { const x = s * 2.5;
        b.cylX('dunkel', 0.55, 1.4, [x, 2.4, 9.8], 16); b.box('gelb', 0.75, 0.75, 4.2, [x, 1.9, 11.8], [0.25, 0, 0], 0.1); b.cylX('dunkel', 0.45, 1.1, [x, 1.35, 13.8], 16);
        b.box('gelb', 0.65, 0.65, 3.4, [x, 1.4, 15.5], [-0.2, 0, 0], 0.1); b.cylZ('dunkel', 0.5, 0.55, 0.6, [x, 1.75, 17.2], 16);
        for (let f = 0; f < 3; f++) { const a = f / 3 * Math.PI * 2 + 0.5; b.box('dunkel', 0.2, 0.2, 1.5, [x + Math.cos(a) * 0.42, 1.75 + Math.sin(a) * 0.42, 18.1], [-Math.sin(a) * 0.35, Math.cos(a) * 0.35, 0], 0.05); } }
    // Doppeltriebwerke an Auslegern (Gesamtbreite 18,5 m)
    for (const s of [-1, 1]) { b.box('grau', 3.6, 1.1, 3.4, [s * 5.3, 4.0, -7.0], [0, 0, 0], 0.15); b.rod('dunkel', [s * 3.8, 2.8, -5.8], [s * 6.8, 3.6, -6.2], 0.18); b.engine(1.75, 6.4, [s * 7.5, 4.0, -7.2]); }
    // Schleppwinden (Zylindergruppen) auf dem Rücken
    for (const x of [-1.6, 1.6]) { b.cylZ('gelb', 0.62, 0.62, 2.6, [x, 7.15, -5.5], 20); for (let i = 0; i < 4; i++) b.torusZ('dunkel', 0.64, 0.05, [x, 7.15, -6.6 + i * 0.72], 20); for (const z of [-7, -4]) b.box('dunkel', 0.3, 0.9, 0.3, [x, 6.75, z], [0, 0, 0], 0); }
    b.box('metall', 4.4, 0.2, 0.2, [0, 7.0, -8.2], [0, 0, 0], 0); b.rod('metall', [-2.2, 6.8, -8.2], [-2.2, 4, -10.5], 0.08); b.rod('metall', [2.2, 6.8, -8.2], [2.2, 4, -10.5], 0.08);
    // Wartungsgang, Leiter, Lichter
    for (const s of [-1, 1]) { b.box('metall', 0.08, 0.08, 10, [s * 3.3, 7.25, -1.5], [0, 0, 0], 0); for (let z = -6; z <= 3; z += 2.2) b.box('metall', 0.06, 0.55, 0.06, [s * 3.3, 6.98, z], [0, 0, 0], 0); }
    for (const s of [-1, 1]) b.box('metall', 0.08, 3.8, 0.08, [4.1, 2.0, 2.6 + s * 0.3], [0, 0, 0], 0); for (let y = 0.5; y < 3.9; y += 0.45) b.box('metall', 0.06, 0.06, 0.6, [4.1, y, 2.6], [0, 0, 0], 0);
    b.nav([-9.25, 4.0, -6], false); b.nav([9.25, 4.0, -6], true);
    return b.done();
}

// ---------- Müllfrachter MF-40 (56 × 16,4 × 11,2 m): Kommando-Sektion, Gittermast-Träger, 6 × 2 × 2 Container,
// Heck-Antriebs-Cluster (4 Zylinder), Docking-Knoten ----------
function mf40() {
    const b = new SB('mf40'), C = ['cBlau', 'cOrange', 'cGrau', 'cBlau', 'cGrau', 'cOrange'];
    for (const z of [-14, 0, 14]) for (const s of [-1, 1]) { b.box('dunkel', 0.5, 1.6, 0.5, [s * 3.4, 0.85, z], [0, 0, -s * 0.15]); b.box('dunkel', 1.4, 0.2, 1.8, [s * 3.6, 0.1, z]); }
    // Rückgrat unten, Container 6 × 2 × 2
    b.box('dunkel', 6.0, 0.8, 38, [0, 1.9, -0.5], [0, 0, 0], 0.1); for (const s of [-1, 1]) b.box('gelb', 0.25, 0.4, 38, [s * 3.0, 1.6, -0.5], [0, 0, 0], 0.05);
    let i = 0;
    for (let seg = 0; seg < 6; seg++) for (const s of [-1, 1]) for (const ly of [0, 1]) {
        const z = -16.25 + seg * 6.25, x = s * 1.4, y = 3.65 + ly * 2.7;
        b.add(C[(i++ + seg) % C.length], new THREE.BoxGeometry(2.7, 2.6, 5.9), [x, y, z]);
        for (const dx of [-1.3, 1.3]) for (const dz of [-2.9, 2.9]) b.box('dunkel', 0.12, 2.64, 0.12, [x + dx, y, z + dz], [0, 0, 0], 0);
    }
    // Gittermast-Träger oben (Fachwerk)
    const tY0 = 7.75, tY1 = 9.6;
    for (const s of [-1, 1]) for (const y of [tY0, tY1]) b.box('metall', 0.3, 0.3, 38, [s * 1.1, y, -0.5], [0, 0, 0], 0);
    for (let z = -19; z <= 18; z += 2.5) { for (const s of [-1, 1]) { b.box('metall', 0.2, tY1 - tY0, 0.2, [s * 1.1, (tY0 + tY1) / 2, z], [0, 0, 0], 0); if (z < 17.9) b.rod('metall', [s * 1.1, tY0, z], [s * 1.1, tY1, z + 2.5], 0.07); } b.box('metall', 2.4, 0.15, 0.15, [0, tY1, z], [0, 0, 0], 0); }
    // Kommando-Sektion (Bug)
    b.box('weiss', 7.6, 6.4, 7.0, [0, 4.6, 21.8], [0, 0, 0], 0.6); const nose = new THREE.CylinderGeometry(2.6, 3.8, 3.4, 8); nose.rotateY(Math.PI / 8); b.add('weiss', nose, [0, 4.1, 26.9], [Math.PI / 2, 0, 0], [1, 1, 0.7]);
    b.box('glas', 5.4, 0.9, 0.12, [0, 6.5, 25.4], [-0.55, 0, 0], 0.04); for (const s of [-1, 1]) b.box('glas', 0.1, 0.85, 2.4, [s * 3.82, 6.0, 22.6], [0, 0, 0], 0.03);
    for (const s of [-1, 1]) { b.box('gelb', 0.08, 0.45, 6.6, [s * 3.82, 3.6, 21.8], [0, 0, 0], 0); b.cylZ('dunkel', 0.4, 0.4, 0.5, [s * 2.0, 2.5, 28.4], 14); b.own('licht', new THREE.CircleGeometry(0.34, 14), [s * 2.0, 2.5, 28.67]); }
    b.box('warn', 7.65, 0.4, 0.1, [0, 1.9, 25.31], [0, 0, 0], 0);
    b.add('metall', new THREE.CylinderGeometry(1.8, 1.2, 1.4, 32, 1, true), [0, 2.0, 27.9], [Math.PI / 2, 0, 0]); b.torusZ('dunkel', 1.82, 0.16, [0, 2.0, 28.6], 40); b.own('kern', new THREE.CircleGeometry(1.15, 28), [0, 2.0, 27.25]);
    // Heck-Antriebs-Cluster
    b.box('grau', 9.0, 8.0, 5.0, [0, 5.4, -21.5], [0, 0, 0], 0.5);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { b.box('grau', 2.4, 1.4, 2.6, [sx * 4.9, 5.4 + sy * 2.1, -22.4], [0, 0, 0], 0.1); b.engine(1.7, 5.4, [sx * 6.5, 5.4 + sy * 2.1, -24.6]); }
    // Docking-Knoten, Seitentanks, Hilfskran
    for (const z of [-12, 12]) { b.cylY('dunkel', 1.2, 1.4, [0, 10.4, z], 20); b.add('gelb', new THREE.TorusGeometry(1.25, 0.14, 8, 28), [0, 11.1, z], [Math.PI / 2, 0, 0]); }
    for (const s of [-1, 1]) { b.cylX('dunkel', 1.0, 1.6, [s * 3.6, 9.0, 0], 18); b.add('gelb', new THREE.TorusGeometry(1.02, 0.1, 8, 18), [s * 4.45, 9.0, 0], [0, Math.PI / 2, 0]);
        b.add('weiss', new THREE.CapsuleGeometry(0.9, 9, 8, 18), [s * 3.9, 1.4, 6], [Math.PI / 2, 0, 0]); for (const z of [2, 6, 10]) b.torusZ('gelb', 0.92, 0.07, [s * 3.9, 1.4, z], 20); }
    b.cylY('gelb', 0.55, 1.2, [0, 10.2, 17.5]); b.box('gelb', 0.45, 0.45, 7, [0, 11.0, 20.4], [-0.25, 0, 0], 0.08); b.cylY('dunkel', 0.03, 2.5, [0, 10.0, 23.7], 6);
    b.nav([-8.2, 5.4, -22], false); b.nav([8.2, 5.4, -22], true); b.nav([0, 11.2, 0], false);
    return b.done();
}

// genau auf die Maße des Bauplans bringen (L × B × H)
const DIM = { k1: [12.9 / 12.0, 8.2 / 8.5, 4.1 / 4.4], b1: [28 / 29.5, 18.5 / 18.9, 1], mf40: [56 / 56.3, 16.4 / 16.8, 11.2 / 12.1] };
function codeSchiff(id) { const g = id === 'k1' ? k1() : id === 'mf40' || id === 'w56' ? mf40() : b1(), d = DIM[id === 'w56' ? 'mf40' : id] || DIM.b1; g.scale.set(d[1], d[2], d[0]); return g; }
// lack: nur bei Tierschiffen (js/daten/lack.js), sonst gilt der Lack aus dem Spielstand
export function buildShip(id, lack = lackVon(LACKWAHL.st, id)) {
    if (id === 'eigen') return eigenesModell(EIGEN.teile || []);
    const w = new THREE.Group(); w.userData.schiff = id; w.userData.lack = lack;           // userData: wird beim Bündeln der Räume nicht zusammengefasst (Modell wird später getauscht)
    const v = DATEI_SCHIFFE.includes(id) ? vorlage(id) : null;
    if (v) { w.add(v.clone()); w.userData.quelle = 'glb'; return lackieren(w, id, lack); }
    w.add(codeSchiff(id)); w.userData.quelle = 'code';
    if (DATEI_SCHIFFE.includes(id) && GLB[id] === undefined) WARTEND.push(w);
    return w;
}

// ---------- Teil 4 (T4-1): Schiffe aus der Modell-Werkstatt (.glb mit drei Detailstufen) ----------
// Solange die Datei lädt (oder wenn sie fehlt), steht das Code-Modell da; danach wird in allen gebauten Schiffen getauscht.
export const DATEI_SCHIFFE = ['k1', 'b1', 'mf40', 'l3', 's8', 'w56', 'm5', 'r40'];
const GLB = {}, WARTEND = [];
export const LOD_ABSTAND = [0, 45, 140];                              // ab diesen Metern die nächste Detailstufe (für 12,9 m Länge, wächst mit der Schiffslänge)
const MASSE_Z = { k1: 12.9, b1: 28, mf40: 56, l3: 17, s8: 38, w56: 56, m5: 24.1, r40: 39.7, vf2: 25 };
const LEUCHT = { duese: 3, kern: 2.2, licht: 5, rot: 5, gruen: 5, anzeige: 1.6, bernstein: 2.5, tuerkis: 2.2, raum: 1.5 };
// Teil 6: glatter Lack ohne Textur wie die Außenhaut der Station: Farbe, Rauheit, Metall, Klarlack
const GLATT = { haut_hell: [0x9ba3ab, 0.5, 0.2, 0.25], haut_mittel: [0x59636e, 0.48, 0.3, 0.2], haut_dunkel: [0x23292f, 0.45, 0.55, 0], haut_signal: [0xcf5f18, 0.45, 0.12, 0.3],
    container_hell: [0xb2bac1, 0.5, 0.15, 0.2], container_signal: [0xd9681c, 0.48, 0.1, 0.25], container_petrol: [0x1f7d86, 0.48, 0.15, 0.25], container_mittel: [0x6a7580, 0.5, 0.2, 0.2], haut_solar: [0x1f4aa8, 0.28, 0.35, 0.6],
    haut_braun: [0x7d4b2a, 0.5, 0.1, 0.1], zahn: [0xf3eedc, 0.3, 0, 0], blatt: [0x3c8f55, 0.75, 0, 0] };      // Teil 12: Biber und die Pflanzen in der Werft
export function glattLack(n, o = {}) { const [color, roughness, metalness, klarlack] = GLATT[n]; return flaeche(n, { color, roughness, metalness, klarlack, ...o }); }
const HAUT_MAT = { rumpf_weiss: 'weiss', rumpf_grau: 'grau', lack_gelb: 'gelb', lack_orange: 'orange', metall_dunkel: 'dunkel', metall_blank: 'metall', container_orange: 'cOrange', container_blau: 'cBlau', container_grau: 'cGrau', container_weiss: 'cWeiss', warn: 'warn' };
function vorlage(id) {
    if (GLB[id] === undefined && !GLB['laedt:' + id]) { GLB['laedt:' + id] = true;
        GLB['fertig:' + id] = ladeModell(id).then(m => { GLB[id] = m ? glbSchiff(id, m) : null;
            for (const w of WARTEND.splice(0)) { const sid = w.userData.schiff; if (GLB[sid] === undefined) WARTEND.push(w); if (!GLB[sid]) continue; w.clear(); w.add(GLB[sid].clone()); w.userData.quelle = 'glb'; lackieren(w, sid, w.userData.lack); } }); }
    return GLB[id] || null;
}
// wartet auf das Modell eines Schiffs: true, wenn es da ist, false ohne Datei
export const modellFertig = id => { vorlage(id); return GLB['fertig:' + id].then(() => !!GLB[id]); };
// Materialnamen aus der Werkstatt → Materialien des Spiels (auch für die Cockpits, js/cockpit.js)
// Blanke und dunkle Metallteile in Innenräumen: gebürstet, nicht ganz metallisch, damit sie im Lampenlicht nicht schwarz werden
const METALL_INNEN = { metall_blank: [0x9aa2a9, 0.34, 0.6], metall_dunkel: [0x3a4148, 0.45, 0.4] };
// Schiffe und Stationen mit gerippten Frachtcontainern: dort nur Gebrauchsspuren, Plattenfugen quer über den Rippen sähen aus wie Mauerwerk
const RIPPEN = new Set(['mf40', 'vf2', 'eigen', 'handel']);
export function spielMaterialien(g, id, innen = false) {
    const M = mats(id), cache = {};
    g.traverse(o => { if (!o.isMesh) return;
        o.material = [].concat(o.material).map(mt => { const n = mt.name || ''; if (cache[n]) return cache[n]; let neu = mt;
            if (innen && METALL_INNEN[n]) { const [color, roughness, metalness] = METALL_INNEN[n]; neu = flaeche(n, { color, roughness, metalness, env: 0.9, innen }); }
            else if (HAUT_MAT[n]) { neu = M[HAUT_MAT[n]].clone(); neu.vertexColors = true; }
            else if (GLATT[n]) neu = glattLack(n, { innen: innen || (RIPPEN.has(id) && n.startsWith('container_')) });
            else if (n.startsWith('leucht_')) { neu = mt.clone(); neu.vertexColors = false; neu.toneMapped = true; neu.emissiveIntensity = LEUCHT[n.slice(7)] ?? 2.5; neu.color.setHex(0x050505); }
            else if (n.startsWith('glas')) { neu = new THREE.MeshStandardMaterial({ name: n, color: 0x0b1626, metalness: 0.6, roughness: 0.05, envMapIntensity: 2.2, transparent: true, opacity: 0.42, depthWrite: false, emissive: 0x1a3550, emissiveIntensity: 0.25 }); }
            else if (werkstoff(n)) { neu = flaeche(n, { color: mt.color, roughness: mt.roughness, metalness: mt.metalness, env: 0.6, innen: innen || (RIPPEN.has(id) && n.startsWith('container_')) }); neu.side = mt.side; }
            else { neu = mt.clone(); neu.vertexColors = true; }
            return (cache[n] = neu); });
        if (o.material.length === 1) o.material = o.material[0];
        const glas = [].concat(o.material).some(mt => mt.transparent); o.castShadow = !glas; o.receiveShadow = true; });
}
// Material leuchtet mit seiner eigenen Farbe (Eckfarben = eingerechnetes Lampenlicht): Schleusenkammern sind so auch im Dunkeln beleuchtet
export function eigenLicht(m, k) { if (m.isFlaeche) { m.eigen = k; if (m.uEigen) m.uEigen.value = k; return; } m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'eigen' + k; m.needsUpdate = true; }
// Detailstufen zu einem THREE.LOD zusammenstecken, Materialien auf die Spiel-Texturen umstellen
function glbSchiff(id, g) {
    let l0 = null; g.traverse(o => { if (!l0 && /_LOD0$/.test(o.name)) l0 = o; });
    if (l0) { const par = l0.parent, lod = new THREE.LOD();
        const k = (MASSE_Z[id] || 12.9) / 12.9;          // größere Schiffe wechseln später
        [0, 1, 2].forEach(i => { const o = par.getObjectByName(l0.name.replace(/LOD0$/, 'LOD' + i)); if (o) { par.remove(o); lod.addLevel(o, LOD_ABSTAND[i] * k); } }); par.add(lod); }
    for (const i of [0, 1]) { const o = g.getObjectByName('KISTE_' + i); if (o) o.visible = false; }      // Muster der Erzkisten, aufgestellt werden sie in js/bohrlaser.js
    spielMaterialien(g, id); if (LACKE[id]) g.traverse(o => { if (o.isMesh && lackbar(o.material.name)) o.material.lack = true; }); const ka = g.getObjectByName('KAMMER'); if (haendlerVon(id) === 'eisenhart') eisenSchiff(g, ka); else if (ka) ka.traverse(o => { if (o.isMesh && o.material.vertexColors) eigenLicht(o.material, 0.85); });
    g.userData.quelle = 'glb'; if (id === 'vf2') g.position.y = -2.86; return g;          // Pelikan: Ursprung in der Mitte wie beim Code-Modell
}
// Schiffe von Eisenhart Industrie: eigene Oberflächen. Die Schleusenkammer leuchtet mit ihrem eingebackenen Licht und braucht deshalb eigene Materialien
function eisenSchiff(g, ka) {
    const par = ka && ka.parent; if (ka) { par.remove(ka); eisenMaterialien(ka, { kachel: 2, nah: 1, eigen: 0.85, innen: true }); }
    eisenMaterialien(g, { kachel: 2 }); if (ka) par.add(ka); g.traverse(o => { if (o.isMesh && o.material.name === 'leucht_glut') o.material.emissiveIntensity = 3.2; });
}
// Ein abgestelltes Schiff von Eisenhart zusätzlich mit den Lampen der Station beleuchten; die Schleusenkammer behält ihr eigenes Licht
export function eisenBeleuchten(g, licht, eigen = 0) { const ka = g.getObjectByName('KAMMER'), par = ka && ka.parent; if (ka) par.remove(ka); eisenMaterialien(g, { kachel: 2, eigen, licht }); if (ka) par.add(ka); }
// Austrittspunkte der Triebwerke im Modell [x, y, z, Radius]: hier sitzt der Strahl (strahlBauen)
export const DUESEN = { k1: [[-3.16, 2.1, -6.3, 0.42], [3.16, 2.1, -6.3, 0.42], [0, 2.22, -5.35, 0.36]], b1: [[-6.65, 2.72, -13.4, 0.72], [-6.65, 4.48, -13.4, 0.72], [6.65, 2.72, -13.4, 0.72], [6.65, 4.48, -13.4, 0.72]], mf40: [[-5.98, 3.05, -27.8, 1], [-5.98, 7.15, -27.8, 1], [5.98, 3.05, -27.8, 1], [5.98, 7.15, -27.8, 1]], l3: [[-2.62, 3.05, -3.5, 0.4], [2.62, 3.05, -3.5, 0.4]],
    s8: [[-7.9, 4.6, -16.4, 0.9], [7.9, 4.6, -16.4, 0.9], [-1.15, 4.1, -15.7, 0.62], [1.15, 4.1, -15.7, 0.62]],
    w56: [[0, 8.5, -25.6, 0.9], [-3.45, 8.85, -26.25, 0.8], [3.45, 8.85, -26.25, 0.8], [-6.48, 9.32, -27.4, 0.62], [6.48, 9.32, -27.4, 0.62]],
    m5: DUESEN_M5, r40: DUESEN_R40,
    vf2: [[-3.5, 1.69, 2.1, 0.46], [3.5, 1.69, 2.1, 0.46], [-3.5, 2.14, -8.3, 0.46], [3.5, 2.14, -8.3, 0.46]] };
DATEI_SCHIFFE.forEach(vorlage); vorlage('vf2');
// Strahl der Triebwerke aus Austrittspunkten [x, y, z, Radius]: je zwei Kegel (außen blau, innen hell), beim Gasgeben sichtbar (strahlSetzen)
export function strahlBauen(ziel, punkte) {
    const strahlen = [];
    for (const [x, y, z, r] of punkte || []) for (const [k, farbe] of [[1, 0x2f7fd0], [0.55, 0xa8dcff]]) {
        const g = new THREE.CylinderGeometry(r * k, r * k * 0.12, 1, 20, 6, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), c = new THREE.Color(farbe), P = g.attributes.position, F = new Float32Array(P.count * 3);
        for (let i = 0; i < P.count; i++) { const a = Math.pow(Math.max(0, 1 + P.getZ(i)), 1.8); F[i * 3] = c.r * a; F[i * 3 + 1] = c.g * a; F[i * 3 + 2] = c.b * a; }      // zum Ende hin dunkel = durchsichtig (additiv)
        g.setAttribute('color', new THREE.BufferAttribute(F, 3));
        const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); s.position.set(x, y, z); s.userData.strahl = r * 9 * k; s.castShadow = false; s.visible = false; ziel.add(s); strahlen.push(s); }
    return strahlen;
}
export function strahlSetzen(strahlen, schub) { const f = 0.94 + Math.random() * 0.12; for (const s of strahlen) { s.visible = schub > 0.1; s.material.opacity = Math.min(0.6, schub * 0.7); s.scale.z = s.userData.strahl * (0.15 + schub) * f; } }

// ---------- Versorgungsfrachter VF-2 „Pelikan“ (Teil 2, T2-2): 25 × 9 × 7 m, Bug nach +Z ----------
// Teil 6 (T6-4): kommt aus modelle/vf2.glb (werkstatt/pelikan.py). Fehlt die Datei, steht das alte Code-Modell da.
export function frachterModell() {
    const w = new THREE.Group(); w.userData = { schiff: 'vf2', laenge: 27, quelle: 'code' }; const v = vorlage('vf2');
    if (v) { w.add(v.clone()); w.userData.quelle = 'glb'; } else { w.add(codeFrachter()); if (GLB.vf2 === undefined) WARTEND.push(w); }
    return w;
}
// Ersatz aus Code: Kanzel vorn, Rückgrat mit 4 × 4 Frachtcontainern, gelbe Ladegestelle, Heckblock mit vier Triebwerken, Solarflügel
function codeFrachter() {
    const b = new SB('k1'), C = ['cOrange', 'cBlau', 'cGrau', 'cWeiss'];
    b.box('grau', 1.6, 1.6, 21, [0, 0, -0.5]);                                                   // Rückgrat
    for (let i = 0; i < 4; i++) { const z = -6.6 + i * 4.4;                                       // Container um das Rückgrat
        for (const [x, y] of [[-1.35, 1.3], [1.35, 1.3], [-1.35, -1.3], [1.35, -1.3]]) b.box(C[(i + (x > 0) + 2 * (y > 0)) % 4], 2.5, 2.5, 4.1, [x, y, z], undefined, 0.04);
        b.box('gelb', 5.8, 0.22, 0.3, [0, 2.75, z + 2.2]); b.box('gelb', 5.8, 0.22, 0.3, [0, -2.75, z + 2.2]); b.box('gelb', 0.22, 5.7, 0.3, [2.85, 0, z + 2.2]); b.box('gelb', 0.22, 5.7, 0.3, [-2.85, 0, z + 2.2]); }
    b.box('gelb', 5.8, 0.22, 0.3, [0, 2.75, -8.8]); b.box('gelb', 5.8, 0.22, 0.3, [0, -2.75, -8.8]);
    // Kanzel
    b.box('weiss', 4.6, 3.4, 4.2, [0, 0.4, 10.4], undefined, 0.35); b.box('weiss', 3.6, 2.2, 1.6, [0, 0.9, 13], [-0.25, 0, 0], 0.3);
    b.box('glas', 3.0, 0.9, 0.12, [0, 1.35, 13.75], [-0.55, 0, 0], 0.04); for (const s of [-1, 1]) b.box('glas', 0.12, 0.8, 1.6, [s * 2.31, 1.0, 11.4], undefined, 0.03);
    b.box('orange', 4.66, 0.22, 4.26, [0, -0.6, 10.4], undefined, 0.02); b.box('dunkel', 3.0, 0.7, 2.4, [0, -1.6, 10.2]);
    b.cylY('dunkel', 0.06, 1.6, [0.9, 2.9, 9.6]); b.add('dunkel', new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), [-0.9, 2.1, 9.4], [Math.PI, 0, 0]);
    // Heck mit vier Triebwerken
    b.box('dunkel', 5.4, 4.6, 2.6, [0, 0, -10.4], undefined, 0.2); b.box('warn', 5.5, 0.5, 0.2, [0, 1.8, -9.05]);
    for (const [x, y] of [[-1.35, 1.2], [1.35, 1.2], [-1.35, -1.2], [1.35, -1.2]]) b.engine(0.95, 2.6, [x, y, -12.6], 'gelb');
    // Solarflügel
    for (const s of [-1, 1]) { b.box('grau', 3.2, 0.2, 0.3, [s * 4.3, 0, -9.6]); b.box('solar', 5.2, 0.08, 2.2, [s * 8.4, 0, -9.6], undefined, 0); b.box('grau', 5.3, 0.1, 0.1, [s * 8.4, 0.05, -8.5]); b.box('grau', 5.3, 0.1, 0.1, [s * 8.4, 0.05, -10.7]); }
    b.nav([-2.35, 0.4, 11.5], false); b.nav([2.35, 0.4, 11.5], true); b.nav([-11, 0.1, -9.6], false); b.nav([11, 0.1, -9.6], true);
    for (const z of [12.2, -11.8]) b.own('licht', new THREE.CircleGeometry(0.25, 14), [0, -1.95, z], [Math.PI / 2, 0, 0]);
    return b.done();
}

// ---------- Eigenbau (Fahrplan Schritt 7): Schiffe aus festen Bauteilen ----------
// Raster: vorne −Z. Im Modell (wie bei den anderen Schiffen) zeigt der Bug nach +Z, darum Zelle (x, y, z) → (−x, y, −z) · ZELLE.
export const EIGEN = { def: null, teile: null };
export function setzeEigenesSchiff(bau) {
    if (!bau || !Array.isArray(bau.teile) || !bau.teile.length) { EIGEN.def = EIGEN.teile = null; delete SCHIFF_PREIS.eigen; delete TANK_PREIS.eigen; return null; }
    EIGEN.teile = sauber(bau.teile); EIGEN.def = schiffWerte(EIGEN.teile, bau.name || 'Eigenbau'); SCHIFF_PREIS.eigen = EIGEN.def.price; TANK_PREIS.eigen = EIGEN.def.tankPreis; return EIGEN.def;
}
export const schiffDef = id => id === 'eigen' ? EIGEN.def : SHIPS.find(s => s.id === id);
export const zelleZuModell = (x, y, z) => [-x * ZELLE, y * ZELLE, -z * ZELLE];
let KEIL = null;
function keilGeo() {
    if (KEIL) return KEIL; const h = ZELLE / 2 - 0.02, sh = new THREE.Shape([new THREE.Vector2(-h, -h), new THREE.Vector2(-h, h), new THREE.Vector2(h, -h * 0.55), new THREE.Vector2(h, -h)]);
    KEIL = new THREE.ExtrudeGeometry(sh, { depth: 2 * h, bevelEnabled: false }); KEIL.translate(0, 0, -h); KEIL.rotateY(-Math.PI / 2); KEIL.computeVertexNormals(); return KEIL;
}
// ein Bauteil in den Baukasten-Bauer legen (p = Zellmitte im Modell)
function bauteil(b, art, p, [gx, , gz]) {
    const [x, y, z] = p, h = ZELLE / 2 - 0.02;
    if (art === 'rumpf') { b.box('weiss', 2 * h, 2 * h, 2 * h, p, undefined, 0.12); b.box('grau', 2 * h + 0.02, 0.05, 0.05, [x, y + h * 0.55, z]); b.box('grau', 0.05, 2 * h + 0.02, 0.05, [x + h * 0.55, y, z + h]); }
    else if (art === 'keil') { b.add('weiss', keilGeo().clone(), p); b.box('orange', 2 * h + 0.02, 0.1, 0.1, [x, y - h * 0.55, z + h * 0.6]); }
    else if (art === 'cockpit') { b.box('weiss', 2 * h, 1.15, 2 * h, [x, y - 0.4, z], undefined, 0.15); b.box('orange', 2 * h + 0.03, 0.12, 2 * h + 0.03, [x, y + 0.1, z]);
        b.add('glas', new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), [x, y + 0.16, z + 0.08], undefined, [0.85, 0.72, 0.92]); b.torusZ('dunkel', 0.86, 0.05, [x, y + 0.18, z + 0.08]);
        b.nav([x - h - 0.02, y - 0.3, z], gx < 0); b.nav([x + h + 0.02, y - 0.3, z], gx >= 0); }
    else if (art === 'triebwerk') { b.box('dunkel', 1.7, 1.7, 0.4, [x, y, z + 0.78]); b.engine(0.72, 1.5, [x, y, z - 0.15]); }
    else if (art === 'tank') { b.cylZ('orange', 0.78, 0.78, 1.7, p, 28); for (const dz of [-0.55, 0.55]) b.torusZ('dunkel', 0.79, 0.07, [x, y, z + dz]); b.box('dunkel', 1.7, 0.3, 1.9, [x, y - 0.8, z]); b.cylZ('metall', 0.5, 0.5, 1.96, p, 20); }
    else if (art === 'container') b.box((gx + gz) % 2 ? 'cBlau' : 'cOrange', 2 * h, 2 * h, 2 * h, p, undefined, 0.04);
    else if (art === 'duese') { b.box('dunkel', 1.5, 1.5, 0.5, [x, y, z - 0.72]);
        b.add('metall', new THREE.LatheGeometry([new THREE.Vector2(0.45, 0), new THREE.Vector2(0.55, 0.5), new THREE.Vector2(0.82, 1.3), new THREE.Vector2(0.78, 1.35), new THREE.Vector2(0.5, 0.6)], 28), [x, y, z - 0.5], [Math.PI / 2, 0, 0]);
        b.own('gruen', new THREE.TorusGeometry(0.82, 0.05, 8, 32), [x, y, z + 0.86]); for (let i = 0; i < 4; i++) b.box('dunkel', 1.5, 0.04, 0.04, [x, y, z + 0.6], [0, 0, i * Math.PI / 4], 0); }
    else if (art === 'laser') { b.box('dunkel', 1.6, 0.7, 1.6, [x, y - 0.6, z]); b.box('grau', 1.1, 0.7, 1.2, [x, y + 0.05, z], undefined, 0.1); b.cylZ('dunkel', 0.13, 0.16, 1.3, [x, y + 0.1, z + 0.6], 14); b.own('laserL', new THREE.TorusGeometry(0.15, 0.04, 8, 16), [x, y + 0.1, z + 1.25]); b.box('orange', 1.12, 0.1, 1.22, [x, y + 0.42, z]); }
    else if (art === 'greifer') { b.cylY('dunkel', 0.4, 0.5, [x, y - 0.7, z - 0.3]); b.box('gelb', 0.3, 0.3, 1.3, [x, y - 0.3, z + 0.05], [-0.5, 0, 0]); b.box('gelb', 0.26, 0.26, 1.0, [x, y + 0.15, z + 0.6], [0.3, 0, 0]);
        for (const s of [-1, 1]) b.box('dunkel', 0.1, 0.5, 0.35, [x + s * 0.2, y + 0.05, z + 1.0], [0, s * 0.4, 0], 0.02); }
    else if (art === 'solar') { b.box('grau', 0.25, 0.25, 2 * h, [x, y, z]); b.box('solar', 2 * h, 0.06, 1.6, [x, y + 0.16, z], undefined, 0); b.box('grau', 2 * h + 0.02, 0.08, 0.06, [x, y + 0.16, z + 0.8]); b.box('grau', 2 * h + 0.02, 0.08, 0.06, [x, y + 0.16, z - 0.8]); }
    else if (art === 'schild') { b.box('dunkel', 1.7, 0.6, 1.7, [x, y - 0.65, z]); b.cylY('grau', 0.55, 0.5, [x, y - 0.1, z]);
        b.add('weiss', new THREE.SphereGeometry(0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), [x, y + 0.15, z]); b.own('schildL', new THREE.TorusGeometry(0.62, 0.05, 8, 28), [x, y + 0.15, z], [Math.PI / 2, 0, 0]);
        for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box('orange', 0.18, 0.5, 0.18, [x + dx, y - 0.2, z + dz], undefined, 0.03); }
    else if (art === 'licht') { b.box('grau', 1.0, 0.6, 0.7, [x, y - 0.3, z + 0.5], undefined, 0.08); b.own('licht', new THREE.CircleGeometry(0.22, 18), [x - 0.22, y - 0.3, z + 0.86]); b.own('licht', new THREE.CircleGeometry(0.22, 18), [x + 0.22, y - 0.3, z + 0.86]); b.box('dunkel', 0.4, 0.7, 0.4, [x, y - 0.75, z + 0.3]); }
}
// Teil 6 (T6-4): dieselben Bauteile aus der Modell-Werkstatt (modelle/bauteile.glb, werkstatt/bauteile.py), je Teil drei Detailstufen.
// Geladen wird erst, wenn ein Eigenbau oder die Werkstatt gebraucht wird; bis dahin (oder ohne Datei) stehen die Teile aus Code da.
let BT, BT_LAEDT = null;                                               // { mats: {Name: Material}, teile: {Name: [Stufe → [[Material, Geometrie], …]]} }
const EIGEN_WARTEND = [];
export function bauteileBereit() {
    return BT_LAEDT || (BT_LAEDT = ladeModell('bauteile').then(g => {
        if (g) { const b = { mats: {}, teile: {} }; spielMaterialien(g, 'eigen'); g.updateMatrixWorld(true);
            g.traverse(o => { if (!o.isMesh) return; let k = o; while (k && !/_LOD\d$/.test(k.name)) k = k.parent; if (!k) return;
                const [, name, stufe] = k.name.match(/^(.*)_LOD(\d)$/), l = b.teile[name] || (b.teile[name] = [[], [], []]), geo = o.geometry; if (!o.matrixWorld.equals(new THREE.Matrix4())) geo.applyMatrix4(o.matrixWorld);
                for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) geo.deleteAttribute(a);
                b.mats[o.material.name] = o.material; l[+stufe].push([o.material.name, geo]); });
            BT = b; } else BT = null;
        for (const [w, teile] of EIGEN_WARTEND.splice(0)) if (BT) { w.clear(); w.add(eigenAusDatei(teile, w.userData.versatz)); w.userData.quelle = 'glb'; }
        return !!BT;
    }));
}
const teilName = (art, x, z) => art === 'container' && (x + z) % 2 ? 'container2' : art;                 // Container im Wechsel orange und petrol
const VOLL = new Set(['rumpf', 'container']);                           // füllen ihre Zelle ganz aus: was ein Nachbar ihnen zuwendet, sieht niemand
function ohneVerdeckte(geo, p, frei) {
    const P = geo.attributes.position, I = geo.index.array, neu = [], c = [0, 0, 0];
    for (let i = 0; i < I.length; i += 3) { let weg = false;
        for (let a = 0; a < 3 && !weg; a++) { for (let e = 0; e < 3; e++) c[e] = P.array[I[i + e] * 3 + a] - p[a]; weg = (frei[a * 2] && Math.max(...c) < -0.9) || (frei[a * 2 + 1] && Math.min(...c) > 0.9); }
        if (!weg) neu.push(I[i], I[i + 1], I[i + 2]); }
    geo.setIndex(neu); return geo;
}
function eigenAusDatei(teile, versatz) {
    const lod = new THREE.LOD(), karte = new Map(teile.map(t => [`${t[1]},${t[2]},${t[3]}`, t[0]])), voll = (x, y, z) => VOLL.has(karte.get(`${x},${y},${z}`)), laenge = teile.length ? (Math.max(...teile.map(t => t[3])) - Math.min(...teile.map(t => t[3])) + 1) * ZELLE : ZELLE;
    for (let s = 0; s < 3; s++) { const je = new Map(), g = new THREE.Group();
        for (const [art, x, y, z, r] of teile) { const p = zelleZuModell(x, y, z), M = new THREE.Matrix4().makeRotationY((r || 0) * Math.PI / 2).setPosition(...p), nb = [voll(x + 1, y, z), voll(x - 1, y, z), voll(x, y - 1, z), voll(x, y + 1, z), voll(x, y, z + 1), voll(x, y, z - 1)];   // Nachbarn in −x, +x, −y, +y, −z, +z des Modells
            for (const [m, geo] of BT.teile[teilName(art, x, z)][s]) { let n = geo.clone().applyMatrix4(M); if (nb.some(Boolean)) n = ohneVerdeckte(n, p, nb); if (!n.index.count) continue; if (!je.has(m)) je.set(m, []); je.get(m).push(n); } }
        for (const [m, l] of je) g.add(teilNetz(mergeGeometries(l), BT.mats[m])); lod.addLevel(g, LOD_ABSTAND[s] * Math.max(1, laenge / 12.9)); }
    lod.position.set(...versatz); return lod;
}
function teilNetz(geo, mat) { const o = new THREE.Mesh(geo, mat); o.castShadow = !mat.transparent; o.receiveShadow = true; return o; }
// ganzes Schiff (Teile je Material zusammengefasst – schnell im Flug), mittig (x/z) und auf dem Boden (y), damit Kollision, Hangar und Kamera passen
export function eigenesModell(teile) {
    const w = new THREE.Group(), xs = teile.map(t => t[1]), ys = teile.map(t => t[2]), zs = teile.map(t => t[3]), mitte = a => a.length ? (Math.min(...a) + Math.max(...a)) / 2 : 0;
    const v = [mitte(xs) * ZELLE, ZELLE / 2 - (ys.length ? Math.min(...ys) : 0) * ZELLE, mitte(zs) * ZELLE];
    w.userData = { eigen: true, versatz: v, quelle: BT ? 'glb' : 'code', duesen: teile.filter(t => t[0] === 'triebwerk').map(t => { const p = zelleZuModell(t[1], t[2], t[3]); return [p[0] + v[0], p[1] + v[1], p[2] + v[2] - 0.75, 0.5]; }) };
    if (BT) { w.add(eigenAusDatei(teile, v)); return w; }
    const b = new SB('eigen'); teile.forEach(([art, x, y, z, r]) => { if (!r) bauteil(b, art, zelleZuModell(x, y, z), [x, y, z]); }); const g = b.done(); w.add(g);
    teile.forEach(t => { if (t[4]) g.add(teilModell(...t)); }); g.position.set(...v);   // gedrehte Teile einzeln
    if (BT === undefined && teile.length) { EIGEN_WARTEND.push([w, teile.map(t => t.slice())]); bauteileBereit(); }
    return w;
}
// einzelnes Teil (für die Werkstatt: lässt sich anklicken und entfernen)
export function teilModell(art, x, y, z, r = 0) {
    let g; if (BT) { g = new THREE.Group(); for (const [m, geo] of BT.teile[teilName(art, x, z)][0]) g.add(teilNetz(geo, BT.mats[m])); } else { const b = new SB('eigen'); bauteil(b, art, [0, 0, 0], [x, y, z]); g = b.done(); }
    g.position.set(...zelleZuModell(x, y, z)); g.rotation.y = (r || 0) * Math.PI / 2; g.userData = { art, zelle: [x, y, z], r: r || 0 }; return g;
}
