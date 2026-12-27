import {forestHash} from './forest-landscape.mjs';
import {REED_SHARK_HABITATS} from './reed-shark-data.mjs';

// Three cultivated clearings on the dry ground east of the Homestead.
export const WILD_WHEAT_FIELDS=[
 {id:'north',x:9060,y:6830,w:282,h:184},
 {id:'east',x:9390,y:6890,w:250,h:146},
 {id:'south',x:9050,y:7070,w:320,h:190},
];

function fieldEdge(field,x,y,padX=0,padY=padX){
 const dx=Math.abs(x-field.x)/(field.w/2+padX),dy=Math.abs(y-field.y)/(field.h/2+padY);
 return dx<1&&dy<1?dx**4+dy**4:1;
}

const fields=[...WILD_WHEAT_FIELDS,...REED_SHARK_HABITATS];
export const FIELD_SHARK_WHEAT_HABITATS=Object.freeze(fields.filter(f=>!f.room&&(f.crop??'wheat')==='wheat'));
// Wild lavender grows among ordinary meadow blades, including in the gaps.
const bareBeds=fields.filter(field=>!field.room&&field.crop!=='lavender');
export function bareCropBedAt(x,y){
 return bareBeds.some(field=>fieldEdge(field,x,y)<1);
}
export function wildWheatFieldAt(x,y,padX=0,padY=padX){
 return fields.some(field=>(field.crop??'wheat')==='wheat'&&fieldEdge(field,x,y,padX,padY)<1);
}
export function wildTallCropFieldAt(x,y,padX=0,padY=padX,room=null){
 return fields.some(field=>(field.room||null)===room&&fieldEdge(field,x,y,padX,padY)<1);
}

const cropByDesign=new WeakMap();
const rowSpacing=18,tuftSpacing=54;
const soilTiles=new WeakMap();
const soilRamps=[
 ['#493925','#55412b','#5e4830'],
 ['#60482e','#6c5033','#785a39'],
 ['#755637','#83623e','#8d6c46'],
 ['#8d6a43','#9a774c','#aa8356'],
];

function wheatSoilTile(field){
 const unit=2,canvas=document.createElement('canvas');
 canvas.width=Math.ceil(field.w/unit);canvas.height=Math.ceil(field.h/unit);
 const pen=canvas.getContext('2d'),rowOrigin=(Math.round(field.h/rowSpacing)-1)*rowSpacing/2;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  const wx=field.x-field.w/2+x*unit,wy=field.y-field.h/2+y*unit;
  const edge=fieldEdge(field,wx+1,wy+1),grain=forestHash(wx,wy);
  if(edge>=1||edge>.94&&grain<(edge-.94)*12)continue;
  const bend=Math.sin((wx-field.x)*.046+field.y)*1.5;
  const row=(wy-field.y+rowOrigin+field.h*rowSpacing+bend)%rowSpacing;
  const clump=forestHash(Math.floor(wx/7),Math.floor(wy/5));
  const ramp=row<3?3:row<6||row>=16?2:row<11?1:0;
  const tone=clump*.72+grain*.28;
  pen.fillStyle=soilRamps[ramp][Math.min(2,Math.floor(tone*3))];pen.fillRect(x,y,1,1);
  if(row>=10&&row<15&&grain>.985){pen.fillStyle='#b18c59';pen.fillRect(x,y,1,1);}
 }
 return canvas;
}

export function drawWildWheatSoil(ctx,bounds){
 for(const field of bareBeds){
  if(field.crop==='reedgrass')continue;
  const left=field.x-field.w/2,top=field.y-field.h/2;
  if(left>bounds.right||left+field.w<bounds.left||top>bounds.bottom||top+field.h<bounds.top)continue;
  let tile=soilTiles.get(field);
  if(!tile){tile=wheatSoilTile(field);soilTiles.set(field,tile);}
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,left,top,field.w,field.h);ctx.restore();
 }
}

function plantField(field){
 const tufts=[],rows=Math.round(field.h/rowSpacing),crop=field.crop||'wheat';
 for(let row=0;row<rows;row++){
  const dy=(row-(rows-1)/2)*rowSpacing;
  const width=field.w*(1-(2*dy/field.h)**4)**.25;
  const columns=Math.round(width/tuftSpacing);
  for(let col=0;col<columns;col++){
   const n=row*16+col;
   const size=(crop==='reedgrass'?98:crop==='cavegrass'?139:crop==='lavender'?77:76)+Math.round(forestHash(n,field.y)*10);
   const x=field.x+(col-(columns-1)/2)*tuftSpacing+(row%2?5:-5)+Math.round((forestHash(field.x,n)-.5)*10);
   const rootY=field.y+dy+Math.round((forestHash(n,field.x)-.5)*8);
   tufts.push({
    id:`wild-wheat:${field.id}:${row}:${col}`,kind:'tall_grass',grassVariant:crop,cropField:field.id,cropRoom:field.room||null,
    x,y:rootY-size*.4,rootY,size,procedural:true,_biome:field.room||'house',
    grassShade:.9+forestHash(rootY,x)*.19,tuftSeed:Math.floor(forestHash(x,rootY)*0x7fffffff),
   });
  }
 }
 if(crop==='reedgrass'||crop==='cavegrass')plantGrassBorder(field,tufts);
 if(crop==='lavender')shapeLavender(field,tufts);
 if(field.id==='white-cavern')return fitCavernGrass(tufts);
 return tufts;
}

// Break up the cultivated rows without changing the patrol bounds or tuft IDs.
function shapeLavender(field,tufts){
 for(const p of tufts){
  const u=(p.x-field.x)*2/field.w,v=(p.rootY-field.y)*2/field.h;
  const fringe=Math.min(1,Math.max(0,(Math.hypot(u,v)-.58)*2));
  const wave=Math.sin(u*5+v*2);
  p.x+=Math.round(17*Math.sin(v*4+u*2)+22*(forestHash(p.tuftSeed,1)-.5));
  p.rootY+=Math.round(16*wave+18*(forestHash(p.tuftSeed,2)-.5));
  p.size=Math.round((89-43*fringe)*(.81+.35*forestHash(p.tuftSeed,3)));
  p.y=p.rootY-p.size*.4;
 }
}

// Keep the shark patrol intact. Shorten tufts near the ledge, including
// their wind-blown tips, before either renderer builds its grass buffers.
function fitCavernGrass(tufts){
 return tufts.filter(p=>{
  const {x,rootY}=p;
  // Taper both upper corners under the two stalagmites.
  const north=5418+8*Math.sin(x*.043)+7*Math.cos(x*.078)
   +Math.max(0,Math.abs(x-8800)-115)*.55;
  const west=8614+19*Math.cos((rootY-5460)*.03);
  const east=8994-38*Math.max(0,1-Math.abs(rootY-5440)/90);
  const margin=Math.min((rootY-north)*1.1,(x-west)*1.6,(east-x)*1.6);
  if(margin<22)return false;
  p.size=Math.min(p.size,Math.floor(margin));
  p.y=rootY-p.size*.4;
  return true;
 });
}

function plantGrassBorder(field,tufts){
 const horizontal=field.w/2+54,vertical=field.h/2+43;
 for(let row=0;row<=Math.ceil(vertical*2/15);row++)for(let col=0;col<=Math.ceil(horizontal*2/25);col++){
  const n=row*37+col;
  const x=field.x-horizontal+col*25+(row%2)*11+Math.round((forestHash(n,field.x)-.5)*10);
  const rootY=field.y-vertical+row*15+Math.round((forestHash(n,field.y)-.5)*8);
  if(fieldEdge(field,x,rootY)<.88||fieldEdge(field,x,rootY,54,43)>=1)continue;
  const middle=fieldEdge(field,x,rootY,29,23)<1;
  const size=(middle?54:29)+Math.round(forestHash(n,x)*(middle?15:11));
  tufts.push({id:`wild-grass-border:${field.id}:${row}:${col}`,kind:'tall_grass',grassVariant:field.crop,
   cropField:field.id,cropBorder:middle?'medium':'short',cropRoom:field.room||null,
   x,y:rootY-size*.4,rootY,size,procedural:true,_biome:field.room||'house',
   grassShade:.9+forestHash(rootY,x)*.19,tuftSeed:Math.floor(forestHash(x,rootY)*0x7fffffff)});
 }
}

export function wildWheatProps(design,bounds){
 if(!design.wildLands||design.activeRoom&&design.activeRoom!=='caverns')return [];
 let props=cropByDesign.get(design);
 if(!props){props=fields.flatMap(plantField);cropByDesign.set(design,props);}
 // Supply whole fringe chunks to the grass worker as the camera approaches.
 // Bringing in only the visible roots would invalidate their buffers on pan.
 const lookahead=384;
 return props.filter(p=>p.cropRoom===(design.activeRoom||null)&&p.x>bounds.left-lookahead&&p.x<bounds.right+lookahead&&p.rootY>bounds.top-lookahead&&p.rootY<bounds.bottom+lookahead);
}
