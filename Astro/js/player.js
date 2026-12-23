// Astro räumt auf – Astro selbst: Umsehen mit der Maus, Fliegen mit dem Jetpack (Schwerelosigkeit, aber aufrecht).
import * as THREE from '../three.module.min.js';
import { UP } from './data.js';
import { EARTH_C, EARTH_R } from './gfx.js';
import { WELTRAND } from './daten/gebiete.js';

export class Player {
    constructor(camera, dom, settings) {
        this.cam = camera; this.dom = dom; this.set = settings;
        this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
        this.keys = new Set(); this.locked = false; this.bobT = 0; this.boosting = false; this.moving = false;
        this.dir = new THREE.Vector3(); this.right = new THREE.Vector3();
        addEventListener('keydown', e => { if (e.code === 'Tab') e.preventDefault(); this.keys.add(e.code); if (this.locked && ['Space', 'ControlLeft', 'ControlRight'].includes(e.code)) e.preventDefault(); });
        addEventListener('keyup', e => this.keys.delete(e.code));
        addEventListener('blur', () => this.keys.clear());
        document.addEventListener('mousemove', e => {
            if (!this.locked || (this.maus && this.maus(e.movementX, e.movementY))) return; const s = 0.0022 * this.set.sens;
            this.yaw -= e.movementX * s; this.pitch -= e.movementY * s * (this.set.invert ? -1 : 1);
            this.pitch = Math.max(-1.53, Math.min(1.53, this.pitch));
        });
    }
    look() { const e = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'); this.cam.quaternion.setFromEuler(e); this.cam.getWorldDirection(this.dir); this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
    update(dt, state) {
        const k = this.keys, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const u = (k.has('Space') ? 1 : 0) - (k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC') ? 1 : 0);
        this.look();
        const wish = new THREE.Vector3().addScaledVector(this.dir, f).addScaledVector(this.right, r); wish.y += u; if (wish.lengthSq() > 1) wish.normalize();
        this.boosting = (k.has('ShiftLeft') || k.has('ShiftRight')) && wish.lengthSq() > 0.01;
        const leer = (state.akku ?? 1) <= 0, speed = UP.jet.vals[state.up.jet] * (this.boosting && !leer ? 2 : 1) * (leer ? 0.2 : 1); this.moving = wish.lengthSq() > 0.01;
        const a = 1 - Math.exp(-(this.moving ? 3.2 : 1.6) * dt);   // ohne Eingabe gleitet man langsam aus (Weltraum)
        this.vel.lerp(wish.multiplyScalar(speed), a);
        this.pos.addScaledVector(this.vel, dt);
        // Grenzen: nicht in den Planeten, nicht zu weit weg
        const dp = this.pos.clone().sub(EARTH_C), dl = dp.length(); if (dl < EARTH_R + 250) this.pos.copy(EARTH_C).addScaledVector(dp.normalize(), EARTH_R + 250);
        const ol = this.pos.length(); if (ol > WELTRAND) this.pos.multiplyScalar(WELTRAND / ol);
        // Kamera mit leichtem Wippen
        this.bobT += dt * (this.moving ? 6 : 1.2); const bob = this.set.bob ? Math.sin(this.bobT) * (this.moving ? 0.05 : 0.03) : 0;
        this.cam.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    }
}
