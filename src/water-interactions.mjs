import {onCourt} from './maple-court.mjs';
import {courtVisualSurface,courtWaterVisualPaths} from './maple-water-visual.mjs';
import {transportEnabled,transportDrama} from './pixel-light-transport.mjs';
import {surfaceArmedSwim} from './swim-equipment.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {SCHLICK_WATER_GLSL} from './pixel-water-atmosphere.mjs';
import {drawSnowyOwl} from './snowy-owl-art.mjs';
import {stationHardscapeHeightAt,stationWaterBlocker} from './railway-station.mjs';
import {railwaySurface} from './railway-water.mjs';
import {waterAt,drawProp,propBase} from './environment.mjs';
import {actorRenderSize} from './render-settings.mjs';
import {drawFurniture,drawHouseCar} from './house-render.mjs';
import {drawHouseWall} from './house-architecture-art.mjs';
import {DecorationCache} from './render-lod.mjs';
import {drawBankReeds,forestDecor,waterBodyAt} from './forest.mjs';
import {wildWaterTileMask} from './wild-lands-art.mjs';
import {WaterCoverage} from './water-coverage.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {nativeWildBiome,nativeWildTile,nativeIceSnowEdges} from './wild-native-biomes.mjs';
import {nativeIceSpans} from './native-ice-art.mjs';
import {bridgeAt} from './terrain-support.mjs';
import {snowAt} from './ice-world.mjs';
import {beginWebGLProgram,readyWebGLProgram} from './webgl-program.mjs';
import {twilightSwimRenderOffset} from './wildbound-twilight-edge.mjs';
import {playerHunterPets} from './hunter-pets.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {controlledUnit,controlledUnitPresentation} from './controlled-unit.mjs';
import {beholderPetFlies} from './beholder-pet-flight.mjs';

const RIPPLE_LIMIT=8,RIPPLE_SECONDS=.92,STEP_DISTANCE=30,ICE_SHELF_CACHE_LIMIT=768;

const wet=(g,x,y)=>{
 const d=g.trainTest?.design;
 if(onCourt(g.trainTest))return ['water','shallow','floodbridge'].includes(courtVisualSurface(g,x,y));
 if(d?.wildLands&&!d.activeRoom)return wildLandsSurfaceAt(d,x,y)!=='grass'&&!stationHardscapeHeightAt(d,x,y);
 return ['water','shallow','floodbridge'].includes(waterAt(g,x,y));
};
const surfaceKey=(x,y,step)=>Math.floor(y/step)*32768+Math.floor(x/step);
export function bareIceAt(g,x,y){
 const t=g.trainTest,d=t?.design;
 if(onCourt(t))return false;
 if(!t)return waterAt(g,x,y)==='ice'&&snowAt(g,x,y)<.2;
 return !!(d?.wildLands&&!d.activeRoom&&nativeWildBiome(d,x,y)==='ice'&&wildLandsSurfaceAt(d,x,y)==='grass'&&
  !wildLandsPathAt(x,y)&&nativeWildTile(t,x,y)==='ice');
}
function iceShelfInterior(t,x,y,cache){
 const key=surfaceKey(x,y,32);
 if(cache.has(key))return cache.get(key);
 const edges=nativeIceSnowEdges(t,x,y);
 let interior=null;
 if(edges.some(Boolean)){
  interior=new Path2D();
  nativeIceSpans(x,y,edges,(left,row,width,level)=>{if(level>=2)interior.rect(x+left,y+row,width,2);});
 }
 if(cache.size>=ICE_SHELF_CACHE_LIMIT)cache.delete(cache.keys().next().value);
 cache.set(key,interior);
 return interior;
}
const stationRiverMasks=new WeakMap();
function stationRiverMask(d,x,y,blocked){
 const lake=d.station?.lake,key=[d.river.x,d.river.width,lake?.x,lake?.y,lake?.rx,lake?.ry].join(',');
 const prev=stationRiverMasks.get(blocked);
 if(prev?.key===key)return prev.path;
 let path=null;
 for(let row=0;row<32;row+=2){
  let start=-1;
  for(let col=0;col<=32;col+=2){
   const px=x+col+1,py=y+row+1;
   const water=col<32&&!blocked(px,py)&&railwaySurface(d,px,py)!=='grass';
   if(water&&start<0)start=col;
   if(!water&&start>=0){path??=new Path2D();path.rect(x+start,y+row,col-start,2);start=-1;}
  }
 }
 stationRiverMasks.set(blocked,{key,path});return path;
}
export function coversReflectionView(cached,key,left,top,width,height){
 return cached?.key===key&&left>=cached.left&&top>=cached.top&&
  left+width<=cached.right&&top+height<=cached.bottom&&
  cached.right-cached.left-width<=512&&cached.bottom-cached.top-height<=512;
}
function reflectionMasks(g,left,top,ww,hh,iceShelves){
 const path=new Path2D(),iceCells=new Set(),t=g.trainTest;
 if(onCourt(t)){
  const masks=courtWaterVisualPaths(g,{left,top,right:left+ww,bottom:top+hh});
  return {water:masks?.wet||null,ice:null,dry:null,iceCells,step:4};
 }
 const wilds=t?.design.wildLands&&!t.design.activeRoom;
 const coverage=wilds?new WaterCoverage():null;
 const pools=wilds?wildHomestead(t.design)?.pools||[]:g.house?.pools||[];
 const step=(g.generatedEnvironment||g.environment)==='swamp'&&!t?8:32;
 let hasWater=false,ice=null;
 for(let y=Math.floor(top/step)*step;y<top+hh;y+=step)for(let x=Math.floor(left/step)*step;x<left+ww;x+=step){
  const centerX=x+step/2,centerY=y+step/2;
  const material=wilds?null:waterAt(g,centerX,centerY);
  const blocked=t&&!wilds&&!t.design.activeRoom?stationWaterBlocker(t.design,x,y):null;
  if(wilds){
   const tile=wildWaterTileMask(x,y,t.design,t);
   if(tile){coverage.addRuns(tile.wetRuns);hasWater=true;}
  }else if(blocked){
   const tile=stationRiverMask(t.design,x,y,blocked);
   if(tile){path.addPath(tile);hasWater=true;}
  }else if(['water','shallow','floodbridge'].includes(material)&&
   !pools.some(p=>x+step>p.x&&x<p.x+p.w&&y+step>p.y&&y<p.y+p.h)){
   path.rect(x,y,step,step);hasWater=true;
  }
  if(wilds?bareIceAt(g,centerX,centerY):!t&&material==='ice'&&snowAt(g,centerX,centerY)<.2){
   ice??=new Path2D();
   const interior=wilds?iceShelfInterior(t,x,y,iceShelves):null;
   if(interior)ice.addPath(interior);
   else ice.rect(x,y,step,step);
   iceCells.add(surfaceKey(centerX,centerY,step));
  }
 }
 if(coverage&&hasWater)path.addPath(coverage.finish());
 for(const p of pools)if(p.x+p.w>left&&p.x<left+ww&&p.y+p.h>top&&p.y<top+hh){path.rect(p.x,p.y,p.w,p.h);hasWater=true;}
 const dry=ice&&hasWater?new Path2D():null;
 if(dry){dry.rect(left,top,ww,hh);dry.addPath(path);}
 return {water:hasWater?path:null,ice,dry,iceCells,step};
}
const fragment=`precision highp float;
varying vec2 uv;uniform sampler2D reflection;uniform float time;uniform float quality;
${SCHLICK_WATER_GLSL}
uniform float depthOptics;uniform sampler2D depthMap;
 uniform vec4 view;uniform vec4 swimmers[8];uniform vec4 headings[8];
uniform vec4 impacts[8];
void main(){
 vec2 world=view.xy+vec2(uv.x,1.-uv.y)*view.zw;
 vec2 q=floor(world/1.5)*1.5;
 float phase=q.y*.29+sin(q.x*.08+time*1.6)*1.2-time*2.8;
 vec2 shift=vec2(sin(phase)*1.6,-sin(q.x*.12+time*2.)*.6);
 float crest=0.,trough=0.;
 for(int i=0;i<8;i++){
  vec4 hit=impacts[i];if(hit.w<=0.)continue;
  float age=hit.z,energy=hit.w;
  float radius=4.+age*(22.+energy*25.);
  vec2 d=q-hit.xy;
  if(abs(d.x)>radius+7.||abs(d.y)>(radius+7.)*.58)continue;
  d.y/=.58;
  float r=length(d),edge=r-radius;
  float decay=(1.-age/.92)*energy;decay*=.65+decay*.35;
  float front=1.-smoothstep(.45,2.3,abs(edge));
  float back=1.-smoothstep(.55,2.6,abs(edge+3.2));
  shift+=vec2(d.x,d.y*.58)/max(r,1.)*(front-back)*decay*8.;
  crest=max(crest,front*decay*.38);
  trough=max(trough,back*decay*.22);
 }
 for(int i=0;i<8;i++){
  vec4 a=swimmers[i];if(a.z<.5)continue;
  vec2 d=q-a.xy;if(abs(d.x)>51.||abs(d.y)>31.)continue;
  d.y/=.55;float radius=length(d);
  float ringPhase=mod(time*10.+a.w,14.);
  float ring=abs(radius-(9.+ringPhase));
  float strength=(1.-ringPhase/14.)*.55;
  crest=max(crest,(1.-smoothstep(.45,1.4,ring))*strength);
  trough=max(trough,(1.-smoothstep(.3,1.3,abs(radius-10.5-ringPhase)))*strength*.5);
  vec2 dir=headings[i].xy;float behind=-dot(d,dir),cross=d.x*dir.y-d.y*dir.x,side=abs(cross);
  float moving=headings[i].z;
  float wedge=abs(side-(7.+behind*.36));
  float tail=smoothstep(0.,5.,behind)*(1.-smoothstep(18.,46.,behind));
  float wake=(1.-smoothstep(.6,2.2,wedge))*tail;
  float inner=(1.-smoothstep(.5,1.8,abs(side-5.-behind*.36)))*tail;
  float broken=.65+.35*step(.1,sin(behind*.7-time*7.));
  crest=max(crest,wake*moving*broken*.7);
  trough=max(trough,inner*moving*.45);
  shift+=vec2(dir.y,-dir.x*.55)*sign(cross)*(wake-inner)*moving*4.;
 }
 if(depthOptics>0.){
  float depth=texture2D(depthMap,uv).r;
  float broad=dot(q,vec2(.037,.061))-time*1.8;
  float drama=step(1.5,depthOptics);
  shift*=mix(mix(.64,1.45,depth),mix(.85,2.7,depth),drama);
  shift+=depth*vec2(mix(2.5,8.,drama)*sin(broad),mix(1.15,3.8,drama)*cos(broad*.71));
 }
 float limit=depthOptics>1.5?18.:10.;
 vec2 offset=clamp(shift,vec2(-limit),vec2(limit))*vec2(1.,-1.)/view.zw;
 vec4 reflected=texture2D(reflection,uv+offset);
 float bands=.72+.28*step(.2,sin(phase*1.8));
 vec3 color=mix(reflected.rgb,vec3(.12,.43,.48),.25);float alpha=reflected.a*.32*bands;
 if(quality>0.){
  // Use the actual clipped mirrored donor image. Ripple normals and the
  // projected camera direction modulate its reflectance; no full scene copy.
  vec3 normal=normalize(vec3(-.25*cos(phase),-.35*sin(q.x*.12+time*2.),1.));
  vec3 eye=normalize(vec3(.0,.65+(1.-uv.y)*.28,.72));
  float f=waterFresnel(dot(normal,eye));
  float enhanced=clamp(.27+f*2.5,.27,.68);
  alpha=reflected.a*mix(.32,enhanced,quality*.5)*bands;
  color=mix(reflected.rgb,vec3(.12,.43,.48),mix(.25,.16+.10*(1.-f),quality*.5));
 }
 if(trough>alpha){color=vec3(.04,.25,.32);alpha=trough;}
 if(crest>alpha){color=mix(vec3(.26,.66,.69),vec3(.71,.91,.85),step(.45,crest));alpha=crest;}
 gl_FragColor=vec4(color,alpha);
}`;

export class WaterInteractionRenderer{
 constructor(){
  this.frame=-1;this.failed=false;this.props=new DecorationCache(4*1024*1024);
  this.contacts=new WeakMap();this.seenSplashEffects=new WeakSet();this.impactSlots=new Float64Array(RIPPLE_LIMIT*4);this.impactUniforms=new Float32Array(RIPPLE_LIMIT*4);
  this.impactIndex=0;this.swimmerPositions=new Float32Array(32);this.swimmerHeadings=new Float32Array(32);
  this.iceShelves=new Map();
  this.stats={mode:'uninitialized',donors:0,swimmers:0};
 }
 addImpact(x,y,time,strength){
  const index=this.impactIndex*4,slots=this.impactSlots;
  slots[index]=x;slots[index+1]=y;slots[index+2]=time;slots[index+3]=strength;
  this.impactIndex=(this.impactIndex+1)%RIPPLE_LIMIT;
 }
 collectImpacts(g,visible){
  const now=g.time||0;
  // Actual contact splash effects supply the water-surface impact even for a
  // fall that does not use landTime. Effects are consumed once per renderer.
  const effectList=g.effects||[];let collected=0;
  for(let i=effectList.length-1;i>=Math.max(0,effectList.length-128)&&collected<RIPPLE_LIMIT;i--){
   const p=effectList[i],age=(p.duration||1)-p.life;
   if(p.particle!=='jump-splash'||age<0||age>=RIPPLE_SECONDS||this.seenSplashEffects.has(p)||!visible(p,58,34)||!wet(g,p.x,p.y))continue;
   this.seenSplashEffects.add(p);this.addImpact(p.x,p.y,now-age,p.waterImpact??1);collected++;
  }
  for(const a of g.players||[]){
   let previous=this.contacts.get(a);
   const offFoot=beholderPetFlies(a.controlledFollowerId!=null?controlledUnit(g,a):a)||a.room||a.hp<=0||a.vehicleId||a.trainRide||a.trainDeck||a.pirateRide||a.playLogId||a.broomMount||a.wingHover||
    a.groundHeight>0||a.trainGround>0||!g.trainTest&&bridgeAt(g,a.x,a.y)&&!a.underBridge;
   const grounded=!offFoot&&!(a.jumpHeight>0),wading=grounded&&!a.swimming;
   const landTime=a.landTime||0;
   const landing=grounded&&(a.diveDepth||0)<=.12&&landTime>0&&(!previous||landTime>previous.landTime);
   if(landing&&visible(a,58,34)){
    const splash=(g.effects||[]).findLast(p=>p.particle==='jump-splash'&&p.seed===(a.id||0)&&p.life>.72&&
     Math.hypot(p.x-a.x,p.y-a.y)<20);
    const x=splash?.x??a.x,y=splash?.y??a.y;
    if(!splash&&wet(g,x,y))this.addImpact(x,y,now-Math.max(0,.22-landTime),1);
   }
   let distance=0,side=previous?.side??1;
   if(wading&&previous?.wading&&!landing&&now-previous.time<.24){
    const dx=a.x-previous.x,dy=a.y-previous.y,travel=Math.hypot(dx,dy);
    if(travel<80){
     distance=previous.distance+travel;
     if(distance>=STEP_DISTANCE&&travel){
      const fraction=(STEP_DISTANCE-previous.distance)/travel;
      const x=previous.x+dx*fraction-dy/travel*side*2,y=previous.y+dy*fraction+dx/travel*side*2;
      if(visible({x,y},58,34)&&wet(g,x,y)&&(g.trainTest||!bridgeAt(g,x,y)))this.addImpact(x,y,now,.54);
      distance%=STEP_DISTANCE;side=-side;
     }
    }
   }
   if(!previous){previous={};this.contacts.set(a,previous);}
   previous.x=a.x;previous.y=a.y;previous.time=now;previous.wading=wading;previous.landTime=landTime;previous.distance=distance;previous.side=side;
  }
  let landings=0,steps=0;
  const uniforms=this.impactUniforms,slots=this.impactSlots;
  uniforms.fill(0);
  for(let i=0,next=0;i<slots.length;i+=4){
   const age=now-slots[i+2],strength=slots[i+3];
   if(!strength||age<0||age>=RIPPLE_SECONDS)continue;
   uniforms[next++]=slots[i];uniforms[next++]=slots[i+1];uniforms[next++]=age;uniforms[next++]=strength;
   if(strength!==.54)landings++;else steps++;
  }
  return {landings,steps};
 }
 initSource(){
  this.source=document.createElement('canvas');this.source.width=512;this.source.height=384;this.pen=this.source.getContext('2d');
 }
 beginShader(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)throw Error('Water interactions WebGL unavailable');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.pendingProgram=null;this.failed=true;this.stats.mode='fallback';});
  const vertex='attribute vec2 position;varying vec2 uv;void main(){uv=(position+1.)*.5;gl_Position=vec4(position,0,1);}';
  return {canvas,gl,link:beginWebGLProgram(gl,vertex,fragment)};
 }
 finishShader({canvas,gl},program){
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  this.depthTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.depthTexture);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([128]));gl.uniform1i(gl.getUniformLocation(program,'depthMap'),1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  this.uniforms=Object.fromEntries(['time','quality','depthOptics','view','swimmers[0]','headings[0]','impacts[0]'].map(key=>[key,gl.getUniformLocation(program,key)]));
  this.canvas=canvas;this.gl=gl;
 }
 prepareShader(){
  try{
   this.pendingProgram??=this.beginShader();
   const program=readyWebGLProgram(this.pendingProgram.gl,this.pendingProgram.link);
   if(!program)return false;
   this.finishShader(this.pendingProgram,program);
   this.pendingProgram=null;
   return true;
  }catch(error){this.pendingProgram=null;this.failed=true;console.warn(error.message);return false;}
 }
 draw(c,g,renderer,w,h,paintWaterDonors){
  const cam=renderer.camera,ww=w/cam.zoom,hh=h/cam.zoom,left=cam.x-ww/2,top=cam.y-hh/2;
  if(cam.zoom<.4)return;
  // One shared low-resolution reflection/wake surface, at most 24 refreshes/sec.
  const design=g.trainTest?.design;
  if(this.world!==g||this.design!==design||this.terrain!==g.terrain||this.room!==design?.activeRoom){
   this.world=g;this.design=design;this.terrain=g.terrain;this.room=design?.activeRoom;this.frame=-1;this.props=new DecorationCache(4*1024*1024);
   this.contacts=new WeakMap();this.impactSlots.fill(0);this.impactIndex=0;
   this.iceShelves.clear();this.wildMasks=null;this.depthKey=null;
  }
  const quality=pixelLightQuality(g),optics=quality.water,hz=optics&&(optics===1||globalThis.wildboundHandheld?.enabled)?18:24;
  const depthOptics=transportEnabled('refraction',quality)?(transportDrama(quality)?2:1):0;
  const key=[optics,depthOptics,Math.floor((g.time||0)*hz),Math.floor(cam.x/64),Math.floor(cam.y/64),cam.zoom,w,h,g.seed,g.generatedEnvironment,onCourt(g.trainTest)?'court':'wilds',design?.activeRoom,Math.round((g.snowDepth||0)*32)].join(':');
  const shaderReady=this.pendingProgram&&!this.failed&&this.prepareShader();
  if(key!==this.frame||shaderReady){
   const wild=design?.wildLands&&!design.activeRoom;
   const pools=wild&&wildHomestead(design)?.pools;
   // The mask is in world space. The reflection texture and impact uniforms
   // stay aligned to the exact camera even while reusing nearby coverage.
   // The moving divider changes pane dimensions every frame. Only the
   // world rectangle needs to cover the new view, not match its size.
   const maskKey=wild?[onCourt(g.trainTest)?'maple-court':'wilds',g.seed,g.trainTest.grassSeed,...(pools||[]).flatMap(p=>[p.x,p.y,p.w,p.h])].join(':'):null;
   const cached=this.wildMasks,pad=128;
   let masks;
   if(wild&&coversReflectionView(cached,maskKey,left,top,ww,hh)){
    masks=cached.masks;
   }else if(wild){
    masks=reflectionMasks(g,left-pad,top-pad,ww+2*pad,hh+2*pad,this.iceShelves);
    this.wildMasks={key:maskKey,left:left-pad,top:top-pad,right:left+ww+pad,bottom:top+hh+pad,masks};
   }else masks=reflectionMasks(g,left,top,ww,hh,this.iceShelves);
   this.mask=masks.water;this.iceMask=masks.ice;this.dryMask=masks.dry;
   if(!this.mask&&!this.iceMask){this.frame=key;this.stats={mode:'off',donors:0,swimmers:0,landings:0,steps:0,iceTiles:0};return;}
   if(this.mask&&!this.gl&&!this.pendingProgram&&!this.failed)this.prepareShader();
   const water=!!this.mask,waterShader=water&&this.gl&&!this.failed;
   if(!this.source)this.initSource();
   const pc=this.pen;pc.setTransform(1,0,0,1,0,0);pc.clearRect(0,0,512,384);pc.setTransform(512/ww,0,0,384/hh,-left*512/ww,-top*384/hh);pc.imageSmoothingEnabled=false;
   const visible=({x,y},half,depth)=>x+half>left&&x-half<left+ww&&y+depth>top&&y-depth<top+hh;
   const waterSamples=new Map();
   const sampledSurface=(x,y)=>{
    if(this.iceMask&&masks.iceCells.has(surfaceKey(x,y,masks.step)))return true;
    if(!water)return false;
    const col=Math.floor(x/4),row=Math.floor(y/4),sample=row*32768+col;
    if(!waterSamples.has(sample))waterSamples.set(sample,wet(g,col*4+2,row*4+2));
    return waterSamples.get(sample);
   };
   const nearSurface=(a,half,depth,direction)=>[2,depth*.2,depth*.48,depth*.8].some(d=>[0,-.55,.55,-.9,.9].some(side=>sampledSurface(a.x+side*half,a.y+d*direction)));
   let donors=0;
   const kinds={};
   const mirror=(a,half,depth,kind,draw)=>{
    if(!visible(a,half,depth))return;
    const direction=nearSurface(a,half,depth,1)?1:kind!=='actor'&&nearSurface(a,half,depth,-1)?-1:0;
    if(!direction)return;
    // Cast from the prop's ground contact into water even on the near bank.
    const scale=-.6*direction;
    pc.save();pc.beginPath();pc.rect(a.x-half,direction>0?a.y:a.y-depth,half*2,depth);pc.clip();
    pc.translate(0,a.y*(1-scale));pc.scale(1,scale);pc.__rainHaloExcluded=true;try{draw(pc);}finally{pc.__rainHaloExcluded=false;pc.restore();}
    donors++;kinds[kind]=(kinds[kind]||0)+1;
   };
   if(water&&paintWaterDonors){
    // Large moving structures use the same low-resolution source and shoreline clip.
    pc.save();pc.clip(this.mask);
    const painted=paintWaterDonors(pc,{left,top,right:left+ww,bottom:top+hh},mirror);
    pc.restore();
    for(const [kind,count] of Object.entries(painted)){
     if(count){kinds[kind]=count;donors++;}
    }
   }
   // The native art and the player share the same ripple texture and water mask.
   if(!g.trainTest&&(g.generatedEnvironment||g.environment)==='forest'){
    for(const p of forestDecor(g).banks){
     if(donors>=8)break;
     if(p.kind==='reeds'&&visible(p,25,25)&&waterBodyAt(g,p.x,p.y)==='natural')mirror(p,25,25,p.kind,pen=>drawBankReeds(pen,p,g.time,g));
    }
   }
   const scenery=g.trainTest?g.scenery:renderer.decor||g.scenery;
   const library=renderer.assets.library;
   for(const p of scenery||[]){
    if(donors>=32)break;
    if(p.depleted||p.destroyed||p.overhead||p.cut&&!p.charred)continue;
    const base=propBase(p),size=p.size||40,half=Math.min(160,Math.max(16,size*.65,(p.width||0)/2)),depth=Math.min(180,Math.max(12,size*.83));
    mirror(base,half,depth,p.kind,pen=>this.props.draw(pen,p,library?.[p.kind]?0:1,context=>{
     if(!drawProp(context,p,g.time,g,{dynamicShadows:true,spriteLibrary:library}))renderer.assets.draw(context,p.kind,p.x,p.y,p.size);
    }));
   }
   for(const f of g.house?.furniture||[])if(donors<32&&!f.destroyed&&!f.stationDecor)mirror({x:f.x+f.w/2,y:f.y+f.h},f.w/2+8,40,f.kind,pen=>drawFurniture(pen,f,g));
   for(const b of g.house?.walls||[])if(donors<32&&!b.destroyed&&b.kind!=='fence')mirror({x:b.x+b.w/2,y:b.y+b.h},b.w/2+8,30,'wall',pen=>drawHouseWall(pen,b));
   for(const v of g.house?.vehicles||[])if(donors<32)mirror(v,75,60,'vehicle',pen=>drawHouseCar(pen,v,g));
   const owners=(g.players||[]).filter(player=>!player.room);
   for(const owl of g.stationOwls||[]){
    if(owl.hidden||owl.controlledBy||!owners.some(p=>p.id===owl.owner))continue;
    mirror(owl,42,46+(owl.owlHeight||0),'companion',pen=>drawSnowyOwl(pen,owl,g.time,38,{reflection:true}));
   }
   const hunterCompanions=new Map(owners.flatMap(owner=>playerHunterPets(owner).map(pet=>[pet,owner])));
   const sharedCompanions=new Set([...(g.followers||[]),...(g.villageFollowers||[]),...(g.ghosts||[]).filter(actor=>actor.pet),
    ...(g.enemies||[]).filter(actor=>actor.heroFollower)]);
   const actors=[...(g.players||[]),...(g.enemies||[])].filter(a=>
    !hunterCompanions.has(a)&&!sharedCompanions.has(a)&&!a.hunterPet&&!a.room&&a.hp>0&&visible(a,60,68)&&!twilightSwimRenderOffset(a));
   for(const a of actors.slice(0,16))mirror(a,52,66,'actor',pen=>{const actor={...a,isPlayer:(g.players||[]).includes(a)},shown=a.swimming?{...actor,y:a.y+20,groundHeight:0,equipment:{...a.equipment,...(surfaceArmedSwim(actor)?{}:{hand1:null,hand2:null}),cape:null}}:actor;renderer.animator.draw(pen,shown,g.time,actorRenderSize(actor));});
   for(const pet of new Set([...hunterCompanions.keys(),...sharedCompanions])){
    if(!Number.isFinite(pet.x)||!Number.isFinite(pet.y)||pet.hp<=0||pet.room||pet.trainRide||
       pet.trainDeck||pet.pirateRide||twilightSwimRenderOffset(pet))continue;
    const owner=hunterCompanions.get(pet);
    const lift=pet.owlVariant?pet.owlHeight||0:(pet.roostHeight||0)+(pet.jumpHeight||0)+(pet.groundHeight||0);
    mirror(pet,48,Math.max(52,32+lift),'companion',pen=>{
     if(pet.spiritGhost){pen.globalAlpha*=.78;pen.filter='sepia(.6) hue-rotate(155deg) saturate(1.7)';}
     if(owner&&!pet.ritualPet&&!pet.controlledBy)drawHunterPet(pen,pet,owner,g.time,pet.kind==='bat'?34:43,{reflection:true});
     else {
      const controller=owners.find(player=>player.id===pet.controlledBy||
       pet.id!=null&&player.controlledFollowerId===pet.id);
      const actor=controller?controlledUnitPresentation(controller,pet):pet;
      renderer.animator.draw(pen,actor,g.time,actorRenderSize(actor));
     }
    });
   }
   let swimmers=0,impacts={landings:0,steps:0};
   if(waterShader){
    const positions=this.swimmerPositions,headings=this.swimmerHeadings;
    positions.fill(0);headings.fill(0);
    for(const a of actors)if(a.swimming&&!a.trainRide&&!a.trainDeck&&!(a.jumpHeight>0)&&(a.diveDepth||0)<=.12&&wet(g,a.x,a.y)){
     const i=swimmers*4,dx=a.faceX||0,dy=(a.faceY??1)/.55,length=Math.hypot(dx,dy);
     positions[i]=a.x;positions[i+1]=a.y;positions[i+2]=1;positions[i+3]=(a.id||0)*2.3;
     headings[i]=length?dx/length:0;headings[i+1]=length?dy/length:1;headings[i+2]=a.moving?1:0;
     if(++swimmers===8)break;
    }
    impacts=this.collectImpacts(g,visible);
    if(donors||swimmers||impacts.landings||impacts.steps){
    const gl=this.gl,u=this.uniforms;gl.uniform1f(u.depthOptics,depthOptics);
    if(depthOptics){
     // Coarse physical water-depth field, built from the actual material
     // query only when the view changes. Shader interpolates it smoothly.
     const k=[left,top,ww,hh,g.seed,design?.activeRoom].map(v=>typeof v==='number'?Math.round(v/12):v).join(':');
     if(k!==this.depthKey){this.depthKey=k;const data=this.depthData??=new Uint8Array(16*12);
      for(let row=0;row<12;row++)for(let col=0;col<16;col++){
       const x=left+(col+.5)*ww/16,y=top+(11.5-row)*hh/12,m=onCourt(g.trainTest)?courtVisualSurface(g,x,y):design?.wildLands&&!design.activeRoom?wildLandsSurfaceAt(design,x,y):waterAt(g,x,y);
       data[row*16+col]=m==='water'?255:m==='shallow'||m==='floodbridge'?70:0;
      }gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.depthTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,16,12,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,data);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.activeTexture(gl.TEXTURE0);
     }
    }
    gl.uniform1f(u.time,g.time||0);gl.uniform1f(u.quality,optics);gl.uniform4f(u.view,left,top,ww,hh);gl.uniform4fv(u['swimmers[0]'],positions);gl.uniform4fv(u['headings[0]'],headings);gl.uniform4fv(u['impacts[0]'],this.impactUniforms);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.source);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   }
   }
   this.emptySurface=!(donors||swimmers||impacts.landings||impacts.steps);
   this.frame=key;this.view={left,top,ww,hh};this.stats={mode:waterShader?'webgl':water?'fallback':'ice-canvas',donors,kinds,swimmers,...impacts,iceTiles:masks.iceCells.size,pixels:512*384,depthOptics:!!depthOptics&&waterShader};
  }
  if(this.emptySurface||!this.mask&&!this.iceMask)return;
  const v=this.view;
  if(this.mask){
   const shaded=this.gl&&!this.failed;
   c.save();c.clip(this.mask);c.imageSmoothingEnabled=false;
   if(!shaded)c.globalAlpha*=optics?.23+optics*.025:.22;
   c.drawImage(shaded?this.canvas:this.source,v.left,v.top,v.ww,v.hh);c.restore();
  }
  if(this.iceMask){
   c.save();c.clip(this.iceMask);if(this.dryMask)c.clip(this.dryMask,'evenodd');c.imageSmoothingEnabled=false;c.globalAlpha*=.17;
   c.drawImage(this.source,v.left,v.top,v.ww,v.hh);c.restore();
  }
 }
}
