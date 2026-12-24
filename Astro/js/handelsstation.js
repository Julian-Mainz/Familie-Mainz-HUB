// Astro räumt auf – Handelsstation (Teil 13, T13-7): vierte Station, ein Handelsschiff mit Fächersegeln, das vor Anker liegt und zum Markt geworden ist.
// Zwei Landeplätze, Markthalle mit Händler Groschen (kauft Platin, Helium-3, rohes Erz und Schrott), Auftragstafel für Lieferungen und Kurstafeln. Laufen, Landen und Starten stehen in js/ort.js.
// Maße und Hindernisse: js/daten/handelsort.js, Preise: js/daten/ankauf.js und markt.js, Lieferaufträge: js/daten/lieferung.js und js/auslieferung.js, Tafeln: js/handelstafeln.js, Modelle: werkstatt/handelsstation.py und handelsstation_innen.py.
import * as THREE from '../three.module.min.js';
import { DECK, halbBreit, PADS, STEGE, RELING, LUECKEN, HALLE, GROSCHEN, FEST, SCHRAEG, RUND, KOERPER, LAMPEN, TAFELN, PUNKTE, LIEGEPLATZ } from './daten/handelsort.js';
import { BORD } from './daten/schiffsraeume.js';
import { ERZE, ERZ, KISTE, stueckIn, kistenText } from './daten/erz.js';
import { ANKAUF, SCHROTT_ANTEIL, ankaufPreis, ankaufWert, waren } from './daten/ankauf.js';
import { trend } from './daten/markt.js';
import { ZIELE, LIEFER, titel, weg, schritt, laufende } from './daten/lieferung.js';
import { UP } from './data.js';
import { ladeModell } from './kern/asset.js';
import { raumlicht, LampenWahl } from './kern/oberflaeche.js';
import { maleKurse, maleAnkauf, maleAuftraege, preisMit, preisTabelle } from './handelstafeln.js';
import { Ort, RADIUS, STUFE } from './ort.js';
import { spielMaterialien, eigenLicht } from './ships.js';
import { Tafel } from './tafeln.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), fmt = n => Math.round(n).toLocaleString('de-DE'), pick = a => a[Math.floor(Math.random() * a.length)], hex = c => '#' + c.toString(16).padStart(6, '0');
const NAME = ANKAUF.handel.name, WER = { n: 'Groschen', job: NAME, id: 'groschen' };
const M = V(...ZIELE.handel.p), GIER = 2.95, S = Math.sin(GIER), C = Math.cos(GIER);                      // 2.600 m vom Depot; die Landeplätze zeigen zum Depot und liegen in der Sonne
// Rahmen des Modells (Daten) und Lage in der Welt ab der Mitte M
const ein = (x, z) => [x * C - z * S, x * S + z * C], aus = (x, z) => [x * C + z * S, -x * S + z * C];
const NAH = 420, HALLE_AB = 1200, LICHTER = 8, GROSS = 1.3;                                                 // HALLE_AB: Erst so nah lädt das Modell der Halle
const GLUT = { leucht_laterne: 1.55, leucht_bernstein: 1.5, leucht_helium: 1.9, leucht_licht: 2.6, leucht_fenster: 0.62, leucht_schirm: 1 };
const imKasten = (r, x, z, p = 0) => x >= r[0] - p && x <= r[2] + p && z >= r[1] - p && z <= r[3] + p;
const aufPlatz = ([mx, mz, w, t], x, z) => { const a = w / 2 - Math.abs(x - mx), b = t / 2 - Math.abs(z - mz); return a >= 0 && b >= 0 && a + b >= 6; };      // Ecken abgeschrägt
const kisten = n => `${kistenText(n)} ${n === KISTE.stueck ? 'Kiste' : 'Kisten'}`, dauer = s => s >= 5400 ? `${(s / 3600).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h` : `${Math.max(1, Math.ceil(s / 60))} min`;
const zeile = (l, r) => `<div class="schmelz-zeile"><span>${l}</span>${r}</div>`;

export class Handelsstation extends Ort {
    constructor(G) {
        super(G, { kennung: 'handel', pad: 'HANDEL', name: NAME, kurz: 'Hafen', figur: 'Groschen', farbe: '#ff7d6b', M, wer: WER, weite: 100, start: [...aus(0, 20), GIER], texte: {
            landen: `Im ${NAME} landen`, steht: `steht im ${NAME}`, holen: 'Hierher holen', hallo: `Willkommen im ${NAME}! Folge dem roten Teppich in die Halle. Ich kaufe Platin, Helium-3, rohes Erz und Schrott. An der Tafel links hängen Lieferaufträge, die bringen auch ohne eigene Ware gutes Geld.`,
            aufgesetzt: `Im ${NAME} aufgesetzt – Schwerkraft an`, anflug: `Landehilfe: Anflug auf den ${NAME}`, gelandet: `Gelandet im ${NAME}` } });
        this.dreh = new THREE.Group(); this.dreh.rotation.y = GIER; this.group.add(this.dreh); this.innen = new THREE.Group(); this.innen.rotation.y = GIER; this.nahTeile.add(this.innen); this.group.updateMatrixWorld(true); this.rede = 0; this.gier = 0; this.wurf = 3;
        const L = k => LAMPEN[k].map(([x, y, z, f, s, w]) => ({ p: this.welt(x, y, z), f, s, w })); this.hallenLicht = raumlicht(L('innen')); this.lampen = new LampenWahl(L('deck'), G.settings && G.settings.quality === 'low' ? 4 : LICHTER);
        this.fertig = this.laden(); this.vorhang(); this.tafelnBauen();
    }
    welt(x, y, z) { const [a, b] = aus(x, z); return V(a, y, b).add(M); }
    // ---------- Modelle und Licht ----------
    laden() { return ladeModell('handel').then(m => { if (!m) return; spielMaterialien(m, 'l3'); const lod = this.lod = new THREE.LOD(); [0, 240, 640].forEach((d, i) => { const o = m.getObjectByName('AUSSEN_LOD' + i); if (o) { o.removeFromParent(); lod.addLevel(o, d); } }); this.einrichten(lod, 0.17, this.lampen.licht); this.dreh.add(lod); this.group.updateMatrixWorld(true); }); }
    halleLaden() {
        return this.halleLaedt || (this.halleLaedt = ladeModell('handel-halle').then(m => { if (!m) return; spielMaterialien(m, 'l3', true); this.einrichten(m, 0.5, this.hallenLicht); const T = {}; for (const o of [...m.children]) T[o.name] = o; this.halle = T.HALLE; this.halle.traverse(o => { o.castShadow = false; }); this.innen.add(this.halle); this.groschenBauen(T); this.group.updateMatrixWorld(true); this.bereit = true; }));
    }
    // Materialien der Station: eigenes Exemplar, etwas eingebackenes Licht, die Lampen, ruhigere Leuchten
    einrichten(o, eigen, licht) { const neu = new Map(); o.traverse(q => { if (!q.isMesh) return; let n = neu.get(q.material); if (!n) { n = q.material.clone(); neu.set(q.material, n); if (n.vertexColors) { eigenLicht(n, eigen); if (n.isFlaeche) n.lampen = licht; } if (GLUT[n.name]) n.emissiveIntensity = GLUT[n.name]; } q.material = n; }); }
    // Luftvorhang im Portal: hält die Luft in der Halle
    vorhang() {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1a0b04'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,196,120,${0.05 + (i % 5) * 0.03})`; x.fillRect(0, (i * 53) % 256, 64, 1 + (i * 7) % 4); }
        const t = this.vorhangT = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(HALLE.tor[1] - HALLE.tor[0], 5.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(0, 2.6, 12); this.innen.add(m);
    }
    groschenBauen(T) {
        const g = this.groschen = new THREE.Group(), q = this.teile = { kopf: T.GROSCHEN_KOPF, l: T.GROSCHEN_ARM_L, r: T.GROSCHEN_ARM_R, muenze: T.GROSCHEN_MUENZE }; T.GROSCHEN_KOERPER.position.set(0, 0, 0); q.kopf.position.set(0, 1.04, 0); q.l.position.set(0.4, 0.9, 0); q.r.position.set(-0.4, 0.9, 0); g.add(T.GROSCHEN_KOERPER, ...Object.values(q)); g.position.set(...GROSCHEN); g.scale.setScalar(GROSS); this.innen.add(g);
    }
    spiegeln() { if (this.spiegel || !this.halle || !this.lod) return; const [x, z] = aus(0, -2); this.spiegel = this.rundumbild(V(x, 4, z), [this.groschen]); for (const o of [this.halle, this.groschen]) o.traverse(q => { if (q.isMesh && q.material.isFlaeche) { q.material.envMap = this.spiegel; q.material.envMapIntensity = 0.8; q.material.needsUpdate = true; } }); }
    // ---------- Tafeln ----------
    tafelnBauen() {
        const G = this.G, st = G.state, minute = () => Math.floor(Date.now() / 60000), kurse = () => minute() + '/' + Object.values(st.markt).map(d => d[0]).join(), offen = () => [...laufende(st).map(a => ({ titel: titel(a), weg: schritt(a).text, lohn: a.lohn, zeit: `läuft, noch ${dauer(a.rest)}`, laeuft: true })), ...st.liefer.liste.filter(a => a.status === 'offen').map(a => ({ titel: titel(a), weg: a.art === 'fracht' ? weg(a) : `bestellt: ${weg(a)}`, lohn: a.lohn, zeit: `Zeit: ${dauer(a.zeit)}` }))];
        const ankauf = () => { const L = this.ladung; return { zeilen: [...waren('handel').map(id => ({ name: `${ERZ[id].name}, Barren`, farbe: hex(ERZ[id].farbe), preis: ankaufPreis('handel', id), t: trend('handel', id), hat: L.barren[id] ? kistenText(L.barren[id]) + ' da' : '' })), ...waren('handel', 'erz').map(id => ({ name: `${ERZ[id].name}, roh`, farbe: hex(ERZ[id].farbe), preis: ankaufPreis('handel', id, 'erz'), t: trend('handel', id, 'erz'), hat: L.erz[id] ? kistenText(L.erz[id]) + ' da' : '' }))], wert: ankaufWert('handel', 'barren', L.barren) + ankaufWert('handel', 'erz', L.erz) + this.schrottWert }; };
        const ART = { kursAussen: { stand: kurse, malen: T => maleKurse(T.x, T.W, T.H), px: 2048 }, kurs: { stand: kurse, malen: T => maleKurse(T.x, T.W, T.H), px: 2048 },
            auftraege: { stand: () => JSON.stringify(offen()), malen: T => maleAuftraege(T.x, T.W, T.H, offen()), px: 1280, tipp: 'Lieferaufträge ansehen', act: () => this.auftraege() }, ankauf: { stand: () => kurse() + JSON.stringify(this.ladung) + this.schrottWert, malen: T => maleAnkauf(T.x, T.W, T.H, ankauf()), px: 1280, tipp: 'Waren verkaufen', act: () => this.verkaufen() } };
        for (const [name, [p, d, [b, h]]] of Object.entries(TAFELN)) { const A = ART[name], T = new Tafel({ name: 'handel-' + name, art: name, breite: b, hoehe: h, px: A.px, reichweite: A.act ? 4 : 0, stand: A.stand, tipp: () => A.tipp || '', malen: (_, T) => A.malen(T), knoepfe: () => A.act ? [{ id: 'auf', x: 0, y: 0, w: T.W, h: T.H, tipp: A.tipp, act: A.act }] : [] }); const m = T.schirm(); m.material.color.setHex(0xc8c8c8); m.position.set(...p); m.rotation.y = d; this.innen.add(m); this.tafeln.push(T); }
    }
    // ---------- Boden und Hindernisse zum Laufen ----------
    boden(x, z) {
        if (this.an) { const b = this.G.bord.hoeheAussen(x, z); if (b != null && b <= this.pos.y + STUFE) return b; } const [a, c] = ein(x, z); return (a >= DECK[0][0] && a <= DECK[DECK.length - 1][0] && Math.abs(c) <= halbBreit(a)) || Object.values(PADS).some(P => aufPlatz(P, a, c)) || STEGE.some(r => imKasten(r, a, c)) ? 0 : null;
    }
    // Kreis um (x, z) frei?
    frei(x, z) {
        const p = RADIUS, [a, c] = ein(x, z), y = this.pos.y; if (this.an && this.G.bord.sperrt(x, z)) return false; if (this.an && y > 0.15 && this.G.bord.hoeheAussen(x, z) != null) return true;
        if (y < 1.15 && a > -66 && a < 78 && Math.abs(Math.abs(c) - halbBreit(a) + RELING) < p + 0.05 && !(c > 0 && LUECKEN.some(([u, v]) => a > u + p && a < v - p))) return false;
        for (const f of FEST) if (y < f[4] && a > f[0] - p && a < f[2] + p && c > f[1] - p && c < f[3] + p) return false; for (const [u, w, r, h] of RUND) if (y < h && Math.hypot(a - u, c - w) < r + p) return false;
        for (const [u, w, l, t, d, h] of SCHRAEG) { if (y >= h) continue; const dx = a - u, dz = c - w, k = Math.sin(d), q = Math.cos(d); if (Math.abs(dx * q - dz * k) < l + p && Math.abs(dx * k + dz * q) < t + p) return false; }
        for (const s of Object.values(this.schiffe)) { if (!s.g.visible) continue; const D = BORD[s.id], dx = x - s.g.position.x, dz = z - s.g.position.z, k = Math.sin(s.gier), q = Math.cos(s.gier), u = dx * q - dz * k, w = dx * k + dz * q - (D && D.versatz || 0); for (const r of D ? D.aussen : [[-s.breite, -s.laenge / 2, s.breite, s.laenge / 2]]) if (imKasten(r, u, w, p)) return false; }
        return true;
    }
    get lokal() { return ein(this.pos.x, this.pos.z); }
    get drin() { return imKasten(HALLE.r, ...this.lokal); }
    rein() { const [x, z] = aus(0, 6); this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.G.player.yaw = GIER; }
    // ---------- Landeplätze ----------
    passt(platz, id) { const D = this.G.shipDef(id), L = D && D.kollision; return !!PADS[platz] && (L ? L.laenge : 12) <= LIEGEPLATZ[platz].lang; }
    platzLage(platz) { const [mx, mz] = PADS[platz], [x, z] = aus(mx, mz); return { x, z, gier: GIER + LIEGEPLATZ[platz].gier }; }
    eigenerPlatz() { const st = this.G.state; return this.passt(st.ortPad, st.shipSel) ? st.ortPad : 'lieferungen'; }
    naechster() { const F = this.G.flight; let best = null, d = 1e9; for (const n in PADS) { if (!this.passt(n, F.id)) continue; const [x, z] = aus(PADS[n][0], PADS[n][1]), e = F.holder.position.distanceTo(_p.set(x, 8, z).add(M)); if (e < d) { d = e; best = n; } } return { platz: best, d }; }
    kannLanden() { const n = this.naechster(); return !!n.platz && n.d < 48 + this.G.flight.radius; }
    landen() { this.G.state.ortPad = this.naechster().platz || 'lieferungen'; super.landen(); }
    markenPunkt() { const p = this.platzLage(this.G.flying && this.naechster().platz || 'lieferungen'); return V(p.x, 9, p.z).add(M); }
    // Sprungtor: schräg vor den Landeplätzen, die ganze Station im Blick
    ankunft() { this.halleLaden(); return { p: this.welt(-34, 18, 150), blick: this.welt(4, 9, 10) }; }
    // ---------- Ankauf ----------
    get schiffHier() { return this.eigenesLaden(); }
    get wo() { return this.schiffHier ? ['schiff', 'an'] : ['an']; }
    // Erz und Barren, die gerade hier sind: { erz: { eisen: Stück … }, barren: … }
    get ladung() { const st = this.G.state, hier = this.an && st.shipAt === this.kennung; return Object.fromEntries(['erz', 'barren'].map(a => [a, Object.fromEntries(ERZE.map(e => [e.id, this.an ? st[a].an[e.id] + (hier ? st[a].schiff[e.id] : 0) : 0]))])); }
    get schrottWert() { const st = this.G.state, c = st.cargo; return this.an && st.shipAt === this.kennung && c && c.n ? Math.floor(c.value * UP.rec.vals[st.up.rec] * SCHROTT_ANTEIL) : 0; }
    verkaufen() {
        this.schiffHier; const st = this.G.state, L = this.ladung, sv = this.schrottWert, posten = art => waren('handel', art).filter(id => L[art][id]).map(id => { const n = L[art][id], v = ankaufWert('handel', art, { [id]: n }), viel = n > 1000; return zeile(`<b>${ERZ[id].name}${art === 'barren' ? '-Barren' : ', roh'}</b> ${kisten(n)}<small>${preisMit('handel', id, art)} für die nächste Kiste${n > KISTE.stueck ? `, im Schnitt ${fmt(v / n * KISTE.stueck)} ★` : ''}</small>`, `<span class="knoepfe">${viel ? `<button type="button" class="btn" data-ort="kauf:${art}:${id}:1000">10 Kisten</button>` : ''}<button type="button" class="btn pri" data-ort="kauf:${art}:${id}">${viel ? 'Alles' : 'Verkaufen'} · ${fmt(v)} ★</button></span>`); }).join('');
        const html = posten('barren') + posten('erz') + (sv ? zeile(`<b>Schrott</b> ${fmt(st.cargo.n)} Teile<small>aus dem Laderaum, etwas weniger als im Recycler von Depot-01</small>`, `<button type="button" class="btn pri" data-ort="schrott">Verkaufen · ${fmt(sv)} ★</button>`) : ''), metall = ['eisen', 'kupfer', 'titan'].filter(id => L.barren[id]);
        this.G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">${NAME} · Ankauf</small><h2 style="margin:0">Was hast du dabei?</h2><p style="margin:0">Verkaufst du viel vom Gleichen, sinkt der Preis und erholt sich in den nächsten Stunden wieder. ▲ heißt: Warten lohnt sich.</p>
            <div class="ship-up">${html || zeile(`<small>Gerade nichts, was wir kaufen. Gesucht: Barren aus ${waren('handel').map(id => ERZ[id].name).join(' und ')}, rohes Erz und Schrott aus dem Laderaum.</small>`, '')}</div>${metall.length ? `<p style="margin:0">Deine Barren aus ${metall.map(id => ERZ[id].name).join(' und ')} kauft Biber auf der Nordstern-Werft. Manchmal hängt auch hier ein Auftrag dafür an der Tafel.</p>` : ''}<button type="button" class="btn pri" data-act="ok">Fertig</button></div>`);
    }
    schrottVerkaufen() {
        this.schiffHier; const G = this.G, st = G.state, c = st.cargo, v = this.schrottWert; if (!v) { G.sound.deny(); return 0; } st.credits += v; st.stat.earned += v; st.stat.sold += c.n; st.stat.handelVerkauft = (st.stat.handelVerkauft || 0) + 1; G.ui.flash(`Groschen kauft ${fmt(c.n)} Teile Schrott + ${fmt(v)} ★`, true); G.sound.cash(); c.n = 0; c.value = 0; G.save(); return v;
    }
    // ---------- Lieferaufträge ----------
    auftraege() {
        const G = this.G, st = G.state; G.liefer.auffuellen(); const L = laufende(st), offen = st.liefer.liste.filter(a => a.status === 'offen'), raum = G.liefer.groesster, voll = L.length >= LIEFER.laufend;
        G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">${NAME} · Lieferaufträge</small><h2 style="margin:0">Ware sucht Fahrer</h2><p style="margin:0">Fracht wird von selbst geladen und abgeliefert, sobald dein Schiff an der richtigen Station steht. Bestellte Barren besorgst du selbst. Die Uhr läuft nur, solange du spielst.</p>
            ${L.length ? `<div class="ship-up"><b style="font-family:var(--head)">Läuft gerade (${L.length} von ${LIEFER.laufend})</b>${L.map(a => zeile(`<b>${titel(a)}</b> ${fmt(a.lohn)} ★<small>${schritt(a).text} · noch ${dauer(a.rest)}</small>`, `<button type="button" class="btn" data-ort="ab:${a.id}">Abbrechen</button>`)).join('')}</div>` : ''}
            <div class="ship-up"><b style="font-family:var(--head)">Neu an der Tafel</b>${offen.length ? offen.map(a => { const klein = a.art === 'fracht' && a.n > raum; return zeile(`<b>${titel(a)}</b><small>${a.art === 'fracht' ? weg(a) : `${a.wer} · Ziel: ${weg(a)}`} · Zeit: ${dauer(a.zeit)}</small>`, `<button type="button" class="btn${voll || klein ? '' : ' pri'}" data-ort="an:${a.id}"${voll || klein ? ' disabled' : ''}>${klein ? 'Schiff zu klein' : `Annehmen · ${fmt(a.lohn)} ★`}</button>`); }).join('') : zeile('<small>Gerade nichts da. Alle paar Minuten kommt etwas Neues.</small>', '')}</div>
            <button type="button" class="btn pri" data-act="ok">Fertig</button></div>`);
    }
    // ---------- Groschen ----------
    reden(preise = false) {
        const G = this.G, st = G.state, Z = st.stat; this.rede = 2.8; G.sound.voice(1.1, 6); Z.groschen = (Z.groschen || 0) + 1; const eigene = (st.ships || []).filter(id => G.shipDef(id));
        const spruch = Z.groschen === 1 ? 'Groschen ist mein Name. Kaufen, verkaufen, liefern. Alles andere ist mir zu kompliziert.' : pick(['Ein guter Preis ist wie Tee: Wer wartet, bekommt ihn, wer zu lange wartet, trinkt ihn kalt.', 'Bring mir nicht alles auf einmal. Bei der zehnten Kiste bin ich noch freundlich, bei der hundertsten nur noch höflich.', 'Die Segel? Die fangen Sonne, keinen Wind. Aber sie sehen gut aus, und gut aussehen ist das halbe Geschäft.', 'Dieses Schiff ist dreimal um den Mond gefahren. Dann habe ich den Anker geworfen und einen Teppich ausgerollt.', 'Helium-3! Drei Kugeln hinten am Heck, und keine ist voll. Du weißt, was ich damit sagen will.', 'Der Schlitz im Kopf? Trinkgeld. Danke der Nachfrage.', 'Leere Laderäume sind verlorenes Geld. Häng dir was von der Auftragstafel dran.', 'Biber zahlt gut für Metall. Ich zahle gut für den Rest. Wir reden trotzdem nicht miteinander.']);
        G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">Groschen · ${NAME}</small><h2 style="margin:0">An- und Verkauf</h2>${preise ? `${preisTabelle()}<p style="margin:0">▲ steigt in der nächsten halben Stunde, ▼ fällt. Der Rohpreis bei Kowalski und am Hochofen ist fest.</p>` : `<p style="margin:0">„${spruch}“</p>`}
            <div class="ship-tabs"><button type="button" class="btn pri" data-ort="verkaufen">Waren verkaufen</button><button type="button" class="btn pri" data-ort="auftraege">Aufträge ansehen</button>${preise ? '' : '<button type="button" class="btn pri" data-ort="preise">Preise vergleichen</button>'}</div>
            ${eigene.length && !preise ? `<div class="ship-up"><b style="font-family:var(--head)">Deine Schiffe</b>${eigene.map(id => zeile(G.shipDef(id).name, st.shipSel === id && st.shipAt === this.kennung ? `<small style="color:var(--ok)">steht auf ${LIEGEPLATZ[this.eigenerPlatz()].name}</small>` : `<button type="button" class="btn" data-ortruf="${id}">Hierher holen</button>`)).join('')}</div>` : ''}<button type="button" class="btn pri" data-act="ok">Bis bald, Groschen</button></div>`);
    }
    // Knöpfe in den Dialogen (data-ort)
    klick(was) {
        const [a, x, y, z] = was.split(':'), G = this.G; if (a === 'verkaufen') this.verkaufen(); else if (a === 'auftraege') this.auftraege(); else if (a === 'preise') this.reden(true); else if (a === 'schrott') { this.schrottVerkaufen(); this.verkaufen(); }
        else if (a === 'kauf') { this.rede = 1.5; if (G.erzladung.verkaufen('handel', x, this.wo, { ware: y, ...(z ? { stueck: +z } : {}) }).n) G.save(); this.verkaufen(); } else if (a === 'an') { G.liefer.annehmen(+x); this.auftraege(); } else if (a === 'ab') { G.liefer.abbrechen(+x); this.auftraege(); }
    }
    // Was kann man hier tun?
    orte() {
        const T = { haendler: ['Mit Groschen reden', () => this.reden(), 1.9, [0, -12.2]], auftraege: ['Lieferaufträge ansehen', () => this.auftraege(), 1.4, [-9.8, -8.4]], ankauf: ['Waren verkaufen', () => this.verkaufen(), 1.4, [9.8, -8.4]] }, L = PUNKTE.map(q => { const [t, act, y, v] = T[q.tun], [x, z] = aus(...q.pos), [sx, sz] = aus(...v); return { x, z, r: q.r, y, label: t, act, schild: [sx, y, sz] }; });
        const s = this.schiffe[0]; if (s && !BORD[s.id]) L.push({ x: s.g.position.x, z: s.g.position.z, r: Math.max(s.breite, s.laenge / 2) + 3, y: 2.2, label: `In ${this.G.shipDef(s.id).name} einsteigen und starten`, act: () => this.starten() }); return L;
    }
    // ---------- Jedes Bild ----------
    update(dt) { super.update(dt); if (this.an && this.drin && !this.G.bord.an) this.G.laden(12 * dt); }                    // in der Halle lädt der Anzug
    // auch aus der Ferne
    leben(dt) {
        const G = this.G; this.t += dt; this.ferne(this.lod, 1100); const d = G.camera.position.distanceTo(M), sicht = !G.inside || this.an || G.bord.imAll || !G.padleben || G.padleben.sichtbar(); this.group.visible = sicht; const nah = this.nahTeile.visible = sicht && d < NAH; this.eigenesZeigen(); this.hinweisFunk(dt); if (d < HALLE_AB) this.halleLaden();
        if (!sicht) return; if (d < 900) this.lampen.waehle(G.camera.position); if (!nah) return; if (d < 130) { this.spiegeln(); for (const T of this.tafeln) T.zeichnen(); } else this.tafeln[0].zeichnen(); this.vorhangT.offset.y = this.t * 0.06; if (!this.groschen) return;
        // Groschen dreht sich zu Astro, spricht mit Händen und Kopf und wirft ab und zu seine Münze
        const [x, z] = ein(G.camera.position.x - M.x, G.camera.position.z - M.z), dx = x - GROSCHEN[0], dz = z - GROSCHEN[2], weit = Math.hypot(dx, dz), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), hin = Math.atan2(dx, dz), soll = this.an && weit < 22 ? Math.max(-1.1, Math.min(1.1, hin)) : Math.sin(this.t * 0.17) * 0.6, dreh = wrap(soll - this.gier); this.gier += Math.sign(dreh) * Math.min(Math.abs(dreh), dt * 1.6); this.groschen.rotation.y = this.gier; this.groschen.position.y = GROSCHEN[1] + Math.sin(this.t * 1.6) * 0.012;
        this.rede = Math.max(0, this.rede - dt); const red = this.rede > 0 ? 1 : 0, T = this.teile; T.kopf.rotation.y = weit < 25 ? Math.max(-0.6, Math.min(0.6, wrap(hin - this.gier))) : Math.sin(this.t * 0.6) * 0.3; T.kopf.rotation.x = Math.sin(this.t * 1.1) * 0.03 + red * Math.sin(this.t * 12) * 0.05; T.kopf.rotation.z = Math.sin(this.t * 0.7) * 0.06;
        this.wurf -= dt; const w = this.wurf, u = w < 0.9 && w > 0 ? (0.9 - w) / 0.9 : 0; if (w <= 0) { this.wurf = red ? 2 : 4 + Math.random() * 5; if (this.an && this.drin && weit < 16) G.sound.tone(2100, 0.18, 'triangle', 0.03 * (1 - weit / 18), 1.02, 0.25); }
        T.l.rotation.x = -0.12 + Math.sin(this.t * 0.9) * 0.05 - red * 0.55 * Math.abs(Math.sin(this.t * 3.3)); T.r.rotation.x = -0.35 - 0.25 * Math.sin(u * Math.PI) - red * 0.15 * Math.abs(Math.sin(this.t * 2.7)); const a = T.r.rotation.x; T.muenze.position.set(-0.43, 0.9 - 0.44 * Math.cos(a) - 0.3 * Math.sin(a) + 0.1 + Math.sin(u * Math.PI) * 0.75, 0.3 * Math.cos(a) - 0.44 * Math.sin(a)); T.muenze.rotation.set(-Math.PI / 2 + u * Math.PI * 8, 0, 0);
    }
    hinweisFunk(dt) { const G = this.G, Z = G.state.stat; if (Z.handelFunk || Z.handel || !((Z.barren || 0) >= 100) || !G.playing || G.paused) return; this.funkT = (this.funkT || 0) + dt; if (this.funkT > 25) { Z.handelFunk = 1; G.ui.radio(`Kowalski hier: Für Platin und Helium-3 gibt es einen eigenen Händler, im ${NAME}. Das ist das alte Schiff mit den roten Segeln, 2.600 Meter draußen. Der Händler heißt Groschen und vergibt auch Lieferaufträge.`); } }
    // ---------- Kollision für Schiffe und Astro im Anzug ----------
    collide(p, vel, pad = 0) {
        if (p.distanceToSquared(M) > (125 + pad) ** 2) return false; let hit = false; const [lx, lz] = ein(p.x - M.x, p.z - M.z), L = _p.set(lx, p.y - M.y, lz);
        const kasten = ([x0, y0, z0, x1, y1, z1]) => {
            const T = [L.x - x0 + pad, x1 + pad - L.x, L.y - y0 + pad, y1 + pad - L.y, L.z - z0 + pad, z1 + pad - L.z], t = Math.min(...T); if (t <= 0) return; const j = T.indexOf(t), v = j & 1 ? 1 : -1, n = [0, 0, 0]; n[j >> 1] = v; L.x += n[0] * t; L.y += n[1] * t; L.z += n[2] * t; hit = true;
            const [wx, wz] = aus(n[0], n[2]), vn = vel.x * wx + vel.y * n[1] + vel.z * wz; if (vn < 0) { vel.x -= wx * vn * 1.3; vel.y -= n[1] * vn * 1.3; vel.z -= wz * vn * 1.3; } };
        for (const K of KOERPER) kasten(K); for (const s of Object.values(this.schiffe)) if (s.g.visible) { const [mx, mz] = ein(s.g.position.x, s.g.position.z), l = s.laenge / 2, q = Math.abs(Math.sin(s.gier - GIER)) > 0.7; kasten(q ? [mx - l, 0, mz - s.breite, mx + l, s.hoch, mz + s.breite] : [mx - s.breite, 0, mz - l, mx + s.breite, s.hoch, mz + l]); }
        if (hit) { const [x, z] = aus(L.x, L.z); p.set(x, L.y, z).add(M); } return hit;
    }
}
