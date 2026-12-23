// Teil 13, Schritt T13-1: das große Schrottfeld – drei Zonen, Nachschub, Wracks kommen wieder, Drohnen, Aufträge, Offline-Zeit, fester Ort am Mond
// node Astro/tests/tfeld.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);G.step(0.5);});
 const f=await p.evaluate(async()=>{const G=ASTRO,D=await import('./js/data.js'),St=await import('./js/station.js'),W=G.world;const o={namen:W.sectors.map(s=>s.def.name).join(),teile:W.sectors.map(s=>s.n*s.def.per),da:W.sectors.map(s=>s.left/s.n),sterne:W.sectors.map(s=>s.sterne.length)};
  // alle Stücke in ihrer Zone, 250 bis 950 m von der Station, Zonen überlappen kaum
  let min=1e9,max=0,drin=1,n=0;const V=G.player.pos.constructor,v=new V();W.sectors.forEach((s,k)=>{let i0=0;for(let i=0;i<s.n;i+=7){v.fromArray(s.pos,i*3);const d=v.length();min=Math.min(min,d);max=Math.max(max,d);n++;if(s.abstand(v)>s.def.r*1.6)i0++;}drin=Math.min(drin,1-i0/(s.n/7));});
  o.abstand=[Math.round(min),Math.round(max)];o.drin=+drin.toFixed(3);
  const l=G.wrecks.list;o.wracks=[0,1,2].map(i=>l.filter(w=>w.sec===i).length);o.stufen=[0,1,2].map(i=>{const x=l.filter(w=>w.sec===i).map(w=>w.lv);return [Math.min(...x),Math.max(...x)];});o.kern=['funksat','brocken','sonde','lander'].map(t=>l.filter(w=>w.type.id===t&&w.sec===2).length);
  // Wracks stecken nicht ineinander und nicht an der Station
  let eng=1e9;l.forEach((a,i)=>l.forEach((b,j)=>{if(j>i)eng=Math.min(eng,a.c.distanceTo(b.c)-a.r-b.r);}));o.eng=Math.round(eng);o.wnah=Math.round(Math.min(...l.map(w=>w.c.length()-w.r)));
  o.mond=+G.gfx.moon.scale.x.toFixed(1);o.unlocked=G.state.unlocked;o.spawn=(()=>{const s=W.sectors[0];return Math.round(St.SPAWN.distanceTo(s.center));})();return o;});
 check(f.namen==='Rand,Mitte,Kern'&&f.teile.join()==='30000,45000,120000'&&f.da.every(x=>x===1)&&f.sterne.join()==='2,3,3','Drei Zonen von Anfang an offen und voll, acht Sternsplitter '+JSON.stringify(f));
 check(f.abstand[0]>=220&&f.abstand[1]<=1000&&f.drin>0.98,'Feld liegt zwischen Station und 1.000 m '+JSON.stringify(f.abstand));
 check(f.wracks.join()==='8,14,18'&&f.kern.join()==='3,3,2,2'&&f.stufen.every((s,i)=>s[0]>=[0,2,5][i]&&s[1]<=[1,4,7][i])&&f.eng>=0&&f.wnah>200,'40 Wracks, nach innen größer; Funksatelliten, Mondbrocken, Sonden und Lander im Kern, keins steckt im andern '+JSON.stringify([f.eng,f.wnah,f.stufen]));
 // Nachschub
 const n=await p.evaluate(()=>{const G=ASTRO,s=G.world.sectors[0];const r={};s.takeRun(30000);r.leer=s.left;G.player.pos.copy(s.center);const q=G.player.pos.clone();for(let i=0;i<30;i++)G.schrott.nachschub(10,q);r.fuenfMin=s.left;let nah=0;for(let i=0;i<s.n;i++)if(s.alive[i]&&Math.hypot(s.pos[i*3]-q.x,s.pos[i*3+1]-q.y,s.pos[i*3+2]-q.z)<45)nah++;r.nah=nah;
  const weg=q.clone().set(0,0,0);for(let i=0;i<330;i++)G.schrott.nachschub(10,weg);r.stunde=s.left;r.done=G.state.sec[0].done;return r;});
 check(n.leer===0&&n.fuenfMin>=2300&&n.fuenfMin<=2700&&n.nah===0,'Leere Zone füllt sich gleichmäßig auf, nichts taucht direkt vor Astro auf '+JSON.stringify(n));
 check(n.stunde>=29700&&n.done===30000-n.stunde,'Nach einer Stunde ist die Zone wieder voll');
 const uhr=await p.evaluate(()=>{const G=ASTRO,s=G.world.sectors[1];s.takeRun(20000);G.player.pos.set(0,60,200);const a=s.left;for(let i=0;i<40;i++)G.step(1);return s.left-a;});check(uhr>=300,'Der Nachschub läuft im Spiel von allein ('+uhr+' Stücke in 40 s)');
 // Wrack kommt wieder
 const w=await p.evaluate(()=>{const G=ASTRO,st=G.state,w=G.wrecks.list.find(x=>x.id==='0-0'),c=w.c.clone();G.wrecks.damage(w,w.hp+1);G.step(0.2);const weg=st.wrecks.includes('0-0')&&!G.wrecks.list.some(x=>x.id==='0-0'&&!x.dead);G.funde.list.slice().forEach(f=>G.funde.weg(f));const z=st.wrackZeit['0-0']&&st.wrackZeit['0-0'].slice();
  G.wrecks.nachwachsen(Date.now()+30*60000);const halb=G.wrecks.list.some(x=>x.id==='0-0'&&!x.dead);G.player.pos.copy(c);G.wrecks.nachwachsen(Date.now()+61*60000);const davor=G.wrecks.list.some(x=>x.id==='0-0'&&!x.dead);G.player.pos.set(0,60,200);G.wrecks.nachwachsen(Date.now()+63*60000);const n=G.wrecks.list.find(x=>x.id==='0-0'&&!x.dead);return {weg,z:!!z,halb,davor,da:!!n,hp:n&&n.hp===n.max,frei:!st.wrecks.includes('0-0'),platz:n&&Math.round(n.c.distanceTo(c))};});
 check(w.weg&&w.z&&!w.halb&&!w.davor&&w.da&&w.frei,'Ein geborgenes Wrack kommt nach einer Stunde neu, aber nicht vor Astros Nase '+JSON.stringify(w));
 // Aufträge
 const m=await p.evaluate(()=>{const G=ASTRO,st=G.state,t=[],cr=st.credits;const s=G.world.sectors[0];const M=()=>document.getElementById('h-mission').innerText.split('\n')[1];G.step(0.6);t.push(M());st.stat.caught=10;G.step(0.6);G.ui.hud(1);t.push(M());st.stat.sold=10;st.up.bag=1;st.up.vac=1;for(let i=0;i<6;i++)G.step(0.6);G.ui.hud(1);t.push(M());
  G.player.pos.copy(s.center);const l=s.sphere(s.center,60,600);st.up.bag=5;let got=0;for(let i=0;i<8;i++){got+=G.tools.grab(s,s.sphere(s.center,70,200),200);}G.step(0.6);G.ui.hud(1);t.push(M());return {t,plus:st.credits-cr,zone:st.stat.zone.slice(),got,fertig:st.missionen.slice()};});
 check(m.t[0]==='Fang 10 Teile'&&m.t[2]==='Aufräumen am Rand'&&m.t[3]==='Fleißige Helfer'&&m.zone[0]>=500&&m.fertig.length===5&&m.plus>=520,'Aufträge der Reihe nach, Teile zählen für die Zone '+JSON.stringify(m));
 // Drohnen
 const d=await p.evaluate(async()=>{const S=await import('./js/daten/schrott.js'),G=ASTRO,st=G.state;st.up.drones=1;st.droneTarget=-1;const o={z0:S.drohnenZone(st)};st.droneTarget=2;o.z2zu=S.drohnenZone(st);st.up.dspd=1;st.droneTarget=-1;o.z1=S.drohnenZone(st);st.up.dspd=3;o.z2=S.drohnenZone(st);st.droneTarget=0;o.gewaehlt=S.drohnenZone(st);
  st.up.drones=30;st.up.dcap=5;st.up.dspd=5;G.drones.sync();const s=G.world.sectors[0];o.rate=S.drohnenRate(st,0);G.schrott.nachschub(3600);const t0=st.stat.drone,c0=st.credits;G.player.pos.set(0,60,200);for(let i=0;i<600;i++)G.step(0.2);o.zwei=st.stat.drone-t0;o.plus=st.credits-c0;o.left=s.left/s.n;return o;});
 check(d.z0===0&&d.z2zu===0&&d.z1===1&&d.z2===2&&d.gewaehlt===0,'Drohnen fliegen nur so weit, wie ihr Antrieb reicht; die Zone lässt sich wählen');
 check(d.rate<30000/3600*0.4&&d.zwei>d.rate*120*0.5&&d.zwei<d.rate*120*1.8&&d.plus>0&&d.left>0.9,'30 volle Drohnen verdienen mit, lassen dem Spieler aber den größten Teil '+JSON.stringify(d));
 // Offline
 const off=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0],k=G.world.sectors[2];k.takeRun(60000);const a=G.schrott.nachholen(1800),h=k.left/k.n;const b=G.schrott.nachholen(12*3600);return {a,b,h,voll:k.left/k.n,kurz:G.schrott.nachholen(20)};});
 check(Math.abs(off.h-0.5)<0.03&&off.voll===1&&off.a&&off.b&&off.b.sec===8*3600&&off.b.parts>off.a.parts*8&&off.b.zonen.length===3&&!off.kurz,'Ohne Spiel: Feld füllt sich auf, Drohnen sammeln höchstens 8 Stunden '+JSON.stringify(off));
 // Kollision am Anfang erlaubt, Größe des Spielstands, kein Reisen mehr
 const k=await p.evaluate(async()=>{const G=ASTRO,s=G.world.sectors[0];s.takeRun(9000);const f0=G.funde.list.length;const ok=G.schrott.kollision();const l=G.schrott.letzteKollision;G.world.sectors.forEach(s=>{for(let i=0;i<s.n;i++)if(Math.random()<0.5)s.take(i);});G.save();const roh=localStorage.getItem('astro-aufraeumen-v1');return {ok,seg:G.funde.list.length-f0,sek:l&&l.sek,len:roh.length,gebiet:JSON.parse(roh).gebiet,reise:typeof G.ankunft};});
 check(k.ok&&k.seg===3&&k.sek<=1,'Kollision: frisches Trümmerfeld mit drei Segmenten '+JSON.stringify(k));check(k.len<60000&&!k.gebiet&&k.reise==='undefined','Spielstand bleibt klein ('+k.len+' Zeichen), keine Gebiete und keine Reise mehr');
 // Reiter Schrottfeld bei Hank
 const l=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');return {t:Object.keys(m).length};});
 const ui=await p.evaluate(()=>{const G=ASTRO;G.state.up.gate=1;G.ui.tab='sektoren';G.openVendor?G.openVendor('hank'):0;G.ui.tab='sektoren';G.ui.renderShop();const t=document.getElementById('s-main').innerText;const r={t,tabs:document.getElementById('shop').innerText.match(/Reise/g)};G.ui.closeShop?G.ui.closeShop():(G.shopOpen=false,document.getElementById('shop').hidden=true);G.paused=false;return r;});
 check(/Rand/.test(ui.t)&&/Mitte/.test(ui.t)&&/Kern/.test(ui.t)&&!/undefined|NaN/.test(ui.t)&&!ui.tabs,'Übersicht „Schrottfeld“ '+JSON.stringify(ui.t.slice(0,700)));
 await ende();})().catch(e=>{console.log('FEHLER',e);process.exit(1);});
