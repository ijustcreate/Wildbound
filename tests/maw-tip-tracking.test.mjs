import test from 'node:test';import assert from 'node:assert/strict';
import {tickHousePlantTendrils} from '../src/house-plant-tendrils.mjs';
test('moving target actually redirects the travelling tip along a collision-safe route instead of teleporting',()=>{
 const e={id:2,x:0,y:0,hp:100,maxHp:100,kind:'carnivorous_flower',wildPlantRole:'giant',vineTendrilCount:1,faction:'enemy'},p={id:1,hp:100,x:140,y:80};
 const g={time:0,players:[p],enemies:[e],effects:[],blocked:(x,y,r)=>x>52-r&&x<65+r&&y<66+r&&y>-50-r,moveActor:(p,dx,dy)=>{p.x+=dx;p.y+=dy}};
 let switched=false;let last=null;let grabbed=false;
 for(let i=0;i<125;i++){
  g.time+=.05;tickHousePlantTendrils(g,e,.05,[p]);const v=e.houseVines?.[0];if(!v)continue;
  if(v.phase==='grow'&&v.length>45&&!switched){p.x=120;p.y=142;switched=true;}
  const tip=v.path.at(-1);
  if(last&&v.phase==='grow')assert.ok(Math.hypot(tip.x-last.x,tip.y-last.y)<10.5,'tip travel within one growth step');
  last={...tip};
  for(let j=1;j<v.path.length;j++){
   const a=v.path[j-1],b=v.path[j];
   for(let k=0;k<=6;k++)assert.ok(!g.blocked(a.x+(b.x-a.x)*k/6,a.y+(b.y-a.y)*k/6,8),'tether stays clear of obstacle');
  }
  if(v.phase==='holding'){grabbed=true;break;}
 }
 assert.ok(switched&&grabbed,'tip acquired moved player around corner');
});
