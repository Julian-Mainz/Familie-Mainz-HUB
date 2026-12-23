// Astro räumt auf – Erz einladen und verkaufen (Teil 13, T13-3): Erzkisten am Anzug, Erz im Laderaum des Schiffs, Ankauf im Recycler von Depot-01.
// Zu Fuß schweben bis zu drei Kisten (je 100 Stück) neben Astro her, man sieht das Erz darin liegen. An Bord wandert alles in den Laderaum, dort belegt eine Kiste so viel Platz wie 500 Teile Schrott.
// Spielstand: st.erz = { an: Anzug, schiff: Laderaum }, je Erz die Zahl der Stücke. Preise und Rechnen: js/daten/erz.js.
import * as THREE from '../three.module.min.js';
import { ladeModell } from './kern/asset.js';
import { flaeche } from './kern/oberflaeche.js';
import { ERZE, ERZ, KISTE, ANZUG_KISTEN, sauber, stueckIn, wertVon, teileVon, kistenText } from './daten/erz.js';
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

export class Erzladung {
    constructor(G) {
        this.G = G; const st = G.state, e = st.erz && typeof st.erz === 'object' ? st.erz : {}; st.erz = { an: sauber(e.an), schiff: sauber(e.schiff) }; this.kisten = []; this.gier = null; this.da = false; this.stand = '';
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
    get anzugPlatz() { return ANZUG_KISTEN * KISTE.stueck - stueckIn(this.an); }
    get schiffPlatz() { const F = this.G.flight; return F && F.def && !(this.G.werft && this.G.werft.probe) ? Math.max(0, Math.floor((F.cap - F.belegt) / KISTE.teile * KISTE.stueck)) : 0; }   // in Stück
    platz() { return this.G.flying ? this.schiffPlatz : this.anzugPlatz; }
    // Erz einladen, gibt zurück, wie viele Stück Platz hatten
    nehmen(id, n) {
        const G = this.G, st = G.state, m = Math.min(n, this.platz()); if (m <= 0) return 0; const wo = G.flying ? this.schiff : this.an; wo[id] += m; st.stat.erz = (st.stat.erz || 0) + m;
        if (!Array.isArray(st.erzArten)) st.erzArten = []; if (!st.erzArten.includes(id)) { st.erzArten.push(id); G.ui.flash(`Neues Erz: ${ERZ[id].name}`, true); G.radio('erz', 1, ERZ_FUNK[id]); }
        G.ui.ereignis(`+ ${m} ${ERZ[id].name} // ${G.flying ? `Laderaum ${kistenText(stueckIn(wo))} Kisten` : `Kisten ${kistenText(stueckIn(wo))} von ${ANZUG_KISTEN}`}`, 'teile'); return m;
    }
    umladen() {
        const von = this.an, n = stueckIn(von); if (!n) return 0; let frei = this.schiffPlatz, m = 0; for (const e of [...ERZE].reverse()) { const k = Math.min(von[e.id], frei); von[e.id] -= k; this.schiff[e.id] += k; frei -= k; m += k; }
        if (m) this.G.ui.ereignis(`${kistenText(m)} Kisten Erz in den Laderaum geladen`, 'ok'); return m;
    }
    // Recycler in Depot-01: kauft rohes Erz zum festen Preis. wo = 'an' (Abgabeport) oder 'schiff' (Landung). Der Strom ist vorher geprüft
    verkaufen(wo) {
        const G = this.G, st = G.state, o = st.erz[wo], n = stueckIn(o); if (!n) return 0; const v = wertVon(o), arten = ERZE.filter(e => o[e.id]).map(e => e.name);
        st.credits += v; st.stat.earned += v; st.stat.erzVerkauft = (st.stat.erzVerkauft || 0) + n; st.erz[wo] = sauber(); G.ui.flash(`Recycler kauft Erz: ${kistenText(n)} ${n === KISTE.stueck ? 'Kiste' : 'Kisten'} (${arten.join(', ')}) + ${fmt(v)} ★`, true); G.sound.cash(); return v;
    }
    wert(wo = this.G.flying ? 'schiff' : 'an') { return wertVon(this.G.state.erz[wo]); }
    // ---------- Jedes Bild ----------
    // dahin fliegt losgebohrtes Erz: in die erste nicht volle Kiste, im Schiff zum Bug
    ziel(o = V()) {
        const G = this.G; if (G.flying) return o.copy(G.flight.nozzle || V()).applyMatrix4(G.flight.holder.matrixWorld); const i = Math.min(ANZUG_KISTEN - 1, Math.floor(Math.max(0, stueckIn(this.an) - 1) / KISTE.stueck)), k = this.kisten[i];
        return k ? o.set(0, .55, 0).applyQuaternion(k.g.quaternion).add(k.g.position) : o.copy(G.player.pos);
    }
    update(dt) {
        const G = this.G, fuss = !G.inside && !G.flying && G.playing, n = stueckIn(this.an); if (n && (G.flying || (G.bord && G.bord.an && G.bord.imAll)) && dt) this.umladen();
        const bohr = G.tools && G.tools.cur === 'bohr', zeigen = this.da && fuss && (n > 0 || bohr); this.gruppe.visible = zeigen; if (!zeigen) { this.gier = null; return; }
        const P = G.player, t = performance.now() / 1000, voll = Math.ceil(n / KISTE.stueck), zahl = Math.max(1, Math.min(ANZUG_KISTEN, voll + (n % KISTE.stueck === 0 && n < ANZUG_KISTEN * KISTE.stueck && bohr ? 1 : 0)));
        if (this.gier == null) this.gier = P.yaw; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); this.gier += wrap(P.yaw - this.gier) * (1 - Math.exp(-dt * 4)); this.nick = (this.nick || 0) + (P.pitch - (this.nick || 0)) * (1 - Math.exp(-dt * 4)); _q.setFromEuler(_e.set(this.nick * .9, this.gier, 0, 'YXZ'));   // auch beim Blick nach unten oder oben bleiben sie links neben Astro
        this.zug = (this.zug || V()).lerp(P.vel, 1 - Math.exp(-dt * 3)); const ruck = this.zug.clone().sub(P.vel).multiplyScalar(.10).clampLength(0, 1.1);          // beim Beschleunigen bleiben die Kisten kurz zurück
        this.kisten.forEach((k, i) => { k.g.visible = i < zahl; if (!k.g.visible) return; const [x, y, z] = PLATZ[i]; k.g.position.set(x, y + Math.sin(t * 1.1 + i * 2) * .035, -z).applyQuaternion(_q).add(P.pos).add(ruck); k.g.quaternion.copy(_q); k.g.rotateY(.22 + i * .35); k.g.rotateZ(Math.sin(t * .8 + i) * .03); });
        const stand = ERZE.map(e => this.an[e.id]).join(); if (stand !== this.stand) { this.stand = stand; this.fuellen(); }
    }
    // Brocken in die Kisten legen, das wertvollste Erz oben
    fuellen() {
        const A = this.G.asteroiden, L = []; for (const e of ERZE) for (let i = 0; i < this.an[e.id]; i++) L.push(e.id);
        this.kisten.forEach((k, i) => { const teil = L.slice(i * KISTE.stueck, (i + 1) * KISTE.stueck), z = Math.ceil(teil.length / KISTE.stueck * HAUFEN), ids = Array.from({ length: z }, (_, j) => teil[Math.min(teil.length - 1, Math.floor((j + .5) / HAUFEN * KISTE.stueck))]), sig = ids.join(); if (sig === k.inhalt) return; k.inhalt = sig; const g = k.g.userData.erz; g.clear();
            ids.forEach((id, j) => { const q = k.g.userData.plaetze[j], V0 = A.vorlagen[id]; if (!V0) return; const m = new THREE.Mesh(V0[q.f][1], A.erzMat[id]); m.position.copy(q.p); m.quaternion.copy(q.q); m.scale.setScalar(q.s); hinein(m); m.castShadow = m.receiveShadow = true; g.add(m); }); });
    }
}
const ERZ_FUNK = {
    eisen: 'Kowalski hier: Eisenerz! Bring die Kisten her, der Recycler zahlt dir den Rohpreis.',
    kupfer: 'Kowalski hier: Kupfer. Das bringt schon mehr als Eisen. Roh zahlen wir allerdings nicht mal die Hälfte vom Barrenpreis.',
    titan: 'Kowalski hier: Titan, sieh an. Das steckt erst im mittleren Teil des Felds.',
    platin: 'Kowalski hier: Platin! Davon gibt es da draußen nicht viel, also gut aufpassen.',
    helium: 'Kowalski hier: Helium-3! Das Zeug ist ein Vermögen wert. Aber behalt dein Dosimeter im Blick, Astro.',
};
