import {buckbeakMotion,defaultBuckbeakMotion,replaceBuckbeakMotion,drawBuckbeakNative} from './buckbeak-rig.mjs';
import {broadAlligatorMotion,defaultBroadAlligatorMotion,replaceBroadAlligatorMotion,drawBroadAlligator} from './broad-alligator-art.mjs';
import {felineCoatMotions,defaultFelineCoat,drawFelineCoat} from './feline-coats.mjs';
import {REMADE_CREATURE_SUBJECTS} from './original-creature-remakes.mjs';
import {CLASSIC_OLTHOI_KINDS,classicOlthoiMotions,defaultClassicOlthoiMotion,replaceClassicOlthoiMotion} from './olthoi-classic-rig.mjs';
import {drawClassicOlthoiRig} from './olthoi-classic-art.mjs';
import {whaleMotion,defaultWhaleMotion,replaceWhaleMotion,drawWhaleRig} from './whale-rig.mjs';
import {rainwrightMotion,defaultRainwrightMotion,replaceRainwrightMotion,drawRainwrightRig} from './rainwright-motion.mjs';
import {honeyCatMotion,defaultHoneyCat,replaceHoneyCat,drawHoneyCat} from './honey-cat.mjs';
import {BRINEBELL_RIGS} from './brinebell-rigs.mjs';
import {redwoodBearMotion,defaultRedwoodBearMotion,replaceRedwoodBearMotion,drawRedwoodBearRig} from './redwood-bear-motion.mjs';
import {fireflyMotion,defaultFireflyMotion,replaceFireflyMotion,drawFireflyRig} from './firefly-motion.mjs';
import {shoreGoblinMotion,defaultShoreGoblinMotion,replaceShoreGoblinMotion,drawShoreGoblin} from './shore-goblin-motion.mjs';
import {bullywugMotion,defaultBullywugMotion,replaceBullywugMotion,drawBullywug} from './bullywug-rig.mjs';
import {reaperMotion,defaultReaperMotion,replaceReaperMotion,drawReaper} from './reaper-motion.mjs';
import {REED_SHARKS} from './reed-shark-data.mjs';
import {reedSharkMotions,defaultReedSharkMotion,replaceReedSharkMotion,drawReedShark} from './reed-shark-motion.mjs';
import {dreadmaneLionMotion,defaultDreadmaneLionMotion,replaceDreadmaneLionMotion,drawDreadmaneLion} from './dreadmane-lion-motion.mjs';
import {wolfMotion, defaultWolfMotion, replaceWolfMotion, drawWolf} from './wolf-motion.mjs';
import {murkWolfMotion, defaultMurkWolfMotion, replaceMurkWolfMotion, drawMurkWolf} from './murk-wolf-motion.mjs';
import {crawlingZombieMotion,defaultCrawlingZombieMotion,replaceCrawlingZombieMotion,drawCrawlingZombie} from './crawling-zombie-art.mjs';
import {warlockMotion,defaultWarlockMotion,replaceWarlockMotion,drawWarlock} from './warlock-motion.mjs';
import {bansheeMotion,defaultBansheeMotion,replaceBansheeMotion,drawBanshee} from './banshee-motion.mjs';
import {succubusMotion,defaultSuccubusMotion,replaceSuccubusMotion,drawSuccubus} from './succubus-motion.mjs';
import {succubusHumanoidMotion,defaultSuccubusHumanoidMotion,replaceSuccubusHumanoidMotion,drawSuccubusHumanoid} from './succubus-humanoid-motion.mjs';
import {impMotion,defaultImpMotion,replaceImpMotion,drawImp} from './imp-motion.mjs';
import {zombieMotion,defaultZombieMotion,replaceZombieMotion,drawZombie} from './zombie-motion.mjs';
import {ghostMotion,defaultGhostMotion,replaceGhostMotion,drawGhost} from './ghost-motion.mjs';
import {restlessWraithMotion,defaultRestlessWraithMotion,replaceRestlessWraithMotion,drawRestlessWraith} from './restless-wraith.mjs';
import { NIGHT_KINDS, nightMotions, nightRigLabels, defaultNightMotion, replaceNightMotion, drawNightRig } from './night-rigs.mjs';
import {
  BEAST_KINDS,
  beastMotions,
  defaultBeastMotion,
  replaceBeastMotion,
  drawBeast,
} from "./beast-motion.mjs";
import {
  alligatorMotion,
  defaultAlligatorMotion,
  replaceAlligatorMotion,
  drawAlligator,
} from "./alligator-motion.mjs";
import {
  SKELETON_KINDS,
  skeletonMotions,
  defaultSkeletonMotion,
  replaceSkeletonMotion,
  drawSkeleton,
} from "./skeleton-motion.mjs";
import {
  playerMotion,
  defaultPlayerMotion,
  defaultNativePlayerMotion,
  replacePlayerMotion,
  drawPlayer,
} from "./player-motion.mjs";
import {
  rhinoMotion,
  defaultRhinoMotion,
  replaceRhinoMotion,
  drawRhino,
} from "./rhino-motion.mjs";
import {
  lionMotion,
  tigerMotion,
  defaultLionMotion,
  replaceLionMotion,
  replaceTigerMotion,
  drawLion,
} from "./lion-motion.mjs";
import {
  batMotion,
  defaultBatMotion,
  replaceBatMotion,
  validateBatMotion,
  drawBat,
} from "./bat-motion.mjs";
import {
  creatureMotions,
  defaultCreatureMotion,
  replaceCreatureMotion,
  drawCreature,
  creatureRigLabels,
} from "./creature-motion.mjs";
import {oathlessCaptainMotion,defaultOathlessCaptainMotion,replaceOathlessCaptainMotion,drawOathlessCaptain} from './oathless-captain-motion.mjs';
import {safariHunterMotion,defaultSafariHunterMotion,replaceSafariHunterMotion,drawSafariHunter} from './safari-hunter-motion.mjs';
import {alanMotion,defaultAlanMotion,replaceAlanMotion,drawAlan} from './alan-motion.mjs';
import {villagerMotion,defaultVillagerMotion,replaceVillagerMotion,drawVillager} from './villager-motion.mjs';
import {alleyGoblinMotion,defaultAlleyGoblinMotion,replaceAlleyGoblinMotion,drawAlleyGoblin} from './alley-goblin-motion.mjs';
import {wizardMouseMotion,defaultWizardMouseMotion,replaceWizardMouseMotion,drawWizardMouse} from './wizard-mouse-motion.mjs';
import {gloamwhiskerMotion,defaultGloamwhiskerMotion,replaceGloamwhiskerMotion,drawGloamwhisker} from './gloamwhisker-motion.mjs';
import {slimeMotion,defaultSlimeMotion,replaceSlimeMotion,drawSlime} from './slime-motion.mjs';
import { CREATURE_PACK_SUBJECTS } from './creature-packs/index.mjs';
import {ARENA_SUBJECTS} from './tv-arena-creatures.mjs';
import {defaultLagoonMermaidMotion,lagoonMermaidMotion,replaceLagoonMermaidMotion} from './lagoon-mermaid-rig.mjs';
import {drawLagoonMermaidRig} from './lagoon-mermaid-art.mjs';
import {defaultPintoHorseMotion,pintoHorseMotion,replacePintoHorseMotion} from './pinto-horse-rig.mjs';
import {drawPintoHorse} from './pinto-horse-art.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';
import {createWoWExplorerRebind} from './wow-explorer-rebind.mjs';

const defaultExplorerTurnaround=()=>createExplorerTurnaround(defaultNativePlayerMotion());
let explorerTurnaround;
const defaultWoWExplorer=()=>createWoWExplorerRebind(defaultExplorerTurnaround());
let wowExplorer;
export const RIG_SUBJECTS = {
  rainwright:{name:'The Rainwright / equipped humanoid',data:rainwrightMotion,defaults:defaultRainwrightMotion,replace:replaceRainwrightMotion,draw:drawRainwrightRig,sprite:'rainwright',selected:'head',palette:['head','body','arms','legs'],tracks:['chest','head','handL','handR'],clip:'rain_channel',scale:5},
  ocean_whale:{name:'Ocean whale / eight-direction',data:whaleMotion,defaults:defaultWhaleMotion,replace:replaceWhaleMotion,draw:drawWhaleRig,sprite:'ocean_whale',selected:'body',palette:Object.keys(whaleMotion.palette),shapeKeys:['scale'],tracks:['body'],clip:'swim',scale:1},
  redwood_bear: {
    name: 'Redwood bear / quadruped',
    data: redwoodBearMotion,
    defaults: defaultRedwoodBearMotion,
    replace: replaceRedwoodBearMotion,
    draw: (c, actor, time, model, pose)=>drawRedwoodBearRig(c,{...actor,atOrigin:true,noShadow:true},time,model,pose),
    sprite: 'redwood_bear',
    selected: 'head',
    palette: Object.keys(redwoodBearMotion.palette),
    shapeKeys: Object.keys(redwoodBearMotion.shape),
    tracks: ['frontPawL','frontPawR','rearPawL','rearPawR','jaw'],
    clip: 'walk',
    scale: 6,
  },
  ...ARENA_SUBJECTS,
  buckbeak:{name:'Buckbeak / feathered Hippogriff',data:buckbeakMotion,defaults:defaultBuckbeakMotion,replace:replaceBuckbeakMotion,draw:(c,a,t,m,p)=>drawBuckbeakNative(c,{...a,x:0,y:0,noHorseShadow:true},t,m,p),sprite:'buckbeak',selected:'wingWristR',palette:Object.keys(buckbeakMotion.palette),shapeKeys:Object.keys(buckbeakMotion.shape),tracks:['frontHoofL','rearHoofR','wingTipL','head'],clip:'walk',scale:4},
  pinto_horse:{name:'Pinto horse / articulated flight',data:pintoHorseMotion,defaults:defaultPintoHorseMotion,
    replace:replacePintoHorseMotion,draw:drawPintoHorse,sprite:'pinto_horse',selected:'wingWristR',
    palette:Object.keys(pintoHorseMotion.palette),shapeKeys:Object.keys(pintoHorseMotion.shape),
    tracks:['frontHoofL','rearHoofR','head','tailTip','wingWristR','wingTipR'],clip:'fly',scale:4},
  lagoon_mermaid:{name:'Lagoon mermaid / articulated tail',data:lagoonMermaidMotion,defaults:defaultLagoonMermaidMotion,
    replace:replaceLagoonMermaidMotion,draw:drawLagoonMermaidRig,sprite:'lagoon_mermaid',selected:'tailMid',
    palette:Object.keys(lagoonMermaidMotion.palette),shapeKeys:Object.keys(lagoonMermaidMotion.shape),
    tracks:['tailBase','tailMid','tailTip','flukeL','flukeR','handR'],clip:'brush',scale:6},
  alley_goblin:{name:'Alley goblin / short humanoid',data:alleyGoblinMotion,defaults:defaultAlleyGoblinMotion,replace:replaceAlleyGoblinMotion,draw:drawAlleyGoblin,sprite:'alley_goblin',selected:'head',palette:['legs'],shapeKeys:['bodyWidth'],tracks:['head','handL','handR','footL','footR'],clip:'idle',scale:7},
  wizard_mouse:{name:'Field mouse / NPC 6271',data:wizardMouseMotion,defaults:defaultWizardMouseMotion,replace:replaceWizardMouseMotion,draw:drawWizardMouse,sprite:'wizard_mouse',selected:'head',palette:Object.keys(wizardMouseMotion.palette),shapeKeys:Object.keys(wizardMouseMotion.shape),tracks:['head','frontPawR','rearPawL','tailTip','hat'],clip:'walk',scale:8},
  gloamwhisker_rat:{name:'Gloamwhisker rat / Nocturne critter',data:gloamwhiskerMotion,defaults:defaultGloamwhiskerMotion,replace:replaceGloamwhiskerMotion,draw:drawGloamwhisker,sprite:'gloamwhisker_rat',selected:'head',palette:Object.keys(gloamwhiskerMotion.palette),shapeKeys:Object.keys(gloamwhiskerMotion.shape),tracks:['head','frontPawR','rearPawL','tailTip'],clip:'walk',scale:10},
 graveyard_cat:{name:'Cemetery cat / Honey rig',data:honeyCatMotion,defaults:defaultHoneyCat,replace:replaceHoneyCat,draw:drawHoneyCat,sprite:'graveyard_cat',selected:'head',palette:Object.keys(honeyCatMotion.palette),shapeKeys:Object.keys(honeyCatMotion.shape),tracks:['head','tailTip','frontPawL','rearPawR'],clip:'walk',scale:6},
 marsh_firefly:{name:'Marsh fireflies / drifting lights',data:fireflyMotion,defaults:defaultFireflyMotion,replace:replaceFireflyMotion,draw:drawFireflyRig,sprite:'marsh_firefly',selected:'lightA',palette:Object.keys(fireflyMotion.palette),shapeKeys:Object.keys(fireflyMotion.shape),tracks:['lightA','lightB','lightC'],clip:'fly',scale:6},
  restless_wraith:{name:'Restless Wraith / clawed spectral humanoid',data:restlessWraithMotion,defaults:defaultRestlessWraithMotion,replace:replaceRestlessWraithMotion,draw:drawRestlessWraith,sprite:'restless_wraith',selected:'head',palette:['head','body','arms','legs'],tracks:['handL','handR','footL','footR'],clip:'claw',scale:5},
  ghost:{name:'Ghost / spectral humanoid',data:ghostMotion,defaults:defaultGhostMotion,replace:replaceGhostMotion,draw:drawGhost,sprite:'ghost',selected:'head',palette:['head','body','arms','legs'],tracks:['handL','handR','footL','footR'],clip:'claw',scale:5},
  bullywug:{name:'Bullywug / frogfolk shore rig',data:bullywugMotion,defaults:defaultBullywugMotion,replace:replaceBullywugMotion,draw:drawBullywug,sprite:'bullywug',selected:'head',palette:Object.keys(bullywugMotion.palette),shapeKeys:Object.keys(bullywugMotion.shape),tracks:['handR','handL','footR','footL','mouth'],clip:'run',scale:6},
  shore_goblin:{name:'Shore goblin / Murloc motion',data:shoreGoblinMotion,defaults:defaultShoreGoblinMotion,replace:replaceShoreGoblinMotion,draw:drawShoreGoblin,sprite:'shore_goblin',selected:'head',palette:Object.keys(shoreGoblinMotion.palette),shapeKeys:Object.keys(shoreGoblinMotion.shape),tracks:['handR','handL','footR','footL','mouth'],clip:'run',scale:6},
  villager:{name:'Villager / April and friends',data:villagerMotion,defaults:defaultVillagerMotion,replace:replaceVillagerMotion,draw:drawVillager,sprite:'villager',selected:'head',palette:Object.keys(villagerMotion.palette),shapeKeys:Object.keys(villagerMotion.shape),tracks:['handR','handL','swordTip','footR','footL'],clip:'wave',scale:6},
  grim_reaper:{name:'Grim Reaper / equipped humanoid',data:reaperMotion,defaults:defaultReaperMotion,replace:replaceReaperMotion,draw:drawReaper,sprite:'grim_reaper',selected:'handR',palette:['head','body','arms','legs'],tracks:['handL','handR','footL','footR'],clip:'reaper_channel',scale:5},
  oathless_captain:{name:'Oathless Captain / WoW human motion',data:oathlessCaptainMotion,defaults:defaultOathlessCaptainMotion,replace:replaceOathlessCaptainMotion,draw:drawOathlessCaptain,sprite:'oathless_captain',selected:'head',palette:Object.keys(oathlessCaptainMotion.palette),shapeKeys:Object.keys(oathlessCaptainMotion.shape),tracks:['handR','handL','swordTip','footR','footL'],clip:'walk',scale:6},
  dreadmane_lion:{name:'Dreadmane Lion / WoW motion',data:dreadmaneLionMotion,defaults:defaultDreadmaneLionMotion,replace:replaceDreadmaneLionMotion,draw:drawDreadmaneLion,sprite:'dreadmane_lion',selected:'head',palette:Object.keys(dreadmaneLionMotion.palette),shapeKeys:Object.keys(dreadmaneLionMotion.shape),tracks:['frontPawL','frontPawR','rearPawL','rearPawR','jawTip'],clip:'run',scale:6},
  slime:{name:'Slime / WoW slime motion',data:slimeMotion,defaults:defaultSlimeMotion,replace:replaceSlimeMotion,draw:drawSlime,sprite:'slime',selected:'crest',palette:Object.keys(slimeMotion.palette),shapeKeys:Object.keys(slimeMotion.shape),tracks:['crest','eyeL','eyeR','rimL','rimR'],clip:'run',scale:6},
  murk_wolf:{name:'Murk Wolf / motion transfer test',data:murkWolfMotion,defaults:defaultMurkWolfMotion,replace:replaceMurkWolfMotion,draw:drawMurkWolf,sprite:'murk_wolf',selected:'head',palette:Object.keys(murkWolfMotion.palette),shapeKeys:Object.keys(murkWolfMotion.shape),tracks:['frontPawL','frontPawR','rearPawL','rearPawR','jawTip'],clip:'run',scale:6},
  crawling_zombie:{name:'Crawling Zombie / crawling humanoid',data:crawlingZombieMotion,defaults:defaultCrawlingZombieMotion,replace:replaceCrawlingZombieMotion,draw:drawCrawlingZombie,sprite:'crawling_zombie',selected:'frontPawR',palette:Object.keys(crawlingZombieMotion.palette),shapeKeys:Object.keys(crawlingZombieMotion.shape),tracks:['frontPawL','frontPawR','rearPawL','rearPawR','head'],clip:'walk',scale:6},
  zombie:{name:'Zombie / shambling humanoid',data:zombieMotion,defaults:defaultZombieMotion,replace:replaceZombieMotion,draw:drawZombie,sprite:'zombie',selected:'handR',palette:['head','body','arms','legs'],tracks:['handR','handL','footR','footL'],clip:'walk',scale:5},
  safari_hunter:{name:'Safari Hunter / normal humanoid',data:safariHunterMotion,defaults:defaultSafariHunterMotion,replace:replaceSafariHunterMotion,draw:drawSafariHunter,sprite:'safari_hunter',selected:'head',palette:['head','body','arms','legs'],shapeKeys:Object.keys(safariHunterMotion.shape||{}),tracks:['handR','handL','footR','footL'],clip:'hunter_kneel_aim',scale:6},
  alan:{name:'Alan / Oathless Captain wilderness rig',data:alanMotion,defaults:defaultAlanMotion,replace:replaceAlanMotion,draw:drawAlan,sprite:'alan',selected:'head',palette:['head','body','arms','legs'],shapeKeys:Object.keys(alanMotion.shape),tracks:['handR','handL','footR','footL'],clip:'walk',scale:6},
  succubus:{name:'Succubus / winged humanoid',data:succubusMotion,defaults:defaultSuccubusMotion,replace:replaceSuccubusMotion,draw:drawSuccubus,sprite:'succubus',selected:'wingTipL',palette:['head','body','arms','legs'],tracks:['handL','handR','wingTipL','wingTipR','tailTip'],clip:'fly',scale:5},
  succubus_humanoid:{name:'Velvet Succubus / native human',data:succubusHumanoidMotion,defaults:defaultSuccubusHumanoidMotion,replace:replaceSuccubusHumanoidMotion,draw:drawSuccubusHumanoid,sprite:'succubus_humanoid',selected:'wingTipL',palette:['head','body','arms','legs'],tracks:['handL','handR','wingTipL','wingTipR','tailTip'],clip:'fly',scale:5},
  imp:{name:'Ember imp / small winged demon',data:impMotion,defaults:defaultImpMotion,replace:replaceImpMotion,draw:drawImp,sprite:'imp',selected:'wingTipL',palette:['head','body','arms','legs'],tracks:['handR','wingTipL','wingTipR','tailTip'],clip:'fly',scale:5},
  banshee_queen:{name:'Banshee Queen / equipped humanoid',data:bansheeMotion,defaults:defaultBansheeMotion,replace:replaceBansheeMotion,draw:drawBanshee,sprite:'banshee_queen',selected:'handL',palette:['head','body','arms','legs'],tracks:['handL','handR','footL','footR'],clip:'draw',scale:5},
  necromancer:{name:'Purple warlock / equipped humanoid',data:warlockMotion,defaults:defaultWarlockMotion,replace:replaceWarlockMotion,draw:drawWarlock,sprite:'necromancer',selected:'handR',palette:['head','body','arms','legs'],tracks:['handL','handR','footL','footR'],clip:'cast',scale:5},
  ...Object.fromEntries(NIGHT_KINDS.map(kind => {
    const data = nightMotions[kind];
    const selected = { carnivorous_flower: 'jawTop', night_stalker: 'frontPawR', burrower: 'head', mimic_vine: 'tendril6', poison_pod: 'sacR', carrion_pack: 'jaw', hunter: 'rifleMuzzle', elephant: 'trunkTip', zebra: 'frontPawR', pelican: 'wingTipR',fox:'head',forest_fox:'head',squashling:'head',chicken:'head',werewolf:'head',scorpion_boss:'tailTip' }[kind];
    return [kind, {
      name: nightRigLabels[kind], data, defaults: () => defaultNightMotion(kind),
      replace: model => replaceNightMotion(kind, model),
      draw: (c, actor, time, model = nightMotions[kind], pose) => drawNightRig(c, actor, time, model, pose),
      sprite: kind, selected: selected||'head', palette: Object.keys(data.palette), shapeKeys: Object.keys(data.shape),
      tracks: [selected, ...Object.keys(data.joints).filter(n => /^(foot|frontPaw|jaw|tendril|wingTip)/.test(n) && n !== selected)].slice(0, 5),
      clip: kind === 'carnivorous_flower' ? 'sway' : kind === 'mimic_vine' ? 'wrap' : 'run', scale: kind === 'elephant' ? 4 : 5,
    }];
  })),
  ...Object.fromEntries(
    BEAST_KINDS.map((kind) => [
      kind,
      {
        name:
          ['beetle','beetle_amber','beetle_amethyst','spider','tarantula'].includes(kind)
            ? kind==='beetle_amber'?'Burnished Amber Scarab / six articulated legs':kind==='beetle_amethyst'?'Amethyst Scarab / six articulated legs':kind==='tarantula'?'Sandy tarantula / eight legs':kind==='spider'?'Black spider / eight legs':"Jade scarab / six articulated legs"
            : kind[0].toUpperCase() + kind.slice(1) + " / quadruped",
        data: beastMotions[kind],
        defaults: () => defaultBeastMotion(kind),
        replace: (m) => replaceBeastMotion(kind, m),
        draw: drawBeast,
        sprite: kind,
        selected: kind.startsWith("beetle") ? "antennaL" : "head",
        palette: Object.keys(beastMotions[kind].palette),
        tracks:
          ['beetle','beetle_amber','beetle_amethyst','spider','tarantula'].includes(kind)
            ? ["foot0L", "foot1R", "foot2L", !kind.startsWith('beetle')?'foot3R':"antennaL"]
            : ["frontPawL", "frontPawR", "rearPawL", "rearPawR", "tailTip"],
        clip: "run",
        scale: 6,
      },
    ]),
  ),
  crocodile_broad: {name:'Broadback Alligator / heavy armored river hunter',data:broadAlligatorMotion,defaults:defaultBroadAlligatorMotion,replace:replaceBroadAlligatorMotion,draw:drawBroadAlligator,sprite:'crocodile_broad',selected:'tailMid',palette:['body','shade','light','mouth','eyes'],tracks:['frontPawL','frontPawR','rearPawL','rearPawR','tailTip'],clip:'run',scale:5},
  crocodile: {
    name: "Alligator / quadruped",
    data: alligatorMotion,
    defaults: defaultAlligatorMotion,
    replace: replaceAlligatorMotion,
    draw: drawAlligator,
    sprite: "crocodile",
    selected: "tailMid",
    palette: ["body", "shade", "light", "mouth"],
    tracks: ["frontPawL", "frontPawR", "rearPawL", "rearPawR", "tailTip"],
    clip: "run",
    scale: 5,
  },
  ...Object.fromEntries(
    SKELETON_KINDS.map((kind) => [
      kind,
      {
        name: {
          skeleton: "Skeleton / sword",
          archer: "Skeleton / archer",
          skeleton_unarmed: "Skeleton / unarmed",
          skeleton_boss: "Skeleton / horned boss",
          frost_skeleton_mage: "Frost skeletal mage",
          skeleton_wizard: "Skeletal wizard / caster",
          krampus: "Krampus / horned winter demon",
        }[kind],
        data: skeletonMotions[kind],
        defaults: () => defaultSkeletonMotion(kind),
        replace: (m) => replaceSkeletonMotion(kind, m),
        draw: drawSkeleton,
        sprite: kind,
        selected: "handR",
        palette: ["head", "headShade", "body", "bodyShade", "arms", "armShade", "legs", "legShade"],
        tracks: ["handL", "handR", "footL", "footR"],
        clip: "run",
      },
    ]),
  ),
  rhino: {
    name: "Rhino / quadruped",
    data: rhinoMotion,
    defaults: defaultRhinoMotion,
    replace: replaceRhinoMotion,
    draw: drawRhino,
    sprite: "rhino",
    selected: "hornTip",
    palette: ["body", "shade", "face", "horn"],
    tracks: ["frontPawL", "frontPawR", "rearPawL", "rearPawR", "hornTip"],
    clip: "run",
    scale: 6,
  },
  player: {
    name: "Player / humanoid",
    data: playerMotion,
    defaults: defaultNativePlayerMotion,
    replace: replacePlayerMotion,
    draw: drawPlayer,
    sprite: "explorer-teal",
    selected: "handR",
    palette: ["head", "body", "arms", "legs"],
    tracks: ["handL", "handR", "footL", "footR"],
    clip: "run",
  },
  wow_explorer_rebind: {
    name:'Explorer / direct WoW rebind',
    get data(){return wowExplorer??=defaultWoWExplorer();},
    defaults:defaultWoWExplorer,
    replace(model){wowExplorer=structuredClone(model);},
    draw:drawPlayer,
    sprite:'explorer-teal',selected:'head',
    palette:['head','body','arms','legs'],
    tracks:['handL','handR','footL','footR'],clip:'run',
  },
  explorer_turnaround: {
    name: 'Explorer / turnaround study',
    get data(){return explorerTurnaround??=defaultExplorerTurnaround();},
    defaults: defaultExplorerTurnaround,
    replace(model){explorerTurnaround={...model,explorerTurnaround:true};},
    draw: drawPlayer,
    sprite: 'explorer-teal',
    selected: 'head',
    palette: ['head','body','arms','legs'],
    tracks: ['shoulderL','elbowL','handL','hipL','kneeL','footL'],
    clip: 'idle',
  },
  lion: {
    name: "Lion / quadruped",
    data: lionMotion,
    defaults: defaultLionMotion,
    replace: replaceLionMotion,
    draw: drawLion,
    sprite: "lion",
    selected: "frontPawR",
    palette: ["head", "body", "mane", "legs", "tail"],
    tracks: ["frontPawL", "frontPawR", "rearPawL", "rearPawR", "tailTip"],
    clip: "run",
  },
  wolf: {
    name: "Wolf / quadruped",
    data: wolfMotion,
    defaults: defaultWolfMotion,
    replace: replaceWolfMotion,
    draw: drawWolf,
    sprite: "wolf",
    selected: "frontPawR",
    palette: Object.keys(wolfMotion.palette),shapeKeys:Object.keys(wolfMotion.shape),
    tracks: ["frontPawL", "frontPawR", "rearPawL", "rearPawR", "tailTip"],
    clip: "run",
  },
  bat: {
    scale: 5,
    name: "Bat / flying",
    data: batMotion,
    defaults: defaultBatMotion,
    replace: replaceBatMotion,
    draw: drawBat,
    sprite: "bat",
    selected: "wristR",
    palette: ["body", "head", "wing", "eyes"],
    tracks: ["wristL", "wristR", "wingTipL", "wingTipR"],
    clip: "fly",
  },
  ...Object.fromEntries(
    Object.entries(creatureMotions).map(([kind, data]) => [
      kind,
      {
        name: creatureRigLabels[kind],
        scale:
          kind === "dragon" ? 3 : kind === "fire_elemental" ? 5 : undefined,
        data,
        defaults: () => defaultCreatureMotion(kind),
        replace: (m) => replaceCreatureMotion(kind, m),
        draw: drawCreature,
        sprite: kind,
        selected: {
          fire_elemental: "flameCrown",
          water_elemental: "crest",
          dragon: "head",
          beholder: "eye",
          lesser_beholder: "eye",
          snake: "head",
          monkey: "handR",
          golem: "handR",
          vine: "jawTop",
          trap: "jawL",
        }[kind],
        palette: ["body", "shade", "face", "detail"],
        shapeKeys:
          kind === "snake"
            ? ["bodyWidth", "headRadius"]
            : kind === "golem" || kind === "vine"
              ? ["bodyWidth", "headRadius", "limbWidth"]
              : null,
        tracks: {
          beholder: ["eye", "stalk0Tip", "stalk1Tip", "stalk3Tip", "stalk4Tip"],
          lesser_beholder: ["eye", "stalk0Tip", "stalk1Tip", "stalk3Tip", "stalk4Tip"],
          fire_elemental: [
            "head",
            "handL",
            "handR",
            "trailMid", "trailTip",
            "flameCrown",
          ],
          water_elemental: ["head", "handL", "handR", "trailMid", "trailTip", "crest"],
          dragon: ["wingTipL", "wingTipR", "frontPawL", "frontPawR", "tailTip"],
          snake: ["segment2", "segment5", "tailTip", "jaw"],
          monkey: ["handL", "handR", "footL", "footR", "tailTip"],
          golem: ["handL", "handR", "footL", "footR"],
          vine: ["stem1", "stem2", "jawTop", "jawBottom"],
          trap: ["trigger", "hingeL", "jawL", "jawR"],
        }[kind],
        clip: {
          fire_elemental: "run",
          water_elemental: "idle",
          dragon: "run",
          snake: "slither",
          monkey: "run",
          golem: "walk",
          vine: "idle",
          trap: "snap",
        }[kind],
      },
    ]),
  ),
};
RIG_SUBJECTS.tiger={...RIG_SUBJECTS.lion,name:"Tiger / lion rig",data:tigerMotion,defaults:()=>defaultLionMotion(),replace:replaceTigerMotion,sprite:"tiger",draw:(c,a,t,m,p)=>drawLion(c,{...a,skin:"tiger"},t,m||tigerMotion,p)};
for(const [kind,model] of Object.entries(felineCoatMotions))RIG_SUBJECTS[kind]={
 name:model.name+' / articulate feline',data:model,defaults:()=>defaultFelineCoat(kind),
 replace:m=>Object.assign(model,structuredClone(m)),draw:(c,a,t,m,p)=>drawFelineCoat(c,a,t,m||model,p),
 sprite:kind,selected:'head',palette:Object.keys(model.palette).filter(k=>k!=='felinePattern'),shapeKeys:Object.keys(model.shape),
 tracks:['frontPawL','frontPawR','rearPawL','rearPawR','tailTip'],clip:'run',scale:6};
Object.assign(RIG_SUBJECTS,BRINEBELL_RIGS);
RIG_SUBJECTS.tsetse={...RIG_SUBJECTS.bat,name:"Tsetse fly / winged rig",sprite:"bat"};
function defaultBartokMotion(){
 const model=defaultBatMotion();model.name='Bartok / pink-eared bat companion';
 Object.assign(model.palette,{body:'#c5aaa0',bodyShade:'#84666a',head:'#ead1c3',wing:'#b08389',wingShade:'#76505d',bone:'#755563',eyes:'#eaa677',outline:'#49313b',ears:'#e9859d'});
 model.shape={...model.shape,headRadius:model.shape.headRadius*.94,earSize:model.shape.earSize*1.12};
 return model;
}
const bartokMotion=defaultBartokMotion();
RIG_SUBJECTS.bartok={name:'Bartok / pink-eared bat companion',data:bartokMotion,defaults:defaultBartokMotion,
 replace:model=>{if(!validateBatMotion(model))throw Error('Invalid Bartok bat rig');Object.assign(bartokMotion,structuredClone(model));},
 draw:(c,a,t,m,p)=>drawBat(c,a,t,m||bartokMotion,p),sprite:'bartok',selected:'head',
 palette:Object.keys(bartokMotion.palette),shapeKeys:Object.keys(bartokMotion.shape),
 tracks:['head','earL','earR','wingTipL','wingTipR'],clip:'idle',scale:6};
// Boatless Captain uses the editable humanoid rig until a dedicated motion pack is authored.
RIG_SUBJECTS.boatless_captain={...RIG_SUBJECTS.player,name:"Boatless Captain / controller humanoid",sprite:"boatless_captain"};
RIG_SUBJECTS.coatless_captain={...RIG_SUBJECTS.boatless_captain,name:"Coatless Captain / controller humanoid",sprite:"coatless_captain"};
RIG_SUBJECTS.april={...RIG_SUBJECTS.boatless_captain,name:"April / current native resident",sprite:"april",draw:(c,a,t,m,p)=>drawVillager(c,{...a,villagerId:"april"},t)};
RIG_SUBJECTS.captain={...RIG_SUBJECTS.boatless_captain,name:"Captain / controller humanoid",sprite:"captain"};
RIG_SUBJECTS.skeleton_armored_archer={...RIG_SUBJECTS.archer,name:'Skeleton / armored archer',sprite:'skeleton_armored_archer',draw:(c,a,t,m,p)=>drawSkeleton(c,{...a,kind:'skeleton_armored_archer'},t,m||skeletonMotions.archer,p)};
RIG_SUBJECTS.lesser_beholder={...RIG_SUBJECTS.beholder,name:'Lesser beholder / shared beholder rig',sprite:'lesser_beholder'};
for (const [kind, subject] of Object.entries(CREATURE_PACK_SUBJECTS)) {
  // The dedicated editable otter supersedes the pack's legacy default subject.
  if(kind==='river_otter'&&Object.hasOwn(RIG_SUBJECTS,kind))continue;
  if (Object.hasOwn(RIG_SUBJECTS, kind)) throw new Error(`Creature pack rig subject already exists: ${kind}`);
  RIG_SUBJECTS[kind] = subject;
}
// Preserve the existing Krampus identity and stats; replace only its visual rig.
RIG_SUBJECTS.krampus=REMADE_CREATURE_SUBJECTS.krampus;
for(const [kind,info] of Object.entries(REED_SHARKS)){
 const data=reedSharkMotions[kind];
 RIG_SUBJECTS[kind]={name:info.name,data,defaults:()=>defaultReedSharkMotion(kind),replace:m=>replaceReedSharkMotion(kind,m),
  draw:(c,a,t,m,pose)=>drawReedShark(c,a,t,m||data,pose,kind),sprite:kind,selected:'fin',
  palette:Object.keys(data.palette),shapeKeys:Object.keys(data.shape),tracks:['frontPawL','frontPawR','rearPaw','finTip'],clip:'walk',scale:5};
}
for(const kind of CLASSIC_OLTHOI_KINDS){
 const data=classicOlthoiMotions[kind];
 RIG_SUBJECTS[kind]={name:data.name,data,defaults:()=>defaultClassicOlthoiMotion(kind),replace:m=>replaceClassicOlthoiMotion(kind,m),
 draw:(c,a,t,m,pose)=>drawClassicOlthoiRig(c,{...a,kind},t,m||data,pose),sprite:kind,selected:'head',
 palette:Object.keys(data.palette),shapeKeys:Object.keys(data.shape),tracks:['head','clawTipL','clawTipR','footL','footR'].filter(n=>data.joints[n]),clip:'walk',scale:4};
}
export const rigSubject = (name) =>
  RIG_SUBJECTS[name?.startsWith("explorer") ? "player" : name==='baby_spider'?'spider':name==='tsetse'?'tsetse':name];

