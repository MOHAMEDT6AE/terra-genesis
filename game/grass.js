import * as THREE from './vendor/three.module.js';
import { makeGrassBlade } from './assets.js';
import { mulberry32, smooth, hash2 } from './util.js';

export class Grass{
  constructor(scene,T,count=5000){
    this.T=T;this.count=count;this.cell=3.5;this.R=34;this.cache=new Map();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9,side:THREE.DoubleSide});
    this.uTime={value:0};
    mat.onBeforeCompile=(sh)=>{sh.uniforms.uTime=this.uTime;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.,0.,0.,1.);
        float sw = sin(uTime*1.7 + wp.x*0.35 + wp.z*0.3)*0.5 + sin(uTime*2.9 + wp.x*0.8)*0.2;
        float hh = clamp(position.y/0.7,0.,1.);
        transformed.x += sw*0.18*hh*hh; transformed.z += sw*0.1*hh*hh;`);};
    this.mesh=new THREE.InstancedMesh(makeGrassBlade(),mat,count);this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;this.mesh.castShadow=false;this.mesh.count=0;scene.add(this.mesh);
    this.lastKey='';this.dirty=true;this.perFrame=16;
    this.tmp=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3();this.p=new THREE.Vector3();this.col=new THREE.Color();
  }
  cellData(ix,iz){
    const k=ix+','+iz;let d=this.cache.get(k);if(d!==undefined)return d;
    const T=this.T;const cx=(ix+0.5)*this.cell,cz=(iz+0.5)*this.cell;const h=T.H(cx,cz);
    if(h<1.6||h>62||T.slope(cx,cz)>0.55||T.riverDist(cx,cz)<5){this.cache.set(k,null);return null;}
    const r=mulberry32((ix*73856093)^(iz*19349663));const dens=0.55+0.45*Math.sin(cx*0.07)*Math.cos(cz*0.05);const n=Math.floor(13*dens*(1-smooth(40,62,h)));
    const arr=[];for(let i=0;i<n;i++){const x=ix*this.cell+r()*this.cell,z=iz*this.cell+r()*this.cell;arr.push(x,T.H(x,z)-0.02,z,r()*6.28,0.7+r()*0.9,0.7+r()*0.5);}
    d=arr;this.cache.set(k,d);return d;
  }
  update(px,pz,dt,time,quality){
    this.uTime.value=time;
    const ix0=Math.floor(px/this.cell),iz0=Math.floor(pz/this.cell);const key=ix0+','+iz0;
    const rc=Math.ceil(this.R/this.cell);let computed=0;
    if(key!==this.lastKey||this.dirty){
      // fill instances
      let n=0;const mx=quality==='low'?3000:this.count;
      const q=this.q,e=this.e,s=this.s,p=this.p,m=this.tmp,col=this.col;let missing=false;
      for(let j=-rc;j<=rc;j++)for(let i=-rc;i<=rc;i++){if(i*i+j*j>rc*rc)continue;
        const k=(ix0+i)+','+(iz0+j);let d=this.cache.get(k);
        if(d===undefined){if(computed<this.perFrame){d=this.cellData(ix0+i,iz0+j);computed++;}else{missing=true;continue;}}
        if(!d)continue;
        for(let b=0;b<d.length&&n<mx;b+=6){e.set(0,d[b+3],0);q.setFromEuler(e);const sc=d[b+4];s.set(d[b+5],sc,d[b+5]);p.set(d[b],d[b+1],d[b+2]);m.compose(p,q,s);this.mesh.setMatrixAt(n,m);
          const t=hash2(ix0+i,b,iz0+j);col.setRGB(0.75+0.25*t,0.8+0.2*t,0.7+0.2*(1-t));this.mesh.setColorAt(n,col);n++;}}
      this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
      this.dirty=missing;if(!missing)this.lastKey=key;
      if(this.cache.size>2500){for(const k of this.cache.keys()){this.cache.delete(k);if(this.cache.size<1800)break;}}
    }
  }
}
