// Astro räumt auf – Bohrer und Schürfdrohnen (T2-8, seit T13-3 im Asteroidenfeld).
// Bohrer (Taste 9): nah an einen Asteroiden heran, auf einen Erzbrocken zielen, Maustaste halten. Der Brocken wird heiß, bricht bei 100 % heraus und fliegt in die Erzkiste.
// Wer zwischendurch auf einen anderen Brocken zielt, fängt dort von vorn an. Was in einem Asteroiden steckt, zeigt der Scanner (Taste F).
// Schürfdrohnen (bei Hank in der Drohnenbucht): fliegen vom Hangartor ins Feld, füllen eine Kiste und liefern sie selbst beim Recycler ab.
import * as THREE from '../three.module.min.js';
import { UP } from './data.js';
import { STROM } from './tools.js';
import { DOCK } from './station.js';
import { drohnenModell } from './wartung.js';
import { ERZ, KISTE, leer, stueckIn, wertVon } from './daten/erz.js';

export const BOHR = { zeit: 4, dick: 0.12, drohneZeit: 6, drohneTempo: 60, drohneWeg: 34 };   // drohneWeg: so lange ist eine Schürfdrohne zwischen Depot und Feld unterwegs (s)
const V = () => new THREE.Vector3(), fmt = n => Math.round(n).toLocaleString('de-DE');

export class Bohrer {
    constructor(G) { this.G = G; this.ziel = null; this.fort = 0; this.aktiv = false; this.sicht = null; this.sichtT = 0; this.knirschT = 0; }
    update(dt) {
        const G = this.G, st = G.state, lv = (st && st.up.bohr) | 0, m = G.tools && G.tools.models.bohr, A = G.asteroiden; this.aktiv = false;
        // Was liegt vor Astro oder vor dem Bug? (für die Anzeige, fünfmal je Sekunde)
        this.sichtT -= dt || 0; if (this.sichtT <= 0) { this.sichtT = 0.2; this.sicht = G.playing && (!G.inside || G.amBoden) && A && A.da && A.nah.length ? A.strahl(G.camera.position, G.player.dir, 380, 0.1) : null; }
        const darf = lv > 0 && G.tools && G.tools.cur === 'bohr' && G.playing && (!G.inside || (G.amBoden && !G.bedienung.aktiv && !G.orbi.offen)) && !G.flying && A && A.da;
        if (!darf) { this.ziel = null; this.fort = 0; return; }
        if (!dt) return;
        if (G.mouse.l) {
            if (G.akkuLeer()) G.tools.hinweis('leer', 'Anzug-Akku leer – nur der Kescher geht noch. Taste N: Notruf', 4000);
            else if (G.erzladung.anzugPlatz <= 0) G.tools.hinweis('kisten', G.amBoden ? G.rover.aus ? 'Alle drei Erzkisten sind voll. Am Rover oder am Schiff werden sie von selbst umgeladen' : 'Alle drei Erzkisten sind voll. Am Schiff wandern sie von selbst in den Laderaum' : 'Alle drei Erzkisten sind voll – ab zum Recycler an den Abgabeports oder ins Schiff', 5000);
            else {
                const range = UP.bohr.range[lv], h = A.strahl(G.camera.position, G.player.dir, range + 25, BOHR.dick);
                if (h && h.b && h.d <= range) {
                    if (this.ziel !== h.b) { this.ziel = h.b; this.fort = 0; }
                    G.strom(STROM.bohr * dt); this.fort += dt * UP.bohr.vals[lv] / BOHR.zeit; this.aktiv = true; this.punkt = h.p; A.heiss(h.b, Math.min(1, this.fort));
                    if (Math.random() < 0.6) G.wrecks.spark(h.p, 2.5); this.knirschT -= dt; if (this.knirschT <= 0) { this.knirschT = 0.12; G.sound.tone(90 + Math.random() * 60 + this.fort * 50, 0.14, 'sawtooth', 0.03, 0.8, 0); }
                    if (this.fort >= 1) { this.ziel = null; this.fort = 0; this.loesen(h.b); }
                } else if (h && h.d > range) G.tools.hinweis('bohrNah', 'Näher ran – der Bohrer reicht nur ein paar Meter', 5000);
                else if (h) G.tools.hinweis('bohrFels', 'Hier ist nur Fels – ziel auf einen Erzbrocken. Der Scanner (Taste F) zeigt, wo sie stecken', 6000);
                else G.tools.hinweis('bohrFeld', G.amBoden ? 'Nah an einen Erzfels heran und auf einen Erzbrocken zielen. Der Scanner (Taste F) zeigt, wo welche stehen' : A.zone() < 0 ? 'Bohren kannst du in den Asteroidenfeldern, zum Depot-Feld bringt dich das Sprungtor' : 'Nah an einen Asteroiden heran und auf einen Erzbrocken zielen', 6000);
            }
        }
        if (!this.aktiv && this.fort > 0) { this.fort = Math.max(0, this.fort - dt * 0.05); if (!this.fort) this.ziel = null; }   // die Bohrung bleibt, solange man nicht zu lange absetzt
        if (m && m.userData.kopf) m.userData.kopf.rotation.z += dt * (this.aktiv ? 45 : 0);
    }
    // Brocken bricht heraus: Bruchstücke fliegen in die Kiste (oder ins Schiff)
    loesen(b) {
        const G = this.G, A = G.asteroiden, n = A.abbauen(b); if (!n) return 0; const m = G.erzladung.nehmen(b.erz, n), ziel = V();
        A.fliegen(b, () => G.erzladung.ziel(ziel), G.flying ? 10 : 7, () => G.sound.pop(false)); for (let k = 0; k < 22; k++) G.wrecks.spark(b.mitte, 5); G.sound.noise(0.35, 420, 0.22, 'lowpass', 0.4); G.sound.tone(70, 0.3, 'sine', 0.16, 0.6, 0.2); if (!G.flying) G.shake = Math.max(G.shake || 0, 0.25);
        if (m < n) G.ui.flash(`Nur ${m} von ${n} Stück hatten Platz`); const rest = A.rest(b.x).length; if (!rest) { G.ui.flash(`${b.x.a.name} ist leer geräumt`, true); G.state.stat.erzLeer = (G.state.stat.erzLeer || 0) + 1; } return m;
    }
}

export class Schuerfdrohnen {
    constructor(G) { this.G = G; this.drohnen = []; this.t = 0; }
    // nächster freier Erzbrocken: erst am selben Asteroiden weiter, sonst der nächste im Feld. Die Drohnen wechseln nach jeder Kiste zwischen Depot-Feld und Hochofen-Feld. Vor Astros Nase wird nichts weggeschnappt
    suchen(d) {
        const A = this.G.asteroiden, belegt = new Set(this.drohnen.filter(x => x !== d).map(x => x.b).filter(Boolean)), steine = new Set(this.drohnen.filter(x => x !== d && x.stein).map(x => x.stein)), f = A.felder[d.feld], wo = d.m.position.distanceTo(f.B) < 4000 ? d.m.position : f.B, blick = A.blick(), nah = x => x.c.distanceTo(blick) < x.R + 60;
        const nimm = x => A.naechster(x, wo, b => !belegt.has(b)); if (d.stein && !nah(d.stein)) { const b = nimm(d.stein); if (b) return b; }
        const L = f.liste.filter(x => !steine.has(x) && !nah(x)).sort((a, b) => a.c.distanceToSquared(wo) - b.c.distanceToSquared(wo)); for (const x of L) { const b = nimm(x); if (b) { d.stein = x; return b; } } d.stein = null; return null;
    }
    update(dt) {
        const G = this.G, st = G.state, A = G.asteroiden, n = st ? UP.schuerf.vals[st.up.schuerf | 0] || 0 : 0;
        while (this.drohnen.length < n) { const m = drohnenModell(); m.children[0].material.color.setHex(0xd9a441); /* gelb: Schürfdrohne */ G.scene.add(m); m.position.copy(DOCK); this.drohnen.push({ m, b: null, stein: null, fort: 0, erz: leer(), heim: false, feld: this.drohnen.length % 2 }); }
        while (this.drohnen.length > n) G.scene.remove(this.drohnen.pop().m);
        if (!dt || !A || !A.da) return; this.t += dt;
        this.drohnen.forEach((d, k) => {
            const p = d.m.position, voll = stueckIn(d.erz) >= KISTE.stueck; if (d.b && !A.steht(d.b)) { d.b = null; d.fort = 0; }
            if (!d.b && !d.heim) { d.suchT = (d.suchT || 0) - dt; if (voll) d.heim = true; else if (d.suchT <= 0) { d.suchT = 1; d.b = this.suchen(d); d.fort = 0; if (!d.b && stueckIn(d.erz)) d.heim = true; } }
            const ziel = d.b ? d.b.mitte.clone().addScaledVector(d.b.auf, 2.6) : DOCK.clone().add(V().set(-6 + k * 3, -4 + Math.sin(this.t + k) * 0.3, 3)), weg = ziel.clone().sub(p), l = weg.length(), fern = l > 60, s = BOHR.drohneTempo * dt * (fern ? 1 : 0.35);
            // Den langen Weg zwischen Depot und Feld rechnet das Spiel nur: kurz losfliegen, verschwinden, am Ziel ankommen
            if (l > 4000) { d.fahrt = (d.fahrt ?? BOHR.drohneWeg) - dt; const los = d.fahrt > BOHR.drohneWeg - 6; if (los) { p.addScaledVector(weg, BOHR.drohneTempo * dt / l); d.m.lookAt(ziel); } d.m.visible = los; if (d.fahrt <= 0) { p.copy(ziel).addScaledVector(weg, -120 / l); d.fahrt = null; d.m.visible = true; } return; }
            d.fahrt = null; if (l > 0.05) { p.addScaledVector(weg, Math.min(1, s / l)); if (l > 1) d.m.lookAt(ziel); else if (d.b) d.m.lookAt(d.b.mitte); }
            for (const x of A.nah) if (x.c.distanceTo(p) < x.R + 3 && x !== (d.b && d.b.x)) { const h = A.hoehe(x, p); if (h < 3) p.addScaledVector(V().copy(p).sub(x.c).normalize(), 3 - h); }   // nicht durch andere Steine fliegen, wo man es sieht
            if (d.heim && l < 2) { d.heim = false; this.abliefern(d); return; }
            if (d.b && l < 1) { d.fort += dt / BOHR.drohneZeit; if (Math.random() < dt * 6) G.wrecks.spark(d.b.mitte, 2); if (A.nah.includes(d.b.x)) A.heiss(d.b, Math.min(1, d.fort)); if (d.fort >= 1) { const b = d.b; d.b = null; d.fort = 0; const raum = KISTE.stueck - stueckIn(d.erz); d.erz[b.erz] += Math.min(raum, A.abbauen(b)); d.suchT = 0; } }
        });
    }
    abliefern(d) {
        const G = this.G, st = G.state, n = stueckIn(d.erz), v = wertVon(d.erz); d.erz = leer(); d.stein = null; d.feld = 1 - d.feld; if (!n) return;
        st.credits += v; st.stat.earned += v; st.stat.schuerf = (st.stat.schuerf || 0) + 1; st.stat.erz = (st.stat.erz || 0) + n; if (G.drohnenBuch) G.drohnenBuch('schuerf', v, n); G.ui.ereignis && G.ui.ereignis(`Schürfdrohne: eine Kiste Erz + ${fmt(v)} ★`, 'ok');
    }
}
