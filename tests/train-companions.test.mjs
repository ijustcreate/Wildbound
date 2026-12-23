import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {restoreHunterPet} from '../src/hunter-pets.mjs';
import {ensureScoobyPet,SCOOBY_WHISTLE} from '../src/scooby-pet.mjs';
import {give} from '../src/items.mjs';
import {enterTrainTest,leaveTrainCar,tickTrainTest,trainInteriorBlocked,tryBoardTrain} from '../src/train-test.mjs';
import {trainSideDoorSpans} from '../src/train-design.mjs';
import {trainCars,trainLocal,trainRiderWorld,trainWorld} from '../src/train-track.mjs';

function railway(){
 const game=new Game(()=>.5);
 game.addPlayer('keyboard','Explorer');game.start();
 assert.equal(enterTrainTest(game).ok,true);
 const train=game.trainTest,owner=game.players[0];
 train.design.nativeForest=false;train.design.scenery=[];game.enemies=[];
 game.persist=()=>{};game.openingBoard=false;
 const pet=owner.hunterPet=restoreHunterPet({kind:'wolf',name:'Fennel'});
 return {game,train,owner,pet,car:trainCars(train)[2]};
}

function scoobyOwner(game,owner){
 const explorer=game.addPlayer('pad:0','Scooby’s explorer');
 Object.assign(explorer,{x:owner.x,y:owner.y,npcQuests:{scoobyPet:{active:true}}});assert.ok(give(explorer.inventory,SCOOBY_WHISTLE));
 return explorer;
}

function frames(game,until,check=()=>{},max=280){
 for(let i=0;i<max&&!until();i++){tickTrainTest(game,.025,{});check();}
 assert.ok(until(),'Railway action did not complete');
}

for(const side of [-1,1])for(const kind of ['ranger','Scooby']){
 test(`${kind} boards using the ${side<0?'north':'south'} side doorway`,()=>{
  const {game,train,owner,pet,car}=railway();
  const [span]=trainSideDoorSpans(car),door=(span.min+span.max)/2,edge=car.width/2;
  Object.assign(owner,trainWorld(car,door,side*(edge+48)));
  let animal=pet;
  if(kind==='Scooby'){
   delete owner.hunterPet;
   owner.npcQuests={scoobyPet:{active:true}};assert.ok(give(owner.inventory,SCOOBY_WHISTLE));
   animal=ensureScoobyPet(game,owner);
  }
  assert.ok(animal);
  Object.assign(animal,trainWorld(car,door+35,side*(edge+37)));
  Object.assign(owner,trainWorld(car,door,side*(edge-1)),{jumpHeight:22+car.z});
  assert.equal(tryBoardTrain(game,owner),true);
  owner.trainRide.y=side*(edge-14);
  let jumped=false;
  frames(game,()=>animal.trainRide?.car===car.index,()=>{
   if(animal.trainPetHop){
    jumped=true;
    assert.equal(Math.sign(animal.trainPetHop.from),side);
    assert.equal(animal.trainPetHop.exit,false);
   }
  });
  assert.ok(jumped);
  assert.equal(trainInteriorBlocked(train,car,animal.trainRide.x,animal.trainRide.y),false);
  assert.ok(Math.abs(trainLocal(car,animal).y)<edge);
 });
}

test('train companions queue through gangways and both find dry side exits around seats',()=>{
 const {game,train,owner,pet,car}=railway();
 const partner=scoobyOwner(game,owner);
 const scooby=ensureScoobyPet(game,partner);
 assert.ok(scooby);
 const target=trainCars(train)[3];
 owner.trainRide={car:target.index,x:0,y:0};
 partner.trainRide={...owner.trainRide};
 const companions=[pet,scooby];
 for(const [i,animal] of companions.entries()){
  const x=i*34;
  animal.trainRide={car:car.index,x,y:32};
  Object.assign(animal,trainWorld(car,x,32));
 }
 let crossed=false;
 frames(game,()=>companions.every(animal=>animal.trainRide?.car===target.index),()=>{
  const cars=trainCars(train);
  assert.ok(companions.filter(animal=>animal.trainRide?.gangway).length<=1);
  for(const animal of companions){
   const ride=animal.trainRide;
   assert.ok(ride);
   const point=trainRiderWorld(cars,ride);
   assert.ok(Math.hypot(point.x-animal.x,point.y-animal.y)<.01);
   if(ride.gangway)crossed=true;
   else assert.equal(trainInteriorBlocked(train,cars[ride.car],ride.x,ride.y),false);
  }
 });
 assert.equal(crossed,true);
 const [span]=trainSideDoorSpans(target),door=(span.min+span.max)/2;
 for(const explorer of [owner,partner]){
  explorer.trainRide={car:target.index,x:door,y:target.width/2+2};
  leaveTrainCar(game,explorer,target,explorer.trainRide);
 }
 const jumped=new Set();
 frames(game,()=>jumped.size===2&&companions.every(animal=>!animal.trainRide&&!animal.trainPetHop),()=>{
  for(const animal of companions)if(animal.trainPetHop?.exit)jumped.add(animal);
 });
 for(const animal of companions){
  assert.ok(Math.abs(trainLocal(target,animal).y)>target.width/2);
  assert.equal(animal.trainVisualLift,undefined);
  assert.equal(game.blocked(animal.x,animal.y,7,false,false,false,0),false);
 }
});

test('train companion waits at a closed partition and follows through the opened doorway',()=>{
 const {game,train,owner,pet,car}=railway();
 train.design.interiors[car.id]=[
  {id:'left',kind:'wall',x:-86,y:0,w:150,h:5},
  {id:'right',kind:'wall',x:86,y:0,w:150,h:5},
  {id:'door',kind:'door',x:0,y:0,w:22,h:5,open:false},
 ];
 owner.trainRide={car:car.index,x:35,y:-28};
 pet.trainRide={car:car.index,x:-54,y:31};
 Object.assign(pet,trainWorld(car,-54,31));
 for(let i=0;i<110;i++)tickTrainTest(game,.025,{});
 assert.ok(pet.trainRide.y>0);
 train.doors[car.id+':door']=true;
 frames(game,()=>pet.trainRide.y< -15,()=>{
  assert.equal(trainInteriorBlocked(train,car,pet.trainRide.x,pet.trainRide.y),false);
 });
 assert.ok(pet.step>0);
});

test('Scooby, a wolf, and a ritual tiger settle on separate carriage floor spots',()=>{
 const {game,train,owner,pet:wolf,car}=railway();
 train.design.interiors[car.id]=[];
 owner.trainRide={car:car.index,x:0,y:0};
 owner.equipment={hand1:'ritual_dagger'};
 const partner=scoobyOwner(game,owner);
 const scooby=ensureScoobyPet(game,partner);
 partner.trainRide={...owner.trainRide};
 const tiger=owner.ritualPet=Object.assign(restoreHunterPet({kind:'tiger'}),{ritualPet:true});
 const companions=[wolf,tiger,scooby];
 for(const pet of companions){
  pet.trainRide={car:car.index,x:0,y:16};
  Object.assign(pet,trainWorld(car,0,16));
 }
 for(let i=0;i<100;i++)tickTrainTest(game,.025,{});
 for(const [i,pet] of companions.entries()){
  assert.equal(pet.trainRide?.car,car.index);
  const {x,y}=pet.trainRide;
  assert.equal(trainInteriorBlocked(train,car,x,y),false);
  for(const other of companions.slice(i+1))assert.ok(Math.hypot(x-other.trainRide.x,y-other.trainRide.y)>=20);
 }
});
