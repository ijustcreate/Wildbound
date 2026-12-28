import test from 'node:test';import assert from 'node:assert/strict';
import {createBurrowBlitzGame,BURROW_RULES as R} from '../src/felix-arcade-burrow-blitz.mjs';
import {BURROW_DOWN_SECONDS,burrowFallPose,validBurrowDown} from '../src/felix-arcade-burrow-hose.mjs';
import {BURROW_SOUND_IDS,MIDNIGHT_SOUND_IDS,burrowOofBuffer} from '../src/felix-arcade-audio.mjs';
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input);};
function fixture({target=false,wall=false,contact=false,lives=3,onSound}={}){
 const g=createBurrowBlitzGame({seed:17,onSound});g.start();const s=g.exportSave(),gx=8,gy=4,x=gx*16+8,y=gy*16+8;
 for(let i=5;i<15;i++){s.tiles[gy][i]=wall&&i>=10?1:0;s.tiles[gy+1][i]=1;}
 s.ladders=s.ladders.filter(k=>{const [a,b]=k.split(',').map(Number);return s.tiles[b][a]===0;});s.rocks=[];
 Object.assign(s.player,{gx,gy,tx:gx,ty:gy,x,y,remaining:0,dir:3,moveDir:3,entering:0,moving:false});
 s.state.inv=contact?0:999;s.state.roundDelay=0;s.state.lives=lives;
 for(const e of s.foes){e.stun=999;e.entering=0;}
 let foe=s.foes[0];if(target||contact){const tx=contact?gx:gx+2,fx=contact?x+8:tx*16+8;Object.assign(foe,{gx:tx,gy,tx,ty:gy,x:fx,y,remaining:0,phase:false,entering:0,stun:contact?0:999,speed:contact?0:foe.speed,dir:1,moveDir:1});}
 assert(g.importSave(s));return {g,foe,x,y};
}
test('one missed tap visibly reaches the full 52px in open air then whips back even after release without gameplay effects',()=>{
 const {g,x,y}=fixture(),initial=g.getState();tick(g,1,{action:true});assert(g.inspect().hose.length>0&&g.inspect().hose.length<R.pumpRange);
 let max=0,lengths=[],sawHold=false,sawRecoil=false;
 for(let i=0;i<30;i++){tick(g);const h=g.inspect().hose;max=Math.max(max,h.length);sawHold ||=h.phase==='hold';sawRecoil ||=h.phase==='recoil';if(h.phase==='recoil')lengths.push(h.length);}
 assert.equal(max,R.pumpRange);assert(sawHold&&sawRecoil);assert(lengths.every((v,i)=>!i||v<=lengths[i-1]+1e-6));assert.equal(g.inspect().hose.phase,'idle');
 assert.equal(g.inspect().player.x,x);assert.equal(g.inspect().player.y,y);assert.equal(g.getState().score,initial.score);assert.equal(g.getState().kills,initial.kills);assert.equal(g.getState().pressure,0);assert.equal(g.inspect().latched,null);
});
test('wall-clipped miss never visibly passes through dirt and returning hose leaves grid unchanged',()=>{
 const {g}=fixture({wall:true});const tiles=g.inspect().tiles;tick(g,1,{action:true});let max=0;for(let i=0;i<30;i++){tick(g);max=Math.max(max,g.inspect().hose.length);}
 assert(max>=22&&max<=23.5,max);assert.deepEqual(g.inspect().tiles,tiles);assert.equal(g.inspect().latched,null);
});
test('real latch inflates on existing timing and release retracts hose while pressure decays',()=>{
 const {g,foe}=fixture({target:true});tick(g,18,{action:true});const before=g.inspect();assert.equal(before.latched,foe.uid);assert.equal(before.hose.phase,'latched');assert.equal(before.hose.length,32);assert(before.state.pressure>.42&&before.state.pressure<.49);
 tick(g,1);assert.equal(g.inspect().latched,null);assert.equal(g.inspect().hose.phase,'recoil');tick(g,14);assert.equal(g.inspect().hose.phase,'idle');assert(g.inspect().enemies.find(e=>e.uid===foe.uid).pressure<before.state.pressure);
});
test('real contact spends one life, attacker strikes and player stays until brief knockdown completes; pause/save resume preserves it safely',()=>{
 const sounds=[],{g,foe,x,y}=fixture({contact:true,onSound:id=>sounds.push(id)});tick(g);assert.equal(g.getState().lives,3);assert(g.inspect().enemies.find(e=>e.uid===foe.uid).attackWindup>0);tick(g,12);let st=g.inspect();assert.equal(st.state.lives,2);assert.equal(st.state.mode,'playing');assert.equal(st.down.attacker,foe.uid);assert.equal(st.player.x,x);assert.equal(st.player.y,y);assert.deepEqual(sounds.filter(id=>['burrow-warning','burrow-oof'].includes(id)),['burrow-warning','burrow-oof']);assert(Math.hypot(st.down.dx,st.down.dy)>0);
 tick(g,8,{x:1,action:true});const down=g.inspect().down;assert(down.age>0&&down.age<BURROW_DOWN_SECONDS);assert.equal(g.inspect().player.x,x);assert(burrowFallPose(down).angle!==0);
 assert(g.setPaused(true));const saved=g.exportSave();tick(g,200);assert.equal(g.inspect().down.age,down.age);
 const h=createBurrowBlitzGame({onSound:id=>sounds.push(id)});assert(h.importSave(saved));assert.equal(h.inspect().down.age,down.age);assert(h.setPaused(false));tick(h,30,{x:1,action:true});st=h.inspect();assert.equal(st.down,null);assert.equal(st.player.gx,10);assert.equal(st.player.gy,0);assert(st.roundDelay>0);assert.equal(st.state.lives,2);assert.equal(sounds.filter(id=>id==='burrow-oof').length,1);
 const bad=structuredClone(saved);bad.state.down.age=4;assert(!h.importSave(bad));assert(validBurrowDown(null,2));
});
test('last life shows same fall beat before actual game over, no teleport or duplicate damage',()=>{
 const sounds=[],{g,x,y}=fixture({contact:true,lives:1,onSound:id=>sounds.push(id)});tick(g);assert.equal(g.getState().lives,1);tick(g,12);assert.equal(g.getState().lives,0);assert.equal(g.getState().mode,'playing');assert(g.inspect().down.fatal);tick(g,10,{x:1});assert.equal(g.getState().mode,'playing');const save=g.exportSave(),h=createBurrowBlitzGame({onSound:id=>sounds.push(id)});assert(h.importSave(save));tick(h,30);assert.equal(h.getState().mode,'lost');assert.equal(h.inspect().player.x,x);assert.equal(h.inspect().player.y,y);assert.equal(h.getState().lives,0);assert.equal(sounds.filter(id=>id==='burrow-oof').length,1);
});
test('original short impact foley is finite bounded and not in another game event set',()=>{
 assert(BURROW_SOUND_IDS.includes('burrow-oof'));assert(BURROW_SOUND_IDS.includes('burrow-tap'));assert(BURROW_SOUND_IDS.every(id=>!MIDNIGHT_SOUND_IDS.includes(id)));
 for(const rate of [44100,48000]){const a=burrowOofBuffer({sampleRate:rate,createBuffer:(c,n)=>{const data=new Float32Array(n);return{getChannelData:()=>data}}}).getChannelData();let peak=0,energy=0;for(const x of a){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}assert(peak>.66&&peak<.7&&energy>0);assert.equal(Math.abs(a[0]),0);assert(Math.abs(a.at(-1))<.001);}
});
