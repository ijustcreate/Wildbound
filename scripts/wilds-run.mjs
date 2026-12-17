import {trainWorldBlocked} from '../src/train-test.mjs';
import {spawnBoardCardActor} from '../src/wild-biome-spawns.mjs';

// Use the normal player controller. Probe ahead, then hold a side until clear.
export function wildsRun(g,p,{ordinary=false}={}){
 const stats={elapsed:0,forward:0,longestStop:0,sideways:0,longestDetour:0,detours:0,aggro:0,spawned:0};
 const seen=new Set(),foes=[];
 let origin,lastX,lastY,stopped=0,side=1,turning=false;
 const clear=(x,y)=>!trainWorldBlocked(g,x,y,9,false,false,0,false,p);
 // Find the nearest reachable gap. Test with the same collision probe on
 // both sides so small differences in step length don't reverse the route.
 function chooseSide(){
  const directions=[-1,1];
  for(let d=8;d<=360&&directions.length;d+=8){
   for(const sign of [...directions]){
    const x=p.x+sign*d;
    if(!clear(x,p.y)){directions.splice(directions.indexOf(sign),1);continue;}
    if([10,23,40,56].every(dy=>clear(x,p.y+dy)))return sign;
   }
  }
  return directions[0]??-1;
 }
 function next(){
  if(!origin)origin=[p.x,p.y];
  if(!ordinary&&stats.spawned<3&&stats.forward>=stats.spawned*320){
   const i=stats.spawned++;
   for(const dx of [32,-32,64,-64,0]){
    if(!clear(p.x+dx,p.y+112))continue;
    const e=spawnBoardCardActor(g,'slime',{x:p.x+dx,y:p.y+112},'wilds-run-'+i,0);
    if(e)foes.push(e);
    break;
   }
  }
  lastX=p.x;lastY=p.y;
  const ahead=clear(p.x,p.y+10)&&clear(p.x,p.y+23)&&stopped<.12;
  if(!ahead&&!turning){stats.detours++;side=chooseSide();}
  turning=!ahead;
  if(turning&&!clear(p.x+side*12,p.y))side=-side;
  const x=turning?side:0,y=turning?0:1;
  return {x,y,walkX:x,walkY:y,sprint:true};
 }
 function after(dt){
  if(Math.floor((stats.elapsed+dt)*2)>Math.floor(stats.elapsed*2)){
   (stats.path??=[]).push([Math.round(p.x),Math.round(p.y)]);
  }
  stats.elapsed+=dt;stats.forward=p.y-origin[1];
  stopped=Math.hypot(p.x-lastX,p.y-lastY)<.05?stopped+dt:0;
  stats.sideways=p.y-lastY<.05?stats.sideways+dt:0;
  stats.longestDetour=Math.max(stats.longestDetour,stats.sideways);
  stats.longestStop=Math.max(stopped,stats.longestStop);
  for(const e of (ordinary?g.enemies:foes))if(e.hp>0&&!e.room&&['hunt','chase','windup','attack','charge'].includes(e.state)&&Math.hypot(e.x-p.x,e.y-p.y)<200)seen.add(e);
  stats.aggro=seen.size;stats.states=foes.map(e=>e.state);stats.hp=p.hp;
 }
 return {next,after,stats};
}
