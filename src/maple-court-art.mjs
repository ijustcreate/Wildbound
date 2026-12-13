import {clipCourtMap} from './final-expedition.mjs';
import {drawPavingTile} from './house-paving.mjs';
import {drawGrassProp} from './tall-grass.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawLandscapeCover,grassColors} from './forest-art.mjs';
import {forestNoise} from './forest-landscape.mjs';
import {drawGardenBed} from './diagon-mage-garden.mjs';
import {paintTree,shadeTree,paintCottage,parkedCar,playground,flowerBed} from './maple-court-props.mjs';
import {drawHouseRoof} from './house-roof.mjs';
import {unit,X,Y,court,homes,trees,creek,bridge,poles,cars,play} from './maple-court.mjs';

const roads=['M23 -80 V64 C23 150 48 170 53 210 Q62 238 62 350','M-20 64 H122 C160 64 175 87 175 130 C175 185 143 210 97 210 H-20','M-20 321 H62'];
const trails=['M43 92 L100 126 L137 89','M53 177 Q90 157 100 126 L135 166 L149 173','M100 126 L103 79','M146 212 Q173 242 139 265 Q110 292 139 334','M250 189 Q236 210 209 219 Q191 228 195 248 C199 275 149 278 191 332','M89 307 L145 297 H183'];
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function disc(c,color,x,y,r,ry=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
}
function stroke(c,path,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
}
function ground(c){
 c.save();c.translate(X(0),Y(0));c.scale(unit,unit);
 rect(c,'#385f49',-500,-500,1250,1400);
 rect(c,'#87ad4e',0,(court.top-Y(0))/unit,245,(court.bottom-court.top)/unit);
 c.lineJoin='round';c.lineCap='round';
 const river=new Path2D();creek.forEach(([x,y])=>river.lineTo(x,y));
 for(const [w,tint] of [[18,'#659452'],[15,'#d6c48c'],[14,'#5fc2bf'],[11,'#3987aa'],[7,'#3379a1']])stroke(c,river,tint,w);
 for(const path of trails){
  const p=new Path2D(path);stroke(c,p,'#af9e66',5);stroke(c,p,'#e3bd7a',4.5);
 }
 disc(c,'#f5dfaa',100,126,13);disc(c,'#729d4e',100,126,9);
 disc(c,'#567c38',100,126,7);
 const [bx,by,bw,bh]=bridge;
 // Break up the bank with clusters of mossy stones and reeds.
 for(let i=1;i<creek.length;i++){
  const [x,y]=creek[i-1],[u,v]=creek[i],a=Math.atan2(v-y,u-x);
  for(let j=0;j<18;j++){
   const f=j/18,s=(j%2?1:-1)*(7.2+.68*Math.cos(i*j));
   const px=x+(u-x)*f+Math.sin(a)*s,py=y+(v-y)*f-Math.cos(a)*s;
   if(Math.abs(py-by)<6)continue;
   rect(c,'#466543',px-1,py,2,1);
   rect(c,j%3?'#82a145':'#a99a77',px-.8,py-.45,1.6,1);
   rect(c,'#d0c987',px-.6,py-.55,.8,.3);
   for(let k=0;k<4;k++)rect(c,k%2?'#577739':'#b3c755',px+k*.3,py-.9+.25*Math.sin(j*k),.15,.8);
  }
 }
 rect(c,'#5e4335',bx-bw/2,by-bh/2,bw,bh);
 for(let i=0;i<bw;i++)rect(c,i%2?'#b77a4b':'#c28854',bx-bw/2+i,by-bh/2+.5,.91,bh-1);
 const tiles=document.createElement('canvas');
 tiles.width=tiles.height=256;
 const tilePen=tiles.getContext('2d');
 for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32)drawPavingTile(tilePen,{},x,y);
 const paving=c.createPattern(tiles,'repeat');
 paving.setTransform(new DOMMatrix().scale(1/unit));
 for(const [x,y,w,h] of homes){
  const a=x>180&&y>80?175:x===20?49:x===13?44:x===97?77:x===128?146:x;
  const b=y<45?64:y<180?y+18:210;
  stroke(c,new Path2D(`M${x} ${y+h/2} v6 H${a} V${b}`),paving,9);
 }
 for(const path of ['M181 52 L163 78','M197 70 H175','M195 126 H176','M194 157 H176','M138 249 L148 214']){
  stroke(c,new Path2D(path),paving,8);
 }
 rect(c,paving,111,39,10,25);rect(c,paving,139,38,4,26);
 const road=roads.map(d=>new Path2D(d));
 for(const [w,tint] of [[24,'#719658'],[23,'#dcc9a2'],[22.7,'#ead5ad'],[16.4,'#fff0c6'],[16,'#aaa899'],[14,'#424855'],[13,'#454151']])
  for(const p of road){
   if(w===22.7){c.setLineDash([3.8,.2]);c.lineCap='butt';}
   stroke(c,p,tint,w);
   c.setLineDash([]);c.lineCap='round';
  }
 c.lineCap='butt';c.setLineDash([4,3]);for(const p of road)stroke(c,p,'#e5e3cd',.55);c.setLineDash([]);
 {
  for(const d of roads){
   const p=new Path2D(d);
   c.save();c.clip(new Path2D('M0 -55 H245 V327 H0 Z'));
   c.setLineDash([.09,5]);stroke(c,p,'#36384324',13);c.restore();
  }
  for(let k=0;k<160;k++){
   const [x,y]=creek[k%creek.length];
   if(Math.abs(y+Math.sin(k*8)*6-by)<bh/2)continue;
   rect(c,'#9cd9ce77',x+Math.sin(k*3)*4,y+Math.sin(k*8)*6,.45+(k%9)*.14,.13);
  }
  for(const y of [by-4.5,by+4]){
   rect(c,'#412f29',bx-bw/2,y,bw,.6);rect(c,'#ffcb7d',bx-bw/2,y,bw,.15);
   for(let j=0;j<6;j++){
    const x=bx-bw/2+j*5;
    rect(c,'#442c25',x,y-1.6,1.3,2.6);rect(c,'#915534',x+.14,y-1.4,.92,2);
    rect(c,'#efbc74',x,y-1.7,1.3,.54);
   }
  }
  for(let j=0;j<26;j++){
   const a=bx-bw/2+j;
   for(const sign of [-1,1])rect(c,'#594337',a+.32,by+sign*3.4,.22,.22);
   rect(c,'#784d3044',a+.13,by-3.2+(j%5)*.3,.13,3.8);
  }
 }
 for(const [x,y] of play)disc(c,'#d8b372',x,y,10,7);
 c.restore();
}
function draw(c,item,type,mini,g){
 const [x,y,w]=item;
 if(type==='house')return paintCottage(c,item,g,mini);
 if(type==='tree')return paintTree(c,item,g);
 if(type==='car')return parkedCar(c,item,g);
 c.save();c.translate(X(x),Y(y));
 if(type==='pole'){
  rect(c,'#49302a',-8,-147,16,151);rect(c,'#93603b',-5,-146,9,145);
  rect(c,'#d49b5e',-5,-141,3,128);rect(c,'#553729',-36,-140,72,10);
  rect(c,'#d69e58',-34,-139,68,4);
  for(const dx of [-25,25]){
   rect(c,'#29333c',dx-5,-151,10,13);rect(c,'#a6c9bb',dx-3,-150,6,4);
  }
  for(let i=0;i<3;i++)rect(c,'#413337',-8,-102+i*10,16,4);
  rect(c,'#3d4243',7,-118,21,35);rect(c,'#9ba497',8,-115,17,29);
  rect(c,'#e6dbad',10,-114,4,23);
 }else if(type==='play')playground(c,x,w*unit,g.time);
 else if(type==='flowers')flowerBed(c,w,x,g);
 c.restore();
}
// Pixel spans are recomputed from their pole anchors, including the drop at midspan.
function wires(c,g,bounds){
 c.save();
 for(let i=1;i<poles.length;i++){
  const [a,b]=poles[i-1],[x,y]=poles[i],length=Math.hypot(x-a,y-b)*unit,sag=Math.min(74,length*.075);
  if(Math.max(X(a),X(x))+30<bounds.left||Math.min(X(a),X(x))-30>bounds.right||
     Math.max(Y(b),Y(y))-70<bounds.top||Math.min(Y(b),Y(y))-150>bounds.bottom)continue;
  const alpha=c.globalAlpha;
  for(let j=0;j<=length;j+=1){
   const t=j/length,px=Math.round(X(a+t*(x-a))/2)*2,py=Math.round((Y(b+t*(y-b))-147+4*sag*t*(1-t))/2)*2;
   c.globalAlpha=alpha*(g.players.some(p=>Math.abs(px-p.x)<54&&py>p.y-54&&py<p.y+5)?.16:.78);
   for(const dx of [-25,25])rect(c,'#292534',px+dx,py,2,2);
  }
  c.globalAlpha=alpha;
 }
 c.restore();
}
let pavement,mapLayer;
const cover=[],plants=[],turf=grassColors.map(color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)));
function meadow(c,bounds,g){
 const visible=p=>p.x>=bounds.left-24&&p.x<=bounds.right+24&&p.y>=bounds.top-24&&p.y<=bounds.bottom+24;
 drawLandscapeCover(c,{forestLandscape:{cover,seed:533},bloom:3,time:g.time,weather:g.weather},visible);
 for(const p of plants){
  if(!visible(p))continue;
  if(p.kind==='short_grass')drawGrassProp(c,p,g.time,'forest',g);
  else drawForestAsset(c,p,g.time,g);
 }
 for(let i=1;i<creek.length;i++){
  const [a,b]=creek[i-1],[x,y]=creek[i],angle=Math.atan2(y-b,x-a);
  for(let j=0;j<16;j++){
   const t=j/16,offset=4*Math.sin(i*7+j*5),px=a+t*(x-a),py=b+t*(y-b);
   if(Math.abs(py-bridge[1])<8||!visible({x:X(px),y:Y(py)}))continue;
   const wave=g.time*2+i+j*6.6;
   rect(c,'#a6f1db88',Math.round(X(px+offset*Math.sin(angle))+4*Math.sin(wave)),Math.round(Y(py-offset*Math.cos(angle))),10+Math.round(6*Math.cos(wave)),2);
   if(j%3===0){
    const side=j%2?7:-7;
    drawGardenBed(c,{x:X(px+side*Math.sin(angle)),y:Y(py-side*Math.cos(angle)),kind:'reed',seed:i*17+j},g);
   }
  }
 }
}

function drawTerrain(c){
 if(!pavement){
  pavement=document.createElement('canvas');
  pavement.width=(court.right-court.left)/2;pavement.height=(court.bottom-court.top)/2;
  const pen=pavement.getContext('2d');
  pen.scale(.5,.5);pen.translate(-court.left,-court.top);
  ground(pen);
  const im=pen.getImageData(0,0,pavement.width,pavement.height),pixels=im.data;
  let seed=533;
  // Sample the forest palette in clusters, leaving all paved surfaces and banks intact.
  for(let y=0;y<im.height;y+=4)for(let x=0;x<im.width;x+=4){
   const tone=.71*forestNoise(x/112,y/112,533)+.29*forestNoise(x/23,y/23,556);
   const color=turf[Math.min(5,Math.floor(tone*5+1))];
   for(let v=y;v<Math.min(y+4,im.height);v++)for(let u=x;u<Math.min(x+4,im.width);u++){
    const i=4*(v*im.width+u);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grass=pixels[i]===135&&pixels[i+1]===173&&pixels[i+2]===78;
    const noise=(seed>>>28)-7;
    for(let k=0;k<3;k++)pixels[i+k]=(grass?color[k]:pixels[i+k])+noise;
    if(!grass)continue;
    if((seed>>>23)<3){
     const wx=court.left+u*2,wy=court.top+v*2;
     cover.push({x:wx,y:wy,kind:seed%23===0?'fern':seed%17===0?'flower':'grass',seed});
    }
    // Cluster brush on the same noise field as the lawn and keep a clear verge.
    if((seed>>>23)===4&&u>9&&u<im.width-10&&v>9&&v<im.height-10&&
       pixels[i+4*9]===135&&pixels[i+4*im.width*9]===135){
     const kind=seed%13===0?'forest_woodland_daisy':tone<.42&&seed%6===1?'forest_round_shrub_dwarf':
      seed%41===0?'forest_porcini_pair':seed%7===0?'forest_meadow_tuft':'short_grass';
     plants.push({x:court.left+u*2,y:court.top+v*2,rootY:court.top+v*2,kind,size:kind==='short_grass'?30:42,tuftSeed:seed});
    }
    if((seed>>>24)<10&&u>2){
     for(let k=0;k<3;k++)pixels[i+k]=color[k]+(seed&256?15:-13);
    }
   }
  }
  pen.putImageData(im,0,0);
 }
 c.save();c.imageSmoothingEnabled=false;
 rect(c,'#385f49',court.left-4000,court.top-4000,12000,14000);
 c.drawImage(pavement,court.left,court.top,pavement.width*2,pavement.height*2);
 c.restore();
}
const flowers=[[100,126,192],[48,88,78],[121,94,66],[117,161,54],[79,152,62],[60,173,74],[152,147,70],[201,214,64],[176,276,60],[143,313,56],[233,262,78],[184,304,66],[194,115,62],[224,176,58],[75,47,66],[84,47,62],[52,47,64],[208,52,62]];
export function drawCourt(c,bounds,objects,mini=false,g={time:0,players:[]}){
 drawTerrain(c);
 if(!mini)meadow(c,bounds,g);
 for(const [type,list] of [['house',homes],['tree',trees],['car',cars],['play',play],['pole',poles],['flowers',flowers]]){
  if(mini&&type==='pole')continue;
  for(const item of list){
   const [x,y,w,h]=item,depth=Y(y)+(type==='house'?h*unit/2:0);
   if(!mini&&(X(x)<bounds.left-410||X(x)>bounds.right+410||depth<bounds.top-90||depth>bounds.bottom+1100))continue;
   if(type==='tree'&&!mini)shadeTree(c,item,g);
   if(type!=='pole')disc(c,'#24361755',X(x)+4,depth+2,type==='tree'?62:type==='house'?w*unit*.49:54,15);
   objects.push({depth,courtPaint:pen=>{pen.save();draw(pen,item,type,mini,g);pen.restore();}});
  }
 }
 if(!mini)objects.push({depth:Infinity,courtPaint:pen=>wires(pen,g,bounds)});
}
export function paintCourtMap(c,g,left,top,width,height){
 if(!mapLayer||mapLayer.house!==g.house){
  const layer=document.createElement('canvas'),objects=[];
  layer.width=735;layer.height=Math.ceil(735*(court.bottom-court.top)/(court.right-court.left));
  const pen=layer.getContext('2d');
  pen.scale(layer.width/(court.right-court.left),layer.height/(court.bottom-court.top));pen.translate(-court.left,-court.top);
  drawCourt(pen,court,objects,true,{time:0,players:[]});
  objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(pen));
  if(g.house)drawHouseRoof(pen,{house:g.house,players:[]},undefined,false);
  mapLayer={house:g.house,layer};
 }
 c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
 c.translate(left,top);c.scale(width/(court.right-court.left),height/(court.bottom-court.top));c.translate(-court.left,-court.top);
 c.save();clipCourtMap(c,g);
 c.drawImage(mapLayer.layer,court.left,court.top,court.right-court.left,court.bottom-court.top);
 c.restore();
 for(const p of g.players)if(!p.room&&!p.spectator){
  const r=Math.max(33,4*(court.right-court.left)/width);
  disc(c,'#203040',p.x,p.y,r);disc(c,p.color||'#ffcf49',p.x,p.y,r*.68);
 }
 c.restore();
}
