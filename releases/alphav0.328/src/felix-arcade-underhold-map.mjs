// Underhold's original kingdom atlas: all geometry is authored in the cabinet's
// 384x216 logical pixel grid. No external artwork, map downloads or save data.
const T=[
 {name:'Alderwatch',title:'ALDERWATCH MARCH',titleLines:['ALDERWATCH','MARCH'],depth:'GATEKEEP',desc:['Border walls guard','the western road.','Break their first line.'],raids:2,landmark:'gate',x:34,y:128},
 {name:'Briarfen',title:'BRIARFEN COUNTY',titleLines:['BRIARFEN','COUNTY'],depth:'BONE WARRENS',desc:['A fortified hamlet','commands the ford.','Shielded ranks await.'],raids:3,landmark:'hamlet',x:87,y:96},
 {name:'Emberfield',title:'EMBERFIELD ABBEY',titleLines:['EMBERFIELD','ABBEY'],depth:'ASH VAULT',desc:['The abbey protects','the kingdom granary.','Hexers join the raid.'],raids:4,landmark:'abbey',x:141,y:128},
 {name:'Ironreach',title:'IRONREACH KEEP',titleLines:['IRONREACH','KEEP'],depth:'IRON CATACOMBS',desc:['High mountain walls','shield the royal road.','Siege troops advance.'],raids:5,landmark:'keep',x:185,y:76},
 {name:'Crownspire',title:'CROWNSPIRE',titleLines:['CROWNSPIRE','CAPITAL'],depth:'ABYSSAL KEEP',desc:['The king’s citadel','stands above all.','Claim the Alder Crown.'],raids:7,landmark:'capital',x:228,y:34}
];
export const UNDERHOLD_TERRITORIES=Object.freeze(T.map(t=>Object.freeze({...t,titleLines:Object.freeze(t.titleLines),desc:Object.freeze(t.desc)})));
const MAP={x:6,y:24,w:260,h:166}, PANEL={x:271,y:24,w:107,h:166};
const BUTTON={x:276,y:166,w:97,h:19};
const ROADS=[
 [[34,128],[53,128],[62,115],[76,115],[87,96]],
 [[87,96],[104,96],[112,110],[122,110],[131,128],[141,128]],
 [[141,128],[155,128],[164,112],[164,96],[174,88],[185,76]],
 [[185,76],[201,76],[208,64],[208,52],[220,44],[228,34]]
];
const REGIONS=[
 [[0,103],[30,100],[54,116],[65,141],[46,154],[21,150],[4,130]],
 [[53,70],[80,61],[103,68],[117,91],[112,113],[96,120],[69,112],[53,92]],
 [[104,101],[135,94],[160,104],[173,138],[156,164],[118,163],[94,141]],
 [[154,41],[179,35],[207,43],[219,78],[205,105],[179,106],[155,82]],
 [[206,1],[259,1],[259,66],[234,73],[219,57],[205,41]]
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const integer=(v,f)=>Number.isFinite(Number(v))?Math.floor(Number(v)):f;
const PALETTE={border:'#926642',gold:'#f4cf78',paper:'#ebd7a5',pale:'#fff0c5',ink:'#23202b',muted:'#acac98',purple:'#c48bc8',purpleDark:'#785678',dark:'#241c2a',panel:'#2b2532',locked:'#96968e',green:'#c8d5a4'};
export function underholdCampaignMapState(depth=1,selected=depth,completed=false){
 if(depth&&typeof depth==='object'){const s=depth;depth=s.depth??s.currentDepth??1;selected=s.selected??s.mapSelected??depth;completed=s.completed??s.campaignCompleted??false;}
 depth=clamp(integer(depth,1),1,T.length);selected=clamp(integer(selected,depth),1,T.length);completed=!!completed;
 const territory=UNDERHOLD_TERRITORIES[selected-1],status=completed||selected<depth?'conquered':selected===depth?'current':'locked';
 const territories=UNDERHOLD_TERRITORIES.map((t,i)=>({...t,index:i+1,status:completed||i+1<depth?'conquered':i+1===depth?'current':'locked',selected:selected===i+1}));
 return {depth,currentDepth:depth,selected,mapSelected:selected,completed,territory,status,territories,conquered:completed?5:depth-1,total:5,mapCanEnter:completed||selected===depth,mapStageName:territory.title,mapStory:territory.desc.join(' ')};
}
function stateFor(s){return underholdCampaignMapState(s||{});}
export function underholdCampaignMapAt(x,y,state={}){
 const s=stateFor(state);x=Number(x);y=Number(y);
 if(!Number.isFinite(x)||!Number.isFinite(y))return {selected:s.selected,enter:false,denied:false,handled:false};
 if(x>=BUTTON.x&&x<BUTTON.x+BUTTON.w&&y>=BUTTON.y&&y<BUTTON.y+BUTTON.h)return {selected:s.selected,enter:s.mapCanEnter,denied:!s.mapCanEnter,handled:true};
 let nearest=-1,best=Infinity;
 for(let i=0;i<T.length;i++){
  const t=T[i],lx=MAP.x+t.x,ly=MAP.y+t.y;
  if(Math.abs(x-lx)>26||y<ly-25||y>ly+22)continue;
  const d=(x-lx)**2+(y-ly)**2;if(d<best){best=d;nearest=i+1;}
 }
 return nearest>0?{selected:nearest,enter:false,denied:false,handled:true}:{selected:s.selected,enter:false,denied:false,handled:false};
}
export function underholdCampaignMapInput(input={},state={}){
 const s=stateFor(state);
 if(input.pointerTap)return underholdCampaignMapAt(input.pointerX,input.pointerY,s);
 const x=Number(input.x)||0,y=Number(input.y)||0;
 const key=String(input.direction||input.key||'').toLowerCase();
 let step=0;
 if(['left','up','west','north','w','n','arrowleft','arrowup'].includes(key))step=-1;
 else if(['right','down','east','south','e','s','arrowright','arrowdown'].includes(key))step=1;
 else if(Math.hypot(x,y)>.35)step=Math.abs(x)>=Math.abs(y)?Math.sign(x):Math.sign(y);
 const confirm=!!(input.action||input.fire||input.confirm||key==='enter'||key==='a');
 if(confirm)return {selected:s.selected,enter:s.mapCanEnter,denied:!s.mapCanEnter,handled:true};
 return {selected:clamp(s.selected+step,1,T.length),enter:false,denied:false,handled:!!step};
}
function fill(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h));}
function txt(ctx,s,x,y,sz=8,c=PALETTE.paper,align='left',bold=true){ctx.font=(bold?'bold ':'')+sz+'px monospace';ctx.textBaseline='top';ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(String(s),Math.round(x),Math.round(y));}
function box(ctx,x,y,w,h,edge,inside){fill(ctx,x,y,w,h,edge);fill(ctx,x+1,y+1,w-2,h-2,inside);}
function bevel(ctx,x,y,w,h,edge,inside,hi,lo){box(ctx,x,y,w,h,edge,inside);fill(ctx,x+1,y+1,w-2,1,hi);fill(ctx,x+1,y+1,1,h-2,hi);fill(ctx,x+1,y+h-2,w-2,1,lo);fill(ctx,x+w-2,y+1,1,h-2,lo);}
function poly(ctx,pts,c){let min=Math.floor(Math.min(...pts.map(p=>p[1]))),max=Math.ceil(Math.max(...pts.map(p=>p[1])));for(let y=min;y<max;y++){const hits=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y+.5)!==(b[1]>y+.5))hits.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const a=Math.ceil(hits[i]),b=Math.floor(hits[i+1]);if(b>=a)fill(ctx,a,y,b-a+1,1,c);}}}
function linePixels(a,b,fn){let [x,y]=a,[u,v]=b;let dx=Math.abs(u-x),sx=x<u?1:-1,dy=-Math.abs(v-y),sy=y<v?1:-1,err=dx+dy;for(;;){fn(x,y);if(x===u&&y===v)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}}
function trace(ctx,points,width,color){const off=Math.floor(width/2);for(let i=1;i<points.length;i++)linePixels(points[i-1],points[i],(x,y)=>fill(ctx,x-off,y-off,width,width,color));}
function dots(ctx,points,color,skip=4){let n=0;for(let i=1;i<points.length;i++)linePixels(points[i-1],points[i],(x,y)=>{if(n++%skip===0)fill(ctx,x,y,1,1,color);});}
function tree(ctx,x,y,v=0){
 fill(ctx,x-1,y+6,2,4,'#614c39');fill(ctx,x-5,y+7,11,2,'#3b523c');
 poly(ctx,[[x,y-6],[x-5,y+1],[x-3,y+1],[x-7,y+6],[x+7,y+6],[x+3,y+1],[x+5,y+1]],v?'#42664b':'#365c45');
 fill(ctx,x-2,y-1,2,4,'#5d8253');fill(ctx,x-4,y+4,5,1,'#729052');
}
function hill(ctx,x,y,w=16,h=13,rock=false){
 poly(ctx,[[x-w/2,y],[x-3,y-h+1],[x+1,y-h-2],[x+w/2,y]],rock?'#77786e':'#778b60');
 poly(ctx,[[x+1,y-h-2],[x+w/2,y],[x+2,y]],rock?'#595d58':'#607d50');
 if(rock)poly(ctx,[[x-3,y-h+1],[x+1,y-h-2],[x+5,y-h+5],[x+2,y-h+3],[x-1,y-h+5]],'#c4c8bd');
 fill(ctx,x-w/2,y,w,1,rock?'#4f574e':'#52704a');
}
function house(ctx,x,y,s=1){
 fill(ctx,x-1,y+7,11*s,2,'#43523d');fill(ctx,x,y,8*s,8*s,'#b7a177');fill(ctx,x+6*s,y,2*s,8*s,'#8a795d');
 poly(ctx,[[x-2*s,y+1],[x+4*s,y-5*s],[x+10*s,y+1]],'#914e45');fill(ctx,x+3*s,y+4*s,2*s,4*s,'#56463a');fill(ctx,x+s,y+3*s,2*s,2*s,'#e2ba74');
}
function field(ctx,x,y,w,h){box(ctx,x,y,w,h,'#8f8b56','#9d975e');for(let i=2;i<w-2;i+=3)fill(ctx,x+i,y+2,1,h-4,'#c0aa66');fill(ctx,x,y+h-1,w,1,'#6e7548');}
function wall(ctx,x,y,w,h,pale=false){
 fill(ctx,x-1,y+h,w+2,2,'#4e5c48');fill(ctx,x,y,w,h,pale?'#b9b9a0':'#9d9d84');fill(ctx,x+w-3,y,3,h,'#747b70');fill(ctx,x,y+h-2,w,2,'#62695e');
 for(let k=0;k<w;k+=4)fill(ctx,x+k,y,2,2,'#d1cbb0');
 for(let j=4;j<h-2;j+=4){fill(ctx,x+1,y+j,w-3,1,'#818879');for(let i=(j%8?3:5);i<w-3;i+=6)fill(ctx,x+i,y+j-2,1,2,'#858a7b');}
}
function tower(ctx,x,y,h=18,roof='stone'){
 wall(ctx,x,y,8,h,true);if(roof==='roof'){poly(ctx,[[x-2,y],[x+4,y-7],[x+10,y]],'#8c4c47');fill(ctx,x+2,y-4,2,1,'#c47762');}
 else {fill(ctx,x-1,y-2,10,3,'#c2c5ae');for(const p of [0,4,8])fill(ctx,x+p-1,y-4,2,3,'#c2c5ae');}
 fill(ctx,x+3,y+5,2,4,'#3b4543');fill(ctx,x+2,y+5,1,3,'#d4c4a3');
}
function flag(ctx,x,y,c='#b85c55',left=false){fill(ctx,x,y,1,11,'#e1c897');let q=left?x-6:x+1;fill(ctx,q,y+1,6,2,c);fill(ctx,left?q+1:q,y+3,5,2,c);fill(ctx,left?q+3:q,y+5,3,1,c);}
function landmark(ctx,t,status){
 const x=t.x,y=t.y,clr=status==='conquered'?'#b18ac9':status==='current'?'#e5c16b':'#a46456';
 fill(ctx,x-14,y+9,29,3,'#536248');fill(ctx,x-10,y+11,21,1,'#46553e');
 if(t.landmark==='gate'){
  wall(ctx,x-12,y-5,24,14);tower(ctx,x-15,y-8,18);tower(ctx,x+8,y-8,18);fill(ctx,x-4,y+2,8,8,'#433f3c');fill(ctx,x-2,y,4,2,'#433f3c');fill(ctx,x-3,y+3,2,7,'#7f5d47');flag(ctx,x-11,y-16,clr);
 }else if(t.landmark==='hamlet'){
  house(ctx,x-12,y-3);house(ctx,x+2,y-6);house(ctx,x-4,y+1);fill(ctx,x-14,y+8,28,2,'#8b8355');wall(ctx,x-13,y+4,4,5);wall(ctx,x+11,y+4,4,5);flag(ctx,x+10,y-14,clr);
 }else if(t.landmark==='abbey'){
  wall(ctx,x-12,y-4,24,14,true);poly(ctx,[[x-14,y-3],[x-3,y-12],[x+8,y-3]],'#a0604d');tower(ctx,x+3,y-12,22,'roof');fill(ctx,x-7,y+2,4,8,'#4f4642');fill(ctx,x-7,y-1,3,4,'#cfb373');fill(ctx,x+6,y-16,1,4,'#d7c692');fill(ctx,x+4,y-14,5,1,'#d7c692');flag(ctx,x-11,y-13,clr);
 }else if(t.landmark==='keep'){
  wall(ctx,x-14,y-5,28,15,true);tower(ctx,x-15,y-12,22);tower(ctx,x+8,y-12,22);wall(ctx,x-5,y-15,10,25,true);fill(ctx,x-4,y+1,8,9,'#434440');fill(ctx,x-2,y-2,4,3,'#434440');flag(ctx,x,y-24,clr);
 }else{
  wall(ctx,x-16,y-3,32,13,true);tower(ctx,x-16,y-12,22,'roof');tower(ctx,x+9,y-12,22,'roof');wall(ctx,x-6,y-14,12,24,true);poly(ctx,[[x-8,y-14],[x,y-24],[x+8,y-14]],'#a15e55');fill(ctx,x-3,y-21,2,2,'#e2bd73');fill(ctx,x-3,y+2,6,8,'#46453f');fill(ctx,x-2,y-1,4,3,'#46453f');flag(ctx,x,y-29,clr);fill(ctx,x-7,y-6,3,4,'#dbc18c');fill(ctx,x+4,y-6,2,4,'#dbc18c');
 }
}
const river=[[20,5],[29,24],[43,31],[49,53],[68,64],[73,81],[69,102],[81,116],[82,138],[96,158],[116,166]];
const sideStream=[[163,0],[155,16],[148,28],[143,49],[134,59],[117,70],[104,80],[90,81],[73,81]];
const landA=[[0,0],[260,0],[260,166],[110,166],[95,151],[69,155],[55,148],[30,153],[15,137],[4,116],[0,104]];
function terrain(ctx){
 fill(ctx,0,0,260,166,'#466c65');
 for(let i=0;i<26;i++){const x=(i*37+5)%258,y=(i*19+9)%163;fill(ctx,x,y,3+i%4,1,'#648784');}
 poly(ctx,landA,'#b3b188');poly(ctx,[[0,0],[260,0],[260,163],[113,163],[95,148],[69,152],[56,145],[30,150],[18,136],[7,115],[0,101]],'#83936e');
 poly(ctx,[[0,0],[126,0],[117,27],[89,39],[78,64],[55,93],[19,101],[0,90]],'#688064');
 poly(ctx,[[132,0],[260,0],[260,68],[228,75],[202,62],[181,57],[150,35]],'#78816d');
 poly(ctx,[[112,101],[156,94],[183,106],[214,111],[260,102],[260,163],[114,163],[95,145]],'#9eaa78');
 poly(ctx,[[0,100],[31,101],[58,117],[74,145],[53,147],[28,151],[17,137],[5,116]],'#9a9b6c');
 // Land parcel borders and contour terraces are subdued, the campaign road is brighter.
 for(const p of [[[0,89],[38,82],[69,79],[104,84]],[[98,134],[122,99],[157,92],[190,96]],[[153,34],[177,61],[202,61],[220,76],[260,83]],[[207,112],[230,104],[260,105]]])dots(ctx,p,'#b4b58b',5);
 for(let i=0;i<175;i++){const x=(i*73+17)%258,y=(i*41+11)%163;if(x<11&&y>108||y>153&&x<100)continue;fill(ctx,x,y,i%4===0?2:1,1,i%3?'#a0a47b':'#647d59');}
 trace(ctx,river,7,'#b1ad85');trace(ctx,river,5,'#426f6b');trace(ctx,river,3,'#66928b');dots(ctx,river,'#a3baa2',8);
 trace(ctx,sideStream,5,'#aaa981');trace(ctx,sideStream,3,'#527e76');dots(ctx,sideStream,'#9eb5a0',8);
 for(const [x,y] of [[12,20],[21,18],[12,35],[32,13],[45,20],[58,18],[48,38],[62,43],[52,58],[21,62],[11,74],[34,81],[33,48],[82,13],[91,19],[104,10],[110,23],[91,43],[113,38],[121,17],[126,24],[97,60],[22,95],[9,100],[51,93],[62,97],[118,42],[124,48],[148,89],[150,98],[161,68],[174,62],[220,93],[232,106],[245,95]])tree(ctx,x,y,(x+y)%2);
 for(const [x,y,w,h] of [[160,21,17,15],[175,18,21,20],[190,18,16,16],[202,21,22,20],[220,15,16,14],[248,16,18,17],[164,36,19,18],[178,45,21,20],[193,40,18,13],[211,38,15,15],[250,42,18,16],[240,64,20,17],[251,73,17,12]])hill(ctx,x,y,w,h,true);
 for(const [x,y] of [[14,116],[51,121],[53,135],[63,113],[101,143],[112,154],[205,97],[223,141],[244,151],[179,149],[195,135]])hill(ctx,x,y,13,8,false);
 for(const [x,y,w,h] of [[109,102,14,10],[128,91,20,11],[153,136,20,11],[168,144,19,13],[197,124,22,14],[223,122,20,12],[229,145,22,12],[238,79,14,8],[172,113,13,10]])field(ctx,x,y,w,h);
 for(const [x,y] of [[111,119],[158,151],[208,112],[224,136],[246,111],[17,109]])house(ctx,x,y);
 // Road underlay is continuous from the frontier to the capital.
 for(const p of ROADS){trace(ctx,p,4,'#7b7455');trace(ctx,p,2,'#d7bb80');dots(ctx,p,'#e8d3a2',6);}
 // The Briarfen crossing is a real bridge, laid over the river with timber rails.
 fill(ctx,66,103,10,7,'#725842');fill(ctx,67,104,8,5,'#c29b68');for(let i=0;i<8;i+=2)fill(ctx,67+i,104,1,5,'#e0bd82');fill(ctx,65,102,12,1,'#493e35');fill(ctx,65,110,12,1,'#493e35');
 // Compass rose in an unobstructed coastal corner.
 fill(ctx,12,146,1,12,'#d9d3aa');fill(ctx,7,151,11,1,'#d9d3aa');poly(ctx,[[12,141],[9,148],[15,148]],'#e7d7a3');txt(ctx,'N',12,135,7,'#ebdfb6','center');
}
const backdropCache=new WeakMap();
function paintTerrain(ctx){
 let c=backdropCache.get(ctx);
 if(c===undefined){try{c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(MAP.w,MAP.h):globalThis.document?.createElement?.('canvas');if(c){c.width=MAP.w;c.height=MAP.h;const g=c.getContext('2d');if(g){g.imageSmoothingEnabled=false;terrain(g);}else c=null;}else c=null;}catch{c=null;}backdropCache.set(ctx,c);}
 if(c)ctx.drawImage(c,0,0);else terrain(ctx);
}
function stateBadge(ctx,x,y,status){
 const c=status==='conquered'?'#db9ce0':status==='current'?'#f5cf7b':'#b3b6a9';
 box(ctx,x,y,9,9,'#2d2a2d',status==='conquered'?'#785c89':status==='current'?'#9e733e':'#636d64');
 if(status==='conquered'){fill(ctx,x+2,y+4,2,2,'#f3d0ec');fill(ctx,x+3,y+5,2,2,'#f3d0ec');fill(ctx,x+5,y+2,2,4,'#f3d0ec');}
 else if(status==='current'){fill(ctx,x+4,y+1,1,7,'#fff1b1');fill(ctx,x+1,y+4,7,1,'#fff1b1');}
 else{fill(ctx,x+3,y+2,3,3,'#c9cbbb');fill(ctx,x+4,y+3,1,2,'#636d64');fill(ctx,x+2,y+4,5,3,'#c9cbbb');}
 fill(ctx,x,y,9,1,c);
}
function drawClaims(ctx,s){
 for(let i=0;i<REGIONS.length;i++){
  const t=s.territories[i],p=REGIONS[i];
  if(t.status==='locked')continue;
  if(t.status==='conquered'){ctx.save();ctx.globalAlpha=.13;poly(ctx,p,'#a778bd');ctx.restore();dots(ctx,[...p,p[0]],'#a78bb9',5);}
  else dots(ctx,[...p,p[0]],'#e4c67e',6);
 }
}
function drawRoute(ctx,s){
 for(let i=0;i<ROADS.length;i++){
  if(!s.completed&&i>=s.depth-1)continue;
  trace(ctx,ROADS[i],3,'#795783');dots(ctx,ROADS[i],'#d8afe0',4);
 }
 if(!s.completed&&s.depth>1){const p=ROADS[s.depth-2];trace(ctx,p,3,'#bc965d');dots(ctx,p,'#ffe1a0',3);}
}
function drawNode(ctx,t,s,time){
 const selected=t.index===s.selected,current=t.status==='current';
 if(selected||current){
  const xx=t.x-19,yy=t.y-23,w=38,h=38,clr=selected?'#fff0a4':'#eac16c';
  // Integer corner reticle, rather than a giant blocking glow.
  for(const [a,b,sx,sy] of [[xx,yy,1,1],[xx+w,yy,-1,1],[xx,yy+h,1,-1],[xx+w,yy+h,-1,-1]]){
   fill(ctx,sx===1?a:a-6,b,6,1,clr);fill(ctx,a,sy===1?b:b-6,1,6,clr);
  }
 }
 landmark(ctx,t,t.status);
 stateBadge(ctx,t.x-17,t.y-21,t.status);
 if(current){const pulse=Math.floor((Number(time)||0)*3)%2;fill(ctx,t.x-2,t.y-26,5,2,pulse?'#fff1b1':'#f3ce72');fill(ctx,t.x,t.y-24,1,3,'#f3ce72');}
 ctx.font='bold 8px monospace';const labelWidth=Math.ceil(ctx.measureText(t.name.toUpperCase()).width)+6;
 let labelX=clamp(t.x-Math.floor(labelWidth/2),1,MAP.w-labelWidth-1);
 box(ctx,labelX,t.y+14,labelWidth,11,selected?'#f0ca78':t.status==='conquered'?'#9977a4':'#586451',t.status==='locked'?'#35483d':'#393045');
 txt(ctx,t.name.toUpperCase(),labelX+labelWidth/2,t.y+15,8,t.status==='locked'?'#d0d4ba':'#ffe5ab','center');
}
function panel(ctx,s,options){
 const {x,y,w,h}=PANEL,t=s.territory,p=t.titleLines;
 bevel(ctx,x,y,w,h,'#956c48','#2b2531','#c69b66','#524050');
 txt(ctx,'TERRITORY '+s.selected+'/5',x+w/2,y+7,8,'#d9b987','center');
 for(let i=0;i<p.length;i++)txt(ctx,p[i],x+w/2,y+19+i*11,10,'#f5db9c','center');
 const label=s.completed?'KINGDOM TAKEN':s.status==='conquered'?'CONQUERED':s.status==='current'?'NEXT TARGET':'LOCKED';
 const c=s.status==='conquered'?'#d7ace5':s.status==='current'?'#ffe3a0':'#b7bbac';
 box(ctx,x+7,y+44,w-14,13,s.status==='conquered'?'#a281b5':s.status==='current'?'#cba36d':'#7c827a',s.status==='conquered'?'#53435e':s.status==='current'?'#5e4a38':'#383c3d');
 stateBadge(ctx,x+9,y+46,s.completed?'conquered':s.status);txt(ctx,label,x+w/2+4,y+47,8,c,'center');
 txt(ctx,'DUNGEON',x+8,y+64,7,'#a8989b');
 let depthLines=t.depth.length>14?t.depth.split(' '):[t.depth];depthLines=depthLines.length>2?[depthLines.slice(0,-1).join(' '),depthLines.at(-1)]:depthLines;
 depthLines.forEach((l,i)=>txt(ctx,l,x+w/2,y+74+i*9,9,'#e9d3ad','center'));
 const raidCount=options.raidCount&&s.status==='current'?options.raidCount:t.raids;
 txt(ctx,raidCount+' RAID WAVES',x+w/2,y+96,8,'#d4bb8b','center');
 for(let i=0;i<Math.min(7,raidCount);i++){box(ctx,x+16+i*11,y+108,8,5,'#90734f',i===raidCount-1?'#b56f67':'#bca16f');}
 for(let i=0;i<t.desc.length;i++)txt(ctx,t.desc[i],x+w/2,y+117+i*8,7,'#c9b9ad','center',false);
 const labelButton=s.completed?'NEW CAMPAIGN':s.status==='conquered'?'TAKEN':s.status==='locked'?'LOCKED':options.resuming?'CONTINUE':'ENTER DUNGEON';
 bevel(ctx,BUTTON.x,BUTTON.y,BUTTON.w,BUTTON.h,s.mapCanEnter?'#e9c373':'#6a6268',s.mapCanEnter?'#7c603e':'#413a46',s.mapCanEnter?'#ffe5a4':'#767078',s.mapCanEnter?'#573d35':'#292730');
 txt(ctx,labelButton,BUTTON.x+BUTTON.w/2,BUTTON.y+5,9,s.mapCanEnter?'#fff0c3':'#afa8ac','center');
}
export function drawUnderholdCampaignMap(ctx,options={}){
 if(!ctx||!ctx.fillRect)return false;const s=stateFor(options);ctx.save();ctx.imageSmoothingEnabled=false;
 fill(ctx,0,0,384,216,'#241f2a');bevel(ctx,2,2,380,212,'#9b734b','#2d2832','#d7a56c','#654c42');
 fill(ctx,6,5,372,16,'#3e303a');fill(ctx,6,20,372,1,'#aa865d');
 txt(ctx,'UNDERHOLD',10,7,10,'#f6d391');txt(ctx,'THE ALDER CROWN',125,7,10,'#e8d9ad');
 txt(ctx,'TAKEN '+s.conquered+'/5',374,8,8,'#d8b6df','right');
 box(ctx,MAP.x-1,MAP.y-1,MAP.w+2,MAP.h+2,'#b29462','#6a785b');
 ctx.save();ctx.translate(MAP.x,MAP.y);ctx.beginPath();ctx.rect(0,0,MAP.w,MAP.h);ctx.clip();
 paintTerrain(ctx);drawClaims(ctx,s);drawRoute(ctx,s);for(const t of s.territories)drawNode(ctx,t,s,options.time);
 // Frontier territory title is tucked into a quiet coastal corner.
 txt(ctx,'THE ALDER KINGDOM',4,2,8,'#e9dfb3','left');
 ctx.restore();panel(ctx,s,options);
 fill(ctx,6,195,372,15,'#302935');fill(ctx,6,195,372,1,'#a38158');
 stateBadge(ctx,10,198,'conquered');txt(ctx,'TAKEN',21,198,7,'#e0c0e4');
 stateBadge(ctx,63,198,'current');txt(ctx,'TARGET',74,198,7,'#f4d58f');
 stateBadge(ctx,124,198,'locked');txt(ctx,'LOCKED',135,198,7,'#c0c2b4');
 txt(ctx,'ARROWS / STICK SELECT',190,197,7,'#d2c7b3');
 txt(ctx,'A / ENTER  •  TAP',375,197,7,'#f9dfac','right');
 ctx.restore();return true;
}
