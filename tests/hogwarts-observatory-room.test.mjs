import assert from 'node:assert/strict';
import test from 'node:test';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt,hogwartsThemedProps,HOGWARTS_FLOORS} from '../src/hogwarts-castle.mjs';
import {hogwartsCastRoute,hogwartsShiftPoint} from '../src/hogwarts-cast.mjs';
import {HOGWARTS_CAST} from '../src/hogwarts-cast-schedule.mjs';
import {HOGWARTS_OBSERVATORY_FLOOR as floor,HOGWARTS_OBSERVATORY_HEARTH,HOGWARTS_OBSERVATORY_TELESCOPE,
 HOGWARTS_OBSERVATORY_TEACHER,observatoryLessonText} from '../src/hogwarts-observatory-room.mjs';

test('the telescope, hearth, stair, and teacher share the accessible Astronomy Tower',()=>{
 const tower=HOGWARTS_FLOORS[floor];
 const stair=tower.ports.find(port=>port.id==='astronomy-down');
 const hearth=tower.hearths.find(hearth=>hearth.id===HOGWARTS_OBSERVATORY_HEARTH.id);
 const telescope=hogwartsThemedProps(floor).find(prop=>prop.id===HOGWARTS_OBSERVATORY_TELESCOPE);
 const teacher=HOGWARTS_CAST.find(actor=>actor.id===HOGWARTS_OBSERVATORY_TEACHER);
 assert.match(telescope.interaction.label,/telescope/);
 for(const point of [hearth.approach,hearth.landing,telescope.anchor,...teacher.shifts.map(hogwartsShiftPoint)]) {
  assert.ok(point);
  assert.equal(hogwartsCastleRoomAt(floor,point.x,point.y),'Astronomy Tower');
  assert.equal(hogwartsCastleBlocked(floor,point.x,point.y,9),false);
  assert.ok(hogwartsCastRoute({...stair.arrival,story:floor},{...point,story:floor}),'Reach point from the Astronomy Stair');
 }
 for(const shift of teacher.shifts) {
  const point=hogwartsShiftPoint(shift);
  assert.ok(Math.hypot(point.x-telescope.anchor.x,point.y-telescope.anchor.y)<58);
 }
});

test('the teacher lesson states the current sky and gives bearing and height',()=>{
 const stars={name:'Orion',azimuth:315.3,altitude:23.4,lesson:'Find the three stars of the Belt.'};
 const state={locationLabel:'Kigali',daylight:false,constellations:[stars]};
 assert.match(observatoryLessonText(state),/above the horizon over Kigali/);
 assert.match(observatoryLessonText(state,stars),/northwest, toward 315°, then raise the telescope 23°.*Belt/);
 assert.match(observatoryLessonText({...state,daylight:true}),/Sunlight/);
 assert.match(observatoryLessonText({...state,constellations:[]}),/below the horizon/);
 assert.match(observatoryLessonText(state,{kind:'sun',azimuth:25,altitude:45,lesson:'The Sun is our nearest star.'}),/simulated Sun is 45°/);
 assert.match(observatoryLessonText(null),/Set your observing location/);
});
