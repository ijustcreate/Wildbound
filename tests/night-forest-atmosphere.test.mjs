import test from 'node:test';
import assert from 'node:assert/strict';
import {forestNightStrength,woodlandGround,forestNightActive,forestWispRoutes,prepareForestNightWisps,forestHowlListener,nextForestHowl} from '../src/night-forest-atmosphere.mjs';
import {wispAt,graveFlights} from '../src/cemetery-night.mjs';
import {CUES,SOUND_FILES} from '../src/sound-bank.mjs';
const d={wildLands:true,activeRoom:null,wildStops:[]};
const coords=[];
for(let y=4400;y<=6800;y+=80)for(let x=13600;x<=14800;x+=80)if(woodlandGround(d,x,y))coords.push({x,y});
const cell=coords.find(p=>coords.filter(q=>Math.floor(q.x/800)===Math.floor(p.x/800)&&Math.floor(q.y/800)===Math.floor(p.y/800)&&Math.hypot(q.x-p.x,q.y-p.y)<250).length>3);
const points=coords.filter(q=>Math.floor(q.x/800)===Math.floor(cell.x/800)&&Math.floor(q.y/800)===Math.floor(cell.y/800)&&Math.hypot(q.x-cell.x,q.y-cell.y)<250).slice(0,9);
function train(){
 const nativeCollision=new Map();
 for(const [i,{x,y}] of points.entries()){
  const key=Math.floor(x/256)+':'+Math.floor(y/256);
  if(!nativeCollision.has(key))nativeCollision.set(key,[]);
  nativeCollision.get(key).push({id:i,kind:'tree',x,y,rootY:y,_biome:'forest'});
 }
 return {design:d,nativeCollision};
}
test('dark strength zero during day and fades to full night; outside surfaces excluded',()=>{
 assert.equal(forestNightStrength(0),0);assert.equal(forestNightStrength(.5),0);assert.ok(forestNightStrength(.8)>0&&forestNightStrength(.8)<1);assert.equal(forestNightStrength(1),1);
 assert.ok(woodlandGround(d,cell.x,cell.y));assert.ok(!woodlandGround(d,3300,7800));assert.ok(!woodlandGround(d,8200,4300));
 assert.ok(!forestNightActive({design:{...d,activeRoom:'shadow'}}));assert.ok(!forestNightActive({...train(),finalGame:{neighborhood:true}}));assert.ok(forestNightActive(train()));
});
test('forest wisps follow real nearby tree routes; daylight and depleted trunks do not render',()=>{
 const t=train(),cx=Math.floor(cell.x/800),cy=Math.floor(cell.y/800),routes=forestWispRoutes(t,cx,cy);
 assert.equal(routes.length,1);const route=routes[0];assert.ok(route.stops.length>=2&&route.stops.length<=3);
 for(const stop of route.stops){assert.ok(stop.p.source);assert.equal(stop.p.x,stop.p.source.x);assert.equal(stop.p.y,stop.p.source.rootY);}
 const at1=wispAt(route,-route.offset),stop=route.stops[1],at2=wispAt(route,stop.start-route.offset);
 assert.ok(Math.hypot(at1.x-at2.x,at1.y-at2.y)>35);
 const bounds={left:cx*800,top:cy*800,right:(cx+1)*800,bottom:(cy+1)*800},subjects=[];
 assert.equal(prepareForestNightWisps(t,bounds,0,0,subjects),0);assert.equal(subjects.length,0);
 assert.ok(prepareForestNightWisps(t,bounds,0,1,subjects)>0);
 const current=subjects[0].wisp.route;subjects.length=0;prepareForestNightWisps(t,bounds,1,1,subjects);
 assert.equal(subjects[0].wisp.route,current,'same loaded tree route across animation frames');
 const before=wispAt(current,1.05),host=current.stops.find(st=>st.p.source).p.source;host.falling=1;
 subjects.length=0;assert.ok(prepareForestNightWisps(t,bounds,1.05,1,subjects)>0);const shifted=subjects[0].wisp.route,after=wispAt(shifted,1.05);
 assert.equal(shifted.id,current.id);assert.equal(shifted.phase,current.phase);assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.01);assert.ok(shifted.stops.every(st=>!st.p.source.falling));assert.ok(shifted.transfer);
 let prev=after;for(let i=1;i<=120;i++){const time=1.05+i/30;subjects.length=0;prepareForestNightWisps(t,bounds,time,1,subjects);const head=wispAt(subjects[0].wisp.route,time);assert.ok(Math.hypot(head.x-prev.x,head.y-prev.y)<9);prev=head;}
 for(const members of t.nativeCollision.values())for(const tree of members)tree.depleted=true;
 subjects.length=0;assert.ok(prepareForestNightWisps(t,bounds,6,1,subjects)>0);const idle=subjects[0].wisp.route;assert.equal(idle.id,current.id);assert.ok(idle.idle&&idle.stops.length===0);subjects.length=0;prepareForestNightWisps(t,bounds,7,1,subjects);assert.equal(subjects[0].wisp.route,idle);
 assert.equal(graveFlights([{id:'g1',x:3,y:5,kind:'gravestone'},{id:'g2',x:80,y:80,kind:'gravestone'}]).length,1,'graveyard flight system unchanged');
});
test('howls are deliberately sparse and gated by location, night and mixer-active flag',()=>{
 const t=train(),g={trainTest:t,seed:42,sky:{elapsed:310}},p={id:1,...cell,hp:100};
 assert.ok(forestHowlListener(g,p));assert.ok(!forestHowlListener(g,{...p,swimming:true}));assert.ok(!forestHowlListener(g,{...p,wildLandsRoom:'caverns'}));
 const s={},calls=[];
 for(let n=0;n<=100;n+=.1){const result=nextForestHowl(s,g,[p],n,true);if(result){calls.push(n);assert.ok(Math.hypot(result.x-p.x,result.y-p.y)>=219)}}
 assert.ok(calls.length>=2&&calls.length<=5);assert.ok(calls[0]>=9&&calls[0]<=16);assert.ok(calls.slice(1).every((n,i)=>n-calls[i]>=22&&n-calls[i]<=39));
 g.sky.elapsed=100;assert.equal(nextForestHowl(s,g,[p],120,true),null);assert.equal(s.next,null);
 g.sky.elapsed=310;assert.equal(nextForestHowl(s,g,[p],121,false),null);assert.equal(s.next,null);
 assert.equal(CUES.forestWolfHowl.bus,'ambience');assert.equal(CUES.forestWolfHowl.polyphony,1);assert.equal(SOUND_FILES.has(CUES.forestWolfHowl.files[0]),true);
});
