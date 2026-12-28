import test from 'node:test';import assert from 'node:assert/strict';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import villa from '../src/published-garden-villa.mjs';
import {sectionBlocked} from '../src/structure-sections.mjs';
import {emitNoise} from '../src/night-cycle.mjs';
import {tickHousePlantTendrils,cutHousePlantTendrils} from '../src/house-plant-tendrils.mjs';
function fixture(kind,role='giant'){
 const design={wildLands:true,activeRoom:null,wildHomesteadSource:structuredClone(villa)},home=wildHomestead(design);
 const preferred=kind==='window'?'window:592:1104':'door:768:480';
 const b=(kind==='window'?home.walls:home.doors).find(a=>a.id.includes(preferred));
 assert.ok(b,'fixture has authored opening '+preferred);
 const x=b.x+b.w/2,y=b.y+b.h/2,sign=kind==="window"?1:-1;
 const e={id:1,x,y:y+sign*90,hp:100,maxHp:100,kind:'carnivorous_flower',boardPlantRole:role,vineTendrilCount:1,faction:'enemy'};
 const p={id:2,x,y:y-sign*45,hp:100,faceX:0,faceY:-1,wildLandsRoom:null,twilightReality:false};
 const blocked=(x,y,r)=>[...home.walls,...home.doors.filter(d=>!d.open)].some(a=>sectionBlocked(a,x,y,r));
 const sounds=[],g={phase:"play",trainTest:{design,time:0,activeTwilightReality:false,expeditionRoomActors:{}},house:home,time:0,players:[p],enemies:[e],noises:[],effects:[],blocked,projectileBlocked:blocked,moveActor:(p,dx,dy)=>{if(!blocked(p.x+dx,p.y+dy,7)){p.x+=dx;p.y+=dy;}},onSound:(s)=>sounds.push(s),persist:()=>{},hurt:(p,d)=>p.hp-=d};
 const step=(noise=false)=>{g.time+=.05;g.trainTest.time=g.time;g.noises.forEach(n=>n.age+=.05);if(noise&&Math.floor(g.time*10)%5===0)emitNoise(g,p,'attack',200);tickHousePlantTendrils(g,e,.05);return e.houseVines?.[0];};
 return {g,e,p,b,x,y,sounds,step};
}
test('a small authored vine taps a real outside window, cannot cross the intact pane, then shatters it and continues toward player',()=>{
 const {g,e,b,x,y,sounds,step}=fixture('window','sprout');let pressured=false,broken=false;
 for(let i=0;i<180;i++){
  const v=step();if(!v)continue;
  if(v.phase==='pressure'){pressured=true;if(v.pressure<1.1)assert.ok(!b.destroyed,'window is not instant broken');}
  if(!b.destroyed)assert.ok(v.path.every(q=>q.y>y),'tip cannot enter through intact pane');
  if(b.destroyed){broken=true;break;}
 }
 assert.ok(pressured&&broken);assert.ok(sounds.filter(s=>s==='hit').length>=3);assert.ok(sounds.includes('glassBreak'));assert.ok(!g.blocked(x,y,9));
 let crossed=false;for(let i=0;i<75;i++){const v=step();if(v?.path.at(-1)?.y<y-10){crossed=true;break;}}
 assert.ok(crossed,'tip follows through actual breached opening');
});
test('closed ordinary door stays closed without noise; sustained opposite-side noise makes a giant push for >2 seconds',()=>{
 const silent=fixture('door');for(let i=0;i<160;i++)silent.step();assert.equal(!!silent.b.open,false);
 const fading=fixture('door');emitNoise(fading.g,fading.p,'attack',200);fading.g.noises[0].age=4.8;for(let i=0;i<140;i++)fading.step();assert.equal(!!fading.b.open,false);
 const noisy=fixture('door');let pressured=false,opened=false;for(let i=0;i<180;i++){
  const v=noisy.step(true);if(v?.phase==='pressure'){pressured=true;if(v.pressure<2.15)assert.equal(!!noisy.b.open,false);}
  if(noisy.b.open){opened=true;break;}
 }
 assert.ok(pressured&&opened);assert.ok(noisy.sounds.includes('doorOpen'));assert.equal(noisy.b.destroyed,undefined);
});
test('a weapon cut during staged pressure cancels progress before breaking the window',()=>{
 const {g,b,p,step}=fixture('window','giant');let v;for(let i=0;i<100;i++){v=step();if(v?.phase==='pressure'&&v.pressure>.2)break;}
 assert.equal(v.phase,'pressure');const tip=v.path.at(-1);p.x=tip.x;p.y=tip.y+15;p.faceX=0;p.faceY=-1;
 assert.ok(cutHousePlantTendrils(g,p,44,140,10)>0);assert.equal(v.phase,'retract');assert.ok(!b.destroyed);
});
