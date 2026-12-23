// Astro räumt auf – was der Wal W56 an Bord hat (Teil 12): vier Drohnen auf den Flossen und der Recycler im Laderaum.
// Drohnen: Taste G (oder der Leitstand auf dem Drohnendeck). Sie starten von ihren Plätzen, sammeln rund um das Schiff und bringen je Flug höchstens
// eine Kiste (500 Teile) in den Laderaum. Recycler: Taste R (oder das Pult im Laderaum). Er verkauft die Ladung laufend, Biber behält 10 % Gebühr.
// Ein Schiff bekommt beides über die Einträge „drohnen“ (Plätze in Schiffskoordinaten) und „recycler“ (Gebühr) in js/ships.js.
import * as THREE from '../three.module.min.js';
import { KINDS, UP } from './data.js';

export const WAL = { umkreis: 110, wolke: 13, last: 500, saugen: 2.6, tempo: 62, leine: 190, abriss: 700, hub: 5, start: 1.1, takt: 5000 };
export const ZUSTAND = { ruht: 'AN BORD', start: 'STARTET', hin: 'FLIEGT LOS', saugt: 'SAMMELT', heim: 'KOMMT HEIM', landet: 'LANDET', wartet: 'SUCHT' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), weich = k => k * k * (3 - 2 * k), rund = (a, b) => a + Math.random() * (b - a), fmt = n => Math.floor(n).toLocaleString('de-DE');
const _v = V(), _w = V(), _t = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _o = new THREE.Object3D(), OBEN = V(0, 1, 0), NULL = V();

export class Walbord {
    constructor(G) {
        this.G = G; this.W = null; this.drohnen = []; this.los = false; this.recyceln = false; this.rest = 0; this.summe = { n: 0, v: 0, t: 0 }; this.gesamt = { n: 0, v: 0 }; this.dreh = 0; this.meldeT = 0; this.flieger = [];
        const F = G.flight; this.teile = new THREE.InstancedMesh(F.fly.geometry, F.fly.material, 160); this.teile.frustumCulled = false; this.teile.count = 0; this.teile.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(this.teile);
    }
    get tempo() { return this.G.flying ? this.G.player.vel : NULL; }      // Geschwindigkeit des Schiffs (steht, solange niemand fliegt)
    get def() { return this.G.flight.def; }
    // Das eigene (oder zur Probe geflogene) Schiff ist im All und hat Drohnen
    get bereit() { const G = this.G, F = G.flight; return !!(F.def && F.def.drohnen && F.model && (G.state.shipAt === 'space' || (G.werft && G.werft.probe)) && (G.flying || G.bord.imAll || F.holder.visible)); }
    get draussen() { return this.drohnen.filter(d => d.st !== 'ruht').length; }
    get voll() { const cg = this.G.state.cargo; return !!cg && this.G.flight.belegt >= this.G.flight.cap; }
    // ---------- Tasten ----------
    drohnenTaste() {
        const G = this.G, d = this.def; if (!d || !d.drohnen) return; if (!this.anbauen() || G.flight.landung) { G.sound.deny(); return; }
        this.los = !this.los; if (this.los && this.voll && !this.recyceln) { this.los = false; G.ui.flash('Laderaum voll. Schalte den Recycler ein oder flieg zur Station'); G.sound.deny(); return; }
        G.ui.flash(this.los ? 'Vier Drohnen starten von den Flossen' : 'Drohnen kommen zurück an Bord', this.los); G.sound.tone(this.los ? 520 : 390, 0.16, 'sine', 0.09, this.los ? 1.6 : 0.7, 0.2);
    }
    recyclerTaste() {
        const G = this.G, d = this.def; if (!d || !d.recycler) return; if (G.werft.probe) { G.ui.flash('Der Recycler läuft erst, wenn der Wal dir gehört'); G.sound.deny(); return; }
        this.recyceln = !this.recyceln; if (!this.recyceln) this.melden(); G.sound.tone(this.recyceln ? 180 : 140, 0.4, 'sawtooth', 0.05, this.recyceln ? 1.6 : 0.6, 0.2);
        G.ui.flash(this.recyceln ? `Recycler an Bord läuft: verkauft die Ladung, ${Math.round(d.recycler * 100)} % Gebühr` : 'Recycler an Bord ist aus', this.recyceln); G.flight.drawDash(true);
    }
    // ---------- Drohnen am Schiffsmodell ----------
    anbauen() {
        if (!this.bereit) return null; const G = this.G, W = G.bord.modell(G.flight.model); if (!W) return null; if (W === this.W) return W; this.leeren(); this.W = W;
        this.drohnen = this.def.drohnen.map((p, i) => { const o = W.getObjectByName('DROHNE_' + (i + 1)); if (!o) return null; const m = o.clone(); m.visible = false; m.traverse(q => { if (q.isMesh) q.castShadow = false; }); G.scene.add(m); return { nr: i + 1, o, m, platz: V(...p), seite: Math.sign(p[0]), st: 'ruht', t: 0, load: 0, value: 0, vel: V(), ziel: V(), sec: null }; }).filter(Boolean);
        return W;
    }
    leeren() { for (const d of this.drohnen) { d.m.removeFromParent(); d.o.visible = true; } this.drohnen = []; this.W = null; this.los = false; this.flieger.length = 0; this.teile.count = 0; }
    // sofort alle an Bord (Landung, Sprung, Ende des Probeflugs); ihre Ladung kommt mit
    einholen() { this.los = false; for (const d of this.drohnen) { this.abladen(d); this.setzen(d, 'ruht'); d.m.visible = false; d.o.visible = true; } this.flieger.length = 0; this.teile.count = 0; }
    setzen(d, st) { d.st = st; d.t = 0; }
    abladen(d) { const st = this.G.state, cg = st.cargo || (st.cargo = { n: 0, value: 0 }), n = Math.min(d.load, Math.max(0, this.G.flight.cap - this.G.flight.belegt)); if (n > 0) { cg.n += n; cg.value += d.value * n / d.load; } d.load = 0; d.value = 0; return n; }
    // ---------- Jedes Bild ----------
    update(dt) {
        const W = this.anbauen(); if (!W) { if (this.W) { if (this.draussen) this.einholen(); this.leeren(); } if (this.recyceln && !(this.def && this.def.recycler)) this.recyceln = false; return; } if (dt <= 0) return;
        const G = this.G, F = G.flight; F.holder.updateMatrixWorld(true); W.updateWorldMatrix(true, false); W.matrixWorld.decompose(_v, _q, _w); if (F.landung && this.los) this.los = false; if (this.los && this.voll && !this.recyceln) { this.los = false; G.ui.flash('Laderaum voll. Die Drohnen kommen zurück'); }
        for (const d of this.drohnen) this.tick(d, dt, W); this.recycler(dt); this.saugbild(dt);
    }
    ort(d, W, hoch = 0, quer = 0) { return _v.set(d.platz.x + d.seite * quer, d.platz.y + hoch, d.platz.z).applyMatrix4(W.matrixWorld); }
    tick(d, dt, W) {
        const G = this.G, F = G.flight, m = d.m; d.t += dt;
        if (d.st === 'ruht') { if (this.los && d.t > 0.35 * d.nr) { this.setzen(d, 'start'); d.o.visible = false; m.visible = true; G.sound.tone(300 + d.nr * 60, 0.3, 'sine', 0.05, 1.5, 0.1); } return; }
        const weg = m.position.distanceTo(F.holder.position); if (d.st !== 'start' && weg > WAL.abriss) { this.abladen(d); this.setzen(d, 'ruht'); m.visible = false; d.o.visible = true; return; }       // Sprung zur Station: sie sind wieder an Bord
        // Start und Landung laufen mit dem Schiff mit: senkrecht von der Flosse hoch und zurück
        if (d.st === 'start' || d.st === 'landet') { const k = weich(Math.min(1, d.t / WAL.start)), h = d.st === 'start' ? k : 1 - k; m.position.copy(this.ort(d, W, h * WAL.hub, h * h * 3)); if (d.st === 'start') m.quaternion.copy(_q); else m.quaternion.slerp(_q, Math.min(1, dt * 7));
            if (d.t < WAL.start) return; if (d.st === 'start') { d.vel.copy(this.tempo); this.setzen(d, 'wartet'); } else { const n = this.abladen(d); this.setzen(d, 'ruht'); m.visible = false; d.o.visible = true; if (n) { G.sound.pop(false); G.ui.ereignis && G.ui.ereignis(`Schiffsdrohne ${d.nr}: ${fmt(n)} Teile im Laderaum`, 'drohne'); } } return; }
        if (!this.los && (d.st === 'wartet' || d.st === 'hin')) this.setzen(d, 'heim');
        if (d.st === 'wartet') { this.fliegen(d, this.ort(d, W, WAL.hub + Math.sin(d.t * 2 + d.nr) * 0.5, 4), dt); if (d.t > 0.4 && this.suchen(d)) this.setzen(d, 'hin'); else if (d.t > 0.8) d.t = 0; return; }
        if (d.st === 'hin') { if (d.ziel.distanceTo(F.holder.position) > WAL.leine || d.t > 9) { this.setzen(d, d.load ? 'heim' : 'wartet'); return; } if (this.fliegen(d, d.ziel, dt) < 3) { this.setzen(d, 'saugt'); d.menge = 0; } return; }
        if (d.st === 'saugt') { d.vel.multiplyScalar(Math.exp(-dt * 3)); m.position.addScaledVector(d.vel, dt); m.rotateY(dt * 1.6); this.saugen(d, dt); if (d.t >= WAL.saugen || d.load >= WAL.last) this.setzen(d, d.load >= WAL.last * 0.6 || d.runden >= 3 || !this.los ? 'heim' : 'wartet'); return; }
        // Heimflug: von außen an die Flosse, damit keine durch den Rumpf fliegt
        if (d.st === 'heim') { const z = this.ort(d, W, WAL.hub, 3); if (this.fliegen(d, z, dt, true) < 1.6) { d.runden = 0; this.setzen(d, 'landet'); } }
    }
    fliegen(d, ziel, dt, heim) {
        const m = d.m, v = heim || d.st === 'wartet' ? this.tempo : NULL, weg = _w.copy(ziel).sub(m.position), l = weg.length(), sp = Math.min(WAL.tempo, l * 2.2 + 2), F = this.G.flight; weg.multiplyScalar(sp / Math.max(l, 1e-3));
        // am Rumpf vorbei: nahe am Schiff nicht weiter hinein, sondern außen herum, und ganz nah nach außen drücken
        const ab = _o.position.copy(m.position).sub(F.holder.position), al = ab.dot(F.fwd); if (l > 9 && Math.abs(al) < 34) { ab.addScaledVector(F.fwd, -al); const r = Math.max(ab.length(), 0.1); ab.multiplyScalar(1 / r);
            const k = Math.min(1, Math.max(0, (21 - r) / 5)), rein = -weg.dot(ab); if (k > 0 && rein > 0) { const quer = _t.crossVectors(F.fwd, ab), s = weg.dot(quer) < 0 ? -1 : 1; weg.addScaledVector(ab, rein * k).addScaledVector(quer, s * rein * k); } if (r < 16) weg.addScaledVector(ab, (16 - r) * 5); }
        weg.add(v); d.vel.lerp(weg, 1 - Math.exp(-dt * 3.2)); m.position.addScaledVector(d.vel, dt); if (heim && l < 14) m.position.addScaledVector(_o.position.copy(ziel).sub(m.position), Math.min(1, dt * 3));
        const rel = _o.position.copy(d.vel).sub(v); if (rel.length() > 4) { _m.lookAt(rel, NULL, OBEN); _q2.setFromRotationMatrix(_m); m.quaternion.slerp(_q2, Math.min(1, dt * 5)); } return l;
    }
    // ein Stück Schrott im Umkreis des Schiffs aussuchen: erst zufällig aus dem nächsten Schrottfeld, in dünnen oder sehr großen Feldern rund ums Schiff
    suchen(d) {
        const G = this.G, p = G.flight.holder.position, frei = q => !this.drohnen.some(x => x !== d && x.sec && (x.st === 'hin' || x.st === 'saugt') && x.ziel.distanceTo(q) < 12), nah = q => { _w.copy(q).sub(p); const l = _w.dot(G.flight.fwd); return Math.abs(l) < 34 && _w.addScaledVector(G.flight.fwd, -l).length() < 17; }, nimm = (sec, i) => { d.ziel.fromArray(sec.pos, i * 3); if (nah(d.ziel)) return false; if (!frei(d.ziel) && Math.random() < 0.8) return false; d.sec = sec; d.runden = (d.runden || 0) + 1; return true; };
        const F = G.world.sectors.filter((s, i) => i < G.state.unlocked && s.built && s.grid && s.left > 0 && s.center.distanceTo(p) < s.def.r + WAL.umkreis).sort((a, b) => a.center.distanceTo(p) - a.def.r - b.center.distanceTo(p) + b.def.r);
        for (const sec of F) {
            for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * sec.n); if (sec.alive[i] && _o.position.fromArray(sec.pos, i * 3).distanceTo(p) < WAL.umkreis && nimm(sec, i)) return true; }
            for (let k = 0; k < 4; k++) { const a = rund(0, Math.PI * 2), r = rund(10, WAL.umkreis - 10); _o.position.set(p.x + Math.cos(a) * r, p.y + rund(-30, 30), p.z + Math.sin(a) * r); const L = sec.sphere(_o.position, 24, 40); if (L.length && nimm(sec, L[Math.floor(Math.random() * L.length)])) return true; }
        }
        return false;
    }
    saugen(d, dt) {
        const G = this.G, sec = d.sec; if (!sec) return; d.menge += WAL.last / WAL.saugen * 1.2 * dt; const n = Math.min(Math.floor(d.menge), WAL.last - d.load); if (n <= 0) return; d.menge -= n; let got = 0;
        for (const i of sec.sphere(d.m.position, WAL.wolke, n)) { if (!sec.take(i)) continue; got++; d.value += KINDS[sec.kind[i]].value * sec.def.per; if (this.flieger.length < 160 && Math.random() < 0.5) this.flieger.push({ von: V().fromArray(sec.pos, i * 3), d, t: 0, s: sec.scl[i] / 0.22 * 0.6 }); }
        d.load += got; if (got) G.onDroneTake(sec, got); if (got < n * 0.2) d.t += dt * 2;
    }
    // Teile fliegen in die Drohne
    saugbild(dt) {
        let c = 0; for (let i = this.flieger.length - 1; i >= 0; i--) { const f = this.flieger[i]; f.t += dt / 0.55; if (f.t >= 1) { this.flieger.splice(i, 1); continue; } const e = f.t * f.t; _o.position.copy(f.von).lerp(f.d.m.position, e); _o.scale.setScalar(f.s * (1 - e * 0.7)); _o.rotation.set(f.t * 5, f.t * 4, 0); _o.updateMatrix(); this.teile.setMatrixAt(c++, _o.matrix); }
        this.teile.count = c; this.teile.instanceMatrix.needsUpdate = true;
    }
    // ---------- Recycler: verkauft laufend, 10 % bleiben als Gebühr ----------
    recycler(dt) {
        if (!this.recyceln) return; const G = this.G, st = G.state, cg = st.cargo, S = this.summe; S.t += dt; if (!cg || !cg.n || G.werft.probe) { if (S.n) this.melden(); return; }
        this.dreh += dt; this.rest += WAL.takt * dt; const n = Math.min(Math.floor(this.rest), cg.n); if (n <= 0) return; this.rest -= n; const w = cg.value * n / cg.n; cg.n -= n; cg.value = cg.n ? cg.value - w : 0;
        S.n += n; S.v += w * UP.rec.vals[st.up.rec] * (1 - this.def.recycler); st.stat.sold = (st.stat.sold || 0) + n; const v = Math.floor(S.v - (S.weg || 0)); if (v > 0) { S.weg = (S.weg || 0) + v; st.credits += v; st.stat.earned += v; this.gesamt.v += v; } this.gesamt.n += n; if (S.t > 20) this.melden();
    }
    melden() { const S = this.summe, G = this.G; if (S.n) { G.ui.ereignis && G.ui.ereignis(`Recycler an Bord: ${fmt(S.n)} Teile verkauft, + ${fmt(S.weg || 0)} ★`, 'drohne'); G.sound.cash(); } this.summe = { n: 0, v: 0, t: 0 }; }
}
