// Teil 2, Schritt T2-5: Schäden, Reparatur (Gerät und Drohnen), Raffinerie – node Astro/tests/twartung.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende,shot}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=3000000;G.step(0.5);
  const b=st.betrieb;b.metT=1e9;b.mod={solar:2,hydro:2,batterie:2,wohn:1};st.up.rep=2;G.ui.hotbar();G.step(0.3);});
 // Einschlag am Solarflügel, draußen mit dem Reparaturgerät flicken
 const a=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb,B=await import('./js/daten/betrieb.js');const sc=B.neuerSchaden(b,()=>0.3);G.step(0.2);G.ui.t=1;G.ui.hud(1);
  return {teil:sc.teil,anz:b.schaeden.length,marken:G.wartung.marken.size,hud:document.getElementById('h-station').innerText};});
 check(a.anz===1&&a.marken===1&&/1 Schaden an der Station/.test(a.hud),'Einschlag: Schaden gemeldet und außen markiert '+JSON.stringify(a));
 const ziel=async(dist)=>p.evaluate(dist=>{const G=ASTRO,b=G.state.betrieb,sc=b.schaeden[0],{p:pp,n}=G.station.schadenPunkt(sc);G.player.pos.copy(pp).addScaledVector(n,dist);G.player.vel.set(0,0,0);const t=pp.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z);G.player.pitch=Math.asin(t.y);return true;},dist);
 await ziel(7);
 if(SHOTS){await p.evaluate(()=>{for(let i=0;i<6;i++)ASTRO.step(0.05);});await p.screenshot({path:'/home/claude/t/zst/t25-schaden.png'});}
 const r=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;G.tools.select('rep');G.mouse.l=true;const halb=[];for(let i=0;i<200&&b.schaeden.length;i++){G.player.vel.set(0,0,0);G.step(0.1);if(i===40){G.ui.t=1;G.ui.hud(1);halb.push(b.schaeden[0]&&b.schaeden[0].rep,document.getElementById('wreckbar').innerText);}}G.mouse.l=false;return {rest:b.schaeden.length,halb};});
 check(r.rest===0&&r.halb[0]>0.1&&/Reparatur/.test(r.halb[1]||''),'Reparaturgerät flickt den Schaden '+JSON.stringify(r));
 // Reparaturdrohne
 const d=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb,B=await import('./js/daten/betrieb.js');B.baueModul(st,'repdrohne');const sc=B.neuerSchaden(b,()=>0.1);G.player.pos.set(0,200,200);for(let i=0;i<40;i++)G.step(0.5);const mitte=b.schaeden.length?b.schaeden[0].rep:1;return {teil:sc.teil,dro:G.wartung.drohnen.length,mitte};});
 check(d.dro===1&&d.mitte>0.1,'Reparaturdrohne fliegt hin und repariert '+JSON.stringify(d));
 if(SHOTS){await ziel(14);await p.evaluate(()=>{const G=ASTRO;G.player.yaw+=0.25;for(let i=0;i<4;i++)G.step(0.05);});await p.screenshot({path:'/home/claude/t/zst/t25-drohne.png'});}
 const d2=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;for(let i=0;i<60;i++)G.step(1);return b.schaeden.length;});
 check(d2===0,'Drohne hat den Schaden behoben');
 // Raffinerie
 const rf=await p.evaluate(async()=>{const G=ASTRO,st=G.state,b=st.betrieb,B=await import('./js/daten/betrieb.js');B.baueModul(st,'raffinerie');G.step(0.2);st.bag.n=50;st.bag.value=4000;const c0=st.credits,roh0=b.raff.roh;G.teleportBag();return {aus:st.credits-c0,roh:b.raff.roh-roh0};});
 check(rf.roh>0&&Math.abs(rf.roh/(rf.roh+rf.aus)-0.15)<0.01,'Raffinerie zweigt 15 % als Rohstoff ab '+JSON.stringify(rf));
 const tab=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;b.raff.roh=5000;G.openVendor('kowalski');G.ui.tab='betrieb';G.ui.renderShop();const m=document.getElementById('s-main');m.querySelector('[data-raff="ersatzteile"]').click();
  const txt=document.getElementById('s-main').innerText;return {produkt:b.raff.produkt,txt:/Schmelzofen · Stufe 1/.test(txt)&&/Keine Schäden/.test(txt)};});
 check(tab.produkt==='ersatzteile'&&tab.txt,'Reiter zeigt Wartung und Schmelzofen, Produkt wählbar '+JSON.stringify(tab));
 if(SHOTS){await p.evaluate(()=>{const m=document.getElementById('s-main'),h=[...m.querySelectorAll('h3')].find(h=>/Wartung/.test(h.textContent));m.scrollTop=h?h.offsetTop-10:0;});await p.screenshot({path:'/home/claude/t/zst/t25-raffinerie.png'});}
 const kiste=await p.evaluate(()=>{const G=ASTRO,b=G.state.betrieb;G.shopOpen=false;document.getElementById('shop').hidden=true;G.paused=false;b.lager.ersatzteile=0;b.z=1;for(let i=0;i<95;i++)G.step(1);return {k:b.lager.ersatzteile,roh:b.raff.roh};});
 check(kiste.k===1&&kiste.roh===3400,'nach 90 s eine Kiste Ersatzteile im Frachtlager '+JSON.stringify(kiste));
 // Schmelzofen im Maschinenraum
 await p.evaluate(async()=>{const m=await import('./js/station.js');ASTRO.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const ofen=await p.evaluate(()=>{const I=ASTRO.interior;return I.modulTeile.filter(m=>m.e.teil==='schmelzofen').map(m=>m.obj.visible);});
 check(ofen.length===1&&ofen[0],'Schmelzofen steht im Maschinenraum '+JSON.stringify(ofen));
 if(SHOTS)await shot('t25-ofen',-56,-6,Math.PI*0.95,0.05);
 await ende();})();
