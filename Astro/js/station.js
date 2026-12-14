// Astro räumt auf – die Station „Wertstoffhof Orbit 1“: Modell, Recycler-Ring, Sprungtor, Zusammenstöße.
import * as THREE from '../three.module.min.js';
import { dotTexture } from './world.js';

const ANG = 0.35;                                  // Richtung zu Sektor 1
export const REC_POS = new THREE.Vector3(Math.cos(ANG) * 24, 0, Math.sin(ANG) * 24);
export const SPAWN = new THREE.Vector3(Math.cos(ANG) * 34, 3, Math.sin(ANG) * 34);
export const GATE_POS = new THREE.Vector3(Math.cos(ANG + 1.6) * 30, 6, Math.sin(ANG + 1.6) * 30);

function signTexture(lines, w = 512, h = 160, accent = '#60a5fa') {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#0b1222'; x.fillRect(0, 0, w, h); x.strokeStyle = accent; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = '#e2e8f0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 52px "Segoe UI", system-ui, sans-serif'; x.fillText(lines[0], w / 2, h * 0.4);
    if (lines[1]) { x.fillStyle = accent; x.font = '600 30px "Segoe UI", system-ui, sans-serif'; x.fillText(lines[1], w / 2, h * 0.76); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Station {
    constructor(scene) {
        this.scene = scene; const g = this.group = new THREE.Group(); scene.add(g);
        const hull = new THREE.MeshStandardMaterial({ color: 0xc8d0dc, metalness: 0.55, roughness: 0.42 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.5 });
        const accent = new THREE.MeshStandardMaterial({ color: 0x6366f1, metalness: 0.3, roughness: 0.4, emissive: 0x312e81, emissiveIntensity: 0.5 });
        const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.2, roughness: 0.1, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
        // Kern
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 14, 24), hull); g.add(hub);
        [-7.5, 7.5].forEach(y => { const cap = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hull); cap.position.y = y; if (y < 0) cap.rotation.x = Math.PI; g.add(cap); });
        for (let i = 0; i < 3; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.22, 8, 32), accent); band.rotation.x = Math.PI / 2; band.position.y = -4 + i * 4; g.add(band); }
        for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.2), glass); const a = i / 8 * Math.PI * 2; w.position.set(Math.cos(a) * 5.02, 2, Math.sin(a) * 5.02); w.lookAt(0, 2, 0); g.add(w); }
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), dark); ant.position.y = 16; g.add(ant);
        // Wohnring (dreht sich)
        const ring = this.ring = new THREE.Group(); g.add(ring);
        const tor = new THREE.Mesh(new THREE.TorusGeometry(16, 1.7, 14, 64), hull); tor.rotation.x = Math.PI / 2; ring.add(tor);
        const tor2 = new THREE.Mesh(new THREE.TorusGeometry(16, 1.75, 4, 64, Math.PI * 2), glass); tor2.rotation.x = Math.PI / 2; tor2.scale.set(1, 1, 0.25); ring.add(tor2);
        for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 11, 8), dark); const a = i / 4 * Math.PI * 2; sp.position.set(Math.cos(a) * 10.5, 0, Math.sin(a) * 10.5); sp.rotation.z = Math.PI / 2; sp.rotation.y = -a; ring.add(sp); }
        // Solarflügel
        const solar = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.4, roughness: 0.35, emissive: 0x0b1a4f, emissiveIntensity: 0.6 });
        [-1, 1].forEach(sx => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14, 6), dark); arm.rotation.z = Math.PI / 2; arm.position.set(sx * 25, 6, 0); g.add(arm);
            for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 9), solar); p.position.set(sx * (21 + k * 4.6), 6, 0); g.add(p); } });
        // Recycler: Trichter + leuchtender Ring
        const rec = this.rec = new THREE.Group(); rec.position.copy(REC_POS); rec.lookAt(REC_POS.clone().multiplyScalar(2)); g.add(rec);
        const glowMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        this.recRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.35, 10, 48), glowMat); rec.add(this.recRing);
        const funnel = new THREE.Mesh(new THREE.CylinderGeometry(4, 1.6, 6, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); funnel.rotation.x = -Math.PI / 2; funnel.position.z = -3; rec.add(funnel);
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 12, 16), dark); tube.rotation.x = Math.PI / 2; tube.position.z = -10; rec.add(tube);
        this.recGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.2), color: 0x4ade80, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); this.recGlow.scale.set(12, 12, 1); rec.add(this.recGlow);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.2), new THREE.MeshBasicMaterial({ map: signTexture(['RECYCLER', 'hier durchfliegen'], 512, 160, '#4ade80'), transparent: true })); sign.position.set(0, 6.2, 0); rec.add(sign);
        const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.4), new THREE.MeshBasicMaterial({ map: signTexture(['WERTSTOFFHOF', 'Orbit 1 · Werkstatt: Taste E'], 640, 200, '#818cf8'), transparent: true }));
        sign2.position.set(Math.cos(ANG) * 5.2, 9.5, Math.sin(ANG) * 5.2); sign2.lookAt(Math.cos(ANG) * 40, 9.5, Math.sin(ANG) * 40); g.add(sign2);
        // Sprungtor (erst sichtbar, wenn gebaut)
        const gate = this.gate = new THREE.Group(); gate.position.copy(GATE_POS); gate.lookAt(0, 6, 0); gate.visible = false; g.add(gate);
        const gr = new THREE.Mesh(new THREE.TorusGeometry(6, 0.7, 10, 6), accent); gate.add(gr);
        this.gateCore = new THREE.Mesh(new THREE.CircleGeometry(5.3, 40), new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); gate.add(this.gateCore);
        // Positionslichter
        this.blink = [];
        [[0, 21, 0, 0xef4444], [16, 0, 0, 0x22c55e], [-16, 0, 0, 0xef4444], [0, -9, 0, 0xfacc15], [32, 6, 0, 0xffffff], [-32, 6, 0, 0xffffff]].forEach(([x, y, z, c], i) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.2), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.scale.set(2.4, 2.4, 1); g.add(s); this.blink.push([s, i * 0.7]); });
        // Hangar für Drohnen (sichtbar ab Drohne 1)
        const hang = this.hangar = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 6), dark); hang.position.set(-Math.cos(ANG) * 9, -8, -Math.sin(ANG) * 9); hang.visible = false; g.add(hang);
        const hl = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 2.6), new THREE.MeshBasicMaterial({ color: 0xfbbf24 })); hl.position.set(0, 0, 3.01); hang.add(hl);
        this.dock = hang.position.clone().add(new THREE.Vector3(0, -3, 0));
        this.t = 0;
    }
    update(dt, state) {
        this.t += dt; this.ring.rotation.y += dt * 0.06;
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 3); this.recGlow.material.opacity = 0.2 + pulse * 0.3; this.recRing.scale.setScalar(1 + pulse * 0.03);
        this.blink.forEach(([s, o]) => { s.material.opacity = (Math.sin(this.t * 2.2 + o) > 0.6) ? 1 : 0.15; });
        this.gate.visible = state.up.gate > 0; if (this.gate.visible) this.gateCore.rotation.z += dt * 0.8;
        this.hangar.visible = state.up.drones > 0;
    }
    // Spieler aus der Station herausschieben
    collide(p, vel) {
        const push = (nx, ny, nz, depth) => { p.x += nx * depth; p.y += ny * depth; p.z += nz * depth; const vn = vel.x * nx + vel.y * ny + vel.z * nz; if (vn < 0) { vel.x -= nx * vn * 1.3; vel.y -= ny * vn * 1.3; vel.z -= nz * vn * 1.3; } };
        // Kern (Kapsel)
        const cy = Math.max(-12, Math.min(12, p.y)), dx = p.x, dy = p.y - cy, dz = p.z, d = Math.hypot(dx, dy, dz), R = 6.2;
        if (d < R && d > 1e-4) push(dx / d, dy / d, dz / d, R - d);
        // Ring
        const rh = Math.hypot(p.x, p.z) || 1e-4, qx = p.x / rh * 16, qz = p.z / rh * 16, ex = p.x - qx, ey = p.y, ez = p.z - qz, ed = Math.hypot(ex, ey, ez), RR = 2.6;
        if (ed < RR && ed > 1e-4) push(ex / ed, ey / ed, ez / ed, RR - ed);
    }
    inRecycler(p) { return p.distanceTo(REC_POS) < 4.6; }
    inGate(p) { return this.gate.visible && p.distanceTo(GATE_POS) < 5.5; }
}
