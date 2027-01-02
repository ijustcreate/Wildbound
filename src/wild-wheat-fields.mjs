import {forestHash} from './forest-landscape.mjs';
import {REED_SHARK_HABITATS} from './reed-shark-data.mjs';
import {brinebellPlacementClear,brinebellBlocked} from './brinebell-layout.mjs';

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

const cropByDesign=new WeakMap(),surfaceCropsByDesign=new WeakMap();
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

// The two Croft drifts are manually surveyed from Felix's outline against
// the actual sheep fence, gate, shoreline and atlas tile registration. They're
// ornamental lavender, not cultivated beds: never clear existing scenery,
// alter habitat/barriers, or introduce the older reed-shark encounter.
export const CROFT_LAVENDER_OUTLINES=Object.freeze([
 {id:'croft-lavender-meadow',pen:false,points:[[15145,-5702],[15179,-5720],[15206,-5729],[15275,-5727],[15334,-5725],[15372,-5707],[15404,-5689],[15456,-5677],[15512,-5677],[15530,-5686],[15546,-5716],[15564,-5754],[15586,-5779],[15609,-5779],[15631,-5761],[15645,-5738],[15645,-5711],[15636,-5677],[15625,-5639],[15627,-5614],[15645,-5589],[15661,-5540],[15668,-5504],[15674,-5456],[15672,-5391],[15683,-5360],[15670,-5321],[15654,-5290],[15629,-5272],[15595,-5256],[15575,-5240],[15557,-5238],[15539,-5254],[15517,-5287],[15490,-5301],[15458,-5310],[15404,-5312],[15381,-5326],[15370,-5353],[15363,-5387],[15368,-5429],[15357,-5452],[15332,-5470],[15287,-5477],[15233,-5493],[15188,-5504],[15170,-5522],[15147,-5560],[15131,-5601],[15129,-5641],[15133,-5673]]},
 {id:'croft-lavender-pasture',pen:true,points:[[15359,-5245],[15381,-5256],[15408,-5256],[15431,-5245],[15453,-5227],[15471,-5204],[15476,-5179],[15478,-5152],[15469,-5123],[15456,-5116],[15440,-5125],[15426,-5148],[15417,-5170],[15393,-5182],[15372,-5195],[15359,-5213],[15352,-5229]]}
].map(f=>Object.freeze({...f,points:Object.freeze(f.points.map(q=>Object.freeze(q))),left:Math.min(...f.points.map(q=>q[0])),right:Math.max(...f.points.map(q=>q[0])),top:Math.min(...f.points.map(q=>q[1])),bottom:Math.max(...f.points.map(q=>q[1]))})));
export function croftLavenderSignedDistance(f,x,y){
 let inside=false,nearest=Infinity;
 for(let i=0,j=f.points.length-1;i<f.points.length;j=i++){
  const [ax,ay]=f.points[j],[bx,by]=f.points[i],dx=bx-ax,dy=by-ay;
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  nearest=Math.min(nearest,(x-ax-u*dx)**2+(y-ay-u*dy)**2);
 }
 return (inside?1:-1)*Math.sqrt(nearest);
}
function lavenderDriftNoise(x,y,scale,seed){
 const qx=x/scale,qy=y/scale,ix=Math.floor(qx),iy=Math.floor(qy),px=qx-ix,py=qy-iy,sx=px*px*(3-2*px),sy=py*py*(3-2*py);
 const lerp=(a,b,u)=>a+(b-a)*u;
 return lerp(lerp(forestHash(ix+seed,iy),forestHash(ix+seed+1,iy),sx),lerp(forestHash(ix+seed,iy+1),forestHash(ix+seed+1,iy+1),sx),sy);
}
// Roots and the conservative wind-swept blossom envelope stay within the
// hand-drawn boundary; only the player's temporary trampling can fold stems
// sideways. This works equally for the native fallback and existing shader.
export function croftLavenderFits(f,x,y,size){
 for(const [u,v] of [[0,0],[-.64,0],[.64,0],[-.57,-.27],[.57,-.27],[-.38,-.56],[.38,-.56],[0,-.74],[-.42,.15],[.42,.15]]){
  if(croftLavenderSignedDistance(f,x+u*size,y+v*size)<2)return false;
 }
 return true;
}
function plantCroftLavender(design){
 const result=[];
 for(const f of CROFT_LAVENDER_OUTLINES){
  const rowStep=f.pen?19:25,colStep=f.pen?25:36;
  for(let row=0;f.top+row*rowStep<f.bottom+rowStep;row++)for(let col=0;f.left+col*colStep<f.right+colStep;col++){
   const n=row*71+col,x=Math.round(f.left+col*colStep+(row%2?colStep*.48:0)+(forestHash(n,731)-.5)*colStep*(f.pen?.48:.86));
   const rootY=Math.round(f.top+row*rowStep+(forestHash(n,183)-.5)*rowStep*(f.pen?.62:.92));
   const edge=croftLavenderSignedDistance(f,x,rootY);if(edge<7)continue;
   const taper=Math.max(0,Math.min(1,edge/(f.pen?40:77))),density=lavenderDriftNoise(x,rootY,118,712);
   // Broad thick and thin waves with short, open fringes. No per-frame noise.
   if(forestHash(n,295)>Math.min(.95,(f.pen?.43:.38)+.46*taper+.22*density))continue;
   const tall=lavenderDriftNoise(x,rootY,139,77),small=lavenderDriftNoise(x,rootY,61,185);
   let size=Math.round((f.pen?61:96)*(f.pen?.70+.27*tall+.12*small:.58+.44*tall+.14*small)*(.39+.61*taper));
   while(size>=22&&!croftLavenderFits(f,x,rootY,size))size-=3;
   if(size<22||!brinebellPlacementClear(x,rootY,Math.min(14,size*.18),design)||brinebellBlocked(design,x,rootY,8))continue;
   result.push({id:'wild-wheat:'+f.id+':'+row+':'+col,kind:'tall_grass',grassVariant:'lavender',cropField:f.id,cropRoom:null,
    x,y:rootY-size*.4,rootY,size,procedural:true,_biome:'house',grassShade:.9+.18*small,tuftSeed:Math.floor(forestHash(x,rootY)*0x7fffffff)});
  }
 }
 return result;
}

export function wildWheatProps(design,bounds){
 if(!design.wildLands||design.activeRoom&&design.activeRoom!=='caverns')return [];
 let props=cropByDesign.get(design);
 if(!props){props=fields.flatMap(plantField);cropByDesign.set(design,props);}
 if(!design.activeRoom){
  // The mutable design can first be viewed inside the cavern. Survey and
  // check the Croft only once it is actually a surface design.
  if(!surfaceCropsByDesign.has(design))surfaceCropsByDesign.set(design,[...props,...plantCroftLavender(design)]);
  props=surfaceCropsByDesign.get(design);
 }
 // Supply whole fringe chunks to the grass worker as the camera approaches.
 // Bringing in only the visible roots would invalidate their buffers on pan.
 const lookahead=384;
 return props.filter(p=>p.cropRoom===(design.activeRoom||null)&&p.x>bounds.left-lookahead&&p.x<bounds.right+lookahead&&p.rootY>bounds.top-lookahead&&p.rootY<bounds.bottom+lookahead);
}
