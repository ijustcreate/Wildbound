import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {makeCourtCars,courtBlocked,courtWater} from '../src/maple-court.mjs';
import {tickWildHomesteadVehicle} from '../src/wild-homestead.mjs';
import {carDisplayMph,burningTracks} from '../src/car-time.mjs';
import {TIME_CROSSING_SPEED} from '../src/car-time-speed.mjs';

test('actual Maple Court clear diagonal runway allows sustained higher-speed display-88 crossing with real collision enabled',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('pad:0','Driver');
 g.phase='play';g.onSound=g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 const t=g.trainTest,fleet=makeCourtCars();t.finalGame={neighborhood:true,opened:false,western:false,courtCars:fleet};
 g.house=wildHomestead(t.design);g.house.vehicles=fleet;
 const v=fleet.find(v=>v.kind==='time-machine'),start={x:6310,y:6632};
 const angle=78*Math.PI/180,heading=Math.atan2(Math.cos(angle),-Math.sin(angle));
 Object.assign(v,start,{heading,speed:0,wheelAngle:0,engineOn:true,occupiable:true,seats:{driver:p.id},occupiedBy:p.id});
 Object.assign(p,start,{vehicleId:v.id,vehicleSeat:'driver',mapleWest:false,room:null,ui:null,hp:1000,maxHp:1000});
 // Real authored geometry, bounding radius and dry ground; no blocked stub.
 for(let d=0;d<=2580;d+=10){const x=start.x+d*Math.cos(angle),y=start.y+d*Math.sin(angle);assert.equal(courtBlocked(x,y,38,fleet,p,t.finalGame),false,'runway collision at '+d);assert.equal(courtWater(x,y),'grass','runway water at '+d);}
 let elapsed=0,travel=0,previous=0;
 while(!p.mapleWest&&elapsed<16){const px=p.x,py=p.y;previous=v.speed;g.time+=1/60;t.time+=1/60;assert.ok(tickWildHomesteadVehicle(g,p,{vehicleGas:1},{},1/60,false));elapsed+=1/60;travel+=Math.hypot(p.x-px,p.y-py);if(v.speed<TIME_CROSSING_SPEED)assert.equal(p.mapleWest,false);}
 assert.ok(p.mapleWest,JSON.stringify({elapsed,travel,speed:v.speed,x:p.x,y:p.y,west:p.mapleWest}));
 assert.ok(previous<TIME_CROSSING_SPEED&&v.speed>=TIME_CROSSING_SPEED);assert.equal(carDisplayMph(v),88);
 assert.ok(travel>2300&&travel<2700,travel);assert.ok(elapsed>10&&elapsed<12,elapsed);
 assert.ok(burningTracks(g).length>0);
 console.log({elapsed,travel,raw:v.speed,display:carDisplayMph(v)});
});
