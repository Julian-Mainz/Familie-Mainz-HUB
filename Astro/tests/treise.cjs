// Teil 2, Schritt T2-4: Reise in die Polarbahn und zurück, Erdschatten, Reparaturgerät – node Astro/tests/treise.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende,shot}=await start(Q);
 const nachLaden=async()=>{await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;ASTRO.player.locked=true;ASTRO.paused=false;document.querySelectorAll('#pause,#clicktip,#radio,#dialog').forEach(e=>e.hidden=true);});};
 const rein=async()=>{await p.evaluate(async()=>{const m=await import('./js/station.js');ASTRO.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));};
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=2000000;G.step(0.5);
  const b=st.betrieb;b.mod={antrieb:1,solar:2};st.up.rep=2;const s0=G.world.sectors[0];s0.build();for(let i=0;i<50;i++)s0.take(i);G.ui.hotbar();G.step(0.2);G.save();});
 const vor=await p.evaluate(()=>({sec0:ASTRO.state.sec[0].done,n:ASTRO.world.sectors.length}));
 await rein();
 // Reisekarte
 const karte=await p.evaluate(()=>{const G=ASTRO;G.openVendor('kowalski');G.ui.tab='reise';G.ui.renderShop();const m=document.getElementById('s-main');return {karten:m.querySelectorAll('.bt-gebiet').length,knoepfe:[...m.querySelectorAll('[data-reise]')].map(b=>b.dataset.reise+':'+(b.disabled?'zu':'frei')),txt:m.innerText};});
 check(karte.karten===5&&karte.knoepfe.includes('polar:frei')&&!karte.knoepfe.includes('geo:frei')&&/Polarbahn/.test(karte.txt)&&!/kommt später/.test(karte.txt)&&karte.knoepfe.includes('mond:zu'),'Reisekarte mit 5 Gebieten, alle angelegt '+JSON.stringify(karte.knoepfe));
 if(SHOTS){await p.evaluate(()=>{document.getElementById('s-main').scrollTop=0;});await p.screenshot({path:'/home/claude/t/zst/t24-reisekarte.png'});}
 const los=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb,t0=b.t;document.querySelector('[data-reise="polar"]').click();return {reise:b.reise&&b.reise.ziel,kosten:t0-b.t};});
 check(los.reise==='polar'&&los.kosten===8,'Reise gestartet, 8 t Treibstoff '+JSON.stringify(los));
 const zu=await p.evaluate(()=>{const G=ASTRO;G.shopOpen=false;document.getElementById('shop').hidden=true;G.paused=false;G.interior.platz(...G.interior.ausVorlage(0,3));G.interior.startExit();return G.interior.airlock.state;});
 check(zu==='idle','Schleuse bleibt während der Reise zu');
 const halb=await p.evaluate(()=>{const G=ASTRO;for(let i=0;i<100;i++)G.step(1);G.ui.t=1;G.ui.hud(1);return {hud:document.getElementById('h-station').innerText,t:Math.round(G.state.betrieb.reise.t)};});
 check(/Reise nach Polarbahn · 1:/.test(halb.hud),'Anzeige: Reise läuft '+JSON.stringify(halb));
 if(SHOTS)await p.screenshot({path:'/home/claude/t/zst/t24-unterwegs.png'});
 await p.evaluate(()=>{window.__keinNeuladen=1;const G=ASTRO;for(let i=0;i<82;i++)G.step(1);});
 const ohne=await p.evaluate(()=>({merker:window.__keinNeuladen===1,blitz:document.body.classList.contains('ankunft-blitz')}));
 check(ohne.merker&&ohne.blitz,'Ankunft ohne Neuladen (T3-1): Seite bleibt, kurzer Blitz '+JSON.stringify(ohne));
 const dlg=await p.evaluate(()=>{const d=document.getElementById('dialog'),b=d.querySelector('[data-act="ok"]');const offen=!d.hidden;b&&b.click();return {offen,knopf:!!b,zu:d.hidden};});
 check(dlg.offen&&dlg.knopf&&dlg.zu,'Ankunftsmeldung hat einen Weiter-Knopf und schließt sich '+JSON.stringify(dlg));
 await W(600); await nachLaden();
 const pol=await p.evaluate(async()=>{const G=ASTRO,D=await import('./js/data.js');return {gebiet:G.state.gebiet,sek:D.SECTORS.length,id:D.SECTORS[0].id,welt:G.world.sectors.length,schraube:D.KINDS[0].value,inside:G.inside,reise:G.state.betrieb.reise,sec0:G.state.sec[0].done,eingepackt:G.state.gebiete.orbit1&&G.state.gebiete.orbit1.sec[0].done};});
 check(pol.gebiet==='polar'&&pol.sek===5&&pol.id==='polar-tor'&&pol.welt===5&&pol.schraube===2&&pol.reise===null&&pol.sec0===0&&pol.eingepackt===vor.sec0,'Ankunft in der Polarbahn: 5 Sektoren, Schrott × 2, Orbit 1 eingepackt '+JSON.stringify(pol));
 // Erdschatten
 const sch=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;b.uhr=100;G.step(0.1);const hell=G.gfx.sun.intensity;b.uhr=400;G.step(0.1);G.ui.t=1;G.ui.hud(1);return {hell,dunkel:G.gfx.sun.intensity,hud:document.getElementById('h-station').innerText};});
 check(sch.dunkel<sch.hell*0.3&&/Erdschatten – Sonne in/.test(sch.hud),'Erdschatten: Sonne dunkel, Anzeige '+JSON.stringify({h:sch.hell,d:sch.dunkel}));
 // raus: Reparaturgerät an der Station
 await p.evaluate(()=>{const G=ASTRO;G.state.betrieb.uhr=60;G.exitStation();});await W(1500);await p.evaluate(()=>ASTRO.step(0.5));
 const rep=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb,m=await import('./js/station.js');const out=m.AIRLOCK.clone().setY(0).normalize();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,6);G.player.vel.set(0,0,0);G.player.yaw=Math.atan2(out.x,out.z);G.player.pitch=0;
  G.tools.select('rep');b.z=0.5;G.mouse.l=true;for(let i=0;i<20;i++)G.step(0.1);G.mouse.l=false;G.ui.hud(1);return {inside:G.inside,z:b.z,tool:G.tools.cur,hot:[...document.querySelectorAll('#hotbar .slot')].map(s=>s.dataset.t).join(',')};});
 check(!rep.inside&&rep.tool==='rep'&&rep.z>0.53&&/rep/.test(rep.hot),'Reparaturgerät repariert die Station von außen '+JSON.stringify(rep));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.mouse.l=true;G.step(0.1);G.step(0.1);G.gfx.render&&G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t24-reparatur.png'});await p.evaluate(()=>{ASTRO.mouse.l=false;});}
 // Wrack reparieren → Prämie × 1,5
 const wr=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');G.world.sectors[0].build();G.wrecks.ensure();const w=G.wrecks.list[0];if(!w)return null;const r0=w.reward;
  const d=new T.Vector3(1,0.2,0.3).normalize();G.player.pos.copy(w.c).addScaledVector(d,w.r+6);G.player.vel.set(0,0,0);const to=w.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);
  G.mouse.l=true;for(let i=0;i<120&&!w.repariert;i++)G.step(0.1);G.mouse.l=false;return {rep:w.repariert,liste:(st.wreckRep||[]).includes(w.id),id:w.id};});
 check(wr&&wr.rep&&wr.liste,'Wrack repariert und gemerkt '+JSON.stringify(wr));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.player.pitch=-0.75;G.player.yaw+=0.6;for(let i=0;i<3;i++)G.step(0.05);});await p.screenshot({path:'/home/claude/t/zst/t24-polar-himmel.png'});}
 // zurück nach Orbit 1
 await p.evaluate(()=>{ASTRO.paused=false;document.querySelectorAll('#pause,#clicktip').forEach(e=>e.hidden=true);});
 await rein();
 const back=await p.evaluate(()=>{const G=ASTRO;G.state.betrieb.t=20;G.openVendor('kowalski');G.ui.tab='reise';G.ui.renderShop();const k=document.querySelector('[data-reise="orbit1"]');const frei=k&&!k.disabled;k&&k.click();G.shopOpen=false;document.getElementById('shop').hidden=true;G.paused=false;return {frei,reise:G.state.betrieb.reise&&G.state.betrieb.reise.ziel};});
 check(back.frei&&back.reise==='orbit1','Rückreise gestartet '+JSON.stringify(back));
 check(back.frei&&back.reise==='orbit1','Rückreise gestartet '+JSON.stringify(back));
 await p.evaluate(()=>{const G=ASTRO;G.paused=false;for(let i=0;i<182;i++){G.paused=false;G.step(1);}});
 check(await p.evaluate(()=>window.__keinNeuladen===1),'auch die Rückreise ohne Neuladen');
 await nachLaden();
 const o1=await p.evaluate(async()=>{const G=ASTRO,D=await import('./js/data.js');return {gebiet:G.state.gebiet,sek:D.SECTORS.length,welt:G.world.sectors.length,sec0:G.state.sec[0].done,schraube:D.KINDS[0].value,polar:G.state.gebiete.polar&&G.state.gebiete.polar.wreckRep.length};});
 check(o1.gebiet==='orbit1'&&o1.sek===8&&o1.welt===8&&o1.sec0===vor.sec0&&o1.schraube===1&&o1.polar===1,'zurück in Orbit 1: alter Stand, Polarbahn gemerkt '+JSON.stringify(o1));
 // mehrmals hin und her: nichts bleibt in der Szene liegen
 const hin=await p.evaluate(()=>{const G=ASTRO,zaehl=()=>G.scene.children.length;for(let i=0;i<4;i++)G.step(0.1);const n0=zaehl(),w0=G.wrecks.list.length;
  for(let k=0;k<3;k++){G.ankunft('polar');G.dialogOpen=false;G.paused=false;for(let i=0;i<4;i++)G.step(0.1);G.ankunft('orbit1');G.dialogOpen=false;G.paused=false;for(let i=0;i<4;i++)G.step(0.1);}
  return {n0,n1:zaehl(),w0,w1:G.wrecks.list.length,gebiet:G.state.gebiet,welt:G.world.sectors.length};});
 check(hin.gebiet==='orbit1'&&hin.welt===8&&Math.abs(hin.n1-hin.n0)<=2&&hin.w1===hin.w0,'dreimal hin und zurück: Szene bleibt gleich groß '+JSON.stringify(hin));
 await ende();})();
