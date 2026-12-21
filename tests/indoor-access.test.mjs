import test from 'node:test';
import assert from 'node:assert/strict';
import {ALLEY_CLOSED_FRONTAGES,alleyBlocked} from '../src/diagon-alley.mjs';
import {isWorkshop} from '../src/alley-workshops.mjs';
import {castleInteriorPlan} from '../src/wild-castle-interior.mjs';
import {scoobyCaseBlocked} from '../src/scooby-case-layout.mjs';
test('all four side workshops can be crossed from the lane and furniture is solid',()=>{
 const shops=ALLEY_CLOSED_FRONTAGES.filter(isWorkshop);
 assert.equal(shops.length,4);
 const g={trainTest:{design:{activeRoom:'diagon',wildLands:true}},players:[]};
 for(const s of shops){
  const side=s.x===8261?-1:1;
  for(let d=130;d>=0;d--)assert.equal(alleyBlocked(g,s.x+side*d,s.y,7),false,s.theme+' '+d);
  assert.ok(alleyBlocked(g,s.x,s.y-41,7));
  assert.ok(alleyBlocked(g,s.x+side*95,s.y+45,7));
 }
});
test('Greyhaven pantry threshold is open and the theater aisle is clear',()=>{
 const plan=castleInteriorPlan(1);
 for(const o of [...plan.walls,...plan.furniture])assert.ok(o.x+o.w<=263||o.x>=285||o.y+o.h<=310||o.y>=387,o.kind);
 for(let y=175;y<370;y++)assert.ok(!scoobyCaseBlocked('scooby-case-3',27941,10800+y,8));
});
test('the equipment shed opens from the quay and keeps the rear wall solid',()=>{
 for(let y=11114;y>=11075;y--)assert.ok(!scoobyCaseBlocked('scooby-case-2',26136,y,8));
 assert.ok(scoobyCaseBlocked('scooby-case-2',26136,11057,8));
});
