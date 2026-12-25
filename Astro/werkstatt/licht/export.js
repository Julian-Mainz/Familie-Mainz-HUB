// Dreiecke der Station in Innenkoordinaten: [9 float Lage][3 float Farbe][3 float Leuchten], getrennt innen/außen
const I=G.interior;await warte(()=>I.moebelFertig);I.scene.updateMatrixWorld(true);G.station.group.updateMatrixWorld(true);
const mittel=new Map(),lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),cv=document.createElement('canvas');cv.width=cv.height=16;const cx=cv.getContext('2d',{willReadFrequently:true});
const avg=t=>{if(!t||!t.image||!(t.image.width))return [1,1,1,1];if(mittel.has(t.source))return mittel.get(t.source);let r=[1,1,1,1];try{cx.clearRect(0,0,16,16);cx.drawImage(t.image,0,0,16,16);const d=cx.getImageData(0,0,16,16).data;r=[0,0,0,0];let a=0;for(let i=0;i<d.length;i+=4){const w=d[i+3]/255;a+=w;for(let k=0;k<3;k++)r[k]+=lin(d[i+k]/255)*w;}r=[r[0]/Math.max(a,1),r[1]/Math.max(a,1),r[2]/Math.max(a,1),a/256];}catch(e){}mittel.set(t.source,r);return r;};
const auslassen=new Set();for(const r of Object.values(I.robots||{}))auslassen.add(r.group||r.g||r.obj||r);for(const b of I.bewohner||[])auslassen.add(b.robot?.g||b.g||b.obj||b.r);
const RG=new Set(Object.values(I.raumGruppen||{}));
const sammle=(wurzel,M0,innen)=>{const P=[],C=[],E=[];const a=new T.Vector3(),m4=new T.Matrix4(),im=new T.Matrix4();const namen={};
 const gehe=o=>{if(auslassen.has(o))return;if(!o.visible&&!RG.has(o)&&o!==wurzel&&!(innen&&o.parent===wurzel))return;if(o.isMesh&&!o.isSkinnedMesh)netz(o);for(const c of o.children)gehe(c);};
 const netz=o=>{const g=o.geometry,p=g.attributes.position,ix=g.index,vc=g.attributes.color,mats=[].concat(o.material),gr=Array.isArray(o.material)?g.groups:[{start:0,count:ix?ix.count:p.count,materialIndex:0}];
  const zahl=o.isInstancedMesh?o.count:1;for(let n=0;n<zahl;n++){m4.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(n,im);m4.multiply(im);}m4.premultiply(M0);
  for(const q of gr){const m=mats[q.materialIndex];if(!m||!m.visible||m.transparent||m.blending===T.AdditiveBlending||m.isShaderMaterial)continue;const basic=m.isMeshBasicMaterial,A=avg(m.map),c=m.color?[m.color.r*A[0],m.color.g*A[1],m.color.b*A[2]]:[.5,.5,.5];
   const ea=avg(m.emissiveMap),e=basic?c:m.emissive?[m.emissive.r*m.emissiveIntensity*ea[0],m.emissive.g*m.emissiveIntensity*ea[1],m.emissive.b*m.emissiveIntensity*ea[2]]:[0,0,0];const met=m.metalness*(m.metalnessMap?0.6:1)||0,ka=1-.45*met;
   const ende=Math.min(q.start+q.count,ix?ix.count:p.count);for(let i=q.start;i+2<ende;i+=3){let f=[1,1,1];for(let k=0;k<3;k++){const v=ix?ix.getX(i+k):i+k;a.fromBufferAttribute(p,v).applyMatrix4(m4);P.push(a.x,a.y,a.z);if(k===0&&vc&&m.vertexColors)f=[vc.getX(v),vc.getY(v),vc.getZ(v)];}
     for(let k=0;k<3;k++){C.push(basic?0:Math.min(.85,c[k]*f[k]*ka));E.push(e[k]*(m.vertexColors&&basic?f[k]:1));}}}}};
 gehe(wurzel);return {P,C,E,n:P.length/9};};
const schick=async(name,arr)=>{await fetch('http://localhost:9444/'+name,{method:'POST',body:new Float32Array(arr).buffer,mode:'no-cors'});};
const A=sammle(I.scene,new T.Matrix4(),true);await schick('i-p',A.P);await schick('i-c',A.C);await schick('i-e',A.E);
const B=sammle(G.station.group,G.gfx.innenInv,false);await schick('a-p',B.P);await schick('a-c',B.C);await schick('a-e',B.E);
const R=await import("./js/daten/raeume.js");const L=I.lichtDaten.map(l=>[l.p.x,l.p.y,l.p.z,l.c.r*l.i,l.c.g*l.i,l.c.b*l.i,l.d]).flat();await schick('licht',L);
const box=R.WELT_IDS.map(id=>{const b=R.weltBox(id),r=R.RAEUME[id],y=R.lage(id).y0||0;return [id,b[0],y,b[1],b[2],y+r.hoehe,b[3]]});return [A.n,B.n,L.length/7,JSON.stringify(box)];
