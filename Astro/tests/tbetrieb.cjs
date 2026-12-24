// Teil 2, Schritt T2-1: Stationsbetrieb im Spiel – node Astro/tests/tbetrieb.cjs low [shots]
const {start}=require('./kopf.cjs');const W=ms=>new Promise(r=>setTimeout(r,ms));const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,ende,shot,walk}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.credits=500000;Object.assign(st.up,{drones:30,dgreif:5,dscout:3,bag:3});G.drones.sync();});
 // vor dem ersten Schiff: keine Anzeige, kein Reiter
 const vor=await p.evaluate(()=>{const G=ASTRO;G.step(2);G.ui.t=1;G.ui.hud(1);return {box:document.getElementById('h-station').hidden,betrieb:G.state.betrieb,tabs:G.ui.tabs.call(Object.assign(Object.create(G.ui),{vendor:{tabs:['sektoren','station','betrieb']}})).map(t=>t[0])};});
 check(vor.box&&vor.betrieb===null&&!vor.tabs.includes('betrieb'),'vor dem ersten Schiff keine Stationsanzeige '+JSON.stringify(vor.tabs));
 // erstes eigenes Schiff → der Stationsbetrieb beginnt
 const an=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.ships=['k1'];st.shipSel='k1';G.step(0.5);G.ui.t=1;G.ui.hud(1);const el=document.getElementById('h-station');return {box:!el.hidden,txt:el.textContent,b:!!st.betrieb,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(an.box&&an.b&&/Energie/.test(an.txt)&&/Zustand/.test(an.txt)&&an.feed.some(t=>/Station wird jetzt betrieben/.test(t)),'Mit dem ersten Schiff startet der Stationsbetrieb, Stationsanzeige sichtbar '+JSON.stringify(an.feed));
 // Spielstand v8 mit Betrieb
 const sv=await p.evaluate(()=>{ASTRO.save();const o=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));return {v:o.v,b:!!o.betrieb,bew:Object.keys(o.betrieb.bew).length};});
 check(sv.v===10&&sv.b&&sv.bew===16,'Spielstand Version 10 mit Stationsbetrieb '+JSON.stringify(sv));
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
 const rec=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/daten/betrieb.js');m.schalte(st,'recycler');return null;});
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

 // ===== T2-2: Lieferung mit dem Versorgungsfrachter =====
 await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.ab=[];b.an={};b.e=600;b.n=300;b.w=1000;b.t=20;b.z=1;b.warn={};st.up.drones=5;st.up.dgreif=0;st.up.dscout=0;st.credits=200000;document.querySelectorAll('#feed div').forEach(d=>d.remove());});
 const best=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.openVendor('kowalski');G.ui.tab='betrieb';G.ui.korb={};G.ui.renderShop();const q=s=>document.querySelector(s);
  q('[data-korb="nahrung:1"]').click();q('[data-korb="nahrung:1"]').click();q('[data-korb="wasser:1"]').click();q('[data-korb="ersatzteile:1"]').click();
  const txt=document.getElementById('s-main').innerText,c0=st.credits;q('[data-bestellen]').click();return {preis:c0-st.credits,flug:st.betrieb.flug&&st.betrieb.flug.phase,n:st.betrieb.flug&&st.betrieb.flug.n,korb:JSON.stringify(G.ui.korb),hatFracht:/Pelikan/.test(txt)};});
 check(best.flug==='anflug'&&best.n===4&&best.preis===500+2*1600+1200+3200&&best.korb==='{}'&&best.hatFracht,'Bestellung über die Leitstelle '+JSON.stringify(best));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.ui.renderShop();const m=document.getElementById('s-main'),h=[...m.querySelectorAll('h3')].find(h=>/Lieferungen/.test(h.textContent));m.scrollTop=h?h.offsetTop-10:0;});await p.screenshot({path:'/home/claude/t/zst/t2-lieferung.png'});}
 await p.evaluate(()=>{ASTRO.shopOpen=false;document.getElementById('shop').hidden=true;ASTRO.paused=false;});
 const anf=await p.evaluate(async()=>{const G=ASTRO,b=G.state.betrieb,m=await import('./js/station.js');for(let i=0;i<125;i++)G.step(1);G.ui.t=1;G.ui.hud(1);const fern=G.frachter.lage();
  return {vis:!!fern,abst:fern?Math.round(fern.distanceTo(m.FRACHT_DOCK)):-1,t:Math.round(b.flug.t),hud:document.getElementById('h-station').innerText};});
 check(anf.vis&&anf.abst>100&&/Frachter kommt in 0:5/.test(anf.hud),'Frachter im Anflug sichtbar, Anzeige zählt runter '+JSON.stringify(anf));
 const dock=await p.evaluate(async()=>{const G=ASTRO,b=G.state.betrieb,m=await import('./js/station.js');for(let i=0;i<60;i++)G.step(1);const pos=G.frachter.lage();return {phase:b.flug.phase,abst:pos?Math.round(Math.hypot(pos.x-m.FRACHT_DOCK.x,pos.z-m.FRACHT_DOCK.z)):-1,tief:pos?+(m.FRACHT_DOCK.y-pos.y).toFixed(2):-1,strahl:G.frachter.strahlen.some(s=>s.visible),aussen:G.frachter.aussen.visible};});
 check(dock.phase==='angedockt'&&dock.abst>=0&&dock.abst<1&&dock.tief>3&&dock.tief<3.2&&!dock.strahl&&dock.aussen,'Frachter steht auf Pad B1 (Landebeine am Boden, Strahl aus) '+JSON.stringify(dock));
 if(SHOTS){await p.evaluate(async()=>{const THREE=await import('./three.module.min.js');const G=ASTRO,F=G.frachter,P=F.aussen.position,cam=new THREE.PerspectiveCamera(50,960/540,0.5,20000);
   cam.position.copy(P).addScaledVector(F.out,60).add(new THREE.Vector3(0,22,0)).addScaledVector(new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),F.out),-55);cam.lookAt(P.clone().addScaledVector(F.out,-30));
   document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.renderer.render(G.scene,cam);});
  await p.screenshot({path:'/home/claude/t/zst/t2-frachter-aussen.png'});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));}
 const ent=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;for(let i=0;i<26;i++)G.step(1);return {phase:b.flug&&b.flug.phase,lager:{...b.lager},kisten:G.frachter.kisten.children.length,feed:[...document.querySelectorAll('#feed div')].map(d=>d.textContent)};});
 check(ent.phase==='abflug'&&ent.lager.nahrung===2&&ent.lager.wasser===1&&ent.lager.ersatzteile===1&&ent.kisten===4,'4 Kisten stehen im Frachtlager '+JSON.stringify(ent));
 const robo=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;for(let i=0;i<22;i++)G.step(1);b.n=150;for(let i=0;i<4;i++)G.step(1);return {flug:b.flug,n:Math.round(b.n),lager:b.lager.nahrung,kisten:G.frachter.kisten.children.length};});
 check(robo.flug===null&&robo.n>=240&&robo.lager===1&&robo.kisten===3,'Frachter weg, Fracht-Roboter nimmt eine Kiste Nahrung '+JSON.stringify(robo));
 const sv2=await p.evaluate(()=>{ASTRO.save();const o=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));return o.betrieb.lager;});
 check(sv2.nahrung===1&&sv2.wasser===1&&sv2.ersatzteile===1,'Frachtlager im Spielstand '+JSON.stringify(sv2));
 // Innen: Kisten im Frachtlager (Betriebsdeck)
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const inn=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;b.lager.filter=2;b.lager.treibstoff=3;b.lager.wasser=4;b.flug={teile:{nahrung:0,wasser:0,treibstoff:0,filter:0,ersatzteile:0},phase:'angedockt',t:20,n:2};G.step(0.1);
  return {inside:G.inside,kisten:G.frachter.kisten.children.length,frachter:G.frachter.aussen.visible};});
 const halt=await walk(8.2,298,0,['KeyW'],2.5,3);inn.halt=halt[2];inn.y=await p.evaluate(()=>ASTRO.frachter.kisten.children[0].getWorldPosition(ASTRO.camera.position.clone()).y.toFixed(1));
 check(inn.inside&&inn.kisten===11&&inn.frachter&&inn.y==='-20.7'&&inn.halt>294.2&&inn.halt<295.8,'innen: 11 Kisten im Frachtlager (mit Kollision), Frachter angedockt '+JSON.stringify(inn));
 if(SHOTS){await shot('t2-frachtlager',62,-34,-0.75,0.08);await shot('t2-frachter-innen',58,-30,-1.45,0.12);}

 // ===== T2-3: Station ausbauen =====
 const aus2=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.credits=300000;G.openVendor('kowalski');G.ui.tab='ausbau';G.ui.renderShop();const m=document.getElementById('s-main');const karten=m.querySelectorAll('.bt-modul').length;
  const c0=st.credits;m.querySelector('[data-modul="hydro"]').click();m.querySelector('[data-modul="hydro"]').click();m.querySelector('[data-modul="batterie"]').click();document.getElementById('s-main').querySelector('[data-modul="reaktor"]').click();
  const tabs=[...document.querySelectorAll('#s-tabs button')].map(b=>b.textContent);return {karten,tabs,mod:{...st.betrieb.mod},bezahlt:c0-st.credits};});
 check(aus2.karten===10&&aus2.tabs.some(t=>/Station ausbauen/.test(t))&&aus2.mod.hydro===2&&aus2.mod.batterie===1&&aus2.mod.reaktor===1&&aus2.bezahlt===12000+30000+10000+60000,'Station ausbauen bei Kowalski '+JSON.stringify(aus2));
 if(SHOTS){await p.evaluate(()=>{document.getElementById('s-main').scrollTop=0;});await p.screenshot({path:'/home/claude/t/zst/t2-ausbau.png'});}
 const sicht=await p.evaluate(()=>{const G=ASTRO,I=G.interior;G.shopOpen=false;document.getElementById('shop').hidden=true;G.paused=false;G.step(0.2);
  const an=I.modulTeile.filter(m=>m.obj.visible).map(m=>m.e.modul+m.e.ab);const aussen=G.station.modGruppe.children.length;return {an,aussen,raeume:Object.keys((G.interior.G&&1)?{}:{}).length};});
 check(sicht.an.filter(x=>/^hydro/.test(x)).length===6&&sicht.an.includes('reaktor1')&&!sicht.an.includes('reaktor2')&&sicht.an.includes('batterie1')&&sicht.aussen>20,'Module innen und außen sichtbar '+JSON.stringify(sicht));
 const koll=await walk(-23,-3.5,0,['KeyW'],2.5);check(koll[2]>-6.6,'man läuft nicht durch das Pflanzregal '+JSON.stringify(koll));
 await ende();})();
