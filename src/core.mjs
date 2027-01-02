import {skillWardBlocks,strikeSkillWard,tickPlayerSkills} from './player-skills.mjs';
import {trackBouncerTravel} from './bouncer-locomotion.mjs';
import {tagSkeletalWeaponProjectile} from './skeletal-weapon-muzzle.mjs';
import {trackScorpionTravel} from './scorpion-ground-gait.mjs';
import {isSkeletalArcherKind,chooseArmoredArcherVariant} from './skeleton-equipment.mjs';
import {migrateTreeEntEvent} from './retired-tree-ent.mjs';
import {recordMudGolemTravel} from './mud-golem-trail.mjs';
import {recordElementalMovement} from './wet-weather.mjs';
import {tickDragonNPC,cancelDragonAttack} from './dragon-combat.mjs';
import {tickDragonFlight,tickDragonPilotFlight} from './dragon-flight.mjs';
import {hitFlyingLibraryBooksMelee} from './flying-library-books.mjs';
import {isClassicScout,tickClassicScoutPilotFlight} from './olthoi-scout-flight.mjs';
import {boardDisplacementProtected} from './board-displacement-tutorial.mjs';
import {arenaLeagueHurtPlayer,arenaLeagueAttackAllowed} from './diagon-arena-league.mjs';
import {GUILD_ENDLESS_ROOM} from './guild-challenge-layout.mjs';
import {guildEndlessKnockout,settleGuildEnemyDeath} from './guild-challenge-runtime.mjs';
import {olthoiHiveTargets} from './olthoi-hive-runtime.mjs';
import {noteMoonblossomQueenDefeat} from './moonblossom-hive-expansion.mjs';
import {spawnHiveAcid} from './hive-acid.mjs';
import {applyTimedStatus,captureTimedStatusFrame,finishTimedStatusFrame} from './timed-status.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {frightenLootScavengers} from './loot-scavengers.mjs';
import {hitLighthouseRailing} from './wildbound-twilight-lighthouse.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {strikeHockeyPuck} from './hockey-rink.mjs';
import {nightWildDamage} from './night-wildlife.mjs';
import {twilightEnemyDamageFactor,hostileDamageScene} from './twilight-enemy-damage.mjs';
import {damageDebug,traceCircle,traceSector,traceCone,traceSwordDash,traceContact} from './damage-range-debug.mjs';
import {equippedShield} from './items.mjs';
import {growthScale,giantDamageScale,giantSceneryScale} from './strange-mushroom.mjs';
import {tickRvClimb,groundVehiclesBlocked} from './car-surface.mjs';
import {wildWeatherAt} from './wild-weather.mjs';
import {deathDirection} from './humanoid-death.mjs';
import {onCourt} from './maple-court.mjs';
import {startDig,tickDig} from './digging.mjs';
import {tickPartyResurrections} from './resurrection.mjs';
import {cameraParty} from './camera-party.mjs';
import {partyTetherLimits,tetherCoordinate,withPartyTether} from './party-tether.mjs';
import {tickPartyTravel} from './party-travel.mjs';
import {heightReach} from './player-height.mjs';
import {fiddleHappy} from './brinebell-fiddle.mjs';
import {tickCampSleep} from './camp-sleep.mjs';
import {sceneryCamps,tentBlocked} from './wild-campsite.mjs';
import {BIOME_MIXED_EVENTS,encounterBiome,encounterContext,planBiomeEncounter,biomeEncounterSpot,mixedPressureAllows} from './biome-encounters.mjs';
import {maintainEnemyGroupCombat,requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {tickSpeciesCombat,speciesPhase} from './enemy-species-combat.mjs';
import {tickHornedKingPhase} from './horned-king-phase.mjs';
import {reedShark} from './reed-shark-data.mjs';
import {tickReedShark} from './reed-shark-encounters.mjs';
import {tickArmoredCrabDefense} from './crab-shell-defense.mjs';
import {tickTikiBeachCombat} from './tiki-crab-encounter.mjs';
import {tickHiveAlien} from './moonblossom-hive-ai.mjs';
import {tickHiveBrood,hiveBroodKind} from './moonblossom-hive-brood.mjs';
import {tickHiveCreep,hiveCreepMovementScale,steerAroundHiveCreep} from './hive-creep.mjs';
import {tickWildBiomeLeash,tickWildSkirmish,wildBiomeTargets,applyNortheastShoreSpecies} from './wild-biome-spawns.mjs';
import {tickWildSlimeBoss,wildSlimeTargets} from './wild-slime-boss-combat.mjs';
import {voidMoonveilKill} from './void-moonveil-quest.mjs';
import {settleRuneboundCatDeath,tickRuneboundCat} from './wild-runic-sanctuary.mjs';
import {settleSmokeMonsterDefeat,spawnSmokeMonster,tickSmokeMonster} from './smoke-monster.mjs';
import {moveTickTock} from './tick-tock-crocodile.mjs';
import {tickPocketClocks} from './tick-tock-clock.mjs';
import {chargeContactRadius,chargeRecoveryTime,openChargeCounter} from './counterattack.mjs';
import {launchMeleeTarget, tickWeaponKnockback} from './weapon-knockback.mjs';
import {advanceCombatImpacts} from './combat-impact.mjs';
import {triggerEnemyTrap} from './enemy-traps.mjs';
import {tickBananaAttack} from './enemy-banana.mjs';
import {ENEMY_COMBAT_CATALOG,updateEnemyCombatReadability} from './enemy-combat-catalog.mjs';
import {brakeRainwright} from './rainwheel-temple.mjs';
import {chooseEnemyTarget,tickEnemyFlinch} from './enemy-systems.mjs';
import {tickMoonblossomStalker} from './moonblossom-wall-stalker.mjs';
import {tickTacticalEnemy,arrangeCrossfire} from './combat-tactics.mjs';
import {CROSSFIRE_EVENT,initializeTacticalEnemy,swordCanDodge} from './combat-tactics-state.mjs';
import {startSwordRelease,tickSwordPolish,swordChargedImpact,clearSwordPolish} from './sword-charge-state.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {ensurePlayground,tickPlayground,hitPlayground,throwPlayApple,foragePlayApple} from './playground.mjs';
import {playShape} from './playground-geometry.mjs';
import {deliverStudentParcels} from './train-students.mjs';
import {deliverTvRecovery} from './tv-recovery.mjs';
import {tickChocolateFrogs} from './chocolate-frogs.mjs';
import {tickHouseLiving} from './house-living.mjs';
import {slashWildPlant} from './wild-plant-harvest.mjs';
import {harvestCemeteryIron} from './cemetery-fence-geometry.mjs';
import {trainWorldBlocked,moveTrainRider,harvestNativeGravestone} from './train-test.mjs';
import {movePirateShipPlayer} from './pirate-ship.mjs';
import {settlePirateDefeat,tickPirateFighter} from './pirate-crew.mjs';
import {tickStationOwls} from './station-owls.mjs';
import {tickTrainTest} from './train-test.mjs';
import {tickGardenManaWards} from './diagon-garden-ward.mjs';
import {BONE_CARVER_EVENT,spawnBoneCarver} from './bone-carver.mjs';
import {broomDashCooldownMultiplier,broomDashCooldownReduction,broomFlightSpeed,isAstralSteed,tickBroomFlight} from './broom-mount.mjs';
import {tickBroomTrails} from './broom-trail.mjs';
import {vehicleRollsOver} from './vehicle-ground.mjs';
import {DRAGON_EVENTS,dragonBreath} from './dragon-events.mjs';
import {swordLoadout,swordTiming,swordChargeReach,swordChargeWidth,swordDashContact,tickSwordDash} from './sword-feel.mjs';
import {REALMS,realmVoidBlocked,realmSafeSpawn,realmEventContext} from './realm-world.mjs';
import {REALM_EVENTS,startRealmEvent,seedRealmLife} from './realm-life.mjs';
import {SHORE_GOBLIN_EVENT,tickShoreGoblin} from './shore-goblin-ai.mjs';
import {tickMurlocFireEscape} from './shore-fire-escape.mjs';
import {tickGhost,interruptGhost} from './ghost-ai.mjs';
import {tickOverlookGhostPopulation,overlookGhostTargets,tickOverlookGhostIdle} from './overlook-ghosts.mjs';
import {interruptShoreGoblin} from './shore-goblin-state.mjs';
import {encounterCue} from './encounter-cues.mjs';
import {weaponHitContext} from './dark-essence.mjs';
import {REAPER_EVENT,tickReaper,initializeReaper,interruptReaper} from './reaper-ai.mjs';
import {breakFriendlyIce,tickPlayerIce} from './frost-prison.mjs';
import {CAPTAIN_EVENT,tickCaptain,initializeCaptain} from './oathless-captain-ai.mjs';
import {DREADMANE_EVENT,tickDreadmaneLion} from './dreadmane-lion-ai.mjs';
import {eventHasStartingAreas,requiredSpawnSpot,unitStartingArea} from './starting-area.mjs';
import {selectEvent,rememberEvent,eventUnitStats} from './event-director.mjs';
import {canRollSmokeMonster,SMOKE_MONSTER_EVENT,smokeMonsterBoardSite} from './smoke-monster-event.mjs';
import {beginTrial,defeatTrialMember,BREATHER_EVENT,tickTrials,regionalObjective} from './expedition-trials.mjs';
import {tickVentress} from './reedwatch.mjs';
import {trialRoom} from './sister-layout.mjs';
import {applyZombieBite,resolveHardcoreDeath,tickCharacterFates} from './hardcore-characters.mjs';
import {mitigatedHit,spawnProtected} from './combat-fairness.mjs';
import {polishDefaultEventCopy} from './event-flavor.mjs';
import {glaiveInFlight,throwBoomerang} from './boomerang.mjs';
import {equippedGlaiveSlot} from './boomerang-flight.mjs';
import {MYSTERY_EVENTS,startMystery,tickMystery} from './mysteries.mjs';
import {faceOpeningBoard,seatOpeningParty,openingCamera} from './opening-board.mjs';
import {seedSupplyChests} from './supply-chests.mjs';
import {tickChestCritters} from './supply-chest-critters.mjs';
import {vendingStock} from './shops.mjs';
import {restockStarterChests} from './starter-chest.mjs';
import {enemyQuiver,retrieveEnemyArrows} from './arrow-supplies.mjs';
import {nextCombo,loadoutKind} from './combat-combos.mjs';
import {ensureNightCycle, tickNightCycle, movementNoise, emitNoise, eventAvailable, rewardNightHunts} from './night-cycle.mjs';
import {initLivingEcosystem, updateLivingEcosystem, livingEcosystemBlocked, cutLivingVines} from './living-ecosystem.mjs';
import {NIGHT_EVENTS, tickNightEnemy, tickNightEnemyHazards, startNightEvent, hitNightEnemyVines} from './night-enemies.mjs';
import {cutHousePlantTendrils} from './house-plant-tendrils.mjs';
import {tryEquipmentAttack, applyTorchHit, tickNightEquipment} from './night-equipment.mjs';
import {startJump,tickJump,releaseJump,jumpMotion} from './jumping.mjs';
import {tickWingFlight} from './wing-flight.mjs';
import {enemyAirContactCanReach,enemyArrowFlightVz} from './enemy-flight-combat.mjs';
import {tamePet,tickHunterPets,hunterPets,hurtPet,petPvPEvent} from './hunter-pets.mjs';
import {tickWildBatRoost} from './bat-roost.mjs';
import {tickPanther} from './panther-ai.mjs';
import {tickFriendlyCreature} from './friendly-creatures.mjs';
import {tickPetRoster} from './pet-roster.mjs';
import {cycleFollowerControl, controlledFollower, syncControlledFollower,FELINE_CONTROL_KINDS} from './follower-control.mjs';
import {startFollowerAttack,tickFollowerAttack} from './follower-attacks.mjs';
import {alanRollResolved,tickAlan} from './alan-ally.mjs';
import {beeEvent,migrateBeeEvent,startBeeHive,tickBeeHive,tickBee} from './bee-swarm.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {ANACONDA_EVENT,tickAnaconda} from './anaconda.mjs';
import {BANSHEE_EVENT,initializeBansheeQueen,tickBansheeQueen,cancelBansheeSkill} from './banshee-queen.mjs';
import {SUCCUBUS_EVENT,initializeSuccubus,tickSuccubus} from './succubus.mjs';
import {IMP_EVENT,initializeImp,tickImp,tickImpHazards} from './imps.mjs';
import {ZOMBIE_EVENT,initializeZombie,tickZombie} from './zombies.mjs';
import {isCharmed,clearCharm,tickCharmStatuses,charmInputs,tickCharmedPlayer,charmCanTarget,playerCombatTargets,charmShot} from './succubus-charm.mjs';
import {EXCALIBUR} from './museum-relic-items.mjs';
import {tickHovercars,tickHovercarPlayer,hovercarsFor} from './museum-hovercar.mjs';
import {tickMoonwalk} from './wildbound-desktop-moonwalk.mjs';
import {arenaCanFight,arenaFighter,arenaPlayerSource,inDiagonArena} from './diagon-arena-layout.mjs';
import {arenaKnockout} from './diagon-arena.mjs';
import {ashenPlayerDamageAllowed,ashenKnockout} from './ashen-duel.mjs';
import {hogwartsDuelKnockout} from './hogwarts-duelling-club.mjs';
import {hogwartsDuelAttackAllowed,hogwartsDuelTargetRule} from './hogwarts-duelling-rules.mjs';
import {scoobyCaseKnockout} from './scooby-tunnel-cases.mjs';
import {championPower} from './arena-drink-state.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {seedWildFauna,tickWildFauna} from './wild-fauna.mjs';
import {tickSquirrelPopulation,tickSquirrelTree,clearSquirrelCanopy} from './squirrel-canopy.mjs';
import {tickFoxSquirrelChase} from './fox-squirrel-chase.mjs';
import {nativeWildBiome as squirrelNativeBiome} from './wild-native-biomes.mjs';
import {throwHeldChicken,tickChickenCarry} from './chicken-carry.mjs';
import {WILD_FAUNA_KINDS} from './wild-fauna-data.mjs';
import {initializeAnaconda,updateAnacondaBody,anacondaBlocks} from './anaconda-body.mjs';
import {clearsSmallRock,stumpShape,rockSurface,raisedSurfaceBlocked,supplyChestBlocked} from './terrain-support.mjs';
import {victoryChestBlocked} from './victory-chest.mjs';
import {catchCritter} from './living-ecosystem.mjs';
import {catchMarshFirefly} from './swamp-fireflies.mjs';
import {updateBoundlessWorld, initializeBoundlessWorld, BOUNDLESS_SAFE_RADIUS} from './boundless-world.mjs';
import {tickLocalWorld,noteLocalAnimalRemoved} from './world-runtime.mjs';
import {BEHOLDER_EVENT,LESSER_BEHOLDER_EVENT,beholderPaletteFor,tickBeholder} from './beholder.mjs';
import {tickSwimming,inDeepWater} from './swimming.mjs';
import {tickControlledWater} from './controlled-water.mjs';
import {houseKeepsWorld} from './house-victory.mjs';
import {tickQuicksand,tickQuicksandLoot} from './quicksand.mjs';
import {tickEnemyQuicksand,skirtEnemySand,sandStepClear,rescueSandLoot} from './enemy-quicksand.mjs';
import {boardReadingActive,rememberBoardReaderInput,releaseBoardReaderInput,tickBoardSequence} from './board-sequence.mjs';
import {tickHomesteadBoardRead} from './homestead-board.mjs';
import {skipFinishedBoardTurns} from './board-turns.mjs';
import {canHitEventTestBoard,hitEventTestBoard,tickEventTestBoardPresentation} from './event-test-board.mjs';
import {tickWolf, wolfPack} from './wolf-pack.mjs';
import {ensureTemple,tickGorilla,tickGhosts,summonGhost,summonNecromancerPet,summonNecromancerOnKill,syncCrownSkeletonDamage} from './temple.mjs';
import { creatureCue } from './sound-bank.mjs';
import {trackIceStride,resetIceStride} from './ice-skating.mjs';
import {iceMotion,snowAt,classicIceAt} from './ice-world.mjs';
import {hitClassicIce} from './ice-thermal.mjs';
import {tickEnemyIceWater} from './enemy-ice-water.mjs';
import {hasAimWeapon, updateAimFacing, turnToMeleeMovement, lockMeleeFacing, lockedMeleeFacing} from './ranged-aim.mjs';
import {collisionOffset, actorRadius, clearShot, navigateEnemy,flies} from './navigation.mjs';
import {observeEnemyAggro} from './enemy-awareness.mjs';
import {steerAroundCreatureWeb} from './creature-web-avoidance.mjs';
import {mountainMovementScale} from './wild-mountain-layout.mjs';
import {tickMountainPursuit} from './wild-mountain-encounters.mjs';
import {withStationQueries} from './railway-station.mjs';
import {expireEffects} from './particles.mjs';
import {prepareSiege} from './horde-navigation.mjs';
import {duringCrowd,movedInCrowd} from './crowd-grid.mjs';
import {ambientDelta,decision} from './simulation-cadence.mjs';
import {bodyStepClear,contactCandidates,separateActorBodies,spacingRadius} from './enemy-separation.mjs';
import { initializeField, record, tickField } from "./field-systems.mjs";
import {resolveEnvironment,structureBlocked,withStructureCollisionQueries,breakWindow,webSlow,spawnSpot,spiderNest,tickSpider,maintainSpiderWebs,insideHouse} from './expansion.mjs';
import { nearbyScenery } from "./performance.mjs";
import {hitSilkfallEggsMelee} from './silkfall-floor-eggs.mjs';
import {damageStructureMelee,damageSupplyChestMelee} from './structure-destruction.mjs';
import {overlookNorth} from './overlook-maze-layout.mjs';
import {damageOverlookMelee} from './overlook-maze.mjs';
import {VILLAGER_EVENT,spawnVillagerCamp,tickVillagers} from './villagers.mjs';
import {NPC_QUEST_EVENT} from './npc-quest-data.mjs';
import {spawnQuestNpc,tickNpcQuests,recordNpcQuestKill} from './npc-quests.mjs';
import {SANTA_EVENT,spawnSanta,tickChristmas,hitToyTrain} from './christmas.mjs';
import {recordReindeerFrost,reindeerFrostAt} from './reindeer-frost.mjs';
import {
  waterAt,
  isShallow,
  isQuicksand,
  harvest,
  tickEnvironment,
} from "./environment.mjs";
import {
  HAZARD_EVENTS,
  startHazard,
  tickHazards,
  firePatch,
} from "./hazards.mjs";
import { TABLE, footprintHit, crossesTable, generateWorld } from "./world.mjs";
import { initAdventure, initHero, adventureMethods } from "./adventure.mjs";
import { ITEMS, stat, give, itemKind, hasSetSkill, refreshVitals } from "./items.mjs";
import { rules, creatures } from "./definitions.mjs";
import { meleeProfile, meleeCanHit, meleeBodyRadius } from './melee-geometry.mjs';
import {GRAVEYARD_EVENTS,GHOST_EVENT,cemeteryEvent} from './graveyard-events.mjs';
import {FLAME_SKULL_EVENT,awakenSkull,tickFlameSkull} from './flame-skull.mjs';
import {timeOfDay} from './night-cycle.mjs';
import {strikeTallGrass} from './tall-grass.mjs';
import {activateEnergyBlade,energyBladeAt,energyBladeCanCut,energyBladeContact,tickEnergyBlade,tickEnergyMotionTail} from './energy-blade.mjs';
import {graveyardBlocked,harvestGravestone,tickGraveyard,GRAVE_EMERGENCE_SECONDS} from './graveyard-world.mjs';
import {harvestNocturneGravestone} from './diagon-nocturne-rear.mjs';
import {tickNocturneBossCaster} from './nocturne-boss.mjs';
import {BORGIN_MIRROR_STORE} from './diagon-alley.mjs';
import {borginReflectionTargets,settleBorginReflection} from './borgin-mirror.mjs';
import {hitHogsmeadeDoor} from './hogsmeade.mjs';
import {lupinTargetForEnemy,lupinWolf,nearbyLupin,settleLupinDefeat,tickLupinWerewolf} from './remus-lupin.mjs';
import {isPatronusWand,summonPatronus,tickPatronuses} from './patronus.mjs';
import {finishShackBoggart,shackBoggartTargets} from './hogsmeade-boggart.mjs';
import {ringBell} from './brinebell-bell.mjs';
import {vehicleMotion,syncHouseVehicle,resolveVehicleImpact,tickVehicleEffects,houseVehicleForPlayer,vehicleDriver,vehicleColliderBlocked,hitVehicleTree} from './house-vehicles.mjs';
import {spawnSurfaceEcology,tickSurfaceEcology,catchGraveyardCritter,startleGraveyardCats} from './graveyard-ecology.mjs';
import {resetHouseWorlds,prepareHouseWorldTravel,tickHouseWorldTravel} from './house-worlds.mjs';
import {spawnMausoleumEvent} from './mausoleum-crypt.mjs';
import {spawnRavenFlock,tickRaven,dropRavenLoot} from './raven.mjs';
import {flamingMeleeHit,onFlamingHarvest} from './crypt-gear.mjs';
import {stationaryCreature} from './stationary-creatures.mjs';
import {healingAdventureMethods} from './healing-magic.mjs';
import {OLD_WELL_EVENT,spawnOldWell,oldWellBlocked} from './old-well.mjs';
import {categorizeEvents} from './event-zones.mjs';
import {COMBO_ENCOUNTERS,hasEncounterLayout} from './encounter-layout-data.mjs';
import {encounterLayoutAvailable,findEncounterSite,nextFeaturedEncounter,placeEncounterLayout} from './encounter-layouts.mjs';
import {SLIME_EVENTS} from './slime-events.mjs';
import {CREATURE_PACK_EVENTS, initializeCreaturePackEvent, initializeMixedCreaturePackEvent, tickCreaturePackActor} from './creature-packs/index.mjs';
import {tickSkunkClouds} from './skunk-behavior.mjs';
export const TILE = 32,
  MAP_SIZE = 50,
  WORLD = TILE * MAP_SIZE,
  CENTER = WORLD / 2,
  FINISH = 48;
export const COLORS = [
  "#7de1bd",
  "#f18d76",
  "#87b8f2",
  "#eed07d",
  "#c5a0ed",
  "#b6d77c",
];
export const EVENTS = [
  {
    name: "The golden hunter",
    kind: "lion",
    count: 1,
    hp: 100,
    speed: 59,
    damage: 16,
    verse: "A golden shadow leaves its den.\nWill you dare to roll again?",
    tip: "Dodge the pounce. A snare stops the hunter.",
  },
  {
    name: "Wings in the rafters",
    kind: "bat",
    count: 5,
    hp: 24,
    speed: 100,
    damage: 6,
    verse:
      "Where there was silence, wings take flight.\nFive little shadows drink the light.",
    tip: "Fast, fragile bats. Sweep through the flock.",
  },
  {
    name: "Coils beneath the table",
    kind: "snake",
    count: 4,
    hp: 36,
    speed: 45,
    damage: 10,
    verse:
      "Between the stones, a ribbon wakes.\nMind your feet: the ribbon bites.",
    tip: "Watch for the red warning before a strike.",
  },
  {
    name: "Eyes in the water",
    kind: "crocodile",
    count: 1,
    hp: 140,
    speed: 38,
    damage: 22,
    verse: "Two green eyes and a patient grin.\nThe river wants to let you in.",
    tip: "Sidestep the lunge, then attack its flank.",
  },
  {
    name: "A debt of bananas",
    kind: "monkey",
    environment: "temple",
    count: 3,
    hp: 42,
    speed: 83,
    damage: 8,
    verse:
      "Little hands and wicked schemes.\nNothing stays quite where it seems.",
    tip: "Monkeys steal trap supplies on contact. Catch them!",
  },
  {
    name: "The room takes root",
    kind: "vine",
    count: 3,
    hp: 65,
    speed: 0,
    damage: 11,
    verse: "Wood remembers what it knew.\nThe sleeping forest reaches through.",
    tip: "Vines lash from a distance. Cut down every root.",
  },
  {
    name: "Thunder without rain",
    kind: "boar",
    count: 3,
    hp: 60,
    speed: 72,
    damage: 18,
    verse:
      "No cloud above. No train in sight.\nYet thunder tears across the night.",
    tip: "Step out of the marked charge lanes.",
  },
  {
    name: "A thousand little wings",
    kind: "bee",beeHive:true,
    count: 5,
    hp: 27,
    speed: 90,
    damage: 7,
    verse: "An amber hum, a needle choir.\nDo not stand within their ire.",
    tip: "Break the hive to stop reinforcements. At most eight bees can fly from each hive.",
  },
  {
    name: "The stone remembers",
    kind: "golem",
    count: 1,
    hp: 200,
    speed: 30,
    damage: 25,
    verse:
      "The oldest stone has heard your name.\nIt rises now to join the game.",
    tip: "Leave its warning circle before the ground slam.",
  },
  {
    name: "The silver clearing",
    kind: "panther",
    count: 1,
    hp: 120,
    speed: 85,
    damage: 15,
    verse: "A silver fruit, a shadow near.\nWin the clearing. Lose your fear.",
    tip: "Watch its crouch before the swoop. Its attacks tire it; a snare buys breathing room.",
  },
  {name:"Stripes in the sanctum",kind:"tiger",environment:"temple",count:2,hp:105,speed:76,damage:18,weight:18,verse:"Orange shadows cross the stone.\nThe temple is not yours alone.",tip:"Watch for jumping tigers. Dodge their pounce, then strike."}

];
EVENTS.push({
  name: "Emerald shells",
  kind: "beetle",
  count: 5,
  hp: 55,
  speed: 67,
  damage: 10,
  weight: 6,
  verse:
    "Six small feet beneath a shield.\nThe emerald swarm has claimed the field.",
  tip: "Face the swarm and keep moving.",
});
EVENTS.push(
  {
    name: "Keeper of the blade",
    kind: "skeleton",
    count: 2,
    hp: 85,
    speed: 48,
    damage: 20,
    verse: "Old bones rise with blades held high.\nStep aside or learn to fly.",
    tip: "Dodge the raised blade; strike during recovery. They drop their swords.",
  },
  {
    name: "Arrows of the forgotten",
    kind: "archer",
    count: 2,
    hp: 60,
    speed: 40,
    damage: 14,
    verse:
      "From empty hands to string and bow.\nCatch the shafts the shadows throw.",
    tip: "Face the archer and hold block with a shield. Recover its bow and arrows.",
  },
);
EVENTS.push(...HAZARD_EVENTS);
EVENTS.push(...NIGHT_EVENTS.filter(e=>!['fox','squashling','scorpion_boss','werewolf','forest_fox'].includes(e.kind)));
EVENTS.push(...MYSTERY_EVENTS);
EVENTS.push({name:'The Krampus comes down',kind:'krampus',environment:'ice',count:1,hp:260,speed:58,damage:26,weight:8,verse:'Bells beneath the frozen sky.\nA red shadow cracks its whip.',tip:"Keep outside the whip's long sweep, then strike between lashes."});
EVENTS.push(
  {
    name: "The sleeping sickness",
    kind: "tsetse",
    count: 5,
    hp: 30,
    speed: 92,
    damage: 5,
    weight: 4,
    verse: "A black-winged hush slips through the trees.\nFive needles carry dream disease.",
    tip: "Break their charge-up attack before it puts someone to sleep.",
  },
  {
    name: "The frost throne",
    kind: "skeleton_wizard",
    environment: "ice",
    count: 6,
    hp: 120,
    speed: 32,
    damage: 16,
    weight: 3,
    verse: "A crown of rime, a wand of blue.\nThe dead bring winter down on you.",
    tip: "Defeat the crowned mage and its five frost-bound minions.",
    frostMinions: 5,
    wizardEscort: true,
  },
  {
    name: "The armory wakes",
    kind: "skeleton",
    count: 4,
    hp: 72,
    speed: 48,
    damage: 17,
    weight: 7,
    verse: "Steel and bone march side by side.\nThe forgotten ranks arise.",
    tip: "A mixed squad of swords and bows. Close on the archers first.",
    mixedSkeletons: true,
  },
  {
    name: "Winter's last scholar",
    kind: "skeleton_wizard",
    count: 3,
    hp: 95,
    speed: 34,
    damage: 13,
    weight: 3,
    verse: "Blue frost and golden light.\nA bone mage joins the fight.",
    tip: "Interrupt its ice bolts and stop it healing its allies.",
    wizardEscort: true,
  },
  {
    name: "Cinder in the canopy",
    kind: "fire_elemental",
    count: 2,
    hp: 82,
    speed: 58,
    damage: 12,
    weight: 5,
    verse:
      "A living coal comes drifting through.\nIt leaves a burning path for you.",
    tip: "Dodge its fireballs and keep clear of the flames it leaves behind.",
  },
  {
    name: "The pool that walks",
    kind: "water_elemental",
    count: 2,
    hp: 86,
    speed: 52,
    damage: 11,
    weight: 5,
    verse:
      "A teal shape rises from the pool.\nIts cold blue shots cross the sand.",
    tip: "Keep moving and avoid its water bolts.",
  },
  {
    name: "The wolf pack",
    kind: "wolf",
    count: 3,
    hp: 70,
    speed: 72,
    damage: 13,
    weight: 7,
    verse: "Three shadows answer one another.\nThe pack is already circling.",
    tip: "Keep the pack from surrounding you.",
  },
  {
    name: "The old sky's hunger",
    kind: "dragon",
    count: 1,
    hp: 310,
    speed: 48,
    damage: 24,
    weight: 1.5,
    verse: "A red wing blots the moon.\nThe ancient fire comes too soon.",
    tip: "Stay behind the dragon to avoid its breath and tail.",
  },
);
EVENTS.push(
  {
    name: "Empty-handed dead",
    kind: "skeleton_unarmed",
    count: 4,
    hp: 45,
    speed: 66,
    damage: 10,
    weight: 7,
    verse:
      "Without a blade, without a breath.\nFour fists disturb the quiet death.",
    tip: "Unarmed skeletons swarm with quick punches.",
  },
  {
    name: "The horned king",
    kind: "skeleton_boss",
    count: 1,
    hp: 480,
    speed: 43,
    damage: 32,
    weight: 1,
    verse:
      "A crown of horns, a rusted throne.\nThe king returns to claim his own.",
    tip: "Flank the shield. Dodge his sword and punish recovery. A unique reward awaits.",
  },
  {
    name: "The purple warlock", kind: "necromancer", count: 1, hp: 300, speed: 35, damage: 24, weight: 1.5,
    verse: "A purple crown, a staff of bone. Four dead answer when it calls its own.",
    tip: "Interrupt the warlock before it heals its dead or summons another guard.",
  },
);
EVENTS.push(
  {
    name: "The stoneguard patrol",
    kind: "golem",
    count: 3,
    hp: 150,
    speed: 30,
    damage: 20,
    weight: 2,
    environment: "forest",
    squad: ["golem", "archer", "archer"],
    squadStats: { archer: { hp: 45, speed: 40, damage: 10 } },
    verse: "Stone takes the road.\nArrows guard its shoulders.",
    tip: "Draw the golem aside, then close on its archers.",
  },
  {
    name: "Embers on the dunes",
    kind: "fire_elemental",
    count: 3,
    hp: 80,
    speed: 48,
    damage: 12,
    weight: 2,
    environment: "desert",
    squad: ["fire_elemental", "wolf", "wolf"],
    squadStats: { wolf: { hp: 60, speed: 72, damage: 11 } },
    verse: "Heat wakes the sand.\nTwo shadows circle the flame.",
    tip: "Lead the wolves into quicksand while avoiding fire.",
  },
);
EVENTS.push(
 {name:'Keeper of the jade stair',kind:'gorilla_modern',environment:'temple',count:4,hp:550,speed:60,damage:26,weight:14,squad:['gorilla_modern','monkey','monkey','monkey'],squadStats:{monkey:{hp:55,speed:90,damage:9}},verse:'Stone remembers. The canopy replies.\nThe ancient keeper opens his eyes.',tip:'Dodge the gorilla’s ground slam. Clear its monkey companions first.'},
 {name:'The ivory king',kind:'white_lion',environment:'ice',count:1,hp:145,speed:65,damage:18,weight:12,verse:'A pale mane stirs against the snow.\nThe frozen king will not let go.',tip:'Dodge the white lion’s pounce and strike from the side.'},
 {name:'Ghosts of the glacier',kind:'snow_leopard',environment:'ice',count:2,hp:85,speed:88,damage:13,weight:12,verse:'Spotted ghosts on silent feet.\nTwo cold shadows leave the sleet.',tip:'Keep both snow leopards in sight. Snare one to split the pair.'},
 {name:'Eight legs, three promises',kind:'spider',count:2,hp:70,speed:68,damage:11,weight:10,spiderNest:true,verse:'Two silk hunters start to creep.\nThree small promises wake from sleep.',tip:'Destroy three eggs before they hatch in 20 seconds. Webs slow everyone except spiders.'}
);
// Append new encounters: saved/editor event indices retain their old meanings.
EVENTS.push(ANACONDA_EVENT);
EVENTS.push(structuredClone(BANSHEE_EVENT));
EVENTS.push(structuredClone(SUCCUBUS_EVENT));
EVENTS.push(structuredClone(IMP_EVENT));
EVENTS.push(structuredClone(ZOMBIE_EVENT));
EVENTS.push({name:'Velvet feet in the sand',kind:'tarantula',count:2,hp:110,speed:48,damage:16,weight:8,spiderNest:true,verse:'Soft gold hides eight silent feet.\nThe velvet hunters guard their keep.',tip:'Tarantulas are slower and tougher than black spiders. Avoid their bite and destroy the eggs.'});
EVENTS.push(structuredClone(OLD_WELL_EVENT));
EVENTS.push(...GRAVEYARD_EVENTS.map(e=>structuredClone(e)));
EVENTS.push({...NPC_QUEST_EVENT});
EVENTS.push(structuredClone(DREADMANE_EVENT));
EVENTS.push(structuredClone(CAPTAIN_EVENT));
EVENTS.push(structuredClone(REAPER_EVENT));
EVENTS.push(structuredClone(VILLAGER_EVENT));
EVENTS.push(structuredClone(BREATHER_EVENT));
EVENTS.push(structuredClone(SHORE_GOBLIN_EVENT));
EVENTS.push(structuredClone(GHOST_EVENT));
EVENTS.push({name:'Happiness Devourer',kind:'ghost',count:1,hp:190,speed:58,damage:18,weight:6,zoneWeights:{desert:0},happinessDevourer:true,verse:'A smile goes still beneath the frost.\nA colder shadow counts what you have lost.',tip:'Keep moving when the cold gathers around the Happiness Devourer.'});
EVENTS.push(...SLIME_EVENTS.map(e=>structuredClone(e)));
EVENTS.push(structuredClone(BEHOLDER_EVENT));
EVENTS.push(structuredClone(LESSER_BEHOLDER_EVENT));
// Beholder variants: keep these appended so saved/editor event indices remain stable.
EVENTS.push(
  {
    name: 'The crimson eye over the dunes',
    kind: 'beholder',
    environment: 'desert',
    count: 1,
    hp: 610,
    speed: 30,
    damage: 42,
    weight: 3,
    paletteVariant: 'fire',
    verse: 'The heat bends around one watching eye.\nThe dunes have found a master.',
    tip: 'The crimson watcher hits harder but floats slowly. Keep circling during its ray wind-up.',
  },
  {
    name: 'The watcher in the jade stair',
    kind: 'beholder',
    environment: 'temple',
    count: 1,
    hp: 560,
    speed: 36,
    damage: 36,
    weight: 3,
    paletteVariant: 'arcane',
    verse: 'Purple light leaks between the stones.\nSomething above the stair is awake.',
    tip: 'Break line of sight behind temple cover, then punish the watcher after each beam.',
  },
  {
    name: 'The lesser brood',
    kind: 'lesser_beholder',
    environment: 'forest',
    count: 4,
    hp: 125,
    speed: 46,
    damage: 14,
    weight: 6,
    paletteVariant: 'swamp',
    verse: 'Four small eyes blink beneath the leaves.\nThe forest is looking back.',
    tip: 'Split the brood apart. Their rotating rays become dangerous when several have a clear shot.',
  },
  {
    name: 'The ember-eyed scouts',
    kind: 'lesser_beholder',
    environment: 'ice',
    count: 3,
    hp: 165,
    speed: 44,
    damage: 18,
    weight: 5,
    paletteVariant: 'fire',
    verse: 'Warm lights drift through the snow.\nThree little watchers search the white.',
    tip: 'Use the open snow to stay mobile; focus one scout down before the next ray cycle.',
  },
  {
    name: 'Burrowers beneath the dunes',
    kind: 'burrower',
    environment: 'desert',
    count: 3,
    hp: 80,
    speed: 64,
    damage: 18,
    weight: 8,
    verse: 'The sand rolls against the wind.\nSomething hungry tunnels below.',
    tip: 'Watch the moving sand trails and step away from the emergence rings before striking.',
  },
  {
    name: 'Sand jaws',
    kind: 'burrower',
    environment: 'desert',
    count: 5,
    hp: 62,
    speed: 72,
    damage: 14,
    weight: 10,
    verse: 'Five ridges race across the waste.\nThe dunes open one mouth at a time.',
    tip: 'Keep moving across open ground. Focus exposed burrowers before the next one emerges.',
  },
);
categorizeEvents(EVENTS);
EVENTS.push(...REALM_EVENTS.map(e=>structuredClone(e)));
EVENTS.push(structuredClone(SANTA_EVENT),structuredClone(BONE_CARVER_EVENT));
EVENTS.push(...DRAGON_EVENTS.map(e=>structuredClone(e)));
EVENTS.push(...NIGHT_EVENTS.filter(e=>['fox','squashling','scorpion_boss','werewolf'].includes(e.kind)));
// These event cards are appended so saved event indices keep their meaning.
EVENTS.push(...CREATURE_PACK_EVENTS.map(event=>structuredClone(event)));
EVENTS.push(structuredClone(CROSSFIRE_EVENT));categorizeEvents([EVENTS.at(-1)]);
EVENTS.push(...categorizeEvents(structuredClone(COMBO_ENCOUNTERS)));
EVENTS.push(...BIOME_MIXED_EVENTS.map(e=>structuredClone(e)));categorizeEvents(EVENTS.slice(-BIOME_MIXED_EVENTS.length));
EVENTS.push({...SMOKE_MONSTER_EVENT});
EVENTS.push(structuredClone(FLAME_SKULL_EVENT));
// Append the new fox so existing saved encounter indices retain their meaning.
EVENTS.push(...NIGHT_EVENTS.filter(e=>e.kind==='forest_fox').map(e=>structuredClone(e)));
categorizeEvents([EVENTS.at(-1)]);
polishDefaultEventCopy(EVENTS);
const initializedEventStats=new Set();
for (const event of EVENTS) {
  if(event.type==='mystery')continue;
  const c = creatures[event.kind];
  if (c && !c.edited && !initializedEventStats.has(event.kind)){
    initializedEventStats.add(event.kind);
    Object.assign(c.stats, {
      hp: event.hp,
      speed: event.speed,
      damage: event.damage,
    });
  }
}
Object.assign(creatures.skeleton_armored_archer.stats,creatures.archer.stats);
for(const kind of ['beetle_amber','beetle_amethyst'])Object.assign(creatures[kind].stats,creatures.beetle.stats);
import {enemyCanSeeTarget,forgetHiddenTarget} from './enemy-sight.mjs';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
import {graphicsCameraZoom} from './render-settings.mjs';
import {drivingCameraTarget} from './driving-camera.mjs';
export function cameraTarget(players, w, h, reveal = null, mapMode='bounded', north=0) {
  const points = players.length ? players : [{ x: CENTER, y: CENTER }];
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const fit=Math.max(mapMode==='boundless'?.5:.1,Math.min(w/(maxX-minX+128),h/(maxY-minY+128)));
  const zoom=graphicsCameraZoom(players,fit);
  const halfW = w / zoom / 2,
    halfH = h / zoom / 2;
  return {
    x: mapMode==='boundless'?(minX+maxX)/2:
      halfW > WORLD / 2
        ? CENTER
        : clamp((minX + maxX) / 2, halfW, WORLD - halfW),
    y: mapMode==='boundless'?(minY+maxY)/2:
      halfH > (WORLD - north) / 2
        ? (WORLD + north) / 2
        : clamp((minY + maxY) / 2, north + halfH, WORLD - halfH),
    zoom,
  };
}
export function expeditionCameraTarget(game, w, h) {
  if (game.phase === "play" && game.openingBoard)
    return openingCamera(w,h);
  const worldPlayers = cameraParty(game.players).filter((p) => !p.room&&(!game.realm||game.realmViewerId==null||p.id===game.realmViewerId));
  // Keep the world centered on players who are still playing while another
  // player has an inventory or storage panel open. This keeps multiplayer
  // action visible instead of letting a UI panel pull the camera away.
  const activePlayers = worldPlayers.filter((p) => !p.ui);
  const focusPlayers = activePlayers.length ? activePlayers : worldPlayers;
  const uiOpen = game.players.some((p) => p.ui || p.room);
  const height=Math.max(130,h-85),north=overlookNorth(game);
  const target=cameraTarget(focusPlayers,w,height,uiOpen?null:game.reveal,game.mapMode,north);
  const bounds=game.mapMode==='boundless'?null:{left:0,top:north,right:WORLD,bottom:WORLD};
  return (focusPlayers.some(p=>p.vehicleId)&&drivingCameraTarget(game,focusPlayers,target,w,height,{bounds}))||target;
}
export class Game {
  squirrelSurfaceAt(x,y){return waterAt(this,x,y);}
  squirrelBiomeAt(x,y){const d=this.trainTest?.design;return d?.wildLands&&!d.activeRoom?squirrelNativeBiome(d,x,y):null;}
  navigateCreature(actor,target,dt){return navigateEnemy(this,actor,target,dt);}
  constructor(random = Math.random, {deferWorld=false} = {}) {
    initAdventure(this);
    this.random = random;
    this.players = [];
    this.enemies = [];
    this.traps = [];
    this.pickups = [];
    this.effects = [];
    this.time = 0;
    this.turn = 0;
    this.round = 1;
    this.houseLionSpawned = false;
    this.phase = "lobby";
    this.roll = null;
    this.reveal = null;
    this.openingBoard = true;
    this.event = null;
    this.eventTime = 0;
    this.locked = false;
    this.nextId = 1;
    this.cleared = 0;
    this.deck = [];
    this.log = [];
    this.tableShake = 0;
    this.onSound = () => {};
    this.difficulty = "adventure";
    this.environment = "forest";
    this.mapMode = 'bounded';
    this.generatedEnvironment = deferWorld?null:"forest";
    this.diceCount = 2;
    this.seed = Math.floor(this.random() * 1000000);
    if(!deferWorld)Object.assign(this, generateWorld(this.seed));
    this.bloom = 3;
    this.spriteLibrary = {};
    ensureNightCycle(this);
  }
  blocked(x, y, radius = 8, flying = false, ignoreWater = false, canOpenDoors = false, footOffset = 14, elevation = 0, projectile = false, from = null) {
    if(!flying&&!projectile&&elevation<22&&skillWardBlocks(this,from,x,y,radius))return true;
    if(!flying&&!projectile&&!['ally','neutral'].includes(creatures.anaconda?.faction)&&anacondaBlocks(this,x,y,radius,elevation,from))return true;
    if(this.trainTest)return trainWorldBlocked(this,x,y,radius,flying,ignoreWater,elevation,projectile,from);
    if(!flying&&!projectile&&!from?.vehicleId&&(groundVehiclesBlocked(this,this.house?.vehicles,x,y,radius,elevation,from)||groundVehiclesBlocked(this,this.relicHovercars?.length?hovercarsFor(this):null,x,y,radius,elevation,from)))return true;
    if(!flying&&elevation<32&&sceneryCamps(this.scenery).some(c=>tentBlocked(c,x,y,radius,from)))return true;
    if(!flying&&this.playground?.props){
      const offset=from&&!from.kind?0:footOffset;
      for(const o of this.playground.props){
        if(o.kind==='log'||Math.abs(o.x-x)>radius+15||Math.abs(o.y-y-offset)>radius+11)continue;
        const s=playShape(o);
        if(s&&elevation<s.height&&raisedSurfaceBlocked(s,x,y+offset,radius,from,offset))return true;
      }
    }
    if(!flying&&oldWellBlocked(this,x,y,radius,from))return true;
    if(!flying&&victoryChestBlocked(this,x,y,radius,elevation,from))return true;
    if(!flying&&!projectile&&supplyChestBlocked(this,x,y,radius,elevation,from))return true;
    if(structureBlocked(this,x,y,radius,canOpenDoors,footOffset,elevation,projectile,from,flying))return true;
    if(livingEcosystemBlocked(this,x,y,radius,flying,footOffset))return true;
    if(graveyardBlocked(this,x,y+footOffset,radius,flying,elevation,from))return true;
    if(realmVoidBlocked(this,x,y+footOffset,radius))return true;
    if (
      (this.barricades || []).some(
        (b) =>
          b.life > 0 &&
          Math.abs(b.x - x) < 22 + radius &&
          Math.abs(b.y - y) < 10 + radius,
      )
    )
      return true;
    if (
      projectile && Math.abs(x - CENTER) < TABLE.halfWidth + radius &&
      Math.abs(y + TABLE.footOffset - CENTER) < TABLE.halfHeight + radius
    )
      return true;
    if (
      !flying &&
      this.volcanoes?.some((v) => Math.hypot(x - v.x, y - v.y) < 45)
    )
      return true;
    if(!flying&&!ignoreWater&&(this.phase!=='won'||houseKeepsWorld(this))&&this.house?.pools?.some(b=>Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y+footOffset-Math.max(b.y,Math.min(y+footOffset,b.y+b.h)))<radius))return true;
    if (!flying && !ignoreWater && (this.phase !== "won"||houseKeepsWorld(this)))
      for (const [dx, dy] of [
        [0, 0],
        [radius, 0],
        [-radius, 0],
        [0, radius],
        [0, -radius],
      ])
        if (!reindeerFrostAt(this,x+dx,y+footOffset+dy)&&waterAt(this,x+dx,y+footOffset+dy)==="water") return true;
    return (
      !flying &&
      nearbyScenery(this.scenery, x, y + footOffset, radius).some((prop) => {
        if(prop.kind==='rock'&&!prop.beachCliff&&(prop.size||64)<=105&&clearsSmallRock(from,elevation))return false;
        // Tyres can roll over cut roots; standing trunks and rocks remain solid.
        if(from?.vehicleId&&(vehicleRollsOver(prop)))return false;
        const stump=stumpShape(prop)||rockSurface(prop);
        // Player rigs are anchored at their visible feet. The legacy sprite
        // offset otherwise makes a short stump block empty ground above it.
        if(stump){const offset=from&&!from.kind?0:footOffset;return elevation<stump.height&&raisedSurfaceBlocked(stump,x,y+offset,radius,projectile?null:from,offset);}
        return footprintHit(prop, this.spriteLibrary[prop.kind], x, y + footOffset, radius, projectile ? null : from, footOffset);
      })
    );
  }
  projectileBlocked(x, y, radius = 1, impact = false, source = null) {
    if(this.trainTest)return trainWorldBlocked(this,x,y,radius,false,true,0,true,source?.pirateRide||source?.launchVehicle!=null?source:null);
    if(impact&&breakWindow(this,x,y,radius))return true;
    // Airborne shots cross water but still hit scenery, the board and map edges.
    return (
      (this.mapMode!=='boundless'&&x - radius < 0) ||
      (this.mapMode!=='boundless'&&x + radius >= WORLD) ||
      (this.mapMode!=='boundless'&&y + 14 - radius < overlookNorth(this)) ||
      (this.mapMode!=='boundless'&&y + 14 + radius >= WORLD) ||
      this.blocked(x, y, radius, false, true,false,this.house?0:14,0,true)
    );
  }
  moveActor(actor, dx, dy, flying = false) {
    const tether=this.players.includes(actor)?partyTetherLimits(this,actor):null;
    if(tether){dx=tetherCoordinate(tether,'x',actor.x+dx)-actor.x;dy=tetherCoordinate(tether,'y',actor.y+dy)-actor.y;}
    if(actor.tickTockCrocodile)return moveTickTock(this,actor,dx,dy);
    if(this.trainTest&&actor.pirateRide)return movePirateShipPlayer(this,actor,dx,dy);
    if(this.trainTest&&actor.trainRide)return moveTrainRider(this,actor,dx,dy);
    const collider=this.players.includes(actor)?controlledFollower(this,actor)||actor:actor;
    if(stationaryCreature(collider)){actor.moving=false;actor.slideX=actor.slideY=0;return 0;}
    flying ||= flies(collider);
    const groundedForTerrain=!flying&&!actor.trainRide&&!actor.trainDeck&&(!actor.broomMount||isAstralSteed(actor))&&!actor.wingHover&&!(actor.jumpHeight>0)&&!(actor.groundHeight>0);
    if(groundedForTerrain&&this.trainTest?.design.wildLands&&!onCourt(this.trainTest)){
      const slope=mountainMovementScale(this.trainTest.design,actor.x,actor.y,dx,dy);
      dx*=slope;dy*=slope;
    }
    if(groundedForTerrain&&this.generatedEnvironment==='ice'){const snow=1-snowAt(this,actor.x,actor.y)*.45;dx*=snow;dy*=snow;}
    if(groundedForTerrain&&webSlow(this,actor)){dx*=.45;dy*=.45;}
    if(groundedForTerrain&&this.trainTest?.design.activeRoom==='moonblossom-sanctum'){
      const factor=hiveCreepMovementScale(this,actor);dx*=factor;dy*=factor;
      if(!this.players.includes(actor)){
        const radius=actorRadius(collider),offset=collisionOffset(this,collider);
        const steer=steerAroundHiveCreep(this,actor,dx,dy,radius,(x,y)=>!this.blocked(x,y,radius,false,true,false,offset,0,false,actor));
        if(steer){const facing=(actor.faceX||0)*dx+(actor.faceY||0)*dy,length=Math.hypot(dx,dy);dx=steer.dx;dy=steer.dy;if(facing>length*.7&&length){actor.faceX=dx/length;actor.faceY=dy/length;}}
      }
    }
    if (actor.field === undefined && actor.slowUntil > this.time) {
      dx *= 0.45;
      dy *= 0.45;
    }
    const ground = actor.swimming&&(actor.underWildIce||actor.underBridge&&(actor.kind==='scooby_doo'||onCourt(this.trainTest)))?'water':waterAt(this, actor.x, actor.y + collisionOffset(this,collider));
    const canSwim=this.players.includes(actor)||actor.iceEnemyWater?.mode==='swim'||actor.heroFollower===true||!!reedShark(actor.kind)||['snake','anaconda','shore_goblin','bullywug','oathless_captain','river_otter','scooby_doo'].includes(actor.kind)||actor.villagerId==='april';
    const crossesWater=canSwim||actor.holidayReindeer||collider.kind==='dragon'&&(actor.jumpHeight||0)>=14;
    if(groundedForTerrain&&this.webs?.length&&!this.players.includes(actor)){
      const radius=actorRadius(collider),offset=collisionOffset(this,collider);
      const steer=steerAroundCreatureWeb(this,actor,dx,dy,radius,(x,y)=>!this.blocked(x,y,radius,false,crossesWater,false,offset,0,false,actor));
      if(steer){
        const facing=(actor.faceX||0)*dx+(actor.faceY||0)*dy,length=Math.hypot(dx,dy);
        dx=steer.dx;dy=steer.dy;
        // Preserve strafing/attack-facing while turning normal walking.
        if(facing>length*.7&&length){actor.faceX=dx/length;actor.faceY=dy/length;}
      }
    }
    const frosted=reindeerFrostAt(this.trainTest||this,actor.x,actor.y);
    if(canSwim&&groundedForTerrain&&ground==='water'&&!frosted){dx*=.58;dy*=.58;}
    if (groundedForTerrain && isQuicksand(ground)) {
      dx *= 0.32;
      dy *= 0.32;
    } else if (groundedForTerrain && isShallow(ground)&&!actor.holidayReindeer&&!frosted) {
      const factor=ground==='mud'?.85:actor.equipment?.feet==='castaway_boot'?1:.55;
      dx *= factor;
      dy *= factor;
    }
    if(groundedForTerrain&&!this.players.includes(actor))[dx,dy]=skirtEnemySand(this,actor,dx,dy);
    const oldX = actor.x,
      oldY = actor.y,
      steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    const north = overlookNorth(this);
    const bodies=contactCandidates(this,actor,dx,dy);
    const leader=actor.heroFollower&&actor.leader;
    const stepClear=(x,y)=>(this.players.includes(actor)||sandStepClear(this,actor,x,y))&&bodyStepClear(bodies,actor,x,y)&&(!leader||
      Math.hypot(x-leader.x,y-leader.y)>=Math.min(actor.leaderClearance,Math.hypot(actor.x-leader.x,actor.y-leader.y))-.0001);
    for (let i = 0; i < steps; i++) {
      const x = tetherCoordinate(tether,'x',this.mapMode==='boundless'?actor.x+dx/steps:clamp(actor.x + dx / steps, 24, WORLD - 24));
      // Trial coordinates overlap the overworld sanctuary. Inside the temple
      // the chamber walls, well, pillars and seals own collision.
      // Moonblossom and Shellreef own their local safety and obstacles.
      // Its room-local coordinates must not hit the unrelated overworld
      // sanctuary circle around WORLD/2.
      const hostile = this.mapMode==='boundless' && this.trainTest?.design.activeRoom!=='moonblossom-sanctum' && this.trainTest?.design.activeRoom!=='shellreef-hive' && this.trainTest?.design.activeRoom!==GUILD_ENDLESS_ROOM && !(actor.trialRole&&trialRoom(this.trainTest?.design.activeRoom)) &&
        this.enemies.includes(actor) && !['ally','neutral'].includes(actor.faction);
      const outsideSanctuary = (x - CENTER) ** 2 + (actor.y - CENTER) ** 2 >= BOUNDLESS_SAFE_RADIUS ** 2;
      // Test the clamped coordinate. Even a zero input can move an out-of-bounds
      // actor, but an identical coordinate cannot change the sliding result.
      if (x!==actor.x && stepClear(x,actor.y) && (!hostile||outsideSanctuary) && !(actor.vehicleId?vehicleColliderBlocked(this,actor,x,actor.y):this.blocked(x, actor.y, actorRadius(collider), flying,crossesWater,false,collisionOffset(this,collider),(actor.groundHeight||0)+(actor.jumpHeight||0),false,actor))) actor.x = x;
      const y = tetherCoordinate(tether,'y',this.mapMode==='boundless'?actor.y+dy/steps:clamp(actor.y + dy / steps, north + 24, WORLD - 24));
      const outsideSanctuaryY = (actor.x - CENTER) ** 2 + (y - CENTER) ** 2 >= BOUNDLESS_SAFE_RADIUS ** 2;
      if (y!==actor.y && stepClear(actor.x,y) && (!hostile||outsideSanctuaryY) && !(actor.vehicleId?vehicleColliderBlocked(this,actor,actor.x,y):this.blocked(actor.x, y, actorRadius(collider), flying,crossesWater,false,collisionOffset(this,collider),(actor.groundHeight||0)+(actor.jumpHeight||0),false,actor))) actor.y = y;
    }
    if(!flying&&groundedForTerrain&&Math.hypot(actor.x-oldX,actor.y-oldY)<Math.hypot(dx,dy)*.75)strikeSkillWard(this,actor,oldX+dx,oldY+dy,actorRadius(collider));
    const moved = Math.hypot(actor.x - oldX, actor.y - oldY);
    if(collider.kind==='scorpion_boss')trackScorpionTravel(this,collider,actor,oldX,oldY);

    actor.moving = moved > 0.01;
    if(['snake','anaconda','shore_goblin','bullywug','oathless_captain','river_otter'].includes(actor.kind)||actor.villagerId==='april')actor.swimming=waterAt(this,actor.x,actor.y)==='water';
    actor.step = (actor.step || 0) + moved * 0.13;
    if(actor.kind==='jumping_spider'&&moved>.01)trackBouncerTravel(actor,moved);
    if(moved>.01&&collider.kind==='water_elemental'&&groundedForTerrain)recordElementalMovement(this,collider,oldX,oldY,actor.x,actor.y);
    if(['slime','snail'].includes(collider.kind)&&groundedForTerrain&&moved>.01){
      const ooze=collider,spacing=collider.kind==='snail'?3:7,prior=(ooze.oozeTrailDistance||0)%spacing;
      const trail=ooze.oozeTrail??=[];
      for(let offset=spacing-prior;offset<=moved;offset+=spacing){
        const t=offset/moved;
        trail.push({x:oldX+(actor.x-oldX)*t,y:oldY+(actor.y-oldY)*t,time:this.time});
      }
      ooze.oozeTrailDistance=(prior+moved)%spacing;
      if(trail.length>24)trail.splice(0,trail.length-24);
    }
    if(actor.kind==='mud_golem'&&groundedForTerrain&&ground!=='water'&&!isShallow(ground))recordMudGolemTravel(this,actor,oldX,oldY,moved);
    if (this.players.includes(actor)) movementNoise(this, actor, moved);
    if(actor.kind==='anaconda'&&moved)updateAnacondaBody(this,actor);
    movedInCrowd(this,actor);
    return moved;
  }
  navigateEnemy(actor,target,dt){return navigateEnemy(this,actor,target,dt);}
  addPlayer(device, name, allowLocked = false) {
    if (
      (this.locked && !allowLocked) ||
      this.players.length >= 6 ||
      this.players.some((p) => p.device === device)
    )
      return null;
    const i = COLORS.findIndex(
        (color) => !this.players.some((p) => p.color === color),
      ),
      a = -Math.PI / 2 + (i * Math.PI) / 3;
    const p = {
      id: this.nextId++,
      device,
      name: name || ["Scout", "Ember", "Astral", "River", "Fern", "Echo"][i],
      color: COLORS[i],
      sprite: [
        "explorer-teal",
        "explorer-coral",
        "explorer-blue",
        "explorer-gold",
        "explorer-purple",
        "explorer-green",
      ][i],
      x: CENTER + Math.cos(a) * (TABLE.halfWidth+30),
      y: CENTER + Math.sin(a) * (TABLE.halfHeight+30),
      hp: 100,
      maxHp: 100,
      // Keep player jumps quick and grounded: roughly the same apex as the
      // original arc, with a much faster rise and fall.
      jumpImpulse: 230,
      jumpGravity: 1200,
      progress: 0,
      boardProgress: 0,
      rolls: 0,
      faceX: -Math.cos(a),
      faceY: -Math.sin(a),
      attack: 0,
      dodge: 0,
      dashTime: 0,
      dashRecovery: 0,
      dashRecoveryDuration: 0.18,
      dashGhosts: [],
      dashGhostTimer: 0,
      invuln: 0,
      trapCooldown: 0,
      traps: 3,
      revive: 0,
      step: 0,
      hit: 0,
    };
    initHero(p);
    initializeField(p);
    this.players.push(p);
    return p;
  }
  start() {
    if (!this.players.length) return false;
    this.templeBolts=[];
    this.templeLoot=[];
    for(const player of this.players){refreshVitals(player);player.hp=player.maxHp;}
    if(this.houseWorldsEnabled)resetHouseWorlds(this);
    this.eventTestBoard=null;
    // Restock only when a fresh expedition starts, not on reopening a shop or
    // restoring a snapshot. Already paid orders remain redeemable.
    for(const player of this.players)player.vendingStock=vendingStock();
    restockStarterChests(this);
    this.mystery=null;this.rollCooldown=0;
    if (this.generatedEnvironment !== this.environment || this.environment==='house'&&!this.house || this.environment==='forest'&&!this.forestLandscape) {
      const env =
        resolveEnvironment(this.environment,this.seed);
      Object.assign(this, generateWorld(this.seed, env));
      this.generatedEnvironment = env;
      delete this.boundlessGenerationVersion;
    }
    initializeBoundlessWorld(this,{fresh:!this.boundlessGenerationVersion});
    seedSupplyChests(this);
    this.phase = "play";
    initLivingEcosystem(this);
    spawnSurfaceEcology(this);
    seedRealmLife(this);
    if(this.generatedEnvironment==='graveyard'&&!this.graveyard.ravensSeeded){
      const perch=this.scenery.find(p=>p.kind==='leafless_tree'&&Math.hypot(p.x-800,p.y-800)>350);
      spawnRavenFlock(this,{count:3,x:perch?.x??470,y:perch?.rootY??430});this.graveyard.ravensSeeded=true;
    }
    this.turnOrder = [];
    this.repeatTurnPlayerId = null;
    this.message("The board is awake. Hit the table to roll.");
    return true;
  }
  get current() {
    if(this.trainTest)return this.players[0]||null;
    if(!this.roll)skipFinishedBoardTurns(this);
    if(!this.roll&&this.players.length&&this.players.every(p=>p.progress>=FINISH))return null;
    return this.roll
      ? this.players.find((p) => p.id === this.roll.playerId)
      : this.repeatTurnPlayerId != null
        ? this.players.find(p=>p.id===this.repeatTurnPlayerId)
      : this.locked
        ? this.players.find((p) => p.id === this.turnOrder?.[this.turn]) ||
          this.players[this.turn]
        : null;
  }
  message(text) {
    this.log.unshift(text);
    this.log = this.log.slice(0, 5);
  }
  hurt(p, amount, source, {charge = false,shieldChecked=false,reportBlock=false,unmitigated=false,damageOrigin} = {}) {
    if(boardDisplacementProtected(p)&&source&&!this.players.includes(source))return;
    if(inDiagonArena(this)&&arenaLeagueHurtPlayer(this,p,amount,source)!==null)return charge?'hit':undefined;
    if(!ashenPlayerDamageAllowed(this,p,source))return;
    if(expeditionRoom(this,p)==='felix-arcade')return; // Safe practice room, even when PvP is enabled.
    if(p.fate==='ghost'||source?.fate==='ghost')return;
    if(source&&!this.players.includes(source)&&trainOutsideCombatBlocked(this,source,p))return;
    if(hogwartsDuelTargetRule(this,source,p)===false)return;
    const realmDamage=twilightEnemyDamageFactor(this,p,source,damageOrigin);
    if(p.lupinWerewolf){
      if(p.hp<=0||p.invuln>0||source&&!clearShot(this,source,p))return;
      const damage=damageEnemy(p,amount*realmDamage,'physical',{g:this,p:source,secondary:true});
      if(damage>0){p.invuln=.45;return charge?'hit':undefined;}
      return;
    }
    if(inDiagonArena(this)&&this.players.includes(p)&&arenaPlayerSource(this,source)&&!arenaCanFight(this,source,p))return;
    if(p.holidayReindeer)return;
    if(this.players.includes(p)){
      const controlled=controlledFollower(this,p);
      if(controlled){
        if((this.villageFollowers||[]).includes(controlled))return this.hurt(controlled,amount,source,{damageOrigin});
        if(controlled.hp<=0||controlled.invuln>0||controlled.room||source&&!charmCanTarget(this,source,controlled))return;
        amount*=nightWildDamage(this,source);controlled.hp=Math.max(0,controlled.hp-Math.max(1,amount)*realmDamage);controlled.invuln=.65;controlled.hit=.2;
        this.effects.push({x:controlled.x,y:controlled.y-25,text:controlled.hp?"−"+Math.round(amount*realmDamage):"DOWN",color:"#ff9c86",life:.8});
        if(!controlled.hp)this.message(`${controlled.name||controlled.kind} fell. Control will return to ${p.name}.`);
        return charge?'hit':undefined;
      }
    }
    amount*=nightWildDamage(this,source);
    if((this.villageFollowers||[]).includes(p)){if(p.hp<=0||p.invuln>0||p.room||source&&!charmCanTarget(this,source,p))return;p.hp=Math.max(0,p.hp-Math.max(1,amount)*realmDamage);p.invuln=.65;p.hit=.2;this.effects.push({x:p.x,y:p.y-25,text:p.hp?"−"+Math.round(amount*realmDamage):"DOWN",color:"#ff9c86",life:.8});if(!p.hp)this.message("April fell protecting the party.");return;}
    if(source&&spawnProtected(source,this.time))return;
    if(source&&this.enemies.includes(source)&&(!enemyAirContactCanReach(source,p)||!clearShot(this,source,p)))return;
    if(amount>0&&breakFriendlyIce(this,source,p))return;
    if(source&&!charmCanTarget(this,source,p))return;
    if(p.pet&&p.ghost){if(p.hp>0&&!(p.invuln>0)){p.hp=Math.max(0,p.hp-Math.max(1,amount)*realmDamage);p.invuln=.5;p.hit=.2;if(p.crownSkeleton)syncCrownSkeletonDamage(this,p);if(!p.hp)this.message(p.crownSkeleton?'Your Royal Skeleton fell. The crown may raise another from a later kill.':'Your skeleton fell. Your next kill with the Necromancer set equipped will raise another.');}return;}
    if(source?.id&&this.enemies.includes(source))p.ritualAttackerId=source.id;
    if(p.hunterPet===true){hurtPet(this,p,amount*realmDamage);return;}
    if (p.hp <= 0 || p.invuln > 0 || p.room || p.invincible || source&&spawnProtected(source,this.time)) return;
    if(!(amount>0))return;
    const blocked = !shieldChecked && this.shieldBlocks(p, source, charge);
    if (blocked) {
      record(p, "damagePrevented", amount*realmDamage);
      if (source?.kind && source.state === "windup") {
        source.state = "recover";
        source.timer = 0.8;
      }
      return charge||reportBlock ? (blocked === 'caught' ? 'caught' : 'blocked') : undefined;
    }
    const guardBrace=!unmitigated&&p.guardWardTime>0?Math.max(0,Math.min(.5,stat(p,'guardBreakResist'))):0;
    amount*=championPower(arenaPlayerSource(this,source));
    if(p.guardWardTime>0)p.guardWardTime=0;
    if(guardBrace)amount*=1-guardBrace;
    petPvPEvent(this,p,source);
    record(p, "damageTaken", amount*realmDamage);
    if (!unmitigated&&
      this.players.some(
        (q) =>
          q !== p && q.hp > 0 && !q.room && q.blocking && distance(q, p) < 65,
      )
    ) {
      amount *= 0.75;
      record(p, "guardedHits");
    }
    if(!unmitigated){
      amount *= p.field?.boon === "guardian" ? 0.85 : 1;
      amount *= p.field?.curse ? 1.15 : 1;
      amount=mitigatedHit(amount,stat(p,'armor'),p.hardcore?'wild':this.difficulty);
    }
    if(source)amount*=1-(equippedShield(p)?.shieldReduction||0);
    // Double the ordinary resolved hit after flat armor/gear/difficulty.
    // Raw doubling before flat mitigation would exceed 2x with armor.
    amount*=realmDamage;
    if(amount>0&&['zombie','crawling_zombie'].includes(source?.kind)&&!source.guildEndless)applyZombieBite(p,p.hardcore?'wild':this.difficulty);
    const healthBefore=p.hp;
    p.hp=Math.max(0,p.hp-amount);
    const healthLost=healthBefore-p.hp;
    if(healthLost>0&&(damageDebug.player||damageDebug.enemy)){
      const side=source&&(this.players.includes(source)||source.hostile===false||source.friendly===true||source.playerOwned===true||source.controllerOwner!=null||source.allyOwner!=null)?'player':'enemy';
      if(damageDebug[side])traceContact(this,side,p,source?'Resolved damage contact':'Status / environmental contact');
    }
    if(p.hp===0)p.deathFall=deathDirection(p,source);
    if(p.hp===0&&guildEndlessKnockout(this,p))return charge?'hit':undefined;
    if(p.hp===0&&scoobyCaseKnockout(this,p))return charge?'hit':undefined;
    if(p.hp===0&&ashenKnockout(this,p))return charge?'hit':undefined;
    if(p.hp===0&&hogwartsDuelKnockout(this,p))return charge?'hit':undefined;
    if(p.hp===0&&inDiagonArena(this)&&arenaKnockout(this,p,source))return charge?'hit':undefined;
    if(resolveHardcoreDeath(this,p))return charge?'hit':undefined;
    let protection=0.75;
    if (p.hp === 0 && p.field?.skills?.second_wind && !p.secondWindUsed) {
      p.hp = 35;
      p.secondWindUsed = true;
      protection = 2;
      this.message(p.name + " found a second wind!");
    }
    p.invuln = protection;
    p.hit = 0.2;
    this.onSound("hurt");
    this.effects.push({
      x: p.x,
      y: p.y - 25,
      text:
        "−" +
        Math.round(healthLost*10)/10,
      color: "#ff9c86",
      life: 0.7,
    });
    if(p.hp===0)clearCharm(p);
    if (p.hp === 0)
      this.message(
        p.name + " is down!",
      );
    if(charge && healthLost > 0){
      if(source?.kind==='boar'&&p.hp>0&&this.players.includes(p)){
        const travel=source.speciesCombat||source.tactics||source;
        const dx=travel.dx??source.faceX??0,dy=travel.dy??source.faceY??0;
        const length=Math.hypot(dx,dy);
        if(length>0)this.moveActor(p,dx/length*18,dy/length*18);
      }
      return 'hit';
    }
  }
  attack(p, charge = 0) {
    if(p.fate==='ghost')return false;
    if(!hogwartsDuelAttackAllowed(this,p))return false;
    if(inDiagonArena(this)&&(!arenaFighter(this,p)||!arenaLeagueAttackAllowed(this,p)))return false;
    if(p.frozen>0)return false;
    if(this.worldTravel)return false;
    if(p.heldChickenId)return throwHeldChicken(this,p);
    if(throwPlayApple(this,p))return true;
    // Test-board hits consume the attack, including at the normal table's edge.
    if(canHitEventTestBoard(this,p))return hitEventTestBoard(this,p,EVENTS);
    if(this.openingBoard&&this.generatedEnvironment!=='lobby'&&Math.hypot(p.x-800,p.y-800)<100&&this.phase==='play'&&p.hp>0&&!p.ui&&!p.room){
      faceOpeningBoard(p);p.attack=p.attackDuration=.34;p.attackClip='punch';this.tableShake=.2;
      return this.hitTable(p);
    }
    if (!["play", "won"].includes(this.phase) || p.hp <= 0 || p.room || p.ui) return false;
    const follower=controlledFollower(this,p);
    // Controlled companions always use their own attack logic. The displaced
    // hero's equipment and position must not leak into damage, harvest, or FX.
    if(follower&&startFollowerAttack(this,p,follower,charge))return true;
    if(!isCharmed(p)&&p.equipment?.hand1==='shovel')return startDig(this,p);
    if(!isCharmed(p)&&(catchMarshFirefly(this,p)||catchGraveyardCritter(this,p)||catchCritter(this,p)))return true;
    if(inDeepWater(this,p)&&(!p.swimming||p.diveDepth>.12)&&!(p.jumpHeight>0)){p.charge=0;return false;}
    activateEnergyBlade(this,p);
    if(!isCharmed(p))startleGraveyardCats(this,p);
    const glaiveSlot=equippedGlaiveSlot(p);
    if(!glaiveSlot&&throwBoomerang(this,p))return true;
    if(p.attack>0||(swordLoadout(p)&&p.dashTime>0)){p.queuedAttack={charge,until:this.time+(swordLoadout(p)?Math.max(p.attack||0,p.dashTime||0)+.2:.35)};return false;}
    if(glaiveSlot){
      if(!glaiveInFlight(this,p))return throwBoomerang(this,p,{slot:glaiveSlot,charge});
      const otherSlot=glaiveSlot==='hand1'?'hand2':'hand1',other=ITEMS[p.equipment[otherSlot]];
      if(!other||other.glaive||!other.damage&&!other.magic&&!other.ranged&&!other.utility)return true;
      if(other.boomerang)return throwBoomerang(this,p,{slot:otherSlot});
    }
    delete p.swordStrike;delete p.swordFacing;delete p.swordDash;delete p.meleeFacing;clearSwordPolish(p);
    // Utility items do no melee damage; rifles have their own aimed shot and reload.
    if(tryEquipmentAttack(this,p,charge)){
      if(this.canHitBoard(p)){this.tableShake=.2;this.hitTable(p);}
      return true;
    }
    p.attack = p.attackDuration = 0.34;
    p.attackClip=null;
    if(!energyBladeAt(p))this.onSound(p.equipment?.hand1?.includes('bow')?'bow':p.equipment?.hand1?.includes('wand')?'magic':'attack',p);
    emitNoise(this, p, 'attack', 200);
    if (this.canHitBoard(p)) {
      this.tableShake = 0.2;
      this.hitTable(p);
    }
    const magicSlots = ["hand1", "hand2"].filter(
      (slot) => ITEMS[p.equipment[slot]]?.magic,
    );
    if (magicSlots.length) {
      const spellCombo=nextCombo(p,loadoutKind(p),this.time);
      p.attackClip=spellCombo.clip==='cast'?'cast':'cast';
      if(!isCharmed(p)&&magicSlots.some(slot=>isPatronusWand(p.equipment[slot]))&&nearbyLupin(this,p,126)&&summonPatronus(this,p))return true;
      let cast = false;
      for (const slot of magicSlots) cast = this.fireSpell(p, charge, slot, spellCombo.damage) || cast;
      if (cast || !magicSlots.some(slot => ITEMS[p.equipment[slot]]?.base === 'staff')) return true;
    }
    if (itemKind(p.equipment.hand1) === "bow") {
      this.fireArrow(p, charge);
      return true;
    }
    turnToMeleeMovement(p);
    const hands = [ITEMS[p.equipment.hand1], ITEMS[p.equipment.hand2]].filter(i=>i?.damage && (!i.magic || i.base === 'staff') && !i.ranged);
    const weapon = hands[0], off = hands[1];
    const combo=nextCombo(p,loadoutKind(p),this.time);
    p.attackClip=combo.clip;p.attack=p.attackDuration=combo.duration;p.attackArc=combo.arc;p.attackReach=combo.reach;
    if(energyBladeAt(p))this.onSound('energyBladeSwing',p);
    if (ITEMS[p.equipment.hand1]?.truthSword || ITEMS[p.equipment.hand2]?.truthSword) {
      p.attackClip = 'swipe_big'; p.attackReach = 2; p.attackArc = 120; p.attackDuration = p.attack = .5; p.spin = .5;
    }
    if(swordLoadout(p)){
      if(combo.duration===.34)p.attack=p.attackDuration=.30;
      else if(combo.duration===.55)p.attack=p.attackDuration=.46;
      // Quick-recovery sabers shorten the ordinary sword cycle, not the dash trajectory or charge.
      if(!p.swordDashRequested)p.attack=p.attackDuration=p.attackDuration*(1-Math.min(.12,Math.max(0,stat(p,'meleeRecovery'))));
      if(p.swordDashRequested){
        const n=Math.hypot(p.faceX,p.faceY)||1;p.faceX/=n;p.faceY/=n;
        p.attackClip='swipe_big';p.attack=p.attackDuration=.46;p.spin=0;
        const swordPreview=startSwordRelease(this,p,charge);
        p.swordDash={originX:p.x,originY:p.y,x:p.faceX,y:p.faceY,length:swordPreview.length,width:swordChargeWidth*growthScale(p),power:p.swordReleasePower,travelled:0,hits:new Set(),hand1:p.equipment.hand1,hand2:p.equipment.hand2};
      }
      p.swordStrike={charge,combo:{...combo},hand1:p.equipment.hand1,hand2:p.equipment.hand2};
      p.swordFacing={x:p.faceX,y:p.faceY};p.swordHitPause=0;
      return true;
    }
    lockMeleeFacing(p);
    return this.resolveMelee(p,charge,combo);
  }
  resolveMelee(p,charge,combo,{environmentOnly=false}={}){
    if(p.fate==='ghost')return false;
    const saberCut=energyBladeCanCut(p);
    if(environmentOnly&&(!saberCut||isCharmed(p)))return false;
    const hands=['hand1','hand2'].map(slot=>({slot,item:ITEMS[p.equipment[slot]]}))
      .filter(({item})=>item?.damage&&(!item.magic||item.base==='staff')&&!item.ranged);
    const weapon=hands[0]?.item,off=hands[1]?.item;
    const baseDamage = shrinkingScale(p) * combo.damage * (
      (weapon?.damage || 12 + stat(p, "punch")) + stat(p,'damageBonus') + (p.equipment.hand1==='reaper_scythe'?stat(p,'reaperDamage'):0) +
      (off && off.damage && !off.magic
        ? Math.round(off.damage * 0.5)
        : 0) +
      Math.round(charge * 16));
    const damage=baseDamage*giantDamageScale(p),environmentDamage=baseDamage*giantSceneryScale(p);
    const melee = meleeProfile(p);
    if(!environmentOnly&&!isCharmed(p)&&swordLoadout(p))frightenLootScavengers(this,p,melee.range);
    const puckHit=!environmentOnly&&!isCharmed(p)&&ITEMS[melee.weaponId]?.hockeyStick&&strikeHockeyPuck(this,p,{...melee,charge});
    const handItems=[p.equipment.hand1,p.equipment.hand2].filter(Boolean);
    if(!environmentOnly&&handItems.includes(EXCALIBUR)&&p.hp>0&&p.hp>=p.maxHp){
      const length=Math.hypot(p.faceX||0,p.faceY||0),x=length?p.faceX/length:0,y=length?p.faceY/length:1;
      this.spells.push({...charmShot(p),owner:p.id,x:p.x+x*26,y:p.y+y*26,vx:x*310,vy:y*310,
        size:12,age:0,life:.85,remaining:240,damage:Math.max(1,Math.round(damage*.66)),
        color:'#a3e9de',glow:.2,excaliburLight:true});
      this.onSound?.('magic',p);
    }
    const blade=handItems.some(id=>!ITEMS[id]?.hockeyStick&&['sword','dagger','scythe'].includes(itemKind(id))&&(!ITEMS[id]?.energyBlade||saberCut));
    const flame=handItems.some(id=>(ITEMS[id]?.fire||ITEMS[id]?.meleeBurn)&&(!ITEMS[id]?.energyBlade||saberCut));
    const energyContact=saberCut?target=>energyBladeContact(this,p,target):undefined;
    // A hilt cannot harvest; a different held melee weapon remains eligible.
    const canStrikeScenery=!energyBladeAt(p)||saberCut||hands.some(({item})=>!item.energyBlade);
    const sceneryStrike=canStrikeScenery&&(!p.swordDash||environmentOnly);
    const grassHit=sceneryStrike&&strikeTallGrass(this,p,melee.range,{blade,fire:flame,onContact:energyContact});
    if(grassHit)this.persist();
    const spin =
      !p.swordDash && charge > 0.6 &&
      [p.equipment.hand1, p.equipment.hand2].some(
        (id) => itemKind(id) === "sword",
      );
    const spinRange=96*growthScale(p);
    if(damageDebug.player&&!environmentOnly){
      if(p.swordDash)traceSwordDash(this,p);
      else traceSector(this,'player',p.x,p.y,spin?(96+heightReach(p.appearance))*growthScale(p):melee.range,p.faceX,p.faceY,spin?360:melee.arc,'Melee • body contact',p);
    }
    p.meleeSweep = spin;
    if (spin) p.spin = 0.38;
    const eggHit=canStrikeScenery&&!environmentOnly&&hitSilkfallEggsMelee(this,p,spin?{...melee,range:spinRange,arc:360}:melee);
    let stickHit=!!grassHit||!!puckHit||eggHit;
    if(!environmentOnly&&!isCharmed(p)&&canStrikeScenery&&hitFlyingLibraryBooksMelee(this,p,spin?{...melee,range:spinRange,arc:360}:melee,point=>!this.projectileBlocked(point.x,point.y,.5,false,p)&&clearShot(this,p,point,.5)))stickHit=true;
    // Surprises released by this strike join combat on the next strike.
    const meleeTargets=environmentOnly?[]:playerCombatTargets(this,p);
    if(sceneryStrike){
    const playHit=!isCharmed(p)&&hitPlayground(this,p,spin?spinRange:melee.range,spin);
    const toyHit=!isCharmed(p)&&hitToyTrain(this,p,spin?spinRange:melee.range);
    const structureWeapon=!isCharmed(p)&&(growthScale(p)>1.05||saberCut||handItems.some(id=>itemKind(id)==='sword'&&!ITEMS[id]?.energyBlade));
    const hedgeHit=!isCharmed(p)&&(blade||flame)&&damageOverlookMelee(this,p,environmentDamage,spin?spinRange:melee.range,spin,flame,saberCut);
    const structureHit=hedgeHit||!isCharmed(p)&&(damageSupplyChestMelee(this,p,environmentDamage,spin?spinRange:melee.range,spin)||structureWeapon&&damageStructureMelee(this,p,environmentDamage,spin?spinRange:melee.range,spin,saberCut));
    const propHit=structureWeapon&&hitLighthouseRailing(this,p,environmentDamage,spin?spinRange:melee.range,spin)||structureWeapon&&slashWildPlant(this,p,environmentDamage,spin?spinRange:melee.range)||structureWeapon&&harvestCemeteryIron(this,p,environmentDamage,spin?spinRange:melee.range)||(saberCut||!grassHit)&&!isCharmed(p)&&(hitHogsmeadeDoor(this,p,environmentDamage,melee.range)||harvestNocturneGravestone(this,p,environmentDamage,melee.range)||harvestNativeGravestone(this,p,environmentDamage,melee.range)||harvestGravestone(this,p,environmentDamage,melee.range)||harvest(this, p, environmentDamage, melee.range, s=>{applyTorchHit(this,p,s);onFlamingHarvest(this,p,s);energyContact?.(s);},{animate:!saberCut,clear:saberCut}));
    stickHit=stickHit||propHit||grassHit;
    if(!isCharmed(p)&&ringBell(this,p,(spin?spinRange:melee.range)+12,true,spin))stickHit=true;
    if(structureHit||toyHit||playHit){stickHit=true;this.persist();}
    if(hitNightEnemyVines(this,p,environmentDamage,melee.range))stickHit=true;
    if(cutHousePlantTendrils(this,p,spin?spinRange:melee.range,spin?360:melee.arc,environmentDamage)){stickHit=true;this.persist();}
    if(cutLivingVines(this,p,melee.range)){stickHit=true;this.persist();}
    if(!structureHit)for(const pane of this.house?.walls||[]){
      if(pane.kind!=='window'||pane.broken||pane.destructible===false)continue;
      const x=Math.max(pane.x,Math.min(p.x,pane.x+pane.w)),y=Math.max(pane.y,Math.min(p.y,pane.y+pane.h)),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
      if(d<melee.range&&(spin||(dx*p.faceX+dy*p.faceY)/Math.max(1,d)>.35)){stickHit=true;breakWindow(this,x,y,2);}
    }
    }
    for (const e of meleeTargets) {
      if(e.kind==='bee_hive'&&e.lavenderHiveKey&&(e.hiveLift||0)>Math.max(4,p.jumpHeight||0)+8)continue;
      if(p.swordDash?.hits.has(e))continue;
      let struckSection=null;
      const visible=point=>{
        const clear=!this.projectileBlocked(point.x,point.y,.5,false,p)&&clearShot(this,p,point,.5)&&(e.kind==='anaconda'||clearShot(this,e,point,.5));
        if(clear&&e.kind==='anaconda')struckSection=point;return clear;
      };
      const swept=p.swordDash?swordDashContact(p,e):null;
      const dx = e.x - p.x,
        dy = e.y - p.y,
        d = Math.hypot(dx, dy);
      if (
        e.hp > 0 && (p.swordDash ? swept&&visible(swept) : meleeCanHit(p,e,spin?{...melee,range:(96+heightReach(p.appearance))*growthScale(p),arc:360}:melee,visible))
      ) {
        if(p.swordDash)p.swordDash.hits.add(e);
        stickHit=true;
        if(this.players.includes(e)){this.hurt(e,damage,p);continue;}
        e.killedBy=p.id;e.ritualKill=[p.equipment.hand1,p.equipment.hand2].includes('ritual_dagger');
        e.aggro = true;
        const guard =
          e.kind === "skeleton_boss" && !e.speciesCombat &&
          e.state !== "recover" &&
          ((p.x - e.x) * (e.faceX || 0) + (p.y - e.y) * (e.faceY || 1)) /
            (d || 1) >
            0.3;
        const appliedDamage=Math.round(
          damage * (!e.combatRole&&!ENEMY_COMBAT_CATALOG[e.kind]&&e.state === "recover" ? 1.3 : 1) * (guard ? 0.35 : 1),
        );
        const livingDamage=e.practiceTarget?0:Math.min(e.hp,appliedDamage);
        const heavy = !!p.swordDash || p.attackClip === 'swipe_big' || charge >= .9;
        const chargedSlot=hands.find(({slot,item},index)=>(index===0||!item.magic)&&p.equipmentSockets?.[slot]?.includes('dark_essence'))?.slot;
        const cut=swordLoadout(p)||(!ITEMS[p.equipment.hand1]?.hockeyStick&&p.attackClip?.startsWith('scythe'));
        const dealtDamage=damageEnemy(e,appliedDamage,'physical',{g:this,p,heavy,melee:true,cut,glancing:guard,contact:struckSection,shot:chargedSlot?weaponHitContext(p,chargedSlot):undefined});
        if(e.arenaLeagueNpc)continue; // League contacts award no world loot, status, lifesteal or combo progression.
        if(dealtDamage>0&&p.equipment.hand1==='stormcaller_blade'){
          p.stormStrikes=((p.stormStrikes||0)+1)%5;
          if(!p.stormStrikes&&e.hp>0){
            const wet=this.weather?.type==='rain'||wildWeatherAt(this,p).rain>0;
            damageEnemy(e,wet?36:18,'magic',{g:this,p,secondary:true});
            this.effects.push({x:e.x,y:e.y-30,text:'STORMCALLER',color:'#a7ebff',life:1});
            this.onSound?.('magic',e);
          }
        }
        if(e.rainwright&&dealtDamage>0&&hands.some(({item})=>item===ITEMS.ritual_dagger))brakeRainwright(this,p,e);
        if(p.equipment.hand1==='reaper_scythe'&&livingDamage>0)p.hp=Math.min(p.maxHp||100,p.hp+livingDamage*stat(p,'reaperLifeSteal'));
        if(livingDamage>0&&(p.equipment.hand1==='alan_jungle_knife'||p.equipment.hand2==='alan_jungle_knife')&&stat(p,'jumanjiVines')>0&&(p.jumanjiVineCooldown||0)<=0){
          applyTimedStatus(e,'frozen',2);applyTimedStatus(e,'jumanjiVines',2,true);
          p.hp=Math.min(p.maxHp||100,p.hp+8);p.jumanjiVineCooldown=12;
          this.effects.push({x:e.x,y:e.y-25,text:'JUNGLE’S CALL',color:'#8fcf70',life:1.2});
        }
        for(const slot of ['hand1','hand2'])flamingMeleeHit(this,p,e,slot);
        if(dealtDamage>0&&energyContact)energyBladeContact(this,p,e,{body:true});
        applyTorchHit(this,p,e);
        e.flash = Math.max(e.flash || 0, 0.13);
        if(p.swordFacing){
          if(!swordChargedImpact(this,p,e,struckSection)){
          p.swordHitPause=Math.max(p.swordHitPause||0,.035);e.swordHitPause=Math.max(e.swordHitPause||0,.055);
          this.effects.push({swordImpact:true,x:struckSection?.x??e.x,y:(struckSection?.y??e.y)-16-(e.jumpHeight||0),angle:Math.atan2(p.faceY,p.faceX)+.7,life:.16});
          }
        }
        // Keep the duelist aligned with the promised footprint until the cut ends.
        const planted=(e.ventressMove&&e.ventressMove.style!=='pulse')||(e.linked&&e.ventressRecovery>0);
        if (!planted && charge > 0.6 && e.wildSlimeRole!=='boss' && !e.smokeMonsterRole && !e.combatRole && !e.speciesCombat && !e.eldritchAim && !e.constructAI && !e.fireAction) {
          e.state = "recover";
          e.timer = 0.7;
        }
        const launched = !planted && heavy && dealtDamage > 0 && !guard && !e.tacticalBlocked && launchMeleeTarget(this, p, e, charge);
        if (!planted && !launched && !e.practiceTarget && !e.tacticalBlocked && e.wildSlimeRole!=='boss' && e.state !== "charge" && !['carnivorous_flower','mimic_vine','poison_pod'].includes(e.kind)) {
          this.moveActor(
            e,
            p.faceX * (13 + charge * 50),
            p.faceY * (13 + charge * 50),
            ["bat", "wasp"].includes(e.kind),
          );
        }
        if (e.tacticalBlocked) this.effects.push({x:e.x,y:e.y-38,text:'BLOCK',color:'#b8dce6',life:.5});
      }
    }
    if(stickHit)for(const slot of ['hand1','hand2']){
      if(p.equipment[slot]!=='stick'||this.random()>=.05)continue;
      p.equipment[slot]=null;
      if(p.equipmentSockets)delete p.equipmentSockets[slot];
      (p.brokenStickSlots||=[]).push(slot);
      this.effects.push({x:p.x,y:p.y-30,text:'Stick broke!',color:'#e1bf85',life:1});
      this.uiRevision=(this.uiRevision||0)+1;
      this.persist();
    }
    return true;
  }
  raiseSkeleton(p) {
    if(hasSetSkill(p,'tame_pet'))return tamePet(this,p);
    if (!hasSetSkill(p, 'necromancer_pet')) {
      this.message('Equip the Necromancer dagger and wand to raise a skeleton.');
      return false;
    }
    if ((p.necromancerCooldown || 0) > 0) {
      this.message(`Raise Skeleton ready in ${Math.ceil(p.necromancerCooldown)}s.`);
      return false;
    }
    return summonNecromancerPet(this, p);
  }
  summonNecromancerMinions(e) {
    const casterKind = creatures[e.kind]?.aiKind || e.kind;
    if (casterKind !== 'necromancer' || e.summonedBy != null || e.hp <= 0) return false;
    const alive = this.enemies.filter(q => q.hp > 0 && q.summonedBy === e.id).length;
    if (alive >= 4 || (e.summonCooldown || 0) > 0) return false;
    const kinds = ['skeleton', 'skeleton_unarmed', 'skeleton_wizard', 'skeleton_caster'];
    const kind = kinds[Math.floor(this.random() * kinds.length)], cfg = creatures[kind];
    const angle = this.random() * Math.PI * 2, d = 42 + this.random() * 18;
    // A summon owns its own combat state. Copying the caster's active windup
    // lets every new skeleton inherit and finish the same summon in this tick.
    const minion = {...cfg.stats, kind, skin: kind, aiKind: kind, id: this.nextId++, group: e.group,
      summonedBy: e.id, room: e.room, x: e.x + Math.cos(angle) * d, y: e.y + Math.sin(angle) * d,
      hp: cfg.stats.hp, maxHp: cfg.stats.hp, state: 'hunt', timer: 1, cooldown: 1,
      attack: 0, flash: 0, step: 0, dx: 0, dy: 0,
      faceX: Math.cos(angle), faceY: Math.sin(angle), moving: false,
      equipment: {hand1: kind === 'skeleton_caster' ? 'staff' : kind === 'skeleton_wizard' ? 'wand' : kind === 'skeleton_unarmed' ? null : 'sword'},
      faction: 'enemy', summonFootprint: true};
    if (kind === 'skeleton_caster') minion.mana = minion.maxMana = 70;
    this.configureCreature(minion, false); this.enemies.push(minion);
    e.summonCooldown = 7.5; e.summonPulse = .8; this.onSound('magic', e); return true;
  }
  canHitBoard(p) {
    if(this.trainTest||isCharmed(p))return false;
    const dx =
      Math.max(
        CENTER - TABLE.halfWidth,
        Math.min(CENTER + TABLE.halfWidth, p.x),
      ) - p.x;
    const dy =
      Math.max(
        CENTER - TABLE.footOffset - TABLE.halfHeight,
        Math.min(CENTER - TABLE.footOffset + TABLE.halfHeight, p.y),
      ) - p.y;
    const d = Math.hypot(dx, dy);
    return (
      !p.room &&
      d <= TABLE.attackRadius &&
      (d < 1 ||
        (dx * p.faceX + dy * p.faceY) /
          (d * (Math.hypot(p.faceX, p.faceY) || 1)) >=
          Math.cos(Math.PI / 4))
    );
  }
  hitTable(p) {
    if(this.realm)return false;
    if(this.worldTravel)return false;
    if (!p) return false;
    if (this.phase === "won" && p.hp > 0) {
      this.onVictoryBoard?.(p);
      return true;
    }
    if (this.phase !== "play" || p.hp <= 0 || p.room) return false;
    const outOfTurn = this.roll ? this.roll.playerId !== p.id
        : this.repeatTurnPlayerId != null
        ? p.id !== this.repeatTurnPlayerId
        : this.locked
        ? p !== this.current
        : (this.turnOrder || []).includes(p.id);
    if (outOfTurn) {
      this.message("It's not your turn.");
      return false;
    }
    if (this.roll || (this.rollCooldown||0)>0) return false;
    if (p.progress >= FINISH) {
      this.message("Hold Interact at the table to call WILDBOUND!");
      return false;
    }
    if (!this.locked && !(this.turnOrder || []).includes(p.id)) (this.turnOrder ||= []).push(p.id);
    this.repeatTurnPlayerId = null;
    const dice = Array.from(
      { length: this.diceCount === 1 ? 1 : 2 },
      () => 1 + Math.floor(this.random() * 6),
    );
    const total = dice.reduce((a, b) => a + b, 0);
    this.roll = {
      dice,
      total,
      elapsed: 0,
      tossSeed: this.random(),
      playerId: p.id,
      resolved: false,
      startProgress: p.progress,
      targetProgress: Math.min(FINISH, p.progress + total),
      landingAt: 1.6 + Math.min(FINISH - p.progress, total) * 0.16,
    };
    if (this.enemies.some((e) => e.hp > 0)) {
      p.coins = (p.coins || 0) + 2;
      emitGameplayFx(this,'coin',p);
      record(p, "boldRolls");
    }
    this.onSound("roll");
    return true;
  }
  resolveRoll() {
    const r = this.roll;
    if (!r || r.resolved) return;
    r.resolved = true;
    const p = this.players.find((p) => p.id === r.playerId);
    p.progress = Math.min(FINISH, p.progress + r.total);
    p.boardProgress = p.progress;
    p.rolls++;
    alanRollResolved(this);

    if(p.progress>=FINISH){
      r.centerLanding=true;
      this.message(p.name+' reached the center. Hold E / Xbox Y / Switch X beside the board to call WILDBOUND!');
      return;
    }
    if(this.houseWorldsEnabled&&[5,8].includes(r.total)){
      prepareHouseWorldTravel(this,r.total);
      this.message(this.event.name+' · The board calls everyone through.');
    }else{
      const smokeIndex=canRollSmokeMonster(this,r)?EVENTS.findIndex(event=>event.kind===SMOKE_MONSTER_EVENT.kind):-1;
      if(smokeIndex<0||!this.spawnEvent(smokeIndex))this.spawnEvent();
    }
  }
  runEventActions(trigger) {
    const event = this.event;
    if (!event) return;
    if(event.type==='mystery'&&trigger==='cleared')return;
    for (const [index, action] of (event.chain || []).entries()) {
      const matches = trigger === "delay"
        ? (action.trigger || "start") === "delay" && this.event.chainRuntime >= (Number(action.delay) || 0)
        : (action.trigger || "start") === trigger;
      if (!matches || this.eventActionRun?.has(index)) continue;
      (this.eventActionRun ??= new Set()).add(index);
      if (action.action === "message" && action.message) this.message(action.message);
      if (action.action === "reward" && action.item && ITEMS[action.item] !== undefined)
        this.dropLoot(800, 800, action.item, Math.max(1, Number(action.qty) || 1), event.name + " reward", true);
    }
    if (trigger === "cleared") for (const reward of event.rewards || [])
      if (reward.item && ITEMS[reward.item] !== undefined)
        this.dropLoot(800, 800, reward.item, Math.max(1, Number(reward.qty) || 1), event.name + " reward", true);
  }
  spawnEvent(index,{test=false,force=false}={}) {
    this.eventOnBoard=false;
    if (index === undefined) {
      const available=(g,e)=>e.kind!==SMOKE_MONSTER_EVENT.kind&&(!g.localWorld?.pack.events||g.localWorld.pack.events.includes(EVENTS.indexOf(e)))&&eventAvailable(encounterContext(g),e)&&encounterLayoutAvailable(encounterContext(g),e)&&mixedPressureAllows(g,e);
      index=nextFeaturedEncounter(this,EVENTS,available)??selectEvent(this,EVENTS,available);
      if(index===null)return;
    }
    const encounterZone=encounterBiome(this);
    if(!EVENTS[index]||EVENTS[index].retired||!test&&!force&&!eventHasStartingAreas(this,EVENTS[index]))return false;
    if(EVENTS[index].kind==='flame_skull'&&!test&&timeOfDay(this)!=='night')return false;
    let smokeSite;
    if(EVENTS[index].kind===SMOKE_MONSTER_EVENT.kind){
      if(!test&&!force&&(this.trainTest||
        (this.localWorld?.pack.events&&!this.localWorld.pack.events.includes(index))))return false;
      smokeSite=smokeMonsterBoardSite(this);
      if(!smokeSite)return false;
    }
    if(EVENTS[index].biomeMixed&&!test&&!force&&EVENTS[index].environment!==encounterZone)return false;
    const mixedPlan=EVENTS[index].biomeMixed?planBiomeEncounter(this,EVENTS[index]):null;
    if(EVENTS[index].biomeMixed&&!mixedPlan)return false;
    if(mixedPlan){
      const staging=Object.create(this);staging.enemies=[...this.enemies];mixedPlan.positions=[];
      const approach=this.random()*Math.PI*2;
      for(const [i,member]of mixedPlan.members.entries()){
        const area=unitStartingArea(member.kind),aquatic=['deep_water','shallow_water'].includes(area);let spot=null;
        for(let retry=0;retry<8&&!spot;retry++){
          const candidate=biomeEncounterSpot(staging,mixedPlan,{...member,aquatic},i,approach+retry*Math.PI/4);
          const required=candidate&&(force?candidate:requiredSpawnSpot(staging,member.kind,candidate)||(test?candidate:null));
          if(!required||distance(this.players.find(p=>p.id===mixedPlan.anchorId),required)>650||this.players.some(p=>p.hp>0&&!p.room&&distance(p,required)<180)||staging.enemies.some(e=>e.hp>0&&distance(e,required)<28)||this.blocked(required.x,required.y,18,false,aquatic,false,0))continue;
          spot=required;
        }
        if(!spot)return false;
        mixedPlan.positions.push(spot);staging.enemies.push({...member,...spot,hp:1});
      }
    }
    if(!test&&!force&&encounterZone==='graveyard'&&!smokeSite&&!cemeteryEvent(EVENTS[index]))return false;
    if(!test&&!force&&EVENTS[index].environments&&!EVENTS[index].environments.includes(encounterZone))return false;
    const encounterSite = findEncounterSite(this, EVENTS[index], {preview:test||force});
    if(!encounterSite&&hasEncounterLayout(EVENTS[index].comboLayout))return false;
    this.event = migrateTreeEntEvent(migrateBeeEvent(EVENTS[index]));
    if(mixedPlan)this.event={...structuredClone(this.event),enemies:mixedPlan.members,count:mixedPlan.members.length,tip:mixedPlan.tip,encounterScale:{partySize:mixedPlan.partySize,early:mixedPlan.early,capacity:mixedPlan.capacity,existingPressure:mixedPlan.existingPressure,anchorId:mixedPlan.anchorId}};
    if(!this.event||!test&&!force&&(this.event.environment&&this.event.environment!==encounterZone))return false;
    if(!test)rememberEvent(this,this.event,index);
    this.encounteredEvents ??= Object.create(null);
    if(!test)this.encounteredEvents[this.event.name] = true;
    this.openingBoard = false;
    this.eventTime = this.eventDuration || 5;
    this.eventActionRun = new Set();
    this.event.chainRuntime = 0;
    this.runEventActions("start");
    if(this.event.type==='realm_expedition'){const started=startRealmEvent(this,this.event,{test,force});if(started)this.onSound(encounterCue(this.event));return started;}
    if(this.event.type==='old_well'){const spawned=spawnOldWell(this,null,{test:test||force});if(spawned){if(!test)beginTrial(this,this.event);this.onSound(encounterCue(this.event));}return !!spawned;}
    if(this.event.type==='villager_camp'){const spawned=spawnVillagerCamp(this);if(spawned)this.onSound(encounterCue(this.event));return !!spawned;}
    if(this.event.type==='bone_carver')return !!spawnBoneCarver(this);
    if(this.event.type==='santa')return !!spawnSanta(this,{force:!!this.eventTestBoard});
    if(this.event.type==='friendly_npc'){const spawned=spawnQuestNpc(this);if(spawned)this.onSound(encounterCue(this.event));return !!spawned;}
    if(this.event.type==='mausoleum'){const spawned=spawnMausoleumEvent(this,{test:test||force});if(spawned){if(!test)beginTrial(this,this.event);this.onSound(encounterCue(this.event));}return !!spawned;}
    if(['raven_flock','murder_of_crows'].includes(this.event.type)){
      const birds=spawnRavenFlock(this,{...this.event,murder:this.event.type==='murder_of_crows',x:800,y:1040});
      this.eventSpawnCount=birds.length;this.reveal=birds[0]?{x:birds[0].x,y:birds[0].y,life:3}:null;
      this.message(this.event.name+' — '+this.event.tip);this.onSound(encounterCue(this.event));return;
    }
    if(this.event.type==='mystery'){const spawned=startMystery(this,this.event,{test:test||force});if(spawned){if(!test)beginTrial(this,this.event);this.onSound(encounterCue(this.event));}return spawned;}
    if (startHazard(this, this.event)) {
      if(!test)beginTrial(this,this.event);
      this.message(this.event.name + " — " + this.event.tip);
      this.onSound(encounterCue(this.event));
      return;
    }
    if(smokeSite){
      const monster=spawnSmokeMonster(this,smokeSite,{source:'board'});
      if(!test)beginTrial(this,this.event,[monster]);
      this.eventSpawnCount=1;
      this.reveal={...smokeSite,life:4};
      this.message(this.event.name+' — '+this.event.tip);
      this.onSound(encounterCue(this.event));
      return true;
    }
    if (!this.objective || this.objective.done) {
      const kind = regionalObjective(this);
      this.objectiveCount = (this.objectiveCount || 0) + 1;
      const target = {
        defeat: 3,
        protect: 30,
        explore: 20,
        rescue: 3,
        ritual: 4,
        survive: 45,
      }[kind];
      const name = {
        defeat: "Clear three creatures",
        protect: "Protect the jade relic",
        explore: "Explore twenty tiles",
        rescue: "Rescue the lost explorer",
        ritual: "Disrupt the jungle ritual",
        survive: "Survive the rising danger",
      }[kind];
      let spot = { x: 800, y: 960 };
      for (let n = 0; n < 16; n++) {
        const x = 800 + Math.cos((n * Math.PI) / 8) * 190,
          y = 800 + Math.sin((n * Math.PI) / 8) * 190;
        if (!this.blocked(x, y, 20)) {
          spot = { x, y };
          break;
        }
      }
      this.objective = {
        kind,
        name,
        target,
        start: kind === "defeat" ? this.cleared : this.explored.size,
        progress: 0,
        health: 100,
        ...spot,
        done: false,
      };
    }
    const usingGroups = this.event.enemies?.length > 0;
    const encounterLayout = placeEncounterLayout(this, this.event, encounterSite);
    const groups = usingGroups ? this.event.enemies : [{
      kind: this.event.kind, count: this.event.count, hp: this.event.hp,
      speed: this.event.speed, damage: this.event.damage,
    }];
    this.eventSpawnCount = groups.reduce((sum, enemy) => sum + Math.max(0, Number(enemy.count) || 0), 0);
    const group = this.nextId++;
    let lanternAssigned = this.players.some((p) =>
      (p.inventory || []).some((i) => ["lantern","dreamember_lantern"].includes(i?.type)) ||
      Object.values(p.equipment || {}).some(i=>["lantern","dreamember_lantern"].includes(i)),
    );
    let first = null;
    let spawned = 0;
    for (const enemyGroup of groups) for (let member = 0; member < (enemyGroup.count || 0); member++) {
      const i = spawned++;
      const spawnedKind =
        (usingGroups ? enemyGroup.kind : null) || this.event.squad?.[i] ||
        (this.event.frostMinions
          ? i === 0 ? "skeleton_wizard" : "skeleton"
          : this.event.mixedSkeletons
          ? i % 2
            ? "archer"
            : "skeleton"
          : this.event.wizardEscort && i > 0
            ? "skeleton"
            : this.event.kind);
      if(beeEvent(this.event)&&['bee','wasp'].includes(spawnedKind)&&this.enemies.filter(e=>e.group===group&&['bee','wasp'].includes(e.kind)).length>=8)continue;
      const a = this.random() * Math.PI * 2,
        d = this.mapMode==='boundless'?660+this.random()*90:280 + this.random() * 95;
      const creatureConfig = creatures[spawnedKind];
      const unitStats=eventUnitStats(this.event,usingGroups?enemyGroup:null,spawnedKind,creatures);
      const e = {
        ...this.event,
        ...enemyGroup,
        ...(this.event.squadStats?.[spawnedKind] || {}),
        ...unitStats,
        kind: spawnedKind,
        id: this.nextId++,
        group,
        x: clamp(CENTER + Math.cos(a) * d, 70, WORLD - 70),
        y: clamp(CENTER + Math.sin(a) * d, 70, WORLD - 70),
        maxHp: unitStats.hp,
        spawnReadyAt: test||force?this.time:this.time+1+(mixedPlan?i*.16:0),
        state: "hunt",
        timer: 1 + this.random(),
        cooldown: 1,
        flash: 0,
        dx: 0,
        dy: 0,
        attackX: 0,
        attackY: 0,
        step: 0,
        frostBound: this.event.frostMinions && spawnedKind === "skeleton",
        frostMage: this.event.frostMinions && i === 0,
        moving: false,
        faceX: 0,
        faceY: 1,
        temperament: ["bold", "patient", "restless"][
          Math.floor(this.random() * 3)
        ],
        orbit: this.random() < 0.5 ? -1 : 1,
        tacticTime: 1.4 + this.random() * 1.8,
        skin: spawnedKind,
      };
      lanternAssigned=this.initializeEncounterEnemy(e,i,member,lanternAssigned,this.event);
      if(enemyGroup.manualOverride)Object.assign(e,unitStats,{maxHp:unitStats.hp});
      const realmOrigin=this.trainTest?this.players.find(p=>p.hp>0&&!p.room):this.mapMode==='boundless'&&REALMS.includes(this.generatedEnvironment)?this.players.find(p=>p.hp>0&&!p.room):null;
      const layoutPoint=mixedPlan?.positions[i]??encounterLayout?.spawns[i];
      const preferred=layoutPoint??(this.trainTest?this.trainEncounterSpot(realmOrigin,a):realmOrigin?realmSafeSpawn(this,{x:realmOrigin.x+Math.cos(a)*280,y:realmOrigin.y+Math.sin(a)*280}):spawnSpot(this,a,d, this.house && e.kind === "lion" && !this.houseLionSpawned));
      if(!preferred)continue;
      const spawn=realmOrigin?preferred:force?preferred:requiredSpawnSpot(this,e.kind,preferred)||(test?preferred:null);
      if(!spawn)continue;Object.assign(e,spawn);
      if(this.house && e.kind === "lion")this.houseLionSpawned = true;
      if(this.event.spiderNest&&first){e.x=first.x+24;e.y=first.y+24;if(this.blocked(e.x,e.y)||(this.house&&insideHouse(e.x,e.y)))Object.assign(e,{x:first.x,y:first.y});}
      e.speed *= 0.88 + this.random() * 0.24;
      e.tacticTime *=
        e.temperament === "bold" ? 0.65 : e.temperament === "patient" ? 1.5 : 1;
      for (let tries = 0; tries < 40 && !realmOrigin && unitStartingArea(e.kind)==='any' && this.blocked(e.x, e.y); tries++) {
        e.x = clamp(e.x + Math.cos(tries * 1.7) * 24, 70, WORLD - 70);
        e.y = clamp(e.y + Math.sin(tries * 1.7) * 24, 70, WORLD - 70);
      }
      if(unitStartingArea(e.kind)==='any'){const safe=realmSafeSpawn(this,e);if(!safe)continue;Object.assign(e,safe);}
      if(encounterLayout&&layoutPoint){
        const dx=encounterLayout.entry.x-e.x,dy=encounterLayout.entry.y-e.y,length=Math.hypot(dx,dy)||1;
        e.faceX=dx/length;e.faceY=dy/length;
      }
      if(e.kind==='anaconda'){
        for(let tries=0;tries<40&&this.blocked(e.x,e.y,16,false,false,false,0);tries++){
          e.x=clamp(e.x+Math.cos(tries*1.7)*24,70,WORLD-70);e.y=clamp(e.y+Math.sin(tries*1.7)*24,70,WORLD-70);
        }
        initializeAnaconda(e,this);
      }
      if(mixedPlan){const origin=this.players.find(p=>p.id===mixedPlan.anchorId);if(origin){const length=distance(e,origin)||1;e.faceX=(origin.x-e.x)/length;e.faceY=(origin.y-e.y)/length;}e.cooldown=.7+i*.18;}
      applyNortheastShoreSpecies(this,e);
      this.enemies.push(e);
      if(e.kind==='flame_skull')awakenSkull(this,e);
      if(this.event.graveRise){e.graveEmergence={elapsed:0,duration:GRAVE_EMERGENCE_SECONDS,origin:{x:e.x,y:e.y,groundY:e.y+14}};e.state='emerging';}
      first ??= e;
    }
    for(const e of this.enemies.filter(e=>e.group===group&&e.kind==="wolf"))wolfPack(this,e);
    if(!encounterLayout&&!mixedPlan)arrangeCrossfire(this,this.enemies.filter(e=>e.group===group));
    startNightEvent(this,this.event,this.enemies.filter(e=>e.group===group));
    if(first)(mixedPlan?initializeMixedCreaturePackEvent:initializeCreaturePackEvent)(this,this.event,this.enemies.filter(e=>e.group===group));
    for(const e of this.enemies)if(e.group===group&&e.kind==='carnivorous_flower'&&e.plantVariant===undefined)e.plantVariant=e.id%3===0?'orchid':'maw';
    if(this.event.spiderNest&&first)spiderNest(this,first,group);
    if(beeEvent(this.event))startBeeHive(this,group,this.enemies.filter(e=>e.group===group&&['bee','wasp'].includes(e.kind)));
    // Pack hooks can arrange linked groups after the ordinary per-actor spawn
    // checks above. Revalidate their final positions so a cave tentacle (or
    // another event member) cannot be offset into a void tile by that setup.
    if(this.mapMode==='boundless'&&REALMS.includes(this.generatedEnvironment)){
      const groupActors=this.enemies.filter(e=>e.group===group);
      for(const actor of groupActors){
        const safe=realmSafeSpawn(this,actor);
        if(safe)Object.assign(actor,safe);
        else this.enemies.splice(this.enemies.indexOf(actor),1);
      }
      this.eventSpawnCount=this.enemies.filter(e=>e.group===group).length;
      if(first&&!this.enemies.includes(first))first=this.enemies.find(e=>e.group===group)||null;
    }
    if (!first) return false;
    if(!test)beginTrial(this,this.event,this.enemies.filter(e=>e.group===group));
    this.reveal = { x: first.x, y: first.y, life: 4 };
    this.message(this.event.name + " — " + this.event.tip);
    this.onSound(encounterCue(this.event));
  }
  trap(p) {
    if (
      p.hp <= 0 ||
      p.traps <= 0 ||
      p.trapCooldown > 0 ||
      this.phase !== "play"
    )
      return false;
    p.traps--;
    p.trapCooldown = 0.6;
    this.traps.push({
      x: p.x + p.faceX * 34,
      y: p.y + p.faceY * 34,
      life: rules.trapDuration,
      owner: p.id,
      placedAt: this.time,
      variant: initializeField(p).trap,
      capture: p.field.boon === "trapper" ? 0.75 : 1,
    });
    record(p, "trapsPlaced");
    this.onSound("trap");
    return true;
  }
  trainEncounterSpot(origin,angle){
    if(!origin)return null;for(let i=0;i<48;i++){const a=angle+i*.41,r=220+(i%5)*35,x=origin.x+Math.cos(a)*r,y=origin.y+Math.sin(a)*r;if(!this.blocked(x,y,20))return {x,y};}return null;
  }
  tickPlayerCombatTimers(p,dt,input){
      tickChickenCarry(this,p,dt);
      tickSwordPolish(this,p,dt);
      if(p.swordDash&&(p.hp<=0||p.ui||p.room||p.consumeInput||p.stun||p.frozen||p.sleeping||p.swimming||p.dashTime||!p.swordStrike||p.swordDash.hand1!==p.equipment.hand1||p.swordDash.hand2!==p.equipment.hand2)){
        delete p.swordDash;delete p.swordStrike;delete p.swordFacing;p.charge=0;p.swordChargeAim=false;
      }
      if(p.hp>0&&p.deathFall)delete p.deathFall;
      p.deathTime=p.hp<=0?(p.deathTime||0)+dt:0;p.getUpTime=Math.max(0,(p.getUpTime||0)-dt);
      p.sleeping = Math.max(0, (p.sleeping || 0) - dt);
      p.interactAnimation=Math.max(0,(p.interactAnimation||0)-dt);p.reviveAnimation=Math.max(0,(p.reviveAnimation||0)-dt);
      p.pickupTime=Math.max(0,(p.pickupTime||0)-dt);p.foundUnique=Math.max(0,(p.foundUnique||0)-dt);
      p.gatherTime=Math.max(0,(p.gatherTime||0)-dt);if(!p.gatherTime)p.gatherAction=null;
      p.parry=Math.max(0,(p.parry||0)-dt);
      p.guardWardTime=Math.max(0,(p.guardWardTime||0)-dt);
      const swordPause=Math.min(dt,p.swordHitPause||0);p.swordHitPause=Math.max(0,(p.swordHitPause||0)-dt);
      p.attack = Math.max(0, p.attack - (dt-swordPause));
      if(p.digTarget)tickDig(this,p);
      if(!p.attack&&!p.swordStrike)delete p.swordFacing;
      if(p.swordStrike&&p.attack===0&&!p.swordDash){const strike=p.swordStrike;delete p.swordStrike;if(p.hp>0&&!p.room&&!p.ui&&!p.consumeInput&&!p.stun&&!p.frozen&&!p.sleeping&&!p.dashTime&&!(p.swimming&&p.diveDepth>.12)&&strike.hand1===p.equipment.hand1&&strike.hand2===p.equipment.hand2){if(p.swordFacing){p.faceX=p.swordFacing.x;p.faceY=p.swordFacing.y;}this.resolveMelee(p,strike.charge,strike.combo);}}
      if(p.attack===0&&!p.swordDash){delete p.meleeFacing;delete p.swordFacing;}
      if(p.queuedAttack&&p.attack===0&&!(swordLoadout(p)&&p.dashTime>0)){const queued=p.queuedAttack;delete p.queuedAttack;if(queued.until>=this.time&&!p.room&&!p.ui&&!p.consumeInput&&!p.stun&&!p.frozen&&!p.sleeping&&p.hp>0){updateAimFacing(p,input||{});this.attack(p,queued.charge);}}
      p.spin = Math.max(0, (p.spin || 0) - dt);
      p.stun = Math.max(0, (p.stun || 0) - dt);
      p.dodge = Math.max(0, (Number.isFinite(p.dodge)?p.dodge:0) - dt*(1+stat(p,'dashRechargeBonus')));
      const previousDashTime=p.dashTime||0;
      p.dashTime = Math.max(0, previousDashTime - dt);
      if(previousDashTime>0&&p.dashTime===0){p.dashRecovery=p.dashRecoveryDuration||.18;}
      else if(p.dashTime===0)p.dashRecovery=Math.max(0,(p.dashRecovery||0)-dt);
      p.dashGhosts=(p.dashGhosts||[]).map(ghost=>({...ghost,age:ghost.age+dt})).filter(ghost=>ghost.age<.16);
      p.invuln = Math.max(0, p.invuln - dt);
      p.trapCooldown = Math.max(0, p.trapCooldown - dt);
      p.hit = Math.max(0, p.hit - dt);
    return swordPause;
  }
  tickMeleeContact(p){
      const facing=lockedMeleeFacing(p);if(facing){p.faceX=facing.x;p.faceY=facing.y;}
      if(p.swordDash){tickSwordDash(this,p);return;}
      if(p.swordStrike){
        if(p.hp<=0||p.room||p.ui||p.stun>0||p.frozen>0||p.dashTime>0||p.swimming&&p.diveDepth>.12||p.swordStrike.hand1!==p.equipment.hand1||p.swordStrike.hand2!==p.equipment.hand2){delete p.swordStrike;delete p.swordFacing;}
        else if(1-p.attack/(p.attackDuration||.34)>=swordTiming(p.attackClip).contact){const strike=p.swordStrike;delete p.swordStrike;this.resolveMelee(p,strike.charge,strike.combo);}
      }
  }
  playerDashMotion(p,input,dt,mx,my,controlled=null){
      const len=Math.hypot(mx,my);
      if (!this.openingBoard && !stationaryCreature(controlled) && !p.bowAiming && !p.holdingPosition && swordCanDodge(p,swordLoadout(p)) && input.dodge && !p.dashHeld && p.dodge === 0) {
        if(swordLoadout(p)){
          p.attack=0;delete p.swordStrike;delete p.swordFacing;clearSwordPolish(p);
          if(p.comboId&&this.time<(p.comboUntil||0))p.comboUntil=Math.max(p.comboUntil,this.time+rules.dashDuration+1);
        }
        p.dodge = Math.max(.12,rules.dashCooldown * broomDashCooldownMultiplier(p)-broomDashCooldownReduction(p)) * (p.staminaBoost > 0 ? 0.5 : 1);
        p.dashTime = rules.dashDuration;
        p.dashRecovery=0;
        p.dashGhostTimer=0;
        p.dashAnimationDuration = rules.dashDuration;
        p.dashX = len > 0.1 ? mx / (Math.hypot(mx, my) || 1) : p.faceX;
        p.dashY = len > 0.1 ? my / (Math.hypot(mx, my) || 1) : p.faceY;
        p.invuln = Math.max(p.invuln || 0, 0.32);
        this.onSound("dashWhoosh",p);
      }
      p.dashHeld = !!input.dodge;
      p.rooted = Math.max(0, (p.rooted || 0) - dt);
      p.jumanjiVineCooldown=Math.max(0,(p.jumanjiVineCooldown||0)-dt);
      const dragonGait=controlled?.kind==='dragon'?((controlled.jumpHeight||0)>2?1.75:p.walking?.74:1.22):1;
      const normalSpeed=p.vehicleId?0:p.broomMount?broomFlightSpeed(p):(p.rooted>0?55:controlled?Math.max(34,controlled.speed||133)*dragonGait*(p.field?.boon==="scout"?1.12:1)*(1+stat(p,'speedBonus')):133*(p.field?.boon==="scout"?1.12:1)*(1+stat(p,'speedBonus')));
      const recoveryRatio=Math.max(0,Math.min(1,(p.dashRecovery||0)/(p.dashRecoveryDuration||.18)));
      const speed=p.dashTime>0?rules.dashSpeed:p.dashRecovery>0?normalSpeed+(rules.dashSpeed-normalSpeed)*recoveryRatio:normalSpeed*(p.walking&&!controlled?.72:1);
      if (p.dashTime > 0 || p.dashRecovery > 0) {
        mx = p.dashX;
        my = p.dashY;
      }
    return {x:mx,y:my,speed};
  }
  initializeEncounterEnemy(e,i,member,lanternAssigned,event={}){
      chooseArmoredArcherVariant(e,`${event.name||event.kind||'archer'}:${e.group??''}:${i}:${e.id}`);
      const spawnedKind=e.kind;
      if(spawnedKind==='slime'){
        e.slimeBiome=event.environment||this.generatedEnvironment||this.environment||'forest';
        e.slimeVariant=i%3;
      }
      if(spawnedKind==='beholder'||spawnedKind==='lesser_beholder')e.beholderPalette=beholderPaletteFor(event.paletteVariant||(spawnedKind==='beholder'?'classic':'swamp'));
      if(spawnedKind==='ghost'&&event.happinessDevourer){e.happinessDevourer=true;e.appearance={skin:'#26394e',shirt:'#3e5975',pants:'#17283e',shoes:'#111b2d',hair:'none',eyeColor:'#b8efff',build:'slim'};}
      if(spawnedKind==='banshee_queen')initializeBansheeQueen(e);
      if(['succubus','succubus_humanoid'].includes(spawnedKind))initializeSuccubus(e);
      if(spawnedKind==='imp')initializeImp(e);
      if(spawnedKind==='zombie')initializeZombie(e,member,this.random());
      if (spawnedKind === 'necromancer') {
        e.equipment = {head:'warlock_hood',neck:'warlock_sigil',shoulders:'warlock_mantle',chest:'warlock_robe',gloves:'warlock_gloves',pants:'warlock_trousers',feet:'warlock_boots',cape:'warlock_cape',hand1:'staff'}; e.maxMana = 120; e.mana = 120; e.summonCooldown = 2;
        e.summonKinds = ['skeleton','skeleton_unarmed','skeleton_wizard','skeleton_caster'];
      }
      if(spawnedKind==='grim_reaper')initializeReaper(e);
      if (spawnedKind === 'oathless_captain') initializeCaptain(e);
      if (spawnedKind === 'skeleton_caster') { e.equipment = {hand1:'staff'}; e.maxMana = 70; e.mana = 70; }
      if (spawnedKind === "skeleton" && !lanternAssigned) {
        e.lanternBearer = true;
        e.equipment = { hand1: "lantern" };
        lanternAssigned = true;
      }
      this.configureCreature(e, false);
      initializeTacticalEnemy(e);
      return lanternAssigned;
  }
  tickCombatActors(dt){
    tickHiveCreep(this,dt);
    tickSquirrelPopulation(this,dt);
    tickOverlookGhostPopulation(this);
    const tick=()=>withStructureCollisionQueries(this,()=>{
      if(this.trainTest)prepareSiege(this);
      return duringCrowd(this,this.enemies,spacingRadius,grid=>this.updateCombatActors(dt,grid));
    });
    return this.trainTest?.design&&this.enemies.length?withStationQueries(this.trainTest.design,tick):tick();
  }
  updateCombatActors(dt,grid){
    maintainEnemyGroupCombat(this);
    const lupin=lupinWolf(this);
    const targets = [...this.players,...hunterPets(this),...(this.ghosts||[]).filter(a=>a.pet),...(this.villageFollowers||[])].filter((p) => p.hp > 0 && !p.room && !boardDisplacementProtected(p));
    tickSkunkClouds(this, dt, damageEnemy);
    const launched = tickWeaponKnockback(this, dt, damageEnemy);
    // Knockback and species-specific teleports may bypass moveActor.
    if(grid)for(const a of this.enemies)if(grid.order.has(a))grid.move(a);
    for (const e of this.enemies) {
      try{
      // Restricted greenhouse specimens are peaceful until an actual
      // player attack provokes that individual; all other plants retain AI.
      if(e.hp>0&&e.hogwartsGreenhousePlant&&!e.hogwartsGreenhouseAngry&&e.faction!=='ally'){
        e.aggro=false;e.attack=0;e.moving=false;e.state='idle';e.flash=Math.max(0,(e.flash||0)-dt);continue;
      }
      if(e.kind==='moonblossom_stalker'){if(!launched?.has(e)||e.hp<=0)tickMoonblossomStalker(this,e,dt,targets);continue;}
      if(hiveBroodKind(e.kind)&&(!launched?.has(e)||e.hp<=0)&&tickHiveBrood(this,e,dt,targets))continue;
      if(e.castleGargoyle)continue; // The castle perimeter owns its flight and melee lifecycle.
      if(e.northernSquid||e.holidayTurkeyResident)continue;
      if(e.holidayReindeer){
        if(e.hp>0){
          tickFriendlyCreature(this,e,dt);
          recordReindeerFrost(this,e,waterAt);
        }
        continue;
      }
      if(e.kind==='skeleton_boss'&&tickHornedKingPhase(this,e,dt,speciesPhase))continue;
      if(e.kind==='squirrel'&&(e.hp<=0||e.faction==='ally'||e.allyOwner!=null||e.controlledBy!=null))clearSquirrelCanopy(this,e);
      if(tickArmoredCrabDefense(e,dt))continue;
      if(launched?.has(e))continue;
      if(e.kind==='squirrel'&&tickSquirrelTree(this,e,dt,targets.filter(p=>!trainOutsideCombatBlocked(this,e,p))))continue;
      if(tickEnemyQuicksand(this,e,dt))continue;
      if(tickEnemyIceWater(this,e,dt))continue;
      if((e.kind==='shore_goblin'||e.kind==='bullywug')&&tickMurlocFireEscape(this,e,dt,true))continue;
      if(e.cryptBoss||e.denSpider)continue;
      if(e.smokeMonsterRole){tickSmokeMonster(this,e,dt);continue;}
      if(e.swordHitPause>0){e.swordHitPause=Math.max(0,e.swordHitPause-dt);e.flash=Math.max(0,(e.flash||0)-dt);e.moving=false;continue;}
      if(e.practiceTarget)continue;
      if(e.runeboundCat){tickRuneboundCat(this,e,dt);continue;}
      if(e.lupinWerewolf){tickLupinWerewolf(this,e,dt,damageEnemy);continue;}
      if(tickEnemyFlinch(this,e,dt))continue;
      if(e.pirateRole){tickPirateFighter(this,e,dt);continue;}
      if(e.graveEmergence)continue;
      if(e.hp>0&&tickRaven(this,e,dt))continue;
      if(e.kind==='spider_egg'&&e.wildSpawnKey){tickSpider(this,e,dt);continue;}
      // Skunks flee local players and predators before enemy leash/tactics can take control.
      if(e.kind==='skunk'&&e.hp>0&&!e.frozen&&!e.stun&&tickCreaturePackActor(this,e,dt,targets.filter(p=>!trainOutsideCombatBlocked(this,e,p))))continue;
      const lupinTarget=lupinTargetForEnemy(lupin,e);
      const eligible=e.duellingClubMatch?targets.filter(p=>hogwartsDuelTargetRule(this,e,p)===true):e.borginReflection?borginReflectionTargets(this,targets,BORGIN_MIRROR_STORE):
        e.shackBoggart?shackBoggartTargets(targets):lupinTarget?[...targets,lupinTarget]:targets;
      let alive = wildBiomeTargets(this,e,eligible.filter(p=>enemyCanSeeTarget(e,p,this)&&(['succubus','succubus_humanoid'].includes(e.kind)||!isCharmed(p))));
      alive=olthoiHiveTargets(this,e,alive);
      alive=overlookGhostTargets(this,e,alive);
      observeEnemyAggro(this,e,alive,creatures[e.kind]?.stats?.detection);
      if(e.trialRole==='shadow'||e.trialRole==='spirit'||e.reedwatchFighter==='ventress'){if(e.hp>0&&e.faction!=='ally')tickVentress(this,e,alive,dt);continue;}
      if(e.wildSlimeRole){
        alive=wildSlimeTargets(this,alive,e);
        if(e.wildSlimeRole==='boss'){tickWildSlimeBoss(this,e,dt,alive);continue;}
        if(e.wildSlimeReadyAt>this.time){e.moving=false;continue;}
      }
      if(reedShark(e.kind)&&e.faction!=='ally'){tickReedShark(this,e,alive,dt);continue;}
      if(tickTikiBeachCombat(this,e,dt,alive))continue;
      if(tickHiveAlien(this,e,dt,alive))continue;
      if(e.wildSpawnKey&&tickWildSkirmish(this,e,dt,alive,damageEnemy))continue;
      if(tickFoxSquirrelChase(this,e,dt,alive,{surface:waterAt,radius:actorRadius,offset:collisionOffset}))continue;
      if(tickWildBiomeLeash(this,e,dt,alive))continue;
      if(tickMountainPursuit(this,e,dt,alive))continue;
      if(!e.nocturneBossRole&&(tickTacticalEnemy(this,e,dt,alive)||tickSpeciesCombat(this,e,dt,alive)))continue;
      if(e.biomeMixed&&e.spawnReadyAt>this.time){e.moving=false;continue;}
      if(e.hp>0&&!e.frozen&&!e.stun&&tickCreaturePackActor(this,e,dt,alive))continue;
      if(e.hp>0&&e.kind==='bee_hive'){tickBeeHive(this,e,dt);continue;}
      if(e.hp>0&&e.kind==='bee'&&e.faction!=='ally'&&creatures[e.kind]?.faction!=='ally'){tickBee(this,e,dt,alive);continue;}
      if(e.hp>0&&WILD_FAUNA_KINDS.includes(e.kind)&&e.faction!=='ally'&&creatures[e.kind]?.faction!=='ally'){tickJump(e,dt,this,0);if(!foragePlayApple(this,e,dt))tickWildFauna(this,e,dt,alive);continue;}
      if (!alive.length && e.kind!=='ghost' && e.kind!=='shore_goblin' && e.kind!=='bullywug' && e.kind!=='zombie' && e.kind!=='crawling_zombie' && e.kind!=='dreadmane_lion' && e.kind!=='oathless_captain' && e.kind!=='grim_reaper' && e.kind!=='dragon' && e.faction!=='ally' && creatures[e.kind]?.faction!=='ally') {
        if(e.kind==='banshee_queen'){cancelBansheeSkill(e);e.bansheeSafeTime=0;}forgetHiddenTarget(e);
        if(e.kind==='snake'){e.state='hunt';e.timer=0;e.dx=e.dy=0;}
        e.cooldown=Math.max(0,(e.cooldown||0)-dt);continue;
      }
      if(e.hp<=0)continue;
      if(e.kind==='flame_skull'&&e.hp>0&&e.faction!=='ally'){
        if(e.frozen>0){e.frozen=Math.max(0,e.frozen-dt);continue;}
        tickFlameSkull(this,e,alive,dt);continue;
      }
      if(e.faction==='ally'||creatures[e.kind]?.faction==='ally'){
        if(e.controlledBy){
          e.cooldown=Math.max(0,(e.cooldown||0)-dt);e.invuln=Math.max(0,(e.invuln||0)-dt);e.flash=Math.max(0,(e.flash||0)-dt);e.hit=Math.max(0,(e.hit||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);
          if(e.kind!=='dragon'&&!isClassicScout(e)&&!(e.kind==='succubus_humanoid'&&e.wingHover))tickJump(e,dt,this,collisionOffset(this,e));continue;
        }
        if(e.kind==='dragon')tickDragonFlight(this,e,false,dt);else tickJump(e,dt,this,collisionOffset(this,e));if(e.kind==='alan')tickAlan(this,e,dt);else tickFriendlyCreature(this,e,dt);if(e.kind==='anaconda')updateAnacondaBody(this,e);continue;
      }
      if(tickWildBatRoost(this,e,dt,alive))continue;
      if(e.kind!=='dragon')tickJump(e,dt,this,collisionOffset(this,e));else if(e.hp<=0)tickDragonFlight(this,e,false,dt);
      if (e.hp <= 0 || ((e.stampeding || e.kind === "rhino") && !e.aggro)) continue;
      if(e.kind !== 'panther' && creatures[e.kind]?.behaviors.jump&&e.state==='hunt'&&!e.jumpHeight&&!e.rooted&&!e.stun){
        const target=alive.reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
        if(target&&distance(e,target)>65&&distance(e,target)<180&&clearShot(this,e,target))startJump(e);
      }
      if(tickGorilla(this,e,dt,alive)||tickSpider(this,e,dt,alive))continue;
      const cfg = creatures[e.kind],
        beh = cfg?.behaviors || {};
      const aiKind = cfg?.aiKind || e.kind;
      if (cfg?.faction === "neutral") continue;
      if(!this.trainTest&&this.mapMode!=='boundless'){e.x = clamp(e.x, 24, WORLD - 24);e.y = clamp(e.y, overlookNorth(this) + 24, WORLD - 24);}
      e.flash = Math.max(0, e.flash - dt);
      e.summonPulse = Math.max(0, (e.summonPulse || 0) - dt);
      if (e.maxMana) e.mana = Math.min(e.maxMana, (e.mana ?? e.maxMana) + dt * (e.manaRegen ?? 5));
      e.frozen = Math.max(0, (e.frozen || 0) - dt);
      e.jumanjiVines=Math.max(0,(e.jumanjiVines||0)-dt);
      if (e.frozen > 0) {
        if(e.kind==='dragon'){cancelDragonAttack(e);tickDragonFlight(this,e,false,dt);}
        interruptShoreGoblin(e);interruptReaper(e);if((e.kind==='ghost'||e.kind==='restless_wraith'))interruptGhost(e);if(e.kind==='banshee_queen')cancelBansheeSkill(e);
        if(e.faunaCombat){e.faunaCombat.phase='recover';e.faunaCombat.timer=.7;e.attack=0;}
        e.moving = false; continue;
      }
      e.attack = Math.max(0, (e.attack || 0) - dt);
      e.healEffect = Math.max(0, (e.healEffect || 0) - dt);
      e.cooldown -= dt;
      e.tacticTime -= dt;
      e.moving = false;
      // These custom humanoid routes return before the legacy trap block.
      // Keep capture/interrupt timing on the same ground plane as their feet.
      if(['succubus','succubus_humanoid','imp','zombie','crawling_zombie','ghost','banshee_queen'].includes(e.kind)){
        e.rooted=Math.max(0,(e.rooted||0)-dt);
        if(e.humanoidTrapRecovery&&e.state==='recover'){
          e.timer-=dt;if(e.timer<=0){e.humanoidTrapRecovery=false;e.state='hunt';}continue;
        }
        const trap=e.state!=='snared'&&this.traps.find(t=>t.life>0&&distance(t,e)<30);
        if(trap?.variant==='slow')applyTimedStatus(e,'rooted',.5);
        else if(trap){
          e.humanoidTrapRecovery=triggerEnemyTrap(this,e,trap);
          e.succubusAttack=null;e.succubusWindup=0;e.succubusAim=null;e.succubusFlightHeight=0;
          if(e.kind==='banshee_queen')cancelBansheeSkill(e);if((e.kind==='ghost'||e.kind==='restless_wraith'))interruptGhost(e);e.impWindup=0;e.impAim=null;e.zombieWindup=0;e.zombieAim=null;e.zombieTarget=null;
          continue;
        }
      }
      if(['succubus','succubus_humanoid'].includes(e.kind)){tickSuccubus(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(e.kind==='imp'){tickImp(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(e.kind==='banshee_queen'){tickBansheeQueen(this,e,alive.reduce((a,b)=>!a||distance(e,b)<distance(e,a)?b:a,null),dt,cfg?.stats,beh);continue;}
      if(e.kind==='grim_reaper'){tickReaper(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(e.kind==='oathless_captain'){tickCaptain(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(['shore_goblin','bullywug'].includes(e.kind)){tickShoreGoblin(this,e,alive,dt,cfg?.stats);continue;}
      if(e.kind==='dreadmane_lion'){tickDreadmaneLion(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(e.kind==='zombie'||e.kind==='crawling_zombie'){tickZombie(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(unitStartingArea(e.kind)==='any'){const safe=realmSafeSpawn(this,e);if(!safe)continue;Object.assign(e,safe);}
      if((e.kind==='ghost'||e.kind==='restless_wraith')){if(!alive.length&&tickOverlookGhostIdle(this,e,dt))continue;if(e.happinessDevourer){e.coldPulse=(e.coldPulse||0)+dt;if(e.coldPulse>=.4){e.coldPulse=0;for(const target of alive)if(distance(e,target)<92)target.slowUntil=Math.max(target.slowUntil||0,this.time+.55);this.effects.push({x:e.x,y:e.y-14,particle:'cold-mist',color:'#9ddfff',life:.5});}}tickGhost(this,e,alive,dt,cfg?.stats,beh);continue;}
      if(e.kind==='anaconda'){tickAnaconda(this,e,alive,dt,cfg?.stats,cfg?.behaviors);continue;}
      if(e.kind === "wolf"){tickWolf(this,e,alive,dt);continue;}
      const nearest = chooseEnemyTarget(this,e,alive);
      if(e.kind==='dragon'){tickDragonNPC(this,e,nearest,dt,cfg?.stats,beh,alive);continue;}
      if(tickNightEnemy(this,e,nearest,dt))continue;
      let p = nearest;
      if (aiKind === "vine")
        p = this.baits.find((b) => distance(b, e) < 180) || p;
      if (!p) continue;
      if (aiKind === 'panther') { tickPanther(this,e,p,dt,cfg?.stats); continue; }

      if (cfg?.stats?.detection && distance(e, p) > (this.house?2200:cfg.stats.detection))
        continue;
      const rangeToTarget = distance(e, p) || 1;

      const aimX = (p.x - e.x) / rangeToTarget,
        aimY = (p.y - e.y) / rangeToTarget;
      if(e.nocturneBossRole){tickNocturneBossCaster(this,e,p,dt,rangeToTarget);continue;}
      // Only distant, uncommitted melee pursuit can reuse a visibility
      // hint. Attacks, special abilities and close targets always trace live.
      const meleeApproach=this.trainTest&&e.state==='hunt'&&rangeToTarget>Math.max(180,cfg?.stats?.attackRange||0)&&
        beh.melee&&!cfg?.edited&&!beh.ranged&&!beh.fireball&&!beh.flameBreath&&!beh.tailSwipe&&
        !beh.root&&!beh.banana&&!beh.poisonSpit&&!beh.dash&&!beh.steal;
      if (this.house && ((rangeToTarget>110&&["lion","white_lion","snow_leopard"].includes(e.kind))||
          !(meleeApproach?decision(this,e,'approachSight',rangeToTarget,
            ()=>({target:p,visible:clearShot(this,e,p)}),hint=>hint.target===p).visible:clearShot(this,e,p)))) {
        e.attack = 0;
        navigateEnemy(this,e,p,dt);
        continue;
      }
      if (beh.fireball) {
        e.fireballsAttack = Math.max(0, (e.fireballsAttack || 0) - dt);
        const previousX = e.x,
          previousY = e.y;
        e.moving = false;
        e.fireCooldown = (e.fireCooldown ?? 0.5) - dt;
        e.faceX = aimX;
        e.faceY = aimY;
        if (rangeToTarget < 360 && e.fireCooldown <= 0) {
          e.fireballsAttack = 0.45;
          this.fireballs.push({
            x: e.x,
            y: e.y,
            vx: aimX * 190,
            vy: aimY * 190,
            life: 3.1,
            trail: 0,
            damage: e.damage,
            enemyDamageScene:hostileDamageScene(this,e),
            burnDamage: cfg.stats.burnDamage,
            water: aiKind === "water_elemental",
            ice: aiKind === "water_elemental",
          });
          e.fireCooldown = cfg.stats.fireCooldown || 2.4;
        }
        if (rangeToTarget < 100)
          this.moveActor(e, -aimX * e.speed * dt, -aimY * e.speed * dt);
        else if (rangeToTarget > 190)
          this.moveActor(e, aimX * e.speed * dt, aimY * e.speed * dt);
        if (e.moving && beh.fireTrail && aiKind!=="water_elemental") {
          e.fireTrailTimer = (e.fireTrailTimer || 0) - dt;
          if (e.fireTrailTimer <= 0) {
            firePatch(this, previousX, previousY, 1.8, cfg.stats.burnDamage,true,e);
            e.fireTrailTimer = 0.38;
          }
          if (Math.random() < dt * 3)
            this.fireParticles.push({
              x: e.x + (Math.random() - 0.5) * 14,
              y: e.y - 10,
              life: 0.7,
              smoke: true,
            });
        }
        continue;
      }
      if (beh.flameBreath || beh.tailSwipe) {
        e.fireCooldown = (e.fireCooldown || 0) - dt;
        if(e.state==='recover'){e.timer=Math.max(0,(e.timer||0)-dt);e.moving=false;if(e.timer===0)e.state='hunt';continue;}
        if (e.fireAction) {
          e.fireActionTimer -= dt;
          if (e.fireActionTimer <= 0) {
            if (e.fireAction === "tail") {
              if(damageDebug.enemy)traceCone(this,'enemy',e.x,e.y,86,-e.faceX,-e.faceY,-.8,'Dragon tail • center test',e);
              for (const q of alive) {
                const d = distance(e, q) || 1;
                if (
                  d < 86 &&
                  ((q.x - e.x) * e.faceX + (q.y - e.y) * e.faceY) / d < 0.8
                )
                  this.hurt(q, e.damage, e);
              }
              this.effects.push({
                x: e.x + e.faceX * 36,
                y: e.y + e.faceY * 36,
                radius: 52,
                color: "#d88a49",
                life: 0.35,
              });
            } else {
              dragonBreath(this,e,alive,cfg);
            }
            e.fireAction = null;
            e.state = "recover";
            e.timer = 0.85;
            e.cooldown = cfg.stats.fireCooldown || 3.2;
          }
          continue;
        }
        e.faceX = aimX;
        e.faceY = aimY;
        if (e.fireCooldown <= 0 && rangeToTarget <= (cfg.stats.flameRange || 190) && requestEnemyGroupTurn(this,e,p)) {
          if (rangeToTarget < 90) {
            e.fireAction = "tail";
            e.fireActionTimer = 0.45;
            e.state = "tailSwipe";
          } else if (rangeToTarget <= (cfg.stats.flameRange || 190)) {
            e.fireAction = "breath";
            e.fireActionTimer = 0.8;
            e.state = "breath";
          }
        }
        if (rangeToTarget > 110)
          this.moveActor(e, aimX * e.speed * dt, aimY * e.speed * dt);
        continue;
      }
      if (aiKind === "golem") {
        e.rockTimer = (e.rockTimer || 0) - dt;
        if (e.boulderReady && rangeToTarget < 235 && requestEnemyGroupTurn(this,e,p,{flightSpeed:190})) {
          this.arrows.push({
            id: this.nextId++,
            x: e.x,
            y: e.y,
            z: 28,
            vx: (e.rockAim?.x??aimX) * 165,
            vy: (e.rockAim?.y??aimY) * 165,
            vz: 35,
            damage: e.damage,
            hostile: true,
            enemyDamageScene:hostileDamageScene(this,e),
            rock: true,
          });
          e.boulderReady = false;
          e.golemRockReleaseAt=this.time;
          e.attack = 0.45;
          e.state = "recover";
          e.timer = 0.9;
          e.cooldown = 2;
          continue;
        }
        if (
          !e.boulderReady &&
          rangeToTarget > 170 &&
          e.rockTimer <= 0 &&
          e.state !== "rocklift" && requestEnemyGroupTurn(this,e,p,{flightSpeed:190})
        ) {
          e.state = "rocklift";
          e.rockAim={x:aimX,y:aimY};e.timer = 0.8;
          e.rockTimer = 5.5;
          e.faceX = aimX;
          e.faceY = aimY;
          continue;
        }
        if (e.state === "rocklift") {
          if(e.timer>.4)e.rockAim={x:aimX,y:aimY};if(e.rockAim){e.faceX=e.rockAim.x;e.faceY=e.rockAim.y;}
          e.timer -= dt;
          if (e.timer <= 0) {
            e.state = "hunt";
            e.boulderReady = true;
          }
          continue;
        }
      }
      if (aiKind === 'necromancer' || aiKind === 'skeleton_caster') {
        if (aiKind === 'necromancer') {
          e.summonCooldown = Math.max(0, (e.summonCooldown || 0) - dt);
          if (e.summonCooldown <= 0 && this.summonNecromancerMinions(e)) continue;
        }
        e.healCooldown = (e.healCooldown ?? 2) - dt;
        const ally = this.enemies.filter(q => q !== e && q.hp > 0 && q.group === e.group && q.hp < q.maxHp)
          .sort((a,b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const manaCost = 12, targetDistance = ally ? distance(e, ally) : Infinity;
        if (ally && e.healCooldown <= 0 && (e.mana ?? 0) >= manaCost && targetDistance < 390) {
          ally.hp = Math.min(ally.maxHp, ally.hp + (aiKind === 'necromancer' ? 34 : 22));
          e.mana -= manaCost; e.healCooldown = aiKind === 'necromancer' ? 8 : 6; e.healEffect = .8;
          this.effects.push({x:ally.x,y:ally.y,radius:28,color:'#d77cff',life:.8,text:'+'});
          this.onSound('magic',e); continue;
        }
        const close = rangeToTarget < 72;
        if (close && e.cooldown <= 0) {
          if(damageDebug.enemy)traceCircle(this,'enemy',e.x,e.y,72,'Caster close attack',e);
          e.attack = .34; e.cooldown = 1.15; this.hurt(p, e.damage, e); continue;
        }
        if ((e.mana ?? 0) < manaCost && rangeToTarget > 72 && beh.hunt) this.moveActor(e, aimX * e.speed * dt, aimY * e.speed * dt);
        else if (rangeToTarget < 145) this.moveActor(e, -aimX * 38 * dt, -aimY * 38 * dt);
        else if (rangeToTarget > 300 && beh.hunt) this.moveActor(e, aimX * e.speed * dt, aimY * e.speed * dt);
        continue;
      }
      if (aiKind === "skeleton_wizard") {
        e.healCooldown = (e.healCooldown ?? 2) - dt;
        const ally = this.enemies
          .filter(
            (q) => q !== e && q.hp > 0 && q.group === e.group && q.hp < q.maxHp,
          )
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (ally && e.healCooldown <= 0) {
          ally.hp = Math.min(
            ally.maxHp,
            ally.hp + Math.max(18, ally.maxHp * 0.28),
          );
          e.healCooldown = 20;
          e.healEffect = 0.8;
          this.effects.push({
            x: ally.x,
            y: ally.y,
            radius: 25,
            color: "#ffe17c",
            life: 0.8,
            text: "+",
          });
        } else if (e.cooldown <= 0 && rangeToTarget < 420) {
          this.arrows.push(tagSkeletalWeaponProjectile({
            id: this.nextId++,
            x: e.x,
            y: e.y,
            z: 20,
            vx: aimX * 210,
            vy: aimY * 210,
            vz: 0,
            damage: Math.max(1, e.damage - 4),
            hostile: true,
            enemyDamageScene:hostileDamageScene(this,e),
            ice: true,
          },e,this.time,.62));
          e.cooldown = 2.8;
          e.attack = 0.4;
        }
        if (rangeToTarget < 150)
          this.moveActor(e, -aimX * 35 * dt, -aimY * 35 * dt);
        continue;
      }
      e.spitTime = Math.max(0, (e.spitTime || 0) - dt);
      if (beh.poisonSpit) {
        e.spitCooldown = (e.spitCooldown || 0) - dt;
        if (e.spitTime <= 0.2 && e.pendingSpit) {
          if (e.flash <= 0 && e.state !== "snared")
            this.poisonShots.push({ ...e.pendingSpit, x: e.x, y: e.y, enemyDamageScene:hostileDamageScene(this,e) });
          e.pendingSpit = null;
        }
        const range = distance(e, p);
        if (
          e.spitCooldown <= 0 &&
          range > 90 &&
          range < 350 &&
          !e.pendingSpit
        ) {
          const speed = cfg.stats.spitSpeed || 190;
          e.spitTime = 0.6;
          e.spitCooldown = cfg.stats.spitCooldown || 3.5;
          e.pendingSpit = {
            vx: ((p.x - e.x) / range) * speed,
            vy: ((p.y - e.y) / range) * speed,
            life: 2,
            damage: cfg.stats.poisonDamage || 2,
            duration: cfg.stats.poisonDuration || 4,
          };
        }
      }
      if (beh.banana) tickBananaAttack(this,e,p,dt,e.state!=='snared',cfg.stats);
      if((e.kind==='beholder'||e.kind==='lesser_beholder')&&beh.ranged){tickBeholder(this,e,p,dt,cfg.stats);continue;}
      if (beh.ranged) {
        enemyQuiver(e);
        if(e.state!=='snared'&&retrieveEnemyArrows(this,e,dt))continue;
        const d = distance(e, p) || 1;
        e.faceX = (p.x - e.x) / d;
        e.faceY = (p.y - e.y) / d;
        const canShoot = d <= (cfg?.stats.rangedRange || 360) && clearShot(this,e,p);
        if (!canShoot) {
          if (beh.hunt !== false) navigateEnemy(this,e,p,dt);
          continue;
        }
        if (e.state === 'snared') { e.timer -= dt; if(e.timer<=0)e.hp=0; continue; }
        if (e.cooldown <= 0 && e.arrowsLeft>0) {
          this.arrows.push({
            ammoType:'arrow',shaftLength:24,
            id: this.nextId++,
            x: e.x,
            y: e.y,
            z: 20,
            vx: e.faceX * 270,
            vy: e.faceY * 270,
            vz: enemyArrowFlightVz(p,d,270,45,rules.arrowGravity),
            damage: e.damage,
            hostile: true,
            enemyDamageScene:hostileDamageScene(this,e),
          });
          e.arrowsLeft--;
          e.cooldown = cfg?.stats.rangedCooldown || 2.3;
          e.attack = 0.34;
        }
        if (d < 130) this.moveActor(e, -e.faceX * 40 * dt, -e.faceY * 40 * dt);
        continue;
      }
      if (e.state === "recover") {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = "hunt";
          e.tacticTime = 1.2 + this.random() * 1.4;
        }
        continue;
      }
      if (e.state === "flee") {
        e.timer -= dt;
        const d = distance(e, p) || 1;
        this.moveActor(
          e,
          ((e.x - p.x) / d) * e.speed * dt,
          ((e.y - p.y) / d) * e.speed * dt,
        );
        if (e.timer <= 0) e.state = "hunt";
        continue;
      }
      if (e.state === "snared") {
        e.timer -= dt;
        if (e.timer <= 0) e.hp = 0;
        continue;
      }
      const trap = this.traps.find((t) => t.life > 0 && distance(t, e) < 30);
      if (trap && trap.variant === "slow") {
        applyTimedStatus(e,'rooted',.5);
        this.moveActor(e, (trap.x - e.x) * dt * 0.1, (trap.y - e.y) * dt * 0.1);
      }
      if (trap && trap.variant !== "slow") {
        triggerEnemyTrap(this,e,trap);
        continue;
      }
      if (e.state === "windup") {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.attack = 0.34;
          if (
            aiKind === "golem" ||
            aiKind === "vine" ||
            aiKind === "skeleton"
          ) {
            if(damageDebug.enemy){if(aiKind==='golem')traceCircle(this,'enemy',e.x,e.y,95,'Golem slam',e);else traceCone(this,'enemy',e.x,e.y,aiKind==='skeleton'?65:120,e.dx,e.dy,.65,'Enemy melee • center test',e);}
            for (const q of alive)
              if (
                distance(e, q) <
                  (aiKind === "golem"
                    ? 95
                    : aiKind === "skeleton"
                      ? 65
                      : 120) &&
                (aiKind === "golem" ||
                  ((q.x - e.x) * e.dx + (q.y - e.y) * e.dy) /
                    (distance(e, q) || 1) >
                    0.65)
              ) {
                const before = q.hp;
                this.hurt(q, e.damage, e);
                if (aiKind === "golem" && q.hp < before && q.hp > 0) {
                  applyTimedStatus(q,'stun',cfg?.stats.stunDuration??1.5,true);
                  q.stunMax = q.stun;
                  const d = distance(e, q) || 1;
                  this.moveActor(
                    q,
                    ((q.x - e.x) / d) * (cfg?.stats.knockback ?? 85),
                    ((q.y - e.y) / d) * (cfg?.stats.knockback ?? 85),
                  );
                }
                if (beh.root && !stat(q, "rootResist")) applyTimedStatus(q,'rooted',1.5,true);
              }
            if (aiKind === "vine")
              this.baits = this.baits.filter((b) => distance(e, b) > 130);
            e.state = "recover";
            e.timer = cfg?.edited
              ? cfg.stats.recovery
              : aiKind === "skeleton"
                ? 1.3
                : 0.8;
            e.cooldown = 2;
            this.effects.push({
              x: e.x,
              y: e.y,
              radius: aiKind === "golem" ? 95 : 120,
              color: "#f0bd74",
              life: 0.35,
            });
          } else {
            e.state = "charge";
            e.chargeHits=[];e.chargeContact=false;e.chargeTargetId=e.groupTurn?.targetId??p.id;
            if(beh.jump)startJump(e);
            e.timer = cfg?.stats
              ? cfg.stats.dashDistance / Math.max(1, cfg.stats.dashSpeed)
              : 0.48;
          }
        }
        continue;
      }
      if (e.state === "charge") {
        if(beh.jump&&!e.jumpHeight)startJump(e);
        e.timer -= dt;
        const travel = this.moveActor(
          e,
          e.dx * (cfg?.stats.dashSpeed || 340) * dt,
          e.dy * (cfg?.stats.dashSpeed || 340) * dt,
          ["bat", "wasp"].includes(aiKind),
        );
        if (travel < dt * 80 && !(beh.jump&&e.jumpHeight>0&&e.jumpVelocity>0)) e.timer = 0;
        let blocker;
        e.chargeHits??=[];
        if(damageDebug.enemy)traceCircle(this,'enemy',e.x,e.y,30,'Charge • body center (shield +8)',e,'sample');
        for (const q of alive) if (distance(e, q) < chargeContactRadius(e,q,30) && !e.chargeHits.includes(q.id)) {
          e.chargeHits.push(q.id);
          if(damageDebug.enemy)traceCircle(this,'enemy',e.x,e.y,chargeContactRadius(e,q,30),'Charge • resolved contact radius',e,'sample');
          const before = q.hp;
          const impact=this.hurt(q,e.damage,e,{charge:true});
          if(impact==='caught'){blocker=q;break;}
          if(impact==='hit'||impact==='blocked')e.chargeContact=true;
          if (aiKind === "tsetse" && q.hp < before && q.hp > 0 && !(q.sleeping > 0)) applyTimedStatus(q,'sleeping',3,true);
        }
        if (e.timer <= 0 || blocker) {
          e.state = "recover";
          const recovery = cfg?.edited
            ? cfg.stats.recovery
            : aiKind === "crocodile"
              ? 1.3
              : 0.65;
          const opening=blocker?'caught':!e.chargeContact?'missed':null;
          e.timer=chargeRecoveryTime(opening,recovery);
          if(opening)openChargeCounter(this,e,blocker||alive.find(q=>q.id===e.chargeTargetId)||p,opening);
          delete e.chargeHits;delete e.chargeContact;delete e.chargeTargetId;
          e.cooldown = cfg?.stats.dashCooldown || 1.8;
        }
        continue;
      }
      const d = distance(e, p),
        dx = (p.x - e.x) / (d || 1),
        dy = (p.y - e.y) / (d || 1);
      e.faceX = dx;
      e.faceY = dy;
      const special = [
        "lion",
        "crocodile",
        "boar",
        "panther",
        "golem",
        "vine",
        "snake",
        "bat",
        "wasp",
        "tsetse",
        "skeleton",
      ].includes(aiKind);
      if (
        special &&
        (beh.dash ||
          (["vine", "golem", "skeleton"].includes(aiKind) && beh.melee)) &&
        d <
          (cfg?.edited
            ? cfg.stats.attackRange
            : aiKind === "vine"
              ? 120
              : aiKind === "skeleton"
                ? 65
                : aiKind === "golem"
                  ? 95
                  : 155) &&
        e.cooldown <= 0 &&
        (!["lion", "panther", "bat", "wasp"].includes(aiKind) ||
          e.tacticTime <= 0) && requestEnemyGroupTurn(this,e,p,{rush:true})
      ) {
        e.state = "windup";
        e.timer = cfg?.edited
          ? cfg.stats.windup
          : aiKind === "golem"
            ? 0.9
            : aiKind === "snake"
              ? 0.85
              : 0.65;
        e.dx = dx;
        e.dy = dy;
        continue;
      }
      if (d > 23 && beh.hunt) {
        let vx = dx,
          vy = dy;
        if (beh.circle && d < 220 && e.tacticTime > 0) {
          const radial = d < 100 ? -0.65 : d > 155 ? 0.5 : 0;
          vx = dx * radial - dy * e.orbit;
          vy = dy * radial + dx * e.orbit;
        }
        if (aiKind === "snake") {
          const sway = Math.sin(this.time * 4 + e.id) * 0.7;
          vx += -dy * sway;
          vy += dx * sway;
        }
        if (crossesTable(e, p)) {
          e.detourX ??=
            CENTER +
            (Math.sign(e.x - CENTER) || e.orbit) * (TABLE.halfWidth + 22);
          if (Math.abs(e.x - e.detourX) > 4) {
            vx = Math.sign(e.detourX - e.x);
            vy = 0;
          } else {
            vx = 0;
            vy = Math.sign(p.y - e.y);
          }
        } else e.detourX = null;
        const norm = Math.hypot(vx, vy) || 1;
        vx /= norm;
        vy /= norm;
        const travel = this.moveActor(
          e,
          vx * e.speed * dt,
          vy * e.speed * dt,
          ["bat", "wasp"].includes(aiKind),
        );
        if (travel < e.speed * dt * 0.25 && e.speed > 0) {
          if (
            Math.abs(e.x - CENTER) < TABLE.halfWidth + 12 &&
            Math.abs(e.y - CENTER) < TABLE.halfHeight + 30
          )
            this.moveActor(
              e,
              (Math.sign(p.x - CENTER) || e.orbit) * e.speed * dt,
              0,
            );
          else
            this.moveActor(
              e,
              -dy * e.orbit * e.speed * dt,
              dx * e.orbit * e.speed * dt,
              ["bat", "wasp"].includes(aiKind),
            );
        }
      }
      if (d < 29 && e.cooldown <= 0 && requestEnemyGroupTurn(this,e,p)) {
        if (beh.melee && !["skeleton", "vine"].includes(aiKind)) {
          if(damageDebug.enemy)traceCircle(this,'enemy',e.x,e.y,29,'Enemy close attack',e);
          this.hurt(p, e.damage, e);
          if(aiKind==='beetle')e.attack=.25;
        }
        e.cooldown = 1;
        if (beh.steal && p.traps > 0) {
          p.traps--;
          e.state = "flee";
          e.timer = 2.5;
          this.effects.push({
            x: e.x,
            y: e.y - 25,
            text: "STOLEN!",
            color: "#efc471",
            life: 1,
          });
        }
      }
      }finally{
        if(grid?.order.has(e))grid.move(e);
      }
    }
    separateActorBodies(this,dt);
    for (const e of this.enemies.filter((e) => e.hp <= 0 && !e.defeated)) {
      if(settleGuildEnemyDeath(this,e))continue;
      if(e.trialRole||e.duellingClubMatch||e.scoobyCaseBoss){e.defeated=true;continue;}
      if(e.smokeMonsterRole||e.runeboundCat)voidMoonveilKill(this,e);
      if(settleSmokeMonsterDefeat(this,e))continue;
      if(settleRuneboundCatDeath(this,e))continue;
      if(settlePirateDefeat(this,e))continue;
      if(settleLupinDefeat(this,e))continue;
      if(settleBorginReflection(this,e))continue;
      noteLocalAnimalRemoved(this,e);
      if(finishShackBoggart(this,e))continue;
      recordNpcQuestKill(this,e);
      e.defeated = true;
      e.deathTimer = 0;
      e.wasSnared = e.state === "snared";
      noteMoonblossomQueenDefeat(this,e);spawnHiveAcid(this,e);
      // Death is a real actor state. Rendering owns the collapse/fade window;
      // combat and AI already ignore defeated actors.
      if (!e.wasSnared) {
        e.state = "death";
        e.animationAction = "death";
      }
      if(e.faction==='ally'||creatures[e.kind]?.faction==='ally'){
        this.message(`${e.kind} companion fell.`);
        dropRavenLoot(this,e); // Carried property survives friendship and death.
        continue; // Losing a friendly creature is not an enemy kill or loot reward.
      }
      // Keep the cleanup on the ordinary corpse path. Scripted deaths own their presentation.
      if(!e.wasSnared&&!e.boss&&!e.cryptBoss&&!e.nocturneBossRole&&!e.darkWizardId&&!e.tickTockCrocodile&&
        !['skeleton','skeleton_unarmed','skeleton_boss','anaconda','bee_hive'].includes(e.kind))e.corpseCleanup=true;
      if(e.kind!=='bee_hive'){summonGhost(this,e);summonNecromancerOnKill(this,e);}
      this.killedCreatures ??= Object.create(null);
      this.killedCreatures[e.kind] = (this.killedCreatures[e.kind] || 0) + 1;
      const sandLootFirst=this.loot.length;this.enemyLoot(e);rescueSandLoot(this,e,sandLootFirst);
      defeatTrialMember(this,e);
      this.cleared++;
      this.onSound(e.nocturneBossRole?'magic':creatureCue(e.kind,'death'),e);
      if(!e.nocturneBossRole)this.effects.push({
        x: e.x,
        y: e.y,
        text: e.sandLost?'SUNK':e.drownedByIce?'DROWNED':e.kind==='flame_skull'?(e.skullName||'The flame skull'):e.state === "snared" ? "TRAPPED!" : "CLEARED",
        color: "#b9e6a1",
        life: e.kind==='flame_skull'?3:1,
      });
      if (this.random() < (e.kind === "panther" ? 0.1 : 0.05))
        this.dropLoot(e.x,e.y,"fruit",1,"Sweet fruit",true);
      if (e.kind === "panther")
        for (const p of this.players.filter(p=>p.hp>0&&!p.room)) p.hp = Math.min(p.maxHp||100, p.hp + 25);
    }
    for (const e of this.enemies) if (e.hp <= 0) e.deathTimer = (e.deathTimer || 0) + dt;
    this.enemies = this.enemies.filter((e) =>
      !e.lupinDisappeared&&!e.stalkerEscaped&&(e.hp > 0 || (e.wasSnared ? e.state === "snared" && false : (e.deathTimer || 0) < 3.5)),
    );
    tickCharmStatuses(this,0); // Owner death/friendship breaks the spell this frame.
  }
  update(dt, inputs = {}) {
    // Board reading owns the simulation boundary, not only the roller.
    // No fates, trains, ecology, combat, pocket tools or tether can advance
    // while the mandatory result is up; the presentation has its own clock.
    if(boardReadingActive(this)){
      if(this.trainTest)tickHomesteadBoardRead(this,dt,inputs);
      else tickBoardSequence(this,Math.max(0,Math.min(dt,.05)),inputs);
      rememberBoardReaderInput(this,inputs);
      return;
    }
    inputs=releaseBoardReaderInput(this,inputs);
    const statusFrame=captureTimedStatusFrame(this);
    tickPartyTravel(this);
    try{return withPartyTether(this,()=>this.updateUntethered(dt,inputs));}
    finally{finishTimedStatusFrame(this,statusFrame,dt,clearCharm);}
  }
  updateUntethered(dt, inputs = {}) {
    tickPocketClocks(this);
    for(const p of this.players)if(p.npcQuests?.brinebell?.happyUntil||p.fiddleHappy)p.fiddleHappy=fiddleHappy(this,p);
    inputs=tickCharacterFates(this,Math.max(0,Math.min(dt,.05)),inputs);
    if(tickCampSleep(this,dt,inputs))return;
    if(this.combatHitstop>0&&['play','won'].includes(this.phase)){
      const frozen=Math.min(Math.max(0,dt),this.combatHitstop);
      this.combatHitstop-=frozen;dt-=frozen;
      if(dt<=0)return;
    }
    if(['play','won'].includes(this.phase)&&!this.paused&&!this.trainTest?.preparing&&!this.worldTravel)tickGardenManaWards(this,Math.max(0,Math.min(dt,.05)));
    if(!this.paused&&!this.trainTest?.preparing&&!this.worldTravel)tickPlayerSkills(this);
    deliverStudentParcels(this);
    if(!this.trainTest&&!this.tvWorld&&!this.remoteAuthoritative)deliverTvRecovery(this);
    if(!this.trainTest&&['play','won'].includes(this.phase))tickChocolateFrogs(this,dt);
    tickEventTestBoardPresentation(this,dt);
    if(tickTrainTest(this,dt,inputs)){tickPatronuses(this,Math.max(0,Math.min(dt,.05)));tickBroomTrails(this,dt);return;}
    if(['play','won'].includes(this.phase))tickStationOwls(this,dt);
    if(tickHouseWorldTravel(this,dt,inputs))return;
    if (this.phase === "sealing") {
      this.sealTime += Math.min(dt, 0.05);
      this.time += Math.min(dt, 0.05);
      if (this.sealTime >= rules.sealDuration) this.completeVictory();
      return;
    }
    if (!["play", "won"].includes(this.phase)) return;
    dt = Math.min(dt, 0.05);
    ensurePlayground(this);
    tickChestCritters(this,dt);
    this.rollCooldown=Math.max(0,(this.rollCooldown||0)-dt);
    if(tickBoardSequence(this,dt,inputs))return;
    tickCharmStatuses(this,dt);
    inputs=tickPartyResurrections(this,dt,charmInputs(this,inputs));
    tickNightCycle(this, dt);
    ensureTemple(this);
    tickHouseLiving(this,dt,inputs);
    this.tickAdventure(dt, inputs);
    tickNpcQuests(this,dt);tickVillagers(this,dt);tickChristmas(this,dt);
    if(this.roll)return;
    tickPlayground(this,dt,inputs);
    tickPetRoster(this);
    tickGhosts(this,dt);
    tickPatronuses(this,dt);
    tickHunterPets(this,dt,inputs);
    tickField(this, dt, inputs);
    tickHazards(this, dt);
    tickQuicksandLoot(this,dt);
    tickTrials(this,dt);
    tickImpHazards(this,dt);
    tickEnvironment(this, dt);
    tickGraveyard(this,dt);
    const ecologyDt=ambientDelta(this,'ecology',dt);
    if(ecologyDt)tickSurfaceEcology(this,ecologyDt);
    tickMystery(this);
    tickNightEquipment(this, dt);
    tickNightEnemyHazards(this, dt);
    rewardNightHunts(this);
    updateLivingEcosystem(this, dt);
    updateBoundlessWorld(this,dt);
    tickLocalWorld(this,dt);
    if(!this.localWorld)seedWildFauna(this);
    if (this.phase === "sealing") return;
    this.bloom = Math.min(3, (this.bloom || 0) + dt);
    this.time += dt;
    advanceCombatImpacts(this, dt);
    this.tableShake = Math.max(0, this.tableShake - dt);
    this.eventTime = Math.max(0, this.eventTime - dt);
    for(const vehicle of this.house?.vehicles||[])tickVehicleEffects(this,vehicle,dt);
    tickHovercars(this,dt);
    if (this.event?.chain?.some((action, index) => action.trigger === "delay" && !this.eventActionRun?.has(index))) {
      this.event.chainRuntime = (this.event.chainRuntime || 0) + dt;
      this.runEventActions("delay");
    }
    if (this.reveal) {
      this.reveal.life -= dt;
      if (this.reveal.life <= 0) this.reveal = null;
    }
    for (const p of this.players) {
      p.iceGlide=false;p.iceSkating=false;p.iceSurface=false;
      if(p.nativeCryptActive&&p.room)continue;
      tickEnergyBlade(this,p,dt);
      if(tickRvClimb(this,p,dt))continue;
      const activeVehicle=houseVehicleForPlayer(this,p), passenger=activeVehicle&&vehicleDriver(this,activeVehicle)!==p;
      let rawInput=inputs[p.device]||{};
      if(activeVehicle?.hover&&tickHovercarPlayer(this,p,rawInput,false,dt))continue;
      if(this.openingBoard&&rawInput.jump)p.boardJumpRelease=true;
      if(p.boardJumpRelease){if(!rawInput.jump)delete p.boardJumpRelease;else rawInput={...rawInput,jump:false};}
      const input=p.broomMount?{...rawInput,jump:false,block:false,holdPosition:false,attack:false,trap:false,controlCycle:false}:activeVehicle?{...rawInput,jump:false,dodge:false,block:passenger&&rawInput.block,controlCycle:false,trap:false}:rawInput;
      if (input.controlCycle && !p.ui && !p.room && p.hp > 0) cycleFollowerControl(this,p,input.controlCycleReverse?-1:1);
      const controlled = controlledFollower(this,p);
      const jumpActor=controlled||p;
      if(jumpActor.jumpHeld&&!input.jump)releaseJump(jumpActor);
      if(controlled)for(const key of ['jumpHeight','groundHeight','jumpVelocity','jumpAge','landTime'])p[key]=controlled[key]||0;
      tickPlayerIce(p,dt);
      if(!activeVehicle){
        if(!controlled&&!tickBroomFlight(this,p,dt)&&!tickWingFlight(this,p,input,dt,collisionOffset(this,p))){const airborne=p.jumpHeight>0;tickJump(p,dt,this,collisionOffset(this,p));if(airborne&&!(p.jumpHeight>0)&&!p.groundHeight&&!p.room&&p.hp>0&&classicIceAt(this,p.x,p.y))hitClassicIce(this,p.x,p.y,p);}
        tickQuicksand(this,p,input,dt);
        if(controlled)tickControlledWater(this,p,controlled,input,dt);else tickSwimming(this,p,input,dt);
      }
      const swordPause=this.tickPlayerCombatTimers(p,dt,input);
      if(isCharmed(p)){tickCharmedPlayer(this,p,dt);continue;}
      const chargeAimFollower=controlled&&(['golem','imp','fire_elemental','water_elemental'].includes(controlled.kind)||FELINE_CONTROL_KINDS.has(controlled.kind));
      p.bowAiming = Boolean(input.block && (hasAimWeapon(p)||chargeAimFollower) && p.hp>0 && !p.room && !p.ui && !p.consumeInput && !p.swimming && !p.sleeping && !p.stun && !p.frozen && !this.openingBoard);
      p.holdingPosition=Boolean(input.holdPosition && p.hp>0 && !p.room && !p.ui && !p.consumeInput && !p.swimming && !p.sleeping && !p.stun && !p.frozen && !this.openingBoard);
      if(p.bowAiming||p.holdingPosition){if(p.bowAiming)p.blocking=false;p.dashTime=0;p.dashRecovery=0;p.dashGhosts=[];p.slideX=p.slideY=0;}
      if(p.room||p.ui||p.consumeInput||p.hp<=0||p.stun>0||p.frozen>0||p.sleeping>0){delete p.swordStrike;delete p.swordFacing;}
      if (p.room || p.ui || p.consumeInput || p.stun > 0 || p.frozen > 0) {
        p.moving = false;resetIceStride(p);
        continue;
      }
      if (p.sleeping > 0) {
        p.moving = false;
        p.slideX = p.slideY = 0;
        continue;
      }
      if (p.hp <= 0) continue;
      if(tickMoonwalk(this,p,dt))continue;
      let mx = input.x || 0,
        my = input.y || 0;
      const len = Math.hypot(mx, my);
      const controlledCat=controlled&&FELINE_CONTROL_KINDS.has(controlled.kind);
      const activePounce=controlled?.controlledAttack?.phase==='pounce'||controlled?.controlledAttack?.nativeUnit==='olthoiScout'&&controlled.controlledAttack.phase==='active';
      if(len>0){
        const wasRunning=p.movementGait==='run';
        p.movementGait=len >= (controlledCat?(wasRunning ? .45 : .5):(wasRunning ? 0.68 : 0.75)) ? 'run' : 'walk';
        p.walking=p.movementGait==='walk';
      }else{p.movementGait='idle';p.walking=false;}
      if (len > 1) {
        mx /= len;
        my /= len;
      }
      if(activePounce){mx=0;my=0;p.moving=false;p.walking=false;}
      if(this.openingBoard)faceOpeningBoard(p);else updateAimFacing(p,input,controlled?(!!chargeAimFollower||isSkeletalArcherKind(controlled.kind)&&itemKind(p.equipment?.hand1)==='bow'):undefined);
      if(p.swordFacing&&p.attack>0){p.faceX=p.swordFacing.x;p.faceY=p.swordFacing.y;}
      if(controlled?.kind==='dragon'){tickDragonPilotFlight(this,controlled,input,dt);for(const key of ['jumpHeight','groundHeight','jumpVelocity','jumpAge','landTime'])p[key]=controlled[key]||0;}
      if(controlled?.kind==='succubus_humanoid'){tickWingFlight(this,controlled,input,dt,collisionOffset(this,controlled));for(const key of ['jumpHeight','groundHeight','jumpVelocity','jumpAge','landTime'])p[key]=controlled[key]||0;}
      if(isClassicScout(controlled)){tickClassicScoutPilotFlight(this,controlled,input,dt);for(const key of ['jumpHeight','groundHeight','jumpVelocity','jumpAge','landTime'])p[key]=controlled[key]||0;}
      const canJump=!controlled||!['dragon','succubus_humanoid'].includes(controlled.kind)&&!isClassicScout(controlled)&&(!stationaryCreature(controlled)&&!flies(controlled)&&!controlled.wingHover);
      if(!this.openingBoard&&canJump&&input.jump&&!jumpActor.jumpHeld&&!jumpActor.wingHover)startJump(jumpActor);
      jumpActor.jumpHeld=!!input.jump;
      if(controlled)p.jumpHeld=false;
      if(p.jumpHeight>0){p.swimming=false;p.diveDepth=0;}
      const dashMotion=this.playerDashMotion(p,input,dt,mx,my,controlled);
      const speed=dashMotion.speed;mx=dashMotion.x;my=dashMotion.y;
      if(passenger){p.moving=false;p.walking=false;}
      else if ((p.playLogId&&!(p.jumpHeight>0))||p.bowAiming||p.holdingPosition||p.swordChargeAim||p.swordDash) {p.moving=false;p.walking=false;}
      else if (!this.openingBoard) {
        const oldX=p.x,oldY=p.y,stepBefore=p.step||0,motion=p.vehicleId?vehicleMotion(this,p,input,dt):((!controlled||controlledCat)&&!p.dashTime&&!p.dashRecovery?jumpMotion(p,mx,my,speed*(controlledCat?1.15:1),dt):null)||iceMotion(this,p,mx,my,speed,dt);
        const swordProgress=1-(p.attack||0)/(p.attackDuration||.34);
        const control=p.swordFacing&&p.attack>0?(swordPause>0?0:swordProgress<.48?.48:.85):1;
        this.moveActor(p,motion.dx*control,motion.dy*control);
        if(p.iceSurface){const coast=p.iceGlide;trackIceStride(this,p,oldX,oldY,classicIceAt(this,p.x,p.y));if(coast){p.moving=false;p.walking=false;p.step=stepBefore;p.movementGait='idle';p.locomotionTransition=null;}}
        if(p.vehicleId){syncHouseVehicle(this,p);const requested=Math.hypot(motion.dx,motion.dy)*control;hitVehicleTree(this,p,oldX,oldY,dt,requested);resolveVehicleImpact(this,p,oldX,oldY,dt,requested);}
        if(Math.abs(p.x-oldX)<.01)p.slideX=0;if(Math.abs(p.y-oldY)<.01)p.slideY=0;
        if(p.dashTime>0){
          p.dashGhostTimer=(p.dashGhostTimer||0)-dt;
          if(p.dashGhostTimer<=0){
            p.dashGhosts.push({x:p.x,y:p.y,faceX:p.faceX,faceY:p.faceY,age:0,dashTime:p.dashTime,dashAnimationDuration:p.dashAnimationDuration,walking:false,moving:true});
            if(p.dashGhosts.length>4)p.dashGhosts.shift();
            p.dashGhostTimer=.055;
          }
        }
      }
      else p.moving = false;
      tickEnergyMotionTail(this,p,dt);
      this.tickMeleeContact(p);
      syncControlledFollower(this,p,dt);
      if(controlled){const pouncing=controlled.controlledAttack?.phase==='pounce'||controlled.controlledAttack?.nativeUnit==='olthoiScout'&&controlled.controlledAttack.phase==='active';tickFollowerAttack(this,controlled,dt);if(pouncing){p.x=controlled.x;p.y=controlled.y;}}
      // Controlled companions outside `enemies` need their own jump tick.
      if(controlled?.kind==='scooby_doo'||controlled?.villagerId==='april'&&this.villageFollowers?.includes(controlled)){
        tickJump(controlled,dt,this,collisionOffset(this,controlled));
        if(controlled.kind==='scooby_doo')for(const key of ['jumpHeight','groundHeight','jumpVelocity','jumpAge','landTime'])p[key]=controlled[key]||0;
      }
      if (!this.openingBoard && input.trap) this.trap(p);
      for (const fruit of this.pickups) {
        if (!fruit.used && distance(p, fruit) < 28) {
          fruit.used = give(p.inventory, "fruit");
          if (fruit.used) this.onSound("heal");
          else this.inventoryFullNotice(p, "fruit");
        }
      }
    }
    this.tickCombatActors(dt);
    updateEnemyCombatReadability(this,dt);
    // An encounter card is an active warning, not a permanent banner. Once
    // its creatures are gone, close it immediately so the tip cannot claim
    // that the party is still fighting that creature type.
    if (
      this.event &&
      this.eventTime > 0 &&
      (this.eventSpawnCount || this.event.count) > 0 &&
      !this.enemies.some((e) => e.hp > 0&&!e.wildlife)
    ) {
      const clearedEvent = this.event.name;
      this.eventTime = 0;
      this.runEventActions("cleared");
      this.message(clearedEvent + " cleared · the area is safe.");
      this.persist();
    }
    maintainSpiderWebs(this, dt);
    for (const t of this.traps) t.life -= dt;
    this.traps = this.traps.filter((t) => t.life > 0);
    for (const p of this.pickups) p.life -= dt;
    this.pickups = this.pickups.filter((p) => !p.used && p.life > 0);
    expireEffects(this.effects,dt);
    tickBroomTrails(this,dt);
    if (!this.players.some((p) => p.hp > 0)) {
      this.phase = "lost";
      this.persist();
      this.onSound(encounterCue('The board waits again'));
    }
  }
}
Object.assign(Game.prototype, adventureMethods, healingAdventureMethods(adventureMethods));


