// Teil 2, Schritt T2-6: GEO-Friedhof – Funksatelliten mit der Harpune, Strahlung, Strahlungsschild – node Astro/tests/tgeo.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 const nachLaden=async()=>{await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;ASTRO.player.locked=true;ASTRO.paused=false;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});};
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=3000000;G.step(0.5);
  const b=st.betrieb;b.mod={antrieb:2,solar:2};b.metT=1e9;st.up.harp=1;st.up.rep=1;st.up.laser=1;st.gebieteSauber=['polar'];G.ui.hotbar();G.step(0.2);G.save();});
 // Reisekarte: GEO-Friedhof frei
 const karte=await p.evaluate(()=>{const G=ASTRO;G.inside=true;const b=G.state.betrieb;return null;});
 // Ankunft direkt auslösen (die Reise selbst prüft treise.cjs)
 await p.evaluate(()=>ASTRO.ankunft('geo'));
 await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});
 const dlg=await p.evaluate(()=>{const d=document.getElementById('dialog'),t=d.innerText,b=d.querySelector('[data-act="ok"]');b&&b.click();return {t:t.slice(0,160),zu:d.hidden};});
 check(/GEO-Friedhof/.test(dlg.t)&&dlg.zu,'Ankunftsmeldung GEO-Friedhof '+JSON.stringify(dlg));
 await W(600); await nachLaden();
 const geo=await p.evaluate(async()=>{const G=ASTRO,D=await import('./js/data.js');return {gebiet:G.state.gebiet,sek:D.SECTORS.length,id:D.SECTORS[0].id,welt:G.world.sectors.length,blech:D.KINDS[1].name+':'+D.KINDS[1].value,panel:D.KINDS[3].name,erde:+G.gfx.earth.scale.x.toFixed(2),erdeY:Math.round(G.gfx.earth.position.y),inside:G.inside};});
 check(geo.gebiet==='geo'&&geo.sek===5&&geo.id==='friedhofstor'&&geo.welt===5&&geo.blech==='Titanplatte:8'&&geo.panel==='Treibstoffzelle','GEO-Friedhof: 5 Sektoren, Titanplatten × 4 '+JSON.stringify(geo));
 check(geo.erde<0.5&&geo.erdeY<-15000,'Erde klein und weit weg '+JSON.stringify({s:geo.erde,y:geo.erdeY}));
 // raus
 await p.evaluate(()=>{const G=ASTRO;if(G.inside)G.exitStation();});await W(1500);await p.evaluate(()=>{ASTRO.paused=false;ASTRO.step(0.5);});
 // Strahlung am Anzug
 const str=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];G.player.pos.copy(s.center).add(new G.player.pos.constructor(0,0,s.def.r+20));G.player.vel.set(0,0,0);st.dosis=0;st.up.strahl=0;
  for(let i=0;i<60;i++){G.paused=false;G.step(1);G.player.vel.set(0,0,0);}const ohne=st.dosis;G.ui.t=1;G.ui.hud(1);const box=document.getElementById('h-strahlbox'),txt=box.innerText;
  st.dosis=0;st.up.strahl=3;for(let i=0;i<60;i++){G.paused=false;G.step(1);G.player.vel.set(0,0,0);}const mit=st.dosis;return {ohne,mit,sicht:!box.hidden,txt,inside:G.inside};});
 check(!str.inside&&Math.abs(str.ohne-0.1)<0.01&&str.mit<0.007&&str.sicht&&/strahlung/i.test(str.txt),'Strahlung: 10 % je Minute ohne Schutz, 95 % Schutz bremst '+JSON.stringify(str));
 const not=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.up.strahl=0;st.dosis=0.9995;const n0=st.stat.notruf||0;for(let i=0;i<10;i++){G.paused=false;G.step(0.1);}return {n:(st.stat.notruf||0)-n0};});
 await p.waitForFunction(()=>ASTRO.inside,null,{timeout:20000}).catch(()=>{});
 const not2=await p.evaluate(()=>({inside:ASTRO.inside,dosis:ASTRO.state.dosis}));
 check(not.n===1&&not2.inside&&not2.dosis===0,'Dosis voll → Notruf holt Astro rein '+JSON.stringify([not,not2]));
 await p.evaluate(()=>{ASTRO.exitStation();});await W(1500);await p.evaluate(()=>{ASTRO.paused=false;ASTRO.step(0.3);ASTRO.state.up.strahl=3;});
 // Funksatellit und Harpune
 const ws=await p.evaluate(()=>{const G=ASTRO;G.world.sectors[0].build();G.wrecks.ensure();const r=G.wrecks.list.filter(w=>w.type.riesig&&w.sec===0);const w=r[0];return {riesen:r.length,alle:G.wrecks.list.filter(x=>x.sec===0).length,stuecke:w&&w.stuecke.length,radius:w&&+w.r.toFixed(1)};});
 check(ws.riesen===1&&ws.alle===4&&ws.stuecke===9,'Sektor 1: ein riesiger Funksatellit aus 9 Stücken '+JSON.stringify(ws));
 const harp=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>x.type.riesig&&x.sec===0);
  const d=new T.Vector3(0.3,0.25,1).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+8);G.player.vel.set(0,0,0);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  G.tools.select('harp');const c0=st.credits;G.mouse.l=true;let fest=false,maxS=0;for(let i=0;i<120;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);if(G.harpune.fest)fest=true;maxS=Math.max(maxS,G.harpune.spannung);if(w.weg.size)break;}
  G.ui.t=1;G.ui.hud(1);const bar=document.getElementById('wreckbar').innerText;G.mouse.l=false;for(let i=0;i<50;i++){G.paused=false;G.step(0.05);}
  return {tool:G.tools.cur,fest,maxS:+maxS.toFixed(2),weg:w.weg.size,gemerkt:(st.wreckStuecke[w.id]||[]).length,plus:st.credits-c0,stuecke:st.stat.stuecke,zustand:G.harpune.zustand,bar};});
 check(harp.tool==='harp'&&harp.fest&&harp.weg===1&&harp.gemerkt===1&&harp.stuecke===1,'Harpune sitzt, Ziehen reißt ein Stück ab '+JSON.stringify(harp));
 check(harp.plus>1000&&harp.zustand==='bereit','Stück fliegt heran und wird bezahlt, Harpune wieder bereit '+JSON.stringify({plus:harp.plus,z:harp.zustand}));
 const laser=await p.evaluate(()=>{const G=ASTRO,w=G.wrecks.list.find(x=>x.type.riesig&&x.sec===0);const h0=w.hp;G.wrecks.damage(w,1000);return {abzug:h0-w.hp};});
 check(Math.abs(laser.abzug-50)<1e-6,'Laser und Ladungen machen dem Riesen nur 5 % '+JSON.stringify(laser));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.mouse.l=true;for(let i=0;i<14;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}for(let i=0;i<24;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t26-harpune.png'});await p.evaluate(()=>{ASTRO.mouse.l=false;});}
 const rest=await p.evaluate(()=>{const G=ASTRO,st=G.state,w=G.wrecks.list.find(x=>x.type.riesig&&x.sec===0);G.harpune.reset();let n=0,kernZuletzt=true;while(G.wrecks.list.includes(w)&&n<20){const s=G.wrecks.naechstesStueck(w,w.c);if(s.userData.kern&&w.stuecke.length-w.weg.size>1)kernZuletzt=false;G.wrecks.stueckAb(w,s);n++;}
  for(let i=0;i<60;i++){G.paused=false;G.step(0.05);}return {n,weg:!G.wrecks.list.includes(w),liste:st.wrecks.includes(w.id),riesen:st.stat.riesen,offen:st.wreckStuecke[w.id]===undefined,kernZuletzt};});
 check(rest.n===8&&rest.weg&&rest.liste&&rest.riesen===1&&rest.offen&&rest.kernZuletzt,'alle Stücke geborgen, der Kern zuletzt, Wrack erledigt '+JSON.stringify(rest));
 const klein=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const w=G.wrecks.list.find(x=>!x.type.riesig&&x.sec===0);const d=new T.Vector3(1,0.1,0.2).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+6);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  let txt='';const f0=G.ui.flash;G.ui.flash=(t,...a)=>{txt=t;return f0.call(G.ui,t,...a);};G.mouse.l=true;for(let i=0;i<10;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.mouse.l=false;for(let i=0;i<20;i++){G.paused=false;G.step(0.05);}G.ui.flash=f0;return {txt,hp:w.hp===w.max};});
 check(/zu klein für die Harpune/.test(klein.txt)&&klein.hp,'kleine Wracks: Harpune verweist auf den Laser '+JSON.stringify(klein));
 // Strahlungsschild außen
 const sch=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;const n0=G.station.schildPlatten;b.mod.schild=3;G.step(0.1);const n3=G.station.schildPlatten,ringTeile=G.station.ringMod.children.length;G.ui.t=1;G.ui.hud(1);return {n0,n3,ringTeile,hud:document.getElementById('h-station').innerText};});
 check(sch.n3-sch.n0>=70&&sch.ringTeile===2&&/Schild hält alles ab/.test(sch.hud),'Strahlungsschild: Platten am Wohnring (drehen mit), Anzeige '+JSON.stringify(sch));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');G.player.pos.set(95,40,60);const to=new T.Vector3(0,0,-10).sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);for(let i=0;i<4;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t26-schild.png'});
  await p.evaluate(async()=>{const G=ASTRO,s=G.world.sectors[1];s.build();G.wrecks.ensure();const w=G.wrecks.list.find(x=>x.type.riesig&&x.sec===1)||G.wrecks.list.find(x=>x.type.riesig);const T=await import('./three.module.min.js');const d=new T.Vector3(-0.4,-0.55,1).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r*2.2);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z)+0.25;G.player.pitch=Math.asin(to.y)-0.18;G.tools.select('net');for(let i=0;i<4;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t26-funksat.png'});}
 // Reisekarte im GEO-Friedhof
 const rk=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);return null;});
 await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const karte2=await p.evaluate(()=>{const G=ASTRO;G.openVendor('kowalski');G.ui.tab='reise';G.ui.renderShop();const m=document.getElementById('s-main');const hier=m.querySelector('.bt-gebiet.hier');return {hier:hier&&hier.innerText.slice(0,60),knoepfe:[...m.querySelectorAll('[data-reise]')].map(b=>b.dataset.reise+':'+(b.disabled?'zu':'frei'))};});
 check(/GEO-Friedhof/.test(karte2.hier||'')&&karte2.knoepfe.includes('polar:frei')&&karte2.knoepfe.includes('orbit1:frei'),'Reisekarte: hier GEO-Friedhof, zurück möglich '+JSON.stringify(karte2));
 const aus=await p.evaluate(()=>{const G=ASTRO;G.ui.tab='ausbau';G.ui.renderShop();return document.getElementById('s-main').innerText;});
 check(/Strahlungsschild/.test(aus)&&/100 % Schutz/.test(aus),'Ausbau: Strahlungsschild');
 const werk=await p.evaluate(()=>{const G=ASTRO;G.shopOpen=false;document.getElementById('shop').hidden=true;G.openVendor('werner');G.ui.tab='werkzeuge';G.ui.renderShop();const a=document.getElementById('s-main').innerText;G.ui.tab='ausruestung';G.ui.renderShop();const b=document.getElementById('s-main').innerText;return {harp:/Harpune/.test(a),strahl:/Strahlenschutz/.test(b)};});
 check(werk.harp&&werk.strahl,'Werner verkauft Harpune und Strahlenschutz '+JSON.stringify(werk));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.ui.tab='werkzeuge';G.ui.renderShop();});await p.screenshot({path:'/home/claude/t/zst/t26-werner.png'});}
 await ende();})();
