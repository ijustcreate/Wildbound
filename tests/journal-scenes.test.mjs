import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceScenes,focusBoss,sceneFor} from '../src/field-scenes.mjs';
import {Game} from '../src/core.mjs';
import {recordJournal} from '../src/adventure-journal.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
const world=()=>({phase:'play',time:1,generatedEnvironment:'forest',players:[{id:1,name:'June',hp:10,x:80,y:80}],enemies:[]});
test('the flock scatters once, stays clear of players and avoids blocked ground',()=>{
 const g=world();
 g.blocked=()=>true;
 advanceScenes(g,.1);
 assert.equal(sceneFor(g).flocks.length,0);
 g.blocked=()=>false;
 advanceScenes(g,1);
 const f=sceneFor(g).flocks[0];
 g.players.push({id:2,x:f.x,y:f.y,hp:20});
 advanceScenes(g,.1);
 assert.equal(f.age,0);
 advanceScenes(g,19);
 assert.ok(f.age>=19);
 assert.equal(sceneFor(g).flocks.length,1);
 g.players.forEach(p=>p.x+=700);
 advanceScenes(g,1);
 assert.ok(!sceneFor(g).flocks.includes(f));
});
test('boss zoom and return are independent of frame count, allies never trigger it',()=>{
 const g=world(),r={camera:{x:80,y:80,zoom:1}};
 const boss={kind:'dragon',x:170,y:104,hp:30,faction:'ally'};
 g.enemies.push(boss);
 assert.equal(advanceScenes(g,.01),false);
 boss.faction='enemy';
 assert.ok(advanceScenes(g,.01));
 focusBoss(r,g);
 for(let i=0;i<100;i++){
  advanceScenes(g,.01);focusBoss(r,g);
 }
 assert.deepEqual(r.camera,{x:170,y:80,zoom:1.7});
 advanceScenes(g,1.14);focusBoss(r,g);
 assert.ok(r.camera.zoom<1.01);
 assert.equal(advanceScenes(g,.02),false);
 g.time+=10;
 assert.equal(advanceScenes(g,.02),false);
 g.enemies=[{...boss}];
 assert.ok(advanceScenes(g,.02,true));
 focusBoss(r,g);
 assert.ok(r.camera.zoom<1.01);
 assert.equal(advanceScenes(g,1.1,true),false);
});
test('journal keeps unique discoveries and party statistics across save and load',()=>{
 const g=new Game(()=>.37),p=g.addPlayer('keyboard','Acorn');
 g.start();
 g.enemies=[{kind:'dragon',x:p.x,y:p.y,hp:1}];
 p.inventory=[{type:'ritual_dagger',qty:1}];
 const j=recordJournal(g);
 p.x+=8;recordJournal(g);p.x+=600;recordJournal(g);
 p.hp=0;recordJournal(g);recordJournal(g);
 assert.equal(j.party[0].deaths,1);
 assert.equal(j.party[0].distance,8);
 assert.equal(j.bosses.length,1);
 assert.ok(j.items.some(r=>r.key==='ritual_dagger'));
 p.hp=10;
 const loaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.deepEqual(loaded.adventureJournal,JSON.parse(JSON.stringify(j)));
});
test('room-specific encounters remain separate and cache stamps do not duplicate',()=>{
 const g=world();
 g.trainTest={design:{wildLands:true},expeditionRoomActors:{cave:{enemies:[{kind:'spider',hp:3,x:81,y:80}]}},
  wildExploration:{opened:new Set(['fern-glade']),discovered:new Set(['fern-glade'])}};
 const j=recordJournal(g);
 assert.equal(j.creatures.length,0);
 g.players[0].wildLandsRoom='cave';
 recordJournal(g);
 assert.equal(j.creatures[0].name,'Spider');
 assert.equal(j.secrets.length,1);
 assert.ok(j.places.some(r=>r.name==='Fern Glade'));
});

test('underground secrets require opening the corresponding chest',()=>{
 const g=world();
 g.portals=[{id:3,oldWell:true,well:{chest:{opened:false}}},{id:4,oldWell:true,mausoleum:true,well:{chest:{opened:true}}}];
 g.players[0].room=3;
 const j=recordJournal(g);
 assert.equal(j.places[0].name,'Old Well');
 assert.deepEqual(j.secrets.map(r=>r.name),['Lantern treasure']);
 g.portals[0].well.chest.opened=true;
 recordJournal(g);
 assert.equal(j.secrets[1].name,'Old Well treasure');
});
