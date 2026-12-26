import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildsDuelGame,WILDS_DUEL_FIGHTERS} from '../src/felix-arcade-wilds-duel.mjs';
import {DUEL_MOVES,duelOverlap,duelAttackBox,duelPushbox,resolveDuelPush} from '../src/felix-arcade-wilds-duel-combat.mjs';
const step=(g,n,v={})=>{for(let i=0;i<n;i++)g.update(1/60,v)};
function duel({x=150,y=185,p1=0,p2=0,face=1}={}){
 const g=createWildsDuelGame({players:2,seed:1234});g.selectFighter(0,p1);g.selectFighter(1,p2);g.start();step(g,100);
 const s=g.exportSave();s.phase='fight';s.hitstop=0;
 for(const [i,xx] of [[0,x],[1,y]])Object.assign(s.fighters[i],{x:xx,y:181,face:i===0?face:-face,vx:0,vy:0,grounded:true,attack:null,guard:false,crouch:false,stun:0,knockdown:0,wakeInv:0,landRecovery:0,dirs:[]});
 assert(g.importSave(s));return g;
}
test('native timing table has six distinct normal hitboxes and explicit recovery frames',()=>{
 const data=['light','medium','heavy','lightKick','mediumKick','heavyKick'].map(k=>DUEL_MOVES[k]);
 assert.equal(new Set(data.map(d=>JSON.stringify([d.startup,d.activeFrames,d.recovery,d.box]))).size,6);
 for(const d of Object.values(DUEL_MOVES)){assert(d.startup>0&&d.activeFrames>0&&d.recovery>0);assert(Math.abs(d.total*60-(d.startup+d.activeFrames+d.recovery))<1e-8);}
});
test('startup cannot hit, active contact lands once, whiff remains out of range, jump clears low hit',()=>{
 let g=duel();g.update(1/60,{attack:'light'});assert.equal(g.getState().p2Hp,100);assert.equal(g.inspect().fighters[0].hitbox,null);
 step(g,DUEL_MOVES.light.startup);assert(g.getState().p2Hp<100);const hp=g.getState().p2Hp;step(g,25);assert.equal(g.getState().p2Hp,hp);
 g=duel({x:100,y:220});g.update(1/60,{attack:'heavyKick'});step(g,40);assert.equal(g.getState().p2Hp,100);
 g=duel({x:155,y:180});step(g,12,{p2:{y:-1}});g.update(1/60,{attack:'mediumKick',y:1});step(g,15);assert.equal(g.getState().p2Hp,100);
});
test('standing guard cannot block a low; crouching back guard can; normal chip cannot farm score',()=>{
 let g=duel({x:335,y:366});step(g,12,{p2:{x:1}});g.update(1/60,{attack:'lightKick',y:1,p2:{x:1}});step(g,16,{p2:{x:1}});assert(g.getState().p2Hp<100);
 g=duel({x:335,y:366});step(g,12,{p2:{x:1,y:1}});g.update(1/60,{attack:'lightKick',y:1,p2:{x:1,y:1}});step(g,16,{p2:{x:1,y:1}});assert.equal(g.getState().p2Hp,100);assert.equal(g.getState().score,0);
});
test('relative quarter motion and rising motion work on both sides; energy is spent only once',()=>{
 let g=duel({x:90,y:260});
 step(g,4,{y:1,p2:{y:1}});step(g,3,{x:1,y:1,p2:{x:-1,y:1}});g.update(1/60,{x:1,attack:'light',p2:{x:-1,attack:'light'}});
 let s=g.inspect();assert.equal(s.fighters[0].attack.kind,'special');assert.equal(s.fighters[1].attack.kind,'special');assert(s.fighters[0].energy<20&&s.fighters[1].energy<20);
 g=duel();step(g,4,{x:1});step(g,3,{y:1});g.update(1/60,{x:1,y:1,attack:'medium'});assert.equal(g.inspect().fighters[0].attack.kind,'rising');
});
test('confirmed light links into medium through hitstop; knockdown grants short wake safety',()=>{
 let g=duel({x:150,y:179});g.update(1/60,{attack:'light'});for(let i=0;i<12&&g.getState().p2Hp===100;i++)g.update(1/60,{});
 assert(g.getState().p2Hp<100);g.update(1/60,{attack:'medium'});step(g,8);
 assert.equal(g.inspect().fighters[0].attack.kind,'medium');
 g=duel({x:150,y:180});g.update(1/60,{attack:'heavyKick'});step(g,20);assert(g.inspect().fighters[1].knockdown>0);
 const hp=g.getState().p2Hp;step(g,9,{attack:'light'});assert.equal(g.getState().p2Hp,hp);
});
test('forward heavy throws a nearby guarded opponent and six body profiles have non-overlapping pushboxes',()=>{
 const g=duel({x:339,y:366,p1:2});step(g,10,{p2:{x:1}});g.update(1/60,{x:1,attack:'heavy',p2:{x:1}});assert.equal(g.inspect().fighters[0].attack.kind,'throw');step(g,10,{p2:{x:1}});assert(g.getState().p2Hp<100);
 for(const a of WILDS_DUEL_FIGHTERS)for(const b of WILDS_DUEL_FIGHTERS){const f={x:350,y:181,cfg:a},o={x:350,y:181,cfg:b};resolveDuelPush(f,o);assert(!duelOverlap(duelPushbox(f),duelPushbox(o)),a.id+' '+b.id);}
});
test('old checkpoint validation is nonmutating and actual selected cfg survives restoration',()=>{
 const g=duel({p1:1,p2:5}),saved=g.exportSave();for(const f of saved.fighters)for(const k of ['dirs','blockstun','knockdown','wakeInv','landRecovery'])delete f[k];
 const h=createWildsDuelGame({players:2}),before=h.getState();assert(h.validateSave(saved));assert.deepEqual(h.getState(),before);
 assert(h.importSave(saved));assert.equal(h.inspect().fighters[0].cfg.id,'skeleton');assert.equal(h.inspect().fighters[1].cfg.id,'golem');
});
