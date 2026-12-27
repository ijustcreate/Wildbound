import {sectionRect,WALL_SECTION_SIZE,wallBreakTimes} from './structure-destruction.mjs';

const layouts=new WeakMap();
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const hash=n=>Math.imul(n^(n>>>13),0x9e3779b1)>>>0;

// Reconstruct the failure pattern from the actual wall sections. A tile bay
// can bridge a small break via nearby walls, but never across the whole wing.
export function roofDamage(house,floor){
 const walls=house.walls||[];
 const revision=walls.reduce((sum,w)=>sum+(w.kind==='wall'?(w.destructionRevision||0)+Number(!!w.destroyed):0),0);
 const previous=layouts.get(floor);
 if(previous?.walls===walls&&previous.revision===revision)return previous;
 const result={walls,revision,holes:[],lost:new Set()};
 layouts.set(floor,result);
 if(!walls.some(w=>w.kind==='wall'&&(w.destroyed||w.sectionDamage)))return result;
 const previousTimes=new Map(previous?.holes.map(h=>[h.id,h.at]));
 const supports=[];
 for(const w of walls){
  if(w.kind!=='wall')continue;
  const count=Math.ceil(w.w/WALL_SECTION_SIZE)*Math.ceil(w.h/WALL_SECTION_SIZE);
  for(let n=0;n<count;n++){
   const r=sectionRect(w,n),state=w.sectionDamage?.[n];
   const x=r.x+r.w/2,y=r.y+r.h/2;
   if(x<floor.x||x>floor.x+floor.w||y<floor.y||y>floor.y+floor.h)continue;
   supports.push({x,y,broken:w.destroyed||state?.broken,at:wallBreakTimes.get(state)??-Infinity});
  }
 }
 if(!supports.some(s=>s.broken))return result;
 const cols=clamp(Math.round(floor.w/16),1,80),rows=clamp(Math.round(floor.h/14),1,80);
 result.cols=cols;result.rows=rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=floor.x+(i+.5)*floor.w/cols,y=floor.y+(j+.5)*floor.h/rows;
  let live=Infinity,lost=Infinity,at=-Infinity,total=0,missing=0;
  for(const s of supports){
   const d=(x-s.x)**2+(y-s.y)**2;
   const weight=1/(256+d)**1.5;
   total+=weight;
   if(s.broken){
    lost=Math.min(lost,d);missing+=weight;
    if(d<180**2)at=Math.max(at,s.at);
   }else live=Math.min(live,d);
  }
  const id=j*cols+i,seed=hash(id+71);
  // Leave a ragged edge, then let adjacent losses propagate deeper.
  if(live!==Infinity&&(lost>live||missing/total<.36+(seed%17)/100))continue;
  result.lost.add(id);
  result.holes.push({id,i,j,x,y,seed,at:previousTimes.get(id)??at});
 }
 return result;
}

function edges(roof,h){
 const [[x,y],,[right,bottom]]=roof.perimeter,{cols,rows}=roof.damage;
 const px=i=>Math.round(x+(right-x)*i/cols),py=j=>Math.round(y+(bottom-y)*j/rows);
 return [px(h.i),py(h.j),px(h.i+1),py(h.j+1)];
}

export function clipRoofDamage(c,roof){
 const d=roof.damage;
 if(!d.holes.length)return;
 const b=roof.bounds;
 c.beginPath();c.rect(b.x-12,b.y-12,b.w+24,b.h+24);
 for(const h of d.holes){
  let [x,y,r,bottom]=edges(roof,h);
  if(!h.i)x-=5;if(!h.j)y-=5;
  if(h.i===d.cols-1)r+=5;if(h.j===d.rows-1)bottom+=10;
  c.rect(x,y,r-x,bottom-y);
 }
 c.clip('evenodd');
}

export function paintBrokenEdges(c,roof){
 const {cols,rows,holes,lost}=roof.damage;
 if(!holes.length)return;
 c.save();
 for(const h of holes){
  const [x,y,r,b]=edges(roof,h);
  const top=h.j&&!lost.has(h.id-cols),bottom=h.j<rows-1&&!lost.has(h.id+cols);
  const left=h.i&&!lost.has(h.id-1),right=h.i<cols-1&&!lost.has(h.id+1);
  if(top||bottom){
   const v=top?y:b-3;
   c.fillStyle='#302829';c.fillRect(x,v,r-x,4);
   c.fillStyle='#987049';c.fillRect(x,v,r-x,2);
   c.fillStyle='#ce9c60';c.fillRect(x+2,v,r-x-5,1);
   if(h.i%2===0){
    const length=5+h.seed%9;
    c.fillStyle='#49362a';c.fillRect(x+4,top?v:v-length,5,length+2);
    c.fillStyle='#b98955';c.fillRect(x+5,top?v:v-length,2,length);
   }
  }
  if(left||right){
   const u=left?x:r-3;
   c.fillStyle='#2c3534';c.fillRect(u,y,3,b-y);
   c.fillStyle='#9e805c';c.fillRect(u+1,y+1,1,b-y-2);
   c.fillStyle='#566e66';c.fillRect(u-1,y+h.seed%5,5,5);
  }
 }
 c.restore();
}

// Loose slate and snapped laths follow the same trajectory into their final
// ground positions. Only the break time is transient, so loads never replay it.
export function drawRoofFragments(c,g,falling,visible){
 if(!g.house||g.house.temple)return;
 for(const floor of g.house.floors||[]){
  const {holes}=roofDamage(g.house,floor);
  for(const h of holes){
   const age=(g.time||0)-h.at;
   if(falling&&age>1.15||!visible(h,90))continue;
   for(let k=0;k<2;k++){
    const n=hash(h.seed+97*k),duration=.4+(n%17)*.013;
    const t=clamp((age-(n%13)*.016)/duration,0,1);
    const x=Math.round(h.x+((n>>>8)%17-8)*t),y=Math.round(h.y+((n>>>16)%15-7)*t);
    if(falling&&t===1){
     if(age<duration+.35){
      c.fillStyle='#dbbd8d69';
      for(let a=-1;a<=1;a++)c.fillRect(x+Math.round(a*age*10),y-Math.round(age*6),2,2);
     }
     continue;
    }
    if(!falling&&t<1)continue;
    const wood=n%5===0,w=wood?13:5+n%6;
    c.fillStyle='#1e272944';c.fillRect(x-1,y+1,w+2,3);
    const v=y-Math.round(68*(1-t*t));
    c.fillStyle=wood?'#513628':'#283835';c.fillRect(x,v,w,4);
    c.fillStyle=wood?'#b38554':n%2?'#637a70':'#465f5c';c.fillRect(x+1,v-1,w-2,4);
    c.fillStyle=wood?'#e1b47a':'#93a18a';c.fillRect(x+1,v-1,w-3,1);
    c.fillStyle='#344541';c.fillRect(x+w+2,v+2,2,2);
   }
  }
 }
}
