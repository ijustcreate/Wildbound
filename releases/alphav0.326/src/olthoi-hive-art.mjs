import {HIVE_RASTER_REVISION,HIVE_GROUND_PNG,HIVE_MAP_PNG} from './olthoi-hive-ground-raster.mjs';
import {OLTHOI_HIVE_BOUNDS as B,OLTHOI_HIVE_ENTRANCES,HIVE_CHAMBERS,HIVE_FIXTURES,HIVE_LORE,HIVE_POOLS,HIVE_DRIPS,hiveFloorMargin,hiveWaterMargin,hiveSurface} from './olthoi-hive-layout.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const b=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const poly=(c,col,v)=>pixelPolygon(c,v.map(([x,y])=>({x,y})),col);
const line=(c,col,a,z,w=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:z[0],y:z[1]},col,w);
const hash=(x,y,seed=0)=>{let n=Math.imul(x+31,374761393)^Math.imul(y+47,668265263)^Math.imul(seed+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;};
const make=(w,h)=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?Object.assign(document.createElement('canvas'),{width:w,height:h}):null;
let ground=null,map=null,groundBakes=0,mapBakes=0,ripples=null,edgeProps=[],groundPrebaked=false,mapPrebaked=false;
const rasterRevision='underhive-tidecut-2';
// Loading an original native pre-baked raster during asset startup avoids
// a large geometry rasterization hitch on entering the cave on H700.
// Fallback stays deterministic for editors/test contexts without Image.
function loadRaster(url){
 if(HIVE_RASTER_REVISION!==rasterRevision||typeof Image!=='function')return null;
 try{
  const image=new Image(),record={image,loaded:false,promise:null};
  record.promise=new Promise(resolve=>{
   const finish=()=>{record.loaded=(image.naturalWidth||image.width)===B.w&&(image.naturalHeight||image.height)===B.h;resolve();};
   image.onload=finish;image.onerror=()=>resolve();image.src=url;
   if(image.complete)finish();
  });
  return record;
 }catch{return null;}
}
const groundImage=loadRaster(HIVE_GROUND_PNG),mapImage=loadRaster(HIVE_MAP_PNG);
const ready=record=>!!record?.loaded;
export async function preloadOlthoiHiveRasters(){
 const images=[groundImage,mapImage].filter(Boolean);if(!images.length)return;
 let timer;try{await Promise.race([Promise.all(images.map(r=>r.promise)),new Promise(resolve=>{timer=setTimeout(resolve,3000);})]);}finally{clearTimeout(timer);}
}
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x)),mix=(a,z,t)=>a.map((x,i)=>Math.round(x+(z[i]-x)*t));
const color=(v,delta=0)=>v.map(n=>clamp(Math.round(n+delta),0,255));
const slate=[48,57,63],warm=[83,64,45],resin=[101,68,38],dry=[65,59,53],dark=[20,26,34];

function tintAt(x,y){
 // Each geological zone has its own material; transition gradually along
 // galleries rather than using one floor palette for every chamber.
 const nursery=clamp(1-Math.hypot((x-345)/195,(y-630)/143));
 const brood=clamp(1-Math.hypot((x-881)/210,(y-650)/150));
 const queen=clamp(1-Math.hypot((x-941)/239,(y-155)/177));
 const wet=Math.max(clamp(1-Math.hypot((x-603)/185,(y-267)/155)),clamp(1-Math.hypot((x-688)/160,(y-568)/120)),clamp(1-Math.hypot((x-258)/124,(y-146)/105)),clamp(1-Math.hypot((x-594)/145,(y-127)/91)));
 let t=mix(dry,slate,wet*.86);
 t=mix(t,warm,Math.max(nursery,brood)*.9);
 return mix(t,resin,queen*.87);
}
function rock(c,x,y,w,h,palette,variant=0){
 const [outline,base,lit,shadow,edge]=palette;
 const v=[[x-w*.55,y-h*.08],[x-w*.40,y-h*.64],[x-w*.13,y-h*.78],[x+w*.27,y-h*.56],[x+w*.51,y-h*.18],[x+w*.42,y+h*.20],[x+w*.07,y+h*.42],[x-w*.42,y+h*.31]];
 poly(c,outline,v);
 const q=v.map(([a,z])=>[x+(a-x)*.87,y+(z-y)*.85]);poly(c,base,q);
 poly(c,lit,[q[0],q[1],q[2],q[3], [x+w*.10,y-h*.13],[x-w*.27,y+h*.02]]);
 poly(c,shadow,[q[3],q[4],q[5],q[6],[x+w*.10,y-h*.13]]);
 line(c,edge,[q[1][0]+1,q[1][1]],[q[2][0],q[2][1]+1],1);
 if(variant%3===0)line(c,shadow,[x-w*.13,y-h*.34],[x+w*.12,y-h*.13]);
}
function shellChip(c,x,y,s=1){
 poly(c,'#332e2b',[[x-4*s,y],[x-2*s,y-4*s],[x+3*s,y-5*s],[x+6*s,y-1*s],[x+2*s,y+2*s]]);
 poly(c,'#a99b7b',[[x-3*s,y-1*s],[x-1*s,y-4*s],[x+3*s,y-4*s],[x+4*s,y-1*s],[x+1*s,y+1*s]]);
 line(c,'#d2c2a2',[x-1*s,y-3*s],[x+2*s,y-3*s]);line(c,'#746552',[x+2*s,y-2*s],[x+1*s,y+1*s]);
}
function crystal(c,x,y,s=1,v=0){
 const colors=v%3===0?['#263b40','#416c71','#79b8ba','#c7ddd4']:v%3===1?['#312d40','#574b71','#a08bc0','#d9c7e6']:['#352a27','#795c3b','#c2a366','#f3d8a0'];
 for(let i=0;i<4;i++){
  const xx=x+(i-1.5)*4*s,yy=y+Math.abs(i-1.5)*s,z=(7+((i*7+v)%11))*s,w=(3+i%2)*s;
  poly(c,colors[0],[[xx-w,yy],[xx-w*.7,yy-z*.64],[xx,yy-z],[xx+w,yy-z*.61],[xx+w*.6,yy],[xx,yy+2]]);
  poly(c,colors[1],[[xx-w*.5,yy-.5],[xx-w*.3,yy-z*.60],[xx,yy-z+1],[xx+w*.65,yy-z*.62],[xx+w*.3,yy-1]]);
  poly(c,colors[2],[[xx-w*.35,yy-1],[xx-w*.25,yy-z*.60],[xx,yy-z+1],[xx,yy-1]]);
  b(c,xx,yy-z+2,1,2,colors[3]);
 }
}
function root(c,x,y,s=1,flip=1){
 line(c,'#28272b',[x,y-28*s],[x+10*s*flip,y-13*s],4*s);
 line(c,'#4a4036',[x,y-29*s],[x+10*s*flip,y-13*s],2*s);
 line(c,'#534536',[x+10*s*flip,y-13*s],[x+8*s*flip,y+1],2*s);
 line(c,'#38332e',[x+5*s*flip,y-20*s],[x-8*s*flip,y-2*s],2*s);
 line(c,'#7a684b',[x+4*s*flip,y-22*s],[x+9*s*flip,y-14*s],1);
}
function strata(c){
 // Tall coherent rock faces at north walls. Each irregular facet
 // terminates at the collision edge, unlike repeated detached boulders.
 for(let y=16;y<B.h-16;y+=10)for(let x=15;x<B.w-15;x+=14){
  const h=hash(x,y,7),xx=x+(h%7)-3,yy=y+((h>>>5)%5)-2,m=hiveFloorMargin(xx,yy);
  if(m<-1&&m>-12&&hiveFloorMargin(xx,yy+12)>5&&hiveFloorMargin(xx,yy-16)<-10){
   const wet=tintAt(xx,yy)[2]>tintAt(xx,yy)[0],w=14+h%15,z=13+(h>>>5)%15;
   const pal=wet?['#263039','#48545b','#68777b','#333f44','#8d9893']:['#2b2c2f','#514b43','#6d6354','#383633','#847962'];
   // Front-facing vertical slice, with shadowed cleft and sediment cap.
   const L=xx-w*.55,R=xx+w*.55,T=yy-z;
   poly(c,pal[0],[[L,yy-2],[L+2,T+5],[xx-3,T-3],[R-6,T+2],[R,yy-3],[R-4,yy+1],[L+5,yy+1]]);
   poly(c,pal[1],[[L+2,yy-3],[L+4,T+6],[xx-3,T],[R-6,T+4],[R-2,yy-5],[R-6,yy-1],[L+5,yy-1]]);
   poly(c,pal[2],[[L+4,T+6],[xx-3,T],[R-6,T+4],[xx+2,T+8],[L+7,T+12]]);
   poly(c,pal[3],[[xx+2,T+8],[R-6,T+4],[R-2,yy-5],[R-6,yy-1],[xx+1,yy-2]]);
   line(c,pal[4],[L+6,T+7],[xx-3,T+2],1);
   for(let k=0;k<2;k++){line(c,pal[3],[L+5,yy-6-k*6],[xx-2,yy-3-k*6],1);}
  }else if(m<-13&&m>-37&&h%7===0){
   const wet=tintAt(xx,yy)[2]>tintAt(xx,yy)[0],pal=wet?['#29343c','#48575e','#67777a','#354147','#7c8a89']:['#2d2a2b','#524e46','#6c6455','#393637','#827962'];
   rock(c,xx,yy,17+h%16,8+(h>>>5)%12,pal,h);
  }else if(m>19&&h%13===0&&hiveSurface(xx,yy)==='grass'){
   if(h%5===0)shellChip(c,xx,yy,.65+(h%3)*.15);
   else rock(c,xx,yy,5+h%6,3+(h>>>4)%3,['#302e2b','#6d6355','#827561','#514a40','#918670'],h);
  }
 }
 // Crystalline/organic decoration on solid faces, with silhouettes
 // rooted above the rim; never obstruct an actual passage as fake walls.
 edgeProps=[];
 for(let y=37;y<B.h-20;y+=26)for(let x=35;x<B.w-25;x+=31){
  const h=hash(x,y,81),xx=x+(h%11)-5,yy=y+((h>>>6)%11)-5,m=hiveFloorMargin(xx,yy);
  if(m>=-15&&m<=1&&h%4===0){
   const wet=tintAt(xx,yy)[2]>tintAt(xx,yy)[0];
   if(wet||h%7===0)crystal(c,xx,yy,.64+(h%4)*.11,wet?0:h%3);
   else if(h%3===0)root(c,xx,yy,.7,h%2?1:-1);
  }
 }
 // Flattened floor scratches: curving groups of three claw marks along
 // actual routes. They appear beside (not across) tunnels.
 for(let i=0;i<140;i++){
  const x=hash(i,34,4)%B.w,y=hash(i,27,9)%B.h,m=hiveFloorMargin(x,y),h=hash(x,y,2);if(m<13||m>35||hiveSurface(x,y)!=='grass')continue;
  const dx=(h%7)-3,dy=5+(h%5);
  for(let j=0;j<3;j++){line(c,'#302f2f',[x+j*3,y],[x+dx+j*3,y+dy],1);line(c,'#827561',[x+j*3+1,y],[x+dx+j*3+1,y+dy],1);}
 }
}
function paintResin(c){
 // Trail of dark resin applied by workers, embedded in tunnel strata.
 // Branching veins are deliberately asymmetrical and fade into stone.
 const roots=[
  [[224,566],[272,551],[305,566],[336,558],[383,580],[416,612]],
  [[248,681],[290,701],[322,686],[356,702],[399,669]],
  [[783,579],[819,563],[846,579],[879,559],[912,554],[956,592]],
  [[925,697],[899,708],[863,690],[835,703]],
  [[789,127],[822,140],[851,120],[877,151],[909,129],[938,146]],
  [[1094,120],[1053,145],[1023,117],[998,143],[972,128],[940,148]],
  [[799,210],[831,195],[854,218],[886,196],[919,207],[938,173]],
  [[1074,212],[1046,193],[1027,216],[999,198],[974,211],[946,173]],
  [[881,316],[895,346],[873,365],[883,390]],
 ];
 for(const chain of roots)for(let i=1;i<chain.length;i++){
  const [x,y]=chain[i-1],[xx,yy]=chain[i],dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy),n=Math.ceil(len/3);
  for(let j=0;j<n;j++){
   const u=j/n,px=x+dx*u,py=y+dy*u;if(hiveFloorMargin(px,py)<6||hiveSurface(px,py)!=='grass')continue;
   const w=2+hash(Math.round(px),Math.round(py),2)%4;b(c,px-w/2,py-1,w,3,'#4b3630');b(c,px-w/3,py-1,w*.66,1,'#8a6240');if(j%4===0)b(c,px,py,1,1,'#b28552');
  }
 }
 // Darkened organic royal dais/cradle beneath the living queen.
 for(let y=100;y<220;y+=2)for(let x=850;x<1026;x+=2){
  const d=Math.hypot((x-941)/1.5,y-147),j=5*Math.sin(x*.16+y*.10)+3*Math.sin(y*.17-x*.12);
  if(d+j<47&&hiveFloorMargin(x,y)>11){
   const h=hash(x,y,13);b(c,x,y,2,2,d+j<37?['#614233','#6b4836','#704c39','#654837'][h%4]:['#795439','#614033','#8b653f'][h%3]); 
   if(h%23===0)b(c,x,y,1,1,'#b1844e');
  }
 }
}
function excavatedDetails(c){
 // Chitin cells are set into the solid chamber banks, not pasted across
 // traversable floor. Workers' claw marks, debris and organic shell layers
 // vary in size, angle and colour to read as a living colony.
 const hot=[[255,551],[283,529],[359,540],[411,579],[228,688],[263,712],[340,726],[399,694],[811,562],[850,535],[937,543],[979,581],[972,705],[896,730],[830,710],[810,102],[854,64],[917,54],[982,56],[1046,78],[1100,124]];
 for(const [i,[x,y]]of hot.entries()){
  for(let j=0;j<3;j++){
   const xx=x+(j-1)*9,yy=y+(hash(i,j)%7)-3;if(hiveFloorMargin(xx,yy)>7)continue;
   const r=5+hash(i,j,4)%4;
   poly(c,'#352c2a',[[xx-r,yy-3],[xx-r+2,yy-r],[xx+1,yy-r-2],[xx+r,yy-3],[xx+r-1,yy+4],[xx,yy+6],[xx-r+1,yy+3]]);
   poly(c,'#785c42',[[xx-r+1,yy-3],[xx-r+3,yy-r+1],[xx+1,yy-r],[xx+r-1,yy-3],[xx+r-2,yy+3],[xx,yy+4],[xx-r+2,yy+2]]);
   poly(c,'#42362d',[[xx-r+3,yy-2],[xx,yy-r+2],[xx+r-3,yy-2],[xx+r-4,yy+1],[xx,yy+3]]);
   line(c,'#b28b59',[xx-r+3,yy-r+1],[xx+1,yy-r],1);if(j%3===0)b(c,xx-1,yy-3,2,2,'#baa47a');
  }
 }
 // Floor sediment tongues from the actual tide pool margins.
 for(const q of HIVE_POOLS){
  const xs=q.points.map(p=>p[0]),ys=q.points.map(p=>p[1]);
  for(let y=Math.min(...ys)-6;y<Math.max(...ys)+8;y+=5)for(let x=Math.min(...xs)-7;x<Math.max(...xs)+8;x+=6){
   const wm=hiveWaterMargin(x,y),h=hash(x,y,3);
   if(wm.margin>-10&&wm.margin<4&&h%5===0&&hiveFloorMargin(x,y)>4){line(c,'#64776e',[x-2,y],[x+3,y+2],1);b(c,x,y+1,2,1,'#a8b196');}
  }
 }
 // Remains of a long abandoned ore haulway: worn timber stains and iron
 // bolt holes disappear into the dark pool, with no false raised obstacle.
 for(let i=0;i<13;i++){
  const x=548+i*16,y=546+Math.round(Math.sin(i*.39)*9),m=hiveFloorMargin(x,y),water=hiveSurface(x,y);
  if(m<9||water==='water')continue;
  const wet=water==='shallow';line(c,wet?'#526c69':'#302f2e',[x-4,y-9],[x+3,y+13],3);line(c,wet?'#9da492':'#776851',[x-4,y-9],[x+2,y+12],1);b(c,x-1,y-4,2,2,'#59605c');
 }
 // The sea broke into the old mining galleries. The drowned ore cart
 // is visible through the dark water; broken rails stop at the flood line.
 const wrecks=[{x:600,y:283},{x:707,y:575}];
 for(const [i,v]of wrecks.entries()){
  const x=v.x,y=v.y;if(hiveSurface(x,y)!=='water')continue;c.save();c.globalAlpha=.48;
  poly(c,'#183f4d',[[x-18,y-6],[x+12,y-10],[x+20,y-3],[x+15,y+7],[x-15,y+8]]);
  poly(c,'#60746e',[[x-16,y-7],[x+11,y-9],[x+16,y-3],[x-14,y+1]]);
  for(let j=0;j<4;j++)line(c,'#263f46',[x-13+j*8,y-7],[x-9+j*8,y+2],1);
  line(c,'#7e8d85',[x-12,y+2],[x+14,y+1],2);c.strokeStyle='#526f71';c.lineWidth=2;
  for(const sign of [-1,1]){c.beginPath();c.arc(x+sign*10,y+7,4,0,Math.PI*2);c.stroke();}
  c.restore();
 }
 // Mineral encrustation hugs the high water marks; slate lies beneath
 // softly glowing calcite on the undersea roof, with small organic roots.
 for(const [i,[x,y]]of [[530,120],[541,225],[674,244],[673,309],[632,521],[746,517],[784,589],[232,98],[465,472]].entries()){
  if(hiveFloorMargin(x,y)<8)crystal(c,x,y,1.0+(i%3)*.15,i%3===1?1:0);
 }
 // Faint distinct organic grain radiating out of the royal moult.
 for(let i=0;i<12;i++){
  const a=i*2.399,xx=941+Math.cos(a)*59,yy=151+Math.sin(a)*40;
  if(hiveFloorMargin(xx,yy)<13)continue;
  line(c,'#49352c',[xx,yy],[xx+Math.cos(a)*17,yy+Math.sin(a)*10],2);
  line(c,'#8e6743',[xx+1,yy],[xx+Math.cos(a)*15,yy+Math.sin(a)*9],1);
 }
}
function paintGround(c){
 // Pixel raster: each ground/depth contour is generated from actual floor
 // collision. Color shifts and sediment strata are not repeating tiles.
 const tile=2,w=B.w/tile,h=B.h/tile,image=c.createImageData(B.w,B.h),data=image.data;
 for(let j=0;j<h;j++){
  for(let i=0;i<w;i++){
   const x=i*tile+1,y=j*tile+1,m=hiveFloorMargin(x,y),h0=hash(i,j),coarse=hash(Math.floor(i/7),Math.floor(j/7),5),n=(coarse%11)-5,grain=(h0%5)-2;
   const t=tintAt(x,y);
   let col;
   if(m>=0){
    const water=hiveWaterMargin(x,y,m),wm=water.margin;
    if(wm>=0){
     const s=wm<water.edge?mix([88,108,104],[48,87,96],clamp(wm/water.edge)):mix([45,77,92],[21,47,66],clamp((wm-water.edge)/23));
     const sediment=Math.sin(x*.069+y*.109)*2.2+Math.sin(x*.113-y*.045)*2.2;
     col=color(s,n*.7+grain+sediment+(wm<3&&h0%4!==0?19:0));
    }else if(m<2.5)col=color(mix(t,[26,29,31],.50),grain);
    else{
     const bank=wm> -9?clamp(1+wm/9):0,band=(Math.sin(x*.022+y*.031)+Math.sin(x*.062-y*.027))*2.6;
     const z=m<11?-8+m*.36:0;
     col=color(mix(t,[69,82,78],bank*.62),n*.68+grain*.9+band+z+(h0%31===0?8:0));
    }
   }else{
    const north=hiveFloorMargin(x,y+12)>m+6,wet=t[2]>t[0],stone=wet?[55,68,73]:[67,58,48];
    // Real cliff face projects toward the floor when a northern cut meets
    // the floor. Southern faces read as dark natural silhouettes.
    const edge=-m,layer=edge<3?mix(stone,dark,.56):edge<9?mix(stone,dark,north?.22:.49):edge<20?mix(stone,dark,north?.12:.57):edge<35?mix(stone,dark,.42):mix(stone,dark,clamp((edge-30)/50+.43));
    const band=Math.sin(x*.044+y*.087+Math.sin(x*.027)*1.5)*3;
    col=color(layer,n*.67+grain+band+(north&&edge>8&&edge<12?6:0));
   }
   for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){const k=((j*2+oy)*B.w+i*2+ox)*4;data[k]=col[0];data[k+1]=col[1];data[k+2]=col[2];data[k+3]=255;}
  }
 }
 c.putImageData(image,0,0);strata(c);paintResin(c);excavatedDetails(c);
 // Water-worn old wood, pale fossil flecks and tiny sediment crescents.
 for(let i=0;i<360;i++){
  const x=hash(i,35,10)%B.w,y=hash(i,18,6)%B.h,h=hash(x,y,17);
  if(hiveFloorMargin(x,y)<9)continue;
  const water=hiveSurface(x,y);if(water==='water'){if(h%5===0)b(c,x,y,2+h%4,1,'#3d6673');continue;}
  if(water==='shallow'){if(h%3===0){b(c,x,y,2+h%4,1,'#a4b9aa');b(c,x+1,y+2,2,1,'#576e70');}continue;}
  if(h%8===0)shellChip(c,x,y,.5+h%3*.14);else if(h%3===0){b(c,x,y,2,1,'#877861');b(c,x+1,y+1,1,1,'#3d3833');}
 }
}
export function prepareOlthoiHiveGround(){if(ground)return ground;if(ready(groundImage)){ground=groundImage.image;groundBakes++;groundPrebaked=true;return ground;}const cv=make(B.w,B.h);if(!cv)return null;paintGround(cv.getContext('2d'));ground=cv;groundBakes++;return ground;}
export function drawOlthoiHiveGround(c){const cv=prepareOlthoiHiveGround();if(cv){c.imageSmoothingEnabled=false;c.drawImage(cv,0,0);}else paintGround(c);}
function egg(c,x,y,size=1,t=0,phase=0){
 const s=size,at=(a,z)=>[x+a*s,y+z*s],q=v=>v.map(([a,z])=>at(a,z)),dark=phase%3===0?'#49352b':'#3c302a',warm=phase%3===0?'#b38953':'#a59666',lit=phase%3===0?'#e1bf83':'#d9ca9b';
 poly(c,'#2b2926',q([[-8,-3],[-7,-11],[-3,-18],[2,-20],[7,-13],[9,-4],[7,3],[0,5],[-6,4]]));
 poly(c,dark,q([[-7,-4],[-6,-11],[-2,-17],[2,-18],[6,-12],[8,-3],[5,3],[-5,3]]));
 poly(c,warm,q([[-5,-5],[-4,-13],[-1,-16],[3,-15],[5,-11],[5,-2],[2,2],[-4,1]]));
 poly(c,lit,q([[-4,-6],[-3,-12],[-1,-15],[1,-14],[3,-9],[1,-5],[-3,-3]]));
 line(c,'#e9dbad',at(-3,-10),at(-1,-14),1);
 for(let j=0;j<4;j++){const h=hash(Math.round(x),Math.round(y),j);b(c,x+(h%7-3)*s,y-(5+(h>>>6)%8)*s,1,1,h%2?'#8a7955':'#c7b286');}
 if(Math.sin(t*1.5+phase)>.85)b(c,x-1,y-10,1,2,'#f6e3b7');
}
function shell(c,q){
 const x=q.x,y=q.y,s=q.kind==='shell'?1:.95;
 poly(c,'#292d30',[[x-20,y],[x-16,y-10],[x-7,y-17],[x+5,y-18],[x+16,y-12],[x+21,y-1],[x+12,y+7],[x-9,y+8]]);
 poly(c,'#7d7768',[[x-17,y],[x-13,y-9],[x-6,y-15],[x+5,y-16],[x+14,y-10],[x+18,y-1],[x+10,y+4],[x-8,y+5]]);
 poly(c,'#b9af8b',[[x-12,y-7],[x-6,y-13],[x+4,y-14],[x+12,y-9],[x+1,y-4],[x-7,y-3]]);
 for(let i=0;i<5;i++)line(c,'#5d5b52',[x-12+i*6,y-8],[x-10+i*6,y+3],1);
 line(c,'#d6cfb0',[x-8,y-12],[x+6,y-13],1);
}
function pillar(c,q,t){
 const x=q.x,y=q.y,royal=q.kind==='royal',left=q.id==='royal-spire-left',h=royal?(left?41:56):34+hash(x,y)%13,w=royal?(left?22:18):15;
 const pal=royal?(left?['#292b32','#61535b','#93828e','#473e4b','#b5a2aa']:['#29252b','#6a4738','#a16f46','#4b3230','#c49b60']):['#292a30','#595754','#817765','#3a3939','#aba28a'];
 const v=[[x-w-5,y],[x-w,y-10],[x-w+4,y-h+11],[x-7,y-h+1],[x-2,y-h-5],[x+8,y-h+3],[x+w-4,y-h+12],[x+w,y-9],[x+w+3,y+3],[x+8,y+9],[x-10,y+8]];
 poly(c,pal[0],v);poly(c,pal[1],v.map(([a,z])=>[x+(a-x)*.85,y+(z-y)*.90]));
 poly(c,pal[2],[[x-w+5,y-8],[x-w+9,y-h+12],[x-3,y-h+3],[x-1,y-h+10],[x-6,y-5],[x-10,y+2]]);
 poly(c,pal[3],[[x+4,y-h+8],[x+w-5,y-h+11],[x+w-1,y-9],[x+w-4,y+3],[x+6,y+5]]);
 line(c,pal[4],[x-w+8,y-h+12],[x-6,y-h+9],1);
 for(let j=0;j<3;j++)line(c,pal[3],[x-w+7,y-11-j*7],[x-2,y-7-j*7],1);
 if(royal){
  if(left){for(let k=0;k<3;k++)crystal(c,x-12+k*11,y-7-k*3,.6+k*.14,1);line(c,'#a59aa5',[x-3,y-h+3],[x-9,y-16],2);}
  else{for(let k=0;k<4;k++){line(c,'#b68950',[x-10+k*6,y-h+7],[x-7+k*5,y-5-k],2);b(c,x-6+k*4,y-h+17+k*5,2,3,'#ddb87b');}b(c,x-5,y-h+8,7,4,'#805c3b');b(c,x-3,y-h+9,2,2,Math.sin(t*1.4+x)>.1?'#e3b46d':'#b78c56');}
 }
}
function drawFixture(c,q,t){
 if(q.kind==='eggs'){
  // Resin clutches are irregular sacs layered along the excavated ground.
  const x=q.x,y=q.y,r=q.rx;
  poly(c,'#332c29',[[x-r-3,y-5],[x-r+6,y-18],[x-13,y-12],[x+4,y-19],[x+r-3,y-13],[x+r+5,y],[x+r-7,y+10],[x-10,y+9],[x-r+5,y+8]]);
  poly(c,'#79583b',[[x-r+1,y-4],[x-r+9,y-14],[x-12,y-9],[x+5,y-15],[x+r-4,y-10],[x+r,y],[x+r-9,y+7],[x-9,y+6],[x-r+7,y+5]]);
  const h=hash(x,y,10),count=5+h%3,poses=[[-22,-6,.72],[-8,-13,.94],[8,-10,1.08],[22,-4,.68],[-13,1,.85],[4,3,1.16],[15,1,.70]];
  // Each clutch has a different egg stage and silhouette, with resin
  // strands pooling into the excavated sediment instead of repeated tiles.
  poses.slice(0,count).map(([xx,yy,size],i)=>{const k=hash(x,y,i);return [xx+(k%5)-2,yy+((k>>>6)%5)-2,size*(.87+(k%5)*.055),i];}).sort((a,b)=>a[1]-b[1]).forEach(([xx,yy,size,i])=>egg(c,x+xx*(r/30),y+yy,size,t,i+h%9));
  for(let i=0;i<5;i++){const xx=x-r+5+i*r*.37,yy=y+5+(hash(x,y,i)%5);line(c,'#46372d',[xx,yy],[xx+(i%2?4:-3),yy+5],2);line(c,'#926c45',[xx,yy],[xx+(i%2?4:-3),yy+4],1);}
  for(let k=0;k<4;k++){const xx=x-r+k*r*.49;line(c,'#9e7248',[xx,y+5],[xx+4,y+2],1);}
 }else if(q.kind==='shell')shell(c,q);else pillar(c,q,t);
}
function loreFixture(c,q,t){
 const x=q.x,y=q.y;
 if(q.kind==='anchor'){
  poly(c,'#262c30',[[x-15,y+2],[x-14,y-7],[x-4,y-11],[x+10,y-10],[x+14,y+2],[x+7,y+7],[x-8,y+7]]);
  line(c,'#647475',[x,y-21],[x+1,y-2],4);line(c,'#a4a098',[x-1,y-21],[x,y-3],1);
  line(c,'#7d827d',[x-8,y-13],[x+9,y-13],3);line(c,'#808e8a',[x-14,y-5],[x-7,y+3],4);line(c,'#808e8a',[x+13,y-5],[x+7,y+3],4);line(c,'#9a764e',[x-8,y+3],[x+7,y+3],2);
  c.strokeStyle='#a9b8b2';c.lineWidth=1;c.beginPath();c.arc(x,y-24,3,0,Math.PI*2);c.stroke();
 }else if(q.kind==='claw'){
  rock(c,x,y,27,19,['#30303a','#687174','#929991','#475359','#c2c0a1']);
  for(let i=0;i<3;i++)line(c,'#313e42',[x-8+i*5,y-9],[x-3+i*5,y+2],2);
 }else if(q.kind==='ruin'||q.kind==='cache'){
  rock(c,x,y,28,10,['#2c292c','#5e5345','#83765e','#433c33','#b5a17a']);
  for(let i=0;i<3;i++){line(c,'#302e2a',[x-12+i*8,y-7],[x-8+i*8,y+5],3);line(c,'#a78b61',[x-12+i*8,y-8],[x-8+i*8,y+4],1);}
  c.strokeStyle='#7d887d';c.lineWidth=2;c.beginPath();c.arc(x+7,y-5,6,0,Math.PI*1.6);c.stroke();
  b(c,x-4,y-10,3,2,'#b0ad8f');
 }else if(q.kind==='exuvia'){
  shell(c,{...q,kind:'shell'});for(let i=0;i<3;i++){line(c,'#a69b83',[x-12+i*11,y-1],[x-16+i*11,y+8],2);}
 }else{
  // Old queen’s split empty carapace, laid down in the resin cradle.
  poly(c,'#2c2730',[[x-31,y-1],[x-24,y-12],[x-13,y-19],[x-5,y-28],[x+5,y-26],[x+14,y-18],[x+27,y-10],[x+32,y],[x+18,y+10],[x-18,y+10]]);
  for(const s of [-1,1]){
   poly(c,'#74627a',[[x,y-24],[x+s*12,y-17],[x+s*26,y-9],[x+s*29,y],[x+s*17,y+7],[x+s*4,y+4],[x+s*9,y-7]]);
   line(c,'#b19ab4',[x+s*11,y-17],[x+s*23,y-9],2);
   for(let i=0;i<3;i++)line(c,'#524357',[x+s*(7+i*5),y-12+i*6],[x+s*(12+i*5),y-9+i*5],2);
  }
  poly(c,'#39323d',[[x-4,y-23],[x+4,y-24],[x+7,y-8],[x+4,y+6],[x-5,y+7],[x-8,y-8]]);
  // Empty curved scythes, joint sockets and split abdominal plates: the
  // old Matron is a recognizable moult, not a generic purple rock.
  for(const s of [-1,1]){
   poly(c,'#302a35',[[x+s*11,y-12],[x+s*20,y-30],[x+s*30,y-33],[x+s*41,y-20],[x+s*36,y-12],[x+s*29,y-23],[x+s*20,y-24],[x+s*15,y-9]]);
   poly(c,'#73617b',[[x+s*13,y-13],[x+s*21,y-28],[x+s*29,y-30],[x+s*38,y-20],[x+s*35,y-17],[x+s*29,y-25],[x+s*21,y-25]]);
   line(c,'#a190a6',[x+s*21,y-28],[x+s*28,y-30],1);
   for(let i=0;i<2;i++){line(c,'#6c6073',[x+s*(8+4*i),y+2],[x+s*(17+4*i),y+11-i*2],2);line(c,'#a292a6',[x+s*(17+4*i),y+11-i*2],[x+s*(23+4*i),y+13],1);}
  }
  for(let i=0;i<3;i++)line(c,'#786583',[x-5,y-13+i*5],[x+5,y-14+i*5],2);
  b(c,x-2,y-24,4,3,'#514658');
 }
}
export function olthoiHiveFixtureEntries(c,t,visible=()=>true){
 return [...HIVE_FIXTURES.filter(q=>visible(q,75)).map(q=>({depth:q.y+q.ry,paint:()=>drawFixture(c,q,t)})),...HIVE_LORE.filter(q=>visible(q,75)).map(q=>({depth:q.y+q.ry,paint:()=>loreFixture(c,q,t)}))];
}
export function drawHiveShaft(c,entry,t){
 const {x,y}=entry.inside,side=entry.id==='watch'?-1:1;
 // Narrow geological shaft, with uneven carved ledges and rope for a
 // believable vertical climb instead of three identical freestanding doors.
 poly(c,'#25292d',[[x-29,y+2],[x-27,y-14],[x-19,y-29],[x-5,y-40],[x+11,y-35],[x+20,y-26],[x+29,y-12],[x+28,y+4],[x+17,y+11],[x-19,y+10]]);
 poly(c,'#6a5c48',[[x-26,y],[x-23,y-12],[x-16,y-28],[x-5,y-35],[x+10,y-32],[x+18,y-24],[x+25,y-11],[x+25,y+2],[x+16,y+7],[x-18,y+7]]);
 poly(c,'#20272c',[[x-20,y],[x-17,y-14],[x-10,y-25],[x-2,y-31],[x+9,y-27],[x+16,y-16],[x+19,y+1]]);
 for(let i=0;i<7;i++){const w=8+i*4,cy=y-21+i*4,off=hash(x,i)%3-1;b(c,x-w/2+off,cy,w,3,i%2?'#857459':'#a08d6d');b(c,x-w/2+off,cy+2,w,1,'#4e453a');}
 line(c,'#b0a181',[x-20,y-12],[x-9,y-28],2);line(c,'#474944',[x+11,y-27],[x+21,y-13],3);
 line(c,'#252b2b',[x+side*13,y-33],[x+side*13,y+3],2);line(c,'#b99a64',[x+side*13,y-33],[x+side*13,y+3],1);
 b(c,x+side*21-2,y-14,5,5,'#8b5d3c');b(c,x+side*21,y-12,2,2,Math.sin(t*3)>.1?'#f2c36e':'#d8a458');
}
function ripplePoints(){
 if(ripples)return ripples;ripples=[];
 for(const q of HIVE_POOLS){
  const xs=q.points.map(p=>p[0]),ys=q.points.map(p=>p[1]);
  for(let y=Math.min(...ys)+7;y<Math.max(...ys);y+=12)for(let x=Math.min(...xs)+5;x<Math.max(...xs);x+=14){
   const h=hash(x,y,19),xx=x+h%5,yy=y+(h>>>4)%5,w=hiveWaterMargin(xx,yy);
   if(w.margin>9&&h%4!==0)ripples.push({x:xx,y:yy,phase:(h%999)/999,span:5+(h>>>7)%7,deep:w.margin>w.edge});
  }
 }
 return ripples;
}
export function drawOlthoiHiveWater(c,t,visible=()=>true){
 // Sparse pixel refraction and reflected moving mineral glints, never a
 // smooth giant overlay obscuring the sprite art. Culling keeps handheld cheap.
 for(const p of ripplePoints())if(visible(p,12)){
  const a=(t*.35+p.phase)%1,alpha=Math.sin(Math.PI*a)*.55,x=p.x+Math.round(a*4),y=p.y;
  c.save();c.globalAlpha*=alpha;
  b(c,x,y,p.span,1,p.deep?'#6fadb1':'#bbd5c0');if(p.span>8)b(c,x+2,y+2,Math.round(p.span*.4),1,p.deep?'#467181':'#8eafa6');c.restore();
 }
}
export function drawOlthoiHiveAmbient(c,t,visible=()=>true){
 const lights=[
  {x:112,y:365,r:67,color:'#d2a263',strength:.20},{x:287,y:120,r:64,color:'#7db4b5',strength:.14},
  {x:589,y:129,r:87,color:'#76adbc',strength:.17},{x:607,y:277,r:100,color:'#76b2c3',strength:.18},
  {x:303,y:602,r:105,color:'#d2a45a',strength:.18},{x:942,y:138,r:123,color:'#d8a65e',strength:.19},
  {x:876,y:615,r:97,color:'#c9915c',strength:.16},{x:697,y:566,r:83,color:'#70a4b7',strength:.17},
  {x:1170,y:390,r:66,color:'#d1ad72',strength:.13},{x:1163,y:634,r:62,color:'#ba9c65',strength:.15},
 ];
 for(const [i,q]of lights.entries())if(visible(q,q.r)){
  c.save();c.globalAlpha*=q.strength+.015*Math.sin(t*1.6+i);
  const g=c.createRadialGradient(q.x,q.y,5,q.x,q.y,q.r);g.addColorStop(0,q.color);g.addColorStop(.55,q.color+'42');g.addColorStop(1,q.color+'00');c.fillStyle=g;c.fillRect(q.x-q.r,q.y-q.r,q.r*2,q.r*2);c.restore();
 }
 // Seawater trickles down the two opened roof fissures. These short
 // streams terminate on the mapped deep surface; smaller drips run below.
 for(const q of [{x:580,y:126,h:34},{x:629,y:134,h:28},{x:654,y:286,h:39},{x:684,y:551,h:24}])if(visible(q,48)){
  c.save();c.globalAlpha*=.48;for(let i=0;i<3;i++){const u=(t*.9+i/3)%1,xx=q.x+Math.round(Math.sin(i+t)*1.2),yy=q.y-q.h+u*q.h;b(c,xx,yy,1,3+i%2,'#9fcace');}c.restore();
 }
 // Each drip has a constant ceiling height and a real water landing point.
 for(const q of HIVE_DRIPS)if(visible(q,48)){
  const u=(t*.61+q.phase)%1;
  if(u<.56){const d=u/.56,z=38*(1-d*d);b(c,q.x,q.y-z,1,2+Math.floor(d*3),'#9fb9b9');b(c,q.x,q.y-z+2,1,1,'#c5ded1');}
  else{const v=(u-.56)/.44,rx=2+v*11,ry=1+v*4;c.save();c.globalAlpha*=(1-v)*.64;c.strokeStyle='#b7d9cf';c.lineWidth=1;c.beginPath();c.ellipse(q.x,q.y,rx,ry,0,0,Math.PI*2);c.stroke();c.restore();}
 }
}
function paintMap(c){
 b(c,0,0,B.w,B.h,'#202832');
 for(let y=0;y<B.h;y+=4){let start=0,prev=null;for(let x=0;x<B.w;x+=4){
  const m=hiveFloorMargin(x+2,y+2);let col=m>=7?'#977f61':m>=0?'#c0ac86':m>=-8?'#485057':'#202832';
  if(m>=0){const q=hiveWaterMargin(x+2,y+2,m);if(q.margin>=0)col=q.margin>=q.edge?'#29596e':'#73a6a8';}
  if(col!==prev){if(prev)b(c,start,y,x-start,4,prev);start=x;prev=col;}}
  if(prev)b(c,start,y,B.w-start,4,prev);
 }
 for(const q of [...HIVE_FIXTURES,...HIVE_LORE]){c.fillStyle=q.kind==='eggs'?'#d4b477':q.text?'#bba988':'#543d35';c.beginPath();c.ellipse(q.x,q.y,q.rx,q.ry,0,0,Math.PI*2);c.fill();}
 for(const e of OLTHOI_HIVE_ENTRANCES){b(c,e.inside.x-10,e.inside.y-10,20,20,'#251f26');b(c,e.inside.x-7,e.inside.y-7,14,14,'#c6e2c8');}
}
export function drawOlthoiHiveMap(c){if(!map){if(ready(mapImage)){map=mapImage.image;mapPrebaked=true;mapBakes++;}else{map=make(B.w,B.h);if(map){paintMap(map.getContext('2d'));mapBakes++;}}}if(map){c.imageSmoothingEnabled=false;c.drawImage(map,0,0);}else paintMap(c);}
export const olthoiHiveCacheStats=()=>({groundBakes,mapBakes,groundPixels:ground?B.w*B.h:0,mapPixels:map?B.w*B.h:0,groundPrebaked,mapPrebaked,ripples:ripples?.length||0});
