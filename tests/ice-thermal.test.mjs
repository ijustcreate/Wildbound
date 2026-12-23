import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeWildTile,nativeWildIceDepthAt,tickNativeWildIceHeat,hitNativeWildIce} from '../src/wild-native-biomes.mjs';
import {waterAt} from '../src/environment.mjs';
import {wildIceMeltAt,wildIceRenderPatches,hitWildIce,tickWildIceHeat} from '../src/wild-ice-heat.mjs';
import {classicIceRenderPatches,classicIceMeltDepthAt} from '../src/ice-thermal.mjs';
import {FROSTMERE_FROZEN_LAKE} from '../src/frostmere-lake-layout.mjs';
const center={x:Math.floor(FROSTMERE_FROZEN_LAKE.x/32)*32+16,y:Math.floor(FROSTMERE_FROZEN_LAKE.y/32)*32+16};
const pAt=(x,y)=>({x,y,hp:100,equipment:{hand1:null}});
const patchAt=(patches,x,y)=>patches.find(v=>x>=v.x&&x<v.x+v.size&&y>=v.y&&y<v.y+v.size);
const warm=(t,p,stop=.15)=>{const g={trainTest:t,players:[p],enemies:[],projectileBlocked:()=>false};tickWildIceHeat(g,t,()=> 'water',()=>[]);t.time+=stop;};
const mock=()=>({time:0,design:{wildLands:true}});
function setupWild(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 Object.assign(p,{...center,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});p.equipment.hand1=null;p.equipment.hand2=null;
 return {g,p,t};
}
function gameTick(g,n,input={}){for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}}
test('walk through heat coverage without thaw; no multiplying heat from two players; warm progress decays when heat leaves',()=>{
 const t=mock(),p=pAt(16,16);p.equipment.hand1='torch';const q=pAt(16,16);q.equipment.hand1='lantern';
 const g={trainTest:t,players:[p,q],enemies:[],projectileBlocked:()=>false};
 function step(){tickWildIceHeat(g,t,()=> 'water',()=>[]);t.time+=.15;}
 for(let i=0;i<5;i++)step();
 assert.ok(!wildIceMeltAt(t,16,16));const w=patchAt(wildIceRenderPatches(t),16,16);assert.ok(w.heat&&w.progress>.2&&w.progress<.4);
 p.x=q.x=400;for(let i=0;i<10;i++)step();assert.equal(patchAt(wildIceRenderPatches(t),16,16),undefined);
 // Continuous heat only. Walking across cells at a fast but plausible speed
 // never leaves a two seconds of warmth in one tile.
 for(let i=0;i<20;i++){p.x=q.x=16+i*24;step();}
 assert.ok(!wildIceMeltAt(t,16+8*24,16));
 p.x=q.x=1500;for(let i=0;i<14;i++)step();
 assert.ok(!wildIceMeltAt(t,1500,16));step();assert.ok(wildIceMeltAt(t,1500,16));
});
test('outer boundary freezes first; middle stays water until exposed; surface swimmer holds own opening',()=>{
 const t=mock(),p=pAt(72,72);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)for(let i=0;i<10;i++)hitWildIce(t,x*16+8,y*16+8);
 assert.equal(wildIceRenderPatches(t).length,81);
 for(let i=0;i<120;i++)warm(t,p);
 assert.ok(wildIceMeltAt(t,72,72));
 const edge=patchAt(wildIceRenderPatches(t),8,8),mid=patchAt(wildIceRenderPatches(t),72,72);
 assert.ok(edge.freezeProgress>0&&edge.freezeMask===9);assert.equal(mid.freezeProgress,0);
 for(let i=0;i<40;i++)warm(t,p);
 assert.ok(!wildIceMeltAt(t,8,8));assert.ok(wildIceMeltAt(t,72,72));
 p.swimming=true;p.diveDepth=0;
 for(let i=0;i<340;i++)warm(t,p);
 assert.equal(wildIceRenderPatches(t).filter(v=>v.open).length,1);assert.ok(wildIceMeltAt(t,72,72));
 p.diveDepth=.8;for(let i=0;i<10;i++)warm(t,p);assert.equal(wildIceMeltAt(t,72,72),false);
});
test('cracks repair gradually without jumping, renewed fatigue does not reset progress',()=>{
 const t=mock(),p=pAt(16,16);
 for(let i=0;i<6;i++)assert.equal(hitWildIce(t,16,16),false);
 assert.equal(patchAt(wildIceRenderPatches(t),16,16).progress,.6);
 t.time=7;warm(t,p);assert.equal(patchAt(wildIceRenderPatches(t),16,16).progress,.5);
 t.time=13;warm(t,p);assert.equal(patchAt(wildIceRenderPatches(t),16,16).progress,.3);
 hitWildIce(t,16,16);assert.equal(patchAt(wildIceRenderPatches(t),16,16).progress,.4);
 t.time=40;warm(t,p);assert.equal(patchAt(wildIceRenderPatches(t),16,16),undefined);
 for(let i=0;i<9;i++)assert.equal(hitWildIce(t,16,16),false);assert.equal(hitWildIce(t,16,16),true);
});
test('real Wilds Frostmere ice thaws after roughly two seconds, walk quickly or retract to retain solid cover',()=>{
 const {g,p,t}=setupWild();
 assert.equal(nativeWildIceDepthAt(t,p.x,p.y),'water');
 p.equipment.hand1='old_acolyte_saber';p.energyBladeItem=p.equipment.hand1;p.energyBladeActive=false;p.energyBladeIdle=10;
 gameTick(g,16);assert.equal(nativeWildTile(t,p.x,p.y),'ice');
 p.energyBladeActive=true;p.energyBladeIdle=0;gameTick(g,12);assert.equal(nativeWildTile(t,p.x,p.y),'ice');
 gameTick(g,36);assert.ok(p.swimming&&!p.underWildIce);assert.equal(waterAt(g,p.x,p.y),'water');
 p.equipment.hand1=null; p.diveDepth=.8;
 // Real surface swimmer still can escape ten distinct ceiling impacts.
 for(let i=0;i<9;i++)assert.equal(hitNativeWildIce(t,center.x+96,center.y),false);
 assert.equal(hitNativeWildIce(t,center.x+96,center.y),true);
 assert.equal(waterAt(g,center.x+96,center.y),'water');
});
test('real Classic frozen lake retains immutable terrain, heat thaws shallow then refreezes; jumps crack once',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Classic explorer');
 g.environment='ice';g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.enemies=[];
 // Deterministic actual generated classic environment with clear lake.
 const i=g.terrain.findIndex(v=>v==='ice');if(i<0)throw Error('Classic fixture missing ice');
 Object.assign(p,{x:(i%50)*32+16,y:Math.floor(i/50)*32+16,room:null,swimming:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,ui:null});g.scenery=[];
 p.equipment.hand1='torch';
 gameTick(g,12);assert.equal(waterAt(g,p.x,p.y),'ice');
 gameTick(g,36);assert.equal(classicIceMeltDepthAt(g,p.x,p.y),'shallow');assert.equal(waterAt(g,p.x,p.y),'shallow');assert.equal(g.terrain[i],'ice');
 p.equipment.hand1=null;
 for(let k=0;k<1200;k++)gameTick(g,1);
 assert.equal(classicIceMeltDepthAt(g,p.x,p.y),null);assert.equal(waterAt(g,p.x,p.y),'ice');
 gameTick(g,1,{jump:true});assert.ok(p.jumpHeight>0,JSON.stringify({phase:g.phase,hp:p.hp,x:p.x,y:p.y,jump:p.jumpHeight,held:p.jumpHeld,board:g.openingBoard,ui:p.ui}));for(let j=0;j<90&&p.jumpHeight>0;j++)gameTick(g,1);assert.equal(p.jumpHeight||0,0);
 assert.equal(patchAt(classicIceRenderPatches(g),p.x,p.y)?.progress,.1);
});
test('actual fast Wilds movement with heat crosses intact cover without sinking',()=>{
 const {g,p,t}=setupWild();p.x=center.x-192;p.y=center.y;
 p.equipment.hand1='torch';let swims=0,start=p.x;
 for(let i=0;i<45;i++){gameTick(g,1,{x:1});if(p.swimming)swims++;}
 assert.ok(p.x-start>180,JSON.stringify({distance:p.x-start,swims,speed:p.moveSpeed}));
 assert.equal(swims,0);assert.equal(nativeWildTile(t,center.x,center.y),'ice');
});
test('reheating one exposed edge reverses its frost while the opposite perimeter closes independently',()=>{
 const t=mock(),p=pAt(8,8);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)for(let i=0;i<10;i++)hitWildIce(t,x*16+8,y*16+8);
 for(let i=0;i<120;i++)warm(t,p);const left=patchAt(wildIceRenderPatches(t),8,8);assert.ok(left.freezeProgress>0);
 p.equipment.hand1='torch';warm(t,p);assert.equal(patchAt(wildIceRenderPatches(t),8,8).freezeProgress,0);
 for(let i=0;i<40;i++)warm(t,p);
 assert.ok(wildIceMeltAt(t,8,8));assert.equal(wildIceMeltAt(t,136,136),false);assert.ok(wildIceMeltAt(t,72,72));
 p.equipment.hand1=null;for(let i=0;i<400;i++)warm(t,p);assert.equal(wildIceMeltAt(t,8,8),false);assert.equal(wildIceMeltAt(t,72,72),false);
});

test('one fine chunk opens without melting its three neighbours inside a single old terrain tile',()=>{
 const t=mock(),p=pAt(8,8);
 for(let i=1;i<=10;i++)assert.equal(hitWildIce(t,8,8),i===10);
 assert.equal(wildIceRenderPatches(t).find(v=>v.open)?.size,16);
 assert.equal(wildIceMeltAt(t,8,8),true);
 for(const [x,y] of [[24,8],[8,24],[24,24]])assert.equal(wildIceMeltAt(t,x,y),false);
 for(let i=0;i<4;i++)hitWildIce(t,24,8);
 assert.equal(patchAt(wildIceRenderPatches(t),24,8)?.progress,.4);
 assert.equal(wildIceMeltAt(t,8,24),false);
});
