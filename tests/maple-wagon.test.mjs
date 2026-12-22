import test from 'node:test';
import assert from 'node:assert/strict';
import {mapleTeamTarget,useMapleTeam,tickMapleTeam} from '../src/maple-horse-team.mjs';
import {carProject} from '../src/car-projection.mjs';
import {carSupport} from '../src/car-surface.mjs';
import {wagonLocal,wagonBlocks,wagonForRider,carryWagon,underWagonCover} from '../src/maple-wagon.mjs';
import {arrowBeyondWorld} from '../src/projectile-range.mjs';
import {court} from '../src/maple-court.mjs';
import {rangedLaunchOrigin} from '../src/ranged-launch.mjs';
import {tryEquipmentAttack,tickNightEquipment} from '../src/night-equipment.mjs';

function setup(){
 const g={phase:'play',time:0,trainTest:{design:{},finalGame:{western:true,neighborhood:true}},blocked:()=>false,players:[],enemies:[],scenery:[],effects:[]};
 const p={id:0,hp:100,mapleWest:true,faceX:0,faceY:1,equipment:{hand1:'bow'},inventory:[]};g.players=[p];
 mapleTeamTarget(g,p);const w=g.trainTest.finalGame.mapleTeams.wagons[0];
 return {g,p,w};
}
test('Rear boarding, support, normal weapon control and safe exit at eight headings',()=>{
 for(let i=0;i<8;i++){
  const {g,p,w}=setup();w.heading=i*Math.PI/4;
  Object.assign(p,carProject(w,0,83));
  g.blocked=(x,y,r,flying,water,doors,offset,height,projectile,from)=>wagonBlocks(w,x,y,r,height,from);
  const target=mapleTeamTarget(g,p);assert.equal(target.action,'rear');
  useMapleTeam(g,p,target);assert.equal(carSupport(g,p),26);assert.equal(wagonForRider(g,p),w);
  assert.equal(tickMapleTeam(g,p,{attack:true},{},.05),false);
  assert.equal(p.mapleSpur,undefined);
  const old={...w},q=wagonLocal(w,p);w.heading+=.3;w.x+=12;w.y+=8;carryWagon(g,w,old);
  const after=wagonLocal(w,p);assert.ok(Math.abs(q.side-after.side)<1e-8&&Math.abs(q.along-after.along)<1e-8);
  assert.equal(wagonBlocks(w,p.x,p.y,8,26,p),false);
  useMapleTeam(g,p,mapleTeamTarget(g,p));assert.equal(p.groundHeight,0);assert.equal(wagonForRider(g,p),undefined);
 }
});
test('Front passenger never steers or clears the driver; zero is an occupied player ID',()=>{
 const {g,p,w}=setup(),h=g.trainTest.finalGame.mapleTeams.horses[0];
 useMapleTeam(g,p,{action:'hitch',wagon:w,horse:h});useMapleTeam(g,p,{action:'seat',wagon:w});
 const passenger={...p,id:1};delete passenger.mapleWagonId;delete passenger.mapleWagonSeat;g.players.push(passenger);
 useMapleTeam(g,passenger,{action:'seat',wagon:w,passenger:true});
 const before={...w};tickMapleTeam(g,passenger,{y:-1,x:1,attack:true},{},.05);
 assert.equal(w.x,before.x);assert.equal(w.heading,before.heading);assert.equal(w.driver,0);
 tickMapleTeam(g,p,{y:-1},{},.1);assert.notEqual(w.x,before.x);
 useMapleTeam(g,passenger,{action:'leave',wagon:w});assert.equal(w.driver,0);assert.ok(w.speed>0);
});
test('Occupied bed only exists in the Western outdoor neighborhood',()=>{
 const {g,p,w}=setup();useMapleTeam(g,p,{action:'rear',wagon:w});
 assert.equal(carSupport(g,p),26);p.mapleWest=false;assert.equal(carSupport(g,p),0);
 p.mapleWest=true;g.trainTest.design.activeRoom='shop';assert.equal(carSupport(g,p),0);
});
test('Jumping inside the rear keeps the cover faded but releases movement support',()=>{
 const {g,p,w}=setup();useMapleTeam(g,p,{action:'rear',wagon:w});
 Object.assign(p,{groundHeight:0,jumpHeight:35});assert.equal(underWagonCover(w,p),true);assert.equal(wagonForRider(g,p),undefined);
 Object.assign(p,carProject(w,0,100));assert.equal(underWagonCover(w,p),false);
});
test('Southern Maple Court arrows use the neighborhood boundary',()=>{
 const {g,w}=setup();Object.assign(g.trainTest.design,{width:20000,height:9600});
 assert.ok(w.y>9600);assert.equal(arrowBeyondWorld(g,w.x,w.y),false);
 assert.equal(arrowBeyondWorld(g,w.x,court.bottom+1),true);
 g.trainTest.finalGame.neighborhood=false;assert.equal(arrowBeyondWorld(g,w.x,w.y),true);
});
test('A falling rear rider can step clear without being caught inside the rail',()=>{
 const {p,w}=setup();
 for(const [side,along,dx,dy] of [[28,40,1,0],[0,62,0,1],[-28,40,-1,0]]){
  Object.assign(p,carProject(w,side,along));const next=carProject(w,side+dx,along+dy);
  assert.equal(wagonBlocks(w,next.x,next.y,8,20,p),false);
  const back=carProject(w,side-dx,along-dy);assert.equal(wagonBlocks(w,back.x,back.y,8,0,p),true);
 }
});
test('Arrows and wands inherit raised deck launch and clear their own wagon only',()=>{
 for(const kind of ['bow','magic']){
  const {g,p,w}=setup();useMapleTeam(g,p,{action:'rear',wagon:w});
  const origin=rangedLaunchOrigin(p,0,kind,{world:g});assert.equal(origin.deckShot.launchVehicle,w.id);assert.equal(origin.deckShot.launchHeight,26);
  assert.equal(wagonBlocks(w,w.x,w.y,2,0,origin.deckShot),false);
  assert.equal(wagonBlocks({...w,id:'other-wagon'},w.x,w.y,2,0,origin.deckShot),true);
 }
});
test('Rifle rounds clear the rear and still stop at another wagon',()=>{
 const {g,p,w}=setup();w.heading=0;useMapleTeam(g,p,{action:'rear',wagon:w});
 p.equipment={hand1:'rifle',hand2:'occupied'};p.inventory=[{type:'cartridge',qty:3}];
 const other={...w,id:'other-wagon',y:w.y+160};
 g.projectileBlocked=(x,y,r,impact,from)=>[w,other].some(v=>wagonBlocks(v,x,y,r,0,from));
 tryEquipmentAttack(g,p,.8);assert.equal(g.rifleShots.length,1);assert.equal(g.rifleShots[0].launchVehicle,w.id);
 tickNightEquipment(g,.05);assert.equal(g.rifleShots.length,1);assert.ok(g.rifleShots[0].y>w.y+64*.72);
 tickNightEquipment(g,.2);assert.equal(g.rifleShots.length,0);
});
