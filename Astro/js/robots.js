// Astro räumt auf – die Roboter-Händler in der Station: Werner (Werkzeug), Rumms (Schrott-Waffen), Luxx (Schiffe),
// Kowalski (Leitstelle) und Hank (Hangar). Jeder mit eigenem Aussehen, Bildschirmgesicht (blinzeln, reden), Schweben und Kopfdrehen.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr } from './gfx.js';

const STYLE = {
    werner: { body: 0xe8a23a, trim: 0x3d4249, eye: '#fde68a', glow: 0xfacc15, scale: 1 },
    rumms: { body: 0x3a3f46, trim: 0xd9822b, eye: '#fca5a5', glow: 0xef4444, scale: 1.12 },
    luxx: { body: 0xf2f2f0, trim: 0xd4a84a, eye: '#c4b5fd', glow: 0xa78bfa, scale: 0.98 },
    kowalski: { body: 0x8a9099, trim: 0x2f5fa8, eye: '#93c5fd', glow: 0x60a5fa, scale: 1 },
    hank: { body: 0x3f8f5a, trim: 0x1f2328, eye: '#86efac', glow: 0x4ade80, scale: 1.04 },
    // Bewohner (laufen durch die Station)
    doc: { body: 0xeef1f4, trim: 0xc81e1e, eye: '#a5f3fc', glow: 0x22d3ee, scale: 0.96 },
    frachtbot: { body: 0xd9822b, trim: 0x2b2f35, eye: '#fde68a', glow: 0xeaa81b, scale: 1.1 },
    crew1: { body: 0x1c3d5a, trim: 0xb8c0cc, eye: '#bfdbfe', glow: 0x38bdf8, scale: 0.95 },
    crew2: { body: 0x7c8794, trim: 0xeaa81b, eye: '#fef08a', glow: 0xfacc15, scale: 0.98 },
    barista: { body: 0x6b4f3a, trim: 0xd8dad3, eye: '#fed7aa', glow: 0xf97316, scale: 0.92 },
    schrauber: { body: 0x2a5578, trim: 0xeaa81b, eye: '#a5f3fc', glow: 0x22d3ee, scale: 1.0 },   // Werkstatt
};

export class Robot {
    constructor(id) {
        const st = this.st = STYLE[id] || STYLE.werner; this.id = id;
        const lack = pbr('robolack', { repeat: 1.2, ao: true, color: st.body, env: 0.9 }), trim = pbr('metall', { repeat: 0.5, color: st.trim, env: 1.1 }), dunkel = pbr('metall', { repeat: 0.5, color: 0x2a2e34, env: 0.9 }), chrom = pbr('metall', { repeat: 0.5, color: 0xd8dde3, env: 1.4 });
        const glow = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: st.glow, emissiveIntensity: 3 });
        const g = this.group = new THREE.Group(), body = this.body = new THREE.Group(); g.add(body);
        const add = (parent, geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
        // Schwebesockel
        add(body, new THREE.CylinderGeometry(0.3, 0.38, 0.14, 32), dunkel, [0, 0.07, 0]);
        add(body, new THREE.TorusGeometry(0.33, 0.025, 8, 40), glow, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
        // Unterkörper und Rumpf
        const low = new THREE.LatheGeometry([new THREE.Vector2(0.2, 0), new THREE.Vector2(0.24, 0.1), new THREE.Vector2(0.2, 0.5), new THREE.Vector2(0.26, 0.72), new THREE.Vector2(0.18, 0.78)], 32); add(body, low, lack, [0, 0.12, 0]);
        add(body, new THREE.TorusGeometry(0.235, 0.03, 8, 32), trim, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
        const torso = this.torso = add(body, new RoundedBoxGeometry(0.72, 0.6, 0.44, 4, 0.1), lack, [0, 1.2, 0]);
        add(body, new RoundedBoxGeometry(0.42, 0.26, 0.05, 2, 0.03), dunkel, [0, 1.24, 0.215]);
        for (let i = 0; i < 3; i++) add(body, new THREE.SphereGeometry(0.025, 10, 8), glow, [-0.1 + i * 0.1, 1.3, 0.245]);
        add(body, new THREE.BoxGeometry(0.3, 0.04, 0.02), glow.clone(), [0, 1.17, 0.245]);
        // Arme (Schulter → Oberarm → Unterarm → Hand)
        this.arms = [-1, 1].map(s => {
            const sh = new THREE.Group(); sh.position.set(s * 0.43, 1.38, 0); body.add(sh);
            add(sh, new THREE.SphereGeometry(0.1, 20, 14), trim);
            add(sh, new THREE.CylinderGeometry(0.055, 0.05, 0.36, 16), chrom, [0, -0.2, 0]);
            const el = new THREE.Group(); el.position.set(0, -0.4, 0); sh.add(el);
            add(el, new THREE.SphereGeometry(0.065, 16, 12), dunkel);
            add(el, new RoundedBoxGeometry(0.12, 0.34, 0.12, 2, 0.04), lack, [0, -0.19, 0]);
            const hand = new THREE.Group(); hand.position.set(0, -0.4, 0); el.add(hand);
            add(hand, new RoundedBoxGeometry(0.11, 0.09, 0.12, 2, 0.03), dunkel);
            for (let f = 0; f < 3; f++) add(hand, new THREE.CylinderGeometry(0.014, 0.012, 0.09, 8), chrom, [-0.035 + f * 0.035, -0.07, 0.03]);
            sh.rotation.z = s * 0.12; el.rotation.x = -0.35; return { sh, el, hand, s };
        });
        // Kopf mit Bildschirmgesicht
        const head = this.head = new THREE.Group(); head.position.set(0, 1.62, 0); body.add(head);
        add(head, new THREE.CylinderGeometry(0.06, 0.08, 0.12, 16), chrom, [0, -0.06, 0]);
        const hb = id === 'luxx' ? new THREE.CapsuleGeometry(0.2, 0.12, 8, 24) : new RoundedBoxGeometry(0.5, 0.36, 0.38, 4, 0.08);
        add(head, hb, lack, [0, 0.18, 0], id === 'luxx' ? [0, 0, Math.PI / 2] : null);
        this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 256; this.faceCanvas.height = 160;
        this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace;
        add(head, new THREE.PlaneGeometry(0.4, 0.25), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: this.faceTex, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.2 }), [0, 0.18, id === 'luxx' ? 0.205 : 0.192]);
        [-1, 1].forEach(s => add(head, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), trim, [s * 0.27, 0.18, 0], [0, 0, Math.PI / 2]));
        // Zubehör je Charakter
        if (id === 'werner') {
            add(head, new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), pbr('moebellack', { repeat: 0.4, color: 0xfacc15 }), [0, 0.36, 0]);
            add(head, new THREE.CylinderGeometry(0.33, 0.33, 0.02, 32), pbr('moebellack', { repeat: 0.4, color: 0xfacc15 }), [0, 0.37, 0.03]);
            add(body, new THREE.TorusGeometry(0.25, 0.045, 8, 32), pbr('leder', { repeat: 2, color: 0x7a4e2a }), [0, 0.86, 0], [Math.PI / 2, 0, 0]);
            add(body, new THREE.BoxGeometry(0.08, 0.16, 0.06), dunkel, [0.22, 0.8, 0.12]); add(body, new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), chrom, [-0.2, 0.82, 0.14], [0.2, 0, 0]);
        }
        if (id === 'rumms') {
            add(head, new THREE.TorusGeometry(0.255, 0.035, 8, 32), pbr('gummi', { repeat: 2 }), [0, 0.24, 0], [Math.PI / 2, 0, 0]);
            [-1, 1].forEach(s => add(head, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x220a00, emissive: 0xff7a1a, emissiveIntensity: 0.8, roughness: 0.1 }), [s * 0.1, 0.3, 0.2], [Math.PI / 2, 0, 0]));
            const stripe = add(body, new THREE.BoxGeometry(0.74, 0.12, 0.45), pbr('warn', { repeat: 0.5 }), [0, 0.96, 0]);
            add(this.arms[1].el, new THREE.CylinderGeometry(0.1, 0.12, 0.3, 16), dunkel, [0, -0.15, 0]);
        }
        if (id === 'luxx') {
            add(body, new THREE.TorusGeometry(0.37, 0.02, 8, 40), trim, [0, 1.48, 0], [Math.PI / 2, 0, 0]);
            add(head, new THREE.TorusGeometry(0.21, 0.012, 8, 40), trim, [0, 0.18, 0], [0, Math.PI / 2, 0]);
            add(body, new THREE.ConeGeometry(0.06, 0.12, 4), trim, [-0.06, 1.48, 0.22], [0, 0, Math.PI / 2]); add(body, new THREE.ConeGeometry(0.06, 0.12, 4), trim, [0.06, 1.48, 0.22], [0, 0, -Math.PI / 2]);
        }
        if (id === 'kowalski') {
            add(head, new THREE.CylinderGeometry(0.27, 0.27, 0.1, 32), pbr('stoff', { repeat: 2, color: 0x3d4b60 }), [0, 0.39, 0]);
            add(head, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32, 1, false, -Math.PI / 2, Math.PI), pbr('stoff', { repeat: 2, color: 0x3d4b60 }), [0, 0.35, 0.16]);
            const mug = add(this.arms[0].hand, new THREE.CylinderGeometry(0.05, 0.045, 0.11, 20), pbr('werkzeug', { repeat: 1, color: 0xf6f6f2 }), [0, -0.1, 0.06]);
            add(this.arms[0].hand, new THREE.TorusGeometry(0.03, 0.01, 8, 16, Math.PI), pbr('werkzeug', { repeat: 1, color: 0xf6f6f2 }), [0.06, -0.1, 0.06], [0, 0, -Math.PI / 2]);
            this.arms[0].el.rotation.x = -1.3;
        }
        if (id === 'hank') {
            add(head, new THREE.TorusGeometry(0.27, 0.02, 8, 32, Math.PI), dunkel, [0, 0.2, 0], [0, Math.PI / 2, 0]);
            add(head, new THREE.SphereGeometry(0.07, 16, 12), dunkel, [0.27, 0.18, 0]);
            add(head, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), dunkel, [0.25, 0.1, 0.1], [1.1, 0, 0]);
            add(head, new THREE.SphereGeometry(0.02, 8, 6), glow, [0.24, 0.04, 0.19]);
        }
        g.scale.setScalar(st.scale);
        this.t = Math.random() * 10; this.blinkT = 2 + Math.random() * 3; this.talkT = 0; this.wave = 0; this.yaw = 0; this.drawFace(0, 0);
    }
    drawFace(blink, mouth) {
        const c = this.faceCanvas.getContext('2d'), W = 256, H = 160, e = this.st.eye;
        c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
        c.fillStyle = e; c.shadowColor = e; c.shadowBlur = 14;
        const eh = blink ? 6 : 46, ey = 62 - eh / 2;
        if (this.id === 'rumms') { c.fillRect(58, ey + 8, 50, Math.max(6, eh - 16)); c.fillRect(148, ey + 8, 50, Math.max(6, eh - 16)); }
        else { [[78, ey], [178, ey]].forEach(([x, y]) => { c.beginPath(); c.roundRect(x - 24, y, 48, eh, 14); c.fill(); }); }
        if (this.id === 'luxx' && !blink) { c.fillStyle = '#05070c'; [[78], [178]].forEach(([x]) => { c.beginPath(); c.arc(x, 66, 9, 0, 7); c.fill(); }); c.fillStyle = e; }
        c.shadowBlur = 8; c.lineWidth = 7; c.strokeStyle = e; c.lineCap = 'round';
        if (this.id === 'kowalski') { c.beginPath(); c.moveTo(86, 112); c.quadraticCurveTo(128, 96, 170, 112); c.stroke(); }
        c.beginPath(); const mw = mouth ? 26 : 34, mh = mouth ? 6 + mouth * 14 : 0;
        if (mh) { c.ellipse(128, 128, mw, mh, 0, 0, Math.PI * 2); c.fillStyle = e; c.fill(); } else { c.moveTo(128 - mw, 124); c.quadraticCurveTo(128, 136, 128 + mw, 124); c.stroke(); }
        this.faceTex.needsUpdate = true;
    }
    talk(sec = 2.5) { this.talkT = sec; this.wave = 1.6; }
    // look: Spielerposition in Raumkoordinaten (oder null)
    update(dt, look) {
        this.t += dt; const b = this.body;
        b.position.y = 0.18 + Math.sin(this.t * 1.6) * 0.03;
        // Kopf (und etwas der Körper) zum Spieler drehen
        let want = 0; if (look) { const lp = this.group.worldToLocal(look.clone()); if (lp.lengthSq() < 49) want = Math.max(-1.1, Math.min(1.1, Math.atan2(lp.x, lp.z))); }
        this.yaw += (want - this.yaw) * Math.min(1, dt * 3); this.head.rotation.y = this.yaw * 0.7; this.torso.rotation.y = this.yaw * 0.2; this.head.rotation.x = Math.sin(this.t * 0.7) * 0.04;
        // Arme: ruhig schwingen, beim Reden winken
        this.wave = Math.max(0, this.wave - dt);
        this.arms.forEach((a, k) => { const w = k === 1 && this.wave > 0; a.sh.rotation.x = w ? -1.9 + Math.sin(this.t * 9) * 0.25 : Math.sin(this.t * 1.2 + k * 2) * 0.08; a.sh.rotation.z = a.s * (w ? 0.35 : 0.12); if (!(this.id === 'kowalski' && k === 0)) a.el.rotation.x = w ? -0.6 : -0.35 + Math.sin(this.t * 1.3 + k) * 0.06; });
        // Gesicht: blinzeln, Mund beim Reden
        this.blinkT -= dt; this.talkT = Math.max(0, this.talkT - dt); this.faceT = (this.faceT || 0) - dt;
        if (this.faceT <= 0) { this.faceT = 0.09; const blink = this.blinkT < 0 && this.blinkT > -0.14; if (this.blinkT < -0.14) this.blinkT = 2 + Math.random() * 4; this.drawFace(blink, this.talkT > 0 ? Math.abs(Math.sin(this.t * 14)) : 0); }
    }
}
