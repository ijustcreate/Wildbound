import {configureAdultDragon} from './dragon-adult-variants.mjs';
import {spawnBlackHole,tickBlackHoles,blackHoleCapturesXP} from './black-hole-wand.mjs';
import {dropOlthoiForgeMaterial} from './olthoi-forge-items.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {dispatchDialogueInput} from './dialogue-input.mjs';
import {sustainedFlight,hostileArrowCanHitFlight} from './enemy-flight-combat.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {tickRoomLootScavengers} from './room-loot-scavengers.mjs';
import {tickLootScavengers,lootScavengerCarried,lootScavengerPickupPoint} from './loot-scavengers.mjs';
import {rollEnemyGold,validGoldQty,creditGroundGold} from './ground-gold.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';
import {ensureOutfits,openOutfitKeeper,outfitInventoryAction} from './outfit-keeper.mjs';
import {isVictoryStorage,victoryGridNavigation} from './victory-chest-ui.mjs';
import {hockeyPuckUse} from './hockey-items.mjs';
import {spawnHockeyPuck} from './hockey-rink.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {inWhale,whaleRoomStep,washAshore} from './whale.mjs';
import {castFishing,tickFishing} from './water-fishing.mjs';
import {equippedShield} from './items.mjs';
import {STRANGE_MUSHROOM,eatStrangeMushroom,tickGrowth} from './strange-mushroom.mjs';
import {workshopAction} from './treasure-workshop.mjs';
import {forgeRoll} from './items.mjs';
import {worldChestFor} from './world-chest.mjs';
import {fiddleExperience} from './brinebell-fiddle.mjs';
import {recordReedwatchDefeat} from './reedwatch.mjs';
import {requestCampSleep} from './camp-sleep.mjs';
import {claimSkiff,tickSkiffEncounter,useCharonDeed} from './void-skiff.mjs';
import {spellTransition} from './portal-transition.mjs';
import {samePirateCombatFloor} from './pirate-combat-floor.mjs';
import {launchStarfall,tickStarfall} from './redwood-starfall.mjs';
import {chainStormglass,tickStormglassInput} from './stormglass-lightning.mjs';
import {launchImperio,tickImperio,tickImperioBolt} from './imperio.mjs';
import {BANK_LOCKBOX_STORAGE,bankStorageFor} from './gringotts-lockbox.mjs';
import {useHoverBriefcase,usePortableVanKey,tickHovercarPlayer} from './museum-hovercar.mjs';
import {stolenHeartName,storedHeartMetadata} from './stolen-heart.mjs';
import {actionFeedback} from './action-feedback.mjs';
import {interactShadowPassage} from './shadow-passages.mjs';
import {updateSwordChargePolish} from './sword-charge-state.mjs';
import {catchChargeGuard,raiseCounterGuard} from './counterattack.mjs';
import {emitGameplayFx,playCollectFeedback} from './gameplay-fx.mjs';
import {useChocolateFrog} from './train-students.mjs';
import {collectNocturneDarkWizardLoot,dropNocturneDarkWizardLoot} from './nocturne-dark-wizards.mjs';
import {collectNocturneBossLoot,dropNocturneBossLoot} from './nocturne-boss.mjs';
import {recordWildBiomeDefeat} from './wild-biome-spawns.mjs';
import {recordOverlookGhostDefeat} from './overlook-ghosts.mjs';
import {dropVixenHide} from './forest-fox-habitat.mjs';
import {quidditchBoardAction} from './quidditch-records.mjs';
import {dropWildSlimeHollowLoot,recordWildSlimeHollowPickup} from './wild-slime-hollow.mjs';
import {smokeMonsterProjectileHit} from './smoke-monster.mjs';
import {hitGreyhavenArrow} from './greyhaven-outlaws.mjs';
import {interactHouseLiving} from './house-living.mjs';
import {tickHouseSeat} from './house-chair-seating.mjs';
import {interactPlayground,useApple} from './playground.mjs';
import {swordLoadout} from './sword-feel.mjs';
import {BACKPACK_SLOTS} from "./items.mjs";
import {useHotChocolate} from './hot-chocolate.mjs';
import {useBroom,dismountBroom,summonAstralSteed} from './broom-mount.mjs';
import {interactCreaturePackActor} from './creature-packs/index.mjs';
import {interactChicken} from './chicken-carry.mjs';
import {throwHeldChicken} from './chicken-carry.mjs';
import {initializeBoundlessWorld} from './boundless-world.mjs';
import {encounterCue} from './encounter-cues.mjs';
import {weaponHitContext} from './dark-essence.mjs';
import {homeChestAt,victoryRewards} from './victory-chest.mjs';
import {resetTrials,trialSummary,TRIAL_LETTER} from './expedition-trials.mjs';
import {trainingPoints,awardTrainingPoint} from './training-points.mjs';
import {activeLevelUp,startLevelUp} from './level-up.mjs';
import {pickWildMushroom} from './wild-plant-harvest.mjs';
import {carvePumpkin,pickPumpkin} from './pumpkins.mjs';
import {useChristmasItem,interactToyTrain,hitToyTrain} from './christmas.mjs';
import {ensureSkeletonEquipment,isSkeletalArcherKind,chooseArmoredArcherVariant} from './skeleton-equipment.mjs';
import {hitSilkfallEggProjectile} from './silkfall-floor-eggs.mjs';
import {damageStructureProjectile} from './structure-destruction.mjs';
import {damageOverlookProjectile} from './overlook-maze.mjs';
import {igniteBushAt} from './bush-fire.mjs';
import {interactOverlookChest} from './overlook-maze.mjs';
import {overlookNorth} from './overlook-maze-layout.mjs';
import {openNpcDialogue,npcDialogueAction} from './npc-quests.mjs';
import {CRYSTAL_BALL_ID,MAGIC_MUSHROOM_ID} from './divination-content.mjs';
import {useCrystalBall} from './divination.mjs';
import {withExpeditionPlayer} from './expedition-player-layers.mjs';
import {useFlooPowder} from './diagon-alley.mjs';
import {consumeBellglassMushroom} from './bellglass-mushroom-state.mjs';
import {isZonkoConsumable,tickFlamingFootprints,tickZonkoFireworks,useZonkoConsumable} from './zonko-consumables.mjs';
import {clearVillagerCamp} from './villagers.mjs';
import {houseKeepsWorld,recalledEnemy} from './house-victory.mjs';
import {returnHouseForVictory,resetHouseWorlds} from './house-worlds.mjs';
import {closeMausoleumEntrances} from './mausoleum-crypt.mjs';
import {dropRavenLoot,spawnRavenFlock} from './raven.mjs';
import {spawnSurfaceEcology,releaseGraveyardCritter,interactGraveyardCat} from './graveyard-ecology.mjs';
import {lavenderHiveArrowHit} from './lavender-hives.mjs';
import {dropHiveHoney,useHoneycomb} from './honeycomb.mjs';
import {inscription} from './cemetery-vaults.mjs';
import {interactLichTreasure} from './lich-treasure.mjs';
import {phylacteryBonus} from './lich-treasure.mjs';
import {nearestGravestone} from './graveyard-world.mjs';
import {enterOldWell,leaveOldWell,interactOldWell,oldWellRoomStep,tickOldWells,wellForPlayer} from './old-well.mjs';
import {robotShopAction} from './robot-shop.mjs';
import {bansheeArrowBonus,bansheeArrowImpact} from './banshee-queen.mjs';
import {freezeBansheeTarget} from './frost-prison.mjs';
import {isCharmed,clearCharm,charmShot,playerCombatTargets,tickSuccubusKisses} from './succubus-charm.mjs';
import {hogwartsDuelTargetRule} from './hogwarts-duelling-rules.mjs';
import {starterChestFor} from './starter-chest.mjs';
import {waterAt} from './environment.mjs';
import {tickBoomerangs} from './boomerang.mjs';
import {anacondaProjectileHit,anacondaBody,anacondaContact} from './anaconda-body.mjs';
import {interactMystery} from './mysteries.mjs';
import {toggleWorldLight} from './house-lights.mjs';
import {inventoryCarryAction} from './inventory-carry.mjs';
import {useLibraryInventory,closeLibraryReader,cardStorageOwnedBy} from './library-loans.mjs';
import {LIBRARY_CARD,libraryBookItem,libraryItem} from './library-items.mjs';
import {inventoryPetCareAction,playerInput} from './inventory-input.mjs';
import {magicBoltColor,magicBoltGlow} from './magic-bolt-render.mjs';
import {heatGround} from './terrain-fire.mjs';
import {merchantAction,openMerchant} from './traveling-merchant.mjs';
import {faceOpeningBoard,seatOpeningParty,openingCamera} from './opening-board.mjs';
import {canHitEventTestBoard} from './event-test-board.mjs';

import {equipmentAction} from './equipment-actions.mjs';
import {seedSupplyChests,openSupplyChest} from './supply-chests.mjs';
import {ticketExperience} from './train-ticket.mjs';
import {xpBurst,tickXPOrbs} from './xp-orbs.mjs';
import {equipmentNeighbor,gridNeighbor,defaultFeetPackColumn,inventoryPackColumns} from './equipment-navigation.mjs';
import {tickStorageRoom,resetStorageJump} from './storage-room.mjs';
import {railwayStorageScene,storagePortalsInScene,tickPortalClosures,walkIntoPortal} from './storage-portals.mjs';
import {cancelRobotRepair,robotOnline,openRobotIntroduction} from './storage-repair.mjs';
import {canDropInventoryItem,canTossBait,dropInventoryItem} from './inventory-world.mjs';
import {nothingUseItem} from './wildbound-desktop-portal.mjs';
import {EMPRESS_PEARL} from './wildbound-desktop-items.mjs';
import {canReachRailwayLoot} from './railway-loot.mjs';
import {arrowVisualAngle,recordArrowTrail} from './embedded-arrow.mjs';
import {CrowdGrid} from './crowd-grid.mjs';
import {arrowFlameSources,stepArrowFlame,flameArrowDamage,flameArrowTargetHit,flameArrowGroundHit} from './flame-arrows.mjs';
import {ARROW_TYPES,arrowDrop,arrowScenery,compactArrowDrops,consumeQuiver,enemyQuiver,frostImpact,tickArrowIce} from './arrow-supplies.mjs';
import {CHAMPION_DRINK,drinkChampionDraught,tickChampionDraught} from './arena-drink-state.mjs';
import {growthScale,giantDamageScale} from './strange-mushroom.mjs';
import {SHRINKING_CANDY,eatShrinkingCandy,shrinkingScale,tickShrinkingCandy} from './shrinking-candy.mjs';
import {tickReturnedHeartGlow} from './returned-heart-glow.mjs';
import {tickBellglassMushroom} from './bellglass-mushroom-state.mjs';
import {BROOM_SPEED_POTION,drinkBroomSpeedPotion,tickBroomSpeedPotion} from './broom-speed-potion.mjs';
import {eatFortescueIceCream,isFortescueIceCream,tickFortescueIceCream} from './fortescue-ice-cream.mjs';
import {WIZARD_CARD_COLLECTION,wizardCardIds} from './wizard-card-collection.mjs';
import {WIZARD_CARDS} from './wizard-album.mjs';
import {tickMeltingIce} from './ice-crafting.mjs';
import { givePickup,storeInBag,takeFromBag } from './inventory-containers.mjs';
import {rangedLaunchOrigin,rangedRenderSize} from './ranged-launch.mjs';
import {chargedProjectileRange,arrowFlightGravity,arrowBeyondWorld,chargedSpellDiameter} from './projectile-range.mjs';
import {finishMagicBolt} from './magic-bolt-effects.mjs';
import {hunterPets} from './hunter-pets.mjs';
import {SCOOBY_SNACK,SCOOBY_WHISTLE,offerScoobySnack,useScoobyWhistle,reconcileScoobyWhistle,ownsScooby} from './scooby-pet.mjs';
import {SKILLS,SCROLL_BOSSES,skillAvailable,skillRank,skillScrollId} from './field-skills.mjs';
import {hasAimWeapon, updateAimFacing,updateBowAimBlend} from './ranged-aim.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {isPatronusWand,patronusOnWandHit} from './patronus.mjs';
import {applyCombatFrost, freezeFromIceSpell} from './frost-shatter.mjs';
import {triggerCombatImpact} from './combat-impact.mjs';
import {befriendCreature} from './friendly-creatures.mjs';
import {canCharmPet} from './pet-limits.mjs';
import {sightRadius, emitNoise} from './night-cycle.mjs';
import {cutLivingVines,releaseCritter} from './living-ecosystem.mjs';
import {summonEmporiumOwl} from './station-owls.mjs';
import {lightTorchFire} from './night-equipment.mjs';
import {CROWN,descendCrown} from './rainwheel-temple.mjs';
import {templeRoomStep,summonTempleTigers} from './temple.mjs';
import {interactIce} from './ice-world.mjs';
import {clearShot,findPath} from './navigation.mjs';
import {controlledFollower,FELINE_CONTROL_KINDS} from './follower-control.mjs';
import {resolveEnvironment,toggleDoor} from './expansion.mjs';
import {interactHouseVehicle,openHouseChest,tryInstallVehiclePart,toggleGarageDoor,houseVehicleForPlayer,houseVehicleEntry,vehicleDriver} from './house-vehicles.mjs';
import {HOOK_SHRIVELED_HAND,TICK_TOCK_CLOCK,windTickTockClock} from './tick-tock-clock.mjs';
import {CHRISTMAS_TRAIN_TICKET} from './homestead-stockings.mjs';
import {useChristmasTrainTicket} from './train-ticket-service.mjs';
import {interactHouseSurface} from './house-surfaces.mjs';
import {
  initializeField,
  protectedItem,
  storageCapacity,
  canAccess,
  record,
} from "./field-systems.mjs";
import { clearSlot } from "./items.mjs";
import {dropHolidayWolfLoot,useHolidayItem} from './holiday-world.mjs';
import {refreshVitals} from './items.mjs';
import {interactCampsite,tickCampLog} from './wild-campsite.mjs';
import {useVoidCrystal} from './void-moonveil-quest.mjs';
import {socketAction} from './socket-workshop.mjs';
import {tickSalvage} from './salvage.mjs';
import {
  purchaseVending,
  collectVending,
  useStamina,
  vendingStock,
} from "./shops.mjs";
import { initHazards, ignite } from "./hazards.mjs";
import { lootSpot } from "./item-art.mjs";
import { rules, creatures } from "./definitions.mjs";
import { generateWorld } from "./world.mjs";
import {rollProgressionGear} from './loot-progression.mjs';
import {enemyThreat,rollEnemySetGear} from './enemy-gear-rewards.mjs';
import {SAFARI_HUNTER_SET,WARLOCK_EQUIPMENT} from './items.mjs';
import {
  ITEMS,
  moveInventoryItem,
  splitStack,
  sellStack,
  SLOTS,
  count,
  canGive,
  give,
  take,
  equip,
  unequip,
  transfer,
  stat,
  freshCharacter,
  itemKind,
  rollGear,
  rollRelic,
} from "./items.mjs";
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function onChestItemTaken(g,p,storage,type,fromMode){
  if(storage==='temple'&&fromMode==='chest'&&type==='ritual_dagger'&&!g.templeTigersSummoned){
    g.templeTigersSummoned=true;
    summonTempleTigers(g,p);
  }
}
function aimedDirection(g, p, origin, strength = 0.2) {
  const length = Math.hypot(p.faceX ?? 0, p.faceY ?? 0);
  const fx = length ? p.faceX / length : 0, fy = length ? p.faceY / length : 1, fl = 1;
  if (p.bowAiming) return {x:fx,y:fy};
  let best = null;
  for (const e of playerCombatTargets(g,p)) {
    if (e.hp <= 0 || e.room) continue;
    const dx = e.x - origin.x, dy = e.y - origin.y, d = Math.hypot(dx, dy) || 1;
    const dot = (dx * fx + dy * fy) / (d * fl);
    if (d > 320 || dot < 0.55 || !clearShot(g, origin.deckShot?{...origin,...origin.deckShot}:origin, e, 4)) continue;
    const score = d * (1.35 - dot);
    if (!best || score < best.score) best = { x: dx / d, y: dy / d, score };
  }
  if (!best) return { x: fx / fl, y: fy / fl };
  // Keep aim help subtle: target assistance may nudge a shot, but never
  // redirect it more than a few degrees away from the player's aim.
  const current = Math.atan2(fy, fx);
  const target = Math.atan2(best.y, best.x);
  let delta = target - current;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const assisted = Math.max(-Math.PI / 45, Math.min(Math.PI / 45, delta * strength));
  const angle = current + assisted;
  return { x: Math.cos(angle), y: Math.sin(angle) };
}
export const VISION = 280;
export function initAdventure(g) {
  resetTrials(g);
  initHazards(g);
  g.portals = [];
  g.arrows = [];
  g.arrowIcePatches=[];
  g.spells = [];
  g.baits = [];
  g.loot = [];
  g.xpOrbs = [];
  g.sharedStash = [];
  g.explored = new Set();
  g.encounteredEvents = Object.create(null);
  g.killedCreatures = Object.create(null);
  g.persist = () => {};
}
export function initHero(p) {
  const c = freshCharacter("hero-" + Date.now() + "-" + p.id, p.name);
  Object.assign(p, {
    profileId: c.id,
    inventory: [
      { type: "trap", qty: Math.max(0, Math.floor(rules.startingTraps)) },
      { type: "potion", qty: 2 },
    ],
    equipment: c.equipment,
    outfits:null,activeOutfit:0,
    chests: c.chests,
    robotRepaired: c.robotRepaired,
    robotIntroduced: c.robotIntroduced,
    chestNames: c.chestNames,
    level: 1,
    xp: 0,
    charge: 0,
    coins: 0,
    mana: 100,
    maxMana: 100,
    ui: null,
    room: null,
  });
  delete p.traps;
  Object.defineProperty(p, "traps", {
    enumerable: true,
    get() {
      return count(this, "trap");
    },
    set(v) {
      const n = count(this, "trap");
      if (v < n) take(this.inventory, "trap", n - v);
      else give(this.inventory, "trap", v - n);
    },
  });
}
export function canSee(g, a) {
  return g.players.some(
    (p) =>
      !p.room &&
      p.hp > 0 &&
      dist(p, a) <
        sightRadius(g, p, rules.visionRadius),
  );
}
export const adventureMethods = {
  configureCreature(e, refresh = true) {
    if(configureAdultDragon(e,creatures.dragon.stats,refresh)){e.faction=creatures.dragon.faction;return;}
    // Retire the old copper fox visual on fresh stock spawns without changing its saved identity, temperament, stats, encounter or population.
    if(!refresh&&e.kind==='fox'&&!e.rigOverride&&(!e.sprite||e.sprite==='fox'))e.sprite='forest_fox';
    // Retarget only fresh stock panthers; named actors, saved and custom rigs remain compatible.
    if(!refresh&&e.kind==='panther'&&!e.rigOverride&&!creatures.panther?.edited&&(!e.sprite||e.sprite==='panther'))e.sprite='night_stalker';
    if(!refresh&&(e.wildSpawnKey||e.boundlessThreat))chooseArmoredArcherVariant(e,e.wildSpawnKey??`${e.group}:${e.id}`);
    ensureSkeletonEquipment(e);
    const c = creatures[e.kind];
    if (!c) return;
    if (c.edited) {
      e.speed = c.stats.speed;
      e.damage = c.stats.damage;
      e.maxHp = c.stats.hp;
      e.jumpImpulse = c.stats.jumpImpulse;
      if (refresh) e.hp = Math.min(e.hp, e.maxHp);
      else e.hp = e.maxHp;
    }
    e.faction = c.faction;
  },
  lootConditionMet(condition = {}) {
    if (!condition.type || condition.type === "always") return true;
    const players = this.players || [];
    if (condition.type === "has_item")
      return players.some((p) => (p.inventory || []).some((item) => item.type === condition.item && item.qty > 0));
    if (condition.type === "encountered_event") return !!this.encounteredEvents?.[condition.event];
    if (condition.type === "killed_creature") return (this.killedCreatures?.[condition.creature] || 0) > 0;
    if (condition.type === "player_level") {
      const level = Number(condition.level) || 1;
      const highest = Math.max(1, ...players.map((p) => Number(p.level) || 1));
      if (condition.mode === "at_most") return highest <= level;
      if (condition.mode === "exactly") return highest === level;
      if (condition.mode === "between") return highest >= level && highest <= (Number(condition.maxLevel) || level);
      return highest >= level;
    }
    return true;
  },
  beginSeal(p) {
    if(this.worldTravel)return false;
    if (
      this.phase !== "play" ||
      this.roll || p.hp <= 0 || p.stun > 0 ||
      p.progress < 48 ||
      p.room ||
      dist(p, { x: 800, y: 800 }) > 120
    )
      return false;
    this.phase = "sealing";
    this.sealTime = 0;
    this.roll = null;
    this.message(p.name + " calls WILDBOUND!");
    this.onSound("wildboundCall",p);
    this.onSound("win");
    return true;
  },
  completeVictory() {
    if (this.phase === "won") return;
    closeMausoleumEntrances(this);
    returnHouseForVictory(this);
    clearVillagerCamp(this);
    initHazards(this);
    this.debrief = this.players.map((p) => ({
      name: p.name,
      ...initializeField(p).totals,
      explored: this.explored.size,
    }));
    this.phase = "won";
    if(!houseKeepsWorld(this))this.scenery = [];
    this.enemies = houseKeepsWorld(this)?this.enemies.filter(e=>!recalledEnemy(e)):[];
    if(houseKeepsWorld(this))this.ghosts=(this.ghosts||[]).filter(e=>!recalledEnemy(e));
    this.arrows = [];
    this.arrowIcePatches=[];
    this.traps = [];
    this.baits = [];
    // Dropped items belong to the party; sealing removes the jungle, not loot.
    this.pickups = [];
    this.spells = [];
    this.eventTime = 0;
    this.event = null;
    this.reveal = null;
    this.victoryChest = true;
    this.victoryChestOpened=false;this.victoryChestArt=null;
    this.merchant=null;
    this.questNpcs=[];this.questSceneToken=null;this.questSpawnTimer=0;this.santaDeer=[];this.toyTrains=[];
    this.expeditionDebrief=trialSummary(this);
    this.victoryRewards=victoryRewards(this.players,this.random,this.expeditionDebrief);
    this.loot = [];
    for (const p of this.players) {
      clearCharm(p,false);
      refreshVitals(p);
      p.hp = p.maxHp;
      p.sealHold = 0;
      p.secondWindUsed = false;
    }
    this.message(
      "WILDBOUND! The jungle sleeps. Return to the game board and interact with the victory chest. Strike the board for another game.",
    );
    this.onSound("win");
    this.persist();
  },
  newExpedition() {
    if(this.localWorld){this.message('This world is persistent. Use Worlds to create a separate expedition.');return false;}
    resetTrials(this);
    clearVillagerCamp(this);

    if(this.houseWorldsEnabled)resetHouseWorlds(this);
    this.eventTestBoard=null;
    this.footprints = [];
    this.environmentParticles = [];
    initHazards(this);
    this.seed += 1 + Math.floor(this.random() * 100000);
    if(this.houseWorldsEnabled)this.houseWorlds.seed=this.seed;
    const env =
      resolveEnvironment(this.environment,this.seed);
    Object.assign(this, generateWorld(this.seed, env));
    this.boundlessLoadedChunks=[];
    this.templeTigersSummoned = false;
    this.rainwheelTemple=null;this.templeLoot=[];
    this.templeBolts=[];
    this.generatedEnvironment = env;
    initializeBoundlessWorld(this,{fresh:true});
    spawnSurfaceEcology(this);
    if(env==='graveyard'){
      const perch=this.scenery.find(p=>p.kind==='leafless_tree'&&Math.hypot(p.x-800,p.y-800)>350);
      spawnRavenFlock(this,{count:3,x:perch?.x??470,y:perch?.rootY??430});this.graveyard.ravensSeeded=true;
    }
    seedSupplyChests(this,true);
    this.phase = "play";
    this.bloom = 0;
    this.round = 1;
    this.turnOrder = [];
    this.repeatTurnPlayerId = null;
    this.openingBoard = true;
    this.reveal = null;
    this.turn = 0;
    this.roll = null;
    this.deck = [];
    this.objective = null;
    this.mystery = null;
    this.rollCooldown = 0;
    this.locked = false;
    this.explored = new Set();
    this.victoryChest = (this.victoryRewards || []).some(Boolean);
    this.victoryShown = false;
    for (const [i, p] of this.players.entries()) {
      clearCharm(p,false);
      refreshVitals(p);p.hp=p.maxHp;
      const f = initializeField(p);
      f.boon = null;
      f.boonReady = false;
      f.choice = false;
      delete f.pendingTrialTreasure;
      f.curse = false;
      f.totals = {};
      p.progress = 0;
      p.boardProgress = 0;
      p.rolls = 0;
      p.ui = null;
      if (this.blocked(p.x, p.y)) {
        p.x = 800 + Math.cos(p.id) * 185;
        p.y = 800 + Math.sin(p.id) * 130;
      }
    }
    seatOpeningParty(this.players);
    this.message(
      env === "desert"
        ? "The board exhales heat into a new desert. Watch for quicksand."
        : env==='ice'?'Snow settles around the board. Pale hunters stalk the ice.':env==='house'?'The board wakes inside the house. Use Interact at doors; creatures arrive in the yard.':"The board breathes color into a new jungle.",
    );
    this.persist();
  },
  usePotion(p) {
    if(p.hp<=0)return false;
    if(p.hp>=p.maxHp){actionFeedback(this,p,{key:'potion-failed',text:'Health already full',kind:'failure'});return false;}
    if(!take(p.inventory,'potion')){actionFeedback(this,p,{key:'potion-failed',text:'No health potions',kind:'failure'});return false;}
    const before=p.hp;
    p.hp = Math.min(p.maxHp, p.hp + rules.potionHeal);
    actionFeedback(this,p,{key:'healed',text:'Health restored',quantity:Math.round((p.hp-before)*10)/10});
    if(p.ui)p.ui.notice='Restored '+Math.round((p.hp-before)*10)/10+' health.';
    this.onSound("heal");
    this.persist();
    return true;
  },
  useCoconut(p) {
    if (p.hp <= 0 || p.hp >= p.maxHp || !take(p.inventory, "coconut")) return false;
    p.hp = Math.min(p.maxHp, p.hp + 18);
    this.onSound("heal");
    this.persist();
    return true;
  },
  dropLoot(x, y, type, qty = 1, source = "Ground loot", manualPickup = false,metadata={}) {
    if(type==='gold'){
      if(!validGoldQty(qty))return false;
      const position=metadata.railwaySurface?{x,y,railwaySurface:metadata.railwaySurface,railwayLootLift:metadata.railwayLootLift}:lootSpot(this,x,y);
      const item={id:this.nextId++,...position,type,qty,source,manualPickup:false,...(metadata.playerDropped?{playerDropped:true}:{})};
      this.loot.push(item);return item;
    }
    this.onSound("drop",{x,y});
    if(ARROW_TYPES.includes(type)&&!metadata.railwaySurface){
      const near=this.loot.find(l=>l.type===type&&!lootScavengerCarried(l)&&!l.railwaySurface&&!l.surfaceEmbedded&&Math.hypot(l.x-x,l.y-y)<24);
      return arrowDrop(this,{...(near?{x:near.x,y:near.y}:lootSpot(this,x,y)),type,...metadata},qty,source);
    }
    const position = type==='void_moonshard'?{x,y}:metadata.railwaySurface
      ? {x,y,railwaySurface:metadata.railwaySurface,railwayLootLift:metadata.railwayLootLift}
      : lootSpot(this, x, y);
    const item = {
      id: this.nextId++,
      ...position,
      type,
      qty,
      source,
      manualPickup,
      ...storedHeartMetadata(type,metadata),
      ...(metadata.roll?{roll:structuredClone(metadata.roll)}:{}),
      ...(metadata.playerDropped?{playerDropped:true}:{}),
      ...(type==='babblefish'&&typeof metadata.babblefishOwner==='string'?{babblefishOwner:metadata.babblefishOwner}:{}),
      ...(type==='raw_ice'?{meltRemaining:metadata.meltRemaining??300}:{}),
      ...(metadata.sockets?.length?{sockets:[...metadata.sockets]}:{}),
      ...(metadata.captureContainer?{captureContainer:metadata.captureContainer}:{}),
      ...(metadata.starterStock?{starterStock:true}:{}),
      ...(metadata.protected?{protected:true}:{}),
      ...(metadata.questItem?{questItem:structuredClone(metadata.questItem)}:{}),
      ...(metadata.recovery?{recovery:structuredClone(metadata.recovery)}:{}),
      ...(metadata.dropOwner!=null?{dropOwner:metadata.dropOwner}:{}),
      ...(metadata.recoveryId!=null?{recoveryId:metadata.recoveryId}:{}),
      ...(ITEMS[type]?.bag?{contents:structuredClone(metadata.contents||[])}:{}),
    };
    this.loot.push(item);
    return item;
  },
  dropXP(x, y, amount = 10) {
    const position = lootSpot(this, x, y);
    xpBurst(this,position,amount);
  },
  collectXP(p, orb) {
    if (
      p.hp <= 0 ||
      p.room ||
      !this.xpOrbs.includes(orb) || blackHoleCapturesXP(this,orb) ||
      dist(p, orb) > 24 ||
      this.time < orb.readyAt
    )
      return false;
    this.xpOrbs = this.xpOrbs.filter((o) => o !== orb);
    // Preserve co-op progression: gathering an orb shares its XP with the party.
    let celebrate = false;
    for (const hero of this.players) {
      const previousLevel = hero.level;
      trainingPoints(hero);
      hero.xp = Math.round((hero.xp+ticketExperience(hero,fiddleExperience(this,hero,orb.amount)))*1e6)/1e6;
      while (hero.xp >= hero.level * 50) {
        hero.xp -= hero.level * 50;
        hero.level++;
        awardTrainingPoint(hero);
        hero.hp+=8;hero.mana=(hero.mana||0)+6;refreshVitals(hero);
        this.message(hero.name + " reached level " + hero.level);
      }
      if (hero.level > previousLevel) {
        startLevelUp(this, hero, previousLevel);
        celebrate = true;
      }
    }
    if(activeLevelUp(p,this.time)){
      this.effects=this.effects.filter(effect=>effect.xpCollector!==p.id);
    }else{
      this.effects.push({
        x: p.x,
        y: p.y - 25,
        text: "+" + Number(ticketExperience(p,fiddleExperience(this,p,orb.amount)).toFixed(1)) + " XP",
        xpCollector:p.id,
        color: "#a3eafa",
        life: 0.8,
      });
    }
    if (celebrate) {
      this.xpSoundAt = this.time + .6;
    } else if (this.time >= (this.xpSoundAt || 0)) {
      this.onSound("heal");
      this.xpSoundAt = this.time + 0.15;
    }
    this.persist();
    return true;
  },
  nearbyLoot(p) {
    return this.loot
      .filter((l) => l.type!=='gold' && canReachRailwayLoot(p,l) && dist(p, lootScavengerPickupPoint(l,p)) < 65)
      .sort((a, b) => dist(lootScavengerPickupPoint(a,p),p) - dist(lootScavengerPickupPoint(b,p),p))[0];
  },
  nearbyArrow(p) {
    return this.arrows
      .filter((a) => a.stuck && dist(p, a) < 65 && !a.hostile)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
  },
  collectArrow(p, arrow) {
    if (!arrow || !this.arrows.includes(arrow) || dist(p, arrow) > 65) return false;
    const qty = Math.max(1, Number(arrow.qty) || 1);
    if (!give(p.inventory, arrow.ammoType||"arrow", qty)) {
      this.inventoryFullNotice(p, "arrow");
      return false;
    }
    this.arrows = this.arrows.filter((a) => a !== arrow);
    this.onSound("loot", p);
    this.message(`Recovered ${qty} arrow${qty === 1 ? "" : "s"}.`);
    actionFeedback(this,p,{key:arrow.ammoType||'arrow',text:ITEMS[arrow.ammoType||'arrow']?.name||'Arrows',quantity:qty});
    this.persist();
    return true;
  },
  inventoryFullNotice(p, key = "pickup") {
    if (this.time < (p.inventoryFullNoticeUntil || 0)) return;
    p.inventoryFullNoticeUntil = this.time + 1.5;
    p.inventoryFullNoticeKey = key;
    this.message("Inventory full.");
    actionFeedback(this,p,{key:'inventory-full',text:'Bag full · make space to collect',kind:'failure'});
  },
  collect(p, l, quick = false) {
    if(p.fate==='ghost')return false;
    if (!l || !this.loot.includes(l) || !canReachRailwayLoot(p,l) || dist(p, lootScavengerPickupPoint(l,p)) > 65 + stat(p, "magnet"))
      return false;
    if(l.type==='gold'){
      if(p.hp<=0||p.room||p.ui||p.broomMount||p.wingHover||p.vehicleId||(p.jumpHeight||0)>8||(p.redwoodTier||0)>0||l.quicksandHidden||dist(p,lootScavengerPickupPoint(l,p))>=25||!creditGroundGold(p,l.qty))return false;
      this.loot=this.loot.filter(i=>i!==l);
      record(p,'lootRecovered',l.qty);
      actionFeedback(this,p,{key:'gold',text:'Gold',quantity:l.qty});
      this.onSound('goldPickup',p);this.persist();return true;
    }
    const skill=ITEMS[l.type]?.skillScroll;
    if (skill) {
      initializeField(p).skillScrolls[skill]=true;
      this.message(ITEMS[l.type].name+' found. Training unlocked in the Field Guild.');
    } else if (!givePickup(p,l)) {
      this.inventoryFullNotice(p, l.id ?? l.type);
      return false;
    }
    record(p, "lootRecovered", l.qty);
    p.inventoryFullNoticeUntil = 0;
    // Quick pickup equips singleton gear, but a stackable improvised weapon
    // (notably sticks) must stay in the backpack instead of vanishing into a hand.
    if (quick && ITEMS[l.type].slot && (ITEMS[l.type].stack || 1) === 1)
      equip(
        p,
        p.inventory.findIndex((i) => i?.type === l.type),
      );
    const controlled=controlledFollower(this,p),april=controlled?.villagerId==='april';
    const looter=april?controlled:p;
    playCollectFeedback(this,l,looter,p);
    looter.pickupTime = 0.42;
    looter.pickupItem = l.type;
    if (!april&&["unique", "legendary"].includes(ITEMS[l.type]?.rarity)) looter.foundUnique = 1.1;
    if(april){p.pickupTime=0;p.foundUnique=0;}
    this.loot = this.loot.filter((i) => i !== l);
    collectNocturneDarkWizardLoot(this,p,l);
    claimSkiff(this,p,l);
    collectNocturneBossLoot(this,p,l);
    recordWildSlimeHollowPickup(this,l);
    actionFeedback(this,p,{key:l.type,text:stolenHeartName(l)||ITEMS[l.type]?.name||l.type,quantity:l.qty||1});
    this.persist();
    return true;
  },
  portal(p) {
    this.onSound("portal",p);
    if (p.hp <= 0) return;
    if (p.room) {
      this.leaveRoom(p);
      return;
    }
    const storagePortals=storagePortalsInScene(this),railwayScene=railwayStorageScene(this);
    let door = storagePortals.find((d) => d.owner === p.id);
    if (door) {
      if (this.players.some((q) => q.room === door.id)) {
        // Repeated presses must not extend a guest's existing escape countdown.
        if (door.closing === null) door.closing = rules.portalGrace;
        this.message(p.name + " closed the storage portal. Leave within " + Math.ceil(door.closing) + " seconds.");
      } else {
        this.portals = this.portals.filter((q) => q !== door);
        this.message(p.name + " closed the storage portal.");
      }
      this.persist();
      return;
    }
    // A nearby private portal is already the shared entry for this storage room.
    // Reuse it instead of spawning a second portal on top of the first one.
    const nearby = storagePortals.find(
      (d) => d.owner !== p.id && dist(p, d) <= 70,
    );
    if (!door && nearby) {
      if (dist(p, nearby) <= 26) this.enterRoom(p, nearby);
      else this.message("A storage portal is already open nearby.");
      this.persist();
      return;
    }
    if (!door) {
      const angle = Math.atan2(p.faceY || 0, p.faceX || 1);
      let spot;
      for (let n = 0; n < 16; n++) {
        const a = angle + (n * Math.PI) / 8;
        const candidate = {
          x: p.x + Math.cos(a) * 56,
          y: p.y + Math.sin(a) * 56,
        };
        if (
          [0.5, 0.75, 1].every(
            (t) =>
              !this.blocked(
                p.x + (candidate.x - p.x) * t,
                p.y + (candidate.y - p.y) * t,
                18,
              ),
          )
        ) {
          spot = candidate;
          break;
        }
      }
      if (!spot) {
        this.message("Move into an open space to summon your portal.");
        return;
      }
      const { x, y } = spot;
      door = {
        id: this.nextId++,
        owner: p.id,
        color: p.color,
        x,
        y,
        closing: null,
        ...(railwayScene?{railwayScene}:{}),
        entered: false,
        entryReady: this.players
          .filter((q) => dist(q, { x, y }) > 34)
          .map((q) => q.id),
      };
      this.portals.push(door);
      this.message(
        p.name +
          " opened a private storeroom. Walk into the portal beside you to enter.",
      );
    }
    this.persist();
  },
  enterRoom(p, door, agreed=false) {
    if(!agreed&&togetherParty(this)&&door&&!door.oldWell&&!door.forestTravel&&!door.bankVault&&p.hp>0&&!p.room&&dist(p,door)<=26){
      return requestPartyTravel(this,p,'room:'+door.id,'enter the storage room',party=>{
        if(!this.portals.includes(door)||dist(p,door)>26||party.some(q=>q.room||q.hp<=0))return;
        for(const [i,q] of party.entries()){
          q.x=door.x;q.y=door.y;
          this.enterRoom(q,door,true);q.roomX+=((i%2)*2-1)*16;q.roomY+=Math.floor(i/2)*24;
        }
      },{onCancel:()=>{door.entryReady=(door.entryReady||[]).filter(id=>id!==p.id);}});
    }
    if(!agreed&&togetherParty(this)&&door?.bankVault){this.message?.('This entrance cannot be used while playing together.');return false;}

    if(door?.oldWell)return enterOldWell(this,p,door);
    if(door?.forestTravel)return false; // Legacy journey portals are retired.
    if(door?.bankVault&&door.owner!==p.id)return false;
    if (p.hp <= 0 || p.room || dist(p, door) > 26) return false;
    if(door.id!=='temple-upper')spellTransition(this,p);
    p.room = door.id;
    if(door.id==='temple-upper'){spellTransition(this,p,{sound:'stairsUp'});p.rainwheelNote='The valley is dry, but water still roars above. Search the expedition desk and the jade chest.';p.rainwheelNoteUntil=this.time+7;}
    p.roomX = 160;
    p.roomY = 158;
    p.roomMoving = false;
    p.roomStep = 0;
    resetStorageJump(p);
    cancelRobotRepair(p);
    p.charge = 0;
    p.ui = null;
    for(const pet of [p.hunterPet,p.ritualPet].filter(Boolean)){
      pet.room=door.id;pet.roomX=p.roomX+24;pet.roomY=p.roomY+12;
    }
    if (p.id === door.owner) {
      door.closing = null;
      door.entered = true;
    }
    this.persist();
    return true;
  },
  leaveRoom(p, forced = false, agreed=false) {
    if(!forced&&!agreed&&togetherParty(this)&&p.room&&!inWhale(p)){
      const door=this.portals.find(d=>d.id===p.room);
      if(door&&!door.oldWell&&p.room!==CROWN)return requestPartyTravel(this,p,'leave:'+door.id,'leave the room',party=>{
        if(!this.portals.includes(door)||party.some(q=>q.room!==door.id))return;
        for(const [i,q] of party.entries()){this.leaveRoom(q,false,true);q.x+=i*18;}
      });
    }

    if(inWhale(p)){if(forced&&p.hp<=0)return washAshore(this,p,true);this.message?.('Find Marlow aboard the boat to learn a way out.');return false;}
    const d = this.portals.find((d) => d.id === p.room);
    if (!d) return;
    if(p.room===CROWN&&!forced&&p.hp>0){descendCrown(this,p);return true;}
    if(d.oldWell){
      if(!forced&&p.hp>0&&p.wellExitArmed===false){this.message(d.mausoleum?'Release Interact after descending, then use the entrance stairs.':'Release Interact after descending, then use the rope to climb out.');return false;}
      if(!forced&&p.hp>0&&Math.hypot(p.roomX-d.well.exit.x,p.roomY-d.well.exit.y)>=36){this.message(d.mausoleum?'Find the entrance stairs and use Interact to return.':'Find the shaft of light and climb the rope to return.');return false;}
      return leaveOldWell(this,p);
    }
    if(d.id!=='temple-upper'||forced)spellTransition(this,p);
    p.room = null;
    p.ui = null;
    resetStorageJump(p);
    cancelRobotRepair(p);
    p.x = d.x;
    p.y = d.y;
    if(d.id==='temple-upper'&&!forced)spellTransition(this,p,{sound:'stairsDown'});
    for(const pet of [p.hunterPet,p.ritualPet].filter(Boolean)){
      pet.room=null;pet.x=d.x-24;pet.y=d.y+12;
    }
    d.entryReady = (d.entryReady || []).filter((id) => id !== p.id);
    if (forced) {
      p.hp = Math.max(0, p.hp - p.maxHp * rules.portalDamage);
      this.message(p.name + " was expelled: −" + p.maxHp / 2 + " HP.");
    } else p.invuln = Math.max(p.invuln, 0.5);
    if (!d.temple && p.id === d.owner) d.closing = rules.portalGrace;
    if (!d.temple && !this.players.some((q) => q.room === d.id))
      this.portals = this.portals.filter((q) => q !== d);
    this.persist();
  },
  openInventory(p, storage = null) {
    ensureOutfits(p);
    if(p.fate==='ghost'&&storage)return false;
    cancelRobotRepair(p);
    this.onSound("inventory",p);
    if(storage==='starter')emitGameplayFx(this,'chest',p,{targetId:p.id});
    if(storage==='victory')emitGameplayFx(this,'chest',{x:800,y:919});
    p.ui = { ownerDevice:p.device,panel: storage === "victory" && (this.victoryRewards || []).length ? "chest" : "pack", index: 0, slot: 0, storage, hold: 0 };
    if(storage==='starter')Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,starterChestFor(this,p).findIndex(Boolean))});
    if(storage==='temple')Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,this.templeChest?.findIndex(Boolean)??0)});
    if(storage==='old-well')Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,wellForPlayer(this,p)?.well.chest.items.findIndex(Boolean)??0)});
    if(storage==='home-victory'){
      const chest=this.trainTest.homeChest;
      chest.victoryChestOpened=true;
      emitGameplayFx(this,'chest',homeChestAt(this.trainTest));
      Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,chest.victoryRewards.findIndex(Boolean))});
    }
    if(storage==='victory'){
      if(this.phase==='lobby'&&this.lobbyVictoryChest){
        this.lobbyVictoryChestOpened=true;
        Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,this.lobbyVictoryRewards.findIndex(Boolean))});
      }else this.victoryChestOpened=true;
    }
    if(storage==='tv-victory'&&this.tvWorld?.won&&this.tvWorld.players.has(p.id)){
      this.tvWorld.victoryChestOpened=true;
      Object.assign(p.ui,{panel:'chest',loot:true,index:Math.max(0,this.tvWorld.victoryRewards.findIndex(Boolean))});
    }
    p.charge = 0;
  },
  storageFor(p) {
    if(p.fate==='ghost')return null;
    if(p.ui?.storage==='world-chest')return worldChestFor(this,p.ui.worldChest)?.loot||null;
    if(p.ui?.storage===BANK_LOCKBOX_STORAGE)return bankStorageFor(this,p);
    if(p.ui?.storage==='old-well')return wellForPlayer(this,p)?.well.chest.items||null;
    if(p.ui?.storage==='starter')return starterChestFor(this,p);
    if(p.ui?.storage==="temple")return this.templeChest;
    if(p.ui?.storage==='home-victory')return this.trainTest?.homeChest?.victoryRewards;
    if (p.ui?.storage === "victory") return this.phase==='lobby'?this.lobbyVictoryRewards:this.victoryRewards;
    if(p.ui?.storage==='tv-victory'&&this.tvWorld?.won&&this.tvWorld.players.has(p.id))return this.tvWorld.victoryRewards;
    if (p.ui?.storage === "shared") return this.sharedStash;
    if (Number.isInteger(p.ui?.storage)) {
      const d = this.portals.find((d) => d.id === p.room),
        owner = this.players.find((q) => q.id === d?.owner);
      return owner?.chests[p.ui.storage];
    }
    return null;
  },
  moveInventoryItem(p, from, to) {
    if (!p.ui || p.ui.shop) return false;
    if (
      (from.mode === "chest" && !canAccess(this, p, true)) ||
      (to.mode === "chest" && !canAccess(this, p, false))
    )
      return false;
    const movingType =
      from.mode === "pack" ? p.inventory[from.index]?.type : null;
    const chestType=from.mode==='chest'?this.storageFor(p)?.[from.index]?.type:null;
    const ownedLibraryStorage=cardStorageOwnedBy(this,p);
    const destinationType=to.mode==='chest'?this.storageFor(p)?.[to.index]?.type:to.mode==='pack'?p.inventory[to.index]?.type:null;
    // Moving into an occupied slot can swap the item, so protect both sides.
    if(to.mode==='chest'&&from.mode==='pack'&&(libraryBookItem(movingType)||movingType===LIBRARY_CARD&&!ownedLibraryStorage)){
      p.ui.notice='Keep library books in your backpack and your card in your own private storage.';return false;
    }
    if(to.mode==='pack'&&from.mode==='chest'&&(libraryBookItem(destinationType)||destinationType===LIBRARY_CARD&&!ownedLibraryStorage)){
      p.ui.notice='Keep library books in your backpack and your card in your own private storage.';return false;
    }
    if(!ownedLibraryStorage&&((from.mode==='chest'&&libraryItem(chestType))||(to.mode==='chest'&&libraryItem(destinationType)))){
      p.ui.notice='Library items belong to the reader who checked them out.';return false;
    }
    if (movingType && protectedItem(p, movingType) && to.mode === "chest")
      return false;
    const ok = moveInventoryItem(
      p,
      this.storageFor(p),
      from,
      to,
      storageCapacity(this, p, this.storageFor(p)),
    );
    p.ui.notice = ok
      ? "Item moved."
      : "That item cannot go there, or there is not enough room.";
    if (ok) {onChestItemTaken(this,p,p.ui.storage,chestType,from.mode);this.onSound("loot",p);this.persist();}
    return ok;
  },
  inventoryAction(p,action) {
    return withExpeditionPlayer(this,p,()=>{
      try{return this.performInventoryAction(p,action);}
      finally{if(p.controlledFollowerId)controlledFollower(this,p);}
    });
  },
  performInventoryAction(p, action) {
    if(p.ui?.shop==='library-read'){if(action==='close')closeLibraryReader(p);return;}
    if(p.fate!=='ghost'&&useLibraryInventory(this,p,action))return;
    if(outfitInventoryAction(this,p,action))return;
    if(p.ui?.shop==='treasure')return workshopAction(this,p,action);
    if((action==='use'||action==='equip')&&p.ui?.panel==='pack'&&p.inventory[p.ui.index]?.type==='phoenix_down_potion'){
      const target=p.fate==='ghost'?p:this.players.find(q=>q.fate==='ghost'&&q.room===p.room&&Math.hypot(p.x-q.x,p.y-q.y)<65);
      if(target&&take(p.inventory,'phoenix_down_potion')){target.fate=null;target.fateRevision=Date.now();target.hp=target.maxHp;target.invuln=2;this.message(target.name+' returns to life.');this.persist?.();}
      return;
    }
    const packEquip=action==='use'&&p.ui?.panel==='pack'&&!!ITEMS[p.inventory[p.ui.index]?.type]?.slot;
    if(p.fate==='ghost'&&(!packEquip&&!['equip','unequip','offhand','equipOffhand','move','swap','sort','close','pick'].includes(action)||p.ui?.storage||p.ui?.shop))return;
    if(npcDialogueAction(this,p,action))return;
    if((action==='use'||action==='equip')&&p.ui?.panel==='pack'&&!p.ui.shop&&p.ui.storage==null&&
      (useCharonDeed(this,p,p.ui.index)||usePortableVanKey(this,p,p.ui.index)||useHoverBriefcase(this,p,p.ui.index)))return;
    if (typeof action !== "string") return;
    const u = p.ui;
    if (!u) return;
    // Only the character who owns a personal numbered chest may rename it.
    const ownNamedChest=Number.isInteger(u.storage)&&u.storage>=0&&u.storage<3&&this.shopOwner(p)?.id===p.id;
    if(ownNamedChest&&u.chestRename){
      const state=u.chestRename;
      if(['close','chestRenameCancel','closeStorage'].includes(action)){delete u.chestRename;return;}
      if(['next','prev','up','down'].includes(action)){state.focus=1-(state.focus||0);return;}
      if(action==='use'&&state.focus===1){delete u.chestRename;return;}
      if(action==='use'||action==='chestRenameSave')action='rename:'+state.draft;
      if(!action.startsWith('rename:'))return;
    }
    if(ownNamedChest&&u.chestRenameFocus&&!u.chestRename){
      if(action==='use')action='chestRenameOpen';
      else if(['down','next','prev','up','panel','close'].includes(action)){delete u.chestRenameFocus;if(action!=='close')return;}
    }
    if(ownNamedChest&&action==='up'&&u.panel==='chest'&&u.index<(u.storageColumns||8)&&!u.bag&&!u.split&&!u.socket&&!u.carry){u.chestRenameFocus=true;return;}
    if(ownNamedChest&&action==='chestRenameOpen'){
      delete u.chestRenameFocus;
      u.chestRename={draft:p.chestNames?.[u.storage]||'Chest '+(u.storage+1),focus:0,openKeyboard:p.device!=='keyboard'};
      return;
    }
    if(u.quidditchBoard){quidditchBoardAction(p,action);return;}
    if(inventoryPetCareAction(u,action))return;
    if(u.wizardCards){
      const album=p.inventory[u.wizardCards.packIndex];
      if(album?.type!==WIZARD_CARD_COLLECTION||action==='close'||action==='panel'||action.startsWith('panel:'))delete u.wizardCards;
      else if(['next','down','use','prev','up'].includes(action)){
        const size=WIZARD_CARDS.length;
        u.wizardCards.index=(u.wizardCards.index+(['prev','up'].includes(action)?-1:1)+size)%size;
      }else if(action.startsWith('wizard-card:')){
        const slot=Number(action.slice('wizard-card:'.length));
        if(Number.isInteger(slot)&&slot>=0&&slot<WIZARD_CARDS.length)u.wizardCards.index=slot;
      }
      return;
    }
    if(u.shop==='robot-intro'){
      if(['use','close','robotContinue'].includes(action)){p.ui=null;this.onSound('ui',p);}
      return;
    }
    if(u.loot){
      if(u.storage==='tv-victory'&&['tvReturn','use'].includes(action)&&!this.storageFor(p)?.some(Boolean)){
        if(this.tvWorld?.won&&this.tvWorld.players.has(p.id))this.tvWorld.requestLobbyReturn=true;
        return;
      }
      if(action==='closeStorage'){p.ui=null;return;}
      const reusable=Number.isInteger(u.storage)||u.storage==='shared'||u.storage==='starter'||u.storage===BANK_LOCKBOX_STORAGE;
      if(action==='panel'||['panel:pack','panel:chest'].includes(action)){u.panel=action==='panel'?(u.panel==='chest'?'pack':'chest'):action.slice(6);const source=u.panel==='pack'?p.inventory:this.storageFor(p);u.index=Math.max(0,source?.findIndex(Boolean)??0);u.notice='';return;}
      const list=(u.panel==='pack'?p.inventory:this.storageFor(p))||[],occupied=list.map((item,index)=>item?index:-1).filter(index=>index>=0);
      if(['up','prev','down','next'].includes(action)){
        if(isVictoryStorage(u.storage)&&this.storageFor(p)){Object.assign(u,victoryGridNavigation(u.panel,u.index,action,this.storageFor(p)));u.notice='';return;}
        if(this.storageFor(p)){const limit=u.panel==='pack'?BACKPACK_SLOTS:Math.max(24,Math.ceil(list.length/24)*24),columns=u.storageColumns||8;
          const crossesDown=action==='down'&&u.panel==='chest'&&u.index>=limit-columns;
          const crossesUp=action==='up'&&u.panel==='pack'&&u.index<columns;
          if(crossesDown||crossesUp){u.panel=crossesDown?'pack':'chest';const target=u.panel==='pack'?p.inventory:this.storageFor(p);u.index=crossesDown?u.index%columns:Math.max(0,Math.ceil(Math.max(24,target.length)/columns)-1)*columns+(u.index%columns);u.notice='';}
          else {const step=action==='down'?columns:action==='up'?-columns:action==='next'?1:-1;u.index=u.storage!=='starter'&&!list.some(Boolean)?0:['up','down'].includes(action)?Math.max(0,Math.min(limit-1,u.index+step)):(u.index+step+limit)%limit;}}
        else if(['victory','tv-victory'].includes(u.storage)){const limit=Math.max(24,Math.ceil(list.length/24)*24),columns=u.storageColumns||8,step=action==='down'?columns:action==='up'?-columns:action==='next'?1:-1;u.index=list.some(Boolean)?(u.index+step+limit)%limit:0;}
        else {const at=occupied.indexOf(u.index),step=['up','prev'].includes(action)?-1:1;u.index=occupied[(at<0?(step>0?0:occupied.length-1):(at+step+occupied.length)%occupied.length)]??0;}
        return;
      }
      if(action==='panel'||action.startsWith('panel:'))return;
      if(u.storage==='home-victory'&&u.panel==='pack'&&['use','lootAll'].includes(action)){
        this.inventoryAction(p,'panel:chest');return;
      }
      if(action==='lootAll'){for(const index of occupied){u.index=index;this.inventoryAction(p,'use');}return;}
      if(action==='use')action='store';
    }
    if (u.shop === 'vending' && !['use','collect','collectAll','offhand','panel','next','prev','down','up','close'].includes(action)) return;
    delete u.tab; // Old category selections must not hide or disable saved items.
    if(robotShopAction(this,p,action))return;
    if(merchantAction(this,p,action))return;
    if(inventoryCarryAction(this,p,action))return;
    if(equipmentAction(this,p,action))return;
    if (u.bag && !action.startsWith('select:')) {
      const state=u.bag, list=state.mode==='chest'?this.storageFor(p):p.inventory, bag=list?.[state.index], rule=ITEMS[bag?.type]?.bag;
      if (!rule || action==='close') { delete u.bag; return; }
      if (['next','prev','up','down'].includes(action)) {
        const step=action==='next'?1:action==='prev'?-1:action==='down'?5:-5;
        state.selected=((state.selected||0)+step+rule.slots*6)%rule.slots;
      } else if (action==='use' && (state.mode!=='chest'||canAccess(this,p,true))) {
        u.notice=takeFromBag(bag,state.selected||0,p.inventory)?'Item taken.':'Backpack is full or this slot is empty.';refreshVitals(p);
        this.persist();
      }
      return;
    }
    if (u.split && ['up', 'down', 'next', 'prev', 'use', 'close', 'offhand'].includes(action)) {
      const list = u.split.panel === 'chest' ? this.storageFor(p) : p.inventory;
      const qty = list?.[u.split.index]?.qty || 1;
      if (action === 'close') { delete u.split; return; }
      if (action === 'use') { action = 'split:' + u.split.amount; }
      else { u.split.amount = Math.max(1, Math.min(qty - 1, u.split.amount + (['up', 'next'].includes(action) ? 1 : -1))); return; }
    }
    if(this.phase==='lobby'&&((!canDropInventoryItem(this,p)&&(['drop','dropOne'].includes(action)||(action==='store'&&!this.storageFor(p))))||(['use','equip'].includes(action)&&p.inventory[u.index]?.type==='trap'&&u.panel==='pack'))){u.notice='Use this item in an expedition.';return;}
    if(p.salvageHold)p.salvageHold={latched:true};
    u.salvagePointer=false;
    if(socketAction(this,p,action))return;
    if(u.panel==='quiver'){u.panel='gear';u.index=SLOTS.indexOf('head');}
    if(action.startsWith('quiver:')||action==='panel:quiver')return;
    const storage = this.storageFor(p);
    const selected = p.inventory[u.index];
    if(['use','equip'].includes(action)&&u.panel==='pack'&&!u.shop&&selected?.type===WIZARD_CARD_COLLECTION){
      const owned=new Set(wizardCardIds(selected));
      const first=WIZARD_CARDS.findIndex(card=>owned.has(card.id));
      u.wizardCards={index:Math.max(0,first),packIndex:u.index};
      return;
    }
    if(['use','equip'].includes(action)&&u.panel==='pack'&&!u.shop&&useBroom(this,p,u.index))return;
    if(['use','equip'].includes(action)&&u.panel==='pack'&&!u.shop&&selected?.type==='void_crystal'){
      if(!useVoidCrystal(this,p))u.notice='Return your current companion before calling the Moonveil Kit.';
      return;
    }
    if(['use','equip'].includes(action)&&u.panel==='pack'&&!u.shop&&ITEMS[selected?.type]?.relic){
      if(protectedItem(p,selected.type)){u.notice='Unlock this item in Field Kit first.';return;}
      const bags=p.inventory.filter(item=>item?.type==='relic_bag');
      u.notice=bags.some(bag=>storeInBag(p.inventory,bag,u.index))?'Relic moved into Reliquary Bag.':bags.length?'All Reliquary Bags are full.':'Carry a Reliquary Bag to store this relic.';
      refreshVitals(p);this.persist();return;
    }
    if(['use','equip'].includes(action)&&u.panel==='pack'&&selected?.type==='trial_letter'){
      u.notice=TRIAL_LETTER;this.message(TRIAL_LETTER);return;
    }
    if (
      protectedItem(p, selected?.type) &&
      u.panel === "pack" &&
      ["store", "drop", "dropOne", ...(storage ? ["use"] : [])].includes(action)
    ) {
      u.notice = "Unlock this item in Field Kit first.";
      return;
    }
    if (
      storage &&
      ((u.panel === "chest" && !canAccess(this, p, true)) ||
        (u.panel === "pack" && !canAccess(this, p, false))) &&
      ["use", "store", "split", "offhand"].some((a) => action.startsWith(a))
    ) {
      u.notice = "This chest does not allow that action.";
      return;
    }
    if (action.startsWith("rename:")) {
      const owner = this.shopOwner(p),
        index = u.storage;
      if (
        owner?.id !== p.id ||
        !Number.isInteger(index) ||
        index < 0 ||
        index > 2
      )
        return;
      const name = action
        .slice(7)
        .replace(/[\x00-\x1f\x7f]/g, "")
        .trim()
        .slice(0, 24);
      if (!name) {
        u.notice = "Enter a chest name.";
        return;
      }
      owner.chestNames ||= [];
      owner.chestNames[index] = name;
      delete u.chestRename;delete u.chestRenameFocus;u.notice="Chest renamed.";
      this.persist();
      return;
    }
    if (action === "split" || action.startsWith("split:")) {
      const list =
        u.panel === "chest" ? storage : u.panel === "pack" ? p.inventory : null;
      if (action === 'split') {
        const item = list?.[u.index];
        if (item?.qty > 1) u.split = { panel: u.panel, index: u.index, amount: Math.floor(item.qty / 2) };
        return;
      }
      delete u.split;
      const splitTarget = list ? list.findIndex((i) => !i) : -1;
      const splitIndex = splitTarget >= 0 ? splitTarget : list?.length;
      if (list) {
        u.notice = splitStack(
          list,
          u.index,
          action.includes(":") ? Number(action.split(":")[1]) : undefined,
          storageCapacity(this, p, list),
        )
          ? "Stack split. Select the new stack to drop or transfer it."
          : "Needs a free slot and at least two items.";
      }
      if (list && u.notice.startsWith("Stack split")) u.index = splitIndex;
      this.persist();
      return;
    }
    if (
      u.shop === "vending" &&
      ["use", "collect", "collectAll", "offhand"].includes(action)
    ) {
      const orders = (p.vendingOrders || []).filter(o => o.owner === (this.shopOwner(p)?.profileId || this.shopOwner(p)?.id));
      if(action==='collectAll'||u.vendingView==='collectAll'&&action==='use'){
        for(const order of orders.filter(o=>o.ready))if(!this.collectVending(p,order.id))break;
        u.vendingView='collectAll';delete u.vendingOrderId;return;
      }
      if (action === "offhand" || action === "collect") {
        const selected = u.vendingView === 'tray' ? u.vendingOrderId : undefined;
        const collected = this.collectVending(p, selected);
        if (collected) {
          const remaining=(p.vendingOrders||[]).find(o=>o.owner===(this.shopOwner(p)?.profileId||this.shopOwner(p)?.id)&&o.ready);
          if (u.vendingView==='tray'&&remaining) u.vendingOrderId=remaining.id;
          else { u.vendingView='catalog'; delete u.vendingOrderId; }
        }
      } else if (u.vendingView === 'tray') {
        if (this.collectVending(p, u.vendingOrderId)) {
          const remaining=(p.vendingOrders||[]).find(o=>o.owner===(this.shopOwner(p)?.profileId||this.shopOwner(p)?.id)&&o.ready);
          if (remaining) u.vendingOrderId=remaining.id;
          else { u.vendingView='catalog'; delete u.vendingOrderId; }
        }
      } else this.purchaseVending(p, u.index % 12);
      return;
    }
    if (u.shop === 'vending' && ['panel','next','prev','down','up'].includes(action)) {
      const owner = this.shopOwner(p), orders = (p.vendingOrders || []).filter(o => o.owner === (owner?.profileId || owner?.id));
      const ready = orders.filter(o => o.ready);
      u.vendingView ||= 'catalog';
      if(u.vendingView==='collectAll'){
        if(action==='up'||action==='panel'){u.vendingView=ready.length?'tray':'catalog';if(ready.length)u.vendingOrderId=ready[ready.length-1].id;}
        else if(action==='down'){u.vendingView='catalog';u.index=0;}
        return;
      }
      if(u.vendingView==='catalog'&&action==='down'&&u.index>=9&&!ready.length){u.vendingView='collectAll';return;}
      if ((action === 'panel' && (ready.length || u.vendingView === 'tray')) || (u.vendingView === 'catalog' && action === 'down' && u.index >= 9 && ready.length)) {
        u.vendingView = u.vendingView === 'tray' ? 'catalog' : 'tray';
        if (u.vendingView === 'tray') u.vendingOrderId = ready[0]?.id;
        else delete u.vendingOrderId;
        return;
      }
      if (action === 'panel') return;
      if (u.vendingView === 'tray') {
        if(action==='down'){u.vendingView='collectAll';delete u.vendingOrderId;return;}
        if (!ready.length) { u.vendingView='catalog'; delete u.vendingOrderId; return; }
        if (action === 'up') { u.vendingView='catalog'; delete u.vendingOrderId; return; }
        const i = Math.max(0, ready.findIndex(o => o.id === u.vendingOrderId));
        const step = action === 'next' || action === 'down' ? 1 : action === 'prev' || action === 'up' ? -1 : 0;
        u.vendingOrderId = ready[(i + step + ready.length) % ready.length].id;
        return;
      }
      const limit = 12, step = action === 'next' ? 1 : action === 'prev' ? -1 : action === 'down' ? 3 : -3;
      u.index = (u.index + step + limit) % limit;
      return;
    }
    if (u.shop === 'vending' && action !== 'close') return;
    if (u.shop && action === "use") {
      u.notice =
        u.shop === "robot"
          ? sellStack(p, u.index, (this.shopOwner(p).robotStock ||= []))
            ? "Sold for gold."
            : "Select an item to sell."
          : "Choose a vending slot to purchase.";
      if(u.shop==='robot'&&!p.inventory[u.index])u.index=Math.max(0,p.inventory.findIndex(Boolean));
      this.persist();
      return;
    }
    const switchPanel = (next) => {
      if (u.shop && next !== "pack") return;
      if (next === "chest" && !storage) return;
      u.selections ||= {};
      u.selections[u.panel] = u.index;
      u.panel = next;
      u.index = u.selections[next] || 0;
      u.notice = "";
    };
    const moveItem = () => {
      if(u.storage==='home-victory'&&u.panel==='pack'){u.notice='Take your prize from the chest.';return;}
      const from = u.panel === "chest" ? storage : p.inventory,
        to = u.panel === "chest" ? p.inventory : storage;
      if (!from || !to || !from[u.index]) return;
      const item=from[u.index],takenType=item.type,name=stolenHeartName(item)||ITEMS[takenType]?.name||'Item';
      if(u.panel==='chest'&&takenType==='gold'){
        if(!creditGroundGold(p,item.qty))return;
        from[u.index]=null;u.notice=item.qty+' gold taken.';this.onSound('goldPickup',p);this.persist();return;
      }
      if (transfer(from, to, u.index, storageCapacity(this, p, to))) {
        u.notice = name + (u.panel === "chest" ? " taken." : " stored.");
        u.index = Math.max(0, Math.min(u.index, from.length - 1));
        onChestItemTaken(this,p,u.storage,takenType,u.panel);
      } else
        u.notice =
          (u.panel === "chest" ? "Backpack" : "Chest") +
          " is full. Make space first.";
    };
    if (action === "closeStorage") {
      u.storage = null;
      switchPanel("pack");
      this.persist();
      return;
    }
    if (action.startsWith("select:"))
      u.index = Math.max(
        0,
        Math.min(
          u.panel === "chest" ? Math.max(23, storage.length - 1) : BACKPACK_SLOTS-1,
          Number(action.slice(7)) || 0,
        ),
      );
    if (
      action.startsWith("panel:") &&
      ["pack", "gear", "chest"].includes(action.slice(6))
    ) {
      switchPanel(action.slice(6));
    }
    if (action === "close") {
      p.ui = null;
      return;
    }
    if (action === "panel") {
        const panels = storage ? ["pack", "gear", "chest"] : ["pack", "gear"];
        switchPanel(panels[(panels.indexOf(u.panel) + 1) % panels.length]);
    }
    const limit =
        u.shop === "vending"
          ? 12
          : u.panel === "gear"
            ? SLOTS.length
            : u.panel === "chest"
              ? Math.max(24, Math.ceil(storage.length / 24) * 24)
              : BACKPACK_SLOTS,
      stride = u.shop === "vending" || u.panel === "gear" ? 3 : 6;
    if(u.panel==='pack'&&!u.shop&&['next','prev','down','up'].includes(action)){
      const columns=inventoryPackColumns(u);
      if(action==='up'&&u.index<columns){u.packEntryColumn=u.index;switchPanel('gear');u.index=SLOTS.indexOf('feet');}
      else u.index=gridNeighbor(u.index,action,columns,BACKPACK_SLOTS);
    }else if(u.panel==='gear'&&['next','prev','down','up'].includes(action)){
      if(action==='down'&&SLOTS[u.index]==='feet'){switchPanel('pack');const columns=inventoryPackColumns(u);u.index=Math.min(columns-1,u.packEntryColumn??(columns===6?4:defaultFeetPackColumn));}
      else u.index=SLOTS.indexOf(equipmentNeighbor(SLOTS[u.index],action));
    }else{
      if (action === "next") u.index = (u.index + 1) % limit;
      if (action === "prev") u.index = (u.index + limit - 1) % limit;
      if (action === "down") u.index = (u.index + stride) % limit;
      if (action === "up") u.index = (u.index + limit - stride) % limit;
    }
    if(['use','equip','summon-astral-steed'].includes(action)&&u.panel==='pack'&&!u.shop&&!storage&&
      p.inventory[u.index]?.type==='astral_bridle'&&summonAstralSteed(this,p,p.inventory[u.index].type))return;
    if(['use','equip'].includes(action)&&u.panel==='pack'&&!u.shop&&!storage&&useHolidayItem(this,p,u.index))return;
    if(['use','equip','unwrap'].includes(action)&&u.panel==='pack'&&!u.shop&&useChristmasItem(this,p,u.index,action))return;
    if(action==='carve'||['use','equip'].includes(action)&&u.panel==='pack'&&!storage&&!u.shop&&p.inventory[u.index]?.type==='pumpkin'){
      carvePumpkin(this,p,u.index);return;
    }
    if(!storage&&!u.shop&&u.panel==='pack'&&this.trainTest?.design.wildLands&&p.broomMount&&p.inventory[u.index]?.type===EMPRESS_PEARL&&
      ['use','equip','empress-pearl'].includes(action)&&!dismountBroom(this,p))return;
    if(!storage&&!u.shop&&u.panel==='pack'&&nothingUseItem(this,p,action,p.inventory[u.index]?.type,false))return;
    if(['use','equip'].includes(action)&&!storage&&!u.shop&&u.panel==='pack'&&hockeyPuckUse(p.inventory[u.index]?.type)){
      const result=spawnHockeyPuck(this,p);u.notice=result.message;
      if(result.ok){p.ui=null;p.consumeInput=true;const t=this.trainTest;if(t){t.notice=result.message;t.noticeUntil=t.time+2.5;}this.onSound?.('loot',p);}else this.onSound?.('menuError',p);return;
    }
    if(action==='use'&&!storage&&!u.shop&&u.panel==='pack'&&p.inventory[u.index]?.type===TICK_TOCK_CLOCK){
      windTickTockClock(this,p);return;
    }
    if(action==='use'&&!storage&&!u.shop&&u.panel==='pack'&&p.inventory[u.index]?.type===CHRISTMAS_TRAIN_TICKET){
      useChristmasTrainTicket(this,p);return;
    }
    if(['use','equip'].includes(action)&&!storage&&!u.shop&&u.panel==='pack'&&['meat','fruit'].includes(p.inventory[u.index]?.type)){
      if(!this.throwBait(p,u.index))u.notice='Bait can only be tossed on expedition ground.';
      else u.notice='Bait tossed.';
      return;
    }
    if (action === "use" || action === "equip") {
      const selectedList = u.panel === 'chest' ? storage : p.inventory;
      const item = p.inventory[u.index];
      if(action==='use'&&u.panel==='pack'&&!storage&&tryInstallVehiclePart(this,p,u.index))return;
      const selectedDef=ITEMS[selectedList?.[u.index]?.type];
      if (u.panel !== 'gear' && selectedDef?.bag && !selectedDef.wizardCardCollection) {
        u.bag = { mode: u.panel, index: u.index }; return;
      }
      if (u.panel === "gear") unequip(p, SLOTS[u.index % SLOTS.length]);
      else if (storage && action === "use") moveItem();
      else if(item?.type===SCOOBY_WHISTLE)useScoobyWhistle(this,p);
      else if(item?.type===SCOOBY_SNACK)offerScoobySnack(this,p);
      else if(item?.type==='gravemysts_idol'){
        const cat=spawnSurfaceEcology(this).find(a=>a.kind==='graveyard_cat'&&a.bondedOwner===p.id);
        if(cat){cat.companionActive=!cat.companionActive;cat.idle=cat.companionActive?'walk':'sit';u.notice=cat.companionActive?"Gravemyst's cat follows you.":'Gravemyst’s cat settles down.';this.persist?.();}
        else u.notice='Find Gravemyst’s cat in the Graveyard first.';
      }
      else {
        if(ITEMS[item?.type]?.owlCage){summonEmporiumOwl(this,p,item.type);}
        else if(item?.type==='caught_chocolate_frog'){useChocolateFrog(this,p);}
        else if(item?.type?.startsWith('caught_')){
          if(['caught_grave_moth','caught_crypt_beetle'].includes(item.type)){
            if(!releaseGraveyardCritter(this,p,u.index))u.notice='Release this cemetery critter on open graveyard ground.';
          }else releaseCritter(this,p,u.index);
        }
        else if(item?.type==='arrow')u.notice='Arrows are used automatically when you fire a bow.';
        else if(item?.type==='floo_powder')useFlooPowder(this,p);
        else if(item?.type===CRYSTAL_BALL_ID)useCrystalBall(this,p);
        else if(item?.type===MAGIC_MUSHROOM_ID)consumeBellglassMushroom(this,p,item,u.index);
        else if(isZonkoConsumable(item?.type))useZonkoConsumable(this,p,item,u.index);
        else if(item?.type===BROOM_SPEED_POTION)drinkBroomSpeedPotion(this,p,u.index);
        else if(isFortescueIceCream(item?.type))eatFortescueIceCream(this,p,u.index);
        else if(item?.type===STRANGE_MUSHROOM)eatStrangeMushroom(this,p,u.index);
        else if(item?.type===SHRINKING_CANDY)eatShrinkingCandy(this,p,u.index);
        else if (item?.type === "stamina_potion") useStamina(p);
        else if(ITEMS[item?.type]?.food&&ITEMS[item.type].heal>0){
          const {name,heal}=ITEMS[item.type];
          if(p.hp>0&&p.hp<p.maxHp){
            const restored=Math.min(heal,p.maxHp-p.hp);
            p.hp+=restored;
            if(--item.qty===0)p.inventory[u.index]=null;
            u.notice=`${name} restored ${restored} health.`;
            this.persist?.();
          }
        }
        else if (item?.type === "potion") this.usePotion(p);
        else if (item?.type === "coconut") this.useCoconut(p);
        else if (item?.type === "apple") useApple(this,p);
        else if (item?.type === "hot_chocolate") useHotChocolate(this,p);
        else if(item?.type===CHAMPION_DRINK)drinkChampionDraught(this,p,item,u.index);
        else if (item?.type === "chocolate_frog"||item?.type==='caught_chocolate_frog') useChocolateFrog(this,p);
        else if (item?.type === "honeycomb") useHoneycomb(this,p);
        else if (item?.type === "trap" && !p.room) this.trap(p);
        else equip(p, u.index);
      }
    }
    if (action === "offhand" && u.panel === "chest")
      this.inventoryAction(p, "split");
    if ((action === "offhand"||action==='equipOffhand') && u.panel === "pack") {
      if (p.inventory[u.index]?.qty > 1) this.inventoryAction(p, "split");
      else {
        const def=ITEMS[p.inventory[u.index]?.type];
        equip(p,u.index,def?.slot==='hand2'&&def.eitherHand?'hand1':'hand2');
      }
    }
    if ((action==='drop'||(action==='store'&&!storage&&!u.shop))&&u.panel==='gear'&&canDropInventoryItem(this,p)) {
      let slot=SLOTS[u.index];
      if(p.equipment[slot]==='occupied')slot='hand1';
      const type=p.equipment[slot];
      if(type&&protectedItem(p,type)){u.notice='Unlock this item in Field Kit first.';return;}
      if(type&&ITEMS[type]){
        if(!dropInventoryItem(this,p,type,1,{sockets:p.equipmentSockets?.[slot],roll:p.equipmentRolls?.[slot]}))return;
        p.equipment[slot]=null;
        if(p.equipmentRolls)delete p.equipmentRolls[slot];
        if(p.equipmentSockets)delete p.equipmentSockets[slot];
        if(ITEMS[type].twoHanded)p.equipment.hand2=null;
        refreshVitals(p);if(!p.nothingDesktop)u.notice=ITEMS[type].name+' dropped on the ground.';
      }
    }
    if (action === "store" && storage && ["pack", "chest"].includes(u.panel))
      moveItem();
    if (
      (action === "drop" ||
        action === "dropOne" ||
        (action === "store" && !storage && !u.shop)) &&
      u.panel === "pack" &&
      canDropInventoryItem(this,p)
    ) {
      const item = p.inventory[u.index];
      if (item) {
        // This unique bound whistle is not transferable. Del/Drop returns it
        // to the gang instead of leaving an endlessly replaceable ground item.
        if(item.type===SCOOBY_WHISTLE&&ownsScooby(p)&&!p.nothingDesktop){
          clearSlot(p.inventory,u.index);
          reconcileScoobyWhistle(this,p,true);
          this.persist();
          return;
        }
        if(!dropInventoryItem(
          this,p,
          item.type,
          action === "dropOne" ? 1 : item.qty,
          item,
        ))return;
        if (action === "dropOne" && item.qty > 1) item.qty--;
        else clearSlot(p.inventory, u.index);
        if(item.type===SCOOBY_WHISTLE)reconcileScoobyWhistle(this,p,true);
      }
    }
    this.persist();
  },
  throwBait(p,slot=null) {
    if(!canTossBait(this,p))return false;
    const item=slot==null?null:p.inventory[slot];
    const type=slot==null?(take(p.inventory,'meat')?'meat':take(p.inventory,'fruit')?'fruit':null):
      (item?.qty>0&&['meat','fruit'].includes(item.type)?item.type:null);
    if(!type)return false;
    if(item&&--item.qty===0)p.inventory[slot]=null;
    this.baits.push({type,x:p.x+p.faceX*90,y:p.y+p.faceY*90,life:8});
    this.persist();
    return true;
  },
  tickAdventure(dt, inputs) {
    tickOldWells(this,dt,inputs);
    this.tickWorldLoot(dt);
    tickPortalClosures(this,dt);
    for (const p of this.players) {
      const i = {...playerInput(this.players,p,inputs)},
        old = p.previousInput || {},
        edge = (k) => !!i[k] && !old[k];
      if(p.broomReleaseLatch){if(!i.loot)delete p.broomReleaseLatch;else i.loot=false;}
      if(p.broomMount&&!p.ui){if(edge('loot')){dismountBroom(this,p);i.loot=false;}i.attack=i.jump=i.block=i.holdPosition=i.trap=i.controlCycle=i.interact=false;}
      if(inWhale(p)){whaleRoomStep(this,p,i,old,dt);p.previousInput={...i};continue;}
      if(tickFishing(this,p,i,old,dt)){p.previousInput={...i};continue;}
      if(p.nativeCryptActive&&p.room&&!p.ui){
        if(edge('inventory'))this.openInventory(p);
        oldWellRoomStep(this,p,i,dt);p.previousInput={...i};p.consumeInput=true;continue;
      }
      this.tickHeroVitals(p,dt);
      if (!p.room && !p.ui && p.hp > 0 && !isCharmed(p))walkIntoPortal(this,p);
      p.consumeInput = !!p.ui || !!p.room;
      if(p.consumeInput||p.hp<=0||p.stun>0||isCharmed(p))p.sealHold=0;
      if(isCharmed(p)){tickSalvage(this,p,false,dt);p.charge=0;p.previousInput={};continue;}
      if (p.hp <= 0 || p.stun > 0) {
        tickSalvage(this,p,false,dt);
        p.charge = 0;
        p.previousInput = { ...i };
        continue;
      }
      if (edge("portal") && !p.ui) this.portal(p);
      if (edge("inventory")) {
        // Tarot abandonment is a dialogue decision, not direct UI disposal.
        if(p.ui?.hogsmeadeNpc==='tavern-tarot-witch')this.inventoryAction(p,'close');
        else if (p.ui) p.ui = null;
        else this.openInventory(p);
      }
      if(!p.ui)tickSalvage(this,p,false,dt);
      if (p.ui) {
        p.consumeInput = true;
        p.charge = 0;
        p.interactTime = 0;
        p.interactUsed = false;
        const dialogueInput=dispatchDialogueInput(this,p,i,old);
        if(!dialogueInput)for (const a of [
          "next",
          "prev",
          "down",
          "up",
          "panel",
          "use",
          "offhand",
          "sockets",
          "store",
          "drop",
          "dropOne",
          "pick",
          "split",
          "close",
        ])
          if (edge(a)) this.inventoryAction(p, a);
        const direction = ["next", "prev", "down", "up"].find((k) => i[k]);
        p.menuRepeat = direction ? (p.menuRepeat || 0) + dt : 0;
        if (!dialogueInput && direction && p.menuRepeat > 0.35) {
          this.inventoryAction(p, direction);
          p.menuRepeat = 0.24;
        }
        tickSalvage(this,p,!!i.salvage||!!p.ui?.salvagePointer,dt);
      } else if (p.room) {
        tickSalvage(this,p,false,dt);
        if(oldWellRoomStep(this,p,i,dt)||templeRoomStep(this,p,i,dt)){p.previousInput={...i};continue;}
        tickStorageRoom(this,p,i,dt,edge('interact'));
      } else if (!p.consumeInput) {
        if(tickCampLog(this,p,i,edge('interact'),edge('jump'))||tickHouseSeat(this,p,i,edge('interact'),edge('jump'))){
          p.consumeInput=true;p.interactTime=0;p.interactUsed=!!i.interact;p.previousInput={...i};continue;
        }
        const car=houseVehicleForPlayer(this,p);
        if(edge('interact')&&!this.openingBoard&&tickHovercarPlayer(this,p,i,true,0)){
          p.interactTime=0;p.interactUsed=true;p.previousInput={...i};continue;
        }
        if(edge('interact')&&(car||houseVehicleEntry(this,p))){interactHouseVehicle(this,p);p.interactTime=0;p.interactUsed=true;p.previousInput={...i};continue;}
        if(car&&vehicleDriver(this,car)===p){
          p.charge=0;p.bowAiming=false;p.blocking=false;delete p.queuedAttack;
          p.previousInput={...i};continue;
        }
        const aimFollower=controlledFollower(this,p);
        if(this.openingBoard)faceOpeningBoard(p);else if (!p.sleeping) updateAimFacing(p,i,aimFollower?(['golem','imp','fire_elemental','water_elemental'].includes(aimFollower.kind)||FELINE_CONTROL_KINDS.has(aimFollower.kind)||isSkeletalArcherKind(aimFollower.kind)&&itemKind(p.equipment?.hand1)==='bow'):undefined);
        p.bowAiming = !!(i.block && (hasAimWeapon(p)||['golem','imp','fire_elemental','water_elemental'].includes(aimFollower?.kind)||FELINE_CONTROL_KINDS.has(aimFollower?.kind)) && !p.swimming && !p.sleeping && !this.openingBoard);
        updateBowAimBlend(p,this.openingBoard?{}:i,dt);
        if (edge("interact"))p.interactAnimation=.35;
        if (edge("summon")) this.raiseSkeleton(p);
        if (edge("potion")) this.usePotion(p);
        p.blocking = !!(i.block||i.holdPosition) && !hasAimWeapon(p) && !!equippedShield(p);
        if(p.blocking && edge('block'))raiseCounterGuard(this,p);
        p.bowAiming = Boolean(p.bowAiming);
        if(edge("bait"))this.throwBait(p);
        const sealPriority = this.phase === 'play' && p.progress >= 48 && dist(p, {x:800,y:800}) < 120;
        if (sealPriority && i.interact) {
          p.interactUsed=true;
          p.sealHold = (p.sealHold || 0) + dt;
          if (p.sealHold >= rules.sealHold) this.beginSeal(p);
        } else p.sealHold = 0;
        if(p.swimming&&p.diveDepth>.12){p.charge=0;delete p.queuedAttack;}
        if(this.openingBoard&&edge('attack')){this.attack(p);p.charge=0;}
        if(!sealPriority&&!this.openingBoard&&!p.ui&&!p.interactUsed&&edge('interact')&&(requestCampSleep(this,p)||interactCampsite(this,p)||interactOverlookChest(this,p))){
          p.interactUsed=true;p.charge=0;p.doodadAttackConsumed=!!i.attack;
        }
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&interactShadowPassage(this,p)){p.previousInput={...i};return;}
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&interactPlayground(this,p)){p.interactUsed=true;p.charge=0;}
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&interactHouseLiving(this,p)){p.interactUsed=true;p.charge=0;}
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&(this.onPocketController?.(p)||interactChicken(this,p))){p.interactUsed=true;p.charge=0;}
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&openNpcDialogue(this,p)){p.interactUsed=true;p.doodadAttackConsumed=true;}
        // Harvest patches before generic loot/arrow handling so nearby drops
        // cannot swallow the cemetery's Interact press.
        if(!sealPriority&&!this.openingBoard&&!p.interactUsed&&edge('interact')&&(pickPumpkin(this,p)||pickWildMushroom(this,p))){p.interactUsed=true;p.charge=0;}
        if (!sealPriority && !this.openingBoard && !p.interactUsed && edge('interact') && !this.nearbyLoot(p) && !this.nearbyArrow(p)) {
          const opened = !!p.ui||interactLichTreasure(this,p)||(edge('interact')&&openNpcDialogue(this,p))||(edge('interact')&&interactCreaturePackActor(this,p))||interactGraveyardCat(this,p)||interactOldWell(this,p)||openMerchant(this,p)||openHouseChest(this,p)||openSupplyChest(this,p)||(edge('interact')&&toggleDoor(this,p))||interactIce(this,p)||pickPumpkin(this,p);
          if(!opened&&!p.room&&(this.graveyard||this.mapMode==='boundless')){
            const marker=nearestGravestone(this.scenery,p,48);
            if(marker){this.message('In memory of '+inscription(marker.id));p.interactUsed=true;}
          }
          if(opened){p.interactUsed=true;p.charge=0;p.doodadAttackConsumed=!!i.attack;}
        }
        if(!i.attack&&p.doodadAttackConsumed){p.charge=0;p.doodadAttackConsumed=false;}
        this.tickWeaponInput(p,i,old,dt);
        const l = this.nearbyLoot(p), embeddedArrow = this.nearbyArrow(p);
        if (!(sealPriority&&i.interact) && edge("loot") && embeddedArrow) this.collectArrow(p, embeddedArrow);
        else if (!(sealPriority&&i.interact) && edge("loot") && l) this.collect(p, l);
        if (i.interact) {
          p.interactTime = (p.interactTime || 0) + dt;
          if (!sealPriority && p.interactTime >= 0.55 && !p.interactUsed && l) {
            this.collect(p, l, true);
            p.interactUsed = true;
          }
        } else {
          if (!sealPriority && old.interact && p.interactTime > 0 && p.interactTime < 0.55 && !p.interactUsed && !p.sealHold) {
            const d = this.portals.find((d) => dist(p, d) < 65);
            if(interactHouseVehicle(this,p)||toggleGarageDoor(this,p)||openHouseChest(this,p)||openNpcDialogue(this,p)||interactGraveyardCat(this,p)||interactToyTrain(this,p)||interactMystery(this,p)||interactHouseLiving(this,p)||interactHouseSurface(this,p)||toggleWorldLight(this,p)){}
            else if (l) this.collect(p, l);
            else if (embeddedArrow) this.collectArrow(p, embeddedArrow);
            else if (interactOldWell(this,p)||openMerchant(this,p)||openSupplyChest(this,p)||toggleDoor(this,p)||interactIce(this,p)||pickPumpkin(this,p)||pickWildMushroom(this,p)) {}
            else if (cutLivingVines(this,p)) { this.onSound('harvest',p); this.message('Vines cut. The path is clear.'); this.persist(); }
            else if (this.victoryChest && dist(p, { x: 800, y: 914 }) < 60)
              this.openInventory(p, "victory");
            else if (dist(p, { x: 800, y: 800 }) < 86)
              this.message("The board has no storage chest. Visit a portal or use the Field Kit for storage.");
            else if(!castFishing(this,p))lightTorchFire(this,p);
          }
          p.interactTime = 0;
          p.interactUsed = false;
        }
        this.tickAutomaticLoot(p,sealPriority&&i.interact);
        const sight =
          sightRadius(this, p, rules.visionRadius);
        for (
          let y = this.mapMode==='boundless'?Math.floor((p.y - sight) / 32):Math.max(overlookNorth(this) / 32, Math.floor((p.y - sight) / 32));
          y < (this.mapMode==='boundless'?Math.ceil((p.y + sight) / 32):Math.min(50, (p.y + sight) / 32));
          y++
        )
          for (
            let x = this.mapMode==='boundless'?Math.floor((p.x - sight) / 32):Math.max(0, Math.floor((p.x - sight) / 32));
            x < (this.mapMode==='boundless'?Math.ceil((p.x + sight) / 32):Math.min(50, (p.x + sight) / 32));
            x++
          )
            if (Math.hypot(x * 32 + 16 - p.x, y * 32 + 16 - p.y) < sight)
              this.explored.add(this.mapMode==='boundless'?`${x},${y}`:y * 50 + x);
        if(this.mapMode==='boundless')while(this.explored.size>40000)this.explored.delete(this.explored.values().next().value);
      }
      p.previousInput = { ...i };
      if (p.consumeInput) {
        p.charge = 0;
        p.previousInput.attack = false;
        p.previousInput.interact = false;
      }
    }
    this.tickProjectiles(dt);
  },
  tickHeroVitals(p,dt){
      tickChampionDraught(p,dt);
      tickFlamingFootprints(this,p,dt);
      tickBellglassMushroom(p,dt);
      tickBroomSpeedPotion(p,dt);
      tickFortescueIceCream(p,dt);
      tickShrinkingCandy(p,dt);
      tickGrowth(p,dt);
      tickReturnedHeartGlow(p,dt);
      p.staminaBoost = Math.max(0, (p.staminaBoost || 0) - dt);
      p.salvageFinish=Math.max(0,(p.salvageFinish||0)-dt);
      p.necromancerCooldown = Math.max(0, (p.necromancerCooldown || 0) - dt);
      for (const order of p.vendingOrders || []) {
        if (!order.ready) {
          order.elapsed += dt;
          if (order.elapsed >= 1.6) {
            order.ready = true;
            this.persist();
          }
        }
      }
      refreshVitals(p);
      if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+dt*stat(p,'hpRegen'));
      p.mana = Math.min(
        p.maxMana,
        (p.mana ?? p.maxMana) + (p.hp > 0 ? dt * (8+stat(p,'manaRegen')) : 0),
      );
  },
  tickAutomaticLoot(p,blocked=false){
        for (const orb of [...this.xpOrbs]) this.collectXP(p, orb);
        for (const l of [...this.loot]){
          if(l.type==='gold'){if(!blocked)this.collect(p,l);continue;}
          if (
            !blocked &&
            canReachRailwayLoot(p,l) &&
            !l.manualPickup &&
            l.type !== "potion" &&
            l.type !== "stamina_potion" &&
            ITEMS[l.type]?.stack &&
            dist(p, lootScavengerPickupPoint(l,p)) < 25 + stat(p, "magnet")
          ) {
            if (ITEMS[l.type].relic||canGive(p.inventory, l.type, l.qty)) this.collect(p, l);
            else this.inventoryFullNotice(p, l.id ?? l.type);
          }
        }
  },
  tickWorldLoot(dt){
    tickZonkoFireworks(this);
    tickXPOrbs(this,dt);
    tickMeltingIce(this,dt);tickArrowIce(this,dt);
    if(this.time>=(this.arrowCompactAt||0)){compactArrowDrops(this);this.arrowCompactAt=this.time+1;}
    tickLootScavengers(this,dt);
    delete this.scavengerRoomTime;tickRoomLootScavengers(this,dt,this.time);
  },
  tickWeaponInput(p,i,old,dt){
        // A short release strikes. Holding the same button commits to the dive.
        if(p.swimming){
          p.charge=0;p.swordChargeAim=false;
          if(!i.attack){
            if(old.attack&&!p.divedOnHold&&!(p.diveDepth>.12)&&!p.ui&&!p.consumeInput&&!p.doodadAttackConsumed&&!this.openingBoard)this.attack(p,0);
            delete p.divedOnHold;
          }
          return;
        }
        if(p.heldChickenId||p.chickenThrowTime>0){if(i.attack&&!old.attack)throwHeldChicken(this,p);p.charge=0;p.pounceAimActive=false;p.pounceAim=null;return;}
        const controlled=controlledFollower(this,p);if(controlled?.kind==='ogre'&&(!i.attack||p.ui||p.swimming||p.stun||p.frozen))delete controlled.ogreHeldCharge;const swordReady=swordLoadout(p)&&!controlled&&!p.ui&&!p.room&&p.hp>0&&!p.stun&&!p.frozen&&!p.sleeping&&!p.consumeInput&&!p.swimming&&!p.heldChickenId;
        p.swordChargeAim=!!(swordReady&&!p.attack&&i.attack&&(i.block||i.holdPosition)&&!this.openingBoard);
        if(p.swordChargeAim||p.swordDash||p.swordFacing&&p.attack>0)p.blocking=false;
        // A controlled sword-bearing companion uses its own native attack, not the hero sword gate.
        if(!controlled&&swordLoadout(p)&&!swordReady){p.charge=0;updateSwordChargePolish(this,p,dt);return;}


        if (!this.openingBoard&&i.attack&&!p.swimming&&!p.doodadAttackConsumed&&!p.ui){
          p.charge = Math.min(1.2, (p.charge || 0) + dt*(1+(itemKind(p.equipment?.hand1)==='bow'?stat(p,'bowDrawSpeed')+.12*skillRank(p,'steady_hand'):0)));
          // Controlled actor was resolved before checking the hero sword gate.
          const feline=FELINE_CONTROL_KINDS.has(controlled?.kind);
          p.pounceAimActive=!!(feline&&p.bowAiming);
          if(feline&&p.pounceAimActive){
            const n=Math.hypot(p.faceX||0,p.faceY||0)||1,range=55+Math.min(1,p.charge/1.2)*125;
            p.pounceAim={x:p.x+(p.faceX||0)/n*range,y:p.y+(p.faceY||0)/n*range,range};
          }else p.pounceAim=null;
          if(controlled?.kind==='ogre'&&!controlled.controlledAttack&&controlled.cooldown<=0&&p.charge>=.18){controlled.ogreHeldCharge=Math.min(1,p.charge/.72);controlled.moving=false;}
          if(controlled?.kind==='golem'&&p.charge>=.52){
            controlled.state='rocklift';controlled.animationAction=null;controlled.moving=false;
            controlled.rockGrabCharge=Math.max(0,Math.min(1,(p.charge-.52)/.68));
            controlled.poseTime=controlled.rockGrabCharge;controlled.motionDuration=.8;controlled.timer=.8;
          }else if(['imp','fire_elemental','water_elemental'].includes(controlled?.kind)&&p.bowAiming){controlled.moving=false;if(['fire_elemental','water_elemental'].includes(controlled.kind))controlled.fireballsAttack=.08;}
        }
        const stormRelease=!controlled&&!isCharmed(p)&&tickStormglassInput(this,p,i,old,playerCombatTargets,clearShot,(target,damage,caster,shot)=>{
          if(damageEnemy(target,damage,'magic',{g:this,p:caster,shot})>0){target.killedBy=caster.id;target.ritualKill=false;target.flash=.2;target.aggro=true;}
        },caster=>actionFeedback(this,caster,{key:'no-mana',text:'Not enough mana',kind:'failure'}));
        if(stormRelease){p.charge=0;p.pounceAimActive=false;p.pounceAim=null;return;}
        if (!i.attack && old.attack && p.charge&&!p.swimming) {
          p.swordDashRequested=!!(swordReady&&(i.block||i.holdPosition||old.block||old.holdPosition));
          p.imperioAimOnRelease=Boolean(i.block||old.block);
          this.attack(p, p.charge);
          delete p.imperioAimOnRelease;
          delete p.swordDashRequested;
          p.charge = 0;
          p.pounceAimActive=false;p.pounceAim=null;
        }
        updateSwordChargePolish(this,p,dt);
  },
  tickProjectiles(dt){
    tickImperio(this,dt,clearShot,findPath,(target,actor,caster)=>{
      if(damageEnemy(target,14,'physical',{g:this,p:caster,source:actor,melee:true})>0){
        target.killedBy=caster.id;
        target.ritualKill=false;
      }
    },enemy=>enemy.hp>0&&!enemy.defeated&&!enemy.practiceTarget&&!enemy.unattackable&&!enemy.allyOwner&&
      !enemy.friendly&&!enemy.neutral&&!['ally','neutral'].includes(enemy.faction));
    tickStarfall(this,playerCombatTargets,(target,impact,caster)=>{
      if(this.players.includes(target))this.hurt(target,impact.damage,impact);
      else if(damageEnemy(target,impact.damage,'magic',{g:this,p:caster,shot:impact})>0){
        target.killedBy=caster.id;
        target.ritualKill=false;
      }
    });
    tickBlackHoles(this,dt,playerCombatTargets,(target,amount,caster,shot)=>{
      if(damageEnemy(target,amount,'magic',{g:this,p:caster,shot,secondary:true})>0){
        target.killedBy=caster.id;target.ritualKill=false;
      }
    });
    this.spells ||= [];
    // Only prune standard zombie bodies. Large bosses, training targets,
    // charms and segmented creatures still use their own hit geometry.
    let index;
    const nearShot=(shot,radius)=>{
      if(this.enemies.length<24||!Number.isFinite(radius)||radius>256)return this.enemies;
      if(!index||index.list!==this.enemies||index.count!==this.enemies.length){
        const list=this.enemies,order=new Map(list.map((e,i)=>[e,i]));
        const standard=e=>e.kind==='zombie'&&e.zombieVariant!=='gravebell'&&!e.practiceTarget&&!e.tickTockCrocodile&&!e.smokeMonsterRole&&!e.wildSlimeRole&&e.practiceHitHeight===undefined;
        index={list,count:list.length,order,grid:new CrowdGrid(list.filter(standard),()=>0),other:list.filter(e=>!standard(e))};
      }
      return index.grid.near(shot,radius).concat(index.other).sort((a,b)=>index.order.get(a)-index.order.get(b));
    };
    for (const bolt of this.spells) {
      if(bolt.imperioTarget!==undefined){
        if(tickImperioBolt(this,bolt,dt,clearShot))finishMagicBolt(this,bolt,true);
        continue;
      }
      const allTargets=bolt.hostile
        ? [...this.players,...hunterPets(this),...(this.ghosts||[]).filter(p=>p.pet)].filter(p=>!p.room&&!isCharmed(p)&&!trainOutsideCombatBlocked(this,bolt,p)&&(p.jumpHeight||0)<24&&samePirateCombatFloor(bolt,p))
        : playerCombatTargets(this,bolt,bolt.telequaryBat||bolt.swarm?this.enemies:nearShot(bolt,16+(bolt.size||6)/2+(Math.hypot(bolt.vx,bolt.vy)||260)*dt));
      const targets=bolt.swarm&&bolt.swarmCenter?allTargets.filter(e=>Math.hypot(e.x-bolt.swarmCenter.x,e.y-bolt.swarmCenter.y)<=180):allTargets;
      bolt.age=(bolt.age||0)+dt;
      bolt.life -= dt;
      if(bolt.telequaryBat){
        let target=null,nearest=Infinity;
        for(const e of targets){if(e.hp<=0||e.defeated||e.unattackable||e.practiceTarget||e.friendly||e.neutral||['ally','neutral'].includes(e.faction))continue;
          const d=dist(e,bolt);if(d<nearest){nearest=d;target=e;}}
        if(target){const dx=target.x-bolt.x,dy=target.y-bolt.y,speed=300;
          const swirl=bolt.swarm?Math.sin(bolt.age*8+(bolt.swarmIndex||0)*.8)*.48:0;
          const a=Math.atan2(dy,dx)+swirl;bolt.vx=Math.cos(a)*speed;bolt.vy=Math.sin(a)*speed;
        }else if(bolt.swarm&&bolt.swarmCenter){const dx=bolt.x-bolt.swarmCenter.x,dy=bolt.y-bolt.swarmCenter.y,r=Math.hypot(dx,dy)||1,angle=Math.atan2(dy,dx)+.9;
          const desired=70+(bolt.swarmIndex%5)*18,correction=Math.max(-1,Math.min(1,(desired-r)*.035)),tx=Math.cos(angle)*230-dx/r*correction*180,ty=Math.sin(angle)*230-dy/r*correction*180,n=Math.hypot(tx,ty)||1;
          bolt.vx=tx/n*245;bolt.vy=ty/n*245;}
      }
      const steps = Math.max(1, Math.ceil((260 * dt) / 4));
      for (let n = 0; n < steps && bolt.life > 0; n++) {
        bolt.remaining ??= chargedProjectileRange(0);
        const speed = Math.hypot(bolt.vx, bolt.vy) || 260,
          distance = Math.min((speed * dt) / steps, bolt.remaining);
        bolt.x += (bolt.vx / speed) * distance;
        bolt.y += (bolt.vy / speed) * distance;
        if(bolt.fire)heatGround(this,bolt.x,bolt.y,{trail:true});
        bolt.remaining -= distance;
        if(bolt.fire&&(damageOverlookProjectile(this,bolt,(bolt.size||6)/2)||igniteBushAt(this,bolt.x,bolt.y,(bolt.size||6)/2))){
          this.persist();bolt.life=0;finishMagicBolt(this,bolt,true);break;
        }
        if(damageStructureProjectile(this,bolt)){this.persist();bolt.life=0;finishMagicBolt(this,bolt,true);break;}
        if(this.projectileBlocked(bolt.x,bolt.y,(bolt.size||6)/2,true,bolt)){bolt.life=0;finishMagicBolt(this,bolt,true);break;}
        if(hitSilkfallEggProjectile(this,bolt,(bolt.size||6)/2)){bolt.life=0;finishMagicBolt(this,bolt,true);break;}
        if(damageDebug[bolt.hostile?'enemy':'player'])traceCircle(this,bolt.hostile?'enemy':'player',bolt.x,bolt.y,16+(bolt.size||6)/2,'Magic • standard center probe',bolt,'sample');
        const target = targets.find(
          (e) => e.kind==='anaconda'?anacondaProjectileHit(this,e,bolt,(bolt.size||6)/2):e.hp > 0 &&
            (e.smokeMonsterRole?smokeMonsterProjectileHit(e,bolt,16,(bolt.size||6)/2):dist(e,bolt)<
            (e.tickTockCrocodile?48:e.wildSlimeRole==='boss'||e.kind==='tiki_crab_witch_doctor'||e.kind==='xeno_queen'||e.practiceHitHeight!==undefined?e.hitRadius:16)+(bolt.size||6)/2)&&clearShot(this,bolt,e),
        );
        if (target) {
          const side=bolt.hostile?'enemy':'player';
          if(damageDebug[side]&&target.kind!=='anaconda'&&!target.smokeMonsterRole)traceCircle(this,side,bolt.x,bolt.y,(target.tickTockCrocodile?48:target.wildSlimeRole==='boss'||target.kind==='xeno_queen'||target.practiceHitHeight!==undefined?target.hitRadius:16)+(bolt.size||6)/2,'Magic • resolved target radius',bolt,'area');
          let dealt;
          if(bolt.hostile||this.players.includes(target)){
            const before=target.hp;
            this.hurt(target,bolt.damage,bolt);
            dealt=Math.max(0,before-target.hp);
          }else {
            const caster=this.players.find(p=>p.id===bolt.owner);
            if(bolt.patronusWand)patronusOnWandHit(this,caster,target);
            dealt=damageEnemy(target,bolt.damage,bolt.fire?'fire':bolt.ice?'ice':'magic',{g:this,p:caster,shot:bolt});
            if(target.practiceTarget)dealt=target.combatText?.[0]?.amount;
            target.killedBy=bolt.owner;target.ritualKill=false;
            if(dealt>0&&caster&&!isCharmed(caster)&&bolt.stormglass)chainStormglass(this,caster,target,bolt,playerCombatTargets,clearShot,(other,damage,owner,source)=>{
              if(damageEnemy(other,damage,'magic',{g:this,p:owner,shot:source})>0){other.killedBy=owner.id;other.ritualKill=false;other.flash=.2;other.aggro=true;}
            });
          }
          finishMagicBolt(this,bolt,true,dealt);
          if(!bolt.hostile&&bolt.friendship&&!this.players.includes(target)&&target.hp>0&&target.allyOwner==null){
            const caster=this.players.find(p=>p.id===bolt.owner);
            if(canCharmPet(this,caster,bolt.debugFriendship)&&befriendCreature(target,bolt.owner,bolt.debugFriendship?'debug':'regular'))this.message(`${target.kind} has joined your side.`);
          }
          target.flash = 0.2;
          target.aggro = target.faction!=='ally';
          if (bolt.fire) ignite(target, 2, bolt.burnDamage || 3,hostileDamageScene(this,bolt));
          freezeFromIceSpell(this, bolt, target);
          bolt.life = 0;
        } else if (this.projectileBlocked(bolt.x, bolt.y, (bolt.size || 6) / 2,true,bolt)) {
          bolt.life = 0;finishMagicBolt(this,bolt,true);
        }
        if (bolt.remaining <= 0) bolt.life = 0;
      }
    }
    for(const bolt of this.spells)if(bolt.life<=0)finishMagicBolt(this,bolt,false);
    this.spells = this.spells.filter((b) => b.life > 0);
    for (const b of this.baits) b.life -= dt;
    this.baits = this.baits.filter((b) => b.life > 0);
    tickBoomerangs(this,dt);
    let shotFlames;
    const getShotFlames = () => shotFlames ??= arrowFlameSources(this);
    for (const a of this.arrows) {
      recordArrowTrail(a,this.time-dt);
      if (a.stuck) {
        if (a.enemy!==undefined&&a.enemy!==null) {
          const e = this.enemies.find((e) => e.id === a.enemy);
          if (e) {
            const section=e.kind==='anaconda'&&Number.isInteger(a.anacondaSection)?anacondaBody(e).segments[a.anacondaSection]:null;
            a.x = section?section.x+(a.sectionOffsetX||0):e.x+(a.hitOffsetX||0);
            a.y = section?section.y+(a.sectionOffsetY||0):e.y+(a.hitOffsetY||0);
          }
        }
        continue;
      }
      // Substeps prevent a fast arrow skipping a narrow trunk or target.
      const steps = Math.ceil((Math.hypot(a.vx, a.vy) * dt) / 5) || 1;
      for (let n = 0; n < steps && !a.stuck; n++) {
        const s = dt / steps;
        const previous={x:a.x,y:a.y,z:a.z};
        a.x += a.vx * s;
        a.y += a.vy * s;
        if(a.bansheeFrost){a.rangeLeft=(a.rangeLeft??460)-Math.hypot(a.vx,a.vy)*s;if(a.rangeLeft<=0){a.remove=true;a.stuck=true;break;}}
        const gravity=a.gravity??rules.arrowGravity;
        a.z += a.vz * s-.5*gravity*s*s;
        a.vz -= gravity * s;
        if(a.z<=18&&(this.toyTrains||[]).length){const speed=Math.hypot(a.vx,a.vy)||1;if(hitToyTrain(this,{x:a.x,y:a.y,faceX:a.vx/speed,faceY:a.vy/speed},0)){a.remove=true;a.stuck=true;break;}}
        if(this.trainTest?.design.wildLands&&hitGreyhavenArrow(this,a,previous.x,previous.y)){a.remove=true;a.stuck=true;break;}
        if(this.projectileBlocked(a.x,a.y,1,true,a)){
          const impactHeight=a.z,impactX=a.x,impactY=a.y;
          a.angle=arrowVisualAngle(a);
          if(a.rock)this.effects.push({particle:'rock-fragments',x:impactX,y:impactY-impactHeight,life:.42,duration:.42,seed:a.owner||0});
          const prop=arrowScenery(this,impactX,impactY);
          flameArrowGroundHit(this,a,prop);
          a.stuck=true;a.impactTime=this.time;frostImpact(this,a);
          if(prop?.kind==='rock'&&!a.rock&&!a.ice){
            this.effects.push({x:impactX,y:impactY-impactHeight,text:'Splinter',color:'#d0b181',life:.35});
            (this.environmentParticles||=[]).push({x:impactX,y:impactY-impactHeight,kind:'tree',life:.4});
          }else if(!a.rock&&!a.ice){arrowDrop(this,{...a,x:impactX,y:impactY,z:Math.max(0,impactHeight),surfaceEmbedded:true});}
          a.remove=true;break;
        }
        if(hitSilkfallEggProjectile(this,a,2,a.z)){a.stuck=true;a.remove=true;break;}
        if(a.z>0)stepArrowFlame(this,a,previous,getShotFlames);
        recordArrowTrail(a,this.time-dt+(n+1)*s);
        if(a.z<38&&damageDebug[a.hostile?'enemy':'player'])traceCircle(this,a.hostile?'enemy':'player',a.x,a.y,a.hostile?16:19,'Arrow • standard center probe, z < 38',a,'sample');
        const target = a.hostile
          ? [...this.players,...hunterPets(this),...(this.ghosts||[]).filter(p=>p.pet)].find((p) => !p.room && p.hp > 0 && !isCharmed(p) && !trainOutsideCombatBlocked(this,a,p) && samePirateCombatFloor(a,p) && hogwartsDuelTargetRule(this,a,p)!==false && dist(p, a) < 16 && (sustainedFlight(p)?hostileArrowCanHitFlight(a,p):a.z<38) && clearShot(this,a,p))
          : playerCombatTargets(this,a,nearShot(a,19)).find((e) => e.id!==a.sourceFollowerId&&(e.kind==='anaconda'?anacondaProjectileHit(this,e,a,1,a.z):e.hp > 0 &&
            (e.kind==='bee_hive'&&e.lavenderHiveKey ? lavenderHiveArrowHit(e,a) : e.smokeMonsterRole ? a.z>0&&smokeMonsterProjectileHit(e,a,a.z,1) : e.practiceTarget
              ? a.z>0 && Math.hypot(a.x-e.x,(a.y-a.z)-(e.y-(e.practiceHitHeight??18)))<(e.practiceHitHeight===undefined?23:e.hitRadius)
              : dist(e,a)<(e.tickTockCrocodile?57:e.wildSlimeRole==='boss'||e.kind==='xeno_queen'?e.hitRadius:19) && a.z<38) && clearShot(this,a,e)));
        if (target && (target.practiceTarget || target.smokeMonsterRole || target.kind==='bee_hive'&&target.lavenderHiveKey || a.z < 38 || a.hostile&&sustainedFlight(target)&&hostileArrowCanHitFlight(a,target))) {
          if(damageDebug[a.hostile?'enemy':'player']&&!target.smokeMonsterRole&&target.kind!=='anaconda'){
            if(!a.hostile&&target.practiceTarget)traceCircle(this,'player',a.x,a.y-a.z+(target.practiceHitHeight??18),target.practiceHitHeight===undefined?23:target.hitRadius,'Arrow • projected practice probe',a,'sample');
            else traceCircle(this,a.hostile?'enemy':'player',a.x,a.y,a.hostile?16:target.tickTockCrocodile?57:target.wildSlimeRole==='boss'||target.kind==='xeno_queen'?target.hitRadius:19,'Arrow • resolved target radius',a,'area');
          }
          if(!a.hostile&&!this.players.includes(target))this.onSound("hit",a);
          if(a.rock)this.effects.push({particle:'rock-fragments',x:a.x,y:a.y-a.z,life:.42,duration:.42,seed:a.owner||0});
          if (a.hostile || this.players.includes(target)) {
            const before=target.hp;
            if (this.hurt(target,flameArrowDamage(a),a,{reportBlock:true})==='blocked') {
              give(target.inventory, a.ammoType||"arrow");
              a.remove = true;
            } else {
              if(target.hp<before)this.onSound("hit",a);
              flameArrowTargetHit(a,target,before-target.hp,hostileDamageScene(this,a));
              if(a.bansheeFrost&&target.hp<before&&target.hp>0)freezeBansheeTarget(this,target);
              frostImpact(this,a,target);
              a.remove = true;
            }
          } else {
            target.aggro = true;
            const dealt=damageEnemy(target,flameArrowDamage(a),a.ice?'ice':'physical',{g:this,p:this.players.find(p=>p.id===a.owner),shot:a});target.killedBy=a.owner;target.ritualKill=false;
            flameArrowTargetHit(a,target,dealt);
            target.flash = 0.2;
            frostImpact(this,a,target);
            if (a.ice && target.hp > 0 && this.random() < 0.35) applyCombatFrost(this,target,1.6,a.owner);
            bansheeArrowImpact(this,a,target);
            if(target.kind==='practice_ball'){a.remove=true;break;}
            a.enemy = target.id;
            a.hitOffsetX = a.x - target.x;
            a.hitOffsetY = a.y - target.y;
            if(target.kind==='anaconda'){a.anacondaSection=anacondaContact(target,a,1).index;const section=anacondaBody(target).segments[a.anacondaSection];a.sectionOffsetX=a.x-section.x;a.sectionOffsetY=a.y-section.y;}
            a.embedDepth = a.embedDepth || 7;
            a.angleJitter = a.angleJitter || 0;
          }
          a.angle=arrowVisualAngle(a);a.vx=0;a.vy=0;a.vz=0;
          a.stuck = true;a.impactTime=this.time;
        } else if (
          a.z <= 0 ||
          arrowBeyondWorld(this,a.x,a.y) ||
          this.projectileBlocked(a.x, a.y, 1,true,a)
        ) {
          a.angle=arrowVisualAngle(a);
          if(a.rock)this.effects.push({particle:'rock-fragments',x:a.x,y:a.y-a.z,life:.42,duration:.42,seed:a.owner||0});
          a.stuck = true;a.impactTime=this.time;
          a.z = 0;
          a.embedDepth = a.embedDepth || 7;
          if(!a.rock&&!a.ice&&['water','shallow','floodbridge'].includes(waterAt(this,a.x,a.y))){
            this.effects.push({particle:'arrow-splash',x:a.x,y:a.y,life:.4,duration:.4,seed:a.owner||0});
            this.onSound('splash',a);
          }else{
            flameArrowGroundHit(this,a);
            frostImpact(this,a);
            if(!a.rock&&!a.ice)arrowDrop(this,a);
          }
          a.remove = true;
        }
      }
    }
    this.arrows = this.arrows.filter((a) => !a.remove);
    tickSuccubusKisses(this,dt);
  },
  shieldBlocks(p, source, charge = false) {
    const shield=equippedShield(p);
    if(!shield?.blockChance||!source||p.hp<=0||p.invuln>0||p.invincible||p.fate==='ghost')return false;
    const x=p.room?p.roomX:p.x,y=p.room?p.roomY:p.y;
    // At contact an arrow may already have crossed the defender's center.
    const incoming=source.rangeLeft!=null&&Math.hypot(source.vx,source.vy)>0;
    const dx=incoming?-source.vx:source.x-x,dy=incoming?-source.vy:source.y-y;
    const d=Math.hypot(dx,dy)||1;
    const front=(dx*p.faceX+dy*p.faceY)/d>.25;
    const guarding=front&&(p.blocking||p.holdingPosition||p.bowAiming||p.swordChargeAim);
    const caught=front&&p.blocking&&charge&&catchChargeGuard(this,p,source);
    if(!caught&&this.random()>=(guarding?shield.guardChance:shield.blockChance))return false;
    if (guarding && source.state === "windup") {
      p.parry = 0.32;
      source.state = "recover";
      source.timer = 0.45;
    }
    if(shield.guardBreakResist>0)p.guardWardTime=Math.max(p.guardWardTime||0,.75);
    this.onSound?.('shield',p);
    this.effects.push({room:p.room,x,y:y-47-(p.room?0:(p.groundHeight||0)+(p.jumpHeight||0)),text:'Blocked',color:'#ffe19a',life:.85});
    triggerCombatImpact(this,source,p,{kind:'shieldBlock'});
    p.shieldContactAt=this.time;
    emitGameplayFx(this,p.parry>0?'parry':'block',{x:x+dx/d*16,y:y+dy/d*10-20,room:p.room},{angle:Math.atan2(dy,dx)});
    if(!p.room&&!p.jumpHeight)emitGameplayFx(this,'debris',{x:x-dx/d*8,y:y-dy/d*5},{scale:.13,life:.16});
    return caught ? 'caught' : true;
  },
  shopOwner(p) {
    const door = this.portals.find((d) => d.id === p.room);
    return this.players.find((q) => q.id === door?.owner);
  },
  purchaseVending(p, index) {
    const owner = this.shopOwner(p);
    if (!owner || p.hp <= 0 || p.ui?.shop !== "vending" || p.ui.ownerDevice !== p.device || !this.players.includes(p) || this.players.filter(q => q.device === p.device).length !== 1) return false;
    p.ui.notice = purchaseVending(p, owner, index);
    this.onSound(p.ui.notice==='Dispensing… collect your item from the tray.'?'purchase':'menuError',p);
    this.persist();
    return true;
  },
  collectVending(p, id) {
    const owner = this.shopOwner(p);
    if (!owner || p.hp <= 0 || p.ui?.shop !== 'vending' || p.ui.ownerDevice !== p.device || !this.players.includes(p) || this.players.filter(q => q.device === p.device).length !== 1) return false;
    const order = (p.vendingOrders || []).find(
      (o) =>
        o.owner === (owner.profileId || owner.id) &&
        o.ready &&
        (id === undefined || o.id === id),
    );
    const ok = order && collectVending(p, order.id);
    if (p.ui)
      p.ui.notice = ok
        ? "Collected."
        : order
          ? "Backpack full — your purchase stays in the tray."
          : "Your item is still dispensing.";
    if (ok) {this.onSound('loot',p);this.persist();}else if(order)this.onSound('menuError',p);
    return !!ok;
  },
  openOutfitKeeper(p) {return openOutfitKeeper(this,p);},
  openShop(p, shop) {
    if(shop==='robot'&&openRobotIntroduction(this,p))return true;
    if (!p.room || !["robot", "vending"].includes(shop)) return false;
    const owner = this.shopOwner(p);
    if(!owner)return false;
    if(shop==='robot'&&!robotOnline(owner)){this.message('SCRAP-9 is offline. Hold Interact nearby to repair it.');return false;}
    this.openInventory(p);
    p.ui.shop = shop;
    if (shop === 'vending') { p.ui.vendingView = 'catalog'; delete p.ui.vendingOrderId; }
    owner.robotStock ||= [];
    owner.vendingStock ||= vendingStock();
    p.vendingOrders ||= [];
    if(shop==='robot'){p.ui.robotView='sell';p.ui.index=Math.max(0,p.inventory.findIndex(Boolean));p.ui.robotIndex=owner.robotStock.findLastIndex(Boolean);}
    return true;
  },
  fireSpell(p, charge = 0, slot = "hand1", comboDamage = 1) {
    emitNoise(this, p, 'magic', 260);
    const def = ITEMS[p.equipment[slot]];
    const cost=(def?.manaCost||0)*(1-Math.min(.75,stat(p,'manaDiscount')));
    if (!def?.magic) return false;
    if((p.mana??100)<cost){actionFeedback(this,p,{key:'no-mana',text:'Not enough mana',kind:'failure'});return false;}
    this.onSound("magic",p);
    p.mana = (p.mana ?? 100) - cost;
    if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+stat(p,'castHeal'));
    this.spells ||= [];
    const strength = Math.max(0, Math.min(1, charge / 1.2));
    const origin=rangedLaunchOrigin(p,this.time,'magic',{world:this,slot,size:rangedRenderSize(this)});
    const aim = aimedDirection(this, p, origin, 0.18);
    const spellScale=phylacteryBonus(p);
    const damage=Math.round((def.damage+stat(p,'damageBonus')+stat(p,'spellDamage'))*(1+strength)*Math.max(.1,comboDamage||1)*spellScale*giantDamageScale(p));
    if(def.eventideWand&&charge>=.62&&(p.bowAiming||p.imperioAimOnRelease)&&!origin.deckShot&&
       spawnBlackHole(this,p,origin,aim,damage,charge))return true;
    if(def.telequaryBatWand){
      const count=strength>.28?Math.min(15,2+Math.floor(strength*13)):1;
      const center={x:origin.x+aim.x*180,y:origin.y+aim.y*180};
      if(count>1)this.effects.push({x:center.x,y:center.y,radius:180,color:'#70f64b',life:.9,duration:.9,telequaryCircle:true});
      for(let i=0;i<count;i++){
        const angle=Math.atan2(aim.y,aim.x)+(count===1?0:(i/count)*Math.PI*2),radius=count===1?0:26;
        this.spells.push({...origin.deckShot,...weaponHitContext(p,slot),owner:p.id,slot,age:0,visualSeed:(p.id+1)*977+Math.round(this.time*1000)+i*61,
          x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius,
          vx:Math.cos(angle)*300,vy:Math.sin(angle)*300,life:count===1?3.1:3.5,remaining:360,
          size:9,visualScale:spellScale,damage:count===1?damage:Math.max(7,Math.round(damage*.48)),color:'#72f53e',glow:.22,telequaryBat:true,swarm:count>1,swarmIndex:i,
          ...(count>1?{swarmCenter:{...center}}:{})});
      }
      return true;
    }
    if(def.redwoodStarfall){
      for(const impact of launchStarfall(this,p,charge,aim,damage,playerCombatTargets(this,p),clearShot)){impact.visualScale=spellScale;if(p.arenaLeagueBout){impact.arenaLeagueBout=p.arenaLeagueBout;impact.weapon=p.equipment?.[slot];}}
      return true;
    }
    if(launchImperio(this,p,slot,origin,chargedProjectileRange(charge,growthScale(p)),clearShot)){this.spells.at(-1).visualScale=spellScale;return true;}
    this.spells.push({
      ...origin.deckShot,...charmShot(p),
      ...weaponHitContext(p,slot),owner:p.id,slot,age:0,visualSeed:(p.id+1)*977+Math.round(this.time*1000)+(slot==='hand2'?479:0),
      x: origin.x,
      y: origin.y,
      vx: aim.x * 260,
      vy: aim.y * 260,
      life: 3*growthScale(p),
      remaining: chargedProjectileRange(charge,growthScale(p)),
      size: chargedSpellDiameter(strength),
      visualScale:spellScale,
      structureCharge: strength,
      ...(def.stormglass?{stormglass:true,stormCharge:Math.max(0,Math.min(1.2,charge))}:{}),
      ...(def.eventideWand?{eventideBolt:true}:{}),
      damage,
      color: magicBoltColor(def),
      glow: magicBoltGlow(def),
      fire: def.spellType === "fire",
      ice: def.spellType === "ice",
      friendship: !!def.friendship,
      debugFriendship: p.equipment[slot]==='friendship_wand',
      patronusWand: isPatronusWand(p.equipment[slot]),
      burnDamage: def.spellType === "fire" ? 3 : 0,
    });
    return true;
  },
  fireArrow(p, charge) {
    emitNoise(this, p, 'bow', 150);
    const ammoType=consumeQuiver(p);
    if (!ammoType) {
      this.message("Out of arrows. Collect or recover more arrows.");
      actionFeedback(this,p,{key:'no-arrows',text:'No arrows · collect or recover ammunition',kind:'failure'});
      return false;
    }
    this.onSound("bow",p);
    const strength = Math.min(1, charge / 1.2),
      shotId = this.nextId,
      angleJitter = (((shotId * 17) % 9) - 4) * 0.012,
      embedDepth = Math.max(5, Math.min(30, 6 + strength * 20 + (((shotId * 13) % 7) - 3) * 0.8)),
      speed = (rules.bowSpeed + strength * rules.bowBonusSpeed)*(1+stat(p,'arrowSpeed'))*growthScale(p);
    const origin=rangedLaunchOrigin(p,this.time,'bow',{world:this,charge,size:rangedRenderSize(this)}),z=origin.z;
    const aim = aimedDirection(this, p, origin, 0.2);
    emitGameplayFx(this,'bow',{x:origin.x,y:origin.y-z-(origin.deckShot?.launchHeight||0)},{angle:Math.atan2(aim.y,aim.x),life:.3});
    for(const spread of stat(p,'arrowVolley')>=2?[-.16,0,.16]:[0]){
    const angle=Math.atan2(aim.y,aim.x)+spread;
    this.arrows.push({
      ...origin.deckShot,...charmShot(p),
      ammoType,shaftLength:24,
      ...bansheeArrowBonus(p),
      id: this.nextId++,
      x: origin.x,
      y: origin.y,
      z,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      vz: origin.deckShot?20:20 + strength * 70,
      gravity:arrowFlightGravity(speed,charge,z,!!origin.deckShot,growthScale(p)),
      strength,
      embedDepth,
      angleJitter,
      damage:
        shrinkingScale(p)*giantDamageScale(p)*((ITEMS[p.equipment.hand1]?.damage || 18)+stat(p,'damageBonus')) * (2 / 3 + (strength * 4) / 3)*(1+stat(p,'bowDamage')),
      owner: p.id,sourceFollowerId:p.directArcherSourceId??p.controlledFollowerId,
    });
    }
    this.persist();
    return true;
  },
  treasure(p) {
    const pool = [
      "relic",
      "bow",
      "arrow",
      "shield",
      "dagger",
      "potion",
      "gloves",
      "boots",
      "charm",
      "hat",
      "armor",
      "pants",
      "trap",
      "fruit",
    ];
    for (let n = 0; n < 3; n++) {
      const chosen = pool[Math.floor(this.random() * pool.length)];
      const type =
        chosen === "relic"
          ? rollRelic(this.random)
          : ITEMS[chosen]?.slot
            ? rollProgressionGear(this.random,{biome:this.generatedEnvironment,party:this.players,slot:ITEMS[chosen].slot})||rollGear(this.random)
            : chosen;
      this.dropLoot(
        p.x + (n - 1) * 28,
        p.y + 30,
        type,
        type === "arrow" ? 12 : 1,
        "Board treasure",false,forgeRoll(type,this.random,"Board treasure"),
      );
    }
    this.message(
      "Board treasure: three rewards appeared nearby. E / Y to collect.",
    );
  },
  enemyLoot(e) {
    if(e.kitchenReinforcement||e.kitchenFlee)return;
    if(recordReedwatchDefeat(this,e))return;
    if(e.skiffCaptain&&this.trainTest?.voidSkiff){const v=this.trainTest.voidSkiff;v.captainDefeated=true;tickSkiffEncounter(this,v);this.persist?.();return;}

    if(dropHolidayWolfLoot(this,e))return;
    if(dropWildSlimeHollowLoot(this,e))return;
    if(dropNocturneBossLoot(this,e))return;
    if(dropNocturneDarkWizardLoot(this,e))return;
    recordWildBiomeDefeat(this,e);
    recordOverlookGhostDefeat(this,e);
    dropVixenHide(this,e);
    dropOlthoiForgeMaterial(this,e);
    if(e.tickTockCrocodile&&this.trainTest&&!this.trainTest.tickTockDefeated){
      this.trainTest.tickTockDefeated=true;
      this.dropLoot(e.x-12,e.y,HOOK_SHRIVELED_HAND,1,'Tick-Tock',true);
      this.dropLoot(e.x+12,e.y,TICK_TOCK_CLOCK,1,'Tick-Tock',true);
      this.persist?.();
    }
    dropRavenLoot(this,e);
    dropHiveHoney(this,e);
    if(SCROLL_BOSSES.has(e.kind)||e.frostMage||e.boss){
      const missing=SKILLS.filter(s=>this.players.some(p=>!skillAvailable(p,s.id)));
      const pool=missing.length?missing:SKILLS,skill=pool[Math.floor(this.random()*pool.length)];
      this.dropLoot(e.x,e.y+24,skillScrollId(skill.id),1,'Boss skill scroll',true);
    }
    if (this.random() < 0.025) {
      const bags=['armor_bag','relic_bag','crafting_bag'].filter(type=>
        this.players.some(p=>!p.inventory.some(i=>i?.type===type))&&!this.loot.some(i=>i.type===type));
      if(bags.length)this.dropLoot(e.x,e.y,bags[Math.floor(this.random()*bags.length)],1,'Enemy bag',true);
    }
    const drop = (...args) => {
      if (this.random() < 0.1) this.dropLoot(...args);
    };
    const scavenger=Math.max(0,...this.players.map(player=>skillRank(player,'scavenger')));
    const material=(...args)=>{if(this.random()<.1*(1+.25*scavenger))this.dropLoot(...args);};
    const cfg=creatures[e.kind],{threat:difficulty,boss:bossReward}=enemyThreat(e,cfg?.stats);
    let gearPool=cfg?.gearRewardPool;
    if(e.kind==='necromancer'){
      const pieces=e.necromancerLoot?.pieces??cfg.necromancerLoot?.pieces??[];
      gearPool={items:[...Object.values(WARLOCK_EQUIPMENT),...pieces],source:'Necromancer gear'};
    }
    if(e.kind==='hunter') {
      gearPool={items:[...Object.values(SAFARI_HUNTER_SET),'rifle'],source:'Hunter equipment'};
      this.dropLoot(e.x,e.y+60,'cartridge',12,'Hunter ammunition',true);
    }
    if(e.kind==='skeleton_boss'){
      gearPool={items:['moon_blade','moon_shield','moon_circlet'],source:'Bone king equipment'};
      // A signature legendary is a separate 12% boss-only roll, not ordinary gear.
      if(this.random()<.12)this.dropLoot(e.x,e.y-22,'horned_king_crown',1,'Horned King’s legendary crown',true);
    }
    if(e.kind==='krampus')gearPool={items:['krampus_whip'],source:'Krampus drop'};
    const lootDrops=cfg?.lootDrops||[];
    const guaranteedGear=lootDrops.filter(entry=>ITEMS[entry.item]?.slot&&Number(entry.chance??100)>=100&&this.lootConditionMet(entry.condition));
    if(guaranteedGear.length>1&&!gearPool)gearPool={items:guaranteedGear.map(entry=>entry.item),source:guaranteedGear[0].source};
    if(gearPool){
      const gear=rollEnemySetGear(this.players,gearPool.items,this.random,gearPool.chance);
      for(const [i,type] of gear.entries())
        this.dropLoot(e.x+(i%3-1)*22,e.y+Math.floor(i/3)*22,type,1,gearPool.source||'Enemy equipment',true,forgeRoll(type,this.random,gearPool.source||e.kind));
    }
    const xpValue = e.kind === "skeleton" ? 10 : Math.max(4, Math.min(80, Math.round(difficulty / 5)));
    this.dropXP(e.x, e.y, xpValue);
    const gearChance=bossReward ? .1 : difficulty>=180 ? .08 : difficulty>=95 ? .055 : .04;
    let gearDropped=!!gearPool||guaranteedGear.length>0;
    if (!gearDropped && this.random() < gearChance) {
      const biome=e.wildSpawnBiome==='jungle'?'temple':e.wildSpawnBiome||this.generatedEnvironment;
      const type=rollProgressionGear(this.random,{biome,party:this.players,threat:difficulty,boss:bossReward});
      gearDropped=!!type;
      if(type)this.dropLoot(e.x+24,e.y,type,1,bossReward?'Boss equipment':'Enemy equipment',bossReward,forgeRoll(type,this.random,biome));
    }
    if (this.random() < (e.kind === "skeleton_boss" ? 0.35 : 0.08))
      drop(e.x - 18, e.y + 12, rollRelic(this.random), 1, "Relic");
    const config = creatures[e.kind];
    if(this.random()<.1){const n=this.random();drop(e.x+12,e.y+12,n<.65?'azure_bead':n<.92?'moon_prism':'starheart',1,'Mana trinket');}
    for (const entry of lootDrops) {
      if (!entry?.item || !this.lootConditionMet(entry.condition)) continue;
      if(gearPool&&(gearPool.items.includes(entry.item)||guaranteedGear.includes(entry)))continue;
      if (this.random() >= Math.max(0, Math.min(100, Number(entry.chance ?? 100))) / 100) continue;
      if(ITEMS[entry.item]?.slot){
        if(gearDropped&&!guaranteedGear.includes(entry))continue;
        gearDropped=true;
      }
      this.dropLoot(e.x,e.y,entry.item,Math.max(1,Number(entry.qty)||1),entry.source||'Enemy drop',!!entry.manualPickup,forgeRoll(entry.item,this.random,e.kind));
    }
    if (
      !gearDropped && !lootDrops.length && (config?.dropType || e.frostMage) &&
      ITEMS[config.dropType]?.rarity !== "legendary" &&
      this.random() < (config.stats.dropChance ?? 1)
    ){
      const type=e.frostMage?'ice_wand':config.dropType;
      if(this.random()<.1){
        this.dropLoot(e.x,e.y,type,1,'Enemy drop',false,forgeRoll(type,this.random,e.kind));
        gearDropped=!!ITEMS[type]?.slot;
      }
    }
    // Spare weapons are a fallback, never a second ordinary gear drop.
    if(!gearDropped&&e.kind==='skeleton'&&this.random()<.025)this.dropLoot(e.x,e.y,'sword',1,'Skeleton drop');
    if (["skeleton", "skeleton_unarmed", "skeleton_boss", "skeleton_wizard", "frost_skeleton_mage"].includes(e.kind))
      material(e.x - 12, e.y + 8, "bone_shard", e.kind === "skeleton_boss" ? 3 : 1, "Skeleton remains");
    if (e.kind === "golem")
      this.dropLoot(e.x, e.y, "golem_core", 1, "Golem core", true);
    if (["spider", "baby_spider"].includes(e.kind))
      material(e.x, e.y + 8, "web_silk", 1, "Spider silk");
    if (["lion", "tiger", "panther", "white_lion", "snow_leopard", "wolf", "boar"].includes(e.kind))
      material(e.x, e.y + 8, "beast_fang", 1, "Beast remains");
    if(e.kind==='anaconda'&&this.random()<1/3)
      this.dropLoot(e.x,e.y+8,'anaconda_fang',1,'Anaconda remains');
    if (e.lanternBearer)
      this.dropLoot(e.x, e.y - 18, "lantern", 1, "Skeleton lantern", true);
    if (!gearDropped&&isSkeletalArcherKind(e.kind)&&this.random()<.025) {
      this.dropLoot(e.x, e.y, "bow", 1, "Archer drop");
    }
    if(cfg?.behaviors?.ranged&&(cfg.aiKind||e.kind)!=='skeleton_wizard'){
      const remaining=enemyQuiver(e);
      if(remaining>0)arrowDrop(this,{x:e.x,y:e.y,type:'arrow'},remaining,'Enemy quiver');e.arrowsLeft=0;delete e.iceArrowsLeft;
    }
    if (this.random() < 0.35 || e.kind === "golem")
      drop(e.x - 15, e.y, "potion", 1, "Enemy drop");
    if (this.random() < 0.3)
      drop(
        e.x + 15,
        e.y,
        ["meat", "fruit", "trap"][Math.floor(this.random() * 3)],
        1,
        "Enemy drop",
      );
    for (const a of this.arrows.filter((a) => a.enemy === e.id)) {
      if(!a.rock&&!a.ice)arrowDrop(this,{...a,x:e.x+(a.hitOffsetX||0),y:e.y+(a.hitOffsetY||0),z:0},1,'Recovered arrow');
    }
    this.arrows = this.arrows.filter((a) => a.enemy !== e.id);
    const gold=rollEnemyGold(e,this.random,bossReward);
    if(gold)this.dropLoot(e.x+12,e.y+10,'gold',gold,'Enemy gold');
    this.persist();
  },
};
