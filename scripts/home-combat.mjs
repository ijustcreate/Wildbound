import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {spawnBoardCardActor} from '../src/wild-biome-spawns.mjs';
import {wildLandsGround} from '../src/wild-lands-world.mjs';
import {homesteadWard} from '../src/final-expedition.mjs';

// A disposable expedition past the tutorial. Spawn normal board enemies once,
// then control both clients solely through the same inputs as a human player.
export function homeCombat(g){
 const t=g.trainTest,house=wildHomestead(t.design);
 t.finalGame={opened:true,cells:{},last:{},neighborhood:false};
 const paths=[[[8256,7058],[8256,7140],[8200,7150],[8200,7410],[8320,7640],[8320,8200],[8450,8610]],
              [[8200,6990],[8200,6660],[8200,6376],[8250,6376],[8250,6304],[8450,6304],[8512,6304]]];
 const report=g.players.map(p=>({start:[p.x,p.y],areas:[],ground:[],waypoint:0,commands:0,damage:0,attacks:0}));
 const targets=[];
 let tick=0;
 function steer(p,i){
  const row=report[i],sign=i?-1:1,route=paths[i];
  const outside=p.y<homesteadWard.top||p.y>homesteadWard.bottom;
  const area=outside?(i?'north wilderness':'south wilderness'):p.y<6738?'backyard':p.y>7362?'front yard':'house';
  const ground=wildLandsGround(t.design,p.x,p.y);
  if(row.areas.at(-1)!==area)row.areas.push(area);
  if(row.ground.at(-1)!==ground)row.ground.push(ground);
  if(outside&&!targets[i]){
   const e=targets[i]=spawnBoardCardActor(g,'slime',{x:p.x,y:p.y+sign*(i?44:56)},'route-'+i,0);
   row.spawn=[e.x,e.y];row.initialHp=e.hp;
  }
  const enemy=targets[i];
  const near=enemy&&enemy.hp>0&&g.enemies.includes(enemy);
  const dist=near?Math.hypot(p.x-enemy.x,p.y-enemy.y):Infinity;
  if(dist<48)row.encounter??=tick;
  let goal=route[row.waypoint];
  if(goal&&Math.hypot(p.x-goal[0],p.y-goal[1])<7)goal=route[++row.waypoint];
  const [u,v]=near?[enemy.x,enemy.y]:goal||[p.x,p.y];
  const length=Math.max(1,Math.hypot(u-p.x,v-p.y)),scale=dist<19?.15:1;
  const x=(u-p.x)/length*scale,y=(v-p.y)/length*scale;
  const interact=!!house.doors.find(d=>!d.open&&Math.hypot(p.x-d.x-d.w/2,p.y-d.y-d.h/2)<38)&&tick%6===0;
  const attack=dist<34&&tick%10===0;
  if(attack)row.commands++;
  return {x,y,walkX:x,walkY:y,interact,attack};
 }
 return {report,next(){
  tick++;
  return Object.fromEntries(g.players.map((p,i)=>[p.device,steer(p,i)]));
 },after(){
  g.players.forEach((p,i)=>{
   const e=targets[i],r=report[i];
   if(!e)return;
   if(p.attack>0)r.attacks++;
   r.damage=r.initialHp-Math.max(0,e.hp);
   if(e.hp<=0)r.defeat??=tick;
   r.beyond=Math.round((p.y-r.spawn[1])*(i?-1:1));
  });
 }};
}
