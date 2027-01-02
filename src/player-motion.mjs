import {pixelPolygon as skeletonGearPolygon} from './pixel-shapes.mjs';
import {drawOlthoiSword,drawOlthoiHelmLining} from './olthoi-forge-art.mjs';
import {drawFelixBeanie,drawFelixFlannel} from './felix-arcade-resident-art.mjs';
import {drawScrapHead} from './scrap-head-art.mjs';
import {drawScrapTorso,drawScrapArm,drawScrapLeg} from './scrap-body-art.mjs';
import {mapleTailoring} from './maple-tailoring.mjs';
import {shieldFacing} from './shield-art.mjs';
import {stockCoffin} from './stock-coffin.mjs';
import {equippedSword} from './sword-art.mjs';
import {fittedEquipment} from './explorer-equipment.mjs';
import {headLayer,clearSleeves} from './explorer-headwear.mjs';import {scarfLayer,hasRobePanels} from './explorer-kit-art.mjs';
import {sleepLayers,sleepHead} from './explorer-sleep.mjs';
import {drawHeldWateringCan} from './watering-can-art.mjs';
import {poseExplorerIdle,drawScuffDust} from './explorer-idle.mjs';
import {CONTACT_TIME,landingDuration,landingStrength} from './landing.mjs';
import {drawFittedHarborHead,harborHeadReady} from './brinebell-cast-art.mjs';
import {addCarSeats} from './car-clips.mjs';
import {applyTvCrouch} from './tv-crouch.mjs';
import {applyStorageRepairPose} from './storage-repair-pose.mjs';
import {applyScooterRiderPose} from './scooter-rider-pose.mjs';
import {applyBicycleRiderPose} from './bicycle-rider-pose.mjs';
import {enqueueBicycleRig} from './bicycle-rig-art.mjs';
import {addChickenClips,isDefaultChickenClip} from './chicken-clips.mjs';
import {drawCarverClaws} from './carver-claw-shader.mjs';
import {drawCarverVest,drawCarverMantle,drawCarverDress} from './bone-carver-art.mjs';
import {addBroomRide} from './broom-clips.mjs';
import {drawBroom,drawShoulderBroom} from './broom-art.mjs';
import {poseShoulderBroom,shoulderBroomFor,shoulderBroomPoint} from './broom-shoulder-pose.mjs';
import {drawCursedAxe,cursedAxeRest} from './cursed-axe-art.mjs';
import {drawPirateHook,drawWillyEyepatch} from './pirate-captain-gear.mjs';
import {drawHeldGlaive} from './glaive-art.mjs';
import {drawPatronService,poseTavernPatron} from './three-broomsticks-patrons.mjs';
import {drawConductorCap,drawConductorDetails,drawConductorMoustache} from './train-conductor-art.mjs';
import {drawAnyaTrainHair,drawTrainPassengerCoat,drawTrainPassengerHat,drawTrainPassengerMustache} from './train-northern-passenger-art.mjs';
import {pieces as atelierPieces} from './atelier-sets.mjs';
import {atelierBody,atelierThigh,atelierSleeve} from './atelier-art.mjs';
import {withHeadwearFit,fittedHeadwearPoint} from './live-edit-headwear.mjs';
import {drawStudentScarf,drawHarryFace,drawHogwartsHem} from './train-students-art.mjs';
import {drawScarfTails} from './school-scarves.mjs';
import {swordBladeTime,paintSwordRibbon,swordLoadout,swordCharging,paintSwordChargeSpark} from './sword-feel.mjs';
import {drawEnergySwing} from './energy-blade-art.mjs';
import {applySwordChargePose,swordChargeBladeVector} from './sword-charge-pose.mjs';
import {addReaperClips} from './reaper-clips.mjs';
import {isIceSkates,holdingIceDashPose,iceDashSupportLocal,iceSpinProgress} from './ice-skating.mjs';
import {drawHockeyStick,hockeyStickGeometry} from './hockey-gear-art.mjs';
import {poseHockeyStick,HOCKEY_ATTACK_CLIPS} from './hockey-motion.mjs';
import {addSantaLaugh} from './christmas-clips.mjs';
import {drawSantaCoat} from './christmas-art.mjs';
import {BONE_PALETTE} from './skeleton-equipment.mjs';
import {createExplorerV1} from './explorer-v1.mjs';
import {fallPose} from './explorer-falls.mjs';
import {createWoWExplorerRebind} from './wow-explorer-rebind.mjs';
import {retargetHumanoidClip,upgradeNativeHumanoid} from './native-humanoid-base.mjs';
import {clipFingerprint,NATIVE_STRIDE} from './native-locomotion.mjs';
import {drawNativeArm,drawNativeLeg,drawNativeTorso,drawNativePelvis} from './native-humanoid-art.mjs';
import {drawReedwatchSkirt} from './reedwatch-gear-art.mjs';
import {drawRainwrightWrap,drawRainwrightStaff} from './rainwright-gear-art.mjs';
import {costumeFor,drawAgeLines,drawReedwatchHead,drawReedwatchCloth,drawSpiritCape,drawSpiritHem} from './reedwatch-costume-art.mjs';
import {drawDefaultExplorerArm,drawDefaultExplorerBoot,drawDefaultExplorerLeg,drawDefaultExplorerPelvis,drawDefaultExplorerTorso,humanoidBaseMaterials} from './default-explorer-art.mjs';
import {defaultExplorerHeadFit,drawDefaultExplorerEyes,drawDefaultExplorerHair,drawDefaultExplorerSkull} from './default-explorer-head.mjs';
import {drawFittedExplorerHair,drawTurnaroundArm,drawTurnaroundBoot,drawTurnaroundCrop,drawTurnaroundEars,drawTurnaroundFace,drawTurnaroundLeg,drawTurnaroundPelvis,drawTurnaroundSkull,drawTurnaroundTorso,drawTurnaroundGlasses} from './explorer-turnaround-art.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';
import {drawNativeHair,coveredHairOpening} from './hair-design.mjs';
import {drawHoodLining,headwearStyle,drawResolvedHeadwear} from './resolved-headwear.mjs';
import {drawSkeletonLimb,drawSkeletonTorso,drawSkeletonSkull,drawSkeletonWizardHat,drawDeckhandHeadwear,drawDeckhandSkull,drawArmoredArcherCap,drawArmoredArcherPauldron} from './native-skeleton-art.mjs';
import {drawLobbyController} from './lobby-controller-art.mjs';
import {reaperHood,reaperRibs,reaperGlove,reaperSleeve,reaperSkirt,drawScythe} from './reaper-art.mjs';
import {drawScoobyDivingHelmet,drawScoobyKnightHelmet} from './scooby-case-costume-art.mjs';
import {drawTorchFlame} from './torch-flame.mjs';
import {surfaceArmedSwim,swimHeldSlot,submergedEquipment} from './swim-equipment.mjs';
import {detailedLimb,humanoidArtAvailable,materialIndex,withDetailedHeadScale,detailedChain,detailedArm,detailedNeck,detailedPelvis,drawDetailedWearable} from './humanoid-hd.mjs';
import {drawWhip} from './whip-visual.mjs';
import {humanoidClips} from './humanoid-clips.mjs';
import { applyIK,solveTwoBone } from './ik.mjs';
import {fitTradeGesture,paintTradeProp} from './diagon-trade-gestures.mjs';
import { fitHeroGrip,upgradeHeroPosture,buildHeroGeneration } from './hero-generation.mjs';
import {fitCombatLoadout,combatWeaponVector,combatPhase,castWandVector,SWING_ACTIONS} from './combat-animation.mjs';
import {drawParticleEffect} from './particles.mjs';
import {SALVAGE_SECONDS} from './salvage.mjs';
import {defaultAnimationLayers,validAnimationLayers,blendJointMask} from './animation-layers.mjs';
import {drawCapeYoke,drawNightcourtPoints,drawHighCollar,drawBoneKingHem,drawBoneKingCollar,drawCountVest,drawCountFace,orderCountLayers} from './dracula-art.mjs';
import {paintExplorerPart} from './explorer-pixel-parts.mjs';
import { capeRows } from './cape-motion.mjs';
import {drawTurkeyTail} from './holiday-wearables.mjs';
import { witchHatMotion } from './witch-hat-motion.mjs';
import { WITCH_HAT_BOUNDS } from './witch-hat-art.mjs';
import {MERLIN_HAT_BOUNDS} from './merlin-hat-art.mjs';
import {drawMerlinBeard,drawMerlinRobe,drawMerlinWand,merlinBeardFrame} from './merlin-outfit-art.mjs';
import {drawGreyhavenBodice,drawGreyhavenCarry,drawGreyhavenHem,drawGreyhavenRobinCap} from './greyhaven-cast-art.mjs';
import {drawHarborRearHair,drawBrinebellClothing,drawBrinebellTool,drawBrinebellHeadgear} from './brinebell-costumes.mjs';
import {drawEasterApron,drawEasterBodice,drawEasterHandProp,drawEasterRibbon} from './easter-costume-art.mjs';
import {drawHalloweenBodice,drawHalloweenCarriedProp,drawHalloweenHeadwear,drawHalloweenHem,poseHalloweenResident} from './halloween-resident-art.mjs';
import {drawHolidayVisitorCoat,drawHolidayVisitorHead,drawHolidayVisitorProp,poseHolidayVisitor} from './holiday-visitor-art.mjs';
import {drawDiagonMuppetCoat,drawDiagonMuppetDetails,drawDiagonMuppetHandProp,drawDiagonMuppetHead} from './diagon-carol-muppet-art.mjs';
import {greyhavenIdleBow,greyhavenIdleWeight,poseGreyhavenIdleArms,fitIdleArms} from './greyhaven-idle.mjs';
import {drawGhostHood,drawGhostRobe,drawGhostMist,drawGhostClaws,drawGhostGloves,drawGhostEyes,SPECTRAL_CLOTH,DARK_CLOTH} from './ghost-art.mjs';
import {widenBansheeCape,bansheeBoot,bansheeBowPose} from './banshee-gear-art.mjs';
import {keeperGearDetails,keeperHeadgear,keeperStaff,keeperBlade,keeperBand} from './keeper-gear-art.mjs';
import {pumpkinHeadgear} from './pumpkin-art.mjs';
import {drawGuardianRaven,albumClothes,albumHead,albumProp,albumTail,albumMantle,mantles} from './album-gear-art.mjs';
import {SUCCUBUS_JOINTS,attachmentPose,drawHumanoidWing,drawHumanoidTail,drawVelvetHorns} from './succubus-attachments.mjs';
import { wearableDetails, directionalHelmet } from "./wearable-art.mjs";
import { drawHumanHead, skinPalette } from './human-head.mjs';
import {BLANK_EXPLORER_LOOK,BLANK_EXPLORER_COLORS,drawBlankExplorerFace} from './blank-explorer.mjs';
import {drawFaceAccessories} from './face-accessories.mjs';
import {drawTrelawneyRobe,drawTrelawneyShawl,drawTrelawneySpectacles} from './hogwarts-trelawney-art.mjs';
import {drawZombieSkull,drawZombieFace,drawZombieClaws,drawZombieRags} from './zombie-art.mjs';
import {drawHeroTorso,withPixelRotation,unrotateFace} from './hero-art.mjs';
import { gearPalette, fittedGear, fittedShield, withBootPose } from './gear-art.mjs';
import { drawTrialMeleeBlade, drawTrialBoomerang } from './hand-gear-melee-art.mjs';
import { drawRefinedBow, drawRefinedRifle, drawRefinedStaff, drawRefinedWand } from './hand-gear-ranged-art.mjs';
import {paintDarkLordWand} from './dark-lord-wand-art.mjs';
import {drawRedwoodStaff} from './redwood-items.mjs';
import { paintLayers } from "./render-order.mjs";
import { HUMANOID_PIXEL } from './pixel-shapes.mjs';
import { jointAngle, validAngles } from "./joint-angles.mjs";
import { ITEMS, count, itemKind, stat } from "./items.mjs";
import { drawItem, paintItem } from "./item-art.mjs";
import { shade, drawHair, DEFAULT_APPEARANCE, EXPLORER_PRESET, hairCoversEar } from "./appearance.mjs";
import { quiverType } from './quiver.mjs';
// One player definition, pose evaluator and pixel renderer for both game and studio.
// Coordinates are model-space pixels: x across shoulders, y forward, z height.
import {fitPlayerHeight} from './player-height.mjs';
export const DIRECTIONS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"];
export const JOINTS = {
  pelvis: ["", 0, 0, 15],
  chest: ["pelvis", 0, 0, 23],
  head: ["chest", 0, 0, 30],
  eyeL: ["head", -2, 3, 31.5],
  eyeR: ["head", 2, 3, 31.5],
  earL: ["head", -4, 0, 30],
  earR: ["head", 4, 0, 30],
  nose: ["head", 0, 4, 30],
  mouth: ["head", 0, 3, 28.5],
  shoulderL: ["chest", -4, 0, 23],
  elbowL: ["shoulderL", -5, 0, 18],
  handL: ["elbowL", -5, 1, 14],
  shoulderR: ["chest", 4, 0, 23],
  elbowR: ["shoulderR", 5, 0, 18],
  handR: ["elbowR", 5, 1, 14],
  hipL: ["pelvis", -2.5, 0, 14],
  kneeL: ["hipL", -2.5, 0, 8],
  footL: ["kneeL", -2.5, 1, 1],
  hipR: ["pelvis", 2.5, 0, 14],
  kneeR: ["hipR", 2.5, 0, 8],
  footR: ["kneeR", 2.5, 1, 1],
};
const clone = (v) => structuredClone(v);
const zero = () =>
  Object.fromEntries(Object.keys(JOINTS).map((n) => [n, [0, 0, 0]]));
function runKey(frame) {
  const p = zero(),
    a = (frame / 8) * Math.PI * 2;
  const bob = Math.abs(Math.sin(a)) * 1.5;
  for (const v of Object.values(p)) v[2] += bob;
  for (const [side, offset] of [
    ["L", 0],
    ["R", Math.PI],
  ]) {
    const s = Math.sin(a + offset),
      lift = Math.max(0, -s);
    p["knee" + side][1] = s * 4;
    p["knee" + side][2] += lift * 2;
    p["foot" + side][1] = s * 7;
    p["foot" + side][2] += lift * 6;
    p["elbow" + side][1] = -s * 3;
    p["elbow" + side][2] += 1;
    p["hand" + side][1] = -s * 5;
    p["hand" + side][2] += 2 + Math.max(0, -s) * 3;
  }
  return { frame, joints: p };
}
function actionKey(frame, reach, lift = 0) {
  const joints = zero();
  joints.handR = [-reach * 0.18, reach, lift];
  joints.elbowR = [-reach * 0.12, reach * 0.45, lift * 0.6];
  joints.chest = [0, reach * 0.12, 0];
  joints.head = [0, reach * 0.12, 0];
  joints.handL = [1, 2, 3];
  return { frame, joints };
}
export function defaultPlayerMotion() {
  const model = {
    version: 1,
    name: "Wildbound player",
    wearables: {},
    joints: Object.fromEntries(
      Object.entries(JOINTS).map(([n, [parent, ...position]]) => [
        n,
        { parent, position },
      ]),
    ),
    palette: {
      head: "#d9ab76",
      headShade: "#987853",
      body: "#bb8c35",
      bodyShade: "#836225",
      arms: "#bb8c35",
      armShade: "#836225",
      legs: "#655039",
      legShade: "#473828",
      outline: "#33324f",
    },
    clips: {
      idle: {
        fps: 8,
        length: 8,
        loop: true,
        keys: [
          { frame: 0, joints: zero() },
          {
            frame: 4,
            joints: {
              chest: [0, 0, 0.5],
              head: [0, 0, 0.5],
              handL: [0, 0, 0.4],
              handR: [0, 0, 0.4],
            },
          },
        ],
      },
      sit: {
        fps: 4,
        length: 8,
        loop: true,
        keys: [
          { frame: 0, joints: { pelvis:[0,0,-7], chest:[0,-3,-2], head:[0,-4,-1], hipL:[0,0,-3], hipR:[0,0,-3], kneeL:[-2,-8,-7], kneeR:[2,-8,-7], footL:[-2,-10,-11], footR:[2,-10,-11], handL:[-1,-5,-2], handR:[1,-5,-2] } },
          { frame: 4, joints: { pelvis:[0,0,-7], chest:[0,-3,-1], head:[0,-4,0], hipL:[0,0,-3], hipR:[0,0,-3], kneeL:[-2,-8,-7], kneeR:[2,-8,-7], footL:[-2,-10,-11], footR:[2,-10,-11], handL:[-1,-5,-1], handR:[1,-5,-1] } },
        ],
      },
      run: {
        fps: 12,
        length: 8,
        loop: true,
        keys: Array.from({ length: 8 }, (_, i) => runKey(i)),
      },
      punch: {
        fps: 18,
        length: 6,
        loop: false,
        keys: [
          actionKey(0, -3, 4),
          actionKey(1, 2, 7),
          actionKey(2, 12, 8),
          actionKey(3, 10, 8),
          actionKey(5, 0, 0),
        ],
      },
      slash: {
        fps: 18,
        length: 6,
        loop: false,
        keys: [
          actionKey(0, -4, 12),
          actionKey(2, 11, 8),
          actionKey(3, 8, 0),
          actionKey(5, 0, 0),
        ],
      },
      draw: {
        fps: 12,
        length: 8,
        loop: false,
        keys: [
          { frame: 0, joints: { handR: [-3, 3, 6], handL: [3, 5, 6] } },
          {
            frame: 7,
            joints: {
              handR: [-4, -2, 9],
              elbowR: [2, -3, 3],
              handL: [3, 10, 8],
              elbowL: [1, 5, 3],
            },
          },
        ],
      },
      hurt: {
        fps: 12,
        length: 4,
        loop: false,
        keys: [
          {
            frame: 0,
            joints: {
              chest: [0, -3, -2],
              head: [0, -3, -2],
              handL: [-2, -2, 2],
              handR: [2, -2, 2],
            },
          },
          { frame: 3, joints: zero() },
        ],
      },
      dash: {
        fps: 12,
        length: 4,
        loop: true,
        keys: [
          {
            frame: 0,
            joints: {
              chest: [0, 4, -3],
              head: [0, 6, -3],
              handL: [0, -4, 3],
              handR: [0, -4, 3],
              footL: [0, -5, 2],
              footR: [0, 5, 1],
            },
          },
          {
            frame: 2,
            joints: {
              chest: [0, 4, -3],
              head: [0, 6, -3],
              handL: [0, -4, 3],
              handR: [0, -4, 3],
              footL: [0, 5, 1],
              footR: [0, -5, 2],
            },
          },
        ],
      },
      block: {
        fps: 8,
        length: 4,
        loop: true,
        keys: [
          {
            frame: 0,
            joints: { handL: [3, 7, 8], elbowL: [1, 4, 3], handR: [-2, 2, 3] },
          },
        ],
      },
    },
  };
  Object.assign(model.clips,humanoidClips(model.clips));
  model.clips.skate={fps:12,length:16,loop:true,stride:112,keys:[0,4,8,12].map((frame,i)=>{
    // Four deliberate support/push contacts: long outward sweep, feet close for glide.
    const joints=zero(),side=i<2?'L':'R',other=side==='L'?'R':'L',sign=side==='L'?-1:1,push=i%2===1;
    const lean=sign*(push?-1.25:-.55);
    for(const j of ['pelvis','chest','head'])joints[j]=[lean,j==='pelvis'?1:2.2,-1.15];
    joints['hip'+side]=[lean,0,-1.15];joints['hip'+other]=[lean,0,-1.15];
    joints['knee'+side]=[sign*(push?2.7:.7),push?-1.5:1.1,-.45];joints['foot'+side]=[sign*(push?5.0:.65),push?-3.4:2.1,push?0:.55];
    joints['knee'+other]=[-sign*.35,1.8,-.8];joints['foot'+other]=[0,2.1,0];
    joints.handL=[-3.8,sign*(push?1.4:.65),.8];joints.handR=[3.8,-sign*(push?1.4:.65),.8];
    joints.elbowL=[-2.1,.6,0];joints.elbowR=[2.1,.6,0];
    return {frame,joints};
  })};
  model.clips.play_violin={fps:12,length:12,loop:true,keys:[0,3,6,9].map((frame,i)=>{
    const stroke=[-1,0,1,0][i];
    return {frame,joints:{head:[-.7,0,0],elbowL:[-2,2,5],handL:[3,5,10],
      elbowR:[3+stroke*2,2,4+stroke],handR:[-2+stroke*3,6,7+stroke*2]}};
  })};
  addBroomRide(addSantaLaugh(addReaperClips(model)));
  model.animationLayers=defaultAnimationLayers(model);
  model.clips.sleep = {
    fps: 4, length: 2, loop: true,
    keys: [
      { frame: 0, joints: { chest: [0, 7, -10], head: [0, 13, -10], handL: [-3, 6, -4], handR: [3, 6, -4], footL: [-2, 5, -8], footR: [2, 5, -8] } },
      { frame: 1, joints: { chest: [0, 7, -10], head: [0, 13, -10], handL: [-3, 6, -5], handR: [3, 6, -5], footL: [-2, 5, -8], footR: [2, 5, -8] } },
    ],
  };
  model.visibility = humanVisibility();
  for (const clip of Object.values(model.clips))
    for (const key of clip.keys)
      for (const n of ["eyeL", "eyeR", "earL", "earR", "nose", "mouth"])
        key.joints[n] = [...(key.joints.head || [0, 0, 0])];
  return addChickenClips(model);
}
export const HUMAN_FACE_PARTS = [
  "eyeL",
  "eyeR",
  "earL",
  "earR",
  "nose",
  "mouth",
];
function humanVisibility() {
  return {
    eyeL: [true, true, true, false, false, false, false, true],
    eyeR: [true, true, false, false, false, false, true, true],
    earL: [true, true, true, true, true, false, false, false],
    earR: [true, false, false, false, true, true, true, true],
    nose: [true, true, true, false, false, false, true, true],
    mouth: [true, true, true, false, false, false, true, true],
  };
}
export function upgradePlayerMotion(input) {
  const m = clone(input);
  if (!m?.joints || !m.clips) return m;
  if (HUMAN_FACE_PARTS.every((n) => !m.joints[n]) && m.joints.head?.position) {
    for (const n of HUMAN_FACE_PARTS) {
      const [, ...rest] = JOINTS[n];
      m.joints[n] = {
        parent: "head",
        position: rest.map(
          (v, i) => v + m.joints.head.position[i] - JOINTS.head[i + 1],
        ),
      };
      for (const clip of Object.values(m.clips))
        for (const key of clip.keys || [])
          if (key.joints) key.joints[n] = [...(key.joints.head || [0, 0, 0])];
    }
  }
  const defaults=defaultPlayerMotion();
  m.animationLayers ??= clone(defaults.animationLayers);
  // Upgrade only the untouched shipping stroke, never a user-authored swim clip.
  const rest=Object.fromEntries(Object.keys(JOINTS).map(n=>[n,[0,0,0]]));
  const legacySwim={fps:16,length:8,loop:true,keys:[
    {frame:0,joints:{...rest,handL:[-6,6,8],handR:[6,-4,8],footL:[0,-5,3]}},
    {frame:7,joints:{...rest,handL:[-6,-4,8],handR:[6,6,8],footR:[0,-5,3]}}
  ]};
  const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
  if(canonical(m.clips.swim)===canonical(legacySwim))m.clips.swim=clone(defaults.clips.swim);
  if(!m.clips.wing_hover&&m.artGeneration===3)m.clips.wing_hover=clone(buildHeroGeneration(defaults).clips.wing_hover);
  for(const [name,clip] of Object.entries(defaults.clips))if(!['broom_ride','chicken_hold','chicken_throw'].includes(name))m.clips[name] ??= clone(clip);
  m.visibility ??= humanVisibility();
  m.wearables ??= {};
  return addChickenClips(addBroomRide(addSantaLaugh(addReaperClips(upgradeHeroPosture(m,defaults)))));
}
// The new base is an explicit project migration. Generic import/validation
// continues to preserve legacy keys and non-player humanoid variants.
export function upgradePlayerToNative(input){
  const chickenDefaults=['chicken_hold','chicken_throw'].filter(name=>isDefaultChickenClip(input,name));
  const next=upgradeNativeHumanoid(upgradePlayerMotion(input),buildHeroGeneration(defaultPlayerMotion()));if(!input.clips?.broom_ride){delete next.clips.broom_ride;addBroomRide(next);}for(const name of chickenDefaults)delete next.clips[name];return addChickenClips(addCarSeats(next));
}
// The stock reference is independent of project data. The renderer compares
// against it, while migration, editor and NPC callers get private copies.
let stockTemplate;
function stockNativePlayerMotion(){
  if(stockTemplate)return stockTemplate;
  const shipping=buildHeroGeneration(defaultPlayerMotion());
  const next=upgradeNativeHumanoid(structuredClone(shipping),shipping);
  delete next.clips.broom_ride;
  delete next.clips.chicken_hold;
  delete next.clips.chicken_throw;
  stockTemplate=addChickenClips(addCarSeats(addBroomRide(next)));
  return stockTemplate;
}
export function defaultNativePlayerMotion(){
  return structuredClone(stockNativePlayerMotion());
}
// Keep the compatibility template neutral: enemy variants clone it during
// module initialization. The saved player is upgraded when project rigs load.
export const playerMotion = addCarSeats(defaultPlayerMotion());
export function validatePlayerMotion(m) {
  const upgraded = upgradePlayerMotion(m);
  return (
    validateMotion(upgraded, defaultPlayerMotion()) &&
    HUMAN_FACE_PARTS.every(
      (n) =>
        Array.isArray(upgraded.visibility?.[n]) &&
        upgraded.visibility[n].length === 8 &&
        upgraded.visibility[n].every((v) => typeof v === "boolean"),
    )
  );
}
export function validateMotion(m, template) {
  if (m?.version !== 1 || !m.joints || !m.clips || !m.palette) return false;
  if(!validAngles(m.jointAngles,m.joints))return false;
  if(!validAnimationLayers(m))return false;
  if(m.ik!==undefined){
    if(!m.ik||typeof m.ik!=='object'||Array.isArray(m.ik))return false;
    for(const [key,c] of Object.entries(m.ik))if(!c||key!==c.end||!m.joints[c.root]||m.joints[c.mid]?.parent!==c.root||m.joints[c.end]?.parent!==c.mid||![1,-1].includes(c.bend)||typeof c.enabled!=='boolean')return false;
  }
  const finiteVec = (v) =>
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((n) => Number.isFinite(n) && Math.abs(n) <= 100);
  if (Object.keys(m.joints).length !== Object.keys(template.joints).length)
    return false;
  for (const n of Object.keys(template.joints)) {
    const j = m.joints[n];
    if (!j || !finiteVec(j.position) || j.parent !== template.joints[n].parent)
      return false;
  }
  for (const k of Object.keys(template.palette))
    if (!/^#[0-9a-f]{6}$/i.test(m.palette[k] || "")) return false;
  for (const key of Object.keys(template.shape || {}))
    if (
      !Number.isFinite(m.shape?.[key]) ||
      m.shape[key] < 0.5 ||
      m.shape[key] > 20
    )
      return false;
  for (const name of Object.keys(template.clips)) {
    const c = m.clips[name];
    if(c?.ikDisabled!==undefined&&(!Array.isArray(c.ikDisabled)||!c.ikDisabled.every(n=>typeof n==='string'&&m.joints[n])))return false;
    if (
      !c ||
      !Number.isInteger(c.length) ||
      c.length < 2 ||
      c.length > 120 ||
      !Number.isFinite(c.fps) ||
      c.fps < 1 ||
      c.fps > 30 ||
      !Array.isArray(c.keys) ||
      c.keys.length < 1 ||
      c.keys.length > 120
    )
      return false;
    const seen = new Set();
    for (const k of c.keys) {
      if(!validAngles(k.angles,m.joints))return false;
      if (
        !Number.isInteger(k.frame) ||
        k.frame < 0 ||
        k.frame >= c.length ||
        seen.has(k.frame) ||
        !k.joints
      )
        return false;
      seen.add(k.frame);
      for (const [n, v] of Object.entries(k.joints))
        if (!template.joints[n] || !finiteVec(v)) return false;
    }
  }
  return true;
}
export let playerMotionRevision = 0;
// These legacy clips survive the shared authored/rigs.json migration.
// Restrict replacement to known shipping data so local edits survive.
const sharedExplorerClips={jump_takeoff:'157c4f52',land:'46d2e2c6',slash:'bb47bd6c'};
// Match the reviewed Motion Lab height at the foot origin.
export function gameplayExplorer(base,art,stock){
  const rig=createWoWExplorerRebind(art);
  rig.gameplayScale=78/103;
  rig.renderOrder=art.renderOrder;
  rig.jointAngles=art.jointAngles;
  for(const [action,clip] of Object.entries(base.clips)){
    if(rig.clips[action]&&(clipFingerprint(clip)===sharedExplorerClips[action]||
       clipFingerprint(clip)===clipFingerprint(stock.clips[action]))){
      if(action==='walk'||action==='run')rig.clips[action].stride=NATIVE_STRIDE[action];
      continue;
    }
    const fitted=retargetHumanoidClip(base,rig,clip);
    fitted.keys.forEach((key,i)=>{
      const angles=clip.keys[i].angles;
      if(angles)key.angles=structuredClone(angles);
    });
    rig.clips[action]=fitted;
  }
  return rig;
}
// Restrict the V1 motion overrides to the stock and shared shipping keys.
// Studio edits are retargeted directly to the new rest pose.
function defaultExplorer(base,art,stock){
  const original=gameplayExplorer(base,art,stock);
  const rig=createExplorerV1(original);
  const shared={...sharedExplorerClips,punch:'4d12cb04',dash:'722e0e0f',sleep:'a9b4b468',death:'7ba4f0cd'};
  for(const id of ['idle','walk','run','dash','punch','sleep','death']){
    const clip=base.clips[id],hash=clipFingerprint(clip);
    if(!clip||hash===shared[id]||hash===clipFingerprint(stock.clips[id]))continue;
    rig.clips[id]=retargetHumanoidClip(base,rig,clip);
    rig.clips[id].keys.forEach((key,i)=>{
      if(clip.keys[i].angles)key.angles=structuredClone(clip.keys[i].angles);
    });
    if(id==='death'||id==='sleep')rig.wowRebound[id+'Edited']=true;
  }
  return rig;
}
let gameplayRig, explorerRenderRig, explorerRenderRevision=-1;
export function playerModelFor(actor,model=playerMotion){
  if(actor.rigOverride||model!==playerMotion||model.nativeHumanoidRevision!==1)return model;
  const stockExplorerRig=stockNativePlayerMotion();
  if(explorerRenderRevision!==playerMotionRevision){
    const stockGeometry=Object.keys(model.joints).length===Object.keys(stockExplorerRig.joints).length&&
      Object.entries(model.joints).every(([id,joint])=>{
        const stock=stockExplorerRig.joints[id];
        return stock?.parent===joint.parent&&joint.position.every((value,i)=>value===stock.position[i]);
      });
    const painted=Object.values(model.boneSprites||{}).some(views=>Object.values(views).some(part=>part?.pixels?.some(Boolean)));
    explorerRenderRig=stockGeometry&&!painted?createExplorerTurnaround(model,{stockClips:stockExplorerRig.clips,preserveArt:true}):model;
    gameplayRig=null;
    explorerRenderRevision=playerMotionRevision;
  }
  if(explorerRenderRig!==model&&(actor.device!=null||actor.profileId||actor.stockExplorerPreview||actor.kind==null||actor.kind==='player'))
    return gameplayRig??=defaultExplorer(model,explorerRenderRig,stockExplorerRig);
  return explorerRenderRig;
}
export function replacePlayerMotion(m) {
  playerMotionRevision++;
  if (!validatePlayerMotion(m))
    throw Error("Invalid player rig or animation clips. Nothing imported.");
  const next=upgradePlayerMotion(m);
  for(const field of ['nativeHumanoidRevision','nativeHumanoidSource','headBalanceRevision','nativeJumpRevision','nativeJumpSource','jumpPolishRevision','jumpPolishSource','relaxedStanceRevision','relaxedStanceSource','breaststrokeRevision','breaststrokeSource','locomotionRevision','locomotionSource','nativeSwordRevision','nativeSwordSource'])if(!Object.hasOwn(next,field))delete playerMotion[field];
  Object.assign(playerMotion,next);
}
export function facingIndex(x = 0, y = 1) {
  return ((Math.round(Math.atan2(-x, y) / (Math.PI / 4)) % 8) + 8) % 8;
}
export function directionVector(index) {
  const a = (index * Math.PI) / 4;
  return [-Math.sin(a), Math.cos(a)];
}
export function wandLocalTip(visual, direction=0, side='R') {
  if(Number.isFinite(visual?.tipX)&&Number.isFinite(visual?.tipY))return {x:visual.tipX,y:visual.tipY};
  const first=visual?.pixels?.findIndex(Boolean);
  if(first>=0){const row=Math.floor(first/16),xs=[];for(let x=0;x<16;x++)if(visual.pixels[row*16+x])xs.push(x);return {x:xs.reduce((a,b)=>a+b,0)/xs.length-7.5,y:row-7.5};}
  const a=direction*Math.PI/4;
  return {x:Math.round(-Math.sin(a)*5+Math.cos(a)*(side==='R'?2:-2)),y:-10+Math.round(Math.cos(a)*2)};
}
function posedWandTip(actor,time,model,d,side,visual){
  const action=playerEquipmentAction(actor,time,model);
  if(!visual&&side==='R'&&actor.greyhavenCostume==='mim'&&actor.equipment?.hand1==='greyhaven_rowan_wand'){
    const weight=greyhavenIdleWeight(actor,action.action);
    if(weight>0){
      const tip=wandLocalTip(visual,d,side),lowered=projectPoint([2.9,2.4,-7.1],d);
      return {x:tip.x+(lowered.x-tip.x)*weight,y:tip.y+(lowered.y-tip.y)*weight};
    }
  }
  if(!visual&&explorerCarry(actor,action.action))return projectPoint([side==='R'?5:-5,3,10],d);
  if(model.combatRevision!==4||visual||action.action!=='cast')return wandLocalTip(visual,d,side);
  const t=action.frame/(model.clips.cast.length-1);
  return projectPoint(castWandVector(t,side),d);
}
export function heldItemWorld(actor,slot,time,model=playerMotion,size=43){
  model=playerModelFor(actor,model);
  size*=model.gameplayScale??1;
  const d=facingIndex(actor.faceX,actor.faceY),joint=slot==='hand2'?'handL':'handR',v=[...playerRenderPose(actor,time,model)[joint]];
  if(actor.appearance?.build==='broad')v[0]*=1.12;
  else if(actor.appearance?.build&&actor.appearance.build!=='standard')v[0]*=.9;
  const hand=playerProjector(model)(v,d),visual=model.wearables?.[actor.equipment?.[slot]]?.[d],rotation=playerJointAngle(actor,time,model,d,joint)*Math.PI/180;
  const x=visual?.x||0,y=visual?.y||0;
  return {x:actor.x+(hand.x+x*Math.cos(rotation)-y*Math.sin(rotation))*size/48,
    y:actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)+(hand.y+x*Math.sin(rotation)+y*Math.cos(rotation))*size/48};
}
export function bowHandleWorld(actor,time,model=playerMotion,size=43){
  model=playerModelFor(actor,model);
  size*=model.gameplayScale??1;
  const d=facingIndex(actor.faceX,actor.faceY),pose=playerRenderPose(actor,time,model),v=[...pose.handL];
  if(actor.appearance?.build==='broad')v[0]*=1.12;
  else if(actor.appearance?.build&&actor.appearance.build!=='standard')v[0]*=.9;
  const hand=playerProjector(model)(v,Number.isFinite(actor.bowVisualAngle)?actor.bowVisualAngle*4/Math.PI:d),visual=model.wearables?.[actor.equipment?.hand1]?.[d];
  const rotation=playerJointAngle(actor,time,model,d,'handL')*Math.PI/180;
  const x=visual?.x||0,y=visual?.y||0;
  return {x:actor.x+(hand.x+x*Math.cos(rotation)-y*Math.sin(rotation))*size/48,
    y:actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)+(hand.y+x*Math.sin(rotation)+y*Math.cos(rotation))*size/48};
}
// Keep a readable curve when the bow's plane is nearly edge-on to the camera.
export function bowRigGeometry(hand,d,length=10,carried=false){
  if(carried){
    // Diagonal, lowered bow across the hips; rotate its plane with the hero.
    const point=v=>{const q=projectPoint(v,d);return {x:hand.x+q.x,y:hand.y+q.y};};
    const scale=length/10;
    const top=point([15*scale,2,13*scale]),bottom=point([-13*scale,2,-3*scale]);
    // A small silhouette allowance prevents side views collapsing to a straight line.
    if(Math.abs(top.x-bottom.x)<8){const sign=d<4?-1:1;top.x=hand.x+sign*5;bottom.x=hand.x-sign*3;}
    return {top,mid:hand,bottom};
  }
  const angle=d*Math.PI/4,dx=-Math.sin(angle),dy=Math.cos(angle),px=-dy,py=dx;
  return {top:{x:hand.x-dx*3+px*length,y:hand.y-dy*3+py*length},
    mid:hand,bottom:{x:hand.x-dx*3-px*length,y:hand.y-dy*3-py*length}};
}

function blendBowHold(from,to,weight){
  const point=key=>({x:from[key].x+(to[key].x-from[key].x)*weight,y:from[key].y+(to[key].y-from[key].y)*weight});
  return {top:point('top'),mid:from.mid,bottom:point('bottom')};
}

export function wandTipWorld(actor,slot,time,model=playerMotion,size=43){
  model=playerModelFor(actor,model);
  size*=model.gameplayScale??1;
  const d=facingIndex(actor.faceX,actor.faceY),side=slot==='hand1'?'R':'L',joint='hand'+side;
  const pose=playerRenderPose(actor,time,model);
  const v=[...pose[joint]];if(actor.appearance?.build==='broad')v[0]*=1.12;else if(actor.appearance?.build&&actor.appearance.build!=='standard')v[0]*=.9;
  const hand=playerProjector(model)(v,d),visual=model.wearables?.[actor.equipment?.[slot]]?.[d],tip=posedWandTip(actor,time,model,d,side,visual);
  const angle=(visual?.rotation||0)*Math.PI/180,scale=visual?.scale||1;
  let x=(tip.x*Math.cos(angle)-tip.y*Math.sin(angle))*scale+(visual?.x||0),y=(tip.x*Math.sin(angle)+tip.y*Math.cos(angle))*scale+(visual?.y||0);
  const rotation=playerJointAngle(actor,time,model,d,joint)*Math.PI/180;
  const rx=x*Math.cos(rotation)-y*Math.sin(rotation),ry=x*Math.sin(rotation)+y*Math.cos(rotation);
  return {x:actor.x+(hand.x+rx)*size/48,y:actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)+(hand.y+ry)*size/48};
}
export function projectPoint(p, direction) {
  const a = (direction * Math.PI) / 4,
    c = Math.cos(a),
    s = Math.sin(a);
  return {
    x: p[0] * c - p[1] * s,
    y: (p[0] * s + p[1] * c) * 0.5 - p[2],
    depth: p[0] * s + p[1] * c,
  };
}
export function projectExplorerTurnaroundPoint(p,direction){
  const point=projectPoint(p,direction);
  // The turnaround reference uses a shallower camera elevation.
  point.y-=point.depth*.30;
  return point;
}
export const playerProjector=model=>model.explorerTurnaround?projectExplorerTurnaroundPoint:projectPoint;
export function screenDelta(dx, dy, direction) {
  const a = (direction * Math.PI) / 4;
  return [dx * Math.cos(a), -dx * Math.sin(a), -dy];
}
// Share clip indexes and identical pose samples across nested paints in a single
// synchronous render pass. Editor changes take effect when the next pass begins.
let poseCache=null;
export function withPlayerPoseCache(paint){
 if(poseCache)return paint();
 poseCache={keys:new WeakMap(),models:new WeakMap()};
 try{return paint();}finally{poseCache=null;}
}
// Keep only the sparse track layout across paints. Values and interpolation
// remain live references, and discarded clips don't keep their tracks alive.
const compiledTracks=new WeakMap();
function layoutMatches(keys,layout){
 if(keys.length!==layout.length)return false;
 for(let i=0;i<keys.length;i++){
  const key=keys[i],row=layout[i];
  if(row.key!==key||row.frame!==key.frame)return false;
  let n=0;
  for(const joint in key.joints){
   if(Object.hasOwn(key.joints,joint)&&row.names[n++]!==joint)return false;
  }
  if(n!==row.names.length)return false;
 }
 return true;
}
function indexedPoseKeys(clip){
 if(!poseCache)return null;
 const current=poseCache.keys.get(clip);
 if(current)return current;
 let compiled=compiledTracks.get(clip);
 if(!compiled||!layoutMatches(clip.keys,compiled.layout)){
  const index=new Map(),layout=[];
  for(const key of clip.keys){
   const names=Object.keys(key.joints);
   layout.push({key,frame:key.frame,names});
   for(const joint of names){
    let keys=index.get(joint);
    if(!keys)index.set(joint,keys=[]);
    keys.push(key);
   }
  }
  for(const keys of index.values())keys.sort((a,b)=>a.frame-b.frame);
  compiled={index,layout};
  compiledTracks.set(clip,compiled);
 }
 poseCache.keys.set(clip,compiled.index);
 return compiled.index;
}
function copyPose(pose){
 const copy={};
 for(const name of Object.keys(pose))copy[name]=pose[name].slice();
 return copy;
}
function poseSamples(model,clip){
 if(!poseCache)return null;
 let clips=poseCache.models.get(model);
 if(!clips)poseCache.models.set(model,clips=new WeakMap());
 let samples=clips.get(clip);
 if(!samples)clips.set(clip,samples=new Map());
 return samples;
}
export function poseAt(model, clipName, frame) {
  const clip = model.clips[clipName] || model.clips.idle;
  const t = clip.loop
    ? ((frame % clip.length) + clip.length) % clip.length
    : Math.max(0, Math.min(clip.length - 1, frame));
  const samples=poseSamples(model,clip),cached=samples?.get(t);
  if(cached)return copyPose(cached);
  const positions = {},keyIndex=indexedPoseKeys(clip);
  for (const [name, j] of Object.entries(model.joints)) {
    const keys = keyIndex ? keyIndex.get(name)||[] : clip.keys.filter(k=>k.joints[name]).sort((a,b)=>a.frame-b.frame);
    let delta = [0, 0, 0];
    if (keys.length) {
      let lo=0,hi=keys.length;
      while(lo<hi){
        const mid=(lo+hi)>>>1;
        if(keys[mid].frame<=t)lo=mid+1;
        else hi=mid;
      }
      let left = Number.isNaN(t)?null:keys[lo-1],
        right = Number.isNaN(t)?null:keys[lo];
      let lt = left?.frame,
        rt = right?.frame;
      if (!left) {
        left = clip.loop ? keys.at(-1) : keys[0];
        lt = clip.loop ? left.frame - clip.length : left.frame;
      }
      if (!right) {
        right = clip.loop ? keys[0] : keys.at(-1);
        rt = clip.loop ? right.frame + clip.length : right.frame;
      }
      let f = rt === lt ? 0 : Math.max(0, Math.min(1, (t - lt) / (rt - lt)));
      const interpolation = left.interpolation?.[name];
      if (interpolation === "hold") f = 0;
      else if (interpolation === "smooth") f = f * f * (3 - 2 * f);
      delta = left.joints[name].map(
        (v, i) => v + (right.joints[name][i] - v) * f,
      );
    }
    positions[name] = j.position.map((v, i) => v + delta[i]);
  }
  const pose=applyIK(model,positions,clip.ikDisabled||[]);
  if(samples)samples.set(t,copyPose(pose));
  return pose;
}
export function playerAction(actor) {
  if(actor.broomMount&&actor.hp>0&&!actor.animationAction)return 'broom_ride';
  if (actor.animationAction)
    return actor.animationAction === "attack"
        ? "punch"
        : actor.animationAction;
  if(actor.hp>0&&actor.chickenThrowTime>0)return 'chicken_throw';
  if(actor.hp>0&&actor.heldChickenId)return 'chicken_hold';
  if (actor.foundUnique > 0) return "found_unique";
  if (actor.pickupTime > 0) return "pickup";
  if (actor.gatherTime > 0) return actor.gatherAction || "mine";
  if (actor.carryingItem||actor.heldChickenId) return "carry";
  if (actor.parry > 0) return "parry";
  if(actor.hp<=0)return 'death';
  if(actor.sleeping > 0)return 'sleep';
  if (actor.hit > 0) return "hurt";
  if((actor.salvageHold?.elapsed>0&&!actor.salvageHold.latched)||actor.salvageFinish>0)return 'salvage';
  if(actor.jumpHeight>0)return actor.wingHover?'wing_hover':actor.jumpAge<.1?'jump_takeoff':actor.jumpVelocity>0?'jump_air':'jump_fall';
  if(actor.swimming)return actor.moving?'swim':'idle';
  if(ITEMS[actor.equipment?.hand1]?.hockeyStick){
    if(actor.attack>0)return actor.attackClip==='hockey_return'?'hockey_return':'hockey_sweep';
    if(actor.charge>0)return 'hockey_windup';
  }
  if(actor.landTime>0&&CONTACT_TIME-actor.landTime<landingDuration(actor))return 'land';
  if(actor.getUpTime>0)return 'get_up';
  if(actor.reviveAnimation>0)return 'revive';
  if(actor.interactAnimation>0)return 'interact';
  if (actor.dashTime > 0) return "dash";
  if(swordCharging(actor))return "idle";
  if (actor.blocking) return "block";
  const glaiveHeld=actor.equipment?.hand1==='glaive'||actor.equipment?.hand2==='glaive';
  if(glaiveHeld&&!actor.glaiveInFlight&&(actor.bowAiming||actor.charge>0)&&!actor.attack)return 'draw';
  if (
    ["bow", "rifle", "boomerang"].includes(itemKind(actor.equipment?.hand1)) &&
    actor.equipment?.hand1!=='glaive' &&
    (actor.charge > 0 || actor.attack > 0 || actor.bowAiming)
  )
    return actor.attack > 0 ? "ranged" : "draw";
  if(actor.attack>0&&actor.attackClip)return actor.attackClip;
  if(actor.bowAiming && ['hand1','hand2'].some(slot=>ITEMS[actor.equipment?.[slot]]?.magic))return 'cast';
  if (actor.attack > 0)
    return actor.equipment?.hand1&&!ITEMS[actor.equipment.hand1]?.unarmedHeld || ITEMS[actor.equipment?.hand2]?.damage
      ? "slash"
      : "punch";
  if (actor.charge > 0) return "punch";
  if(holdingIceDashPose(actor))return 'dash';
  if(actor.iceGlide)return 'idle';
  if(actor.iceSkating&&actor.moving&&isIceSkates(actor.equipment?.feet))return 'skate';
  return actor.moving ? actor.walking?"walk":"run" : "idle";
}
const strikeActions=new Set(['punch','punch_left','punch_right','uppercut','slash','swipe_one','swipe_two','swipe_big','sword_combo','ranged','cast']);
export function playerSquints(actor,action=playerAction(actor)){
  if(actor.hp<=0||action==='sleep'||action==='death')return false;
  if(actor.kind!=null&&actor.kind!=='player'&&actor.device==null&&!actor.profileId&&!actor.stockExplorerPreview)return false;
  return actor.hit>0||actor.attack>0||action==='hurt'||strikeActions.has(action);
}
export function playerFrame(actor, time, model = playerMotion, action = playerAction(actor)) {
  model=playerModelFor(actor,model);
  const
    clip = model.clips[action] || model.clips.idle;
  if (Number.isFinite(actor.playerFrame)) return actor.playerFrame;
  if (actor.poseTime !== undefined) return actor.poseTime * (clip.length - 1);
  if(action==='jump_takeoff')return Math.min(1,(actor.jumpAge||0)/.1)*(clip.length-1);
  if(action==='jump_air')return Math.max(0,Math.min(1,1-(actor.jumpVelocity||0)/(actor.jumpAirStartVelocity||actor.jumpLaunchVelocity||actor.jumpImpulse||230)))*(clip.length-1);
  if(action==='jump_fall'){
    const support=actor.jumpSupportHeight||0,peak=Math.max(1,(actor.jumpPeakHeight||actor.jumpHeight||1)-support);
    return Math.max(0,Math.min(1,1-((actor.jumpHeight||0)-support)/peak))*(clip.length-1);
  }
  if(action==='hockey_windup')return Math.min(1,(actor.charge||0)/1.2)*(clip.length-1);
  if(HOCKEY_ATTACK_CLIPS.includes(action)&&actor.attack>0)return Math.max(0,1-actor.attack/(actor.attackDuration||.6))*(clip.length-1);
  if(action==='dash'&&holdingIceDashPose(actor))return (clip.length-1)*.24;
  const timed={chicken_throw:['chickenThrowTime',.46],pickup:['pickupTime',.42],found_unique:['foundUnique',1.1],mine:['gatherTime',.55],woodcut:['gatherTime',.55],interact:['interactAnimation',.35],parry:['parry',.32],dash:['dashTime',actor.dashAnimationDuration||.28]};
  if(timed[action]&&actor[timed[action][0]]>0)return Math.max(0,1-actor[timed[action][0]]/timed[action][1])*(clip.length-1);
  if(action==='revive'&&actor.reviveAnimation>0)return Math.min(clip.length*.7,time*clip.fps%(clip.length*.7));
  if(action==='salvage')return (actor.salvageFinish>0?8+(1-actor.salvageFinish/.3)*3:Math.min(8,(actor.salvageHold?.elapsed||0)/SALVAGE_SECONDS*8))/11*(clip.length-1);
  if(action==='idle'&&actor.iceGlide)return 0;
  if(action==='skate')return actor.step===undefined?time*clip.fps:actor.step/(.13*(clip.stride||112))*clip.length;
  if (action === "run" || action === "walk") {
    // Core accumulates 0.13 radians per world pixel. Imported clips carry their
    // fitted distance per cycle, while older and edited clips keep their cadence.
    const stride=Number.isFinite(clip.stride)&&clip.stride>0?clip.stride:
      model.locomotionRevision>=1&&model.locomotionSource?.[action]?NATIVE_STRIDE[action]:model.artGeneration===3&&action==='walk'?56:88;
    return actor.step === undefined
      ? time * clip.fps
      : actor.step / (0.13 * stride) * clip.length;
  }
  if (action === "draw")
    return Math.min(clip.length - 1, Math.max(actor.bowAiming?.65:0,actor.charge ?? 1) * (clip.length-1));
  if(action==='death')return Math.min(1,(actor.deathTime??.5)/.5)*(clip.length-1);
  if(action==='get_up')return (1-(actor.getUpTime||0)/.4)*(clip.length-1);
  if(action==='land'){
    const duration=landingDuration(actor);
    const progress=duration?Math.min(1,Math.max(0,(CONTACT_TIME-(actor.landTime||0))/duration)):1;
    // A soft stop uses just the shallow recovery at the end of the clip.
    const compression=.48+.52*landingStrength(actor);
    return (1-(1-progress)*compression)*(clip.length-1);
  }
  if(actor.bowAiming && action==='cast')return (clip.length-1)*.5;
  if(actor.attack>0&&actor.attackClip===action)return Math.max(0,1-actor.attack/(actor.attackDuration||.34))*(clip.length-1);
  if (actor.charge > 0 && !action.startsWith('jump')) return 0;
  if (["punch", "slash", "ranged"].includes(action))
    return (1 - (actor.attack || 0) / (actor.attackDuration||.34)) * (clip.length - 1);
  if (action === "hurt")
    return Math.max(0, (0.2 - (actor.hit || 0)) / 0.2) * (clip.length - 1);
  return time * clip.fps;
}
export function playerLayers(actor,time,model=playerMotion){
 model=playerModelFor(actor,model);
 const preview=actor.layerPreview;
 if(actor.angleRestOnly||(!preview&&(actor.animationAction||actor.hp<=0||actor.hit>0)))return [];
 const combat=actor.attack>0||actor.charge>0||actor.bowAiming||actor.blocking;
 const active=[];
 let current,combatActor;
 for(const [index,layer] of (model.animationLayers||[]).entries()){
  if(!layer.enabled||layer.weight<=0||(preview&&preview.index!==index))continue;
  if(!preview&&!(layer.condition==='always'||layer.condition==='airborne'&&actor.jumpHeight>0||layer.condition==='moving'&&actor.moving||layer.condition==='combat'&&combat))continue;
  if(!preview&&layer.overlay==='$combat'&&!combat)continue;
  const base=preview?.base||(layer.base==='$current'?(current??=playerAction(actor)):layer.base);
  combatActor??={...actor,animationAction:null,jumpHeight:0,swimming:false,landTime:0,foundUnique:0,pickupTime:0,gatherTime:0,carryingItem:false,parry:0};
  const overlay=preview?.overlay||(layer.overlay==='$combat'?playerAction(combatActor):layer.overlay);
  active.push({...layer,base,overlay,baseFrame:playerFrame(actor,time,model,base),overlayFrame:preview?time*(model.clips[overlay]?.fps||12):playerFrame(combatActor,time,model,overlay)});
 }
 return active;
}
export function playerPose(actor,time,model=playerMotion){
 model=playerModelFor(actor,model);
 const pose=basePlayerPose(actor,time,model);
 const action=playerAction(actor);
 // A librarian carrying a volume keeps the two-hand carry grip above a proper walking gait.
 if(actor.libraryReadingId&&actor.moving&&action==='carry'){
  const walk=basePlayerPose({...actor,carryingItem:undefined,animationAction:'walk',poseTime:undefined},time,model);
  const delta=(walk.pelvis||pose.pelvis).map((v,i)=>v-pose.pelvis[i]);
  for(const id of Object.keys(pose)){
   if(/^(pelvis|hip|knee|foot|toe|ankle)/i.test(id)&&walk[id])pose[id]=[...walk[id]];
   else pose[id]=pose[id].map((v,i)=>v+delta[i]);
  }
 }
 const explorer=actor.device!=null||actor.profileId||actor.stockExplorerPreview||actor.kind==null;
 // A held sword uses the idle clip underneath its solved combat pose.
 // Applying relaxed arm stretch here would shorten the grip on release.
 if(!swordCharging(actor)&&!model.explorerTurnaround&&explorer&&!actor.greyhavenStaffDuel&&usesSharedHumanoidBase(model)&&['idle','walk','run'].includes(action)&&
    !playerLayers(actor,time,model).length&&!actor.lobbyController&&!actor.tavernPatron&&
    !actor.tradeGesture&&!actor.shoulderBroom&&!actor.greyhavenCostume&&
    !actor.easterCostume&&itemKind(actor.equipment?.hand1)!=='bow'){
  for(const side of ['L','R']){
   const shoulder=pose['shoulder'+side],elbow=pose['elbow'+side],hand=pose['hand'+side];
   // Keep the shoulder seated and extend both segments along their own axis.
   const upper=elbow.map((v,i)=>(v-shoulder[i])*.075);
   pose['elbow'+side]=elbow.map((v,i)=>v+upper[i]);
   pose['hand'+side]=hand.map((v,i)=>v+upper[i]+(v-elbow[i])*.16);
  }
 }
 if(model.gameplayScale&&action==='idle'&&actor.explorerIdle)poseExplorerIdle(pose,actor.explorerIdle);
 // Keep the unarmed arm on its native swim/tread stroke. The equipped arm
 // raises the real grip above the waterline, solving the existing two bones.
 if(surfaceArmedSwim(actor)&&!actor.rigOverride&&!actor.attack&&['swim','idle'].includes(action)){
  const arms={},phase=time*3.2,main=swimHeldSlot(actor,'hand1');
  for(const side of ['R','L']){
   if(!swimHeldSlot(actor,side==='R'?'hand1':'hand2')&&!(side==='L'&&ITEMS[main]?.twoHanded))continue;
   arms[side]={hand:[3.9,2.4+.23*Math.sin(phase),6.15+.18*Math.cos(phase)],elbow:[3.5,-.7,-3.7]};
  }
  fitIdleArms(pose,model,arms,1);
 }
 if(actor.arcadeFelixPlaying&&action==='idle'){const phase=time*9;fitIdleArms(pose,model,{L:{hand:[.5,5.1,-4.6],elbow:[1.1,.2,-4.1]},R:{hand:[.6,5.1+.3*Math.sin(phase),-4.9+.45*Math.sin(phase)],elbow:[1.1,.3,-4.1]}},1);}
 if(actor.storageRepairPose)applyStorageRepairPose(pose,actor.storageRepairPose);
 if(actor.interactionArt==='wateringCan'&&action==='carry'){
  const u=actor.waterPlantLift??1,v=actor.waterPlantPour||0;
  // Two articulated native elbows carry the handle and support the can;
  // extend and tip it from the real hand joints instead of painting a float.
  fitIdleArms(pose,model,{
   L:{hand:[-3.0,4.6+1.7*v,-4.0+.9*v],elbow:[1.4,.5,-4.2]},
   R:{hand:[2.2,4.8+2.2*v,-3.6+1.2*v],elbow:[1.5,.7,-4.1]}
  },u);
 }
 if(actor.kind==='banshee_queen'&&actor.equipment?.hand1==='banshee_bow'&&!actor.rigOverride&&!actor.layerPreview&&['idle','walk','run','draw','ranged'].includes(action)){const aiming=action==='draw'||action==='ranged',stride=actor.moving?Math.max(-.65,Math.min(.65,pose.handL[1]-pose.shoulderL[1]-1))*.20:0;fitIdleArms(pose,model,{L:{hand:aiming?[2.7,7.1,-.7]:[3.9,3.4+stride,-5.4],elbow:aiming?[2.1,3.4,-2.1]:[2.6,.8,-3.5]}},1);}
 const fitted=fitPlayerHeight(pose,actor.appearance);
 if(actor.chessSeat&&action==='train_sit'){
  // Keep the thighs on the cushion and let the shins hang below the knees.
  for(const side of ['L','R']){
   const hip=fitted['hip'+side],knee=fitted['knee'+side],foot=fitted['foot'+side];
   const thigh=Math.hypot(...knee.map((v,i)=>v-hip[i]));
   const shin=Math.hypot(...foot.map((v,i)=>v-knee[i]));
   fitted['knee'+side]=[hip[0],hip[1]+thigh,hip[2]];
   fitted['foot'+side]=[hip[0],hip[1]+thigh,hip[2]-shin];
  }
 }
 if(model.gameplayScale){
   // Converted clips can place the shoulder line near the old rib joint.
   // Keep the rigid skull within the same reach in any orientation, even
   // when flying, leaning into a dash, lying down or blending actions.
   const offset=fitted.head.map((v,i)=>v-(fitted.shoulderL[i]+fitted.shoulderR[i])*.5);
   const distance=Math.hypot(...offset);
   const extendedNeck=model.wowRebound?.tailored&&action!=='sleep'&&action!=='death';
   if(extendedNeck&&distance>0){
     const lift=Math.min(.95,Math.max(0,7.65-distance));
     for(const id of ['head','headFront','headUp','eyeL','eyeR','earL','earR','nose','mouth','hair'])
       if(fitted[id])for(let i=0;i<3;i++)fitted[id][i]+=offset[i]*lift/distance;
   }
   const reach=extendedNeck?7.65:6.65;
   if(distance>reach&&!(model.wowRebound?.tailored&&action==='sleep')){
     const correction=offset.map(v=>v*(reach/distance-1));
     for(const id of ['head','headFront','headUp','eyeL','eyeR','earL','earR','nose','mouth','hair']){
       if(fitted[id])for(let i=0;i<3;i++)fitted[id][i]+=correction[i];
     }
     if(fitted.neck)for(let i=0;i<3;i++)fitted.neck[i]+=correction[i]*.6;
   }
 }
 if(actor.scooterRidePose)applyScooterRiderPose(fitted,actor.scooterRidePose);
 if(actor.bicycleRidePose)applyBicycleRiderPose(fitted,actor.bicycleRidePose);
 return fitted;
}
// Carry props outside the torso silhouette. Keep the authored motion for actions.
function explorerCarry(actor,action){
  return action==='idle'&&!actor.swimming&&itemKind(actor.equipment?.hand1)!=='bow'&&(actor.device!=null||actor.profileId||actor.stockExplorerPreview)
    &&!actor.rigOverride&&!actor.layerPreview&&!actor.blocking&&!actor.bowAiming&&!actor.tradeGesture
    &&!actor.shoulderBroom&&!actor.field?.cosmetics?.stow&&!actor.greyhavenCostume&&!actor.lobbyController
    &&!(actor.attack>0||actor.charge>0);
}
function poseEquippedIdle(pose,actor,model){
  const arms={},gear=actor.equipment;
  for(const side of ['L','R']){
    const id=gear[side==='R'?'hand1':'hand2'];
    const d=facingIndex(actor.faceX,actor.faceY), view=model.wearables?.[id]?.[d];
    if(!id||view&&!stockCoffin(id,view,d))continue;
    const kind=itemKind(id);
    const hand=kind==='shield'?[4.4,5.8,-4.4]:kind==='lantern'?[4.2,2.8,-6.6]:
      ['staff','scythe','torch','critter_net'].includes(kind)?[4.7,3.1,-6.8]:[3.4,3.8,-6.9];
    arms[side]={hand,elbow:[1.9,-.75,-4.1]};
  }
  fitIdleArms(pose,model,arms,actor.locomotionTransition?.weight??1);
}
// Shoulder-relative targets use the same two-bone solve as equipment carry.
// Keep the guard forward while winding up, then open the blade lane at contact.
function shieldArmTarget(action,t,charge,release){
  const target=(x,y,z)=>({hand:[x,y,z],elbow:[2.5,1,-4.5]});
  if(action==='block')return target(1.3,8,-2);
  if(charge){
    const load=Math.min(1,charge/.32);
    return target(4.4-2*load,5.8+1.6*load,-4.4+1.75*load);
  }
  if(action==='walk'||action==='run'){
    const stride=Math.sin(2*Math.PI*t)*(action==='run'?1.3:1);
    return target(4.4,5.8+stride*1.4,-4.4+stride*.55);
  }
  if(!SWING_ACTIONS.includes(action))return null;
  const phase=combatPhase(action,t).t;
  const cut=Math.sin(Math.PI*Math.max(0,Math.min(1,(phase-.14)/.68)))**2;
  const brace=release?Math.max(0,1-phase/.32):0;
  return target(4.4+2.2*cut-2*brace,5.8-3.6*cut+1.6*brace,-4.4-1.2*cut+1.75*brace);
}
function basePlayerPose(actor,time,model){
 // Mirror the complete stock strike around its centerline. Swapping only
 // the weapon sprite leaves the off hand following the support-arm keys.
 const gear=actor.equipment;
 if(model.gameplayScale&&!actor.rigOverride&&
    (itemKind(gear?.hand1)==='shield'&&itemKind(gear?.hand2)!=='shield'||
     !gear?.hand1&&itemKind(gear?.hand2)==='sword')&&
    (SWING_ACTIONS.includes(playerAction(actor))||actor.blocking||swordCharging(actor))){
   const opposite=basePlayerPose({...actor,equipment:{...gear,hand1:gear.hand2,hand2:gear.hand1}},time,model);
   const result={};
   for(const name of Object.keys(opposite)){
     const partner=name.replace(/[LR]$/,side=>side==='L'?'R':'L');
     const [x,y,z]=opposite[partner]||opposite[name];
     result[name]=[-x,y,z];
   }
   return result;
 }

 if(actor.id==='greyhaven-dracula'&&actor.animationAction==='interact'&&Number.isFinite(actor.animationProgress)){
  // Keep breathing through the book gesture. The stock full-body interaction
  // crosses the ankles and its first frame doesn't match the standing pose.
  const idle=poseAt(model,'idle',time*model.clips.idle.fps);
  const weight=Math.sin(Math.PI*actor.animationProgress)**2;
  if(weight>1e-5)fitIdleArms(idle,model,{
    L:{hand:[-.8,5.2,-4.4],elbow:[1.6,.1,-4]},
    R:{hand:[-1.6,5.6,-3.4],elbow:[1.2,.3,-4]},
  },weight);
  return idle;
 }
 let pose=poseAt(model,playerAction(actor),playerFrame(actor,time,model));
 if(model.locomotionRevision>=1&&actor.locomotionTransition){
  const t=actor.locomotionTransition,from=poseAt(model,t.action,t.frame),weight=t.weight*t.weight*(3-2*t.weight);
  for(const n of Object.keys(pose))pose[n]=from[n].map((v,i)=>v+(pose[n][i]-v)*weight);
  applyIK(model,pose);
 }
 for(const layer of playerLayers(actor,time,model)){
  if(layer.base!=='$current'&&layer.base!==playerAction(actor))pose=poseAt(model,layer.base,layer.baseFrame);
  pose=blendJointMask(pose,poseAt(model,layer.overlay,layer.overlayFrame),layer);
 }
  if(model.artGeneration===3)applyIK(model,pose,model.clips[playerAction(actor)]?.ikDisabled||[]);
  if((actor.dashTime>0||holdingIceDashPose(actor))&&Math.abs(actor.faceY||0)>.72){
    for(const name of ['chest','head','eyeL','eyeR','earL','earR','nose','mouth','shoulderL','elbowL','handL','shoulderR','elbowR','handR'])
      if(pose[name]&&model.joints[name]?.position)pose[name][1]=model.joints[name].position[1];
    if(model.artGeneration===3)applyIK(model,pose,model.clips[playerAction(actor)]?.ikDisabled||[]);
  }
  const equipment=playerEquipmentAction(actor,time,model),action=equipment.action,t=equipment.frame/(model.clips[action]?.length-1||1);
  // One planted blade with the trailing leg lifted. Keep the native dash
  // upper-body lean and authored hand attachment. Release eases only normal
  // locomotion; attacks, jumps, hurt, and other actions retain their clips.
  if(isIceSkates(actor.equipment?.feet)&&(holdingIceDashPose(actor)||actor.iceDashBlend>0&&['idle','walk','run','skate'].includes(action))){
   const strength=holdingIceDashPose(actor)?1:actor.iceDashBlend;
   const dash=holdingIceDashPose(actor)?pose:poseAt(model,'dash',(model.clips.dash.length-1)*.24);
   const support=iceDashSupportLocal(model),rear=dash.footL.slice();
   rear[0]=model.joints.footL.position[0]*.85;rear[1]=support[1]-8.2;rear[2]=support[2]+4.4;
   const planted={...dash,footR:support,footL:rear};
   for(const id of Object.keys(pose))pose[id]=pose[id].map((v,i)=>v+(planted[id][i]-v)*strength);
   applyIK(model,pose);
  }
  fitCombatLoadout(pose,model,action,t,['hand1','hand2'].map(slot=>itemKind(actor.equipment?.[slot])));
  if(actor.equipment?.hand2==='glaive'&&actor.equipment?.hand1!=='glaive'&&
    (action==='draw'&&!actor.glaiveInFlight||action==='ranged'&&actor.glaiveThrowSlot==='hand2')){
    for(const bone of ['hand','elbow']){
      const right=pose[bone+'R'],left=pose[bone+'L'];
      pose[bone+'R']=[-left[0],left[1],left[2]];
      pose[bone+'L']=[-right[0],right[1],right[2]];
    }
    applyIK(model,pose);
  }
  if(model.nativeSwordRevision===1&&SWING_ACTIONS.includes(action)&&swordLoadout(actor)&&itemKind(actor.equipment?.hand2)==='sword'&&(itemKind(actor.equipment?.hand1)!=='sword'||action==='swipe_two')){
    const hand=[...pose.handR],elbow=[...pose.elbowR];pose.handL=[-hand[0],hand[1],hand[2]];pose.elbowL=[-elbow[0],elbow[1],elbow[2]];
    pose.handR=[5,4,22];pose.elbowR=[7,1,22];applyIK(model,pose);
  }
  const swordCharge=swordCharging(actor),swordRelease=actor.attack>0&&action==='swipe_big'&&Number.isFinite(actor.swordReleasePower??actor.swordPolish?.power??actor.swordDash?.power);
  if(swordCharge||swordRelease)applySwordChargePose(pose,model,actor,time,{charging:swordCharge,action,progress:t,restPose:poseAt(model,'idle',0)});
  if(itemKind(actor.equipment?.hand1)==='bow'&&['draw','ranged'].includes(action)){
    pose.handL[0]-=2.5;applyIK(model,pose);
  }
  if(itemKind(actor.equipment?.hand1)==='bow'&&['idle','walk','run'].includes(action)){
    const chest=pose.chest,idle=action==='idle';
    // Relaxed two-hand ready pose: low grip, other hand resting above the string.
    pose.handL=[chest[0]-4, chest[1]+6,chest[2]-10];
    pose.handR=[chest[0]+1,chest[1]+7,chest[2]-5];
    pose.elbowL=[chest[0]-7,chest[1]+3,chest[2]-6];
    pose.elbowR=[chest[0]+7,chest[1]+2,chest[2]-4];
    if(idle){pose.footL[0]-=1.2;pose.footR[0]+=1.2;pose.kneeL[0]-=.6;pose.kneeR[0]+=.6;}
    applyIK(model,pose);
  }
  pose=fitHeroGrip(pose,actor,model,action);
  if(model.gameplayScale&&!actor.rigOverride&&['hand1','hand2'].some(k=>itemKind(actor.equipment?.[k])==='shield')){
    const right=itemKind(actor.equipment.hand1)==='shield';
    const id=actor.equipment[right?'hand1':'hand2'],d=facingIndex(actor.faceX,actor.faceY),view=model.wearables?.[id]?.[d];
    if(!view||stockCoffin(id,view,d)){
      const target=shieldArmTarget(action,action==='walk'||action==='run'?equipment.frame/model.clips[action].length:t,swordCharge?actor.charge:0,swordRelease);
      if(target)fitIdleArms(pose,model,{[right?'R':'L']:target},1);
    }
  }
  const guardAge=time-actor.shieldContactAt;
  if(actor.blocking&&guardAge>=0&&guardAge<.19){
    const wrist=pose[itemKind(actor.equipment?.hand1)==='shield'?'handR':'handL'];
    const recoil=Math.sin(guardAge/.19*Math.PI)*(1-guardAge/.19);
    if(wrist){wrist[1]-=4*recoil;applyIK(model,pose);}
  }
  const catchAge=time-actor.bladeCatchAt;
  if(catchAge>=0&&catchAge<.18&&!(actor.attack>0)){
    const wrist=pose[actor.bladeCatchSlot==='hand2'?'handL':'handR'];
    const recoil=Math.sin(catchAge/.18*Math.PI)*(1-catchAge/.18);
    if(wrist){wrist[1]-=3*recoil;wrist[2]+=2*recoil;applyIK(model,pose);}
  }
  const greyhavenRest=greyhavenIdleWeight(actor,action);
  if((actor.equipment?.hand1||actor.equipment?.hand2)&&explorerCarry(actor,action))poseEquippedIdle(pose,actor,model);
  if(ITEMS[actor.equipment?.hand1]?.hockeyStick&&['idle','walk','run','skate','dash','hockey_windup',...HOCKEY_ATTACK_CLIPS].includes(action)&&!actor.swimming){
  const phase=Math.max(0,Math.min(1,playerFrame(actor,time,model,action)/Math.max(1,(model.clips[action]?.length||18)-1)));
  poseHockeyStick(pose,model,action,phase);
 }
 if(greyhavenRest>0)poseGreyhavenIdleArms(pose,model,actor.greyhavenCostume,greyhavenRest);
  if(actor.easterCostume&&action==='idle'){
    const [x,y,z]=pose.chest;
    const tall=actor.easterCostume==='ranger';
    pose.handR=[x+7.6,y+(tall?3:4.4),z-(tall?8.7:7.1)];
    if(actor.easterCostume==='orchard')pose.handL=[x-7.1,y+.7,z-13.3];
    applyIK(model,pose);
  }
  if(actor.halloweenCostume&&['idle','walk','run'].includes(action)){
    poseHalloweenResident(pose,actor.halloweenCostume,action);
    applyIK(model,pose);
  }
  if(actor.holidayVisitor&&['idle','walk','run'].includes(action)){
    poseHolidayVisitor(pose,actor.holidayVisitor,actor.caroling);
    applyIK(model,pose);
  }
  if(actor.holidayGesture&&actor.holidayLift>0&&action==='idle'){
    const [raise,reach,sweep,other]=actor.holidayGesture;
    const f=actor.holidayLift;
    pose.handR[2]+=raise*f;
    pose.handR[1]+=reach*f;
    pose.handR[0]+=sweep*f;
    pose.handL[2]+=other*f;
    applyIK(model,pose);
  }
  if(actor.horseRider&&action==='broom_ride'){
    const [x,y,z]=pose.pelvis;
    for(const [side,sign] of [['L',-1],['R',1]]){
      pose['knee'+side]=[x+sign*6.4,y+3.9,z-3.1];
      const kick=Math.max(0,Math.min(1,actor.horseRiderKick||0));
      pose['foot'+side]=[x+sign*(7.2-1.6*kick),y+.8-4.0*kick,z-10.1+1.45*kick];
      pose['hand'+side]=[x+sign*2.6,y+8.4,z+2.4];
    }
    applyIK(model,pose);
  }
  if(itemKind(actor.equipment?.hand1)==='bow'&&!actor.animationAction&&Number.isFinite(actor.bowAimBlend)&&['idle','walk','run','draw','ranged'].includes(action)){
    const blend=actor.bowAimBlend,aimed=['draw','ranged'].includes(action);
    const other=basePlayerPose({...actor,bowAimBlend:undefined,animationAction:aimed?(actor.moving?(actor.walking?'walk':'run'):'idle'):'draw',charge:aimed?0:.65,bowAiming:!aimed,attack:0},time,model);
    const resting=aimed?other:pose,raised=aimed?pose:other;
    for(const key of Object.keys(pose))if(resting[key]&&raised[key])pose[key]=resting[key].map((v,i)=>v+(raised[key][i]-v)*blend);
  }
  if(['chicken_hold','chicken_throw'].includes(playerAction(actor))){
    // Keep the existing legs and jump motion while both arms support the bird.
    const base=actor.jumpHeight>0?(actor.jumpVelocity>0?'jump_air':'jump_fall'):actor.moving?(actor.walking?'walk':'run'):'idle';
    const legs=poseAt(model,base,playerFrame(actor,time,model,base));
    for(const n of ['pelvis','hipL','hipR','kneeL','kneeR','footL','footR'])pose[n]=legs[n];
  }
  if(actor.tvCrouch){applyTvCrouch(pose,actor,time);if(model.artGeneration===3)applyIK(model,pose,model.clips[playerAction(actor)]?.ikDisabled||[]);}
  if(actor.tavernPatron&&poseTavernPatron(pose,actor,time))applyIK(model,pose);
  const shoulderBroom=actor.shoulderBroom&&shoulderBroomFor(actor,playerAction(actor));
  if(shoulderBroom)poseShoulderBroom(pose,model,shoulderBroom);
  if(actor.rvClimb){
    const [x,y,z]=pose.pelvis,phase=actor.rvClimb.progress*12*Math.PI;
    for(const [side,sign] of [['L',-1],['R',1]]){
      const stroke=sign*Math.sin(phase);
      pose['hand'+side]=[x+sign*4.5,y+5,z+10+stroke*4];
      pose['foot'+side]=[x+sign*3,y+3,z-10-stroke*3];
      pose['knee'+side]=[x+sign*4,y+6,z-5];
    }
    applyIK(model,pose);
  }
  if(actor.tradeGesture){fitTradeGesture(pose,actor.tradeGesture);applyIK(model,pose);}
  if(actor.kind==='skeleton'&&actor.equipment?.hand1==='skeleton_long_axe'&&['idle','walk','run','long_axe_swing','swipe_big','slash'].includes(action)){
    // Both grips use the original arm lengths and the shaft drawn through
    // the final posed hands. Keep weapon excursion in the authored arc.
    const strike=['long_axe_swing','swipe_big','slash'].includes(action),v=strike?Math.sin(Math.PI*Math.max(0,Math.min(1,t))):0;
    const chest=pose.chest,R=pose.handR,L=pose.handL,mid=[(R[0]+L[0])/2,(R[1]+L[1])/2,(R[2]+L[2])/2];
    const center=[chest[0]+(strike?Math.max(-3,Math.min(3,mid[0]-chest[0])):0),chest[1]+(strike?6+v*2:5),chest[2]-(strike?4-v*2:6)];
    const axis=[2+v*4,1+v*3,5-v*2],arms={};
    for(const [side,sign] of [['R',1],['L',-1]]){const sh=pose['shoulder'+side],a=model.joints['shoulder'+side].position,b=model.joints['elbow'+side].position,end=model.joints['hand'+side].position,sc=(Math.hypot(...b.map((q,i)=>q-a[i]))+Math.hypot(...end.map((q,i)=>q-b[i])))/8.9||1,goal=center.map((q,i)=>q+axis[i]*sign*.5);arms[side]={hand:[(goal[0]-sh[0])/sc*sign,(goal[1]-sh[1])/sc,(goal[2]-sh[2])/sc],elbow:[2.2,1.1,-4.2]};}
    fitIdleArms(pose,model,arms,1);
  }
  return pose;
}
export function playerEquipmentAction(actor,time,model=playerMotion){
  model=playerModelFor(actor,model);
  const layer=playerLayers(actor,time,model).filter(l=>l.joints.includes('handR')||l.joints.includes('handL')).at(-1);
  const action=layer?.overlay||playerAction(actor);
  return {action,frame:layer?.overlayFrame??playerFrame(actor,time,model,action)};
}
export function playerJointAngle(actor,time,model,d,joint){
 model=playerModelFor(actor,model);
 let angle=jointAngle(model,playerAction(actor),playerFrame(actor,time,model),d,joint,actor.angleRestOnly);
 for(const layer of playerLayers(actor,time,model)){
  if(layer.base!==playerAction(actor))angle=jointAngle(model,layer.base,layer.baseFrame,d,joint);
  if(layer.joints.includes(joint)){const target=jointAngle(model,layer.overlay,layer.overlayFrame,d,joint);angle+=(((target-angle+540)%360)-180)*layer.weight;}
 }
 return angle;
}

// Stock compact gaits author the sole roll in ground space. Applying a
// frame's shin-relative correction to a blended or turning leg can turn
// the boot past vertical even when the knee is bending forward.
export function playerGaitBootRoll(actor,time,model,direction,joint){
 if(!model.explorerTurnaround||actor.angleRestOnly)return null;
 const action=playerAction(actor),transition=actor.locomotionTransition;
 const current=model.clips[action]?.bootRoll,previous=model.clips[transition?.action]?.bootRoll;
 if(!current&&!previous||!current&&action!=='idle'||transition&&!previous&&transition.action!=='idle')return null;
 const d=facingBucket(direction);
 if(Object.hasOwn(model.jointAngles?.[d]||{},joint))return null;
 if(playerLayers(actor,time,model).some(layer=>layer.joints.includes(joint)||layer.joints.includes('knee'+joint.at(-1))))return null;
 const sample=(roll,frame)=>{
  if(!roll?.length)return 0;
  const f=((frame%roll.length)+roll.length)%roll.length,i=Math.floor(f);
  const a=roll[i]?.[joint]??0,b=roll[(i+1)%roll.length]?.[joint]??0;
  return a+(b-a)*(f-i);
 };
 let next=sample(current,playerFrame(actor,time,model,action));
 if(model.wowRebound&&action==='slash')next=Math.max(-20,Math.min(20,next));
 const from=transition?sample(previous,transition.frame):next;
 const w=transition?.weight??1,t=w*w*(3-2*w);
 return (from+(next-from)*t)*Math.sin(direction*Math.PI/4);
}
// Use the finer face grid for humanoids and the original grid for other rigs.
export function ellipse(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  if (rx <= 0 || ry <= 0) return;
  if(c.__humanoidDetail){
    const step=HUMANOID_PIXEL;
    for(let row=Math.ceil((y-ry)/step-.5);row<=Math.floor((y+ry)/step-.5);row++){
      const dy=((row+.5)*step-y)/ry,extent=rx*Math.sqrt(Math.max(0,1-dy*dy));
      const left=Math.ceil((x-extent)/step-.5),right=Math.floor((x+extent)/step-.5);
      if(right>=left)c.fillRect(left*step,row*step,(right-left+1)*step,step);
    }
    return;
  }
  for (let py = Math.ceil(y - ry); py <= Math.floor(y + ry); py++) {
    const dy = (py - y) / ry;
    const extent = rx * Math.sqrt(Math.max(0, 1 - dy * dy));
    let left = Math.ceil(x - extent),
      right = Math.floor(x + extent);
    // Preserve the original boundary predicate even at floating-point edges.
    const inside = (px) => ((px - x) / rx) ** 2 + dy * dy <= 1;
    if (inside(left - 1)) left--;
    if (!inside(left)) left++;
    if (inside(right + 1)) right++;
    if (!inside(right)) right--;
    if (right >= left) c.fillRect(left, py, right - left + 1, 1);
  }
}
export function limb(c, a, b, width, color) {
  if(detailedLimb(c,a,b,width,color))return;
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2));
  for (let i = 0; i <= steps; i++)
    ellipse(
      c,
      a.x + ((b.x - a.x) * i) / steps,
      a.y + ((b.y - a.y) * i) / steps,
      width / 2,
      width / 2,
      color,
    );
}
export function quiverPose(positions,direction){
  const normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const up=normalize(positions.chest.map((v,i)=>v-positions.pelvis[i]));
  const right=normalize(positions.shoulderR.map((v,i)=>v-positions.shoulderL[i]));
  const rear=normalize([right[1]*up[2]-right[2]*up[1],right[2]*up[0]-right[0]*up[2],right[0]*up[1]-right[1]*up[0]]);
  const attach=(joint,side,height)=>projectPoint(joint.map((v,i)=>v+rear[i]*4+right[i]*side+up[i]*height),direction);
  const top=attach(positions.chest,3,3),bottom=attach(positions.pelvis,-1,-2);
  const rearDepth=projectPoint(rear,direction).depth;
  return {top,bottom,width:4,depth:projectPoint(positions.chest,direction).depth+rearDepth*4,behind:rearDepth<=0.001};
}
export function stabilizeSculptedEyes(points,model,d){
  const head=model.joints.head.position;
  const lower=d===2||d===6?3:d===1||d===7?2:1;
  for(const name of ['eyeL','eyeR']){
    const eye=model.joints[name]?.position;
    if(!eye)continue;
    const offset=projectPoint(eye.map((value,i)=>value-head[i]),d);
    const inward=d===2?1:d===6?-1:0;
    points[name]={...points[name],x:points.head.x+offset.x+inward,y:points.head.y+offset.y+lower};
  }
  return points;
}
export function alignWorkKnees(points,action){
  if(!['mine','woodcut'].includes(action))return points;
  for(const side of ['L','R']){
    const center=(points['hip'+side].x+points['foot'+side].x)/2;
    points['knee'+side].x=center+(points['knee'+side].x-center)*.2;
  }
  return points;
}
let broomPassengerPainter=null;
export function registerBroomPassengerPainter(paint){broomPassengerPainter=paint;}

function visualFacingFor(actor) {
  if(actor.scooterRidePose)return actor.scooterRidePose.direction;
  if(actor.bicycleRidePose)return actor.bicycleRidePose.direction;
  if(actor.attack>0&&(actor.swordFacing||actor.meleeFacing))return facingIndex(actor.faceX,actor.faceY);
  if(Number.isInteger(actor.liveHeadwearPreviewView))return actor.liveHeadwearPreviewView;
  if(itemKind(actor.equipment?.hand1)==='bow'&&Number.isFinite(actor.bowVisualAngle))return ((actor.bowVisualAngle*4/Math.PI)%8+8)%8;
  const facing=Number.isFinite(actor.locomotionVisualDirection)?actor.locomotionVisualDirection:null;
  if(actor.iceSpinJump&&actor.jumpHeight>0)return (facing??facingIndex(actor.faceX,actor.faceY))+iceSpinProgress(actor)*8;
  return facing;
}

const facingBucket = direction => ((Math.round(direction)%8)+8)%8;
function headVisualFacingFor(actor,bodyFacing) {
  if(actor.scooterRidePose||actor.bicycleRidePose)return bodyFacing;
  if(actor.attack>0&&(actor.swordFacing||actor.meleeFacing))return bodyFacing;
  if(Number.isInteger(actor.liveHeadwearPreviewView))return actor.liveHeadwearPreviewView;
  if(actor.iceSpinJump&&actor.jumpHeight>0)return bodyFacing;
  return Number.isFinite(actor.locomotionHeadDirection)?actor.locomotionHeadDirection:bodyFacing;
}

export function playerHeadwearFacing(actor,model=playerMotion) {
  const facing=visualFacingFor(actor)??facingIndex(actor.faceX,actor.faceY);
  const human=(!model.skeleton||actor.skeletonCostume)&&!model.robot;
  return facingBucket(human?headVisualFacingFor(actor,facing):facing);
}

export function playerWitchHatMotion(actor, time, model = playerMotion, direction = playerHeadwearFacing(actor, model)) {
  model=playerModelFor(actor,model);
  const action = playerAction(actor);
  const clip = model.clips[action] || model.clips.idle;
  const span = clip.loop ? clip.length : Math.max(1, clip.length - 1);
  return witchHatMotion(actor, time, direction, action, playerFrame(actor, time, model, action) / span);
}

export function playerHeadwearPickingBounds(actor,time,size,model,itemId) {
  model=playerModelFor(actor,model);
  const visualDirection=visualFacingFor(actor);
  const facing=visualDirection??facingIndex(actor.faceX,actor.faceY);
  const headFacing=headVisualFacingFor(actor,facing);
  const view=playerHeadwearFacing(actor,model);
  const pose=playerPose(actor,time,model);
  const build=actor.appearance?.build;
  const width=build&&build!=='standard'?(actor.boneCarver?.78:build==='broad'?1.12:.9):1;
  const scale=size/48*(model.gameplayScale??1);
  const project=(joint,direction=facing)=>{
    const [x,y,z]=pose[joint];
    return playerProjector(model)([x*width,y,z],direction);
  };
  const head=project('head',model.gameplayScale?facing:headFacing);
  if(!model.robot&&(!model.skeleton||actor.skeletonCostume)&&(model.nativeHumanoidRevision===1||actor.skeletonCostume))head.y++;
  const body=[head,...['chest','pelvis','footL','footR'].map(joint=>project(joint))];
  const box=(points,spreadX=0,extraTop=0,extraBottom=extraTop)=>{
    const left=Math.min(...points.map(point=>point.x))-spreadX;
    const right=Math.max(...points.map(point=>point.x))+spreadX;
    const top=Math.min(...points.map(point=>point.y))-extraTop;
    const bottom=Math.max(...points.map(point=>point.y))+extraBottom;
    return {x:actor.x+left*scale,y:actor.y+top*scale,width:(right-left)*scale,height:(bottom-top)*scale};
  };
  let hatBounds=null;
  if(itemId){
    const isolated=Object.values((actor.itemArtItems?.[itemId]||ITEMS[itemId])?.wornArt?.[view]||{})
      .filter(sprite=>sprite?.itemOnly);
    const base=isolated.length?null:model.wearables?.[itemId]?.[view];
    const bounds=ITEMS[itemId]?.style==='witch'&&!base?.pixels?.some(Boolean)
      ? (itemId==='greyhaven_starwatch_hat'?MERLIN_HAT_BOUNDS:WITCH_HAT_BOUNDS)
      : {left:-12,right:12,top:-15,bottom:5};
    const points=isolated.length?isolated.flatMap(sprite=>[[sprite.x,sprite.y],[sprite.x+sprite.width,sprite.y],
      [sprite.x,sprite.y+sprite.height],[sprite.x+sprite.width,sprite.y+sprite.height]]):
      [[bounds.left,bounds.top],[bounds.right,bounds.top],[bounds.left,bounds.bottom],[bounds.right,bounds.bottom]];
    hatBounds=box(points.map(([x,y])=>{
      const [baseX,baseY]=fittedHeadwearPoint(x,y,base?{x:base.x||0,y:base.y||0,scale:base.scale||1,rotation:base.rotation||0}:null);
      const [fitX,fitY]=fittedHeadwearPoint(baseX,baseY,actor.liveHeadwearFit);
      return {x:head.x+fitX,y:head.y+fitY};
    }),2,2);
  }
  return {bounds:box(body,12,11,4),hatBounds};
}

const stockExplorerLooks=[DEFAULT_APPEARANCE,EXPLORER_PRESET].map(Object.entries);
function applyHumanoidCosmetics(gear,cosmetics){
  for(const slot of ['head','chest','cape']){
    if(cosmetics[slot]&&ITEMS[cosmetics[slot]]?.slot===slot)gear[slot]=cosmetics[slot];
  }
  if(cosmetics.hideHelmet)gear.head=null;
  return gear;
}

function usesSharedHumanoidBase(model){
  return model.nativeHumanoidRevision===1&&!model.type&&!model.skeleton&&!model.robot;
}

function hasLegacyHumanoidArt(model,d,headDirection){
  // Generated layer captures carry this tag when compatible with the shared head.
  const legacy=part=>part&&!part.humanoidBaseFit;
  return Object.values(model.boneSprites||{}).some(views=>legacy(views?.[d])||legacy(views?.[headDirection]));
}

function canFitHumanoidHead(actor,model,gear,headDirection){
  const hair=actor.appearance?.hair??DEFAULT_APPEARANCE.hair;
  return !gear.head&&!actor._isolatedHeadwear&&!actor.appearance?.trainConductor&&!actor.appearance?.trainTicketSeller&&
    !model.wearables?.['hair:'+hair]?.[headDirection];
}

// Equipment and combat origins share the original pose used by the renderer.
export function playerRenderPose(actor,time,model=playerMotion){
  return playerPose(actor,time,model);
}

// Match the equipped stick painter's native projected heel/toe, at the
// normal world render scale. The simulation only asks for nearby skaters.
export function playerHockeyBladeWorld(actor,time=0,size=43,model=playerMotion){
 model=playerModelFor(actor,model);
 size*=model.gameplayScale??1;
 const direction=visualFacingFor(actor)??facingIndex(actor.faceX,actor.faceY),d=facingBucket(direction);
 const positions=playerRenderPose(actor,time,model),build=actor.appearance?.build;
 const width=build&&build!=='standard'?(actor.boneCarver?.78:build==='broad'?1.12:.9):1;
 const right=[...positions.handR],left=[...positions.handL];right[0]*=width;left[0]*=width;
 const hand=playerProjector(model)(right,direction);
 const grip=left.map((n,i)=>n-right[i]);
 const geometry=hockeyStickGeometry(hand,direction,projectPoint,grip,right[2]);
 const angle=playerJointAngle(actor,time,model,d,'handR')*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const visual=model.wearables?.[actor.equipment?.hand1]?.[d],a=(visual?.rotation||0)*Math.PI/180,
 vc=Math.cos(a),vs=Math.sin(a),scale=visual?.scale||1;
 const world=q=>{
  const dx=q.x-hand.x,dy=q.y-hand.y;
  const u=(dx*vc-dy*vs)*scale+(visual?.x||0),v=(dx*vs+dy*vc)*scale+(visual?.y||0);
  return {x:actor.x+(hand.x+u*cos-v*sin)*size/48,y:actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)+(hand.y+u*sin+v*cos)*size/48};
 };
 return {heel:world(geometry.heel),toe:world(geometry.toe)};
}

export function isDefaultExplorer(actor){
  if(!actor.profileId&&!actor.stockExplorerPreview)return false;
  const look=actor.appearance;
  if(!look)return true;
  return stockExplorerLooks.some(base=>base.every(([key,value])=>look[key]===value))&&
    (!look.face||look.face==='classic')&&
    (!look.facialHair||look.facialHair==='none')&&!look.hairDesign&&!look.shirtStripe&&!look.eyeColor;
}

export function drawPlayer(
  c,
  actor,
  time,
  model = playerMotion,
  suppliedPose = null,
  restModel = model,
) {
  actor=costumeFor(actor,model,ITEMS);
  if(!suppliedPose){
    const selected=playerModelFor(actor,model);
    if(restModel===model)restModel=selected;
    model=selected;
    suppliedPose=actor.ragdollPose??null;
  }
  if(!model.gameplayScale)return paintPlayer(c,actor,time,model,suppliedPose,restModel);
  const previousFringe=c.__fringe;
  const previous=[c.__kit,c.__pants,c.__boots,c.__motion,c.__gloves,c.__shoulders];
  c.save();
  try{
    if(actor.reedwatchKit?.spirit){
      c.globalAlpha*=.83;
      c.translate(0,-3-Math.sin(time*2.4)*1.6);
    }
    const fit=model.wowRebound;
    if(fit?.tailored&&!c.__motion&&!actor.rigOverride&&!actor._collectItemBody&&!actor.itemArtItems){
      const kit=fittedEquipment(actor,model,ITEMS);
      const costumeId=ITEMS[actor.equipment?.chest]?.albumKit;
      actor=costumeId?{...kit.actor,albumCostume:costumeId}:kit.actor;
      c.__kit=kit.coat;c.__pants=kit.pants;c.__boots=kit.boots;
      c.__gloves=kit.gloves;c.__shoulders=kit.shoulders;
      const action=playerAction(actor),clip=model.clips[action]||model.clips.idle;
      c.__motion={action,phase:playerFrame(actor,time,model,action)/clip.length,hairWind:actor.previewHat?.endsWith("_hood")&&actor.appearance?.hair==="long"?0:actor.hairWind,scarf:kit.scarf,tails:actor.scarfMotion?.tails};
    }
    if(fit?.tailored&&!previousFringe){
      const action=playerAction(actor),clip=model.clips[action]||model.clips.idle;
      const phase=playerFrame(actor,time,model,action)/clip.length;
      const cycle=phase*Math.PI*2;
      const angle=action==='idle'?.043*Math.sin(2*cycle-.92):
        action==='walk'?.079*Math.sin(2*cycle+1.04):
        action==='run'?.124*Math.sin(2*cycle-2.3):
        ['dash','slash','punch','land','jump_takeoff'].includes(action)?.12*Math.sin(cycle*1.8)*Math.sin(cycle*.5):0;
      c.__fringe={angle};
      if(action==='death'&&!fit.deathEdited&&!suppliedPose&&!actor.reviewFall){
        const frame=Math.min(47,Math.max(0,Math.round(phase*clip.length/Math.max(1,clip.length-1)*47)));
        const rest=playerPose({...actor,animationAction:'idle',playerFrame:0,hp:1},0,model);
        const fall=fallPose(rest,actor.deathFall||'collapse',frame,facingIndex(actor.faceX,actor.faceY));
        suppliedPose=fall.pose;
        actor={...actor,reviewFall:fall.settings};
      }
    }
    c.scale(model.gameplayScale,model.gameplayScale);
    // Paint the authored edges directly into the pose, including fitted gear.
    // Even a zero-width postprocess used to copy every layer to a separate canvas.
    if(fit?.tailored)c.imageSmoothingEnabled=false;
    return paintPlayer(c,actor,time,model,suppliedPose,restModel);
  }finally{
    [c.__kit,c.__pants,c.__boots,c.__motion,c.__gloves,c.__shoulders]=previous;
    c.__fringe=previousFringe;c.restore();
  }
}
function paintPlayer(c,actor,time,model,suppliedPose,restModel){
  const visualDirection=visualFacingFor(actor);
  const d = visualDirection===null?facingIndex(actor.faceX, actor.faceY):facingBucket(visualDirection);
  const turnaround=model.explorerTurnaround||model.robot||model.artGeneration===3&&
    (model.type||!model.nativeHumanoidRevision);
  const project=playerProjector(model);
  let positions = suppliedPose
      ? { ...suppliedPose }
      : playerPose(actor,time,model);
  // The royal skeleton's native rig uses authored direct poses that can
  // bypass the stock fitted guard. Solve the actual shield arm at its
  // original bone lengths, below the chest; the grip and shield stay one.
  const royalGuardAction=model.type==='skeleton_boss'?playerEquipmentAction(actor,time,model).action:null;
  if(royalGuardAction&&actor.equipment?.hand2==='sun_shield'&&!actor.rigOverride&&!actor.blocking&&!swordCharging(actor)&&['idle','walk','run',...SWING_ACTIONS].includes(royalGuardAction)){
    const shoulder=positions.shoulderL,end=positions.handL;
    const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),rest=model.joints;
    const lengths=[len(rest.shoulderL.position,rest.elbowL.position),len(rest.elbowL.position,rest.handL.position)],total=lengths[0]+lengths[1];
    const stride=['walk','run'].includes(royalGuardAction)?Math.max(-1.4,Math.min(1.4,end[1]-shoulder[1]-2)):0;
    const target=[shoulder[0]-total*.20,shoulder[1]+total*.22+stride*.28,shoulder[2]-total*.93];
    const pole=[shoulder[0]-total*.24,shoulder[1]-total*.08,shoulder[2]-lengths[0]*.9];
    const fitted=solveTwoBone(shoulder,pole,end,target,lengths);positions.elbowL=fitted.mid;positions.handL=fitted.end;
  }
  const build=actor.appearance?.build;
  const buildWidth=build&&build!=='standard'?(actor.boneCarver?.78:build==='broad'?1.12:.9):1;
  if(buildWidth!==1)positions=Object.fromEntries(Object.entries(positions).map(([name,[x,y,z]])=>[name,[x*buildWidth,y,z]]));
  const sculptedBody=(!model.skeleton||actor.skeletonCostume)&&!model.robot&&model.artGeneration===3;
  const projectedHeadFacing=headVisualFacingFor(actor,visualDirection??d);
  const p = Object.fromEntries(
    Object.entries(positions).map(([n, v]) => [n, project(v, /^(head|eye|ear|nose|mouth)/.test(n)?projectedHeadFacing:visualDirection??d)]),
  );
  // Hold Atiesh outside the cloak. Move the elbow and grip together so
  // the sleeve stays connected and the bird shares the same hand anchor.
  if(actor.equipment?.hand1==='album_medivh_relic'&&d===0){
    p.elbowR.x=p.chest.x+9;
    p.handR.x=p.chest.x+15;
    p.handR.y=p.chest.y+2;
  }
  // The head turns faster than the body. Rotate features about the skull
  // instead of swinging the entire skull around the actor's foot origin.
  if(model.gameplayScale&&projectedHeadFacing!==(visualDirection??d)){
    const pivot=project(positions.head,visualDirection??d);
    for(const id of ['eyeL','eyeR','earL','earR','nose','mouth','headFront','headUp','hair']){
      if(p[id])for(const axis of ['x','y','depth'])p[id][axis]+=pivot[axis]-p.head[axis];
    }
    p.head=pivot;
  }
  if(sculptedBody&&!model.explorerTurnaround){
    // Separate projected hip, knee and ankle contours so both legs stay
    // legible in a flat sprite turn, including compressed side views.
    const spread=d===2||d===6?1.05:.7;
    for(const side of ['L','R']){
      const sign=side==='L'?-1:1;
      p['hip'+side].x+=sign*spread;
      p['knee'+side].x+=sign*spread*.62;
      p['foot'+side].x+=sign*spread*.42;
    }
  }
  const pal = { ...model.palette },
    gear = { ...actor.equipment },
    back = d >= 3 && d <= 5;
  const albumKit=actor.albumCostume||ITEMS[gear.chest]?.albumKit;
  // These costumes use their own fitted layers over the native base shirt.
  if(albumKit)gear.chest=null;
  const salvaging=playerAction(actor)==='salvage';
  if(salvaging){gear.hand1=null;gear.hand2=null;}
  const shoulderBroom=actor.shoulderBroom&&shoulderBroomFor(actor,playerAction(actor));
  const broomSide=shoulderBroom?.hand==='L'?'L':'R';
  if(shoulderBroom)gear[broomSide==='R'?'hand1':'hand2']=null;
  if(actor.glaiveInFlight)for(const slot of ['hand1','hand2'])if(gear[slot]==='glaive')gear[slot]=null;
  const propAction=model.artGeneration===3?playerAction(actor):null;
  if(['chicken_hold','chicken_throw','mine','woodcut','carry','pickup','found_unique','sleep','death','get_up'].includes(propAction)){gear.hand1=null;gear.hand2=null;}
  const rotateJoint = (joint,anchor,paint,absoluteAngle) => {
    const angle=absoluteAngle??playerJointAngle(actor,time,model,d,joint);
    if(!angle)return paint();
    c.save();c.translate(anchor.x,anchor.y);c.rotate(angle*Math.PI/180);c.translate(-anchor.x,-anchor.y);
    try {paint();} finally {c.restore();}
  };
  const cosmetics = actor.field?.cosmetics || {};
  applyHumanoidCosmetics(gear,cosmetics);
  // The attached shoulder cape is visual only: the head item grants stats once.
  if(gear.head==='vixen_cowl')gear.cape='vixen_cowl';
  // In the relaxed diagonal stance the far wrist and ankle project into
  // the trunk. Keep the offsets local to the render pose, away from grips.
  if(model.gameplayScale&&(d===1||d===7)&&propAction==='idle'&&!actor.moving&&!actor.scooterRidePose&&!actor.bicycleRidePose){
    const sign=d===7?1:-1,far=d===7?'R':'L';
    const spread=(joint,amount)=>{
      const delta=screenDelta(sign*amount,0,visualDirection??d);
      const next=positions[joint].map((value,i)=>value+delta[i]);
      positions={...positions,[joint]:next};
      p[joint]=project(next,visualDirection??d);
    };
    if(atelierPieces[gear.chest]&&!gear.hand1&&!gear.hand2&&!shoulderBroom){
      spread('elbow'+far,2.25);
      spread('hand'+far,2.6);
    }
    if(atelierPieces[gear.pants]){
      spread('knee'+far,1.9);
      spread('foot'+far,2.8);
    }
  }
  const blankExplorer=!!ITEMS[gear.chest]?.blankExplorer;
  if(blankExplorer){
    for(const slot of ['head','neck','cape','back','shoulders','gloves','pants','feet'])gear[slot]=null;
    model={...model,boneSprites:{}};
  }
  const stowed =
    cosmetics.stow &&
    !actor.moving &&
    !(actor.attack > 0) &&
    !(actor.charge > 0) &&
    !actor.blocking;
  const stowedWeapon = stowed ? gear.hand1 : null;
  if (stowed) {
    gear.hand1 = null;
    gear.hand2 = null;
  }
  const boneHead=gear.head==='skeleton_skull',boneArms=gear.gloves==='skeleton_arms',boneLegs=gear.pants==='skeleton_legs',boneChest=gear.chest==='skeleton_ribcage';
  const fullRobe=actor.divinationCostume||['greyhaven_merlin_robe','rasputin_robe','frost_archmage_robe'].includes(gear.chest)&&!model.wearables?.[gear.chest]?.[d]?.pixels?.some(Boolean);
  const human = (!model.skeleton||actor.skeletonCostume) && !model.robot;
  const caseHelmet=actor.scoobyCaseCostume==='knight'?drawScoobyKnightHelmet:actor.scoobyCaseCostume==='diver'?drawScoobyDivingHelmet:null;
  const crownedSkeleton=actor.skeletonCostume&&actor.kind==='skeleton_boss'&&gear.head==='horned_king_crown';
  const humanHead=human&&!boneHead&&!crownedSkeleton&&!actor.nativeSkeletalHead&&!caseHelmet;
  const carolMuppet=actor.carolMuppet;
  const carolMarley=carolMuppet?.endsWith('marley');
  const sculpted=human&&model.artGeneration===3;
  const native=human&&(model.nativeHumanoidRevision===1||actor.skeletonCostume);
  // Compact artwork has a shorter chin than the old head oval. Seat the whole
  // face/hair group on the collar without altering editable joints or eye offsets.
  if(native)for(const name of ['head','eyeL','eyeR','earL','earR','nose','mouth'])p[name].y+=1;
  const sleeping=model.wowRebound?.tailored&&!model.wowRebound.sleepEdited&&propAction==='sleep';
  const headDirection=actor.reviewFall?.view??(sleeping?sleepHead[d].view:human?facingBucket(projectedHeadFacing):d);
  const naturalLook=blankExplorer?BLANK_EXPLORER_LOOK:actor.appearance?{...DEFAULT_APPEARANCE,...actor.appearance}:human?DEFAULT_APPEARANCE:null;
  const commonHumanoid=(usesSharedHumanoidBase(model)||turnaround&&(human||model.robot))&&!blankExplorer;
  const approvedExplorer=usesSharedHumanoidBase(model)&&commonHumanoid&&isDefaultExplorer(actor);
  const authoredHumanoidParts=commonHumanoid&&hasLegacyHumanoidArt(model,d,headDirection);
  const sharedBase=commonHumanoid&&!authoredHumanoidParts;
  const baseArt=sharedBase||approvedExplorer;
  const defaultCoat=baseArt&&!gear.chest;
  const signatureFace=['alan','safari_hunter'].includes(naturalLook?.face);
  const bareHead=humanHead&&!signatureFace&&sharedBase&&canFitHumanoidHead(actor,model,gear,headDirection);
  const turnaroundHead=humanHead&&!signatureFace&&model.type!=='zombie'&&turnaround&&sharedBase&&
    !model.wearables?.[gear.head]?.[headDirection]&&canFitHumanoidHead(actor,model,{},headDirection);
  const sharedHead=turnaroundHead||bareHead&&!naturalLook?.face?.startsWith('brinebell_');
  const exposedCrop=turnaroundHead&&(ITEMS[gear.head]?.coversHair===false||ITEMS[gear.head]?.style==='circlet');
  const indexedCrop=(bareHead||exposedCrop)&&sharedHead&&naturalLook?.hair==='crop'&&!Object.keys(naturalLook.hairDesign||{}).length;
  const referenceCrop=turnaroundHead&&indexedCrop&&naturalLook?.face!=='elf'&&!naturalLook?.face?.startsWith('brinebell_')&&
    !model.wearables?.['hair:crop']?.[headDirection]?.pixels?.some(Boolean);
  const baldHead=turnaroundHead&&naturalLook?.hair==='none'&&naturalLook.face!=='elf'&&
    !naturalLook.face?.startsWith('brinebell_')&&!model.wearables?.['hair:none']?.[headDirection];
  const sharedBaseEyes=sharedHead&&(turnaroundHead||headDirection===0||headDirection===1||headDirection===7);
  const headArtFit=turnaroundHead?{scale:1.23*.9/1.15,anchorY:4.35}:sharedHead?defaultExplorerHeadFit(headDirection):undefined;
  const nativeSkeleton=model.skeleton&&!actor.skeletonCostume&&model.nativeSkeletonRevision>=1;
  if(sculpted){
    const eyeDirection=sharedBaseEyes?headDirection:d;
    if(!turnaroundHead)stabilizeSculptedEyes(p,restModel,eyeDirection);
    alignWorkKnees(p,playerAction(actor));
  }
  const equipmentPose=playerEquipmentAction(actor,time,model);
  const greyhavenRest=greyhavenIdleWeight(actor,equipmentPose.action);
  const carry=explorerCarry(actor,equipmentPose.action);
  const curseEyeColor = (actor.kind==='frost_skeleton_mage'?'#79d9ff':null) || (actor.forestDarkSpirit?'#f64256':null) || ITEMS[actor.equipment?.head]?.curseEyeColor || ITEMS[gear.hand1]?.curseEyeColor || ITEMS[gear.hand2]?.curseEyeColor || (actor.crownSkeleton?'#f64256':null);
  const look = naturalLook && curseEyeColor ? {...naturalLook, eyeColor:curseEyeColor, curseEyeColor} : naturalLook;
  const ink = blankExplorer ? BLANK_EXPLORER_COLORS.outline : human ? "#302b2b" : pal.outline;
  const pixel = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  if (actor.appearance || blankExplorer)
    Object.assign(pal, {
      head: look.skin,
      headShade: shade(look.skin),
      body: look.shirt,
      bodyShade: shade(look.shirt),
      arms: look.shirt,
      armShade: shade(look.shirt),
      legs: look.pants,
      legShade: shade(look.pants),
    });
  const attacking=model.wowRebound&&['slash','swipe_one','swipe_two','swipe_big','sword_combo','punch','punch_left','punch_right','uppercut'].includes(playerAction(actor));
  let baseMaterials=turnaround&&!actor.appearance?humanoidBaseMaterials(pal):
    baseArt&&!approvedExplorer?humanoidBaseMaterials(pal,look?.shoes):turnaround?humanoidBaseMaterials():undefined;
  if(model.wowRebound&&baseMaterials)baseMaterials={...baseMaterials,armWidthScale:model.wowRebound.armArt,shirtWidth:model.wowRebound.shirtWidth,torsoDepthScale:model.wowRebound.torsoDepth,bootAnchorOffset:-2.04,facing:d,sleeping,breath:sleeping?(positions.shoulderL[2]-10.55)/.68:0,tailored:model.wowRebound.tailored,bootWidth:model.wowRebound.bootWidth,legWidth:model.wowRebound.legWidth,profileChest:model.wowRebound.profileChest,minChestSpan:attacking?9.6:0,hipPanel:true};
  const paintArm=turnaround?drawTurnaroundArm:drawDefaultExplorerArm;
  const paintBoot=turnaround?drawTurnaroundBoot:drawDefaultExplorerBoot;
  const paintLeg=turnaround?drawTurnaroundLeg:drawDefaultExplorerLeg;
  const paintPelvis=turnaround?drawTurnaroundPelvis:drawDefaultExplorerPelvis;
  const queue = [];
  let torchLayerOrder;
  const add = (depth, fn, id, bones) => queue.push({ depth, fn, id, bones });
  // Compare a moving forearm to the torso at the same rig height. The pelvis
  // can sit ahead of the chest when the character leans into a run or guard.
  const torsoDepthAt=z=>{
    const rise=positions.chest[2]-positions.pelvis[2];
    const t=rise>0?Math.max(0,Math.min(1,(z-positions.pelvis[2])/rise)):1;
    return p.pelvis.depth+(p.chest.depth-p.pelvis.depth)*t;
  };
  // Resolve the two hip sockets independently. The foot may cross behind
  // the opposite ankle without pulling the whole thigh behind the seat.
  const hipDepth=side=>.64*p['hip'+side].depth+.36*p['knee'+side].depth-p.pelvis.depth;
  const legDepthBySide=Object.fromEntries(['L','R'].map(side=>[side,
    baseMaterials?.tailored&&!actor.bicycleRidePose?p.chest.depth-1+.4*Math.tanh(hipDepth(side)/3):
    (p['hip'+side].depth+p['knee'+side].depth+p['foot'+side].depth)/3,
  ]));
  const neckBase=p.chest;
  if(model.gameplayScale&&(gear.chest||gear.cape||gear.neck||gear.back)){
    // Donor chest is mid-rib. Attach clothing and capes at the collar instead.
    const chest=positions.shoulderL.map((v,i)=>(v+positions.shoulderR[i])/2);
    positions={...positions,chest};
    p.chest=project(chest,visualDirection??d);
  }
  const clearFace=attacking||model.wowRebound&&['land','wing_hover','dash','broom_ride'].includes(playerAction(actor));
  const scuff=model.gameplayScale&&playerAction(actor)==='idle'?actor.explorerIdle?.scuff:null;
  const nod=scuff?.gaze||0;
  const headTilt=()=>model.wowRebound?.tailored&&propAction==='run'
    ?Math.atan2(p.head.x-neckBase.x,neckBase.y-p.head.y)*.07
    :actor.reviewFall?.tilt??(sleeping?sleepHead[d].tilt: -.42*nod*Math.sin(headDirection*Math.PI/4)+(clearFace ? .45 : 1)*Math.atan2(p.head.x-neckBase.x,neckBase.y-p.head.y)*
    (model.wowRebound?.profileChest&&(headDirection===2||headDirection===6)?.12:1));
  const highCollar=ITEMS[gear.cape]?.style==='nightcourt'&&!model.wearables?.[gear.cape]?.[d];
  const collarTransform=highCollar&&!c.__separate&&c.clip&&c.setTransform&&c.getTransform?.();
  // Clip hair in shoulder space even when the head is scaled or tilted.
  const insideCollar=paint=>{
    if(!collarTransform)return paint();
    const headTransform=c.getTransform();
    const x=(p.shoulderL.x+p.shoulderR.x)/2,y=(p.shoulderL.y+p.shoulderR.y)/2;
    c.save();
    try{
      c.setTransform(collarTransform);
      c.beginPath();
      c.moveTo(x-64,y-96);c.lineTo(x+64,y-96);
      c.lineTo(x+11,y-7);c.lineTo(x+4,y-(back?3:0));
      c.lineTo(x-4,y-(back?3:0));c.lineTo(x-11,y-7);
      c.closePath();c.clip();
      c.setTransform(headTransform);
      paint();
    }finally{c.restore();}
  };
  const paintHair=(head,direction,pass)=>{
    if(actor.trainPassengerStyle==='anya'&&!gear.head){drawAnyaTrainHair(c,head,direction,pass);return;}
    const fittedChitin=gear.head==='olthoi_helm'&&!model.wearables?.[gear.head]?.[direction];
    if(fittedChitin){c.save();c.beginPath();c.rect(head.x-16,head.y+4.5,32,25);c.clip();}
    if(actor.previewHat&&!actor.previewHat.endsWith('_circlet')){
      c.save();
      c.beginPath();
      const hood=actor.previewHat.endsWith('_hood'),brim=['robin_hat','marlow_hat','maple_straw_hat','maple_bowler_hat'].includes(actor.previewHat);
      // The lower edge retains the selected locks and ties. Tuck volume
      // under the rim without substituting the short crop hairstyle.
      // Extend bangs underneath the entire arched opening. The outer
      // hood stamp masks them at the brow, instead of a horizontal cut.
      const y=hood?-7.5:brim?-3.5:-2;
      if(hood&&look.hair==='long'){
        // Keep the crown behind the opening. The lining contains the
        // rest of the hair, including locks drawn in the front pass.
        c.rect(head.x-6.25,head.y+y,12.5,2.5-y);
      }else{
        c.rect(head.x-6.25,head.y+y,12.5,6-y);
        c.rect(head.x-11,head.y+3,22,13);
      }
      c.clip();
    }
    const frame=playerFrame(actor,time,model),action=playerAction(actor);
    if(turnaroundHead)drawFittedExplorerHair(c,head,look,direction,frame,action,pass);
    else drawNativeHair(c,head,look,direction,frame,action,pass,sharedHead?1.18:1);
    if(actor.previewHat&&!actor.previewHat.endsWith('_circlet'))c.restore();
    if(fittedChitin)c.restore();
  };
  const fittedHood=atelierPieces[gear.head]&&!model.wearables?.[gear.head]?.[headDirection];
  if(!fittedHood&&!actor.brinebellPortrait&&humanHead&&!indexedCrop&&look?.hair&&look.hair!=='none'&&!model.wearables?.['hair:'+look.hair]?.[d]?.pixels?.some(Boolean)){
    const hairAngle=sculpted?headTilt():0;
    add(Math.min(p.head.depth,p.chest.depth)-12,()=>insideCollar(()=>withPixelRotation(c,p.head,hairAngle,()=>withDetailedHeadScale(c,p.head,true,()=>paintHair(p.head,headDirection,'rear'),model.joints.head.editor?.baseScale,headArtFit))),'Hair / nape and accessory',['head']);
    // Nape pixels belong over the back of the torso but beneath the skull.
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:!(d>=3&&d<=5)};
  }
  if(actor.lobbyController){
    const grip={x:(p.handL.x+p.handR.x)/2,y:(p.handL.y+p.handR.y)/2+2};
    const depth=(p.handL.depth+p.handR.depth)/2;
    add(depth+.2,()=>{drawLobbyController(c,grip.x,grip.y,actor.lobbyController.slot,d===2||d===6?5:12,6);for(const hand of [p.handL,p.handR]){pixel(hand.x-1,hand.y,2,2,pal.head);}},'Arcade controller');
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:depth<p.chest.depth};
  }
  if(ITEMS[gear.shoulders]?.humanoidWings||model.humanoidTail===true){
    const attached=actor.ragdollPose&&positions.wingRootL?positions:attachmentPose(positions,actor,time,model),points=Object.fromEntries(Object.entries(attached).map(([n,v])=>[n,project(v,d)]));
    for(const name of Object.keys(SUCCUBUS_JOINTS))if(name.startsWith('wing')?ITEMS[gear.shoulders]?.humanoidWings:model.humanoidTail===true)p[name]=points[name];
    if(ITEMS[gear.shoulders]?.humanoidWings)for(const side of ['L','R']){
      const root=points['wingRoot'+side];
      add(root.depth,()=>drawHumanoidWing(c,points,side,ITEMS[gear.shoulders]?.wingPalette||model.appendagePalette,actor.succubusHumanoidNative?'velvet':ITEMS[gear.shoulders]?.wingShape,time,actor.fairyTint),'Wing '+side,['wingRoot'+side,'wingMid'+side,'wingTip'+side,'chest']);
      queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Cape'],behind:root.depth<=p.chest.depth};
    }
    if(model.humanoidTail===true){add(points.tailBase.depth,()=>drawHumanoidTail(c,points),'Tail',['tailBase','tailMid','tailTip','pelvis']);queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:points.tailBase.depth<=p.pelvis.depth};}
  }
  const wear = (slot, anchor, paint, view=d) => {
    const visual =
      model.wearables?.[slot === "hair" ? "hair:" + look?.hair : gear[slot]]?.[
        view
      ];
    return withHeadwearFit(c,anchor,slot==='head'?actor.liveHeadwearFit:null,()=>{
      if (!visual || stockCoffin(gear[slot],visual,view)) return paint();
      c.save();
      c.translate(anchor.x + (visual.x || 0), anchor.y + (visual.y || 0));
      c.rotate(((visual.rotation || 0) * Math.PI) / 180);
      c.scale(visual.scale || 1, visual.scale || 1);
      try {
        if (visual.pixels?.some(Boolean)) {
          const paintPixels=(pen,x,y)=>visual.pixels.forEach((color,i)=>{
            if(!color)return;
            pen.fillStyle=color;
            pen.fillRect(x+i%16,y+Math.floor(i/16),1,1);
          });
          if(slot==='hair'||!drawDetailedWearable(c,visual.pixels,16,Math.ceil(visual.pixels.length/16),-8,-8,pen=>paintPixels(pen,0,0)))paintPixels(c,-8,-8);
        } else {
          c.translate(-anchor.x, -anchor.y);
          paint();
        }
      } finally { c.restore(); }
    });
  };
  if (stowedWeapon)
    add(
      p.chest.depth - 3,
      () => {
        if(stowedWeapon==='cursed_axe'){
          drawCursedAxe(c,{x:p.pelvis.x+6,y:p.pelvis.y+3},{x:p.chest.x-8,y:p.chest.y-8},d);
          return;
        }
        limb(
          c,
          { x: p.chest.x - 7, y: p.chest.y - 8 },
          { x: p.pelvis.x + 8, y: p.pelvis.y + 6 },
          2,
          ITEMS[stowedWeapon]?.artColor || "#a99a70",
        );
        limb(
          c,
          { x: p.chest.x - 10, y: p.chest.y - 4 },
          { x: p.chest.x - 3, y: p.chest.y - 10 },
          2,
          "#d4b76a",
        );
      },
      "Stowed weapon",
    );
  if(itemKind(gear.back)==='quiver'){
    const q=quiverPose(positions,visualDirection??d);
    add(q.depth,()=>{
    const carrier={...actor,inventory:actor.inventory||[]};
    const ammo=Math.min(3,count(carrier,quiverType(carrier)));
    const dx=q.bottom.x-q.top.x,dy=q.bottom.y-q.top.y,length=Math.hypot(dx,dy)||1;
    const nx=-dy/length,ny=dx/length,bansheeQuiver=ITEMS[gear.back].bansheeGear;
    for(let arrow=0;arrow<ammo;arrow++){
      const offset=arrow-1,base={x:q.top.x+nx*offset,y:q.top.y+ny*offset},tip={x:base.x-dx/length*((bansheeQuiver?3:5)+arrow%2),y:base.y-dy/length*((bansheeQuiver?3:5)+arrow%2)};
      limb(c,base,tip,1,bansheeQuiver?'#829da9':'#d9bd81');limb(c,{x:tip.x-nx,y:tip.y-ny},{x:tip.x+nx,y:tip.y+ny},1,bansheeQuiver?'#c2dbe2':'#f2edcc');
    }
    const quiverMaterial=gearPalette(gear.back);
    limb(c,q.top,q.bottom,q.width+2,bansheeQuiver?quiverMaterial.ink:'#30251a');
    limb(c,q.top,q.bottom,q.width,ITEMS[gear.back].artColor||'#96643e');
    limb(c,{x:q.top.x+nx,y:q.top.y+ny},{x:q.bottom.x+nx,y:q.bottom.y+ny},1,bansheeQuiver?quiverMaterial.light:'#c6a779');
    limb(c,{x:q.top.x-nx*2,y:q.top.y-ny*2},{x:q.top.x+nx*2,y:q.top.y+ny*2},2,bansheeQuiver?quiverMaterial.trim:'#ddc18d');
    if(c.__motion)for(const t of [.18,.79]){
      const x=q.top.x+(q.bottom.x-q.top.x)*t,y=q.top.y+(q.bottom.y-q.top.y)*t;
      limb(c,{x:x-nx*2,y:y-ny*2},{x:x+nx*2,y:y+ny*2},1,quiverMaterial.trim);
      pixel(x+nx-1,y+ny-1,1,1,quiverMaterial.light);
    }
    if(bansheeQuiver){const x=(q.top.x+q.bottom.x)/2,y=(q.top.y+q.bottom.y)/2;pixel(x-1,y-1,3,3,quiverMaterial.trim);pixel(x,y,1,1,'#9ae5ed');}
    if(ITEMS[gear.back]?.style==='dunewind'){const x=(q.top.x+q.bottom.x)/2,y=(q.top.y+q.bottom.y)/2;limb(c,{x:x-2,y:y-3},{x:x+2,y:y+5},1,'#e7c177');pixel(x-1,y,3,1,'#f6df9c');}
  },'Quiver',['chest','pelvis']);
    // A back attachment must not become a foreground overlay in saved rig orders.
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Cape'],behind:q.behind};
  }
  // Short lining belongs to the coat. A separate cape always takes priority.
  const coatLining=!gear.cape&&atelierPieces[gear.chest]&&!model.wearables?.[gear.chest]?.[d]?.pixels?.some(Boolean);
  if (gear.cape||coatLining) {
    const top = positions.shoulderL.map((v,i)=>(v+positions.shoulderR[i])/2),
      bottom = positions.pelvis;
    const left = projectPoint([top[0] - 4, top[1] - 3, top[2]], d),
      right = projectPoint([top[0] + 4, top[1] - 3, top[2]], d);
    const capeStyle=gear.cape==='vixen_cowl'?'short':coatLining?'lined':ITEMS[gear.cape]?.style;
    const bansheeCape=ITEMS[gear.cape]?.bansheeGear,royalBoneCape=gear.cape==='skeleton_king_cloak';
    const clothRows=capeRows(
      top,
      bottom,
      actor,
      time,
      capeStyle,
      {left:positions.shoulderL,right:positions.shoulderR},
      // The generic tattered cape is deliberately long; the Banshee cape is
      // fitted armor and should stop above the boots in every pose.
      {direction:visualDirection??d,...(gear.cape==='vixen_cowl'?{length:.5}:coatLining?{length:.8}:capeStyle==='nightcourt'?{length:.94}:bansheeCape?{length:.86}:gear.cape==='alan_leaf_cape'?{length:.72}:gear.cape==='alley_lantern_mantle'?{length:.68}:{})},
    );
    if(gear.cape&&c.__motion)clearSleeves(clothRows,positions,c.__motion); const rows=(bansheeCape?widenBansheeCape(clothRows):clothRows).map(row=>({...row,left:projectPoint(row.left,d),right:projectPoint(row.right,d),segments:row.segments.map(s=>({...s,left:projectPoint(s.left,d),right:projectPoint(s.right,d)}))}));
    if(c.__motion&&(sleeping||actor.reviewFall)){
      // Grounded fabric follows the spine. Preserve the same stitched
      // border and folds as the suspended cape.
      const dx=p.pelvis.x-p.chest.x,dy=p.pelvis.y-p.chest.y;
      const dist=Math.hypot(dx,dy)||1;
      const flat=sleeping?1:Math.min(1,actor.reviewFall.down||0);
      const extra=capeStyle==='nightcourt'?9:capeStyle==='short'?1:5;
      rows.forEach((row,i)=>{
        const t=i/(rows.length-1),w=4.6+t*2;
        const place=(q,u)=>{
          const x=p.chest.x+dx*t+(dx*extra*t+dy*u*w)/dist;
          const y=p.chest.y+dy*t+(dy*extra*t-dx*u*w)/dist+1.8;
          q.x+=(x-q.x)*flat;q.y+=(y-q.y)*flat;
        };
        place(row.left,-1);place(row.right,1);
        row.segments.forEach((s,j)=>{place(s.left,j*2/row.segments.length-1);place(s.right,(j+1)*2/row.segments.length-1)});
      });
    }
    const hem=rows.at(-1).segments;
    add(
      gear.cape==='bone_carver_mantle'?p.pelvis.depth+4:p.chest.depth + (back ? 2 : -2),
      () => {
        wear("cape", p.chest, () => {
          if(gear.cape==='bone_carver_mantle'){drawCarverMantle(c,p,d);return;}
          if(gear.cape==='turkey_costume'){drawTurkeyTail(c,[bottom[0],bottom[1]-4,bottom[2]+3],d,.85);return;}
          const cloth=gearPalette(gear.cape||gear.chest,cosmetics.dye);
          if(coatLining)Object.assign(cloth,{base:cloth.dark,ink:'#19152a',trim:'#d39048',light:cloth.base,
            dark:['#33204e','#123a43','#222a50'][atelierPieces[gear.chest].index]});
          const safariLining=capeStyle==='nightcourt'&&!back?(royalBoneCape?'#34353a':'#841d37'):gear.cape==='safari_cape'&&!back?(ITEMS[gear.cape]?.lining||'#8d252d'):null;
          if(gear.cape==='alan_leaf_cape')Object.assign(cloth,{base:'#3c6134',dark:'#263f29',light:'#8b9c52',ink:'#203420',trim:'#aa9058'});
          if(royalBoneCape)Object.assign(cloth,{base:'#27282e',dark:'#191a20',light:'#46464e',ink:'#111217',trim:'#3b3c43'});
          if(gear.cape==='deaths_shroud')Object.assign(cloth,{base:'#30323b',dark:'#202127',light:'#484a52',ink:'#101114',trim:'#202127'});
          if(capeStyle==='spectral')Object.assign(cloth,SPECTRAL_CLOTH);
          // Stroke the outside of the same projected rows used by the
          // cloth. A centered line over their round ends leaves a fringe.
          const fittedBorder=gear.cape&&c.__motion;
          if(fittedBorder&&!c.__unlined){
            for(const row of rows)for(const segment of row.segments)
              limb(c,segment.left,segment.right,3,cloth.ink);
          }
          for (let n = 0; n < rows.length; n++) {
            const row=rows[n];
            for(const [segmentIndex,segment] of row.segments.entries()){
              limb(c,segment.left,segment.right,2,segment.hem?cloth.trim:n<3&&!back?cloth.light:cloth.base);
              if(safariLining&&n>1){
                const at=u=>({x:segment.left.x+(segment.right.x-segment.left.x)*u,y:segment.left.y+(segment.right.y-segment.left.y)*u});
                const inset=.12*row.segments.length;
                limb(c,at(segmentIndex===0?inset:0),at(segmentIndex===row.segments.length-1?1-inset:1),1.5,safariLining);
              }
            }
          }
          if(!fittedBorder)for(let n=1;n<rows.length;n++)for(const edge of ['left','right'])limb(c,rows[n-1][edge],rows[n][edge],1,cloth.ink);
          if(gear.cape==='alan_leaf_cape'){for(let n=3;n<rows.length-1;n+=3){const row=rows[n],next=rows[n+1];for(const edge of ['left','right']){const end=row[edge],p2=next[edge];limb(c,end,{x:p2.x+(edge==='left'?1:-1),y:p2.y},1,cloth.trim);}if(back)limb(c,{x:(row.left.x+row.right.x)/2,y:(row.left.y+row.right.y)/2},{x:(next.left.x+next.right.x)/2,y:(next.left.y+next.right.y)/2},1,cloth.light);}}
          if(capeStyle!=='tattered'&&capeStyle!=='wilderness'&&capeStyle!=='spectral'){
            if(!fittedBorder)for(const {left:a,right:b} of hem)limb(c,a,b,2,cloth.ink);
            if(capeStyle==='nightcourt'){if(royalBoneCape)drawBoneKingHem(c,hem);else drawNightcourtPoints(c,hem);}
            for(const {left:a,right:b} of hem)limb(c,{x:a.x,y:a.y-1},{x:b.x,y:b.y-1},1,cloth.trim);
          }
          if(coatLining&&back){
            const index=atelierPieces[gear.chest].index;
            const emblem=[
              ['...x...','...x...','..xxx..','xxxoxxx','..xxx..','...x...','...x...','...x...'],
              ['.....xx','...xxox','..xxoxx','.xxoxx.','.xoxx..','.ox....','x......'],
              ['..xx...','.xx....','xx.....','xx...o.','xx.....','.xx...x','..xxxx.']
            ][index];
            emblem.forEach((row,i)=>{
              const {left,right}=rows[9+i];
              for(let j=0;j<row.length;j++)if(row[j]!=='.'){
                const t=.5+(j-3)*.075;
                pixel(left.x+(right.x-left.x)*t,left.y+(right.y-left.y)*t,1,1,
                  row[j]==='o'?'#fff3a9':['#ffc651','#68c967','#9bc7e6'][index]);
              }
            });
          }
          if(gear.cape==='safari_cape'&&back){
            // Broad folds follow the moving cloth rows, opening toward the hem.
            for(let n=4;n<Math.min(22,rows.length-2);n++){
              const row=rows[n],at=t=>({x:row.left.x+(row.right.x-row.left.x)*t,y:row.left.y+(row.right.y-row.left.y)*t});
              const taper=(n-4)/18;
              limb(c,at(.22-taper*.04),at(.29+taper*.015),1,cloth.light);
              limb(c,at(.70),at(.75+taper*.04),1,cloth.dark);
            }
          }
          if(capeStyle==='nightcourt'){
            for(const t of [.18,.52,.81]){
              const at=row=>({x:row.left.x+(row.right.x-row.left.x)*t,y:row.left.y+(row.right.y-row.left.y)*t});
              limb(c,at(rows[5]),at(rows[21]),1,back?cloth.dark:royalBoneCape?'#202128':'#58152d');
            }
          }
          for(let n=4;n<Math.min(19,rows.length);n++){
            if((capeStyle==='tattered'||capeStyle==='wilderness'||capeStyle==='spectral')&&n>15)continue;
            const along=(row,t)=>({x:row.left.x+(row.right.x-row.left.x)*t,y:row.left.y+(row.right.y-row.left.y)*t});
            limb(c,along(rows[n],.32),along(rows[n+1],.32),1,cloth.dark);
          }
        });
      },
      "Cape",
    );
    if(gear.cape&&c.__motion)Object.assign(queue.at(-1),{fittedCape:true,highCollar});
    if(gear.cape&&(c.__motion||gear.cape==='alan_leaf_cape'||capeStyle==='nightcourt'))queue.at(-1).attachmentOrder={
      anchors:!back?['Body and pelvis','Arm L','Arm R','Upper arm L','Upper arm R','Forearm L','Forearm R','Leg L','Leg R']:['Body and pelvis'],behind:!back};
  }
  for (const side of ["L", "R"]) {
    const hip = p["hip" + side],
      knee = p["knee" + side],
      foot = p["foot" + side];
    const shoulder = p["shoulder" + side],
      elbow = p["elbow" + side],
      hand = p["hand" + side];
    // Existing painted whole arms and authored whole-arm orders retain their
    // original layer contract. Automatic art can put each segment around the
    // torso independently, without a swinging wrist reordering the sleeve.
    const armId='Arm '+side,upperId='Upper arm '+side,order=model.renderOrder?.[d]||[];
    const splitArm=human&&!boneArms&&humanoidArtAvailable(c)&&!c.__legacyHumanoid&&
      !model.boneSprites?.[armId]?.[d]&&(!order.includes(armId)||order.includes(upperId));
    const lowerId=splitArm?'Forearm '+side:armId;
    const paintShoulder=()=>{
      if(gear.shoulders)wear('shoulders',shoulder,()=>gear.shoulders==='armored_archer_pauldrons'?drawArmoredArcherPauldron(c,shoulder,d,side):fittedGear(c,gear.shoulders,shoulder,d,side,cosmetics.dye));
      else if(atelierPieces[gear.chest]&&!model.wearables?.[gear.chest]?.[d]){
        atelierSleeve(c,gear.chest,shoulder,elbow,d,side,cosmetics.dye);
      }
    };
    add(
      legDepthBySide[side],
      () => {
        const color = gear.pants
            ? ITEMS[gear.pants]?.artColor || "#819a9b"
            : pal.legs,
          shade = gear.pants ? gearPalette(gear.pants,cosmetics.dye).dark : pal.legShade;
        if(model.robot){const toe=project([positions["foot"+side][0],positions["foot"+side][1]+2,positions["foot"+side][2]-.5],d);drawScrapLeg(c,hip,knee,foot,toe,actor.hp!==0);return;}
        if(carolMarley||ITEMS[gear.pants]?.spectralLegs)return;
        if(!fullRobe)wear("pants", hip, () => {
          if(boneLegs||nativeSkeleton&&!gear.pants)return drawSkeletonLimb(c,p,side,boneLegs?BONE_PALETTE:pal,true);
          if(baseArt&&!gear.pants)return paintLeg(c,p,side,baseMaterials);
          if(native)return drawNativeLeg(c,positions,side,visualDirection??d,color,project);
          if(human&&detailedChain(c,[hip,knee,foot],[6,4.65,3.9],color,materialIndex(gear.pants),'leg'))return;
          if (human) {
            limb(c, hip, knee, sculpted?6:4.8, ink);
            limb(c, knee, foot, 5.5, ink);
          }
          limb(c, hip, knee, model.skeleton ? 2 : sculpted?4.8:4, shade);
          limb(c, knee, foot, model.skeleton ? 2 : sculpted?4:3.5, color);
          if (human) {
            limb(c, {x:hip.x-1,y:hip.y+1}, {x:knee.x-1,y:knee.y}, 1, color);
            pixel(knee.x-1,knee.y,2,1,shade);
            limb(c,{x:knee.x+1,y:knee.y+2},{x:foot.x+1,y:foot.y-3},1,shade);
            const fabric=gearPalette(gear.pants,cosmetics.dye||color);
            limb(c,{x:hip.x-1,y:hip.y+2},{x:knee.x-1,y:knee.y-1},1,fabric.light);
            pixel(knee.x-1,knee.y+1,2,1,fabric.base);
          }
        });
        if(!fullRobe&&atelierPieces[gear.pants]&&!model.wearables?.[gear.pants]?.[d]?.pixels?.some(Boolean)){
          atelierThigh(c,gear.pants,hip,knee,d,side,cosmetics.dye);
        }
        const toe = project(
          [
            positions["foot" + side][0],
            positions["foot" + side][1] + 2,
            positions["foot" + side][2] - 0.5,
          ],
          d,
        );
        const footGear=ITEMS[gear.feet]?.singleBoot&&side==='L'?null:gear.feet;
        if(footGear==='banshee_boots'&&!model.wearables?.[footGear]?.[d]?.pixels?.some(Boolean)){wear('feet',foot,()=>bansheeBoot(c,foot,knee,toe,visualDirection??d,gearPalette(footGear,cosmetics.dye)));return;}
        const bootRoll=playerGaitBootRoll(actor,time,model,visualDirection??d,'foot'+side);
        const bootKnee=bootRoll!==null?{x:foot.x,y:foot.y-1}:
          turnaround&&!footGear&&playerAction(actor)==='idle'?{x:foot.x,y:knee.y}:knee;
        const sole=()=>{
          if(!model.explorerTurnaround||!c.scale||d===2||d===6||boneLegs||model.wearables?.[gear.feet]?.[d]||
            (footGear&&itemKind(footGear)!=='boots')||!['walk','run','jump_takeoff','jump_air','jump_fall'].includes(propAction))return;
          // A lifted heel exposes the underside from behind. From the front
          // the raised toe must lead the shin. A planted foot keeps its art.
          const ankle=positions['foot'+side],shin=positions['knee'+side];
          const lift=ankle[2]-model.joints['foot'+side].position[2];
          const pitch=(ankle[1]-shin[1])*(back?-1:1);
          if(lift<.7||pitch<1.2)return;
          const amount=Math.min(1,lift/3,pitch/4)*(d%2?.7:1);
          const x=foot.x+(toe.x-foot.x)*.45,y=foot.y+(footGear?2.7:3.1+(baseMaterials?.bootAnchorOffset||0));
          paintExplorerPart(c,'bootSole',{k:c.__unlined?'#43302b':'#251d20',s:'#43302b',b:'#76523b',l:'#aa7950'},
            {x,y:y-1-amount*2},{x,y},footGear?5:3.7);
        };
        withBootPose(c,foot,bootKnee,()=>rotateJoint('foot'+side,foot,()=>{
        if(baseArt&&!footGear){
          paintBoot(c,foot,toe,legDepthBySide[side]>=legDepthBySide[side==='L'?'R':'L']-(baseMaterials?.tailored?.08:.6),baseMaterials);
          sole();return;
        }
        if (!footGear) {
        if (human) limb(c, foot, toe, 5.5, ink);
        limb(
          c,
          foot,
          toe,
          3.5,
          look?.shoes || color,
        );
        if (human) {
          pixel(toe.x - 1, toe.y - 1, 2, 1, "#b39874");
          pixel(toe.x - 2, toe.y + 1, 4, 1, "#302b2b");
        }
        if(native&&!boneLegs&&!ITEMS[gear.pants]?.spectralLegs){
          // Carry the trouser cuff into the shoe's own ankle frame. In diagonal
          // views the wide shoe outline otherwise cuts a dark gap below the shin.
          pixel(foot.x-1.5,foot.y-3,3,2,color);
        }
        }
        if (footGear)
          // The boot already includes its toe extension. Its shaft and rotation
          // must share the ankle anchor rather than applying that offset twice.
          wear("feet", foot, () => {
            if(footGear==='skeleton_feet'){limb(c,foot,toe,2,BONE_PALETTE.headShade);pixel(toe.x-1,toe.y-1,3,1,BONE_PALETTE.head);}
            else fittedGear(c,footGear,foot,d,side,cosmetics.dye);
          });
        sole();
        },bootRoll),!!model.wearables?.[gear.feet]?.[d]?.pixels?.some(Boolean));
      },
      "Leg " + side,
      ["pelvis","hip"+side,"knee"+side,"foot"+side,"toe"+side],
    );
    const upperBias=back?-.35:.15;
    const forearmBias=back?-.45:.75;
    const captainHook=side==='L'&&gear.hand2==='pirate_hand_hook';
    const reedwatchSleeve=ITEMS[gear.chest]?.reedwatchBodice&&ITEMS[gear.chest]?.style!=='plate';
    const wardrobeSleeve=!!ITEMS[gear.chest]?.wardrobeJacket;
    const longSleeve=gear.chest==='pirate_captain_coat'||reedwatchSleeve||gear.chest==='moonsteel_plate'||wardrobeSleeve;
    const cuffColor=wardrobeSleeve?ITEMS[gear.chest].trimColor:reedwatchSleeve?gearPalette(gear.chest,cosmetics.dye).dark:undefined;
    const spectralArm=!!ITEMS[gear.chest]?.spectralRobe,spectralCloth=actor.forestDarkSpirit?DARK_CLOTH:SPECTRAL_CLOTH;
    const armColor=spectralArm?spectralCloth.base:gear.chest?ITEMS[gear.chest]?.artColor||'#6c8580':pal.arms;
    const fittedArms=native&&splitArm&&!nativeSkeleton;
    const forearmDepth=fittedArms
      ? p.chest.depth+(elbow.depth+hand.depth)/2-torsoDepthAt((positions['elbow'+side][2]+positions['hand'+side][2])/2)
      : (splitArm?(elbow.depth+hand.depth)/2:(shoulder.depth+elbow.depth+hand.depth)/3)+forearmBias;
    const sleeveDepth=baseMaterials?.tailored
      ? p.chest.depth+.62*(shoulder.depth-(p.shoulderL.depth+p.shoulderR.depth)/2)
        +.38*(elbow.depth-torsoDepthAt(positions['elbow'+side][2]))-(d%4===0?1.45:.45)
      : shoulder.depth+(fittedArms?0:upperBias);
    if(splitArm)add(sleeveDepth,()=>{
      if(model.type==='zombie'&&actor.missingArm===side){ellipse(c,shoulder.x,shoulder.y,2.5,2.5,pal.headShade);pixel(shoulder.x-1,shoulder.y-1,2,2,pal.head);return;}
      if(defaultCoat)paintArm(c,p,side,pal.head,'upper',baseMaterials);
      else if(native)drawNativeArm(c,positions,side,visualDirection??d,armColor,pal.head,'upper',longSleeve,false,undefined,project);
      else detailedArm(c,shoulder,elbow,hand,armColor,pal.head,gear.chest,'upper');
      paintShoulder();
    },upperId,['shoulder'+side,'elbow'+side]);
    add(
      forearmDepth,
      () => {
        if(model.robot){drawScrapArm(c,shoulder,elbow,hand,actor.hp!==0);return;}
        if(model.type==='zombie'&&actor.missingArm===side){if(!splitArm){ellipse(c,shoulder.x,shoulder.y,2.5,2.5,pal.headShade);pixel(shoulder.x-1,shoulder.y-1,2,2,pal.head);}return;}
        const handColor=spectralArm?spectralCloth.dark:pal.headShade;
        const armPart=splitArm?'lower':'all';
        let hdArm;
        if(boneArms||nativeSkeleton&&!gear.chest)hdArm=drawSkeletonLimb(c,p,side,boneArms?BONE_PALETTE:pal);
        else if(defaultCoat&&!captainHook){paintArm(c,p,side,pal.head,armPart,baseMaterials);hdArm=true;}
        else if(native)hdArm=drawNativeArm(c,positions,side,visualDirection??d,armColor,pal.head,armPart,longSleeve,captainHook,cuffColor,project);
        else if(human)hdArm=detailedArm(c,shoulder,elbow,hand,armColor,pal.head,gear.chest,armPart);
        if(hdArm&&gear.chest==='hogwarts_student_robes'){const cuff={x:elbow.x+(hand.x-elbow.x)*.78,y:elbow.y+(hand.y-elbow.y)*.78};limb(c,elbow,cuff,5,'#272730');limb(c,elbow,cuff,3.5,'#383641');}
        if(!hdArm){
        if (human) {
          limb(c, shoulder, elbow, sculpted?5.5:4.5, ink);
          limb(c, elbow, hand, sculpted?4.5:3.5, ink);
        }
        limb(
          c,
          shoulder,
          elbow,
          model.skeleton ? 2 : sculpted?4.5:3.5,
          spectralArm?spectralCloth.dark:gear.chest ? ITEMS[gear.chest]?.artColor || "#6c8580" : pal.armShade,
        );
        limb(
          c,
          elbow,
          hand,
          model.skeleton ? 2 : sculpted?3.5:2.5,
          // Gloves belong to the hand anchor; they must not recolor the
          // entire forearm or turn the character into a pair of mitts.
          human ? handColor : pal.arms,
        );
        ellipse(
          c,
          hand.x,
          hand.y,
          human ? 2.2 : 1.6,
          human ? 2 : 1.5,
          handColor,
        );
        if (human && !gear.gloves) {
          ellipse(c, hand.x, hand.y, sculpted?2.7:2.4, sculpted?2.5:2.3, ink);
          ellipse(c, hand.x, hand.y - 0.5, sculpted?2:1.8, sculpted?1.9:1.7, pal.head);
          pixel(hand.x-1,hand.y-1,1,1,spectralArm?spectralCloth.light:skinPalette(pal.head).light);
        }
        if (human) {
          const sleeve=gearPalette(gear.chest,cosmetics.dye||(gear.chest?ITEMS[gear.chest]?.artColor:pal.arms));
          limb(c,{x:shoulder.x-1,y:shoulder.y},{x:elbow.x-1,y:elbow.y-2},1,sleeve.light);
          limb(c,{x:elbow.x-.5,y:elbow.y+1},{x:hand.x-.5,y:hand.y-2},1,spectralArm?spectralCloth.base:skinPalette(pal.head).base);
          pixel(elbow.x-1,elbow.y,2,1,sleeve.dark);
        }
        if (human && !gear.chest) {
          limb(c,{x:elbow.x-.8,y:elbow.y-1},{x:elbow.x+.8,y:elbow.y-1},c.__humanoidDetail?.75:2,"#d2c6a7");
        }
        }
        reaperSleeve(c,gear.chest,elbow,hand);
        if(model.type==='zombie')drawZombieClaws(c,hand,d,actor,elbow);
        if (gear.gloves&&!boneArms&&!captainHook)
          withBootPose(c,hand,elbow,()=>wear("gloves", hand, () => {
            if(gear.gloves==='bone_carver_claws')drawCarverClaws(c,hand,side,time);
            else if(ITEMS[gear.gloves]?.spectralHands)drawGhostGloves(c,hand,d,side,!!actor.forestDarkSpirit);
            else if(ITEMS[gear.gloves]?.spectralClaws)drawGhostClaws(c,hand,elbow,d,side);
            else if(!reaperGlove(c,gear.gloves,hand))fittedGear(c,gear.gloves,hand,d,side,cosmetics.dye);
          }),!!model.wearables?.[gear.gloves]?.[d]?.pixels?.some(Boolean));
        if(!splitArm)paintShoulder();
        if(!gear.shoulders&&sculpted&&!gear.chest&&!hdArm){
          ellipse(c,shoulder.x,shoulder.y,2.7,1.8,ink);
          ellipse(c,shoulder.x,shoulder.y-.3,2,1.2,'#8c704b');
          pixel(shoulder.x-1,shoulder.y-1,2,1,'#c6a16a');
        }
      },
      lowerId,
      splitArm?['elbow'+side,'hand'+side]:undefined,
    );
    if(splitArm&&!fittedArms&&(d===0||(d===1||d===7)&&shoulder.depth>p.chest.depth))
      queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:false};
    if(shoulderBroom&&side===broomSide){
      const point=(forward,height)=>shoulderBroomPoint(hand,side,projectPoint,visualDirection??d,forward,height);
      add(point(-13).depth,()=>drawShoulderBroom(c,shoulderBroom.type,point,true,shoulderBroom.palette),'Shoulder broom brush',['hand'+side]);
      if(point(-13).depth<hand.depth)queue.at(-1).attachmentOrder={anchors:[lowerId],behind:true};
      add(point(6).depth,()=>drawShoulderBroom(c,shoulderBroom.type,point,false,shoulderBroom.palette),'Shoulder broom handle',['hand'+side]);
      queue.at(-1).attachmentOrder={anchors:[lowerId],behind:true};
    }
    const heldId=gear[side==='R'?'hand1':'hand2'];
    const heldKind=itemKind(heldId);
    const shieldPlane=heldKind==='shield'&&model.gameplayScale?
      shieldFacing(d,side,actor.blocking,hand,elbow):null;
    add(hand.depth + .6, () => {
        if(model.type==='zombie'&&actor.missingArm===side)return;
        const weaponId = gear[side === "R" ? "hand1" : "hand2"],
          weapon = ITEMS[weaponId]?.albumTool==='blade'?'sword':itemKind(weaponId),
          weaponColor = ITEMS[weaponId]?.artColor;
        if(ITEMS[weaponId]?.albumTool&&ITEMS[weaponId].albumTool!=='blade'){
          albumProp(c,hand,d,ITEMS[weaponId].albumTool,time);
          pixel(hand.x-1,hand.y-1,3,2,pal.head);
          return;
        }
        if(weaponId==='shovel'){
          const phase=actor.attack>0?1-actor.attack/.68:0;
          const plunge=Math.sin(Math.PI*Math.min(1,phase*.92))**4;
          const delta=projectPoint([2,6+6*plunge,11-22*plunge],d);
          const tip={x:hand.x+delta.x,y:hand.y+delta.y};
          limb(c,hand,tip,3,'#382e24');limb(c,hand,tip,1,'#c98f54');
          c.save();c.translate(tip.x,tip.y);c.rotate(Math.atan2(-delta.x,delta.y));
          c.fillStyle='#263139';c.fillRect(-4,-1,8,6);c.fillRect(-2,5,4,1);
          c.fillStyle='#829699';c.fillRect(-3,0,6,4);c.fillStyle='#ccddd8';c.fillRect(-3,0,2,4);c.restore();
          pixel(hand.x-1,hand.y-1,3,2,pal.head);return;
        }
        if(weaponId==='diagon_ice_cream'||ITEMS[weaponId]?.iceCream){
          drawItem(c,weaponId,hand.x,hand.y-5,17);
          pixel(hand.x-1,hand.y-1,3,2,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).base:pal.head);
          return;
        }
        rotateJoint('hand'+side,hand,()=>wear(side === "R" ? "hand1" : "hand2", hand, () => {
          if(weaponId==='whale_fishing_pole'){
            if(actor.waterFishing)return;
            const v=projectPoint([side==='R'?5:-5,10,16],visualDirection??d);
            const tip={x:hand.x+v.x,y:hand.y+v.y};
            limb(c,hand,tip,3,'#48362b');limb(c,hand,tip,1,'#c5a16a');
            pixel(hand.x-2,hand.y+1,4,3,'#80613d');
            pixel(hand.x+1,hand.y+1,2,2,'#d3b477');
            return;
          }
          if(ITEMS[weaponId]?.quidditchCup){
            drawItem(c,weaponId,hand.x+(side==='R'?2:-2),hand.y-8,16);
            pixel(hand.x-1,hand.y-1,3,2,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).base:pal.head);
            return;
          }
          if(actor.tavernPatron&&side==='R')drawPatronService(c,actor,hand,time);
          if(captainHook)drawPirateHook(c,hand,elbow,d);
          if(weaponId==='glaive'){drawHeldGlaive(c,hand,d);return;}
          if (weapon === "lantern" || weapon === "torch") {
            const swing=weapon==='torch'&&SWING_ACTIONS.includes(equipmentPose.action);
            const t=equipmentPose.frame/(model.clips[equipmentPose.action]?.length-1||1);
            const v=swing?projectPoint(combatWeaponVector(equipmentPose.action,t,'sword',side),d):{x:0,y:-11};
            const tip={x:hand.x+v.x,y:hand.y+v.y};
            if(swing){limb(c,hand,tip,3,'#452e20');limb(c,hand,tip,1,'#c08c53');pixel(tip.x-2,tip.y-2,5,5,'#9d4c27');}
            else if(submergedEquipment(actor)&&weapon==='torch'){
              limb(c,hand,tip,3,'#452e20');limb(c,hand,tip,1,'#a98453');pixel(tip.x-2,tip.y-2,5,5,'#65523c');pixel(tip.x-1,tip.y-2,3,1,'#3f382e');
            }else if(submergedEquipment(actor)&&['lantern','dreamember_lantern'].includes(weaponId)){
              pixel(hand.x-4,hand.y+1,8,11,'#342b26');pixel(hand.x-3,hand.y+3,6,7,'#756847');pixel(hand.x-2,hand.y+4,4,5,'#333b3a');pixel(hand.x-4,hand.y+9,8,2,'#a58c54');
            }else {
              const itemY=hand.y+(weapon==='lantern'?5:-7),itemSize=15;
              drawItem(c,weaponId,hand.x,itemY,itemSize);
              // Center of the bright wick in the 24px icon; rotation and
              // scale are the same transforms used by the painted item.
              if(weaponId==='dreamember_lantern')actor.collectDreamemberEmitter?.(
                Math.round(hand.x-itemSize/2)+12.5*itemSize/24,
                Math.round(itemY-itemSize/2)+14.5*itemSize/24,side);
            }
            if(weapon === "torch"&&!submergedEquipment(actor)){
              const seed=side==="L"?2:4;
              if(actor.collectHeldTorch){
                const itemLayer=torchLayerOrder.indexOf('Held item '+side);
                const coverLayer=Math.max(torchLayerOrder.indexOf('Body and pelvis'),
                  torchLayerOrder.indexOf('Head shape'),torchLayerOrder.indexOf('Head and headwear'));
                actor.collectHeldTorch(tip.x,tip.y,seed,itemLayer<coverLayer);
              }else drawTorchFlame(c,tip.x,tip.y,time,seed);
            }
          }
          if(weapon==='critter_net'){
            const action=equipmentPose.action,t=equipmentPose.frame/(model.clips[action]?.length-1||1);
            const swing=SWING_ACTIONS.includes(action),v=projectPoint(swing?combatWeaponVector(action,t,'sword',side):[side==='R'?2:-2,1,13],d);
            const tip={x:hand.x+v.x,y:hand.y+v.y},profile=d===2||d===6;
            limb(c,hand,tip,3,'#48382b');limb(c,hand,tip,1,'#b79861');
            const half=profile?2:5,top=tip.y-5;
            for(let y=0;y<=9;y++){
              const w=y===0||y===9?Math.max(1,half-2):half;
              for(let x=-w;x<=w;x++)if(y===0||y===9||Math.abs(x)===w||(x+w)%3===0||y===4){
                pixel(tip.x+x,top+y,1,1,y===0||y===9||Math.abs(x)===w?'#d4d6b7':'#719e91');
              }
            }
            pixel(hand.x-1,hand.y-1,3,2,pal.head);
          }
          if(weapon==='boomerang'){
            const mat=gearPalette(weaponId),profile=d===2||d===6,sign=side==='L'?-1:1;
            const a={x:hand.x-sign*(profile?1:5),y:hand.y-5},b={x:hand.x+sign*(profile?1:6),y:hand.y-4};
            if (!drawTrialBoomerang(c,weaponId,hand,a,b)) {
              limb(c,a,hand,4,mat.ink);limb(c,hand,b,4,mat.ink);
              limb(c,a,hand,2,mat.base);limb(c,hand,b,2,mat.base);
            }
            pixel(hand.x-1,hand.y,2,2,pal.head);
          }
          if (weapon === "rifle") {
            const length = Math.hypot(actor.faceX, actor.faceY) || 1;
            const aim = carry&&d===0?{x:.48,y:-1.3}:{ x: (actor.faceX ?? 0) / length, y: (actor.faceY ?? 1) / length };
            const hunterAimed=actor.sprite==='safari_hunter'&&['hunter_kneel_aim','hunter_shoot'].includes(equipmentPose.action);
            const aimed=sculpted&&(['draw','ranged'].includes(equipmentPose.action)||hunterAimed);
            const safariReady=actor.sprite==='safari_hunter'&&['hunter_rifle_idle','hunter_rifle_walk'].includes(equipmentPose.action);
            const across={x:p.handL.x-hand.x,y:p.handL.y-hand.y};
            if(safariReady&&Math.abs(across.x)<4){across.x=(d<4?-1:1)*12;across.y=0;}
            const butt = aimed?{x:p.shoulderR.x,y:p.shoulderR.y+1}:safariReady?{x:hand.x-across.x*.45,y:hand.y-across.y*.45+1}:{ x: hand.x - aim.x * 6, y: hand.y - aim.y * 3 };
            const muzzle = hunterAimed?{x:p.handL.x+(p.handL.x-hand.x)*1.5,y:p.handL.y+(p.handL.y-hand.y)*1.5}:aimed?{x:p.handL.x+(p.handL.x-hand.x)*1.5,y:p.handL.y+(p.handL.y-hand.y)*1.5}:safariReady?{x:p.handL.x+across.x,y:p.handL.y+across.y-1}:{ x: hand.x + aim.x * 21, y: hand.y + aim.y * 11 - 2 };
            if (!drawRefinedRifle(c,weaponId,{hand,butt,muzzle})) {
              limb(c,butt,hand,6,ink);limb(c,hand,muzzle,4,ink);
              limb(c, butt, hand, 4, "#916642");
              limb(c, hand, muzzle, 2.5, "#39434b");
              limb(c, { x: hand.x, y: hand.y - 1 }, { x: muzzle.x, y: muzzle.y - 1 }, 1, "#c6d0c7");
              pixel(hand.x-1,hand.y+1,3,2,"#302b2b");
              pixel(butt.x,butt.y-1,2,1,"#bc9765");
            }
          }
          if (weapon === "sword" || weapon === "dagger") {
            const style=ITEMS[weaponId]?.style;
            if(weaponId==='brinebell_shears'){
              for(const dx of [-3,2]){pixel(hand.x+dx,hand.y-1,3,4,'#657b79');pixel(hand.x+dx+1,hand.y,1,2,'#c3c8ab');}
              limb(c,{x:hand.x,y:hand.y-1},{x:hand.x-4,y:hand.y-10},1,'#b7c6b9');
              limb(c,{x:hand.x+2,y:hand.y-1},{x:hand.x+6,y:hand.y-10},1,'#e0e4ca');
            }else if(style==='whip'){
              const action=equipmentPose.action,t=equipmentPose.frame/(model.clips[action]?.length-1||1);
              drawWhip(c,hand,action,t,side,d,projectPoint,weaponColor,weaponId,time);
            } else {
            const attack =
              actor.attack > 0 || ['slash','long_axe_swing'].includes(actor.animationAction);
            let tip = {
              x: hand.x + (attack ? -Math.sin(d*Math.PI/4)*(style==='long_axe'?16:12) : -Math.sin(d*Math.PI/4)*5+Math.cos(d*Math.PI/4)*(side==='R'?3:-3)),
              y: hand.y - (style==='long_axe'?22:weapon === "sword" ? 14 : 8) + (attack ? Math.cos(d*Math.PI/4)*5 : 0),
            };
            if(native&&['idle','walk','run'].includes(equipmentPose.action)&&!model.wearables?.[weaponId]?.[d]){
              const sign=side==='R'?1:-1;
              const rest=style==='dueling_blade'?[sign*9,6,-9]:carry?
                (weapon==='dagger'?[sign*5,3,8]:[sign*7,5,15]):[sign*3,weapon==='sword'?13:7,weaponId==='fancy_rapier'?11:weapon==='sword'?6:3];
              const v=projectPoint(rest,visualDirection??d);
              tip={x:hand.x+v.x,y:hand.y+v.y};
            }
            if(style==='long_axe'&&attack){
              const t=equipmentPose.frame/(model.clips[equipmentPose.action]?.length-1||1),angle=-.6+Math.sin(t*Math.PI)*1.25;
              tip={x:hand.x+Math.sin(angle)*22*Math.cos(d*Math.PI/4),y:hand.y-Math.cos(angle)*22};
            }
            if(sculpted){
              const action=equipmentPose.action,swing=['slash','swipe_one','swipe_two','swipe_big','sword_combo'].includes(action);
              if(swing){
                const f=equipmentPose.frame/(model.clips[action].length-1);
                const phase=action==='sword_combo'?(f<=.5?f*2:(f-.5)*2):f,reverse=action==='swipe_two'||action==='sword_combo'&&f>.5;
                const angle=(phase<.25?-.7:phase<.65?-.7+(phase-.25)/.4*2.5:1.8-(phase-.65)/.35*1.6)*(reverse?-1:1);
                const reach=weapon==='sword'?15:9;
                tip={x:hand.x+Math.sin(angle)*reach*Math.cos(d*Math.PI/4),y:hand.y-Math.cos(angle)*reach};
                if(model.combatRevision===4){
                  const otherKind=itemKind(gear[side==='R'?'hand2':'hand1']),dual=['sword','dagger'].includes(otherKind),active=!dual||(combatPhase(action,f).reverse?side==='L':side==='R');
                  const v=projectPoint(combatWeaponVector(active?action:'slash',active?f:0,weapon,side),d);
                  tip={x:hand.x+v.x,y:hand.y+v.y};
                }
              }
            }
            if(native&&model.nativeSwordRevision===1&&swordLoadout(actor)&&weapon==='sword'&&(side==='R'?(itemKind(gear.hand2)!=='sword'||equipmentPose.action!=='swipe_two'):(itemKind(gear.hand1)!=='sword'||equipmentPose.action==='swipe_two'))&&SWING_ACTIONS.includes(equipmentPose.action)&&!model.wearables?.[weaponId]?.[d]){
              const action=equipmentPose.action,t=equipmentPose.frame/(model.clips[action].length-1),stock=combatWeaponVector(action,swordBladeTime(t,action),weapon,side),charged=Number.isFinite(actor.swordReleasePower??actor.swordPolish?.power??actor.swordDash?.power),v=charged?swordChargeBladeVector(actor,side,visualDirection??d,{progress:t,stock}):projectPoint(stock,visualDirection??d);
              tip={x:hand.x+v.x,y:hand.y+v.y};
              const energySwing=!!ITEMS[weaponId]?.energyBlade,trailEnd=energySwing ? .84 : .61;
              if(t>=.24&&t<trailEnd){
                const points=[];
                const sampleTime=Math.min(t,.61);
                for(let i=0;i<5;i++){
                  const f=Math.max(.23,sampleTime-.13+i*.13/4);
                  const pose=playerRenderPose({...actor,animationAction:action,playerFrame:f*(model.clips[action].length-1),locomotionTransition:null},time,model);
                  const [x,y,z]=pose['hand'+side];
                  const h=projectPoint([x*buildWidth,y,z],visualDirection??d);
                  const stock=combatWeaponVector(action,swordBladeTime(f,action),weapon,side);
                  const v=charged?swordChargeBladeVector(actor,side,visualDirection??d,{progress:f,stock}):projectPoint(stock,visualDirection??d);
                  points.push({hand:h,tip:{x:h.x+v.x,y:h.y+v.y}});
                }
                c.save();c.globalAlpha*=Math.min(1,(trailEnd-t)/(energySwing ? .27 : .12));
                if(ITEMS[weaponId]?.energyBlade){
                  if(actor.energyBladeActive!==false&&!submergedEquipment(actor))drawEnergySwing(c,points,ITEMS[weaponId].bladeColor);
                }else paintSwordRibbon(c,points,action==='swipe_big',actor.swordReleasePower);
                c.restore();
              }
            }
            if(weapon==='sword'&&swordCharging(actor)&&!model.wearables?.[weaponId]?.[d]){
              const v=swordChargeBladeVector(actor,side,visualDirection??d,{charging:true});tip={x:hand.x+v.x,y:hand.y+v.y};
            }
            if(surfaceArmedSwim(actor)&&!attack){
              const direction=visualDirection??d,sign=side==='R'?1:-1;
              const v=projectPoint([sign*3,1,style==='long_axe'?22:weapon==='dagger'?9:15],direction);
              tip={x:hand.x+v.x,y:hand.y+v.y};
            }
            const material=gearPalette(weaponId);
            if(equippedSword(c,weaponId,hand,tip,side,actor.energyBladeActive!==false&&!submergedEquipment(actor))){
              if(swordCharging(actor))paintSwordChargeSpark(c,hand,tip,actor.charge,time);
            }else if(drawOlthoiSword(c,weaponId,hand,tip)){
              // Chitin blade shares the native animated hand and combat tip.
            }else if(weaponId==='cursed_axe'){
              if(!attack&&['idle','walk','run'].includes(equipmentPose.action)){
                tip=cursedAxeRest(hand,d,side);
              }
              drawCursedAxe(c,hand,tip,d);
            }else if(weaponId==='stick'){
              drawTrialMeleeBlade(c,weaponId,hand,tip);
            }else if(weaponId==='alan_jungle_knife'){
              const curve={x:tip.x+3,y:tip.y-2},hook={x:curve.x+2,y:curve.y+2};
              limb(c,hand,tip,4,'#263a28');limb(c,hand,tip,2,'#d8d5ad');
              limb(c,{x:hand.x+(tip.x-hand.x)*.6,y:hand.y+(tip.y-hand.y)*.6},curve,3,'#344638');
              limb(c,{x:hand.x+(tip.x-hand.x)*.6,y:hand.y+(tip.y-hand.y)*.6},curve,2,'#e7e8c7');
              limb(c,curve,hook,1,'#c2d3ac');
              limb(c,hand,{x:hand.x+2,y:hand.y+4},3,'#543824');limb(c,hand,{x:hand.x+1,y:hand.y+4},1,'#d9bea0');
              c.fillStyle='#a88757';c.fillRect(Math.round(hand.x)-1,Math.round(hand.y)-2,3,1);
            }else if(style==='long_axe'){
              const grip=p.handL,actual=actor.kind==='skeleton'&&weaponId==='skeleton_long_axe';
              // The lower hand and upper hand define the native haft axis.
              const vx=actual?hand.x-grip.x:tip.x-hand.x,vy=actual?hand.y-grip.y:tip.y-hand.y,mag=Math.hypot(vx,vy),fallback=Math.hypot(tip.x-hand.x,tip.y-hand.y)||1,ux=mag>.5?vx/mag:(tip.x-hand.x)/fallback,uy=mag>.5?vy/mag:(tip.y-hand.y)/fallback;
              if(actual){
               const butt={x:grip.x-ux*5,y:grip.y-uy*5};tip={x:hand.x+ux*17,y:hand.y+uy*17};
               limb(c,butt,tip,3,'#342a29');limb(c,butt,tip,1.5,'#947148');
               const C={x:tip.x-ux*2,y:tip.y-uy*2},P=(u,n)=>({x:C.x+ux*u-uy*n,y:C.y+uy*u+ux*n});
               // Asymmetric bearded blade, small rear poll and steel edge.
               const blade=[P(-2,-2),P(3,-2),P(4,4),P(2,8),P(-4,8),P(-6,5),P(-4,2)];
               skeletonGearPolygon(c,blade,'#293036');
               limb(c,P(-3,2),P(2,5.5),4,'#829397');limb(c,P(-4,6.5),P(2,6.5),1,'#e5e8d8');limb(c,P(1,-3),P(1,-.5),3,'#657078');
               pixel(grip.x-1,grip.y-1,3,2,pal.head);pixel(hand.x-1,hand.y-1,3,2,pal.head);
              }else{
               const cx=tip.x-ux*2,cy=tip.y-uy*2,left={x:cx-uy*5,y:cy+ux*5},right={x:cx+uy*5,y:cy-ux*5};
               limb(c,hand,tip,4,'#342a29');limb(c,hand,tip,2,'#795b3d');limb(c,{x:hand.x-1,y:hand.y},{x:tip.x-1,y:tip.y},1,'#b08b57');
               limb(c,left,right,7,'#292b30');limb(c,left,right,5,'#89969a');limb(c,left,right,2,'#d4d9d0');limb(c,right,{x:right.x-uy*3,y:right.y+ux*3},3,'#555f68');
              }
            }else if(!keeperBlade(c,weaponId,hand,tip)){
            if (!drawTrialMeleeBlade(c,weaponId,hand,tip)) {
              const bladeWidth=ITEMS[weaponId]?.truthSword?5:style==='broad'?4:2;
              const bladeLength=Math.hypot(tip.x-hand.x,tip.y-hand.y)||1;
              const ux=(tip.x-hand.x)/bladeLength,uy=(tip.y-hand.y)/bladeLength;
              const guard={x:hand.x+ux*2,y:hand.y+uy*2};
              limb(c,hand,tip,bladeWidth+2,material.ink);
              limb(
                c,
                hand,
                tip,
                bladeWidth,
                weaponColor || "#e1dfbd",
              );
              limb(c,{x:hand.x-1,y:hand.y-2},{x:tip.x-1,y:tip.y+1},1,material.light);
              if(style==='crescent'||style==='hook') limb(c,tip,{x:tip.x+3,y:tip.y+2},2,material.base);
              if(style==='star') {pixel(tip.x-2,tip.y+1,5,1,material.light);}
              limb(c,{x:guard.x+uy*3,y:guard.y-ux*3},{x:guard.x-uy*3,y:guard.y+ux*3},3,material.ink);
              limb(
                c,
                { x: guard.x + uy*3, y: guard.y - ux*3 },
                { x: guard.x - uy*3, y: guard.y + ux*3 },
                1.5,
                "#b28d54",
              );
              limb(c,hand,{x:hand.x-ux*3,y:hand.y-uy*3},2,material.leather);
              pixel(guard.x-1,guard.y-1,1,1,material.shine);
              pixel(hand.x-ux*2,hand.y-uy*2,1,1,material.trim);
              pixel(hand.x-ux*3-1,hand.y-uy*3,2,1,material.trim);
            }
            if(weapon==='sword'&&swordCharging(actor))paintSwordChargeSpark(c,hand,tip,actor.charge,time);
            }
            }
          }
          if(weapon==='scythe'){
            const action=equipmentPose.action,shaft=['scythe_sweep','scythe_reap'].includes(action)?positions.handL.map((v,i)=>v-positions.handR[i]):null;
            if(ITEMS[weaponId]?.hockeyStick){
              const grip=positions.handL.map((v,i)=>v-positions.handR[i]);
              drawHockeyStick(c,weaponId,hand,visualDirection??d,projectPoint,grip,carry,positions.handR[2]);
            }else drawScythe(c,hand,visualDirection??d,action,equipmentPose.frame/(model.clips[action]?.length-1||1),projectPoint,weaponId==='reaper_scythe'&&stat(actor,'reaperDamage')>0,shaft,carry,model.type==='grim_reaper' ? p.head : null);
          }
          if(weapon==='staff'){
            const material=gearPalette(weaponId),action=equipmentPose.action,t=equipmentPose.frame/(model.clips[action]?.length-1||1);
            const phase=Math.max(0,Math.min(1,t));
            const staffPitch=action==='cast'?-.6+Math.sin(phase*Math.PI)*.95:SWING_ACTIONS.includes(action)?Math.sin(phase*Math.PI)*1.1:.09;
            const skeletalStaff=actor.kind==='skeleton_caster'||model.type==='skeleton_wizard';
            const outer=(d===2?-1:d===6?1:Math.sign(Math.cos(d*Math.PI/4))*(side==='R'?1:-1))||1;
            let angle=skeletalStaff?outer*(.33+(action==='cast'?Math.sin(phase*Math.PI)*.30:0)):carry?(side==='R'?1:-1)*.18*Math.cos(d*Math.PI/4):staffPitch*(d<4?-1:1);
            if(weaponId==='frost_archmage_staff'){
              // Grip stays at the actual animated hand; point long crystal
              // head away from the hood using a stable facing/hand sign.
              const sign=d===2?-1:d===6?1:(side==='R'?1:-1)*(Math.cos(d*Math.PI/4)>=0?1:-1);
              const minimum=(d===0||d===4?.42:.31)+(action==='cast'?Math.sin(phase*Math.PI)*.12:0);
              const clearance=(9.5-sign*(hand.x-p.head.x))/23;
              angle=sign*Math.asin(Math.max(.26,Math.min(.67,Math.max(minimum,clearance))));
            }
            const dx=Math.sin(angle),dy=-Math.cos(angle);
            const tip={x:hand.x+dx*23,y:hand.y+dy*23},buttLength=weaponId==='frost_archmage_staff'?11:skeletalStaff?9:7,butt={x:hand.x-dx*buttLength,y:hand.y-dy*buttLength};
            if(weaponId==='frost_archmage_staff'){
              limb(c,butt,tip,3,'#22334c');limb(c,butt,tip,1,'#80b3c7');
              pixel(tip.x-3,tip.y-2,7,4,'#25476b');pixel(tip.x-2,tip.y-5,5,8,'#4b9ac8');
              pixel(tip.x-1,tip.y-6,3,8,'#9ce9ff');pixel(tip.x,tip.y-4,1,5,'#e3ffff');
              pixel(tip.x-3,tip.y+2,7,1,'#c1eaf3');pixel(hand.x-1,hand.y-3,3,1,'#7594b0');
            }else if(weaponId==='rainwright_staff')drawRainwrightStaff(c,hand,butt,tip,d);
            else if(weaponId==='redwood_starfall_staff')drawRedwoodStaff(c,butt,tip);
            else if(!drawRefinedStaff(c,weaponId,{hand,butt,tip})&&!keeperStaff(c,weaponId,hand,tip)){
            limb(c,butt,tip,3,material.ink);limb(c,butt,tip,1,material.base);
            if(ITEMS[weaponId]?.warlockGear){
              pixel(tip.x-3,tip.y-3,7,6,'#302936');pixel(tip.x-2,tip.y-3,5,4,'#c9c0a0');pixel(tip.x-1,tip.y-4,3,1,'#e0d6b5');
              pixel(tip.x-2,tip.y-1,2,1,'#3c3444');pixel(tip.x+1,tip.y-1,2,1,'#3c3444');pixel(tip.x-1,tip.y-1,1,1,'#91d9bc');pixel(tip.x+1,tip.y-1,1,1,'#91d9bc');
              pixel(tip.x,tip.y+1,1,1,'#66546b');pixel(tip.x-2,tip.y+2,5,2,'#a3977c');pixel(tip.x-1,tip.y+2,1,1,'#dfd5b2');pixel(tip.x+1,tip.y+2,1,1,'#dfd5b2');
            }else{ellipse(c,tip.x,tip.y,3,4,material.ink);ellipse(c,tip.x,tip.y-1,2,2.5,'#c99ef1');pixel(tip.x-1,tip.y-2,1,1,'#f3e4ff');}
            pixel(hand.x-1,hand.y-4,3,1,'#baa780');
            }
          }
          if (weaponId==='dark_lord_wand') {
            const localTip=posedWandTip(actor,time,model,d,side,null);
            paintDarkLordWand(c,hand,{x:hand.x+localTip.x,y:hand.y+localTip.y},side);
          } else if (weapon === "wand") {
            const localTip=posedWandTip(actor,time,model,d,side,null);
            const tip = { x: hand.x + localTip.x, y: hand.y + localTip.y };
            if(weaponId==='greyhaven_rowan_wand')drawMerlinWand(c,hand,tip);
            else if (!drawRefinedWand(c,weaponId,{hand,tip})) {
              const material=gearPalette(weaponId),style=ITEMS[weaponId]?.style;
              limb(c,hand,tip,3,material.ink);
              limb(c, hand, tip, 1, material.leather);
              ellipse(c,tip.x,tip.y,2.5,3,material.ink);
              ellipse(c, tip.x, tip.y, 1.5, 2, weaponColor || "#90baff");
              pixel(tip.x-1,tip.y-1,1,1,"#f2ebff");
              pixel(tip.x-1,tip.y+2,3,1,material.trim);
              if(style==='flame') {pixel(tip.x-1,tip.y-4,2,3,'#ffc164');pixel(tip.x,tip.y-3,1,2,material.shine);}
              if(style==='star'||style==='sun') {pixel(tip.x-4,tip.y,2,1,material.light);pixel(tip.x+3,tip.y,2,1,material.light);pixel(tip.x,tip.y-4,1,2,material.light);}
              if(style==='mender'){pixel(tip.x-1,tip.y-4,3,1,'#a6dec4');pixel(tip.x,tip.y-5,1,3,'#eff6cf');}
              if(style==='groveheart'){pixel(tip.x-4,tip.y-2,2,3,'#5ba96f');pixel(tip.x+3,tip.y-2,2,3,'#80cf83');pixel(tip.x-1,tip.y-4,3,2,'#cce9a0');pixel(tip.x,tip.y-2,1,3,'#f1edba');}
              if(ITEMS[weaponId]?.friendship){
                pixel(tip.x-3,tip.y-2,2,2,'#ffb4df');pixel(tip.x+1,tip.y-2,2,2,'#ffb4df');
                pixel(tip.x-3,tip.y,6,1,'#ff8fc8');pixel(tip.x-2,tip.y+1,4,1,'#ff8fc8');pixel(tip.x-1,tip.y+2,2,1,'#ff8fc8');
              }
            }
          }
          if (weapon === "shield") {
            const plane=shieldPlane??shieldFacing(d,side,actor.blocking,hand,elbow);
            const royalShield=model.type==='skeleton_boss'&&weaponId==='sun_shield';
            // This small board's grip is above its geometric center. The
            // wrist stays attached to the upper inside strap; the lower
            // shield leaves face and ribs visible until a deliberate block.
            const center=royalShield&&!actor.blocking?{...plane.center,y:plane.center.y+2.75}:plane.center;
            fittedShield(c,royalShield?'skeleton_king_shield':weaponId,center,plane.view,actor.blocking,cosmetics.dye,true,plane.lean);
          }
          if(['wand','staff','sword','dagger','rifle','scythe'].includes(weapon)) {
            pixel(hand.x-1,hand.y-1,3,2,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).base:pal.head);
            pixel(hand.x-1,hand.y+1,2,1,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).dark:pal.headShade);
          }
        }));
      },
      "Held item " + side,
      ['hand'+side],
    );
    // The rear-facing Horned King's shield is held in front of his ribs.
    // The cloak compositor runs after ordinary forearm attachments; reserve
    // this shield's final occlusion against opaque body and cloak layers.
    if(model.type==='skeleton_boss'&&heldKind==='shield'&&back&&['nightcourt_cloak','skeleton_king_cloak'].includes(gear.cape)&&
      !actor.rigOverride&&!model.renderOrder?.[d]?.length&&!model.wearables?.[gear.cape]?.[d]){
      queue.at(-1).finalOccluders=['Body and pelvis','Cape','Raised collar','Leg L','Leg R'];
    }
    // The grip is part of this arm. A projected hand depth can fall behind
    // its own forearm in profile poses, hiding a shield or wand in the sleeve.
    if(shieldPlane){
      const anchors=[lowerId];
      // Place the back board behind the gripping arm. A front face comes
      // forward only when the wrist is actually on the near side of the body.
      const behind=shieldPlane.depth<0;
      if(!behind&&hand.depth+shieldPlane.depth*2>=p.chest.depth){
        anchors.push('Body and pelvis',upperId,'Leg R','Leg L');
      }
      queue.at(-1).attachmentOrder={anchors,behind};
    }else if(heldKind==='rifle'&&model.safariHunterRevision===1&&!back){
      queue.at(-1).attachmentOrder={anchors:[lowerId,splitArm?'Forearm L':'Arm L','Body and pelvis'],behind:false};
    }else if(carry&&d===0&&heldId&&!model.wearables?.[heldId]?.[d]){
      queue.at(-1).attachmentOrder={anchors:[lowerId,'Body and pelvis','Leg R','Leg L'],behind:false};
    }else if(heldKind==='shield'){
      // Keep the shield attached to its forearm, then layer it against each
      // leg using the same projected depth as the leg draw call. Farther legs
      // stay behind the shield; nearer legs still draw over it.
      const shieldDepth=fittedArms?Math.min(hand.depth+.6,forearmDepth+.6):hand.depth+.6;
      const legsBehindShield=['L','R'].filter(legSide=>legDepthBySide[legSide]<=shieldDepth&&
        (!fittedArms||forearmDepth>=p.chest.depth||legDepthBySide[legSide]<p.chest.depth)).map(legSide=>'Leg '+legSide);
      queue.at(-1).attachmentOrder={anchors:[lowerId,...legsBehindShield],behind:false};
    }else if(heldId==='greyhaven_rowan_wand'&&fullRobe&&!back){
      queue.at(-1).attachmentOrder={anchors:[lowerId,'Robe skirt'],behind:false};
    }else if(captainHook||actor.tavernPatron&&side==='R'||heldId==='glaive'||['wand','staff'].includes(heldKind)||splitArm&&heldKind!=='bow')
      queue.at(-1).attachmentOrder={anchors:[lowerId],behind:false};
  }
  const fittedSeat=!model.robot&&baseMaterials?.hipPanel&&baseArt&&!gear.pants&&!fullRobe&&!carolMarley;
  if(fittedSeat){
    add(baseMaterials.tailored?p.chest.depth-1:p.pelvis.depth,()=>paintPelvis(c,p,d,baseMaterials),'Trouser seat',['pelvis','hipL','hipR']);
    if(!baseMaterials.tailored)queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:true};
  }
  add(
    p.chest.depth,
    () => {
      if(model.robot){drawScrapTorso(c,p,d,actor.hp!==0);return;}
      const color = gear.chest
          ? ITEMS[gear.chest]?.artColor || "#93a3a2"
          : pal.body,
        shade = gear.chest ? gearPalette(gear.chest,cosmetics.dye).dark : pal.bodyShade;
      wear("chest", p.chest, () => {
        if(gear.chest==='dracula_waistcoat')drawCountVest(c,p,d);
        else if(boneChest)drawSkeletonTorso(c,p,d,BONE_PALETTE,actor.mirrorHeartVisible?time:undefined);
        else if(gear.chest==='bone_carver_coat')drawCarverVest(c,p,d);
        else if(gear.chest==='santa_coat')drawSantaCoat(c,p,d);
        else if(ITEMS[gear.chest]?.spectralRobe)drawGhostRobe(c,p,d,!!actor.forestDarkSpirit);
        else if(nativeSkeleton&&!gear.chest)drawSkeletonTorso(c,p,d,pal,actor.mirrorHeartVisible?time:undefined);
        else if(defaultCoat&&turnaround){
          // The donor chest joint is below the shoulder line. Fit the jacket
          // from the collar to the waist without moving either arm pivot.
          const chest=model.wowRebound?.headLift?{
            x:(p.shoulderL.x+p.shoulderR.x)/2,
            y:(p.shoulderL.y+p.shoulderR.y)/2,
          }:p.chest;
          drawTurnaroundTorso(c,chest===p.chest?p:{...p,chest},d,pal.head,baseMaterials,visualDirection??d);
        }
        else if(native){
          const hood=gear.head&&['hood','warlock','ghost','reaper','banshee'].includes(headwearStyle(gear.head,ITEMS[gear.head]||{}));
          const cowl=hood&&back&&!model.wearables?.[gear.head]?.[d]?gearPalette(gear.head,cosmetics.dye).dark:null;
          if(defaultCoat&&!cowl)drawDefaultExplorerTorso(c,p,d,pal.head,baseMaterials,look?.shirtStripe,visualDirection??d);
          else drawNativeTorso(c,positions,visualDirection??d,color,cowl||pal.head,actor.appearance?.shirtStripe,project,baseMaterials?.minChestSpan?5:0);
        }
        else if(sculpted){
          const covered=gear.head&&back&&!model.wearables?.[gear.head]?.[d]&&['hood','warlock','ghost','reaper','banshee'].includes(headwearStyle(gear.head,ITEMS[gear.head]||{}));
          const neck=covered?gearPalette(gear.head,cosmetics.dye).dark:pal.head;
          if(!detailedNeck(c,p,neck))limb(c,p.chest,{x:p.head.x,y:p.head.y+3},4,covered?neck:pal.headShade);
          drawHeroTorso(c,p,d,color,pal.head,back);
        }else{
        if (human) limb(c, p.pelvis, p.chest, 10, ink);
        limb(c, p.pelvis, p.chest, 7, shade);
        limb(
          c,
          { x: p.pelvis.x - 1, y: p.pelvis.y },
          { x: p.chest.x - 1, y: p.chest.y },
          5,
          color,
        );
        }
        if(actor.arcadeFelix&&!gear.chest)drawFelixFlannel(c,p,d);
        if (human && !gear.chest && !sculpted && !defaultCoat && !actor.arcadeFelix) {
          // Collared tunic: highlights, center seam and a small stitched pocket.
          const x = p.chest.x, y = p.chest.y;
          limb(c,{x:x-3,y:y+1},{x:p.pelvis.x-3,y:p.pelvis.y-2},1,gearPalette(null,color).light);
          pixel(x-3,y-2,2,2,"#eadcc0");
          pixel(x+1,y-2,2,2,"#eadcc0");
          if (!back) {
            limb(c,{x,y:y+1},{x:p.pelvis.x,y:p.pelvis.y-2},1,shade);
            pixel(x,y+2,1,1,"#e3bf70");
            pixel(x+1,y+4,2,1,shade);
            pixel(x-3,y+3,2,3,shade);
            pixel(x-3,y+3,2,1,"#c5aa73");
            pixel(x,y+5,1,1,"#e3bf70");
          } else {
            limb(c,{x:x-2,y:y+1},{x:x+2,y:y+1},1,shade);
            limb(c,{x:x+2,y:y+2},{x:p.pelvis.x+2,y:p.pelvis.y-2},1,shade);
          }
        }
        if(gear.chest==='hogwarts_student_robes')drawHogwartsHem(c,p,d);
        else if(gear.chest==='alley_moonstitch_robe'||ITEMS[gear.chest]?.tailoredRobe){
          const cloth=gearPalette(gear.chest,cosmetics.dye);
          drawHogwartsHem(c,p,d,cloth);
          if(!back){
            pixel(p.chest.x-1,p.chest.y+1,1,3,cloth.trim);
            pixel(p.chest.x,p.chest.y+3,2,1,cloth.trim);
          }
        }
        else if(!ITEMS[gear.chest]?.spectralRobe&&gear.chest!=='santa_coat'&&gear.chest!=='bone_carver_coat')wearableDetails(c, p, {chest:boneChest?null:gear.chest,shoulders:gear.shoulders}, {skin:pal.head}, d, time, cosmetics);
        keeperGearDetails(c,gear.chest,p,d,cosmetics.dye);
        if(gear.chest==='reaper_chest')reaperRibs(c,p,d);
        if(actor.greyhavenCostume)drawGreyhavenBodice(c,p,d,actor.greyhavenCostume);
        if(actor.easterCostume)drawEasterBodice(c,p,d,actor.easterCostume);
        if(actor.halloweenCostume)drawHalloweenBodice(c,p,d,actor.halloweenCostume);
        if(actor.trainPassengerStyle)drawTrainPassengerCoat(c,p,d,actor.trainPassengerStyle);
        if(carolMuppet)drawDiagonMuppetCoat(c,p,d,carolMuppet);
        if(actor.divinationCostume)drawTrelawneyShawl(c,p,d,time);
        if (model.skeleton && !nativeSkeleton && !gear.chest) {
          limb(c, p.pelvis, p.chest, 1, pal.head);
          c.fillStyle = pal.outline;
          for (let n = 0; n < 3; n++)
            c.fillRect(
              Math.round(p.chest.x - 3),
              Math.round(p.chest.y + 2 + n * 3),
              6,
              1,
            );
        }
      });
      if (!carolMarley&&!fullRobe&&(!model.skeleton || gear.pants)) {
        wear("pants", p.pelvis, () => {
          if(boneLegs||gear.pants==='reaper_skirt'||gear.pants==='bone_carver_skirt'||ITEMS[gear.pants]?.spectralLegs)return;
          if(baseArt&&!gear.pants){if(!fittedSeat)paintPelvis(c,p,d,baseMaterials,buildWidth);return;}
          const pantsColor = gear.pants ? ITEMS[gear.pants]?.artColor || "#819a9b" : pal.legs;
          const pantsShade = gear.pants ? gearPalette(gear.pants,cosmetics.dye).dark : pal.legShade;
          if(native?drawNativePelvis(c,positions,visualDirection??d,pantsColor,blankExplorer,project):human&&detailedPelvis(c,p,d,pantsColor,back)){
            keeperGearDetails(c,gear.pants,p,d,cosmetics.dye);
            return;
          }
          if(sculpted){
            limb(c,p.hipL,p.hipR,5,ink);limb(c,p.hipL,p.hipR,3.5,pantsColor);
            const vx=p.pelvis.x-p.chest.x,vy=p.pelvis.y-p.chest.y,len=Math.hypot(vx,vy)||1;
            const a={x:p.pelvis.x-vy/len*4,y:p.pelvis.y+vx/len*4},b={x:p.pelvis.x+vy/len*4,y:p.pelvis.y-vx/len*4};
            limb(c,a,b,2,'#4b3c2e');
            if(!back){pixel(p.pelvis.x-1,p.pelvis.y-1,3,2,'#c5a268');pixel(p.pelvis.x,p.pelvis.y,1,1,'#53402d');}
            keeperGearDetails(c,gear.pants,p,d,cosmetics.dye);
            return;
          }
          // Base clothing needs the same connected hip panel as equipped pants.
          // Cover the rounded shirt endpoint, then join both animated hips so
          // shirt pixels cannot hang into the crotch between the legs.
          const top = Math.round(p.pelvis.y - 1);
          const bottom = Math.ceil(Math.max(p.pelvis.y + 4, p.hipL.y + 2, p.hipR.y + 2));
          const left = Math.min(p.hipL.x, p.hipR.x) - 2;
          const right = Math.max(p.hipL.x, p.hipR.x) + 2;
          for (let y = top; y < bottom; y++) {
            const t = (y - top) / Math.max(1, bottom - top - 1);
            const x0 = Math.round(p.pelvis.x - 3.5 + (left - p.pelvis.x + 3.5) * t);
            const x1 = Math.round(p.pelvis.x + 3.5 + (right - p.pelvis.x - 3.5) * t);
            c.fillStyle = y === top ? pantsShade : pantsColor;
            c.fillRect(x0, y, Math.max(1, x1 - x0), 1);
          }
          keeperGearDetails(c,gear.pants,p,d,cosmetics.dye);
        });
      }
      if(!fullRobe&&!atelierPieces[gear.pants])wearableDetails(c, p, {pants:gear.pants}, null, d, time, cosmetics);
      if (human&&!fullRobe&&!boneLegs&&!c.__humanoidDetail&&!blankExplorer&&!defaultCoat) {
        pixel(p.pelvis.x-4,p.pelvis.y-1,8,2,"#493628");
        if (!back) { pixel(p.pelvis.x-1,p.pelvis.y-1,2,2,"#d6ad60"); }
      }
      if (itemKind(gear.neck) === "charm")
        wear("neck", p.chest, () => {
          if(keeperBand(c,gear.neck,p.chest,d))return;
          const chest = positions.chest;
          const attach = (x, y, z) =>
            project([chest[0] + x, chest[1] + y, chest[2] + z], d);
          if (back) {
            const clasp = attach(0, -3, 0);
            limb(c, attach(-3, -2, 1), attach(3, -2, 1), 1, "#ad8549");
            c.fillStyle = "#ffb43e";
            c.fillRect(Math.round(clasp.x) - 1, Math.round(clasp.y), 2, 2);
          } else {
            const edgeOn = d === 2 || d === 6;
            // Fit the narrow amber rim to the leading edge of the profile collar.
            const profileAmber = edgeOn && gear.neck === 'charm';
            const front = (native ? 3 : 4) + (profileAmber ? 2 : 0);
            const drop = (native ? 2 : 4) - (profileAmber ? 2 : 0);
            const gem = attach(0, front, -drop);
            limb(c, attach(-3, 2, 1), gem, 1, "#f2ce7c");
            limb(c, attach(3, 2, 1), gem, 1, "#f2ce7c");
            if(gear.neck==='mosquito_charm'){
              const x=Math.round(gem.x),y=Math.round(gem.y);
              c.fillStyle='#473a28';c.fillRect(x-1,y-2,2,7);
              c.fillStyle='#b8ce86';c.fillRect(x-3,y-1,2,3);c.fillRect(x+1,y-1,2,3);
              c.fillStyle='#d7a963';c.fillRect(x,y-2,1,5);c.fillRect(x,y+3,1,3);return;
            }
            const pendant=gearPalette(gear.neck,gear.neck==='charm'?'#ffb43e':undefined);
            const rows=gear.neck==='bogglass_charm'?[1,2,2,1,1]:gear.neck==='alan_medallion'?[1,2,2,2,1]:[1,2,3,2,1];
            for(let row=0;row<rows.length;row++){
              const y=Math.round(gem.y)-2+row,half=edgeOn?0:rows[row];
              pixel(Math.round(gem.x)-half,y,half*2+1,1,pendant.ink);
              if(edgeOn){if(row>0&&row<4)pixel(Math.round(gem.x),y,1,1,pendant.base);}
              else if(half>0){pixel(Math.round(gem.x)-half+1,y,half*2-1,1,pendant.base);pixel(Math.round(gem.x)-half+1,y,Math.max(1,half-1),1,row<2?pendant.light:pendant.dark);}
            }
            if(!edgeOn&&c.__motion){
              pixel(gem.x-1,gem.y-1,2,1,pendant.light);
              pixel(gem.x-1,gem.y,1,1,pendant.shine);
              pixel(gem.x,gem.y+1,1,1,pendant.dark);
            }
            if(gear.neck==='alan_medallion'){c.fillStyle='#76512b';c.fillRect(Math.round(gem.x),Math.round(gem.y)-1,1,3);c.fillRect(Math.round(gem.x)-1,Math.round(gem.y),3,1);c.fillStyle='#f5d891';c.fillRect(Math.round(gem.x),Math.round(gem.y),1,1);}
            if(gear.neck==='bogglass_charm'){c.fillStyle='#879d69';c.fillRect(Math.round(gem.x)-2,Math.round(gem.y)-2,1,4);c.fillRect(Math.round(gem.x)+2,Math.round(gem.y)-1,1,4);c.fillStyle='#a9e0bd';c.fillRect(Math.round(gem.x),Math.round(gem.y)-1,1,2);}
            c.fillStyle = "#fff0ad";
            c.fillRect(Math.round(gem.x) - 1, Math.round(gem.y) - 1, 1, 2);
          }
        });

    },
    "Body and pelvis",
  );
  const costume=actor.reedwatchKit;
  if(costume?.spirit){
    add(p.chest.depth+(back?2:-12),()=>drawSpiritCape(c,p,d,time),'Spirit cape',['chest','shoulderL','shoulderR']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Spectral mist','Reedwatch regalia'],behind:!back};
  }
  if(costume?.chest||costume?.shoulders){
    add(p.chest.depth+.4,()=>drawReedwatchCloth(c,p,d,costume,time),'Reedwatch regalia',['chest','pelvis']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Reedwatch skirt','Spectral mist'],behind:false};
  }
  if(c.__motion?.scarf){
    add(p.chest.depth+.4,()=>scarfLayer(c,p,d),'Fitted scarf',['chest','neck']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Cape','Cape yoke','Raised collar'],behind:false};
  }
  if(highCollar){
    add(p.chest.depth+.2,()=>gear.cape==='skeleton_king_cloak'?drawBoneKingCollar(c,p,d):drawHighCollar(c,p,d),'Raised collar',['shoulderL','shoulderR']);
    queue.at(-1).attachmentOrder=back
      ? {anchors:['Head and headwear','Hair / nape and accessory'],behind:false}
      : {anchors:['Head shape'],behind:true};
  }
  if(gear.cape&&!model.wearables?.[gear.cape]?.[d]&&!['turkey_costume','bone_carver_mantle','nightcourt_cloak','skeleton_king_cloak'].includes(gear.cape)){
    add(p.chest.depth+.3,()=>drawCapeYoke(c,p,d,gearPalette(gear.cape,cosmetics.dye)),'Cape yoke',['shoulderL','shoulderR']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Cape','Upper arm L','Upper arm R','Arm L','Arm R'],behind:false};
  }
  if(ITEMS[gear.pants]?.spectralLegs){
    add(p.pelvis.depth+.4,()=>wear('pants',p.pelvis,()=>costume?.spirit?drawSpiritHem(c,p,time):drawGhostMist(c,p,time,actor)),'Spectral mist',['pelvis','hipL','hipR','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:false};
  }
  if(gear.pants==='reaper_skirt'){
    add(p.pelvis.depth+.3,()=>wear('pants',p.pelvis,()=>reaperSkirt(c,p,d)),'Robe skirt',['pelvis','hipL','hipR','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
  }
  if(gear.pants==='rainwright_wrap'){
    add(p.pelvis.depth+.3,()=>wear('pants',p.pelvis,()=>drawRainwrightWrap(c,p,d)),'Rainwright split wrap',['pelvis','hipL','hipR','kneeL','kneeR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
  }
  if(fullRobe){
    add(p.pelvis.depth+.3,()=>actor.divinationCostume?drawTrelawneyRobe(c,p,d):drawMerlinRobe(c,p,d,gearPalette(gear.chest,cosmetics.dye)),
      'Robe skirt',['pelvis','hipL','hipR','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
  }
  if(gear.hand1==='album_medivh_relic'){
    const flying=actor.guardianFlight?.amount>.7;
    add(flying?p.chest.depth-20:p.handR.depth+1,()=>drawGuardianRaven(c,p,d,actor,time),'Guardian raven',['handR']);
  }
  if(albumKit){
    if(mantles.has(albumKit)){
      add(p.chest.depth+(back?2:-12),()=>albumMantle(c,p,d,albumKit,time),'Album mantle',['chest','pelvis']);
      queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Album clothes','Leg L','Leg R'],behind:!back};
    }
    add(p.pelvis.depth+.32,()=>albumClothes(c,p,d,albumKit,time),'Album clothes',['pelvis','chest','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    if(albumKit==='sun_wukong'){
      add(p.pelvis.depth+(back?1:-1),()=>albumTail(c,p,d,time),'Monkey tail',['pelvis']);
      queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Album clothes'],behind:!back};
    }
  }
  if(actor.brinebellCostume){
    if(actor.brinebellPortrait)add(Math.min(p.head.depth,p.chest.depth)-12,()=>drawHarborRearHair(c,p,d,actor.brinebellCostume,time,actor.moving),'Harbor nape',['head','neck','chest']);
    add(p.pelvis.depth+.35,()=>drawBrinebellClothing(c,p,d,actor.brinebellCostume,time,actor),'Brinebell clothing',['pelvis','chest','hipL','hipR','kneeL','kneeR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    add(p.handR.depth+.65,()=>drawBrinebellTool(c,p,d,actor.brinebellCostume,time,actor),'Brinebell trade tool',['handR','handL','elbowR','elbowL']);
    // Rear tray is carried on the far side of the torso rather than painted
    // through the coat. The violin/crook must never cover the fitted face.
    if(actor.brinebellCostume==='pell'&&d>=3&&d<=5)
      queue.at(-1).finalOccluders=['Body and pelvis','Brinebell clothing'];
    if(['jory','pip','bram'].includes(actor.brinebellCostume))
      queue.at(-1).finalOccluders=[...(queue.at(-1).finalOccluders||[]),'Head shape','Head and headwear'];
  }
  if(actor.greyhavenCostume){
    const costume=actor.greyhavenCostume;
    if(['mim','ector','kay','marian'].includes(costume)){
      add(p.pelvis.depth+.3,()=>drawGreyhavenHem(c,p,d,costume),'Greyhaven hem',['pelvis','footL','footR']);
      queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    }
    if(['robin','john','kay','ector'].includes(costume)){
      const quiver=costume==='robin';
      const arm=costume==='kay'?p.shoulderR:p.handR;
      add(quiver?p.chest.depth+(back?.2:-.2):arm.depth+.6,
        ()=>drawGreyhavenCarry(c,p,d,costume,greyhavenRest,pal.head),'Greyhaven carried gear');
      queue.at(-1).attachmentOrder={anchors:quiver?['Body and pelvis']:costume==='kay'?['Arm R upper','Arm R']:['Arm R lower','Arm R'],behind:quiver&&!back};
    }
  }
  if(actor.easterCostume){
    const costume=actor.easterCostume;
    if(costume==='chocolate'){
      add(p.pelvis.depth+.3,()=>drawEasterApron(c,p,d),'Chocolate apron',['pelvis','hipL','hipR']);
      queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    }
    for(const side of costume==='orchard'?['L','R']:['R']){
      add(p['hand'+side].depth+.35,()=>drawEasterHandProp(c,p,d,costume,side),'Easter hand prop '+side,['hand'+side]);
      queue.at(-1).attachmentOrder={anchors:['Arm '+side+' lower','Arm '+side],behind:true};
    }
  }
  if(actor.halloweenCostume){
    const costume=actor.halloweenCostume,keeper=costume==='cinder';
    add(p.pelvis.depth+.3,()=>drawHalloweenHem(c,p,d,costume),'Halloween hem',['pelvis','hipL','hipR','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    const propDepth=keeper?p.handR.depth:(p.handL.depth+p.handR.depth)/2;
    add(propDepth+.18,()=>drawHalloweenCarriedProp(c,p,d,costume,time),'Halloween hand prop',keeper?['handR']:['handL','handR']);
  }
  if(actor.holidayVisitor){
    const costume=actor.holidayVisitor;
    add(p.pelvis.depth+.31,()=>drawHolidayVisitorCoat(c,p,d,costume),'Town visitor coat',['chest','pelvis']);
    if(actor.winterResident)queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    add(Math.max(p.handL.depth,p.handR.depth)+.25,()=>drawHolidayVisitorProp(c,p,d,costume,time),'Town visitor prop',['handL','handR']);
  }
  if(carolMuppet){
    add(p.pelvis.depth+.29,()=>drawDiagonMuppetDetails(c,p,d,carolMuppet),'Carol costume hem',['pelvis','hipL','hipR']);
    queue.at(-1).attachmentOrder={anchors:['Leg L','Leg R','Body and pelvis'],behind:false};
    if(['tiny-tim','dickens','robert-marley'].includes(carolMuppet)){
      const hand=carolMuppet==='dickens'?'L':'R';
      add(p['hand'+hand].depth+.25,()=>drawDiagonMuppetHandProp(c,p,d,carolMuppet),'Carol hand prop',['hand'+hand]);
      queue.at(-1).attachmentOrder={anchors:['Forearm '+hand,'Arm '+hand],behind:true};
    }
  }
  if(gear.pants==='bone_carver_skirt'){add(p.pelvis.depth+.2,()=>wear('pants',p.pelvis,()=>drawCarverDress(c,p,d)),'Bone Carver dress',['pelvis','chest','footL','footR']);queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Leg L','Leg R'],behind:false};}
  if(!fullRobe&&atelierPieces[gear.pants]){
    add(p.pelvis.depth+.2,()=>wear('pants',p.pelvis,()=>atelierBody(c,gear.pants,p,d,cosmetics.dye)),
      'Fitted waistband',['pelvis','hipL','hipR']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Leg L','Leg R'],behind:false};
  }
  if(ITEMS[gear.pants]?.reedwatchSkirt){
    add(p.pelvis.depth+.2,()=>wear('pants',p.pelvis,()=>drawReedwatchSkirt(c,p,d,ITEMS[gear.pants].reedwatchSkirt,gearPalette(gear.pants,cosmetics.dye))),'Reedwatch skirt',['pelvis','hipL','hipR','kneeL','kneeR','footL','footR']);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis','Leg L','Leg R'],behind:false};
  }
  if(humanHead){add(
    p.head.depth + 0.14,
    () => {
      if(carolMuppet||actor.brinebellPortrait&&!gear.head&&harborHeadReady(actor.brinebellCostume,headDirection))return;
      const d=headDirection;
      const hasCustomHead=model.wearables?.[gear.head]?.[d]||model.wearables?.['hair:'+look?.hair]?.[d];
      const headAngle=sculpted&&!hasCustomHead?headTilt():0;
      const facePoints=sculpted?unrotateFace(p,headAngle):p;
      const faceLook=sculpted?{...look,eyesClosed:['sleep','death'].includes(playerAction(actor)),laughing:playerAction(actor)==='santa_laugh'}:look;
      withPixelRotation(c,p.head,headAngle,()=>withDetailedHeadScale(c,p.head,!hasCustomHead,()=>{
        if(model.type==='zombie'){drawZombieSkull(c,facePoints,d,actor);return;}
        if(gear.head==='olthoi_helm'&&!model.wearables?.[gear.head]?.[d])withHeadwearFit(c,p.head,actor.liveHeadwearFit,()=>drawOlthoiHelmLining(c,p.head,d));
        if(turnaroundHead){
       if(actor.previewHat)headLayer(c,p.head,d,actor.previewHat,true);
       drawTurnaroundSkull(c,p.head,d,pal.head,look?.face,referenceCrop,baldHead);return;}
        if(sharedHead){drawDefaultExplorerSkull(c,p.head,d,pal.head);return;}
        if(!hasCustomHead&&coveredHairOpening(ITEMS[gear.head],d).length)
          withHeadwearFit(c,p.head,actor.liveHeadwearFit,()=>drawHoodLining(c,p.head,d,gearPalette(gear.head,cosmetics.dye).dark));
        drawHumanHead(c,facePoints,d,pal.head,faceLook,()=>false);
      },model.joints.head.editor?.baseScale,headArtFit));
    },
    "Head shape",
    ["head"],
  );
  // Older saved orders predate the separate skull layer. The base must remain
  // beneath the hair/expression layer when those orders are extended on load.
  // Paint the entire skull above the near sleeve in compressed poses.
  // Forearms and carried objects retain their own depth ordering.
  queue.at(-1).attachmentOrder={anchors:clearFace
    ? ['Body and pelvis','Upper arm L','Upper arm R','Arm L','Arm R']
    : ['Body and pelvis'],behind:false};
  }
  add(
    p.head.depth + 0.15,
    () => {
      const d=headDirection;
      if(actor.brinebellPortrait&&!gear.head&&drawFittedHarborHead(c,actor.brinebellCostume,p.head,d))return;
      if(caseHelmet){
        const angle=Math.atan2(p.head.x-p.chest.x,p.chest.y-p.head.y);
        withPixelRotation(c,p.head,angle,()=>caseHelmet(c,p.head,d));
        return;
      }
      if(carolMuppet){
        const angle=Math.atan2(p.head.x-p.chest.x,p.chest.y-p.head.y);
        withPixelRotation(c,p.head,angle,()=>drawDiagonMuppetHead(c,p.head,d,carolMuppet));
        return;
      }
      const hasCustomHead=model.wearables?.[gear.head]?.[d]||model.wearables?.['hair:'+look?.hair]?.[d];
      const headAngle=sculpted&&!hasCustomHead?headTilt():0;
      const facePoints=sculpted?unrotateFace(p,headAngle):p;
      // Keep features registered to the sprite when the donor turns its head
      // beyond the current eight-way drawing.
      if(model.wowRebound&&sculpted&&!hasCustomHead){
        for(const [id,local] of Object.entries(model.wowRebound.faceAnchors||{})){
          const offset=project(local,d),point=facePoints[id];
          if(sleeping||actor.reviewFall){point.x=p.head.x+offset.x;point.y=p.head.y+offset.y;continue;}
          point.x=p.head.x+offset.x*.9+(point.x-p.head.x)*.1;
          point.y=p.head.y+offset.y*.9+(point.y-p.head.y)*.1;
          if(id.startsWith('eye')||id==='nose')point.y+=nod*.9*Math.max(0,Math.cos(d*Math.PI/4));
        }
      }
      const faceAction=playerAction(actor);
      const faceLook=sculpted||sharedHead?{...look,referenceCrop,sleeping,unlined:c.__unlined,eyeFit:model.wowRebound?.eyeFit,eyesClosed:actor.arcadeFelixDozing||actor.reviewFall?.closed||faceAction==='sleep'||faceAction==='death',
        squint:turnaroundHead&&playerSquints(actor,faceAction),laughing:faceAction==='santa_laugh',
        speechMouth:faceAction==='sleep'||faceAction==='death'?0:actor.speechMouth}:look;
      withPixelRotation(c,p.head,headAngle,()=>withDetailedHeadScale(c,p.head,!hasCustomHead,()=>{
      const h = p.head,
        side = d === 2 || d === 6;
      if(blankExplorer){drawBlankExplorerFace(c,h,d);return;}
      const visible = (n) => model.visibility?.[n]?.[d] !== false;
      if(model.robot){drawScrapHead(c,h,d,time,actor.hp!==0);return;}
      if (!human&&!nativeSkeleton) for (const name of ["earL", "earR"])
        if (visible(name))
          ellipse(c, p[name].x, p[name].y, 1.2, 1.8, pal.headShade);
      if(boneHead||crownedSkeleton){
        if(curseEyeColor){
          // Under the crown, preserve bone sockets and paint the red iris inside each visible socket.
          drawResolvedHeadwear(c,h,d,'mask',{...gearPalette('skeleton_skull'),eyeColor:curseEyeColor},'skeleton_skull',time);
        }else wear('head',h,()=>directionalHelmet(c,gear.head,h,d,cosmetics,time),d);
      } else if(nativeSkeleton||actor.nativeSkeletalHead){
        if(actor.nativeDeckhand)drawDeckhandSkull(c,h,d);else drawSkeletonSkull(c,p,d,pal,visible,actor.skeletonCostume||model.nativeSkeletonRevision>=3?.76:1);
      } else if (!humanHead) {
        ellipse(c, h.x, h.y, side ? 3.5 : 4.2, 5, pal.headShade);
        ellipse(c, h.x - 0.6, h.y - 1, side ? 2.8 : 3.6, 4, pal.head);
      }
      if (!human&&!nativeSkeleton) for (const name of ["eyeL", "eyeR"])
        if (visible(name)) {
          c.fillStyle = pal.outline;
          const q = p[name];
          c.fillRect(
            Math.round(q.x) - (model.skeleton ? 1 : 0),
            Math.round(q.y),
            model.skeleton ? 2 : 1,
            2,
          );
        }
      if (!human && !nativeSkeleton && visible("nose")) {
        c.fillStyle = model.skeleton ? pal.outline : pal.headShade;
        c.fillRect(
          Math.round(p.nose.x),
          Math.round(p.nose.y),
          1,
          model.skeleton ? 1 : 2,
        );
      }
      if (!human && !nativeSkeleton && visible("mouth")) {
        c.fillStyle = model.skeleton ? pal.outline : pal.headShade;
        const q = p.mouth;
        if (model.skeleton) {
          for (let x = -2; x <= 2; x += 2)
            c.fillRect(Math.round(q.x) + x, Math.round(q.y), 1, 1);
        } else c.fillRect(Math.round(q.x) - 1, Math.round(q.y), 2, 1);
      }
      // Ear pixels sit behind the front hair mass so the temple naturally
      // overlaps them; eyes and expression remain on top of the fringe.
      if(humanHead&&!turnaroundHead)drawHumanHead(c,facePoints,d,pal.head,faceLook,visible,true,pal.outline,'ears');
      const separateEars=turnaroundHead&&!referenceCrop&&!fittedHood;
      const tuckedEars=separateEars&&faceLook.face!=='elf'&&hairCoversEar(faceLook.hair);
      if(tuckedEars)drawTurnaroundEars(c,facePoints,d,pal.head,visible,faceLook.face,baldHead);
      if(humanHead)insideCollar(()=>wear("hair", h, () => {
        if(fittedHood)return;
        if(turnaroundHead&&indexedCrop){drawTurnaroundCrop(c,h,d,look.hairColor,pal.head);return;}
        if(indexedCrop){drawDefaultExplorerHair(c,h,d,look.hairColor);return;}
        if (
          gear.head &&
          ITEMS[gear.head]?.style !== "circlet" &&
          ITEMS[gear.head]?.coversHair !== false &&
          c.save &&
          c.rect &&
          c.clip
        ) {
          c.save();
          c.beginPath();
          c.rect(h.x-8,h.y-4,16,20);
          // Match the rectangle's winding so mirrored openings UNION with it,
          // rather than cutting a hole out of their overlapping lower area.
          const points=coveredHairOpening(ITEMS[gear.head],d),opening=d>4?points.toReversed():points;
          if(opening.length&&c.moveTo&&c.lineTo){
            opening.forEach(([x,y],i)=>{
              const [dx,dy]=fittedHeadwearPoint(x,y,actor.liveHeadwearFit);
              if(i)c.lineTo(h.x+dx,h.y+dy);else c.moveTo(h.x+dx,h.y+dy);
            });
            c.closePath();
          }
          c.clip();
          if(turnaroundHead)paintHair(h,d,'front');
          else drawNativeHair(c, h, look, d, playerFrame(actor,time,model), playerAction(actor),'front');
          c.restore();
        } else paintHair(h,d,'front');
      },d));
      if(separateEars&&!tuckedEars)drawTurnaroundEars(c,facePoints,d,pal.head,visible,faceLook.face,baldHead);
      if(humanHead&&model.type!=='zombie'){
        if(actor.outfitMannequin)drawBlankExplorerFace(c,h,d);
        else if(turnaroundHead)drawTurnaroundFace(c,facePoints,d,faceLook,visible,baldHead);
        else{
          const faceVisible=sharedBaseEyes?name=>name!=='eyeL'&&name!=='eyeR'&&visible(name):visible;
          drawHumanHead(c,facePoints,d,pal.head,faceLook,faceVisible,true,pal.outline,'face');
          if(sharedBaseEyes)drawDefaultExplorerEyes(c,facePoints,d,faceLook,visible);
        }
      }
      if(humanHead&&faceLook?.face==='old')drawAgeLines(c,facePoints,d,faceLook.skin);
      if(actor.id==='greyhaven-dracula')drawCountFace(c,facePoints,d);
      if(humanHead)drawHarryFace(c,facePoints,d,faceLook);
      if(actor.trainPassengerStyle)drawTrainPassengerMustache(c,facePoints,d,actor.trainPassengerStyle);
      if(humanHead&&faceLook?.facialHair==='wizardbeard')drawMerlinBeard(c,facePoints.head,d,merlinBeardFrame(actor,time),
        actor.rasputinBeard?{ink:'#33402b',shadow:'#4b7035',base:'#71a63e',light:'#a1d95b'}:null);
      if(actor.appearance?.trainConductor)drawConductorMoustache(c,facePoints,d);
      if(actor.appearance?.trainConductor||actor.appearance?.trainTicketSeller)drawConductorCap(c,h,d);
      if(model.type==='zombie')drawZombieFace(c,facePoints,d,actor,time,visible);
      if(actor.previewHat){
        // Separate the opening from the overlying shell, even for dark
        // hair and lining where a color threshold cannot find the rim.
        const hood=c.__unlined&&actor.previewHat.endsWith('_hood');
        const stamp=c.__assembledLayer||c.__partPass;
        if(hood)stamp?.('Head opening',p);
        headLayer(c,h,d,actor.previewHat,false);
        if(hood)stamp?.('Hood rim',p);
      }
       // Hair is cosmetic and sits beneath head equipment.
      if (gear.head&&!boneHead)
        wear("head", h, () => {
          const enlarged=nativeSkeleton&&model.nativeSkeletonRevision===2&&!model.wearables?.[gear.head]?.[d];
          if(enlarged){c.save();c.translate(h.x,h.y);c.scale(1.3,1.3);c.translate(-h.x,-h.y);}
          if(actor.succubusHumanoidNative&&gear.head==='succubus_horns')drawVelvetHorns(c,h,d);
          else if(gear.head==='armored_archer_cap')drawArmoredArcherCap(c,h,d);
          else if(actor.forestDarkSpirit)drawGhostHood(c,h,d,true);
          else if(gear.head==='one_eyed_willy_eyepatch')
            drawWillyEyepatch(c,h,d,visible('eyeL')?facePoints.eyeL:null);
          else if (!directionalHelmet(c, gear.head, h, d, cosmetics,time,
            ITEMS[gear.head]?.style==='witch' ? actor.witchHatMotion ?? playerWitchHatMotion(actor,time,model,d) : undefined))
            drawItem(c, gear.head, h.x, h.y - 2, 14, cosmetics.dye);
          if(enlarged)c.restore();
        },d);
      if(actor.arcadeFelix&&!gear.head)drawFelixBeanie(c,h,d);
      if(model.type==='skeleton_wizard'&&(!gear.head||boneHead))drawSkeletonWizardHat(c,h,d,actor.witchHatMotion??playerWitchHatMotion(actor,time,model,d));
      if(actor.nativeDeckhand&&(!gear.head||boneHead))drawDeckhandHeadwear(c,h,d,actor);
      if(albumKit&&!gear.head)albumHead(c,h,d,albumKit);
      if(actor.brinebellCostume&&!gear.head)drawBrinebellHeadgear(c,h,d,actor.brinebellCostume);
      if(actor.greyhavenCostume==='robin'&&!gear.head)drawGreyhavenRobinCap(c,h,d);
      if(actor.easterCostume&&!gear.head)drawEasterRibbon(c,h,d,actor.easterCostume);
      if(actor.halloweenCostume&&!gear.head)drawHalloweenHeadwear(c,h,d,actor.halloweenCostume);
      if(actor.holidayVisitor&&!gear.head)drawHolidayVisitorHead(c,h,d,actor.holidayVisitor,time,actor.caroling,actor.speechMouth);
      if(actor.trainPassengerStyle&&!gear.head)drawTrainPassengerHat(c,h,d,actor.trainPassengerStyle);
      if(ITEMS[gear.head]?.spectralEyes)drawGhostEyes(c,facePoints,d,time,actor,visible,curseEyeColor);
      if(humanHead&&costume)drawReedwatchHead(c,h,d,costume);
      if(actor.divinationCostume)drawTrelawneySpectacles(c,facePoints,headDirection,visible);
      else if(turnaroundHead)drawTurnaroundGlasses(c,facePoints,d,faceLook,visible,baldHead);
      else drawFaceAccessories(c,facePoints,d,faceLook,visible);
      },model.joints.head.editor?.baseScale,headArtFit));
    },
    "Head and headwear",
    ["head","eyeL","eyeR","earL","earR","nose","mouth"],
  );
  if(actor.winterResident)queue.at(-1).attachmentOrder={anchors:['Head shape','Town visitor coat'],behind:false};
  else if(human)queue.at(-1).attachmentOrder={anchors:fullRobe&&look?.facialHair==='wizardbeard'
    ? ['Head shape','Robe skirt'] : ['Head shape'],behind:false};
  if(model.type==='zombie')add(p.chest.depth+.2,()=>drawZombieRags(c,p,d,actor),'Tattered cloth',['chest','pelvis']);
  if (itemKind(gear.hand1) === "bow")
    add(
      p.handL.depth + 0.6,
      () => {
        rotateJoint('handL',p.handL,()=>wear("hand1", p.handL, () => {
          const hand = p.handL;
          const style=ITEMS[gear.hand1]?.style,material=gearPalette(gear.hand1);
          const length=style==='longbow'?12:10;
          const facing=d>0&&d<4?-1:1,bulge=(d===2||d===6)?3:5;
          let top = { x: hand.x + facing, y: hand.y - length },
            mid = { x: hand.x + facing*bulge, y: hand.y },
            bottom = { x: hand.x + facing, y: hand.y + length };
          const action=equipmentPose.action,aimed=['draw','ranged'].includes(action),t=equipmentPose.frame/(model.clips[action]?.length-1||1);
          const bowDirection=visualDirection??d,bansheeBow=gear.hand1==='banshee_bow';
          const aimedBow=()=>bansheeBow?bansheeBowPose(hand,bowDirection,length,false):bowRigGeometry(hand,bowDirection,length,false);
          const carriedBow=weight=>{
            const original=bansheeBow?bansheeBowPose(hand,bowDirection,length,true):bowRigGeometry(hand,bowDirection,length,true);
            return actor.greyhavenCostume==='robin'&&weight>0
              ? blendBowHold(original,greyhavenIdleBow(hand,bowDirection,length),weight) : original;
          };
          if(model.combatRevision===4||!aimed){
            ({top,mid,bottom}=aimed?aimedBow():carriedBow(greyhavenRest));
          }
          if(!actor.animationAction&&Number.isFinite(actor.bowAimBlend)&&['idle','walk','run','draw','ranged'].includes(action)){
            const idleWeight=aimed&&actor.greyhavenCostume==='robin'&&!actor.moving
              ? greyhavenIdleWeight({...actor,attack:0,charge:0,bowAiming:false},'idle') : greyhavenRest;
            ({top,mid,bottom}=blendBowHold(carriedBow(idleWeight),aimedBow(),actor.bowAimBlend));
          }
          const aimLength=Math.hypot(actor.faceX||0,actor.faceY||0)||1,aimX=(actor.faceX||0)/aimLength,aimY=(actor.faceY||0)/aimLength;
          const nock=bansheeBow&&aimed?{x:p.handR.x,y:p.handR.y}:{x:hand.x-aimX*6,y:hand.y-aimY*6};
          const stringHand=aimed?nock:model.combatRevision===4?{x:(top.x+bottom.x)/2,y:(top.y+bottom.y)/2}:p.handR;
          if (!drawRefinedBow(c,gear.hand1,{top,mid,bottom,stringHand})) {
            // Smooth laminated limbs, not the old two straight segments forming a V.
            const curve=(a,b)=>{
              const control={x:mid.x+(a.x-mid.x)*.72,y:mid.y+(a.y-mid.y)*.18};
              let last=a;
              if(style==='umbra'){
                for(let i=1;i<=8;i++){const t=i/8,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};limb(c,last,next,3.3,'#211d2a');last=next;}
                last=a;for(let i=1;i<=8;i++){const t=i/8,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};limb(c,last,next,2.1,'#6a2c73');last=next;}
                last=a;for(let i=1;i<=8;i++){const t=i/8,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};limb(c,last,next,1.2,'#d744d2');last=next;}
                return;
              }
              for(let i=1;i<=8;i++){const t=i/8,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};
                limb(c,last,next,3,material.ink);last=next;}
              last=a;for(let i=1;i<=8;i++){const t=i/8,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};limb(c,last,next,1.5,material.light);last=next;}
            };
            curve(top,mid);curve(bottom,mid);
            const bowString=style==='umbra'?'#37233d':'#dfd8b4';
            limb(c, top, stringHand, 0.7, bowString);
            limb(c, stringHand, bottom, 0.7, bowString);
            limb(c,{x:mid.x,y:mid.y-2},{x:mid.x,y:mid.y+2},2,style==='umbra'?'#302235':material.leather);
            if(style==='umbra'){
              limb(c,{x:mid.x,y:mid.y-1},{x:mid.x,y:mid.y+1},1,'#bf55c8');
              pixel(mid.x-1,mid.y-1,1,1,'#f06be4');
            }
            if(style==='winged'||style==='recurve') {
              limb(c,top,{x:top.x+facing*3,y:top.y-2},2,material.light);
              limb(c,bottom,{x:bottom.x+facing*3,y:bottom.y+2},2,material.light);
            }
            if(ITEMS[gear.hand1]?.bansheeGear){
              for(const tip of [top,bottom]){limb(c,{x:tip.x-facing*2,y:tip.y-2},{x:tip.x+facing*3,y:tip.y+2},1,material.shine);}
              pixel(mid.x-1,mid.y-1,3,3,material.ink);pixel(mid.x,mid.y,1,1,'#9ae5ed');
            }
          }
          if (actor.charge > 0 || sculpted&&aimed&&!(model.combatRevision===4&&action==='ranged'&&t>.1)){
            // Arrow and guide use the world direction, without isometric flattening.
            const v={x:aimX*12,y:aimY*12};
            limb(c,nock,{x:hand.x+v.x,y:hand.y+v.y},1,"#dfc693");
            const tip={x:hand.x+v.x,y:hand.y+v.y};
            ellipse(c,tip.x,tip.y,1.5,1.5,'#dce7df');
            if(actor.charge>0){
              const power=Math.min(1,actor.charge/1.2),pulse=.5+.5*Math.sin(time*(power===1?18:10));
              const radius=power===1?3:1+power+pulse;
              limb(c,{x:tip.x-radius,y:tip.y},{x:tip.x+radius,y:tip.y},1,power===1?'#fff0a2':'#d5eedd');
              limb(c,{x:tip.x,y:tip.y-radius},{x:tip.x,y:tip.y+radius},1,power===1?'#fff0a2':'#d5eedd');
              pixel(tip.x,tip.y,1,1,'#ffffff');
            }
          }
          // Fingers close over the grip instead of being hidden behind the bow.
          pixel(hand.x-1,hand.y-1,3,3,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).base:pal.head);
          pixel(hand.x-1,hand.y+1,2,1,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).dark:pal.headShade);
        }),gear.hand1==='banshee_bow'?0:undefined);
      },
      "Bow",
    );
  if(queue.at(-1)?.id==='Bow')queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:p.handL.depth<p.chest.depth};
  // The loose arrow belongs to the right hand, independently of the bow's
  // left-hand wearable transform and depth. Keep both ends in one local frame.
  if(itemKind(gear.hand1)==='bow'&&['idle','walk','run'].includes(equipmentPose.action)
    &&!(actor.greyhavenCostume==='robin'&&greyhavenRest>0)
    &&count({...actor,inventory:actor.inventory||[]},quiverType({...actor,inventory:actor.inventory||[]}))>0){
    add(p.handR.depth+.6,()=>rotateJoint('handR',p.handR,()=>{
      const hand=p.handR;
      const point=distance=>{
        const v=project([0,distance,0],visualDirection??d);
        return {x:hand.x+v.x,y:hand.y+v.y};
      };
      const tail=point(-4),tip=point(13);
      limb(c,tail,tip,1,'#d8bd80');
      const dx=tip.x-tail.x,dy=tip.y-tail.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
      limb(c,{x:tip.x-ux*3-uy,y:tip.y-uy*3+ux},tip,1,'#e4ece7');
      limb(c,{x:tip.x-ux*3+uy,y:tip.y-uy*3-ux},tip,1,'#9aafb1');
      pixel(hand.x-1,hand.y-1,3,2,gear.gloves?gearPalette(gear.gloves,cosmetics.dye).base:pal.head);
    }),'Held arrow',['handR']);
    queue.at(-1).attachmentOrder={anchors:['Arm R lower','Arm R'],behind:false};
  }

  if(sculpted&&!actor.heldChickenId&&(['mine','woodcut','carry','pickup','found_unique'].includes(propAction)||(propAction==='train_sit'&&actor.interactionArt==='openBook')))add((p.handL.depth+p.handR.depth)/2+.3,()=>{
    const a=p.handR,b=p.handL,mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if(propAction==='mine'||propAction==='woodcut'){
      const length=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/length,uy=(b.y-a.y)/length;
      const tip={x:b.x+ux*8,y:b.y+uy*8},butt={x:a.x-ux*4,y:a.y-uy*4};
      limb(c,butt,tip,3,ink);limb(c,butt,tip,1.5,'#a47c4e');
      const left={x:tip.x-uy*5,y:tip.y+ux*5},right={x:tip.x+uy*5,y:tip.y-ux*5};
      limb(c,left,right,propAction==='mine'?3:5,'#55696b');limb(c,left,right,1,'#c8d4cb');
      pixel(tip.x,tip.y,2,2,'#d5b678');
    }else if(actor.interactionArt!==false){
      const type=propAction==='found_unique'||propAction==='pickup'?actor.pickupItem:typeof actor.carryingItem==='string'?actor.carryingItem:actor.carryingItem?.type;
      if(actor.interactionArt==='wateringCan'){
        drawHeldWateringCan(c,a,b,visualDirection??d,project,actor.waterPlantPour||0,actor.waterPlantTime??time);
      }else if(actor.interactionArt==='openBook'){
        pixel(mid.x-9,mid.y-7,18,8,'#352837');
        pixel(mid.x-8,mid.y-7,7,5,back?'#895b55':'#e6d2a2');
        pixel(mid.x+1,mid.y-7,7,5,back?'#6d535c':'#c5a780');
        pixel(mid.x-1,mid.y-5,2,5,back?'#66465b':'#9d795c');
        pixel(mid.x-7,mid.y-2,6,2,'#895b55');
        pixel(mid.x+2,mid.y-2,5,2,'#704747');
        if(!back){pixel(mid.x-6,mid.y-5,3,1,'#ad8d68');pixel(mid.x+2,mid.y-5,4,1,'#9d795c');}
      }else if(actor.interactionArt==='seedling'){
        pixel(mid.x-4,mid.y-6,8,5,'#422d2b');
        pixel(mid.x-3,mid.y-5,6,3,'#977052');
        pixel(mid.x-1,mid.y-12,2,7,'#597954');
        pixel(mid.x-4,mid.y-11,4,2,'#789747');
        pixel(mid.x+1,mid.y-13,4,3,'#91a85c');
        pixel(mid.x-2,mid.y-4,2,1,'#bc8e60');
      }else if(type==='dry_supply_crate'){
        // Fitted wooden crate held between both articulated hands.
        const x=mid.x-9,y=mid.y-11;
        pixel(x,y,18,15,'#382c25');pixel(x+1,y+1,16,13,'#94613a');
        pixel(x+2,y+2,14,2,'#d7aa62');pixel(x+2,y+11,14,2,'#d7aa62');
        pixel(x+2,y+3,2,8,'#e1bb72');pixel(x+14,y+3,2,8,'#6d482b');
        for(let i=0;i<8;i++)pixel(x+5+i,y+3+i,2,1,'#ce9b58');
        pixel(x+7,y+5,4,4,'#dfc184');pixel(x+8,y+6,2,2,'#42382d');
      }else if(type&&ITEMS[type]){
        const size=propAction==='found_unique'?16:12,scale=size/24,x=mid.x-size/2,y=mid.y-size/2-2;
        // Icon painters may use the full Canvas2D API (e.g. Babblefish's
        // nested save/scale). A fillRect-only adapter could terminate the frame.
        c.save();try{c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);paintItem(c,type);}finally{c.restore();}
      }else{
        pixel(mid.x-5,mid.y-7,10,8,ink);pixel(mid.x-4,mid.y-6,8,6,'#9c7c4c');
        pixel(mid.x-4,mid.y-6,8,1,'#ceb177');pixel(mid.x-1,mid.y-6,2,6,'#594d38');
      }
    }
    for(const q of [a,b]){pixel(q.x-1,q.y-1,3,2,gear.gloves?gearPalette(gear.gloves).base:pal.head);}
  },'Interaction prop');
  if(actor.bicycleRidePose)enqueueBicycleRig(c,actor.bicycleRidePose,project,visualDirection??d,p,queue,add);
  if(actor.interactionArt==='wateringCan'&&queue.at(-1)?.id==='Interaction prop')queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:(p.handL.depth+p.handR.depth)/2<p.chest.depth};
  if(actor.scooterRidePose){
    // Shared rigid grip endpoints are exactly the actual posed hand joints.
    // Place each bar half independently behind its corresponding forearm,
    // while physically forward grips remain visible over the torso in the
    // front view. The rider's own palms (skin/gloves) occlude the metal ends.
    const center={x:(p.handL.x+p.handR.x)*.5,y:(p.handL.y+p.handR.y)*.5,depth:(p.handL.depth+p.handR.depth)*.5};
    for(const side of ['L','R']){
      const hand=p['hand'+side],arm=queue.find(q=>q.id==='Forearm '+side||q.id==='Arm '+side);
      const depth=Math.min((center.depth+hand.depth)*.5,(arm?.depth??hand.depth)-.075);
      add(depth,()=>{
        const cap={x:hand.x+(hand.x-center.x)*.06,y:hand.y+(hand.y-center.y)*.06};
        limb(c,center,cap,4.1,'#332832');limb(c,center,cap,2.5,'#367974');
        const tip={x:center.x+(cap.x-center.x)*.8,y:center.y+(cap.y-center.y)*.8};
        limb(c,{x:tip.x,y:tip.y-.5},{x:cap.x,y:cap.y-.5},1,'#83aaa1');
        if(side==='L')limb(c,center,{x:center.x,y:center.y+2.8},2.5,'#596574');
      },'Scooter grip '+side,['hand'+side]);
    }
  }
  if(sculpted&&actor.tradeGesture){
    const hand=actor.tradeGesture.kind==='satchel'?'handL':'handR';
    add(p[hand].depth+.3,()=>paintTradeProp(pixel,actor.tradeGesture,p.handL,p.handR,d),'Trade prop',[hand]);
    queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:p[hand].depth<p.chest.depth};
  }
  if(actor.fate==='zombie')for(const side of ['L','R']){
    const hand=p['hand'+side],elbow=p['elbow'+side],foot=p['foot'+side];
    add(hand.depth+.65,()=>{
      for(let i=0;i<7;i++){
        const u=i/6;pixel(elbow.x+(hand.x-elbow.x)*u,elbow.y+(hand.y-elbow.y)*u,2,2,i%3?'#b7aa86':'#e6d8ae');
      }
      for(let n=0;n<3;n++)pixel(hand.x-1+n,hand.y+1+(n%2),1,2,'#e1d6af');
    },'Exposed forearm',['elbow'+side,'hand'+side]);
    add(foot.depth+.4,()=>{pixel(foot.x-2,foot.y-1,4,2,'#b4a787');for(let n=0;n<3;n++)pixel(foot.x-2+n*2,foot.y+1,1,2,'#e1d6af');},'Exposed foot',['foot'+side]);
  }
  if(actor.mapleTailoring)add(p.chest.depth+.38,()=>mapleTailoring(c,p,d,actor.mapleTailoring),'Western tailoring',['chest','pelvis']);
  if(actor.appearance?.trainConductor||actor.appearance?.trainTicketSeller)add(p.chest.depth+.35,()=>drawConductorDetails(c,p,d),'Conductor uniform',['chest','neck']);
  if(ITEMS[gear.back]?.scarf){const colors=ITEMS[gear.back].scarf;add(p.chest.depth+(back?.6:-.6),()=>drawScarfTails(c,positions,d,actor.scarfMotion,colors,project),'Scarf tails',['chest','pelvis']);queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:!back};add(p.chest.depth+.3,()=>drawStudentScarf(c,p,d,colors,true),'Scarf collar',['chest','neck']);queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:false};}
  if(actor.broomMount){add(p.pelvis.depth-.2,()=>drawBroom(c,p,d,actor.broomMount.item?.type,actor.broomMount.artPalette),'Flying broom',['pelvis']);const art=(actor.itemArtItems?.[actor.broomMount.item?.type]||ITEMS[actor.broomMount.item?.type]||ITEMS.flying_broom)?.wornArt?.[d]?.['Flying broom'];if(art?.itemOnly)queue.at(-1).sprite=art;queue.at(-1).attachmentOrder={anchors:['Body and pelvis'],behind:true};}
  if(actor.broomMount&&actor.broomPet&&broomPassengerPainter){add(p.pelvis.depth-.1,()=>broomPassengerPainter(c,actor,p,d,time),'Broom critter passenger',['pelvis']);queue.at(-1).attachmentOrder={anchors:[0,1,7].includes(d)?['Flying broom']:['Flying broom','Body and pelvis','Leg L','Leg R'],behind:false};}
  // Queue-only collection is used to uncover the original body beneath edited
  // equipment. It does not paint, change joints, or mutate authored rig data.
  if((actor.id==='greyhaven-dracula'||actor.kind==='skeleton_boss')&&!actor.rigOverride&&['nightcourt_cloak','skeleton_king_cloak'].includes(gear.cape)&&
    !model.wearables?.[gear.cape]?.[d]&&!model.renderOrder?.[d]?.length)orderCountLayers(queue,d);
  if(actor._collectItemBody){actor._collectItemBody(queue,p);return p;}
  const itemEntries=Object.entries(gear).map(([slot,id])=>({slot,id,layers:(actor.itemArtItems?.[id]||ITEMS[id])?.wornArt?.[slot==='head'?headDirection:d]||{}}));
  const isolated=itemEntries.filter(e=>Object.values(e.layers).some(s=>s?.itemOnly));
  let drawQueue=queue;
  if(isolated.length){
    const equipment={...actor.equipment},cosmetics={...actor.field?.cosmetics};
    for(const e of isolated){equipment[e.slot]=null;if(cosmetics[e.slot]===e.id)cosmetics[e.slot]=null;}
    let body=[];drawPlayer(c,{...actor,equipment,field:{...actor.field,cosmetics},_isolatedHeadwear:!!gear.head,_collectItemBody:parts=>body=parts},time,model,suppliedPose||playerPose(actor,time,model),restModel);
    drawQueue=body.slice();
    for(const e of isolated)for(const [id,sprite]of Object.entries(e.layers))if(sprite.itemOnly){
      const native=queue.find(p=>p.id===id),base=body.find(p=>p.id===id),bone=sprite.bone||native?.bone||native?.bones?.[0]||'chest';
      drawQueue.push({id:'Item '+e.id+' · '+id,bone,bones:[bone],sprite,headwearFit:e.slot==='head'?actor.liveHeadwearFit:null,depth:(native?.depth??base?.depth??p[bone]?.depth??0)+.0001,attachmentOrder:base?{anchors:[id],behind:false}:native?.attachmentOrder});
    }
  }
  const legacyItemSprites=Object.assign({},...itemEntries.map(e=>Object.fromEntries(Object.entries(e.layers).filter(([,s])=>!s?.itemOnly))));
  const previousDetail=c.__humanoidDetail,previousMaterials=c.__humanoidMaterials;
  c.__humanoidDetail=human&&humanoidArtAvailable(c)&&!c.__legacyHumanoid;
  if(c.__humanoidDetail){
    const materials=new Map();
    for(const [color,kind] of [[pal.head,'skin'],[pal.headShade,'skin'],[pal.body,'cloth'],[pal.bodyShade,'cloth'],[pal.arms,'cloth'],[pal.armShade,'cloth'],[pal.legs,'cloth'],[pal.legShade,'cloth'],[look?.shoes,'leather']])materials.set(color,materialIndex(null,kind));
    for(const [slot,id]of Object.entries(gear))if(ITEMS[id])for(const color of Object.values(gearPalette(id,cosmetics.dye)))if(color!=='#302b2b')materials.set(color,materialIndex(id,['head','shoulders','chest','hand1','hand2'].includes(slot)?'metal':'leather'));
    c.__humanoidMaterials=materials;
  }
  if(sleeping&&defaultCoat)drawQueue=sleepLayers(drawQueue,p,d,c,baseMaterials);
  const fallOrder=actor.reviewFall?.order;
  if(hasRobePanels(c.__kit)&&!fallOrder&&!sleeping){
    const panel=drawQueue.find(part=>part.id==='Body and pelvis');
    if(panel)panel.robePanel=true;
  }
  if(fallOrder)drawQueue=drawQueue.map(part=>({...part,attachmentOrder:null,depth:fallOrder.indexOf(part.id)}));
  // Optional isolated part pass used by the comparison site's depth mask.
  if(c.__partPass)for(const part of drawQueue){
    const paint=part.fn;
    if(paint)part.fn=()=>{paint();c.__partPass(part.id,p)};
  }
  // Stable native attachment side around all eight facings. Near grips
  // layer over the cuirass, far grips stay behind the hood/torso. The tip
  // geometry above keeps the crystal clear without moving the actual hand.
  for(const side of ['L','R']){
    if(gear[side==='R'?'hand1':'hand2']!=='frost_archmage_staff')continue;
    const staff=drawQueue.find(part=>part.id==='Held item '+side);if(!staff)continue;
    const near=d===0||d>0&&d<4&&side==='R'||d>4&&side==='L';
    const headLayers=['Head shape','Head and headwear','Hair / nape and accessory'];
    staff.attachmentOrder={anchors:['Body and pelvis','Arm '+side,'Upper arm '+side,'Forearm '+side],behind:!near};
    if(near)staff.finalOverlays=headLayers;
    else staff.finalOccluders=['Body and pelvis',...headLayers];
  }
  if(actor.kind==='skeleton_caster'||model.type==='skeleton_wizard')for(const side of ['L','R']){
    if(itemKind(gear[side==='R'?'hand1':'hand2'])!=='staff')continue;
    const staff=drawQueue.find(part=>part.id==='Held item '+side);if(!staff)continue;
    const near=d===0||d>0&&d<4&&side==='R'||d>4&&side==='L';
    const head=['Head shape','Head and headwear','Hair / nape and accessory'];
    staff.attachmentOrder={anchors:['Body and pelvis','Arm '+side,'Upper arm '+side,'Forearm '+side],behind:!near};
    if(near)staff.finalOverlays=head;else staff.finalOccluders=['Body and pelvis',...head];
  }
  if(model.type==='zombie'&&!fallOrder&&!actor.ragdollPose||actor.succubusHumanoidNative&&!fallOrder&&!actor.ragdollPose){
    const sideNear=side=>Math.abs(Math.sin(d*Math.PI/4))<.1?d===0:(side==='R'?1:-1)*Math.sin(d*Math.PI/4)>0;
    const body=drawQueue.find(part=>part.id==='Body and pelvis');
    if(body){const paint=body.fn;body.fn=()=>{paint(); // connect neck to actual underside of native head
      const top={x:p.head.x,y:p.head.y+3},base={x:p.chest.x,y:p.chest.y-1};
      limb(c,base,top,actor.succubusHumanoidNative?4.4:3.6,pal.headShade);limb(c,base,{x:top.x-.25,y:top.y},actor.succubusHumanoidNative?3.1:2.5,pal.head);
    };}
    for(const part of drawQueue){const arm=/^(?:Arm|Upper arm|Forearm) ([LR])$/.exec(part.id);
      if(arm){const side=arm[1],near=sideNear(side),upper='Upper arm '+side;const anchors=part.id.startsWith('Forearm')&&drawQueue.some(q=>q.id===upper)?[upper]:near&&model.type==='zombie'?['Body and pelvis','Tattered cloth']:['Body and pelvis'];part.attachmentOrder={anchors,behind:anchors[0]!==upper&&!near};part.finalOccluders=[...new Set([...(part.finalOccluders||[]),'Head shape','Head and headwear'])];}
      if(model.type==='zombie'&&part.id==='Tattered cloth')part.attachmentOrder={anchors:['Body and pelvis'],behind:false};
      if(actor.succubusHumanoidNative&&/^Wing [LR]$/.test(part.id))part.attachmentOrder={anchors:['Body and pelvis','Cape'],behind:!(d>=3&&d<=5)};
    }
  }
  if(actor.rainwrightDirectionalOrder){
    // Direction is stable while walking; wrist swing must not flip the
    // entire long staff in and out of the silhouette every other frame.
    const staff=drawQueue.find(part=>part.id==='Held item R'),far=[4,5,6,7].includes(d);
    if(staff){
      staff.attachmentOrder={anchors:['Body and pelvis','Arm R','Upper arm R','Forearm R'],behind:far};
      staff.finalOccluders=far?['Body and pelvis','Head shape','Head and headwear']:['Head and headwear'];
    }
    // Both mantles are below the native faceplate in front/oblique views,
    // while rear collar still has its existing ordinary layer contract.
    if(d===0||d===1||d===7)for(const part of drawQueue)if(/^(Arm|Upper arm|Forearm) [LR]$/.test(part.id))
      part.finalOccluders=[...new Set([...(part.finalOccluders||[]),'Head and headwear'])];
  }
  try{paintLayers(drawQueue, model, d, c, p,!!fallOrder||!!actor.scooterRidePose||!!actor.bicycleRidePose||!!actor.rainwrightDirectionalOrder||model.type==='zombie'||!!actor.succubusHumanoidNative||itemKind(gear.hand1)==='bow',legacyItemSprites,sharedHead,
    actor.collectHeldTorch?order=>{torchLayerOrder=order;}:undefined);}
  finally{c.__humanoidDetail=previousDetail;c.__humanoidMaterials=previousMaterials;}
  if(scuff)drawScuffDust(c,scuff,positions.footR,project,visualDirection??d);
  if(blankExplorer)drawHeroTorso(c,p,d,ITEMS[gear.chest]?.artColor||'#858f90',pal.head,back,true);
  if (!human) wearableDetails(c, p, {}, look, d, time, cosmetics);
  if(salvaging){
    if(actor.salvageHold?.type&&!actor.salvageHold.latched)drawItem(c,actor.salvageHold.type,(p.handL.x+p.handR.x)/2,(p.handL.y+p.handR.y)/2,10);
    for(const [index,hand] of [p.handL,p.handR].entries())drawParticleEffect(c,actor.salvageFinish>0?'salvage-burst':'salvage-hands',hand.x,hand.y,actor.salvageFinish>0?.3-actor.salvageFinish:actor.salvageHold?.elapsed||time,index+17);
  }
  return p;
}
export function descendants(model, joint) {
  return Object.keys(model.joints).filter((n) => {
    let cur = n;
    while (cur) {
      if (cur === joint) return true;
      cur = model.joints[cur].parent;
    }
    return false;
  });
}
export function setJointKey(model, clipName, frame, joint, position) {
  const c = model.clips[clipName];
  frame = Math.max(0, Math.min(c.length - 1, Math.round(frame)));
  let key = c.keys.find((k) => k.frame === frame);
  if (!key) {
    key = { frame, joints: {} };
    c.keys.push(key);
    c.keys.sort((a, b) => a.frame - b.frame);
  }
  key.joints[joint] = position.map(
    (v, i) => v - model.joints[joint].position[i],
  );
}
