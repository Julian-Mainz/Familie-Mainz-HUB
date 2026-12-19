// Astro räumt auf – „Wertstoffhof Orbit 1“ nach dem Bauplan „Depot-01“: Hauptmodul Ø 28 × 115 m mit vier Abgabeports und Luftschleuse,
// Gitterring Ø 152 m mit Mast und Streben, Kopfmodul mit Hangar, Heckkuppel mit Antenne, Frachtdeck mit Containern und Kränen, Solarflügel. Dazu Zusammenstöße und Zonen (Ports, Schleuse, Sprungtor).
// Gebaut in eigenen Koordinaten: +X zeigt zu den Sektoren (Sektor 1), Y nach oben, der Rumpf liegt entlang Z.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { prep } from './models.js';
import { STATION } from './daten/station.js';

const ANG = 0.35;
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ANG);     // lokal +X → Richtung Sektor 1
const L2W = v => v.clone().applyQuaternion(ROT);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const HR = STATION.rumpf.radius, PZ = STATION.abgabeports;                                     // Rumpfradius, Lage der Abgabeports (aus den Stationsdaten)
const SM = STATION.seitenmodule.find(m => m.seite > 0), SX = SM.ende;                          // Schleusenmodul vorne: Ende bei x = SX
export const PORTS = PZ.map(z => L2W(V3(HR + 3.2, 0, z)));                                      // Mündungen der Abgabeports
export const REC_POS = PORTS[1];                                                              // (für alte Aufrufe)
export const AIRLOCK = L2W(V3(SX + 3.1, 0, 0));                                                   // vor der äußeren Schleusentür (Ende des Schleusenmoduls)
export const SPAWN = L2W(V3(60, 4, 0));
export const GATE_POS = L2W(V3(38, 24, 112));
export const DOCK = L2W(V3(0, -1, 84));                                                          // Hangartor (Drohnen)

function stencil(lines, w, h, color = '#1e293b', bg = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(([t, size, y]) => { x.font = `700 ${size}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; x.fillText(t, w / 2, h * y); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const glowDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(c); return t; }; })();
function along(geo, a, b) { const d = b.clone().sub(a), l = d.length(); geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, l, 1))); return geo; }
function cyl(r, a, b, seg = 24, open = false) { return along(new THREE.CylinderGeometry(r, r, 1, seg, 1, open), a, b); }
function uvs(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }

export class Station {
    constructor(scene, quality) {
        this.scene = scene; const g = this.group = new THREE.Group(); g.quaternion.copy(ROT); scene.add(g); this.caps = []; this.teile = [];
        const teil = (art, id = art) => this.teile.push({ art, id });            // Bauteil-Liste (Prüfung gegen den Bauplan)
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('mli', { repeat: 1, ao: true, color: 0xe2e5e8, env: 0.7 }),
            lackG: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }), lackO: pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }), lackB: pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }),
            glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x8fb0e0, emissiveIntensity: 0.5, envMapIntensity: 1.5 }),
            gruen: new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), weisslicht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 3 }),
        };
        M.rumpf = pbr('rumpf', { repeat: 1, ao: true, color: 0xd8dad3, env: 0.9 }); M.rumpfD = pbr('rumpf', { repeat: 1, ao: true, color: 0x8a9097, env: 0.9 });
        M.gelb = pbr('lack', { repeat: 2, ao: true, color: 0xeaa81b, env: 0.8 }); M.anthrazit = pbr('metall', { repeat: 2, color: 0x2b3036, env: 0.9 });
        M.cBlau = pbr('container', { ao: true, color: 0x2a5578, env: 0.7 }); M.cOrange = pbr('container', { ao: true, color: 0xc0582a, env: 0.7 }); M.cGrau = pbr('container', { ao: true, color: 0x9aa0a6, env: 0.7 }); M.cWeiss = pbr('container', { ao: true, color: 0xd8dad3, env: 0.7 });
        M.gruen.emissive.setHex(0x00ff66);
        const byMat = {}; const put = (k, geo) => (byMat[k] = byMat[k] || []).push(prep(geo));
        const own = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
        const bx = (k, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, t = 4) => { const geo = uvs(new THREE.BoxGeometry(w, h, d), Math.max(w, d) / t, h / t); geo.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(1, 1, 1))); put(k, geo); return geo; };
        const rod = (k, a, b, r = 0.3, seg = 8) => put(k, cyl(r, a, b, seg));
        // Gitterträger zwischen zwei Punkten (vier Holme, Querstreben, Diagonalen)
        const truss = (a, b, w = 2.4, k = 'anthrazit', r = 0.22) => {
            const d = b.clone().sub(a), L = d.length(), dir = d.clone().normalize(), up = Math.abs(dir.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(w / 2), s2 = new THREE.Vector3().crossVectors(dir, s1).normalize().multiplyScalar(w / 2);
            const C = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
            C.forEach(c => rod(k, a.clone().add(c), b.clone().add(c), r, 6));
            const n = Math.max(1, Math.round(L / (w * 1.4)));
            for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(dir, L * i / n); for (let j = 0; j < 4; j++) { rod(k, p.clone().add(C[j]), p.clone().add(C[(j + 1) % 4]), r * 0.7, 5); if (i < n) rod(k, p.clone().add(C[j]), p.clone().addScaledVector(dir, L / n).add(C[(j + 1) % 4]), r * 0.55, 5); } }
        };
        const navs = [];
        // ---- Hauptmodul (Ø 28 m × 115 m) mit Panzerplatten und Bändern ----
        const R = HR, Z0 = STATION.rumpf.von, Z1 = STATION.rumpf.bis; teil('rumpf');
        put('rumpf', uvs(cyl(R, V3(0, 0, Z0), V3(0, 0, Z1), 64, true), R * 2 * Math.PI / 6, (Z1 - Z0) / 6));
        for (let z = Z0 + 4; z < Z1; z += 11.5) { const t = new THREE.TorusGeometry(R + 0.15, 0.45, 8, 72); t.translate(0, 0, z); put('anthrazit', t); }
        for (const z of [Z0 + 0.6, Z1 - 0.6]) { const t = new THREE.TorusGeometry(R + 0.4, 0.8, 10, 72); t.translate(0, 0, z); put('rumpfD', t); }
        // gelbe Kennstreifen, Kabelkanäle
        for (const a of [0.55, -0.55]) put('gelb', new THREE.BoxGeometry(0.4, 0.5, Z1 - Z0 - 4).translate(Math.cos(a) * (R + 0.15), Math.sin(a) * (R + 0.15), 0));
        for (const a of [Math.PI * 0.75, -Math.PI * 0.75]) put('anthrazit', new THREE.BoxGeometry(1.2, 1.2, Z1 - Z0 - 6).translate(Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0));
        // Fensterreihe
        for (let z = -52; z <= 52; z += 3.5) if (PZ.every(p => Math.abs(z - p) > 7) && Math.abs(z) > 7) { const a = 0.95, w = new THREE.PlaneGeometry(1.4, 0.8); w.applyMatrix4(new THREE.Matrix4().compose(V3(Math.cos(a) * (R + 0.06), Math.sin(a) * (R + 0.06), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, a, 'ZYX')), V3(1, 1, 1))); put('glas', w); }
        this.caps.push([V3(0, 0, Z0 - 6), V3(0, 0, Z1), R + 0.9]);
        // ---- Kopfmodul vorne (+z) mit Hangar ----
        teil('kopfmodul');
        bx('rumpfD', 26, 22, 21, 0, 0, Z1 + 10);
        for (const s of [-1, 1]) { bx('anthrazit', 1, 22.4, 21.4, s * 13, 0, Z1 + 10); bx('anthrazit', 26.4, 1, 21.4, 0, s * 11, Z1 + 10); }
        bx('gelb', 26.2, 0.6, 0.4, 0, -6.2, Z1 + 20.6); bx('gelb', 26.2, 0.6, 0.4, 0, 6.4, Z1 + 20.6);
        this.hangarField = own(new THREE.PlaneGeometry(18, 10), new THREE.MeshStandardMaterial({ color: 0x0a0f1c, emissive: 0x60a5fa, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), false); this.hangarField.position.set(0, -0.5, Z1 + 20.62);
        put('warn', uvs(new THREE.BoxGeometry(19, 0.6, 0.4), 12, 1).translate(0, -5.8, Z1 + 20.7)); [-1, 1].forEach(s => put('weisslicht', new THREE.BoxGeometry(0.4, 10, 0.3).translate(s * 9.6, -0.5, Z1 + 20.75)));
        const hl = new THREE.Mesh(new THREE.PlaneGeometry(14, 2), new THREE.MeshStandardMaterial({ map: stencil([['HANGAR', 150, 0.55]], 1024, 150, '#e2e8f0', '#334155'), roughness: 0.7 })); hl.position.set(0, 7.9, Z1 + 20.62); g.add(hl);
        for (const s of [-1, 1]) { bx('anthrazit', 5, 4, 6, s * 15.5, -6, Z1 + 6); bx('gelb', 0.3, 0.6, 6.2, s * 18.1, -6, Z1 + 6); }
        this.caps.push([V3(0, 0, Z1), V3(0, 0, Z1 + 19), 14.5]);
        this.hangar = new THREE.Group(); g.add(this.hangar);
        // ---- Heckkuppel (-z) mit Antennenmast und Schüssel ----
        teil('heckkuppel');
        const cap = new THREE.SphereGeometry(R, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2); cap.applyMatrix4(new THREE.Matrix4().compose(V3(0, 0, Z0), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(0, 0, -1)), V3(1, 0.42, 1))); put('rumpf', uvs(cap, 8, 3));
        put('rumpfD', cyl(4, V3(0, 0, Z0 - 5.5), V3(0, 0, Z0 - 9), 24)); truss(V3(0, 0, Z0 - 9), V3(0, 0, Z0 - 26), 2, 'anthrazit', 0.15);
        const dish = new THREE.SphereGeometry(5, 32, 10, 0, Math.PI * 2, 0, 0.75); dish.rotateX(Math.PI / 2); dish.translate(0, 0, Z0 - 27); put('lack', dish); rod('metall', V3(0, 0, Z0 - 26), V3(0, 0, Z0 - 31), 0.2);
        navs.push([V3(0, 0, Z0 - 31.5), 0xffffff]);
        // ---- Großer Ring (Ø 152 m) als Gitterring mit Laufröhre ----
        const RR = STATION.ring.radius, RT = STATION.ring.rohr; this.ringR = RR; this.ringX = 0; teil('ring');          // Ring: innen 66 m, außen 76 m
        const tube = new THREE.TorusGeometry(RR, RT, 16, 220); tube.rotateY(Math.PI / 2); put('rumpf', uvs(tube, 120, 2));
        const gap = 0.16;                                                                   // an den Rumpfenden ist der Ring an den Modulen befestigt
        for (const dr of [-6.4, 6.4]) for (const dx of [-3.2, 3.2]) for (const a0 of [gap, Math.PI + gap]) { const t = new THREE.TorusGeometry(RR + dr, 0.28, 6, 110, Math.PI - 2 * gap); t.rotateZ(a0); t.rotateY(Math.PI / 2); t.translate(dx, 0, 0); put('anthrazit', t); }
        put('rumpfD', new THREE.BoxGeometry(9, 9, 8).translate(0, 0, -RR)); truss(V3(0, 0, Z0 - 4), V3(0, 0, -RR + 4), 3, 'anthrazit', 0.22);
        for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, cy = Math.sin(a), cz = Math.cos(a); if (Math.abs(cz) > 0.985) continue; for (const dx of [-3.2, 3.2]) rod('anthrazit', V3(dx, cy * (RR - 6.4), cz * (RR - 6.4)), V3(dx, cy * (RR + 6.4), cz * (RR + 6.4)), 0.2, 5);
            const b2 = i + 0.5, a2 = b2 / 96 * Math.PI * 2; rod('anthrazit', V3(-3.2, cy * (RR + 6.4), cz * (RR + 6.4)), V3(3.2, Math.sin(a2) * (RR + 6.4), Math.cos(a2) * (RR + 6.4)), 0.15, 5); rod('anthrazit', V3(-3.2, cy * (RR - 6.4), cz * (RR - 6.4)), V3(3.2, Math.sin(a2) * (RR - 6.4), Math.cos(a2) * (RR - 6.4)), 0.15, 5); }
        // ---- 6 Speichen im 60°-Takt (Bild 22, Rückansicht) mit Knoten am Ring ----
        STATION.speichen.forEach((w, i) => { const a = w * Math.PI / 180, sy = Math.sin(a), sz = Math.cos(a), t0 = Math.min(R / Math.max(Math.abs(sy), 1e-3), Z1 + 2), y = sy * RR, z = sz * RR;
            const m = new THREE.BoxGeometry(12, 12, 10); m.applyMatrix4(new THREE.Matrix4().compose(V3(0, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-a, 0, 0)), V3(1, 1, 1))); put('rumpfD', m);
            const A = V3(0, sy * t0, sz * t0), B = V3(0, sy * (RR - RT), sz * (RR - RT)); truss(A, B, 4.2, 'anthrazit', 0.3); this.caps.push([A, B, 3.2]);
            navs.push([V3(0, sy * (RR + 7), sz * (RR + 7)), i % 2 ? 0xef4444 : 0xffffff]); teil('speiche', 'speiche-' + w); });
        // Mast oben und unten, Diagonalstreben zu den Rumpfenden
        const lamp = new THREE.SphereGeometry(3.2, 24, 16); lamp.translate(0, R + 16, -12); put('lack', lamp); rod('metall', V3(0, R, -12), V3(0, R + 13, -12), 0.5);
        // ---- Solarflügel an Auslegern (zur Sonne geneigt) ----
        const tilt = Math.atan2(SUN_DIR.z, SUN_DIR.y) * 0.4;
        for (const { z, seite: s } of STATION.solarausleger) {
            const y = s > 0 ? 24 : 6, x0 = s > 0 ? 6 : -(R - 1), L = 24 + STATION.fluegelJeAusleger * 10;
            if (s > 0) rod('anthrazit', V3(6, R - 1, z), V3(6, y, z), 0.6, 8);
            truss(V3(x0, y, z), V3(s * L, y, z), 1.8, 'anthrazit', 0.16);
            for (let k = 0; k < STATION.fluegelJeAusleger; k++) { const x = s * (26 + k * 10); for (const sz of [-1, 1]) { const p = uvs(new THREE.BoxGeometry(8, 0.12, 16), 2, 5); p.rotateX(tilt); p.translate(x, y, z + sz * 9.5); put('solar', p); rod('metall', V3(x, y, z), V3(x, y, z + sz * 17.5), 0.12, 5); }
                teil('solarfluegel', `solar-${z}-${s}-${k}`); }
            this.caps.push([V3(x0, y, z), V3(s * L, y, z), 2.5]);
        }
        // ---- Vier Abgabeports: Gehäuse, Trichter, grüne Ringe, Schilder ----
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x8a9098, side: THREE.DoubleSide });
        PZ.forEach((z, k) => {
            const hx = R + 1.6; teil('abgabeport', 'port-' + (k + 1));
            const oct = new THREE.CylinderGeometry(7.6, 7.6, 3.4, 8, 1, false); oct.rotateZ(Math.PI / 2); oct.rotateX(Math.PI / 8); oct.translate(hx, 0, z); put('rumpfD', uvs(oct, 6, 1));
            const fun = new THREE.LatheGeometry([V3(2.2, -8, 0), V3(2.4, -5, 0), V3(4.2, -2.4, 0), V3(5.6, -0.4, 0), V3(5.8, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(hx + 1.75, 0, z); own(fun, funMat);
            const ring = new THREE.TorusGeometry(6.1, 0.38, 10, 64); ring.rotateY(Math.PI / 2); ring.translate(hx + 1.85, 0, z); this.portRings.push(own(ring, M.gruen.clone(), false));
            const rim = new THREE.TorusGeometry(6.9, 0.55, 10, 8); rim.rotateY(Math.PI / 2); rim.rotateX(Math.PI / 8); rim.translate(hx + 1.7, 0, z); put('anthrazit', rim);
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshStandardMaterial({ map: stencil([['PORT ' + (k + 1), 120, 0.42], ['ABGABE', 54, 0.82]], 512, 200, '#111827', 'rgba(234,168,27,1)'), roughness: 0.7 }));
            lbl.position.set(hx + 0.4, 9.6, z); lbl.rotation.y = Math.PI / 2; lbl.rotateX(-0.6); g.add(lbl);
            this.caps.push([V3(R, 0, z), V3(R + 2, 0, z), 6.2]);
        });
        // ---- Seitenmodule (Bild 22): vorne das Schleusenmodul mit der Luftschleuse, hinten das Antennenmodul mit Nabe ----
        for (const sm of STATION.seitenmodule) { const sx = sm.seite, r = sm.radius, X1 = sx * sm.ende, X0 = sx * (R - 3);
            put('rumpf', uvs(cyl(r, V3(X0, 0, 0), V3(X1, 0, 0), 40), r * 2 * Math.PI / 6, Math.abs(X1 - X0) / 6));
            for (let x = R + 2; x < sm.ende - 1; x += 5) { const t = new THREE.TorusGeometry(r + 0.15, 0.35, 8, 40); t.rotateY(Math.PI / 2); t.translate(sx * x, 0, 0); put('anthrazit', t); }
            const end = new THREE.TorusGeometry(r + 0.3, 0.7, 10, 8); end.rotateY(Math.PI / 2); end.rotateX(Math.PI / 8); end.translate(X1, 0, 0); put('rumpfD', end);
            for (const a of [0.5, -0.5]) put('gelb', new THREE.BoxGeometry(sm.ende - R - 4, 0.35, 0.3).translate(sx * (R + sm.ende) / 2, Math.sin(a) * (r + 0.12), Math.cos(a) * (r + 0.12)));
            this.caps.push([V3(sx * R, 0, 0), V3(X1 - sx * r * 0.6, 0, 0), r + 0.8]); teil('seitenmodul', sm.id);   // runde Kappe endet knapp vor der Schleusentür
            if (sx < 0) {                                                       // Antennenmodul: Nabe, zwei Schüsseln, Antennenstab
                put('rumpfD', cyl(r + 1.5, V3(X1, 0, 0), V3(X1 - 3, 0, 0), 40)); put('anthrazit', cyl(r - 2, V3(X1 - 3, 0, 0), V3(X1 - 4, 0, 0), 32));
                for (const sz of [-1, 1]) { const foot = V3(X1 - 2, 0, sz * (r + 1)), top = foot.clone().add(V3(-4, 0, sz * 4)); rod('metall', foot, top, 0.3, 8);
                    const d = new THREE.SphereGeometry(4, 28, 8, 0, Math.PI * 2, 0, 0.8); d.applyMatrix4(new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(-0.7, 0, sz * 0.7).normalize()), V3(1, 1, 1))); put('lack', d); }
                rod('metall', V3(X1 - 4, 0, 0), V3(X1 - 16, 0, 0), 0.25, 6); navs.push([V3(X1 - 16.5, 0, 0), 0xef4444]);
            }
        }
        // ---- Luftschleuse am Ende des Schleusenmoduls ----
        teil('luftschleuse'); const AX = SX;
        bx('rumpfD', 4, 9, 9, AX - 1.2, 0, 0); bx('anthrazit', 4.4, 1, 9.4, AX - 1.2, 4.7, 0); bx('anthrazit', 4.4, 1, 9.4, AX - 1.2, -4.7, 0);
        bx('gelb', 0.5, 6.6, 0.6, AX + 0.8, 0, -2.6); bx('gelb', 0.5, 6.6, 0.6, AX + 0.8, 0, 2.6); bx('gelb', 0.5, 0.6, 5.8, AX + 0.8, 3.3, 0);
        this.doorL = own(new THREE.BoxGeometry(0.3, 5.6, 2.3), M.lackG); this.doorL.position.set(AX + 0.85, -0.2, -1.15);
        this.doorR = own(new THREE.BoxGeometry(0.3, 5.6, 2.3), M.lackG); this.doorR.position.set(AX + 0.85, -0.2, 1.15);
        put('warn', uvs(new THREE.BoxGeometry(0.32, 0.4, 5), 1, 6).translate(AX + 0.95, -3.2, 0));
        this.alLight = own(new THREE.BoxGeometry(0.2, 0.25, 4.6), M.gruen.clone(), false); this.alLight.position.set(AX + 1.0, 3.85, 0);
        const alt = stencil([['LUFTSCHLEUSE', 110, 0.5]], 768, 180, '#111827', 'rgba(234,168,27,1)');
        const alSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.5), new THREE.MeshStandardMaterial({ map: alt, emissive: 0xffffff, emissiveMap: alt, emissiveIntensity: 0.35, roughness: 0.6 }));
        alSign.position.set(AX + 0.8, 5.9, 0); alSign.rotation.y = Math.PI / 2; g.add(alSign);
        // ---- Schriftzug ----
        teil('schriftzug');
        const nameTex = stencil([['WERTSTOFFHOF  ORBIT 1', 150, 0.42], ['ORBITAL SALVAGE & RECYCLING', 60, 0.82]], 2048, 300, '#2b3036');
        const name = new THREE.Mesh(new THREE.PlaneGeometry(50, 7.3), new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
        const na = 1.0; name.position.set(Math.cos(na) * (R + 0.25), Math.sin(na) * (R + 0.25), 0); name.rotation.set(0, Math.PI / 2, 0); name.rotateX(-na); g.add(name);
        // ---- Frachtdeck oben mit Containern und Kränen ----
        teil('frachtdeck');
        bx('anthrazit', 18, 1.2, 42, 0, R + 0.4, 26); for (const s of [-1, 1]) bx('gelb', 0.4, 0.8, 42, s * 9, R + 1.3, 26);
        const CC = ['cBlau', 'cOrange', 'cGrau', 'cWeiss', 'cBlau', 'cOrange'];
        let ci = 0; for (let row = 0; row < 6; row++) for (let col = 0; col < 3; col++) { const hgt = 1 + ((row * 7 + col * 3) % 2); for (let lv = 0; lv < hgt; lv++) { const c = new THREE.BoxGeometry(4.6, 2.6, 6.2); c.translate(-5 + col * 5, R + 2.4 + lv * 2.65, 7.5 + row * 6.8); put(CC[ci++ % CC.length], uvs(c, 2.4, 1)); } }
        for (const [x, z, ry] of STATION.kraene) { teil('kran', `kran-${z}`); const b0 = V3(x, R + 1, z); rod('gelb', b0, b0.clone().add(V3(0, 11, 0)), 0.5, 8); const top = b0.clone().add(V3(0, 11, 0)), tip = top.clone().add(V3(Math.sin(ry) * 14, 3, Math.cos(ry) * 14)); truss(top, tip, 1.1, 'gelb', 0.12); rod('metall', tip, tip.clone().add(V3(0, -6, 0)), 0.06, 4); navs.push([tip.clone(), 0xfacc15]); }
        this.caps.push([V3(0, R + 6, 8), V3(0, R + 6, 46), 8]);
        // Container unten
        for (let i = 0; i < 6; i++) { const c = new THREE.BoxGeometry(4.6, 2.6, 9.6); c.translate(-2.4 + (i % 2) * 4.8, -R - 1.6 - Math.floor(i / 4) * 2.65, 6 + (Math.floor(i / 2) % 2) * 10.2); put(CC[(i + 2) % CC.length], uvs(c, 2.4, 1.3)); }
        bx('anthrazit', 12, 0.8, 24, 0, -R - 0.1, 11);
        // Andockkragen oben (grün)
        // Vier Andockschleusen (Rückseite, -x) mit leuchtenden Kragen
        for (const z of STATION.andockschleusen) { teil('andockschleuse', 'dock-' + z); put('rumpfD', cyl(3.4, V3(-R + 1, 0, z), V3(-R - 8, 0, z), 28)); put('anthrazit', cyl(3.9, V3(-R - 7, 0, z), V3(-R - 8.4, 0, z), 28));
            const t = new THREE.TorusGeometry(3.5, 0.35, 10, 40); t.rotateY(Math.PI / 2); t.translate(-R - 8.5, 0, z); this.portRings.push(own(t, M.gruen.clone(), false)); put('glas', new THREE.CircleGeometry(3.0, 28).rotateY(-Math.PI / 2).translate(-R - 8.45, 0, z)); this.caps.push([V3(-R, 0, z), V3(-R - 8.5, 0, z), 4]); }
        // ---- Sprungtor ----
        const gate = this.gate = new THREE.Group(); gate.position.copy(V3(38, 24, 112)); gate.lookAt(0, 0, 60); gate.visible = false; g.add(gate);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, blk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.6), M.dunkel); blk.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0); blk.rotation.z = a; blk.castShadow = true; gate.add(blk);
            const em = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.65), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xa78bfa, emissiveIntensity: 3 })); em.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0); em.rotation.z = a + Math.PI / 2; gate.add(em); }
        gate.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.35, 10, 64), M.metall));
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU), a = atan(vU.y, vU.x); float s = sin(a*6. + r*14. - t*3.)*.5+.5; float e = smoothstep(1.,.2,r); vec3 c = mix(vec3(.35,.2,.9), vec3(.6,.85,1.), s) * e * (.35 + s*.5); gl_FragColor = vec4(c*1.6, e*.8); }' }));
        gate.add(this.gateCore);
        // ---- Zusammenfügen (wenige Zeichenaufrufe) ----
        Object.entries(byMat).forEach(([k, list]) => own(mergeGeometries(list, false), M[k], k !== 'glas'));
        // ---- Positionslichter und Arbeitsscheinwerfer ----
        this.blink = [];
        navs.push([V3(R + 1, 9, Z0 + 3), 0xef4444], [V3(R + 1, 9, Z1 - 3), 0x22c55e], [V3(0, R + 1.5, Z1 + 20), 0xffffff], [V3(0, RR + 3, 0), 0xef4444], [V3(0, -RR - 3, 0), 0xef4444], [V3(52, 6, 40), 0xef4444], [V3(-52, 6, 40), 0x22c55e], [V3(-52, 6, -36), 0x22c55e]);
        navs.forEach(([p, c], i) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(4, 4, 1); g.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); g.add(b); this.blink.push([s, b, i * 0.6]); });
        for (const [x, y, z] of [[8, R + 1.5, 6], [-8, R + 1.5, 46], [R + 2, 10, -33], [R + 2, 10, 33], [0, -R - 1, 0]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.position.set(x, y, z); s.scale.set(3, 3, 1); g.add(s); }
        this.dock = DOCK.clone(); this.t = 0; this.doorOpen = 0; this.doorWant = 0;
        this.capsBasis = this.caps.length; this.modGruppe = new THREE.Group(); g.add(this.modGruppe); this.modKey = null; this.leds = [];
        g.updateMatrixWorld(true);
    }
    // ---- Teil 2, T2-3: Stations-Module außen (Stufen aus dem Stationsbetrieb) ----
    // Gewächshäuser (60°), Wohnkapseln (120°), Batteriekästen (240°) und Wassertanks (300°) sitzen außen am Ring zwischen den Speichen;
    // zusätzliche Solarflügel verlängern die Ausleger, der Reaktor hängt unter dem Rumpf, das Lagermodul stapelt Container auf dem Rumpf.
    ausbau(mod = {}) {
        const key = JSON.stringify(mod); if (key === this.modKey) return; this.modKey = key;
        const G0 = this.modGruppe, M = this.M; G0.clear(); this.caps.length = this.capsBasis; this.leds = []; const MP = this.modPunkte = {};
        const merk = (teil, p, n) => { (MP[teil] = MP[teil] || []).push({ p: p.clone(), n: n.clone() }); };
        const R = HR, RR = STATION.ring.radius, RT = STATION.ring.rohr, lv = id => mod[id] | 0;
        const mesh = (geo, m, p, q) => { const o = new THREE.Mesh(geo, m); if (p) o.position.copy(p); if (q) o.quaternion.copy(q); o.castShadow = o.receiveShadow = true; G0.add(o); return o; };
        const glas = this.hydroGlas || (this.hydroGlas = new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x86efac, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.3 }));
        const fenster = this.wohnLicht || (this.wohnLicht = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe6b0, emissiveIntensity: 2.4 }));
        const reaktorGlut = this.reaktorGlut || (this.reaktorGlut = new THREE.MeshStandardMaterial({ color: 0x02060a, emissive: 0x67e8f9, emissiveIntensity: 2.6 }));
        const ringPunkt = (grad, ab) => { const a = grad * Math.PI / 180; return { p: V3(0, Math.sin(a) * (RR + RT + ab), Math.cos(a) * (RR + RT + ab)), n: V3(0, Math.sin(a), Math.cos(a)), t: V3(0, Math.cos(a), -Math.sin(a)) }; };
        const entlang = t => new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), t);
        const kapsel = (grad, r, len, ab = 0) => { const P = ringPunkt(grad, r + 1.2 + ab); this.caps.push([P.p.clone().addScaledVector(P.t, -len / 2), P.p.clone().addScaledVector(P.t, len / 2), r + 0.4]); return P; };
        const hals = P => mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.6, 12), M.anthrazit, P.p.clone().addScaledVector(P.n, -(P.p.length() - RR - RT) / 2 - 0.2), entlang(P.n));
        // Hydrokultur: Gewächshäuser mit grün leuchtenden Fensterbändern
        for (let i = 0; i < lv('hydro'); i++) { const P = kapsel(60 + (i - 1.5) * 8, 3, 7.5), q = entlang(P.t);
            mesh(new THREE.CylinderGeometry(3, 3, 7.5, 28), M.lack, P.p, q); hals(P); merk('hydro', P.p.clone().addScaledVector(P.n, 3), P.n);
            for (const w of [-0.7, 0, 0.7]) { const o = mesh(new THREE.CylinderGeometry(3.05, 3.05, 1.6, 28, 1, true, w + Math.PI * 0.75, 0.55), glas, P.p, q); o.castShadow = false; }
            for (const d of [-3.8, 3.8]) mesh(new THREE.TorusGeometry(3.05, 0.25, 8, 28), M.anthrazit, P.p.clone().addScaledVector(P.t, d), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), P.t)); }
        // Wohnmodul: Kapseln mit erleuchteten Fenstern
        for (let i = 0; i < lv('wohn'); i++) { const P = kapsel(120 + (i - 1.5) * 8.5, 3.4, 8.5), q = entlang(P.t);
            mesh(new THREE.CylinderGeometry(3.4, 3.4, 8.5, 28), M.rumpf, P.p, q); hals(P); merk('wohn', P.p.clone().addScaledVector(P.n, 3.4), P.n);
            const quer = V3(0, 0, 0).crossVectors(P.t, P.n).normalize();
            for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.8, 0.5, 0.12), fenster, P.p.clone().addScaledVector(P.t, k * 1.05).addScaledVector(quer, sd * 3.42).addScaledVector(P.n, 0.6), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), quer.clone().multiplyScalar(sd)));
            for (const d of [-4.25, 4.25]) mesh(new THREE.TorusGeometry(3.45, 0.3, 8, 28), M.gelb, P.p.clone().addScaledVector(P.t, d), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), P.t)); }
        // Batteriebank: Kästen mit grünen Ladeleisten
        for (let i = 0; i < lv('batterie'); i++) { const P = kapsel(240 + (i - 1.5) * 7, 2.2, 7), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, 0).crossVectors(P.t, P.n), P.n, P.t));
            mesh(new THREE.BoxGeometry(4.4, 3.4, 7), M.anthrazit, P.p, q); hals(P); merk('batterie', P.p.clone().addScaledVector(P.n, 1.7), P.n);
            for (const d of [-2.2, 0, 2.2]) { const l = mesh(new THREE.BoxGeometry(4.5, 0.25, 0.3), this.ledMat || (this.ledMat = M.gruen.clone()), P.p.clone().addScaledVector(P.t, d).addScaledVector(P.n, 0.6), q); l.castShadow = false; this.leds.push(l); } }
        // Wasser-Recycler: kugelige Tanks mit blauem Band
        for (let i = 0; i < lv('recycler'); i++) { const P = kapsel(300 + (i - 1) * 8, 3, 6);
            mesh(new THREE.SphereGeometry(3, 24, 16), M.lack, P.p); hals(P); merk('recycler', P.p.clone().addScaledVector(P.n, 3), P.n); mesh(new THREE.TorusGeometry(3.02, 0.35, 8, 32), M.lackB, P.p, new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), P.t)); }
        // Solarflügel: weitere Flügelpaare außen an den Auslegern
        const tilt = Math.atan2(SUN_DIR.z, SUN_DIR.y) * 0.4, extra = [0, 0, 0, 0];
        for (let i = 0; i < lv('solar'); i++) { const a = i % 4, { z, seite: sd } = STATION.solarausleger[a], y = sd > 0 ? 24 : 6, k = STATION.fluegelJeAusleger + extra[a]++, x = sd * (26 + k * 10);
            for (const sz of [-1, 1]) { const p = uvs(new THREE.BoxGeometry(8, 0.12, 16), 2, 5); p.rotateX(tilt); p.translate(x, y, z + sz * 9.5); mesh(p, M.solar); mesh(cyl(0.12, V3(x, y, z), V3(x, y, z + sz * 17.5), 5), M.metall); } }
        extra.forEach((n, a) => { if (!n) return; const { z, seite: sd } = STATION.solarausleger[a], y = sd > 0 ? 24 : 6, L0 = 24 + STATION.fluegelJeAusleger * 10, L1 = L0 + n * 10;
            for (const [dy, dz] of [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]]) mesh(cyl(0.16, V3(sd * L0, y + dy, z + dz), V3(sd * L1, y + dy, z + dz), 6), M.anthrazit);
            this.caps.push([V3(sd * L0, y, z), V3(sd * L1, y, z), 2.5]); });
        // Reaktor unter dem Rumpf: Druckbehälter mit leuchtenden Ringen, Kühlflächen je Stufe
        if (lv('reaktor')) { const y = -R - 6.5, z0 = -46, z1 = -26, zm = (z0 + z1) / 2;
            mesh(cyl(4, V3(0, y, z0), V3(0, y, z1), 32), M.rumpfD); for (const zz of [z0, z1]) mesh(new THREE.SphereGeometry(4, 24, 12), M.rumpfD, V3(0, y, zz));
            mesh(cyl(1, V3(0, -R + 0.5, zm), V3(0, y + 3.5, zm), 12), M.anthrazit);
            for (let i = 0; i < lv('reaktor'); i++) { const t = new THREE.TorusGeometry(4.08, 0.35, 8, 40); const o = mesh(t, reaktorGlut, V3(0, y, zm + (i - (lv('reaktor') - 1) / 2) * 4)); o.castShadow = false; }
            for (let i = 0; i < 2 * lv('reaktor'); i++) { const sd = i % 2 ? 1 : -1, zz = zm + (Math.floor(i / 2) - (lv('reaktor') - 1) / 2) * 6.5; const p = uvs(new THREE.BoxGeometry(12, 0.25, 5.6), 3, 1.4); p.translate(sd * 11, y, zz); mesh(p, M.kuehler); mesh(cyl(0.2, V3(sd * 4, y, zz), V3(sd * 5, y, zz), 6), M.metall); }
            this.caps.push([V3(0, y, z0), V3(0, y, z1), 4.4]); for (const zz of [z0 + 4, zm, z1 - 4]) merk('reaktor', V3(0, y - 4, zz), V3(0, -1, 0)); }
        // Raffinerie: Schmelzofen-Kapsel am Ring neben den Wassertanks, glühende Öffnung
        if (lv('raffinerie')) { const P = kapsel(320, 3.2, 7), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, 0).crossVectors(P.t, P.n), P.n, P.t)), glut = this.ofenGlut || (this.ofenGlut = new THREE.MeshStandardMaterial({ color: 0x1a0500, emissive: 0xff7a1a, emissiveIntensity: 3 }));
            mesh(new THREE.BoxGeometry(5, 4.4, 7), M.rumpfD, P.p, q); hals(P); const o = mesh(new THREE.BoxGeometry(2.4, 0.3, 4), glut, P.p.clone().addScaledVector(P.n, 2.25), q); o.castShadow = false;
            for (let k = 0; k < lv('raffinerie'); k++) mesh(cyl(0.6, P.p.clone().addScaledVector(P.n, 2.2).addScaledVector(P.t, -2.5 + k * 2.5), P.p.clone().addScaledVector(P.n, 5.5).addScaledVector(P.t, -2.5 + k * 2.5), 12), M.anthrazit); }
        // Strahlungsschild (T2-6): bleigraue Schalen um die Außenseite des Ringrohrs, je Stufe mehr, mit gelben Rändern; frei bleiben die Stellen der Kapseln
        if (lv('schild')) { const frei = [60, 120, 240, 300, 320], m4 = new THREE.Matrix4(), bogen = [-0.58 * Math.PI, 1.16 * Math.PI];
            if (!this.schildM) { this.schildM = M.anthrazit.clone(); this.schildM.color.setHex(0x646c76); this.schildM.side = THREE.DoubleSide; this.schildRand = M.gelb.clone(); this.schildRand.side = THREE.DoubleSide; }
            const schale = new THREE.CylinderGeometry(RT + 0.4, RT + 0.4, 5.4, 20, 1, true, ...bogen), rand = new THREE.CylinderGeometry(RT + 0.5, RT + 0.5, 0.32, 20, 1, true, ...bogen);
            const stellen = []; for (let k = 0; k < 60; k++) { const g = k * 6 + 3; if (frei.every(f => Math.abs(((g - f + 540) % 360) - 180) > 15)) stellen.push(g); }
            const n = Math.min(stellen.length, [0, 14, 26, 38][lv('schild')]), schritt = stellen.length / n;
            for (let i = 0; i < n; i++) { const P = ringPunkt(stellen[Math.floor(i * schritt)], -RT), q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(V3(0, 0, 0).crossVectors(P.t, P.n), P.t, P.n));
                mesh(schale, this.schildM, P.p, q); for (const d of [-2.6, 2.6]) mesh(rand, this.schildRand, P.p.clone().addScaledVector(P.t, d), q); } }
        // Antrieb: Triebwerksring am Heck mit Ionentriebwerken (je Stufe größer, ab Stufe 2 vier Düsen)
        if (lv('antrieb')) { const n = lv('antrieb'), Z0 = STATION.rumpf.von, zr = Z0 + 3, rr = R + 4.5, gr = 1.7 + n * 0.3, blau = this.ionGlut || (this.ionGlut = new THREE.MeshStandardMaterial({ color: 0x020814, emissive: 0x60a5fa, emissiveIntensity: 3 }));
            const ring = new THREE.TorusGeometry(rr, 1.1, 10, 72); ring.translate(0, 0, zr); mesh(ring, M.rumpfD);
            const winkel = n >= 2 ? [0.25, 0.75, 1.25, 1.75] : [0.25, 1.25];
            for (const w of winkel) { const a = w * Math.PI, x = Math.cos(a) * (rr + gr * 0.6), y = Math.sin(a) * (rr + gr * 0.6);
                mesh(cyl(gr, V3(x, y, zr + 4), V3(x, y, zr - 3), 24), M.anthrazit); mesh(along(new THREE.CylinderGeometry(gr * 1.25, gr * 0.85, 1, 24, 1, true), V3(x, y, zr - 3), V3(x, y, zr - 6.5)), M.metall);
                const glut = mesh(new THREE.CircleGeometry(gr * 1.05, 24), blau, V3(x, y, zr - 6.3), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(0, 0, -1))); glut.castShadow = false;
                mesh(cyl(0.5, V3(Math.cos(a) * (R + 0.5), Math.sin(a) * (R + 0.5), zr), V3(x, y, zr), 8), M.anthrazit);
                this.caps.push([V3(x, y, zr + 4), V3(x, y, zr - 6.5), gr * 1.3]); } }
        // Lagermodul: Container-Gestell oben auf dem Rumpf (je Stufe 2 × 2 Container)
        const CC = [M.cBlau, M.cOrange, M.cGrau, M.cWeiss];
        for (let i = 0; i < lv('lager'); i++) { const z = -48 + i * 7; mesh(new THREE.BoxGeometry(11, 0.6, 6.8), M.anthrazit, V3(-2.4, R + 0.3, z));
            for (let c = 0; c < 4; c++) { const geo = uvs(new THREE.BoxGeometry(4.6, 2.6, 6.2), 2.4, 1); mesh(geo, CC[(i + c) % 4], V3(-4.8 + (c % 2) * 4.8, R + 1.9 + Math.floor(c / 2) * 2.65, z)); }
            this.caps.push([V3(-2.4, R + 3, z - 3), V3(-2.4, R + 3, z + 3), 5.5]); }
        G0.updateMatrixWorld(true);
    }
    update(dt, state) {
        this.t += dt; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.portRings.forEach((r, k) => { r.material.emissiveIntensity = 0.9 + (0.5 + 0.5 * Math.sin(this.t * 3 + k)) * 0.9; });
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.hangarField.material.emissiveIntensity = 0.45 + pulse * 0.3;
        if (state.betrieb) this.ausbau(state.betrieb.mod || {}); if (this.ledMat) this.ledMat.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(this.t * 1.6));
        this.doorOpen += (this.doorWant - this.doorOpen) * Math.min(1, dt * 3); this.doorL.position.z = -1.15 - this.doorOpen * 2.2; this.doorR.position.z = 1.15 + this.doorOpen * 2.2;
        this.alLight.material.emissive.setHex(this.doorWant ? 0xfacc15 : 0x4ade80);
    }
    // Spieler aus der Station herausschieben (Kapseln und Ring, in Stationskoordinaten)
    // Teil 2 (T2-5): wo ein Schaden sitzt → { p, n } in Weltkoordinaten
    schadenPunkt(sc) {
        const R = HR, L = (this.modPunkte || {})[sc.teil]; let p, n;
        if (L && L.length) { const e = L[sc.i % L.length]; p = e.p.clone(); n = e.n.clone(); }
        else if (sc.teil === 'solar') { const k = sc.s % 12, a = STATION.solarausleger[k % 4], y = a.seite > 0 ? 24 : 6, x = a.seite * (26 + (Math.floor(k / 4) % STATION.fluegelJeAusleger) * 10); p = V3(x, y + 0.3, a.z + (k % 2 ? 9.5 : -9.5)); n = V3(0, 1, 0); }
        else { const w = (sc.s % 360) * Math.PI / 180, z = STATION.rumpf.von + 8 + (sc.s % 97) / 97 * (STATION.rumpf.bis - STATION.rumpf.von - 16); n = V3(Math.cos(w), Math.sin(w), 0); p = n.clone().multiplyScalar(R + 0.3).setZ(z); }
        return { p: this.group.localToWorld(p), n: n.applyQuaternion(this.group.quaternion) };
    }
    // Teil 2: trifft ein Strahl die Station? (Reparaturgerät) → Trefferpunkt in Weltkoordinaten oder null
    trifft(origin, dir, range) {
        const o = this.group.worldToLocal(origin.clone()), d = dir.clone().applyQuaternion(ROT.clone().invert()), p = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3();
        for (let t = 0; t <= range; t += 0.4) { p.copy(o).addScaledVector(d, t);
            for (const [a, b, r] of this.caps) { ab.subVectors(b, a); ap.subVectors(p, a); const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, k); if (p.distanceTo(q) < r) return this.group.localToWorld(p.clone()); }
            const rr = Math.hypot(p.y, p.z) || 1e-4; q.set(this.ringX, p.y / rr * this.ringR, p.z / rr * this.ringR); if (p.distanceTo(q) < 7) return this.group.localToWorld(p.clone()); }
        return null;
    }
    collide(p, vel, pad = 0) {
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const [a, b, r] of this.caps) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r + pad && d > 1e-4) push(n.multiplyScalar(1 / d), r + pad - d); }
        // Wohnring (Torus um die X-Achse bei x = ringX)
        const rr = Math.hypot(lp.y, lp.z) || 1e-4; q.set(this.ringX, lp.y / rr * this.ringR, lp.z / rr * this.ringR); n.subVectors(lp, q); const d = n.length(); if (d < 7 + pad && d > 1e-4) push(n.multiplyScalar(1 / d), 7 + pad - d);
        if (hit) { p.copy(this.group.localToWorld(lp)); vel.copy(lv.applyQuaternion(ROT)); }
    }
    nearestPort(p) { let best = PORTS[0], bd = Infinity; for (const q of PORTS) { const d = p.distanceToSquared(q); if (d < bd) { bd = d; best = q; } } return best; }
    inRecycler(p) { return PORTS.some(q => p.distanceTo(q) < 5.2); }
    atAirlock(p) { return p.distanceTo(AIRLOCK) < 9; }
    // Ladefeld: an der Schleuse und den Abgabeports lädt der Anzug-Akku
    imLadefeld(p) { return p.distanceTo(AIRLOCK) < 45 || PORTS.some(q => p.distanceTo(q) < 30); }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 6; }
}
