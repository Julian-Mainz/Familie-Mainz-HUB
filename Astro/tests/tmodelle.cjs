// Teil 4: Schiffe aus der Modell-Werkstatt (T4-1 K1, T4-2 B1). Lädt die .glb, prüft Detailstufen, Maße, Materialien, Größe und den Tausch im Spiel.
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
const SOLL={k1:{mass:[8.2,4.1,12.9],tri:[15000,50000]},b1:{mass:[18.5,7.8,28],tri:[20000,60000]}};
(async()=>{const {p,check,ende}=await start(Q);
 for(const id of Object.keys(SOLL)){const S0=SOLL[id];
 const r=await p.evaluate(async(id)=>{const T=await import('./three.module.min.js'),S=await import('./js/ships.js');
  const t0=performance.now();let w=S.buildShip(id);while(w.userData.quelle!=='glb'&&performance.now()-t0<60000){await new Promise(r=>setTimeout(r,200));w=S.buildShip(id);}
  const lod=[];w.traverse(o=>{if(o.isLOD)lod.push(o);});const L=lod[0];
  const tri=o=>{let n=0;o.traverse(m=>{if(m.isMesh){const g=m.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3;}});return Math.round(n);};
  const mass=new T.Box3().setFromObject(w).getSize(new T.Vector3());
  const mats=new Set();w.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>mats.add(m));});const M=[...mats];
  const haut=M.filter(m=>/^(rumpf|lack|metall|container|warn)/.test(m.name||'')||m.map);
  const res=await fetch('modelle/'+id+'.glb');const bytes=(await res.arrayBuffer()).byteLength;
  const G=ASTRO;G.flight.setShip(id);const flug=G.flight.model&&G.flight.model.userData.quelle;G.flight.setShip(null);
  const schau=[];G.interior&&G.interior.scene.traverse(o=>{if(o.userData&&o.userData.schiff===id)schau.push(o.userData.quelle);});
  return {quelle:w.userData.quelle,stufen:L?L.levels.length:0,abst:L?L.levels.map(l=>l.distance):[],tri:L?L.levels.map(l=>tri(l.object)):[],mass:[mass.x,mass.y,mass.z].map(v=>+v.toFixed(2)),
   farben:M.filter(m=>!(m.name||'').startsWith('leucht')&&!m.transparent).every(m=>m.vertexColors),haut:haut.length,glas:M.some(m=>m.transparent),leucht:M.filter(m=>m.emissiveIntensity>=1.5&&m.emissive&&m.emissive.getHex()).length,
   bytes,schau,flug};},id);
 console.log(id,JSON.stringify(r));const N=id.toUpperCase();
 check(r.quelle==='glb',N+' kommt aus modelle/'+id+'.glb');
 check(r.stufen===3&&r.abst[1]>20&&r.abst[2]>r.abst[1],N+': drei Detailstufen ('+r.abst.join(' / ')+' m)');
 check(r.tri[0]>S0.tri[0]&&r.tri[0]<S0.tri[1]&&r.tri[1]<r.tri[0]*0.45&&r.tri[2]<r.tri[1]*0.45,N+': Flächen je Stufe '+r.tri.join(' / '));
 check(r.mass.every((v,i)=>Math.abs(v-S0.mass[i])<0.05),N+': Maße wie Bauplan '+r.mass.join(' × '));
 check(r.farben,N+': gebackene Schatten (Eckfarben) an allen festen Materialien');
 check(r.haut>=6,N+': Spiel-Texturen auf Rumpf, Lack, Metall ('+r.haut+')');
 check(r.glas&&r.leucht>=4,N+': Glas und Leuchtteile ('+r.leucht+')');
 check(r.bytes<3.5e6,N+': Datei klein genug ('+(r.bytes/1e6).toFixed(2)+' MB)');
 check(r.flug==='glb',N+' im Flug aus der Datei');
 check(r.schau.length>0&&r.schau.every(q=>q==='glb'),N+' im Schauraum getauscht ('+r.schau.join(',')+')');}
 const mf=await p.evaluate(async()=>{const S=await import('./js/ships.js');return S.buildShip('mf40').userData.quelle;});
 check(mf==='code','MF-40 bleibt vorerst Code-Modell');
 await ende();})();
