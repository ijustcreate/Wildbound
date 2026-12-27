import test from 'node:test';
import assert from 'node:assert/strict';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {brinebellBuildings} from '../src/brinebell-layout.mjs';
import {sketchBiome,wildLandsTrailDistance} from '../src/wild-lands-geography.mjs';
import {railwayTreeClear} from '../src/railway-tree-clearance.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';

test('WL-96 west stand keeps individual trunk clearance and uses edited collision positions',async()=>{
 const {nativeWildProps}=await import('../src/wild-native-biomes.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),route=buildTrainRoute(design);
 function grove(liveEditNativePlacements){
  const t={design,route,streamDisabled:true,prepareWorkerRegions:true,liveEditNativePlacements};
  const trees=nativeWildProps(t,{left:1499,right:2219,top:1033,bottom:1465}).filter(p=>p.kind==='tree');
  const moved=trees.filter(p=>p.id.startsWith('wild-native:surface:jungle:temple:1:0:jungle:')&&p.artSourceX!=null);
  for(const p of moved){
   const key=Math.floor(p.x/256)+':'+Math.floor(p.rootY/256);
   assert.ok(t.nativeCollision.get(key)?.includes(p),p.id);
  }
  return {trees,moved};
 }
 const {trees,moved}=grove();
 assert.equal(moved.length,30);
 assert.ok(new Set(moved.map(p=>p.x)).size>=25);
 for(const p of moved)for(const q of trees)if(p!==q)
  assert.ok(Math.hypot(p.x-q.x,p.rootY-q.rootY)>=55,p.id+' next to '+q.id);
 const p=moved.find(o=>o.artSourceX===1696&&o.artSourceY===1344);
 const result=grove({[p.id]:{x:1610,y:p.y}}).moved.find(o=>o.id===p.id);
 assert.equal(result.x,1610);
 assert.equal(result.artSourceX,1696);
});

test('WL-66 dune approach blends over multiple sleepers before the elevated span',async()=>{
 const {duneDeckCover}=await import('../src/train-track-art.mjs');
 const {buildTrainRoute,nearestTrainTrack,sampleTrainRoute,railElevation,railwayWater}=await import('../src/train-track.mjs');
 const {NORTH_RAIL_ROUTE}=await import('../src/northern-rail-layout.mjs');
 const d=wildLandsDesign(),route=buildTrainRoute(d,NORTH_RAIL_ROUTE);
 const {s}=nearestTrainTrack(route,9839,-1044);
 let previous=1,partial=0;
 for(let at=Math.floor(s/16)*16-160;at<s+160;at+=16){
  const q=sampleTrainRoute(route,at),z=railElevation(d,q);
  assert.equal(railwayWater(d,q.x,q.y),false);
  const cover=z>2?1:duneDeckCover(d,q,z);
  assert.ok(previous>=cover&&previous-cover<.25);
  if(cover>0&&cover<1)partial++;
  previous=cover;
 }
 assert.ok(partial>=6);
 assert.equal(previous,0);
});

test('Brinebell west lamp and plantings clear the bend',()=>{
 const houses=brinebellBuildings(wildLandsDesign());
 const lamp=houses.flatMap(h=>h.furniture).find(f=>f.id==='brinebell-tide-lamp-10');
 assert.ok(lamp.x>15000);
 assert.ok(!houses.flatMap(h=>h.trees).some(p=>Math.hypot(p.x-14998,p.y+4786)<38));
});
test('Bayou trail runs down the deck and out onto the south bank',()=>{
 for(let y=3100;y<=3600;y+=25)assert.ok(wildLandsTrailDistance(12960,y)<6);
 assert.ok(wildLandsTrailDistance(13120,3500)>85);
});
test('Water at a beach tree root and homestead bank stays clear',()=>{
 const design=wildLandsDesign();
 assert.equal(wildLandsSurfaceAt(design,12630,660),'shallow');
 assert.equal(railwayTreeClear({design},{id:'homestead:tree:1',kind:'tree',x:8748,y:7592,rootY:7638}),false);
});
test('Snow stops below the west cabin instead of leaking down the valley',()=>{
 assert.equal(sketchBiome(7200,5180),'ice');
 for(let y=5376;y<=5936;y+=16)for(let x=7080;x<=7300;x+=16)
   assert.notEqual(sketchBiome(x,y),'ice');
});
test('The two east maze approaches share a continuous route',()=>{
 for(let x=8960;x<=9760;x+=8){
   let best=Infinity;
   for(let y=4740;y<=4900;y+=8)best=Math.min(best,wildLandsTrailDistance(x,y));
   assert.ok(best<6,'missing trail at '+x);
 }
});
test('Camp and south dunes blend across both sides of the sand boundary',async()=>{
 const {northDesertGroundTone}=await import('../src/wildbound-north-desert-art.mjs');
 for(const [x,y] of [[7160,668],[8928,868]]){
  const tones=[-1,1].map(offset=>northDesertGroundTone(x,y+offset));
  for(const tone of tones)assert.match(tone,/^#[0-9a-f]{6}$/i);
  for(const i of [1,3,5]){
   const [a,b]=tones.map(tone=>parseInt(tone.slice(i,i+2),16));
   assert.ok(Math.abs(a-b)<16);
  }
 }
});
test('Stone circle path paints woodland pixels even with a Tideglass tile center',async()=>{
 const {paintWildTerrainTransition,wildTrailCover}=await import('../src/wild-terrain-transitions.mjs');
 const drawn=new Set(),ctx={globalAlpha:1,fillRect(x,y,w,h){if(w===4&&h===4)drawn.add(x+','+y);}};
 for(let x=16192;x<=16288;x+=32)for(let y=4512;y<=4576;y+=32)
  paintWildTerrainTransition(ctx,x,y,0,0,1,()=>'forest');
 let samples=0;
 for(let x=16192;x<16320;x+=4)for(let y=4512;y<4608;y+=4){
  if(wildTrailCover(x+2,y+2)<1)continue;
  assert.ok(drawn.has(x+','+y));
  samples++;
 }
 assert.ok(samples>25);
});
test('Castle approach mixes dirt and stone on both sides of the former seam',async()=>{
 const {greyhavenGroundSample}=await import('../src/wild-castle-terrain.mjs');
 for(const x of [16958,16990,17022]){
  const y=2030+Math.round((x-16840)*88/185);
  const samples=new Set();
  for(let offset=-24;offset<=24;offset+=4)samples.add(Boolean(greyhavenGroundSample(x,y+offset,300,Math.abs(offset))));
  assert.equal(samples.size,2);
 }
});
test('South beach road weathers into sand before the rail crossing',async()=>{
 const {drawCastleBeachEdge}=await import('../src/wild-sand-art.mjs');
 const tones=new Map(),ctx={fillRect(x,y){if(x===3080)tones.set(y,this.fillStyle);}};
 for(let y=-2528;y<=-2368;y+=32)drawCastleBeachEdge(ctx,3072,y,0,0,1);
 assert.equal(tones.get(-2512),'#94876c');
 assert.notEqual(tones.get(-2400),'#94876c');
 assert.ok(new Set(tones.values()).size>=5);
});
test('South bluff campsite has unobstructed seating and tent sightlines',async()=>{
 const {meadowAllowed}=await import('../src/pixel-meadow.mjs');
 const trainTest={design:wildLandsDesign()};
 for(const x of [3859,3922])assert.equal(meadowAllowed({trainTest},x,-2968),false);
 assert.equal(railwayTreeClear(trainTest,{kind:'tree',x:3918,y:-3060,rootY:-3012,size:144}),false);
});
test('Brinebell east bridge has a dry unobstructed lane to the marsh door',async()=>{
 const {BRINEBELL_ROADS:roads,BRINEBELL_SITES,brinebellBlocked}=await import('../src/brinebell-layout.mjs');
 const design=wildLandsDesign(),house=BRINEBELL_SITES.find(s=>s.key==='marsh');
 const route=[...roads[2].filter(p=>p.x>17680),...roads.at(-1)];
 assert.ok(Math.hypot(route.at(-1).x-house.x,route.at(-1).y-house.y)<10);
 for(let i=1;i<route.length;i++)for(let j=1;j<=12;j++){
  const a=route[i-1],b=route[i],x=a.x+(b.x-a.x)*j/12,y=a.y+(b.y-a.y)*j/12;
  assert.ok(y>-4660);
  assert.equal(wildLandsSurfaceAt(design,x,y),'grass');
  assert.equal(brinebellBlocked(design,x,y,10),false);
 }
});
test('Lower fountain apron joins the Brinebell loop continuously',async()=>{
 const {BRINEBELL:b,brinebellRoadAt}=await import('../src/brinebell-layout.mjs');
 for(let i=0;i<=90;i++){
  const a=i*Math.PI/90;
  assert.ok(brinebellRoadAt(b.x+119*Math.cos(a),b.y+106*Math.sin(a)),String(i));
 }
});
test('Brinebell north lane reaches the orchard canopy',async()=>{
 const {brinebellRoadAt,surveyPoint}=await import('../src/brinebell-layout.mjs');
 for(const [u,v] of [[330,56],[343,66],[347,82],[349,109]]){
  const {x,y}=surveyPoint(u,v);
  assert.ok(brinebellRoadAt(x,y));
 }
});
test('Greyhaven path reaches the tower apron without running through the vault',async()=>{
 const {tideglassPathDistance,TIDEGLASS_VAULT}=await import('../src/tideglass-layout.mjs');
 for(let y=1690;y<=1790;y+=5)assert.ok(tideglassPathDistance(17030,y)<12);
 assert.ok(tideglassPathDistance(TIDEGLASS_VAULT.x,TIDEGLASS_VAULT.y)>60);
});
test('West Beach inlet curves through a dry inner bank and wet outer shelf',async()=>{
 const {sketchSurfaceAt,sketchSurface}=await import('../src/wild-lands-geography.mjs');
 for(const surface of [sketchSurfaceAt,sketchSurface]){
  assert.equal(surface(864,5472),'grass');
  assert.equal(surface(786,5472),'shallow');
  assert.equal(surface(786,5270),'grass');
  assert.equal(surface(786,5770),'grass');
 }
});
test('The Brinebell south lane meets the bridge and the brook reaches the arch',async()=>{
 const {surveyPoint,brinebellSurface,brinebellRoadAt}=await import('../src/brinebell-layout.mjs');
 for(const [u,v] of [[834,161],[830,156],[825,150],[820,143]]){
  const p=surveyPoint(u,v);
  assert.ok(brinebellRoadAt(p.x,p.y));
  assert.equal(brinebellSurface(p.x,p.y),'grass');
 }
 for(const v of [132,146]){
  const p=surveyPoint(865,v);
  assert.equal(brinebellSurface(p.x,p.y)==='grass',v===132);
 }
});
test('Castle crossing panels cover both walks but leave sleepers visible between',async()=>{
 const {crossingPanelsAt}=await import('../src/train-track-art.mjs');
 assert.ok(crossingPanelsAt(3730,-4843));
 assert.ok(crossingPanelsAt(3645,-4660));
 assert.ok(!crossingPanelsAt(3680,-4770));
 assert.ok(crossingPanelsAt(8870,7792));
});
test('Campus stores path finishes at the middle of the front wall',async()=>{
 const {HOGWARTS_CAMPUS_WALKS,HOGWARTS_WINGS,hogwartsExteriorBlocked}=await import('../src/wild-north-geography.mjs');
 const store=HOGWARTS_WINGS.find(w=>w.kind==='stores');
 const points=HOGWARTS_CAMPUS_WALKS[2].points;
 const [x,y]=points.at(-1);
 assert.ok(Math.abs(x-store.x-store.w/2)<=1);
 assert.equal(y,store.y+store.d);
 for(const [a,b] of points.slice(3,-1))assert.equal(hogwartsExteriorBlocked(3380+a,-5250+b,10),false);
});
test('Castle bend follows the road within tiles at the train crossing',async()=>{
 const {drawCastleBeachEdge}=await import('../src/wild-sand-art.mjs');
 const {northernRoad}=await import('../src/wild-north-geography.mjs');
 let mixed=0;
 for(let x=3584;x<3808;x+=32){
  const colors=new Set();
  const pen={fillRect(px,py,w){if(w!==4)return;
   const road=this.fillStyle==='#94876c';
   assert.equal(road,northernRoad(px+2,py+2));
   colors.add(road);
  }};
  drawCastleBeachEdge(pen,x,-4576,0,0,1);
  if(colors.size===2)mixed++;
 }
 assert.ok(mixed>=2);
});
test('Northern woodland stays clear of the detached sand strip',async()=>{
 const {northDesertGroundTone}=await import('../src/wildbound-north-desert-art.mjs');
 assert.equal(northDesertGroundTone(5729,792),null);
});
test('Frostmere rail bend follows the estate boundary without stray ice',async()=>{
 const {nativeWildBiome}=await import('../src/wild-native-biomes.mjs');
 const {wildLandsGround}=await import('../src/wild-lands-world.mjs');
 const d=wildLandsDesign();
 for(let x=7176;x<=7640;x+=16)for(let y=4040;y<=4280;y+=16){
  const kind=wildLandsGround(d,x,y);
  if(kind==='forest'||kind==='ice')assert.equal(nativeWildBiome(d,x,y),kind);
 }
});
test('Portal Island gangway tiles keep sand under the shallow water mask',async()=>{
 const {sketchBeachMargin,sketchSurfaceAt}=await import('../src/wild-lands-geography.mjs');
 for(const [x,y] of [[14704,8208],[14832,8240]]){
  assert.equal(sketchSurfaceAt(x,y),'shallow');
  assert.equal(sketchBeachMargin(x,y),380);
 }
});
test('Outer cemetery ironwork leaves the north flagstone walk clear',async()=>{
 const {drawCemeteryFence}=await import('../src/wild-lands-art.mjs');
 let rails=0;
 drawCemeteryFence({fillRect(x,y,w,h){
  if(y<4900||y>5070)return;
  assert.ok(x+w<=2368||x>=2432);
  if(x>2180&&x<2350)rails++;
 }},{left:2100,top:4900,right:2620,bottom:5200},{});
 assert.ok(rails>0);
});
test('Hollow approach skirts the cave wall and turns into the threshold',async()=>{
 const {MOUNTAIN_CAVE_TRAIL:trail,HOLLOW_GATE:g,mountainLand}=await import('../src/wild-mountain-layout.mjs');
 const [x,y]=trail.at(-1);
 assert.equal(x,g.x);
 assert.ok(y>=g.y+30&&y<=g.y+50);
 for(let i=3;i<trail.length;i++){
  const [ax,ay]=trail[i-1],[bx,by]=trail[i];
  for(let j=0;j<=20;j++){
   const px=ax+(bx-ax)*j/20,py=ay+(by-ay)*j/20;
   assert.ok(mountainLand(px,py));
   if(px>=g.x-135&&px<g.x-80)assert.ok(py>g.y+40);
  }
 }
});
test('West channel bank rounds into a dry spit with an open strait',async()=>{
 const {sketchSurfaceAt,sketchSurface}=await import('../src/wild-lands-geography.mjs');
 const edge=[];
 for(let x=15120;x<=15210;x+=10){
  let y=3070;
  while(y<3200&&sketchSurfaceAt(x,y)!=='grass')y++;
  edge.push(y);
 }
 assert.ok(edge[0]>edge[5]&&edge[5]<edge.at(-1));
 assert.ok(edge.slice(1).every((v,i)=>Math.abs(v-edge[i])<=12));
 for(const sample of [sketchSurfaceAt,sketchSurface]){
  assert.equal(sample(15170,3120),'grass');
  assert.notEqual(sample(15250,3120),'grass');
 }
});
test('Northwest turret walk meets the staff wall on the ground plan',async()=>{
 const {HOGWARTS_APPROACH:origin,hogwartsCampusPoint,hogwartsCampusWalkAt}=await import('../src/wild-north-geography.mjs');
 for(const [u,v] of [[251,492],[294,461],[317,457],[342,457]]){
  const [x,y]=hogwartsCampusPoint(u,v);
  assert.ok(hogwartsCampusWalkAt(origin.x+x,origin.y+y));
 }
 assert.equal(hogwartsCampusWalkAt(2552,-5828),false);
});
test('Southwest rail crossing follows the gravel contour within a tile',async()=>{
 const {drawCastleBeachEdge}=await import('../src/wild-sand-art.mjs');
 const {northernRoad}=await import('../src/wild-north-geography.mjs');
 let mixed=0;
 for(let y=-3616;y<-3424;y+=32)for(let x=3104;x<3360;x+=32){
  const colors=new Set();
  drawCastleBeachEdge({fillRect(px,py,w){
   if(w!==2)return;
   const road=this.fillStyle==='#94876c';
   assert.equal(road,northernRoad(px+1,py+1));
   colors.add(road);
  }},x,y,0,0,1);
  if(colors.size===2)mixed++;
 }
 assert.ok(mixed>8);
});
test('Brinebell garden no longer has a blind paved spur off the main lane',async()=>{
 const {surveyPoint,brinebellRoadAt}=await import('../src/brinebell-layout.mjs');
 for(const [u,v,road] of [[567,151,true],[562,98,false],[556,75,false]]){
  const {x,y}=surveyPoint(u,v);
  assert.equal(brinebellRoadAt(x,y),road);
 }
});
test('Westhaven and Southbank retain walkable decking over natural water',async()=>{
 const {nativeWaterRuns}=await import('../src/wild-lands-art.mjs');
 const {meadowAllowed}=await import('../src/pixel-meadow.mjs');
 const d=wildLandsDesign();
 for(const [x,y] of [[6760,-3730],[13550,230],[13550,280]]){
  assert.equal(wildLandsSurfaceAt(d,x,y),'grass');
  const {wet}=nativeWaterRuns(d,Math.floor(x/32)*32,Math.floor(y/32)*32);
  assert.ok(wet.some(([u,v,w,h])=>x>=u&&x<u+w&&y>=v&&y<v+h));
  assert.equal(meadowAllowed({trainTest:{design:d}},x,y,0,true),false);
 }
});
test('North bay turns gradually through the sea boundary',async()=>{
 const {TWILIGHT_EDGE:edge}=await import('../src/wildbound-twilight-edge.mjs');
 const bay=edge.filter(([x,y])=>x>5600&&x<7200&&y<-7400);
 assert.ok(bay.length>3);
 const slopes=bay.slice(1).map(([x,y],i)=>Math.atan2(y-bay[i][1],x-bay[i][0]));
 for(let i=1;i<slopes.length;i++)assert.ok(Math.abs(slopes[i]-slopes[i-1])<.12);
});
test('Lighthouse paving stays on dry ground outside the plinth to the door',async()=>{
 const {LIGHTHOUSE_APPROACH,LIGHTHOUSE_STEPS,lighthouseShoreRadius,twilightLighthouseSurface,blockedLighthouseExterior}=await import('../src/wildbound-twilight-lighthouse.mjs');
 const {TWILIGHT_LIGHTHOUSE:g}=await import('../src/wildbound-twilight-edge.mjs');
 const trail=[[250,-68],[132,-68],...LIGHTHOUSE_APPROACH,[0,48]];
 trail.push(...LIGHTHOUSE_STEPS.slice(1));
 const [lastX,lastY]=trail.at(-1);
 // The last tread spans y-1 through y+3. Its seaward lip reaches sand.
 assert.ok(lighthouseShoreRadius(lastX,lastY+3)>.9);
 for(let i=1;i<trail.length;i++)for(let j=0;j<=30;j++){
  const x=g.x+trail[i-1][0]+(trail[i][0]-trail[i-1][0])*j/30;
  const y=g.y+trail[i-1][1]+(trail[i][1]-trail[i-1][1])*j/30;
  assert.equal(twilightLighthouseSurface(x,y),'grass');
  assert.equal(blockedLighthouseExterior(x,y,10),false);
 }
});
test('Bayou corner turns into the strait without a submerged foam shelf',async()=>{
 const {sketchSurfaceAt,sketchSurface,sketchUniformSurfaceTile}=await import('../src/wild-lands-geography.mjs');
 for(const sample of [sketchSurfaceAt,sketchSurface]){
  assert.equal(sample(14940,800),'grass');
  assert.notEqual(sample(15060,800),'grass');
  for(let y=784;y<=1104;y+=32)for(let x=15312;x<=15504;x+=32){
   assert.equal(sample(x,y),'water');
   const uniform=sketchUniformSurfaceTile(x-16,y-16);
   if(uniform)assert.equal(uniform,sample(x,y));
  }
 }
});
test('West Greyhaven narrows retain marine water across the old mainland edge',async()=>{
 const {wildOceanAt}=await import('../src/wild-water-art.mjs');
 const d=wildLandsDesign();
 let samples=0;
 for(let y=3550;y<=3840;y+=10)for(let x=15290;x<15460;x+=5){
  if(wildLandsSurfaceAt(d,x,y)==='grass')continue;
  assert.equal(wildOceanAt(x,y),true);
  samples++;
 }
 assert.ok(samples>150);
});

test('Rainwheel stair stays clear of native crowns while retaining flanking trees',async()=>{
 const {nativeWildProps}=await import('../src/wild-native-biomes.mjs');
 const {isRailwayTree}=await import('../src/railway-tree-clearance.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),streamDisabled:true,prepareWorkerRegions:true};
 const trees=nativeWildProps(t,{left:2900,right:3600,top:2950,bottom:3480}).filter(isRailwayTree);
 assert.ok(trees.length);
 assert.ok(!trees.some(o=>Math.abs(o.x-3300)<110 && (o.rootY??o.y)>3220 && (o.rootY??o.y)<3420));
});
test('Silkfall entrance and eastern landmark paths meet their destinations',async()=>{
 const {tideglassPathDistance,TIDEGLASS_SIGNALS}=await import('../src/tideglass-layout.mjs');
 for(const [x,y] of [[13617,4237],[13680,4215],[13720,4190],[13744,4140],[13744,4100]])
  assert.ok(wildLandsTrailDistance(x,y)<12);
 for(let x=16280;x<=16360;x+=5)assert.ok(tideglassPathDistance(x,4567)<24);
 const stack=TIDEGLASS_SIGNALS.find(s=>s.id==='stack');
 assert.equal(tideglassPathDistance(stack.x,stack.y),0);
});

test('Lighthouse generator repair, keeper and ladders retain their interaction points',async()=>{
 const {lighthousePrompt,interactLighthouse}=await import('../src/wildbound-twilight-lighthouse.mjs');
 const {TWILIGHT_LIGHTHOUSE:{x,y}}=await import('../src/wildbound-twilight-edge.mjs');
 const design={wildLands:true,activeRoom:'twilight-lighthouse-machine'};
 const game={trainTest:{design}},player={hp:100,x:x-30,y:y+10,inventory:[{type:'web_silk',qty:3},{type:'golem_core',qty:1}]};
 assert.match(lighthousePrompt(game,player),/LIGHT BEACON FIRST/);
 assert.ok(interactLighthouse(game,player));
 assert.equal(game.trainTest.twilightLighthouse.powered,false);
 game.trainTest.twilightLighthouse.lit=true;
 assert.ok(lighthousePrompt(game,player).includes('3 WEB SILK + 1 GOLEM CORE'));
 assert.ok(interactLighthouse(game,player));
 assert.equal(game.trainTest.twilightLighthouse.powered,true);
 assert.equal(player.inventory.length,0);
 assert.equal(lighthousePrompt(game,player),'INSPECT THE GENERATOR');
 assert.equal(lighthousePrompt(game,{hp:100,x,y:y+41}),'LEAVE THE LIGHTHOUSE');
 assert.match(lighthousePrompt(game,{hp:100,x:x+57,y:y-35}),/CLIMB TO THE KEEPER/);
 design.activeRoom='twilight-lighthouse-keeper';
 for(const [dx,dy,label] of [[-58,33,/DOWN TO THE MACHINE/],[57,-35,/CLIMB TO THE LANTERN/],[-17,6,/TALK TO THE LIGHTHOUSE KEEPER/]]){
  assert.match(lighthousePrompt(game,{hp:100,x:x+dx,y:y+dy}),label);
 }
});

test('North Brinebell trees leave the tide line and garden trunks clear',async()=>{
 const {harborWoodland}=await import('../src/brinebell-ground-art.mjs');
 const {northernCoastMargin}=await import('../src/wild-north-geography.mjs');
 const trees=harborWoodland({left:16770,right:17490,top:-5322,bottom:-4890}).filter(p=>p.x>=16700&&p.x<17560);
 const garden=brinebellBuildings(wildLandsDesign()).flatMap(h=>h.trees).filter(p=>p.kind==='tree');
 assert.ok(trees.length>=4);
 for(const p of trees){
  assert.ok(northernCoastMargin(p.x,p.rootY)>=30);
  for(const q of trees.concat(garden))if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.rootY-q.rootY)>=92);
 }
});
test('West portal sea stack clears palm crown and keeps its collision index',async()=>{
 const {nativeWildProps}=await import('../src/wild-native-biomes.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),streamDisabled:true,prepareWorkerRegions:true};
 const props=nativeWildProps(t,{left:7500,right:8220,top:-6913,bottom:-6481});
 const rock=props.find(p=>p.id.endsWith('4:-5:coast:27')),palm=props.find(p=>p.id.endsWith('4:-5:coast:11'));
 assert.ok(palm.rootY-rock.rootY>palm.size+30);
 assert.ok(t.nativeCollision.get(Math.floor(rock.x/256)+':'+Math.floor(rock.rootY/256))?.includes(rock));
});
test('Tidal arch and both collision feet stay on the dry bank with an open passage',async()=>{
 const {nativeWildProps}=await import('../src/wild-native-biomes.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const {footprintHit}=await import('../src/world.mjs');
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),streamDisabled:true,prepareWorkerRegions:true};
 const props=nativeWildProps(t,{left:12200,top:200,right:12900,bottom:680});
 const arch=props.find(p=>p.kind==='beach_arch'),feet=props.filter(p=>p.kind==='beach_foundation');
 assert.equal(feet.length,2);
 assert.equal((feet[0].x+feet[1].x)/2,arch.x);
 for(const f of feet){
  assert.equal(Math.abs(f.x-arch.x),77);
  assert.equal(f.rootY,arch.rootY-9);
  assert.ok(footprintHit(f,null,f.x,f.rootY-5,8));
  assert.ok(!footprintHit(f,null,arch.x,arch.rootY,8));
  for(const dx of [-37,0,37])for(const dy of [-16,0,16])
   assert.equal(wildLandsSurfaceAt(design,f.x+dx,f.rootY+dy),'grass');
 }
});

test('the beacon garden lane connects the bridge, door and seat on clear ground',async()=>{
 const {brinebellBlocked,brinebellRoadAt,brinebellSurface,surveyPoint}=await import('../src/brinebell-layout.mjs');
 const d=wildLandsDesign();
 for(const route of [[[816,434],[815,454],[821,461],[832,462],[854,462],[871,464]],[[854,457],[854,462]]]){
  for(let i=1;i<route.length;i++){
   const [u,v]=route[i-1],[a,b]=route[i];
   for(let j=0;j<=20;j++){
    const {x,y}=surveyPoint(u+(a-u)*j/20,v+(b-v)*j/20);
    assert.equal(brinebellSurface(x,y),'grass');
    assert.ok(brinebellRoadAt(x,y));
    assert.equal(brinebellBlocked(d,x,y,8),false);
   }
  }
 }
});

test('the ferry deck clears its pier and skiff and carries riders on a round trip',async()=>{
 const {BRINEBELL_DOCKS}=await import('../src/brinebell-layout.mjs');
 const {deckPosition}=await import('../src/brinebell-schooner.mjs');
 const {brinebellBoats,startBrinebellVoyage,tickBrinebellBoats}=await import('../src/brinebell-boats.mjs');
 const port=BRINEBELL_DOCKS[0],p={x:port.x,y:port.y,id:1,hp:5};
 const g={players:[p],trainTest:{design:wildLandsDesign(),brinebell:{boats:[],actors:[]},time:0}};
 const ferry=brinebellBoats(g)[0];
 const stern=deckPosition(ferry,-60),bow=deckPosition(ferry,60);
 assert.ok(stern.x>port.x+72 && bow.x-stern.x>134);
 assert.ok(deckPosition(ferry,62).x<port.seaX+138-60);
 assert.equal(deckPosition({...ferry,ferry:false},60).x,ferry.x+60);
 for(const id of ['islebell','brinebell']){
  assert.ok(startBrinebellVoyage(g,p,id));
  tickBrinebellBoats(g,.1);
  assert.deepEqual({x:p.x,y:p.y},deckPosition(ferry,5,-11));
  tickBrinebellBoats(g,200);
  assert.equal(ferry.dock,id);
  assert.equal(p.brinebellBoat,undefined);
 }
});

test('WL-76 station roofline follows the snow boundary and leaves the village lane clear',async()=>{
 const {nativeWildBiome}=await import('../src/wild-native-biomes.mjs');
 const {wildLandsGround}=await import('../src/wild-lands-world.mjs');
 const {meadowAllowed}=await import('../src/pixel-meadow.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),g={trainTest:{design,route:buildTrainRoute(design)}};
 for(let x=8016;x<=8368;x+=32)for(let y=3856;y<=4016;y+=32)
  assert.equal(nativeWildBiome(design,x,y),wildLandsGround(design,x,y));
 assert.ok(meadowAllowed(g,8160,3920));
 assert.equal(meadowAllowed(g,8160,4170),false);
});

test('Last bayou tread remains visible as the raised deck leaves the camera',async()=>{
 const {drawWildLandsCrossings}=await import('../src/wild-lands-art.mjs');
 const draws=[];
 drawWildLandsCrossings({fillRect(...args){draws.push(args)}},{wildLands:true},
  {left:12910,right:13010,top:3604,bottom:3680});
 assert.ok(draws.some(([x,y,w,h])=>x<12960&&x+w>12960&&y+h>3604));
});
test('Southern boardwalk and bayou steps stay clear of native ground cover',async()=>{
 const {nativeWildProps}=await import('../src/wild-native-biomes.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),streamDisabled:true,prepareWorkerRegions:true};
 for(const [x,y,half] of [[8870,7905,75],[12960,3500,55]]){
  const cover=nativeWildProps(t,{left:x-250,right:x+250,top:y-160,bottom:y+160})
   .filter(p=>['tall_grass','bush','forest_understory'].includes(p.kind)&&Math.abs(p.x-x)<250&&Math.abs(p.rootY-y)<90);
  assert.ok(cover.length);
  for(const p of cover)assert.ok(Math.abs(p.x-x)>=half+p.size*.45,p.id);
 }
});
test('Cattails clear the swamp rail even when the other service is active',async()=>{
 const {riverBankVegetation}=await import('../src/wild-river-vegetation.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),route=buildTrainRoute(design,'wild-loop'),other=buildTrainRoute(design,'north-island-service');
 const area={left:10980,right:11100,top:1550,bottom:1950};
 const plants=riverBankVegetation(design,area,{route,otherRoutes:[other]});
 assert.ok(plants.some(p=>p.kind==='cattail'));
 assert.ok(!plants.some(p=>p.kind==='cattail'&&p.x===11039&&p.y===1842));
 assert.deepEqual(plants,riverBankVegetation(design,area,{route:other,otherRoutes:[route]}));
});
test('WL-136 grass meets the fine sand contour on both sides of the west rail bend',async()=>{
 const {meadowAllowed}=await import('../src/pixel-meadow.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),g={trainTest:{design,route:buildTrainRoute(design)}};
 for(const [x,y] of [[2050,770],[2070,786],[2330,818],[2360,834]]){
  assert.equal(meadowAllowed(g,x,y),false);
  assert.equal(meadowAllowed(g,x,y+8),true);
 }
});
test('WL-67 the meadow tapers before the western dune tile boundary',async()=>{
 const {meadowAllowed}=await import('../src/pixel-meadow.mjs');
 const {buildTrainRoute}=await import('../src/train-track.mjs');
 const design=wildLandsDesign(),g={trainTest:{design,route:buildTrainRoute(design)}};
 for(const y of [270,310,340,390]){
  assert.ok(meadowAllowed(g,8140,y));
  assert.equal(meadowAllowed(g,8250,y),false);
 }
 assert.equal(meadowAllowed(g,8210,270),false);
 assert.equal(meadowAllowed(g,8210,390),true);
});
