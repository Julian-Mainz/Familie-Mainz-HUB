// Wirtschaft im Spiel (Schritt 6): Strom, Grundversorgung, Tanken mit leerer Kasse, Teleporter-Gebühr, Anzeige nach Bild 27
// node Astro/tests/tkosten.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip').forEach(e=>e.hidden=true);});

 // Strom an der Schleuse kostet 0,15 ★ je Energie, die ersten 25 % sind gratis
 const strom=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/station.js'),V=G.player.pos.constructor;G.player.pos.copy(m.AIRLOCK).add(new V(8,0,0));
  st.credits=1000;st.akku=0;st.stromOffen=0;for(let i=0;i<200;i++){G.player.vel.set(0,0,0);G.step(0.05);}const voll={akku:Math.round(st.akku),bezahlt:1000-st.credits};
  st.credits=0;st.akku=0;for(let i=0;i<200;i++){G.player.vel.set(0,0,0);G.step(0.05);}return {voll,arm:{akku:Math.round(st.akku),cr:st.credits}};});
 check(strom.voll.akku===100&&Math.abs(strom.voll.bezahlt-11)<=1,'Laden kostet Strom: 75 Energie × 0,15 ★ '+JSON.stringify(strom.voll));
 check(strom.arm.akku===25&&strom.arm.cr===0,'Ohne Münzen nur Grundversorgung (25 %) '+JSON.stringify(strom.arm));

 // Tanken im Hangar: kostet je Schiff, mit leerer Kasse nur teilweise
 const tank=await p.evaluate(async()=>{const G=ASTRO,st=G.state,W=await import('./js/wirtschaft.js');st.ships=['k1'];st.shipSel='k1';G.flight.setShip('k1');const F=G.flight;
  F.fuel=0.5;st.credits=100000;const a=F.tanken();const voll={kosten:a.kosten,soll:W.tankKosten('k1',0.5),fuel:F.fuel};
  F.fuel=0.2;st.credits=500;const b=F.tanken();return {voll,teil:{kosten:b.kosten,voll:b.voll,fuel:+F.fuel.toFixed(3),cr:st.credits,soll:+(0.2+0.8*500/W.tankKosten('k1',0.8)).toFixed(3)}};});
 check(tank.voll.kosten===tank.voll.soll&&tank.voll.fuel===1,'Vollgetankt gegen Bezahlung '+JSON.stringify(tank.voll));
 check(!tank.teil.voll&&tank.teil.cr===0&&Math.abs(tank.teil.fuel-tank.teil.soll)<0.002,'Leere Kasse: nur teilweise getankt '+JSON.stringify(tank.teil));

 // Rucksack-Teleporter behält 10 %
 const tele=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.credits=0;st.up.rec=0;st.bag.n=50;st.bag.value=1000;G.teleportBag();return st.credits;});
 check(tele===900,'Teleporter: 10 % Gebühr '+tele);

 // Anzeige nach Bild 27: Wert im Rucksack, Warnung kurz vor voll, Kompass mit Abstand zur Station
 const hud=await p.evaluate(()=>{const G=ASTRO,st=G.state,V=G.player.pos.constructor;const s=G.world.sectors[0];G.player.pos.copy(s.center);G.camera.position.copy(s.center);st.bag.n=Math.ceil(G.cap()*0.9);st.bag.value=123;G.ui.t=1;G.ui.hud(1);
  return {wert:document.getElementById('h-bagwert').textContent,warn:!document.getElementById('h-bagwarn').hidden,ziel:document.getElementById('h-kziel').textContent,kurs:document.getElementById('h-kurs').textContent,marken:document.querySelectorAll('#h-kband span').length,punkt:!!document.querySelector('#h-kband .ziel')};});
 check(/Wert ≈ 123 ★/.test(hud.wert)&&hud.warn&&/Wertstoffhof Orbit 1 — \d+/.test(hud.ziel)&&/°$/.test(hud.kurs)&&hud.marken>5,'Anzeige: Wert, Warnung, Kompass '+JSON.stringify(hud));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0],V=G.player.pos.constructor;G.player.pos.copy(s.center).add(new V(-30,6,30));const t=s.center.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z)+0.7;G.player.pitch=0;G.player.look();G.camera.position.copy(G.player.pos);st.credits=48210;st.akku=62;G.ui.t=1;G.ui.hud(1);G.gfx.update(0.016,3);G.gfx.render();});await W(300);await p.screenshot({path:'/home/claude/t/zst/s6-hud.png'});}
 await ende();})();
