// fx.js — combat & destruction juice: particles, damage numbers, tree falls, rock shatters
import * as THREE from './vendor/three.module.js';

const MAXP=420;

export class FX{
  constructor(scene,camera,root,world){
    this.scene=scene;this.camera=camera;this.world=world;
    this.pPos=new Float32Array(MAXP*3);this.pCol=new Float32Array(MAXP*3);
    this.pVel=new Float32Array(MAXP*3);this.pLife=new Float32Array(MAXP);this.pMax=new Float32Array(MAXP);this.pGrav=new Float32Array(MAXP);
    this.pBase=new Float32Array(MAXP*3);this.pHead=0;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(this.pPos,3));
    g.setAttribute('color',new THREE.BufferAttribute(this.pCol,3));
    this.points=new THREE.Points(g,new THREE.PointsMaterial({size:0.17,vertexColors:true,transparent:true,opacity:0.95,blending:THREE.AdditiveBlending,depthWrite:false}));
    this.points.frustumCulled=false;scene.add(this.points);
    this.floatRoot=document.createElement('div');this.floatRoot.className='tg-fx';root.appendChild(this.floatRoot);
    this.floaters=[];
    this.anims=[];this.restores=new Map();
    this.shardGeo=new THREE.IcosahedronGeometry(0.16,0);
    this._v=new THREE.Vector3();this._m=new THREE.Matrix4();this._m2=new THREE.Matrix4();this._q=new THREE.Quaternion();this._s=new THREE.Vector3();this._p=new THREE.Vector3();
  }
  burst(x,y,z,{n=10,color=0xffaa44,speed=3,up=2.5,life=0.7,grav=9,spread=1}={}){
    const c=new THREE.Color(color);
    for(let k=0;k<n;k++){
      const i=this.pHead;this.pHead=(this.pHead+1)%MAXP;
      this.pPos[i*3]=x+(Math.random()-0.5)*0.3*spread;this.pPos[i*3+1]=y+(Math.random()-0.5)*0.2*spread;this.pPos[i*3+2]=z+(Math.random()-0.5)*0.3*spread;
      const a=Math.random()*6.283,v=(0.4+Math.random()*0.6)*speed;
      this.pVel[i*3]=Math.cos(a)*v;this.pVel[i*3+1]=up*(0.5+Math.random()*0.8);this.pVel[i*3+2]=Math.sin(a)*v;
      this.pLife[i]=this.pMax[i]=life*(0.6+Math.random()*0.6);this.pGrav[i]=grav;
      const sh=0.7+Math.random()*0.5;
      this.pBase[i*3]=Math.min(1,c.r*sh*1.4);this.pBase[i*3+1]=Math.min(1,c.g*sh*1.4);this.pBase[i*3+2]=Math.min(1,c.b*sh*1.4);
    }
  }
  number(x,y,z,txt,color='#ffd34d',big=false){
    if(this.floaters.length>14){const f=this.floaters.shift();f.el.remove();}
    const el=document.createElement('div');el.className='tg-num'+(big?' big':'');el.textContent=txt;el.style.color=color;
    this.floatRoot.appendChild(el);
    this.floaters.push({el,x,y,z,vy:1.6,life:0.9,max:0.9});
  }
  // instanced mesh shake (non-destructive hits)
  shakeIM(ims,idx,time=0.18){
    for(const im of ims){if(!im)continue;const key=im.uuid+':'+idx;
      if(this.restores.has(key))continue;
      im.getMatrixAt(idx,this._m);const orig=this._m.clone();
      const ang=(Math.random()-0.5)*0.14;
      const rot=new THREE.Matrix4().makeRotationZ(ang);
      const piv=new THREE.Matrix4().makeTranslation(0,0,0);
      const m2=orig.clone().multiply(new THREE.Matrix4().makeRotationZ(ang));
      // rotate around instance origin: M' = T * R * T^-1 * M — approx: rotate in place
      const pos=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();orig.decompose(pos,q,s);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),ang));
      m2.compose(pos,q,s);im.setMatrixAt(idx,m2);im.instanceMatrix.needsUpdate=true;
      this.restores.set(key,{im,idx,orig,t:time});
    }
  }
  cancelIM(ims,idx){for(const im of ims){if(!im)continue;this.restores.delete(im.uuid+':'+idx);}}
  treeFall(kind,ims,idx,x,y,z,fallDir,onCrash){
    this.cancelIM(ims,idx);
    const W=this.world;
    // read the instance transform from the trunk IM
    const trunk=ims[0],leaf=ims[1];if(!trunk)return;
    trunk.getMatrixAt(idx,this._m);this._m.decompose(this._p,this._q,this._s);
    const g=new THREE.Group();g.position.copy(this._p);
    const inner=new THREE.Group();inner.quaternion.copy(this._q);inner.scale.copy(this._s);
    inner.add(new THREE.Mesh(W.geo[kind].trunk,W.mats.bark));
    if(W.geo[kind].foliage)inner.add(new THREE.Mesh(W.geo[kind].foliage,W.mats.leaf));
    inner.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
    const tilt=new THREE.Group();tilt.add(inner);g.add(tilt);
    g.rotation.y=fallDir;this.scene.add(g);
    // hide the instance
    const zero=new THREE.Matrix4().makeScale(0,0,0);
    for(const im of ims){if(im){im.setMatrixAt(idx,zero);im.instanceMatrix.needsUpdate=true;}}
    this.anims.push({type:'fall',g,tilt,t:0,crashed:false,onCrash,x,z});
  }
  rockShatter(x,y,z,s,mat){
    for(let k=0;k<7;k++){
      const m=new THREE.Mesh(this.shardGeo,mat);
      const sc=s*(0.5+Math.random()*0.7);m.scale.set(sc,sc,sc);
      m.position.set(x+(Math.random()-0.5)*0.4,y+0.2,z+(Math.random()-0.5)*0.4);
      const a=Math.random()*6.283,v=2+Math.random()*2.5;
      this.scene.add(m);
      this.anims.push({type:'shard',m,t:0,vx:Math.cos(a)*v,vy:3+Math.random()*2.5,vz:Math.sin(a)*v,rx:(Math.random()-0.5)*8,rz:(Math.random()-0.5)*8,sc});
    }
  }
  debris(x,y,z,mat,n=6){
    for(let k=0;k<n;k++){
      const m=new THREE.Mesh(this.shardGeo,mat);
      const sc=0.4+Math.random()*0.5;m.scale.set(sc,sc*0.5,sc);
      m.position.set(x+(Math.random()-0.5)*0.8,y+0.3+Math.random()*0.5,z+(Math.random()-0.5)*0.8);
      const a=Math.random()*6.283,v=1.5+Math.random()*2;
      this.scene.add(m);
      this.anims.push({type:'shard',m,t:0,vx:Math.cos(a)*v,vy:2.5+Math.random()*2,vz:Math.sin(a)*v,rx:(Math.random()-0.5)*9,rz:(Math.random()-0.5)*9,sc});
    }
  }
  update(dt,vw,vh){
    // particles
    for(let i=0;i<MAXP;i++){
      if(this.pLife[i]<=0){this.pCol[i*3]=this.pCol[i*3+1]=this.pCol[i*3+2]=0;continue;}
      this.pLife[i]-=dt;
      this.pVel[i*3+1]-=this.pGrav[i]*dt;
      this.pPos[i*3]+=this.pVel[i*3]*dt;this.pPos[i*3+1]+=this.pVel[i*3+1]*dt;this.pPos[i*3+2]+=this.pVel[i*3+2]*dt;
      const k=Math.max(0,this.pLife[i]/this.pMax[i]);
      this.pCol[i*3]=this.pBase[i*3]*k;this.pCol[i*3+1]=this.pBase[i*3+1]*k;this.pCol[i*3+2]=this.pBase[i*3+2]*k;
    }
    this.points.geometry.attributes.position.needsUpdate=true;this.points.geometry.attributes.color.needsUpdate=true;
    // restores
    for(const [key,r] of this.restores){r.t-=dt;if(r.t<=0){r.im.setMatrixAt(r.idx,r.orig);r.im.instanceMatrix.needsUpdate=true;this.restores.delete(key);}}
    // anims
    for(let i=this.anims.length-1;i>=0;i--){
      const a=this.anims[i];a.t+=dt;
      if(a.type==='fall'){
        const k=Math.min(1,a.t/0.85);
        let ang=1.62*k*k; // accelerating tip
        if(k>=1){ang=1.57+0.05*Math.sin((a.t-0.85)*14)*Math.exp(-(a.t-0.85)*4);}
        a.tilt.rotation.x=ang;
        if(k>=1&&!a.crashed){a.crashed=true;if(a.onCrash)a.onCrash();}
        if(a.t>1.5){a.g.position.y-=dt*2.2;}
        if(a.t>2.3){this.scene.remove(a.g);this.anims.splice(i,1);}
      }else if(a.type==='shard'){
        a.vy-=11*dt;a.m.position.x+=a.vx*dt;a.m.position.y+=a.vy*dt;a.m.position.z+=a.vz*dt;
        a.m.rotation.x+=a.rx*dt;a.m.rotation.z+=a.rz*dt;
        if(a.t>0.5){const k=Math.max(0,1-(a.t-0.5)/0.3);a.m.scale.set(a.sc*k,a.sc*k*0.6,a.sc*k);}
        if(a.t>0.85||a.m.position.y<-2){this.scene.remove(a.m);this.anims.splice(i,1);}
      }
    }
    // floaters
    for(let i=this.floaters.length-1;i>=0;i--){
      const f=this.floaters[i];f.life-=dt;
      if(f.life<=0){f.el.remove();this.floaters.splice(i,1);continue;}
      f.y+=f.vy*dt;f.vy*=0.92;
      this._v.set(f.x,f.y,f.z).project(this.camera);
      if(this._v.z>1){f.el.style.display='none';continue;}f.el.style.display='';
      f.el.style.left=((this._v.x*0.5+0.5)*vw)+'px';f.el.style.top=((-this._v.y*0.5+0.5)*vh)+'px';
      f.el.style.opacity=Math.min(1,f.life/f.max*2);
    }
  }
  clear(){
    for(const a of this.anims){if(a.g)this.scene.remove(a.g);if(a.m)this.scene.remove(a.m);}
    this.anims.length=0;this.restores.clear();
    for(const f of this.floaters)f.el.remove();this.floaters.length=0;
    this.pLife.fill(0);
  }
}
