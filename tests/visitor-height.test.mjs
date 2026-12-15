import test from 'node:test';
import assert from 'node:assert/strict';
import {carolMuppetFit} from '../src/diagon-carol-muppet-art.mjs';
import {drawDiagonCarolSpirit} from '../src/diagon-carol-spirit-art.mjs';
import {PLAYER_RENDER_SIZE} from '../src/render-settings.mjs';

test('puppets retain their size order below the explorer scale',()=>{
 const fit=carolKind=>carolMuppetFit({carolKind},0,PLAYER_RENDER_SIZE);
 const small=fit('tiny-tim'),adult=fit('bob'),tall=fit('fozziwig');
 assert.ok(small.size<adult.size&&adult.size<tall.size);
 assert.ok(adult.size>.84*PLAYER_RENDER_SIZE&&tall.size<PLAYER_RENDER_SIZE);
 assert.equal(fit('fred'),null);
});

test('human visitor rig scales at the feet without shrinking spirits',()=>{
 for(const carolKind of ['fred','belle','scrooge','christmas-past']){
  const calls=[];
  const ctx=new Proxy({translate:(...xy)=>calls.push(xy),scale:(...xy)=>calls.push(xy)},{get:(c,k)=>c[k]??(()=>{})});
  drawDiagonCarolSpirit(ctx,{carolKind,x:80,y:92,faceX:0,faceY:1},0,null,PLAYER_RENDER_SIZE);
  assert.deepEqual(calls[0],[80,92]);
  const [x,y]=calls[1];
  assert.equal(x,y);
  if(carolKind==='christmas-past')assert.equal(x,1);
  else assert.equal(Math.round(46*y),34);
 }
});
