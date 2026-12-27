import test from 'node:test';import assert from 'node:assert/strict';
import {createWildsDuelGame} from '../src/felix-arcade-wilds-duel.mjs';
import {decideDuelCPU,duelAIInterval,DUEL_AI_LEVELS} from '../src/felix-arcade-wilds-duel-ai.mjs';
function pilot(s,last){const[a,b]=s.fighters,d=Math.abs(a.x-b.x),face=Math.sign(b.x-a.x),danger=b.attack&&d<45;let x=0,y=0,action=false,secondary=false;if(danger&&b.attack.t<.13){x=-face;y=b.attack.kind==='low'?1:0}else if(d>30)x=face;else if(!a.attack&&a.stun<=0){if(a.energy>=30&&d>24){secondary=!last.b;x=face;}else action=!last.a}last.a=action;last.b=secondary;return{x,y,action,secondary}}
function run({difficulty='normal',enemy=1,active=true,seed=0x7c5331}={}){
 const g=createWildsDuelGame({difficulty,seed});g.selectFighter(1,enemy);g.start();const counts={guard:0,moveAway:0,special:0,projectile:0,low:0,plans:{}};let prev=null,last={};
 for(let i=0;i<12000&&g.getState().mode==='playing';i++){const s=g.inspect(),[a,b]=s.fighters;if(s.state.roundPhase==='fight'){counts.plans[s.aiPlan]=(counts.plans[s.aiPlan]||0)+1;counts.guard+=+b.guard;counts.special+=+(b.attack?.kind==='special');counts.projectile+=+s.shots.some(p=>p.owner===1);counts.low+=+b.crouch;if(prev!==null&&Math.sign(a.x-b.x)*(b.x-prev)<-.1)counts.moveAway++;prev=b.x;}g.update(1/60,active?pilot(s,last):{});}
 return {g,counts,state:g.getState()};
}
test('normal melee opponent actually backs away, guards, crouches and uses specials; attentive player wins, idle player loses',()=>{
 const best=run(),idle=run({active:false});console.log('normal melee',best.counts,'idle result',idle.state.wins);
 assert.equal(best.state.mode,'won');assert.equal(idle.state.mode,'lost');assert(best.counts.guard>25&&best.counts.moveAway>20&&best.counts.special>0&&best.counts.low>0);
 assert(best.counts.plans.retreat>0&&best.counts.plans['reset-spacing']>0);
});
test('ranged Ash Magus actually kites and fires a projectile while approachable for skilled player',()=>{
 const mage=run({enemy:3});console.log('normal ranged',mage.counts);assert.equal(mage.state.mode,'won');assert(mage.counts.plans.kite>0);assert(mage.counts.projectile>0);assert(mage.counts.moveAway>25);
});
test('reaction delay and difficulty tiers are deterministic; CPU is blind to raw new player inputs',()=>{
 assert(duelAIInterval('easy',()=>.5)>duelAIInterval('normal',()=>.5));assert(duelAIInterval('normal',()=>.5)>duelAIInterval('hard',()=>.5));assert(DUEL_AI_LEVELS.hard.punish>DUEL_AI_LEVELS.easy.punish);
 const g=createWildsDuelGame({difficulty:'hard',seed:9});g.start();for(let i=0;i<100;i++)g.update(1/60,{});let save=g.exportSave(),a=createWildsDuelGame(),b=createWildsDuelGame();assert(a.importSave(save));assert(b.importSave(save));assert.equal(a.inspect().aiDifficulty,'hard');a.update(1/60,{attack:'heavy'});b.update(1/60,{attack:'lightKick'});assert.equal(a.inspect().aiPlan,b.inspect().aiPlan);assert.equal(a.inspect().fighters[1].attack?.kind,b.inspect().fighters[1].attack?.kind);
 for(let i=0;i<100;i++)g.update(1/60,{x:-1});save=g.exportSave();const r=createWildsDuelGame();assert(r.importSave(save));for(let i=0;i<160;i++){const input={x:i%40<20?1:0,attack:i%30===0?'mediumKick':null};g.update(1/60,input);r.update(1/60,input);}assert.deepEqual(g.inspect(),r.inspect());
});
test('visible whiff recovery creates real punish intent; committed active move may instead be guarded',()=>{
 const g=createWildsDuelGame({players:2});g.start();for(let i=0;i<100;i++)g.update(1/60,{});let [other,f]=g.inspect().fighters;
 f.x=180;other.x=138;f.face=-1;other.face=1;f.energy=5;
 const def={start:.15,active:.08,total:.65,level:'mid',box:[7,40,-40,-20]};
 other.attack={kind:'heavy',t:.43,def,hitResult:null};assert.equal(decideDuelCPU(f,other,[],()=>.1,'normal').plan,'whiff-punish');
 other.attack.t=.10;assert.equal(decideDuelCPU(f,other,[],()=>.1,'normal').plan,'guard');
 other.attack={...other.attack,def:{...def,level:'low'}};assert.equal(decideDuelCPU(f,other,[],()=>.1,'normal').y,1);
});
test('easy defense is deliberately less reliable while normal and hard retain their reaction and guard profile',()=>{
 const g=createWildsDuelGame({players:2});g.start();for(let i=0;i<100;i++)g.update(1/60,{});const [other,f]=g.inspect().fighters;
 f.x=180;other.x=138;f.face=-1;other.face=1;f.energy=0;
 other.attack={kind:'heavy',t:.10,def:{start:.15,active:.08,total:.65,level:'mid',box:[7,40,-40,-20]}};
 assert.notEqual(decideDuelCPU(f,other,[],()=>.20,'easy').plan,'guard');assert.equal(decideDuelCPU(f,other,[],()=>.20,'normal').plan,'guard');assert.equal(decideDuelCPU(f,other,[],()=>.20,'hard').plan,'guard');
 assert.equal(decideDuelCPU(f,other,[],()=>.07,'easy').plan,'guard');
 const easy=run({difficulty:'easy'}),normal=run({difficulty:'normal'});assert.equal(easy.state.mode,'won');assert(easy.counts.guard<normal.counts.guard);
});
