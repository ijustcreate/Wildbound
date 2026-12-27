import test from 'node:test';
import assert from 'node:assert/strict';
import {drawArcadeTitleArt,drawDuelAttract,drawHockeyLobbyArt,drawBurrowTitleScene} from '../src/felix-arcade-title-art.mjs';
const atlas={width:512,height:3584,complete:true};
function commands(draw,time){
 const ops=[];let ctx={fillStyle:'',filter:'none',font:'',globalAlpha:1,save(){},restore(){},scale(...args){ops.push(['scale',...args])},fillRect(...args){ops.push(['fill',this.fillStyle,...args])},fillText(...args){ops.push(['text',this.fillStyle,...args])},drawImage(_,...args){ops.push(['sprite',...args])}};
 draw(ctx,time);return ops;
}
for(const id of ['underhold','frog-crossing','ghost-maze','prize-claw']){
 test(id+' animates native pixel composition at title clock, deterministic at same instant',()=>{
  const draw=(ctx,t)=>drawArcadeTitleArt(ctx,id,t,atlas),a=commands(draw,0),b=commands(draw,1.32);
  assert.notDeepEqual(a,b);assert.deepEqual(commands(draw,0),a);
  assert(a.some(o=>o[0]==='fill'&&o.slice(2).every(Number.isFinite)));
  assert(!a.some(o=>o[0]==='text'&&String(o[2]).includes('PRESS START')));
  if(id==='underhold'||id==='ghost-maze')assert(a.some(o=>o[0]==='sprite'&&o.length===9),'uses the native sprite atlas');
 });
}
test('duel has separate original animated title illustration, using actual character rigs',()=>{
 const a=commands(drawDuelAttract,0),b=commands(drawDuelAttract,1.1);
 assert.notDeepEqual(a,b);assert(a.some(o=>o[0]==='text'&&o[2]==='SIX CHAMPIONS · ONE ARENA'));
});
test('hockey exhibition title moves puck and strikers in both orientations',()=>{
 for(const [w,h] of [[640,360],[360,640]]){const draw=(c,t)=>drawHockeyLobbyArt(c,w,h,t);assert.notDeepEqual(commands(draw,0),commands(draw,1.3));}
});
test('Burrow art no longer duplicates Start behind actual host menu',()=>{const a=commands(drawBurrowTitleScene,0);assert(!a.some(o=>o[0]==='text'&&String(o[2]).includes('PRESS START')));});
