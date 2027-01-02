import {HOLIDAY_DOORS} from './redwood-holiday-clearing.mjs';

export const REDWOOD_SITE=Object.freeze({
 id:'redwood-canopy',name:'Redwood Canopy',x:14640,y:4970,
 approach:{x:14528,y:5078},bounds:{left:14415,top:4240,right:15645,bottom:5250},
});
export const REDWOOD_LAKE=Object.freeze({id:'redwood-lake',name:'Redwood Lake',x:15142,y:5394,waterX:15253,waterY:5448});
export const REDWOOD_LAKE_BOUNDS=Object.freeze({left:15023,top:5250,right:15370,bottom:5485});

export const REDWOOD_HEIGHTS=[0,100,196,288,366];
export const redwoodPoint=(x,y)=>({x:x+REDWOOD_SITE.x,y:y+REDWOOD_SITE.y});

const circle=(x,y,rx,ry,height,kind)=>({...redwoodPoint(x,y),rx,ry,height,kind});
const platform=(tier,id,x,y,rx,ry)=>({tier,id,...redwoodPoint(x,y),rx,ry});
const segment=(tier,kind,ax,ay,bx,by,width)=>{
 const a=redwoodPoint(ax,ay),b=redwoodPoint(bx,by);
 return {tier,kind,a,b,width,length:Math.hypot(b.x-a.x,b.y-a.y)};
};

export const REDWOOD_TREES=[
 circle(146,17,34,24,346,'hollow'),
 circle(215,-132,31,22,371,'spire'),
 circle(385,-333,35,24,415,'spire'),
 circle(181,-490,37,25,461,'crown'),
 circle(-138,-393,27,20,302,'spire'),
 circle(505,-133,35,23,321,'spire'),
 circle(625,-256,31,23,290,'spire'),
 circle(701,-489,25,19,297,'spire'),
 circle(545,-544,32,25,352,'spire'),
 circle(331,-593,35,24,376,'spire'),
 circle(52,-608,27,19,343,'spire'),
 circle(-113,-558,35,21,370,'spire'),
 circle(-146,-172,30,23,286,'spire'),
 circle(10,154,29,21,288,'spire'),
 circle(827,-113,32,25,363,'spire'),
 circle(734,54,27,21,315,'spire'),
 circle(873,-321,33,24,356,'spire'),
 circle(792,-470,23,19,299,'spire'),
 circle(902,-498,24,19,301,'spire'),
 circle(469,-648,36,25,396,'spire'),
 circle(110,-286,29,21,310,'spire'),
 circle(-94,-291,32,22,290,'spire'),
 circle(105,178,26,20,278,'spire'),
 circle(694,-99,24,20,305,'spire'),
 circle(584,-369,26,20,305,'spire'),
 circle(452,368,30,22,329,'spire'),
 circle(565,334,25,17,285,'spire'),
 ...HOLIDAY_DOORS.map(portalDoor=>({x:portalDoor.x,y:portalDoor.y,rx:portalDoor.rx,ry:portalDoor.ry,
  height:portalDoor.height,kind:'spire',portalDoor})),
];

export const REDWOOD_BOULDERS=[
 circle(-145,36,36,23,41,'boulder'),circle(-104,64,25,17,25,'boulder'),
 circle(180,85,45,31,46,'boulder'),circle(350,-84,39,25,42,'boulder'),
 circle(331,-24,55,32,58,'den'),circle(473,39,29,22,32,'boulder'),
 circle(579,-12,47,30,53,'boulder'),circle(671,-341,45,31,48,'boulder'),
 circle(44,-522,35,21,31,'boulder'),circle(883,-224,54,30,55,'boulder'),
 circle(781,140,36,25,33,'boulder'),
];

export const REDWOOD_WALLS=[
 {a:redwoodPoint(-126,147),b:redwoodPoint(-53,147),width:10,height:28},
 {a:redwoodPoint(51,120),b:redwoodPoint(114,120),width:10,height:28},
 {a:redwoodPoint(114,120),b:redwoodPoint(140,96),width:10,height:28},
 {a:redwoodPoint(282,89),b:redwoodPoint(310,115),width:10,height:25},
 {a:redwoodPoint(310,115),b:redwoodPoint(394,112),width:10,height:25},
 {a:redwoodPoint(645,-34),b:redwoodPoint(713,-65),width:10,height:22},
];

export const REDWOOD_MILL=Object.freeze({
 ...redwoodPoint(785,220),height:148,kind:'mill',
 foundation:Object.freeze({left:-53,top:-33,right:55,bottom:17}),
});
export const REDWOOD_LOG=circle(761,-218,56,19,40,'log');
export const REDWOOD_BEAR=redwoodPoint(337,29);
export const REDWOOD_TRAILS=[
 [[-225,131],[-112,108],[-57,88],[-23,67],[11,52],[54,50],[99,49],[146,56]],
 [[146,56],[182,37],[196,-9],[199,-50],[215,-96]],
 [[116,-35],[166,23],[229,50],[275,70],[335,39],[402,59],[533,48],[613,11],[694,-20],[764,-52],[822,-119],[834,-224]],
 [[215,-105],[252,-181],[277,-229],[346,-263],[423,-273],[495,-319],[522,-408],[482,-480],[423,-514]],
 [[335,39],[393,97],[450,133],[480,173],[481,229],[466,284],[477,356],[502,424]],
 [[481,229],[591,259],[683,252],[750,263],[785,251]],
].map(trail=>trail.map(([x,y])=>redwoodPoint(x,y)));

export const REDWOOD_DECKS=[
 platform(1,'first-hollow',146,36,45,35),
 platform(1,'feather-bend',99,-43,33,26),
 platform(1,'bend-hollow',215,-119,50,39),
 platform(1,'fern-landing',276,-195,30,25),
 platform(1,'rook-perch',83,-140,38,30),
 platform(2,'bend-upper',215,-114,53,41),
 platform(2,'split-oak',284,-210,36,33),
 platform(2,'third-hollow',385,-318,58,43),
 platform(2,'side-nest',471,-268,42,33),
 platform(2,'hemlock',306,-313,37,32),
 platform(3,'third-upper',385,-312,62,44),
 platform(3,'bridge-turn',314,-392,54,43),
 platform(3,'village',180,-474,104,78),
 platform(3,'owl-house',50,-445,57,47),
 // Branch the inhabited landing into a wider village with its own satellite roosts.
 platform(3,'west-roost',-92,-400,50,39),
 platform(3,'flower-turn',465,-410,44,35),
 platform(3,'blossom-roost',545,-544,58,44),
 platform(4,'crown-top',181,-470,46,36),
 platform(4,'crown-outlook',119,-541,34,29),
];

export const REDWOOD_SPANS=[
 segment(1,'bridge',146,36,99,-43,23),
 segment(1,'bridge',100,-38,204,-104,20),
 segment(1,'branch',215,-119,276,-195,22),
 segment(1,'branch',99,-43,83,-140,18),
 segment(2,'branch',215,-114,284,-210,22),
 segment(2,'bridge',284,-210,385,-318,17),
 segment(2,'branch',385,-318,471,-268,19),
 segment(2,'branch',284,-210,306,-313,19),
 segment(3,'branch',385,-312,314,-392,24),
 segment(3,'bridge',314,-392,180,-474,23),
 segment(3,'bridge',180,-474,50,-445,20),
 segment(3,'bridge',50,-445,-92,-400,20),
 segment(3,'bridge',385,-312,465,-410,21),
 segment(3,'bridge',465,-410,545,-544,21),
 segment(4,'branch',181,-470,119,-541,19),
];

const ladder=(lower,upper,ax,ay,bx,by)=>({lower,upper,a:redwoodPoint(ax,ay),b:redwoodPoint(bx,by)});
export const REDWOOD_HOLLOWS=[
 ladder(0,1,146,56,146,35),
 ladder(1,2,215,-106,215,-105),
 ladder(2,3,385,-305,385,-299),
 ladder(3,4,172,-487,181,-459),
];
export const REDWOOD_GUIDE=[
 [0,-96,101],[0,-57,88],[0,-23,67],[0,11,52],[0,54,50],[0,99,49],[0,146,56],
 [1,146,35],[1,123,-4],[1,99,-43],[1,128,-57],[1,174,-84],[1,215,-106],
 [2,215,-105],[2,248,-165],[2,284,-210],[2,330,-259],[2,385,-305],
 [3,385,-299],[3,346,-358],[3,314,-392],[3,252,-430],[3,180,-453],[3,172,-487],
].map(([tier,x,y])=>({tier,...redwoodPoint(x,y)}));

export const REDWOOD_HOMES=[
 {...redwoodPoint(162,-505),tier:3,kind:'cottage',width:76,depth:34,raised:9},
 {...redwoodPoint(52,-467),tier:3,kind:'owl',width:44,depth:23},
 {...redwoodPoint(228,-495),tier:3,kind:'bear',width:50,depth:28,raised:8},
];
export const REDWOOD_ELDER={...redwoodPoint(164,-452),tier:3,id:'elder',name:'Elder Bracken'};
export const REDWOOD_OWL={...redwoodPoint(45,-437),tier:3,id:'owl',name:'Wrenwood'};
export const REDWOOD_RESIDENT={...redwoodPoint(204,-456),tier:3,id:'resident',name:'Sorrel'};
export const REDWOOD_SHARDS=[
 [1,87,-152],[1,279,-186],[2,298,-309],
 [2,474,-259],[3,47,-429],[4,113,-543],
].map(([tier,x,y],i)=>({tier,...redwoodPoint(x,y),id:i+1}));
export const REDWOOD_RELIC={...redwoodPoint(108,-551),tier:4,id:'relic'};

export function inRedwood(site,x,y,pad=0){
 const b=site.bounds;
 return x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
}

export function redwoodLakeBankAt(x,y,pad=0){
 const b=REDWOOD_LAKE_BOUNDS;
 return x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
}

export function redwoodClearsScenery(prop){
 const y=prop.rootY??prop.y;
 return inRedwood(REDWOOD_SITE,prop.x,y,16)||redwoodLakeBankAt(prop.x,y)&&redwoodPathDistance(prop.x,y)<64;
}

export const redwoodDistance=(x,y,a,b)=>Math.sqrt(redwoodDistanceSquared(x,y,a,b));
function redwoodDistanceSquared(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
 const t=l?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/l)):0;
 return (x-a.x-dx*t)**2+(y-a.y-dy*t)**2;
}

const ellipseHit=(x,y,o,pad)=>((x-o.x)/Math.max(1,o.rx+pad))**2+((y-o.y)/Math.max(1,o.ry+pad))**2<1;
const groundSolids=[...REDWOOD_TREES,...REDWOOD_BOULDERS];

const surfaces=REDWOOD_HEIGHTS.map((_,tier)=>({
 decks:REDWOOD_DECKS.filter(deck=>deck.tier===tier),spans:REDWOOD_SPANS.filter(span=>span.tier===tier),
}));

export function redwoodDeckAt(tier,x,y,pad=0){
 const surface=surfaces[tier];
 if(!surface||tier===0)return false;
 return surface.decks.find(o=>ellipseHit(x,y,o,pad))||
  surface.spans.find(o=>redwoodDistanceSquared(x,y,o.a,o.b)<(Math.max(1,o.width+pad))**2)||false;
}

export function redwoodDockingDeck(span,end){
 const point=end===0?span.a:span.b;
 return surfaces[span.tier].decks.find(deck=>ellipseHit(point.x,point.y,deck,0));
}

// Keep both thresholds inside their landings, but stop the bridge at the planked deck edge.
export function redwoodBridgeThresholds(span){
 const limits=[0,1].map(end=>{
  const deck=redwoodDockingDeck(span,end);if(!deck)return end;
  let inside=end,outside=1-end;
  const a=span.a,b=span.b,hit=t=>ellipseHit(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,deck,-5);
  if(hit(outside))return outside;
  for(let step=0;step<11;step++){const t=(inside+outside)/2;if(hit(t))inside=t;else outside=t;}
  return inside;
 });
 if(limits[0]>=limits[1]){const mid=(limits[0]+limits[1])*.5;return [mid,mid];}return limits;
}

export function redwoodGroundBlocked(x,y,radius=0,height=0){
 if(!inRedwood(REDWOOD_SITE,x,y,radius)&&!redwoodLakeBankAt(x,y,radius))return false;
 const mill=REDWOOD_MILL,base=mill.foundation;
 if(height<mill.height&&x>mill.x+base.left-radius&&x<mill.x+base.right+radius&&
  y>mill.y+base.top-radius&&y<mill.y+base.bottom+radius)return true;
 if(groundSolids.some(o=>height<o.height&&ellipseHit(x,y,o,radius)))return true;
 if(REDWOOD_WALLS.some(o=>height<o.height&&redwoodDistanceSquared(x,y,o.a,o.b)<(o.width+radius)**2))return true;
 const logDx=Math.abs(x-REDWOOD_LOG.x),logDy=Math.abs(y-REDWOOD_LOG.y);
 return height<REDWOOD_LOG.height&&logDx<61+radius&&logDy<19+radius&&logDy>12-radius;
}

// One shared landing rail plan serves native art, collision and safe restore.
const landingRailPlans=new WeakMap();
export function redwoodGuardKeepsOpening(deck,[x,y]){
 return REDWOOD_SPANS.every(span=>{
  if(span.tier!==deck.tier)return true;
  const other=redwoodDockingDeck(span,0)===deck?span.b:redwoodDockingDeck(span,1)===deck?span.a:null;
  if(!other)return true;
  const vx=other.x-deck.x,vy=other.y-deck.y;
  return (vx*x+vy*y)/(Math.hypot(x,y)*Math.hypot(vx,vy))<.79;
 });
}
export function redwoodLandingFrontSegments(deck){
 let result=landingRailPlans.get(deck);if(result)return result;
 const {rx,ry}=deck,sectors=[[[-.88,.36],[-.69,.60],[-.43,.82]],[[-.28,.88],[0,.96],[.28,.88]],[[.43,.82],[.69,.60],[.88,.36]]];
 result=deck.tier===3?sectors.map(s=>s.map(([u,v])=>[u*rx,v*ry])).filter(points=>points.every(p=>redwoodGuardKeepsOpening(deck,p))):[];
 landingRailPlans.set(deck,result);return result;
}
export function redwoodLandingRailBlocked(tier,x,y,radius=0,from=null){
 if(tier!==3)return false;
 for(const deck of surfaces[3].decks){if(Math.abs(x-deck.x)>deck.rx+radius+7||Math.abs(y-deck.y)>deck.ry+radius+7)continue;
  for(const points of redwoodLandingFrontSegments(deck))for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
   const dist=(u,v)=>{const px=u-deck.x-a[0],py=v-deck.y-a[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(l||1)));return (px-dx*t)**2+(py-dy*t)**2;};
   const next=dist(x,y),r=(radius+2)**2;if(next>=r)continue;
   if(from&&dist(from.x,from.y)<r&&next>=dist(from.x,from.y))continue;return true;
  }
 }return false;
}
export function redwoodHomeBlocked(tier,x,y,radius=0){
 return REDWOOD_HOMES.some(home=>tier===home.tier&&Math.abs(x-home.x)<home.width/2+radius&&
  y>home.y-home.depth-radius&&y<home.y+radius);
}

export function redwoodPathDistance(x,y){
 if(!inRedwood(REDWOOD_SITE,x,y,50)&&!redwoodLakeBankAt(x,y,50))return Infinity;
 let answer=Infinity;
 for(const trail of REDWOOD_TRAILS)for(let i=1;i<trail.length;i++)answer=Math.min(answer,redwoodDistanceSquared(x,y,trail[i-1],trail[i]));
 return Math.sqrt(answer);
}
