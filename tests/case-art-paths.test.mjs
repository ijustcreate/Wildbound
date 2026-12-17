import test from 'node:test';
import assert from 'node:assert/strict';
import {caseRooms,SCOOBY_CASES,scoobyCaseBlocked} from '../src/scooby-case-layout.mjs';
import {actMuseum,planOpen} from '../src/museum-rescue.mjs';

test('Museum plan stands clear of the lanterns and opens at its posted location',()=>{
 const room=caseRooms['scooby-case-1'];
 const site=room.sites.find(s=>s.id==='museum-plan');
 for(const lantern of room.props.filter(p=>p.kind==='lantern')){
  assert.ok(Math.abs(site.x-room.origin.x-lantern.x)>40);
 }
 const player={x:site.x,y:site.y+12};
 assert.equal(scoobyCaseBlocked(room.id,player.x,player.y,10),false);
 actMuseum({},player,room,{},player,site,{});
 assert.ok(planOpen(player,room));
 player.x+=60;
 assert.equal(planOpen(player,room),false);
});

for(const room of Object.values({...SCOOBY_CASES,...caseRooms})){
 test(room.name+' has a clear route to every interaction',()=>{
  const queue=[room.arrival],seen=new Set();
  for(const point of queue){
   for(const [dx,dy] of [[4,0],[0,4],[-4,0],[0,-4]]){
    const x=point.x+dx,y=point.y+dy,key=x+','+y;
    if(seen.has(key))continue;
    seen.add(key);
    if(!scoobyCaseBlocked(room.layer??room.id,x,y,10))queue.push({x,y});
   }
  }
  for(const target of [...(room.sites||[]),room.exit,room.trap,...room.clues,...Object.values(room.friends)]){
   assert.ok(queue.some(p=>Math.hypot(p.x-target.x,p.y-target.y)<20),JSON.stringify(target));
  }
 });
}
