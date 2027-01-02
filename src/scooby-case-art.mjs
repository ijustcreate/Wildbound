import {paintActorAO,paintAmbientContact} from './ambient-occlusion.mjs';
import {dressCircuit,circuitMotion,circuitSite} from './case-circuit-art.mjs';
import {museumBackdrop,museumSite,museumProp} from './museum-rooms-art.mjs';
import {drawMuseumPlan} from './museum-blueprint.mjs';
import {museumSites,planOpen} from './museum-rescue.mjs';
import {discoveryEffects,witnessBadge} from './case-discovery-art.mjs';
import {confirmed,witnesses} from './case-discoveries.mjs';
import {drawCastleRunner} from './wild-castle-interior-art.mjs';
import {drawWovenRug} from './hogwarts-divination-art.mjs';
import {drawMuseumArch} from './museum-gallery-art.mjs';
import {glow} from './case-pixels.mjs';
import {paintInteriorMaterial} from './interior-materials.mjs';
import {caseProp,dressRoom,evidence,roomMotion} from './case-scenery.mjs';
import {costumedActor} from './case-characters.mjs';
import {caseCatchProgress,scoobyCaseStage} from './scooby-tunnel-cases.mjs';
import {drawCatch} from './case-capture.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {drawMinimapPlayer} from './minimap-player.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawExpeditionCompanion,expeditionCompanionSubjects} from './expedition-companion-art.mjs';
import {drawCastlePrompts,drawRailwayRoomNotice} from './wild-castle-scene.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawTwilightMinimapFrame,twilightMapColors} from './twilight-minimap-style.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {scoobyCase,scoobyCaseBlocked} from './scooby-case-layout.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import museumArmor from '../assets/pixel-recipes/museum-armor-display.pixel.json' with {type:'json'};

const pigments={
 museum:{outside:'#171923',dark:'#241f28',wall:'#4d4545',wallShadow:'#332e36',wallLight:'#ae9073',floor:['#6c6261','#79706b','#86786e','#615858'],mortar:'#50494c',entry:'#4e424b',trim:'#aa8d5d',ink:'#282229',contact:'#211b2570',map:'#9b8978',mapLane:'#b4926d',panel:'#221f2c'},
 harbor:{outside:'#173139',dark:'#182b30',wall:'#5b4740',wallShadow:'#302b2c',wallLight:'#b58c61',floor:['#82674d','#8e7356','#937659','#715845'],mortar:'#48392f',entry:'#394749',trim:'#98a28b',ink:'#252b2b',contact:'#13292b85',map:'#8e765b',mapLane:'#bd986e',panel:'#142b32'},
 keep:{outside:'#191a2a',dark:'#222338',wall:'#555465',wallShadow:'#353646',wallLight:'#95909f',floor:['#585868','#646173','#6e6a7b','#4d4c5f'],mortar:'#393849',entry:'#544b67',trim:'#8e819c',ink:'#242334',contact:'#201c2d80',map:'#837f98',mapLane:'#a2889d',panel:'#221d33'},
};
const detailHash=(x,y)=>{let n=Math.imul(x+77,374761393)^Math.imul(y+3,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;};
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function poly(c,color,points){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
const groundCache=new Map();
const museumArmorRecipe=compilePixelRecipe(museumArmor);

function isFloor(room,x,y){return room.walk.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h);}

// Draw wall runs from the union of the walkable rectangles. Connecting corridors
// share their edge, so the art never paints a wall across an open passage.
function wallRuns(room){
 const xs=[...new Set(room.walk.flatMap(f=>[f.x,f.x+f.w]))].sort((a,b)=>a-b);
 const ys=[...new Set(room.walk.flatMap(f=>[f.y,f.y+f.h]))].sort((a,b)=>a-b);
 const north=[],south=[],sides=[];
 for(const y of ys)for(let i=1;i<xs.length;i++){
  const x=(xs[i-1]+xs[i])/2,below=isFloor(room,x,y+1),above=isFloor(room,x,y-1);
  if(below!==above)(below?north:south).push({x:xs[i-1],y,length:xs[i]-xs[i-1]});
 }
 for(const x of xs)for(let i=1;i<ys.length;i++){
  const y=(ys[i-1]+ys[i])/2,right=isFloor(room,x+1,y),left=isFloor(room,x-1,y);
  if(right!==left)sides.push({x,y:ys[i-1],length:ys[i]-ys[i-1],right});
 }
 return {north,south,sides};
}

function sea(c,room,p){
 box(c,0,0,room.width,room.height,p.outside);
 for(let y=12;y<room.height;y+=11)for(let x=10;x<room.width;x+=17){
  const n=detailHash(x,y);
  if(n%4===0)box(c,x+n%10,y,9+n%24,2,n%3===0?'#315758':'#254449');
 }
 for(const f of room.walk){
  box(c,f.x-10,f.y-7,f.w+20,f.h+20,'#285459');
  box(c,f.x-5,f.y-4,f.w+10,f.h+14,'#142c31');
 }
}

function wallSurface(c,p,room){
 const {north,south,sides}=wallRuns(room),harbor=room.theme==='harbor';
 for(const {x,y,length} of north){
  if(harbor){
   box(c,x,y-9,length,9,'#3c3730');box(c,x,y-8,length,2,'#a2916f');
   for(let bx=x+6;bx<x+length-5;bx+=32){box(c,bx,y-16,4,14,'#322c28');box(c,bx+1,y-16,2,9,'#9c8267');}
   continue;
  }
  const h=y<135?64:41;
  box(c,x-2,y-h,length+4,h+2,p.wallShadow);
  paintInteriorMaterial(c,{x,y:y-h+4,w:length,h:h-6},'masonry',
   room.theme==='keep'?['#242336','#39394c','#48465e','#535069','#867891','#2b293d']:['#352831','#604548','#654c50','#6d5550','#a18169','#49343c']);
  box(c,x,y-h,length,3,p.wallLight);box(c,x,y-h+4,length,2,p.wallShadow);
  box(c,x,y-6,length,5,p.wallShadow);box(c,x,y-7,length,1,p.trim);
  for(let i=0;i<16;i++)box(c,x,y+i,length,1,'rgba(15,12,28,'+(.28-i*.017)+')');
 }
 for(const {x,y,length} of south){
  box(c,x,y,length,harbor?12:9,p.wallShadow);
  box(c,x,y,length,3,p.trim);
  for(let px=x+8;px<x+length-8;px+=26)box(c,px,y+4,2,harbor?13:4,p.wallLight+'82');
 }
 for(const {x,y,length,right} of sides){
  const at=x+(right?-5:0);
  box(c,at,y,5,length,p.wallShadow);box(c,at+1,y,2,length,p.trim+'a0');
  for(let py=y+8;py<y+length-4;py+=24)box(c,at,py,4,2,p.wallLight+'80');
 }
}

function floorDress(c,room,p){
 switch(room.theme){
 case 'museum': {
  drawCastleRunner(c,{x:368,y:146,w:128,h:284,kind:'crest'});
  break;
 }
 case 'harbor':
  for(let i=0;i<5;i++){
   const x=222+i*92;
   box(c,x,338,52,3,'#b48c5975');box(c,x,343,26,2,'#b48c594f');
   for(let k=0;k<3;k++)box(c,x+7+k*14,367,3,76,'#d3bb8464');
  }
  break;
 case 'keep':
  drawWovenRug(c,443,277,124,226,['#201933','#433054','#a27563','#f6c482']);
  break;
 }
}

function roomRaster(room,p){
 if(groundCache.has(room.layer??room.id))return groundCache.get(room.layer??room.id);
 const bitmap=document.createElement('canvas');bitmap.width=room.width;bitmap.height=room.height;
 const c=bitmap.getContext('2d');c.imageSmoothingEnabled=false;
 if(room.theme==='harbor')sea(c,room,p);
 else{
  box(c,0,0,room.width,room.height,p.outside);
  for(let y=10;y<room.height;y+=20)for(let x=8;x<room.width;x+=22){
   const n=detailHash(x,y);if(n%6===0)box(c,x+n%10,y,4+n%12,2,p.dark);
  }
 }
 for(const f of room.walk){
  const material=f.material==='dock'?'wood':f.material==='quay'?'masonry':'cement';
  paintInteriorMaterial(c,f,material,material==='masonry'?undefined:[p.mortar,...p.floor.slice(0,3),p.wallLight,p.floor[3]]);
  if(f.material==='entry')box(c,f.x+5,f.y+7,f.w-10,f.h-7,p.entry+'65');
 }
 if(!room.annex)floorDress(c,room,p);
 wallSurface(c,p,room);
 if(room.beat)dressCircuit(c,room);else dressRoom(c,room);
 groundCache.set(room.layer??room.id,bitmap);return bitmap;
}

function coil(c,variant){
 const hue=variant?'#82738b':'#b29767';
 for(let i=0;i<4;i++){
  const d=i*3;poly(c,i%2?hue:'#514542',[[-13+d,-2],[-9+d,-6],[10-d,-6],[14-d,-1],[11-d,5],[-10+d,5]]);
 }
 box(c,2,1,17,2,hue);box(c,17,-6,4,9,hue);
}

function plotProp(c,p,mark,time,state,animator,room){
 const {w,d,kind,variant}=mark;
 // Reveal scenery already has a painted base. Its footprint is collision only.
 if(kind==='backdrop')return;
 if(d){poly(c,p.contact,[[-w*.59,-4],[w*.55,-4],[w*.65,2],[w*.47,8],[-w*.5,8],[-w*.65,3]]);}
 if(caseProp(c,mark,state,time,animator,room))return;
 switch(kind){
 case 'armor':
  c.scale(mark.x>500?-2:2,2);
  drawPixelRecipe(c,museumArmorRecipe,0);
  break;
 case 'coil':coil(c,variant);break;
 case 'vase':
  poly(c,p.ink,[[-12,-7],[-10,-18],[-6,-24],[-7,-33],[7,-33],[6,-24],[10,-18],[12,-7],[6,0],[-7,0]]);
  poly(c,variant?'#7d6584':'#a46b63',[[-9,-7],[-8,-16],[-4,-23],[-5,-30],[5,-30],[4,-23],[8,-16],[9,-7],[5,-3],[-5,-3]]);
  box(c,-6,-16,12,2,'#caa181');box(c,-5,-12,9,2,'#b99480');break;
 case 'mooring':
  box(c,-6,-15,12,18,p.ink);box(c,-4,-15,4,16,p.wallLight);box(c,-8,-16,16,4,p.wallShadow);break;
 case 'net':
  c.save();c.globalAlpha=.68;
  for(let i=0;i<5;i++)poly(c,'#a9966f',[[-w/2+i*8,-9],[-w/2+i*8+2,-10],[-5+i*9,7],[-7+i*9,8]]);
  for(let j=0;j<4;j++)box(c,-w/2+5+j*4,-8+j*4,w-10-j*4,1,'#ceb88a');c.restore();break;
 }
}

function drawExit(c,room,p,time){
 const x=room.exit.x-room.origin.x,y=room.exit.y-room.origin.y;
 c.save();c.translate(x,y+5);drawMuseumArch(c,0,0);
 glow(c,0,-19,32,'#53ffcc67');
 for(let j=0;j<9;j++){
  const a=(j*11+Math.floor(time*11))%31;
  box(c,Math.round(15*Math.sin(j*42+a*.12)),-7-a,2,2,'#bafde9ad');
 }
 box(c,-23,-4,46,3,'#82d3b9');c.restore();
}

function harborAtmosphere(c,room,t){
 for(let i=0;i<17;i++){
  const x=(71*i+Math.floor(t*(i%2===0?9:5)))%room.width,y=54+(i*67)%470;
  if(isFloor(room,x+18,y))continue;
  box(c,x,y,14+i%4*6,2,'#82aba34d');box(c,x+11,y+4,22,1,'#698d8855');
 }
}

export function drawScoobyCaseMap(renderer,g,w,h){
 const room=scoobyCase(g.trainTest?.design.activeRoom);
 if(!room||renderer.splitChild)return false;
 const c=renderer.ctx,p=pigments[room.theme],mw=renderer.webPopupMap?Math.min(w*.8,(h-64)*room.width/room.height):Math.min(112,Math.round(w*.26)),scale=mw/room.width,mh=room.height*scale;
 const twilight=g.trainTest.activeTwilightReality===true,ink=twilightMapColors;
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17,below:23});
 const xAt=wx=>x+(wx-room.origin.x)*scale,yAt=wy=>y+(wy-room.origin.y)*scale;
 registerPlayMap(renderer,{x,y,w:mw,h:mh},{left:room.origin.x,top:room.origin.y,width:room.width,height:room.height},
  {room:room.layer??room.id,contains:(wx,wy)=>!scoobyCaseBlocked(room.layer??room.id,wx,wy)});
 c.save();box(c,x-3,y-16,mw+6,mh+19,twilight?ink.panel:p.panel);box(c,x-2,y-16,mw+4,1,twilight?ink.trim:p.trim);
 box(c,x,y,mw,mh,twilight?ink.void:p.dark);
 const floor=twilight?ink.floor:p.map,lane=twilight?ink.path:p.mapLane;
 for(const f of room.walk)box(c,x+f.x*scale,y+f.y*scale,f.w*scale,f.h*scale,f.material==='entry'?lane:floor);
 for(const f of room.props.filter(f=>f.d>0))box(c,x+(f.x-f.w/2)*scale,y+(f.y-f.d/2)*scale,f.w*scale,f.d*scale,twilight?ink.rock:p.wallShadow);
 if(!room.annex)drawMinimapTransitionIcon(c,xAt(room.exit.x),yAt(room.exit.y),'door',.82,twilight);
 const state=scoobyCaseStage(g);
 const marker=(at,color,r=2)=>{
  const x=Math.round(xAt(at.x)),y=Math.round(yAt(at.y));
  box(c,x-r-1,y-r-1,r*2+2,r*2+2,p.ink);box(c,x-r,y-r,r*2,r*2,color);
 };
 for(const at of Object.values(room.friends))marker(at,'#aff4e4',1);
 for(const at of museumSites(room,state))marker(at,at.to?'#ffce74':at.staff?'#aff4e4':at.pet?'#ffa69c':'#84ceff',at.to?2:1);
 if(!room.annex&&state?.stage==='search')for(const witness of witnesses(room,state,g.trainTest.time)){
  if(!confirmed(state,witness.clue))marker(witness,'#f6c472',2);
 }
 if(!room.annex&&['ready','reveal','chase'].includes(state?.stage))marker(room.trap,'#ffdf8b');
 if(state?.stage==='chase'){
  const boss=g.enemies.find(e=>e.scoobyCaseBoss===room.id);
  if(boss)marker(boss,'#ff6f72');
 }
 for(const player of [...g.players].reverse())if(!player.room)drawMinimapPlayer(c,xAt(player.x),yAt(player.y),player,.8);
 c.fillStyle=twilight?ink.title:'#eee0c6';c.font='600 8px system-ui';c.textAlign='center';c.fillText(room.title??room.name,x+mw/2,y-5,mw);c.restore();
 if(twilight)drawTwilightMinimapFrame(c,x-3,y-16,mw+6,mh+19,g.trainTest.time);
 return true;
}

export function drawScoobyCaseScene(renderer,g,w,h,bounds,party,actors,promptFor){
 const room=scoobyCase(g.trainTest.design.activeRoom),p=pigments[room.theme],c=renderer.ctx;
 const time=g.trainTest.time,state=scoobyCaseStage(g);
 c.save();c.translate(room.origin.x,room.origin.y);c.imageSmoothingEnabled=false;
 if(room.beat){
  c.drawImage(roomRaster(room,p),0,0);
  circuitMotion(c,room,state,time,renderer.animator);
 }else if(room.annex)museumBackdrop(c,room,state,time,renderer.animator,wallRuns(room));
 else{
 c.drawImage(roomRaster(room,p),0,0,room.width,room.height);
 if(room.theme==='harbor')harborAtmosphere(c,room,time);
 roomMotion(c,room,state,time);
 for(const clue of room.clues)evidence(c,clue,room,state,time);
 discoveryEffects(c,room,state,time,renderer.animator);
 }
 c.restore();
 renderer.drawWorldLoot(g,w,h);renderer.drawCombatGround(g,w,h);
 const people=[...party,...actors,...renderedEnemyActors(g)].filter(a=>!a.room&&!a.controlledBy);
 const companions=expeditionCompanionSubjects(g);
 const shedOpen=room.id==='scooby-case-2'&&party.some(a=>Math.abs(a.x-26136)<32&&a.y>=11058&&a.y<11106);
 if(shedOpen){
  c.save();c.translate(room.origin.x+136,room.origin.y+274);
  box(c,-36,-39,72,59,'#352929');box(c,-32,-35,64,53,'#86614a');
  for(let i=0;i<5;i++)box(c,-31,-12+i*6,62,1,'#644636');
  box(c,-30,-33,60,18,'#53372f');box(c,-30,-18,60,3,'#c49361');
  for(let i=0;i<3;i++){
   box(c,-24+i*12,-32,8,14,'#395462');box(c,-23+i*12,-32,3,12,'#77a7a4');box(c,-22+i*12,-35,4,4,'#d3ab69');
  }
  box(c,16,-30,11,12,'#be583b');box(c,18,-28,7,8,'#513830');
  c.restore();
 }
 const subjects=[...(room.annex?[]:[{exit:true,depth:room.exit.y}]),...museumSites(room,state).filter(site=>!site.staff&&!(shedOpen&&site.letter==='A')).map(site=>({site,depth:site.y-6})),...people.map(actor=>({actor,depth:actor.y})),
  ...(state?.stage==='reveal'?[{caught:true,depth:room.trap.y}]:[]),
  ...room.props.filter(prop=>!shedOpen||prop.kind!=='harbor-shed').map(prop=>({prop,depth:room.origin.y+prop.y})),...companions].sort((a,b)=>a.depth-b.depth);
 for(const s of subjects){
  if(s.depth<bounds.top-160||s.depth>bounds.bottom+100)continue;
  if(s.caught){drawCatch(c,renderer.animator,room,g.time,caseCatchProgress(g,state));continue;}
  if(s.companion){drawExpeditionCompanion(c,s.companion,g.time,PLAYER_RENDER_SIZE);continue;}
  if(s.actor){
   const a=s.actor.scoobyCaseBoss===room.id?costumedActor(room,s.actor):s.actor,size=a.size||PLAYER_RENDER_SIZE;
   if(g.liveEditView?.shadows!==false)paintActorAO(c,a,size,{},'stone');
   c.save();c.translate(Math.round(a.x),Math.round(a.y));poly(c,p.contact,[[-12,-1],[8,-1],[12,3],[5,6],[-9,5]]);c.restore();
   drawActorGameplayFx(c,g,a,size,'back');
   renderer.animator.draw(c,a,g.time,size);
   drawActorGameplayFx(c,g,a,size,'front');
   continue;
  }
  c.save();c.translate(room.origin.x,room.origin.y);
  if(s.exit)drawExit(c,room,p,time);
  else if(s.site&&room.route&&s.site.id!=='museum-plan')circuitSite(c,s.site,room,state,time);
  else if(s.site)museumSite(c,s.site,room,state,time);
  else{if(g.liveEditView?.shadows!==false&&/crate|barrel|shelf|rock|tree|bench|shed|table|chair|statue/.test(s.prop.kind||''))paintAmbientContact(c,{x:s.prop.x,y:s.prop.y,rx:Math.min(38,(s.prop.w||s.prop.size||35)*.5+3),ry:10,material:'stone',opacity:.75});c.translate(s.prop.x,s.prop.y);if(room.annex&&!room.beat)museumProp(c,s.prop,state,time);else plotProp(c,p,s.prop,time,state,renderer.animator,room);}
  c.restore();
 }
 for(const actor of actors)witnessBadge(c,actor,room,state,time);
 renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);
 c.restore();
 const viewer=party.find(player=>planOpen(player,room));
 if(viewer){drawMuseumPlan(c,w,h,room.layer,viewer,state);return;}
 drawTwilightWorld(renderer,g,w,h);drawScoobyCaseMap(renderer,g,w,h);
 drawCastlePrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
 drawRailwayRoomNotice(c,renderer,g.trainTest,w,h);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
