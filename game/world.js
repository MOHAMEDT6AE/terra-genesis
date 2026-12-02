import * as THREE from './vendor/three.module.js';
import { Terrain, makeTerrainMaterial, buildChunk, CHUNK, NCH, SEGS } from './terrain.js';
import * as A from './assets.js';
import { Noise, hash2, clamp, smooth, mulberry32 } from './util.js';

const forestN=new Noise(901), rockN=new Noise(902);
const HALF=NCH*CHUNK/2;

export const LORE=[
 {id:'note1',title:'ورقة ممزقة',text:'اليوم السابع بعد «الصمت». الراديو وقف، والنور اتقطع، والناس بدأت تسيب القرية واحد ورا التاني. أنا هفضل هنا لحد ما آخر نار تطفي. (ليلى)'},
 {id:'note2',title:'دفتر ليلى',text:'قبل الصمت كنا بنبني عربيات ومعامل. دلوقتي مفيش حد فاكر إزاي. اللي هيعيش لازم يتعلم يعمل كل حاجة من الحجر: النار الأول، بعدها الأدوات، بعدها كل حاجة.'},
 {id:'note3',title:'خريطة قديمة',text:'في الجبل الشمال كهوف فيها حاجات من الزمن القديم. وفي الغابة وحوش بتخاف من النار. لو لقيت الورقة دي: ابدأ بالعصي والحجارة، واشرب قبل ما تعطش.'},
];

export class World{
  constructor(scene,quality){
    this.scene=scene;this.T=new Terrain();this.mat=makeTerrainMaterial();
    this.chunks=new Map();this.pending=[];this.collected=new Set();this.noteRead=new Set();
    this.radius=3;this.treeDist=260;this.setQuality(quality);
    this.geo={oak:A.makeOak(1),pine:A.makePine(2),palm:A.makePalm(3),rock:A.makeRock(4),bush:A.makeBush(),berries:A.makeBerries(),stick:A.makeStick(),stone:A.makeStone(),fiber:A.makeFiber(),note:A.makeNote()};
    const base={roughness:0.95,metalness:0,vertexColors:true};
    this.mats={bark:new THREE.MeshStandardMaterial(base),leaf:new THREE.MeshStandardMaterial({...base,roughness:0.8}),leaf2:new THREE.MeshStandardMaterial({...base,roughness:0.8,side:THREE.DoubleSide}),rock:new THREE.MeshStandardMaterial({...base,roughness:1}),item:new THREE.MeshStandardMaterial({...base,roughness:0.9}),berry:new THREE.MeshStandardMaterial({...base,roughness:0.35})};
    this.stoneTex=A.makeStoneBlockTexture();this.woodTex=A.makeWoodTexture();
    this.mats.wall=new THREE.MeshStandardMaterial({map:this.stoneTex,roughness:1,color:0xcfcac0});
    this.mats.wood=new THREE.MeshStandardMaterial({map:this.woodTex,roughness:0.95,color:0xb9a58e});
    this.waterSetup();
    this.villages=[];this.placeVillages();this.caves=[];this.placeCaves();this.sboxes=[];this.pieces=[];this.fires=[];this.lamps=[];this.structGroup=new THREE.Group();scene.add(this.structGroup);
    this.mats.plank=new THREE.MeshStandardMaterial({map:this.woodTex,roughness:0.9,color:0xd2b48c});this.mats.log=new THREE.MeshStandardMaterial({color:0x4a3322,roughness:1});this.flameMat=new THREE.MeshBasicMaterial({color:0xffa030,transparent:true,opacity:0.9,depthWrite:false});this.stoneMat=new THREE.MeshStandardMaterial({color:0x7d786f,roughness:1});
    this.group=new THREE.Group();scene.add(this.group);
  }
  setQuality(q){const t={low:[2,170],medium:[3,260],high:[4,360]}[q]||[3,260];this.radius=t[0];this.treeDist=t[1];}
  waterSetup(){
    const nm=A.makeWaterNormal();this.waterNormal=nm;
    this.waterMat=new THREE.MeshStandardMaterial({color:0x2a7c92,transparent:true,opacity:0.8,roughness:0.06,metalness:0.15,normalMap:nm,normalScale:new THREE.Vector2(0.38,0.38),depthWrite:false});
    const g=new THREE.PlaneGeometry(5000,5000,1,1);g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1000,uv.getY(i)*1000);
    this.sea=new THREE.Mesh(g,this.waterMat);this.sea.position.y=0;this.sea.renderOrder=2;this.scene.add(this.sea);
    // rivers
    this.riverMeshes=[];
    for(const rv of this.T.rivers){
      const pts=rv.pts.slice();const last=pts[pts.length-1];
      const prev=pts[pts.length-3]||pts[0];const dx=last.x-prev.x,dz=last.z-prev.z;const dl=Math.hypot(dx,dz)||1;
      for(let k=1;k<=6;k++)pts.push({x:last.x+dx/dl*k*8,z:last.z+dz/dl*k*8,y:0.12});
      const pos=[],uv=[],idx=[];let acc=0;
      for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b.x-a.x,tz=b.z-a.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx;
        const w=Math.min(4.4,1.8+i*0.1);const p=pts[i];if(i>0)acc+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
        pos.push(p.x+nx*w,p.y+0.02,p.z+nz*w,p.x-nx*w,p.y+0.02,p.z-nz*w);uv.push(acc/6,0,acc/6,1.2);
        if(i<pts.length-1){const q=i*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}}
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g2.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g2.setIndex(idx);g2.computeVertexNormals();
      const m=new THREE.Mesh(g2,this.waterMat);m.renderOrder=2;this.scene.add(m);this.riverMeshes.push(m);
    }
  }
  placeVillages(){
    const r=mulberry32(321);const T=this.T;const sp=T.spawn;
    for(let tries=0;tries<4000&&this.villages.length<2;tries++){
      const x=(r()*2-1)*520,z=(r()*2-1)*520;const d=Math.hypot(x-sp.x,z-sp.z);
      if(d<140||d>420)continue;if(this.villages.some(v=>Math.hypot(v.x-x,v.z-z)<250))continue;
      const h=T.H(x,z);if(h<4||h>38)continue;
      let ok=true,mn=1e9,mx=-1e9;for(let k=0;k<12;k++){const a=k/12*6.283,rr=k<6?14:30;const hh=T.H(x+Math.cos(a)*rr,z+Math.sin(a)*rr);mn=Math.min(mn,hh);mx=Math.max(mx,hh);}
      if(mx-mn>3.2||T.riverDist(x,z)<45)continue;
      this.villages.push({x,z,y:h,id:this.villages.length});
    }
  }
  inVillage(x,z,pad=0){return this.villages.find(v=>Math.hypot(v.x-x,v.z-z)<34+pad);}
  placeCaves(){
    const r=mulberry32(999);const T=this.T;const sp=T.spawn;
    for(let tries=0;tries<6000&&this.caves.length<2;tries++){
      const x=(r()*2-1)*560,z=(r()*2-1)*560;const d=Math.hypot(x-sp.x,z-sp.z);
      if(d<150||d>520)continue;if(this.inVillage(x,z,90))continue;
      if(this.caves.some(v=>Math.hypot(v.x-x,v.z-z)<300))continue;
      const h=T.H(x,z);if(h<28||h>70)continue;
      if(T.riverDist(x,z)<40)continue;
      // اتجاه المنحدر (لتحديد وش المدخل)
      const gx=T.H(x+2,z)-T.H(x-2,z),gz=T.H(x,z+2)-T.H(x,z-2);
      const gl=Math.hypot(gx,gz);if(gl<0.9)continue; // محتاج منحدر
      const ex=x-gx/gl*7,ez=z-gz/gl*7; // المدخل تحت المنحدر
      this.caves.push({x,z,y:h,ex,ez,id:this.caves.length,ea:Math.atan2(-gx,-gz)});
    }
  }
  inCave(x,z){return this.caves.find(v=>Math.hypot(v.x-x,v.z-z)<9);}
  buildCave(v,c){
    const T=this.T;const r=mulberry32(v.id*31+7);const g=new THREE.Group();c.group.add(g);
    const rockM=this.mats.rock;
    // قبة صخرية فوق الغرفة
    const dome=new THREE.Mesh(this.geo.rock,rockM);dome.position.set(v.x,v.y-1.2,v.z);dome.scale.set(9,6.5,9);dome.castShadow=dome.receiveShadow=true;g.add(dome);
    const d2=new THREE.Mesh(this.geo.rock,rockM);d2.position.set(v.x+4,v.y-1,v.z+3);d2.scale.set(6,5,6);d2.castShadow=true;g.add(d2);
    const d3=new THREE.Mesh(this.geo.rock,rockM);d3.position.set(v.x-4,v.y-1,v.z-3);d3.scale.set(6,5.5,6);d3.castShadow=true;g.add(d3);
    // قشرة داخلية سوداء (ضلمة الكهف)
    const inner=new THREE.Mesh(new THREE.SphereGeometry(7.6,18,12),new THREE.MeshBasicMaterial({color:0x04070a,side:THREE.BackSide}));
    inner.position.set(v.x,v.y+2.2,v.z);inner.scale.y=0.75;g.add(inner);
    // بوابة المدخل: عمودين وعارضة
    const px=Math.cos(v.ea),pz=Math.sin(v.ea);const nx=-pz,nz=px;
    const ey=T.H(v.ex,v.ez);
    for(const s of [-1,1]){const pil=new THREE.Mesh(new THREE.BoxGeometry(0.8,3.2,0.8),this.mats.wall);
      pil.position.set(v.ex+nx*s*1.6,ey+1.2,v.ez+nz*s*1.6);pil.castShadow=true;g.add(pil);}
    const lin=new THREE.Mesh(new THREE.BoxGeometry(4.2,0.8,0.9),this.mats.wall);lin.position.set(v.ex,ey+3.0,v.ez);lin.rotation.y=v.ea;lin.castShadow=true;g.add(lin);
    // كوليدرز حول القبة مع فتحة ناحية المدخل
    for(let k=0;k<14;k++){const a=k/14*Math.PI*2;const dx=v.x+Math.cos(a)*7.6,dz=v.z+Math.sin(a)*7.6;
      const dd=Math.hypot(dx-v.ex,dz-v.ez);if(dd<2.6)continue;
      c.colliders.push({x:dx,z:dz,r:1.5});}
    // كريستالات مضيئة جوه
    const cryM=new THREE.MeshStandardMaterial({color:0x50e0c8,emissive:0x20a890,roughness:0.25});
    for(let k=0;k<5;k++){const a=r()*6.28,rr=1.5+r()*4.5;const x=v.x+Math.cos(a)*rr,z=v.z+Math.sin(a)*rr;
      if(Math.hypot(x-v.ex,z-v.ez)<2.5)continue;
      const id=`crys${v.id}_${k}`;if(this.collected.has(id))continue;
      const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.3,0),cryM);const y=T.H(x,z);
      m.position.set(x,y+0.45,z);m.scale.y=1.7;m.rotation.y=r()*3;m.castShadow=true;g.add(m);
      c.items.push({x,y,z,ry:0,s:1,id,type:'crystal',mesh:m});}
    const light=new THREE.PointLight(0x40d8b8,14,13,1.8);light.position.set(v.x,T.H(v.x,v.z)+2.4,v.z);g.add(light);
    // صندوق كنز الكهف
    {const idc='chest_c'+v.id;
      if(!this.collected.has(idc)){const a=r()*6.28,rr=2+r()*3;const chX=v.x+Math.cos(a)*rr,chZ=v.z+Math.sin(a)*rr;const cy=T.H(chX,chZ);
        const cm=this.makeChest();cm.position.set(chX,cy,chZ);cm.rotation.y=r()*6;g.add(cm);
        c.items.push({x:chX,y:cy,z:chZ,ry:0,s:1,id:idc,type:'chest',mesh:cm,loot:this.rollChestLoot(r,true)});}}
    v.caveGroup=g;
  }
  key(cx,cz){return cx+','+cz;}
  chunkAt(x,z){return [Math.floor((x+HALF)/CHUNK),Math.floor((z+HALF)/CHUNK)];}
  update(px,pz,budget=1){
    const [pcx,pcz]=this.chunkAt(px,pz);const R=this.radius;
    const need=[];
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const cx=pcx+i,cz=pcz+j;if(cx<0||cz<0||cx>=NCH||cz>=NCH)continue;if(i*i+j*j>R*R+1)continue;need.push([cx,cz,i*i+j*j]);}
    need.sort((a,b)=>a[2]-b[2]);
    let made=0;
    for(const [cx,cz] of need){const k=this.key(cx,cz);if(!this.chunks.has(k)){if(made>=budget)break;this.makeChunk(cx,cz);made++;}}
    for(const [k,c] of this.chunks){const di=c.cx-pcx,dj=c.cz-pcz;const dist=di*di+dj*dj;c.group.visible=dist<=R*R+1;c.vegVisible=Math.sqrt(dist)*CHUNK<this.treeDist+60;
      for(const m of c.veg)m.visible=c.vegVisible;
      if(dist>(R+2)*(R+2)){this.disposeChunk(c);this.chunks.delete(k);}}
    return made;
  }
  loadAround(px,pz,onProgress){
    return new Promise(res=>{const [pcx,pcz]=this.chunkAt(px,pz);const R=this.radius;let total=0;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=R*R+1)total++;
      const step=()=>{this.update(px,pz,2);if(onProgress)onProgress(Math.min(1,this.chunks.size/total));if(this.chunks.size>=total-2)res();else setTimeout(step,0);};step();});
  }
  disposeChunk(c){this.group.remove(c.group);c.group.traverse(o=>{if(o.isMesh&&o.geometry&&o.userData.own)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});}
  makeChunk(cx,cz){
    const T=this.T;const {mesh,x0,z0}=buildChunk(T,cx,cz,this.mat);mesh.userData.own=true;
    const group=new THREE.Group();group.add(mesh);
    const c={cx,cz,group,x0,z0,colliders:[],items:[],veg:[],boxes:[]};
    const rnd=mulberry32((cx*7919+cz*104729)|0);
    const inst=(geo,mat,list,shadow=true)=>{if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),col=new THREE.Color();
      list.forEach((o,i)=>{e.set(o.rx||0,o.ry,o.rz||0);q.setFromEuler(e);s.set(o.sx??o.s,o.sy??o.s,o.sz??o.s);p.set(o.x,o.y,o.z);m.compose(p,q,s);im.setMatrixAt(i,m);if(o.c){col.setRGB(o.c[0],o.c[1],o.c[2]);im.setColorAt(i,col);}});
      im.castShadow=shadow;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();return im;};
    const oak=[],pine=[],palm=[],rock=[];
    const sp=8;const n=Math.floor(CHUNK/sp);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=x0+(i+rnd()*0.9)*sp+0.5,z=z0+(j+rnd()*0.9)*sp+0.5;const r1=rnd(),r2=rnd(),r3=rnd(),r4=rnd();
      if(this.inVillage(x,z,6))continue;
      const h=T.H(x,z);if(h<0.9)continue;
      const sl=T.slope(x,z);if(sl>0.62)continue;const rd=T.riverDist(x,z);if(rd<9)continue;
      const fd=forestN.fbm(x*0.0065,z*0.0065,3)+0.1;
      let dens=smooth(-0.12,0.18,fd);
      if(h<3.6)dens=0.45*smooth(0.9,1.8,h); // beach palms
      dens*=smooth(30,70,Math.hypot(x-T.spawn.x,z-T.spawn.z));
      if(h>85)dens*=smooth(125,85,h);
      if(r1>dens*0.85)continue;
      const s=0.8+r2*0.7;const rot=r3*6.28;const sh=0.85+r4*0.3;const cc=[sh,sh,sh];
      const tid=`t${cx}_${cz}_${i}_${j}`;if(this.collected.has(tid))continue;
      if(h<3.6){const o={x,y:h-0.1,z,ry:rot,s:s,c:cc,rx:0,rz:(r4-0.5)*0.06};palm.push(o);c.colliders.push({x,z,r:0.35,tree:{kind:'palm',idx:palm.length-1,id:tid}});}
      else if(h>34||fd>0.42&&r2>0.4){pine.push({x,y:h-0.15,z,ry:rot,s:s*1.1,c:cc});c.colliders.push({x,z,r:0.45*s,tree:{kind:'pine',idx:pine.length-1,id:tid}});}
      else{oak.push({x,y:h-0.15,z,ry:rot,s:s,c:cc});c.colliders.push({x,z,r:0.5*s,tree:{kind:'oak',idx:oak.length-1,id:tid}});}
    }
    // rocks
    for(let k=0;k<60;k++){const x=x0+rnd()*CHUNK,z=z0+rnd()*CHUNK;const h=T.H(x,z);if(h<0.5)continue;const sl=T.slope(x,z);const rr=rnd(),r2=rnd(),r3=rnd();
      const rockiness=smooth(0.35,0.8,sl)+smooth(60,100,h)*0.7+smooth(0.2,0.6,rockN.fbm(x*0.02,z*0.02,2))*0.15;
      if(this.inVillage(x,z,4))continue;
      if(rr>rockiness*0.7+0.02)continue;if(T.riverDist(x,z)<7&&rnd()<0.5)continue;const rid=`r${cx}_${cz}_${k}`;if(this.collected.has(rid))continue;
      const s=0.5+r2*r2*(1.2+rockiness*2.6);const sh=0.8+r3*0.4;
      // خام: نحاس في المرتفعات، حديد جنب الكهوف وعلى القمم
      let oreKind=null,cc=[sh,sh,sh];
      const nearCave=this.caves&&this.caves.some(cv=>Math.hypot(cv.x-x,cv.z-z)<55);
      if(s>0.9&&((h>45&&rr<0.25)||(nearCave&&rr<0.5))){
        if(nearCave||h>70){oreKind='iron';cc=[sh*0.95,sh*0.55,sh*0.45];}
        else{oreKind='copper';cc=[sh*1.25,sh*0.75,sh*0.45];}
      }
      rock.push({x,y:h-0.15*s,z,ry:r3*6.28,sx:s*(0.9+r2*0.5),sy:s*(0.7+r3*0.5),sz:s*(0.9+r3*0.5),c:cc,rz:(r2-0.5)*0.4,rx:(r3-0.5)*0.4});
      if(s>0.9)c.colliders.push({x,z,r:s*0.9,rock:{idx:rock.length-1,id:rid,kind:oreKind}});}
    // pickups
    const sticks=[],stones=[],fibers=[],bushes=[],berries=[];
    for(let k=0;k<36;k++){const x=x0+rnd()*CHUNK,z=z0+rnd()*CHUNK;const h=T.H(x,z);const t=rnd();const id=`${cx}_${cz}_${k}`;if(h<0.7||T.slope(x,z)>0.6||T.riverDist(x,z)<5)continue;if(this.collected.has(id))continue;
      const ry=rnd()*6.28;
      if(t<0.3){const o={x,y:h,z,ry,s:1,id,type:'stick'};sticks.push(o);c.items.push(o);}
      else if(t<0.55){const o={x,y:h,z,ry,s:1,id,type:'stone'};stones.push(o);c.items.push(o);}
      else if(t<0.78&&h>1.5){const o={x,y:h,z,ry,s:1.2,id,type:'fiber'};fibers.push(o);c.items.push(o);}
      else if(h>1.8&&h<45){const o={x,y:h-0.05,z,ry,s:1,id,type:'berries'};bushes.push(o);berries.push({...o});c.items.push(o);c.colliders.push({x,z,r:0.5});}}
    const add=(im,veg)=>{if(im){group.add(im);im.userData.own=false;if(veg)c.veg.push(im);}return im;};
    c.ims={};
    c.treeIms={oak:[add(inst(this.geo.oak.trunk,this.mats.bark,oak),1),add(inst(this.geo.oak.foliage,this.mats.leaf,oak),1)],pine:[add(inst(this.geo.pine.trunk,this.mats.bark,pine),1),add(inst(this.geo.pine.foliage,this.mats.leaf,pine),1)],palm:[add(inst(this.geo.palm.trunk,this.mats.bark,palm),1),add(inst(this.geo.palm.foliage,this.mats.leaf2,palm),1)]};
    c.ims.rock=add(inst(this.geo.rock,this.mats.rock,rock));
    c.ims.stick=add(inst(this.geo.stick,this.mats.item,sticks,false));c.ims.stone=add(inst(this.geo.stone,this.mats.item,stones,false));c.ims.fiber=add(inst(this.geo.fiber,this.mats.item,fibers,false));
    c.ims.bush=add(inst(this.geo.bush,this.mats.item,bushes,true));c.ims.berries=add(inst(this.geo.berries,this.mats.berry,berries,false));
    c.lists={stick:sticks,stone:stones,fiber:fibers,bush:bushes,berries};
    // village in this chunk
    for(const v of this.villages){const [vcx,vcz]=this.chunkAt(v.x,v.z);if(vcx===cx&&vcz===cz)this.buildVillage(v,c);}
    for(const v of this.caves){const [vcx,vcz]=this.chunkAt(v.x,v.z);if(vcx===cx&&vcz===cz)this.buildCave(v,c);}
    this.group.add(group);this.chunks.set(this.key(cx,cz),c);
    return c;
  }
  buildVillage(v,c){
    const T=this.T;const r=mulberry32(v.id*77+5);const g=new THREE.Group();c.group.add(g);
    const wallBox=(x,z,w,d,h,rotY=0)=>{
      const y=T.H(x,z);const geo=new THREE.BoxGeometry(w,h,d,Math.max(1,Math.round(w/1.5)),Math.max(1,Math.round(h/1.2)),Math.max(1,Math.round(d/1.5)));
      const p=geo.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);const k=0.06*Math.sin(X*3.1+Z*2.3+Y*1.7);p.setX(i,X+k);p.setZ(i,Z+k*0.8);if(Y>h/2-0.01)p.setY(i,Y-Math.abs(Math.sin(X*2.3+Z*1.1))*h*0.18);}
      // uv scale for stone
      const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(w,d)/2.2,uv.getY(i)*h/1.6);
      geo.computeVertexNormals();const m=new THREE.Mesh(geo,this.mats.wall);m.position.set(x,y+h/2-0.2,z);m.rotation.y=rotY;m.castShadow=m.receiveShadow=true;m.userData.own=true;g.add(m);
      if(!rotY)c.boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});return m;};
    const hut=(cx,cz,w,d,face)=>{
      const hgt=2.4;const t=0.45;
      const hx=w/2,hz=d/2;
      // four walls, with a doorway on side 'face' (0:+z,1:-z) and random breaks
      const wallH=()=>0.9+r()*(hgt-0.9);
      // north / south
      const dw=1.5;
      const seg=(x,z,ww,dd)=>wallBox(x,z,ww,dd,wallH());
      const pw=hx-dw/2,pc=(hx+dw/2)/2;
      if(face===0){seg(cx-pc,cz+hz,pw,t);seg(cx+pc,cz+hz,pw,t);}else seg(cx,cz+hz,w,t);
      if(face===1){seg(cx-pc,cz-hz,pw,t);seg(cx+pc,cz-hz,pw,t);}else seg(cx,cz-hz,w,t);
      if(r()<0.85)seg(cx-hx,cz,t,d);else seg(cx-hx,cz-d/4,t,d/2);
      if(r()<0.75)seg(cx+hx,cz,t,d);else seg(cx+hx,cz+d/4,t,d/2);
      // floor slab (packed earth/stone)
      const fl=new THREE.Mesh(new THREE.BoxGeometry(w-0.3,0.25,d-0.3),this.mats.wall);fl.position.set(cx,T.H(cx,cz)-0.02,cz);fl.receiveShadow=true;fl.userData.own=true;g.add(fl);
      // fallen roof beams
      for(let b=0;b<3+Math.floor(r()*3);b++){const L=2+r()*2.5;const bm=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,L,6),this.mats.wood);const bx=cx+(r()-0.5)*w*0.8,bz=cz+(r()-0.5)*d*0.8;bm.position.set(bx,T.H(bx,bz)+0.35+r()*0.5,bz);bm.rotation.z=Math.PI/2+(r()-0.5)*0.5;bm.rotation.y=r()*3.14;bm.castShadow=true;bm.userData.own=true;g.add(bm);}
    };
    const spots=[[-16,-12,8,7,0],[0,-20,9,7,0],[17,-9,7,8,1],[-18,10,7,8,0],[12,16,9,7,1]];
    spots.forEach(([dx,dz,w,d,f])=>{const x=v.x+dx,z=v.z+dz;if(Math.abs(T.H(x,z)-v.y)<3)hut(x,z,w,d,f);});
    // well
    const wy=T.H(v.x,v.z);const well=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.3,1,12,1,true),this.mats.wall);well.position.set(v.x,wy+0.35,v.z);well.castShadow=true;well.userData.own=true;g.add(well);
    const wt=new THREE.Mesh(new THREE.CircleGeometry(1.1,12),new THREE.MeshStandardMaterial({color:0x07131a,roughness:0.1}));wt.rotation.x=-Math.PI/2;wt.position.set(v.x,wy-0.1,v.z);wt.userData.own=true;g.add(wt);
    c.colliders.push({x:v.x,z:v.z,r:1.4});v.well={x:v.x,z:v.z};
    // stone fence pieces and rubble
    const rub=[];for(let k=0;k<50;k++){const a=r()*6.28,rr=4+r()*32;const x=v.x+Math.cos(a)*rr,z=v.z+Math.sin(a)*rr;const s=0.3+r()*0.6;rub.push({x,y:T.H(x,z)-0.1,z,ry:r()*6,sx:s*1.3,sy:s*0.7,sz:s,c:[0.9,0.9,0.9]});}
    const im=new THREE.InstancedMesh(this.geo.rock,this.mats.rock,rub.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s3=new THREE.Vector3(),p3=new THREE.Vector3();
    rub.forEach((o,i)=>{e.set(0,o.ry,0);q.setFromEuler(e);s3.set(o.sx,o.sy,o.sz);p3.set(o.x,o.y,o.z);m4.compose(p3,q,s3);im.setMatrixAt(i,m4);});im.castShadow=true;im.receiveShadow=true;g.add(im);
    // lore notes in village
    const notes=LORE.slice(v.id===0?0:1,v.id===0?2:3);
    notes.forEach((nt,k)=>{const a=k*2.4+0.6;const x=v.x+Math.cos(a)*(5+k*2),z=v.z+Math.sin(a)*(5+k*2);const o={x,y:T.H(x,z),z,ry:k,s:1,id:'lore_'+nt.id,type:'note',lore:nt};
      if(this.noteRead.has(nt.id)){} c.items.push(o);
      const mm=new THREE.Mesh(this.geo.note,this.mats.item);mm.position.set(o.x,o.y,o.z);mm.rotation.y=k;g.add(mm);o.mesh=mm;mm.userData.own=false;
      const gl=new THREE.PointLight(0xffd9a0,0.0,0);});
    // صندوق كنز في القرية
    {const idc='chest_v'+v.id;
      if(!this.collected.has(idc)){const a=r()*6.28,rr=3+r()*5;const chX=v.x+Math.cos(a)*rr,chZ=v.z+Math.sin(a)*rr;const cy=T.H(chX,chZ);
        const cm=this.makeChest();cm.position.set(chX,cy,chZ);cm.rotation.y=r()*6;g.add(cm);
        c.items.push({x:chX,y:cy,z:chZ,ry:0,s:1,id:idc,type:'chest',mesh:cm,loot:this.rollChestLoot(r,false)});}}
    c.villageGroup=g;
  }
  makeChest(){
    const g=new THREE.Group();
    const wood=new THREE.MeshStandardMaterial({color:0x7a4f26,roughness:0.8});const dark=new THREE.MeshStandardMaterial({color:0x54371a,roughness:0.8});
    const body=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.4,0.46),wood);body.position.y=0.2;body.castShadow=true;g.add(body);
    const lid=new THREE.Mesh(new THREE.BoxGeometry(0.74,0.16,0.48),dark);lid.position.y=0.46;lid.castShadow=true;g.add(lid);
    const latch=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.12,0.04),new THREE.MeshStandardMaterial({color:0xf3c44d,metalness:0.7,roughness:0.35,emissive:0x4a3208}));latch.position.set(0,0.38,0.25);g.add(latch);
    const gl=new THREE.PointLight(0xffd9a0,2.2,5,1.8);gl.position.y=0.7;g.add(gl);
    return g;
  }
  rollChestLoot(r,cave){
    const pool=cave?[['crystal',2],['ironIngot',2],['copperIngot',2],['arrow',8],['meatCooked',2]]
      :[['wood',5],['fiber',4],['meatCooked',2],['arrow',6],['hide',2],['copperIngot',1]];
    const loot={};const n=3;
    for(let k=0;k<n;k++){const [key,v]=pool[Math.floor(r()*pool.length)];loot[key]=(loot[key]||0)+v;}
    return Object.entries(loot);
  }
  // ---- queries
  groundAt(x,z){return this.T.H(x,z);}
  collide(pos,radius){
    this.collideStruct(pos,radius);
    const [cx,cz]=this.chunkAt(pos.x,pos.z);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=this.chunks.get(this.key(cx+i,cz+j));if(!c)continue;
      for(const o of c.colliders){const dx=pos.x-o.x,dz=pos.z-o.z;const rr=radius+o.r;const d2=dx*dx+dz*dz;if(d2<rr*rr&&d2>1e-6){const d=Math.sqrt(d2);pos.x=o.x+dx/d*rr;pos.z=o.z+dz/d*rr;}}
      for(const b of c.boxes){const nx=clamp(pos.x,b.x0,b.x1),nz=clamp(pos.z,b.z0,b.z1);const dx=pos.x-nx,dz=pos.z-nz;const d2=dx*dx+dz*dz;
        if(d2<radius*radius){if(d2>1e-6){const d=Math.sqrt(d2);pos.x=nx+dx/d*radius;pos.z=nz+dz/d*radius;}else{const l=pos.x-b.x0,r2=b.x1-pos.x,t=pos.z-b.z0,bt=b.z1-pos.z;const m=Math.min(l,r2,t,bt);if(m===l)pos.x=b.x0-radius;else if(m===r2)pos.x=b.x1+radius;else if(m===t)pos.z=b.z0-radius;else pos.z=b.z1+radius;}}}}
  }
  collideStruct(pos,radius){
    for(const b of this.sboxes){const nx=clamp(pos.x,b.x0,b.x1),nz=clamp(pos.z,b.z0,b.z1);const dx=pos.x-nx,dz=pos.z-nz;const d2=dx*dx+dz*dz;
      if(d2<radius*radius){if(d2>1e-6){const d=Math.sqrt(d2);pos.x=nx+dx/d*radius;pos.z=nz+dz/d*radius;}else{const l=pos.x-b.x0,r2=b.x1-pos.x,t=pos.z-b.z0,bt=b.z1-pos.z;const m=Math.min(l,r2,t,bt);if(m===l)pos.x=b.x0-radius;else if(m===r2)pos.x=b.x1+radius;else if(m===t)pos.z=b.z0-radius;else pos.z=b.z1+radius;}}}
  }
  nearestResource(x,z){
    const [cx,cz]=this.chunkAt(x,z);let best=null,bd=1e9;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=this.chunks.get(this.key(cx+i,cz+j));if(!c)continue;for(const o of c.colliders){if(!o.tree&&!o.rock)continue;const d=Math.hypot(o.x-x,o.z-z)-o.r;if(d<2.3&&d<bd){bd=d;best={col:o,c};}}}
    return best;
  }
  nearestResourceFar(x,z,maxd=45){
    const [cx,cz]=this.chunkAt(x,z);let best=null,bd=maxd;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=this.chunks.get(this.key(cx+i,cz+j));if(!c)continue;for(const o of c.colliders){if(!o.tree&&!o.rock)continue;const d=Math.hypot(o.x-x,o.z-z);if(d<bd){bd=d;best={col:o,c};}}}
    return best;
  }
  removeResource(res){
    const {col,c}=res;const m=new THREE.Matrix4().makeScale(0,0,0);
    if(col.tree){const ims=c.treeIms[col.tree.kind];for(const im of ims){if(im){im.setMatrixAt(col.tree.idx,m);im.instanceMatrix.needsUpdate=true;}}this.collected.add(col.tree.id);}
    else if(col.rock){const im=c.ims.rock;if(im){im.setMatrixAt(col.rock.idx,m);im.instanceMatrix.needsUpdate=true;}this.collected.add(col.rock.id);}
    const k=c.colliders.indexOf(col);if(k>=0)c.colliders.splice(k,1);
  }
  levelAt(cx,cz){const T=this.T;return Math.max(T.H(cx-1.5,cz-1.5),T.H(cx+1.5,cz-1.5),T.H(cx-1.5,cz+1.5),T.H(cx+1.5,cz+1.5),T.H(cx,cz));}
  pieceSpec(type,px,pz,rot){
    // returns {x,z,level,rot} snapped
    const g=3;const cx=Math.floor(px/g)*g+g/2,cz=Math.floor(pz/g)*g+g/2;
    if(type==='campfire'||type==='furnace'||type==='workbench'||type==='lab'||type==='generator'||type==='lamp'||type==='beacon')return {x:px,z:pz,level:this.T.H(px,pz),rot:0};
    if(type==='floor'||type==='roof')return {x:cx,z:cz,level:this.levelAt(cx,cz),rot:0};
    // walls and doors on edges
    if(rot%2===0)return {x:cx,z:Math.round(pz/g)*g,level:this.levelAt(cx,Math.round(pz/g)*g+0),rot:0};
    return {x:Math.round(px/g)*g,z:cz,level:this.levelAt(Math.round(px/g)*g,cz),rot:1};
  }
  pieceKey(type,s){return type+'_'+s.x.toFixed(1)+'_'+s.z.toFixed(1)+'_'+s.rot;}
  canPlace(type,s){
    if(s.level<0.5)return 'مينفعش تبني في الماية';
    if(this.pieces.some(p=>p.key===this.pieceKey(type,s)))return 'القطعة دي موجودة هنا';
    if((type==='campfire'||type==='furnace')&&this.fires.some(f=>Math.hypot(f.x-s.x,f.z-s.z)<2))return 'قريب من نار تانية';
    if(this.pieces.length>=160)return 'وصلت الحد الأقصى للبناء';
    return null;
  }
  makePieceMesh(type,s){
    const g=new THREE.Group();const L=s.level;
    if(type==='furnace'){
      const body=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.7,1.3,10),this.mats.wall);body.position.y=0.65;body.castShadow=true;g.add(body);
      const chim=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.24,0.7,8),this.stoneMat);chim.position.y=1.55;g.add(chim);
      const mouth=new THREE.Mesh(new THREE.CircleGeometry(0.22,10),new THREE.MeshBasicMaterial({color:0xff7020}));mouth.position.set(0,0.35,0.71);g.add(mouth);
      g.position.set(s.x,L,s.z);return g;
    }
    if(type==='lab'){
      const base=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.9,1.2),this.mats.wall);base.position.y=0.45;base.castShadow=true;g.add(base);
      const bench=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.1,1.0),this.mats.plank);bench.position.y=0.95;g.add(bench);
      const coilM=new THREE.MeshStandardMaterial({color:0xb87333,roughness:0.4,metalness:0.6});
      for(let k=0;k<3;k++){const t=new THREE.Mesh(new THREE.TorusGeometry(0.14,0.035,6,12),coilM);t.position.set(-0.6+k*0.6,1.15,0);t.rotation.x=Math.PI/2;g.add(t);}
      const cry=new THREE.Mesh(new THREE.OctahedronGeometry(0.18,0),new THREE.MeshStandardMaterial({color:0x50e0c8,emissive:0x20a890,roughness:0.2}));cry.position.set(0,1.35,0);g.add(cry);
      const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,1.4,6),coilM);rod.position.set(0.9,1.6,0);g.add(rod);
      const ball=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshBasicMaterial({color:0x9fe8ff}));ball.position.set(0.9,2.32,0);g.add(ball);
      g.position.set(s.x,L,s.z);return g;
    }
    if(type==='generator'){
      const body=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.9,0.9),new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:0.4,metalness:0.7}));body.position.y=0.55;body.castShadow=true;g.add(body);
      const base=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.2,1.1),this.mats.wall);base.position.y=0.1;g.add(base);
      const coilM=new THREE.MeshStandardMaterial({color:0xb87333,roughness:0.4,metalness:0.6});
      for(let k=0;k<2;k++){const t=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.045,6,12),coilM);t.position.set(-0.3+k*0.6,1.15,0);t.rotation.x=Math.PI/2;g.add(t);}
      const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.7,6),coilM);pipe.position.set(0.55,1.25,0.25);g.add(pipe);
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshBasicMaterial({color:0xaef2a0}));bulb.position.set(-0.55,1.05,0.35);g.add(bulb);
      g.position.set(s.x,L,s.z);return g;
    }
    if(type==='lamp'){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.09,2.6,6),this.mats.log);pole.position.y=1.3;pole.castShadow=true;g.add(pole);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.08,0.08),this.mats.plank);arm.position.set(0.3,2.5,0);g.add(arm);
      const head=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.18,0.24),new THREE.MeshStandardMaterial({color:0x444a52,roughness:0.5,metalness:0.6}));head.position.set(0.62,2.42,0);g.add(head);
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),new THREE.MeshStandardMaterial({color:0xffe9b0,emissive:0xffd070,emissiveIntensity:0.9}));bulb.position.set(0.62,2.28,0);g.add(bulb);
      g.position.set(s.x,L,s.z);return g;
    }
    if(type==='beacon'){
      const stone=this.mats.wall;
      const b1=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.8,0.8,8),stone);b1.position.y=0.4;b1.castShadow=true;g.add(b1);
      const b2=new THREE.Mesh(new THREE.CylinderGeometry(0.9,1.3,2.2,8),stone);b2.position.y=1.9;b2.castShadow=true;g.add(b2);
      const b3=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.8,2.2,8),stone);b3.position.y=4.1;b3.castShadow=true;g.add(b3);
      const cry=new THREE.Mesh(new THREE.OctahedronGeometry(0.55,0),new THREE.MeshStandardMaterial({color:0x6fe8ff,emissive:0x2fb8d8,emissiveIntensity:1.4,roughness:0.15}));cry.position.y=5.6;g.add(cry);
      const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.5,26,8,1,true),new THREE.MeshBasicMaterial({color:0x9fefff,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=18;g.add(beam);
      g.position.set(s.x,L,s.z);return g;
    }
    if(type==='workbench'){
      const top=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.12,0.9),this.mats.plank);top.position.y=0.85;top.castShadow=true;g.add(top);
      for(const [sx,sz] of [[-0.7,-0.35],[0.7,-0.35],[-0.7,0.35],[0.7,0.35]]){const lg=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.85,0.1),this.mats.log);lg.position.set(sx,0.42,sz);g.add(lg);}
      const vice=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.2,0.2),this.stoneMat);vice.position.set(0.4,0.98,0);g.add(vice);
      g.position.set(s.x,L,s.z);return g;
    }
    const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat||this.mats.plank);const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(w,d)/1.6,uv.getY(i)*h/1.6);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
    if(type==='floor'){box(3,1.1,3,0,0.0,0,this.mats.plank);}
    if(type==='wall'){if(s.rot===0)box(3,2.7,0.25,0,1.25,0);else box(0.25,2.7,3,0,1.25,0);}
    if(type==='door'){if(s.rot===0){box(0.9,2.7,0.25,-1.05,1.25,0);box(0.9,2.7,0.25,1.05,1.25,0);box(1.2,0.6,0.25,0,2.4,0);}else{box(0.25,2.7,0.9,0,1.25,-1.05);box(0.25,2.7,0.9,0,1.25,1.05);box(0.25,0.6,1.2,0,2.4,0);}}
    if(type==='roof'){box(3.3,0.2,3.3,0,2.75,0);const r=box(3.3,0.12,3.3,0,2.95,0);}
    g.position.set(s.x,L+(type==='floor'?-0.45:0),s.z);
    return g;
  }
  addPiece(type,s,silent){
    const key=this.pieceKey(type,s);
    if(type==='campfire'){return this.addFire(s,key);}
    const g=this.makePieceMesh(type,s);this.structGroup.add(g);
    const p={type,x:s.x,z:s.z,rot:s.rot,level:s.level,key,mesh:g,boxes:[]};
    const bx=(x0,x1,z0,z1)=>{const b={x0,x1,z0,z1};this.sboxes.push(b);p.boxes.push(b);};
    if(type==='wall'){if(s.rot===0)bx(s.x-1.5,s.x+1.5,s.z-0.15,s.z+0.15);else bx(s.x-0.15,s.x+0.15,s.z-1.5,s.z+1.5);}
    if(type==='door'){if(s.rot===0){bx(s.x-1.5,s.x-0.6,s.z-0.15,s.z+0.15);bx(s.x+0.6,s.x+1.5,s.z-0.15,s.z+0.15);}else{bx(s.x-0.15,s.x+0.15,s.z-1.5,s.z-0.6);bx(s.x-0.15,s.x+0.15,s.z+0.6,s.z+1.5);}}
    if(type==='lamp'||type==='beacon'){const light=new THREE.PointLight(type==='beacon'?0x9fefff:0xffd890,0,type==='beacon'?26:13,1.6);light.position.set(s.x,s.level+(type==='beacon'?5.6:2.3),s.z);this.structGroup.add(light);const lp={x:s.x,z:s.z,light,piece:p};this.lamps.push(lp);p.lampRef=lp;}
    this.pieces.push(p);return p;
  }
  addFire(s,key){
    const g=new THREE.Group();g.position.set(s.x,s.level,s.z);
    for(let i=0;i<8;i++){const a=i/8*6.283;const st=new THREE.Mesh(new THREE.IcosahedronGeometry(0.17,0),this.stoneMat);st.position.set(Math.cos(a)*0.5,0.1,Math.sin(a)*0.5);st.scale.set(1,0.7,1);st.castShadow=true;g.add(st);}
    for(let i=0;i<4;i++){const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.08,0.9,6),this.mats.log);lg.position.y=0.17;lg.rotation.z=Math.PI/2-0.15;lg.rotation.y=i*0.8;g.add(lg);}
    const fl=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.8,8,1),this.flameMat);fl.position.y=0.55;g.add(fl);
    const fl2=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.55,6,1),new THREE.MeshBasicMaterial({color:0xffe090,transparent:true,opacity:0.95,depthWrite:false}));fl2.position.y=0.5;g.add(fl2);
    const light=new THREE.PointLight(0xff9a3c,0,16,1.6);light.position.y=0.9;g.add(light);
    this.structGroup.add(g);const f={x:s.x,z:s.z,level:s.level,key,type:'campfire',mesh:g,fl,fl2,light,rot:0,boxes:[]};this.fires.push(f);this.pieces.push(f);return f;
  }
  updateFires(t,night){
    for(const l of this.lamps)l.light.intensity=night*55;
    for(const f of this.fires){const k=1+0.2*Math.sin(t*11+f.x)+0.12*Math.sin(t*23+f.z);f.fl.scale.set(k*0.9,k,k*0.9);f.fl2.scale.set(k,1.1-k*0.1,k);f.light.intensity=(25+night*70)*(0.85+0.15*Math.sin(t*17+f.x*3));}
  }
  nearestPiece(x,z,maxd=3.2){let best=null,bd=maxd;for(const p of this.pieces){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return best;}
  removePiece(p){this.structGroup.remove(p.mesh);for(const b of p.boxes||[]){const i=this.sboxes.indexOf(b);if(i>=0)this.sboxes.splice(i,1);}const i=this.pieces.indexOf(p);if(i>=0)this.pieces.splice(i,1);const j=this.fires.indexOf(p);if(j>=0)this.fires.splice(j,1);if(p.lampRef){this.structGroup.remove(p.lampRef.light);const li=this.lamps.indexOf(p.lampRef);if(li>=0)this.lamps.splice(li,1);}}
  nearFire(x,z,r=5){return this.fires.some(f=>Math.hypot(f.x-x,f.z-z)<r);}
  serializePieces(){return this.pieces.map(p=>[p.type,+p.x.toFixed(2),+p.z.toFixed(2),p.rot,+p.level.toFixed(2)]);}
  nearestItem(x,z,maxd=2.4){
    const [cx,cz]=this.chunkAt(x,z);let best=null,bd=maxd;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=this.chunks.get(this.key(cx+i,cz+j));if(!c)continue;for(const o of c.items){if(o.taken||o.eaten)continue;const d=Math.hypot(o.x-x,o.z-z)-(o.type==='berries'?0.6:0);if(d<bd){bd=d;best=o;best.chunk=c;}}}
    return best;
  }
  takeItem(o){
    o.taken=true;this.collected.add(o.id);const c=o.chunk;
    const hide=(im,list)=>{if(!im||!list)return;const idx=list.findIndex(q=>q.id===o.id);if(idx<0)return;const m=new THREE.Matrix4().makeScale(0,0,0);im.setMatrixAt(idx,m);im.instanceMatrix.needsUpdate=true;};
    if(o.type==='berries'){// bush stays, berries vanish
      hide(c.ims.berries,c.lists.berries);o.taken=false;o.eaten=true;o.regrow=0;this.collected.delete(o.id);o.type='bush_empty';return;}
    if(o.type==='stick')hide(c.ims.stick,c.lists.stick);if(o.type==='stone')hide(c.ims.stone,c.lists.stone);if(o.type==='fiber')hide(c.ims.fiber,c.lists.fiber);
    if(o.mesh)o.mesh.visible=false;
  }
  waterNear(x,z,dir){ // is there water within 2.6m ahead/around?
    for(let r=0.6;r<=2.8;r+=0.6)for(let k=0;k<8;k++){const a=k/8*6.283;const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(this.T.H(px,pz)<-0.05)return true;
      const rv=this.T.riverDist(px,pz);if(rv<2.4)return true;}
    return false;
  }
}
