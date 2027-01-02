// Original Eastwood chest, trail-map and protected search coordinates are untouched.
export const EASTWOOD_TOWER=Object.freeze({x:13476,y:5255,rx:65,ry:35,height:56});
export const EASTWOOD_STAIR=Object.freeze({x:13445,top:5280,bottom:5324,width:48,clear:32,height:EASTWOOD_TOWER.height});
export const EASTWOOD_BOUNDS=Object.freeze({left:13396,right:13684,top:5090,bottom:5330});
const T=EASTWOOD_TOWER,S=EASTWOOD_STAIR;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const region=(d)=>!!d?.wildLands&&!d.activeRoom;
const inCore=(x,y,p=0)=>x>=EASTWOOD_BOUNDS.left-p&&x<=EASTWOOD_BOUNDS.right+p&&y>=EASTWOOD_BOUNDS.top-p&&y<=EASTWOOD_BOUNDS.bottom+p;
const ellipse=(x,y,rx=T.rx,ry=T.ry)=>((x-T.x)/rx)**2+((y-T.y)/ry)**2;
const box=(x,y,a,r=0)=>Math.hypot(x-clamp(x,a.x-a.w/2,a.x+a.w/2),y-clamp(y,a.y-a.d,a.y))<r+.01;
const stair=(x,y,pad=0)=>Math.abs(x-S.x)<=S.width/2+pad&&y>=S.top-pad&&y<=S.bottom+pad;
const stairLane=(x,y,r=0)=>Math.abs(x-S.x)<=S.clear/2-Math.min(6,r*.55)&&y>=S.top-3-r&&y<=S.bottom+3+r;
const doorway=(x,y,r=0)=>Math.abs(x-(T.x+34))<=16-Math.min(5,r*.55)&&y>=T.y+10&&y<=T.y+T.ry+6;
export const EASTWOOD_WALLS=Object.freeze([
 {x:13554,y:5257,w:43,d:15,h:32,seed:1},
 {x:13589,y:5257,w:28,d:15,h:27,seed:2},
 {x:13633,y:5258,w:28,d:15,h:24,seed:3},
 {x:13657,y:5242,w:22,d:27,h:36,seed:4},
 {x:13659,y:5221,w:22,d:16,h:44,seed:5}
]);
const path=[[13716,5290],[13685,5300],[13656,5312],[13617,5316],[13578,5322],[13540,5326],[13504,5328],[13470,5331],[13445,5324]];
export function eastwoodTrailDistance(x,y){if(!inCore(x,y,55)&&!(x>=13650&&x<=13765&&y>=5260&&y<=5345))return Infinity;let best=Infinity;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);best=Math.min(best,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));}return best;}
export function eastwoodTrailCover(x,y){const d=eastwoodTrailDistance(x,y);if(!Number.isFinite(d))return 0;const edge=9+1.7*Math.sin(x*.13+y*.11)+1.3*Math.sin(x*.26-y*.18);return clamp((edge+4-d)/8,0,1);}
export function eastwoodClearsProp(p){if(!p||p.eastwoodPart)return false;if(/^wild-native:surface:forest:forest:8:3:ruin:[0-3]$/.test(p.id||''))return true;const x=p.x,y=p.rootY??p.y;if(!inCore(x,y,30))return false;const naturallySmall=/understory|tall_grass|bush|rock|fern|flower/.test(p.kind);if(!naturallySmall&&!/tree/.test(p.kind))return false;const r=naturallySmall?8:12;return ellipse(x,y,T.rx+r,T.ry+r)<=1||stair(x,y,r)||EASTWOOD_WALLS.some(w=>box(x,y,w,r))||naturallySmall&&eastwoodTrailCover(x,y)>.35;}
function P(part,x,y,width,depth,height,extra={}){
 const id='eastwood-lookout:'+part+':'+(extra.index??0),owner='prop:'+id;
 const volume=(x,y,rx,ry,maxZ,shape='box')=>({owner,x,y,rx,ry,minZ:0,maxZ,shape,opacity:1});
 let volumes=[];if(part==='tower'){volumes=[volume(T.x,T.y,T.rx,T.ry,T.height,'cylinder')];for(const angle of [-2.7,-1.7,-.7,.2,.96,2.7])volumes.push({...volume(T.x+(T.rx-5)*Math.cos(angle),T.y+(T.ry-3)*Math.sin(angle),11,6,T.height+18),minZ:T.height});}
 else if(part==='stairs')volumes=Array.from({length:8},(_,i)=>volume(S.x,S.bottom-(i+.5)*(S.bottom-S.top)/8,S.width/2,(S.bottom-S.top)/16,(i+1)*S.height/8+8));
 else if(part==='wall')volumes=[volume(x,y-depth/2,width/2,depth/2,height+7)];
 else if(part==='turn')volumes=[volume(x-8,y-13,20,16,43,'cylinder')];
 const cy=part==='tower'?T.y:y-depth/2;
 const lightGeometry={owner,x,y:cy,height,rx:width/2,ry:depth/2,tree:false,bush:false,volumes};
 return{id,kind:'forest_ruin',x,y,rootY:y,width,depth,height,size:Math.max(width,height+depth),seed:400+((extra.index??0)*23),shape:'eastwood:'+part,eastwoodPart:part,procedural:true,destructible:false,_biome:'forest',nativeSource:'forest',lightGeometry,...extra};
}
const parts=Object.freeze([
 P('tower',T.x,T.y+T.ry,138,76,70,{rootY:T.y+T.ry}),
 P('front',T.x,T.y+T.ry,138,76,76,{rootY:T.y+T.ry+4,eastwoodNoShadow:true}),
 P('stairs',S.x,S.bottom,54,S.bottom-S.top,68,{eastwoodStair:true}),
 P('beacon',T.x,T.y,39,26,92,{rootY:T.y+T.ry+2.1,eastwoodNoShadow:true}),
 ...EASTWOOD_WALLS.slice(0,3).map((w,i)=>P('wall',w.x,w.y,w.w,w.d,w.h,{index:i,wallSeed:w.seed})),
 P('turn',13656,5247,41,35,47,{index:4}),
 P('rubble',13535,5287,38,13,10,{index:0,eastwoodNoShadow:true}),P('rubble',13666,5281,28,14,12,{index:1,eastwoodNoShadow:true}),P('rubble',13404,5310,28,16,14,{index:2,eastwoodNoShadow:true})
]);
export const eastwoodArchitectureProps=d=>region(d)?parts:[];
function stairHeight(x,y){return stairLane(x,y)?Math.round(clamp((S.bottom-y)/(S.bottom-S.top),0,1)*8)/8*S.height:0;}
export function eastwoodSurfaceHeight(d,p,previous=p){if(!region(d)||!p||!inCore(p.x,p.y,15)||p.trainRide||p.room||p.vehicleId)return 0;const v=stairHeight(p.x,p.y);if(v>0)return v;const inside=ellipse(p.x,p.y,T.rx-8,T.ry-6)<=1;if(inside&&((p.trainGround||0)>=T.height-8||stairHeight(previous.x,previous.y)>=T.height-8||previous===p&&!doorway(p.x,p.y)))return T.height;return 0;}
export function eastwoodBlocked(d,x,y,r=8,from=null,height=0){if(!region(d)||!inCore(x,y,r+8))return false;const z=(from?.trainGround||0)+Math.max(height||0,from?.jumpHeight||0);if(z>=T.height+20)return false;
 if(EASTWOOD_WALLS.some(w=>z<w.h+3&&box(x,y,w,r)))return true;
 if(stair(x,y,r)){if(!stairLane(x,y,r))return z<T.height+8;return false;}
 const raised=z>=T.height-5||stairHeight(from?.x??-1,from?.y??-1)>=T.height-8;
 if(raised){if(ellipse(x,y,T.rx-8-r*.45,T.ry-6-r*.35)<=1)return Math.abs(x-T.x)<13+r&&Math.abs(y-T.y)<8+r;if(from&&ellipse(from.x,from.y,T.rx+6,T.ry+6)<1)return !stairLane(x,y,r)&&z<T.height+12;return false;}
 if(ellipse(x,y,T.rx+r,T.ry+r)>=1||doorway(x,y,r))return false;
 // A pre-upgrade save inside formerly empty ground can move out of the footprint.
 if(from&&ellipse(from.x,from.y,T.rx+r,T.ry+r)<1&&!doorway(from.x,from.y,r)&&ellipse(x,y)>ellipse(from.x,from.y)+1e-5)return false;
 return true;
}
export function eastwoodActorDepth(d,p,depth){if(!region(d)||!p||!inCore(p.x,p.y,10))return depth;if(stairLane(p.x,p.y)&&p.trainGround>0&&p.trainGround<T.height-2)return S.bottom+.1;if((p.trainGround||0)>=T.height-5&&ellipse(p.x,p.y,T.rx+4,T.ry+4)<1.15)return T.y+T.ry+2+(p.y-T.y)*.015;if(doorway(p.x,p.y)&&ellipse(p.x,p.y)<1.1)return T.y+T.ry+.1;return depth;}

export function eastwoodMaterialAt(d,x,y,p=null){if(!region(d)||!inCore(x,y,55))return null;if(stairLane(x,y)||doorway(x,y)||p?.trainGround>=T.height-5&&ellipse(x,y,T.rx,T.ry)<1)return 'stone';if(eastwoodTrailCover(x,y)>.55)return 'dirt';return null;}
// View-local, smooth architectural transparency. A ground actor behind a solid
// wall remains readable; an actor in front, on the stair or on the roof does
// not fade the tower just because its broad sprite bounds touch them.
export function eastwoodOccludesActor(d,prop,actor){
 if(!region(d)||!prop?.eastwoodPart||!actor||actor.hp<=0||actor.room||actor.trainRide||prop.eastwoodPart==='rubble')return false;
 const depth=eastwoodActorDepth(d,actor,actor.y),root=prop.rootY??prop.y;if(depth>=root-.01)return false;
 const lift=(actor.trainGround||0)+(actor.jumpHeight||0)+(actor.groundHeight||0),foot=actor.y-lift;
 let left=prop.x-prop.width/2-4,right=prop.x+prop.width/2+5,top=prop.y-prop.depth-prop.height,bottom=prop.y+3;
 if(prop.eastwoodPart==='front'){top=prop.y-T.ry*2-T.height-20;bottom=prop.y-T.height+6;}
 if(prop.eastwoodPart==='beacon'){top=prop.y-T.height-49;bottom=prop.y-T.height+10;}
 if(prop.eastwoodPart==='stairs'){left=prop.x-S.width/2-4;right=prop.x+S.width/2+4;top=S.top-T.height-17;bottom=S.bottom+2;}
 // The top half is what matters for readability. Keep the lower parapet opaque
 // where it should naturally overlap the explorer's boots on the lookout.
 const bodyTop=foot-41,torsoBottom=foot-11;return actor.x+9>left&&actor.x-9<right&&torsoBottom>top&&bodyTop<bottom;
}
export function eastwoodFadeForView(renderer,d,prop,actors,dt){
 const map=renderer.eastwoodFade??=new Map();let target=1;
 // Union opacity stays near .42 even when the same explorer is behind three
 // separately rendered pieces (body, parapet, beacon). Unrelated pieces stay opaque.
 for(const actor of actors)if(eastwoodOccludesActor(d,prop,actor)){
  const count=parts.reduce((n,q)=>n+Number(eastwoodOccludesActor(d,q,actor)),0);
  target=Math.min(target,1-Math.pow(1-.42,1/Math.max(1,count)));
 }
 const prior=map.get(prop.id)??1;
 const next=prior+(target-prior)*(1-Math.exp(-14*clamp(Number(dt)||0,0,.1)));const settled=Math.abs(next-target)<.005?target:next;map.set(prop.id,settled);return settled;
}
