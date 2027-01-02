// The Forbidden Forest occupies the connected dry eastern and southern shoulder of Castle
// Island, clear of the train, coast and castle. All authored locations use
// absolute world units, so saved players and world routes remain untouched.
export const HOGWARTS_FOREST=Object.freeze({id:'forbidden-forest',name:'Forbidden Forest',kind:'landmark',x:5020,y:-5980,approach:{x:4585,y:-6190}});
export const FOREST_BOUNDARY=Object.freeze([[4520,-6310],[4680,-6495],[4990,-6550],[5320,-6515],[5540,-6360],[5770,-6190],[6170,-5820],[6460,-5330],[6570,-4750],[6420,-4080],[6020,-3520],[5670,-3280],[5320,-3500],[4850,-3660],[4550,-3540],[4280,-3670],[4310,-4110],[4610,-4380],[4590,-4950],[4560,-5680],[4500,-5940]]);
const OLD_BOUNDS=Object.freeze({left:4430,top:-6610,right:6010,bottom:-5320});
export const MAIN_FOREST_BOUNDS=Object.freeze({left:4210,top:-6610,right:6620,bottom:-3220});
// Atlas annotation recovered as separate world polygons, not one ocean-spanning fill.
const polygonBounds=points=>({left:Math.min(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),right:Math.max(...points.map(p=>p[0])),bottom:Math.max(...points.map(p=>p[1]))});
export const FOREST_ANNOTATED_POCKETS=Object.freeze([
 {"id":"north-campus-grove","points":[[4136,-6548],[4264,-6588],[4420,-6604],[4512,-6620],[4576,-6660],[4656,-6660],[4672,-6548],[4656,-6432],[4568,-6328],[4452,-6352],[4348,-6384],[4256,-6424],[4176,-6480]]},
 {"id":"north-greenhouse-grove","points":[[4044,-5984],[4104,-6072],[4184,-6116],[4340,-6096],[4484,-6088],[4528,-6116],[4584,-6056],[4608,-5796],[4528,-5724],[4380,-5696],[4232,-5700],[4128,-5772],[4060,-5852],[4028,-5920]]},
 {"id":"greenhouse-pocket","points":[[4420,-5608],[4460,-5648],[4520,-5664],[4552,-5640],[4528,-5592],[4476,-5560],[4428,-5576]]},
 {"id":"rail-north-pocket","points":[[4484,-4980],[4544,-5036],[4592,-5012],[4624,-4948],[4648,-4864],[4616,-4800],[4552,-4752],[4500,-4768],[4476,-4824],[4460,-4896]]},
 {"id":"southwest-ancient-grove","points":[[1676,-3780],[1792,-3844],[1932,-3892],[1988,-3968],[2036,-4116],[2184,-4228],[2308,-4212],[2492,-4244],[2624,-4196],[2740,-4100],[2920,-4088],[2984,-4016],[3088,-3944],[3260,-3884],[3284,-3836],[3196,-3688],[3132,-3608],[3056,-3544],[3124,-3584],[3080,-3484],[2984,-3436],[2904,-3316],[2796,-3256],[2748,-3152],[2696,-3060],[2672,-2980],[2568,-2964],[2500,-3028],[2492,-3136],[2536,-3240],[2672,-3300],[2796,-3404],[2852,-3552],[2844,-3632],[2756,-3700],[2624,-3700],[2452,-3680],[2396,-3600],[2364,-3492],[2316,-3404],[2296,-3296],[2208,-3152],[2144,-3004],[2120,-2900],[2076,-2864],[1996,-2896],[1964,-2964],[1964,-3060],[1916,-3168],[1848,-3248],[1808,-3388],[1712,-3468],[1668,-3528],[1660,-3608]]},
 {"id":"rail-western-sliver","points":[[3384,-3664],[3416,-3764],[3488,-3900],[3580,-4016],[3628,-4040],[3720,-4032],[3832,-4096],[3824,-3976],[3776,-3900],[3684,-3796],[3556,-3724],[3448,-3680]]},
 {"id":"south-school-rail-pocket","points":[[4052,-4108],[4084,-4212],[4136,-4244],[4224,-4196],[4332,-4212],[4340,-4016],[4316,-3884],[4324,-3820],[4280,-3788],[4152,-3820],[4036,-3860],[4028,-3976]]},
 {"id":"south-shore-grove","points":[[3304,-3444],[3400,-3492],[3508,-3520],[3604,-3568],[3668,-3560],[3704,-3452],[3768,-3364],[3736,-3300],[3652,-3272],[3532,-3296],[3432,-3308],[3344,-3340],[3300,-3380]]},
 {"id":"south-east-forest-pocket","points":[[4192,-3632],[4256,-3616],[4348,-3568],[4436,-3520],[4364,-3512],[4364,-3436],[4316,-3388],[4248,-3396],[4200,-3444],[4200,-3520]]},
 {"id":"portal-west-crescent","points":[[7952,-6760],[7992,-6808],[8036,-6800],[8060,-6736],[8068,-6644],[8100,-6572],[8180,-6516],[8220,-6456],[8220,-6392],[8172,-6392],[8092,-6440],[8020,-6500],[7968,-6580],[7944,-6668]]},
 {"id":"pearlwater-nw-pocket","points":[[7896,-4336],[7880,-4432],[7920,-4524],[7992,-4604],[8052,-4684],[8100,-4668],[8140,-4572],[8188,-4488],[8212,-4408],[8108,-4376],[8008,-4344],[7928,-4312]]},
 {"id":"pearlwater-south-grove","points":[[7920,-4032],[8000,-4024],[8132,-4056],[8256,-4116],[8368,-4124],[8416,-4080],[8420,-3992],[8524,-3944],[8460,-3876],[8436,-3764],[8460,-3696],[8556,-3616],[8620,-3576],[8612,-3504],[8524,-3404],[8460,-3436],[8352,-3476],[8248,-3452],[8148,-3428],[8084,-3476],[8008,-3592],[7952,-3700],[7920,-3828],[7920,-3936],[7896,-4000]]},
 {"id":"southern-islet-interior","points":[[7024,-2760],[7080,-2800],[7160,-2816],[7208,-2808],[7260,-2736],[7316,-2652],[7308,-2580],[7252,-2532],[7168,-2524],[7072,-2556],[7020,-2612],[7004,-2684]]},
].map(p=>Object.freeze({...p,bounds:Object.freeze(polygonBounds(p.points))})));
const pieces=[MAIN_FOREST_BOUNDS,...FOREST_ANNOTATED_POCKETS.map(p=>p.bounds)];
export const FOREST_BOUNDS=Object.freeze({left:Math.min(...pieces.map(p=>p.left)),top:Math.min(...pieces.map(p=>p.top)),right:Math.max(...pieces.map(p=>p.right)),bottom:Math.max(...pieces.map(p=>p.bottom))});
const intersects=(a,b,pad=0)=>a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad;
// Preserve public access to the isolated portal and railway approaches.
export function forestExtensionAccessClear(x,y,pad=0){
 return (Math.abs(x-8320)<155+pad&&y>-6820-pad&&y<-6460+pad)||
 (Math.abs(x-8510)<65+pad&&y>-4370-pad&&y<-3970+pad)||
 (Math.abs(x-4200)<65+pad&&y>-5170-pad&&y<-4870+pad);
}
export const FOREST_PLACES=Object.freeze([
 {id:'forest-waystone',name:'The Lantern Waystone',kind:'landmark',x:4740,y:-6060,r:105,approach:{x:4790,y:-6100}},
 {id:'forest-graves',name:'The Forgotten Graves',kind:'landmark',x:5240,y:-6290,r:122,approach:{x:5210,y:-6190}},
 {id:'forest-silkwood',name:'Silkwood Nest',kind:'landmark',x:5600,y:-5840,r:136,approach:{x:5500,y:-5900}},
 {id:'forest-frost-hollow',name:'The Cold Hollow',kind:'landmark',x:5250,y:-5585,r:115,approach:{x:5225,y:-5660}},
 {id:'forest-howling-grove',name:'Howling Grove',kind:'landmark',x:6070,y:-5310,r:145,approach:{x:5940,y:-5340}},
 {id:'forest-black-bell',name:'The Black Bell',kind:'landmark',x:6230,y:-5030,r:140,approach:{x:6090,y:-5070}},
 {id:'forest-grand-silk',name:'Grand Silkwood',kind:'landmark',x:6030,y:-4080,r:165,approach:{x:5890,y:-4180}},
 {id:'forest-raven-roost',name:'Raven Roost',kind:'landmark',x:4940,y:-4190,r:115,approach:{x:5070,y:-4220}},
 {id:'forest-moon-wolf',name:'Moonfang Clearing',kind:'landmark',x:5200,y:-4710,r:130,approach:{x:5330,y:-4700}},

]);
const [waystone,graves,silkwood,hollow,howling,bell,grandSilk,roost,moonWolf]=FOREST_PLACES;
export const FOREST_SPIDER_BOSSES=Object.freeze([
 Object.freeze({id:'silkwood-widow',key:'forbidden-forest:silkwood-widow:0',skin:'widow',name:'Silkwood Widow',kind:'spider',x:6100,y:-4125,r:165,oldKey:'forbidden-forest:grand-silk:0'}),
 Object.freeze({id:'ancient-tarantula',key:'forbidden-forest:ancient-tarantula:0',skin:'ancient-tarantula',name:'Ancient Brown Tarantula',kind:'tarantula',x:7169,y:-2651,r:90,oldKey:'forbidden-forest:grand-silk:1'})
]);
const ancient=FOREST_SPIDER_BOSSES[1];
export const ancientTarantulaClearing=(x,y,pad=0)=>Math.hypot(x-ancient.x,y-ancient.y)<76+pad;
const ancientIslet=FOREST_ANNOTATED_POCKETS.find(p=>p.id==='southern-islet-interior');
export const ancientTarantulaIslet=(x,y)=>polygonMargin(x,y,ancientIslet.points,ancientIslet.bounds)>-3;
// The continuous guide-lantern route is the quiet route between school
// entrances. Small trail spurs branch AWAY from it to guarded landmarks.
export const FOREST_TRAILS=Object.freeze([
 {main:true,width:54,points:[[3816,-6388],[3940,-6380],[4160,-6325],[4380,-6250],[4585,-6190],[4670,-6230],[4800,-6215],[4920,-6150],[5050,-6080],[5190,-6035],[5350,-6030],[5370,-5965],[5380,-5870],[5320,-5790],[5250,-5770],[5140,-5785],[4995,-5805],[4800,-5660],[4590,-5600],[4540,-5500],[4505,-5390],[4490,-5260],[4370,-5180],[4150,-5150],[3940,-5170],[3780,-5060],[3570,-4955],[3426,-4988]]},
 {main:false,width:34,points:[[4800,-6215],[4785,-6160],[4795,-6125],[4790,-6100]]},
 {main:false,width:36,points:[[5190,-6035],[5200,-6115],[5210,-6190]]},
 {main:false,width:34,points:[[5370,-5965],[5470,-5950],[5500,-5900]]},
 {main:false,width:32,points:[[5250,-5770],[5230,-5690],[5225,-5660]]},
 {main:true,width:52,points:[[5380,-5870],[5550,-5570],[5730,-5440],[5800,-5270],[5750,-5100],[5650,-4930],[5590,-4760],[5700,-4550],[5760,-4380],[5630,-4210],[5520,-4060],[5310,-3970],[5040,-4110],[4880,-4340],[4790,-4560],[4720,-4790],[4650,-5020],[4490,-5260]]},
 {main:false,width:36,points:[[5800,-5270],[5860,-5320],[5940,-5340]]},
 {main:false,width:34,points:[[5750,-5100],[5930,-5150],[6030,-5090],[6090,-5070]]},
 {main:false,width:40,points:[[5760,-4380],[5830,-4280],[5890,-4180]]},
 {main:false,width:30,points:[[5040,-4110],[5070,-4220]]},
 {main:false,width:34,points:[[5590,-4760],[5460,-4720],[5330,-4700]]},

]);
const segments=FOREST_TRAILS.flatMap(({width,points,main})=>points.slice(1).map((p,i)=>({a:points[i],b:p,width,main,left:Math.min(points[i][0],p[0])-width/2,right:Math.max(points[i][0],p[0])+width/2,top:Math.min(points[i][1],p[1])-width/2,bottom:Math.max(points[i][1],p[1])+width/2})));
const mainSegments=segments.filter(s=>s.main);
const distance=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
export function forestIntersects(b,pad=0){return pieces.some(f=>intersects(b,f,pad));}
function polygonMargin(x,y,points,bounds){
 if(x<bounds.left-180||x>bounds.right+180||y<bounds.top-180||y>bounds.bottom+180)return -999;
 let inside=false,min=Infinity;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  min=Math.min(min,distance(x,y,a,b));
 }
 return (inside?min:-min)+12*Math.sin(x*.037+y*.031)+6*Math.sin(y*.074-x*.043);
}
export const forestMainMargin=(x,y)=>polygonMargin(x,y,FOREST_BOUNDARY,MAIN_FOREST_BOUNDS);
export const forestMainAt=(x,y,pad=0)=>forestMainMargin(x,y)>=-pad;
export function forestExtensionMargin(x,y){let m=-999;for(const p of FOREST_ANNOTATED_POCKETS){const b=p.bounds;if(x<b.left-180||x>b.right+180||y<b.top-180||y>b.bottom+180)continue;m=Math.max(m,polygonMargin(x,y,p.points,b));}return m;}
export const forestMargin=(x,y)=>Math.max(forestMainMargin(x,y),forestExtensionMargin(x,y));
export const forestAt=(x,y,pad=0)=>forestMargin(x,y)>=-pad;
const trailDistance=(x,y,list)=>{let best=Infinity;for(const s of list){if(best>0&&(x<s.left-best||x>s.right+best||y<s.top-best||y>s.bottom+best))continue;best=Math.min(best,distance(x,y,s.a,s.b)-s.width/2);}return best;};
export function forestTrailDistance(x,y){
 if(x<3380||x>MAIN_FOREST_BOUNDS.right+50||y<-6620||y>MAIN_FOREST_BOUNDS.bottom+50)return Infinity;
 return trailDistance(x,y,segments);
}
export const forestTrailAt=(x,y,pad=0)=>forestTrailDistance(x,y)<pad;
export function forestMainTrailDistance(x,y){
 if(x<3380||x>MAIN_FOREST_BOUNDS.right+50||y<-6620||y>MAIN_FOREST_BOUNDS.bottom+50)return Infinity;
 return trailDistance(x,y,mainSegments);
}
export const forestMainTrailAt=(x,y,pad=0)=>forestMainTrailDistance(x,y)<pad;
export const forestClearing=(x,y,pad=0)=>FOREST_PLACES.some(s=>Math.hypot(x-s.x,y-s.y)<s.r+pad)||ancientTarantulaClearing(x,y,pad);
export const forestWebGrove=(x,y)=>Math.hypot(x-silkwood.x,y-silkwood.y)<270||Math.hypot(x-grandSilk.x,y-grandSilk.y)<335;
const hash=(x,y)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export const forestHash=hash;
export function forestMistDensity(x,y){const d=forestMargin(x,y);if(d<-90)return 0;
 const inside=Math.max(0,Math.min(1,(d+90)/105)),edge=Math.exp(-(((d-42)/126)**2));return inside*(.46+.94*edge);
}
export const forestClearsNative=(p)=>forestMainAt(p.x,p.rootY??p.y,42)||((p.kind.includes('tree')||['palm','bush','fern','forest_understory','tall_grass'].includes(p.kind))&&forestExtensionMargin(p.x,p.rootY??p.y)>=-22&&!forestExtensionAccessClear(p.x,p.rootY??p.y))||forestTrailAt(p.x,p.rootY??p.y,p.kind.includes('tree')?42:10);
// Root anchors, not uniformly spaced visual crowns. Dense uneven stands
// leave wide landings and side exploration loops; the ancient silk trees
// use the normal native tree collision/occlusion/shadows.
export function forestAuthoredProps(groundOk,withFixtures=true,extensionGroundOk=groundOk){
 const props=[],trees=[],treeGrid=new Map();
 const bucket=(x,y)=>Math.floor(x/80)+':'+Math.floor(y/80);
 const nearTree=(x,y,r)=>{for(let cy=Math.floor((y-r)/80);cy<=Math.floor((y+r)/80);cy++)for(let cx=Math.floor((x-r)/80);cx<=Math.floor((x+r)/80);cx++)if(treeGrid.get(cx+':'+cy)?.some(p=>Math.hypot(p.x-x,p.rootY-y)<r))return true;return false;};
 const gridAdd=p=>{const k=bucket(p.x,p.rootY);if(!treeGrid.has(k))treeGrid.set(k,[]);treeGrid.get(k).push(p);};
 // Preserve exact old grid origins and old candidates first, then grow outward.
 const gridCells=(dy,dx,oy,ox)=>{const out=[],old=[],seen=new Set();for(let y=OLD_BOUNDS.top+oy;y<OLD_BOUNDS.bottom;y+=dy)for(let x=OLD_BOUNDS.left+ox;x<OLD_BOUNDS.right;x+=dx){old.push([x,y]);seen.add(x+':'+y);}for(let y=OLD_BOUNDS.top+oy;y<MAIN_FOREST_BOUNDS.bottom;y+=dy)for(let x=OLD_BOUNDS.left+ox+Math.floor((MAIN_FOREST_BOUNDS.left-OLD_BOUNDS.left)/dx)*dx;x<MAIN_FOREST_BOUNDS.right;x+=dx)if(!seen.has(x+':'+y))out.push([x,y]);return [...old,...out];};

 const addTree=(x,y,size,seed,ancient=false)=>{
  if(!groundOk(x,y)||forestTrailAt(x,y,43)||forestClearing(x,y,13)||nearTree(x,y,60))return;
  const web=forestWebGrove(x,y),type=web||hash(seed,5)>.47?'oak':'pine';
  const p={id:'forbidden-forest:tree:'+Math.round(x)+':'+Math.round(y),kind:'tree',x:Math.round(x),y:Math.round(y-size*.35),rootY:Math.round(y),size,seed,
   _biome:'forest',nativeSource:'forest',procedural:true,treeType:type,treeVariant:ancient&&type==='oak'?'two-tier':'standard',
   season:'summer',realmPalette:'forbiddenForest',hangingMoss:ancient||hash(seed,7)>.72,destructible:!(web||ancient),forestAncient:ancient||web,forestSilk:web};
  trees.push(p);gridAdd(p);props.push(p);
 };
 // The webbed grove's oldest trunks are specific authored anchors.
 for(const [x,y,size] of [[5454,-5910,174],[5738,-5885,182],[5760,-5735,162],[5550,-5670,165],[5470,-5800,171],[5700,-6020,165],[4890,-6370,157],[5290,-6475,158],[5070,-5505,144],[6130,-4340,186],[6220,-4150,196],[6080,-3850,183],[5900,-3900,174],[6270,-3990,175],[4800,-4140,180],[5010,-4020,177]])addTree(x,y,size,Math.round(x*31+y),true);
 for(const [x,y] of gridCells(88,86,35,25)){
  const a=hash(x,y),b=hash(y,x+97),px=x+(a-.5)*64,py=y+(b-.5)*68;
  if(forestMainMargin(px,py)<15)continue;
  const base=forestWebGrove(px,py)?127:105,size=Math.round(base+hash(x+2,y)*51);addTree(px,py,size,Math.round(x*97+y),false);
 }
 for(const [x,y] of gridCells(53,54,26,20)){
  const a=hash(x,y+87),b=hash(y,x+2),px=Math.round(x+(a-.5)*38),py=Math.round(y+(b-.5)*38);
  if(a<.38||forestMainMargin(px,py)<8||forestTrailAt(px,py,12)||forestClearing(px,py,5)||!groundOk(px,py)||nearTree(px,py,32))continue;
  const kind=b>.73?'bush':'fern',size=kind==='bush'?27+Math.round(a*24):21+Math.round(b*20);
  props.push({id:'forbidden-forest:understory:'+px+':'+py,kind,x:px,y:py,rootY:py,size,procedural:true,seed:Math.round(x*311+y),_biome:'forest',nativeSource:'forest',destructible:false});
 }
 const addExtension=()=>{
  const clear=(x,y,size,kind)=>!forestMainAt(x,y,24)&&!forestExtensionAccessClear(x,y,kind==='tree'?24:8)&&!forestTrailAt(x,y,kind==='tree'?43:12)&&!forestClearing(x,y,13)&&extensionGroundOk(x,y,size,kind);
  for(const pocket of FOREST_ANNOTATED_POCKETS){
   const b=pocket.bounds,small=Math.min(b.right-b.left,b.bottom-b.top)<260;
   const step=small?58:82;
   for(let y=Math.floor(b.top/step)*step;y<=b.bottom;y+=step)for(let x=Math.floor(b.left/step)*step;x<=b.right;x+=step){
    const a=hash(x,y+801),v=hash(y,x+331),px=Math.round(x+(a-.5)*step*.66),py=Math.round(y+(v-.5)*step*.66);
    const size=Math.round((small?79:109)+hash(x+29,y)*46);
    if(polygonMargin(px,py,pocket.points,b)<8||!clear(px,py,size,'tree')||nearTree(px,py,small?48:61))continue;
    const seed=Math.round(x*97+y+2117),ancient=!small&&hash(x+15,y+1)>.65,type=hash(seed,5)>.34?'oak':'pine';
    const p={id:'forbidden-forest:annotated-tree:'+pocket.id+':'+px+':'+py,kind:'tree',x:px,y:Math.round(py-size*.35),rootY:py,size,seed,_biome:'forest',nativeSource:'forest',procedural:true,treeType:type,treeVariant:ancient&&type==='oak'?'two-tier':'standard',season:'summer',realmPalette:'forbiddenForest',hangingMoss:ancient||hash(seed,7)>.6,destructible:!ancient,forestAncient:ancient,forestSilk:false};trees.push(p);gridAdd(p);props.push(p);
   }
   for(let y=Math.floor(b.top/47)*47;y<=b.bottom;y+=47)for(let x=Math.floor(b.left/47)*47;x<=b.right;x+=47){
    const a=hash(x,y+289),v=hash(y,x+793),px=Math.round(x+(a-.5)*30),py=Math.round(y+(v-.5)*30),kind=v>.72?'bush':'fern',size=Math.round(22+v*20);
    if(a<.38||polygonMargin(px,py,pocket.points,b)<5||!clear(px,py,size,kind)||nearTree(px,py,30))continue;
    props.push({id:'forbidden-forest:annotated-understory:'+pocket.id+':'+px+':'+py,kind,x:px,y:py,rootY:py,size,procedural:true,seed:Math.round(x*311+y+572),_biome:'forest',nativeSource:'forest',destructible:false});
   }
  }
 };
 if(!withFixtures){addExtension();return props;}

 const fixture=(id,kind,x,y,width,depth,size=44,extra={})=>props.push({id:'forbidden-forest:'+id,kind:'forest_ruin',forestFixture:kind,x,y,rootY:y,width,depth,size,seed:Math.round(x+y),procedural:true,destructible:false,_biome:'forest',nativeSource:'forest',...extra});
 fixture('waystone','waystone',4740,-6116,27,17,70);
 for(const [i,[x,y]] of [[4590,-6250],[4730,-6265],[4890,-6200],[5040,-6030],[5190,-6085],[5315,-6090],[5405,-5940],[5430,-5840],[5330,-5740],[5150,-5730],[4990,-5855],[4800,-5710],[4640,-5640],[4795,-6130],[5210,-6185],[5500,-5895],[5240,-5685],[5560,-5525],[5780,-5440],[5820,-5210],[5780,-5100],[5710,-4890],[5620,-4780],[5720,-4540],[5800,-4390],[5660,-4170],[5520,-4015],[5310,-3920],[5040,-4050],[4900,-4300],[4830,-4530],[4760,-4770],[4710,-5020],[5930,-5320],[6080,-5110],[5910,-4180],[5330,-4650]].entries()){
  let best=null;
  const samples=[];for(let dy=-60;dy<=60;dy+=5)for(let dx=-60;dx<=60;dx+=5)samples.push([dx,dy,Math.hypot(dx,dy)]);
  samples.sort((a,b)=>a[2]-b[2]);
  for(const [dx,dy] of samples){
   const px=x+dx,py=y+dy,d=forestTrailDistance(px,py);
   if(d<15||d>42||nearTree(px,py,25)||props.some(p=>p.forestFixture&&Math.hypot(px-p.x,py-p.y)<22)||!groundOk(px,py))continue;
   best={x:px,y:py};break;
  }
  if(best)fixture('guide-lantern:'+i,'lantern',best.x,best.y,9,7,48);
 }
 for(const p of FOREST_GRAVE_POINTS)fixture('grave:'+p.id.split(':').at(-1),'grave',p.x,p.y,23,12,44,{variant:p.variant});
 fixture('broken-gate-l','broken-gate',5140,-6225,18,13,52);fixture('broken-gate-r','broken-gate',5170,-6190,18,13,44);
 fixture('cold-shrine','cold-shrine',5265,-5648,35,20,72);
 fixture('howling-stone','waystone',6070,-5365,28,16,70);
 fixture('black-bell','black-bell',6230,-5090,35,20,72);
 fixture('moonfang-gate','broken-gate',5200,-4765,18,13,53);
 fixture('raven-stone','grave',4890,-4180,24,12,44,{variant:1});
 for(const [i,[x,y]] of [[6115,-4210],[6140,-4020],[5960,-3970],[6005,-4230]].entries())fixture('grand-silk-cocoon:'+i,'cocoon',x,y,12,10,45);

 for(const [i,[x,y]] of [[5520,-5865],[5680,-5875],[5590,-5742]].entries())fixture('silk-cocoon:'+i,'cocoon',x,y,12,10,45);
 addExtension();
 for(const [i,[dx,dy]] of [[-51,-23],[48,-12],[-40,49],[35,48],[-60,20],[54,34]].entries()){
  const x=ancient.x+dx,y=ancient.y+dy;
  if(extensionGroundOk(x,y,22,'forest_ruin'))fixture('ancient-remains:'+i,'old-skeleton',x,y,17,8,27,{forestRemains:true,variant:i,seed:i*37+11,bonePile:i%3===2});
 }
 return props;
}
export const FOREST_GRAVE_POINTS=Object.freeze([[-75,-47],[-18,-61],[58,-46],[-69,58],[37,70]].map(([dx,dy],i)=>({id:'forbidden-forest:grave:'+i,kind:'gravestone',x:graves.x+dx,y:graves.y+dy,rootY:graves.y+dy,variant:i%4,moss:.7})));
// Fixed native encounters re-use standard defeat/hibernate clocks and web
// behavior. Clearings are home landmarks, not instant fight triggers.
export const FOREST_ENCOUNTERS=Object.freeze([
 {id:'waystone',center:waystone,when:'dusk',notice:'The Lantern Waystone stirs. Something remembers the path.',members:[{kind:'ghost',at:[4700,-6030]},{kind:'restless_wraith',at:[4810,-6040]},{kind:'ghost',at:[4730,-5980]}]},
 {id:'grave-rise',center:graves,when:'night',notice:'The Forgotten Graves creak. The dead are rising.',members:[{kind:'skeleton',at:[5170,-6320],rise:true},{kind:'skeleton_unarmed',at:[5295,-6335],rise:true},{kind:'zombie',at:[5310,-6220],rise:true},{kind:'zombie',at:[5170,-6250],rise:true},{kind:'skeleton_unarmed',at:[5240,-6380],rise:true}]},
 {id:'silkwood',center:silkwood,when:'all',notice:'Threads shiver overhead. The Silkwood spiders descend.',members:[{kind:'spider',at:[5668,-5900]},{kind:'baby_spider',at:[5690,-5790]},{kind:'spider',at:[5520,-5780]},{kind:'spider_egg',at:[5737,-5840]},{kind:'spider',at:[5640,-5730]},{kind:'baby_spider',at:[5540,-5925]}]},
 {id:'cold-hollow',center:hollow,when:'night',notice:'The Cold Hollow falls silent. A Dementor is near.',members:[{kind:'ghost',at:[5200,-5510],dementor:true},{kind:'ghost',at:[5330,-5630]},{kind:'ghost',at:[5310,-5520]}]},
 {id:'howling-grove',center:howling,when:'dusk',notice:'A howl echoes through the ancient trees.',members:[{kind:'werewolf',at:[6030,-5240]},{kind:'werewolf',at:[6150,-5340]},{kind:'werewolf',at:[6120,-5230]}]},
 {id:'black-bell',center:bell,when:'night',notice:'The Black Bell tolls without a hand. Red eyes open in the mist.',members:[{kind:'ghost',at:[6180,-4925],darkSpirit:true},{kind:'ghost',at:[6310,-5040],darkSpirit:true},{kind:'ghost',at:[6290,-4920]}]},
 {id:'grand-silk',center:grandSilk,when:'all',notice:'Threads move in the webbed boughs.',members:[{kind:'spider',at:[6120,-3980],keyIndex:2},{kind:'spider_egg',at:[6030,-3970],keyIndex:3}]},
 ...FOREST_SPIDER_BOSSES.map(b=>({id:b.id,center:{x:b.x,y:b.y,r:b.r,name:b.name},when:'all',notice:b.skin==='widow'?'A dark shape waits in the silk.':'Old bones lie beneath the brambles.',boss:b,members:[{kind:b.kind,at:[b.x,b.y],giant:true,bossSkin:b.skin}]})),
 {id:'raven-roost',center:roost,when:'all',notice:'Black wings stir in the branches.',members:[{kind:'raven',at:[4920,-4130],bird:true},{kind:'crow',at:[5015,-4130],bird:true},{kind:'crow',at:[4860,-4210],bird:true}]},
 {id:'moonfang-clearing',center:moonWolf,when:'night',notice:'The Moonfang pack emerges from the shadows.',members:[{kind:'werewolf',at:[5130,-4690]},{kind:'werewolf',at:[5200,-4630]},{kind:'ghost',at:[5230,-4770],darkSpirit:true}]},

]);

export const FOREST_WISP_MARKERS=Object.freeze([...FOREST_GRAVE_POINTS,...FOREST_PLACES.filter(s=>s!==graves).flatMap((s,i)=>[[-44,-25],[36,19],[-14,46]].map(([dx,dy],j)=>Object.freeze({id:'forbidden-forest:wisp:'+i+':'+j,kind:'gravestone',x:s.x+dx,y:s.y+dy})))]);
