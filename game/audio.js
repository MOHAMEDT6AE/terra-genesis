// audio.js — WebAudio procedural sound, no assets. Never throws.
export class Sound{
  constructor(){this.ctx=null;this.on=true;this.engine=null;this._tried=false;}
  init(){if(this.ctx||this._tried)return;this._tried=true;
    try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=0.38;this.master.connect(this.ctx.destination);}catch(e){this.ctx=null;}}
  resume(){try{if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();}catch(e){}}
  tone(f,dur,type='sine',vol=0.5,slide=0){if(!this.on)return;this.init();this.resume();if(!this.ctx)return;
    try{const t=this.ctx.currentTime;const o=this.ctx.createOscillator();const g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+0.02);}catch(e){}}
  noise(dur,vol=0.4,ff=800){if(!this.on)return;this.init();this.resume();if(!this.ctx)return;
    try{const t=this.ctx.currentTime;const n=Math.floor(this.ctx.sampleRate*dur);const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=this.ctx.createBufferSource();s.buffer=buf;const f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=ff;const g=this.ctx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(f);f.connect(g);g.connect(this.master);s.start(t);}catch(e){}}
  play(name){if(!this.on)return;
    switch(name){
      case 'chop':this.noise(0.12,0.5,500);this.tone(180,0.08,'triangle',0.3);break;
      case 'mine':this.noise(0.08,0.45,2200);this.tone(700,0.06,'square',0.15,-300);break;
      case 'pickup':this.tone(520,0.07,'sine',0.3,180);break;
      case 'craft':this.tone(440,0.09,'triangle',0.35);setTimeout(()=>this.tone(660,0.12,'triangle',0.35),90);break;
      case 'place':this.noise(0.15,0.5,300);this.tone(120,0.12,'sine',0.4);break;
      case 'eat':this.noise(0.1,0.35,900);setTimeout(()=>this.noise(0.1,0.3,700),120);break;
      case 'hit':this.noise(0.1,0.5,600);this.tone(140,0.1,'sawtooth',0.25,-60);break;
      case 'hurt':this.tone(110,0.25,'sawtooth',0.3,-40);break;
      case 'shoot':this.noise(0.06,0.3,3000);this.tone(900,0.08,'sine',0.2,-500);break;
      case 'tame':this.tone(523,0.12,'sine',0.35);setTimeout(()=>this.tone(784,0.18,'sine',0.35),120);break;
      case 'ride':this.tone(392,0.1,'square',0.25);setTimeout(()=>this.tone(523,0.14,'square',0.25),100);break;
      case 'golem':this.tone(70,0.5,'sawtooth',0.4,-25);this.noise(0.4,0.3,250);break;
      case 'swoosh':this.noise(0.14,0.3,1400);break;
      case 'crash':this.noise(0.5,0.6,350);this.tone(90,0.35,'triangle',0.45,-30);setTimeout(()=>this.noise(0.3,0.35,700),180);break;
      case 'shatter':this.noise(0.25,0.55,2600);this.tone(500,0.12,'square',0.2,-350);setTimeout(()=>this.noise(0.18,0.3,1800),110);break;
      case 'die':this.tone(220,0.3,'sawtooth',0.3,-160);this.noise(0.2,0.3,500);break;
      case 'win':[523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.tone(f,0.25,'triangle',0.4),i*160));break;
      case 'quest':[660,880].forEach((f,i)=>setTimeout(()=>this.tone(f,0.14,'sine',0.35),i*110));break;
      case 'chest':this.tone(330,0.12,'triangle',0.35);setTimeout(()=>this.tone(495,0.1,'triangle',0.3),100);setTimeout(()=>this.tone(660,0.16,'triangle',0.35),200);break;
    }}
  engineStart(){if(!this.on)return;this.init();this.resume();if(!this.ctx||this.engine)return;
    try{const o=this.ctx.createOscillator();const g=this.ctx.createGain();o.type='sawtooth';o.frequency.value=70;g.gain.value=0.06;o.connect(g);g.connect(this.master);o.start();this.engine={o,g};}catch(e){}}
  engineStop(){if(!this.engine)return;try{this.engine.g.gain.linearRampToValueAtTime(0.0001,this.ctx.currentTime+0.3);const e=this.engine;setTimeout(()=>{try{e.o.stop();}catch(x){}},350);}catch(e){}this.engine=null;}
  engineRev(k){if(this.engine)try{this.engine.o.frequency.value=70+k*90;}catch(e){}}
}
