import * as THREE from './vendor/three.module.js';
import { World } from './world.js';
import { Atmosphere } from './sky.js';
import { Grass } from './grass.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { QUESTS, Quests } from './quests.js';
import { Animals, KINDS, LOOT_NAMES } from './animals.js';
import { Vehicles, VEHICLE_KINDS } from './vehicles.js';
import { Sound } from './audio.js';
import { FX } from './fx.js';
import { clamp, lerp, damp, dampAngle } from './util.js';

const DEFAULTS={quality:'medium',fps:60,uiScale:1,sens:1,sound:true};
const QCAP={low:1.0,medium:1.35,high:1.75};
const V=2;
const NEWINV=()=>({stick:0,stone:0,fiber:0,wood:0,axe:0,pickaxe:0,spear:0,sword:0,bow:0,arrow:0,armor:0,meatRaw:0,meatCooked:0,hide:0,fang:0,crystal:0,mountHeart:0,copper:0,iron:0,copperIngot:0,ironIngot:0,ironSword:0,ironPick:0,moto:0,car:0,place:{}});
const RECIPES=[
 {id:'axe',name:'فأس حجرية',desc:'تقطع بيها الأشجار وتجيب خشب',cost:{stick:2,stone:2,fiber:2},once:true,owned:i=>i.axe>0},
 {id:'pickaxe',name:'معول حجري',desc:'تكسر بيه الصخور وتجيب حجارة',cost:{stick:2,stone:3,fiber:2},once:true,owned:i=>i.pickaxe>0},
 {id:'campfire',name:'موقد نار',desc:'نور وأمان بالليل، وبيجدد صحتك قريب منه',cost:{wood:3,stone:4}},
 {id:'floor',name:'أرضية خشبية',desc:'قطعة بناء 3×3 متر',cost:{wood:4}},
 {id:'wall',name:'جدار خشبي',desc:'قطعة جدار 3 متر',cost:{wood:4}},
 {id:'door',name:'جدار بباب',desc:'جدار فيه مدخل',cost:{wood:5}},
 {id:'roof',name:'سقف خشبي',desc:'قطعة سقف 3×3 متر',cost:{wood:3}},
 {id:'spear',name:'رمح حجري',desc:'سلاح صيد بمدى أطول',cost:{stick:2,stone:2,fiber:1},once:true,owned:i=>i.spear>0},
 {id:'sword',name:'سيف حجري',desc:'ضرر أعلى في القتال القريب',cost:{wood:2,stone:3,fiber:2},once:true,owned:i=>i.sword>0},
 {id:'bow',name:'قوس صيد',desc:'يضرب من بعيد بالسهام',cost:{stick:3,fiber:3},once:true,owned:i=>i.bow>0},
 {id:'arrow',name:'5 سهام',desc:'ذخيرة للقوس',cost:{stick:2,fiber:1,stone:1}},
 {id:'armor',name:'درع جلدي',desc:'يقلل ضرر الهجمات 45%. محتاج جلود من الصيد',cost:{hide:6,fiber:4},once:true,owned:i=>i.armor>0},
 {id:'furnace',name:'فرن صهر',desc:'يصهر الخام لسبايك. ابنيه من «بناء» بعد الصناعة',cost:{wood:2,stone:8}},
 {id:'workbench',name:'طاولة عمل',desc:'تفتح صناعة الأدوات الحديدية جنبها',cost:{wood:8}},
 {id:'ironSword',name:'سيف حديدي',desc:'أقوى سلاح قريب. محتاج طاولة عمل قريبة',cost:{ironIngot:3,wood:2,hide:1},once:true,owned:i=>i.ironSword>0,bench:true},
 {id:'ironPick',name:'معول حديدي',desc:'يكسر الصخور في ضربتين. محتاج طاولة عمل قريبة',cost:{ironIngot:2,wood:2},once:true,owned:i=>i.ironPick>0,bench:true},
 {id:'lab',name:'معمل',desc:'قلب التقنية: يصنع المركبات. محتاج قلب الجبل من غول الكهف وطاولة عمل قريبة',cost:{wood:10,stone:10,copperIngot:4,crystal:3,mountHeart:1},bench:true},
 {id:'moto',name:'موتوسيكل',desc:'سريع وخفيف. انشره من الحقيبة واركبه. محتاج معمل قريب',cost:{ironIngot:4,wood:4,hide:2},once:true,owned:i=>i.moto>0,lab:true},
 {id:'car',name:'عربية',desc:'أسرع وأثقل. محتاجة معمل قريب',cost:{ironIngot:8,copperIngot:4,wood:6,hide:4},once:true,owned:i=>i.car>0,lab:true},
 {id:'generator',name:'مولد كهربا',desc:'أول خطوة للكهربا. محتاج معمل قريب',cost:{ironIngot:6,copperIngot:6,crystal:2},lab:true},
 {id:'lamp',name:'عمود نور',desc:'بينور المكان بالليل. محتاج معمل قريب',cost:{ironIngot:2,copperIngot:2,crystal:1},lab:true},
 {id:'beacon',name:'منارة الأمل',desc:'قمّة الحضارة: ابنيها وعلّم على بداية عالم جديد. محتاجة معمل قريب',cost:{ironIngot:12,copperIngot:8,crystal:6,stone:20},lab:true},
];
for(const r of RECIPES)r.can=(inv)=>Object.entries(r.cost).every(([k,v])=>(inv[k]||0)>=v);


function inp_has(g,k){return g.inv[k]>0;}
export class Game{
  constructor(root,adapters){
    this.root=root;this.ad=adapters;this.state='boot';
    this.settings={...DEFAULTS,...(adapters.settingsAdapter.load()||{})};
    this.canvas=document.createElement('canvas');this.canvas.className='tg-canvas';root.appendChild(this.canvas);
    let gl;
    this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:true,powerPreference:'high-performance'});
    const r=this.renderer;r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=0.85;
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(62,1,0.2,3800);
    this.input=new Input(root);this.input.onPause=()=>{if(this.state==='play')this.pause();else if(this.state==='paused')this.resume();};
    this.quests=new Quests();this.qc={chopped:0,mined:0,kills:0,drank:0,cooked:0,tamed:0};
    this.ui=new UI(root,{pause:()=>this.pause(),bag:()=>this.openBag(),craft:()=>this.openCraft(),build:()=>this.toggleBuild(),buildRot:()=>{this.bs.rot=(this.bs.rot+1)%2;},buildPlace:()=>this.placePiece(),buildExit:()=>this.toggleBuild(false),buildDemo:()=>{this.bs.demo=!this.bs.demo;this.bs.key='';this.refreshBuildBar();},menuAction:a=>this.menuAction(a),pauseAction:a=>this.pauseAction(a),quests:()=>this.openQuests()});
    this.dprScale=1;this.fpsAcc=0;this.fpsN=0;this.slowT=0;this.fastT=0;this.lastRender=0;
    this.yaw=0;this.pitch=0.34;this.dist=4.7;this.camPos=new THREE.Vector3();
    this.stats={health:100,hunger:100,thirst:100,stamina:100};this.inv=NEWINV();this.dayHours=0;this.bs={on:false,sel:'campfire',rot:0,ghost:null,key:'',demo:false};
    this.equip=null;this.atkCd=0;this.nightWarned=false;this.golemKilled=false;this.golemT=0;
    this.resize();window.addEventListener('resize',()=>this.resize());
    new ResizeObserver(()=>this.resize()).observe(root);
    this.ui.loading();
    this.boot();
    this._raf=0;this.last=performance.now();this.loop=this.loop.bind(this);this._raf=requestAnimationFrame(this.loop);
    window.__tg=this;
  }
  async boot(){
    await new Promise(r=>setTimeout(r,30));
    this.atm=new Atmosphere(this.renderer,this.scene,this.camera);
    this.atm.onEnv=(tex,i)=>{const m=this.world.waterMat;if(!m.envMap){m.envMap=tex;m.needsUpdate=true;}m.envMapIntensity=i;};
    this.world=new World(this.scene,this.settings.quality);
    this.grass=new Grass(this.scene,this.world.T,this.settings.quality==='low'?3000:5500);
    this.player=new Player(this.scene);
    this.vehicles=new Vehicles(this.scene,this.world);this.riding=null;this.sound=new Sound();this.beaconPlaced=false;this.fx=new FX(this.scene,this.camera,root,this.world);this.hitStop=0;
    this.animals=new Animals(this.scene,this.world);
    this.animals.onKill=a=>{this.sound.play('die');this.fx.burst(a.x,a.y+0.6,a.z,{n:12,color:0xcfcfcf,speed:2,up:1.8,life:0.6,grav:5});this.qc.kills++;if(a.kind==='golem'){this.golemKilled=true;this.ui.toast('⚡ قتلت غول الكهف الأسطوري! خد قلب الجبل','good');}};
    this.animals.onHurt=(a,dmg)=>{this.fx.number(a.x,a.y+1.4,a.z,'-'+dmg,'#ffd34d');this.fx.burst(a.x,a.y+0.9,a.z,{n:9,color:0xff5540,speed:2.6,up:1.6,life:0.5,grav:7});};
    const sp=this.world.T.spawn;this.player.setPos(sp.x,this.world.T.H(sp.x,sp.z),sp.z);
    this.applyQuality();
    this.ui.setLoad(0.05,'جاري تكوين الجزيرة...');
    await this.world.loadAround(sp.x,sp.z,p=>this.ui.setLoad(0.1+p*0.85,'جاري زراعة الأشجار...'));
    this.atm.updateEnv();
    this.ui.setLoad(1,'جاهز');
    this.state='menu';this.ui.menu(!!this.ad.saveAdapter.load());
    this.camPlaceholder();
  }
  camPlaceholder(){const p=this.player.pos;this.menuT=0;}
  resize(){const w=this.root.clientWidth||innerWidth,h=this.root.clientHeight||innerHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.vw=w;this.vh=h;this.applyPR();this.ui&&(this.ui.rot.hidden=!(h>w));}
  applyPR(){const pr=Math.min(devicePixelRatio||1,QCAP[this.settings.quality])*this.dprScale;this.renderer.setPixelRatio(Math.max(0.5,pr));this.renderer.setSize(this.vw,this.vh,false);}
  applyQuality(){
    const q=this.settings.quality;this.world.setQuality(q);this.dprScale=1;this.applyPR();
    if(q==='low')this.atm.setShadows(false);else this.atm.setShadows(true,q==='high'?2048:1024);
    this.input.setScale(this.settings.uiScale,0.9);
    this.atm.shadowSize=q==='low'?40:45;
  }
  // ---- menus
  menuAction(a){
    if(a==='new'){this.newGame();}else if(a==='cont'){this.continueGame();}else if(a==='settings'){this.openSettings(()=>this.ui.menu(!!this.ad.saveAdapter.load()));}
    else if(a==='help'){this.ui.help(()=>this.ui.menu(!!this.ad.saveAdapter.load()));}
  }
  openQuests(){if(this.state!=='play'&&this.state!=='paused')return;this.state='paused';this.ui.quests(QUESTS,this.quests.idx,()=>{this.ui.clear();this.state='play';this.last=performance.now();});}
  pauseAction(a){
    if(a==='resume')this.resume();else if(a==='bag')this.openBag(true);else if(a==='settings')this.openSettings(()=>this.ui.pauseMenu());else if(a==='help')this.ui.help(()=>this.ui.pauseMenu());else if(a==='save'){this.save();this.ui.toast('تم الحفظ','good');this.resume();}
  }
  openSettings(back){
    this.ui.settings(this.settings,(k,v)=>{this.settings[k]=v;this.ad.settingsAdapter.save(this.settings);if(k==='quality'){this.applyQuality();}if(k==='uiScale')this.input.setScale(v,0.9);if(k==='sound')this.sound.on=v;},back,this.ad.saveAdapter.load()?()=>{this.ad.saveAdapter.clear();this.ui.menu(false);}:null);
  }
  openBag(fromPause){if(this.state!=='play'&&this.state!=='paused')return;this.state='paused';const show=()=>this.ui.bag(this.inv,this.equip,{back:()=>{this.ui.clear();this.state='play';this.last=performance.now();},onEquip:id=>{this.setEquip(id);show();},onEat:id=>{this.doEat(id);show();},onDeploy:k=>{this.deployVehicle(k);show();}});show();}
  deployVehicle(kind){if((this.inv[kind]||0)<=0)return;const P=this.player;const fx=Math.sin(P.heading),fz=Math.cos(P.heading);this.inv[kind]--;this.vehicles.deploy(kind,P.pos.x+fx*3,P.pos.z+fz*3,P.heading+Math.PI);this.ui.toast(kind==='car'?'نزلت العربية':'نزل الموتوسيكل','good');}
  setEquip(id){if(!this.inv[id])return;this.equip=this.equip===id?null:id;this.player.setWeapon(this.equip);this.input.setAtkVisible(true);this.ui.setWeapon(this.weaponLabel());}
  weaponLabel(){if(!this.equip)return '';return {spear:'رمح حجري',sword:'سيف حجري',ironSword:'سيف حديدي',bow:'قوس'}[this.equip]+(this.equip==='bow'?` (${this.inv.arrow||0})`:'');}
  doEat(id){const S=this.stats;
    if(id==='meatCooked'&&this.inv.meatCooked>0){this.inv.meatCooked--;S.hunger=clamp(S.hunger+40,0,100);S.health=clamp(S.health+4,0,100);this.sound.play('eat');this.ui.toast('أكلت لحم مشوي','good');}
    else if(id==='meatRaw'&&this.inv.meatRaw>0){this.inv.meatRaw--;S.hunger=clamp(S.hunger+8,0,100);S.health=clamp(S.health-4,0,100);this.sound.play('eat');this.ui.damage('hurt');this.ui.toast('اللحم النيء تعبك شوية','bad');}
    this.ui.setWeapon(this.weaponLabel());}
  clearPieces(){const W=this.world;for(const p of W.pieces){W.structGroup.remove(p.mesh);}for(const l of W.lamps)W.structGroup.remove(l.light);W.pieces.length=0;W.fires.length=0;W.lamps.length=0;W.sboxes.length=0;}
  nearBench(){return this.world.pieces.some(p=>p.type==='workbench'&&Math.hypot(p.x-this.player.pos.x,p.z-this.player.pos.z)<8);}
  nearLab(){return this.world.pieces.some(p=>p.type==='lab'&&Math.hypot(p.x-this.player.pos.x,p.z-this.player.pos.z)<9);}
  openCraft(){if(this.state!=='play'&&this.state!=='paused')return;this.state='paused';const show=()=>this.ui.craft(RECIPES.filter(r=>['axe','pickaxe','campfire','spear'].includes(r.id)),this.inv,id=>{this.doCraft(id);show();},()=>{this.ui.clear();this.state='play';this.last=performance.now();},this.nearBench(),this.nearLab());show();}
  doCraft(id){const r=RECIPES.find(x=>x.id===id);if(!r||!r.can(this.inv)||(r.once&&r.owned(this.inv)))return;
    if(r.bench&&!this.nearBench()){this.ui.toast('محتاج تكون جنب طاولة عمل','bad');return;}
    if(r.lab&&!this.nearLab()){this.ui.toast('محتاج تكون جنب المعمل','bad');return;}
    for(const [k,v] of Object.entries(r.cost))this.inv[k]-=v;
    if(id==='axe')this.inv.axe=1;else if(id==='pickaxe')this.inv.pickaxe=1;
    else if(id==='spear'||id==='sword'||id==='bow'){this.inv[id]=1;if(!this.equip&&id!=='bow')this.setEquip(id);else{this.input.setAtkVisible(!!this.equip);this.ui.setWeapon(this.weaponLabel());}}
    else if(id==='arrow'){this.inv.arrow+=5;if(this.equip==='bow')this.ui.setWeapon(this.weaponLabel());}
    else if(id==='armor'){this.inv.armor=1;this.player.setArmor(true);}
    else if(id==='ironSword'){this.inv.ironSword=1;this.setEquip('ironSword');}
    else if(id==='ironPick'){this.inv.ironPick=1;}
    else if(id==='moto'||id==='car'){this.inv[id]=1;}
    else this.inv.place[id]=(this.inv.place[id]||0)+1;this.sound.play('craft');this.ui.toast('صنعت: '+r.name,'good');}
  toggleBuild(force){const on=force===undefined?!this.bs.on:force;if(on&&this.state!=='play')return;this.bs.on=on;if(!on)this.bs.demo=false;if(!on&&this.bs.ghost){this.scene.remove(this.bs.ghost);this.bs.ghost=null;this.bs.key='';}
    if(this.ui&&this.ui.bb)this.ui.buildBar(on,this.inv,this.bs.sel,t=>{this.bs.sel=t;this.bs.key='';this.ui.buildBar(true,this.inv,t,()=>{});this.refreshBuildBar();});
    if(on&&!Object.values(this.inv.place).some(v=>v>0))this.ui.toast('اصنع قطع بناء الأول من «صناعة»');}
  refreshBuildBar(){if(!this.bs.on)return;this.ui.buildBar(true,this.inv,this.bs.sel,t=>{this.bs.sel=t;this.bs.demo=false;this.bs.key='';this.refreshBuildBar();},this.bs.demo);}
  buildSpec(){const P=this.player;const fx=Math.sin(P.heading),fz=Math.cos(P.heading);const px=P.pos.x+fx*3.4,pz=P.pos.z+fz*3.4;return this.world.pieceSpec(this.bs.sel,px,pz,this.bs.rot);}
  updateGhost(){if(!this.bs.on)return;const W=this.world;
    if(this.bs.demo){const P=this.player;const fx=Math.sin(P.heading),fz=Math.cos(P.heading);const p=W.nearestPiece(P.pos.x+fx*2,P.pos.z+fz*2,3.4);const key='d'+(p?p.key:'none');
      if(key!==this.bs.key){if(this.bs.ghost)this.scene.remove(this.bs.ghost);this.bs.ghost=null;if(p){const g=p.type==='campfire'?new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.7,0.5,12),new THREE.MeshBasicMaterial()):W.makePieceMesh(p.type,{x:p.x,z:p.z,level:p.level,rot:p.rot});g.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshBasicMaterial({color:0xff4433,transparent:true,opacity:0.5,depthWrite:false});});if(p.type==='campfire')g.position.set(p.x,p.level+0.25,p.z);g.scale.multiplyScalar(1.03);this.scene.add(g);this.bs.ghost=g;}this.bs.key=key;this.bs.target=p;}
      this.ui.setPrompt(this.bs.target?'اهدم '+({floor:'الأرضية',wall:'الجدار',door:'الباب',roof:'السقف',campfire:'الموقد'}[this.bs.target.type]):'قرّب من قطعة بناء عشان تهدمها');return;}
const s=this.buildSpec();const key=this.bs.sel+s.x+s.z+s.rot;const err=W.canPlace(this.bs.sel,s);const have=(this.inv.place[this.bs.sel]||0)>0;const ok=!err&&have;
    if(key!==this.bs.key||this.bs.ok!==ok){if(this.bs.ghost)this.scene.remove(this.bs.ghost);const g=this.bs.sel==='campfire'?new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,0.3,12),new THREE.MeshBasicMaterial({color:ok?0x66ff88:0xff6655,transparent:true,opacity:0.5})):W.makePieceMesh(this.bs.sel,s);
      g.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshBasicMaterial({color:ok?0x66ff88:0xff6655,transparent:true,opacity:0.5,depthWrite:false});});
      if(this.bs.sel==='campfire')g.position.set(s.x,s.level+0.15,s.z);this.scene.add(g);this.bs.ghost=g;this.bs.key=key;this.bs.ok=ok;this.bs.err=err;this.bs.spec=s;}
    this.ui.setPrompt(ok?'ضع '+({floor:'الأرضية',wall:'الجدار',door:'الباب',roof:'السقف',campfire:'الموقد'}[this.bs.sel]):(err||(have?'':'مفيش قطع كفاية، اصنع من «صناعة»')));}
  placePiece(){if(!this.bs.on)return;
    if(this.bs.demo){const p=this.bs.target;if(!p){this.ui.toast('مفيش قطعة قدامك','bad');return;}this.fx.debris(p.x,p.level+0.8,p.z,this.world.mats.plank);this.fx.burst(p.x,p.level+1,p.z,{n:10,color:0xd8a860,speed:2.6,up:2,life:0.6});this.sound.play('shatter');this.camShake=0.22;this.world.removePiece(p);this.inv.place[p.type]=(this.inv.place[p.type]||0)+1;this.bs.key='';this.bs.target=null;this.refreshBuildBar();this.ui.toast('هدمت القطعة ورجعت للحقيبة','good');return;}
const s=this.buildSpec();const err=this.world.canPlace(this.bs.sel,s);if((this.inv.place[this.bs.sel]||0)<=0){this.ui.toast('مفيش قطع كفاية','bad');return;}if(err){this.ui.toast(err,'bad');return;}
    this.world.addPiece(this.bs.sel,s);this.inv.place[this.bs.sel]--;this.bs.key='';this.refreshBuildBar();this.sound.play('place');this.ui.toast('تم البناء','good');if(this.bs.sel==='beacon'&&!this.beaconPlaced)this.checkVictory();}
  checkVictory(){this.beaconPlaced=true;this.save();setTimeout(()=>{this.state='paused';this.sound.play('win');this.ui.victory({days:1+Math.floor(this.dayHours/24),pieces:this.world.pieces.length,vehicles:this.vehicles.list.length},()=>{this.ui.clear();this.state='play';this.last=performance.now();});},1200);}
  pause(){if(this.state!=='play')return;this.state='paused';this.save();this.ui.pauseMenu();}
  resume(){try{this.root.scrollIntoView({block:'end'});}catch(e){}this.ui.clear();this.state='play';this.last=performance.now();}
  // ---- game start
  fresh(){const sp=this.world.T.spawn;this.stats={health:100,hunger:90,thirst:85,stamina:100};this.inv=NEWINV();this.clearPieces();this.toggleBuild(false);this.atm.time=8.2;this.dayHours=0;this.world.collected.clear();this.world.noteRead.clear();
    this.equip=null;this.player.setWeapon(null);this.player.setArmor(false);this.input.setAtkVisible(true);this.ui.setWeapon('');
    this.qc={chopped:0,mined:0,kills:0,drank:0,cooked:0,tamed:0};this.quests.idx=0;if(this.animals)this.animals.clear();this.nightWarned=false;this.golemKilled=false;if(this.vehicles)this.vehicles.clear();this.riding=null;this.beaconPlaced=false;this.sound.engineStop();this.hitStop=0;if(this.fx)this.fx.clear();
    this.player.setPos(sp.x,this.world.T.H(sp.x,sp.z),sp.z);this.player.vy=0;this.yaw=Math.PI*0.9;this.pitch=0.38;this.sinceSave=0;this.lastNote=null;}
  begin(){this.sound.init();this.sound.resume();try{this.root.scrollIntoView({block:'end',inline:'nearest'});}catch(e){}this.ui.clear();this.ui.showHud(true);this.state='play';this.last=performance.now();this.ui.setHint('');setTimeout(()=>this.ui.setHint(''),0);this.input.setScale(this.settings.uiScale,0.9);}
  async newGame(){this.fresh();this.ad.saveAdapter.save&&this.ad.saveAdapter.clear();await this.world.loadAround(this.player.pos.x,this.player.pos.z);this.begin();this.ui.toast('صحيت على شاطئ جزيرة تيرا...');setTimeout(()=>this.ui.toast('اجمع عصي وحجارة وألياف وابدأ'),3000);this.ui.setHint('اسحب على اليمين لتحريك الكاميرا');setTimeout(()=>this.ui.setHint(''),9000);}
  async continueGame(){const s=this.ad.saveAdapter.load();if(!s||s.v!==V){return this.newGame();}
    this.fresh();this.stats=s.stats;this.inv={...NEWINV(),...s.inv,place:{...(s.inv&&s.inv.place||{})}};this.atm.time=s.time;this.dayHours=s.dayHours||0;(s.collected||[]).forEach(i=>this.world.collected.add(i));(s.notes||[]).forEach(i=>this.world.noteRead.add(i));this.pendingPieces=s.pieces||[];
    const [x,y,z]=s.pos;this.player.setPos(x,this.world.T.H(x,z),z);this.yaw=s.yaw||0;this.player.vy=0;
    await this.world.loadAround(x,z);for(const [t,px,pz,r,l] of this.pendingPieces)this.world.addPiece(t,{x:px,z:pz,rot:r,level:l});this.pendingPieces=[];
    if(s.equip&&this.inv[s.equip]){this.equip=null;this.setEquip(s.equip);}if(this.inv.armor)this.player.setArmor(true);
    this.qc={chopped:0,mined:0,kills:0,drank:0,cooked:0,tamed:0,...(s.qc||{})};this.quests.idx=s.quest||0;
    this.golemKilled=!!s.golemKilled;this.beaconPlaced=!!s.beaconPlaced;
    if(s.tame){const t=this.animals.spawn(s.tame,this.player.pos.x+2,this.player.pos.z+2);this.animals.tame(t);this.ui.toast('رفيقك معاك من تاني','good');}
    for(const [k,vx,vz,vh] of (s.vehicles||[]))this.vehicles.deploy(k,vx,vz,vh);
    this.begin();this.ui.toast('أهلاً بعودتك');}
  save(){if(this.state==='boot'||!this.player)return;let col=[...this.world.collected];if(col.length>800)col=col.slice(-800);
    const tm=this.animals?this.animals.list.find(a=>a.tamed):null;
    this.ad.saveAdapter.save({v:V,pos:[this.player.pos.x,this.player.pos.y,this.player.pos.z],yaw:this.yaw,stats:this.stats,inv:this.inv,equip:this.equip,time:this.atm.time,dayHours:this.dayHours,collected:col,notes:[...this.world.noteRead],pieces:this.world.serializePieces(),tame:tm?tm.kind:null,golemKilled:this.golemKilled,beaconPlaced:this.beaconPlaced,qc:this.qc,quest:this.quests.idx,vehicles:this.vehicles?this.vehicles.serialize():[]});}
  // ---- loop
  loop(now){
    this._raf=requestAnimationFrame(this.loop);
    let dt=(now-this.last)/1000;this.last=now;if(!(dt>0))return;dt=Math.min(dt,0.1);
    const cap=1/this.settings.fps;this.lastRender+=dt;if(this.lastRender<cap-0.004&&this.state==='play'){return;}const fdt=this.lastRender;this.lastRender=0;
    if(!this.world||!this.player)return;
    if(this.state==='play'){if(this.hitStop>0)this.hitStop-=fdt;else this.update(Math.min(fdt,0.05));this.adapt(fdt);}
    else if(this.state==='menu'||this.state==='paused'){this.menuCam(fdt);}
    if(this.fx)this.fx.update(fdt,this.vw,this.vh);
    this.render(fdt);
  }
  menuCam(dt){this.menuT=(this.menuT||0)+dt;const p=this.player.pos;const a=this.menuT*0.12;this.yaw=a;this.pitch=0.3;this.dist=9;this.placeCamera(dt,true);this.atm.tick(dt,p,this.state==='menu'?0.2:0);this.world.updateFires(performance.now()/1000,this.atm.night);this.player.animate(dt);}
  adapt(dt){this.fpsAcc+=dt;this.fpsN++;if(this.fpsAcc>=2){const avg=this.fpsAcc/this.fpsN;this.fpsAcc=0;this.fpsN=0;
      const target=this.settings.fps===30?1/28:1/50;
      if(avg>1/(this.settings.fps===30?24:28)&&this.dprScale>0.55){this.dprScale=Math.max(0.55,this.dprScale-0.15);this.applyPR();this.slow=(this.slow||0)+1;if(this.slow>=3&&this.renderer.shadowMap.enabled&&this.settings.quality!=='high'){this.atm.setShadows(false);}}
      else if(avg<target*0.8&&this.dprScale<1){this.dprScale=Math.min(1,this.dprScale+0.1);this.applyPR();}}}
  civStage(){const W=this.world,inv=this.inv;const has=t=>W.pieces.some(p=>p.type===t);
    if(this.beaconPlaced)return 'فجر الحضارة';
    if(has('generator')||has('lamp'))return 'عصر الكهربا';
    if(has('lab')||this.vehicles.list.length>0||inv.moto>0||inv.car>0)return 'عصر الماكينات';
    if(has('furnace')||inv.ironIngot>0||inv.ironSword>0||inv.ironPick>0)return 'عصر الحديد';
    if(has('campfire'))return 'عصر النار';
    return 'العصر الحجري';}
  placeName(){const p=this.player.pos;if(this.player.swim)return 'البحر';const h=this.world.T.H(p.x,p.z);if(h<1.2)return 'الشاطئ';if(h>4.2)return 'التلة';return 'جزيرة البداية';}
  update(dt){
    const P=this.player,W=this.world,T=W.T,inp=this.input,S=this.stats;
    // camera look
    const lk=inp.consumeLook();const k=0.0062*this.settings.sens;this.lookIdle=(lk.dx||lk.dy)?0:(this.lookIdle||0)+dt;this.yaw-=lk.dx*k;this.pitch=clamp(this.pitch+lk.dy*k,-0.15,1.25);
    // movement
    let mv=inp.getMove();let mag=Math.min(1,Math.hypot(mv.x,mv.y));
    if(this.riding){const v=this.riding;
      this.vehicles.drive(v,clamp(-mv.y,-1,1),clamp(mv.x,-1,1),dt);this.sound.engineRev(Math.abs(v.speed)/VEHICLE_KINDS[v.kind].maxSpeed);
      this.yaw=dampAngle(this.yaw,v.heading+Math.PI,2.5,dt);
      mv={x:0,y:0};mag=0;P.pos.set(v.x,v.y,v.z);P.heading=v.heading;P.speed=Math.abs(v.speed);}
    if(!this.riding&&(this.lookIdle||0)>1.2&&P.speed>3.2){this.yaw=dampAngle(this.yaw,P.heading+Math.PI,1.1,dt);}
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);const rx=Math.cos(this.yaw),rz=-Math.sin(this.yaw);
    let dx=fx*(-mv.y)+rx*mv.x,dz=fz*(-mv.y)+rz*mv.x;const dl=Math.hypot(dx,dz);if(dl>0){dx/=dl;dz/=dl;}
    const ground=T.H(P.pos.x,P.pos.z);const deep=ground<-1.1;P.swim=deep;
    const wading=!deep&&(ground<-0.15||T.riverDist(P.pos.x,P.pos.z)<4.2);
    let sprint=inp.isSprint()&&mag>0.3&&!deep;
    if(S.stamina<=2)this.exhausted=true;if(S.stamina>28)this.exhausted=false;if(this.exhausted)sprint=false;
    let speed=deep?2.2:wading?2.9:(sprint?7.0:4.1);speed*=mag;
    if(deep&&inp.isSprint()&&mag>0.3)speed*=1.5;
    const tvx=dx*speed,tvz=dz*speed;const acc=P.grounded||deep?10:2.5;
    P.vel.x=damp(P.vel.x,tvx,acc,dt);P.vel.z=damp(P.vel.z,tvz,acc,dt);
    P.speed=Math.hypot(P.vel.x,P.vel.z);
    if(P.speed>0.3){P.heading=dampAngle(P.heading,Math.atan2(P.vel.x,P.vel.z),14,dt);}
    // horizontal with slope blocking
    const sx=P.vel.x*dt,sz=P.vel.z*dt;const sl=Math.hypot(sx,sz);
    if(sl>0){
      const tryMove=(mx,mz)=>{const nx=P.pos.x+mx,nz=P.pos.z+mz;const gn=T.H(nx,nz);const lim=sl*1.45+0.12;if(P.pos.y>=gn-0.02&&!P.grounded)return true;if(gn-P.pos.y>lim&&P.pos.y<=T.H(P.pos.x,P.pos.z)+0.25)return false;P.pos.x=nx;P.pos.z=nz;return true;};
      if(!tryMove(sx,sz)){if(!tryMove(sx,0))tryMove(0,sz);}
      W.collide(P.pos,P.radius);
    }
    {const rr=Math.hypot(P.pos.x,P.pos.z);if(rr>58){const k2=58/rr;P.pos.x*=k2;P.pos.z*=k2;if(!this.warnedEdge){this.ui.toast('المية عميقة قدامك، ارجع للجزيرة');this.warnedEdge=true;setTimeout(()=>this.warnedEdge=false,5000);}}}
    // vertical
    const g2=T.H(P.pos.x,P.pos.z);
    if(deep){P.vy=0;P.pos.y=damp(P.pos.y,-0.82,6,dt);P.grounded=false;if(inp.consumeJump()){}}
    else{
      if(inp.consumeJump()&&P.grounded&&!this.exhaustedJump){P.vy=6.4;P.grounded=false;S.stamina=Math.max(0,S.stamina-6);}
      P.vy-=18*dt;P.pos.y+=P.vy*dt;
      if(P.pos.y<=g2){if(P.vy<-13){const d=(-P.vy-13)*6;S.health-=d;this.ui.damage('hurt');this.ui.toast('وقعة قوية!','bad');}P.pos.y=g2;P.vy=0;P.grounded=true;}
      else if(P.grounded&&P.pos.y-g2<0.4&&P.vy<=0){P.pos.y=g2;P.vy=0;}
      else P.grounded=false;
    }
    P.animate(dt);
    // survival
    const run=sprint&&P.speed>4?1:0;
    S.hunger=clamp(S.hunger-dt*(0.05+0.03*run),0,100);S.thirst=clamp(S.thirst-dt*(0.075+0.04*run),0,100);
    if(run)S.stamina=Math.max(0,S.stamina-dt*15);else if(deep){S.stamina=Math.max(0,S.stamina-dt*(mag>0.2?(inp.isSprint()?9:3.5):0));}else S.stamina=Math.min(100,S.stamina+dt*(P.speed<0.5?24:12));
    if(deep&&S.stamina<=0){S.health-=dt*6;}
    if(S.hunger<=0)S.health-=dt*1.2;if(S.thirst<=0)S.health-=dt*1.6;
    if(S.hunger>35&&S.thirst>35&&S.health<100&&!(deep&&S.stamina<=0))S.health=Math.min(100,S.health+dt*0.9);
    if(S.health<=0)return this.die();
    // الهجوم
    this.atkCd=Math.max(0,this.atkCd-dt);
    if(inp.consumeAtk()){
      if(this.bs.on||this.riding){}
      else if(this.atkCd<=0)this.attack();
    }
    // الحيوانات
    this.animals.update(dt,{px:P.pos.x,pz:P.pos.z,night:this.atm.night,fireNear:(x,z)=>W.nearFire(x,z,9),onHit:(d,sx,sz)=>this.onPlayerHit(d,sx,sz)});
    // غول الكهف
    this.golemT-=dt;
    if(this.golemT<=0){this.golemT=2;const cv=this.world.caves[0];
      if(cv&&!this.golemKilled){const d=Math.hypot(P.pos.x-cv.x,P.pos.z-cv.z);
        if(d<32&&!this.animals.list.some(a=>a.kind==='golem')){this.animals.spawn('golem',cv.x,cv.z);this.sound.play('golem');this.ui.toast('في حاجة ضخمة بتتحرك جوه الكهف...','bad');}}}
    if(this.atm.night>0.5&&!this.nightWarned){this.nightWarned=true;this.ui.toast('الليل نزل... الذئاب بتصطاد. ابقى جنب النار','bad');}
    if(this.atm.night<0.2&&this.nightWarned)this.nightWarned=false;
    // interactions
    this.updateInteract(dt);
    // camera & world
    if(this.riding){const v=this.riding;P.pos.set(v.x,v.y,v.z);P.heading=v.heading;P.speed=Math.abs(v.speed);this.dist=damp(this.dist,v.kind==='car'?8.5:7,3,dt);}
    this.placeCamera(dt,false);
    this.atm.tick(dt,P.pos,1);
    const prevH=Math.floor(this.atm.time);
    this.dayHours+=dt*24/(16*60);
    W.update(P.pos.x,P.pos.z,1);W.updateFires(performance.now()/1000,this.atm.night);
    if(W.nearFire(P.pos.x,P.pos.z,5)&&S.health<100){S.health=Math.min(100,S.health+dt*1.5);if(!this.fireToast){this.fireToast=true;this.ui.toast('الموقد بيدفيك وبيجدد صحتك','good');}}
    this.grass.update(P.pos.x,P.pos.z,dt,performance.now()/1000,this.settings.quality);
    // water anim
    const wn=W.waterNormal;wn.offset.x+=dt*0.012;wn.offset.y+=dt*0.007;const day=this.atm.day;W.waterMat.color.setRGB(0.165*(0.2+0.8*day),0.49*(0.2+0.8*day),0.57*(0.2+0.8*day));
    W.sea.position.x=Math.round(P.pos.x/100)*100;W.sea.position.z=Math.round(P.pos.z/100)*100;
    // HUD
    this.hudT=(this.hudT||0)-dt;if(this.hudT<=0){this.hudT=0.2;this.ui.setBars(S);this.ui.setClock(1+Math.floor((this.dayHours+ (8.2-6)/24*24)/24),this.atm.time,this.placeName(),this.civStage());this.updateGuide();
      const done=this.quests.poll(this);for(const q of done){this.sound.play('quest');this.ui.toast('✅ خلصت مهمة: '+q.t,'good');}
      const cur=this.quests.current(this);this.ui.setQuest(cur?('📋 '+cur.q.t+(cur.t>1?` (${cur.n}/${cur.t})`:'')):'📋 كل المهام خلصت 🏆');
      this.updateCompass();}
    this.sinceSave=(this.sinceSave||0)+dt;if(this.sinceSave>12){this.sinceSave=0;this.save();}
  }
  attack(){
    const P=this.player;
    if(this.equip==='bow'){
      if((this.inv.arrow||0)<=0){this.ui.toast('مفيش سهام، اصنع من «صناعة»','bad');return;}
      this.atkCd=0.9;this.inv.arrow--;this.ui.setWeapon(this.weaponLabel());
      P.swing=0.35;
      const cp=Math.cos(this.pitch),sp2=Math.sin(this.pitch);
      const dx=-Math.sin(this.yaw)*cp,dy=-sp2,dz=-Math.cos(this.yaw)*cp;
      this.animals.shootArrow(P.pos.x+dx*0.6,P.pos.y+1.45,P.pos.z+dz*0.6,dx,dy,dz);this.sound.play('shoot');
      return;
    }
    const W=this.equip?{spear:{dmg:14,reach:2.9,cd:0.7},sword:{dmg:22,reach:2.4,cd:0.55},ironSword:{dmg:34,reach:2.5,cd:0.5}}[this.equip]:{dmg:6,reach:2.3,cd:0.5};
    if(!W)return;
    this.atkCd=W.cd;P.swing=0.35;this.camShake=0.1;
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);
    this.sound.play('swoosh');
    const r=this.animals.melee(P.pos.x,P.pos.z,fx,fz,W.reach,W.dmg);if(r.hits>0){this.sound.play('hit');this.hitStop=0.06;this.camShake=0.3;}
    else{const res=this.world.nearestResource(P.pos.x,P.pos.z);if(res){const ddx=res.col.x-P.pos.x,ddz=res.col.z-P.pos.z;const dl=Math.hypot(ddx,ddz)||1;if((ddx*fx+ddz*fz)/dl>0.2)this.hitResource(res);}}
    for(const a of r.kills)this.ui.toast('قتلت '+KINDS[a.kind].name+'! اجمع الغنائم','good');
  }
  onPlayerHit(d,sx,sz){
    const red=this.inv.armor?0.55:1;const dmg=Math.round(d*red);
    this.stats.health-=dmg;this.ui.damage('hurt');this.camShake=0.2;this.sound.play('hurt');
    const dx=this.player.pos.x-sx,dz=this.player.pos.z-sz;const l=Math.hypot(dx,dz)||1;
    this.player.vel.x+=dx/l*7;this.player.vel.z+=dz/l*7;
    if(this.inv.armor&&!this.armorToast){this.armorToast=true;this.ui.toast('الدرع قلل الضرر','good');setTimeout(()=>this.armorToast=false,8000);}
  }
  hitResource(res){
    const P=this.player,W=this.world,col=res.col,isT=!!col.tree;
    const oreKind=!isT&&col.rock&&col.rock.kind;
    if(col.hp===undefined)col.hp=isT?(this.inv.axe?3:6):(this.inv.ironPick?2:this.inv.pickaxe?3:8);
    col.hp--;P.swing=0.35;this.camShake=0.16;this.sound.play(isT?'chop':'mine');
    {const c=res.c;const hy=P.pos.y+1.1;
      if(isT){this.fx.burst(col.x,hy,col.z,{n:9,color:0xc98f45,speed:3,up:2.2,life:0.6});this.fx.shakeIM(c.treeIms[col.tree.kind],col.tree.idx);}
      else{this.fx.burst(col.x,hy,col.z,{n:oreKind?12:9,color:oreKind?0xffb050:0xbdbdbd,speed:3.2,up:2.4,life:0.6});this.fx.shakeIM([c.ims.rock],col.rock.idx);}}
    if(col.hp<=0){const c=res.c;if(isT)this.qc.chopped++;else this.qc.mined++;
      if(isT){const fd=Math.atan2(col.x-P.pos.x,col.z-P.pos.z);this.fx.treeFall(col.tree.kind,c.treeIms[col.tree.kind],col.tree.idx,col.x,0,col.z,fd,()=>{this.sound.play('crash');this.fx.burst(col.x,P.pos.y+0.5,col.z,{n:16,color:0x7db35a,speed:3.6,up:2.6,life:0.8});});this.camShake=0.3;}
      else{this.fx.rockShatter(col.x,W.T.H(col.x,col.z)+0.4,col.z,col.r,W.mats.rock);this.sound.play('shatter');this.camShake=0.28;}
      W.removeResource(res);const ny=P.pos.y+1.7;if(isT){const n=col.tree.kind==='palm'?2:3+(Math.random()<0.5?1:0);this.inv.wood+=n;const st=Math.random()<0.6?1:0;this.inv.stick+=st;this.fx.number(col.x,ny,col.z,'+'+n+' خشب','#9fe08a',true);this.ui.toast(`+${n} خشب`+(st?' +1 عصا':''),'good');}
      else if(oreKind){const n=2+(Math.random()<0.5?1:0);this.inv[oreKind]=(this.inv[oreKind]||0)+n;this.fx.number(col.x,ny,col.z,'+'+n+' '+(oreKind==='iron'?'حديد':'نحاس'),'#ffcf70',true);this.ui.toast(`+${n} خام ${oreKind==='iron'?'حديد':'نحاس'}`,'good');}
      else{const n=2+(Math.random()<0.5?1:0);this.inv.stone+=n;this.fx.number(col.x,ny,col.z,'+'+n+' حجر','#cfcfcf',true);this.ui.toast(`+${n} حجر`,'good');}}
    else this.ui.toast(isT?'ضربة...':'تكسير...');
  }
  updateGuide(){
    const inv=this.inv;
    const early=(inv.stick+inv.stone+inv.fiber+inv.wood+(inv.axe?10:0)+(inv.pickaxe?10:0))<8&&!this.bs.on&&!this.riding&&this.state==='play';
    if(!early){this.ui.setMarker(0,0,null);return;}
    const P=this.player,W=this.world;
    let t=W.nearestItem(P.pos.x,P.pos.z,45),kind='item';
    if(!t){const r=W.nearestResourceFar(P.pos.x,P.pos.z,45);if(r){t={x:r.col.x,y:P.pos.y+2.4,z:r.col.z};kind='res';}}
    if(!t){this.ui.setMarker(0,0,null);return;}
    const v=new THREE.Vector3(t.x,(t.y||P.pos.y)+1.0,t.z).project(this.camera);
    const behind=v.z>1;let x=(v.x*0.5+0.5)*this.vw,y=(-v.y*0.5+0.5)*this.vh;let edge=false;
    if(behind||x<24||x>this.vw-24||y<40||y>this.vh-24){edge=true;
      let dx=v.x,dy=v.y;if(behind){dx=-dx;dy=-dy;}
      const ang=Math.atan2(-dy,dx);const rx=this.vw/2-36,ry=this.vh/2-52;
      x=this.vw/2+Math.cos(ang)*rx;y=this.vh/2+Math.sin(ang)*ry;}
    const d=Math.round(Math.hypot(t.x-P.pos.x,t.z-P.pos.z));
    this.ui.setMarker(x,y,d+' م',kind,edge);
  }
  updateCompass(){
    const P=this.player,W=this.world;
    const hd=((-this.yaw)*180/Math.PI%360+360)%360;
    const entries=[];
    const put=(b,ch,cls)=>{let off=((b-hd+540)%360)-180;if(Math.abs(off)<=75)entries.push({ch,x:0.5+off/150,cls});};
    put(0,'ش','dir');put(90,'ق','dir');put(180,'ج','dir');put(270,'غ','dir');
    const bear=(x,z)=>Math.atan2(x-P.pos.x,-(z-P.pos.z))*180/Math.PI;
    for(const v of W.villages)put(bear(v.x,v.z),'🏚','poi');
    for(const cv of W.caves)put(bear(cv.x,cv.z),'⛏','poi');
    const fire=W.pieces.find(p=>p.type==='campfire');if(fire)put(bear(fire.x,fire.z),'🔥','poi');
    this.ui.setCompass(entries);
  }
  updateInteract(dt){
    const P=this.player,W=this.world,inp=this.input;this.drinkCd=Math.max(0,(this.drinkCd||0)-dt);
    if(this.bs.on){this.updateGhost();this.input.setActionLabel(this.bs.demo?'اهدم':'ضع',true);if(this.input.consumeAct())this.placePiece();return;}
    let act=null,label='';
    const it=W.nearestItem(P.pos.x,P.pos.z,3.4);
    if(it&&it.type!=='bush_empty'){act={kind:'item',it};label={stick:'اجمع عصا',stone:'اجمع حجر',fiber:'اجمع ألياف',berries:'اقطف توت',note:'اقرأ الورقة',crystal:'اجمع كريستال',chest:'افتح الصندوق'}[it.type];}
    else if(!P.swim&&(this.res=W.nearestResource(P.pos.x,P.pos.z))){const t=this.res.col.tree;act={kind:t?'tree':'rock'};label=t?(inp_has(this,'axe')?'اقطع الشجرة':'اقطع الشجرة بإيدك'):(inp_has(this,'pickaxe')?'اكسر الصخرة':'اكسر الصخرة بإيدك');}
    else if(!P.swim){
      const v=W.inVillage(P.pos.x,P.pos.z);
      if(v&&v.well&&Math.hypot(v.well.x-P.pos.x,v.well.z-P.pos.z)<3.2){act={kind:'well'};label='اشرب من البئر';}
      else if(W.waterNear(P.pos.x,P.pos.z)){const fresh=W.T.riverDist(P.pos.x,P.pos.z)<4;act={kind:fresh?'river':'sea'};label=fresh?'اشرب من النهر':'اشرب (مية مالحة)';}
    }
    // ترويض حيوان قريب
    if(!act&&!P.swim&&this.inv.meatRaw>=2){const tm=this.animals.tameable(P.pos.x,P.pos.z);
      if(tm){if(this.animals.hasTamed()){}else{act={kind:'tame',tm};label='روّض ال'+KINDS[tm.kind].name+' (2 لحم نيء)';}}}
    // غنائم الصيد أولاً
    if(!act){const lt=this.animals.nearestLoot(P.pos.x,P.pos.z,2.3);if(lt){act={kind:'loot',lt};label='اجمع '+LOOT_NAMES[lt.type];}}
    // شوي اللحم على الموقد
    if(!act&&!P.swim&&this.inv.meatRaw>0&&W.nearFire(P.pos.x,P.pos.z,3.5)){act={kind:'cook'};label='اشوي لحم على الموقد';}
    // صهر الخام على الفرن
    // ركوب مركبة
    if(this.riding){act={kind:'dismount'};label='انزل';}
    else if(!act&&!P.swim){const v=this.vehicles.nearest(P.pos.x,P.pos.z,3);
      if(v){act={kind:'ride',v};label='اركب ال'+VEHICLE_KINDS[v.kind].name;}}
    if(!act&&!P.swim){const fu=W.pieces.find(p=>p.type==='furnace'&&Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<3.2);
      if(fu&&this.inv.wood>=1){if(this.inv.iron>=2){act={kind:'smelt',ore:'iron'};label='اصهر حديد (2 خام + 1 خشب)';}
        else if(this.inv.copper>=2){act={kind:'smelt',ore:'copper'};label='اصهر نحاس (2 خام + 1 خشب)';}}}
    this.ui.setPrompt(label?label:'');inp.setActionLabel(label?label.split(' ')[0]:'تفاعل',!!act);
    if(inp.consumeAct()&&act){
      const S=this.stats;
      if(act.kind==='tree'||act.kind==='rock'){this.hitResource(this.res);}else if(act.kind==='item'){const o=act.it;
        if(o.type==='berries'){W.takeItem(o);S.hunger=Math.min(100,S.hunger+14);S.thirst=Math.min(100,S.thirst+3);this.ui.toast('أكلت توت طازج','good');}
        else if(o.type==='note'){W.takeItem(o);W.noteRead.add(o.lore.id);this.state='paused';this.ui.note(o.lore,()=>{this.ui.clear();this.state='play';this.last=performance.now();});}
        else if(o.type==='chest'){W.takeItem(o);this.sound.play('chest');const CN={wood:'خشب',stick:'عصي',stone:'حجارة',fiber:'ألياف',hide:'جلد',meatCooked:'لحم مشوي',arrow:'سهام',crystal:'كريستال',copperIngot:'سبيكة نحاس',ironIngot:'سبيكة حديد'};
          const parts=[];for(const [k,n] of o.loot){this.inv[k]=(this.inv[k]||0)+n;parts.push('+'+n+' '+(CN[k]||k));}
          this.fx.burst(o.x,P.pos.y+1.1,o.z,{n:14,color:0xffd34d,speed:2.6,up:2.4,life:0.7});this.ui.toast('📦 الصندوق: '+parts.join('، '),'good');}
        else{W.takeItem(o);const n=o.type==='fiber'?1+(Math.random()<0.5?1:0):1;this.inv[o.type]=(this.inv[o.type]||0)+n;this.sound.play('pickup');this.ui.toast(`+${n} ${{stick:'عصا',stone:'حجر',fiber:'ألياف',crystal:'كريستال'}[o.type]}`,'good');}
      }else if(act.kind==='tame'){this.inv.meatRaw-=2;this.animals.tame(act.tm);this.qc.tamed++;this.sound.play('tame');this.ui.toast('روّضت ال'+KINDS[act.tm.kind].name+'! هيتبعك ويدافع عنك','good');}
      else if(act.kind==='ride'){const v=act.v;this.riding=v;this.player.riding=true;this.sound.play('ride');this.sound.engineStart();this.ui.toast('سوق بالجويستيك. «تفاعل» للنزول','good');}
      else if(act.kind==='dismount'&&this.riding){const v=this.riding;this.riding=null;this.player.riding=false;v.speed=0;this.vehicles.park(v);this.sound.engineStop();
        this.player.setPos(v.x+Math.cos(v.heading)*1.6,this.world.T.H(v.x+Math.cos(v.heading)*1.6,v.z-Math.sin(v.heading)*1.6),v.z-Math.sin(v.heading)*1.6);}
      else if(act.kind==='loot'){const t=this.animals.takeLoot(act.lt);this.inv[t]=(this.inv[t]||0)+1;this.ui.toast('+1 '+LOOT_NAMES[t],'good');}
      else if(act.kind==='cook'){this.inv.meatRaw--;this.inv.meatCooked=(this.inv.meatCooked||0)+1;this.qc.cooked++;this.ui.toast('شويت لحم (+1 لحم مشوي)','good');}
      else if(act.kind==='smelt'){this.inv[act.ore]-=2;this.inv.wood--;const ing=act.ore+'Ingot';this.inv[ing]=(this.inv[ing]||0)+1;this.ui.toast('+1 سبيكة '+(act.ore==='iron'?'حديد':'نحاس'),'good');}
      else if(this.drinkCd<=0){this.drinkCd=0.9;this.qc.drank++;
        if(act.kind==='sea'){S.thirst=Math.min(100,S.thirst+8);S.health-=6;this.ui.damage('hurt');this.ui.toast('مية مالحة! بتتعبك','bad');}
        else{S.thirst=Math.min(100,S.thirst+30);this.ui.toast('شربت مية','good');}}
    }
  }
  placeCamera(dt,instant){
    const P=this.player;const T=this.world.T;const tx=P.pos.x,ty=P.pos.y+(P.swim?0.6:1.45),tz=P.pos.z;
    const cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);let d=this.dist;
    let cx=tx+Math.sin(this.yaw)*cp*d,cy=ty+sp*d,cz=tz+Math.cos(this.yaw)*cp*d;
    // keep above terrain: pull in
    for(let i=0;i<6;i++){const gh=T.H(cx,cz);if(cy<gh+0.55){d*=0.82;cx=tx+Math.sin(this.yaw)*cp*d;cy=ty+sp*d;cz=tz+Math.cos(this.yaw)*cp*d;}else break;}
    const gh=T.H(cx,cz);if(cy<gh+0.5)cy=gh+0.5;if(cy<0.35&&P.swim===false)cy=Math.max(cy,0.35);
    if(instant){this.camera.position.set(cx,cy,cz);}else{this.camPos.set(cx,cy,cz);this.camera.position.lerp(this.camPos,1-Math.exp(-22*dt));}
    this.camera.lookAt(tx,ty,tz);
  }
  die(){this.state='dead';this.ui.damage('hurt');this.ui.showHud(false);this.ui.dead(()=>{this.fresh();this.ui.clear();this.ui.showHud(true);this.state='play';this.last=performance.now();this.ui.toast('بداية جديدة');});}
  render(dt){
    this.renderer.render(this.scene,this.camera);
  }
}
