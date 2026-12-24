import test from 'node:test';
import assert from 'node:assert/strict';
import {updateLibraryVisitors,libraryVisitorActors,nearbyLibraryVisitor,libraryVisitorAtWorld,openLibraryVisitor,libraryVisitorRecommendation,libraryVisitorDialogueView,libraryVisitorDialogueAction} from '../src/library-visitors.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from '../src/hogwarts-coordinates.mjs';
import {hogwartsCastActors} from '../src/hogwarts-cast.mjs';
import {libraryPage,libraryReadProgress} from '../src/library-loans.mjs';
import {PORTABLE_LIBRARY_BOOKS} from '../src/portable-library-catalog.mjs';

function setup(room){const g={sky:{elapsed:80},players:[],trainTest:{time:0,design:{activeRoom:room}}};
 const p={id:1,hp:100,device:'keyboard',...hogwartsWorldPoint(room==='hogwarts-tunnel'?{x:2115,y:303}:{x:1492,y:530})};
 g.players.push(p);return {g,p};
}
function spawn(g){updateLibraryVisitors(g,.05);assert.equal(libraryVisitorActors(g).length,0);g.trainTest.time=30;updateLibraryVisitors(g,.05);const a=libraryVisitorActors(g)[0];assert.ok(a);return a;}
for(const room of ['hogwarts-tunnel','hogwarts-floor-1'])test(room+' cameo browses and walks, supports owner-specific recommendation, expires and remains occasional',()=>{
 const {g,p}=setup(room),a=spawn(g);assert.equal(a.kind,'player');assert.ok(a.appearance&&a.equipment);assert.ok(!a.room,'native actor must not be culled as a private room');
 assert.ok(!hogwartsCastActors(g).some(n=>n.residentId===a.residentId));
 const original=hogwartsLocalPoint(a);
 for(let i=0;i<150;i++){g.trainTest.time+=.05;updateLibraryVisitors(g,.05);}
 const moved=libraryVisitorActors(g)[0];assert.ok(Math.hypot(moved.x-a.x,moved.y-a.y)>5);
 Object.assign(p,{x:moved.x,y:moved.y});
 const t=nearbyLibraryVisitor(g,p);assert.equal(t.id,moved.id);
 assert.equal(libraryVisitorAtWorld(g,p,moved.x,moved.y-20)?.id,moved.id);
 assert.equal(libraryVisitorAtWorld(g,p,moved.x+100,moved.y),null);
 assert.equal(openLibraryVisitor(g,p,{id:'not-real'}),false);
 assert.ok(openLibraryVisitor(g,p,t));
 assert.equal(p.ui.ownerDevice,'keyboard');
 const title=libraryVisitorRecommendation(p,a.residentId);assert.ok(title);
 assert.ok(libraryVisitorDialogueView(g,p).choices.some(c=>c.action==='library-visitor:recommend'));
 libraryVisitorDialogueAction(g,p,'use');
 assert.match(libraryVisitorDialogueView(g,p).text,new RegExp(title.title.split(' ')[0],'i'));
 const other={id:2,hp:100,device:'pad:1',x:p.x,y:p.y};
 libraryPage(p,title.id,0);
 assert.equal(libraryReadProgress(p,title.id).started,true);
 assert.notEqual(libraryVisitorRecommendation(p,a.residentId).id,title.id);
 assert.equal(libraryVisitorRecommendation(other,a.residentId).id,title.id);
 g.trainTest.time=99;updateLibraryVisitors(g,.05);
 assert.ok(libraryVisitorActors(g).length,'does not vanish during dialogue');
 libraryVisitorDialogueAction(g,p,'close');assert.equal(p.ui,null);g.trainTest.time=103;updateLibraryVisitors(g,.05);
 assert.equal(libraryVisitorActors(g).length,0);
 g.trainTest.time=115;updateLibraryVisitors(g,.05);assert.equal(libraryVisitorActors(g).length,0);
});
test('never recommends finished books; offers an unfinished title only after all have been started',()=>{
 const p={};for(const b of PORTABLE_LIBRARY_BOOKS)libraryPage(p,b.id,b.pageCount-1);
 assert.equal(libraryVisitorRecommendation(p,'luna_lovegood'),null);
 const other={};for(const b of PORTABLE_LIBRARY_BOOKS)libraryPage(other,b.id,0);
 assert.ok(libraryVisitorRecommendation(other,'luna_lovegood'));
});
