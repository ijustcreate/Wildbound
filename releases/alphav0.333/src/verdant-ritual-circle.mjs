// Original Wildbound ground ritual (not traced from Witchbrook). A soft
// green luminance wash, doubled broken ellipses, ivy-like original glyphs,
// and a small central compass. Rasterized once at native pixels.
const TAU=Math.PI*2;
let raster=null;
function canvas(w,h){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
 if(globalThis.document?.createElement){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}return null;
}
function line(c,x0,y0,x1,y1,color,width=1){
 const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)));c.fillStyle=color;
 for(let i=0;i<=n;i++)c.fillRect(Math.round(x0+(x1-x0)*i/n-width/2),Math.round(y0+(y1-y0)*i/n-width/2),width,width);
}
function sample(c,rx,ry,color,width,skip=()=>false){
 for(let i=0;i<180;i++){const a=i*TAU/180;if(skip(i,a))continue;const x=Math.round(64+Math.cos(a)*rx),y=Math.round(40+Math.sin(a)*ry);c.fillStyle=color;c.fillRect(x-(width>>1),y-(width>>1),width,width);}
}
function prepare(){
 const cv=canvas(128,80);if(!cv)return null;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 c.save();c.translate(64,40);c.scale(1,.50);
 const gradient=c.createRadialGradient(0,0,5,0,0,60);gradient.addColorStop(0,'#84ff8920');gradient.addColorStop(.65,'#38d85e17');gradient.addColorStop(.82,'#4bfa7e45');gradient.addColorStop(1,'#26bc6500');
 c.fillStyle=gradient;c.fillRect(-62,-62,124,124);c.restore();
 sample(c,47,23,'#2b945f55',5);sample(c,47,23,'#63d77c',2,(i)=>i%15<2);
 sample(c,42,20,'#b4ffc2',1,(i)=>i%45<5);sample(c,34,16,'#53bd78',1,i=>i%12<3);
 for(let i=0;i<8;i++){
  const a=i*TAU/8,rx=Math.cos(a),ry=Math.sin(a),tx=-ry,ty=rx*.52,cx=64+rx*39,cy=40+ry*19;
  const p=(u,v)=>[cx+rx*u+tx*v,cy+ry*u*.48+ty*v];
  const [lx,ly]=p(-4,0),[hx,hy]=p(4,0);line(c,lx,ly,hx,hy,'#e2ffcb');
  const [a1,b1]=p(0,-3),[a2,b2]=p(3,0),[a3,b3]=p(0,3),[a4,b4]=p(-3,0);
  line(c,a1,b1,a2,b2,'#83f9a5');line(c,a2,b2,a3,b3,'#83f9a5');line(c,a3,b3,a4,b4,'#83f9a5');line(c,a4,b4,a1,b1,'#83f9a5');
  const [sx,sy]=p(6,0);c.fillStyle='#e6ffd5';c.fillRect(Math.round(sx),Math.round(sy),1,1);
 }
 const compass=[[64,27],[83,40],[64,53],[45,40]];
 for(let i=0;i<4;i++){const a=compass[i],b=compass[(i+1)%4];line(c,...a,...b,'#54c67a');line(c,64,40,...a,'#83dfa0');}
 sample(c,10,5,'#c1ffb8',1);
 return cv;
}
export function drawVerdantRitualCircle(c,x,y,{radius=43,age=0,opacity=1,reducedMotion=false}={}){
 if(!(radius>0)||!(opacity>0))return false;
 raster??=prepare();if(!raster)return false;
 const pulse=reducedMotion?1:.98+.02*Math.sin(age*4.4),alpha=Math.min(1,Math.max(0,opacity))*(reducedMotion?.68:.86+.14*Math.sin(age*3.4)),scale=radius/47*pulse;
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=false;c.drawImage(raster,Math.round(x-64*scale),Math.round(y-40*scale),Math.round(128*scale),Math.round(80*scale));
 if(!reducedMotion){for(let i=0;i<8;i++){const a=i*TAU/8+age*.65,f=(age*.5+i*.19)%1,px=Math.round(x+Math.cos(a)*radius*.87),py=Math.round(y+Math.sin(a)*radius*.42-f*5);c.fillStyle=i%3?'#93fba5':'#e6ffdb';c.fillRect(px,py,1+(i%3===0?1:0),1);}}
 c.restore();return true;
}
