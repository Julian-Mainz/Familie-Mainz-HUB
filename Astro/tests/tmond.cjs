// Teil 2, Schritt T2-8: Mondorbit – Mondbrocken mit Bohrer und Schürfdrohne, Mondstaub im Saugi, Lander, großer Mond – node Astro/tests/tmond.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 const nachLaden=async()=>{await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;ASTRO.player.locked=true;ASTRO.paused=false;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});};
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=3000000;G.step(0.5);
  const b=st.betrieb;b.mod={antrieb:4,lager:2,solar:2};b.metT=1e9;st.up.strahl=3;st.up.laser=1;st.up.bohr=1;st.up.harp=1;st.up.vac=Math.max(1,st.up.vac);st.gebieteSauber=['polar','geo','l1'];G.save();});
 await Promise.all([p.waitForEvent('load',{timeout:120000}),p.evaluate(()=>ASTRO.ankunft('mond'))]);
 await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});
 const dlg=await p.evaluate(()=>{const d=document.getElementById('dialog'),t=d.innerText,b=d.querySelector('[data-act="ok"]');b&&b.click();return {t:t.slice(0,120),zu:d.hidden};});
 check(/Mondorbit/.test(dlg.t)&&dlg.zu,'Ankunftsmeldung Mondorbit '+JSON.stringify(dlg));
 await W(600); await nachLaden();
 const mo=await p.evaluate(async()=>{const G=ASTRO,D=await import('./js/data.js');G.world.sectors[0].build();G.world.sectors[1].build();G.wrecks.ensure();const l=G.wrecks.list;
  return {gebiet:G.state.gebiet,sek:D.SECTORS.length,id:D.SECTORS[0].id,blech:D.KINDS[1].name+':'+D.KINDS[1].value,gold:D.KINDS[4].name,mond:+G.gfx.moon.scale.x.toFixed(1),mondY:Math.round(G.gfx.moon.position.y),erde:+G.gfx.earth.scale.x.toFixed(2),
   brocken0:l.filter(w=>w.type.gestein&&w.sec===0).length,adern:(l.find(w=>w.type.gestein)||{stuecke:[]}).stuecke.length,lander:l.filter(w=>w.type.id==='lander').length,alt:l.filter(w=>w.type.id==='kapsel'||w.type.id==='modul').length};});
 check(mo.gebiet==='mond'&&mo.sek===5&&mo.id==='landeplatz'&&mo.blech==='Landerblech:24'&&mo.gold==='Helium-3-Behälter','Mondorbit: 5 Sektoren, Landerblech × 12, Helium-3 '+JSON.stringify(mo));
 check(mo.mond===4&&mo.mondY===-5200&&mo.erde<0.2,'großer Mond unter der Station, Erde klein '+JSON.stringify({m:mo.mond,y:mo.mondY,e:mo.erde}));
 check(mo.brocken0===2&&mo.adern===7&&mo.lander>0&&mo.alt===0,'Sektor 1: 2 Mondbrocken mit 6 Adern und Kern, Lander statt Kapseln '+JSON.stringify(mo));
 await p.evaluate(()=>{const G=ASTRO;if(G.inside)G.exitStation();});await W(1500);await p.evaluate(()=>{ASTRO.paused=false;ASTRO.step(0.5);});
 // Bohrer
 const bohr=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>x.type.gestein&&x.sec===0);const ader=w.stuecke.find(s=>!s.userData.kern);const c=new T.Box3().setFromObject(ader).getCenter(new T.Vector3());
  const n=c.clone().sub(w.c).normalize();G.player.pos.copy(c).addScaledVector(n,5);G.player.vel.set(0,0,0);const to=c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  G.tools.select('bohr');const c0=st.credits;G.mouse.l=true;let maxF=0;for(let i=0;i<120;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);G.player.pos.copy(c).addScaledVector(n,5);maxF=Math.max(maxF,G.bohrer.fort);if(w.weg.size)break;}
  G.ui.t=1;G.ui.hud(1);G.mouse.l=false;for(let i=0;i<50;i++){G.paused=false;G.step(0.05);}return {tool:G.tools.cur,weg:w.weg.size,gemerkt:(st.wreckStuecke[w.id]||[]).length,plus:st.credits-c0,maxF:+maxF.toFixed(2),abstand:+G.player.pos.distanceTo(w.c).toFixed(1),r:+w.r.toFixed(1)};});
 check(bohr.tool==='bohr'&&bohr.weg===1&&bohr.gemerkt===1&&bohr.plus>3000,'Bohrer: Ader herausgebohrt, fliegt heran und wird bezahlt '+JSON.stringify(bohr));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>x.type.gestein&&x.sec===0);const ader=G.wrecks.naechstesStueck(w,G.player.pos);const c=new T.Box3().setFromObject(ader).getCenter(new T.Vector3());const n=c.clone().sub(w.c).normalize();
   G.player.pos.copy(c).addScaledVector(n,5).add(new T.Vector3(0,1,0));const to=c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);G.mouse.l=true;for(let i=0;i<30;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);G.gfx.update(0.01,1);G.gfx.render();G.mouse.l=false;});
  await p.screenshot({path:'/home/claude/t/zst/t28-bohrer.png'});await p.evaluate(()=>{const G=ASTRO;for(let i=0;i<20;i++){G.paused=false;G.step(0.05);}});}
 const harte=await p.evaluate(()=>{const G=ASTRO,w=G.wrecks.list.find(x=>x.type.gestein&&x.sec===0);const h0=w.hp;G.wrecks.damage(w,1000);return {abzug:h0-w.hp};});
 check(Math.abs(harte.abzug-50)<1e-6,'Laser und Ladungen machen dem Brocken nur 5 % '+JSON.stringify(harte));
 // Schürfdrohne
 const sd=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.bohrer.ziel=null;st.up.schuerf=1;const vor=G.wrecks.list.filter(w=>w.type.gestein).reduce((a,w)=>a+w.weg.size,0),c0=st.credits;let erreicht=false;
  for(let i=0;i<300;i++){G.paused=false;G.step(0.25);G.player.vel.set(0,0,0);const d=G.schuerf.drohnen[0];if(d&&d.ziel&&d.m.position.distanceTo(d.ziel.p)<1)erreicht=true;if((st.stat.schuerf||0)>=1)break;}
  const nach=G.wrecks.list.filter(w=>w.type.gestein).reduce((a,w)=>a+w.weg.size,0);return {n:G.schuerf.drohnen.length,erreicht,geschuerft:st.stat.schuerf||0,adern:nach-vor,plus:st.credits-c0};});
 check(sd.n===1&&sd.erreicht&&sd.geschuerft===1&&sd.adern===1&&sd.plus>3000,'Schürfdrohne fliegt hin, bohrt 45 s und liefert ab '+JSON.stringify(sd));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const d=G.schuerf.drohnen[0];for(let i=0;i<200&&!(d.ziel&&d.m.position.distanceTo(d.ziel.p)<1);i++){G.paused=false;G.step(0.25);}document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');
   const w=d.ziel.w,n=d.m.position.clone().sub(w.c).normalize();G.player.pos.copy(d.m.position).addScaledVector(n,9).add(new T.Vector3(3,4,0));const to=d.m.position.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);G.tools.select('net');for(let i=0;i<4;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.showViewModel(false);G.gfx.update(0.01,1);G.gfx.render();});
  await p.screenshot({path:'/home/claude/t/zst/t28-schuerf.png'});
  await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');G.player.pos.set(-60,30,150);G.player.yaw=0.35;G.player.pitch=-0.55;for(let i=0;i<3;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.update(0.01,1);G.gfx.render();});
  await p.screenshot({path:'/home/claude/t/zst/t28-mond.png'});
  await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>x.type.id==='lander');const dd=new T.Vector3(0.6,0.35,0.7).normalize();G.player.pos.copy(w.c).addScaledVector(dd,w.r*2);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);for(let i=0;i<3;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.update(0.01,1);G.gfx.render();});
  await p.screenshot({path:'/home/claude/t/zst/t28-lander.png'});await p.evaluate(()=>{document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='');ASTRO.gfx.showViewModel(true);});}
 // Mondstaub im Saugi
 const staub=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];st.up.schuerf=0;G.player.pos.copy(s.center);G.tools.select('vac');st.saugiStaub=0;G.mouse.l=true;let gesperrt=false;
  for(let i=0;i<90;i++){st.akku=G.akkuMax();G.paused=false;G.step(0.5);G.player.vel.set(0,0,0);G.player.pos.copy(s.center);}gesperrt=!G.tools.sucking;G.mouse.l=false;G.ui.t=1;G.ui.hud(1);const box=document.getElementById('h-staubbox');return {staub:st.saugiStaub,gesperrt,sicht:!box.hidden,txt:box.innerText};});
 check(staub.staub===1&&staub.gesperrt&&staub.sicht&&/saugi-staub/i.test(staub.txt),'Mondstaub: Saugi verstopft nach dem Saugen, Anzeige '+JSON.stringify(staub));
 const blasen=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/station.js');for(let i=0;i<10;i++){G.player.pos.copy(m.AIRLOCK);G.paused=false;G.step(0.3);G.player.vel.set(0,0,0);}return {staub:st.saugiStaub};});
 check(blasen.staub===0,'an der Schleuse ausgeblasen '+JSON.stringify(blasen));
 // Läden
 await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const laden=await p.evaluate(()=>{const G=ASTRO;G.openVendor('kowalski');G.ui.tab='reise';G.ui.renderShop();const r=document.getElementById('s-main');const hier=r.querySelector('.bt-gebiet.hier');const rk={hier:hier&&hier.innerText.slice(0,40),zu:[...r.querySelectorAll('[data-reise]')].map(b=>b.dataset.reise+':'+(b.disabled?'zu':'frei'))};
  G.shopOpen=false;document.getElementById('shop').hidden=true;G.openVendor('werner');G.ui.tab='werkzeuge';G.ui.renderShop();const a=document.getElementById('s-main').innerText;G.ui.tab='automatik';G.ui.renderShop();const b=document.getElementById('s-main').innerText;return {rk,bohr:/Bohrer/.test(a),schuerf:/Schürfdrohne/.test(b)};});
 check(/Mondorbit/.test(laden.rk.hier||'')&&laden.rk.zu.includes('polar:frei')&&laden.bohr&&laden.schuerf,'Reisekarte am Mond, Werner verkauft Bohrer und Schürfdrohne '+JSON.stringify(laden));
 if(SHOTS){await p.screenshot({path:'/home/claude/t/zst/t28-werner.png'});}
 await ende();})();
