import {ADULT_DRAGON_VARIANTS,adultDragonStats} from './dragon-adult-variants.mjs';
import {migrateTreeEntEvent} from './retired-tree-ent.mjs';
import {OLTHOI_FIELDS,isRetiredOlthoiKind} from './olthoi-island-layout.mjs';
import {BRINEBELL_RIGS} from './brinebell-rigs.mjs';
import {brinebellConfig,replaceBrinebellConfig,validateBrinebellConfig} from './brinebell-data.mjs';
import {CROSSFIRE_EVENT} from './combat-tactics-state.mjs';
import {COMBO_ENCOUNTERS, hasEncounterLayout} from './encounter-layout-data.mjs';
import {BIOME_MIXED_EVENTS} from './biome-encounters.mjs';
import {SMOKE_MONSTER_EVENT} from './smoke-monster-event.mjs';
import {honeyCatMotion,validateHoneyCat,replaceHoneyCat} from './honey-cat.mjs';
import {fireflyMotion,validateFireflyMotion,replaceFireflyMotion} from './firefly-motion.mjs';
import {shoreGoblinMotion,validateShoreGoblinMotion,replaceShoreGoblinMotion} from './shore-goblin-motion.mjs';
import {villagerMotion,defaultVillagerMotion,validateVillagerMotion,replaceVillagerMotion} from './villager-motion.mjs';
import {lagoonMermaidMotion,validateLagoonMermaidMotion,replaceLagoonMermaidMotion} from './lagoon-mermaid-rig.mjs';
import {pintoHorseMotion,validatePintoHorseMotion,replacePintoHorseMotion} from './pinto-horse-rig.mjs';
import {alleyGoblinMotion,validateAlleyGoblinMotion,replaceAlleyGoblinMotion} from './alley-goblin-motion.mjs';
import {wizardMouseMotion,validateWizardMouseMotion,replaceWizardMouseMotion} from './wizard-mouse-motion.mjs';
import {gloamwhiskerMotion,validateGloamwhiskerMotion,replaceGloamwhiskerMotion} from './gloamwhisker-motion.mjs';
import {reaperMotion,validateReaperMotion,replaceReaperMotion} from './reaper-motion.mjs';
import {safariHunterMotion,validateSafariHunterMotion,replaceSafariHunterMotion} from './safari-hunter-motion.mjs';
import {alanMotion,validateAlanMotion,replaceAlanMotion} from './alan-motion.mjs';
import {oathlessCaptainMotion,validateOathlessCaptainMotion,replaceOathlessCaptainMotion} from './oathless-captain-motion.mjs';
import {REED_SHARKS,FIELD_SHARK_SIZE_MULTIPLIER} from './reed-shark-data.mjs';
import {reedSharkMotions,validateReedSharkMotion,replaceReedSharkMotion} from './reed-shark-motion.mjs';
import {dreadmaneLionMotion,validateDreadmaneLionMotion,replaceDreadmaneLionMotion} from './dreadmane-lion-motion.mjs';
import {slimeMotion,validateSlimeMotion,replaceSlimeMotion} from './slime-motion.mjs';
import {wolfMotion, validateWolfMotion, replaceWolfMotion} from './wolf-motion.mjs';
import {murkWolfMotion, validateMurkWolfMotion, replaceMurkWolfMotion} from './murk-wolf-motion.mjs';
import {npcQuestConfig, validateNpcQuestConfig, replaceNpcQuestConfig} from './npc-quest-data.mjs';
import {warlockMotion,validateWarlockMotion,replaceWarlockMotion} from './warlock-motion.mjs';
import {rainwrightMotion,replaceRainwrightMotion} from './rainwright-motion.mjs';
import {bansheeMotion,validateBansheeMotion,replaceBansheeMotion} from './banshee-motion.mjs';
import {BANSHEE_SET} from './items.mjs';
import {SUCCUBUS_DROPS} from './items.mjs';
import {succubusMotion,validateSuccubusMotion,replaceSuccubusMotion} from './succubus-motion.mjs';
import {impMotion,validateImpMotion,replaceImpMotion} from './imp-motion.mjs';
import {zombieMotion,validateZombieMotion,replaceZombieMotion} from './zombie-motion.mjs';
import {ghostMotion,validateGhostMotion,replaceGhostMotion} from './ghost-motion.mjs';
import {GHOST_DROPS} from './items.mjs';
import {WILD_FAUNA_DEFAULTS,DEER_KINDS,PEACEFUL_FAUNA_KINDS} from './wild-fauna-data.mjs';
import {CREATURE_PACK_DEFAULTS, CREATURE_PACK_EVENTS} from './creature-packs/index.mjs';
import {ARENA_SUBJECTS,arenaRigPack,replaceArenaRig} from './tv-arena-creatures.mjs';
import { NIGHT_KINDS, nightMotions, validateNightMotion, replaceNightMotion } from './night-rigs.mjs';
import {
  beastMotions,
  validateBeastMotion,
  replaceBeastMotion,
} from "./beast-motion.mjs";
import {
  alligatorMotion,
  validateAlligatorMotion,
  replaceAlligatorMotion,
} from "./alligator-motion.mjs";
import {
  skeletonMotions,
  validateSkeletonMotion,
  replaceSkeletonMotion,
} from "./skeleton-motion.mjs";
import {
  playerMotion,
  replacePlayerMotion,
  validatePlayerMotion,
  upgradePlayerMotion,
} from "./player-motion.mjs";
import {
  rhinoMotion,
  validateRhinoMotion,
  replaceRhinoMotion,
} from "./rhino-motion.mjs";
import {
  lionMotion,
  tigerMotion,
  replaceLionMotion,
  replaceTigerMotion,
  validateLionMotion,
} from "./lion-motion.mjs";
import {
  batMotion,
  validateBatMotion,
  replaceBatMotion,
} from "./bat-motion.mjs";
import {
  creatureMotions,
  validateCreatureMotion,
  replaceCreatureMotion,
} from "./creature-motion.mjs";
import { applyRigSpriteOverrides } from "./rig-sprite-storage.mjs";
import { GRAVEYARD_EVENTS } from './graveyard-events.mjs';
export const RULE_DEFAULTS = {
  startingTraps: 3,
  potionHeal: 45,
  visionRadius: 280,
  dashCooldown: 3,
  dashSpeed: 360,
  dashDuration: 0.28,
  portalGrace: 10,
  portalDamage: 0.5,
  sealHold: 2.5,
  sealDuration: 3,
  arrowGravity: 180,
  bowSpeed: 180,
  bowBonusSpeed: 300,
  trapDuration: 35,
  captureTime: 2,
};
export const rules = { ...RULE_DEFAULTS };
const part = (name, parent, x, y, w, h, color, motion = "none") => ({
  name,
  parent,
  x,
  y,
  w,
  h,
  color,
  motion,
  angle: 0,
  pivotX: 0.5,
  pivotY: 0,
  source: "",
  rect: [0, 0, 48, 48],
  views: {},
});
export function rigPreset(type = "quadruped") {
  const r = {
    type,
    mode: "rig",
    stride: 4,
    rate: 8,
    bob: 1,
    tailThickness: 3,
    tailLength: 26,
    tailSegments: 9,
    tailTaper: 0.8,
    tailSwing: 5,
    tailTip: 3,
    parts: [],
  };
  if (type === "humanoid")
    r.parts = [
      part("legL", "", -5, 8, 6, 12, "#80694d", "legL"),
      part("footL", "legL", 0, 9, 8, 4, "#243b31"),
      part("legR", "", 5, 8, 6, 12, "#80694d", "legR"),
      part("footR", "legR", 0, 9, 8, 4, "#243b31"),
      part("body", "", 0, -3, 17, 16, "#638d70"),
      part("armL", "body", -11, 3, 5, 12, "#d9ab76", "armL"),
      part("handL", "armL", 0, 10, 7, 5, "#d9ab76"),
      part("armR", "body", 11, 3, 5, 12, "#d9ab76", "armR"),
      part("handR", "armR", 0, 10, 7, 5, "#d9ab76"),
      part("head", "body", 0, -19, 18, 19, "#d9ab76"),
    ];
  else if (type === "plant")
    r.parts = [
      part("base", "", 0, 17, 25, 8, "#456740"),
      part("head", "", 0, -18, 23, 15, "#bb554d"),
    ];
  else if (type === "serpent")
    r.parts = [part("head", "", 0, -17, 12, 13, "#73924e")];
  else if (type === "winged")
    r.parts = [
      part("wingL", "", -5, 0, 21, 9, "#815d91", "wingL"),
      part("wingR", "", 5, 0, 21, 9, "#815d91", "wingR"),
      part("body", "", 0, -4, 12, 17, "#675171"),
      part("head", "", 0, -11, 12, 10, "#866294"),
    ];
  else
    r.parts = [
      part("legFL", "", -9, -5, 5, 11, "#b88c49", "legL"),
      part("footFL", "legFL", 0, 8, 7, 4, "#d9b16c"),
      part("legFR", "", 9, -5, 5, 11, "#b88c49", "legR"),
      part("footFR", "legFR", 0, 8, 7, 4, "#d9b16c"),
      part("legBL", "", -8, 10, 5, 10, "#b88c49", "legR"),
      part("footBL", "legBL", 0, 8, 7, 4, "#d9b16c"),
      part("legBR", "", 8, 10, 5, 10, "#b88c49", "legL"),
      part("footBR", "legBR", 0, 8, 7, 4, "#d9b16c"),
      part("body", "", 0, -10, 18, 28, "#cba057"),
      part("head", "", 0, -22, 24, 20, "#9b7138"),
    ];
  return r;
}
// Keep the editor's base stats aligned with NIGHT_EVENTS without importing AI
// (night-enemies depends on these definitions). Saved stat edits still win.
const NIGHT_CREATURE_DEFAULTS = {
  night_stalker: { type: 'quadruped', hp: 85, speed: 80, damage: 16 },
  carrion_pack: { type: 'quadruped', hp: 48, speed: 72, damage: 10 },
  burrower: { type: 'serpent', hp: 80, speed: 64, damage: 18 },
  mimic_vine: { type: 'plant', hp: 65, speed: 0, damage: 12 },
  carnivorous_flower: { type: 'plant', hp: 115, speed: 0, damage: 14 },
  poison_pod: { type: 'plant', hp: 45, speed: 0, damage: 7 },
  hunter: { type: 'humanoid', hp: 210, speed: 68, damage: 24 },
  elephant: { type: 'quadruped', hp: 260, speed: 44, damage: 24 },
  zebra: { type: 'quadruped', hp: 65, speed: 110, damage: 9 },
  pelican: { type: 'winged', hp: 55, speed: 85, damage: 10 },
  scorpion_boss:{type:'quadruped',hp:420,speed:46,damage:24},
  werewolf:{type:'humanoid',hp:115,speed:85,damage:17},
  chicken:{type:'winged',hp:22,speed:88,damage:0},
  squashling:{type:'humanoid',hp:72,speed:48,damage:13},
  fox: {type:'quadruped',hp:48,speed:92,damage:9},
  forest_fox: {type:'quadruped',hp:58,speed:88,damage:10},
};
export function creatureDefaults(kind) {
  const night = NIGHT_CREATURE_DEFAULTS[kind];
  const type =
    kind.startsWith("explorer") ||
    ["skeleton", "skeleton_caster", "skeleton_wizard", "necromancer", "banshee_queen", "succubus", "imp", "zombie", "archer", "golem", "monkey", "hunter"].includes(kind)
      ? "humanoid"
      : ["vine", "carnivorous_flower", "mimic_vine", "poison_pod"].includes(kind)
        ? "plant"
        : ["snake", "anaconda"].includes(kind)
          ? "serpent"
          : ["bat", "wasp", "bee", "tsetse", "pelican"].includes(kind)
            ? "winged"
            : "quadruped";
  const rig = rigPreset(night?.type || type);
  rig.mode = "rig";
  if (kind === "crocodile") {
    rig.tailThickness = 8;
    rig.tailTaper = 0.95;
    rig.tailLength = 34;
    rig.tailTip = 1;
  }
  return {
    name: kind,
    faction: kind.startsWith("explorer") ? "ally" : kind==="chicken"?"neutral":"enemy",
    aiKind: kind,
    startArea: kind === "crocodile" ? "deep_water" : "any",
    rig,
    behaviors: {
      roam: true,
      health: true,
      requiredStartArea: kind === "crocodile",
      loot: false,
      hunt: true,
      jump: ["monkey","lion","tiger","panther"].includes(kind),
      circle: ["lion", "panther", "bat", "wasp", "tsetse", "fire_elemental", "water_elemental"].includes(
        kind,
      ),
      dash: [
        "lion",
        "panther",
        "crocodile",
        "boar",
        "snake",
        "bat",
        "wasp",
        "tsetse",
      ].includes(kind),
      melee: true,
      ranged: ["archer", "skeleton_wizard"].includes(kind),
      fireball: ["fire_elemental", "water_elemental"].includes(kind),
      fireTrail: ["fire_elemental", "dragon"].includes(kind),
      tailSwipe: kind === "dragon",
      flameBreath: kind === "dragon",
      steal: kind === "monkey",
      root: kind === "vine",
      banana: kind === "monkey",
      poisonSpit: kind === "vine",
    },
    stats: {
      hp: night?.hp ?? 80,
      speed: night?.speed ?? 60,
      damage: night?.damage ?? 12,
      detection: 600,
      attackRange: kind==='forest_fox'?35:65,
      windup: kind==='forest_fox'?0.5:0.65,
      recovery: kind==='forest_fox'?1.05:0.8,
      dashCooldown: kind === "panther" ? 0.65 : 1.8,
      dashDistance: kind === "panther" ? 80 : 163,
      dashSpeed: 340,
      ...(kind === 'panther' ? {energyMax:100,energyRegen:16,restEnergyRegen:22,swipeEnergy:18,biteEnergy:25,swoopEnergy:48} : {}),
      rangedCooldown: 2.3,
      dropChance: 1,
      bananaCooldown: 2.5,
      bananaSpeed: 180,
      spitCooldown: 3.5,
      spitSpeed: 190,
      poisonDuration: 4,
      poisonDamage: 2,
      fireCooldown: kind === "dragon" ? 3.2 : 2.4,
      fireDamage: kind === "dragon" ? 18 : 12,
      burnDamage: kind === "dragon" ? 4 : 3,
      flameRange: 190,
      stunDuration: 1.5,
      knockback: 85,
    },
    drops: [],
    lootDrops: [],
    sounds: { attack: "attack", hurt: "hurt", defeat: "defeat" },
  };
}
export const creatures = {};
for (const name of [
  ...NIGHT_KINDS,
  "lion",
  "panther",
  "wolf",
  "crocodile",
  "boar",
  "snake",
  "anaconda",
  "bat",
  "raven", "crow",
  "beetle",
  "wasp",
  "bee", "bee_hive",
  "tsetse",
  "vine",
  "golem",
  "monkey",
  "skeleton",
  "skeleton_caster",
  "necromancer",
  "archer",
  "rhino",
  "dragon",
  "fire_elemental",
  "water_elemental",
  "beholder",
  "lesser_beholder",
          ...GRAVEYARD_EVENTS.map(e=>e.kind),
  "explorer-teal",
  "explorer-coral",
  "explorer-blue",
  "explorer-gold",
  "explorer-purple",
  "explorer-green",
])
  creatures[name] = creatureDefaults(name);
for(const [kind,base] of [['tiger','lion'],['gorilla','golem'],['white_lion','lion'],['snow_leopard','panther'],['spider','beetle'],['tarantula','beetle'],['baby_spider','beetle'],['spider_egg','beetle']]){
  creatures[kind]=creatureDefaults(base);creatures[kind].name=kind;creatures[kind].aiKind=base;
}
const beetleVariants=[['beetle_amber','Burnished Amber Scarab'],['beetle_amethyst','Amethyst Scarab']];
for(const [kind,name] of beetleVariants)creatures[kind]={...structuredClone(creatures.beetle),name,aiKind:'beetle',testOnly:true};
creatures.skeleton_armored_archer={...creatureDefaults('archer'),name:'Armored Skeleton Archer',aiKind:'archer',testOnly:true,stats:{...creatures.archer.stats}};
creatures.gorilla_modern={...creatureDefaults('golem'),name:'Gorilla',aiKind:'golem'};
creatures.gorilla.testOnly=true;
for(const spec of Object.values(ADULT_DRAGON_VARIANTS))creatures[spec.id]={...creatureDefaults('dragon'),name:spec.name,aiKind:'dragon',testOnly:true,stats:adultDragonStats(creatures.dragon.stats)};
creatures.frost_lion={...creatureDefaults('lion'),name:'Frost Lion',aiKind:'lion',startArea:'ice',testOnly:true};
for(const kind of ['lion','wolf','bat','panther','tiger'])creatures[kind].tamable=true;
creatures.grim_reaper={...creatureDefaults('skeleton'),name:'Grim Reaper',aiKind:'grim_reaper'};
Object.assign(creatures.grim_reaper.stats,{hp:220,speed:54,damage:22,attackRange:88,detection:600,drainRange:240});
Object.assign(creatures.grim_reaper.behaviors,{jump:false,melee:true,hunt:true,drain:true});
creatures.grim_reaper.gearRewardPool={items:['reaper_scythe','reaper_hood','reaper_chest','reaper_gloves','reaper_skirt','deaths_shroud'],source:'Grim Reaper gear'};
creatures.oathless_captain={...creatureDefaults('skeleton'),name:'Oathless Captain',aiKind:'oathless_captain'};
creatures.alan={...creatureDefaults('skeleton'),name:'Alan',aiKind:'alan',faction:'ally'};
Object.assign(creatures.alan.stats,{hp:180,speed:86,damage:18,attackRange:62});
Object.assign(creatures.alan.behaviors,{jump:false,melee:true,hunt:true});
Object.assign(creatures.oathless_captain.stats,{hp:190,speed:68,damage:17,attackRange:72,detection:600,recovery:.8,dashCooldown:6,dashSpeed:240,bashCooldown:6});
Object.assign(creatures.oathless_captain.behaviors,{jump:true,melee:true,dash:true,hunt:true});
creatures.moonblossom_stalker={...creatureDefaults('skeleton'),name:'Briar Maw',aiKind:'moonblossom_stalker',faction:'enemy',startArea:'temple',testOnly:true};
Object.assign(creatures.moonblossom_stalker.stats,{hp:260,speed:76,damage:22,detection:170,attackRange:38,windup:.43,recovery:.7});
Object.assign(creatures.moonblossom_stalker.behaviors,{jump:false,melee:true,ranged:false,hunt:true,roam:false});
creatures.moonblossom_stalker.lootDrops=[{item:'gold',qty:5,chance:100,source:'Briar Maw'}];
for(const [kind,v] of Object.entries(OLTHOI_FIELDS)){
 const def=creatures[kind]={...creatureDefaults('beetle'),name:v.name,aiKind:kind,faction:'enemy',startArea:'any',testOnly:true,tamable:false};
 Object.assign(def.stats,{hp:v.hp,speed:v.speed,damage:v.damage,detection:v.detection,attackRange:v.range,windup:.56,recovery:1.05,fireCooldown:3.6,poisonDamage:3,poisonDuration:3.2});
 Object.assign(def.behaviors,{jump:false,melee:true,fireball:kind==='olthoi_classic_soldier',ranged:false,...(kind==='olthoi_classic_scout'?{dash:true}:{}),roam:true,hunt:true});
 def.lootDrops=[{item:'gold',qty:v.gold,chance:kind==='olthoi_classic_queen'?100:48,source:v.name}];
}
creatures.tiki_crab_witch_doctor={...creatureDefaults('golem'),name:'Tiki Crab Witch Doctor',aiKind:'tiki_crab_witch_doctor',faction:'enemy',startArea:'sand'};
Object.assign(creatures.tiki_crab_witch_doctor.stats,{hp:230,speed:52,damage:18,detection:310,attackRange:245,windup:1.3,recovery:.42});
Object.assign(creatures.tiki_crab_witch_doctor.behaviors,{jump:false,melee:false,ranged:false,hunt:true,roam:false});
creatures.tiki_crab_witch_doctor.lootDrops=[{item:'gold',qty:5,chance:100,source:'Tiki Crab Witch Doctor'}];
creatures.drowned_reef={...creatureDefaults('skeleton'),name:'Drowned Reefspawn',aiKind:'drowned_reef',faction:'enemy',startArea:'sand'};
Object.assign(creatures.drowned_reef.stats,{hp:52,speed:67,damage:9,detection:300,attackRange:45,windup:.48,recovery:1.5});
Object.assign(creatures.drowned_reef.behaviors,{jump:false,melee:true,hunt:true,roam:false});
creatures.xeno_stalker={...creatureDefaults('skeleton'),name:'Moonblossom Hive Stalker',aiKind:'xeno_stalker',faction:'enemy'};
Object.assign(creatures.xeno_stalker.stats,{hp:112,speed:107.5,damage:12,detection:145,attackRange:47,windup:.55,recovery:.8});
Object.assign(creatures.xeno_stalker.behaviors,{jump:false,melee:true,hunt:true,roam:false});
creatures.xeno_stalker.lootDrops=[{item:'gold',qty:3,chance:35,source:'Hive Stalker'}];
creatures.xeno_queen={...creatureDefaults('skeleton'),name:'Moonblossom Hive Queen',aiKind:'xeno_queen',faction:'enemy'};
Object.assign(creatures.xeno_queen.stats,{hp:280,speed:77.5,damage:21,detection:145,attackRange:68,windup:.9,recovery:1.1});
Object.assign(creatures.xeno_queen.behaviors,{jump:false,melee:true,hunt:true,roam:false});
creatures.xeno_queen.lootDrops=[{item:'gold',qty:8,chance:100,source:'Hive Queen'}];
creatures.hive_brood_egg={...creatureDefaults('beetle'),name:'Moonblossom Brood Pod',aiKind:'hive_brood_egg',faction:'enemy',stationary:true,tamable:false,startArea:'temple',testOnly:true};
Object.assign(creatures.hive_brood_egg.stats,{hp:26,speed:0,damage:0,detection:66,attackRange:0});
Object.assign(creatures.hive_brood_egg.behaviors,{jump:false,melee:false,ranged:false,hunt:false,roam:false});
creatures.hive_brood_egg.lootDrops=[];
creatures.hive_skitterling={...creatureDefaults('beetle'),name:'Moonblossom Skitterling',aiKind:'hive_skitterling',faction:'enemy',tamable:false,startArea:'temple',testOnly:true};
Object.assign(creatures.hive_skitterling.stats,{hp:36,speed:133.75,damage:7,detection:150,attackRange:22,windup:.34,recovery:.72});
Object.assign(creatures.hive_skitterling.behaviors,{jump:false,melee:true,ranged:false,hunt:true,roam:false});
creatures.hive_skitterling.lootDrops=[{item:'gold',qty:3,chance:20,source:'Moonblossom Skitterling'}];
creatures.shore_goblin={...creatureDefaults('skeleton'),name:'Shore goblin',aiKind:'shore_goblin',startArea:'sand'};
Object.assign(creatures.shore_goblin.stats,{hp:72,speed:65,damage:11,attackRange:52,detection:600});
Object.assign(creatures.shore_goblin.behaviors,{requiredStartArea:true,jump:false,melee:true,hunt:true});
creatures.bullywug={...structuredClone(creatures.shore_goblin),name:'Bullywug',aiKind:'shore_goblin'};
creatures.dreadmane_lion={...creatureDefaults('lion'),name:'Dreadmane Lion',aiKind:'dreadmane_lion'};
Object.assign(creatures.dreadmane_lion.stats,{hp:220,speed:76,damage:18,attackRange:72,detection:600,recovery:1,dashCooldown:5,dashSpeed:265,roarRange:125,roarCooldown:8});
Object.assign(creatures.dreadmane_lion.behaviors,{jump:false,melee:true,dash:true,hunt:true});
for(const [kind,info] of Object.entries(REED_SHARKS)){
 creatures[kind]=creatureDefaults(kind);
 creatures[kind].name=info.name;
 Object.assign(creatures[kind].stats,{hp:info.hp,speed:info.speed,damage:info.damage,attackRange:info.radius+24,detection:126});
 Object.assign(creatures[kind].rig,{tailLength:0});
}
creatures.reed_shark_field={...creatureDefaults('forest_fox'),name:'Reed Shark',aiKind:'reed_shark_field',faction:'enemy'};
Object.assign(creatures.reed_shark_field.stats,{hp:58,speed:83,damage:11,detection:125,attackRange:42*FIELD_SHARK_SIZE_MULTIPLIER,windup:.43,recovery:.65});
creatures.slime={...creatureDefaults('slime'),name:'Location slime',aiKind:'slime'};
Object.assign(creatures.slime.stats,{hp:46,speed:43,damage:8,attackRange:54,detection:420,windup:.72,recovery:1.05});
Object.assign(creatures.slime.behaviors,{jump:false,melee:true,dash:false,hunt:true});
// Available in the workshop; no encounter or normal wolf is replaced.
creatures.murk_wolf={...creatureDefaults('wolf'),name:'Murk Wolf',aiKind:'wolf',testOnly:true};
for(const kind of ['raven','crow']){creatures[kind].rig=creatureDefaults('bat').rig;Object.assign(creatures[kind].stats,{hp:45,speed:90,damage:9});creatures[kind].tamable=true;}
Object.assign(creatures.spider.stats,{hp:70,speed:68,damage:11});
Object.assign(creatures.tarantula.stats,{hp:110,speed:48,damage:16});
Object.assign(creatures.anaconda.stats,{hp:380,speed:46,damage:26,attackRange:145,windup:.9,recovery:1.1,dashCooldown:2.5,dashSpeed:240,dashDistance:116,detection:750});
Object.assign(creatures.anaconda.rig,{tailThickness:12,tailLength:390,tailSegments:40,tailTip:2});
creatures.banshee_queen=creatureDefaults('banshee_queen');
Object.assign(creatures.banshee_queen.stats,{hp:340,speed:44,damage:24,windup:.8,rangedRange:420,rangedCooldown:2.4,dashCooldown:8,frostCooldown:12});
Object.assign(creatures.banshee_queen.behaviors,{ranged:true,melee:false,loot:true,dash:true,frostShot:true});
creatures.banshee_queen.gearRewardPool={items:BANSHEE_SET,source:'Banshee Queen gear'};
for (const [kind, stats] of [
  ['beholder', {hp:520,speed:34,damage:34,detection:420,rangedRange:230,rangedCooldown:2.8,rayWindup:.78}],
  ['lesser_beholder', {hp:145,speed:42,damage:16,detection:340,rangedRange:210,rangedCooldown:3.2,rayWindup:.85}],
]) {
  creatures[kind] = creatureDefaults(kind);
  creatures[kind].name = kind === 'beholder' ? 'Beholder' : 'Lesser beholder';
  creatures[kind].aiKind = kind;
  Object.assign(creatures[kind].stats, stats);
  Object.assign(creatures[kind].behaviors, {ranged:true,melee:false,loot:true,jump:false,dash:false});
}
creatures.beholder.gearRewardPool={items:['arcanist_circlet','arcanist_robe','arcanist_gloves','mender_focus','groveheart_focus'],chance:1,source:'Beholder arcane cache'};
creatures.lesser_beholder.gearRewardPool={items:['mender_focus','bogglass_charm'],chance:.5,source:'Lesser beholder cache'};
creatures.succubus=creatureDefaults('succubus');
Object.assign(creatures.succubus.stats,{hp:180,speed:56,damage:18,detection:520,attackRange:112,windup:.75,recovery:1.6});
Object.assign(creatures.succubus.behaviors,{ranged:true,melee:true,loot:true,dash:false,jump:false});
creatures.succubus.gearRewardPool={items:SUCCUBUS_DROPS,source:'Succubus gear'};
creatures.succubus_humanoid={...creatureDefaults('succubus'),name:'Velvet Succubus',aiKind:'succubus',stats:{...creatures.succubus.stats},behaviors:{...creatures.succubus.behaviors},gearRewardPool:{...creatures.succubus.gearRewardPool}};
creatures.imp=creatureDefaults('imp');
Object.assign(creatures.imp.stats,{hp:60,speed:70,damage:14,detection:500,windup:.9,rangedRange:330,rangedCooldown:3});
Object.assign(creatures.imp.behaviors,{ranged:true,melee:false,loot:true,dash:false,jump:false});
creatures.zombie=creatureDefaults('zombie');
creatures.ghost={...creatureDefaults('zombie'),name:'Restless ghost',aiKind:'ghost'};
Object.assign(creatures.ghost.stats,{hp:76,speed:54,damage:12,detection:380,attackRange:56,windup:.6,recovery:1.2});
Object.assign(creatures.ghost.behaviors,{ranged:false,melee:true,loot:true,dash:false,jump:false,hunt:true});
creatures.ghost.gearRewardPool={items:GHOST_DROPS,chance:.47,source:'Spectral ghost gear'};
creatures.restless_wraith={...structuredClone(creatures.ghost),name:'Restless Wraith',aiKind:'ghost'};
creatures.flame_skull=creatureDefaults('ghost');
Object.assign(creatures.flame_skull,{name:'Flame skull',aiKind:'flame_skull'});
Object.assign(creatures.flame_skull.stats,{hp:420,speed:54,damage:22,detection:500});
Object.assign(creatures.flame_skull.behaviors,{ranged:false,melee:false,dash:false,jump:false});
Object.assign(creatures.zombie.stats,{hp:80,speed:32,damage:14,detection:360,attackRange:54,windup:.65,recovery:1.25});
Object.assign(creatures.zombie.behaviors,{ranged:false,melee:true,loot:true,dash:false,jump:false});
creatures.crawling_zombie={...creatureDefaults('zombie'),name:'Crawling Zombie',aiKind:'zombie',stats:{...creatures.zombie.stats,speed:46},behaviors:{...creatures.zombie.behaviors}};
for(const [kind,settings]of Object.entries(WILD_FAUNA_DEFAULTS)){
 creatures[kind]=creatureDefaults(kind);const cfg=creatures[kind];cfg.name=settings.name;cfg.faction=settings.faction;
 Object.assign(cfg.stats,{hp:settings.hp,speed:settings.speed,damage:settings.damage,detection:kind==='scorpion'?150:240,attackRange:kind==='scorpion'?44:40});
 Object.assign(cfg.behaviors,{hunt:true,melee:!PEACEFUL_FAUNA_KINDS.includes(kind),dash:false,jump:false});
 if(DEER_KINDS.includes(kind))cfg.lootDrops=[{item:'meat',qty:kind==='stag'?2:1,chance:kind==='baby_deer'?50:100}];
 if(kind==='pig'||kind==='pig_spotted')cfg.lootDrops=[{item:'meat',qty:1,chance:100}];
}
creatures.scorpion_boss.lootDrops=[{item:'ash_reliquary',qty:1,chance:100,manualPickup:true,source:'Matriarch antivenom relic'},{item:'meat',qty:3,chance:100}];
creatures.scorpion_boss.gearRewardPool={items:['waykeeper_shield','wayfinder_quiver','bogglass_charm','bastion_shield'],chance:1,source:'Matriarch regional gear'};
creatures.chicken.lootDrops=[{item:'meat',qty:1,chance:100}];
Object.assign(creatures.bee.stats,{hp:27,speed:90,damage:7});creatures.bee.behaviors.dash=false;
Object.assign(creatures.bee_hive.stats,{hp:160,speed:0,damage:0});Object.assign(creatures.bee_hive.behaviors,{hunt:false,melee:false,dash:false,jump:false});
for (const kind of ["skeleton_unarmed", "skeleton_boss"]) {
  creatures[kind] = creatureDefaults("skeleton");
  creatures[kind].name = kind;
  creatures[kind].aiKind = "skeleton";
}
creatures.krampus = creatureDefaults("skeleton");
creatures.krampus.name = "krampus";
creatures.krampus.aiKind = "skeleton";
creatures.krampus.stats = {...creatures.krampus.stats, hp: 260, speed: 58, damage: 26, attackRange: 74};
for (const [kind, stats] of [['skeleton_caster',{hp:92,speed:38,damage:16}],['necromancer',{hp:300,speed:35,damage:24}]]) {
  creatures[kind] = creatureDefaults('skeleton');
  creatures[kind].name = kind;
  creatures[kind].aiKind = kind;
  creatures[kind].stats = {...creatures[kind].stats,...stats,attackRange:68,rangedCooldown:2.8};
  creatures[kind].lootDrops = kind === 'necromancer' ? [] : [{item:'bone_shard',qty:1,chance:100}];
  if (kind === 'necromancer') creatures[kind].necromancerLoot = {
    pieces: ['necromancer_dagger','necromancer_wand'],
    chance: .9,
    sharedPieceChance: .28,
    onePerPlayer: true,
  };
}
creatures.skeleton_wizard = creatureDefaults("skeleton_wizard");
creatures.skeleton_wizard.name = "skeleton_wizard";
creatures.skeleton_wizard.aiKind = "skeleton_wizard";
creatures.tsetse = creatureDefaults("wasp");
creatures.tsetse.name = "tsetse";
creatures.tsetse.aiKind = "tsetse";
creatures.tsetse.stats.hp = 30;
creatures.tsetse.stats.damage = 5;
creatures.tsetse.stats.dashCooldown = 3.2;
creatures.tsetse.stats.dashDistance = 150;
creatures.tsetse.stats.dashSpeed = 260;
creatures.frost_skeleton_mage = creatureDefaults("skeleton_wizard");
creatures.frost_skeleton_mage.name = "frost_skeleton_mage";
creatures.frost_skeleton_mage.aiKind = "skeleton_wizard";
creatures.frost_skeleton_mage.stats.hp = 120;
creatures.frost_skeleton_mage.stats.damage = 16;
for (const [name, c] of Object.entries(creatures)) {
  if (name.startsWith("explorer")) {
    const color = name.slice(9);
    for (const p of c.rig.parts) {
      const type = p.name.replace(/[LR]$/, "");
      const dims = {
        head: [20, 20],
        body: [18, 16],
        arm: [6, 13],
        leg: [6, 12],
        foot: [9, 5],
        hand: [6, 6],
      }[type];
      if (!dims) continue;
      [p.w, p.h] = dims;
      p.source = "part-" + color + "-" + type + "-down";
      p.rect = [0, 0, ...dims];
      for (const facing of ["down", "up", "left", "right"])
        p.views[facing] = {
          source: "part-" + color + "-" + type + "-" + facing,
          x: facing === "up" && p.name.match(/[LR]$/) ? -p.x : p.x,
        };
      if (["arm", "leg"].includes(type)) {
        p.views.left.x = p.name.endsWith("L") ? -2 : 3;
        p.views.right.x = p.name.endsWith("L") ? -3 : 2;
      }
    }
  } else if (["skeleton", "skeleton_caster", "necromancer", "archer", "skeleton_armored_archer", "skeleton_wizard", "krampus"].includes(name)) {
    for (const p of c.rig.parts)
      p.color = p.name.includes("foot") ? "#8c8871" : "#ddd7af";
    if (name === "skeleton_wizard")
      for (const p of c.rig.parts) {
        if (p.name === "body") p.color = "#485d91";
        if (p.name.startsWith("arm")) p.color = "#7189c3";
        if (p.name === "head") p.color = "#d9d7be";
      }
    if (name === "skeleton_caster") for (const p of c.rig.parts) {
      if (p.name === 'body') p.color = '#655478';
      if (p.name.startsWith('arm')) p.color = '#8c6aa8';
    }
    if (name === "necromancer") for (const p of c.rig.parts) {
      if (p.name === 'body') p.color = '#4d315f';
      if (p.name.startsWith('arm')) p.color = '#704678';
      if (p.name === 'head') p.color = '#d7c4e3';
      if (p.name.includes('foot')) p.color = '#6b3e7b';
    }
  } else if (["lion", "panther", "boar", "crocodile", "wolf"].includes(name)) {
    const head = c.rig.parts.find((p) => p.name === "head");
    head.source = name === "wolf" ? "panther" : name;
    head.rect = name === "lion" ? [12, 21, 26, 17] : [14, 24, 22, 17];
    if (name === "wolf") for (const p of c.rig.parts) p.color = "#71808a";
    if (name === "crocodile") {
      head.w = 13;
      head.h = 22;
      for (const p of c.rig.parts) p.color = "#658249";
    }
    c.rig.parts.push(
      part(
        "tailEnd",
        "",
        0,
        0,
        c.rig.tailTip * 2,
        c.rig.tailTip * 2,
        name === "lion" ? "#76552e" : "#526d3b",
      ),
    );
  } else if (["bat", "wasp", "tsetse"].includes(name)) {
    for (const p of c.rig.parts) {
      p.source = name;
      p.rect =
        p.name === "wingL"
          ? [1, 8, 20, 24]
          : p.name === "wingR"
            ? [27, 8, 20, 24]
            : p.name === "head"
              ? [18, 4, 12, 12]
              : [18, 14, 12, 25];
      if (p.name === "wingL") p.pivotX = 1;
      if (p.name === "wingR") p.pivotX = 0;
    }
  } else if (name === "dragon") {
    for (const p of c.rig.parts) {
      p.color = p.name.startsWith("foot") ? "#e7a34d" : "#bd4b35";
      if (p.name === "body") {
        p.w = 28;
        p.h = 34;
      }
      if (p.name === "head") {
        p.w = 26;
        p.h = 22;
        p.color = "#dc6841";
      }
      if (p.name.startsWith("leg")) p.color = "#933d36";
    }
    c.rig.tailLength = 38;
    c.rig.tailThickness = 6;
    c.rig.tailSegments = 12;
    c.rig.tailTip = 5;
    c.rig.parts.push(
      part("wingL", "body", -17, -2, 20, 24, "#713a50"),
      part("wingR", "body", 17, -2, 20, 24, "#713a50"),
      part("hornL", "head", -7, -10, 4, 11, "#f0ce7a"),
      part("hornR", "head", 7, -10, 4, 11, "#f0ce7a"),
    );
  } else if (name === "fire_elemental") {
    for (const p of c.rig.parts) {
      p.color = ["head", "handL", "handR"].includes(p.name)
        ? "#ffb443"
        : "#e85e2e";
      if (p.name === "body") {
        p.w = 22;
        p.h = 24;
      }
    }
    c.rig.parts.push(
      part("core", "body", 0, 3, 10, 13, "#ffe17b"),
      part("flameCrown", "head", 0, -8, 10, 10, "#ff7b30"),
    );
  } else if (name === "water_elemental") {
    for (const p of c.rig.parts) {
      p.color = ["head", "handL", "handR"].includes(p.name) ? "#9ae7e4" : "#328b9c";
      if (p.name === "body") { p.w = 22; p.h = 24; }
    }
    c.rig.parts.push(part("core", "body", 0, 3, 10, 13, "#d4ffff"), part("crest", "head", 0, -8, 10, 10, "#55c8d0"));
  }
}
creatures.fire_elemental.dropType = "fire_wand";
creatures.frost_skeleton_mage.dropType = "ice_wand";
creatures.fire_elemental.behaviors.loot = true;
creatures.frost_skeleton_mage.behaviors.loot = true;
creatures.fire_elemental.stats.dropChance = 1;
for (const name of ["lion", "crocodile"]) {
  const r = creatures[name].rig;
  for (const p of r.parts) {
    const type = p.name.startsWith("leg")
      ? "leg"
      : p.name.startsWith("foot")
        ? "foot"
        : p.name;
    const dims = {
      head: [26, 26],
      body: [20, 28],
      leg: [7, 13],
      foot: [9, 6],
      tailEnd: [7, 11],
    }[type];
    if (dims) {
      p.source = "part-" + name + "-" + type;
      p.rect = [0, 0, ...dims];
      if (type === "head") {
        p.angle = Math.PI;
        p.pivotY = 0.5;
        p.y = -16;
        p.w = name === "crocodile" ? 15 : 26;
        p.h = name === "crocodile" ? 30 : 26;
      }
    }
  }
  r.parts.push(part("tailSegment", "", 0, 0, 8, 12, "#916b36"));
  const segment = r.parts.at(-1);
  segment.source = "part-" + name + "-tail";
  segment.rect = [0, 0, 8, 12];
}
for (const name of ["golem", "monkey"]) {
  const r = creatures[name].rig;
  for (const p of r.parts) {
    p.source = name;
    p.rect =
      p.name === "head"
        ? name === "golem"
          ? [15, 2, 18, 15]
          : [14, 23, 22, 17]
        : p.name === "body"
          ? [11, 14, 26, 18]
          : p.name.startsWith("arm")
            ? p.name.endsWith("L")
              ? [1, 16, 13, 19]
              : [33, 16, 13, 19]
            : p.name.startsWith("leg")
              ? [11, 31, 12, 14]
              : p.name.startsWith("foot")
                ? [11, 36, 12, 10]
                : [2, 27, 10, 10];
    if (p.name === "body") p.w = 23;
  }
}
for (const p of creatures.panther.rig.parts)
  if (p.name !== "head") {
    p.color = "#2c3a48";
  }
for (const p of creatures.boar.rig.parts)
  if (p.name !== "head") {
    p.color = "#785630";
  }
for (const p of creatures.rhino.rig.parts) {
  p.color = "#7f8c83";
  if (p.name === "body") p.w = 28;
  if (p.name === "head") {
    p.w = 23;
    p.h = 18;
  }
}
creatures.rhino.rig.tailLength = 9;
creatures.rhino.rig.tailThickness = 2;
creatures.snake.rig.tailThickness = 5;
creatures.snake.rig.tailLength = 34;
creatures.snake.rig.tailSegments = 20;
creatures.snake.rig.tailTip = 1;
const snakeHead = creatures.snake.rig.parts[0];
snakeHead.source = "snake";
snakeHead.rect = [19, 1, 20, 18];
snakeHead.angle = Math.PI;
snakeHead.pivotY = 0.5;
export function validateRig(r) {
  if (
    !r ||
    !["quadruped", "humanoid", "serpent", "winged", "plant"].includes(r.type) ||
    !Array.isArray(r.parts) ||
    r.parts.length > 40
  )
    return false;
  const names = new Set(r.parts.map((p) => p.name));
  if (names.size !== r.parts.length) return false;
  for (const p of r.parts) {
    if (
      !p.name ||
      (p.parent && !names.has(p.parent)) ||
      ![p.x, p.y, p.w, p.h, p.pivotX, p.pivotY, p.angle].every(
        Number.isFinite,
      ) ||
      p.w <= 0 ||
      p.h <= 0
    )
      return false;
    const seen = new Set([p.name]);
    let name = p.parent;
    while (name) {
      if (seen.has(name)) return false;
      seen.add(name);
      name = r.parts.find((p) => p.name === name)?.parent;
    }
  }
  return true;
}
import {applyWildBoardPack,boardSites,wildBoardCards,wildBoardPortal} from './wild-board-cards.mjs';

export function loadDefinitions(events, items) {
  try {
    const d = JSON.parse(localStorage.getItem("wildbound-design") || "null");
    if (!d) return;
    applyDefinitions(d, events, items);
  } catch (e) {
    console.warn("Design data not loaded", e);
  }
}
export function applyDefinitions(d, events, items, { spriteOverrides = true } = {}) {
  if(d.wildBoard)applyWildBoardPack(d.wildBoard);
  // Migrate missing built-in clips in memory; never replace authored keys/art.
  d={...d};
  for(const key of ['player','imp','zombie','ghost','succubus','banshee','warlock'])if(d[key])d[key]=upgradePlayerMotion(d[key]);
  // Older authored villager rigs predate built-in resting/pickup clips. Add
  // only missing defaults in memory; keep every authored pose and stored file.
  if (d.villager && ['sit','pickup'].some(name=>!d.villager.clips?.[name])) {
    const villager = structuredClone(d.villager);
    villager.clips ||= {};
    const defaults=defaultVillagerMotion();
    for(const name of ['sit','pickup'])if(!villager.clips[name])villager.clips[name]=structuredClone(defaults.clips[name]);
    d = { ...d, villager };
  }
  if(d.brinebell&&!validateBrinebellConfig(d.brinebell))throw Error('Invalid Brinebell definitions');
  if(d.brinebellRigs&&Object.entries(d.brinebellRigs).some(([id,m])=>!BRINEBELL_RIGS[id]||!m.joints?.head||!m.clips?.idle))throw Error('Invalid Brinebell rigs');
  if (Object.hasOwn(d, 'npcQuests') && !validateNpcQuestConfig(d.npcQuests))
    throw Error('Invalid NPC quest configuration');
  if(d.imp&&!validateImpMotion(d.imp))throw Error('Invalid imp animation');
  if(d.zombie&&!validateZombieMotion(d.zombie))throw Error('Invalid zombie animation');
  if(d.ghost&&!validateGhostMotion(d.ghost))throw Error('Invalid ghost animation');
  if(d.succubus&&!validateSuccubusMotion(d.succubus))throw Error('Invalid succubus animation');
  if(d.banshee&&!validateBansheeMotion(d.banshee))throw Error('Invalid Banshee Queen animation');
  if(d.warlock&&!validateWarlockMotion(d.warlock))throw Error('Invalid warlock animation');
  if(d.rainwright&&!validatePlayerMotion(d.rainwright))throw Error('Invalid Rainwright humanoid animation');
  for (const [kind, model] of Object.entries(d.nightMotions || {}))
    if (!validateNightMotion(kind, model)) throw Error('Invalid night animation: ' + kind);
  for (const [k, m] of Object.entries(d.beastMotions || {}))
    if (!beastMotions[k] || !validateBeastMotion(k, m))
      throw Error("Invalid beast rig");
  if(d.graveyard_cat&&!validateHoneyCat(d.graveyard_cat))throw Error('Invalid cemetery cat rig');
  if(d.marsh_firefly&&!validateFireflyMotion(d.marsh_firefly))throw Error('Invalid firefly rig');
  if (d.version !== 1) throw Error("Unsupported design version");
  if (d.alligator && !validateAlligatorMotion(d.alligator))
    throw Error("Invalid alligator rig");
  for (const [kind, m] of Object.entries(d.skeletonMotions || {}))
    if (!skeletonMotions[kind] || !validateSkeletonMotion(kind, m))
      throw Error("Invalid skeleton rig");
  if (d.player && !validatePlayerMotion(d.player))
    throw Error("Invalid player animation");
  if (d.wolf && !validateWolfMotion(d.wolf)) throw Error("Invalid wolf animation");
  if(d.grim_reaper&&!validateReaperMotion(d.grim_reaper))throw Error('Invalid Reaper rig');
  if(d.safari_hunter&&!validateSafariHunterMotion(d.safari_hunter))throw Error('Invalid Safari Hunter rig');
  if(d.alan&&!validateAlanMotion(d.alan))throw Error('Invalid Alan Captain rig');
  if (d.villager && !validateVillagerMotion(d.villager)) throw Error('Invalid villager animation');
  if (d.lagoon_mermaid && !validateLagoonMermaidMotion(d.lagoon_mermaid)) throw Error('Invalid lagoon mermaid animation');
  if (d.pinto_horse && !validatePintoHorseMotion(d.pinto_horse)) throw Error('Invalid pinto horse animation');
  if (d.alley_goblin && !validateAlleyGoblinMotion(d.alley_goblin)) throw Error('Invalid alley goblin animation');
  if (d.wizard_mouse && !validateWizardMouseMotion(d.wizard_mouse)) throw Error('Invalid mouse animation');
  if (d.gloamwhisker_rat && !validateGloamwhiskerMotion(d.gloamwhisker_rat)) throw Error('Invalid Gloamwhisker rat animation');
  if (d.oathless_captain && !validateOathlessCaptainMotion(d.oathless_captain)) throw Error('Invalid Oathless Captain animation');
  if (d.shore_goblin && !validateShoreGoblinMotion(d.shore_goblin)) throw Error('Invalid shore goblin animation');
  for(const kind of Object.keys(REED_SHARKS))if(d[kind]&&!validateReedSharkMotion(kind,d[kind]))throw Error('Invalid Reed Shark animation');
  if (d.dreadmane_lion && !validateDreadmaneLionMotion(d.dreadmane_lion)) throw Error('Invalid Dreadmane Lion animation');
  if (d.slime && !validateSlimeMotion(d.slime)) throw Error('Invalid slime animation');
  if (d.murk_wolf && !validateMurkWolfMotion(d.murk_wolf)) throw Error('Invalid Murk Wolf animation');
  if (d.lion && !validateLionMotion(d.lion))
    throw Error("Invalid lion animation");
  if (d.tiger && !validateLionMotion(d.tiger))
    throw Error("Invalid tiger animation");
  if (d.bat && !validateBatMotion(d.bat)) throw Error("Invalid bat animation");
  if (d.rhino && !validateRhinoMotion(d.rhino))
    throw Error("Invalid rhino animation");
  for (const [kind, model] of Object.entries(d.creatureMotions || {}))
    if (!creatureMotions[kind] || !validateCreatureMotion(kind, model))
      throw Error("Invalid creature animation: " + kind);
  for (const [k, c] of Object.entries(d.creatures || {})) {
    if(isRetiredOlthoiKind(k))continue; // old local Studio packs cannot revive retired castes
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(k) || !validateRig(c.rig))
      throw Error("Invalid rig: " + k);
    creatures[k] = {
      ...c,
      startArea:c.startArea||creatureDefaults(k).startArea,
      behaviors: { ...creatureDefaults(k).behaviors, ...c.behaviors },
      stats: { ...creatureDefaults(k).stats, ...c.stats },
    };
  }
  for(const [kind,name] of beetleVariants)if(!d.creatures?.[kind]?.edited)creatures[kind]={...structuredClone(creatures.beetle),name,aiKind:'beetle',testOnly:true,edited:false};
  if(!d.creatures?.skeleton_armored_archer?.edited){creatures.skeleton_armored_archer.stats={...creatures.archer.stats};creatures.skeleton_armored_archer.behaviors={...creatures.archer.behaviors};}
  if (!d.creatures?.panther?.edited) {
    creatures.panther.stats.dashDistance = 80;
    creatures.panther.stats.dashCooldown = 0.65;
  }
  for (const k of Object.keys(rules))
    if (Number.isFinite(d.rules?.[k]) && d.rules[k] > 0) rules[k] = d.rules[k];
  for (const [k, m] of Object.entries(d.beastMotions || {}))
    replaceBeastMotion(k, m);
  if (d.player) replacePlayerMotion(d.player);
  if (d.warlock) replaceWarlockMotion(d.warlock);
  if (d.rainwright) replaceRainwrightMotion(d.rainwright);
  if(d.banshee)replaceBansheeMotion(d.banshee);
  if(d.succubus)replaceSuccubusMotion(d.succubus);
  if(d.imp)replaceImpMotion(d.imp);
  if(d.zombie)replaceZombieMotion(d.zombie);
  if(d.ghost)replaceGhostMotion(d.ghost);
  if (d.alligator) replaceAlligatorMotion(d.alligator);
  for (const [kind, m] of Object.entries(d.skeletonMotions || {}))
    replaceSkeletonMotion(kind, m);
  if (d.lion) replaceLionMotion(d.lion);
  if (d.tiger) replaceTigerMotion(d.tiger);
  if (d.wolf) replaceWolfMotion(d.wolf);
  if(d.graveyard_cat)replaceHoneyCat(d.graveyard_cat);
  if(d.marsh_firefly)replaceFireflyMotion(d.marsh_firefly);
  if (d.murk_wolf) replaceMurkWolfMotion(d.murk_wolf);
  if (d.villager) replaceVillagerMotion(d.villager);
  if (d.lagoon_mermaid) replaceLagoonMermaidMotion(d.lagoon_mermaid);
  if (d.pinto_horse) replacePintoHorseMotion(d.pinto_horse);
  if (d.alley_goblin) replaceAlleyGoblinMotion(d.alley_goblin);
  if (d.wizard_mouse) replaceWizardMouseMotion(d.wizard_mouse);
  if (d.gloamwhisker_rat) replaceGloamwhiskerMotion(d.gloamwhisker_rat);
  if (d.oathless_captain) replaceOathlessCaptainMotion(d.oathless_captain);
  if(d.grim_reaper)replaceReaperMotion(d.grim_reaper);
  if(d.safari_hunter)replaceSafariHunterMotion(d.safari_hunter);
  if(d.alan)replaceAlanMotion(d.alan);
  if (d.shore_goblin) replaceShoreGoblinMotion(d.shore_goblin);
  for(const kind of Object.keys(REED_SHARKS))if(d[kind])replaceReedSharkMotion(kind,d[kind]);
  if (d.dreadmane_lion) replaceDreadmaneLionMotion(d.dreadmane_lion);
  if (d.slime) replaceSlimeMotion(d.slime);
  if (d.bat) replaceBatMotion(d.bat);
  if (d.rhino) replaceRhinoMotion(d.rhino);
  if(d.brinebell)replaceBrinebellConfig(d.brinebell);
  for(const [id,model] of Object.entries(d.brinebellRigs||{}))BRINEBELL_RIGS[id].replace(model);
  for(const [kind,model] of Object.entries(d.arenaRigs||{}))replaceArenaRig(kind,model);
  for (const [kind, model] of Object.entries(d.creatureMotions || {}))
    replaceCreatureMotion(kind, model);
  for (const [kind, model] of Object.entries(d.nightMotions || {}))
    replaceNightMotion(kind, model);
  const savedSpriteModels = {
    ...Object.fromEntries(Object.entries(BRINEBELL_RIGS).map(([k,s])=>[k,s.data])),
    ...Object.fromEntries(Object.entries(ARENA_SUBJECTS).map(([k,s])=>[k,s.data])),
    imp:impMotion,
    zombie:zombieMotion,
    ghost:ghostMotion,
    succubus:succubusMotion,
    banshee_queen:bansheeMotion,
    necromancer:warlockMotion,
    player: playerMotion,
    alligator: alligatorMotion,
    lion: lionMotion,
    tiger: tigerMotion,
    wolf: wolfMotion,
    murk_wolf: murkWolfMotion,
    oathless_captain: oathlessCaptainMotion,
    villager: villagerMotion,
    lagoon_mermaid: lagoonMermaidMotion,
    pinto_horse: pintoHorseMotion,
    alley_goblin: alleyGoblinMotion,
    wizard_mouse: wizardMouseMotion,
    gloamwhisker_rat: gloamwhiskerMotion,
    grim_reaper: reaperMotion,
    safari_hunter: safariHunterMotion,
    alan: alanMotion,
    shore_goblin: shoreGoblinMotion,
    ...reedSharkMotions,
    dreadmane_lion: dreadmaneLionMotion,
    slime: slimeMotion,
    bat: batMotion,
    tsetse: batMotion,
    graveyard_cat:honeyCatMotion,
    marsh_firefly:fireflyMotion,
    rhino: rhinoMotion,
    ...beastMotions,
    ...skeletonMotions,
    ...creatureMotions,
    ...nightMotions,
  };
  if (spriteOverrides) for (const [subject, model] of Object.entries(savedSpriteModels))
    applyRigSpriteOverrides(subject, model);
  if (Array.isArray(d.events) && d.events.length) {
    const stampedeSquad = events.find(e => e.type === 'stampede' && Array.isArray(e.squad))?.squad
      || ['rhino', 'elephant', 'zebra', 'zebra', 'pelican'];
    const importedEvents = d.events.filter(source=>!['succubus_2','cave_monster','mana_golem'].includes(source?.kind)).map(source => {
      const event = source.type==='stampede'&&source.squad==null ? {...source,squad:structuredClone(stampedeSquad)} : source;
      if(!Object.hasOwn(event,'comboLayout')||hasEncounterLayout(event.comboLayout))return event;
      const {comboLayout,...knownFields}=event;
      return knownFields;
    });
    const added = events.filter(
      (e) =>
        [
          ...NIGHT_KINDS,
          "skeleton_unarmed",
          "skeleton_boss",
          "beetle",
          "spider",
          "tarantula",
          "old_well",
          "wayfarer_npc",
          "anaconda",
          "banshee_queen",
          "succubus",
          "imp",
          "zombie",
          "gorilla",
          "gorilla_modern",
          "blizzard",
          "sandstorm",
          "thunderstorm",
          "merchant",
          "white_lion",
          "dreadmane_lion",
          "oathless_captain",
          "villager",
          "grim_reaper",
          "snow_leopard",
          "dragon",
  "fire_elemental",
  "water_elemental",
        'breather',
        'shore_goblin',
        'slime',
        'beholder','lesser_beholder','burrower','santa','bone_carver',
        ].includes(e.kind) && !d.events.some((old) => old.kind === e.kind && (e.kind!=='thunderstorm'||old.environment===e.environment)) || (e.name==='Happiness Devourer'||e.type==='mystery'||['graveyard','swamp','caverns','shadow'].includes(e.environment)||['beholder','lesser_beholder','burrower','slime','fox','dragon','squashling','scorpion_boss','werewolf'].includes(e.kind))&&!d.events.some(old=>old.name===e.name),
    );
    // Older saved definition packs predate native creature-pack events. Keep
    // their authored event list and modifications, then append only native
    // pack cards that are missing from that older save.
    const retainedNames = new Set([...importedEvents, ...added].map(event => event.name));
    const missingPackNames = new Set([...CREATURE_PACK_EVENTS,CROSSFIRE_EVENT,...COMBO_ENCOUNTERS,...BIOME_MIXED_EVENTS,SMOKE_MONSTER_EVENT]
      .filter(event => !retainedNames.has(event.name))
      .map(event => event.name));
    // Preserve the current runtime ordering for every newly added card. Pack
    // events can be interleaved with other native additions, so append them
    // from the original roster rather than as a separate trailing block.
    const additions = events.filter(event =>
      added.some(item => item.name === event.name) || missingPackNames.has(event.name));
    events.splice(0, events.length, ...importedEvents.map(migrateTreeEntEvent), ...additions.map(migrateTreeEntEvent));
  }
  for(const event of events){if(event.kind==="gorilla")event.kind="gorilla_modern";if(Array.isArray(event.squad))event.squad=event.squad.map(k=>k==="gorilla"?"gorilla_modern":k);if(event.kind==="monkey"||event.kind==="gorilla_modern")event.environment="temple";}
  for (const [k, v] of Object.entries(d.items || {}))
    if (v?.name && /^#[0-9a-f]{6}$/i.test(v.color || ""))
      items[k] = {
        ...items[k],
        ...v,
        ...(k === "charm" ? { slot: "neck" } : {}),
      };
  if (Object.hasOwn(d, 'npcQuests')) replaceNpcQuestConfig(d.npcQuests);
}
// Keep creature-pack defaults in the ordinary definition registry so the
// runtime, saves, and Studio all see one shared configurable creature entry.
for (const [kind, descriptor] of Object.entries(CREATURE_PACK_DEFAULTS)) {
  const base = creatureDefaults(descriptor.baseKind || 'skeleton');
  const current = creatures[kind];
  creatures[kind] = {
    ...base,
    ...descriptor,
    ...(current || {}),
    name: descriptor.name || current?.name || kind,
    aiKind: descriptor.aiKind || current?.aiKind || descriptor.baseKind || kind,
    rig: structuredClone(current?.rig || descriptor.rig || base.rig),
    stats: {...base.stats, ...current?.stats, ...descriptor.stats},
    behaviors: {...base.behaviors, ...current?.behaviors, ...descriptor.behaviors},
  };
}

export function definitionPack(events, items) {
  if (!validateNpcQuestConfig(npcQuestConfig)) throw Error('Invalid NPC quest configuration');
  return {
    version: 1,
    wildBoard:structuredClone({sites:boardSites,cards:wildBoardCards,portal:wildBoardPortal}),
    brinebell:brinebellConfig(),
    brinebellRigs:structuredClone(Object.fromEntries(Object.entries(BRINEBELL_RIGS).map(([id,s])=>[id,s.data]))),
    arenaRigs: arenaRigPack(),
    npcQuests: structuredClone(npcQuestConfig),
    creatures,
    rules,
    events,
    items,
    ...motionDefinitions(),
  };
}

// Live references for rig initialization. Building an export pack also clones
// board, quest, arena and Brinebell data that the playback path doesn't use.
export function motionDefinitions() {
  return {
    player: playerMotion,
    warlock:warlockMotion,
    rainwright:rainwrightMotion,
    banshee:bansheeMotion,
    succubus:succubusMotion,
    imp:impMotion,
    zombie:zombieMotion,
    ghost:ghostMotion,
    alligator: alligatorMotion,
    skeletonMotions,
    lion: lionMotion,
    tiger: tigerMotion,
    wolf: wolfMotion,
    murk_wolf: murkWolfMotion,
    oathless_captain: oathlessCaptainMotion,
    villager: villagerMotion,
    lagoon_mermaid: lagoonMermaidMotion,
    pinto_horse: pintoHorseMotion,
    alley_goblin: alleyGoblinMotion,
    wizard_mouse: wizardMouseMotion,
    gloamwhisker_rat: gloamwhiskerMotion,
    grim_reaper: reaperMotion,
    safari_hunter: safariHunterMotion,
    alan: alanMotion,
    shore_goblin: shoreGoblinMotion,
    ...reedSharkMotions,
    dreadmane_lion: dreadmaneLionMotion,
    slime: slimeMotion,
    bat: batMotion,
    graveyard_cat:honeyCatMotion,
    marsh_firefly:fireflyMotion,
    rhino: rhinoMotion,
    creatureMotions,
    nightMotions,
    beastMotions,
  };
}

// Append this card to EVENTS after the existing cards; indices are save keys.
export const OLD_WELL_EVENT = {
  name: 'The old well', kind: 'old_well', type: 'old_well', count: 0,
  environments: ['forest', 'house'], weight: 7,
  verse: 'A rope descends beyond the light.\nOld tunnels keep their gold from sight.',
  tip: 'Investigate the well. Explore the tunnels, find the chest, and climb the rope to return.',
};
