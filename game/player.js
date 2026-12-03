import * as THREE from './vendor/three.module.js';
import { clamp, damp, dampAngle, lerp } from './util.js';

const skin=0xc99a73;
export class Player{
  constructor(scene){
    this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.heading=0;this.grounded=true;this.vy=0;this.swim=false;this.wade=0;this.walkT=0;this.speed=0;this.radius=0.38;this.fall=0;this.swing=0;
    const R=new THREE.Group();this.root=R;scene.add(R);
    const sk=new THREE.MeshStandardMaterial({color:skin,roughness:0.75});const fur=new THREE.MeshStandardMaterial({color:0x6b4a2c,roughness:1});const fur2=new THREE.MeshStandardMaterial({color:0x4a331f,roughness:1});const hair=new THREE.MeshStandardMaterial({color:0x1d1510,roughness:0.9});
    const cap=(r,l,m)=>{const g=new THREE.CapsuleGeometry(r,l,4,10);const me=new THREE.Mesh(g,m);me.castShadow=true;return me;};
    this.hips=new THREE.Group();this.hips.position.y=0.95;R.add(this.hips);
    const pelvis=cap(0.17,0.1,fur);pelvis.rotation.z=Math.PI/2;this.hips.add(pelvis);
    this.spine=new THREE.Group();this.spine.position.y=0.08;this.hips.add(this.spine);
    const torso=cap(0.19,0.34,sk);torso.position.y=0.33;torso.scale.set(1.1,1,0.72);this.spine.add(torso);
    const tun=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.27,0.46,12,1,true),fur);tun.position.y=0.1;tun.castShadow=true;tun.material.side=THREE.DoubleSide;this.spine.add(tun);
    const strap=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.22,0.12,12),fur2);strap.position.y=0.32;this.spine.add(strap);
    const neck=cap(0.06,0.04,sk);neck.position.y=0.62;this.spine.add(neck);
    this.head=new THREE.Group();this.head.position.y=0.75;this.spine.add(this.head);
    const hd=new THREE.Mesh(new THREE.SphereGeometry(0.12,16,12),sk);hd.scale.set(0.95,1.1,1);hd.castShadow=true;this.head.add(hd);
    const eyeM=new THREE.MeshStandardMaterial({color:0x1a1210,roughness:0.35});
    const eL=new THREE.Mesh(new THREE.SphereGeometry(0.017,8,6),eyeM);eL.position.set(-0.045,0.01,0.105);this.head.add(eL);
    const eR=new THREE.Mesh(new THREE.SphereGeometry(0.017,8,6),eyeM);eR.position.set(0.045,0.01,0.105);this.head.add(eR);
    const brM=new THREE.MeshStandardMaterial({color:0x241812,roughness:0.9});
    const bL=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.012,0.012),brM);bL.position.set(-0.047,0.055,0.1);bL.rotation.z=0.15;this.head.add(bL);
    const bR=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.012,0.012),brM);bR.position.set(0.047,0.055,0.1);bR.rotation.z=-0.15;this.head.add(bR);
    const nose=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,6),sk);nose.position.set(0,-0.015,0.115);this.head.add(nose);
    const hr=new THREE.Mesh(new THREE.SphereGeometry(0.128,16,12,0,Math.PI*2,0,Math.PI*0.62),hair);hr.position.y=0.012;hr.rotation.x=-0.25;this.head.add(hr);
    const hb=new THREE.Mesh(new THREE.SphereGeometry(0.1,12,8),hair);hb.position.set(0,0.0,-0.05);hb.scale.set(1.1,1.2,0.9);this.head.add(hb);
    const mk=(sgn)=>{const sh=new THREE.Group();sh.position.set(sgn*0.25,0.55,0);this.spine.add(sh);const up=cap(0.055,0.2,sk);up.position.y=-0.15;sh.add(up);const el=new THREE.Group();el.position.y=-0.3;sh.add(el);const lo=cap(0.048,0.2,sk);lo.position.y=-0.13;el.add(lo);const hand=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),sk);hand.position.y=-0.28;el.add(hand);return {sh,el};};
    this.armL=mk(-1);this.armR=mk(1);
    this.torsoMesh=torso;this.tunMesh=tun;this.baseTunMat=fur;this.baseTorsoMat=sk;
    this.armorTunMat=new THREE.MeshStandardMaterial({color:0x7a5c36,roughness:0.85});this.armorTunMat.side=THREE.DoubleSide;
    this.wpnHolder=new THREE.Group();this.wpnHolder.position.set(0,-0.28,0.03);this.armR.el.add(this.wpnHolder);
    this.wpnMesh=null;
    const mkLeg=(sgn)=>{const hp=new THREE.Group();hp.position.set(sgn*0.1,0,0);this.hips.add(hp);const th=cap(0.075,0.25,sk);th.position.y=-0.22;hp.add(th);const kn=new THREE.Group();kn.position.y=-0.46;hp.add(kn);const sh=cap(0.06,0.27,sk);sh.position.y=-0.22;kn.add(sh);const ft=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.06,0.2),sk);ft.position.set(0,-0.46,0.05);kn.add(ft);
      const wrap=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.065,0.12,8),fur2);wrap.position.y=-0.12;kn.add(wrap);return {hp,kn};};
    this.legL=mkLeg(-1);this.legR=mkLeg(1);
    R.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
    this.shadowBlob=null;
  }
  setPos(x,y,z){this.pos.set(x,y,z);this.root.position.copy(this.pos);}
  setArmor(on){this.tunMesh.material=on?this.armorTunMat:this.baseTunMat;this.torsoMesh.material=on?this.armorTunMat:this.baseTorsoMat;}
  setWeapon(kind){
    if(this.wpnMesh){this.wpnHolder.remove(this.wpnMesh);this.wpnMesh=null;}
    if(!kind)return;
    const wood=new THREE.MeshStandardMaterial({color:0x6a4e32,roughness:0.9});
    const stone=new THREE.MeshStandardMaterial({color:0x8d887e,roughness:0.7});
    const g=new THREE.Group();
    if(kind==='spear'){
      const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.025,1.5,6),wood);sh.position.y=0.45;g.add(sh);
      const tip=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.22,6),stone);tip.position.y=1.3;g.add(tip);
      g.rotation.x=0.5;
    }else if(kind==='sword'||kind==='ironSword'){
      if(kind==='ironSword'){const bl2=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.68,0.016),new THREE.MeshStandardMaterial({color:0xb8c0c8,roughness:0.35,metalness:0.6}));bl2.position.y=0.48;g.add(bl2);
        const gd=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.03,0.03),wood);gd.position.y=0.13;g.add(gd);
        const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.14,6),wood);hd.position.y=0.05;g.add(hd);g.rotation.x=0.4;
        g.traverse(o=>{if(o.isMesh)o.castShadow=true;});this.wpnHolder.add(g);this.wpnMesh=g;return;}
      const bl=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.62,0.014),stone);bl.position.y=0.45;g.add(bl);
      const gd=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.03,0.03),wood);gd.position.y=0.13;g.add(gd);
      const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.14,6),wood);hd.position.y=0.05;g.add(hd);
      g.rotation.x=0.4;
    }else if(kind==='bow'){
      const arc=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.018,6,14,Math.PI*1.1),wood);arc.rotation.z=Math.PI/2-0.55*Math.PI/2;arc.rotation.y=Math.PI/2;g.add(arc);
      const st=new THREE.Mesh(new THREE.CylinderGeometry(0.005,0.005,0.8,4),new THREE.MeshBasicMaterial({color:0xd8d0b8}));g.add(st);
      g.rotation.x=0.3;
    }
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
    this.wpnHolder.add(g);this.wpnMesh=g;
  }
  animate(dt){
    if(this.riding){
      this.hips.position.y=0.85;this.hips.rotation.x=0.35;this.spine.rotation.x=0.15;
      this.legL.hp.rotation.x=-1.5;this.legR.hp.rotation.x=-1.5;this.legL.kn.rotation.x=1.3;this.legR.kn.rotation.x=1.3;
      this.armL.sh.rotation.x=-1.1;this.armR.sh.rotation.x=-1.1;this.armL.el.rotation.x=-0.5;this.armR.el.rotation.x=-0.5;
      this.armL.sh.rotation.z=-0.25;this.armR.sh.rotation.z=0.25;this.head.rotation.x=-0.05;
      if(this.swing>0){this.swing-=dt;this.armR.sh.rotation.x=-2.3+Math.sin((1-clamp(this.swing/0.35,0,1))*Math.PI)*1.9;}
      this.root.position.copy(this.pos);this.root.rotation.y=this.heading;return;
    }
    const sp=this.speed;const sw=this.swim;
    const f=sp>0.1?sp*0.85:0;this.walkT+=dt*f*(sw?0.6:1);
    const a=Math.sin(this.walkT*1.5)*clamp(sp/4,0,1.1)*(sw?0.8:1);const b=Math.cos(this.walkT*1.5);
    const run=clamp(sp/6,0,1);
    if(sw){
      this.hips.position.y=0.4;this.hips.rotation.x=1.05;this.legL.hp.rotation.x=Math.sin(this.walkT*3)*0.4;this.legR.hp.rotation.x=-Math.sin(this.walkT*3)*0.4;this.legL.kn.rotation.x=0.2;this.legR.kn.rotation.x=0.2;
      this.armL.sh.rotation.x=-2.4+Math.sin(this.walkT*1.6)*0.9;this.armR.sh.rotation.x=-2.4-Math.sin(this.walkT*1.6)*0.9;this.armL.sh.rotation.z=-0.2;this.armR.sh.rotation.z=0.2;
      this.spine.rotation.x=-0.3;this.head.rotation.x=-0.5;
    }else{
      this.hips.rotation.x=lerp(this.hips.rotation.x,0.1*run,0.2);this.hips.position.y=0.95-Math.abs(a)*0.02*(1+run)-(this.grounded?0:-0.05);
      const air=!this.grounded;
      this.legL.hp.rotation.x=air?-0.8:a*(0.7+run*0.5);this.legR.hp.rotation.x=air?0.5:-a*(0.7+run*0.5);
      this.legL.kn.rotation.x=air?1.0:Math.max(0,-b)*(0.5+run*1.0)*clamp(sp/3,0,1);this.legR.kn.rotation.x=air?0.4:Math.max(0,b)*(0.5+run*1.0)*clamp(sp/3,0,1);
      this.armL.sh.rotation.x=air?-1.8:-a*(0.7+run*0.5);this.armR.sh.rotation.x=air?-1.8:a*(0.7+run*0.5);
      this.armL.el.rotation.x=-0.3-run*0.9;this.armR.el.rotation.x=-0.3-run*0.9;this.armL.sh.rotation.z=air?-0.8:-0.08;this.armR.sh.rotation.z=air?0.8:0.08;
      this.spine.rotation.x=0.05+run*0.18;this.head.rotation.x=-0.1*run;
    }
    if(this.swing>0){this.swing-=dt;const k=1-clamp(this.swing/0.35,0,1);this.armR.sh.rotation.x=-2.3+Math.sin(k*Math.PI)*1.9;this.armR.el.rotation.x=-0.5;this.spine.rotation.y=Math.sin(k*Math.PI)*0.45;}
    else this.spine.rotation.y=0;
    this.root.position.copy(this.pos);this.root.rotation.y=this.heading;
  }
}
