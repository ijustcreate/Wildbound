import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {stopRailwayStream} from '../src/railway-stream.mjs';
import {hitNativeWildIce,hitNativeWildIceCeiling,nativeWildIceDepthAt} from '../src/wild-native-biomes.mjs';import {waterAt} from '../src/environment.mjs';import {updateTrainWater} from '../src/train-test.mjs';import {WaterInteractionRenderer} from '../src/water-interactions.mjs';
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.start();g.persist=()=>{};const sound=[];g.onSound=id=>sound.push(id);enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];return{g,p,t,sound};}
const place=(p,x,y)=>{Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:18,jumpVelocity:-90,jumpPeakHeight:18,jumpAge:.2,groundHeight:0,slideX:0,slideY:0,landTime:0,ui:null});p.equipment.hand1=p.equipment.hand2=null;};
const tick=(g,input={},n=1)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
const land=(g,p)=>{for(let i=0;i<30&&p.jumpHeight;i++)tick(g);assert.equal(p.jumpHeight,0);};const impacts=g=>g.effects.filter(e=>e.particle==='jump-splash');const count=s=>s.filter(k=>k==='splash').length;
test('actual Wilds falls and jumps into melted deep and shallow water produce a single splash/sound with correct size',()=>{
 const {g,p,t,sound}=setup(),deep={x:8792,y:2584},shallow={x:9200,y:5712};
 for(let i=0;i<10;i++){hitNativeWildIceCeiling(t,deep.x,deep.y);hitNativeWildIce(t,shallow.x,shallow.y);}
 assert.equal(waterAt(g,deep.x,deep.y),'water');assert.equal(waterAt(g,shallow.x,shallow.y),'shallow');
 place(p,deep.x,deep.y);sound.length=0;g.effects=[];land(g,p);assert.ok(p.swimming);assert.equal(impacts(g).length,1);assert.equal(count(sound),1);const deepImpact=impacts(g)[0];tick(g,{},8);assert.equal(count(sound),1);assert.equal(impacts(g).length,1);
 p.jumpCooldown=0;tick(g,{jump:true});assert.ok(p.jumpHeight>0);land(g,p);assert.equal(count(sound),2);assert.ok(impacts(g).length>=1);
 place(p,shallow.x,shallow.y);sound.length=0;g.effects=[];land(g,p);assert.equal(p.swimming,false);assert.equal(impacts(g).length,1);assert.equal(count(sound),1);assert.ok(impacts(g)[0].scale<deepImpact.scale&&impacts(g)[0].waterImpact<deepImpact.waterImpact);tick(g,{},10);assert.equal(count(sound),1);
});
test('actual landings on dry land or intact solid ice never emit water splash',()=>{
 const {g,p,t,sound}=setup();for(const [x,y]of [[8920,2584],[9080,6056]]){place(p,x,y);assert.equal(waterAt(g,x,y),'grass');g.effects=[];sound.length=0;land(g,p);assert.equal(impacts(g).length,0);assert.equal(count(sound),0);}assert.ok(nativeWildIceDepthAt(t,8920,2584));
});
test('ordinary real water falls create impact once and renderer consumes it once even without landTime',()=>{
 const {g,p,t,sound}=setup();const spot={x:11040,y:3040};assert.equal(waterAt(g,spot.x,spot.y),'water');
 place(p,spot.x,spot.y);g.effects=[];sound.length=0;land(g,p);assert.ok(p.swimming);assert.equal(impacts(g).length,1);assert.equal(count(sound),1);p.landTime=0;
 const r=new WaterInteractionRenderer(),visible=()=>true;const first=r.collectImpacts(g,visible);assert.equal(first.landings,1);const idx=r.impactIndex;r.collectImpacts(g,visible);assert.equal(r.impactIndex,idx,'same effect not consumed again');tick(g,{},10);assert.equal(count(sound),1);
});
