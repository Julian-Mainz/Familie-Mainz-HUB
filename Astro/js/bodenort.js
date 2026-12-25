// Astro räumt auf – Teil 15 (T15-2): der Landeplatz auf dem Planeten. Solange das eigene Schiff unten steht, ist hier ein Ort wie eine Station (js/ort.js), nur ohne Station: Rampe, Einsteigen, Abheben und Speichern laufen gleich.
// Er wandert mit: Beim Aufsetzen entsteht seine flache Welt (bodenOrt in js/daten/orte.js), beim Abheben verschwindet sie. Der Boden ist das echte Gelände, unter dem Schiff haben ihn die Landedüsen flach gedrückt (platte in js/daten/boden.js).
// Unten zieht der Planet nur schwach: rund 2,5 m/s², Sprünge gehen gut drei Meter hoch, der Jetpack trägt weiter.
import * as THREE from '../three.module.min.js';
import { Ort, STUFE, RADIUS } from './ort.js';
import { BORD } from './daten/schiffsraeume.js';
import { PLANET, HIER, ortsAbstand } from './daten/planet.js';
import { ORTE, bodenOrt, ortEcht, FESTE } from './daten/orte.js';
import { bodenHoehe, platteSetzen, platte, platteFuer } from './daten/boden.js';
import { wegText } from './daten/karte.js';
import { LANDE } from './landung.js';
import { Spuren } from './steine.js';
import { ROVER, passt } from './daten/rover.js';

export const SCHWERE = 2.5, STEIL = 0.9, JET = { schub: 5.4, steigt: 3.4, hoch: 28, strom: 1.6 };   // m/s²; steiler als so (Höhe durch Weg) rutscht Astro; Jetpack: Schub, höchstes Steigtempo, Höhe über dem Boden, Akku je Sekunde
const R = PLANET.r, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HOCH = V(0, 1, 0), GERADE = new THREE.Quaternion(), _n = V(), _w = V(), _q = new THREE.Quaternion(), weich = k => k * k * (3 - 2 * k);
const NAMEN = { depot: 'Depot-01', werft: 'Nordstern-Werft', raffinerie: "Nyra's Hochofen", handel: 'Silberhafen' };

export class Bodenort extends Ort {
    constructor(G) {
        super(G, { kennung: 'boden', pad: 'BODEN', name: 'Auf dem Planeten', kurz: 'Schiff', farbe: '#fde68a', M: V(), weite: LANDE.zuFuss, start: [0, 0, 0],
            texte: { steht: 'steht auf dem Planeten', holen: 'Hierher holen', hallo: 'Kowalski hier. Du stehst auf dem Planeten, Astro, das hat vor dir noch keiner gemacht! Die Anziehung ist schwach: Spring ruhig mal. Halte die Leertaste in der Luft, dann trägt dich der Jetpack.', aufgesetzt: '', anflug: 'Landehilfe übernimmt', gelandet: 'Gelandet! Dein Anzug lädt am Schiff wieder auf' } });
        this.da = true; this.steht = false; this.group.visible = false; this.schwere = SCHWERE; this.unten = -Infinity; this.spuren = new Spuren(this.group); this.achse = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)]; this.warnT = 0; this.weit = 0; this.jet = 0;
    }
    get figur() { const e = ortEcht('boden'), id = e && ['depot', 'werft', 'raffinerie', 'handel'].map(i => [i, Math.hypot(ortEcht(i).x - e.x, ortEcht(i).y - e.y, ortEcht(i).z - e.z)]).sort((a, b) => a[1] - b[1])[0]; return id ? `${wegText(id[1])} bis ${NAMEN[id[0]]}` : ''; }
    // ---------- Der Ort entsteht und vergeht ----------
    // q = Drehung seiner Welt, r = Radius des Landeplatzes
    aufbauen(q, r) {
        const l = Math.hypot(...q), Q = q.map(v => v / l); _q.fromArray(Q); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, i) => this.achse[i].set(...a).applyQuaternion(_q)); const P = platteFuer(this.achse[1], r); platteSetzen(P); this.radius = r;
        const L = bodenOrt(Q, P.h); this.M.set(...L.p); this.group.position.copy(this.M); this.group.visible = true; this.steht = true; this.G.state.boden = { q: Q.map(v => +v.toFixed(10)), r: +r.toFixed(2) }; this.spuren.leeren(); this.harte = null; return P;
    }
    abbauen() { this.G.rover.wegstellen(); this.steht = false; this.group.visible = false; bodenOrt(null); this.G.state.boden = null; if (this.schiffe[0]) { this.schiffe[0].g.removeFromParent(); delete this.schiffe[0]; } }
    // Nach dem Laden eines Spielstands, sobald die Höhenkarte da ist. Passt etwas nicht, steht das Schiff im Hangar
    wieder() {
        const G = this.G, st = G.state, b = st.boden, gut = b && Array.isArray(b.q) && b.q.length === 4 && b.q.every(Number.isFinite) && Math.hypot(...b.q) > 0.5 && st.shipAt === 'boden' && G.shipDef(st.shipSel);
        if (gut) { this.gier = +b.gier || 0; this.aufbauen(b.q, Math.max(6, Math.min(40, +b.r || 10))); st.boden.gier = this.gier; this.eigenesZeigen(); this.eigenesLaden(); G.rover.wieder(b.rover); return true; }
        if (st.shipAt === 'boden') { st.shipAt = 'hangar'; st.shipPos = null; st.shipPad = st.shipSel && G.shipDef(st.shipSel) ? G.interior.freiesPad(st.shipSel) : null; G.interior.setHangarShip(st.shipPad ? st.shipSel : null); } if (st.inside && st.inside.boden) st.inside = null; st.boden = null; return false;
    }
    // ---------- Landen ----------
    platzLage() { return { x: 0, z: 0, gier: this.gier || 0 }; }
    // z = geprüfte Stelle aus js/landung.js. Die neue Welt übernimmt „oben“ und den Stand der Sonne vom Schiff, deshalb ändert sich im Bild nichts
    landen(z) {
        const G = this.G, F = G.flight, pl = G.gfx.planet, q1 = _q.fromArray(ORTE[HIER.id].q).multiply(pl.oben), u = HOCH.clone().applyQuaternion(q1), q = new THREE.Quaternion().setFromUnitVectors(u, z.n).multiply(q1).normalize(), alt = platte();
        const P = this.aufbauen(q.toArray(), G.landung.platz(F.def)); this.alt = alt && alt.k > 0 ? alt : null; this.neu = P; P.k = 0; G.rahmen.wechsle('boden', G.player.pos); this.gier = F.yaw + Math.PI; G.state.boden.gier = +this.gier.toFixed(3);
        const s = this.schiffStellen(0, F.id, F.lack || undefined), ziel = s.g.position.clone().add(this.M); s.g.removeFromParent(); ziel.y += F.H / 2; const hoch = G.player.pos.y - ziel.y;
        F.landehilfe(ziel, F.yaw, () => this.angelegt(s), Math.max(1.5, Math.min(12, hoch))); F.landung.boden = true; F.landung.oben = pl.oben.clone(); this.leise = 0; G.ui.flash(this.texte.anflug); G.sound.tone(660, 0.15, 'sine', 0.1, 1.2, 0.2);
    }
    angelegt(s) {
        const G = this.G, F = G.flight, st = G.state; G.walbord.einholen(); F.landung = null; F.holder.visible = false; G.wrecks.beam(false); this.neu = this.alt = null; platte().k = 1; G.gfx.planet.setze(this.M); st.shipAt = 'boden'; st.shipPos = null; st.shipPad = null; st.stat.gelandet = (st.stat.gelandet || 0) + 1;
        this.betreten(...this.amSchiff(s)); this.blickAuf(s); G.shake = 0.25; G.sound.aufsetzen(); if (!G.landung.innen[st.shipSel] || !G.bord.nachLandung(st.shipSel)) G.tools.select(st.tool); G.ui.flash(this.texte.gelandet); if (st.rover.hat && !passt(G.shipDef(st.shipSel))) G.ui.ereignis(`Der Rover ist im Depot geblieben, in ${G.shipDef(st.shipSel).name} passt er nicht`, 'port'); G.save();
    }
    starten() {
        const G = this.G, st = G.state; if (st.shipAt !== 'boden' || !this.schiffe[0]) return; G.rover.verladen(); const wo = this.M.clone(); this.abheben(this.schiffe[0], st.shipSel); st.shipAt = 'space'; st.stat.shipFlights = (st.stat.shipFlights || 0) + 1; G.staub.wehen(wo, 90, this.radius * 0.4, 13, 3.4, 0.45);
        // Zurück in die Welt des nächsten Orts, mit allem, was mitfliegt
        const p = G.player.pos; G.rahmen.wechsle(naechster(G.rahmen.echt(p)), p); G.flight.holder.position.copy(p); if (ortsAbstand(p) < PLANET.rund) G.gfx.planet.setze(p); G.flight.richten(); this.abbauen(); G.save();
    }
    // Sauerstoff alle: Astro wacht an der Rampe wieder auf
    rein() { const G = this.G, s = this.schiffe[0], R = G.rover; if (!s) return; const rover = R.abstand(this.pos.x, this.pos.z) < Math.hypot(this.pos.x, this.pos.z); [this.pos.x, this.pos.z] = rover ? R.neben() : this.amSchiff(s); this.pos.y = this.gelaende(this.pos.x, this.pos.z); this.vel.set(0, 0, 0); this.vy = 0; if (rover) G.player.yaw = Math.atan2(-(R.x - this.pos.x), -(R.z - this.pos.z)); else this.blickAuf(s); G.state.o2 = 0.3; G.ui.flash(`Sauerstoff leer! Die Notreserve hat dich zum ${rover ? 'Rover' : 'Schiff'} zurückgebracht`); }
    betreten(x, z, ...rest) { const an = this.an; super.betreten(x, z, ...rest); this.pos.y = this.gelaende(x, z); if (!an) this.letzt = null; this.kamera(0); }
    weg() { super.weg(); document.body.classList.remove('amboden'); this.G.sound.level(this.G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0); }
    schweben() {}
    deckLandung() { return false; }
    klick(was) { this.G.posten.klick(was); }                                              // Dialoge am Außenposten
    kannLanden() { return false; }
    markenPunkt() { return this.M.clone().setY(this.M.y + 4); }
    collide() { return false; }
    // Ziele zum Laufen: ohne begehbaren Innenraum steigt man direkt ein
    orte() { const s = this.schiffe[0], F = [...this.G.absturz.ziele(this.M), ...this.G.posten.ziele(this.M)].filter(f => Math.abs(f.hoch - this.pos.y) < 2); F.push(...this.G.rover.orte()); return s && !BORD[s.id] ? [...F, { x: 0, z: 0, r: Math.max(s.breite, s.laenge / 2) + 3, y: 2.2, label: `In ${this.G.shipDef(s.id).name} einsteigen und abheben`, act: () => this.starten() }] : F; }
    // ---------- Boden ----------
    // Höhe des Geländes in den Metern dieses Orts (0 = Landeplatz)
    genau(x, z) {
        const [a, b, c] = this.achse, w = x * x + z * z; let Y = R + this.M.y - PLANET.mitte.y - R, y = Y; for (let i = w > 2e4 ? 2 : 1; i--;) { const h = bodenHoehe(a.x * x + b.x * Y + c.x * z, a.y * x + b.y * Y + c.y * z, a.z * x + b.z * Y + c.z * z); y = Math.sqrt((R + h) ** 2 - w); Y = y; } return y + PLANET.mitte.y - this.M.y;
    }
    // Unter Astros Füßen: über einen halben Meter gemittelt, sonst zittert der Blick über jeden Stein
    gelaende(x, z) { const P = platte(); if (P && P.k === 1 && x * x + z * z < (P.r1 - 0.5) ** 2) return 0; return (this.genau(x + 0.35, z) + this.genau(x - 0.35, z) + this.genau(x, z + 0.35) + this.genau(x, z - 0.35)) / 4; }
    boden(x, z) {
        if (this.an) { const b = this.G.bord.hoeheAussen(x, z); if (b != null && b <= this.pos.y + STUFE) return b; } let g = this.gelaende(x, z);
        for (const s of this.brocken(x, z)) if (Math.hypot(s.x - x, s.z - z) < s.r * 0.75 && this.pos.y > s.oben - 0.35) g = Math.max(g, s.oben);
        const t = this.an ? this.G.absturz.tritt(this.welt(x, z)) : null, w = this.an ? this.G.posten.tritt(this.welt(x, z)) : null; const e = this.an ? this.G.asteroiden.boden.tritt(this.welt(x, z)) : null; return Math.max(g, t != null && this.pos.y + t > g + 0.2 ? this.pos.y + t : g, e != null && this.pos.y + e > g + 0.05 ? this.pos.y + e : g, w != null && this.pos.y + w > g + 0.05 ? this.pos.y + w : g);                    // auf Trümmern und Containern der Absturzstelle, auf Erzfelsen und auf den Böden des Außenpostens
    }
    // Stelle in der Welt, Höhe = Astros Füße
    welt(x, z) { return _w.set(x + this.M.x, this.pos.y + this.M.y, z + this.M.z);
    }
    // Große Steine in der Nähe, in den Metern dieses Orts
    brocken(x, z) {
        const h = this.harte; if (h && h.n === this.G.steine.nah.length && Math.hypot(h.x - x, h.z - z) < 6) return h.L; const [a, b, c] = this.achse, T = this.G.steine, L = []; for (const s of T.nah) { const k = s.p.dot(b) + PLANET.mitte.y - this.M.y; L.push({ x: s.p.dot(a), z: s.p.dot(c), r: s.r * 0.95, oben: k + s.r * T.hoch[s.form] * 0.9 }); } this.harte = { x, z, n: T.nah.length, L }; return L;
    }
    imWeg(x, z) { if (this.G.rover.imWeg(x, z)) return true; for (const s of this.brocken(x, z)) if (Math.hypot(s.x - x, s.z - z) < s.r * 0.8 + RADIUS * 0.7 && this.pos.y < s.oben - 0.35) return true; return this.G.absturz.zu(this.welt(x, z), RADIUS) || this.G.posten.zu(this.welt(x, z), RADIUS) || this.G.asteroiden.boden.zu(this.welt(x, z), RADIUS); }
    // Am Schiff wandern volle Kisten von selbst in den Laderaum
    get beladen() { return this.steht && this.G.state.shipAt === 'boden' && (this.G.bord.an || (this.an && this.weit < this.radius)); }
    frei(x, z) {
        const w = Math.hypot(x, z); if (w > LANDE.zuFuss && w > Math.hypot(this.pos.x, this.pos.z) && !this.amRover(x, z)) return false;
        if (this.an && w > this.radius - 1) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d > 0.01) { const l = Math.max(d, 0.6), g = this.gelaende(this.pos.x + dx / d * l, this.pos.z + dz / d * l) - this.gelaende(this.pos.x, this.pos.z); if (g > l * STEIL && this.pos.y < this.gelaende(x, z) + 0.05) return false; } }   // zu steil zum Hinauflaufen
        return super.frei(x, z);
    }
    // Wer mit dem Rover weiter hinausgefahren ist, darf rund um ihn herumlaufen
    amRover(x, z) { const R = this.G.rover, d = R.abstand(x, z); return d < ROVER.zuFuss || d < R.abstand(this.pos.x, this.pos.z); }
    // Weit weg vom Schiff zeigt „oben“ auf der Kugel schon merklich woanders hin (nach 3 km sieben Grad): so liegt der Horizont trotzdem gerade
    neigung(x, z, q) { return q.setFromUnitVectors(HOCH, _n.set(x, R, z).normalize()); }
    kamera(dt) { const P = this.G.player, cam = this.G.camera; P.look(); if (this.pos.x ** 2 + this.pos.z ** 2 > 900) cam.quaternion.premultiply(this.neigung(this.pos.x, this.pos.z, _q)); super.kamera(dt); }
    // Neigung unter Astro: Richtung bergab und wie steil
    hang() { const { x, z } = this.pos, a = (this.gelaende(x + 0.8, z) - this.gelaende(x - 0.8, z)) / 1.6, b = (this.gelaende(x, z + 0.8) - this.gelaende(x, z - 0.8)) / 1.6; return { x: -a, z: -b, s: Math.hypot(a, b) }; }
    // ---------- Jedes Bild ----------
    update(dt) {
        const G = this.G, P = G.player, k = P.keys, st = G.state; if (G.bord.an) { super.update(dt); return; } if (G.rover.faehrt) { G.rover.fahren(dt); return; }
        // Jetpack: Leertaste in der Luft noch einmal drücken oder nach dem Sprung gehalten lassen
        const g = this.boden(this.pos.x, this.pos.z), luft = this.pos.y - g, will = k.has('Space') && luft > 0.05 && (this.traegt || !this.sprung || this.vy < 0.8), jet = this.traegt = will && !G.akkuLeer() && !G.bedienung.ansicht; if (jet) { const oben = luft > JET.hoch; this.vy = Math.min(oben ? 0 : JET.steigt, this.vy + (JET.schub + SCHWERE) * dt); G.strom(JET.strom * dt); }
        this.jet += ((jet ? 1 : 0) - this.jet) * Math.min(1, dt * 8); G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, this.jet * 0.09, 0.1); const vor = this.vy, hoch = luft > 0.6;
        super.update(dt); if (!this.an) return;
        // hart aufgekommen: Staub
        if (hoch && this.vy === 0 && vor < -2) G.staub.wehen(_n.copy(this.pos).add(this.M), Math.min(14, 4 + Math.round(-vor * 1.5)), 0.4, 1.6, 0.5, 0.22);
        const amBoden = this.vy === 0 && Math.abs(this.pos.y - this.gelaende(this.pos.x, this.pos.z)) < 0.1; if (amBoden && Math.hypot(this.pos.x, this.pos.z) > this.radius) { const h = this.hang(); if (h.s > STEIL) { const v = Math.min(5, 2 + (h.s - STEIL) * 6) * dt / h.s, nx = this.pos.x + h.x * v, nz = this.pos.z + h.z * v; if (super.frei(nx, nz)) { this.pos.x = nx; this.pos.z = nz; this.pos.y = this.boden(nx, nz); this.kamera(dt); } } }
        if (amBoden) { const x = this.pos.x, z = this.pos.z, l = this.letzt; if (!l) this.letzt = [x, z]; else if (Math.hypot(x - l[0], z - l[1]) > 0.72) { const gier = Math.atan2(-(x - l[0]), -(z - l[1])), s = this.fuss = -(this.fuss || 1), h = this.hang(); this.letzt = [x, z]; if (!this.G.bord.hoeheAussen(x, z)) this.spuren.setzen(x + Math.cos(gier) * 0.12 * s, this.gelaende(x, z), z - Math.sin(gier) * 0.12 * s, gier, _n.set(h.x, 1, h.z).normalize()); } }
        // am Schiff lädt der Anzug, zu weit weg meldet sich Kowalski
        const weit = Math.hypot(this.pos.x, this.pos.z); this.weit = weit; if (weit < this.radius + 2) { G.laden(5 * dt, true); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.03 * dt); } else if (G.asteroiden.anBoje(G.player.pos)) { G.laden(15 * dt); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.05 * dt); }                                    // Messboje in der Helium-Ebene
        if (G.posten.drin(this.welt(this.pos.x, this.pos.z))) { G.laden(12 * dt); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.05 * dt); }                                            // im Außenposten gibt es Luft und Strom
        this.warnT -= dt; const vomRover = G.rover.abstand(this.pos.x, this.pos.z); if (vomRover < 4.5) { G.laden(4 * dt, true); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.02 * dt); }                    // am Rover gibt es Strom und Luft
        if (weit > LANDE.zuFuss - 40 && vomRover > ROVER.zuFuss - 40 && this.warnT <= 0) { this.warnT = 12; G.ui.flash(G.rover.aus && weit > LANDE.zuFuss ? 'Weiter weg vom Rover geht es nicht zu Fuß' : 'Weiter weg vom Schiff geht es nicht zu Fuß'); }
        this.arbeiten(dt);
    }
    // Werkzeuge gehen hier unten wie draußen im All (T15-3). Steht er vor einem Mauszeiger, ruhen sie
    arbeiten(dt) {
        const G = this.G, frei = !G.bedienung.aktiv && !G.orbi.offen, P = G.player; if (!this.an || G.bord.an) return; P.vel.copy(this.vel).setY(this.vy); P.moving = Math.hypot(this.vel.x, this.vel.z) > 0.5; P.right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
        G.wrecks.update(dt, frei && G.mouse.l, G.tools.cur); G.funde.update(dt); G.tools.update(dt, frei && G.mouse.l, frei && G.mouse.r); if (G.shake > 0) { G.camera.position.add(_n.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(G.shake * 0.2)); G.shake = Math.max(0, G.shake - dt * 1.5); }
    }
    // Auch solange Astro fliegt oder woanders ist
    leben(dt) {
        const G = this.G, L = G.flight.landung; if (!this.steht) return; document.body.classList.toggle('amboden', G.amBoden); this.nahTeile.visible = true; if (!(L && L.boden)) { this.eigenesZeigen(); return; }
        // Landen: erst verschwindet ein alter Landeplatz, dann drücken die Düsen den neuen flach und blasen Staub weg
        if (this.alt) { this.alt.k = Math.max(0, 1 - L.t / 0.9); if (this.alt.k > 0) platteSetzen(this.alt); else { this.alt = null; platteSetzen(this.neu); } } if (!this.alt) { platteSetzen(this.neu); this.neu.k = weich(Math.max(0, Math.min(1, (L.t - 1.1) / 1.9))); }
        const h = G.player.pos.y - L.ziel.y, s = Math.max(0, 1 - h / 16) * Math.min(1, L.t / 1.2); if (dt > 0 && s > 0) { this.leise += dt * 95 * s; const n = Math.floor(this.leise); this.leise -= n; if (n) G.staub.wehen(this.M, n, this.radius * 0.5, 6 + 6 * s + this.radius * 0.25, 2.4 + this.radius * 0.1, 0.42); }
    }
}
// Nächste Station oder nächstes Feld zu einer echten Lage
const naechster = e => { let best = 'depot', d = Infinity; for (const id of FESTE) { const p = ortEcht(id), w = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (w < d) { d = w; best = id; } } return best; };
