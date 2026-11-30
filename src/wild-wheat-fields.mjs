import {forestHash} from './forest-landscape.mjs';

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

export function wildWheatFieldAt(x,y,padX=0,padY=padX){
 return WILD_WHEAT_FIELDS.some(field=>fieldEdge(field,x,y,padX,padY)<1);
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
 for(const field of WILD_WHEAT_FIELDS){
  const left=field.x-field.w/2,top=field.y-field.h/2;
  if(left>bounds.right||left+field.w<bounds.left||top>bounds.bottom||top+field.h<bounds.top)continue;
  let tile=soilTiles.get(field);
  if(!tile){tile=wheatSoilTile(field);soilTiles.set(field,tile);}
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,left,top,field.w,field.h);ctx.restore();
 }
}

function plantField(field){
 const tufts=[],rows=Math.round(field.h/rowSpacing);
 for(let row=0;row<rows;row++){
  const dy=(row-(rows-1)/2)*rowSpacing;
  const width=field.w*(1-(2*dy/field.h)**4)**.25;
  const columns=Math.round(width/tuftSpacing);
  for(let col=0;col<columns;col++){
   const n=row*16+col;
   const size=76+Math.round(forestHash(n,field.y)*10);
   const x=field.x+(col-(columns-1)/2)*tuftSpacing+(row%2?5:-5)+Math.round((forestHash(field.x,n)-.5)*10);
   const rootY=field.y+dy+Math.round((forestHash(n,field.x)-.5)*8);
   tufts.push({
    id:`wild-wheat:${field.id}:${row}:${col}`,kind:'tall_grass',grassVariant:'wheat',
    x,y:rootY-size*.4,rootY,size,procedural:true,_biome:'house',
    grassShade:.9+forestHash(rootY,x)*.19,tuftSeed:Math.floor(forestHash(x,rootY)*0x7fffffff),
   });
  }
 }
 return tufts;
}

export function wildWheatProps(design,bounds){
 if(!design.wildLands||design.activeRoom)return [];
 let props=cropByDesign.get(design);
 if(!props){props=WILD_WHEAT_FIELDS.flatMap(plantField);cropByDesign.set(design,props);}
 // Supply whole fringe chunks to the grass worker as the camera approaches.
 // Bringing in only the visible roots would invalidate their buffers on pan.
 const lookahead=384;
 return props.filter(p=>p.x>bounds.left-lookahead&&p.x<bounds.right+lookahead&&p.rootY>bounds.top-lookahead&&p.rootY<bounds.bottom+lookahead);
}
