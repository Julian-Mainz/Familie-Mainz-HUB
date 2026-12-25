// Astro räumt auf – Grundlage für Stationen in der Außenwelt (Teil 12 und 13): Nordstern-Werft (js/werft.js) und Raffinerie (js/raffinerie.js).
// Astro läuft dort in der echten Welt (kein eigener Innenraum wie auf Depot-01). Hier steht, was beide brauchen: laufen, auf dem Deck aufsetzen, landen, starten und Schiffe abstellen.
// Einsteigen in Schiffe regelt js/bord.js, js/interior.js gibt jedes Bild hierher ab, solange Astro auf der Station ist (an = true). G.ort = Station, auf der Astro gerade ist.
// Lagen (pos, boden, frei, orte) sind Meter ab der Mitte M, Achsen wie die Welt. Eine gedrehte Station rechnet selbst um (Raffinerie).
// Wo etwas im Weg steht, sagen die Laufkarten (js/kern/laufkarte.js), aus den Modellen gemessen: eine je Station, eine je Schiff.
// Jede Station bringt mit: platzLage(platz, laenge), deck, imWeg (was sich bewegt), drin, rein, orte, markenPunkt, kannLanden, leben (ruft probeTick), collide. Mit Probeflug dazu ausstellung(id).
import * as THREE from '../three.module.min.js';
import { BORD } from './daten/schiffsraeume.js';
import { buildShip } from './ships.js';
import { laufkarte, amSchiffZu, freierPlatz } from './kern/laufkarte.js';
import { texturenGeladen } from './gfx.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const AUGE = 1.65, SCHIFF_Y = 0.05, PROBE_ZEIT = 180;
export const STUFE = 0.5, RADIUS = 0.32;                              // so hoch steigt Astro ohne Sprung, so breit ist er
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), fmt = n => Math.round(n).toLocaleString('de-DE');

// Aus der Ferne: die ganze Station in zwei Zeichenaufrufen statt gut zwanzig. Farbe = Mittelwert der Textur, Leuchtteile bekommen ihre Leuchtkraft gleich mit
function ferneStufe(o) {
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }), fest = [], hell = [], mittel = m => { const f = m.color.clone(), b = m.map && m.map.image; if (b && b.width) { x.drawImage(b, 0, 0, 1, 1); const [r, g, a] = x.getImageData(0, 0, 1, 1).data; f.multiply(new THREE.Color().setRGB(r / 255, g / 255, a / 255, THREE.SRGBColorSpace)); } return f; };
    o.updateMatrixWorld(true); const zurueck = o.matrixWorld.clone().invert(); o.traverse(q => {
        if (!q.isMesh) return; const m = q.material, l = /^leucht_/.test(m.name), f = l ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : mittel(m), g = new THREE.BufferGeometry(), A = q.geometry.attributes, C = A.color; g.setAttribute('position', A.position.clone()); g.setAttribute('normal', A.normal.clone()); if (q.geometry.index) g.setIndex(q.geometry.index.clone());
        const F = new Float32Array(A.position.count * 3); for (let i = 0; i < A.position.count; i++) { F[i * 3] = f.r * (l || !C ? 1 : C.getX(i)); F[i * 3 + 1] = f.g * (l || !C ? 1 : C.getY(i)); F[i * 3 + 2] = f.b * (l || !C ? 1 : C.getZ(i)); } g.setAttribute('color', new THREE.BufferAttribute(F, 3)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, q.matrixWorld)); (l ? hell : fest).push(g); });
    const fern = new THREE.Group(); fern.name = 'STATION_FERN'; fern.position.copy(o.position); fern.quaternion.copy(o.quaternion); fern.scale.copy(o.scale);
    fern.add(new THREE.Mesh(mergeGeometries(fest), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })), new THREE.Mesh(mergeGeometries(hell), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); return fern;
}

export class Ort {
    // o = { kennung: Wert für shipAt und Zähler in stat, pad: Name bei der Landung, name, kurz (Radar), figur und farbe für die Anzeigen, M: Lage in der Welt, wer: Figur am Funk, weite: Umkreis des Decks, drehung: so weit ist ihr Modell um die Hochachse gedreht, figuren: [[x, z, Radius]] im Modell, um die Astro herumgeht, start: [x, z, Blick] nach dem Laden,
    //       haendler: { id wie in SHIPS, titel, stimme (Tonhöhe), kauf(S): Funkspruch nach dem Kauf }, this.rede = so lange bewegt er den Mund,
    //       texte: { landen, steht, holen, hallo, aufgesetzt, anflug, gelandet, probe, probeEnde } }
    constructor(G, o) {
        Object.assign(this, o); this.G = G; this.an = false; this.t = 0; this.schwere = 9.4; this.unten = -0.5; this.pos = V(); this.vel = V(); this.vy = 0; this.stufe = 0; this.bob = 0; this.schritt = 0; this.near = null; this.tafeln = []; this.schiffe = {}; this.probe = null; this.da = false;
        const g = this.group = new THREE.Group(); g.name = this.kennung; g.position.copy(this.M); G.scene.add(g); this.nahTeile = new THREE.Group(); this.nahTeile.visible = false; g.add(this.nahTeile);
    }
    // Modelle und Texturen holen, einmal (js/ortlader.js ruft das beim Anflug). da = steht fertig auf der Grafikkarte, vorher ist die Station nicht zu sehen
    modelleHolen() { return this.geholt || (this.geholt = Promise.resolve(this.laden()).then(() => texturenGeladen(this.group))); }
    get fertig() { return this.modelleHolen(); }
    // Rundumbild von einem Punkt der Station aus, als Spiegelung für die Materialien im Raum. ohne = Teile, die nicht mit aufs Bild sollen
    rundumbild(p, ohne = []) {
        const G = this.G, r = G.gfx.renderer, S = G.scene, rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.3, 400, rt), bg = S.background, tm = r.toneMapping; cc.position.copy(p).add(this.M);
        const weg = ohne.filter(o => o && o.visible); weg.forEach(o => { o.visible = false; }); S.background = G.gfx.skyTex; r.toneMapping = THREE.NoToneMapping; this.group.updateMatrixWorld(true); cc.update(r, S); r.toneMapping = tm; S.background = bg; weg.forEach(o => { o.visible = true; });
        const pm = new THREE.PMREMGenerator(r), t = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose(); return t;
    }
    // Fernstufe ab so vielen Metern an die Stufen der Station hängen (gebaut aus der gröbsten), sobald ihre Texturen da sind. Jedes Bild aufrufen, tut nur einmal etwas
    ferne(lod, ab) { if (!lod || this.fernDa) return; const o = lod.levels[lod.levels.length - 1].object, da = m => !m.map || m.map.image && (m.map.image.complete ?? true) && m.map.image.width; let ok = true; o.traverse(q => { if (q.isMesh && !da(q.material)) ok = false; }); if (ok) { this.fernDa = true; lod.addLevel(ferneStufe(o), ab); } }
    // ---------- Schiffe auf der Station ----------
    // schiffe[0] ist immer das eigene Schiff, alle anderen Einträge sind Ausstellungsschiffe
    // lack = Farbe eines Tierschiffs (js/lack.js), sonst die aus dem Spielstand
    schiffStellen(platz, id, lack) {
        const D = this.G.shipDef(id), L = D.kollision, laenge = L ? L.laenge : 12, r = L ? L.radius : 4, P = this.platzLage(platz, laenge), g = new THREE.Group(), huelle = buildShip(id, lack || undefined); g.position.set(P.x, SCHIFF_Y, P.z); g.rotation.y = P.gier; g.add(huelle); this.nahTeile.add(g); g.updateWorldMatrix(true, true);
        if (id === 'eigen') { const bb = new THREE.Box3().setFromObject(huelle); huelle.position.y -= bb.min.y - this.M.y - SCHIFF_Y; }
        return { platz, id, g, huelle, laenge, gier: P.gier, breite: r * 0.85, hoch: D.hoehe || r * 1.3 };
    }
    // Platz für das eigene Schiff (bei der Werft immer das Besucherpad)
    eigenerPlatz() { return 0; }
    // eigenes Schiff zeigen, solange es hier steht (shipAt = kennung)
    eigenesZeigen() {
        const st = this.G.state, soll = st.shipAt === this.kennung ? st.shipSel : null, da = this.schiffe[0], platz = soll && this.eigenerPlatz(); if (da ? da.id === soll && da.platz === platz : !soll) return; if (da) { da.g.removeFromParent(); delete this.schiffe[0]; } if (soll && this.G.shipDef(soll)) this.schiffe[0] = this.schiffStellen(platz, soll);
    }
    // Schiff, an dem Astro gerade steht (für js/bord.js); ohne begehbaren Innenraum: null
    schiffNah() { let best = null, d = 45; for (const s of Object.values(this.schiffe)) { if (!BORD[s.id]) continue; const e = Math.hypot(s.g.position.x - this.pos.x, s.g.position.z - this.pos.z); if (e < d) { d = e; best = s; } } return best; }
    fremd(id) { return !(this.G.state.ships || []).includes(id); }
    // Laderaum des eigenen Schiffs, das hier steht: nach dem Laden eines Spielstands oder einem Rundgang im Ausstellungsschiff ist sonst ein anderes angemeldet
    eigenesLaden() { const st = this.G.state, F = this.G.flight; if (st.shipAt !== this.kennung || !this.G.shipDef(st.shipSel) || this.G.bord.an) return false; F.setShip(st.shipSel); F.holder.visible = false; return true; }
    // Knopf mit data-ort in einem Dialog der Station
    klick() {}
    // Schiff eines Kunden bereitstellen: das alte kommt ins Lager
    bereitstellen(id) {
        const G = this.G, st = G.state; if (st.shipSel !== id && G.ladungAnBord() && G.flight.id) G.flight.sell(true); if (st.shipAt === 'space') G.flight.setShip(null); if (st.shipAt === 'hangar' && st.shipPad) G.interior.setHangarShip(null);
        st.shipSel = id; st.shipAt = this.kennung; st.shipPos = null; st.shipPad = null; this.eigenesZeigen(); G.save();
    }
    // ---------- Betreten und verlassen ----------
    betreten(x, z, blick = null, vx = 0, vz = 0) {
        const G = this.G, I = G.interior; this.an = true; this.near = null; G.inside = true; G.flying = false; G.state.flying = false; I.inside = false; document.body.classList.remove('flying'); document.body.classList.add('inside'); G.gfx.setInside(null); this.eigenesZeigen(); this.pos.set(x, 0, z); this.vel.set(vx, 0, vz); this.vy = 0; this.stufe = 0;
        if (blick != null) { G.player.yaw = blick; G.player.pitch = 0; } G.player.vel.set(0, 0, 0); G.mouse.l = G.mouse.r = false; const stumm = { g: { gain: { setTargetAtTime() {} } } }; G.sound.level(G.sound.jet || stumm, 0); G.sound.level(G.sound.vac || stumm, 0); G.flight.cone.visible = false; this.kamera(0);
        const S = G.state.stat, k = this.kennung; S[k] = (S[k] || 0) + 1; if (S[k] === 1) setTimeout(() => G.ui.radio(this.texte.hallo, this.wer), 900);
    }
    // vom Rand des Decks ins All schweben
    schweben() {
        const G = this.G, P = G.player; this.weg(); P.pos.set(this.pos.x, this.pos.y + AUGE, this.pos.z).add(this.M); P.vel.set(this.vel.x, this.vy, this.vel.z).multiplyScalar(0.8); G.camera.position.copy(P.pos); if (G.sound.duesen) G.sound.duesen(); G.tools.select(G.state.tool); if (G.state.shipAt === 'space') this.eigenesZurueck(); G.save();
    }
    weg() { const G = this.G; this.an = false; this.near = null; G.bedienung.aus(); G.interior.draussen = null; G.interior.near = null; G.inside = false; document.body.classList.remove('inside'); }
    // eigenes Schiff, das draußen schwebt, nach einem Rundgang im Ausstellungsschiff wieder hinstellen
    eigenesZurueck() { const G = this.G, F = G.flight, st = G.state; if (st.shipAt !== 'space' || !st.shipPos) { if (st.shipAt !== 'space') F.holder.visible = false; return; } if (F.id !== st.shipSel) { F.setShip(st.shipSel); const [x, y, z, yaw, pitch] = st.shipPos, p = V(x, y, z); F.yaw = yaw || 0; F.pitch = pitch || 0; F.holder.position.copy(p); F.holder.rotation.set(F.pitch, F.yaw, 0, 'YXZ'); } else F.setShip(st.shipSel); F.holder.visible = true; }
    // Astro im Anzug setzt auf dem Deck auf
    deckLandung(p, v) {
        const M = this.M, x = p.x - M.x, y = p.y - M.y, z = p.z - M.z; if (y < 0.2 || y > 2 || v.y > 0.8 || Math.abs(x) > this.weite || Math.abs(z) > this.weite) return false; this.pos.set(x, 0, z); if (this.boden(x, z) !== 0 || !this.frei(x, z)) return false; for (const a of [0, 1, 2, 3]) if (this.boden(x + [0.6, -0.6, 0, 0][a], z + [0, 0, 0.6, -0.6][a]) == null) return false;
        this.betreten(x, z, null, v.x * 0.5, v.z * 0.5); (this.G.sound.aufsetzen ? this.G.sound.aufsetzen() : this.G.sound.noise(0.12, 300, 0.2)); this.G.ui.flash(this.texte.aufgesetzt); this.G.save(); return true;
    }
    save() { return { [this.kennung]: true, x: +this.pos.x.toFixed(2), z: +this.pos.z.toFixed(2), yaw: this.G.player.yaw }; }
    aufwachen(s) { const ok = isFinite(s.x) && isFinite(s.z); this.pos.set(ok ? s.x : this.start[0], 0, ok ? s.z : this.start[1]); this.eigenesZeigen(); if (!ok || this.boden(s.x, s.z) == null || !this.frei(s.x, s.z)) this.betreten(...this.start); else this.betreten(s.x, s.z, s.yaw || 0); }
    // ---------- Landen und Starten mit dem eigenen Schiff ----------
    nah(p, r) { return p.distanceTo(this.M) < r; }
    landen(platz = this.probe ? this.probe.arm : this.eigenerPlatz()) {
        const fertig = s => this.probe ? this.probeEnde(true) : this.angelegt(s), G = this.G, F = G.flight, s = this.schiffStellen(platz, F.id, F.lack || undefined), ziel = s.g.position.clone().add(this.M); s.g.removeFromParent(); ziel.y += F.H / 2;
        F.landehilfe(ziel, s.gier + Math.PI, () => fertig(s)); G.ui.flash(this.texte.anflug); G.sound.tone(660, 0.15, 'sine', 0.1, 1.2, 0.2);
    }
    angelegt(s) {
        const G = this.G, F = G.flight, st = G.state, t = F.tanken(); G.walbord.einholen(); if (t && t.kosten > 0) setTimeout(() => G.ui.flash(t.voll ? `Vollgetankt: − ${fmt(t.kosten)} ★` : `Nur teilweise getankt (${Math.round(t.stand * 100)} %) – die Kasse ist leer`), 1600);
        F.landung = null; F.holder.visible = false; G.wrecks.beam(false); st.shipAt = this.kennung; st.shipPos = null; st.shipPad = null; this.betreten(...this.amSchiff(s)); this.blickAuf(s); if (!G.bord.nachLandung(st.shipSel)) G.tools.select(st.tool); G.ui.flash(this.texte.gelandet); G.save();
    }
    // freier Platz neben dem Schiff: am Fuß der Rampe
    amSchiff(s) { const D = BORD[s.id], [x, z] = D ? [D.rampe.fuss[0] - 1.6, D.rampe.fuss[1] + (D.versatz || 0)] : [-s.breite - 3, 0]; const p = s.g.position, k = Math.sin(s.gier), c = Math.cos(s.gier); return [p.x + x * c + z * k, p.z - x * k + z * c]; }
    blickAuf(s) { this.G.player.yaw = Math.atan2(-(s.g.position.x - this.pos.x), -(s.g.position.z - this.pos.z)); this.G.player.pitch = 0; }
    abheben(s, id) {
        const G = this.G, F = G.flight, p = s.g.position.clone().add(this.M); this.weg(); F.camInit = false; F.setShip(id, s.huelle.userData.lack || undefined); p.y += F.H / 2; F.place(p, s.gier + Math.PI, 0); G.player.yaw = F.yaw; G.player.pitch = 0; G.player.vel.set(0, 5, 0); F.board(); G.sound.warp();
    }
    starten() { const st = this.G.state; if (st.shipAt !== this.kennung || !this.schiffe[0]) return; this.abheben(this.schiffe[0], st.shipSel); st.shipAt = 'space'; st.stat.shipFlights = (st.stat.shipFlights || 0) + 1; this.eigenesZeigen(); this.G.save(); }
    // ---------- Probeflug ----------
    // Die Station sagt mit ausstellung(id), welches Schiff man ausprobieren darf: { platz: Schlüssel in schiffe, dock: Name für die Zielmarke, probe: Satz des Händlers } oder null.
    // Während des Flugs gilt this.probe (von überall G.probe). Der Spielstand vor dem Flug bleibt, Geld vom Sammeln darf man behalten.
    ausstellung() { return null; }
    probeStart(id) {
        const G = this.G, st = G.state, dock = this.ausstellung(id); if (G.probe || !dock || !this.fremd(id)) return; G.save(); this.probe = { id, arm: dock.platz, dock: dock.dock, t: PROBE_ZEIT, cargo: st.cargo, fuel: (st.shipFuel || {})[id], fluege: st.stat.shipFlights, gemeldet: false }; st.cargo = { n: 0, value: 0 }; (st.shipFuel || (st.shipFuel = {}))[id] = 1;
        const s = this.schiffe[dock.platz]; this.abheben(s, id); s.g.visible = false; G.ui.radio(`${this.texte.probe} ${dock.probe} Und bring mir das Schiff heil zurück!`, this.wer); G.ui.flash('Probeflug läuft: 3 Minuten', true);
    }
    probeTick(dt) {
        const q = this.probe, G = this.G; if (!q || q.ende) return; q.t -= dt; if (q.t < 30 && !q.gemeldet) { q.gemeldet = true; G.ui.flash('Probeflug: noch 30 Sekunden'); } if (q.t <= 0) { q.ende = true; document.getElementById('fade').classList.add('on'); setTimeout(() => { this.probeEnde(false); document.getElementById('fade').classList.remove('on'); }, 600); }
    }
    probeEnde(gelandet) {
        const G = this.G, st = G.state, F = G.flight, q = this.probe; if (!q) return; if (G.bord.an) G.bord.verlassen(); G.walbord.einholen(); const c = st.cargo; let v = 0; if (c.n) v = F.sell(true) || 0; if (c.n) { c.n = 0; c.value = 0; }
        this.probe = null; st.cargo = q.cargo; if (q.fuel == null) delete st.shipFuel[q.id]; else st.shipFuel[q.id] = q.fuel; F.landung = null; F.holder.visible = false; F.cone.visible = false; G.wrecks.beam(false); const s = this.schiffe[q.arm]; s.g.visible = true; st.stat.probeflug = (st.stat.probeflug || 0) + 1; { const L = st.probiert || (st.probiert = []); if (!L.includes(q.id)) L.push(q.id); } this.betreten(...this.amSchiff(s)); this.blickAuf(s); G.tools.select(st.tool);
        G.ui.radio(gelandet ? `Sauber gelandet! Und? ${v ? `Deine ${fmt(v)} ★ vom Sammeln darfst du behalten.` : this.texte.probeEnde}` : 'Zeit ist um, ich hab dich per Fernsteuerung reingeholt. Na, wie war’s?', this.wer); G.save();
    }
    // ---------- Boden und Hindernisse zum Laufen ----------
    // Lage in der Welt ab M → Rahmen des Modells
    imModell(x, z) { const s = Math.sin(this.drehung || 0), c = Math.cos(this.drehung || 0); return [x * c - z * s, x * s + z * c]; }
    boden(x, z) { if (this.an) { const b = this.G.bord.hoeheAussen(x, z); if (b != null && b <= this.pos.y + STUFE) return b; } return this.deck(x, z) ? 0 : null; }
    // Passt Astro an die Stelle (x, z)?
    frei(x, z) {
        const B = this.G.bord; if (this.an) { if (B.sperrt(x, z)) return false; if (this.pos.y > 0.15 && B.hoeheAussen(x, z) != null) return true; }
        const K = laufkarte(this.kennung); if ((K && K.zu(...this.imModell(x, z))) || this.imWeg(x, z)) return false; return !Object.values(this.schiffe).some(s => s.g.visible && this.imSchiff(s, x, z));
    }
    imSchiff(s, x, z) { const p = s.g.position, k = amSchiffZu(s.id, p.x, p.z, s.gier, x, z); if (k !== null) return k; const dx = x - p.x, dz = z - p.z, a = Math.sin(s.gier), c = Math.cos(s.gier); return Math.abs(dx * c - dz * a) < s.breite + RADIUS && Math.abs(dx * a + dz * c) < s.laenge / 2 + RADIUS; }
    imWeg() { return false; }
    // Steckt Astro in etwas (ein Schiff ist gelandet, die Rampe fährt aus), gleitet er zur nächsten freien Stelle. Durch Wände kommt er so nicht: Laufen zählt solange nicht
    hinaus(dt) { const p = freierPlatz((x, z) => this.frei(x, z) && this.boden(x, z) != null, this.pos.x, this.pos.z, dt * 5); if (p) { [this.pos.x, this.pos.z] = p; this.vel.x = this.vel.z = 0; } }
    // ---------- Jedes Bild auf der Station ----------
    update(dt) {
        const G = this.G, P = G.player, k = P.keys, I = G.interior; if (G.bord.an) { P.pos.copy(G.camera.position); G.bord.update(dt); return; }
        P.look(); const steht = G.bedienung.ansicht, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), schnell = k.has('ShiftLeft') || k.has('ShiftRight'), sp = steht ? 0 : schnell ? 7.2 : 4.0, s = Math.sin(P.yaw), c = Math.cos(P.yaw);
        let wx = -s * f + c * r, wz = -c * f - s * r; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; } const a = 1 - Math.exp(-dt * 10); this.vel.x += (wx * sp - this.vel.x) * a; this.vel.z += (wz * sp - this.vel.z) * a;
        const g0 = this.boden(this.pos.x, this.pos.z), steht_ = g0 != null && this.pos.y <= g0 + 0.02; if (steht_ && k.has('Space') && !steht && !this.sprung) { this.vy = 4.2; this.sprung = true; G.sound.noise(0.06, 500, 0.05); } if (!k.has('Space')) this.sprung = false;
        const n = Math.max(1, Math.ceil(this.vel.length() * dt / 0.12)), h = dt / n; if (!this.frei(this.pos.x, this.pos.z)) this.hinaus(dt);
        for (let i = 0; i < n; i++) {
            const ax = this.pos.x, az = this.pos.z, nx = ax + this.vel.x * h, nz = az + this.vel.z * h; if (this.frei(nx, nz)) { this.pos.x = nx; this.pos.z = nz; } else if (this.frei(nx, az)) this.pos.x = nx; else if (this.frei(ax, nz)) this.pos.z = nz;
            else if (wl > 0.5) for (const o of [0.6, -0.6, 1.1, -1.1]) { const qx = wx * Math.cos(o) - wz * Math.sin(o), qz = wx * Math.sin(o) + wz * Math.cos(o); if (this.frei(ax + qx * sp * h, az + qz * sp * h)) { this.pos.x = ax + qx * sp * h * 0.6; this.pos.z = az + qz * sp * h * 0.6; break; } }   // schräg an Kanten vorbei
            this.vy -= this.schwere * h; let y = this.pos.y + this.vy * h; const g = this.boden(this.pos.x, this.pos.z);
            if (g != null && y <= g + 1e-3) { if (this.vy < -3.4) G.sound.noise(0.09, 260, 0.12); this.stufe = Math.max(-0.5, Math.min(0.5, this.stufe + this.pos.y - g)); if (Math.abs(this.pos.y - g) > 0.6) this.stufe = 0; y = g; this.vy = 0; } else if (g != null && this.vy <= 0 && y - g < 0.35 && !k.has('Space')) { this.stufe += y - g; y = g; this.vy = 0; } this.pos.y = y; }
        if (this.pos.y < this.unten) { this.schweben(); return; }
        this.stufe *= Math.exp(-dt * 11); const geht = Math.hypot(this.vel.x, this.vel.z) > 0.5 && this.vy === 0; this.bob += dt * (geht ? (schnell ? 11 : 8) : 0); if (geht && Math.floor(this.bob / Math.PI) !== this.schritt) { this.schritt = Math.floor(this.bob / Math.PI); G.sound.noise(0.05, (this.drin ? 700 : 420) + Math.random() * 220, 0.045); }
        this.kamera(dt); I.draussen = this.drin ? null : { pad: this.pad }; const B = G.bord; this.naehe(); const hb = B.hinweisAussen(); if (hb !== undefined) this.near = hb; I.near = this.near; G.bedienung.update(dt); if (this.an) B.aussen(dt);
    }
    kamera() { const G = this.G, cam = G.camera; cam.position.set(this.pos.x, this.pos.y + AUGE + this.stufe + (G.settings.bob ? Math.sin(this.bob) * 0.035 : 0), this.pos.z).add(this.M); cam.updateMatrixWorld(); G.player.pos.copy(cam.position); cam.getWorldDirection(G.player.dir); }
    naehe() { this.near = null; let best = 1; for (const o of this.orte()) { const d = Math.hypot(this.pos.x - o.x, this.pos.z - o.z) / o.r; if (d < best) { best = d; this.near = o; } } }
    schilder() { const L = this.orte().filter(o => Math.hypot(this.pos.x - o.x, this.pos.z - o.z) < o.r + 0.8).map(o => ({ text: o.label, act: o.act, p: (o.schild ? V(...o.schild) : o.vor ? V(this.pos.x, 0, this.pos.z).setLength(o.vor).setY(o.y) : V(o.x, o.y, o.z)).add(this.M) })); if (this.near && this.near.x === undefined) L.push({ text: this.near.label, act: this.near.act, p: null }); return L; }
}
