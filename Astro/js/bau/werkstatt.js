// Astro räumt auf – Werkstatt (Fahrplan Schritt 7): eigene Schiffe aus festen Bauteilen zusammensetzen.
// 3D-Raster (Zelle 2 m), Bug zeigt nach vorn (−Z). Linksklick setzt, Rechtsklick entfernt, rechts ziehen dreht, Mausrad zoomt.
// Bezahlt wird beim Bauen: neue Teile voll, abgebaute Teile geben die Hälfte zurück.
import * as THREE from '../../three.module.min.js';
import { BAUTEILE, TEIL, ZELLE, RASTER, VORLAGEN, imRaster, schiffWerte, pruefeBau, umbauKosten, sauber, MAX_TEILE, DREHBAR, spiegelDrehung } from '../daten/bauteile.js';
import { teilModell, bauteileBereit, setzeEigenesSchiff } from '../ships.js';

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('de-DE');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = (x, y, z) => `${x},${y},${z}`;

export class Werkstatt {
    constructor(G) {
        this.G = G; this.offen = false; this.art = 'rumpf'; this.dreh = 0; this.ebene = 0; this.spiegel = true; this.verlauf = []; this.teile = []; this.name = 'Eigenbau';
        this.cam = new THREE.PerspectiveCamera(45, 1, 0.5, 400); this.orbit = { r: 42, theta: -2.35, phi: 1.02, ziel: new THREE.Vector3(0, 0, 0) };
        this.ray = new THREE.Raycaster(); this.maus = new THREE.Vector2(-9, -9); this.drag = null;
        this.el = $('werkstatt'); this.view = $('ws-view');
        this.view.addEventListener('pointermove', e => this.bewegen(e)); this.view.addEventListener('pointerdown', e => this.druecken(e)); this.view.addEventListener('pointerup', e => this.loslassen(e));
        this.view.addEventListener('wheel', e => { e.preventDefault(); this.orbit.r = Math.max(14, Math.min(90, this.orbit.r * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
        this.view.addEventListener('contextmenu', e => e.preventDefault());
        this.el.addEventListener('click', e => this.klick(e)); this.el.addEventListener('input', e => { if (e.target.id === 'ws-name') { this.name = e.target.value.slice(0, 24) || 'Eigenbau'; this.panel(); } });
        window.addEventListener('keydown', e => { if (!this.offen || e.target.tagName === 'INPUT') return; this.taste(e); });
    }
    // ---------- Szene ----------
    szene() {
        if (this.sc) return; const s = this.sc = new THREE.Scene(); s.background = new THREE.Color(0x0b1220); if (this.G.gfx && this.G.gfx.envTex) this.G.gfx.envSetzen(s);
        s.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2230, 1.1)); const l = new THREE.DirectionalLight(0xfff4e6, 2.6); l.position.set(20, 30, 14); s.add(l); const l2 = new THREE.DirectionalLight(0x88aaff, 0.8); l2.position.set(-20, 10, -20); s.add(l2);
        // Bauraum (Rahmen) und Montageboden
        const [x0, x1] = RASTER.x, [y0, y1] = RASTER.y, [z0, z1] = RASTER.z, h = ZELLE / 2;
        const rahmen = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry((x1 - x0 + 1) * ZELLE, (y1 - y0 + 1) * ZELLE, (z1 - z0 + 1) * ZELLE)), new THREE.LineBasicMaterial({ color: 0x2b3a52 }));
        rahmen.position.set((x0 + x1) / 2 * ZELLE, (y0 + y1) / 2 * ZELLE, (z0 + z1) / 2 * ZELLE); s.add(rahmen);
        this.gitter = new THREE.Group(); s.add(this.gitter);
        const m = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35 }), pts = [];
        for (let x = x0; x <= x1 + 1; x++) pts.push(new THREE.Vector3((x - 0.5) * ZELLE, 0, (z0 - 0.5) * ZELLE), new THREE.Vector3((x - 0.5) * ZELLE, 0, (z1 + 0.5) * ZELLE));
        for (let z = z0; z <= z1 + 1; z++) pts.push(new THREE.Vector3((x0 - 0.5) * ZELLE, 0, (z - 0.5) * ZELLE), new THREE.Vector3((x1 + 0.5) * ZELLE, 0, (z - 0.5) * ZELLE));
        this.gitter.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m));
        const bug = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2, 3), new THREE.MeshBasicMaterial({ color: 0x00ff66 })); bug.rotation.x = -Math.PI / 2; bug.position.set(0, 0, (z0 - 1.6) * ZELLE); this.gitter.add(bug);   // Pfeil: hier ist vorn
        // Schiff (Teile im Modellmaß, wie im Flug um 180° gedreht → Raster = Welt)
        this.schiff = new THREE.Group(); this.schiff.rotation.y = Math.PI; s.add(this.schiff);
        this.geist = new THREE.Mesh(new THREE.BoxGeometry(ZELLE * 1.02, ZELLE * 1.02, ZELLE * 1.02), new THREE.MeshBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.28, depthWrite: false }));
        this.geist.add(new THREE.LineSegments(new THREE.EdgesGeometry(this.geist.geometry), new THREE.LineBasicMaterial({ color: 0x00ff66 }))); s.add(this.geist);
    }
    neuAufbauen() {
        this.schiff.clear(); this.karte = new Map();
        this.teile.forEach(t => { const m = teilModell(...t); this.schiff.add(m); this.karte.set(K(t[1], t[2], t[3]), t); });
        this.gitter.position.y = (this.ebene - 0.5) * ZELLE; this.panel();
    }
    // ---------- Öffnen / Schließen ----------
    oeffnen() {
        const G = this.G, st = G.state; this.szene(); this.offen = true; G.bauOffen = true; G.paused = true; G.dialogOpen = true; document.exitPointerLock && document.exitPointerLock(); G.mouse.l = G.mouse.r = false;
        this.teile = sauber(st.bau && st.bau.teile); this.name = (st.bau && st.bau.name) || 'Eigenbau'; this.verlauf = []; this.ebene = 0;
        this.el.hidden = false; document.body.classList.add('werkstatt'); this.katalog(); this.neuAufbauen(); bauteileBereit().then(da => { if (da && this.offen) { this.vorschauK = null; this.neuAufbauen(); } }); G.sound.click && G.sound.click();
    }
    schliessen() { this.offen = false; this.G.bauOffen = false; this.el.hidden = true; document.body.classList.remove('werkstatt'); this.G.dialogOpen = false; this.G.save(); if (this.G.playing) { $('clicktip').hidden = false; this.G.lock(); } }
    // ---------- Bearbeiten ----------
    merken() { this.verlauf.push(this.teile.map(t => t.slice())); if (this.verlauf.length > 60) this.verlauf.shift(); }
    frei(x, y, z) { return imRaster(x, y, z) && !this.karte.has(K(x, y, z)); }
    setzen(x, y, z, art = this.art) {
        if (!this.frei(x, y, z)) return false; if (this.teile.length >= MAX_TEILE) { this.G.ui.flash(`Höchstens ${MAX_TEILE} Teile`); return false; }
        if (art === 'cockpit' && this.teile.some(t => t[0] === 'cockpit')) { this.G.ui.flash('Es gibt nur ein Cockpit pro Schiff'); return false; }
        const r = DREHBAR.includes(art) ? this.dreh : 0; this.merken(); this.teile.push([art, x, y, z, r]);
        if (this.spiegel && x !== 0 && art !== 'cockpit' && this.frei(-x, y, z)) this.teile.push([art, -x, y, z, DREHBAR.includes(art) ? spiegelDrehung(r) : 0]);
        this.neuAufbauen(); this.G.sound.tone && this.G.sound.tone(520, 0.06, 'square', 0.04, 1.2, 0); return true;
    }
    entfernen(x, y, z) {
        const t = this.karte.get(K(x, y, z)); if (!t) return false; this.merken();
        this.teile = this.teile.filter(u => u !== t && !(this.spiegel && x !== 0 && u[0] === t[0] && u[1] === -x && u[2] === y && u[3] === z));
        this.neuAufbauen(); this.G.sound.tone && this.G.sound.tone(260, 0.07, 'square', 0.04, 0.8, 0); return true;
    }
    // Vierteldrehung für das nächste Teil; zeigt die Maus auf ein drehbares Teil, wird das gedreht
    drehen() {
        const z = this.ziel(), t = z && z.alt ? this.karte.get(K(...z.alt)) : null;
        if (t && DREHBAR.includes(t[0])) { this.merken(); t[4] = ((t[4] || 0) + 1) % 4; this.neuAufbauen(); return; }
        if (!DREHBAR.includes(this.art)) { this.G.ui.flash(`${TEIL[this.art].name} lässt sich nicht drehen`); return; }
        this.dreh = (this.dreh + 1) % 4; this.katalog(); this.panel();
    }
    zurueck() { if (!this.verlauf.length) return; this.teile = this.verlauf.pop(); this.neuAufbauen(); }
    vorlage(id) { this.merken(); this.teile = VORLAGEN[id].teile.map(t => t.slice()); if (this.name === 'Eigenbau') this.name = VORLAGEN[id].name; this.neuAufbauen(); }
    leeren() { this.merken(); this.teile = []; this.neuAufbauen(); }
    // ---------- Bauen (bezahlen und speichern) ----------
    bauen() {
        const G = this.G, st = G.state, fehler = pruefeBau(this.teile); if (fehler.length) { G.ui.flash('Noch nicht flugfähig: ' + fehler[0]); G.sound.deny(); return false; }
        if (st.shipSel === 'eigen' && st.shipAt === 'space') { G.ui.flash('Dein Eigenbau parkt draußen – erst am Schiffsterminal zurückholen lassen'); G.sound.deny(); return false; }
        const k = umbauKosten(st.bau && st.bau.teile, this.teile); if (k.zahlen > st.credits) { G.ui.flash(`Dafür fehlen ${fmt(k.zahlen - st.credits)} ★`); G.sound.deny(); return false; }
        st.credits -= k.zahlen; st.stat.bau = (st.stat.bau || 0) + Math.max(0, k.zahlen); st.stat.gebaut = (st.stat.gebaut || 0) + 1;
        st.bau = { name: this.name, teile: this.teile.map(t => t.slice()) }; setzeEigenesSchiff(st.bau);
        st.ships = st.ships || []; if (!st.ships.includes('eigen')) st.ships.push('eigen');
        if (G.flight.id === 'eigen' && !G.flying) G.flight.setShip(null); if (G.flight.cockpits) delete G.flight.cockpits.eigen;   // Cockpit mit neuem Bauplan
        if (st.shipSel === 'eigen' && G.interior) G.interior.setHangarShip('eigen');
        if (G.interior && G.interior.setWerkstattSchiff) G.interior.setWerkstattSchiff();
        G.sound.buy(); G.ui.flash(k.zahlen > 0 ? `${this.name} gebaut: − ${fmt(k.zahlen)} ★` : k.zahlen < 0 ? `${this.name} umgebaut: + ${fmt(-k.zahlen)} ★ zurück` : `${this.name} gespeichert`, true);
        G.save(); this.panel(); return true;
    }
    insHangar() {
        const G = this.G, st = G.state; if (!(st.ships || []).includes('eigen') || !st.bau) { G.ui.flash('Erst bauen, dann kommt es auf Pad C2'); G.sound.deny(); return; }
        G.takeShip('eigen'); G.ui.radio(`${st.bau.name} steht auf Pad C2, Boss. Startklar!`, { n: 'Hank', job: 'Werft', id: 'hank' }); this.panel();
    }
    // ---------- Maus und Tasten ----------
    ndc(e) { const r = this.view.getBoundingClientRect(); this.maus.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); }
    bewegen(e) {
        this.ndc(e);
        if (this.drag) { const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.bewegt = true;
            this.orbit.theta -= (e.clientX - this.drag.lx) * 0.008; this.orbit.phi = Math.max(0.15, Math.min(1.5, this.orbit.phi - (e.clientY - this.drag.ly) * 0.006)); this.drag.lx = e.clientX; this.drag.ly = e.clientY; }
    }
    druecken(e) { this.ndc(e); if (e.button === 2 || e.button === 1) { this.drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, bewegt: false, knopf: e.button }; this.view.setPointerCapture(e.pointerId); } }
    loslassen(e) {
        this.ndc(e); const z = this.ziel();
        if (e.button === 0 && z && z.neu) this.setzen(...z.neu);
        if (e.button === 2 && this.drag && !this.drag.bewegt && z && z.alt) this.entfernen(...z.alt);
        this.drag = null;
    }
    taste(e) {
        if (e.code === 'Escape') { this.schliessen(); e.preventDefault(); }
        else if (e.code === 'KeyR' || e.code === 'PageUp') { this.ebene = Math.min(RASTER.y[1], this.ebene + 1); this.neuAufbauen(); }
        else if (e.code === 'KeyF' || e.code === 'PageDown') { this.ebene = Math.max(RASTER.y[0], this.ebene - 1); this.neuAufbauen(); }
        else if (e.code === 'KeyM') { this.spiegel = !this.spiegel; this.panel(); }
        else if (e.code === 'KeyT') this.drehen();
        else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { this.zurueck(); e.preventDefault(); }
        else if (/^Digit[1-9]$/.test(e.code) || e.code === 'Digit0') { const i = e.code === 'Digit0' ? 9 : +e.code.slice(5) - 1; if (BAUTEILE[i]) { this.art = BAUTEILE[i].id; this.katalog(); } }
    }
    // Wohin zeigt die Maus? alt = Teil unter der Maus, neu = freie Zelle daneben bzw. auf der Ebene
    ziel() {
        if (!this.sc) return null; this.ray.setFromCamera(this.maus, this.cam);
        const hit = this.ray.intersectObjects(this.schiff.children, true)[0];
        if (hit) { let o = hit.object; while (o && !o.userData.zelle) o = o.parent; if (o) { const [x, y, z] = o.userData.zelle, n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            const ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? [Math.sign(n.x), 0, 0] : Math.abs(n.y) > Math.abs(n.z) ? [0, Math.sign(n.y), 0] : [0, 0, Math.sign(n.z)];
            const neu = [x + ax[0], y + ax[1], z + ax[2]]; return { alt: [x, y, z], neu: this.frei(...neu) ? neu : null }; } }
        const p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(this.ebene - 0.5) * ZELLE), p)) return null;
        const neu = [Math.round(p.x / ZELLE), this.ebene, Math.round(p.z / ZELLE)]; return { alt: null, neu: this.frei(...neu) ? neu : null };
    }
    // ---------- Zeichnen ----------
    render(dt) {
        if (!this.offen) return; const R = this.G.renderer, o = this.orbit, w = R.domElement.clientWidth, h = R.domElement.clientHeight;
        this.cam.aspect = w / Math.max(1, h); this.cam.updateProjectionMatrix();
        this.cam.position.set(o.ziel.x + o.r * Math.sin(o.phi) * Math.sin(o.theta), o.ziel.y + o.r * Math.cos(o.phi), o.ziel.z + o.r * Math.sin(o.phi) * Math.cos(o.theta)); this.cam.lookAt(o.ziel);
        const z = this.drag ? null : this.ziel(); this.geist.visible = !!z && !!(z.neu || z.alt);
        // halbdurchsichtige Vorschau des nächsten Teils (nur neu gebaut, wenn sich Teil oder Drehung ändern)
        const vk = this.art + (DREHBAR.includes(this.art) ? this.dreh : 0);
        if (this.vorschauK !== vk) { if (this.vorschau) { this.sc.remove(this.vorschau); this.vorschau.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
            this.vorschauK = vk; this.vorschau = teilModell(this.art, 0, 0, 0, DREHBAR.includes(this.art) ? this.dreh : 0); this.vorschau.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.depthWrite = false; } }); this.vorschau.rotation.y += Math.PI; this.sc.add(this.vorschau); }
        this.vorschau.visible = !!(z && z.neu); if (z && z.neu) this.vorschau.position.set(z.neu[0] * ZELLE, z.neu[1] * ZELLE, z.neu[2] * ZELLE);
        if (z && (z.neu || z.alt)) { const c = z.neu || z.alt; this.geist.position.set(c[0] * ZELLE, c[1] * ZELLE, c[2] * ZELLE); const col = z.neu ? 0x00ff66 : 0xef4444; this.geist.material.color.setHex(col); this.geist.children[0].material.color.setHex(col); }
        R.setRenderTarget(null); R.render(this.sc, this.cam);
    }
    // ---------- Oberfläche ----------
    katalog() {
        $('ws-teile').innerHTML = BAUTEILE.map((t, i) => `<button type="button" class="ws-teil${t.id === this.art ? ' on' : ''}" data-teil="${t.id}"><i style="background:${t.farbe}"></i><span><b>${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${esc(t.name)}</b><small>${esc(t.kurz)}</small></span><em>${fmt(t.preis)} ★</em></button>`).join('');
        const t = TEIL[this.art]; $('ws-info').innerHTML = `<b>${esc(t.name)}</b> · ${fmt(t.preis)} ★ · ${String(t.masse).replace('.', ',')} t<br>${esc(t.wirkung)}${DREHBAR.includes(t.id) ? `<br>Drehung: ${this.dreh * 90}° (Taste T)` : ''}`;
    }
    panel() {
        if (!this.offen) return; const st = this.G.state, d = schiffWerte(this.teile, this.name), f = pruefeBau(this.teile), k = umbauKosten(st.bau && st.bau.teile, this.teile), gebaut = !!st.bau;
        const zeile = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
        $('ws-werte').innerHTML = `<table>${zeile('Tempo', d.speed + ' m/s')}${zeile('Laderaum', fmt(d.cargo) + ' Teile')}${zeile('Saugleistung', fmt(d.rate) + ' Teile/s')}${zeile('Reichweite Düse', fmt(d.range) + ' m')}${zeile('Tank', fmt(d.tank) + ' s')}${d.laser ? zeile('Schneidlaser', fmt(d.laser) + ' Schaden/s') : ''}${d.greif ? zeile('Greifweite', '+' + d.greif + ' m') : ''}${d.spar ? zeile('Treibstoff gespart', Math.round(d.spar * 100) + ' %') : ''}${zeile('Masse', String(Math.round(d.masse * 10) / 10).replace('.', ',') + ' t')}${zeile('Maße', d.specs[0][1])}${zeile('Teile', this.teile.length + ' / ' + MAX_TEILE)}</table>`;
        $('ws-pruef').innerHTML = f.length ? f.map(x => `<li class="nein">${esc(x)}</li>`).join('') : '<li class="ja">Flugfähig</li>';
        $('ws-kosten').innerHTML = `Neue Teile <b>${fmt(k.neu)} ★</b>${k.zurueck ? ` · zurück <b>${fmt(k.zurueck)} ★</b>` : ''}<br>${k.zahlen >= 0 ? 'Zu zahlen' : 'Du bekommst'} <b class="${k.zahlen > st.credits ? 'rot' : ''}">${fmt(Math.abs(k.zahlen))} ★</b> · Konto ${fmt(st.credits)} ★`;
        const b = $('ws-bauen'); b.disabled = !!f.length || k.zahlen > st.credits; b.textContent = gebaut ? 'Umbauen und speichern' : 'Schiff bauen';
        $('ws-hangar').disabled = !gebaut; $('ws-hangar').textContent = st.shipSel === 'eigen' ? 'Steht auf Pad C2' : 'Auf Pad C2 stellen';
        $('ws-spiegel').textContent = 'Spiegeln: ' + (this.spiegel ? 'an' : 'aus'); $('ws-ebene').textContent = 'Ebene ' + (this.ebene > 0 ? '+' : '') + this.ebene;
        const n = $('ws-name'); if (document.activeElement !== n) n.value = this.name;
    }
    klick(e) {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.teil) { this.art = b.dataset.teil; this.katalog(); }
        else if (b.id === 'ws-bauen') this.bauen(); else if (b.id === 'ws-hangar') this.insHangar(); else if (b.id === 'ws-zu') this.schliessen();
        else if (b.id === 'ws-vorlage') this.vorlage('sammler'); else if (b.id === 'ws-leeren') this.leeren(); else if (b.id === 'ws-zurueck') this.zurueck();
        else if (b.id === 'ws-spiegel') { this.spiegel = !this.spiegel; this.panel(); } else if (b.id === 'ws-drehen') this.drehen();
        else if (b.id === 'ws-hoch') { this.ebene = Math.min(RASTER.y[1], this.ebene + 1); this.neuAufbauen(); } else if (b.id === 'ws-runter') { this.ebene = Math.max(RASTER.y[0], this.ebene - 1); this.neuAufbauen(); }
    }
}
