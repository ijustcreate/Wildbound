import test from 'node:test';import assert from 'node:assert/strict';
import {createBurrowBlitzGame as make,BURROW_RULES as R} from '../src/felix-arcade-burrow-blitz.mjs';
import {BURROW_SOUND_IDS,MIDNIGHT_SOUND_IDS} from '../src/felix-arcade-audio.mjs';
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input);};
const setup=(sounds=[])=>{const g=make({seed:12345,onSound:id=>sounds.push(id)});g.start();const s=g.exportSave();s.state.roundDelay=0;s.state.inv=999;for(const e of s.foes){e.stun=999;e.entering=0;}return {g,s,sounds};};
const pos=(x,y,dir=3)=>({gx:x,gy:y,tx:x,ty:y,x:x*16+8,y:y*16+8,remaining:0,dir,moveDir:dir,entering:0,moving:false,mine:null,falling:false});
test('three contact taps and break have original isolated event cues; notice lasts beyond a frame',()=>{
 const {g,s,sounds}=setup();Object.assign(s.player,pos(10,0));assert(g.importSave(s));sounds.length=0;tick(g,60,{y:1});
 assert.equal(sounds.filter(id=>id==='burrow-tap').length,3);assert.equal(sounds.filter(id=>id==='burrow-break').length,1);
 tick(g,24,{y:-1,secondary:true});assert(sounds.includes('burrow-ladder'));assert(g.getState().message.includes('LADDER'));assert(g.getState().messageTime>0);
 assert(BURROW_SOUND_IDS.every(id=>!MIDNIGHT_SOUND_IDS.includes(id)));
});
test('near diagonal stick keeps prior axis, ladder reverses mid-cell without snapping',()=>{
 const {g,s}=setup();Object.assign(s.player,pos(10,0,3));assert(g.importSave(s));tick(g,5,{x:.7,y:.73});assert.equal(g.inspect().player.moveDir,3);assert(g.inspect().player.x>s.player.x);
 const t=g.exportSave();Object.assign(t.player,pos(11,2,2));assert(g.importSave(t));tick(g,5,{y:-1});const a=g.inspect().player;assert(a.remaining>0);tick(g,3,{y:1});const b=g.inspect().player;assert.equal(b.moveDir,0);assert(b.y>a.y);assert(b.y<=pos(11,2).y);
});
test('real enemy telegraph can be interrupted with the pump; no life lost on successful retreat',()=>{
 const {g,s,sounds}=setup();s.state.inv=0;Object.assign(s.player,pos(8,4));for(let x=5;x<12;x++){s.tiles[4][x]=0;s.tiles[5][x]=1;}s.ladders=s.ladders.filter(k=>{const [x,y]=k.split(',').map(Number);return s.tiles[y][x]===0;});s.rocks=[];
 Object.assign(s.foes[0],pos(8,4,1),{x:144,stun:0,speed:0});assert(g.importSave(s));tick(g);const start=g.inspect();assert(start.enemies[0].attackWindup>0);assert.equal(start.state.lives,3);tick(g,45,{x:1,action:true});assert.equal(g.getState().kills,1);assert.equal(g.getState().lives,3);assert(sounds.includes('burrow-warning')&&sounds.includes('burrow-latch')&&sounds.includes('burrow-pop'));assert(sounds.filter(id=>id==='burrow-pump').length===1);assert(sounds.filter(id=>id==='burrow-pressure').length===2);
 assert(g.importSave(s));tick(g);tick(g,15,{x:-1});assert.equal(g.getState().lives,3);
});
test('sticky silk can be cleared with normal pump; no extra button or moving into dirt',()=>{
 const {g,s,sounds}=setup();Object.assign(s.player,pos(4,0));s.trails=[{x:4,y:0,kind:'web',owner:s.foes[1].uid,t:5.5}];assert(g.importSave(s));tick(g,20,{action:true});assert(g.inspect().player.webbed);tick(g,12,{action:true});assert(!g.inspect().player.webbed);assert(!g.inspect().trails.some(t=>t.x===4&&t.y===0));assert(sounds.includes('burrow-silk'));assert.equal(g.inspect().player.x,s.player.x);
});
test('stage clear salvage preserves optional treasure and award only once across save/resume',()=>{
 const {g,s,sounds}=setup();for(const e of s.foes)e.dead=true;const t=s.treasure;Object.assign(s.player,pos(t.x-1,t.y));s.tiles[t.y][t.x-1]=0;s.tiles[t.y+1][t.x-1]=1;s.tiles[t.y+1][t.x]=1;s.ladders=s.ladders.filter(k=>{const [x,y]=k.split(',').map(Number);return s.tiles[y][x]===0;});
 assert(g.importSave(s));tick(g);const a=g.getState();assert.equal(a.wave,1);assert(a.stageClear>4.9);assert(a.levelBonus>0);
 const h=make({seed:12345,onSound:id=>sounds.push(id)});assert(h.importSave(g.exportSave()));tick(h,80,{x:1});assert.equal(h.getState().wave,1);assert.equal(h.getState().treasures,1);assert(h.getState().score>=a.score+t.value);assert(h.getState().score<a.score+t.value+50);assert(sounds.includes('burrow-treasure'));assert(sounds.filter(id=>id==='burrow-clear').length===1);
 tick(h,300);assert.equal(h.getState().wave,2);
});
test('distinct later strata contain real zombie actors, distinct authored open routes and still keep six starter rungs',()=>{
 const {g,s}=setup(),waves=[];for(let i=1;i<=5;i++){
  s.state.wave=i;s.state.stageClear=0;s.state.roundDelay=0;s.foes.forEach(e=>e.dead=true);
  if(i===5)break;assert(g.importSave(s));tick(g);const q=g.inspect();waves.push(q);assert.equal(q.state.wave,i+1);assert(q.ladders.length===6);assert.equal(q.enemies.length,i+3);
 }
 assert(waves[2].enemies.some(e=>e.id==='zombie')&&waves[3].enemies.some(e=>e.id==='zombie'));assert.notDeepEqual(waves[0].tiles,waves[1].tiles);assert.notDeepEqual(waves[1].tiles,waves[2].tiles);assert.notDeepEqual(waves[2].tiles,waves[3].tiles);
});
