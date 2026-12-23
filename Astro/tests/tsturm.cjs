// Sonnenstürme am Mond (T2-7, seit T13-1 selten): Warnung, Dosis, Schild-Generator, Schutz an der Schleuse – node Astro/tests/tsturm.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.ships=['k1'];st.credits=3000000;G.step(0.5);
  const b=st.betrieb;b.mod={solar:2};b.metT=1e9;st.up.strahl=3;st.up.laser=1;G.save();});
 // Sturm: Warnung
 const warn=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb,s=G.world.sectors[0];G.player.pos.copy(s.center).add(new G.player.pos.constructor(0,0,s.def.r+20));G.player.vel.set(0,0,0);st.dosis=0;b.sturm={phase:'ruhe',t:0.05};
  for(let i=0;i<3;i++){G.paused=false;G.step(0.1);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);return {ph:b.sturm.phase,box:document.getElementById('h-station').innerText,prompt:document.getElementById('prompt').innerText,klasse:document.body.classList.contains('sturm-warn')};});
 check(warn.ph==='warnung'&&/Sonnensturm in 0:5/i.test(warn.box)&&/Sonnensturm kommt/.test(warn.prompt)&&warn.klasse,'Warnung: Anzeige, Hinweis, blinkender Rand '+JSON.stringify({ph:warn.ph,p:warn.prompt,k:warn.klasse}));
 if(SHOTS){await p.evaluate(()=>{ASTRO.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t131-warnung.png'});}
 // Sturm: ohne Schild-Generator
 const sturm=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.sturm.t=0.05;st.up.sgen=0;for(let i=0;i<3;i++){G.paused=false;G.step(0.1);G.player.vel.set(0,0,0);}const d0=st.dosis;
  for(let i=0;i<50;i++){G.paused=false;G.step(0.1);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);return {ph:b.sturm.phase,anstieg:+(st.dosis-d0).toFixed(3),klasse:document.body.classList.contains('sturm'),wind:G.sturm.linien.visible,box:document.getElementById('h-station').innerText,schaeden:b.schaeden.length};});
 check(sturm.ph==='sturm'&&Math.abs(sturm.anstieg-0.2)<0.02&&sturm.klasse&&sturm.wind&&sturm.schaeden===2,'Sturm: Dosis 4 % je Sekunde, Sonnenwind, Rand glüht, 2 Schäden ohne Schild '+JSON.stringify({a:sturm.anstieg,k:sturm.klasse,w:sturm.wind,s:sturm.schaeden}));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.player.yaw+=2.2;G.player.pitch=0.15;for(let i=0;i<4;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.state.dosis=0.46;G.ui.t=1;G.ui.hud(1);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t131-sturm.png'});}
 // mit Schild-Generator
 const sg=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.up.sgen=3;st.dosis=0;st.akku=G.akkuMax();const a0=st.akku;for(let i=0;i<50;i++){G.paused=false;G.step(0.1);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);return {dosis:+st.dosis.toFixed(3),akku:+(a0-st.akku).toFixed(1),an:G.sgenAn,box:document.getElementById('h-station').innerText};});
 check(sg.dosis<0.01&&sg.akku>9&&sg.an&&/Schild-Generator an/i.test(sg.box),'Schild-Generator hält 98 % ab und zieht Strom '+JSON.stringify(sg));
 // Deckung an der Schleuse
 const lade=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/station.js');st.up.sgen=0;G.player.pos.copy(m.AIRLOCK);G.player.vel.set(0,0,0);st.dosis=0.3;for(let i=0;i<20;i++){G.paused=false;G.step(0.1);G.player.pos.copy(m.AIRLOCK);G.player.vel.set(0,0,0);}return {dosis:+st.dosis.toFixed(3)};});
 check(lade.dosis===0.3,'an der Schleuse schützt der Rumpf '+JSON.stringify(lade));
 const vorbei=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;b.sturm.t=0.05;for(let i=0;i<80;i++){G.paused=false;G.step(0.1);}return {ph:b.sturm.phase,klasse:document.body.classList.contains('sturm'),naechster:Math.round(b.sturm.t)};});
 check(vorbei.ph==='ruhe'&&!vorbei.klasse&&vorbei.naechster>=3500,'Sturm vorbei, Rand weg '+JSON.stringify(vorbei));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');const w=G.wrecks.list.find(x=>x.type.id==='sonde');const d=new T.Vector3(0.5,0.45,0.75).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r*3.2);G.player.vel.set(0,0,0);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);for(let i=0;i<3;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.showViewModel(false);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t131-sonde.png'});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));}
 // Läden: normale Lieferzeit, Schild-Generator bei Werner
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const laden=await p.evaluate(()=>{const G=ASTRO;G.openVendor('kowalski');G.ui.tab='betrieb';G.ui.renderShop();const a=document.getElementById('s-main').innerText;G.shopOpen=false;document.getElementById('shop').hidden=true;G.openVendor('werner');G.ui.tab='ausruestung';G.ui.renderShop();const w=document.getElementById('s-main').innerText;return {liefer:/Lieferzeit 3:00 min/.test(a),weit:/weit draußen/.test(a),sgen:/Schild-Generator/.test(w)};});
 check(laden.liefer&&!laden.weit&&laden.sgen,'Lieferzeit 3 Minuten, Werner verkauft den Schild-Generator '+JSON.stringify(laden));
 await ende();})();
