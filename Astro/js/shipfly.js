// Astro räumt auf – eigene Schiffe fliegen: Steuerung (Maus lenkt, W/S/A/D/Leertaste/Strg schieben, Umschalt Boost),
// Cockpit- und Außenansicht (Taste V), eingebaute Saugdüse (linke Maustaste), Schneidlaser beim B1 (rechte Maustaste; beim Skorpion auch Harpune und Bohrer, js/bergung.js, beim Meißel der Bohrlaser, js/bohrlaser.js),
// Laderaum, Abgabe an der Station, Starten und Landen im Hangar, Aussteigen und Einsteigen im All.
// Teil 14: Schiffe fliegen um den ganzen Planeten herum. yaw und pitch gelten gegenüber dem örtlichen „oben“ (js/planet.js). Reiseflug (Taste T): dreifaches Tempo, hält die Höhe, bremst vor Zielen.
// Je Schiff ein eigenes Cockpit nach den Konzeptbildern 28–30, Treibstoff (Tank), Ausbaustufen und Kollisionskapsel.
import * as THREE from '../three.module.min.js';
import { schleppGebuehr as schleppPreis, tankKosten } from './wirtschaft.js';
import { SHIPS, buildShip, SCHIFF_AUSBAU, ausbauStufe, schiffDef, EIGEN, DUESEN, strahlBauen, strahlSetzen } from './ships.js';
import { cockpitBauen, SCHIRME } from './cockpit.js';
import { lackieren } from './lack.js';
import { lackVon } from './daten/lack.js';
import { WAL, ZUSTAND as WAL_ZUSTAND } from './walbord.js';
const EIGEN_TEILE = () => EIGEN.teile;
import { KINDS, UP } from './data.js';
import { DOCK, DOCK_AUS, PORTS, AIRLOCK } from './station.js';
import { pbr } from './gfx.js';
import { PLANET, REISE, HIER, weich, hoeheUeber, ortsAbstand } from './daten/planet.js';
import { ORTE, ortBei } from './daten/orte.js';
import { wegText } from './daten/karte.js';
import { teileVon, stueckIn, ERZ_FELDER } from './daten/erz.js';

export const shipDef = id => schiffDef(id);
const V = () => new THREE.Vector3(), _s = V(), _t = V(), GERADE = new THREE.Quaternion();
// Hier hört der Reiseflug von selbst auf: Lage und Halbmesser (m)
const STOPP = [[ORTE.depot.p, 150], [ORTE.werft.p, 110], [ORTE.raffinerie.p, 110], [ORTE.handel.p, 110], ...ERZ_FELDER.map(F => [F.boje, 60])].map(([p, r]) => [new THREE.Vector3(...p), r]);
const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;

export class Flight {
    constructor(G) {
        this.G = G; this.view = 'aussen'; this.id = null; this.yaw = 0; this.pitch = 0; this.roll = 0; this.budget = 0; this.thrust = 0; this.fullT = 0; this.reise = false; this.reiseF = 1; this.reiseWeg = false;
        this.holder = new THREE.Group(); this.holder.visible = false; G.scene.add(this.holder);
        this.fwd = V(); this.up = V(); this.right = V(); this.tmpQ = new THREE.Quaternion();
        // Teile, die in die Düse fliegen
        this.FMAX = 500; this.fly = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.25, 0), new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 0.8, roughness: 0.35 }), this.FMAX);
        this.fly.frustumCulled = false; this.fly.count = 0; this.fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(this.fly); this.flyers = []; this.o = new THREE.Object3D();
        // Saugkegel
        this.coneMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.cone = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.15, 1, 32, 1, true), this.coneMat); this.cone.visible = false; G.scene.add(this.cone);
        this.cockpits = {}; this.cc = new THREE.PerspectiveCamera(70, 1, 0.01, 12); this.cs = new THREE.Scene();
    }
    get def() { return shipDef(this.id); }
    // Werte mit Ausbaustufen
    faktor(art) { const a = SCHIFF_AUSBAU.find(x => x.id === art); return 1 + a.faktor * ausbauStufe(this.G.state, this.id, art); }
    get cap() { if (this.G.probe) return 500; return this.def ? Math.round(this.def.cargo * this.faktor('lader')) : 0; }
    // belegter Laderaum in Teilen: Schrott, Erzkisten, Barren und Fracht zusammen
    get belegt() { const st = this.G.state; return (st.cargo ? st.cargo.n : 0) + (st.erz && !this.G.probe ? teileVon(st.erz.schiff) + teileVon(st.barren.schiff) + (this.G.liefer ? this.G.liefer.fracht : 0) : 0); }
    get rate() { return this.def ? this.def.rate * this.faktor('duese') : 0; }
    get tankSek() { return this.def ? this.def.tank * this.faktor('tank') : 1; }
    get fuel() { const f = (this.G.state.shipFuel || {})[this.id]; return f == null ? 1 : f; }
    set fuel(v) { const st = this.G.state; (st.shipFuel || (st.shipFuel = {}))[this.id] = Math.max(0, Math.min(1, v)); }
    // ---------- Modell ----------
    // lack: beim Probeflug der Lack des Ausstellungsschiffs, sonst der aus dem Spielstand
    setShip(id, lack = lackVon(this.G.state, id)) {
        if (!id) { this.id = null; this.holder.clear(); this.holder.visible = false; return; }
        if (this.id === id && this.model && this.lack === lack) return;
        this.id = id; this.lack = lack; this.holder.clear(); this.model = buildShip(id, lack); this.model.rotation.y = Math.PI; this.holder.add(this.model); this.messen(); this.useCockpit(id); this.drawDash(true);
    }
    // Maße, Saugpunkt und Sitz am Modell abnehmen. Läuft noch einmal, wenn die Modelldatei das Code-Modell ablöst.
    messen() {
        const id = this.id, m = this.model, d = this.def; m.position.set(0, 0, 0);
        const q = this.holder.quaternion.clone(), p = this.holder.position.clone(); this.holder.quaternion.identity(); this.holder.position.set(0, 0, 0); this.holder.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(m), size = box.getSize(V()), c = box.getCenter(V());
        m.position.y -= c.y; box.translate(V(0, -c.y, 0));
        this.L = size.z; this.H = size.y; this.halb = size.clone().multiply(V().set(0.4, 0.42, 0.48)); this.radius = Math.max(size.x, size.z, size.y) * 0.42;
        const P3 = (x, y, z) => new THREE.Vector3(x, y, z);                                 // (V() nimmt keine Zahlen – Düse und Sitz lagen bisher in der Schiffsmitte)
        this.nozzle = P3(0, 0, box.min.z - 0.3); this.seat = id === 'mf40' ? P3(0, box.max.y + 2.5, box.max.z - 8) : P3(0, box.max.y - size.y * 0.3, box.min.z + size.z * 0.22);   // MF-40: über der Kommandobrücke auf dem Antriebsblock, damit das Frachtdeck gut zu sehen ist
        { const l = (d.sitz || d.duese) && m.getObjectByName('LUKE'); if (l) { m.updateWorldMatrix(true, true); const an = v => P3(...v).applyMatrix4(l.parent.matrixWorld); if (d.sitz) this.seat = an(d.sitz); if (d.duese) this.nozzle = an(d.duese); } }       // genaue Punkte in Schiffskoordinaten (js/ships.js)
        this.gluehen();
        this.holder.quaternion.copy(q); this.holder.position.copy(p); this.holder.updateMatrixWorld(true);
        if (id === 'eigen') {   // Eigenbau: Sitz im Cockpit-Teil, Saugpunkt an der vordersten Saugdüse
            const T = EIGEN_TEILE() || [], cock = T.find(t => t[0] === 'cockpit'), ds = T.filter(t => t[0] === 'duese'), vorn = ds.length ? Math.min(...ds.map(t => t[3])) : 0, front = ds.filter(t => t[3] === vorn);
            const vs = m.userData.versatz || [0, 0, 0], welt = t => P3(t[1] * 2 - vs[0], t[2] * 2 + vs[1] - c.y, t[3] * 2 - vs[2]);   // Modell ist um 180° gedreht: Raster und Flugrichtung stimmen überein
            if (cock) this.seat = welt(cock).add(P3(0, 0.55, 0));
            if (front.length) { const mx = front.reduce((a, t) => a + t[1], 0) / front.length * 2, my = front.reduce((a, t) => a + t[2], 0) / front.length * 2 - c.y; this.nozzle = P3(mx - vs[0], my + vs[1], box.min.z - 0.3); } }
    }
    // Triebwerksglühen: leuchtende Düsenflächen und Strahl. Wird neu gesammelt, wenn die Modelldatei das Code-Modell ablöst.
    gluehen() {
        const m = this.model; this.glowQuelle = m.userData.quelle; this.glows = [];
        m.traverse(o => { if (!o.isMesh || o.userData.strahl) return; const mt = o.material; if (mt.name === 'leucht_duese' || (mt.emissive && mt.emissive.getHex() === 0x7cc4ff)) { o.material = mt.clone(); this.glows.push(o.material); } });
        this.strahlen = strahlBauen(m, m.userData.duesen || DUESEN[this.id]);
    }
    // ---------- Cockpits (eigene kleine Szene je Schiff, wird über die Welt gezeichnet) – nach Bild 28 (K1), 29 (B1), 30 (MF-40) ----------
    useCockpit(id) { if (!this.cockpits[id]) this.cockpits[id] = this.buildCockpit(id); const c = this.cockpits[id]; this.cs = c.scene; this.ck = c; this.G._vm = null; this.cockpitLack(); }
    // Bug vor der Scheibe und Akzente im Cockpit in der Farbe des Schiffs (js/cockpit.js ruft das noch einmal auf, sobald das Modell da ist)
    cockpitLack() { const c = this.ck; if (c && c.modell && this.lack) lackieren(c.modell, this.id, this.lack, true); }
    buildCockpit(id, alt = false) {
        const kennung = id, eigen = id === 'eigen'; if (eigen) id = 'k1';   // Eigenbau: Einsitzer-Kanzel wie der K1, aber mit eigenem Bauplan-Bildschirm
        if (SCHIRME[id] && !alt) return cockpitBauen(this.G.gfx, id, eigen, () => this.cockpitLack(), () => { this.cockpits[kennung] = this.buildCockpit(kennung, true); if (this.id === kennung) this.useCockpit(kennung); });   // Teil 6: aus der Modell-Werkstatt, das Code-Cockpit bleibt als Ersatz
        const s = new THREE.Scene(), ck = { scene: s, id, schirme: {}, teile: {} };
        s.add(new THREE.AmbientLight(0x2a3346, 0.9)); const sun = ck.sun = new THREE.DirectionalLight(0xfff1dc, 2.5); s.add(sun); if (this.G.gfx) this.G.gfx.envSetzen(s);
        const fr = pbr('metall', { color: 0x2b3038, env: 1 }), lack = pbr('robolack', { repeat: 1, color: 0xdcded8, env: 0.8 }), dunkel = pbr('metall', { color: 0x1d2127, env: 0.8 }), gelb = pbr('lack', { repeat: 0.5, color: 0xeaa81b, env: 0.8 }), warn = pbr('warn', { repeat: 1, env: 0.5 });
        const em = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: i });
        const box = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); s.add(o); return o; };
        const zyl = (r1, r2, h, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); s.add(o); return o; };
        const schirm = (name, w, h, x, y, z, rx = -0.35, ry = 0, px = 340) => { y -= 0.08; z -= 0.14; rx += 0.12; const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
            box(w + 0.04, h + 0.04, 0.03, dunkel, x, y, z - 0.012, rx, ry); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1 })); m.position.set(x, y, z + 0.006); m.rotation.set(rx, ry, 0); s.add(m); ck.schirme[name] = t; };
        const knueppel = (x, y, z) => { zyl(0.06, 0.08, 0.06, dunkel, x, y, z); zyl(0.018, 0.02, 0.22, fr, x, y + 0.12, z, 0.15); zyl(0.035, 0.03, 0.1, dunkel, x, y + 0.25, z + 0.02, 0.15); box(0.02, 0.02, 0.02, em(0xef4444), x, y + 0.31, z + 0.02); };
        const schalter = (n, x0, y, z, w, rx = -0.35) => { for (let i = 0; i < n; i++) box(0.035, 0.02, 0.035, em([0x4ade80, 0xeaa81b, 0xef4444, 0x38bdf8][i % 4], 1.6), x0 + (i - (n - 1) / 2) * w / n, y, z, rx); };
        // Kanzel: Rahmen, Streben, Dachkonsole – je Schiff etwas anders
        const breit = id === 'k1' ? 1.1 : 1.6, hoch = id === 'mf40' ? 0.95 : 0.85;
        for (const sx of [-1, 1]) { box(0.09, 1.9, 0.12, fr, sx * breit, 0.05, -1.25, 0, 0, sx * 0.3); box(0.7, 1.3, 0.08, lack, sx * (breit + 0.45), -0.2, -0.85, 0, -sx * 0.95); box(0.06, 1.7, 0.08, fr, sx * (breit + 0.7), 0.1, -0.5, 0, 0, sx * 0.15); }
        box(breit * 2.6, 0.12, 0.14, fr, 0, hoch, -1.15, 0.25); box(breit * 1.2, 0.18, 0.5, lack, 0, hoch + 0.1, -0.75, 0.2); schalter(6, 0, hoch, -0.52, breit * 0.9, 0.2);
        if (id !== 'b1') box(0.05, 0.9, 0.05, fr, 0, 0.5, -1.25, 0.25);
        // Armaturenbrett
        const W = id === 'k1' ? 2.2 : id === 'b1' ? 3.0 : 3.2;
        box(W, 0.3, 0.9, lack, 0, -0.86, -1.02, -0.18); box(W, 0.03, 0.05, em(0x67e8f9, 0.6), 0, -0.7, -0.58); box(W - 0.2, 0.3, 0.5, dunkel, 0, -1.02, -0.62);
        if (id === 'k1') {
            // Bild 28: links Saugstatus, Mitte Laderaum, rechts 3D-Orbit-Radar; unten im Blick die grüne Bug-Saugdüse
            schirm('saug', 0.5, 0.3, -0.62, -0.38, -0.8); schirm('lader', 0.48, 0.26, 0, -0.39, -0.82); schirm(eigen ? 'bauplan' : 'radar', 0.5, 0.3, 0.62, -0.38, -0.8);
            if (eigen) { box(1.9, 0.025, 0.025, em(0x22d3ee, 2), 0, -0.57, -0.74); }
            schalter(5, -0.3, -0.7, -0.66, 0.4, -0.18); schalter(5, 0.32, -0.7, -0.66, 0.4, -0.18);
            const ring = ck.teile.duese = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 40), em(0x00ff66, 1.2)); ring.position.set(0, -0.62, -2.6); ring.rotation.x = -1.1; s.add(ring);
            zyl(0.42, 0.5, 0.35, dunkel, 0, -0.75, -2.66, -1.1 + Math.PI / 2);
            knueppel(0.8, -0.72, -0.55); knueppel(-0.8, -0.72, -0.55);
        } else if (id === 'b1') {
            // Bild 29: Arbeitsbrücke, freie Sicht auf zwei Greifarme, Seilwinde links, Scheinwerfer-Schalter rechts, Wrack-Zielmonitor in der Mitte
            schirm('winde', 0.46, 0.28, -0.95, -0.38, -0.78, -0.35, 0.25); schirm('ziel', 0.56, 0.36, 0, -0.36, -0.84); schirm('lader', 0.36, 0.22, -0.45, -0.4, -0.82); schirm('radar', 0.36, 0.22, 0.45, -0.4, -0.82); schirm('licht', 0.46, 0.28, 0.95, -0.38, -0.78, -0.35, -0.25);
            zyl(0.12, 0.12, 0.3, dunkel, -1.25, -0.5, -0.55, 0, 0, Math.PI / 2); zyl(0.1, 0.1, 0.31, pbr('gummi', { repeat: 2 }), -1.25, -0.5, -0.55, 0, 0, Math.PI / 2);   // Seilwinde
            schalter(8, 1.05, -0.7, -0.64, 0.5, -0.18);
            knueppel(0.55, -0.72, -0.5); knueppel(-0.55, -0.72, -0.5);
            for (const sx of [-1, 1]) {                                                 // Greifarme vor den Seitenscheiben
                const arm = new THREE.Group(); arm.position.set(sx * 1.9, -0.9, -1.8); s.add(arm); ck.teile['arm' + sx] = arm;
                const seg = (L, r, m, par, z0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(r, r, L), m); o.position.z = z0 - L / 2; par.add(o); return o; };
                seg(2.2, 0.32, lack, arm, 0); const ell = new THREE.Group(); ell.position.z = -2.2; arm.add(ell); const j = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 16), dunkel); j.rotation.z = Math.PI / 2; ell.add(j);
                seg(1.8, 0.24, lack, ell, 0); const w = seg(0.6, 0.34, warn, ell, -0.6); w.position.z = -0.9; ell.rotation.x = 0.35; ell.rotation.y = -sx * 0.25;
                const kl = new THREE.Group(); kl.position.z = -1.9; ell.add(kl); for (const k of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.5), gelb); f.position.set(k * 0.14, 0, -0.22); f.rotation.y = k * 0.4; kl.add(f); }
                arm.rotation.set(0.1, sx * 0.35, 0);
                box(0.16, 0.12, 0.16, em(0xfff2d6, 3), sx * 0.95, hoch + 0.05, -1.05);   // Scheinwerfer
                const strahl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
                strahl.position.set(sx * 0.95, hoch - 0.6, -4); strahl.rotation.x = -Math.PI / 2 + 0.12; s.add(strahl); }
        } else {
            // Bild 30: erhöhte Brücke, Blick über das Frachtdeck, Steuerhorn in der Mitte, seitliche Bildschirme für die Containerbelegung
            schirm('container', 0.6, 0.36, -1.05, -0.36, -0.75, -0.35, 0.3); schirm('nav', 0.56, 0.3, 0, -0.37, -0.84); schirm('radar', 0.6, 0.36, 1.05, -0.36, -0.75, -0.35, -0.3);
            schirm('lader', 0.36, 0.22, -0.48, -0.4, -0.82); schirm('kran', 0.36, 0.22, 0.48, -0.4, -0.82);
            zyl(0.05, 0.07, 0.3, dunkel, 0, -0.62, -0.62, 0.4); const horn = ck.teile.horn = new THREE.Group(); horn.position.set(0, -0.5, -0.55); horn.rotation.x = 0.35; s.add(horn);
            const hb = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24, Math.PI), dunkel); hb.rotation.z = Math.PI; horn.add(hb); for (const sx of [-1, 1]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 10), dunkel); g.position.set(sx * 0.2, 0.06, 0); horn.add(g); }
            horn.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), fr)); schalter(6, -1.0, -0.7, -0.6, 0.5, -0.18); schalter(6, 1.0, -0.7, -0.6, 0.5, -0.18);
            zyl(0.035, 0.03, 0.09, pbr('werkzeug', { color: 0xeef0f2 }), -0.75, -0.48, -0.55);           // Kaffeebecher
        }
        return ck;
    }
    // Bildschirme im Cockpit (alle 0,2 s)
    drawDash(force) {
        if (!this.def || !this.ck) return; const now = performance.now(); if (!force && now - (this.dashT || 0) < 200) return; this.dashT = now;
        const G = this.G, st = G.state, cg = st.cargo || { n: 0 }, sp = Math.round(G.player.vel.length()), S = this.ck.schirme, n = this.belegt, f = Math.min(1, n / this.cap), fu = this.fuel;
        const bg = (c, W, H, titel, farbe) => { const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#0a141c'); v.addColorStop(1, '#05090e'); c.fillStyle = v; c.fillRect(0, 0, W, H);
            c.fillStyle = 'rgba(148,190,210,.10)'; for (let x = W * 0.05; x < W; x += W * 0.06) for (let y = H * 0.28; y < H; y += W * 0.06) c.fillRect(x, y, 2, 2);                    // feines Punktraster
            c.fillStyle = farbe; c.fillRect(W * 0.04, H * 0.07, W * 0.012, H * 0.11); c.font = FONT(700, H * 0.1); c.fillText(titel, W * 0.07, H * 0.165);
            c.globalAlpha = 0.35; c.fillRect(W * 0.04, H * 0.215, W * 0.92, 2); c.globalAlpha = 1; };
        const bar = (c, x, y, w, h, v, farbe) => { c.fillStyle = '#1e293b'; c.fillRect(x, y, w, h); c.fillStyle = farbe; c.fillRect(x, y, w * Math.max(0, Math.min(1, v)), h); };
        if (this.def.haendler === 'eisenhart') { G.bohrlaser.schirme(S); this.tankZeigen(fu); return; }          // Eisenhart: eigene Bildschirme in Bernstein (js/m5anzeigen.js)
        const draw = (name, fn) => { const t = S[name]; if (!t) return; const c = t.image.getContext('2d'); fn(c, t.image.width, t.image.height); t.needsUpdate = true; };
        const tankFarbe = fu < 0.2 ? '#ef4444' : fu < 0.4 ? '#facc15' : '#22c55e';
        const tankZeile = (c, W, y, x) => { const t = `TANK ${Math.round(fu * 100)} %`, x1 = x + c.measureText(t).width + W * 0.04; c.fillText(t, x, y); bar(c, x1, y - W * 0.035, W * 0.95 - x1, W * 0.035, fu, tankFarbe); };   // Balken beginnt hinter dem Text
        draw('holo', (c, W, H) => { c.clearRect(0, 0, W, H); const g = '#5eead4', mitte = W / 2, gier = ((-this.yaw * 180 / Math.PI) % 360 + 360) % 360; c.fillStyle = g; c.strokeStyle = g; c.textAlign = 'center';
            c.lineWidth = 3; c.beginPath(); for (let a = Math.ceil((gier - 40) / 10) * 10; a <= gier + 40; a += 10) { const x = mitte + (a - gier) / 40 * W * 0.27; c.moveTo(x, H * 0.62); c.lineTo(x, H * (a % 30 ? 0.52 : 0.44)); if (a % 30 === 0) { c.font = FONT(600, H * 0.17); c.fillText(String((a + 360) % 360).padStart(3, '0'), x, H * 0.36); } } c.stroke();
            c.beginPath(); c.moveTo(mitte, H * 0.68); c.lineTo(mitte - 9, H * 0.82); c.lineTo(mitte + 9, H * 0.82); c.fill();
            c.font = FONT(700, H * 0.36); c.textAlign = 'right'; c.fillText(sp, W * 0.17, H * 0.68); c.textAlign = 'left'; c.fillText(Math.round(fu * 100), W * 0.83, H * 0.68); c.font = FONT(600, H * 0.15); c.fillText('m/s', W * 0.02, H * 0.92); c.fillText('TANK %', W * 0.83, H * 0.92); });
        draw('lader', (c, W, H) => { bg(c, W, H, 'LADERAUM / CARGO', '#facc15'); bar(c, W * 0.05, H * 0.3, W * 0.9, H * 0.16, f, f >= 1 ? '#ef4444' : '#22c55e');
            c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.15); c.fillText(`${Math.floor(n).toLocaleString('de-DE')} / ${this.cap.toLocaleString('de-DE')} TEILE`, W * 0.05, H * 0.66, W * 0.9);
            c.font = FONT(500, H * 0.1); c.fillStyle = tankFarbe; tankZeile(c, W, H * 0.86, W * 0.05); });
        draw('saug', (c, W, H) => { bg(c, W, H, 'SAUGDÜSE / INTAKE', '#4ade80'); const an = G.mouse && G.mouse.l, cx = W * 0.3, cy = H * 0.58, r = H * 0.28;
            c.strokeStyle = '#14532d'; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.strokeStyle = an ? '#4ade80' : '#22c55e'; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (an ? 0.9 : 0.25)); c.stroke();
            c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.13); c.fillText(an ? 'AKTIV' : 'BEREIT', W * 0.58, H * 0.5); c.font = FONT(500, H * 0.1); c.fillStyle = '#94a3b8'; c.fillText(`${Math.round(this.rate)} Teile/s`, W * 0.58, H * 0.68); c.fillText(`${sp} m/s`, W * 0.58, H * 0.84); });
        draw('radar', (c, W, H) => { bg(c, W, H, '3D ORBITAL RADAR', '#38bdf8'); const cx = W * 0.5, cy = H * 0.58, r = H * 0.34;
            c.strokeStyle = 'rgba(56,189,248,.5)'; c.lineWidth = 1.5; [1, 0.6].forEach(k => { c.beginPath(); c.ellipse(cx, cy, r * k * 1.4, r * k * 0.6, 0, 0, 7); c.stroke(); });
            const inv = this.holder.quaternion.clone().invert(), punkt = (p, farbe, rr) => { const d = G.gfx.planet.wegweiser(G.player.pos, G.rahmen.hier(p)).sub(G.player.pos).applyQuaternion(inv), dist = d.length(), k = Math.min(1, Math.log10(1 + dist) / 3.4), n = d.normalize();
                c.fillStyle = farbe; c.beginPath(); c.arc(cx + n.x * r * 1.4 * k, cy + n.z * r * 0.6 * k - n.y * r * 0.4 * k, rr, 0, 7); c.fill(); };
            punkt(AIRLOCK, '#4ade80', 5); G.orte.forEach(o => punkt(o.M, o.farbe, 5)); if (HIER.id === 'depot') G.world.sectors.forEach(sc => punkt(sc.center, '#facc15', 3));
            c.fillStyle = '#e2e8f0'; c.beginPath(); c.moveTo(cx, cy - 7); c.lineTo(cx + 5, cy + 5); c.lineTo(cx - 5, cy + 5); c.fill(); c.font = FONT(500, H * 0.09); c.fillStyle = '#94a3b8'; c.fillText('DEPOT-01 ●  WERFT ●  HOCHOFEN ●  HAFEN ●  SCHROTTFELD ●', W * 0.05, H * 0.95, W * 0.9); });
        draw('bauplan', (c, W, H) => { const T = EIGEN_TEILE() || [], d = this.def; bg(c, W, H, ((d && d.name) || 'Eigenbau').toUpperCase().slice(0, 18), '#22d3ee'); if (!T.length) return;
            const xs = T.map(t => t[1]), zs = T.map(t => t[3]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), z = Math.min(W * 0.9 / (x1 - x0 + 1), H * 0.66 / (z1 - z0 + 1)), ox = W / 2 - (x0 + x1 + 1) / 2 * z, oy = H * 0.24 + (H * 0.68 - (z1 - z0 + 1) * z) / 2 - z0 * z;
            const oben = new Map(); T.forEach(t => { const k = t[1] + ',' + t[3]; if (!oben.has(k) || oben.get(k)[2] < t[2]) oben.set(k, t); });
            const farbe = { cockpit: '#e4e5e0', rumpf: '#7a8590', keil: '#9aa3ad', triebwerk: '#7cc4ff', tank: '#d9681c', container: '#1f7d86', duese: '#67e8f9', laser: '#ff8a2a', greifer: '#cf5f18', solar: '#1d4ed8', licht: '#fff4dd', schild: '#a78bfa' };
            for (const t of oben.values()) { c.fillStyle = farbe[t[0]] || '#64748b'; c.fillRect(ox + t[1] * z + 1, oy + t[3] * z + 1, z - 2, z - 2); if (t[0] === 'triebwerk') { c.fillStyle = `rgba(124,196,255,${0.25 + (this.boost ? 0.6 : 0.3) * (G.player.vel.length() > 1 ? 1 : 0.3)})`; c.fillRect(ox + t[1] * z + z * 0.25, oy + (t[3] + 1) * z, z * 0.5, z * 0.6); } }
            c.fillStyle = '#94a3b8'; c.font = FONT(500, H * 0.09); c.fillText(`${T.length} TEILE · TANK ${Math.round(fu * 100)} %`, W * 0.05, H * 0.95); });
        draw('winde', (c, W, H) => { bg(c, W, H, 'WINDE / TETHER', '#eaa81b'); c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.13); c.fillText('SEILZUG 340 kN', W * 0.06, H * 0.42); c.font = FONT(500, H * 0.11); c.fillStyle = '#94a3b8'; c.fillText('STATUS: STRAFF', W * 0.06, H * 0.62);
            c.fillStyle = tankFarbe; tankZeile(c, W, H * 0.84, W * 0.06); });
        draw('ziel', (c, W, H) => { bg(c, W, H, 'WRACK-ZIEL', '#f97316'); const w = G.wrecks && G.wrecks.nearest ? G.wrecks.nearest(G.player.pos) : null, cx = W * 0.5, cy = H * 0.56;
            c.strokeStyle = '#f97316'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, H * 0.2, 0, 7); c.moveTo(cx - H * 0.28, cy); c.lineTo(cx + H * 0.28, cy); c.moveTo(cx, cy - H * 0.28); c.lineTo(cx, cy + H * 0.28); c.stroke();
            c.fillStyle = '#e2e8f0'; c.font = FONT(600, H * 0.085); c.fillText(w ? `ABSTAND ${Math.round(w.d)} m` : 'KEIN WRACK IN REICHWEITE', W * 0.05, H * 0.92); if (w) c.fillText(`HÜLLE ${Math.round(w.hp / w.max * 100)} %`, W * 0.62, H * 0.92); });
        draw('licht', (c, W, H) => { bg(c, W, H, 'SCHEINWERFER 1–4', '#fde68a'); for (let i = 0; i < 4; i++) { c.fillStyle = '#22c55e'; c.fillRect(W * (0.06 + i * 0.23), H * 0.35, W * 0.18, H * 0.25); c.fillStyle = '#04101c'; c.font = FONT(700, H * 0.12); c.fillText('AN', W * (0.09 + i * 0.23), H * 0.53); }
            c.fillStyle = '#94a3b8'; c.font = FONT(500, H * 0.1); c.fillText(`${sp} m/s · ${this.boost ? 'BOOST' : 'REISE'}`, W * 0.06, H * 0.85); });
        draw('container', (c, W, H) => { bg(c, W, H, 'CONTAINERBELEGUNG', '#38bdf8'); const voll = Math.round(f * 24);
            for (let i = 0; i < 24; i++) { const x = W * 0.05 + (i % 8) * W * 0.112, y = H * 0.26 + Math.floor(i / 8) * H * 0.2; c.fillStyle = i < voll ? ['#1c3d5a', '#b34d22', '#2f5fa8'][i % 3] : '#1e293b'; c.fillRect(x, y, W * 0.1, H * 0.16); }
            c.fillStyle = '#e2e8f0'; c.font = FONT(600, H * 0.1); c.fillText(`${Math.floor(n).toLocaleString('de-DE')} / ${this.cap.toLocaleString('de-DE')} TEILE`, W * 0.05, H * 0.94); });
        draw('nav', (c, W, H) => { bg(c, W, H, 'NAVIGATION ' + this.def.name.split(' ').pop(), '#67e8f9'); c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.3); c.fillText(sp, W * 0.06, H * 0.58); c.font = FONT(500, H * 0.11); c.fillStyle = '#94a3b8'; c.fillText('m/s', W * 0.06 + c.measureText(String(sp)).width * 2.9, H * 0.58);
            c.fillText(`DEPOT-01: ${wegText(G.rahmen.weit(G.player.pos, AIRLOCK))}`, W * 0.5, H * 0.45, W * 0.45); c.fillStyle = tankFarbe; c.fillText(`TANK ${Math.round(fu * 100)} %`, W * 0.5, H * 0.65); bar(c, W * 0.06, H * 0.8, W * 0.88, H * 0.07, fu, tankFarbe); });
        // Skorpion: Stand der Harpune im Schwanz und des Bohrers am Arm (js/bergung.js)
        const B = G.bergung, Z = B && B.ziel, wieWeit = (art, weit) => Z && Z.art === art ? `${Z.d <= weit ? 'ZIEL' : 'ZU WEIT'} ${Math.round(Z.d)} m` : 'KEIN ZIEL';
        draw('harpune', (c, W, H) => { bg(c, W, H, 'HARPUNE', '#f97316'); const los = B.zustand !== 'bereit', x0 = W * 0.08, x1 = W * 0.92, y = H * 0.47, x = x0 + (x1 - x0) * (B.fest ? 0.86 : los ? 0.55 : 0.12); c.strokeStyle = los ? '#e2e8f0' : '#475569'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x) / 2, y + (1 - B.spannung) * (los ? H * 0.1 : 0), x, y); c.stroke();
            c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(x + W * 0.06, y); c.lineTo(x, y - H * 0.06); c.lineTo(x, y + H * 0.06); c.fill(); c.strokeStyle = B.fest ? '#4ade80' : '#334155'; c.strokeRect(x1 - W * 0.02, y - H * 0.1, W * 0.02, H * 0.2);
            c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.12); c.fillText(B.fest ? `ZUG ${Math.round(B.spannung * 100)} %` : B.zustand === 'flug' ? 'SCHUSS' : los ? 'SPULT AUF' : 'BEREIT', W * 0.06, H * 0.76); c.textAlign = 'right'; c.fillStyle = Z && Z.art === 'harpune' ? '#4ade80' : '#94a3b8'; c.font = FONT(600, H * 0.09); c.fillText(wieWeit('harpune', 150), W * 0.94, H * 0.76, W * 0.45); c.textAlign = 'left'; bar(c, W * 0.06, H * 0.85, W * 0.88, H * 0.06, B.spannung, '#f97316'); });
        draw('bohrer', (c, W, H) => { bg(c, W, H, 'BOHRER', '#2ee6c5'); const cx = W * 0.24, cy = H * 0.56, r = H * 0.22; c.strokeStyle = '#1e293b'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.strokeStyle = '#2ee6c5'; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, B.fort)); c.stroke();
            c.strokeStyle = B.aktiv ? '#e2e8f0' : '#64748b'; c.lineWidth = 4; for (let i = 0; i < 3; i++) { const a = B.dreh + i * Math.PI * 2 / 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75); c.stroke(); }
            c.fillStyle = '#e2e8f0'; c.font = FONT(700, H * 0.13); c.fillText(B.aktiv ? `${Math.round(B.fort * 100)} %` : B.vor > 0 ? 'FÄHRT AUS' : 'BEREIT', W * 0.47, H * 0.52, W * 0.5); c.fillStyle = Z && Z.art === 'bohrer' ? '#4ade80' : '#94a3b8'; c.font = FONT(600, H * 0.09); c.fillText(wieWeit('bohrer', 21), W * 0.47, H * 0.7, W * 0.5); });
        // Wal: Leitstand der vier Schiffsdrohnen und Recycler im Laderaum (js/walbord.js)
        const WB = G.walbord;
        draw('drohnen', (c, W, H) => { bg(c, W, H, 'SCHIFFSDROHNEN', '#2ee6c5'); const D = WB.drohnen; for (let i = 0; i < 4; i++) { const d = D[i], weg = d && d.st !== 'ruht', x = W * (0.05 + (i % 2) * 0.47), y = H * (0.26 + (i >> 1) * 0.3), w = W * 0.43, h = H * 0.27; c.fillStyle = weg ? 'rgba(46,230,197,.14)' : 'rgba(100,116,139,.14)'; c.fillRect(x, y, w, h); c.fillStyle = weg ? '#2ee6c5' : '#64748b'; c.font = FONT(700, H * 0.17); c.fillText(i + 1, x + w * 0.05, y + h * 0.66);
                c.font = FONT(600, H * 0.085); c.fillStyle = weg ? '#e2e8f0' : '#94a3b8'; c.fillText(d ? WAL_ZUSTAND[d.st] : 'AN BORD', x + w * 0.24, y + h * 0.42, w * 0.72); bar(c, x + w * 0.24, y + h * 0.62, w * 0.7, h * 0.14, d ? d.load / WAL.last : 0, '#2ee6c5'); }
            c.fillStyle = WB.los ? '#4ade80' : '#94a3b8'; c.font = FONT(600, H * 0.085); c.fillText(WB.los ? 'SAMMELN RUND UMS SCHIFF' : WB.draussen ? 'KOMMEN ZURÜCK' : 'BEREIT // TASTE G', W * 0.05, H * 0.94, W * 0.9); });
        draw('recycler', (c, W, H) => { bg(c, W, H, 'RECYCLER AN BORD', '#f97316'); const an = WB.recyceln, cx = W * 0.2, cy = H * 0.55, r = H * 0.17; for (const s of [-1, 1]) { c.strokeStyle = an ? '#f97316' : '#475569'; c.lineWidth = 5; c.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2 + s * WB.dreh * 2.4 + (s > 0 ? 0.2 : 0), q = r * (k % 2 ? 0.62 : 0.78), x = cx + s * r * 0.7 + Math.cos(a) * q, y = cy + Math.sin(a) * q; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
            c.fillStyle = an ? '#4ade80' : '#94a3b8'; c.font = FONT(700, H * 0.13); c.fillText(an ? (cg.n ? 'VERKAUFT' : 'WARTET') : 'AUS', W * 0.42, H * 0.41, W * 0.54); c.fillStyle = '#e2e8f0'; c.font = FONT(600, H * 0.1); c.fillText(`+ ${Math.floor(WB.gesamt.v).toLocaleString('de-DE')} ★`, W * 0.42, H * 0.57, W * 0.54);
            c.fillStyle = '#94a3b8'; c.font = FONT(500, H * 0.085); c.fillText(`${Math.floor(WB.gesamt.n).toLocaleString('de-DE')} TEILE`, W * 0.42, H * 0.7, W * 0.54); bar(c, W * 0.05, H * 0.77, W * 0.9, H * 0.06, f, '#f97316'); c.fillText(`${Math.round((this.def.recycler || 0) * 100)} % GEBÜHR // ${an ? 'LÄUFT' : 'TASTE R'}`, W * 0.05, H * 0.94, W * 0.9); });
        draw('kran', (c, W, H) => { bg(c, W, H, 'BORDKRAN', '#eaa81b'); c.fillStyle = '#94a3b8'; c.font = FONT(500, H * 0.12); c.fillText('BEREIT · LAST 0 t', W * 0.06, H * 0.55); });
        this.tankZeigen(fu);
    }
    tankZeigen(fu) { const sb = document.getElementById('fuel'); if (sb) { sb.textContent = `Tank ${Math.round(fu * 100)} %`; sb.classList.toggle('low', fu < 0.2); } }
    // ---------- Zustände ----------
    // p liegt in der Welt des Orts, zu dem es gehört, sonst in der des Orts id
    place(p, yaw, pitch = 0, id = ortBei(p)) { this.G.rahmen.setze(id); this.G.player.pos.copy(p); this.yaw = yaw; this.pitch = pitch; this.roll = 0; this.reise = false; this.reiseF = 1; this.holder.position.copy(p); this.planet.setze(p); this.richten(); }
    get planet() { return this.G.gfx.planet; }
    richten() { this.holder.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); this.holder.quaternion.premultiply(this.planet.oben); }
    // Lage für den Spielstand: Kurs ohne die Drehung, die ein Rundweg um den Planeten übrig lässt (beim Laden fängt „oben“ frisch an)
    lage() { const p = this.holder.position; return [...p.toArray().map(v => Math.round(v * 100) / 100), this.yaw + this.planet.dreh, this.pitch, HIER.id]; }
    // ---------- Reiseflug ----------
    reiseTaste() {
        const G = this.G; if (this.reise) { this.reiseEnde('Reiseflug beendet'); return; } if (!this.def || this.landung) return;
        if (this.fuel <= 0) { G.ui.flash('Ohne Treibstoff kein Reiseflug'); G.sound.deny(); return; }
        this.reise = true; this.reiseWeg = false; G.ui.flash('Reiseflug an. Lenken mit der Maus, T oder S beendet ihn', true); G.sound.tone(300, 0.5, 'sine', 0.1, 2.2, 0.2);
    }
    reiseEnde(text) { if (!this.reise) return; this.reise = false; this.G.sound.tone(520, 0.4, 'sine', 0.08, 0.5, 0.2); if (text) this.G.ui.flash(text); }
    stationWeit(p) { const R = this.G.rahmen; return Math.min(...STOPP.map(([q, r]) => R.hier(q, _s).distanceTo(p) - r)); }
    // Abstand zum nächsten Hindernis: Stationen, Schrottzonen, Asteroiden (m)
    freiraum(p) {
        const G = this.G; let d = this.stationWeit(p); if (HIER.id === 'depot') for (const s of G.world.sectors) d = Math.min(d, p.distanceTo(s.center) - s.def.r * 1.5);
        if (G.asteroiden && HIER.id === G.asteroiden.F.id) for (const x of G.asteroiden.liste) d = Math.min(d, p.distanceTo(x.c) - x.R); return d;
    }
    // Reiseflug-Richtung: dorthin, wohin der Bug zeigt. Wer waagerecht von einem Ort wegfliegt, folgt der Rundung und hält die Höhe
    reiseRichtung(p) {
        const n = this.planet.senkrecht(p, V()), h = this.fwd.clone().addScaledVector(n, -this.fwd.dot(n)); if (h.lengthSq() < 0.01) return this.fwd.clone(); h.normalize();
        const weg = p.clone().sub(HIER.ort), raus0 = weg.addScaledVector(n, -weg.dot(n)).lengthSq() < 1, raus = raus0 ? 1 : 0.5 + 0.5 * h.dot(weg.normalize()), rund = h.multiplyScalar(Math.cos(this.pitch)).addScaledVector(n, Math.sin(this.pitch)); rund.lerp(this.fwd, 1 - raus).normalize();
        // Der gerade Weg zu einer Station am Horizont führt tief über den Boden, dort bremst der Reiseflug. Er bleibt deshalb von selbst darüber
        const v = rund.dot(n), tief = PLANET.tief + 320; if (this.pitch < -0.4) return rund;     // wer steil nach unten zieht, will hinunter
        return v < 0 ? rund.addScaledVector(n, -v * weich(tief + 100, tief, hoeheUeber(p))).normalize() : rund;
    }
    // Aussteigen geht nur in der flachen Welt rund um eine Station oder ein Feld, sonst käme man zu Fuß nicht mehr weg
    darfRaus(melden = true) { const ok = ortsAbstand(this.G.player.pos) < PLANET.raus; if (!ok && melden) { this.G.ui.flash('So weit draußen bleibst du besser an Bord'); this.G.sound.deny(); } return ok; }
    launch() {
        const G = this.G, st = G.state; this.setShip(st.shipSel); const out = DOCK_AUS.clone(), p = DOCK.clone().addScaledVector(out, 30 + this.radius);
        this.place(p, Math.atan2(-out.x, -out.z), 0); G.player.yaw = this.yaw; G.player.pitch = 0; G.player.vel.copy(out).multiplyScalar(12);
        st.shipAt = 'space'; st.stat.shipFlights = (st.stat.shipFlights || 0) + 1; this.board();
    }
    board() { const G = this.G; G.flying = true; G.state.flying = true; this.holder.visible = this.view === 'aussen'; document.body.classList.add('flying'); G.player.yaw = this.yaw; G.player.pitch = this.pitch; G.ui && G.ui.shipbar(); this.drawDash(true); }
    enter() { const G = this.G; G.player.pos.copy(this.holder.position); G.player.vel.set(0, 0, 0); G.sound.tone(520, 0.12, 'sine', 0.1, 1.5, 0.2); this.board(); G.ui.flash(`An Bord: ${this.def.name}`, true); }
    exitEVA() {
        const G = this.G, st = G.state; G.flying = false; st.flying = false; this.holder.visible = true; document.body.classList.remove('flying'); this.cone.visible = false; this.G.wrecks.beam(false);
        this.right.set(1, 0, 0).applyQuaternion(this.holder.quaternion); G.player.pos.copy(this.holder.position).addScaledVector(this.right, -(this.radius + 2.5)); G.player.vel.set(0, 0, 0);
        G.player.yaw = this.yaw; G.player.pitch = 0; this.reiseEnde(); st.shipPos = this.lage(); G.tools.select(st.tool); G.ui.hotbar(); G.ui.flash('Ausgestiegen – E zum Einsteigen');
        G.sound.tone(400, 0.12, 'sine', 0.1, 0.7, 0.2); G.save();
    }
    // Astro draußen gegen das eigene Schiff: Kasten um den Rumpf (Flügelspitzen dürfen überstehen)
    anstossen(p, vel, pad = 0) {
        if (!this.id || !this.holder.visible || !this.halb) return; const q = this.holder.quaternion.clone(), l = p.clone().sub(this.holder.position).applyQuaternion(q.clone().invert()), H = this.halb;
        const t = [H.x + pad - Math.abs(l.x), H.y + pad - Math.abs(l.y), H.z + pad - Math.abs(l.z)], m = Math.min(...t); if (m <= 0) return;
        const i = t.indexOf(m), n = V().setComponent(i, l.getComponent(i) < 0 ? -1 : 1).applyQuaternion(q), vn = vel.dot(n); p.addScaledVector(n, m); if (vn < 0) vel.addScaledVector(n, -vn * 1.3);
    }
    parkFromSave() { const st = this.G.state; if (st.shipAt !== 'space' || !st.shipSel || !st.shipPos) return; this.setShip(st.shipSel); const [x, y, z, yaw, pitch, id] = st.shipPos; this.place(new THREE.Vector3(x, y, z), yaw || 0, pitch || 0, ORTE[id] ? id : undefined); this.holder.visible = true; this.G.player.pos.copy(this.G.state.player ? new THREE.Vector3().fromArray(this.G.state.player.p) : this.G.player.pos); }
    // Teil 3 (T3-6): nächstes freies, passendes Pad in Reichweite (Kennung) – oder null
    canLand() { const G = this.G; if (!G.flying || this.landung || !G.station.padPunkt) return null; for (const o of G.orte) if ((!G.probe || o.probe) && o.kannLanden()) return o.pad; if (G.probe) return null; let best = null, bd = 45 + this.radius;
        for (const pad of ['A1', 'A2', 'B2', 'C1', 'C2', 'D1', 'D2']) { if (!G.interior.padPasst(pad, G.state.shipSel)) continue; const d = this.holder.position.distanceTo(G.station.padPunkt(pad, 10)); if (d < bd) { bd = d; best = pad; } }
        return best; }
    // Landehilfe: das Schiff gleitet selbst auf das Pad (über dem Pad erst senkrecht hinab, hoch = so weit darüber), danach fertig()
    landehilfe(ziel, yaw, fertig, hoch = 14) { const up = new THREE.Vector3(0, 1, 0); this.landung = { von: this.holder.position.clone(), ueber: ziel.clone().addScaledVector(up, hoch), ziel: ziel.clone(), yaw0: this.yaw, yaw, pitch0: this.pitch, t: 0, fertig }; this.reiseEnde(); this.G.player.vel.set(0, 0, 0); }
    canEnter() { const st = this.G.state; return !this.G.flying && st.shipAt === 'space' && this.id && this.holder.visible && this.G.player.pos.distanceTo(this.holder.position) < this.radius + 7; }
    sell(auto) {
        const G = this.G, st = G.state, cg = st.cargo || (st.cargo = { n: 0, value: 0 }), erz = !G.probe && !G.erzladung.behalten && stueckIn(st.erz.schiff); if (!cg.n && !erz) return 0; if (G.laeuft && !G.laeuft('recycler')) { G.ui.flash('Recycler ohne Strom – Ladung bleibt an Bord'); return 0; }
        if (erz) { G.erzladung.verkaufen('depot', 'erz', ['schiff']); this.drawDash(true); } if (!cg.n) return 0; const b = st.betrieb; let v = Math.floor(cg.value * UP.rec.vals[st.up.rec] * (b && b.z < 0.3 ? 0.7 : 1));
        v = G.raffinerie ? G.raffinerie(v) : v; st.credits += v; st.stat.earned += v; st.stat.sold += cg.n; G.ui.flash(`${cg.n.toLocaleString('de-DE')} Teile aus dem Laderaum abgegeben: + ${v.toLocaleString('de-DE')} ★`, true); G.sound.cash();
        cg.n = 0; cg.value = 0; this.drawDash(true); return v;
    }
    // ---------- Jedes Bild ----------
    update(dt, mouse) {
        const G = this.G, st = G.state, P = G.player, k = P.keys, d = this.def; if (!d) return;
        if (this.landung) { const L = this.landung, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); L.t += dt; const a = Math.min(1, L.t / 2.6), b = Math.max(0, Math.min(1, (L.t - 2.6) / 1.8)), e = x => x * x * (3 - 2 * x);
            const p = a < 1 ? L.von.clone().lerp(L.ueber, e(a)) : L.ueber.clone().lerp(L.ziel, e(b)); if (L.oben) { this.planet.oben.copy(L.oben).slerp(GERADE, e(a)); this.planet.fertig(); } this.yaw = L.yaw0 + wrap(L.yaw - L.yaw0) * e(a); this.pitch = L.pitch0 * (1 - e(a)); this.roll *= 0.9;
            P.pos.copy(p); P.vel.set(0, 0, 0); this.holder.position.copy(p); this.richten(); P.yaw = this.yaw; P.pitch = this.pitch;
            if (L.boden) this.kamera(dt, Math.min(1, L.t / 1.5));
            if (b >= 1) { const f = L.fertig; this.landung = null; f && f(); } return; }
        // Lenken: Schiff folgt der Mausrichtung mit begrenzter Drehrate
        const agi = d.agi || (d.id === 'mf40' ? 0.9 : d.id === 'b1' ? 1.5 : 2.3), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        const dy = wrap(P.yaw - this.yaw), dp = P.pitch - this.pitch, step = agi * dt;
        this.yaw += Math.max(-step, Math.min(step, dy * Math.min(1, dt * 6))); this.pitch += Math.max(-step, Math.min(step, dp * Math.min(1, dt * 6)));
        this.roll += (Math.max(-0.6, Math.min(0.6, -dy * 1.2)) - this.roll) * Math.min(1, dt * 3);
        this.richten();
        this.fwd.set(0, 0, -1).applyQuaternion(this.holder.quaternion); this.up.set(0, 1, 0).applyQuaternion(this.holder.quaternion); this.right.set(1, 0, 0).applyQuaternion(this.holder.quaternion);
        // Schub
        if (this.reise && (k.has('KeyS') || k.has('ArrowDown'))) this.reiseEnde('Reiseflug beendet');
        if (this.reise && this.fuel <= 0) this.reiseEnde('Reiseflug beendet: Tank leer');
        const RF = this.reise, f = RF ? 1 : (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), u = (k.has('Space') ? 1 : 0) - (k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC') ? 1 : 0);
        this.boost = (k.has('ShiftLeft') || k.has('ShiftRight')) && f > 0 && !RF;
        // Reiseflug: je freier der Weg, desto schneller; kurz vor einer Station hört er von selbst auf
        let frei = 1; if (RF || this.reiseF > 1.001) { const d = this.freiraum(P.pos); const s = this.stationWeit(P.pos); if (s > REISE.start) this.reiseWeg = true; if (RF && this.reiseWeg && s < REISE.ziel) this.reiseEnde('Angekommen. Reiseflug beendet'); frei = Math.min(weich(REISE.nah, REISE.frei, d), weich(PLANET.tief, PLANET.tief + 300, hoeheUeber(P.pos))); if (RF && hoeheUeber(P.pos) < PLANET.tief) this.reiseEnde('Tiefflug: Reiseflug beendet'); }
        const ziel = this.reise ? 1 + (REISE.faktor - 1) * frei : 1; this.reiseF += (ziel - this.reiseF) * (1 - Math.exp(-dt * (ziel > this.reiseF ? 0.7 : 2.5)));
        const wish = V().addScaledVector(this.reise ? this.reiseRichtung(P.pos) : this.fwd, this.reise || !RF ? f : 0).addScaledVector(this.right, r * 0.6).addScaledVector(this.up, u * 0.6); if (wish.lengthSq() > 1) wish.normalize();
        this.thrust += ((wish.lengthSq() > 0.01 ? (this.boost || this.reise ? 1 : 0.6) : 0.08) - this.thrust) * Math.min(1, dt * 4);
        // Treibstoff: Verbrauch nach Schub; leer = nur Restschub (Steuerdüsen), N = Hank schleppt ab
        const leer = this.fuel <= 0; if (leer) this.boost = false;
        this.fuel = this.fuel - (wish.lengthSq() > 0.01 ? (this.boost ? 2 : 1) : 0.03) * dt / this.tankSek * (1 - (this.def.spar || 0));   // Solarflügel sparen
        if (this.fuel <= 0 && !this.leerGemeldet) { this.leerGemeldet = true; G.ui.flash(`Tank leer! Nur noch Steuerdüsen. Taste N: Hank schleppt dich ab (${this.schleppGebuehr().toLocaleString('de-DE')} ★)`); G.sound.deny(); }
        else if (this.fuel > 0.2) this.leerGemeldet = false;
        if (this.fuel > 0 && this.fuel < 0.2 && !this.knappGemeldet) { this.knappGemeldet = true; G.ui.flash('Treibstoff knapp – zurück zur Station tanken'); }
        if (this.fuel >= 0.2) this.knappGemeldet = false;
        const acc = d.acc || (d.id === 'mf40' ? 0.6 : d.id === 'b1' ? 0.9 : 1.3); P.vel.lerp(wish.multiplyScalar(d.speed * (leer ? 0.12 : this.boost ? 1.8 : this.reiseF)), 1 - Math.exp(-acc * dt));
        P.pos.addScaledVector(P.vel, dt);
        // Kollisionskapsel des Schiffs gegen die Station: Prüfpunkte entlang der Längsachse, höchstens einen Radius auseinander
        const K = d.kollision, hl = Math.max(0, K.laenge / 2 - K.radius), nk = Math.max(1, Math.ceil(2 * hl / K.radius));
        for (let i = 0; i <= nk; i++) { const q = P.pos.clone().addScaledVector(this.fwd, hl - 2 * hl * i / nk), q0 = q.clone(); G.station.collide(q, P.vel, K.radius); if (G.asteroiden) G.asteroiden.anstossen(q, P.vel, K.radius * 0.8); G.absturz.anstossen(q, P.vel, K.radius * 0.8); G.posten.anstossen(q, P.vel, K.radius * 0.8); P.pos.add(q.sub(q0)); }
        // Gelände (T15-1): Bug, Mitte und Heck bleiben über dem Boden, am Hang gleitet das Schiff entlang
        const PL = this.planet, platz = this.H / 2 + 1; let tiefer = -1e9; if (PL.grund(P.pos) < 400) for (const v of [1, 0.5, 0, -0.5, -1]) tiefer = Math.max(tiefer, platz - PL.grund(_t.copy(P.pos).addScaledVector(this.fwd, v * K.laenge / 2)));
        const gr = PL.grenze(P.pos, P.vel, platz, tiefer); if (gr === 'hoch') G.tools.hinweis('hoehe-hoch', 'Höher trägt dich das Schiff nicht', 9000);
        if (gr === 'tief') { P.vel.multiplyScalar(Math.exp(-dt * 1.2)); this.reiseEnde('Reiseflug beendet'); if (PL.aufprall > 6 && this.t0Boden !== true) { G.sound.noise(0.25, 180, Math.min(0.5, PL.aufprall / 80)); G.tools.hinweis('hoehe-tief', 'Bodenberührung! Zum Landen flieg langsam und drück E, wenn der Ring grün ist', 9000); } }
        this.t0Boden = gr === 'tief';
        // Warnton, wenn es in weniger als 2,5 Sekunden kracht
        this.warnT = (this.warnT || 0) - dt; if (this.warnT <= 0 && gr !== 'tief') { this.warnT = 0.4; const h = PL.grund(P.pos) - platz, sinkt = -P.vel.dot(PL.steil(P.pos, _t)); if (h < 400 && sinkt > 12 && h / sinkt < 2.5) G.sound.tone(880, 0.09, 'square', 0.05, 1, 0.05); }
        const aus = this.planet.folge(P.pos, P.vel); if (aus) { this.yaw += aus; P.yaw += aus; }
        this.holder.position.copy(P.pos); if (G.rahmen.flug(P.pos)) this.holder.position.copy(P.pos); this.richten();
        this.fwd.set(0, 0, -1).applyQuaternion(this.holder.quaternion); this.up.set(0, 1, 0).applyQuaternion(this.holder.quaternion);
        this.glows.forEach(m => m.emissiveIntensity = 1 + this.thrust * 7); if (this.glowQuelle !== this.model.userData.quelle) this.messen();
        strahlSetzen(this.strahlen, this.thrust);
        G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0.04 + this.thrust * 0.12, 0.2);
        // Kamera
        this.kamera(dt, G.landung.k * (1 - weich(20, 45, P.vel.length()))); const cam = G.camera;
        // Saugdüse
        const noz = this.nozzle.clone().applyMatrix4(this.holder.matrixWorld), cg = st.cargo || (st.cargo = { n: 0, value: 0 }), sec = G.world.sectorAt(P.pos);
        const sucking = mouse.l; this.cone.visible = sucking;
        if (sucking) {
            const len = d.range, rad = Math.tan(Math.acos(Math.cos(d.cone))) * len * 0.9; this.cone.scale.set(rad, len, rad); this.cone.position.copy(noz).addScaledVector(this.fwd, len / 2); this.cone.quaternion.setFromUnitVectors(V().set(0, -1, 0), this.fwd);
            this.coneMat.color.setHex(d.haendler === 'eisenhart' ? 0xffa53a : 0x67e8f9); this.coneMat.opacity = (d.bohrlaser ? this.view === 'cockpit' ? 0.012 : 0.03 : 0.05) + Math.sin(performance.now() / 60) * 0.02;
            if (this.belegt >= this.cap) { if (performance.now() - this.fullT > 3000) { this.fullT = performance.now(); G.sound.full(); G.ui.flash(d.bohrlaser ? 'Laderaum voll. Ab zur Raffinerie damit' : 'Laderaum voll – ab zur Station (Abgabeport oder Pad C2)'); } this.budget = 0; }
            else if (sec) {
                this.budget = Math.min(this.budget + this.rate * dt, this.rate * 0.3 + 1); const n = Math.floor(this.budget);
                if (n > 0) { const list = sec.cone(noz, this.fwd, d.range, Math.cos(d.cone), Math.min(n, this.cap - cg.n)); let got = 0;
                    for (const i of list) { if (!sec.take(i)) continue; const kd = sec.kind[i], val = KINDS[kd].value * sec.def.per * (kd === 4 ? d.goldsieb || 1 : 1); cg.n++; cg.value += val; st.total += sec.def.per; st.stat.caught++; got++; if (kd === 4) st.stat.gold++;
                        if (this.flyers.length < this.FMAX) { const p = V().fromArray(sec.pos, i * 3); this.flyers.push({ p, from: p.clone(), t: 0, dur: Math.min(1.1, 0.2 + p.distanceTo(noz) / 40), s: sec.scl[i] / 0.22 * 0.7 }); } }
                    this.budget -= Math.max(got, n * 0.5); if (got) { G.sound.pop(false); G.onCatch(got, sec); } if (sec.left <= 0 && G.sectorDone) G.sectorDone(sec); }
            }
            G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, 0.2, 0.05);
        } else { this.budget = 0; G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, 0, 0.05); }
        if (G.funde) G.funde.schiff(noz, this.fwd, sucking, d);   // Netzpakete und Wracksegmente: Greifweite und Saugkegel
        // Fliegende Teile
        const o = this.o; let c = 0;
        for (let i = this.flyers.length - 1; i >= 0; i--) { const fl = this.flyers[i]; fl.t += dt; const t = Math.min(1, fl.t / fl.dur), e = t * t; o.position.copy(fl.from).lerp(noz, e); o.scale.setScalar(fl.s * (1 - e * 0.7)); o.rotation.set(fl.t * 7, fl.t * 5, 0); o.updateMatrix();
            if (t >= 1) { this.flyers.splice(i, 1); continue; } this.fly.setMatrixAt(c++, o.matrix); }
        this.fly.count = c; this.fly.instanceMatrix.needsUpdate = true;
        // Schneidlaser (B7)
        if (d.bergung) G.bergung.update(dt, mouse.r);
        else if (d.bohrlaser) G.bohrlaser.update(dt, mouse.r, sucking);
        else if (d.laser) { const on = mouse.r; G.wrecks.beam(on, noz.clone().addScaledVector(this.up, -0.4), noz, this.fwd, d.laserRange, d.laser, dt); }
        // Abgabe an der Station
        if ((cg.n || stueckIn(st.erz.schiff)) && (PORTS.some(q => q.distanceTo(P.pos) < 30 + this.radius) || P.pos.distanceTo(DOCK) < 50 + this.radius)) this.sell(true);
        this.drawDash(false);
        // Cockpit: Licht nach der Sonne, Düse leuchtet beim Saugen, Steuerhorn dreht mit
        const iq = cam.quaternion.clone().invert(); if (this.ck) { this.ck.sun.position.copy(this.planet.sonne).applyQuaternion(iq).multiplyScalar(5); const T = this.ck.teile;
            if (T.duese) T.duese.material.emissiveIntensity = sucking ? 3 + Math.sin(performance.now() / 70) : 1.2; if (T.horn) T.horn.rotation.z = -this.roll * 0.8; }
        this.cc.aspect = cam.aspect; this.cc.fov = cam.fov; this.cc.updateProjectionMatrix();
    }
    // tief = 0 bis 1: über dem Boden schaut die Außenkamera von weiter oben, damit man den Landering unter dem Schiff sieht (js/landung.js)
    kamera(dt, tief = 0) {
        const G = this.G, P = G.player, d = this.def, cam = G.camera; this.holder.updateMatrixWorld(true); this.fwd.set(0, 0, -1).applyQuaternion(this.holder.quaternion); this.up.set(0, 1, 0).applyQuaternion(this.holder.quaternion);
        if (this.view === 'cockpit') { cam.position.copy(this.seat).applyMatrix4(this.holder.matrixWorld); cam.quaternion.copy(this.holder.quaternion); this.holder.visible = d.id === 'mf40' || !!d.sichtbar;
            if (d.id === 'mf40') cam.quaternion.multiply(this.tmpQ.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.3)); }   // MF-40: Blick von der erhöhten Brücke leicht nach unten aufs Frachtdeck   // MF-40: das Frachtdeck vor der Brücke bleibt sichtbar, beim Skorpion (sichtbar) Schere und Bohrer
        else {
            const want = P.pos.clone().addScaledVector(this.fwd, -(this.L * 0.75 + 5)).addScaledVector(this.up, this.H * 0.8 + 1.8 + tief * (4 + this.L * 0.22));
            if (!this.camInit) { cam.position.copy(want); this.camInit = true; } else cam.position.lerp(want, 1 - Math.exp(-dt * 7));
            cam.up.copy(this.up); cam.lookAt(P.pos.clone().addScaledVector(this.fwd, 25 - tief * 17).addScaledVector(this.up, -tief * (3 + this.H * 0.5))); cam.up.set(0, 1, 0); this.holder.visible = true;
        }
        cam.getWorldDirection(P.dir);
    }
    schleppGebuehr() { return schleppPreis(this.id); }
    // Abschleppen durch Hank: Gebühr (so weit die Sternmünzen reichen), Schiff landet im Hangar und wird dort betankt
    abschleppen() { const G = this.G, st = G.state, fee = Math.min(st.credits, this.schleppGebuehr()); st.credits -= fee; st.stat.gebuehren = (st.stat.gebuehren || 0) + fee; G.ui.radio(`Hab dich! Ich zieh dich rein. Macht ${fee.toLocaleString('de-DE')} ★ – Freundschaftspreis.`, { n: 'Hank', job: 'Werft', id: 'hank' }); return fee; }
    // Tanken im Hangar kostet Sternmünzen (Preis je Schiff, größerer Tank = mehr Füllung). Ohne Geld nur so viel, wie bezahlbar ist.
    tanken() {
        if (!this.id) return null; const st = this.G.state, fehlt = Math.max(0, 1 - this.fuel); let kosten = tankKosten(this.id, fehlt, this.faktor('tank')), anteil = fehlt;
        if (kosten > st.credits) { anteil = fehlt * st.credits / Math.max(1, kosten); kosten = Math.floor(st.credits); }
        st.credits -= kosten; st.stat.treibstoff = (st.stat.treibstoff || 0) + kosten; this.fuel = Math.min(1, this.fuel + anteil); this.leerGemeldet = this.knappGemeldet = false;
        return { kosten, voll: anteil >= fehlt - 1e-6, stand: this.fuel };
    }
    toggleView() { this.view = this.view === 'cockpit' ? 'aussen' : 'cockpit'; this.camInit = false; this.G.ui.flash(this.view === 'cockpit' ? 'Ansicht: Cockpit' : 'Ansicht: außen'); }
}
