import {drawNightStalkerPanther} from './night-stalker-panther.mjs';
import {drawBurrowerPixels} from './burrower-pixels.mjs';
import {drawCarrionPackNative} from './scavenger-crawler-art.mjs';
import {MYSTERY_DOG_RIG,sampleMysteryDogPose} from './mystery-dog-motion.mjs';
import {wildDrinkPose} from './wild-drink-pose.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {fitHerdRig} from './herd-motion.mjs';
import {creatureRenderSize} from './render-settings.mjs';
import {drawZebraPixels} from './herd-pixels.mjs';
import {drawPurpleBloom} from './purple-bloom.mjs';
import {drawWerewolfPixels} from './werewolf-pixels.mjs';
import {werewolfRenderPose} from './werewolf-motion-refine.mjs';
import {ensureWerewolfTail} from './werewolf-tail-rig.mjs';
import {drawScorpionBossPixels} from './scorpion-boss-pixels.mjs';
import {scorpionBossRenderPose} from './scorpion-boss-motion.mjs';
import {drawChickenPixels} from './chicken-pixels.mjs';
import {drawSquashlingPixels} from './squashling.mjs';
import { poseAt, projectPoint, facingIndex, ellipse, limb, validateMotion } from './player-motion.mjs';
import { paintLayers } from './render-order.mjs';
import { ITEMS, itemKind, SAFARI_HUNTER_SET } from './items.mjs';
import { directionalHelmet, wearableDetails } from './wearable-art.mjs';
import { drawItem } from './item-art.mjs';
import {flowerDefaults,upgradeFlowerMotion,drawCarnivorous} from './carnivorous-art.mjs';
import {applyWowCreatureMotion,upgradeWowCreatureMotion} from './wow-creature-transfer.mjs';
import {drawElephantPixels} from './elephant-pixels.mjs';
import {ravenPelicanDefaults,upgradeRavenPelican} from './pelican-raven.mjs';
import {drawPelicanPixels} from './pelican-pixels.mjs';
import {requestedCreatureDefaults,upgradeRequestedCreature} from './requested-creature-transfer.mjs';
import {drawFoxPixels} from './fox-pixels.mjs';
import {ensureFoxSwipe,FOX_KINDS} from './fox-attack-motion.mjs';
import {defaultForestFoxMotion,activeVixenLeap} from './forest-fox-rig.mjs';
import {drawForestFoxPixels} from './forest-fox-pixels.mjs';
import {defaultReedSharkFieldMotion,drawReedSharkFieldPixels} from './reed-shark-field-art.mjs';
import {humanoidBaseMaterials} from './default-explorer-art.mjs';
import {drawTurnaroundArm,drawTurnaroundLeg,drawTurnaroundSkull,drawTurnaroundTorso} from './explorer-turnaround-art.mjs';

export const HUNTER_EQUIPMENT = Object.freeze({ ...SAFARI_HUNTER_SET, hand1: 'rifle', hand2: null });

// Positions and key deltas are absolute, as in the Animation Studio pose format.
// Every factory call owns its joints, clips, palette and optional sprite layers.
export const NIGHT_KINDS = ['carnivorous_flower', 'night_stalker', 'burrower', 'mimic_vine', 'poison_pod', 'carrion_pack', 'hunter', 'elephant', 'zebra', 'pelican','fox','squashling','chicken','scorpion_boss','werewolf','forest_fox','reed_shark_field'];
export const STAMPEDE_KINDS = ['elephant', 'zebra', 'pelican'];
export const nightRigLabels = {
  forest_fox:'Forest fox / NPC 36512',
  reed_shark_field:'Reed shark / wheat prowler',
  carnivorous_flower: 'Carnivorous flower / rooted jaws', night_stalker: 'Night stalker / crouching predator',
  burrower: 'Burrower / segmented ambusher', mimic_vine: 'Mimic vine / grasping tendril',
  poison_pod: 'Poison pod / spore sacs', carrion_pack: 'Carrion pack / scavenger',
  werewolf:'Werewolf / Nightbane rig',scorpion_boss:'Scorpion matriarch / desert boss',chicken:'Chicken / pecking wildlife',squashling:'Sinister pumpkin / walking vines',fox: 'Copper fox / native pixel rig', hunter: 'Hunter / safari rifle', elephant: 'Elephant / stampede', zebra: 'Zebra / stampede', pelican: 'Pelican / stampede',
};
const actions = {
  carnivorous_flower: ['sway', 'grab', 'mouth', 'wilt'], night_stalker: ['crouch', 'stalk', 'pounce', 'retreat'],
  burrower: ['underground', 'emerge', 'bite', 'burrow'], mimic_vine: ['wrap', 'grab', 'cut', 'retract'],
  poison_pod: ['swell', 'spit', 'burst', 'wilt'], carrion_pack: ['stalk', 'bite', 'feed', 'retreat'],
  hunter: ['aim', 'shoot', 'reload', 'retreat'], elephant: ['charge', 'trumpet'], zebra: ['charge', 'rear'], pelican: ['charge', 'fly', 'flap'],fox:['stalk','bite','retreat','jump','swim','dive'],squashling:['awaken'],chicken:['peck'],werewolf:['howl','pounce'],scorpion_boss:['pincer','sting'],
};
const plantKinds = ['carnivorous_flower', 'mimic_vine', 'poison_pod'];
function skeleton(kind) {
  const q = {
    pelvis: ['', 0, -9, 14], chest: ['pelvis', 0, 7, 17], neck: ['chest', 0, 14, 21], head: ['neck', 0, 20, 22],
    jaw: ['head', 0, 25, 18], eyeL: ['head', -3, 23, 24], eyeR: ['head', 3, 23, 24],
    earL: ['head', -5, 17, 28], earR: ['head', 5, 17, 28],
    tailBase: ['pelvis', 0, -17, 15], tailMid: ['tailBase', 1, -25, 13], tailTip: ['tailMid', 3, -33, 16],
  };
  for (const [side, s] of [['L', -1], ['R', 1]]) Object.assign(q, {
    ['shoulder' + side]: ['chest', s * 6, 8, 15], ['elbow' + side]: ['shoulder' + side, s * 7, 11, 7],
    ['frontPaw' + side]: ['elbow' + side, s * 7, 15, 1], ['hip' + side]: ['pelvis', s * 6, -9, 12],
    ['knee' + side]: ['hip' + side, s * 7, -14, 6], ['rearPaw' + side]: ['knee' + side, s * 7, -10, 1],
  });
  if (plantKinds.includes(kind)) {
    const spec = { pelvis: ['', 0, 0, 1], stem1: ['pelvis', 0, 0, 9], stem2: ['stem1', 0, 1, 17],
      neck: ['stem2', 0, 2, 25], head: ['neck', 0, 4, 31], jawTop: ['head', 0, 7, 35], jawBottom: ['head', 0, 7, 26],
      leafL: ['stem1', -13, 0, 6], leafR: ['stem1', 13, 0, 6], eyeL: ['head', -4, 9, 33], eyeR: ['head', 4, 9, 33] };
    if (kind === 'mimic_vine') for (let i = 0; i < 7; i++) {
      const angle = i * .8, radius = 12 - i;
      spec['tendril' + i] = [i ? 'tendril' + (i - 1) : 'stem2', Math.sin(angle) * radius, 5 + Math.cos(angle) * radius, 17 + i];
    }
    if (kind === 'poison_pod') for (const [side, s] of [['L', -1], ['R', 1]]) spec['sac' + side] = ['head', s * 9, 3, 23];
    return spec;
  }
  if (kind === 'burrower') {
    const spec = { pelvis: ['', 0, -13, 4], head: ['pelvis', 0, 9, 10], jaw: ['head', 0, 14, 5],
      eyeL: ['head', -3, 12, 12], eyeR: ['head', 3, 12, 12], clawL: ['head', -10, 14, 3], clawR: ['head', 10, 14, 3] };
    for (let i = 0; i < 6; i++) spec['segment' + i] = [i ? 'segment' + (i - 1) : 'pelvis', 0, 5 - i * 5, 7 - i * .6];
    return spec;
  }
  if (kind === 'hunter' || kind === 'pelican' || kind==='squashling'||kind==='chicken'||kind==='werewolf') {
    const spec = { pelvis: ['', 0, -1, 14], chest: ['pelvis', 0, 0, 24], neck: ['chest', 0, 1, 29], head: ['neck', 0, 3, 34],
      eyeL: ['head', -2, 7, 35], eyeR: ['head', 2, 7, 35] };
    for (const [side, s] of [['L', -1], ['R', 1]]) Object.assign(spec, {
      ['hip' + side]: ['pelvis', s * 4, 0, 14], ['knee' + side]: ['hip' + side, s * 4, 2, 7], ['foot' + side]: ['knee' + side, s * 4, 5, 1],
      ['shoulder' + side]: ['chest', s * 7, 0, 25], ['elbow' + side]: ['shoulder' + side, s * 9, 5, 20], ['hand' + side]: ['elbow' + side, s * 6, 11, 22],
    });
    if (kind === 'hunter') Object.assign(spec, { hat: ['head', 0, 2, 40], rifleStock: ['handR', 5, 7, 23], rifleMuzzle: ['rifleStock', -3, 31, 24] });
    else Object.assign(spec, { beak: ['head', 0, 24, 31], pouch: ['head', 0, 15, 25], wingTipL: ['shoulderL', -23, -7, 23], wingTipR: ['shoulderR', 23, -7, 23], tailTip: ['pelvis', 0, -14, 16] });
    return spec;
  }
  if (kind === 'elephant') {
    for (const v of Object.values(q)) { v[1] *= 1.35; v[2] *= 1.15; if (v[3] > 2) v[3] *= 1.25; }
    q.earL=['head',-15,13,26];q.earR=['head',15,13,26];
    q.eyeL=['head',-6,24,31];q.eyeR=['head',6,24,31];
    Object.assign(q, { trunkBase: ['head', 0, 29, 22], trunkMid: ['trunkBase', 0, 34, 15], trunkTip: ['trunkMid', 0, 39, 9],
      tuskL: ['head', -7, 35, 21], tuskR: ['head', 7, 35, 21] });
  }
  if (kind === 'zebra') { q.head[3] += 7; q.neck[3] += 4; q.earL[3] += 8; q.earR[3] += 8; q.jaw[3] += 7; q.eyeL[3] += 7; q.eyeR[3] += 7; }
  if (kind === 'carrion_pack') { q.chest[3] += 3; q.head[3] -= 4; q.jaw[3] -= 4; q.tailTip = ['tailMid', 1, -28, 7]; }
  return q;
}
const colors = {
  carnivorous_flower: ['#568447', '#294830', '#f4c747', '#a63837', '#fff1c7'],
  night_stalker: ['#343a52', '#191e32', '#68708a', '#505771', '#a3e8bc'],
  burrower: ['#93674e', '#483b38', '#ca9970', '#c17d65', '#f4dca8'],
  mimic_vine: ['#547c45', '#273f32', '#a3b664', '#70934c', '#c2cc83'],
  poison_pod: ['#7b8e3f', '#3b512e', '#bbd365', '#935dae', '#e6ed8b'],
  carrion_pack: ['#9a8060', '#51433c', '#cab28b', '#775c51', '#ead8ab'],
  hunter: ['#a79462', '#5b523d', '#d7c58a', '#bf906a', '#424e50'],
  elephant: ['#879594', '#4d6061', '#b4beba', '#9aa5a2', '#f4e7ba'],
  zebra: ['#e6e4cc', '#353c40', '#fff3d9', '#6b7774', '#262f36'],
  pelican: ['#e8e5ce', '#7a8d93', '#fff8e6', '#e6bb68', '#f6d887'],
  werewolf:['#576178','#333b4d','#8991a4','#bcab86','#e7bd64'],
  scorpion_boss:['#b58b50','#6e543c','#dfbc7e','#8e6bad','#e7d78b'],
  chicken:['#e4e3cc','#889a8d','#fff4d8','#d6a14d','#b23e3b'],
  squashling:['#60733b','#354c2e','#8d9c4d','#d97827','#ffd974'],
  fox:['#c76b32','#713d30','#ed9a4c','#f4e1bb','#71b75b'],
};
function keys(kind, action, spec) {
  return Array.from({ length: 8 }, (_, frame) => {
    const t = frame / 7, phase = frame * Math.PI / 4, wave = Math.sin(phase), pulse = Math.sin(t * Math.PI);
    const j = Object.fromEntries(Object.keys(spec).map(n => [n, [0, 0, 0]]));
    const move = (names, x, y, z) => { for (const n of names) if (j[n]) j[n] = [j[n][0] + x, j[n][1] + y, j[n][2] + z]; };
    const all = Object.keys(j), upper = all.filter(n => !/^(foot|frontPaw|rearPaw|knee|hip)/.test(n));
    const walking = ['walk', 'run', 'charge', 'stalk', 'retreat'].includes(action);
    if (plantKinds.includes(kind)) {
      const wilt = ['wilt', 'death', 'cut'].includes(action) ? t : action === 'retract' ? t * .8 : 0;
      for (const n of all.filter(n => n !== 'pelvis')) {
        const height = spec[n][3]; j[n] = [wave * height / 18, 0, -wilt * Math.max(0, height - 2)];
      }
      const reach = ['grab', 'attack'].includes(action) ? pulse * 17 : 0;
      move(['neck', 'head', 'jawTop', 'jawBottom', 'eyeL', 'eyeR'], 0, reach, -reach * .35);
      const gape = action === 'mouth' ? 5 * (1 + wave) : ['grab', 'attack'].includes(action) ? 7 * (1 - t) : 1 + wave;
      j.jawTop[2] += gape; j.jawBottom[2] -= gape;
      if (kind === 'mimic_vine') for (let i = 0; i < 7; i++) {
        const n = 'tendril' + i, wrap = action === 'wrap', angle = i * .95 + t * Math.PI;
        if (wrap) j[n] = [Math.cos(angle) * 10 - spec[n][1], 18 + Math.sin(angle) * 8 - spec[n][2], i * 2 + 8 - spec[n][3]];
        else { j[n][0] += Math.sin(phase - i * .5) * 3; j[n][1] += reach * i / 6; }
        if (action === 'retract') j[n] = j[n].map((v, axis) => v - spec[n][axis + 1] * t * .65);
      }
      if (kind === 'poison_pod') {
        const swell = action === 'swell' ? t * 5 : action === 'burst' ? pulse * 14 : wave;
        move(['sacL'], -swell, 0, swell * .4); move(['sacR'], swell, 0, swell * .4);
        if (action === 'spit' || action === 'attack') move(['head', 'jawTop', 'jawBottom'], 0, pulse * 10, pulse * 3);
      }
    } else if (kind === 'burrower') {
      const height = action === 'underground' ? 0 : action === 'emerge' ? t : ['burrow', 'death'].includes(action) ? 1 - t : 1;
      for (const n of all) j[n][2] = -(1 - height) * (spec[n][3] + 3);
      for (let i = 0; i < 6; i++) j['segment' + i][0] = Math.sin(phase - i * .7) * 2;
      if (action === 'bite' || action === 'attack') { move(['head', 'eyeL', 'eyeR', 'jaw', 'clawL', 'clawR'], 0, pulse * 10, pulse * 6); j.jaw[2] -= pulse * 6; }
    } else {
      move(upper, 0, 0, walking ? Math.abs(wave) * 1.4 : wave * .35);
      if(action==='jump'){
        move(all,0,pulse*7,pulse*6);
        move(['frontPawL','frontPawR','footL','footR'],0,-pulse*5,pulse*7);
        move(['rearPawL','rearPawR'],0,pulse*4,pulse*5);
      }
      if(action==='swim'||action==='dive'){
        const paddle=wave*(action==='dive'?3.2:2.4);
        move(['frontPawL','footL'],0,paddle,Math.abs(paddle));
        move(['frontPawR','footR'],0,-paddle,Math.abs(paddle));
        move(['rearPawL'],0,-paddle*.7,Math.abs(paddle)*.5);
        move(['rearPawR'],0,paddle*.7,Math.abs(paddle)*.5);
        if(action==='dive')move(['head','neck','chest'],0,2,-3);
      }
      if (walking) for (const [side, sign] of [['L', 1], ['R', -1]]) {
        const stride = wave * sign * (action === 'stalk' ? 2 : action === 'walk' ? 3 : 6) * (action === 'retreat' ? -1 : 1);
        move(['frontPaw' + side, 'foot' + side], 0, stride, Math.max(0, -stride));
        move(['rearPaw' + side], 0, -stride, Math.max(0, stride));
        move(['elbow' + side], 0, stride * .4, 0); move(['knee' + side], 0, -stride * .5, 0);
      }
      move(['tailMid'], wave * 2, 0, 0); move(['tailTip'], Math.sin(phase - .7) * 4, 0, 0);
      if (action === 'crouch' || action === 'stalk') move(upper, 0, -2, -5);
      if (action === 'pounce') { move(all, 0, pulse * 14, pulse * 10); move(['frontPawL', 'frontPawR'], 0, pulse * 7, pulse * 5); }
      if (['bite', 'feed', 'attack'].includes(action) && kind !== 'hunter') {
        move(['neck', 'head', 'jaw', 'eyeL', 'eyeR', 'earL', 'earR'], 0, pulse * 7, -pulse * 5); move(['jaw'], 0, 2, -pulse * 4);
      }
      if (kind === 'hunter') {
        const aiming = ['aim', 'shoot', 'attack'].includes(action), reload = action === 'reload';
        move(['handL', 'handR', 'elbowL', 'elbowR', 'rifleStock', 'rifleMuzzle'], 0, aiming ? 3 : 0, aiming ? 5 : 0);
        if (action === 'shoot' || action === 'attack') move(['handL', 'handR', 'rifleStock', 'rifleMuzzle'], 0, -pulse * 4, pulse);
        if (reload) { move(['handL'], 4 * pulse, -6 * pulse, -4 * pulse); move(['rifleMuzzle'], 0, -5 * pulse, 8 * pulse); }
      }
      if (kind === 'elephant') { move(['trunkMid'], wave * 2, 0, action === 'trumpet' ? pulse * 13 : 0); move(['trunkTip'], wave * 3, -pulse * 3, action === 'trumpet' ? pulse * 25 : 0); }
      if (action === 'rear') move(upper.concat(['frontPawL', 'frontPawR']), 0, -pulse * 8, pulse * 16);
      if (kind === 'pelican') {
        const flying = ['fly', 'flap', 'charge', 'run'].includes(action);
        move(['wingTipL', 'wingTipR'], 0, wave * 3, wave * (flying ? 14 : 2));
        if (action === 'fly') move(all, 0, 0, 8);
      }
      if (action === 'death') for (const n of all) j[n] = [j[n][0] + t * 6, j[n][1], -t * Math.max(0, spec[n][3] - 2)];
    }
    if (action === 'hit' || action === 'hurt') move(all.filter(n => n !== 'pelvis'), Math.sin(t * Math.PI * 3) * 3, -pulse * 3, 0);
    return { frame, joints: j };
  });
}
export function legacyNightMotion(kind) {
  if (!NIGHT_KINDS.includes(kind)) throw Error('Unknown night rig: ' + kind);
  const spec = skeleton(kind), [body, shade, light, face, detail] = colors[kind];
  const clips = [...new Set(['idle', 'walk', 'run', 'attack', 'hit', 'hurt', 'death', ...actions[kind]])];
  const rig={
    version: 1, type: kind, name: nightRigLabels[kind],
    joints: Object.fromEntries(Object.entries(spec).map(([n, [parent, ...position]]) => [n, { parent, position }])),
    palette: { body, shade, light, face, detail, outline: '#202b30', eye: kind === 'night_stalker' ? '#bbffca' : '#f1d889' },
    shape: { bodyWidth: kind === 'elephant' ? 14 : 8, headRadius: kind === 'elephant' ? 9 : plantKinds.includes(kind) ? 10 : 5, limbWidth: kind === 'elephant' ? 7 : 3, tailWidth: 2 },
    visibility: Object.fromEntries(Object.keys(spec).map(n => [n, Array.from({ length: 8 }, (_, d) => !n.startsWith('eye') || (d < 3 || d > 5) && !(n === 'eyeL' && d === 6) && !(n === 'eyeR' && d === 2))])),
    clips: Object.fromEntries(clips.map(action => [action, { fps: action === 'stalk' ? 7 : 12, length: 8,
      loop: ['idle', 'walk', 'run', 'sway', 'mouth', 'stalk', 'crouch', 'underground', 'wrap', 'feed', 'aim', 'charge', 'fly', 'flap', 'swim', 'dive'].includes(action), keys: keys(kind, action, spec) }])),
  };
  if(kind==='elephant'){
    rig.visibility.eyeL=[true,false,false,false,false,false,true,true];
    rig.visibility.eyeR=[true,true,true,false,false,false,false,false];
  }
  return rig;
}
const requestedDefaults=(kind,model)=>{const requested=requestedCreatureDefaults(model);return kind==='werewolf'?ensureWerewolfTail(requested):requested;};
const upgradeRequested=(kind,model)=>{const upgraded=upgradeRequestedCreature(model,legacyNightMotion(kind));return kind==='werewolf'?ensureWerewolfTail(upgraded):upgraded;};
function originalNightMotion(kind){const model=legacyNightMotion(kind);return ['zebra','fox','squashling','chicken','scorpion_boss','werewolf'].includes(kind)?requestedDefaults(kind,model):kind==='carnivorous_flower'?flowerDefaults(model):kind==='pelican'?ravenPelicanDefaults(model):kind==='elephant'?applyWowCreatureMotion(model,'elephant'):model;}
export function defaultNightMotion(kind){
 if(kind==='reed_shark_field')return defaultReedSharkFieldMotion();
 if(kind==='forest_fox')return defaultForestFoxMotion();
 const model=originalNightMotion(kind);
 return kind==='fox'?ensureFoxSwipe(model):kind==='elephant'||kind==='zebra'?fitHerdRig(model):model;
}
export const nightMotions = Object.fromEntries(NIGHT_KINDS.map(k => [k, defaultNightMotion(k)]));
export const nightMotionRevisions = Object.fromEntries(NIGHT_KINDS.map(k => [k, 0]));
export function validateNightMotion(kind, model) {
  if (!NIGHT_KINDS.includes(kind) || model?.type !== kind) return false;
  if(kind==='pelican')model=upgradeRavenPelican(model,legacyNightMotion(kind));
  if(['zebra','fox','squashling','chicken','scorpion_boss','werewolf'].includes(kind))model=upgradeRequested(kind,model);
  if(kind==='carnivorous_flower'&&model.artGeneration!==2){if(!validateMotion(model,legacyNightMotion(kind)))return false;model=upgradeFlowerMotion(model,legacyNightMotion(kind));}
  if(FOX_KINDS.has(kind))model=ensureFoxSwipe(structuredClone(model));
  const def = defaultNightMotion(kind);
  return validateMotion(model, def) && Object.keys(def.visibility).every(n => Array.isArray(model.visibility?.[n]) && model.visibility[n].length === 8 && model.visibility[n].every(v => typeof v === 'boolean'));
}
export function replaceNightMotion(kind, model) {
  if (!validateNightMotion(kind, model)) throw Error('Invalid ' + kind + ' animation. Nothing imported.');
  const copy = ['zebra','fox','squashling','chicken','scorpion_boss','werewolf'].includes(kind)?upgradeRequested(kind,model):kind==='carnivorous_flower'?upgradeFlowerMotion(model,legacyNightMotion(kind)):kind==='pelican'?upgradeRavenPelican(model,legacyNightMotion(kind)):kind==='elephant'?upgradeWowCreatureMotion(model,legacyNightMotion(kind),originalNightMotion(kind)):structuredClone(model), target = nightMotions[kind];
  if(kind==='elephant'||kind==='zebra')fitHerdRig(copy,originalNightMotion(kind));
  if(FOX_KINDS.has(kind))ensureFoxSwipe(copy);
  for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, copy); nightMotionRevisions[kind]++;
}
const attackAction = { carnivorous_flower: 'grab', night_stalker: 'pounce', burrower: 'bite', mimic_vine: 'grab', poison_pod: 'spit', carrion_pack: 'bite', hunter: 'shoot', elephant: 'charge', zebra: 'charge', pelican: 'flap',fox:'bite',squashling:'attack',werewolf:'pounce',scorpion_boss:'sting' };
export function nightAction(kind, actor = {}, model = nightMotions[kind]) {
  const valid = name => model?.clips[name] ? name : null;
  if(actor.kind==='squashling'&&actor.pumpkinAwaken>0)return 'awaken';
  if(FOX_KINDS.has(kind)&&(actor.hp<=0||actor.dead))return 'death';
  if(FOX_KINDS.has(kind)&&(actor.hit>0||actor.flash>0)&&!actor.controlledAttack)return 'hit';
  if(kind==='reed_shark_field'){
    if(actor.hp<=0||actor.dead)return 'death';
    if(actor.hit>0||actor.flash>0)return 'hit';
    if(actor.state==='windup')return 'windup';
    if(actor.jumpHeight>0)return valid('vixen_leap')||'jump';
    if(actor.state==='bite'||actor.animationAction==='bite'||actor.controlledAttack&&actor.attack>0)return 'bite';
    if(actor.state==='recover')return 'recover';
    if(actor.landTime>0)return valid('jump_land')||'idle';
    if(actor.moving)return valid(actor.walking||actor.movementGait==='walk'?'walk':'run')||'walk';
  }
  if(kind==='forest_fox'&&actor.vixenPresto&&!actor.controlledAttack&&!(actor.animationAction&&(Number.isFinite(actor.playerFrame)||Number.isFinite(actor.poseTime)||actor.rigOverride||actor.layerPreview))){
    const phase=actor.night?.phase;
    if(phase==='windup')return valid('ready')||'idle';
    if(phase==='bite'&&activeVixenLeap(actor))return valid('vixen_leap')||'bite';
    if(phase==='bite'||phase==='swipe')return valid(phase)||'idle';
    if(phase==='recover')return 'idle';
    if(actor.moving||Math.hypot(actor.vx||0,actor.vy||0)>2)
      return valid(actor.movementGait==='walk'?'walk':'run')||'walk';
  }
  if(kind==='burrower'&&actor.night&&actor.hp>0&&!actor.dead&&!(actor.animationAction&&(Number.isFinite(actor.playerFrame)||Number.isFinite(actor.poseTime)))){
    const phase=actor.night.phase;
    if(phase==='burrow')return 'underground';if(phase==='burrowing')return 'burrow';if(phase==='emerge')return 'emerge';
    if(phase==='biteWindup'||phase==='bite')return 'bite';if(phase==='exposed'||phase==='recover'||phase==='idle')return actor.moving?'walk':'idle';
  }
  if (actor.animationAction) return valid(actor.animationAction) || 'idle';
  if (actor.hp <= 0 || actor.dead) return plantKinds.includes(kind) && model.clips.wilt ? 'wilt' : 'death';
  if (actor.hit > 0 || actor.flash > 0) return 'hit';
  if (actor.state === 'snared') return 'idle';
  if(kind==='forest_fox'||kind==='fox'||kind==='reed_shark_field'){
    const phase=actor.night?.phase;
    if(phase==='windup')return valid('ready')||'idle';
    if(phase==='bite'||phase==='swipe')return valid(phase)||'idle';
    if(kind==='forest_fox'||kind==='reed_shark_field')return actor.moving?'run':'idle';
  }
  if(actor.faunaCombat){const phase=actor.faunaCombat.phase;if(kind==='zebra'&&phase==='windup')return valid('rear')||'idle';if(kind==='pelican')return valid(phase==='windup'?'flap':phase==='charge'?'charge':'fly')||'idle';}
  if(kind==='scorpion_boss'){
   const n=actor.night;
   if(actor.jumpHeight>0||actor.landTime>0)return 'idle';
   if(n?.phase==='windup'||n?.phase==='strike_hold')return n.strike==='sting'?'sting':n.strike==='jump'?'idle':'pincer';
   if(n?.phase==='jump'||n?.phase==='land')return 'idle';
   if(n?.phase==='recover')return 'idle';
   if(actor.moving)return valid(actor.movementGait==='walk'?'walk':'run')||'walk';
  }
  if(kind==='werewolf'){
    const phase=actor.night?.phase;
    if(phase==='howl')return valid('howl')||'idle';
    if(phase==='windup'||phase==='pounce'||actor.state==='charge'||actor.state==='attack')return 'pounce';
    if(phase==='recover'&&!actor.moving)return 'idle';
    // Idle is the brain's ordinary locomotion phase, not an animation. Real
    // travel must beat both night.phase and the stale actor.state fallback.
    if(actor.moving||Math.hypot(actor.vx||0,actor.vy||0)>2)return valid(actor.movementGait==='walk'||actor.walking?'walk':'run')||'walk';
  }
  if(kind==='fox'&&actor.night?.phase==='windup')return 'bite';
  if(kind==='squashling'&&actor.night?.phase==='windup')return 'attack';
  if (actor.night?.phase && actor.state !== 'stampede') {
    const phase = actor.night.phase;
    const mapped = {
      carnivorous_flower: { idle: 'sway', grab: 'grab', holding: 'mouth', recover: 'sway' },
      mimic_vine: { idle: 'idle', grab: 'grab', holding: 'wrap', recover: 'retract' },
      poison_pod: { idle: 'idle', barbs: 'spit', recover: 'idle' },
      burrower: { idle: 'underground', burrow: 'underground', emerge: 'emerge', exposed: 'bite' },
      night_stalker: { idle: actor.moving ? 'stalk' : 'crouch', windup: 'crouch', pounce: 'pounce', recover: 'retreat' },
      hunter: { idle: actor.moving ? 'walk' : 'idle', aim: 'aim', fire: 'shoot', recover: 'reload' },
      carrion_pack: { idle: actor.moving ? 'stalk' : 'idle', windup: 'crouch', recover: 'bite' },
    }[kind]?.[phase];
    if (mapped) return valid(mapped) || 'idle';
    if (valid(phase)) return phase;
  }
  if (actor.state === 'fire') return valid('shoot') || valid('spit') || 'attack';
  if (actor.state === 'swallow') return valid('mouth') || valid('wrap') || 'attack';
  if (actor.state === 'stampede') return valid('charge') || 'run';
  if (actor.state === 'windup') return valid({ night_stalker: 'crouch', hunter: 'aim', burrower: 'emerge', poison_pod: 'swell', carnivorous_flower: 'mouth', mimic_vine: 'wrap' }[kind]) || 'idle';
  if (actor.state === 'charge' || actor.state === 'attack' || actor.attack > 0) return attackAction[kind];
  if (actor.state === 'recover') return valid({ night_stalker: 'retreat', carrion_pack: 'retreat', hunter: 'reload', burrower: 'burrow', mimic_vine: 'retract' }[kind]) || 'idle';
  if (valid(actor.state)) return actor.state;
  if (kind === 'burrower' && actor.underground) return 'underground';
  if(kind==='chicken')return actor.state==='carried'?'idle':actor.moving?(actor.state==='flee'?'run':'walk'):'peck';
  if (actor.moving || Math.hypot(actor.vx || 0, actor.vy || 0) > 2) return valid('stalk') || 'run';
  return kind === 'carnivorous_flower' ? 'sway' : 'idle';
}
// Explicit editor frames win; runtime can provide normalized animationProgress or
// a countdown timer + motionDuration, or elapsed stateAge/animationTime in seconds.
export function nightFrame(kind, actor, time, model = nightMotions[kind]) {
  const action = nightAction(kind, actor, model), clip = model.clips[action];
  if(kind==='chicken'&&action==='peck'&&actor.hp>0&&!actor.releasePeck&&!Number.isFinite(actor.playerFrame))return (time*clip.fps)%(clip.length-1);
  if (Number.isFinite(actor.playerFrame)) return actor.playerFrame;
  if(kind==='reed_shark_field'){
   if(action==='vixen_leap')return (actor.jumpVelocity>0?2+3*(1-Math.min(1,actor.jumpVelocity/(actor.jumpLaunchVelocity||125))):5+3*Math.min(1,-(actor.jumpVelocity||0)/180));
   if(actor.moving&&['walk','run'].includes(action)&&Number.isFinite(actor.step))return actor.step/.13*clip.length/(action==='walk'?28:43);
  }
  if (Number.isFinite(actor.poseTime)) return actor.poseTime * (clip.length - 1);
  if (Number.isFinite(actor.animationProgress)) return Math.max(0, Math.min(1, actor.animationProgress)) * (clip.length - 1);
  if(kind==='scorpion_boss'&&(actor.jumpHeight>0||actor.landTime>0))return 0;
  if(kind==='scorpion_boss'&&actor.night){const n=actor.night,progress=Math.max(0,Math.min(1,1-n.timer/Math.max(.01,n.duration||1)));
   if(n.phase==='strike_hold'&&['pincer','sting'].includes(action))return n.strike==='sting'?Math.min(clip.length-1,8.5+progress*.5):Math.min(clip.length-1,3.5+progress*1.5);
   if(n.phase==='windup'&&['pincer','sting'].includes(action))return progress*(n.strike==='sting'?8.5:3.5);
   if(n.phase==='jump'||n.phase==='land')return 0;
   if(actor.moving&&['walk','run'].includes(action)&&Number.isFinite(actor.step))return actor.step/.13*clip.length/(action==='walk'?32:47);
  }
  // Runtime deathTimer is elapsed seconds. It must beat stale attack/phase
  // countdowns, finish the collapse once, then hold until corpse removal.
  if (['death', 'wilt'].includes(action) && Number.isFinite(actor.deathTimer))
    return Math.min(clip.length - 1, Math.max(0, actor.deathTimer) * clip.fps);
  if(kind==='forest_fox'&&actor.vixenPresto){
    if(action==='vixen_leap')return Math.max(0,Math.min(1,actor.vixenLeapProgress))*(clip.length-1);
    if(actor.moving&&['walk','run'].includes(action)&&Number.isFinite(actor.step)){
      // Actual distance drives the imported contact cycle; gameplay pauses
      // hold the pose rather than sliding an idle fox across the floor.
      const stride=(action==='walk'?34:52)*creatureRenderSize(kind)*1.65/48;
      return actor.step/.13*clip.length/stride+(Number.isFinite(actor.id)?actor.id*.73:0);
    }
    if(action==='bite'&&actor.night?.phase==='bite'&&Number.isFinite(actor.night.timer)){
      // After the .40s leap, begin the ordinary bite from its planted start;
      // retain the existing 0.60s contact moment (40% of 1.5s).
      const elapsed=actor.night.duration-actor.night.timer;
      const t=actor.night.duration*.4;
      const progress=elapsed<=t?.4*Math.max(0,(elapsed-.4)/Math.max(.01,t-.4)):.4+.6*Math.min(1,(elapsed-t)/Math.max(.01,actor.night.duration-t));
      return progress*(clip.length-1);
    }
  }
  if(kind==='werewolf'&&actor.moving&&['walk','run'].includes(action)&&Number.isFinite(actor.step)){
    // Core moveActor increments step by actual displacement * .13. The
    // imported contact motions have approximately 48/60 model-unit strides.
    // Scale to the real 47-world-unit native body; repeat distance, not time.
    const stride=(clip.stride|| (action==='walk'?48:60))*creatureRenderSize(kind)/48;
    return actor.step/.13*(clip.length-1)/stride+(actor.id||0)*.73;
  }
  if(actor.state==='stampede'&&clip.stride&&Number.isFinite(actor.step)){
    const distance=actor.step/.13;
    return distance*clip.length*48/(clip.stride*creatureRenderSize(kind))+(actor.id||0)*.73;
  }
  const phase = actor.night?.phase;
  const duration = actor.night?.duration || actor.motionDuration || {
    grab: .8, holding: 3, barbs: .75, emerge: .85, exposed: 1, pounce: .38,
    aim: 1.15, windup: .7, recover: kind === 'hunter' ? 1.4 : kind === 'night_stalker' ? 1.5 : 1.2,
  }[phase];
  if (!clip.loop && Number.isFinite(actor.night?.timer) && duration > 0)
    return Math.max(0, Math.min(1, 1 - actor.night.timer / duration)) * (clip.length - 1);
  if (!clip.loop) {
    if (Number.isFinite(actor.timer) && actor.motionDuration > 0) return Math.max(0, Math.min(1, 1 - actor.timer / actor.motionDuration)) * (clip.length - 1);
    if (actor.hit > 0 || actor.flash > 0) return Math.max(0, 1 - (actor.hit || actor.flash) / .2) * (clip.length - 1);
    return Math.min(clip.length - 1, Math.max(0, actor.animationTime ?? actor.stateAge ?? 0) * clip.fps);
  }
  return (Number.isFinite(actor.animationTime) ? actor.animationTime : time) * clip.fps + (Number.isFinite(actor.id) ? actor.id * .73 : 0);
}

export function drawNightRig(c, actor, time, model = nightMotions[actor.sprite] || nightMotions[actor.kind], suppliedPose = null) {
  if (model.type === "night_stalker") return drawNightStalkerPanther(c, actor, time);
  const kind = model.type, d = facingIndex(actor.faceX, actor.faceY), pal = model.palette, s = model.shape;
  if(kind==='forest_fox'&&actor.vixenPresto&&!activeVixenLeap(actor,time))actor={...actor,vixenLeapProgress:null,vixenLeapLift:0};
  const base = suppliedPose || poseAt(model, nightAction(kind, actor, model), nightFrame(kind, actor, time, model)),pose=suppliedPose?base:wildDrinkPose(base,actor);
  if(kind==='burrower')return drawBurrowerPixels(c,model,pose,d,actor,time);
  if(kind==='carrion_pack'&&!actor.rigOverride&&!Object.keys(model.boneSprites||{}).length){
    const action=nightAction(kind,actor,model);
    if(!suppliedPose&&['stalk','walk','run','retreat'].includes(action)&&actor.hp>0){
      // Retarget only locomotion from the existing articulated canine rig.
      // Keep the original hyena skeleton, silhouette and bite clip intact.
      const gait=action==='walk'||actor.walking||actor.movementGait==='walk'?'walk':action==='retreat'?'trot':'run',clip=MYSTERY_DOG_RIG.clips[gait];
      const frame=Number.isFinite(actor.playerFrame)?actor.playerFrame:!actor.moving?time*clip.fps:(actor.step||0)/.13*clip.length/(gait==='walk'?28:38);
      const dog=sampleMysteryDogPose({animationAction:gait,playerFrame:frame},time),rest=poseAt(model,'idle',0),p={};
      for(const [key,value]of Object.entries(rest)){const donor=key,source=MYSTERY_DOG_RIG.joints[donor]?.position,at=dog[donor];
       p[key]=source&&at?value.map((v,i)=>v+(at[i]-source[i])*(i===1?1.15:i===2?.95:1)):value.slice();}
      // Rear knee uses the donor knee, not the forward-facing elbow. Paws
      // retain the genuine canine alternating contact and swing heights.
      return drawCarrionPackNative(c,model,p,d);
    }
    return drawCarrionPackNative(c,model,pose,d);
  }
  if(kind==='reed_shark_field')return drawReedSharkFieldPixels(c,model,pose,d,actor);
  if(kind==='forest_fox')return drawForestFoxPixels(c,actor.vixenPresto?{...model,palette:{...model.palette,body:'#bb5735',light:'#d47743',shade:'#87402d',cream:'#f5dfbd'},shape:{...model.shape,tailWidth:model.shape.tailWidth*1.15,headRadius:model.shape.headRadius*1.08}}:model,pose,d,actor);
  if(kind==='poison_pod')return drawPurpleBloom(c,model,pose,d);
  if(kind==='carnivorous_flower')return drawCarnivorous(c,actor,model,pose,d);
  if(kind==='zebra')return drawZebraPixels(c,model,pose,d);
  if(kind==='elephant')return drawElephantPixels(c,model,pose,d,actor);
  if(kind==='pelican'&&model.pelicanRavenRevision===1)return drawPelicanPixels(c,model,pose,d);
  if(kind==='werewolf'){const action=nightAction(kind,actor,model),frame=nightFrame(kind,actor,time,model);return drawWerewolfPixels(c,model,actor.jaguarSkin||actor.rigOverride?pose:werewolfRenderPose(model,pose,actor,action,frame),d,actor.jaguarSkin);}
  if(kind==='scorpion_boss')return drawScorpionBossPixels(c,model,scorpionBossRenderPose(model,pose,{...actor,scorpionIdlePose:poseAt(model,'idle',0)}),d,actor);
  if(kind==='chicken'){
    if(actor.carriedFlap||actor.thrownFlutter&&actor.jumpHeight>0){
      const wingPose=Object.fromEntries(Object.entries(pose).map(([name,value])=>[name,Array.isArray(value)?value.slice():value]));
      const flap=Math.sin(time*28+(actor.id||0)),spread=3+(1-Math.abs(flap))*3;
      for(const [side,sign]of [['L',-1],['R',1]]){
        for(const [joint,width,lift]of [['elbow',spread*.35,flap*2.5+.5],['hand',spread*.7,flap*5-1],['wingTip',spread,flap*6-1]]){
          const v=wingPose[joint+side];if(v){v[0]+=sign*width;v[2]+=lift;}
        }
      }
      return drawChickenPixels(c,model,wingPose,d,actor.holidayTurkey);
    }
    if(actor.scamperUntil>time&&actor.moving){
      const frame=(.27+time-actor.scamperUntil)*2/.27;
      const run=model.clips.run;
      if(run)return drawChickenPixels(c,model,poseAt(model,'run',frame*run.length),d,actor.holidayTurkey);
    }
    return drawChickenPixels(c,model,pose,d,actor.holidayTurkey);
  }
  if(kind==='squashling')return drawSquashlingPixels(c,model,pose,d,time);
  if(kind==='fox')return drawFoxPixels(c,model,pose,d,actor);
  const p = Object.fromEntries(Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]));
  const queue = [], visible = n => model.visibility?.[n]?.[d] !== false;
  // Preview defaults use real equippable IDs. An explicit equipment object is
  // authoritative, including empty slots after a drop or gear swap.
  const gear = actor.equipment ?? HUNTER_EQUIPMENT;
  const add = (id, bones, fn, depth) => { if (visible(bones[0])) queue.push({ id, bone: bones[0], bones, depth: depth ?? p[bones[0]].depth, fn }); };
  const ball = (n, rx, ry, color) => ellipse(c, p[n].x, p[n].y, rx, ry, color);
  const line = (a, b, w, color) => limb(c, p[a], p[b], w, color);
  const outlined = (a, b, w, color) => { line(a, b, w + 2, pal.outline); line(a, b, w, color); };
  const dot = (n, dx, dy, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(p[n].x + dx), Math.round(p[n].y + dy), w, h); };
  // Transverse marks follow the projected limb/torso axis in every facing.
  const fern = (a, b) => {
    const dx = p[b].x - p[a].x, dy = p[b].y - p[a].y, length = Math.hypot(dx, dy) || 1;
    for (let i = 1; i <= 4; i++) for (const side of [-1, 1]) {
      const t = i / 5, x = p[a].x + dx * t, y = p[a].y + dy * t, spread = 7 - i;
      const tip = { x: x - side * dy / length * spread + dx / length * 2, y: y + side * dx / length * spread + dy / length * 2 };
      limb(c, { x, y }, tip, 3, pal.body);
      limb(c, { x, y }, tip, 1, pal.light);
    }
  };
  if (kind === 'mimic_vine') {
    add('Root', ['pelvis'], () => { ball('pelvis', 12, 4, pal.shade); ball('pelvis', 8, 2, pal.light); }, -100);
    for (const [a, b] of [['pelvis', 'stem1'], ['stem1', 'stem2'], ['stem2', 'neck'], ['neck', 'head'], ['stem1', 'leafL'], ['stem1', 'leafR']])
      add('Stem ' + b, [b, a], () => {
        outlined(a, b, b.startsWith('leaf') ? 5 : s.limbWidth, pal.body);
        fern(a, b);
      });
    for (let i = 0; i < 7; i++) {
      const n = 'tendril' + i, parent = i ? 'tendril' + (i - 1) : 'stem2';
      add('Tendril ' + i, [n, parent], () => { outlined(parent, n, s.limbWidth, pal.body); fern(parent, n); });
    }
    add('Head', ['head'], () => {
      ball('head', Math.max(2, s.headRadius * .3), 3, pal.shade);
      ball('head', Math.max(1, s.headRadius * .2), 2, pal.face);
      fern('neck', 'head');
    });
    for (const n of ['jawTop', 'jawBottom']) add(n, [n, 'head'], () => {
      outlined('head', n, 2, pal.body);
      fern('head', n);
    }, p.head.depth + .1);
  } else {
    const biped = kind === 'hunter' || kind === 'pelican';
    const hunterCloth=kind==='hunter'?humanoidBaseMaterials({body:pal.body,arms:pal.body,legs:pal.shade}):null;
    for (const side of ['L', 'R']) for (const chain of biped ? [['hip', 'knee', 'foot'], ...(kind === 'hunter' ? [['shoulder', 'elbow', 'hand']] : [])] : [['shoulder', 'elbow', 'frontPaw'], ['hip', 'knee', 'rearPaw']]) {
      const [a, b, end] = chain.map(n => n + side);
      add(end, [end, b, a], () => {
        if(hunterCloth){
          if(end.startsWith('hand'))return drawTurnaroundArm(c,p,side,pal.face,'all',hunterCloth);
          return drawTurnaroundLeg(c,p,side,hunterCloth);
        }
        outlined(a, b, s.limbWidth, pal.shade);
        outlined(b, end, s.limbWidth, kind === 'pelican' ? pal.face : pal.body);
        ball(end, kind === 'elephant' ? 4 : 3, 2, kind === 'hunter' && end.startsWith('hand') ? pal.face : pal.shade);
      }, (p[a].depth + p[end].depth) / 2);
    }
    if (p.tailBase) for (const [a, b] of [['pelvis', 'tailBase'], ['tailBase', 'tailMid'], ['tailMid', 'tailTip']]) add('Tail ' + b, [b, a], () => outlined(a, b, s.tailWidth, pal.shade));
    add('Body', ['chest', 'pelvis'], () => {
      if(hunterCloth){
        drawTurnaroundTorso(c,p,d,pal.face,hunterCloth);
        wearableDetails(c,p,gear,actor.appearance,d,time,actor.field?.cosmetics);
        return;
      }
      outlined('pelvis', 'chest', s.bodyWidth * (biped ? 1.5 : 2), pal.body);
      line('pelvis', 'chest', s.bodyWidth * .55, pal.light);
      if (kind === 'carrion_pack') for (let i = 0; i < 7; i++) {
        const t = i / 7, x = p.pelvis.x + (p.chest.x - p.pelvis.x) * t, y = p.pelvis.y + (p.chest.y - p.pelvis.y) * t;
        ellipse(c, x + (i % 2 ? 4 : -4), y, 1.5, 1.5, pal.shade);
      }
    }, (p.chest.depth + p.pelvis.depth) / 2);
    add('Neck', ['neck', 'chest'], () => {outlined('chest', 'neck', kind === 'pelican' ? 5 : s.headRadius, pal.body);});
    if (kind === 'pelican') {
      for (const side of ['L', 'R']) add('Wing ' + side, ['wingTip' + side, 'shoulder' + side], () => {
        const a = p['shoulder' + side], b = p['wingTip' + side];
        outlined('shoulder' + side, 'wingTip' + side, 7, pal.body);
        for (let i = 1; i <= 5; i++) { const t = i / 5, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; limb(c, { x, y }, { x, y: y + 5 + t * 3 }, 3, pal.shade); }
      });
      add('Beak', ['beak', 'head', 'pouch'], () => { outlined('head', 'pouch', 8, pal.face); outlined('head', 'beak', 3, pal.detail); }, p.head.depth + .2);
    }
    for (const n of ['earL', 'earR']) if (p[n]) add(n, [n, 'head'], () => { ball(n, kind === 'elephant' ? 9 : 3, kind === 'elephant' ? 12 : 5, pal.shade); ball(n, kind === 'elephant' ? 7 : 1.5, kind === 'elephant' ? 9 : 3, pal.face); });
    add('Head', ['head', 'neck'], () => {
      if(hunterCloth)return drawTurnaroundSkull(c,p.head,d,pal.face);
      ball('head', s.headRadius + 1, s.headRadius, pal.outline);
      ball('head', s.headRadius, s.headRadius - 1, pal.body);
    });
    if (p.jaw) add('Jaw', ['jaw', 'head'], () => { outlined('head', 'jaw', s.headRadius, pal.face); if (['night_stalker', 'carrion_pack'].includes(kind)) { dot('jaw', -3, 1, 1, 3, pal.detail); dot('jaw', 2, 1, 1, 3, pal.detail); } });
    if (kind === 'elephant') {
      for (const n of ['tuskL', 'tuskR']) add(n, [n, 'head'], () => outlined('head', n, 2, pal.detail));
      for (const [a, b, w] of [['head', 'trunkBase', 7], ['trunkBase', 'trunkMid', 5], ['trunkMid', 'trunkTip', 3]]) add(b, [b, a], () => outlined(a, b, w, pal.body));
    }
    if (kind === 'hunter') {
      if (gear.head) add('Safari hat', ['hat', 'head'], () => {
        const h = { x: p.hat.x, y: p.hat.y + 6 };
        if (!directionalHelmet(c, gear.head, h, d, actor.field?.cosmetics)) drawItem(c, gear.head, h.x, h.y, 14);
      }, p.head.depth + 1);
      if (gear.hand1) add('Rifle', ['rifleStock', 'rifleMuzzle', 'handR'], () => {
        if (itemKind(gear.hand1) === 'rifle') {
          outlined('rifleStock', 'rifleMuzzle', 2, ITEMS[gear.hand1]?.artColor || '#39434b'); ball('rifleStock', 3, 2, '#916642');
          line('handR', 'rifleStock', 3, '#916642');
        } else drawItem(c, gear.hand1, p.handR.x, p.handR.y, 16);
      }, Math.max(p.handR.depth, p.rifleMuzzle.depth) + 1);
    }
  }
  for (const n of ['eyeL', 'eyeR']) if (visible(n) && (kind !== 'burrower' || pose.head[2] > 0)) add(n, [n, 'head'], () => {
    if (kind === 'mimic_vine') { ball(n, 2, 1, pal.body); return; }
    ball(n, 1.7, 1.5, pal.outline); if(actor.nightWildEyes)paintWildEye(c,actor,p[n].x,p[n].y,pal.eye);else dot(n, 0, 0, 1, 1, pal.eye);
  }, p.head.depth + 2);
  paintLayers(queue, model, d, c, p);
  return p;
}
