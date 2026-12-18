// Teil 2, Schritt T2-1: Stationsbetrieb im Spiel – node Astro/tests/tbetrieb.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,ende,shot}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.credits=500000;Object.assign(st.up,{drones:30,dgreif:5,dscout:3,bag:3});G.drones.sync();});
 // vor Teil 2: keine Anzeige, kein Reiter
 const vor=await p.evaluate(()=>{const G=ASTRO;G.step(2);G.ui.t=1;G.ui.hud(1);return {box:document.getElementById('h-station').hidden,betrieb:G.state.betrieb,tabs:G.ui.tabs.call(Object.assign(Object.create(G.ui),{vendor:{tabs:['sektoren','station','betrieb']}})).map(t=>t[0])};});
 check(vor.box&&vor.betrieb===null&&!vor.tabs.includes('betrieb'),'vor Teil 2 keine Stationsanzeige '+JSON.stringify(vor.tabs));
 // Orbit sauber → Teil 2 beginnt
 const an=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.finished=true;G.step(0.5);G.ui.t=1;G.ui.hud(1);const el=document.getElementById('h-station');return {box:!el.hidden,txt:el.innerText,b:!!st.betrieb,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(an.box&&an.b&&/Energie/.test(an.txt)&&/Zustand/.test(an.txt)&&an.feed.some(t=>/Teil 2/.test(t)),'Teil 2 startet, Stationsanzeige sichtbar '+JSON.stringify(an.feed));
 // Spielstand v8 mit Betrieb
 const sv=await p.evaluate(()=>{ASTRO.save();const o=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));return {v:o.v,b:!!o.betrieb,bew:Object.keys(o.betrieb.bew).length};});
 check(sv.v===8&&sv.b&&sv.bew===8,'Spielstand Version 8 mit Stationsbetrieb '+JSON.stringify(sv));
 // Leitstelle: Reiter Stationsbetrieb
 const tab=await p.evaluate(()=>{const G=ASTRO;G.openVendor('kowalski');G.ui.tab='betrieb';G.ui.renderShop();const m=document.getElementById('s-main');return {tabs:[...document.querySelectorAll('#s-tabs button')].map(b=>b.textContent),txt:m.innerText,knoepfe:m.querySelectorAll('[data-liefer]').length,schalter:m.querySelectorAll('[data-schalt]').length};});
 check(tab.tabs.some(t=>/Stationsbetrieb/.test(t))&&/Mira Sander/.test(tab.txt)&&/Lebenserhaltung/.test(tab.txt)&&tab.knoepfe===5&&tab.schalter===4,'Leitstelle zeigt Strom, Vorräte, Bewohner '+JSON.stringify({k:tab.knoepfe,s:tab.schalter}));
 if(SHOTS){await p.evaluate(()=>{document.getElementById('s-main').scrollTop=0;});await p.screenshot({path:'/home/claude/t/zst/t2-leitstelle.png'});
  await p.evaluate(()=>{document.getElementById('s-main').scrollTop=2000;});await p.screenshot({path:'/home/claude/t/zst/t2-bewohner.png'});}
 // Lieferung kaufen und Verbraucher schalten über die Knöpfe
 const kl=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.n=50;const c0=st.credits;document.querySelector('[data-liefer="nahrung"]').click();const n=b.n,c=c0-st.credits;
  document.querySelector('[data-schalt="laeden"]').click();const aus=!G.laeuft('laeden');document.querySelector('[data-schalt="laeden"]').click();return {n,c,aus,wieder:G.laeuft('laeden')};});
 check(kl.n===150&&kl.c===4000&&kl.aus&&kl.wieder,'Notlieferung und Schalter funktionieren '+JSON.stringify(kl));
 await p.evaluate(()=>{document.getElementById('s-close')?document.getElementById('s-close').click():0;ASTRO.shopOpen=false;document.getElementById('shop').hidden=true;ASTRO.paused=false;});
 // Speicher leer → Läden gehen aus, Laden lässt sich nicht öffnen
 const aus=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.e=0;G.step(12);const ab=[...b.ab];G.shopOpen=false;G.openVendor('werner');const offen=!document.getElementById('shop').hidden;
  G.ui.t=1;G.ui.hud(1);return {ab,offen,alarm:document.getElementById('h-station').classList.contains('alarm'),feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(aus.ab[0]==='laeden'&&!aus.offen&&aus.alarm&&aus.feed.some(t=>/Stromausfall/.test(t)),'Stromausfall: Läden zu, Werner geschlossen '+JSON.stringify(aus));
 // Recycler aus → keine Abgabe
 const rec=await p.evaluate(()=>{const G=ASTRO,st=G.state;import('./js/daten/betrieb.js').then(m=>m.schalte(st,'recycler'));return null;});
 const rec2=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.bag.n=10;st.bag.value=100;const c=st.credits;G.teleportBag();return {n:st.bag.n,dc:st.credits-c,lauf:G.laeuft('recycler')};});
 check(rec2.n===10&&rec2.dc===0&&!rec2.lauf,'Recycler ohne Strom: Rucksack bleibt voll '+JSON.stringify(rec2));
 const rec3=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/daten/betrieb.js');m.schalte(st,'recycler');const c=st.credits;G.teleportBag();return {n:st.bag.n,dc:st.credits-c};});
 check(rec3.n===0&&rec3.dc>0,'Recycler an: Abgabe geht wieder '+JSON.stringify(rec3));
 // Wasser leer → kein Sauerstoff an der Schleuse
 const o2=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.betrieb.w=0;const P=G.station.imLadefeld;G.station.imLadefeld=()=>true;st.o2=0.5;G.step(2);const a=st.o2;st.betrieb.w=500;G.step(2);const c=st.o2;G.station.imLadefeld=P;return {ohne:a,mit:c};});
 check(o2.ohne<0.5&&o2.mit>o2.ohne+0.05,'ohne Wasser kein Sauerstoff an der Schleuse '+JSON.stringify(o2));
 // Drohnen ohne Strom stehen
 const dr=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.an.drohnen=false;let z=0;const u=G.drones.update;G.drones.update=function(){z++;return u.apply(this,arguments);};G.step(1);const ohne=z;delete b.an.drohnen;b.ab=b.ab.filter(x=>x!=='drohnen');G.step(1);G.drones.update=u;return {ohne,mit:z-ohne};});
 check(dr.ohne===0&&dr.mit>0,'Drohnen ohne Strom stehen still '+JSON.stringify(dr));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;b.e=0;b.n=40;b.ab=['laeden','werkstatt'];b.warn={};G.step(0.2);});await shot('t2-hud',0,0,0,0).catch(()=>{});
  await p.evaluate(()=>{const G=ASTRO;G.ui.t=1;G.ui.hud(1);document.querySelectorAll('body > *').forEach(e=>e.style.visibility='');});await p.screenshot({path:'/home/claude/t/zst/t2-hud-draussen.png'});}
 await ende();})();
