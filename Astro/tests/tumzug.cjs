// Teil 13, Schritt T13-1: Umzug zum Mond – alte Spielstände (Version 1.65, echte Dateien in tests/staende) werden umgewandelt, nichts geht verloren.
// node Astro/tests/tumzug.cjs low [shots] [weitere Spielstände als .json …]
const fs=require('fs'),path=require('path');const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots',MEHR=process.argv.slice(3).filter(a=>a.endsWith('.json'));
const lies=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'staende',n+'-1.65.json'),'utf8')),KEY='astro-aufraeumen-v1',ANTRIEB=[50000,1500000,5000000,10000000];
const kopie=o=>JSON.parse(JSON.stringify(o));
// Vom Test selbst nachgerechnet, was dem Spieler danach gehören muss
function soll(o){const n=(o.betrieb&&o.betrieb.mod&&o.betrieb.mod.antrieb)|0,rec=[1,1.25,1.5,2,3,4.5][(o.up&&o.up.rec)|0],alle=[...(o.funde||[]),...Object.values(o.gebiete||{}).flatMap(g=>g.funde||[])];
 return {antrieb:ANTRIEB.slice(0,n).reduce((a,b)=>a+b,0),funde:alle.reduce((a,f)=>a+Math.floor(f.w*rec),0),pakete:alle.reduce((a,f)=>a+(f.a==='paket'?f.t:0),0)};}
(async()=>{
 const geo=lies('geo');geo.funde=[{a:'paket',p:[500,0,100],n:40,t:80,w:1000,g:1,k:[40,0,0,0,0,0]},{a:'seg',p:[510,0,100],w:333,typ:'sat',r:2}];geo.gebiete.orbit1.funde=[{a:'seg',p:[1,2,300],w:100,typ:'sat',r:2}];geo.stat.earned=5e6;geo.ach=['s1','s4'];geo.bag={n:12,value:77,k:[12,0,0,0,0,0]};geo.lastSave=Date.now()-60000;
 const {p,check,W,ende}=await start(Q,{alt:geo});
 const sich0=await p.evaluate(()=>{const r=localStorage.getItem('astro-aufraeumen-v1-sicherung');return r&&JSON.parse(r).gebiet;});check(sich0==='geo','Der alte Stand liegt unverändert als Sicherung bereit');
 const lade=async o=>p.evaluate(async([o,KEY])=>{const S=await import('./js/save.js');for(const k of [S.SICHERUNG,S.SICHERUNG+'-2',S.SICHERUNG+'-kurz'])localStorage.removeItem(k);const roh=JSON.stringify(o),vorher=localStorage.getItem(KEY);localStorage.setItem(KEY,roh);const s=S.load(),sich=localStorage.getItem(S.SICHERUNG)===roh;S.store(s);const s2=S.load();if(vorher!=null)localStorage.setItem(KEY,vorher);return {s,sich,s2,len:JSON.stringify(s).length};},[o,KEY]);
 const pruefe=async(name,o)=>{const e=soll(o),r=await lade(o),s=r.s,f=[];const g=(ok,t)=>{if(!ok)f.push(t);};if(!s){check(false,name+': lädt nicht');return;}
  g(s.v===10,'Version '+s.v);g(s.credits===(o.credits||0)+e.antrieb+e.funde,`Münzen ${s.credits} statt ${(o.credits||0)+e.antrieb+e.funde}`);g(s.total===(o.total||0)+e.pakete,'Teile '+s.total);
  for(const k of Object.keys(o.up||{}))g(s.up[k]===o.up[k],'Ausrüstung '+k);
  g(JSON.stringify(s.ships)===JSON.stringify((o.ships||[]).map(x=>x==='b7'?'b1':x)),'Schiffe '+s.ships);g((s.shipSel||null)===((o.shipSel==='b7'?'b1':o.shipSel)||null),'gewähltes Schiff');
  g(JSON.stringify(s.shipUp||{})===JSON.stringify(o.shipUp||{})&&JSON.stringify(s.shipFuel||{})===JSON.stringify(o.shipFuel||{}),'Schiffsausbau/Tank');g((s.cargo.n||0)===((o.cargo&&o.cargo.n)||0)&&s.cargo.value===((o.cargo&&o.cargo.value)||0),'Ladung');g(s.bag.n===((o.bag&&o.bag.n)||0),'Rucksack');
  g((o.ach||[]).every(a=>s.ach.includes(a)),'Erfolge');g(JSON.stringify(s.schauFunde||[])===JSON.stringify(o.schauFunde||[]),'Schauraum');g(!!s.finished===!!o.finished,'finished');
  for(const k of Object.keys(o.stat||{}))if(typeof o.stat[k]==='number'&&k!=='earned')g(s.stat[k]===o.stat[k],'Statistik '+k);
  const mod=(o.betrieb&&o.betrieb.mod)||{};for(const k of Object.keys(mod))g(k==='antrieb'?!(s.betrieb.mod.antrieb>0):s.betrieb.mod[k]===mod[k],'Modul '+k);
  if(o.betrieb){g(s.betrieb.geld===undefined||s.betrieb.geld===o.betrieb.geld,'Kasse');g(!s.betrieb.reise,'Reise noch aktiv');}
  g(!s.gebiet&&!s.gebiete&&s.sec.length===3&&s.sec.every(x=>!x.b)&&!s.funde.length&&!s.wrecks.length,'Feld nicht neu');g(s.shipAt!=='space'&&!s.flying,'Schiff noch im All');g(o.shipAt!=='werft'||s.shipAt==='werft','Schiff an der Werft');
  g(r.sich,'Sicherung fehlt');g(r.s2&&r.s2.credits===s.credits&&r.s2.total===s.total&&r.s2.v===10,'zweites Laden ändert etwas');g(r.len<200000,'zu groß '+r.len);
  check(!f.length,`${name}: umgewandelt, alles noch da (${s.credits} ★, Antrieb + ${e.antrieb}, Fundstücke + ${e.funde}, ${s.missionen.length} Aufträge übernommen)${f.length?' FEHLT: '+f.join('; '):''}`);return s;};
 // 1 Umwandlung für viele Stände, ohne das Spiel zu starten
 const A=lies('anfang'),M=lies('mond');await pruefe('Anfänger in Orbit 1',A);await pruefe('Mondorbit, Antrieb 4',M);await pruefe('GEO mit Fundstücken',geo);
 {const u=kopie(geo);u.betrieb.reise={ziel:'polar',t:77,von:'geo'};u.betrieb.t=2;const s=await pruefe('mitten auf einer Reise',u);check(s&&s.betrieb.t===10,'Treibstoff der abgebrochenen Reise ist wieder im Tank ('+(s&&s.betrieb.t)+' t)');}
 {const u=kopie(M);u.shipAt='space';u.shipSel='mf40';u.shipPos={p:[400,10,-1200],q:[0,0,0,1]};u.cargo={n:5000,value:22000};await pruefe('Schiff voll beladen im All',u);u.flying=true;await pruefe('mitten im Flug',u);}
 {const u=kopie(A);for(const k of ['betrieb','gebiet','gebiete','wreckStuecke','schauFunde'])delete u[k];u.v=7;await pruefe('Version 7 (vor Teil 2)',u);
  await pruefe('Version 1',{v:1,credits:4321,total:777,unlocked:2,up:{bag:2},sec:[{a:'',done:500,cur:0}],found:[0],mission:3,ach:['first'],stat:{caught:777},ships:['k1','b7'],shipSel:'b7',shipAt:'hangar',inside:null,tool:'net'});}
 {const u=kopie(M);u.funde=null;u.gebiete=null;u.wrecks=null;u.sec=null;u.player=null;await pruefe('beschädigter Stand (Felder fehlen)',u);}
 for(const d of MEHR)await pruefe(path.basename(d),JSON.parse(fs.readFileSync(d,'utf8')));
 // 2 Speicher voll: Umwandlung klappt trotzdem, eine kurze Sicherung bleibt
 const voll=await p.evaluate(async([o,KEY])=>{const S=await import('./js/save.js');for(const k of [S.SICHERUNG,S.SICHERUNG+'-2',S.SICHERUNG+'-kurz'])localStorage.removeItem(k);const da=localStorage.getItem(KEY);o.sec[0].a='x'.repeat(150000);const roh=JSON.stringify(o);localStorage.setItem(KEY,roh);let n=0,g=100000;while(g>500){try{localStorage.setItem('fuell'+n,'y'.repeat(g));n++;}catch(e){g=Math.floor(g/2);}}localStorage.removeItem('fuell0');const s=S.load();const k=localStorage.getItem(S.SICHERUNG+'-kurz');const st=S.store(s);for(let i=0;i<n;i++)localStorage.removeItem('fuell'+i);localStorage.setItem(KEY,da);localStorage.removeItem(S.SICHERUNG+'-kurz');return {cr:s&&s.credits,kurz:!!k&&JSON.parse(k).credits,st};},[kopie(M),KEY]);
 check(voll.cr===M.credits+16550000&&voll.kurz===M.credits&&voll.st,'Speicher voll: umgewandelt, kurze Sicherung liegt bereit '+JSON.stringify(voll));
 // 3 Das Spiel selbst: mit dem GEO-Stand weiterspielen, Meldung lesen, speichern, neu laden
 await p.click('#b-play');await W(300);
 const sp=await p.evaluate(()=>{const G=ASTRO,d=document.getElementById('dialog');return {offen:!d.hidden,t:d.innerText,cr:G.state.credits,ships:G.state.ships.length,at:G.state.shipAt,z:G.world.sectors.map(s=>s.def.name).join(),m:document.getElementById('h-mission').innerText,umzug:!!G.state.umzug,v:G.state.v};});
 check(sp.offen&&/zum Mond/.test(sp.t)&&/1\.550\.000/.test(sp.t)&&/6\.448/.test(sp.t),'Umzugsmeldung mit Erstattung '+JSON.stringify(sp.t));
 check(sp.z==='Rand,Mitte,Kern'&&sp.ships===5&&sp.at==='werft'&&sp.v===10&&sp.cr>=3000004+1550000+6448,'Spiel läuft mit altem Stand im neuen Feld weiter '+JSON.stringify({...sp,t:undefined}));
 if(SHOTS)await p.screenshot({path:'/home/claude/t/zst/umzug-meldung.png'});
 const nach=await p.evaluate(async KEY=>{const G=ASTRO;document.querySelector('#dialog [data-act="ok"]').click();G.player.locked=true;G.paused=false;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);const zu=document.getElementById('dialog').hidden;for(let i=0;i<20;i++)G.step(0.1);const s=G.world.sectors[0];if(!s.built)s.build();let k=0;for(let i=0;i<s.n&&k<700;i+=3)if(s.take(i))k++;G.save();const o=JSON.parse(localStorage.getItem(KEY));return {zu,umzug:o.umzug,left:s.left,cr:G.state.credits,b:o.sec[0].b.length};},KEY);
 check(nach.zu&&!nach.umzug&&nach.b>0,'Meldung kommt nur einmal, Feld wird gespeichert '+JSON.stringify(nach));
 await p.reload();await p.waitForFunction(()=>window.__astroReady,null);await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});await p.click('#b-play');await W(300);
 const neu=await p.evaluate(()=>({dlg:!document.getElementById('dialog').hidden&&document.getElementById('dialog').innerText,left:ASTRO.world.sectors[0].left,cr:ASTRO.state.credits}));
 check(!neu.dlg&&neu.left>=nach.left&&neu.left<nach.left+400&&neu.cr>=nach.cr,'Nach dem Neuladen: gleicher Stand, keine zweite Meldung '+JSON.stringify(neu));
 await ende();})().catch(e=>{console.log('FEHLER',e);process.exit(1);});
