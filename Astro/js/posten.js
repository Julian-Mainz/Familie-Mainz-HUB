// Astro räumt auf – Teil 15 (T15-6): der Außenposten „Windstille“ auf dem Planeten. Zahlen und Lagen: js/daten/posten.js, Modell: werkstatt/posten.py (modelle/posten.glb, geladen erst beim Anflug), Aufträge: js/daten/lieferung.js.
// Astro landet auf dem Platz davor und geht zu Fuß hinein: Wände, Rampe und Fußböden misst Gitter (js/absturz.js) aus dem Modell. Solange er dort steht, bleibt der Ort „boden“ (js/bodenort.js), dieser hier hängt sich nur dazu.
// Alles liegt in einer Gruppe in den Achsen des Postens. Wechselt die Welt, in der gerade gerechnet wird, legt stellen() sie neu hin (js/rahmen.js).
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { POSTEN, KOERPER, FLORA, TAFEL, INNEN, stufe, WACHSTUM } from './daten/posten.js';
import { LIEFER, laufende, titel, weg, schritt, postenAngebote } from './daten/lieferung.js';
import { ladeModell } from './kern/asset.js';
import { spielMaterialien, eigenLicht } from './ships.js';
import { LampenWahl, lampenAus } from './kern/oberflaeche.js';
import { hoehenDa } from './daten/boden.js';
import { Gitter } from './absturz.js';
import { Tafel } from './tafeln.js';
import { maleAuftraege } from './handelstafeln.js';

const R = PLANET.r, LADEN = 5000, SEHEN = 9000, WEIT = [0, 75, 280], INNEN_AB = 150, NAH = 260;      // ab hier laden und zeichnen, Stufen des Modells, Innenräume, Wände (m)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _w = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), EINS = V(1, 1, 1);
export const WER = { n: 'Flora', job: `Außenposten ${POSTEN.ruf}`, id: 'flora' };
const GLUT = { leucht_licht: 2.4, leucht_bernstein: 1.5, leucht_raum: 1.35, leucht_fenster: 0.8, leucht_tag: 0.6, leucht_violett: 1.7, leucht_gruen: 2, leucht_rot: 2, leucht_gruen2: 1.5 };
const fmt = n => Math.round(n).toLocaleString('de-DE'), pick = a => a[Math.floor(Math.random() * a.length)], dauer = s => s >= 5400 ? `${(s / 3600).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h` : `${Math.max(1, Math.ceil(s / 60))} min`;
const zeile = (l, r) => `<div class="schmelz-zeile"><span>${l}</span>${r}</div>`;
// Was in welcher Stufe im Gewächshaus wächst
const WAECHST = ['Setzlinge', 'Salat', 'Tomaten', 'Sonnenblumen und Kräuter', 'der erste blühende Baum des Planeten'];
const SPRUECHE = ['Der Windsack? Den hat mir ein Händler verkauft. Er hat gesagt, er sei fast neu. Das glaube ich ihm sofort.', 'Unter der Kuppel sind es 22 Grad. Davor wird es kälter als in Kowalskis Kaffeemaschine.', 'Auf dem Planeten wächst nichts, haben sie gesagt. Dann schau mal da rüber.', 'Ich rede mit den Tomaten. Sie widersprechen nie, das ist sehr angenehm.', 'Die Säcke draußen sind voll Mondstaub. Das hält die Strahlung ab, und davon habe ich nun wirklich genug.',
    'Mein Kopf ist ein Gewächshaus für eine einzige Pflanze. Sie heißt Gerda.', 'Wenn du Kaffeesatz übrig hast, bring ihn mit. Nicht für mich. Für die Kräuter.', 'Nachts sehe ich die Lichter der Stationen vorbeiziehen. Dann gieße ich noch eine Runde.'];

export class Posten {
    constructor(G) {
        this.G = G; const g = this.gruppe = new THREE.Group(); g.name = 'posten'; g.visible = false; g.matrixAutoUpdate = false; G.scene.add(g); this.da = false; this.weit = Infinity; this.t = 0; this.gitter = null; this.lampen = []; this.warF = 0; this.funkT = 0; this.rede = 0; this.gier = 0; this.tafeln = []; this.lage = V(0, 1e6, 0);
        this.achsen = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().fromArray(POSTEN.a), V().fromArray(POSTEN.n), V().fromArray(POSTEN.c))); this.A = V().fromArray(POSTEN.n).multiplyScalar(R + POSTEN.h); this.welt = new THREE.Quaternion(0, 0, 0, 0); this.mitte = V(); this.um = new THREE.Matrix4();
        this.ort = this.A.clone().multiplyScalar(1 + 8 / R).add(PLANET.mitte); this.ort.echt = true;                    // Mitte auf der echten Kugel, für Karte und Marken
        this.stellen();
    }
    // Spielstand: n = Lieferungen hierher, neu = wann das nächste Angebot kommt, funk = Kowalski hat davon erzählt, da = Flora hat Astro begrüßt
    get st() { const s = this.G.state; let a = s.posten; if (!a || typeof a !== 'object' || Array.isArray(a)) a = s.posten = {}; a.n = Math.max(0, Math.floor(+a.n || 0)); return a; }
    get stufe() { return stufe(this.st.n); }
    // ---------- Lage ----------
    stellen() {
        const W = this.G.gfx.planet.welt, M = HIER.mitte; if (this.welt.equals(W) && this.mitte.x === M.x && this.mitte.y === M.y && this.mitte.z === M.z) return; this.welt.copy(W); this.mitte.copy(M);
        const g = this.gruppe; _q.copy(W).invert(); g.matrix.compose(_v.copy(this.A).applyQuaternion(_q).add(M), _q.multiply(this.achsen), EINS); g.updateMatrixWorld(true); this.um.copy(g.matrix).invert(); this.lichterStellen();
        for (const T of this.tafeln) for (const n of T.netze) { delete n.userData.umkehr; delete n.userData.ort; }
    }
    lichterStellen() { for (const l of this.lampen) l.p.copy(l.lokal).applyMatrix4(this.gruppe.matrix); }
    // Punkt der Welt → Meter des Postens
    hin(p, o = _w) { return o.copy(p).applyMatrix4(this.um); }
    // Steht das eigene Schiff auf dem Landeplatz (oder dicht daneben)?
    get hier() { const B = this.G.boden; return B.steht && HIER.id === 'boden' && this.hin(B.M).length() < POSTEN.nah; }
    // ---------- Aufbauen ----------
    laden() { if (this.laedt || !hoehenDa()) return; this.laedt = true; ladeModell('posten').then(m => { if (m) this.bauen(m); }); }
    bauen(m) {
        const T = {}; for (const o of [...m.children]) { o.removeFromParent(); o.position.set(0, 0, 0); T[o.name] = o; } const innen = new THREE.Group(), aussen = this.lod = new THREE.LOD(), leise = this.G.settings.quality === 'low';
        [0, 1, 2].forEach(i => aussen.addLevel(T['AUSSEN_LOD' + i], WEIT[i])); innen.add(T.INNEN); this.pflanzen = [0, 1, 2, 3, 4].map(i => T['PFLANZEN_' + i]); innen.add(...this.pflanzen);
        const alle = o => { const L = []; o.updateMatrixWorld(true); o.traverse(q => { if (q.isMesh) L.push([q.geometry, q.material.name]); }); return L; }; this.waende = [...alle(T.AUSSEN_LOD0), ...alle(T.INNEN)];
        // Lampen aus den Leuchtflächen: innen warm, unter der Kuppel violett, draußen die Wegleuchten
        const L = (o, a) => lampenAus(o, a).map(l => ({ ...l, lokal: l.p.clone() })), li = [...L(T.INNEN, { feld: 1.3, namen: ['leucht_raum', 'leucht_licht'], farbe: 0xffdca8, staerke: 12, weite: 9 }), ...L(T.INNEN, { feld: 2, namen: ['leucht_violett'], farbe: 0xc8a8ff, staerke: 13, weite: 10 })], la = L(T.AUSSEN_LOD0, { feld: 1.5, namen: ['leucht_licht'], farbe: 0xffe2b8, staerke: 9, weite: 9 });
        this.lampen = [...li, ...la]; this.lichterStellen(); this.licht = new LampenWahl(li, leise ? 4 : 8); this.lichtAussen = new LampenWahl(la, leise ? 2 : 4);
        spielMaterialien(aussen, 'posten'); this.einrichten(aussen, 0.13, this.lichtAussen.licht); for (const o of [T.PLATZ, T.KISTE]) { spielMaterialien(o, 'posten'); this.einrichten(o, 0.1, this.lichtAussen.licht); }
        spielMaterialien(innen, 'posten', true); this.einrichten(innen, 0.75, this.licht.licht, 0.45); innen.traverse(o => { if (o.isMesh) o.castShadow = false; }); for (const p of this.pflanzen) p.traverse(o => { if (o.isMesh) o.material.side = THREE.DoubleSide; });
        this.innen = innen; this.platz = T.PLATZ; T.PLATZ.traverse(o => { o.castShadow = false; }); this.gruppe.add(aussen, innen, T.PLATZ); this.floraBauen(T); this.kistenBauen(T.KISTE); this.tafelBauen(); this.vorhang(); this.rot = []; aussen.traverse(o => { if (o.isMesh && o.material.name === 'leucht_rot') this.rot.push(o.material); });
        this.gruppe.traverse(o => { if (o !== this.gruppe) o.updateMatrix(); }); this.gruppe.updateMatrixWorld(true); this.da = true; this.wachsen();
    }
    einrichten(o, eigen, licht, spiegel) { const neu = new Map(); o.traverse(q => { if (!q.isMesh) return; let n = neu.get(q.material); if (!n) { n = q.material.clone(); neu.set(q.material, n); if (n.vertexColors) { eigenLicht(n, eigen); if (n.isFlaeche) n.lampen = licht; } if (spiegel) n.envMapIntensity *= spiegel; if (GLUT[n.name]) n.emissiveIntensity = GLUT[n.name]; if (n.name === 'glas_kuppel') { n.opacity = 0.2; n.color.setHex(0x0c1a18); n.emissive.setHex(0x1c3a34); n.emissiveIntensity = 0.3; n.envMapIntensity = 1.8; } } q.material = n; }); }
    floraBauen(T) {
        const g = this.flora = new THREE.Group(), q = this.teile = { kopf: T.FLORA_KOPF, l: T.FLORA_ARM_L, r: T.FLORA_ARM_R }; q.kopf.position.set(0, 1.03, 0); q.l.position.set(0.4, 0.86, 0); q.r.position.set(-0.4, 0.86, 0); g.add(T.FLORA_KOERPER, ...Object.values(q)); spielMaterialien(g, 'posten', true); this.einrichten(g, 0.32, this.licht.licht, 0.6); g.position.set(...FLORA); g.scale.setScalar(1.08); this.innen.add(g);
    }
    // Gelieferte Kisten auf dem Kistenplatz, höchstens neun
    kistenBauen(k) { this.stapel = [[-16.9, 0, -8.9], [-15.6, 0, -9.0], [-14.3, 0, -8.8], [-16.8, 0, -7.5], [-15.5, 0, -7.6], [-16.3, 0.79, -8.95], [-15, 0.79, -8.9], [-14.1, 0, -7.3], [-15.6, 1.58, -8.9]].map(([x, y, z], i) => { const o = k.clone(); o.position.set(x, y + 0.06, z); o.rotation.y = ((i * 37) % 11 - 5) * 0.035; o.visible = false; this.gruppe.add(o); return o; }); }
    // Luftvorhang in der offenen Tür
    vorhang() {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#04140e'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(150,255,205,${0.05 + (i % 5) * 0.03})`; x.fillRect(0, (i * 53) % 256, 64, 1 + (i * 7) % 4); }
        const t = this.vorhangT = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(0, INNEN.y + 1.2, -12.76); this.innen.add(m);
    }
    tafelBauen() {
        const G = this.G, liste = () => this.liste().map(a => a.status === 'laeuft' ? { titel: titel(a), weg: schritt(a).text, lohn: a.lohn, zeit: `läuft, noch ${dauer(a.rest)}`, laeuft: true } : { titel: titel(a), weg: weg(a), lohn: a.lohn, zeit: `Zeit: ${dauer(a.zeit)}` });
        const T = new Tafel({ name: 'posten-auftraege', art: 'auftraege', breite: 1.9, hoehe: 1.36, px: 1280, reichweite: 3.4, stand: () => JSON.stringify(liste()), tipp: () => 'Lieferaufträge ansehen', malen: (_, T) => maleAuftraege(T.x, T.W, T.H, liste()), knoepfe: () => [{ id: 'auf', x: 0, y: 0, w: T.W, h: T.H, tipp: 'Lieferaufträge ansehen', act: () => this.auftraege() }] });
        const m = T.schirm(); m.material.color.setHex(0xc0c0c0); m.position.set(TAFEL[0], TAFEL[1], TAFEL[2] - 0.06); this.innen.add(m); this.tafeln = [T]; G.boden.tafeln = this.tafeln;
    }
    // Aufträge, die mit dem Posten zu tun haben: erst die laufenden, dann die offenen von Floras Tafel
    liste() { const L = this.G.state.liefer.liste, mit = a => a.von === 'posten' || a.ziel === 'posten'; return [...L.filter(a => a.status === 'laeuft' && mit(a)), ...L.filter(a => a.status === 'offen' && a.tafel === 'posten')]; }
    // Das Gewächshaus zeigt, was schon geliefert wurde
    wachsen() { if (!this.da) return; const s = this.stufe, n = this.st.n; this.pflanzen.forEach((p, i) => { p.visible = i <= s; }); this.stapel.forEach((k, i) => { k.visible = i < n; }); }
    // Eine Lieferung hierher ist angekommen (js/auslieferung.js)
    geliefert(a) {
        const G = this.G, st = this.st, vor = this.stufe; st.n++; G.state.stat.posten = st.n; const s = this.stufe; this.wachsen(); if (this.da && this.weit < 200) { const p = this.stapel[Math.min(st.n, this.stapel.length) - 1].getWorldPosition(V()); G.staub.wehen(p, 14, 0.5, 1.6, 0.6, 0.25); }
        if (s > vor) this.neues = `${titel(a)}, genau das hat gefehlt! Schau unter die Kuppel: Dort wächst jetzt ${WAECHST[s]}.`; clearTimeout(this.dankT);                    // kommen mehrere Lieferungen zugleich an, dankt sie nur einmal
        this.dankT = setTimeout(() => { const n = this.st.n, offen = WACHSTUM[this.stufe], neu = this.neues; this.neues = null; G.ui.radio(neu || (offen ? `Danke, Astro! Noch ${offen - n} ${offen - n === 1 ? 'Lieferung' : 'Lieferungen'}, dann pflanze ich etwas Neues.` : 'Danke, Astro! Gerda winkt dir zu. Also, ich winke, sie hat ja keine Arme.'), WER); }, 1600);
    }
    // ---------- Aufträge und Flora ----------
    auffuellen() { return postenAngebote(this.G.state, this.st, this.G.liefer.groesster); }
    auftraege() {
        const G = this.G, st = G.state; this.auffuellen(); const L = this.liste(), an = L.filter(a => a.status === 'laeuft'), offen = L.filter(a => a.status === 'offen'), raum = G.liefer.groesster, voll = laufende(st).length >= LIEFER.laufend;
        G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">Außenposten ${POSTEN.ruf} · Lieferaufträge</small><h2 style="margin:0">Kisten für die Gärtnerin</h2><p style="margin:0">Steht dein Schiff auf dem Landeplatz, wird Fracht von selbst geladen und abgeliefert. Die Uhr läuft nur, solange du spielst.</p>
            ${an.length ? `<div class="ship-up"><b style="font-family:var(--head)">Läuft gerade</b>${an.map(a => zeile(`<b>${titel(a)}</b> ${fmt(a.lohn)} ★<small>${schritt(a).text} · noch ${dauer(a.rest)}</small>`, `<button type="button" class="btn" data-ort="ab:${a.id}">Abbrechen</button>`)).join('')}</div>` : ''}
            <div class="ship-up"><b style="font-family:var(--head)">Neu an der Tafel</b>${offen.length ? offen.map(a => { const klein = a.art === 'fracht' && a.n > raum; return zeile(`<b>${titel(a)}</b><small>${a.art === 'fracht' ? weg(a) : a.wer} · Zeit: ${dauer(a.zeit)}</small>`, `<button type="button" class="btn${voll || klein ? '' : ' pri'}" data-ort="an:${a.id}"${voll || klein ? ' disabled' : ''}>${klein ? 'Schiff zu klein' : `Annehmen · ${fmt(a.lohn)} ★`}</button>`); }).join('') : zeile('<small>Gerade nichts da. Alle paar Minuten kommt etwas Neues.</small>', '')}</div>
            <button type="button" class="btn pri" data-act="ok">Fertig</button></div>`);
    }
    reden() {
        const G = this.G, n = this.st.n, s = this.stufe, Z = G.state.stat, neu = !Z.flora; Z.flora = (Z.flora || 0) + 1; this.rede = 2.8; G.sound.voice(1.35, 6); const offen = WACHSTUM[s];
        G.dialog(`<div class="ship-dlg schmelz-dlg"><small style="color:var(--mut)">Flora · Außenposten ${POSTEN.ruf}</small><h2 style="margin:0">Unter Glas</h2><p style="margin:0">„${neu ? 'Ich bin Flora, Gärtnerin. Der Posten heißt Windstille, weil es hier keine Luft gibt und also auch keinen Wind. Ich will zeigen, dass auf diesem grauen Klotz etwas wachsen kann. Dafür brauche ich Erde, Rohre und Saatgut, und jemanden, der Kisten fliegt.' : pick(SPRUECHE)}“</p>
            <div class="ship-up"><b style="font-family:var(--head)">Das Gewächshaus</b>${zeile(`<b>${s ? WAECHST.slice(0, s + 1).join(', ') : 'Setzlinge'}</b><small>${n} ${n === 1 ? 'Lieferung' : 'Lieferungen'} bisher${offen ? ` · nach ${!n ? 'der ersten' : offen - n === 1 ? 'einer weiteren' : `${offen - n} weiteren`} wächst hier: ${WAECHST[s + 1]}` : ' · die Kuppel ist voll'}</small>`, '')}</div>
            <div class="ship-tabs"><button type="button" class="btn pri" data-ort="auftraege">Aufträge ansehen</button></div><button type="button" class="btn pri" data-act="ok">Bis bald, Flora</button></div>`);
    }
    klick(was) { const [a, x] = was.split(':'), G = this.G; if (a === 'auftraege') this.auftraege(); else if (a === 'an') { G.liefer.annehmen(+x); this.auftraege(); } else if (a === 'ab') { G.liefer.abbrechen(+x); this.auftraege(); } }
    // Ziele zum Laufen (js/bodenort.js), in den Metern des Landeplatzes. M = seine Lage in der Welt
    ziele(M) {
        if (!this.da || this.weit > 120) return []; const L = (x, y, z, r, label, act, hoch) => { const p = _v.set(x, y, z).applyMatrix4(this.gruppe.matrix); return { x: p.x - M.x, z: p.z - M.z, y: p.y - M.y, r, hoch: p.y - M.y - (y - INNEN.y), label, act, schild: [p.x - M.x, p.y - M.y, p.z - M.z] }; };
        return [L(FLORA[0], 2.35, FLORA[2], 2.3, 'Mit Flora reden', () => this.reden()), { ...L(TAFEL[0], 1.95, TAFEL[2] + 1.2, 1.5, 'Lieferaufträge ansehen', () => this.auftraege()) }];
    }
    // ---------- Laufen ----------
    zu(p, r) {
        if (!this.gitter || this.weit > 120) return false; const l = this.hin(p); if (Math.hypot(l.x - FLORA[0], l.z - FLORA[2]) < 0.45 + r * 0.6 && l.y < 2) return true; return l.y > -2 && l.y < 14 && this.gitter.zu(l.x, l.z, l.y + 0.55, l.y + 1.7, r * 0.8);
    }
    // Trittfläche über dem Boden → Höhe über den Füßen oder null. Der Fußboden (40 cm) zählt auch von ganz unten: Nach dem Laden eines Spielstands steht Astro dort, bis das Modell da ist
    tritt(p) { if (!this.gitter || this.weit > 120) return null; const l = this.hin(p), t = l.y > -2 && l.y < 14 ? this.gitter.tritt(l.x, l.z, l.y + 0.58) : null; return t != null && t > 0.1 ? t - l.y : null; }
    // Ist die Stelle p drinnen? Dort gibt es Luft und Strom
    drin(p) { if (!this.da || this.weit > 60) return false; const l = this.hin(p), [a, b, c, d] = INNEN.halle, [x, z, r] = INNEN.kuppel; return l.y > 0.1 && l.y < 6 && (l.x > a && l.x < c && l.z > b && l.z < d || Math.hypot(l.x - x, l.z - z) < r || Math.abs(l.x) < 1.35 && l.z > d - 0.5 && l.z < -12.8 || l.x > c - 0.2 && l.x < x && Math.abs(l.z - z) < 1.1); }
    // ---------- Fliegen ----------
    // Steht an der Stelle n (Richtung, Rahmen des Depots) im Umkreis r etwas vom Posten?
    imWeg(n, r) { const P = POSTEN; if (n.x * P.n[0] + n.y * P.n[1] + n.z * P.n[2] < 0.99995) return false; const x = (n.x * P.a[0] + n.y * P.a[1] + n.z * P.a[2]) * R, z = (n.x * P.c[0] + n.y * P.c[1] + n.z * P.c[2]) * R; return KOERPER.some(([a, b, k]) => Math.hypot(x - a, z - b) < r + k + 1.5) || Math.hypot(x, z + 11) < r + 2.5; }
    // Schiffe prallen an Zylindern ab
    anstossen(p, vel, rad) {
        if (this.weit > 400) return; const l = this.hin(p); for (const [x, z, r, h] of KOERPER) {
            const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz), oben = l.y - h, aus = d - r; if (aus >= rad || oben >= rad || d < 1e-3) continue; let tief; if (oben > aus) { _v.set(0, 1, 0); tief = rad - oben; } else { _v.set(dx / d, 0, dz / d); tief = rad - aus; } if (oben > 0 && aus > 0) { const e = Math.hypot(oben, aus); if (e >= rad) continue; tief = rad - e; _v.set(dx / d * aus / e, oben / e, dz / d * aus / e); }
            const n = _v.transformDirection(this.gruppe.matrix); p.addScaledVector(n, tief); l.addScaledVector(V().copy(n).transformDirection(this.um), tief); const vn = vel.dot(n); if (vn < 0) vel.addScaledVector(n, -vn * 1.2);
        }
    }
    // ---------- Jedes Bild ----------
    leben(dt, cam) {
        const G = this.G; this.stellen(); this.hin(cam, this.lage); const w = this.weit = this.lage.length(); if (w < LADEN) this.laden(); const sicht = this.gruppe.visible = this.da && w < SEHEN; this.funk(dt); if (!sicht) return; this.t += dt; const t = this.t, nah = w < INNEN_AB;
        if (!this.gitter && w < NAH) this.gitter = new Gitter(this.waende); this.innen.visible = nah; this.platz.visible = w < 1600; const an = t % 2 < 0.22; for (const m of this.rot) m.emissiveIntensity = an ? 7 : 0.4; if (w < 400) this.lichtAussen.waehle(cam); if (!nah) return;
        this.licht.waehle(cam); this.vorhangT.offset.y = t * 0.06; if (this.hier && !this.st.da && G.amBoden) { this.st.da = 1; this.auffuellen(); setTimeout(() => G.ui.radio(`Besuch! Willkommen auf ${POSTEN.ruf}. Komm rein, die Tür steht offen, der Vorhang hält die Luft drin. Ich bin Flora.`, WER), 2600); }
        this.floraLeben(dt);
    }
    // Sie dreht sich zu Astro, gießt ihre Töpfe und winkt, wenn er hereinkommt
    floraLeben(dt) {
        const l = this.lage, t = this.t, q = this.teile, dx = l.x - FLORA[0], dz = l.z - FLORA[2], weit = Math.hypot(dx, dz), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), bei = this.G.amBoden && weit < 8, soll = bei ? Math.atan2(dx, dz) : Math.PI + Math.sin(t * 0.13) * 0.4, dreh = wrap(soll - this.gier), f = this.flora; this.gier += Math.sign(dreh) * Math.min(Math.abs(dreh), dt * 1.8); f.rotation.y = this.gier; f.position.y = FLORA[1] + Math.sin(t * 1.7) * 0.01;
        if (bei && !this.sah) this.wink = 2.2; this.sah = bei || (this.sah && weit < 11); this.wink = Math.max(0, (this.wink || 0) - dt); this.rede = Math.max(0, this.rede - dt); const w = Math.min(1, this.wink * 2), r = this.rede > 0 ? 1 : 0, giesst = bei ? 0 : Math.max(0, Math.sin(t * 0.5)); this.gk = (this.gk || 0) + (giesst - (this.gk || 0)) * Math.min(1, dt * 3);
        q.kopf.rotation.set(Math.sin(t * 9) * 0.05 * r + 0.12 * this.gk, Math.sin(t * 0.7) * 0.12, Math.sin(t * 1.1) * 0.05); q.l.rotation.set(-0.15 - w * 2.3 - r * 0.5 - r * Math.sin(t * 6) * 0.2, 0, w * (0.35 + Math.sin(t * 9) * 0.3)); q.r.rotation.set(-0.1 - this.gk * 0.55 + r * Math.sin(t * 5) * 0.12, 0, -0.08);
    }
    // Kowalski erzählt einmal davon, sobald Astro schon einmal gelandet ist
    funk(dt) { const G = this.G; if (!G.flying || G.probe || G.flight.landung || !dt || this.st.funk || this.st.da || !(G.state.stat.gelandet > 0) || !(G.state.absturz && G.state.absturz.funk)) return; if ((this.funkT += dt) < 60) return; this.st.funk = 1; G.ui.radio('Kowalski hier. Stell dir vor, unten auf dem Planeten wohnt jemand! Eine Gärtnerin mit Gewächshaus, und sie zahlt für Lieferungen. Auf der Sternkarte heißt das Außenposten.'); }
    get nah() { return this.da && this.weit < 180; }
}
