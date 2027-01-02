import {isSkeletalArcherKind} from './skeleton-equipment.mjs';
import {tickFlyingLibraryBooks} from './flying-library-books.mjs';
import {resumeBoardDisplacementTutorials} from './board-displacement-tutorial.mjs';
import {ashenBeforeTravel as guildAshenBeforeTravel} from './ashen-duel.mjs';
import {GUILD_ENDLESS_ROOM,guildEndlessBlocked} from './guild-challenge-layout.mjs';
import {guildReturnPrompt,returnGuildChallenge,inGuildEndless,tickGuildEndless} from './guild-challenge-runtime.mjs';
import {eastwoodSurfaceHeight,eastwoodBlocked} from './eastwood-lookout-layout.mjs';
import {startLobbyBoardResume,lobbyBoardResumePrompt} from './floo-travel.mjs';
import {OLTHOI_HIVE_ROOM,hiveRoom,olthoiHiveBlocked,hiveSurface} from './olthoi-hive-layout.mjs';
import {olthoiHivePrompt,interactOlthoiHive,tickOlthoiHiveColony,patrolOlthoiHive} from './olthoi-hive-runtime.mjs';
import {tickHiveAcid,pruneHiveAcid} from './hive-acid.mjs';
import {trainCombatSheltered,recordTrainCombatMotion} from './train-combat-shelter.mjs';
import {HORSE_URGE_HOLD,HORSE_URGE_COAST,HORSE_URGE_CUE} from './horse-urge.mjs';
import {dispatchDialogueInput} from './dialogue-input.mjs';
import {tickFelixArcadeResident} from './felix-arcade-resident.mjs';
import {tickInactiveLootScavengers} from './loot-scavengers.mjs';
import {hockeyPrompt,interactFrostmereHockey,tickHockeyRink,tickHockeyCoachDialogue,hockeyNetBlocked} from './hockey-rink.mjs';
import {ASHEN_ROOM,inAshenRoom,ashenBlocked,ashenPrompt,interactAshenDuel,ashenDuelDown,tickAshenDuel} from './ashen-duel.mjs';
import {FELIX_ARCADE_ROOM,felixArcadeBlocked} from './felix-arcade-layout.mjs';
import {LOBBY_VISIT_ROOM,lobbyVisitBlocked,nearLobbyVisitStation,nearLobbyVisitBoard} from './lobby-floo-visit-layout.mjs';
import {tickArcadeSkeeBall} from './felix-arcade-skeeball.mjs';
import {tickArcadeSeat,activeArcadeSeat} from './felix-arcade-seating.mjs';
import {inFelixArcade,felixArcadePrompt,interactFelixArcade,arcadeExplorerOccupied} from './felix-arcade-room.mjs';
import {beholderPetFlies} from './beholder-pet-flight.mjs';
import {releaseStaleWardrobeLucyDialogue} from './wardrobe-lucy.mjs';
import {ALIEN_CAVE_ROOM,inAlienCave,alienCaveState,alienCaveSurface,alienCaveBlocked,alienCavePrompt,interactAlienCave,tickAlienCaveThaw,nearAlienEntrance} from './frozen-alien-cave.mjs';
import {interactWardrobeLoot} from './wardrobe-loot.mjs';
import {WARDROBE_ROOM,wardrobeRoomBlocked} from './wardrobe-room-layout.mjs';
import {wardrobeWildsSiteActive,wardrobeWildsSiteBlocked} from './wardrobe-wilds-site.mjs';
import {inWardrobeRoom,wardrobePortalPrompt,interactWardrobePortal,wardrobeRoomState,advanceWardrobeClock} from './wardrobe-room-runtime.mjs';
import {tickCabin} from './rv-cabin.mjs';
import {interactHouseVehicle,houseVehicleEntry,houseVehicleForPlayer} from './house-vehicles.mjs';
import {observeFlooHearth,flooPrompt,startFlooTravel} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH as DISCOVERY_SHOP} from './diagon-alley.mjs';
import {tickWhaleOcean,whaleOceanCommitted,whaleRoomStep,inWhale} from './whale.mjs';
import {castFishing,tickFishing} from './water-fishing.mjs';
import {equippedShield} from './items.mjs';
import {tickMini} from './miniature-railway.mjs';
import {COVE,tickCove,coveBlocked,pool} from './skull-cove.mjs';
import {mushroomActive} from './strange-mushroom.mjs';
import {carBlocks,tickRvClimb,groundVehiclesBlocked} from './car-surface.mjs';
import {cacheHint} from './regional-caches.mjs';
import {COTTAGE,cottageBlocked} from './keeper-cottage.mjs';
import {tickVisits,tickShop,truckBlocks} from './maple-visits.mjs';
import {advanceResidents,standBlocked} from './maple-court-people.mjs';
import {bathroomTarget,useBathroom,usingToilet} from './maple-court-bathroom.mjs';
import {VAULTS,vaultBlocked,cemeteryPrompt,useCemetery} from './cemetery-vaults.mjs';
import {lichTreasurePrompt} from './lich-treasure.mjs';
import {DEN,denBlocked,tickDen,bundleTarget,cutBundle} from './spider-den.mjs';
import {editedCollision} from './live-world-grid.mjs';
import {pickWildMushroom} from './wild-plant-harvest.mjs';
import {pickPumpkin} from './pumpkins.mjs';
import {tickPartyResurrections} from './resurrection.mjs';
import {atSleepTent,requestCampSleep} from './camp-sleep.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {nearbyAlleyTreat,feedAlleyCat} from './diagon-garden-cats.mjs';
import {tentBlocked} from './wild-campsite.mjs';
import {CAMP as HOLLOW_TENTS} from './fossil-hollow-art.mjs';
import {nearbyStationTreat,feedStationCat} from './railway-station.mjs';
import {nearbyCampsite,interactCampsite,campLogPrompt,tickCampLog} from './wild-campsite.mjs';
import {trainEngineProfile} from './train-construction.mjs';
import {emergencyTrainBrake,ringTrainBell,trainBrakingPower,tickTrainJourney,tickTrainRest,trainCarName,resetTrainJourney} from './train-journey.mjs';
import {cancelConductorDestination,unattendedTrainSpeed,finishUnattendedStop} from './train-autostop.mjs';
import {advanceRailwayTicket,cancelRailwayTicket,finishRailwayTicket} from './train-ticket-service.mjs';
import {tickTrainConductor,nearbyTrainConductor,interactTrainConductor,tickTrainConductorDialogue} from './train-conductor.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
import {pruneReindeerFrost,reindeerFrostAt} from './reindeer-frost.mjs';
import {bankLockboxPrompt,inBankLockboxes,interactBankLockbox,tickBankLockboxes} from './gringotts-lockbox.mjs';
import {interactMuseum,museumPrompt,tickMuseum} from './museum-exhibits.mjs';
import {tickSkiffOwnership} from './void-skiff.mjs';
import {hovercarsFor,hovercarPrompt,nearHovercar,portableVehicleName,tickHovercars,tickHovercarPlayer} from './museum-hovercar.mjs';
import {tickAlley,interactAlley,alleyPrompt,alleyBlocked,alleyFlooPrompt,interactFlooHearth,inDiagon,transferAlleyPurchases} from './diagon-alley.mjs';
import {privateStoragePortal,tickPortalClosures,tickRailwayStoragePlayer} from './storage-portals.mjs';
import {collectNearbyWorldLoot} from './inventory-world.mjs';
import {railwayLootAnchor,tickRailwayLoot} from './railway-loot.mjs';
import {transferDiagonCritters} from './diagon-critters.mjs';
import {clearPirateRide,interactPirateShip,jumpOntoPirateDeck,pirateShipBlocked,pirateShipPrompt,pirateShoreJumpImpulse,stepOntoPiratePlank,tickPirateShip,tickPirateShipPlayer} from './pirate-ship.mjs';
import {interactMystery,mysteryPrompt} from './mystery-inc.mjs';
import {tickBorginHeartPond} from './borgin-heart-pond.mjs';
import {validBorginDialogue} from './borgin-heart-dialogue.mjs';
import {tickStationOwls,openOwlCage,owlPrompt,transferStationOwls} from './station-owls.mjs';
import {trainFurnitureBlocks} from './train-surfaces.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {activateEnergyBlade,tickEnergyBlade,tickEnergyMotionTail,tickRailwayEnergyGrass} from './energy-blade.mjs';
import {trainStudents,nearbyTrainStudent,interactTrainStudent,transferTrainStudentGifts} from './train-students.mjs';
import {tickChocolateFrogs} from './chocolate-frogs.mjs';
import {trainTailor,nearbyTrainTailor,openTrainTailor,transferTailorPurchases} from './train-tailor.mjs';
import {bridgeSupportAt,tickTrainBridgeWater,resetRailwayBridges} from './train-bridges.mjs';
import {stopRailwayStream,streamRegion} from './railway-stream.mjs';
import {trackIceStride} from './ice-skating.mjs';
import {nativeIceAt,nativeWildIceMotion,nearbyNativeIce,interactNativeIce,tickNativeWildIceHeat,nativeWildIceSubstrateDepthAt,hitNativeWildIce,hitNativeWildIceCeiling,nativeWarmIceWaterAt} from './wild-native-biomes.mjs';
import {wildIceMeltDepthAt} from './wild-ice-heat.mjs';
import {wildIceOverheadAt,wildIceSurfaceProtectedAt} from './wild-ice-rail-cover.mjs';
import {UNDER_ICE_CEILING_DEPTH,atWildIceCeiling} from './wild-ice-depth.mjs';
export {harvestNativeGravestone} from './wild-native-biomes.mjs';
import {tickSceneryFalls,tickTracks} from './environment.mjs';
import {tickBoardBananas} from './kitchen-monkey-projectiles.mjs';
import {structureBlocked,toggleDoor} from './expansion.mjs';
import {interactWildHomestead,wildHomesteadPrompt,tickWildHomestead,tickWildHomesteadVehicle} from './wild-homestead.mjs';
import {checkHomesteadStocking,homesteadStockingPrompt} from './homestead-stockings.mjs';
import {activeHouseSeat,tickHouseSeat,nearbyStationSeat,houseSeatPrompt,interactHouseSeat} from './house-chair-seating.mjs';
import {releaseBoardInvitationInputs,tickBoardInvitation,homesteadBoardFollowPrompt,homesteadBoardHolds,tryFollowHomesteadBoard} from './homestead-board.mjs';
import {wildHomestead,wildHomesteadAt,wildHomesteadYardAt,wildHomesteadPoolAt,withFrontierHome} from './wild-homestead-layout.mjs';
import {clearsSmallRock} from './terrain-support.mjs';
import {tickCinderWraithPursuit} from './cinder-wraith-pursuit.mjs';
import {tickNightEnemyHazards} from './night-enemies.mjs';
import {boardTableBlocked} from './board-table.mjs';
import {tickTickTockCrocodile} from './tick-tock-crocodile.mjs';
import {tickHollowStalactites} from './hollow-stalactites.mjs';
import {bayouGoblinPrompt,interactBayouGoblin} from './bayou-goblin-hut.mjs';
import {bayouGoblinHutBlocked} from './bayou-goblin-hut-layout.mjs';
import {tickDestruction} from './structure-destruction.mjs';
import {tickTrainImpacts} from './train-impact.mjs';
import {tickWildLandsContent,interactWildLandsSite,nearbyWildSite,VEIL_GLAIVE_CHEST} from './wild-lands-content.mjs';
import {tickClassicWildLandsDiscovery} from './classic-discovery.mjs';
import {interactOverlookChest} from './overlook-maze.mjs';
import {tickPlayerIce} from './frost-prison.mjs';
import {BROOM_HOVER_HEIGHT,dismountBroom,isAstralSteed,tickBroomFlight} from './broom-mount.mjs';
import {hasFlightWings,tickWingFlight} from './wing-flight.mjs';
import {interactSurfaceTemple,surfaceTemplePrompt,tickSurfaceTemple} from './rainwheel-temple.mjs';
import {rainwheelBlocked,rainwheelHeight} from './rainwheel-site.mjs';
import {templeRoomStep,tickGhosts} from './temple.mjs';
import {hunterPets,tickHunterPets} from './hunter-pets.mjs';
import {transferPreviewScooby} from './scooby-pet.mjs';
import {tickVillagers} from './villagers.mjs';
import {controlledFollower,cycleFollowerControl,syncControlledFollower} from './follower-control.mjs';
import {tickFollowerAttack} from './follower-attacks.mjs';
import {tickField} from './field-systems.mjs';
import {tickCastleGargoyles} from './castle-gargoyles.mjs';
import {tickCharmStatuses,charmInputs,isCharmed,tickCharmedPlayer} from './succubus-charm.mjs';
import {playerInput} from './inventory-input.mjs';
import {splashOnWaterLanding,waterLandingDepth,tickSwimBreath} from './swimming.mjs';
import {tickQuicksand,tickQuicksandLoot} from './quicksand.mjs';
import {wildDesertQuicksandAt} from './wild-desert-quicksand.mjs';
import {tickNightEquipment} from './night-equipment.mjs';
import {tendCemetery} from './cemetery-residents.mjs';
import {rewardNightHunts,tickNightCycle,daylight} from './night-cycle.mjs';
import {hasAimWeapon,updateAimFacing,updateBowAimBlend,canTurnFromMovement} from './ranged-aim.mjs';
import {itemKind} from './items.mjs';
import {wildLandsInteract,interactShadowGate,nearbyShadowGate,wildLandsBlocked,wildLandsGatePrompt,switchWildLandsLayer,wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {holidayPrompt,interactHoliday,tickHolidayRoom} from './holiday-world.mjs';
import {holidayRoom,holidayWorldBlocked} from './holiday-layout.mjs';
import {aquariumInteraction,disembarkAquariumTrain,northernRailPrompt,tickNorthernRail,tickNorthernSwimmer,tryStrikeNorthernSquid} from './northern-rail.mjs';
import {aquariumGlassExit,tryAquariumDive,tryEnterNorthernTunnel,tickNorthernAquariumScene,tunnelEntrancePrompt} from './northern-aquarium-travel.mjs';
import {aquariumPoint,NORTH_RAIL_ROUTE,serviceJunction} from './northern-rail-layout.mjs';
import {hogwartsExteriorBlocked,wildLandsTop} from './wild-north-geography.mjs';
import {wildLandsBridgeDeck} from './wild-lands-geography.mjs';
import {tickVigilCrypt} from './vigil-fight.mjs';
import {CASTLE_INTERIOR_ORIGIN,castleBridgeIsRaised,castleBridgeSupport,castleInteriorBlocked,castlePrompt,castleStory,interactCastle,tickCastleSeat,pushCellarCrates} from './wild-castle.mjs';
import {hogwartsBlocked,hogwartsMap,inHogwarts} from './hogwarts-layout.mjs';
import {beginHogwartsBalconyDrop,isHogwartsBalconyDropping,tickHogwartsBalconyDrop,tickHogwartsBalconyPet} from './hogwarts-balcony-travel.mjs';
import {tickFlooCompanion} from './floo-companions.mjs';
import {tickPetRoster} from './pet-roster.mjs';
import {activeGeometrySeat,tickGeometrySeat,validGeometryDialogue} from './hogwarts-geometry-classroom.mjs';
import {activeDivinationSeat,tickDivinationSeat,validDivinationCrystalReading} from './hogwarts-divination-interactions.mjs';
import {activeLibrarySeat,tickLibrarySeat} from './hogwarts-library-life.mjs';
import {tickTunnelLibrary} from './hogwarts-library.mjs';
import {updateLibraryVisitors} from './library-visitors.mjs';
import {expeditionLayersActive,expeditionPlayers,expeditionReality,expeditionRoom,expeditionSceneFor,focusExpeditionLayer,withExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {VOID_MAZE_ROOM,VOID_SISTER_ROOM,pyramidMazeRoom,beginVoidMazeFade,advanceVoidMazeFade} from './void-maze-layout.mjs';
import {tickTwilightConsumption} from './twilight-reality.mjs';
import {captureVoidPrismContacts,tickVoidPrismSpin} from './void-prism-spin.mjs';
import {hogwartsPrompt,interactHogwarts} from './hogwarts-travel.mjs';
import {movingStairsMap,movingStairHint,tickMovingStairs} from './hogwarts-moving-stairs.mjs';
import {beginCastleAtriumDrop,tickCastleAtriumDrop} from './wild-castle-atrium.mjs';
import {castleResidentPrompt,interactCastleResident,tickCastleResidents} from './wild-castle-residents.mjs';
import {tickHogwartsCast} from './hogwarts-cast.mjs';
import {tickHogwartsCritters} from './hogwarts-critters.mjs';
import {tickHogwartsGreenhouse} from './hogwarts-greenhouses.mjs';
import {interactGreenhouseWater,greenhouseWaterPrompt,tickGreenhouseWater} from './hogwarts-greenhouse-water.mjs';
import {hogwartsLifePrompt,interactHogwartsLife} from './hogwarts-interior-life.mjs';
import {hogwartsDuellingPrompt,interactHogwartsDuelling,tickHogwartsDuellingClub} from './hogwarts-duelling-club.mjs';
import {tickHogwartsDirections} from './hogwarts-portrait-directions.mjs';
import {scoobyCase,scoobyCaseBlocked} from './scooby-case-layout.mjs';
import {interactScoobyTunnel,scoobyTunnelPrompt,tickScoobyTunnel} from './scooby-tunnel-cases.mjs';
import {greyhavenCastPrompt,interactGreyhavenCast,tickGreyhavenCast} from './greyhaven-cast.mjs';
import {brinebellPrompt,interactBrinebell,tickBrinebell,validBrinebellDialogue} from './brinebell.mjs';
import {inTrial,trialPrompt,interactTrial,tickTrial} from './sister-trial.mjs';
import {trialRoom,trialBlocked} from './sister-layout.mjs';
import {reedwatchPrompt,interactReedwatch,tickReedwatch} from './reedwatch.mjs';
import {reedwatchBlocked} from './reedwatch-layout.mjs';
import {tickBrinebellBoatPlayer} from './brinebell-boats.mjs';
import {greyhavenMimBlocked} from './greyhaven-mim.mjs';
import {greyhavenDuelDeckAt,tickGreyhavenOutlawPlayer} from './greyhaven-outlaws.mjs';
import {recoverEmbeddedHogwartsWalker} from './hogwarts-layout.mjs';
import {tickFreeRide,freeRidePrompt,mountParkedHorse,horseSheltered} from './greyhaven-free-riding.mjs';
import {tickMapleTeam} from './maple-horse-team.mjs';
import {greyhavenStableBlocked,tickGreyhavenStablePlayer} from './greyhaven-stables.mjs';
import {castleExteriorBlocked} from './wild-castle-site.mjs';
import {castleLandscapeBlocked} from './wild-castle-landscape.mjs';
import {interactTideglass,tideglassPrompt} from './tideglass-quest.mjs';
import {LAGOON_GROTTO,lagoonGrottoBlocked,lagoonShelfRider,lagoonHopFrom} from './lagoon-traversal.mjs';
import {interactLagoonMermaid,lagoonMermaidPrompt} from './lagoon-mermaids.mjs';
import {HOLLOW_ROOM,advanceMountainDescent,beginMountainDescent,mountainDescentCorridor,mountainDescentLaunch,mountainHeight,mountainLand,mountainTerrainBlocked,mountainTrail} from './wild-mountain-layout.mjs';
import {tickMountainEncounters} from './wild-mountain-encounters.mjs';
import {tickYard,wildRideTarget,beginYard,hasYardActivity,reconcileYardRides} from './maple-yard-play.mjs';
import {courtTarget,interactCourt,tickCourtSeat} from './maple-court-life.mjs';
import {earlyBird} from './maple-court.mjs';
import {earlyBirdStageHeight} from './early-bird-layout.mjs';
import {shockContact} from './maple-power.mjs';
import {onCourt,courtBlocked,courtWater,onCourtBridge,mapleBridgeHeight,mapleCreekUnderpass} from './maple-court.mjs';
import {updateFinalExploration,wardBlocks} from './final-expedition.mjs';
import {tickWildBiomeSpawns,syncWildWebs} from './wild-biome-spawns.mjs';
import {tickImpHazards} from './imps.mjs';
import {tickElementalFireballs,tickFirePatches,tickPlayerPoison,tickStampede} from './hazards.mjs';
import {tickWetWeather} from './wet-weather.mjs';
import {tickActorBurns} from './burn-status.mjs';
import {coastalSiteBlocked} from './wild-coastal-sites.mjs';
import {tickMireheartCaptive} from './mireheart-engulf.mjs';
import {interactWildSlimeCheckpoint,tickWildSlimeHollow,wildSlimeCheckpointPrompt} from './wild-slime-hollow.mjs';
import {tickMoonveilSanctuary} from './wild-runic-sanctuary.mjs';
import {beachPrompt,searchFallenStar,impactBlocked} from './fallen-star-beach.mjs';
import {fossilHollowBlocked} from './fossil-hollow-art.mjs';
import {openVoidMoonveil,voidMoonveilPrompt,tendHollowCamp,hollowCampPrompt} from './void-moonveil-quest.mjs';
import {moonveilCatOutside,moonveilStoneBlocked} from './wild-runic-sanctuary-site.mjs';
import {redwoodGroundBlocked} from './redwood-layout.mjs';
import {interactSunstone,sunstonePrompt} from './excalibur.mjs';
import {interactRedwoodLake,interactRedwoodQuest,redwoodLakePrompt,redwoodQuestPrompt} from './redwood-quest.mjs';
import {interactRedwoodClimb,moveRedwoodCanopy,redwoodCanopyActive,redwoodClimbPrompt,tickRedwoodGuide} from './redwood-traversal.mjs';
import {catchableWildCoastalCritter,tickWildCoastalCritters,tickWildCoastalPelicans} from './wild-coastal-critters.mjs';
import {ambientDelta} from './simulation-cadence.mjs';
import {inQuidditch,interactQuidditchScene,quidditchScenePrompt,tickQuidditchScene} from './quidditch-scene.mjs';
import {quidditchFieldBlocked} from './quidditch-layout.mjs';
import {tickDiagonFootprints} from './diagon-footprints.mjs';
import {tickGardenBench} from './diagon-garden-benches.mjs';
import {inGardenPond,tickGardenPond,transferGardenManaWards} from './diagon-garden-ward.mjs';
import {nearbyTrainTicketBooth,openTrainTicketDialogue,tickTrainTicketDialogue} from './train-ticket-dialogue.mjs';
import {diagonArenaBlocked,inDiagonArena} from './diagon-arena-layout.mjs';
import {interactDiagonArena,tickDiagonArena} from './diagon-arena.mjs';
import {hogsmeadeBlocked,hogsmeadePrompt,interactHogsmeade} from './hogsmeade.mjs';
import {tickLupin} from './remus-lupin.mjs';
import {tickShackBoggart} from './hogsmeade-boggart.mjs';
import {tickTavernPatrons} from './three-broomsticks-patrons.mjs';
import {controllerButtonNames,trainCabPrompt,trainCabSignal} from './controls.mjs';
import {railwayForestBlocked} from './railway-forest.mjs';
import {railwaySurface,railwayTravelSurface} from './railway-water.mjs';
import {expireEffects} from './particles.mjs';
import {stationDeckAt,stationHardscapeHeightAt,stationBlocked,tickStationCats,syncStationAssets} from './railway-station.mjs';
import {claimTrainCocoa,transferTrainTreats} from './hot-chocolate.mjs';
import {startJump,tickJump,releaseJump,jumpMotion} from './jumping.mjs';
import {finishHomesteadDive,homesteadSpringboardAt,homesteadSpringboardSupport,launchHomesteadDive,springboardForTakeoff,syncHomesteadSpringboard} from './wild-homestead-pool-motion.mjs';
import {floatingRider,syncFloatingPlatform,poolFloatSurfaceBlocked} from './floating-platforms.mjs';
import {beginNothingDrop,beginNothingRiftDrop,nothingHoleAt,tickNothingDesktopPlayer} from './wildbound-desktop-portal.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {interactIriDream,iriDreamPrompt,validIriDreamDialogue} from './iri-dream.mjs';
import {openTwilightMumble,twilightSpeaker} from './twilight-npc.mjs';
import {tickMoonwalk} from './wildbound-desktop-moonwalk.mjs';
import {tickTwilightCrossing,tickTwilightFall,TWILIGHT_MAP_BOUNDS} from './wildbound-twilight-edge.mjs';
import {northDesertPyramidBlocked} from './wildbound-north-desert.mjs';
import {TWILIGHT_PYRAMID_ROOM,voidPyramidBodyBlocked,voidPyramidChamberBlocked,voidPyramidQuicksandAt} from './twilight-pyramid-layout.mjs';
import {interactTwilightPyramid,twilightPyramidCanEnter,twilightPyramidPrompt} from './twilight-pyramid-travel.mjs';
import {blockedLighthouseExterior,blockedLighthouseInterior,interactLighthouse,isLighthouseRoom,lighthousePrompt} from './wildbound-twilight-lighthouse.mjs';
import {readTrainDesign,validateTrainDesign,trainInterior,tenderLayout,trainDoorGeometry,trainSideDoorSpans,trainSideDoorway,trainSideWallHeight} from './train-design.mjs';
import {useChessTable} from './wildbound-chess-ui.mjs';
import {trainCocoaCups,compartmentSeatStandY,nativeCompartmentAisle,isTrainChessTable} from './train-interior.mjs';
import {buildTrainRoute,sampleTrainRoute,trainCars,trainWorld,trainLocal,nearestTrainTrack,railwayWater,railElevation,trainRiderWorld,trainGangwayEnds} from './train-track.mjs';
import {clearTrainCompanion,moveTrainCompanion} from './train-companions.mjs';
import {playTrainAudio,stopTrainAudio} from './train-audio.mjs';
import {trainServiceHasNearbyExplorer} from './train-proximity.mjs';
export {buildTrainRoute,sampleTrainRoute} from './train-track.mjs';
export {validateTrainDesign} from './train-design.mjs';
export {drawTrainTest} from './train-world-art.mjs';
import {tickSalvage} from './salvage.mjs';
import {initializeRailwayServices,markRailwayRide,onCurrentRailService,RAILWAY_SERVICES,railServiceForPlayer,railServiceOfRide,
 railwayServiceCars,railwayServiceSpawnDistance,railStateFor,trainCarsForService,withRailService} from './railway-dual-service.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const combatCollisionCars=new WeakMap();
function collisionCars(t){
 const frame=combatCollisionCars.get(t);
 if(t.railServiceState)return t.design.activeRoom?[]:frame?.allCars??Object.values(railwayServiceCars(t)).flat();
 if(!frame||t.derailed||frame.distance!==t.distance||frame.route!==t.route)return trainCars(t);
 return frame.cars??=trainCars(t);
}
const notice=(t,text)=>{t.notice=text;t.noticeUntil=t.time+5;};
function cue(g,event,p){playTrainAudio(g.trainAudio,event,p,g.trainTest.speed,g);}
export function createTrainRuntime(design) {
 const route=buildTrainRoute(design);
 return {
  design, route, distance:design.spawnDistance, speed:0, throttle:0, engine:false, time:0,
  previous:new Map(), cocoaTaken:new Set(), cocoaRewards:{}, doors:{}, roof:{}, particles:[],
  routeSegments:[{at:-Infinity,route,offset:0}],
  otherRoutes:design.routes.filter(other=>other.id!==route.id).map(other=>buildTrainRoute(design,other.id)),
 };
}

export function enterTrainTest(g,worldDesign=null,{persistent=false}={}){
 if(g.trainTest)return {ok:false,message:'A railway expedition is already active.'};
 if(!g.players.length)return {ok:false,message:'Join with an explorer before opening the train level.'};
 try{
  const train=createTrainRuntime(worldDesign||readTrainDesign());
  initializeRailwayServices(train);
  if(persistent){
   train.persistent=true;
   Object.assign(g,{houseWorldsEnabled:false,houseWorlds:null,explored:new Set(),boundlessLoadedChunks:[]});
  }else{
   const excluded=new Set(['players','phase','sky','time','persist','random','onSound','spriteLibrary','trainAudio','trainTest']);
   const returnWorld=Object.fromEntries(Object.entries(g).filter(([key,value])=>!excluded.has(key)&&typeof value!=='function'));
   const copies=structuredClone(returnWorld);
   Object.assign(train,{returnPlayers:g.players,returnPhase:g.phase,returnSky:structuredClone(g.sky),returnTime:g.time,returnPersist:g.persist,returnWildState:returnWorld});
   Object.assign(g,copies);
   g.players=structuredClone(g.players);
   g.persist=()=>{};
  }
  g.trainTest=train;
  for(const key of ['loot','arrows','spells','effects','traps','pickups','baits','portals','xpOrbs','boomerangs','rifleShots','chocolateFrogs','scenery','barricades','villagers','templeBolts'])g[key]=[];
  g.enemies=(g.enemies||[]).filter(e=>e.allyOwner||e.faction==='ally');
  g.ghosts=(g.ghosts||[]).filter(e=>e.pet);
  Object.assign(g,{house:null,event:null,openingBoard:false,objective:null,localWorld:null,interiorWorld:null,worldTravel:null,generatedEnvironment:'forest',mapMode:'boundless',cleared:0,phase:'play'});
  spawnOutside(g);
  if(typeof Worker!=='undefined')train.preparing=true;
  notice(train,'Jump onto a raised doorway to board. Cab controls are in the locomotive.');
  return {ok:true,message:persistent?'The Wild Lands is ready. Save in Camp to continue later.':'Train test ready. Return from train test restores your expedition.'};
 }catch(error){return {ok:false,message:error.message};}
}
export function leaveTrainTest(g){const t=g.trainTest;if(!t||t.persistent)return;const alleyChanges=transferAlleyPurchases(g,t),owlChanges=transferStationOwls(g,t),wardChanges=transferGardenManaWards(g.players,t.returnPlayers),scoobyChanges=transferPreviewScooby(g,t);stopRailwayStream(t);stopTrainAudio(g.trainAudio);if(t.returnWildState)Object.assign(g,t.returnWildState);transferTrainTreats(g,t);const studentChanges=transferTrainStudentGifts(g,t),tailorChanges=transferTailorPurchases(g,t),critterChanges=transferDiagonCritters(t);g.players=t.returnPlayers;g.phase=t.returnPhase;g.time=t.returnTime;g.sky=t.returnSky;g.persist=t.returnPersist;delete g.trainTest;if(Object.keys(t.cocoaRewards).length||studentChanges||tailorChanges||owlChanges||alleyChanges||critterChanges||wardChanges||scoobyChanges)g.persist?.();}
export function spawnOutside(g){for(const p of g.players)clearPirateRide(p);const t=g.trainTest,c=trainCars(t)[2],q=trainWorld(c,-c.length/2+17,c.width/2+52);for(const[p,i]of g.players.map((p,i)=>[p,i])){Object.assign(p,{x:q.x+Math.cos(c.a)*i*30,y:q.y+Math.sin(c.a)*i*30,room:null,vehicleId:null,jumpHeight:0,jumpVelocity:0,jumpHeld:false,groundHeight:0,dashTime:0,dashRecovery:0,dashHeld:false,consumeInput:false,doodadAttackConsumed:false,wingHover:false,broomMount:null,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,trainBoardAfter:0,trainVisualLift:0,diveDepth:0,moving:false,ui:null,state:'idle',rooted:0,stun:0,hit:0,sleeping:0,deathTime:0,getUpTime:0,attack:0,charge:0,bowAiming:false,foundUnique:0,pickupTime:0,gatherTime:0,parry:0,hp:Math.max(1,p.hp)});delete p.trainRide;delete p.animationAction;clearSwordPolish(p);delete p.swordDash;delete p.swordStrike;delete p.swordFacing;p.swordChargeAim=false;if(p.controlPetPosition)Object.assign(p.controlPetPosition,{x:p.x-30,y:p.y+20});}const pets=hunterPets(g);for(const pet of pets)clearTrainCompanion(pet);for(const [i,a]of [...(g.enemies||[]),...(g.ghosts||[]),...(g.villageFollowers||[]),...pets].entries())Object.assign(a,{x:q.x+30+(i%4)*22,y:q.y+30+Math.floor(i/4)*22,room:null,swimming:false});}
export function repairTrain(g){
 const t=g.trainTest;if(!t)return {ok:false,message:'Enter a dev railway first.'};
 resetRailwayBridges(t.design);
 const services=t.railServiceState?RAILWAY_SERVICES:['A'];
 for(const id of services)withRailService(t,id,()=>{
  cancelRailwayTicket(g,'The railway was reset.');delete t.derailed;
  t.distance=railwayServiceSpawnDistance(t,id);t.routeSegments=[{at:-Infinity,route:t.route,offset:0}];
  t.pendingRoute=null;t.speed=0;t.throttle=0;t.engine=false;t.driver=null;
  delete t.autoStationStop;delete t.conductor;delete t.serviceDepartAt;resetTrainJourney(t);
 });
 g.phase='play';spawnOutside(g);notice(t,'Railway bridges repaired. Train reset and ready to board.');
 return {ok:true,message:'Railway bridges repaired. Train parked and explorers safely beside the coach.'};
}
export function applyTrainDesign(g,raw){const d=validateTrainDesign(raw),route=buildTrainRoute(d);if(g?.trainTest){const t=g.trainTest;cancelRailwayTicket(g,'The active railway was changed.');stopRailwayStream(t);t.design=d;delete t.derailed;t.route=route;t.routeSegments=[{at:-Infinity,route,offset:0}];t.pendingRoute=null;delete t.autoStationStop;delete t.conductor;resetTrainJourney(t);t.distance=d.spawnDistance;t.speed=0;t.throttle=0;t.engine=false;t.doors={};t.roof={};t.particles=[];delete t.nativeFarView;delete t.floorLod;delete t.meadowRailField;delete t.nativeKinds;delete t.wildNativeWorlds;delete t.nativePopulated;delete t.nativeCollision;delete t.nativeCollisionAreas;delete t.nativeCollisionRoom;delete t.trees;delete t.forestChunks;delete t.floorChunks;delete t.meadowMask;delete t.forestWorld;delete t.stationCats;delete t.wildFloorChunks;delete t.wildPropChunks;delete t.wildPropData;delete t.distantProps;delete t.distantStations;delete t.distantTrain;delete t.wildMap;delete t.wildOverview;t.otherRoutes=d.routes.filter(r=>r.id!==d.activeRoute).map(r=>buildTrainRoute(d,r.id));spawnOutside(g);notice(t,'Saved railway applied. Train parked and explorers placed beside the coach.');}return d;}
export async function openTrainEditor(g,host){const {TrainEditor}=await import('./train-editor.mjs');document.querySelector('dialog[data-railway-modal]')?.remove();const opener=document.activeElement,modal=document.createElement('dialog');modal.id='train-editor-dialog';modal.dataset.railwayModal='true';modal.style.cssText='padding:0;border:0;background:transparent;max-width:none;max-height:none;width:100vw;height:100vh';const box=document.createElement('section');box.dataset.trainEditor='true';modal.append(box);document.body.append(modal);modal.showModal();const editor=await new TrainEditor({game:g,embedded:true}).mount(box);modal.oncancel=e=>{e.preventDefault();try{editor.close();}catch(error){editor.message(error.message);}};modal.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();});return editor;}

// The caboose's last end frame has the same central gap as the gangway art,
 // but no following carriage. Other end walls retain their existing limits.
const rearDoorway=(c,y,radius=7)=>c.kind==='caboose'&&Math.abs(y)<=Math.max(0,20-radius);
export function trainInteriorBlocked(t,c,x,y,ignore,height=0,items){
 const r=7,exit=trainSideDoorway(c,x)||height>=trainSideWallHeight(c);
 const rear=rearDoorway(c,y,r)&&x<0&&x>=-c.length/2-8;
 if(Math.abs(x)>c.length/2-r&&!rear||Math.abs(y)>c.width/2-r&&!exit||Math.abs(y)>c.width/2+8)return true;
 if(c.kind==='engine'&&x> -c.length*.07&&Math.abs(y)<c.width/2-16)return true;
 if(c.kind==='tender'){
  const coal=tenderLayout(c);
  if(Math.abs(x)<coal.bunkerLength/2+r&&Math.abs(y)<coal.bunkerWidth/2+r)return true;
 }
 for(const item of items??trainInterior(t.design,c)){
  if(item.id===ignore)continue;
  const o=item.kind==='door'?trainDoorGeometry(item,railStateFor(t,c.service??t.railService).doors[c.id+':'+item.id]??item.open):item;
  if(trainFurnitureBlocks(o,x,y,height,r))return true;
 }
 return false;
}
export function restoreCompartmentRiders(t,players,scoped=false){
 if(t.railServiceState&&!scoped){
  if(t.legacyRailService==='B')for(const player of players)markRailwayRide(t,player.trainRide,'B');
  for(const id of RAILWAY_SERVICES)withRailService(t,id,()=>restoreCompartmentRiders(t,players.filter(p=>onCurrentRailService(t,p.trainRide)),true));
  return;
 }
 if(t.derailed||!players.some(p=>p.trainRide))return;
 const cars=trainCars(t);
 for(const p of players){
  const ride=p.trainRide,height=p.jumpHeight||p.groundHeight||0;
  if(!ride||ride.gangway)continue;
  const car=cars[ride.car],aisle=car&&nativeCompartmentAisle(t.design,car);
  // Native cab furniture moved, but the saved seat ID remains stable.
  // Realign only the driver/sitter or a rider physically inside the new fixture.
  if(car?.kind==='engine'&&!t.design.interiors?.[car.id]){
   const fixtures=trainInterior(t.design,car),stool=fixtures.find(o=>o.stool),controls=fixtures.find(o=>o.kind==='console');
   let position;
   if(ride.seat===car.id+':'+stool?.id)position={x:stool.x,y:stool.y,facing:stool.facing*Math.PI/2};
   else if(ride.driving&&controls&&Math.hypot(ride.x-controls.x,ride.y-controls.y)>29)
    position={x:controls.x,y:controls.y+controls.h/2+8};
   else if(!ride.seat&&!ride.driving&&[stool,controls].some(o=>o&&trainFurnitureBlocks(o,ride.x,ride.y,height,7))){
    const candidates=[];
    for(let dy=-24;dy<=24;dy+=4)for(let dx=-24;dx<=24;dx+=4)candidates.push({x:ride.x+dx,y:ride.y+dy,distance:dx*dx+dy*dy});
    candidates.sort((a,b)=>a.distance-b.distance);
    const near=candidates.find(q=>!trainInteriorBlocked(t,car,q.x,q.y,null,height));
    if(near)position={x:near.x,y:near.y};
   }
   if(position){Object.assign(ride,position);const q=trainRiderWorld(cars,ride);p.x=q.x;p.y=q.y;}
  }
  if(ride.seat||ride.driving)continue;
  if(!aisle||!trainInteriorBlocked(t,car,ride.x,ride.y,null,height))continue;
  // Older coaches left the last booth open to the boarding platform.
  const end=trainInterior(t.design,car).find(o=>o.id==='partition-4');
  if(end&&trainFurnitureBlocks(end,ride.x,ride.y,height,7)){
   const x=end.x+end.w/2+7.5;
   if(!trainInteriorBlocked(t,car,x,ride.y,null,height)){
    ride.x=x;
    const point=trainRiderWorld(cars,ride);p.x=point.x;p.y=point.y;
    continue;
   }
  }
  if(aisle.wallY===car.width/2-23||Math.abs(ride.y-aisle.wallY)>=9.5)continue;
  // A saved rider overlapping the moved wall can step onto the nearest clear side.
  const near=Math.sign(ride.y-aisle.wallY)||1;
  const y=[aisle.wallY+near*10,aisle.wallY-near*10].find(spot=>!trainInteriorBlocked(t,car,ride.x,spot,null,height));
  if(y===undefined)continue;
  ride.y=y;
  const point=trainRiderWorld(cars,ride);p.x=point.x;p.y=point.y;
 }
}
function walkInside(t,c,r,dx,dy,height=0){
 if(!dx&&!dy)return;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4)),stepX=dx/steps,stepY=dy/steps;
 const ignored=r.seat?.split(':').slice(1).join(':');
 for(let j=0;j<steps;j++){
  if(stepX&&!trainInteriorBlocked(t,c,r.x+stepX,r.y,ignored,height))r.x+=stepX;
  if(stepY&&!trainInteriorBlocked(t,c,r.x,r.y+stepY,ignored,height))r.y+=stepY;
 }
}
const BROOM_CABIN_HOVER=10;
const carFloor=c=>20+c.z;
const carRoof=c=>carFloor(c)+trainSideWallHeight(c);

function doorwayGuide(car,x){
 let offset=null;
 for(const {min,max} of trainSideDoorSpans(car)){
  const distance=clamp(x,min+10,max-10)-x;
  if(Math.abs(distance)<=12&&(offset===null||Math.abs(distance)<Math.abs(offset)))offset=distance;
 }
 return offset;
}

function broomTrainHover(p,cs,jump){
 if(p.trainRide)return BROOM_CABIN_HOVER;
 if(!p.broomMount||isAstralSteed(p)||!jump)return BROOM_HOVER_HEIGHT;
 const ground=p.trainGround||0;
 let target=BROOM_HOVER_HEIGHT,doorHeight=null;
 for(const car of cs){
  const local=trainLocal(car,p);
  if(Math.abs(local.x)>car.length/2+44||Math.abs(local.y)>car.width/2+60)continue;
  if(Math.abs(local.y)>car.width/2-8&&doorwayGuide(car,local.x)!==null&&(p.jumpHeight||0)+ground<carRoof(car)){
   doorHeight=carFloor(car)+6-ground;
  }else target=Math.max(target,carRoof(car)+12-ground);
 }
 return doorHeight===null?target:Math.max(BROOM_HOVER_HEIGHT,doorHeight);
}

function blocksCarExterior(c,q,radius,height,airborne){
 const doorway=airborne&&height>=carFloor(c)&&(Math.abs(q.y)>=c.width/2-9&&trainSideDoorway(c,q.x)||q.x<=-c.length/2+9&&rearDoorway(c,q.y,radius));
 return Math.abs(q.x)<c.length/2+radius&&Math.abs(q.y)<c.width/2+radius&&height<carRoof(c)&&!doorway;
}

function separateCarExterior(p,cs){
 if(p.underBridge||p.swimming)return;
 const height=(p.jumpHeight||0)+(p.groundHeight||0)+(p.trainGround||0);
 for(const car of cs){
  const q=trainLocal(car,p);
  if(!blocksCarExterior(car,q,6,height,p.jumpHeight>0))continue;
  const toEnd=car.length/2-Math.abs(q.x),toSide=car.width/2-Math.abs(q.y);
  const x=toEnd<toSide?Math.sign(q.x||1)*(car.length/2+9):q.x;
  const y=toEnd<toSide?q.y:Math.sign(q.y||1)*(car.width/2+9);
  const outside=trainWorld(car,x,y);p.x=outside.x;p.y=outside.y;
 }
}

function boardingAllowed(t,p){
 return !t.derailed&&!p.trainRide&&!p.underBridge&&!p.wingHover&&!isAstralSteed(p)&&p.jumpHeight>0&&!(p.trainBoardAfter>t.time);
}

function guideTrainApproach(g,t,p,cars,motion,dt){
 if(!boardingAllowed(t,p)||Math.hypot(motion.dx,motion.dy)<.01)return motion;
 const height=p.jumpHeight+(p.trainGround||0);
 for(const car of cars){
  const q=trainLocal(car,p),gap=Math.abs(q.y)-car.width/2;
  const rearGap=-car.length/2-q.x;
  if(car.kind==='caboose'&&rearGap>=-1&&rearGap<=22&&height>=carFloor(car)-12&&height<carRoof(car)&&Math.abs(q.y)<=20){
   const cos=Math.cos(car.a),sin=Math.sin(car.a);
   if(cos*motion.dx+sin*motion.dy>.15){
    const offset=clamp(q.y,-8,8)-q.y,along=clamp(offset,-42*dt,42*dt);
    if(along){
     const point=trainWorld(car,q.x,q.y+along);
     if(!trainWorldBlocked(g,point.x,point.y,8,!!p.broomMount,true,p.jumpHeight,false,p)){p.x=point.x;p.y=point.y;}
    }
    return {dx:motion.dx+cos*12*dt,dy:motion.dy+sin*12*dt};
   }
  }
  if(gap<-1||gap>22||height<carFloor(car)-12||height>=carRoof(car))continue;
  const side=Math.sign(q.y),cos=Math.cos(car.a),sin=Math.sin(car.a);
  if(side*(-sin*motion.dx+cos*motion.dy)>-.15)return motion;
  const offset=doorwayGuide(car,q.x);
  if(offset===null)continue;
  const along=clamp(offset,-42*dt,42*dt),inward=side*12*dt;
  if(along){
   // Align along the side before the normal movement tries the threshold.
   const point=trainWorld(car,q.x+along,q.y);
   if(!trainWorldBlocked(g,point.x,point.y,8,!!p.broomMount,true,p.jumpHeight,false,p)){
    p.x=point.x;p.y=point.y;
   }
  }
  return {dx:motion.dx+sin*inward,dy:motion.dy-cos*inward};
 }
 return motion;
}

import {togetherParty} from './party-travel.mjs';
export function tryBoardTrain(g,p,cs=null,previous=null){
 if(togetherParty(g))return false;
 const t=g.trainTest;
 if(t.railServiceState){
  if(t.design.activeRoom)return false;
  const service=cs?.[0]?.service??railServiceForPlayer(t,p);
  if(service!==t.railService)return withRailService(t,service,()=>tryBoardTrain(g,p,trainCarsForService(t,service),previous));
 }
 cs??=trainCarsForService(t);
 if(mushroomActive(p)||!boardingAllowed(t,p))return false;
 const height=p.jumpHeight+(p.trainGround||0);
 for(const car of cs){
  const q=trainLocal(car,p),sideDistance=Math.abs(q.y),edge=car.width/2;
  if(height<carFloor(car)||height>=carRoof(car))continue;
  const rear=rearDoorway(car,q.y)&&q.x>=-car.length/2&&q.x<=-car.length/2+9;
  const side=sideDistance<=edge&&sideDistance>=edge-9&&trainSideDoorway(car,q.x);
  if(!rear&&!side)continue;
  const prev=previous&&trainLocal(car,previous);
  if(prev&&!(rear&&prev.x<q.x-.01)&&!(side&&Math.abs(prev.y)>sideDistance+.01))continue;
  const lift=p.broomMount?BROOM_CABIN_HOVER:height-carFloor(car);
  if(trainInteriorBlocked(t,car,q.x,q.y,null,lift))continue;
  p.trainRide=markRailwayRide(t,{car:car.index,x:q.x,y:q.y},car.service??t.railService);
  Object.assign(p,{swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:carFloor(car),
   groundHeight:0,jumpHeight:lift,jumpVelocity:lift>0&&!p.broomMount?p.jumpVelocity||0:0});
  cue(g,'door',p);notice(t,p.broomMount?'Broom aboard. Fly back through the doorway to leave.':'Boarded. Interact near seats, tables, doors or cab controls.');
  return true;
 }
 return false;
}
// Rear dismount stays in the carriage's tangent frame and keeps the normal
// airborne/platform/water landing path. Underwater service uses its proven
// dry-tunnel dismount rather than spawning a player outside the glass.
function leaveCabooseRear(g,p,c,r,y=r.y){
 const t=g.trainTest;
 const hold=()=>{r.x=Math.max(r.x,-c.length/2+8);p.moving=false;return false;};
 if(!rearDoorway(c,y)||togetherParty(g))return hold();
 if(disembarkAquariumTrain(g,p,c,Math.sign(y||1))){if(p.trainRide)hold();return !p.trainRide;}
 const height=carFloor(c)+(p.jumpHeight||p.groundHeight||0);
 const q=trainWorld(c,-c.length/2-10,y);
 const outside={...p,trainRide:null,trainGround:0,groundHeight:0,underBridge:false,swimming:false};
 if(trainWorldBlocked(g,q.x,q.y,8,!!p.broomMount,true,height,false,outside)){
  notice(t,'No clear landing behind the caboose.');return hold();
 }
 delete p.trainRide;
 Object.assign(p,{x:q.x,y:q.y,trainGround:0,trainDeck:false,groundHeight:0,swimming:false,underBridge:false,jumpHeight:height,jumpVelocity:Math.max(0,p.jumpVelocity||0),jumpHeld:!!p.jumpHeld,trainBoardAfter:t.time+.6});
 cue(g,'door',p);notice(t,'Left the train. Jump onto the raised floor to board again.');return true;
}
export function leaveTrainCar(g,p,c,r){if(togetherParty(g)){r.y=Math.max(-c.width/2+8,Math.min(c.width/2-8,r.y));p.moving=false;return;}const t=g.trainTest,side=Math.sign(r.y||1);if(disembarkAquariumTrain(g,p,c,side))return;const q=trainWorld(c,r.x,side*Math.max(Math.abs(r.y),c.width/2+8));delete p.trainRide;Object.assign(p,{x:q.x,y:q.y,trainGround:0,trainDeck:false,groundHeight:0,swimming:false,underBridge:false,jumpHeight:20+c.z+(p.jumpHeight||p.groundHeight||0),jumpVelocity:Math.max(0,p.jumpVelocity||0),jumpHeld:!!p.jumpHeld,trainBoardAfter:t.time+.6});cue(g,'door',p);notice(t,'Left the train. Jump onto the raised floor to board again.');}
function stand(t,c,r){
 const seat=trainInterior(t.design,c).find(o=>c.id+':'+o.id===r.seat);
 if(!seat){delete r.seat;return true;}
 const leaveSeat=(x,y)=>{delete r.seat;r.x=x;r.y=y;return true;};
 if(nativeCompartmentAisle(t.design,c)){
  const y=compartmentSeatStandY(seat);
  if(!trainInteriorBlocked(t,c,seat.x,y))return leaveSeat(seat.x,y);
 }
 for(const a of[(seat.facing||0)*Math.PI/2,0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const x=seat.x+Math.cos(a)*(seat.w/2+12),y=seat.y+Math.sin(a)*(seat.h/2+12);
  if(!trainInteriorBlocked(t,c,x,y))return leaveSeat(x,y);
 }
 notice(t,'There is no room to stand beside this seat.');
 return false;
}
function nearCompartmentDoor(aisle,c,r,door){
 // From inside a native room, reaching toward a sofa should not open the door next to it.
 return !aisle||r.y>=door.y||Math.abs(r.x-door.x)<Math.min(door.w/2+2,(c.length-70)/16);
}
import {nearShrineVisitor,interactShrineVisitor,validShrineVisitorDialogue,nearShrineLedger} from './shadow-reliquary-art.mjs';
export function trainInteraction(g,p,cs=null){
 if(inAlienCave(g,p)||nearAlienEntrance(g,p))return interactAlienCave(g,p);
 if(inWardrobeRoom(g,p))return interactWardrobePortal(g,p);
 if(!onCourt(g.trainTest)&&interactWardrobePortal(g,p))return true;
 if(p.rvCabin||p.vehicleId&&houseVehicleForPlayer(g,p)?.kind==='rv')return interactHouseVehicle(g,p);
 const ride=wildRideTarget(g,p);
 if(ride?.yard)return beginYard(g,p,ride.yard,[]);
 if(onCourt(g.trainTest))return useBathroom(g,p)||mountParkedHorse(g,p)||interactCourt(g,p)||checkHomesteadStocking(g,p)||interactWildHomestead(g,p)||toggleDoor(g,p)||pickWildMushroom(g,p);
 if(cutBundle(g,p))return true;
 if(useCemetery(g,p))return true;
 if(mountParkedHorse(g,p))return true;
 if(p.stableHorseId)return false;
 if(requestCampSleep(g,p)||feedAlleyCat(g,p)||feedStationCat(g,p)||interactCampsite(g,p))return true;
 if(interactSurfaceTemple(g,p))return true;
 if(!p.ui&&nearShrineLedger(g,p)){
  const pages=['The last carriage. Brass latch. Red upholstery. The girl sits beside the window.', 'The glass went dark beneath the lake. I heard claws on the carriage floor. A dog?', 'Bartok has added a note in the margin: Master, have you tried just buying a ticket?'];
  const page=p.shrineLedgerPage||0;notice(g.trainTest,pages[page]);p.shrineLedgerPage=(page+1)%pages.length;
  p.consumeInput=true;g.onSound?.('ui',p);return true;
 }
 if(interactShrineVisitor(g,p))return true;
 const train=g.trainTest;
 if(train?.railServiceState){
  const service=railServiceForPlayer(train,p);
  if(service!==train.railService)return withRailService(train,service,()=>trainInteraction(g,p,trainCarsForService(train,service)));
 }
 if(inTrial(g,p))return interactTrial(g,p);
 if(expeditionRoom(g,p)===TWILIGHT_PYRAMID_ROOM||pyramidMazeRoom(expeditionRoom(g,p))||twilightPyramidCanEnter(g,p))return interactTwilightPyramid(g,p);
 cs??=trainCarsForService(train);
 if(searchFallenStar(g,p)||tendHollowCamp(g,p)||openVoidMoonveil(g,p))return true;
 if(interactIriDream(g,p))return true;
 if(inTwilightReality(g,p)&&openTwilightMumble(g,p,twilightSpeaker(g,p,worldTrainPrompt(g,p))))return true;
 if(inBankLockboxes(g))return interactBankLockbox(g,p);
 if(inDiagonArena(g))return interactDiagonArena(g,p);
 if(inQuidditch(g))return interactQuidditchScene(g,p);
 const t=g.trainTest,r=p.trainRide,c=r?cs[r.car]:null;
 if(tryEnterNorthernTunnel(g,p,{},true)||aquariumInteraction(g,p,cs,trainInteriorBlocked))return true;
 if(!r&&g.onPocketController?.(p))return true;
 const stationSeat=!r&&nearbyStationSeat(g,p);
 if(stationSeat)return interactHouseSeat(g,p,stationSeat);
 if(!r&&interactHoliday(g,p))return true;
 if(holidayRoom(t.design.activeRoom))return false;
 if(!r&&interactScoobyTunnel(g,p))return true;
 if(scoobyCase(t.design.activeRoom))return false;
 if(inHogwarts(g))return (activeGeometrySeat(g,p)||activeDivinationSeat(g,p)||activeLibrarySeat(g,p))?interactHogwartsLife(g,p):
  interactMuseum(g,p)||interactFlooHearth(g,p)||interactHogwarts(g,p)||interactGreenhouseWater(g,p)||interactHogwartsDuelling(g,p)||interactHogwartsLife(g,p);
 if(!r&&interactHogwarts(g,p))return true;
 if(!r&&interactLighthouse(g,p))return true;
 if(!r&&interactSunstone(g,p))return true;
 if(!r&&(interactRedwoodQuest(g,p)||interactRedwoodClimb(g,p)||interactRedwoodLake(g,p)))return true;
 if(redwoodCanopyActive(t,p))return false;
 if(!r&&interactCastle(g,p,switchWildLandsLayer))return true;
 if(!r&&checkHomesteadStocking(g,p))return true;
 if(!r&&interactBrinebell(g,p))return true;
 if(!r&&interactReedwatch(g,p))return true;
 if(!r&&interactGreyhavenCast(g,p))return true;
 // Match the prompt order when a quest item shares the hearth's reach.
 if(!r&&interactFlooHearth(g,p))return true;
 if(castleStory(t.design.activeRoom))return interactCastleResident(g,p);
 if(!r&&openTrainTicketDialogue(g,p))return true;
 if(!r&&interactHogsmeade(g,p))return true;
 if(!r&&interactTideglass(g,p))return true;
 if(!r&&t.design.wildLands&&pickWildMushroom(g,p))return true;
 if(!r&&t.design.wildLands&&!t.design.activeRoom&&pickPumpkin(g,p))return true;
 if(!r&&interactLagoonMermaid(g,p))return true;
 if(!r&&interactBayouGoblin(g,p))return true;
 if(!r&&interactMystery(g,p))return true;
 if(!r&&interactWildSlimeCheckpoint(g,p))return true;
 if(interactOverlookChest(g,p))return true;
 if(interactPirateShip(g,p))return true;
 if(interactAlley(g,p)||openOwlCage(g,p)||interactWildLandsSite(g,p)||wildLandsInteract(g,p)||!r&&interactFrostmereHockey(g,p)||!r&&interactNativeIce(g,p))return true;
 if(!r)return interactWildHomestead(g,p)||toggleDoor(g,p);
 if(r.seat)return stand(t,c,r);
 const closeCup=closerTrainCocoa(g,p,cs);if(closeCup)return claimTrainCocoa(g,p,c.id+':'+closeCup.id);
 if(interactTrainConductor(g,p,cs))return true;
 if(interactTrainStudent(g,p,cs))return true;
 if(openTrainTailor(g,p,cs))return true;
 if(nearTrainChess(t,c,r))return useChessTable(g,p,'train:'+t.railService+':'+c.id);
 const allObjects=trainInterior(t.design,c);
 const objs=allObjects,near=objs.filter(o=>Math.hypot(o.x-r.x,o.y-r.y)<Math.max(25,Math.hypot(o.w,o.h)/2+12)).sort((a,b)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y));
 const aisle=nativeCompartmentAisle(t.design,c);
 const door=near.find(o=>o.kind==='door'&&nearCompartmentDoor(aisle,c,r,o));if(door){const key=c.id+':'+door.id,next=!(t.doors[key]??door.open);if(!next&&[...g.players,...hunterPets(g)].some(q=>onCurrentRailService(t,q.trainRide)&&q.trainRide.car===c.index&&Math.abs(q.trainRide.x-door.x)<door.w/2+8&&Math.abs(q.trainRide.y-door.y)<door.h/2+8)){notice(t,'The doorway is occupied.');return true;}t.doors[key]=next;cue(g,'door',p);notice(t,next?'Compartment door opened.':'Compartment door closed.');return true;}
 const console=near.find(o=>o.kind==='console');if(console){if(t.driver&&t.driver!==p.id){notice(t,'Another explorer has the controls.');return true;}t.driver=p.id;r.driving=true;delete t.serviceDepartAt;if(cancelConductorDestination(t)){notice(t,'Cab controls taken. The conductor’s destination was cleared.');g.persist?.();return true;}t.engine=!t.engine;if(t.engine){delete t.emergencyBrake;t.throttle=Math.max(t.throttle,.2);cue(g,'steam',p);notice(t,'Steam on.');}else{t.throttle=0;cue(g,'brake',p);notice(t,'Steam closed. The train is braking.');}return true;}
 const seat=near.find(o=>o.kind==='seat'&&![...trainStudents(g,cs),trainTailor(g,cs)].filter(Boolean).some(n=>n.seatId===c.id+':'+o.id)&&!g.players.some(q=>onCurrentRailService(t,q.trainRide)&&q.trainRide.seat===c.id+':'+o.id));if(seat){r.seat=c.id+':'+seat.id;r.x=seat.x;r.y=seat.y;r.facing=(seat.facing??0)*Math.PI/2;p.groundHeight=0;p.jumpHeight=0;p.jumpVelocity=0;notice(t,'Seated. Rest quietly to recover health. Interact or jump to stand.');return true;}
 if(rearDoorway(c,r.y)&&r.x< -c.length/2+12){leaveCabooseRear(g,p,c,r);return true;}
 if(trainSideDoorway(c,r.x)&&Math.abs(r.y)>c.width/2-12){leaveTrainCar(g,p,c,r);return true;}
 return false;
}
function closerTrainCocoa(g,p,cs){
 const t=g.trainTest,r=p.trainRide,c=r&&cs[r.car];
 if(c?.kind!=='compartments')return null;
 const distance=o=>Math.hypot(o.x-r.x,o.y-r.y);
 // Keep the table's original reach so a cup cannot steal the door prompt.
 const cup=trainCocoaCups(c,trainInterior(t.design,c))
  .filter(o=>!t.cocoaTaken.has(c.id+':'+o.id)&&distance(o.table)<30)
  .sort((a,b)=>distance(a)-distance(b))[0];
 if(!cup)return null;
 // Conversation can cycle to a farther child without the player moving.
 if(nearbyTrainStudent(g,p,cs))return Math.abs(r.x-cup.table.x)<=cup.table.w/2?cup:null;
 const tailor=nearbyTrainTailor(g,p,cs);
 return !tailor||distance(cup.table)<distance(tailor.local)?cup:null;
}
function nearTrainChess(t,c,r){
 return c.kind==='caboose'&&trainInterior(t.design,c).some(o=>isTrainChessTable(c,o)
  &&Math.hypot(Math.max(0,Math.abs(o.x-r.x)-o.w/2),Math.max(0,Math.abs(o.y-r.y)-o.h/2))<16);
}
export function trainPrompt(g,p){
 const guildPrompt=guildReturnPrompt(g,p);if(guildPrompt||inGuildEndless(g))return guildPrompt?actionInputLabel(g,p,'interact')+' · '+guildPrompt:'';
 const hivePrompt=olthoiHivePrompt(g,p);if(hivePrompt||hiveRoom(g.trainTest?.design?.activeRoom))return hivePrompt?actionInputLabel(g,p,'interact')+' · '+hivePrompt:'';
 if(inAshenRoom(g,p)){const prompt=ashenPrompt(g,p)||alleyFlooPrompt(g,p);return prompt?actionInputLabel(g,p,'interact')+' · '+prompt:'';}
 if(flooZone(g.trainTest?.design.activeRoom)&&!p.room){const prompt=flooPrompt(g,p,DISCOVERY_SHOP);return prompt?actionInputLabel(g,p,'interact')+' · '+prompt:'';}
 if(g.trainTest?.design.activeRoom===LOBBY_VISIT_ROOM&&!p.room){
  const prompt=flooPrompt(g,p,DISCOVERY_SHOP)||lobbyBoardResumePrompt(g,p)||(typeof g.onChangeExplorer==='function'&&nearLobbyVisitStation(p)?'CHANGE EXPLORER':'');
  return prompt?actionInputLabel(g,p,'interact')+' · '+prompt:'';
 }

 if(inFelixArcade(g,p)){const prompt=felixArcadePrompt(g,p);return prompt?actionInputLabel(g,p,'interact')+' · '+prompt:'';}
 const alienPrompt=alienCavePrompt(g,p);
 if(inAlienCave(g,p)||alienPrompt)return alienPrompt?actionInputLabel(g,p,'interact')+' · '+alienPrompt:'';
 const wardrobePrompt=wardrobePortalPrompt(g,p);
 if(inWardrobeRoom(g,p)||wardrobePrompt)return wardrobePrompt?actionInputLabel(g,p,'interact')+' · '+wardrobePrompt:'';
 const lich=lichTreasurePrompt(g,p);
 if(lich)return actionInputLabel(g,p,'interact')+' · '+lich;
 if(p.rvCabin||p.vehicleId&&houseVehicleForPlayer(g,p)?.kind==='rv'){
  const label=p.vehicleId?'RETURN TO RV AISLE':houseVehicleEntry(g,p)?.seat.label.toUpperCase();
  return label?actionInputLabel(g,p,'interact')+' · '+label:'';
 }
 const ride=wildRideTarget(g,p);
 if(ride)return actionInputLabel(g,p,'interact')+' · '+ride.label;
 if(bundleTarget(g.trainTest,p)>=0)return actionInputLabel(g,p,'interact')+' · CUT THE SILK';
 const cemetery=cemeteryPrompt(g.trainTest,p);
 if(cemetery)return actionInputLabel(g,p,'interact')+' · '+cemetery;
 if(onCourt(g.trainTest)){
  if(usingToilet(g,p))return '';
  const label=bathroomTarget(g,p)?.label||(p.courtSeat?(p.courtSeat.startsWith('early-bird:')?courtTarget(g,p)?.label||'GET UP':'GET UP'):p.vehicleId?'STOP AND EXIT':freeRidePrompt(g,p)||courtTarget(g,p)?.label||wildHomesteadPrompt(g,p));
  if(label)return actionInputLabel(g,p,'interact')+' · '+label;
  if(!wildHomesteadAt(g.trainTest.design,p.x,p.y,110))return '';
 }
 const stationSeat=nearbyStationSeat(g,p);
 if(stationSeat)return actionInputLabel(g,p,'interact')+' · '+houseSeatPrompt(g,p,stationSeat);
 const follow=homesteadBoardFollowPrompt(g,p);
 if(follow)return follow;
 const horsePrompt=freeRidePrompt(g,p);
 if(horsePrompt)return actionInputLabel(g,p,'interact')+' · '+horsePrompt;
 if(atSleepTent(g,p))return actionInputLabel(g,p,'interact')+' · Sleep until morning';
 if(nearbyAlleyTreat(g,p)||nearbyStationTreat(g.trainTest,p))return actionInputLabel(g,p,'interact')+' · Give meat treat';
 const temple=surfaceTemplePrompt(g,p);
 if(temple)return (p.device==='keyboard'?'E':controllerButtonNames(p.controllerFamily||'generic')[3])+' · '+temple;
 if(!p.ui&&nearShrineLedger(g,p))return (p.device==='keyboard'?'E':controllerButtonNames(p.controllerFamily||'generic')[3])+' · Read scrying journal';
 const shrineVisitor=!p.ui&&nearShrineVisitor(g,p);if(shrineVisitor)return actionInputLabel(g,p,'interact')+' · Talk to '+(shrineVisitor==='bartok'?'Bartok':'Rasputin');
 const star=beachPrompt(g,p);if(star)return star;
 const familiar=voidMoonveilPrompt(g,p);if(familiar)return familiar;
 const prompt=worldTrainPrompt(g,p);
 const speaker=twilightSpeaker(g,p,prompt);
 if(!speaker)return prompt;
 const key=p.device==='keyboard'?'E':controllerButtonNames(p.controllerFamily||'generic')[3];
 return `${key} · Listen to ${speaker.name}`;
}
function worldTrainPrompt(g,p){
 const train=g.trainTest;
 if(train?.railServiceState){
  const service=railServiceForPlayer(train,p);
  if(service!==train.railService)return withRailService(train,service,()=>worldTrainPrompt(g,p));
 }
 if(inBankLockboxes(g))return bankLockboxPrompt(g,p);
 const fossil=hollowCampPrompt(g,p);if(fossil)return fossil;
 const museum=museumPrompt(g,p);if(museum)return museum;
 const ride=hovercarsFor(g).find(vehicle=>vehicle.id===p.vehicleId),hovercar=nearHovercar(g,p);
 const hoverKey=p.device==='keyboard'?'E':controllerButtonNames(p.controllerFamily||'generic')[3];
 if(ride?.submerging)return 'VEHICLE SINKING';
 if(ride)return hoverKey+(Math.abs(ride.speed)<18?' · LEAVE '+portableVehicleName(ride).toUpperCase():' · STOP TO GET OUT');
 if(hovercar)return hoverKey+' · '+hovercarPrompt(hovercar,p).toUpperCase();
 if(isHogwartsBalconyDropping(g,p))return '';
 if(p.nothingDesktop)return '';
 if(inQuidditch(g))return quidditchScenePrompt(g,p);
 const t=g.trainTest,r=p.trainRide,names=controllerButtonNames(p.controllerFamily||'generic'),key=p.device==='keyboard'?'E':names[3],jump=p.device==='keyboard'?'J':names[0];
 if(nearbyShadowGate(g,p))return key+' · '+wildLandsGatePrompt(g,p);
 if(inTrial(g,p)){const prompt=trialPrompt(g,p);return prompt?key+' · '+prompt:'';}
 const pyramid=twilightPyramidPrompt(g,p);
 if(pyramid||expeditionRoom(g,p)===TWILIGHT_PYRAMID_ROOM||pyramidMazeRoom(expeditionRoom(g,p)))
  return /^(ENTER|LEAVE) /.test(pyramid)?key+' · '+pyramid:pyramid;
 const northernRider=r&&t.route?.id===NORTH_RAIL_ROUTE&&aquariumPoint(p);
 const tunnel=tunnelEntrancePrompt(g,p);if(tunnel)return key+' - '+tunnel;
 if(p.northernTunnel&&aquariumGlassExit(t,p))return 'Attack outward · Break glass and swim';
 const aquarium=(northernRider||p.northernAquarium)&&northernRailPrompt(g,p,northernRider?trainCars(t):[]);if(aquarium)return key+' · '+aquarium;
 if(p.northernAquarium)return jump+' - Swim to surface';
 const pocket=g.onPocketPrompt?.(p);if(pocket)return key+' · '+pocket;
 const holiday=holidayPrompt(g,p);if(holiday)return key+' · '+holiday;
 if(holidayRoom(t.design.activeRoom))return '';
 const mysteryCase=scoobyTunnelPrompt(g,p);if(mysteryCase)return key+' · '+mysteryCase;
 if(scoobyCase(t.design.activeRoom))return '';
 const hogwarts=hogwartsPrompt(g,p);
 if(inHogwarts(g)){
  const prompt=(activeGeometrySeat(g,p)||activeDivinationSeat(g,p)||activeLibrarySeat(g,p))?hogwartsLifePrompt(g,p):alleyFlooPrompt(g,p)||hogwarts||greenhouseWaterPrompt(g,p)||hogwartsDuellingPrompt(g,p)||hogwartsLifePrompt(g,p);
  return prompt?key+' · '+prompt:movingStairHint(g,p);
 }
 if(hogwarts)return key+' · '+hogwarts;
 const lighthouse=!r&&lighthousePrompt(g,p);if(lighthouse)return key+' · '+lighthouse;
 const stone=!r&&sunstonePrompt(g,p);if(stone)return key+' · '+stone;
 const redwood=!r&&(redwoodQuestPrompt(g,p)||redwoodClimbPrompt(t,p)||redwoodLakePrompt(g,p));
 if(redwood)return key+' · '+redwood;
 if(redwoodCanopyActive(t,p))return '';
 const castle=castlePrompt(g,p);if(castle)return key+' · '+castle;
 const dream=!r&&iriDreamPrompt(g,p);if(dream)return key+' · '+dream;
 const brinebell=!r&&brinebellPrompt(g,p);if(brinebell)return key+' · '+brinebell;
 const reedwatch=!r&&reedwatchPrompt(g,p);if(reedwatch)return key+' · '+reedwatch;
 const greyhaven=!r&&greyhavenCastPrompt(g,p);
 if(greyhaven)return greyhaven.interact===false?greyhaven.text:key+' · '+(greyhaven.text||greyhaven);
 if(castleStory(t.design.activeRoom)){
  const prompt=alleyFlooPrompt(g,p)||castleResidentPrompt(g,p);
  return prompt?key+' · '+prompt:'';
 }
 const cs=trainCars(t);
 const ship=pirateShipPrompt(g,p);if(p.pirateRide||ship)return ship?key+' · '+ship:'';
 if(!r){
  const log=campLogPrompt(g,p);if(log)return key+' · '+log;
  const stocking=homesteadStockingPrompt(g,p);if(stocking)return key+' · '+stocking;
  const floo=alleyFlooPrompt(g,p);if(floo)return key+' · '+floo;
  const booth=nearbyTrainTicketBooth(g,p);if(booth)return key+' · TICKET OFFICE · '+booth.stationName.toUpperCase()+(booth.platform?' · PLATFORM '+booth.platform:'');
  const hogsmeade=hogsmeadePrompt(g,p);if(hogsmeade)return key+' · '+hogsmeade;
  const tideglass=tideglassPrompt(g,p);if(tideglass)return key+' · '+tideglass;
  const mermaid=lagoonMermaidPrompt(g,p);if(mermaid)return key+' · '+mermaid;
  const goblin=bayouGoblinPrompt(g,p);if(goblin)return key+' · '+goblin;
  const mystery=mysteryPrompt(g,p);if(mystery)return key+' · '+mystery;
  const mossbell=wildSlimeCheckpointPrompt(g,p);if(mossbell)return key+' · '+mossbell;
  const magic=alleyPrompt(g,p)||owlPrompt(g,p);if(magic)return key+' · '+magic;
  const hockey=hockeyPrompt(g,p);if(hockey)return key+' - '+hockey;
  const ice=nearbyNativeIce(g,p);if(ice)return key+' · '+(ice.kind==='winter_cache'?'WINTER SUPPLIES':'FROST BERRIES');
  const site=nearbyWildSite(g,p);
  if(site&&(site!==VEIL_GLAIVE_CHEST||!t.wildExploration?.opened.has(site.id)))return key+(site===VEIL_GLAIVE_CHEST?' · OPEN VEILKEEPER’S CHEST':' · '+cacheHint(t.wildExploration,site.id));
  const gate=wildLandsGatePrompt(g,p);if(gate)return key+' · '+gate;
  const home=wildHomesteadPrompt(g,p);if(home)return key+' · '+home;
  if(springboardForTakeoff(t.design,p))return jump+' · SPRINGBOARD DIVE';
  return '';
 }
 if(r.driving)return trainCabPrompt(p,g.mapping,{touch:!!globalThis.document?.body?.classList?.contains?.('touch-input-enabled')});
 if(r.gangway)return 'GANGWAY · '+trainCarName(cs[r.car],true).toUpperCase()+' → '+trainCarName(cs[r.gangway.to],true).toUpperCase();
 const c=cs[r.car];
 if(r.seat)return key+' · STAND'+(t.passengerRest?.[p.id]?.resting?' · RESTING':'');
 if(rearDoorway(c,r.y)&&r.x< -c.length/2+18)return 'WALK OUT · '+jump+' · JUMP OFF';
 if(nearbyTrainConductor(g,p,cs))return key+' · TALK TO CONDUCTOR';
 if(closerTrainCocoa(g,p,cs))return key+' · TAKE HOT CHOCOLATE';
 const student=nearbyTrainStudent(g,p,cs);if(student)return key+' · TALK TO '+student.name.toUpperCase();
 const tailor=nearbyTrainTailor(g,p,cs);if(tailor)return key+' · HOGWARTS ROBES';
 if(nearTrainChess(t,c,r))return key+' · PLAY CHESS';
 const objects=trainInterior(t.design,c);

 const aisle=nativeCompartmentAisle(t.design,c);
 const o=objects.find(o=>['door','console','seat'].includes(o.kind)&&Math.hypot(o.x-r.x,o.y-r.y)<30
  &&(o.kind!=='door'||nearCompartmentDoor(aisle,c,r,o)));
 return o?key+' · '+(o.kind==='console'?(t.engine?'STOP ENGINE':'START ENGINE'):o.kind==='door'?((t.doors[c.id+':'+o.id]??o.open)?'CLOSE DOOR':'OPEN DOOR'):'SIT'):Math.abs(r.x)>c.length/2-39?'WALK OUT · '+jump+' · JUMP OFF':'';
}

function tickRailwaySalvage(g,dt,inputs){
 for(const p of g.players){
  if(p.salvageFinish>0)p.salvageFinish=Math.max(0,p.salvageFinish-dt);
  const held=p.ui&&!isCharmed(p)&&(p.ui.salvagePointer||playerInput(g.players,p,inputs).salvage);
  if(held||p.salvageHold)tickSalvage(g,p,!!held,dt,railwayLootAnchor);
 }
}

export function tickTrainTest(g,dt,inputs){
 reconcileYardRides(g);
 const samples=captureVoidPrismContacts(g),before=g.time||0;
 try{return tickTrainTestInternal(g,dt,inputs);}
 finally{tickVoidPrismSpin(g,samples,Math.max(0,Math.min(.05,(g.time||0)-before)));pruneHiveAcid(g);}
}
function tickTrainTestInternal(g,dt,inputs){
 resumeBoardDisplacementTutorials(g);
 inputs=releaseBoardInvitationInputs(g,inputs);
 if(tickBoardInvitation(g,inputs))return true;
 if(['play','won'].includes(g.phase)&&!g.trainTest?.preparing)advanceWardrobeClock(g,Math.max(0,Math.min(dt,.05)));
 tickSkiffOwnership(g,Math.min(dt,.05));
 if(!expeditionLayersActive(g)){
  try{return tickTrainTestLayer(g,dt,inputs);}
  finally{
   focusExpeditionLayer(g);
   tickInactiveLootScavengers(g);
   tickCinderWraithPursuit(g,Math.min(dt,.05),new Set(g.players.map(p=>expeditionSceneFor(g,p))));
  }
 }
 if(!['play','won'].includes(g.phase)||g.trainTest.preparing)return tickTrainTestLayer(g,dt,inputs);
 const elapsed=Math.max(0,Math.min(dt,.05));
 const scenes=new Map();
 for(const player of g.players){
  const key=expeditionSceneFor(g,player);
  if(!scenes.has(key))scenes.set(key,{room:expeditionRoom(g,player),twilight:expeditionReality(g,player),players:[]});
  scenes.get(key).players.push(player);
 }
 if(!scenes.size)return tickTrainTestLayer(g,dt,inputs);
 const ordered=[...scenes.values()].sort((a,b)=>Number(a.room!==null)-Number(b.room!==null));
 let primary=true;
 try{
  for(const scene of ordered)withExpeditionLayer(g,scene.room,()=>{
   const players=g.players.filter(player=>scene.players.includes(player)&&!tickTwilightConsumption(g,player,elapsed));
   if(!players.length)return;
   withExpeditionTravellers(g,players,()=>tickTrainTestLayer(g,dt,inputs,primary,true));
   primary=false;
   for(const player of players)if(player.hp<=0)tickTwilightConsumption(g,player,0);
  },scene.twilight);
 }finally{focusExpeditionLayer(g);}
 tickInactiveLootScavengers(g);
 tickCinderWraithPursuit(g,elapsed,new Set(scenes.keys()));
 if(['play','won'].includes(g.phase)&&!g.players.some(p=>p.hp>0))g.phase='lost';
 return true;
}

function tickFelixArcadeExplorer(g,p,dt,inputs,ashen=false){
 const t=g.trainTest,old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);
 const use=input.interact&&!old.interact;
 t.previous.set(p.id,{...input});
 if(p.hp<=0||p.lobbyDisconnected||(ashen?ashenDuelDown(g,p):arcadeExplorerOccupied(p))){
  p.moving=false;p.walking=false;p.moveSpeed=0;p.charge=0;p.attack=0;
  p.blocking=false;p.bowAiming=false;p.holdingPosition=false;p.swordChargeAim=false;
  delete p.queuedAttack;delete p.swordDash;delete p.swordStrike;delete p.swordFacing;
  clearSwordPolish(p);
  return;
 }
 const hive=hiveRoom(t.design.activeRoom),garden=flooZone(t.design.activeRoom)||(inGuildEndless(g)?{room:GUILD_ENDLESS_ROOM}:hive?{room:OLTHOI_HIVE_ROOM}:null);
 if(!ashen&&!garden&&tickArcadeSkeeBall(g,p,input,old,dt))return;
 observeFlooHearth(g,p,DISCOVERY_SHOP);
 if(input.inventory&&!old.inventory){if(p.ui)p.ui=null;else g.openInventory?.(p);}
 p.consumeInput=!!p.ui;if(hive)updateTrainWater(t,p);else p.swimming=false;delete p.underWildIce;
 p.groundHeight=0;p.trainGround=0;p.trainVisualLift=0;
 p.iceCoastingThisTick=false;p.iceGlide=false;p.iceSkating=false;p.iceSurface=false;
 tickEnergyBlade(g,p,dt);
 const swordPause=g.tickPlayerCombatTimers?.(p,dt,input)||0;
 g.tickHeroVitals?.(p,dt);
 if(p.ui){
  p.charge=0;p.moving=false;p.walking=false;p.moveSpeed=0;
  const replyWithInteract=!!(p.ui.flooHearth||p.ui.flooInvite||p.ui.ashenDuelMenu);
  if(!dispatchDialogueInput(g,p,input,old,replyWithInteract))for(const action of ['close','next','prev','down','up','panel','use','offhand','sockets','store','drop','dropOne','pick','split']){
   if(!p.ui)break;
   if(input[action]&&!old[action])g.inventoryAction?.(p,action);
  }
  return;
 }
 if(p.stun>0||p.frozen>0||p.sleeping>0){p.moving=false;p.walking=false;p.moveSpeed=0;return;}
 // Keep the ordinary storage lifecycle, including room movement and portal exit.
 if(!ashen&&(garden||!activeArcadeSeat(g,p))&&tickRailwayStoragePlayer(g,p,input,old,dt))return;
 if(use&&guildReturnPrompt(g,p)&&returnGuildChallenge(g,p,{beforeTravel:guildAshenBeforeTravel}))return;
 if(use&&(hive?interactOlthoiHive(g,p):ashen?(interactAshenDuel(g,p)||interactFlooHearth(g,p)):garden?startFlooTravel(g,p,DISCOVERY_SHOP):interactFelixArcade(g,p)))return;
 if(!ashen&&!garden&&tickArcadeSeat(g,p,input,input.jump&&!old.jump))return;
 if((input.loot&&!old.loot)||use)collectNearbyWorldLoot(g,p);
 if(input.controlCycle&&(!old.controlCycle||!!input.controlCycleReverse!==!!old.controlCycleReverse))cycleFollowerControl(g,p,input.controlCycleReverse?-1:1);
 const controlled=controlledFollower(g,p);
 // Same press/hold/release, aim and guard routines used by the ordinary Wild
 // Lands explorer. The arcade remains a safe, non-hostile practice room.
 updateAimFacing(p,input,controlled?(['golem','imp','fire_elemental','water_elemental','lion','tiger','panther','white_lion','snow_leopard','frost_lion'].includes(controlled.kind)||isSkeletalArcherKind(controlled.kind)&&itemKind(p.equipment?.hand1)==='bow'):undefined);
 p.bowAiming=!!(input.block&&hasAimWeapon(p));p.holdingPosition=!!input.holdPosition;
 updateBowAimBlend(p,input,dt);p.blocking=!!input.block&&!hasAimWeapon(p)&&!!equippedShield(p);
 g.tickWeaponInput?.(p,input,old,dt);
 if(input.potion&&!old.potion)g.usePotion?.(p);
 if(input.summon&&!old.summon)g.raiseSkeleton?.(p);
 if(input.trap)g.trap?.(p);
 const mx=clamp(input.x||0,-1,1),my=clamp(input.y||0,-1,1),norm=Math.max(1,Math.hypot(mx,my));
 p.walking=Math.hypot(mx,my)>0&&Math.hypot(mx,my)<.75;
 const motion=g.playerDashMotion?.(p,input,dt,mx/norm,my/norm,controlled)||{x:mx/norm,y:my/norm,speed:133};
 let speed=(p.bowAiming||p.holdingPosition||p.swordChargeAim||p.swordDash)?0:motion.speed;
 if(p.equipment?.feet==='wanderer_steps'&&t.time<p.explorerRushUntil)speed*=1.18;
 const swordProgress=1-(p.attack||0)/(p.attackDuration||.34);
 if(p.swordFacing&&p.attack>0){p.faceX=p.swordFacing.x;p.faceY=p.swordFacing.y;speed*=swordPause>0?0:swordProgress<.48?.48:.85;}
 if(input.jump&&!old.jump&&(!p.broomMount||isAstralSteed(p)))startJump(p);
 if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;
 if(!tickBroomFlight(g,p,dt,BROOM_HOVER_HEIGHT)&&(isAstralSteed(p)||!tickWingFlight(g,p,input,dt,0)))tickJump(p,dt,g);
 const stride=speed>0&&!p.dashTime&&!p.dashRecovery?jumpMotion(p,motion.x,motion.y,speed,dt):null;
 const before={x:p.x,y:p.y},stepBefore=p.step||0;
 g.moveActor(p,stride?.dx??motion.x*speed*dt,stride?.dy??motion.y*speed*dt);
 if(hive){const wasSwimming=p.swimming;updateTrainWater(t,p,before,controlled||p);if(wasSwimming!==p.swimming&&(p.swimming||hiveSurface(p.x,p.y)==='shallow'))splashOnWaterLanding(g,p,hiveSurface(p.x,p.y));if(tickSwimBreath(g,p,input,dt))return;}
 if(Math.hypot(motion.x,motion.y)>.1&&canTurnFromMovement(p,input)){p.faceX=motion.x/Math.hypot(motion.x,motion.y);p.faceY=motion.y/Math.hypot(motion.x,motion.y);}
 g.tickMeleeContact?.(p);syncControlledFollower(g,p,dt);
 if(controlled){tickFollowerAttack(g,controlled,dt);controlled.jumpHeight=p.jumpHeight;controlled.jumpVelocity=p.jumpVelocity;}
 const moved=Math.hypot(p.x-before.x,p.y-before.y);
 p.moving=moved>.02;p.moveSpeed=dt>0?moved/dt:0;p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';
 // moveActor advances the gait clock already. Use the original step here to
 // avoid the old double-stride animation in the arcade.
 p.step=stepBefore+moved*.13;
 p.locomotionTransition=null;delete p.playerFrame;delete p.poseTime;
 if(!p.ui)g.tickAutomaticLoot?.(p);
}

// Visiting the lobby leaves the expedition active and offers ordinary
// movement/inventory, Floo and the resume-only gameboard. No new-game action.
function tickLobbyVisitExplorer(g,p,dt,inputs){
 const t=g.trainTest,old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old),use=input.interact&&!old.interact;
 t.previous.set(p.id,{...input});
 if(p.hp<=0||p.lobbyDisconnected){p.moving=false;return;}
 observeFlooHearth(g,p,DISCOVERY_SHOP);
 if(input.inventory&&!old.inventory){if(p.ui)p.ui=null;else g.openInventory?.(p);}
 p.consumeInput=!!p.ui;p.charge=0;p.attack=0;p.swimming=false;delete p.underWildIce;
 p.groundHeight=0;p.trainGround=0;p.trainVisualLift=0;
 g.tickPlayerCombatTimers?.(p,dt);g.tickHeroVitals?.(p,dt);
 if(p.ui){
  p.moving=false;
  if(!dispatchDialogueInput(g,p,input,old,!!(p.ui.flooHearth||p.ui.flooInvite)))for(const action of ['close','next','prev','down','up','panel','use','offhand','sockets','store','drop','dropOne','pick','split']){
   if(!p.ui)break;if(input[action]&&!old[action])g.inventoryAction?.(p,action);
  }
  return;
 }
 if(p.stun>0||p.frozen>0||p.sleeping>0){p.moving=false;return;}
 if(tickRailwayStoragePlayer(g,p,input,old,dt))return;
 if(use){
  if(startFlooTravel(g,p,DISCOVERY_SHOP))return;
  if(startLobbyBoardResume(g,p,DISCOVERY_SHOP))return;
  if(nearLobbyVisitStation(p)&&typeof g.onChangeExplorer==='function'){g.onChangeExplorer(p);return;}
 }
 if(input.loot&&!old.loot)collectNearbyWorldLoot(g,p);
 if(input.potion&&!old.potion)g.usePotion?.(p);
 const x=clamp(input.x||0,-1,1),y=clamp(input.y||0,-1,1),n=Math.max(1,Math.hypot(x,y));
 p.walking=Math.hypot(x,y)>0&&Math.hypot(x,y)<.75;
 const before={x:p.x,y:p.y},step=p.step||0;
 g.moveActor(p,x/n*133*dt,y/n*133*dt);
 if(Math.hypot(x,y)>.1){p.faceX=x/Math.hypot(x,y);p.faceY=y/Math.hypot(x,y);}
 const moved=Math.hypot(p.x-before.x,p.y-before.y);p.moving=moved>.02;p.moveSpeed=dt>0?moved/dt:0;p.step=step+moved*.13;
 p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';p.locomotionTransition=null;delete p.playerFrame;delete p.poseTime;
 if(input.jump&&!old.jump)startJump(p);if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;tickJump(p,dt,g);
 if(!p.ui)g.tickAutomaticLoot?.(p);
}

function tickWardrobeExplorer(g,p,dt,inputs){
 releaseStaleWardrobeLucyDialogue(g,p);
 const t=g.trainTest,old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);
 const use=input.interact&&!old.interact;
 t.previous.set(p.id,{...input});
 if(p.hp<=0){p.moving=false;return;}
 if(input.inventory&&!old.inventory){if(p.ui)p.ui=null;else g.openInventory?.(p);}
 p.consumeInput=!!p.ui;p.charge=0;p.attack=0;p.swimming=false;delete p.underWildIce;p.groundHeight=0;p.trainGround=0;p.trainVisualLift=0;
 g.tickPlayerCombatTimers?.(p,dt);g.tickHeroVitals?.(p,dt);
 if(p.ui){
  p.moving=false;
  if(!dispatchDialogueInput(g,p,input,old,!!p.ui.wardrobeLucy))for(const action of ['close','next','prev','down','up','panel','use','offhand','sockets','store','drop','dropOne','pick','split']){
   if(!p.ui)break;
   if(input[action]&&!old[action])g.inventoryAction?.(p,action);
  }
  return;
 }
 if((input.loot&&!old.loot)&&interactWardrobeLoot(g,p))return;
 if(use&&interactWardrobePortal(g,p))return;
 const mx=clamp(input.x||0,-1,1),my=clamp(input.y||0,-1,1),norm=Math.max(1,Math.hypot(mx,my));
 p.walking=Math.hypot(mx,my)>0&&Math.hypot(mx,my)<.75;
 const motion=g.playerDashMotion?.(p,input,dt,mx/norm,my/norm)||{x:mx/norm,y:my/norm,speed:133};
 let speed=motion.speed;if(p.equipment?.feet==='wanderer_steps'&&t.time<p.explorerRushUntil)speed*=1.18;
 if(input.jump&&!old.jump)startJump(p);if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;tickJump(p,dt,g);
 const stride=!p.dashTime&&!p.dashRecovery?jumpMotion(p,motion.x,motion.y,speed,dt):null;
 const before={x:p.x,y:p.y};g.moveActor(p,stride?.dx??motion.x*speed*dt,stride?.dy??motion.y*speed*dt);
 const moved=Math.hypot(p.x-before.x,p.y-before.y);
 p.moving=moved>.02;p.moveSpeed=dt>0?moved/dt:0;p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';p.step=(p.step||0)+moved*.13;p.locomotionTransition=null;delete p.playerFrame;delete p.poseTime;
 if(Math.hypot(mx,my)>.1){p.faceX=mx/Math.hypot(mx,my);p.faceY=my/Math.hypot(mx,my);}
 if((input.loot&&!old.loot)||use)collectNearbyWorldLoot(g,p);
 if(!p.ui)g.tickAutomaticLoot?.(p);
}

function tickAlienCaveExplorer(g,p,dt,inputs){
  const t=g.trainTest,old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old),use=input.interact&&!old.interact;
  t.previous.set(p.id,{...input});if(p.hp<=0){p.moving=false;return;}
  if(input.inventory&&!old.inventory){if(p.ui)p.ui=null;else g.openInventory?.(p);}
  p.consumeInput=!!p.ui;p.charge=0;p.attack=0;p.trainGround=0;p.trainVisualLift=0;
  delete p.underWildIce;
  g.tickPlayerCombatTimers?.(p,dt);g.tickHeroVitals?.(p,dt);
  const depth=alienCaveSurface(p.x,p.y);p.swimming=depth==='water'&&!(p.jumpHeight>0);
  if(p.ui){
   p.moving=false;
   if(!dispatchDialogueInput(g,p,input,old,!!p.ui.alienCaveVisitor))for(const action of ['close','next','prev','down','up','panel','use','offhand','sockets','store','drop','dropOne','pick','split']){if(!p.ui)break;if(input[action]&&!old[action])g.inventoryAction?.(p,action);}
   tickSwimBreath(g,p,input,dt);return;
  }
  if(use&&interactAlienCave(g,p))return;
  if(!p.swimming){
   tickEnergyBlade(g,p,dt);
   if(input.attack&&!old.attack)activateEnergyBlade(g,p);
  }
  const mx=clamp(input.x||0,-1,1),my=clamp(input.y||0,-1,1),norm=Math.max(1,Math.hypot(mx,my));
  p.walking=Math.hypot(mx,my)>0&&Math.hypot(mx,my)<.75;
  const speed=p.swimming?74:depth==='shallow'?96:133,dx=mx/norm*speed*dt,dy=my/norm*speed*dt;
  if(input.jump&&!old.jump&&!p.swimming)startJump(p);if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;tickJump(p,dt,g);
  const before={x:p.x,y:p.y};
  // This enclosed scene uses its own exact cave contacts, never exterior
  // mountain slope or lake ice collision. Diagonal moves slide along walls.
  if(!alienCaveBlocked(g,p.x+dx,p.y,7,p))p.x+=dx;
  if(!alienCaveBlocked(g,p.x,p.y+dy,7,p))p.y+=dy;
  const moved=Math.hypot(p.x-before.x,p.y-before.y);
  p.moving=moved>.02;p.moveSpeed=dt>0?moved/dt:0;p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';p.step=(p.step||0)+moved*.13;p.locomotionTransition=null;
  delete p.playerFrame;delete p.poseTime;
  if(Math.hypot(mx,my)>.1){p.faceX=mx/norm;p.faceY=my/norm;}
  const was=p.swimming;p.swimming=alienCaveSurface(p.x,p.y)==='water'&&!(p.jumpHeight>0);
  if(!was&&p.swimming)splashOnWaterLanding(g,p,'water');
  tickSwimBreath(g,p,input,dt);
  if(input.loot&&!old.loot)collectNearbyWorldLoot(g,p);
  if(!p.ui)g.tickAutomaticLoot?.(p);
}
function tickTrainExplorer(g,p,dt,inputs,cs,atriumDropping,dismissedBoardPlayer){
 p.iceCoastingThisTick=false;p.iceGlide=false;p.iceSkating=false;p.iceSurface=false;
 const t=g.trainTest,d=t.design;
 syncWildIceWater(t,p,controlledFollower(g,p)||p);
 const old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);
 if(advanceVoidMazeFade(g,p,dt)){t.previous.set(p.id,{...input});return;}
 if(tickMireheartCaptive(g,p,dt,input,old)){t.previous.set(p.id,{...input});g.tickPlayerCombatTimers?.(p,dt);g.tickHeroVitals?.(p,dt);return;}
  if(input.interact&&!old.interact&&nearAlienEntrance(g,p)){t.previous.set(p.id,{...input});if(interactAlienCave(g,p))return;}
  const social=p.fate==='zombie'&&input.interact&&!old.interact&&/talk|speak|chat|greet|merchant|banker|conversation|shop|gringotts/i.test(trainPrompt(g,p)||'');
  const use=input.interact&&!old.interact&&!social&&!p.underWildIce;let jump=input.jump&&!old.jump;
  if(social)input.interact=false;
  t.previous.set(p.id,{...input});
  if(p.underWildIce){
   // Each new jump press only strikes when the swimmer has floated to the
   // underside of the ice; a deep diver must first release Dive and rise.
   // A held key cannot repeat.
   if(jump&&atWildIceCeiling(p,input)&&!p.ui&&!p.stun&&!p.rooted&&!p.sleeping&&hitNativeWildIceCeiling(t,p.x,p.y,cue=>g.onSound?.(cue,p)))delete p.underWildIce;
   input.jump=false;jump=false;input.dodge=false;p.dashTime=p.dashRecovery=0;
  }
  observeFlooHearth(g,p,DISCOVERY_SHOP);
  tickWhaleOcean(g,p,dt,{evade:jump&&!p.ui&&!p.stun&&!p.rooted&&!p.sleeping});
  if(whaleRoomStep(g,p,input,old,dt))return;
  if(whaleOceanCommitted(p)){p.moving=false;p.walking=false;p.moveSpeed=0;p.charge=0;return;}
 if(tickFishing(g,p,input,old,dt))return;
  if(atriumDropping||t.greyhavenAtriumDrop){p.moving=false;p.walking=false;p.charge=0;return;}
  if(input.inventory&&!old.inventory){if(p.ui)p.ui=null;else g.openInventory?.(p);}
  tickEnergyBlade(g,p,dt);
  if(p.trainRide){const ride=p.trainRide,car=cs[ride.car];if(car){p.trainVisualLift=20+car.z;const carried=trainRiderWorld(cs,ride);p.x=carried.x;p.y=carried.y;if(ride.seat){p.faceX=Math.cos(car.a+ride.facing);p.faceY=Math.sin(car.a+ride.facing);}}}
  p.consumeInput=!!p.ui;tickPlayerIce(p,dt);const swordPause=g.tickPlayerCombatTimers?.(p,dt,input)||0;g.tickHeroVitals?.(p,dt);
  if(p.sink>0||p.quicksandUnder||d.wildLands&&!d.activeRoom&&(t.activeTwilightReality?voidPyramidQuicksandAt(p.x,p.y):wildDesertQuicksandAt(p.x,p.y)))tickQuicksand(g,p,input,dt);
  if(tickTwilightFall(g,p,dt))return;
  if(tickHogwartsBalconyDrop(g,p))return;
  if(homesteadBoardHolds(g,p)||p.id===dismissedBoardPlayer||p.boardArrivalAt===t.time||
     tryFollowHomesteadBoard(g,p,{pressed:input.portal&&!old.portal,jumped:jump})){
   p.moving=false;p.walking=false;p.charge=0;return;
  }
  if(p.peakFlight&&(d.activeRoom||p.room||p.trainRide||p.pirateRide||p.hp<=0))delete p.peakFlight;
  if(p.peakFlight&&(!input.jump||(!hasFlightWings(p)&&!p.broomMount))){
   // Cliff faces have no standing surface. Glide down to the nearest safe
   // shelf on release, preserving the actual height at the point of release.
   const flight=p.peakFlight;
   delete p.peakFlight;
   if(mountainTerrainBlocked(d,p.x,p.y,10)){
    let best=Infinity,landing=flight.safe;
    for(let r=12;r<=840&&r<best;r+=12)for(let j=0;j<32;j++){
     const a=j*Math.PI/16,x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);
     if(mountainTerrainBlocked(d,x,y,12)||mountainHeight(d,x,y)>flight.altitude)continue;
     if(!mountainLand(x,y)&&railwaySurface(d,x,y)!=='water')continue;
     best=r;landing=[x,y];break;
    }
    beginMountainDescent(d,p,{id:'nearby-trail-drop',landing,duration:Math.max(.55,Math.hypot(p.x-landing[0],p.y-landing[1])/240),walked:true,water:!mountainLand(...landing)});
    p.mountainDescent.z=(p.trainGround||0)+(p.jumpHeight||0);p.wingHover=false;
   }
  }
  if(p.mountainDescent&&advanceMountainDescent(g,p,dt)){
   if(!p.mountainDescent){
    updateTrainWater(t,p);
    if(p.swimming){
     splashOnWaterLanding(g,p);
     tickSwimBreath(g,p,input,dt);
    }
   }
   p.trainVisualLift=p.trainGround;return;
  }
  if(p.ui?.iriDream&&!validIriDreamDialogue(g,p)){p.ui=null;p.consumeInput=false;}
  if(p.ui?.brinebell&&!validBrinebellDialogue(g,p)){p.ui=null;p.consumeInput=false;}
  if(p.ui){
   p.charge=0;p.moving=false;
   if(p.ui.hockeyCoach)tickHockeyCoachDialogue(g,p);
   if(p.ui?.trainTicketStation)tickTrainTicketDialogue(g,p);
   if(p.ui?.trainConductor)tickTrainConductorDialogue(g,p);
   if(p.ui?.borginHeart&&!validBorginDialogue(g,p))p.ui=null;
   if(p.ui?.geometryClass&&!validGeometryDialogue(g,p))p.ui=null;
   if(p.ui?.hogwartsCrystal&&!validDivinationCrystalReading(g,p))p.ui=null;
   if(p.ui?.shrineVisitor&&!validShrineVisitorDialogue(g,p))p.ui=null;
   if(!p.ui)return;
   if(p.ui.trainStudentGift&&(!p.trainRide||t.derailed))p.ui=null;
   else{
    const replyWithInteract=p.ui.boardDisplacementTutorial||Number.isInteger(p.ui.museumExhibit)||(p.ui.hockeyCoach||p.ui.wardrobeTumnus||p.ui.shrineVisitor||p.ui.brinebell||p.ui.reedwatch||p.ui.nothingIslandNpc||p.ui.trainTicketStation||p.ui.trainConductor||p.ui.trainStudentGift||p.ui.alleyResident||p.ui.nocturneSpiderMerchant||p.ui.nocturneDarkWizard||p.ui.borginHeart||p.ui.gringotts||p.ui.bellglassDivination||p.ui.lupin||p.ui.pirateCrew||p.ui.bayouGoblin||p.ui.hogsmeadeNpc||p.ui.flooHearth||p.ui.flooInvite||p.ui.mysteryVisitor||p.ui.scoobyMystery||p.ui.castleResident||p.ui.greyhavenCast||p.ui.lagoonMermaid||p.ui.hogwartsResident||p.ui.hogwartsPortrait||p.ui.geometryClass||p.ui.hogwartsCrystal||p.ui.hogwartsDuelMenu);
    if(!dispatchDialogueInput(g,p,input,old,!!replyWithInteract))for(const action of ['close','next','prev','down','up','panel','use','offhand','sockets','store','drop','dropOne','pick','split']){
     if(!p.ui)break;
     if(input[action]&&!old[action])g.inventoryAction?.(p,action);
    }
   }
   if(p.northernAquarium&&p.swimming)tickNorthernAquariumScene(g,p,input,old,dt);
   else if(p.underWildIce&&p.swimming)tickSwimBreath(g,p,input,dt);
   return;
  }
  if(tickGreenhouseWater(g,p,input,use,dt))return;
  if(tickMapleTeam(g,p,input,old,dt))return;
  if(tickFreeRide(g,p,input,old,dt))return;
  if(tickBrinebellBoatPlayer(g,p,input,old,dt))return;
  if(tickNothingDesktopPlayer(g,p,input,old,dt)||tickMoonwalk(g,p,dt))return;
  if(tickNorthernSwimmer(g,p,cs,dt))return;
  if(tickNorthernAquariumScene(g,p,input,old,dt,()=>aquariumInteraction(g,p,cs,trainInteriorBlocked),()=>tryStrikeNorthernSquid(g,p,input,old)))return;
  if(tryEnterNorthernTunnel(g,p,input,use))return;
  if(p.room&&g.portals.some(d=>d.id===p.room&&d.temple)){
   if(p.hp<=0){g.leaveRoom(p,true);return;}
   p.previousInput=old;templeRoomStep(g,p,input,dt);p.previousInput={...input};return;
  }
  if(tickRailwayStoragePlayer(g,p,input,old,dt))return;
  let r=p.trainRide,c=r?cs[r.car]:null;const locomotionStep=p.step||0,motionStart=r?{car:r.car,x:r.x,y:r.y,gangway:!!r.gangway}:{x:p.x,y:p.y};let mx=clamp(input.x||0,-1,1),my=clamp(input.y||0,-1,1);const norm=Math.max(1,Math.hypot(mx,my));
  if(tickRvClimb(g,p,dt))return;
  if(p.rvCabin&&tickCabin(g,p,input,dt)){
   if(use||jump&&p.rvRest)interactHouseVehicle(g,p);
   return;
  }
  if(tickShop(g,p,input,use,dt))return;
  if((onCourt(t)||t.finalGame?.homeRides?.length||hasYardActivity(g,p))&&tickYard(g,p,input,use,jump,dt,(x,y,height=0)=>trainWorldBlocked(g,x,y,8,false,false,height,false,p)))return;
  if(usingToilet(g,p)||tickCourtSeat(g,p,input,use,jump)||tickCampLog(g,p,input,use,jump)||tickGardenBench(g,p,input,use,jump)||tickGeometrySeat(g,p,input,use,jump)||tickDivinationSeat(g,p,input,use,jump)||tickLibrarySeat(g,p,input,use,jump)||tickHouseSeat(g,p,input,use,jump))return;
  if(p.hp<=0){p.moving=false;return;}
  if(onCourt(t))shockContact(g,p);
  if(isCharmed(p)){tickCharmedPlayer(g,p,dt);return;}
  if(p.stun>0||p.frozen>0||p.sleeping>0){p.moving=false;return;}
  // The exit portal's broad reach overlaps the shrine. Honor the visible
  // conversation/journal prompt before attempting to leave the Shadow Realm.
  if(use&&!(p.jumpHeight>0)&&(nearShrineLedger(g,p)||nearShrineVisitor(g,p))&&trainInteraction(g,p,cs))return;
  if(use&&!(p.jumpHeight>0)&&interactShadowGate(g,p))return true;
  if(use&&twilightPyramidCanEnter(g,p)&&interactTwilightPyramid(g,p))return true;
  tickRedwoodGuide(t,p,dt);
  if(tickCastleSeat(g,p,input,old))return;
  if(beginHogwartsBalconyDrop(g,p,mx,my,jump))return;
  if(d.wildLands&&(tickGreyhavenStablePlayer(g,p,input,old,dt)||tickGreyhavenOutlawPlayer(g,p,input,old,dt)))return;
  if(!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.room&&!p.broomMount&&!p.wingHover&&
     beginCastleAtriumDrop(g,p,mx,my,jump))return;
  if(jump&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.room&&!p.broomMount&&!p.wingHover){
   const ledge=mountainDescentLaunch(d,p,mx,my);
   if(ledge&&!hasFlightWings(p)&&startJump(p)){
    beginMountainDescent(d,p,ledge);advanceMountainDescent(g,p,dt);p.trainVisualLift=p.trainGround;
    return;
   }
  }
  if(tickHovercarPlayer(g,p,input,use,dt)||tickWildHomesteadVehicle(g,p,input,old,dt,use))return;
  const pick=input.loot&&!old.loot,onRedwood=redwoodCanopyActive(t,p);
  const picked=!trainCombatSheltered(g,p)&&!onRedwood&&(pick?collectNearbyWorldLoot(g,p):use&&!campLogPrompt(g,p)&&!atSleepTent(g,p)&&!nearbyCampsite(g,p)&&!hollowCampPrompt(g,p)&&!beachPrompt(g,p)&&!nearbyAlleyTreat(g,p)&&!nearbyStationTreat(t,p)&&collectNearbyWorldLoot(g,p,true));
  if(input.controlCycle&&(!old.controlCycle||!!input.controlCycleReverse!==!!old.controlCycleReverse)&&!p.trainRide)cycleFollowerControl(g,p,input.controlCycleReverse?-1:1);const controlled=controlledFollower(g,p);
  if(beholderPetFlies(controlled)){p.swimming=false;p.underBridge=false;p.diveDepth=0;}
  updateAimFacing(p,input,controlled?(['golem','imp','fire_elemental','water_elemental','lion','tiger','panther','white_lion','snow_leopard','frost_lion'].includes(controlled.kind)||isSkeletalArcherKind(controlled.kind)&&itemKind(p.equipment?.hand1)==='bow'):undefined);p.bowAiming=!!(input.block&&hasAimWeapon(p)&&!p.swimming&&!r?.seat&&!r?.driving);p.holdingPosition=!!input.holdPosition;updateBowAimBlend(p,input,dt);p.blocking=!!input.block&&!hasAimWeapon(p)&&!!equippedShield(p);
  if(input.bait&&!old.bait&&d.wildLands&&!d.activeRoom&&!r&&!p.pirateRide&&!controlled&&!p.room)g.throwBait(p);
  tryStrikeNorthernSquid(g,p,input,old);
  if(!r?.seat&&!r?.driving){if(!trainCombatSheltered(g,p)){g.tickWeaponInput?.(p,input,old,dt);if(input.summon&&!old.summon)g.raiseSkeleton?.(p);if(input.trap)g.trap?.(p);}else p.charge=0;if(input.potion&&!old.potion)g.usePotion?.(p);}else p.charge=0;
  // Diving clears weapon charge every frame. A net can still scoop a nearby
  // coastal critter on release without enabling underwater weapon attacks.
  if(p.swimming&&p.diveDepth>.12&&old.attack&&!input.attack&&[p.equipment?.hand1,p.equipment?.hand2].includes('critter_net')&&
   catchableWildCoastalCritter(g,p))g.attack?.(p);
  p.walking=Math.hypot(mx,my)>0&&Math.hypot(mx,my)<.75;const motion=g.playerDashMotion?.(p,r?.seat||r?.driving?{...input,dodge:false}:input,dt,mx/norm,my/norm,controlled)||{x:mx/norm,y:my/norm,speed:133};mx=motion.x;my=motion.y;let moveScale=(p.bowAiming||p.holdingPosition||p.swordChargeAim||p.swordDash)?0:motion.speed;if(p.equipment?.feet==='wanderer_steps'&&t.time<p.explorerRushUntil)moveScale*=1.18;const swordProgress=1-(p.attack||0)/(p.attackDuration||.34);if(p.swordFacing&&p.attack>0){p.faceX=p.swordFacing.x;p.faceY=p.swordFacing.y;moveScale*=swordPause>0?0:swordProgress<.48?.48:.85;}
  if(onRedwood&&moveRedwoodCanopy(g,p,input,old,dt,mx,my,moveScale)){
   if(use&&!p.jumpHeight)trainInteraction(g,p,cs);
   g.tickMeleeContact?.(p);syncControlledFollower(g,p,dt);
   return;
  }
  if(d.activeRoom==='castle-greyhaven-1'&&!jump&&!controlled&&moveScale>0)pushCellarCrates(g,p,mx,my,dt,cue);
  const jumpBeforeMovement=p.jumpHeight||0,landBeforeMovement=p.landTime||0;
  const astralSteed=isAstralSteed(p);
  if(!p.pirateRide||p.pirateRide.level==='deck'){
   if(jump&&(!p.broomMount||astralSteed)){
    const underDeck=p.underBridge||p.swimming&&railwayTravelSurface(d,p.x,p.y)!=='grass'&&
     (bridgeSupportAt(t,p.x,p.y)||stationDeckAt(d,p.x,p.y)>0||castleBridgeSupport(t,p.x,p.y)>0||
      d.wildLands&&!d.activeRoom&&greyhavenDuelDeckAt(p.x,p.y)>0||homesteadSpringboardAt(d,p.x,p.y));
    if(r?.seat)stand(t,c,r);
    else if(r?.driving){delete r.driving;t.driver=null;mx=my=0;notice(t,'Controls released. Steam setting held.');}
    else if(!underDeck){
     const springboard=springboardForTakeoff(d,p);
     const lagoonHop=lagoonHopFrom(t,p);
     if(startJump(p)){
      if(lagoonHop){p.lagoonHop=true;p.jumpVelocity=p.jumpLaunchVelocity=Math.max(p.jumpVelocity,410);}
      const shoreImpulse=!p.pirateRide&&pirateShoreJumpImpulse(g,p);
      if(shoreImpulse>p.jumpVelocity)p.jumpVelocity=p.jumpLaunchVelocity=shoreImpulse;
      if(astralSteed)p.broomMount.longJump=false;
      else if(springboard)launchHomesteadDive(g,p,springboard,mx,my);
     }
    }
   }
   if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;
   if(input.jump&&d.wildLands&&!d.activeRoom&&!p.trainRide&&!p.pirateRide&&!astralSteed&&(hasFlightWings(p)||p.broomMount)){
    const z=mountainHeight(d,p.x,p.y);
    if(z>=159){
     p.peakFlight??={altitude:0};
     p.peakFlight.altitude=Math.max(p.peakFlight.altitude,z+42);
     p.peakFlight.safe=[p.x,p.y];
     p.trainGround=z;
    }
   }
   const hover=Math.max(broomTrainHover(p,cs,input.jump),(p.peakFlight?.altitude||0)-(p.trainGround||0));
   if(p.pirateRide||!tickBroomFlight(g,p,dt,hover)&&(astralSteed||!tickWingFlight(g,p,input,dt,0)))tickJump(p,dt,g);
  }
  // tickJump reaches contact only once per airtime. The world foot, before
  // this frame's horizontal displacement, owns the shared fatigue tile.
  if(jumpBeforeMovement>0&&!p.jumpHeight&&p.landTime>0&&!p.swimming&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.room&&!p.groundHeight)
   hitNativeWildIce(t,p.x,p.y,cue=>g.onSound?.(cue,p));
  if(moveScale>0&&!p.dashTime&&!p.dashRecovery){const stride=jumpMotion(p,mx,my,moveScale,dt);if(stride){mx=stride.dx/(moveScale*dt);my=stride.dy/(moveScale*dt);}}
  const aboardShip=!!p.pirateRide;
  if(aboardShip)tickPirateShipPlayer(g,p,{x:mx*moveScale,y:my*moveScale},dt,use&&!picked);
  else if(r){
   if(r.driving){
    const signal=trainCabSignal(input,old);
    if(input.dodge&&!old.dodge&&signal!=='bell')emergencyTrainBrake(g,p,c);
    if(t.engine&&!t.emergencyBrake)t.throttle=clamp(t.throttle-clamp(input.y||0,-1,1)*dt*.4,0,1);
    if(signal==='bell'&&t.time>=(t.bellUntil||0)){ringTrainBell(g,c);t.bellUntil=t.time+.5;}
    else if(signal==='whistle'&&t.speed>3&&t.time>(t.whistleUntil||0)){cue(g,'whistle',c);t.whistleUntil=t.time+2;}
   }
   else if(!r.seat){const dx=(Math.cos(c.a)*mx+Math.sin(c.a)*my)*moveScale*dt,dy=(-Math.sin(c.a)*mx+Math.cos(c.a)*my)*moveScale*dt;
    if(r.gangway){const [from,to]=trainGangwayEnds(cs,r),length=Math.max(1,dist(from,to)),axis={x:(to.x-from.x)/length,y:(to.y-from.y)/length};r.gangway.progress+=(mx*axis.x+my*axis.y)*moveScale*dt/length;r.y=clamp(r.y+dy,-10,10);if(r.gangway.progress>=1){const direction=r.gangway.direction;r.car=r.gangway.to;c=cs[r.car];r.x=-direction*(c.length/2-14);delete r.gangway;}else if(r.gangway.progress<=0){r.x=r.gangway.direction*(c.length/2-14);delete r.gangway;}}
    else{const wanted=r.x+dx,direction=Math.sign(wanted),nextIndex=r.car+(direction>0?-1:1),next=cs[nextIndex];
     if(next&&Math.abs(wanted)>c.length/2-14&&Math.abs(r.y)<12){const overshoot=Math.abs(wanted)-(c.length/2-14);r.x=direction*(c.length/2-14);r.gangway={to:nextIndex,direction,progress:0};const [a,b]=trainGangwayEnds(cs,r);r.gangway.progress=Math.min(1,overshoot/Math.max(1,dist(a,b)));}
     else if(!next&&dx<0&&wanted< -c.length/2&&rearDoorway(c,r.y+dy)&&rearDoorway(c,r.y)){
      // Validate both ends of a diagonal step; blocked landings keep the rider aboard.
      leaveCabooseRear(g,p,c,r,r.y+dy);r=p.trainRide;if(!r)c=null;
     }
     else{const outward=Math.sign(r.y||dy)*dy>0,edge=Math.abs(r.y+dy)>c.width/2,doorway=trainSideDoorway(c,r.x),clearsWall=(p.jumpHeight||p.groundHeight||0)>=trainSideWallHeight(c);
      if(outward&&edge&&(doorway||clearsWall)){r.y+=dy;leaveTrainCar(g,p,c,r);r=null;c=null;}else walkInside(t,c,r,dx,dy,p.jumpHeight||p.groundHeight||0);}
    }
   }
   if(use&&!picked&&p.trainRide&&!p.trainRide.gangway&&!trainInteraction(g,p,cs)&&!trainCombatSheltered(g,p))collectNearbyWorldLoot(g,p);
   if(p.northernTunnel)return;
   r=p.trainRide;if(r){c=cs[r.car];const q=trainRiderWorld(cs,r);p.x=q.x;p.y=q.y;p.moving=!r.seat&&!r.driving&&Math.hypot(mx,my)>.1;p.moveSpeed=p.moving?105:0;if(r.seat){p.faceX=Math.cos(c.a+r.facing);p.faceY=Math.sin(c.a+r.facing);}else if(p.moving&&canTurnFromMovement(p,input)){p.faceX=mx/(Math.hypot(mx,my)||1);p.faceY=my/(Math.hypot(mx,my)||1);}}
  }else{
   const previous={x:p.x,y:p.y,jumpHeight:jumpBeforeMovement};
   const motion=guideTrainApproach(g,t,p,cs,nativeWildIceMotion(g,p,mx,my,moveScale,dt),dt);
   const stride=Math.hypot(motion.dx,motion.dy);
   const fall=stride>0&&!p.room&&!p.vehicleId&&!p.swimming&&!p.broomMount&&!p.wingHover&&
    mountainDescentLaunch(d,p,motion.dx/stride,motion.dy/stride,stride);
   if(fall){
    beginMountainDescent(d,p,fall);advanceMountainDescent(g,p,dt);p.trainVisualLift=p.trainGround;
    return;
   }
   const moved=g.moveActor(p,motion.dx,motion.dy);
   if(beginVoidMazeFade(g,p,previous.x,previous.y))return;
   const iceCoast=p.iceGlide;if(p.iceSurface)trackIceStride(g,p,previous.x,previous.y,nativeIceAt(t,p.x,p.y));
   // Preserve the coast pose for final distance-based locomotion aggregation.
   p.iceCoastingThisTick=iceCoast;
   if(tryFollowHomesteadBoard(g,p)){p.moving=false;p.walking=false;p.charge=0;return;}
   if(stride>.05&&!moved&&d.activeRoom)recoverEmbeddedHogwartsWalker(g,p);
   if(!onCourt(t)&&(beginNothingRiftDrop(g,p,previous)||beginNothingDrop(g,p,previous)||tickTwilightCrossing(g,p,previous,dt)))return;
   const wasOnSpringboard=!!p.divingBoardSupport;
   syncHomesteadSpringboard(d,p,previous);
   syncFloatingPlatform(g,p);
   if(wasOnSpringboard&&!p.divingBoardSupport&&!p.jumpHeight&&p.groundHeight>0)tickJump(p,0,g);
   const shipBoarded=jumpOntoPirateDeck(g,p)||stepOntoPiratePlank(g,p,previous);
   if(!shipBoarded){
    updateTrainWater(t,p,previous,controlled||p);
    if(p.swimming&&isAstralSteed(p))dismountBroom(g,p);
    const boardSplash=finishHomesteadDive(g,p,previous);
    const landed=!p.jumpHeight&&p.landTime>0&&(jumpBeforeMovement>0||p.landTime>landBeforeMovement);
    const water=landed&&!beholderPetFlies(controlled)&&waterLandingDepth(g,p);
    if(water&&!boardSplash)splashOnWaterLanding(g,p,water);
   }
   const boarded=shipBoarded||(!onCourt(t)&&tryBoardTrain(g,p,cs,previous));
   if(!boarded&&!onCourt(t))separateCarExterior(p,cs);
   p.moving=Math.hypot(mx,my)>.1;p.moveSpeed=p.moving?145:0;if(p.moving&&canTurnFromMovement(p,input)){p.faceX=mx/(Math.hypot(mx,my)||1);p.faceY=my/(Math.hypot(mx,my)||1);}
   if(!boarded){
    if(use&&!picked&&(!(p.jumpHeight>0)||twilightPyramidCanEnter(g,p))){
     const room=d.activeRoom;
     if(!trainInteraction(g,p,cs)&&!collectNearbyWorldLoot(g,p))castFishing(g,p);
     if(d.activeRoom!==room)return true;
    }
   }
  }
  if(p.courtSeat||p.gardenBench||activeGeometrySeat(g,p)||activeDivinationSeat(g,p)||activeLibrarySeat(g,p)||activeHouseSeat(g,p))return;
  if(!p.trainRide&&!p.pirateRide){p.trainVisualLift=p.trainGround||0;if(tickSwimBreath(g,p,input,dt))return true;if(tryAquariumDive(g,p,input,dt))return;}
  if(!trainCombatSheltered(g,p))g.tickMeleeContact?.(p);syncControlledFollower(g,p,dt);if(controlled){if(!trainCombatSheltered(g,p))tickFollowerAttack(g,controlled,dt);controlled.jumpHeight=p.jumpHeight;controlled.jumpVelocity=p.jumpVelocity;if(controlled.kind==='scooby_doo')controlled.jumpAge=p.jumpAge;}if(!p.ui&&!trainCombatSheltered(g,p))g.tickAutomaticLoot?.(p);
  if(!aboardShip&&!p.pirateRide){const end=p.trainRide,travel=end?(motionStart.car===end.car?Math.hypot(end.x-motionStart.x,end.y-motionStart.y):0):motionStart.car===undefined?Math.hypot(p.x-motionStart.x,p.y-motionStart.y):0;p.moving=(end?.gangway?Math.hypot(mx,my)>.1:travel>.02)&&!end?.seat&&!end?.driving&&!p.iceCoastingThisTick;if(p.iceCoastingThisTick)p.walking=false;p.step=p.iceCoastingThisTick?locomotionStep:locomotionStep+(end?.gangway||motionStart.gangway?Math.hypot(mx,my)*moveScale*dt:travel)*.13;p.moveSpeed=dt>0?travel/dt:0;p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';p.locomotionTransition=null;delete p.playerFrame;delete p.poseTime;}
}

function advanceTrainService(g,dt){
 const t=g.trainTest,d=t.design,previousDistance=t.distance,previousRoute=t.route,previousEngine=trainCarsForService(t)[0];
 if(t.driver&&!g.players.some(p=>p.id===t.driver&&p.trainRide?.driving&&onCurrentRailService(t,p.trainRide)))t.driver=null;
 if(t.railServiceState&&t.serviceDepartAt!=null&&t.time>=t.serviceDepartAt&&!t.driver&&!t.railwayTicket&&!t.derailed&&!t.emergencyBrake){
  if(!t.engine){t.engine=true;t.throttle=.40;}
  delete t.serviceDepartAt;
 }
 const previousSpeed=t.speed,ticketApproach=advanceRailwayTicket(g,dt);
 let delta=t.speed-previousSpeed;
 if(!ticketApproach){
  const target=unattendedTrainSpeed(g,dt);
  delta=clamp(target-t.speed,-trainBrakingPower(t)*dt,d.acceleration*dt);
  t.speed=Math.max(0,t.speed+delta);t.distance+=t.speed*dt;
  if(finishUnattendedStop(g)&&t.railServiceState&&!t.lastStationStop?.requested)t.serviceDepartAt=t.time+12;
 }
 recordTrainCombatMotion(t);
 if(!t.railServiceState)tickTrainJunction(t,ticketApproach?t.distance-previousDistance:Math.max(0,t.speed*dt));
 tickTrainBridgeWater(g,dt,previousDistance);
 if(ticketApproach)finishRailwayTicket(g);
 const cs=trainCarsForService(t);
 if(!trainServiceHasNearbyExplorer(g,cs)&&t.particles?.length)t.particles=[];
 if(!t.railServiceState||!d.activeRoom){
  tickTrainConductor(g,cs,dt,trainInteriorBlocked);tickChocolateFrogs(g,dt);
  tickTrainImpacts(g,previousEngine,cs[0]);
 }
 t.audioEngine=cs[0];tickTrainJourney(g,dt,previousDistance,previousRoute,cs[0]);
 if(previousSpeed<=2&&t.speed>2){
  (t.departureBeatByService??={})[t.railService||'main']=t.time;
  cue(g,'coupler',cs[0]);
 }
 if(t.speed>2&&t.time>(t.nextChuff||0)){cue(g,'chuff',cs[0]);t.nextChuff=t.time+Math.max(.09,26/(t.speed+25));}
 if(t.speed>12&&t.time>(t.nextClack||0)){cue(g,'clack',cs[2]);t.nextClack=t.time+Math.max(.16,65/t.speed);}
 return {cs,delta};
}

function advanceNativeTrainServices(g,dt){
 const t=g.trainTest;
 if(!t.railServiceState)return {A:advanceTrainService(g,dt)};
 return Object.fromEntries(RAILWAY_SERVICES.map(id=>[id,withRailService(t,id,()=>advanceTrainService(g,dt))]));
}

function tickTrainTestLayer(g,dt,inputs,primary=true,partitioned=false){
 if(inBankLockboxes(g)){
  const t=g.trainTest,before=t.time;
  const elapsed=Math.max(0,Math.min(dt,.05));
  const result=tickBankLockboxes(g,elapsed,inputs,playerInput,primary);
  tickActorBurns(g,elapsed);
  tickPlayerPoison(g,elapsed);
  if(primary&&t.railServiceState&&t.time>before)advanceNativeTrainServices(g,t.time-before);
  return result;
 }
 if(inDiagonArena(g)||inQuidditch(g)){
  const t=g.trainTest,previousTime=t.time;
  const result=inDiagonArena(g)?tickDiagonArena(g,dt,inputs):tickQuidditchScene(g,dt,inputs);
  if(!primary){g.time-=Math.max(0,t.time-previousTime);t.time=previousTime;}
  tickActorBurns(g,Math.max(0,Math.min(dt,.05)));
  tickPlayerPoison(g,Math.max(0,Math.min(dt,.05)));
  if(primary&&t.time>previousTime){
   const elapsed=t.time-previousTime;
   tickNightCycle(g,elapsed);
   tickRailwaySalvage(g,elapsed,inputs);
  }
  if(primary&&t.railServiceState&&t.time>previousTime)advanceNativeTrainServices(g,t.time-previousTime);
  else if(t.railwayTicket&&t.time>previousTime){
   const previousDistance=t.distance,previousRoute=t.route,elapsed=t.time-previousTime;
   if(advanceRailwayTicket(g,elapsed)){
    tickTrainJunction(t,t.distance-previousDistance);tickTrainBridgeWater(g,elapsed,previousDistance);finishRailwayTicket(g);
    tickTrainJourney(g,elapsed,previousDistance,previousRoute,trainCars(t)[0]);
   }
  }
  return result;
 }
 const t=g.trainTest;if(!t)return false;const costs={};let markTime=performance.now();const mark=name=>{const now=performance.now();costs[name]=now-markTime;markTime=now;};syncStationAssets(g);mark('station-assets');if(inDiagon(g))g.house={walls:[],doors:[],furniture:[],floors:[],pools:[],vehicles:[]};if(t.preparing)return true;if(!['play','won'].includes(g.phase))return true;dt=Math.max(0,Math.min(dt,.05));
 if(primary){t.time+=dt;g.time+=dt;if(t.design.wildLands){tickNightCycle(g,dt);tendCemetery(t,dt,daylight(g)<.5,g.sky.elapsed);}else if(g.sky)g.sky.elapsed=(g.sky.elapsed+dt)%480;}
 if(primary&&onCourt(t))tickVisits(g,dt);
 if(primary&&onCourt(t))advanceResidents(g,(x,y)=>trainWorldBlocked(g,x,y,7));
 const d=t.design;
 if(d.activeRoom===ASHEN_ROOM){
  g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  if(tickAlley(g,dt))return true;
  for(const p of g.players){if(inAshenRoom(g,p))tickFelixArcadeExplorer(g,p,dt,inputs,true);if(d.activeRoom!==ASHEN_ROOM)break;}
  if(d.activeRoom===ASHEN_ROOM){g.tickProjectiles?.(dt);tickAshenDuel(g,dt);g.effects=expireEffects(g.effects||[],dt);for(const trap of g.traps||[])trap.life-=dt;g.traps=(g.traps||[]).filter(f=>f.life>0);}
  return true;
 }
 const hive=hiveRoom(d.activeRoom),endless=inGuildEndless(g),garden=flooZone(d.activeRoom)||(endless?{room:GUILD_ENDLESS_ROOM}:hive?{room:OLTHOI_HIVE_ROOM}:null);
 if(garden){
  g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  if(tickAlley(g,dt))return true;
  if(hive)tickOlthoiHiveColony(g,dt);else if(!endless)seedFlooZone(g,garden);
  if(garden.room==='moonblossom-sanctum')tickMoonblossomStalkerPopulation(g,dt);
  tickPortalClosures(g,dt,g.portals.filter(door=>door.railwayScene===garden.room&&privateStoragePortal(door)));
  tickCharmStatuses(g,dt);g.tickWorldLoot?.(dt);
  for(const p of g.players){
   if(inWhale(p)){const old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);t.previous.set(p.id,{...input});observeFlooHearth(g,p,DISCOVERY_SHOP);whaleRoomStep(g,p,input,old,dt);}
   else tickFelixArcadeExplorer(g,p,dt,inputs);
   if(d.activeRoom!==garden.room)break;
  }
  if(d.activeRoom===garden.room){
   const follow=(owner,pet)=>!!tickFlooCompanion(g,owner,pet);
   tickPetRoster(g);tickGhosts(g,dt);tickHunterPets(g,dt,inputs,follow);tickStationOwls(g,dt,follow);
   g.tickProjectiles?.(dt);g.tickCombatActors?.(dt);if(hive)patrolOlthoiHive(g,dt);if(garden.room==='moonblossom-sanctum')tickHiveAcid(g);tickActorBurns(g,dt);tickPlayerPoison(g,dt);
   if(endless){tickGuildEndless(g,dt);if(!inGuildEndless(g))return true;}
   g.effects=expireEffects(g.effects||[],dt);for(const trap of g.traps||[])trap.life-=dt;
   g.traps=(g.traps||[]).filter(f=>f.life>0);
  }
  return true;
 }
 if(d.activeRoom===LOBBY_VISIT_ROOM){
  g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  if(tickAlley(g,dt))return true;
  tickPortalClosures(g,dt,g.portals.filter(door=>door.railwayScene===LOBBY_VISIT_ROOM&&privateStoragePortal(door)));
  g.tickWorldLoot?.(dt);
  for(const p of g.players){
   if(inWhale(p)){const old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);t.previous.set(p.id,{...input});observeFlooHearth(g,p,DISCOVERY_SHOP);whaleRoomStep(g,p,input,old,dt);}
   else tickLobbyVisitExplorer(g,p,dt,inputs);
   if(d.activeRoom!==LOBBY_VISIT_ROOM)break;
  }
  if(d.activeRoom===LOBBY_VISIT_ROOM){
   const follow=(owner,pet)=>!!tickFlooCompanion(g,owner,pet);
   tickPetRoster(g);tickGhosts(g,dt);tickHunterPets(g,dt,inputs,follow);tickStationOwls(g,dt,follow);
   g.effects=expireEffects(g.effects||[],dt);
  }
  return true;
 }
 if(d.activeRoom===FELIX_ARCADE_ROOM){
  g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  // Standard Floo transfer/invites still advance inside the otherwise
  // isolated arcade. Do not run wild encounters or surface terrain here.
  if(tickAlley(g,dt))return true;
  tickPortalClosures(g,dt,g.portals.filter(door=>door.railwayScene===FELIX_ARCADE_ROOM&&privateStoragePortal(door)));
  tickCharmStatuses(g,dt);g.tickWorldLoot?.(dt);
  for(const p of g.players){
   // The whale is a self-contained player room over the expedition layer.
   // A Floo visitor can retain the arcade as their return scene; do not tick
   // that visitor as an arcade explorer or the opaque arrival fade never clears.
   if(inWhale(p)){const old=t.previous.get(p.id)||{},input=trainPlayerInput(g,p,inputs,old);t.previous.set(p.id,{...input});observeFlooHearth(g,p,DISCOVERY_SHOP);whaleRoomStep(g,p,input,old,dt);}
   else if(inFelixArcade(g,p)||g.portals.some(door=>door.id===p.room&&door.railwayScene===FELIX_ARCADE_ROOM&&privateStoragePortal(door)))tickFelixArcadeExplorer(g,p,dt,inputs);
   if(d.activeRoom!==FELIX_ARCADE_ROOM)break;
  }
  if(d.activeRoom===FELIX_ARCADE_ROOM){
   tickFelixArcadeResident(g,dt);
   const follow=(owner,pet)=>!!tickFlooCompanion(g,owner,pet);
   tickPetRoster(g);tickGhosts(g,dt);tickHunterPets(g,dt,inputs,follow);tickStationOwls(g,dt,follow);
   // Only locally authored shots and their transient visual state advance;
   // do not run the overworld encounter/spawn or destructible terrain loops.
   g.tickProjectiles?.(dt);
   g.effects=expireEffects(g.effects||[],dt);
   for(const trap of g.traps||[])trap.life-=dt;
   g.traps=(g.traps||[]).filter(f=>f.life>0);
   tickRailwaySalvage(g,dt,inputs);
  }
  return true;
 }
 if(d.activeRoom===ALIEN_CAVE_ROOM){
  alienCaveState(g);g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  tickAlienCaveThaw(g,dt);
  for(const p of g.players){if(!inAlienCave(g,p))continue;tickAlienCaveExplorer(g,p,dt,inputs);if(d.activeRoom!==ALIEN_CAVE_ROOM)break;}
  return true;
 }
 if(d.activeRoom===WARDROBE_ROOM){
  wardrobeRoomState(g);g.scenery=[];g.house=null;
  if(primary&&t.railServiceState)advanceNativeTrainServices(g,dt);
  for(const p of g.players){if(!inWardrobeRoom(g,p))continue;tickWardrobeExplorer(g,p,dt,inputs);if(d.activeRoom!==WARDROBE_ROOM)break;}
  return true;
 }
 tickHovercars(g,dt);
 tickMini(g,dt,primary);
 tickHolidayRoom(g,dt);
 const atriumDropping=tickCastleAtriumDrop(g);
 if(movingStairsMap(d.activeRoom))tickMovingStairs(g,dt,hunterPets(g));
 if(castleStory(d.activeRoom))tickCastleResidents(g,dt);
 if(inHogwarts(g)){tickFlyingLibraryBooks(g,dt);updateLibraryVisitors(g,dt);tickTunnelLibrary(g,dt);tickHogwartsCast(g,dt);tickHogwartsCritters(g,dt);tickMuseum(g,dt);tickHogwartsGreenhouse(g);}
 tickBrinebell(g,dt);tickReedwatch(g,dt);tickTrial(g,dt);tickGreyhavenCast(g,dt);tickSurfaceTemple(g);
 tickLupin(g,dt);tickClassicWildLandsDiscovery(g,{ground:wildLandsGround,surface:wildLandsSurfaceAt});tickWildLandsContent(g);
 if(t.design.wildLands&&!t.design.activeRoom)tickCastleGargoyles(g,dt);
 if(tickAlley(g,dt)&&expeditionLayersActive(g))return true;
 tickPirateShip(g,dt);tickTickTockCrocodile(g);if(!t.finalGame||t.finalGame.opened){tickMountainEncounters(g);tickWildBiomeSpawns(g);}
 syncWildWebs(g);
 const coastDt=ambientDelta(g,'coast',dt);
 // Coastal walkers accept at most 100 ms per move.
 if(coastDt){
  if(coastDt>.100001)tickWildCoastalCritters(g,coastDt-.1);
  tickWildCoastalCritters(g,Math.min(coastDt,.1));
 }
 // Flight remains smooth even when the ambient ground-critter cadence is throttled.
 tickWildCoastalPelicans(g,dt);
 tickShackBoggart(g);
 tickTavernPatrons(g,dt);
 if(g.portals.length)tickPortalClosures(g,dt,g.portals.filter(d=>d.railwayScene&&privateStoragePortal(d)&&(d.railwayScene!==FELIX_ARCADE_ROOM||!expeditionPlayers(g).some(p=>expeditionRoom(g,p)===FELIX_ARCADE_ROOM))));
 tickCharmStatuses(g,dt);inputs=tickPartyResurrections(g,dt,charmInputs(g,inputs));tickField(g,dt,inputs);g.tickWorldLoot?.(dt);tickPetRoster(g);tickGhosts(g,dt);tickVillagers(g,dt);
 if(d.wildLands&&!d.activeRoom)tickQuicksandLoot(g,dt,t.activeTwilightReality?null:wildDesertQuicksandAt);
 const dismissedBoardPlayer=tickWildHomestead(g,dt,inputs);
 mark('globals');
 const frames=primary?advanceNativeTrainServices(g,dt):null;
 const groups=railwayServiceCars(t),cs=frames?.A.cs||trainCarsForService(t);
 if(primary)tickRailwayLoot(g,cs,groups);
 if(groups)withRailService(t,'B',()=>tickNorthernRail(g,groups.B,dt));
 else tickNorthernRail(g,cs,dt);
 if(!onCourt(t)){
  for(const p of g.players)syncWildIceWater(t,p,controlledFollower(g,p)||p);
  tickNativeWildIceHeat(g);
 }
 mark('movement-impacts');tickStationCats(t,dt,g.players,g.time);mark('cats');
 for(const p of g.players){
  const service=railServiceForPlayer(t,p,groups);
  if(withRailService(t,service,()=>{
   const changedRoom=withFrontierHome(t,p.mapleWest,()=>tickTrainExplorer(g,p,dt,inputs,groups?.[service]||cs,atriumDropping,dismissedBoardPlayer));
   markRailwayRide(t,p.trainRide,service);
   return changedRoom;
  }))return true;
 }
 if(primary&&!onCourt(t))tickHockeyRink(g,dt);
 updateFinalExploration(g,dt,inputs);
 const petFurniture=new Map(),petCollider=(c,x,y)=>{
  const key=(c.service??'')+c.id;
  if(!petFurniture.has(key))petFurniture.set(key,trainInterior(d,c));
  return trainInteriorBlocked(t,c,x,y,null,0,petFurniture.get(key));
 };
 const companions=hunterPets(g);
 const followTraversal=(owner,pet)=>tickFlooCompanion(g,owner,pet)||tickHogwartsBalconyPet(g,owner,pet);
 tickHunterPets(g,dt,inputs,(owner,pet)=>{
  if(followTraversal(owner,pet))return true;
  const service=railServiceOfRide(t,pet.trainRide)||railServiceForPlayer(t,owner,groups);
  return withRailService(t,service,()=>{
   const local=groups?companions.filter(other=>!other.trainRide||onCurrentRailService(t,other.trainRide)):companions;
   const handled=moveTrainCompanion(g,owner,pet,groups?.[service]||cs,dt,petCollider,local);
   markRailwayRide(t,pet.trainRide,service);markRailwayRide(t,pet.trainPetHop,service);
   return handled;
  });
 },
  (_game,pet,previous)=>{
   updateTrainWater(t,pet,previous);
   if(pet.trainGround>0)pet.trainVisualLift=pet.trainGround;
   else delete pet.trainVisualLift;
  });
 tickStationOwls(g,dt,followTraversal);
 if(d.activeRoom===COVE)tickCove(g);
 if(d.activeRoom===DEN)tickDen(g,dt);
 if(d.activeRoom===HOLLOW_ROOM)tickHollowStalactites(g,dt);
 for(const p of g.players)tickEnergyMotionTail(g,p,dt);
 tickRailwayEnergyGrass(g,dt);
 const services=groups?RAILWAY_SERVICES:['A'];
 if(primary)for(const id of services)withRailService(t,id,()=>{if(t.railwayTicket)finishRailwayTicket(g);});
 if(inDiagon(g))tickGardenPond(g,dt);
 tickBorginHeartPond(g);
 tickDiagonFootprints(g);mark('players');t.fallingScenery??=new Set();for(const o of g.scenery||[])if(o.falling)t.fallingScenery.add(o);if(t.fallingScenery.size){const view=Object.create(g);view.scenery=[...t.fallingScenery];tickSceneryFalls(view,dt);for(const o of t.fallingScenery)if(!o.falling)t.fallingScenery.delete(o);}
 if(t.finalGame&&!d.activeRoom)tickStampede(g,dt);
 tickDestruction(g,dt);tickNightEquipment(g,dt);
 tickVigilCrypt(g,CASTLE_INTERIOR_ORIGIN);
 tickWildSlimeHollow(g);
 tickMoonveilSanctuary(g);
 if(primary)pruneReindeerFrost(t);
 // Actors may sample a pursuit line many times while the cars stay fixed for this tick.
 combatCollisionCars.set(t,{distance:t.distance,route:t.route,allCars:groups&&Object.values(groups).flat()});
 try{
  g.tickProjectiles?.(dt);tickBoardBananas(g,dt);g.tickCombatActors?.(dt);tickNightEnemyHazards(g,dt);rewardNightHunts(g);tickImpHazards(g,dt);
  if(g.enemies.some(enemy=>enemy.escaped))g.enemies=g.enemies.filter(enemy=>!enemy.escaped);
  if(d.activeRoom==='hogwarts-b1'&&t.hogwartsDuellingClub?.match)tickElementalFireballs(g,dt,true);
  else if(d.wildLands&&!d.activeRoom){tickElementalFireballs(g,dt);tickFirePatches(g,dt);tickWetWeather(g,dt);}
 }finally{combatCollisionCars.delete(t);}
 tickActorBurns(g,dt);
 tickPlayerPoison(g,dt);
 tickHogwartsDuellingClub(g);
 tickScoobyTunnel(g);
 for(const p of g.players)tickHogwartsDirections(g,p,d.activeRoom);
 if(d.wildLands)tickTracks(g);
 g.effects=expireEffects(g.effects||[],dt);for(const trap of g.traps||[])trap.life-=dt;g.traps=(g.traps||[]).filter(f=>f.life>0);
 for(const id of services)withRailService(t,id,()=>tickTrainRest(g,dt,groups?.[id]||cs));
 if(!primary){tickRailwaySalvage(g,dt,inputs);return true;}
 mark('combat-effects');
 for(const id of services)withRailService(t,id,()=>finishTrainServiceFrame(g,dt,groups?.[id]||cs,frames?.[id]?.delta||0));
 if(!partitioned&&!g.players.some(p=>p.hp>0))g.phase='lost';mark('exhaust');t.updateCosts=costs;
 tickRailwaySalvage(g,dt,inputs);
 return true;
}

function finishTrainServiceFrame(g,dt,cs,delta){
 const t=g.trainTest,d=t.design;
 const riders=[...g.players,...hunterPets(g)];
 for(const c of cs){
  const occupied=riders.some(p=>onCurrentRailService(t,p.trainRide)&&(p.trainRide.car===c.index||p.trainRide.gangway?.to===c.index)||
   onCurrentRailService(t,p.trainPetHop)&&p.trainPetHop.car===c.index),target=occupied?0:1;
  t.roof[c.id]=(t.roof[c.id]??1)+(target-(t.roof[c.id]??1))*(1-Math.exp(-dt*8));
 }
 if(!trainServiceHasNearbyExplorer(g,cs)){t.particles=[];return;}
 if(delta<-.01&&t.speed>12&&t.time>(t.nextBrakeFx||0)){for(const car of cs.slice(0,3)){const q=trainWorld(car,0,d.gauge/2,2);emitGameplayFx(g,'brake',q,{life:.25,angle:car.a});}t.nextBrakeFx=t.time+.18;}
 // Bounded world-space exhaust, embers, piston steam and curve sparks.
 const emit=(q,kind,vx,vy,life,size)=>{if(t.particles.length<220)t.particles.push({x:q.x,y:q.y-(q.z||0),vx,vy,life,max:life,size,kind});};
 if(t.engine&&t.time>(t.nextSmoke||0)){const c=cs[0],q=trainWorld(c,c.length*.39,0,trainEngineProfile(c).stackTop);emit(q,'smoke',Math.cos(c.a)*t.speed*.3-12,Math.sin(c.a)*t.speed*.3-24,3.6,8+Math.sin(t.time*3)*2);emit(q,'ember',-Math.cos(c.a)*25+Math.sin(t.time*31)*10,-30,.8,2);t.nextSmoke=t.time+.075;}
 if(t.speed>8&&t.time>(t.nextSteam||0)){const c=cs[0];for(const side of[-1,1])emit(trainWorld(c,c.length*.32,side*c.width/2,9),'steam',-Math.sin(c.a)*side*15,Math.cos(c.a)*side*15-8,.5,5);t.nextSteam=t.time+.25;}
 if(t.speed>55&&t.time>(t.nextSpark||0)){for(const c of cs){const a=sampleTrainRoute(t.route,c.s-22),b=sampleTrainRoute(t.route,c.s+22),turn=Math.abs(Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a)));if(turn>.025){const side=Math.sin(b.a-a.a)>0?1:-1;emit(trainWorld(c,c.length*.3,side*d.gauge/2,2),'spark',-Math.cos(c.a)*45,-20,.3,2);}}t.nextSpark=t.time+.1;}
 for(const p of t.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.kind==='smoke'){p.seed??=(Math.sin(p.x*3+p.y*7)+1)*50;const age=p.max-p.life;p.vx+=(-12+Math.sin(age*2+p.seed)*7-p.vx)*dt*.9;p.vy+=(-24+Math.cos(age*1.8+p.seed)*5-p.vy)*dt*.65;p.size+=dt*(7+age*2);}if(p.kind==='ember'||p.kind==='spark')p.vy+=dt*65;}t.particles=t.particles.filter(p=>p.life>0);
}

export function requestTrainRoute(g,id){const t=g.trainTest;if(!t)return {ok:false,message:'Enter the train test first.'};const target=t.design.routes.find(r=>r.id===id);if(!target)return {ok:false,message:'Unknown railway route.'};if(id===t.route.id){t.pendingRoute=null;return {ok:true,message:'Current route retained.'};}if(t.railServiceState)return {ok:false,message:'Transfer between the fixed train services at Wilds Junction.'};const current=t.design.routes.find(r=>r.id===t.route.id);if(!target.nodes.some(id=>current.nodes.includes(id)))return {ok:false,message:'Routes need a shared track point to form a junction.'};buildTrainRoute(t.design,id);t.pendingRoute=id;notice(t,'Points set for '+target.name+'. The train changes route at the next shared junction.');return {ok:true,message:t.notice};}
function tickTrainJunction(t,travel){
 if(!t.pendingRoute||travel<=0)return;
 const active=t.design.routes.find(r=>r.id===t.route.id),target=t.design.routes.find(r=>r.id===t.pendingRoute);
 if(!active||!target){t.pendingRoute=null;return;}
 const previousRoute=t.route,segment=t.routeSegments.at(-1),oldS=t.distance-travel+segment.offset;
 let best;
 for(const id of target.nodes){
  if(!active.nodes.includes(id)||!serviceJunction(active.id,target.id,id))continue;
  const node=t.design.nodes.find(point=>point.id===id),point=nearestTrainTrack(previousRoute,node.x,node.y);
  const ahead=((point.s-oldS)%previousRoute.length+previousRoute.length)%previousRoute.length;
  if(ahead<=travel+.1&&(!best||ahead<best.ahead))best={node,ahead};
 }
 if(!best)return;
 const route=t.otherRoutes.find(candidate=>candidate.id===target.id)||buildTrainRoute(t.design,target.id);
 const point=nearestTrainTrack(route,best.node.x,best.node.y),at=t.distance-travel+best.ahead;
 t.routeSegments.push({at,route,offset:point.s-at});
 t.route=route;t.design.activeRoute=target.id;t.pendingRoute=null;
 t.otherRoutes=t.otherRoutes.filter(candidate=>candidate!==route).concat(previousRoute);
 notice(t,'Junction passed: '+target.name+'. Each carriage follows through in order.');
 if(t.routeSegments.length>12&&t.distance-t.routeSegments[1].at>2200)t.routeSegments.shift();
}

// Swimming is a lower traversal layer. Only a walker entering along the bridge
// from the bank acquires the deck; a swimmer never snaps up when crossing rails.
// Lower water layer is actor-specific: dry walkers retain ordinary ice support.
// Restore a saved swimmer under the immutable cover, or clear stale transient
// state on a teleport, room/ride entry, flight, recovery or death.
function syncWildIceWater(t,p,activeActor=p){
 const eligible=!onCourt(t)&&p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!beholderPetFlies(activeActor);
 const natural=eligible&&nativeWarmIceWaterAt(t,p.x,p.y);
 const melt=eligible&&(wildIceMeltDepthAt(t,p.x,p.y)??natural);
 // Ordinary dry walkers have no lake-volume work in their frame loop.
 if(!eligible||(!p.swimming&&!melt)){delete p.underWildIce;return false;}
 const depth=natural||nativeWildIceSubstrateDepthAt(t,p.x,p.y);
 const covered=depth&&wildIceSurfaceProtectedAt(t,p.x,p.y);
 const open=depth&&!covered&&melt;
 if(depth!=='water'||(!p.swimming&&!open)){
  if(open==='shallow'){p.swimming=false;p.diveDepth=0;}delete p.underWildIce;return false;
 }
 if(p.underWildIce&&p.swimming&&!open){
  p.jumpHeight=p.jumpVelocity=p.groundHeight=0;p.wingHover=false;p.broomMount=null;
 }
 if(p.jumpHeight>0||p.broomMount||p.wingHover){delete p.underWildIce;return false;}
 p.swimming=true;p.trainDeck=false;p.underBridge=!!(covered&&wildIceOverheadAt(t,p.x,p.y));p.trainGround=0;p.groundHeight=0;
 if(open)delete p.underWildIce;
 else{p.underWildIce=true;p.diveDepth=Math.max(UNDER_ICE_CEILING_DEPTH,p.diveDepth||0);}
 return true;
}
import {brinebellStoneDeckAt,brinebellWoodPierAt,brinebellSurface} from './brinebell-layout.mjs';
export function updateTrainWater(t,p,previous=p,activeActor=p){
 if(hiveRoom(t.design.activeRoom)){
  p.trainDeck=false;p.underBridge=false;p.trainGround=0;
  p.swimming=!beholderPetFlies(activeActor)&&p.hp>0&&!(p.jumpHeight>0)&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&hiveSurface(p.x,p.y)==='water';
  if(!p.swimming)p.diveDepth=0;return;
 }
 if(syncWildIceWater(t,p,activeActor))return;
 const floating=beholderPetFlies(activeActor);
 if(lagoonShelfRider(t,p)||floatingRider(t,p)){p.trainDeck=false;p.underBridge=false;p.trainGround=0;p.swimming=false;p.diveDepth=0;return;}
 if(onCourt(t)){
  const oldGround=p.trainGround||0,oldDeck=p.trainDeck,onBridge=onCourtBridge(p.x,p.y);
  const under=onBridge&&!p.jumpHeight&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&!floating&&
   (p.swimming||p.underBridge)&&!oldDeck&&mapleCreekUnderpass(p.x,p.y);
  const deck=onBridge&&!under;
  p.trainDeck=deck;p.underBridge=under;p.trainGround=deck?mapleBridgeHeight(p.x,p.y):(!p.mapleWest&&!p.vehicleId&&!p.room?earlyBirdStageHeight(earlyBird,p.x,p.y):0);
  if(p.jumpHeight>0&&(deck||oldDeck)&&oldGround!==p.trainGround)p.jumpHeight=Math.max(.01,p.jumpHeight+oldGround-p.trainGround);
  p.swimming=!floating&&!(p.jumpHeight>0)&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&!homesteadSpringboardSupport(t.design,p)&&
   (under||!p.mapleWest&&wildHomesteadPoolAt(t.design,p.x,p.y)||courtWater(p.x,p.y)==='water');
  if(!p.swimming)p.diveDepth=0;
  return;
 }
 if(homesteadSpringboardSupport(t.design,p)){
  p.trainDeck=false;p.underBridge=false;p.trainGround=0;p.swimming=false;p.diveDepth=0;
  return;
 }
 if(castleStory(t.design.activeRoom)||hogwartsMap(t.design.activeRoom)){
  p.trainDeck=false;p.underBridge=false;p.trainGround=0;p.swimming=false;p.diveDepth=0;
  return;
 }
 if(t.design.activeRoom===COVE||t.design.activeRoom==='diagon'){
  p.trainDeck=false;p.underBridge=false;p.trainGround=0;
  p.swimming=!floating&&p.hp>0&&!(p.jumpHeight>0)&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&railwayWater(t.design,p.x,p.y);
  if(!p.swimming)p.diveDepth=0;
  return;
 }
 const d=t.design,q=[t.route,...(t.otherRoutes||[])].map(route=>nearestTrainTrack(route,p.x,p.y)).sort((a,b)=>a.distance-b.distance)[0];
 const stationFloor=Math.max(stationHardscapeHeightAt(d,p.x,p.y),rainwheelHeight(d,p.x,p.y)),melt=wildIceMeltDepthAt(t,p.x,p.y),surface=stationFloor>0||melt&&wildIceSurfaceProtectedAt(t,p.x,p.y)?'grass':melt??railwaySurface(d,p.x,p.y),water=surface!=='grass';
 const wood=d.wildLands&&!d.activeRoom?brinebellWoodPierAt(p.x,p.y):null;
 if(wood){
  const raw=brinebellSurface(p.x,p.y,true),wet=raw!=="grass",airborne=p.jumpHeight>0,oldGround=p.trainGround||0;
  const fromDry=brinebellSurface(previous.x,previous.y,true)==="grass",fromPier=brinebellWoodPierAt(previous.x,previous.y)===wood;
  p.trainDeck=!wet||!!p.trainDeck||(!p.swimming&&!p.underBridge&&fromDry&&!airborne)||(!p.swimming&&!p.underBridge&&fromPier&&previous===p)||airborne&&oldGround+p.jumpHeight>=wood.height;
  p.trainGround=p.trainDeck?wood.height:0;p.underBridge=wet&&!p.trainDeck&&!floating;p.swimming=p.underBridge&&!airborne;
  if(p.trainDeck&&airborne&&oldGround!==p.trainGround)p.jumpHeight=Math.max(.01,p.jumpHeight+oldGround-p.trainGround);
  if(!p.swimming)p.diveDepth=0;return;
 }
 const harborArch=d.wildLands&&!d.activeRoom?brinebellStoneDeckAt(p.x,p.y):0;
 if(harborArch){
  const raw=brinebellSurface(p.x,p.y,true),wet=raw!=='grass',airborne=p.jumpHeight>0,oldGround=p.trainGround||0;
  p.trainDeck=!p.swimming&&!p.underBridge;
  p.trainGround=p.trainDeck?harborArch:0;p.underBridge=wet&&!p.trainDeck&&!floating;
  if(p.trainDeck&&airborne&&oldGround!==p.trainGround)p.jumpHeight=Math.max(.01,p.jumpHeight+oldGround-p.trainGround);
  p.swimming=wet&&!p.trainDeck&&!floating&&!airborne;if(!p.swimming)p.diveDepth=0;return;
 }
 const footbridge=wildLandsBridgeDeck(d,p.x,p.y),railSupport=bridgeSupportAt(t,p.x,p.y),
  castleDeck=castleBridgeSupport(t,p.x,p.y)||(d.wildLands&&!d.activeRoom?greyhavenDuelDeckAt(p.x,p.y):0);
 const bridge=water&&(railSupport||footbridge>0||castleDeck>0),deckHeight=bridge?castleDeck||Math.max(footbridge,railElevation(d,q)):0;
 const oldDeck=p.trainDeck,oldGround=p.trainGround||0,airborne=p.jumpHeight>0;
 const fromBank=railwayTravelSurface(d,previous.x,previous.y)==='grass'&&!p.swimming;
 const clearsDeck=airborne&&p.jumpHeight+oldGround>=deckHeight;
 p.trainDeck=bridge&&(floating||!!oldDeck||fromBank&&!airborne||clearsDeck);
 p.trainGround=water?(p.trainDeck?deckHeight:0):Math.max(d.wildLands?mountainHeight(d,p.x,p.y):0,stationFloor,footbridge,eastwoodSurfaceHeight(d,p,previous),q.distance<d.gauge/2+17&&railSupport?railElevation(d,q):0);
 // Move the airborne reference plane with the deck while preserving screen height.
 if(airborne&&oldGround!==p.trainGround&&(p.peakFlight||p.trainDeck||oldDeck||stationFloor>0||
   stationHardscapeHeightAt(d,previous.x,previous.y)>0||rainwheelHeight(d,previous.x,previous.y)>0||eastwoodSurfaceHeight(d,p,previous)>0||eastwoodSurfaceHeight(d,previous,previous)>0))p.jumpHeight=Math.max(.01,p.jumpHeight+oldGround-p.trainGround);
 p.underBridge=!floating&&bridge&&!p.trainDeck;
 p.swimming=!floating&&surface==='water'&&!p.trainDeck&&!airborne&&!reindeerFrostAt(t,p.x,p.y);
 if(!p.swimming)p.diveDepth=0;
}

export function trainWorldBlocked(g,x,y,radius=7,flying=false,ignoreWater=false,height=0,projectile=false,from=null){
 if(inGuildEndless(g))return guildEndlessBlocked(x,y,radius);
 if(!projectile&&!flying&&g.players.includes(from)&&poolFloatSurfaceBlocked(g.trainTest,x,y,radius,from,height))return true;
 if(!from?.trainRide&&!from?.room&&eastwoodBlocked(g.trainTest?.design,x,y,radius,from,height))return true;
 if(hiveRoom(g.trainTest?.design?.activeRoom)){
  if(olthoiHiveBlocked(x,y,radius))return true;
  // Dry-land castes cannot wade out over the submerged cliff edge.
  // Existing saves already in water can walk to safety. Scout flies.
  return !!(from?.hiveKey&&from.hiveRole!=='scout'&&!projectile&&!flying&&hiveSurface(x,y)==='water'&&hiveSurface(from.x,from.y)!=='water');
 }
 if(!flying&&!projectile&&!from?.vehicleId&&g.relicHovercars?.length&&groundVehiclesBlocked(g,hovercarsFor(g),x,y,radius,height,from))return true;
 if(g.trainTest?.design.activeRoom===ASHEN_ROOM)return ashenBlocked(x,y,radius,from);
 if(flooZone(g.trainTest?.design.activeRoom))return flooZone(g.trainTest.design.activeRoom).blocked(x,y,radius,from);
 if(g.trainTest?.design.activeRoom===LOBBY_VISIT_ROOM)return lobbyVisitBlocked(x,y,radius,from);
 if(g.trainTest?.design.activeRoom===FELIX_ARCADE_ROOM)return felixArcadeBlocked(x,y,radius,from);
 if(g.trainTest?.design.activeRoom===ALIEN_CAVE_ROOM)return alienCaveBlocked(g,x,y,radius,from);
 if(g.trainTest?.design.activeRoom===WARDROBE_ROOM)return wardrobeRoomBlocked(x,y,radius,wardrobeRoomState(g),from);
 if(wardrobeWildsSiteActive(g)&&wardrobeWildsSiteBlocked(x,y,radius,from))return true;
 if(onCourt(g.trainTest)){
  const d=g.trainTest.design;
  return !!(from&&isAstralSteed(from)&&horseSheltered(g,x,y))||(!(from?.mapleWest??g.trainTest.finalGame.western)&&truckBlocks(g.trainTest,x,y,radius,from))||(!(from?.mapleWest??g.trainTest.finalGame.western)&&standBlocked(g,x,y,radius))||courtBlocked(x,y,radius,g.house?.vehicles,from,g.trainTest.finalGame,height,flying,projectile)||structureBlocked(g,x,y,radius,false,0,height,projectile,from,flying,wildHomestead(d));
 }
 if(!projectile&&mushroomActive(from)&&!g.trainTest.design.activeRoom&&
    horseSheltered(g,x,y)&&!horseSheltered(g,from.x,from.y))return true;
 if(from&&isAstralSteed(from)&&g.trainTest.design.wildLands&&!g.trainTest.design.activeRoom&&horseSheltered(g,x,y))return true;
 if(g.trainTest.finalGame&&from&&g.players.includes(from)&&wardBlocks(g.trainTest,x,y,radius))return true;
 if(inDiagonArena(g))return diagonArenaBlocked(x,y,radius);
 if(inQuidditch(g))return quidditchFieldBlocked(x,y,radius,height,g.trainTest.quidditch);
 const t=g.trainTest,d=t.design,story=castleStory(d.activeRoom);
 if(!projectile&&from?.swimming&&!d.activeRoom&&nativeWildIceSubstrateDepthAt(t,from.x,from.y)==='water'){
  const b=TWILIGHT_MAP_BOUNDS;
  if(x<b.left+radius||x>b.right-radius||y<b.top+radius||y>b.bottom-radius)return true;
  // The ice and its raised railway cover are above this traversal layer.
  // Enter the lake volume directly, including under actual track/support.
  const next=nativeWildIceSubstrateDepthAt(t,x,y);
  if(next==='water')return false;
  if(from.underWildIce)return (wildIceMeltDepthAt(t,x,y)??nativeWarmIceWaterAt(t,x,y))!=='shallow'&&railwayTravelSurface(d,x,y)!=='water';
 }
 if(d.activeRoom===COTTAGE)return cottageBlocked(x,y,radius);
 if(d.activeRoom===VAULTS)return vaultBlocked(x,y,radius);
 if(d.activeRoom===LAGOON_GROTTO)return lagoonGrottoBlocked(x,y,radius);
 if(d.activeRoom===COVE)return coveBlocked(x,y,radius)||(!ignoreWater&&!flying&&!projectile&&pool(x,y)<1);
 if(d.activeRoom===DEN)return denBlocked(x,y,radius);
 if(scoobyCase(d.activeRoom))return scoobyCaseBlocked(d.activeRoom,x,y,radius);
 if(holidayRoom(d.activeRoom))return holidayWorldBlocked(d.activeRoom,x,y,radius,projectile?null:from);
 if(isLighthouseRoom(d))return blockedLighthouseInterior(x,y,radius,d.activeRoom,projectile?null:from);
 if(trialRoom(d.activeRoom))return trialBlocked(t,x,y,radius);
 if(d.activeRoom===VOID_MAZE_ROOM)return false;
 if(d.activeRoom===TWILIGHT_PYRAMID_ROOM||d.activeRoom===VOID_SISTER_ROOM)return voidPyramidChamberBlocked(x,y,radius);
 if(hogwartsMap(d.activeRoom))return hogwartsBlocked(d.activeRoom,x,y,radius,t.time,d);
 if(d.wildLands&&!d.activeRoom){
  if(!flying&&!projectile&&hockeyNetBlocked(g,x,y,radius,height,from))return true;
  // Include the actual homestead/station inventory and retained street fleet.
  // The driver uses the separate car/car collision path.
  if(!flying&&!projectile&&!from?.vehicleId&&(
   groundVehiclesBlocked(g,g.house?.vehicles,x,y,radius,height,from)||
   groundVehiclesBlocked(g,t.finalGame?.homeCars,x,y,radius,height,from)||
   (wildHomesteadAt(d,x,y,radius+80)&&groundVehiclesBlocked(g,wildHomestead(d)?.vehicles,x,y,radius,height,from))))return true;
  if(projectile)for(const v of t.finalGame?.homeCars||[])if(from?.launchVehicle!==v.id&&carBlocks(v,x,y,radius,height,from))return true;
  if(!flying&&height<32&&!expeditionReality(g)&&tentBlocked(HOLLOW_TENTS,x,y,radius,from))return true;
  if(!flying&&height<30&&!expeditionReality(g)&&impactBlocked(t,x,y,radius,projectile?null:from))return true;
  if(!flying&&fossilHollowBlocked(x,y,radius,height,expeditionReality(g),projectile?null:from))return true;
  if(!flying&&height<180&&blockedLighthouseExterior(x,y,radius,from))return true;
  if(!flying&&height<=0&&!projectile&&!expeditionReality(g)&&nothingHoleAt(x,y))return true;
  if(!flying){
   if(expeditionReality(g)){
    if(voidPyramidBodyBlocked(x,y,radius,height,t.time,projectile?null:from))return true;
   }else if(height<66&&northDesertPyramidBlocked(x,y,radius))return true;
  }
  if(rainwheelBlocked(g,x,y,radius,from,height,projectile))return true;
  if(redwoodGroundBlocked(x,y,radius,height+(from?.trainGround||0)))return true;
  if(from?.runeboundCat&&!from.voidFamiliar&&!projectile&&moonveilCatOutside(x,y,radius))return true;
  if(!flying&&height<46&&moonveilStoneBlocked(x,y,radius))return true;
  if(!flying&&height<46&&castleLandscapeBlocked(x,y,radius,from))return true;
  if(!flying&&height<40&&greyhavenStableBlocked(g,x,y,radius,from))return true;
 }
 if(story)return castleInteriorBlocked(story,x,y,radius,t.vigilSlide,t.vigilStage)||story===3&&greyhavenMimBlocked(g,x,y,radius,height,from);
 const duelDeck=d.wildLands&&!d.activeRoom&&greyhavenDuelDeckAt(x,y);
 if(d.wildLands&&!d.activeRoom&&!duelDeck&&castleExteriorBlocked(x,y,radius,castleBridgeIsRaised(t),from))return true;
 if(inDiagon(g))return alleyBlocked(g,x,y,radius,projectile?null:from,height);
 const boundary=d.wildLands&&!d.activeRoom?TWILIGHT_MAP_BOUNDS:{left:0,top:wildLandsTop(d),right:d.width,bottom:d.height};
 if(alleyBlocked(g,x,y,radius,projectile?null:from)||x<boundary.left+radius||y<boundary.top+radius||x>boundary.right-radius||y>boundary.bottom-radius)return true;
 if(d.wildLands&&!d.activeRoom&&height<120&&hogwartsExteriorBlocked(x,y,radius,d))return true;
 if(hogsmeadeBlocked(g,x,y,radius,height))return true;
 if(bayouGoblinHutBlocked(d,x,y,radius,height,from,projectile,flying))return true;
 if(reedwatchBlocked(t,x,y,radius,height))return true;
 if(!flying&&boardTableBlocked(g,x,y,radius,height,from))return true;
 if(from?.pirateRide)return pirateShipBlocked(g,x,y,radius,from,height);
 if(d.wildLands&&d.activeRoom===HOLLOW_ROOM&&mountainTerrainBlocked(d,x,y,radius))return true;
 if(!flying&&pirateShipBlocked(g,x,y,radius,from,height))return true;
 if(from?.trainRide){const c=trainCarsForService(t,railServiceOfRide(t,from.trainRide))[from.trainRide.car];if(!c)return true;
  const q=trainLocal(c,{x,y});return trainInteriorBlocked(t,c,q.x,q.y,null,height);}
 if(!projectile&&from&&(!(from.underBridge||from.swimming)||railwayTravelSurface(d,from.x,from.y)==='grass')){
  const elevation=height+(from.trainGround||0),airborne=height>(from.groundHeight||0);
  if(collisionCars(t).some(c=>blocksCarExterior(c,trainLocal(c,{x,y}),radius,elevation,airborne)))return true;
 }
 if(projectile)for(const c of collisionCars(t)){const q=trainLocal(c,{x,y});if(Math.abs(q.x)>c.length/2+radius||Math.abs(q.y)>c.width/2+radius)continue;if(Math.abs(q.y)>c.width/2-5-radius&&!trainSideDoorway(c,q.x)||Math.abs(q.x)>c.length/2-5-radius&&Math.abs(q.y)>12)return true;if(c.kind==='engine'&&q.x>-c.length*.07&&Math.abs(q.y)<c.width/2-16)return true;for(const item of trainInterior(d,c)){const o=item.kind==='door'?trainDoorGeometry(item,t.doors[c.id+':'+item.id]??item.open):item;if(!['wall','door','console','firebox','table'].includes(o.kind))continue;if(Math.abs(q.x-o.x)<o.w/2+radius&&Math.abs(q.y-o.y)<o.h/2+radius)return true;}}
 if(!projectile&&from?.peakFlight&&!d.activeRoom&&(from.wingHover||from.broomMount)&&
    (from.trainGround||0)+height>=mountainHeight(d,x,y)&&
    (mountainTerrainBlocked(d,x,y,radius)||mountainHeight(d,from.x,from.y)>0||mountainHeight(d,x,y)>0))return false;
 const descent=from?.mountainDescent&&mountainDescentCorridor(d,from,x,y);
 if(d.wildLands&&from&&!projectile&&!descent&&Math.abs(mountainHeight(d,from.x,from.y)-mountainHeight(d,x,y))>18)return true;
 if(flying)return d.wildLands&&!d.activeRoom&&!descent&&(mountainTerrainBlocked(d,x,y,radius)||coastalSiteBlocked(x,y,radius,true));
 if(!ignoreWater&&(wildIceMeltDepthAt(t,x,y)==='water'&&!wildIceSurfaceProtectedAt(t,x,y)||railwayTravelSurface(d,x,y)==='water')&&!castleBridgeSupport(t,x,y)&&!duelDeck&&!reindeerFrostAt(t,x,y))return true;
 if(!projectile&&!from?.trainRide&&!from?.pirateRide){
  const override=editedCollision(d,x,y,radius);
  if(override!==undefined)return override;
 }
 const overSmallRock=!projectile&&clearsSmallRock(from,height);
 if(d.wildLands&&!descent&&wildLandsBlocked(d,x,y,t,radius,overSmallRock,overSmallRock&&from.jumpHeight>=32,projectile?null:from,height))return true;
 const authored=d.wildLands&&(d.activeRoom===HOLLOW_ROOM||!d.activeRoom&&(mountainLand(x,y)||mountainTrail(x,y)));
 const house=(wildHomesteadAt(d,x,y,radius+8)||wildHomesteadYardAt(d,x,y,radius+8))?wildHomestead(d):g.house;
 return !!(stationBlocked(d,x,y,radius,height)||structureBlocked(g,x,y,radius,false,0,height,projectile,from,flying,house)||!authored&&!descent&&railwayForestBlocked(t,x,y,projectile?null:from,overSmallRock));
}

export function moveTrainRider(g,p,dx,dy){
 const t=g.trainTest,r=p.trainRide,c=r&&trainCarsForService(t,railServiceOfRide(t,r))[r.car];if(!c||r.seat||r.driving||r.gangway)return 0;const old={x:r.x,y:r.y};walkInside(t,c,r,Math.cos(c.a)*dx+Math.sin(c.a)*dy,-Math.sin(c.a)*dx+Math.cos(c.a)*dy,p.jumpHeight||p.groundHeight||0);const world=trainWorld(c,r.x,r.y);p.x=world.x;p.y=world.y;return Math.hypot(r.x-old.x,r.y-old.y);
}

function trainPlayerInput(g,p,inputs,old){
 const input={...playerInput(g.players,p,inputs)};
 if(p.broomMount&&!p.ui){
  if(isAstralSteed(p)){
   const spur=input.horseSpur??input.attack;
   if(spur&&!(old.horseSpur??old.attack)&&p.broomMount.time>=(p.broomMount.spurReady||0)){
    p.broomMount.spurredUntil=p.broomMount.time+HORSE_URGE_HOLD+HORSE_URGE_COAST;p.broomMount.spurReady=p.broomMount.time+1.65;p.broomMount.spurCueUntil=p.broomMount.time+HORSE_URGE_CUE;
   }
   input.dodge=false;
  }
  if(input.loot&&!old.loot&&!input.horseSpur)dismountBroom(g,p);
  for(const key of ['attack','block','holdPosition','trap','controlCycle'])input[key]=false;
  if(!twilightPyramidCanEnter(g,p))input.interact=false;
 }
 return input;
}

import {flooZone, FLOO_ZONES} from './floo-garden-zones.mjs';
import {seedFlooZone} from './floo-garden-spawns.mjs';
import {tickMoonblossomStalkerPopulation} from './moonblossom-wall-stalker.mjs';
