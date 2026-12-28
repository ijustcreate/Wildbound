import {drawSkyAircraft,skySurfaceAt} from './felix-arcade-sky-art.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),MAX_FX=32;
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function disc(c,x,y,r,col,ry=r){const h=Math.max(1,Math.round(ry));for(let j=-h;j<=h;j++){const w=Math.floor(r*Math.sqrt(Math.max(0,1-(j/h)**2)));rect(c,x-w,y+j,w*2+1,1,col);}}
function dust(c,x,y,age,r,colors,count=8){for(let i=0;i<count;i++){const a=i*2.399963+age*.6,reach=r*(.28+.72*(i%5)/4),xx=x+Math.cos(a)*reach,yy=y+Math.sin(a)*reach*.65;rect(c,xx,yy,1+(i%3===0),1,colors[i%colors.length]);}}
function push(list,e){if(list.length>=MAX_FX){const i=list.findIndex(v=>v.kind==='hit');list.splice(i>=0?i:0,1);}list.push(e);}
export function addSkyHitFx(list,e,x,y,theme){
 push(list,{kind:'hit',theme,type:e.type,x,y,age:0,life:.20,seed:e.uid||0});
}
export function addSkyDeathFx(list,e,theme,{forceFall=false,dir=0}={}){
 const fall=forceFall||theme==='dragons'||e.type==='boss'||(e.uid||0)%3!==0;
 push(list,{kind:fall?'fall':'burst',theme,type:e.type,x:e.x,y:e.y,age:0,life:fall?(e.type==='boss'?1.10:.77)+.62:.40,fallTime:e.type==='boss'?1.10:.77,dir:dir|| (e.bank?Math.sign(e.bank):Math.sign(e.dir)||1),seed:e.uid||0,variant:e.variant||1,surface:null});
}
export function addSkyWaterImpactFx(list,x,y){push(list,{kind:'waterBomb',theme:'planes',type:'boss',x,y,age:0,life:.63,surface:'water',impactAt:0});}
export function tickSkyCombatFx(list,dt,stage,scroll,scrollSpeed,left=83,right=300){
 for(const f of list){
  f.age+=dt;
  if(f.kind==='waterBomb'){f.y+=dt*scrollSpeed;continue;}
  if(f.kind!=='fall')continue;
  if(f.surface){f.y+=dt*scrollSpeed;continue;}
  const u=clamp(f.age/f.fallTime,0,1);
  f.x=clamp(f.x+f.dir*(10+u*16)*dt,left+9,right-9);
  f.y=clamp(f.y+(scrollSpeed+u*65)*dt,20,205);
  if(f.age>=f.fallTime){f.surface=skySurfaceAt(stage,scroll,f.x,f.y,left,right);f.impactAt=f.age;}
 }
 return list.filter(f=>f.age<f.life);
}
export function drawSkyCombatFx(c,f,time){
 const u=clamp(f.age/f.life,0,1),boss=f.type==='boss',dragon=f.theme==='dragons';
 if(f.kind==='hit'){
  const r=(boss?5:3)+u*4;
  if(dragon){dust(c,f.x,f.y,u,r,['#d5b58b','#c18168','#927c72','#e7d29a'],5);return;}
  if(u<.70){disc(c,f.x,f.y,r,'#dc7852',r*.82);disc(c,f.x,f.y,Math.max(1,r*.54),'#ffc875');disc(c,f.x,f.y,Math.max(1,r*.25),'#fff2b7');}
  dust(c,f.x,f.y,u,r+2,['#fbd188','#b26b54','#6c6f6e'],6);return;
 }
 if(f.kind==='burst'){
  const r=(boss?18:9)*(0.4+u*.9);
  if(u<.64){disc(c,f.x,f.y,r,'#b45643',r*.82);disc(c,f.x-2,f.y-1,r*.7,'#f58a47');disc(c,f.x+1,f.y+1,r*.38,'#ffe39a');}
  dust(c,f.x,f.y,u,r+5,['#fbc275','#a65545','#62696b','#df8b50'],12);return;
 }
 if(!f.surface){
  const a=clamp(f.age/f.fallTime,0,1),scale=(boss?1:1)*(1-a*.46),bank=f.dir*(.45+.55*a);
  if(!dragon){const len=3+Math.floor(a*8);for(let i=0;i<len;i++){const q=i/len,x=f.x-f.dir*i*.9,y=f.y-i*2.2;disc(c,x,y,1+q*2,q<.3?'#c87643':'#586064',1+q);}}
  c.save();c.translate(Math.round(f.x),Math.round(f.y));c.rotate(f.dir*(.12+.47*a));c.globalAlpha=1-a*.16;
  drawSkyAircraft(c,f.type==='elite'?'boss':f.type,0,0,dragon?f.seed*.04:time,false,false,f.dir,Math.max(.48,scale),bank,0,f.theme,dragon?-1:0,-1,f.variant);c.restore();
  if(!dragon&&a<.25){disc(c,f.x,f.y,4,'#ee9b52');disc(c,f.x,f.y,2,'#fff0ad');}
  return;
 }
 const a=clamp((f.age-f.impactAt)/.60,0,1),r=(boss?13:7)*(0.5+a);
 if(f.surface==='water'){
  // Flattening rings, white droplets and disappearing dark silhouette.
  const colors=['#d1eddf','#9ac5c8','#6c9eaa'];for(let i=0;i<2;i++){const rr=r+i*3;rect(c,f.x-rr,f.y-rr*.25,rr*2,1,colors[i]);rect(c,f.x-rr*.7,f.y+rr*.25,rr*1.4,1,colors[i]);}
  if(a<.65)dust(c,f.x,f.y,a,r+3,colors,dragon?7:11);
 }else if(dragon){
  disc(c,f.x,f.y,Math.max(2,r*.64),'#776e5e88',Math.max(1,r*.34));dust(c,f.x,f.y,a,r,['#ab9e80','#c4b99a','#81766a'],6);
  if(a<.45){c.save();c.globalAlpha=.60*(1-a);drawSkyAircraft(c,f.type,f.x,f.y,time,false,false,f.dir,.48,f.dir,0,'dragons',-1,-1);c.restore();}
 }else{
  if(a<.55){disc(c,f.x,f.y,r,'#9b5d47',r*.8);disc(c,f.x,f.y,r*.67,'#f0924c');disc(c,f.x,f.y,r*.31,'#ffe5a2');}
  dust(c,f.x,f.y,a,r+4,['#b2a08a','#8b6b59','#525c5d','#e19a5e'],11);
 }
}
// Existing gameplay RNG particles retain their original count/timing. Dragons
// use muted organic motes instead of the plane's mechanical fire/spark burst.
export function drawSkyOrganicBurst(c,f){const a=f.t/f.max;rect(c,f.x,f.y,a>.7?2:1,1,['#d0b18b','#ab8c77','#8f8174','#988e76'][f.color%4]);}

export function drawSkyWaterBurst(c,f){const a=f.t/f.max,sz=a>.55?2:1;rect(c,f.x,f.y,sz,1,['#cce9df','#9dcbd1','#6fadb8','#e1f4e8'][f.color%4]);}
