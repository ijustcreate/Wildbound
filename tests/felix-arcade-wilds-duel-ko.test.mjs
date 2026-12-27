import test from 'node:test';import assert from 'node:assert/strict';
import {createWildsDuelGame} from '../src/felix-arcade-wilds-duel.mjs';
function setup({roundWins=[0,0]}={}){
 const sound=[],g=createWildsDuelGame({players:2,seed:17,onSound:id=>sound.push(id)});g.start();for(let i=0;i<100;i++)g.update(1/60,{});
 const s=g.exportSave();s.phase='fight';s.wins=roundWins;s.hitstop=0;s.round=roundWins[0]+roundWins[1]+1;
 for(const [i,x] of [[0,150],[1,180]])Object.assign(s.fighters[i],{x,y:181,vx:0,vy:0,stun:0,blockstun:0,knockdown:0,wakeInv:0,landRecovery:0,guard:false,attack:null,lastAttack:null,buffer:null,bufferTime:0,dirs:[],grounded:true});
 s.fighters[1].hp=1;assert(g.importSave(s));return {g,sound};
}
const advance=(g,n,v={})=>{for(let i=0;i<n;i++)g.update(1/60,v)};
test('lethal rising cut preserves actual airborne KO fall, hits ground once, settles then records one round',()=>{
 const {g,sound}=setup();g.update(1/60,{attack:'heavy',y:1});
 for(let i=0;i<40&&g.getState().roundPhase!=='ko';i++)g.update(1/60,{});
 assert.equal(g.getState().roundPhase,'ko');let s=g.inspect();assert.equal(s.fighters[1].hp,0);assert(s.fighters[1].vy<0);assert(!s.fighters[1].grounded);assert(s.hitstop>0);
 const score=s.state.score,clock=s.state.roundTime;
 let min=181,landFrame=-1,resultFrame=-1;for(let i=0;i<120;i++){g.update(1/60,{x:1,attack:'heavyKick',p2:{x:-1,attack:'special'}});s=g.inspect();min=Math.min(min,s.fighters[1].y);if(landFrame<0&&s.fighters[1].grounded)landFrame=i;if(s.state.roundPhase==='result'){resultFrame=i;break;}assert.equal(s.state.score,score);assert.equal(s.state.roundTime,clock);assert.equal(s.fighters[0].attack,null);}
 assert(min<175);assert(landFrame>=0&&resultFrame-landFrame>=15);assert.deepEqual(s.state.wins,[1,0]);assert.equal(s.state.score,score+500);assert.equal(sound.filter(x=>x==='duel-ko-impact').length,1);
 const pos=s.fighters[1].x;advance(g,35,{x:1,attack:'special'});assert.equal(g.inspect().fighters[1].x,pos);assert.equal(sound.filter(x=>x==='duel-ko-impact').length,1);
});
test('airborne KO checkpoint restores deterministically; first to two wins results and free acknowledgement returns selection',()=>{
 const {g}=setup({roundWins:[1,0]});g.update(1/60,{attack:'heavy',y:1});for(let i=0;i<40&&g.getState().roundPhase!=='ko';i++)g.update(1/60,{});
 const r=createWildsDuelGame({players:2});assert(r.importSave(g.exportSave()));advance(g,25);advance(r,25);const ri=r.inspect(),gi=g.inspect();assert(ri.state.highScore>=gi.state.highScore);ri.state.highScore=gi.state.highScore;assert.deepEqual(ri,gi);
 for(let i=0;i<300&&g.getState().mode==='playing';i++)g.update(1/60,{});assert.equal(g.getState().mode,'won');assert.deepEqual(g.getState().wins,[2,0]);assert.equal(g.getState().resultAction,'FIGHTER SELECT');
 const high=g.getState().highScore,selection=g.getState().selection;assert(g.returnToTitle());assert.equal(g.getState().mode,'title');assert.equal(g.getState().highScore,high);assert.deepEqual(g.getState().selection,selection);assert(g.selectFighter(0,3));assert(g.start());assert.equal(g.getState().round,1);assert.deepEqual(g.getState().wins,[0,0]);
});
