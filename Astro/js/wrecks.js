// Astro räumt auf – Wracks (Großschrott) in den Sektoren: Raketenstufen, Satelliten, Kapseln, Tanks, Stationsmodule.
// Zerlegen mit dem Schneidlaser (Taste 5) oder mit Sprengladungen (Taste 6). Dazu Funken, Explosionen, Trümmer, Belohnung.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex } from './gfx.js';
import { rng, dotTexture } from './world.js';
import { SECTORS, WRECK_TYPES, wreckCount, wreckHp, wreckReward, UP } from './data.js';

let MATS = null;
function mats() {
    if (MATS) return MATS;
    MATS = { weiss: pbr('lack', { repeat: 1, ao: true, color: 0xe9eaec }), orange: pbr('lack', { repeat: 1, ao: true, color: 0xd9822b }), grau: pbr('lack', { repeat: 1, ao: true, color: 0x6b7280 }),
        metall: pbr('metall', { repeat: 1.5 }), dunkel: pbr('metall', { repeat: 1.5, color: 0x2a2e34 }), folie: pbr('folie', { repeat: 2, color: 0xdcae55 }), solar: pbr('solar', { repeat: 1 }), haut: pbr('haut', { repeat: 1, ao: true }),
        verbrannt: pbr('lack', { repeat: 1, ao: true, color: 0x2b2420 }) };
    return MATS;
}
function build(type, seed) {
    const M = mats(), g = new THREE.Group(), r = rng(seed), o = (geo, m, p, rot) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (rot) x.rotation.set(...rot); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    if (type === 'stufe') {
        o(new THREE.CylinderGeometry(1.6, 1.6, 10, 40, 1, true), M.weiss, [0, 0, 0]); o(new THREE.CylinderGeometry(1.62, 1.62, 1.6, 40, 1, true), M.orange, [0, 2.6, 0]);
        o(new THREE.CylinderGeometry(1.55, 1.55, 10, 40, 1, true), M.dunkel, [0, 0, 0]).material = M.dunkel;
        const bell = new THREE.LatheGeometry([new THREE.Vector2(0.5, 0), new THREE.Vector2(0.7, -0.8), new THREE.Vector2(1.2, -2.2)], 32); o(bell, M.dunkel, [0, -5, 0]);
        o(new THREE.TorusGeometry(1.62, 0.12, 8, 40), M.metall, [0, -4.9, 0], [Math.PI / 2, 0, 0]);
        const top = new THREE.CylinderGeometry(1.6, 1.6, 1.2, 40, 4, true); const p = top.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (r() - 0.5) * 1.6); top.computeVertexNormals(); o(top, M.grau, [0, 5.6, 0]);
        for (let i = 0; i < 2; i++) o(new THREE.CylinderGeometry(0.12, 0.12, 9, 8), M.metall, [1.7 * (i ? 1 : -1) * 0.7, 0, 1.2], null);
    } else if (type === 'sat') {
        o(new RoundedBoxGeometry(3, 3.6, 3, 2, 0.15), M.folie);
        [-1, 1].forEach(s => { o(new THREE.CylinderGeometry(0.08, 0.08, 2, 8), M.metall, [s * 2.4, 0, 0], [0, 0, Math.PI / 2]); const w = new THREE.BoxGeometry(7, 0.08, 2.4); o(w, M.solar, [s * 6.8, 0, 0], [0.3 * s, 0, 0]); });
        o(new THREE.SphereGeometry(1.6, 24, 8, 0, Math.PI * 2, 0, 0.9), M.weiss, [0, 2.6, 0.5], [-0.5, 0, 0]); o(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), M.metall, [0, 2.4, 0.4]);
    } else if (type === 'kapsel') {
        o(new THREE.LatheGeometry([new THREE.Vector2(0.01, 2.2), new THREE.Vector2(0.7, 2.1), new THREE.Vector2(1.9, 0), new THREE.Vector2(2.1, -0.3)], 40), M.weiss);
        o(new THREE.SphereGeometry(2.15, 40, 8, 0, Math.PI * 2, Math.PI * 0.75, Math.PI * 0.25), M.verbrannt, [0, 0.2, 0]);
        o(new RoundedBoxGeometry(0.9, 0.9, 0.2, 2, 0.08), M.grau, [0, 1, 1.45], [-0.6, 0, 0]);
    } else if (type === 'tank') {
        o(new THREE.SphereGeometry(2.6, 40, 24), M.orange); o(new THREE.TorusGeometry(2.62, 0.18, 8, 48), M.metall, [0, 0, 0], [Math.PI / 2, 0, 0]);
        o(new THREE.CylinderGeometry(0.25, 0.25, 2, 12), M.metall, [0, 3, 0]); o(new THREE.TorusGeometry(0.8, 0.12, 8, 24, Math.PI), M.metall, [1.4, 2.2, 0]);
    } else {
        o(new THREE.CylinderGeometry(2.2, 2.2, 8, 40, 1, true), M.haut); const inn = o(new THREE.CylinderGeometry(2.1, 2.1, 8, 40, 1, true), M.dunkel); inn.material = M.dunkel; inn.scale.x = -1;
        for (let k = 0; k < 4; k++) o(new THREE.TorusGeometry(2.22, 0.1, 8, 40), M.metall, [0, -3.5 + k * 2.3, 0], [Math.PI / 2, 0, 0]);
        o(new THREE.SphereGeometry(2.2, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.grau, [0, 4, 0], null).scale.y = 0.4;
        o(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -4, 1), new THREE.Vector3(0.5, -5.5, 1.4), new THREE.Vector3(-0.3, -7, 0.6)]), 20, 0.08, 6), M.dunkel);
    }
    g.traverse(x => { if (x.isMesh && x.material.side !== undefined && (type === 'stufe' || type === 'modul')) x.material.side = THREE.DoubleSide; });
    return g;
}

export class Wrecks {
    constructor(G) {
        this.G = G; this.list = []; this.made = new Set(); this.fx = []; this.dot = dotTexture(0.3);
        // Funken (Punkte) und Laserstrahl
        const N = 240; this.sparks = { p: new Float32Array(N * 3), v: new Float32Array(N * 3), life: new Float32Array(N), n: N, i: 0 };
        const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(this.sparks.p, 3)); sg.setAttribute('life', new THREE.BufferAttribute(this.sparks.life, 1));
        this.sparkPts = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: this.dot } },
            vertexShader: 'attribute float life; varying float vL; void main(){ vL = life; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = life > 0. ? (6. + life*14.) * (8. / -mv.z) : 0.; gl_Position = projectionMatrix*mv; }',
            fragmentShader: 'uniform sampler2D map; varying float vL; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1., .55 + vL*.4, .2 + vL*.5) * 3. * t.a, t.a * min(vL*2., 1.)); }' }));
        this.sparkPts.frustumCulled = false; G.scene.add(this.sparkPts);
        this.beam_ = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); this.beam_.visible = false; G.scene.add(this.beam_);
        this.beamGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3a00, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); this.beamGlow.visible = false; G.scene.add(this.beamGlow);
        this.hitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.hitGlow.scale.set(2.2, 2.2, 1); this.hitGlow.visible = false; G.scene.add(this.hitGlow);
        this.charges = []; this.ray = new THREE.Ray(); this.tmp = new THREE.Vector3(); this.target = null;
    }
    // Wracks für einen Sektor anlegen (sobald er gebaut ist)
    ensure() {
        const st = this.G.state;
        this.G.world.sectors.forEach((s, i) => { if (!s.built || this.made.has(i)) return; this.made.add(i);
            const r = rng(5000 + i * 31), d = SECTORS[i];
            for (let j = 0; j < wreckCount(i); j++) {
                const id = `${i}-${j}`; if ((st.wrecks || []).includes(id)) { r(); r(); r(); r(); r(); continue; }
                const t = WRECK_TYPES[Math.floor(r() * WRECK_TYPES.length)], a = r() * Math.PI * 2, b = (r() - 0.5) * 1, rr = d.r * (0.55 + r() * 0.6);
                const m = build(t.id, 900 + i * 50 + j), sc = t.size * (1 + i * 0.12); m.scale.setScalar(sc);
                m.position.set(d.cx + Math.cos(a) * Math.cos(b) * rr, d.cy + Math.sin(b) * rr * 0.6, d.cz + Math.sin(a) * Math.cos(b) * rr); m.rotation.set(r() * 6, r() * 6, r() * 6);
                const box = new THREE.Box3().setFromObject(m), sph = box.getBoundingSphere(new THREE.Sphere());
                const w = { id, sec: i, type: t, mesh: m, hp: wreckHp(i, t), max: wreckHp(i, t), reward: wreckReward(i, t), r: sph.radius * 0.85, c: sph.center.clone(), spin: new THREE.Vector3((r() - .5) * 0.06, (r() - .5) * 0.06, (r() - .5) * 0.06), flash: 0 };
                m.userData.wreck = w; this.G.scene.add(m); this.list.push(w);
            } });
    }
    // nächstes Wrack (für den Zielmonitor im B1): { d, hp, max } oder null
    nearest(p, max = 400) { let best = null; for (const w of this.list) { if (w.hp <= 0) continue; const d = Math.max(0, w.c.distanceTo(p) - w.r); if (d < max && (!best || d < best.d)) best = { d, hp: w.hp, max: w.max }; } return best; }
    // Strahl trifft Wrack? → { w, t, point }
    pick(origin, dir, range) {
        let best = null; for (const w of this.list) { const oc = this.tmp.copy(w.c).sub(origin), t = oc.dot(dir); if (t < 0 || t > range + w.r) continue; const d2 = oc.lengthSq() - t * t; if (d2 > w.r * w.r) continue;
            const th = t - Math.sqrt(w.r * w.r - d2) * 0.7; if (th < range && (!best || th < best.t)) best = { w, t: Math.max(0.5, th), point: origin.clone().addScaledVector(dir, Math.max(0.5, th)) }; }
        return best;
    }
    damage(w, amount, viaCharge) {
        if (w.dead) return; w.hp -= amount; w.flash = 1;
        if (w.hp <= 0) this.destroy(w, viaCharge);
    }
    destroy(w, viaCharge) {
        const G = this.G, st = G.state; w.dead = true; this.boom(w.c, w.r * 1.2, true);
        G.scene.remove(w.mesh); this.list.splice(this.list.indexOf(w), 1); this.charges = this.charges.filter(c => { if (c.w === w) { c.mesh.parent && c.mesh.parent.remove(c.mesh); return false; } return true; });
        st.wrecks = st.wrecks || []; st.wrecks.push(w.id); st.stat.wrecks = (st.stat.wrecks || 0) + 1; if (viaCharge) st.stat.boomKill = (st.stat.boomKill || 0) + 1;
        const v = Math.floor(w.reward * UP.rec.vals[st.up.rec]); st.credits += v; st.stat.earned += v;
        G.ui.flash(`${w.type.name} zerlegt: + ${v.toLocaleString('de-DE')} ★ Bergungsprämie`, true); G.radio('wreck', 0.7); G.save();
        if (this.target === w) this.target = null;
    }
    // Explosion: Blitz, Schockwelle, Trümmer
    boom(pos, size, big) {
        const G = this.G; G.sound.boom && G.sound.boom(big); const d = G.camera.position.distanceTo(pos); G.shake = Math.max(G.shake || 0, Math.max(0, 1 - d / (size * 12)) * (big ? 1 : 0.5));
        const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.copy(pos); G.scene.add(flash);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.copy(pos); ring.lookAt(G.camera.position); G.scene.add(ring);
        const n = big ? 70 : 24, geo = new THREE.TetrahedronGeometry(0.35, 0), mat = pbr('lack', { repeat: 1, color: 0x9ca3af }), deb = new THREE.InstancedMesh(geo, mat, n); deb.frustumCulled = false; G.scene.add(deb);
        const parts = Array.from({ length: n }, () => ({ p: pos.clone(), v: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(size * (0.8 + Math.random() * 2.2)), s: 0.4 + Math.random() * size * 0.25, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: (Math.random() - .5) * 8 }));
        for (let k = 0; k < (big ? 120 : 40); k++) this.spark(pos, size * 1.5);
        this.fx.push({ t: 0, dur: big ? 2.4 : 1.2, flash, ring, deb, parts, size });
    }
    spark(p, speed = 6) { const S = this.sparks, i = S.i = (S.i + 1) % S.n; S.p.set([p.x, p.y, p.z], i * 3); const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(speed * (0.3 + Math.random())); S.v.set([v.x, v.y, v.z], i * 3); S.life[i] = 1; }
    // Sprengladung anbringen
    placeCharge() {
        const G = this.G, st = G.state; if ((st.charges || 0) <= 0) { G.ui.flash('Keine Sprengladungen mehr – gibt es bei Rumms'); G.sound.deny(); return; }
        const hit = this.pick(G.camera.position, G.player.dir, 14); if (!hit) { G.ui.flash('Kein Wrack in Reichweite (14 m)'); G.sound.deny(); return; }
        st.charges--; const m = new THREE.Group(), M = mats();
        const body = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.3, 0.5, 2, 0.06), M.orange); m.add(body); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff2a2a, emissiveIntensity: 5 })); lamp.position.y = 0.2; m.add(lamp);
        hit.w.mesh.worldToLocal(m.position.copy(hit.point)); m.scale.setScalar(1 / hit.w.mesh.scale.x); hit.w.mesh.add(m);
        this.charges.push({ w: hit.w, mesh: m, lamp, t: 3 }); G.sound.tone(660, 0.08, 'square', 0.08, 1, 0); G.ui.flash('Ladung angebracht – Abstand halten!');
    }
    // Strahl: von der Spitze aus sichtbar, Treffer entlang origin + dir
    beam(on, tip, origin, dir, range, dps, dt) {
        const G = this.G;
        if (on) {
            const hit = this.pick(origin, dir, range), end = hit ? hit.point : origin.clone().addScaledVector(dir, range);
            [this.beam_, this.beamGlow].forEach((b, k) => { b.visible = true; b.position.copy(tip).lerp(end, 0.5); b.scale.set(G.flying ? 3 : 1, tip.distanceTo(end), G.flying ? 3 : 1); b.lookAt(end); b.rotateX(Math.PI / 2); b.material.opacity = (k ? 0.3 : 0.85) + Math.sin(performance.now() / 30) * 0.1; });
            if (hit) { this.damage(hit.w, dps * dt); this.hitGlow.visible = true; this.hitGlow.position.copy(end); this.hitGlow.scale.setScalar((G.flying ? 3 : 1.6) + Math.random() * 0.8); for (let k = 0; k < 3; k++) this.spark(end, 7); } else this.hitGlow.visible = false;
            G.sound.level(G.sound.laser || { g: { gain: { setTargetAtTime() {} } } }, hit ? 0.09 : 0.05, 0.05);
        } else { this.beam_.visible = this.beamGlow.visible = this.hitGlow.visible = false; if (G.sound.laser) G.sound.level(G.sound.laser, 0, 0.05); }
    }
    update(dt, firing, tool) {
        const G = this.G, st = G.state, cam = G.camera, dir = G.player.dir;
        this.ensure();
        // Wracks trudeln, Treffer blitzen, Spieler wird weggeschoben
        for (const w of this.list) {
            w.mesh.rotation.x += w.spin.x * dt; w.mesh.rotation.y += w.spin.y * dt; w.mesh.rotation.z += w.spin.z * dt;
            if (w.flash > 0) { w.flash = Math.max(0, w.flash - dt * 4); }
            const d = G.player.pos.distanceTo(w.c), R = w.r * 0.75 + 1 + (G.flying && G.flight ? G.flight.radius : 0); if (d < R && d > 1e-3) { const n = G.player.pos.clone().sub(w.c).multiplyScalar(1 / d); G.player.pos.addScaledVector(n, R - d); const vn = G.player.vel.dot(n); if (vn < 0) G.player.vel.addScaledVector(n, -vn * 1.2); }
        }
        // Ziel (für die Anzeige): Wrack in Blickrichtung bis 90 m
        const look = this.pick(cam.position, dir, 90); this.target = look ? look.w : null;
        // Schneidlaser (zu Fuß; im Schiff steuert der Flug den Strahl)
        const lv = st.up.laser;
        if (!G.flying) this.beam(firing && tool === 'laser' && lv > 0, G.tools.tipWorld(new THREE.Vector3()), cam.position, dir, UP.laser.range[lv], UP.laser.vals[lv], dt);
        // Sprengladungen ticken
        for (let i = this.charges.length - 1; i >= 0; i--) { const c = this.charges[i]; c.t -= dt; c.lamp.material.emissiveIntensity = (c.t % 0.5) < 0.12 ? 8 : 0.5; if (c.t < 1 && Math.floor(c.t * 8) !== c.last) { c.last = Math.floor(c.t * 8); G.sound.tone(1200, 0.04, 'square', 0.05, 1, 0); }
            if (c.t <= 0) { const p = c.mesh.getWorldPosition(new THREE.Vector3()); c.mesh.parent && c.mesh.parent.remove(c.mesh); this.charges.splice(i, 1); this.boom(p, 3, false); this.damage(c.w, UP.boom.vals[st.up.boom], true); } }
        // Funken
        const S = this.sparks; for (let i = 0; i < S.n; i++) if (S.life[i] > 0) { S.life[i] = Math.max(0, S.life[i] - dt * 1.6); S.p[i * 3] += S.v[i * 3] * dt; S.p[i * 3 + 1] += S.v[i * 3 + 1] * dt; S.p[i * 3 + 2] += S.v[i * 3 + 2] * dt; }
        this.sparkPts.geometry.attributes.position.needsUpdate = true; this.sparkPts.geometry.attributes.life.needsUpdate = true;
        // Explosionen
        const tmpO = new THREE.Object3D();
        for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; const k = f.t / f.dur;
            f.flash.scale.setScalar(f.size * (1.2 + k * 3)); f.flash.material.opacity = Math.max(0, 1 - k * 5);
            f.ring.scale.setScalar(f.size * (0.6 + k * 5)); f.ring.material.opacity = Math.max(0, 0.22 - k * 0.6); f.ring.lookAt(cam.position);
            f.parts.forEach((p, j) => { p.p.addScaledVector(p.v, dt); p.r.x += p.w * dt; tmpO.position.copy(p.p); tmpO.rotation.copy(p.r); tmpO.scale.setScalar(p.s * Math.max(0, 1 - k)); tmpO.updateMatrix(); f.deb.setMatrixAt(j, tmpO.matrix); }); f.deb.instanceMatrix.needsUpdate = true;
            if (k >= 1) { [f.flash, f.ring, f.deb].forEach(o => G.scene.remove(o)); f.deb.geometry.dispose(); this.fx.splice(i, 1); } }
    }
}
