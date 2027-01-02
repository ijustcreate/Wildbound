// Native Alpine Spark spatial vocabulary. Coordinates are world feet anchors.
// Terrain samples on a four-pixel grid, collision and wading use same sample.
import {huntWallSegments,huntWallSegmentHP,HUNT_WALL_MAX_HP,huntHouseDamaged} from "./felix-arcade-survivor-building-collision.mjs";
export const HUNT_WORLD_WIDTH=2240,HUNT_WORLD_HEIGHT=1408;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y,s=0)=>((Math.imul(x+357,0x45d9f3b)^Math.imul(y+83,0x119de1f3)^Math.imul(s+31,0x27d4eb2d))>>>0);
export function huntClimate(x,y){
 const edge=1120+52*Math.sin(y*.009)+31*Math.sin(y*.021);
 const line=704+40*Math.sin(x*.008)+24*Math.cos(x*.019);
 return x<edge?(y<line?'forest':'marsh'):(y<line?'snow':'desert');
}
const neighboringClimate=(a,b)=>huntClimate(a+22*Math.sin(b*.048)+13*Math.cos(a*.081),b+23*Math.cos(a*.037)+13*Math.sin(b*.069));
export function huntGroundFlowerAllowed(x,y){
 // Use the same 4px ground color sample and snowy seam rule as the terrain.
 const a=Math.floor(x/4)*4+2,b=Math.floor(y/4)*4+2;
 return huntWater(a,b)==='land'&&huntClimate(a,b)!=='snow'&&neighboringClimate(a,b)!=='snow';
}
export function huntDecorTile(x,y,k,variant,regionId){
 const climate=huntClimate(x,y);
 if(k===7&&climate==='snow')return 'ice_crystal';
 if(regionId==='frost')return k===6?'snow_pine':k===7?'fern':'moss_stones';
 if(regionId==='marsh')return k===6?'tree':k===7?'fern':'bush';
 return k===5?'gravestone':k===6?(variant%2===0?'pine':'tree'):(variant%2===0?'fern':'bush');
}
export function huntWater(x,y){
 x=Math.floor(x/4)*4+2;y=Math.floor(y/4)*4+2;
 // Irregular continuous crescent lake. Grass fingers and a sand/pebble bank
 // precede translucent shallows; deepest region is narrow enough to cross.
 const q=Math.hypot((x-560)/208,(y-926)/134)+.07*Math.sin(x*.13)+.065*Math.cos(y*.11);
 return q<.60?'deep':q<1?'shallow':q<1.14?'shore':'land';
}
export function huntLegacyBuildings(layout){
 const shift=(layout.id%7-3)*3;
 return [
  {id:'woods-lodge',x:420+shift,y:180,w:48,h:35,style:'forest'},
  {id:'woods-mill',x:115,y:350+shift,w:54,h:37,style:'forest'},
  {id:'woods-cabin',x:630,y:585+shift,w:44,h:32,style:'forest'},
  {id:'snow-lodge',x:970+shift,y:255,w:56,h:37,style:'snow'},
  {id:'sand-outpost',x:995+shift,y:455,w:52,h:36,style:'desert'},
 ];
}
export function huntBuildings(layout){return huntLegacyBuildings(layout).map(b=>({...b,x:2*b.x+b.w/2,y:2*b.y+b.h/2,style:b.id==='woods-mill'?'marsh':b.id==='woods-cabin'?'desert':b.style}));}
export const huntInside=(b,x,y)=>x>b.x+3&&x<b.x+b.w-3&&y>b.y+3&&y<b.y+b.h-2;
export {huntWallSolid as huntSolid,huntBuildingRoute as huntDoorRoute} from './felix-arcade-survivor-building-collision.mjs';
export const HUNT_LOCAL_POOLS=Object.freeze({forest:[0,2,5,6,7,10],marsh:[0,1,2,4,5,10],snow:[0,3,4,6,7,11],desert:[0,1,3,8,9,11],shallow:[0,2,4],deep:[0,2,4]});
export function huntLocalTypes(x,y,wave,max=11){
 const water=huntWater(x,y),pool=HUNT_LOCAL_POOLS[water]||HUNT_LOCAL_POOLS[huntClimate(x,y)];
 return pool.filter(i=>i<=Math.min(max,wave-1));
}
const ramp={
 forest:['#344d38','#3a563d','#405c40','#2b4534'],
 marsh:['#37564e','#3e6052','#4c6a55','#2c4844'],
 desert:['#8d784f','#988458','#a59265','#7e6b4c'],
 snow:['#8299a4','#94aab0','#a0b4b8','#718b99'],
};
const road={forest:'#817352',marsh:'#80745a',desert:'#b4a079',snow:'#a9afb0'};
const mixColor=(a,b,t)=>{const p=parseInt(a.slice(1),16),q=parseInt(b.slice(1),16),mix=k=>Math.round(((p>>k)&255)*(1-t)+((q>>k)&255)*t);return '#'+((1<<24)+(mix(16)<<16)+(mix(8)<<8)+mix(0)).toString(16).slice(1);};
const roadShade={forest:'#73694d',marsh:'#6e6953',desert:'#a99771',snow:'#969fa3'};
export function paintHuntGround(c,x,y,xx,yy,pathAt,seed){
 for(let j=0;j<16;j+=4)for(let i=0;i<16;i+=4){
  const a=x+i+2,b=y+j+2,h=hash(a>>2,b>>2,seed),cl=huntClimate(a,b),w=huntWater(a,b),path=pathAt(a,b);
  // Broad patches come from a smooth field; no random plaid/checkerboard.
  const field=Math.sin(a*.032)+Math.cos(b*.043)+.65*Math.sin((a+b)*.024);
  const tone=field<-.75?3:field<0?0:field<1.1?1:2;
  let color=ramp[cl][tone];
  // Irregular mixed soil/snow/grass clusters at biome margins, rather than
  // exposing a perfectly sharp climate-classification seam in the artwork.
  const neighbor=neighboringClimate(a,b);
  if(neighbor!==cl)color=mixColor(color,ramp[neighbor][tone],.35+(h%4)*.1);
  const ground=color;
  if(path)color=field<-.55?roadShade[cl]:road[cl];
  if(w==='shore'){const bank=Math.sin(a*.07+b*.039)+.65*Math.cos(b*.093-a*.029)+.35*Math.sin(a*.17+b*.11);color=bank<-.55?'#837c61':bank<.45?'#928669':'#a19372';}
  if(w==='shallow')color=field<0?'#467c7b':'#518984';
  if(w==='deep')color=field<0?'#31566a':'#355e70';
  c.fillStyle=color;c.fillRect(xx+i,yy+j,4,4);
  if(w==='land'&&(path||pathAt(a-3,b)||pathAt(a+3,b)||pathAt(a,b-3)||pathAt(a,b+3))){
   for(let py=0;py<4;py++)for(let px=0;px<4;px++){
    const u=x+i+px,v=y+j+py,inside=pathAt(u,v);
    const edge=inside&&(!pathAt(u-2,v)||!pathAt(u+2,v)||!pathAt(u,v-2)||!pathAt(u,v+2));
    const organic=edge&&hash(u,v,seed)%5===0;
    c.fillStyle=inside&&!organic?(field<-.55?roadShade[cl]:road[cl]):ground;c.fillRect(xx+i+px,yy+j+py,1,1);
   }
  }
  if(w==='deep'||w==='shallow'){
   if(h%21===0){c.fillStyle=w==='deep'?'#4d8290':'#96b9a1';c.fillRect(xx+i,yy+j+2,4,1);}
  }else if(w==='shore'){
   if(h%19===0){c.fillStyle=field<0?'#b1a07e':'#716e55';c.fillRect(xx+i+1,yy+j+2,2,1);}
  }else if(path){
   if(h%12===0){c.fillStyle=cl==='snow'?'#c0b6a3':'#a29770';c.fillRect(xx+i+1,yy+j+1,2,1);}
  }else if(h%7===0){
   c.fillStyle=cl==='forest'?'#526c45':cl==='marsh'?'#668269':cl==='snow'?'#b9c8c7':'#c1a778';
   c.fillRect(xx+i+1,yy+j,2,1);if(cl==='forest'||cl==='marsh')c.fillRect(xx+i+2,yy+j+1,1,2);
  }
 }
}
function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
const materials={
 forest:{wall:'#786145',shade:'#51473a',trim:'#b39365',roof:'#304c46',roofLight:'#506a59',roofDark:'#253a36',floor:'#8c7953'},
 marsh:{wall:'#7a7160',shade:'#514f43',trim:'#b6a47b',roof:'#3b5b54',roofLight:'#597468',roofDark:'#253e3c',floor:'#887e5c'},
 snow:{wall:'#756950',shade:'#514d46',trim:'#ad9976',roof:'#778c99',roofLight:'#bac9cc',roofDark:'#516875',floor:'#8d795d'},
 desert:{wall:'#a18a5d',shade:'#7a6247',trim:'#cbb17a',roof:'#875848',roofLight:'#b37b57',roofDark:'#5e473c',floor:'#b49a70'},
};
export function paintHuntHouseBase(c,b,cx,cy){
 const x=Math.round(b.x-cx),y=Math.round(b.y-cy),{w,h}=b,m=materials[b.style];
 fill(c,'#263038',x-3,y+2,w+9,h+5);
 fill(c,m.floor,x+2,y+2,w-4,h-3);
 for(let j=3;j<h-3;j+=5){fill(c,m.shade,x+4,y+j,w-8,1);for(let k=7+(j%10);k<w-6;k+=13)fill(c,m.shade,x+k,y+j,1,5);}
 // furniture is drawn at the margins; generous clear doorway and interior.
 fill(c,m.shade,x+7,y+7,11,7);fill(c,m.trim,x+7,y+5,11,3);
 fill(c,m.shade,x+w-13,y+7,6,15);fill(c,'#c1ac81',x+w-12,y+8,4,8);
 fill(c,'#2e403c',x+w/2-8,y+12,16,10);fill(c,'#8c986d',x+w/2-7,y+13,14,1);
 fill(c,'#8c986d',x+w/2-7,y+20,14,1);
}
// Once a house takes a hit, a cutaway exposes the actual structural slabs.
// The floor remains, but destroyed slabs leave a true doorway-sized break.
// Fragments are painted only at the jambs, never across the walkable center.
function paintDamagedHuntHouse(c,b,cx,cy,m,part){
 for(const seg of huntWallSegments(b)){
  const front=seg.side.startsWith('south');
  if(part==='rear'&&front||part==='front'&&!front)continue;
  const hp=huntWallSegmentHP(b,seg),x=Math.round(seg.l-cx),y=Math.round(seg.t-cy),w=seg.r-seg.l,h=seg.b-seg.t;
  if(hp<=0){
   if(seg.horizontal){fill(c,m.floor,x+3,y,Math.max(1,w-6),3);fill(c,m.trim,x+3,y+2,Math.max(1,w-6),1);for(const [q,d] of [[x+1,0],[x+w-3,1]]){fill(c,m.shade,q,y+d,3,2);fill(c,m.trim,q,y+d-1,2,1);}}
   else{fill(c,m.floor,x-1,y+3,5,Math.max(1,h-6));fill(c,m.trim,x,y+3,1,Math.max(1,h-6));for(const [q,d] of [[y+1,0],[y+h-3,1]]){fill(c,m.shade,x+d,q,2,3);fill(c,m.trim,x+d-1,q,1,2);}}
   continue;
  }
  if(seg.side==='north'){fill(c,m.shade,x,y-7,w,10);fill(c,m.wall,x,y-5,w,6);fill(c,m.trim,x,y-7,w,2);}
  else if(seg.horizontal){fill(c,m.shade,x,y,w,4);fill(c,m.wall,x,y,w,2);fill(c,m.trim,x,y-1,w,1);}
  else{fill(c,m.shade,x,y,4,h);fill(c,m.wall,x+1,y,2,h);fill(c,m.trim,x+1,y,1,h);}
  if(hp>=HUNT_WALL_MAX_HP)continue;
  // Pixel cracks deepen and fork as health falls, on the actual impacted slab.
  const frac=1-hp/HUNT_WALL_MAX_HP,k=frac>.62?5:frac>.25?4:3;
  if(seg.horizontal){const a=x+Math.floor(w*.47),v=seg.side==='north'?y-6:y;for(let i=0;i<k;i++)fill(c,'#302d2b',a+(i%3===0?0:i%3===1?1:-1),v+i,1,1);if(frac>.45){fill(c,'#302d2b',a-2,v+2,3,1);fill(c,m.trim,a+1,v+1,1,2);}}
  else{const a=y+Math.floor(h*.48);for(let i=0;i<Math.min(4,k);i++)fill(c,'#302d2b',x+i,a+(i%2?1:0),1,1);if(frac>.45){fill(c,'#302d2b',x+1,a-2,1,3);fill(c,m.trim,x+2,a+1,1,2);}}
 }
}
// Cutaway walls are two depth subjects rather than a single front-edge
// sprite. Back and both side walls sit behind any actor standing inside;
// the front wall remains a foreground subject, including damaged slabs.
export function huntHouseDepthSubjects(b,player){
 const cutaway=huntInside(b,player.x,player.y)||huntHouseDamaged(b);
 return cutaway?[{house:b,y:b.y+3,cutaway,part:'rear'},{house:b,y:b.y+b.h,cutaway,part:'front'}]:
  [{house:b,y:b.y+b.h,cutaway:false,part:'all'}];
}
export function paintHuntHouseTop(c,b,cx,cy,cutaway,part='all'){
 const x=Math.round(b.x-cx),y=Math.round(b.y-cy),{w,h}=b,m=materials[b.style],dx=x+w/2;
 if(huntHouseDamaged(b)){paintDamagedHuntHouse(c,b,cx,cy,m,part);return;}
 // Ground footprint exactly follows collisions (three-pixel walls); walls stand
 // eight native pixels tall, with front facade and lit door under eave.
 if(part!=='front'){
  fill(c,m.shade,x,y-7,w,10);fill(c,m.trim,x,y-7,w,2);
  fill(c,m.shade,x,y-3,4,h+3);fill(c,m.wall,x+1,y-2,2,h);
  fill(c,m.shade,x+w-4,y-3,4,h+3);fill(c,m.wall,x+w-3,y-2,2,h);
 }
 if(part==='rear')return;
 if(cutaway){
  fill(c,m.shade,x,y+h-3,w/2-7,4);fill(c,m.shade,dx+7,y+h-3,w/2-7,4);
  fill(c,m.trim,x,y+h-4,w/2-7,1);fill(c,m.trim,dx+7,y+h-4,w/2-7,1);
  fill(c,m.trim,dx-8,y+h-3,1,5);fill(c,m.trim,dx+7,y+h-3,1,5);
  return;
 }
 fill(c,m.wall,x+2,y+h-11,w-4,11);
 fill(c,m.shade,x+1,y+h-2,w-2,3);
 fill(c,'#202c30',dx-7,y+h-12,14,13);fill(c,m.trim,dx-8,y+h-13,16,2);
 fill(c,m.trim,dx-8,y+h-11,2,11);fill(c,m.trim,dx+6,y+h-11,2,11);
 for(const wx of [x+8,x+w-16]){
  fill(c,m.shade,wx-1,y+h-10,10,8);fill(c,'#d2b67d',wx,y+h-9,8,6);fill(c,m.shade,wx+3,y+h-9,1,6);fill(c,m.shade,wx,y+h-6,8,1);
 }
 // Low isometric pitched roof: visible back pitch, ridge, broad front
 // pitch, broken shingle seams, shadow under overhanging eaves.
 for(let j=0;j<9;j++){const inset=Math.floor((8-j)*.65);fill(c,m.roofDark,x-3+inset,y-13+j,w+6-2*inset,1);}
 fill(c,m.roofLight,x+2,y-10,w-4,2);
 fill(c,m.roof,x-3,y-8,w+6,h-4);
 for(let j=0;j<h-4;j+=5){fill(c,m.roofDark,x-3,y-8+j,w+6,1);for(let k=1+(j%10);k<w+3;k+=10){fill(c,m.roofDark,x-3+k,y-7+j,1,3);fill(c,m.roofLight,x-2+k,y-7+j,4,1);}}
 fill(c,m.roofDark,x-4,y+h-12,w+8,3);fill(c,m.roofLight,x-3,y+h-12,w+6,1);
 fill(c,m.shade,x+w-13,y-16,7,12);fill(c,m.wall,x+w-12,y-16,4,11);fill(c,m.trim,x+w-14,y-17,9,2);fill(c,'#293331',x+w-12,y-18,5,1);
 if(b.style==='snow'){fill(c,'#d0d8d3',x+3,y-11,w-7,3);for(let i=0;i<w-8;i+=7)fill(c,'#b6c9c8',x+2+i,y-8,4,2);}
}
export function paintHuntWaterActor(c,x,y,deep,frame,draw){
 if(deep){
  c.save();c.beginPath();c.rect(Math.round(x)-24,Math.round(y)-27,48,25);c.clip();draw(y+3);c.restore();
 }else draw(y);
 const yy=Math.round(y)-(deep?2:1),xx=Math.round(x),r=deep?9:5,a=frame%2;
 fill(c,deep?'#466e80':'#558d86',xx-r,yy,r*2,3);
 fill(c,'#96c6be',xx-r-a,yy,r-2,1);fill(c,'#96c6be',xx+3+a,yy,Math.max(2,r-3),1);
 fill(c,'#6facab',xx-r+1+a,yy+3,r*2-2-a,1);
}
