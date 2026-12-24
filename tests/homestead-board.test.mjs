import {openWorkshop} from '../src/treasure-workshop.mjs';
import {homeChestAt} from '../src/victory-chest.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainPrompt,trainInteraction} from '../src/train-test.mjs';
import {lots} from '../src/maple-court.mjs';
import {activity,parking,tickYard} from '../src/maple-yard-play.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {homesteadWard} from '../src/final-expedition.mjs';
import {rvDoor} from '../src/rv-cabin.mjs';
import {carProject} from '../src/car-projection.mjs';
import {wildHomesteadAt,wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {dismissHomesteadBoardResult,fallenBoardRoller,homesteadBoardSuction,homesteadBoardView} from '../src/homestead-board.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {boardTableSupport} from '../src/board-table.mjs';
import {drawWildBoardCard,wildBoardCards} from '../src/wild-board-cards.mjs';
import {onCourt,X,Y,courtBlocked,courtStructures} from '../src/maple-court.mjs';
import {damageStructureMelee,damageStructureProjectile,damageStructureVehicle} from '../src/structure-destruction.mjs';
import {roofDamage} from '../src/house-roof-damage.mjs';
import {waterAt} from '../src/environment.mjs';
import {hitVehicleTree} from '../src/house-vehicles.mjs';

test('Court lanes are dry and ignore scenery from the underlying world',()=>{
 const {g,p}=setup(true);
 g.update(.05,{});
 const car=g.trainTest.finalGame.courtCars[0];
 car.speed=105;p.vehicleId=car.id;
 g.scenery=[{kind:'rock',x:car.x,y:car.y,size:64}];
 assert.equal(hitVehicleTree(g,p,car.x-1,car.y),false);
 for(const [x,y,dx,dy,n] of [[4,66,1,0,118],[23,-48,0,1,111],[5,210,1,0,92],[62,258,0,1,65],[144,297,1,0,24]]){
  for(let i=0;i<=n;i++){
   const u=X(x+dx*i),v=Y(y+dy*i);
   assert.equal(waterAt(g,u,v),'grass');
   assert.equal(g.blocked(u,v,31,false,true,false,0,0,false,p),false,'lane at '+[x+dx*i,y+dy*i]);
  }
 }
});

test('A car impact removes only locally unsupported roof sections on each lot',()=>{
 const {g}=setup(true);
 const lots=courtStructures(g.trainTest.finalGame).cottages;
 for(const b of lots){
  const floor={x:b.left,y:b.top,w:b.right-b.left,h:b.front-b.top};
  assert.equal(roofDamage(b,floor).holes.length,0);
  assert.ok(damageStructureVehicle(g,{x:b.left+60,y:b.top+2,faceX:0,faceY:1},240,32));
  const damage=roofDamage(b,floor);
  assert.ok(damage.holes.length>0&&damage.holes.length<damage.cols*damage.rows/2);
  const saved=courtStructures(JSON.parse(JSON.stringify({courtDamage:g.trainTest.finalGame.courtDamage}))).cottages[b.index];
  assert.deepEqual(roofDamage(saved,{...floor}).lost,damage.lost);
 }
});

test('Maple Court breaches are local to each cottage and expedition',()=>{
 const {g}=setup(true);
 const state=g.trainTest.finalGame;
 const {cottages}=courtStructures(state);
 assert.equal(cottages.length,8);
 for(const b of cottages){
  const x=b.left+(b.turn===2?30:60),y=b.top+6;
  const blocked=(state,xPos=x)=>courtBlocked(xPos,y,8,[],null,state);
  const strike=()=>damageStructureMelee(g,{x,y:b.top-22,faceX:0,faceY:1},100,44);
  assert.ok(blocked(state));
  for(let hit=0;hit<9;hit++)assert.ok(strike());
  assert.ok(blocked(state));
  assert.ok(strike());
  assert.ok(!blocked(state));
  assert.ok(blocked(state,x+40));
  assert.ok(blocked({}));
  const pane=b.walls.find(w=>w.kind==='window');
  assert.ok(damageStructureProjectile(g,{x:pane.x+pane.w/2,y:pane.y+pane.h/2,structureCharge:1,damage:1,vx:0,vy:-260}));
  assert.ok(pane.destroyed);
 }
 const b=cottages[0],plant=b.furniture.find(f=>f.kind==='plant');
 assert.ok(damageStructureVehicle(g,{x:plant.x+14,y:plant.y+14,faceX:0,faceY:1},180,8));
 assert.ok(plant.destroyed);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 for(const house of courtStructures(restored.trainTest.finalGame).cottages){
  assert.ok(!courtBlocked(house.left+(house.turn===2?30:60),house.top+6,8,[],null,restored.trainTest.finalGame));
  assert.ok(house.walls.find(w=>w.kind==='window').destroyed);
 }
});

function setup(finalGame=false){
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Rook');
 g.persist=()=>{};g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame}).ok);
 const b=wildHomesteadBoardTable(g.trainTest.design),approach={x:b.x+32,y:b.y+56};
 Object.assign(p,approach);Object.assign(q,{x:b.x+106,y:b.y+56});
 g.eventDuration=1;
 return {g,p,q,b,approach};
}
function roll(g,device,d1,d2){
 if(onCourt(g.trainTest)){
  g.update(.05,{[device]:{interact:true}});g.update(.05,{});
  for(const p of g.players)if(p.device!==device)g.update(.05,{[p.device]:p.device==='keyboard'?{interact:true}:{use:true}});
 }
 const seed=[(d1-.5)/6,(d2-.5)/6,.2,.15,.1,.16,.1,.1];
 g.random=()=>seed.shift()??.1;
 g.update(.05,{[device]:{interact:true}});
 g.update(.05,{});
}
function step(g,n,inputs={}){for(let i=0;i<n;i++)g.update(.05,inputs);}
const position=({x,y})=>({x,y});

test('Board keeps parked vehicles on the property, including after travel and reload',()=>{
 const {g,p,b}=setup(true);
 g.players.splice(1);
 step(g,1);
 const fleet=g.trainTest.finalGame.courtCars;
 const rv=fleet.find(v=>v.kind==='rv'),car=fleet.find(v=>v.kind==='time-machine');
 const {left,top,right}=homesteadWard;
 Object.assign(rv,{x:left+200,y:top+180,heading:.23});
 Object.assign(car,{x:b.x+145,y:b.y,heading:.71});
 Object.assign(fleet[0],{x:right+5,y:rv.y});
 const props=lots.flatMap(l=>l.props);
 for(const [i,kind] of ['bike','scooter','repair'].entries()){
  parking(g).set(props.find(f=>f.kind===kind),{x:i===2?left-20:left+350+i*90,y:rv.y,faceX:1,faceY:0,until:g.time+30});
 }
 g.time+=31;
 assert.equal(parking(g).size,2);
 roll(g,'keyboard',2,2);
 assert.ok(!onCourt(g.trainTest));
 const vehicles=g.house.vehicles;
 assert.equal(vehicles,wildHomestead(g.trainTest.design).vehicles);
 assert.deepEqual(vehicles.filter(v=>v.courtCar).map(v=>v.id).sort(),[rv.id,car.id].sort());
 assert.equal(rv.x,left+200);
 assert.equal(car.heading,.71);
 g.time+=60;
 assert.equal(parking(g).size,2);
 Object.assign(p,rvDoor(rv));
 assert.ok(trainInteraction(g,p)&&p.rvCabin===rv.id);
 Object.assign(p,carProject(rv,12,12));
 assert.ok(trainInteraction(g,p));
 assert.equal(p.vehicleId,rv.id);
 assert.ok(trainInteraction(g,p));
 Object.assign(p,carProject(rv,-10,90));
 assert.ok(trainInteraction(g,p)&&!p.rvCabin);
 rv.x=right+400;
 const live=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 step(live,2);
 assert.equal(live.house.vehicles.filter(v=>v.courtCar).length,2);
 assert.equal(live.house.vehicles.find(v=>v.id===rv.id).x,right+400);
 const rider=live.players[0];
 for(const dock of [...parking(live).values()]){
  Object.assign(rider,position(dock));
  assert.match(trainPrompt(live,rider),new RegExp('RIDE '+dock.kind.toUpperCase()));
  assert.ok(trainInteraction(live,rider));
  assert.equal(activity(live,rider).f,dock);
  const x=rider.x;
  tickYard(live,rider,{x:1},false,false,.05,()=>false);
  assert.ok(rider.x>x);
  tickYard(live,rider,{},true,false,.05,()=>false);
  assert.equal(dock.x,rider.x);
 }
 assert.equal(parking(live).size,2);
});

test('Solo rules require a fresh confirmation and the same house survives the change',()=>{
 const {g,p}=setup(true);
 g.players.splice(1);
 const before=position(p),house=g.house;
 step(g,4,{keyboard:{interact:true}});
 assert.ok(g.trainTest.boardInvitation);
 assert.ok(onCourt(g.trainTest));
 step(g,1);
 step(g,1,{keyboard:{interact:true}});
 assert.equal(g.trainTest.homesteadBoard.roll.playerId,p.id);
 assert.equal(g.house,house);
 assert.deepEqual(position(p),before);
 assert.equal(g.trainTest.finalGame.opened,false);
 assert.ok(!onCourt(g.trainTest));
 step(g,1);
 assert.ok(!g.house.vehicles.some(v=>v.id.startsWith('court-car-')));
});

test('Maple Court has a walkable bridge, survives saving and requires everyone indoors on the first roll',()=>{
 const {g,p,q}=setup(true);
 assert.ok(onCourt(g.trainTest));
 assert.equal(courtBlocked(X(156),Y(286),8),false); // Swimmable creek beside the bridge
 assert.equal(courtBlocked(X(72),Y(33),8),false); // Living room
 assert.equal(courtBlocked(X(42),Y(26),8),true); // Outer wall
 Object.assign(q,{x:X(145),y:Y(297)});
 step(g,75,{[q.device]:{x:1,y:0}});
 assert.ok(q.x>X(164),JSON.stringify(position(q)));
 assert.equal(q.swimming,false);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(onCourt(restored.trainTest));
 assert.deepEqual(position(restored.players[1]),position(q));
 step(g,1,{[p.device]:{interact:true}});
 assert.ok(onCourt(g.trainTest)&&!g.trainTest.boardInvitation);
 assert.match(g.trainTest.notice,/Rook/);
 Object.assign(q,{x:p.x+24,y:p.y});
 step(g,1);
 step(g,3,{[p.device]:{interact:true}});
 assert.equal(g.trainTest.boardInvitation.ready.size,0);
 step(g,1);step(g,1,{[p.device]:{interact:true}});
 assert.equal(g.trainTest.boardInvitation.ready.size,1);
 step(g,1,{[q.device]:{close:true}});
 assert.ok(!g.trainTest.boardInvitation&&onCourt(g.trainTest));
 step(g,1);roll(g,p.device,1,2);
 assert.ok(!onCourt(g.trainTest));
});

test('Maple Court keeps moved cars across saves and enters through the front doorway but cannot cross the wall',()=>{
 const {g,p}=setup(true);
 step(g,1);
 const fleet=g.trainTest.finalGame.courtCars;
 assert.equal(fleet.length,9);
 const car=fleet[0];
 car.x-=110;
 assert.equal(courtBlocked(car.x,car.y,7,fleet),true);
 assert.equal(courtBlocked(car.x+110,car.y,7,fleet),false);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 step(restored,2);
 const parked=restored.house.vehicles.filter(v=>v.id.startsWith('court-car-'));
 assert.equal(parked.length,5);
 assert.ok(fleet.every(car=>restored.house.vehicles.some(v=>v.id===car.id)));
 assert.equal(parked[0].x,car.x);
 const front=Y(43);
 Object.assign(p,{x:X(65),y:front+26});
 step(g,14,{[p.device]:{x:0,y:-1}});
 assert.ok(p.y<front-30);
 step(g,14,{[p.device]:{x:0,y:1}});
 assert.ok(p.y>front);
 Object.assign(p,{x:X(65)+72,y:front+26});
 step(g,14,{[p.device]:{x:0,y:-1}});
 assert.ok(p.y>front);
});

test('Northwest cottage has clear routes from the porch to the kitchen, bedroom, closet and bath',()=>{
 const state={},b=courtStructures(state).cottages[0];
 const blocked=(x,y)=>courtBlocked(b.left+x,b.top+y,10,[],null,state);
 function walk(...points){
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-x,v-y)/3);
   for(let j=0;j<=steps;j++)assert.ok(!blocked(x+(u-x)*j/steps,y+(v-y)*j/steps),JSON.stringify(points[i]));
  }
 }
 walk([322,610],[322,268],[322,168],[590,168],[590,88],[631,88]);
 walk([322,268],[150,268],[150,286],[74,286]);
 walk([322,168],[475,168],[475,87]);
 walk([322,168],[137,168],[137,137]);
 assert.ok(blocked(566,37)&&!blocked(679,70)&&blocked(658,73)&&blocked(137,74));
 assert.ok(blocked(452,520)&&blocked(184,350)&&blocked(102,252));
 assert.equal(b.furniture.filter(f=>f.kind==='chair'&&f.y<b.front).length,5);
 assert.equal(b.doors.length,6);
});

test('Home rolls skip the retired rest card and still offer the merchant',()=>{
 const game={trainTest:{},random:()=>0},state={cardHistory:['wild-17']};
 const home=wildBoardCards.filter(card=>card.site==='home');
 const cards=home.map(()=>drawWildBoardCard(game,state,false));
 assert.ok(cards.every(card=>card.id!=='wild-17'));
 assert.ok(cards.some(card=>card.mechanic==='trade'));
});

test('a five reveals a destination card, survives a mid-suction save and permits an optional tabletop jump',()=>{
 const {g,p,q,b,approach}=setup();
 const other=position(q);
 roll(g,p.device,2,3);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s.pawns[0],{progress:9,boardProgress:9});
 Object.assign(s.roll,{startProgress:9,targetProgress:14});
 step(g,50);
 assert.equal(s.pawns[0].progress,14);
 assert.equal(s.event.cardId,s.portal.card.id);
 assert.ok(homesteadBoardView(g,true).event.verse);
 step(g,Math.ceil((s.portal.startsAt-g.trainTest.time+.15)/.05));
 assert.equal(homesteadBoardView(g,true),null);
 assert.equal(homesteadBoardSuction(g).playerId,p.id);
 const live=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 live.persist=live.onSound=()=>{};
 const [hero,friend]=live.players,board=live.trainTest.homesteadBoard;
 step(live,20);
 assert.ok(board.follow);
 assert.deepEqual(position(friend),other);
 assert.ok(Math.hypot(hero.x-approach.x,hero.y-approach.y)>200);
 const quest=board.quests[0];
 assert.deepEqual(quest.travelers,[hero.id]);
 Object.assign(friend,{x:b.x+b.w/2,y:b.y+b.h/2,groundHeight:b.surfaceHeight});
 step(live,1,{[friend.device]:{jump:true}});
 assert.equal(homesteadBoardSuction(live,friend.id)?.playerId,friend.id);
 step(live,17);
 assert.deepEqual(quest.travelers,[hero.id,friend.id]);
 assert.ok(Math.hypot(hero.x-friend.x,hero.y-friend.y)<180);
 live.trainTest.time=board.follow.until;
 step(live,1);
 assert.ok(!board.follow&&board.burst);
 assert.equal(quest.card.id,s.event.cardId);
});

test('Every participant earns free exploration when Wildbound is completed',()=>{
 const {g,p,q}=setup(true),t=g.trainTest;
 t.finalGame.neighborhood=false;t.finalGame.opened=true;
 roll(g,p.device,1,2);
 const s=t.homesteadBoard;
 Object.assign(s.pawns[0],{progress:47,boardProgress:47});
 s.roll=null;s.rollCooldown=0;s.locked=true;s.turn=0;s.turnOrder=[p.id,q.id];
 roll(g,p.device,1,2);step(g,85);
 assert.ok(s.finale);
 step(g,10,{[p.device]:{interact:true}});step(g,2);
 assert.ok(!p.wildboundWon);
 step(g,24,{[p.device]:{interact:true}});
 assert.equal(s.winnerId,p.id);
 assert.equal(p.wildboundWon,true);
 assert.equal(q.wildboundWon,true);
 assert.ok(!onCourt(t));
 Object.assign(q,{x:1200,y:1200});
 step(g,36);
 assert.ok(onCourt(t));
 assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<360);
 assert.ok(t.finalGame.courtCars.every(car=>g.house.vehicles.includes(car)));
 assert.ok(homeChestAt(t));
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(onCourt(restored.trainTest));
 assert.ok(homeChestAt(restored.trainTest));
 assert.equal(restored.players[0].wildboundWon,true);
 assert.equal(restored.players[1].wildboundWon,true);
 step(g,2);
 roll(g,p.device,1,2);
 assert.ok(!onCourt(t));
 assert.ok(t.homesteadBoard.roll);
 assert.equal(p.wildboundWon,true);
});

test('A pawn at the center calls Wildbound at the table and may start a fresh local board',()=>{
 const {g,p}=setup(),t=g.trainTest;
 roll(g,p.device,1,2);step(g,90);
 const s=t.homesteadBoard;
 Object.assign(s.pawns[0],{progress:47,boardProgress:47});
 s.locked=true;s.turn=0;s.turnOrder=[p.id,s.pawns[1].id];
 roll(g,p.device,1,2);step(g,85);
 assert.equal(s.pawns[0].progress,48);
 assert.match(trainPrompt(g,p),/SHOUT WILDBOUND!/);
 const before=position(p);
 step(g,10,{[p.device]:{interact:true}});step(g,2);
 assert.equal(s.finale.hold,0);
 assert.equal(homeChestAt(t),null);
 assert.equal(s.winnerId,undefined);
 step(g,24,{[p.device]:{interact:true}});
 assert.equal(s.winnerId,p.id);
 step(g,36);
 assert.deepEqual(position(p),before);
 assert.equal(g.phase,'play');
 assert.equal(g.trainTest,t);
 assert.match(trainPrompt(g,p),/PLAY WILDBOUND/);
 roll(g,p.device,1,2);
 assert.notEqual(t.homesteadBoard,s);
 assert.equal(t.homeChest.offers.length,2);
 const live=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.deepEqual(live.trainTest.homeChest.offers,t.homeChest.offers);
 const hero=live.players[0],spot=homeChestAt(live.trainTest);
 Object.assign(hero,{x:spot.x,y:spot.y+32,inventory:[]});
 assert.match(trainPrompt(live,hero),/VICTORY CHEST/);
 openWorkshop(live,hero,true);
 live.inventoryAction(hero,'use');
 assert.equal(live.trainTest.homeChest.offers.length,1);
 live.inventoryAction(hero,'use');
 assert.equal(live.trainTest.homeChest.bonus,0);
 openWorkshop(live,live.players[1],true);
 live.inventoryAction(live.players[1],'use');
 assert.equal(homeChestAt(live.trainTest),null);
 assert.equal(hero.inventory.filter(Boolean).length,2);
 assert.equal(t.homesteadBoard.roll.startProgress,0);
 assert.equal(g.roll,null);
});

function trail35(){
 const fixture=setup(),{g,p,q,b}=fixture;
 roll(g,p.device,1,2);
 step(g,88);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s.pawns[0],{progress:26,boardProgress:26});
 Object.assign(s,{locked:true,turn:0,turnOrder:[p.id,q.id]});
 g.eventDuration=20;
 Object.assign(q,{x:b.x+90,y:b.y+56});
 roll(g,p.device,4,5);
 return {...fixture,s};
}

test('a saved Trail 35 result dismisses from the reassigned roller controller and the next explorer can roll',()=>{
 const {g,p,q,b,s}=trail35();
 assert.equal(s.roll.total,9);
 assert.equal(dismissHomesteadBoardResult(g),false,'dice and pawn movement cannot be skipped');
 step(g,73);
 assert.ok(s.event.cardId&&s.event.verse&&s.event.tip);
 assert.equal(s.roll.resolved,true);

 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const board=restored.trainTest.homesteadBoard;
 const roller=restored.players.find(player=>player.id===p.id),next=restored.players.find(player=>player.id===q.id);
 roller.device='pad:1';
 restored.update(.05,{[next.device]:{use:true}});
 assert.ok(homesteadBoardView(restored,true).roll,'other explorers cannot confirm the roller’s result');
 step(restored,4,{[roller.device]:{use:true,jump:true}});
 assert.equal(homesteadBoardView(restored,true),null);
 assert.equal(roller.jumpHeight,0,'the dismiss button is not also a jump');
 assert.equal(board.pawns[0].progress,35);
 assert.equal(board.turnOrder[board.turn],next.id);
 assert.equal(board.portal,undefined);
 Object.assign(next,{x:b.x+32,y:b.y+56});
 step(restored,27);
 roll(restored,next.device,1,2);
 assert.equal(board.roll.playerId,next.id);
});

test('holding Interact through a roll leaves the result visible until a fresh interaction or Close',()=>{
 const {g,p,s}=trail35();
 step(g,74,{[p.device]:{interact:true}});
 assert.ok(s.roll.resolved);
 step(g,1);
 step(g,1,{[p.device]:{interact:true}});
 assert.equal(s.roll,null);
 assert.equal(s.pawns[0].progress,35);

 const close=trail35();
 step(close.g,74);
 assert.equal(dismissHomesteadBoardResult(close.g),true);
 assert.equal(dismissHomesteadBoardResult(close.g),false);
 assert.equal(close.s.pawns[0].progress,35);
});

test('Final Game mode test opens the shared ward on arrival and reveals two separate islands',()=>{
 const {g,p,q}=setup(true),t=g.trainTest,ward=t.finalGame,friend=position(q);
 q.x+=2200;step(g,1);
 assert.ok(Math.hypot(q.x-friend.x,q.y-friend.y)<180);
 assert.equal(g.enemies.filter(e=>e.allyOwner==null&&!e.friendly).length,0);
 roll(g,p.device,2,3);step(g,51);
 assert.equal(ward.opened,false);assert.equal(t.homesteadBoard.portal.card.id,'final-first-hunt');
 assert.ok(g.enemies.some(e=>e.kind==='lion'&&e.fromWildboundBoard));
 step(g,66);
 assert.equal(ward.opened,true);
 assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>900);
 assert.ok(ward.cells[Math.floor(p.x/112)+','+Math.floor(p.y/112)]);
 assert.ok(!ward.cells[Math.floor((p.x+q.x)/224)+','+Math.floor((p.y+q.y)/224)]);
 assert.ok(g.enemies.filter(e=>e.fromWildboundBoard).length>=4);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(restored.trainTest.finalGame.opened,true);
 assert.deepEqual(restored.trainTest.finalGame.boardArrival,ward.boardArrival);
 assert.deepEqual(restored.trainTest.finalGame.cells,ward.cells);
});

test('Final Game uses a separate Follow button within board reach',()=>{
 const {g,p,q,b}=setup(true);
 roll(g,p.device,2,3);step(g,117);
 const s=g.trainTest.homesteadBoard,quest=s.quests.find(quest=>quest.group===s.follow.group);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+100});
 step(g,1,{[q.device]:{portal:true}});
 assert.equal(homesteadBoardSuction(g,q.id),null);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+24});
 assert.match(trainPrompt(g,q),/^D-up · Follow portal/i);
 step(g,1,{[q.device]:{interact:true}});
 assert.equal(homesteadBoardSuction(g,q.id),null);
 step(g,1,{[q.device]:{portal:true}});
 assert.equal(homesteadBoardSuction(g,q.id).playerId,q.id);
 step(g,17);
 assert.deepEqual(quest.travelers,[p.id,q.id]);
});

test('Final Game preserves a fallen roller’s turn until revival',()=>{
 const {g,p,q,approach}=setup(true);
 roll(g,p.device,1,2);step(g,100);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s,{locked:true,turn:1,turnOrder:[p.id,q.id]});
 q.hp=0;
 assert.equal(fallenBoardRoller(g),q);
 assert.match(trainPrompt(g,p),/Rook’s turn.*resurrection/);
 step(g,1,{[p.device]:{interact:true}});
 assert.equal(s.roll,null);
 assert.equal(s.turn,1);
 q.hp=30;Object.assign(q,approach);step(g,2);
 assert.equal(fallenBoardRoller(g),null);
 roll(g,q.device,1,2);
 assert.equal(s.roll.playerId,q.id);
});

test('out-of-turn interaction warns only the attempting explorer and leaves the next roll available',()=>{
 const {g,p,q,approach}=setup();
 roll(g,p.device,1,2);
 step(g,88);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s,{locked:true,turnOrder:[q.id,p.id],turn:0,repeatTurnPlayerId:null,rollCooldown:0});
 Object.assign(p,approach);
 step(g,1,{keyboard:{interact:true}});
 assert.match(trainPrompt(g,p),/It's not your turn/);
 assert.equal(s.turn,0);
 assert.ok(!s.roll);
 step(g,42);
 assert.doesNotMatch(trainPrompt(g,p),/It's not your turn/);
 Object.assign(q,approach);
 roll(g,q.device,1,2);
 assert.equal(s.roll.playerId,q.id);
});

test('normal board rejects a second opening roll and honors repeat turns',()=>{
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Rook');
 Object.assign(g,{phase:'play',turnOrder:[p.id],locked:false});
 assert.equal(g.hitTable(p),false);
 assert.equal(g.log[0],"It's not your turn.");
 g.repeatTurnPlayerId=p.id;
 g.log=[];
 assert.equal(g.hitTable(q),false);
 assert.equal(g.log[0],"It's not your turn.");
 assert.equal(g.hitTable(p),true);
});

import {setMultiplayerViewMode} from '../src/multiplayer-view-setting.mjs';
test('Shared-screen board portal waits for unanimous choice, then moves all explorers to one destination',()=>{
 const map=new Map(),old=globalThis.localStorage;globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};setMultiplayerViewMode('together');
 try{
  for(const accept of [false,true]){
   const {g,p,q}=setup();roll(g,p.device,2,3);const s=g.trainTest.homesteadBoard;Object.assign(s.pawns[0],{progress:9,boardProgress:9});Object.assign(s.roll,{startProgress:9,targetProgress:14});
   const prior=[position(p),position(q)];step(g,125);assert.ok(p.ui?.partyTravel&&q.ui?.partyTravel,'travel vote should open');assert.deepEqual([position(p),position(q)],prior);
   g.inventoryAction(q,accept?'choice:0':'choice:1');
   if(accept){assert.ok(s.quests.some(quest=>quest.travelers.includes(p.id)&&quest.travelers.includes(q.id)));assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<220);assert.ok(Math.hypot(p.x-prior[0].x,p.y-prior[0].y)>200);}else{assert.deepEqual([position(p),position(q)],prior);assert.ok(!s.portal);}
  }
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
