import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildsDuelGame,WILDS_DUEL_FIGHTERS} from '../src/felix-arcade-wilds-duel.mjs';
import {wildsDuelPose} from '../src/felix-arcade-wilds-duel-fighters.mjs';
import {duelMoveFor} from '../src/felix-arcade-wilds-duel-combat.mjs';
import {decideDuelCPU} from '../src/felix-arcade-wilds-duel-ai.mjs';

const step=(g,n,v={})=>{for(let i=0;i<n;i++)g.update(1/60,v);};
const pose=(cfg,kind,t)=>wildsDuelPose({cfg,face:1,hp:cfg.hp,grounded:!kind.startsWith('air'),attack:{kind,t,def:duelMoveFor(cfg,kind)},anim:{state_name:'attack',frame_index:0}});
const angle=(a,b,c)=>{
 const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
 return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;
};
test('actual active straight punch chains use shoulder anchors, real strike bounds and smooth extension through startup',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS)for(const kind of ['light','medium','heavy','crouchJab','crouchCross','air','airHeavy','uppercut','rising']){
  const d=duelMoveFor(cfg,kind),q=pose(cfg,kind,d.start+d.active*.5);
  const side=q.strikeSide,h=side==='far'?q.farHand:q.nearHand,e=side==='far'?q.farElbow:q.nearElbow;
  const shoulder=side==='far'?[q.shoulder[0]-4,q.shoulder[1]]:[q.shoulder[0]+Math.max(3,Math.round(q.p.w*.45)),q.shoulder[1]+1];
  assert(angle(shoulder,e,h)<28,cfg.id+' '+kind+' broken elbow: '+angle(shoulder,e,h));
  if(!['uppercut','rising'].includes(kind)){
   assert(h[0]>shoulder[0]);assert(Math.abs(h[1]-shoulder[1])<7,cfg.id+' '+kind+' vertically curved punch');
  }else{
   assert(h[1]<q.center[1],cfg.id+' raising hand above head');assert(shoulder[1]>e[1]&&e[1]>h[1]);
  }
  assert(pose(cfg,kind,d.start*.85).ext>.65,kind+' starts extension before contact');
  assert(pose(cfg,kind,d.total-.001).ext<.02);
  const scale=cfg.scale/2.52;
  assert(h[1]*scale>=d.box[2]-4&&h[1]*scale<=d.box[3]+4,cfg.id+' '+kind+' outside vertical strike');
 }
});
test('all six fighters plant one support foot, extend kick knee and ankle in order, and point their actual boot along the shin',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS){
  for(const kind of ['lightKick','mediumKick','heavyKick','low','sweep','lowRoundhouse','airKick','airHeavyKick']){
   const d=duelMoveFor(cfg,kind),q=pose(cfg,kind,d.start+.001),a=[q.hip[0]+3,q.hip[1]];
   assert(q.nearAnkle&&q.nearToe);
   assert(angle(a,q.nearK,q.nearAnkle)<27,cfg.id+' '+kind+' broken knee '+angle(a,q.nearK,q.nearAnkle));
   assert(q.nearK[0]>a[0]&&q.nearAnkle[0]>q.nearK[0]&&q.nearToe[0]>q.nearAnkle[0],cfg.id+' '+kind+' backward joint');
   assert(angle(q.nearK,q.nearAnkle,q.nearToe)<20,cfg.id+' '+kind+' boot orientation');
   if(!q.air)assert.equal(q.farFoot[1],0);
  }
  const low=pose(cfg,'lowRoundhouse',duelMoveFor(cfg,'lowRoundhouse').start),high=pose(cfg,'heavyKick',duelMoveFor(cfg,'heavyKick').start);
  assert(high.nearToe[1]<low.nearToe[1]-10);
  const chamber=pose(cfg,'heavyKick',duelMoveFor(cfg,'heavyKick').start*.36);
  assert(chamber.nearK[1]<chamber.hip[1]&&chamber.nearK[0]>chamber.nearAnkle[0]);
 }
});
function prepared({p1=0,p2=1}={}){
 const g=createWildsDuelGame({players:2,seed:4});g.selectFighter(0,p1);g.selectFighter(1,p2);g.start();step(g,100);
 const s=g.exportSave();s.hitstop=0;
 for(const [i,x] of [[0,100],[1,270]])Object.assign(s.fighters[i],{x,y:181,vx:0,vy:0,grounded:true,stun:0,knockdown:0,landRecovery:0,wakeInv:0,attack:null,dirs:[],buffer:null,bufferTime:0,jumpBuffer:0,lastUp:false,lastAttack:null});
 assert(g.importSave(s));return g;
}
test('down plus heavy always selects the meter-free rising uppercut, including diagonals and both controllers',()=>{
 for(let i=0;i<6;i++){
  const g=prepared({p1:i,p2:(i+1)%6});
  step(g,4,{x:1,p2:{x:-1}});step(g,2,{y:1,p2:{y:1}});
  const energy=g.inspect().fighters.map(f=>f.energy);
  g.update(1/60,{x:1,y:1,attack:'heavy',p2:{x:-1,y:1,attack:'heavy'}});
  for(const [j,f] of g.inspect().fighters.entries()){
   assert.equal(f.attack.kind,'uppercut');assert(f.energy>=energy[j]);assert(f.attack.def.box[2]<-70);
  }
 }
});
test('a shallow UP tap jumps on the first legal frame; release tap through hitstop, landing or late recovery is buffered exactly once',()=>{
 let g=prepared();g.update(1/60,{y:-.44});let f=g.inspect().fighters[0];assert(f.y<181&&!f.grounded&&f.jumpBuffer===0);
 step(g,80,{y:-.44});assert.equal(g.inspect().fighters[0].y,181,'holding up does not repeat');
 g=prepared();let s=g.exportSave();s.hitstop=.08;assert(g.importSave(s));g.update(1/60,{y:-1});step(g,8);assert(g.inspect().fighters[0].y<181,'hitstop tap retained');
 g=prepared();s=g.exportSave();s.fighters[0].landRecovery=.08;assert(g.importSave(s));g.update(1/60,{y:-1});assert.equal(g.inspect().fighters[0].y,181);step(g,7);assert(g.inspect().fighters[0].y<181,'landing recovery tap retained');
 g=prepared();s=g.exportSave();s.fighters[0].attack={kind:'heavy',t:duelMoveFor(s.fighters[0].cfg,'heavy').total-.07,face:1,hit:false,combo:1};assert(g.importSave(s));g.update(1/60,{y:-1});assert.equal(g.inspect().fighters[0].y,181,'no free attack cancels');step(g,7);assert(g.inspect().fighters[0].y<181,'late committed recovery retains jump');
});
test('AI marks finite travel targets rather than unbounded forward inputs, and actual backsteps remain movement not permanent block',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS){
  const f={cfg,face:-1,x:310,energy:0,grounded:true},other={cfg:WILDS_DUEL_FIGHTERS[0],face:1,x:50,grounded:true};
  const v=decideDuelCPU(f,other,[],()=>.40,'easy');
  assert.equal(v.plan,'approach');assert(v.targetX>=f.x-25&&v.targetX<f.x);assert(Math.abs(v.x)<1);
 }
 const g=createWildsDuelGame({seed:0x7c5331,difficulty:'easy'});g.start();step(g,100);
 let sawStop=false,sawBack=false,sawNormal=false;
 for(let i=0;i<3600&&g.getState().mode==='playing';i++){
  const z=g.inspect(),[a,b]=z.fighters,v=g.exportSave().aiInput;
  if(v?.settled&&z.aiPlan==='measure')sawStop=true;
  if(v?.walkBack&&Math.abs(b.vx)>5&&!b.guard)sawBack=true;
  if(b.attack&&!['rising','special'].includes(b.attack.kind))sawNormal=true;
  const dist=Math.abs(a.x-b.x);g.update(1/60,dist>39?{x:Math.sign(b.x-a.x)}:i%15===0?{attack:'light'}:{});
 }
 assert(sawStop&&sawBack&&sawNormal,JSON.stringify({sawStop,sawBack,sawNormal}));
});
