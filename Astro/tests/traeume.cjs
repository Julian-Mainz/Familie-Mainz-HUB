// Station innen: Quartier, Leitstelle, Läden, Drohnenbucht, Atrium/Café, Aussichtsdeck, Schauraum, Wohnflügel, Bewohner (Koordinaten der Raumvorlagen, kopf.cjs rechnet sie in die Station um)
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
(async()=>{const {p,check,W,rein,walk,near,ende}=await start(Q);
 await rein();await p.evaluate(()=>{const G=ASTRO;G.state.total=123456;G.state.found=[0,2,5];});
 // Quartier
 const q=await walk(-42,6.5,0,['KeyW'],4);check(q[2]<13&&q[0]>-18&&q[0]<-8,'Vom Kabinengang ins Quartier '+JSON.stringify(q));
 const qi=await p.evaluate(()=>{const I=ASTRO.interior;I.updateStars();return {sterne:I.starSlots.length,an:I.starSlots.filter(s=>s.material.emissiveIntensity>0).length,tafel:I.tafeln.length};});check(qi.sterne===8&&qi.an===3&&qi.tafel===1,'Vitrine und Fortschrittstafel '+JSON.stringify(qi));
 check(/Erfolge/.test(await near(-9.5,10.4)||''),'Erfolge am Schreibtisch');
 // Leitstelle: Galerie, Treppe, Geländer, Kowalski
 const up=await walk(-3.4,45.5,Math.PI,['KeyW'],5);check(up[1]===3.6&&up[2]>52,'Treppe auf die Galerie '+JSON.stringify(up));
 const rl=await walk(-4,63.5,Math.PI/2,['KeyW'],3);check(rl[0]>-7.7&&rl[1]===3.6,'Galerie-Geländer hält '+JSON.stringify(rl));
 const sd=await walk(-10,58,-Math.PI/2,['KeyW'],3);check(sd[0]<-8.4&&sd[1]===0,'Galerie von unten nicht begehbar '+JSON.stringify(sd));
 check(/Kowalski/.test(await near(-15,50.4)||''),'Kowalski ansprechbar');
 // Läden
 const wt=await walk(-20,23.5,Math.PI/2,['KeyW'],4);check(wt[0]>-24,'Werners Theke hält');check(/Werner/.test(await near(-23,23.5)||''),'Werner über die Theke');
 await p.keyboard.press('KeyE');await W(300);check(/werner/i.test(await p.evaluate(()=>document.getElementById('s-title').textContent)),'Werners Laden öffnet');await p.keyboard.press('Escape');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.dialogOpen=false;document.querySelectorAll('#pause,#clicktip,#dialog').forEach(e=>e.hidden=true);});
 await near(-23,36.5);await p.evaluate(()=>{ASTRO.state.credits=50000;});await p.keyboard.press('KeyE');await W(300);
 const rm=await p.evaluate(async()=>{const G=ASTRO,q=s=>document.querySelector(s);q('[data-buy="laser"]').click();await new Promise(r=>setTimeout(r,50));q('[data-buy="boom"]').click();await new Promise(r=>setTimeout(r,50));q('[data-charge="5"]').click();return {laser:G.state.up.laser,boom:G.state.up.boom,ch:G.state.charges,t:q('#s-title').textContent};});
 check(rm.laser===1&&rm.boom===1&&rm.ch===5&&rm.t==='Rumms','Bei Rumms gekauft '+JSON.stringify(rm));await p.keyboard.press('Escape');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.dialogOpen=false;document.querySelectorAll('#pause,#clicktip,#dialog').forEach(e=>e.hidden=true);});
 // Drohnenbucht (südlich vom Atrium, Stationskoordinaten)
 check(/Hank/.test(await near(-7.2,277)||''),'Hank in der Drohnenbucht ansprechbar');
 // Atrium, Café, Deck, Schauraum
 const g1=await walk(0,20,Math.PI,['KeyW'],3);check(g1[1]===-1.2,'Hinunter in die Holo-Mitte');
 const cf=await walk(13.5,37,Math.PI,['KeyW'],4);check(cf[2]<41.4,'Café-Theke hält '+JSON.stringify(cf));
 check(/Luxx/.test(await near(28.4,48)||''),'Luxx an der Beratung');
 const lt=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.platz(...I.ausVorlage(29.5,48));G.player.yaw=Math.PI/2;G.player.keys.add('KeyW');G.step(3);G.player.keys.delete('KeyW');return I.inVorlage(I.pos.x,I.pos.y,I.pos.z)[0];});check(lt>26.7,'Beratungstheke hält');
 // Wohnflügel und Bewohner
 const wege=await p.evaluate(async()=>{const {ETAGEN}=await import('./js/daten/raeume.js'),I=ASTRO.interior;let schlecht=0;for(const b of I.bewohner){for(let k=0;k<b.weg.length-1;k++){const [ax,az]=b.weg[k],[bx,bz]=b.weg[k+1],L=Math.hypot(bx-ax,bz-az);for(let t=0;t<=L;t+=0.1){const x=ax+(bx-ax)*t/L,z=az+(bz-az)*t/L;if(!I.koll.frei(x,z,0.4,ETAGEN[b.etage]+1)||!I.free(x,z,b.etage))schlecht++;}}}return {schlecht,n:I.bewohner.length};});
 check(wege.schlecht===0&&wege.n===6,'6 Bewohner, alle Wege frei '+JSON.stringify(wege));
 const lauf=await p.evaluate(async()=>{const {ETAGEN}=await import('./js/daten/raeume.js'),G=ASTRO,I=G.interior;I.platz(...I.ausVorlage(0,3));const s0={};I.bewohner.forEach(b=>s0[b.id]=b.strecke);let fest=0;for(let i=0;i<1200;i++){G.step(0.1);if(i%10===0)I.bewohner.forEach(b=>{if(!I.koll.frei(b.x,b.z,0.3,ETAGEN[b.etage]+1))fest++;});}const r={};I.bewohner.forEach(b=>r[b.id]=Math.round(b.strecke-s0[b.id]));return {r,fest};});
 check(lauf.r.crew1>40&&lauf.r.crew2>40&&lauf.r.doc>25&&lauf.r.frachtbot>60&&lauf.fest===0,'Bewohner laufen 2 Minuten ohne Hängenbleiben '+JSON.stringify(lauf));
 const warte=await p.evaluate(()=>{const G=ASTRO,I=G.interior,b=I.bewohner.find(x=>x.id==='frachtbot');const [p0,p1]=b.weg;b.x=(p0[0]+p1[0])/2;b.z=p0[1];b.i=1;b.warte=0;I.platz(b.x+1.1*Math.sign(p1[0]-p0[0]),b.z,b.etage);const s0=b.strecke;for(let i=0;i<30;i++)G.step(0.1);const s1=b.strecke;I.platz(...I.ausVorlage(0,3));for(let i=0;i<30;i++)G.step(0.1);return {gewartet:+(s1-s0).toFixed(2),weiter:+(b.strecke-s1).toFixed(2)};});
 check(warte.gewartet<0.2&&warte.weiter>2,'Frachtbot wartet auf den Spieler '+JSON.stringify(warte));
 check(/Doc Volt/.test(await near(-40,23)||''),'Doc Volt in der Krankenstation');
 await ende();})();
