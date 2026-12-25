// Astro räumt auf – Bedientafeln mit Knöpfen (Teil 8): Schiffsterminal, Pad-Türen, Luftschleuse, Aufzug-Ruftaste.
// Eine Tafel ist ein Bildschirm in der Station (Leinwand) mit einer Liste von Knöpfen in Bildpunkten. Anschauen, F tippen, F halten und Klicken regelt js/bedienung.js.
import * as THREE from '../three.module.min.js';
import { sammler } from './depot.js';
import { TUEREN, lage, RAEUME } from './daten/raeume.js';
import { DECK } from './daten/station.js';
import { buildShip, SCHIFF_AUSBAU, ausbauStufe } from './ships.js';
import { LACKE, lackDef, lackVon } from './daten/lack.js';

export const FARBE = { grund: '#071113', feld: '#101c21', feld2: '#16262c', linie: '#33454e', text: '#e8edf0', matt: '#93a3ad', tuerkis: '#2ee6c5', orange: '#ffa22e', rot: '#ff6b5e', gruen: '#5fe08a' };
export const FONT = (w, s) => `${w} ${s}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
const kasten = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const eckig = (x, a, b, w, h, r = 10) => { x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w, b); x.lineTo(a + w, b + h - r); x.lineTo(a + w - r, b + h); x.lineTo(a, b + h); x.lineTo(a, b + r); x.closePath(); };   // Ecke oben links und unten rechts abgeschrägt
// Text in eine Breite einpassen (Schrift wird kleiner, nie gestaucht)
export function passend(x, text, a, b, w, gewicht, groesse) { x.font = FONT(gewicht, groesse); const m = x.measureText(text).width; if (m > w) x.font = FONT(gewicht, Math.max(10, Math.floor(groesse * w / m))); x.fillText(text, a, b); }

export class Tafel {
    // name, breite/hoehe in Metern, px = Breite der Leinwand, knoepfe() → [{ id, x, y, w, h, text, act, an }], malen(x, tafel), stand() → Text, der sich ändert, sobald neu gemalt werden muss
    // ansicht: true = die Sicht fährt beim Benutzen vor den Bildschirm; tipp() = Hinweis in der Bildmitte
    constructor(o) {
        Object.assign(this, { reichweite: 3.2, ansicht: false, tipp: () => '', stand: () => '', knoepfe: () => [], netze: [], raum: null }, o); this.ueber = null; this.druck = null; this.druckT = 0; this.schluessel = null;
        if (!this.c) { this.c = document.createElement('canvas'); this.c.width = this.px; this.c.height = Math.round(this.px * this.hoehe / this.breite); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; }
        this.x = this.c.getContext('2d'); this.W = this.c.width; this.H = this.c.height;
    }
    // Bildschirm-Fläche bauen (Vorderseite nach +z)
    schirm() { const m = new THREE.Mesh(new THREE.PlaneGeometry(this.breite, this.hoehe), new THREE.MeshBasicMaterial({ map: this.t })); return this.netz(m); }
    netz(m) { m.userData.tafel = this.name; this.netze.push(m); return m; }
    // Trifft der Strahl (o, d normiert) den Bildschirm von vorn? → { netz, weit, x, y } in Bildpunkten
    treffer(o, d) {
        let best = null; for (const m of this.netze) {
            let k = m.userData.umkehr; if (!k) { m.updateWorldMatrix(true, false); k = m.userData.umkehr = m.matrixWorld.clone().invert(); m.userData.mitte = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld); }
            if (m.userData.mitte.distanceToSquared(o) > 36) continue; const a = _a.copy(o).applyMatrix4(k), b = _b.copy(d).transformDirection(k); if (a.z <= 0 || b.z >= -1e-4) continue;
            const t = -a.z / b.z, x = a.x + b.x * t, y = a.y + b.y * t; if (Math.abs(x) > this.breite / 2 || Math.abs(y) > this.hoehe / 2 || (best && t > best.weit)) continue;
            best = { netz: m, weit: t, x: (x / this.breite + 0.5) * this.W, y: (0.5 - y / this.hoehe) * this.H }; }
        return best;
    }
    knopfBei(x, y) { return this.knoepfe().find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h) || null; }
    // nur neu malen, wenn sich etwas geändert hat
    zeichnen(sofort = false) { const s = `${this.stand()}|${this.ueber}|${this.druck}`; if (s === this.schluessel && !sofort) return false; this.schluessel = s; this.malen(this.x, this); this.t.needsUpdate = true; return true; }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

// Knopf im Look der Station: leuchtet beim Anschauen auf, gedrückt kurz gefüllt
export function knopfMalen(x, T, k, { farbe = FARBE.tuerkis, groesse = 34, voll = false } = {}) {
    const an = k.an !== false, ueber = an && T.ueber === k.id, tief = an && T.druck === k.id, f = an ? farbe : FARBE.linie;
    eckig(x, k.x, k.y, k.w, k.h, 12); x.fillStyle = tief || (voll && an) ? f : ueber ? FARBE.feld2 : FARBE.feld; x.fill(); if (ueber && voll) { x.fillStyle = 'rgba(255,255,255,.28)'; x.fill(); } else if (ueber) { x.globalAlpha = 0.22; x.fillStyle = f; x.fill(); x.globalAlpha = 1; }
    x.lineWidth = ueber ? 5 : 2.5; x.strokeStyle = ueber ? (voll ? '#ffffff' : f) : f; x.stroke();
    if (k.text) { x.fillStyle = tief || (voll && an) ? '#06100f' : an ? FARBE.text : '#5d6f79'; x.textAlign = 'center'; x.textBaseline = 'middle'; passend(x, k.text, k.x + k.w / 2, k.y + k.h / 2 + 2, k.w - 28, 700, groesse); }
}
// Farbfelder für den Lack eines Tierschiffs: vier Knöpfe nebeneinander ab (x, y). wahl() → gewählter Lack, tipp = Hinweis beim Anschauen
export const lackKnoepfe = (schiff, x, y, w, act, tipp = l => 'Lack: ' + l.name) => (LACKE[schiff] || []).map((l, i) => ({ id: 'lack:' + l.id, lack: l, x: x + i * (w + 14), y, w, h: w, act: () => act(l.id), tipp: tipp(l) }));
export function lackMalen(x, T, schiff, wahl) {
    const K = T.knoepfe().filter(k => k.lack); if (!K.length) return; const def = lackDef(schiff, wahl), a = K[0]; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = FARBE.matt; x.font = FONT(600, 22); x.fillText('LACK AB WERFT', a.x, a.y - 62); x.fillStyle = FARBE.text; passend(x, def.name, a.x, a.y - 28, 380, 700, 36);
    for (const k of K) { const an = k.lack.id === wahl, ueber = T.ueber === k.id; eckig(x, k.x, k.y, k.w, k.h, 12); x.save(); x.fillStyle = k.lack.feld[0]; x.fill(); x.clip(); x.fillStyle = k.lack.feld[1]; x.beginPath(); x.moveTo(k.x, k.y + k.h); x.lineTo(k.x + k.w, k.y + k.h * 0.55); x.lineTo(k.x + k.w, k.y + k.h); x.fill(); x.restore(); eckig(x, k.x, k.y, k.w, k.h, 12); x.lineWidth = an ? 7 : ueber ? 5 : 2; x.strokeStyle = an ? FARBE.tuerkis : ueber ? '#ffffff' : FARBE.linie; x.stroke(); }
}
function rahmenMalen(x, T, farbe) { x.fillStyle = FARBE.grund; x.fillRect(0, 0, T.W, T.H); x.fillStyle = farbe; x.fillRect(0, 0, T.W, 8); }

// Gehäuse einer kleinen Wandtafel (Rückseite bei z = 0, tief = Abstand der Scheibe von der Wand)
export function gehaeuse(T, tief = 0.1, akzent = 0x2ee6c5) {
    const g = new THREE.Group(), K = sammler(akzent), { breite: b, hoehe: h } = T;
    K.add('rahmen', kasten(b + 0.1, h + 0.12, tief - 0.02, 0, 0, (tief - 0.02) / 2)); K.add('dunkel', kasten(b + 0.03, h + 0.03, 0.02, 0, 0, tief - 0.012)); K.add('akzent', kasten(b * 0.6, 0.016, 0.02, 0, h / 2 + 0.04, tief - 0.01));
    for (const s of [-1, 1]) K.add('orange', kasten(0.02, h * 0.5, 0.02, s * (b / 2 + 0.036), 0, tief - 0.012));
    const s = T.schirm(); s.position.z = tief; g.add(K.koerper(), s); return g;
}
// Kleine Tafel mit einem großen Knopf: Kopfzeile, Zustand mit Zeichen, Knopf, Fußzeile
function kleineTafel(o) {
    const T = new Tafel({ breite: 0.36, hoehe: 0.56, px: 360, reichweite: 3, ...o,
        knoepfe: () => { const z = o.zustand(); return [{ id: 'los', x: 24, y: 330, w: 312, h: 140, text: z.knopf, act: o.act, an: z.an !== false, tipp: z.tipp }]; },
        stand: () => JSON.stringify(o.zustand()),
        malen(x, T) { const z = o.zustand(), f = z.farbe || FARBE.tuerkis; rahmenMalen(x, T, f); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = FARBE.text; passend(x, z.titel, T.W / 2, 56, 312, 700, 50); x.fillStyle = FARBE.matt; passend(x, z.unter, T.W / 2, 100, 312, 500, 27);
            x.strokeStyle = FARBE.linie; x.lineWidth = 2; x.beginPath(); x.moveTo(24, 130); x.lineTo(336, 130); x.stroke(); z.bild(x, T.W / 2, 200, f); x.fillStyle = f; passend(x, z.status, T.W / 2, 290, 312, 700, 34);
            knopfMalen(x, T, T.knoepfe()[0], { farbe: f, groesse: 44, voll: true }); x.fillStyle = FARBE.matt; x.textAlign = 'center'; passend(x, z.fuss, T.W / 2, 516, 312, 500, 25); } });
    T.tipp = () => o.zustand().tipp; return T;
}
// Zeichen: zwei Türflügel (auf 0–1), Pfeile
const tuerBild = auf => (x, mx, my, f) => { x.lineWidth = 5; x.strokeStyle = f; x.strokeRect(mx - 62, my - 48, 124, 96); const w = 54 * (1 - auf * 0.78); x.fillStyle = f; x.globalAlpha = 0.75; x.fillRect(mx - 56, my - 42, w, 84); x.fillRect(mx + 56 - w, my - 42, w, 84); x.globalAlpha = 1; };
const pfeilBild = (x, mx, my, f) => { x.fillStyle = f; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(mx - 38, my + s * 10); x.lineTo(mx + 38, my + s * 10); x.lineTo(mx, my + s * 50); x.closePath(); x.fill(); } };

// Gruppe in einen Raum hängen: Punkt in Stationskoordinaten, y über dem Boden des Raums (einordnen() schiebt Vorlagen und Höhe)
function inRaum(I, rid, g, x, y, z, ry) { const L = lage(rid), n = RAEUME[rid].neu; g.position.set(x - (n ? 0 : L.dx), y, z - (n ? 0 : L.dz)); g.rotation.y = ry; g.userData.raumBau = rid; I.scene.add(g); return g; }

export function baueTafeln(I) {
    const G = I.G, liste = [], neu = T => { liste.push(T); return T; };
    // ---- Außentüren der Pads: je eine Tafel innen (Wand neben der Tür) und außen (Türrahmen) ----
    for (const t of TUEREN.filter(q => q.aussen)) {
        const fl = G.station && G.station.padTueren && G.station.padTueren[t.pad];   // Türflügel außen: der Rahmen davor steht 0,25 m weiter draußen
        const rid = t.zwischen[0], [x0, z0, x1, z1] = RAEUME[rid].grundriss, laengs = t.achse === 'z', n = laengs ? (t.bei > (z0 + z1) / 2 ? 1 : -1) : (t.bei > (x0 + x1) / 2 ? 1 : -1), m = (t.von + t.bis) / 2;   // n: nach draußen
        for (const aussen of [false, true]) {
            const zustand = () => { const auf = Math.round((I.padAuf[t.pad] || 0) * 8) / 8, offen = (I.padOffen[t.pad] || 0) > 0; return { titel: 'PAD ' + t.pad, unter: aussen ? 'Schleuse' : 'Außentür', auf, bild: tuerBild(auf), status: auf > 0.9 ? 'OFFEN' : auf < 0.05 ? 'GESCHLOSSEN' : 'BEWEGT SICH', farbe: offen ? FARBE.orange : FARBE.tuerkis, knopf: offen ? 'SCHLIESSEN' : 'ÖFFNEN', fuss: aussen ? 'Schwerkraft an' : 'Draußen: Luft aus dem Anzug', tipp: `Tür zu Pad ${t.pad} ${offen ? 'schließen' : 'öffnen'}` }; };
            const T = neu(kleineTafel({ name: `tuer-${t.pad}-${aussen ? 'aussen' : 'innen'}`, art: 'padtuer', pad: t.pad, zustand, act: () => I.tuerSchalten(t.pad), raum: aussen ? null : rid }));
            const u = m + (aussen ? 1.74 : 2.08), v = aussen ? (fl ? (laengs ? fl.L.position.z + DECK.mitte[1] : fl.L.position.x + DECK.mitte[0]) + n * 0.24 : t.bei + n * 0.6) : t.bei - n * 0.24, g = gehaeuse(T, 0.12), [x, z] = laengs ? [u, v] : [v, u], ry = Math.atan2(laengs ? 0 : aussen ? n : -n, laengs ? (aussen ? n : -n) : 0);
            if (aussen) { g.position.set(x, 1.45, z); g.rotation.y = ry; g.userData.welt = true; g.visible = false; T.fern = g; I.scene.add(g); } else inRaum(I, rid, g, x, 1.45, z, ry);
        }
        const zone = (x, z, r, raum) => { const e = { x, z, y: 0, r, raum, aktion: 'padtuer', pad: t.pad, act: () => I.tuerSchalten(t.pad) }; Object.defineProperty(e, 'label', { get: () => `Tür zu Pad ${t.pad} ${(I.padOffen[t.pad] || 0) > 0 ? 'schließen' : 'öffnen'}` }); I.inter.push(e); };
        const P = d => laengs ? [m, t.bei + n * d] : [t.bei + n * d, m]; zone(...P(-1.6), 1.9, rid); zone(...P(1.6), 1.9, null);
    }
    // ---- Luftschleuse: Tafel an der Seitenwand neben der Außentür (Vorlage: Tür bei z = 0) ----
    { const zustand = () => { const s = I.airlock.state, rest = Math.max(0, Math.ceil(I.airlock.t || 0)), druck = s === 'cycleOut' ? Math.max(0, (I.airlock.t || 0) / 3) : s === 'cycleIn' ? 1 - Math.max(0, (I.airlock.t || 0) / 2.6) : 1, d = Math.round(druck * 10) / 10;
            return { titel: 'SCHLEUSE 1', unter: 'Luftschleuse', d, bild: (x, mx, my, f) => { x.lineWidth = 14; x.strokeStyle = FARBE.linie; x.beginPath(); x.arc(mx, my + 14, 52, Math.PI * 0.8, Math.PI * 2.2); x.stroke(); x.strokeStyle = f; x.beginPath(); x.arc(mx, my + 14, 52, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * Math.max(0.01, d))); x.stroke(); x.fillStyle = FARBE.text; x.font = FONT(700, 34); x.fillText(d.toFixed(1).replace('.', ','), mx, my + 16); },
                status: s === 'idle' ? 'DRUCK OK · BAR' : s === 'cycleOut' ? `ÖFFNET IN ${rest} S` : 'LUFT STRÖMT EIN', farbe: s === 'idle' ? FARBE.tuerkis : FARBE.orange, knopf: s === 'idle' ? 'NACH DRAUSSEN' : 'BITTE WARTEN', an: s === 'idle', fuss: 'Helm auf, Akku prüfen', tipp: 'Luftschleuse: nach draußen' }; };
        // steht als Pult rechts vor der Außentür, zum Raum gedreht
        const T = neu(kleineTafel({ name: 'schleuse', art: 'schleuse-raus', zustand, act: () => I.startExit(), raum: 'schleuse' })), g = gehaeuse(T, 0.12), P = new THREE.Group(), K = sammler(0x2ee6c5), px = 1.62, pz = 0.95, L = lage('schleuse');
        K.add('rahmen', kasten(0.16, 1.2, 0.12, 0, 0.6, 0)); K.add('dunkel', kasten(0.46, 0.05, 0.4, 0, 0.025, 0.04)); K.add('akzent', kasten(0.02, 0.9, 0.01, 0, 0.62, 0.064)); g.position.set(0, 1.4, 0); P.add(K.koerper(), g); P.position.set(px, 0, pz); P.rotation.y = -0.3; P.userData.raumBau = 'schleuse'; I.scene.add(P); I.koll.kreis(px + L.dx, pz + L.dz, 0.24, 'schleusenpult'); }
    // ---- Schiffsterminals: Bildschirme an den Konsolen (Möbel „asop“) ----
    I.scene.traverse(o => { if (o.userData.asop) { const T = neu(asopTafel(I, o.userData.asop, o.userData.asopRaum)); T.schirmFuer(o); } });
    return liste;
}
// Ruftaste neben einer Aufzugtür (A = Aufzug, k = Kabine)
export function rufTafel(A, k, deck) {
    const zustand = () => { const s = A.fahrt ? 'faehrt' : k.ruf > 0 ? 'kommt' : k.offen ? 'da' : 'bereit'; return { titel: 'AUFZUG', unter: `Deck ${deck.nr} · ${deck.name}`, bild: s === 'da' ? tuerBild(1) : pfeilBild, status: { faehrt: 'IN FAHRT', kommt: 'KOMMT …', da: 'KABINE IST DA', bereit: 'BEREIT' }[s], farbe: s === 'kommt' ? FARBE.orange : FARBE.tuerkis, knopf: s === 'da' ? 'EINSTEIGEN' : 'RUFEN', an: s === 'bereit', fuss: '5 Decks', tipp: 'Aufzug rufen' }; };
    return kleineTafel({ name: 'aufzug-ruf-' + k.etage, art: 'aufzug', zustand, act: () => A.rufen(k.etage), raum: null });
}

// ---------- Schiffsterminal (ASOP) ----------
const PAD_FOLGE = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];
const NAME = r => (RAEUME[r] || {}).name || '';
function asopTafel(I, pad, raum) {
    const G = I.G, W = { schiff: null, pad: null, selbst: false };           // Auswahl an diesem Terminal
    const schiffe = () => (G.state.ships || []).filter(id => G.shipDef(id));
    const wunschPad = id => { const paar = pad[0] + (pad[1] === '1' ? '2' : '1'); return [pad, paar].find(p => I.padPasst(p, id)) || I.freiesPad(id); };
    const wahl = () => { const L = schiffe(), aktiv = G.state.shipSel; if (aktiv !== W.aktiv) { W.aktiv = aktiv; if (W.schiff !== aktiv) { W.schiff = aktiv; W.selbst = false; } }   // anderes Schiff im Einsatz (gekauft, woanders gerufen): Auswahl folgt
        if (!L.includes(W.schiff)) { W.schiff = L.includes(aktiv) ? aktiv : L[0] || null; W.selbst = false; } if (W.schiff && (!W.selbst || !I.padPasst(W.pad, W.schiff))) W.pad = wunschPad(W.schiff); return W; };
    const wo = id => { const st = G.state; if (st.shipSel !== id) return ['EINGELAGERT', FARBE.matt]; if (st.shipAt === 'space') return ['TREIBT DRAUSSEN', FARBE.orange]; if (st.shipAt === 'werft') return ['IN DER WERFT', FARBE.orange]; if (st.shipAt === 'raffinerie') return ['AM HOCHOFEN', FARBE.orange]; if (st.shipAt === 'handel') return ['IM HAFEN', FARBE.orange]; if (st.shipAt === 'boden') return ['AUF DEM PLANETEN', FARBE.orange]; if (I.lift) return ['LIFT FÄHRT', FARBE.orange]; return st.shipPad ? ['AUF PAD ' + st.shipPad, FARBE.tuerkis] : ['EINGELAGERT', FARBE.matt]; };
    const tank = id => { const f = (G.state.shipFuel || {})[id]; return f == null ? 1 : f; };
    const laderaum = id => Math.round(G.shipDef(id).cargo * (1 + SCHIFF_AUSBAU.find(a => a.id === 'lader').faktor * ausbauStufe(G.state, id, 'lader')));
    // Was der große Knopf gerade tut
    const tat = () => { const st = G.state, { schiff, pad: p } = wahl(); if (!schiff) return { text: 'KEIN SCHIFF', an: false, hinweis: 'Schiffe gibt es bei Luxx auf Deck −3, in der Werkstatt und bei Biber.' }; const n = G.shipDef(schiff).name;
        if (I.lift) return { text: `LIFT FÄHRT · PAD ${I.lift.pad}`, an: false, fort: Math.min(1, I.lift.t / 4), hinweis: I.lift.hoch ? 'Dein Schiff kommt nach oben.' : 'Das Schiff fährt ins Lager.' };
        if (st.shipSel === schiff && st.shipAt === 'hangar' && st.shipPad === p) return { text: 'EINLAGERN', an: true, farbe: FARBE.orange, hinweis: `Steht bereit. Zum Starten auf Pad ${p} gehen und einsteigen.`, act: () => I.einlagern() };
        const anderes = st.shipSel && st.shipSel !== schiff && (st.shipPad || st.shipAt !== 'hangar') ? G.shipDef(st.shipSel) : null;
        return { text: st.shipSel === schiff && st.shipAt !== 'hangar' ? `ZURÜCKHOLEN AUF PAD ${p}` : st.shipSel === schiff && st.shipPad ? `UMPARKEN AUF PAD ${p}` : `AUF PAD ${p} RUFEN`, an: true, hinweis: anderes ? `${anderes.name} wird vorher eingelagert.` : `${n} kommt mit dem Lift auf Pad ${p}.`, act: () => I.rufen(schiff, p) }; };
    const T = new Tafel({ name: 'asop-' + pad, art: 'landefeld', pad, raum, breite: 1.76, hoehe: 1.1, px: 1280, ansicht: true, erstAnsicht: true, reichweite: 3.2, tipp: () => 'Schiffsterminal benutzen',
        knoepfe() { const w = wahl(), L = schiffe(), reihe = Math.min(118, 530 / Math.max(1, L.length)), k = L.map((id, i) => ({ id: 'schiff:' + id, x: 32, y: 152 + i * reihe, w: 412, h: reihe - 12, act: () => { if (W.schiff !== id) { W.schiff = id; W.selbst = false; } }, tipp: G.shipDef(id).name + ' auswählen' }));
            k.push({ id: 'faehre', x: 32, y: 700, w: 412, h: 72, text: 'FÄHRE ZUR WERFT', an: !I.lift, act: () => G.werft.faehre(true), tipp: 'Mit der Fähre zur Nordstern-Werft (gratis)' });
            if (!w.schiff) return k; PAD_FOLGE.forEach((p, i) => k.push({ id: 'pad:' + p, x: 484 + i * 96, y: 556, w: 88, h: 92, an: I.padPasst(p, w.schiff) && !I.lift, act: () => { W.pad = p; W.selbst = true; }, tipp: `Pad ${p} auswählen` }));
            const t = tat(); k.push({ id: 'los', x: 484, y: 700, w: 760, h: 72, text: t.text, an: t.an, act: t.act, tipp: t.text.charAt(0) + t.text.slice(1).toLowerCase().replace(/pad (\w)/g, (_, c) => 'Pad ' + c.toUpperCase()) }); return k; },
        stand() { const st = G.state, w = wahl(), b = w.schiff && schiffBild(I, w.schiff); return [w.schiff, w.pad, st.shipSel, st.shipAt, st.shipPad, schiffe().join(), schiffe().map(id => Math.round(tank(id) * 50)).join(), JSON.stringify(st.shipUp || {}), I.lift ? I.lift.pad + Math.round(I.lift.t * 10) : '', b ? b.nr : 0].join('/'); },
        malen(x, T) {
            const st = G.state, w = wahl(), L = schiffe(), K = T.knoepfe(); x.fillStyle = FARBE.grund; x.fillRect(0, 0, T.W, T.H); x.strokeStyle = 'rgba(46,230,197,.05)'; x.lineWidth = 1; for (let i = 0; i < T.W; i += 40) { x.beginPath(); x.moveTo(i, 92); x.lineTo(i, T.H); x.stroke(); }
            // Kopfzeile
            x.fillStyle = FARBE.feld; x.fillRect(0, 0, T.W, 88); x.fillStyle = FARBE.tuerkis; x.fillRect(0, 84, T.W, 4); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = FARBE.tuerkis; x.font = FONT(700, 52); x.fillText('ASOP', 32, 46); const nach = 32 + x.measureText('ASOP').width + 22; x.fillStyle = FARBE.text; x.font = FONT(600, 32); x.fillText('Schiffsterminal', nach, 48);
            x.textAlign = 'right'; x.fillStyle = FARBE.matt; x.font = FONT(500, 28); x.fillText(`${NAME(raum)} · Pad ${pad}`, T.W - 32, 48); x.textAlign = 'left';
            x.fillStyle = FARBE.matt; x.font = FONT(600, 24); x.fillText('DEINE SCHIFFE', 32, 124);
            { const k = K.find(q => q.id === 'faehre'); knopfMalen(x, T, k, { farbe: FARBE.orange, groesse: 32 }); }
            if (!w.schiff) { x.fillStyle = FARBE.text; x.font = FONT(700, 44); x.fillText('Noch kein eigenes Schiff', 484, 330); x.fillStyle = FARBE.matt; x.font = FONT(500, 28); x.fillText('Luxx verkauft Schiffe auf Deck −3.', 484, 384); x.fillText('In der Werkstatt auf Deck −2 baust du selbst eins.', 484, 424); x.fillText('Bei Biber auf der Nordstern-Werft gibt es Schiffe nach Tieren.', 484, 464); return; }
            // Liste links
            L.forEach((id, i) => { const k = K[i], d = G.shipDef(id), sel = id === w.schiff, [text, f] = wo(id), ueber = T.ueber === k.id; eckig(x, k.x, k.y, k.w, k.h, 12); x.fillStyle = sel ? '#0f3b38' : ueber ? FARBE.feld2 : FARBE.feld; x.fill(); x.lineWidth = ueber ? 4 : sel ? 3 : 1.5; x.strokeStyle = sel || ueber ? FARBE.tuerkis : FARBE.linie; x.stroke(); if (sel) { x.fillStyle = FARBE.tuerkis; x.fillRect(k.x, k.y + 12, 7, k.h - 12); }
                x.fillStyle = FARBE.text; passend(x, d.name, k.x + 26, k.y + k.h * 0.34, k.w - 50, 700, 34); x.fillStyle = f; x.beginPath(); x.arc(k.x + 34, k.y + k.h * 0.73, 7, 0, 7); x.fill(); x.font = FONT(600, 24); x.fillText(text, k.x + 52, k.y + k.h * 0.74); });
            // Bild und Name rechts
            const d = G.shipDef(w.schiff), bild = schiffBild(I, w.schiff), g = x.createLinearGradient(0, 112, 0, 412); g.addColorStop(0, '#12262b'); g.addColorStop(1, '#0a1518'); eckig(x, 484, 112, 760, 300, 16); x.fillStyle = g; x.fill(); x.save(); x.clip();
            x.strokeStyle = 'rgba(46,230,197,.16)'; x.lineWidth = 1.5; for (let i = -10; i <= 10; i++) { x.beginPath(); x.moveTo(864 + i * 34, 300); x.lineTo(864 + i * 96, 412); x.stroke(); } for (let i = 0; i < 5; i++) { const y = 300 + i * i * 7; x.beginPath(); x.moveTo(484, y); x.lineTo(1244, y); x.stroke(); }
            if (bild) x.drawImage(bild.c, 484, 112, 760, 300); x.restore(); x.lineWidth = 1.5; x.strokeStyle = FARBE.linie; eckig(x, 484, 112, 760, 300, 16); x.stroke();
            x.fillStyle = FARBE.text; x.font = FONT(700, 42); x.fillText(d.name, 510, 146); x.fillStyle = FARBE.matt; x.font = FONT(500, 24); x.fillText(d.sub || 'Eigenbau aus der Werkstatt', 510, 182); const [zt, zf] = wo(w.schiff); x.textAlign = 'right'; x.fillStyle = zf; x.font = FONT(700, 26); x.fillText(zt, 1220, 144); x.textAlign = 'left';
            // Werte
            const f = tank(w.schiff); [['LÄNGE', `${I.schiffMass(w.schiff).toFixed(0)} m`], ['LADERAUM', `${laderaum(w.schiff).toLocaleString('de-DE')} Teile`], ['TANK', `${Math.round(f * 100)} %`]].forEach(([a, b], i) => { const X = 484 + i * 256; x.fillStyle = FARBE.feld; x.fillRect(X, 426, 248, 76); x.fillStyle = FARBE.matt; x.font = FONT(600, 20); x.fillText(a, X + 16, 446); x.fillStyle = i === 2 && f < 0.2 ? FARBE.rot : FARBE.text; x.font = FONT(700, 32); x.fillText(b, X + 16, 478); });
            x.fillStyle = FARBE.linie; x.fillRect(996, 496, 248, 6); x.fillStyle = f < 0.2 ? FARBE.rot : FARBE.tuerkis; x.fillRect(996, 496, 248 * f, 6);
            // Pads
            x.fillStyle = FARBE.matt; x.font = FONT(600, 24); x.fillText('LANDEPAD', 484, 532);
            for (const p of PAD_FOLGE) { const k = K.find(q => q.id === 'pad:' + p), sel = p === w.pad, passt = I.padPasst(p, w.schiff), belegt = st.shipAt === 'hangar' && st.shipPad === p, ueber = passt && T.ueber === k.id; eckig(x, k.x, k.y, k.w, k.h, 10); x.fillStyle = sel ? '#0f3b38' : ueber ? FARBE.feld2 : FARBE.feld; x.fill(); x.lineWidth = ueber ? 4 : sel ? 3.5 : 1.5; x.strokeStyle = sel || ueber ? FARBE.tuerkis : FARBE.linie; x.stroke();
                x.textAlign = 'center'; x.fillStyle = passt ? (sel ? FARBE.tuerkis : FARBE.text) : '#50616a'; x.font = FONT(700, 36); x.fillText(p, k.x + 44, k.y + 35); x.fillStyle = belegt ? FARBE.orange : passt ? FARBE.matt : '#50616a'; x.font = FONT(600, 17); x.fillText(p === 'B1' ? 'FRACHTER' : belegt ? 'BELEGT' : passt ? 'FREI' : 'ZU KLEIN', k.x + 44, k.y + 70); } x.textAlign = 'left';
            // Hinweis und großer Knopf
            const t = tat(), k = K.find(q => q.id === 'los'); x.fillStyle = FARBE.matt; passend(x, t.hinweis, 484, 676, 760, 500, 25);
            if (t.fort != null) { eckig(x, k.x, k.y, k.w, k.h, 12); x.fillStyle = FARBE.feld; x.fill(); x.save(); x.clip(); x.fillStyle = '#7a4d12'; x.fillRect(k.x, k.y, k.w * t.fort, k.h); x.restore(); x.lineWidth = 2.5; x.strokeStyle = FARBE.orange; x.stroke(); x.fillStyle = FARBE.text; x.textAlign = 'center'; x.font = FONT(700, 34); x.fillText(t.text, k.x + k.w / 2, k.y + k.h / 2 + 2); x.textAlign = 'left'; }
            else knopfMalen(x, T, k, { farbe: t.farbe || FARBE.tuerkis, groesse: 38, voll: true });
        } });
    T.wahl = W; T.schirmFuer = o => { o.material = new THREE.MeshBasicMaterial({ map: T.t }); T.netz(o); };
    return T;
}

// Bild eines Schiffs für den Bildschirm: einmal gerendert, neu sobald das fertige Modell geladen oder der Eigenbau geändert ist
const BILDER = {}; let NR = 0;
// lack: nur bei Tierschiffen, sonst gilt der Lack aus dem Spielstand. Je Lack ein Bild
export function schiffBild(I, id, lack = lackVon(I.G.state, id)) {
    const G = I.G, r = G.renderer, jetzt = performance.now(), platz = lack ? id + '/' + lack : id, key = id === 'eigen' ? JSON.stringify((G.state.bau || {}).teile || []) : platz, alt = BILDER[platz]; if (!r) return null;
    if (alt && alt.key === key && (alt.quelle !== 'code' || jetzt - alt.zeit < 3000)) return alt;
    if (!I.inside && !I.G.ort && !alt) return null;
    const m = buildShip(id, lack || undefined), quelle = m.userData.quelle; if (alt && alt.key === key && quelle === alt.quelle) { alt.zeit = jetzt; return alt; }
    const B = 1140, H = 450, S = new THREE.Scene(); S.environment = I.grundEnv || I.scene.environment; S.add(m, new THREE.HemisphereLight(0xdfeaff, 0x2a3034, 1.6)); const l = new THREE.DirectionalLight(0xffffff, 3.2); l.position.set(-3, 5, 4); S.add(l); const l2 = new THREE.DirectionalLight(0x2ee6c5, 1.4); l2.position.set(4, 1, -4); S.add(l2);
    const bb = new THREE.Box3().setFromObject(m), mitte = bb.getCenter(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(22, B / H, 0.5, 900), richtung = new THREE.Vector3(-0.92, 0.42, 0.72).normalize();
    // so nah, dass alle Ecken der Hüllbox ins Bild passen (oben bleibt Platz für den Namen)
    { const q = new THREE.Vector3(), o = new THREE.Object3D(); o.position.copy(richtung); o.lookAt(0, 0, 0); cam.position.copy(richtung); cam.lookAt(0, 0, 0); const inv = cam.quaternion.clone().invert(), ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect; let w = 1;
      for (let i = 0; i < 8; i++) { q.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).sub(mitte).applyQuaternion(inv); w = Math.max(w, Math.abs(q.x) / (tx * 0.9) + q.z, Math.abs(q.y) / (ty * 0.74) + q.z); }
      w *= 0.8; cam.position.copy(mitte).addScaledVector(richtung, w); const auf = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.position.addScaledVector(auf, w * ty * 0.13); cam.updateMatrixWorld(); }
    const rt = new THREE.WebGLRenderTarget(B, H, { samples: 4 }), px = new Uint8Array(B * H * 4), c0 = r.getClearColor(new THREE.Color()), a0 = r.getClearAlpha(), z0 = r.getRenderTarget(), sch = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(S, cam); r.readRenderTargetPixels(rt, 0, 0, B, H, px); r.setRenderTarget(z0); r.setClearColor(c0, a0); r.shadowMap.autoUpdate = sch; rt.dispose();
    const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d'), D = x.createImageData(B, H), T = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * Math.pow(1 - Math.exp(-i / 255 * 2.2), 1 / 2.2) * 1.06);   // linear → Bildschirm, helle Stellen weich
    for (let y = 0; y < H; y++) for (let i = 0; i < B; i++) { const a = ((H - 1 - y) * B + i) * 4, b = (y * B + i) * 4; D.data[b] = T[px[a]]; D.data[b + 1] = T[px[a + 1]]; D.data[b + 2] = T[px[a + 2]]; D.data[b + 3] = px[a + 3]; } x.putImageData(D, 0, 0);
    return BILDER[platz] = { c, key, quelle, zeit: jetzt, nr: ++NR };
}
