import assert from 'node:assert/strict';
import test from 'node:test';
import {HOGWARTS_FLOORS, hogwartsAcousticBlocked, hogwartsCastleBlocked, hogwartsCastleRoomAt} from '../src/hogwarts-castle.mjs';
import {CASTLE_SCALE, HOGWARTS_CASTLE_PLANS} from '../src/hogwarts-castle-plans.mjs';
import {castleEditorFixtures,castleFixtureKey} from '../src/hogwarts-castle.mjs';

const FIRST = 'hogwarts-floor-1';
const SECOND = 'hogwarts-floor-2';
const THIRD = 'hogwarts-floor-3';
const BASEMENT = 'hogwarts-b1';
const LOWER = 'hogwarts-b2';
const STEP = 4;
const point = (x, y) => ({x:x*2,y:y*2});
const port = (id, name) => HOGWARTS_FLOORS[id].ports.find(entry=>entry.id===name);

function connectedFloor(id, arrival) {
  const {width,height}=HOGWARTS_FLOORS[id];
  const columns=width/STEP, rows=height/STEP;
  const checked=new Uint8Array(columns*rows);
  const queue=new Int32Array(checked.length);
  let tail=0;
  const visit=(col,row)=>{
    if(col<0||col>=columns||row<0||row>=rows) return;
    const index=row*columns+col;
    if(checked[index]) return;
    if(hogwartsCastleBlocked(id,col*STEP+2,row*STEP+2,9)) {checked[index]=1;return;}
    checked[index]=2;
    queue[tail++]=index;
  };
  visit(Math.floor(arrival.x/STEP),Math.floor(arrival.y/STEP));
  assert.equal(tail,1,`Clear arrival in ${id}`);
  for(let i=0;i<tail;i++) {
    const col=queue[i]%columns,row=Math.floor(queue[i]/columns);
    visit(col+1,row);visit(col-1,row);visit(col,row-1);visit(col,row+1);
  }
  return ({x,y})=>checked[Math.floor(y/STEP)*columns+Math.floor(x/STEP)]===2;
}

function reachedRooms(id, connected, rooms) {
  for(const [name,x,y] of rooms) {
    const target=point(x,y);
    assert.equal(hogwartsCastleRoomAt(id,target.x,target.y),name);
    assert.ok(connected(target),`${name} can be reached on foot`);
  }
}

function walkableSegment(id,ax,ay,bx,by) {
  const steps=Math.ceil(Math.hypot(bx-ax,by-ay)*CASTLE_SCALE);
  for(let step=0;step<=steps;step++) {
    const at=point(ax+(bx-ax)*step/steps,ay+(by-ay)*step/steps);
    if(hogwartsCastleBlocked(id,at.x,at.y,9))return false;
  }
  return true;
}

function reachableRoomPoint(id,room,connected) {
  const {x1,y1,x2,y2}=room.shape;
  for(let y=Math.floor(y1*CASTLE_SCALE/STEP)*STEP+2;y<=y2*CASTLE_SCALE;y+=STEP) {
    for(let x=Math.floor(x1*CASTLE_SCALE/STEP)*STEP+2;x<=x2*CASTLE_SCALE;x+=STEP) {
      if(connected({x,y})&&hogwartsCastleRoomAt(id,x,y)===room.name)return {x,y};
    }
  }
  return null;
}

test('the viaduct connects the first-floor rooms, stairs and boathouse at walking width',()=>{
  const map=HOGWARTS_FLOORS[FIRST], connected=connectedFloor(FIRST,port(FIRST,'grounds').arrival);
  for(const stair of map.ports) assert.ok(connected(stair.arrival),stair.id);
  assert.ok(connected(map.hearths[0].approach));
  assert.ok(connected(point(550,532.5)),'WL-259 west strip connects to the main entry');
  for(let x=1002;x<=1198;x+=STEP)for(let y=1042;y<=1088;y+=STEP){
    if(!hogwartsCastleBlocked(FIRST,x,y,9))assert.ok(connected({x,y}),`unreachable west strip at ${x},${y}`);
  }
  assert.ok(walkableSegment(FIRST,475,528,622,528),'walk through both doors to West Reception');
  reachedRooms(FIRST,connected,[['Training Grounds',330,227],['Equipment Store',367,753],['Study Hall',310,882],['Boathouse',1170,1090]]);
  assert.ok(hogwartsCastleBlocked(FIRST,2320,1100,9),'coastal water blocks walking');
});

test('the statue landing connects the second-floor stairways and Reading Room hearth',()=>{
  const map=HOGWARTS_FLOORS[SECOND], connected=connectedFloor(SECOND,port(SECOND,'statue').arrival);
  for(const stair of map.ports) assert.ok(connected(stair.arrival),stair.id);
  assert.ok(connected(map.hearths[0].approach));
  assert.ok(!connected(point(745,270)),'the Library overlook remains open below');
  assert.ok(!connected(point(756,620)),'the Main Hall overlook remains open below');
});

test('the lower service passages connect the Library Stacks to the western and southern wings',()=>{
  const connected=connectedFloor(LOWER,port(LOWER,'library-up').arrival);
  for(const stair of HOGWARTS_FLOORS[LOWER].ports) assert.ok(connected(stair.arrival),stair.id);
  reachedRooms(LOWER,connected,[['Alchemy Lab',345,754],['Plant Utilities',937,650],['Museum of Lost Relics',533,965],['Lower Training Pit',707,1004]]);
  assert.ok(!connected(point(548,353)),'cistern water blocks walking');
});

test('all named rooms and stair landings can be reached on foot from each floor entrance',()=>{
  const entrances={
    [LOWER]:['library-up'],[BASEMENT]:['service-up'],[FIRST]:['grounds'],
    [SECOND]:['statue'],[THIRD]:['west-down','clock-down','registration-down'],
  };
  for(const [id,plan] of Object.entries(HOGWARTS_CASTLE_PLANS)){
    const regions=entrances[id].map(name=>connectedFloor(id,port(id,name).arrival));
    const connected=at=>regions.some(inRegion=>inRegion(at));
    for(const room of plan.rooms)assert.ok(reachableRoomPoint(id,room,connected),`${id} / ${room.name}`);
    for(const stair of HOGWARTS_FLOORS[id].ports)assert.ok(connected(stair.arrival),`${id} / ${stair.id}`);
    if(id===THIRD){
      reachedRooms(id,regions[0],[['East Tower',869,477],['South Reading Nook',752,632]]);
      assert.ok(walkableSegment(id,753,544,752,632),'South aisle stays open through the nook doorway');
      assert.ok(!regions[0](port(id,'clock-down').arrival),'Clock Tower connects through its floor two stair');
      assert.ok(!regions[0](port(id,'registration-down').arrival),'Registration Tower connects through its floor two stair');
    }
  }
});

test('the Research doorway opens a walking lane while the adjacent masonry remains solid',()=>{
  assert.ok(walkableSegment(SECOND,377,492,416,492));
  assert.ok(!walkableSegment(SECOND,377,472,416,472));
  assert.ok(!hogwartsAcousticBlocked(SECOND,...[377,492,416,492].map(n=>n*CASTLE_SCALE)));
  assert.ok(hogwartsAcousticBlocked(SECOND,...[377,472,416,472].map(n=>n*CASTLE_SCALE)));
});

test('B1 copper pumps stay north of the walking lane and retain their editor keys',()=>{
  const fixtures=castleEditorFixtures(BASEMENT);
  for(const key of ['copper:504:339','copper:593:339']){
    const pump=fixtures.find(item=>castleFixtureKey(item)===key);
    assert.ok(pump && pump.kind==='copper');
    assert.ok(pump.y>=308 && pump.y+pump.h<=318);
    assert.equal(pump.blocks,false);
  }
});

test('both cisterns have continuous walking lanes around the water and solid basin rims',()=>{
  const firstCistern=[[492,419],[492,318],[618,318],[618,419]];
  const lowerCistern=[[478,420],[478,301],[608,301],[608,420]];
  for(const [id,rim] of [[BASEMENT,firstCistern],[LOWER,lowerCistern]]){
    for(let i=1;i<rim.length;i++)assert.ok(walkableSegment(id,...rim[i-1],...rim[i]),`Clear rim in ${id}`);
    const center=point(548,353);
    assert.ok(hogwartsCastleBlocked(id,center.x,center.y,0));
  }
});

test('Dormitory and tower stair landings have room to step off',()=>{
  for(const [id,name] of [[FIRST,'staff-up'],[THIRD,'clock-down']]){
    const {arrival}=port(id,name);
    assert.equal(hogwartsCastleBlocked(id,arrival.x,arrival.y,10),false);
  }
  for(const x of [362,390,418,446]){
    assert.ok(hogwartsCastleBlocked(FIRST,x*2,460*2),'North bed retained');
    assert.ok(hogwartsCastleBlocked(FIRST,x*2,532*2),'South bed retained');
    assert.ok(!hogwartsCastleBlocked(FIRST,x*2,517*2,9),'Clear lane across dormitory');
  }
  const staff=port(FIRST,'staff-up');
  assert.ok(walkableSegment(FIRST,staff.x/2,staff.y/2,staff.arrival.x/2,staff.arrival.y/2));
  assert.ok(walkableSegment(FIRST,475,455,475,552),'WL-181 clear stair aisle past both bed rows');
  assert.ok(!hogwartsCastleBlocked(THIRD,146*2,882*2,8),'West spiral landing');
  assert.ok(hogwartsCastleBlocked(THIRD,188*2,882*2),'Crates next to barrels');
});
