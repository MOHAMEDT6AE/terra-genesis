import * as THREE from './vendor/three.module.js';
import { clamp, dampAngle } from './util.js';

const MATS={};
function mat(c,r=0.9){const k=c+'_'+r;if(!MATS[k])MATS[k]=new THREE.MeshStandardMaterial({color:c,roughness:r});return MATS[k];}

function legs4(g,matl,x,z,y,r,len){
  const legs=[];
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const pv=new THREE.Group();pv.position.set(sx*x,y,sz*z);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r*0.75,r,len,6),matl);
    m.position.y=-len/2;m.castShadow=true;pv.add(m);g.add(pv);
    legs.push({pv,phase:(sx===sz)?0:Math.PI});
  }
  return legs;
}

// كل الحيوانات وشها لـ +x، والاتجاه heading = atan2(dx,dz) زي اللاعب
export function makeDeer(){
  const g=new THREE.Group();
  const bm=mat(0x9a6b45).clone();const dark=mat(0x6f4a2d);const cream=mat(0xe8e0d0);
  const bd=new THREE.Mesh(new THREE.CapsuleGeometry(0.30,0.62,4,10),bm);bd.rotation.z=Math.PI/2;bd.position.y=0.92;g.add(bd);
  const neck=new THREE.Group();neck.position.set(0.38,1.05,0);g.add(neck);
  const nk=new THREE.Mesh(new THREE.CapsuleGeometry(0.085,0.42,4,8),bm);nk.rotation.z=-0.75;nk.position.set(0.13,0.16,0);neck.add(nk);
  const head=new THREE.Group();head.position.set(0.34,0.4,0);neck.add(head);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),bm);hd.scale.set(1.25,0.95,0.85);head.add(hd);
  const sn=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.09,0.1),dark);sn.position.set(0.15,-0.03,0);head.add(sn);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.15,5),dark);e.position.set(-0.03,0.14,s*0.09);e.rotation.x=s*0.4;head.add(e);
    const a1=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.02,0.32,5),dark);a1.position.set(-0.02,0.26,s*0.06);a1.rotation.z=-0.35;a1.rotation.x=s*0.4;head.add(a1);
    const a2=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.014,0.18,5),dark);a2.position.set(-0.07,0.33,s*0.11);a2.rotation.z=-0.95;a2.rotation.x=s*0.55;head.add(a2);}
  const tl=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),cream);tl.position.set(-0.58,1.0,0);g.add(tl);
  const legs=legs4(g,dark,0.28,0.15,0.78,0.045,0.78);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs,neck,bodyMat:bm,center:0.95,r:0.75,kind:'deer'};
}
export function makeBoar(){
  const g=new THREE.Group();
  const bm=mat(0x4f3d30).clone();const dark=mat(0x362820);const pink=mat(0x8a6a58);
  const bd=new THREE.Mesh(new THREE.CapsuleGeometry(0.36,0.68,4,10),bm);bd.rotation.z=Math.PI/2;bd.position.y=0.62;g.add(bd);
  const ridge=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.14,0.12),dark);ridge.position.set(-0.05,0.95,0);g.add(ridge);
  const head=new THREE.Group();head.position.set(0.55,0.55,0);g.add(head);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(0.21,10,8),bm);hd.scale.set(1.15,0.95,0.9);head.add(hd);
  const sn=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,0.16,8),pink);sn.rotation.z=Math.PI/2;sn.position.set(0.24,-0.04,0);head.add(sn);
  for(const s of [-1,1]){const t=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.14,5),mat(0xe8e0cc));t.position.set(0.18,-0.12,s*0.11);t.rotation.z=-0.9;t.rotation.x=s*0.5;head.add(t);
    const e=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.13,5),dark);e.position.set(-0.05,0.2,s*0.12);head.add(e);}
  const tl=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.03,0.25,5),dark);tl.position.set(-0.62,0.72,0);tl.rotation.z=0.7;g.add(tl);
  const legs=legs4(g,dark,0.3,0.2,0.42,0.055,0.42);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs,neck:head,bodyMat:bm,center:0.65,r:0.8,kind:'boar'};
}
export function makeWolf(){
  const g=new THREE.Group();
  const bm=mat(0x6d7278).clone();const dark=mat(0x454a50);const cream=mat(0xd8d5cc);
  const bd=new THREE.Mesh(new THREE.CapsuleGeometry(0.26,0.6,4,10),bm);bd.rotation.z=Math.PI/2;bd.position.y=0.66;g.add(bd);
  const chest=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,7),cream);chest.position.set(0.32,0.58,0);chest.scale.set(1,1,0.9);g.add(chest);
  const head=new THREE.Group();head.position.set(0.5,0.88,0);g.add(head);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(0.15,10,8),bm);hd.scale.set(1.15,0.95,0.9);head.add(hd);
  const sn=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.1,0.11),dark);sn.position.set(0.16,-0.04,0);head.add(sn);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.ConeGeometry(0.055,0.15,5),dark);e.position.set(-0.02,0.16,s*0.08);head.add(e);}
  const eyeM=mat(0xffc040,0.4);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.022,6,5),eyeM);e.position.set(0.12,0.04,s*0.075);head.add(e);}
  const tl=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.09,0.5,6),dark);tl.position.set(-0.52,0.78,0);tl.rotation.z=1.1;g.add(tl);
  const legs=legs4(g,dark,0.26,0.15,0.52,0.045,0.52);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs,neck:head,bodyMat:bm,center:0.7,r:0.65,kind:'wolf'};
}

export function makeGolem(){
  const g=new THREE.Group();
  const bm=mat(0x5f5a52,1).clone();const dark=mat(0x46423c);const glow=mat(0x50e0c8,0.4);
  const mkLeg=(s)=>{const pv=new THREE.Group();pv.position.set(s*0.35,1.0,0);
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.34,1.0,0.4),bm);m.position.y=-0.5;pv.add(m);g.add(pv);return pv;};
  const legL=mkLeg(-1),legR=mkLeg(1);
  const torso=new THREE.Mesh(new THREE.IcosahedronGeometry(0.75,1),bm);torso.position.y=1.65;torso.scale.set(1.1,1.25,0.85);g.add(torso);
  const chest=new THREE.Mesh(new THREE.OctahedronGeometry(0.18,0),glow);chest.position.set(0,1.7,0.55);g.add(chest);
  const armL=new THREE.Group(),armR=new THREE.Group();
  armL.position.set(-0.85,2.0,0);armR.position.set(0.85,2.0,0);
  for(const arm of [armL,armR]){const m=new THREE.Mesh(new THREE.BoxGeometry(0.3,1.15,0.34),bm);m.position.y=-0.55;arm.add(m);
    const fist=new THREE.Mesh(new THREE.IcosahedronGeometry(0.22,0),dark);fist.position.y=-1.15;arm.add(fist);g.add(arm);}
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(0.32,1),dark);head.position.set(0,2.6,0.1);g.add(head);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),glow);e.position.set(s*0.12,2.62,0.36);g.add(e);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs:[{pv:legL,phase:0},{pv:legR,phase:Math.PI}],neck:null,bodyMat:bm,center:1.5,r:1.1,kind:'golem',armR};
}

export function makeRabbit(){
  const g=new THREE.Group();
  const bm=mat(0xb8a894).clone();const cream=mat(0xe8e0d0);
  const bd=new THREE.Mesh(new THREE.SphereGeometry(0.16,9,7),bm);bd.scale.set(1.3,0.95,0.9);bd.position.y=0.24;g.add(bd);
  const head=new THREE.Group();head.position.set(0.2,0.34,0);g.add(head);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(0.1,9,7),bm);head.add(hd);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.CapsuleGeometry(0.025,0.14,3,5),bm);e.position.set(-0.02,0.14,s*0.045);e.rotation.x=s*0.15;head.add(e);}
  const eyeM=mat(0x2a2018,0.4);for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.014,5,4),eyeM);e.position.set(0.07,0.03,s*0.06);head.add(e);}
  const tl=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),cream);tl.position.set(-0.2,0.26,0);g.add(tl);
  const legs=legs4(g,bm,0.1,0.07,0.13,0.02,0.13);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs,neck:head,bodyMat:bm,center:0.28,r:0.4,kind:'rabbit'};
}
export function makeBear(){
  const g=new THREE.Group();
  const bm=mat(0x4a3826).clone();const dark=mat(0x33261a);
  const bd=new THREE.Mesh(new THREE.CapsuleGeometry(0.45,0.8,4,10),bm);bd.rotation.z=Math.PI/2;bd.position.y=0.95;g.add(bd);
  const hump=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,7),dark);hump.position.set(0.25,1.3,0);g.add(hump);
  const head=new THREE.Group();head.position.set(0.72,1.1,0);g.add(head);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(0.26,10,8),bm);hd.scale.set(1.1,0.95,0.9);head.add(hd);
  const sn=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.13,0.2,8),dark);sn.rotation.z=Math.PI/2;sn.position.set(0.26,-0.06,0);head.add(sn);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),dark);e.position.set(-0.08,0.22,s*0.16);head.add(e);}
  const legs=legs4(g,dark,0.4,0.26,0.62,0.085,0.62);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return {g,legs,neck:head,bodyMat:bm,center:1.0,r:1.0,kind:'bear'};
}

const KINDS={
  deer:{make:makeDeer,hp:30,speed:6.4,name:'غزال',loot:[['meatRaw',2],['hide',1]]},
  rabbit:{make:makeRabbit,hp:12,speed:7.2,name:'أرنب',loot:[['meatRaw',1]]},
  boar:{make:makeBoar,hp:60,speed:5.6,dmg:9,name:'خنزير بري',loot:[['meatRaw',3],['hide',2]]},
  wolf:{make:makeWolf,hp:45,speed:6.9,dmg:12,name:'ذئب',loot:[['meatRaw',1],['fang',1]]},
  bear:{make:makeBear,hp:120,speed:5.4,dmg:16,name:'دب',loot:[['meatRaw',4],['hide',3]]},
  golem:{make:makeGolem,hp:220,speed:2.6,dmg:22,name:'غول الكهف الأسطوري',loot:[['crystal',5],['mountHeart',1]]},
};

const LOOT_BUILDERS={
  crystal(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.16,0),new THREE.MeshStandardMaterial({color:0x50e0c8,emissive:0x1a8a78,roughness:0.2}));m.position.y=0.16;g.add(m);return g;},
  mountHeart(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.2,1),new THREE.MeshStandardMaterial({color:0xff7030,emissive:0xbb3808,roughness:0.3}));m.position.y=0.22;g.add(m);return g;},
  meatRaw(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,6),mat(0xa03038,0.6));m.scale.set(1.3,0.7,0.9);m.position.y=0.1;g.add(m);const f=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.2,5),mat(0xe8e0d0));f.position.set(0.14,0.1,0);f.rotation.z=1.2;g.add(f);return g;},
  hide(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.CircleGeometry(0.3,7),new THREE.MeshStandardMaterial({color:0x8a6742,roughness:1,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=0.04;g.add(m);return g;},
  fang(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.24,6),mat(0xe8e2cc));m.position.y=0.12;g.add(m);return g;},
};
const LOOT_NAMES={meatRaw:'لحم نيء',hide:'جلد',fang:'ناب',crystal:'كريستال',mountHeart:'قلب الجبل'};

export class Animals{
  constructor(scene,world){
    this.scene=scene;this.world=world;this.list=[];this.loot=[];this.arrows=[];this.spawnT=1;this.rng=Math.random;
    this.arrowGeo=new THREE.CylinderGeometry(0.014,0.014,0.55,5);this.arrowMat=mat(0x7a5c38);
    this.tmpV=new THREE.Vector3();
  }
  clear(){for(const a of this.list)this.scene.remove(a.g);for(const l of this.loot)this.scene.remove(l.mesh);for(const ar of this.arrows)this.scene.remove(ar.mesh);this.list.length=0;this.loot.length=0;this.arrows.length=0;}
  findSpot(px,pz,minD,maxD,minH=1.6,maxH=62){
    const T=this.world.T;
    for(let k=0;k<12;k++){const a=Math.random()*6.283;const d=minD+Math.random()*(maxD-minD);
      const x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;const h=T.H(x,z);
      if(h<minH||h>maxH)continue;if(T.slope(x,z)>0.55)continue;if(T.riverDist(x,z)<6)continue;
      if(this.world.inVillage(x,z,14))continue;
      return {x,z};}
    return null;
  }
  spawn(kind,x,z){
    const K=KINDS[kind];const t=K.make();
    const a={kind,g:t.g,legs:t.legs,neck:t.neck,bodyMat:t.bodyMat,center:t.center,r:t.r,
      x,z,y:this.world.T.H(x,z),heading:Math.random()*6.28,hp:K.hp,maxHp:K.hp,
      state:'idle',wt:1+Math.random()*3,walkT:Math.random()*7,speedCur:0,hurtT:0,atkCd:0,aggro:false,fleeT:0,grazeT:Math.random()*4,
      tx:x,tz:z,tamed:false,hx:x,hz:z};
    a.g.position.set(a.x,a.y,a.z);this.scene.add(a.g);this.list.push(a);return a;
  }
  manage(ctx){
    const {px,pz,night}=ctx;
    let deer=0,boar=0,wolf=0,rabbit=0,bear=0;
    for(let i=this.list.length-1;i>=0;i--){const a=this.list[i];const d=Math.hypot(a.x-px,a.z-pz);
      if(a.tamed)continue;
      if(d>200||(a.kind==='wolf'&&night<0.2&&d>55)||(a.kind==='golem'&&d>90)){this.scene.remove(a.g);this.list.splice(i,1);continue;}
      if(a.kind==='deer')deer++;else if(a.kind==='boar')boar++;else if(a.kind==='rabbit')rabbit++;else if(a.kind==='bear')bear++;else wolf++;}
    if(night>0.5){while(wolf<3){const s=this.findSpot(px,pz,42,75);if(!s)break;this.spawn('wolf',s.x,s.z);wolf++;}}
    if(deer<5){const s=this.findSpot(px,pz,50,130);if(s)this.spawn('deer',s.x,s.z);}
    if(boar<3){const s=this.findSpot(px,pz,55,140);if(s)this.spawn('boar',s.x,s.z);}
    if(rabbit<4){const s=this.findSpot(px,pz,35,110);if(s)this.spawn('rabbit',s.x,s.z);}
    if(bear<1&&this.world.T.H(px,pz)>20){const s=this.findSpot(px,pz,60,130,22,60);if(s)this.spawn('bear',s.x,s.z);}
    if(this.list.length>14){const a=this.list.find(q=>Math.hypot(q.x-px,q.z-pz)>120);if(a){this.scene.remove(a.g);this.list.splice(this.list.indexOf(a),1);}}
  }
  moveTo(a,tx,tz,speed,dt){
    const dx=tx-a.x,dz=tz-a.z;const d=Math.hypot(dx,dz);
    if(d<0.15){a.speedCur=0;return true;}
    const nx=a.x+dx/d*speed*dt,nz=a.z+dz/d*speed*dt;
    const h=this.world.T.H(nx,nz);
    if(h<0.2){a.x+=-dz/d*speed*dt*0.7;a.z+=dx/d*speed*dt*0.7;}
    else{a.x=nx;a.z=nz;}
    const vv={x:a.x,z:a.z};this.world.collide(vv,0.35);a.x=vv.x;a.z=vv.z;
    a.y=this.world.T.H(a.x,a.z);
    a.heading=dampAngle(a.heading,Math.atan2(dx,dz),9,dt);
    a.speedCur=speed;return false;
  }
  updateOne(a,dt,ctx){
    const {px,pz,night,fireNear,onHit}=ctx;
    const K=KINDS[a.kind];
    if(a.dead!==undefined){ // يقع على جنبه ويغور في الأرض
      a.dead+=dt;const k=Math.min(1,a.dead/0.45);a.g.rotation.z=k*1.55;a.g.position.y=a.y-Math.max(0,a.dead-0.7)*1.4;a.bodyMat.emissive.setRGB(0,0,0);
      if(a.dead>1.3){this.scene.remove(a.g);const i=this.list.indexOf(a);if(i>=0)this.list.splice(i,1);}
      return;
    }
    const dx=px-a.x,dz=pz-a.z;const dist=Math.hypot(dx,dz);
    a.hurtT=Math.max(0,a.hurtT-dt);a.atkCd=Math.max(0,a.atkCd-dt);a.wt-=dt;a.grazeT-=dt;
    a.speedCur=0;
    if(a.tamed){
      // الرفيق: يهاجم الأعداء القريبين من اللاعب أو يتبعك
      let foe=null,fd=16;
      for(const b of this.list){if(b.tamed||b.dead!==undefined||b.kind==='deer'||b.kind==='rabbit'||b.kind==='golem')continue;
        const hostile=b.aggro||(b.kind==='wolf'&&night>0.5);if(!hostile)continue;
        const d=Math.hypot(b.x-px,b.z-pz);if(d<fd){fd=d;foe=b;}}
      if(foe){const dd=Math.hypot(foe.x-a.x,foe.z-a.z);
        if(dd<20){this.moveTo(a,foe.x,foe.z,K.speed,dt);
          if(dd<1.8&&a.atkCd<=0){a.atkCd=1.2;foe.hp-=15;foe.hurtT=0.3;foe.aggro=true;if(foe.hp<=0)this.kill(foe);}}
        else this.moveTo(a,px,pz,K.speed,dt);
      }else{
        if(dist>70){a.x=px+(Math.random()-0.5)*4;a.z=pz+(Math.random()-0.5)*4;a.y=this.world.T.H(a.x,a.z);}
        else if(dist>4)this.moveTo(a,px,pz,Math.min(K.speed,3+dist*0.4),dt);
      }
    }else if(a.kind==='golem'){
      const hd=Math.hypot(a.x-a.hx,a.z-a.hz);
      if(dist<10&&hd<26){this.moveTo(a,px,pz,K.speed,dt);
        if(dist<2.2&&a.atkCd<=0){a.atkCd=2.0;onHit(K.dmg,a.x,a.z);}}
      else if(hd>3)this.moveTo(a,a.hx,a.hz,K.speed*0.6,dt);
    }else if(a.kind==='deer'){
      if(a.fleeT>0||dist<15){a.fleeT=Math.max(a.fleeT-dt,0);
        const d=Math.max(dist,0.1);this.moveTo(a,a.x-dx/d*30,a.z-dz/d*30,K.speed,dt);
      }else if(a.wt<=0){a.wt=3+Math.random()*4;a.tx=a.x+(Math.random()-0.5)*24;a.tz=a.z+(Math.random()-0.5)*24;a.state=Math.random()<0.5?'graze':'walk';}
      else if(a.state==='walk'){this.moveTo(a,a.tx,a.tz,1.7,dt);}
    }else if(a.kind==='rabbit'){
      if(a.fleeT>0||dist<12){a.fleeT=Math.max(a.fleeT-dt,0);
        const d=Math.max(dist,0.1);this.moveTo(a,a.x-dx/d*26,a.z-dz/d*26,K.speed,dt);
      }else if(a.wt<=0){a.wt=2+Math.random()*3;a.tx=a.x+(Math.random()-0.5)*18;a.tz=a.z+(Math.random()-0.5)*18;a.state='walk';}
      else if(a.state==='walk'){this.moveTo(a,a.tx,a.tz,1.4,dt);}
    }else if(a.kind==='bear'){
      if(a.aggro){
        if(dist>45)a.aggro=false;
        else{this.moveTo(a,px,pz,K.speed,dt);
          if(dist<2.0&&a.atkCd<=0){a.atkCd=1.4;onHit(K.dmg,a.x,a.z);}}
      }else{
        if(dist<6)a.aggro=true;
        else if(a.wt<=0){a.wt=5+Math.random()*4;a.tx=a.x+(Math.random()-0.5)*20;a.tz=a.z+(Math.random()-0.5)*20;a.state='walk';}
        else if(a.state==='walk')this.moveTo(a,a.tx,a.tz,1.5,dt);
      }
    }else if(a.kind==='boar'){
      if(a.aggro){
        if(dist>40)a.aggro=false;
        else{this.moveTo(a,px,pz,K.speed,dt);
          if(dist<1.6&&a.atkCd<=0){a.atkCd=1.3;onHit(K.dmg,a.x,a.z);}}
      }else{
        if(dist<4.5)a.aggro=true;
        else if(a.wt<=0){a.wt=4+Math.random()*4;a.tx=a.x+(Math.random()-0.5)*18;a.tz=a.z+(Math.random()-0.5)*18;a.state='walk';}
        else if(a.state==='walk')this.moveTo(a,a.tx,a.tz,1.3,dt);
      }
    }else{ // wolf
      const hunt=night>0.5||a.aggro;
      if(hunt&&dist<34){
        const safe=fireNear(px,pz);
        if(safe&&dist<11){ // النار بتحمي: يلف حوالينها بعيد
          const d=Math.max(dist,0.1);this.moveTo(a,a.x-dx/d*6+(-dz/d)*8,a.z-dz/d*6+(dx/d)*8,K.speed*0.5,dt);
        }else{
          this.moveTo(a,px,pz,K.speed,dt);
          if(dist<1.7&&a.atkCd<=0){a.atkCd=1.5;onHit(K.dmg,a.x,a.z);}
        }
      }else if(a.wt<=0){a.wt=4+Math.random()*5;a.tx=a.x+(Math.random()-0.5)*30;a.tz=a.z+(Math.random()-0.5)*30;a.state='walk';}
      else if(a.state==='walk')this.moveTo(a,a.tx,a.tz,2.0,dt);
    }
    // شكل وحركة
    const g=a.g;g.position.set(a.x,a.y,a.z);g.rotation.y=a.heading-Math.PI/2;
    const sp=a.speedCur;a.walkT+=dt*(2+sp*2.2);
    const amp=clamp(sp/3.5,0,1)*0.65;
    for(const l of a.legs)l.pv.rotation.x=Math.sin(a.walkT+l.phase)*amp;
    if(a.neck){if(a.kind==='deer'&&a.state==='graze'&&sp<0.1)a.neck.rotation.z=0.85;else a.neck.rotation.z*=0.9;}
    g.position.y+=Math.abs(Math.sin(a.walkT))*0.03*clamp(sp/2,0,1);
    if(a.hurtT>0){a.bodyMat.emissive.setRGB(a.hurtT*3,0,0);}else a.bodyMat.emissive.setRGB(0,0,0);
  }
  update(dt,ctx){
    this.spawnT-=dt;if(this.spawnT<=0){this.spawnT=2.5;this.manage(ctx);}
    for(const a of this.list)this.updateOne(a,dt,ctx);
    this.updateArrows(dt);
    // هبوط الغنيمة للأرض
    for(const l of this.loot){if(l.vy!==undefined&&l.vy!==0){l.mesh.position.y=Math.max(this.world.T.H(l.mesh.position.x,l.mesh.position.z)+0.02,l.mesh.position.y+(-4*dt));if(l.mesh.position.y<=this.world.T.H(l.mesh.position.x,l.mesh.position.z)+0.03)l.vy=0;}}
  }
  // ---- قتال اللاعب
  melee(px,pz,fx,fz,reach,dmg){
    let hits=0,kills=[];
    for(let i=this.list.length-1;i>=0;i--){const a=this.list[i];if(a.dead!==undefined)continue;
      const dx=a.x-px,dz=a.z-pz;const d=Math.hypot(dx,dz);
      if(d>reach+a.r)continue;
      const dot=d>0.01?(dx/d*fx+dz/d*fz):1;
      if(dot<0.35&&d>0.9)continue;
      hits++;if(this.hurt(a,dmg,dx/(d||1),dz/(d||1)))kills.push(a);
    }
    return {hits,kills};
  }
  hurt(a,dmg,kx=0,kz=0){
    a.hp-=dmg;a.hurtT=0.3;a.x+=kx*1.7;a.z+=kz*1.7;
    if(this.onHurt)this.onHurt(a,dmg);
    if(a.kind==='deer'||a.kind==='rabbit')a.fleeT=3;else a.aggro=true;
    if(a.hp<=0){this.kill(a);return true;}return false;
  }
  kill(a){
    const K=KINDS[a.kind];
    a.dead=0;
    for(const [type,n] of K.loot)for(let k=0;k<n;k++){
      const mesh=LOOT_BUILDERS[type]();
      const ox=(Math.random()-0.5)*0.9,oz=(Math.random()-0.5)*0.9;
      const x=a.x+ox,z=a.z+oz;
      mesh.position.set(x,this.world.T.H(x,z)+0.25+Math.random()*0.2,z);
      this.scene.add(mesh);
      this.loot.push({type,mesh,x,z,vy:1});
    }
    if(this.onKill)this.onKill(a);
  }
  tameable(x,z){
    let best=null,bd=2.6;
    for(const a of this.list){if(a.tamed||a.aggro||(a.kind!=='wolf'&&a.kind!=='boar'))continue;
      const d=Math.hypot(a.x-x,a.z-z);if(d<bd){bd=d;best=a;}}
    return best;
  }
  hasTamed(){return this.list.some(a=>a.tamed);}
  tame(a){a.tamed=true;a.aggro=false;a.fleeT=0;}
  nearestLoot(x,z,maxd=2.3){
    let best=null,bd=maxd;
    for(const l of this.loot){const d=Math.hypot(l.mesh.position.x-x,l.mesh.position.z-z);if(d<bd){bd=d;best=l;}}
    return best;
  }
  takeLoot(l){this.scene.remove(l.mesh);const i=this.loot.indexOf(l);if(i>=0)this.loot.splice(i,1);return l.type;}
  // ---- الأسهم
  shootArrow(x,y,z,dx,dy,dz){
    const sp=26;const m=new THREE.Mesh(this.arrowGeo,this.arrowMat);
    m.position.set(x,y,z);
    const dir=new THREE.Vector3(dx,dy,dz).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
    this.scene.add(m);
    this.arrows.push({x,y,z,vx:dir.x*sp,vy:dir.y*sp+1.2,vz:dir.z*sp,mesh:m,life:3.5});
  }
  updateArrows(dt){
    for(let i=this.arrows.length-1;i>=0;i--){const ar=this.arrows[i];
      ar.vy-=11*dt;ar.x+=ar.vx*dt;ar.y+=ar.vy*dt;ar.z+=ar.vz*dt;ar.life-=dt;
      ar.mesh.position.set(ar.x,ar.y,ar.z);
      ar.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),this.tmpV.set(ar.vx,ar.vy,ar.vz).normalize());
      let gone=ar.life<=0;
      if(!gone)for(let j=this.list.length-1;j>=0;j--){const a=this.list[j];
        const d2=(a.x-ar.x)**2+(a.y+a.center-ar.y)**2+(a.z-ar.z)**2;
        if(d2<(a.r+0.4)**2){this.hurt(a,20,ar.vx*0.02,ar.vz*0.02);gone=true;break;}}
      if(!gone&&ar.y<this.world.T.H(ar.x,ar.z)+0.05)gone=true;
      if(gone){this.scene.remove(ar.mesh);this.arrows.splice(i,1);}
    }
  }
  countNear(x,z,r){let n=0;for(const a of this.list)if(Math.hypot(a.x-x,a.z-z)<r)n++;return n;}
}
export { KINDS, LOOT_NAMES };
