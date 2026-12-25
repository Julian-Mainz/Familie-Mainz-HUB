// Astro räumt auf – an Bord: begehbare Schiffe (Teil 6, T6-5). Daten je Schiff in js/daten/schiffsraeume.js.
// Am Pad geht Astro über Rampe und Schleusenkammer hinein, im All steht er vom Pilotensitz auf (B) oder kommt durch die Schleuse.
// Der Innenraum ist Teil der Cockpit-Szene des Schiffs (js/cockpit.js) und wird wie das Cockpit über die Welt gezeichnet: So ist der Pilotenplatz
// immer derselbe, durch die Fenster sieht man die echte Welt, und am Pad, im All und später beim Schiffshändler läuft alles gleich.
// Gelaufen wird in Schiffskoordinaten; matrix() sagt, wo das Schiff gerade steht.
import * as THREE from '../three.module.min.js';
import { BORD } from './daten/schiffsraeume.js';
import { ladeModell } from './kern/asset.js';
import { spielMaterialien, haendlerVon } from './ships.js';
import { eisenMaterialien } from './eisenlook.js';
import { lackieren } from './lack.js';
import { lackVon } from './daten/lack.js';
import { LampenWahl, lampenAus } from './kern/oberflaeche.js';
import { INNEN_DREHUNG } from './station.js';

const NULL = new THREE.Vector3(), AUGE = 1.62, AUGE_DRAUSSEN = 1.65, RADIUS = 0.3, STUFE = 0.45, HALB = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const GLUT = { leucht_tuerkis: 1.35, leucht_bernstein: 1.6, leucht_anzeige: 1.1, leucht_kern: 1.2 };                                                // Leuchtlinien so hell, dass die Farbe erhalten bleibt
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const weich = k => k * k * (3 - 2 * k), imFeld = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

export class Bord {
    constructor(G) {
        this.G = G; this.an = false; this.imAll = false; this.id = null; this.innen = {}; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.near = null; this.bob = 0; this.step = 0; this.licht = 0; this.blende = 0;
        this.cam = new THREE.PerspectiveCamera(75, 1, 0.04, 90); this.auf = 0; this.aufWill = 0; this.warten = false;
        G.interior.hoehen.push({ etage: 0, alle: true, f: (x, z) => this.hoeheAussen(x, z) });      // Rampe und Kammer des geparkten Schiffs
    }
    get D() { return BORD[this.id]; }
    static hat(id) { return !!BORD[id]; }
    // ---------- Innenraum laden und in die Cockpit-Szene hängen ----------
    laden(id) {
        const D = BORD[id]; if (!D) return Promise.resolve(null);
        return this.innen[id] = this.innen[id] || ladeModell(D.datei).then(m => { if (!m) return null; return this.bauen(id, D, m); });
    }
    bauen(id, D, m) {
        const G = this.G; spielMaterialien(m, id, true); const lampen = lampenAus(m), wahl = lampen.length ? new LampenWahl(lampen, G.settings.quality === 'low' ? 3 : 8) : null; if (haendlerVon(id) === 'eisenhart') eisenMaterialien(m, { kachel: 1, licht: wahl && wahl.licht });
        const env = G.interior.scene.environment, g = new THREE.Group(), stat = new THREE.Group(); g.name = 'bord-' + id; g.add(stat); stat.add(m);
        m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; const mt = o.material; if (mt.envMapIntensity !== undefined && !mt.name.startsWith('leucht')) { mt.envMapIntensity = 0.6; if (env) mt.envMap = env; if (mt.clearcoat) mt.clearcoat = 0.2; }
            if (GLUT[mt.name]) mt.emissiveIntensity = GLUT[mt.name]; if (mt.name === 'leucht_tuerkis') mt.emissive.setHex(0x14c8b4); });
        const R = { g, tueren: [], stufen: [] };
        // Die Leuchten an der Decke sind echte Lampen: Glanzlichter und Schatten in Fugen, Naht und Lack. Das weiche Licht im Raum steckt weiter in den Eckfarben
        const flaechen = new Set(); m.traverse(o => { if (o.isMesh && o.material.isFlaeche) flaechen.add(o.material); });
        if (wahl) { R.lampen = wahl; flaechen.forEach(mt => { mt.lampen = R.lampen.licht; mt.needsUpdate = true; }); }
        for (const t of D.tueren) { const h = new THREE.Group(); h.position.set(...t.pos); h.rotation.y = t.dreh; g.add(h); const F = ['A', 'B'].map((k, i) => { const o = m.getObjectByName(`TUER_${t.name}_${k}`); if (o) { h.add(o); o.userData.weg = (i ? 1 : -1) * (t.breite / 2 - 0.03); } return o; }); R.tueren.push({ t, F, auf: 0 }); }
        // Schrottwürfel: zwei Formen, als Instanzen; gezeigt werden so viele, wie der Laderaum voll ist
        R.wuerfel = []; if (D.wuerfel) for (const i of [0, 1]) { const o = m.getObjectByName('WUERFEL_' + i); if (!o) continue; o.removeFromParent(); const plaetze = D.wuerfel.map((p, k) => [p, k]).filter(([, k]) => (k + (k >> 2)) % 2 === i);
            o.traverse(q => { if (!q.isMesh) return; const im = new THREE.InstancedMesh(q.geometry, q.material, plaetze.length); im.frustumCulled = false; plaetze.forEach(([p, k], n) => im.setMatrixAt(n, _m.compose(_v.set(...p), _q.setFromAxisAngle(_s.set(0, 1, 0), D.wuerfelFest ? 0 : (k * 7 % 4) * Math.PI / 2 + ((k * 13) % 7 - 3) * 0.012), _s.set(1, 1, 1)))); im.instanceMatrix.needsUpdate = true; im.count = 0; g.add(im); R.wuerfel.push({ im, nr: plaetze.map(([, k]) => k) }); }); }
        R.decks = D.decks ? D.decks.map(k => ({ o: m.getObjectByName(k.objekt), sicht: k.sicht })).filter(k => k.o) : [];         // große Schiffe: nur das Deck zeichnen, das man sehen kann
        // Schiffskoordinaten → Cockpit-Rahmen (Auge im Ursprung, Bug nach −z)
        g.rotation.y = Math.PI; g.position.set(...D.auge).multiplyScalar(-1).applyQuaternion(HALB); g.visible = false; R.schirmPlatz = D.schirme; g.updateMatrixWorld(true); if (R.lampen) R.lampen.alle.forEach(l => l.p.applyMatrix4(g.matrix)); return R;
    }
    // in die (evtl. neu gebaute) Cockpit-Szene einhängen, Bildschirme mit den Bildern des Cockpits
    einhaengen(R) {
        const ck = this.G.flight.ck; if (!ck || R.g.parent === ck.scene) return; ck.scene.add(R.g); (R.schirme || []).forEach(o => o.removeFromParent()); R.schirme = [];
        for (const [name, pos, dreh, p, [w, h], neig] of R.schirmPlatz) { const t = ck.schirme[name]; if (!t) continue; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); o.rotation.set(neig, dreh, 0, 'YXZ'); o.position.set(...p).applyAxisAngle(_v.set(0, 1, 0), dreh).add(_s.set(...pos)); R.g.add(o); R.schirme.push(o); }
        ck.scene.traverse(o => { if (o.isHemisphereLight) ck.himmel = o; else if (o.isMesh && o.material.name === 'innen') o.material.color.setHex(0x12161b); });   // Fußraum des Cockpits dunkel: Man sieht ihn jetzt von hinten
    }
    // ---------- Wo steht das Schiff? ----------
    // Modell (Rahmen der Werkstatt) des geparkten oder des fliegenden Schiffs; null, solange die Datei noch lädt
    modell(quelle) { if (!quelle) return null; if (quelle.userData.bordModell && quelle.userData.bordQuelle === quelle.userData.quelle) return quelle.userData.bordModell; const l = quelle.getObjectByName('LUKE'); if (!l) return null; quelle.userData.bordQuelle = quelle.userData.quelle; return (quelle.userData.bordModell = l.parent); }
    // Wo man zu Fuß an ein Schiff kommt: am Pad von Depot-01 (Schiff des Spielers) oder auf einer Station in der Außenwelt (js/ort.js, auf der Werft auch Ausstellungsschiffe)
    get ort() { return this.G.ort; }
    get parkId() { const W = this.ort; if (!W) return this.G.state.shipSel; const s = W.schiffNah(); return s ? s.id : null; }
    get fuss() { return this.ort ? this.ort.pos : this.G.interior.pos; }
    get hoch() { return this.ort ? 0.05 : 0.13; }
    // Ausstellungsschiff, das Astro nicht gehört
    get fremd() { const W = this.ort; return !!W && !this.imAll && W.schiffNah() !== W.schiffe[0]; }
    geparkt() { const st = this.G.state, I = this.G.interior; if (this.ort) { const s = this.ort.schiffNah(); return s ? this.modell(s.huelle) : null; } return st && st.shipAt === 'hangar' && st.shipPad && BORD[st.shipSel] && !I.lift ? this.modell(I.hangarShip.children[0]) : null; }
    matrix() { const m = this.imAll ? this.modell(this.G.flight.model) : this.geparkt(); if (!m) return this.letzte || new THREE.Matrix4(); m.updateWorldMatrix(true, false); return (this.letzte = m.matrixWorld); }
    welt(p, m = this.matrix()) { return new THREE.Vector3(...p).applyMatrix4(m); }
    // ---------- Einstieg am Pad: Klappe, Rampe, Kammer ----------
    lokal(x, z) { const m = this.geparkt(); if (!m) return null; if (this._von !== m) { m.updateWorldMatrix(true, false); this._inv = m.matrixWorld.clone().invert(); this._von = m; } const o = this.ort ? this.ort.group.position : NULL, p = _v.set(x + o.x, o.y, z + o.z).applyMatrix4(this._inv); return p; }
    // Steht Astro gerade in der Kammer? Dann seine Lage in Schiffskoordinaten
    inKammer() { const f = this.fuss, p = this.lokal(f.x, f.z); if (!p) return null; const K = BORD[this.parkId].kammer; return f.y > K.y - 0.4 && imFeld([K.r[0] - 0.05, K.r[1], K.r[2], K.r[3]], p.x, p.z) ? { x: p.x, z: p.z } : null; }
    // Der Boden der Kammer trägt, solange Astro darin steht, auch wenn die Klappe schon fast zu ist
    hoeheAussen(x, z) {
        const drin = this.inKammer(), p = this.lokal(x, z); if (!p) return null; const D = BORD[this.parkId], K = D.kammer, R = D.rampe, hoch = this.hoch;
        if ((this.auf > 0.6 || drin) && imFeld([K.r[0] - 0.05, K.r[1], K.r[2], K.r[3]], p.x, p.z)) return K.y + hoch;
        if (this.auf > 0.95 && imFeld(R.r, p.x, p.z)) { const t = (R.r[2] - p.x) / (R.r[2] - R.r[0]); return Math.max(0, (R.oben + hoch) * (1 - Math.max(0, t - 0.02) / 0.98)); }
        return null;
    }
    // Kammer nur bei offener Klappe betreten; solange sich die Klappe bewegt, bleibt man drin (hinaus erst, wenn die Rampe liegt). Der Platz, an dem man
    // steht, ist immer frei. Neben der ausgefahrenen Rampe ist sie eine Wand, sobald sie höher als eine Stufe und niedriger als Astros Kopf ist
    sperrt(x, z) { const a = this.inKammer(), p = this.lokal(x, z); if (!p) return false; const D = BORD[this.parkId], K = D.kammer.r; if (!a && this.rampeImWeg(D, p)) return true; if (a) return ((this.rein || this.auf <= 0.95) && p.x < Math.min(this.rein ? D.kammer.drin + 0.1 : K[0] + 0.3, a.x - 1e-4)) || p.x > Math.max(K[2] - 0.3, a.x + 1e-4) || (p.x > K[0] && (p.z < Math.min(K[1] + 0.3, a.z - 1e-4) || p.z > Math.max(K[3] - 0.3, a.z + 1e-4))); if (p.x < K[0] - 0.4 || p.x > K[2] || p.z < K[1] - 0.1 || p.z > K[3] + 0.1) return false; return this.auf <= 0.95; }
    rampeImWeg(D, p) { const r = D.rampe.r, y = this.fuss.y; if (this.auf <= 0.95 || p.x < r[0] || p.x > r[2] || p.z < r[1] - 0.2 || p.z > r[3] + 0.2) return false; const h = (D.rampe.oben + this.hoch) * (p.x - r[0]) / (r[2] - r[0]); return h > y + 0.55 && h < y + 2.05; }
    // Klappe und Rampe eines Modells auf den Stand auf (0 zu … 1 offen) stellen
    einstiegStellen(m, D, auf) {
        const L = m.getObjectByName('LUKE'), R = m.getObjectByName('RAMPE'), K = m.getObjectByName('KAMMER'), dreh = (o, [x, y], a, dx = 0) => { o.rotation.z = a; o.position.set(x - (x * Math.cos(a) - y * Math.sin(a)) + dx * Math.cos(a), y - (x * Math.sin(a) + y * Math.cos(a)) + dx * Math.sin(a), 0); };
        if (L) dreh(L, D.luke.angel, D.luke.winkel * weich(Math.min(1, auf / 0.55))); if (K) K.visible = auf > 0;
        if (R) { const s = weich(Math.max(0, Math.min(1, (auf - 0.3) / 0.4))), k = weich(Math.max(0, Math.min(1, (auf - 0.7) / 0.3))); R.visible = auf > 0.3; dreh(R, D.rampe.gelenk, D.rampe.winkel * k, -s * D.rampe.laenge); }
    }
    klappe(auf) { if (this.aufWill === (auf ? 1 : 0)) return; this.aufWill = auf ? 1 : 0; const S = this.G.sound; S.hiss && S.hiss(1.4); S.door(); }
    // jedes Bild, solange Astro auf der Station oder am Pad ist
    aussen(dt) {
        const m = this.geparkt(), fuss = this.fuss; if (this._gestelltM && m !== this._gestelltM) { this.einstiegStellen(this._gestelltM, BORD[this._gestelltId], 0); this._gestelltM = null; this.auf = this.aufWill = 0; this.rein = false; this._von = null; } if (!m) { this.auf = this.aufWill = 0; this.rein = false; this._von = null; return; } const id = this.parkId, D = BORD[id]; this.laden(id);
        if (this.auf !== this.aufWill) { this.auf = this.aufWill ? Math.min(1, this.auf + dt / 2.2) : Math.max(0, this.auf - dt / 1.8); } if (this._gestellt !== this.auf || this._gestelltM !== m) { this.einstiegStellen(m, D, this.auf); this._gestellt = this.auf; this._gestelltM = m; this._gestelltId = id; }
        const p = this.lokal(fuss.x, fuss.z).clone(), K = D.kammer, drin = fuss.y > K.y - 0.4 && p.x > K.drin && imFeld(K.r, p.x, p.z);
        if (!drin) this.warten = false; if (drin && !this.rein && this.aufWill && !this.warten) { this.rein = true; this.klappe(false); }
        if (this.aufWill && this.auf < 0.95 && !drin) this.rampeRaeumen(dt, D, p);
        if (this.rein && this.auf <= 0) { this.rein = false; const F = this.ort || this.G.interior, auge = fuss.y - this.hoch + AUGE_DRAUSSEN + (F.stufe || 0); this.anBord(id, p.x, p.z, false); this.bob = F.bob; this.stufe = Math.max(-0.5, Math.min(0.5, auge - this.pos.y - AUGE)); this.update(0); return; }   // die Augen bleiben auf gleicher Höhe
        if (this.aufWill && !this.rein && Math.hypot(p.x - D.rampe.fuss[0], p.z - D.rampe.fuss[1]) > 16) this.klappe(false);
    }
    // Steht Astro unter der ausfahrenden Rampe, geht er vor ihr her bis hinter ihr Ende
    rampeRaeumen(dt, D, p) {
        const f = this.fuss, r = D.rampe.r, rest = p.x - (r[0] - 0.35); if (f.y > 0.6 || rest <= 0 || p.x > r[2] + 0.3 || p.z < r[1] - 0.3 || p.z > r[3] + 0.3) return;
        const weg = Math.min(rest, dt * Math.max(1, rest / Math.max(0.1, (0.9 - this.auf) * 2.2))), d = _s.set(-weg, 0, 0).transformDirection(this.matrix()).multiplyScalar(weg); f.x += d.x; f.z += d.z;
    }
    // Hinweis am geparkten Schiff: an der Rampe statt „einsteigen und starten“. undefined = nicht zuständig
    hinweisAussen() {
        const m = this.geparkt(); if (!m) return undefined; if (this.rein) return null; const I = { pos: this.fuss }, D = BORD[this.parkId], p = this.lokal(I.pos.x, I.pos.z), am = Math.hypot(p.x - D.rampe.fuss[0], p.z - D.rampe.fuss[1]) < 3.4 || imFeld(D.rampe.r, p.x, p.z) || imFeld(D.kammer.r, p.x, p.z); if (!am) return undefined;
        if (this.warten) return { label: 'Zurück an Bord', act: () => { this.warten = false; } };
        return this.aufWill ? null : { label: `Luke öffnen – ${this.G.shipDef(this.parkId).name} ${this.fremd ? 'ansehen' : 'betreten'}`, act: () => { this.klappe(true); } };
    }
    // ---------- An Bord gehen und verlassen ----------
    anBord(id, x, z, imAll, blick = null) {
        const G = this.G, F = G.flight, I = G.interior, D = BORD[id]; if (this.an) return; this.laden(id).then(R => { if (R && this.an && this.id === id) { this.einhaengen(R); R.g.visible = true; } });
        // Lack des Schiffs, in das Astro steigt: ein Ausstellungsstück kann anders aussehen als das eigene
        const vor = !imAll && this.ort && this.ort.schiffNah(), lack = vor ? vor.huelle.userData.lack : imAll ? F.lack : lackVon(G.state, id); this.laden(id).then(R => { if (R && lack) lackieren(R.g, id, lack, true); }); F.setShip(id, lack); if (!imAll) F.holder.visible = false; this.id = id; this.imAll = imAll; this.an = true; const m = this.matrix(); m.decompose(_v, _q, _s);
        if (blick != null) { G.player.yaw = blick; G.player.pitch = -0.04; } else { _e.setFromQuaternion(_q, 'YXZ'); G.player.yaw -= _e.y; }
        const y = imFeld(D.kammer.r, x, z) ? D.kammer.y : this.boden(x, z, 99) ?? D.kammer.y; this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.stufe = 0; this.fuellen(true); this.huelleZeigen(D.huelle); if (!imAll) { if (this.ort) this.ort.vel.set(0, 0, 0); else this.steg = { ...I.save() }; I.draussen = null; I.vel.set(0, 0, 0); } this.licht = this.sonneSoll();
        G.inside = true; document.body.classList.add('inside'); G.mouse.l = G.mouse.r = false; G.gfx.bord = true; const st = G.state; st.stat.bord = (st.stat.bord || 0) + 1; if (st.stat.bord === 1) setTimeout(() => G.ui.flash(`An Bord: ${G.shipDef(id).name}`, true), 200); this.update(0);
    }
    huelleZeigen(an) { const s = !this.imAll && this.ort && this.ort.schiffNah(), q = this.imAll ? this.G.flight.holder : s ? s.g : this.G.interior.hangarShip; q.visible = an !== false; const f = q.getObjectByName('FENSTERLICHT'); if (f) f.visible = !this.an; }   // Licht hinter den Scheiben nur von außen
    verlassen() { const R = this.R; if (R) R.g.visible = false; this.an = false; this.huelleZeigen(true); this.near = null; this.G.gfx.bord = false; const ck = this.G.flight.ck; if (ck && ck.himmel && this.himmelAlt) { ck.himmel.color.copy(this.himmelAlt[0]); ck.himmel.groundColor.copy(this.himmelAlt[1]); ck.himmel.intensity = this.himmelAlt[2]; ck.sun.intensity = this.himmelAlt[3]; this.himmelAlt = null; } this.G._vm = null; }
    get R() { return this._R && this._Rid === this.id ? this._R : (this.innen[this.id] && this.innen[this.id].then(r => { this._R = r; this._Rid = this.id; }), null); }
    // im Flug vom Sitz aufstehen: das Schiff hält die Position
    aufstehen() {
        const G = this.G, F = G.flight, id = F.id; if (G.probe) { G.ui.flash('Beim Probeflug bleibst du am Steuer'); return false; } if (this.an || !G.flying || !BORD[id] || F.landung || !this.modell(F.model)) return false; if (!this.innen[id]) this.laden(id);
        F.reiseEnde(); G.flying = false; document.body.classList.remove('flying'); F.cone.visible = false; G.wrecks.beam(false); G.player.vel.set(0, 0, 0); F.holder.position.copy(G.player.pos); F.holder.updateMatrixWorld(true); this.leise(); G.sound.tone(420, 0.14, 'sine', 0.08, 0.8, 0.2);
        const S = BORD[id].sitz; this.anBord(id, S.pos[0], S.pos[1], true, S.blick); G.save(); return true;
    }
    leise() { const S = this.G.sound, stumm = { g: { gain: { setTargetAtTime() {} } } }; S.level(S.jet || stumm, 0); S.level(S.vac || stumm, 0); }
    // nach der Landung steht Astro auf der Brücke
    nachLandung(id) { if (!BORD[id] || !this.geparkt() || !this.innen[id]) return false; const S = BORD[id].sitz, I = this.G.interior; this.G.inside = true; if (!this.ort) { I.betreten(...this.stegEnde()); this.G.gfx.setInside(I.scene); } this.anBord(id, S.pos[0], S.pos[1], false, S.blick); return true; }
    stegEnde() { return this.G.stegEnde(this.G.state.shipPad); }
    TUN = {
        sitz: { text: () => this.imAll ? 'Platz nehmen und weiterfliegen' : this.fremd ? this.ort.fremd(this.id) ? 'Probeflug starten (3 Minuten)' : null : 'Platz nehmen und starten', f: () => this.hinsetzen() },
        direkt: { text: () => this.imAll ? null : this.G.amBoden ? 'Direkt auf den Boden aussteigen' : this.ort ? 'Direkt aufs Deck aussteigen' : 'Direkt aufs Pad aussteigen', f: () => this.aufsPad() },
        koje: { text: () => this.fremd ? null : 'Kurz ausruhen und speichern', f: () => { this.blende = 1; this.G.sound.tone(180, 0.9, 'sine', 0.06, 0.7, 0.4); const st = this.G.state; st.dosis = Math.max(0, (st.dosis || 0) - 0.25); setTimeout(() => { this.G.save(); this.G.ui.flash('Ausgeruht – Spielstand gesichert', true); }, 700); } },
        kaffee: { text: () => 'Kaffee machen', f: () => { const S = this.G.sound; S.noise(1.6, 900, 0.05, 'bandpass'); setTimeout(() => S.tone(1320, 0.12, 'sine', 0.06, 1, 0.2), 1600); setTimeout(() => this.G.ui.flash('Frischer Kaffee. Schmeckt nach Weltraum.', true), 1700); } },
        anzug: { text: () => { const st = this.G.state; return (st.o2 ?? 1) > 0.995 && this.G.akkuAnteil() > 0.995 ? 'Anzug ist voll geladen' : 'Anzug laden: Sauerstoff und Akku'; }, f: () => { const G = this.G; G.state.o2 = 1; G.laden(G.akkuMax(), true); G.sound.hiss && G.sound.hiss(0.8); G.ui.flash('Anzug voll: Sauerstoff und Akku', true); } },
        // Wal: Recycler im Laderaum und Leitstand der vier Drohnen (js/walbord.js)
        recycler: { text: () => this.fremd ? null : this.G.walbord.recyceln ? 'Recycler abschalten' : 'Recycler einschalten: verkauft die Ladung (10 % Gebühr)', f: () => this.G.walbord.recyclerTaste() },
        drohnen: { text: () => !this.imAll ? null : this.G.walbord.los ? 'Drohnen zurückrufen' : 'Vier Drohnen losschicken', f: () => this.G.walbord.drohnenTaste() },
        luke: { text: () => this.imAll ? 'Aussteigen ins All' : 'Luke öffnen', f: () => this.imAll ? this.G.flight.darfRaus() && this.insAll() : this.hinaus() },
    };
    hinsetzen() {
        const G = this.G, F = G.flight, st = G.state, W = this.imAll ? null : this.ort; if (!this.imAll && !W && st.betrieb && st.betrieb.reise) { G.ui.flash('Start gesperrt – die Station ist auf Reise'); G.sound.deny(); return; }
        const imAll = this.imAll, D = this.D; if (D.blende) { const e = document.getElementById('fade'); e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 260); } const fremd = this.fremd, id = this.id; this.verlassen(); if (W) { this.auf = this.aufWill = 0; F.view = 'cockpit'; F.camInit = false; if (fremd) W.probeStart(id); else W.starten(); return; } G.inside = false; document.body.classList.remove('inside'); F.view = 'cockpit'; F.camInit = false; if (imAll) { G.player.pos.copy(F.holder.position); G.player.vel.set(0, 0, 0); F.board(); G.sound.tone(520, 0.12, 'sine', 0.1, 1.5, 0.2); G.save(); } else { this.auf = this.aufWill = 0; G.einsteigen(); }
    }
    // Schleuse am Pad: Klappe auf, Astro steht wieder in der Station-Welt in der Kammer
    hinaus() {
        const G = this.G, W = this.ort, I = W || G.interior, p = this.welt([this.pos.x, 0, this.pos.z]); if (W) p.sub(W.group.position); _v.set(0, 0, 0); this.matrix().decompose(_s, _q, _v); _e.setFromQuaternion(_q, 'YXZ'); this.verlassen(); G.player.yaw += _e.y;
        const alt = this._gestelltM; if (alt && alt !== this.geparkt()) { this.einstiegStellen(alt, BORD[this._gestelltId], 0); this._gestelltM = null; this.aufWill = 0; this._von = null; }   // zuletzt stand hier ein anderes Schiff: Dessen Klappe gilt nicht mehr, sonst ginge die neue sofort wieder zu
        this.auf = 0; this.rein = false; this.klappe(true); this.auf = 0.62; I.etage = 0; I.pos.set(p.x, this.D.kammer.y + this.hoch, p.z); I.vel.set(0, 0, 0); I.vy = 0; I.onGround = true; I.bob = this.bob; I.stufe = AUGE + (this.stufe || 0) - AUGE_DRAUSSEN; this.warten = true;
    }
    aufsPad() { if (this.ort) { const W = this.ort, s = W.schiffNah(); this.verlassen(); const [a, b] = W.amSchiff(s); W.pos.set(a, 0, b); W.vel.set(0, 0, 0); W.blickAuf(s); this.G.sound.door(); W.eigenesZurueck(); this.G.save(); return; } const G = this.G, I = G.interior, [x, z] = this.stegEnde(); this.verlassen(); I.betreten(x, z); const m = I.schiffMitte; if (m) G.player.yaw = Math.atan2(-(m.x - x), -(m.z - z)); G.player.pitch = 0; G.sound.door(); G.save(); }
    insAll() {
        const G = this.G, F = G.flight, D = this.D, p = this.welt(D.draussen), n = this.welt(D.draussen).sub(this.welt([0, D.draussen[1], D.draussen[2]])).normalize(); this.verlassen(); G.inside = false; document.body.classList.remove('inside'); F.exitEVA();
        G.player.pos.copy(p); G.player.vel.copy(n).multiplyScalar(1.2); G.player.yaw = Math.atan2(-n.x, -n.z); G.player.pitch = Math.asin(Math.max(-1, Math.min(1, n.y))); G.camera.position.copy(p); G.sound.hiss && G.sound.hiss(1); G.save();
    }
    // aus dem All: nah an der Luke geht es in die Schleuse statt direkt auf den Sitz
    lukeNah() { const F = this.G.flight, D = BORD[F.id], m = D && F.canEnter() && this.modell(F.model); if (!m) return false; m.updateWorldMatrix(true, false); return this.welt(D.draussen, m.matrixWorld).distanceTo(this.G.player.pos) < 4.5; }
    vonDraussen() { if (!this.lukeNah()) return false; const G = this.G, id = G.flight.id, K = BORD[id].kammer; G.player.vel.set(0, 0, 0); G.player.pos.copy(G.flight.holder.position); G.sound.hiss && G.sound.hiss(1.2); this.anBord(id, K.mitte[0], K.mitte[1], true, -Math.PI / 2); G.save(); return true; }
    // ---------- Laufen ----------
    boden(x, z, y = this.pos.y) { let g = null; for (const B of this.D.boeden) { const r = B.r; if (!imFeld(r, x, z)) continue; const h = Array.isArray(B.y) ? B.y[0] + (B.y[1] - B.y[0]) * (z - r[1]) / (r[3] - r[1]) : B.y; if (h <= y + STUFE && (g == null || h > g)) g = h; } return g; }
    frei(x, z) {
        const y = this.pos.y; for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4, r = i < 8 ? RADIUS : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, g = this.boden(px, pz); if (g == null || g < y - STUFE - 0.1) return false; for (const f of this.D.fest) if (y >= f[4] - 0.2 && y < f[5] && imFeld(f, px, pz)) return false; }
        const R = this.R; if (R) for (const T of R.tueren) if (T.auf < 0.6) { const t = T.t, dx = x - t.pos[0], dz = z - t.pos[2], quer = Math.abs(Math.cos(t.dreh)) > 0.5 ? dz : dx, laengs = Math.abs(Math.cos(t.dreh)) > 0.5 ? dx : dz; if (Math.abs(quer) < 0.34 && Math.abs(laengs) < t.breite / 2 + 0.2 && Math.abs(y - t.pos[1]) < 1) return false; }
        return true;
    }
    raum() { const z = this.pos.z; return this.D.raeume.find(r => z >= r.z[0] && z < r.z[1] && (!r.y || Math.abs(this.pos.y - r.y) < 2)) || this.D.raeume[0]; }
    sonneSoll() { return this.raum().sonne || 0; }
    fuellen(sofort) { const G = this.G, R = this.R, voll = Math.min(1, (this.fremd ? this.D.wuerfelVoll ? 1e9 : 0 : G.flight.belegt) / Math.max(1, G.flight.cap || 1)), key = Math.ceil(voll * (this.D.wuerfel || []).length); if (!R || (!sofort && this._voll === key)) return; this._voll = key; for (const w of R.wuerfel) w.im.count = w.nr.filter(k => k < key).length; }
    update(dt) {
        const G = this.G, P = G.player, k = P.keys, cam = G.camera, D = this.D, bedient = G.bedienung.ansicht; P.look();
        const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), schnell = k.has('ShiftLeft') || k.has('ShiftRight'), sp = (schnell ? 5.6 : 3.4) * (bedient || this.blende > 0.3 ? 0 : 1);
        const s = Math.sin(P.yaw), c = Math.cos(P.yaw); let wx = -s * f + c * r, wz = -c * f - s * r; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
        const a = 1 - Math.exp(-dt * 10); this.vel.x += (wx * sp - this.vel.x) * a; this.vel.z += (wz * sp - this.vel.z) * a;
        const n = Math.max(1, Math.ceil(this.vel.length() * dt / 0.12)), h = dt / n; for (let i = 0; i < n; i++) { const nx = this.pos.x + this.vel.x * h, nz = this.pos.z + this.vel.z * h, vx = this.pos.x, vz = this.pos.z;
            if (this.frei(nx, this.pos.z)) this.pos.x = nx; if (this.frei(this.pos.x, nz)) this.pos.z = nz;
            // an Kanten und Türrahmen seitlich vorbeigleiten
            if (this.pos.x === vx && this.pos.z === vz && wl > 0.5) for (const o of [0.15, -0.15, 0.3, -0.3]) { const gx = Math.abs(wz) > Math.abs(wx) ? o : 0, gz = gx ? 0 : o; if (this.frei(vx + gx, vz + gz) && this.frei(vx + gx + (gx ? 0 : Math.sign(wx) * 0.1), vz + gz + (gx ? Math.sign(wz) * 0.1 : 0))) { const q = Math.sign(o) * Math.min(Math.abs(o), 1.8 * h); if (this.frei(vx + (gx ? q : 0), vz + (gx ? 0 : q))) { this.pos.x += gx ? q : 0; this.pos.z += gx ? 0 : q; } break; } }
            const g = this.boden(this.pos.x, this.pos.z); if (g != null) { this.stufe = Math.max(-0.5, Math.min(0.5, (this.stufe || 0) + this.pos.y - g)); this.pos.y = g; } }
        this.stufe = (this.stufe || 0) * Math.exp(-dt * 11); const geht = Math.hypot(this.vel.x, this.vel.z) > 0.5; this.bob += dt * (geht ? (schnell ? 11 : 8) : 0); if (geht && Math.floor(this.bob / Math.PI) !== this.step) { this.step = Math.floor(this.bob / Math.PI); G.sound.noise(0.05, 700 + Math.random() * 250, 0.045); }
        // Kamera: in Schiffskoordinaten, dann in die Welt (Blick durch die Fenster) und in den Cockpit-Rahmen (Innenraum)
        const auge = _s.set(this.pos.x, this.pos.y + AUGE + this.stufe + (G.settings.bob ? Math.sin(this.bob) * 0.03 : 0), this.pos.z), qs = cam.quaternion.clone(), m = this.matrix(), B = this.cam;
        B.position.copy(auge).sub(_v.set(...D.auge)).applyQuaternion(HALB); B.quaternion.copy(HALB).multiply(qs); if (B.fov !== cam.fov || B.aspect !== cam.aspect) { B.fov = cam.fov; B.aspect = cam.aspect; B.updateProjectionMatrix(); } const wq = new THREE.Quaternion(), wp = auge.clone().applyMatrix4(m); m.decompose(new THREE.Vector3(), wq, new THREE.Vector3()); cam.position.copy(wp); cam.quaternion.copy(wq).multiply(qs); cam.updateMatrixWorld(); cam.getWorldDirection(P.dir);
        // Türen öffnen, wenn man davorsteht
        const R = this.R; if (R) { this.einhaengen(R); if (!R.g.visible) R.g.visible = true; for (const k of R.decks) k.o.visible = k.sicht(this.pos.y, this.pos.z); this.fuellen(); for (const T of R.tueren) { const t = T.t, soll = Math.hypot(this.pos.x - t.pos[0], this.pos.z - t.pos[2]) < t.r && Math.abs(this.pos.y - t.pos[1]) < 1.2 ? 1 : 0; if (soll !== T.soll) { if (T.soll !== undefined) G.sound.noise(0.35, 520, 0.09, 'lowpass', 2); T.soll = soll; } T.auf += Math.max(-dt / 0.35, Math.min(dt / 0.35, soll - T.auf)); T.F.forEach(o => { if (o) o.position.x = o.userData.weg * weich(T.auf); }); } }
        if (R && R.lampen) R.lampen.waehle(B.position, 2); this.beleuchten(dt, wq); G.flight.drawDash(false);
        // Was ist in der Nähe?
        this.near = null; let best = 1e9; for (const p of D.punkte) { const T = this.TUN[p.tun], d = Math.hypot(this.pos.x - p.pos[0], this.pos.z - p.pos[1]); if (d > p.r || d / p.r > best || Math.abs(this.pos.y - p.y) > 1) continue; const text = T.text(); if (!text) continue; best = d / p.r; this.near = { label: text, act: T.f, p }; }
        if (this.blende > 0) { this.blende = Math.max(0, this.blende - dt / 1.4); const e = document.getElementById('fade'); if (e) e.classList.toggle('on', this.blende > 0.35); }
        G.interior.near = this.near; G.bedienung.update(dt);
    }
    // Licht der Cockpit-Szene für den Rundgang: neutrale Grundhelligkeit (die Räume haben ihr Licht in den Eckfarben), Sonne nur dort, wo Fenster sind
    beleuchten(dt, wq) {
        const ck = this.G.flight.ck; if (!ck || !ck.himmel) return; if (!this.himmelAlt) this.himmelAlt = [ck.himmel.color.clone(), ck.himmel.groundColor.clone(), ck.himmel.intensity, ck.sun.intensity];
        this.licht += (this.sonneSoll() - this.licht) * Math.min(1, dt * 3); ck.himmel.color.setHex(0xe6e9ee); ck.himmel.groundColor.setHex(0xb4b7bc); ck.himmel.intensity = this.R && this.R.lampen ? 2.9 : 3.0; ck.sun.intensity = 1.2 * this.licht;
        const d = _v.copy(this.G.gfx.planet.sonne); if (!this.imAll && !this.ort) d.applyQuaternion(_q.copy(INNEN_DREHUNG).invert()); d.applyQuaternion(_q.copy(wq).invert()).applyQuaternion(HALB); ck.sun.position.copy(d).multiplyScalar(5);
    }
    // Schilder zum Anklicken (F halten): alle Punkte in Reichweite, in der Welt der Kamera
    schilder() { const m = this.matrix(); return this.D.punkte.filter(p => Math.hypot(this.pos.x - p.pos[0], this.pos.z - p.pos[1]) < p.r + 0.8 && Math.abs(this.pos.y - p.y) < 1).map(p => ({ text: this.TUN[p.tun].text(), act: this.TUN[p.tun].f, p: this.welt([p.pos[0], p.y + 1.3, p.pos[1]], m) })).filter(c => c.text); }
    // Spielstand: am Pad steht Astro nach dem Laden am Ende des Stegs, im All sitzt er wieder am Steuer (main.js)
    save() { const [x, z] = this.stegEnde(); return { ...(this.steg || {}), x, z, y: 0, yaw: this.G.player.yaw }; }
}
