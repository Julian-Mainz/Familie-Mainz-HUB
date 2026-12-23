// Teil 12 (T12-4): Skorpion S8 – Harpune, Bohrer und Laser vom Pilotensitz: richtiges Werkzeug je Ziel, Reichweite, ohne Akku aus dem Anzug,
// Funksatellit und Mondbrocken ganz zerlegt, Loslassen, Werkzeuge eingefahren beim Aufstehen und Landen
// node Astro/tests/tbergung.cjs low
const {start}=require('./kopf.cjs');const W=ms=>new Promise(r=>setTimeout(r,ms)),js=JSON.stringify;
(async()=>{const {p,check,ende}=await start(process.argv[2]||'low');await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;st.finished=true;st.credits=5e6;st.ships=['s8'];st.shipSel='s8';G.step(.5);const b=st.betrieb;b.mod={antrieb:4,lager:2,solar:2};b.metT=1e9;st.gebieteSauber=['polar','geo','l1'];G.save();});
 const hin=async g=>{await p.evaluate(g=>ASTRO.ankunft(g),g);await W(600);await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});
  return p.evaluate(async()=>{window.requestAnimationFrame=()=>0;const G=window.G=ASTRO,T=window.T=await import('./three.module.min.js'),F=window.F=G.flight,st=G.state;const b=document.querySelector('#dialog [data-act="ok"]');if(b)b.click();G.player.locked=true;G.paused=false;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);if(G.inside)G.exitStation();G.paused=false;
   window.lauf=(t,dt=.05)=>{for(let i=0;i<t/dt;i++){G.paused=false;G.player.vel.set(0,0,0);G.step(dt);}};window.vor=(w,ab,schief=0)=>{const g=new T.Vector3(.6,.25,1).normalize(),q=w.c.clone().addScaledVector(g,w.r+ab),d=w.c.clone().sub(q).normalize();F.place(q,Math.atan2(-d.x,-d.z)+schief,Math.asin(d.y));G.player.yaw=F.yaw;G.player.pitch=F.pitch;lauf(.1);};
   st.shipAt='space';F.setShip('s8');F.place(new T.Vector3(150,60,-260),2.6,0);F.board();for(let i=0;i<150&&F.model.userData.quelle!=='glb';i++)await new Promise(r=>setTimeout(r,200));for(const s of G.world.sectors.slice(0,2))s.build();G.wrecks.ensure();G.step(.1);window.B=G.bergung;return {gebiet:st.gebiet,glb:F.model.userData.quelle,id:F.id};});};
 const g1=await hin('geo');check(g1.gebiet==='geo'&&g1.glb==='glb'&&g1.id==='s8','Skorpion im GEO-Friedhof '+js(g1));
 // 1 Maße: Pilotenauge auf der Brücke, Saugdüse unter dem Bug
 const m=await p.evaluate(()=>{const l=F.model.getObjectByName('LUKE').parent;F.holder.updateMatrixWorld(true);const w=v=>v.clone().applyMatrix4(F.holder.matrixWorld),q=v=>l.worldToLocal(w(v)).toArray().map(x=>+x.toFixed(2));return {sitz:q(F.seat),duese:q(F.nozzle),L:+F.L.toFixed(1)};});
 check(js(m.sitz)==='[0,6.2,8.3]'&&js(m.duese)==='[0,3.3,12.4]'&&Math.abs(m.L-37.8)<.3,'Sitz und Saugdüse am Modell '+js(m));
 // 2 zu weit weg: kein Schuss, Hinweis nennt die Entfernung
 const h1=await p.evaluate(()=>{const w=window.w=G.wrecks.list.find(w=>w.type.riesig&&w.type.id==='funksat');vor(w,230);G.mouse.r=true;lauf(.5);const r={art:B.ziel&&B.ziel.art,zu:B.zustand,t:B.anzeige()&&B.anzeige().text};G.mouse.r=false;lauf(.1);return r;});
 check(h1.art==='harpune'&&h1.zu==='bereit'&&/Näher ran/.test(h1.t||''),'Harpune: außer Reichweite kein Schuss '+js(h1));
 // 3 schießen, loslassen löst nach kurzer Zeit, Akku bleibt
 const h2=await p.evaluate(()=>{const a0=G.state.akku;vor(w,60,.12);const n=w.stuecke.length;G.mouse.r=true;lauf(.15);const r={n,flug:B.zustand,seil:B.seil.visible,laser:!!B.laser};lauf(.55);r.fest=B.zustand;r.sp=+B.spannung.toFixed(2);G.mouse.r=false;lauf(1);r.nach=+B.spannung.toFixed(2);lauf(5);r.los=B.zustand;r.weg=w.weg.size;r.akku=G.state.akku===a0;return r;});
 check(h2.flug==='flug'&&h2.seil&&!h2.laser&&h2.fest==='fest'&&h2.sp>0&&h2.nach<h2.sp&&h2.los==='bereit'&&!h2.weg&&h2.akku,'Harpune: Schuss, Zug, Loslassen löst sie wieder, kein Strom aus dem Anzug '+js(h2));
 // 4 halten: Stück für Stück, bis der Satellit zerlegt ist
 const h3=await p.evaluate(()=>{const c=G.state.credits;G.mouse.r=true;let t=0;while(!w.dead&&t<60){lauf(1);t++;}G.mouse.r=false;lauf(3);return {t,weg:w.weg.size,tot:w.dead,plus:G.state.credits-c,zu:B.zustand,seil:B.seil.visible};});
 check(h3.tot&&h3.weg===h2.n&&h3.t<40&&h3.t>5&&h3.plus>5000&&h3.zu==='bereit'&&!h3.seil,'Funksatellit vom Pilotensitz zerlegt '+js(h3));
 // 5 kleines Wrack: Laser aus der Schere, Schere öffnet
 const l=await p.evaluate(()=>{const v=window.v=G.wrecks.list.find(w=>!w.type.riesig&&!w.dead);const g=v.c.clone();vor(v,40);const s=F.seat.clone().applyMatrix4(F.holder.matrixWorld),d=g.sub(s).normalize();G.player.yaw=Math.atan2(-d.x,-d.z);G.player.pitch=Math.asin(d.y);lauf(1);const h0=v.hp,art=B.ziel&&B.ziel.art;G.mouse.r=true;lauf(.6);const r={art,laser:B.laser,offen:+B.offen.toFixed(1),weniger:v.dead||v.hp<h0,zu:B.zustand,vor:B.vor};G.mouse.r=false;lauf(.6);r.zuOffen=B.offen;return r;});
 check(l.art==='laser'&&l.laser&&l.offen===1&&l.weniger&&l.zu==='bereit'&&!l.vor&&l.zuOffen===0,'kleines Wrack: Laser aus der offenen Schere '+js(l));
 // 6 Aufstehen mit gespanntem Seil: alles eingefahren
 const a=await p.evaluate(async()=>{const w=G.wrecks.list.find(w=>w.type.riesig&&!w.dead);vor(w,60);G.mouse.r=true;lauf(.6);const r={vor:B.zustand};G.mouse.r=false;await G.bord.laden('s8');G.bord.aufstehen();G.step(.1);r.an=G.bord.an;r.nach=B.zustand;r.seil=B.seil.visible;const q=G.bord.D.punkte.find(q=>q.tun==='sitz');G.bord.pos.set(q.pos[0],q.y,q.pos[1]);G.step(.05);G.bord.near.act();G.step(.2);r.sitzt=G.flying;return r;});
 check(a.vor!=='bereit'&&a.an&&a.nach==='bereit'&&!a.seil&&a.sitzt,'Aufstehen fährt die Werkzeuge ein '+js(a));
 // 7 Mondorbit: Bohrer am Mondbrocken
 const g2=await hin('mond');check(g2.gebiet==='mond','Skorpion im Mondorbit '+js(g2));
 const b1=await p.evaluate(()=>{const w=window.w=G.wrecks.list.find(w=>w.type.gestein);vor(w,40);G.mouse.r=true;lauf(.8);const r={art:B.ziel&&B.ziel.art,weit:B.vor,text:B.anzeige()&&B.anzeige().text};vor(w,14);lauf(.8);const o=F.model.getObjectByName('BOHRER');r.vor=B.vor;r.fort=+B.fort.toFixed(2);r.aus=+o.position.distanceTo(B.teile.BOHRER.p).toFixed(1);r.stange=B.stange.visible;let t=0;const c=G.state.credits;while(!w.dead&&t<60){lauf(1);t++;}r.t=t;r.tot=w.dead;r.n=w.stuecke.length;r.weg=w.weg.size;r.plus=G.state.credits-c;G.mouse.r=false;lauf(1.5);r.ein=B.vor;r.heim=+o.position.distanceTo(B.teile.BOHRER.p).toFixed(2);return r;});
 check(b1.art==='bohrer'&&b1.weit===0&&/Näher ran/.test(b1.text||'')&&b1.vor===1&&b1.fort>0&&b1.aus>2&&b1.stange&&b1.tot&&b1.weg===b1.n&&b1.t>3&&b1.plus>5000&&b1.ein===0&&b1.heim===0,'Bohrer: fährt aus, räumt den Mondbrocken aus und fährt wieder ein '+js(b1));
 await ende();})().catch(e=>{console.log('ABBRUCH '+e.stack);process.exit(1);});
