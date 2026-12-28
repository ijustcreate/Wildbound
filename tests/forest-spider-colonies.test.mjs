import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWildWebs} from '../src/wild-biome-spawns.mjs';
import {forestColonyTopology,FOREST_COLONY_RULES,webTouches,webPathDistance,webReach,forestColonyMember} from '../src/spider-colony-webs.mjs';
import {webSlow} from '../src/expansion.mjs';
import {steerAroundCreatureWeb} from '../src/creature-web-avoidance.mjs';
import {drawGroundWeb,colonySilkPoint} from '../src/spider-web-art.mjs';
import {drawTreeWeb} from '../src/spider-tree-web-art.mjs';
import {withExpeditionLayer,enableExpeditionLayers} from '../src/expedition-player-layers.mjs';

const roam=(id,x,y)=>({id,kind:'spider',wildSpawnKey:'surface:forest:night-spider:'+id,wildSpawnBiome:'forest',nocturnalForestSpider:true,homeX:x,homeY:y,x,y,group:'other-pack:'+id,hp:50});
const brood=(id,x,y,biome='forest',kind='spider')=>({id,kind,group:'brood:'+id,nestX:x,nestY:y,wildSpawnKey:'brood:'+id,wildSpawnBiome:biome,homeX:x,homeY:y,x,y,hp:50});
const fixture=(foes,twilight=false)=>({enemies:foes,webs:[],players:[],time:0,trainTest:{time:0,design:{wildLands:true},activeTwilightReality:twilight,wildBiomeSpawns:{}}});
const links=g=>g.webs.filter(w=>w.wildColonyLink);
const homes=g=>g.webs.filter(w=>!w.wildColonyLink);
const sync=(g,at)=>{g.trainTest.time=at;g.time=at;syncWildWebs(g)};

test('two nearby roaming forest spiders connect across the actual open gap, grow slightly and keep independent homes',()=>{
 const a=roam(1,100,400),b=roam(2,390,400),g=fixture([a,b]);sync(g,0);
 assert.equal(homes(g).length,2);assert.equal(links(g).length,1);const link=links(g)[0],home=homes(g)[0];
 assert.equal(home.x,100);assert.equal(home.y,400);assert.equal(home.colonySize,2);assert.ok(home.radius>114&&home.radius<130);
 const midpoint={x:245,y:400,kind:'human'};assert.ok(!homes(g).some(w=>Math.hypot(midpoint.x-w.x,midpoint.y-w.y)<w.radius));assert.ok(webSlow(g,midpoint),'silk physically bridges an otherwise empty gap');
 assert.equal(webSlow(g,{...midpoint,y:400+webReach(link)+12}),false,'bounding circle is not a fake collision disk');
 assert.equal(webSlow(g,{...midpoint,kind:'spider'}),false);assert.equal(webSlow(g,{...midpoint,flying:true}),false);
 assert.equal(webPathDistance(link,245,300,245,500),0);
 a.x+=550;b.x-=200;sync(g,3);assert.equal(homes(g)[0],home);assert.equal(links(g)[0],link);assert.equal(home.x,100);
 assert.ok(home.radius>=120&&home.radius<123);
});
test('eligibility is explicit: nearby jungle, tarantula, cavern, authored sentry and unrelated groups do not connect',()=>{
 const g=fixture([roam(1,100,100),brood(2,205,100,'jungle'),brood(3,255,115,'forest','tarantula'),
  {id:4,kind:'spider',wildSpawnKey:'silkfall-sentry-1',wildSpawnBiome:'forest',homeX:195,homeY:90,x:195,y:90,hp:70}]);
 sync(g,0);assert.equal(links(g).length,0);assert.equal(homes(g).filter(w=>w.wildForestColony).length,1);assert.equal(homes(g).find(w=>w.group==='brood:2').radius,145);
 assert.equal(forestColonyMember(roam(1,0,0),'caverns'),false);
 g.enemies.push(brood(9,285,110));sync(g,1);assert.equal(links(g).length,1);assert.equal(homes(g).find(w=>w.group==='brood:3').radius,145);
});
test('deterministic nearby communities are bounded, Twilight admits larger colonies and stronger growth without changing spawn count',()=>{
 const nodes=Array.from({length:16},(_,i)=>({group:'n:'+String(i).padStart(2,'0'),x:i*70,y:100,radius:114,colonyBaseRadius:114,wildForestColony:true}));
 const normal=forestColonyTopology(nodes),dark=forestColonyTopology(nodes,true);
 assert.deepEqual(forestColonyTopology([...nodes].reverse()).links,normal.links);
 assert.ok(Math.max(...normal.counts.values())<=FOREST_COLONY_RULES.ordinary.members);
 assert.ok(Math.max(...dark.counts.values())>Math.max(...normal.counts.values()));
 assert.ok(Math.max(...dark.counts.values())<=FOREST_COLONY_RULES.twilight.members);
 const dense=Array.from({length:260},(_,i)=>({...nodes[0],group:'dense:'+String(i).padStart(3,'0'),x:(i%22)*12,y:Math.floor(i/22)*12}));
 for(const twilight of [false,true]){
  const t=forestColonyTopology(dense,twilight),rules=twilight?FOREST_COLONY_RULES.twilight:FOREST_COLONY_RULES.ordinary;
  assert.ok(t.links.length<=rules.links);assert.ok(t.counts.size<=128);assert.ok(Math.max(...t.counts.values())<=rules.members);
 }
 const foes=Array.from({length:9},(_,i)=>roam(i+1,100+i*76,400)),g=fixture(foes,true);
 sync(g,0);sync(g,10);assert.equal(g.enemies.length,9);assert.ok(links(g).length>=7);
 assert.ok(homes(g).every(w=>w.radius<=220));assert.ok(Math.max(...homes(g).map(w=>w.radius))>145);
});
test('defeat dissolves the connection with existing silk; hibernation drops it and surviving groups gently shrink',()=>{
 const a=roam(1,100,400),b=roam(2,390,400),g=fixture([a,b]);
 sync(g,0);sync(g,4);const old=links(g)[0],home=homes(g)[0];
 b.hp=0;sync(g,5);assert.equal(old.clearStartedAt,5);assert.equal(webSlow(g,{x:245,y:400}),false);
 sync(g,9);assert.equal(old.clearProgress,.5);sync(g,13);assert.equal(links(g).length,0);
 assert.ok(Math.abs(home.radius-114)<.1);
 b.hp=40;sync(g,14);assert.equal(links(g).length,1);
 g.enemies=[a];sync(g,15);assert.equal(links(g).length,0);
 g.enemies=[a,b];sync(g,16);assert.equal(links(g).length,1);
 g.trainTest.design.activeRoom='caverns';g.enemies=[];sync(g,17);assert.equal(links(g).length,0);
});
test('expedition realm switching preserves separate derived forest links without serializing them into actor-layer save state',()=>{
 const a=roam(1,100,400),b=roam(2,390,400),g=fixture([a,b]);sync(g,0);const ordinary=links(g)[0];
 const p={id:1,hp:100,wildLandsRoom:null,twilightReality:false};g.players=[p];enableExpeditionLayers(g);
 withExpeditionLayer(g,null,()=>{
  assert.equal(g.webs.filter(w=>w.wildForestColony||w.wildColonyLink).length,0);
  g.enemies=[roam(3,1100,400),roam(4,1410,400)];sync(g,1);
  assert.equal(links(g).length,1);assert.equal(links(g)[0].colonyRealm,'twilight:surface');assert.notEqual(links(g)[0].group,ordinary.group);
 },true);
 assert.equal(links(g)[0],ordinary);assert.equal(links(g)[0].colonyRealm,'surface');assert.equal(webSlow(g,{x:1255,y:400}),false);
 assert.ok(Object.values(g.trainTest.expeditionRoomActors).every(layer=>!('webs'in layer)),'forest web cache is not embedded in save state');
});
test('creature lookahead chooses a tangent to physical link while flying and cleared connections are non-solid',()=>{
 const g=fixture([roam(1,100,400),roam(2,390,400)]);sync(g,0);const w=links(g)[0];
 const visitor={id:22,kind:'wolf',hp:200,x:245,y:400-webReach(w)-14};
 assert.ok(steerAroundCreatureWeb(g,visitor,0,2,8),'ordinary AI notices new connecting silk');
 assert.equal(steerAroundCreatureWeb(g,{...visitor,kind:'spider'},0,2,8),null);
 assert.equal(steerAroundCreatureWeb(g,{...visitor,flying:true},0,2,8),null);
 const away={...visitor,y:400-webReach(w)-100};assert.equal(steerAroundCreatureWeb(g,away,0,-2,8),null);
 w.clearStartedAt=0;assert.equal(steerAroundCreatureWeb(g,visitor,0,2,8),null);
});
function recordingContext(){
 const calls=[],stack=[],c={globalAlpha:1,fillStyle:'',save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},translate(){},fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger));calls.push([this.fillStyle,this.globalAlpha,x,y,w,h]);}};
 return {calls,c};
}
test('native link has dense continuous stitched geometry; Twilight alone adds animated strand glints to silk and trees',()=>{
 const g=fixture([roam(1,100,400),roam(2,390,400)]);sync(g,0);const link=links(g)[0],nest=homes(g)[0];
 const frame=(w,t,twilight)=>{const {calls,c}=recordingContext();drawGroundWeb(c,w,t,{trainTest:{activeTwilightReality:twilight}});return calls;};
 const a=frame(link,0,false),b=frame(link,0,true),other=frame(link,1,true);
 assert.ok(a.length>400);assert.ok(a.length<7000);
 assert.ok(b.length>a.length);assert.notDeepEqual(other,b);
 assert.ok(!a.some(v=>v[0]==='#b5dcff'||v[0]==='#8bc5fb'));assert.ok(b.some(v=>v[0]==='#b5dcff'||v[0]==='#8bc5fb'));
 for(const t of [.1,.3,.5,.7,.9]){const p=colonySilkPoint(link,t,0);assert.ok(webTouches(link,p.x,p.y));}
 assert.ok(frame(nest,0,true).length>frame(nest,0,false).length);
 assert.notDeepEqual(frame(nest,0,true),frame(nest,1,true));
 const tree={kind:'tree',x:100,y:400,rootY:400,size:100,webbed:true};
 const paintTree=twilight=>{const {calls,c}=recordingContext();drawTreeWeb(c,tree,1,{trainTest:{activeTwilightReality:twilight}});return calls;};
 assert.ok(paintTree(true).some(v=>v[0]==='#aad9ff'));assert.ok(!paintTree(false).some(v=>v[0]==='#aad9ff'));
});
