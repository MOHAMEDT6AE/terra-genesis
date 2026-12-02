import * as THREE from './vendor/three.module.js';
import { Noise, clamp, lerp, smooth, mulberry32 } from './util.js';

export const CHUNK=100, SEGS=32, WORLD_R=700, NCH=16; // 16x16 chunks -> -800..800
export const SEA=0;
const nz=new Noise(20261202), nz2=new Noise(777), nz3=new Noise(4242);

export class Terrain{
  constructor(){
    this.rivers=[]; this.riverGrid=new Map(); this.cache=new Map();
    this.spawn={x:0,z:0};
    this.buildRivers();
    this.findSpawn();
  }
  // base height without rivers
  base(x,z){
    const d=Math.hypot(x,z)/WORLD_R;
    const warp=nz.fbm(x*0.0025+9,z*0.0025+3,3)*0.30;
    const m=1-smooth(0.5,1.0,d+warp);
    const c=smooth(0.0,0.8,m);
    const hills=nz.fbm(x*0.0045,z*0.0045,4)*20+nz2.fbm(x*0.02,z*0.02,2)*2.2;
    const mmask=smooth(-0.04,0.16,nz2.fbm(x*0.0022+100,z*0.0022-50,3))*smooth(0.4,0.8,c);
    const ridge=Math.pow(nz3.ridged(x*0.0042,z*0.0042,5),1.4)*215*mmask;
    const plains=smooth(0.2,0.6,nz.fbm(x*0.003-40,z*0.003+40,2)+0.2);
    let land=7+hills*(0.6+0.4*(1-plains))+ridge;
    return land*c-30*Math.pow(1-c,3)+ (c<0.6?0:0);
  }
  buildRivers(){
    const r=mulberry32(99);
    // find mountain peaks
    const peaks=[];
    for(let i=0;i<4000;i++){const x=(r()*2-1)*550,z=(r()*2-1)*550;const h=this.base(x,z);if(h>45)peaks.push({x,z,h});}
    peaks.sort((a,b)=>b.h-a.h);
    const used=[];
    for(const pk of peaks){
      if(this.rivers.length>=3)break;
      if(used.some(u=>Math.hypot(u.x-pk.x,u.z-pk.z)<260))continue;
      const path=this.descend(pk.x,pk.z);
      if(path){used.push(pk);this.rivers.push(path);}
    }
    for(const rv of this.rivers){
      for(const p of rv.pts){const k=Math.floor(p.x/24)+','+Math.floor(p.z/24);let a=this.riverGrid.get(k);if(!a){a=[];this.riverGrid.set(k,a);}a.push(p);}
    }
  }
  descend(x,z){
    const pts=[];let dirx=0,dirz=0;let stuck=0;const step=7;
    // start a bit lower on the slope
    for(let i=0;i<400;i++){
      const h=this.base(x,z);
      pts.push({x,z,h});
      if(h<0.6&&i>8)break;
      // gradient
      const e=5;const gx=(this.base(x+e,z)-this.base(x-e,z)),gz=(this.base(x,z+e)-this.base(x,z-e));
      let gl=Math.hypot(gx,gz)||1;let dx=-gx/gl,dz=-gz/gl;
      dirx=dirx*0.7+dx*0.3;dirz=dirz*0.7+dz*0.3;const dl=Math.hypot(dirx,dirz)||1;dirx/=dl;dirz/=dl;
      x+=dirx*step;z+=dirz*step;
      const hn=this.base(x,z);
      if(hn>h+0.4)stuck++;else stuck=Math.max(0,stuck-1);
      if(stuck>14)return null;
    }
    if(pts.length<40||pts[pts.length-1].h>2)return null;
    // monotonic smoothed water level
    let y=pts[0].h-1;
    const ys=pts.map(p=>p.h);
    let run=1e9;const out=[];
    for(let i=0;i<pts.length;i++){run=Math.min(run,ys[i]-1.1);out.push(run);}
    // smooth
    for(let it=0;it<30;it++)for(let i=1;i<out.length-1;i++){out[i]=Math.min(out[i],(out[i-1]+out[i]+out[i+1])/3);}
    for(let i=0;i<pts.length;i++)pts[i].y=Math.max(0.12,out[i]);
    // make strictly non-increasing
    for(let i=1;i<pts.length;i++)pts[i].y=Math.min(pts[i].y,pts[i-1].y);
    // sample at 7m spacing already; skip first 10 pts (spring on the mountain)
    return {pts:pts.slice(6)};
  }
  nearRiver(x,z){
    const cx=Math.floor(x/24),cz=Math.floor(z/24);let best=1e9,by=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=this.riverGrid.get((cx+i)+','+(cz+j));if(!a)continue;for(const p of a){const d=Math.hypot(p.x-x,p.z-z);if(d<best){best=d;by=p.y;}}}
    return {d:best,y:by};
  }
  H(x,z){
    let h=this.base(x,z);
    if(this.rivers.length){const n=this.nearRiver(x,z);if(n.d<22){const t=smooth(6,20,n.d);const bed=n.y-0.9;if(bed<h||n.d<9)h=lerp(bed,h,t);}}
    return h;
  }
  riverDist(x,z){return this.nearRiver(x,z).d;}
  slope(x,z){const e=1.5;const gx=(this.H(x+e,z)-this.H(x-e,z))/(2*e),gz=(this.H(x,z+e)-this.H(x,z-e))/(2*e);return Math.hypot(gx,gz);}
  findSpawn(){
    // meadow: height 3..9, flat, away from rivers, near coast
    let best=null,bs=1e9;const r=mulberry32(5);
    for(let i=0;i<3000;i++){const a=r()*Math.PI*2,rad=200+r()*350;const x=Math.cos(a)*rad,z=Math.sin(a)*rad;const h=this.H(x,z);if(h<3||h>9)continue;const s=this.slope(x,z);if(s>0.12)continue;if(this.riverDist(x,z)<30)continue;
      // flat neighbourhood
      let v=0;for(let k=0;k<8;k++){const q=k/8*6.283;v+=Math.abs(this.H(x+Math.cos(q)*30,z+Math.sin(q)*30)-h);}
      // close to water: prefer
      const sc=v+Math.abs(rad-420)*0.02;if(sc<bs){bs=sc;best={x,z};}}
    this.spawn=best||{x:0,z:0};
  }
}

const detailTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const id=g.createImageData(256,256);const n=new Noise(5);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const u=x/256,v=y/256;
    // tileable noise via torus mapping
    const a=u*6.283,b=v*6.283;const R=1.2;
    const q=(f)=>n.fbm(Math.cos(a)*R*f+10,Math.sin(a)*R*f+Math.cos(b)*R*f,4)+0;
    const val=0.62+0.38*(n.n2(Math.cos(a)*3+Math.sin(b)*3,Math.sin(a)*3+Math.cos(b)*3)*0.6+n.n2(Math.cos(a)*9+Math.sin(b)*9+5,Math.sin(a)*9+Math.cos(b)*9)*0.4);
    const k=(y*256+x)*4;const L=clamp(val,0,1)*255;id.data[k]=L;id.data[k+1]=L;id.data[k+2]=L;id.data[k+3]=255;}
  g.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;})();

export function makeTerrainMaterial(){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,map:detailTex,roughness:0.97,metalness:0,bumpMap:detailTex,bumpScale:2.2});
  m.onBeforeCompile=(sh)=>{
    sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv = position.xz*0.22; vBumpMapUv = position.xz*0.22; ');
    // second larger-scale tiling to break repetition
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
      vec4 d1 = texture2D( map, vMapUv );
      vec4 d2 = texture2D( map, vMapUv*0.173 + 0.37 );
      diffuseColor.rgb *= (d1.rgb*0.55+0.62) * (d2.rgb*0.4+0.72);
    `);
  };
  return m;
}

const C=(h)=>new THREE.Color(h);
const cSand=C(0xcdbd8e),cSand2=C(0xb8a878),cGrass=C(0x7aa645),cGrass2=C(0x558536),cDry=C(0x8a8a46),cRock=C(0x77726a),cRock2=C(0x5a5650),cSnow=C(0xeef3f8),cMud=C(0x6a5a3e),cDirt=C(0x7a6446);

export function vertexColor(T,x,z,h,slope,out){
  const n=nz.fbm(x*0.03,z*0.03,3), n2=nz2.fbm(x*0.011+5,z*0.011,2);
  const wet=smooth(2.2,0.3,h);
  out.copy(cGrass2).lerp(cGrass,smooth(-0.3,0.4,n2+n*0.5));
  out.lerp(cDry,smooth(0.1,0.5,nz3.fbm(x*0.006,z*0.006,2)-0.05)*0.55);
  out.lerp(cSand,smooth(3.0,1.1,h+n*1.5));
  out.lerp(cSand2,smooth(-1,-4,h)); // seabed
  const rd=T.rivers.length?T.riverDist(x,z):99;
  out.lerp(cMud,smooth(11,5,rd)*0.8);
  const rockT=smooth(0.45,0.85,slope+n*0.12)+smooth(70,110,h+n*10)*0.5;
  out.lerp(cRock,clamp(rockT,0,1)); out.lerp(cRock2,clamp(smooth(0.9,1.4,slope),0,1));
  const snow=smooth(98,125,h+n*12)*(1-smooth(0.8,1.3,slope)*0.7);
  out.lerp(cSnow,clamp(snow,0,1));
  const v=1+n*0.18;out.multiplyScalar(v);
}

export function buildChunk(T,cx,cz,mat){
  const x0=cx*CHUNK-NCH*CHUNK/2,z0=cz*CHUNK-NCH*CHUNK/2;const n=SEGS,step=CHUNK/n;const M=n+3;
  const hs=new Float32Array(M*M);
  for(let j=0;j<M;j++)for(let i=0;i<M;i++)hs[j*M+i]=T.H(x0+(i-1)*step,z0+(j-1)*step);
  const V=(n+1)*(n+1);const pos=new Float32Array(V*3),nor=new Float32Array(V*3),col=new Float32Array(V*3);const idx=new Uint32Array(n*n*6);
  const c=new THREE.Color();let k=0;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const gi=i+1,gj=j+1;const h=hs[gj*M+gi];const x=x0+i*step,z=z0+j*step;
    const dx=(hs[gj*M+gi+1]-hs[gj*M+gi-1])/(2*step),dz=(hs[(gj+1)*M+gi]-hs[(gj-1)*M+gi])/(2*step);
    const nl=Math.hypot(dx,1,dz);
    pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;nor[k*3]=-dx/nl;nor[k*3+1]=1/nl;nor[k*3+2]=-dz/nl;
    vertexColor(T,x,z,h,Math.hypot(dx,dz),c);col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b;k++;
  }
  let q=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,d=a+n+1,e=d+1;idx[q++]=a;idx[q++]=d;idx[q++]=b;idx[q++]=b;idx[q++]=d;idx[q++]=e;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(idx,1));
  g.computeBoundingSphere();g.computeBoundingBox();
  const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;mesh.castShadow=false;
  return {mesh,x0,z0};
}
