// Streamed black-spider forest communities. Nest anchors and defeat ownership
// remain independent; the extra links are derived, bounded and never saved.
export const FOREST_COLONY_RULES=Object.freeze({
 ordinary:Object.freeze({members:5,links:18,degree:3,gap:72,growth:.065,maxGrowth:.22}),
 twilight:Object.freeze({members:9,links:48,degree:4,gap:104,growth:.075,maxGrowth:.34}),
});
const CELL=512,MAX_NODES=128,TOPOLOGY=new WeakMap(),LAYERS=new WeakMap();
const compare=(a,b)=>a<b?-1:a>b?1:0;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const finite=n=>Number.isFinite(n);
export const forestColonyRealm=twilight=>twilight?'twilight:surface':'surface';
export const isForestColonyWeb=w=>w?.wildForestColony===true||w?.wildColonyLink===true;
export function forestColonyMember(e,room){
 // The authored Silkfall doorway sentries retain their private small webs.
 // Jungle/tarantula/event broods and player-charms are likewise untouched.
 return room==='surface'&&['spider','baby_spider','spider_egg'].includes(e.kind)&&
  !String(e.wildSpawnKey||'').startsWith('silkfall-sentry-')&&
  e.hatchSprite!=='tarantula'&&e.skin!=='tarantula'&&
  (e.wildSpawnBiome==='forest'||e.nocturnalForestSpider===true);
}
function segmentPoint(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,v=dx*dx+dy*dy;
 const t=v>1e-8?clamp(((px-ax)*dx+(py-ay)*dy)/v,0,1):0;
 return {x:ax+t*dx,y:ay+t*dy};
}
export function webClosestPoint(w,x,y){
 if(!w?.wildColonyLink)return {x:w.x,y:w.y};
 return segmentPoint(x,y,w.ax,w.ay,w.bx,w.by);
}
export function webDistance(w,x,y){const p=webClosestPoint(w,x,y);return Math.hypot(x-p.x,y-p.y);}
export const webReach=w=>w.wildColonyLink?w.halfWidth:w.radius;
export function webTouches(w,x,y,padding=0){return webDistance(w,x,y)<webReach(w)+padding;}
const segmentDistance=(px,py,ax,ay,bx,by)=>{const q=segmentPoint(px,py,ax,ay,bx,by);return Math.hypot(px-q.x,py-q.y);};
function intersects(ax,ay,bx,by,cx,cy,dx,dy){
 const u=bx-ax,v=by-ay,s=dx-cx,t=dy-cy,den=u*t-v*s;
 if(Math.abs(den)<1e-8)return false;
 const x=cx-ax,y=cy-ay,p=(x*t-y*s)/den,q=(x*v-y*u)/den;
 return p>=0&&p<=1&&q>=0&&q<=1;
}
export function webPathDistance(w,ax,ay,bx,by){
 if(!w.wildColonyLink)return segmentDistance(w.x,w.y,ax,ay,bx,by);
 if(intersects(ax,ay,bx,by,w.ax,w.ay,w.bx,w.by))return 0;
 return Math.min(segmentDistance(ax,ay,w.ax,w.ay,w.bx,w.by),segmentDistance(bx,by,w.ax,w.ay,w.bx,w.by),
   segmentDistance(w.ax,w.ay,ax,ay,bx,by),segmentDistance(w.bx,w.by,ax,ay,bx,by));
}
const keyFor=(a,b)=>'forest-colony-link:'+JSON.stringify([String(a),String(b)]);
const baseSize=w=>clamp(Number(w.colonyBaseRadius)||Number(w.radius)||114,12,145);
const sortedNodes=webs=>webs.filter(w=>w.wildForestColony&&!w.wildColonyLink&&w.clearStartedAt==null&&finite(w.x)&&finite(w.y))
 .sort((a,b)=>compare(String(a.group),String(b.group))).slice(0,MAX_NODES);

// Deterministic shortest local connections (a bounded forest, not every pair).
// Stable sort by existing group ID breaks equal-distance ties across reloads.
// A community may branch, but cannot become an endless transcontinental chain.
export function forestColonyTopology(webs,twilight=false){
 const nodes=sortedNodes(webs),rules=twilight?FOREST_COLONY_RULES.twilight:FOREST_COLONY_RULES.ordinary;
 const buckets=new Map(),edges=[];
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],cx=Math.floor(n.x/CELL),cy=Math.floor(n.y/CELL);
  for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)for(const j of buckets.get(x+':'+y)||[]){
   const other=nodes[j],d=Math.hypot(n.x-other.x,n.y-other.y);
   if(d<=baseSize(n)+baseSize(other)+rules.gap)edges.push({i:j,j:i,d});
  }
  const key=cx+':'+cy,cell=buckets.get(key)||[];cell.push(i);buckets.set(key,cell);
 }
 edges.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);
 const parent=nodes.map((_,i)=>i),size=nodes.map(()=>1),degree=nodes.map(()=>0);
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const links=[];
 for(const {i,j} of edges){
  if(links.length>=rules.links)break;
  const a=find(i),b=find(j);
  if(a===b||size[a]+size[b]>rules.members||degree[i]>=rules.degree||degree[j]>=rules.degree)continue;
  const left=Math.min(a,b),right=Math.max(a,b);parent[right]=left;size[left]+=size[right];degree[i]++;degree[j]++;
  const A=String(nodes[i].group),B=String(nodes[j].group);
  links.push({id:keyFor(A,B),a:A,b:B});
 }
 const counts=new Map(nodes.map((n,i)=>[String(n.group),size[find(i)]]));
 return {links,counts};
}
function topologyFor(g,webs,realm,twilight){
 const nodes=sortedNodes(webs);
 const signature=JSON.stringify(nodes.map(w=>[String(w.group),w.x,w.y,baseSize(w)]));
 let maps=TOPOLOGY.get(g);if(!maps){maps=new Map();TOPOLOGY.set(g,maps);}
 let prior=maps.get(realm);
 if(!prior||prior.signature!==signature){prior={signature,...forestColonyTopology(nodes,twilight)};maps.set(realm,prior);}
 return prior;
}
function makeLink(a,b,twilight,realm,id){
 const d=Math.hypot(b.x-a.x,b.y-a.y),dx=d>1e-6?(b.x-a.x)/d:1,dy=d>1e-6?(b.y-a.y)/d:0;
 // Start/end well inside each nest's native ellipse. The tapered stitch
 // overlaps old silk instead of simply dropping disconnected rosettes.
 const as=Math.min(d*.29,baseSize(a)*.48),bs=Math.min(d*.29,baseSize(b)*.48);
 const ax=a.x+dx*as,ay=a.y+dy*as,bx=b.x-dx*bs,by=b.y-dy*bs;
 const halfWidth=clamp(Math.round(Math.min(baseSize(a),baseSize(b))*.27+(twilight?7:0)),26,49);
 return {group:id,colonyGroups:[String(a.group),String(b.group)],wildNest:true,wildColonyLink:true,room:'surface',colonyRealm:realm,
  ax,ay,bx,by,x:(ax+bx)*.5,y:(ay+by)*.5,halfWidth,radius:Math.ceil(Math.hypot(bx-ax,by-ay)*.5+halfWidth+12)};
}
export function syncForestColonyLinks(g,webs,oldLinks,room,twilight,now,clearSeconds=8){
 if(room!=='surface')return [];
 const realm=forestColonyRealm(twilight),rules=twilight?FOREST_COLONY_RULES.twilight:FOREST_COLONY_RULES.ordinary;
 const forest=webs.filter(w=>w.wildForestColony&&!w.wildColonyLink&&w.colonyRealm===realm);
 if(!forest.length)return [];
 const byId=new Map(forest.map(w=>[String(w.group),w])),active=forest.filter(w=>w.clearStartedAt==null);
 const topology=topologyFor(g,active,realm,twilight),prior=new Map(oldLinks.filter(w=>w.colonyRealm===realm).map(w=>[w.group,w]));
 const links=[],linked=new Set();
 for(const w of active){
  const n=topology.counts.get(String(w.group))||1,base=baseSize(w);
  w.colonySize=n;const target=Math.min(220,base*(1+Math.min(rules.maxGrowth,Math.max(0,n-1)*rules.growth)));
  const dt=finite(w.colonyUpdatedAt)?clamp(now-w.colonyUpdatedAt,0,8):.15;
  w.radius+=(target-w.radius)*(1-Math.exp(-dt*1.65));
  if(Math.abs(w.radius-target)<.02)w.radius=target;
  w.colonyUpdatedAt=now;
 }
 for(const edge of topology.links){
  const a=byId.get(edge.a),b=byId.get(edge.b);
  if(!a||!b)continue;
  const old=prior.get(edge.id),next=old||makeLink(a,b,twilight,realm,edge.id);
  delete next.clearStartedAt;delete next.clearProgress;delete next.colonyClearDuration;
  links.push(next);linked.add(edge.id);
 }
 // Defeated homes dissolve their connecting silk with the existing 8 second
 // dissolve; hibernation drops it immediately. Re-routing as a new neighbor
 // arrives fades the retired bridge faster without imposing a phantom slow.
 let fading=0;
 for(const old of prior.values()){
  if(linked.has(old.group)||fading>=rules.links)continue;
  const [a,b]=(old.colonyGroups||[]).map(id=>byId.get(id));
  if(!a||!b)continue;
  const defeated=a.clearStartedAt!=null||b.clearStartedAt!=null;
  old.clearStartedAt??=now;old.colonyClearDuration??=defeated?clearSeconds:2.25;
  old.clearProgress=clamp((now-old.clearStartedAt)/old.colonyClearDuration,0,1);
  if(old.clearProgress<1){links.push(old);fading++;}
 }
 return links;
}

// Wild forest web state is derived from live actors, not save data. Keep the
// two surface realities in a small transient layer cache, so split camera
// render and realm transitions do not display/slow through the wrong realm.
export function switchForestColonyWebLayer(g,t,from,to){
 let layers=LAYERS.get(t);const old=(g.webs||[]).filter(isForestColonyWeb);
 if(!layers&&!old.length)return;
 if(!layers){layers=new Map();LAYERS.set(t,layers);}
 if(old.length&&(from==='surface'||from==='twilight:surface'))layers.set(from,old.filter(w=>w.colonyRealm===from));
 else layers.delete(from);
 const next=layers.get(to)||[];
 g.webs=[...(g.webs||[]).filter(w=>!isForestColonyWeb(w)),...next];layers.delete(to);
}
