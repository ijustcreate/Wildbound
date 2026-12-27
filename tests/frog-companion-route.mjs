import {crossingDestination,crossingLaneObjects,CROSSING_LANES} from '../src/felix-arcade-frog-crossing.mjs';
export function frogRoute(g,target,{friend=false}={}){
 const s=g.inspect(),lv=g.getState().stage,comp=s.companion;let front=[{x:s.x,row:s.row,path:[]}],time=s.time;
 for(let depth=0;depth<90;depth++){
  let next=[],seen=new Set();for(const a of front)for(const m of ['up','left','right','down','wait']){
   const b=m==='wait'?a:crossingDestination(a.x,a.row,m);let x=b.x,row=b.row,valid=true;
   for(let i=1;i<=8;i++){if(m!=='wait'&&i<7)continue;const lane=CROSSING_LANES[row];if(!lane)continue;const objects=crossingLaneObjects(lane,row,time+i*.025,lv);
    if(lane.kind==='cart'){if(objects.some(v=>x>=v.x-4&&x<=v.x+v.len+4)){valid=false;break;}}
    else{const o=objects.find(v=>!v.submerged&&x>=v.x+3&&x<=v.x+v.len-3);if(!o){valid=false;break;}x+=o.speed*.025;if(x<4||x>334){valid=false;break;}}
   }
   if(!valid)continue;const path=[...a.path,m];
   if(friend&&row===comp?.row&&m!=='wait'){
    const platform=crossingLaneObjects(CROSSING_LANES[row],row,time+.14,lv).find(o=>o.id===comp.platformId);
    if(platform&&Math.abs(x-(platform.x+comp.offset))<10)return path;
   }
   if(row===0){if(!friend&&Math.abs(x-(target+.5)*26)<8)return path;continue;}
   const key=row+':'+Math.round(x/3);if(!seen.has(key)){seen.add(key);next.push({x,row,path});}
  }
  const goalX=friend?(crossingLaneObjects(CROSSING_LANES[comp?.row],comp?.row,time+.2,lv).find(o=>o.id===comp?.platformId)?.x??comp?.x)+comp.offset:(target+.5)*26;
  const goalRow=friend?comp.row:0;
  next.sort((a,b)=>(Math.abs(a.row-goalRow)*9+Math.abs(a.x-goalX)*.08)-(Math.abs(b.row-goalRow)*9+Math.abs(b.x-goalX)*.08));
  front=next.slice(0,400);time+=.2;if(!front.length)break;
 }
 return null;
}
export function frogMove(g,m){g.update(.025,m==='up'?{y:-1}:m==='down'?{y:1}:m==='left'?{x:-1}:m==='right'?{x:1}:{});for(let i=0;i<7;i++)g.update(.025,{});}
export function reachCompanion(g){
 for(let tries=0;tries<3;tries++){
  for(let i=0;i<650&&!g.inspect().companion;i++)g.update(.025,{});
  const q=g.inspect().companion;if(!q||q.status!=='waiting')return false;
  const path=frogRoute(g,0,{friend:true});if(path){for(const m of path)frogMove(g,m);if(g.inspect().companion?.status==='riding')return true;}
  else for(let i=0;i<300&&g.inspect().companion?.status==='waiting';i++)g.update(.025,{});
 }
 return false;
}
