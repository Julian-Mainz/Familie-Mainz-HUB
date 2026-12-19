// Astro räumt auf – besondere Funde draußen (Teil 2): je Gebiet ein Stück mit gelbem Leuchtfeuer am Rand von Sektor 3.
// Nah heranfliegen (zu Fuß oder im Schiff) birgt es; Kowalski stellt es in den Schauraum (interior.ausstellungZeigen).
// Jedes ausgestellte Stück bringt alle 10 Minuten Spielzeit Trinkgeld der Besucher im Atrium.
import * as THREE from '../three.module.min.js';
import { SCHAUFUNDE, TRINKGELD_TAKT, trinkgeld, GEBIET } from './daten/gebiete.js';
import { ausstellungsModell } from './wrecks.js';
import { dotTexture } from './world.js';

const fmt = n => Math.round(n).toLocaleString('de-DE');

export class Schaufunde {
    constructor(G) { this.G = G; this.obj = null; this.fund = null; this.t = 0; }
    fundHier() { const st = this.G.state; return SCHAUFUNDE.find(f => f.gebiet === (st.gebiet || 'orbit1') && !(st.schauFunde || []).includes(f.id)) || null; }
    bauen(f, s) {
        const G = this.G, g = new THREE.Group(), m = ausstellungsModell(f.modell); m.scale.setScalar(1.5); g.add(m);
        const a = (f.id.length * 1.7) % (Math.PI * 2), d = s.def; g.position.set(d.cx + Math.cos(a) * d.r * 0.8, d.cy + d.r * 0.25, d.cz + Math.sin(a) * d.r * 0.8);
        this.r = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere()).radius;
        this.feuer = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.3), color: 0xffd34d, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); this.feuer.scale.setScalar(14); this.feuer.position.y = this.r * 0.6 + 2; g.add(this.feuer);
        G.scene.add(g); this.obj = g; this.fund = f;
    }
    weg() { if (this.obj) this.G.scene.remove(this.obj); this.obj = null; this.fund = null; }
    update(dt) {
        const G = this.G, st = G.state; if (!st || !G.world || !st.finished || !st.betrieb) return;
        const f = this.fundHier();
        if (!f) { if (this.obj) this.weg(); }
        else if (!this.obj && f.sek < (st.unlocked || 1)) { const s = G.world.sectors[f.sek]; if (s && s.built) { this.bauen(f, s); const h = st.schauHinweis || (st.schauHinweis = []); if (!h.includes(f.id)) { h.push(f.id); G.radio('betrieb', 1, `Kowalski hier: In Sektor ${f.sek + 1} „${s.def.name}“ treibt etwas Besonderes – ${f.name}. Folg dem gelben Leuchtfeuer und bring es mir, das kommt in den Schauraum!`); } } }
        if (this.obj && dt) { this.t += dt; this.obj.children[0].rotation.y += dt * 0.15; this.feuer.material.opacity = 0.45 + 0.45 * Math.max(0, Math.sin(this.t * 3));
            const wer = G.flying && G.flight ? G.flight.holder.position : G.player.pos, nah = this.r + 4 + (G.flying && G.flight ? G.flight.radius : 0);
            if (!G.inside && wer.distanceTo(this.obj.position) < nah) this.bergen(); }
        // Trinkgeld der Besucher
        const n = (st.schauFunde || []).length; if (n && dt) { st.schauT = (st.schauT ?? TRINKGELD_TAKT) - dt; if (st.schauT <= 0) { st.schauT += TRINKGELD_TAKT; const v = trinkgeld(st); st.credits += v; st.stat.earned = (st.stat.earned || 0) + v; st.stat.trinkgeld = (st.stat.trinkgeld || 0) + v; G.ui.ereignis(`Trinkgeld im Atrium: + ${fmt(v)} ★ (${n * 40 + 20} Besucher im Schauraum)`, 'ok'); } }
    }
    bergen() {
        const G = this.G, st = G.state, f = this.fund; (st.schauFunde || (st.schauFunde = [])).push(f.id); for (let k = 0; k < 20; k++) G.wrecks && G.wrecks.spark(this.obj.position, 6); this.weg();
        G.ui.flash(`Besonderer Fund geborgen: ${f.name}`, true); G.sound.buy && G.sound.buy(); G.ui.ereignis(`${f.name} kommt in den Schauraum – Besucher bringen jetzt mehr Trinkgeld`, 'ok');
        G.radio('betrieb', 1, `Kowalski hier: Wahnsinn, ${f.name}! Luxx räumt schon einen Sockel im Schauraum frei. Das lockt Besucher an – und die geben Trinkgeld.`); G.save();
    }
}
