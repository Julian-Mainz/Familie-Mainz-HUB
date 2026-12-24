// Teil 6 (T6-5): begehbare Schiffe – am Pad über Rampe und Schleuse an Bord, alle Räume zu Fuß erreichbar, starten vom Pilotensitz,
// im Flug aufstehen (B), durch die Schleuse ins All und zurück, landen und auf der Brücke stehen, Spielstand
// node Astro/tests/tbord.cjs low [b1|mf40|l3|s8|w56|m5|r40]
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,W}=await start(process.argv[2]||'low');await rein();
 const ids=await p.evaluate(async nur=>{const T=window.T=await import('./three.module.min.js'),m=await import('./js/daten/schiffsraeume.js');window.BORD=m.BORD;
  window.warte=async f=>{for(let i=0;i<100&&!f();i++)await new Promise(r=>setTimeout(r,200));return !!f();};
  window.lok=(x,z)=>{const m=ASTRO.bord.geparkt();m.updateWorldMatrix(true,false);return new T.Vector3(x,0,z).applyMatrix4(m.matrixWorld);};
  window.steh=(x,z)=>{const I=ASTRO.interior,q=lok(x,z);I.pos.set(q.x,0,q.z);I.pos.y=I.ground(q.x,q.z);I.vel.set(0,0,0);};
  window.blick=(x,z)=>{const I=ASTRO.interior,q=lok(x,z);ASTRO.player.yaw=Math.atan2(-(q.x-I.pos.x),-(q.z-I.pos.z));ASTRO.player.pitch=0;};
  window.lauf=t=>{const k=ASTRO.player.keys;k.add('KeyW');ASTRO.step(t);k.delete('KeyW');};
  window.tun=name=>{const B=ASTRO.bord,q=B.D.punkte.find(q=>q.tun===name);B.pos.set(q.pos[0],q.y,q.pos[1]);B.vel.set(0,0,0);ASTRO.step(.05);const l=B.near&&B.near.label;if(B.near)B.near.act();return l;};
  return Object.keys(BORD).filter(i=>!nur||i===nur);},process.argv[3]);
 for(const id of ids){
  const D=id.toUpperCase()+': ';
  // 1 Schiff aufs Pad, Rampe frei, Rumpf zu
  const s1=await p.evaluate(async id=>{const G=ASTRO,I=G.interior,st=G.state;if(st.shipAt==='space')G.flight.setShip(null);st.ships=['k1','b1','mf40','l3','s8','w56','m5','r40'];st.shipSel=id;st.shipAt='hangar';st.shipPad='C1';I.setHangarShip(id,'C1');const da=await warte(()=>G.bord.geparkt());I.setHangarShip(id,'C1');const da2=!!await G.bord.laden(id);
   const [x,z]=G.stegEnde('C1');G.inside=true;I.betreten(x,z);G.step(.1);const d=BORD[id],f=d.rampe.fuss,K=d.kammer;const q=lok(...K.mitte),zu=I.free(q.x,q.z);steh(f[0]-1.2,f[1]);blick(...K.mitte);G.step(.05);
   let fest=0,frei=0;for(let a=-12;a<=12;a+=.5)for(let b=-28;b<=28;b+=.5){const m=lok(a,b);I.free(m.x,m.z)?frei++:fest++;}const rumpf=fest>50&&frei>1000,weg=[];for(let k=0;k<=10;k++){const m=lok(f[0]-1.2+(1.2)*k/10,f[1]);weg.push(I.free(m.x,m.z));}
   return {da,da2,zu,rumpf,fest,frei,weg:weg.every(Boolean),near:I.near&&I.near.label};},id);
  check(s1.da&&s1.da2&&!s1.zu&&s1.rumpf&&s1.weg&&/Luke öffnen/.test(s1.near||''),D+'steht auf Pad C1, Luke zu, Rumpf fest, Weg zur Rampe frei '+JSON.stringify(s1));
  // 2 Luke öffnen, die Rampe hinauf in die Kammer, Schleuse, an Bord
  const s2=await p.evaluate(()=>{const G=ASTRO,I=G.interior,B=G.bord;I.near.act();G.step(2.5);const auf=B.auf;let hoch=0;for(let i=0;i<60&&!B.rein&&!B.an;i++){lauf(.2);hoch=Math.max(hoch,I.pos.y);}const rein=B.rein;G.step(2.5);const a=B.an,boden=B.pos.y;return {auf,hoch:+hoch.toFixed(2),rein,an:a,boden,inside:G.inside,frei:B.frei(B.pos.x,B.pos.z)};});
  check(s2.auf===1&&s2.rein&&s2.an&&s2.inside&&s2.frei&&s2.hoch>1,D+'Luke auf, über die Rampe in die Schleuse, an Bord '+JSON.stringify(s2));
  // 3 von der Schleuse aus ist jeder Punkt zu Fuß erreichbar, nirgends geht es ins Freie
  const s3=await p.evaluate(()=>{const B=ASTRO.bord,d=B.D,R=B.R,st=.12,auf=R.tueren.map(t=>t.auf);R.tueren.forEach(t=>{t.auf=1;});const p0=B.pos.clone(),q=[[d.kammer.mitte[0],d.kammer.mitte[1],d.kammer.y]],da=new Set(),key=(x,z,y)=>Math.round(x/st)+','+Math.round(z/st)+','+Math.round(y);const punkte=[];da.add(key(...q[0]));
   while(q.length&&punkte.length<90000){const [x,z,y]=q.pop();punkte.push([x,z,y]);for(const [dx,dz] of [[st,0],[-st,0],[0,st],[0,-st]]){B.pos.set(x,y,z);if(!B.frei(x+dx,z+dz))continue;const h=B.boden(x+dx,z+dz,y);if(h==null)continue;const k=key(x+dx,z+dz,h);if(da.has(k))continue;da.add(k);q.push([x+dx,z+dz,h]);}}
   const fehlt=d.punkte.filter(q=>!punkte.some(([x,z,y])=>Math.hypot(x-q.pos[0],z-q.pos[1])<q.r&&Math.abs(y-q.y)<1)).map(q=>q.tun),sitz=punkte.some(([x,z])=>Math.hypot(x-d.sitz.pos[0],z-d.sitz.pos[1])<.3),raum=d.raeume.filter(r=>!punkte.some(([x,z,y])=>z>r.z[0]&&z<r.z[1]&&(!r.y||Math.abs(y-r.y)<2))).map(r=>r.name);
   B.pos.copy(p0);R.tueren.forEach((t,i)=>{t.auf=auf[i];});return {n:punkte.length,fehlt,sitz,raum};});
  check(s3.n>200&&!s3.fehlt.length&&!s3.raum.length&&s3.sitz,D+'alle Räume und Geräte zu Fuß erreichbar '+JSON.stringify(s3));
  // 4 Anzug laden, Würfel nach Füllstand, Schilder beim Halten von F, Spielstand steht am Steg
  const s4=await p.evaluate(()=>{const G=ASTRO,B=G.bord,st=G.state;st.o2=.4;st.akku=1;const l=tun('anzug'),voll=st.o2===1&&G.akkuAnteil()>.99;st.cargo={n:0,value:0};G.step(.1);const n=()=>B.R.wuerfel.reduce((a,w)=>a+w.im.count,0),leer=n();st.cargo.n=G.flight.cap;G.step(.1);const ganz=n();st.cargo={n:0,value:0};const sch=B.schilder().map(c=>c.text);G.save();const g=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));return {l,voll,leer,ganz,sch,inside:g.inside&&[g.inside.x,g.inside.z],steg:G.stegEnde('C1').slice(0,2),fl:g.flying};});
  check(s4.voll&&s4.leer===0&&(["l3","m5"].includes(id)||s4.ganz>=8)&&s4.sch.length&&s4.inside&&Math.hypot(s4.inside[0]-s4.steg[0],s4.inside[1]-s4.steg[1])<.1&&!s4.fl,D+'Anzug laden, Ladung sichtbar, Schilder, Spielstand am Steg '+JSON.stringify(s4));
  // 5 hinaus über die Schleuse und die Rampe hinunter aufs Pad
  const s5=await p.evaluate(()=>{const G=ASTRO,B=G.bord,I=G.interior;const l=tun('luke');G.step(2.5);const an=B.an,oben=I.pos.y;const f=B.D.rampe.fuss;blick(f[0]-2,f[1]);for(let i=0;i<40&&I.pos.y>.05;i++)lauf(.2);lauf(.4);const p=B.lokal(I.pos.x,I.pos.z);return {l,an,oben:+oben.toFixed(2),unten:+I.pos.y.toFixed(2),dr:I.draussen&&I.draussen.pad};});
  check(/Luke öffnen/.test(s5.l||'')&&!s5.an&&s5.oben>1&&s5.unten===0&&s5.dr==='C1',D+'Luke auf, Rampe hinunter aufs Pad '+JSON.stringify(s5));
  // 6 wieder an Bord, auf den Pilotensitz und starten
  const s6=await p.evaluate(id=>{const G=ASTRO,B=G.bord,K=BORD[id].kammer.mitte;B.anBord(id,K[0],K[1],false);G.step(.3);const l=tun('sitz');G.step(.3);return {l,an:B.an,fly:G.flying,inside:G.inside,at:G.state.shipAt,view:G.flight.view};},id);
  check(/starten/.test(s6.l||'')&&!s6.an&&s6.fly&&!s6.inside&&s6.at==='space'&&s6.view==='cockpit',D+'vom Pilotensitz gestartet '+JSON.stringify(s6));
  // 7 im All aufstehen (B), Spielstand bleibt „am Steuer“, das Schiff hält die Position
  await p.evaluate(async()=>{const G=ASTRO,F=G.flight;F.place(G.station.group.localToWorld(new T.Vector3(0,60,-420)),2.2,.2);G.player.vel.set(0,0,0);G.step(.1);await warte(()=>G.bord.modell(F.model));});await p.keyboard.press('KeyB');
  const s7=await p.evaluate(()=>{const G=ASTRO,B=G.bord,F=G.flight,h=F.holder.position.clone();lauf(.3);G.player.yaw=0;lauf(1);const c=G.camera.position.distanceTo(h);G.save();const g=JSON.parse(localStorage.getItem('astro-aufraeumen-v1'));return {an:B.an,all:B.imAll,fly:G.flying,inside:G.inside,weg:+F.holder.position.distanceTo(h).toFixed(3),cam:+c.toFixed(1),L:F.L,gFly:g.flying,gIn:g.inside,gfx:!!G.gfx.inside};});
  check(s7.an&&s7.all&&!s7.fly&&s7.inside&&s7.weg===0&&s7.cam<s7.L/2+2&&s7.gFly&&!s7.gIn&&!s7.gfx,D+'im All vom Sitz aufgestanden '+JSON.stringify(s7));
  // 8 durch die Schleuse ins All, wieder hinein, Platz nehmen
  const s8=await p.evaluate(()=>{const G=ASTRO,B=G.bord,F=G.flight;const l=tun('luke');G.step(.3);const r={l,an:B.an,inside:G.inside,fly:G.flying,sicht:F.holder.visible,ein:F.canEnter(),nah:B.lukeNah()};return r;});await p.keyboard.press('KeyE');
  const s8b=await p.evaluate(()=>{const G=ASTRO,B=G.bord;G.step(.3);const r={an:B.an,all:B.imAll,z:+B.pos.z.toFixed(2),frei:B.frei(B.pos.x,B.pos.z)};r.l=tun('sitz');G.step(.2);r.fly=G.flying;r.inside=G.inside;return r;});
  check(/ins All/.test(s8.l||'')&&!s8.an&&!s8.inside&&!s8.fly&&s8.sicht&&s8.ein&&s8.nah&&s8b.an&&s8b.all&&s8b.frei&&s8b.fly&&!s8b.inside,D+'durch die Schleuse ins All und zurück ans Steuer '+JSON.stringify({s8,s8b}));
  // 9 landen: Astro steht auf der Brücke und kann direkt aufs Pad
  await p.evaluate(()=>{const G=ASTRO,F=G.flight;F.place(G.station.padPunkt('C1',24).add(new T.Vector3(8,0,6)),0,0);G.player.vel.set(0,0,0);G.step(.05);});await p.keyboard.press('KeyE');await W(100);
  const s9=await p.evaluate(()=>{const G=ASTRO,B=G.bord,I=G.interior;G.step(6);const r={an:B.an,all:B.imAll,pad:G.state.shipPad,at:G.state.shipAt,near:B.near&&B.near.label};r.l=tun('direkt');G.step(.2);r.an2=B.an;r.dr=I.draussen&&I.draussen.pad;r.sicht=I.hangarShip.visible;return r;});
  check(s9.an&&!s9.all&&s9.pad==='C1'&&s9.at==='hangar'&&/Platz nehmen/.test(s9.near||'')&&/Direkt/.test(s9.l||'')&&!s9.an2&&s9.dr==='C1'&&s9.sicht,D+'gelandet, auf der Brücke aufgestanden, direkt aufs Pad ausgestiegen '+JSON.stringify(s9));
 }
 await ende();})();
