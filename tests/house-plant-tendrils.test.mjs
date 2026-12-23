import assert from 'node:assert/strict';
import test from 'node:test';
import {findHouseTendrilPath,tickHousePlantTendrils,cutHousePlantTendrils,isHouseTendrilPlant} from '../src/house-plant-tendrils.mjs';
import {expeditionCreatureRenderSize} from '../src/expedition-render-size.mjs';
const plant=(extra={})=>({id:2,x:0,y:0,hp:100,maxHp:100,kind:'carnivorous_flower',boardPlantRole:'root',faction:'enemy',...extra});
const actor=(x=0,y=200)=>({id:1,hp:100,x,y,faceX:1,faceY:0,room:null});
const fixture=(e,p)=>({time:0,players:[p],enemies:[e],effects:[],blocked:(x,y,r)=>x>45-r&&x<55+r&&Math.abs(y-64)>15-r,projectileBlocked:(x,y,r)=>x>45-r&&x<55+r&&Math.abs(y-64)>15-r,hurt:(p,d)=>{p.hp-=d},moveActor:(p,dx,dy)=>{p.x+=dx;p.y+=dy}});
test('path rounds wall through actual open aperture and stays within length cap',()=>{
 const e=plant(),p=actor(120,0),g=fixture(e,p);
 const path=findHouseTendrilPath(g,e,e,p,290);assert.ok(path.length>=3);
 assert.ok(Math.hypot(path.at(-1).x-p.x,path.at(-1).y-p.y)<2);
 for(let i=1;i<path.length;i++)for(let j=0;j<=20;j++){const x=path[i-1].x+(path[i].x-path[i-1].x)*j/20,y=path[i-1].y+(path[i].y-path[i-1].y)*j/20;assert.ok(!g.blocked(x,y,7));}
});
test('actual front arc cuts, rear arc misses; cut retracts and regrows, fragment expires',()=>{
 const e=plant(),p=actor(0,160),g=fixture(e,p);
 g.blocked=g.projectileBlocked=()=>false;
 for(let i=0;i<45;i++){g.time+=.05;tickHousePlantTendrils(g,e,.05);}
 const v=e.houseVines[0];assert.ok(v.path.length>4);
 const q=v.path[4];p.x=q.x-12;p.y=q.y;p.faceX=-1;
 assert.equal(cutHousePlantTendrils(g,p,20,70,10),0);p.faceX=1;
 assert.equal(cutHousePlantTendrils(g,p,20,70,10),1);assert.equal(v.phase,'retract');assert.ok(v.fragment.path.length>1);let before=v.length;
 for(let i=0;i<10;i++){g.time+=.05;tickHousePlantTendrils(g,e,.05);}
 assert.ok(v.length<before);for(let i=0;i<80;i++){g.time+=.05;tickHousePlantTendrils(g,e,.05);}
 assert.equal(v.fragment,null);assert.ok(v.cycle>1);
});
test('giant three independent bounded tendrils and legacy no changes',()=>{
 const e=plant({boardPlantRole:'giant',vineTendrilCount:3,boardPlantScale:1.7}),p=actor(135,50),g=fixture(e,p);g.blocked=g.projectileBlocked=()=>false;
 for(let i=0;i<50;i++){g.time+=.05;tickHousePlantTendrils(g,e,.05);}
 assert.equal(e.houseVines.length,3);assert.ok(e.houseVines.every(v=>v.path.length>1&&v.path.length<=64));assert.ok(expeditionCreatureRenderSize(e)>expeditionCreatureRenderSize(plant()));
 assert.equal(expeditionCreatureRenderSize(plant({boardPlantScale:.68})),43*.68);
 const legacy={...e,boardPlantRole:null};assert.equal(isHouseTendrilPlant(legacy),false);assert.equal(tickHousePlantTendrils(g,legacy,.05),false);
});

