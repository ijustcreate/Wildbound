import {registerMapleYardMushrooms,mapleYardMushroomPicked} from './maple-yard-mushrooms.mjs';
import {drawMushroomPickPrompt} from './wild-plant-harvest.mjs';
import {WILDS_OVERLOOK} from './overlook-maze-layout.mjs';
import {drawCarTireTracks} from './car-tire-tracks.mjs';
import {drawBurningTracks} from './car-time-art.mjs';
import {drawFarm} from './maple-trade-art.mjs';
import {drawMapleTeams} from './maple-horse-team.mjs';
import {sameCarEra} from './car-time.mjs';
import {frontierGround,gasLamp,windmill} from './maple-frontier.mjs';
import {poleBroken} from './maple-court.mjs';
import {roads,trails,drives,pads,walks,trace,courtMeadowAt} from './maple-ground.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {square,crossings,squareProps} from './maple-court-square.mjs';
import {drawMarket} from './maple-court-market.mjs';
import {paintWorkyard} from './brinebell-room-art.mjs';
import {drawHouseCar} from './house-render.mjs';
import {clipCourtMap,mapleVisualNorth} from './final-expedition.mjs';
import {drawPavingTile} from './house-paving.mjs';
import {drawGrassProp} from './tall-grass.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawLandscapeCover} from './forest-art.mjs';
import {paintPixelMeadow} from './pixel-meadow.mjs';
import {courtShadows} from './maple-court-shadows.mjs';
import {paintPole,paintCables} from './maple-power-art.mjs';
import {paintWireBirds} from './wire-sparrows.mjs';
import {forestNoise} from './forest-landscape.mjs';
import {drawCourtCreek,drawNorthRiver} from './maple-court-creek.mjs';
import {drawBellwood} from './maple-bellwood.mjs';
import {woodlandLife} from './maple-wildlife.mjs';
import {grove,paintTree,shadeTree,paintCottage,openCottage,playground,flowerBed} from './maple-court-props.mjs';
import {drawHouseRoof} from './house-roof.mjs';
import {parkChess} from './maple-court.mjs';
import {drawLots,drawWoodlandRim} from './maple-court-gardens.mjs';
import {unit,X,Y,court,homes,trees,poles,play,creekDistance,cottages} from './maple-court.mjs';

const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function disc(c,color,x,y,r,ry=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
}
function stroke(c,path,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
}
function ground(c,extension=false){
 c.save();c.translate(X(0),Y(0));c.scale(unit,unit);
 if(!extension)
 rect(c,'#87ad4e',0,(court.top-Y(0))/unit,245,(court.bottom-court.top)/unit);
 c.lineJoin='round';c.lineCap='round';

 // Use the same hand-shaded flagstones as Brinebell's workyards.
 const stone=document.createElement('canvas');
 stone.width=288;stone.height=220;
 const brush=stone.getContext('2d');
 brush.fillStyle='#8d7654';brush.fillRect(0,0,288,220);
 brush.translate(-2,0);paintWorkyard(brush,'garden',294,235);
 const path=c.createPattern(stone,'repeat');
 path.setTransform(new DOMMatrix().scale(1/unit));
 for(const [width,color] of [[5.85,'#60753e'],[5.48,'#79654f'],[5.14,'#d6ba87'],[4.65,path]])
  for(const line of trails)stroke(c,trace(line),color,width);
 const tiles=document.createElement('canvas');
 tiles.width=tiles.height=256;
 const tilePen=tiles.getContext('2d');
 for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32)drawPavingTile(tilePen,{},x,y);
 const paving=c.createPattern(tiles,'repeat');
 paving.setTransform(new DOMMatrix().scale(1/unit));
 const streetPath=new Path2D();for(const line of roads)streetPath.addPath(trace(line));
 // A single stroke per material produces one continuous curb at junctions.
 for(const [width,tint] of [[23.4,'#71844d'],[23,'#8a8267'],[22.7,paving],[16.4,'#efe0b8'],[16,'#958d80']])stroke(c,streetPath,tint,width);
 c.lineCap='butt';
 // Lay all edging before the pavers so connecting runs have no joint across them.
 for(const [widthExtra,ink] of [[.68,'#666e42'],[.4,'#b49972']]){
  for(const {line,width} of walks)stroke(c,trace(line),ink,width+widthExtra);
  for(const line of drives)stroke(c,trace(line),ink,10+widthExtra);
 }
 for(const {line,width} of walks)stroke(c,trace(line),paving,width);
 // Driveways and parking pads are a distinct, slightly darker stone material.
 // Paint in native world-pixel coordinates, not via a downscaled pattern
 // transform. The texture keeps its joint spacing across the half-res map
 // cache and browsers that rasterize fractional CanvasPattern transforms.
 const driveTiles=document.createElement('canvas');
 driveTiles.width=driveTiles.height=256;
 const drivePen=driveTiles.getContext('2d');
 drivePen.drawImage(tiles,0,0);
 drivePen.fillStyle='#4d5048';
 drivePen.globalAlpha=.24;
 drivePen.fillRect(0,0,256,256);
 const nativePaving=c.createPattern(driveTiles,'repeat')||'#838a74';
 c.save();c.scale(1/unit,1/unit);
 const toNative=new DOMMatrix().scale(unit);
 for(const line of drives){
  const nativePath=new Path2D();nativePath.addPath(trace(line),toNative);
  stroke(c,nativePath,'#838a74',10*unit);
  stroke(c,nativePath,nativePaving,10*unit);
 }
 c.lineCap='round';
 for(const pad of pads){const r=pad.map(v=>v*unit);rect(c,'#838a74',...r);rect(c,nativePaving,...r);}
 c.restore();c.lineCap='round';
 // Removed the oversized former canal approach and its curb stops.
 // Repaint asphalt once, over the approach ends alone. The driveway and
 // walkway pavers cut clean openings in the outer curb; no road texture or
 // edging is allowed to intrude onto the interior of the paved street.
 c.lineCap='round';c.setLineDash([]);
 for(const [width,tint] of [[14.6,'#716f72'],[14,'#393940'],[13,'#484754']])
  stroke(c,streetPath,tint,width);
 c.save();c.beginPath();c.rect(-100,-100,500,600);
 for(const [x,y] of [[23,64],[53,210],[62,321]])c.rect(x-8,y-8,16,16);
 c.clip('evenodd');
 c.lineCap='butt';c.setLineDash([4,3]);stroke(c,streetPath,'#e5e3cd',.55);c.restore();
 c.save();c.clip(new Path2D('M0 -55 H245 V327 H0 Z'));
 c.setLineDash([.09,5]);stroke(c,streetPath,'#36384324',13);c.restore();
 crossings(c);square(c);
 for(const [x,y,w] of play){
  const swing=w>7;
  if(!swing){
   stroke(c,new Path2D('M'+(x-2.9)+' '+y+' h5.8'),path,3.5);
   continue;
  }
  disc(c,'#ba985f',x,y,w*.55+1,swing?5.7:2.6);
  disc(c,'#e3bd7a',x,y,w*.55+.7,swing?5.4:2.3);
 }
 c.restore();
}
function streetSign(c){
 rect(c,'#273535',-4,-82,8,84);
 rect(c,'#a3b3a9',-2,-81,4,81);
 rect(c,'#ecdfb6',-2,-81,1,79);
 rect(c,'#394540',-7,-4,14,6);
 for(const [name,y,dx] of [['Maple Lane',-78,-9],['Imaginary Street',-60,9]]){
  const width=pixelChatTextWidth(name),x=dx-Math.round(width/2);
  rect(c,'#183633',x-7,y-5,width+14,18);
  rect(c,'#e3e3c0',x-6,y-4,width+12,15);
  rect(c,'#14624e',x-5,y-3,width+10,13);
  rect(c,'#328068',x-5,y-3,width+10,2);
  drawPixelChatText(c,name,x,y,'#fffada');
 }
}
function draw(c,item,type,mini,g){
 const [x,y,w]=item;
 if(type==='house')return paintCottage(c,item,g,mini);
 if(type==='tree')return paintTree(c,item,g);

 c.save();c.translate(X(x),Y(y));
 if(type==='sign'&&g.trainTest?.finalGame?.western)gasLamp(c);
 else if(type==='pole'&&g.trainTest?.finalGame?.western&&!poleBroken(g,poles.indexOf(item))){
  if(x===42)windmill(c,g.time);else gasLamp(c);
 }
 else if(type==='sign')streetSign(c);
 else if(type==='pole')paintPole(c,g,poles.indexOf(item));
 else if(type==='play')playground(c,x,w*unit,g);
 else if(type==='flowers')flowerBed(c,w,x,g);
 c.restore();
}
// Pixel spans are recomputed from their pole anchors, including the drop at midspan.
function wires(c,g,bounds,frame){
 paintCables(c,g,bounds);
 paintWireBirds(c,g,bounds,frame);
}
let pavement,grassAt;
const mapLayers=new Map();
const cover=[],plants=[];
function drawCourtPlant(c,p,g){if(mapleYardMushroomPicked(g,p))return;drawForestAsset(c,p,g.time,g);if(p.mapleYardMushroom)drawMushroomPickPrompt(c,g,p);}
function meadow(c,bounds,g){
 const visible=p=>p.x>=bounds.left-24&&p.x<=bounds.right+24&&p.y>=bounds.top-24&&p.y<=bounds.bottom+24;
 drawLandscapeCover(c,{forestLandscape:{cover,seed:533},bloom:3,time:g.time,weather:g.weather},visible);
 for(const p of plants){
  if(!visible(p))continue;
  if(p.kind==='short_grass')drawGrassProp(c,p,g.time,'forest',g);
  else drawCourtPlant(c,p,g);
 }
}

let prairie;
function drawTerrain(c,western){
 if(!pavement){
  pavement=document.createElement('canvas');
  pavement.width=(court.right-court.left)/2;pavement.height=(court.bottom-court.top)/2;
  const pen=pavement.getContext('2d');
  pen.scale(.5,.5);pen.translate(-court.left,-court.top);
  ground(pen);
  const im=pen.getImageData(0,0,pavement.width,pavement.height),pixels=im.data;
  const lawn=new Uint8Array(im.width*im.height);
  // Rasterize stock house/porch footprints once, with a short root
  // clearance. This masks only outdoor vegetation, not the lawn color
  // under a closed roof or intentionally furnished potted plants.
  // Use a temporary sentinel in the existing lawn mask, not another full raster.
  for(const b of cottages){
   const regions=[{x:b.left,y:b.top,w:b.right-b.left,h:b.front-b.top},b.porch].filter(Boolean);
   for(const f of regions){
    const x0=Math.max(0,Math.floor((f.x-10-court.left)/2)),x1=Math.min(im.width,Math.ceil((f.x+f.w+10-court.left)/2));
    const y0=Math.max(0,Math.floor((f.y-10-court.top)/2)),y1=Math.min(im.height,Math.ceil((f.y+f.h+10-court.top)/2));
    for(let v=y0;v<y1;v++)lawn.fill(2,v*im.width+x0,v*im.width+x1);
   }
  }
  let seed=533;
  // Use the original lawn fill as an exclusion mask for the native meadow.
  for(let y=0;y<im.height;y+=4)for(let x=0;x<im.width;x+=4){
   const broad=forestNoise(x/117.5,y/117.5,533),detail=forestNoise(x/22.5,y/22.5,556);
   const tone=.75*broad+.25*detail;
   for(let v=y;v<Math.min(y+4,im.height);v++)for(let u=x;u<Math.min(x+4,im.width);u++){
    const i=4*(v*im.width+u);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grass=pixels[i]===135&&pixels[i+1]===173&&pixels[i+2]===78;
    const sand=pixels[i]===227&&pixels[i+1]===189&&pixels[i+2]===122;
    const noise=((seed>>>28)-7)*.55+(pixels[i]===72?(tone-.5)*18:0);
    const fleck=(seed&63)===0?-12:(seed&63)===1?10:0;
    const grain=sand?(detail-.5)*14+fleck:0;
    const inside=lawn[i/4]===2;lawn[i/4]=0;
    if(grass){lawn[i/4]=inside?0:1;pixels[i]=82;pixels[i+1]=115;pixels[i+2]=54;}
    else for(let k=0;k<3;k++)pixels[i+k]+=grain+noise;
    if(!grass||inside)continue;
    if((seed>>>23)<=8&&court.left+u*2>X(130)&&court.top+v*2>Y(155)&&
       creekDistance(court.left+u*2,court.top+v*2)<unit*7+8)continue;
    if((seed>>>23)<(detail>.57?6:2)){
     const wx=court.left+u*2,wy=court.top+v*2;
     cover.push({x:wx,y:wy,kind:seed%23===0?'fern':seed%17===0?'flower':'grass',seed});
    }
    // Cluster brush on the same noise field as the lawn and keep a clear verge.
    if((seed>>>23)===8&&u>9&&u<im.width-10&&v>9&&v<im.height-10&&
       pixels[i+4*9]===135&&pixels[i+4*im.width*9]===135){
     // Both the meadow and its sun shadows use this same cached plant list.
     if(!courtMeadowAt(court.left+u*2,court.top+v*2))continue;
     const kind=seed%9===0?'forest_woodland_daisy':tone<.42&&seed%6===1?'forest_round_shrub_dwarf':
      seed%41===0?'forest_porcini_pair':seed%7===0?'forest_meadow_tuft':'short_grass';
     plants.push({x:court.left+u*2,y:court.top+v*2,rootY:court.top+v*2,kind,size:kind==='short_grass'?30:42,tuftSeed:seed});
    }

   }
  }
  registerMapleYardMushrooms(plants);
  pen.putImageData(im,0,0);
  const allowed=(_,x,y)=>{
   const u=Math.floor((x-court.left)/2),v=Math.floor((y-court.top)/2);
   return u>=0&&u<im.width&&lawn[v*im.width+u];
  };
  // Reuse the walk/drive exclusion mask when the larger flowers fan out.
  grassAt=(x,y,r)=>allowed(null,x,y)&&allowed(null,x-r,y)&&allowed(null,x+r,y)&&
   allowed(null,x,y-r*.6)&&allowed(null,x,y+r*.6);
  pen.save();pen.beginPath();pen.rect(court.left,court.top,im.width*2,im.height*2);pen.clip();
  for(let y=court.top;y<court.bottom;y+=256)for(let x=court.left;x<court.right;x+=256)
   pen.drawImage(paintPixelMeadow({seed:42},x,y,allowed),x,y,256,256);
  pen.restore();
 }
 c.save();c.imageSmoothingEnabled=false;
 rect(c,western?'#a17d40':'#385f49',court.left-4000,court.top-4000,12000,14000);
 if(western) prairie??=frontierGround(pavement,grassAt,cover);
 c.drawImage(western?prairie:pavement,court.left,court.top,pavement.width*2,pavement.height*2);
 c.restore();
}
const flowers=[[18,305,68],[39,305,65],[21,294,73],[38,292,81],[72,99,49],[82,101,54],[70,114,62],[87,116,71],[117,114,58],[120,126,64],[139,129,71],[84,110,88],[106,147,84],[48,88,78],[121,94,66],[117,168,54],[91,157,62],[66,181,74],[152,147,70],[203,233,64],[190,280,60],[143,313,56],[233,262,78],[184,304,66],[196,115,62],[224,173,58],[216,56,62]];
function drawParkChess(c,objects){
 const {x,y,chairs}=parkChess;
 disc(c,'#35422766',x+2,y+3,34,10);
 for(const chair of chairs)objects.push({depth:chair.y-33,courtPaint:pen=>{
  const plank=(color,u,v,w,h)=>rect(pen,color,chair.x+u,y+v,w,h);
  for(const leg of [-6,4])plank('#493028',leg,-5,3,11);
  plank('#3a2726',-8,-11,16,9);
  plank('#ae6840',-7,-10,14,6);
  plank('#dc9856',-7,-5,14,1);
  const back=chair.side<0?-9:6;
  plank('#442c28',back,-22,4,25);
  plank('#c48148',back+1,-21,2,19);
  plank('#edb86d',back,-22,4,1);
 }});
 objects.push({depth:y+8,courtPaint:pen=>{
  const block=(color,u,v,w,h)=>rect(pen,color,x+u,y+v,w,h);
  for(const leg of [-11,8]){
   block('#39262a',leg,-8,4,15);
   block('#965038',leg+1,-7,2,13);
  }
  block('#38252a',-14,-25,28,22);
  block('#9c5434',-13,-24,26,20);
  block('#d18a4c',-13,-24,26,17);
  block('#f1b86a',-13,-8,26,1);
  block('#5a3128',-9,-25,18,18);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)
   block((i+j)%2?'#f3d89c':'#53353a',i*2-8,j*2-24,2,2);
  for(const [u,v,h] of [[-7,-13,4],[-5,-19,3],[6,-17,4],[4,-11,3]]){
   block('#38242b',u-1,v-h,3,h+1);
   block(u<0?'#fff1c1':'#211c2b',u-1,v-h,3,2);
   block(u<0?'#ebc988':'#493747',u,v-h+2,1,h-2);
  }
 }});
}
function streetVehicle(c,v,g){
 if(sameCarEra(g,null,v))drawHouseCar(c,v,g);
}
export function drawCourt(c,bounds,objects,mini=false,g={time:0,players:[]},animator,blades,dynamicCastShadows=false){
 const western=g.trainTest?.finalGame?.western;
 drawTerrain(c,western);
 if(!mini){
  if(!western&&!blades?.(grassAt))meadow(c,bounds,g);
  else if(!western)for(const plant of plants)if(plant.kind!=='short_grass'&&plant.x>bounds.left-40&&plant.x<bounds.right+40&&plant.y>bounds.top-40&&plant.y<bounds.bottom+40)drawCourtPlant(c,plant,g);
  for(const v of g.trainTest?.finalGame?.courtCars||[])if(sameCarEra(g,null,v))objects.push({depth:v.y,courtPaint:pen=>streetVehicle(pen,v,g)});
 }
 if(!mini)drawWoodlandRim(c,bounds,g,objects,ground);
 drawCourtCreek(c,bounds,g,mini,objects);drawNorthRiver(c,bounds,g,mini);
 drawLots(c,bounds,g,objects,mini);
 drawFarm(c,g,objects,bounds);
 if(western)drawMapleTeams(c,g,objects,bounds);
 if(!mini){drawCarTireTracks(c,g,q=>q.x>=bounds.left-32&&q.x<=bounds.right+32&&q.y>=bounds.top-32&&q.y<=bounds.bottom+32);drawBurningTracks(c,g);}
 squareProps(c,bounds,g,objects,grassAt);
 drawParkChess(c,objects);
 drawMarket(bounds,g,objects,mini,animator);
 drawBellwood(g,bounds,objects,mini);
 if(!mini)woodlandLife(g,bounds,objects);
 for(const [type,list] of [['house',homes],['tree',trees],['play',play],['pole',poles],['sign',[[12,53],[42,199],[51,310]]],['flowers',flowers]]){
  if(mini&&(type==='pole'||type==='sign'))continue;
  for(const item of list){
   const [x,y,w,h]=item,depth=Y(y)+(type==='house'?h*unit/2:0);
   if(western&&type==='tree'&&Math.hypot(X(x)-X(117),Y(y)-Y(280))<125)continue;
   if(!mini&&(X(x)<bounds.left-410||X(x)>bounds.right+410||depth<bounds.top-170||depth>bounds.bottom+1100))continue;
   if(type==='flowers'&&western)continue;
   if(type==='flowers'&&!grassAt(X(x),Y(y),w*.44))continue;
   if(type==='play'&&w>7)objects.push({depth:depth+21,courtPaint:pen=>{
    pen.save();pen.translate(X(x),Y(y));playground(pen,x,w*unit,g,true);pen.restore();
   }});
   if(type==='house'&&!mini&&openCottage(c,item,g,objects))continue;
   if(type==='tree'&&!mini)shadeTree(c,item,g);
   if(type==='sign')disc(c,'#24361755',X(x)+2,depth,10,4);
   // Swing frames/seats and Maple grove trees already cast true projected shadows.
   // Keep their legacy blobs only in the Simple style and static map preview.
   else if(type!=='pole'&&!(dynamicCastShadows&&!mini&&(type==='tree'||type==='play'&&w>7)))disc(c,'#24361755',X(x)+4,depth+2,type==='tree'?62:type==='house'?w*unit*.49:type==='play'?w*unit*.42:w*.46,type==='play'?6:15);
   objects.push({depth,courtPaint:pen=>{pen.save();draw(pen,item,type,mini,g);pen.restore();}});
  }
 }
 if(!mini&&!western)objects.push({depth:Infinity,courtPaint:pen=>wires(pen,g,bounds,animator?.lighting)});
}
// Public terrain only: no objects, hidden landmarks, loot, cars or markers.
function paintCourtFogTerrain(western){
 const layer=document.createElement('canvas');layer.width=384;
 layer.height=Math.ceil(layer.width*(court.bottom-court.top)/(court.right-court.left));
 const pen=layer.getContext('2d');
 pen.scale(layer.width/(court.right-court.left),layer.height/(court.bottom-court.top));pen.translate(-court.left,-court.top);
 const g={time:0,players:[],trainTest:{design:{wildLands:false,activeRoom:null},finalGame:{western}}};
 drawTerrain(pen,western);drawCourtCreek(pen,court,g,true);drawNorthRiver(pen,court,g,true);
 pen.setTransform(1,0,0,1,0,0);
 const pixels=pen.getImageData(0,0,layer.width,layer.height),d=pixels.data;
 for(let i=0;i<d.length;i+=4){
  const gray=49+(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)*.46;
  d[i]=gray;d[i+1]=gray+3;d[i+2]=gray+5;
 }
 pen.putImageData(pixels,0,0);return layer;
}
function paintCourtHedgeMap(c,firstRowOnly=false){
 const southern=WILDS_OVERLOOK.southOpening.y;
 for(const p of WILDS_OVERLOOK.parts){
  if(p.entranceGap||p.y+p.h<court.top||p.y>court.bottom||firstRowOnly&&(p.y+p.h<southern-12||p.y>southern+22))continue;
  c.fillStyle=firstRowOnly?'#49634d':'#415c35';c.fillRect(p.x,p.y,p.w,p.h);
  c.fillStyle=firstRowOnly?'#657964':'#77924a';c.fillRect(p.x+2,p.y+2,Math.max(1,p.w-4),Math.max(1,Math.min(5,p.h-4)));
 }
}
function hasCourtDiscovery(cells){for(const key in cells)if(cells[key])return true;return false;}
export function paintCourtMap(c,g,left,top,width,height){
 const western=!!g.trainTest?.finalGame?.western;
 let mapLayer=mapLayers.get(western);
 if(!mapLayer||mapLayer.house!==g.house){
  const layer=document.createElement('canvas'),objects=[];
  layer.width=735;layer.height=Math.ceil(735*(court.bottom-court.top)/(court.right-court.left));
  const pen=layer.getContext('2d');
  pen.scale(layer.width/(court.right-court.left),layer.height/(court.bottom-court.top));pen.translate(-court.left,-court.top);
  drawCourt(pen,court,objects,true,{time:0,players:[],trainTest:{design:{wildLands:false,activeRoom:null},finalGame:{western}}});
  objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(pen));
  paintCourtHedgeMap(pen);
  if(g.house)drawHouseRoof(pen,{house:g.house,players:[]},undefined,false);
  mapLayer={house:g.house,layer,fogLayer:paintCourtFogTerrain(western)};
  mapLayers.set(western,mapLayer);
 }
 c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
 c.translate(left,top);c.scale(width/(court.right-court.left),height/(court.bottom-court.top));c.translate(-court.left,-court.top);
 c.drawImage(mapLayer.fogLayer,court.left,court.top,court.right-court.left,court.bottom-court.top);
 const visualNorth=mapleVisualNorth(g.trainTest);
 if(visualNorth>court.top){c.fillStyle='#262d36';c.fillRect(court.left,court.top,court.right-court.left,visualNorth-court.top);}
 paintCourtHedgeMap(c,true);
 // Empty clip behavior differs across limited native Canvas implementations.
 // Skip the rich layer outright when no outside ground or house is known.
 if(g.house?.floors?.length||hasCourtDiscovery(g.trainTest.finalGame.courtCells)){
  c.save();clipCourtMap(c,g);
  c.drawImage(mapLayer.layer,court.left,court.top,court.right-court.left,court.bottom-court.top);
  if(!c.radarCapture)for(const v of g.trainTest.finalGame.courtCars||[])streetVehicle(c,v,g);
  c.restore();
 }
 if(!c.radarCapture)for(const p of g.players)if(!p.room&&!p.spectator){
  const r=Math.max(33,4*(court.right-court.left)/width);
  disc(c,'#203040',p.x,p.y,r);disc(c,p.color||'#ffcf49',p.x,p.y,r*.68);
 }
 c.restore();
}

export function shadeCourt(c,bounds,g){
 courtShadows(c,bounds,g,grove,flowers,plants,grassAt);
}
