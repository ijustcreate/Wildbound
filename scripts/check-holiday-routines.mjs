import {holidayResidents,tickHolidayRoom} from '../src/holiday-world.mjs';
import {holidayWorldBlocked} from '../src/holiday-layout.mjs';
import {holidayVisitorPose} from '../src/holiday-routines.mjs';
import {DAY_LENGTH} from '../src/night-cycle.mjs';
import assert from 'node:assert/strict';

const lines=new Set(),issues=new Set(),talked=new Set(),worked=new Set(),walked=new Set(),songs=new Set();
for(const room of ['holiday-halloween','holiday-easter','holiday-christmas','holiday-thanksgiving']){
 const g={players:[],trainTest:{design:{activeRoom:room}},enemies:[],sky:{},nextId:1};
 const cast=holidayResidents(g);
 for(let t=0;t<=DAY_LENGTH;t+=.25){
  g.time=g.trainTest.time=g.sky.elapsed=t;
  tickHolidayRoom(g,.25);
  for(const npc of cast){
   const a=holidayVisitorPose(g,room,npc);
   if(a.moving)walked.add(npc.id);
   if(a.say){talked.add(npc.id);lines.add(a.say);}
   if(a.carolStop)songs.add(a.carolStop);
   if(a.holidayActivity&&!['rest','visit','patrol'].includes(a.holidayActivity))worked.add(npc.id);
   if(holidayWorldBlocked(room,a.x,a.y,5))issues.add(npc.id+' blocked '+a.x+','+a.y);
   if(t%30===29.75&&Math.hypot(a.x-a.goal.x,a.y-a.goal.y)>1)issues.add(npc.id+' missed '+a.task+' '+a.goal.x+','+a.goal.y);
  }
 }
 for(const npc of cast){
  for(const [activity,set] of Object.entries({talked,worked,walked}))if(!set.has(npc.id))issues.add(npc.id+' missing '+activity);
 }
}
console.log({lines:lines.size,walked:walked.size,talked:talked.size,worked:worked.size,songs,issues});
assert.equal(issues.size,0);
assert.equal(songs.size,4);
assert.equal(lines.size,70);
assert.equal(walked.size,35);
