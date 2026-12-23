// Teil 13, Schritt T13-2: Sammler auf die Zonen verteilen, Bericht über den Verdienst der Drohnen
// node Astro/tests/tdrohnen.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);G.step(0.5);});
 const auf=()=>p.evaluate(()=>{const G=ASTRO;G.ui.vendor={tabs:['automatik']};G.ui.tab='automatik';document.getElementById('shop').hidden=false;G.ui.renderShop();return document.getElementById('s-main').innerText;});
 const klick=s=>p.evaluate(s=>{const b=document.querySelector('#s-main '+s);if(!b||b.disabled)return false;ASTRO.ui.shopClick({target:b});return true;},s);
 const zonen=()=>p.evaluate(()=>{const G=ASTRO;G.drones.einteilen();const n=[0,0,0,0];G.drones.list.filter(d=>d.typ==='sammler').forEach(d=>n[d.zone<0?3:d.zone]++);return n.join();});
 // Ohne Drohnen kein Einsatzplan
 check(!/Einsatz der Sammler/.test(await auf()),'Ohne Drohnen zeigt Hank nur, was es zu kaufen gibt');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;st.credits=1e6;st.up.drones=10;st.up.dcap=2;st.up.dspd=1;G.drones.sync();});
 const t1=await auf();check(/Einsatz der Sammler/.test(t1)&&/Noch nichts abgeliefert/.test(t1)&&/ab Drohnen-Antrieb Stufe 3/.test(t1)&&!/undefined|NaN/.test(t1),'Einsatzplan und leerer Bericht, Kern noch außer Reichweite');
 const a=await zonen();check(a.split(',')[1]>0&&a.split(',')[2]==='0','Hank verteilt auf Rand und Mitte: '+a);
 // Von Hand
 check(await klick('[data-einsatz="1:-1"]')&&(await zonen()).split(',')[3]==='1','Mit − wartet ein Sammler in der Bucht');check(/1 Sammler wartet/.test(await auf()),'Hinweis auf wartende Sammler');
 check(await klick('[data-einsatz="0:1"]')&&(await zonen()).split(',')[3]==='0'&&!(await klick('[data-einsatz="0:1"]')),'Mit + fliegt er los, mehr geht nicht');
 check(!(await klick('[data-einsatz="2:alle"]')),'Kern gesperrt, solange der Antrieb nicht reicht');
 check(await klick('[data-einsatz="0:alle"]')&&await zonen()==='10,0,0,0','Alle an den Rand');
 await p.evaluate(()=>{const G=ASTRO;G.state.up.drones++;G.afterBuy('drones');});check((await zonen()).split(',').reduce((x,y)=>x+ +y,0)===11&&(await zonen()).split(',')[3]==='0','Neue Drohne ist gleich eingeteilt: '+await zonen());
 // Drei Zonen gleichzeitig, Verdienst wird gebucht
 await p.evaluate(()=>{const G=ASTRO,st=G.state;st.up.dspd=3;st.up.drones=12;st.droneZonen=[4,4,4];G.drones.sync();G.player.pos.set(0,60,200);G.shopOpen=false;document.getElementById('shop').hidden=true;G.paused=false;});
 for(let k=0;k<4;k++)await p.evaluate(()=>{for(let i=0;i<150;i++)ASTRO.step(0.2);});
 const v=await p.evaluate(async()=>{const S=await import('./js/daten/schrott.js'),G=ASTRO,st=G.state,b=st.drohnenBuch;return {z:b.ges.z,n:b.ges.n,drone:st.stat.drone,heute:S.buchSumme(b.tage[0]),soll:[0,1,2].map(i=>Math.round(S.drohnenVerdienst(st,i,4)/30)),wo:G.drones.list.filter(d=>d.typ==='sammler').map(d=>[d.zone,d.sec&&d.sec.def.i])};});
 check(v.z.every((x,i)=>x>v.soll[i]*0.35&&x<v.soll[i]*2),'Alle drei Zonen bringen ungefähr so viel wie angezeigt '+JSON.stringify(v.z)+' von '+JSON.stringify(v.soll));check(v.wo.every(([z,s])=>z===s)&&v.n<=v.drone&&v.heute===v.z.reduce((a,b)=>a+b,0),'Jeder Sammler fliegt in seine Zone, das Drohnenbuch stimmt');
 // Greifer im Bericht
 const g=await p.evaluate(()=>{const G=ASTRO,st=G.state,D=G.station.dock;st.up.dgreif=1;G.drones.sync();G.funde.segment(D.clone().add({x:40,y:0,z:0}),500,'sat',1,null);for(let i=0;i<200;i++)G.step(0.2);return st.drohnenBuch.ges.g;});check(g>=500,'Greifer steht im Bericht (+ '+g+' ★)');
 // Ohne Spiel: je Zone, im Willkommens-Fenster und im Bericht
 const roh=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.drohnenBuch.tage.push(...[-1,-2,-3,-4].map((d,i)=>{const x=new Date(Date.now()+d*864e5),k=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');return {d:k,z:[9000+i*2000,16000-i*3000,42000-i*9000],g:5000,s:0,n:9000,weg:20000};}));st.drohnenBuch.ges.z=[60000,90000,210000];st.drohnenBuch.seit=st.drohnenBuch.tage[4].d;G.save();const o=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));o.lastSave=Date.now()-4*3600e3;return JSON.stringify(o);});
 await p.addInitScript(r=>{localStorage.setItem('astro-aufraeumen-v1',r);},roh);await p.reload();await p.waitForFunction(()=>window.__astroReady,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});
 const w=await p.evaluate(()=>{const G=ASTRO,b=G.state.drohnenBuch;return {dialog:G.pendingDialog||'',weg:b.tage[0].weg,hand:G.state.droneZonen,z:b.ges.z};});
 check(/4 Std/.test(w.dialog)&&/Rand/.test(w.dialog)&&/Mitte/.test(w.dialog)&&/Kern/.test(w.dialog)&&w.weg>0&&w.hand.join()==='4,4,4','Nach vier Stunden Pause: Verdienst je Zone, Einteilung bleibt '+JSON.stringify([w.weg,w.z]));
 if(SHOTS){await p.click('#b-play').catch(()=>{});await W(400);await p.screenshot({path:'/home/claude/t/zst/dr-willkommen.png'});await p.setViewportSize({width:1280,height:800});}
 await p.evaluate(()=>{document.querySelectorAll('#dialog,#pause,#clicktip,#radio,#start,#menu').forEach(e=>e.hidden=true);});
 const t2=await auf();check(/heute verdient/.test(t2)&&/Greifer/.test(t2)&&/Die letzten Tage/.test(t2)&&/davon, während das Spiel zu war/.test(t2)&&!/undefined|NaN|Invalid/.test(t2),'Bericht: heute, insgesamt, je Zone, Greifer und die letzten Tage');
 if(SHOTS){await W(300);await p.screenshot({path:'/home/claude/t/zst/dr-hank.png'});await p.evaluate(()=>{document.getElementById('s-main').scrollTop=430;});await W(200);await p.screenshot({path:'/home/claude/t/zst/dr-hank2.png'});}
 const s=await p.evaluate(()=>{const G=ASTRO;G.ui.vendor=null;G.ui.tab='sektoren';G.ui.renderShop();return document.getElementById('s-main').innerText;});check(/4 Sammler im Einsatz/.test(s)&&/Alle Drohnen hierher/.test(s),'Schrottfeld bei Kowalski zeigt die Einteilung');
 if(SHOTS){await W(200);await p.screenshot({path:'/home/claude/t/zst/dr-feld.png'});}
 await ende();})().catch(e=>{console.log('FEHLER',e);process.exit(1);});
