// Astro räumt auf – „Wertstoffhof Orbit 1“, die große Station: Hauptrumpf mit vier Abgabeports, Luftschleuse, Hangar mit Tor,
// rotierendem Wohnring, Solarmasten, Kühlern, Lagercontainern und Schriftzug. Dazu Zusammenstöße und Zonen (Ports, Schleuse, Sprungtor).
// Gebaut in eigenen Koordinaten: +X zeigt zu den Sektoren (Sektor 1), Y nach oben, der Rumpf liegt entlang Z.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { prep } from './models.js';

const ANG = 0.35;
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ANG);     // lokal +X → Richtung Sektor 1
const L2W = v => v.clone().applyQuaternion(ROT);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const PORTS = [-33, -13, 13, 33].map(z => L2W(V3(19.5, 0, z)));                          // Mündungen der Abgabeports
export const REC_POS = PORTS[1];                                                              // (für alte Aufrufe)
export const AIRLOCK = L2W(V3(21.5, 0, 0));                                                     // vor der äußeren Schleusentür
export const SPAWN = L2W(V3(40, 3, 0));
export const GATE_POS = L2W(V3(30, 22, -88));
export const DOCK = L2W(V3(0, 0, 62));                                                          // Hangartor (Drohnen)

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
        this.scene = scene; const g = this.group = new THREE.Group(); g.quaternion.copy(ROT); scene.add(g); this.caps = [];
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('lack', { repeat: 1, ao: true, color: 0xd9dcdf, env: 0.8 }),
            lackG: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }), lackO: pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }), lackB: pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }),
            glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x8fb0e0, emissiveIntensity: 0.5, envMapIntensity: 1.5 }),
            gruen: new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), weisslicht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 3 }),
        };
        const byMat = {}; const put = (k, geo) => (byMat[k] = byMat[k] || []).push(prep(geo));
        const own = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
        // ---- Hauptrumpf ----
        const R = 12, Z0 = -52, Z1 = 52;
        put('haut', uvs(cyl(R, V3(0, 0, Z0), V3(0, 0, Z1), 48, true), R * 2 * Math.PI / 5, (Z1 - Z0) / 5));
        [Z0, Z1].forEach((z, k) => { const cap = new THREE.SphereGeometry(R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2); cap.applyMatrix4(new THREE.Matrix4().compose(V3(0, 0, z), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(0, 0, k ? 1 : -1)), V3(1, 0.35, 1))); put('lackG', cap); });
        for (let z = Z0 + 6; z < Z1; z += 13) { const t = new THREE.TorusGeometry(R + 0.1, 0.35, 8, 64); t.translate(0, 0, z); put('dunkel', t); }
        // Fensterreihen
        for (let z = -46; z <= 46; z += 4) if (Math.abs(z) > 4) [0.9, -0.9].forEach(a => { const w = new THREE.PlaneGeometry(1.6, 0.9); w.applyMatrix4(new THREE.Matrix4().compose(V3(Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, a, 'ZYX')), V3(1, 1, 1))); put('glas', w); });
        this.caps.push([V3(0, 0, Z0 - 2), V3(0, 0, Z1 + 2), R + 0.8]);
        // ---- Vier Abgabeports (Trichter mit Ring, Nummer, Warnstreifen) ----
        this.portRings = [];
        const funMat = new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x9aa0a8, side: THREE.DoubleSide });
        [-33, -13, 13, 33].forEach((z, k) => {
            const fun = new THREE.LatheGeometry([V3(2, -9, 0), V3(2.2, -6, 0), V3(3.8, -3, 0), V3(5.4, -0.6, 0), V3(5.6, 0, 0)], 40); fun.rotateZ(-Math.PI / 2); fun.translate(19.5, 0, z); own(fun, funMat);
            const band = uvs(new THREE.CylinderGeometry(5.65, 5.65, 0.7, 48, 1, true), 16, 1); band.rotateZ(Math.PI / 2); band.translate(19.2, 0, z); put('warn', band);
            const ring = new THREE.TorusGeometry(5.35, 0.12, 8, 64); ring.rotateY(Math.PI / 2); ring.translate(19.6, 0, z); this.portRings.push(own(ring, M.gruen.clone(), false));
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshStandardMaterial({ map: stencil([['PORT ' + (k + 1), 120, 0.42], ['ABGABE', 54, 0.82]], 512, 200, '#111827', 'rgba(250,204,21,1)'), roughness: 0.7 }));
            lbl.position.set(R + 2.6, 7.2, z); lbl.rotation.y = Math.PI / 2; g.add(lbl);
            put('dunkel', new THREE.BoxGeometry(5, 5, 5).translate(R + 1.5, 0, z));
        });
        // ---- Luftschleuse (Modul mit Tür, Lichtern, Schild) ----
        const al = new RoundedBoxGeometry(8, 7, 7, 3, 0.6); al.translate(R + 3.5, 0, 0); put('lack', al);
        const frame = new THREE.BoxGeometry(0.5, 5.4, 4.4); frame.translate(R + 7.6, 0, 0); put('dunkel', frame);
        this.doorL = own(new THREE.BoxGeometry(0.3, 4.6, 1.8), M.lackG); this.doorL.position.set(R + 7.9, 0, -0.9);
        this.doorR = own(new THREE.BoxGeometry(0.3, 4.6, 1.8), M.lackG); this.doorR.position.set(R + 7.9, 0, 0.9);
        const dstr = uvs(new THREE.BoxGeometry(0.32, 0.4, 3.8), 1, 6); dstr.translate(R + 7.95, -2.1, 0); put('warn', dstr);
        this.alLight = own(new THREE.BoxGeometry(0.2, 0.25, 3.6), M.gruen.clone(), false); this.alLight.position.set(R + 7.95, 2.6, 0);
        const alt = stencil([['LUFTSCHLEUSE', 110, 0.5]], 768, 180, '#e2e8f0', '#1e293b');
        const alSign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshStandardMaterial({ map: alt, emissive: 0xffffff, emissiveMap: alt, emissiveIntensity: 0.6, roughness: 0.6 }));
        alSign.position.set(R + 7.6, 4.3, 0); alSign.rotation.y = Math.PI / 2; g.add(alSign);
        this.caps.push([V3(R, 0, 0), V3(R + 6.5, 0, 0), 4.6]);
        // ---- Großer Schriftzug ----
        const nameTex = stencil([['WERTSTOFFHOF  ORBIT 1', 150, 0.5]], 2048, 260, '#e0e7ff');
        const name = new THREE.Mesh(new THREE.PlaneGeometry(56, 7.1), new THREE.MeshStandardMaterial({ map: nameTex, emissiveMap: nameTex, emissive: 0xc7d2fe, emissiveIntensity: 1.2, transparent: true, roughness: 0.5 }));
        name.position.set(Math.cos(Math.PI / 4) * (R + 0.3), Math.sin(Math.PI / 4) * (R + 0.3), 0); name.rotation.set(0, Math.PI / 2, 0); name.rotateX(-Math.PI / 4); g.add(name);
        // ---- Wohnring (dreht sich) hinter dem Rumpf ----
        const ring = this.ring = new THREE.Group(); ring.position.set(-24, 0, 0); g.add(ring);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 16, 32), M.lackG); hub.rotation.z = Math.PI / 2; hub.position.x = 4; hub.castShadow = hub.receiveShadow = true; ring.add(hub);
        const torus = new THREE.Mesh(uvs(new THREE.TorusGeometry(56, 4.5, 20, 160), 60, 3), M.haut); torus.rotation.y = Math.PI / 2; torus.castShadow = torus.receiveShadow = true; ring.add(torus);
        const tglass = new THREE.Mesh(new THREE.TorusGeometry(56, 4.55, 4, 160), M.glas); tglass.rotation.y = Math.PI / 2; tglass.scale.set(1, 1, 0.22); ring.add(tglass);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const sp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 50, 12), M.dunkel); sp.position.set(0, Math.cos(a) * 30, Math.sin(a) * 30); sp.rotation.x = a; sp.castShadow = true; ring.add(sp); }
        this.ringR = 56; this.ringX = -24;
        // ---- Solarmasten (oben) und Kühler (unten) ----
        [-38, 38].forEach(z => {
            put('dunkel', cyl(0.9, V3(0, R - 1, z), V3(0, 48, z), 12));
            for (let k = 0; k < 4; k++) { const y = 22 + k * 7; [-1, 1].forEach(s => { const p = uvs(new THREE.BoxGeometry(34, 0.06, 5.5), 8, 1.3); p.rotateX(Math.atan2(SUN_DIR.z, SUN_DIR.y) * 0.4); p.translate(s * 18.5, y, z); put('solar', p); }); put('metall', cyl(0.12, V3(-36, y, z), V3(36, y, z), 6)); }
            this.caps.push([V3(0, R, z), V3(0, 48, z), 2]);
            for (let k = 0; k < 3; k++) { const rad = uvs(new THREE.BoxGeometry(16, 0.15, 4), 2, 1); rad.translate(0, -R - 6 - k * 5, z); put('kuehler', rad); }
            put('metall', cyl(0.5, V3(0, -R, z), V3(0, -R - 17, z), 8));
        });
        // ---- Lagercontainer oben auf dem Rumpf ----
        ['lack', 'lackO', 'lack', 'lackB', 'lackO', 'lack', 'lackB', 'lack'].forEach((k, i) => { const b = uvs(new THREE.BoxGeometry(4.4, 3, 6), 0.9, 0.6); b.translate(-4 + (i % 2) * 5, R + 1.8 + Math.floor(i / 4) * 3.1, -24 + (Math.floor(i / 2) % 2) * 6.5); put(k, b); });
        // ---- Antennenschüssel ----
        const dish = new THREE.SphereGeometry(6, 32, 12, 0, Math.PI * 2, 0, 0.8); dish.rotateZ(-Math.PI / 2 + 0.5); dish.translate(-6, R + 10, 8); put('lack', dish); put('metall', cyl(0.4, V3(-4, R, 8), V3(-6, R + 9, 8), 8));
        // ---- Hangar am hinteren Ende (Tor mit Kraftfeld) ----
        const hb = new THREE.BoxGeometry(26, 14, 16); hb.translate(0, 0, Z1 + 6); put('lackG', hb);
        this.hangarField = own(new THREE.PlaneGeometry(18, 9), new THREE.MeshStandardMaterial({ color: 0x0a0f1c, emissive: 0x60a5fa, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), false); this.hangarField.position.set(0, -1, Z1 + 14.05);
        const hs = uvs(new THREE.BoxGeometry(19, 0.6, 0.4), 12, 1); hs.translate(0, -5.8, Z1 + 14.1); put('warn', hs);
        [-1, 1].forEach(s => put('weisslicht', new THREE.BoxGeometry(0.4, 9, 0.3).translate(s * 9.6, -1, Z1 + 14.2)));
        const hl = new THREE.Mesh(new THREE.PlaneGeometry(14, 2), new THREE.MeshStandardMaterial({ map: stencil([['HANGAR', 150, 0.55]], 1024, 150, '#e2e8f0', '#334155'), roughness: 0.7 })); hl.position.set(0, 5.4, Z1 + 14.06); g.add(hl);
        this.caps.push([V3(-9, 0, Z1 + 6), V3(9, 0, Z1 + 6), 8.5]);
        this.hangar = new THREE.Group(); g.add(this.hangar);
        // ---- Sprungtor ----
        const gate = this.gate = new THREE.Group(); gate.position.copy(V3(30, 22, -88)); gate.lookAt(0, 0, 0); gate.visible = false; g.add(gate);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, blk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.6), M.dunkel); blk.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0); blk.rotation.z = a; blk.castShadow = true; gate.add(blk);
            const em = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.65), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xa78bfa, emissiveIntensity: 3 })); em.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0); em.rotation.z = a + Math.PI / 2; gate.add(em); }
        gate.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.35, 10, 64), M.metall));
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU), a = atan(vU.y, vU.x); float s = sin(a*6. + r*14. - t*3.)*.5+.5; float e = smoothstep(1.,.2,r); vec3 c = mix(vec3(.35,.2,.9), vec3(.6,.85,1.), s) * e * (.35 + s*.5); gl_FragColor = vec4(c*1.6, e*.8); }' }));
        gate.add(this.gateCore);
        // ---- Zusammenfügen (wenige Zeichenaufrufe) ----
        Object.entries(byMat).forEach(([k, list]) => own(mergeGeometries(list, false), M[k], k !== 'glas'));
        // ---- Positionslichter ----
        this.blink = [];
        [[V3(0, R + 1, Z0), 0xef4444], [V3(0, R + 1, Z1), 0x22c55e], [V3(0, 48, -38), 0xffffff], [V3(0, 48, 38), 0xffffff], [V3(36, 22, -38), 0xef4444], [V3(-36, 22, 38), 0x22c55e], [V3(R + 8, 3.5, 0), 0xfacc15], [V3(0, -R - 18, 0), 0xffffff]].forEach(([p, c], i) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(3, 3, 1); g.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); g.add(b); this.blink.push([s, b, i * 0.6]); });
        this.dock = DOCK.clone(); this.t = 0; this.doorOpen = 0; this.doorWant = 0;
        g.updateMatrixWorld(true);
    }
    update(dt, state) {
        this.t += dt; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.portRings.forEach((r, k) => { r.material.emissiveIntensity = 2 + (0.5 + 0.5 * Math.sin(this.t * 3 + k)) * 2.5; });
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.ring.rotation.x += dt * 0.04;
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.hangarField.material.emissiveIntensity = 0.45 + pulse * 0.3;
        this.doorOpen += (this.doorWant - this.doorOpen) * Math.min(1, dt * 3); this.doorL.position.z = -0.9 - this.doorOpen * 1.8; this.doorR.position.z = 0.9 + this.doorOpen * 1.8;
        this.alLight.material.emissive.setHex(this.doorWant ? 0xfacc15 : 0x4ade80);
    }
    // Spieler aus der Station herausschieben (Kapseln und Ring, in Stationskoordinaten)
    collide(p, vel) {
        const lp = this.group.worldToLocal(p.clone()), lv = vel.clone().applyQuaternion(ROT.clone().invert()); let hit = false;
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        const push = (nn, depth) => { lp.addScaledVector(nn, depth); const vn = lv.dot(nn); if (vn < 0) lv.addScaledVector(nn, -vn * 1.3); hit = true; };
        for (const [a, b, r] of this.caps) { ab.subVectors(b, a); ap.subVectors(lp, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(lp, q); const d = n.length(); if (d < r && d > 1e-4) push(n.multiplyScalar(1 / d), r - d); }
        // Wohnring (Torus um die X-Achse bei x = ringX)
        const rr = Math.hypot(lp.y, lp.z) || 1e-4; q.set(this.ringX, lp.y / rr * this.ringR, lp.z / rr * this.ringR); n.subVectors(lp, q); const d = n.length(); if (d < 6 && d > 1e-4) push(n.multiplyScalar(1 / d), 6 - d);
        if (hit) { p.copy(this.group.localToWorld(lp)); vel.copy(lv.applyQuaternion(ROT)); }
    }
    nearestPort(p) { let best = PORTS[0], bd = Infinity; for (const q of PORTS) { const d = p.distanceToSquared(q); if (d < bd) { bd = d; best = q; } } return best; }
    inRecycler(p) { return PORTS.some(q => p.distanceTo(q) < 5.2); }
    atAirlock(p) { return p.distanceTo(AIRLOCK) < 9; }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 6; }
}
