// Teil 4 (T4-1): Schiffe aus der Modell-Werkstatt. Lädt k1.glb, prüft Detailstufen, Maße, Materialien, Größe und den Tausch im Spiel.
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
(async()=>{const {p,check,ende}=await start(Q);
 const r=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),S=await import('./js/ships.js');
  const t0=performance.now();let w=S.buildShip('k1');while(w.userData.quelle!=='glb'&&performance.now()-t0<60000){await new Promise(r=>setTimeout(r,200));w=S.buildShip('k1');}
  const lod=[];w.traverse(o=>{if(o.isLOD)lod.push(o);});const L=lod[0];
  const tri=o=>{let n=0;o.traverse(m=>{if(m.isMesh){const g=m.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3;}});return Math.round(n);};
  const mass=new T.Box3().setFromObject(w).getSize(new T.Vector3());
  const mats=new Set();w.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>mats.add(m));});const M=[...mats];
  const haut=M.filter(m=>/^(rumpf|lack|metall|container|warn)/.test(m.name||'')||m.map);
  const res=await fetch('modelle/k1.glb');const bytes=(await res.arrayBuffer()).byteLength;
  // Tausch: ein vorher gebautes Code-Modell wird ersetzt
  const code=S.buildShip('b1');
  // Schiff im Flugmodus und im Schauraum
  const G=ASTRO;G.flight.setShip('k1');const flug=G.flight.model&&G.flight.model.userData.quelle;G.flight.setShip(null);
  const schau=[];G.interior&&G.interior.scene.traverse(o=>{if(o.userData&&o.userData.schiff==='k1')schau.push(o.userData.quelle);});
  return {quelle:w.userData.quelle,stufen:L?L.levels.length:0,abst:L?L.levels.map(l=>l.distance):[],tri:L?L.levels.map(l=>tri(l.object)):[],mass:[mass.x,mass.y,mass.z].map(v=>+v.toFixed(2)),
   farben:M.filter(m=>!(m.name||'').startsWith('leucht')&&!m.transparent).every(m=>m.vertexColors),haut:haut.length,glas:M.some(m=>m.transparent),leucht:M.filter(m=>m.emissiveIntensity>=1.5&&m.emissive&&m.emissive.getHex()).length,
   bytes,b1:code.userData.quelle,schau,flug};});
 console.log(JSON.stringify(r));
 check(r.quelle==='glb','K1 kommt aus modelle/k1.glb');
 check(r.stufen===3&&r.abst[1]>20&&r.abst[2]>r.abst[1],'drei Detailstufen ('+r.abst.join(' / ')+' m)');
 check(r.tri[0]>15000&&r.tri[0]<50000&&r.tri[1]<r.tri[0]*0.45&&r.tri[2]<r.tri[1]*0.45,'Flächen je Stufe '+r.tri.join(' / '));
 check(Math.abs(r.mass[0]-8.2)<0.05&&Math.abs(r.mass[1]-4.1)<0.05&&Math.abs(r.mass[2]-12.9)<0.05,'Maße wie Bauplan '+r.mass.join(' × '));
 check(r.farben,'gebackene Schatten (Eckfarben) an allen festen Materialien');
 check(r.haut>=6,'Spiel-Texturen auf Rumpf, Lack, Metall, Container ('+r.haut+')');
 check(r.glas&&r.leucht>=5,'Kanzelglas und Leuchtteile ('+r.leucht+')');
 check(r.bytes<3.5e6,'Datei klein genug ('+(r.bytes/1e6).toFixed(2)+' MB)');
 check(r.b1==='code','B1 bleibt vorerst Code-Modell');
 check(r.flug==='glb','K1 im Flug aus der Datei');
 check(r.schau.length>0&&r.schau.every(q=>q==='glb'),'K1 im Schauraum getauscht ('+r.schau.join(',')+')');
 await ende();})();
