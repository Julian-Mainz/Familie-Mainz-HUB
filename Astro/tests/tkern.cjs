// Teil 13, Schritt T13-1: der Kern des Schrottfelds – Funksatelliten mit der Harpune, Sonden und Lander; dazu Reparaturgerät und Strahlungsschild
// (vorher tgeo.cjs, tmond.cjs, treise.cjs) – node Astro/tests/tkern.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.ships=['k1'];st.credits=3000000;G.step(0.5);
  const b=st.betrieb;b.mod={lager:2,solar:2};b.metT=1e9;b.sturm={phase:'ruhe',t:1e9};st.schrott={nachT:1e9,ereignisT:1e9,letzte:''};Object.assign(st.up,{harp:1,rep:2,laser:1,bohr:1,vac:1,akku:5});G.ui.hotbar();G.step(0.2);G.save();});
 const mo=await p.evaluate(()=>{const G=ASTRO,l=G.wrecks.list,k=l.filter(w=>w.sec===2),z=id=>k.filter(w=>w.type.id===id).length;return {planet:G.gfx.planet.boden.geometry.parameters.radius,unten:Math.round(G.gfx.planet.boden.position.y),erde:+G.gfx.earth.scale.x.toFixed(2),funksat:z('funksat'),sonde:z('sonde'),lander:z('lander'),nurKern:!l.some(w=>w.sec<2&&(w.type.riesig||w.type.id==='sonde'||w.type.id==='lander')),stuecke:(k.find(w=>w.type.id==='funksat')||{stuecke:[]}).stuecke.length};});
 check(mo.planet===24000&&mo.unten===-24650&&mo.erde<0.2,'großer Planet unter der Station, Erde klein '+JSON.stringify(mo));
 check(mo.funksat===3&&mo.sonde===2&&mo.lander===2&&mo.nurKern&&mo.stuecke===9,'Kern: Funksatelliten aus 9 Stücken, Sonden, Lander');
 // Funksatellit und Harpune
 const harp=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>x.type.riesig&&x.type.id==='funksat');
  const d=new T.Vector3(0.3,0.25,1).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+8);G.player.vel.set(0,0,0);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  G.tools.select('harp');const c0=st.credits;G.mouse.l=true;let fest=false,maxS=0;for(let i=0;i<120;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);if(G.harpune.fest)fest=true;maxS=Math.max(maxS,G.harpune.spannung);if(w.weg.size)break;}
  G.ui.t=1;G.ui.hud(1);const bar=document.getElementById('wreckbar').innerText;G.mouse.l=false;for(let i=0;i<50;i++){G.paused=false;G.step(0.05);}
  return {tool:G.tools.cur,fest,maxS:+maxS.toFixed(2),weg:w.weg.size,gemerkt:(st.wreckStuecke[w.id]||[]).length,plus:st.credits-c0,stuecke:st.stat.stuecke,zustand:G.harpune.zustand,bar};});
 check(harp.tool==='harp'&&harp.fest&&harp.weg===1&&harp.gemerkt===1&&harp.stuecke===1,'Harpune sitzt, Ziehen reißt ein Stück ab '+JSON.stringify(harp));
 check(harp.plus>1000&&harp.zustand==='bereit','Stück fliegt heran und wird bezahlt, Harpune wieder bereit '+JSON.stringify({plus:harp.plus,z:harp.zustand}));
 const laser=await p.evaluate(()=>{const G=ASTRO,w=G.wrecks.list.find(x=>x.type.id==='funksat');const h0=w.hp;G.wrecks.damage(w,1000);return {abzug:h0-w.hp};});
 check(Math.abs(laser.abzug-50)<1e-6,'Laser und Ladungen machen dem Riesen nur 5 % '+JSON.stringify(laser));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.mouse.l=true;for(let i=0;i<14;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}for(let i=0;i<24;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t26-harpune.png'});await p.evaluate(()=>{ASTRO.mouse.l=false;});}
 const rest=await p.evaluate(()=>{const G=ASTRO,st=G.state,w=G.wrecks.list.find(x=>x.type.id==='funksat');G.harpune.reset();let n=0,kernZuletzt=true;while(G.wrecks.list.includes(w)&&n<20){const s=G.wrecks.naechstesStueck(w,w.c);if(s.userData.kern&&w.stuecke.length-w.weg.size>1)kernZuletzt=false;G.wrecks.stueckAb(w,s);n++;}
  for(let i=0;i<60;i++){G.paused=false;G.step(0.05);}return {n,weg:!G.wrecks.list.includes(w),liste:st.wrecks.includes(w.id),riesen:st.stat.riesen,offen:st.wreckStuecke[w.id]===undefined,kernZuletzt};});
 check(rest.n===8&&rest.weg&&rest.liste&&rest.riesen===1&&rest.offen&&rest.kernZuletzt,'alle Stücke geborgen, der Kern zuletzt, Wrack erledigt '+JSON.stringify(rest));
 const klein=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>!x.type.riesig&&x.sec===2);const d=new T.Vector3(1,0.1,0.2).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+6);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  let txt='';const f0=G.ui.flash;G.ui.flash=(t,...a)=>{txt=t;return f0.call(G.ui,t,...a);};G.mouse.l=true;for(let i=0;i<10;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.mouse.l=false;for(let i=0;i<20;i++){G.paused=false;G.step(0.05);}G.ui.flash=f0;return {txt,hp:w.hp===w.max};});
 check(/zu klein für die Harpune/.test(klein.txt)&&klein.hp,'kleine Wracks: Harpune verweist auf den Laser '+JSON.stringify(klein));
 // Reparaturgerät (Station und Wrack) und Strahlungsschild
 const rep=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb,m=await import('./js/station.js');const out=m.AIRLOCK_AUS.clone();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,2);G.player.vel.set(0,0,0);G.player.yaw=Math.atan2(out.x,out.z);G.player.pitch=0.25;
  G.tools.select('rep');b.z=0.5;G.mouse.l=true;for(let i=0;i<20;i++)G.step(0.1);G.mouse.l=false;G.ui.hud(1);return {inside:G.inside,z:b.z,tool:G.tools.cur,hot:[...document.querySelectorAll('#hotbar .slot')].map(s=>s.dataset.t).join(',')};});
 check(!rep.inside&&rep.tool==='rep'&&rep.z>0.53&&/rep/.test(rep.hot),'Reparaturgerät repariert die Station von außen '+JSON.stringify(rep));
 const wr=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');G.tools.select('rep');const w=G.wrecks.list.find(x=>x.sec===0);if(!w)return null;
  const d=new T.Vector3(1,0.2,0.3).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+6);G.player.vel.set(0,0,0);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  G.mouse.l=true;for(let i=0;i<120&&!w.repariert;i++)G.step(0.1);G.mouse.l=false;return {rep:w.repariert,liste:(st.wreckRep||[]).includes(w.id),id:w.id};});
 check(wr&&wr.rep&&wr.liste,'Wrack repariert und gemerkt '+JSON.stringify(wr));
 const sch=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;const n0=G.station.schildPlatten;b.mod.schild=3;G.step(0.1);const n3=G.station.schildPlatten,ringTeile=G.station.ringMod.children.length;G.ui.t=1;G.ui.hud(1);return {n0,n3,ringTeile};});
 check(sch.n3-sch.n0>=70&&sch.ringTeile===2,'Strahlungsschild: Platten am Wohnring drehen mit '+JSON.stringify(sch));
 // Läden: Werner und Kowalski verkaufen weiter alles für den Kern
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const laden=await p.evaluate(()=>{const G=ASTRO,T=(v,t)=>{G.openVendor(v);G.ui.tab=t;G.ui.renderShop();const x=document.getElementById('s-main').innerText;G.shopOpen=false;document.getElementById('shop').hidden=true;return x;};const k=T('kowalski','ausbau'),w=T('werner','werkzeuge'),a=T('werner','ausruestung'),d=T('werner','automatik');G.openVendor('kowalski');const tabs=[...document.querySelectorAll('#s-tabs [data-tab]')].map(b=>b.dataset.tab);G.shopOpen=false;document.getElementById('shop').hidden=true;
  return {schild:/Strahlungsschild/.test(k),ofen:/Schmelzofen/.test(k),antrieb:/Antrieb \(Ionen/.test(k),harp:/Harpune/.test(w),bohr:/Bohrer/.test(w),strahl:/Strahlenschutz/.test(a),schuerf:/Schürfdrohne/.test(d),tabs};});
 check(laden.schild&&laden.ofen&&!laden.antrieb&&laden.harp&&laden.bohr&&laden.strahl&&laden.schuerf&&!laden.tabs.includes('reise'),'Läden: Schild, Schmelzofen, Harpune, Bohrer, Schürfdrohne; kein Antrieb, keine Reisekarte, Strahlenschutz fürs äußere Asteroidenfeld '+JSON.stringify(laden));
 await ende();})().catch(e=>{console.log('FEHLER',e);process.exit(1);});
