import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {waterAt} from '../src/environment.mjs';
import {BAYOU_GOBLIN_HUT} from '../src/bayou-goblin-hut-layout.mjs';
import {ENERGY_SCORCH_LIMIT,ENERGY_TRAIL_LIFE,energyBladeContact,energyEffectOnLayer,tickEnergyMotionTail,tickEnergyBlade} from '../src/energy-blade.mjs';
import {ITEMS} from '../src/items.mjs';
import {synthesizeEnergyBlade} from '../src/energy-blade-sound.mjs';
import {CUES,SOUND_FILES} from '../src/sound-bank.mjs';

function setup(){
 const g=new Game(()=>.49,{deferWorld:true});g.addPlayer('keyboard','Reed blade tester');g.phase='play';
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const p=g.players[0],x=BAYOU_GOBLIN_HUT.cx,y=BAYOU_GOBLIN_HUT.front+33;
 g.trainTest.preparing=false;g.enemies=[];g.scenery=[];g.persist=()=>{};
 const sounds=[];g.onSound=cue=>sounds.push(cue);
 Object.assign(p,{x,y,faceX:1,faceY:0,equipment:{hand1:'energy_blade_green'}});
 return {g,p,sounds};
}

function trailSetup(equipment={hand1:'energy_blade_blue',hand2:'sister_saber_red'}){
 const g=new Game(()=>.49,{deferWorld:true}),p=g.addPlayer('keyboard');
 Object.assign(p,{x:480,y:500,faceX:1,faceY:0,hp:100,equipment,moving:true,energyBladeActive:true});
 const step=(distance=5,dt=.07)=>{p.x+=distance;g.time+=dt;tickEnergyMotionTail(g,p,dt);};
 return {g,p,step};
}

test('both saber hands emit independent, correctly colored motion trails in all eight facings',()=>{
 for(const same of [false,true])for(let d=0;d<8;d++){
  const {g,p,step}=trailSetup();if(same)p.equipment.hand2=p.equipment.hand1;
  p.faceX=Math.cos(d*Math.PI/4);p.faceY=Math.sin(d*Math.PI/4);
  step();assert.equal(g.effects.length,0);step();
  assert.equal(g.effects.length,2);
  assert.deepEqual(g.effects.map(f=>f.slot),['hand1','hand2']);
  assert.notDeepEqual(g.effects[0].to,g.effects[1].to);
  for(const fx of g.effects){
   assert.equal(fx.color,ITEMS[p.equipment[fx.slot]].bladeColor);
   assert.equal(fx.duration,ENERGY_TRAIL_LIFE);
   assert.equal(fx.to.x-fx.from.x,5);
   assert.equal(fx.to.y,fx.from.y);
  }
 }
});

test('a single saber emits only its own hand trail with either hand and a non-saber companion',()=>{
 for(const slot of ['hand1','hand2']){
  const other=slot==='hand1'?'hand2':'hand1';
  const {g,step}=trailSetup({[slot]:'energy_blade_green',[other]:'sword'});
  step();step();assert.equal(g.effects.length,1);assert.equal(g.effects[0].slot,slot);
 }
});

test('equipping, removing or recoloring a saber cannot connect to stale hand history',()=>{
 const {g,p,step}=trailSetup();step();step();g.effects=[];
 delete p.equipment.hand2;step(1,.01);assert.equal(p.energyBladeTips.hand2,undefined);
 p.equipment.hand2='sister_saber_red';step();
 assert.deepEqual(g.effects.map(f=>f.slot),['hand1']);
 g.effects=[];step();assert.equal(g.effects.length,2);
 g.effects=[];p.equipment.hand2='energy_blade_green';step();
 assert.deepEqual(g.effects.map(f=>f.slot),['hand1']);
 g.effects=[];step();assert.equal(g.effects.find(f=>f.slot==='hand2').color,'#31dc58');
 p.equipment={};tickEnergyBlade(g,p,.07);assert.equal(p.energyBladeTips,undefined);
});

test('both trail histories reset during pauses, attacks and hidden or inactive states',()=>{
 for(const patch of [{moving:false},{attack:.3},{energyBladeActive:false},{ui:{}},{swimming:true},{controlledFollowerId:2},{hp:0},{room:{}}]){
  const {g,p,step}=trailSetup();step();step();g.effects=[];
  const original=Object.fromEntries(Object.keys(patch).map(key=>[key,p[key]]));
  Object.assign(p,patch);step();assert.equal(p.energyBladeTips,undefined);assert.equal(g.effects.length,0);
  Object.assign(p,original);step();assert.equal(g.effects.length,0);step();assert.equal(g.effects.length,2);
 }
});

test('dual trails do not bridge teleports or world layers and remain emission-rate limited',()=>{
 const {g,p,step}=trailSetup();step();step();g.effects=[];
 step(100);assert.equal(g.effects.length,0);step();assert.equal(g.effects.length,2);
 g.effects=[];g.trainTest={design:{activeRoom:'surface'}};step();assert.equal(g.effects.length,0);
 step();assert.equal(g.effects.length,2);assert.ok(g.effects.every(f=>energyEffectOnLayer(g,f)));
 g.effects=[];step(1,.01);assert.equal(g.effects.length,0);
 step(1,.06);assert.equal(g.effects.length,2);
 p.energyBladeIdle=10;p.energyBladeItem=p.equipment.hand1;tickEnergyBlade(g,p,.01);assert.equal(p.energyBladeTips,undefined);
});

test('green blade activates, leaves a fitted motion tail and retracts or reignites in Wild Lands',()=>{
 const {g,p,sounds}=setup(),start=p.x;
 for(let i=0;i<18;i++)g.update(.05,{keyboard:{x:1}});
 assert.ok(p.x>start+12);
 assert.equal(p.energyBladeActive,true);
 assert.equal(sounds.filter(cue=>cue==='energyBladeIgnite').length,1);
 assert.ok(g.effects.some(fx=>fx.type==='energyMotionTail'&&fx.color==='#31dc58'&&energyEffectOnLayer(g,fx)));
 p.energyBladeIdle=9.98;g.update(.05);
 assert.equal(p.energyBladeActive,false);
 assert.ok(g.attack(p));
 assert.equal(p.energyBladeActive,true);
 assert.equal(sounds.filter(cue=>cue==='energyBladeIgnite').length,2);
 assert.equal(sounds.filter(cue=>cue==='energyBladeSwing').length,1);
});

test('real contact scorches tall grass and a struck enemy with bounded world marks',()=>{
 const {g,p,sounds}=setup();
 g.update(.05);
 const grass={kind:'tall_grass',x:p.x+43,y:p.y-11,rootY:p.y+14,size:72};
 assert.notEqual(waterAt(g,grass.x,grass.rootY),'water');
 g.scenery=[grass];
 const enemy={id:g.nextId++,kind:'wolf',faction:'enemy',x:p.x+32,y:p.y+2,hp:90,maxHp:90,speed:0,flash:0,faceX:-1,faceY:0};
 g.enemies=[enemy];
 g.resolveMelee(p,0,{damage:1,reach:1,arc:120});
 assert.ok(grass.charred&&grass.grassFire>0);
 assert.ok(enemy.hp<90&&enemy.burning>0);
 assert.ok(g.energyBladeMarks.some(mark=>mark.x===grass.x&&mark.y===grass.rootY));
 assert.ok(g.effects.some(fx=>fx.particle==='blade-spark'));
 assert.ok(sounds.includes('energyBladeHit'));
 const after=enemy.hp;
 for(let i=0;i<15;i++)g.update(.05);
 assert.ok(enemy.hp<after);
 for(let i=0;i<110;i++)energyBladeContact(g,p,{x:p.x+(i%11)*9,y:p.y+Math.floor(i/11)*9});
 assert.ok(g.energyBladeMarks.length<=ENERGY_SCORCH_LIMIT);
 const [mark]=g.energyBladeMarks;
 g.trainTest.design.activeRoom='diagon';
 assert.equal(energyEffectOnLayer(g,mark),false);
});

test('activation, swing and hit emit distinct synthesized waveforms through native SFX cue definitions',()=>{
 const ctx={sampleRate:24000,createBuffer(_channels,length){const data=new Float32Array(length);return {getChannelData:()=>data,length};}};
 const cues=['energyBladeIgnite','energyBladeSwing','energyBladeHit'].map(key=>CUES[key]);
 const results=cues.map(cue=>{
  assert.ok(cue.distance>0&&cue.gain<.22);
  const data=synthesizeEnergyBlade(ctx,cue.synthesis).getChannelData(0);
  assert.ok(data.some(v=>Math.abs(v)>.07));
  assert.ok(data.at(0)===0&&Math.abs(data.at(-1))<.01);
  assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  return data.length;
 });
 assert.deepEqual(results,[10320,5760,3361]);
 assert.equal(SOUND_FILES.has(undefined),false);
});

test('Old Acolyte Saber deals ordinary damage without burning enemies or scorching terrain',()=>{
 const {g,p}=setup();p.equipment={hand1:'old_acolyte_saber'};g.update(.05);
 const grass={kind:'tall_grass',x:p.x+43,y:p.y-11,rootY:p.y+14,size:72};g.scenery=[grass];
 const enemy={id:g.nextId++,kind:'wolf',faction:'enemy',x:p.x+32,y:p.y+2,hp:90,maxHp:90,speed:0,flash:0,faceX:-1,faceY:0};g.enemies=[enemy];
 g.resolveMelee(p,0,{damage:1,reach:1,arc:120});
 assert.ok(enemy.hp<90,'the training blade still functions as a weapon');
 assert.ok(!enemy.burning);assert.ok(!grass.grassFire);assert.ok(!g.energyBladeMarks?.length);
 assert.ok(p.energyBladeActive,'the red blade still ignites visually');
});
