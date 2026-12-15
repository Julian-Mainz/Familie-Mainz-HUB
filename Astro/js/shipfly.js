// Astro räumt auf – eigene Schiffe fliegen: Steuerung (Maus lenkt, W/S/A/D/Leertaste/Strg schieben, Umschalt Boost),
// Cockpit- und Außenansicht (Taste V), eingebaute Saugdüse (linke Maustaste), Schneidlaser beim B7 (rechte Maustaste),
// Laderaum, Abgabe an der Station, Starten und Landen im Hangar, Aussteigen und Einsteigen im All.
import * as THREE from '../three.module.min.js';
import { SHIPS, buildShip } from './ships.js';
import { KINDS, UP } from './data.js';
import { DOCK, PORTS } from './station.js';
import { EARTH_C, EARTH_R, SUN_DIR, pbr } from './gfx.js';
import { dotTexture } from './world.js';

export const shipDef = id => SHIPS.find(s => s.id === id);
const V = () => new THREE.Vector3();
const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;

export class Flight {
    constructor(G) {
        this.G = G; this.view = 'aussen'; this.id = null; this.yaw = 0; this.pitch = 0; this.roll = 0; this.budget = 0; this.thrust = 0; this.fullT = 0;
        this.holder = new THREE.Group(); this.holder.visible = false; G.scene.add(this.holder);
        this.fwd = V(); this.up = V(); this.right = V(); this.tmpQ = new THREE.Quaternion();
        // Teile, die in die Düse fliegen
        this.FMAX = 500; this.fly = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.25, 0), new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 0.8, roughness: 0.35 }), this.FMAX);
        this.fly.frustumCulled = false; this.fly.count = 0; this.fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(this.fly); this.flyers = []; this.o = new THREE.Object3D();
        // Saugkegel
        this.coneMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.cone = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.15, 1, 32, 1, true), this.coneMat); this.cone.visible = false; G.scene.add(this.cone);
        this.buildCockpit();
    }
    get def() { return shipDef(this.id); }
    get cap() { return this.def ? this.def.cargo : 0; }
    // ---------- Modell ----------
    setShip(id) {
        if (!id) { this.id = null; this.holder.clear(); this.holder.visible = false; return; }
        if (this.id === id && this.model) return;
        this.id = id; this.holder.clear(); const m = this.model = buildShip(id); m.rotation.y = Math.PI; this.holder.add(m);
        const q = this.holder.quaternion.clone(), p = this.holder.position.clone(); this.holder.quaternion.identity(); this.holder.position.set(0, 0, 0); this.holder.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(m), size = box.getSize(V()), c = box.getCenter(V());
        m.position.y -= c.y; box.translate(V(0, -c.y, 0));
        this.L = size.z; this.H = size.y; this.radius = Math.max(size.x, size.z, size.y) * 0.42;
        this.nozzle = V(0, 0, box.min.z - 0.3); this.seat = V(0, box.max.y - size.y * 0.3, box.min.z + size.z * 0.22);
        // Triebwerksglühen: alle leuchtenden Düsenflächen
        this.glows = []; m.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0x7cc4ff) { o.material = o.material.clone(); this.glows.push(o.material);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.4), color: 0x9fd8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); o.add(sp); sp.position.z = 0.4; this.glowSprites = (this.glowSprites || []); this.glowSprites.push(sp); } });
        this.holder.quaternion.copy(q); this.holder.position.copy(p);
        this.drawDash(true);
    }
    // ---------- Cockpit (eigene kleine Szene, wird über die Welt gezeichnet) ----------
    buildCockpit() {
        const s = this.cs = new THREE.Scene(); this.cc = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
        s.add(new THREE.AmbientLight(0x2a3346, 0.8)); this.cSun = new THREE.DirectionalLight(0xfff1dc, 2.5); s.add(this.cSun);
        const fr = pbr('metall', { color: 0x2b3038, env: 1 }), lack = pbr('lack', { repeat: 0.5, color: 0xd9dcdf, env: 0.8 }), glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x67e8f9, emissiveIntensity: 0.6 });
        if (this.G.gfx) s.environment = this.G.gfx.envTex;
        const box = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); s.add(o); return o; };
        // Armaturenbrett, Rahmen der Kanzel
        box(2.6, 0.5, 0.9, fr, 0, -0.6, -1.0, -0.35); box(2.6, 0.03, 0.06, glow, 0, -0.33, -0.62);
        for (const sx of [-1, 1]) { box(0.08, 1.9, 0.1, fr, sx * 1.12, 0.05, -1.25, 0, 0, sx * 0.32); box(0.6, 1.2, 0.08, lack, sx * 1.55, -0.3, -0.9, 0, -sx * 0.9); }
        box(3, 0.1, 0.12, fr, 0, 0.95, -1.15, 0.25); box(0.05, 0.9, 0.05, fr, 0, 0.55, -1.25, 0.25);
        // Bildschirme
        this.dash = []; [[-0.42, -0.4], [0.42, -0.4]].forEach(([x, y]) => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
            const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.35), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1 })); m.position.set(x, y, -0.8); m.rotation.x = -0.35; m.scale.setScalar(0.85); s.add(m); this.dash.push(t); });
    }
    drawDash(force) {
        if (!this.def || !this.dash) return; const now = performance.now(); if (!force && now - (this.dashT || 0) < 200) return; this.dashT = now;
        const st = this.G.state, cg = st.cargo || { n: 0 }, sp = Math.round(this.G.player.vel.length());
        let c = this.dash[0].image.getContext('2d'); c.fillStyle = '#020617'; c.fillRect(0, 0, 320, 180); c.fillStyle = '#67e8f9'; c.font = FONT(700, 22); c.fillText(this.def.name.toUpperCase(), 14, 32);
        c.font = FONT(700, 64); c.fillStyle = '#e2e8f0'; c.fillText(sp, 14, 112); c.font = FONT(500, 20); c.fillStyle = '#94a3b8'; c.fillText('m/s', 14 + c.measureText(String(sp)).width * 3.3, 112); c.fillText(this.boost ? 'BOOST' : 'Reisegeschwindigkeit', 14, 150); this.dash[0].needsUpdate = true;
        c = this.dash[1].image.getContext('2d'); c.fillStyle = '#020617'; c.fillRect(0, 0, 320, 180); c.fillStyle = '#facc15'; c.font = FONT(700, 22); c.fillText('LADERAUM', 14, 32);
        const f = Math.min(1, cg.n / this.cap); c.fillStyle = '#1e293b'; c.fillRect(14, 60, 292, 30); c.fillStyle = f >= 1 ? '#ef4444' : '#22c55e'; c.fillRect(14, 60, 292 * f, 30);
        c.fillStyle = '#e2e8f0'; c.font = FONT(700, 26); c.fillText(`${Math.floor(cg.n).toLocaleString('de-DE')} / ${this.cap.toLocaleString('de-DE')}`, 14, 130); c.font = FONT(500, 18); c.fillStyle = '#94a3b8'; c.fillText(f >= 1 ? 'Voll – ab zur Station' : 'Teile an Bord', 14, 160); this.dash[1].needsUpdate = true;
    }
    // ---------- Zustände ----------
    place(p, yaw, pitch = 0) { this.G.player.pos.copy(p); this.yaw = yaw; this.pitch = pitch; this.roll = 0; this.holder.position.copy(p); this.holder.rotation.set(pitch, yaw, 0, 'YXZ'); }
    launch() {
        const G = this.G, st = G.state; this.setShip(st.shipSel); const out = DOCK.clone().setY(0).normalize(), p = DOCK.clone().addScaledVector(out, 30 + this.radius);
        this.place(p, Math.atan2(-out.x, -out.z), 0); G.player.yaw = this.yaw; G.player.pitch = 0; G.player.vel.copy(out).multiplyScalar(12);
        st.shipAt = 'space'; st.stat.shipFlights = (st.stat.shipFlights || 0) + 1; this.board();
    }
    board() { const G = this.G; G.flying = true; G.state.flying = true; this.holder.visible = this.view === 'aussen'; document.body.classList.add('flying'); G.player.yaw = this.yaw; G.player.pitch = this.pitch; G.ui && G.ui.shipbar(); this.drawDash(true); }
    enter() { const G = this.G; G.player.pos.copy(this.holder.position); G.player.vel.set(0, 0, 0); G.sound.tone(520, 0.12, 'sine', 0.1, 1.5, 0.2); this.board(); G.ui.flash(`An Bord: ${this.def.name}`, true); }
    exitEVA() {
        const G = this.G, st = G.state; G.flying = false; st.flying = false; this.holder.visible = true; document.body.classList.remove('flying'); this.cone.visible = false; this.G.wrecks.beam(false);
        this.right.set(1, 0, 0).applyQuaternion(this.holder.quaternion); G.player.pos.copy(this.holder.position).addScaledVector(this.right, -(this.radius + 2.5)); G.player.vel.set(0, 0, 0);
        G.player.yaw = this.yaw; G.player.pitch = 0; st.shipPos = [...this.holder.position.toArray().map(v => Math.round(v * 100) / 100), this.yaw, this.pitch]; G.tools.select(st.tool); G.ui.hotbar(); G.ui.flash('Ausgestiegen – E zum Einsteigen');
        G.sound.tone(400, 0.12, 'sine', 0.1, 0.7, 0.2); G.save();
    }
    parkFromSave() { const st = this.G.state; if (st.shipAt !== 'space' || !st.shipSel || !st.shipPos) return; this.setShip(st.shipSel); const [x, y, z, yaw, pitch] = st.shipPos; this.place(new THREE.Vector3(x, y, z), yaw || 0, pitch || 0); this.holder.visible = true; this.G.player.pos.copy(this.G.state.player ? new THREE.Vector3().fromArray(this.G.state.player.p) : this.G.player.pos); }
    canLand() { return this.G.flying && this.holder.position.distanceTo(DOCK) < 45 + this.radius; }
    canEnter() { const st = this.G.state; return !this.G.flying && st.shipAt === 'space' && this.id && this.holder.visible && this.G.player.pos.distanceTo(this.holder.position) < this.radius + 7; }
    sell(auto) {
        const G = this.G, st = G.state, cg = st.cargo; if (!cg || !cg.n) return 0; const v = Math.floor(cg.value * UP.rec.vals[st.up.rec]);
        st.credits += v; st.stat.earned += v; st.stat.sold += cg.n; G.ui.flash(`${cg.n.toLocaleString('de-DE')} Teile aus dem Laderaum abgegeben: + ${v.toLocaleString('de-DE')} ★`, true); G.sound.cash();
        cg.n = 0; cg.value = 0; this.drawDash(true); return v;
    }
    // ---------- Jedes Bild ----------
    update(dt, mouse) {
        const G = this.G, st = G.state, P = G.player, k = P.keys, d = this.def; if (!d) return;
        // Lenken: Schiff folgt der Mausrichtung mit begrenzter Drehrate
        const agi = d.id === 'mf40' ? 0.9 : d.id === 'b7' ? 1.5 : 2.3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        const dy = wrap(P.yaw - this.yaw), dp = P.pitch - this.pitch, step = agi * dt;
        this.yaw += Math.max(-step, Math.min(step, dy * Math.min(1, dt * 6))); this.pitch += Math.max(-step, Math.min(step, dp * Math.min(1, dt * 6)));
        this.roll += (Math.max(-0.6, Math.min(0.6, -dy * 1.2)) - this.roll) * Math.min(1, dt * 3);
        this.holder.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');
        this.fwd.set(0, 0, -1).applyQuaternion(this.holder.quaternion); this.up.set(0, 1, 0).applyQuaternion(this.holder.quaternion); this.right.set(1, 0, 0).applyQuaternion(this.holder.quaternion);
        // Schub
        const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), u = (k.has('Space') ? 1 : 0) - (k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC') ? 1 : 0);
        this.boost = (k.has('ShiftLeft') || k.has('ShiftRight')) && f > 0;
        const wish = V().addScaledVector(this.fwd, f).addScaledVector(this.right, r * 0.6).addScaledVector(this.up, u * 0.6); if (wish.lengthSq() > 1) wish.normalize();
        this.thrust += ((wish.lengthSq() > 0.01 ? (this.boost ? 1 : 0.6) : 0.08) - this.thrust) * Math.min(1, dt * 4);
        const acc = d.id === 'mf40' ? 0.6 : d.id === 'b7' ? 0.9 : 1.3; P.vel.lerp(wish.multiplyScalar(d.speed * (this.boost ? 1.8 : 1)), 1 - Math.exp(-acc * dt));
        P.pos.addScaledVector(P.vel, dt);
        G.station.collide(P.pos, P.vel, this.radius);
        const dp2 = P.pos.clone().sub(EARTH_C), dl = dp2.length(); if (dl < EARTH_R + 250) P.pos.copy(EARTH_C).addScaledVector(dp2.normalize(), EARTH_R + 250);
        const ol = P.pos.length(); if (ol > 2600) P.pos.multiplyScalar(2600 / ol);
        this.holder.position.copy(P.pos);
        this.glows.forEach(m => m.emissiveIntensity = 1 + this.thrust * 7); (this.glowSprites || []).forEach(s => { s.material.opacity = this.thrust * 0.9; s.scale.setScalar(1 + this.thrust * 3); });
        G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0.04 + this.thrust * 0.12, 0.2);
        // Kamera
        const cam = G.camera; this.holder.updateMatrixWorld(true);
        if (this.view === 'cockpit') { cam.position.copy(this.seat).applyMatrix4(this.holder.matrixWorld); cam.quaternion.copy(this.holder.quaternion); this.holder.visible = false; }
        else {
            const want = P.pos.clone().addScaledVector(this.fwd, -(this.L * 0.75 + 5)).addScaledVector(this.up, this.H * 0.8 + 1.8);
            if (!this.camInit) { cam.position.copy(want); this.camInit = true; } else cam.position.lerp(want, 1 - Math.exp(-dt * 7));
            cam.up.copy(this.up); cam.lookAt(P.pos.clone().addScaledVector(this.fwd, 25)); cam.up.set(0, 1, 0); this.holder.visible = true;
        }
        cam.getWorldDirection(P.dir);
        // Saugdüse
        const noz = this.nozzle.clone().applyMatrix4(this.holder.matrixWorld), cg = st.cargo || (st.cargo = { n: 0, value: 0 }), sec = G.world.sectorAt(P.pos);
        const sucking = mouse.l; this.cone.visible = sucking;
        if (sucking) {
            const len = d.range, rad = Math.tan(Math.acos(Math.cos(d.cone))) * len * 0.9; this.cone.scale.set(rad, len, rad); this.cone.position.copy(noz).addScaledVector(this.fwd, len / 2); this.cone.quaternion.setFromUnitVectors(V().set(0, -1, 0), this.fwd);
            this.coneMat.opacity = 0.05 + Math.sin(performance.now() / 60) * 0.02;
            if (cg.n >= this.cap) { if (performance.now() - this.fullT > 3000) { this.fullT = performance.now(); G.sound.full(); G.ui.flash('Laderaum voll – ab zur Station (Abgabeport oder Hangar)'); } this.budget = 0; }
            else if (sec) {
                this.budget = Math.min(this.budget + d.rate * dt, d.rate * 0.3 + 1); const n = Math.floor(this.budget);
                if (n > 0) { const list = sec.cone(noz, this.fwd, d.range, Math.cos(d.cone), Math.min(n, this.cap - cg.n)); let got = 0;
                    for (const i of list) { if (!sec.take(i)) continue; const kd = sec.kind[i], val = KINDS[kd].value * sec.def.per; cg.n++; cg.value += val; st.total += sec.def.per; st.stat.caught++; got++; if (kd === 4) st.stat.gold++;
                        if (this.flyers.length < this.FMAX) { const p = V().fromArray(sec.pos, i * 3); this.flyers.push({ p, from: p.clone(), t: 0, dur: Math.min(1.1, 0.2 + p.distanceTo(noz) / 40), s: sec.scl[i] / 0.22 * 0.7 }); } }
                    this.budget -= Math.max(got, n * 0.5); if (got) { G.sound.pop(false); G.onCatch(got); } if (sec.left <= 0 && G.sectorDone) G.sectorDone(sec); }
            }
            G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, 0.2, 0.05);
        } else { this.budget = 0; G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, 0, 0.05); }
        // Fliegende Teile
        const o = this.o; let c = 0;
        for (let i = this.flyers.length - 1; i >= 0; i--) { const fl = this.flyers[i]; fl.t += dt; const t = Math.min(1, fl.t / fl.dur), e = t * t; o.position.copy(fl.from).lerp(noz, e); o.scale.setScalar(fl.s * (1 - e * 0.7)); o.rotation.set(fl.t * 7, fl.t * 5, 0); o.updateMatrix();
            if (t >= 1) { this.flyers.splice(i, 1); continue; } this.fly.setMatrixAt(c++, o.matrix); }
        this.fly.count = c; this.fly.instanceMatrix.needsUpdate = true;
        // Schneidlaser (B7)
        if (d.laser) { const on = mouse.r; G.wrecks.beam(on, noz.clone().addScaledVector(this.up, -0.4), noz, this.fwd, d.laserRange, d.laser, dt); }
        // Abgabe an der Station
        if (cg.n && (PORTS.some(q => q.distanceTo(P.pos) < 30 + this.radius) || P.pos.distanceTo(DOCK) < 50 + this.radius)) this.sell(true);
        this.drawDash(false);
        // Cockpit-Licht nach der Sonne
        const iq = cam.quaternion.clone().invert(); this.cSun.position.copy(SUN_DIR).applyQuaternion(iq).multiplyScalar(5);
        this.cc.aspect = cam.aspect; this.cc.fov = cam.fov; this.cc.updateProjectionMatrix();
    }
    toggleView() { this.view = this.view === 'cockpit' ? 'aussen' : 'cockpit'; this.camInit = false; this.G.ui.flash(this.view === 'cockpit' ? 'Ansicht: Cockpit' : 'Ansicht: außen'); }
}
