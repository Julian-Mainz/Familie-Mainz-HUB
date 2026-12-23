// Teil 12 (T12-5): Wal W56 – vier Schiffsdrohnen (starten, sammeln, abliefern, heimkommen), Recycler an Bord mit 10 % Gebühr,
// Bedienung vom Drohnendeck und vom Laderaum aus, 500 Kisten im Laderaum
// node Astro/tests/twal.cjs low
const {start}=require('./kopf.cjs');const js=JSON.stringify;
(async()=>{const {p,check,ende}=await start(process.argv[2]||'low');await p.click('#b-play');
 const da=await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;const G=window.G=ASTRO,T=window.T=await import('./three.module.min.js'),F=window.F=G.flight,st=window.st=G.state,W=window.B=G.walbord;G.player.locked=true;G.paused=false;st.intro=true;st.credits=1000;st.ships=['w56'];st.shipSel='w56';st.unlocked=3;st.cargo={n:0,value:0};if(G.inside)G.exitStation();document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);
  window.warte=async f=>{for(let i=0;i<150&&!f();i++)await new Promise(r=>setTimeout(r,200));return !!f();};window.lauf=(t,dt=.05)=>{for(let i=0;i<t/dt;i++){G.paused=false;G.player.vel.set(0,0,0);G.step(dt,dt);}};
  window.tun=name=>{const B=G.bord,q=B.D.punkte.find(q=>q.tun===name);B.pos.set(q.pos[0],q.y,q.pos[1]);B.vel.set(0,0,0);G.step(.05);const l=B.near&&B.near.label;if(B.near)B.near.act();return l;};
  st.shipAt='space';F.setShip('w56');const s=window.S=G.world.sectors[2];if(!s.built)s.build();F.place(s.center.clone().add(new T.Vector3(0,12,s.def.r*1.3)),0,0);F.board();const ok=await warte(()=>F.model.userData.quelle==='glb');lauf(.1);return {ok,id:F.id,n:B.drohnen.length,st:B.drohnen.map(d=>d.st).join()};});
 check(da.ok&&da.id==='w56'&&da.n===4&&da.st==='ruht,ruht,ruht,ruht','Wal im All, vier Drohnen auf den Flossen '+js(da));
 // 1 Pilotenauge auf dem Podest, Saugpunkt am Maul
 const m=await p.evaluate(()=>{const l=F.model.getObjectByName('LUKE').parent;F.holder.updateMatrixWorld(true);const q=v=>l.worldToLocal(v.clone().applyMatrix4(F.holder.matrixWorld)).toArray().map(x=>+x.toFixed(2));return {sitz:q(F.seat),duese:q(F.nozzle),L:+F.L.toFixed(1),cap:F.cap,rate:F.rate,platz:B.drohnen.every(d=>d.o.position.distanceTo(d.platz)<.02)};});
 check(js(m.sitz)==='[0,10,22.4]'&&js(m.duese)==='[0,5,28.2]'&&m.L===56&&m.cap===250000&&m.rate===1100&&m.platz,'Sitz, Maul und Drohnenplätze am Modell '+js(m));
 // 2 Taste G: alle vier starten, sammeln und liefern ab, keine fliegt durch den Rumpf
 await p.keyboard.press('KeyG');
 const d=await p.evaluate(()=>{const l0=S.left,t0=st.stat.drone||0,l=F.model.getObjectByName('LUKE').parent,v=new T.Vector3();lauf(2.5);const r={draussen:B.draussen,weg:B.drohnen.every(d=>!d.o.visible&&d.m.visible)};let rumpf=0,max=0;const zust=new Set();for(let i=0;i<700;i++){lauf(.05);for(const d of B.drohnen){zust.add(d.st);l.worldToLocal(v.copy(d.m.position));if(!['ruht','start','landet'].includes(d.st)){if(Math.abs(v.x)<7&&v.y>2&&v.y<13&&Math.abs(v.z)<26)rumpf++;max=Math.max(max,d.m.position.distanceTo(F.holder.position));}}}
  const load=B.drohnen.reduce((a,d)=>a+d.load,0);return {...r,rumpf,max:Math.round(max),cargo:st.cargo.n,load,weniger:l0-S.left,wert:Math.round(st.cargo.value),stat:(st.stat.drone||0)-t0,zust:[...zust].sort().join()};});
 check(d.draussen===4&&d.weg&&d.cargo>=2000&&d.cargo+d.load>=d.weniger/* das Feld füllt sich dabei nach */&&d.cargo+d.load-d.weniger<2500&&d.wert>0&&d.stat>0&&d.max<200&&/heim.*hin.*landet.*ruht.*saugt.*start/.test(d.zust),'Drohnen starten, sammeln rund ums Schiff und füllen den Laderaum '+js(d));check(d.rumpf<15,'Drohnen fliegen am Rumpf vorbei ('+d.rumpf+')');
 // 3 Taste G noch einmal: alle kommen heim und stehen wieder auf der Flosse
 await p.keyboard.press('KeyG');const h=await p.evaluate(()=>{let t=0;while(B.draussen&&t<25){lauf(.5);t+=.5;}return {t,los:B.los,da:B.drohnen.every(d=>d.o.visible&&!d.m.visible&&!d.load),summe:st.cargo.n};});
 check(!h.los&&h.da&&h.t<25&&h.summe>=d.cargo+d.load,'Rückruf: alle vier mit ihrer Ladung zurück an Bord '+js(h));
 // 4 Recycler: verkauft alles, 10 % Gebühr
 await p.evaluate(()=>{st.cargo={n:20000,value:50000};window.C=st.credits;window.V=st.stat.sold||0;});await p.keyboard.press('KeyR');
 const r=await p.evaluate(()=>{const an=B.recyceln;lauf(1);const halb=st.cargo.n;lauf(5);return {an,halb,n:st.cargo.n,plus:st.credits-C,sold:st.stat.sold-V};});await p.keyboard.press('KeyR');const aus=await p.evaluate(()=>B.recyceln);
 check(r.an&&r.halb>10000&&r.halb<18000&&!r.n&&r.plus>=44990&&r.plus<=45200/* Miete der Bewohner läuft weiter */&&r.sold===20000&&!aus,'Recycler an Bord verkauft die Ladung, 10 % Gebühr '+js({r,aus}));
 // 5 voller Laderaum: keine Drohne startet, mit Recycler schon
 const v=await p.evaluate(()=>{st.cargo={n:F.cap,value:F.cap*2};B.drohnenTaste();lauf(.6);const a=B.los,n=B.draussen;B.recyclerTaste();B.drohnenTaste();lauf(2.5);const r={a,n,los:B.los,draussen:B.draussen};B.recyclerTaste();return r;});
 check(!v.a&&!v.n&&v.los&&v.draussen===4,'voller Laderaum: Drohnen bleiben, mit Recycler fliegen sie '+js(v));
 // 6 Sprung weit weg: Drohnen sind an Bord statt verloren
 const s=await p.evaluate(()=>{st.cargo={n:0,value:0};lauf(5);const load=B.drohnen.reduce((a,d)=>a+d.load,0)+st.cargo.n;F.place(new T.Vector3(150,60,-1900),0,0);lauf(.1);B.los=false;lauf(.1);return {load,n:st.cargo.n,draussen:B.draussen};});
 check(!s.draussen&&s.n===s.load,'nach einem Sprung sind alle Drohnen wieder an Bord '+js(s));
 // 7 an Bord: Leitstand und Recycler bedienen, Kisten nach Füllstand, nur das eigene Deck gezeichnet
 const b=await p.evaluate(async()=>{F.place(S.center.clone().add(new T.Vector3(0,12,S.def.r*1.3)),0,0);lauf(.1);await G.bord.laden('w56');st.cargo={n:125000,value:1000};G.bord.aufstehen();await new Promise(r=>setTimeout(r,200));G.step(.1);const R=G.bord.R,n=()=>{const m=new Map();R.wuerfel.forEach(w=>m.set(w.nr[0],w.im.count));return [...m.values()].reduce((a,b)=>a+b,0);},sicht=()=>R.decks.map(k=>k.o.visible).join();
  const o={an:G.bord.an,halb:n()};o.d=tun('drohnen');o.oben=sicht();lauf(4);o.los=B.draussen;o.d2=G.bord.near&&G.bord.near.label;o.r=tun('recycler');G.step(.1);o.unten=sicht();lauf(2);o.rest=st.cargo.n;o.rec=B.recyceln;o.leerer=n();st.cargo={n:250000,value:1000};B.recyceln=false;G.step(.1);o.voll=n();B.los=false;tun('sitz');G.step(.2);o.fly=G.flying;return o;});
 check(b.an&&b.halb===250&&b.voll===500&&b.leerer<250&&/losschicken/.test(b.d||'')&&b.los===4&&/zurückrufen/.test(b.d2||'')&&/10 % Gebühr/.test(b.r||'')&&b.rec&&b.rest<125000&&b.oben==='false,true'&&b.unten==='true,false'&&b.fly,'vom Drohnendeck und Laderaum bedient, 500 Kistenplätze, ein Deck sichtbar '+js(b));
 // 8 Landen mit fliegenden Drohnen: Ladung kommt mit und wird abgegeben
 const l=await p.evaluate(()=>{st.cargo={n:1000,value:3000};B.los=true;lauf(6);const c=st.credits,pad=G.interior.freiesPad('w56');F.place(G.station.padPunkt(pad,24).add(new T.Vector3(8,0,6)),0,0);G.player.vel.set(0,0,0);G.step(.05);return {c,pad,kann:F.canLand()};});await p.keyboard.press('KeyE');
 const l2=await p.evaluate(()=>{G.step(6);return {at:st.shipAt,pad:st.shipPad,n:st.cargo.n,plus:st.credits,draussen:B.draussen,los:B.los};});
 check(l.kann===l.pad&&/^[CD]1$/.test(l.pad)&&l2.at==='hangar'&&!l2.n&&!l2.draussen&&!l2.los,'gelandet auf Pad '+l.pad+', Drohnen an Bord, Ladung abgegeben '+js({l,l2}));
 await ende();})().catch(e=>{console.log('ABBRUCH '+e.stack);process.exit(1);});
