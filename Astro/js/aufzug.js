// Astro räumt auf – der Aufzug (Teil 7): je Deck eine Kabine und eine Schiebetür, alle Kabinen sehen gleich aus.
// Die Ruftaste neben der Tür holt die Kabine. Drinnen wählt man das Deck auf der Tafel (anklicken oder Tasten 1 bis 5, siehe js/bedienung.js): Tür zu, Fahrt, dabei wechselt Astro unbemerkt
// in die Kabine des anderen Decks (gleiche Stelle, gleiche Blickrichtung zur Tür), Tür auf. Es muss also kein durchgehender Schacht durch die Station gehen.
// T7-4: Ist die Tür zu, gehen die Rollläden hoch und man fährt mit Aussicht außen am Turm entlang (panorama.js). Vor dem Halt schließen sie wieder.
import * as THREE from '../three.module.min.js';
import { AUFZUG, ETAGEN, TUEREN } from './daten/raeume.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { sammler } from './depot.js';
import { Tafel, rufTafel, gehaeuse } from './tafeln.js';
import { kabinenMatrix } from './panorama.js';

const RICHTUNG = { z0: [0, -1], z1: [0, 1], x0: [-1, 0], x1: [1, 0] };   // Seite der Tür → Richtung aus der Kabine hinaus
const TUER_ZEIT = 0.7, ZU = 0.85, ROLLO = 0.42, FENSTER = [1.04, 2.74];                                        // Sekunden je Türbewegung; ab ZU ist die Öffnung frei
const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
const kasten = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, x: c.getContext('2d') }; };
const schirm = t => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.15, roughness: 1, metalness: 0, envMapIntensity: 0 });

export class Aufzug {
    constructor(I) {
        this.I = I; this.fahrt = null; this.ruck = 0; this.kabinen = []; this.tafeln = []; this.deckJetzt = 0; this.deckZiel = null;
        // gemeinsame Anzeigen: Decktafel an der Rückwand, Laufschrift über der Tür (alle Kabinen teilen sie sich, zu sehen ist immer nur eine)
        const A = this, knoepfe = () => AUFZUG.decks.map((d, i) => ({ id: 'deck:' + d.etage, x: 24, y: 96 + i * 120, w: 464, h: 106, an: !A.fahrt && d.etage !== A.deckJetzt, act: () => A.fahren(d.etage), tipp: `Fahren: Deck ${d.nr} · ${d.name}` }));
        this.tafel = new Tafel({ name: 'aufzug-decks', art: 'aufzug-kabine', breite: 1.2, hoehe: 1.6, px: 512, ansicht: true, reichweite: 3.6, tipp: () => A.fahrt ? '' : 'Deck auswählen', knoepfe, stand: () => `${A.deckJetzt}/${A.deckZiel}/${!!A.fahrt}`, malen: () => A.tafelMalen() }); this.tafeln.push(this.tafel); this.anzeige = leinwand(640, 128);
        const M = { tafel: new THREE.MeshBasicMaterial({ map: this.tafel.t }), anzeige: schirm(this.anzeige.t), glas: new THREE.MeshStandardMaterial({ color: 0x0c1a1e, transparent: true, opacity: 0.05, roughness: 0.08, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false }) };
        for (const k of AUFZUG.kabinen) this.kabinen[k.etage] = this.bauen(k, M);
        this.zeichnen(0);
    }
    // Kabine und Tür eines Decks. Bauachsen: u quer, y oben, v zur Tür (Tür bei v = 2)
    bauen(k, M) {
        const I = this.I, [x0, z0, x1, z1] = k.g, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, [nx, nz] = RICHTUNG[k.seite], winkel = Math.atan2(nx, nz), tuer = TUEREN.find(t => t.lift === k.etage);
        const k0 = { ...k, cx, cz, nx, nz, winkel, tuer, auf: 0, offen: false, ruf: 0 }, deck = AUFZUG.decks.find(d => d.etage === k.etage), G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = winkel; G.name = k.id; G.userData.raumBau = k.id;
        const K = sammler(0x2ee6c5), schild = (w, h, m, u, y, v, dreh = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(u, y, v); o.rotation.y = dreh; G.add(o); return o; };
        // Rückwand: Decktafel auf einer Säule zwischen zwei Fenstern
        K.add('rahmen', kasten(1.5, 3.1, 0.1, 0, 1.55, -1.74)); K.add('dunkel', kasten(1.32, 1.72, 0.05, 0, 1.6, -1.67)); this.tafel.netz(schild(1.2, 1.6, M.tafel, 0, 1.6, -1.64));
        for (const s of [-1, 1]) K.add('akzent', kasten(0.03, 2.5, 0.02, s * 0.71, 1.6, -1.685));
        // Schale der Kabine: Brüstung, Fensterbank, Sturz und Pfosten; dazwischen Glas mit Rollläden davor
        const [f0, f1] = FENSTER, fm = (f0 + f1) / 2, fh = f1 - f0, R = sammler(0x2ee6c5), scheiben = [];
        const wand = (l, dreh, x, z) => { const T = (b, h, d, u, y, w) => kasten(b, h, d, u, y, w).rotateY(dreh).translate(x, 0, z);   // u entlang der Wand, w = nach drinnen
            K.add('mittel', T(l, 0.3, 0.12, 0, 0.15, 0)); K.add('hell', T(l, 0.62, 0.1, 0, 0.64, 0)); K.add('rahmen', T(l, 0.1, 0.2, 0, f0 - 0.05, 0.02)); K.add('rahmen', T(l, 0.1, 0.18, 0, f1 + 0.05, 0.02)); K.add('hell', T(l, 0.36, 0.1, 0, 2.96, 0)); K.add('akzent', T(l - 0.1, 0.025, 0.02, 0, f0 - 0.13, 0.06));
            const n = 8; for (let i = 0; i < n; i++) R.add('hell2', T(l - 0.06, fh / n - 0.03, 0.04, 0, -(i + 0.5) * fh / n, -0.03)); R.add('dunkel', T(l - 0.04, fh, 0.015, 0, -fh / 2, -0.055)); R.add('akzent', T(l - 0.06, 0.02, 0.045, 0, -fh + 0.02, -0.028));
            scheiben.push(new THREE.PlaneGeometry(l, fh).rotateY(dreh).translate(x, fm, z)); };
        for (const s of [-1, 1]) { wand(3.4, -s * Math.PI / 2, s * 1.8, -0.1); wand(1.05, 0, s * 1.27, -1.8); K.add('rahmen', kasten(0.09, 3.1, 0.12, s * 1.78, 1.55, -0.1)); K.add('rahmen', kasten(0.2, 3.1, 0.2, s * 1.76, 1.55, -1.76)); K.add('dunkel', kasten(0.36, 3.12, 0.36, s * 1.74, 1.55, 1.86)); }
        K.add('dunkel', kasten(3.3, 0.34, 0.3, 0, 2.98, 1.9)); K.add('gitter', kasten(3.7, 0.03, 3.9, 0, -0.002, 0.02));
        const rollo = R.koerper(); rollo.position.y = f1; rollo.name = k.id + '-rollo'; G.add(rollo); const glas = new THREE.Mesh(mergeGeometries(scheiben, false), M.glas); glas.visible = false; G.add(glas);
        // Handläufe an den Seiten, Eckpfosten, Lichtdecke
        for (const s of [-1, 1]) { K.add('rohr', new THREE.CylinderGeometry(0.03, 0.03, 2.5, 12, 1).rotateX(Math.PI / 2).translate(s * 1.66, 1.0, -0.2)); for (const v of [-1.25, -0.2, 0.85]) K.add('dunkel', kasten(0.12, 0.06, 0.06, s * 1.72, 1.0, v));
            K.add('rahmen', kasten(0.22, 3.05, 0.22, s * 1.7, 1.52, 1.68)); K.add('akzent', kasten(0.03, 2.2, 0.012, s * 1.66, 1.45, 1.565)); }
        K.add('dunkel', kasten(3.9, 0.06, 4, 0, 3.15, 0)); K.add('mittel', kasten(2.5, 0.08, 2.5, 0, 3.07, 0)); for (const s of [-1, 1]) { K.add('weiss', kasten(2.7, 0.03, 0.09, 0, 3.07, s * 1.42)); K.add('weiss', kasten(0.09, 0.03, 2.7, s * 1.42, 3.07, 0)); }
        K.add('dunkel', kasten(1.7, 0.34, 0.08, 0, 2.94, 1.74)); schild(1.5, 0.3, M.anzeige, 0, 2.94, 1.695, Math.PI);
        // außen am Deck: Lichtkante um die Tür
        const RA = sammler(0x2ee6c5); for (const s of [-1, 1]) RA.add('akzent', kasten(0.05, 2.5, 0.03, s * 1.78, 1.45, 0.31)); RA.add('akzent', kasten(3.5, 0.04, 0.03, 0, 2.98, 0.31));
        // Ruftaste neben der Tür: hängt draußen am Deck, nicht in der Kabine
        const RT = rufTafel(this, k0, deck), RUF = gehaeuse(RT, 0.12), [ru, rv] = [2.14, 2.3]; RUF.position.set(cx + nz * ru + nx * rv, ETAGEN[k.etage] + 1.45, cz - nx * ru + nz * rv); RUF.rotation.y = winkel; RUF.userData.welt = true; RUF.name = k.id + '-ruf'; I.scene.add(RUF); this.tafeln.push(RT);
        G.add(K.koerper()); I.scene.add(G);
        // Türflügel in der Wandebene, gleiten seitlich in die Wand
        const T = new THREE.Group(); T.position.set(cx + nx * 2, ETAGEN[k.etage], cz + nz * 2); T.rotation.y = winkel; T.userData.welt = true; T.name = k.id + '-tuer'; T.add(RA.koerper()); I.scene.add(T);
        const fluegel = [-1, 1].map(s => { const F = sammler(0x2ee6c5); F.add('hell2', kasten(1.51, 2.8, 0.1, 0, 1.4, 0));
            for (const d of [-1, 1]) { F.add('hell', kasten(1.3, 1.25, 0.02, 0, 2.0, d * 0.055)); F.add('mittel', kasten(1.3, 0.95, 0.02, 0, 0.75, d * 0.055)); F.add('kenn', kasten(1.3, 0.07, 0.024, 0, 1.3, d * 0.055)); F.add('akzent', kasten(0.03, 2.5, 0.022, -s * 0.7, 1.4, d * 0.056)); }
            const o = F.koerper(); o.userData.s = s; T.add(o); return o; });
        const [px, pz] = [cx + nx * 2.34, cz + nz * 2.34];
        const S = I.plate('AUFZUG', '#2ee6c5', px, ETAGEN[k.etage] + 3.42, pz, winkel, 3, 0.62, { sub: `Deck ${deck.nr} · ${deck.name}` }); S.userData.welt = true;
        // Zonen für E: in der Kabine die Decktafel, davor die Ruftaste
        const A = this, zone = (x, z, r, raum, aktion, label, act) => { const e = { x, z, y: ETAGEN[k.etage], r, raum, aktion, act }; Object.defineProperty(e, 'label', { get: label }); I.inter.push(e); };
        zone(cx, cz, 1.9, k.id, 'aufzug-kabine', () => A.fahrt ? null : 'Deck auswählen (oder Tasten 1 bis 5)', () => A.fahrt || I.G.bedienung.oeffnen(A.tafel));
        zone(cx + nx * 3.6, cz + nz * 3.6, 1.8, null, 'aufzug', () => A.fahrt || k0.offen || k0.ruf > 0 ? null : 'Aufzug rufen', () => A.rufen(k.etage));
        const o = Object.assign(k0, { T, R: RUF, fluegel, G, rollo, glas }); this.stellen(o, 0); return o;
    }
    stellen(k, auf) { k.auf = auf; for (const f of k.fluegel) f.position.x = f.userData.s * (0.755 + auf * 1.44); }
    // Kabine, in der Astro steht (sonst null)
    hier() { const p = this.I.pos, k = this.kabinen[this.I.etage]; return k && p.x > k.g[0] && p.x < k.g[2] && p.z > k.g[1] && p.z < k.g[3] ? k : null; }
    // Ist die Stelle durch eine geschlossene Aufzugtür versperrt?
    zu(x, z, e) { const k = this.kabinen[e]; if (!k || (k.auf >= ZU && !this.fahrt)) return false; const t = k.tuer, [q, u] = t.achse === 'z' ? [z, x] : [x, z]; return Math.abs(q - t.bei) < 0.55 && u > t.von - 0.2 && u < t.bis + 0.2; }
    // Ruftaste am Deck: Kabine kommt, dann geht die Tür auf
    rufen(e) { const k = this.kabinen[e]; if (!k || this.fahrt || k.offen || k.ruf > 0) return false; k.ruf = 1.2; this.zeichnen(e); this.I.G.sound.tone(660, 0.2, 'sine', 0.06, 1.2, 0.3); return true; }
    // Fahrt zu einem Deck beginnen; true, wenn es losgeht
    fahren(ziel) {
        const I = this.I, k = this.hier(); if (this.fahrt || !k || !this.kabinen[ziel]) return false; if (ziel === k.etage) { I.G.ui.flash('Du bist schon auf diesem Deck'); return false; }
        if ((I.pos.x - k.cx) * k.nx + (I.pos.z - k.cz) * k.nz > 1.35) { I.G.ui.flash('Bitte ganz in die Kabine treten'); return false; }   // nicht in der Tür stehen
        this.fahrt = { von: k.etage, ziel, t: 0, dauer: AUFZUG.zeit - 2 * TUER_ZEIT, gewechselt: false }; I.G.sound.door(); this.zeichnen(k.etage, ziel); return true;
    }
    update(dt) {
        const I = this.I, F = this.fahrt;
        for (const k of this.kabinen) { const nah = !F && I.etage === k.etage && Math.abs(I.pos.y - ETAGEN[k.etage]) < 2 && Math.hypot(I.pos.x - k.cx - k.nx * 2, I.pos.z - k.cz - k.nz * 2) < 3.9;
            // offen: nach dem Rufen oder solange Astro in der Kabine steht; zu, sobald er weggeht oder losfährt
            if (!nah) k.offen = false; else if (this.hier() === k) k.offen = true; if (k.ruf > 0) { k.ruf = F ? 0 : k.ruf - dt; if (k.ruf <= 0 && nah) { k.offen = true; I.G.sound.tone(988, 0.25, 'sine', 0.1, 1, 0.4); } } const will = nah && k.offen;
            const auf = Math.max(0, Math.min(1, k.auf + (will ? dt : -dt) / TUER_ZEIT)); if (will && k.auf === 0) { I.G.sound.door(); if (!this.hier()) this.zeichnen(k.etage); } if (auf !== k.auf) this.stellen(k, auf);
            k.G.visible = k.auf > 0 || !!F || this.hier() === k;                // hinter geschlossener Tür wird die Kabine nicht gezeichnet
            k.T.visible = k.R.visible = I.etage === k.etage || (!I.inside && k.etage < 2); }
        if (!F) { this.ruck = 0; this.panorama(null); return; }
        if (this.kabinen[I.etage].auf > 0) return;                          // erst fahren, wenn die Tür zu ist
        if (!F.t && I.G.sound.lift) I.G.sound.lift(F.dauer);
        F.t += dt; const p = Math.min(1, F.t / F.dauer), tempo = Math.sin(Math.PI * p), hoch = ETAGEN[F.ziel] > ETAGEN[F.von] ? 1 : -1;
        this.ruck = Math.sin(F.t * 38) * 0.003 * tempo - hoch * Math.sin(Math.PI * 2 * p) * 0.035;
        const y = ETAGEN[F.von] + (ETAGEN[F.ziel] - ETAGEN[F.von]) * p * p * (3 - 2 * p), nah = AUFZUG.kabinen.reduce((a, b) => Math.abs(ETAGEN[b.etage] - y) < Math.abs(ETAGEN[a.etage] - y) ? b : a).etage; if (nah !== F.nah) { F.nah = nah; this.zeichnen(nah, F.ziel); }
        if (!F.gewechselt && p >= 0.5) { F.gewechselt = true; this.wechseln(this.kabinen[F.von], this.kabinen[F.ziel]); }
        this.panorama(y, Math.min(1, F.t / ROLLO, (F.dauer - F.t) / ROLLO));
        if (p >= 1) { this.fahrt = null; this.panorama(null); this.zeichnen(F.ziel); I.G.sound.tone(988, 0.25, 'sine', 0.12, 1, 0.4); I.G.state.stat.aufzug = (I.G.state.stat.aufzug || 0) + 1; }
    }
    // T7-4: Aussicht während der Fahrt. y = Höhe der Kabine (null = Fahrt vorbei), auf = Rollläden 0 bis 1.
    // Solange sie offen sind, wird drinnen nur die Kabine gezeichnet, und die zweite Kamera (Blick nach draußen) hängt an der Schiene außen am Turm.
    panorama(y, auf = 0) {
        const I = this.I, X = I.G.gfx; if (y === null) { if (!this.aussicht) return; const A = this.aussicht; this.aussicht = null; this.fahrtY = null; X.fahrtMatrix = null; for (const k of this.kabinen) { k.rollo.scale.y = 1; k.rollo.visible = true; k.glas.visible = false; }
            for (const [o, v] of A.weg) o.visible = v; I.kulisse(); if (X.wechsel && I.inside) X.wechsel(true); return; }
        const k = this.kabinen[I.etage]; if (!this.aussicht) { this.aussicht = { weg: new Map() }; if (I.G.station) I.G.station.fensterDurch(false); }
        const s = auf * auf * (3 - 2 * auf); k.rollo.scale.y = Math.max(0.03, 1 - s * 0.97); k.glas.visible = true; this.fahrtY = y; X.fahrtMatrix = kabinenMatrix(k, y, X.fahrtMatrix || undefined);
        const eigen = I.raumGruppen[k.id]; for (const o of I.scene.children) { if (o === eigen || o === k.T) { o.visible = true; continue; } if (!o.visible) continue; if (o.userData.hatLicht === undefined) { let l = false; o.traverse(c => { if (c.isLight) l = true; }); o.userData.hatLicht = l; }
            if (o.userData.hatLicht) continue; if (!o.userData.raumGruppe && !this.aussicht.weg.has(o)) this.aussicht.weg.set(o, true); o.visible = false; }
    }
    // Astro in die Kabine des anderen Decks setzen: gleiche Stelle und Blickrichtung zur Tür
    wechseln(a, b) {
        const I = this.I, w = b.winkel - a.winkel, c = Math.cos(w), s = Math.sin(w), dreh = (x, z) => [x * c + z * s, z * c - x * s], hub = I.pos.y - ETAGEN[a.etage];
        const [x, z] = dreh(I.pos.x - a.cx, I.pos.z - a.cz), [vx, vz] = dreh(I.vel.x, I.vel.z); I.etage = b.etage; I.pos.set(b.cx + x, ETAGEN[b.etage] + hub, b.cz + z); I.vel.x = vx; I.vel.z = vz; I.G.player.yaw += w; I.kulisse();
    }
    // Anzeigen neu malen: jetzt = Deck, an dem die Kabine gerade ist, ziel = gewähltes Deck
    zeichnen(jetzt, ziel = null) { this.deckJetzt = jetzt; this.deckZiel = ziel; this.tafel.zeichnen(); this.anzeigeMalen(jetzt, ziel); }
    tafelMalen() {
        const { x, c } = this.tafel, W = c.width, H = c.height, jetzt = this.deckJetzt, ziel = this.deckZiel; x.fillStyle = '#071113'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'left';
        x.fillStyle = '#2ee6c5'; x.font = FONT(700, 46); x.fillText('AUFZUG', 34, 50); x.fillStyle = '#7d8c96'; x.font = FONT(500, 24); x.textAlign = 'right'; x.fillText('DEPOT-01', W - 34, 52); x.textAlign = 'left';
        AUFZUG.decks.forEach((d, i) => { const y = 96 + i * 120, hier = d.etage === jetzt, ist = d.etage === ziel || this.tafel.druck === 'deck:' + d.etage, ueber = !hier && !this.fahrt && this.tafel.ueber === 'deck:' + d.etage; x.fillStyle = hier ? '#0f4a44' : ist ? '#4a2f0c' : ueber ? '#1d3a3d' : '#101c21'; x.fillRect(24, y, W - 48, 106); if (ueber) { x.strokeStyle = '#2ee6c5'; x.lineWidth = 4; x.strokeRect(26, y + 2, W - 52, 102); } x.fillStyle = hier ? '#2ee6c5' : ist ? '#ffa22e' : '#33454e'; x.fillRect(24, y, 8, 106);
            x.font = FONT(700, 58); x.textAlign = 'center'; x.fillStyle = hier ? '#2ee6c5' : ist ? '#ffa22e' : '#9fb0ba'; x.fillText(d.nr, 82, y + 55); x.textAlign = 'left'; x.fillStyle = '#e8edf0'; x.font = FONT(700, 36); x.fillText(d.name, 138, y + 36); x.fillStyle = '#93a3ad'; x.font = FONT(500, 22); x.fillText(d.raeume, 138, y + 76, W - 220);
            x.strokeStyle = '#4c5f69'; x.lineWidth = 2; x.strokeRect(W - 74, y + 34, 36, 38); x.fillStyle = '#c3ced6'; x.font = FONT(700, 24); x.textAlign = 'center'; x.fillText(String(i + 1), W - 56, y + 54); x.textAlign = 'left'; });
    }
    anzeigeMalen(jetzt, ziel) {
        const A = this.anzeige, d = AUFZUG.decks.find(q => q.etage === jetzt), pfeil = ziel == null || ziel === jetzt ? '' : ETAGEN[ziel] > ETAGEN[jetzt] ? '▲ ' : '▼ ';
        A.x.fillStyle = '#071113'; A.x.fillRect(0, 0, A.c.width, A.c.height); A.x.textAlign = 'center'; A.x.textBaseline = 'middle'; A.x.fillStyle = pfeil ? '#ffa22e' : '#2ee6c5'; A.x.font = FONT(700, 66); A.x.fillText(`${pfeil}${d.nr}  ${d.name.toUpperCase()}`, A.c.width / 2, A.c.height / 2 + 4, A.c.width - 40); A.t.needsUpdate = true;
    }
}
