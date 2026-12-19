// Teil 2, Schritt T2-9: Der Schrott kommt wieder – Nachschub, Kollision, trudelnder Satellit, Meteoritenschauer, Tagesaufträge – node Astro/tests/tschrott.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=3000000;st.unlocked=3;st.up.laser=3;G.step(0.5);
  const b=st.betrieb;b.metT=1e9;b.mod={solar:2};st.schrott={nachT:1e9,ereignisT:1e9,letzte:''};G.step(0.5);if(G.inside)G.exitStation();});
 await W(1500);
 // Sektor 1 ganz sauber machen
 const sauber=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];s.build();s.takeRun(s.n);G.paused=false;G.step(0.1);G.world.sectors.forEach((x,i)=>{if(x.built)st.sec[i].done=x.done;});return {left:s.left,n:s.n};});
 check(sauber.left===0,'Sektor 1 ganz sauber '+JSON.stringify(sauber));
 // Nachschub
 const nach=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];st.schrott.nachT=0.05;G.paused=false;G.step(0.1);G.ui.t=1;G.ui.hud(1);return {left:s.left,done:st.sec[0].done,n:s.n,far:s.far.visible||s.near};});
 check(nach.left===Math.round(nach.n*0.004)&&nach.done===nach.n-nach.left&&nach.far,'Nachschub: 0,4 % der Teile kommen zurück und sind zu sehen '+JSON.stringify(nach));
 // Kollision
 const kol=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0],l0=s.left,f0=G.funde.list.length;const ok=G.schrott.kollision();const k=G.schrott.letzteKollision;
  let maxD=0;for(let i=0;i<s.n;i++)if(s.alive[i]){};return {ok,neu:s.left-l0,soll:Math.round(s.n*0.02),seg:G.funde.list.length-f0,sek:k&&k.sek};});
 check(kol.ok&&kol.sek===0&&Math.abs(kol.neu-kol.soll)<=1&&kol.seg===3,'Kollision: dichtes Trümmerfeld (2 %) und drei Segmente '+JSON.stringify(kol));
 // Trudler zerlegen
 const tr=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.schrott.trudlerStarten();const t=G.schrott.trudler,d0=t.c.length();for(let i=0;i<20;i++){G.paused=false;G.step(0.1);}const d1=t.c.length();G.ui.t=1;G.ui.hud(1);const hud=document.getElementById('h-station').innerText;
  const normal=t.reward/2;return {d0:Math.round(d0),d1:Math.round(d1),hud:/Satellit im Anflug/.test(hud),liste:G.wrecks.list.includes(t),doppelt:t.reward===normal*2};});
 check(tr.d0>=280&&tr.d1<tr.d0&&tr.hud&&tr.liste,'Trudler fliegt auf die Station zu, Anzeige mit Einschlagszeit '+JSON.stringify(tr));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const t=G.schrott.trudler;const n=t.c.clone().normalize();G.player.pos.copy(t.c).addScaledVector(n,-30).add(new T.Vector3(4,3,0));const to=t.c.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);G.tools.select('laser');for(let i=0;i<3;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);G.gfx.update(0.01,1);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t29-trudler.png'});}
 const weg=await p.evaluate(()=>{const G=ASTRO,st=G.state,t=G.schrott.trudler,w0=st.wrecks.length;G.wrecks.destroy(t);G.paused=false;G.step(0.1);return {null:G.schrott.trudler===null,wrecks:st.wrecks.length-w0};});
 check(weg.null&&weg.wrecks===0,'Trudler zerlegt: Station gerettet, nichts im Spielstand '+JSON.stringify(weg));
 // Trudler schlägt ein
 const ein=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.schaeden=[];b.z=1;G.schrott.trudlerStarten();const t=G.schrott.trudler;for(let i=0;i<170&&G.schrott.trudler;i++){G.paused=false;G.step(1);G.player.vel.set(0,0,0);}return {weg:!G.schrott.trudler&&!G.wrecks.list.includes(t),schaeden:b.schaeden.length,z:+b.z.toFixed(3)};});
 check(ein.weg&&ein.schaeden===2&&ein.z<0.95,'Trudler nicht aufgehalten: Einschlag, 2 Schäden, Zustand −5 % '+JSON.stringify(ein));
 // Meteoritenschauer
 const sch=await p.evaluate(()=>{const G=ASTRO,st=G.state,b=st.betrieb;b.schaeden=[];G.schrott.schauer();G.paused=false;G.step(0.5);const sicht=G.sturm.linien.visible;for(let i=0;i<8;i++){G.paused=false;G.step(1);}return {sicht,schaeden:b.schaeden.length};});
 check(sch.sicht&&sch.schaeden>=1&&sch.schaeden<=3,'Meteoritenschauer: Streifen am Himmel, 1 bis 3 Schäden '+JSON.stringify(sch));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO;G.schrott.schauer();G.player.pos.set(30,25,70);G.player.yaw=0.6;G.player.pitch=0.1;for(let i=0;i<6;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);G.gfx.update(0.01,1);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t29-schauer.png'});}
 // Tagesaufträge
 await p.evaluate(()=>{const G=ASTRO;G.schrott.tagT=0;G.paused=false;G.step(0.1);});
 const tag=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);return {n:st.tag&&st.tag.liste.length,arten:st.tag&&st.tag.liste.map(a=>a.art).join(),datum:st.tag&&st.tag.datum};});
 check(tag.n===3&&/teile/.test(tag.arten)&&/wrack/.test(tag.arten),'drei Tagesaufträge für heute '+JSON.stringify(tag));
 await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const tab=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.openVendor('kowalski');const tabs=[...document.querySelectorAll('#s-tabs [data-tab]')].map(b=>b.dataset.tab);G.ui.tab='tag';G.ui.renderShop();const main=document.getElementById('s-main');const k0=main.querySelector('[data-tag="0"]');k0.click();
  const a=st.tag.liste[0];return {tabs,txt:main.innerText.slice(0,300),status:a.status,laeuftHud:null};});
 check(tab.tabs.includes('tag')&&/Tagesaufträge|Jeden Tag drei/.test(tab.txt)&&tab.status==='laeuft','Kowalski: Reiter Tagesaufträge, Annehmen startet die Uhr '+JSON.stringify({t:tab.tabs,s:tab.status}));
 if(SHOTS){await p.evaluate(()=>{ASTRO.ui.renderShop();});await p.screenshot({path:'/home/claude/t/zst/t29-tag.png'});}
 const fertig=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.shopOpen=false;document.getElementById('shop').hidden=true;const a=st.tag.liste[0],c0=st.credits;st.stat.caught+=a.ziel+5;G.paused=false;G.step(0.1);return {status:a.status,plus:st.credits-c0,lohn:a.lohn};});
 check(fertig.status==='fertig'&&fertig.plus>=fertig.lohn,'Auftrag erledigt, Bonus gezahlt '+JSON.stringify(fertig));
 await ende();})();
