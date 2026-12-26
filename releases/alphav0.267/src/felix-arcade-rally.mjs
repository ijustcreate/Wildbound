/**
 * Wildbound Rally: original arcade racer using all 13 real Wildbound cars.
 * Track spline/nearest sample/wrap/angle helpers vendored from Turbo Circuit
 * (c) 2026 James Barclay, MIT, pinned 1af73beec3ae179500792bb958b09d93da7deeeb.
 * docs/licenses/FELIX-ARCADE-RALLY-MIT.txt. No upstream art/audio or branding.
 */
import {TAU,clamp,lerp,mod,normalizeAngle,wrappedDelta,buildTrack,nearestSample,seededRandom} from './felix-arcade-rally-geometry.mjs';
import {RALLY_CARS,RALLY_CAR_ATLAS,drawRallyCar,loadRallyCarAtlas} from './felix-arcade-rally-car-art.mjs';
import {drawArcadeTile,loadArcadeTerrainAtlas} from './felix-arcade-sprite-art.mjs';
export {RALLY_CARS};
export const RALLY_WIDTH=384,RALLY_HEIGHT=216,RALLY_LAPS=3;
const W=384,H=216,DT=1/60,PI=Math.PI,px=Math.round,YS=.76,VIEW_ZOOM=1.12;
const TRACK_DEFS=[
 {id:'maple',name:'MAPLE CIRCUIT',terrain:'forest',subtitle:'Flowing forest lanes',width:106,points:[[270,120],[550,112],[695,205],[695,385],[550,510],[320,510],[146,410],[126,230]]},
 {id:'frost',name:'FROST PASS',terrain:'snow',subtitle:'Ice and sweeping curves',width:108,points:[[240,126],[482,110],[665,178],[708,350],[599,504],[401,486],[267,377],[132,438],[100,266]]},
 {id:'ember',name:'EMBERWOOD LOOP',terrain:'amber',subtitle:'Wide corners, quick straights',width:102,points:[[258,104],[474,102],[683,174],[714,330],[621,470],[443,511],[310,433],[160,495],[102,338],[127,195]]},
];
export const RALLY_TRACKS=Object.freeze(TRACK_DEFS.map(c=>Object.freeze(buildTrack({...c,samplesPerSegment:34}))));
const CAR_CHOICES=Object.freeze(RALLY_CARS.map((c,i)=>Object.freeze({id:c.id,label:c.name,title:c.name,description:c.type,index:i})));
const PALETTES={
 forest:{ground:'#647b55',grass:'#74865a',deep:'#425b46',shoulder:'#aa9970',road:'#6b6f6c',light:'#818681',edge:'#e2c99c',mark:'#e1d8b0',water:'#547d87',fence:'#78634a',tile:'grass',tile2:'grass2',prop:'pine',plant:'fern'},
 snow:{ground:'#859fa5',grass:'#b5c7c4',deep:'#66898d',shoulder:'#b5bec0',road:'#536b76',light:'#69808c',edge:'#e7ebda',mark:'#dceae3',water:'#4c7591',fence:'#7c8d93',tile:'grass3',tile2:'grass4',prop:'snow_pine',plant:'ice_crystal'},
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
function trackProgress(car,track,near,dt){
 const d=near.sample.distance,last=car.lastDistance,delta=wrappedDelta(last,d,track.totalLength);
 car.lastDistance=d;
 // Progress is earned on the road. Every physical lap must cross all three
 // ordered quarter-track gates before returning over the start line.
 if(near.distance>track.width*.5+6||Math.abs(delta)>Math.max(26,car.speed*dt*4+9)){return false;}
 car.progress+=delta;
 if(delta<=0)return false;
 const gateDistance=car.nextGate===4?0:track.totalLength*car.nextGate/4;
 const gap=mod(gateDistance-last,track.totalLength);
 if(gap<=delta+.001){
  if(car.nextGate===4){car.laps++;car.nextGate=1;return true;}
  car.nextGate++;
 }
 return false;
}
function makeRacer(profile,track,d,lane,driver){
 const sample=rallyPoint(track,d);
 return {profile:profile.id,driver,x:sample.x+sample.normalX*lane,y:sample.y+sample.normalY*lane,heading:sample.angle+PI/2,
  vx:0,vy:0,speed:0,hint:sample.index,lastDistance:mod(d,track.totalLength),progress:d,laps:0,nextGate:1,lastLap:0,bestLap:Infinity,
  offroad:false,edgeClock:0,collisionCd:0,penalty:0,collisions:0,drift:0,finishTime:null,finishPosition:0,radius:clamp(profile.native.w*.25*.49,8,12),lane};
}
function statsFor(id){return RALLY_CARS.find(c=>c.id===id)||RALLY_CARS[0];}
/** Ground footprint SAT: actual native model length/width, not a tiny circle.
 * The oblique sprite's above-ground roof can overlap naturally, but the chassis
 * may not interpenetrate. Returns a stable minimum separating vector. */
export function rallyCarContact(a,b){
 const shape=r=>{const profile=statsFor(r.profile),v=profile.native,h=r.heading||0;
  return {f:{x:Math.sin(h),y:-Math.cos(h)},r:{x:Math.cos(h),y:Math.sin(h)},hw:v.w*.25*.48,hl:v.h*.25*.435};};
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
function line(c,x,y,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(px(x),px(y));c.lineTo(px(x2),px(y2));c.stroke();}
function strokeTrack(c,track,width,color,offset=0,dashes=null){
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.setLineDash?.(dashes||[]);c.beginPath();
 track.samples.forEach((s,i)=>{const x=s.x+s.normalX*offset,y=s.y+s.normalY*offset;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();c.stroke();c.setLineDash?.([]);
}
function buildMap(track,tiles,seed){
 const p=PALETTES[track.terrain],sizeX=820,sizeY=625,c=imgCanvas(sizeX,sizeY);if(!c)return null;
 const pen=c.getContext('2d');pen.imageSmoothingEnabled=false;const random=seededRandom(seed);
 rect(pen,0,0,sizeX,sizeY,p.ground);
 // Broad blended biomes with authored micro-terrain clusters, not external art.
 for(let i=0;i<260;i++){const x=random()*sizeX,y=random()*sizeY;ellipse(pen,x,y,9+random()*30,7+random()*14,i%3?p.grass:p.deep);}
 if(tiles)for(let i=0;i<280;i++){
  const x=random()*sizeX,y=random()*sizeY;const n=nearestSample(track,{x,y});
  if(n.distance>track.width*.5+16){
   if(track.terrain==='snow')rect(pen,x,y,3+random()*8,2,p.grass);
   else if(i%3===0){for(let q=0;q<5;q++)rect(pen,x+(random()-.5)*14,y+(random()-.5)*8,1+random()*4,1,q%2?p.grass:p.deep);}
  }
 }
 // Tiny pond inside course, a uniquely Wildbound landmark with pixel banks.
 const pondX=397,pondY=302,nearPond=nearestSample(track,{x:pondX,y:pondY});
 const pondRadius=clamp(nearPond.distance-track.width*.5-15,12,65);
 ellipse(pen,pondX,pondY,pondRadius+5,(pondRadius+5)*.58,p.deep);ellipse(pen,pondX,pondY,pondRadius,pondRadius*.58,p.water);
 for(let j=0;j<16;j++){const x=pondX+(random()-.5)*pondRadius*1.5,y=pondY+(random()-.5)*pondRadius*.8;rect(pen,x,y,5+random()*9,1,'#91b6b5');}
 // Dark shoulder, pale verge, inner asphalt and center dashed stripe.
 strokeTrack(pen,track,track.width+22,p.deep);strokeTrack(pen,track,track.width+13,p.shoulder);strokeTrack(pen,track,track.width+3,p.edge);strokeTrack(pen,track,track.width-2,p.road);strokeTrack(pen,track,1.6,p.mark,0,[9,11]);
 for(const side of [-1,1])strokeTrack(pen,track,1.6,p.light,side*(track.width*.5-8));
 // Gravel on shoulders, varied road micro-clusters and tire streaks.
 for(let i=0;i<640;i++){
  const s=rallyPoint(track,random()*track.totalLength),offset=(random()-.5)*track.width*.91,x=s.x+s.normalX*offset,y=s.y+s.normalY*offset;
  rect(pen,x,y,1+Math.floor(random()*3),1,i%3?p.light:p.road);
 }
 for(let n=0;n<track.samples.length;n+=9){
  const s=track.samples[n];
  for(const side of [-1,1]){
   const x=s.x+s.normalX*side*(track.width*.5+6),y=s.y+s.normalY*side*(track.width*.5+6);
   rect(pen,x-2,y-2,4,4,n%18===0?'#eddfb9':'#a47d70');rect(pen,x-1,y-1,2,2,p.edge);
  }
 }
 // Native Alpine scenery outside the road buffer. A little directional
 // texture in the background respects racing visibility at native scale.
 const props=[];
 for(let i=0;i<115;i++){
  const x=16+random()*(sizeX-32),y=16+random()*(sizeY-32),near=nearestSample(track,{x,y});
  if(near.distance<track.width*.5+29||Math.hypot(x-pondX,y-pondY)<pondRadius+9)continue;
  props.push({x,y,large:i%3!==0,which:i%3});
 }
 props.sort((a,b)=>a.y-b.y);
 if(tiles)for(const d of props){
  const id=d.large?p.prop:p.plant,scale=d.large?(1.75+d.which*.26):1.1;
  ellipse(pen,d.x,d.y,10*scale,3*scale,'#455848');drawArcadeTile(pen,tiles,{id,x:d.x-8*scale,y:d.y-14*scale,scale});
 }
 // Sequential checkpoint bands; numbered gold pylons distinguish them from
 // normal road striping. Start/finish is a real checkerboard.
 for(let gate=0;gate<4;gate++){
  const s=rallyPoint(track,track.totalLength*gate/4),a=s.angle;pen.save();pen.translate(s.x,s.y);pen.rotate(a);
  if(gate===0){for(let i=0;i<2;i++)for(let j=0;j<Math.ceil(track.width/6);j++)rect(pen,-6+i*6,-track.width/2+j*6,6,6,(i+j)%2?'#273432':'#f2e6c7');}
  else {for(let j=-track.width/2;j<track.width/2;j+=9)rect(pen,-2,j,4,5,'#cbb57a');}
  rect(pen,-8,-track.width/2-7,16,5,gate===0?'#e6d5b0':'#e2b865');rect(pen,-8,track.width/2+2,16,5,gate===0?'#e6d5b0':'#e2b865');pen.restore();
 }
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
export function createWildboundRallyGame({canvas=null,seed=0x20ac2601,highScore=0,onStateChange=null,onHighScore=null,assets=null,rules={}}={}){
 const baseSeed=Number(seed)||0x20ac2601,timeout=Number.isFinite(rules.timeout)?clamp(rules.timeout,10,240):150;
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.cars||assets?.atlas||null,tiles=assets?.terrain||null,disposed=false,cache=null,cacheKey='',random=seededRandom(baseSeed);
 const pending=[];if(!atlas&&canvas)pending.push(loadRallyCarAtlas().then(a=>{if(!disposed)atlas=a;}));if(!tiles&&canvas)pending.push(loadArcadeTerrainAtlas().then(a=>{if(!disposed){tiles=a;cache=null;}}));
 const assetsReady=Promise.allSettled(pending);
 let mode='title',selected=0,trackIndex=0,time=0,score=0,high=Math.max(0,Math.floor(Number(highScore)||0)),countdown=3.15,p=null,rivals=[],finishers=[],fx=[],camX=0,camY=0,shake=0,menuX=0,menuY=0,menuSecondary=false,menuClock=0,stateSig='',attract=0,startSeed=baseSeed,lastNotice='',noticeTime=0;
 const track=()=>RALLY_TRACKS[trackIndex],car=()=>RALLY_CARS[selected];
 function standing(){if(!p)return 1;if(p.finishPosition)return p.finishPosition;if(p.finishTime!=null)return 1+rivals.filter(r=>r.finishTime!=null&&r.finishTime<p.finishTime).length;return 1+rivals.filter(r=>r.finishTime!=null||r.progress-r.penalty*100>p.progress-p.penalty*100+1).length;}
 function getState(){
  return {title:'WILDBOUND RALLY',mode,score,highScore:high,time,lap:p?.laps??0,totalLaps:RALLY_LAPS,position:standing(),totalRacers:4,
   speed:p?.speed??0,checkpoint:p?.nextGate??1,penalty:p?.penalty??0,bestLap:Number.isFinite(p?.bestLap)?p.bestLap:0,
   track:track().name,trackIndex,selectedCar:car().id,selectedCarIndex:selected,carName:car().name,totalCars:RALLY_CARS.length,
   choices:CAR_CHOICES,countdown:Math.max(0,countdown),
   finishPosition:p?.finishPosition||0,finishTime:p?.finishTime??0,collisions:p?.collisions??0,offroad:!!p?.offroad,notice:lastNotice};
 }
 function snapshot(){return {state:getState(),player:p?{...p}:null,rivals:rivals.map(r=>({...r})),camera:{x:camX,y:camY},finishers:[...finishers],track:track()};}
 function notify(force=false){if(disposed||!onStateChange)return;const s=getState(),sig=JSON.stringify([s.mode,s.score,s.highScore,s.lap,s.position,Math.floor(s.speed/3),Math.floor(s.time*4),s.selectedCarIndex,s.trackIndex,Math.ceil(s.countdown),s.penalty,s.finishPosition,s.offroad,s.notice]);if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}}
 function selectCar(value){if(disposed||mode!=='title')return false;let i=typeof value==='string'?RALLY_CARS.findIndex(c=>c.id===value):Number(value);if(!Number.isInteger(i)||i<0||i>=RALLY_CARS.length)return false;selected=i;notify(true);return true;}
 function cycleCar(delta=1){return selectCar(mod(selected+Math.sign(Number(delta)||1),RALLY_CARS.length));}
 function selectTrack(value){if(disposed||mode!=='title')return false;let i=typeof value==='string'?RALLY_TRACKS.findIndex(c=>c.id===value):Number(value);if(!Number.isInteger(i)||i<0||i>=RALLY_TRACKS.length)return false;trackIndex=i;cache=null;notify(true);return true;}
 function cycleTrack(delta=1){return selectTrack(mod(trackIndex+Math.sign(Number(delta)||1),RALLY_TRACKS.length));}
 function announce(s,t=1.7){lastNotice=s;noticeTime=t;}
 function start(newSeed=baseSeed){
  if(disposed)return false;startSeed=Number(newSeed)||baseSeed;random=seededRandom(startSeed);const tr=track(),profile=car();
  mode='playing';time=score=shake=0;countdown=3.15;lastNotice='';noticeTime=0;finishers=[];rivals=[];fx=[];
  p=makeRacer(profile,tr,-68,-18,'YOU');
  const options=RALLY_CARS.filter(c=>c.id!==profile.id);
  for(let i=0;i<3;i++){const ix=Math.floor(random()*options.length),ai=options.splice(ix,1)[0],lane=i===0?25:i===1?-25:25;
   const rival=makeRacer(ai,tr,i===0?-68:-15,lane,['ROWAN','EMBER','MOSS'][i]);rival.skill=[.78,.83,.75][i];rival.tempo=random()*TAU;rivals.push(rival);}
  camX=p.x;camY=p.y;stateSig='';notify(true);return true;
 }
 function restart(){return start(startSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';notify(true);return true;}if(!v&&mode==='paused'){mode='playing';notify(true);return true;}return false;}
 function returnToTitle(){if(disposed)return false;mode='title';p=null;rivals=[];fx=[];menuX=menuY=0;menuSecondary=false;notify(true);return true;}
 function finish(r){
  if(r.finishTime!=null)return;
  r.finishTime=time+r.penalty;finishers.push(r.driver);r.vx*=.4;r.vy*=.4;
  if(r===p)announce(r.penalty>0?'CHECKING FINAL TIME':'FINISH!',Math.max(1.5,r.penalty));
 }
 function finalisePlayer(){
  if(p.finishTime==null||time+1e-6<p.finishTime)return false;
  const place=1+rivals.filter(r=>r.finishTime!==null&&r.finishTime<p.finishTime-1e-6).length;
  p.finishPosition=place;mode=place===1?'won':'lost';
  score+=Math.max(500,6500-(place-1)*1650)+Math.max(0,Math.round(2400-p.finishTime*22-p.penalty*55));high=Math.max(high,score);
  onHighScore?.({score,highScore:high,time:p.finishTime,position:place,won:place===1});notify(true);return true;
 }
 function timeOut(){mode='lost';announce('TIME LIMIT');high=Math.max(high,score);onHighScore?.({score,highScore:high,time,position:standing(),won:false});notify(true);}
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
  const aim=rallyPoint(tr,s.distance+look),lane=r.lane*(.99+.065*Math.sin(time*.6+r.tempo));
  const target={x:aim.x+aim.normalX*lane,y:aim.y+aim.normalY*lane};
  const desired=Math.atan2(target.y-r.y,target.x-r.x)+PI/2,err=normalizeAngle(desired-r.heading);
  // Follow the road lookahead, reduce throttle on sharp angles, and physically
  // brake before a tight curve; AI obeys same velocity/grip/collision solver.
  const bend=Math.abs(normalizeAngle(aim.angle-s.angle));
  const targetSpeed=stats.speed*clamp(1-bend*.72,.56,1);
  return {steer:clamp(err*2.4,-1,1),gas:r.speed<targetSpeed?1:.36,brake:r.speed>targetSpeed+8||Math.abs(err)>1.15&&r.speed>stats.speed*.38?.55:0};
 }
 function integrate(r,input,dt){
  const tr=track(),stats=profileFor(r);if(r.finishTime!=null){r.vx*=.93;r.vy*=.93;r.speed=Math.hypot(r.vx,r.vy);return;}
  r.collisionCd=Math.max(0,r.collisionCd-dt);
  const initialNear=nearestSample(tr,r,r.hint,25);r.hint=initialNear.index;
  r.offroad=initialNear.distance>tr.width*.5-r.radius*.45;
  let speed=Math.hypot(r.vx,r.vy),turnScale=(.30+.70*clamp(speed/42,0,1))*(1-.24*clamp(speed/stats.speed,0,1));
  const ice=tr.terrain==='snow'?.78:1,turn=stats.turn*(r.offroad?.78:1);
  // Brake steering provides a deliberate handbrake-style slip. Turning is
  // proportional to speed but remains controllable at parking speed.
  r.heading=normalizeAngle(r.heading+input.steer*turn*turnScale*dt*(input.brake>.1?1.18:1));
  const sx=Math.sin(r.heading),sy=-Math.cos(r.heading),rx=Math.cos(r.heading),ry=Math.sin(r.heading);
  let longitudinal=r.vx*sx+r.vy*sy,lateral=r.vx*rx+r.vy*ry;
  const maxSpeed=stats.speed*(r.offroad?.54*(stats.offroad||1):1);
  longitudinal=Math.max(0,longitudinal+stats.accel*input.gas*dt-(input.brake*stats.brake+(input.gas>0?6:35)+longitudinal*.038)*dt);
  if(longitudinal>maxSpeed)longitudinal=Math.max(maxSpeed,longitudinal-(r.offroad?140:40)*dt);
  const grip=stats.grip*ice*(r.offroad?.62:1)*(input.brake>.1&&Math.abs(input.steer)>.25?.34:1);
  lateral*=Math.exp(-grip*dt);r.drift=Math.abs(lateral);
  r.vx=sx*longitudinal+rx*lateral;r.vy=sy*longitudinal+ry*lateral;
  r.x+=r.vx*dt;r.y+=r.vy*dt;r.speed=Math.hypot(r.vx,r.vy);
  const near=nearestSample(tr,r,r.hint,30);r.hint=near.index;
  if(near.distance>tr.width*.5+24){
   r.edgeClock+=dt;
   const dx=r.x-near.sample.x,dy=r.y-near.sample.y,len=Math.hypot(dx,dy)||1,limit=tr.width*.5+24;
   r.x=near.sample.x+dx/len*limit;r.y=near.sample.y+dy/len*limit;r.vx*=.68;r.vy*=.68;
   if(r.collisionCd<=0){r.collisionCd=.65;r.collisions++;r.penalty+=.4;if(r===p){shake=3.5;score=Math.max(0,score-35);announce('BARRIER +0.4S');particles(r.x,r.y,'#fde2a0',10);}}
  }else r.edgeClock=Math.max(0,r.edgeClock-dt*2);
  if(r.edgeClock>1.4){
   const rp=near.sample;r.x=rp.x;r.y=rp.y;r.heading=rp.angle+PI/2;r.vx=rp.tangentX*12;r.vy=rp.tangentY*12;r.edgeClock=0;r.penalty+=2;
   if(r===p){score=Math.max(0,score-75);announce('RECOVERED +2S');}
  }
  if(r===p&&r.drift>17&&r.speed>65&&random()<.6)particles(r.x,r.y,'#c1c0aa',1);
  if(r.offroad&&r.speed>50&&random()<.25)particles(r.x,r.y,PALETTES[tr.terrain].shoulder,2);
  const beforeGate=r.nextGate,lap=trackProgress(r,tr,near,dt);
  if(r===p&&r.nextGate!==beforeGate){score+=100;high=Math.max(high,score);if(!lap)announce('CHECKPOINT '+(r.nextGate-1)+'/3',1);}
  if(lap){
   const lapTime=time-r.lastLap;r.lastLap=time;r.bestLap=Math.min(r.bestLap,lapTime);
   if(r===p){score+=350;high=Math.max(high,score);announce(r.laps===2?'FINAL LAP':r.laps===3?'FINISH!':'LAP '+r.laps+' COMPLETE');}
   if(r.laps>=RALLY_LAPS)finish(r);
  }
 }
 function collisions(){
  const all=[p,...rivals];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
   const a=all[i],b=all[j];if(a.finishTime!=null||b.finishTime!=null)continue;
   const contact=rallyCarContact(a,b);if(!contact)continue;
   const {x:nx,y:ny,overlap:over}=contact;
   const am=statsFor(a.profile).stats.mass||1,bm=statsFor(b.profile).stats.mass||1,total=am+bm;
   a.x-=nx*(over+.03)*bm/total;a.y-=ny*(over+.03)*bm/total;b.x+=nx*(over+.03)*am/total;b.y+=ny*(over+.03)*am/total;
   const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
   if(closing>0){a.vx-=nx*closing*.52;a.vy-=ny*closing*.52;b.vx+=nx*closing*.48;b.vy+=ny*closing*.48;}
   if(a===p&&closing>8&&p.collisionCd<=0){p.collisionCd=.55;p.collisions++;p.penalty+=.25;score=Math.max(0,score-15);shake=2.8;announce('BUMP +0.25S');particles((a.x+b.x)/2,(a.y+b.y)/2,'#ffe0a0',8);}
  }
 }
 function step(dt,input){
  if(countdown>0){countdown=Math.max(0,countdown-dt);return;}
  time+=dt;noticeTime=Math.max(0,noticeTime-dt);if(noticeTime===0)lastNotice='';
  integrate(p,rallyInput(input),dt);for(const r of rivals)integrate(r,aiInput(r),dt);collisions();
  for(const f of fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;}fx=fx.filter(f=>f.life>0);shake=Math.max(0,shake-dt*17);
  const ahead=Math.min(62,p.speed*.27),targetX=p.x+Math.sin(p.heading)*ahead,targetY=p.y-Math.cos(p.heading)*ahead;
  camX=lerp(camX,targetX,Math.min(1,dt*5));camY=lerp(camY,targetY,Math.min(1,dt*5));
  if(finalisePlayer())return;if(time>=timeout&&mode==='playing'&&p.finishTime==null)timeOut();
 }
 function update(dt,input={}){
  if(disposed)return false;dt=clamp(Number(dt)||0,0,.125);
  if(mode==='title'){
   attract+=dt;menuClock=Math.max(0,menuClock-dt);const x=Math.abs(input.x||0)>.5?Math.sign(input.x):0,y=Math.abs(input.y||0)>.5?Math.sign(input.y):0,s=!!input.secondary;
   if(x&&x!==menuX)cycleCar(x);else if(x&&menuClock<=0){cycleCar(x);menuClock=.34;}
   if(y&&y!==menuY)cycleTrack(y);if(s&&!menuSecondary)cycleCar(1);
   if(x!==menuX)menuClock=.42;menuX=x;menuY=y;menuSecondary=s;
   return true;
  }
  if(mode!=='playing')return false;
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
  pixText(ctx,ordinal(standing())+' / 4',8,15,'#a6dcb8');
  pixText(ctx,profile.name,93,4,'#f3d7a6');
  pixText(ctx,timeLabel(time+p.penalty),93,15,'#e0ede0');
  pixText(ctx,'SCORE '+String(score).padStart(5,'0'),376,4,'#ffe0a2',1,'right');
  pixText(ctx,'BEST '+String(high).padStart(5,'0'),376,15,'#a6c4bb',1,'right');
  miniMap(tr,290,33,89,64,true);
  rect(ctx,0,H-15,W,15,'#17282a');
  pixText(ctx,String(Math.round(s.speed*.64)).padStart(3,'0')+' MPH',8,H-11,'#f9e4b7');
  rect(ctx,65,H-11,83,7,'#576467');rect(ctx,66,H-10,81*clamp(s.speed/profile.stats.speed,0,1),5,p.offroad?'#df976b':'#87d3ac');
  pixText(ctx,'A GAS X BRAKE/DRIFT',170,H-11,'#e1e3c6');
  pixText(ctx,'CP '+Math.min(3,p.nextGate-1)+'/3',376,H-11,'#f6d899',1,'right');
  if(lastNotice){panel(108,33,168,15);pixText(ctx,lastNotice,192,37,'#f9e0a7',1,'center');}
  if(p.offroad&&mode==='playing'){pixText(ctx,'OFF ROAD',7,34,'#ffc88e');}
 }
 function renderRacer(r,sx,sy){
  const scale=1.03;const visible=drawRallyCar(ctx,atlas,{id:r.profile,x:sx,y:sy,heading:r.heading,scale});
  if(!visible){ctx.save();ctx.translate(px(sx),px(sy));ctx.rotate(r.heading);rect(ctx,-8,-13,16,26,statsFor(r.profile).color);rect(ctx,-6,-5,12,6,'#243e46');rect(ctx,-6,9,3,2,'#e89974');rect(ctx,3,9,3,2,'#e89974');ctx.restore();}
  if(r===p){
   // Ground-anchored indicator and arrow make the driver's exact model easy
   // to follow without painting over its native mesh/silhouette.
   const yy=sy+15;rect(ctx,sx-4,yy,8,2,'#dcf4ab');rect(ctx,sx-2,yy-2,4,2,'#91e8af');
  }else if(r.finishTime==null){pixText(ctx,r.driver,sx,sy-35,'#f6dca4',1,'center');}
 }
 function titleDraw(){
  rect(ctx,0,0,W,H,'#233c35');
  for(let i=0;i<9;i++){const x=(i*58+attract*12)%430-30;line(ctx,x,0,x-58,H,'#2f4940',16);}
  rect(ctx,0,0,W,24,'#142a29');rect(ctx,0,23,W,2,'#d2b57b');pixText(ctx,'WILDBOUND RALLY',9,5,'#ffe2a4',2);
  pixText(ctx,'3 LAPS',377,8,'#d4dec1',1,'right');
  const profile=car(),stats=profile.stats,tr=track();
  panel(7,29,161,105,'#304c42');
  // Raised turntable and original 32-direction sprite. Full selected model
  // shown at 1.55x; the long native RV is never clipped by its carousel cell.
  ellipse(ctx,87,106,65,18,'#203432');ellipse(ctx,87,103,61,15,'#66816d');ellipse(ctx,87,101,56,12,'#3b5e50');
  const angle=PI*.22+attract*.5;
  drawRallyCar(ctx,atlas,{id:profile.id,x:87,y:92,heading:angle,scale:clamp(225/Math.max(profile.native.w,profile.native.h),1.33,2.35)});
  pixText(ctx,String(selected+1).padStart(2,'0')+' / '+RALLY_CARS.length,87,123,'#e9deb0',1,'center');
  pixText(ctx,profile.name,177,36,'#ffe1a1');pixText(ctx,profile.type,177,44,'#c7dcc7',1);
  const values=[['SPEED',stats.speed/216],['POWER',stats.accel/136],['GRIP',stats.grip/10.2],['BRAKE',stats.brake/195]];
  for(let i=0;i<values.length;i++){const [name,v]=values[i],yy=58+i*11;pixText(ctx,name,177,yy,'#d8debd');rect(ctx,219,yy,69,6,'#192f2c');rect(ctx,220,yy+1,67*v,4,profile.color);}
  miniMap(tr,296,52,80,50,false);pixText(ctx,tr.name,177,108,'#f8dfac');pixText(ctx,tr.subtitle,177,119,'#b5cdb7');
  // All 13 actual cars stay in the single visible roster; highlighted car
  // uses a larger preview above. The labels are supplied in the HUD readout.
  for(let i=0;i<RALLY_CARS.length;i++){
   const row=i<7?0:1,col=i<7?i:i-7,x=26+col*55+(row?27:0),y=151+row*26;
   const sel=i===selected;rect(ctx,x-23,y-11,46,25,sel?'#dec28e':'#172e2d');rect(ctx,x-22,y-10,44,23,sel?'#516f58':'#2a4940');
   drawRallyCar(ctx,atlas,{id:RALLY_CARS[i].id,x,y:y+6,heading:PI*.22,scale:RALLY_CARS[i].native.h>180?.38:.49});
   if(sel)rect(ctx,x-15,y+11,30,2,'#ffffb6');
  }
  rect(ctx,0,203,W,13,'#152a28');pixText(ctx,'LEFT/RIGHT CAR  UP/DOWN TRACK  X NEXT  A RACE',192,206,'#e9e0ba',1,'center');
 }
 function centerCard(title,sub,footer){
  panel(59,69,266,83,'#243f36');
  pixText(ctx,title,192,80,'#ffe1a0',2,'center');pixText(ctx,sub,192,109,'#d6e5c4',1,'center');pixText(ctx,footer,192,132,'#f6ebb9',1,'center');
 }
 function draw(){
  if(disposed||!ctx)return false;ctx.save();ctx.imageSmoothingEnabled=false;
  if(mode==='title'){titleDraw();ctx.restore();return true;}
  const tr=track(),palette=PALETTES[tr.terrain],key=tr.id+':'+startSeed+':'+!!tiles;
  if(!cache||cacheKey!==key){cache=buildMap(tr,tiles,startSeed);cacheKey=key;}
  rect(ctx,0,0,W,H,palette.ground);
  const offsetX=192-camX*VIEW_ZOOM+Math.sin(time*95)*shake,offsetY=110-camY*VIEW_ZOOM*YS;
  const screen=(x,y)=>({x:x*VIEW_ZOOM+offsetX,y:y*VIEW_ZOOM*YS+offsetY});
  if(cache){ctx.drawImage(cache,px(offsetX),px(offsetY),px(cache.width*VIEW_ZOOM),px(cache.height*VIEW_ZOOM*YS));}
  else {ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(VIEW_ZOOM,VIEW_ZOOM*YS);strokeTrack(ctx,tr,tr.width+7,palette.edge);strokeTrack(ctx,tr,tr.width,palette.road);strokeTrack(ctx,tr,2,palette.mark,0,[8,8]);ctx.restore();}
  for(const f of fx){const q=screen(f.x,f.y);ctx.globalAlpha=clamp(f.life*4,0,1);rect(ctx,q.x,q.y,2,2,f.color);}ctx.globalAlpha=1;
  for(const r of [...rivals,p].sort((a,b)=>a.y-b.y)){const q=screen(r.x,r.y);if(q.x>-50&&q.x<W+50&&q.y>-50&&q.y<H+50)renderRacer(r,q.x,q.y);}
  drawCarHUD();
  if(countdown>0&&mode==='playing'){const number=Math.ceil(countdown-.15);panel(164,79,56,50);pixText(ctx,number>0?String(number):'GO',192,91,'#fbe5a0',4,'center');}
  if(mode==='paused')centerCard('PAUSED','THE CIRCUIT IS WAITING','A TO RESUME');
  else if(mode==='won')centerCard('RACE WON',ordinal(p.finishPosition)+'  '+timeLabel(p.finishTime),'A RACE AGAIN');
  else if(mode==='lost')centerCard('RACE OVER',p.finishPosition?ordinal(p.finishPosition)+'  '+timeLabel(p.finishTime):'TIME LIMIT','A RACE AGAIN');
  ctx.restore();return true;
 }
 function dispose(){disposed=true;ctx=atlas=tiles=cache=null;fx=[];rivals=[];return true;}
 notify(true);
 return Object.freeze({getState,start,restart,setPaused,returnToTitle,selectCar,cycleCar,selectTrack,cycleTrack,update,draw,dispose,assetsReady,snapshot});
}
