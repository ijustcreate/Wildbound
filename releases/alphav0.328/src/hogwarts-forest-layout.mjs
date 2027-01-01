// The Forbidden Forest occupies the existing dry eastern shoulder of Castle
// Island, clear of the train, coast and castle. All authored locations use
// absolute world units, so saved players and world routes remain untouched.
export const HOGWARTS_FOREST=Object.freeze({id:'forbidden-forest',name:'Forbidden Forest',kind:'landmark',x:5020,y:-5980,approach:{x:4585,y:-6190}});
export const FOREST_BOUNDARY=Object.freeze([[4520,-6310],[4680,-6495],[4990,-6550],[5320,-6515],[5520,-6390],[5720,-6130],[5880,-5830],[5960,-5540],[5730,-5400],[5430,-5380],[5150,-5440],[4850,-5460],[4560,-5680],[4500,-5940]]);
export const FOREST_BOUNDS=Object.freeze({left:4430,top:-6610,right:6010,bottom:-5320});
export const FOREST_PLACES=Object.freeze([
 {id:'forest-waystone',name:'The Lantern Waystone',kind:'landmark',x:4740,y:-6060,r:105,approach:{x:4790,y:-6100}},
 {id:'forest-graves',name:'The Forgotten Graves',kind:'landmark',x:5240,y:-6290,r:122,approach:{x:5210,y:-6190}},
 {id:'forest-silkwood',name:'Silkwood Nest',kind:'landmark',x:5600,y:-5840,r:136,approach:{x:5500,y:-5900}},
 {id:'forest-frost-hollow',name:'The Cold Hollow',kind:'landmark',x:5250,y:-5585,r:115,approach:{x:5225,y:-5660}},
]);
const [waystone,graves,silkwood,hollow]=FOREST_PLACES;
// The continuous guide-lantern route is the quiet route between school
// entrances. Small trail spurs branch AWAY from it to guarded landmarks.
export const FOREST_TRAILS=Object.freeze([
 {main:true,width:54,points:[[3816,-6388],[3940,-6380],[4160,-6325],[4380,-6250],[4585,-6190],[4670,-6230],[4800,-6215],[4920,-6150],[5050,-6080],[5190,-6035],[5350,-6030],[5370,-5965],[5380,-5870],[5320,-5790],[5250,-5770],[5140,-5785],[4995,-5805],[4800,-5660],[4590,-5600],[4540,-5500],[4505,-5390],[4490,-5260],[4370,-5180],[4150,-5150],[3940,-5170],[3780,-5060],[3570,-4955],[3426,-4988]]},
 {main:false,width:34,points:[[4800,-6215],[4785,-6160],[4795,-6125],[4790,-6100]]},
 {main:false,width:36,points:[[5190,-6035],[5200,-6115],[5210,-6190]]},
 {main:false,width:34,points:[[5370,-5965],[5470,-5950],[5500,-5900]]},
 {main:false,width:32,points:[[5250,-5770],[5230,-5690],[5225,-5660]]},
]);
const segments=FOREST_TRAILS.flatMap(({width,points,main})=>points.slice(1).map((p,i)=>({a:points[i],b:p,width,main})));
const mainSegments=segments.filter(s=>s.main);
const distance=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
export function forestIntersects(b,pad=0){const f=FOREST_BOUNDS;return b.left<f.right+pad&&b.right>f.left-pad&&b.top<f.bottom+pad&&b.bottom>f.top-pad;}
export function forestMargin(x,y){
 if(x<FOREST_BOUNDS.left-180||x>FOREST_BOUNDS.right+180||y<FOREST_BOUNDS.top-180||y>FOREST_BOUNDS.bottom+180)return -999;
 let inside=false,min=Infinity;
 for(let i=0;i<FOREST_BOUNDARY.length;i++){
  const a=FOREST_BOUNDARY[i],b=FOREST_BOUNDARY[(i+1)%FOREST_BOUNDARY.length];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  min=Math.min(min,distance(x,y,a,b));
 }
 return (inside?min:-min)+12*Math.sin(x*.037+y*.031)+6*Math.sin(y*.074-x*.043);
}
export const forestAt=(x,y,pad=0)=>forestMargin(x,y)>=-pad;
export function forestTrailDistance(x,y){
 if(x<3380||x>6000||y<-6620||y>-4820)return Infinity;
 return Math.min(...segments.map(s=>distance(x,y,s.a,s.b)-s.width/2));
}
export const forestTrailAt=(x,y,pad=0)=>forestTrailDistance(x,y)<pad;
export function forestMainTrailDistance(x,y){
 if(x<3380||x>6000||y<-6620||y>-4820)return Infinity;
 return Math.min(...mainSegments.map(s=>distance(x,y,s.a,s.b)-s.width/2));
}
export const forestMainTrailAt=(x,y,pad=0)=>forestMainTrailDistance(x,y)<pad;
export const forestClearing=(x,y,pad=0)=>FOREST_PLACES.some(s=>Math.hypot(x-s.x,y-s.y)<s.r+pad);
export const forestWebGrove=(x,y)=>Math.hypot(x-silkwood.x,y-silkwood.y)<270;
const hash=(x,y)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export const forestHash=hash;
export function forestMistDensity(x,y){const d=forestMargin(x,y);if(d<-90)return 0;
 const inside=Math.max(0,Math.min(1,(d+90)/105)),edge=Math.exp(-(((d-42)/126)**2));return inside*(.46+.94*edge);
}
export const forestClearsNative=(p)=>forestAt(p.x,p.rootY??p.y,42)||forestTrailAt(p.x,p.rootY??p.y,p.kind.includes('tree')?42:10);
// Root anchors, not uniformly spaced visual crowns. Dense uneven stands
// leave wide landings and side exploration loops; the ancient silk trees
// use the normal native tree collision/occlusion/shadows.
export function forestAuthoredProps(groundOk,withFixtures=true){
 const props=[],trees=[];
 const addTree=(x,y,size,seed,ancient=false)=>{
  if(!groundOk(x,y)||forestTrailAt(x,y,43)||forestClearing(x,y,13)||trees.some(p=>Math.hypot(p.x-x,p.rootY-y)<60))return;
  const web=forestWebGrove(x,y),type=web||hash(seed,5)>.47?'oak':'pine';
  const p={id:'forbidden-forest:tree:'+Math.round(x)+':'+Math.round(y),kind:'tree',x:Math.round(x),y:Math.round(y-size*.35),rootY:Math.round(y),size,seed,
   _biome:'forest',nativeSource:'forest',procedural:true,treeType:type,treeVariant:ancient&&type==='oak'?'two-tier':'standard',
   season:'summer',realmPalette:'forbiddenForest',hangingMoss:ancient||hash(seed,7)>.72,destructible:!(web||ancient),forestAncient:ancient||web,forestSilk:web};
  trees.push(p);props.push(p);
 };
 // The webbed grove's oldest trunks are specific authored anchors.
 for(const [x,y,size] of [[5454,-5910,174],[5738,-5885,182],[5760,-5735,162],[5550,-5670,165],[5470,-5800,171],[5700,-6020,165],[4890,-6370,157],[5290,-6475,158],[5070,-5505,144]])addTree(x,y,size,Math.round(x*31+y),true);
 for(let y=FOREST_BOUNDS.top+35;y<FOREST_BOUNDS.bottom;y+=88)for(let x=FOREST_BOUNDS.left+25;x<FOREST_BOUNDS.right;x+=86){
  const a=hash(x,y),b=hash(y,x+97),px=x+(a-.5)*64,py=y+(b-.5)*68;
  if(forestMargin(px,py)<15)continue;
  const base=forestWebGrove(px,py)?127:105,size=Math.round(base+hash(x+2,y)*51);addTree(px,py,size,Math.round(x*97+y),false);
 }
 for(let y=FOREST_BOUNDS.top+26;y<FOREST_BOUNDS.bottom;y+=53)for(let x=FOREST_BOUNDS.left+20;x<FOREST_BOUNDS.right;x+=54){
  const a=hash(x,y+87),b=hash(y,x+2),px=Math.round(x+(a-.5)*38),py=Math.round(y+(b-.5)*38);
  if(a<.38||forestMargin(px,py)<8||forestTrailAt(px,py,12)||forestClearing(px,py,5)||!groundOk(px,py)||trees.some(p=>Math.hypot(px-p.x,py-p.rootY)<32))continue;
  const kind=b>.73?'bush':'fern',size=kind==='bush'?27+Math.round(a*24):21+Math.round(b*20);
  props.push({id:'forbidden-forest:understory:'+px+':'+py,kind,x:px,y:py,rootY:py,size,procedural:true,seed:Math.round(x*311+y),_biome:'forest',nativeSource:'forest',destructible:false});
 }
 if(!withFixtures)return props;
 const fixture=(id,kind,x,y,width,depth,size=44,extra={})=>props.push({id:'forbidden-forest:'+id,kind:'forest_ruin',forestFixture:kind,x,y,rootY:y,width,depth,size,seed:Math.round(x+y),procedural:true,destructible:false,_biome:'forest',nativeSource:'forest',...extra});
 fixture('waystone','waystone',4740,-6116,27,17,70);
 for(const [i,[x,y]] of [[4590,-6250],[4730,-6265],[4890,-6200],[5040,-6030],[5190,-6085],[5315,-6090],[5405,-5940],[5430,-5840],[5330,-5740],[5150,-5730],[4990,-5855],[4800,-5710],[4640,-5640],[4795,-6130],[5210,-6185],[5500,-5895],[5240,-5685]].entries()){
  let best=null;
  const samples=[];for(let dy=-60;dy<=60;dy+=5)for(let dx=-60;dx<=60;dx+=5)samples.push([dx,dy,Math.hypot(dx,dy)]);
  samples.sort((a,b)=>a[2]-b[2]);
  for(const [dx,dy] of samples){
   const px=x+dx,py=y+dy,d=forestTrailDistance(px,py);
   if(d<15||d>42||trees.some(p=>Math.hypot(px-p.x,py-p.rootY)<25)||props.some(p=>p.forestFixture&&Math.hypot(px-p.x,py-p.y)<22)||!groundOk(px,py))continue;
   best={x:px,y:py};break;
  }
  if(best)fixture('guide-lantern:'+i,'lantern',best.x,best.y,9,7,48);
 }
 for(const p of FOREST_GRAVE_POINTS)fixture('grave:'+p.id.split(':').at(-1),'grave',p.x,p.y,23,12,44,{variant:p.variant});
 fixture('broken-gate-l','broken-gate',5140,-6225,18,13,52);fixture('broken-gate-r','broken-gate',5170,-6190,18,13,44);
 fixture('cold-shrine','cold-shrine',5265,-5648,35,20,72);
 for(const [i,[x,y]] of [[5520,-5865],[5680,-5875],[5590,-5742]].entries())fixture('silk-cocoon:'+i,'cocoon',x,y,12,10,45);
 return props;
}
export const FOREST_GRAVE_POINTS=Object.freeze([[-75,-47],[-18,-61],[58,-46],[-69,58],[37,70]].map(([dx,dy],i)=>({id:'forbidden-forest:grave:'+i,kind:'gravestone',x:graves.x+dx,y:graves.y+dy,rootY:graves.y+dy,variant:i%4,moss:.7})));
// Fixed native encounters re-use standard defeat/hibernate clocks and web
// behavior. Clearings are home landmarks, not instant fight triggers.
export const FOREST_ENCOUNTERS=Object.freeze([
 {id:'waystone',center:waystone,when:'dusk',notice:'The Lantern Waystone stirs. Something remembers the path.',members:[{kind:'ghost',at:[4700,-6030]},{kind:'ghost',at:[4810,-6040]},{kind:'ghost',at:[4730,-5980]}]},
 {id:'grave-rise',center:graves,when:'night',notice:'The Forgotten Graves creak. The dead are rising.',members:[{kind:'skeleton',at:[5170,-6320],rise:true},{kind:'skeleton_unarmed',at:[5295,-6335],rise:true},{kind:'zombie',at:[5310,-6220],rise:true},{kind:'zombie',at:[5170,-6250],rise:true},{kind:'skeleton_unarmed',at:[5240,-6380],rise:true}]},
 {id:'silkwood',center:silkwood,when:'all',notice:'Threads shiver overhead. The Silkwood spiders descend.',members:[{kind:'spider',at:[5668,-5900]},{kind:'baby_spider',at:[5690,-5790]},{kind:'spider',at:[5520,-5780]},{kind:'spider_egg',at:[5737,-5840]},{kind:'spider',at:[5640,-5730]},{kind:'baby_spider',at:[5540,-5925]}]},
 {id:'cold-hollow',center:hollow,when:'night',notice:'The Cold Hollow falls silent. A Dementor is near.',members:[{kind:'ghost',at:[5200,-5510],dementor:true},{kind:'ghost',at:[5330,-5630]},{kind:'ghost',at:[5310,-5520]}]},
]);

export const FOREST_WISP_MARKERS=Object.freeze([...FOREST_GRAVE_POINTS,...FOREST_PLACES.filter(s=>s!==graves).flatMap((s,i)=>[[-44,-25],[36,19],[-14,46]].map(([dx,dy],j)=>Object.freeze({id:'forbidden-forest:wisp:'+i+':'+j,kind:'gravestone',x:s.x+dx,y:s.y+dy})))]);
