// Selberbauen (Schritt 7): Werkstatt erreichen, Schiff aus Bauteilen bauen, bezahlen, ins Hangar, fliegen, saugen, landen, speichern, neu laden
// node Astro/tests/tbau.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{let {p,check,W,ende,near,shot,b}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.locked=true;G.paused=false;G.state.intro=true;G.state.credits=400000;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);G.player.pos.copy(m.AIRLOCK);});
 await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 // Werkstatt: Raum, Montageplatz, Terminal
 const raum=await p.evaluate(()=>{const G=ASTRO,I=G.interior;return {inside:G.inside,montage:!!I.montage,leer:I.montage&&I.montage.g.children.length};});
 check(raum.inside&&raum.montage&&raum.leer===1,'Werkstatt mit Montageplatz (noch leer) '+JSON.stringify(raum));
 const zone=await near(-2.5,-13.8);check(/Werkstatt/.test(zone||''),'Bau-Terminal in der Werkstatt: '+zone);
 await p.keyboard.press('KeyE');await W(300);
 const offen=await p.evaluate(()=>({offen:ASTRO.werkstatt.offen,sichtbar:!document.getElementById('werkstatt').hidden,teile:document.querySelectorAll('.ws-teil').length}));
 check(offen.offen&&offen.sichtbar&&offen.teile===12,'Taste E öffnet die Werkstatt mit 12 Bauteilen '+JSON.stringify(offen));
 // mit der Maus ein Teil setzen und wieder entfernen
 await p.evaluate(()=>{const W=ASTRO.werkstatt;W.art='rumpf';W.orbit.theta=0;W.orbit.phi=0.6;W.orbit.r=30;W.render(0.016);});
 await p.mouse.move(480,250);await p.mouse.down();await p.mouse.up();await W(50);
 const maus=await p.evaluate(()=>ASTRO.werkstatt.teile.slice());
 await p.mouse.move(480,250);await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});await W(50);
 const maus2=await p.evaluate(()=>ASTRO.werkstatt.teile.length);
 check(maus.length>=1&&maus[0][0]==='rumpf'&&maus2===maus.length-1,'Maus: Linksklick setzt einen Rumpfblock, Rechtsklick entfernt ihn '+JSON.stringify(maus));
 // Prüfung: ohne Cockpit nicht flugfähig, blockiertes Triebwerk wird erkannt
 const pr=await p.evaluate(()=>{const W=ASTRO.werkstatt;W.leeren();W.setzen(0,0,0,'rumpf');const a=document.getElementById('ws-pruef').innerText;W.vorlage('sammler');W.spiegel=false;W.setzen(-1,0,2,'rumpf');const b=document.getElementById('ws-pruef').innerText,dis=document.getElementById('ws-bauen').disabled;W.zurueck();return {a,b,dis,ok:document.getElementById('ws-pruef').innerText};});
 check(/Cockpit fehlt/.test(pr.a)&&/Hinter einem Triebwerk/.test(pr.b)&&pr.dis&&/Flugfähig/.test(pr.ok),'Prüfung: fehlendes Cockpit, verdecktes Triebwerk, sonst flugfähig '+JSON.stringify(pr));
 // Vorlage plus Solarflügel (gespiegelt) bauen und bezahlen
 const bau=await p.evaluate(async()=>{const G=ASTRO,W=G.werkstatt,B=await import('./js/daten/bauteile.js');W.spiegel=true;W.setzen(2,0,-1,'solar');const n=W.teile.length;const soll=B.umbauKosten([],W.teile).zahlen;const cr=G.state.credits;
  document.getElementById('ws-name').value='Kehrblitz';document.getElementById('ws-name').dispatchEvent(new Event('input',{bubbles:true}));const ok=W.bauen();
  return {ok,n,soll,bezahlt:cr-G.state.credits,ships:G.state.ships,name:G.state.bau&&G.state.bau.name,teile:G.state.bau&&G.state.bau.teile.length,montage:G.interior.montage.g.children[0].userData.eigen===true};});
 check(bau.ok&&bau.n===16&&bau.bezahlt===bau.soll&&bau.ships.includes('eigen')&&bau.name==='Kehrblitz'&&bau.teile===16&&bau.montage,'Schiff gebaut und bezahlt, steht auf dem Montageplatz '+JSON.stringify(bau));
 if(SHOTS){await p.evaluate(()=>{const W=ASTRO.werkstatt;W.orbit.theta=-2.3;W.orbit.phi=0.95;W.orbit.r=30;W.maus.set(0.25,-0.2);W.art='laser';W.katalog();W.panel();W.render(0.016);});await p.screenshot({path:'/home/claude/t/zst/s7-editor.png'});}
 // Umbau: zwei Teile weg gibt die Hälfte zurück
 const um=await p.evaluate(()=>{const G=ASTRO,W=G.werkstatt,cr=G.state.credits;W.entfernen(2,0,-1);W.bauen();return G.state.credits-cr;});
 check(um===6000,'Umbau: zwei Solarflügel abgebaut, die Hälfte zurück '+um);
 // ins Hangar, schließen, starten
 await p.evaluate(()=>{ASTRO.werkstatt.insHangar();ASTRO.werkstatt.schliessen();});
 const hg=await p.evaluate(()=>({sel:ASTRO.state.shipSel,at:ASTRO.state.shipAt,hs:ASTRO.interior.hangarShip.children.length,zu:document.getElementById('werkstatt').hidden}));
 check(hg.sel==='eigen'&&hg.at==='hangar'&&hg.hs===1&&hg.zu,'Eigenbau steht im Hangar '+JSON.stringify(hg));
 if(SHOTS){await shot('s7-montage',-7,-14.5,Math.PI,-0.32);await shot('s7-pad',-118,300,Math.PI/2,-0.12);}
 await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.dialogOpen=false;document.querySelectorAll('#pause,#clicktip,#dialog,#radio').forEach(e=>e.hidden=true);const I=G.interior;I.platz(-144.5,296,0);G.step(0.1);});
 await p.keyboard.press('KeyE');await W(400);
 const flug=await p.evaluate(()=>{const G=ASTRO,F=G.flight,d=F.def;return {f:G.flying,id:F.id,name:d.name,speed:d.speed,cargo:d.cargo,rate:d.rate,spar:d.spar,seat:F.seat.toArray().map(v=>+v.toFixed(1)),nozzle:F.nozzle.toArray().map(v=>+v.toFixed(1))};});
 check(flug.f&&flug.id==='eigen'&&flug.name==='Kehrblitz'&&flug.speed>50&&flug.cargo===1400&&flug.rate===80&&flug.nozzle[2]<flug.seat[2],'Mit dem Eigenbau gestartet (Werte aus den Teilen) '+JSON.stringify(flug));
 const saug=await p.evaluate(()=>{const G=ASTRO,F=G.flight,s=G.world.sectors[0];F.place(s.center.clone().add(new s.center.constructor(0,0,25)),0,0);G.player.yaw=0;G.player.pitch=0;G.player.vel.set(0,0,0);for(let i=0;i<20&&!s.built;i++)G.step(0.2);G.mouse.l=true;for(let i=0;i<80;i++)G.step(0.05);G.mouse.l=false;return {n:G.state.cargo.n,tank:+F.fuel.toFixed(3)};});
 check(saug.n>0&&saug.tank<1,'Eigenbau saugt Schrott in den Laderaum '+JSON.stringify(saug));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO,F=G.flight;F.view='chase';G._vm=null;G.step(0.05);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,3);G.gfx.showViewModel(false);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/s7-flug.png'});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));}
 const land=await p.evaluate(async()=>{const G=ASTRO,F=G.flight,m=await import('./js/station.js');const cr=G.state.credits;F.place(m.DOCK.clone().add(new m.DOCK.constructor(0,0,0).copy(m.DOCK).setY(0).normalize().multiplyScalar(30)),0,0);G.player.vel.set(0,0,0);G.step(0.05);return {can:F.canLand(),cr};});
 await p.keyboard.press('KeyE');await p.evaluate(()=>{for(let i=0;i<80&&ASTRO.flying;i++)ASTRO.step(0.1);});await W(300);
 const nach=await p.evaluate(()=>({i:ASTRO.inside,n:ASTRO.state.cargo.n,cr:ASTRO.state.credits,tank:ASTRO.flight.fuel,at:ASTRO.state.shipAt}));
 check(land.can&&nach.i&&nach.n===0&&nach.cr>land.cr-5000&&nach.tank===1&&nach.at==='hangar','Gelandet, Laderaum abgegeben, getankt '+JSON.stringify(nach));
 // speichern und neu laden: Eigenbau ist wieder da und fliegt
 const gesp=await p.evaluate(async()=>{const G=ASTRO,S=await import('./js/save.js');G.save();const s=S.load();return {v:s.v,bau:s.bau&&s.bau.teile.length,name:s.bau&&s.bau.name,sel:s.shipSel};});
 check(gesp.v===8&&gesp.bau===14&&gesp.name==='Kehrblitz'&&gesp.sel==='eigen','Spielstand mit Eigenbau '+JSON.stringify(gesp));
 await p.reload();await p.waitForFunction(()=>window.__astroReady,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});
 await p.click('#b-play');await W(300);
 const neu=await p.evaluate(()=>{const G=ASTRO;return {bau:G.state.bau&&G.state.bau.teile.length,hs:G.interior.hangarShip.children.length,eigen:!!(G.interior.hangarShip.children[0]&&G.interior.hangarShip.children[0].userData.eigen),montage:G.interior.montage.g.children[0].userData.eigen===true,def:G.shipDef('eigen')&&G.shipDef('eigen').name};});
 check(neu.bau===14&&neu.hs===1&&neu.eigen&&neu.montage&&neu.def==='Kehrblitz','Nach dem Neuladen: Eigenbau im Hangar und auf dem Montageplatz '+JSON.stringify(neu));
 await ende();})();
