import test from 'node:test';
import assert from 'node:assert/strict';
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
