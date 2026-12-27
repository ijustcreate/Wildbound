// Test-only input pilot to inspect all authored relic anchors. Only normal
// walking/jumping/drop inputs; cannot mutate game actors or score.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const support=(s)=>s.platforms.find(p=>Math.abs(p.y-s.player.y)<.2&&s.player.x+6>p.x&&s.player.x-6<p.x+p.w);
function gap(a,b){return Math.max(0,a.x+6-(b.x+b.w-6),b.x+6-(a.x+a.w-6));}
function reachable(a,b){
 const h=a.y-b.y;if(h===0)return gap(a,b)<48;
 if(h<0)return gap(a,b)<75;
 if(h>45)return false;
 const t=(260+Math.sqrt(260*260-2*725*h))/725;
 return gap(a,b)<102*t-2;
}
function path(start,end,platforms){
 let q=[[start]],seen=new Set([start]);
 while(q.length){const a=q.shift(),last=a.at(-1);if(last===end)return a;
  for(const b of platforms)if(!seen.has(b)&&reachable(last,b)){seen.add(b);q.push([...a,b]);}}
 return null;
}
export function makeBurrowRelicPilot(){
 let jumpTarget=null,release=false;
 return s=>{
  const p=s.player,r=[...s.relics].sort((a,b)=>b.y-a.y)[0];if(!r)return {};
  if(!p.grounded){
   const x=jumpTarget??r.x;release=false;return {x:Math.abs(p.x-x)<2?0:Math.sign(x-p.x)};
  }
  jumpTarget=null;const from=support(s),target=s.platforms.find(l=>l.y===r.y&&r.x>l.x&&r.x<l.x+l.w);
  if(!from||!target)return {};
  if(from===target){release=false;return {x:Math.abs(p.x-r.x)<2?0:Math.sign(r.x-p.x)};}
  const route=path(from,target,s.platforms);if(!route?.[1])return {};
  const to=route[1];let entry=clamp(to===target?r.x:(to.x+to.w/2),to.x+7,to.x+to.w-7);
  const launch=clamp(entry,from.x+7,from.x+from.w-7);
  const h=Math.max(0,from.y-to.y),reach=Math.max(12,102*(260+Math.sqrt(Math.max(0,260*260-2*725*h)))/725-5);
  entry=clamp(clamp(entry,launch-reach,launch+reach),to.x+7,to.x+to.w-7);
  if(Math.abs(p.x-launch)>2){release=false;return {x:Math.sign(launch-p.x)};}
  if(release){release=false;return {};}
  jumpTarget=entry;release=true;return {x:Math.abs(entry-p.x)<2?0:Math.sign(entry-p.x),secondary:true,y:to.y>from.y?1:0};
 };
}
export function collectBurrowRelics(g,maxFrames=60*35){
 const pilot=makeBurrowRelicPilot();
 for(let i=0;i<maxFrames&&g.getState().relics<3;i++)g.update(1/60,pilot(g.inspect()));
 return g.getState().relics===3;
}