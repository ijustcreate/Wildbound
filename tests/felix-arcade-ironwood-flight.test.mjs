import test from 'node:test';
import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,ironwoodContacts} from '../src/felix-arcade-ironwood-siege.mjs';
import {ironwoodBatHeight,ironwoodBatMeleeReach,ironwoodBatProjectileReach} from '../src/felix-arcade-ironwood-flight.mjs';
const bat={type:'bat',id:7,phase:'approach',anim:1,timer:0};
test('bat cruise lifts at least 12 pixels, descends into contact strike, recovers, dies to ground',()=>{
 const heights=Array.from({length:60},(_,i)=>ironwoodBatHeight({...bat,anim:i/60}));assert(Math.min(...heights)>=12);assert(Math.max(...heights)<=18.01);
 assert(ironwoodBatHeight({...bat,phase:'windup',timer:.001})<5.1);assert(ironwoodBatHeight({...bat,phase:'strike',timer:.12})<8);assert(ironwoodBatHeight({...bat,phase:'recover',timer:.01})>11);
 assert(ironwoodBatHeight({...bat,life:0,deathHeight:15})===0);assert(ironwoodBatHeight({...bat,life:.35,deathHeight:15})===7.5);
});
test('flying bat does not ground-collide until it dips; actual melee and projectile reach include elevation',()=>{
 const ground={id:1,x:20,y:20,radius:10},flying={...bat,x:20,y:20,radius:10};assert(!ironwoodContacts([ground,flying]).get(1).includes(7));assert(ironwoodContacts([ground,{...flying,phase:'strike',timer:.12}]).get(1).includes(7));
 assert(ironwoodBatMeleeReach(flying,{kind:'heavy'}));assert(ironwoodBatMeleeReach({...flying,phase:'strike',timer:.12},{kind:'light',combo:0}));assert(ironwoodBatProjectileReach(flying,{style:'arrow'}));
});
function engine(hero,phase){const g=createIronwoodSiegeGame({seed:101});g.start(101,hero);const s=g.exportSave();s.player.x=100;s.player.y=163;s.player.dir=1;const e={...s.enemies[0],type:'bat',x:hero==='archer'?150:124,y:163,phase,anim:0,timer:phase==='windup'?.12:0,emerge:0,entryPortal:0,hp:23,maxHp:23,cd:10,stun:0,kx:0,ky:0};s.enemies=[e];s.props=s.props.map(p=>({...p,hp:0}));assert(g.importSave(s));return g;}
test('actual player can hit lowered bat with sword and hovering bat with arrow; save restores active flight',()=>{
 for(const [hero,phase] of [['barbarian','windup'],['archer','approach']]){const g=engine(hero,phase);for(let i=0;i<30;i++)g.update(1/60,{fire:true});assert(g.getState().kills>0||g.snapshot().enemies[0]?.hp<23,hero);let save=g.exportSave(),b=createIronwoodSiegeGame();assert(b.importSave(save));assert.deepEqual(b.snapshot(),g.snapshot());}
});
