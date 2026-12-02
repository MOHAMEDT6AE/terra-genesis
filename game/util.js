export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export function dampAngle(a,b,l,dt){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*(1-Math.exp(-l*dt));}
export function hash2(x,y,s=0){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
// Perlin gradient noise
export class Noise{
  constructor(seed){const r=mulberry32(seed);this.p=new Uint8Array(512);const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}for(let i=0;i<512;i++)this.p[i]=a[i&255];}
  n2(x,y){const p=this.p;const X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;const xi=X&255,yi=Y&255;
    const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10);
    const g=(h,dx,dy)=>{switch(h&7){case 0:return dx+dy;case 1:return dx-dy;case 2:return -dx+dy;case 3:return -dx-dy;case 4:return dx;case 5:return -dx;case 6:return dy;default:return -dy;}};
    const aa=p[p[xi]+yi],ab=p[p[xi]+yi+1],ba=p[p[xi+1]+yi],bb=p[p[xi+1]+yi+1];
    const l1=g(aa,x,y)+u*(g(ba,x-1,y)-g(aa,x,y));const l2=g(ab,x,y-1)+u*(g(bb,x-1,y-1)-g(ab,x,y-1));
    return (l1+v*(l2-l1))*0.7071;}
  fbm(x,y,o=4,l=2,g=0.5){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=a*this.n2(x*f,y*f);n+=a;a*=g;f*=l;}return s/n;}
  ridged(x,y,o=4){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){let v=1-Math.abs(this.n2(x*f,y*f)*1.4);v*=v;s+=v*a;n+=a;a*=0.5;f*=2.1;}return s/n;}
}
