import {drawJungleFern} from './fern-art.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawRedwoodForestFloor,prepareRedwoodFloor,redwoodUnderstory} from './redwood-forest-floor-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {
 REDWOOD_BOULDERS,REDWOOD_DECKS,REDWOOD_ELDER,REDWOOD_HEIGHTS,REDWOOD_HOLLOWS,REDWOOD_HOMES,
 REDWOOD_LAKE,REDWOOD_LAKE_BOUNDS,REDWOOD_LOG,REDWOOD_MILL,REDWOOD_OWL,REDWOOD_RELIC,
 REDWOOD_RESIDENT,REDWOOD_SHARDS,REDWOOD_SITE,REDWOOD_SPANS,REDWOOD_TREES,REDWOOD_WALLS,
 inRedwood,redwoodDeckAt,redwoodPoint,
} from './redwood-layout.mjs';
import {
 drawRedwoodBear,drawRedwoodBird,drawRedwoodOwlResident,drawRedwoodResident,
 drawRedwoodRaptorShadow,drawRedwoodSkyBird,drawRedwoodSquirrel,
 redwoodBearActor,redwoodBirds,redwoodSkyBirds,redwoodSquirrels,
} from './redwood-fauna-art.mjs';
import {redwoodLadyVisible,redwoodRelicVisible,redwoodShardFound} from './redwood-quest.mjs';
import {redwoodGuideActor,redwoodTier} from './redwood-traversal.mjs';
import {drawRedwoodTree,drawRedwoodTreeCollar,redwoodTreeReveal,redwoodTreeCrownWidth} from './redwood-tree-art.mjs';
import {drawRedwoodDepthObject,drawRedwoodMovingSubject} from './redwood-depth-art.mjs';
import {drawRedwoodCrossing,drawRedwoodHouse,drawRedwoodLanding,redwoodBridgeRails,redwoodLandingFrontRail} from './redwood-village-art.mjs';
import {drawRedwoodMillYard,drawRedwoodWindmill} from './redwood-windmill-art.mjs';
import {drawRedwoodRaisedPool} from './redwood-lighting.mjs';
import {drawRedwoodClimbMarker,drawRedwoodLandingWayfinding,drawRedwoodSpanWayfinding} from './redwood-wayfinding-art.mjs';
import {drawTwilightGroundPlant,drawTwilightPlantWisps} from './twilight-environment-art.mjs';

const wood={outline:'#3a2b2a',shade:'#59372e',body:'#83513b',light:'#ae7750',glint:'#cc9565'};
const greens=['#526145','#65714a','#717851','#8d8f57'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,a,b,width)=>pixelLine(c,{x,y},{x:a,y:b},color,width);
const hash=(x,y)=>{
 let n=Math.imul(Math.round(x),374761393)^Math.imul(Math.round(y),668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
};
const visible=(b,x,y,pad)=>x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
const intersects=(a,b,pad=0)=>a.right>=b.left-pad&&a.left<=b.right+pad&&a.bottom>=b.top-pad&&a.top<=b.bottom+pad;
const tierViewer=(g,party,owners)=>redwoodTier(g.trainTest,party.find(p=>owners?.includes(p.id))||party[0]||{});
const treeViews=new WeakMap();
const minOpacity={wood:.17,rear:.36,front:.14};
const localViewers=(party,owners)=>party.filter(p=>!p.room&&p.hp>0&&!p.spectator&&!p.disconnected&&!p.lobbyDisconnected&&
 (!owners?.length||owners.includes(p.id)));
export const redwoodFocusTier=(g,party,owners)=>{
 const viewers=localViewers(party,owners);
 return viewers.length?Math.min(...viewers.map(p=>redwoodTier(g.trainTest,p))):tierViewer(g,party,owners);
};
const lakePlants=[
 [15112,5330],[15159,5353],[15179,5366],[15205,5370],[15196,5398],[15206,5414],
 [15237,5380],[15254,5389],[15294,5378],[15335,5387],[15353,5396],
];
const spectralFlora=new WeakMap(redwoodUnderstory.filter(p=>p.kind==='fern'||p.kind.includes('agaric')||p.kind.includes('porcini'))
 .map(p=>[p,{...p}]));

function shadow(c,p,rx,ry,color){
 poly(c,color,[[p.x-rx,p.y-ry*.25],[p.x-rx*.7,p.y-ry*.82],[p.x+rx*.47,p.y-ry],
  [p.x+rx,p.y-ry*.35],[p.x+rx*.86,p.y+ry*.53],[p.x+rx*.17,p.y+ry],
  [p.x-rx*.77,p.y+ry*.56]]);
}

function drawSunPatch(c,x,y,rx,ry,amount,time){
 if(amount<=.02)return;
 c.save();c.globalAlpha*=amount;
 c.save();
 c.translate(x-rx*.29,y-ry*.48);
 c.transform(1,0,.46,1,0,0);
 c.scale(1,ry*1.63/(rx*.45));
 const spread=rx*.45,light=c.createRadialGradient(0,0,0,0,0,spread);
 light.addColorStop(0,'#fce2922a');light.addColorStop(.42,'#f1d58d17');light.addColorStop(1,'#f1d58d00');
 c.fillStyle=light;c.fillRect(-spread,-spread,spread*2,spread*2);
 c.restore();
 for(let i=0;i<26;i++){
  const dx=hash(i,52)*2-1,dy=hash(i,76)*2-1;
  if(dx*dx+dy*dy>1)continue;
  const sway=Math.sin(time*.58+i*.5)*4;
  rect(c,i%3===0?'#efd69436':'#ffe8a82a',x+rx*dx+sway,y+ry*dy+sway*.4,5+i%11,2+i%5);
 }
 c.restore();
}

function drawReeds(c,x,y,i,time){
 const tint=['#475d45','#61764e','#8a8f59','#a49e69'];
 for(let j=0;j<7;j++){
  const dx=j*3-9,tip=12+(j*7+i*3)%16,swing=Math.sin(time*.9+i+j)*2;
  line(c,tint[j%4],x+dx,y,x+dx*1.55+swing,y-tip,2);
  if(j%3===0)rect(c,'#a79067',x+dx*1.55+swing-1,y-tip-3,3,4);
 }
}

export function drawRedwoodGround(c,g,bounds,party,owners,daylight){
 prepareRedwoodFloor(bounds);
 if(!intersects(REDWOOD_SITE.bounds,bounds,78)&&!intersects(REDWOOD_LAKE_BOUNDS,bounds,38))return;
 const time=g.time,tier=tierViewer(g,party,owners);
 if(intersects(REDWOOD_SITE.bounds,bounds,54))drawRedwoodForestFloor(c,bounds,redwoodFocusTier(g,party,owners));
 c.save();
 c.globalAlpha*=tier?.67:1;
 if(visible(bounds,REDWOOD_MILL.x,REDWOOD_MILL.y,130))drawRedwoodMillYard(c,REDWOOD_MILL,time);
 for(const [dx,dy,rx,ry] of [[178,-19,128,68],[570,-320,124,75],[166,-507,163,96],[21,-81,106,55]]){
  const p=redwoodPoint(dx,dy);if(visible(bounds,p.x,p.y,190))drawSunPatch(c,p.x,p.y,rx,ry,daylight,time);
 }
 const [raptor]=redwoodSkyBirds(time);
 if(visible(bounds,raptor.x,raptor.y,170))drawRedwoodRaptorShadow(c,raptor,daylight);
 for(const tree of REDWOOD_TREES){
  if(!visible(bounds,tree.x,tree.y,72))continue;
  shadow(c,{x:tree.x+5,y:tree.y+7},tree.rx*1.12,tree.ry*.68,'#242b2060');
  shadow(c,{x:tree.x+3,y:tree.y+4},tree.rx*.88,tree.ry*.47,'#221f1848');
 }
 for(let i=0;i<lakePlants.length;i++){
  const [x,y]=lakePlants[i];
  if(!visible(bounds,x,y,32))continue;
  shadow(c,{x,y},13,5,'#52624c5c');drawReeds(c,x,y,i,time);
 }
 if(visible(bounds,REDWOOD_LAKE.x,REDWOOD_LAKE.y,155)){
  for(const [x,y,w] of [[-15,-4,18],[2,-16,14],[19,-12,11],[27,2,13],[-29,4,14],[-37,-12,9]]){
   const base={x:REDWOOD_LAKE.x+x,y:REDWOOD_LAKE.y+y};
   shadow(c,base,w,5,'#675b4f');
   rect(c,'#b4a58a',base.x-w*.7,base.y-5,w,3);
  }
 }
 if(tier&&intersects(REDWOOD_SITE.bounds,bounds)){
  const viewer=party.find(p=>owners?.includes(p.id))||party[0];
  const farY=viewer.y-REDWOOD_HEIGHTS[tier]+90;
  const soft=c.createLinearGradient(0,farY-350,0,farY+250);
  soft.addColorStop(0,'#5975605a');soft.addColorStop(.54,'#61795a3c');soft.addColorStop(1,'#70846804');
  c.globalAlpha=1;c.fillStyle=soft;c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 }
 c.restore();
}

function drawHollow(c,x,y,size=1){
 c.save();c.translate(x,y);c.scale(size,size);
 poly(c,wood.outline,[[-12,0],[-11,-15],[-7,-25],[0,-29],[8,-25],[11,-17],[13,0],[7,3],[-8,3]]);
 poly(c,'#262827',[[-9,1],[-8,-15],[-4,-25],[0,-26],[6,-22],[8,-15],[9,1]]);
 line(c,wood.light,-11,-7,-6,-22,2);line(c,wood.body,9,-16,11,-3,2);
 rect(c,'#a7774d',-10,0,22,2);
 c.restore();
}

function drawBoulder(c,rock){
 const {x,y,rx,ry,height:h}=rock;
 const palette=['#474c40','#626656','#7b7b66','#98937c','#b1aa90','#c5bda0'];
 const n=(hash(x,y)-.5)*.28,shoulder=hash(y,x)*.14;
 const shape=(color,points)=>poly(c,color,points.map(([px,py])=>[px*rx,py<0?py*h:py*ry]));
 shadow(c,{x:x+3,y:y+3},rx*1.02,ry*.81,'#292f244f');
 shadow(c,{x,y:y+2},rx*.77,ry*.53,'#30352949');
 c.save();c.translate(x,y);
 shape(palette[0],[[-1,-.06],[-.94,-.38],[-.71,-.5-shoulder],[-.59+n,-.85],[-.23+n,-1],
  [.26+n,-.89],[.59,-.88+shoulder],[.86,-.59],[1,-.27],[.91,.22],[.61,.56],[.18,.58],
  [-.08,.42],[-.45,.56],[-.82,.32]]);
 shape(palette[2],[[-.94,-.08],[-.9,-.37],[-.67,-.53-shoulder],[-.56+n,-.82],[-.23+n,-.95],
  [.29+n,-.86],[.56,-.83+shoulder],[.81,-.57],[.94,-.23],[.87,.16],[.58,.42],[.18,.49],[-.49,.48],[-.79,.24]]);
 shape(palette[3],[[-.9,-.37],[-.64,-.5-shoulder],[-.49,-.54],[-.25,-.48],[-.13,-.44],
  [.05,-.22],[-.1,.26],[-.39,.43],[-.74,.24],[-.85,.13]]);
 shape(palette[4],[[-.64,-.5-shoulder],[-.54+n,-.82],[-.23+n,-.95],[.14+n,-.85],
  [.58,-.82+shoulder],[.54,-.7],[.36,-.59],[.16,-.54],[-.2,-.6],[-.42,-.51]]);
 shape(palette[5],[[-.5+n,-.81],[-.21+n,-.91],[.15+n,-.84],[.28,-.8],[.07,-.79],
  [-.18,-.83],[-.37,-.73]]);
 shape(palette[1],[[.55,-.7],[.65,-.72+shoulder],[.81,-.57],[.94,-.23],[.87,.16],
  [.58,.42],[.18,.49],[.34,.15],[.31,-.11],[.44,-.28]]);
 shape(palette[1],[[-.3+n,-.87],[-.22,-.74],[-.14,-.68],[-.23,-.56],[-.17,-.46],
  [.02,-.34],[.09,-.17],[.02,-.25],[-.18,-.38],[-.29,-.55],[-.2,-.68]]);
 shape('#555d47',[[-.79,.13],[-.68,.14],[-.55,.28],[-.36,.22],[-.3,.28],[-.17,.24],
  [-.13,.37],[-.41,.45],[-.72,.34]]);
 shape('#68784f',[[-.76,.13],[-.64,.17],[-.52,.28],[-.38,.24],[-.31,.28],[-.18,.26],
  [-.23,.34],[-.48,.37],[-.68,.29]]);
 for(let i=0;i<9;i++){
  const px=(-.61+hash(x,i)*.94)*rx,py=-h*(.21+hash(i,y)*.26),w=2+i%4;
  rect(c,i%3?palette[i%2?2:3]:'#777c55',px,py,w+i%2,1);
  if(i%3===0)rect(c,'#9b9b6d',px+1,py+1,w-1,1);
 }
 if(rock.kind==='den'){
  poly(c,palette[3],[[-25,11],[-24,-3],[-21,-15],[-10,-25],[0,-27],[13,-21],[22,-10],[26,12],[19,14],[13,-3],[-10,-5],[-17,15]]);
  poly(c,'#342c29',[[-23,14],[-22,1],[-17,-13],[-8,-22],[2,-22],[12,-17],[19,-5],[22,13]]);
  poly(c,'#262820',[[-17,13],[-15,0],[-10,-12],[-3,-17],[5,-18],[12,-13],[16,0],[17,13]]);
 }
 for(const [dx,dy] of [[-.8,.3],[-.49,.47],[.64,.38]]){
  const px=dx*rx,py=dy*ry;
  line(c,'#48603c',px,py+2,px-4,py-4,2);
  line(c,'#66714d',px,py+1,px+(dx>0?6:3),py-5,2);
 }
 c.restore();
}

function drawWall(c,o){
 const {a,b,width,height}=o;
 const length=Math.hypot(b.x-a.x,b.y-a.y),u=(b.x-a.x)/length,v=(b.y-a.y)/length;
 const pos=(distance,z,front=0)=>[a.x+distance*u-front*v,a.y+distance*v+front*u-z];
 const courses=['#777461','#87816b','#8d8975','#6f6d5c','#a09a81'];
 const mortar='#58594b',foot='#454a3d';
 poly(c,'#282f235c',[pos(-8,-2,width+1),pos(length+5,-2,width+1),pos(length+10,-6,width+6),pos(-6,-7,width+6)]);
 poly(c,foot,[pos(0,1,-width),pos(0,1,width),pos(0,height,width),pos(0,height,-width)]);
 poly(c,mortar,[pos(0,0,width),pos(length,0,width),pos(length,height,width),pos(0,height,width)]);
 for(let row=0;row<3;row++){
  const lane=height/3;
  for(let left=row===1?-8:0,index=0;left<length;index++){
   const right=left+11+hash(a.x+index,b.y+row)*13;
   const l=Math.max(0,left),r=Math.min(length,right-1.6),low=row*lane+.6,
    high=(row+1)*lane-(.6+hash(a.y+row,index)*2.3);
   left=right;
   if(r-l<3)continue;
   poly(c,courses[(row+index*3)%courses.length],[pos(l,low+1,width),pos(l-.2,high-2,width),
    pos(l+1.4,high,width),pos(r-1,high+.5,width),pos(r,high-1.5,width),
    pos(r-.1,low+1,width),pos(r-2,low,width),pos(l+2,low,width)]);
   line(c,courses[(row+index*3)%courses.length===4?2:4],...pos(l+2,high-1,width),...pos(r-2,high-1,width));
   if(index%2===1)line(c,mortar,...pos(l+2,low+1,width),...pos(l+(r-l)*.5,low+1,width));
   if((row+index)%3===1)line(c,'#797e53',...pos(l+1,low+2,width),...pos(Math.min(r,l+5),low+2,width),2);
  }
 }
 poly(c,foot,[pos(0,height,width),pos(length,height,width),pos(length,height,-width),pos(0,height,-width)]);
 for(let left=-1,index=0;left<length;index++){
  const right=Math.min(length+1,left+13+hash(b.x,index)*12),high=height+hash(b.y,index)*3.1,
   edge=width+1+hash(index,a.x)*2.8;
  poly(c,mortar,[pos(left,height-2,edge),pos(right,height-2,edge),pos(right,high,edge),pos(left,high,edge)]);
  poly(c,courses[(index+2)%4],[pos(left,high,edge),pos(right-1.1,high,edge-1),
   pos(right,high,-width+1),pos(right-2,high,-width-1),pos(left+3,high,-width-1),pos(left,high,-width+1)]);
  line(c,courses[4],...pos(left+1,high,edge-1),...pos(right-3,high,edge-1));
  if(index%2===0)line(c,'#737d52',...pos(left+4,high,edge-8),...pos(right-4,high,edge-10),2);
  left=right;
 }
 for(const end of [0,length]){
  const [x,y]=pos(end,0,width-2);
  const lift=height+5+Math.floor(hash(x,y)*3);
  poly(c,foot,[[x-7,y+1],[x-8,y-lift+4],[x-4,y-lift],[x+4,y-lift],[x+9,y-lift+4],[x+8,y-1],[x+2,y+3]]);
  for(let i=0;i<3;i++){
   const base=y-i*lift/3,top=y-(i+1)*lift/3+1,l=x-6+(i%2),r=x+5-i%2;
   poly(c,courses[1+i%2],[[l,base],[l,top+2],[l+2,top],[r,top+1],[r,base+1],[l+2,base+1]]);
   poly(c,courses[3],[[r,base+1],[r,top+1],[r+2,top-1],[r+2,base-1]]);
   line(c,courses[4],l+2,top+2,r-2,top+2);
  }
  poly(c,courses[4],[[x-9,y-lift+1],[x-6,y-lift-3],[x+5,y-lift-3],[x+9,y-lift],
   [x+6,y-lift+3],[x-7,y-lift+3]]);
  line(c,courses[0],x-7,y-lift+3,x+6,y-lift+3,2);
  line(c,'#737e55',x-5,y-lift+1,x+2,y-lift+2,2);
 }
}

function drawFallenLog(c){
 const {x,y}=REDWOOD_LOG;
 c.save();c.translate(x,y);
 poly(c,wood.outline,[[-59,9],[-60,-25],[-47,-39],[33,-36],[57,-28],[63,-9],[53,14],[-37,14]]);
 poly(c,wood.body,[[-58,-20],[-43,-34],[31,-33],[49,-27],[56,-11],[43,8],[-40,9]]);
 for(let i=0;i<10;i++)line(c,i%2?wood.shade:wood.light,-47+hash(i,7)*21,-28+i*3,42+hash(i,8)*12,-24+i*2,2);
 poly(c,greens[0],[[-46,-27],[-46,-35],[-23,-38],[-15,-34],[5,-37],[13,-33],[30,-36],[47,-31],[45,-26],[18,-26],[-11,-31]]);
 poly(c,wood.light,[[-59,5],[-62,-15],[-57,-28],[-49,-31],[-38,-25],[-34,-13],[-37,7],[-49,12]]);
 poly(c,'#2b2b27',[[-56,8],[-58,-13],[-54,-23],[-48,-25],[-43,-19],[-40,-9],[-42,9]]);
 c.restore();
}

function drawUnderstory(c,p,g,tier){
 c.save();c.globalAlpha*=tier?.82:1;
 shadow(c,p,p.size*.27,p.size*.09,'#27342659');
 if(p.kind==='fern')drawJungleFern(c,p,g.time,.45);
 else drawForestAsset(c,p,g.time,g);
 c.restore();
}

function drawShard(c,shard,time){
 const {x,y,tier,id}=shard,sy=y-REDWOOD_HEIGHTS[tier]-8+Math.sin(time*2+id)*3;
 c.save();c.translate(x,sy);
 const glow=c.createRadialGradient(0,0,1,0,0,20);
 glow.addColorStop(0,'#e9ce99b0');glow.addColorStop(1,'#e9ce9900');
 c.fillStyle=glow;c.fillRect(-20,-20,40,40);
 poly(c,'#815b76',[[-5,-4],[1,-11],[7,-2],[3,7],[-2,8]]);
 poly(c,'#f5a6b3',[[-3,-3],[1,-8],[5,-1],[2,5],[-2,6]]);
 poly(c,'#fff7cc',[[1,-8],[3,-3],[2,4],[0,1]]);
 for(let i=0;i<3;i++){
  const a=time*.8+i*2.1+id;rect(c,'#fff0b8',Math.cos(a)*(11+i*2),Math.sin(a)*(6+i),2,2);
 }
 c.restore();
}

function drawRelic(c,point,time){
 const x=point.x,y=point.y-REDWOOD_HEIGHTS[point.tier];
 shadow(c,{x,y},15,7,'#312d2a7d');
 rect(c,wood.outline,x-12,y-12,24,13);rect(c,wood.body,x-10,y-11,20,9);
 rect(c,wood.light,x-12,y-14,24,4);rect(c,'#b99561',x-3,y-9,6,5);
 rect(c,'#f0de9c',x-1,y-8+Math.sin(time*4),2,2);
}

function drawLakeLady(c,time){
 const {waterX:x,waterY:y}=REDWOOD_LAKE,bob=Math.round(Math.sin(time*1.45)*2);
 c.save();c.translate(x,y);
 const glow=c.createRadialGradient(0,-15,5,0,-15,68);
 glow.addColorStop(0,'#badbc18f');glow.addColorStop(.44,'#94d2c634');glow.addColorStop(1,'#94d2c600');
 c.fillStyle=glow;c.fillRect(-68,-83,136,136);
 for(let i=0;i<4;i++){
  const phase=(time*.35+i*.23)%1,span=10+31*phase;
  c.globalAlpha=(1-phase)*.7;
  line(c,'#cde0bb',-span,1+i,span,2+i,2);
 }
 c.globalAlpha=.96;c.translate(0,bob);
 poly(c,'#244c51',[[-25,-2],[-18,-12],[-11,-31],[-7,-37],[-10,-48],[-5,-57],[4,-58],[9,-51],
  [10,-38],[17,-30],[16,-21],[26,-4],[17,1],[-12,3]]);
 poly(c,'#699f9d',[[-22,-1],[-17,-12],[-9,-29],[-3,-34],[6,-36],[13,-28],[10,-19],[23,-4],[16,-1],[-10,0]]);
 poly(c,'#a4c6ad',[[-14,-6],[-10,-18],[-7,-28],[-1,-31],[4,-26],[0,-13],[-4,-2]]);
 poly(c,'#e2d6ad',[[-5,-51],[-2,-54],[5,-54],[7,-49],[5,-42],[0,-40],[-5,-44]]);
 poly(c,'#4e806f',[[-8,-48],[-7,-54],[-3,-58],[4,-57],[9,-53],[10,-47],[6,-49],[3,-54],[-2,-51],[-3,-47],[-6,-44]]);
 rect(c,'#365757',-3,-48,2,1);rect(c,'#365757',3,-48,2,1);
 line(c,'#e8e4b9',-2,-36,7,-35,1);rect(c,'#feedb7',2,-35,3,2);
 for(let i=0;i<7;i++){
  const phi=time*.6+i*2.4;
  rect(c,i%2?'#a6d5bc':'#ebebbe',Math.sin(phi)*27,-12-i*6+Math.cos(phi)*7,2,2);
 }
 c.restore();
}

function sceneObject(depth,paint,tier=0,mixed=false){return {depth,redwoodPaint:paint,redwoodTier:tier,redwoodMixed:mixed};}
const landingDepth=deck=>deck.y-deck.ry-32+deck.tier;
const crossingDepth=span=>Math.min(span.a.y,span.b.y)-85+span.tier;
const supportDepth=support=>support.a?crossingDepth(support):landingDepth(support);

function groundDetailDepth(viewTier,p,height,radius){
 if(!viewTier)return p.y;
 const ground=p.y+REDWOOD_HEIGHTS[viewTier];
 const under=[0,.5,1].map(level=>redwoodDeckAt(viewTier,p.x,ground-height*level,radius)).filter(Boolean);
 return under.reduce((depth,support)=>Math.min(depth,supportDepth(support)-.1),p.y);
}

function treeLift(t,p){
 return (p.trainGround||REDWOOD_HEIGHTS[redwoodTier(t,p)]||0)+(p.jumpHeight||0);
}

function viewFades(view,g,owners,time){
 const key=owners?.slice().sort().join(',')||'';
 let state=treeViews.get(view);
 if(!state||state.game!==g||state.key!==key||time<state.last||time-state.last>1){
  state={game:g,key,last:time,trees:new WeakMap()};treeViews.set(view,state);
 }
 state.last=time;
 return state.trees;
}

function fadeTreeLayer(treeStates,tree,part,reveal,dt){
 let treeState=treeStates.get(tree);
 if(!treeState){treeState={};treeStates.set(tree,treeState);}
 const prior=treeState[part]||{wood:1,rear:1,front:1};
 const next={};
 for(const name of Object.keys(minOpacity)){
  const target=1-(1-minOpacity[name])*reveal[name];
  const weight=1-Math.exp(-Math.min(.075,Math.max(0,dt))/(target<prior[name]?.09:.17));
  const value=prior[name]+(target-prior[name])*weight;
  next[name]=Math.abs(value-target)<.003?target:value;
 }
 treeState[part]=next;
 return next;
}

export function redwoodSceneSubjects(g,party,owners,bounds,daylight,zoom,view=g,dt=1/60,lighting=null){
 if(zoom<.17||!intersects(REDWOOD_SITE.bounds,bounds,440)&&!intersects(REDWOOD_LAKE_BOUNDS,bounds,110))return [];
 const time=g.time,t=g.trainTest,viewTier=tierViewer(g,party,owners),viewer=party.find(p=>owners?.includes(p.id))||party[0];
 const sharpTier=redwoodFocusTier(g,party,owners),twilight=t.activeTwilightReality===true;
 const actors=localViewers(party,owners).filter(p=>!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming)
  .map(p=>({x:p.x,foot:p.y-treeLift(t,p),depth:p.y,lift:treeLift(t,p),tier:redwoodTier(t,p)}));
 const fades=viewFades(view,g,owners,time);
 const objects=[],add=(depth,paint,tier=0,mixed=false)=>objects.push(sceneObject(depth,paint,tier,mixed));
 for(const tree of REDWOOD_TREES){
  const crownWidth=redwoodTreeCrownWidth(tree)+10;
  if(tree.x<bounds.left-crownWidth||tree.x>bounds.right+crownWidth||tree.y<bounds.top-28||tree.y-tree.height>bounds.bottom+44)continue;
  const paintTree=(depth,part,rows={})=>{
   const alpha=fadeTreeLayer(fades,tree,part,redwoodTreeReveal(tree,actors,depth,rows.top,rows.bottom),dt);
   add(depth,c=>drawRedwoodTree(c,tree,alpha.wood,alpha.front,time,drawHollow,{...rows,rearOpacity:alpha.rear,viewTier:sharpTier,twilight}),0,true);
   return alpha;
  };
  const support=REDWOOD_DECKS.find(deck=>deck.tier===viewTier&&Math.abs(deck.x-tree.x)<17&&
   Math.abs(deck.y-tree.y)<deck.ry+6);
  if(support){
   // A landing covers timber below its attachment point. Upper wood remains a real occluder.
   const joint=tree.y-REDWOOD_HEIGHTS[viewTier]+4;
   paintTree(landingDepth(support)-.2,'lower',{top:joint});
   const upperDepth=Math.min(tree.y,support.y),alpha=paintTree(upperDepth,'upper',{bottom:joint});
   add(upperDepth-.01,c=>{c.save();c.globalAlpha*=alpha.wood;drawRedwoodTreeCollar(c,tree,REDWOOD_HEIGHTS[viewTier]);c.restore();},viewTier,true);
  }else{
   // For a high local view, a nearby tree's lower boughs belong below the
   // viewer's landing, even when that tree does not support this particular
   // deck. Only split overlapping trees; distant trees retain one pass.
   const high=sharpTier>0&&actors.filter(a=>a.tier>=sharpTier&&Math.abs(a.x-tree.x)<crownWidth+15&&a.foot>tree.y-tree.height-22&&a.foot-46<tree.y+22&&a.depth<=tree.y);
   if(high?.length){const joint=tree.y-REDWOOD_HEIGHTS[sharpTier]+4,lowerDepth=Math.min(tree.y,...high.map(a=>a.depth-.2));
    paintTree(lowerDepth,'high-lower',{top:joint});paintTree(tree.y,'high-upper',{bottom:joint});
   }else paintTree(tree.y,'all');
  }
 }
 for(const rock of REDWOOD_BOULDERS)if(visible(bounds,rock.x,rock.y,125))add(groundDetailDepth(viewTier,rock,rock.height,rock.rx*.8),c=>
  drawRedwoodDepthObject(c,rock,{left:rock.x-rock.rx*1.5-12,right:rock.x+rock.rx*1.5+12,top:rock.y-rock.height-30,bottom:rock.y+rock.ry+28},sharpTier,pen=>drawBoulder(pen,rock)));
 for(const wall of REDWOOD_WALLS)if(visible(bounds,wall.a.x,wall.a.y,130))add(Math.max(wall.a.y,wall.b.y)+7,c=>drawRedwoodDepthObject(c,wall,{left:Math.min(wall.a.x,wall.b.x)-20,top:Math.min(wall.a.y,wall.b.y)-55,right:Math.max(wall.a.x,wall.b.x)+20,bottom:Math.max(wall.a.y,wall.b.y)+18},sharpTier,pen=>drawWall(pen,wall)));
 if(visible(bounds,REDWOOD_MILL.x,REDWOOD_MILL.y,220))add(REDWOOD_MILL.y+20,c=>drawRedwoodWindmill(c,REDWOOD_MILL,time));
 if(visible(bounds,REDWOOD_LOG.x,REDWOOD_LOG.y,128))add(REDWOOD_LOG.y+13,c=>drawRedwoodDepthObject(c,REDWOOD_LOG,{left:REDWOOD_LOG.x-72,top:REDWOOD_LOG.y-48,right:REDWOOD_LOG.x+72,bottom:REDWOOD_LOG.y+20},sharpTier,pen=>drawFallenLog(pen)));
 for(const p of redwoodUnderstory)if(visible(bounds,p.x,p.y,54)){
  const flora=twilight?spectralFlora.get(p):null;
  add(groundDetailDepth(viewTier,p,p.size*.74,p.size*.24),c=>{
   if(!flora){drawRedwoodDepthObject(c,p,{left:p.x-p.size,top:p.y-p.size*1.5,right:p.x+p.size,bottom:p.y+p.size*.5},sharpTier,pen=>drawUnderstory(pen,p,g,0));return;}
   drawRedwoodDepthObject(c,flora,{left:p.x-36,top:p.y-52,right:p.x+36,bottom:p.y+13},sharpTier,
    pen=>drawTwilightGroundPlant(pen,flora));
   if(p.seed%3===0&&zoom>=.35)drawTwilightPlantWisps(c,flora,time,sharpTier);
  });
 }
 if(viewer&&viewTier<2){
  const bear=redwoodBearActor(time,viewer);
  if(visible(bounds,bear.x,bear.y,55))add(bear.y,c=>drawRedwoodMovingSubject(c,bear,sharpTier,pen=>drawRedwoodBear(pen,bear,time)));
 }
 for(const span of REDWOOD_SPANS){
  const x=(span.a.x+span.b.x)/2,y=(span.a.y+span.b.y)/2;
  if(!visible(bounds,x,y-REDWOOD_HEIGHTS[span.tier],span.length*.52+45))continue;
  add(crossingDepth(span),c=>{
   drawRedwoodCrossing(c,span,sharpTier-span.tier);drawRedwoodRaisedPool(c,span,view,lighting);drawRedwoodSpanWayfinding(c,span,sharpTier,time);
  },span.tier);
  if(span.kind==='bridge')for(const rail of redwoodBridgeRails(span,sharpTier-span.tier))add(rail.depth,rail.paint,span.tier);
 }
 for(const deck of REDWOOD_DECKS){
  const x=deck.x,y=deck.y-REDWOOD_HEIGHTS[deck.tier];
  if(visible(bounds,x,y,Math.max(119,deck.rx+45)))add(landingDepth(deck),c=>{
   drawRedwoodLanding(c,deck,sharpTier-deck.tier);drawRedwoodRaisedPool(c,deck,view,lighting);drawRedwoodLandingWayfinding(c,deck,sharpTier,time);
  },deck.tier);
  if(deck.tier===3&&visible(bounds,x,y,Math.max(119,deck.rx+45))){const rail=redwoodLandingFrontRail(deck,sharpTier-deck.tier);if(rail)add(rail.depth,rail.paint,deck.tier);}
 }
 for(const link of REDWOOD_HOLLOWS){const {lower,upper,a,b}=link;
  const up=viewTier===lower,down=viewTier===upper;
  if(!up&&!down)continue;
  const mouth=up?a:b,y=mouth.y-REDWOOD_HEIGHTS[viewTier]-5;
  // Paint on the near face of the trunk above its landing, behind an arriving walker.
  if(visible(bounds,mouth.x,y,65))add(mouth.y+(lower===3?5:-1),c=>{if(lower===3)drawRedwoodClimbMarker(c,link,viewTier,time);else drawHollow(c,mouth.x,y,up?.86:.72);},viewTier);
 }
 for(const home of REDWOOD_HOMES){
  if(visible(bounds,home.x,home.y-REDWOOD_HEIGHTS[home.tier],120))add(home.y+(home.kind==='cottage'?14:3),c=>drawRedwoodHouse(c,home,daylight,time,sharpTier-home.tier),home.tier);
 }
 for(const npc of [REDWOOD_ELDER,REDWOOD_OWL,REDWOOD_RESIDENT]){
  if(!visible(bounds,npc.x,npc.y-REDWOOD_HEIGHTS[npc.tier],55))continue;
  add(npc.y,c=>{
   shadow(c,{x:npc.x,y:npc.y-REDWOOD_HEIGHTS[npc.tier]+1},9,3,'#342b235a');
   if(npc===REDWOOD_OWL)drawRedwoodOwlResident(c,time);
   else drawRedwoodResident(c,npc,time);
  },npc.tier);
 }
 for(const bird of redwoodBirds(time)){
  const z=REDWOOD_HEIGHTS[bird.tier];
  if(visible(bounds,bird.x,bird.y-z,100)||visible(bounds,bird.nest.x,bird.nest.y-z,55))add(bird.y,c=>drawRedwoodBird(c,bird,time),bird.tier);
 }
 for(const bird of redwoodSkyBirds(time)){
  if(visible(bounds,bird.x,bird.y-bird.height,90))add(bird.y+900,c=>drawRedwoodSkyBird(c,bird,time),0,true);
 }
 const guide=viewer&&redwoodGuideActor(t,viewer);
 if(guide&&visible(bounds,guide.x,guide.y-REDWOOD_HEIGHTS[guide.tier],60))add(guide.y,c=>drawRedwoodSquirrel(c,guide,time),guide.tier);
 for(const squirrel of redwoodSquirrels(time)){
  if(visible(bounds,squirrel.x,squirrel.y-REDWOOD_HEIGHTS[squirrel.tier],40)){
   add(squirrel.y,c=>drawRedwoodSquirrel(c,squirrel,time,.59),squirrel.tier);
  }
 }
 for(const shard of REDWOOD_SHARDS){
  if(viewer&&redwoodShardFound(viewer,shard)||!visible(bounds,shard.x,shard.y-REDWOOD_HEIGHTS[shard.tier],40))continue;
  add(shard.y,c=>drawShard(c,shard,time),shard.tier);
 }
 if(viewer&&redwoodRelicVisible(viewer)&&visible(bounds,REDWOOD_RELIC.x,REDWOOD_RELIC.y-REDWOOD_HEIGHTS[4],48)){
  add(REDWOOD_RELIC.y,c=>drawRelic(c,REDWOOD_RELIC,time),4);
 }
 if(party.some(p=>redwoodLadyVisible(g,p))&&visible(bounds,REDWOOD_LAKE.waterX,REDWOOD_LAKE.waterY,75)){
  add(REDWOOD_LAKE.waterY,c=>drawLakeLady(c,time));
 }
 return objects;
}

export function drawRedwoodLight(c,bounds,time,daylight){
 if(!intersects(REDWOOD_SITE.bounds,bounds,140))return;
 c.save();
 for(const [dx,dy,span,length] of [[103,-147,55,124],[105,-650,58,132],[530,-518,48,150],[-48,84,69,166],[310,-228,72,159],[669,-348,55,140],[202,-443,44,111]]){
  const p=redwoodPoint(dx,dy);
  if(!visible(bounds,p.x,p.y,length))continue;
  c.save();c.translate(p.x,p.y);
  c.transform(1,0,.51,1,0,0);
  const shaft=c.createLinearGradient(0,-length,0,16);
  shaft.addColorStop(0,'#ffea9b00');shaft.addColorStop(.7,'#ffe69b20');shaft.addColorStop(1,'#fff4b100');
  c.fillStyle=shaft;c.globalAlpha=daylight*(.84+.14*Math.sin(time*.6+dx));
  c.fillRect(-span*.46,-length,span*.55,length+16);
  c.fillRect(span*.16,-length,span*.13,length+16);
  c.restore();
  for(let i=0;i<16;i++){
   const tick=(time*.04+hash(i,dx))%1;
   const envelope=Math.sin(Math.PI*tick);
   c.globalAlpha=daylight*envelope*.8;
   const x=p.x+69*tick+(hash(dy,i)-.5)*span,y=p.y-length+length*tick;
   rect(c,i%4===0?'#ffe2a77c':'#eacb8458',x,y,i%4===0?2:1,1);
  }
 }
 const fog=redwoodPoint(524,-486);
 if(visible(bounds,fog.x,fog.y,180)){
  const x=fog.x+Math.sin(time*.13)*35,y=fog.y;
  c.translate(x,y);c.scale(1,.23);
  const haze=c.createRadialGradient(0,0,12,0,0,180);
  haze.addColorStop(0,'#bac9ac27');haze.addColorStop(.68,'#a1bb9d15');haze.addColorStop(1,'#a1bb9d00');
  c.globalAlpha=.72;c.fillStyle=haze;c.fillRect(-180,-180,360,360);
 }
 c.restore();
}

export function drawRedwoodActorDapple(c,p,world,size,daylight,time=0){
 if(!inRedwood(REDWOOD_SITE,world.x,world.y)||daylight<.2)return;
 const gradient=hash(Math.floor((world.x+Math.sin(time*.58)*13)/31),Math.floor(world.y/29));
 if(gradient>.54)return;
 const lift=(p.jumpHeight||p.groundHeight||0),scale=size/43;
 c.save();c.translate(p.x,p.y-lift);c.scale(scale,scale);c.globalAlpha=daylight*.4;
 rect(c,'#f4e1a967',1,-26,3,2);rect(c,'#f5da985a',-3,-16,3,2);
 c.restore();
}

export function drawRedwoodSpeech(c,message,w,h,camera,time){
 if(!message)return;
 const source=message.speaker;
 if(source){
  const lady=source===REDWOOD_LAKE,x=lady?source.waterX:source.x;
  const y=lady?source.waterY-47+Math.round(Math.sin(time*1.45)*2):
   source.y-REDWOOD_HEIGHTS[source.tier]-(source===REDWOOD_OWL?22:15);
  const {x:cx,y:cy,zoom}=camera;
  const anchorX=w/2+(x-cx)*zoom,anchorY=h/2+(y-cy)*zoom;
  if(anchorX>=0&&anchorX<w&&anchorY>=0&&anchorY<h)return drawWorldSpeech(c,{text:message.text,
   name:message.person,anchorX,anchorY,width:w,height:h,maxWidth:222,page:Math.floor((time-message.started)/3)});
  return;
 }
 const width=Math.min(390,w-(w>=480?174:48));
 if(width<150)return;
 const words=message.text.split(' '),rows=[];
 c.save();c.font='13px system-ui';c.textBaseline='top';
 for(const word of words){
  const last=rows.at(-1);
  if(last&&c.measureText(last+' '+word).width<width-28)rows[rows.length-1]+=' '+word;
  else rows.push(word);
 }
 const x=Math.round((w-width)/2)-10,height=36+rows.length*18,y=h-height-29;
 rect(c,'#25302aee',x,y,width,height);rect(c,'#a8926a',x,y,width,2);rect(c,'#715d48',x,y+height-2,width,2);
 c.fillStyle='#ebc38c';c.font='650 13px system-ui';c.fillText(message.person,x+13,y+10);
 c.fillStyle='#f0e5cc';c.font='13px system-ui';rows.forEach((text,i)=>c.fillText(text,x+13,y+29+i*17));
 c.restore();
 return {x,y,w:width,h:height};
}
