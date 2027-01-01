import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {paintActorAO,paintAmbientContact} from './ambient-occlusion.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {withPlayerPoseCache} from './player-motion.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {assembleOllivanders,drawOllivandersSubject} from './diagon-wand-shop.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {
 ALLEY,ALLEY_PATHS,NOCTURNE_STREETS,ALLEY_SHOPS,ALLEY_CLOSED_FRONTAGES,OLLIVANDERS_PASSAGE,NOCTURNE_CONNECTOR,
 alleyGate,alleyPrompt,alleyShopGround,holdingWand,insideNocturne,
} from './diagon-alley.mjs';
import {drawPortal} from './portal-art.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {drawExpeditionCompanion,expeditionCompanionSubjects} from './expedition-companion-art.mjs';
import {assembleAlleyShop} from './diagon-shop-scenes.mjs';
import {drawAlleyPaving,drawNocturnePaving,streetLamp,drawAlleyFountain,paintAlleyHeadstone,drawClosedFrontageGround,drawClosedFrontage,
 DIAGON_STREET_LAMPS,NOCTURNE_WALL_CANDLES,drawNocturneWallCandles} from './diagon-alley-street-art.mjs';
import {drawNocturneRearGround,queueNocturneGraves,drawNightglassRearDoor,NIGHTGLASS_REAR_DOOR} from './diagon-nocturne-rear.mjs';
import {drawAlleyStreetLighting,drawAlleyDust,drawAlleyReflectedLight,drawNocturneStreetFog} from './diagon-street-lighting.mjs';
import {drawAlleyBuildingSunShade} from './diagon-roof-lighting.mjs';
import {GARDEN_STREET_CURB_OPENING,drawGardenStreetJunction,queueAlleyWayfinding,drawNocturneRatHoles,drawOllivandersPassage,drawNocturneThreshold,queueNocturneConnectorWall} from './diagon-wayfinding.mjs';
import {queueNocturneWallNotices} from './nocturne-wall-notices.mjs';
import {DIAGON_PORTAL_COLOR,paintDiagonBrickWing,queueDiagonEntryPlaza} from './diagon-entry-plaza.mjs';
import {inGardenPond} from './diagon-garden-ward.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {activePatronuses} from './patronus.mjs';
import {drawSwimmer,drawBreath} from './swim-render.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {queueAlleyStreetProps} from './diagon-alley-props.mjs';
import {queueAlleyRoofLife} from './diagon-roof-life.mjs';
import {shape} from './diagon-shop-brush.mjs';
import {alleyResidentsFor,alleySpeaker,drawAlleyResidentActivity} from './diagon-residents.mjs';
import {speechMouth} from './dialogue-mouth.mjs';
import {drawDiagonVisitingCreature} from './diagon-visiting-creature-art.mjs';
import {paintDiagonVisitorForm} from './diagon-visitor-render.mjs';
import {drawDiagonFootprints} from './diagon-footprints.mjs';
import {drawMageGardenGround,queueMageGarden,insideMageGarden} from './diagon-mage-garden.mjs';
import {queueNocturneSpiderStall} from './nocturne-spider-merchant.mjs';
import {nocturneDuelLootHint,queueNocturneDarkWizards} from './nocturne-dark-wizard-art.mjs';
import {NOCTURNE_EDGE_FRONTAGES} from './nocturne-edge-frontages.mjs';
import {queueAlleyGardenProps} from './diagon-garden-props.mjs';
import {queueDiagonCritters} from './diagon-critter-art.mjs';
import {nocturneCatFor,NOCTURNE_RAT_HOLES} from './diagon-garden-cats.mjs';
import {queueNocturneWallCat} from './diagon-wall-cat.mjs';
import {diagonCritterPrompt} from './diagon-critters.mjs';
import {activeGardenBench,gardenBenchActor} from './diagon-garden-benches.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {prepareDiagonGardenApproach} from './diagon-alley-assets.mjs';
import {drawAlleyPerimeter} from './alley-perimeter-art.mjs';
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const mainPaving={...ALLEY,right:8900};
const nocturnePaving=[...NOCTURNE_STREETS,...ALLEY_SHOPS.filter(s=>s.district==='nocturne').map(alleyShopGround)];
const shopCurbOpenings=side=>ALLEY_SHOPS.filter(shop=>!shop.district&&!shop.frontEntrance&&(shop.x<8000)===(side==='west'))
 .map(shop=>[shop.y-24,shop.y+28]);
const curbOpenings={west:[...shopCurbOpenings('west'),GARDEN_STREET_CURB_OPENING,
 [OLLIVANDERS_PASSAGE.y+3,OLLIVANDERS_PASSAGE.y+OLLIVANDERS_PASSAGE.h-3]],
 east:[...shopCurbOpenings('east'),[NOCTURNE_CONNECTOR.y+2,NOCTURNE_CONNECTOR.y+NOCTURNE_CONNECTOR.h-2]]};
function text(c,t,x,y,size=14,color='#eee0b4'){c.font=`${size}px Georgia`;c.textAlign='center';c.fillStyle=color;c.fillText(t,x,y);c.textAlign='start';}
export function drawAlleyGate(c,g,visible){const a=alleyGate(g);if(!a||visible&&!visible(a,148))return;const t=g.trainTest,open=t.alleyOpened,progress=open?Math.min(1,(t.time-t.alleyOpenedAt)/.65):0;
 c.save();c.translate(Math.round(a.x),Math.round(a.y));
 paintDiagonBrickWing(c,-141,9,55,45);paintDiagonBrickWing(c,86,9,55,45);
 shape(c,'#33423966',[[-92,-3],[-72,-18],[78,-15],[102,-3],[98,18],[72,29],[-81,24],[-96,13]]);
 const brick=(x,y,w,k)=>{
  rect(c,x,y,w,10,'#402e32');
  rect(c,x+1,y+1,w-2,8,['#884638','#a5573d','#964a38','#733e37','#a46145'][k%5]);
  rect(c,x+2,y+1,w-5,1,'#d18b60');rect(c,x+2,y+8,w-3,1,'#562f2c');
  rect(c,x+2+(k*7%(w-5)),y+4,2,2,'#63312d70');
 };
 const f=Math.max(0,progress);
 for(let row=0;row<4;row++)for(let i=-4;i<=4;i++){
  const x=i*15+(row%2)*6-7,y=4+row*6;
  rect(c,x,y,14,6,'#4a4341');rect(c,x,y,13,4,(i+row)%3?'#847366':'#746659');
 }
 rect(c,-84,-97,170,102,'#231d29');
 for(let i=0;i<6;i++){
  const w=12+i*6;
  rect(c,-w,-30+i*6,w*2,5,['#49403d','#665445','#846749','#ac875b','#bd9763','#daa86d'][i]);
  for(let j=-w+7;j<w;j+=13)rect(c,j,-30+i*6,1,5,'#533b34');
 }
 for(let row=0;row<10;row++){
  const y=-96+row*10;
  for(const s of [-1,1])for(let j=0;j<5;j++){
   const w=j===0&&row%2?9:17,u=j*17-(row%2&&j?8:0);
   const k=Math.floor((row*11+j*3)+(s+1)*4);
   const q=Math.min(1,Math.max(0,(f-.029*(Math.abs(row-5)+j))/.72));
   const d=q*q*(3-2*q)*[0,0,12,28,40,47,48,48,48,48][row];
   const v=u+d*(1-u/85),width=Math.max(5,Math.round(w*(1-d/85)));
   c.save();c.translate(Math.round(s*(v+width/2)),y+5);
   c.rotate(s*Math.sin(q*Math.PI)*.75);brick(-width/2,-5,width,k);
   if(j===0&&row===5&&f<1)rect(c,-width/2+2,-2,width-4,3,'#edb24d');c.restore();
  }
 }
 for(const s of [-1,1]){
  const x=s<0?-59:80;
  for(let i=0;i<8;i++){
   const y=-91+i*12;
   rect(c,x-10,y,20,12,'#41393a');rect(c,x-9,y,18,10,'#776b61');rect(c,x-9,y,17,2,'#b9a38a');
   rect(c,x+5,y+2,4,8,'#5a504d');
  }
  rect(c,x-13,-99,26,8,'#383438');rect(c,x-12,-98,24,4,'#98836b');
  rect(c,x-6,-64,12,19,'#24242c');rect(c,x-4,-61,8,12,'#d88236');rect(c,x-2,-60,4,9,'#ffe997');
  const light=c.createRadialGradient(x,-56,1,x,-56,31);
  light.addColorStop(0,'#ffc45e69');light.addColorStop(1,'#ff933000');
  c.fillStyle=light;c.fillRect(x-32,-88,64,64);
  rect(c,x-8,-66,16,3,'#392f31');rect(c,x-4,-69,8,3,'#b08c53');
  for(let i=0;i<15;i++)rect(c,x+s*(6+i%5*3),-91+(i*13)%27,5,4,i%2?'#44553a':'#617144');
 }
 for(let i=-5;i<=5;i++){
  const y=-104+Math.abs(i);
  rect(c,i*14-7,y,14,8,'#41312d');rect(c,i*14-7,y,13,5,'#96816c');rect(c,i*14-7,y,13,1,'#d5ba8b');
 }
 if(f>0&&f<1)for(let i=0;i<24;i++){
  const a=i*2.4+t.time*2;rect(c,Math.cos(a)*65*f,-46+Math.sin(a)*49*f,2,3,'#ffe29c');
 }
 c.restore();
 if(progress>.7)drawPortal(c,{x:a.x,y:a.y-12,color:DIAGON_PORTAL_COLOR,forestTravel:true},t.time,'DIAGON ALLEY');
 if(!open&&g.players.some(p=>holdingWand(p)&&Math.hypot(p.x-a.x,p.y-a.y)<180)){for(let i=0;i<6;i++){const f=(t.time*.6+i/6)%1;rect(c,a.x-50+i*18,a.y-20-f*50,2,2,'#f1d48c');}}
 text(c,open?'Diagon Alley':'An ordinary brick wall?',a.x,a.y+54,11);
}
import {drawWorkshop} from './alley-workshops.mjs';
const alleyFrontages=[...ALLEY_CLOSED_FRONTAGES,...NOCTURNE_EDGE_FRONTAGES];

export function drawDiagonAlley(renderer,g,w,h,party=g.players.filter(p=>!p.room)){const c=renderer.ctx,t=g.trainTest,cam=renderer.camera;
 const staffed=!inTwilightReality(g);
 const halfWidth=w/(2*cam.zoom),halfHeight=h/(2*cam.zoom);
 const bounds={left:cam.x-halfWidth,right:cam.x+halfWidth,top:cam.y-halfHeight,bottom:cam.y+halfHeight};
 const visible=(x,y,padX,padY)=>Math.abs(x-cam.x)<halfWidth+padX&&Math.abs(y-cam.y)<halfHeight+padY;
 if(g.players.some(p=>p.x<8200&&p.y<4470))prepareDiagonGardenApproach();
 const shops=ALLEY_SHOPS.filter(s=>visible(s.x,s.y,250,350));
 drawAlleyPerimeter(c,bounds,visible,ALLEY_PATHS);
 c.save();c.beginPath();
 for(const area of ALLEY_PATHS)c.rect(area.x,area.y,area.w,area.h);
 c.clip();
 rect(c,bounds.left,bounds.top,w/cam.zoom+2,h/cam.zoom+2,'#535456');
 drawAlleyPaving(c,mainPaving,bounds,curbOpenings);
 c.restore();
 drawNocturnePaving(c,nocturnePaving,bounds);
 drawNocturneThreshold(c,visible);
 drawNocturneRearGround(c,g,visible);
 drawNocturneRatHoles(c,NOCTURNE_RAT_HOLES,visible);
 drawMageGardenGround(c,g,visible,renderer.animator);
 drawGardenStreetJunction(c,visible);
 if(visible(8000,4040,90,80))paintAlleyHeadstone(c,8000,4082);
 const objects=[];let lighting;const shadeBuilding=building=>drawAlleyBuildingSunShade(c,lighting?.roofFrame,building);
 queueMageGarden(c,g,visible,objects);
 queueAlleyGardenProps(c,g.time,visible,objects);
 queueDiagonCritters(c,g,visible,objects);
 const alleyCat=nocturneCatFor(g);
 if(alleyCat&&visible(alleyCat.x,alleyCat.y,35,48))objects.push({depth:alleyCat.y,player:alleyCat,size:36});
 if(visible(8000,4163,90,115))objects.push({depth:4183,paint:()=>drawAlleyFountain(c,g.time,t.wishingStar)});
 queueAlleyStreetProps(c,g.time,visible,objects);
 queueNocturneSpiderStall(c,g,visible,objects,staffed);
 for(const companion of expeditionCompanionSubjects(g,actor=>visible(actor.x,actor.y,80,100))){
  objects.push({depth:companion.depth,companion});
 }
 if(staffed)queueNocturneDarkWizards(c,g,visible,objects,renderer.animator,bounds);
 queueNocturneGraves(c,g,visible,objects);
 queueAlleyWayfinding(c,visible,objects);
 queueNocturneConnectorWall(c,visible,objects);
 queueNocturneWallNotices(c,visible,objects,g.time*1000);
 queueNocturneWallCat(c,g.time,visible,objects,g);
 queueDiagonEntryPlaza(c,visible,objects);
 for(const frontage of alleyFrontages){
  if(!visible(frontage.x,frontage.y,frontage.halfWidth+23,frontage.halfDepth+80))continue;
  if(drawWorkshop(c,frontage,party,objects))continue;
  drawClosedFrontageGround(c,frontage);
  if(g.liveEditView?.shadows!==false)paintAmbientContact(c,{x:frontage.x,y:frontage.y+frontage.halfDepth,rx:frontage.halfWidth+7,ry:12,box:true,material:'stone',opacity:.72});
  objects.push({depth:frontage.y+frontage.halfDepth,paint:()=>{drawClosedFrontage(c,frontage);shadeBuilding(frontage);}});
 }
 for(const s of shops){
  if(s.id==='ollivanders')assembleOllivanders(c,s,g,objects,staffed,shadeBuilding);
  else assembleAlleyShop(c,s,g,objects,renderer.animator,staffed,shadeBuilding);
 }
 queueAlleyRoofLife(c,g,visible,objects,shops,renderer.animator,staffed);
 drawOllivandersPassage(c,OLLIVANDERS_PASSAGE,visible);
 drawDiagonFootprints(c,g,visible);
 renderer.drawWorldLoot(g,w,h);
 if(visible(NIGHTGLASS_REAR_DOOR.x,NIGHTGLASS_REAR_DOOR.y,38,70))
  objects.push({depth:NIGHTGLASS_REAR_DOOR.y+NIGHTGLASS_REAR_DOOR.halfSpan,paint:()=>drawNightglassRearDoor(c,!!t.nocturneCemetery?.door)});
 for(const {x,y,district} of DIAGON_STREET_LAMPS)
  if(visible(x,y,34,73))objects.push({depth:y,paint:()=>streetLamp(c,x,y,district,g.time)});
 for(const candle of NOCTURNE_WALL_CANDLES)
  if(visible(candle.x,candle.y,24,52))objects.push({depth:candle.y+4,paint:()=>drawNocturneWallCandles(c,candle,g.time)});
 const residents=staffed?alleyResidentsFor(g):[];
 const speaker=staffed&&alleySpeaker(g,visible,party,residents);
 const actors=staffed?[...party,...residents]:party;
 for(const p of actors)if(visible(p.x,p.y,80,100)){
  const pose=gardenBenchActor(g,p);
  const player=p===speaker?.actor?{...pose,speechMouth:speechMouth(speaker.line,speaker.elapsed)}:pose;
  objects.push({depth:p.y,partyMember:party.includes(p),player});
 }
 for(const a of renderedEnemyActors(g))if(a.allyOwner!=null&&a.hp>0&&!a.room&&!a.controlledBy&&visible(a.x,a.y,80,100))
  objects.push({depth:a.y,player:a,size:43});
 for(const a of g.ghosts||[])if((a.pet||a.ritualKill)&&a.owner!=null&&a.hp>0&&!a.room&&!a.controlledBy&&visible(a.x,a.y,80,100))
  objects.push({depth:a.y,player:a,size:38,spectral:true});
 if(staffed)for(const e of renderedEnemyActors(g))if(e.borginReflection&&(e.hp>0||(e.deathTimer||0)<1.7)&&visible(e.x,e.y,64,85)){
  objects.push({depth:e.y,player:e,size:PLAYER_RENDER_SIZE});
 }
 for(const a of activePatronuses(g))if(visible(a.x,a.y,80,100))objects.push({depth:a.y,player:a,size:43});
 lighting=drawAlleyStreetLighting(c,renderer,g,bounds,visible,{
  lamps:DIAGON_STREET_LAMPS,candles:NOCTURNE_WALL_CANDLES,
  shops:ALLEY_SHOPS,facades:alleyFrontages,nocturnePaths:nocturnePaving,actors,paths:ALLEY_PATHS,
 });
 const priorLight=renderer.animator.lighting;
 renderer.animator.lighting=lighting;
 try{
 withPlayerPoseCache(()=>{
 for(const a of objects.sort((a,b)=>a.depth-b.depth)){
  if(a.companion){drawExpeditionCompanion(c,a.companion,g.time,PLAYER_RENDER_SIZE);continue;}
  if(a.paint)a.paint();
  if(a.shopAsset)drawOllivandersSubject(c,a);
  if(a.player?.visitorCreature){
   drawDiagonVisitingCreature(c,a.player,g.time);
   continue;
  }
  if(a.player){
   const size=a.size||PLAYER_RENDER_SIZE;
   const paint=(p,scale=size)=>{
    if(!a.spectral)return renderer.animator.draw(c,p,g.time,scale);
    c.save();c.globalAlpha*=.78;c.filter='sepia(.6) hue-rotate(155deg) saturate(1.7)';
    try{return renderer.animator.draw(c,p,g.time,scale);}finally{c.restore();}
   };
   if(inGardenPond(a.player))drawSwimmer(c,a.player,g.time,paint);
   else {
    if(a.partyMember&&g.liveEditView?.shadows!==false)renderer.animator.drawPlayerShadow(c,a.player,g.time,size);
    else if(g.liveEditView?.shadows!==false&&!a.spectral)paintActorAO(c,a.player,size,{},'stone');
    const conversation=a.player.residentId==='hermione'?g.players.find(p=>p.ui?.alleyResident===a.player.id)?.ui:undefined;
    paintDiagonVisitorForm(c,a.player,g.time,size,paint,false,conversation,g.time,renderer.animator);
   }
   drawActorGameplayFx(c,g,a.player,size,'front');
  }
 }
 });
 }finally{renderer.animator.lighting=priorLight;}
 renderer.drawCombatEffects(g);
 drawAlleyReflectedLight(c,renderer,lighting,visible);
 drawNocturneStreetFog(c,g,bounds,nocturnePaving);
 drawAlleyDust(c,g.time,bounds,{paths:ALLEY_PATHS,insideNocturne,zoom:cam.zoom});
 for(const p of g.players)if(inGardenPond(p)&&visible(p.x,p.y,30,34))drawBreath(c,p);
 if(staffed)drawAlleyResidentActivity(c,g,visible,bounds,party,speaker);
 drawStoragePortals(c,g,d=>visible(d.x,d.y,70,70));
 drawPortal(c,{...ALLEY.entry,color:DIAGON_PORTAL_COLOR,forestTravel:true},g.time,'RETURN');text(c,'Return to Jungle Ruins station',8000,5725,12);
 c.restore();
 drawTwilightWorld(renderer,g,w,h);
 applyCinematicWorldBlur(renderer,g,w,h,party);
 const nearWorkshop=g.players.some(p=>shops.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<188));
 if(!nearWorkshop&&!g.players.some(p=>insideMageGarden(p.x,p.y))){
  const nocturne=g.players.some(p=>insideNocturne(p.x,p.y));
  rect(c,16,16,244,46,nocturne?'#252337e8':'#152b2ce8');c.font='17px Georgia';c.fillStyle='#edddb2';c.fillText(nocturne?'Nocturne Alley':'Diagon Alley',27,36);
  c.font='10px system-ui';c.fillText(staffed?'Walk into a shop · Interact to browse':'Return through the golden arch',27,51);
 }
 const speakers=[];
 for(const actor of party){
  const p=g.players.find(q=>q.id===actor.id);
  if(!p)continue;
  const seated=activeGardenBench(g,p),loot=seated?'':nocturneDuelLootHint(g,p);
  const prompt=loot?'':alleyPrompt(g,p),critter=seated?'':diagonCritterPrompt(g,p);
 const label=loot||(critter?actionInputLabel(g,p,'attack')+' · '+critter:
   prompt.startsWith('WALK THROUGH THE ')?prompt:prompt?actionInputLabel(g,p,'interact')+' · '+prompt:'');
  if(label)speakers.push({player:actor,prompt:label});
 }
 drawInteractionPrompts(c,renderer,w,h,speakers);
 if(t.noticeUntil>t.time){c.font='13px system-ui';c.fillStyle='#f1e4bf';c.fillText(t.notice,22,h-55);}drawPortalFlash(c,g,w,h);
}
