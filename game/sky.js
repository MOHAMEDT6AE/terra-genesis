import * as THREE from './vendor/three.module.js';
import { Sky } from './vendor/Sky.js';
import { clamp, lerp, smooth, mulberry32 } from './util.js';
import { makeCloudTexture } from './assets.js';

const FOG=[ // sun elevation (sin) -> color
 [-1,new THREE.Color(0x05080f)],[-0.12,new THREE.Color(0x0a1020)],[0.0,new THREE.Color(0xd98a5a)],[0.12,new THREE.Color(0xc9c2b4)],[0.4,new THREE.Color(0xa9c8e0)],[1,new THREE.Color(0x9cc4e6)]];
function fogColor(e,out){for(let i=0;i<FOG.length-1;i++){if(e<=FOG[i+1][0]){const t=(e-FOG[i][0])/(FOG[i+1][0]-FOG[i][0]);return out.copy(FOG[i][1]).lerp(FOG[i+1][1],clamp(t,0,1));}}return out.copy(FOG[FOG.length-1][1]);}

export class Atmosphere{
  constructor(renderer,scene,camera){
    this.renderer=renderer;this.scene=scene;this.camera=camera;
    this.sky=new Sky();this.sky.scale.setScalar(4500);scene.add(this.sky);
    const u=this.sky.material.uniforms;u.turbidity.value=5;u.rayleigh.value=1.6;u.mieCoefficient.value=0.004;u.mieDirectionalG.value=0.82;
    this.sun=new THREE.DirectionalLight(0xfff1d6,2.6);this.sun.castShadow=true;scene.add(this.sun);scene.add(this.sun.target);
    this.moon=new THREE.DirectionalLight(0x6f8bd0,0.0);scene.add(this.moon);
    this.hemi=new THREE.HemisphereLight(0xbcd8ff,0x4a4030,0.9);scene.add(this.hemi);
    this.fog=new THREE.Fog(0x9cc4e6,60,520);scene.fog=this.fog;
    this.time=8.5; // hours
    this.sunDir=new THREE.Vector3();this.fc=new THREE.Color();
    this.pmrem=new THREE.PMREMGenerator(renderer);this.envT=0;this.envScene=new THREE.Scene();this.envSky=new Sky();this.envSky.scale.setScalar(1000);this.envScene.add(this.envSky);
    // stars
    const r=mulberry32(4);const sp=new Float32Array(3000*3);for(let i=0;i<3000;i++){const a=r()*6.283,b=Math.acos(r()*1.0-0.02);const R=3800;sp[i*3]=Math.sin(b)*Math.cos(a)*R;sp[i*3+1]=Math.cos(b)*R;sp[i*3+2]=Math.sin(b)*Math.sin(a)*R;}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    this.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(this.stars);
    // clouds
    const ct=makeCloudTexture();ct.repeat.set(3,3);
    this.cloudMat=new THREE.MeshBasicMaterial({map:ct,transparent:true,opacity:0.85,depthWrite:false,fog:false,color:0xffffff,side:THREE.DoubleSide});
    this.clouds=new THREE.Mesh(new THREE.CircleGeometry(3200,48),this.cloudMat);this.clouds.rotation.x=-Math.PI/2;this.clouds.position.y=620;this.clouds.renderOrder=-1;scene.add(this.clouds);
    this.ct=ct;this.moonDisc=new THREE.Mesh(new THREE.CircleGeometry(90,24),new THREE.MeshBasicMaterial({color:0xdfe8ff,fog:false,transparent:true,opacity:0}));scene.add(this.moonDisc);
    this.shadowSize=45;this.applyShadow(1024);
    this.setTime(this.time,new THREE.Vector3());
  }
  applyShadow(size){const s=this.sun.shadow;s.mapSize.set(size,size);const c=s.camera;const R=this.shadowSize;c.left=-R;c.right=R;c.top=R;c.bottom=-R;c.near=1;c.far=400;c.updateProjectionMatrix();s.bias=-0.0004;s.normalBias=0.35;if(s.map){s.map.dispose();s.map=null;}}
  setShadows(on,size=1024){this.renderer.shadowMap.enabled=on;this.sun.castShadow=on;if(on)this.applyShadow(size);this.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}
  get hour(){return this.time;}
  setTime(h,focus,dt=0){
    this.time=((h%24)+24)%24;const ang=(this.time-6)/24*Math.PI*2; // 6:00 sunrise east
    const el=Math.sin(ang);const az=Math.cos(ang);
    this.sunDir.set(az*0.9,el,0.42*az*0+0.35).normalize();
    const sd=this.sunDir;const u=this.sky.material.uniforms;u.sunPosition.value.copy(sd);
    const day=smooth(-0.05,0.25,el),night=1-smooth(-0.2,0.02,el);
    this.sun.position.copy(focus).addScaledVector(sd,200);this.sun.target.position.copy(focus);this.sun.target.updateMatrixWorld();
    // sun colour warm at low elevation
    this.sun.color.setHSL(0.09+0.03*smooth(0,0.5,el),0.55*(1-smooth(0,0.55,el))+0.1,0.62+0.2*smooth(0,0.6,el));
    this.sun.intensity=clamp(el*3.4,0,2.8)*(el>0?1:0);
    
    this.moon.position.set(focus.x-sd.x*200,Math.max(90,-sd.y*200),focus.z-sd.z*200+40);this.moon.target.position.copy(focus);this.moon.target.updateMatrixWorld();this.moon.intensity=0.75*night;
    this.hemi.intensity=lerp(0.42,0.85,day);this.hemi.color.setHex(0xbcd8ff).lerp(new THREE.Color(0x4a62a0),night);this.hemi.groundColor.setHex(0x4a4030).lerp(new THREE.Color(0x10131c),night);
    fogColor(el,this.fc);this.fog.color.copy(this.fc);this.scene.background=null;
    this.fog.near=lerp(25,70,day);this.fog.far=lerp(300,560,day)*(1);
    u.rayleigh.value=lerp(0.2,1.6,day)+ (1-Math.abs(el))*0.0;
    this.stars.material.opacity=clamp(night*1.1,0,1)*0.9;this.stars.position.copy(this.camera.position);
    this.sky.position.copy(this.camera.position);
    this.clouds.position.set(this.camera.position.x,620,this.camera.position.z);
    const cl=new THREE.Color().setHSL(0.6,0.15,lerp(0.12,1,day));this.cloudMat.color.copy(cl);
    if(el<0.18&&el>-0.1)this.cloudMat.color.lerp(new THREE.Color(0xffa070),0.5);
    this.cloudMat.opacity=lerp(0.35,0.85,day);
    this.moonDisc.position.copy(this.camera.position).addScaledVector(sd,-3300);this.moonDisc.lookAt(this.camera.position);this.moonDisc.material.opacity=night*0.9;
    this.el=el;this.day=day;this.night=night;
    this.renderer.toneMappingExposure=lerp(1.25,0.85,day);
  }
  updateEnv(){
    this.envSky.material.uniforms.sunPosition.value.copy(this.sunDir);const eu=this.envSky.material.uniforms;eu.turbidity.value=5;eu.rayleigh.value=lerp(0.2,1.6,this.day);
    const rt=this.pmrem.fromScene(this.envScene,0,0.1,2000);if(this.envRT)this.envRT.dispose();this.envRT=rt;this.envTex=rt.texture;if(this.onEnv)this.onEnv(rt.texture,0.5*this.day+0.05);
  }
  tick(dt,focus,speed=1){
    this.setTime(this.time+dt*speed*24/(16*60),focus);
    this.ct.offset.x+=dt*0.0006;this.ct.offset.y+=dt*0.0003;
    this.envT-=dt;if(this.envT<=0){this.envT=20;this.updateEnv();}
    // shadow follows player, snapped to texel
    const R=this.shadowSize;const tex=2*R/this.sun.shadow.mapSize.x;
    this.sun.position.copy(focus).addScaledVector(this.sunDir,200);
  }
}
