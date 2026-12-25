// Teil 14, T14-5: Stationen laden erst beim Anflug und geben die Grafikkarte danach wieder frei. Ladebild nach dem Sprung, Fähre, Aufwachen in einer Station, geteilte Bilder
// node Astro/tests/tladen.cjs low
const {start}=require('./kopf.cjs'),js=JSON.stringify;
(async()=>{const {p,check,rein,ende}=await start(process.argv[2]||'low',{laden:false});await p.setViewportSize({width:480,height:270});
const kopf=()=>p.evaluate(async()=>{window.requestAnimationFrame=()=>0;window.T=await import('./three.module.min.js');window.OR=await import('./js/daten/orte.js');window.X=await import('./js/gfx.js');const G=window.G=ASTRO,st=window.st=G.state,F=window.F=G.flight,L=window.L=G.lader;st.intro=true;
  window.stufen=()=>Object.fromEntries(L.plaetze.map(p=>[p.id,p.stufe]));window.warte=ms=>new Promise(r=>setTimeout(r,ms));window.bild=()=>{G.camera.updateMatrixWorld();G.rahmen.zeigen(G.camera.position);G.gfx.showViewModel(false);G.gfx.update(.016,5);G.gfx.render();G.rahmen.zurueck();};
  window.schritt=(h=.05)=>{G.paused=false;G.player.locked=true;G.step(h,h);G.rahmen.zeigen(G.camera.position);G.rahmen.zurueck();};window.bis=async(f,n=600,h=.05)=>{let i=0;while(!f()&&i++<n){schritt(h);await warte(8);}return !!f();};
  window.flieg=(id,q)=>{const o=OR.ORTE[id].p;if(G.ort)G.ort.weg();G.inside=false;G.interior.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);if(!st.ships.includes('k1'))st.ships.push('k1');st.shipSel='k1';st.shipAt='space';F.setShip('k1');F.fuel=1;F.place(new T.Vector3(o[0]+q[0],o[1]+q[1],o[2]+q[2]),0,0);F.board();F.camInit=false;G.player.vel.set(0,0,0);};
  window.anzahl=()=>({...G.renderer.info.memory});});
await rein();await kopf();
// Am Anfang: keine fremde Station geladen
const a=await p.evaluate(()=>{flieg('depot',[60,40,400]);for(let i=0;i<6;i++)schritt();bild();const R=performance.getEntriesByType('resource').map(r=>r.name.split('/').pop().split('?')[0]);return {s:stufen(),da:G.orte.map(o=>o.da),dateien:R.filter(n=>/^(werft|raffinerie|handel)(-halle|-leben)?\.glb$/.test(n)),wartet:!!L.wartet};});
check(a.s.depot==='da'&&a.s.werft==='leer'&&a.s.raffinerie==='leer'&&a.s.handel==='leer'&&!a.da.some(Boolean)&&!a.dateien.length&&!a.wartet,'Am Depot ist keine andere Station geladen '+js(a));
// Bilder teilen sich eine Quelle
const q=await p.evaluate(async()=>{const a=X.tex('metall.jpg',true,1),b=X.tex('metall.jpg',true,7.25),c=X.tex('metall.jpg',true,7.25);for(let i=0;i<100&&!(a.image&&a.image.width);i++)await warte(50);return {quelle:a.source===b.source,kachel:[a.repeat.x,b.repeat.x],v:[a.version>0,b.version>0],gleich:b===c};});
check(q.quelle&&q.kachel.join()==='1,7.25'&&q.v.every(Boolean)&&q.gleich,'Dieselbe Datei mit anderer Kachelgröße teilt sich ein Bild '+js(q));
// Anflug: lädt ab 9,5 km, ist erst zu sehen, wenn alles oben ist; das Depot wird frei
const b=await p.evaluate(async()=>{const r={vor:anzahl()};flieg('werft',[600,300,8400]);schritt();r.start=L.platz('werft').stufe;r.sicht0=G.werft.group.visible;r.d=Math.round(L.platz('werft').d);r.da=await bis(()=>L.platz('werft').stufe==='da');schritt();r.sicht=G.werft.group.visible;r.wartet=!!L.wartet;r.modelle=!!(G.werft.lod&&G.werft.biber&&G.werft.belegschaft.bereit);flieg('werft',[200,60,200]);r.frei=await bis(()=>L.platz('depot').stufe==='frei',300,.2);bild();r.nach=anzahl();r.fehlt=L.fehlt('depot');return r;});
check(b.start==='laedt'&&!b.sicht0&&b.da&&b.sicht&&!b.wartet&&b.modelle&&b.d<9500,'Anflug zur Werft: lädt unterwegs und erscheint fertig '+js(b));
check(b.frei&&b.fehlt&&b.nach.geometries<b.vor.geometries,'Weit weg vom Depot wird sein Speicher auf der Grafikkarte frei '+js([b.vor,b.nach]));
// Zurück zum Depot: kommt in Häppchen wieder, das Bild stimmt
const c=await p.evaluate(async()=>{const r={};flieg('depot',[500,200,7000]);schritt();r.hoch=L.platz('depot').stufe;r.n=L.platz('depot').schlange.length;r.da=await bis(()=>L.platz('depot').stufe==='da');flieg('depot',[0,60,260]);schritt();bild();const gl=G.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,a=new Uint8Array(4*W*H);bild();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);let n=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]>40)n++;r.hell=+(n/W/H).toFixed(2);r.werft=await bis(()=>L.platz('werft').stufe==='frei',300,.2);r.weg=!G.werft.da;return r;});
check(c.hoch==='hoch'&&c.n>5&&c.da&&c.hell>.2&&c.werft&&c.weg,'Zurück am Depot ist es wieder da, die Werft wird frei '+js(c));
// Sprung zum Hochofen: Ladebild, bis die Station fertig ist
const d=await p.evaluate(async()=>{const r={},e=document.getElementById('ortladen');F.exitEVA();st.up.gate=1;G.jump('raff');schritt();r.wartet=L.wartet&&L.wartet.id;r.an=e.classList.contains('an');r.text=e.textContent;r.da=await bis(()=>!L.wartet);r.stufe=L.platz('raffinerie').stufe;r.aus=!e.classList.contains('an');r.amboss=!!G.raff.amboss;schritt();r.sicht=G.raff.group.visible;return r;});
check(d.wartet==='raffinerie'&&d.an&&/Hochofen.*wird geladen/.test(d.text)&&d.da&&d.stufe==='da'&&d.aus&&d.amboss&&d.sicht,'Nach dem Sprung deckt das Ladebild ab, bis der Hochofen steht '+js(d));
// Fähre: fängt schon beim Einsteigen an zu laden
const f=await p.evaluate(async()=>{const r={};G.jump(0);G.player.pos.set(0,60,200);schritt();await bis(()=>!L.wartet&&L.platz('depot').stufe==='da');r.vor=L.platz('werft').stufe;G.werft.faehre(true);r.gleich=L.platz('werft').stufe;await warte(700);r.an=await bis(()=>!G.werft.fahrt&&G.werft.an,900,.1);r.da=await bis(()=>!L.wartet);r.stufe=L.platz('werft').stufe;return r;});
check(f.vor!=='da'&&f.gleich!=='leer'&&f.gleich!=='frei'&&f.an&&f.da&&f.stufe==='da','Die Fähre holt die Werft schon beim Ablegen '+js(f));
// In einer Station speichern: beim Laden des Spielstands ist sie fertig
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;G.werft.weg();G.markt.betreten(...G.markt.start);for(let i=0;i<4;i++)schritt();G.save();});await p.reload();await p.waitForFunction(()=>window.__astroReady,null,{timeout:300000});
const s=await p.evaluate(()=>({s:ASTRO.lader.plaetze.map(p=>p.id+' '+p.stufe).join(),da:ASTRO.markt.da,lod:!!ASTRO.markt.lod,groschen:!!ASTRO.markt.groschen}));await p.click('#b-play');const s2=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;ASTRO.step(.2);return {ort:ASTRO.ort&&ASTRO.ort.kennung,wartet:!!ASTRO.lader.wartet};});
check(s.da&&s.lod&&s.groschen&&/werft leer/.test(s.s)&&s2.ort==='handel'&&!s2.wartet,'Aufwachen im Silberhafen: Die Station ist beim Start schon fertig '+js([s,s2]));
await ende();})().catch(e=>{console.log('ABBRUCH',e);process.exit(1);});
