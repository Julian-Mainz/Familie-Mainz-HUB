// Astro räumt auf – der Look von Depot-01 innen (Teil 5): Gänge mit geknickten Wänden, Rahmen alle 4 m, offenen Leitungen, Lichtleisten und Kennfarbe je Strebe,
// Portale um die Türen, dazu eine flache Verkleidung für Räume mit normaler Wand (Treppenhaus).
// Räume mit stil.look = 'depot' werden hier gebaut (aus deko.js aufgerufen). Je Raum nur wenige Körper: Farben stecken in den Eckfarben.
// Ein Gang wird immer entlang +u gebaut (y oben, q quer: +1 und −1 sind die beiden Wände) und am Ende in die Station gedreht.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { pbr } from './gfx.js';
import { RAEUME, TUEREN, weltBox } from './daten/raeume.js';

export const DEPOT = id => !!RAEUME[id] && RAEUME[id].stil.look === 'depot';
export const istGang = id => /^gang[A-D]$/.test(id);
export const TIEFE = 0.62;                                             // so weit reicht die Verkleidung im Gang höchstens in Bodennähe herein (Kollision)
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Farbe [r, g, b] linear; leucht: mal Stärke (über 1 = glüht)
const farbe = (c, k = 1) => { const f = new THREE.Color(c); return [f.r * k, f.g * k, f.b * k]; };
const F = { hell: ['platte', farbe(0xa3abb4)], hell2: ['platte', farbe(0x8b949e)], mittel: ['platte', farbe(0x46505b)], orange: ['platte', farbe(0xc8611a)],
    dunkel: ['metall', farbe(0x1d2229)], rahmen: ['metall', farbe(0x3b444f)], rohr: ['metall', farbe(0x8b95a0)], gummi: ['gummi', farbe(0x59616b)], gitter: ['gitter', farbe(0x6b747f)],
    polster: ['stoff', farbe(0xc58a64)], polster2: ['stoff', farbe(0x9fb0c2)], teppich: ['stoff', farbe(0x6d7c8c)],
    weiss: ['licht', farbe(0xdfeaff, 4.2)], warm: ['licht', farbe(0xffc890, 3.0)], lampe: ['licht', farbe(0xff8a2a, 3)] };
let MAT = null;
const materialien = () => MAT || (MAT = {
    platte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, envMapIntensity: 0.6 }),
    metall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.7, envMapIntensity: 0.9 }),
    gummi: Object.assign(pbr('gummi', { env: 0.5 }), { vertexColors: true }), gitter: Object.assign(pbr('gitter', { env: 0.8 }), { vertexColors: true }),
    stoff: Object.assign(pbr('stoff', { repeat: 3, env: 0.4 }), { vertexColors: true }), licht: new THREE.MeshBasicMaterial({ vertexColors: true }) });

// Platte: Rückseite bei z = 0, Vorderseite bei z = d mit Fase b
function platte(w, h, d, b) {
    const X = w / 2, Y = h / 2; b = Math.min(b, X * 0.9, Y * 0.9); const x = X - b, y = Y - b, e = Math.max(0, d - b * 0.8), r = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], f = [[-x, -y], [x, -y], [x, y], [-x, y]], P = [];
    const q = (a, c, g, i) => P.push(...a, ...c, ...g, ...a, ...g, ...i); q(...f.map(p => [...p, d]));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q([...r[i], e], [...r[j], e], [...f[j], d], [...f[i], d]); if (e > 0.004) q([...r[i], 0], [...r[j], 0], [...r[j], e], [...r[i], e]); }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
}
const kasten = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rohr = (r, l, x, y, z) => new THREE.CylinderGeometry(r, r, l, 10, 1, true).rotateZ(Math.PI / 2).translate(x, y, z);

// sammelt Teile je Material, Farbe in den Ecken, Texturkoordinaten in Metern (Würfelprojektion)
class Sammler {
    constructor(akzent, warm = false) { this.m = {}; this.warm = warm; this.akz = ['licht', farbe(akzent, 2.6)]; this.lack = ['platte', farbe(akzent, 0.75)]; }
    add(art, g, M = null) {
        if (this.warm && art === 'weiss') art = 'warm';                        // Wohnbereiche: warmes Licht
        const [mat, c] = art === 'akzent' ? this.akz : art === 'kenn' ? this.lack : F[art], rund = !!g.index && g.type === 'CylinderGeometry';
        g = g.index ? g.toNonIndexed() : g; if (M) g.applyMatrix4(M); if (!rund) g.computeVertexNormals();
        const P = g.attributes.position, N = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { const t = i - i % 3, nx = Math.abs(N.getX(t)), ny = Math.abs(N.getY(t)), nz = Math.abs(N.getZ(t)), x = P.getX(i), y = P.getY(i), z = P.getZ(i), [u, v] = nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y];
            uv[i * 2] = u; uv[i * 2 + 1] = v; col.set(c, i * 3); }
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); (this.m[mat] = this.m[mat] || []).push(g);
    }
    koerper(M = null) { const G = new THREE.Group(), mats = materialien();
        for (const [k, L] of Object.entries(this.m)) { const g = mergeGeometries(L, false); if (M) g.applyMatrix4(M); g.computeBoundingSphere(); g.computeBoundingBox(); const o = new THREE.Mesh(g, mats[k]); o.receiveShadow = k !== 'licht'; o.name = 'depot-' + k; G.add(o); }
        return G; }
}
// feste Zufallsfolge je Raum, damit die Station bei jedem Start gleich aussieht
const folge = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Platte auf eine Schräge zwischen (y0, q0) und (y1, q1) legen, Vorderseite zur Gangmitte; vor = Abstand vor der Schräge
function schraeg(s, u, y0, q0, y1, q1, vor = 0) {
    const hoch = V(0, y1 - y0, s * (q1 - q0)).normalize(), vorn = V(0, 0, -s); vorn.addScaledVector(hoch, -vorn.dot(hoch)).normalize(); const quer = V(0, 0, 0).crossVectors(hoch, vorn);
    return new THREE.Matrix4().makeBasis(quer, hoch, vorn).setPosition(u + vorn.x * vor, (y0 + y1) / 2 + vorn.y * vor, s * (q0 + q1) / 2 + vorn.z * vor);
}
const lang = (y0, q0, y1, q1) => Math.hypot(y1 - y0, q1 - q0);
const UNTEN = [0.12, 2.4, 1.15, 2.72], OBEN = [1.3, 2.72, 3.05, 2.2];    // Wandschrägen (halbe Gangbreite 3 m, Wand bei 2,85)
const aufOben = y => OBEN[1] + (y - OBEN[0]) / (OBEN[2] - OBEN[0]) * (OBEN[3] - OBEN[1]);
const RIPPE = [[0, 2.26], [1.22, 2.56], [3.12, 2.02], [4.3, 1.5]];

function rippe(K, s, u, breit = 0.56) {
    for (let i = 0; i < 3; i++) { const p = [...RIPPE[i], ...RIPPE[i + 1]], L = lang(...p) + 0.1; K.add('dunkel', platte(breit + 0.3, L, 0.09, 0.03), schraeg(s, u, ...p, -0.14)); K.add('rahmen', platte(breit, L, 0.15, 0.05), schraeg(s, u, ...p, -0.1)); }
    K.add('dunkel', kasten(breit + 0.1, 1.5, 0.04, u, 3.75, s * 2.8)); K.add('dunkel', kasten(breit + 0.1, 4.3, 0.04, u, 2.15, s * 2.83));   // Rückwand hinter dem Rahmen
    const q = y => 2.56 + (y - 1.22) / 1.9 * (2.02 - 2.56);
    K.add('weiss', platte(0.045, 1.3, 0.02, 0.004), schraeg(s, u, 1.5, q(1.5), 2.75, q(2.75), 0.05)); K.add('kenn', platte(breit, 0.1, 0.015, 0.004), schraeg(s, u, 0.98, 2.501, 1.08, 2.526, 0.05));
}
// Wandfeld zwischen zwei Rahmen oder Portalen
function wandfeld(K, s, a, b, rnd) {
    const L = b - a, m = (a + b) / 2; if (L < 0.12) return;
    K.add('dunkel', platte(L, 1.35, 0.02, 0.004), schraeg(s, m, UNTEN[0] - 0.12, UNTEN[1] + 0.02, UNTEN[2] + 0.18, UNTEN[3] + 0.08)); K.add('dunkel', platte(L, 2.0, 0.02, 0.004), schraeg(s, m, OBEN[0] - 0.1, OBEN[1] + 0.08, OBEN[2] + 0.1, OBEN[3] + 0.06));
    K.add('dunkel', kasten(L, 0.05, 0.75, m, 3.02, s * 2.5)); K.add('dunkel', kasten(L, 1.5, 0.04, m, 3.75, s * 2.8));
    const n = Math.max(1, Math.round(L / 1.15)), w = L / n, technik = n > 1 ? Math.floor(rnd() * (n + 1)) : -1, hoehe = lang(...OBEN), naht = 1.78 + Math.floor(rnd() * 2) * 0.55;
    for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * w, W = w - 0.03;
        if (i === technik) { K.add('mittel', platte(W, hoehe - 0.02, 0.04, 0.02), schraeg(s, c, ...OBEN));
            for (let k = 0; k < 7; k++) { const y = 1.78 + k * 0.115; K.add('dunkel', platte(W * 0.7, 0.05, 0.045, 0.012), schraeg(s, c, y - 0.02, aufOben(y - 0.02), y + 0.02, aufOben(y + 0.02), 0.035)); }
            K.add('lampe', platte(0.15, 0.03, 0.012, 0.003), schraeg(s, c + W * 0.25, 2.74, aufOben(2.74), 2.77, aufOben(2.77), 0.04)); K.add('akzent', platte(0.05, 0.03, 0.012, 0.003), schraeg(s, c + W * 0.1, 2.74, aufOben(2.74), 2.77, aufOben(2.77), 0.04)); }
        else { const t = rnd() < 0.7 ? 'hell' : 'hell2';
            for (const [y0, y1] of [[OBEN[0], naht - 0.02], [naht + 0.02, OBEN[2]]]) K.add(t, platte(W, lang(y0, aufOben(y0), y1, aufOben(y1)), 0.08, 0.025), schraeg(s, c, y0, aufOben(y0), y1, aufOben(y1)));
            if (rnd() < 0.4) K.add('mittel', platte(0.22, 0.11, 0.015, 0.005), schraeg(s, c + W * 0.24, 1.46, aufOben(1.46), 1.57, aufOben(1.57), 0.08)); }
        K.add('mittel', platte(W, lang(...UNTEN) - 0.04, 0.06, 0.025), schraeg(s, c, ...UNTEN)); if (i % 3 === 1) K.add('gitter', platte(W * 0.7, 0.34, 0.015, 0.004), schraeg(s, c, 0.36, 2.475, 0.7, 2.58, 0.06)); }
    if (L > 0.8) { K.add('akzent', kasten(L - 0.1, 0.022, 0.03, m, 1.225, s * 2.7)); K.add('weiss', kasten(L - 0.1, 0.03, 0.08, m, 3.07, s * 2.42));   // Lichtfuge und Licht zur Decke
        K.add('rohr', rohr(0.026, L - 0.1, m, 1.06, s * 2.54)); for (let k = 0, z = Math.max(2, Math.round(L / 1.4)); k < z; k++) K.add('dunkel', kasten(0.05, 0.05, 0.16, a + (k + 0.5) * L / z, 1.06, s * 2.62)); }   // Handlauf
}
// Portal um eine Tür: zwei Pfosten, Sturz (trägt das Schild), Lichtkante in der Kennfarbe
export const STURZ = 2.92;
function portal(K, s, a, b) {
    const P = 0.36, D = TIEFE - 0.15, q = s * (2.85 - D / 2), oben = 4.42;
    for (const [u, dir] of [[a - P / 2, 1], [b + P / 2, -1]]) { K.add('rahmen', kasten(P, oben, D, u, oben / 2, q)); K.add('dunkel', kasten(P + 0.1, 0.3, D + 0.05, u - dir * 0.05, 0.15, q));
        K.add('akzent', kasten(0.035, STURZ - 0.4, 0.015, u + dir * (P / 2 - 0.06), 0.4 + (STURZ - 0.4) / 2, s * (2.85 - D - 0.006))); K.add('kenn', kasten(P, 0.1, 0.02, u, 1.03, s * (2.85 - D - 0.008))); }
    const L = b - a; K.add('rahmen', kasten(L, oben - STURZ, D - 0.02, (a + b) / 2, (oben + STURZ) / 2, q)); K.add('mittel', platte(L - 0.1, 0.62, 0.03, 0.02), schraeg(s, (a + b) / 2, STURZ + 0.02, 2.85 - D + 0.012, STURZ + 0.64, 2.85 - D + 0.012));
    K.add('akzent', kasten(L - 0.1, 0.03, 0.03, (a + b) / 2, STURZ - 0.015, s * (2.85 - D + 0.05)));
}

// Großer Buchstabe der Strebe mit Bereichsname als Aufdruck auf der oberen Schräge
function aufdruck(buchstabe, name, akzent) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), f = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
    x.fillStyle = 'rgba(24,29,36,.92)'; x.textBaseline = 'middle'; x.font = f(700, 430); x.fillText(buchstabe, 40, 268); const w = 40 + x.measureText(buchstabe).width + 46;
    x.fillStyle = '#' + new THREE.Color(akzent).getHexString(); x.fillRect(w, 110, 12, 300); x.fillStyle = 'rgba(24,29,36,.92)'; let s = 116; x.font = f(700, s); while (x.measureText(name).width > 990 - w - 40) { s -= 4; x.font = f(700, s); } x.fillText(name, w + 40, 205);
    x.font = f(500, 58); x.fillText('DEPOT-01 · MONDORBIT', w + 40, 330, 990 - w - 40);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
}

// Einen Gang bauen: ganze Länge, Türen aus TUEREN, Kollision der Verkleidung
export function gangBauen(I, id) {
    const [x0, z0, x1, z1] = weltBox(id), inX = x1 - x0 > z1 - z0, u0 = inX ? x0 : z0, u1 = inX ? x1 : z1, mitte = inX ? (z0 + z1) / 2 : (x0 + x1) / 2, st = RAEUME[id].stil, K = new Sammler(st.akzent), rnd = folge(id.charCodeAt(4) * 977);
    // Bauachsen → Station: Gang in x bleibt, Gang in z wird gedreht (u → z, q → −x)
    const M = inX ? new THREE.Matrix4().setPosition(0, 0, mitte) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(mitte, 0, 0), wand = s => mitte + (inX ? s : -s) * 3;
    const tueren = { 1: [], '-1': [] }; for (const t of TUEREN) { if (!t.zwischen.includes(id) || t.achse !== (inX ? 'z' : 'x')) continue; for (const s of [1, -1]) if (Math.abs(t.bei - wand(s)) < 0.01) tueren[s].push(t); }
    const n = Math.max(2, Math.round((u1 - u0) / 4)), feld = (u1 - u0 - 0.6) / n, raster = Array.from({ length: n + 1 }, (_, i) => u0 + 0.3 + i * feld), drucke = [];
    for (const s of [1, -1]) { const T = tueren[s].sort((p, q) => p.von - q.von).map(t => [t.von - 0.36, t.bis + 0.36]);
        tueren[s].forEach(t => portal(K, s, t.von, t.bis));
        const R = raster.filter(u => !T.some(([a, b]) => u > a - 0.45 && u < b + 0.45)); R.forEach(u => rippe(K, s, u));
        const sperr = R.map(u => [u - 0.28, u + 0.28]).concat(T).sort((p, q) => p[0] - q[0]); let von = u0;
        sperr.concat([[u1, u1]]).forEach(([a, b]) => { if (a - von > 0.12) { wandfeld(K, s, von, a, rnd); if (a - von > 3) drucke.push([s, (von + a) / 2]); } von = Math.max(von, b); });
        // Kollision: zwischen den Türen ist die Wand jetzt dicker
        let k = u0; T.concat([[u1 + 0.36, u1]]).forEach(([a, b]) => { const e = a + 0.36; if (e > k) { const q0 = wand(s), q1 = q0 - Math.sign(q0 - mitte) * TIEFE; if (inX) I.koll.box(k, q0, e, q1, 'depot', [-0.2, 4.5]); else I.koll.box(q0, k, q1, e, 'depot', [-0.2, 4.5]); } k = b - 0.36; }); }
    // Boden und Decke je Feld
    const flach = (u, y, q) => new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(u, y, q), kopf = (u, y, q) => new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(u, y, q);
    for (let i = 0; i < n; i++) { const a = raster[i], m = a + feld / 2;
        for (const h of [-1, 1]) K.add('gummi', platte(feld / 2 - 0.09, 3.0, 0.03, 0.01), flach(m + h * feld / 4, 0.005, 0));
        for (const s of [1, -1]) { K.add('rahmen', platte(feld - 0.02, 0.32, 0.034, 0.012), flach(m, 0.005, s * 1.68)); K.add('akzent', kasten(feld - 0.02, 0.012, 0.03, m, 0.03, s * 1.87)); K.add('gitter', kasten(feld, 0.03, 0.52, m, 0.012, s * 2.15)); }
        K.add('dunkel', kasten(feld, 0.04, 5.7, m, 4.44, 0)); K.add('mittel', platte(feld - 0.8, 1.5, 0.1, 0.04), kopf(m, 4.24, 0)); K.add('gitter', platte(feld * 0.36, 0.5, 0.02, 0.006), kopf(m, 4.14, 0));
        for (const s of [1, -1]) K.add('weiss', kasten(feld - 1.3, 0.025, 0.06, m, 4.13, s * 0.5));
        for (const s of [1, -1]) for (const [r, y, q, art] of [[0.09, 3.78, 2.5, 'rohr'], [0.055, 4.0, 2.32, 'kenn'], [0.05, 3.56, 2.6, 'mittel']]) if (!tueren[s].some(t => t.bis + 0.4 > a && t.von - 0.4 < a + feld)) K.add(art, rohr(r, feld, m, y, s * q)); }
    raster.forEach(u => { K.add('rahmen', kasten(0.56, 0.26, 3.2, u, 4.26, 0)); K.add('rahmen', platte(0.14, 3.0, 0.036, 0.014), flach(u, 0.005, 0)); });
    // Ende an der Lounge: Querbalken, an dem das Schild hängt
    const ende = TUEREN.find(t => t.zwischen.includes(id) && t.zwischen.some(r => r.startsWith('lounge'))); if (ende) { const dir = ende.bei > (u0 + u1) / 2 ? -1 : 1; K.add('rahmen', kasten(0.5, 4.42 - STURZ, 4.7, ende.bei + dir * 0.45, (4.42 + STURZ) / 2, 0)); K.add('akzent', kasten(0.03, 0.03, 4, ende.bei + dir * 0.71, STURZ + 0.03, 0)); }
    const G = K.koerper(M);
    if (drucke.length) { const geos = drucke.filter((_, i) => i % 5 === 1).map(([s, u]) => new THREE.PlaneGeometry(2.3, 1.15).applyMatrix4(schraeg(s, u, 1.95, aufOben(1.95), 3.0, aufOben(3.0), 0.084)));
        const g = mergeGeometries(geos, false); g.applyMatrix4(M); const o = new THREE.Mesh(g, aufdruck(id[4], st.bereich || RAEUME[id].name, st.akzent)); o.receiveShadow = true; G.add(o); }
    G.userData.raumBau = id; G.name = 'depot:' + id; I.scene.add(G); return G;
}

// Flache Verkleidung für Räume mit normaler Wand: Sockel, zwei Plattenreihen, schmale Rahmen mit Licht. g = Wandstück aus interior.js, sd = Raumseite
export function wandFlach(K, g, h, sd, frei = () => true) {
    const L = g.b - g.a, unten = g.y0, oben = Math.min(g.H, h), face = g.at + sd * 0.15, y0 = Math.max(unten, 0.34); if (L < 0.05 || oben - y0 < 0.1) return;
    const lage = (u, y) => { const vorn = g.ax === 'x' ? V(sd, 0, 0) : V(0, 0, sd), hoch = V(0, 1, 0), quer = V(0, 0, 0).crossVectors(hoch, vorn); return new THREE.Matrix4().makeBasis(quer, hoch, vorn).setPosition(g.ax === 'x' ? face : u, y, g.ax === 'x' ? u : face); };
    const m = (g.a + g.b) / 2, n = Math.max(1, Math.round(L / 1.6)), w = L / n; K.add('dunkel', platte(L, oben - unten, 0.012, 0.002), lage(m, (unten + oben) / 2));
    if (!unten) { K.add('rahmen', platte(L, 0.28, 0.07, 0.02), lage(m, 0.14)); K.add('akzent', platte(L, 0.025, 0.03, 0.004), lage(m, 0.31)); }
    const naht = [y0, ...[1.2, 2.9, 4.4, 6.2].filter(y => y > y0 + 0.4 && y < oben - 0.5), oben];
    for (let i = 0; i < n; i++) { const c = g.a + (i + 0.5) * w; for (let k = 0; k < naht.length - 1; k++) K.add(k === 0 && !unten ? 'mittel' : (i * 7 + k * 3) % 5 === 0 ? 'hell2' : 'hell', platte(w - 0.03, naht[k + 1] - naht[k] - 0.03, 0.055, 0.02), lage(c, (naht[k] + naht[k + 1]) / 2)); }
    if (!unten && L > 2.4) for (let i = 0, z = Math.max(1, Math.round(L / 4.8)); i < z; i++) { const u = g.a + Math.round((i + 0.5) / z * n) * w; if (u - g.a < 0.3 || g.b - u < 0.3 || !frei(u, 0.2)) continue; K.add('rahmen', platte(0.3, oben - 0.3, 0.075, 0.025), lage(u, 0.3 + (oben - 0.3) / 2)); K.add('weiss', platte(0.04, Math.min(2, oben - 1.6), 0.084, 0.003), lage(u, 1.2 + Math.min(2, oben - 1.6) / 2)); }
}
// Atrium (13 m hoch): unten helle Platten, darüber Graphit (dort leuchten die Schilder), oben wieder heller; Pfeiler mit Licht, Tore zu den Streben in deren Kennfarbe
const ZONEN = [[0.34, 1.2, 'mittel'], [1.2, 2.88, 'hell'], [2.88, 4.55, 'hell'], [4.72, 6.6, 'mittel'], [6.6, 8.5, 'mittel'], [8.72, 10.6, 'hell2'], [10.6, 12.7, 'mittel'], [12.85, 15.2, 'hell2'], [15.2, 17.7, 'mittel']];
export function wandHoch(K, g, h, sd, frei) {
    const L = g.b - g.a, m = (g.a + g.b) / 2, face = g.at + sd * 0.15, vorn = g.ax === 'x' ? V(sd, 0, 0) : V(0, 0, sd), hoch = V(0, 1, 0), quer = V(0, 0, 0).crossVectors(hoch, vorn); if (L < 0.05) return;
    const lage = (u, y) => new THREE.Matrix4().makeBasis(quer, hoch, vorn).setPosition(g.ax === 'x' ? face : u, y, g.ax === 'x' ? u : face), n = Math.max(1, Math.round(L / 2.3)), w = L / n, oben = Math.min(g.H, h);
    K.add('dunkel', platte(L, oben - g.y0, 0.012, 0.002), lage(m, (g.y0 + oben) / 2));
    ZONEN.forEach(([a, b, art], k) => { const y0 = Math.max(a, g.y0), y1 = Math.min(b, oben); if (y1 - y0 < 0.25) return;
        for (let i = 0; i < n; i++) K.add(art === 'hell' && (i * 5 + k * 3) % 4 === 0 ? 'hell2' : art, platte(w - 0.04, y1 - y0 - 0.04, 0.06, 0.025), lage(g.a + (i + 0.5) * w, (y0 + y1) / 2)); });
    for (const y of [4.635, 8.61]) if (y > g.y0 && y < oben) K.add('akzent', platte(L - 0.04, 0.035, 0.04, 0.005), lage(m, y));
    if (g.y0 < 0.01) { K.add('rahmen', platte(L, 0.28, 0.07, 0.02), lage(m, 0.14)); K.add('akzent', platte(L, 0.025, 0.03, 0.004), lage(m, 0.31)); }
    for (const [r, y, art] of [[0.1, h - 0.65, 'rohr'], [0.06, h - 0.9, 'orange'], [0.05, h - 1.05, 'mittel']]) if (oben > h - 0.5 && y > g.y0 + 0.2) K.add(art, new THREE.CylinderGeometry(r, r, L, 10, 1, true).rotateZ(Math.PI / 2), lage(m, y).multiply(new THREE.Matrix4().setPosition(0, 0, 0.2)));
    if (g.y0 < 0.01 && L > 2) for (let i = 0, z = Math.max(1, Math.round(L / 5.5)); i <= z; i++) { const u = Math.min(g.b - 0.4, Math.max(g.a + 0.4, g.a + L * i / z)); if (!frei(u)) continue;
        K.add('dunkel', platte(0.8, 8.5, 0.09, 0.03), lage(u, 4.25)); K.add('rahmen', platte(0.52, 8.5, 0.24, 0.08), lage(u, 4.25)); K.add('rahmen', platte(0.7, 0.9, 0.29, 0.06), lage(u, 0.45)); K.add('kenn', platte(0.54, 0.1, 0.25, 0.01), lage(u, 1.03));
        for (const [y, l] of [[2.6, 2.2], [6.6, 2.6]]) K.add('weiss', platte(0.05, l, 0.25, 0.004), lage(u, y)); }
}
// Tore vom Atrium in die vier Streben, dazu Leitlinien am Boden vom Tor zur Mitte. M = Kennfarbe steckt im Sammler der Strebe.
export function atriumTore(I) {
    const [x0, z0, x1, z1] = weltBox('atrium'), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, G = new THREE.Group(), alle = [];
    for (const t of TUEREN) { if (!t.zwischen.includes('atrium') || !t.zwischen.some(istGang)) continue; const id = t.zwischen.find(istGang), K = new Sammler(RAEUME[id].stil.akzent), inX = t.achse === 'x', d = Math.sign((inX ? mx : mz) - t.bei), D = 0.5, B = 0.7, lo = (inX ? z0 : x0) + 0.15, hi = (inX ? z1 : x1) - 0.15;
        const k = (art, a, b, y0, y1, v0, v1) => { a = Math.max(a, lo); b = Math.min(b, hi); if (b - a < 0.05) return; const v = t.bei + d * (v0 + v1) / 2, u = (a + b) / 2; K.add(art, inX ? kasten(v1 - v0, y1 - y0, b - a, v, (y0 + y1) / 2, u) : kasten(b - a, y1 - y0, v1 - v0, u, (y0 + y1) / 2, v)); };
        for (const [a, b, innen] of [[t.von - B, t.von, t.von], [t.bis, t.bis + B, t.bis]]) { k('rahmen', a, b, 0, 4.98, 0.15, D); k('dunkel', a - 0.06, b + 0.06, 0, 0.5, 0.15, D + 0.05); const s = innen === a ? 1 : -1; k('akzent', innen + s * 0.1 - 0.03, innen + s * 0.1 + 0.03, 0.55, 4.6, D, D + 0.015); k('kenn', a, b, 1.0, 1.12, D, D + 0.02); k('weiss', (a + b) / 2 + s * 0.12 - 0.025, (a + b) / 2 + s * 0.12 + 0.025, 1.6, 3.6, D, D + 0.012);
            const p = Math.max(a, lo), q = Math.min(b, hi); if (q - p > 0.05) { if (inX) I.koll.box(t.bei, p, t.bei + d * (D + 0.05), q, 'depot', [-0.2, 5]); else I.koll.box(p, t.bei, q, t.bei + d * (D + 0.05), 'depot', [-0.2, 5]); } }
        k('rahmen', t.von, t.bis, 4.5, 4.98, 0.15, D); k('akzent', t.von + 0.07, t.bis - 0.07, 4.55, 4.61, D, D + 0.015);
        // Leitlinien am Boden wie im Gang; Strebe A biegt in die Linie von Strebe D ein
        const m = (t.von + t.bis) / 2, seitlich = Math.abs(m - (inX ? mz : mx)) > 3; for (const s of [-1, 1]) { const u = m + s * 1.87, bis = seitlich ? (inX ? mx : mz) + 1.87 - t.bei : 0, l = seitlich ? Math.abs(bis) : Math.abs((inX ? mx : mz) - t.bei) - Math.sqrt(8.3 * 8.3 - 1.87 * 1.87); k('akzent', u - 0.03, u + 0.03, 0, 0.03, 0, l); }
        const g = K.koerper(); alle.push(...g.children); }
    // gleiche Materialien aller Tore zusammenlegen
    const je = {}; for (const o of alle) (je[o.name] = je[o.name] || []).push(o); for (const L of Object.values(je)) { const o = new THREE.Mesh(mergeGeometries(L.map(q => q.geometry), false), L[0].material); o.name = L[0].name; o.receiveShadow = L[0].receiveShadow; G.add(o); }
    G.name = 'depot:tore'; G.userData.welt = true; I.scene.add(G);
}
// Lounges an den Pads: Fensterfront mit Sitzbank, zwei runde Sitzinseln, Kassettendecke mit Lichtringen, Leitlinien zu den Pad-Türen.
// Gebaut in Raumachsen: u entlang der Fensterwand (0 = Mitte), y oben, v vom Fenster in den Raum. Die Verkleidung der Wände kommt aus wandFlach.
export const istLounge = id => /^lounge[A-D]$/.test(id);
export function loungeBauen(I, id) {
    const [x0, z0, x1, z1] = weltBox(id), r = RAEUME[id], f = r.fenster[0], s = f.seite, inZ = s[0] === 'z', dir = s[1] === '0' ? 1 : -1, at = { x0, x1, z0, z1 }[s], mitte = inZ ? (x0 + x1) / 2 : (z0 + z1) / 2;
    const B = inZ ? x1 - x0 : z1 - z0, T = inZ ? z1 - z0 : x1 - x0, H = r.hoehe, K = new Sammler(r.stil.akzent, true), vorn = inZ ? V(0, 0, dir) : V(dir, 0, 0), hoch = V(0, 1, 0), quer = V(0, 0, 0).crossVectors(hoch, vorn);
    const M = new THREE.Matrix4().makeBasis(quer, hoch, vorn).setPosition(inZ ? mitte : at, 0, inZ ? at : mitte), welt = (u, v) => { const p = V(u, 0, v).applyMatrix4(M); return [p.x, p.z]; };
    const sperre = (a, b, v0, v1, h) => { const [p, q] = welt(a, v0), [m, n] = welt(b, v1); I.koll.box(p, q, m, n, 'depot', [-0.2, h]); };
    const flach = (u, y, v, dreh = 0) => new THREE.Matrix4().makeRotationY(dreh).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).setPosition(u, y, v), kopf = (u, y, v) => new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(u, y, v);
    // Decke: Träger quer zur Fensterfront, dazwischen Kassetten, Lichtfuge an den Seiten
    K.add('dunkel', kasten(B - 0.3, 0.04, T - 0.3, 0, H - 0.03, T / 2)); const n = 6, w = (B - 0.7) / n;
    for (let i = 0; i <= n; i++) K.add('rahmen', kasten(0.36, 0.34, T - 0.34, -B / 2 + 0.35 + i * w, H - 0.2, T / 2));
    for (let i = 0; i < n; i++) { const u = -B / 2 + 0.35 + (i + 0.5) * w; for (let k = 0; k < 4; k++) { const v = 0.2 + (k + 0.5) * (T - 0.4) / 4; K.add((i + k) % 3 ? 'hell2' : 'gitter', platte(w - 0.5, (T - 0.4) / 4 - 0.12, 0.09, 0.03), kopf(u, H - 0.05, v)); }
        K.add('weiss', kasten(0.05, 0.02, T - 5, u, H - 0.16, T / 2 + 1.6)); }
    // Fensterfront: tiefer Rahmen, Sitzbank mit Licht darunter
    const h = (f.bis - f.von) / 2, un = f.bruestung, ob = f.oben; for (const e of [-1, 1]) { K.add('rahmen', kasten(0.5, ob + 0.2, 0.62, e * (h + 0.25), (ob + 0.2) / 2, 0.45)); K.add('akzent', kasten(0.03, ob - un - 0.3, 0.02, e * (h + 0.14), (ob + un) / 2, 0.77)); sperre(e * (h + 0.25) - 0.25, e * (h + 0.25) + 0.25, 0, 0.78, H); }
    K.add('rahmen', kasten(2 * h, 0.3, 0.62, 0, ob + 0.13, 0.45)); K.add('weiss', kasten(2 * h - 0.4, 0.02, 0.05, 0, ob - 0.03, 0.6));
    const z = 5, l = 2 * h / z; K.add('dunkel', kasten(2 * h, un - 0.14, 0.5, 0, (un - 0.14) / 2, 0.45)); K.add('weiss', kasten(2 * h - 0.3, 0.025, 0.02, 0, un - 0.2, 0.71)); K.add('rahmen', kasten(2 * h, 0.05, 0.64, 0, un - 0.12, 0.5));
    for (let i = 0; i < z; i++) K.add('polster2', platte(l - 0.06, 0.56, 0.11, 0.035), flach(-h + (i + 0.5) * l, un - 0.1, 0.5)); sperre(-h, h, 0, 0.82, un + 0.1);
    // Sitzinseln: achteckiger Teppich mit Lichtkante, Sofa an fünf Seiten (offen zum Fenster), Tisch in der Mitte, Lichtring darüber
    const acht = (r1, hh, u, y, v) => new THREE.CylinderGeometry(r1, r1, hh, 8).toNonIndexed().rotateY(Math.PI / 8).translate(u, y, v), ring = (ra, ri, hh, u, y, v) => { const F8 = (R, p) => Array.from({ length: 8 }, (_, k) => new p(Math.cos(Math.PI / 8 + k * Math.PI / 4) * R, Math.sin(Math.PI / 8 + k * Math.PI / 4) * R)), sh = new THREE.Shape(F8(ra, THREE.Vector2)); sh.holes.push(new THREE.Path(F8(ri, THREE.Vector2))); return new THREE.ExtrudeGeometry(sh, { depth: hh, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(u, y, v); };
    [-5.6, 5.6].forEach((u, i) => { const v = 4.3, stoff = i ? 'polster2' : 'polster';
        K.add('teppich', acht(2.75, 0.02, u, 0.012, v)); K.add('akzent', ring(2.8, 2.75, 0.03, u, 0, v));
        for (let k = 0; k < 5; k++) { const a = k * Math.PI / 4 - Math.PI / 2, D = new THREE.Matrix4().makeRotationY(a).setPosition(u, 0, v), L = 1.62, teil = (art, g) => K.add(art, g, D);    // Sitzfläche zeigt zur Mitte
            teil('dunkel', kasten(L - 0.1, 0.2, 0.6, 0, 0.13, 2.02)); teil('weiss', kasten(L - 0.24, 0.02, 0.015, 0, 0.16, 1.715)); teil(stoff, kasten(L, 0.2, 0.72, 0, 0.35, 2.0)); teil(stoff, kasten(1.88, 0.52, 0.18, 0, 0.66, 2.3)); teil('hell', kasten(1.98, 0.72, 0.05, 0, 0.55, 2.415)); teil('kenn', kasten(1.98, 0.04, 0.052, 0, 0.86, 2.416));
            const c = Math.cos(a), q = Math.sin(a), e = 0.6, [ax, az] = welt(u + q * 2.05 - c * e, v + c * 2.05 + q * e), [bx, bz] = welt(u + q * 2.05 + c * e, v + c * 2.05 - q * e); I.koll.kapsel(ax, az, bx, bz, 0.36, 'depot'); }
        K.add('dunkel', acht(0.3, 0.38, u, 0.2, v)); K.add('rahmen', acht(0.72, 0.05, u, 0.42, v)); K.add('weiss', ring(0.6, 0.57, 0.006, u, 0.445, v)); { const [x, q] = welt(u, v); I.koll.kreis(x, q, 0.7, 'depot'); }
        K.add('rahmen', ring(2.2, 1.85, 0.16, u, H - 0.66, v)); K.add('weiss', ring(2.12, 1.93, 0.02, u, H - 0.69, v)); for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; K.add('dunkel', kasten(0.03, 0.4, 0.03, u + Math.cos(a) * 1.95, H - 0.36, v + Math.sin(a) * 1.95)); } });
    // Leitlinien: von der Strebe zur Kreuzung und weiter zu den beiden Pad-Türen
    const pad = TUEREN.find(t => t.zwischen.includes(id) && t.art === 'schleuse'), vp = Math.abs((pad.von + pad.bis) / 2 - at), b = 1.3; for (const e of [-1, 1]) { K.add('akzent', kasten(0.06, 0.03, T - vp - b - 0.2, e * 1.87, 0.015, (T + vp + b) / 2)); K.add('akzent', kasten(B / 2 - 1.87 - 0.2, 0.03, 0.06, e * (B / 2 + 1.87) / 2, 0.015, vp + b)); }
    K.add('akzent', kasten(B - 0.5, 0.03, 0.06, 0, 0.015, vp - b));
    // Buchstabe der Strebe neben dem Durchgang
    const A = aufdruck(id[6], RAEUME['gang' + id[6]].stil.bereich, r.stil.akzent), g = new THREE.PlaneGeometry(3.0, 1.5).rotateY(Math.PI).translate(-6.6, 2.05, T - 0.15 - 0.064).applyMatrix4(M), o = new THREE.Mesh(g, A); o.receiveShadow = true;
    const G = K.koerper(M); G.add(o); G.userData.raumBau = id; G.name = 'depot:' + id; I.scene.add(G); return G;
}
// Betriebsräume (stil.wandArt = 'betrieb'): Technikfelder mit offenen Leitungen, Lüftungsgitter und Schaltkästen zwischen Stahlträgern, oben Rohre.
// frei(u, halb) sagt, ob dort kein Möbel und kein Schild an der Wand steht; davor bleibt die Wand glatt.
export function wandBetrieb(K, g, h, sd, frei) {
    const L = g.b - g.a, m = (g.a + g.b) / 2, face = g.at + sd * 0.15, oben = Math.min(g.H, h), vorn = g.ax === 'x' ? V(sd, 0, 0) : V(0, 0, sd), hoch = V(0, 1, 0), quer = V(0, 0, 0).crossVectors(hoch, vorn); if (L < 0.05 || oben - g.y0 < 0.1) return;
    const lage = (u, y) => new THREE.Matrix4().makeBasis(quer, hoch, vorn).setPosition(g.ax === 'x' ? face : u, y, g.ax === 'x' ? u : face), unten = g.y0 < 0.01, steh = (r, l) => new THREE.CylinderGeometry(r, r, l, 8, 1, true), n = Math.max(1, Math.round(L / 2.2)), w = L / n;
    const vor = z => new THREE.Matrix4().setPosition(0, 0, z), rnd = folge(Math.abs(Math.round(g.at * 31 + g.a * 17)) % 9973 + 7);
    K.add('dunkel', platte(L, oben - g.y0, 0.012, 0.002), lage(m, (g.y0 + oben) / 2)); if (unten) { K.add('rahmen', platte(L, 0.28, 0.07, 0.02), lage(m, 0.14)); K.add('akzent', platte(L, 0.025, 0.03, 0.004), lage(m, 0.31)); }
    const feld = (art, u, b, y0, y1, d = 0.055) => { y0 = Math.max(y0, g.y0); y1 = Math.min(y1, oben); if (y1 - y0 > 0.2) K.add(art, platte(b - 0.04, y1 - y0 - 0.04, d, 0.02), lage(u, (y0 + y1) / 2)); }, mitte = Math.min(3.5, h - 1.5);
    for (let i = 0; i < n; i++) { const u = g.a + (i + 0.5) * w, z = rnd(), art = !unten || w < 1.5 || !frei(u, w / 2) ? 'glatt' : z < 0.34 ? 'rohre' : z < 0.58 ? 'gitter' : z < 0.74 ? 'kasten' : 'glatt';
        feld('mittel', u, w, 0.34, 1.2);
        if (art === 'rohre') { for (const e of [-1, 1]) K.add('hell2', platte(0.24, mitte - 1.24, 0.075, 0.02), lage(u + e * (w / 2 - 0.14), (mitte + 1.2) / 2));       // offener Schacht mit senkrechten Leitungen
            [['rohr', 0.075], ['orange', 0.05], ['rohr', 0.05], ['kenn', 0.035], ['mittel', 0.06]].forEach(([a, r], k) => { if (w < 2 && k > 3) return; K.add(a, steh(r, mitte - 1.2), lage(u - w / 2 + 0.42 + k * (w - 0.84) / 4, (mitte + 1.2) / 2).multiply(vor(r + 0.03))); });
            for (const y of [1.65, mitte - 0.45]) K.add('rahmen', platte(w - 0.5, 0.07, 0.16, 0.01), lage(u, y)); }
        else if (art === 'gitter') { feld('hell2', u, w, 1.2, 1.75); feld('hell2', u, w, mitte - 0.5, mitte); K.add('gitter', platte(w - 0.1, mitte - 2.29, 0.03, 0.005), lage(u, (mitte + 1.25) / 2)); for (let k = 0, z2 = Math.floor((mitte - 2.4) / 0.16); k < z2; k++) K.add('rahmen', platte(w - 0.3, 0.05, 0.075, 0.01), lage(u, 1.86 + k * 0.16)); }
        else { feld('hell', u, w, 1.2, (1.2 + mitte) / 2 + 0.2); feld('hell2', u, w, (1.2 + mitte) / 2 + 0.2, mitte);
            if (art === 'kasten') { K.add('mittel', platte(0.85, 1.15, 0.2, 0.03), lage(u, 1.95)); K.add('dunkel', platte(0.6, 0.34, 0.21, 0.01), lage(u, 2.24)); for (let k = 0; k < 4; k++) K.add(k === 2 ? 'lampe' : 'akzent', platte(0.07, 0.05, 0.217, 0.003), lage(u - 0.21 + k * 0.14, 2.3)); K.add('orange', platte(0.85, 0.06, 0.206, 0.004), lage(u, 1.52)); K.add('mittel', steh(0.04, mitte - 2.5), lage(u + 0.25, (mitte + 2.5) / 2).multiply(vor(0.1))); } }
        for (let y = mitte, k = 0; y < oben - 0.25; y += 2.3, k++) feld(k % 2 ? 'hell2' : 'mittel', u, w, y, y + 2.3 > oben - 0.5 ? oben : y + 2.3); if (mitte > g.y0 && mitte < oben) K.add('orange', platte(w, 0.09, 0.07, 0.008), lage(u, mitte)); }
    if (oben > h - 0.3) for (const [r, y, a] of [[0.11, h - 0.95, 'rohr'], [0.07, h - 1.22, 'orange']]) { if (y < g.y0 + 0.1) continue; K.add(a, new THREE.CylinderGeometry(r, r, L, 10, 1, true).rotateZ(Math.PI / 2), lage(m, y).multiply(vor(0.24))); for (let u = g.a + 0.7; u < g.b; u += 2.2) K.add('dunkel', kasten(0.07, r * 2 + 0.1, 0.36, 0, 0, 0.18), lage(u, y)); }
    // Stahlträger mit Lichtleiste
    if (unten && L > 2) for (let i = 0, z = Math.max(1, Math.round(L / 6.6)); i <= z; i++) { const u = Math.min(g.b - 0.3, Math.max(g.a + 0.3, g.a + Math.round(i / z * n) * w)); if (!frei(u, 0.35)) continue;
        K.add('dunkel', platte(0.56, oben, 0.1, 0.02), lage(u, oben / 2)); for (const e of [-1, 1]) K.add('rahmen', platte(0.13, oben, 0.24, 0.02), lage(u + e * 0.215, oben / 2)); K.add('kenn', platte(0.58, 0.14, 0.245, 0.01), lage(u, 1.1)); K.add('weiss', platte(0.07, Math.min(2.6, oben - 2.4), 0.12, 0.004), lage(u, 1.5 + Math.min(2.6, oben - 2.4) / 2)); }
}
// Decke der Betriebsräume: Lüftungskanäle an den Längsseiten und Kabeltrassen, dazu die Fahrlinie am Boden
export function betriebDecke(S, id) {
    const [x0, z0, x1, z1] = weltBox(id), r = RAEUME[id], h = r.hoehe, y0 = 0, K = { add: (art, g) => S.add(art, g, M) }, inX = x1 - x0 > z1 - z0, B = inX ? z1 - z0 : x1 - x0, T = inX ? x1 - x0 : z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const M = inX ? new THREE.Matrix4().setPosition(mx, y0, mz) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(mx, y0, mz), kran = r.einrichtung && r.einrichtung.some(e => e.teil === 'laufkran');   // Bauachsen: u längs, q quer
    if (h > 7 && !kran) for (const e of [-1, 1]) { const q = e * (B / 2 - 2.2), y = h - 1.15; K.add('hell2', kasten(T - 0.8, 0.55, 0.85, 0, y, q)); for (let u = -T / 2 + 1.2; u < T / 2 - 0.6; u += 2.4) { K.add('rahmen', kasten(0.09, 0.65, 0.95, u, y, q)); K.add('dunkel', kasten(0.05, 0.5, 0.05, u, y + 0.55, q)); }
        for (let u = -T / 2 + 2.4; u < T / 2 - 1; u += 4.8) K.add('gitter', kasten(1.1, 0.02, 0.6, u, y - 0.285, q)); K.add('kenn', kasten(T - 0.8, 0.07, 0.012, 0, y, q - e * 0.431)); }
    if (h > 7 && !kran) { K.add('gitter', kasten(T - 0.6, 0.03, 0.5, 0, h - 0.95, 0)); for (const e of [-1, 1]) K.add('rahmen', kasten(T - 0.6, 0.12, 0.03, 0, h - 0.92, e * 0.25)); [['orange', -0.12], ['mittel', 0], ['rohr', 0.12]].forEach(([a, q]) => K.add(a, rohr(0.04, T - 0.6, 0, h - 0.89, q))); }
    // Stellflächen am Boden (nur Frachtlager): orange Winkel und Trennlinien
    if (r.stil.stellplaetze) for (const [u, q, a, b] of r.stil.stellplaetze) for (const e of [-1, 1]) for (const f of [-1, 1]) { K.add('orange', kasten(1.1, 0.03, 0.12, u + e * (a / 2 - 0.55), 0.012, q + f * b / 2)); K.add('orange', kasten(0.12, 0.03, 1.1, u + e * (a / 2 - 0.06), 0.012, q + f * (b / 2 - 0.49))); }
}
// Wohn- und Nebenräume (stil.eigeneDecke = 'platten'): Kassetten zwischen flachen Trägern, zwei Lichtfugen; stil.leitlinien = Abstand der Bodenlinien von der Mitte
export function wohnDecke(S, id) {
    const [x0, z0, x1, z1] = weltBox(id), r = RAEUME[id], h = r.hoehe, inX = x1 - x0 > z1 - z0, T = (inX ? x1 - x0 : z1 - z0) - 0.3, B = (inX ? z1 - z0 : x1 - x0) - 0.3, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const M = inX ? new THREE.Matrix4().setPosition(mx, 0, mz) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(mx, 0, mz), K = (art, g) => S.add(art, g, M), n = Math.max(2, Math.round(T / 2.6)), w = T / n, m = Math.max(1, Math.round((B - 1.2) / 2.4)), b = (B - 1.2) / m;
    K('dunkel', kasten(T, 0.03, B, 0, h - 0.02, 0)); for (let i = 0; i <= n; i++) K('rahmen', kasten(0.2, 0.15, B, Math.max(-T / 2 + 0.1, Math.min(T / 2 - 0.1, -T / 2 + i * w)), h - 0.1, 0));
    for (let i = 0; i < n; i++) { const u = -T / 2 + (i + 0.5) * w; for (let k = 0; k < m; k++) K((i * 2 + k) % 5 === 1 ? 'gitter' : 'hell2', platte(w - 0.3, b - 0.1, 0.05, 0.02).rotateX(Math.PI / 2).translate(u, h - 0.03, -(B - 1.2) / 2 + (k + 0.5) * b));
        for (const e of [-1, 1]) K('weiss', kasten(w - 0.3, 0.02, 0.09, u, h - 0.05, e * (B / 2 - 0.4))); }
    if (r.stil.leitlinien) for (const e of [-1, 1]) K('akzent', kasten(T - 0.4, 0.03, 0.06, 0, 0.015, e * r.stil.leitlinien));
}
// Pad-Schleusen: Sitzbank und Helmhaken an den Seiten ohne Tür, Leitungen unter der Decke, Warnstreifen vor den Türen
export const istSchleuse = id => /^pad[A-D]\d$/.test(id);
export function schleuseBauen(I, K, id) {
    const [x0, z0, x1, z1] = weltBox(id), r = RAEUME[id], h = r.hoehe, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const [ax, at, dir, dreh] of [['z', z0, 1, 0], ['x', x0, 1, Math.PI / 2], ['z', z1, -1, Math.PI], ['x', x1, -1, -Math.PI / 2]]) {
        const M = new THREE.Matrix4().makeRotationY(dreh).setPosition(ax === 'x' ? at : mx, 0, ax === 'x' ? mz : at), B = (ax === 'x' ? z1 - z0 : x1 - x0) - 0.5, tuer = TUEREN.some(t => t.zwischen.includes(id) && t.achse === ax && Math.abs(t.bei - at) < 0.01), k = (art, g) => K.add(art, g, M);   // z der Bauachse zeigt in den Raum
        if (tuer) { for (let i = -4; i < 4; i++) k(i % 2 ? 'orange' : 'dunkel', kasten(0.375, 0.03, 0.3, (i + 0.5) * 0.375, 0.014, 0.42)); continue; }
        const L = B - 1.6; k('rahmen', kasten(L, 0.07, 0.46, 0, 0.47, 0.46)); k('polster2', kasten(L - 0.1, 0.05, 0.42, 0, 0.53, 0.46)); for (const e of [-1, 0, 1]) k('dunkel', kasten(0.08, 0.44, 0.36, e * (L / 2 - 0.2), 0.22, 0.42)); k('weiss', kasten(L - 0.3, 0.02, 0.03, 0, 0.42, 0.3));
        k('rahmen', kasten(L, 0.12, 0.08, 0, 1.85, 0.26)); for (let i = 0; i < 4; i++) { const u = (i - 1.5) * L / 4; k('kenn', kasten(0.1, 0.1, 0.14, u, 1.85, 0.35)); k('dunkel', kasten(0.05, 0.16, 0.05, u, 1.78, 0.42)); }
        for (const [rr, y, z, a] of [[0.07, h - 0.4, 0.34, 'rohr'], [0.045, h - 0.6, 0.31, 'orange']]) k(a, rohr(rr, B, 0, y, z));
        if (ax === 'x') I.koll.box(at, mz - L / 2, at + dir * 0.7, mz + L / 2, 'depot', [-0.2, 2]); else I.koll.box(mx - L / 2, at, mx + L / 2, at + dir * 0.7, 'depot', [-0.2, 2]); }
}
export const sammler = (akzent, warm = false) => new Sammler(akzent, warm);
