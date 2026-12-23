// Anzeige nach Bild 27, Drohnen nach Bild 26, Drehen und Cockpit beim Eigenbau (Astro 1.16)
// node Astro/tests/tanzeige.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.credits=2000000;Object.assign(st.up,{vac:2,beam:1,nade:1,laser:2,bag:3,drones:1});G.drones.sync();
  window.__ziel=(p,dist,von)=>{const d=(von||G.player.pos).clone().sub(p);d.normalize();G.player.pos.copy(p).addScaledVector(d,dist);G.player.vel.set(0,0,0);const t=p.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z);G.player.pitch=Math.asin(t.y);G.player.look();G.camera.position.copy(G.player.pos);};
  const s=G.world.sectors[0];G.player.pos.copy(s.center);for(let i=0;i<20&&!s.built;i++)G.step(0.2);});

 // Rucksack nach Sorten + Ereignis „+ N Teile gesammelt“
 const sorten=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];__ziel(s.center,6,s.center.clone().add(new s.center.constructor(0,0,30)));G.tools.select('vac');G.mouse.l=true;for(let i=0;i<30;i++){G.player.vel.set(0,0,0);G.step(0.05);}G.mouse.l=false;
  for(let i=0;i<40;i++)G.step(0.05);G.ui.t=1;G.ui.hud(1);G.ui.hud(1);const k=st.bag.k;return {n:st.bag.n,summe:k.reduce((a,b)=>a+b,0),text:document.getElementById('h-sorten').innerText,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(sorten.n>5&&sorten.summe===sorten.n&&/Schraube/.test(sorten.text)&&sorten.feed.some(t=>/Teile gesammelt/.test(t)),'Rucksack nach Sorten und Ereignis-Liste '+JSON.stringify(sorten));

 // Radar zeichnet, Abgabeport-Meldung
 const radar=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.PORTS[0]).add(new m.PORTS[0].constructor(0,10,0));G.camera.position.copy(G.player.pos);G.ui.t=1;G.ui.hud(1);
  const c=document.getElementById('radar'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let gruen=0,gelb=0;for(let i=0;i<d.length;i+=4){if(d[i+1]>200&&d[i]<80&&d[i+3]>200)gruen++;if(d[i]>220&&d[i+1]>180&&d[i+2]<60&&d[i+3]>200)gelb++;}
  return {gruen,gelb,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(radar.gruen>5&&radar.gelb>0&&radar.feed.some(t=>/Abgabeport 1 bereit/.test(t)),'Radar zeigt Station und Sektoren, Abgabeport-Meldung '+JSON.stringify(radar));

 // Sauerstoff: sinkt draußen, Notruf bei 0, in der Station wieder voll
 const o2=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];const vorherEntering=G.entering;G.entering=false;G.player.pos.copy(s.center);st.o2=0.5;for(let i=0;i<20;i++)G.step(0.5);const nach=st.o2;st.o2=0.0001;st.credits=10000;G.step(0.5);G.ui.t=1;G.ui.hud(1);return {nach:+nach.toFixed(4),notruf:G.entering,anzeige:document.getElementById('h-o2').textContent};});
 await p.waitForFunction(()=>ASTRO.inside,null,{timeout:6000}).catch(()=>{});
 const o2b=await p.evaluate(()=>({inside:ASTRO.inside,o2:ASTRO.state.o2,cr:ASTRO.state.credits}));
 check(o2.nach<0.5&&o2.nach>0.49&&o2.notruf&&o2b.inside&&o2b.o2===1&&o2b.cr===9700,'Sauerstoff sinkt, bei 0 holt der Notruf rein, drinnen voll '+JSON.stringify({o2,o2b}));
 await p.evaluate(()=>{const G=ASTRO;G.exitStation();});await W(1500);await p.evaluate(()=>{const G=ASTRO;G.entering=false;G.paused=false;G.player.locked=true;});

 // Drohnen: Greifer holt ein Wracksegment, Scout ortet Goldbolzen
 const dr=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.up.dgreif=1;st.up.dscout=1;G.afterBuy('dgreif');G.afterBuy('dscout');const typen=G.drones.list.map(d=>d.typ).sort().join(',');
  const s=G.world.sectors[0],seg=G.funde.segment(G.station.dock.clone().add(new s.center.constructor(40,0,0)),1000,'stufe',1.2);const cr=st.credits;st.up.rec=0;
  for(let i=0;i<400&&G.funde.list.includes(seg);i++)G.step(0.1);const geholt=!G.funde.list.includes(seg),plus=st.credits-cr;
  G.player.pos.copy(s.center);G.camera.position.copy(s.center);G.scanMarks=[];for(let i=0;i<500&&!G.scanMarks.some(m=>m.scout);i++)G.step(0.1);
  return {typen,geholt,plus,scout:G.scanMarks.filter(m=>m.scout).length,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(dr.typen==='greifer,sammler,scout'&&dr.geholt&&dr.feed.some(t=>/Greifer D-02: Wracksegment/.test(t)),'Greifer D-02 holt ein Wracksegment zur Station '+JSON.stringify(dr));
 check(dr.scout>0,'Scout D-03 markiert Goldbolzen '+JSON.stringify(dr.scout));

 // Zielinfo für Fundstücke
 const ziel=await p.evaluate(()=>{const G=ASTRO,s=G.world.sectors[0],f=G.funde.paket(s.center.clone().add(new s.center.constructor(0,40,0)),30,30,60,0,[20,5,5,0,0,0]);__ziel(f.p,20,f.p.clone().add(new s.center.constructor(0,0,30)));G.tools.select('net');G.ui.t=1;G.ui.hud(1);const wb=document.getElementById('wreckbar');return {sichtbar:!wb.hidden,text:wb.innerText};});
 check(ziel.sichtbar&&/Netzpaket · 30 Teile · (19|20) m/.test(ziel.text),'Zielinfo: Netzpaket mit Teilen und Abstand '+JSON.stringify(ziel));

 // Selberbauen: Teile drehen (auch gespiegelt), Drehung bleibt im Spielstand, eigenes Cockpit mit Bauplan
 const dreh=await p.evaluate(async()=>{const G=ASTRO,W=G.werkstatt;G.state.credits=2000000;W.oeffnen();W.vorlage('sammler');W.spiegel=true;W.art='keil';W.dreh=0;W.drehen();const d1=W.dreh;W.setzen(2,0,-3,'keil');
  const a=W.teile.find(t=>t[1]===2&&t[3]===-3),b=W.teile.find(t=>t[1]===-2&&t[3]===-3);W.art='triebwerk';W.drehen();const tw=W.dreh;W.bauen();W.insHangar();W.schliessen();
  const S=await import('./js/save.js');G.save();const o=S.load(),gs=o.bau.teile.find(t=>t[1]===2&&t[3]===-3);
  G.flight.setShip('eigen');const ck=G.flight.ck;return {d1,a:a&&a[4],b:b&&b[4],tw,gespeichert:gs&&gs[4],bauplan:!!(ck&&ck.schirme.bauplan),kein:!(ck&&ck.schirme.radar)};});
 check(dreh.d1===1&&dreh.a===1&&dreh.b===3&&dreh.tw===1&&dreh.gespeichert===1,'Rumpfkeil gedreht (gespiegelt gegenläufig), Triebwerk bleibt, Drehung gespeichert '+JSON.stringify(dreh));
 check(dreh.bauplan&&dreh.kein,'Eigenes Cockpit mit Bauplan-Bildschirm '+JSON.stringify(dreh));

 if(SHOTS){
  // Anzeige im All mit Radar, Ereignissen, Rucksack nach Sorten
  await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0],V=s.center.constructor;G.player.pos.copy(s.center).add(new V(-26,8,30));const t=s.center.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z)+0.5;G.player.pitch=-0.08;G.player.look();G.camera.position.copy(G.player.pos);
   st.bag.n=180;st.bag.k=[96,48,24,10,2,0];st.bag.value=380;st.o2=0.86;st.akku=71;['+ 42 Teile gesammelt','Sammler D-01: 160 Teile abgeliefert','Abgabeport 2 bereit // grüner Ring'].forEach((x,i)=>G.ui.ereignis(x,['teile','drohne','port'][i]));
   G.tools.select('beam');G.tools.update(0.016,false,false);G.gfx.setViewModel(G.tools.vs,G.tools.vc);G.gfx.showViewModel(true);G.tools.render(G.renderer,G.camera.aspect,G.camera.fov);G.ui.t=1;G.ui.hud(1);G.gfx.update(0.016,3);G.gfx.render();});
  await W(400);await p.screenshot({path:'/home/claude/t/zst/s8-hud.png'});
  // Drohnen nebeneinander
  await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),D=await import('./js/drones.js');const sc=new T.Scene();sc.background=new T.Color(0x0d1a2b);sc.environment=G.gfx.envTex;sc.add(new T.AmbientLight(0x8899bb,0.7));const l=new T.DirectionalLight(0xffffff,3);l.position.set(2,3,4);sc.add(l);
   [['sammler',-2.4,0.6],['greifer',0.1,-0.1],['scout',2.6,-0.6]].forEach(([id,x,ry])=>{const m=D.DROHNEN_BAU[id]();m.position.set(x,0,0);m.rotation.y=ry+0.5;sc.add(m);});
   const cam=new T.PerspectiveCamera(35,960/540,0.1,50);cam.position.set(0,1.6,7.2);cam.lookAt(0,0,0);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.renderer.setRenderTarget(null);G.renderer.render(sc,cam);});
  await p.screenshot({path:'/home/claude/t/zst/s8-drohnen.png'});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));
  // Cockpit des Eigenbaus
  await p.evaluate(()=>{const G=ASTRO,F=G.flight,s=G.world.sectors[0];G.flying=true;G.state.flying=true;F.place(s.center.clone().add(new s.center.constructor(0,0,45)),0,0);F.board&&F.board();F.view='cockpit';G._vm=null;G.player.yaw=0;G.player.pitch=0;G.state.cargo={n:820,value:1600};G.step(0.05);F.drawDash(true);
   G.gfx.setViewModel(F.cs,F.cc);G.gfx.showViewModel(true);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,3);G.gfx.render();});
  await p.screenshot({path:'/home/claude/t/zst/s8-cockpit.png'});
 }
 // Teil 9: jede Lage zeigt nur das Nötige, Marken bleiben frei, Größe einstellbar
 const lage=await p.evaluate(async()=>{const G=ASTRO,F=G.flight,st=G.state,da=s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0;},V=G.player.pos.constructor;
  const hud=()=>{G.ui.t=1;G.ui.hud(1);if(!G.inside)G.ui.drawMarkers();};document.getElementById('hud').hidden=false;if(G.flying)F.exitEVA();G.inside=false;document.body.classList.remove('inside','flying');
  st.o2=1;st.akku=G.akkuMax();hud();const eva=[da('.akku'),da('#radar'),da('#hotbar'),da('.kompass'),da('#h-tankbox')];
  F.setShip(null);F.setShip('k1');F.place(G.player.pos.clone().add(new V(0,30,0)),0,0);F.board();F.fuel=.1;F.view='aussen';hud();const aussen=[da('#h-tankbox'),da('#radar'),da('.akku'),document.getElementById('h-tankbox').classList.contains('low')];
  F.view='cockpit';hud();const cockpit=[da('#h-tankbox'),da('#radar'),da('.kompass'),da('#h-mission')];const H=innerHeight,tief=[...document.querySelectorAll('#markers .mk')].filter(e=>e.style.display!=='none'&&parseFloat(e.style.top)>H*.58).length;
  F.view='aussen';F.exitEVA();const g0=G.ui.hz;G.settings.hud=1.4;G.ui.groesse();const g1=G.ui.hz;G.settings.hud=1;G.ui.groesse();
  st.o2=.1;hud();const rot=document.getElementById('hud').classList.contains('gefahr');st.o2=1;hud();const ruhig=!document.getElementById('hud').classList.contains('gefahr');
  G.inside=true;document.body.classList.add('inside');const n=st.bag.n;st.bag.n=0;hud();const innen=[da('.akku'),da('.bag'),da('#radar'),da('#h-mission')];st.bag.n=n;G.inside=false;document.body.classList.remove('inside');
  return {eva,aussen,cockpit,tief,mal:+(g1/g0).toFixed(2),rot,ruhig,innen};});
 const J=JSON.stringify;check(J(lage.eva)==='[true,true,true,true,false]'&&J(lage.aussen)==='[true,true,false,true]'&&J(lage.cockpit)==='[false,false,false,true]'&&J(lage.innen)==='[false,false,false,true]','HUD zeigt je Lage nur das Nötige '+J(lage));
 check(lage.tief===0&&lage.mal===1.4&&lage.rot&&lage.ruhig,'Marken nicht über dem Pult, Größe einstellbar, roter Rand bei wenig Sauerstoff');
 await ende();})();
