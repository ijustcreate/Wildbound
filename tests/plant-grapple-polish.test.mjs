import test from 'node:test';
import assert from 'node:assert/strict';
import {tickHousePlantTendrils,plantSenseRange,cutHousePlantTendrils} from '../src/house-plant-tendrils.mjs';
import {drawPlantAnkleWrap,vineFragmentPalette} from '../src/house-plant-tendril-art.mjs';
import {effects} from '../src/particles.mjs';
const plant=flags=>({id:22,x:0,y:0,hp:100,maxHp:100,damage:9,kind:'carnivorous_flower',faction:'enemy',vineTendrilCount:1,...flags});
const fixture=(e,x=120,y=0)=>{const p={id:1,hp:100,x,y,faceX:-1,faceY:0};const g={time:0,enemies:[e],players:[p],effects:[],blocked:()=>false,projectileBlocked:()=>false,hurt:(p,d)=>p.hp-=d,moveActor:(p,dx,dy)=>{p.x+=dx;p.y+=dy;return Math.hypot(dx,dy)}};
 const tick=(run=false)=>{if(run)p.x+=133*.05;g.time+=.05;tickHousePlantTendrils(g,e,.05,[p]);};return {p,g,tick};};
for(const flags of [{wildPlantRole:'root'},{boardPlantRole:'root'}])test('grapple pulls a fully running character inward, bites repeatedly and dodge escapes '+Object.keys(flags)[0],()=>{
 const e=plant(flags),{p,g,tick}=fixture(e);
 for(let i=0;i<100&&e.houseVines?.[0].phase!=='holding';i++)tick();
 const v=e.houseVines[0];assert.equal(v.phase,'holding');const x=p.x;
 for(let i=0;i<40;i++)tick(true);assert.ok(p.x<x-30,'pull made real net progress at input speed');assert.ok(p.hp<100||p.x<40);
 for(let i=0;i<70;i++)tick(true);assert.ok(p.hp<=82,'two separately timed bites');assert.ok(g.effects.filter(f=>f.text==='CHOMP!').length>=2);
 p.dashTime=.18;tick();assert.notEqual(v.phase,'holding');
});
test('native reach proportional to size; senses and routes beyond direct LOS',()=>{
 const giant=plant({wildPlantRole:'giant'}),root=plant({wildPlantRole:'root'}),sprout=plant({wildPlantRole:'sprout'});
 assert.ok(plantSenseRange(giant)>plantSenseRange(root)&&plantSenseRange(root)>plantSenseRange(sprout));
 const {p,g,tick}=fixture(root,120,0);
 g.blocked=g.projectileBlocked=(x,y,r)=>x>45-r&&x<55+r&&Math.abs(y-48)>18-r;
 for(let i=0;i<120&&root.houseVines?.[0].phase!=='holding';i++)tick();
 assert.equal(root.houseVines[0].phase,'holding');assert.ok(root.houseVines[0].path.some(q=>Math.abs(q.y)>30));
});
test('protected feet render only while actually grappled, cut releases and creates green sap',()=>{
 const e=plant({boardPlantRole:'root'}),{p,g,tick}=fixture(e);
 for(let i=0;i<100&&e.houseVines?.[0].phase!=='holding';i++)tick();
 const v=e.houseVines[0],calls=[],ctx={save(){},restore(){},fillRect(...a){calls.push(a)}};
 assert.ok(drawPlantAnkleWrap(ctx,g,p));assert.ok(calls.length>10);
 const q=v.path[4];p.x=q.x+8;p.y=q.y;p.faceX=-1;assert.equal(cutHousePlantTendrils(g,p,35,110,10),1);
 assert.equal(drawPlantAnkleWrap(ctx,g,p),false);assert.ok(g.effects.some(f=>f.particle==='vine-sap-cut'));
 assert.deepEqual(vineFragmentPalette(0),vineFragmentPalette(.19));assert.notDeepEqual(vineFragmentPalette(0),vineFragmentPalette(1));
 for(const id of ['vine-sap-cut','vine-sap-hit','vine-sap-death']){assert.ok(effects[id].count<=15);assert.ok(effects[id].life<.7);}
});
