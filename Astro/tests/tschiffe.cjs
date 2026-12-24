// Schiffe (Schritt 4): Ausbau, Treibstoff, Abschleppen, Cockpits, Kollisionskapsel
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;G.state.credits=20000000;G.state.ships=['k1','b1','mf40'];G.state.shipSel='k1';document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 const au=await p.evaluate(()=>{const G=ASTRO,F=G.flight;F.setShip('k1');G.buyShipUp('k1','lader');G.buyShipUp('k1','tank');G.buyShipUp('k1','duese');G.buyShipUp('k1','lader');const knopf=!!document.querySelector('[data-shipup]')||document.body.innerText.includes('voll ausgebaut');document.getElementById('dialog').hidden=true;G.dialogOpen=false;return {cap:F.cap,tank:F.tankSek,rate:Math.round(F.rate),up:G.state.shipUp.k1,knopf};});
 check(au.cap===5000&&au.tank===270&&au.rate===224&&au.up.lader===2&&au.knopf,'Ausbaustufen wirken und stehen im Dialog '+JSON.stringify(au));
 await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.dialogOpen=false;G.flight.camInit=false;G.flight.launch();});await W(300);
 const tf=await p.evaluate(()=>{const G=ASTRO,F=G.flight,k=G.player.keys;F.fuel=0.02;const cr=G.state.credits;k.add('KeyW');for(let i=0;i<120;i++)G.step(0.05);const v=G.player.vel.length();k.delete('KeyW');F.drawDash(true);return {fuel:F.fuel,v:+v.toFixed(1),max:F.def.speed,fee:F.schleppGebuehr(),cr,anzeige:document.getElementById('fuel')&&document.getElementById('fuel').textContent};});
 check(tf.fuel===0&&tf.v<tf.max*0.2&&/Tank 0/.test(tf.anzeige||''),'Tank leer: nur Restschub, Anzeige '+JSON.stringify(tf));
 await p.keyboard.press('KeyN');await W(1500);
 const ab=await p.evaluate(()=>{const G=ASTRO;return {inside:G.inside,flying:G.flying,at:G.state.shipAt,fuel:G.flight.fuel,cr:G.state.credits,tank:G.state.stat.treibstoff||0,tankPreis:G.flight.def.id};});
 check(ab.inside&&!ab.flying&&ab.at==='hangar'&&ab.fuel===1&&Math.abs(tf.cr-ab.cr-ab.tank-tf.fee)<=100/* Miete der Bewohner läuft weiter */&&ab.tank>0,'Taste N: abgeschleppt, Gebühr bezahlt, vollgetankt (gegen Bezahlung) '+JSON.stringify(ab));
 for(const id of ['k1','b1','mf40','l3','s8','w56','m5','r40']){
  const r=await p.evaluate(async id=>{const G=ASTRO,F=G.flight,T=await import('./three.module.min.js');G.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);G.state.shipSel=id;F.setShip(id);F.view='cockpit';
   const g=G.station.group,sp=g.localToWorld(new T.Vector3(0,-33,0)),aus=g.localToWorld(new T.Vector3(1,0,0)).sub(g.localToWorld(new T.Vector3(0,0,0))).normalize();
   const K=F.def.kollision,hl=Math.max(0,K.laenge/2-K.radius);F.place(sp.clone().addScaledVector(aus,hl+K.radius+50.9+15),Math.atan2(aus.x,aus.z),0);G.player.yaw=F.yaw;G.player.pitch=0;G.flying=true;G.state.flying=true;F.board();G.player.vel.set(0,0,0);F.fuel=1;
   const kk=G.player.keys;kk.add('KeyW');for(let i=0;i<80;i++)G.step(0.05);kk.delete('KeyW');
   const lp=g.worldToLocal(G.player.pos.clone());return {schirme:Object.keys(F.ck.schirme).sort().join(','),abstand:+Math.hypot(lp.x,lp.z).toFixed(1),soll:+(hl+K.radius+50.9).toFixed(1),sichtbar:F.holder.visible};},id);
  check(r.schirme.length>10&&r.abstand>=r.soll-0.3,`${id}: Cockpit (${r.schirme}), Kapsel hält den Bug vor dem Turm (${r.abstand}/${r.soll} m)`);
  if(id==='mf40')check(r.sichtbar,'MF-40: Frachtdeck im Cockpit sichtbar');
  if(SHOTS){await p.evaluate(async id=>{const G=ASTRO,F=G.flight,T=await import('./three.module.min.js'),m=await import('./js/station.js');const g=G.station.group,ziel=g.localToWorld(new T.Vector3(0,0,id==='b1'?0:10));
    const start=m.AIRLOCK.clone().add(new T.Vector3(id==='mf40'?150:id==='b1'?110:95,id==='mf40'?20:12,id==='b1'?-60:40));F.place(start,0,0);const to=ziel.clone().sub(start);F.yaw=Math.atan2(-to.x,-to.z);F.pitch=Math.atan2(to.y,Math.hypot(to.x,to.z));G.player.yaw=F.yaw;G.player.pitch=F.pitch;G.player.vel.set(0,0,0);G.mouse.l=id==='k1';
    G.step(0.02);G.mouse.l=false;F.cone.visible=false;G.gfx.setViewModel(F.cs,F.cc);G.gfx.showViewModel(true);F.drawDash(true);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,3);G.gfx.render();},id);await p.screenshot({path:`/home/claude/t/zst/s4-${id}.png`});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));}
 }
 await ende();})();
