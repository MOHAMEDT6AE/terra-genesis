export class Input{
  constructor(root){
    this.root=root;this.move={x:0,y:0};this.look={dx:0,dy:0};this.sprint=false;this.jumpQ=false;this.actQ=false;this.sprintToggle=false;this.uiScale=1;
    this.keys={};this.joy=null;this.lookId=null;this.lastLook=null;this.onPause=null;
    const el=document.createElement('div');el.className='tg-touch';root.appendChild(el);this.el=el;
    el.innerHTML=`<div class="tg-joy-zone"></div><div class="tg-look-zone"></div>
    <div class="tg-joy" hidden><div class="tg-joy-knob"></div></div>
    <div class="tg-btns"><button class="tg-btn tg-act" data-b="act" type="button"><span>تفاعل</span></button><button class="tg-btn tg-atk" data-b="atk" type="button"><span>هجوم</span></button><button class="tg-btn tg-jump" data-b="jump" type="button"><span>قفز</span></button><button class="tg-btn tg-spr" data-b="spr" type="button"><span>ركض</span></button></div>`;
    this.zoneJ=el.querySelector('.tg-joy-zone');this.zoneL=el.querySelector('.tg-look-zone');this.joyEl=el.querySelector('.tg-joy');this.knob=el.querySelector('.tg-joy-knob');
    this.actBtn=el.querySelector('.tg-act');this.atkBtn=el.querySelector('.tg-atk');this.btns=el.querySelector('.tg-btns');this.atkQ=false;
    const J=this.zoneJ;
    J.addEventListener('pointerdown',e=>{if(this.joy)return;e.preventDefault();J.setPointerCapture(e.pointerId);this.joy={id:e.pointerId,x:e.clientX,y:e.clientY};const r=this.root.getBoundingClientRect();this.joyEl.hidden=false;this.joyEl.style.left=(e.clientX-r.left)+'px';this.joyEl.style.top=(e.clientY-r.top)+'px';this.knob.style.transform='translate(0,0)';});
    J.addEventListener('pointermove',e=>{if(!this.joy||e.pointerId!==this.joy.id)return;const R=62*this.uiScale;let dx=e.clientX-this.joy.x,dy=e.clientY-this.joy.y;const l=Math.hypot(dx,dy);if(l>R){dx=dx/l*R;dy=dy/l*R;}this.knob.style.transform=`translate(${dx}px,${dy}px)`;let mx=dx/R,my=dy/R;let m=Math.hypot(mx,my);if(m<0.1){mx=0;my=0;}else{const c=Math.pow(m,1.35)/m;mx*=c;my*=c;}this.move.x=mx;this.move.y=my;});
    const endJ=e=>{if(!this.joy||e.pointerId!==this.joy.id)return;this.joy=null;this.joyEl.hidden=true;this.move.x=0;this.move.y=0;};
    J.addEventListener('pointerup',endJ);J.addEventListener('pointercancel',endJ);
    const L=this.zoneL;
    L.addEventListener('pointerdown',e=>{if(this.lookId!==null)return;e.preventDefault();L.setPointerCapture(e.pointerId);this.lookId=e.pointerId;this.lastLook={x:e.clientX,y:e.clientY};});
    L.addEventListener('pointermove',e=>{if(e.pointerId!==this.lookId)return;this.look.dx+=e.clientX-this.lastLook.x;this.look.dy+=e.clientY-this.lastLook.y;this.lastLook={x:e.clientX,y:e.clientY};});
    const endL=e=>{if(e.pointerId===this.lookId){this.lookId=null;}};L.addEventListener('pointerup',endL);L.addEventListener('pointercancel',endL);
    const bind=(b,down,up)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('on');down();});const u=e=>{b.classList.remove('on');up&&up();};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);};
    bind(el.querySelector('[data-b=jump]'),()=>{this.jumpQ=true;this.jumpHeld=true;},()=>{this.jumpHeld=false;});
    bind(el.querySelector('[data-b=act]'),()=>{this.actQ=true;});
    bind(el.querySelector('[data-b=atk]'),()=>{this.atkQ=true;});
    const spr=el.querySelector('[data-b=spr]');bind(spr,()=>{this.sprintToggle=!this.sprintToggle;spr.classList.toggle('lock',this.sprintToggle);},null);
    this.spr=spr;
    window.addEventListener('keydown',e=>{if(e.repeat)return;this.keys[e.code]=true;if(e.code==='Space')this.jumpQ=true;if(e.code==='KeyE'||e.code==='KeyF')this.actQ=true;if(e.code==='KeyQ')this.atkQ=true;if(e.code==='Escape'||e.code==='KeyP')this.onPause&&this.onPause();});
    window.addEventListener('keyup',e=>{this.keys[e.code]=false;});
    // mouse look on desktop (left drag on empty area handled by look zone for mouse too)
    this.tsDirty=true;
  }
  setScale(s,o){this.uiScale=s;this.el.style.setProperty('--tg-s',s);this.el.style.setProperty('--tg-o',o);}
  setActionLabel(t,on){this.actBtn.querySelector('span').textContent=t||'تفاعل';this.actBtn.classList.toggle('ready',!!on);}
  getMove(){let x=this.move.x,y=this.move.y;const k=this.keys;if(k.KeyA||k.ArrowLeft)x-=1;if(k.KeyD||k.ArrowRight)x+=1;if(k.KeyW||k.ArrowUp)y-=1;if(k.KeyS||k.ArrowDown)y+=1;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}return {x,y};}
  isSprint(){return this.sprintToggle||this.keys.ShiftLeft||this.keys.ShiftRight;}
  consumeLook(){const l={dx:this.look.dx,dy:this.look.dy};this.look.dx=0;this.look.dy=0;return l;}
  consumeJump(){const j=this.jumpQ;this.jumpQ=false;return j;}
  consumeAct(){const j=this.actQ;this.actQ=false;return j;}
  consumeAtk(){const j=this.atkQ;this.atkQ=false;return j;}
  setAtkVisible(v){this.atkBtn.hidden=!v;}
}
