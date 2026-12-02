import * as THREE from './vendor/three.module.js';
import { mergeGeometries, mergeVertices } from './vendor/BufferGeometryUtils.js';
import { Noise, mulberry32, clamp, lerp } from './util.js';

const nzA=new Noise(31);
function prep(g){ g.deleteAttribute('uv'); if(!g.attributes.color){const c=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(c,3));} return g; }
function paint(g,fn){const p=g.attributes.position,c=g.attributes.color;const col=new THREE.Color();for(let i=0;i<p.count;i++){fn(p.getX(i),p.getY(i),p.getZ(i),col,i);c.setXYZ(i,col.r,col.g,col.b);}c.needsUpdate=true;return g;}
function flatN(g){g.computeVertexNormals();return g;}
// blob: displaced icosahedron, smooth, painted with height gradient
function blob(r,detail,seed,c1,c2,sx=1,sy=1,sz=1,disp=0.28){
  let g=new THREE.IcosahedronGeometry(1,detail);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);g=prep(g);const p=g.attributes.position;
  // displace consistently by position (merged verts get same offsets because noise is positional)
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const d=1+disp*nzA.n2(x*2.1+seed,y*2.1+z*1.7+seed*1.3)+disp*0.5*nzA.n2(x*5+seed,z*5+y*3);p.setXYZ(i,x*d*r*sx,y*d*r*sy,z*d*r*sz);}
  g.computeVertexNormals();
  paint(g,(x,y,z,col)=>{const t=clamp((y/(r*sy))*0.5+0.5,0,1);const j=0.85+0.3*nzA.n2(x*3+seed,z*3);col.copy(c1).lerp(c2,t).multiplyScalar(j);});
  return g;
}
function cyl(rt,rb,h,seg,ry,col1,col2){let g=new THREE.CylinderGeometry(rt,rb,h,seg,3,true);g=prep(g);g.translate(0,h/2,0);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);const x=p.getX(i),z=p.getZ(i);const k=1+0.1*nzA.n2(x*6+y*2,z*6+y*2);p.setX(i,x*k);p.setZ(i,z*k);}
  g.computeVertexNormals();paint(g,(x,y,z,col)=>{col.copy(col1).lerp(col2,clamp(y/h,0,1)).multiplyScalar(0.85+0.3*nzA.n2(x*9,y*3+z*9));});return g;}
function T(g,x,y,z,rx=0,ry=0,rz=0){g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return g;}
const col=(h)=>new THREE.Color(h);

export function makeOak(seed=1){
  const trunk=mergeGeometries([cyl(0.22,0.42,3.2,8,0,col(0x4a3524),col(0x5a4330)),T(cyl(0.12,0.2,2.2,6,0,col(0x4f3a28),col(0x5c4632)),0.1,2.8,0,0,0,0.5),T(cyl(0.1,0.16,1.9,6,0,col(0x4f3a28),col(0x5c4632)),-0.1,2.9,0,0,0,-0.6)]);
  const f=[];const g1=col(0x2f5a1f),g2=col(0x6f9a38);
  f.push(T(blob(2.2,2,seed,g1,g2,1,0.8,1),0,5.4,0));
  f.push(T(blob(1.7,2,seed+1,g1,g2,1,0.85,1),1.6,4.6,0.4));
  f.push(T(blob(1.6,2,seed+2,g1,g2,1,0.85,1),-1.5,4.8,-0.5));
  f.push(T(blob(1.4,1,seed+3,g1,g2),0.3,6.7,0.6));
  f.push(T(blob(1.3,1,seed+4,g1,g2),-0.5,4.2,1.5));
  return {trunk,foliage:mergeGeometries(f),r:0.5,h:8};
}
export function makePine(seed=2){
  const trunk=cyl(0.16,0.34,6.5,7,0,col(0x3f2e20),col(0x4c3828));
  const f=[];const d=col(0x1d3f24),l=col(0x3c6a38);
  const levels=[[2.2,2.2,1.8],[1.8,2.0,3.2],[1.4,1.8,4.5],[1.0,1.6,5.7],[0.6,1.4,6.8]];
  levels.forEach(([r,h,y],i)=>{let g=new THREE.ConeGeometry(r,h,9,2);g=prep(g);const p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),yy=p.getY(k),z=p.getZ(k);const a=1+0.18*nzA.n2(x*2+i*3,z*2+yy);p.setX(k,x*a);p.setZ(k,z*a);}g.computeVertexNormals();g.translate(0,y+h*0.35,0);
    paint(g,(x,yy,z,c)=>{c.copy(d).lerp(l,clamp((yy-y)/h,0,1)*0.8).multiplyScalar(0.85+0.3*nzA.n2(x*4+i,z*4));});f.push(g);});
  return {trunk,foliage:mergeGeometries(f),r:0.4,h:8.5};
}
export function makePalm(seed=3){
  // curved trunk
  const segs=[];const n=6;let x=0,y=0,tl=0;
  const parts=[];for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;const bend=0.35;const p0={x:bend*t0*t0*4,y:t0*6.5},p1={x:bend*t1*t1*4,y:t1*6.5};
    const len=Math.hypot(p1.x-p0.x,p1.y-p0.y);const ang=Math.atan2(p1.x-p0.x,p1.y-p0.y);
    let g=cyl(0.16-0.07*t1,0.16-0.07*t0+0.03,len,7,0,col(0x7a6448),col(0x8b7556));g.rotateZ(-ang);g.translate(p0.x,p0.y,0);parts.push(g);}
  const trunk=mergeGeometries(parts);
  const top={x:0.35*4,y:6.5};
  const f=[];const gA=col(0x2f6f2a),gB=col(0x7bb04a);
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+0.3;
    let g=new THREE.PlaneGeometry(0.9,3.6,3,6);g=prep(g);g.translate(0,1.8,0);const p=g.attributes.position;
    for(let k=0;k<p.count;k++){const px=p.getX(k),py=p.getY(k);const w=1-Math.abs(py-1.8)/1.8*0.0;const taper=1-(py/3.6)*0.85;p.setX(k,px*taper);p.setZ(k,-py*py*0.14+0.0);}
    g.computeVertexNormals();paint(g,(x,y,z,c)=>{c.copy(gA).lerp(gB,y/3.6).multiplyScalar(0.9+0.2*nzA.n2(x*5+i,y*3));});
    g.rotateX(-Math.PI/2+0.35);g.rotateY(a);g.translate(top.x,top.y,0);f.push(g);}
  return {trunk,foliage:mergeGeometries(f),r:0.3,h:8,leafDouble:true};
}
export function makeRock(seed=4){return blob(1,2,seed,col(0x5b5750),col(0x8d887e),1,0.75,1,0.38);}
export function makeBush(){const f=[];const a=col(0x2a5a22),b=col(0x5c8c34);for(let i=0;i<4;i++){f.push(T(blob(0.55,1,i+9,a,b,1,0.8,1),Math.cos(i*1.7)*0.4,0.4,Math.sin(i*1.7)*0.4));}return mergeGeometries(f);}
export function makeBerries(){const f=[];const r=col(0xb3142b),r2=col(0xe0364a);for(let i=0;i<7;i++){const a=i*0.9;f.push(T(blob(0.07,0,i,r,r2,1,1,1,0.0),Math.cos(a)*0.6,0.35+(i%3)*0.18,Math.sin(a)*0.6));}return mergeGeometries(f);}
export function makeStick(){let g=cyl(0.03,0.04,1.1,5,0,col(0x6a4e32),col(0x7d6040));g.rotateZ(Math.PI/2);g.translate(-0.55,0.05,0);return g;}
export function makeStone(){return blob(0.16,1,7,col(0x6c6860),col(0x9a958a),1,0.6,0.8,0.3);}
export function makeFiber(){const f=[];const a=col(0x6a8a2e),b=col(0xa8c050);for(let i=0;i<6;i++){let g=new THREE.ConeGeometry(0.035,0.55,4,1);g=prep(g);g.translate(0,0.27,0);g.rotateZ((i-2.5)*0.12);g.rotateY(i);paint(g,(x,y,z,c)=>c.copy(a).lerp(b,y/0.55));f.push(g);}return mergeGeometries(f);}
export function makeNote(){let g=new THREE.BoxGeometry(0.28,0.02,0.2);g=prep(g);g.translate(0,0.03,0);paint(g,(x,y,z,c)=>c.set(0xe9dcb5));g.rotateY(0.4);return g;}
export function makeGrassBlade(){
  // two crossed tapered quads
  const parts=[];for(let k=0;k<2;k++){let g=new THREE.PlaneGeometry(0.16,0.7,1,3);g=prep(g);g.translate(0,0.35,0);const p=g.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i);const t=y/0.7;p.setX(i,p.getX(i)*(1-t*0.85));p.setZ(i,t*t*0.1);}
    g.computeVertexNormals();paint(g,(x,y,z,c)=>c.setRGB(0.18+0.55*y/0.7*0.7,0.32+0.5*y/0.7*0.7,0.1+0.1*y/0.7));g.rotateY(k*Math.PI/2+0.4);parts.push(g);}
  return mergeGeometries(parts);
}
export function makeStoneBlockTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const r=mulberry32(8);
  g.fillStyle='#8a867c';g.fillRect(0,0,256,256);
  const rows=6;for(let y=0;y<rows;y++){let x=-((y%2)*20);const h=256/rows;while(x<256){const w=40+r()*34;const sh=110+r()*50;g.fillStyle=`rgb(${sh},${sh-4},${sh-12})`;g.fillRect(x+2,y*h+2,w-4,h-4);
    for(let k=0;k<50;k++){const px=x+r()*w,py=y*h+r()*h;g.fillStyle=`rgba(${r()>.5?255:0},${r()>.5?255:0},${r()>.5?255:0},0.03)`;g.fillRect(px,py,3,3);}
    if(r()<0.35){g.fillStyle='rgba(70,100,40,0.35)';g.fillRect(x+2,y*h+h*0.6,w-4,h*0.4-2);}x+=w;}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function makeWoodTexture(){
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');const r=mulberry32(3);
  g.fillStyle='#5a4430';g.fillRect(0,0,128,128);for(let i=0;i<60;i++){const x=r()*128;g.strokeStyle=`rgba(${r()>.5?30:120},${r()>.5?20:90},${r()>.5?10:60},0.25)`;g.lineWidth=1+r()*2;g.beginPath();g.moveTo(x,0);g.lineTo(x+(r()-.5)*10,128);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function makeWaterNormal(){
  const N=256;const n=new Noise(12);const h=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N*6.283,b=y/N*6.283;const f=(k)=>n.n2(Math.cos(a)*k+Math.sin(b)*k,Math.sin(a)*k+Math.cos(b)*k);h[y*N+x]=f(2.5)*0.6+f(6)*0.3+f(14)*0.15;}
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');const id=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h[y*N+((x+1)%N)]-h[y*N+((x-1+N)%N)],dy=h[((y+1)%N)*N+x]-h[((y-1+N)%N)*N+x];const nx=-dx*6,ny=-dy*6,nz=1;const l=Math.hypot(nx,ny,nz);const k=(y*N+x)*4;id.data[k]=(nx/l*0.5+0.5)*255;id.data[k+1]=(ny/l*0.5+0.5)*255;id.data[k+2]=(nz/l*0.5+0.5)*255;id.data[k+3]=255;}
  g.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
export function makeCloudTexture(){
  const N=256;const n=new Noise(55);const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');const id=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N*6.283,b=y/N*6.283;const f=(k,o)=>n.n2(Math.cos(a)*k+Math.sin(b)*k+o,Math.sin(a)*k+Math.cos(b)*k-o);
    let v=f(1.2,0)*0.55+f(2.6,3)*0.3+f(5.5,7)*0.15;v=clamp((v+0.05)*2.4,0,1);const k=(y*N+x)*4;id.data[k]=255;id.data[k+1]=255;id.data[k+2]=255;id.data[k+3]=v*v*(3-2*v)*255;}
  g.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
