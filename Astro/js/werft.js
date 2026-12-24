// Astro räumt auf – Nordstern-Werft (Teil 12): zweite Station mit Händler Biber, der Schiffe nach Tieren baut.
// Die Station steht in der Außenwelt. Astro läuft hier in der echten Welt (kein eigener Innenraum wie auf Depot-01), Daten in js/daten/werft.js, Modelle aus
// werkstatt/werft.py. Laufen, Landen und Starten stehen in js/ort.js, hier alles, was nur die Werft hat: Halle, Biber, Docks, Probeflug und Fähre.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { ORT, ARM, armWinkel, HALLE, TORE, TOR_HALB, FAEHRDOCK, RUND, FEST, GELAENDER, KOERPER, DOCKS, TAFEL, PAD_Z } from './daten/werft.js';
import { ERZ, kistenText } from './daten/erz.js';
import { ankaufWert, waren } from './daten/ankauf.js';
import { preisMit } from './handelstafeln.js';
import { BORD } from './daten/schiffsraeume.js';
import { ladeModell } from './kern/asset.js';
import { raumlicht, LampenWahl } from './kern/oberflaeche.js';
import { Ort, RADIUS, STUFE } from './ort.js';
import { spielMaterialien, eigenLicht, SHIPS } from './ships.js';
import { Tafel, FARBE, FONT, knopfMalen, eckig, passend, schiffBild, lackKnoepfe, lackMalen } from './tafeln.js';
import { LACKE, RUMPF, lackDef, lackVon } from './daten/lack.js';
import { Umlackierung, lackieren } from './lack.js';
import { pendelschiff } from './padleben.js';
import { Werftleben } from './werftleben.js';
import { AIRLOCK } from './station.js';

const NAH = 420, FAHRT = 13;
const LAMPEN = 8, MASTEN = [[14.9, 44], [12.9, 80]];                  // Lampen, die gleichzeitig aufs Deck scheinen; Masten im Armrahmen [x, z]
const GLUT = { leucht_tuerkis: 1.25, leucht_licht: 2.6, leucht_bernstein: 1.7 };         // Leuchtlinien auf der Werft
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), _n = V(), fmt = n => Math.round(n).toLocaleString('de-DE');
const M = new THREE.Vector3(...ORT), WER = { n: 'Biber', job: 'Nordstern-Werft', id: 'biber' };
const SIN = [], COS = []; for (let i = 0; i < 10; i++) { SIN[i] = Math.sin(armWinkel(i / 2)); COS[i] = Math.cos(armWinkel(i / 2)); }       // halbe Arme = Lücken dazwischen
const inArm = (i, x, z) => { const s = SIN[i * 2], c = COS[i * 2]; return [x * c - z * s, x * s + z * c]; }, ausArm = (i, x, z) => { const s = SIN[i * 2], c = COS[i * 2]; return [x * c + z * s, -x * s + z * c]; };
const breit = z => { for (let i = 0; i < ARM.length - 1; i++) if (z >= ARM[i][1] && z <= ARM[i + 1][1]) return ARM[i][0] + (ARM[i + 1][0] - ARM[i][0]) * (z - ARM[i][1]) / (ARM[i + 1][1] - ARM[i][1]); return -1; };
const imKasten = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

export class Werft extends Ort {
    constructor(G) {
        super(G, { kennung: 'werft', pad: 'WERFT', name: 'Nordstern-Werft', kurz: 'Werft', figur: 'Biber', farbe: '#c9b6fb', M, wer: WER, weite: 130, start: [0, 9, Math.PI], haendler: { id: 'biber', titel: 'Biber · Schiffe nach Tieren gebaut', stimme: 0.95, kauf: S => `Gute Wahl! ${S.id === 'l3' ? 'Deine' : 'Dein'} ${S.name} steht auf dem Besucherpad, frisch lackiert in „${lackDef(S.id, lackVon(G.state, S.id)).name}“. Einmal geradeaus durchs Tor. Und füttere ${S.id === 'l3' ? 'sie' : 'ihn'} mit Schrott!` },
            texte: { landen: 'Auf der Nordstern-Werft landen', steht: 'steht am Besucherpad der Werft', holen: 'Aufs Besucherpad stellen', hallo: 'Willkommen auf der Nordstern-Werft! Ich bin Biber. Ich schaue mir Tiere an und baue Schiffe daraus. Komm rein in die Kuppel!',
            aufgesetzt: 'Auf der Nordstern-Werft aufgesetzt – Schwerkraft an', anflug: 'Landehilfe: Anflug auf die Nordstern-Werft', gelandet: 'Gelandet auf dem Besucherpad',
            probe: 'Drei Minuten, dann reden wir über den Preis!', probeEnde: 'Fliegt sich wie von selbst, oder?' } });
        this.fahrt = null; this.koerper = KOERPER.slice(); this.muster = {}; this.umlackierungen = []; this.group.updateMatrixWorld(true);
        this.lampenBauen(); this.laden(); this.torvorhaenge(); this.belegschaft = new Werftleben(this); DOCKS.forEach(d => this.tafelBauen(d));
        for (const d of DOCKS) if (d.schiff) this.schiffe[d.arm] = this.schiffStellen(d.arm, d.schiff);
    }
    // ---------- Modelle ----------
    laden() {
        ladeModell('werft').then(m => { if (!m) return; spielMaterialien(m, 'l3'); const lod = this.lod = new THREE.LOD(); [0, 260, 620].forEach((d, i) => { const o = m.getObjectByName('AUSSEN_LOD' + i); if (o) { o.removeFromParent(); lod.addLevel(o, d); } });
            this.einrichten(lod, { eigen: 0.17, licht: this.deckLicht }); this.group.add(lod); });
        this.halle = ladeModell('werft-halle').then(m => { if (!m) return; spielMaterialien(m, 'l3'); const teile = {}; for (const o of [...m.children]) teile[o.name] = o; const h = teile.HALLE; this.einrichten(h, { eigen: 0.45, licht: this.hallenLicht }); h.traverse(o => { o.castShadow = false; }); this.halleModell = h; this.nahTeile.add(h); this.biberBauen(teile); });
    }
    // Lampen der Werft: Sie beleuchten nur die Werft selbst (js/kern/oberflaeche.js) und geben Glanzlichter auf Boden und Wänden. In der Halle ein Leuchterring,
    // draußen Masten an den Docks und Leuchten über den Toren. Draußen zählen immer die nächsten LAMPEN Stück, die letzte blendet weich aus.
    lampenBauen() {
        const H = [], D = [], hin = (L, x, y, z, f, s, w) => L.push({ p: V(x, y, z).add(M), f, s, w }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; hin(H, Math.sin(a) * 7.2, 10.2, Math.cos(a) * 7.2, i % 2 ? 0xffe3c0 : 0xe6f0ff, 170, 34); } hin(H, 0, 3.3, 0, 0xffd9ae, 7, 9);
        for (let i = 0; i < 5; i++) { const [a, b] = ausArm(i, 0, 7); hin(D, a, 10.2, b, 0xffe9d0, 130, 34); for (const [x, z] of MASTEN) for (const q of [-1, 1]) { const [u, v] = ausArm(i, q * x, z); hin(D, u, 5.7, v, 0xffecd2, 140, 22); } }
        for (const g of TORE) { const w = g * Math.PI / 180; for (const r of [18.6, 24.4]) hin(D, Math.sin(w) * r, 3.9, Math.cos(w) * r, 0xeaf2ff, 45, 12); }
        this.hallenLicht = raumlicht(H); this.lampen = new LampenWahl(D, this.G.settings && this.G.settings.quality === 'low' ? 4 : LAMPEN); this.deckLicht = this.lampen.licht;
    }
    // Materialien der Werft: eigenes Exemplar, etwas eingebackenes Licht, die Lampen, ruhigere Leuchtlinien
    einrichten(o, { eigen, licht }) {
        const neu = this.werftMat = this.werftMat || new Map(), in_ = o; in_.traverse(q => { if (!q.isMesh) return; const k = q.material.uuid + eigen; let n = neu.get(k); if (!n) { n = q.material.clone(); neu.set(k, n); if (n.vertexColors) { eigenLicht(n, eigen); if (n.isFlaeche) n.lampen = licht; } const g = GLUT[n.name]; if (g) n.emissiveIntensity = g; } q.material = n; });
    }
    // Spiegelungen in der Halle: einmal ein Rundumbild aus der Hallenmitte (Leuchter, Kuppel, Tore), sonst spiegelt der Boden nur das schwarze All
    spiegeln() {
        if (this.spiegel || !this.biber || !this.lod) return; this.spiegel = this.rundumbild(V(0, 4.6, 0), [this.holo, this.biber]); for (const o of [this.halleModell, this.biber]) o.traverse(q => { if (q.isMesh && q.material.isFlaeche) { q.material.envMap = this.spiegel; q.material.envMapIntensity = 0.85; q.material.needsUpdate = true; } });
    }
    biberBauen(T) {
        const b = this.biber = new THREE.Group(), k = this.biberTeile = { kopf: T.BIBER_KOPF, schwanz: T.BIBER_SCHWANZ, l: T.BIBER_ARM_L, r: T.BIBER_ARM_R }; b.add(T.BIBER_KOERPER, ...Object.values(k)); k.kopf.position.set(0, 1.07, 0); k.schwanz.position.set(0, 0.42, -0.34); k.l.position.set(0.4, 0.93, 0); k.r.position.set(-0.4, 0.93, 0);
        const mat = new Set(); b.traverse(o => { if (o.isMesh) mat.add(o.material); }); const neu = new Map([...mat].map(m => { const n = m.clone(); if (n.vertexColors) eigenLicht(n, 0.12); if (n.isFlaeche) n.lampen = this.hallenLicht; return [m, n]; })); b.traverse(o => { if (o.isMesh) o.material = neu.get(o.material); });
        b.scale.setScalar(1.22); this.nahTeile.add(b); this.rede = 0; this.biberGier = 0; this.klatsch = 4;
        // Schwebendes Schiff über dem Tresen
        const holo = this.holo = new THREE.Group(); holo.position.y = 3.35; holo.scale.setScalar(0.27); this.nahTeile.add(holo); this.holoMat = new THREE.MeshBasicMaterial({ color: 0x2ee6c5, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
    }
    holoLaden() {
        if (!this.holo || this.holo.children.length) return; const w = this.schiffe[1].huelle; if (w.userData.quelle !== 'glb') return; const g = []; const o2 = w.getObjectByName('L3_LOD2'); if (!o2) return;
        o2.traverse(o => { if (o.isMesh) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), P = q.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) a.set([P.getX(i), P.getY(i) - 2.6, P.getZ(i)], i * 3); const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.push(n); } });
        const o = new THREE.Mesh(mergeGeometries(g), this.holoMat); o.castShadow = false; this.holo.add(o);
    }
    // Luftvorhang in den Toren: ein Körper mit wanderndem Muster
    torvorhaenge() {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#04181a'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 46; i++) { const y = (i * 53) % 256, h = 1 + (i * 7) % 5; x.fillStyle = `rgba(90,235,220,${0.08 + (i % 5) * 0.05})`; x.fillRect(0, y, 64, h); }
        const t = this.vorhangT = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
        const g = mergeGeometries(TORE.map(w => new THREE.PlaneGeometry(5.36, 3.7).translate(0, 1.85, 21.4).rotateY(w * Math.PI / 180))), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = false; this.nahTeile.add(m);
    }
    // ---------- Schiffe auf den Armen ----------
    platzLage(arm, laenge) { const [x, z] = ausArm(arm, 0, PAD_Z(laenge)); return { x, z, gier: armWinkel(arm) }; }
    schiffStellen(arm, id, lack = arm ? this.musterVon(id) : lackVon(this.G.state, id)) { const s = super.schiffStellen(arm, id, lack), z = s.z = PAD_Z(s.laenge), r = s.breite; s.koerper = [arm, -r, 0, z - s.laenge / 2, r, s.hoch, z + s.laenge / 2]; return s; }
    // wechselt das Schiff auf dem Besucherpad, sind die Lackdrohnen dort fertig
    eigenesZeigen() { const vor = this.schiffe[0]; super.eigenesZeigen(); if (vor && this.schiffe[0] !== vor) this.umlackierungen = this.umlackierungen.filter(u => { if (u.arm === 0) u.u.ende(); return u.arm !== 0; }); }
    // ---------- Lackfarben ----------
    // Lack des Ausstellungsschiffs: was Astro an der Tafel gewählt hat, sonst der eigene, sonst ab Werft
    musterVon(id) { return LACKE[id] ? this.muster[id] || lackVon(this.G.state, id) : null; }
    // Schiff auf einem Arm in einen anderen Lack bringen; in Sichtweite fliegen die Lackdrohnen, sonst ist es gleich fertig
    farbWechsel(arm, lack) {
        const s = this.schiffe[arm]; if (!s || !lackDef(s.id, lack)) return; const lauf = this.umlackierungen.find(u => u.arm === arm); if (lauf) { lauf.u.ende(); this.umlackierungen.splice(this.umlackierungen.indexOf(lauf), 1); }
        const von = s.huelle.userData.lack; if (von === lack) return; s.huelle.userData.lack = lack; if (!this.nahTeile.visible || !this.lackDrohne || s.huelle.userData.quelle !== 'glb') { lackieren(s.huelle, s.id, lack); return; }
        this.umlackierungen.push({ arm, s, u: new Umlackierung(this.G, { eltern: s.g, huelle: s.huelle, schiff: s.id, von, nach: lack, laenge: s.laenge, breite: RUMPF[s.id][0], hoehe: RUMPF[s.id][1], drohne: this.lackDrohne }) });
    }
    // Farbe am Ausstellungsschiff ansehen
    musterWaehlen(id, lack) { const d = DOCKS.find(q => q.schiff === id), st = this.G.state; if (!d || !lackDef(id, lack) || this.probe) return; const P = st.lackProbe || (st.lackProbe = []); for (const l of [this.musterVon(id), lack]) if (!P.includes(id + '/' + l)) P.push(id + '/' + l); this.muster[id] = lack; this.farbWechsel(d.arm, lack); this.G.sound.tone(520, 0.08, 'triangle', 0.08, 1.4, 0.05); }
    // eigenes Tierschiff umlackieren, gratis. Nicht, solange es im All treibt
    umlackieren(id, lack) {
        const G = this.G, st = G.state, l = lackDef(id, lack); if (!l || l.id !== lack || !(st.ships || []).includes(id) || lackVon(st, id) === lack) return false; if (st.shipSel === id && st.shipAt === 'space') { G.ui.flash('Dein Schiff ist draußen. Bring es erst zur Werft.'); G.sound.deny(); return false; }
        this.muster[id] = lack; st.shipLack = { ...(st.shipLack || {}), [id]: lack }; st.stat.lack = (st.stat.lack || 0) + 1; const d = DOCKS.find(q => q.schiff === id), P = st.lackProbe || (st.lackProbe = []); if (!P.includes(id + '/' + lack)) P.push(id + '/' + lack); if (d) this.farbWechsel(d.arm, lack); if (this.schiffe[0] && this.schiffe[0].id === id) this.farbWechsel(0, lack);
        if (st.shipSel === id && st.shipAt === 'hangar' && st.shipPad) G.interior.setHangarShip(id, st.shipPad); G.sound.buy(); G.ui.flash(`${G.shipDef(id).name}: Lack „${l.name}“`, true); this.rede = 2; G.save(); return true;
    }
    // ---------- Tafeln an den Docks ----------
    tafelBauen(d) {
        const G = this.G, def = d.schiff ? G.shipDef(d.schiff) : null, meins = () => def && (G.state.ships || []).includes(d.schiff);
        const eigen = () => !d.arm && G.state.shipAt === 'werft' && LACKE[G.state.shipSel] ? G.state.shipSel : null, anders = () => meins() && lackVon(G.state, d.schiff) !== this.musterVon(d.schiff);
        const knoepfe = () => !d.arm && eigen() ? lackKnoepfe(eigen(), 60, 560, 110, l => this.umlackieren(eigen(), l), l => `Umlackieren: ${l.name}`) : !def ? [] : [{ id: 'kauf', x: 40, y: 590, w: 540, h: 96, text: meins() ? 'AUSBAU UND DATEN' : `KAUFEN · ${fmt(def.price)} ★`, tipp: meins() ? 'Ausbau ansehen' : 'Kauf bei Biber ansehen', act: () => G.showShips(SHIPS.indexOf(def)) }, { id: 'probe', x: 620, y: 590, w: 540, h: 96, text: anders() ? 'MEIN SCHIFF SO LACKIEREN' : meins() ? 'DAS IST DEIN LACK' : 'PROBEFLUG · 3 MINUTEN', an: !meins() || anders(), tipp: meins() ? 'Dein Schiff umlackieren (gratis)' : 'Probeflug starten', act: () => meins() ? this.umlackieren(d.schiff, this.musterVon(d.schiff)) : this.probeStart(d.schiff) }, ...lackKnoepfe(d.schiff, 770, 236, 84, l => this.musterWaehlen(d.schiff, l))];
        const T = new Tafel({ name: 'werft-' + d.arm, art: 'werft', breite: TAFEL.breite, hoehe: TAFEL.hoehe, px: 1200, reichweite: 5, tipp: () => '', knoepfe,
            stand: () => { const st = G.state, b = def && schiffBild(G.interior, d.schiff, this.musterVon(d.schiff)); return [def ? this.musterVon(d.schiff) : eigen() && lackVon(st, eigen()), anders(), meins(), st.credits >= (def ? def.price : 0), d.arm ? '' : st.shipAt + st.shipSel, b ? b.nr : 0, d.schiff && st.shipSel].join('/'); },
            malen: (x, T) => {
                x.fillStyle = FARBE.grund; x.fillRect(0, 0, T.W, T.H); x.fillStyle = FARBE.feld; x.fillRect(0, 0, T.W, 118); x.fillStyle = FARBE.tuerkis; x.fillRect(0, 114, T.W, 4); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = FARBE.text; x.font = FONT(700, 74); x.fillText(def ? def.name.toUpperCase() : d.titel, 40, 62);
                x.textAlign = 'right'; x.fillStyle = d.stand ? FARBE.orange : FARBE.tuerkis; x.font = FONT(700, 40); x.fillText(d.stand || (d.arm ? 'AUSSTELLUNG' : 'NORDSTERN-WERFT'), T.W - 40, 64); x.textAlign = 'left';
                if (!d.arm) { const st = G.state, da = st.shipAt === 'werft' && G.shipDef(st.shipSel); x.fillStyle = FARBE.text; x.font = FONT(700, 60); x.fillText(da ? da.name : 'Pad ist frei', 60, 240); x.fillStyle = FARBE.matt; x.font = FONT(500, 42); (da ? ['Dein Schiff ist betankt und startklar.', 'Einsteigen: über die Rampe oder direkt am Rumpf.', ...(eigen() ? [] : ['Geradeaus durch das Tor: Biber und seine Tierschiffe'])] : ['Lande hier mit deinem Schiff.', 'Die Landehilfe übernimmt ab 60 Metern.']).forEach((t, i) => x.fillText(t, 60, 330 + i * 60)); if (eigen()) { lackMalen(x, T, eigen(), lackVon(st, eigen())); x.fillStyle = FARBE.matt; x.font = FONT(500, 34); x.fillText('Umlackieren ist für', 640, 590); x.fillText('Bibers Kunden gratis.', 640, 636); } else if (!da) { x.fillStyle = FARBE.tuerkis; x.font = FONT(600, 42); x.fillText('Geradeaus durch das Tor: Biber und seine Tierschiffe', 60, 560); } return; }
                if (!def) { tierBild(x, d.tier, 860, 390, 300, 'rgba(46,230,197,.85)'); x.fillStyle = FARBE.text; d.bau.forEach((t, i) => { x.font = FONT(i ? 500 : 700, i ? 38 : 48); passend(x, t, 50, 210 + i * 78, 620, i ? 500 : 700, i ? 38 : 48); }); x.fillStyle = FARBE.orange; x.fillRect(50, 600, 1100, 14); x.fillStyle = FARBE.feld2; x.fillRect(50 + 1100 * 0.6, 600, 1100 * 0.4, 14); x.fillStyle = FARBE.matt; x.font = FONT(500, 36); x.fillText('Biber baut noch. Schau später wieder vorbei.', 50, 660); return; }
                const b = schiffBild(G.interior, d.schiff, this.musterVon(d.schiff)); eckig(x, 40, 140, 700, 290, 16); x.fillStyle = '#0d1e22'; x.fill(); if (b) { x.save(); x.clip(); x.drawImage(b.c, 20, 145, 740, 292); x.restore(); } tierBild(x, d.tier, 660, 200, 44, 'rgba(46,230,197,.9)'); lackMalen(x, T, d.schiff, this.musterVon(d.schiff));
                const alt = G.state.shipSel !== d.schiff && G.shipDef(G.state.shipSel); if (alt) { x.fillStyle = FARBE.matt; x.font = FONT(600, 22); x.fillText('ZUM VERGLEICH', 770, 372); x.fillStyle = FARBE.text; passend(x, `${alt.name}: ${fmt(alt.cargo)} Teile · ${alt.speed} m/s`, 770, 406, 390, 600, 28); }
                def.specs.forEach(([a, w], i) => { const X = 40 + (i % 3) * 380, Y = 446 + Math.floor(i / 3) * 66; x.fillStyle = FARBE.feld; x.fillRect(X, Y, 368, 58); x.fillStyle = FARBE.matt; x.font = FONT(600, 20); x.fillText(a.toUpperCase(), X + 14, Y + 17); x.fillStyle = FARBE.text; passend(x, w, X + 14, Y + 41, 344, 700, 27); });
                for (const k of T.knoepfe()) if (!k.lack) knopfMalen(x, T, k, { farbe: k.id === 'kauf' ? FARBE.tuerkis : FARBE.orange, groesse: 42, voll: k.id === 'kauf' });
            } });
        const m = T.schirm(), [x, z] = ausArm(d.arm, TAFEL.x, TAFEL.z); m.position.set(x, TAFEL.y, z); m.rotation.y = armWinkel(d.arm) + Math.PI; this.nahTeile.add(m); this.tafeln.push(T);
    }
    // ---------- Boden und Hindernisse zum Laufen ----------
    boden(x, z) {
        const r = Math.hypot(x, z); let h = r < HALLE.deck ? 0 : null; const b = this.G.bord.hoeheAussen(x, z); if (b != null && b <= this.pos.y + STUFE) return b; if (h != null) return h;
        for (let i = 0; i < 5; i++) { const [a, c] = inArm(i, x, z); if (c > 19 && Math.abs(a) < breit(c)) return 0; } const [a, c] = inArm(0.5, x, z); return imKasten(FAEHRDOCK.r, a, c) ? 0 : null;
    }
    // Kreis um (x, z) frei?
    frei(x, z) {
        const r = Math.hypot(x, z), p = RADIUS; if (this.G.bord.sperrt(x, z)) return false; if (r < HALLE.tresen + p) return false; if (this.pos.y < 1 && this.belegschaft.sperrt(x, z, p)) return false;
        if (r > HALLE.innen - p && r < HALLE.aussen + p && !TORE.some(g => { const w = g * Math.PI / 180, q = x * Math.cos(w) - z * Math.sin(w), l = x * Math.sin(w) + z * Math.cos(w); return l > 0 && Math.abs(q) < TOR_HALB - p; })) return false;
        if (r < HALLE.innen) { for (const [g, d, rr] of RUND) { const w = g * Math.PI / 180; if (Math.hypot(x - Math.sin(w) * d, z - Math.cos(w) * d) < rr + p) return false; } return true; }
        if (this.pos.y > 0.15 && this.G.bord.hoeheAussen(x, z) != null) return true;
        for (let i = 0; i < 5; i++) { const [a, c] = inArm(i, x, z); if (c < 19 || Math.abs(a) > 19) continue;
            for (const f of FEST) if (f[0] === i && a > f[1] - p && a < f[3] + p && c > f[2] - p && c < f[4] + p) return false;
            if (c > GELAENDER[0] - p && c < GELAENDER[1] + p && Math.abs(Math.abs(a) - breit(c) + 0.9) < p + 0.05) return false;
            const s = this.schiffe[i]; if (s) { const D = BORD[s.id], zz = c - s.z - (D && D.versatz || 0); for (const q of D ? D.aussen : [[-s.koerper[4], -s.laenge / 2, s.koerper[4], s.laenge / 2]]) if (a > q[0] - p && a < q[2] + p && zz > q[1] - p && zz < q[3] + p) return false; } }
        { const [a, c] = inArm(0.5, x, z); if (c > 24.5 && c < 36 && Math.abs(Math.abs(a) - 4.3) < p + 0.05) return false; }
        return true;
    }
    get drin() { return Math.hypot(this.pos.x, this.pos.z) < HALLE.innen + 0.8; }
    // Luft leer: zurück in die Halle
    rein() { this.pos.set(0, 0, 9); this.vel.set(0, 0, 0); this.G.player.yaw = 0; }
    // ---------- Landen und Starten mit dem eigenen Schiff ----------
    // Punkt über dem Pad, auf dem man landen soll (Zielmarke)
    markenPunkt() { const [x, z] = ausArm(this.probe ? this.probe.arm : 0, 0, 62); return V(x, 9, z).add(M); }
    kannLanden() { const F = this.G.flight, a = this.probe ? this.probe.arm : 0, [x, z] = ausArm(a, 0, 62); return F.holder.position.distanceTo(_p.set(x, 8, z).add(M)) < 48 + F.radius; }
    // Ausstellungsschiff für den Probeflug (js/ort.js)
    ausstellung(id) { const d = DOCKS.find(d => d.schiff === id); return d ? { platz: d.arm, dock: d.dock, probe: d.probe } : null; }
    // ---------- Fähre ----------
    faehre(hin) {
        const G = this.G, st = G.state; if (this.fahrt || this.probe) return; if (st.betrieb && st.betrieb.reise) { G.ui.flash('Die Fähre wartet, bis die Station angekommen ist'); G.sound.deny(); return; } if (G.interior.lift) { G.ui.flash('Gleich – der Lift fährt noch'); G.sound.deny(); return; }
        G.bedienung.aus(); this.fahrtStart(hin);
    }
    fahrtStart(hin) {
        const G = this.G, f = document.getElementById('fade'); f.classList.add('on'); G.sound.door();
        this.fahrt = { hin, t: -0.6, blende: false }; setTimeout(() => { if (!this.fahrt) return; if (!this.schiffchen) { this.schiffchen = pendelschiff(G); G.scene.add(this.schiffchen); } this.schiffchen.visible = true; this.an = true; G.inside = true; G.interior.inside = false; G.interior.draussen = null; this.pos.set(0, -200, 0); document.body.classList.add('inside'); G.gfx.setInside(null); this.fahrt.los = true; f.classList.remove('on'); }, 450);
    }
    fahrtUpdate(dt) {
        const F = this.fahrt, G = this.G, cam = G.camera, s = this.schiffchen; if (!F.los) return; F.t += dt; const halb = FAHRT / 2, erste = F.t < halb, k = Math.max(0, erste ? F.t / halb : (F.t - halb) / halb), abDepot = F.hin === erste;
        // zwei Einstellungen: Ablegen und Anlegen, dazwischen kurzes Abblenden
        const w = FAEHRDOCK.winkel, dock = _p.set(Math.sin(w) * FAEHRDOCK.schiff, -1, Math.cos(w) * FAEHRDOCK.schiff).add(M).clone(), nw = V(Math.sin(w), 0, Math.cos(w)), mitte = G.station.group.localToWorld(V(0, 0, 0)), weit = mitte.clone().sub(dock).normalize(), depot = mitte.clone().addScaledVector(weit, -112).add(V(0, 22, 0)), e = erste ? k * k : 1 - (1 - k) * (1 - k);
        const nahP = abDepot ? depot : dock, raus = abDepot ? weit.clone().negate() : nw.clone().addScaledVector(weit, 0.55).normalize(), weg = (erste ? e : 1 - e) * 170, q = nahP.clone().addScaledVector(raus, weg); q.y += Math.sin(Math.min(1, weg / 170) * Math.PI) * 9; const bug = erste ? raus : raus.clone().negate(); s.position.copy(q); s.lookAt(_p.copy(q).add(bug)); s.rotateZ(Math.sin(G.werftUhr = (G.werftUhr || 0) + dt) * 0.03);
        const quer = V(bug.z, 0, -bug.x), nah = weg < 60; if (abDepot) cam.position.copy(nahP).addScaledVector(raus, 78).addScaledVector(quer, erste ? 20 : -20).add(V(0, 9, 0)); else cam.position.copy(nahP).addScaledVector(raus, erste ? 26 + weg * 0.62 : 20 + weg * 0.7).addScaledVector(quer, 17).add(V(0, 7.5, 0)); cam.up.set(0, 1, 0); cam.lookAt(_p.copy(q).add(V(0, 1.5, 0)).lerp(nahP, nah ? 0.12 : 0.25)); G.player.pos.copy(cam.position); cam.getWorldDirection(G.player.dir);
        const f = document.getElementById('fade'), dunkel = Math.abs(F.t - halb) < 0.45 || F.t > FAHRT - 0.4; f.classList.toggle('on', dunkel); this.near = G.interior.near = { label: 'Fahrt überspringen', act: () => { F.t = Math.max(F.t, FAHRT - 0.4); } }; if (F.t >= FAHRT) this.fahrtEnde();
    }
    fahrtEnde() {
        const G = this.G, st = G.state, hin = this.fahrt.hin; this.fahrt = null; this.schiffchen.visible = false; document.getElementById('fade').classList.remove('on'); st.stat.faehre = (st.stat.faehre || 0) + 1; const w = FAEHRDOCK.winkel;
        if (hin) { this.betreten(Math.sin(w) * 31, Math.cos(w) * 31, w); G.sound.door(); G.save(); return; }
        const zurueck = st.shipAt === 'werft' ? G.shipDef(st.shipSel) : null; this.weg(); if (zurueck) { st.shipAt = 'hangar'; st.shipPad = null; this.eigenesZeigen(); G.interior.setHangarShip(null); } G.player.pos.copy(AIRLOCK); G.betretenDepot(); if (zurueck) setTimeout(() => G.ui.radio(`Dein Schiff (${zurueck.name}) ist im Lager von Depot-01. Ruf es an jedem Schiffsterminal.`, WER), 1500);
    }
    // ---------- Biber ----------
    reden() {
        const G = this.G, st = G.state; this.rede = 2.5; G.sound.voice(0.95, 6); st.stat.biber = (st.stat.biber || 0) + 1; const S = SHIPS.filter(s => s.haendler === 'biber');
        const spruch = st.stat.biber === 1 ? 'Moin! Ich bin Biber. Die Natur baut seit Millionen Jahren die besten Maschinen. Ich schau nur ab.' : pick(['Eine Libelle steht in der Luft still und ist im nächsten Moment weg. Genau das wollte ich.', 'Der Skorpion ist fertig! Eine Schere, ein Bohrer und im Schwanz eine Harpune. Der Schwanz hat mich drei Nächte gekostet.', 'Zerleg mal einen Funksatelliten mit dem Skorpion. Du bleibst einfach sitzen und hältst die Maustaste.', 'Der Wal ist fertig! Mein größtes Tier. Vier Drohnen auf den Flossen, und an Bord passen 500 Kisten.', 'Weißt du, wie ein Wal frisst? Maul auf, durch die Wolke, fertig. Genau so fliegst du ihn.', 'Setz dich im Wal mal abends aufs Panoramadeck. Kaffee, Sessel, Erde. Mehr brauchst du nicht.', 'Metall! Ich brauche immer Metall. Eisen, Kupfer, Titan, als Barren. Ich zahl gut, nur nicht für hundert Kisten auf einmal.', 'Mein Weiß ist dir zu brav? An jeder Docktafel stehen vier Farben. Drück drauf, meine Lackdrohnen freuen sich.', 'Schon alle Lehrlinge abgeklatscht? Sechs Stück. Den Lilanen findest du immer bei den Pflanzen.', 'Fass ruhig alles an. Nur nicht meinen Schwanz, der ist frisch poliert.']);
        G.dialog(`<div class="ship-dlg"><small style="color:var(--mut)">Biber · Nordstern-Werft</small><h2 style="margin:0">Schiffe nach Tieren gebaut</h2><p style="margin:0">„${spruch}“</p><div class="ship-tabs">${S.map(s => `<button type="button" class="btn pri" data-ship="${SHIPS.indexOf(s)}" style="font-size:15px;padding:9px 12px;text-align:center">${s.name}</button>`).join('')}${DOCKS.filter(d => d.bau).map(d => `<button type="button" class="btn" disabled style="opacity:.55;cursor:default;font-size:15px;padding:9px 12px;text-align:center">${d.titel[0] + d.titel.slice(1).toLowerCase()} · im Bau</button>`).join('')}</div>${this.metallHtml()}${meineSchiffe(G)}<button type="button" class="btn pri" data-act="ok">Bis später, Biber</button></div>`);
    }
    // ---------- Jedes Bild auf der Werft ----------
    update(dt) { if (this.fahrt) this.fahrtUpdate(dt); else super.update(dt); }
    // Biber kauft Metall für seine Schiffe: Barren aus Eisen, Kupfer und Titan, vom Anzug und aus dem Schiff auf dem Besucherpad (T13-4)
    get metallWo() { return this.eigenesLaden() ? ['schiff', 'an'] : ['an']; }
    metallHtml() {
        const B = this.G.state.barren, wo = this.metallWo, L = waren('biber').map(id => [id, wo.reduce((a, w) => a + B[w][id], 0)]), da = L.filter(x => x[1] > 0);
        return `<div class="ship-up"><b style="font-family:var(--head)">Metall für Biber</b><div class="schmelz-zeile"><span>${da.length ? da.map(([id, n]) => `<b>${ERZ[id].name}</b> ${kistenText(n)}`).join(', ') + ' Kisten' : `<small>Barren aus Eisen, Kupfer und Titan. Nyra's Hochofen macht sie aus deinem Erz.</small>`}</span>${da.length ? `<button type="button" class="btn pri" data-ort="metall">Verkaufen für ${fmt(ankaufWert('biber', 'barren', Object.fromEntries(L)))} ★</button>` : ''}</div><small style="display:block;margin-top:6px;color:var(--mut)">Preis je Kiste: ${L.map(([id]) => `${ERZ[id].name} ${preisMit('biber', id)}`).join(' · ')}${da.length ? '. Bei großen Mengen sinkt er und erholt sich in den nächsten Stunden.' : ''}</small></div>`;
    }
    klick(was) { if (was !== 'metall') return; const st = this.G.state, { n } = this.G.erzladung.verkaufen('biber', 'barren', this.metallWo); if (n) { st.stat.metallBiber = (st.stat.metallBiber || 0) + n; this.G.save(); } this.reden(); }
    // Was kann man hier tun?
    orte() {
        const w = FAEHRDOCK.winkel, L = [{ x: 0, z: 0, r: 6.4, y: 0.5, vor: 3.4, label: 'Mit Biber reden', act: () => this.reden() }, { x: Math.sin(w) * 33, z: Math.cos(w) * 33, r: 5, y: 1.6, label: 'Mit der Fähre zurück zu Depot-01', act: () => this.faehre(false) }, ...this.belegschaft.orte()];
        const s = this.schiffe[0]; if (s && !BORD[s.id]) L.push({ x: s.g.position.x, z: s.g.position.z, r: Math.max(s.koerper[4], s.laenge / 2) + 3, y: 2.2, label: `In ${this.G.shipDef(s.id).name} einsteigen und starten`, act: () => this.starten() }); return L;
    }
    // ---------- Jedes Bild, auch aus der Ferne ----------
    leben(dt) {
        const G = this.G; this.t += dt; const d = G.camera.position.distanceTo(M), sicht = !G.inside || this.an || G.bord.imAll || !G.padleben || G.padleben.sichtbar(); this.group.visible = sicht; const nah = this.nahTeile.visible = sicht && d < NAH; this.eigenesZeigen(); if (this.probe) this.probeTick(dt); this.hinweisFunk(dt); if (!nah) return; this.lampen.waehle(this.G.camera.position); if (d < 170) this.spiegeln();
        for (const q of this.umlackierungen) q.weiter = q.u.update(dt, this.an ? Math.max(0, 1 - q.s.g.getWorldPosition(_p).distanceTo(G.camera.position) / 70) : 0); if (this.umlackierungen.length) this.umlackierungen = this.umlackierungen.filter(q => q.weiter);
        this.vorhangT.offset.y = this.t * 0.11; this.vorhangT.offset.x = Math.sin(this.t * 0.7) * 0.05; this.belegschaft.update(dt, this.an && !this.fahrt && !G.bord.an ? this.pos : null, V().copy(G.camera.position).sub(M));
        const b = this.biber; if (!b) return; this.holoLaden(); this.holo.rotation.y = this.t * 0.35; this.holoMat.opacity = 0.17 + 0.03 * Math.sin(this.t * 3) + (Math.random() < 0.02 ? 0.1 : 0);
        const T = this.biberTeile, x = G.camera.position.x - M.x, z = G.camera.position.z - M.z, weit = Math.hypot(x, z), hin = Math.atan2(x, z), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), soll = this.an && weit < 19 ? hin : Math.sin(this.t * 0.13) * 2.4, dreh = wrap(soll - this.biberGier); this.biberGier += Math.sign(dreh) * Math.min(Math.abs(dreh), dt * 1.5); b.rotation.y = this.biberGier; b.position.x = Math.sin(this.biberGier) * 1.35; b.position.z = Math.cos(this.biberGier) * 1.35; b.position.y = 0.1 + Math.abs(dreh) * 0.04 * Math.abs(Math.sin(this.t * 9)) * (Math.abs(dreh) > 0.05 ? 1 : 0);
        this.rede = Math.max(0, this.rede - dt); const red = this.rede > 0 ? 1 : 0; T.kopf.rotation.y = Math.max(-0.7, Math.min(0.7, wrap(hin - this.biberGier))) * (weit < 25 ? 1 : 0) + Math.sin(this.t * 0.9) * 0.05; T.kopf.rotation.x = Math.sin(this.t * 1.3) * 0.03 + red * Math.sin(this.t * 13) * 0.07 - (weit < 6 ? 0.06 : 0); T.kopf.rotation.z = Math.sin(this.t * 0.7) * 0.05;
        T.l.rotation.x = -0.35 + Math.sin(this.t * 1.1) * 0.06 - red * 0.35 * Math.abs(Math.sin(this.t * 4)); T.r.rotation.x = -0.15 + Math.sin(this.t * 1.1 + 2) * 0.08 - red * 0.7 * Math.abs(Math.sin(this.t * 3.1)); T.r.rotation.z = -0.1; T.l.rotation.z = 0.1;
        // Plattschwanz: wippt und klatscht ab und zu auf den Boden
        this.klatsch -= dt; const kl = this.klatsch, a = kl < 0.5 && kl > 0 ? Math.sin((0.5 - kl) / 0.5 * Math.PI) * 0.8 : 0; if (kl <= 0) { this.klatsch = 5 + Math.random() * 6; if (this.an && weit < 14) this.G.sound.noise(0.07, 210, 0.1 * (1 - weit / 16), 'lowpass'); } T.schwanz.rotation.x = 0.12 + a + Math.sin(this.t * 1.7) * 0.04;
    }
    hinweisFunk(dt) { const G = this.G, S = G.state.stat; if (S.werftFunk || S.werft || !G.playing || G.paused || G.state.mission < 3) return; this.funkT = (this.funkT || 0) + dt; if (this.funkT > 40) { S.werftFunk = 1; G.ui.radio('Neuigkeit, Astro: Die Nordstern-Werft hat eröffnet. Da baut ein gewisser Biber Schiffe nach Tieren. Die Fähre fährt gratis ab jedem Schiffsterminal.'); } }
    // ---------- Kollision für Schiffe und Astro im Anzug ----------
    collide(p, vel, pad = 0) {
        const x = p.x - M.x, y = p.y - M.y, z = p.z - M.z; if (x * x + y * y + z * z > (140 + pad) ** 2) return false; let hit = false; const L = _p.set(x, y, z), push = (nx, ny, nz, t) => { L.x += nx * t; L.y += ny * t; L.z += nz * t; const vn = vel.x * nx + vel.y * ny + vel.z * nz; if (vn < 0) { vel.x -= nx * vn * 1.3; vel.y -= ny * vn * 1.3; vel.z -= nz * vn * 1.3; } hit = true; };
        const saeule = (y0, y1, R) => { const r = Math.hypot(L.x, L.z), a = R + pad - r, o = y1 + pad - L.y, u = L.y - y0 + pad; if (a <= 0 || o <= 0 || u <= 0) return; if (a <= o && a <= u) push(L.x / (r || 1), 0, L.z / (r || 1), a); else push(0, o < u ? 1 : -1, 0, Math.min(o, u)); };
        saeule(-12, -0.02, L.y < -3.8 ? 27.4 : 25.2); saeule(0, 3.9, 21.8); if (L.y < -11 && L.y > -80) { const R = L.y > -30 ? 24 - (-12 - L.y) * 0.8 : Math.max(0.5, 9.5 - (-30 - L.y) * 0.2), r = Math.hypot(L.x, L.z), t = R + pad - r; if (t > 0) push(L.x / (r || 1), 0, L.z / (r || 1), t); }
        if (L.y > 3.5) { const R = 21 + pad, H = 15.4 + pad, n = _n.set(L.x / R, (L.y - 3.7) / H, L.z / R), q = n.length(); if (q < 1) { n.set(L.x / (R * R), (L.y - 3.7) / (H * H), L.z / (R * R)).normalize(); push(n.x, n.y, n.z, (1 - q) * Math.min(R, H)); } saeule(18, 37, L.y > 27 ? 4.4 : 1.4); }
        for (let i = 0; i < 5; i++) { const [a, c] = inArm(i, L.x, L.z); if (c < 20 - pad || c > 112 + pad) continue; const hb = Math.max(2.2, breit(Math.max(20, Math.min(112, c)))), q = hb + pad - Math.abs(a), o = pad + 0.02 - L.y, u = L.y + 2.4 + pad, v = 112 + pad - c; if (q <= 0 || o <= 0 || u <= 0) continue; const t = Math.min(q, o, u, v), s = SIN[i * 2], k = COS[i * 2]; if (t === o) push(0, 1, 0, t); else if (t === u) push(0, -1, 0, t); else if (t === q) { const g = Math.sign(a) || 1; push(g * k, 0, -g * s, t); } else push(s, 0, k, t); }
        const kasten = ([i, x0, y0, z0, x1, y1, z1]) => { const s = SIN[Math.round(i * 2)], k = COS[Math.round(i * 2)], a = L.x * k - L.z * s, c = L.x * s + L.z * k, T = [a - x0 + pad, x1 + pad - a, L.y - y0 + pad, y1 + pad - L.y, c - z0 + pad, z1 + pad - c], t = Math.min(...T); if (t <= 0) return; const j = T.indexOf(t), v = j & 1 ? 1 : -1; if (j < 2) push(v * k, 0, -v * s, t); else if (j < 4) push(0, v, 0, t); else push(v * s, 0, v * k, t); };
        for (const K of KOERPER) kasten(K); if (this.belegschaft.faehreDa) kasten(FAEHRE); for (const s of Object.values(this.schiffe)) if (s.g.visible) kasten(s.koerper);
        if (hit) p.copy(L).add(M); return hit;
    }
}
const FAEHRE = [0.5, -3.8, -1, 36.6, 3.8, 3.4, 45.8];                    // Fähre am Dock (js/werftleben.js)
const pick = a => a[Math.floor(Math.random() * a.length)];
// eigene Schiffe, die Biber aus dem Lager holen kann
function meineSchiffe(G) { const st = G.state, L = (st.ships || []).filter(id => G.shipDef(id)); return L.length ? `<div class="ship-up"><b style="font-family:var(--head)">Deine Schiffe</b>${L.map(id => { const da = st.shipSel === id && st.shipAt === 'werft'; return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px"><span>${G.shipDef(id).name}</span>${da ? '<small style="color:var(--ok)">steht am Besucherpad</small>' : `<button type="button" class="btn" data-werftruf="${id}" style="font-size:14px;padding:6px 10px">Aufs Besucherpad stellen</button>`}</div>`; }).join('')}</div>` : ''; }
// Tier als Zeichen für die Tafeln (m = Mitte, g = halbe Größe)
export function tierBild(x, tier, mx, my, g, farbe) {
    x.save(); x.translate(mx, my); x.scale(g / 100, g / 100); x.strokeStyle = x.fillStyle = farbe; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 7; const linie = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }, oval = (a, b, r1, r2, w = 0, voll = true) => { x.beginPath(); x.ellipse(a, b, r1, r2, w, 0, 7); voll ? x.fill() : x.stroke(); };
    if (tier === 'libelle') { for (const s of [-1, 1]) { oval(s * 48, -30, 48, 11, s * -0.22, false); oval(s * 44, 2, 44, 10, s * 0.2, false); oval(s * 11, -62, 12, 13); } oval(0, -28, 12, 30); for (let i = 0; i < 6; i++) oval(0, 14 + i * 14, 6 - i * 0.5, 6); }
    else if (tier === 'skorpion') { oval(0, 5, 22, 34); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) linie(s * 20, -6 + i * 15, s * 46, -16 + i * 22, s * 56, 2 + i * 24); linie(s * 14, -24, s * 44, -40, s * 40, -66); oval(s * 38, -80, 13, 19, s * 0.3); } x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(4, 88, 62, 84, 48, 40); x.stroke(); linie(48, 40, 38, 28, 30, 38); }
    else { x.beginPath(); x.moveTo(-92, 4); x.bezierCurveTo(-88, -46, -20, -52, 18, -30); x.bezierCurveTo(48, -12, 62, -10, 76, -34); x.bezierCurveTo(70, -52, 80, -62, 96, -66); x.bezierCurveTo(98, -48, 92, -36, 84, -28); x.bezierCurveTo(82, 18, 30, 44, -30, 40); x.bezierCurveTo(-66, 38, -90, 26, -92, 4); x.fill(); x.fillStyle = FARBE.grund; oval(-66, 2, 4, 4); x.strokeStyle = FARBE.grund; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-84 + i * 4, 14 + i * 5); x.quadraticCurveTo(-50, 26 + i * 4, -22 + i * 4, 12 + i * 6); x.stroke(); } }
    x.restore();
}
