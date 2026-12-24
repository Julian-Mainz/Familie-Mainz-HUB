// Astro räumt auf – Raffinerie mit der Halle von Eisenhart Industrie (Teil 13, T13-4): dritte Station, mit Klauen auf einem Asteroiden verankert.
// Drei Landeplätze, Schmelzmeisterei (Aufträge und Barren), Waage (Ankauf) und in der Halle Amboss, der Händler für Industrieschiffe. Laufen, Landen und Starten stehen in js/ort.js.
// Maße und Hindernisse: js/daten/eisenhart.js, Schmelzaufträge: js/daten/schmelze.js, Barren im Anzug und im Laderaum: js/erzkiste.js, Modelle: werkstatt/raffinerie.py und raffinerie_innen.py.
import * as THREE from '../three.module.min.js';
import { DECK, PADS, UEBERGAENGE, HALLE, MEISTEREI, FEST, KOERPER, PUNKTE } from './daten/eisenhart.js';
import { BORD } from './daten/schiffsraeume.js';
import { ERZE, ERZ, KISTE, stueckIn, kistenText } from './daten/erz.js';
import { ANKAUF, ankaufPreis, ankaufWert, waren } from './daten/ankauf.js';
import { OEFEN, OFEN_KISTEN, schmelzDauer, ofenStand, freierOfen, auftragStarten, abholbereit, barrenWert, zeitText } from './daten/schmelze.js';
import { ladeModell } from './kern/asset.js';
import { raumlicht, LampenWahl } from './kern/oberflaeche.js';
import { eisenMaterialien } from './eisenlook.js';
import { TAFELN, maleTafel } from './eisentafeln.js';
import { Ort, RADIUS, STUFE } from './ort.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { SHIPS, spielMaterialien, buildShip, modellFertig, haendlerVon, eisenBeleuchten } from './ships.js';
import { Tafel } from './tafeln.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), fmt = n => Math.round(n).toLocaleString('de-DE'), pick = a => a[Math.floor(Math.random() * a.length)], hex = c => '#' + c.toString(16).padStart(6, '0');
const BALD = [];                                          // Schiffe, die Amboss ankündigt. Fertige stehen mit haendler: 'eisenhart' in js/ships.js und erscheinen von selbst
// Ausstellung von Eisenhart Industrie: [{ platz: Landeplatz aus PADS (ist dann belegt), schiff: id in SHIPS, dock: Name für die Zielmarke, probe: Satz von Amboss vor dem Probeflug }]. Begehen, Kauf und Probeflug laufen damit von selbst.
// Zwei Schiffe auf einem Landeplatz: platz ist dann ein eigener Name, auf = der Landeplatz, seite = Meter nach links von dessen Mitte
const AUSSTELLUNG = [{ platz: 'eisenhart', seite: 10.5, schiff: 'm5', dock: 'Platz EISENHART', probe: 'Rechts bohrt, links saugt, am Mausrad die Leistung. Das Asteroidenfeld liegt direkt vor der Tür.' },
    { platz: 'eisenhart-r40', auf: 'eisenhart', seite: -7.5, schiff: 'r40', dock: 'Platz EISENHART', probe: 'Rechts bohrt, links saugt. Der Rammkopf geht von selbst auf, wenn eine Ader in Reichweite ist. Und denk an den Bremsweg.' }];
const NAME = ANKAUF.raffinerie.name;                                  // „Nyra's Hochofen“ (Name von Julian)
const M = V(-1474, -60, 848), GIER = 2.785, S = Math.sin(GIER), C = Math.cos(GIER);          // 1.700 m vom Depot, zwischen Asteroidenfeld und Werft; die Landeplätze liegen in der Sonne
// Rahmen des Modells (Daten) und Lage in der Welt ab der Mitte M
const ein = (x, z) => [x * C - z * S, x * S + z * C], aus = (x, z) => [x * C + z * S, -x * S + z * C];
const WER = { n: 'Amboss', job: 'Eisenhart Industrie', id: 'amboss' };
const NAH = 420, LAMPEN = 8, AMBOSS = [HALLE.amboss[0], 0.02, HALLE.amboss[1]], KOPF = [0, 1.62, 0.1], ARM = 1.42;
const PLATZ = { verladung: { gier: -Math.PI / 2, lang: 66, name: 'VERLADUNG' }, erzannahme: { gier: 0, lang: 41, name: 'ERZANNAHME' }, eisenhart: { gier: 0, lang: 41, name: 'EISENHART' } };       // gier = Bug zeigt vom Deck weg
const MUSTER = [HALLE.sockel[0], HALLE.sockel[1]], SOCKEL = 0.05, AUFSTELLER = { stand: 'm5', stand_r40: 'r40' }, STAND = Object.keys(AUFSTELLER).map(n => { const [x, , z] = TAFELN[n][0]; return [x - 1, z - 0.3, x + 1, z + 0.6]; });          // Ausstellungsstück in der Halle, Aufsteller am Landeplatz mit ihren Kästen
const imKasten = (r, x, z, p = 0) => x >= r[0] - p && x <= r[2] + p && z >= r[1] - p && z <= r[3] + p;
const aufPlatz = ([mx, mz, w, t], x, z) => { const a = w / 2 - Math.abs(x - mx), b = t / 2 - Math.abs(z - mz); return a >= 0 && b >= 0 && a + b >= 5; };      // Ecken abgeschrägt
const imVieleck = (L, x, z) => { let in_ = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [c, d] = L[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) in_ = !in_; } return in_; };
const kisten = n => `${kistenText(n)} ${n === KISTE.stueck ? 'Kiste' : 'Kisten'}`;

// Aus der Ferne: die ganze Station in zwei Zeichenaufrufen statt gut zwanzig. Farbe = Mittelwert der Textur, Leuchtteile bekommen ihre Leuchtkraft gleich mit
function ferneStufe(o) {
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }), fest = [], hell = [], mittel = m => { const f = m.color.clone(), b = m.map && m.map.image; if (b && b.width) { x.drawImage(b, 0, 0, 1, 1); const [r, g, a] = x.getImageData(0, 0, 1, 1).data; f.multiply(new THREE.Color().setRGB(r / 255, g / 255, a / 255, THREE.SRGBColorSpace)); } return f; };
    o.updateMatrixWorld(true); const zurueck = o.matrixWorld.clone().invert(); o.traverse(q => {
        if (!q.isMesh) return; const m = q.material, l = /^leucht_/.test(m.name), f = l ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : mittel(m), g = new THREE.BufferGeometry(), A = q.geometry.attributes, C = A.color; g.setAttribute('position', A.position.clone()); g.setAttribute('normal', A.normal.clone()); if (q.geometry.index) g.setIndex(q.geometry.index.clone());
        const F = new Float32Array(A.position.count * 3); for (let i = 0; i < A.position.count; i++) { F[i * 3] = f.r * (l || !C ? 1 : C.getX(i)); F[i * 3 + 1] = f.g * (l || !C ? 1 : C.getY(i)); F[i * 3 + 2] = f.b * (l || !C ? 1 : C.getZ(i)); } g.setAttribute('color', new THREE.BufferAttribute(F, 3)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, q.matrixWorld)); (l ? hell : fest).push(g); });
    const fern = new THREE.Group(); fern.name = 'RAFFINERIE_FERN'; fern.position.copy(o.position); fern.quaternion.copy(o.quaternion); fern.scale.copy(o.scale);
    fern.add(new THREE.Mesh(mergeGeometries(fest), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })), new THREE.Mesh(mergeGeometries(hell), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); return fern;
}

export class Raffinerie extends Ort {
    constructor(G) {
        super(G, { kennung: 'raffinerie', pad: 'RAFFINERIE', name: NAME, kurz: 'Hochofen', figur: 'Eisenhart Industrie', farbe: '#ffb02e', M, wer: WER, weite: 160, start: [...aus(-22, 26), GIER], haendler: { id: 'eisenhart', titel: 'Amboss · Eisenhart Industrie', stimme: 0.62, kauf: S => `Der ${S.name} gehört dir. Steht draußen auf ${PLATZ[this.eigenerPlatz()].name}. Mach ihn dreckig, dafür ist er da.` }, texte: {
            landen: `Bei ${NAME} landen`, steht: `steht bei ${NAME}`, holen: 'Hierher holen', hallo: `Willkommen bei ${NAME}. Erz abgeben, einschmelzen, Barren mitnehmen: Das geht in der Schmelzmeisterei links neben der Halle. Und wer Schiffe zum Arbeiten braucht, kommt zu mir. Ich bin Amboss.`,
            aufgesetzt: `Bei ${NAME} aufgesetzt – Schwerkraft an`, anflug: `Landehilfe: Anflug auf ${NAME}`, gelandet: `Gelandet bei ${NAME}`,
            probe: 'Drei Minuten. Dann will ich es wiederhaben oder dein Geld.', probeEnde: 'Der steckt was weg, was?' } });
        this.dreh = new THREE.Group(); this.dreh.rotation.y = GIER; this.group.add(this.dreh); this.innen = new THREE.Group(); this.innen.rotation.y = GIER; this.nahTeile.add(this.innen); this.group.updateMatrixWorld(true); this.rede = 0; this.gier = Math.PI / 2; this.schlag = 3; this.glut = [];
        for (const a of AUSSTELLUNG) this.schiffe[a.platz] = this.schiffStellen(a.platz, a.schiff);
        this.lampenBauen(); this.fertig = this.laden(); this.vorhang(); this.tafelnBauen(); Object.keys(AUFSTELLER).forEach(n => this.standBauen(n));
    }
    welt(x, y, z) { const [a, b] = aus(x, z); return V(a, y, b).add(M); }
    // ---------- Modelle und Licht ----------
    laden() {
        const eigen = m => { spielMaterialien(m, 'b1'); return m; }, glut = m => m.traverse(o => { if (o.isMesh) for (const q of [].concat(o.material)) if (q.name === 'leucht_glut' && !this.glut.includes(q)) this.glut.push(q); });
        return Promise.all([ladeModell('raffinerie').then(m => { if (!m) return; eigen(m); eisenMaterialien(m, { fels: 24, nah: 4, fleck: 0.9, eigen: 0.12, licht: this.deckLicht }); glut(m);
            const lod = new THREE.LOD(); [0, 300].forEach((d, i) => { const o = m.getObjectByName('RAFFINERIE_LOD' + i); if (o) { o.removeFromParent(); lod.addLevel(o, d); } }); this.lod = lod; this.dreh.add(lod); }),
        ladeModell('raffinerie-halle').then(m => { if (!m) return; eigen(m); eisenMaterialien(m, { kachel: 1, fleck: 0.5, eigen: 0.58, licht: this.hallenLicht }); glut(m); const T = {}; for (const o of [...m.children]) T[o.name] = o;
            this.raeume = [T.HALLE, T.MEISTEREI]; this.raeume.forEach(o => { o.traverse(q => { q.castShadow = false; }); this.innen.add(o); }); this.ambossBauen(T); }), this.musterBauen()]).then(() => { this.group.updateMatrixWorld(true); this.bereit = !!(this.lod && this.amboss); });
    }
    // Lampen beleuchten nur die Station selbst (js/kern/oberflaeche.js): Halle, Meisterei, Masten an Deck, Strahler an den Landeplätzen, Glut vor den Öfen
    lampenBauen() {
        const H = [], D = [], F = [], hin = (L, x, y, z, f, s, w) => L.push({ p: this.welt(x, y, z), f, s, w });
        for (const x of [41, 54, 67]) for (const z of [-20, 4]) hin(H, x, 14, z, 0xffeed8, 260, 36); hin(H, 37.5, 5, 7.5, 0xffc27a, 16, 11); hin(H, 23.55, 3.7, -10.6, 0xffdcae, 14, 9);
        for (const [x, z] of [[41, 6], [66, 6]]) hin(F, x, 13, z, 0xffe6c2, 190, 34); for (const [x, z] of [[-54, 28], [22, 28], [82, 28], [-54, -34], [82, -34]]) hin(D, x, 12.5, z, 0xffe3b8, 170, 36);
        for (const [mx, mz, w, t] of Object.values(PADS)) for (const a of [-1, 1]) for (const c of [-1, 1]) hin(D, mx + a * (w / 2 - 2.4), 7, mz + c * (t / 2 - 7), 0xffe8c8, 150, 30);
        for (const x of [-26, -7, 12]) hin(F, x, 9, 0, 0xff6a20, 420, 34); hin(D, 53, 12, 24, 0xffe3b8, 150, 30);
        this.hallenLicht = raumlicht(H); this.lampen = new LampenWahl(D, this.G.settings && this.G.settings.quality === 'low' ? 4 : LAMPEN);
        // Glut und Hallenlicht leuchten immer, dazu die nächsten Masten und Strahler
        const f = raumlicht(F), w = this.lampen.licht; this.fest = F.length; this.deckLicht = { n: f.n + w.n, p: { value: [...f.p.value, ...w.p.value] }, f: { value: [...f.f.value, ...w.f.value] }, w: { value: [...f.w.value, ...w.w.value] } }; this.glutFarbe = f.f.value.slice(2).map(v => [v, v.clone()]);
    }
    // Luftvorhang im Hallentor und in der Tür der Meisterei: hält die Luft drinnen, Schiffe und Astro gehen hindurch
    vorhang() {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1c0f02'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,176,70,${0.05 + (i % 5) * 0.035})`; x.fillRect(0, (i * 53) % 256, 64, 1 + (i * 7) % 4); }
        const t = this.vorhangT = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); t.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const [x0, x1, h] = HALLE.tor, [a, b, k] = MEISTEREI.tuer; for (const [u, v, hoch, z] of [[x0, x1, h, 16.2], [a, b, k, -5.75]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(v - u, hoch), mat); m.position.set((u + v) / 2, hoch / 2, z); this.innen.add(m); }
    }
    ambossBauen(T) {
        const g = this.amboss = new THREE.Group(); g.add(T.AMBOSS_KOERPER, T.AMBOSS_KOPF, T.AMBOSS_ARM_L, T.AMBOSS_ARM_R); this.teile = { kopf: T.AMBOSS_KOPF, l: T.AMBOSS_ARM_L, r: T.AMBOSS_ARM_R }; T.AMBOSS_KOERPER.position.set(0, 0, 0); this.teile.kopf.position.set(...KOPF); this.teile.l.position.set(0.72, ARM, 0); this.teile.r.position.set(-0.72, ARM, 0);
        g.position.set(...AMBOSS); g.rotation.y = this.gier; this.innen.add(g);
    }
    // Ausstellungsstück auf dem Sockel in der Halle: ein Meißel im Licht der Hallenlampen, nicht begehbar. Der zum Einsteigen steht draußen auf Platz EISENHART
    musterBauen() {
        return modellFertig('m5').then(da => { if (!da) return; const m = buildShip('m5'); eisenBeleuchten(m, this.hallenLicht, 0.12); m.traverse(o => { o.castShadow = false; }); m.position.set(MUSTER[0], SOCKEL, MUSTER[1]); this.innen.add(this.muster = m); });
    }
    // Schiffe von Eisenhart stehen hier im Licht der Masten und Strahler, wie das Deck
    schiffStellen(platz, id) {
        const s = super.schiffStellen(platz, id); if (haendlerVon(id) === 'eisenhart') modellFertig(id).then(da => { if (da) eisenBeleuchten(s.huelle, this.deckLicht); }); return s;
    }
    // Aufsteller am Landeplatz EISENHART: Fuß, zwei Pfosten und Rahmen für die Tafel (Name aus AUFSTELLER)
    standBauen(name) {
        const [[x, y, z], d, [b, h]] = TAFELN[name], g = new THREE.Group(), stahl = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.5, metalness: 0.6 }), ocker = new THREE.MeshStandardMaterial({ color: 0xb87a1e, roughness: 0.5, metalness: 0.2 });
        const teil = (m, w, h, t, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), m); o.position.set(x, y, z); g.add(o); }; teil(stahl, b * 0.8, 0.1, 0.9, 0, 0.05, -0.1); for (const s of [-1, 1]) teil(stahl, 0.12, y - h / 2, 0.12, s * b * 0.3, (y - h / 2) / 2, -0.12);
        teil(stahl, b + 0.16, h + 0.16, 0.12, 0, y, -0.075); for (const s of [-1, 1]) teil(ocker, 0.06, h + 0.2, 0.16, s * (b / 2 + 0.07), y, -0.05); teil(ocker, b + 0.2, 0.06, 0.16, 0, y + h / 2 + 0.07, -0.05); g.position.set(x, 0, z); g.rotation.y = d; this.innen.add(g);
    }
    spiegeln() { if (this.spiegel || !this.amboss || !this.lod) return; const [x, z] = aus(54, 6); this.spiegel = this.rundumbild(V(x, 5, z), [this.amboss, this.muster]); for (const o of [...this.raeume, this.amboss, this.muster].filter(Boolean)) o.traverse(q => { if (q.isMesh) for (const m of [].concat(q.material)) if (m.isMeshStandardMaterial && !m.name.startsWith('leucht')) { m.envMap = this.spiegel; m.needsUpdate = true; } }); }
    // ---------- Tafeln ----------
    tafelnBauen() {
        const G = this.G, st = G.state, m5 = G.shipDef('m5'), r40 = G.shipDef('r40'), meins = id => !this.fremd(id), kistenZahl = s => `${s.cargo / KISTE.teile} Stück`, preis = s => meins(s.id) ? 'GEHÖRT DIR' : `${fmt(s.price)} ★`;
        const M5 = { titel: 'MEISSEL M5', zeile: 'Bergbauschiff', laenge: '24 m', werte: [['ERZKISTEN', kistenZahl(m5)], ['BOHRLASER', 'regelbar'], ['TEMPO', `${m5.speed} m/s`]] };
        const R40 = { titel: 'RAMMBOCK R40', zeile: 'Schweres Bergbauschiff', laenge: '40 m', riss: 'rammbock', werte: [['ERZKISTEN', kistenZahl(r40)], ['LADERAUM', `${fmt(r40.cargo)} Teile`], ['BOHRLASER', `bis ${r40.bohrlaser.weite} m`]] };
        // Knöpfe an Sockel und Landeplatz: Kauf und Probeflug
        const knoepfe = s => { const hat = meins(s.id); return [{ id: 'kauf', x: 28, y: 505, w: 474, h: 96, voll: true, text: hat ? 'AUSBAU UND DATEN' : `KAUFEN · ${fmt(s.price)} ★`, tipp: hat ? 'Ausbau ansehen' : 'Kauf bei Amboss ansehen', act: () => G.showShips(SHIPS.indexOf(s)) },
            { id: 'probe', x: 522, y: 505, w: 474, h: 96, an: !hat, text: hat ? 'GEHÖRT DIR' : 'PROBEFLUG · 3 MINUTEN', tipp: 'Probeflug starten', act: () => this.probeStart(s.id) }]; }, MIT = { sockel: m5, stand: m5, stand_r40: r40 };
        const V_ = { meissel: () => ({ ...M5, status: 'DRAUSSEN AUF PLATZ EISENHART', preis: preis(m5) }), sockel: () => ({ ...M5, zeile: 'Reingehen: Platz EISENHART', knoepfe: knoepfe(m5) }), stand: () => ({ ...M5, zeile: 'Einsteigen über die Rampe', knoepfe: knoepfe(m5) }),
            rammbock: () => ({ ...R40, status: 'DRAUSSEN AUF PLATZ EISENHART', preis: preis(r40) }), stand_r40: () => ({ ...R40, zeile: 'Einsteigen über die Rampe', knoepfe: knoepfe(r40) }),
            schmelze: () => { const jetzt = Date.now(), L = st.schmelze.oefen.map(o => { if (!o) return null; const s = ofenStand(o, jetzt); return { name: ERZ[o.erz].name.toUpperCase(), farbe: hex(ERZ[o.erz].farbe), menge: kisten(o.n), anteil: s.anteil, rest: zeitText(s.rest) }; }); L.belegt = L.filter(Boolean).length; return { oefen: OEFEN, auftraege: L }; } };
        for (const [name, [p, d, [b, h]]] of Object.entries(TAFELN)) {
            const T = new Tafel({ name, art: name, breite: b, hoehe: h, px: 1024, reichweite: name === 'schmelze' ? 3.6 : MIT[name] ? 4 : 0, stand: () => name === 'schmelze' ? JSON.stringify(V_.schmelze().auftraege) : `${meins('m5')} ${meins('r40')}`, tipp: () => name === 'schmelze' ? 'Schmelzaufträge ansehen' : '', malen: (x, T) => maleTafel(T.c, name, { ...V_[name](), ueber: T.ueber, druck: T.druck }),
                knoepfe: () => name === 'schmelze' ? [{ id: 'auf', x: 0, y: 0, w: 1024, h: 1024, tipp: 'Erz einschmelzen und Barren abholen', act: () => this.schmelzen() }] : MIT[name] ? knoepfe(MIT[name]) : [] });
            const m = T.schirm(); m.material.color.setHex(0xc4c4c4); m.position.set(...p); m.rotation.y = d; this.innen.add(m); this.tafeln.push(T);
        }
    }
    // ---------- Boden und Hindernisse zum Laufen ----------
    boden(x, z) {
        if (this.an) { const b = this.G.bord.hoeheAussen(x, z); if (b != null && b <= this.pos.y + STUFE) return b; } const [a, c] = ein(x, z);
        return imVieleck(DECK, a, c) || Object.values(PADS).some(P => aufPlatz(P, a, c)) || UEBERGAENGE.some(r => imKasten(r, a, c)) ? 0 : null;
    }
    // Kreis um (x, z) frei?
    frei(x, z) {
        const p = RADIUS, [a, c] = ein(x, z), y = this.pos.y; if (this.an && this.G.bord.sperrt(x, z)) return false; if (this.an && y > 0.15 && this.G.bord.hoeheAussen(x, z) != null) return true;
        for (const f of FEST) if (y < f[4] && a > f[0] - p && a < f[2] + p && c > f[1] - p && c < f[3] + p) return false; if (Math.hypot(a - AMBOSS[0], c - AMBOSS[2]) < 1.1 + p) return false;
        for (const r of BORD.m5.aussen) if (y < 5 && imKasten(r, a - MUSTER[0], c - MUSTER[1] - BORD.m5.versatz, p)) return false; if (STAND.some(r => imKasten(r, a, c, p))) return false;
        for (const s of Object.values(this.schiffe)) { if (!s.g.visible) continue; const D = BORD[s.id], dx = x - s.g.position.x, dz = z - s.g.position.z, k = Math.sin(s.gier), q = Math.cos(s.gier), u = dx * q - dz * k, w = dx * k + dz * q - (D && D.versatz || 0); for (const r of D ? D.aussen : [[-s.breite, -s.laenge / 2, s.breite, s.laenge / 2]]) if (imKasten(r, u, w, p)) return false; }
        return true;
    }
    get lokal() { return ein(this.pos.x, this.pos.z); }
    get raum() { const [a, c] = this.lokal; return imKasten(HALLE.r, a, c) ? 'halle' : imKasten(MEISTEREI.r, a, c) ? 'meisterei' : null; }
    get drin() { return !!this.raum; }
    rein() { const [x, z] = aus(46, 11); this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.G.player.yaw = GIER + Math.PI / 2; }
    // ---------- Landeplätze ----------
    ausstellung(id) { const a = AUSSTELLUNG.find(a => a.schiff === id); return a || null; }
    passt(platz, id) { const D = this.G.shipDef(id), L = D && D.kollision; return !!PADS[platz] && !AUSSTELLUNG.some(a => a.platz === platz) && (L ? L.laenge : 12) <= PLATZ[platz].lang; }
    platzLage(platz) { const a = AUSSTELLUNG.find(a => a.platz === platz), n = a && a.auf || platz, [mx, mz] = PADS[n], g = PLATZ[n].gier, d = a && a.seite || 0, [x, z] = aus(mx + d * Math.cos(g), mz - d * Math.sin(g)); return { x, z, gier: GIER + g }; }
    eigenerPlatz() { const st = this.G.state; return this.passt(st.ortPad, st.shipSel) ? st.ortPad : this.passt('erzannahme', st.shipSel) ? 'erzannahme' : 'verladung'; }
    // nächster passender Platz für das fliegende Schiff und sein Abstand
    naechster() { if (this.probe) { const p = this.platzLage(this.probe.arm); return { platz: this.probe.arm, d: this.G.flight.holder.position.distanceTo(_p.set(p.x, 8, p.z).add(M)) }; } const F = this.G.flight; let best = null, d = 1e9; for (const n in PADS) { if (!this.passt(n, F.id)) continue; const [x, z] = aus(PADS[n][0], PADS[n][1]), e = F.holder.position.distanceTo(_p.set(x, 8, z).add(M)); if (e < d) { d = e; best = n; } } return { platz: best, d }; }
    kannLanden() { const n = this.naechster(); return !!n.platz && n.d < 48 + this.G.flight.radius; }
    landen() { if (!this.probe) this.G.state.ortPad = this.naechster().platz || this.eigenerPlatz(); super.landen(); }
    markenPunkt() { const p = this.platzLage(this.G.flying && this.naechster().platz || 'erzannahme'); return V(p.x, 9, p.z).add(M); }
    // Sprungtor: vor der Erzannahme, die Station im Blick
    ankunft() { return { p: this.welt(-22, 12, 92), blick: this.welt(4, 6, 0) }; }
    // ---------- Schmelzmeisterei ----------
    // Erz und Barren, die gerade hier sind: Kisten am Anzug und, wenn das Schiff hier steht, der Laderaum
    get schiffHier() { return this.eigenesLaden(); }
    get wo() { return this.schiffHier ? ['schiff', 'an'] : ['an']; }
    erzHier(id) { const e = this.G.state.erz; return e.an[id] + (this.schiffHier ? e.schiff[id] : 0); }
    oefenHtml() {
        const S_ = this.G.state.schmelze, jetzt = Date.now(); return S_.oefen.map((o, i) => { const s = ofenStand(o, jetzt); return `<div class="ofen${s && s.fertig ? ' fertig' : ''}" style="--c:${o ? hex(ERZ[o.erz].farbe) : 'var(--line)'}"><span>Ofen ${i + 1}</span><b>${o ? `${ERZ[o.erz].name} · ${kisten(o.n)}` : 'frei'}</b><em>${!o ? '' : s.fertig ? 'fertig' : zeitText(s.rest)}</em><div class="bar"><i style="width:${s ? s.anteil * 100 : 0}%"></i></div></div>`; }).join('');
    }
    schmelzen() {
        const G = this.G, st = G.state, S_ = st.schmelze, jetzt = Date.now(), frei = freierOfen(S_, jetzt) >= 0, da = abholbereit(S_, jetzt), nd = stueckIn(da), hat = ERZE.map(e => [e, this.erzHier(e.id)]).filter(x => x[1] > 0), platz = this.schiffHier ? G.erzladung.schiffPlatz : G.erzladung.anzugPlatz;
        const zeile = (l, r) => `<div class="schmelz-zeile"><span>${l}</span>${r}</div>`;
        G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">${NAME} · Schmelzmeisterei</small><h2 style="margin:0">Aus Erz werden Barren</h2><p style="margin:0">Roh bringt Erz nicht mal die Hälfte. Je Ofen eine Sorte, bis ${OFEN_KISTEN} Kisten. Das Schmelzen kostet nichts und läuft weiter, wenn du wegfliegst oder das Spiel zu ist.</p>
            <div id="schmelz-oefen">${this.oefenHtml()}</div>
            <div class="ship-up"><b style="font-family:var(--head)">Dein Erz</b>${hat.length ? hat.map(([e, n]) => { const m = Math.min(n, OFEN_KISTEN * KISTE.stueck); return zeile(`<b>${e.name}</b> ${kisten(n)} <small>roh ${fmt(n / KISTE.stueck * ankaufPreis('raffinerie', e.id, 'erz'))} ★, als Barren ${fmt(n / KISTE.stueck * e.barren)} ★</small>`, `<button type="button" class="btn${frei ? ' pri' : ''}" data-ort="ofen:${e.id}"${frei ? '' : ' disabled'}>${frei ? `Einschmelzen · ${zeitText(schmelzDauer(m))}` : 'Alle Öfen belegt'}</button>`); }).join('') : zeile('<small>Kein Erz dabei. Asteroiden mit Erz gibt es im Asteroidenfeld, ein Schiff mit vollem Laderaum landet am besten gleich hier.</small>', '')}</div>
            <div class="ship-up"><b style="font-family:var(--head)">Fertige Barren</b>${nd ? zeile(`${ERZE.filter(e => da[e.id]).map(e => `<b>${e.name}</b> ${kisten(da[e.id])}`).join(', ')} <small>Wert ${fmt(barrenWert(da))} ★</small>`, `<button type="button" class="btn pri" data-ort="holen"${platz > 0 ? '' : ' disabled'}>${platz > 0 ? this.schiffHier ? 'In den Laderaum' : 'An den Anzug hängen' : 'Kein Platz'}</button>`) : zeile('<small>Noch nichts fertig.</small>', '')}</div>
            <button type="button" class="btn pri" data-act="ok">Fertig</button></div>`); this.offen = this.schmelzStand();
    }
    schmelzStand() { return this.G.state.schmelze.oefen.map(o => o ? ofenStand(o).fertig ? 'f' : 'l' : '-').join(''); }
    // Erz in den Ofen: erst aus dem Laderaum, dann aus den Kisten am Anzug
    einschmelzen(id) {
        const G = this.G, st = G.state, hier = this.schiffHier, n = this.erzHier(id), a = auftragStarten(st.schmelze, id, n); if (!a) { G.sound.deny(); return false; } let m = a.n;
        for (const o of hier ? [st.erz.schiff, st.erz.an] : [st.erz.an]) { const k = Math.min(o[id], m); o[id] -= k; m -= k; } st.stat.schmelz = (st.stat.schmelz || 0) + 1; G.sound.noise(1.1, 240, 0.16, 'lowpass'); G.sound.tone(150, 0.5, 'sawtooth', 0.05, 0.6, 0.2);
        G.ui.ereignis(`Ofen ${a.ofen + 1}: ${kisten(a.n)} ${ERZ[id].name} // fertig in ${zeitText(schmelzDauer(a.n))}`, 'ok'); G.save(); return true;
    }
    holen() {
        const G = this.G, r = G.erzladung.barrenHolen(this.schiffHier ? 'schiff' : 'an'); if (!r) { G.sound.deny(); return 0; }
        G.sound.noise(0.3, 500, 0.12); G.ui.flash(`${kisten(r)} Barren ${this.schiffHier ? 'im Laderaum' : 'am Anzug'}`, true); G.save(); return r;
    }
    // ---------- Waage: Ankauf an der Raffinerie ----------
    wiegen() {
        const st = this.G.state, wo = this.wo, summe = art => Object.fromEntries(ERZE.map(e => [e.id, wo.reduce((a, w) => a + st[art][w][e.id], 0)])), nimmt = waren('raffinerie'), B = summe('barren'), rest = stueckIn(B) - nimmt.reduce((a, id) => a + B[id], 0);
        const zeile = (art, titel, text, n, v) => `<div class="schmelz-zeile"><span><b>${titel}</b> ${n ? kisten(n) : ''}<small>${text}</small></span><button type="button" class="btn${n ? ' pri' : ''}" data-ort="kauf:${art}"${n ? '' : ' disabled'}>${n ? `Verkaufen für ${fmt(v)} ★` : 'nichts dabei'}</button></div>`, E = summe('erz');
        this.G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">${NAME} · Waage</small><h2 style="margin:0">Gleich hier verkaufen</h2><div class="ship-up">${zeile('erz', 'Rohes Erz', 'weniger als die Hälfte vom Barrenpreis, dafür sofort', stueckIn(E), ankaufWert('raffinerie', 'erz', E))}${nimmt.length ? zeile('barren', `Barren aus ${nimmt.map(id => ERZ[id].name).join(' und ')}`, `${nimmt.map(id => `${ERZ[id].name} ${fmt(ankaufPreis('raffinerie', id))}`).join(', ')} ★ je Kiste`, stueckIn(B) - rest, ankaufWert('raffinerie', 'barren', B)) : ''}</div>
            <p style="margin:0">${rest ? `Du hast noch ${kisten(rest)} andere Barren dabei. ` : ''}${waren('biber').map(id => ERZ[id].name).join(', ').replace(/, ([^,]*)$/, ' und $1')} kauft Biber auf der Nordstern-Werft zum vollen Preis.</p><button type="button" class="btn pri" data-act="ok">Fertig</button></div>`);
    }
    // ---------- Amboss ----------
    reden() {
        const G = this.G, st = G.state; this.rede = 2.8; G.sound.voice(0.62, 6); st.stat.amboss = (st.stat.amboss || 0) + 1; const eigene = (st.ships || []).filter(id => G.shipDef(id));
        const spruch = st.stat.amboss === 1 ? 'Amboss. Eisenhart Industrie. Wir bauen Schiffe zum Arbeiten. Hübsch können andere.' : pick(['Der Meißel steht draußen auf seinem Platz. Geh rein, fass alles an. Kaputt machen kannst du da nichts, das habe ich versucht.', 'Drei Minuten Probeflug, eine Kiste Erz darfst du behalten. Danach kaufst du ihn. Machen alle.', 'Beim Bohrlaser gilt: Hitze ist gut, zu viel Hitze ist teuer. Dreh runter, bevor es rot wird.', 'Der Rammbock hinten im Dock? Vierzig Erzkisten Stahl allein für den Bug. Das dauert.', 'Biber baut nach Tieren. Ich baue nach Gewicht.', 'Ein guter Rumpf hat Dellen. Dann weiß man, dass er was aushält.', 'Erz roh verkaufen? Das ist, als würdest du ein Schiff als Schrott verkaufen. Ab in den Ofen damit.', 'Fass den Barren in meiner Zange nicht an. Frag nicht, woher ich das weiß.', 'Die Klauen halten seit dem ersten Tag. Der Asteroid hat sich nie beschwert.']);
        G.dialog(`<div class="ship-dlg"><small style="color:var(--mut)">Amboss · Eisenhart Industrie</small><h2 style="margin:0">Schiffe zum Arbeiten</h2><p style="margin:0">„${spruch}“</p><div class="ship-tabs">${SHIPS.map((s, i) => s.haendler === 'eisenhart' ? `<button type="button" class="btn pri" data-ship="${i}" style="font-size:15px;padding:9px 12px;text-align:center">${s.name}</button>` : '').join('')}${BALD.map(t => `<button type="button" class="btn" disabled style="opacity:.55;cursor:default;font-size:15px;padding:9px 12px;text-align:center">${t}</button>`).join('')}</div>
            ${eigene.length ? `<div class="ship-up"><b style="font-family:var(--head)">Deine Schiffe</b>${eigene.map(id => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px"><span>${G.shipDef(id).name}</span>${st.shipSel === id && st.shipAt === this.kennung ? `<small style="color:var(--ok)">steht auf ${PLATZ[this.eigenerPlatz()].name}</small>` : `<button type="button" class="btn" data-ortruf="${id}" style="font-size:14px;padding:6px 10px">Hierher holen</button>`}</div>`).join('')}</div>` : ''}<button type="button" class="btn pri" data-act="ok">Bis dann, Amboss</button></div>`);
    }
    // Knöpfe in den Dialogen (data-ort)
    klick(was) {
        const [a, id] = was.split(':'); if (a === 'ofen') { this.einschmelzen(id); this.schmelzen(); } else if (a === 'holen') { this.holen(); this.schmelzen(); } else if (a === 'kauf') { if (this.G.erzladung.verkaufen('raffinerie', id, this.wo).n) this.G.save(); this.wiegen(); }
    }
    // Was kann man hier tun?
    orte() {
        const T = { haendler: ['Mit Amboss reden', () => this.reden(), 1.9], schmelze: ['Erz einschmelzen und Barren abholen', () => this.schmelzen(), 1.5], waage: ['Waage: roh verkaufen', () => this.wiegen(), 1.2] }, L = PUNKTE.map(q => { const [t, act, y] = T[q.tun], [x, z] = aus(...q.pos), v = { haendler: AMBOSS, schmelze: [MEISTEREI.pult[0], 0, MEISTEREI.pult[1]], waage: [MEISTEREI.waage[0], 0, MEISTEREI.waage[1]] }[q.tun], [sx, sz] = aus(v[0], v[2]); return { x, z, r: q.r, y, label: t, act, schild: [sx, y, sz] }; });
        const s = this.schiffe[0]; if (s && !BORD[s.id]) L.push({ x: s.g.position.x, z: s.g.position.z, r: Math.max(s.breite, s.laenge / 2) + 3, y: 2.2, label: `In ${this.G.shipDef(s.id).name} einsteigen und starten`, act: () => this.starten() }); return L;
    }
    // ---------- Jedes Bild ----------
    update(dt) { super.update(dt); if (this.an && this.drin && !this.G.bord.an) this.G.laden(12 * dt); }                    // in den Räumen lädt der Anzug
    // Fernstufe bauen, sobald die Texturen da sind (vorher kennt man ihre Farben nicht)
    ferne() { const o = this.lod.levels[1].object, da = m => !m.map || m.map.image && (m.map.image.complete ?? true) && m.map.image.width; let ok = true; o.traverse(q => { if (q.isMesh && !da(q.material)) ok = false; }); if (ok) this.lod.addLevel(ferneStufe(o), 1100); }
    // auch aus der Ferne
    leben(dt) {
        const G = this.G; this.t += dt; if (this.lod && this.lod.levels.length === 2) this.ferne(); const d = G.camera.position.distanceTo(M), sicht = !G.inside || this.an || G.bord.imAll || !G.padleben || G.padleben.sichtbar(); this.group.visible = sicht; const nah = this.nahTeile.visible = sicht && d < NAH; this.eigenesZeigen(); if (this.probe) this.probeTick(dt); this.oefenMelden(); this.hinweisFunk(dt);
        if (!sicht) return; if (d < 900) { this.lampen.waehle(G.camera.position); this.lampen.licht.w.value.forEach((w, i) => { this.deckLicht.w.value[this.fest + i] = w; }); } if (d < 170) this.spiegeln();
        const an = G.state.schmelze.oefen.some(o => o && !ofenStand(o).fertig), soll = an ? 3.3 : 2.1; this.heiss = (this.heiss ?? soll) + (soll - (this.heiss ?? soll)) * Math.min(1, dt * 0.8); this.glut.forEach((m, i) => { m.emissiveIntensity = this.heiss * (1 + 0.09 * Math.sin(this.t * 2.3 + i) + 0.05 * Math.sin(this.t * 7.1 + i * 2)); });
        const hell = this.heiss / 3.3 * (1 + 0.05 * Math.sin(this.t * 3.7)); for (const [v, voll] of this.glutFarbe) v.copy(voll).multiplyScalar(hell);
        if (!nah) return; if (d < 120) for (const T of this.tafeln) T.zeichnen(); this.vorhangT.offset.y = this.t * 0.07; if (!this.amboss) return;
        // Amboss dreht sich zu Astro, schlägt ab und zu mit dem Hammer und bewegt beim Reden Kopf und Arme
        const [x, z] = ein(G.camera.position.x - M.x, G.camera.position.z - M.z), dx = x - AMBOSS[0], dz = z - AMBOSS[2], weit = Math.hypot(dx, dz), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), hin = Math.atan2(dx, dz), sollG = Math.PI / 2 + (this.an && weit < 14 ? Math.max(-0.7, Math.min(0.7, wrap(hin - Math.PI / 2))) : Math.sin(this.t * 0.11) * 0.35), dreh = wrap(sollG - this.gier); this.gier += Math.sign(dreh) * Math.min(Math.abs(dreh), dt * 0.9); this.amboss.rotation.y = this.gier;
        this.rede = Math.max(0, this.rede - dt); const red = this.rede > 0 ? 1 : 0, T = this.teile; T.kopf.rotation.y = weit < 22 ? Math.max(-0.7, Math.min(0.7, wrap(hin - this.gier))) : Math.sin(this.t * 0.5) * 0.3; T.kopf.rotation.x = Math.sin(this.t * 0.9) * 0.025 + red * Math.sin(this.t * 11) * 0.05; T.l.rotation.x = Math.sin(this.t * 0.8) * 0.05 - red * 0.25 * Math.abs(Math.sin(this.t * 3.1));
        this.schlag -= dt; const s = this.schlag, hub = s < 1.1 && s > 0 ? s > 0.22 ? Math.sin((1.1 - s) / 0.88 * Math.PI / 2) : s / 0.22 : 0; if (s <= 0) { this.schlag = red ? 1.6 : 5 + Math.random() * 7; if (this.an && this.drin && weit < 26) { G.sound.tone(1480, 0.22, 'triangle', 0.05 * (1 - weit / 30), 0.98, 0.3); G.sound.noise(0.05, 2600, 0.05 * (1 - weit / 30)); } } T.r.rotation.x = -hub * 0.62 + Math.sin(this.t * 1.1 + 2) * 0.03;
        // offener Schmelz-Dialog: Restzeiten laufen weiter
        const e = !dt && document.getElementById('schmelz-oefen'); if (e && G.dialogOpen) { const sek = Math.floor(Date.now() / 1000); if (sek !== this.sek) { this.sek = sek; if (this.offen !== this.schmelzStand()) this.schmelzen(); else e.innerHTML = this.oefenHtml(); } }
    }
    // Ist ein Ofen fertig, sagt die Raffinerie Bescheid, egal wo Astro gerade ist
    oefenMelden() {
        const G = this.G; if (!G.playing) return; for (const [i, o] of G.state.schmelze.oefen.entries()) if (o && !o.gemeldet && ofenStand(o).fertig) { o.gemeldet = 1; G.ui.ereignis(`${NAME}: Ofen ${i + 1} fertig // ${kisten(o.n)} ${ERZ[o.erz].name}`, 'ok'); G.ui.flash(`Schmelzauftrag fertig: ${kisten(o.n)} ${ERZ[o.erz].name}-Barren`, true); G.sound.tone(880, 0.25, 'sine', 0.07, 1.4, 0.3); }
    }
    hinweisFunk(dt) {
        const G = this.G, Z = G.state.stat; if (Z.schmelz >= 2 && !Z.meisselFunk && G.playing && !G.paused && !this.an && !G.probe && this.fremd('m5') && (this.m5T = (this.m5T || 0) + dt) > 40) { Z.meisselFunk = 1; G.ui.radio('Amboss hier. Ich sehe, was du an Erz bringst. Kiste für Kiste, zu Fuß. Respekt, aber es geht auch schneller: Auf Platz EISENHART steht der Meißel, drei Minuten Probeflug gehen aufs Haus.', this.wer); }
        if (Z.raffFunk || Z.raffinerie || !(Z.erz >= 100) || !G.playing || G.paused) return; this.funkT = (this.funkT || 0) + dt; if (this.funkT > 15) { Z.raffFunk = 1; G.ui.radio(`Kowalski hier: Bevor du dein Erz roh verschleuderst: Bei ${NAME} schmelzen sie es dir zu Barren, die bringen mehr als das Doppelte. Die Raffinerie liegt 1.700 Meter draußen, zwischen Asteroidenfeld und Werft.`); }
    }
    // ---------- Kollision für Schiffe und Astro im Anzug ----------
    collide(p, vel, pad = 0) {
        if (p.distanceToSquared(M) > (170 + pad) ** 2) return false; let hit = false; const [lx, lz] = ein(p.x - M.x, p.z - M.z), L = _p.set(lx, p.y - M.y, lz);
        const kasten = ([x0, y0, z0, x1, y1, z1]) => {
            const T = [L.x - x0 + pad, x1 + pad - L.x, L.y - y0 + pad, y1 + pad - L.y, L.z - z0 + pad, z1 + pad - L.z], t = Math.min(...T); if (t <= 0) return; const j = T.indexOf(t), v = j & 1 ? 1 : -1, n = [0, 0, 0]; n[j >> 1] = v; L.x += n[0] * t; L.y += n[1] * t; L.z += n[2] * t; hit = true;
            const [wx, wz] = aus(n[0], n[2]), vn = vel.x * wx + vel.y * n[1] + vel.z * wz; if (vn < 0) { vel.x -= wx * vn * 1.3; vel.y -= n[1] * vn * 1.3; vel.z -= wz * vn * 1.3; } };
        for (const K of KOERPER) kasten(K); for (const s of Object.values(this.schiffe)) if (s.g.visible) { const [mx, mz] = ein(s.g.position.x, s.g.position.z), l = s.laenge / 2, q = Math.abs(Math.sin(s.gier - GIER)) > 0.7; kasten(q ? [mx - l, 0, mz - s.breite, mx + l, s.hoch, mz + s.breite] : [mx - s.breite, 0, mz - l, mx + s.breite, s.hoch, mz + l]); }
        if (hit) { const [x, z] = aus(L.x, L.z); p.set(x, L.y, z).add(M); } return hit;
    }
}
