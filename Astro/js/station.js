// Astro räumt auf – die Station „Wertstoffhof Orbit 1“: Module mit Schutzdecken, Gitterträger, Solarflügel, Kühler,
// Recycler mit Trichter, Drohnenhangar, Sprungtor. Dazu Zusammenstöße (Kapseln) und die Zonen für Recycler und Tor.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { prep } from './models.js';

const ANG = 0.35;                                  // Richtung zu Sektor 1
const OUT = new THREE.Vector3(Math.cos(ANG), 0, Math.sin(ANG));
export const REC_POS = OUT.clone().multiplyScalar(26);
export const SPAWN = OUT.clone().multiplyScalar(40).add(new THREE.Vector3(0, 3, 0));
export const GATE_POS = new THREE.Vector3(Math.cos(ANG + 1.7) * 34, 4, Math.sin(ANG + 1.7) * 34);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SUN_TILT = Math.atan2(SUN_DIR.z, SUN_DIR.y);              // Solarflügel zeigen zur Sonne

function stencil(lines, w, h, color = '#1e293b', bg = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(([t, size, y]) => { x.font = `700 ${size}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; x.fillText(t, w / 2, h * y); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const glowDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(c); return t; }; })();

// Zylinder entlang einer Achse von a nach b
function along(geo, a, b) { const d = b.clone().sub(a), l = d.length(); geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, l, 1))); return geo; }
function cyl(r, a, b, seg = 24, open = false) { return along(new THREE.CylinderGeometry(r, r, 1, seg, 1, open), a, b); }

export class Station {
    constructor(scene, quality) {
        this.scene = scene; const g = this.group = new THREE.Group(); scene.add(g); this.caps = [];
        const M = this.M = {
            haut: pbr('haut', { repeat: 1, ao: true, env: 0.6 }), metall: pbr('metall', { repeat: 2, env: 1 }), dunkel: pbr('metall', { repeat: 2, color: 0x4a4f57, env: 0.8 }),
            solar: pbr('solar', { repeat: 1, color: 0xffd9a8, env: 1.2 }), kuehler: pbr('kuehler', { repeat: 1, env: 0.6 }), lack: pbr('lack', { repeat: 1, ao: true, color: 0xd9dcdf, env: 0.8 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), glas: new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.05, emissive: 0x6d8fbf, emissiveIntensity: 0.35, envMapIntensity: 1.5 }),
            gold: pbr('folie', { repeat: 2, color: 0xdcae55, env: 1.3 }),
        };
        const mesh = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
        const byMat = {}; const put = (k, geo) => (byMat[k] = byMat[k] || []).push(prep(geo));
        // ---- Module (Kern quer, drei Anbauten) ----
        const modules = [[V3(-9, 0, 0), V3(9, 0, 0), 2.4], [V3(-9, 0, 0), V3(-21, 0, 0), 2.2], [V3(0, 0, -2), V3(0, 0, -14), 2.1], [V3(9, 0, 0), V3(9, 0, 9), 2.0]];
        modules.forEach(([a, b, r]) => {
            const body = cyl(r, a, b, 32, true); const uv = body.attributes.uv; const len = a.distanceTo(b); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 2 * Math.PI / 4, uv.getY(i) * len / 4); put('haut', body);
            [a, b].forEach((e, k) => { const dir = b.clone().sub(a).normalize(), cap = new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); cap.applyMatrix4(new THREE.Matrix4().compose(e, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), k ? dir : dir.clone().negate()), V3(1, 0.45, 1))); put('metall', cap);
                const ring = new THREE.TorusGeometry(r + 0.06, 0.12, 8, 40); ring.applyMatrix4(new THREE.Matrix4().compose(e.clone().addScaledVector(dir, k ? -0.4 : 0.4), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir), V3(1, 1, 1))); put('metall', ring); });
            // Haltegriffe (gelb wie an echten Modulen) und Fenster
            const dir = b.clone().sub(a).normalize(), side = Math.abs(dir.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0), perp = new THREE.Vector3().crossVectors(dir, side).normalize();
            for (let s = 0; s < 2; s++) { const off = s ? side : perp, p0 = a.clone().addScaledVector(dir, 1).addScaledVector(off, r + 0.12), p1 = b.clone().addScaledVector(dir, -1).addScaledVector(off, r + 0.12); put('gold', cyl(0.035, p0, p1, 6)); }
            this.caps.push([a.clone(), b.clone(), r + 0.6]);
        });
        // Fenster am Kern (leuchtend von innen)
        for (let i = 0; i < 5; i++) { const w = new THREE.CircleGeometry(0.32, 20); w.applyMatrix4(new THREE.Matrix4().compose(V3(-6 + i * 3, 0, 2.43), new THREE.Quaternion(), V3(1, 1, 1))); put('glas', w); }
        // ---- Gitterträger mit Solarflügeln und Kühlern ----
        const TY = 4.6, TL = 46, seg = 2.2, w = 0.9;
        for (let z = -TL; z < TL; z += seg) {
            const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
            c.forEach(([x, y]) => put('metall', new THREE.BoxGeometry(0.12, 0.12, seg).translate(x, TY + y, z + seg / 2)));
            for (let k = 0; k < 4; k++) { const [x0, y0] = c[k], [x1, y1] = c[(k + 1) % 4]; put('dunkel', along(new THREE.BoxGeometry(0.06, 1, 0.06), V3(x0, TY + y0, z), V3(x1, TY + y1, z + seg))); }
        }
        put('dunkel', cyl(0.5, V3(0, 2.3, 0), V3(0, TY - 0.8, 0), 12));
        this.caps.push([V3(0, TY, -TL), V3(0, TY, TL), 1.8]);
        [-1, 1].forEach(sz => {
            const z0 = sz * TL;
            put('dunkel', cyl(0.7, V3(0, TY, z0), V3(0, TY, z0 + sz * 2), 16));
            [-1, 1].forEach(sx => {
                const mast = [V3(0, TY, z0 + sz * 1), V3(sx * 34, TY, z0 + sz * 1)]; put('metall', cyl(0.09, mast[0], mast[1], 8));
                for (let k = 0; k < 2; k++) { const off = k ? 2.6 : -2.6, pnl = new THREE.BoxGeometry(31, 0.05, 4.4, 1, 1, 1); const uv = pnl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.75, uv.getY(i) * 1.1); pnl.translate(0, 0, off); pnl.rotateX(SUN_TILT); pnl.translate(sx * 18.8, TY, z0 + sz * 1); put('solar', pnl); }
                put('dunkel', new THREE.BoxGeometry(1.2, 0.5, 10).translate(sx * 2.4, TY, z0 + sz)); put('dunkel', new THREE.BoxGeometry(1.2, 0.5, 10).translate(sx * 34.6, TY, z0 + sz));
            });
        });
        for (let k = 0; k < 4; k++) { const z = -34 + k * 4.2; const rad = new THREE.BoxGeometry(14, 0.12, 3.6); const u = rad.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 2, u.getY(j)); rad.translate(0, TY - 8.5, z); put('kuehler', rad); put('metall', cyl(0.09, V3(0, TY - 1, z), V3(0, TY - 8.5, z), 6)); }
        // ---- Lagercontainer für sortierten Schrott (am Träger aufgehängt) ----
        const cont = [['lack', 0xd9dcdf], ['lackO', 0xd9822b], ['lack', 0xb9c2cc], ['lackB', 0x2f5fa8], ['lack', 0xd9dcdf], ['lackO', 0xd9822b], ['lack', 0xc9cdd2], ['lackB', 0x2f5fa8]];
        M.lackO = pbr('lack', { repeat: 0.5, ao: true, color: 0xd9822b, env: 0.7 }); M.lackB = pbr('lack', { repeat: 0.5, ao: true, color: 0x2f5fa8, env: 0.7 });
        cont.forEach(([k], i) => { const zz = 12 + (i % 4) * 4.6, yy = TY + (i < 4 ? 2.6 : -2.6); const b = new THREE.BoxGeometry(3.6, 2.4, 4.2); const u = b.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 0.9, u.getY(j) * 0.6); b.translate(0, yy, zz); put(k, b);
            [-1, 1].forEach(e => put('dunkel', new THREE.BoxGeometry(3.7, 0.18, 0.18).translate(0, yy + e * 1.25, zz + 2.12)));
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshStandardMaterial({ map: stencil([[['METALL', 'FOLIE', 'KABEL', 'SOLAR', 'GOLD', 'GEMISCHT', 'BLECH', 'REST'][i], 120, 0.55]], 512, 200, '#111827'), transparent: true, roughness: 0.8 }));
            lbl.position.set(1.81, yy, zz); lbl.rotation.y = Math.PI / 2; g.add(lbl); });
        this.caps.push([V3(0, TY, 9), V3(0, TY, 28), 4]);
        // ---- Recycler: Trichter, Ring, Presse, Förderrohr ----
        const rec = this.rec = new THREE.Group(); rec.position.copy(REC_POS); rec.lookAt(REC_POS.clone().multiplyScalar(2)); g.add(rec);
        const fun = new THREE.LatheGeometry([V3(1.3, -4, 0), V3(1.4, -2.5, 0), V3(3, -0.6, 0), V3(4.6, 0.6, 0), V3(4.75, 0.9, 0)], 40); fun.rotateX(Math.PI / 2); fun.translate(0, 0, -1.2);
        const rm = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; rec.add(o); return o; };
        rm(fun, new THREE.MeshStandardMaterial({ map: tex('metall.jpg', true, 3), normalMap: tex('metall-n.jpg', false, 3), roughnessMap: tex('metall-orm.jpg', false, 3), metalnessMap: tex('metall-orm.jpg', false, 3), color: 0x9aa0a8, side: THREE.DoubleSide }));
        const band = new THREE.CylinderGeometry(4.78, 4.78, 0.55, 48, 1, true); band.rotateX(Math.PI / 2); band.translate(0, 0, -0.35); const bu = band.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, bu.getX(i) * 14, bu.getY(i)); rm(band, M.warn);
        this.recRing = rm(new THREE.TorusGeometry(4.55, 0.09, 8, 64), new THREE.MeshStandardMaterial({ color: 0x0b2a14, emissive: 0x4ade80, emissiveIntensity: 3 }), false);
        const press = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 6), M.lack); press.position.set(0, 0, -7.5); press.material = pbr('lack', { repeat: 1, ao: true, color: 0x6b7280, env: 0.8 }); press.castShadow = press.receiveShadow = true; rec.add(press);
        rm(cyl(0.9, V3(0, -1.6, -10.5), V3(0, -1.6, -18), 16), M.metall);
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.6), new THREE.MeshStandardMaterial({ map: stencil([['RECYCLER', 120, 0.42], ['HIER DURCHFLIEGEN', 46, 0.82]], 512, 200, '#111827'), transparent: true, roughness: 0.8 }));
        lab.position.set(0, 2.15, -7.5); lab.rotation.x = -Math.PI / 2; rec.add(lab);
        const side = new THREE.Mesh(new THREE.PlaneGeometry(5, 2), new THREE.MeshStandardMaterial({ map: stencil([['RECYCLER', 150, 0.4], ['▲ Schrott hier hinein ▲', 52, 0.8]], 640, 256, '#0f172a', 'rgba(250,204,21,1)'), roughness: 0.7 }));
        side.position.set(2.11, 0, -7.5); side.rotation.y = Math.PI / 2; rec.add(side);
        this.caps.push([REC_POS.clone().addScaledVector(OUT, -4.5), REC_POS.clone().addScaledVector(OUT, -18), 2.6]);
        // Schriftzug am Kern
        const name = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), new THREE.MeshStandardMaterial({ map: stencil([['WERTSTOFFHOF  ORBIT 1', 120, 0.55]], 1024, 150, '#1e3a8a'), transparent: true, roughness: 0.8 }));
        name.position.set(0, 0.2, 2.42); g.add(name);
        // ---- Drohnenhangar ----
        const hang = this.hangar = new THREE.Group(); hang.position.copy(OUT.clone().multiplyScalar(-6)).add(V3(0, -7, 4)); g.add(hang);
        const hm = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; hang.add(o); return o; };
        hm(new THREE.BoxGeometry(9, 0.3, 7).translate(0, -2, 0), M.dunkel); hm(new THREE.BoxGeometry(9, 0.3, 7).translate(0, 2, 0), M.lack); hm(new THREE.BoxGeometry(0.3, 4, 7).translate(-4.5, 0, 0), M.lack); hm(new THREE.BoxGeometry(0.3, 4, 7).translate(4.5, 0, 0), M.lack); hm(new THREE.BoxGeometry(9, 4, 0.3).translate(0, 0, -3.5), M.lack);
        const hb = new THREE.BoxGeometry(9.2, 0.35, 0.35); const hu = hb.attributes.uv; for (let i = 0; i < hu.count; i++) hu.setXY(i, hu.getX(i) * 9, hu.getY(i)); hm(hb.translate(0, -1.95, 3.5), M.warn);
        for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.5), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 2.5 })); l.position.set(-3 + i * 3, 1.82, 0); hang.add(l); }
        hang.add(new THREE.PointLight(0xfff0d0, 25, 14, 2));
        hm(cyl(0.6, V3(0, 2, 0), hang.worldToLocal ? V3(0, 7, -4) : V3(0, 7, -4), 10), M.metall);
        hang.visible = false; this.dock = hang.position.clone().add(V3(0, 0, 1.5));
        // ---- Sprungtor ----
        const gate = this.gate = new THREE.Group(); gate.position.copy(GATE_POS); gate.lookAt(0, 4, 0); gate.visible = false; g.add(gate);
        const segs = 8; for (let i = 0; i < segs; i++) { const a = i / segs * Math.PI * 2, blk = new THREE.Mesh(new RoundedBox(1.4, 1.1, 1.6), M.dunkel); blk.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0); blk.rotation.z = a; blk.castShadow = true; gate.add(blk);
            const em = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.65), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xa78bfa, emissiveIntensity: 3 })); em.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0); em.rotation.z = a + Math.PI / 2; gate.add(em); }
        gate.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.35, 10, 64), M.metall));
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU), a = atan(vU.y, vU.x); float s = sin(a*6. + r*14. - t*3.)*.5+.5; float e = smoothstep(1.,.2,r); vec3 c = mix(vec3(.35,.2,.9), vec3(.6,.85,1.), s) * e * (.35 + s*.5); gl_FragColor = vec4(c*1.6, e*.8); }' }));
        gate.add(this.gateCore);
        // ---- Zusammenfügen nach Material (wenige Zeichenaufrufe) ----
        Object.entries(byMat).forEach(([k, list]) => mesh(mergeGeometries(list, false), M[k], k !== 'glas'));
        // ---- Positionslichter ----
        this.blink = [];
        [[V3(0, 0, -15), 0xef4444], [V3(9, 0, 10), 0x22c55e], [V3(-22, 0, 0), 0xffffff], [V3(-34, TY, -TL), 0xef4444], [V3(34, TY, -TL), 0x22c55e], [V3(-34, TY, TL), 0xef4444], [V3(34, TY, TL), 0x22c55e], [V3(0, TY, 0), 0xffffff]].forEach(([p, c], i) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.set(1.6, 1.6, 1); g.add(s);
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 4 })); b.position.copy(p); g.add(b); this.blink.push([s, b, i * 0.6]); });
        this.t = 0;
    }
    update(dt, state) {
        this.t += dt; const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        this.recRing.material.emissiveIntensity = 2 + pulse * 2.5;
        this.blink.forEach(([s, b, o]) => { const on = Math.sin(this.t * 2.2 + o) > 0.7; s.material.opacity = on ? 1 : 0.05; b.material.emissiveIntensity = on ? 5 : 0.2; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.material.uniforms.t.value = this.t;
        this.hangar.visible = state.up.drones > 0;
    }
    // Spieler aus der Station herausschieben (Kapseln)
    collide(p, vel) {
        const ab = new THREE.Vector3(), ap = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
        for (const [a, b, r] of this.caps) {
            ab.subVectors(b, a); ap.subVectors(p, a); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, t); n.subVectors(p, q); const d = n.length();
            if (d < r && d > 1e-4) { n.multiplyScalar(1 / d); p.addScaledVector(n, r - d); const vn = vel.dot(n); if (vn < 0) vel.addScaledVector(n, -vn * 1.3); }
        }
    }
    inRecycler(p) { return p.distanceTo(REC_POS) < 4.8; }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 6; }
}
class RoundedBox extends THREE.BoxGeometry { constructor(w, h, d) { super(w, h, d, 1, 1, 1); } }
