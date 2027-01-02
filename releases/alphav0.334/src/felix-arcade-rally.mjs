/**
 * Wildbound Rally: original arcade racer with twelve selectable native cars.
 * Track spline/nearest sample/wrap/angle helpers vendored from Turbo Circuit
 * (c) 2026 James Barclay, MIT, pinned 1af73beec3ae179500792bb958b09d93da7deeeb.
 * docs/licenses/FELIX-ARCADE-RALLY-MIT.txt. No upstream art/audio or branding.
 */
import {ownsRallyBroom,createRallyBroomArt,rallyBroomName,rallyBroomType,rallyBroomDesign,rallyRiderName,broomTrailPalette} from './felix-arcade-rally-broom.mjs';
import {RALLY_BOOST_ZONES as BOOST_ZONES,rallyBoostZone,rallyBoostSide,rallyTrackProgress} from './felix-arcade-rally-contact-gates.mjs';
import {RALLY_COURSES,RALLY_EXTENDED_COURSES,RALLY_SELECTABLE_COURSES,LEGACY_COURSES,rallyBridgeLevel,sameRallyDeck,bridgeSamples} from './felix-arcade-rally-courses.mjs';
import {TAU,clamp,lerp,mod,normalizeAngle,wrappedDelta,buildTrack,nearestSample,seededRandom} from './felix-arcade-rally-geometry.mjs';
import {RALLY_CARS as ALL_RALLY_CARS,RALLY_CAR_ATLAS,drawRallyCar,loadRallyCarAtlas,rallyVehicleScale} from './felix-arcade-rally-car-art.mjs';
import {drawRallyShowroom,loadRallyPreview} from './felix-arcade-rally-preview.mjs';
import {createRallyAudio} from './felix-arcade-rally-audio.mjs';
import {createRallySurfaceFx,drawRallyBoostStreaks} from './felix-arcade-rally-surface-fx.mjs';
import {drawRallyOpening} from './felix-arcade-rally-opening.mjs';
import {drawArcadeTile,loadArcadeTerrainAtlas} from './felix-arcade-sprite-art.mjs';
import {RALLY_WORLD,rallyWorld,rallyLandscape,rallyChassis,constrainRallyFence,rallyTreeContact,drawRallyTree,drawRallyFence,drawRallyPlants} from './felix-arcade-rally-environment.mjs';
// The shared atlas still preserves all thirteen world vehicles. Only the Rally roster changes.
export const RALLY_CARS=Object.freeze(ALL_RALLY_CARS.filter(c=>c.id!=='villa-car'));
const CAR_GRID_COLS=6;
export const RALLY_WIDTH=384,RALLY_HEIGHT=216,RALLY_LAPS=3;
// Only the HUD number is rescaled; the engine, gauges, audio and race records use raw speed.
export const rallySpeedText=s=>(s.reversing?'R ':'')+String(Math.round(s.speed*.32)).padStart(3,'0')+' MPH';
const W=384,H=216,DT=1/60,PI=Math.PI,px=Math.round,YS=.76,VIEW_ZOOM=1.12;
export const RALLY_TRACKS=RALLY_COURSES;
export const RALLY_SELECTABLE_TRACKS=RALLY_SELECTABLE_COURSES;
const CAR_CHOICES=Object.freeze(RALLY_CARS.map((c,i)=>Object.freeze({id:c.id,label:c.name,title:c.name,description:c.type,index:i})));
const PALETTES={
 beach:{ground:'#c4aa79',grass:'#e0c796',deep:'#589a9c',shoulder:'#d7bf86',road:'#787d76',light:'#9da49d',edge:'#f7e0ac',mark:'#fff0cb',water:'#3b8696',fence:'#9f8b67',tile:'grass',tile2:'grass2',prop:'palm',plant:'fern'},
 desert:{ground:'#ae7851',grass:'#d39c63',deep:'#82503c',shoulder:'#b88b5c',road:'#897567',light:'#ac957e',edge:'#efcf8f',mark:'#f9e0a2',water:'#508b88',fence:'#a17250',tile:'grass',tile2:'grass3',prop:'cactus',plant:'bush'},
 shadow:{ground:'#3b344d',grass:'#504160',deep:'#242638',shoulder:'#6b557b',road:'#56536b',light:'#77738e',edge:'#b697cb',mark:'#e0c5ef',water:'#46547a',fence:'#73658d',tile:'grass3',tile2:'grass4',prop:'tree',plant:'bush'},
 sky:{ground:'#21375c',grass:'#344c77',deep:'#172339',shoulder:'#5e7eaa',road:'#6d77a4',light:'#939fc5',edge:'#c0e5f1',mark:'#e4f5ee',water:'#537cbf',fence:'#7898c7',tile:'grass3',tile2:'grass4',prop:'snow_pine',plant:'ice_crystal'},
 forest:{ground:'#647b55',grass:'#74865a',deep:'#425b46',shoulder:'#aa9970',road:'#6b6f6c',light:'#818681',edge:'#e2c99c',mark:'#e1d8b0',water:'#547d87',fence:'#78634a',tile:'grass',tile2:'grass2',prop:'pine',plant:'fern'},
 snow:{ground:'#a0b7b9',grass:'#d2ded6',deep:'#789aa1',shoulder:'#b5bec0',road:'#536b76',light:'#69808c',edge:'#e7ebda',mark:'#dceae3',water:'#4c7591',fence:'#7c8d93',tile:'grass3',tile2:'grass4',prop:'snow_pine',plant:'ice_crystal'},
 amber:{ground:'#8d7653',grass:'#ac9267',deep:'#5b684a',shoulder:'#c1a172',road:'#77716a',light:'#91877a',edge:'#ebca92',mark:'#ead9b3',water:'#527d7e',fence:'#89684b',tile:'grass2',tile2:'grass3',prop:'tree',plant:'bush'},
};
const imgCanvas=(width,height)=>{if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);return null;};
const timeLabel=t=>{const m=Math.floor(t/60);return String(m).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0');};
const ordinal=n=>n+(['TH','ST','ND','RD'][n]||'TH');
function bounded(v,a,b){v=Number(v);return Number.isFinite(v)?clamp(v,a,b):0;}
export function rallyInput(input={}){
 const steer=bounded(input.x,-1,1),y=bounded(input.y,-1,1);
 const gas=input.fire||input.action?1:Math.max(0,-y);
 const brake=input.secondary?1:Math.max(0,y);
 return {steer:Math.abs(steer)<.09?0:steer,gas:gas*(1-brake*.6),brake};
}
/** Interpolate distance across vendored Catmull-Rom samples. */
export function rallyPoint(track,d){
 const s=track.samples,L=track.totalLength;d=mod(d,L);let lo=0,hi=s.length-1;
 while(lo<hi){const m=Math.ceil((lo+hi)/2);if(s[m].distance<=d)lo=m;else hi=m-1;}
 const a=s[lo],b=s[(lo+1)%s.length],span=(lo===s.length-1?L:b.distance)-a.distance,t=span?clamp((d-a.distance)/span,0,1):0;
 const angle=a.angle+normalizeAngle(b.angle-a.angle)*t;
 return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),angle,normalX:-Math.sin(angle),normalY:Math.cos(angle),index:lo,curvature:lerp(a.curvature,b.curvature,t)};
}
// Visible lane-specific terrain: the clean central line is always available.
const SECTIONS=Object.freeze({
 maple:[{from:.24,to:.32,side:-1,kind:'gravel'},{from:.65,to:.72,side:1,kind:'gravel'}],
 frost:[{from:.13,to:.23,side:1,kind:'ice'},{from:.56,to:.66,side:-1,kind:'ice'}],
 ember:[{from:.36,to:.44,side:1,kind:'leaves'},{from:.72,to:.82,side:-1,kind:'leaves'}],
 beach:[{from:.13,to:.25,side:1,kind:'gravel'},{from:.54,to:.65,side:-1,kind:'gravel'}],
 desert:[{from:.33,to:.43,side:1,kind:'gravel'},{from:.71,to:.81,side:-1,kind:'gravel'}],
 shadow:[{from:.31,to:.40,side:1,kind:'leaves'},{from:.79,to:.85,side:-1,kind:'leaves'}],
 sky:[{from:.36,to:.44,side:1,kind:'ice'},{from:.77,to:.86,side:-1,kind:'ice'}],
 'mosswood-expedition':[{from:.14,to:.18,side:-1,kind:'gravel'},{from:.39,to:.43,side:1,kind:'gravel'},{from:.72,to:.76,side:-1,kind:'leaves'}],
 'tideline-expedition':[{from:.19,to:.23,side:1,kind:'gravel'},{from:.44,to:.48,side:-1,kind:'gravel'},{from:.69,to:.73,side:1,kind:'gravel'}],
 'sunstone-expedition':[{from:.12,to:.16,side:1,kind:'gravel'},{from:.39,to:.43,side:-1,kind:'gravel'},{from:.69,to:.73,side:1,kind:'gravel'}]
});
const MUD_PATCHES={
 maple:[{at:.43,side:1,length:.022},{at:.84,side:-1,length:.018,kind:'water'},{at:.57,side:0,length:.027,half:.36}],
 frost:[{at:.33,side:1,length:.018},{at:.84,side:-1,length:.018}],
 ember:[{at:.22,side:-1,length:.022},{at:.57,side:1,length:.025}],
 beach:[{at:.38,side:1,length:.025,kind:'water'},{at:.73,side:-1,length:.019}],
 desert:[{at:.49,side:1,length:.026},{at:.85,side:-1,length:.022}],
 shadow:[{at:.34,side:1,length:.024},{at:.66,side:-1,length:.02}],
 sky:[{at:.26,side:-1,length:.018},{at:.64,side:1,length:.023}],
 'mosswood-expedition':[{at:.34,side:1,length:.012},{at:.66,side:-1,length:.010,kind:'water'}],
 'tideline-expedition':[{at:.35,side:-1,length:.012,kind:'water'},{at:.83,side:1,length:.010}],
 'sunstone-expedition':[{at:.47,side:1,length:.012},{at:.875,side:-1,length:.010}]
};
export function rallyBoostAt(track,near,r){return rallyBoostZone(track,near,r)>=0;}
export function rallySurface(track,near,r){
 const lane=(r.x-near.sample.x)*near.sample.normalX+(r.y-near.sample.y)*near.sample.normalY;
 const u=near.sample.distance/track.totalLength;
 const pocket=(MUD_PATCHES[track.id]||[]).find(z=>((u-z.at)/z.length)**2+((lane-track.width*.31*z.side)/(track.width*(z.half??.145)))**2<=1);if(pocket)return pocket.kind||'mud';
 return (SECTIONS[track.id]||[]).find(z=>u>=z.from&&u<=z.to&&z.side*lane>track.width*.24)?.kind||'road';
}
function makeRacer(profile,track,d,lane,driver){
 const sample=rallyPoint(track,d);
 return {profile:profile.id,driver,x:sample.x+sample.normalX*lane,y:sample.y+sample.normalY*lane,heading:sample.angle+PI/2,
  vx:0,vy:0,speed:0,hint:sample.index,lastDistance:mod(d,track.totalLength),progress:d,laps:0,nextGate:1,earnedGate:0,lastLap:0,bestLap:Infinity,
  offroad:false,steerLag:0,bodyRoll:0,edgeClock:0,collisionCd:0,penalty:0,collisions:0,drift:0,finishTime:null,finishPosition:0,surface:'road',draft:0,driftCharge:0,boost:0,padZone:-1,padCooldown:0,padBoosts:0,gatePasses:0,gateMisses:0,gateReopens:0,lastGateEvent:'',cleanGates:0,radius:rallyContactRadius(profile),lane};
}
function statsFor(id){return ALL_RALLY_CARS.find(c=>c.id===id)||RALLY_CARS[0];}
const rallyContactRadius=profile=>clamp(profile.native.w*.25*.49*profile.visualScale,8,12);
/** Ground footprint SAT: actual native model length/width, not a tiny circle.
 * The oblique sprite's above-ground roof can overlap naturally, but the chassis
 * may not interpenetrate. Returns a stable minimum separating vector. */
export function rallyCarContact(a,b){
 const shape=r=>{const q=rallyChassis(statsFor(r.profile),r.heading||0);
  return {f:{x:q.fx,y:q.fy},r:{x:q.rx,y:q.ry},hw:q.halfWidth,hl:q.halfLength};};
 const A=shape(a),B=shape(b),dx=b.x-a.x,dy=b.y-a.y,dot=(p,q)=>p.x*q.x+p.y*q.y;
 let smallest=Infinity,normal=null;
 for(const axis of [A.f,A.r,B.f,B.r]){
  const ra=A.hw*Math.abs(dot(A.r,axis))+A.hl*Math.abs(dot(A.f,axis));
  const rb=B.hw*Math.abs(dot(B.r,axis))+B.hl*Math.abs(dot(B.f,axis));
  const d=dx*axis.x+dy*axis.y,overlap=ra+rb-Math.abs(d);if(overlap<=0)return null;
  if(overlap<smallest){smallest=overlap;const sign=d<0?-1:1;normal={x:axis.x*sign,y:axis.y*sign};}
 }
 return {...normal,overlap:smallest};
}

function rect(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(px(x),px(y),Math.max(1,px(w)),Math.max(1,px(h)));}
function ellipse(c,x,y,rx,ry,color){if(rx<=0||ry<=0)return;c.fillStyle=color;c.beginPath();c.ellipse(px(x),px(y),rx,ry,0,0,TAU);c.fill();}
function polygon(c,points,color){c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(px(x),px(y)):c.moveTo(px(x),px(y));}c.closePath();c.fill();}
function line(c,x,y,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(px(x),px(y));c.lineTo(px(x2),px(y2));c.stroke();}
function strokeTrack(c,track,width,color,offset=0,dashes=null){
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.setLineDash?.(dashes||[]);c.beginPath();
 track.samples.forEach((s,i)=>{const x=s.x+s.normalX*offset,y=s.y+s.normalY*offset;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();c.stroke();c.setLineDash?.([]);
}
// Bridge deck is painted between lower and elevated cars. A local path
// follows the upper sample chain; both rails/collision level match the same span.
function drawRallyBridge(c,track){
 const points=bridgeSamples(track);if(points.length<2)return;
 const stroke=(w,color,offset=0)=>{c.strokeStyle=color;c.lineWidth=w;c.lineCap='butt';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x+p.normalX*offset,p.y+p.normalY*offset):c.moveTo(p.x+p.normalX*offset,p.y+p.normalY*offset));c.stroke();};
 c.save();stroke(track.width+14,'#262036');stroke(track.width+8,'#a78cb7');stroke(track.width,'#62607a');stroke(track.width*.58,'#74728c');
 for(const side of [-1,1]){stroke(4,'#382e4a',side*(track.width*.5+2));stroke(2,'#c8b1db',side*(track.width*.5+1));}
 for(let i=0;i<points.length;i+=2){const p=points[i];rect(c,p.x-1,p.y-1,3,3,'#ddd0ed');}
 c.restore();
}
function buildMap(track,tiles,seed,layout=rallyLandscape(track,seed),skin='cars'){
 const p=skin==='brooms'?broomTrailPalette(PALETTES[track.terrain]):PALETTES[track.terrain],world=rallyWorld(track),sizeX=world.width,sizeY=world.height,c=imgCanvas(sizeX,sizeY);if(!c)return null;
 const pen=c.getContext('2d');pen.imageSmoothingEnabled=false;const random=seededRandom(seed);
 rect(pen,0,0,sizeX,sizeY,p.ground);
 // Broad blended biomes with authored micro-terrain clusters, not external art.
 for(let i=0;i<(track.extended?650:300);i++){
  const x=random()*sizeX,y=random()*sizeY,a=9+random()*30,b=6+random()*12,shade=i%3?p.grass:p.deep;
  // Terraced, noncircular pixel islands read as snowbanks, leaf beds or
  // forest floor rather than overlapping flat ellipses.
  polygon(pen,[[x-a,y-b*.25],[x-a*.65,y-b],[x+a*.2,y-b],[x+a*.73,y-b*.55],[x+a,y+b*.23],[x+a*.42,y+b],[x-a*.48,y+b*.82]],shade);
  if(track.terrain==='snow'&&i%3===0){rect(pen,x-a*.48,y-b,Math.max(3,a*.78),2,'#e1e9df');rect(pen,x-a*.75,y-b*.25,3,2,'#d6e6df');}
  if(track.terrain!=='snow'&&i%4===0){for(let j=0;j<6;j++){const q=random()*a-a/2;rect(pen,x+q,y+(random()-.5)*b,3,2,track.terrain==='amber'?'#c2a173':'#8f9b68');}}
 }
 if(tiles)for(let i=0;i<(track.extended?480:280);i++){
  const x=random()*sizeX,y=random()*sizeY;const n=nearestSample(track,{x,y});
  if(n.distance>track.width*.5+16){
   if(track.terrain==='snow')rect(pen,x,y,3+random()*8,2,p.grass);
   else if(i%3===0){for(let q=0;q<5;q++)rect(pen,x+(random()-.5)*14,y+(random()-.5)*8,1+random()*4,1,q%2?p.grass:p.deep);}
  }
 }
 // Tiny pond inside course, a uniquely Wildbound landmark with pixel banks.
 const pondX=track.extended?track.bounds.centerX:397,pondY=track.extended?track.bounds.centerY:302,nearPond=nearestSample(track,{x:pondX,y:pondY});
 const pondRadius=clamp(nearPond.distance-track.width*.5-15,12,65);
 if(!['sky','shadow','desert'].includes(track.terrain)){ellipse(pen,pondX,pondY,pondRadius+5,(pondRadius+5)*.58,p.deep);ellipse(pen,pondX,pondY,pondRadius,pondRadius*.58,p.water);
 for(let j=0;j<16;j++){const x=pondX+(random()-.5)*pondRadius*1.5,y=pondY+(random()-.5)*pondRadius*.8;rect(pen,x,y,5+random()*9,1,'#91b6b5');}}
 // Original theme silhouettes: sea foam and sand bars, canyon strata,
 // obsidian pools, and luminous stars/cloudbanks beyond the paved skyway.
 if(track.terrain==='beach'){for(let i=0;i<Math.ceil(sizeY/21);i++){const y=20+i*21,x=sizeX-68+Math.sin(i*.43)*14;polygon(pen,[[x,y-11],[sizeX,y-11],[sizeX,y+13],[x+7,y+13]],i%2?'#4f99a5':'#65b3ba');rect(pen,x-3,y,18,2,'#eddfb6');}}
 if(track.terrain==='desert'){for(let i=0;i<85;i++){const x=random()*sizeX,y=random()*sizeY;if(nearestSample(track,{x,y}).distance>track.width*.5+30){const a=10+random()*22;polygon(pen,[[x-a,y],[x-a*.7,y-9],[x+a*.4,y-12],[x+a,y]],'#916047');rect(pen,x-a*.43,y-7,a,2,'#e0b27a');}}}
 if(track.terrain==='shadow'){for(let i=0;i<65;i++){const x=random()*sizeX,y=random()*sizeY;if(nearestSample(track,{x,y}).distance>track.width*.5+22){ellipse(pen,x,y,13,5,'#241f33');rect(pen,x-4,y-8,2,8,'#7962a1');rect(pen,x-1,y-11,3,11,'#9a80be');rect(pen,x+2,y-7,2,7,'#655582');}}}
 if(track.terrain==='sky'){for(let i=0;i<175;i++){const x=random()*sizeX,y=random()*sizeY;if(nearestSample(track,{x,y}).distance>track.width*.5+9){rect(pen,x,y,i%7===0?3:1,1,i%3?'#799dc4':'#e3eff9');if(i%7===0)rect(pen,x+1,y-1,1,3,'#d9e6f9');}}for(const [x,y] of [[174,244],[388,288],[580,259],[93,80],[742,482]]){ellipse(pen,x,y,35,11,'#425e83');ellipse(pen,x-14,y-4,23,8,'#7493ba');ellipse(pen,x+6,y-7,21,8,'#aac9dd');}}
 // Dark shoulder, pale verge, inner asphalt and center dashed stripe.
 strokeTrack(pen,track,track.width+22,p.deep);strokeTrack(pen,track,track.width+13,p.shoulder);strokeTrack(pen,track,track.width+3,p.edge);strokeTrack(pen,track,track.width-2,p.road);
 // Worn racing line, contrasting curb strips and a true double-edged road
 // keep the player oriented even at the fastest chase zoom.
 strokeTrack(pen,track,track.width*.59,skin==='brooms'?'#ab9879':track.terrain==='sky'?'#626d99':track.terrain==='shadow'?'#49465d':track.terrain==='beach'?'#707770':track.terrain==='desert'?'#8b7866':track.terrain==='snow'?'#596e78':track.terrain==='amber'?'#706a63':'#686c67',0);
 if(skin!=='brooms')strokeTrack(pen,track,1.6,p.mark,0,[9,11]);
 for(const side of [-1,1])strokeTrack(pen,track,1.6,p.light,side*(track.width*.5-8));
  // Original prismatic track edge refraction, with a neutral central road
 // so the sky course remains navigable through the stars.
 if(track.terrain==='sky'){const colors=['#e585a0','#f0bd77','#e7dda0','#82c8a7','#70adcf','#b398d8'];for(let i=0;i<track.samples.length;i+=5){const a=track.samples[i],b=track.samples[(i+5)%track.samples.length],color=colors[Math.floor(i/5)%6];for(const side of [-1,1]){const off=side*track.width*.405;line(pen,a.x+a.normalX*off,a.y+a.normalY*off,b.x+b.normalX*off,b.y+b.normalY*off,color,8);line(pen,a.x+a.normalX*(off+side*5),a.y+a.normalY*(off+side*5),b.x+b.normalX*(off+side*5),b.y+b.normalY*(off+side*5),'#d6e7ef',1);}}}
 // Gravel on shoulders, varied road micro-clusters and tire streaks.
 for(let i=0;i<(track.extended?1200:640);i++){
  const s=rallyPoint(track,random()*track.totalLength),offset=(random()-.5)*track.width*.91,x=s.x+s.normalX*offset,y=s.y+s.normalY*offset;
  rect(pen,x,y,1+Math.floor(random()*3),1,i%3?p.light:p.road);
 }
 for(let n=0;n<track.samples.length;n+=9){
  const s=track.samples[n];
  for(const side of [-1,1]){
   const x=s.x+s.normalX*side*(track.width*.5+6),y=s.y+s.normalY*side*(track.width*.5+6);
   const curb=skin==='brooms'?'#a99872':track.terrain==='sky'?['#e390a3','#f0c483','#e9e7a3','#8ed5b6','#82b9e1','#ae9bdc'][Math.floor(n/9)%6]:track.terrain==='shadow'?'#8874a2':track.terrain==='snow'?'#759eac':'#a96d58';
   const shade=skin==='brooms'?'#bba789':track.terrain==='sky'?curb:n%18===0?'#efe0bc':curb;
   polygon(pen,[[x-s.tangentX*5-s.normalX*2,y-s.tangentY*5-s.normalY*2],[x+s.tangentX*5-s.normalX*2,y+s.tangentY*5-s.normalY*2],[x+s.tangentX*5+s.normalX*2,y+s.tangentY*5+s.normalY*2],[x-s.tangentX*5+s.normalX*2,y-s.tangentY*5+s.normalY*2]],shade);
  }
 }
 // Distinct physical lanes, crafted as contiguous pixel clusters. Hazard
 // graphics remain on the exact shoulder where the grip model changes.
 for(const zone of SECTIONS[track.id]||[]){
  const count=Math.ceil((zone.to-zone.from)*track.totalLength/4);
  const band=[];for(let i=0;i<=count;i++){const a=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/count)*track.totalLength);band.push([a.x+a.normalX*zone.side*track.width*.245,a.y+a.normalY*zone.side*track.width*.245]);}
  for(let i=count;i>=0;i--){const a=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/count)*track.totalLength);band.push([a.x+a.normalX*zone.side*track.width*.485,a.y+a.normalY*zone.side*track.width*.485]);}
  polygon(pen,band,zone.kind==='ice'?'#7598a6':zone.kind==='leaves'?'#9b7859':'#938675');
  for(let i=0;i<count;i++){
   const pt=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/count)*track.totalLength);
   const lane=zone.side*(track.width*.34+Math.sin(i*.82)*6),xx=pt.x+pt.normalX*lane,yy=pt.y+pt.normalY*lane;
   const colors=zone.kind==='ice'?['#82a6af','#a9d0d7','#d9efeb']:zone.kind==='leaves'?['#986b47','#c28c52','#e0ad68']:['#9a8770','#bca486','#d6be9d'];
   if(i%3===0){rect(pen,xx-4,yy-2,8,3,colors[0]);rect(pen,xx-3,yy-2,5,1,colors[1]);}if(i%7===0)rect(pen,xx,yy-1,5,1,colors[2]);
  }
 }
 // Rounded mud pockets follow their actual elliptical drivable contact.
 for(const zone of MUD_PATCHES[track.id]||[]){
  const pts=[];for(let i=0;i<32;i++){const q=i*TAU/32,u=zone.at+Math.cos(q)*zone.length,o=(zone.side*.31+Math.sin(q)*(zone.half??.145))*track.width,pt=rallyPoint(track,u*track.totalLength);pts.push([pt.x+pt.normalX*o,pt.y+pt.normalY*o]);}
  const water=zone.kind==='water';polygon(pen,pts,water?'#849f98':'#9b7856');
  const core=pts.map((p,i)=>{const q=i*TAU/32,u=zone.at+Math.cos(q)*zone.length*.88,o=(zone.side*.31+Math.sin(q)*(zone.half??.145)*.84)*track.width,pt=rallyPoint(track,u*track.totalLength);return [pt.x+pt.normalX*o,pt.y+pt.normalY*o];});
  polygon(pen,core,water?'#527e8a':track.terrain==='snow'?'#786d62':'#765742');
  for(let i=0;i<21;i++){const q=random()*TAU,r=random()*.8,pt=rallyPoint(track,(zone.at+Math.cos(q)*zone.length*r)*track.totalLength),o=(zone.side*.31+Math.sin(q)*(zone.half??.145)*.9*r)*track.width;rect(pen,pt.x+pt.normalX*o,pt.y+pt.normalY*o,3+random()*5,1,water?(i%3?'#769fa4':'#bbdad0'):(i%3?'#9f8063':'#ba9470'));}
 }
 // Clearly painted boost strips with forward chevrons, kerbed edges and
 // alternating half-road lanes accessible to all car models on contact.
 for(const [index,zone] of (BOOST_ZONES[track.id]||[]).entries()){
  const band=[];const n=16,side=rallyBoostSide(index);
  for(let i=0;i<=n;i++){const q=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/n)*track.totalLength);band.push([q.x+q.normalX*track.width*.5*side,q.y+q.normalY*track.width*.5*side]);}
  for(let i=n;i>=0;i--){const q=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/n)*track.totalLength);band.push([q.x,q.y]);}
  polygon(pen,band,'#356c6d');
  for(let i=1;i<=3;i++){
   const q=rallyPoint(track,(zone.from+(zone.to-zone.from)*i/4)*track.totalLength);
   pen.save();pen.translate(q.x,q.y);pen.rotate(q.angle);
   for(const lane of [side*track.width*.14,side*track.width*.36]){polygon(pen,[[-7,lane-8],[4,lane],[-7,lane+8],[-3,lane+8],[10,lane],[-3,lane-8]],'#b2e7ad');}
   pen.restore();
  }
 }
 drawRallyPlants(pen,layout,track.terrain,tiles,p);
 // Sequential checkpoint bands; numbered gold pylons distinguish them from
 // normal road striping. Start/finish is a real checkerboard.
 for(let gate=0;gate<4;gate++){
  const s=rallyPoint(track,track.totalLength*gate/4),a=s.angle;pen.save();pen.translate(s.x,s.y);pen.rotate(a);
  if(gate===0){for(let i=0;i<2;i++)for(let j=0;j<Math.ceil(track.width/6);j++)rect(pen,-6+i*6,-track.width/2+j*6,6,6,(i+j)%2?'#273432':'#f2e6c7');}
  else {for(let j=-track.width/2;j<track.width/2;j+=9)rect(pen,-2,j,4,5,'#cbb57a');}
  rect(pen,-8,-track.width/2-7,16,5,gate===0?'#e6d5b0':'#e2b865');rect(pen,-8,track.width/2+2,16,5,gate===0?'#e6d5b0':'#e2b865');pen.restore();
  for(const side of [-1,1]){
    const bx=s.x+s.normalX*side*(track.width*.5+20),by=s.y+s.normalY*side*(track.width*.5+20);
    ellipse(pen,bx,by+1,10,3,p.deep);rect(pen,bx-2,by-20,3,20,p.fence);rect(pen,bx-1,by-20,1,19,p.edge);
    rect(pen,bx-9,by-25,18,12,'#263a38');rect(pen,bx-8,by-24,16,10,gate===0?'#e7dcb8':'#f1c773');
    if(gate===0){for(let k=0;k<4;k++)for(let j=0;j<2;j++)if((k+j)%2===0)rect(pen,bx-7+k*3,by-22+j*3,3,3,'#304341');}
    else{pixText(pen,'CP'+gate,bx,by-22,'#443b28',1,'center');}
    if(side===1){
      const tx=s.x+s.normalX*(track.width*.5+42),ty=s.y+s.normalY*(track.width*.5+42);
      // Marshal shelter: raised roof, warm windows, snow/leaf trim and
      // ground shadow; four landmark silhouettes give the route identity.
      ellipse(pen,tx,ty+3,20,6,p.deep);rect(pen,tx-15,ty-20,30,23,'#655846');rect(pen,tx-13,ty-18,26,19,'#ae9872');
      rect(pen,tx-11,ty-14,10,10,'#2a4550');rect(pen,tx+3,ty-14,9,10,'#2a4550');
      rect(pen,tx-9,ty-12,6,5,'#edd29a');rect(pen,tx+5,ty-12,5,5,'#edd29a');
      rect(pen,tx-2,ty-18,3,20,'#725c47');
      polygon(pen,[[tx-20,ty-19],[tx-14,ty-28],[tx+11,ty-28],[tx+19,ty-19]],track.terrain==='snow'?'#d8e5df':track.terrain==='amber'?'#a26953':'#516951');
      rect(pen,tx-19,ty-20,38,3,track.terrain==='snow'?'#8cb2bd':'#394e48');
      rect(pen,tx-11,ty+1,24,3,p.fence);
   }
  }
 }
 drawRallyFence(pen,track.terrain,world);
 return c;
}
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 ':':['0','1','1','0','1','1','0'],'/':['00001','00001','00010','00100','01000','10000','10000'],
 '-':['000','000','000','111','000','000','000'],'+':['000','010','010','111','010','010','000'],
 '.':['0','0','0','0','0','1','1'],'!':['1','1','1','1','1','0','1'],'?':['11110','00001','00001','00110','00100','00000','00100'],
 ' ':['000','000','000','000','000','000','000'],"'":['1','1','0','0','0','0','0'],'%':['11001','11010','00010','00100','01000','01011','10011']};
function textWidth(str,size=1){return [...String(str).toUpperCase()].reduce((w,c)=>w+((GLYPHS[c]||GLYPHS['?'])[0].length+1)*size,0)-size}
function pixText(ctx,str,x,y,color='#f2eccb',size=1,align='left'){
 str=String(str).toUpperCase();if(align==='center')x-=textWidth(str,size)/2;if(align==='right')x-=textWidth(str,size);x=px(x);y=px(y);
 ctx.fillStyle=color;for(const c of str){const g=GLYPHS[c]||GLYPHS['?'];for(let r=0;r<7;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='1')ctx.fillRect(x+k*size,y+r*size,size,size);x+=(g[0].length+1)*size}
}
export function createWildboundRallyGame({canvas=null,seed=0x20ac2601,highScore=0,onStateChange=null,onHighScore=null,assets=null,rules={},hero=null}={}){
 const rallyAudio=createRallyAudio({canvas}),surfaceFx=createRallySurfaceFx();
 const baseSeed=Number(seed)||0x20ac2601,timeout=Number.isFinite(rules.timeout)?clamp(rules.timeout,10,240):150;
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.cars||assets?.atlas||null,tiles=assets?.terrain||null,disposed=false,cache=null,cacheKey='',rngCalls=0,random=()=>0;
 function resetRandom(seed,skip=0){const next=seededRandom(seed);rngCalls=0;random=()=>{rngCalls++;return next();};for(let i=0;i<skip;i++)random();}
 resetRandom(baseSeed);
 const pending=[];if(!atlas&&canvas)pending.push(loadRallyCarAtlas().then(a=>{if(!disposed)atlas=a;}));if(!tiles&&canvas)pending.push(loadArcadeTerrainAtlas().then(a=>{if(!disposed){tiles=a;cache=null;}}));
 if(canvas)pending.push(loadRallyPreview(RALLY_CARS[0].id));
 const assetsReady=Promise.allSettled(pending);
 let mode='title',selected=0,trackIndex=0,time=0,score=0,high=Math.max(0,Math.floor(Number(highScore)||0)),countdown=3.15,p=null,rivals=[],finishers=[],fx=[],camX=0,camY=0,zoom=VIEW_ZOOM,shake=0,menuX=0,menuY=0,menuSecondary=false,menuClock=0,stateSig='',attract=0,startSeed=baseSeed,lastNotice='',noticeTime=0;
 let fallenTrees=[],marks=[],landscape=null,landscapeKey='',skidHeads=new Map();
 // Transient actual player input for the motor/tire sound, never a save field.
 let audioControls={gas:0,brake:0,steer:0};
 let cup=null,legacyCourse=false,titleStage='intro',circuitChoice=false;
 const broomEligible=ownsRallyBroom(hero);let visualTheme='cars',broomArt=null;const broom=()=>broomArt||(broomArt=createRallyBroomArt(hero));const broomMode=()=>visualTheme==='brooms';const broomProfile=id=>Math.max(0,RALLY_CARS.findIndex(c=>c.id===id));const riderName=r=>broomMode()?rallyRiderName(r.driver):r.driver;const raceArt=(c,a)=>broomMode()?broom().draw(c,{...a,driver:a.driver||'YOU',type:rallyBroomType(broomProfile(a.id),a.driver),variant:broomProfile(a.id),scale:a.scale*.82,time:time||attract}):drawRallyCar(c,atlas,a);
 function cycleTheme(){if(disposed||mode!=='title'||!broomEligible)return false;visualTheme=broomMode()?'cars':'brooms';cache=null;notify(true);return true;}
 const track=()=>legacyCourse&&LEGACY_COURSES[trackIndex]?LEGACY_COURSES[trackIndex]:RALLY_SELECTABLE_TRACKS[trackIndex],car=()=>RALLY_CARS[selected];
 const newCup=(modernThree=false)=>({round:0,total:modernThree?3:RALLY_TRACKS.length,...(modernThree?{route:'modern-three'}:{}),rivalProfiles:[],results:[]});
 const legacyCup=()=>!!cup&&cup.total===LEGACY_COURSES.length&&cup.route!=='modern-three';
 function worldLandscape(){
  const key=track().id+':'+legacyCourse+':'+startSeed;if(!landscape||key!==landscapeKey){landscape=rallyLandscape(track(),startSeed);landscapeKey=key;}
  return landscape;
 }
 const longitudinal=r=>r?(r.vx*Math.sin(r.heading)-r.vy*Math.cos(r.heading)):0;
 function standing(){if(!p)return 1;if(p.finishPosition)return p.finishPosition;if(p.finishTime!=null)return 1+rivals.filter(r=>r.finishTime!=null&&r.finishTime<p.finishTime).length;return 1+rivals.filter(r=>r.finishTime!=null||r.progress-r.penalty*100>p.progress-p.penalty*100+1).length;}
 function raceOrder(){
  if(!p)return [];
  const others=[...rivals].sort((a,b)=>Number(a.finishTime==null)-Number(b.finishTime==null)||(a.finishTime!=null&&b.finishTime!=null?a.finishTime-b.finishTime:b.progress-a.progress)||a.driver.localeCompare(b.driver));
  others.splice(clamp((p.finishPosition||standing())-1,0,3),0,p);
  return others.map((r,i)=>({driver:r.driver,profile:r.profile,place:i+1,time:r.finishTime??null,points:r===p&&r.finishTime==null?0:[10,6,3,1][i]}));
 }
 function recordCupRace(){
  if(!cup||cup.results.length!==cup.round)return false;
  cup.results.push({trackIndex,rows:raceOrder()});return true;
 }
 function cupStandings(){
  if(!cup)return [];
  const rows=['YOU','ROWAN','EMBER','MOSS'].map(driver=>{
   let points=0,total=0,finished=0,profile=driver==='YOU'?car().id:cup.rivalProfiles[['ROWAN','EMBER','MOSS'].indexOf(driver)];
   for(const result of cup.results){const row=result.rows.find(r=>r.driver===driver);if(row){points+=row.points;total+=row.time??1000;if(row.time!=null)finished++;profile=row.profile;}}
   return {driver,profile,points,total,finished};
  });
  return rows.sort((a,b)=>b.points-a.points||a.total-b.total||a.driver.localeCompare(b.driver)).map((r,i)=>({...r,place:i+1}));
 }
 function getState(){
  return {title:broomMode()?'WILDBOUND BROOMSTICK RALLY':'WILDBOUND RALLY',visualTheme,broomEligible,mode,score,highScore:high,time,lap:p?.laps??0,totalLaps:RALLY_LAPS,position:standing(),totalRacers:4,
   speed:p?.speed??0,reversing:longitudinal(p)<-1,throttle:audioControls.gas,brake:audioControls.brake,steering:audioControls.steer,drift:p?.drift||0,remainingLaps:Math.max(0,RALLY_LAPS-(p?.laps??0)),rivalsFinished:rivals.filter(r=>r.finishTime!=null).length,checkpoint:p?.nextGate??1,penalty:p?.penalty??0,bestLap:Number.isFinite(p?.bestLap)?p.bestLap:0,
   track:track().name,trackIndex,courseId:track().id,extended:!!track().extended,selectedCar:car().id,selectedCarIndex:selected,carName:broomMode()?rallyBroomName(selected):car().name,totalCars:RALLY_CARS.length,
   choices:broomMode()?CAR_CHOICES.map((q,i)=>({...q,label:rallyBroomName(i),title:rallyBroomName(i),description:rallyBroomDesign(i).family,broomType:rallyBroomType(i)})):CAR_CHOICES,titleStage,heroChoosing:mode==='title'&&titleStage!=='intro',freeStart:mode==='title'&&titleStage!=='garage',startLabel:titleStage==='intro'?'START NEW RACE':titleStage==='format'?'CONTINUE':'START RACE',freeRestart:!!cup&&cup.results.length<cup.total&&cup.results.length===cup.round+1,holdLabel:mode==='title'?(titleStage==='garage'?(cup?'BACK FORMAT':'NEXT COURSE'):'CHOOSE FORMAT'):null,countdown:Math.max(0,countdown),
   finishPosition:p?.finishPosition||0,finishTime:p?.finishTime??0,collisions:p?.collisions??0,offroad:!!p?.offroad,surface:p?.surface||'road',draft:p?.draft||0,driftCharge:p?.driftCharge||0,boost:p?.boost||0,padBoosts:p?.padBoosts||0,gatePasses:p?.gatePasses||0,gateMisses:p?.gateMisses||0,gateReopens:p?.gateReopens||0,lastGateEvent:p?.lastGateEvent||'',cleanGates:p?.cleanGates||0,notice:lastNotice,cupMode:!!cup,cupRound:cup?cup.round+1:0,cupTotal:cup?cup.total:0,cupStandings:cupStandings(),resultRows:['won','lost'].includes(mode)?(cup?cupStandings():raceOrder()).map(row=>({name:riderName(row),player:row.driver==='YOU',time:row.time,points:row.points,average:cup?(row.points/Math.max(1,cup.results.length)).toFixed(1):null})):null,resultTitle:cup?(cup.results.length===cup.total?'CUP RESULTS':'RACE COMPLETE'):mode==='won'?'RACE WON':'RACE OVER',resultAction:cup&&cup.results.length<cup.total?'NEXT RACE':'RACE AGAIN'};
 }
 function snapshot(){return {state:getState(),player:p?{...p}:null,rivals:rivals.map(r=>({...r})),camera:{x:camX,y:camY},finishers:[...finishers],fallenTrees:fallenTrees.map(t=>({...t})),track:track()};}
 // Save only bounded cabinet-local state, never world state. Infinity for
 // the yet-unset lap record is encoded as null and reconstructed explicitly.
 function exportSave(){
  const copy=r=>r?{...r,bestLap:Number.isFinite(r.bestLap)?r.bestLap:null}:null;
  return {version:3,kind:'wildbound-rally',visualTheme,mode,selected,trackIndex,courseId:track().id,legacyCourse,time,score,high,countdown,startSeed,rngCalls,cup:cup?JSON.parse(JSON.stringify(cup)):null,fallenTrees:typeof fallenTrees==='undefined'?[]:fallenTrees.map(t=>({...t})),
    player:copy(p),rivals:rivals.map(copy),finishers:[...finishers],camX,camY,zoom,shake,noticeTime,lastNotice,
    fx:fx.map(f=>({...f}))};
 }
 function importSave(data){
  if(disposed||!data||data.visualTheme!==undefined&&!['cars','brooms'].includes(data.visualTheme)||![1,2,3].includes(data.version)||data.kind!=='wildbound-rally'||!['title','playing','paused','won','lost'].includes(data.mode))return false;
  const inRange=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
  const oldRoster=data.version===1?ALL_RALLY_CARS:RALLY_CARS;const oldCourse=data.mode!=='title'&&(data.version<3||data.legacyCourse===true);
  if(!Number.isInteger(data.selected)||!inRange(data.selected,0,oldRoster.length-1)||!Number.isInteger(data.trackIndex)||!inRange(data.trackIndex,0,(data.version<3||oldCourse?LEGACY_COURSES:RALLY_SELECTABLE_TRACKS).length-1))return false;
  const oldCarId=oldRoster[data.selected].id,selection=Math.max(0,RALLY_CARS.findIndex(c=>c.id===oldCarId));
  const rawCup=data.cup??null,knownDrivers=['YOU','ROWAN','EMBER','MOSS'],validProfile=id=>RALLY_CARS.some(c=>c.id===id);
  let nextCup=null;
  if(rawCup!==null){
   const total=data.version<3?LEGACY_COURSES.length:rawCup.total??RALLY_TRACKS.length;if(![LEGACY_COURSES.length,RALLY_TRACKS.length,3].includes(total))return false;
   if(!Number.isInteger(rawCup.round)||rawCup.round<0||rawCup.round>=total||data.trackIndex!==rawCup.round||!Array.isArray(rawCup.rivalProfiles)||![0,3].includes(rawCup.rivalProfiles.length)||new Set(rawCup.rivalProfiles).size!==rawCup.rivalProfiles.length||!rawCup.rivalProfiles.every(validProfile)||!Array.isArray(rawCup.results)||rawCup.results.length<rawCup.round||rawCup.results.length>rawCup.round+1)return false;
   for(const [index,result] of rawCup.results.entries()){
    if(!result||result.trackIndex!==index||!Array.isArray(result.rows)||result.rows.length!==4||new Set(result.rows.map(r=>r?.driver)).size!==4)return false;
    for(const [i,row] of result.rows.entries())if(!row||!knownDrivers.includes(row.driver)||!validProfile(row.profile)||row.place!==i+1||!Number.isInteger(row.points)||![0,1,3,6,10].includes(row.points)||!(row.time===null||inRange(row.time,0,2200)))return false;
   }
   if(rawCup.route!==undefined&&(rawCup.route!=='modern-three'||total!==3))return false;
   nextCup={...JSON.parse(JSON.stringify(rawCup)),total};
  }
  const tr=oldCourse?LEGACY_COURSES[data.trackIndex]:RALLY_SELECTABLE_TRACKS[data.trackIndex];
  if(data.version===3&&!oldCourse&&data.courseId!==undefined&&data.courseId!==tr.id)return false;
  if(tr.extended&&(data.courseId!==tr.id||rawCup!==null))return false;
  const world=rallyWorld(tr),treeLimit=tr.extended?154:96,treeSave=data.fallenTrees??[];
  if(!Array.isArray(treeSave)||treeSave.length>treeLimit||new Set(treeSave.map(t=>t?.id)).size!==treeSave.length||!treeSave.every(t=>t&&Number.isInteger(t.id)&&t.id>=0&&t.id<treeLimit&&inRange(t.dx,-1,1)&&inRange(t.dy,-1,1)&&Math.hypot(t.dx,t.dy)>.1&&inRange(t.at,0,data.time+.05)))return false;
  if(!inRange(data.time,0,1800)||!inRange(data.score,0,1e7)||!inRange(data.high,0,1e7)||!inRange(data.countdown,0,3.2)||!inRange(data.startSeed,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)||!Number.isInteger(data.rngCalls)||!inRange(data.rngCalls,0,500000))return false;
  const numeric=['x','y','heading','vx','vy','speed','hint','lastDistance','progress','laps','nextGate','lastLap','edgeClock','collisionCd','penalty','collisions','drift','finishPosition','radius','lane','draft','driftCharge','boost','cleanGates'];
  function decode(r,isPlayer){
   if(!r||!oldRoster.some(c=>c.id===r.profile)||!numeric.every(k=>inRange(r[k],-1e7,1e7))||!inRange(r.x,-128,world.width+140)||!inRange(r.y,-128,world.height+143)||!Number.isInteger(r.hint)||!inRange(r.hint,0,tr.samples.length-1)||!Number.isInteger(r.laps)||!inRange(r.laps,0,3)||!Number.isInteger(r.nextGate)||!inRange(r.nextGate,1,4)||!inRange(r.lastDistance,0,tr.totalLength)||!inRange(r.speed,0,600)||!inRange(r.radius,6,14)||!inRange(r.boost,0,2)||!inRange(r.draft,0,1)||!inRange(r.driftCharge,0,1)||!(r.bestLap===null||inRange(r.bestLap,0,1800))||!(r.finishTime===null||inRange(r.finishTime,0,2200)))return null;
   if(!isPlayer&&(!['ROWAN','EMBER','MOSS'].includes(r.driver)||!inRange(r.skill,.1,1.5)||!inRange(r.tempo,0,TAU)))return null;
   if(isPlayer&&(r.driver!=='YOU'||r.profile!==oldCarId))return null;
   if(r.padZone!==undefined&&(!Number.isInteger(r.padZone)||!inRange(r.padZone,-1,(BOOST_ZONES[tr.id]||[]).length-1)))return null;
   if(r.padCooldown!==undefined&&!inRange(r.padCooldown,0,3))return null;
   if(['padBoosts','gatePasses','gateMisses','gateReopens'].some(k=>r[k]!==undefined&&(!Number.isInteger(r[k])||!inRange(r[k],0,100000))))return null;
   if(r.lastGateEvent!==undefined&&(typeof r.lastGateEvent!=='string'||r.lastGateEvent.length>30))return null;
   if(r.earnedGate!==undefined&&(!Number.isInteger(r.earnedGate)||!inRange(r.earnedGate,0,12)))return null;
   return {profile:r.profile==='villa-car'?(isPlayer?RALLY_CARS[selection].id:'court-car-0'):r.profile,driver:r.driver,earnedGate:r.earnedGate??Math.min(12,r.laps*4+r.nextGate-1),...Object.fromEntries(numeric.map(k=>[k,r[k]])),...(r.profile==='mystery-machine'?{radius:rallyContactRadius(statsFor(r.profile))}:{}),bestLap:r.bestLap??Infinity,finishTime:r.finishTime,padZone:r.padZone??-1,padCooldown:r.padCooldown??0,padBoosts:r.padBoosts??0,gatePasses:r.gatePasses??0,gateMisses:r.gateMisses??0,gateReopens:r.gateReopens??0,lastGateEvent:/^MISSED CP/i.test(r.lastGateEvent||'')?'':r.lastGateEvent??'',steerLag:inRange(r.steerLag,-1,1)?r.steerLag:0,bodyRoll:inRange(r.bodyRoll,-1,1)?r.bodyRoll:0,offroad:!!r.offroad,surface:['road','ice','leaves','gravel','mud','water'].includes(r.surface)?r.surface:'road',...(!isPlayer?{skill:r.skill,tempo:r.tempo}:{})};
  }
  const title=data.mode==='title',player=title?null:decode(data.player,true);
  const rivalsNext=title?[]:Array.isArray(data.rivals)&&data.rivals.length===3?data.rivals.map(r=>decode(r,false)):null;
  if(!title&&(!player||!rivalsNext||rivalsNext.some(r=>!r)||new Set(rivalsNext.map(r=>r.driver)).size!==3))return false;
  if(![data.camX,data.camY,data.zoom,data.shake,data.noticeTime].every(Number.isFinite)||!inRange(data.zoom,.7,1.3))return false;
  visualTheme=broomEligible&&data.visualTheme==='brooms'?'brooms':'cars';selected=selection;cup=nextCup;legacyCourse=oldCourse;trackIndex=data.trackIndex;time=data.time;score=Math.floor(data.score);high=Math.max(high,Math.floor(data.high),score);countdown=data.countdown;startSeed=data.startSeed;resetRandom(startSeed,data.rngCalls);
  p=player;rivals=rivalsNext;if(typeof fallenTrees!=='undefined')fallenTrees=treeSave.map(t=>({...t}));finishers=Array.isArray(data.finishers)?[...new Set(data.finishers.filter(v=>['YOU','ROWAN','EMBER','MOSS'].includes(v)))].slice(0,4):[];
  audioControls={gas:0,brake:0,steer:0};mode=data.mode==='playing'?'paused':data.mode;titleStage=mode==='title'?'intro':'garage';circuitChoice=!!cup;camX=data.camX;camY=data.camY;zoom=data.zoom;shake=clamp(data.shake,0,8);noticeTime=clamp(data.noticeTime,0,6);lastNotice=typeof data.lastNotice==='string'&&!/^MISSED CP/i.test(data.lastNotice)?data.lastNotice.slice(0,36):'';
  fx=Array.isArray(data.fx)?data.fx.filter(f=>f&&['x','y','vx','vy','life'].every(k=>inRange(f[k],-2000,2000))&&typeof f.color==='string'&&/^#[0-9a-f]{6}$/i.test(f.color)).slice(0,86).map(f=>({...f})):[];
  cache=null;marks=[];skidHeads.clear();surfaceFx.reset();menuX=menuY=0;menuSecondary=false;notify(true);return true;
 }
 function notify(force=false){if(disposed)return;const s=getState();rallyAudio.update(s);if(!onStateChange)return;const sig=JSON.stringify([s.mode,s.score,s.highScore,s.lap,s.position,Math.floor(s.speed/3),Math.floor(s.time*4),s.selectedCarIndex,s.trackIndex,s.cupMode,s.cupRound,Math.ceil(s.countdown),s.penalty,s.finishPosition,s.offroad,s.notice]);if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}}
 function selectCar(value){if(disposed||mode!=='title')return false;let i=typeof value==='string'?RALLY_CARS.findIndex(c=>c.id===value):Number(value);if(!Number.isInteger(i)||i<0||i>=RALLY_CARS.length)return false;selected=i;titleStage='garage';if(canvas&&!broomMode())loadRallyPreview(RALLY_CARS[i].id);notify(true);return true;}
 function cycleCar(delta=1){return selectCar(mod(selected+Math.sign(Number(delta)||1),RALLY_CARS.length));}
 function selectTrack(value){if(disposed||mode!=='title')return false;
  const isCup=value==='cup'||value===RALLY_TRACKS.length;let i=isCup?-1:typeof value==='string'?RALLY_SELECTABLE_TRACKS.findIndex(c=>c.id===({frost:'beach',ember:'desert'}[value]||value)):Number(value);
  if(!isCup&&(!Number.isInteger(i)||i<0||i>=RALLY_SELECTABLE_TRACKS.length))return false;
  titleStage='garage';if(isCup){cup=newCup(true);trackIndex=0;}else{cup=null;trackIndex=i;}circuitChoice=!!cup;legacyCourse=false;cache=null;notify(true);return true;}
 function cycleTrack(delta=1){const i=mod((cup?RALLY_SELECTABLE_TRACKS.length:trackIndex)+Math.sign(Number(delta)||1),RALLY_SELECTABLE_TRACKS.length+1);return selectTrack(i===RALLY_SELECTABLE_TRACKS.length?'cup':RALLY_SELECTABLE_TRACKS[i].id);}
 function nextGarageCourse(){return selectTrack(RALLY_SELECTABLE_TRACKS[mod(trackIndex+1,RALLY_SELECTABLE_TRACKS.length)].id);}
 function chooseFormat(circuit){circuitChoice=!!circuit;notify(true);return true;}
 function confirmStart(){if(disposed||mode!=='title')return false;if(titleStage==='intro'){titleStage='format';notify(true);return true;}if(titleStage==='format'){titleStage='garage';cup=circuitChoice?newCup(true):null;trackIndex=0;legacyCourse=false;cache=null;notify(true);return true;}return start();}
 function selectHeroAt(x,y){if(mode!=='title')return false;
  if(titleStage==='format'){if(y>=101&&y<=145&&x>=26&&x<=358){chooseFormat(x>=192);confirmStart();}return true;}
  if(titleStage!=='garage')return false;
  if(y>=137&&y<=202){const col=clamp(Math.floor(x/64),0,5),row=y>=165?1:0;return selectCar(row*CAR_GRID_COLS+col);}
  if(y>=52&&y<=137&&x>=296){if(!cup)nextGarageCourse();else{titleStage='format';circuitChoice=true;notify(true);}return true;}
  return y<203;
 }
 function announce(s,t=1.7){lastNotice=s;noticeTime=t;}
 function start(newSeed=baseSeed,keepCup=false){legacyCourse=!!(keepCup&&legacyCup());
  if(cup&&!keepCup){cup=newCup(cup.route==='modern-three');trackIndex=0;}
  if(disposed)return false;audioControls={gas:0,brake:0,steer:0};rallyAudio.beginRace();startSeed=Number(newSeed)||baseSeed;resetRandom(startSeed);const tr=track(),profile=car();
  mode='playing';titleStage='garage';time=score=shake=0;countdown=3.15;lastNotice='';noticeTime=0;finishers=[];rivals=[];fx=[];fallenTrees=[];marks=[];skidHeads.clear();surfaceFx.reset();
  p=makeRacer(profile,tr,-68,-18,'YOU');
  const options=RALLY_CARS.filter(c=>c.id!==profile.id);
  for(let i=0;i<3;i++){const kept=cup?.rivalProfiles?.[i],ix=kept?options.findIndex(c=>c.id===kept):Math.floor(random()*options.length),ai=options.splice(Math.max(0,ix),1)[0],lane=i===0?25:i===1?-25:25;
   const rival=makeRacer(ai,tr,i===0?-68:-15,lane,['ROWAN','EMBER','MOSS'][i]);rival.skill=[.78,.83,.75][i];rival.tempo=random()*TAU;rivals.push(rival);}
  if(cup&&!cup.rivalProfiles.length)cup.rivalProfiles=rivals.map(r=>r.profile);
  camX=p.x;camY=p.y;zoom=VIEW_ZOOM;stateSig='';notify(true);return true;
 }
 function restart(){if(cup&&['won','lost'].includes(mode)&&cup.results.length===cup.round+1&&cup.round<cup.total-1){cup.round++;trackIndex=cup.round;return start(startSeed+971,true);}return start(startSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){audioControls={gas:0,brake:0,steer:0};mode='paused';notify(true);return true;}if(!v&&mode==='paused'){rallyAudio.unlock();mode='playing';notify(true);return true;}return false;}
 function returnToTitle(){if(disposed)return false;mode='title';titleStage='garage';legacyCourse=false;if(cup){cup=newCup(cup.route==='modern-three');trackIndex=0;}p=null;rivals=[];fx=[];fallenTrees=[];marks=[];skidHeads.clear();surfaceFx.reset();menuX=menuY=0;menuSecondary=false;notify(true);return true;}
 function finish(r){
  if(r.finishTime!=null)return;
  r.finishTime=time+r.penalty;finishers.push(r.driver);r.vx*=.4;r.vy*=.4;
  if(r===p)announce('FINISH!',1.5);else if(rivals.every(o=>o.finishTime!=null)&&p.finishTime==null)announce('RIVALS FINISHED - KEEP RACING',2.5);
 }
 function finalisePlayer(){
  if(p.finishTime==null)return false;
  const place=1+rivals.filter(r=>r.finishTime!==null&&r.finishTime<p.finishTime-1e-6).length;
  p.finishPosition=place;mode=place===1?'won':'lost';
  score+=Math.max(500,6500-(place-1)*1650)+Math.max(0,Math.round(2400-p.finishTime*22-p.penalty*55));high=Math.max(high,score);
  onHighScore?.({score,highScore:high,time:p.finishTime,position:place,won:place===1});if(typeof recordCupRace==='function')recordCupRace();notify(true);return true;
 }
 function timeOut(){mode='lost';announce('TIME LIMIT');high=Math.max(high,score);onHighScore?.({score,highScore:high,time,position:standing(),won:false});if(typeof recordCupRace==='function')recordCupRace();notify(true);}
 function particles(x,y,color,n=4){
  for(let j=0;j<n&&fx.length<86;j++){const a=random()*TAU,v=10+random()*36;fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.28+random()*.23,color});}
 }
 function profileFor(r){
  const stats=statsFor(r.profile).stats;
  // Relative rival pace keeps even a big RV/ice-cream truck a winnable pick;
  // CPU still uses its own authored vehicle's grip and handling response.
  return r===p?stats:{...stats,speed:car().stats.speed*r.skill,accel:Math.min(stats.accel,car().stats.accel*.92)};
 }
 function aiInput(r){
  const tr=track(),s=tr.samples[r.hint],stats=profileFor(r),look=24+r.speed*.25;
  const aim=rallyPoint(tr,s.distance+look),lane=r.lane*(tr.terrain==='sky'?.64:(.99+.065*Math.sin(time*.6+r.tempo)));
  const target={x:aim.x+aim.normalX*lane,y:aim.y+aim.normalY*lane};
  const desired=Math.atan2(target.y-r.y,target.x-r.x)+PI/2,err=normalizeAngle(desired-r.heading);
  // Follow the road lookahead, reduce throttle on sharp angles, and physically
  // brake before a tight curve; AI obeys same velocity/grip/collision solver.
  const bend=Math.abs(normalizeAngle(aim.angle-s.angle));
  const targetSpeed=stats.speed*clamp(1-bend*.72,.56,1);
  return {steer:clamp(err*2.4,-1,1),gas:r.speed<targetSpeed?1:.36,brake:r.speed>targetSpeed+8||Math.abs(err)>1.15&&r.speed>stats.speed*.38?.55:0};
 }
 function impact(r,label,penalty,color,count=8){
  if(r.collisionCd>0)return;
  r.collisionCd=.6;r.collisions++;r.penalty+=penalty;r.cleanGates=0;r.draft=r.driftCharge=r.boost=0;
  if(r===p){shake=3.5;score=Math.max(0,score-35);announce(label);}
  particles(r.x,r.y,color,count);
 }
 function landscapeContacts(r,tr,near){
  const profile=statsFor(r.profile),fence=constrainRallyFence(r,profile,rallyWorld(tr));
  if(fence&&fence.speed>4)impact(r,'FENCE +0.4S',.4,'#f4d4a2',10);
  if(near.distance<tr.width*.5+3)return;
  for(const tree of worldLandscape().trees){
   if(Math.abs(r.x-tree.x)>43||Math.abs(r.y-tree.y)>43||fallenTrees.some(f=>f.id===tree.id))continue;
   const contact=rallyTreeContact(r,profile,tree);if(!contact)continue;
   const impactSpeed=r.vx*contact.x+r.vy*contact.y;
   if(impactSpeed>27&&(!broomMode()||r.boost>0)){
    const v=Math.hypot(r.vx,r.vy)||1;
    fallenTrees.push({id:tree.id,dx:r.vx/v,dy:r.vy/v,at:time});
    r.vx*=.63;r.vy*=.63;
    impact(r,tr.terrain==='desert'?'CACTUS DOWN +0.2S':'TREE DOWN +0.2S',.2,tr.terrain==='desert'?'#a4af71':'#e4b681',12);
    particles(tree.x,tree.y,tr.terrain==='snow'?'#e8ece4':tr.terrain==='amber'?'#d0a15e':tr.terrain==='desert'?'#82965b':'#9bb479',9);
   }else{
    r.x-=contact.x*(contact.overlap+.1);r.y-=contact.y*(contact.overlap+.1);
    if(impactSpeed>0){r.vx-=contact.x*impactSpeed*1.18;r.vy-=contact.y*impactSpeed*1.18;}
    if(impactSpeed>5)impact(r,'TREE +0.2S',.2,'#c2a27d',5);
   }
  }
  constrainRallyFence(r,profile,rallyWorld(tr));
 }
 function skid(r,input,dt){if(broomMode())return;
  const active=r.speed>28&&(input.brake>.38||r.drift>11||r.surface==='mud'&&r.drift>4)&&!r.offroad;
  if(!active){skidHeads.delete(r.driver);return;}
  const q=rallyChassis(statsFor(r.profile),r.heading),points=[-1,1].map(side=>({x:r.x-q.fx*q.halfLength*.62+q.rx*q.halfWidth*.76*side,y:r.y-q.fy*q.halfLength*.62+q.ry*q.halfWidth*.76*side}));
  const prev=skidHeads.get(r.driver);
  if(!prev){skidHeads.set(r.driver,points);return;}
  if(Math.hypot(prev[0].x-points[0].x,prev[0].y-points[0].y)<6)return;
  if(Math.hypot(prev[0].x-points[0].x,prev[0].y-points[0].y)<22){
   const color=r.surface==='mud'?'#503f31':'#313b3b';
   for(let i=0;i<2;i++)marks.push({a:prev[i],b:points[i],life:1.25,color,driver:r.driver});
   if(marks.length>220)marks.splice(0,marks.length-220);
  }
  skidHeads.set(r.driver,points);
 }
 function integrate(r,input,dt){
  const tr=track(),stats=profileFor(r);if(r.finishTime!=null){r.vx*=.93;r.vy*=.93;r.speed=Math.hypot(r.vx,r.vy);return;}
  const motionStart={x:r.x,y:r.y};r.collisionCd=Math.max(0,r.collisionCd-dt);r.padCooldown=Math.max(0,(r.padCooldown||0)-dt);
  let initialNear=nearestSample(tr,r,r.hint,14);if(!tr.bridge&&initialNear.distance>tr.width*.5+22)initialNear=nearestSample(tr,r);r.hint=initialNear.index;
  r.offroad=initialNear.distance>tr.width*.5-r.radius*.45;
  let speed=Math.hypot(r.vx,r.vy),turnScale=(.30+.70*clamp(speed/42,0,1))*(1-.24*clamp(speed/stats.speed,0,1));
  r.surface=rallySurface(tr,initialNear,r);
  const material=r.surface==='ice'?.69:r.surface==='leaves'?.86:r.surface==='gravel'?.84:r.surface==='mud'?.63:r.surface==='water'?.79:1;
  const ice=(tr.terrain==='snow'?.78:1)*material,turn=stats.turn*(r.offroad?.78:1);
  // Slipstream is earned by following a rival in the same corridor; careful
  // brake drifts earn a second route to a short acceleration advantage.
  if(r.boost>0)r.boost=Math.max(0,r.boost-dt);
  if(r===p){
   const ahead=rivals.some(other=>other.finishTime===null&&sameRallyDeck(tr,r,other)&&Math.abs(normalizeAngle(other.heading-r.heading))<.55&&Math.hypot(other.x-r.x,other.y-r.y)<88&&Math.hypot(other.x-r.x,other.y-r.y)>27&&(other.x-r.x)*Math.sin(r.heading)-(other.y-r.y)*Math.cos(r.heading)>14&&Math.abs((other.x-r.x)*Math.cos(r.heading)+(other.y-r.y)*Math.sin(r.heading))<22);
   r.draft=clamp(r.draft+(ahead&&input.gas>.65&&!r.offroad?.9:-.55)*dt,0,1);
   const charged=r.drift>12&&speed>43&&!r.offroad&&input.brake>.12&&Math.abs(input.steer)>.3;
   r.driftCharge=clamp(r.driftCharge+(charged?1.1:-.14)*dt,0,1);
   if((r.draft>=.98||r.driftCharge>=.98)&&!r.boost&&input.gas>.65){r.boost=1.45;r.draft=r.driftCharge=0;announce('SLIPSTREAM BOOST',1.5);}
  }
  // Brake steering provides a deliberate handbrake-style slip. Turning is
  // proportional to speed but remains controllable at parking speed.
  const reverseIntent=r===p&&input.reverseIntent&&input.brake>.5&&input.gas<.05;
  const reversing=longitudinal(r)<-.8||reverseIntent&&speed<3;
  const heavy=r.profile==='rv';
  const steer=heavy?(r.steerLag=lerp(r.steerLag||0,input.steer,1-Math.exp(-dt*5.2))):input.steer;
  const load=heavy?clamp(speed/stats.speed,0,1)*Math.abs(steer):0;
  if(heavy)r.bodyRoll=lerp(r.bodyRoll||0,-steer*clamp(speed/95,0,1),1-Math.exp(-dt*7));
  r.heading=normalizeAngle(r.heading+steer*(reversing?-1:1)*turn*turnScale*dt*(input.brake>.1&&!reversing?1.18:1)*(1-.16*load));
  const sx=Math.sin(r.heading),sy=-Math.cos(r.heading),rx=Math.cos(r.heading),ry=Math.sin(r.heading);
  let longitudinalSpeed=r.vx*sx+r.vy*sy,lateral=r.vx*rx+r.vy*ry;
  const maxSpeed=stats.speed*(r.offroad?.48*(stats.offroad||1):r.surface==='mud'?.86:r.surface==='water'?.93:1)*(r.boost>0?1.25:1),reverseMax=stats.speed*.30;
  if(longitudinalSpeed<0){
   if(reverseIntent)longitudinalSpeed=Math.max(-reverseMax,longitudinalSpeed-stats.accel*.53*dt);
   else longitudinalSpeed=Math.min(0,longitudinalSpeed+(input.gas>0?stats.accel*input.gas+20:35+input.brake*stats.brake)*dt);
  }else if(reverseIntent&&speed<3&&longitudinalSpeed<2)longitudinalSpeed=Math.max(-reverseMax,-stats.accel*.53*dt);
  else longitudinalSpeed=Math.max(0,longitudinalSpeed+stats.accel*input.gas*(r.boost>0?1.42:1)*dt-(input.brake*stats.brake+(input.gas>0?6:35)+longitudinalSpeed*.038)*dt);
  if(longitudinalSpeed>maxSpeed)longitudinalSpeed=Math.max(maxSpeed,longitudinalSpeed-(r.offroad?160:40)*dt);
  const grip=stats.grip*ice*(r.offroad?.62:1)*(input.brake>.1&&Math.abs(input.steer)>.25?.34:1)*(1-.28*load);
  lateral*=Math.exp(-grip*dt);r.drift=Math.abs(lateral);
  r.vx=sx*longitudinalSpeed+rx*lateral;r.vy=sy*longitudinalSpeed+ry*lateral;
  r.x+=r.vx*dt;r.y+=r.vy*dt;r.speed=Math.hypot(r.vx,r.vy);
  let near=nearestSample(tr,r,r.hint,14);if(!tr.bridge&&near.distance>tr.width*.5+22)near=nearestSample(tr,r);
  // The upper bridge has an actual side rail, preventing a racer from
  // cutting sideways onto the lower crossing while staying at deck height.
  if(tr.bridge&&rallyBridgeLevel(tr,{hint:near.index})){const n=near.sample,side=(r.x-n.x)*n.normalX+(r.y-n.y)*n.normalY,limit=tr.width*.5-r.radius*.75;if(Math.abs(side)>limit){const d=side-Math.sign(side)*limit;r.x-=n.normalX*d;r.y-=n.normalY*d;const lateral=r.vx*n.normalX+r.vy*n.normalY;if(lateral*d>0){r.vx-=n.normalX*lateral*1.25;r.vy-=n.normalY*lateral*1.25;if(Math.abs(lateral)>12)impact(r,'BRIDGE RAIL +0.2S',.2,'#c8b1db',7);}}}
  landscapeContacts(r,tr,near);
  near=nearestSample(tr,r,near.index,14);if(!tr.bridge&&near.distance>tr.width*.5+22)near=nearestSample(tr,r);r.hint=near.index;
  r.offroad=near.distance>tr.width*.5-r.radius*.45;r.surface=rallySurface(tr,near,r);r.speed=Math.hypot(r.vx,r.vy);
  // The physical outer fence replaces the invisible circular track barrier.
  // CPU only gets a recovery if it wandered off for a sustained time; players
  // can reverse into the open landscape and return without teleporting.
  if(r!==p&&near.distance>tr.width*.5+26)r.edgeClock+=dt;else r.edgeClock=Math.max(0,r.edgeClock-dt*2);
  if(r!==p&&r.edgeClock>1.6){
   const rp=near.sample;r.x=rp.x;r.y=rp.y;r.heading=rp.angle+PI/2;r.vx=rp.tangentX*12;r.vy=rp.tangentY*12;r.edgeClock=0;r.penalty+=2;
   r.lastDistance=rp.distance;near=nearestSample(tr,r,r.hint,14);
  }
  const pad=rallyBoostZone(tr,near,r),forward=r.vx*near.sample.tangentX+r.vy*near.sample.tangentY;
  if(pad<0)r.padZone=-1;
  if(pad>=0&&r.padZone!==pad&&r.padCooldown<=0&&forward>2&&longitudinalSpeed>1&&(input.gas>.05||forward>8)&&!reverseIntent){
   const impulse=Math.max(30,stats.speed*.22);
   r.padZone=pad;r.padCooldown=2.5;r.padBoosts=(r.padBoosts||0)+1;r.boost=Math.max(r.boost,1.35);
   r.vx+=near.sample.tangentX*impulse;r.vy+=near.sample.tangentY*impulse;r.speed=Math.hypot(r.vx,r.vy);
   if(r===p)announce('BOOST STRIP',1.3);particles(r.x,r.y,'#a4e8ba',7);
  }
  skid(r,input,dt);
  if(!broomMode())surfaceFx.emit(r,rallyChassis(statsFor(r.profile),r.heading),dt);
  if(r===p&&r.drift>17&&r.speed>65&&random()<.6)particles(r.x,r.y,'#c1c0aa',1);
  if(r.offroad&&r.speed>50&&random()<.25)particles(r.x,r.y,PALETTES[tr.terrain].shoulder,2);
  const beforeGate=r.nextGate,lap=rallyTrackProgress(r,tr,near,dt,motionStart,initialNear,rallyPoint,time);
  const gateNumber=r.laps*4+r.nextGate-1;
  if(r.nextGate<beforeGate&&!lap)r.cleanGates=0;
  if(gateNumber>(r.earnedGate||0)){r.earnedGate=gateNumber;if(r===p){r.cleanGates++;const reward=100+Math.min(90,r.cleanGates*10);score+=reward;high=Math.max(high,score);if(!lap)announce('BONUS GATE  +'+reward,1);}}
  if(lap){
   const lapTime=time-r.lastLap;r.lastLap=time;r.bestLap=Math.min(r.bestLap,lapTime);
   if(r===p){score+=350;high=Math.max(high,score);announce(r.laps===2?'FINAL LAP':r.laps===3?'FINISH!':'LAP '+r.laps+' COMPLETE');}
   if(r.laps>=RALLY_LAPS)finish(r);
  }
 }
 function collisions(){
  const all=[p,...rivals];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
   const a=all[i],b=all[j];if(a.finishTime!=null||b.finishTime!=null||!sameRallyDeck(track(),a,b))continue;
   const contact=rallyCarContact(a,b);if(!contact)continue;
   const {x:nx,y:ny,overlap:over}=contact;
   const am=statsFor(a.profile).stats.mass||1,bm=statsFor(b.profile).stats.mass||1,total=am+bm;
   a.x-=nx*(over+.03)*bm/total;a.y-=ny*(over+.03)*bm/total;b.x+=nx*(over+.03)*am/total;b.y+=ny*(over+.03)*am/total;
   const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
   if(closing>0){a.vx-=nx*closing*.52;a.vy-=ny*closing*.52;b.vx+=nx*closing*.48;b.vy+=ny*closing*.48;}
   if(a===p&&closing>8&&p.collisionCd<=0){p.collisionCd=.55;p.collisions++;p.penalty+=.25;p.cleanGates=0;p.draft=p.driftCharge=p.boost=0;score=Math.max(0,score-15);shake=2.8;announce('BUMP +0.25S');particles((a.x+b.x)/2,(a.y+b.y)/2,'#ffe0a0',8);}
  }
 }
 function step(dt,input){
  if(countdown>0){countdown=Math.max(0,countdown-dt);return;}
  time+=dt;noticeTime=Math.max(0,noticeTime-dt);if(noticeTime===0)lastNotice='';
  integrate(p,{...rallyInput(input),reverseIntent:!!input.secondary&&!input.fire&&!input.action},dt);for(const r of rivals)integrate(r,aiInput(r),dt);collisions();for(const r of [p,...rivals])constrainRallyFence(r,statsFor(r.profile),rallyWorld(track()));
  surfaceFx.tick(dt);for(const f of fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;}fx=fx.filter(f=>f.life>0);for(const m of marks)m.life-=dt;marks=marks.filter(m=>m.life>0);shake=Math.max(0,shake-dt*17);
  const ahead=Math.min(73,p.speed*.36)*(longitudinal(p)<-1?-.55:1),targetX=p.x+Math.sin(p.heading)*ahead,targetY=p.y-Math.cos(p.heading)*ahead;
  camX=lerp(camX,targetX,Math.min(1,dt*5));camY=lerp(camY,targetY,Math.min(1,dt*5));zoom=lerp(zoom,VIEW_ZOOM-.17*clamp(p.speed/profileFor(p).speed,0,1),Math.min(1,dt*2.7));
  if(finalisePlayer())return;if(time>=timeout*(track().extended&&!Number.isFinite(rules.timeout)?1.8:1)&&mode==='playing'&&p.finishTime==null&&(Number.isFinite(rules.timeout)||!rivals.every(r=>r.finishTime!=null)))timeOut();
 }
 function update(dt,input={}){
  if(disposed)return false;dt=clamp(Number(dt)||0,0,.125);
  if(mode==='title'){
   attract+=dt;
   if(titleStage==='intro')return true;
   if(titleStage==='format'){const d=Math.abs(input.x||0)>.5?Math.sign(input.x):0;if(d&&d!==menuX)chooseFormat(d>0);menuX=d;return true;}
   menuClock=Math.max(0,menuClock-dt);const x=Math.abs(input.x||0)>.5?Math.sign(input.x):0,y=Math.abs(input.y||0)>.5?Math.sign(input.y):0,s=!!input.secondary;
   // Four-way navigation tracks the real 2x6 grid; X changes track.
   const horizontal=!!x&&(!y||Math.abs(input.x||0)>=Math.abs(input.y||0));
   const vertical=!!y&&!horizontal,edge=horizontal?x!==menuX||menuY!==0:vertical?y!==menuY||menuX!==0:false;
   if((horizontal||vertical)&&(edge||menuClock<=0)){
    const row=Math.floor(selected/CAR_GRID_COLS),col=selected%CAR_GRID_COLS;
    selectCar(horizontal?row*CAR_GRID_COLS+mod(col+x,CAR_GRID_COLS):mod(row+y,2)*CAR_GRID_COLS+col);
    menuClock=edge?.42:.34;
   }
   if(s&&!menuSecondary){if(cup){titleStage='format';circuitChoice=true;menuX=0;notify(true);}else nextGarageCourse();}
   menuX=horizontal?x:0;menuY=vertical?y:0;menuSecondary=s;
   return true;
  }
  if(mode!=='playing')return false;
  audioControls=rallyInput(input);
  while(dt>0.000001&&mode==='playing'){const d=Math.min(DT,dt);step(d,input);dt-=d;}notify();return true;
 }
 function panel(x,y,w,h,color='#21352f'){rect(ctx,x,y,w,h,'#152322');rect(ctx,x+1,y+1,w-2,h-2,'#b69e70');rect(ctx,x+2,y+2,w-4,h-4,color);}
 function miniMap(tr,x,y,w,h,race=true){
  rect(ctx,x,y,w,h,'#1c302b');rect(ctx,x,y,w,1,'#a2b59b');rect(ctx,x,y+h-1,w,1,'#8a9f8a');const pad=6,scale=Math.min((w-2*pad)/(tr.bounds.width+tr.width),(h-2*pad)/(tr.bounds.height+tr.width)),cx=x+w/2,cy=y+h/2;
  const tx=a=>(a-tr.bounds.centerX)*scale+cx,ty=a=>(a-tr.bounds.centerY)*scale+cy;
  ctx.strokeStyle='#84958c';ctx.lineWidth=Math.max(2,tr.width*scale*.63);ctx.lineJoin='round';ctx.beginPath();
  tr.samples.forEach((s,i)=>i?ctx.lineTo(tx(s.x),ty(s.y)):ctx.moveTo(tx(s.x),ty(s.y)));ctx.closePath();ctx.stroke();
  const start=tr.samples[0];rect(ctx,tx(start.x)-2,ty(start.y)-2,4,4,'#f7e6ba');
  if(race&&p){for(const r of rivals)rect(ctx,tx(r.x)-1,ty(r.y)-1,3,3,'#e9b581');rect(ctx,tx(p.x)-2,ty(p.y)-2,5,5,'#faffc1');rect(ctx,tx(p.x)-1,ty(p.y)-1,3,3,'#74e4b2');}
 }
 function drawCarHUD(){
  const tr=track(),s=getState(),profile=car();
  rect(ctx,0,0,W,27,'#17282a');rect(ctx,0,26,W,2,'#c1ad7d');
  pixText(ctx,'LAP '+Math.min(RALLY_LAPS,p.laps+1)+'/'+RALLY_LAPS,8,4,'#f4e0b0');
  for(let i=0;i<3;i++)rect(ctx,55+i*8,4,6,7,i<p.laps?'#f3d68a':i===p.laps?'#76c8a7':'#394d4b');
  pixText(ctx,ordinal(standing())+' / 4',8,15,'#a6dcb8');
  pixText(ctx,broomMode()?rallyBroomName(selected):profile.name,93,4,'#f3d7a6');
  pixText(ctx,timeLabel(time+p.penalty),93,15,'#e0ede0');
  pixText(ctx,'SCORE '+String(score).padStart(5,'0'),376,4,'#ffe0a2',1,'right');
  pixText(ctx,'BEST '+String(high).padStart(5,'0'),376,15,'#a6c4bb',1,'right');
  miniMap(tr,302,32,77,57,true);
  rect(ctx,0,H-21,W,21,'#17282a');rect(ctx,0,H-22,W,1,'#b5a176');
  pixText(ctx,rallySpeedText(s),8,H-17,s.reversing?'#f7bd8a':'#f9e4b7');
  const fraction=clamp(s.speed/profile.stats.speed,0,1);
  for(let i=0;i<13;i++)rect(ctx,66+i*6,H-17,4,7,fraction>i/13?(p.boost>0?'#fbd882':p.offroad?'#df976b':'#87d3ac'):'#576467');
  pixText(ctx,'BOOST',158,H-18,'#e3d8b0');rect(ctx,197,H-18,70,7,'#455859');
  rect(ctx,198,H-17,68*(p.boost>0?p.boost/1.45:Math.max(p.draft,p.driftCharge)),5,p.boost>0?'#fbe086':'#8ed5cc');
  pixText(ctx,'A GAS  X BRAKE/REV',8,H-8,'#b5cdba');pixText(ctx,p.boost>0?'BOOSTING':'CLEAN '+p.cleanGates,155,H-8,'#b2d0b7');
  pixText(ctx,'GATE BONUS '+Math.min(3,p.nextGate-1),376,H-15,'#f6d899',1,'right');
  if(p.surface!=='road'&&!p.offroad)pixText(ctx,p.surface.toUpperCase(),296,H-8,'#ffd18e');
  if(lastNotice){panel(97,32,196,15);pixText(ctx,lastNotice,195,36,'#f9e0a7',1,'center');}
  if(p.offroad&&mode==='playing')pixText(ctx,'OFF ROAD',7,34,'#ffc88e');
  if(mode==='playing'){
   let row=0;
   for(const [i,name] of finishers.entries()){
    const r=rivals.find(v=>v.driver===name);
    if(!r||time-(r.finishTime-r.penalty)>4)continue;
    const yy=47+row++*20;panel(4,yy,84,19,'#263c3a');
    raceArt(ctx,{driver:r.driver,id:r.profile,x:17,y:yy+16,heading:PI/2,scale:.32});
    pixText(ctx,ordinal(i+1),32,yy+3,'#ffe2a4');pixText(ctx,riderName(r),32,yy+11,'#cbdcc6');
   }
   if(rivals.every(r=>r.finishTime!=null)&&!p.finishTime){panel(91,47,207,15);pixText(ctx,'FINISH YOUR '+Math.max(1,3-p.laps)+' LAP'+(p.laps===2?'':'S'),195,51,'#ffe0a7',1,'center');}
  }
 }
 function renderRacer(r,sx,sy,screen){
  if(broomMode()){broom().draw(ctx,{driver:r.driver,type:rallyBroomType(broomProfile(r.profile),r.driver),variant:broomProfile(r.profile),x:sx,y:sy,heading:r.heading,scale:.78*zoom/VIEW_ZOOM,time,boost:r.boost,speed:r.speed});if(r===p){rect(ctx,sx-4,sy+13,8,2,'#dcf4ab');rect(ctx,sx-2,sy+11,4,2,'#91e8af');}else if(r.finishTime==null)pixText(ctx,riderName(r),sx,sy-39,'#f6dca4',1,'center');return;}
  drawRallyBoostStreaks(ctx,r,rallyChassis(statsFor(r.profile),r.heading),screen,time);
  const scale=1.24*zoom/VIEW_ZOOM;let visible;if(r.profile==='rv'&&Math.abs(r.bodyRoll||0)>.025){ctx.save();ctx.translate(px(sx),px(sy));ctx.transform(1,0,(r.bodyRoll||0)*.075,1,0,0);visible=drawRallyCar(ctx,atlas,{id:r.profile,x:0,y:0,heading:r.heading,scale});ctx.restore();}else visible=drawRallyCar(ctx,atlas,{id:r.profile,x:sx,y:sy,heading:r.heading,scale});
  if(!visible){ctx.save();ctx.translate(px(sx),px(sy));ctx.rotate(r.heading);const visualScale=rallyVehicleScale(r.profile);if(visualScale!==1)ctx.scale(visualScale,visualScale);rect(ctx,-8,-13,16,26,statsFor(r.profile).color);rect(ctx,-6,-5,12,6,'#243e46');rect(ctx,-6,9,3,2,'#e89974');rect(ctx,3,9,3,2,'#e89974');ctx.restore();}
  if(r===p){
   // Ground-anchored indicator and arrow make the driver's exact model easy
   // to follow without painting over its native mesh/silhouette.
   if(r.boost>0){const art=rallyVehicleScale(r.profile),tail={x:sx-Math.sin(r.heading)*15*art,y:sy+Math.cos(r.heading)*11*art};rect(ctx,tail.x-2,tail.y-1,4,3,'#f8c26f');rect(ctx,tail.x-1,tail.y,2,2,'#fff3cc');}
   const yy=sy+15*rallyVehicleScale(r.profile);rect(ctx,sx-4,yy,8,2,'#dcf4ab');rect(ctx,sx-2,yy-2,4,2,'#91e8af');
  }else if(r.finishTime==null){pixText(ctx,r.driver,sx,sy-35,'#f6dca4',1,'center');}
 }
 function titleDraw(){
  if(titleStage!=='garage'){drawRallyOpening(ctx,{atlas,drawCar:broomMode()?(c,_a,r)=>raceArt(c,{...r,driver:({ 'court-car-2':'ROWAN','pickup-red':'EMBER','court-car-0':'MOSS'}[r.id])||'YOU',speed:70}):drawRallyCar,text:pixText,stage:titleStage,circuit:circuitChoice,time:attract,skin:visualTheme});return;}
  rect(ctx,0,0,W,H,'#233c35');
  for(let i=0;i<9;i++){const x=(i*58+attract*12)%430-30;line(ctx,x,0,x-58,H,'#2f4940',16);}
  rect(ctx,0,0,W,24,'#142a29');rect(ctx,0,23,W,2,'#d2b57b');pixText(ctx,broomMode()?'WILDBOUND BROOMSTICK RALLY':'WILDBOUND RALLY',9,5,'#ffe2a4',broomMode()?1:2);
  pixText(ctx,cup?cup.total+' RACES':track().extended?'LONG / 3 LAPS':'3 LAPS',377,8,'#d4dec1',1,'right');
  const profile=car(),stats=profile.stats,tr=track();
  panel(7,29,161,108,'#304c42');
  const design=broomMode()?rallyBroomDesign(selected):null;
  const angle=PI*.22+attract*.5;
  if(design){
   // Stable three-quarter native hand-on-handle pose, not a mounted
   // thumbnail. Keep the held broom clear of both head and panel edge.
   rect(ctx,13,44,149,82,'#29453e');rect(ctx,13,113,149,13,'#253c36');
   ctx.fillStyle='#1d332e';ctx.beginPath();ctx.ellipse(87,116,37,6,0,0,TAU);ctx.fill();
   if(!broom().drawCarry(ctx,{index:selected,x:87,y:80,heading:PI*1.25,maxWidth:135,maxHeight:83}))pixText(ctx,'LOADING RIDER',87,80,'#d9e5ca',1,'center');
   pixText(ctx,'YOUR RIDER',87,126,'#e6ce94',1,'center');
  }else if(!drawRallyShowroom(ctx,atlas,{id:profile.id,x:87,y:92,heading:angle}))pixText(ctx,'LOADING SHOWROOM',87,80,'#d9e5ca',1,'center');
  pixText(ctx,String(selected+1).padStart(2,'0')+'/'+RALLY_CARS.length,12,33,'#e9deb0');
  pixText(ctx,broomMode()?rallyBroomName(selected):profile.name,177,36,'#ffe1a1');pixText(ctx,design?design.family:profile.type,177,44,'#c7dcc7',1);
  const values=[['SPEED',stats.speed/216],['POWER',stats.accel/136],['GRIP',stats.grip/10.2],['BRAKE',stats.brake/195]];
  for(let i=0;i<values.length;i++){const [name,v]=values[i],yy=58+i*11;pixText(ctx,name,177,yy,'#d8debd');rect(ctx,219,yy,69,6,'#192f2c');rect(ctx,220,yy+1,67*v,4,design?design.accent:profile.color);}
  miniMap(tr,296,52,80,50,false);if(!cup)pixText(ctx,(trackIndex+1)+'/'+RALLY_SELECTABLE_TRACKS.length,373,94,'#f3d68a',1,'right');pixText(ctx,cup?'CIRCUIT - '+cup.total+' RACES':tr.name,177,108,'#f8dfac');pixText(ctx,cup?'FOREST / BEACH / DESERT':tr.subtitle,177,119,'#b5cdb7');
  pixText(ctx,cup?(cup.total===3?'TOTAL & AVG POINTS':'SHADOW / PRISM SKYWAY'):tr.tip||'FOLLOW THE RACING LINE',177,130,'#f4cf82');
  // Twelve unchanged profile slots use a car grid or native broom cards; selection
  // uses a larger preview above. Broom models have their own readable card labels.
  for(let i=0;i<RALLY_CARS.length;i++){
   const row=Math.floor(i/CAR_GRID_COLS),col=i%CAR_GRID_COLS,x=32+col*64,y=151+row*26;
   const sel=i===selected;
   if(design){
    const d=rallyBroomDesign(i);
    rect(ctx,x-29,y-11,58,25,sel?'#f1d39a':'#172e2d');rect(ctx,x-28,y-10,56,23,sel?'#54755f':'#2a4940');
    broom().drawIcon(ctx,{index:i,x,y:y-2,maxWidth:49,maxHeight:12});
    pixText(ctx,d.short,x,y+5,sel?'#fff2c3':'#c8d8bd',1,'center');
    rect(ctx,x-26,y+11,52,sel?2:1,d.accent);
   }else{
    rect(ctx,x-23,y-11,46,25,sel?'#dec28e':'#172e2d');rect(ctx,x-22,y-10,44,23,sel?'#516f58':'#2a4940');
    if(!raceArt(ctx,{id:RALLY_CARS[i].id,x,y:y+8,heading:PI*.22,scale:.46,preview:true})){rect(ctx,x-5,y-4,10,16,RALLY_CARS[i].color);rect(ctx,x-3,y-2,6,5,'#243949');rect(ctx,x-6,y-2,1,3,'#101d22');rect(ctx,x+5,y+6,1,3,'#101d22');}
    if(sel)rect(ctx,x-15,y+11,30,2,'#ffffb6');
   }
  }
  rect(ctx,0,203,W,13,'#152a28');pixText(ctx,broomMode()?(cup?'D-PAD BROOM / X FORMAT':'D-PAD BROOM / X COURSE'):cup?'D-PAD CAR GRID / X FORMAT':'D-PAD CAR GRID / X COURSE',7,206,'#e9e0ba');rect(ctx,258,204,123,11,'#546c50');rect(ctx,258,204,123,1,'#d7c385');pixText(ctx,cup?'A START CIRCUIT':'A START RACE',319,206,'#ffe8ac',1,'center');
 }
 function centerCard(title,sub,footer){
  panel(59,69,266,83,'#243f36');
  pixText(ctx,title,192,80,'#ffe1a0',2,'center');pixText(ctx,sub,192,109,'#d6e5c4',1,'center');pixText(ctx,footer,192,132,'#f6ebb9',1,'center');
 }
 function resultCard(){
  const roundDone=!!cup&&cup.results.length===cup.total,rows=cup?cupStandings():raceOrder();
  panel(26,30,332,159,'#243f36');
  pixText(ctx,cup?(roundDone?'CIRCUIT RESULTS':'RACE '+(cup.round+1)+' RESULTS'):p.finishPosition===1?'RACE WON':'RACE RESULTS',192,39,'#ffe1a0',2,'center');
  pixText(ctx,cup?'TOTAL / AVG':'FINISH TIME',337,59,'#b8d0bd',1,'right');
  for(const [i,row] of rows.entries()){
   const yy=70+i*21,player=row.driver==='YOU';
   rect(ctx,35,yy,314,18,player?'#456c54':i%2?'#1f3835':'#2c4940');
   pixText(ctx,ordinal(i+1),43,yy+5,['#ffe1a0','#d9e6ed','#dcab87','#b9d3c5'][i]);
   if(!raceArt(ctx,{driver:row.driver,id:row.profile||car().id,x:95,y:yy+13,heading:PI*.28,scale:.37})){rect(ctx,91,yy+2,9,13,statsFor(row.profile).color);rect(ctx,93,yy+4,5,4,'#243949');}
   pixText(ctx,riderName(row),111,yy+5,player?'#ffe1a0':'#d5e4cf');
   const local=cup?cup.results.at(-1)?.rows.find(r=>r.driver===row.driver):row;
   if(cup&&local)pixText(ctx,local.points?'+'+local.points:'DNF',225,yy+5,'#f3cb87');
   pixText(ctx,cup?row.points+' / '+(row.points/cup.results.length).toFixed(1):row.time!=null?timeLabel(row.time):'NOT FINISHED',337,yy+5,'#f3e1b6',1,'right');
  }
  const footer=cup&&!roundDone?'NEXT '+(legacyCup()?LEGACY_COURSES:RALLY_TRACKS)[cup.round+1]?.name+'  A CONTINUE':cup?'A RACE CUP AGAIN / X GARAGE':'A RACE AGAIN / X GARAGE';
  pixText(ctx,footer,192,165,'#f6ebb9',1,'center');
  if(cup&&roundDone)pixText(ctx,rows[0]?.driver==='YOU'?'YOU WIN THE CUP!':rows[0]?.driver+' WINS THE CUP',192,177,'#ffda7c',1,'center');
 }
 function draw(){
  if(disposed||!ctx)return false;ctx.save();ctx.imageSmoothingEnabled=false;
  if(mode==='title'){titleDraw();ctx.restore();return true;}
  const tr=track(),palette=PALETTES[tr.terrain],key=tr.id+':'+legacyCourse+':'+startSeed+':'+!!tiles+':'+visualTheme;
  if(!cache||cacheKey!==key){cache=buildMap(tr,tiles,startSeed,worldLandscape(),visualTheme);cacheKey=key;}
  rect(ctx,0,0,W,H,palette.deep);
  const offsetX=192-camX*zoom+Math.sin(time*95)*shake,offsetY=111-camY*zoom*YS;
  const screen=(x,y)=>({x:x*zoom+offsetX,y:y*zoom*YS+offsetY});
  if(cache){if(tr.extended){const sx=Math.max(0,Math.floor(-offsetX/zoom)),sy=Math.max(0,Math.floor(-offsetY/(zoom*YS))),ex=Math.min(cache.width,Math.ceil((W-offsetX)/zoom)),ey=Math.min(cache.height,Math.ceil((H-offsetY)/(zoom*YS)));if(ex>sx&&ey>sy)ctx.drawImage(cache,sx,sy,ex-sx,ey-sy,px(offsetX+sx*zoom),px(offsetY+sy*zoom*YS),px((ex-sx)*zoom),px((ey-sy)*zoom*YS));}else ctx.drawImage(cache,px(offsetX),px(offsetY),px(cache.width*zoom),px(cache.height*zoom*YS));}
  else {ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(zoom,zoom*YS);strokeTrack(ctx,tr,tr.width+7,palette.edge);strokeTrack(ctx,tr,tr.width,broomMode()?broomTrailPalette(palette).road:palette.road);if(!broomMode())strokeTrack(ctx,tr,2,palette.mark,0,[8,8]);ctx.restore();}
  for(const m of marks){const a=screen(m.a.x,m.a.y),b=screen(m.b.x,m.b.y);ctx.globalAlpha=.46*clamp(m.life/1.25,0,1);line(ctx,a.x,a.y,b.x,b.y,m.color,1);}
  ctx.globalAlpha=1;surfaceFx.draw(ctx,screen,{ground:true,zoom});
  const subjects=[...rivals,p].filter(r=>!rallyBridgeLevel(tr,r)).map(r=>({r,x:r.x,y:r.y}));
  for(const tree of worldLandscape().trees)subjects.push({tree,x:tree.x,y:tree.y});
  for(const a of subjects.sort((a,b)=>a.y-b.y)){
   const q=screen(a.x,a.y);if(q.x<-65||q.x>W+65||q.y<-65||q.y>H+65)continue;
   if(a.tree)drawRallyTree(ctx,a.tree,fallenTrees.find(f=>f.id===a.tree.id),{terrain:tr.terrain,x:q.x,y:q.y,zoom,ys:YS,time});
   else renderRacer(a.r,q.x,q.y,screen);
  }
  if(tr.bridge){
   ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(zoom,zoom*YS);const upperCenter=rallyPoint(tr,tr.bridge.center);if(!rallyBridgeLevel(tr,p)&&Math.hypot(p.x-upperCenter.x,p.y-upperCenter.y)<tr.width*.82)ctx.globalAlpha=.58;drawRallyBridge(ctx,tr);ctx.restore();
   for(const r of [...rivals,p].filter(r=>rallyBridgeLevel(tr,r)).sort((a,b)=>a.y-b.y)){const q=screen(r.x,r.y);if(q.x>-50&&q.x<W+50&&q.y>-50&&q.y<H+50)renderRacer(r,q.x,q.y,screen);}
  }
  surfaceFx.draw(ctx,screen,{ground:false,zoom});for(const f of fx){const q=screen(f.x,f.y);ctx.globalAlpha=clamp(f.life*4,0,1);rect(ctx,q.x,q.y,2,2,f.color);}ctx.globalAlpha=1;
  drawCarHUD();
  if(countdown>0&&mode==='playing'){const number=Math.ceil(countdown-.15);panel(164,79,56,50);pixText(ctx,number>0?String(number):'GO',192,91,'#fbe5a0',4,'center');}
  if(mode==='paused')centerCard('PAUSED','THE CIRCUIT IS WAITING','A TO RESUME');
  else if(mode==='won'||mode==='lost')resultCard();
  ctx.restore();return true;
 }
 function dispose(){rallyAudio.dispose();surfaceFx.reset();disposed=true;ctx=atlas=tiles=cache=null;fx=[];rivals=[];return true;}
 notify(true);
 return Object.freeze({getState,...(broomEligible?{cycleTheme}:{}),start,confirmStart,selectHeroAt,chooseFormat,restart,setPaused,returnToTitle,selectCar,cycleCar,selectTrack,cycleTrack,update,draw,dispose,assetsReady,snapshot,exportSave,importSave,inspectAudio:()=>rallyAudio.inspect(),inspectSurfaceFx:()=>surfaceFx.inspect(),getSkidMarks:()=>marks.map(m=>({...m,a:{...m.a},b:{...m.b}}))});
}
