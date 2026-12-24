// Ausrüstung (Schritt 5): jedes Werkzeug hat seinen besten Fall, Anzug-Akku mit Notruf, Fundstücke, gepanzerte Wracks
// node Astro/tests/twerkzeug.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);
  Object.assign(st.up,{vac:1,beam:1,nade:1,laser:1,boom:1,bag:3});st.charges=5;st.credits=100000;st.schrott={nachT:1e9,ereignisT:1e9,letzte:''};G.ui.hotbar();
  // Hilfen: zielen und Werkzeug halten
  window.__ziel=(p,dist,von)=>{const d=(von||G.player.pos).clone().sub(p);if(d.lengthSq()<1e-6)d.set(1,0,0);d.normalize();G.player.pos.copy(p).addScaledVector(d,dist);G.player.vel.set(0,0,0);const t=p.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z);G.player.pitch=Math.asin(t.y);G.player.look();G.camera.position.copy(G.player.pos);};
  window.__halten=(tool,sek,taste='l')=>{G.tools.select(tool);G.tools.cur=tool;G.mouse[taste]=true;for(let i=0;i<sek*20;i++){G.player.vel.set(0,0,0);G.step(0.05);}G.mouse[taste]=false;G.step(0.05);};
  const s=G.world.sectors[0];G.player.pos.copy(s.center);for(let i=0;i<20&&!s.built;i++)G.step(0.2);});

 // 1 Kescher: Goldbolzen heil, Saugi zerkratzt ihn
 const gold=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0],g=[];for(let i=0;i<s.n&&g.length<3;i++)if(s.alive[i]&&s.kind[i]===4)g.push(i);
  const v0=st.bag.value;G.tools.grab(s,[g[0]],40,'vac');const vSaugi=st.bag.value-v0;const v1=st.bag.value;G.tools.grab(s,[g[1]],40,'net');const vKescher=st.bag.value-v1;
  // echter Kescher-Schwung auf den dritten
  const T=s.pos.subarray(g[2]*3,g[2]*3+3),pt=G.player.pos.clone().set(T[0],T[1],T[2]);__ziel(pt,2,s.center.clone().add(pt.clone().sub(s.center).multiplyScalar(2)));const heil0=st.stat.goldHeil||0;__halten('net',0.1);
  return {vSaugi,vKescher,schwung:!s.alive[g[2]],heil:(st.stat.goldHeil||0)-heil0};});
 check(gold.vKescher===40&&gold.vSaugi===10&&gold.schwung&&gold.heil===1,'Kescher: Goldbolzen voller Wert, Saugi zerkratzt ihn '+JSON.stringify(gold));

 // 2 Sternsplitter nur mit dem Kescher
 const stern=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];st.bag.n=0;st.bag.value=0;__ziel(s.sterne[0].p,2.5,s.center);__halten('vac',0.5);const mitSaugi=st.found.includes(0);__ziel(s.sterne[0].p,2.5,s.center);__halten('net',0.1);return {mitSaugi,mitKescher:st.found.includes(0)};});
 check(!stern.mitSaugi&&stern.mitKescher,'Sternsplitter: Saugi zu grob, Kescher fängt ihn '+JSON.stringify(stern));

 // 3 Saugi lässt Solarpanels liegen, Traktorstrahl holt sie aus 20 m
 const panel=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];st.bag.n=0;let i=-1;
  // ein Panel mitten in einer Schrottwolke: das dichteste von 150, gezählt werden kleine Teile in 4 m
  const dicht=j=>{let n=0;for(let k=0;k<s.n;k++)if(k!==j&&s.alive[k]&&s.kind[k]!==3&&Math.hypot(s.pos[k*3]-s.pos[j*3],s.pos[k*3+1]-s.pos[j*3+1],s.pos[k*3+2]-s.pos[j*3+2])<4)n++;return n;};
  for(let j=0,best=-1,zahl=0;j<s.n&&zahl<150;j++)if(s.alive[j]&&s.kind[j]===3){zahl++;const d=dicht(j);if(d>best){best=d;i=j;}}
 
  const T=s.pos.subarray(i*3,i*3+3),pt=G.player.pos.clone().set(T[0],T[1],T[2]);const c0=st.stat.caught;__ziel(pt,3,s.center);__halten('vac',1.5);
  const saugi={liegt:!!s.alive[i],gesaugt:st.stat.caught-c0};st.bag.n=0;__ziel(pt,20,s.center.clone().add(pt.clone().sub(s.center).multiplyScalar(3)));__halten('beam',2.5);return {saugi,traktor:!s.alive[i]};});
 check(panel.saugi.liegt&&panel.saugi.gesaugt>5&&panel.traktor,'Saugi saugt Kleinkram, lässt das Solarpanel liegen; Traktorstrahl holt es aus 20 m '+JSON.stringify(panel));

 // 4 Netzgranate bündelt trotz vollem Rucksack, Saugi holt das Paket ein
 const netz=await p.evaluate(()=>{const G=ASTRO,st=G.state,s=G.world.sectors[0];st.bag.n=G.cap();const vor=s.left;__ziel(s.center,16,s.center.clone().add(new G.player.pos.constructor(0,0,40)));G.tools.nadeCool=0;__halten('nade',0.05,'r');for(let i=0;i<40;i++)G.step(0.05);
  const pk=G.funde.list.find(f=>f.art==='paket');if(!pk)return {paket:false,bag:st.bag.n};const n=pk.n;st.bag.n=0;const tot=st.total;__ziel(pk.p,4,G.player.pos);__halten('vac',2);
  return {paket:true,n,gebuendelt:vor-s.left,bag:st.bag.n,total:st.total-tot,weg:!G.funde.list.includes(pk)};});
 check(netz.paket&&netz.n>=4&&netz.gebuendelt>=netz.n&&netz.weg&&netz.bag>=netz.n,'Netzgranate: Paket bei vollem Rucksack, Saugi holt es ein '+JSON.stringify(netz));

 // 5/6 Gepanzertes Wrack: Laser kaum, Sprengladung knackt, dann Laser voll; Segmente mit dem Traktorstrahl bergen
 const wrack=await p.evaluate(()=>{const G=ASTRO,st=G.state,UP=G.tools.constructor;G.wrecks.ensure();const w=G.wrecks.list.find(x=>x.sec===0);w.panzer=true;if(!w.platten)G.wrecks.panzerung(w);w.hp=w.max=1e6;
  const aus=w.c.clone().sub(G.world.sectors[0].center).normalize();__ziel(w.c,w.r+10,w.c.clone().addScaledVector(aus,50));const h0=w.hp;__halten('laser',1);const mitPanzer=h0-w.hp;
  __ziel(w.c,w.r+6,w.c.clone().addScaledVector(aus,50));const c0=st.charges;__halten('charge',0.05);const gesetzt=c0-st.charges;G.player.pos.addScaledVector(aus,30);for(let i=0;i<80;i++)G.step(0.05);const geknackt=!w.panzer&&st.wreckOpen.includes(w.id);
  __ziel(w.c,w.r+10,w.c.clone().addScaledVector(aus,50));const h1=w.hp;__halten('laser',1);const ohne=h1-w.hp;
  w.hp=1;__halten('laser',0.3);const seg=G.funde.list.filter(f=>f.art==='seg');const cr=st.credits;let geborgen=0;
  for(const f of seg){f.v.set(0,0,0);__ziel(f.p,15,G.player.pos);__halten('beam',1.5);if(!G.funde.list.includes(f))geborgen++;}
  return {mitPanzer:Math.round(mitPanzer),ohne:Math.round(ohne),gesetzt,geknackt,weg:st.wrecks.includes(w.id),seg:seg.length,geborgen,plus:st.credits-cr};});
 check(wrack.mitPanzer>0&&wrack.ohne>wrack.mitPanzer*8&&wrack.gesetzt===1&&wrack.geknackt,'Gepanzertes Wrack: Laser nur ein Zehntel, Ladung knackt, dann voller Schnitt '+JSON.stringify(wrack));
 check(wrack.weg&&wrack.seg>=4&&wrack.geborgen===wrack.seg&&wrack.plus>0,'Schneidlaser zerlegt in Segmente, Traktorstrahl birgt sie '+JSON.stringify(wrack));
 const spreng=await p.evaluate(()=>{const G=ASTRO,st=G.state;const w=G.wrecks.list.find(x=>x.sec===0);const cr=st.credits,seg0=G.funde.list.length;w.panzer=false;G.wrecks.damage(w,w.hp+1,true);return {plus:st.credits-cr,soll:Math.floor(w.reward*0.6),seg:G.funde.list.length-seg0};});
 check(spreng.plus===spreng.soll&&spreng.seg===0,'Sprengladung zerlegt ganz: 60 % sofort, keine Segmente '+JSON.stringify(spreng));

 // 7 Anzug-Akku: Verbrauch, leer = treiben, Werkzeuge aus (Kescher geht), Notruf mit Gebühr, Laden
 const akku=await p.evaluate(()=>{const G=ASTRO,st=G.state,k=G.player.keys,s=G.world.sectors[0];st.bag.n=0;G.player.pos.copy(s.center).add(new G.player.pos.constructor(0,40,0));st.akku=3;G.player.yaw=0;G.player.pitch=0;
  k.add('KeyW');for(let i=0;i<120;i++)G.step(0.05);const v=G.player.vel.length();k.delete('KeyW');G.ui.hud(1);
  const anzeige=document.getElementById('h-akku').textContent,leer=document.getElementById('h-akkubox').classList.contains('leer'),prompt=document.getElementById('prompt').innerHTML;
  G.tools.select('vac');G.mouse.l=true;G.step(0.05);const saugt=G.tools.sucking;G.mouse.l=false;G.step(0.05);
  return {akku:st.akku,v:+v.toFixed(2),max:8,anzeige,leer,prompt:/Notruf/.test(prompt),saugt,gebuehr:G.notrufGebuehr(),cr:st.credits,strom:st.stat.strom||0};});
 check(akku.akku===0&&akku.v<akku.max*0.25&&akku.anzeige==='0 %'&&akku.leer&&akku.prompt&&!akku.saugt,'Akku leer: nur noch treiben, Saugi aus, Anzeige und Hinweis '+JSON.stringify(akku));
 await p.keyboard.press('KeyN');await W(1300);
 const not=await p.evaluate(()=>{const G=ASTRO,st=G.state;return {inside:G.inside,akku:st.akku,max:G.akkuMax(),cr:st.credits,n:st.stat.notruf,strom:st.stat.strom||0};});
 check(not.inside&&not.akku===not.max&&akku.cr-not.cr-(not.strom-akku.strom)===akku.gebuehr&&Math.abs(not.strom-akku.strom-not.max*0.75*0.15)<=1&&not.n===1,'Taste N: Notruf holt in die Station, Gebühr bezahlt, Akku voll '+JSON.stringify(not));
 const lade=await p.evaluate(async()=>{const G=ASTRO,st=G.state,m=await import('./js/station.js');G.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);G.player.pos.copy(m.AIRLOCK).add(new G.player.pos.constructor(8,0,0));st.akku=10;for(let i=0;i<40;i++)G.step(0.05);const geladen=st.akku;
  st.up.akku=2;G.afterBuy('akku');return {geladen:Math.round(geladen),max:G.akkuMax(),voll:st.akku};});
 check(lade.geladen>=35&&lade.max===250&&lade.voll===250,'Laden an der Schleuse, größerer Akku bei Werner '+JSON.stringify(lade));

 // 8 Fundstücke überleben das Speichern
 const sp=await p.evaluate(async()=>{const G=ASTRO,S=await import('./js/save.js');G.funde.paket(G.player.pos.clone().add(new G.player.pos.constructor(0,0,-20)),12,12,30,1);G.funde.segment(G.player.pos.clone().add(new G.player.pos.constructor(5,0,-20)),500,'tank',1.5);G.save();const o=S.load();const n=G.funde.list.length;G.funde.laden(o.funde);return {gespeichert:o.funde.length,vorher:n,nachher:G.funde.list.length,v:o.v};});
 check(sp.gespeichert===sp.vorher&&sp.nachher===sp.vorher&&sp.v===10,'Netzpakete und Segmente stehen im Spielstand '+JSON.stringify(sp));

 if(SHOTS){
  for(const id of ['net','vac','beam','nade','laser','charge']){
   await p.evaluate(id=>{const G=ASTRO,s=G.world.sectors[0];G.player.pos.copy(s.center).add(new G.player.pos.constructor(-18,4,-22));const t=s.center.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-t.x,-t.z)+0.25;G.player.pitch=-0.05;G.player.look();G.camera.position.copy(G.player.pos);
    G.tools.select(id);G.tools.cur=id;G.tools.nadeCool=0;G.tools.swingT=1;G.tools.swapT=1;G.tools.update(0.016,false,false);G.gfx.setViewModel(G.tools.vs,G.tools.vc);G.gfx.showViewModel(true);G.tools.render(G.renderer,G.camera.aspect,G.camera.fov);
    document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,3);G.gfx.render();},id);
   await p.screenshot({path:`/home/claude/t/zst/s5-${id}.png`});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));
  }
  // Welt: gepanzertes Wrack, Netzpaket, Segmente
  await p.evaluate(()=>{const G=ASTRO;G.wrecks.ensure();const w=G.wrecks.list.find(x=>x.sec===0);w.panzer=true;if(!w.platten)G.wrecks.panzerung(w);const V=G.player.pos.constructor;
   const ab=w.c.clone().add(new V(w.r*1.6+8,w.r*0.3,w.r*1.6+8));G.player.pos.copy(ab);const t=w.c.clone().sub(ab).normalize();G.player.yaw=Math.atan2(-t.x,-t.z);G.player.pitch=Math.asin(t.y);G.player.look();G.camera.position.copy(ab);
   const r=new V().crossVectors(t,new V(0,1,0)).normalize();G.funde.paket(ab.clone().addScaledVector(t,9).addScaledVector(r,-4).add(new V(0,-1.5,0)),60,60,150,0);for(let i=0;i<3;i++)G.funde.segment(ab.clone().addScaledVector(t,12+i*3).addScaledVector(r,4+i*1.5).add(new V(0,i-1,0)),400,'stufe',1.3);
   G.tools.select('beam');G.gfx.showViewModel(true);G.tools.update(0.016,false,false);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,3);G.gfx.render();});
  await p.screenshot({path:'/home/claude/t/zst/s5-welt.png'});
 }
 await ende();})();
