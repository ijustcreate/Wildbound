import {isAdultDragon} from './dragon-adult-variants.mjs';
import {isFelineCoat,felineCoatVisual} from './feline-coats.mjs';
import {isBasicLion,basicLionAction,basicLionClip,basicLionFrame} from './basic-lion-retarget.mjs';
import {drawWasp} from './wasp-art.mjs';
import {drawBuckbeakNative} from './buckbeak-rig.mjs';
import {deckhandVariant,deckhandHatColor} from './deckhand-variants.mjs';
import {RainActorRim} from './rain-actor-rim.mjs';
import {drawMoonblossomStalker} from './moonblossom-stalker-art.mjs';
import {drawClassicOlthoi} from './olthoi-classic-art.mjs';
import {isClassicOlthoiKind} from './olthoi-classic-rig.mjs';
import {isRetiredOlthoiKind} from './olthoi-island-layout.mjs';
import {drawHiveAlien,isHiveAlienKind} from './hive-alien-art.mjs';
import {drawHiveBroodActor,isBroodArtKind} from './moonblossom-brood-art.mjs';
import {drawTikiCrabWitchDoctor} from './tiki-crab-witch-doctor-art.mjs';
import {drawDrownedReef} from './drowned-reef-art.mjs';
import {drawTikiRitual,drawTikiReefRise} from './tiki-ritual-fx.mjs';
import {handheldPerformanceProfile} from './handheld-profile.mjs';
import {HANDHELD_POSE_BYTES,trimPoseRasters} from './handheld-pose-budget.mjs';
import {dreamClearAt} from './iri-dream.mjs';
import {observeBabblefishCritter,babblefishObserving} from './babblefish-emotes.mjs';
import {nightWildAnimal} from './night-wildlife.mjs';
import {guardianFlight} from './guardian-raven.mjs';
import {drawFlameSkull} from './flame-skull-art.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {GaitSamples} from './pixel-beats.mjs';

import {zombieVisualActor,zombieRevision,zombieMotion} from './zombie-motion.mjs';
import {outlineWidth} from './item-outline.mjs';
import {explorerIdleBeat} from './explorer-idle.mjs';
import {portraitTouchCanvas} from './touch-controls.mjs';
import {drawHappySparkles} from './brinebell-fiddle.mjs';
import {drawMysteryDog} from './mystery-inc-art.mjs';
import {enemyCombatAnimation} from './enemy-combat-animation.mjs';
import {drawTacticalTell} from './combat-tactics-state.mjs';
import {paintTwilightActor,paintTwilightConsumption,twilightActorRole} from './twilight-reality-art.mjs';
import {visualActorId} from './animation-id.mjs';
import {drawGorilla} from './temple.mjs';
import {drawGorillaNative} from './gorilla-native-art.mjs';
import {CapeInertia} from './cape-inertia.mjs';
import {witchHatFrame,WitchHatInertia} from './witch-hat-motion.mjs';
import {merlinBeardFrame} from './merlin-outfit-art.mjs';
import {LocomotionHistory} from './native-locomotion.mjs';
import {characterLightingAt,shadeCharacterSurface} from './character-lighting.mjs';
import {humanoidArtStatus} from './humanoid-hd.mjs';
import {drawAnaconda} from './anaconda-art.mjs';
import {drawWildFauna} from './wild-fauna-art.mjs';
import {drawOtter} from './otter-motion.mjs';
import {championPower} from './arena-drink-state.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {WILD_FAUNA_KINDS} from './wild-fauna-data.mjs';
import {companionVisualActor} from './companion-locomotion.mjs';
import {creaturePackVisualActor} from './creature-pack-animation-routing.mjs';
import {crabForm} from './crab-variants.mjs';
import {bullywugVariantIndex} from './shore-goblin-scale.mjs';
export const usesLegacyWildFaunaArt = actor =>
  WILD_FAUNA_KINDS.includes(actor?.kind) && !['chicken','penguin','river_otter'].includes(actor.kind);
import {beastMotions,beastMotionRevisions} from './beast-motion.mjs';
import {beetleAction,beetleFrame} from './beetle-motion.mjs';
import {tarantulaForm} from './tarantula-variants.mjs';
import {spiderAction,spiderFrame,spiderQueenSample} from './spider-motion.mjs';
import {forestSpiderBristlePhase} from './forest-spider-boss-art.mjs';
import {ScarfInertia} from './school-scarves.mjs';
import {headwearDrawSubject,recordHeadwearTarget,renderedHeadwearFit,wornHeadwear} from './live-edit-headwear.mjs';
import {drawBee,drawBeeHive} from './bee-art.mjs';
import {drawTsetse} from './tsetse-art.mjs';
import {drawRaven} from './raven-art.mjs';
import {drawSnowyOwl,OWL_RENDER_SCALE} from './snowy-owl-art.mjs';
import {drawHunterPet,hunterPetRenderScale} from './hunter-pet-render.mjs';
import {drawSpiderEgg} from './spider-egg-art.mjs';
import { NIGHT_KINDS, STAMPEDE_KINDS, nightMotions, nightMotionRevisions, nightAction, nightFrame } from './night-rigs.mjs';
import {activeVixenLeap} from './forest-fox-rig.mjs';
import {wolfAction,wolfFrame} from './wolf-motion.mjs';
import { ITEMS } from "./items.mjs";
import {
  playerMotion,
  playerModelFor,
  withPlayerPoseCache,
  playerMotionRevision,
  playerFrame,
  playerAction,
  playerLayers,
  drawPlayer,
  directionVector,
  playerHeadwearFacing,
  playerHeadwearPickingBounds,
  playerWitchHatMotion,
  isDefaultExplorer,
} from "./player-motion.mjs";
import {drawVillager} from './villager-motion.mjs';
import {worldMouth} from './dialogue-mouth.mjs';
import {
  lionAction,
  lionFrame,
  lionMotion,
  tigerMotion,
  lionRevision,
  tigerRevision,
} from "./lion-motion.mjs";
import { rigSubject } from "./rig-subjects.mjs";
import {drawLupinTransformation} from './lupin-transformation-art.mjs';
import { animationFrame } from "./frame-playback.mjs";
import { spriteToRgba } from "./pixels.mjs";
import {paintActorAO} from './ambient-occlusion.mjs';
import {celShadingEnabled} from './cel-shading.mjs';
import {cutoutSurface} from './cutout-art.mjs';
import { creatures } from "./definitions.mjs";
import { drawRig } from "./rig-render.mjs";
import {
  rhinoMotion,
  rhinoFrame,
  rhinoMotionRevision,
} from "./rhino-motion.mjs";
import { facingIndex } from "./player-motion.mjs";
import {drawPatronus} from './patronus-art.mjs';
import {drawHeldTorchFlame,hasHeldTorch} from './torch-flame.mjs';

const fallbackSkeletonGear={
  skeleton_deckhand:{hand1:'sword'},
  skeleton_caster:{hand1:'staff',chest:'warlock_robe',cape:'warlock_cape'},
};

function fallbackSkeletonKind(actor){
  const name=actor.sprite||actor.kind;
  if(!Object.hasOwn(fallbackSkeletonGear,name)||actor.rigOverride||
     creatures[name]?.edited||rigSubject(name)?.hasAuthoredAppearance)return null;
  return name;
}

export function actorMotionSubject(actor){
  return rigSubject(fallbackSkeletonKind(actor)?'skeleton':actor.sprite||actor.kind);
}

function renderFallbackSkeleton(actor){
  const kind=fallbackSkeletonKind(actor);
  if(!kind)return actor;
  const action=actor.animationAction;
  const legacyAction=['attack','special','strike'].includes(action);
  const deckhand=kind==='skeleton_deckhand';
  return {...actor,sprite:'skeleton',nativeDeckhand:deckhand,nativeSkeletalHead:kind==='necromancer',
    ...(deckhand?{deckhandVariant:deckhandVariant(actor),deckhandHatColor:deckhandHatColor(actor)}:{}),
    animationAction:legacyAction?(deckhand?'slash':'cast'):action,
    equipment:{...fallbackSkeletonGear[kind],...actor.equipment}};
}

function drawTorchLayer(ctx,torches,actor,time,size,behind){
  for(const torch of torches){
    if(torch.behind===behind)drawHeldTorchFlame(ctx,torch.x,torch.y,time,torch.seed,size/48,actor.torchMotion);
  }
}

// Poses are independent of frame rate. Rasterize articulated parts at 64px,
// then scale with nearest-neighbour sampling to retain actual pixel edges.
import {drawFateAura} from './hardcore-characters.mjs';
import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
const actorRaster=(w,h,kind,old)=>railwayRaster(w,h,kind,old,{cpu:kind==='actor-player-frame'||kind==='actor-seat'}).canvas;
const healthyActorRaster=(old,w,h,kind)=>railwayRasterReady(old)&&old.width===w&&old.height===h?old:actorRaster(w,h,kind,old);
// A 48-unit actor is authored at its native pose scale. Larger bosses use a
// denser paint surface while keeping the very same world bounds and ground pivot.
const rigDensity=size=>Math.min(4,Math.max(1,Math.ceil(size/48)));
function rigFrameSurface(halfSpan,density){
  const surface=document.createElement('canvas');
  surface.width=surface.height=halfSpan*2*density;
  const pen=surface.getContext('2d');
  pen.imageSmoothingEnabled=false;
  if(density>1)pen.scale(density,density);
  pen.translate(halfSpan,halfSpan);
  return surface;
}
import siegeFrames from './siege-frames.mjs';
import {underLoad} from './simulation-cadence.mjs';
const zombieFrames=new Map(),sheets=new Map();
let siegeRevision,compatible;
function siegeSheet(name,revision){
  if(!siegeFrames.sheets[name]||typeof Image==='undefined')return;
  if(revision!==siegeRevision){
    siegeRevision=revision;
    compatible=siegeArtKey()===siegeFrames.key;
  }
  if(!compatible)return;
  if(!sheets.size)for(const id of Object.keys(siegeFrames.sheets)){
    const image=new Image();
    image.src='assets/siege/'+id+'.png';
    image.decode().catch(()=>{});
    sheets.set(id,image);
  }
  const image=sheets.get(name);
  if(image.complete&&image.naturalWidth===1024&&image.naturalHeight===160*siegeFrames.sheets[name])return image;
}
export function siegeArtKey(){
  const data=JSON.stringify([zombieMotion,playerMotion,outlineWidth(),humanoidArtStatus().revision]);
  let hash=2166136261;
  for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619);
  return hash>>>0;
}
function rememberRigFrame(cache,key,surface,pixelBudget){
  let pixels=surface.width*surface.height;
  for(const image of cache.values())pixels+=image.width*image.height;
  while(cache.size&&pixels>pixelBudget){
    const [first,image]=cache.entries().next().value;
    pixels-=image.width*image.height;
    cache.delete(first);
  }
  cache.set(key,surface);
}

function equalFields(a,b){
  if(!a||!b||Object.keys(a).length!==Object.keys(b).length)return false;
  for(const k of Object.keys(a))if(!Object.hasOwn(b,k)||!Object.is(a[k],b[k]))return false;
  return true;
}
// Compare after locomotion and inertia sampling. The destination blit owns
// world placement; the unlit player painter uses local rig coordinates.
// Reflection passes may annotate isPlayer or explicitly supply an absent action.
function poseMiss(key){const probe=globalThis.__wildboundPoseProbe;if(probe)probe[key]=(probe[key]||0)+1;return false;}
const placementField=k=>k==='isPlayer'||k==='x'||k==='y'||k==='characterSurfaceLift';
export function sameLocalPose(a,b){
  if(a.id==null||a.id!==b.id)return false;
  for(const k of Object.keys(a)){
    if(placementField(k)||k==='animationAction'&&a[k]===undefined&&b[k]===undefined)continue;
    if(Object.hasOwn(b,k)&&Object.is(a[k],b[k]))continue;
    if((k==='equipment'||k==='explorerIdle'||k==='capeMotion')&&equalFields(a[k],b[k]))continue;
    return poseMiss(k);
  }
  for(const k of Object.keys(b))if(!placementField(k)&&
    !(k==='animationAction'&&b[k]===undefined)&&!Object.hasOwn(a,k))return poseMiss(k);
  return true;
}

// Scene copies carry isPlayer. Direct player draws can have device 0.
// Keep fractional stride samples even when distant actors use held poses.
function playerStride(actor){
  return actor.isPlayer||actor.device!=null||actor.profileId||actor.kind==='player';
}

export class Animator {
  beginCrowd(game,view){
    this.sceneFrame=(this.sceneFrame||0)+1;
    // Use the last camera bounds. A camera cut may take one draw to
    // qualify, but distant encounters never reduce local lighting.
    const ids=new Set();
    if(game.phase!=='sealing'&&!game.liveEditView&&game.enemies?.length>=24&&view.viewport){
      for(const a of game.enemies)if(a.hp>0&&a.id!=null&&!a.controlledBy&&!a.hunterPet&&
        !a.room&&view.visible(a,view.viewport.w,view.viewport.h,48))ids.add(a.id);
    }
    if(this.crowdGame!==game||this.crowdPoses?.size&&ids.size<24){
      this.crowdPoses=new Map();this.crowdPixels=0;
    }
    if(this.crowdGame!==game||ids.size<24)this.sharedGaits=null;
    if(this.crowdGame!==game){this.gaitSamples=null;this.trailPoses=null;}
    this.crowdGame=game;
    this.crowdIds=ids.size>=24?ids:null;
    this.reduceGaits=!!this.crowdIds&&underLoad(game);
  }
  constructor(assets) {
    this.assets = assets;
    this.surface = actorRaster(64,64,'actor-fallback');
    this.ctx = this.surface.getContext("2d");
    this.frameCache = new WeakMap();
    this.guardianFlights = new WeakMap();
    this.rigSurface = actorRaster(256,256,'actor-rig');
    this.humanoidSurface=actorRaster(512,512,'actor-humanoid');
    this.stampedeFrames = new Map();
    this.playerFrames = new Map();
    this.residentFrames = new Map();
    this.sceneSurfaces = [];
    this.scenePoses = new Map();
    this.playerRevision = playerMotionRevision;
    this.catFrames = new Map();
    this.catRevisions = { lion: lionRevision, tiger: tigerRevision };
    this.beetleFrames=new Map();this.beetleRevision=beastMotionRevisions.beetle;
    this.stampedeRevision = rhinoMotionRevision;
    this.nightStampedeFrames = new Map();
    this.nightStampedeRevisions = { ...nightMotionRevisions };
  }
  // Project the unlit rig alpha once, before scene effects and UI are added.
  drawPlayerShadow(ctx,actor,time,size=48,contact={},azimuth=215){
    if(actor.carriedBy||actor.swimming&&!contact.waterShadow||actor.underBridge)return;
    const dynamic=Number.isFinite(arguments[5])&&!contact.overhead;
    paintActorAO(ctx,actor,size,this.lighting?.quality?.tier&&this.lighting.quality.tier!=="classic"?{...contact,quality:this.lighting.quality,dynamicCast:dynamic||contact.dynamicCast}:dynamic?{...contact,dynamicCast:true}:contact,contact.material);
    const mask=this.playerShadowMask??=document.createElement('canvas');
    const half=Math.ceil(size*1.6);
    if(mask.width!==half*2||mask.height!==half*2)mask.width=mask.height=half*2;
    const pen=mask.getContext('2d');
    // This dedicated mask discards all color in the source-in pass.
    pen.__shadowSilhouette=true;
    pen.clearRect(0,0,mask.width,mask.height);
    pen.save();
    pen.translate(half-actor.x,half-actor.y+(actor.jumpHeight||0)+(actor.groundHeight||0));
    if(actor.stationOwl)drawSnowyOwl(pen,{...actor,owlHeight:0},time,size,{reflection:true});
    else if(actor.hunterPet&&!actor.ritualPet)drawHunterPet(pen,{...actor,owlHeight:0,jumpHeight:0,groundHeight:0,roostHeight:0},{color:actor.collar||'#ccc'},time,size,{reflection:true});
    else this.draw(pen,actor,time,size,true);
    pen.restore();
    pen.save();
    pen.globalCompositeOperation='source-in';
    // Tint and distance fade in the same source-in pass, no extra mask
    // fill or full-frame filtering. Reuse the gradient for a given rig size.
    if(dynamic){
      if(this.playerShadowFade?.half!==half||this.playerShadowFade?.size!==size){
        const fade=pen.createLinearGradient(0,half-size*1.02,0,half-size*.25);
        fade.addColorStop(0,'rgba(22,35,49,.13)');fade.addColorStop(.38,'rgba(22,35,49,.58)');fade.addColorStop(1,'#162331');
        this.playerShadowFade={half,size,fade};
      }
      pen.fillStyle=this.playerShadowFade.fade;
    }else pen.fillStyle='#162331';
    pen.fillRect(0,0,mask.width,mask.height);
    pen.restore();
    const angle=azimuth*Math.PI/180;
    const lift=actor.owlHeight||actor.roostHeight||contact.separation||actor.jumpHeight||0;
    if(contact.projectShadow){
      contact.projectShadow(ctx,()=>this.paintPlayerShadow(ctx,mask,half,actor,contact,angle,lift,dynamic));
      return;
    }
    this.paintPlayerShadow(ctx,mask,half,actor,contact,angle,lift,dynamic);
  }
  paintPlayerShadow(ctx,mask,half,actor,contact,angle,lift,dynamic=false){
    ctx.save();
    ctx.translate(contact.x??actor.x,contact.y??actor.y-(actor.groundHeight||0)+1);
    // Project height along the light vector while keeping the shoe line horizontal.
    if(contact.overhead){
      // Project the animated silhouette directly under a ceiling light.
      if(actor.denSpider)ctx.transform(.98,0,0,.85,0,half*.07);
      else ctx.transform(.94,0,0,-.18,0,0);
    }else{
      const vertical=.73*Math.sin(angle);
      ctx.transform(.97,0,.73*Math.cos(angle),Math.abs(vertical)<.12?(vertical<0?-.12:.12):vertical,0,lift?0:actor.moving?-2.3:-1);
    }
    ctx.globalAlpha*=contact.alpha??Math.max(.16,.38-lift*.003);
    ctx.imageSmoothingEnabled=dynamic;
    if(dynamic)ctx.imageSmoothingQuality='low';
    ctx.drawImage(mask,-half,-half-lift);
    ctx.restore();
  }
  paintRainActor(ctx,actor,size,paint,pose=actor){
    if(!this.rainHaloFrame||ctx.__rainHaloCapture||ctx.__rainHaloExcluded||ctx.__shadowSilhouette)return paint(ctx);
    return (this.rainActorRim??=new RainActorRim()).draw(ctx,this.rainHaloFrame,actor,size,paint,pose);
  }
  paintRainRasterActor(ctx,actor,size,paint){
    if(!this.rainHaloFrame||ctx.__rainHaloCapture||ctx.__rainHaloExcluded||ctx.__shadowSilhouette)return paint(ctx);
    const prev=this.rainImageScope;this.rainImageScope={ctx,actor,size};
    try{return paint(ctx);}finally{this.rainImageScope=prev;}
  }
  paintRainCachedImage(ctx,actor,size,mask,token,image,...args){
    if(!this.rainHaloFrame||ctx.__rainHaloCapture||ctx.__rainHaloExcluded||ctx.__shadowSilhouette)return ctx.drawImage(image,...args);
    return (this.rainActorRim??=new RainActorRim()).image(ctx,this.rainHaloFrame,actor,size,image,args,mask,token);
  }
  rainImage(ctx,image,...args){
    const s=this.rainImageScope;
    return s?.ctx===ctx?this.paintRainCachedImage(ctx,s.actor,s.size,image,null,image,...args):ctx.drawImage(image,...args);
  }
  rainCachedImage(ctx,mask,token,image,...args){
    const s=this.rainImageScope;
    return s?.ctx===ctx?this.paintRainCachedImage(ctx,s.actor,s.size,mask,token,image,...args):ctx.drawImage(image,...args);
  }
  draw(ctx, actor, time, size = 48, shadow=false, collectTorch) {
    if(!shadow&&babblefishObserving(ctx))observeBabblefishCritter(ctx,actor,{offset:size*.6,generic:true});
    if(!actor.nightWildEyes&&nightWildAnimal(this.liveHeadwearGame,actor))actor={...actor,nightWildEyes:true};
    if(actor.equipment?.hand1==='album_medivh_relic'&&!actor.guardianFlight)
      actor={...actor,guardianFlight:guardianFlight(this.guardianFlights,actor,time)};
    if(!actor.fatePainted&&(actor.fate||actor.zombieBite)){
      ctx.save();
      if(actor.fate==='ghost'){ctx.globalAlpha*=.46;ctx.filter='grayscale(.85)';}
      if(actor.zombieBite)ctx.filter='sepia(.45) hue-rotate(43deg)';
      const pose={...actor,fatePainted:true};
      if(actor.fate==='zombie'){pose.sprite='zombie';pose.appearance={...actor.appearance,skin:'#7c975d'};}
      this.draw(ctx,pose,time,size,shadow);ctx.restore();
      if(shadow)return;
      if(actor.zombieBite||actor.fate==='zombie')drawFateAura(ctx,actor,time,size);
      return;
    }
    if(!shadow&&actor.broomMount&&actor.dashTime>0&&Number.isFinite(actor.dashX)){
      ctx.save();
      ctx.translate(actor.x,actor.y-(actor.jumpHeight||0)-13);
      ctx.rotate(Math.atan2(actor.dashY,actor.dashX));
      // Vertical flight is foreshortened; keep the streak cluster anchored
      // tightly around the rider/broom instead of a wide horizontal fan.
      const spread=Math.abs(actor.dashX)<Math.abs(actor.dashY)*.22?.46:1;
      for(let i=0;i<11;i++){
        const y=Math.round((i%2?1:-1)*(4+i*2)*spread),x=-Math.floor((time*290+i*17)%43),length=24+i*7%31;
        ctx.fillStyle='#86e7fa54';ctx.fillRect(x-length,y-1,length,3);
        ctx.fillStyle=i%3?'#fff6c7de':'#e9ffff';ctx.fillRect(x-length+7,y,length-7,1);
        ctx.fillRect(x-length-6,y,3,1);
      }
      ctx.restore();
    }
    if(!shadow&&actor.fiddleHappy)drawHappySparkles(ctx,actor,time);
    if(actor.catTreatUntil>time){
      const left=actor.catTreatUntil-time;
      actor={...actor,tvCrouch:Math.max(0,Math.min(1,left*4,(1.35-left)*5))};
    }
    if(actor.patronus)return drawPatronus(ctx,actor,time,(pen,pose)=>this.draw(pen,pose,time,size));
    const twilightRole=twilightActorRole(this.twilightReality,ctx,actor);
    const view=this.twilightReality,emitterOwner=actor.id;
    if(!shadow&&view?.canvas===ctx.canvas&&view.players.has(emitterOwner)&&
       view.dreamLights.some(s=>s.kind==='lantern'&&s.owner===emitterOwner)){
      actor={...actor,collectDreamemberEmitter:(x,y,side)=>{
        if(!Number.isFinite(x+y))return;
        let hands=view.dreamemberEmitters.get(emitterOwner);
        if(!hands)view.dreamemberEmitters.set(emitterOwner,hands=new Map());
        hands.set(side,{x,y});
      }};
    }
    size=(actor.shackBoggart?actor.boggartSize??size:size)*championPower(actor)*shrinkingScale(actor)*growthScale(actor);
    if(actor.kind==='scorpion_boss')actor={...actor,scorpionRenderScale:size/48};
    if(actor.kind==='moonblossom_stalker'&&actor.shackBoggart==='demogorgon'){if(!shadow)drawMoonblossomStalker(ctx,actor,time,size);return;}
    if(actor.kind==='baby_spider'&&!actor.sprite)actor={...actor,sprite:'spider'};
    if(Number.isFinite(actor.lupinTransformProgress)){drawLupinTransformation(ctx,actor,time,size);return;}
    actor=renderFallbackSkeleton(actor);
    actor=enemyCombatAnimation(actor,rigSubject(actor.sprite||actor.kind)?.data);
    const rig=rigSubject(actor.sprite||actor.kind);
    if(rig&&actor.speechMouth==null){
      const speechMouth=worldMouth(this.liveHeadwearGame?.players,actor);
      if(speechMouth)actor={...actor,speechMouth};
    }
    if (rig?.draw === drawPlayer && portraitTouchCanvas(ctx.canvas)) actor = {...actor, portraitArmClarity:true};
    const headwear=rig?.draw===drawPlayer?headwearDrawSubject(this.liveHeadwearGame,actor):null;
    if(typeof actor.id==='string')actor={...actor,id:visualActorId(actor.id)};
    if((actor.sprite==='player'||actor.sprite?.startsWith('explorer')||!actor.kind)&&playerMotion.locomotionRevision>=1){
      this.locomotionHistory??=new LocomotionHistory();
      if(!playerStride(actor)){
        this.gaitSamples??=new GaitSamples();
        actor=this.gaitSamples.sample(actor,playerAction(actor),time);
      }
      actor={...actor,...this.locomotionHistory.sample(actor,time,playerAction(actor),playerFrame(actor,time))};
    }
    if(actor.idleSeconds!=null&&playerModelFor(actor).gameplayScale&&headwear?.previewView==null&&!actor.tradeGesture&&!actor.shoulderBroom){
      const explorerIdle=explorerIdleBeat(actor.idleSeconds,actor.lookAge==null?null:'look',actor.lookAge);
      actor={...actor,explorerIdle,locomotionHeadDirection:actor.locomotionHeadDirection+explorerIdle.turn*1.2};
    }
    if(headwear?.previewView!=null){
      const [faceX,faceY]=directionVector(headwear.previewView);
      actor={...actor,faceX,faceY,liveHeadwearPreviewView:headwear.previewView};
    }
    const headwearView=headwear?playerHeadwearFacing(actor,rig.data):null;
    const liveHeadwearFit=headwear?.key&&renderedHeadwearFit(this.liveHeadwearGame,headwear.key,headwearView);
    if(liveHeadwearFit)actor={...actor,liveHeadwearFit};
    if((rig?.draw===drawPlayer||rig?.draw===drawVillager)&&ITEMS[wornHeadwear(actor)]?.style==='witch'){
      this.witchHatInertia??=new WitchHatInertia();
      actor={...actor,witchHatInertia:this.witchHatInertia.sample(actor,time)};
    }
    const cape=actor.equipment?.cape||actor.field?.cosmetics?.cape;
    const torch=rig?.draw===drawPlayer&&hasHeldTorch(actor);
    const movingHair=actor.appearance?.hair&&actor.appearance.hair!=='crop';
    if(cape||torch||movingHair){
      this.capeInertia??=new CapeInertia();
      const motion=this.capeInertia.sample(actor,time);
      if(cape)actor={...actor,capeMotion:motion};
      if(movingHair&&motion)actor={...actor,hairWind:Math.min(1.12,Math.hypot(motion.vx,motion.vy*1.4)/140)};
      if(torch)actor={...actor,torchMotion:motion};
    }
    if(ITEMS[actor.equipment?.back||actor.field?.cosmetics?.back]?.scarf){this.scarfInertia??=new ScarfInertia();actor={...actor,scarfMotion:this.scarfInertia.sample(actor,time)};}
    const groundActor=actor;
    if(actor.kind==='imp'){
      size*=.7;
      const airborne=actor.hp>0?1:actor.ragdollPose?Math.max(0,1-((actor.deathTimer||0)/.34)**2):0;
      actor={...actor,y:actor.y-(actor.impFlightHeight??20)*airborne};
    }
    if(['succubus','succubus_humanoid'].includes(actor.kind)&&actor.hp>0&&actor.succubusFlightHeight>0)actor={...actor,y:actor.y-actor.succubusFlightHeight};
    if(actor.kind==='bat'&&actor.roostHeight>0)actor={...actor,y:actor.y-actor.roostHeight};
    if(actor.jumpHeight>0||actor.groundHeight>0)actor={...actor,y:actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)};
    // Queen leap is visual only; the groundActor and collision remain at the original ground contact.
    if(activeVixenLeap(actor,time)&&actor.vixenLeapLift>0)actor={...actor,y:actor.y-Math.min(32,actor.vixenLeapLift)};
    if(shadow)return withPlayerPoseCache(()=>this.drawActor(ctx,['tiki_crab_witch_doctor','drowned_reef'].includes(actor.kind)?{...actor,tikiFxHidden:true}:actor,time,size,null,()=>{}));
    const character=rig?.data?.joints?.handL;
    const articulatedLighting=['snake','scorpion','scorpion_boss'].includes(actor.kind);
    const lighting=(character||articulatedLighting)&&this.lighting&&(actor.houseSiege||!this.crowdIds?.has(actor.id))?
      characterLightingAt(this.lighting,groundActor,{lift:groundActor.y-actor.y,bodyHeight:(articulatedLighting?(actor.kind==='snake'?5:actor.kind==='scorpion'?8:13):22)*size/48}):null;
    const paint=()=>withPlayerPoseCache(()=>{
      if(headwear?.picking&&ctx.globalAlpha>=.9){
        const {bounds,hatBounds}=playerHeadwearPickingBounds(actor,time,size,rig.data,headwear.itemId);
        recordHeadwearTarget(this.liveHeadwearGame,headwear,bounds,hatBounds,headwearView);
      }
      const consumed=this.twilightReality?.canvas===ctx.canvas&&actor.twilightConsumption>0&&!dreamClearAt(this.twilightReality?.dreamLights,actor.x,actor.y);
      if(consumed)paintTwilightConsumption(ctx,actor,time,size,false);
      const captureTorch=collectTorch?torch=>collectTorch({...torch,scale:size/48,motion:actor.torchMotion}):undefined;
      if(captureTorch)captureTorch.keepActorTint=true;
      const draw=pen=>celShadingEnabled()&&character&&(pen===ctx||pen.__rainHaloCapture)?this.drawCutoutCharacter(pen,actor,time,size,lighting,captureTorch):this.drawActor(pen,actor,time,size,lighting,captureTorch);
      const direct=celShadingEnabled()&&character||isClassicOlthoiKind(actor.kind)||isRetiredOlthoiKind(actor.kind)||isBroodArtKind(actor.kind)||isHiveAlienKind(actor.kind)||actor.hunterPet&&actor.owlVariant||usesLegacyWildFaunaArt(actor)||['tiki_crab_witch_doctor','drowned_reef','flame_skull','scooby_doo','river_otter','raven','crow','anaconda','bee','tsetse','bee_hive','gorilla','spider_egg'].includes(actor.kind);
      const result=twilightRole?paintTwilightActor(this,ctx,actor,time,size,twilightRole,draw):direct?this.paintRainActor(ctx,groundActor,size,draw,actor):this.paintRainRasterActor(ctx,groundActor,size,draw);
      if(consumed)paintTwilightConsumption(ctx,actor,time,size,true);
      drawTacticalTell(ctx,actor,time,size);
      return result;
    });
    if (this.metrics?.enabled)
      return this.metrics.measure("animation", () =>
        paint(),
      );
    return paint();
  }
  drawCutoutCharacter(ctx,actor,time,size,lighting,collectTorch){
    const source=this.cutoutSource=healthyActorRaster(this.cutoutSource,320,320,'actor-cutout');
    const c=source.getContext('2d');c.resetTransform();c.clearRect(0,0,320,320);c.globalAlpha=1;c.filter='none';c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=false;
    const scale=96/size;c.setTransform(scale,0,0,scale,160,160);
    const torches=[];
    this.cutoutPose=null;
    const capture=actor.collectDreamemberEmitter;
    this.drawActor(c,{...actor,x:0,y:0,collectDreamemberEmitter:capture?(x,y,side)=>capture(actor.x+x,actor.y+y,side):undefined},time,size,null,torch=>torches.push({...torch,x:actor.x+torch.x,y:actor.y+torch.y}));
    const surface=cutoutSurface(source,{pixelScale:2,outputScale:4,pose:this.cutoutPose,size}),span=160*size/48;
    if(collectTorch)torches.forEach(collectTorch);
    else drawTorchLayer(ctx,torches,actor,time,size,true);
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(this.litFrame(surface,lighting,span,actor),actor.x-span/2,actor.y-span/2,span,span);ctx.restore();
    if(!collectTorch)drawTorchLayer(ctx,torches,actor,time,size,false);
  }
  litFrame(surface,lighting,worldWidth,actor){
    const amount=growthScale(actor)-1;
    if(amount>0){
      // Tint a copy so cached poses and the other player's lighting stay intact.
      const glow=this.growthFrame=healthyActorRaster(this.growthFrame,surface.width,surface.height,'actor-growth');
      const c=glow.getContext('2d'),pulse=.5+.5*Math.cos(actor.field.mushroomRemaining*Math.PI*3);
      c.clearRect(0,0,glow.width,glow.height);
      c.save();
      c.shadowColor='rgba(170,72,255,'+amount*(.48+.26*pulse)+')';
      c.shadowBlur=6*surface.width/worldWidth;
      c.drawImage(surface,0,0);
      c.globalCompositeOperation='source-atop';
      const center=glow.width/2,chest=center-20*glow.height/worldWidth*growthScale(actor);
      const light=c.createRadialGradient(center,chest,0,center,chest,glow.height*.18);
      light.addColorStop(0,'rgba(255,231,255,'+amount*(.05+.22*pulse)+')');
      light.addColorStop(1,'rgba(209,146,255,'+amount*.025+')');
      c.fillStyle=light;
      c.fillRect(0,0,glow.width,glow.height);
      c.restore();
      surface=glow;
    }
    if(!lighting?.lights.length&&!lighting?.probe)return surface;
    const target=this.litSurface=healthyActorRaster(this.litSurface,surface.width,surface.height,'actor-lit');
    const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.imageSmoothingEnabled=false;c.drawImage(surface,0,0);
    shadeCharacterSurface(target,lighting.lights.length?lighting:{...lighting,sun:0},{pixelsPerWorld:surface.width/worldWidth});return target;
  }
  // Reuse the native rig at its authored frame rate across both cameras.
  // Unusual costumes, editor previews and ragdolls retain the full painter.
  zombieStamp(actor,time,size){
    if(actor.kind!=='zombie'||actor.zombieVariant==='gravebell'&&(actor.attack||actor.zombieWindup||actor.animationAction||actor.hp<=0)||actor.rigOverride||actor.ragdollPose||actor.fate||actor.appearance||
       actor.itemArtItems||actor.speechMouth||actor.controlledBy||actor.equipment&&Object.values(actor.equipment).some(Boolean)||
       !actor.houseSiege||actor.sprite&&actor.sprite!=='zombie')return;
    const plain=!actor.animationAction&&actor.hp>0&&!actor.flash&&!actor.frozen&&!actor.attack&&!actor.zombieWindup&&actor.state!=='snared'&&actor.poseTime===undefined&&actor.playerFrame===undefined&&!actor.charge;
    const a=plain?null:zombieVisualActor(actor);
    const action=plain?(actor.moving?(actor.zombieVariant==='runner'&&zombieMotion.clips.run?'run':'walk'):'idle'):a.animationAction;
    const clip=zombieMotion.clips[action];
    if(!clip)return;
    const raw=plain?(actor.moving?(actor.step||0)*1.4:time*clip.fps):playerFrame(a,time,zombieMotion,action);
    if(!Number.isFinite(raw))return;
    const frame=Math.floor(clip.loop?(raw%clip.length+clip.length)%clip.length:Math.min(clip.length-1,Math.max(0,raw)));
    const revision=[zombieRevision,playerMotionRevision,humanoidArtStatus().revision,outlineWidth()].join('/');
    const dir=facingIndex(actor.faceX,actor.faceY),unit=size/(48*4);
    const sheet=!this.bakingSiege&&!actor.flash&&!actor.frozen&&siegeSheet(actor.zombieVariant+'-'+action,revision);
    if(sheet){
      this.siegeHits=(this.siegeHits||0)+1;
      return {image:sheet,sx:dir*128,sy:frame*160,x:Math.round(actor.x-256*unit)+128*unit,y:Math.round(actor.y-256*unit),w:256*unit,h:320*unit};
    }
    const key=[revision,actor.zombieVariant,dir,action,frame,+(actor.flash>0),+(actor.frozen>0)].join('/');
    let image=zombieFrames.get(key);
    if(image)zombieFrames.delete(key);
    else{
      const pen=this.humanoidSurface.getContext('2d');
      this.localPose=null;
      pen.clearRect(0,0,512,512);pen.save();pen.setTransform(4,0,0,4,256,256);
      rigSubject('zombie').draw(pen,{...actor,animationAction:action,playerFrame:frame},time);
      pen.restore();
      image=document.createElement('canvas');image.width=256;image.height=320;
      image.getContext('2d').drawImage(this.humanoidSurface,-128,0);
      if(zombieFrames.size>=320)zombieFrames.delete(zombieFrames.keys().next().value);
      this.zombieMisses=(this.zombieMisses||0)+1;
    }
    zombieFrames.set(key,image);
    // Match the uncached 512px humanoid surface (4 samples per rig pixel).
    return {image,x:Math.round(actor.x-256*unit)+128*unit,y:Math.round(actor.y-256*unit),w:256*unit,h:320*unit};
  }
  drawActor(ctx, actor, time, size = 48,lighting=null,collectTorch) {
    if(isClassicOlthoiKind(actor.kind)){drawClassicOlthoi(ctx,actor,time,size);return;}
    if(isRetiredOlthoiKind(actor.kind))return; // defensive, never draw a retired form
    if(isBroodArtKind(actor.kind)){drawHiveBroodActor(ctx,actor,time,size);return;}
    if(isHiveAlienKind(actor.kind)){drawHiveAlien(ctx,actor,time,size);return;}
    if(actor.kind==='tiki_crab_witch_doctor'){drawTikiRitual(ctx,actor,size,'back');drawTikiCrabWitchDoctor(ctx,{actor,time,x:actor.x,y:actor.y,scale:size/48,progress:actor.hp<=0?Math.min(1,(actor.deathTimer||0)/.7):actor.flash>0?Math.max(0,1-actor.flash/.2):actor.tikiProgress});drawTikiRitual(ctx,actor,size,'front');return;}
    if(actor.kind==='drowned_reef'){if(!drawTikiReefRise(ctx,actor,time,size,drawDrownedReef))drawDrownedReef(ctx,actor,time,size);return;}
    if(actor.houseSiege&&!lighting?.lights.length){
      const stamp=this.zombieStamp(actor,time,size);
      if(stamp){
        ctx.imageSmoothingEnabled=false;
        if(stamp.sx!==undefined)this.rainCachedImage(ctx,stamp.image,"siege",stamp.image,stamp.sx,stamp.sy,128,160,stamp.x,stamp.y,stamp.w,stamp.h);
        else this.rainCachedImage(ctx,stamp.image,"siege",stamp.image,stamp.x,stamp.y,stamp.w,stamp.h);
        return;
      }
    }
    if(actor.kind==='flame_skull'){drawFlameSkull(ctx,actor,time);return;}
    if(actor.kind==='scooby_doo'){drawMysteryDog(ctx,actor,time,size);return;}
    if(actor.hunterPet===true&&actor.owlVariant){
      drawSnowyOwl(ctx,{...actor,owlHeight:0,owlPhase:actor.moving?'fly':'perch'},time,size);
      return;
    }
    if(actor.kind==='great_owl'&&actor.owlVariant!=='parrot')size*=OWL_RENDER_SCALE;
    if(actor.hunterPet===true)size*=hunterPetRenderScale(actor.kind);
    if(actor.kind==='river_otter'){drawOtter(ctx,actor,time,size);return;}
    if(drawRaven(ctx,actor,time,size))return;
    if(actor.kind==='anaconda'){drawAnaconda(ctx,actor,time);return;}
    if(usesLegacyWildFaunaArt(actor)){
      if(actor.kind==='scorpion'&&lighting?.lights.length){
        const span=Math.ceil(size*2),surface=this.scorpionLitBase=healthyActorRaster(this.scorpionLitBase,span,span,'scorpion-light'),c=surface.getContext('2d');
        c.clearRect(0,0,span,span);drawWildFauna(c,{...actor,x:span/2,y:span/2},time,size);
        ctx.imageSmoothingEnabled=false;this.rainImage(ctx,this.litFrame(surface,lighting,span,actor),Math.round(actor.x-span/2),Math.round(actor.y-span/2));
      }else drawWildFauna(ctx,actor,time,size);
      return;
    }
    if(actor.kind==='bee'){drawBee(ctx,actor,time,size);return;}
    if(actor.kind==='wasp'){drawWasp(ctx,actor,time,size);return;}
    if(actor.kind==='buckbeak'||actor.sprite==='buckbeak'){ctx.save();ctx.translate(actor.x,actor.y);ctx.scale(size/48,size/48);drawBuckbeakNative(ctx,{...actor,x:0,y:0},time);ctx.restore();return;}
    if(actor.kind==='tsetse'){drawTsetse(ctx,actor,time,size);return;}
    if(actor.kind==='bee_hive'){drawBeeHive(ctx,actor,time,size);return;}
    if(actor.kind==='gorilla_modern'){drawGorillaNative(ctx,actor,time);return;}
    if(actor.kind==='gorilla'){drawGorilla(ctx,actor,time);return;}
    if(actor.kind==='spider_egg'){
      drawSpiderEgg(ctx,actor);ctx.fillStyle='#fff4ca';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText(Math.max(0,Math.ceil(actor.hatchIn))+'s',actor.x,actor.y-23);return;
    }
    const nameKey = actor.sprite || actor.kind,
      rig = actor.rigOverride || creatures[nameKey]?.rig;
    const explicitPose=actor.animationAction||Number.isFinite(actor.playerFrame)||Number.isFinite(actor.poseTime)||Number.isFinite(actor.animationProgress);
    actor=companionVisualActor(actor,rigSubject(nameKey)?.data);
    actor=creaturePackVisualActor(actor);
    // Players have exactly one animation path. Old sheets and creature modes
    // cannot override the shared player definition loaded by Animation Studio.
    const subject=rigSubject(nameKey);
    const density=isAdultDragon(actor)?2:rigDensity(size);
    if (subject) {
      const torch=subject.draw===drawPlayer&&hasHeldTorch(actor);
      const emitter=subject.draw===drawPlayer&&actor.collectDreamemberEmitter;
      const hat=wornHeadwear(actor);
      const tallHat=hat==='greyhaven_starwatch_hat'||ITEMS[hat]?.tallHeadwear;
      if((nameKey==='player'||nameKey?.startsWith('explorer'))&&actor.trainRide?.seat&&actor.animationAction==='train_sit'&&
         !actor.rigOverride&&!actor.itemArtItems&&!actor.moving&&actor.hp>0&&!(actor.flash>0)&&!(actor.hit>0)&&
         !(actor.attack>0)&&!(actor.charge>0)&&!actor.bowAiming&&!actor.swordPolish&&!actor.carryingItem&&
         !actor.heldChickenId&&!actor.broomMount&&!torch&&!emitter&&actor.equipment?.head!=='jack_o_lantern'&&
         !['hand1','hand2'].some(slot=>ITEMS[actor.equipment?.[slot]]?.energyBlade)&&!playerLayers(actor,time).length){
        this.seatedFrames??=new Map();
        const clip=playerMotion.clips.train_sit,raw=playerFrame(actor,time,playerMotion,'train_sit');
        const frame=Math.floor((clip.loop?(raw%clip.length+clip.length)%clip.length:raw)*2)/2;
        const scarf=actor.scarfMotion?.tails?.map(t=>[Math.round(t.x),Math.round(t.y),Math.round(t.z)]);
        const cape=actor.capeMotion&&[Math.round(actor.capeMotion.vx/20),Math.round(actor.capeMotion.vy/20),Math.floor(actor.capeMotion.phase*2)%13];
        if(ITEMS[wornHeadwear(actor)]?.style==='witch')actor={...actor,witchHatMotion:playerWitchHatMotion(actor,time)};
        const key=JSON.stringify([outlineWidth(),nameKey,playerMotionRevision,humanoidArtStatus().revision,facingIndex(actor.faceX,actor.faceY),playerHeadwearFacing(actor),frame,actor.speechMouth,
          actor.appearance,isDefaultExplorer(actor),actor.equipment,Object.values(actor.equipment||{}).map(id=>ITEMS[id]?.artRevision||0),actor.field?.cosmetics,
          (actor.inventory||[]).filter(item=>ITEMS[item?.type]?.relic).slice(0,2).map(item=>item.type),scarf,cape,Math.sin(time*2)>0,actor.liveHeadwearFit,
          actor.witchHatMotion&&witchHatFrame(actor.witchHatMotion),merlinBeardFrame(actor,time)]);
        const halfSpan=tallHat?72:64,drawSize=size*halfSpan/24;
        const bounded=handheldPerformanceProfile();
        let seat=this.seatedFrames.get(key);
        if(railwayRasterReady(seat))this.seatedFrames.delete(key);
        else{
          if(seat)this.seatedFrames.delete(key);
          const old=bounded?trimPoseRasters(this.seatedFrames,(halfSpan*8)**2*4,HANDHELD_POSE_BYTES.seated,40):null;
          seat=bounded?healthyActorRaster(old,halfSpan*8,halfSpan*8,'actor-seat'):actorRaster(halfSpan*8,halfSpan*8,'actor-seat');
          const pen=seat.getContext('2d');if(old)pen.clearRect(0,0,seat.width,seat.height);if(bounded)pen.save();pen.scale(4,4);pen.translate(halfSpan,halfSpan);
          try{rigSubject(nameKey).draw(pen,{...actor,playerFrame:frame},time);}finally{if(bounded)pen.restore();}
          if(this.seatedFrames.size>=40)this.seatedFrames.delete(this.seatedFrames.keys().next().value);
        }
        this.seatedFrames.set(key,seat);
        ctx.imageSmoothingEnabled=false;
        if(this.cutoutSource&&ctx.canvas===this.cutoutSource)this.cutoutPose=seat;
        this.rainImage(ctx,this.litFrame(seat,lighting,drawSize),Math.round(actor.x-drawSize/2),Math.round(actor.y-drawSize/2),drawSize,drawSize);
        return;
      }
      if(['spider','tarantula'].includes(nameKey)&&(!explicitPose||actor.enemyCombatFrame)&&!actor.rigOverride){
        this.spiderFrames??=new Map();
        const model=beastMotions[nameKey],action=spiderAction(actor),clip=model.clips[action]||model.clips.idle,raw=spiderFrame(actor,time,model);
        const frame=Math.floor((clip.loop?(raw%clip.length+clip.length)%clip.length:Math.max(0,Math.min(clip.length-1,raw)))*2)/2;
        const sample=spiderQueenSample(actor,time,action);
        const poseFrame=this.reduceGaits&&!sample&&clip.loop&&this.crowdIds.has(actor.id)?Math.floor(frame):frame;
        const key=sample?[density,nameKey,beastMotionRevisions[nameKey],'queen',sample.direction,sample.mode,sample.t,sample.phase,sample.drive,!!actor.nightWildEyes].join(':'):
          [density,nameKey,beastMotionRevisions[nameKey],facingIndex(actor.faceX,actor.faceY),action,poseFrame,actor.kind==='baby_spider',!!(actor.denQueen||actor.forestGiant),!!actor.nightWildEyes,tarantulaForm(actor).key,actor.forestBossSkin||'',forestSpiderBristlePhase(actor,time,poseFrame)].join(':');
        let surface=this.spiderFrames.get(key);
        if(!surface){surface=rigFrameSurface(64,density);const pen=surface.getContext('2d');rigSubject(nameKey).draw(pen,{...actor,playerFrame:poseFrame,forestBristlePhase:forestSpiderBristlePhase(actor,time,poseFrame)},time,model);rememberRigFrame(this.spiderFrames,key,surface,128*128*128);}
        ctx.imageSmoothingEnabled=false;this.rainCachedImage(ctx,surface,key,surface,Math.round(actor.x-size*4/3),Math.round(actor.y-size*4/3),size*8/3,size*8/3);return;
      }
      if(['beetle','beetle_amber','beetle_amethyst'].includes(nameKey)&&(!explicitPose||actor.enemyCombatFrame)&&!actor.rigOverride){
        const revision=[beastMotionRevisions.beetle,beastMotionRevisions.beetle_amber,beastMotionRevisions.beetle_amethyst].join(':');if(this.beetleRevision!==revision){this.beetleFrames.clear();this.beetleRevision=revision;}
        const model=beastMotions[nameKey],action=beetleAction(actor),clip=model.clips[action]||model.clips.idle,raw=beetleFrame(actor,time,model);
        const frame=Math.floor((clip.loop?(raw%clip.length+clip.length)%clip.length:Math.max(0,Math.min(clip.length-1,raw)))*2)/2;
        const poseFrame=this.reduceGaits&&clip.loop&&this.crowdIds.has(actor.id)?Math.floor(frame):frame;
        const key=[density,nameKey,facingIndex(actor.faceX,actor.faceY),action,poseFrame,!!actor.nightWildEyes].join(':');let surface=this.beetleFrames.get(key);
        if(!surface){surface=rigFrameSurface(48,density);const c=surface.getContext('2d');rigSubject(nameKey).draw(c,{...actor,playerFrame:poseFrame},time,model);rememberRigFrame(this.beetleFrames,key,surface,128*96*96);}
        ctx.imageSmoothingEnabled=false;this.rainCachedImage(ctx,surface,key,surface,Math.round(actor.x-size),Math.round(actor.y-size),size*2,size*2);return;
      }
      if (STAMPEDE_KINDS.includes(nameKey) && actor.state === 'stampede' && !actor.aggro &&
          !(actor.flash > 0) && !(actor.hit > 0) && !(actor.hp <= 0) && !actor.dead &&
          !actor.animationAction && !Number.isFinite(actor.playerFrame) && !Number.isFinite(actor.poseTime) &&
          !Number.isFinite(actor.animationProgress) && !actor.rigOverride) {
        if (this.nightStampedeRevisions[nameKey] !== nightMotionRevisions[nameKey]) {
          this.nightStampedeFrames.clear();
          this.nightStampedeRevisions[nameKey] = nightMotionRevisions[nameKey];
        }
        const model = nightMotions[nameKey], action = nightAction(nameKey, actor, model), clip = model.clips[action];
        const raw = nightFrame(nameKey, actor, time, model), sample = Math.floor(((raw % clip.length + clip.length) % clip.length) * 2) / 2;
        const key = [density, nameKey, facingIndex(actor.faceX, actor.faceY), action, sample,!!actor.nightWildEyes].join(':');
        let surface = this.nightStampedeFrames.get(key);
        if (!surface) {
          surface = rigFrameSurface(128,density);
          const cc = surface.getContext('2d');
          rigSubject(nameKey).draw(cc, { ...actor, playerFrame: sample }, time, model);
          rememberRigFrame(this.nightStampedeFrames,key,surface,192*256*256);
        }
        ctx.imageSmoothingEnabled = false;
        this.rainCachedImage(ctx,surface,key,surface, Math.round(actor.x - size * 8 / 3), Math.round(actor.y - size * 8 / 3), size * 16 / 3, size * 16 / 3);
        return;
      }
      // Reuse the existing unlit explorer cache for repeating straight
      // strides. Position, shadows and local lights remain per draw.
      const explorer=nameKey==='player'||nameKey?.startsWith('explorer');
      const gait=explorer&&playerAction(actor);
      // A wall portrait explicitly requests idle even between gestures. Let
      // those poses use the same clip samples as other resting characters.
      const restingPortrait=actor.portrait&&actor.animationAction==='idle'&&!this.crowdGame?.liveEditView;
      const stridePose=(gait==='walk'||gait==='run')&&!playerStride(actor)&&this.scenePass&&underLoad(this.crowdGame)&&
        !this.crowdGame.liveEditView&&!actor.reedwatchKit&&!actor.trainRide&&!actor.fate&&
        !actor.swimming&&!actor.broomMount&&!actor.tradeGesture&&!actor.ragdollPose&&
        !actor.itemArtItems&&!actor.layerPreview&&!actor.flash&&!actor.blocking&&
        !actor.speechMouth&&!actor.witchHatMotion&&!actor.heldChickenId&&!actor.vehicleId&&
        !actor.explorerIdle?.gesture&&!actor.scarfMotion&&!actor.capeMotion&&!actor.swordChargeAim;
      if (
        explorer && !actor.guardianFlight &&
        !actor.swordChargeAim && !(actor.charge>0) && !actor.swordPolish &&
        (!actor.animationAction||restingPortrait) &&
        !Number.isFinite(actor.playerFrame) &&
        !Number.isFinite(actor.poseTime) &&
        !actor.rigOverride &&
        !(actor.hit > 0) &&
        !actor.equipment?.cape &&
        !actor.field?.cosmetics?.cape &&
        !actor.shoulderBroom && !torch && !emitter &&
        !ITEMS[actor.equipment?.back||actor.field?.cosmetics?.back]?.scarf &&
        actor.equipment?.head !== 'jack_o_lantern' && actor.equipment?.head !== 'bone_carver_crown' && actor.equipment?.gloves !== 'bone_carver_claws' &&
        (gait==="idle"||stridePose) && !playerLayers(actor,time).length && !actor.locomotionTransition && !actor.tvCrouch && !actor.locomotionTurning
      ) {
        if (this.playerRevision !== playerMotionRevision) {
          this.playerFrames.clear();
          this.residentFrames.clear();
          this.playerRevision = playerMotionRevision;
        }
        const idleModel=playerModelFor(actor),clip=idleModel.clips[gait]||idleModel.clips.idle;
        // The fitted idle clip samples at 36 Hz, breathing at 15 Hz. Two
        // independent clocks invalidated every pose at 30 FPS. Sample both
        // together for quiet background residents, staggered by identity.
        // Keep facing, lighting and placement live, and never hold a gesture.
        if((restingPortrait||actor.reedwatchResident)&&gait==='idle'&&!actor.speechMouth&&
           !actor.explorerIdle?.gesture&&!this.crowdGame?.liveEditView){
          const phase=((actor.id>>>0)%31)/31;
          const sample=Math.max(0,(Math.floor(time*15+phase)-phase)/15);
          if(actor.explorerIdle&&actor.idleSeconds!=null)
            actor={...actor,explorerIdle:explorerIdleBeat(actor.idleSeconds-(time-sample))};
          time=sample;
        }
        const samples=stridePose?1:2;
        const cycle=(playerFrame(actor,time)%clip.length+clip.length)%clip.length;
        const frame=Math.floor(cycle*samples)/samples;
        if(ITEMS[wornHeadwear(actor)]?.style==='witch')actor={...actor,witchHatMotion:playerWitchHatMotion(actor,time)};
        const key = JSON.stringify([
          outlineWidth(),nameKey,idleModel.gameplayScale,gait,actor.speechMouth,
          stridePose&&actor.locomotionVisualDirection,stridePose&&actor.locomotionHeadDirection,actor.explorerIdle?.tick,actor.explorerIdle?.gesture,actor.explorerIdle?.u,humanoidArtStatus().revision,
          facingIndex(actor.faceX, actor.faceY),
          playerHeadwearFacing(actor),
          frame,
          actor.equipment,
          Object.values(actor.equipment||{}).map(id=>ITEMS[id]?.artRevision||0),
          actor.appearance,
          actor.greyhavenCostume,
          actor.easterCostume,actor.halloweenCostume,actor.holidayVisitor,actor.holidayLift,actor.caroling,
          actor.scoobyCaseCostume,
          isDefaultExplorer(actor),
          !!actor.portraitArmClarity,!!restingPortrait,
          actor.field?.cosmetics,
          (actor.inventory || [])
            .filter((i) => ITEMS[i?.type]?.relic)
            .slice(0, 2)
            .map((i) => i.type),
          Math.sin(time * 2) > 0,
          actor.liveHeadwearFit,
          actor.witchHatMotion&&witchHatFrame(actor.witchHatMotion),
          merlinBeardFrame(actor,time),
        ]);
        const halfSpan=tallHat?72:48,drawSize=size*halfSpan/24;
        // Two independent clocks drive breathing and the underlying clip.
        // In crowds the previous tick for each resident is useful for repeat
        // passes, but older ticks almost never recur inside the FIFO window.
        // A moving train carries the same actors through different scenery.
        // Reuse their drawing boards, never a different pose's pixels.
        const resident=!stridePose&&this.scenePass&&(actor.reedwatchResident||
          (this.aboardScene&&actor.id!=null?'rail:'+nameKey+':'+actor.id:null));
        if(resident)this.residentsVisible=true;
        const slot=resident&&this.residentFrames.get(resident);
        let surface = resident?(slot?.key===key?slot.surface:null):this.playerFrames.get(key);
        if(surface&&!railwayRasterReady(surface)){if(!resident)this.playerFrames.delete(key);surface=null;}
        // Keep recurring poses hot when other actors stream through the view.
        const bounded=handheldPerformanceProfile();
        if(surface&&!resident&&(bounded||this.playerFrames.size>=64)){
          this.playerFrames.delete(key);
          this.playerFrames.set(key,surface);
        }
        // Evict before repainting so a failed draw cannot expose partial pixels
        // under the old key. Resident slots have their own independent bound.
        const evict=!resident&&!surface&&this.playerFrames.size>=64;
        this.onIdleFrame?.(key,!!surface,resident?!slot:!surface&&!evict);
        if (!surface) {
          if(bounded&&!resident){
            surface=trimPoseRasters(this.playerFrames,(halfSpan*8)**2*4,HANDHELD_POSE_BYTES.player,64);
          }else if(evict){
            const oldest=this.playerFrames.keys().next().value;
            surface=this.playerFrames.get(oldest);
            this.playerFrames.delete(oldest);
          }else surface = slot?.surface;
          if(slot)slot.key=null;
          if(surface)this.cutoutIdentities?.delete(surface);
          surface=healthyActorRaster(surface,halfSpan*8,halfSpan*8,'actor-player-frame');
          const cc = surface.getContext('2d');
          if(slot||evict||bounded)cc.clearRect(0,0,surface.width,surface.height);
          cc.save();
          try{
            cc.scale(4,4);cc.translate(halfSpan,halfSpan);cc.imageSmoothingEnabled=false;
            rigSubject(nameKey).draw(cc, { ...actor, playerFrame: frame }, time);
          }finally{cc.restore();}
          if(resident){
            if(bounded){
              // Replacing a slot must not count its former pixels twice.
              this.residentFrames.delete(resident);
              trimPoseRasters(this.residentFrames,surface.width*surface.height*4,HANDHELD_POSE_BYTES.resident,12,v=>v.surface);
            }else if(!slot&&this.residentFrames.size>=12)this.residentFrames.delete(this.residentFrames.keys().next().value);
            this.residentFrames.set(resident,{key,surface});
          }else{
            this.playerFrames.set(key, surface);
          }
        }
        if(this.cutoutSource&&ctx.canvas===this.cutoutSource){
          const ids=this.cutoutIdentities??=new WeakMap();
          if(!ids.has(surface))ids.set(surface,{});
          this.cutoutPose=ids.get(surface);
        }
        ctx.imageSmoothingEnabled = false;
        this.rainCachedImage(ctx,surface,key,
          this.litFrame(surface,lighting,drawSize,collectTorch&&!collectTorch.keepActorTint?null:actor),
          Math.round(actor.x - drawSize/2),
          Math.round(actor.y - drawSize/2),
          drawSize,
          drawSize,
        );
        return;
      }
      if (
        ["lion", "tiger"].includes(nameKey) && !isFelineCoat(nameKey) &&
        !actor.wildDrinkPose && !actor.habitatForageLean && !actor.animationAction &&
        !Number.isFinite(actor.playerFrame) &&
        !Number.isFinite(actor.poseTime) &&
        !actor.rigOverride &&
        !(actor.flash > 0) &&
        !(actor.hit > 0) &&
        ["idle", "run"].includes(lionAction(actor))
      ) {
        const motion = nameKey === "tiger" ? tigerMotion : lionMotion,
          revision = nameKey === "tiger" ? tigerRevision : lionRevision;
        if (this.catRevisions[nameKey] !== revision) {
          this.catFrames.clear();
          this.catRevisions[nameKey] = revision;
        }
        const basic = isBasicLion(actor,motion), action = basic?basicLionAction(actor):lionAction(actor),
          clip = basic?basicLionClip(actor):motion.clips[action],
          frame =
            Math.floor(
              ((((basic?basicLionFrame(actor,time,action):lionFrame(actor, time, motion)) % clip.length) + clip.length) %
                clip.length) *
                2,
            ) / 2;
        const key = [
          nameKey,
          actor.skin || "", density,
          facingIndex(actor.faceX, actor.faceY),
          action,
          frame,!!actor.nightWildEyes,
        ].join(":");
        let surface = this.catFrames.get(key);
        if (!surface) {
          surface = rigFrameSurface(128,density);
          const cc = surface.getContext("2d");
          rigSubject(nameKey).draw(cc, { ...actor, playerFrame: frame }, time, motion);
          rememberRigFrame(this.catFrames,key,surface,96*256*256);
        }
        this.rainCachedImage(ctx,surface,key,
          surface,
          Math.round(actor.x - (size * 8) / 3),
          Math.round(actor.y - (size * 8) / 3),
          (size * 16) / 3,
          (size * 16) / 3,
        );
        return;
      }
      // The herd shares one rig. Reuse quarter-key poses instead of rasterizing
      // every limb for every animal at every display refresh. Editor poses bypass this.
      if (
        nameKey === "rhino" &&
        actor.state === "stampede" &&
        !actor.aggro &&
        !(actor.flash > 0) &&
        !(actor.hit > 0) &&
        !actor.animationAction &&
        !Number.isFinite(actor.playerFrame) &&
        !Number.isFinite(actor.poseTime) &&
        !actor.rigOverride
      ) {
        if (this.stampedeRevision !== rhinoMotionRevision) {
          this.stampedeFrames.clear();
          this.stampedeRevision = rhinoMotionRevision;
        }
        const clip = rhinoMotion.clips.charge;
        const raw = rhinoFrame(actor, time);
        const frame = clip.loop
          ? ((raw % clip.length) + clip.length) % clip.length
          : Math.max(0, Math.min(clip.length - 1, raw));
        const sample = Math.floor(frame * 4) / 4;
        const key = density + ":" + facingIndex(actor.faceX, actor.faceY) + ":" + sample + ":" + !!actor.nightWildEyes;
        let surface = this.stampedeFrames.get(key);
        if (!surface) {
          surface = rigFrameSurface(128,density);
          const c = surface.getContext("2d");
          rigSubject(nameKey).draw(c, { ...actor, playerFrame: sample }, time);
          rememberRigFrame(this.stampedeFrames,key,surface,64*256*256);
        } else {this.stampedeFrames.delete(key);this.stampedeFrames.set(key,surface);}
        ctx.imageSmoothingEnabled = false;
        this.rainCachedImage(ctx,surface,key,
          surface,
          Math.round(actor.x - (size * 8) / 3),
          Math.round(actor.y - (size * 8) / 3),
          (size * 16) / 3,
          (size * 16) / 3,
        );
        return;
      }
      const humanoid=!!(subject.data?.joints?.handL&&subject.data?.joints?.footL&&!subject.data.skeleton&&!subject.data.robot);
      // Native articulated pixel parts use a bounded surface at detail resolution.
      const detailed=humanoid||['wolf','murk_wolf','dreadmane_lion','slime','forest_fox','reed_shark_field'].includes(nameKey);
      let surface=detailed?(this.humanoidSurface=healthyActorRaster(this.humanoidSurface,512,512,'actor-humanoid')):(this.rigSurface=healthyActorRaster(this.rigSurface,256,256,'actor-rig'));
      if(detailed&&['golem','forest_golem','mud_golem','gargoyle'].includes(nameKey))surface=this.largeGolemSurface=healthyActorRaster(this.largeGolemSurface,704,704,'actor-large-golem');
      else if(detailed&&(tallHat||nameKey==='crystal_golem'))surface=this.tallHumanoidSurface=healthyActorRaster(this.tallHumanoidSurface,576,576,'actor-tall');
      const halfSpan=surface.width/(detailed?8:2),drawSize=size*halfSpan/24;
      if(!detailed&&density>1){
        this.largeRigSurfaces??=new Map();
        if(!this.largeRigSurfaces.has(density)){
          const larger=document.createElement('canvas');
          larger.width=larger.height=halfSpan*2*density;
          this.largeRigSurfaces.set(density,larger);
        }
        surface=this.largeRigSurfaces.get(density);
      }
      const x=Math.round(actor.x-drawSize/2),y=Math.round(actor.y-drawSize/2),pixel=drawSize/surface.width;
      // Ordinary exploration often has just a handful of visible undead.
      // Their looped clips repeat even below the crowd threshold.
      if(this.scenePass&&underLoad(this.crowdGame)&&!this.crowdGame.liveEditView&&
         (nameKey==='ghost'||nameKey==='skeleton'||nameKey==='skeleton_unarmed')&&
         actor.hp>0&&!explicitPose&&!actor.tactics&&!actor.combatRole&&!actor.frozen&&
         !actor.flash&&!actor.hit&&!actor.attack&&!actor.ghostWindup&&!actor.jumpHeight&&
         !actor.corpseCleanup&&!actor.ragdollPose&&!actor.rigOverride&&!actor.controlledBy&&
         !actor.speechMouth&&!actor.field&&!actor.blocking&&!actor.itemArtItems&&
         !actor.equipment?.cape&&!actor.lanternBearer&&!actor.appearance&&
         ['idle','hunt','roam','wander'].includes(actor.state)){
        const action=nameKey==='ghost'?(actor.moving?'walk':'idle'):playerAction(actor);
        const clip=subject.data?.clips?.[action];
        if(clip?.loop&&['walk','run','idle'].includes(action)){
          const raw=playerFrame(nameKey==='ghost'?{...actor,animationAction:action}:actor,time,subject.data,action);
          const frame=Math.floor((raw%clip.length+clip.length)%clip.length);
          const key=JSON.stringify([nameKey,action,frame,facingIndex(actor.faceX,actor.faceY),
            actor.skin,actor.kind,actor.deckhandVariant,actor.deckhandHatColor,actor.pirateWreckHat,actor.frostMageRole,actor.equipment,Object.values(actor.equipment||{}).map(id=>ITEMS[id]?.artRevision||0),
            halfSpan,density,outlineWidth(),humanoidArtStatus().revision]);
          const cache=this.trailPoses??=new Map();
          let image=cache.get(key);
          if(!image||image.motion!==clip){
            image=rigFrameSurface(halfSpan,detailed?4:density);
            image.motion=clip;
            subject.draw(image.getContext('2d'),{...actor,playerFrame:frame},time);
            rememberRigFrame(cache,key,image,8*1024*1024);
          }else this.poseHits++;
          ctx.imageSmoothingEnabled=false;
          this.rainCachedImage(ctx,image,key,this.litFrame(image,lighting,drawSize),x,y,drawSize,drawSize);
          return;
        }
      }
      // Keep a bounded, unlit pose per ordinary enemy. World position, light,
      // damage feedback and combat tells are still evaluated every draw.
      const crowd=this.crowdIds?.has(actor.id)&&!torch&&!emitter&&!actor.rigOverride&&!actor.ragdollPose&&
        !actor.isPlayer&&!actor.appearance&&!actor.itemArtItems&&!actor.speechMouth&&
        !actor.flash&&!actor.hit&&!actor.attack&&!actor.frozen&&!actor.zombieWindup&&
        !actor.windup&&!actor.charge&&!actor.jumpHeight&&!actor.corpseCleanup&&actor.hp>0&&
        (!actor.animationAction||['idle','walk','run'].includes(actor.animationAction))&&
        ['idle','hunt'].includes(actor.state)&&
        (!actor.tactics||['idle','approach','pursue'].includes(actor.tactics.phase))&&
        (!actor.speciesCombat||['idle','approach','pursue'].includes(actor.speciesCombat.phase));
      let slot;
      // Locomotion rigs with an explicit frame sampler can share an image
      // across the entire crowd, including on frames slower than 1/12 s.
      if(crowd&&!explicitPose&&!actor.tactics&&!actor.combatRole&&!actor.field&&!actor.blocking&&
          !actor.lanternBearer&&!actor.swordChargeAim&&!actor.capeMotion&&!actor.scarfMotion&&
          (subject.data?.skeleton||!actor.equipment||!Object.values(actor.equipment).some(Boolean))){
        const skeleton=subject.data?.skeleton;
        const cat=nameKey==='wolf'||['panther','white_lion','snow_leopard'].includes(nameKey);
        const beast=beastMotions[nameKey]&&nameKey!=='boar';
        const feline=isFelineCoat(nameKey)?felineCoatVisual(actor):null;
        const action=feline?feline.animationAction:skeleton?playerAction(actor):cat?(nameKey==='wolf'?wolfAction(actor,subject.data):lionAction(actor)):beast?(actor.moving?'run':'idle'):null;
        const clip=subject.data?.clips?.[action];
        if(clip?.loop&&['idle','walk','run'].includes(action)){
          const raw=feline?(feline.playerFrame??time*clip.fps):skeleton?playerFrame(actor,time,subject.data,action):cat?(nameKey==='wolf'?wolfFrame(actor,time,subject.data):lionFrame(actor,time,subject.data)):actor.moving?(actor.step||0)*8/13:time*clip.fps;
          const stride=this.reduceGaits&&action==='idle'&&clip.length>=6?2:1;
          const frame=Math.floor(((raw%clip.length+clip.length)%clip.length)/stride)*stride;
          const key=[nameKey,actor.skin,actor.alpha,actor.wildAlphaWolf,actor.wildWolfPackSize,!!actor.fernGladeAlpha,action,!!actor.nightWildEyes,
            actor.deckhandVariant,actor.deckhandHatColor,actor.pirateWreckHat,actor.frostMageRole,skeleton&&JSON.stringify(actor.equipment),skeleton&&Object.values(actor.equipment||{}).map(id=>ITEMS[id]?.artRevision||0),
            frame,facingIndex(actor.faceX,actor.faceY),density,outlineWidth(),humanoidArtStatus().revision].join('/');
          const cache=this.sharedGaits??=new Map();
          let image=cache.get(key);
          if(!image||image.motion!==clip){
            image=rigFrameSurface(halfSpan,density);
            image.motion=clip;
            subject.draw(image.getContext('2d'),{...(feline||actor),playerFrame:frame},time);
            rememberRigFrame(cache,key,image,12*1024*1024);
          }else this.poseHits=(this.poseHits||0)+1;
          ctx.imageSmoothingEnabled=false;
          this.rainCachedImage(ctx,image,key,this.litFrame(image,lighting,drawSize),x,y,drawSize,drawSize);
          return;
        }
      }
      if(crowd){
        const key=JSON.stringify([nameKey,actor.state,actor.moving,actor.animationAction,actor.tactics?.phase,
          actor.speciesCombat?.phase,actor.deckhandVariant,actor.deckhandHatColor,actor.pirateWreckHat,actor.frostMageRole,actor.equipment,actor.zombieVariant,actor.skin,actor.slimeVariant,!!actor.nightWildEyes,nameKey==='crab'?[crabForm(actor).key,actor.crabArmor,actor.crabShellElapsed==null?'':Math.floor(actor.crabShellElapsed*12)]:'',nameKey==='bullywug'?bullywugVariantIndex(actor):-1,
          facingIndex(actor.faceX,actor.faceY),surface.width,outlineWidth()]);
        slot=this.crowdPoses.get(actor.id);
        if(slot?.key===key&&slot.model===subject.data&&time>=slot.time&&time-slot.time<1/12){
          const alpha=ctx.globalAlpha;
          if(nameKey==='slime')ctx.globalAlpha*=.74;
          ctx.imageSmoothingEnabled=false;
          this.rainCachedImage(ctx,slot.canvas,slot.key+":"+slot.time,this.litFrame(slot.canvas,lighting,drawSize),x,y,drawSize,drawSize);
          ctx.globalAlpha=alpha;
          this.poseHits=(this.poseHits||0)+1;
          return;
        }
        if(slot){
          this.crowdPoses.delete(actor.id);
          this.crowdPixels-=slot.canvas.width**2;
        }
        const width=surface.width;
        while(this.crowdPixels+width**2>16*1024*1024&&this.crowdPoses.size){
          const id=this.crowdPoses.keys().next().value;
          this.crowdPixels-=this.crowdPoses.get(id).canvas.width**2;
          this.crowdPoses.delete(id);
        }
        const canvas=slot?.canvas||document.createElement('canvas');
        if(canvas.width!==width||canvas.height!==width)canvas.width=canvas.height=width;
        this.crowdPoses.set(actor.id,{canvas,key,time,model:subject.data});
        this.crowdPixels+=width**2;
        surface=canvas;
      }else if(this.crowdPoses?.has(actor.id)){
        this.crowdPixels-=this.crowdPoses.get(actor.id).canvas.width**2;
        this.crowdPoses.delete(actor.id);
      }
      const reusable=this.scenePass&&detailed&&subject.draw===drawPlayer&&!torch&&!emitter&&!actor.rigOverride&&!actor.ragdollPose;
      // Reflections, shadows and lit passes share a pose only within this
      // displayed frame. Reuse at most eight surfaces (under 11 MiB), evicting
      // the least recently used identity instead of permanently admitting two.
      let poses=!crowd&&reusable&&actor.id!=null?this.scenePoses:null;
      const prev=poses?poses.get(actor.id):this.localPose;
      let poseIndex=prev?.index;
      if(poses){
        if(poseIndex==null&&poses.size>=8){
          const [oldest,entry]=poses.entries().next().value;
          poses.delete(oldest);poseIndex=entry.index;
        }
        const i=poseIndex??poses.size;poseIndex=i;
        surface=this.sceneSurfaces[i]=healthyActorRaster(this.sceneSurfaces[i],surface.width,surface.height,'actor-scene');
      }
      if(reusable&&prev?.surface===surface&&prev.frame===this.sceneFrame&&prev.nameKey===nameKey&&prev.time===time&&prev.size===size&&sameLocalPose(prev.actor,actor)){
        if(poses){poses.delete(actor.id);poses.set(actor.id,prev);}
        this.poseHits++;
        ctx.imageSmoothingEnabled=false;
        this.rainImage(ctx,this.litFrame(surface,lighting,drawSize,collectTorch&&!collectTorch.keepActorTint?null:actor),x,y,drawSize,drawSize);
        return;
      }
      if(detailed&&!poses)this.localPose=null;
      const c = surface.getContext("2d");
      c.clearRect(0, 0, surface.width, surface.height);
      c.save();
      if(detailed||density>1)c.scale(detailed?4:density,detailed?4:density);
      c.translate(halfSpan,halfSpan);
      // Keep the wick's pose and the item's layer. The scene canvas lets the
      // plume extend past the sprite while the head or body can cover it.
      const torches=[];
      if(torch)actor={...actor,collectHeldTorch:(wickX,wickY,seed,behind)=>{
        const m=c.getTransform();
        torches.push({x:x+(m.a*wickX+m.c*wickY+m.e)*pixel,y:y+(m.b*wickX+m.d*wickY+m.f)*pixel,seed,behind});
      }};
      if(emitter)actor={...actor,collectDreamemberEmitter:(wickX,wickY,side)=>{
        const m=c.getTransform();
        emitter(x+(m.a*wickX+m.c*wickY+m.e)*pixel,y+(m.b*wickX+m.d*wickY+m.f)*pixel,side);
      }};
      const cfg = creatures[nameKey];
      const motionDuration =
        actor.state === "windup"
          ? cfg?.edited
            ? cfg.stats.windup
            : nameKey === "snake"
              ? 0.85
              : nameKey === "golem"
                ? 0.9
                : 0.65
          : actor.state === "charge"
            ? (cfg?.stats.dashDistance || 163) /
              Math.max(1, cfg?.stats.dashSpeed || 340)
            : cfg?.edited
              ? cfg.stats.recovery
              : 0.65;
      // Night behavior owns state timing. Avoid replacing its duration with the
      // legacy charge/recovery heuristic; explicit stateAge also remains usable.
      rigSubject(nameKey).draw(c, (actor.tactics||NIGHT_KINDS.includes(nameKey)||nameKey==='dreadmane_lion') ? actor : { ...actor, motionDuration }, time,undefined,actor.ragdollPose);
      c.restore();
      if(poses){poses.delete(actor.id);poses.set(actor.id,{actor,surface,nameKey,time,size,index:poseIndex,frame:this.sceneFrame});}
      else if(reusable)this.localPose={actor,surface,nameKey,time,size,frame:this.sceneFrame};
      ctx.imageSmoothingEnabled = false;
      if(collectTorch)torches.forEach(collectTorch);
      else drawTorchLayer(ctx,torches,actor,time,size,true);
      const opacity=ctx.globalAlpha;
      if(nameKey==='slime')ctx.globalAlpha*=.74;
      this.rainImage(ctx,
        this.litFrame(surface,lighting,drawSize,collectTorch&&!collectTorch.keepActorTint?null:actor),
        x,y,
        drawSize,
        drawSize,
      );
      ctx.globalAlpha=opacity;
      if(!collectTorch)drawTorchLayer(ctx,torches,actor,time,size,false);
      return;
    }
    if (rig?.mode === "rig") {
      this.rigSurface=healthyActorRaster(this.rigSurface,256,256,'actor-rig');
      const c = this.rigSurface.getContext("2d");
      c.clearRect(0, 0, 256, 256);
      c.imageSmoothingEnabled = false;
      c.save();
      c.translate(128, 128);
      const posed = ["skeleton", "archer"].includes(actor.kind)
        ? {
            ...actor,
            equipment: { hand1: actor.kind === "skeleton" ? "sword" : "bow" },
          }
        : actor;
      drawRig(c, this.assets, posed, time, rig);
      c.restore();
      this.rainImage(ctx,
        this.rigSurface,
        Math.round(actor.x - (size * 8) / 3),
        Math.round(actor.y - (size * 8) / 3),
        (size * 16) / 3,
        (size * 16) / 3,
      );
      return;
    }
    const frame =
      rig?.mode === "frames"
        ? animationFrame(this.assets.animationBank, nameKey, actor, time)
        : null;
    if (frame) {
      let canvas = this.frameCache.get(frame);
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        canvas
          .getContext("2d")
          .putImageData(new ImageData(spriteToRgba(frame), 64, 64), 0, 0);
        this.frameCache.set(frame, canvas);
      }
      this.rainCachedImage(ctx,canvas,"sheet",
        canvas,
        Math.round(actor.x - (size * 2) / 3),
        Math.round(actor.y - (size * 2) / 3),
        (size * 4) / 3,
        (size * 4) / 3,
      );
      return;
    }
    if(!railwayRasterReady(this.surface)){this.surface=actorRaster(64,64,'actor-fallback');this.ctx=this.surface.getContext('2d');}
    const c = this.ctx;
    c.clearRect(0, 0, 64, 64);
    c.imageSmoothingEnabled = false;
    c.save();
    c.translate(32, 32);
    const name = actor.sprite || actor.kind,
      skin = actor.skin || name,
      source =
        this.assets.canvas(name) ||
        (["skeleton", "archer"].includes(name)
          ? this.assets.canvas("explorer-teal")
          : null);
    if (!source) {
      c.restore();
      return;
    }
    const frozen = actor.state === "snared" || actor.state === "windup";
    const part = (sx, sy, sw, sh, x, y, w, h, angle = 0) => {
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.rotate(angle);
      c.drawImage(
        source,
        (sx / 48) * source.width,
        (sy / 48) * source.height,
        (sw / 48) * source.width,
        (sh / 48) * source.height,
        Math.round(-w / 2),
        0,
        w,
        h,
      );
      c.restore();
    };
    if (name === "wasp") {
      const flap = frozen ? 0.4 : 0.5 + Math.sin(time * 29) * 0.4;
      part(0, 8, 23, 32, -9, -9, 26, Math.max(7, Math.round(31 * flap)), -0.2);
      part(25, 8, 23, 32, 9, -9, 26, Math.max(7, Math.round(31 * flap)), 0.2);
      part(17, 9, 14, 35, 0, -14, 15, 34);
    } else {
      // Keep custom sprites (for example the tiger's 10x3 art) pixel-square
      // when they are placed in the 48px animation cell.
      const scale = Math.min(48 / source.width, 48 / source.height),
        width = source.width * scale,
        height = source.height * scale;
      c.drawImage(source, -width / 2, -height / 2, width, height);
    }
    c.restore();
    this.rainImage(ctx,
      this.surface,
      Math.round(actor.x - (size * 2) / 3),
      Math.round(actor.y - (size * 2) / 3),
      (size * 4) / 3,
      (size * 4) / 3,
    );
  }
}
