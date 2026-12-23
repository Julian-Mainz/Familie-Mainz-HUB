// Astro räumt auf – Werkzeuge zu Fuß (Fahrplan Schritt 5). Jedes hat einen Fall, in dem es das beste ist:
//   Kescher        – präzise, fast ohne Strom; nur er lässt Goldbolzen heil und fängt Sternsplitter
//   Saugi 3000     – breiter Kegel, am schnellsten bei Kleinkram; Solarpanels sind zu sperrig für die Düse
//   Traktorstrahl  – größte Reichweite; zieht auch Solarpanels, Netzpakete und Wracksegmente heran
//   Netzgranate    – bündelt eine Schrottwolke aus der Ferne zu einem Paket, auch bei vollem Rucksack
//   Schneidlaser   – zerlegt Wracks in wertvolle Segmente (in wracks.js)
//   Sprengladung   – knackt gepanzerte Wracks (in wracks.js)
// Alles außer dem Kescher zieht Strom aus dem Anzug-Akku.
import * as THREE from '../three.module.min.js';
import { KINDS, UP, TOOLS } from './data.js';
import { dotTexture } from './world.js';
import { SUN_DIR } from './gfx.js';
import { BAU } from './werkzeug-modelle.js';
import { ladeWerkzeuge, bauWerkzeug, haende, beleben, TUERKIS } from './werkzeug-glb.js';

const V = () => new THREE.Vector3();
// Stromverbrauch (Energie je Sekunde bzw. je Einsatz)
export const STROM = { net: 0.15, vac: 1.5, beam: 2.5, nade: 6, laser: 3, rep: 2, harp: 2.5, harpSchuss: 4, bohr: 3 };
// Lage in der Hand: Maßstab, Griffpunkt vor der Kamera, Drehung
export const HAND = { net: { s: 0.5, p: [0.27, -0.2, -0.5], r: [0.1, 0.27, -0.06] }, vac: { s: 0.5, p: [0.27, -0.15, -0.5], r: [0.07, 0.3, -0.05] }, beam: { s: 0.56, p: [0.26, -0.17, -0.5], r: [0.07, 0.32, -0.05] },
    nade: { s: 0.9, p: [0.27, -0.2, -0.6], r: [0.1, 0.5, 0.15] }, laser: { s: 0.52, p: [0.26, -0.17, -0.48], r: [0.06, 0.32, -0.05] }, charge: { s: 0.7, p: [0.24, -0.2, -0.68], r: [0.45, 0.25, -0.05] },
    rep: { s: 0.62, p: [0.26, -0.18, -0.52], r: [0.07, 0.34, -0.05] }, harp: { s: 0.52, p: [0.27, -0.18, -0.48], r: [0.06, 0.3, -0.05] }, bohr: { s: 0.52, p: [0.28, -0.17, -0.5], r: [0.06, 0.32, -0.05] } };
const bau = id => bauWerkzeug(id) || BAU[id]();                                   // aus der Modell-Werkstatt, sonst das Code-Modell
const GOLD_KRATZER = 0.25;   // Goldbolzen, die nicht mit dem Kescher gefangen werden, bringen nur ein Viertel

export class Tools {
    constructor(G) {
        this.G = G; this.cur = G.state.tool || 'net'; this.cool = 0; this.nadeCool = 0; this.holding = false; this.swingT = 1; this.budget = 0;
        // Eigene Szene für das Werkzeug in der Hand (wird über die Welt gezeichnet)
        this.vs = new THREE.Scene(); this.vc = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
        this.vs.add(new THREE.AmbientLight(0x1a2033, 0.4)); this.vSun = new THREE.DirectionalLight(0xfff1dc, 2.1); this.vEarth = new THREE.DirectionalLight(0x4f7dcc, 0.6); this.vs.add(this.vSun, this.vEarth);
        this.vFill = new THREE.DirectionalLight(0xe6ecff, 1.5); this.vFill.position.set(-1, 1.4, 1.2); this.vs.add(this.vFill);   // Aufhelllicht von oben links, damit das Werkzeug immer lesbar ist
        if (G.gfx) G.gfx.envSetzen(this.vs);
        this.models = Object.fromEntries(Object.entries(BAU).map(([id, bau]) => [id, bau()]));
        Object.entries(this.models).forEach(([id, m]) => { m.visible = false; m.scale.setScalar(HAND[id].s); this.vs.add(m); });
        if (G.gfx) G.gfx.setViewModel(this.vs, this.vc);
        this.models[this.cur].visible = true; this.traeg = { x: 0, y: 0 };
        this.fertig = ladeWerkzeuge().then(da => !!da && this.einsetzen());
        // Fliegende Teile (Pool)
        this.FMAX = 600; this.flyGeo = new THREE.IcosahedronGeometry(0.22, 0);
        this.fly = new THREE.InstancedMesh(this.flyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.35 }), this.FMAX); this.fly.frustumCulled = false; this.fly.count = 0;
        this.fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.fly.setColorAt(0, new THREE.Color()); G.scene.add(this.fly); this.flyers = [];
        // Strahl und Saugkegel
        this.beamLine = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.03, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        this.beamLine.visible = false; G.scene.add(this.beamLine);
        this.streaks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(240 * 3), 3)), new THREE.PointsMaterial({ map: dotTexture(), color: 0xa5f3fc, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.streaks.frustumCulled = false; this.streaks.visible = false; this.streakSeed = Array.from({ length: 240 }, () => [Math.random(), Math.random() * Math.PI * 2, Math.random()]); G.scene.add(this.streaks);
        // Netzgranate (fliegt als eigenes Modell, platzt zu einer grünen Netzkugel)
        this.nades = []; this.nadeGeo = new THREE.IcosahedronGeometry(1, 1); this.hinweise = {};
        this.tmp = new THREE.Object3D(); this.col = new THREE.Color();
    }
    // Modelle aus der Werkstatt einsetzen, sobald sie geladen sind (Teil 10), mit Handschuhen
    einsetzen() { for (const id of Object.keys(this.models)) { const neu = bauWerkzeug(id), alt = this.models[id]; if (!neu) continue; haende(neu, id, HAND[id]); neu.scale.setScalar(HAND[id].s); neu.visible = alt.visible; this.vs.remove(alt); this.vs.add(neu); this.models[id] = neu; } return true; }
    // ---------- Wechseln ----------
    has(id) { const t = TOOLS.find(x => x.id === id); return t && t.need(this.G.state); }
    select(id) { if (!this.has(id) || id === this.cur) return; this.models[this.cur].visible = false; this.cur = id; this.G.state.tool = id; this.models[id].visible = true; this.swapT = 0; this.G.ui.hotbar(); this.G.sound.tone(700, 0.05, 'square', 0.04, 1, 0); }
    cycle(d) { const list = TOOLS.filter(t => t.need(this.G.state)).map(t => t.id); const i = list.indexOf(this.cur); this.select(list[(i + d + list.length) % list.length]); }
    // Spitze des Werkzeugs in der Welt (dahin fliegen die Teile)
    tipWorld(out) { const cam = this.G.camera, m = this.models[this.cur], W = Math.PI / 360, k = Math.tan(cam.fov * W) / Math.tan(Math.min(70, cam.fov) * W); m.updateMatrix(); out.copy(m.userData.tip).applyMatrix4(m.matrix); out.x *= k; out.y *= k;          // Das Werkzeug hat höchstens 70° Bildwinkel, die Welt oft mehr: sonst säße der Strahl neben der Mündung
        return out.applyQuaternion(cam.quaternion).add(cam.position); }
    hinweis(id, text, ms = 12000) { const t = performance.now(); if (t - (this.hinweise[id] || -1e9) < ms) return; this.hinweise[id] = t; this.G.ui.flash(text); }
    strom(id, menge) { return this.G.strom(menge, id); }
    // ---------- Einfangen ----------
    room() { return this.G.cap() - this.G.state.bag.n; }
    grab(sector, list, speed, tool = this.cur) {
        const G = this.G, tip = this.tipWorld(V()); let got = 0;
        for (const i of list) {
            if (this.room() <= 0) break; if (!sector.take(i)) continue;
            const k = sector.kind[i], bk = G.state.bag.k || (G.state.bag.k = [0, 0, 0, 0, 0, 0]); bk[k]++; G.ui.sammeln && G.ui.sammeln(1); const heil = k !== 4 || tool === 'net', val = KINDS[k].value * sector.def.per * (heil ? 1 : GOLD_KRATZER); G.state.bag.n++; G.state.bag.value += val; G.state.stat.caught++; G.state.total += sector.def.per; got++;
            if (k === 4) { G.state.stat.gold++; if (heil) { G.state.stat.goldHeil = (G.state.stat.goldHeil || 0) + 1; G.radio('gold', 0.5); G.ui.ereignis && G.ui.ereignis('Goldbolzen heil geborgen', 'teile'); } else this.hinweis('kratzer', 'Goldbolzen zerkratzt – mit dem Kescher (Taste 1) bringt er den vollen Wert'); }
            if (this.flyers.length < this.FMAX) { const p = V().fromArray(sector.pos, i * 3); this.flyers.push({ p, from: p.clone(), t: 0, dur: Math.min(0.9, 0.12 + p.distanceTo(tip) / speed), k, s: sector.scl[i] / 0.22 * 0.6, gold: k === 4 }); }
            else G.sound.pop(k === 4);
        }
        if (got) G.onCatch(got);
        return got;
    }
    full() { const G = this.G; if (G.state.up.tele) { G.teleportBag(); return false; } if (performance.now() - (this.fullT || 0) > 2500) { this.fullT = performance.now(); G.sound.full(); G.radio('full', 1); G.ui.flash('Rucksack voll – ab zum Recycler!'); } return true; }
    use(dt, down, alt) {
        const G = this.G, st = G.state, cam = G.camera, dir = G.player.dir, F = G.funde;
        // Sektor: wo man steht – oder, für Saugi und Traktorstrahl, wohin man zielt (aus der Ferne in die Wolke hinein)
        const reichweite = this.cur === 'vac' || this.cur === 'beam' ? UP[this.cur].range[st.up[this.cur]] || 0 : 0;
        let sec = G.world.sectorAt(cam.position); for (let k = 1; !sec && k <= 4 && reichweite; k++) sec = G.world.sectorAt(V().copy(cam.position).addScaledVector(dir, reichweite * k / 4));
        this.cool -= dt; this.nadeCool -= dt; let active = false;
        const leer = G.akkuLeer(), sperre = id => { if (id === 'vac' && G.saugiVoll && G.saugiVoll()) { this.hinweis('staub', 'Saugi voller Mondstaub – an Schleuse oder Abgabeports ausblasen lassen', 4000); return true; } if (!leer) return false; this.hinweis('leer', 'Anzug-Akku leer – nur der Kescher geht noch. Taste N: Notruf', 4000); return true; };
        const wantNade = (alt && st.up.nade) || (down && this.cur === 'nade');
        if (wantNade && this.nadeCool <= 0 && !this._nadeHeld) { this._nadeHeld = true; if (!sperre('nade')) { this.strom('nade', STROM.nade); this.throwNade(); } }
        if (!alt && !(down && this.cur === 'nade')) this._nadeHeld = false;
        if (down && this.cur === 'charge' && !this._chargeHeld && G.wrecks) { this._chargeHeld = true; G.wrecks.placeCharge(); }
        if (!down) this._chargeHeld = false;
        this.firing = down && this.cur === 'laser' && !sperre('laser');
        if (this.firing) this.strom('laser', STROM.laser * dt);
        this.repariert = down && this.cur === 'rep' && !sperre('rep');                // Reparaturgerät (wrecks.js zeigt den Strahl)
        if (this.repariert) this.strom('rep', STROM.rep * dt);
        // Kescher: präzise, fast ohne Strom, lässt Gold heil, fängt Sternsplitter
        if (down && this.cur === 'net' && this.cool <= 0) {
            this.cool = 0.38; this.swingT = 0; G.sound.swing(); this.strom('net', STROM.net); const R = UP.net.vals[st.up.net];
            G.checkStar(R + 1.5, true);
            const fund = F && F.imKegel(cam.position, dir, R + 1.5, Math.cos(0.75), ['paket', 'seg'])[0]; if (fund) F.ziehen(fund, 0.35);
            if (this.room() <= 0) this.full(); else if (sec) this.grab(sec, sec.cone(cam.position, dir, R, Math.cos(0.75), 40 + st.up.net * 20), 18);
        }
        if (down && (this.cur === 'vac' || this.cur === 'beam') && !sperre(this.cur)) {
            active = true; const isVac = this.cur === 'vac', lvl = st.up[this.cur], rate = UP[this.cur].vals[lvl], range = UP[this.cur].range[lvl];
            this.strom(this.cur, STROM[this.cur] * dt); if (isVac && G.saugiStaub) G.saugiStaub(dt);
            G.checkStar(range, false);
            // Fundstücke: der Saugi holt Netzpakete, der Traktorstrahl auch Wracksegmente
            if (F) { const f = isVac ? F.imKegel(cam.position, dir, range, Math.cos(0.42), ['paket']) : F.aufStrahl(cam.position, dir, range, 1.8, ['paket', 'seg']); f.slice(0, 1).forEach(x => F.ziehen(x));
                if (isVac && F.aufStrahl(cam.position, dir, range, 1.5, ['seg']).length) this.hinweis('segsaug', 'Wracksegmente sind zu groß für den Saugi – Traktorstrahl (Taste 3) oder Kescher'); }
            this.budget = Math.min(this.budget + rate * dt, rate * 0.25 + 1);
            if (this.room() <= 0) { this.full(); this.budget = 0; }
            else if (sec && this.budget >= 1) {
                const n = Math.floor(this.budget); let list = isVac ? sec.cone(cam.position, dir, range, Math.cos(0.42), n + 24) : sec.ray(cam.position, dir, range, 1.8, n);
                if (isVac) { const vorher = list.length; list = list.filter(i => sec.kind[i] !== 3).slice(0, n); if (vorher > list.length && list.length < n) this.hinweis('panel', 'Solarpanels sind zu sperrig für den Saugi – Traktorstrahl (Taste 3) oder Kescher'); }
                this.budget -= Math.max(list.length, n * 0.5); this.grab(sec, list, isVac ? 16 : 45);
            }
        } else this.budget = 0;
        this.sucking = active;
        G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, active && this.cur === 'vac' ? 0.22 : 0, 0.05);
        if (G.sound.beam) G.sound.level(G.sound.beam, active && this.cur === 'beam' ? 0.06 : 0, 0.05);
    }
    throwNade() {
        const G = this.G, cam = G.camera; this.nadeCool = 5; G.sound.swing();
        const m = bau('nade'); m.scale.setScalar(2.5);
        m.position.copy(this.tipWorld(V())); G.scene.add(m);
        this.nades.push({ m, v: G.player.dir.clone().multiplyScalar(26).add(G.player.vel), t: 0, boom: -1 });
        G.ui.hotbar();
    }
    // ---------- Jedes Bild ----------
    update(dt, down, alt) {
        const G = this.G, st = G.state, cam = G.camera;
        this.use(dt, down, alt);
        const iq = cam.quaternion.clone().invert(); this.vSun.position.copy(SUN_DIR).applyQuaternion(iq).multiplyScalar(5); this.vEarth.position.set(0, -1, 0.15).applyQuaternion(iq).multiplyScalar(5);
        // Werkzeug in der Hand: Schwung, Wackeln, Wechsel
        const m = this.models[this.cur], H = HAND[this.cur], u = m.userData, base = H.p;
        this.swingT = Math.min(1, this.swingT + dt * 3.2); this.swapT = Math.min(1, (this.swapT ?? 1) + dt * 4);
        const sw = Math.sin(Math.min(1, this.swingT) * Math.PI), t = performance.now() / 1000, mv = G.player.moving ? 1 : 0.3;
        m.position.set(base[0] + Math.sin(t * 2.1) * 0.006 * mv - sw * 0.12, base[1] + Math.cos(t * 4.2) * 0.005 * mv - (1 - this.swapT) * 0.3 + sw * 0.06, base[2] - sw * 0.1);
        // Trägheit: das Werkzeug läuft der Blickdrehung leicht nach
        const Tr = this.traeg, dy = Math.atan2(Math.sin(G.player.yaw - (Tr.yaw ?? G.player.yaw)), Math.cos(G.player.yaw - (Tr.yaw ?? G.player.yaw))), dp = G.player.pitch - (Tr.pitch ?? G.player.pitch), kl = v => Math.max(-0.07, Math.min(0.07, v)); Tr.yaw = G.player.yaw; Tr.pitch = G.player.pitch;
        const zurueck = Math.exp(-dt * 9); Tr.x = kl(Tr.x * zurueck - dy * 0.35); Tr.y = kl(Tr.y * zurueck - dp * 0.35); const ruettelt = this.sucking || (G.bohrer && G.bohrer.aktiv && this.cur === 'bohr') ? 0.006 : 0;
        m.position.x += Tr.x * 0.12; m.position.y -= Tr.y * 0.12;
        m.rotation.set(H.r[0] - sw * 0.7 + Tr.y + Math.sin(t * 47) * ruettelt, H.r[1] + sw * 0.35 + Tr.x, H.r[2] + sw * 0.4 + Math.sin(t * 39) * ruettelt);
        if (this.cur === 'nade') m.visible = this.nadeCool <= 0;
        if (this.cur === 'charge') m.visible = (st.charges || 0) > 0;
        const akku = G.akkuAnteil(), blink = (performance.now() % 900) < 120;
        if (u.glb) {
            const h = G.harpune, bo = G.bohrer, an = h && this.cur === 'harp'; if (this.firing) m.position.x += (Math.random() - 0.5) * 0.003;
            beleben(m, { dt, t, akku, blink, schwung: this.swingT, saugt: this.sucking && this.cur === 'vac', strahlt: this.sucking && this.cur === 'beam', brennt: this.firing, repariert: this.repariert, rucksack: st.bag.n / Math.max(1, G.cap()), reichweite: UP.beam.range[st.up.beam] || 0,
                fest: an && h.fest, spannung: an ? h.spannung : 0, speer: !an || h.zustand === 'bereit', seil: !an ? 0 : h.zustand === 'flug' ? 30 : h.zustand === 'zurueck' ? -34 : h.fest && G.mouse.l ? -3 : 0, bohrt: bo && bo.aktiv, fort: bo ? bo.fort : 0 });
        } else {
        if (u.led) u.led.material.emissiveIntensity = akku < 0.2 ? (blink ? 6 : 0.2) : 2.5;
        if (u.led && u.led.material.emissive) u.led.material.emissive.setHex(akku < 0.2 ? 0xff3030 : 0x00ff66);
        if (u.ring) u.ring.material.emissiveIntensity = blink ? 5 : 2;
        if (u.duese) u.duese.forEach(d => { d.material.emissiveIntensity = this.sucking && this.cur === 'vac' ? 5 + Math.sin(t * 30) * 2 : 2; });
        if (u.lampen) u.lampen.forEach((l, i) => { l.material.emissiveIntensity = this.sucking ? ((t * 6 + i) % 1 < 0.5 ? 5 : 0.5) : 2.2; });
        if (u.spulen) u.spulen.forEach((sp, i) => { sp.material.emissiveIntensity = this.sucking && this.cur === 'beam' ? 4 + Math.sin(t * 25 - i * 1.4) * 3 : 2.4; });
        if (u.kern) u.kern.scale.setScalar(this.sucking && this.cur === 'beam' ? 1.4 + Math.sin(t * 40) * 0.3 : 1);
        if (u.plasma) { const on = this.firing; u.plasma.material.emissiveIntensity = on ? 7 + Math.sin(t * 60) * 2 : 2.5; u.linse.material.emissive.setHex(on ? 0xffa030 : 0x00ff66); u.linse.material.emissiveIntensity = on ? 9 : 3; if (on) m.position.x += (Math.random() - 0.5) * 0.004; }
        if (u.leds) u.leds.forEach((l, i) => { l.material.emissiveIntensity = (t * 3 + i * 0.33) % 1 < 0.3 ? 5 : 1; }); }
        // Strahl / Saug-Effekt in der Welt
        const tip = this.tipWorld(V());
        if (this.sucking && this.cur === 'beam') {
            const range = UP.beam.range[st.up.beam], end = cam.position.clone().addScaledVector(G.player.dir, range);
            this.beamLine.visible = true; this.beamLine.position.copy(tip).lerp(end, 0.5); this.beamLine.scale.set(1, tip.distanceTo(end), 1); this.beamLine.lookAt(end); this.beamLine.rotateX(Math.PI / 2); this.beamLine.material.opacity = 0.25 + Math.sin(t * 25) * 0.08;
        } else this.beamLine.visible = false;
        if (this.sucking) {
            const range = this.cur === 'vac' ? UP.vac.range[st.up.vac] : UP.beam.range[st.up.beam], spread = this.cur === 'vac' ? 0.42 : 0.04, a = this.streaks.geometry.attributes.position, d = G.player.dir, r = G.player.right, up = V().crossVectors(r, d);
            this.streakSeed.forEach((s, i) => { s[0] -= dt * (this.cur === 'vac' ? 1.4 : 2.5); if (s[0] < 0) { s[0] = 1; s[1] = Math.random() * Math.PI * 2; s[2] = Math.random(); }
                const dist = s[0] * range, rad = Math.tan(spread) * dist * s[2]; const p = V().copy(tip).addScaledVector(d, dist).addScaledVector(r, Math.cos(s[1]) * rad).addScaledVector(up, Math.sin(s[1]) * rad); a.setXYZ(i, p.x, p.y, p.z); });
            a.needsUpdate = true; this.streaks.visible = true; this.streaks.material.color.setHex(this.cur === 'vac' ? 0xa5f3fc : 0x67e8f9);
        } else this.streaks.visible = false;
        // Netzgranaten
        for (let j = this.nades.length - 1; j >= 0; j--) {
            const n = this.nades[j]; n.t += dt;
            if (n.boom < 0) {
                n.m.position.addScaledVector(n.v, dt); n.m.rotation.x += dt * 5; n.m.rotation.y += dt * 3;
                const sec = G.world.sectorAt(n.m.position); let hit = false;
                if (sec && n.t > 0.1) { const R0 = UP.nade.vals[st.up.nade]; hit = sec.sphere(n.m.position, R0 * 0.45, 4).length >= 4; }
                if (n.t > 1.0 || hit) { n.boom = 0; G.sound.nade(); const R = UP.nade.vals[st.up.nade], s2 = G.world.sectorAt(n.m.position), pos = n.m.position.clone();
                    G.scene.remove(n.m); n.m = new THREE.Mesh(this.nadeGeo, new THREE.MeshBasicMaterial({ color: TUERKIS, wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); n.m.position.copy(pos); G.scene.add(n.m);
                    if (s2) { const list = s2.sphere(pos, R, 60 * st.up.nade); let k = 0, teile = 0, wert = 0, gold = 0;
                        const sorten = [0, 0, 0, 0, 0, 0]; for (const i of list) { if (!s2.take(i)) continue; const kd = s2.kind[i]; k++; sorten[kd]++; teile += s2.def.per; wert += KINDS[kd].value * s2.def.per * (kd === 4 ? GOLD_KRATZER : 1); if (kd === 4) gold++; }
                        if (k) { if (k > st.stat.bestNade) st.stat.bestNade = k; st.stat.nadeTeile = (st.stat.nadeTeile || 0) + k; G.funde.paket(pos, k, teile, wert, gold, sorten);
                            G.ui.flash(`Netzpaket: ${k.toLocaleString('de-DE')} Teile gebündelt – mit Saugi oder Traktorstrahl einholen`, true); if (s2.left <= 0 && G.sectorDone) G.sectorDone(s2); } }
                    n.R = R; }
            } else {
                n.boom += dt; const k = n.boom / 0.5; n.m.scale.setScalar(Math.max(0.01, n.R * (k < 0.5 ? k * 2 : 1 - (k - 0.5) * 2))); n.m.material.opacity = 0.9 * (1 - k);
                if (k >= 1) { G.scene.remove(n.m); if (n.m.material) n.m.material.dispose(); this.nades.splice(j, 1); }
            }
        }
        // Fliegende Teile
        const fl = this.flyers; let c = 0;
        for (let j = fl.length - 1; j >= 0; j--) {
            const f = fl[j]; f.t += dt / f.dur; if (f.t >= 1) { G.sound.pop(f.gold); fl.splice(j, 1); continue; }
            const e = f.t * f.t; f.p.copy(f.from).lerp(tip, e);
        }
        for (const f of fl) { if (c >= this.FMAX) break; const s = Math.max(0.05, f.s * (1 - f.t * 0.85)); this.tmp.position.copy(f.p); this.tmp.rotation.set(f.t * 9, f.t * 7, 0); this.tmp.scale.setScalar(s); this.tmp.updateMatrix(); this.fly.setMatrixAt(c, this.tmp.matrix);
            const cs = KINDS[f.k].colors; this.col.setHex(cs[0]); this.fly.setColorAt(c, this.col); c++; }
        this.fly.count = c; this.fly.instanceMatrix.needsUpdate = true; if (this.fly.instanceColor) this.fly.instanceColor.needsUpdate = true;
    }
    render(renderer, aspect, fov) { this.vc.aspect = aspect; this.vc.fov = Math.min(70, fov); this.vc.updateProjectionMatrix(); }
}
