import test from 'node:test';
import assert from 'node:assert/strict';
import {X,Y,businesses} from '../src/maple-court.mjs';
import {mapleTeamTarget,useMapleTeam,tickMapleTeam} from '../src/maple-horse-team.mjs';

test('A wagon needs a hitched horse and can be driven from either position',()=>{
 const g={trainTest:{design:{},finalGame:{western:true,neighborhood:true}},blocked:()=>false};
 const p={id:1,hp:100,mapleWest:true};
 mapleTeamTarget(g,p);
 const {horses,wagons}=g.trainTest.finalGame.mapleTeams,w=wagons[0],h=horses[0];
 Object.assign(p,{x:w.x,y:w.y});
 let t=mapleTeamTarget(g,p);
 assert.equal(t.action,'need');
 Object.assign(h,{x:w.x+105,y:w.y});
 t=mapleTeamTarget(g,p);assert.equal(t.action,'hitch');
 useMapleTeam(g,p,t);
 assert.equal(w.horseId,h.id);
 useMapleTeam(g,p,mapleTeamTarget(g,p));
 const start=w.x;
 tickMapleTeam(g,p,{y:-1,attack:true},{},.1);
 assert.notEqual(w.x,start);
 useMapleTeam(g,p,{action:'leave',wagon:w});
 useMapleTeam(g,p,{action:'mount',horse:h});
 const next=w.x;
 tickMapleTeam(g,p,{y:-1},{},.1);
 assert.notEqual(w.x,next);
 useMapleTeam(g,p,{action:'dismount',horse:h});
 useMapleTeam(g,p,{action:'unhitch',horse:h});
 assert.equal(w.horseId,undefined);
});

test('unhitched Copper follows all eight movement directions, stops on release, and gallops independently of heading',()=>{
 const g={trainTest:{design:{},finalGame:{western:true,neighborhood:true}},blocked:()=>false};
 const p={id:1,hp:100,mapleWest:true};
 mapleTeamTarget(g,p);const h=g.trainTest.finalGame.mapleTeams.horses[0];
 useMapleTeam(g,p,{action:'mount',horse:h});
 const speed=92,dt=.1;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.sin(a),y=-Math.cos(a),before={x:h.x,y:h.y};
  assert.ok(tickMapleTeam(g,p,{x,y},{},dt));
  assert.ok(Math.abs(h.x-before.x-x*speed*dt)<.0001);
  assert.ok(Math.abs(h.y-before.y-y*speed*dt)<.0001);
  assert.ok(Math.abs(p.faceX-x)<.0001&&Math.abs(p.faceY-y)<.0001);
  assert.equal(p.walking,true);
 }
 const before={x:h.x,y:h.y};
 tickMapleTeam(g,p,{},{x:1},dt);assert.deepEqual({x:h.x,y:h.y},before);assert.equal(h.speed,0);
 tickMapleTeam(g,p,{x:1,attack:true},{},dt);assert.ok(h.x-before.x>20);assert.equal(p.walking,false);
 g.blocked=()=>true;const stopped={x:h.x,y:h.y};tickMapleTeam(g,p,{x:1},{x:1},dt);
 assert.deepEqual({x:h.x,y:h.y},stopped);
 g.blocked=()=>false;useMapleTeam(g,p,{action:'dismount',horse:h});assert.equal(p.mapleHorseId,undefined);assert.equal(h.rider,undefined);
});

test('dismount tests the sweep rather than only the destination; an obstructed rider stays mounted',()=>{
 const messages=[],g={trainTest:{design:{},finalGame:{western:true,neighborhood:true}},blocked:()=>false,message:m=>messages.push(m)};
 const p={id:1,hp:100,mapleWest:true};
 mapleTeamTarget(g,p);const h=g.trainTest.finalGame.mapleTeams.horses[0];
 Object.assign(h,{x:X(120),y:Y(270),heading:0});
 useMapleTeam(g,p,{action:'mount',horse:h});const start={x:h.x,y:h.y};
 g.blocked=(x,y)=>x>start.x+9&&x<start.x+13;
 useMapleTeam(g,p,{action:'dismount',horse:h});
 assert.equal(p.mapleHorseId,undefined);assert.ok(p.x<start.x);assert.equal(h.x,start.x);
 useMapleTeam(g,p,{action:'mount',horse:h});g.blocked=()=>true;
 useMapleTeam(g,p,{action:'dismount',horse:h});
 assert.equal(p.mapleHorseId,h.id);assert.equal(h.rider,p.id);assert.equal(p.x,h.x);assert.match(messages.at(-1),/clear ground/);
 g.blocked=()=>false;const b=businesses[0];
 Object.assign(h,{x:b.left-12,y:(b.top+b.front)/2});Object.assign(p,{x:h.x,y:h.y});
 useMapleTeam(g,p,{action:'dismount',horse:h});
 assert.equal(p.mapleHorseId,undefined);assert.ok(p.x<b.left-8,'dismount away from indoor footprint');
 Object.assign(h,{x:(b.left+b.right)/2,y:(b.top+b.front)/2});useMapleTeam(g,p,{action:'mount',horse:h});
 useMapleTeam(g,p,{action:'dismount',horse:h});
 assert.equal(p.mapleHorseId,h.id);assert.match(messages.at(-1),/clear ground/);
});
