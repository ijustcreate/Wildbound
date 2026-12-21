import test from 'node:test';
import assert from 'node:assert/strict';
import {castleResidents,tickCastleResidents,castleResidentDialogue,castleResidentDialogueAction,castleResidentPrompt,interactCastleResident} from '../src/wild-castle-residents.mjs';
import {castleInteriorBlocked,toCastleWorld} from '../src/wild-castle.mjs';
import {castleInteriorPlan} from '../src/wild-castle-interior.mjs';
import {ITEMS} from '../src/items.mjs';
import {sampleWhip,WHIP_SEGMENTS} from '../src/whip-visual.mjs';
import {playerPose} from '../src/player-motion.mjs';

function visit(){
  const p={device:'keyboard',hp:10,inventory:[],...toCastleWorld({x:754,y:479})};
  const g={time:0,sky:{elapsed:30},players:[p],trainTest:{design:{wildLands:true,activeRoom:'castle-greyhaven-2'}}};
  const count=castleResidents(g,2).find(a=>a.id==='greyhaven-dracula');
  return {g,p,count};
}
test('Count sleeps beside an interactive coffin and owns Pip independently per castle',()=>{
  const {g,p,count}=visit();
  assert.ok(castleInteriorPlan(2).furniture.find(f=>f.kind==='coffin'));
  assert.ok(count.sleeping);
  assert.equal(castleInteriorBlocked(2,p.x,p.y,9),false);
  const behindScreen={...p,...toCastleWorld({x:669,y:437})};
  assert.equal(castleResidentPrompt(g,behindScreen),'');
  assert.equal(castleResidentPrompt(g,p),'KNOCK ON THE COFFIN');
  assert.ok(interactCastleResident(g,p));
  assert.match(castleResidentDialogue(g,p).text,/knock/);
  castleResidentDialogueAction(g,p,'lesson');
  assert.match(castleResidentDialogue(g,p).text,/Pip/);
  assert.equal(count.inventory.pop().type,'pip_the_bat');
  assert.equal(visit().count.inventory[0].qty,1);
});
test('Dracula walks the castle circuit and offers his garments once each',()=>{
  const {g,p,count}=visit();
  for(const [elapsed,index,story,item] of [[250,3,1,'dracula_waistcoat'],[310,4,2],[400,5,3,'nightcourt_cloak'],[460,0,2]]){
    g.sky.elapsed=elapsed;
    let walked=false;
    for(let i=0;i<640;i++){
      g.time+=.1;tickCastleResidents(g,.1);
      walked ||= count.moving;
      const q=toCastleWorld(count);
      assert.equal(castleInteriorBlocked(count.story,q.x,q.y,count.radius),false);
    }
    assert.ok(walked);
    assert.equal(count.index,index);assert.equal(count.story,story);assert.equal(count.sleeping,index===0);
    if(!item)continue;
    g.trainTest.design.activeRoom='castle-greyhaven-'+story;
    Object.assign(p,toCastleWorld({x:count.x,y:count.y+18}));
    assert.ok(interactCastleResident(g,p));
    assert.equal(p.ui.castleResident,count.id);
    castleResidentDialogueAction(g,p,'lesson');
    castleResidentDialogueAction(g,p,'gift');
    assert.ok(p.inventory.some(i=>i?.type===item));
    assert.equal(count.equipment[ITEMS[item].slot],item);
    assert.ok(!castleResidentDialogue(g,p).choices.some(o=>o.action==='gift'));
    castleResidentDialogueAction(g,p,'close');
  }
});
test('Spline returns to its hand-local curl across both combo beats',()=>{
  const curl=sampleWhip('idle',0).points;
  assert.equal(curl.length,3*(WHIP_SEGMENTS+1));
  for(const t of [0,.43,1])assert.deepEqual(sampleWhip('sword_combo',t).points,curl);
  for(const t of [.1,.4,.6,.9]){
    const a=sampleWhip('swipe_one',t,'R').points,b=sampleWhip('swipe_one',t,'L').points;
    for(let i=0;i<a.length;i+=3)assert.ok(Math.abs(a[i]+b[i])<1e-6);
  }
});
test('Front whip animation keeps an open arc away from the body and reconnects to idle',()=>{
  const front=t=>sampleWhip('swipe_one',t,'R',undefined,0,true).points;
  const rest=sampleWhip('idle',0,'R',undefined,0,true).points;
  assert.deepEqual(front(0),rest);
  assert.deepEqual(front(1),rest);
  for(let i=0;i<=100;i++){
    const path=front(i/100);
    assert.deepEqual([...path.slice(0,3)],[0,0,0]);
    assert.ok(Math.max(...path.filter((_,j)=>j%3===0))>9);
  }
  assert.ok(front(.51).at(-1)<-35);
});
test('Dracula gestures with his arms while the hips and feet stay in idle',()=>{
  const {count}=visit();
  for(const t of [0,.25,.5,.75,1]){
    const idle=playerPose({...count,animationAction:'idle'},t);
    const gesture=playerPose({...count,animationAction:'interact',animationProgress:t},t);
    for(const joint of ['pelvis','footL','footR','kneeL','kneeR'])assert.deepEqual(gesture[joint],idle[joint]);
    if(t===.5)assert.notDeepEqual(gesture.handR,idle.handR);
    if(t===0||t===1)assert.deepEqual(gesture.handR,idle.handR);
  }
});
