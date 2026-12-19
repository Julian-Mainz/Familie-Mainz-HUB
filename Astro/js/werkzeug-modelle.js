// Astro räumt auf – die sechs Werkzeuge als Modelle, nach den Konzeptbildern 13 bis 16 (Maße und Farben aus Bild 16).
// Alle Modelle in Metern, Mündung zeigt nach −Z, Griff am Ursprung. userData.tip = Mündung (dahin fliegen die Teile).
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr } from './gfx.js';

export const FARBE = { gruen: 0x00ff66, rost: 0xb34d22, weiss: 0xd8dad3, gelb: 0xeaa81b, blau: 0x1c3d5a, rahmen: 0x212529, cyan: 0x2affc8 };

// Warnstreifen gelb-schwarz (einmal als Bild erzeugt)
let STREIFEN = null;
function streifen() {
    if (STREIFEN) return STREIFEN;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#e8b21c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#16181b';
    for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 + 64, 64); x.lineTo(i + 64, 64); x.closePath(); x.fill(); }
    STREIFEN = new THREE.CanvasTexture(c); STREIFEN.colorSpace = THREE.SRGBColorSpace; STREIFEN.wrapS = STREIFEN.wrapT = THREE.RepeatWrapping; return STREIFEN;
}
function schild(text, w = 256, h = 64, fg = '#f4efe6', bg = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = fg; x.font = `700 ${Math.round(h * 0.52)}px "Barlow Condensed", "Arial Narrow", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

let MATS = null;
export function mats() {
    if (MATS) return MATS;
    const leucht = (c, i = 3) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: i, roughness: 0.4 });
    MATS = {
        dunkel: pbr('metall', { repeat: 0.4, color: 0x30353c, env: 1 }),          // eloxiertes Dunkelmetall
        titan: pbr('metall', { repeat: 0.4, color: 0xc4c8cd, env: 1.3 }),          // gebürstetes Titan
        weiss: pbr('werkzeug', { repeat: 1.5, color: FARBE.weiss, env: 0.7 }),        // Industrieweiß / Verbundkunststoff
        rost: pbr('werkzeug', { repeat: 1.5, color: FARBE.rost, env: 0.6 }),          // rost-oranger Tank
        gelb: pbr('werkzeug', { repeat: 1.5, color: FARBE.gelb, env: 0.6 }),          // gelbe Schutzbügel
        blau: pbr('werkzeug', { repeat: 1.5, color: FARBE.blau, env: 0.6 }),          // dunkelblaue Enddeckel
        rahmen: pbr('werkzeug', { repeat: 1.5, color: FARBE.rahmen, env: 0.5 }),      // dunkelgrauer Rahmen
        kupfer: pbr('metall', { repeat: 0.4, color: 0xc77a3e, env: 1.2 }),
        gummi: pbr('gummi', { repeat: 3, env: 0.3 }),
        streifen: new THREE.MeshStandardMaterial({ map: streifen(), roughness: 0.55, metalness: 0.1 }),
        gitter: new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, metalness: 0.8 }),
        glas: new THREE.MeshStandardMaterial({ color: 0x0b1418, roughness: 0.15, metalness: 0.3 }),
        gruen: leucht(FARBE.gruen, 3.2), cyan: leucht(FARBE.cyan, 3.6), gelbLampe: leucht(0xffb21c, 3), rot: leucht(0xff2a2a, 2.6), orangeStrahl: leucht(0xff8a2a, 4),
        netz: new THREE.MeshBasicMaterial({ color: 0x00c853, wireframe: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
        netzHauch: new THREE.MeshBasicMaterial({ color: FARBE.gruen, transparent: true, opacity: 0.1, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
    return MATS;
}
function baukasten(g) {
    return (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
}
const ZR = [Math.PI / 2, 0, 0];   // Zylinder entlang Z
const XR = [0, 0, Math.PI / 2];   // Zylinder entlang X
const box = (w, h, l, r = 0.008) => new RoundedBoxGeometry(w, h, l, 2, Math.min(r, w / 2.1, h / 2.1, l / 2.1));
const zyl = (r, l, s = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, l, s);

// 1 – Kescher: teleskopischer Magnet-Fangkescher (1,8 m, ausgezogen 3,5 m)
export function kescher() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    // Gehäuse mit Griffbügel und zwei Akkus
    a(box(0.08, 0.11, 0.3, 0.015), M.weiss, [0, 0.045, -0.02]);
    a(new THREE.PlaneGeometry(0.06, 0.13), M.streifen, [0, 0.1015, -0.06], [-Math.PI / 2, 0, 0]);
    a(box(0.05, 0.012, 0.03), M.gruen, [0, 0.103, 0.06]);
    a(box(0.086, 0.03, 0.06), M.dunkel, [0, 0.045, -0.19]);
    a(box(0.04, 0.13, 0.05, 0.012), M.gummi, [0, -0.06, 0.06], [-0.25, 0, 0]);
    a(box(0.02, 0.02, 0.2), M.dunkel, [0, -0.13, 0.15]);
    a(box(0.02, 0.18, 0.02), M.dunkel, [0, -0.04, 0.24]);
    a(box(0.024, 0.06, 0.08, 0.01), M.gummi, [0, 0.06, 0.2]);
    for (const s of [-1, 1]) { a(box(0.034, 0.1, 0.06, 0.008), M.rahmen, [s * 0.022, -0.04, -0.1]); a(box(0.026, 0.02, 0.003), M.gelb, [s * 0.022, -0.02, -0.132]); }
    g.userData.led = a(new THREE.SphereGeometry(0.007, 8, 6), M.gruen.clone(), [0.041, 0.07, 0.02]);
    // Teleskop-Schaft mit Klemmen und Warnstreifen
    a(zyl(0.017, 0.62), M.dunkel, [0, 0.045, -0.52], ZR);
    a(zyl(0.013, 0.56), M.titan, [0, 0.045, -1.1], ZR);
    for (const z of [-0.24, -0.82, -1.36]) a(zyl(0.026, 0.05), M.weiss, [0, 0.045, z], ZR);
    a(zyl(0.0185, 0.14), M.streifen, [0, 0.045, -0.45], ZR).material = M.streifen;
    a(zyl(0.0145, 0.12), M.streifen, [0, 0.045, -1.05], ZR);
    a(box(0.05, 0.04, 0.08), M.weiss, [0, 0.045, -1.42]);
    // Achteckiger Rahmen mit grünem Energiegitter
    const kopf = new THREE.Group(); kopf.position.set(0, 0.07, -1.7); kopf.rotation.x = -1.2; g.add(kopf); const k = baukasten(kopf);
    const ring = k(new THREE.TorusGeometry(0.25, 0.02, 6, 8), M.dunkel); ring.rotation.z = Math.PI / 8;
    k(new THREE.TorusGeometry(0.235, 0.006, 6, 8), M.gruen).rotation.z = Math.PI / 8;
    for (let i = 0; i < 8; i++) { const w = i / 8 * Math.PI * 2; k(box(0.05, 0.035, 0.05), M.weiss, [Math.cos(w) * 0.25, Math.sin(w) * 0.25, 0], [0, 0, w]); }
    const beutel = new THREE.LatheGeometry([new THREE.Vector2(0.235, 0), new THREE.Vector2(0.22, -0.07), new THREE.Vector2(0.16, -0.15), new THREE.Vector2(0.05, -0.19), new THREE.Vector2(0, -0.195)].map(v => new THREE.Vector2(v.x, v.y)), 8);
    k(beutel, M.netz, [0, 0, 0], [-Math.PI / 2, Math.PI / 8, 0]); k(beutel, M.netzHauch, [0, 0, 0], [-Math.PI / 2, Math.PI / 8, 0]);
    g.userData.tip = new THREE.Vector3(0, 0.07, -1.72); g.userData.kopf = kopf;
    return g;
}

// 2 – Saugi 3000: schwerer tragbarer Vakuum-Sauger (1,10 m, Düse Ø 0,32 m)
export function saugi() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    // Düse mit Schutzgitter und grünen Markierungen
    const duese = new THREE.LatheGeometry([new THREE.Vector2(0.085, 0), new THREE.Vector2(0.09, 0.08), new THREE.Vector2(0.12, 0.2), new THREE.Vector2(0.16, 0.3), new THREE.Vector2(0.155, 0.31), new THREE.Vector2(0.11, 0.2)], 32);
    a(duese, M.titan, [0, 0, -0.58], [-Math.PI / 2, 0, 0]);
    a(new THREE.TorusGeometry(0.158, 0.01, 8, 40), M.dunkel, [0, 0, -0.885]);
    for (const r of [0.05, 0.095, 0.135]) a(new THREE.TorusGeometry(r, 0.005, 6, 32), M.gitter, [0, 0, -0.82]);
    for (let i = 0; i < 4; i++) a(box(0.29, 0.008, 0.008), M.gitter, [0, 0, -0.82], [0, 0, i * Math.PI / 4]);
    a(new THREE.CircleGeometry(0.03, 16), M.gitter, [0, 0, -0.819], [0, Math.PI, 0]);
    g.userData.duese = [-1, 1].map(s => a(box(0.02, 0.06, 0.03), M.gruen.clone(), [s * 0.158, 0, -0.86]));
    a(zyl(0.1, 0.08), M.streifen, [0, 0, -0.53], ZR);
    a(zyl(0.108, 0.04), M.dunkel, [0, 0, -0.475], ZR);
    // Rost-oranger Schrotttank mit Bändern, Fenster und Aufschrift
    a(zyl(0.13, 0.4, 32), M.rost, [0, 0, -0.26], ZR);
    for (const z of [-0.42, -0.1]) a(new THREE.TorusGeometry(0.132, 0.012, 8, 36), M.dunkel, [0, 0, z]);
    a(box(0.012, 0.07, 0.12), M.glas, [0.128, 0.03, -0.27]);
    const lbl = a(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshStandardMaterial({ map: schild('SAUGI 3000'), transparent: true, roughness: 0.7 }), [0, 0.1, -0.26], [-Math.PI / 2 + 0.75, 0, 0]); lbl.position.set(0.0, 0.098, -0.26); lbl.rotation.set(-0.86, 0, 0);
    a(zyl(0.112, 0.05), M.dunkel, [0, 0, -0.04], ZR);
    // Weißes Gehäuse mit Lüfter, Statuslampen, Tragegriff und Pistolengriff
    a(box(0.25, 0.25, 0.24, 0.025), M.weiss, [0, 0.0, 0.1]);
    a(zyl(0.07, 0.012, 24), M.gitter, [0.126, 0, 0.1], XR);
    for (let i = 0; i < 6; i++) a(box(0.004, 0.012, 0.12), M.dunkel, [0.133, 0, 0.1], [i * Math.PI / 6, 0, 0]);
    a(new THREE.TorusGeometry(0.07, 0.008, 8, 28), M.dunkel, [0.13, 0, 0.1], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 4; i++) a(box(0.004, 0.012, 0.15), M.dunkel, [-0.126, -0.06 + i * 0.04, 0.1]);
    g.userData.lampen = [-0.07, 0.07].map(x => a(new THREE.SphereGeometry(0.014, 10, 8), M.gelbLampe.clone(), [x, 0.128, 0.0]));
    a(box(0.03, 0.03, 0.42), M.dunkel, [0, 0.21, -0.14]);
    for (const z of [-0.32, 0.04]) a(box(0.03, 0.09, 0.03), M.dunkel, [0, 0.16, z]);
    a(box(0.04, 0.045, 0.2, 0.015), M.gummi, [0, 0.215, -0.12]);
    a(box(0.04, 0.14, 0.05, 0.012), M.gummi, [0, -0.15, 0.2], [-0.3, 0, 0]);
    a(box(0.02, 0.02, 0.12), M.dunkel, [0, -0.21, 0.14]);
    g.userData.tip = new THREE.Vector3(0, 0, -0.9);
    return g;
}

// 3 – Traktorstrahl: Zwei-Hand-Gravitationsprojektor (0,85 m)
export function traktor() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    // Mündung mit leuchtenden Traktorfeld-Spulen im Käfig
    a(zyl(0.085, 0.03, 28), M.dunkel, [0, 0, -0.73], ZR);
    a(new THREE.TorusGeometry(0.075, 0.012, 10, 32), M.titan, [0, 0, -0.745]);
    g.userData.kern = a(new THREE.SphereGeometry(0.035, 16, 12), M.cyan.clone(), [0, 0, -0.71]);
    g.userData.spulen = [];
    for (let i = 0; i < 4; i++) g.userData.spulen.push(a(new THREE.TorusGeometry(0.066, 0.011, 10, 32), M.cyan.clone(), [0, 0, -0.68 + i * 0.045]));
    a(zyl(0.05, 0.22, 20), M.gitter, [0, 0, -0.6], ZR);
    for (let i = 0; i < 4; i++) { const w = i / 4 * Math.PI * 2 + Math.PI / 4; a(box(0.018, 0.018, 0.24), M.titan, [Math.cos(w) * 0.085, Math.sin(w) * 0.085, -0.6]); }
    for (const z of [-0.71, -0.49]) a(new THREE.TorusGeometry(0.088, 0.014, 8, 32), M.titan, [0, 0, z]);
    // Körper aus Titan mit Warnfeld, gelbem Schutzbügel-Käfig und Kühlrippen
    a(box(0.13, 0.13, 0.2, 0.02), M.titan, [0, 0, -0.37]);
    a(new THREE.PlaneGeometry(0.08, 0.06), M.streifen, [0.0651, 0.01, -0.39], [0, Math.PI / 2, 0]);
    a(box(0.12, 0.12, 0.18, 0.02), M.weiss, [0, 0, -0.17]);
    for (const z of [-0.26, -0.08]) { a(box(0.17, 0.018, 0.018), M.gelb, [0, 0.09, z]); a(box(0.17, 0.018, 0.018), M.gelb, [0, -0.09, z]); for (const s of [-1, 1]) a(box(0.018, 0.18, 0.018), M.gelb, [s * 0.085, 0, z]); }
    a(box(0.13, 0.018, 0.2), M.gelb, [0, 0.11, -0.17]);
    for (let i = 0; i < 6; i++) a(box(0.1, 0.012, 0.012), M.kupfer, [0, 0.1, -0.24 + i * 0.028]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) a(box(0.012, 0.08, 0.014), M.dunkel, [s * 0.066, 0, -0.23 + i * 0.03]);
    // Energiezelle, Pistolengriff, Frontgriff, offener Schaft
    a(zyl(0.032, 0.16, 16), M.dunkel, [0, -0.1, -0.22], ZR); a(zyl(0.034, 0.03, 16), M.gelb, [0, -0.1, -0.22], ZR);
    a(box(0.04, 0.13, 0.05, 0.012), M.gummi, [0, -0.12, -0.03], [-0.3, 0, 0]);
    a(box(0.02, 0.15, 0.02), M.dunkel, [0, 0.13, -0.47], [0.4, 0, 0]); a(box(0.08, 0.025, 0.025, 0.01), M.gummi, [0.0, 0.2, -0.5]);
    a(box(0.03, 0.03, 0.26), M.rahmen, [0, 0.04, 0.12]); a(box(0.03, 0.03, 0.22), M.rahmen, [0, -0.06, 0.14]); a(box(0.03, 0.15, 0.05), M.gummi, [0, -0.01, 0.26]);
    g.userData.tip = new THREE.Vector3(0, 0, -0.76);
    return g;
}

// 4 – Netzgranate: Zylinder-Magnet-Fanggranate (0,22 m, Ø 0,10 m). Achse entlang X.
export function granate() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    a(zyl(0.05, 0.16, 28), M.weiss, [0, 0, 0], XR);
    a(zyl(0.0505, 0.04, 28), M.streifen, [-0.035, 0, 0], XR);
    g.userData.ring = a(zyl(0.052, 0.014, 28), M.gruen.clone(), [0.0, 0, 0], XR);
    for (let i = 0; i < 4; i++) a(zyl(0.0515, 0.006, 24), M.dunkel, [0.025 + i * 0.012, 0, 0], XR);
    for (const s of [-1, 1]) {
        a(zyl(0.052, 0.03, 28), M.blau, [s * 0.095, 0, 0], XR);
        a(new THREE.TorusGeometry(0.03, 0.006, 8, 24), M.gruen, [s * 0.111, 0, 0], [0, Math.PI / 2, 0]);
        a(zyl(0.016, 0.01, 16), M.titan, [s * 0.112, 0, 0], XR);
        for (let i = 0; i < 4; i++) { const w = i / 4 * Math.PI * 2; a(box(0.02, 0.016, 0.016), M.blau, [s * 0.1, Math.cos(w) * 0.05, Math.sin(w) * 0.05]); }
    }
    a(new THREE.TorusGeometry(0.014, 0.003, 6, 16), M.titan, [-0.02, 0.064, 0], [0, 0, 0]);
    g.userData.led = a(new THREE.SphereGeometry(0.005, 8, 6), M.gruen.clone(), [0.02, 0.051, 0]);
    g.userData.tip = new THREE.Vector3(0, 0, 0);
    return g;
}

// 5 – Schneidlaser: schwere Laserlanze (1,10 m)
export function schneidlaser() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    // Weiße Laufverkleidung mit Fokussierlinse und grünem Plasmakern
    for (const s of [-1, 1]) a(box(0.045, 0.11, 0.34, 0.012), M.weiss, [s * 0.042, 0.03, -0.66]);
    a(box(0.13, 0.03, 0.06), M.gelb, [0, 0.07, -0.78]);
    a(zyl(0.032, 0.36, 20), M.rahmen, [0, 0.03, -0.64], ZR);
    a(zyl(0.04, 0.03, 20), M.dunkel, [0, 0.03, -0.835], ZR);
    g.userData.linse = a(new THREE.CircleGeometry(0.028, 20), M.gruen.clone(), [0, 0.03, -0.851], [0, Math.PI, 0]);
    g.userData.plasma = a(zyl(0.012, 0.22, 10), M.gruen.clone(), [0, 0.03, -0.62], ZR);
    // Dunkler Rahmen mit Anzeigen, Kühltanks, Tragegriff
    a(box(0.09, 0.13, 0.42, 0.014), M.rahmen, [0, 0.01, -0.28]);
    a(box(0.002, 0.04, 0.08), M.gruen, [0.0461, 0.04, -0.34]); a(box(0.05, 0.002, 0.05), M.gruen, [0, 0.0761, -0.18]);
    a(zyl(0.04, 0.26, 20), M.rost, [0.07, 0.03, -0.3], ZR); for (const z of [-0.42, -0.18]) a(new THREE.TorusGeometry(0.041, 0.006, 6, 20), M.dunkel, [0.07, 0.03, z]);
    a(zyl(0.04, 0.26, 20), M.rost, [-0.07, 0.03, -0.3], ZR); for (const z of [-0.42, -0.18]) a(new THREE.TorusGeometry(0.041, 0.006, 6, 20), M.dunkel, [-0.07, 0.03, z]);
    a(zyl(0.045, 0.16, 20), M.rost, [0, -0.12, -0.34]); a(zyl(0.046, 0.02, 20), M.dunkel, [0, -0.05, -0.34]);
    a(box(0.025, 0.025, 0.3), M.rahmen, [0, 0.15, -0.3]); for (const z of [-0.43, -0.16]) a(box(0.025, 0.07, 0.025), M.rahmen, [0, 0.11, z]);
    // Pistolengriff und offener Schaft
    a(box(0.04, 0.14, 0.05, 0.012), M.gummi, [0, -0.1, -0.05], [-0.3, 0, 0]);
    a(box(0.03, 0.03, 0.3), M.rahmen, [0, 0.04, 0.12]); a(box(0.03, 0.03, 0.24), M.rahmen, [0, -0.07, 0.15], [-0.15, 0, 0]); a(box(0.035, 0.16, 0.05), M.gummi, [0, -0.02, 0.27]);
    g.userData.tip = new THREE.Vector3(0, 0.03, -0.86);
    return g;
}

// 6 – Sprengladung: magnetische Sprengkapsel (0,35 × 0,25 × 0,18 m)
export function sprengladung() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    a(box(0.24, 0.13, 0.2, 0.012), M.rahmen, [0, 0.02, 0]);
    for (const s of [-1, 1]) {
        a(box(0.06, 0.17, 0.25, 0.015), M.weiss, [s * 0.145, 0.03, 0]);
        a(new THREE.PlaneGeometry(0.04, 0.12), M.streifen, [s * 0.145, 0.03, 0.1255]);
        a(new THREE.PlaneGeometry(0.04, 0.12), M.streifen, [s * 0.145, 0.03, -0.1255], [0, Math.PI, 0]);
        a(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), M.dunkel, [s * 0.145, 0.115, 0], [0, Math.PI / 2, 0]);
        for (const z of [-0.08, 0.08]) a(box(0.07, 0.015, 0.07, 0.006), M.gitter, [s * 0.13, -0.06, z]);
    }
    for (const y of [-0.01, 0.04]) a(zyl(0.012, 0.22, 12), M.titan, [0, y, 0.105], XR);
    a(box(0.22, 0.03, 0.03), M.gelb, [0, 0.02, -0.1]);
    a(box(0.1, 0.004, 0.06), M.gitter, [0, 0.087, 0.02]);
    g.userData.anzeige = a(new THREE.PlaneGeometry(0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: schild('03.0', 128, 64, '#ff3030', '#1a0505'), emissiveIntensity: 1.6 }), [-0.015, 0.0895, 0.02], [-Math.PI / 2, 0, 0]);
    g.userData.leds = [0, 1, 2].map(i => a(new THREE.SphereGeometry(0.007, 8, 6), M.gruen.clone(), [0.03, 0.09, 0.0 + i * 0.018]));
    g.userData.tip = new THREE.Vector3(0, 0, -0.15);
    return g;
}

// 7 – Reparaturgerät (Teil 2): Schweißbrenner mit Drahtvorschub, cyanfarbene Düse (0,8 m)
export function reparaturgeraet() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g), cyan = new THREE.MeshStandardMaterial({ color: 0x041218, emissive: 0x22d3ee, emissiveIntensity: 2.6 });
    a(box(0.1, 0.12, 0.3, 0.02), M.weiss, [0, 0.02, -0.24]); a(box(0.102, 0.03, 0.2), M.gelb, [0, 0.07, -0.26]);
    a(zyl(0.05, 0.2, 20), M.rahmen, [0, 0.02, -0.48], ZR); a(zyl(0.032, 0.14, 16), M.titan, [0, 0.02, -0.64], ZR); a(zyl(0.02, 0.06, 12), M.dunkel, [0, 0.02, -0.73], ZR);
    for (const z of [-0.42, -0.54]) a(new THREE.TorusGeometry(0.052, 0.007, 6, 20), M.dunkel, [0, 0.02, z]);
    g.userData.linse = a(new THREE.CircleGeometry(0.018, 16), cyan, [0, 0.02, -0.761], [0, Math.PI, 0]);
    a(zyl(0.035, 0.2, 16), M.rost, [0.075, -0.01, -0.22], ZR); a(box(0.002, 0.04, 0.09), cyan, [-0.0511, 0.04, -0.2]);
    a(box(0.04, 0.14, 0.05, 0.012), M.gummi, [0, -0.1, -0.06], [-0.3, 0, 0]); a(box(0.035, 0.12, 0.05), M.gummi, [0, -0.02, 0.06]);
    g.userData.tip = new THREE.Vector3(0, 0.02, -0.77);
    return g;
}

// Harpune (Teil 2, T2-6): Rohr mit eingelegtem Speer, Seiltrommel an der Seite, Druckgasflasche unten
export function harpunenSpeer() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    a(zyl(0.011, 0.5, 10), M.titan, [0, 0, -0.25], ZR);
    a(new THREE.ConeGeometry(0.028, 0.1, 12), M.dunkel, [0, 0, -0.55], [-Math.PI / 2, 0, 0]);
    for (let k = 0; k < 3; k++) { const w = k * Math.PI * 2 / 3; a(box(0.006, 0.05, 0.004), M.dunkel, [Math.cos(w) * 0.022, Math.sin(w) * 0.022, -0.47], [0.5 * Math.sin(w), -0.5 * Math.cos(w), w]); }
    a(new THREE.TorusGeometry(0.014, 0.004, 6, 12), M.gelb, [0, 0, -0.02]);
    return g;
}
export function harpune() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    a(zyl(0.042, 0.56, 22), M.rahmen, [0, 0.03, -0.5], ZR); a(zyl(0.05, 0.05, 22), M.gelb, [0, 0.03, -0.77], ZR);
    a(zyl(0.03, 0.02, 16), M.dunkel, [0, 0.03, -0.8], ZR);
    const speer = harpunenSpeer(); speer.position.set(0, 0.03, -0.3); g.add(speer); g.userData.speer = speer;
    a(box(0.012, 0.02, 0.3), M.weiss, [0, 0.085, -0.5]); a(box(0.02, 0.04, 0.02), M.gelb, [0, 0.1, -0.7]);
    // Seiltrommel rechts
    a(zyl(0.06, 0.07, 24), M.weiss, [0.085, 0.0, -0.32], [0, 0, Math.PI / 2]);
    a(zyl(0.048, 0.075, 24), M.kupfer, [0.085, 0.0, -0.32], [0, 0, Math.PI / 2]);
    for (const x of [0.048, 0.122]) a(new THREE.TorusGeometry(0.06, 0.006, 6, 24), M.dunkel, [x, 0, -0.32], [0, Math.PI / 2, 0]);
    a(box(0.05, 0.015, 0.03), M.rahmen, [0.125, -0.05, -0.32]);
    // Druckgasflasche unter dem Rohr
    a(zyl(0.032, 0.22, 18), M.rost, [0, -0.07, -0.46], ZR); a(zyl(0.033, 0.015, 18), M.dunkel, [0, -0.07, -0.36], ZR);
    a(box(0.002, 0.03, 0.07), M.gruen, [-0.0431, 0.04, -0.36]);
    // Griff und Schaft
    a(box(0.04, 0.14, 0.05, 0.012), M.gummi, [0, -0.1, -0.08], [-0.3, 0, 0]);
    a(box(0.08, 0.1, 0.22, 0.014), M.rahmen, [0, 0.02, -0.16]);
    a(box(0.035, 0.12, 0.05), M.gummi, [0, -0.02, 0.06]);
    g.userData.tip = new THREE.Vector3(0, 0.03, -0.82);
    return g;
}

// Bohrer (Teil 2, T2-8): Motorgehäuse mit Kühlrippen, Bohrfutter, Spiralbohrer mit Hartmetallspitze (dreht sich beim Bohren)
export function bohrer() {
    const M = mats(), g = new THREE.Group(), a = baukasten(g);
    a(box(0.1, 0.12, 0.26, 0.02), M.gelb, [0, 0.02, -0.22]); for (let k = 0; k < 5; k++) a(box(0.104, 0.124, 0.012), M.dunkel, [0, 0.02, -0.14 - k * 0.035]);
    a(zyl(0.045, 0.08, 20), M.rahmen, [0, 0.02, -0.38], ZR); a(zyl(0.032, 0.05, 16), M.titan, [0, 0.02, -0.44], ZR);
    const kopf = new THREE.Group(); kopf.position.set(0, 0.02, -0.47); g.add(kopf); const k = baukasten(kopf);
    k(zyl(0.014, 0.34, 10), M.titan, [0, 0, -0.17], ZR);
    for (let i = 0; i < 9; i++) k(box(0.05, 0.008, 0.03), M.dunkel, [0, 0, -0.04 - i * 0.034], [0, 0, i * 0.7]);
    k(new THREE.ConeGeometry(0.022, 0.06, 10), M.gelb, [0, 0, -0.37], [-Math.PI / 2, 0, 0]);
    a(box(0.04, 0.15, 0.05, 0.012), M.gummi, [0, -0.1, -0.12], [-0.25, 0, 0]); a(box(0.035, 0.03, 0.02), M.rot || M.gelb, [0, -0.035, -0.1]);
    a(box(0.07, 0.03, 0.12), M.rahmen, [0, 0.1, -0.24]); a(box(0.02, 0.02, 0.02), M.gruen, [0.03, 0.12, -0.2]);
    g.userData.kopf = kopf; g.userData.tip = new THREE.Vector3(0, 0.02, -0.86);
    return g;
}

export const BAU = { net: kescher, vac: saugi, beam: traktor, nade: granate, laser: schneidlaser, charge: sprengladung, rep: reparaturgeraet, harp: harpune, bohr: bohrer };
