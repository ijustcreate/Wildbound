import test from 'node:test';
import assert from 'node:assert/strict';
import {trainCutawaysForView,trainRoofForView} from '../src/train-view-cutaway.mjs';

function fixture(){
 const roof={'coach-0':0,'coach-1':1};
 const train={design:{},time:10,railService:'A',roof,
  railServiceState:{A:{},B:{roof:{...roof}}}};
 const a=[{service:'A',id:'coach-0',index:0},{service:'A',id:'coach-1',index:1}];
 const b=a.map(car=>({...car,service:'B'}));
 const groups=[['A',a],['B',b]];
 return {train,a,b,groups};
}

test('a platform pane sees full coach exteriors while its paired rider pane sees a cutaway',()=>{
 const {train,a,b,groups}=fixture();
 const rider={id:1,trainRide:{service:'A',car:0}},platform={id:2};
 const localPet={id:'pet-1',owner:rider.id,trainRide:{service:'A',car:0}};
 const remotePet={id:'pet-3',owner:3,trainRide:{service:'B',car:0}};
 const party=[rider,platform],pets=[localPet,remotePet];
 const riderView={splitChild:true,cameraOwnerIds:[rider.id]};
 const platformView={splitChild:true,cameraOwnerIds:[platform.id]};
 const sharedView={cameraOwnerIds:[rider.id,platform.id]};
 assert.deepEqual(trainCutawaysForView(riderView,train,party,pets,groups),[rider,localPet]);
 assert.deepEqual(trainCutawaysForView(platformView,train,party,pets,groups),[platform]);
 assert.deepEqual(trainCutawaysForView(sharedView,train,party,pets,groups),[...party,...pets]);
 assert.equal(trainRoofForView(riderView,a[0],train),0);
 assert.equal(trainRoofForView(riderView,b[0],train.railServiceState.B),1);
 assert.equal(trainRoofForView(platformView,a[0],train),1);
 assert.equal(trainRoofForView(sharedView,a[0],train),0);
 assert.equal(train.roof['coach-0'],0);
});

test('the local gangway opens both connected coaches and closes by simulation time',()=>{
 const {train,a,groups}=fixture();
 const rider={id:1,trainRide:{service:'A',car:0}},platform={id:2};
 const view={splitChild:true,cameraOwnerIds:[rider.id]};
 const refresh=()=>trainCutawaysForView(view,train,[rider,platform],[],groups);
 const roof=car=>trainRoofForView(view,car,train);
 refresh();
 assert.equal(roof(a[0]),0);
 assert.equal(roof(a[1]),1);
 rider.trainRide.gangway={to:1};
 train.time+=.125;
 refresh();
 const opening=roof(a[1]);
 assert.ok(opening>0&&opening<1);
 refresh();
 assert.equal(roof(a[1]),opening,'drawing again at the same game time leaves the fade unchanged');
 train.time+=1;
 refresh();
 assert.equal(roof(a[0]),0);
 assert.equal(roof(a[1]),0);
 delete rider.trainRide;
 train.time+=.125;
 refresh();
 assert.ok(roof(a[0])>0&&roof(a[0])<1);
 train.time+=1;
 refresh();
 assert.equal(roof(a[0]),1);
 assert.equal(roof(a[1]),1);
 assert.deepEqual(train.roof,{'coach-0':0,'coach-1':1});
});

test('a companion hop only opens a coach when its owner rides the same service',()=>{
 const {train,a,b,groups}=fixture();
 const player={id:1},party=[player,{id:2}],pet={owner:1,trainPetHop:{service:'B',car:0}};
 const owner={splitChild:true,cameraOwnerIds:[1]},other={splitChild:true,cameraOwnerIds:[2]};
 assert.deepEqual(trainCutawaysForView(owner,train,party,[pet],groups),[player]);
 assert.equal(trainRoofForView(owner,b[0],train.railServiceState.B),1);
 player.trainRide={service:'A',car:0};
 train.time+=1;
 assert.deepEqual(trainCutawaysForView(owner,train,party,[pet],groups),[player]);
 assert.equal(trainRoofForView(owner,a[0],train),0);
 assert.equal(trainRoofForView(owner,b[0],train.railServiceState.B),1);
 player.trainRide={service:'B',car:1};
 train.time+=1;
 assert.deepEqual(trainCutawaysForView(owner,train,party,[pet],groups),[player,pet]);
 trainCutawaysForView(other,train,party,[pet],groups);
 assert.equal(trainRoofForView(owner,a[0],train),1);
 assert.equal(trainRoofForView(owner,b[0],train.railServiceState.B),0);
 assert.equal(trainRoofForView(other,b[0],train.railServiceState.B),1);
});
