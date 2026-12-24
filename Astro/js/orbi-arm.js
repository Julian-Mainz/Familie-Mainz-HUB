// Astro räumt auf – Teil 14 (T14-2): Astros linker Arm mit dem Orbi am Handgelenk. Hängt vor der Kamera, egal ob Anzug, Station oder Cockpit, und wirft den Lichtkegel für die Anzeige.
import * as THREE from '../three.module.min.js';
import { bauHand, ladeWerkzeuge } from './werkzeug-glb.js';

const TUERKIS = 0x2ee6c5, V = (x, y, z) => new THREE.Vector3(x, y, z);
// Gerät auf der Armschiene: Ursprung im Handgelenk, Ärmel nach +z, oben = +y (wie hand_arm in Astro/werkstatt/hand.py)
function geraet() {
    const g = new THREE.Group(), dunkel = new THREE.MeshStandardMaterial({ color: 0x1b2429, roughness: 0.42, metalness: 0.75 }), hell = new THREE.MeshStandardMaterial({ color: 0xcfd6da, roughness: 0.4, metalness: 0.25 }), licht = new THREE.MeshStandardMaterial({ color: 0x03110f, emissive: TUERKIS, emissiveIntensity: 1.25 }), signal = new THREE.MeshStandardMaterial({ color: 0xe8731c, roughness: 0.5, metalness: 0.2 });
    const n = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, form = (b, l, r) => { const s = new THREE.Shape(), a = b / 2, c = l / 2; s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.lineTo(a, -c + r); s.lineTo(a, c - r); s.lineTo(a - r, c); s.lineTo(-a + r, c); s.lineTo(-a, c - r); s.lineTo(-a, -c + r); s.closePath(); return s; };
    const platte = (b, l, r, h, m, y) => { const o = n(new THREE.ExtrudeGeometry(form(b, l, r), { depth: h, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0022, bevelSegments: 2 }), m, 0, y, 0.15); o.rotation.x = -Math.PI / 2; return o; };
    platte(0.07, 0.104, 0.014, 0.011, dunkel, 0.058); platte(0.056, 0.086, 0.011, 0.004, hell, 0.072);
    n(new THREE.CylinderGeometry(0.0205, 0.0225, 0.007, 36), dunkel, 0, 0.0805, 0.142); const ring = n(new THREE.TorusGeometry(0.0178, 0.0016, 10, 40), licht, 0, 0.0842, 0.142); ring.rotation.x = Math.PI / 2; const linse = n(new THREE.SphereGeometry(0.0135, 24, 12, 0, 7, 0, 1.25), licht.clone(), 0, 0.0775, 0.142);
    for (let i = 0; i < 3; i++) n(new THREE.BoxGeometry(0.008, 0.0016, 0.0045), licht, -0.013 + i * 0.013, 0.0785, 0.183); n(new THREE.BoxGeometry(0.03, 0.0018, 0.004), signal, 0, 0.0785, 0.106);
    g.userData = { linse, licht }; return g;
}
export class OrbiArm {
    constructor() {
        this.g = new THREE.Group(); this.g.visible = false; this.g.name = 'orbi-arm'; this.arm = new THREE.Group(); this.g.add(this.arm); this.halter = null;
        this.fuell = new THREE.PointLight(0xbff5ea, 0, 1.6, 1.2); this.fuell.position.set(-0.05, 0.12, -0.2); this.g.add(this.fuell);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0.5, 0, 0, 1, 1, 1]), 2));
        this.kegel = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uT: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: 'uniform float uA, uT; varying vec2 vU; void main(){ float r = vU.y < .001 ? .5 : (vU.x - .5 * (1. - vU.y)) / vU.y; float s = .72 + .28 * sin(r * 46. + sin(uT * 1.7) * 2.) * sin(r * 19. - uT); float a = (.34 * (1. - vU.y) + .10) * s * smoothstep(0., .08, r) * smoothstep(1., .92, r); gl_FragColor = vec4(vec3(.18, .90, .77) * a * uA, 1.); }' })); this.kegel.frustumCulled = false; this.kegel.renderOrder = 9; this.g.add(this.kegel);
        ladeWerkzeuge().then(() => { const h = bauHand('faust', true, [0.075, -0.232, -0.47], [0.2, 0.95, -0.35], [-0.8, -0.28, 0.42], [-0.62, -0.46, -0.16], [-0.06, 0.62, 0.42]); if (!h) return; this.arm.add(h); const a = h.children[1], d = this.d = geraet(); a.add(d); this.linse = d.userData.linse; });
    }
    // k = 0 (unten) bis 1 (oben), szene/cam = womit gerade gezeichnet wird, ecken = untere Kante der Anzeige in Bildkoordinaten (−1 bis 1)
    update(k, t, szene, cam, ecken) {
        const g = this.g; g.visible = k > 0 && !!szene; if (!g.visible) return; if (this.halter !== szene) { szene.add(g); this.halter = szene; }
        cam.updateMatrixWorld(); cam.matrixWorld.decompose(g.position, g.quaternion, g.scale); const e = 1 - (1 - k) ** 3, F = Math.tan(cam.fov * Math.PI / 360) / Math.tan(35 * Math.PI / 180);   // bei weitem Bildwinkel rückt der Arm nach außen, damit er im Bild gleich liegt
        this.arm.position.set(-0.10 * (1 - e) + Math.sin(t * 1.3) * 0.002, -0.34 * (1 - e) + Math.sin(t * 1.9) * 0.0025 + (1 - F) * 0.2, 0); this.arm.rotation.set(-0.5 * (1 - e), 0, 0.25 * (1 - e)); this.fuell.intensity = 0.42 * e;
        const m = this.kegel.material.uniforms; m.uT.value = t; m.uA.value = this.linse && ecken ? Math.max(0, e * 1.6 - 0.6) : 0; if (!this.linse) return; this.linse.material.emissiveIntensity = 0.6 + e * 1.1 + Math.sin(t * 9) * 0.12;
        if (ecken) { g.updateMatrixWorld(true); const um = g.matrixWorld.clone().invert(), l = this.linse.getWorldPosition(V()).applyMatrix4(um); l.y += 0.004; const T = Math.tan(cam.fov * Math.PI / 360), z = -l.z, P = this.kegel.geometry.attributes.position; P.setXYZ(0, l.x, l.y, l.z); ecken.forEach(([x, y], i) => P.setXYZ(i + 1, x * T * cam.aspect * z, y * T * z, -z)); P.needsUpdate = true; }
    }
}
