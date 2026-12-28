import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildsDuelGame,WILDS_DUEL_FIGHTERS,WILDS_DUEL_ATTACKS} from '../src/felix-arcade-wilds-duel.mjs';
import {duelFighterProfile} from '../src/felix-arcade-wilds-duel-profiles.mjs';
import {wildsDuelPose} from '../src/felix-arcade-wilds-duel-fighters.mjs';
import {duelMoveFor} from '../src/felix-arcade-wilds-duel-combat.mjs';
const frame=1/60;
const step=(g,n,v)=>{for(let i=0;i<n;i++)g.update(frame,v||{});};
function match(i){
 const g=createWildsDuelGame({players:2,seed:77});g.selectFighter(0,i);g.selectFighter(1,(i+1)%6);g.start();step(g,100);
 const s=g.exportSave();Object.assign(s.fighters[0],{x:60,y:181,vx:0,vy:0,attack:null,grounded:true,landRecovery:0,jumpBuffer:0,lastUp:false,lastAttack:null});Object.assign(s.fighters[1],{x:340,y:181,vx:0,vy:0,attack:null,grounded:true});assert(g.importSave(s));return g;
}
test('six archetypes have distinct measured walk acceleration, jump arc and horizontal jump travel with immediate response',()=>{
 const measurements=[];
 for(let i=0;i<6;i++){
  const cfg=WILDS_DUEL_FIGHTERS[i],prof=duelFighterProfile(cfg.id);let g=match(i);
  g.update(frame,{x:1});const first=g.inspect().fighters[0];assert(first.x>60&&first.vx>0);
  step(g,19,{x:1});const walk=g.inspect().fighters[0].x-60;
  g=match(i);g.update(frame,{x:1,y:-1});let f=g.inspect().fighters[0];assert(f.y<181&&f.vy<0);
  let apex=f.y,frames=1;
  while(!f.grounded&&frames<90){g.update(frame,{x:1});f=g.inspect().fighters[0];apex=Math.min(apex,f.y);frames++;}
  assert(f.grounded&&frames<90);
  const row={id:cfg.id,role:prof.style,walk:Number(walk.toFixed(1)),firstVelocity:Number(first.vx.toFixed(1)),jumpHeight:Number((181-apex).toFixed(1)),jumpDistance:Number((f.x-60).toFixed(1)),airFrames:frames,light:duelMoveFor(cfg,'light').startup,heavy:duelMoveFor(cfg,'heavy').startup,highKick:duelMoveFor(cfg,'heavyKick').startup};
  measurements.push(row);
 }
 assert.equal(new Set(measurements.map(m=>m.jumpHeight)).size,6);assert.equal(new Set(measurements.map(m=>m.walk)).size,6);
 const imp=measurements[4],golem=measurements[5];assert(imp.jumpDistance>golem.jumpDistance&&imp.walk>golem.walk&&imp.light<golem.light);
 console.log('Archetype measurements:',JSON.stringify(measurements));
});
test('every fighter retains immediate independent normal buttons and crouching heavy uppercut',()=>{
 for(let i=0;i<6;i++)for(const button of WILDS_DUEL_ATTACKS){
  const g=match(i);g.update(frame,{attack:button.id});assert.equal(g.inspect().fighters[0].attack?.kind,button.id);
 }
 for(let i=0;i<6;i++){const g=match(i);g.update(frame,{y:1,attack:'heavy'});assert.equal(g.inspect().fighters[0].attack?.kind,'uppercut');}
});
test('idle, landing and airborne keys differ by archetype without drifting planted feet',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS){
  const base={cfg,hp:cfg.hp,grounded:true,anim:{state_name:'idle',frame_index:0}};
  const idle=wildsDuelPose(base),breath=wildsDuelPose({...base,animClock:duelFighterProfile(cfg.id).idle*.8});
  assert.notDeepEqual(breath.center,idle.center);assert.equal(idle.nearFoot[1],0);assert.equal(idle.farFoot[1],0);
  const land=wildsDuelPose({...base,landRecovery:.065});assert(land.hip[1]>idle.hip[1]);
  const rise=wildsDuelPose({...base,grounded:false,vy:-180}),fall=wildsDuelPose({...base,grounded:false,vy:160});assert.notDeepEqual(rise.nearFoot,fall.nearFoot);
 }
});
test('all six LB specials spend meter exactly once and produce distinct actual effects',()=>{
 const expected=['burst',null,null,'orb','spark','wave'],rows=[];
 for(let i=0;i<6;i++){
  const g=match(i),save=g.exportSave(),a=save.fighters[0],b=save.fighters[1];
  a.energy=60;a.x=100;b.x=expected[i]?290:180;assert(g.importSave(save));
  g.update(frame,{attack:'special'});const start=g.inspect().fighters[0];assert.equal(start.attack.kind,'special');assert(start.energy>29&&start.energy<31);
  let projectile,contact=false,knockdown=0,x=0;
  for(let n=0;n<50;n++){
   g.update(frame,{});const q=g.inspect();if(q.shots.length)projectile=q.shots[0];
   if(q.fighters[1].hp<b.hp){contact=true;knockdown=Math.max(knockdown,q.fighters[1].knockdown);}
   x=q.fighters[0].x;
  }
  if(expected[i]){assert.equal(projectile.style,expected[i]);assert.equal(projectile.level,i===5?'low':'mid');}
  else{assert(contact&&(i===1?knockdown===0:knockdown>0)&&x>105,WILDS_DUEL_FIGHTERS[i].id+' moving knockdown');assert.equal(projectile,undefined);}
  if(i===1)assert.equal(duelMoveFor(WILDS_DUEL_FIGHTERS[i],'special').level,'low');
  rows.push({id:a.cfg.id,style:projectile?.style||'melee',speed:projectile?.vx,level:projectile?.level||duelMoveFor(a.cfg,'special').level,contact,knockdown});
 }
 assert.equal(new Set(rows.filter(r=>r.style!=='melee').map(r=>r.speed)).size,4);
 console.log('Specials:',JSON.stringify(rows));
});
