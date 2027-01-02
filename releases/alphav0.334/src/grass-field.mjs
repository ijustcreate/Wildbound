import {activeBlackHoles,blackHoleStrength} from './black-hole-wand.mjs';
import {foliageChunk,foliageDensity} from './live-edit-soft-brush.mjs';
import {grassCullBands,visibleGrassBatches} from './rendering/grass/culling.mjs';
import {beginGpuPass,endGpuPass} from './gpu-performance.mjs';
import {beats,beatTime} from './pixel-beats.mjs';
import {bladeColors,meadowTuft,tuftSpacing,wildMeadowTuft} from './meadow-art.mjs';
import {backLayer,indexPatches} from './rendering/grass/batches.mjs';
import {anacondaGrassContacts} from './anaconda-body.mjs';
import {MAX_CROP_ACTORS,cropActorCandidates,cropActorsForBatch} from './rendering/grass/crop-actors.mjs';
import {actorRenderSize} from './render-settings.mjs';
import {presentedActor} from './simulation-cadence.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {grassRasterLayout,grassBackingCapacity} from './grass-raster-layout.mjs';
import {railwayStream,streamImage} from './railway-stream.mjs';
import {forestHash} from './forest-landscape.mjs';
import {nearbyScenery} from './performance.mjs';
import {shellreefForestGrassAt} from './shellreef-forest-grass.mjs';
import {MEADOW_CHUNK,meadowAllowed,meadowTerrain,meadowTerrainKey,paintPixelMeadow} from './pixel-meadow.mjs';
import {GrassWake,vegetationWindGLSL,vegetationWindStrength} from './vegetation-motion.mjs';
import {grassRootBurned,drawGrassBurnMarks} from './tall-grass.mjs';
import {wildLandsGround} from './wild-lands-world.mjs';
import {wildLandsTop} from './wild-north-geography.mjs';
import {twilightWheatActive,twilightWheatLights,wheatDreamCore} from './twilight-wheat-art.mjs';
import {forEachWheatStalk,isTallCrop,WHEAT_STEM,WHEAT_HEAD,LAVENDER_STEM,LAVENDER_HEAD,REED_GRASS,CAVE_GRASS} from './wheat-grass.mjs';

const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec2 segment;
layout(location=1) in vec4 blade;
layout(location=2) in vec4 variation;
uniform vec2 camera,view;
uniform float zoom,time,bloom,passMode,windStrength,wakeSpan,shadowRealm;
uniform int actorCount,vehicleCount,dreamCount,blackHoleCount;
uniform vec4 blackHoles[4];
uniform float twilightWheat;
uniform vec4 dreamLights[8],dreamClips[8];
uniform vec2 wakeOrigin;
uniform vec4 actors[${MAX_CROP_ACTORS}],vehicles[8];
uniform sampler2D patchStates;
uniform sampler2D wakeField;
out vec3 color;
out float opacity;
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y);}
${vegetationWindGLSL}
void main(){
 vec2 root=blade.xy;float t=segment.y,height=blade.z;
 bool wheat=variation.w>=${WHEAT_STEM}.0;
 bool lavender=variation.w==${LAVENDER_STEM}.0||variation.w==${LAVENDER_HEAD}.0;
 bool ear=variation.w==${WHEAT_HEAD}.0||variation.w==${LAVENDER_HEAD}.0;
 bool leaves=variation.w>=${REED_GRASS}.0,cave=variation.w==${CAVE_GRASS}.0;
 bool foreground=(passMode>.5&&passMode<2.5)||passMode>4.5;
 color=vec3(0.);opacity=1.;gl_Position=vec4(2.,2.,0.,1.);
 vec2 rootScreen=(root-camera)*zoom;
 // The existing interactive roots never move. Tips can flex farther
 // than upright height when the real gravity field is active, so retain
 // those edge-crossing blades; normal culling is byte-identical otherwise.
 float gravityPad=blackHoleCount>0?min(height*2.65,52.):0.;
 if(any(greaterThan(abs(rootScreen),view*.5+vec2((height+gravityPad)*zoom+12.))))return;
 if((foreground&&variation.w<.5)||(passMode>1.5&&passMode<3.5&&!wheat)||(passMode>3.5&&wheat))return;
 if(foreground)for(int i=0;i<vehicleCount;i++)if(all(lessThan(abs(root-vehicles[i].xy),vehicles[i].zw)))return;
 if(bloom<3.&&distance(root,vec2(800.))>bloom*430.)return;
 int patchIndex=int(variation.z)-1;
 vec4 patchProperties=vec4(0.);
 if(patchIndex>=0)patchProperties=texelFetch(patchStates,ivec2(patchIndex%1024,patchIndex/1024),0);
 if(patchProperties.r>.75)return;
 bool cut=patchProperties.r>.25;
 if(cut){if(foreground||ear)return;height=4.+hash21(root)*3.;}
 float pressure=0.,push=0.,inFront=0.,contact=0.;
 vec2 trailLean=vec2(0.);
 for(int i=0;i<actorCount;i++){
  vec2 delta=root-actors[i].xy;float radius=actors[i].w,d2=dot(delta,delta);
  if(actors[i].z>2.5){
   // A fixed prop occludes only roots in front of its actual depth. It never
   // trampling-bends grass or adds an actor wake.
   float overlap=(1.-smoothstep(radius*.62,radius+12.,abs(delta.x)))*smoothstep(0.,4.,delta.y)*(1.-smoothstep(radius*.85,radius+14.,delta.y));
   inFront=max(inFront,overlap);continue;
  }
  if(wheat&&actors[i].z>0.){
   float spread=clamp(radius/36.,.72,1.89),depth=1.+(spread-1.)*.26;
   float overlap=(1.-smoothstep(26.*spread,45.*spread,abs(delta.x)))*smoothstep(0.,7.,delta.y)*(1.-smoothstep(37.*depth,55.*depth,delta.y));
   inFront=max(inFront,overlap);
  }
  if(d2>radius*radius)continue;
  float d=sqrt(d2),weight=1.-smoothstep(wheat?10.:3.,radius,d);
  pressure=max(pressure,weight);push+=delta.x/max(4.,d)*weight*(wheat&&actors[i].z>1.5?.42:1.);
  if(wheat)contact=max(contact,(1.-smoothstep(5.,21.,d))*.15);
  if(!wheat&&actors[i].z>0.&&abs(delta.x)<12.&&delta.y>=0.&&delta.y<12.)inFront=1.;
 }
 vec2 wakeUV=(root-wakeOrigin)/wakeSpan;
 if(all(greaterThanEqual(wakeUV,vec2(0.)))&&all(lessThan(wakeUV,vec2(1.)))){
  vec4 wake=texture(wakeField,wakeUV);
  pressure=max(pressure,wake.r);push+= (wake.g*2.-1.)*wake.r;
  if(wheat)trailLean=(wake.ba-vec2(128./255.))*2.;
 }
 float wave=vegetationWind(root,time,windStrength);
 float curve=variation.x+wave*height*(wheat?.33:.28)+clamp(push,-1.2,1.2)*height*(wheat?.72:1.2);
 float width=blade.w*(1.-t*.93);
 if(wheat&&!leaves){
  if(ear){
   float rim=t<.01?.30:t<.5?1.:t<.99?.76:.24;
   width=blade.w*rim;
   t=lavender?.60+t*.40:.73+t*.27;
  }else{
   width=clamp(blade.w*.4,1.05,1.75);
   if(!cut)t*=lavender?.62:.75;
  }
 }
 // The SAME actor-interactive wind and contact grass receives a radial
 // bend/flatten impulse. Broad smooth falloff, zero root displacement,
 // capped vector sum, and the well's native timed strength preserve a
 // stable pixel silhouette while showing clear inward suction.
 vec2 gravityLean=vec2(0.);float gravityPressure=0.;
 for(int i=0;i<blackHoleCount;i++){
  vec2 delta=blackHoles[i].xy-root;float d=length(delta),radius=blackHoles[i].z;
  if(d<radius){
   float falloff=(1.-smoothstep(radius*.14,radius,d))*blackHoles[i].w;
   gravityPressure=max(gravityPressure,falloff);
   if(d>1.)gravityLean+=delta/d*falloff;
  }
 }
 float pullLength=length(gravityLean);
 if(pullLength>1.)gravityLean/=pullLength;
 // Existing actor pressure/wake remain, and gravity only adds compression.
 pressure=max(pressure,gravityPressure*.92);
 vec2 suction=gravityLean*min(height*(wheat?1.65:2.65),52.)*t*t;
 vec2 p=root+vec2(curve*t*t+segment.x*width,-height*t*(1.-pressure*(wheat?.63:.55)))+trailLean*height*t*t*vec2(.73,.53)+suction;
 p=floor(p*0.5)*2.;
 vec2 screen=(p-camera)*zoom;
 gl_Position=vec4(screen.x/(view.x*.5),-screen.y/(view.y*.5),0.,1.);
 if(foreground&&inFront<.02)gl_Position=vec4(2.,2.,0.,1.);
 if(foreground&&wheat)opacity=inFront;
 if(wheat){
  vec3 straw=mix(vec3(.44,.32,.17),vec3(.81,.63,.32),t);
  vec3 grain=mix(vec3(.68,.47,.23),vec3(.99,.88,.59),smoothstep(.73,.95,t));
  if(lavender){straw=mix(vec3(.24,.33,.21),vec3(.43,.55,.31),t);grain=mix(vec3(.40,.29,.54),vec3(.74,.59,.83),smoothstep(.60,.98,t));}
  if(leaves)straw=cave?mix(vec3(.22,.27,.27),vec3(.58,.65,.51),t):mix(vec3(.31,.37,.20),vec3(.64,.69,.36),t);
  grain*=segment.x<0.?1.06:.89;
  color=(ear?grain:straw)*variation.y*(1.-contact*(1.-t*.65));
  if(dot(patchProperties.gba,vec3(1.))>0.)color=mix(color,patchProperties.gba,.26);
  if(twilightWheat>.5&&!lavender&&!leaves){
   vec3 dryStem=mix(vec3(.29,.25,.34),vec3(.39,.33,.44),t);
   vec3 dryHead=mix(vec3(.39,.33,.44),vec3(.58,.51,.62),smoothstep(.73,.95,t));
   dryHead*=segment.x<0.?1.06:.89;
   vec3 muted=(ear?dryHead:dryStem)*variation.y*(1.-contact*(1.-t*.65));
   float restore=0.;
   for(int i=0;i<dreamCount;i++){
    vec4 clip=dreamClips[i];
    if(clip.z>=0.&&(any(lessThan(p,clip.xy))||any(greaterThan(p,clip.xy+clip.zw))))continue;
    restore=max(restore,1.-smoothstep(dreamLights[i].z*dreamLights[i].w,dreamLights[i].z,distance(p,dreamLights[i].xy)));
   }
   color=mix(muted,color,restore);
  }
  return;
 }
 // New natural-world short blade style (all other grass types unchanged).
 // The light variation was computed once when assembling the cached
 // geometry, so the live vertex shader replaces old noise/hash work.
 if(variation.w>.1&&variation.w<.4&&shadowRealm<.5){
  float light=variation.y;
  vec3 rootTone=mix(vec3(.20,.30,.145),vec3(.37,.47,.17),light);
  vec3 bladeTone=mix(vec3(.27,.38,.175),vec3(.65,.68,.27),light);
  vec3 sunTip=mix(vec3(.42,.50,.235),vec3(.80,.79,.36),light);
  color=t<.34?rootTone:t<.82?bladeTone:sunTip;
  return;
 }
 vec3 low=vec3(${bladeColors[0]}),mid=vec3(${bladeColors[1]}),tip=vec3(${bladeColors[2]});
 bool bayou=variation.w<-.5;
 if(bayou){low=vec3(.25,.34,.21);mid=vec3(.43,.53,.30);tip=vec3(.63,.66,.42);}
 if(shadowRealm>.5){low=vec3(.21,.17,.28);mid=vec3(.36,.29,.43);tip=vec3(.51,.43,.57);}
 color=t<.34?low:t<.82?mid:tip;
 float patches=valueNoise(root*.018),accent=step(.94,hash21(floor(root/3.)));
 color*=.9+floor(patches*3.)*.08;
 color=mix(color,shadowRealm>.5?vec3(.59,.48,.62):bayou?vec3(.65,.62,.40):vec3(.58,.64,.35),accent*.28);
 if(dot(patchProperties.gba,vec3(1.))>0.)color=mix(color,patchProperties.gba,.26);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 color;in float opacity;out vec4 pixel;
void main(){pixel=vec4(color*opacity,opacity);}`;

export function grassFieldInstances(g,bounds={sx:0,sy:0,ex:1600,ey:1600},patches=(g.scenery||[]).filter(p=>p.kind==='tall_grass'),slot=p=>patches.indexOf(p)+1){
 const rows=[],{sx,sy,ex,ey}=bounds,shadow=g.generatedEnvironment==='shadow',spacing=shadow?10:tuftSpacing;
 const design=g.trainTest?.design,wilds=design?.wildLands&&!design.activeRoom;
 // The last field selects the blade style, including wheat stems and ears.
 const add=(x,y,h,w,lean,shade,style,patch=0)=>{if(x>=sx&&x<ex&&y>=sy&&y<ey)rows.push([x,y,h,w,lean,shade,patch,style]);};
 const addGrass=(x,y,h,w,lean,tone)=>{
  if(x<sx||x>=ex||y<sy||y>=ey)return;
  // Reuse the established medium/tall forest blade style and the existing
  // chunk worker/instance budget; no extra animation pass or per-frame work.
  if(wilds&&!shadow&&!g.lawnMask&&shellreefForestGrassAt(x,y)&&meadowTerrain(g,x,y)==='grass'){
   add(x,y,Math.min(25,8+h*1.18),Math.min(2.6,w*1.17),lean*1.35,tone??.9,1);return;
  }
  if(g.lawnMask?g.lawnMask(x,y,4):meadowAllowed(g,x,y,2))add(x,y,h,w,lean,tone??.9,shadow?1:wilds?.25:0);
 };
 const apron=wilds&&!shadow?16:0;
 for(let y=Math.ceil((sy-apron)/spacing)*spacing;y<ey+apron;y+=spacing)for(let x=Math.ceil((sx-apron)/spacing)*spacing;x<ex+apron;x+=spacing){
  const n=forestHash(x+g.seed,y),bayou=wilds&&wildLandsGround(design,x,y)==='swamp';
  if(bayou&&(x<sx||x>=ex||y<sy||y>=ey))continue;
  if(n>(shadow?.93:bayou?.82:.72))continue;
  if(!bayou){if(wilds&&!shadow)wildMeadowTuft(x,y,n,addGrass,g.seed);else meadowTuft(x,y,n,addGrass,shadow?15:7);continue;}
  for(let i=0;i<4;i++){
   const px=x+(n-.5)*8+i*2,py=y+forestHash(y+i,x)*7;
   if(wildLandsGround(design,px,py)!=='swamp'||!meadowAllowed(g,px,py,2,true))continue;
   add(px,py,5+forestHash(x+i,y)*5,1.2+forestHash(y,x+i)*.75,(i-1.5)*1.4,.9,-1);
  }
 }
 for(const p of patches){
  const scale=p.size/80,root=p.rootY??p.y+p.size*.4,index=slot(p);
  if(isTallCrop(p)){
   const lavender=p.grassVariant==='lavender',cave=p.grassVariant==='cavegrass',reed=p.grassVariant==='reedgrass';
   forEachWheatStalk(p,(x,y,h,lean,width,tone)=>{
    const px=p.x+x*scale,py=root+y*scale;
    if(px<sx||px>=ex||py<sy||py>=ey||!cave&&!meadowAllowed(g,px,py,0,false,true)||grassRootBurned(p,px,py))return;
    add(px,py,h*scale,width*scale,lean*scale,tone,cave?CAVE_GRASS:reed?REED_GRASS:lavender?LAVENDER_STEM:WHEAT_STEM,index);
    if(!cave&&!reed)add(px,py,h*scale,width*scale,lean*scale,tone,lavender?LAVENDER_HEAD:WHEAT_HEAD,index);
   });
   continue;
  }
  for(let y=-9;y<=9;y+=6)for(let x=-36;x<=36;x+=6){
   const n=forestHash(x+(p.tuftSeed||p.x),y+p.y);
   if((x/39)**2+(y/12)**2>1+n*.12)continue;
   const px=p.x+(x+n*3)*scale,py=root+(y+forestHash(y,x)*2)*scale;
   if(!meadowAllowed(g,px,py)||grassRootBurned(p,px,py))continue;
   add(px,py,(14+n*12)*scale,(1.8+n*.9)*scale,(n-.5)*8*scale,p.grassShade||1,1,index);
  }
 }
 const edit=wilds&&!shadow&&!g.lawnMask?foliageChunk(g,sx,sy):null;
 if(edit?.rows.length){
  // Density is deterministic per blade root. Preserve authored crops and
  // native meadow masks; only the edited visible 256-unit chunks regenerate.
  let write=0;for(const row of rows){const [x,y,,,,,patch]=row,den=foliageDensity(edit.rows,x,y);if(patch||den>=.5||forestHash(x+137.25,y-89.5)<den*2)rows[write++]=row;}rows.length=write;
  for(let y=Math.ceil(sy/spacing)*spacing+spacing*.5;y<ey;y+=spacing)for(let x=Math.ceil(sx/spacing)*spacing+spacing*.5;x<ex;x+=spacing){
   const n=forestHash(x+g.seed+317,y+59),density=foliageDensity(edit.rows,x,y);if(density<=.5||n>(density-.5)*1.44)continue;
   wildMeadowTuft(x,y,n,(px,py,h,w,lean,tone)=>{if(foliageDensity(edit.rows,px,py)>.5)addGrass(px,py,h,w,lean,tone);},g.seed);
  }
 }
 rows.sort((a,b)=>a[1]-b[1]);return new Float32Array(rows.flat());
}

// A sparse, world-aligned native blade preview while the detail worker is
// catching up to a moving camera. Test the same meadow mask at a padded tuft
// center, so railway ballast, buildings and shorelines stay clear. This is
// cached until the actual worker chunk arrives; no full geometry or readback.
export function railwayGrassPreview(g,x,y){
 const rows=[],spacing=32;
 for(let yy=y+8;yy<y+256;yy+=spacing)for(let xx=x+8;xx<x+256;xx+=spacing){
  const n=forestHash(xx+(g.seed||42),yy);
  if(n>.82||!meadowAllowed(g,xx,yy,8))continue;
  wildMeadowTuft(xx,yy,n,(px,py,h,w,lean,tone)=>{
   if(px>=x&&px<x+256&&py>=y&&py<y+256)rows.push([px,py,h,w,lean,tone,0,.25]);
  },g.seed||42);
 }
 rows.sort((a,b)=>a[1]-b[1]);return new Float32Array(rows.flat());
}

export class GrassFieldRenderer{
 constructor(){this.failed=false;this.active=false;this.instances=0;}
 init(){
  if(this.gl)return true;if(this.failed||typeof document==='undefined')return false;
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl){this.failed=true;return false;}
  try{
   const program=gl.createProgram();for(const [type,source]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   this.canvas=canvas;this.gl=gl;this.program=program;this.rasterCapacity=null;this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
   const mesh=[];for(let i=0;i<3;i++){const a=i/3,b=(i+1)/3;mesh.push(-1,a,1,a,-1,b,-1,b,1,a,1,b);}
   this.mesh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
   for(let i=1;i<=2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-1)*16);gl.vertexAttribDivisor(i,1);}
   this.uniforms=Object.fromEntries(['camera','view','zoom','time','bloom','passMode','actors','vehicles','actorCount','vehicleCount','patchStates','windStrength','wakeSpan','wakeOrigin','wakeField','shadowRealm','twilightWheat','dreamCount','dreamLights','dreamClips','blackHoleCount','blackHoles'].map(k=>[k,gl.getUniformLocation(program,k)]));
   this.wakeTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.wakeTexture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   this.stateTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.stateTexture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.active=false;this.failed=true;});
   canvas.addEventListener('webglcontextrestored',()=>{this.gl=null;this.failed=false;this.key=null;this.stateKey=null;this.game=null;});
   return true;
  }catch(error){console.warn('Grass field unavailable:',error.message);this.failed=true;return false;}
 }
 draw(c,g,camera,w,h,pass=false,viewKey=c.canvas,occludingProps=[],gravitySource=g){
  // Overview cameras use the existing cached prop fallback. Never evict GPU
  // buffers still referenced by an exceptionally wide visible batch list.
  const columns=Math.ceil((w/camera.zoom+180)/256)+2,rows=Math.ceil((h/camera.zoom+220)/256)+2;
  if(columns*rows>128){
   // Padded atlas tiles exceed the GPU budget. Keep the ground texture
   // without allocating blade buffers or dropping the woodland fringe.
   if(!pass&&g.trainTest?.atlasCapture&&g.trainTest.design.wildLands&&!g.trainTest.design.activeRoom){
    const dx=w/(2*camera.zoom),dy=h/(2*camera.zoom);
    c.save();c.imageSmoothingEnabled=false;
    for(let y=Math.floor((camera.y-dy)/256)*256;y<camera.y+dy;y+=256)
     for(let x=Math.floor((camera.x-dx)/256)*256;x<camera.x+dx;x+=256)
      c.drawImage(paintPixelMeadow(g,x,y),x,y,256,256);
    c.restore();
   }
   this.active=false;return false;
  }
  const env=g.generatedEnvironment||g.environment,plan=env==='shadow'?g.realmState:env==='house'?g.house:g.forestLandscape;
  const wheatFront=pass==='wheat',wheatBack=pass==='wheat-back',wheatOnly=wheatFront||wheatBack,meadowProps=pass==='meadow-props';
  const foreground=pass===true||wheatFront||meadowProps;
  const design=g.trainTest?.design,caveCrop=design?.wildLands&&design.activeRoom==='caverns';
  const wildSurface=!!design?.wildLands&&(!design.activeRoom||caveCrop);
  if(!caveCrop&&!['forest','house','shadow'].includes(env)||!plan||g.phase==='won'&&env!=='house'||!this.init()||this.failed){this.active=false;return false;}
  const gl=this.gl,u=this.uniforms;
  if(this.game!==g||this.seed!==g.seed||this.plan!==plan){
   for(const b of this.chunks?.values()||[])gl.deleteBuffer(b.buffer);
   this.game=g;this.seed=g.seed;this.plan=plan;this.chunks=new Map();this.patchSlots=new Map();this.nextSlot=0;this.gpuBytes=0;this.uploads=0;
   this.wake=new GrassWake();this.wakeKey=null;
   if(this.batchBytes){gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,0,gl.STATIC_DRAW);}
   this.backBatch=null;this.patchViews=new WeakMap();this.batchBytes=0;
   this.stateRevision=0;this.geometryRevision=0;this.backRaster=null;this.frontRaster=null;this.rasterViews=new WeakMap();this.states=new Uint8Array(1024*32*4);gl.bindTexture(gl.TEXTURE_2D,this.stateTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1024,32,0,gl.RGBA,gl.UNSIGNED_BYTE,this.states);
  }
  if(!pass){
   const halfX=w/(2*camera.zoom)+90,halfY=h/(2*camera.zoom)+110;
   const nearby=nearbyScenery(g.scenery||[],camera.x,camera.y,Math.hypot(halfX+260,halfY+230));
   const patches=nearby.filter(p=>p.kind==='tall_grass'&&(!caveCrop||p.grassVariant==='cavegrass')&&Math.abs(p.x-camera.x)<halfX+260&&Math.abs((p.rootY??p.y)-camera.y)<halfY+230);
   if(this.nextSlot+patches.length>=32768){for(const b of this.chunks.values())gl.deleteBuffer(b.buffer);this.chunks.clear();this.patchSlots.clear();this.nextSlot=0;this.gpuBytes=0;}
   this.visiblePatches=patches;
   const index=indexPatches(patches,this.patchViews.get(viewKey));
   this.patchViews.set(viewKey,index);
   const slot=p=>{let i=this.patchSlots.get(p.id??p);if(i===undefined){i=this.nextSlot++;this.patchSlots.set(p.id??p,i);}return i+1;};
   for(const p of patches){
    const i=slot(p)-1,state=[p.charred?255:p.cut?128:0,0,0,0];
    if(/^#[\da-f]{6}$/i.test(p.grassTint||''))for(let k=0;k<3;k++)state[k+1]=Math.max(1,parseInt(p.grassTint.slice(1+k*2,3+k*2),16));
    if(state.some((v,k)=>v!==this.states[i*4+k])){this.stateRevision++;this.states.set(state,i*4);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.stateTexture);gl.texSubImage2D(gl.TEXTURE_2D,0,i%1024,Math.floor(i/1024),1,1,gl.RGBA,gl.UNSIGNED_BYTE,this.states.subarray(i*4,i*4+4));}
   }
   this.visibleBatches=[];this.instances=0;
   for(let cy=Math.floor((camera.y-halfY)/256);cy<=Math.floor((camera.y+halfY)/256);cy++)for(let cx=Math.floor((camera.x-halfX)/256);cx<=Math.floor((camera.x+halfX)/256);cx++){
    const x=cx*256,y=cy*256,d=g.trainTest?.design;if(g.mapMode!=='boundless'&&(x>=(d?.width||1600)||y>=(d?.height||1600)||x+256<=0||y+256<=(d?wildLandsTop(d):0)))continue;
    const key=cx+','+cy,local=index.cells.get(key)||[];
    const brush=g.lawnMask?null:foliageChunk(g,x,y),edited=!!brush?.rows.length;
    const terrainKey=(g.lawnMask?key:meadowTerrainKey(g,x,y))+(edited?':foliage:'+brush.revision:''),geometryKey=local.map(p=>[slot(p),p.x,p.y,p.rootY,p.size,p.tuftSeed,p.grassShade,p.grassVariant,p.grassBurnRevision||0].join(',')).join(';');
    let entry=this.chunks.get(key);
    if(!entry||entry.terrainKey!==terrainKey||entry.geometryKey!==geometryKey){
     let prepared;
     const stream=g.trainTest&&railwayStream(g.trainTest),geometryOnly=!!g.trainTest?.design.wildLands;
     // Cultivated fields occupy only a few known chunks. Keep their geometry
     // resident in this renderer while nearby meadow work arrives from the worker.
     const wheatChunk=local.some(isTallCrop);
     if(caveCrop&&!wheatChunk)continue;
     if(stream&&!wheatChunk&&!edited){
      const base=stream.baseGrass.get(`${g.trainTest.design.activeRoom||'surface'}:${x}:${y}:${g.seed||42}`);
      if(geometryOnly&&!local.length&&base)prepared={data:base};
      else prepared=streamImage(g.trainTest,'grass','grass:'+terrainKey+':'+geometryKey,{x,y,local,slots:local.map(slot),seed:g.seed||42,geometryOnly},160);
      if(!prepared){
       if(g.trainTest.streamCoverage)g.trainTest.streamCoverage.grassPending++;
       if((!entry||entry.geometryKey==='preview')&&base)prepared={data:base,base:true};
       else if(!entry||entry.terrainKey!==terrainKey){
         if(geometryOnly&&!g.trainTest.design.activeRoom){
          prepared={data:railwayGrassPreview(g,x,y),preview:true};
          if(g.trainTest.streamCoverage)g.trainTest.streamCoverage.grassPreview=(g.trainTest.streamCoverage.grassPreview||0)+1;
         }else{if(g.trainTest.streamCoverage)g.trainTest.streamCoverage.grassHoles++;continue;}
        }
      }else if(prepared.ground){
       const ground=document.createElement('canvas');ground.width=ground.height=128;
       ground.getContext('2d').drawImage(prepared.ground,0,0);prepared={...prepared,ground};
      }
     }
     if(prepared||!stream||wheatChunk||edited){this.geometryRevision++;const data=prepared?.data||grassFieldInstances(g,{sx:x,sy:y,ex:x+256,ey:y+256},local,slot);
     if(entry){gl.deleteBuffer(entry.buffer);this.gpuBytes-=entry.bytes;}
     const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     this.gpuBytes+=data.byteLength;this.uploads++;
     entry={x,y,buffer,bytes:data.byteLength,count:data.length/8,cullBands:grassCullBands(data,y),terrainKey,geometryKey:prepared?.preview?'preview':prepared?.base&&geometryKey?'base':geometryKey,ground:g.lawnMask?null:prepared?.ground||(entry?.terrainKey===terrainKey?entry.ground:geometryOnly&&stream?null:paintPixelMeadow(g,x,y))};}
    }
    this.chunks.delete(key);this.chunks.set(key,entry);this.visibleBatches.push(entry);this.instances+=entry.count;
    c.save();c.imageSmoothingEnabled=false;
    if(g.mapMode!=='boundless'&&g.bloom<3){c.beginPath();c.arc(800,800,g.bloom*430,0,Math.PI*2);c.clip();}
    if(!caveCrop&&entry.ground&&(!g.trainTest?.design.wildLands||g.trainTest.streamDisabled))c.drawImage(entry.ground,x,y,256,256);c.restore();
   }
   while((this.gpuBytes>16*1024*1024||this.chunks.size>256)&&this.chunks.size>this.visibleBatches.length){
    const key=this.chunks.keys().next().value,entry=this.chunks.get(key);
    gl.deleteBuffer(entry.buffer);this.gpuBytes-=entry.bytes;this.chunks.delete(key);
   }
   for(const p of patches)if(p.grassBurnMarks?.length)drawGrassBurnMarks(c,p);
  }
  const realmAnimals=env==='shadow'?[g.realmState,...(g.boundlessLoadedChunks||[]).map(r=>r.realmState)].filter(Boolean).flatMap(s=>(s.animals||[]).filter(a=>a.kind==='shadow_stag').map(a=>({...a,hp:1,realmGrassActor:true}))):[];
  const allActors=[...(g.players||[]),...(g.enemies||[]),...realmAnimals];
  const bodyContacts=anacondaGrassContacts(allActors,camera,w,h,this.visiblePatches||[]);
  const activeActors=[...allActors,...bodyContacts].filter(a=>!a.room&&a.hp>0&&!a.swimming&&!a.trainRide&&!a.pirateRide&&!a.vehicleId&&!(a.jumpHeight>8));
  const cropActors=wheatOnly?cropActorCandidates([...(g.players||[]),...renderedEnemyActors(g),...realmAnimals,...bodyContacts],(this.visiblePatches||[]).filter(p=>isTallCrop(p)&&!p.cut&&!p.charred),camera,w,h,{present:a=>a.grassBodyContact?a:presentedActor(g,a),sizeOf:a=>a.grassBodyContact?a.grassRadius/36*43:actorRenderSize(a)}):[];
  const propActors=foreground?occludingProps.filter(p=>!p.depleted&&!p.destroyed&&Math.abs(p.x-camera.x)<w/camera.zoom&&Math.abs((p.rootY??p.y)-camera.y)<h/camera.zoom).sort((a,b)=>Math.hypot(a.x-camera.x,(a.rootY??a.y)-camera.y)-Math.hypot(b.x-camera.x,(b.rootY??b.y)-camera.y)).slice(0,12).map(p=>({x:p.x,y:p.rootY??p.y+(p.size||40)*.35,kind:'grass-occluder',grassOccluder:true,grassRadius:Math.max(12,Math.min(42,(p.size||40)*.42))})).filter(a=>(this.visiblePatches||[]).some(p=>!p.cut&&!p.charred&&(wheatFront?isTallCrop(p):!isTallCrop(p))&&Math.abs(p.x-a.x)<88&&Math.abs((p.rootY??p.y)-a.y)<69)):[];
  if(foreground&&(env!=='shadow'||wheatOnly||meadowProps)&&!propActors.length&&!(meadowProps?false:wheatFront?cropActors.length:(this.visiblePatches||[]).some(p=>!p.cut&&!p.charred&&activeActors.some(a=>Math.abs(p.x-a.x)<65&&Math.abs((p.rootY??p.y)-a.y)<50)))){this.active=true;return true;}
  const {pixelStep,width,height}=grassRasterLayout(w,h,camera.zoom);
  const rasterCamera={x:Math.round(camera.x/32)*32,y:Math.round(camera.y/32)*32,zoom:camera.zoom};
  const viewW=width*pixelStep*camera.zoom,viewH=height*pixelStep*camera.zoom;
  if(!pass)this.wake.update(activeActors,g.time||0);
  const wakeSpan=2**Math.ceil(Math.log2(Math.max(width*pixelStep,height*pixelStep)+256));
  const wakeX=Math.floor((rasterCamera.x-wakeSpan/2)/128)*128,wakeY=Math.floor((rasterCamera.y-wakeSpan/2)/128)*128;
  const wakeKey=[Math.floor((g.time||0)*beats.grass+1e-8),wakeX,wakeY,wakeSpan].join(':');
  if(this.wakeKey!==wakeKey){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.wakeTexture);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,this.wake.raster(wakeX,wakeY,wakeSpan));this.wakeKey=wakeKey;
  }
  const movingActive=meadowProps?[]:activeActors.filter(a=>Math.abs(a.x-camera.x)<w/camera.zoom&&Math.abs(a.y-camera.y)<h/camera.zoom);
  const active=wheatOnly?[...cropActors,...propActors]:[...movingActive.slice(0,8-Math.min(3,propActors.length)),...propActors].slice(0,8);
  const actorKey=active.map(a=>[Math.round(a.x/2),Math.round(a.y/2),a.kind,a.realmGrassActor,a.ghost,a.spiritGhost,a.grassRadius].join(',')).join(';');
  const animationTime=beatTime(g.time||0,beats.grass);
  const cropVoid=wheatOnly&&twilightWheatActive(g),dreamSources=cropVoid?twilightWheatLights(g):[];
  const dreamKey=cropVoid?dreamSources.map(s=>[Math.round(s.x/2),Math.round(s.y/2),s.radius,s.kind,s.clip?.x,s.clip?.y,s.clip?.w,s.clip?.h].join(',')).join(';'):'';
  // The geometry proxy for court lawns is deliberately not a Game. Use
  // the caller's authoritative gameplay state and cache gravity separately
  // from wind/footstep beats, including creation/expiry in the same beat.
  const fieldsGame=gravitySource||g,sourceHoles=activeBlackHoles(fieldsGame);
  const blackHoles=sourceHoles.length?sourceHoles.filter(q=>Math.abs(q.x-rasterCamera.x)<=width*pixelStep*.5+q.radius+52&&Math.abs(q.y-rasterCamera.y)<=height*pixelStep*.5+q.radius+52).slice(0,4):sourceHoles;
  const blackHoleCount=blackHoles.length,gravityTime=Number(fieldsGame.time)||0;
  // Quarter-tenths during intro/outro, then exact static field throughout the
  // plateau. At most existing 10 Hz raster cadence on the plateau.
  const gravityStrength=q=>Math.round(blackHoleStrength(q,gravityTime)*12)/12;
  const gravityKey=blackHoleCount?blackHoles.map(q=>[q.x,q.y,q.radius,gravityStrength(q)].join(',')).join(';'):'';
  const rasterKey=[rasterCamera.x,rasterCamera.y,width,height,pixelStep,animationTime,this.stateRevision,this.geometryRevision,actorKey,g.bloom,vegetationWindStrength(g),pass,cropVoid,dreamKey,gravityKey].join(':');
  const slotName=pass||'meadow';this.rasterViews??=new WeakMap();let view=this.rasterViews.get(viewKey);if(!view){view={};this.rasterViews.set(viewKey,view);}let raster=view[slotName];
  const composite=()=>{
   c.save();c.imageSmoothingEnabled=false;
   if(!wheatOnly)c.globalAlpha*=g.trainTest?.floorLod?.detailAlpha??1;
   c.drawImage(raster.canvas,rasterCamera.x-width*pixelStep/2,rasterCamera.y-height*pixelStep/2,width*pixelStep,height*pixelStep);c.restore();
  };
  if(raster?.key===rasterKey){composite();this.active=true;return true;}
  const capacity=grassBackingCapacity(width,height,this.rasterCapacity);
  if(this.canvas.width!==capacity.width)this.canvas.width=capacity.width;
  if(this.canvas.height!==capacity.height)this.canvas.height=capacity.height;
  this.rasterCapacity=capacity;
  // Retain full-surface fast clear (a scissor clear can force writes instead
  // of the GPU's fast-clear path). The backing itself is now much smaller.
  const gpuToken=beginGpuPass(gl,'grass raster');
  try{
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(this.program);gl.bindVertexArray(this.vao);
  gl.uniform2f(u.camera,rasterCamera.x,rasterCamera.y);gl.uniform2f(u.view,viewW,viewH);gl.uniform1f(u.zoom,camera.zoom);
  gl.uniform1f(u.time,animationTime);gl.uniform1f(u.bloom,g.mapMode==='boundless'?3:g.bloom??3);gl.uniform1f(u.passMode,meadowProps?5:wheatBack?3:wheatFront?2:foreground?1:wildSurface?4:0);
  gl.uniform1f(u.windStrength,vegetationWindStrength(g));gl.uniform2f(u.wakeOrigin,wakeX,wakeY);gl.uniform1f(u.wakeSpan,wakeSpan);
  gl.uniform1f(u.shadowRealm,env==='shadow'?1:0);
  gl.uniform1i(u.blackHoleCount,blackHoleCount);
  if(blackHoleCount){const fields=this.blackHoleFields??=new Float32Array(16);fields.fill(0);
   for(let i=0;i<blackHoleCount;i++){const q=blackHoles[i],k=i*4;fields[k]=q.x;fields[k+1]=q.y;fields[k+2]=q.radius;fields[k+3]=gravityStrength(q);}
   gl.uniform4fv(u.blackHoles,fields);
  }
  gl.uniform1f(u.twilightWheat,cropVoid?1:0);gl.uniform1i(u.dreamCount,dreamSources.length);
  if(dreamSources.length){
   const lights=this.dreamLightUniforms??=new Float32Array(32),clips=this.dreamClipUniforms??=new Float32Array(32);
   for(const [i,s]of dreamSources.entries()){lights.set([s.x,s.y,s.radius,wheatDreamCore(s)],i*4);clips.set(s.clip?[s.clip.x,s.clip.y,s.clip.w,s.clip.h]:[0,0,-1,-1],i*4);}
   gl.uniform4fv(u.dreamLights,lights);gl.uniform4fv(u.dreamClips,clips);
  }
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.wakeTexture);gl.uniform1i(u.wakeField,1);
  const actors=this.actorUniforms??=new Float32Array(MAX_CROP_ACTORS*4);
  const uploadActors=list=>{actors.fill(0);for(const [i,a]of list.entries())actors.set(a.grassOccluder?[a.x,a.y,3,a.grassRadius]:[a.x,a.y+(wheatOnly?0:a.realmGrassActor?0:a.kind?14:1),a.reedSharkField?2:1,wheatOnly?a.grassRadius:a.grassBodyContact?a.grassRadius:a.reedSharkField?23:a.kind?26:36],i*4);gl.uniform1i(u.actorCount,list.length);gl.uniform4fv(u.actors,actors);};
  uploadActors(active.slice(0,MAX_CROP_ACTORS));
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.stateTexture);gl.uniform1i(u.patchStates,0);
  if(foreground){
   const vehicles=this.vehicleUniforms??=new Float32Array(32),visibleVehicles=(g.house?.vehicles||[]).filter(v=>!(v.sink>=1)).slice(0,8);
   for(const [i,v]of visibleVehicles.entries()){const a=v.heading||0,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));vehicles.set([v.x,v.y,c*(v.w||96)*.5+s*(v.h||144)*.5+10,(s*(v.w||96)*.5+c*(v.h||144)*.5)*.72+10],i*4);}
   gl.uniform1i(u.vehicleCount,visibleVehicles.length);gl.uniform4fv(u.vehicles,vehicles);
  }
  this.submittedInstances=0;
  let batches=this.visibleBatches||[];
  if(!foreground&&!wheatOnly)batches=visibleGrassBatches(batches,rasterCamera,width*pixelStep+(blackHoleCount?104:0),height*pixelStep+(blackHoleCount?104:0));
  this.culledInstances=!foreground&&!wheatOnly?(this.instances||0)-batches.reduce((sum,b)=>sum+b.count,0):0;
  if(!foreground){
   this.backBatch=backLayer(gl,this.buffer,batches,this.backBatch);
   if(this.backBatch?.merged){batches=this.backBatch.merged;this.batchBytes=this.backBatch.bytes;}
  }
  for(const b of batches){
   if(!b.count)continue;
   if(wheatFront){const local=cropActorsForBatch(active,b);if(!local.length)continue;uploadActors(local);}
   else if(foreground&&!active.some(a=>a.x>=b.x-56&&a.x<b.x+312&&a.y>=b.y-56&&a.y<b.y+312))continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
   for(let i=1;i<=2;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(b.offset||0)+(i-1)*16);
   gl.drawArraysInstanced(gl.TRIANGLES,0,18,b.count);this.submittedInstances+=b.count;
  }
  }finally{endGpuPass(gpuToken);}
  if(!raster){const canvas=document.createElement('canvas');raster={canvas,key:null};view[slotName]=raster;}
  if(raster.canvas.width!==width||raster.canvas.height!==height){raster.canvas.width=width;raster.canvas.height=height;}
  const pen=raster.canvas.getContext('2d');pen.clearRect(0,0,width,height);pen.drawImage(this.canvas,0,this.canvas.height-height,width,height,0,0,width,height);raster.key=rasterKey;composite();
  this.active=true;return true;
 }
 stats(){return {gpuBytes:(this.gpuBytes||0)+(this.batchBytes||0),chunks:this.chunks?.size||0,uploads:this.uploads||0,instances:this.instances,culledInstances:this.culledInstances||0,submittedInstances:this.submittedInstances||0};}
 dispose(){if(!this.gl)return;const gl=this.gl;for(const b of this.chunks?.values()||[])gl.deleteBuffer(b.buffer);gl.deleteTexture(this.stateTexture);gl.deleteTexture(this.wakeTexture);gl.deleteBuffer(this.mesh);gl.deleteBuffer(this.buffer);gl.deleteVertexArray(this.vao);gl.deleteProgram(this.program);this.gl=null;this.game=null;this.key=null;}
}
