import {NORTH_LIGHTHOUSE_PROFILE,northLighthouseWallRadius} from './northern-beacon-profile.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

// A round, salt-worn tower seen looking down onto its gallery. Curved stone
// courses, a single oxblood daymark and a copper cap survive the Twilight tint.
const rasters=new Map();
const stone=['#786e70','#99928b','#c6c0a9','#e3ddbf','#fff0cd'];
const red=['#493947','#704653','#a25859','#c17769','#dd9881'];
const copper=['#393c48','#4b6267','#658584','#8da698','#b9bf9e'];
function raster(lit){
 const canvas=document.createElement('canvas');canvas.width=296;canvas.height=398;
 const c=canvas.getContext('2d');c.translate(148,348);
 let scaleX=1,scaleY=1,originY=0;
 const point=(x,y)=>({x:Math.round(x*scaleX),y:Math.round(y*scaleY+originY)});
 const block=(x,y,w,h,col)=>{const a=point(x,y),b=point(x+w,y+h);c.fillStyle=col;c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);};
 const shape=(pts,col)=>pixelPolygon(c,pts.map(([x,y])=>point(x,y)),col);
 const line=(x,y,a,b,col,w=1)=>pixelLine(c,point(x,y),point(a,b),col,w);
 // One column per azimuth sample keeps the circular feet, courses and band
 // in the same projection while narrowing the tower toward the lamp room.
 const bottomByColumn=new Map();
 for(let y=-199;y<=-43;y++){
  const t=(y+199)/156,r=northLighthouseWallRadius(y);
  for(let x=-r;x<=r;x++){
   const u=x/r,arc=Math.sqrt(Math.max(0,1-u*u)),py=y+Math.round(arc*(11+70*t));
   const course=Math.floor((y+259)/8),row=(y+259)%8;
   const longitude=Math.asin(u)*r,phase=Math.floor(longitude+140+course%2*6);
   const seam=phase%13===0,chip=(Math.floor(phase/13)*7+course*11)%9;
   const light=arc*.68-u*.62;
   const worn=phase%13<4?chip%4:0;
   const band=y>=-138+worn&&y<=-116-(chip===3?3:worn),ramp=band?red:stone;
   let shade=light<-.2?0:light<.29?1:light<.76?2:3;
   if(row===7||seam&&row>1)shade=Math.max(0,shade-1);
   if(row===0&&phase%13>2&&phase%13<9&&chip<4)shade=Math.min(4,shade+1);
   if(chip===2&&row>0&&row<5&&phase%13>8)shade=Math.max(0,shade-1);
   const from=bottomByColumn.get(x)??py;
   block(x,from,1,Math.max(1,py-from+1),ramp[shade]);bottomByColumn.set(x,py);
  }
 }
 const arch=(cx,bottom,width,height,door)=>{
  const r=width/2,cy=bottom-height+r;
  for(let xx=-r-3;xx<=r+3;xx++){
   const rise=rr=>Math.round(Math.sqrt(Math.max(0,rr*rr-xx*xx)));
   const upper=cy-rise(r+3);
   block(cx+xx,upper,1,bottom-upper,xx<0?'#c6ac85':'#817c74');
   if(Math.abs(xx)<r){
    const inner=cy-rise(r-1);
    block(cx+xx,inner,1,bottom-inner,door?(xx%4===0?'#513d3b':xx<0?'#846045':'#70503f'):'#314450');
    if(!door&&xx<0&&xx>-r+1)block(cx+xx,inner+2,1,Math.max(1,bottom-inner-4),'#76919a');
   }
  }
  for(let i=0;i<7;i++){
   const a=Math.PI+i*Math.PI/6;
   line(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cx+Math.cos(a)*(r+3),cy+Math.sin(a)*(r+3),'#776e65');
  }
  if(door){
   for(const y of [bottom-6,bottom-17]){block(cx-r+2,y,width-4,2,'#383d42');block(cx-r+3,y,2,1,'#baa87e');}
   block(cx+3,bottom-12,2,3,'#ecc78a');
  }else{block(cx,cy,1,bottom-cy,'#454e55');block(cx-r+1,cy+3,width-2,1,'#454e55');}
  block(cx-r-4,bottom,width+8,2,'#c5b99c');block(cx-r-3,bottom+2,width+6,2,'#68645f');
 };
 arch(-37,-137,14,23,false);arch(33,-61,14,23,false);arch(-2,34,28,38,true);
 shape([[-15,36],[11,36],[17,39],[14,41],[-18,41],[-19,39]],'#77736d');
 block(-16,39,31,1,'#d3c6a5');
 scaleX=NORTH_LIGHTHOUSE_PROFILE.galleryScaleX;scaleY=1.97;originY=13;
 // Cantilevered gallery with visible iron knees and a rail following its ellipse.
 for(const x of [-24,-16,13,23]){line(x,-100,x*.72,-89,'#504c50',3);line(x,-100,x*.72,-90,'#a28a70');}
 shape([[-30,-108],[-19,-112],[15,-113],[30,-108],[28,-102],[14,-98],[-14,-98],[-29,-102]],'#47454d');
 shape([[-31,-108],[-17,-113],[16,-113],[31,-108],[16,-103],[-16,-103]],'#b2a28b');
 line(-17,-103,15,-103,'#e2caa2',2);
 // Preserve the original lantern housing and dome width above the narrower gallery.
 scaleX=3.55;
 // The lens sits behind panes and brass mullions. Even an unlit lens catches daylight.
 shape([[-18,-143],[14,-144],[20,-139],[19,-111],[9,-107],[-11,-107],[-19,-112]],'#343c49');
 shape([[-15,-140],[-6,-139],[-6,-111],[-15,-113]],'#65838d');
 shape([[-4,-139],[9,-139],[9,-111],[-4,-110]],lit?'#f4bd68':'#97a49a');
 shape([[11,-140],[16,-141],[16,-113],[11,-111]],lit?'#bc9162':'#526979');
 for(let i=0;i<7;i++){
  const y=-135+i*3,w=3+Math.round(5*Math.sin(i*Math.PI/6));
  block(1-w,y,w*2,2,lit?(i===3?'#fff7c5':'#ffd983'):(i===3?'#d3dac0':'#819898'));
 }
 line(-14,-133,-9,-139,'#bdd3bd');line(-13,-128,-8,-134,'#8da7ab');
 for(const x of [-19,-6,10,18]){block(x,-142,2,31,'#4f4b4b');block(x,-141,1,29,'#c4a47c');}
 // Ribbed, oxidized copper dome and a brass wind pennant.
 const cap=[[-25,-142],[-24,-146],[-20,-148],[-17,-155],[-12,-160],[-6,-163],[-2,-168],[2,-168],[5,-164],[13,-160],[19,-153],[22,-147],[26,-145],[26,-142],[12,-138],[-10,-138]];
 shape(cap,copper[1]);shape([[-22,-146],[-15,-155],[-6,-162],[0,-165],[-6,-153],[-9,-143]],copper[3]);
 shape([[-7,-142],[-4,-154],[0,-165],[4,-158],[8,-143]],copper[2]);
 line(0,-165,4,-154,copper[4]);line(4,-154,9,-142,copper[3]);line(-22,-143,-10,-140,'#c6b89b');line(-10,-140,12,-140,'#a29582');
 block(-1,-176,2,11,'#bc9769');shape([[1,-175],[12,-178],[9,-174],[13,-173],[1,-171]],'#b67559');block(-2,-168,5,3,'#e2b777');
 scaleX=NORTH_LIGHTHOUSE_PROFILE.galleryScaleX;
 const posts=[[-30,-108],[-23,-105],[-14,-103],[0,-102],[14,-103],[24,-105],[30,-108]];
 for(const [i,[x,y]] of posts.entries()){
  line(x,y,x,y-9,'#454950',2);block(x-1,y-10,2,2,'#c8ad8a');
  if(i){const [a,b]=posts[i-1];line((a+x)/2,(b+y)/2-1,(a+x)/2,(b+y)/2-9,'#655c59');line(a,b-9,x,y-9,'#675f58',2);line(a,b-10,x,y-10,'#d7bc90');line(a,b-5,x,y-5,'#706d66');}
 }
 return canvas;
}
export function drawNorthernBeacon(ctx,lit,time){
 const key=Boolean(lit);
 if(!rasters.has(key))rasters.set(key,raster(key));
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(rasters.get(key),-148,-348);
 if(lit){
  ctx.translate(3,-235);ctx.rotate(time*.35);const beam=ctx.createLinearGradient(0,0,183,0);
  beam.addColorStop(0,'#ffe6a455');beam.addColorStop(1,'#ffecb000');ctx.fillStyle=beam;
  ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(183,-28);ctx.lineTo(183,28);ctx.lineTo(0,2);ctx.fill();
 }
 ctx.restore();
}
