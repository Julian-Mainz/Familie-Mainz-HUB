// Astro räumt auf – Erz und Barren einladen und verkaufen (Teil 13): Kisten am Anzug, Erz und Barren im Laderaum des Schiffs, Ankauf im Recycler von Depot-01, an der Raffinerie, bei Biber und an der Handelsstation.
// Zu Fuß schweben bis zu drei Kisten (je 100 Stück) neben Astro her, man sieht das Erz darin liegen. An Bord wandert alles in den Laderaum, dort belegt eine Kiste so viel Platz wie 500 Teile Schrott.
// Spielstand: st.erz und st.barren = { an: Anzug, schiff: Laderaum }, je Erz die Zahl der Stücke. Barren brauchen so viel Platz wie Erz. Preise und Rechnen: js/daten/erz.js und js/daten/schmelze.js.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { flaeche } from './kern/oberflaeche.js';
import { ERZE, ERZ, KISTE, ANZUG_KISTEN, sauber, stueckIn, wertVon, teileVon, kistenText } from './daten/erz.js';
import { ANKAUF, grundPreis, ankaufWert, waren } from './daten/ankauf.js';
import { marktAnmelden, verkauft } from './daten/markt.js';
import { abholen, schmelzeSauber } from './daten/schmelze.js';
import { rng } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), fmt = n => Math.round(n).toLocaleString('de-DE'), OBEN = V(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler(), HAUFEN = 26;
// Platz der Kisten neben Astro: [rechts, hoch, vor] in Metern, gedreht mit dem Blick
const PLATZ = [[-1.75, -1.42, 2.15], [-2.35, -1.25, .75], [-1.55, -1.35, -.65]];
export const kistenMaterial = name => name.startsWith('leucht') ? new THREE.MeshStandardMaterial({ name, color: 0x140d04, emissive: 0xffa52e, emissiveIntensity: 1.5, roughness: 0.4 })
    : flaeche(name === 'kiste_rahmen' ? 'container_kiste' : name === 'kiste_blech' ? 'metall_kiste' : 'haut_dunkel', { ...{ kiste_rahmen: { color: 0xc98a1c, roughness: 0.5, metalness: 0.25 }, kiste_blech: { color: 0x7d838a, roughness: 0.48, metalness: 0.45 }, kiste_dunkel: { color: 0x2a2d31, roughness: 0.55, metalness: 0.3 } }[name], innen: true, vertexColors: false });

// Brocken so verschieben, dass er nicht durch die Wände oder den Boden der Kiste ragt; oben darf er herausschauen
const INNEN = [[-.47, .47], [.07, .98], [-.32, .32]], _b = new THREE.Box3();
function hinein(m) {
    m.updateMatrixWorld(true); _b.setFromObject(m, true); ['x', 'y', 'z'].forEach((a, i) => { const [u, o] = INNEN[i], lo = _b.min[a], hi = _b.max[a]; m.position[a] += hi - lo > o - u ? (u + o - lo - hi) / 2 : lo < u ? u - lo : hi > o ? o - hi : 0; });
}

// Barren: oben schmaler gegossen, zu zweit nebeneinander und in fünf Lagen gestapelt
const BARREN = (() => { const g = new THREE.BoxGeometry(0.41, 0.1, 0.185), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.78); } g.computeVertexNormals(); return g; })(), BARREN_MAT = {};
const barrenMat = id => BARREN_MAT[id] || (BARREN_MAT[id] = (() => { const L = ERZ[id].look, m = flaeche('metall_barren', { color: id === 'eisen' ? 0x8d9196 : L.metall, roughness: 0.3, metalness: id === 'helium' ? 0.2 : 0.55, env: 1.1, innen: true, vertexColors: false }); if (id === 'helium') { m.emissive.setHex(0x3fa6d8); m.emissiveIntensity = 0.35; } else { m.emissive.copy(m.color); m.emissiveIntensity = 0.16; } return m; })());
const barrenPlatz = j => [(j % 2 - 0.5) * 0.45, 0.125 + Math.floor(j / 6) * 0.107, (Math.floor(j / 2) % 3 - 1) * 0.205];

export class Erzladung {
    constructor(G) {
        this.G = G; const st = G.state, e = st.erz && typeof st.erz === 'object' ? st.erz : {}; const b = st.barren || {}; st.erz = { an: sauber(e.an), schiff: sauber(e.schiff) }; st.barren = { an: sauber(b.an), schiff: sauber(b.schiff) }; st.schmelze = schmelzeSauber(st.schmelze); marktAnmelden(st); this.kisten = []; this.gier = null; this.da = false; this.stand = '';
        this.gruppe = new THREE.Group(); this.gruppe.name = 'erzkisten'; this.gruppe.visible = false; G.scene.add(this.gruppe);
        this.fertig = Promise.all([ladeModell('erze'), G.asteroiden.fertig]).then(([m]) => m && this.bauen(m));
    }
    bauen(m) {
        let k = null; m.traverse(o => { if (o.name === 'kiste_LOD0') k = o; }); if (!k) return false; const mats = {}; k.position.set(0, 0, 0); k.traverse(o => { if (!o.isMesh) return; const n = o.material.name; o.material = mats[n] || (mats[n] = kistenMaterial(n)); o.castShadow = o.receiveShadow = true; });
        for (let i = 0; i < ANZUG_KISTEN; i++) { const g = new THREE.Group(), r = rng(410 + i); g.add(k.clone(true)); g.userData.erz = new THREE.Group(); g.add(g.userData.erz); g.visible = false; this.gruppe.add(g);
            // Plätze der Brocken: von unten nach oben, dicht an dicht
            g.userData.plaetze = Array.from({ length: HAUFEN }, (_, j) => { const h = j / HAUFEN; return { p: V((r() - .5) * .78, .10 + h * .60, (r() - .5) * .50), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), s: .25 + r() * .09, f: Math.floor(r() * 3) }; });
            this.kisten.push({ g, p: V(...PLATZ[i]), inhalt: '' }); }
        this.da = true; return true;
    }
    // ---------- Rechnen ----------
    get an() { return this.G.state.erz.an; }
    get schiff() { return this.G.state.erz.schiff; }
    get anzugPlatz() { return ANZUG_KISTEN * KISTE.stueck - this.amAnzug; }
    get amAnzug() { return stueckIn(this.an) + stueckIn(this.G.state.barren.an); }
    get schiffPlatz() { const F = this.G.flight; return F && F.def && !this.G.probe ? Math.max(0, Math.floor((F.cap - F.belegt) / KISTE.teile * KISTE.stueck)) : 0; }   // in Stück
    // Wer die Raffinerie kennt, behält sein Erz: Der Recycler in Depot-01 kauft es dann nicht mehr von selbst bei der Landung oder am Abgabeport
    get behalten() { return !!this.G.state.stat.raffinerie; }
    platz() { return this.G.flying ? this.schiffPlatz : this.anzugPlatz; }
    // Erz einladen, gibt zurück, wie viele Stück Platz hatten. leise = der Bohrlaser meldet selbst, wenn alles eingesaugt ist
    nehmen(id, n, leise = false) {
        const G = this.G, st = G.state, m = Math.min(n, this.platz()); if (m <= 0) return 0; const wo = G.flying ? this.schiff : this.an; wo[id] += m; st.stat.erz = (st.stat.erz || 0) + m;
        if (!Array.isArray(st.erzArten)) st.erzArten = []; if (!st.erzArten.includes(id)) { st.erzArten.push(id); G.ui.flash(`Neues Erz: ${ERZ[id].name}`, true); G.radio('erz', 1, ERZ_FUNK[id]); }
        if (!leise) G.ui.ereignis(`+ ${m} ${ERZ[id].name} // ${G.flying ? `Laderaum ${kistenText(stueckIn(wo))} Kisten` : `Kisten ${kistenText(this.amAnzug)} von ${ANZUG_KISTEN}`}`, 'teile'); return m;
    }
    umladen() {
        const B = this.G.state.barren; if (!this.amAnzug) return 0; let frei = this.schiffPlatz, m = 0; for (const [von, nach] of [[B.an, B.schiff], [this.an, this.schiff]]) for (const e of [...ERZE].reverse()) { const k = Math.min(von[e.id], frei); von[e.id] -= k; nach[e.id] += k; frei -= k; m += k; }
        if (m) this.G.ui.ereignis(`${kistenText(m)} Kisten in den Laderaum geladen`, 'ok'); return m;
    }
    // Einziger Weg, Erz (art 'erz') oder Barren (art 'barren') zu verkaufen. ort = Ankaufstelle in js/daten/ankauf.js, wos = woher: 'schiff' (Laderaum), 'an' (Anzug).
    // Der Verkauf drückt den Preis an dieser Stelle (js/daten/markt.js). Ohne ware und stueck geht alles weg, was die Stelle nimmt. Gibt { n: Stück, v: Erlös, je: { eisen: Stück, … } } zurück. Strom im Recycler ist vorher geprüft
    verkaufen(ort, art, wos, { ware = null, stueck = Infinity } = {}) {
        const G = this.G, st = G.state, je = sauber(); let n = 0; for (const id of ware ? [ware] : waren(ort, art)) if (grundPreis(ort, id, art) > 0) for (const wo of wos) { const o = st[art][wo], k = Math.min(o[id], stueck - je[id]); if (k > 0) { o[id] -= k; je[id] += k; n += k; } }
        if (!n) return { n, v: 0, je }; const v = ankaufWert(ort, art, je); verkauft(ort, art, je); const z = art === 'erz' ? 'erzVerkauft' : 'barrenVerkauft', arten = ERZE.filter(e => je[e.id]).map(e => e.name); st.credits += v; st.stat.earned += v; st.stat[z] = (st.stat[z] || 0) + n; if (ort === 'handel') st.stat.handelVerkauft = (st.stat.handelVerkauft || 0) + n;
        G.ui.flash(`${ANKAUF[ort].wer || ANKAUF[ort].name} kauft ${art === 'erz' ? 'Erz' : 'Barren'}: ${kistenText(n)} ${n === KISTE.stueck ? 'Kiste' : 'Kisten'} (${arten.join(', ')}) + ${fmt(v)} ★`, true); G.sound.cash(); return { n, v, je };
    }
    // Fertige Barren aus der Raffinerie mitnehmen, so viele Platz haben
    barrenHolen(wo) { const st = this.G.state, { n, L } = abholen(st.schmelze, wo === 'schiff' ? this.schiffPlatz : this.anzugPlatz); for (const e of ERZE) st.barren[wo][e.id] += L[e.id]; if (n) st.stat.barren = (st.stat.barren || 0) + n; return n; }
    // Kleineres Schiff gewählt: Was nicht mehr hineinpasst, geht nicht verloren. Barren bringt die Raffinerie in ihr Lager, Erz wird roh verkauft
    ueberladung() {
        const G = this.G, st = G.state, F = G.flight; if (!F.def || F.id !== st.shipSel || G.probe || G.bord.an || F.belegt <= F.cap) return; if (G.liefer.zurueck(F.belegt - F.cap) && F.belegt <= F.cap) return; const B = st.barren.schiff, E = st.erz.schiff; let zu = Math.ceil((F.belegt - F.cap) * KISTE.stueck / KISTE.teile), b = 0, roh = sauber();
        for (const e of ERZE) { const k = Math.min(B[e.id], zu); B[e.id] -= k; st.schmelze.lager[e.id] += k; zu -= k; b += k; } for (const e of ERZE) { const k = Math.min(E[e.id], zu); E[e.id] -= k; roh[e.id] = k; zu -= k; } const r = stueckIn(roh), v = wertVon(roh);
        if (b) G.ui.ereignis(`Laderaum zu klein: ${kistenText(b)} Kisten Barren liegen im Lager von Nyra\'s Hochofen`, 'port'); if (r) { st.credits += v; st.stat.earned += v; st.stat.erzVerkauft = (st.stat.erzVerkauft || 0) + r; G.ui.ereignis(`Laderaum zu klein: ${kistenText(r)} Kisten Erz roh verkauft, + ${fmt(v)} ★`, 'port'); }
    }
    wert(wo = this.G.flying ? 'schiff' : 'an') { return wertVon(this.G.state.erz[wo]); }
    // ---------- Jedes Bild ----------
    // dahin fliegt losgebohrtes Erz: in die erste nicht volle Kiste, im Schiff zum Bug
    ziel(o = V()) {
        const G = this.G; if (G.flying) return o.copy(G.flight.nozzle || V()).applyMatrix4(G.flight.holder.matrixWorld); const i = Math.min(ANZUG_KISTEN - 1, Math.floor(Math.max(0, this.amAnzug - 1) / KISTE.stueck)), k = this.kisten[i];
        return k ? o.set(0, .55, 0).applyQuaternion(k.g.quaternion).add(k.g.position) : o.copy(G.player.pos);
    }
    update(dt) {
        const G = this.G, fuss = (!G.inside || (G.amBoden && !G.rover.faehrt)) && !G.flying && G.playing, n = this.amAnzug; this.ueberladung(); if (n && (G.flying || (G.bord && G.bord.an && G.bord.imAll) || G.boden.beladen) && dt) this.umladen();
        const bohr = G.tools && G.tools.cur === 'bohr', zeigen = this.da && fuss && (n > 0 || bohr); this.gruppe.visible = zeigen; if (!zeigen) { this.gier = null; return; }
        const P = G.player, t = performance.now() / 1000, voll = Math.ceil(n / KISTE.stueck), zahl = Math.max(1, Math.min(ANZUG_KISTEN, voll + (n % KISTE.stueck === 0 && n < ANZUG_KISTEN * KISTE.stueck && bohr ? 1 : 0)));
        if (this.gier == null) this.gier = P.yaw; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); this.gier += wrap(P.yaw - this.gier) * (1 - Math.exp(-dt * 4)); this.nick = (this.nick || 0) + ((G.amBoden ? 0 : P.pitch) - (this.nick || 0)) * (1 - Math.exp(-dt * 4)); _q.setFromEuler(_e.set(this.nick * .9, this.gier, 0, 'YXZ'));   // auch beim Blick nach unten oder oben bleiben sie links neben Astro
        this.zug = (this.zug || V()).lerp(P.vel, 1 - Math.exp(-dt * 3)); const ruck = this.zug.clone().sub(P.vel).multiplyScalar(.10).clampLength(0, 1.1);          // beim Beschleunigen bleiben die Kisten kurz zurück
        this.kisten.forEach((k, i) => { k.g.visible = i < zahl; if (!k.g.visible) return; const [x, y, z] = PLATZ[i]; k.g.position.set(x, y + Math.sin(t * 1.1 + i * 2) * .035, -z).applyQuaternion(_q).add(P.pos).add(ruck); if (G.amBoden) k.g.position.y = G.boden.M.y + Math.max(G.boden.pos.y, G.boden.gelaende(k.g.position.x - G.boden.M.x, k.g.position.z - G.boden.M.z)) + .3 + Math.sin(t * 1.1 + i * 2) * .035;   // unten schweben sie knapp über dem Staub
            k.g.quaternion.copy(_q); k.g.rotateY(.22 + i * .35); k.g.rotateZ(Math.sin(t * .8 + i) * .03); });
        const stand = ERZE.map(e => this.an[e.id] + '/' + G.state.barren.an[e.id]).join(); if (stand !== this.stand) { this.stand = stand; this.fuellen(); }
    }
    // Brocken in die Kisten legen, das wertvollste Erz oben
    fuellen() {
        const A = this.G.asteroiden, L = []; for (const e of ERZE) for (let i = 0; i < this.an[e.id]; i++) L.push(e.id); for (const e of ERZE) for (let i = 0; i < this.G.state.barren.an[e.id]; i++) L.push('b:' + e.id);
        this.kisten.forEach((k, i) => { const teil = L.slice(i * KISTE.stueck, (i + 1) * KISTE.stueck), z = Math.ceil(teil.length / KISTE.stueck * HAUFEN), ids = Array.from({ length: z }, (_, j) => teil[Math.min(teil.length - 1, Math.floor((j + .5) / HAUFEN * KISTE.stueck))]), sig = ids.join(); if (sig === k.inhalt) return; k.inhalt = sig; const g = k.g.userData.erz; g.clear();
            ids.forEach((id, j) => { if (id.startsWith('b:')) { const m = new THREE.Mesh(BARREN, barrenMat(id.slice(2))); m.position.set(...barrenPlatz(j)); m.rotation.y = (j * 7 % 5 - 2) * 0.012; m.castShadow = m.receiveShadow = true; g.add(m); return; } const q = k.g.userData.plaetze[j], V0 = A.vorlagen[id]; if (!V0) return; const m = new THREE.Mesh(V0[q.f][1], A.erzMat[id]); m.position.copy(q.p); m.quaternion.copy(q.q); m.scale.setScalar(q.s); hinein(m); m.castShadow = m.receiveShadow = true; g.add(m); }); });
    }
}
const ERZ_FUNK = {
    eisen: 'Kowalski hier: Eisenerz! Bring die Kisten her, der Recycler zahlt dir den Rohpreis.',
    kupfer: 'Kowalski hier: Kupfer. Das bringt schon mehr als Eisen. Roh zahlen wir allerdings nicht mal die Hälfte vom Barrenpreis.',
    titan: 'Kowalski hier: Titan, sieh an. Das gibt es nicht überall. Als Barren bringt es richtig Geld.',
    platin: 'Kowalski hier: Platin! Davon gibt es da draußen nicht viel, also gut aufpassen.',
    helium: 'Kowalski hier: Helium-3! Das Zeug ist ein Vermögen wert. Im Fernfeld musst du nur dein Dosimeter im Blick behalten, Astro.',
};
