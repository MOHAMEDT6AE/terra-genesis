import * as THREE from './vendor/three.module.js';
import { clamp, damp, dampAngle } from './util.js';

const metal=new THREE.MeshStandardMaterial({color:0x8a9098,roughness:0.4,metalness:0.6});
const darkM=new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:0.7});
const red=new THREE.MeshStandardMaterial({color:0x9c2f24,roughness:0.5,metalness:0.3});
const blue=new THREE.MeshStandardMaterial({color:0x2a5a8c,roughness:0.5,metalness:0.3});
const glass=new THREE.MeshStandardMaterial({color:0x9fc8dd,roughness:0.15,metalness:0.4});
const wood=new THREE.MeshStandardMaterial({color:0x6a4e32,roughness:0.9});

function wheel(r,w){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,12),darkM);m.rotation.z=Math.PI/2;m.castShadow=true;return m;}

export function makeMoto(){
  const g=new THREE.Group();
  const w1=wheel(0.34,0.14);w1.position.set(0,0.34,0.62);g.add(w1);
  const w2=wheel(0.34,0.14);w2.position.set(0,0.34,-0.62);g.add(w2);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.1,1.1),metal);frame.position.set(0,0.55,0);g.add(frame);
  const tank=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),red);tank.scale.set(0.8,0.7,1.4);tank.position.set(0,0.72,0.05);g.add(tank);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.08,0.5),darkM);seat.position.set(0,0.72,-0.35);g.add(seat);
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.5,6),metal);bar.rotation.z=Math.PI/2;bar.position.set(0,0.85,0.55);g.add(bar);
  const fork=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.5,6),metal);fork.position.set(0,0.6,0.6);fork.rotation.x=0.3;g.add(fork);
  const eng=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.22,0.35),metal);eng.position.set(0,0.42,0);g.add(eng);
  const light=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),new THREE.MeshBasicMaterial({color:0xffe9a0}));light.position.set(0,0.72,0.78);g.add(light);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}
export function makeCar(){
  const g=new THREE.Group();
  for(const [sx,sz] of [[0.75,1.05],[-0.75,1.05],[0.75,-1.05],[-0.75,-1.05]]){const w=wheel(0.33,0.22);w.position.set(sx,0.33,sz);g.add(w);}
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.42,2.5),blue);body.position.y=0.62;body.castShadow=true;g.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.42,1.2),blue);cab.position.set(0,1.0,-0.2);cab.castShadow=true;g.add(cab);
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.24,0.3,0.06),glass);win.position.set(0,1.0,0.42);g.add(win);
  const rear=new THREE.Mesh(new THREE.BoxGeometry(1.24,0.3,0.06),glass);rear.position.set(0,1.0,-0.82);g.add(rear);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.1,0.7),blue);hood.position.set(0,0.85,0.9);g.add(hood);
  for(const s of [-1,1]){const hl=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshBasicMaterial({color:0xffe9a0}));hl.position.set(s*0.55,0.66,1.26);g.add(hl);}
  const bumper=new THREE.Mesh(new THREE.BoxGeometry(1.55,0.12,0.1),metal);bumper.position.set(0,0.38,1.28);g.add(bumper);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}

export const VEHICLE_KINDS={
  moto:{make:makeMoto,name:'موتوسيكل',maxSpeed:11,accel:9,turn:2.6,seatY:0.95},
  car:{make:makeCar,name:'عربية',maxSpeed:15,accel:7,turn:1.9,seatY:1.15},
};

export class Vehicles{
  constructor(scene,world){this.scene=scene;this.world=world;this.list=[];}
  clear(){for(const v of this.list)this.scene.remove(v.g);this.list.length=0;}
  deploy(kind,x,z,heading){
    const K=VEHICLE_KINDS[kind];const g=K.make();
    const v={kind,g,x,z,heading,speed:0,y:this.world.T.H(x,z)};
    g.position.set(x,v.y,z);g.rotation.y=heading;this.scene.add(g);this.list.push(v);return v;
  }
  nearest(x,z,maxd=3){let best=null,bd=maxd;for(const v of this.list){const d=Math.hypot(v.x-x,v.z-z);if(d<bd){bd=d;best=v;}}return best;}
  remove(v){this.scene.remove(v.g);const i=this.list.indexOf(v);if(i>=0)this.list.splice(i,1);}
  // قيادة: throttle -1..1, steer -1..1
  drive(v,throttle,steer,dt){
    const K=VEHICLE_KINDS[v.kind];
    const target=throttle*K.maxSpeed;
    v.speed=damp(v.speed,target,K.accel/K.maxSpeed*3,dt);
    if(Math.abs(v.speed)>0.5)v.heading+=steer*K.turn*dt*Math.sign(v.speed)*Math.min(1,Math.abs(v.speed)/4);
    const nx=v.x+Math.sin(v.heading)*v.speed*dt,nz=v.z+Math.cos(v.heading)*v.speed*dt;
    const h=this.world.T.H(nx,nz);
    if(h<0.2){v.speed*=0.5;} // مياه: بتبطئ جداً
    else{v.x=nx;v.z=nz;}
    const vv={x:v.x,z:v.z};this.world.collide(vv,0.9);v.x=vv.x;v.z=vv.z;
    v.y=this.world.T.H(v.x,v.z);
    // ميلان على المنحدر
    const ahead=this.world.T.H(v.x+Math.sin(v.heading)*1.2,v.z+Math.cos(v.heading)*1.2);
    v.g.position.set(v.x,v.y,v.z);v.g.rotation.y=v.heading;
    v.g.rotation.x=clamp((v.y-ahead)*0.5,-0.4,0.4);
  }
  park(v){v.g.position.set(v.x,this.world.T.H(v.x,v.z),v.z);}
  serialize(){return this.list.map(v=>[v.kind,+v.x.toFixed(1),+v.z.toFixed(1),+v.heading.toFixed(2)]);}
}
