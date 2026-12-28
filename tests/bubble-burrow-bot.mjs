// Deterministic, input-only player used for native engine regressions/captures.
// Uses the read-only inspection snapshot for steering, never mutates game state.
import {makeBurrowRelicPilot} from './bubble-burrow-relic-pilot.mjs';
export function makeBurrowBot(){
 const relicPilot=makeBurrowRelicPilot();
 let prevJump=false,retreat=0,retreatDir=1;
 return s=>{
  const p=s.player;
  if(!p)return {};
  if(s.state.foesCleared&&s.relics?.length)return relicPilot(s);
  const bs=s.bubbles.filter(b=>b.enemy&&b.phase==='float').map(b=>({x:b.x,y:b.y+8,bubble:true,d:Math.abs(b.x-p.x)+Math.abs(b.y+8-p.y)*1.2}));
  const es=s.enemies.filter(e=>e.status==='active').map(e=>({...e,d:Math.abs(e.x-p.x)+Math.abs(e.y-p.y)*1.2+8}));
  const near=es.filter(e=>Math.abs(e.y-p.y)<17).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  const t=bs.concat(es).sort((a,b)=>a.d-b.d)[0];
  let dx=0,needJump=false,drop=false;
  if(t){
   dx=t.x-p.x;const dy=t.y-p.y;
   if(t.bubble){needJump=dy<-8&&Math.abs(dx)<100;if(Math.abs(dx)<3)dx=0;}
   else{
    needJump=dy<-10&&Math.abs(dx)<90;
    if(Math.abs(dx)>19&&Math.abs(dx)<50&&Math.abs(dy)<12){dx=p.dir===Math.sign(dx)?0:Math.sign(dx)*7;}
    if(Math.abs(dx)<17&&Math.abs(dy)<18&&p.inv<=0){retreat=12;retreatDir=-Math.sign(dx||p.dir);needJump=true;}
   }
   if(dy>16&&p.grounded&&p.y<198&&Math.abs(dx)<40){drop=true;needJump=true;}
   if(dy>10&&p.grounded&&p.y>=198&&Math.abs(dx)<22){
    const pl=s.platforms.find(l=>Math.abs(l.y-p.y)<1&&p.x>=l.x&&p.x<=l.x+l.w);
    if(pl){const l=pl.x-12-p.x,r=pl.x+pl.w+12-p.x;dx=Math.abs(l)<Math.abs(r)?l:r;}
   }
  }
  if(near&&Math.abs(near.x-p.x)<19&&p.inv<=0){retreat=14;retreatDir=-Math.sign(near.x-p.x||p.dir);needJump=true;}
  if(retreat>0){retreat--;dx=retreatDir*50;}
  const jump=needJump&&(p.grounded||p.coyote>0)&&!prevJump;prevJump=jump;
  const aim=t&&!t.bubble&&Math.abs(t.x-p.x)<12&&Math.abs(t.y-p.y)>14?Math.sign(t.y-p.y):0;
  return {x:Math.abs(dx)<3?0:Math.sign(dx),y:drop?1:aim,secondary:jump,action:true};
 };
}
