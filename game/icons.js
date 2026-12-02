// رسوم أيقونات العناصر (كانفس 2D، تخزين مؤقت)
const cache={};
function cv(s){const c=document.createElement('canvas');c.width=c.height=s;return [c,c.getContext('2d')];}
const P=(g,fill,...pts)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fillStyle=fill;g.fill();};
const C=(g,fill,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,6.29);g.fillStyle=fill;g.fill();};
const R=(g,fill,x,y,w,h,r=3)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();};
const L=(g,stroke,w,...pts)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
const O=(g,stroke,w,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,6.29);g.strokeStyle=stroke;g.lineWidth=w;g.stroke();};

const DRAW={
wood:g=>{R(g,'#8a5a2e',8,22,48,20,6);R(g,'#6e4420',8,26,48,5,2);C(g,'#a5713c',50,32,9);C(g,'#8a5a2e',50,32,5.5);C(g,'#a5713c',50,32,2.5);},
stick:g=>{L(g,'#7a4f26',7,14,50,50,16);L(g,'#8f6132',3.5,16,48,48,18);L(g,'#7a4f26',4,30,34,38,30);},
stone:g=>{P(g,'#9aa0a8',12,44,18,24,34,14,50,22,54,40,40,50,22,50);P(g,'#7c8288',12,44,34,14,50,22,54,40,40,50);P(g,'#b9bfc6',18,24,34,14,44,22,30,26);},
fiber:g=>{L(g,'#4f8f3a',4,32,54,26,22);L(g,'#5fa345',4,32,54,34,16);L(g,'#6fb34f',4,32,54,42,22);L(g,'#4f8f3a',4,32,54,20,30);L(g,'#5fa345',4,32,54,46,30);P(g,'#7a4f26',26,50,38,50,36,56,28,56);},
berries:g=>{C(g,'#3f6b35',32,34,20);C(g,'#4f8543',26,28,10);C(g,'#4f8543',40,30,9);C(g,'#d94b4b',24,34,4);C(g,'#e05c5c',34,28,4);C(g,'#d94b4b',40,38,4);C(g,'#e05c5c',30,42,3.5);C(g,'#c93e3e',44,30,3);},
water:g=>{g.beginPath();g.moveTo(32,10);g.bezierCurveTo(48,32,50,40,50,44);g.arc(32,44,18,0,3.14,false);g.bezierCurveTo(14,40,16,32,32,10);g.fillStyle='#3aa7e0';g.fill();C(g,'#7ecbf5',26,42,6);},
meatRaw:g=>{C(g,'#c9524f',30,32,15);C(g,'#e0706a',26,28,8);L(g,'#e8e0d0',7,40,40,52,54);C(g,'#e8e0d0',53,55,4);C(g,'#e8e0d0',47,57,4);},
meatCooked:g=>{C(g,'#8a4a26',30,32,15);C(g,'#a05e32',26,28,8);C(g,'#6e3818',32,34,6);L(g,'#e8e0d0',7,40,40,52,54);C(g,'#e8e0d0',53,55,4);C(g,'#e8e0d0',47,57,4);},
hide:g=>{g.beginPath();g.moveTo(16,18);g.quadraticCurveTo(32,8,48,18);g.quadraticCurveTo(56,26,50,32);g.quadraticCurveTo(56,40,46,50);g.quadraticCurveTo(32,58,18,50);g.quadraticCurveTo(8,40,14,32);g.quadraticCurveTo(8,24,16,18);g.fillStyle='#b3875a';g.fill();O(g,'#8a6440',2.5,32,32,10);},
fang:g=>{g.beginPath();g.moveTo(20,52);g.quadraticCurveTo(16,22,44,12);g.quadraticCurveTo(30,26,34,52);g.closePath();g.fillStyle='#efe8da';g.fill();L(g,'#cfc4b0',2,22,48,30,32);},
crystal:g=>{P(g,'#6fd8e8',32,8,44,26,38,52,26,52,20,26);P(g,'#a8ecf6',32,8,44,26,32,30);P(g,'#3fb0c4',32,30,44,26,38,52,26,52);},
mountHeart:g=>{g.shadowColor='#ff9a3c';g.shadowBlur=8;heartP(g,'#ff7a2e',32,32,15);g.shadowBlur=0;heartP(g,'#ffb066',29,28,7);},
copper:g=>{P(g,'#8d9298',12,44,18,24,34,14,50,22,54,40,40,50,22,50);C(g,'#e08040',26,32,5);C(g,'#e08040',38,26,4);C(g,'#d06f30',36,40,4.5);},
iron:g=>{P(g,'#7d838a',12,44,18,24,34,14,50,22,54,40,40,50,22,50);C(g,'#4a4f55',26,32,5);C(g,'#3c4046',38,26,4);C(g,'#555b62',36,40,4.5);},
copperIngot:g=>{P(g,'#e08040',14,38,50,38,44,26,20,26);P(g,'#c96a30',14,38,50,38,50,44,44,44);P(g,'#f0965a',20,26,44,26,46,29,18,29);},
ironIngot:g=>{P(g,'#c8ccd2',14,38,50,38,44,26,20,26);P(g,'#a8adb5',14,38,50,38,50,44,44,44);P(g,'#e2e6ea',20,26,44,26,46,29,18,29);},
axe:g=>{L(g,'#7a4f26',6,18,50,44,18);P(g,'#9aa0a8',30,26,52,12,54,26,36,36);P(g,'#7c8288',36,36,54,26,52,34,40,42);},
pickaxe:g=>{L(g,'#7a4f26',6,32,52,36,14);g.beginPath();g.moveTo(12,22);g.quadraticCurveTo(32,4,54,18);g.quadraticCurveTo(32,14,18,30);g.closePath();g.fillStyle='#9aa0a8';g.fill();},
ironPick:g=>{L(g,'#5a4028',6,32,52,36,14);g.beginPath();g.moveTo(12,22);g.quadraticCurveTo(32,4,54,18);g.quadraticCurveTo(32,14,18,30);g.closePath();g.fillStyle='#b8c4d4';g.fill();},
spear:g=>{L(g,'#7a4f26',5,14,52,46,20);P(g,'#9aa0a8',42,24,52,8,52,24);L(g,'#6e4420',3,38,30,44,22);},
sword:g=>{P(g,'#aeb6be',28,8,36,8,36,38,28,38);P(g,'#8d959e',32,8,36,8,36,38);R(g,'#6e4a26',22,38,20,6,2);R(g,'#54371a',29,44,6,12,2);},
ironSword:g=>{P(g,'#d8e2ea',28,8,36,8,36,38,28,38);P(g,'#aebdca',32,8,36,8,36,38);R(g,'#4a5568',22,38,20,6,2);R(g,'#37404f',29,44,6,12,2);},
bow:g=>{g.beginPath();g.arc(24,32,20,-1.25,1.25);g.strokeStyle='#7a4f26';g.lineWidth=5;g.stroke();L(g,'#d8d0c0',1.5,40,14,40,50);P(g,'#c9524f',44,32,52,29,52,35);},
arrow:g=>{L(g,'#8a6440',3.5,14,50,46,18);P(g,'#9aa0a8',44,20,54,12,52,24);P(g,'#5fa345',14,50,24,44,18,40);P(g,'#4f8f3a',14,50,28,48,22,42);},
armor:g=>{g.beginPath();g.moveTo(20,14);g.lineTo(28,10);g.lineTo(36,10);g.lineTo(44,14);g.lineTo(52,20);g.lineTo(46,28);g.lineTo(44,52);g.quadraticCurveTo(32,56,20,52);g.lineTo(18,28);g.lineTo(12,20);g.closePath();g.fillStyle='#a5744a';g.fill();L(g,'#7c5330',2.5,20,30,44,30);L(g,'#7c5330',2.5,22,42,42,42);},
floor:g=>{P(g,'#8a5a2e',10,26,32,14,54,26,32,50);L(g,'#6e4420',2,16,26,38,26);L(g,'#6e4420',2,21,20,43,32);L(g,'#6e4420',2,21,32,43,44);L(g,'#6e4420',2,16,38,38,38);},
wall:g=>{R(g,'#8a5a2e',14,12,36,42,2);L(g,'#6e4420',2.5,23,12,23,54);L(g,'#6e4420',2.5,32,12,32,54);L(g,'#6e4420',2.5,41,12,41,54);L(g,'#5a3a1c',2,14,24,50,24);},
door:g=>{R(g,'#8a5a2e',12,12,40,42,2);R(g,'#3a2410',24,24,16,30,2);C(g,'#f3d58a',35,40,1.8);},
roof:g=>{P(g,'#8a5a2e',8,36,32,16,56,36,48,44,16,44);L(g,'#6e4420',2,20,31,28,42);L(g,'#6e4420',2,32,26,32,44);L(g,'#6e4420',2,44,31,36,42);},
campfire:g=>{L(g,'#6e4420',5,16,48,48,38);L(g,'#7a4f26',5,48,48,16,38);g.beginPath();g.moveTo(32,10);g.quadraticCurveTo(44,26,36,36);g.quadraticCurveTo(40,28,32,24);g.quadraticCurveTo(24,30,28,38);g.quadraticCurveTo(18,28,32,10);g.fillStyle='#ff9a3c';g.fill();C(g,'#ffd34d',32,32,5);},
furnace:g=>{R(g,'#6b6f75',14,12,36,42,4);R(g,'#3c3f44',14,12,36,10,4);R(g,'#2a2c30',24,34,16,14,2);C(g,'#ff8a3c',32,41,4);},
workbench:g=>{R(g,'#8a5a2e',10,24,44,10,2);R(g,'#6e4420',14,34,7,20,1);R(g,'#6e4420',43,34,7,20,1);R(g,'#9aa0a8',26,14,16,8,2);L(g,'#7a4f26',3,18,22,26,14);},
lab:g=>{P(g,'#cfe8f0',26,12,38,12,38,22,48,46,44,52,20,52,16,46,26,22);P(g,'#6fd8e8',22,36,42,36,46,48,18,48);O(g,'#9ab4c0',2,32,12,4);C(g,'#a8ecf6',30,44,3);},
generator:g=>{R(g,'#8a8f96',12,20,40,30,4);R(g,'#3c3f44',12,20,40,8,4);P(g,'#ffd34d',34,24,26,36,32,36,28,46,40,32,34,32);O(g,'#5a5e64',2,44,44,4);},
lamp:g=>{R(g,'#4a4f55',29,24,6,30,2);g.shadowColor='#ffe9a8';g.shadowBlur=10;C(g,'#ffe9a8',32,18,9);g.shadowBlur=0;C(g,'#fff6d8',32,18,5);R(g,'#3c3f44',24,52,16,4,2);},
beacon:g=>{P(g,'#c8ccd2',24,52,40,52,36,20,28,20);g.shadowColor='#7ecbf5';g.shadowBlur=10;P(g,'rgba(126,203,245,.75)',29,20,35,20,40,4,24,4);g.shadowBlur=0;R(g,'#8d9298',20,52,24,5,2);},
moto:g=>{O(g,'#2c2f34',6,20,44,9);O(g,'#2c2f34',6,46,44,9);L(g,'#c9524f',5,20,42,32,28,44,40);L(g,'#8d9298',4,32,28,40,20);L(g,'#8d9298',4,40,20,48,22);R(g,'#a03e3a',26,24,12,6,2);},
car:g=>{O(g,'#2c2f34',6,20,44,8);O(g,'#2c2f34',6,44,44,8);R(g,'#3e6ea0',12,30,40,12,4);R(g,'#5a8ec4',20,22,24,10,3);C(g,'#cfe8f0',26,27,3);C(g,'#cfe8f0',38,27,3);},
};
function heartP(g,fill,x,y,s){g.beginPath();g.moveTo(x,y+s*0.75);g.bezierCurveTo(x-s*1.15,y-s*0.05,x-s*0.55,y-s*0.85,x,y-s*0.25);g.bezierCurveTo(x+s*0.55,y-s*0.85,x+s*1.15,y-s*0.05,x,y+s*0.75);g.fillStyle=fill;g.fill();}
DRAW.heart=g=>{heartP(g,'#e0453f',32,34,17);C(g,'#f0766f',26,26,4);};
DRAW.heart_off=g=>{heartP(g,'rgba(60,50,50,.85)',32,34,17);g.strokeStyle='rgba(224,69,63,.4)';g.lineWidth=2;g.stroke();};
DRAW.drum=g=>{g.save();g.translate(32,32);g.rotate(0.6);C(g,'#e8982f',0,-4,12);R(g,'#d8d0c0',-3,6,6,14,3);g.restore();C(g,'#f4b85e',28,22,4);};
DRAW.drum_off=g=>{g.save();g.translate(32,32);g.rotate(0.6);C(g,'rgba(70,55,40,.85)',0,-4,12);R(g,'rgba(120,110,95,.7)',-3,6,6,14,3);g.restore();};
DRAW.drop=g=>{g.beginPath();g.moveTo(32,12);g.bezierCurveTo(46,32,48,38,48,42);g.arc(32,42,16,0,3.14,false);g.bezierCurveTo(16,38,18,32,32,12);g.fillStyle='#3aa7e0';g.fill();C(g,'#7ecbf5',27,40,5);};
DRAW.drop_off=g=>{g.beginPath();g.moveTo(32,12);g.bezierCurveTo(46,32,48,38,48,42);g.arc(32,42,16,0,3.14,false);g.bezierCurveTo(16,38,18,32,32,12);g.fillStyle='rgba(45,60,75,.85)';g.fill();};
DRAW.bolt=g=>{P(g,'#ffd34d',36,8,20,34,30,34,24,54,44,26,32,26);};

export function icon(name,size=64){
  const key=name+'_'+size;if(cache[key])return cache[key];
  const [c,g]=cv(size);g.scale(size/64,size/64);
  const fn=DRAW[name]||DRAW.stone;fn(g);
  return cache[key]=c.toDataURL();
}
export function iconImg(name,cls=''){return `<img class="tg-ic ${cls}" src="${icon(name)}" alt="">`;}
