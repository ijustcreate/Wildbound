
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {X,Y,courtStructures,onCourt} from '../src/maple-court.mjs';
import {tickWildHomesteadVehicle} from '../src/wild-homestead.mjs';
import {tickHovercarPlayer} from '../src/museum-hovercar.mjs';
import {enterOrExitHouseVehicle,vehicleColliderBlocked,tickVehicleEffects} from '../src/house-vehicles.mjs';

function maple(){
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Ram');
 g.persist=()=>{};g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok);g.update(.05,{});
 assert.ok(onCourt(g.trainTest));
 return {g,p,state:g.trainTest.finalGame};
}
function park(g,p,v,x,y,heading=0){
 Object.assign(v,{x,y,heading,speed:0,wheelAngle:0,engineOn:true,occupiedBy:null,seats:{}});
 Object.assign(p,{x,y,vehicleId:null,vehicleSeat:null,swimming:false,ui:null,room:null,faceX:0,faceY:-1});
 assert.ok(enterOrExitHouseVehicle(g,p));assert.equal(p.vehicleId,v.id);
 assert.equal(vehicleColliderBlocked(g,p,x,y),false,'vehicle start clear');
}
const damage=b=>Object.values(b.sectionDamage||{}).reduce((sum,cell)=>sum+cell.damage,0);
const drive=(g,p,v,dt,gas=-1)=>{g.time+=dt;assert.ok(tickWildHomesteadVehicle(g,p,{y:gas},{},dt,false));tickVehicleEffects(g,v,dt);};

test('actual Maple driver tick breaches a fence, not the entire fence, while holding gas',()=>{
 const {g,p,state}=maple(),v=state.courtCars[0],x=X(80),wall=courtStructures(state).walls.find(w=>w.kind==='fence'&&w.x<x&&w.x+w.w>x&&Math.abs(w.y-Y(51))<20);
 assert.ok(wall);
 park(g,p,v,x,Y(51)+105);
 let contact=0,previous=0,partial=false;
 for(let i=0;i<320&&p.y>=Y(51);i++){
  drive(g,p,v,.05);
  const d=damage(wall);
  if(d>previous){contact++;previous=d;partial||=Object.values(wall.sectionDamage).some(c=>!c.broken);}
 }
 assert.ok(contact>=2&&partial,'gradual section damage');assert.ok(p.y<Y(51),'driver progresses through breach');
 assert.notEqual(wall.destroyed,true,'only local fence sections');assert.ok(Object.values(wall.sectionDamage).filter(c=>c.broken).length>=2);
});
test('actual portable van/hover gameplay holds throttle through local destructible fencing',()=>{
 for(const [id,w,h,hover,carryItem] of [['van',88,146,false,'mystery_machine_key'],['hover',60,84,true,'futuristic_briefcase']]){
  const {g,p,state}=maple(),wall=courtStructures(state).walls.find(w=>w.kind==='fence'&&w.x<X(80)&&w.x+w.w>X(80)&&Math.abs(w.y-Y(51))<20);
  const x=X(80),y=Y(51)+115,v={id,scene:'maple:surface',x,y,w,h,hover,carryItem,heading:0,speed:0,engineOn:true,seats:{},fuelTime:30};
  g.relicHovercars=[v];p.inventory[0]={type:'magic_essence',qty:5};Object.assign(p,{x,y,vehicleId:null,vehicleSeat:null,room:null,ui:null,swimming:false});
  assert.ok(tickHovercarPlayer(g,p,{},true,0));assert.equal(p.vehicleId,v.id);
  let pulses=0,prev=0;
  for(let i=0;i<200;i++){
   g.time+=.05;assert.ok(tickHovercarPlayer(g,p,{y:-1},false,.05));tickVehicleEffects(g,v,.05);
   const d=damage(wall);if(d>prev){pulses++;prev=d;}
  }
  assert.ok(pulses>=1,id+' contacted');assert.ok(p.y<Y(51),id+' passed fence at '+p.y);
  assert.notEqual(wall.destroyed,true);
 }
});

function classic(kind='car',width=80,height=128){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Ram'),v={id:'ram',kind,x:1200,y:1000,w:width,h:height,heading:0,speed:0,seats:{driver:p.id},engineOn:true};
 Object.assign(g,{house:{walls:[],doors:[],furniture:[],floors:[],pools:[],vehicles:[v]},environment:'house',generatedEnvironment:'house',scenery:[],enemies:[],portals:[],phase:'play',openingBoard:false});
 g.persist=()=>{};g.onSound=()=>{};g.terrain.fill('grass');
 Object.assign(p,{x:v.x,y:v.y,vehicleId:v.id,vehicleSeat:'driver',hp:100});
 return {g,p,v};
}
test('real classic update opens drivable width on sedan, RV, and pickup; protected walls are never damaged',()=>{
 for(const [kind,w,h] of [['car',80,128],['rv',96,208],['pickup',90,144]]){
  const {g,p,v}=classic(kind,w,h);
  const wall={kind:'wall',x:960,y:800,w:480,h:18},protectedWall={kind:'wall',x:960,y:630,w:480,h:18,destructible:false};g.house.walls.push(wall,protectedWall);
  let partial=false;
  for(let i=0;i<420;i++){g.update(.05,{keyboard:{y:-1}});partial||=Object.values(wall.sectionDamage||{}).some(c=>!c.broken);}
  assert.ok(partial,kind+' gradual wall damage');assert.ok(p.y<780,kind+' crosses wall at '+p.y);assert.ok(p.y>648,kind+' protected collision');
  assert.equal(protectedWall.sectionDamage,undefined);assert.notEqual(wall.destroyed,true);
  const before=damage(wall);for(let i=0;i<20;i++)g.update(.05,{});assert.equal(damage(wall),before,'no idle damage');
 }
});
test('holding gas against a real tree contact pushes through, no distant prop damage',()=>{
 const {g,p}=classic();
 const tree={kind:'tree',x:1200,y:800,size:96,procedural:true},far={kind:'tree',x:1330,y:800,size:96,procedural:true};g.scenery.push(tree,far);
 for(let i=0;i<200;i++)g.update(.05,{keyboard:{y:-1}});
 assert.ok(tree.falling||tree.fallen||!g.scenery.includes(tree),'tree yields');assert.ok(p.y<790,'driver passes tree');assert.ok(!far.falling&&!far.fallen&&!far.depleted,'distant prop unharmed');
});

