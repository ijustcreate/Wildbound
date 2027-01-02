import {courtVisualSurface,courtWaterVisualPaths} from './maple-water-visual.mjs';
import {drawMapleRoadWetness} from './maple-road-weather.mjs';
import {blackHoleTreeTransform,blackHoleConsumedActor,blackHoleLightSources} from './black-hole-wand.mjs';
import {rainActorFrame,actorRainIntensity} from './rain-actor-rim.mjs';
import {GUILD_ENDLESS_ROOM,GUILD_ENDLESS_BOUNDS,GUILD_ENDLESS_VIEW} from './guild-challenge-layout.mjs';
import {drawGuildEndlessScene} from './guild-challenge-art.mjs';
import {guardedFirstPersonProjection,releaseFirstPersonProjection} from './first-person-projection.mjs';
import {firstPersonCameraTarget,paintFirstPersonCamera} from './graphics-camera-zoom.mjs';
import {eastwoodActorDepth,eastwoodFadeForView} from './eastwood-lookout-layout.mjs';
import {createNativeRasterKey} from './native-raster-key.mjs';
import {finishAdaptiveWorld} from './adaptive-render-backing.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {paintTransportBounce,paintTransportAtmosphere,transportWaterVisible} from './pixel-light-transport.mjs';
import {drawFallbackMeadow,fallbackMeadowOptIn} from './fallback-meadow.mjs';
import {applyCinematicWorldBlur,cinematicBlurAllowed} from './cinematic-depth-blur.mjs';
import {drawStoryLandmarks} from './environmental-story-landmarks.mjs';
import {activeStoryMoments,drawStoryMomentGround,storyMomentSubjects,storyMomentLights} from './environmental-story-moments.mjs';
import {drawForbiddenForestGround,drawForestFixture,drawForbiddenSilkCanopy,forbiddenForestLights,drawForestLampCores} from './hogwarts-forest-art.mjs';
import {forestIntersects,forestMistDensity,forestTrailAt,forestMainTrailAt,FOREST_WISP_MARKERS} from './hogwarts-forest-layout.mjs';
import {prepareForbiddenForestMist} from './cemetery-night.mjs';
import {hiveRoom,OLTHOI_HIVE_BOUNDS} from './olthoi-hive-layout.mjs';
import {drawOlthoiHiveScene} from './olthoi-hive-scene.mjs';
import {drawFishingLine,drawFishingPrompt,drawFishingSchool,drawFishingHud,fishingPole} from './water-fishing.mjs';
import {mapLabelSpace} from './handheld-map-hud.mjs';
import {horseUrgeGait} from './horse-urge.mjs';
import {preserveDiagnosticLighting,markDiagnosticRaster} from './ao-lighting-view.mjs';
import {iriDreamCandleLights} from './iri-dream.mjs';
import {lootScavengerSubjects} from './loot-scavengers.mjs';
import {drawLootScavengerRat} from './loot-scavenger-art.mjs';
import {drawBullywugCampEmote} from './bullywug-camp-social.mjs';
import {drawEnemyAwareness} from './enemy-awareness.mjs';
import {trainBellAngle} from './train-journey.mjs';
import {railwayRaster,railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
import {drawTrainCabLegend} from './train-cab-legend.mjs';
import {eventTestBoardInScene} from './event-test-scene.mjs';
import {activeRodStrike,drawLightningRodStrike} from './homestead-lightning-rod.mjs';
import {paintSceneryAO,paintActorAO,aoMaterial,ambientOcclusionStrength} from './ambient-occlusion.mjs';
import {drawHockeyRinkGround,drawHockeyAim,hockeyDrawables,drawHockeyNet,drawHockeyPuck} from './hockey-rink.mjs';
import {forestNightActive,forestNightField,prepareForestNightWisps} from './night-forest-atmosphere.mjs';
import {drawRvSleepingActor} from './rv-loft-art.mjs';
import {broomTrailParticles,drawBroomTrailParticle} from './broom-trail.mjs';
import {WARDROBE_ROOM,WARDROBE_ROOM_BOUNDS} from './wardrobe-room-layout.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_BOUNDS} from './felix-arcade-layout.mjs';
import {ASHEN_ROOM,ASHEN_BOUNDS,ashenDuelState} from './ashen-duel.mjs';
import {drawAshenScene,ashenEncounterCamera} from './ashen-duel-art.mjs';
import {LOBBY_VISIT_ROOM,LOBBY_VISIT_BOUNDS} from './lobby-floo-visit-layout.mjs';
import {drawLobbyVisitScene} from './lobby-floo-visit-scene.mjs';
import {drawFelixArcadeScene} from './felix-arcade-room-scene.mjs';
import {ALIEN_CAVE_ROOM,ALIEN_CAVE_BOUNDS} from './frozen-alien-cave.mjs';
import {drawAlienCaveScene,drawAlienExteriorPassage} from './frozen-alien-cave-art.mjs';
import {drawWardrobeScene} from './wardrobe-room-scene.mjs';
import {wardrobeWildsDrawables} from './wardrobe-wilds-art.mjs';
import {paintShock} from './maple-power-art.mjs';
import {drawKnownHearthRunes} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH as RUNE_SHOP} from './diagon-alley.mjs';
import {drawOceanWhale,drawWhaleTransition} from './whale-art.mjs';
import {drawToys} from './miniature-railway.mjs';
import {COVE} from './skull-cove.mjs';
import {drawCove,drawCoveLadder} from './skull-cove-art.mjs';
import {beatFrame,beatTime,beats,plantGroup} from './pixel-beats.mjs';
import {villaGround} from './maple-ground.mjs';
import {homeChestAt,drawVictoryChest} from './victory-chest.mjs';
import {withPlayerPoseCache} from './player-motion.mjs';
import {FERN_GLADE,SUNSTONE} from './fern-glade.mjs';
import {drawFernGladeGround,drawSunstone} from './fern-glade-art.mjs';
import {neighborhoodLights} from './maple-court-details.mjs';
import {eastYellowButterflySubjects} from './east-yellow-butterflies.mjs';
import {drawFlocks,focusBoss} from './field-scenes.mjs';
import {drawEnemyHealth} from './enemy-health.mjs';
import {drawZombieTells} from './zombies.mjs';
import {expeditionCreatureRenderSize,expeditionPartyRenderSize} from './expedition-render-size.mjs';
import {carActorDepth} from './car-surface.mjs';
import {usingToilet,drawToiletUser} from './maple-court-bathroom.mjs';
import {silasActor} from './keeper-humanoid.mjs';
import {COTTAGE,cottageCompany,keeperBed} from './keeper-cottage.mjs';
import {drawLodge,drawCottage,cottageSubjects,paintCottageFixture,cottageLightSources} from './keeper-cottage-art.mjs';
import {cemeteryResidents} from './cemetery-residents.mjs';
import {drawCemeteryResident,residentLights} from './cemetery-resident-art.mjs';
import {VAULTS,cemeteryDoors} from './cemetery-vaults.mjs';
import {drawVaults} from './cemetery-vault-art.mjs';
import {drawVotive,cemeteryLights,drawCemeteryContacts,cemeterySky,paintCemeteryProp} from './cemetery-lighting.mjs';
import {rosePetals,drawRosePetal,prepareCemeteryNight,drawCemeteryMist,drawCemeteryDust,drawWisp,mistOpacity} from './cemetery-night.mjs';
import {cemeteryCritter,drawGraveyardCritter,drawGraveEmergence} from './graveyard-art.mjs';
import {DEN} from './spider-den.mjs';
import {drawDen,denSubjects,drawDenGroundEffects} from './spider-den-art.mjs';
import {queenLift} from './silk-queen-motion.mjs';
import {drawEditorAtlas,overviewZoom} from './live-edit-atlas.mjs';
import {drawHoles} from './digging.mjs';
import {drawLichChest,LICH_TREASURE} from './lich-treasure.mjs';
import {drawGroundWeb,webSilkOpacity} from './spider-web-art.mjs';
import {webDistance,webReach} from './spider-colony-webs.mjs';
import {drawTreeWeb} from './spider-tree-web-art.mjs';
import {drawLeafShade} from './forest-tree-art.mjs';
import {visitDiagonCritters} from './diagon-critters.mjs';
import {drawCritter} from './diagon-critter-art.mjs';
import {drawElephantGround} from './elephant-ground.mjs';
import {availablePieces,boardQuestPoint} from './wild-board-encounters.mjs';
import {drawResurrectionPrompt} from './resurrection-presentation.mjs';
import {cameraParty} from './camera-party.mjs';
import {groundLight,paintActorContact} from './ground-contact-art.mjs';
import {hasDistantTreeArt as overviewTree} from './distant-tree-art.mjs';
import {campsiteSubjects,drawCampsite,campLogActor,campLogDepth} from './wild-campsite.mjs';
import {DecorationCache} from './render-lod.mjs';
import {drawPlatformGrass} from './wild-station-ground-art.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {presentedActor,underLoad,reduceEffects} from './simulation-cadence.mjs';
import {drawTrainGangway} from './rendering/railway/train-gangway-art.mjs';
import {drawImpBombs} from './imps.mjs';
import {STAR_BEACH,beachMapMark,beachCrater,beachSubjects} from './fallen-star-beach.mjs';
import {drawDepartedHeroes} from './hardcore-characters.mjs';
import {drawMistDepth,drawHouseMist,northernMistDepth,clipExplored,finalGroundExplored} from './final-expedition.mjs';
import {drawMinimapPlayer,drawMinimapTurnPulse} from './minimap-player.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {drawWildLandsMinimapIcons} from './wild-lands-minimap-icons.mjs';
import {drawWildLandsRealmMap} from './wild-lands-realm-map.mjs';
import {scoobyCase} from './scooby-case-layout.mjs';
import {drawScoobyCaseMap,drawScoobyCaseScene} from './scooby-case-art.mjs';
import {drawScoobyCaseStatus,scoobyCaseActors} from './scooby-tunnel-cases.mjs';
import {visibleTrainArrivalNotice,visibleTrainNotice} from './train-arrival-notice.mjs';
import {drawTrainToast} from './train-toast.mjs';
import {boardActorDepth,boardTableDepth} from './board-table.mjs';
import {wildHomesteadBoardTable,wildHomestead,wildHomesteadAt,wildHomesteadYardAt} from './wild-homestead-layout.mjs';
import {fallenBoardRoller,homesteadBoardSuction,homesteadBoardView} from './homestead-board.mjs';
import {drawBoardDirection,drawBoardObjective,drawHomesteadBoardPortal,drawHomesteadSuctionActor} from './homestead-board-art.mjs';
import {drawTickTockCrocodile} from './tick-tock-crocodile-art.mjs';
import {wildSlimeInArena} from './wild-slime-boss-combat.mjs';
import {wildSlimeSite,wildSlimeScene} from './wild-slime-hollow-site.mjs';
import {drawMoonveilGround,moonveilSubjects} from './wild-runic-sanctuary-art.mjs';
import {drawFossilHollow,drawFossilHollowGround,fossilHollowSubjects} from './void-moonveil-quest.mjs';
import {inRedwood,REDWOOD_SITE} from './redwood-layout.mjs';
import {softenRedwoodGround,redwoodGroundFocus,drawRedwoodMovingSubject} from './redwood-depth-art.mjs';
import {redwoodFocusTier,drawRedwoodActorDapple,drawRedwoodGround,drawRedwoodLight,drawRedwoodSpeech,redwoodSceneSubjects} from './redwood-art.mjs';
import {redwoodSpeech} from './redwood-quest.mjs';
import {redwoodViewerLift} from './redwood-traversal.mjs';
import {drawSmokeMonsterSubject,smokeMonsterSubjects} from './smoke-monster-art.mjs';
import {mireheartCaptive,mireheartCaptives,drawMireheartCaptiveMeter} from './mireheart-engulf.mjs';
import {drawMireheart,drawMireheartHealth,drawWildSlimeTell,drawPoolEmergence} from './wild-slime-boss-art.mjs';
import {drawHollowStalactites} from './hollow-stalactites.mjs';
import {bayouGoblinHutSubjects,drawBayouGoblinHutGround,drawBayouGoblinHutLamp} from './bayou-goblin-hut-art.mjs';
import {drawBayouRootFish} from './bayou-root-fish.mjs';
import {drawTrainShadows} from './train-shadows.mjs';
import {drawCanopyShadow} from './forest-art.mjs';
import {travelProfile} from './travel-profile.mjs';
import {sceneryBatches,drawSceneryBatch,propWorldForView} from './scenery-batches.mjs';
import {prepareDreamTreeGuard} from './dreamember-tree-guard.mjs';
import {drawTrainRiderLayer,drawExteriorPassenger} from './train-rider-layer.mjs';
import {drawNorthernTrainPuppy} from './train-northern-passengers.mjs';
import {drawShadowReliquaryScene,shadowReliquaryActors,shrineProps,drawShrineProp} from './shadow-reliquary-art.mjs';
import {drawSwordCombatEffect} from './sword-charge-art.mjs';
import {paintSwordAfterimages} from './sword-charge-state.mjs';
import {inDiagon} from './diagon-alley.mjs';
import {drawDiagonAlley,drawAlleyGate} from './diagon-alley-art.mjs';
import {inQuidditch} from './quidditch-scene.mjs';
import {drawQuidditchScene} from './quidditch-scene-art.mjs';
import {inDiagonArena} from './diagon-arena-layout.mjs';
import {drawDiagonArena} from './diagon-arena-art.mjs';
import {drawSnowyOwl} from './snowy-owl-art.mjs';
import {snapPortalCamera,drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld,paintTwilightGroundPool} from './twilight-reality-art.mjs';
import {drawStoragePortals,privateStoragePortal} from './storage-portals.mjs';
import {drawBowAim} from './bow-aim.mjs';
import {beginParticleFrame} from './particles.mjs';
import {trainConductor,drawConductorSpeech} from './train-conductor.mjs';
import {TRAIN_STUDENT_RENDER_SIZE,trainStudents,studentSpeech,drawStudentSpeech} from './train-students.mjs';
import {speechMouth} from './dialogue-mouth.mjs';
import {escapedChocolateFrogs,drawChocolateFrog} from './chocolate-frogs.mjs';
import {trainTailor} from './train-tailor.mjs';
import {drawActorGameplayFx,waterEntrySplashFx,drawWaterEntrySplash,drawActorLevelUp} from './gameplay-fx.mjs';
import {corpseCleanupProgress,drawCorpseCleanup,drawSkeletonBoneRagdoll} from './corpse-pose.mjs';
import {bridgeSupportAt,railSpanBroken,railwayBridgeState,drawTrainBridgeWater} from './train-bridges.mjs';
import {drawTrackBridgeDeck,drawTrackBridgeFascia,drawTrackBridgePiers,drawTrackBridgeRipples} from './train-bridge-art.mjs';
import {paintRailReflections} from './rail-reflections.mjs';
import {drawTideglassGround,drawTideglassLights,tideglassSubjects} from './tideglass-art.mjs';
import {drawCastleGround,castleExteriorSubjects,drawCastleLights} from './wild-castle-exterior.mjs';
import {castleApproachReveal,castleLandscapeSubjects,drawCastleLandscapeGround} from './wild-castle-landscape.mjs';
import {castleBridgeProgress,castleBridgeSupport,castleStory} from './wild-castle.mjs';
import {greyhavenCastSubjects} from './greyhaven-cast.mjs';
import {drawBrinebellGround,drawBrinebellStoneBridge,drawBrinebellPierWater,drawBrinebellWoodPiers,brinebellSubjects} from './brinebell-art.mjs';
import {brinebellLampFrame,isBrinebellLamp,drawBrinebellLampCores} from './brinebell-lighting.mjs';
import {drawReedwatchGround,drawReedwatchLights,drawReedwatchActor,drawVentressTells,reedwatchSubjects} from './reedwatch-art.mjs';
import {greyhavenDuelDeckAt,greyhavenOutlawActor} from './greyhaven-outlaws.mjs';
import {drawGreyhavenRider} from './greyhaven-stables.mjs';
import {parkedHorseSubjects} from './greyhaven-free-riding.mjs';
import {drawMapleRider} from './maple-horse-team.mjs';
import {wagonActorDepth} from './maple-wagon.mjs';
import {drawGreyhavenHorse} from './greyhaven-stable-art.mjs';
import {isAstralSteed,isAstralSteedFlying} from './broom-mount.mjs';
import {drawCastleMap,drawCastlePrompts,drawCastleScene} from './wild-castle-scene.mjs';
import {castleGargoyleDepth} from './castle-gargoyles.mjs';
import {drawHogwartsMap,drawHogwartsScene} from './hogwarts-scene.mjs';
import {inHogwarts} from './hogwarts-layout.mjs';
import {drawBridgeReveal} from './bridges.mjs';
import {railwayStream,prepareRailwayView,railwayStarting,streamImage} from './railway-stream.mjs';
import {paintSwordCharge} from './sword-feel.mjs';
import {drawPixelTrainCloud,trainCloudExtent,drawArrivalSteam,arrivalColors} from './rendering/railway/train-exhaust-art.mjs';
import {trainCarsInView,trainStaffInView,trainExhaustInView,visibleTrainHeadlight,paintTrainHeadlightBeam} from './train-render-view.mjs';
import {presentTrainActor} from './train-render-motion.mjs';
import {trainLootPosition} from './railway-loot.mjs';
import {trainCutawaysForView,trainRoofForView} from './train-view-cutaway.mjs';
import {rainwheelHeight,rainwheelSite,templeFoot} from './rainwheel-site.mjs';
import {drawRainwright,drawRainwrightSurge} from './rainwheel-art.mjs';
import {drawYardPlayer,drawParked} from './maple-yard-art.mjs';
import {courtSeatPose} from './maple-court-life.mjs';
import {court,onCourt} from './maple-court.mjs';
import {drawCourt,paintCourtMap,shadeCourt} from './maple-court-art.mjs';
import {wildBuildingSubjects,drawWildBuildingGround,drawWildBuildingSubject,drawWildHomesteadDetails,wildHomesteadRoofSubjects} from './wild-landmark-buildings.mjs';
import {floatingPlatforms,poolFloatSwimmerDepth} from './floating-platforms.mjs';
import {mapleBridgeSwimmerDepth} from './maple-court.mjs';
import {wildHomesteadDivingBoard,poolSpringboardActorDepth} from './wild-homestead-pool-board.mjs';
import {drawFloatingPlatform} from './floating-platform-art.mjs';
import {drawHogsmeadeGround,hogsmeadeSubjects} from './hogsmeade-art.mjs';
import {pirateCrewActors,pirateCrewSpeech} from './pirate-crew.mjs';
import {drawPirateCrewMember,drawPirateCrewSpeech} from './pirate-crew-art.mjs';
import {activePatronuses} from './patronus.mjs';
import {drawBedSleeper} from './house-living.mjs';
import {activeHouseSeat,houseSeatDepth,houseSeatPose} from './house-chair-seating.mjs';
import {houseSofaActorDepth} from './house-furniture-collision.mjs';
import {courtRaisedActorDepth} from './maple-court.mjs';
import {drawRiverCattails,drawRiverShallows,riverBankVegetation} from './wild-river-vegetation.mjs';
import {drawBoardBananas} from './kitchen-monkey-projectiles.mjs';
import {drawWildCoastalCritters} from './wild-coastal-critters.mjs';
import {drawMerlockCampFixture,drawMerlockCampGround,merlockCampSubjects,visibleMerlockCamps} from './wild-merlock-camp-art.mjs';
import {vegetationWindStrength} from './vegetation-motion.mjs';
import {overlookMazeFor} from './overlook-maze.mjs';
import {drawOverlookGarden,overlookSubjects,drawOverlookSubject,drawOverlookClippings} from './overlook-maze-art.mjs';
import {drawDestruction,breakableInView} from './structure-destruction.mjs';
import {drawTrackShoulder,trackRangesInView,trackSampleDistances,duneDeckCover,crossingPanelsAt} from './train-track-art.mjs';
import {trainActorDepth,trainCarDepth} from './train-visibility.mjs';
import {squirrelCanopyDepth} from './squirrel-canopy.mjs';
import {drawSquirrelCanopyOverlap,paintSquirrelHostGroup} from './squirrel-canopy-art.mjs';
import {expeditionPlayerPresentation,followingHeroPresentation} from './controlled-unit.mjs';
import {hunterPets} from './hunter-pets.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {drawExpeditionCompanion,expeditionCompanionSubjects} from './expedition-companion-art.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {drawWildLandsFloor,drawWildOceanMapApron,wildLandsProps,drawWildLandsLandmarks,drawWildLandsGatePortals,drawWildLandsMap,drawWildLandsCrossings,drawFrozenExplorerCache,frozenExplorerCacheSubject,drawWildSiteChest} from './wild-lands-art.mjs';
import {drawHolidayHubGround,drawHolidayRoom} from './holiday-town-art.mjs';
import {HOLIDAY_HUB,holidayRoom} from './holiday-layout.mjs';
import {drawPocketConsole,pocketConsoleSubject} from './holiday-console-prop.mjs';
import {railAquariumViewer} from './northern-rail.mjs';
import {railServiceForPlayer,railServiceForRoute,railServiceOfRide,railStateFor,railwayServiceCars,withRailService} from './railway-dual-service.mjs';
import {clipPearlwaterTrain,drawAquariumRailway,drawNorthernBridgeFoundations,drawNorthernBridgeCables,drawNorthernVeilFlash,northernBridgeSubjects,northernRailLandmarks} from './northern-rail-art.mjs';
import {drawMossbellGround} from './wild-slime-hollow-art.mjs';
import {LAGOON_GROTTO,drawLagoonGrotto,lagoonShelfDepth,lagoonGrottoBlocked} from './lagoon-traversal.mjs';
import {drawMermaidLagoonGround,drawMermaidLagoonMoonlight,drawMermaidLagoonSubject,mermaidLagoonSubjects} from './wild-mermaid-lagoon.mjs';
import {SKULL_ROCK,drawSkullRockGround,drawSkullRockLandmark,skullRockIntersects} from './wild-skull-rock.mjs';
import {drawVeilGlaiveChest,veilGlaiveChestSubject} from './wild-lands-art.mjs';
import {WILD_LANDS_EXIT,WILD_LANDS_GATES,wildLandsGround,wildLandsSurface,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {nativeWildTile} from './wild-native-biomes.mjs';
import {drawCavernLight} from './cavern-light.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {withTwilightSpeech} from './pixel-chat.mjs';
import {WILD_NORTH_TOP,wildLandsTop} from './wild-north-geography.mjs';
import {drawHogwartsGround,drawHogwartsLights,hogwartsExteriorSubjects} from './wild-north-art.mjs';
import {drawLiveTerrain,drawLiveSoftTerrain} from './live-edit-terrain.mjs';
import {worldGrid,railTileSize as TRACK_TILE_SIZE} from './live-world-grid.mjs';
import {isTallCrop} from './wheat-grass.mjs';
import {drawEnemyTelegraph} from './enemy-telegraphs.mjs';
import {drawPuddles,drawElementalPuddles,drawWetDrips} from './wet-weather.mjs';
import {drawFirePatches,drawElementalFireballs} from './hazards.mjs';
import {drawNightEnemyEffects} from './night-enemies.mjs';
import {drawWildWheatSoil,wildTallCropFieldAt} from './wild-wheat-fields.mjs';
import {GrassFieldRenderer} from './grass-field.mjs';
import {drawForestSunlight} from './forest-sunlight.mjs';
import {drawFallingLeaves} from './forest.mjs';
import {drawForestTreePreview,forestTreeForm,treeStructure,isNativeForestCanopy,nativeForestCanopyFade,closeCanopySubjects,drawNativeForestFade} from './forest-tree-art.mjs';
import {forestSettings} from './forest-settings.mjs';
import {isOccluded} from './world.mjs';
import {daylight,lightSources} from './night-cycle.mjs';
import {drawWildHudClock,FINAL_CLOCK_SPACE} from './wild-clock.mjs';
import {fallbackCapture,titleFor} from './radar-minimap.mjs';
import {drawVisiblePlayMap,drawPlayMapLabel,MAP_LABEL_SPACE,placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {drawTwilightMinimapFrame} from './twilight-minimap-style.mjs';
import {recordPlayHud} from './play-hud-bounds.mjs';
import {drawNightEquipment} from './night-equipment.mjs';
import {drawHappySparkles} from './hot-chocolate.mjs';
import {drawRailwayWater} from './railway-shoreline.mjs';
import {railwayTravelSurface} from './railway-water.mjs';
import {railwayForestProps,drawRailwayForestFloor} from './railway-forest.mjs';
import {drawStationGround,stationSubjects,drawStationSubject,drawStationLights,railwayStations,stationDeckAt,syncStationAssets,stationLamps} from './railway-station.mjs';
import {drawSwimmer,drawBreath} from './swim-render.mjs';
import {expeditionReality} from './expedition-player-layers.mjs';
import {flushHorde} from './horde-batch.mjs';
import {celShadingEnabled} from './cel-shading.mjs';
import {characterLightingAt as hordeLighting} from './character-lighting.mjs';
import {actorGameplayStatuses} from './gameplay-fx.mjs';
import {actorWaterDepth,drawWaterActor} from './actor-water-art.mjs';
import {rigSubject} from './rig-subjects.mjs';
import {drawTrainCar,trainViewIndex} from './train-art.mjs';
import {trainLiveryKey} from './train-livery.mjs';
import {trainCars,trainWorld,trainLocal,sampleTrainRoute,railwayWater,railElevation,nearestTrainTrack,trainRiderWorld} from './train-track.mjs';
import {trainPrompt} from './train-test.mjs';
import {drawProp,drawTracks,drawTreeHarvestProgress,propBase} from './environment.mjs';
import {PLAYER_RENDER_SIZE,graphicsCameraZoom,applyWorldCamera,followZoom} from './render-settings.mjs';
import {drivingCameraTarget} from './driving-camera.mjs';
import {trainCameraTarget,constrainTrainCamera} from './train-camera.mjs';
import {drawReindeerFrost} from './reindeer-frost.mjs';
import {wildIcePropMelted,wildIceHasMeltedProps} from './wild-ice-heat.mjs';
import {drawWildIceLakeDamage,drawUnderWildIceSwimmer} from './wild-ice-lake-art.mjs';
import {wildIceRailAt} from './wild-ice-rail-cover.mjs';
import {inBankLockboxes} from './gringotts-lockbox.mjs';
import {drawBankLockboxes} from './gringotts-lockbox-art.mjs';
import {hovercarsFor} from './museum-hovercar.mjs';
import {drawMuseumHovercar} from './museum-hovercar-art.mjs';
import {TRAIN_SEAT_HEIGHT} from './train-surfaces.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {PIRATE_RAIL_HEIGHT,PIRATE_SHIP_LAYOUT,pirateShip,pirateShipPoint} from './pirate-ship.mjs';
import {drawPirateShipGround,drawPirateShipRail,drawPirateShipForeground,drawPirateShipEffects,drawWreckTreasure} from './pirate-ship-art.mjs';
import {WILLY_CHAIR,WRECK_TREASURE_TABLE} from './pirate-wreck-treasure.mjs';
import {mysteryVisitors} from './mystery-inc.mjs';
import {drawMysteryDog,MYSTERY_DOG_SCALE} from './mystery-inc-art.mjs';
import {drawSunriseLight} from './sunrise-light.mjs';
import {drawWildCloudShadows,drawWildWeather,prepareWildWeather,drawWildGroundRain} from './wild-weather-art.mjs';
import {drawBelowNothingPlayers,drawNothingIsland} from './wildbound-desktop-island-art.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {recordNothingDesktopTrees} from './wildbound-desktop-portal.mjs';
import {drawDesktopWorldRips} from './wildbound-desktop-rifts.mjs';
import {drawMoonwalkShards} from './wildbound-desktop-moonwalk.mjs';
import {TWILIGHT_EDGE,TWILIGHT_MAP_BOUNDS,drawTwilightBoundary,drawTwilightForeground,drawTwilightMapBorder,traceTwilightMapBorder,twilightSwimPresentation} from './wildbound-twilight-edge.mjs';
import {pointInsideNothingShape} from './wildbound-desktop-traversal.mjs';
import {northernBeaconSubject,drawBeaconSubject,drawTwilightIslandPeople,drawTwilightLighthouseGround,drawTwilightLighthouseInterior,lighthouseGallerySubjects,lighthouseBeamLights} from './wildbound-twilight-lighthouse-art.mjs';
import {drawNorthDesertPyramid,NORTH_PYRAMID} from './wildbound-north-desert.mjs';
import {drawNorthDesertWind} from './wildbound-north-desert-art.mjs';
import {drawVoidPyramid,drawVoidPyramidQuicksand} from './void-pyramid-art.mjs';
import {pyramidMazeRoom} from './void-maze-layout.mjs';
import {drawVoidMazeMap,drawVoidMazeScene} from './void-maze-scene.mjs';
import {drawVoidPyramidRoomMap,drawVoidPyramidRoomScene} from './void-pyramid-scene.mjs';
import {trialRoom} from './sister-layout.mjs';
import {drawTrialMap} from './sister-temple-art.mjs';
import {TWILIGHT_PYRAMID_ROOM} from './twilight-pyramid-layout.mjs';
import {drawSinking} from './quicksand.mjs';
import {drawEnemySand} from './enemy-quicksand.mjs';
import {drawWildDesertQuicksand} from './wild-desert-quicksand-art.mjs';
import {HOLLOW_BOUNDS,HOLLOW_EXIT,HOLLOW_ROOM} from './wild-mountain-layout.mjs';
import {softenMountainFloor,drawHollowMap,drawMountainForegroundActor,drawMountainLights,drawWildHollow,drawWildMountain,drawWildMountainUpper,mountainActorLift} from './wild-mountain-art.mjs';
import {actorContact} from './contact-shadow.mjs';
import {outdoorLightingFrame,drawOutdoorSunShadows} from './outdoor-lighting.mjs';
import {cachedWildWaterShadowPaths} from './wild-lands-art.mjs';
import {shadowWaterContact} from './water-shadow-composite.mjs';
import {railwayWorkBudget} from './railway-stream-budget.mjs';
import {WorldLightRenderer} from './world-lighting.mjs';
import {observeRailwayTicketView} from './train-ticket-service.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function polygon(c,points,color){c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();}
const routeInk={A:'#f2ba72',B:'#82dce2'};
const twilightRouteInk={A:'#d7a4fa',B:'#9dafff'};
const railColor=route=>routeInk[railServiceForRoute(route)]??'#d9ba8c';
const routePaths=new WeakMap();
function railRouteTrace(ctx,route,weight,outline=0,color=railColor(route)){
 let path=routePaths.get(route.points);
 if(!path){
  path=new Path2D();
  route.points.forEach((point,i)=>i?path.lineTo(point.x,point.y):path.moveTo(point.x,point.y));
  routePaths.set(route.points,path);
 }
 ctx.lineJoin=ctx.lineCap='round';
 if(outline){ctx.strokeStyle='#202835';ctx.lineWidth=weight+outline;ctx.stroke(path);}
 ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke(path);
}

import {exposedRailSample} from './northern-rail-layout.mjs';
function drawRailwayTrackNative(ctx,d,route,bounds,overview,ranges){
 const visible=q=>q.x>bounds.left-100&&q.x<bounds.right+100&&q.y>bounds.top-100&&q.y<bounds.bottom+150;
 const point=(q,side,z=0)=>({x:q.x-Math.sin(q.a)*side,y:q.y+Math.cos(q.a)*side-z});
 if(overview){
  if(d.wildLands){railRouteTrace(ctx,route,d.gauge*.95,36);return;}
  ctx.strokeStyle='#35453d';ctx.lineWidth=d.gauge+20;ctx.beginPath();route.points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();ctx.strokeStyle='#ac9a78';ctx.lineWidth=d.gauge*.6;ctx.stroke();return;
 }
 drawTrackShoulder(ctx,d,route,bounds,ranges);
 // Draw the piers and fascia below the shared route surface and rails.
 const samples=[];
 for(const s of trackSampleDistances(route,ranges,16)){
  const q=sampleTrainRoute(route,s);
  if(!visible(q)||!exposedRailSample(route,q)||railSpanBroken(d,route,s))continue;
  const z=railElevation(d,q);
  samples.push({s,q,z,bridge:railwayWater(d,q.x,q.y)||z>2});
 }
 for(const {s,q,z,bridge} of samples)if(bridge)drawTrackBridgePiers(ctx,d,q,z,s);
 for(const [i,{s,q,z,bridge}] of samples.entries())if(bridge){
  const previous=samples[i-1],next=samples[i+1];
  drawTrackBridgeFascia(ctx,d,q,z,{start:!previous?.bridge||previous.s!==s-16,end:!next?.bridge||next.s!==s+16});
 }
 for(const {s,q,z,bridge} of samples){
  if(bridge)drawTrackBridgeDeck(ctx,d,q,z);
  else{const a=point(q,-d.gauge/2-13),b=point(q,d.gauge/2+13),dx=Math.cos(q.a)*10,dy=Math.sin(q.a)*10;polygon(ctx,[{x:a.x-dx,y:a.y-dy},{x:b.x-dx,y:b.y-dy},{x:b.x+dx,y:b.y+dy},{x:a.x+dx,y:a.y+dy}],'#737363');}
  if(!bridge)for(let j=-3;j<=3;j++){const v=point(q,j*d.gauge/7);ctx.fillStyle=(Math.floor(s/16)+j)%3?'#65685a':'#92917a';ctx.fillRect(Math.round(v.x/3)*3,Math.round(v.y/3)*3,3,3);}
  if(!bridge){
   const cover=duneDeckCover(d,q,z);
   if(cover){
    ctx.save();ctx.globalAlpha*=cover;
    drawTrackBridgeDeck(ctx,d,q,z);
    ctx.restore();
   }
  }
  const a=point(q,-d.gauge/2-7,z),b=point(q,d.gauge/2+7,z);ctx.strokeStyle='#513c31';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.strokeStyle='#a08559';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(a.x,a.y-2);ctx.lineTo(b.x,b.y-2);ctx.stroke();
 }
 // Seat the walking surface below the steel on the bridge and castle paths.
 if(d.wildLands&&!d.activeRoom)for(const {q,z} of samples){
  if(!crossingPanelsAt(q.x,q.y))continue;
  ctx.save();ctx.translate(q.x,q.y-z);ctx.rotate(q.a);
  for(const [top,height] of [[-44,14],[-21,42],[30,14]]){
   ctx.fillStyle='#493629';ctx.fillRect(-8,top,16,height);
   ctx.fillStyle='#b18b60';ctx.fillRect(-7,top,14,height-1);
   ctx.fillStyle='#deba80';ctx.fillRect(-7,top,2,height-1);
   ctx.fillStyle='#584938';for(const v of [top+3,top+height-5])ctx.fillRect(-2,v,3,3);
  }
  ctx.restore();
 }
 for(const side of [-1,1]){
  ctx.strokeStyle='#303b3d';ctx.lineWidth=5;ctx.beginPath();
  let previous=-Infinity;
  for(const s of trackSampleDistances(route,ranges,8,true)){
   const q=sampleTrainRoute(route,s);
   if(!visible(q)||!exposedRailSample(route,q)||railSpanBroken(d,route,s))continue;
   const p=point(q,side*d.gauge/2,railElevation(d,q));
   if(s===previous+8)ctx.lineTo(p.x,p.y);
   else ctx.moveTo(p.x,p.y);
   previous=s;
  }
  ctx.stroke();ctx.strokeStyle='#b6b9a0';ctx.lineWidth=2;ctx.stroke();
 }
}
const previewTrees=new Set(['tree','snow_tree','palm','leafless_tree']);
const nativeRasterTrees=new Set([...previewTrees,'grave_forest_tree']);
const nativeRasterKinds=new Set([...nativeRasterTrees,'rock','ice_rock','forest_ruin']);
const nativeRasterKey=createNativeRasterKey(kind=>nativeRasterTrees.has(kind),forestSettings);
const distantRasterKey=(o,biome)=>['distant',biome,o.kind,o.treeType||'',o.autumnAccent?1:0,o.season||'',o.variant||0,Math.round(o.size/16)].join(':');
const nativePropAtOrigin=o=>({...o,...(o.coastal&&o.kind==="rock"?{artSourceX:o.artSourceX??o.x,artSourceRootY:o.artSourceRootY??o.rootY??o.y}:{}),x:0,y:0,rootY:(o.rootY??o.y)-o.y,seed:o.seed??o.x+o.y});
// Sample the real world anchor, species and wind phase even on a local canvas.
const nativeRasterProp=o=>nativeRasterTrees.has(o.kind)?{...o,x:o.artSourceX??o.x,y:o.artSourceY??o.y,rootY:o.rootY==null?o.rootY:(o.artSourceY??o.y)+(o.rootY-o.y),harvest:0}:nativePropAtOrigin(o);
const nativeRasterScale=(o,zoom)=>zoom<.3&&nativeRasterTrees.has(o.kind)? .25 : zoom<.75||o.realmPalette==='forbiddenForest'&&nativeRasterTrees.has(o.kind)&&globalThis.wildboundHandheld?.enabled&&zoom<1.3? .5 : 1;
const nativeRasterJob=(o,biome,sprite,scale,width,height,half,above)=>({
 size:width,height,half:half*scale,above:above*scale,scale,prop:nativeRasterProp(o),biome,sprite,
 ...(nativeRasterTrees.has(o.kind)?{forestSettings}:{})
});
const nativePoseBounds=(o,rasterScale=1)=>{
 let half=Math.max(70,(o.size||90)*.85,(o.width||0)/2+16);
 let above=Math.max(100,(o.size||90)*1.8,(o.height||0)+30);
 let below=Math.max(40,(o.size||90)*.65,(o.depth||0)+20);
 if(previewTrees.has(o.kind)&&o.procedural&&!o.graveyard&&!o.realm){
  const rootOffset=propBase(o).y-o.y;
  below=Math.max(below,rootOffset+16);
  if(o.kind!=='palm'){
   const shape=treeStructure(o),scale=o.size/64;
   for(const [x,y,rx,ry]of forestTreeForm(o,shape).crowns){
    above=Math.max(above,(-y+ry+14)*shape.height*scale-rootOffset);
    half=Math.max(half,(Math.abs(x*shape.width+y*shape.lean)+(rx*1.2+10)*shape.width+(ry+14)*Math.abs(shape.lean))*scale);
   }
  }
 }
 const align=value=>Math.ceil(value*rasterScale)/rasterScale;
 return {half:align(half),above:align(above),below:align(below)};
};


function drawPendingProp(c,t,o,g,biome,image){
 const coverage=t.streamCoverage;
 if(coverage)coverage.propPending++;
 if(!image&&!nativeRasterKinds.has(o.kind)){
  if(coverage)coverage.propMissing++;
  return;
 }
 if(!railwayRasterReady(image?.canvas))image=propPreview(t,o,g,biome);
 if(!railwayRasterReady(image?.canvas)){drawProp(c,o,t.time,propWorldForView(g)(biome),{dynamicShadows:true});return;}
 c.imageSmoothingEnabled=false;
 c.drawImage(image.canvas,o.x-image.half,o.y-image.above,image.half*2,image.worldHeight);
 if(coverage)coverage.propFallback++;
}

function propPreview(t,o,g,biome){
  const scale=.25,key=nativeRasterKey(o,biome,g.spriteLibrary?.[o.kind],scale);
  const previews=t.nativePropPreviews??=new Map();let image=previews.get(key);
  if(!railwayRasterReady(image?.canvas)){previews.delete(key);
   const {half,above,below}=nativePoseBounds(o,scale),canvas=document.createElement('canvas');
   canvas.width=Math.ceil(half*2*scale);canvas.height=Math.ceil((above+below)*scale);
   const pen=canvas.getContext('2d'),local=nativeRasterProp(o),environment=biome==='jungle'?'temple':biome;
   watchRailwayRaster(canvas,'prop-preview');if(!railwayRasterReady(canvas))return null;
   pen.translate(half*scale,above*scale);pen.scale(scale,scale);pen.translate(-local.x,-local.y);
   if(o.procedural&&!o.coastal&&!o.graveyard&&!o.realm&&previewTrees.has(o.kind))drawForestTreePreview(pen,local,{generatedEnvironment:environment});
   else drawProp(pen,local,0,{environment,generatedEnvironment:environment,spriteLibrary:g.spriteLibrary},{dynamicShadows:true});
   markDiagnosticRaster(canvas);image={canvas,half,above,worldHeight:above+below};
   if(previews.size>=192)previews.delete(previews.keys().next().value);
  }else previews.delete(key);
  previews.set(key,image);
  return image;
}

// At distant camera scales retain native silhouettes as pixel sprites. Expensive
// leaf/wood animation resumes at normal play distance instead of repainting
// subpixel bark and thousands of foliage stamps on every overview frame.
function drawDistantProp(ctx,t,tree,g,biome){
 if(tree.eastwoodPart){drawNativePropCached(ctx,t,tree,g,biome,true);return;}
 if(tree.forestFixture){drawForestFixture(ctx,tree,t.time,1-daylight(g));return;}
 if(overviewTree(tree)){
  const cache=t.overviewTrees??=new DecorationCache(256*1024);
  const mix=Math.min(1,Math.max(0,(.3-(t.viewZoom??.25))/.04));
  if(mix<1){
   ctx.save();ctx.globalAlpha*=1-mix;drawNativePropCached(ctx,t,tree,g,biome,true);ctx.restore();
  }
  ctx.save();ctx.globalAlpha*=mix;
  cache.drawOverview(ctx,tree,{generatedEnvironment:biome});
  ctx.restore();
  return;
 }
 if(isTallCrop(tree)||nativeRasterTrees.has(tree.kind)||tree.coastal&&tree.kind==="rock"&&(tree.chipped||tree.harvest)){drawNativePropCached(ctx,t,tree,g,biome);return;}
 if(tree.falling||tree.depleted||tree.burning){drawProp(ctx,tree,t.time,g,{dynamicShadows:false});return;}
 if(railwayStream(t)){
  const sprite=g.spriteLibrary?.[tree.kind],key=distantRasterKey(tree,biome);
  const image=streamImage(t,'prop',key,{size:64,height:64,half:32,above:60,scale:.25,prop:{...tree,x:0,y:0,rootY:0,seed:42},phase:0,biome,sprite},90);
  if(image){ctx.imageSmoothingEnabled=false;ctx.drawImage(image,tree.x-128,tree.y-240,256,256);}
  else drawPendingProp(ctx,t,tree,g,biome,t.nativePropRasters?.get(nativeRasterKey(tree,biome,sprite,.5)));
  return;
 }
 t.distantProps??=new Map();const key=[biome,tree.kind,tree.variant||0,Math.round(tree.size/16)].join(':');let sprite=t.distantProps.get(key);
 if(!railwayRasterReady(sprite)){sprite=document.createElement('canvas');sprite.width=sprite.height=64;const pen=sprite.getContext('2d');watchRailwayRaster(sprite,'distant-prop');if(!railwayRasterReady(sprite)){drawProp(ctx,tree,t.time,g,{dynamicShadows:false});return;}pen.translate(32,60);pen.scale(.25,.25);drawProp(pen,{...tree,x:0,y:0,rootY:0},0,{...g,generatedEnvironment:biome==='jungle'?'temple':biome,environment:biome},{dynamicShadows:false});markDiagnosticRaster(sprite);t.distantProps.set(key,sprite);}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,tree.x-128,tree.y-240,256,256);
}
// Keep the real native artwork and its sampled wind poses at play distance.
// Reuse world-pixel rasters instead of rebuilding every leaf cluster per draw.
function paintNativeProp(image,o,g,biome,phase){
 const pen=image.canvas.getContext('2d');pen.clearRect(0,0,image.canvas.width,image.canvas.height);pen.save();
 image.local??=nativeRasterProp(o);
 pen.translate(image.half*image.scale,image.above*image.scale);pen.scale(image.scale,image.scale);pen.translate(-image.local.x,-image.local.y);
 if(!image.world){image.world=Object.create(g);image.world.generatedEnvironment=biome==='jungle'?'temple':biome;image.world.environment=biome;}
 drawProp(pen,image.local,phase/beats.branch,image.world,{dynamicShadows:true});pen.restore();markDiagnosticRaster(image.canvas);image.phase=phase;
}
function refreshNativeProps(t){
 t.nativeDrawFrame=(t.nativeDrawFrame||0)+1;const queue=t.nativePropPending;if(!queue?.size)return;const start=performance.now();let count=0;
 while(queue.size&&count<2&&performance.now()-start<3.5){const [key,q]=queue.entries().next().value;queue.delete(key);if(t.nativePropRasters?.get(key)!==q.image||!railwayRasterReady(q.image.canvas)||q.image.seen<t.nativeDrawFrame-3||q.o.falling||q.o.depleted||(q.o.harvest||q.o.chipped)&&!nativeRasterTrees.has(q.o.kind))continue;paintNativeProp(q.image,q.o,q.g,q.biome,q.phase);count++;}
}
function drawNativePropCached(ctx,t,o,g,biome,still=false,worldFor,opticalFar=false){
 if(o.forestFixture){if(ctx)drawForestFixture(ctx,o,t.time,1-daylight(g));return;}
 // A null destination warms offscreen tree poses without a canvas copy.
 if(!ctx&&(!nativeRasterTrees.has(o.kind)||o.falling||o.burning||o.depleted))return;
 if(isTallCrop(o)){
  if(!t.shaderGrass||o.charred)drawProp(ctx,o,t.time,g);
  return;
 }
 const tree=nativeRasterTrees.has(o.kind);
 if(o.falling||o.burning||(o.harvest||o.chipped)&&!tree||o.depleted||!nativeRasterKinds.has(o.kind)){
  drawProp(ctx,o,t.time,worldFor?worldFor(biome):propWorldForView(g)(biome),{dynamicShadows:true,shaderGrass:!!t.shaderGrass});
  return;
 }
 t.nativePropRasters??=new Map();t.nativePropPending??=new Map();
 const zoom=t.viewZoom||1,stream=railwayStream(t),scale=nativeRasterScale(o,zoom);
 // Ancient dense stands reuse the distant tree's subtle whole-sprite sway
 // on low-power profiles instead of recomposing many huge leaf textures.
 const distant=zoom<=.85||o.realmPalette==='forbiddenForest'&&nativeRasterTrees.has(o.kind)&&globalThis.wildboundHandheld?.enabled;
 const showProgress=!still&&zoom>=.3&&o.harvest&&o.procedural&&!o.graveyard&&previewTrees.has(o.kind);
 const bare=o.graveyard&&(o.kind==='grave_forest_tree'||o.kind==='leafless_tree');
 const moss=bare&&o.size>92&&!still&&zoom>=.36;
 let phase=moss?((beatFrame(t.time,beats.branch,plantGroup(o.x,o.y))%30)+30)%30:tree&&!bare&&!distant?((beatFrame(t.time,beats.branch,plantGroup(o.x,o.y))%18)+18)%18:0;
 const sprite=g.spriteLibrary?.[o.kind],key=nativeRasterKey(o,biome,sprite,scale);
 const job=(width,height,half,above)=>nativeRasterJob(o,biome,sprite,scale,width,height,half,above);
 let image=t.nativePropRasters.get(key);
 // Fully defocused leaves keep their last cached wind pose. This avoids
 // painting/scheduling invisible branch detail without losing the silhouette.
 if(opticalFar&&tree&&!o.harvest&&!o.chipped)phase=image?.phase??0;
 // Stream cache eviction closes its bitmap. Reacquire before drawing or
 // switching to the synchronous painter after a worker failure.
 if(image&&(!railwayRasterReady(image.canvas)||image.bitmap&&!stream)){
  t.nativePropPixels-=image.pixels;t.nativePropRasters.delete(key);image=null;
 }
 if(!image){
  const {half,above,below}=nativePoseBounds(o,scale);
  const width=Math.ceil(half*2*scale),height=Math.ceil((above+below)*scale);
  const base=stream&&streamImage(t,'prop','prop:'+key+':base',{...job(width,height,half,above),phase:0},170);
  if(stream&&!base){
   if(!ctx)return;
   const nearbySize=scale===.5?1:.5;
   drawPendingProp(ctx,t,o,g,biome,t.nativePropRasters.get(nativeRasterKey(o,biome,sprite,nearbySize)));
   if(showProgress)drawTreeHarvestProgress(ctx,o,t.time);
   return;
  }
  const canvas=base||document.createElement('canvas');
  image={canvas,half,above,worldHeight:above+below,scale,pixels:width*height};
  if(base)Object.assign(image,{bitmap:base,bitmapKey:'prop:'+key+':base',phase:0,ready:true});
  else{canvas.width=width;canvas.height=height;watchRailwayRaster(canvas,'native-prop');if(!railwayRasterReady(canvas)){if(ctx)drawProp(ctx,o,t.time,worldFor?worldFor(biome):propWorldForView(g)(biome),{dynamicShadows:true});return;}paintNativeProp(image,o,g,biome,phase);}
  t.nativePropPixels=(t.nativePropPixels||0)+image.pixels;
 }else{
  t.nativePropRasters.delete(key);
  if(!stream&&image.phase!==phase)t.nativePropPending.set(key,{image,o,g,biome,phase});
 }
 t.nativePropRasters.set(key,image);
 while(t.nativePropPixels>16*1024*1024&&t.nativePropRasters.size>1){
  const [oldest,entry]=t.nativePropRasters.entries().next().value;
  t.nativePropPixels-=entry.pixels;t.nativePropRasters.delete(oldest);t.nativePropPending.delete(oldest);
 }
 if(stream&&image.phase!==phase){
  const target=streamImage(t,'prop','prop:'+key+':'+phase,{...job(image.canvas.width,image.canvas.height,image.half,image.above),phase,family:key},20);
  if(target&&target!==image.bitmap){
   image.canvas=target;
   image.bitmap=target;image.bitmapKey='prop:'+key+':'+phase;image.phase=phase;
  }
 }
 image.seen=t.nativeDrawFrame;
 if(!railwayRasterReady(image.canvas)){
  t.nativePropPixels-=image.pixels;t.nativePropRasters.delete(key);t.nativePropPending.delete(key);
  if(ctx)drawPendingProp(ctx,t,o,g,biome,null);return;
 }
 if(!ctx)return image.canvas;
 // Warm local raster entries share worker-owned bitmaps. Protect actual
 // recently drawn art in worker LRU without touching speculative poses.
 // At most once per eight rendered frames per raster; no paint/job/clone.
 if(stream&&image.bitmap&&t.nativeDrawFrame-(image.lastStreamTouchFrame??-Infinity)>=8){
  stream.ready.touch(image.bitmapKey,image.bitmap);image.lastStreamTouchFrame=t.nativeDrawFrame;
 }
 ctx.imageSmoothingEnabled=false;
 if(tree&&!bare&&distant&&!still&&!opticalFar){
  ctx.save();ctx.translate(o.x,o.y);ctx.transform(1,0,Math.sin(beatTime(t.time,beats.distant,plantGroup(o.x,o.y))*1.4+(o.seed??o.x)*.017)*.003,1,0,0);
  ctx.drawImage(image.canvas,-image.half,-image.above,image.half*2,image.worldHeight);
  ctx.restore();
 }else ctx.drawImage(image.canvas,o.x-image.half,o.y-image.above,image.half*2,image.worldHeight);
 if(showProgress)drawTreeHarvestProgress(ctx,o,t.time);
}
function prepareSceneryPoses(t,g,bounds,viewId='shared'){
 const stream=t.terrainStream;if(!stream)return;
 const now=performance.now(),budget=railwayWorkBudget(t,now);stream.posePlans??=new Map();
 for(const [id,time]of stream.posePlans)if(time<now-1000)stream.posePlans.delete(id);
 if(stream.posePlans.get(viewId)>now)return;
 stream.posePlans.set(viewId,now+budget.planMs);
 if(stream.prepareNearPoses&&stream.nearForecast)bounds=stream.nearForecast;
 const velocity=stream.lastView;
 const leadX=(velocity?.vx||0)*1.5,leadY=(velocity?.vy||0)*1.5;
 const shoulder=Math.min(500,budget.shoulder),left=bounds.left-shoulder+Math.min(0,leadX),top=bounds.top-shoulder+Math.min(0,leadY);
 const right=bounds.right+shoulder+Math.max(0,leadX),bottom=bounds.bottom+shoulder+Math.max(0,leadY);
 const firstColumn=Math.floor(left/1600),lastColumn=Math.floor(right/1600);
 const firstRow=Math.floor(top/1600),lastRow=Math.floor(bottom/1600);
 const room=(t.design.activeRoom||'surface')+':',sources=[];
 if(t.design.wildLands){
  for(let y=firstRow;y<=lastRow;y++)for(let x=firstColumn;x<=lastColumn;x++){
   const region=stream.sceneryByCell?.get(room+x+':'+y);
   if(region)for(const record of region.values())sources.push(record.accepted);
  }
  if(t.hogwartsForestProps&&!t.design.activeRoom&&forestIntersects({left,top,right,bottom},150))sources.push(t.hogwartsForestProps);
 }else for(let y=firstRow;y<=lastRow;y++)for(let x=firstColumn;x<=lastColumn;x++){
  const props=t.forestChunks?.get(`${x}:${y}`);if(props)sources.push(props);
 }
 const zoom=t.viewZoom||1;
 let prepared=0;
 for(const job of stream.queue.values())if(job.kind==='prop'&&job.args.prefetch)prepared++;
 if(prepared>=budget.poseLimit)return;
 const waiting=(id,priority)=>{
  const old=stream.queue.get(id);
  if(old?.args.prefetch){old.seen=now;if(priority>old.priority){old.priority=priority;stream.queueEpoch++;}}
  return stream.ready.has(id)||!!old||stream.active===id;
 };
 const nowVisible=[],ahead=[],nearby=[];
 for(const list of sources)for(const o of list){
  const y=nativeRasterTrees.has(o.kind)?propBase(o).y:o.rootY??o.y;
  if(o.x<left||o.x>right||y<top||y>bottom||o.falling||o.depleted||o.chipped||o.forestFixture||!nativeRasterKinds.has(o.kind))continue;
  if(o.x>=bounds.left&&o.x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom)nowVisible.push(o);
  else if(o.x>=bounds.left+Math.min(0,leadX)&&o.x<=bounds.right+Math.max(0,leadX)&&
          y>=bounds.top+Math.min(0,leadY)&&y<=bounds.bottom+Math.max(0,leadY))ahead.push(o);
  else if(!budget.level)nearby.push(o);
 }
 for(const [list,priority] of [[nowVisible,160],[ahead,162],[nearby,85]])for(const o of list){
  if(prepared>=budget.poseLimit)return;
  const biome=o._biome||'forest',sprite=g.spriteLibrary?.[o.kind];
  if(zoom<=.26&&overviewTree(o))continue;
  const scale=nativeRasterScale(o,zoom);
  if(zoom<.3&&!nativeRasterTrees.has(o.kind)){
   const id=distantRasterKey(o,biome);
   if(!waiting(id,priority)){
    streamImage(t,'prop',id,{size:64,height:64,half:32,above:60,scale:.25,prop:{...o,x:0,y:0,rootY:0,seed:42},phase:0,biome,sprite,prefetch:true},priority);
    prepared++;
   }
   if(!stream.prepareNearPoses||prepared>=budget.poseLimit)continue;
  }
  const key=nativeRasterKey(o,biome,sprite,scale),id='prop:'+key+':base';
  if(waiting(id,priority)||t.nativePropRasters?.get(key)?.canvas.width)continue;
  const {half,above,below}=nativePoseBounds(o,scale);
  streamImage(t,'prop',id,{...nativeRasterJob(o,biome,sprite,scale,Math.ceil(half*2*scale),Math.ceil((above+below)*scale),half,above),phase:0,prefetch:true},priority);
  prepared++;
 }
}
function drawDistantStations(ctx,t,g,renderer,visible){
 t.distantStations??=new Map();for(const world of railwayStations(t.design)){const origin=world._stationContext||world.station;if(!visible(origin,900))continue;const a=origin.angle||0,inside=g.players.some(p=>{const dx=p.x-origin.x,dy=p.y-origin.y,x=origin.x+Math.cos(a)*dx+Math.sin(a)*dy,y=origin.y-Math.sin(a)*dx+Math.cos(a)*dy,s=world.station;return !p.trainRide&&Math.abs(x-s.x)<s.w/2&&Math.abs(y-s.y)<s.h/2;});const key=[world.station.name||'station',origin.x,origin.y,inside,g.house?.destructionRevision||0,Math.floor(Date.now()/60000)].join(':');let sprite=t.distantStations.get(key);
 if(railwayStream(t)&&!(g.house?.destructionRevision)){const image=streamImage(t,'station',key,{size:160,origin,inside,minute:Math.floor(Date.now()/60000)},50);if(image?.width&&image?.height){ctx.imageSmoothingEnabled=false;ctx.drawImage(image,origin.x-800,origin.y-800,1600,1600);continue;}}
 // A pending or unavailable worker bitmap must not hide an entire station.
 // Rasterize the same native art once, then reuse it until the worker is ready.
 if(!railwayRasterReady(sprite)){const raster=railwayRaster(160,160,'station');sprite=raster.canvas;const pen=raster.context;if(!railwayRasterReady(sprite)){drawStationGround(ctx,world,t.time);for(const o of stationSubjects(world,t.time,t.stationCats))if(!o.stationCat)drawStationSubject(ctx,world,o,t.time,renderer,g.players,g);continue;}pen.translate(80,80);pen.scale(.1,.1);pen.translate(-origin.x,-origin.y);drawStationGround(pen,world,t.time);for(const o of stationSubjects(world,t.time,t.stationCats))if(!o.stationCat)drawStationSubject(pen,world,o,t.time,renderer,g.players,g);if(t.distantStations.size>=32)t.distantStations.delete(t.distantStations.keys().next().value);markDiagnosticRaster(sprite);t.distantStations.set(key,sprite);}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,origin.x-800,origin.y-800,1600,1600);
 }
}
// Below this scale carriage details occupy subpixels. Preserve the native art
// as an exterior raster; live articulated artwork resumes at normal distance.
function drawDistantTrain(ctx,t,d,car,roofAlpha){
 t.distantTrain??=new Map();const angle=Math.round(car.a/(Math.PI*2)*64),roof=Math.round(roofAlpha*4),key=[d.trackRevision||0,car.id,angle,roof,t.engine?1:0,trainLiveryKey(d,car),Object.entries(t.doors).filter(([k])=>k.startsWith(car.id+':')).map(([k,v])=>k+'='+v).join(',')].join(':');let sprite=t.distantTrain.get(key);
 if(railwayStream(t)){const image=streamImage(t,'car','car:'+key,{size:160,car:{...car,x:0,y:0,z:0,a:angle/64*Math.PI*2},roof:roof/4,engine:t.engine,doors:t.doors,paint:d.paint,revision:d.trackRevision||0},50);if(image?.width>0&&image?.height>0){ctx.imageSmoothingEnabled=false;ctx.drawImage(image,car.x-320,car.y-car.z-400,640,640);return;}}
 // Never hide the live train while the terrain worker catches up.
 if(!railwayRasterReady(sprite)){const raster=railwayRaster(160,160,'distant-train');sprite=raster.canvas;const pen=raster.context;if(!railwayRasterReady(sprite)){drawTrainCar(ctx,d,car,{time:0,distance:0,speed:0,engine:t.engine,doors:t.doors,roofAlpha:roofAlpha,staticArt:true});return;}pen.translate(80,100);pen.scale(.25,.25);drawTrainCar(pen,d,{...car,x:0,y:0,z:0,a:angle/64*Math.PI*2},{time:0,distance:0,speed:0,engine:t.engine,doors:t.doors,roofAlpha:roof/4,staticArt:true});if(t.distantTrain.size>=64)t.distantTrain.delete(t.distantTrain.keys().next().value);markDiagnosticRaster(sprite);t.distantTrain.set(key,sprite);}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,car.x-320,car.y-car.z-400,640,640);

}
const trackRasters=new WeakMap();
const TRACK_CACHE_LIMIT=48;

export function drawRailwayTrack(ctx,d,route,bounds={left:0,top:0,right:d.width,bottom:d.height},overview=false){
 if(overview||typeof document==='undefined'){
  drawRailwayTrackNative(ctx,d,route,bounds,overview,overview?null:trackRangesInView(route,bounds));
  return;
 }
 // Rails and bridge gaps are part of the walkable ground. Rasterize the
 // visible sections immediately so the terrain worker cannot delay them.
 const {revision}=railwayBridgeState(d),room=d.activeRoom;
 let saved=trackRasters.get(route);
 if(!saved||saved.design!==d||saved.room!==room||saved.revision!==revision){
  saved={design:d,room,revision,chunks:new Map()};
  trackRasters.set(route,saved);
 }
 const size=TRACK_TILE_SIZE,edits=worldGrid(d)?.railTiles;
 const minX=Math.max(0,Math.floor(bounds.left/size)),maxX=Math.min(Math.ceil(d.width/size)-1,Math.floor(bounds.right/size));
 const north=d.wildLands?WILD_NORTH_TOP:0;
 const minY=Math.max(Math.floor(north/size),Math.floor(bounds.top/size)),maxY=Math.min(Math.ceil(d.height/size)-1,Math.floor(bounds.bottom/size));
 ctx.imageSmoothingEnabled=false;
 for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){
  const key=cx+':'+cy,x=cx*size,y=cy*size;
  const version=edits?.get(key)||0,cached=saved.chunks.get(key);
  let canvas=cached?.version===version&&railwayRasterReady(cached.canvas)?cached.canvas:null;
  if(canvas)saved.chunks.delete(key);
  else{
   const tile={left:x,top:y,right:x+size,bottom:y+size};
   const ranges=trackRangesInView(route,tile);
   if(!ranges.length)continue;
   const raster=railwayRaster(size/3,size/3,'track');canvas=raster.canvas;
   const pen=raster.context;
   if(!railwayRasterReady(canvas)){ctx.save();ctx.beginPath();ctx.rect(tile.left,tile.top,size,size);ctx.clip();drawRailwayTrackNative(ctx,d,route,tile,false,ranges);ctx.restore();continue;}
   pen.scale(1/3,1/3);pen.translate(-x,-y);
   drawRailwayTrackNative(pen,d,route,tile,false,ranges);
   if(!railwayRasterReady(canvas)){
    // During a context restoration, paint the same native geometry directly.
    ctx.save();ctx.beginPath();ctx.rect(tile.left,tile.top,size,size);ctx.clip();
    drawRailwayTrackNative(ctx,d,route,tile,false,ranges);ctx.restore();continue;
   }
   markDiagnosticRaster(canvas);
  }
  saved.chunks.set(key,{canvas,version});
  if(saved.chunks.size>TRACK_CACHE_LIMIT)saved.chunks.delete(saved.chunks.keys().next().value);
  ctx.drawImage(canvas,x,y,size,size);
 }
}

function drawAtlasRails(t,bounds,size){
 let canvas,pen;
 for(const route of [t.route,...(t.otherRoutes||[])]){
  if(!route)continue;
  const ranges=trackRangesInView(route,bounds);
  if(!ranges.length)continue;
  if(!canvas){
   canvas=document.createElement('canvas');
   canvas.width=canvas.height=size;
   pen=canvas.getContext('2d');
   const scale=size/(bounds.right-bounds.left+1);
   pen.scale(scale,scale);pen.translate(-bounds.left,-bounds.top);
  }
  drawRailwayTrackNative(pen,t.design,route,bounds,false,ranges);
 }
 return canvas;
}

function drawRailwayTracks(ctx,t,bounds,overview,party){
 const draw=area=>{
  for(const route of [t.route,...(t.otherRoutes||[])])drawRailwayTrack(ctx,t.design,route,area,overview);
 };
 const below=party.filter(p=>p.underBridge&&p.hp>0&&!p.trainRide&&(bridgeSupportAt(t,p.x,p.y)||p.underWildIce&&wildIceRailAt(t,p.x,p.y)));
 drawBridgeReveal(ctx,bounds,below,draw);
}
function trees(t){if(t.design.scenery)return t.design.scenery;if(t.trees)return t.trees;const d=t.design,list=[];for(let y=120;y<d.height-100;y+=190)for(let x=110;x<d.width-100;x+=180){const seed=Math.abs(Math.sin(x*7.32+y*2.17)),px=x+seed*100,py=y+Math.abs(Math.cos(x*3+y*7))*75;if(Math.abs(px-d.river.x)<d.river.width/2+65||nearestTrainTrack(t.route,px,py).distance<125)continue;list.push({id:'rail-tree-'+list.length,kind:'tree',x:px,y:py,size:86+seed*38,seed:Math.floor(px+py)});}t.trees=list;return list;}
function drawShipMapMarker(ctx,x,y,size){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size);
 polygon(ctx,[{x:-5,y:1},{x:5,y:1},{x:3,y:3},{x:-3,y:3}],'#322624');
 polygon(ctx,[{x:-1,y:-5},{x:-1,y:0},{x:4,y:0}],'#f4d99c');
 ctx.fillStyle='#e4ac62';ctx.fillRect(-3,1,7,1);ctx.restore();
}
function pirateSceneOptions(renderer,party){
 const owners=renderer.cameraOwnerIds;
 const viewers=party.filter(p=>!owners?.length||owners.includes(p.id));
 const riders=viewers.filter(p=>p.pirateRide);
 const viewer=riders.find(p=>p.pirateRide.level==='hold')||riders.find(p=>p.pirateRide.level==='nest'||p.pirateRide.level==='rope')||riders[0];
 return viewer?{level:viewer.pirateRide.level,viewerX:viewer.pirateRide.x,viewerY:viewer.pirateRide.y,viewerZ:viewer.pirateVisualLift||0,
  mixedFloors:viewer.pirateRide.level==='hold'&&riders.some(p=>p.pirateRide.level!=='hold')}:{level:'shore'};
}
const visibleShipLevel=(p,options)=>options.mixedFloors||!p.pirateRide||(p.pirateRide.level==='hold')===(options.level==='hold');
const surfaceLift=(d,p)=>p.pirateVisualLift||p.trainGround||mountainActorLift(d,p);
const railActorSurface=(d,actor,cars)=>cars[actor.trainRide?.car]?20+(actor.trainRenderAnchor||trainRiderWorld(cars,actor.trainRide)).z:surfaceLift(d,actor);
const PLAYER_SEAT_LIFT=TRAIN_SEAT_HEIGHT+2-TRAIN_SEATED_PELVIS_HEIGHT*PLAYER_RENDER_SIZE/48;

function drawRailPlayerContact(ctx,d,actor,size,renderer,g,shadows=true){
 if(actor.carriedBy||actor.underBridge)return;
 const wet=actor.swimming||(!onCourt(g?.trainTest)&&!actor.trainRide&&!actor.trainDeck&&!actor.pirateRide&&railwayTravelSurface(d,actor.x,actor.y+(actor.characterSurfaceLift||0))==='water');
 const waterPaths=renderer?.waterShadowPaths;
 if(wet&&(!renderer||!waterPaths))return;
 const contact=actorContact(null,actor,size,true,0);if(renderer)contact.dynamicShadowEnabled=renderer.dynamicShadows;contact.quality=g?pixelLightQuality(g):undefined;contact.material=aoMaterial(d.activeRoom?'stone':actor._biome||(d.wildLands&&g?wildLandsGround(d,actor.x,actor.y):'forest'));
 if(waterPaths&&!actor.trainRide&&!actor.trainDeck&&!actor.pirateRide){contact.waterShadow=wet;contact.projectShadow=shadowWaterContact(waterPaths,actor.x,actor.y,g?.time,size);}
 if(d.activeRoom===DEN&&renderer?.dynamicShadows)contact.overhead=true;
 if(renderer&&!groundLight(actor)){
  const elapsed=g.sky?.elapsed||0;
  const azimuth=renderer.dynamicShadows&&!d.activeRoom?206+elapsed*.75+(elapsed>=300&&elapsed<450?180:0):undefined;
  if(actor.kind==='elephant')return drawElephantGround(ctx,actor,g.time,size,contact,azimuth,shadows);
  renderer.animator.drawPlayerShadow(ctx,actor,g.time,size,contact,azimuth);
 }else paintActorContact(ctx,contact,groundLight(actor));
}

function railCharacterLighting(renderer,g,party,cars,props,visible,extra){
 const d=g.trainTest.design,sun=d.activeRoom?0:daylight(g)*(!g.weather?1:.45);
 const surfaces=new Map(party.map(p=>['actor:'+p.id,railActorSurface(d,p,cars)]));
 const sources=lightSources(g).concat(extra,blackHoleLightSources(g)).map(source=>{
  const groundLift=surfaces.get(source.owner);
  return groundLift&&!source.groundLift?{...source,groundLift,height:(source.height??36)+groundLift}:source;
 }).filter(source=>visible({x:source.x,y:source.y-(source.groundLift||0)},source.radius));
 const actors=[...party,...(renderedEnemyActors(g))].filter(a=>visible(a,240));
 return outdoorLightingFrame(g,{view:renderer,sources,scenery:props,actors,active:renderer.dynamicShadows,sun,groundAt:(x,y)=>d.activeRoom?'caverns':d.wildLands?wildLandsGround(d,x,y):'forest'});
}
export function drawTrainTestMap(renderer,g,w,h){return preserveDiagnosticLighting(renderer.ctx,()=>drawVisibleTrainTestMap(renderer,g,w,h));}
function drawVisibleTrainTestMap(renderer,g,w,h){
 if(renderer.splitChild&&!renderer.mapHudPane)return;
 if(!g.trainTest?.design||g.trainTest.wildLandsOverview||inBankLockboxes(g))return;
 const probe=g.trainTest?.mapProbe;
 const paint=(target=renderer,mw=w,mh=h)=>{if(!probe||target.radarCapture)return paintTrainTestMap(target,g,mw,mh);const start=performance.now();try{return paintTrainTestMap(target,g,mw,mh);}finally{probe.ms+=performance.now()-start;probe.calls++;}};
 return drawVisiblePlayMap(renderer,g,w,h,paint,()=>{if(g.trainTest?.design.wildLands&&g.phase==='play')drawWildHudClock(renderer,g,w-6,h-6,106,!!g.trainTest.finalGame);});
}
function paintTrainTestMap(renderer,g,w,h){
 const t=g.trainTest;if(!t?.design||t.wildLandsOverview)return;
 if(inBankLockboxes(g))return;
 const d=t.design,ctx=renderer.ctx,showClock=d.wildLands&&g.phase==='play',twilight=inTwilightReality(g);
 const finalClock=showClock&&t.finalGame;
 if(onCourt(t)){
  const width=court.right-court.left,height=court.bottom-court.top;
  const mw=renderer.webPopupMap?Math.min(w-24,(h-60)*width/height):Math.min(renderer.splitChild?55:100,w*.2);
  const mh=mw*height/width,{x,y}=placePlayMap(renderer,w,h,mw,mh,{below:FINAL_CLOCK_SPACE+mapLabelSpace(renderer,MAP_LABEL_SPACE)});
  registerPlayMap(renderer,{x,y,w:mw,h:mh},{left:court.left,top:court.top,width,height},{room:null});
  ctx.save();
  ctx.fillStyle='#291e28';ctx.fillRect(x-4,y-4,mw+8,mh+8);
  ctx.fillStyle='#433943';ctx.fillRect(x,y,mw,mh);
  ctx.fillStyle='#584852';
  for(let i=4;i<mw;i+=12)for(let j=4;j<mh;j+=12)ctx.fillRect(x+i,y+j,1,1);
  for(const a of [x-3,x+mw+2])for(const b of [y-3,y+mh+2]){
   ctx.fillStyle='#f5cd86';ctx.fillRect(a-1,b-1,3,3);
  }
  ctx.strokeStyle='#c8af74';ctx.lineWidth=1;ctx.strokeRect(x-2,y-2,mw+4,mh+4);
  ctx.restore();
  paintCourtMap(ctx,g,x,y,mw,mh);
  if(showClock)drawWildHudClock(renderer,g,x+mw+3,y+mh+mapLabelSpace(renderer,MAP_LABEL_SPACE)+FINAL_CLOCK_SPACE,mw+6,true);
  return;
 }
 if(trialRoom(d.activeRoom)){drawTrialMap(renderer,g,w,h);return;}
 if(pyramidMazeRoom(d.activeRoom)){drawVoidMazeMap(renderer,g,w,h);return;}
 if(d.activeRoom===TWILIGHT_PYRAMID_ROOM){drawVoidPyramidRoomMap(renderer,g,w,h);return;}
 if(inHogwarts(g)){drawHogwartsMap(renderer,g,w,h);return;}
 if(drawScoobyCaseMap(renderer,g,w,h))return;
 if(d.activeRoom===GUILD_ENDLESS_ROOM){drawSupplementalAreaMap(renderer,g,w,h);return;}
 if(hiveRoom(d.activeRoom)||inDiagon(g)||d.activeRoom===WARDROBE_ROOM||d.activeRoom===ALIEN_CAVE_ROOM||d.activeRoom===FELIX_ARCADE_ROOM||d.activeRoom===LOBBY_VISIT_ROOM||d.activeRoom===ASHEN_ROOM||flooZone(d.activeRoom)){drawSupplementalAreaMap(renderer,g,w,h);return;}
 if(d.activeRoom===LAGOON_GROTTO){
  const world={left:7800,top:5300,width:400,height:360};
  const ratio=world.height/world.width,mw=renderer.webPopupMap?Math.min(w-24,(h-60)/ratio):Math.min(w*.23,106),mh=mw*ratio;
  const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:14,below:3});
  registerPlayMap(renderer,{x,y,w:mw,h:mh},world,{room:LAGOON_GROTTO,contains:(wx,wy)=>!lagoonGrottoBlocked(wx,wy)});
  ctx.save();ctx.beginPath();ctx.rect(x,y,mw,mh);ctx.clip();ctx.translate(x,y);ctx.scale(mw/world.width,mh/world.height);ctx.translate(-world.left,-world.top);
  drawLagoonGrotto(ctx,{left:world.left,top:world.top,right:world.left+world.width,bottom:world.top+world.height},0);ctx.restore();
  ctx.save();ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff0cf';ctx.fillText('Waterfall Grotto',x+mw/2,y-5,mw);
  for(const p of g.players)if(!p.room)drawMinimapPlayer(ctx,x+(p.x-world.left)*mw/world.width,y+(p.y-world.top)*mh/world.height,p);
  ctx.restore();if(showClock)drawWildHudClock(renderer,g,x+mw+3,y-18,mw+6,!!finalClock);return;
 }
 if(drawWildLandsRealmMap(renderer,g,w,h))return;
 const hollow=d.activeRoom===HOLLOW_ROOM,ship=pirateShip(g),party=g.players.filter(p=>!p.room);
 const story=castleStory(d.activeRoom);
 if(story){drawCastleMap(ctx,renderer,story,party,w,h,twilight,t.time);return;}
 const organicMap=d.wildLands&&!d.activeRoom,voidMap=organicMap&&twilight;
 const terrainTop=wildLandsTop(d);
 const explored=organicMap&&t.finalGame;
 const discovered=({x,y})=>!explored||finalGroundExplored(t,x,y);
 const area=hollow?HOLLOW_BOUNDS:organicMap?TWILIGHT_MAP_BOUNDS:{left:0,top:d.wildLands?WILD_NORTH_TOP:0,right:d.width,bottom:d.height};
 const width=area.right-area.left,height=area.bottom-area.top;
 const ratio=height/width;
 const mw=renderer.webPopupMap?Math.min(w-24,(h-60)/ratio):Math.min(renderer.splitChild?55:100,w*.2),mh=mw*ratio;
 const {x:mx,y:my}=placePlayMap(renderer,w,h,mw,mh,{below:finalClock?FINAL_CLOCK_SPACE+mapLabelSpace(renderer,MAP_LABEL_SPACE):3});
 const mapX=x=>mx+(x-area.left)*mw/width,mapY=y=>my+(y-area.top)*mh/height;
 registerPlayMap(renderer,{x:mx,y:my,w:mw,h:mh},{left:area.left,top:area.top,width,height},
  {room:d.activeRoom||null,contains:organicMap?insideTwilightMap:undefined});
 ctx.save();
 if(organicMap){traceTwilightMapBorder(ctx,mapX,mapY);ctx.clip();}
 if(explored?.opened){
  const home=wildHomesteadBoardTable(d);
  const arrival=explored.boardArrival||t.homesteadBoard?.quests?.find(q=>q.card.id==='final-first-hunt');
  if(home&&arrival){
   ctx.strokeStyle=voidMap?'#29233b':'#263431';
   ctx.lineWidth=Math.max(4,mw*620/width);
   ctx.lineCap='round';
   ctx.beginPath();
   ctx.moveTo(mapX(home.x+home.w/2),mapY(home.y+home.h/2));
   ctx.lineTo(mapX(arrival.x),mapY(arrival.y));
   ctx.stroke();
  }
 }
 if(explored){ctx.save();clipExplored(ctx,explored,mapX,mapY);}
 ctx.fillStyle=voidMap?'#18142f':twilight?'#231b38e8':'#1a302be8';ctx.fillRect(mx-3,my-3,mw+6,mh+6);
 if(hollow)drawHollowMap(ctx,mx,my,mw,mh,twilight);
 else{
  ctx.save();ctx.translate(mx,my);ctx.scale(mw/width,mh/height);ctx.translate(-area.left,-area.top);
  if(organicMap){
   drawWildOceanMapApron(ctx,d,voidMap);
   drawWildLandsMap(ctx,t,0,terrainTop,d.width,d.height-terrainTop,voidMap);
  }else if(d.wildLands)drawWildLandsMap(ctx,t,area.left,area.top,width,height);
  else{ctx.fillStyle='#52754a';ctx.fillRect(0,0,d.width,d.height);ctx.fillStyle='#55a0a9';ctx.fillRect(d.river.x-d.river.width/2,0,d.river.width,d.height);}
  for(const route of [t.route,...(d.wildLands?t.otherRoutes||[]:[])]){
   if(voidMap)railRouteTrace(ctx,route,97,32,twilightRouteInk[railServiceForRoute(route)]||'#c8a3f6');
   else railRouteTrace(ctx,route,d.wildLands?75:35);
  }
 const motion=renderer.trainMotionFrame?.train===t?renderer.trainMotionFrame:null;
 const grouped=motion?.groups||railwayServiceCars(t),cars=grouped?Object.values(grouped).flat():trainCars(t);
  for(const c of cars){ctx.fillStyle=voidMap?(c.service==='B'?'#ccdaff':'#f1d5ff'):routeInk[c.service]||'#e8ba76';ctx.fillRect(c.x-55,c.y-55,110,110);}ctx.restore();
 }
 if(organicMap){
  const transitions=WILD_LANDS_GATES.filter(gate=>(!twilight||gate.id!=='shadow')&&discovered(gate))
   .map(point=>({point,kind:point.id===HOLLOW_ROOM||point.id===DEN?'door':'portal'}));
  const extraDoor=twilight?NORTH_PYRAMID:HOLIDAY_HUB;
  if(discovered(extraDoor))transitions.push({point:extraDoor,kind:'door'});
  drawWildLandsMinimapIcons(ctx,{width:mw,mapX,mapY,transitions,stations:d.wildStops||[],twilight:voidMap,
   rainwheel:templeFoot(rainwheelSite(d).focus.wheel),stationColor:stop=>railColor(stop.routeId||stop.stationRouteId),discovered});
  for(const {point,kind} of transitions)drawMinimapTransitionIcon(ctx,mapX(point.x),mapY(point.y),kind,.75,voidMap);
 }
 else if(hollow)drawMinimapTransitionIcon(ctx,mapX(HOLLOW_EXIT.x),mapY(HOLLOW_EXIT.y),'door',1,twilight);
 if(organicMap&&!twilight&&discovered(STAR_BEACH))beachMapMark(ctx,t,party,mapX,mapY);
 if(ship&&discovered(ship))drawShipMapMarker(ctx,mapX(ship.x),mapY(ship.y),.7);
 if(explored)ctx.restore();
 const fallen=fallenBoardRoller(g);
 for(let i=party.length-1;i>=0;i--){
  const p=party[i];
  if(!discovered(p)&&p!==fallen)continue;
  drawMinimapPlayer(ctx,mapX(p.x),mapY(p.y),p,renderer.splitChild ? .8 : 1);
 }
 if(fallen&&party.includes(fallen))drawMinimapTurnPulse(ctx,mapX(fallen.x),mapY(fallen.y),fallen,t.time);
 ctx.restore();
 if(organicMap&&!explored)drawTwilightMapBorder(ctx,mapX,mapY,t.time,voidMap);
 else if(twilight&&!explored)drawTwilightMinimapFrame(ctx,mx-3,my-3,mw+6,mh+6,t.time);
 if(finalClock&&mapLabelSpace(renderer,MAP_LABEL_SPACE))drawPlayMapLabel(ctx,mx,my+mh,mw);
 if(showClock)drawWildHudClock(renderer,g,mx+mw+3,finalClock?my+mh+mapLabelSpace(renderer,MAP_LABEL_SPACE)+FINAL_CLOCK_SPACE:my-6,mw+6,!!finalClock);
}

// Rooms without an older full-map renderer use their current authored geometry.
const supplementaryMaps=new WeakMap();
function drawSupplementalAreaMap(r,g,w,h){
 const player=g.players.find(p=>!p.room&&p.hp>0);if(!player)return;
 const room=g.trainTest.design.activeRoom,version=room+':'+(g.trainTest.wardrobeRoom?.doorOpen??false);
 let data=supplementaryMaps.get(g);
 if(data?.version!==version){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
  const pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;
  const world=fallbackCapture(g,player,canvas,pen);data={canvas,world,version};supplementaryMaps.set(g,data);
 }
 const {world}=data,ratio=world.height/world.width;
 const mw=r.webPopupMap?Math.min(w-24,(h-60)/ratio):Math.min(w*.23,106),mh=ratio*mw;
 const {x,y}=placePlayMap(r,w,h,mw,mh,{above:14,below:3});
 registerPlayMap(r,{x,y,w:mw,h:mh},{left:world.left,top:world.top,width:world.width,height:world.height},{room});
 const c=r.ctx;c.save();c.imageSmoothingEnabled=false;c.drawImage(data.canvas,x,y,mw,mh);
 c.strokeStyle='#cebf9d';c.strokeRect(x,y,mw,mh);c.font='600 9px system-ui';c.textAlign='center';c.fillStyle='#fff0cf';c.fillText(titleFor(g),x+mw/2,y-5,mw);
 if(!c.radarCapture)for(const p of g.players)if(!p.room)drawMinimapPlayer(c,x+(p.x-world.left)*mw/world.width,y+(p.y-world.top)*mh/world.height,p);
 c.restore();
}

const insideTwilightMap=(x,y)=>pointInsideNothingShape(TWILIGHT_EDGE,x,y);

function drawWildRailKey(c,t,w,h,camera){
 const stops=t.design.wildStops||[],drawn=new Set();
 c.save();
 c.textAlign='left';c.textBaseline='middle';
 for(const stop of stops){
  const x=w/2+(stop.x-camera.x)*camera.zoom,y=h/2+(stop.y-camera.y)*camera.zoom;
  c.fillStyle='#1f2632';c.fillRect(Math.round(x)-3,Math.round(y)-3,7,7);
  c.fillStyle=railColor(stop.routeId||stop.stationRouteId);c.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
  if(stop.junction&&!drawn.has(stop.name)){
   drawn.add(stop.name);c.font='700 12px Georgia';c.lineWidth=3;c.strokeStyle='#1d2936';c.fillStyle='#fff0cc';
   c.strokeText(stop.name,x+8,y+2);c.fillText(stop.name,x+8,y+2);
  }
 }
 const left=20,top=Math.max(46,h-103);
 c.fillStyle='#1a2834f2';c.fillRect(left,top,192,64);
 c.fillStyle='#5e6664';c.fillRect(left,top,192,1);
 c.fillStyle='#eadcc0';c.font='700 13px Georgia';c.fillText('Wild Lands Railway',left+12,top+14);
 c.font='600 11px system-ui';
 for(const [index,label] of ['Track A Â· Mainland','Track B Â· Northern islands'].entries()){
  const y=top+33+index*16;
  c.fillStyle=index?routeInk.B:routeInk.A;c.fillRect(left+12,y-1,16,3);
  c.fillStyle='#f1e5cb';c.fillText(label,left+34,y);
 }
 c.restore();
}

export function drawTrainTest(renderer,g,dt){
 const animator=renderer.animator;
 const shadows=renderer.dynamicShadows;
 if(reduceEffects(g))renderer.dynamicShadows=false;
 if(animator){
  animator.scenePass=true;animator.poseHits=0;animator.residentsVisible=false;animator.rainHaloFrame=null;
  animator.aboardScene=!!g.players?.some(p=>p.trainRide);
 }
 // Residents on the same clock can share clip indexes and base joint samples.
 // Each pose is copied before costume, gait and look adjustments are applied.
 try{return withPlayerPoseCache(()=>withTwilightSpeech(renderer.ctx,inTwilightReality(g),()=>{
   renderer.radarSceneActors=null;const result=drawTrainScene(renderer,g,dt);
   if(!renderer.splitChild&&!renderer.mapHudButtons?.has('shared')&&g.phase==='play'&&!g.trainTest?.preparing&&!g.trainTest?.wildLandsOverview&&renderer.viewport)drawTrainTestMap(renderer,g,renderer.viewport.w,renderer.viewport.h);
   return result;
 }));}
 finally{
  renderer.dynamicShadows=shadows;
  if(animator){
   animator.scenePass=false;animator.aboardScene=false;animator.localPose=null;animator.rainHaloFrame=null;animator.scenePoses?.clear();
   if(!animator.residentsVisible)animator.residentFrames?.clear();
  }
 }
}

function drawTrainScene(renderer,g,dt){
 renderer.worldLights??=new WorldLightRenderer();
 const reduceFx=reduceEffects(g)||underLoad(g)&&renderer.animator.crowdIds?.size>=40;
 beginParticleFrame(renderer.ctx,{budget:reduceFx?128:384,maxPixelFx:reduceFx?6:12,quality:reduceFx||renderer.camera.zoom<.3?.4:1});
 const costs={},start=performance.now();let last=start;const mark=name=>{const now=performance.now();costs[name]=now-last;last=now;};
 syncStationAssets(g);
 const t=g.trainTest,d=t.design,{w,h}=renderer.resize(),hollow=d.activeRoom===HOLLOW_ROOM,pitch=inQuidditch(g),arena=inDiagonArena(g);
 let ctx=renderer.ctx;
 const cottage=d.activeRoom===COTTAGE,vault=d.activeRoom===VAULTS,den=d.activeRoom===DEN,cove=d.activeRoom===COVE,caverns=d.activeRoom===LAGOON_GROTTO||cove||cottage||vault||d.activeRoom==='caverns',pyramidRoom=d.activeRoom===TWILIGHT_PYRAMID_ROOM||pyramidMazeRoom(d.activeRoom)||trialRoom(d.activeRoom),showRailway=!hiveRoom(d.activeRoom)&&!flooZone(d.activeRoom)&&d.activeRoom!==FELIX_ARCADE_ROOM&&d.activeRoom!==LOBBY_VISIT_ROOM&&!onCourt(t)&&!den&&!hollow&&!caverns&&!pyramidRoom;
 const motion=renderer.trainMotionFrame?.train===t?renderer.trainMotionFrame:null;
 const party=g.players.filter(p=>!p.room).map(p=>presentTrainActor(motion,greyhavenOutlawActor(g,expeditionPlayerPresentation(g,p))));
 const timing=t.profileTravel?travelProfile(costs,party):null;
 const livingIds=new Set(cameraParty(g.players).map(p=>p.id));
 const focusParty=party.filter(p=>livingIds.has(p.id));
 const houseSeats=new Map();
 for(const player of g.players){const chair=activeHouseSeat(g,player);if(chair)houseSeats.set(player.id,{player,chair});}
 const desktopPlayers=g.players.some(p=>p.nothingDesktop)?new Set(g.players.filter(p=>p.nothingDesktop).map(p=>p.id)):null;
 const worldParty=party.filter(p=>!desktopPlayers?.has(p.id)&&!p.northernAquarium&&!p.northernTunnel);
 const followingHeroes=g.players.map(followingHeroPresentation).filter(Boolean);
 const dark=1-daylight(g);
 const story=castleStory(d.activeRoom),hogwarts=inHogwarts(g),lockboxes=inBankLockboxes(g),mystery=scoobyCase(d.activeRoom);
 const renderTrains=showRailway&&!(pitch||arena||story||hogwarts||lockboxes||mystery);
 const grouped=renderTrains&&t.railServiceState?(motion?.groups||railwayServiceCars(t)):null;
 const leader=focusParty.find(p=>renderer.cameraOwnerIds?.includes(p.id))||focusParty[0];
 const viewService=leader&&grouped?railServiceForPlayer(t,leader,grouped):'A';
 const cs=renderTrains?(grouped?.[viewService]||motion?.groups.A||trainCars(t)):[];
 const railGroups=grouped?Object.entries(grouped):[[viewService,cs]];
 const exteriorCars=grouped?railGroups.flatMap(([,cars])=>cars):cs;
 const carsFor=actor=>grouped?.[railServiceOfRide(t,actor.trainRide)||viewService]||cs;
 const carState=car=>railStateFor(t,car.service);
 const carKey=car=>(car.service||viewService)+':'+car.index;
 const storageDoor=focusParty.length||t.wildLandsOverview?null:g.portals.find(door=>
  privateStoragePortal(door)&&g.players.some(p=>p.room===door.id));
 const fallback=storageDoor||cs[0]||HOLLOW_EXIT,xs=focusParty.length?focusParty.map(p=>p.x):[fallback.x],ys=focusParty.length?focusParty.map(p=>p.y):[fallback.y];
 const focus={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2};
 const overviewArea=d.wildLands&&!d.activeRoom?TWILIGHT_MAP_BOUNDS:{left:0,top:wildLandsTop(d),right:d.width,bottom:d.height};
 if(t.wildLandsOverview){focus.x=(overviewArea.left+overviewArea.right)/2;focus.y=(overviewArea.top+overviewArea.bottom)/2;}
 const alley=inDiagon(g),ship=alley||arena?null:pirateShip(g),shipView=pirateSceneOptions(renderer,focusParty);
 const walker=d.wildLands&&focusParty.length===1&&!t.wildLandsOverview&&!renderer.cameraOverride&&
  !hollow&&!pitch&&shipView.level==='shore'&&leader.hp>0&&!(leader.trainRide||leader.vehicleId||leader.broomMount||
  leader.wingHover||leader.swimming||leader.mountainDescent||leader.redwoodFall||leader.nothingDesktop)&&
  !homesteadBoardSuction(g)?leader:null;
 if(renderer.cameraOverride)Object.assign(focus,renderer.cameraOverride);
 if(walker){
  // Center the visible footing, including raised bridge decks and walkable props.
  focus.y-=surfaceLift(d,walker)+(walker.groundHeight||0);
 }else if(!t.wildLandsOverview){
  const localParty=focusParty.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
  const averageLift=localParty.reduce((sum,p)=>{
   if(pitch)return sum+(p.jumpHeight||0)*.66;
   if(p.mountainDescent||p.peakFlight||p.jumpHeight>120)return sum+(p.trainGround||0)+(p.jumpHeight||0);
   return sum+(redwoodViewerLift(t,p)||mountainActorLift(d,p));
  },0)/Math.max(1,localParty.length);
  focus.y-=shipView.viewerZ||averageLift;
  if(hollow&&!renderer.splitChild&&shipView.level==='shore')focus.y-=36*clamp((focus.y-5250)/300,0,1);
 }
 const fit=Math.max(.012,Math.min(w/(Math.max(...xs)-Math.min(...xs)+128),h/(Math.max(...ys)-Math.min(...ys)+128)));
 let zoom=t.wildLandsOverview?Math.min(w/(overviewArea.right-overviewArea.left),h/(overviewArea.bottom-overviewArea.top))*.92:graphicsCameraZoom(focusParty,fit,pitch),camera=renderer.camera;
 const castleReveal=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview&&!renderer.cameraOverride&&focusParty.length===1?
  castleApproachReveal(focusParty[0]):0;
 focus.y-=104*castleReveal;
 // Keep the queen below the boss HUD when she closes from the north.
 if(den&&focusParty.length===1&&!renderer.cameraOverride){
  const encounter=t.spiderDen;
  if(encounter?.phase==='climb'||encounter?.phase==='flee'){
   const q=encounter.climber;
   const dy=focus.y-q.y+queenLift(encounter.phase,encounter.timer);
   const dx=focus.x-q.x;
   zoom=Math.min(zoom,h/(Math.abs(dy)+250),w/(Math.abs(dx)+320));
   focus.x-=dx*.5;focus.y-=dy*.56;
  }
  const queen=g.enemies.find(e=>e.denQueen&&e.hp>0);
  if(queen){
   const range=Math.hypot(queen.x-focus.x,queen.y-focus.y);
   const weight=clamp((400-range)/125,0,1);
   focus.y-=Math.min(h*.15,Math.max(0,focus.y-queen.y)*.55)*weight;
  }
 }
 if(renderer.cameraOverride)zoom=renderer.cameraOverride.zoom;
 // The room overlay has its own camera. Keep the last exterior frame's
 // framing while nobody outside owns the view. A fresh renderer uses the door.
 if(storageDoor&&!renderer.cameraOverride&&renderer.trainScene===t){
  focus.x=camera.x;focus.y=camera.y;zoom=camera.zoom;
 }
 const editView=g.liveEditView;
 const firstPerson=!castleReveal?firstPersonCameraTarget(g,renderer,focusParty,w,h):null;
 renderer.experimentalFirstPerson=firstPerson;
 if(!firstPerson&&(renderer.firstPersonBuffers||renderer.firstPersonProjectionBudget))releaseFirstPersonProjection(renderer);
 if(firstPerson){focus.x=firstPerson.x;focus.y=firstPerson.y;zoom=firstPerson.zoom;}
 const road=focusParty.some(p=>p.vehicleId)&&!renderer.cameraOverride&&!d.activeRoom&&!t.wildLandsOverview&&!renderer.hordeCamera&&!editView?.expand?
  drivingCameraTarget(g,focusParty,{...focus,zoom},w,h,{bounds:overviewArea}):null;
 if(road){focus.x=road.x;focus.y=road.y;zoom=road.zoom;}
 const railParty=focusParty.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 const railGroupsForCamera=grouped||{A:cs};
 const rail=railParty.some(p=>p.trainRide)&&!renderer.cameraOverride&&!d.activeRoom&&!t.wildLandsOverview&&!renderer.hordeCamera&&!editView?.expand?
  trainCameraTarget(t,railParty,{...focus,zoom},w,h,railGroupsForCamera):null;
 if(rail){focus.x=rail.x;focus.y=rail.y;zoom=rail.zoom;}
 const railFrame=rail?.railFrame||renderer.cameraOverride?.railFrame;
 const roadActive=!!(road||renderer.cameraOverride?.roadCamera||rail||renderer.cameraOverride?.railCamera);
 // Ordinary walkers are normally centered exactly. Briefly blend out the
 // road-follow lag after leaving the vehicle instead of snapping on exit.
 if(roadActive)renderer.roadCameraRelease=1;
 else if(renderer.roadCameraRelease)renderer.roadCameraRelease=Math.max(0,renderer.roadCameraRelease-Math.max(0,dt)/.65);
 const playDetailZoom=zoom;
 if(editView?.expand){
  zoom=editView.mapZoom??zoom*editView.zoom;
  if(editView.focus)Object.assign(focus,editView.focus);
 }
 if(renderer.hordeCamera){Object.assign(focus,renderer.hordeCamera);zoom=renderer.hordeCamera.zoom;}

 // Follow at the same native zoom as the surface; keep an enclosed room in
 // view instead of panning into empty black beyond its exterior walls.
 if(d.activeRoom===GUILD_ENDLESS_ROOM&&!renderer.cameraOverride){const b=GUILD_ENDLESS_VIEW;const reserve=Math.min(34,h*.18);focus.x=b.x+b.w/2;zoom=Math.min(zoom,w/(b.w+12),(h-reserve)/(b.h+14));focus.y=b.y+b.h/2-reserve/(2*zoom);}
 if((hiveRoom(d.activeRoom)||d.activeRoom===WARDROBE_ROOM||d.activeRoom===ALIEN_CAVE_ROOM||d.activeRoom===FELIX_ARCADE_ROOM||d.activeRoom===LOBBY_VISIT_ROOM||d.activeRoom===ASHEN_ROOM||flooZone(d.activeRoom))&&!renderer.cameraOverride){
  const room=(hiveRoom(d.activeRoom)?OLTHOI_HIVE_BOUNDS:null)||flooZone(d.activeRoom)?.bounds||(d.activeRoom===LOBBY_VISIT_ROOM?LOBBY_VISIT_BOUNDS:d.activeRoom===ASHEN_ROOM?ASHEN_BOUNDS:d.activeRoom===FELIX_ARCADE_ROOM?FELIX_ARCADE_BOUNDS:d.activeRoom===ALIEN_CAVE_ROOM?ALIEN_CAVE_BOUNDS:WARDROBE_ROOM_BOUNDS),hx=w/(2*zoom),hy=h/(2*zoom);
  focus.x=hx*2>=room.w?room.left+room.w/2:clamp(focus.x,room.left+hx,room.right-hx);
  focus.y=hy*2>=room.h?room.top+room.h/2:clamp(focus.y,room.top+hy,room.bottom-hy);
 }
 // The Warden's full telegraphed arena stays visible during a live duel.
 const ashenArenaCamera=d.activeRoom===ASHEN_ROOM&&!editView?.expand&&!renderer.hordeCamera&&(!renderer.cameraOverride||renderer.splitChild||renderer.cameraOwnerIds?.length>1)?ashenEncounterCamera(g,w,h,zoom,!(renderer.ashenSharedHud&&w>h*2)):null;
 if(ashenArenaCamera){Object.assign(focus,ashenArenaCamera);zoom=ashenArenaCamera.zoom;renderer.ashenCameraRelease=1;}
 else if(renderer.ashenCameraRelease)renderer.ashenCameraRelease=Math.max(0,renderer.ashenCameraRelease-Math.max(0,dt)/.5);
 const cameraTarget={x:focus.x,y:focus.y,zoom};
 // Never interpolate through a world-sized live render on entry or exit.
 const freeCamera=!!editView?.mapZoom;
 if(renderer.trainScene!==t||freeCamera||renderer.editorFreeCamera){
  Object.assign(camera,cameraTarget);
  renderer.trainScene=t;
 }
 renderer.editorFreeCamera=freeCamera;
 if(freeCamera&&zoom<overviewZoom){
  drawEditorAtlas(ctx,g,camera,w,h,drawAtlasRails);
  return;
 }
 snapPortalCamera(renderer,g,cameraTarget);
 const follow=1-Math.exp(-Math.max(0,dt)*(roadActive?Math.max(5.5,renderer.cameraFollowSpeed||0):renderer.cameraFollowSpeed||5));
 const positionFollow=ashenArenaCamera||renderer.ashenCameraRelease?follow:walker&&!castleReveal?1-(renderer.roadCameraRelease||0)*(1-follow):follow;
 camera.x+=(focus.x-camera.x)*positionFollow;camera.y+=(focus.y-camera.y)*positionFollow;
 camera.zoom=editView?.expand?zoom:followZoom(camera.zoom,zoom,follow);
 if(renderer.cameraOverride)camera.zoom=Math.max(Math.min(renderer.cameraZoomFloor||.25,zoom),camera.zoom);
 if(railFrame&&!t.wildLandsOverview&&!editView?.expand&&!renderer.hordeCamera)constrainTrainCamera(camera,railParty,railFrame,railGroupsForCamera,t);
 focusBoss(renderer,g);
 if(den&&t.spiderDen?.impact?.age<.36&&!editView&&!t.homesteadBoard?.settings?.reducedMotion){
  const age=t.spiderDen.impact.age,kick=7*(1-age/.36)**2;
  camera={...camera,x:camera.x+Math.round(kick*.45*Math.sin(age*86)),y:camera.y+Math.round(kick*Math.cos(age*62))};
 }
 // Short local impact kick on heavy attacks; actual camera and player
 // contact geometry are unchanged. Reduced-motion mode suppresses it.
 if(d.activeRoom===ASHEN_ROOM&&!editView&&!t.homesteadBoard?.settings?.reducedMotion){
  const hit=ashenDuelState(g)?.impact;if(hit&&['slam','ring','cross','sweep'].includes(hit.kind)&&hit.age<.22){const k=3.5*(1-hit.age/.22)**2;camera={...camera,x:camera.x+k*Math.sin(hit.age*74),y:camera.y+k*Math.cos(hit.age*58)};}
 }
 const bounds={left:camera.x-w/2/camera.zoom,top:camera.y-h/2/camera.zoom,right:camera.x+w/2/camera.zoom,bottom:camera.y+h/2/camera.zoom},visible=(q,r=150)=>q.x>bounds.left-r&&q.x<bounds.right+r&&q.y>bounds.top-r&&q.y<bounds.bottom+r;
 const rainFrame=editView?.weather!==false&&d.wildLands&&!d.activeRoom&&!t.wildLandsOverview?prepareWildWeather(g,renderer,camera,dt):null;
 if(renderer.animator)renderer.animator.rainHaloFrame=rainActorFrame(g,bounds,rainFrame?.value.rain);
 if(!d.activeRoom&&!t.wildLandsOverview)
  withRailService(t,viewService,()=>observeRailwayTicketView(t,bounds,renderer.cameraOwnerIds));
 const showShip=ship&&!t.wildLandsOverview&&visible(ship,490);
 const showVoidPyramid=d.wildLands&&!d.activeRoom&&t.activeTwilightReality&&visible(NORTH_PYRAMID,400);
 ctx.fillStyle=hiveRoom(d.activeRoom)?'#18191f':d.activeRoom===ASHEN_ROOM?'#101119':d.activeRoom==='moonblossom-sanctum'?'#10182a':d.activeRoom==='verdant-glasshouse'?'#203a37':d.activeRoom===LOBBY_VISIT_ROOM?'#101619':d.activeRoom===FELIX_ARCADE_ROOM?'#13151f':d.activeRoom===WARDROBE_ROOM?'#181a1d':pyramidRoom?'#100c1b':lockboxes?'#171822':story||hogwarts||mystery?'#161820':d.wildLands?'#235765':'#31553b';ctx.fillRect(0,0,w,h);ctx.save();applyWorldCamera(ctx,camera,w,h);
 if(hiveRoom(d.activeRoom)){drawOlthoiHiveScene(renderer,g,w,h,party,trainPrompt);return;}
 if(d.activeRoom===GUILD_ENDLESS_ROOM){t.preparing=false;drawGuildEndlessScene(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(flooZone(d.activeRoom)){t.preparing=false;(d.activeRoom==='moonblossom-sanctum'?MOONBLOSSOM_ZONE:VERDANT_ZONE).drawScene(renderer,g,w,h,party,trainPrompt);return;}
 if(d.activeRoom===LOBBY_VISIT_ROOM){t.preparing=false;drawLobbyVisitScene(renderer,g,w,h,party,trainPrompt);return;}
 if(d.activeRoom===ASHEN_ROOM){t.preparing=false;g.scenery=[];drawAshenScene(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(d.activeRoom===FELIX_ARCADE_ROOM){t.preparing=false;g.scenery=[];drawFelixArcadeScene(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(d.activeRoom===ALIEN_CAVE_ROOM){t.preparing=false;g.scenery=[];drawAlienCaveScene(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(d.activeRoom===WARDROBE_ROOM){t.preparing=false;g.scenery=[];drawWardrobeScene(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(pyramidMazeRoom(d.activeRoom)){drawVoidMazeScene(renderer,g,w,h,bounds,party,followingHeroes,trainPrompt);return;}
 if(pyramidRoom){drawVoidPyramidRoomScene(renderer,g,w,h,bounds,party,followingHeroes,trainPrompt);return;}
 if(lockboxes){drawBankLockboxes(renderer,g,w,h,party);return;}
 if(alley){t.preparing=false;drawDiagonAlley(renderer,g,w,h,[...party,...followingHeroes]);if(!renderer.splitChild)drawTrainTestMap(renderer,g,w,h);return;}
 if(arena){t.preparing=false;drawDiagonArena(renderer,g,w,h,bounds);return;}
 if(pitch){t.preparing=false;drawQuidditchScene(renderer,g,w,h,bounds);return;}
 if(story){t.preparing=false;g.scenery=[];drawCastleScene(renderer,g,w,h,story,party,trainPrompt,followingHeroes);return;}
 if(hogwarts){t.preparing=false;g.scenery=[];drawHogwartsScene(renderer,g,w,h,bounds,party,trainPrompt,followingHeroes);drawTrainTestMap(renderer,g,w,h);return;}
 if(mystery){
  t.preparing=false;g.scenery=[];drawScoobyCaseScene(renderer,g,w,h,bounds,party,scoobyCaseActors(g),trainPrompt);
  drawScoobyCaseStatus(ctx,g,w,h);return;
 }
 if(holidayRoom(d.activeRoom)){t.preparing=false;drawHolidayRoom(renderer,g,w,h,bounds,party,trainPrompt);return;}
 if(showRailway&&withRailService(t,viewService,()=>railAquariumViewer(g,party,renderer.cameraOwnerIds,cs))){
  t.preparing=false;
  withRailService(t,viewService,()=>drawAquariumRailway(renderer,g,w,h,bounds,party,cs,trainPrompt));
  return;
 }
 t.grassSeed=g.seed||42;t.streamCoverage={groundPending:0,propPending:0,propFallback:0,propMissing:0,grassPending:0,grassHoles:0};t.viewZoom=editView?.expand?Math.max(camera.zoom,playDetailZoom):camera.zoom;prepareRailwayView(t,bounds,party,renderer.splitChild?'split:'+renderer.cameraViewId:'shared');mark('setup');t.destructionRevision=g.house?.destructionRevision||0;t.damagedBuildings=(g.house?.walls||[]).filter(o=>o.destroyed||o.sectionDamage).map(o=>({id:o.id,destroyed:o.destroyed,sectionDamage:o.sectionDamage}));t.spriteLibrary=g.spriteLibrary;t.shaderGrass=false;t.fallbackMeadowActive=false;refreshNativeProps(t);
 const detailZoom=editView?.expand?Math.max(camera.zoom,playDetailZoom):camera.zoom;
 const starting=!!t.preparing;
 const opticalActive=!starting&&!t.wildLandsOverview&&cinematicBlurAllowed(renderer,g,party);
 const opticalBulbs=opticalActive?[]:null;
 const opticalFar=tree=>opticalActive&&nativeRasterTrees.has(tree.kind)&&!tree.harvest&&!tree.chipped&&!tree.falling&&!tree.burning&&!tree.depleted&&Math.abs((tree.y-camera.y)*camera.zoom)>h*.39&&
  !party.some(p=>Math.abs(tree.x-p.x)<220&&Math.abs(tree.y-p.y)<220);
 const siegeView=!starting&&!editView&&!d.activeRoom&&!t.wildLandsOverview&&(renderer.animator.crowdIds?.size>=40||renderer.hordeCamera||t.homesteadBoard?.quests?.some(q=>q.horde&&!q.done&&visible(q.home,750)));
 const showCoastalSites=!onCourt(t)&&d.wildLands&&!d.activeRoom&&!t.wildLandsOverview;
 const neighborhood=onCourt(t),courtObjects=neighborhood?[]:null;
 const localWaterSurface=(x,y)=>neighborhood?courtVisualSurface(g,x,y):railwayTravelSurface(d,x,y);
 const {x:homeLeft,y:homeTop,w:homeWidth,h:homeHeight}=villaGround;
 const homeVisible=neighborhood&&bounds.left<homeLeft+homeWidth&&bounds.right>homeLeft&&bounds.top<homeTop+homeHeight&&bounds.bottom>homeTop;
 let forest;
 if(neighborhood){
  forest=homeVisible?wildLandsProps(t,bounds).filter(tree=>tree.id?.startsWith?.('homestead:')||
   tree.x>homeLeft&&tree.x<homeLeft+homeWidth&&tree.y>homeTop&&tree.y<homeTop+homeHeight):g.house?.trees||[];
  if(t.finalGame.western)forest=forest.filter(p=>p.kind==='tree'||p.kind==='snow_tree'||p.kind==='bare_tree');
 }else forest=d.wildLands?(t.wildLandsOverview||cove||cottage||vault||den||hollow?[]:wildLandsProps(t,bounds)):railwayForestProps(t,bounds);
 if(!t.wildLandsOverview){if(wildIceHasMeltedProps(t))forest=forest.filter(p=>!wildIcePropMelted(t,p));g.scenery=forest;}
 if(!starting)prepareSceneryPoses(t,g,bounds,renderer.splitChild?renderer.cameraViewId:'shared');
 mark('props');
 const nests=(g.webs||[]).filter(web=>web.wildNest&&visible(web,web.radius+180)).sort((a,b)=>Number(!!b.wildColonyLink)-Number(!!a.wildColonyLink));
 let nestsPainted=false,firePatchesPainted=false;
 if(neighborhood){
  drawCourt(ctx,bounds,courtObjects,false,g,renderer.animator,lawnMask=>{
   if(detailZoom<.4)return false;
   const lawn=renderer.courtLawn??={lawnMask,seed:42,forestLandscape:{},generatedEnvironment:'forest',
    mapMode:'boundless',scenery:[],bloom:3};
   Object.assign(lawn,{players:g.players,house:g.house,time:g.time,weather:g.weather});
   renderer.courtBlades??=new GrassFieldRenderer();
   return renderer.courtBlades.draw(ctx,lawn,camera,w,h,false,renderer.canvas,[],g);
  },renderer.dynamicShadows&&editView?.shadows!==false);
  if(editView?.shadows!==false)shadeCourt(ctx,bounds,g);
  t.streamCoverage.groundReady=true;
  if(homeVisible){
   // Render the same Wilds layers within the fence and front walk.
   ctx.save();ctx.beginPath();ctx.rect(homeLeft,homeTop,homeWidth,homeHeight);ctx.clip();
  }
 }
 if(d.activeRoom===LAGOON_GROTTO){drawLagoonGrotto(ctx,bounds,t.time);t.streamCoverage.groundReady=true;}
 else if(cove){drawCove(ctx,g);t.streamCoverage.groundReady=true;}
 else if(cottage){drawCottage(ctx,bounds);t.streamCoverage.groundReady=true;}
 else if(vault){drawVaults(ctx,bounds,t.time,t.cemeteryStory);t.streamCoverage.groundReady=true;}
 else if(den){drawDen(ctx,bounds,g);t.streamCoverage.groundReady=true;}
 else if(hollow){drawWildHollow(ctx,bounds,t.time);drawHollowStalactites(ctx,g,visible);t.streamCoverage.groundReady=true;}
 else if(neighborhood&&homeVisible){drawWildBuildingGround(ctx,d,bounds,g);ctx.restore();}
 else if(d.wildLands&&(!neighborhood||homeVisible)){
  timing?.switchTo('floorMs');
  const drawWater=drawWildLandsFloor(ctx,t,bounds,t.wildLandsOverview,starting?null:g,renderer);
  timing?.switchTo(null);
  if(caverns&&detailZoom>=.3)drawCavernLight(ctx,{bounds,props:forest,portal:WILD_LANDS_EXIT,time:t.time,owner:d.activeRoom==='caverns'?t:null,
   tileAt:(x,y)=>wildLandsSurface(d,x,y)==='grass'?nativeWildTile(t,x,y):'cave_void'});
  timing?.switchTo('landmarksMs');
  if(!d.activeRoom&&!t.wildLandsOverview)drawWildWheatSoil(ctx,bounds);
  if(!t.wildLandsOverview||d.activeRoom)drawWildLandsLandmarks(ctx,t,bounds,g);
  timing?.switchTo(null);
  if(!d.activeRoom&&!t.wildLandsOverview)drawLiveSoftTerrain(ctx,g,bounds);
  // Ground silk belongs between the earth and actual grass blades. This uses
  // the normal grass mask, not fake opaque grass painted over the web.
  for(const web of nests)drawGroundWeb(ctx,web,t.time,g);
  nestsPainted=true;
  if(!d.activeRoom&&!t.wildLandsOverview){drawFirePatches(ctx,g);firePatchesPainted=true;}
  // Cold shader compilation can stall the entire cavern entry. The existing native
  // crop sprite fallback remains fully rendered until a surface view has warmed GL.
  if(!starting&&detailZoom>=.3&&(!d.activeRoom||caverns&&renderer.railwayGrass?.gl&&forest.some(isTallCrop))){
   g.forestLandscape=t.forestPlan??={seed:42,routes:[],landmarks:[],cover:[],routeField:new Float32Array(10000).fill(200),paving:{cells:Array(576).fill(0)}};
   renderer.railwayGrass??=new GrassFieldRenderer();
   timing?.switchTo('grassMs');
   t.shaderGrass=renderer.railwayGrass.draw(ctx,g,camera,w,h,false,renderer.canvas);
   t.fallbackMeadowActive=!t.shaderGrass&&!caverns&&(t.streamDisabled||typeof Worker==='undefined')&&fallbackMeadowOptIn(g);
   if(t.fallbackMeadowActive)drawFallbackMeadow(ctx,g,bounds,{build:!underLoad(g)});
   timing?.switchTo(null);
   if(!caverns){
    drawMossbellGround(ctx,bounds);
    timing?.switchTo('environmentMs');
    preserveDiagnosticLighting(ctx,()=>drawForestSunlight(ctx,g,bounds,daylight(g)));
    if(editView?.weather!==false)drawNorthDesertWind(ctx,g,bounds,camera.zoom);
    timing?.switchTo(null);
    drawFossilHollowGround(ctx,bounds);
   }
  }
  if(showCoastalSites){
   drawMermaidLagoonGround(ctx,bounds);
   drawSkullRockGround(ctx,bounds);
  }
  timing?.switchTo('waterMs');
  const drawBanks=drawWater?.();
  if(!starting&&detailZoom>=.3)drawBayouRootFish(ctx,t,forest,bounds,t.time,wildLandsSurfaceAt,wildLandsSurface);
  // Ice, its ripples and fractures belong to the lake floor, beneath every
  // later authored surface (Hogsmeade's wooden floor and station platforms).
  if(!t.wildLandsOverview){drawWildIceLakeDamage(ctx,t,bounds,g);drawHockeyRinkGround(ctx,g,bounds);}
  if(!d.activeRoom&&!t.wildLandsOverview){
   timing?.switchTo('mountainMs');
   drawWildMountain(ctx,bounds,t.time,t,true);
   timing?.switchTo('campusMs');
   if(detailZoom>=.26)drawHogsmeadeGround(ctx,g,bounds);
   drawHogwartsGround(ctx,bounds,d,renderer);
  }
  // Run-up can cover the waterline on the sand apron painted by Greywake.
  timing?.switchTo('waterMs');
  drawBanks?.();
  timing?.switchTo('boundaryMs');
  if(showVoidPyramid)drawVoidPyramidQuicksand(ctx,t.time);
  if(d.wildLands&&!d.activeRoom&&!t.activeTwilightReality&&!t.wildLandsOverview)drawWildDesertQuicksand(ctx,bounds,t.time);
  if(!d.activeRoom&&!starting){
   drawTwilightBoundary(ctx,bounds,t.time,g,t.wildLandsOverview,g.players.find(p=>p.id===leader?.id));
   if(!t.wildLandsOverview){
    if(!t.activeTwilightReality){
     drawNothingIsland(ctx,bounds,t.time,renderer);
     if(desktopPlayers)drawBelowNothingPlayers(ctx,g,renderer);
    }
    drawTwilightLighthouseGround(ctx,g,bounds);
   }
  }
  if(d.activeRoom)drawTwilightLighthouseInterior(ctx,g,bounds);
  timing?.switchTo(null);
  if(homeVisible)ctx.restore();
 }
 else if(!neighborhood){
 drawRailwayForestFloor(ctx,t,bounds,t.time);
 if(!starting){const world=t.forestWorld??={};Object.assign(world,{...g,environment:'forest',generatedEnvironment:'forest',mapMode:'railway',bloom:3,seed:42,scenery:forest,house:null,forestLandscape:t.forestPlan??={seed:42,routes:[],landmarks:[],cover:[],routeField:new Float32Array(10000).fill(200),paving:{cells:Array(576).fill(0)}}});renderer.railwayGrass??=new GrassFieldRenderer();t.shaderGrass=renderer.railwayGrass.draw(ctx,world,camera,w,h,false,renderer.canvas,[],g);preserveDiagnosticLighting(ctx,()=>drawForestSunlight(ctx,world,bounds,daylight(g)));
  drawRailwayWater(ctx,g,d,bounds);

 }
 }
 timing?.switchTo('groundDetailsMs');
 if(d.wildLands&&!d.activeRoom)drawOceanWhale(ctx,g,{layer:'shadow'});
 timing?.switchTo('redwoodMs');
 if(showCoastalSites)drawRedwoodGround(ctx,g,bounds,party,renderer.cameraOwnerIds,1-dark);
 timing?.switchTo('groundDetailsMs');
 drawLiveTerrain(ctx,g,bounds);
 drawHolidayHubGround(ctx,g,visible);
 if(d.wildLands&&!starting&&detailZoom>=.6)drawTracks(ctx,g,p=>visible(p,28));
 if(d.wildLands&&!hollow&&(!t.wildLandsOverview||d.activeRoom))
  drawWildLandsGatePortals(ctx,t,bounds,!!t.activeTwilightReality,true);
 const overlook=overlookMazeFor(g);
 drawOverlookGarden(ctx,overlook,visible,detailZoom>=.28,d.wildLands&&!d.activeRoom?d:null);
 if(overlook)drawOverlookClippings(ctx,g.effects,visible);
 timing?.switchTo(null);
 mark('terrain');if(showRailway){if(detailZoom<.3)drawDistantStations(ctx,t,g,renderer,visible);else drawStationGround(ctx,d,t.time,bounds,editView?.shadows!==false);}
 if(showRailway&&detailZoom>=.4)drawPlatformGrass(ctx,t,bounds);
 if(showRailway)drawStationLights(ctx,d,t.time,dark,'ground');
 const pets=hunterPets(g),cutawayRiders=trainCutawaysForView(renderer,t,party,pets,railGroups);
 const roofForCar=(car,state=carState(car))=>trainRoofForView(renderer,car,state);
 const stationFigures=showRailway?stationSubjects(d,t.time,t.stationCats,bounds):[];
 const courtWaterPaths=neighborhood&&!t.wildLandsOverview&&camera.zoom>=.4&&(renderer.dynamicShadows||pixelLightQuality(g).water||party.some(p=>p.swimming))?courtWaterVisualPaths(g,bounds):null;
 if(neighborhood&&editView?.weather!==false&&!starting&&!t.wildLandsOverview&&camera.zoom>=.4)drawMapleRoadWetness(ctx,g,bounds,renderer.animator);
 const paintWaterDonors=!neighborhood&&!hollow&&!d.activeRoom&&!t.wildLandsOverview&&!starting?
  (pen,view,mirror)=>{
   pen.save();clipPearlwaterTrain(pen,t,view);
   const counts=paintRailReflections(pen,t,exteriorCars,view,carState,roofForCar);
   pen.restore();
   for(const subject of stationFigures){
    const asset=subject.stationAsset;
    if(asset?.destroyed||!(subject.stationProp||asset?.stationDecor||subject.stationCat))continue;
    mirror(subject,Math.max(32,(asset?.w||0)/2),78,subject.kind||asset?.stationDecor?.kind||'station',
     context=>drawStationSubject(context,d,subject,t.time,renderer,party,g));
   }
   return counts;
  }:null;
 // The extended ground vine paths must cross ABOVE the physical track. Keep
 // all other combat ground effects in their existing early pass; overview
 // rail traces remain map annotations rather than physical surfaces.
 const deferPlantTendrils=showRailway&&!t.wildLandsOverview;
 renderer.drawCombatGround(g,w,h,{omitTelegraphs:true,paintWaterDonors,deferPlantTendrils,
  skipReflections:neighborhood?(!party.some(p=>p.swimming)&&!(pixelLightQuality(g).water&&camera.zoom>=.75&&courtWaterPaths?.wet)):!camera.zoom<.75&&!party.some(p=>p.swimming)&&!(pixelLightQuality(g).water&&camera.zoom>=.75&&!d.activeRoom&&!t.wildLandsOverview&&transportWaterVisible(renderer,g,bounds,(x,y)=>railwayTravelSurface(d,x,y)))});
 if(!t.wildLandsOverview)drawReindeerFrost(ctx,t,bounds);
 const showTideglass=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview&&detailZoom>=.35;
 if(showTideglass)drawTideglassGround(ctx,t,bounds);
 if(d.wildLands&&!d.activeRoom&&!t.wildLandsOverview){drawBrinebellGround(ctx,g,bounds);drawReedwatchGround(ctx,g,bounds);drawVentressTells(ctx,g);drawForbiddenForestGround(ctx,g,bounds);}
 const showCastle=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview,bridgeProgress=showCastle?castleBridgeProgress(t):0;
 if(showCastle){
  drawCastleGround(ctx,bounds,g.time,bridgeProgress,dark);
  drawCastleLandscapeGround(ctx,bounds,g.time);
 }
 if(d.wildLands&&!t.wildLandsOverview&&!starting)drawStoryLandmarks(ctx,d.activeRoom,bounds,detailZoom);
 const localStoryMoments=d.wildLands&&!t.wildLandsOverview&&!starting&&detailZoom>=.35?activeStoryMoments(g,bounds):[];
 drawStoryMomentGround(ctx,localStoryMoments);
 if(!starting&&detailZoom>=.36)drawWildCoastalCritters(ctx,g,visible);
 // Maple Court draws its own creek banks. The overworld river runs under the street.
 const riverPlants=!neighborhood&&!hollow&&!starting&&!d.activeRoom&&!t.wildLandsOverview&&detailZoom>=.4?riverBankVegetation(d,bounds,t):[];
 if(riverPlants.length)drawRiverShallows(ctx,g,riverPlants);
 drawToys(ctx,g);
 const mountainViewer=party.find(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 const eyeHeight=mountainViewer?(mountainActorLift(d,mountainViewer)+(mountainViewer.jumpHeight||0)):0;
 const focusStrength=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview&&!neighborhood?clamp((eyeHeight-120)/105,0,1):0;
 const mountainForeground=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview?
  drawWildMountainUpper(ctx,bounds,t.time,t,mountainViewer?mountainActorLift(d,mountainViewer):0,detailZoom>=.4):null;
 const merlockCamps=!starting&&detailZoom>=.34?visibleMerlockCamps(g,visible):[];
 for(const camp of merlockCamps)drawMerlockCampGround(ctx,camp);
 if(!nestsPainted)for(const web of nests)drawGroundWeb(ctx,web,t.time,g);
 const shoreSubjects=[...riverPlants.filter(p=>p.kind==='cattail').map(p=>({...p,riverCattail:p,depth:p.y})),...merlockCampSubjects(merlockCamps,g)];
 const shoreWind=shoreSubjects.length?vegetationWindStrength(g):1;
 if(!t.wildLandsOverview)drawStoragePortals(ctx,g,visible);
 const visibleGrounding=d.wildLands&&!t.wildLandsOverview&&!starting&&detailZoom>=.3;
 const outdoorSunShadows=editView?.shadows!==false&&visibleGrounding&&!d.activeRoom;
 const canopyShadows=editView?.shadows!==false&&detailZoom>=.3;
 const lightProps=[],castProps=[],canopies=[],treeSubjects=[];
 const canopyViewers=worldParty.filter(p=>p.hp>0&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id)));
 const nativeCanopyViewers=!d.activeRoom&&visibleGrounding&&detailZoom>=.4&&canopyViewers.length&&forest.length
  ?closeCanopySubjects(canopyViewers,renderedEnemyActors(g),4,pets,g.villageFollowers||[]) :canopyViewers;
 let drawWheatLayers=false;
 for(const tree of forest){
  if(!tree.eastwoodNoShadow&&visibleGrounding&&visible(tree,184))lightProps.push(tree);
  if(!tree.eastwoodNoShadow&&outdoorSunShadows&&visible(tree,Math.max(184,(tree.size||0)*4.5)))castProps.push(tree);
  if(isNativeForestCanopy(tree)&&tree.treeVariant==='two-tier'||tree.realmPalette==='forbiddenForest'&&nativeRasterTrees.has(tree.kind)){
   // Tall crowns can be visible while roots are below the viewport. Cull
   // by conservative silhouette dimensions, not a symmetric large radius.
   const size=tree.size||110,wide=size*1.2,above=size*(tree.treeVariant==='two-tier'?2.8:2.0);
   if(tree.x+wide<bounds.left||tree.x-wide>bounds.right||tree.y+size*.65<bounds.top||tree.y-above>bounds.bottom)continue;
  }else if(!visible(tree))continue;
  if(tree.graveyard&&detailZoom>=.55){
   if(tree.rose&&!tree.picked)rosePetals(tree,t.time,worldParty,treeSubjects);
   const insect=cemeteryCritter(tree,t.time);
   if(insect)treeSubjects.push({depth:Math.max(tree.y+1,insect.y),insect});
  }
  if(tree.kind==='wild_campsite')treeSubjects.push(...campsiteSubjects(tree));
  else{const canopyFade=detailZoom>=.3&&isNativeForestCanopy(tree)?nativeForestCanopyFade(renderer,tree,nativeCanopyViewers,dt):null;treeSubjects.push({depth:nativeRasterTrees.has(tree.kind)?propBase(tree).y:tree.rootY??tree.y,tree,canopyFade});}
  if(canopyShadows&&['tree','snow_tree','bush','frost_shrub'].includes(tree.kind)&&visible(tree,80))canopies.push(tree);
  if(t.shaderGrass&&isTallCrop(tree)&&visible(tree,78))drawWheatLayers=true;
 }
 const forestNight=!neighborhood&&forestNightActive(t)&&editView?.weather!==false&&detailZoom>=.42&&dark>.55;
 const forestShade=forestNight?forestNightField(renderer,d,bounds):null,forestWispHalos=forestNight?[]:null;
 if(forestNight)prepareForestNightWisps(t,bounds,t.time,dark,treeSubjects,forestWispHalos);
 const cemeteryMist=d.wildLands&&!d.activeRoom&&!starting&&!t.wildLandsOverview&&editView?.weather!==false&&detailZoom>=.42
  ?prepareCemeteryNight(renderer,bounds,t.time,dark,forest,treeSubjects,(x,y)=>wildLandsGround(d,x,y)==='graveyard',t.keeperPair&&!t.keeperHome?[...worldParty,t.keeperPair.man,t.keeperPair.dog]:worldParty,t.cemeteryMarkers,showRailway?exteriorCars:[]):null;
 const forbiddenForestMist=d.wildLands&&!d.activeRoom&&!starting&&!t.wildLandsOverview&&editView?.weather!==false&&detailZoom>=.28&&forestIntersects(bounds,120)?prepareForbiddenForestMist(renderer,bounds,t.time,dark,forest,treeSubjects,(x,y)=>forestMistDensity(x,y)*(forestMainTrailAt(x,y,12)?.49:forestTrailAt(x,y,10)?.75:1),worldParty,FOREST_WISP_MARKERS,Boolean(globalThis.wildboundHandheld?.enabled)):null;
 const cemeteryView=visibleGrounding&&!d.activeRoom&&detailZoom>=.42&&lightProps.some(p=>p.graveyard);
 const extraLights=cottage?cottageLightSources(g):cemeteryView?cemeteryLights(lightProps,cemeteryMist,dark,t.time):[];
 extraLights.push(...lighthouseBeamLights(g),...iriDreamCandleLights(g,worldParty));
 if(localStoryMoments.length)extraLights.push(...storyMomentLights(localStoryMoments));
 if(forbiddenForestMist)extraLights.push(...forbiddenForestMist.lights);
 if(d.wildLands&&!d.activeRoom)extraLights.push(...forbiddenForestLights(bounds,dark,forest));
 // Brinebell's visible lamps share the ground light and night-veil field;
 // generation and shadow casters remain local to the current camera.
 const harborLamps=visibleGrounding&&dark>0?brinebellLampFrame(g,visible):null;
 if(harborLamps?.sources.length){
  extraLights.push(...harborLamps.sources);
  lightProps.push(...harborLamps.blockers);
 }

 if(den)extraLights.push({x:8030,y:3660,height:270,radius:500,intensity:1.05,color:'#ccdcff',owner:'silkfall-ceiling'});
 const residents=cottage?cottageCompany(t):d.wildLands&&!d.activeRoom&&!starting&&!t.wildLandsOverview&&detailZoom>=.3&&
  bounds.right>1900&&bounds.left<4500&&bounds.bottom>5000&&bounds.top<7000
  ?cemeteryResidents(t,cemeteryDoors).filter(a=>visible(a,180)):[];
 renderer.radarSceneActors=residents;
 if(!cottage&&residents.length)extraLights.push(...residentLights(residents,dark,t.time));
 const playerLighting=visibleGrounding?railCharacterLighting(renderer,g,party,cs,lightProps,visible,extraLights):null;
 if(playerLighting&&renderer.propStats)playerLighting.propStats=renderer.propStats;
 const graveSky=cottage&&playerLighting?{x:0,y:0,strength:0,dark:0}:
  playerLighting&&(cemeteryView||residents.length)?cemeterySky(g,playerLighting):null;
 if(cemeteryView&&editView?.shadows!==false)preserveDiagnosticLighting(ctx,()=>drawCemeteryContacts(ctx,lightProps,bounds));
 const priorLighting=renderer.animator.lighting;
 renderer.waterShadowPaths=neighborhood?courtWaterPaths:d.wildLands&&!d.activeRoom&&!t.wildLandsOverview?cachedWildWaterShadowPaths(renderer,d,bounds):null;
 renderer.animator.lighting=playerLighting;
 for(const prop of canopies)preserveDiagnosticLighting(ctx,()=>drawCanopyShadow(ctx,prop,t.time,!outdoorSunShadows||!renderer.dynamicShadows&&['bush','frost_shrub'].includes(prop.kind)));
 if(outdoorSunShadows){
  const casters=renderer.dynamicShadows?[...party,...(renderedEnemyActors(g))].filter(a=>visible(a,80)&&!a.hunterPet&&a.kind!=='forest_fox'):[];
  timing?.switchTo('sunShadowsMs');
  preserveDiagnosticLighting(ctx,()=>drawOutdoorSunShadows(ctx,g,castProps,casters,{strength:playerLighting.sun,bounds,view:renderer,moonlight:true,treesOnly:!renderer.dynamicShadows,
   underCover:a=>localWaterSurface(a.x,a.y)==='water',waterPaths:renderer.waterShadowPaths}));
  timing?.switchTo(null);
 }
 if(ambientOcclusionStrength()&&canopyShadows&&!t.wildLandsOverview&&!starting){
  paintSceneryAO(ctx,renderer,forest,{bounds,baseFor:propBase,visible,cacheKey:'rail:'+String(d.activeRoom||'world')+':'+String(t.activeTwilightReality||''),reduced:siegeView,
   materialFor:(p,b)=>{const surface=localWaterSurface(b.x,b.y);return surface==='water'||surface==='shallow'?'water':aoMaterial(d.activeRoom?'stone':p._biome||(d.wildLands?wildLandsGround(d,b.x,b.y):'forest'));}});
 }
 if(editView?.shadows!==false&&playerLighting){if(playerLighting.probe)preserveDiagnosticLighting(ctx,()=>paintTransportBounce(ctx,playerLighting.probe,camera));preserveDiagnosticLighting(ctx,()=>renderer.worldLights.drawGround(ctx,playerLighting,s=>!s.redwoodTier));}
 drawCemeteryMist(ctx,cemeteryMist);drawCemeteryMist(ctx,forbiddenForestMist);
 // Behind all train/world bodies: no projected beam or lamp pixel ever covers
 // the occupied cabin. The night veil still lights the physical scene.
 if(showRailway&&dark>.15&&!t.wildLandsOverview)for(const [service,cars] of railGroups){
  const engine=cars[0];if(!engine||railStateFor(t,service).derailed)continue;
  const origin=visibleTrainHeadlight(engine,bounds);if(!origin)continue;
  ctx.save();clipPearlwaterTrain(ctx,t,bounds);paintTrainHeadlightBeam(ctx,engine,origin,dark);ctx.restore();
 }

 drawAlienExteriorPassage(ctx,g,party,renderer.cameraOwnerIds);
 renderer.drawWorldLoot(g,w,h);
 const wheatGrounded=new Set();
 if(drawWheatLayers){
  for(const p of worldParty)if(!p.trainRide&&!p.swimming&&!p.vehicleId&&wildTallCropFieldAt(p.x,p.y,0,0,d.activeRoom||null)){
   if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,p,expeditionPartyRenderSize(p,p.trainStudent?TRAIN_STUDENT_RENDER_SIZE:PLAYER_RENDER_SIZE),renderer,g);
   wheatGrounded.add(p.id);
  }
  renderer.railwayGrass.draw(ctx,g,camera,w,h,'wheat-back',renderer.canvas);
 }
 if(showCoastalSites)drawCoveLadder(ctx,visible);
 if(den)drawDenGroundEffects(ctx,g,renderer.dynamicShadows&&editView?.shadows!==false?renderer.animator:null);
 if(showRailway&&detailZoom>=.18)for(const route of [t.route,...(t.otherRoutes||[])])drawTrackBridgeRipples(ctx,d,route,bounds,t.time);
 const paintWaterActor=(pen,actor,size,{footOffset=0,elevated=false,draw}={})=>drawWaterActor(pen,g,actor,size,
  draw??(pose=>renderer.animator.draw(pen,pose,g.time,size)),{
   footOffset,
   supported:()=>onCourt(t)&&!actor.swimming||elevated||stationDeckAt(d,actor.x,actor.y)>0||bridgeSupportAt(t,actor.x,actor.y)||castleBridgeSupport(t,actor.x,actor.y)>0||showCastle&&greyhavenDuelDeckAt(actor.x,actor.y)>0,
  });
 if(showCoastalSites)drawBrinebellPierWater(ctx,g,bounds);
 const below=party.filter(p=>p.underBridge&&!p.trainRide&&p.hp>0);
 if(desktopPlayers)recordNothingDesktopTrees(g,g.players,forest.filter(p=>/tree|palm/i.test(p.kind)));
 for(const p of worldParty)drawMoonwalkShards(ctx,p);
 if(!starting&&d.wildLands&&!t.wildLandsOverview)drawTwilightIslandPeople(ctx,g,bounds,renderer.animator);
 for(const p of worldParty){
  if(onCourt(t)||p.trainRide||(!p.swimming&&!below.includes(p)))continue;
  const {offset,alpha,falling}=twilightSwimPresentation(g.players.find(player=>player.id===p.id)??p);
  if(alpha<=0)continue;
  const pose=offset?{...p,y:p.y+offset}:p;
  // Reflections have their own visibility pass. Include room for the
  // waterfall transition and level-up effects around the actual pose.
  if(!visible(pose,320+Math.abs(p.jumpHeight||0)+Math.abs(p.groundHeight||0)))continue;
  drawMountainForegroundActor(ctx,mountainForeground,pose,0,pen=>{
   pen.save();pen.globalAlpha*=alpha;
   if(falling)renderer.animator.draw(pen,{...pose,swimming:false,animationAction:'jump_fall'},g.time,expeditionPartyRenderSize(pose));
   else if(p.swimming){
    const size=expeditionPartyRenderSize(pose);
    if(!drawUnderWildIceSwimmer(pen,pose,g.time,size))drawSwimmer(pen,pose,g.time,actor=>renderer.animator.draw(pen,actor,g.time,size));
   }
   else paintWaterActor(pen,pose,expeditionPartyRenderSize(pose));
   drawActorLevelUp(pen,g,pose,pose.x,pose.y-(pose.jumpHeight||0));
   pen.restore();
  });
 }
 if(showCoastalSites){drawBrinebellStoneBridge(ctx,g,bounds);drawBrinebellWoodPiers(ctx,g,bounds);}
 const belowBridgeDogs=pets.filter(p=>p.kind==='scooby_doo'&&p.swimming&&p.underBridge&&!p.controlledBy);
 for(const dog of belowBridgeDogs)if(visible(dog,90))drawMountainForegroundActor(ctx,mountainForeground,dog,0,
  pen=>drawHunterPet(pen,dog,g.players.find(p=>p.id===dog.owner)||{},g.time,43,{rainHalo:renderer.animator}));
 if(!neighborhood&&!t.wildLandsOverview&&d.wildLands&&!d.activeRoom)drawBridgeReveal(ctx,bounds,below,area=>drawWildLandsCrossings(ctx,d,area));
 const coachLoot=new Map(),gangwayLoot=[],shipLoot=[];
 const trainLootPose=motion&&(item=>trainLootPosition(grouped?.[railServiceOfRide(t,item.railwaySurface)]||cs,item.railwaySurface));
 for(const item of g.loot||[]){
  const surface=item.railwaySurface;
  if(surface?.kind==='ship'){
   if(showShip&&surface.shipId===ship.id&&visibleShipLevel({pirateRide:surface},shipView))shipLoot.push(item);
  }else if(surface?.kind==='train'){
   const service=railServiceOfRide(t,surface)||viewService,key=service+':'+surface.car;
   if(surface.gangway){if(!railStateFor(t,service).derailed)gangwayLoot.push(item);}
   else {
    if(!coachLoot.has(key))coachLoot.set(key,[]);
    coachLoot.get(key).push(item);
   }
  }
 }
 if(showShip){
  drawPirateShipGround(ctx,ship,shipView);
  if(shipLoot.length)renderer.drawAttachedLoot(g,w,h,shipLoot);
 }
 // Each service runs on its own permanent loop in the same landscape.
 if(showRailway&&detailZoom>=.18)drawNorthernBridgeFoundations(ctx,g,bounds);
 if(showRailway)drawRailwayTracks(ctx,t,bounds,detailZoom<.18,party);
 if(showRailway&&d.wildLands&&!neighborhood&&!d.activeRoom&&!t.wildLandsOverview&&!t.activeTwilightReality){
  // Recessed planks fill the ballast at each trail, leaving both flangeways clear.
  for(const [x,y,sideways] of [[14002,4813,true],[8190,7800,false]]){
   if(x+130<bounds.left||x-130>bounds.right||y+130<bounds.top||y-130>bounds.bottom)continue;
   ctx.save();ctx.translate(x,y);if(sideways)ctx.rotate(Math.PI/2);
   for(const [start,end] of [[-72,-32],[-25,25],[32,72]]){
    for(let v=start;v<end;v+=10){
     ctx.fillStyle='#5a4333';ctx.fillRect(-34,v,68,10);
     ctx.fillStyle=Math.floor(v/10)%2?'#a67651':'#ba895b';ctx.fillRect(-34,v,68,9);
     ctx.fillStyle='#d3ad73';ctx.fillRect(-34,v,68,2);
     for(const u of [-29,27]){ctx.fillStyle='#48372e';ctx.fillRect(u,v+4,2,2);}
    }
   }
   ctx.restore();
  }
 }
 // Rails, sleepers and recessed crossing planks are now below the live
 // tendrils. Retain the normal ground-contact depth beneath bridge cables,
 // warnings, trains, characters and all depth-sorted scenery.
 if(deferPlantTendrils)renderer.drawPlantTendrils(g,w,h);
 if(detailZoom>=.18)drawNorthernBridgeCables(ctx,g,bounds);
 if(!starting&&!t.wildLandsOverview)drawBayouGoblinHutGround(ctx,d,visible);
 // Ground warnings belong on the walkable rail surface, beneath cars and actors.
 renderer.drawCombatTelegraphs(g,w,h);
 for(const boss of g.ghosts||[])if(boss.rainwright&&!boss.room&&boss.windup>0&&visible(boss,250)){
  drawRainwrightSurge(ctx,boss,rainwheelHeight(d,boss.markX,boss.markY));
 }
 for(const p of party){if(!visibleShipLevel(p,shipView))continue;const lift=p.trainVisualLift||surfaceLift(d,p);if(!p.trainRide)paintSwordCharge(ctx,p,g.time,lift);drawBowAim(ctx,p,1,g.time,g,lift);drawHockeyAim(ctx,g,p,g.time);}
 ctx.save();clipPearlwaterTrain(ctx,t,bounds);
 for(const [service,cars] of railGroups){
  if(railStateFor(t,service).derailed)continue;
  for(let i=1;i<cars.length;i++)drawTrainGangway(ctx,cars[i],cars[i-1],bounds);
 }
 if(gangwayLoot.length)renderer.drawAttachedLoot(g,w,h,gangwayLoot,trainLootPose||undefined);
 ctx.restore();
 if(!hollow)drawAlleyGate(ctx,g,visible);
 drawDestruction(ctx,g,p=>visible(p,100),{groundOnly:true});
 drawMoonveilGround(ctx,t,visible);
 const fernGlade=d.wildLands&&!d.activeRoom&&!t.wildLandsOverview&&detailZoom>=.3&&visible(FERN_GLADE,180);
 if(fernGlade)drawFernGladeGround(ctx,t.time);
 if(showCoastalSites)beachCrater(ctx,t,bounds);
 const mireheart=d.wildLands&&!t.wildLandsOverview&&(!d.activeRoom||d.activeRoom==='caverns')
  ?g.liveEditView?.enemies!==false&&g.enemies.find(a=>a.wildSlimeRole==='boss'&&a.hp>0&&wildSlimeScene(g,wildSlimeSite(a))):null;
 if(mireheart)drawWildSlimeTell(ctx,mireheart,visible);
 if(showCoastalSites&&!t.activeTwilightReality)drawDesktopWorldRips(ctx,t,bounds);
 if(d.wildLands&&!d.activeRoom&&!t.wildLandsOverview){drawPuddles(ctx,g);if(!firePatchesPainted)drawFirePatches(ctx,g);}
 else if(d.wildLands&&d.activeRoom&&!t.wildLandsOverview)drawElementalPuddles(ctx,g);
 if(rainFrame)drawWildGroundRain(ctx,g,camera,w,h,rainFrame);
 mark('ground-stations-track');
 timing?.switchTo('subjectSetupMs');
 const localRider=party.some(p=>p.trainRide&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id))&&
  (!grouped||railServiceOfRide(t,p.trainRide)===viewService));
 const trainStaff=[];
 const sharedStaff=renderer.trainRenderFrame?.staff;
 if(showRailway)for(const [service,cars] of railGroups){
  if(!cars.length)continue;
  const needsPeople=detailZoom>=.18&&trainStaffInView(cars,bounds);
  const needsSpeech=service===viewService&&localRider;
  if(!needsPeople&&!needsSpeech)continue;
  let cast=sharedStaff?.get(cars);
  if(!cast){
   cast=withRailService(t,service,()=>({students:trainStudents(g,cars),tailor:trainTailor(g,cars),conductor:trainConductor(g,cars)}));
   sharedStaff?.set(cars,cast);
  }
  const speech=needsSpeech&&!hollow&&!t.wildLandsOverview&&withRailService(t,service,()=>{
   const student=studentSpeech(g,cars,cast.students);
   if(student)return {npc:student.npc,mouth:speechMouth(student.text,student.elapsed)};
   const line=t.conductorSpeech;
   if(line?.until>t.time&&cast.conductor&&party.some(p=>p.trainRide?.car===cast.conductor.car.index&&!p.ui?.trainConductor)){
    return {npc:cast.conductor,mouth:speechMouth(line.text,t.time-(line.started??line.until-7))};
   }
  });
  trainStaff.push({service,cars,...cast,speech});
 }
 const ridersFor=car=>cutawayRiders.filter(p=>p.trainRide&&
  (!car.service||railServiceOfRide(t,p.trainRide)===car.service)&&(p.trainRide.car===car.index||p.trainRide.gangway?.to===car.index))
  .map(p=>({...p.trainRide,...trainLocal(car,p),height:p.jumpHeight||p.groundHeight||0}));
 const passengers=[],exteriorPassengers=new Map();
 for(const {service,cars,students,tailor,conductor,speech} of trainStaff)for(const n of [...students,tailor,conductor]){
  if(!n||detailZoom<.18||!visible(n.actor,90))continue;
  const {car}=n,ride=n.ride||{car:car.index,...n.local,seat:n.seatId,facing:0};
  // Rider visibility is decided against the projected art for this pane.
  const anchor=trainRiderWorld(cars,ride);
  const speaking=n===speech?.npc?{...n.actor,speechMouth:speech.mouth}:n.actor;
  const player={...speaking,y:n.actor.y+20+anchor.z,trainStudent:n.id!=='conductor',trainMaskPoint:anchor,trainRide:{...ride,service}};
  const depth=trainActorDepth({...player,y:anchor.y},cars);
  if(roofForCar(car)===1&&!ride.gangway&&!carState(car).derailed&&!['roof','body','furniture'].some(part=>d.art?.[car.kind+':'+part+':'+trainViewIndex(car.a)])){
   let list=exteriorPassengers.get(car);
   if(!list)exteriorPassengers.set(car,list=[]);
   list.push({depth,actor:{...speaking,trainStudent:n.id!=='conductor'},size:n.actor.trainPuppy?36:n.id==='conductor'?PLAYER_RENDER_SIZE:TRAIN_STUDENT_RENDER_SIZE});
  }else passengers.push({depth,player});
 }
 const frameCarOptions=new Map(),carOptions=car=>{
  if(!frameCarOptions.has(car)){
   const state=carState(car);
   frameCarOptions.set(car,{time:t.time,bellAngle:car.kind==='engine'?trainBellAngle(t.time,state.bellStartedAt):0,distance:motion?.distances[car.service||viewService]??state.distance,speed:state.speed,engine:state.engine,doors:state.doors,
    riders:ridersFor(car),wallVisibility:new Map(),occlusionFrame:{parts:new Map()},cocoaTaken:state.cocoaTaken,
    world:{time:g.time,scenery:forest},view:bounds,roofAlpha:roofForCar(car,state)});
  }
  return frameCarOptions.get(car);
 };
 if(editView?.shadows!==false){
  ctx.save();clipPearlwaterTrain(ctx,t,bounds);
  drawTrainShadows(ctx,exteriorCars.filter(car=>visible(car,car.length+car.width)),bounds);
  ctx.restore();
 }
 const railDepth=showShip?Math.max(...PIRATE_SHIP_LAYOUT.hull.map(p=>pirateShipPoint(ship,p.x,p.y).y)):0;
 const shipSubjects=showShip?[{shipRail:true,depth:railDepth},{shipForeground:true,depth:railDepth+.2}]:[];
 if(showShip&&hollow&&shipView.level==='hold'){
  for(const [part,fixture] of [['chair',WILLY_CHAIR],['table',WRECK_TREASURE_TABLE]]){
   const point=pirateShipPoint(ship,fixture.x-fixture.width*.32,fixture.y+fixture.depth/2);
   shipSubjects.push({wreckTreasure:part,depth:point.y});
  }
 }
 const shipCrew=showShip?pirateCrewActors(g).filter(p=>(editView?.enemies!==false||!p.pirateHostile)&&visibleShipLevel(p,shipView)&&
  (p.hp>0||p.pirateHostile&&(p.deathTimer||0)<3.5)&&visible({x:p.x,y:p.y-p.pirateVisualLift},105)):[];
 for(const actor of shipCrew)shipSubjects.push({pirateActor:actor,depth:actor.y});
 const enemies=[];
 if(!d.activeRoom)visitDiagonCritters(g,a=>{if(visible(a,40))enemies.push({gardenCritter:a,depth:a.departure?Infinity:a.y});},visible);
 for(const actor of [...(renderedEnemyActors(g)),...(g.ghosts||[]),...(g.villageFollowers||[]),...pets,...activePatronuses(g)]){
  if(blackHoleConsumedActor(actor)||actor.northernSquid||actor.skiffCaptain||actor.skiffAboard||actor.controlledBy||actor.pirateRole||belowBridgeDogs.includes(actor)||corpseCleanupProgress(actor)>=1)continue;
  if(actor.hunterPet&&flooCompanionPose(g,actor))continue;
  const actorCars=carsFor(actor);
  if(actor.hunterPet&&(actorCars[actor.trainRide?.car]||actorCars[actor.trainPetHop?.car])){
   const lift=railActorSurface(d,actor,actorCars)+(actor.jumpHeight||0);
   if(visible({x:actor.x,y:actor.y-lift},120))enemies.push({depth:trainActorDepth(actor,actorCars),player:actor,trainPet:true});
   continue;
  }
  if(actor.smokeMonsterRole){
   if(!t.wildLandsOverview)for(const part of smokeMonsterSubjects(actor,visible)){
    const lift=mountainActorLift(d,part);
    const shown=lift?{...part,height:part.height+lift}:part;
    enemies.push({depth:trainActorDepth(part,cs),smokeMonster:shown});
   }
   continue;
  }
  const lift=mountainActorLift(d,actor)||rainwheelHeight(d,actor.x,actor.y);
  const pose=presentedActor(g,actor);
  const enemy=lift?{...pose,y:pose.y-lift}:pose;
  if(visible(actor.kind==='squirrel'&&actor.squirrelTree?{...enemy,y:enemy.y-(actor.groundHeight||0)}:enemy,actor.tickTockCrocodile||actor.wildSlimeRole==='boss'?240:actor.kind==='tiki_crab_witch_doctor'?100:undefined))enemies.push({depth:squirrelCanopyDepth(actor,castleGargoyleDepth(actor,trainActorDepth(actor,cs))),enemy,lift});
 }
 const cacheSubject=detailZoom>=.3?frozenExplorerCacheSubject(t,visible):null;
 const owls=(hollow?[]:g.stationOwls||[]).filter(a=>!a.hidden&&!a.controlledBy&&g.players.some(p=>p.id===a.owner)&&
  visible(a)&&!flooCompanionPose(g,a)).map(owl=>({owl,depth:owl.y}));
 const flooExits=expeditionCompanionSubjects(g,visible,{emergingOnly:true})
  .map(companion=>({flooCompanion:companion,depth:companion.depth}));
 const nearbyCars=trainCarsInView(exteriorCars,bounds,d.art);
 const parkedRides=[];
 if(!neighborhood&&!d.activeRoom&&!t.finalGame?.western&&t.finalGame?.homeRides?.length)drawParked(ctx,g,parkedRides);
 const poolSpringboard=wildHomesteadDivingBoard(d);
 const objects=[
  ...storyMomentSubjects(localStoryMoments),
  ...lootScavengerSubjects(g,visible,renderer.cameraOwnerIds).map(rat=>({lootScavengerRat:rat,depth:rat.y})),
  ...(g.effects||[]).filter(fx=>waterEntrySplashFx(fx)&&visible(fx,110)).map(fx=>({waterEntrySplash:fx,depth:fx.y})),
  ...hockeyDrawables(g,visible),
  ...wardrobeWildsDrawables(g,bounds),
  ...broomTrailParticles(g).filter(q=>visible(q,12)).map(q=>({broomTrail:q,depth:q.depth,lift:q.lift})),
  ...(d.wildLands&&!d.activeRoom&&t.digging?.lichChest&&!t.digging.lichChest.opened&&visible(LICH_TREASURE,65)?[{lichChest:true,depth:LICH_TREASURE.y}]:[]),
  ...parkedRides,
  ...(cottage?cottageSubjects(t.keeperHome&&!t.keeperAsleep):[]),
  ...residents.map(resident=>({resident,depth:resident.depth??resident.y})),
  ...(den||showCoastalSites?denSubjects(g,den,renderer.animator,visible):[]),
  ...(fernGlade?[{sunstone:true,depth:SUNSTONE.y+2},{fernChest:true,depth:FERN_GLADE.y+4}]:[]),
  ...shoreSubjects,...(detailZoom>=.26?hogsmeadeSubjects(g,visible):[]),...(cacheSubject?[cacheSubject]:[]),
  ...(detailZoom>=.28?overlookSubjects(overlook,visible,g).map(subject=>({overlookSubject:subject,depth:subject.depth})):[]),
  ...owls,...flooExits,
  ...(hollow?[]:escapedChocolateFrogs(g)).filter(a=>!a.room&&visible({x:a.x,y:a.y-(a.trainRide?20+(cs[a.trainRide.car]?.z||0):0)},150)).map(frog=>({frog,depth:trainActorDepth(frog,exteriorCars)})),
  ...(hollow||detailZoom<.3?[]:wildBuildingSubjects(d,bounds,g.boundlessSceneryRevision)).filter(q=>visible(q,200)),
 ...treeSubjects,...lighthouseGallerySubjects(g),
  ...(!starting&&!neighborhood&&detailZoom>=.40&&editView?.weather!==false?eastYellowButterflySubjects(g,bounds,forest,dark,rainFrame?.value):[]),
  ...stationFigures
   .filter(q=>{
    if(!(detailZoom>=.3||q.stationCat&&detailZoom>=.18)||!visible(q,500))return false;
    const b=q.stationAsset;
    if(!b||b.kind==='wall_clock'||b.stationDecor?.kind==='owl_crate'||editView||detailZoom<.5||
       renderer.splitChild&&camera.zoom<=.85)return true;
    if(breakableInView(b,bounds))return true;
    timing?.count('stationCulled');
    return false;
   }).map(subject=>({depth:subject.depth,subject})),
  ...nearbyCars.map(car=>({depth:trainCarDepth(car),car})),...enemies,
  ...followingHeroes.filter(p=>visible({x:p.x,y:p.y-surfaceLift(d,p)},180)).map(player=>({player,depth:player.y})),...passengers,...shipSubjects,
  ...worldParty.filter(p=>!p.swimming&&!below.includes(p)&&visibleShipLevel(p,shipView)&&
   visible({x:p.x,y:p.y-surfaceLift(d,p)-(p.jumpHeight||p.groundHeight||0)},180))
   .map(player=>{
    const chair=houseSeats.get(player.id)?.chair,toilet=usingToilet(g,g.players.find(p=>p.id===player.id)||player);
    const overRail=showShip&&player.pirateRide?.level==='deck'&&player.jumpHeight>=PIRATE_RAIL_HEIGHT;
    const depth=overRail?Math.max(railDepth+.1,player.y):chair?houseSeatDepth(chair):houseSofaActorDepth((wildHomesteadAt(d,player.x,player.y)||wildHomesteadYardAt(d,player.x,player.y))?wildHomestead(d):g.house,player,lagoonShelfDepth(t,player,trainActorDepth(player,player.trainRide?carsFor(player):exteriorCars)));
    return {toilet,depth:toilet?toilet.y+toilet.h+.1:player.courtSeat?player.y-32:player.bedRest?player.bedRest.y+player.bedRest.h+.1:poolSpringboardActorDepth(poolSpringboard,player,campLogDepth(g,player)??wagonActorDepth(g,player,carActorDepth(g.house?.vehicles,player,eastwoodActorDepth(d,player,courtRaisedActorDepth(g,player,depth)),g))),player:campLogActor(g,player),houseSeat:chair};
   }),
 ].sort((a,b)=>a.depth-b.depth);
 const visitors=detailZoom>=.3?mysteryVisitors(g).filter(npc=>visible(npc,60)):[];
 const veilChest=detailZoom>=.3?veilGlaiveChestSubject(t,visible):null;
 if(veilChest)objects.push(veilChest);
 for(const npc of visitors)objects.push({mysteryVisitor:npc,depth:npc.y});
 const eastern=showTideglass?tideglassSubjects(t,bounds):[];
 if(showVoidPyramid||d.wildLands&&!d.activeRoom&&!t.activeTwilightReality&&visible(NORTH_PYRAMID,150))
  eastern.push({northPyramid:true,depth:NORTH_PYRAMID.y});
 eastern.push(...northernBridgeSubjects(g,bounds,nearbyCars),...northernRailLandmarks(g,bounds));
 for(const vehicle of hovercarsFor(g))if(visible(vehicle,64))eastern.push({hovercar:vehicle,depth:vehicle.y});
 if(d.wildLands&&!starting&&!d.activeRoom&&!t.wildLandsOverview){
  const viewers=worldParty.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
  const beacon=northernBeaconSubject(bounds,viewers);if(beacon)eastern.push(beacon);
 }
 const pocket=pocketConsoleSubject(g,visible);if(pocket)eastern.push({pocketStation:pocket.station,depth:pocket.depth});
 if(showCastle)eastern.push(...castleExteriorSubjects(bounds,bridgeProgress,party),...castleLandscapeSubjects(bounds,g.time,g));
 if(showCoastalSites){
  const viewers=worldParty.filter(p=>p.hp>0&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id)))
   .map(p=>({actor:p,x:p.x,foot:p.y-surfaceLift(d,p)-(p.jumpHeight||0)-(p.groundHeight||0),depth:trainActorDepth(p,exteriorCars)}));
  const walkers=viewers.filter(({actor:p})=>!p.vehicleId&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.swimming);
  eastern.push(...hogwartsExteriorSubjects(bounds,d,renderer,walkers,dt));
  eastern.push(...beachSubjects(t,bounds,viewers));
  eastern.push(...fossilHollowSubjects(g,bounds,renderer,viewers,dt));
 }
 if(showCastle&&detailZoom>=.28){
  eastern.push(...greyhavenCastSubjects(g,0,renderer.animator,visible).map(subject=>({depth:subject.depth,greyhavenCast:subject})));
 }
 if(showCoastalSites){
  eastern.push(...mermaidLagoonSubjects(bounds,t,g.players));
  if(skullRockIntersects(bounds.left,bounds.top,bounds.right,bounds.bottom))eastern.push({skullRock:true,depth:SKULL_ROCK.y-100});
  eastern.push(...redwoodSceneSubjects(g,worldParty,renderer.cameraOwnerIds,bounds,1-dark,camera.zoom,renderer,dt,editView?.shadows===false?null:playerLighting));
 }
 if(showCoastalSites)eastern.push(...brinebellSubjects(g,bounds,renderer.animator,renderer.cameraOwnerIds,(tree,crownOccludes)=>worldParty.some(p=>!p.room&&p.hp>0&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id))&&(isOccluded(tree,g.spriteLibrary?.[tree.kind],p)||crownOccludes(tree,p)))?.4:1),...reedwatchSubjects(g,bounds,renderer.animator));
 eastern.push(...moonveilSubjects(t,visible));
 const mistDepth=northernMistDepth(t,bounds);
 if(mistDepth!==null)eastern.push({northMist:true,depth:mistDepth});

 if(visitors.length||eastern.length||veilChest){objects.push(...eastern);objects.sort((a,b)=>a.depth-b.depth);}
 const sageHut=!starting&&!t.wildLandsOverview?bayouGoblinHutSubjects(g,party,visible):[];
 if(sageHut.length){objects.push(...sageHut.map(o=>({depth:o.depth,sageHut:o})));objects.sort((a,b)=>a.depth-b.depth);}
 const homeBoard=wildHomesteadBoardTable(d),boardPortal=homesteadBoardSuction(g),testBoard=eventTestBoardInScene(g);
 const testVisible=!!testBoard&&visible(testBoard,100)&&!t.wildLandsOverview;
 const rodStrike=activeRodStrike(g);if(rodStrike&&visible(rodStrike,190))objects.push({rodStrike,depth:rodStrike.y+6});
 const objectiveLabels=[];
 for(const quest of t.homesteadBoard?.quests||[]){
  if((quest.room||null)!==(d.activeRoom||null))continue;
  const pieces=availablePieces(quest);
  for(const point of pieces||[boardQuestPoint(quest)])
  if(visible(point,110)){
   let labelY=point.y;
   while(objectiveLabels.some(prev=>Math.abs(prev.x-point.x)<170&&Math.abs(prev.y-labelY)<15))labelY-=16;
   objectiveLabels.push({x:point.x,y:labelY});objects.push({boardQuest:quest,piece:pieces?point:null,first:!pieces||pieces[0]===point,depth:point.y,labelOffset:point.y-labelY});
  }
 }
 const prize=homeChestAt(t);
 if(prize&&visible(prize,60))objects.push({depth:prize.y+10,homePrize:prize});
 if(homeBoard&&visible(homeBoard,80)||testVisible){
  for(const o of objects){
   if(o.player)o.depth=boardActorDepth(g,o.player,o.depth);
   if(o.enemy)o.depth=boardActorDepth(g,o.enemy,o.depth);
   if(o.enemy?.pianoPerch)o.depth=Math.max(o.depth,o.enemy.pianoPerch.y+65);
  }
  if(homeBoard&&visible(homeBoard,80))objects.push({homeBoard,depth:boardTableDepth(homeBoard)});
  if(testVisible)objects.push({testBoard,depth:boardTableDepth(testBoard)});
  objects.sort((a,b)=>a.depth-b.depth);
 }
if(d.activeRoom==='shadow'){
 for(const prop of shrineProps)objects.push({depth:prop.y,shrineProp:prop});
 objects.push({depth:5478,shadowReliquary:true});
 for(const visitor of shadowReliquaryActors(t.time,party))objects.push({depth:visitor.depth,shadowVisitor:visitor});
 objects.sort((a,b)=>a.depth-b.depth);
}
 if(neighborhood){
  for(let i=objects.length-1;i>=0;i--){
   const o=objects[i];
   const a=o.enemy||o.owl;
   const ownCompanion=!!a&&g.players.some(p=>(o.owl||a.hunterPet)&&a.owner===p.id||a.faction==='ally'&&a.allyOwner===p.id||a.pet&&a.owner===p.id);
   if(o.wildBuildingVehicle&&o.wildBuildingAsset.courtCar||!o.player&&!ownCompanion&&!o.gardenCritter&&!o.homeBoard&&!o.testBoard&&!o.homePrize&&!o.wildBuildingAsset&&!o.tree&&!o.overlookSubject&&!o.hovercar&&!o.northMist&&!o.waterEntrySplash)objects.splice(i,1);
  }
  objects.push(...courtObjects,...parkedHorseSubjects(g).filter(h=>visible(h,120)).map(h=>({depth:h.depth,courtPaint:h.paint})));
  // The court replaces the railway water layer. Sort swimmers with the
  // neighborhood props so they stay visible above the creek and pool.
  for(const p of party)if(p.swimming&&!p.trainRide)objects.push({depth:mapleBridgeSwimmerDepth(p,poolFloatSwimmerDepth(t,p,poolSpringboardActorDepth(poolSpringboard,p,p.y))),courtPaint:pen=>{
   drawSwimmer(pen,p,g.time,actor=>renderer.animator.draw(pen,actor,g.time,expeditionPartyRenderSize(p)));
   drawActorLevelUp(pen,g,p,p.x,p.y);
  }});
  drawHoles(ctx,g);
  objects.sort((a,b)=>a.depth-b.depth);
 }
 const visibleFloats=floatingPlatforms(t).filter(f=>visible(f,f.rx+20));
 if(visibleFloats.length){for(const f of visibleFloats)objects.push({depth:f.y-f.ry-1,courtPaint:pen=>drawFloatingPlatform(pen,g,f)});objects.sort((a,b)=>a.depth-b.depth);}
 // Keep roof surfaces in ground-contact depth order, including Maple Court
 // where the neighborhood filters its world subjects above.
 if(!hollow&&detailZoom>=.3){
  const roofs=wildHomesteadRoofSubjects(g,visible);
  if(roofs.length){objects.push(...roofs);objects.sort((a,b)=>a.depth-b.depth);}
 }
 drawFlocks(ctx,g,false,playerLighting);
 const canopyFocus=showCoastalSites?redwoodFocusTier(g,worldParty,renderer.cameraOwnerIds):0;
 const propWorld=propWorldForView(g);
 timing?.switchTo('batchMs');
 const dreamTreeGuard=prepareDreamTreeGuard(renderer,g,objects);
 const queued=dreamTreeGuard?objects:sceneryBatches(renderer,g,t,objects,(pen,tree)=>{const biome=tree._biome||(d.wildLands?wildLandsGround(d,tree.x,tree.y):'forest');if(detailZoom<.3||detailZoom<.6&&!['tree','snow_tree','palm','leafless_tree','grave_forest_tree','rock','ice_rock','forest_ruin'].includes(tree.kind))drawDistantProp(pen,t,tree,g,biome);else drawNativePropCached(pen,t,tree,g,biome,true,propWorld);});const paintedCars=new Set();
 const stamps=[];
 if(!t.wildLandsOverview&&editView?.enemies!==false)drawZombieTells(ctx,g,visible);
 if(!t.wildLandsOverview&&editView?.enemies!==false)for(const enemy of g.enemies)if(enemy.forestGiant&&enemy.giantBite?.phase==='windup'&&visible(enemy,100))drawEnemyTelegraph(ctx,enemy,g,renderer.cameraOwnerIds);
 const canBatch=(siegeView||renderer.dynamicShadows&&outdoorSunShadows)&&!celShadingEnabled()&&!editView&&!d.activeRoom&&!expeditionReality(g);
 // Finish low scenery and monsters before compositing the high trail and riders.
 const high=o=>o.player||o.lift>=159;
 const redwoodDepthFocus=!editView&&canopyFocus>0,canopyHigh=o=>redwoodGroundFocus(o,canopyFocus,[0,100,196,288,366][canopyFocus]);
 if(redwoodDepthFocus)drawFlocks(ctx,g,true,playerLighting);
 const focusPass=redwoodDepthFocus?[...queued.filter(o=>!canopyHigh(o)),null,...queued.filter(canopyHigh)]:focusStrength?[...queued.filter(o=>!high(o)),null,...queued.filter(high)]:queued;
 let arrivals;
 if(showRailway&&!t.wildLandsOverview)for(const [service,cars] of railGroups){
  const state=railStateFor(t,service),stop=state.lastStationStop;
  if(!stop?.nightArrival||state.derailed||t.time-stop.at>=5)continue;
  const opacity=Math.max(0,1-Math.abs(state.distance-stop.distance)/40);
  if(opacity&&cars.some(car=>trainExhaustInView(bounds,car.x,car.y-car.z,0,car.length/2+car.width+300))){
   const color=arrivalColors(stop,()=>stationLamps(d,t.time),(x,y)=>{
    const surface=railwayTravelSurface(d,x,y);
    return surface==='grass'&&d.wildLands ? wildLandsGround(d,x,y) : surface;
   });
   (arrivals??=[]).push({cars,age:t.time-stop.at,opacity,color});
  }
 }
 function paintArrivalSteam(behind){
  ctx.save();clipPearlwaterTrain(ctx,t,bounds);
  for(const {cars,age,opacity,color} of arrivals)drawArrivalSteam(ctx,cars,age,bounds,opacity,behind,color);
  ctx.restore();
 }
 if(arrivals)paintArrivalSteam(true);
 // Grounded Twilight pools sit beneath all depth-sorted bodies, including crowds.
 if(renderer.animator.twilightReality)for(const o of focusPass)
  if(o?.enemy&&!o.lift)paintTwilightGroundPool(renderer.animator,ctx,o.enemy,g.time,expeditionCreatureRenderSize(o.enemy));
 dreamTreeGuard?.activate();
 try{for(const o of focusPass){
  dreamTreeGuard?.subject(o);
  timing?.subject(o);
 if(!o){
  flushHorde(ctx,stamps,g.crowdStats);
  if(redwoodDepthFocus)softenRedwoodGround(ctx,canopyFocus);
  else{softenMountainFloor(ctx,focusStrength);drawWildMountainUpper(ctx,bounds,t.time,t,eyeHeight,false);}
  continue;
 }
 const z=o.enemy;
 if(o.broomTrail){flushHorde(ctx,stamps,g.crowdStats);drawBroomTrailParticle(ctx,o.broomTrail);continue;}
 if(canBatch&&z?.houseSiege&&actorRainIntensity(renderer.animator.rainHaloFrame,z)<.015&&z.zombieVariant!=='gravebell'&&z.hp===z.maxHp&&z.hp>0&&!o.lift&&!z.groundHeight&&!z.jumpHeight&&!z.swimming&&
   !z.attack&&!z.zombieWindup&&!z.flash&&!z.animationAction&&!z.corpseCleanup&&!z.frozen&&!groundLight(z)&&
   !actorGameplayStatuses(z,g.time).length&&!actorWaterDepth(g,z,{footOffset:1})&&
   !hordeLighting(playerLighting,z,{bodyHeight:22*43/48})?.lights.length){
  const stamp=renderer.animator.zombieStamp(z,g.time,43);
  if(stamp){
   if(!renderer.dynamicShadows||!outdoorSunShadows){
    ctx.save();ctx.fillStyle='rgba(24,18,13,.28)';ctx.beginPath();ctx.ellipse(z.x,z.y,10,3,0,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   stamps.push(stamp);continue;
  }
 }
 flushHorde(ctx,stamps,g.crowdStats);
 if(o.denPaint){o.denPaint(ctx);continue;}
 if(o.lichChest){drawLichChest(ctx,g);continue;}
 if(o.courtPaint){o.courtPaint(ctx);continue;}
 if(o.campsite){drawCampsite(ctx,o.campsite,o.fossilHollow?t.time:g.time,g,!o.fossilHollow,o.campPart,o.index);continue;}
 if(o.northernBeacon){drawBeaconSubject(ctx,g,o);continue;}
 if(o.northMist){drawHouseMist(ctx,t,bounds,'north');drawMistDepth(ctx,t,bounds,'north');continue;}
 if(o.castleExterior){o.paint(ctx);continue;}
 if(o.northPyramid){if(showVoidPyramid)drawVoidPyramid(ctx,t.time);else drawNorthDesertPyramid(ctx);continue;}
 if(o.hogwartsExterior){o.paint(ctx);continue;}
 if(o.brinebellPaint){o.brinebellPaint(ctx);continue;}
 if(o.reedwatchPaint){o.reedwatchPaint(ctx);continue;}
 if(o.greyhavenCast){o.greyhavenCast.paint(ctx);continue;}
 if(o.moonveil){o.paint(ctx);continue;}
 if(o.beachPaint){o.beachPaint(ctx);continue;}
 if(o.fossilHollow){drawFossilHollow(ctx,g,t.time,o);continue;}
 if(o.redwoodPaint){o.redwoodPaint(ctx);continue;}
 if(o.northernRailPaint){o.northernRailPaint(ctx);continue;}
 if(o.pocketStation){drawPocketConsole(ctx,o.pocketStation);continue;}
 if(o.shrineProp){drawShrineProp(ctx,o.shrineProp,t.time);continue;}
 if(o.shadowReliquary){drawShadowReliquaryScene(ctx,t.time);continue;}
 if(o.shadowVisitor){const {actor,size}=o.shadowVisitor;if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,actor,size);renderer.animator.draw(ctx,actor,g.time,size);continue;}
 if(o.mermaidLagoonSubject){drawMermaidLagoonSubject(ctx,o.mermaidLagoonSubject,t.time);continue;}
 if(o.skullRock){drawSkullRockLandmark(ctx,bounds);continue;}
 if(o.wreckTreasure){drawWreckTreasure(ctx,ship,o.wreckTreasure);continue;}
 if(o.merlockCamp){drawMerlockCampFixture(ctx,o,t.time);continue;}
 if(o.sageHut){
  const {npc,paint}=o.sageHut;
  if(npc){if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,npc,48);paintWaterActor(ctx,npc,48);}
  else paint(ctx);
  continue;
 }
 if(o.hovercar){drawMuseumHovercar(ctx,g,o.hovercar);continue;}
 if(o.veilGlaiveChest){drawVeilGlaiveChest(ctx,t);continue;}
 if(o.mysteryVisitor){
  const npc=o.mysteryVisitor;
  if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,npc,npc.dog?38*MYSTERY_DOG_SCALE:PLAYER_RENDER_SIZE);
  if(npc.dog)paintWaterActor(ctx,npc,45,{draw:pose=>drawMysteryDog(ctx,pose,g.time,45)});
  else paintWaterActor(ctx,npc,PLAYER_RENDER_SIZE);
  continue;
 }
 if(o.rodStrike){drawLightningRodStrike(ctx,o.rodStrike);continue;}
 if(o.boardQuest){drawBoardObjective(ctx,o.boardQuest,g.time,o.labelOffset,o.piece,o.first);continue;}
 if(o.homePrize){
  ctx.save();ctx.translate(o.homePrize.x-800,o.homePrize.y-919);
  const chest=t.homeChest;
  chest.victoryChestArt??={lid:0,last:g.time};
  drawVictoryChest(ctx,{...chest,time:g.time,players:g.players,homePrompt:true});
  ctx.restore();continue;
 }
 if(o.testBoard){renderer.boardBase(ctx,g,o.testBoard);renderer.eventTestBoard(ctx,g);continue;}
 if(o.homeBoard){const view=homesteadBoardView(g);renderer.boardBase(ctx,{...view,openingBoard:true},o.homeBoard);renderer.boardTop(ctx,view,o.homeBoard);if(boardPortal)drawHomesteadBoardPortal(ctx,boardPortal,g.time);continue;}
 if(o.tideglass){const {paint,actor}=o.tideglass;if(actor){if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,actor,PLAYER_RENDER_SIZE);paintWaterActor(ctx,actor,PLAYER_RENDER_SIZE);}else paint(ctx);continue;}
 if(o.waterEntrySplash){drawWaterEntrySplash(ctx,g,o.waterEntrySplash);continue;}
 if(o.riverCattail){drawRiverCattails(ctx,o.riverCattail,g.time,shoreWind);continue;}
 if(o.hogsmeade){const {npc,paint}=o.hogsmeade;if(npc){const size=npc.id==='hagrid'?57:(npc.renderSize??48);if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,npc,size);paintWaterActor(ctx,npc,size);}else paint(ctx);continue;}
 if(o.fernChest){drawWildSiteChest(ctx,t,FERN_GLADE);continue;}
 if(o.sunstone){drawSunstone(ctx,t.time,g);continue;}
  if(o.hockeyCoach){drawRailPlayerContact(ctx,d,o.hockeyCoach,48);paintWaterActor(ctx,o.hockeyCoach,48);continue;}
  if(o.hockeyNet){drawHockeyNet(ctx,o.hockeyNet);continue;}
  if(o.hockeyPuck){drawHockeyPuck(ctx,o.hockeyPuck);continue;}
 if(o.frozenExplorerCache){drawFrozenExplorerCache(ctx,t);continue;}
 if(o.shipRail){drawPirateShipRail(ctx,ship,shipView);continue;}
 if(o.shipForeground){drawPirateShipForeground(ctx,ship,shipView);continue;}
 if(o.pirateActor){
  const pirate=o.pirateActor;
  if(editView?.shadows!==false)drawRailPlayerContact(ctx,d,pirate,pirate.pirateSize||45);
  paintWaterActor(ctx,pirate,pirate.pirateSize||45,{
   elevated:surfaceLift(d,pirate)>0,draw:pose=>drawPirateCrewMember(renderer,g,pose),
  });
  continue;
 }
 if(o.overlookSubject){drawOverlookSubject(ctx,o.overlookSubject);continue;}if(o.sceneryBatch){
 const band=o.sceneryBatch,blur=canopyFocus&&inRedwood(REDWOOD_SITE,band.left+band.w/2,band.top+band.h/2,100);
 ctx.save();if(blur)ctx.filter='blur('+(1+canopyFocus*.55)+'px)';drawSceneryBatch(ctx,band);ctx.restore();continue;
}if(o.owl){
  const wet=['water','shallow'].includes(localWaterSurface(o.owl.x,o.owl.y));
  if(!wet&&renderer.dynamicShadows&&editView?.shadows!==false)drawRailPlayerContact(ctx,d,{...o.owl,stationOwl:true},38,renderer,g);
  drawSnowyOwl(ctx,o.owl,g.time,38,{reflection:wet||renderer.dynamicShadows||editView?.shadows===false,rainHalo:renderer.animator});continue;
 }if(o.frog){const a=o.frog,lift=a.trainRide?20+(cs[a.trainRide.car]?.z||0):0;drawChocolateFrog(ctx,{...a,y:a.y-lift},g.time);continue;}if(o.wildBuildingAsset){drawWildBuildingSubject(ctx,g,o);continue;}
 if(o.flooCompanion){drawExpeditionCompanion(ctx,o.flooCompanion,g.time,43,renderer.animator);continue;}
 if(o.lootScavengerRat){drawLootScavengerRat(ctx,o.lootScavengerRat,g.time);continue;}
 if(o.gardenCritter){drawCritter(ctx,o.gardenCritter,g.time);continue;}
 if(o.smokeMonster){drawSmokeMonsterSubject(ctx,o.smokeMonster,g.time);continue;}
 if(o.enemy){
  const enemy=o.enemy;if(blackHoleConsumedActor(enemy))continue;
  const options={elevated:o.lift>0,footOffset:!enemy.kind||enemy.kind==='scooby_doo'||enemy.kind==='tiki_crab_witch_doctor'||enemy.kind==='drowned_reef'||rigSubject(enemy.sprite||enemy.kind)?1:14};
  const gap=canopyFocus-(enemy.redwoodTier||0),soften=gap>0&&!o.lift&&inRedwood(REDWOOD_SITE,enemy.x,enemy.y,65);
  drawMountainForegroundActor(ctx,mountainForeground,enemy,o.lift,layer=>drawRedwoodMovingSubject(layer,enemy,soften?gap:0,hostPen=>paintSquirrelHostGroup(hostPen,g,enemy,tree=>worldParty.some(p=>isOccluded(tree,g.spriteLibrary?.[tree.kind],p))?.4:1,pen=>{
   const slimeBoss=enemy.wildSlimeRole==='boss',size=expeditionCreatureRenderSize(enemy);
   const wetPet=enemy.hunterPet&&!enemy.trainDeck&&!enemy.trainRide&&['water','shallow'].includes(localWaterSurface(enemy.x,enemy.y));
   if(enemy.enemySand||enemy.sandLost){drawEnemySand(pen,enemy,size,g.time,pose=>renderer.animator.draw(pen,pose,g.time,size),options.footOffset);return;}
   if(enemy.kind==='elephant')drawRailPlayerContact(pen,d,enemy,size,renderer,g,editView?.shadows!==false);
   else if(!wetPet&&editView?.shadows!==false&&enemy.hp!==0&&!(enemy.kind==='squirrel'&&enemy.squirrelTree&&enemy.groundHeight>0)){
    if(renderer.dynamicShadows&&(enemy.kind==='forest_fox'||enemy.hunterPet||den&&enemy.denSpider))drawRailPlayerContact(pen,d,enemy,size,renderer,g);
    else if(!(enemy.hunterPet&&enemy.owlVariant)&&(!renderer.dynamicShadows||!outdoorSunShadows||groundLight(enemy)))drawRailPlayerContact(pen,d,enemy,size);
    else if(!groundLight(enemy)&&!['water','shallow'].includes(localWaterSurface(enemy.x,enemy.y)))paintActorAO(pen,enemy,size,{...actorContact(null,enemy,size,true,0),dynamicCast:true,quality:playerLighting?.quality},aoMaterial(enemy._biome));
   }
   drawActorGameplayFx(pen,g,enemy,size,'back');
   if(enemy.hunterPet&&(enemy.owlVariant||enemy.kind==='scooby_doo'&&enemy.swimming))
    drawHunterPet(pen,enemy,g.players.find(p=>p.id===enemy.owner)||{},g.time,size,{dynamicShadow:renderer.dynamicShadows,reflection:wetPet,rainHalo:renderer.animator});
   else if(enemy.reedwatchFighter){
    if(!drawReedwatchActor(pen,enemy,g.time,enemy,renderer.animator))paintWaterActor(pen,enemy,size,options);
   }
   else if(enemy.rainwright)renderer.animator.paintRainActor(pen,enemy,size,c=>drawRainwright(c,enemy,g.time,enemy.x,enemy.y));
   else if(enemy.tickTockCrocodile)drawTickTockCrocodile(pen,renderer.animator,enemy,g.time,43);
   else if(slimeBoss){
    const captives=mireheartCaptives(g,enemy);
    drawMireheart(pen,captives.length?{...enemy,wildSlimeMove:{phase:'ready',elapsed:0,duration:1},animationAction:'idle'}:enemy,size,(pose,scale)=>{
     paintWaterActor(pen,pose,scale,options);
     if(captives.length){
      captives.forEach((p,i)=>renderer.animator.draw(pen,{...p,x:enemy.x+(i-(captives.length-1)/2)*16,y:enemy.y-5+Math.sin(g.time*11+i)*1.5,animationAction:'idle',moving:false,jumpHeight:0,groundHeight:0},g.time,PLAYER_RENDER_SIZE*.93));
      pen.save();pen.globalAlpha*=.36;paintWaterActor(pen,pose,scale,options);pen.restore();
     }
    });
    drawMireheartCaptiveMeter(pen,enemy,captives);
   }
   else if(enemy.group==='mossbell-hollow'&&enemy.wildSlimeRole==='add'&&enemy.hp>0&&enemy.wildSlimeReadyAt>g.time)drawPoolEmergence(pen,enemy,size,g.time,(pose,scale)=>paintWaterActor(pen,pose,scale,options));
   else if(enemy.hp<=0&&drawSkeletonBoneRagdoll(pen,enemy,rigSubject(enemy.sprite||enemy.kind)?.data,{x:enemy.x,y:enemy.y-(enemy.groundHeight||0)},size)){}
   else if(enemy.graveEmergence&&drawGraveEmergence(pen,enemy,g.time,size,(c,pose,time,scale)=>renderer.animator.draw(c,pose,time,scale))){}
   else if(enemy.corpseCleanup)drawCorpseCleanup(pen,enemy,{x:enemy.x,y:enemy.y-(enemy.groundHeight||0)},size,
    ()=>paintWaterActor(pen,enemy,size,options));
   else paintWaterActor(pen,enemy,size,options);
   if(detailZoom>=.3)drawSquirrelCanopyOverlap(pen,g,enemy,size,t.time);
   drawActorGameplayFx(pen,g,enemy,size,'front');
   drawEnemyHealth(pen,enemy,size);drawBullywugCampEmote(pen,enemy,size,t.time);
   drawEnemyAwareness(pen,g,enemy,size);
  },expeditionCreatureRenderSize(enemy))));
  continue;
 }
 if(o.petal){drawRosePetal(ctx,o.petal);continue;}
 if(o.cottageFixture){paintCottageFixture(ctx,o.cottageFixture,g);continue;}
 if(o.resident){
  const a=o.resident;
  if(a.asleep){
   drawBedSleeper(ctx,{...silasActor(a),bedRest:keeperBed,bedRestAge:t.time},t.time,renderer.animator,48);
   continue;
  }
  paintCemeteryProp(ctx,{...a,kind:'resident',graveyard:true,size:42},playerLighting,graveSky,cemeteryMist,
   pen=>drawCemeteryResident(pen,a,t.time,cottage?0:dark));
  continue;
 }
 if(o.wisp){drawWisp(ctx,o.wisp);continue;}
 if(o.insect){drawGraveyardCritter(ctx,o.insect,t.time);continue;}
 if(o.subject){if(o.subject.stationCat&&editView?.shadows!==false)drawRailPlayerContact(ctx,d,o.subject,34);drawStationSubject(ctx,d,o.subject,t.time,renderer,party,g);continue;}if(o.tree){ctx.save();if(/tree|palm/.test(o.tree.kind)&&!o.tree.falling&&!o.tree.fallen)blackHoleTreeTransform(ctx,g,o.tree);if(canopyFocus&&inRedwood(REDWOOD_SITE,o.tree.x,o.tree.y,65))ctx.filter="blur("+(1+canopyFocus*.55)+"px)";if(o.tree.eastwoodPart)ctx.globalAlpha*=eastwoodFadeForView(renderer,d,o.tree,canopyViewers,dt);else if(!isNativeForestCanopy(o.tree)&&canopyViewers.some(p=>isOccluded(o.tree,g.spriteLibrary?.[o.tree.kind],p)))ctx.globalAlpha=.4;const biome=o.tree._biome||(d.wildLands?wildLandsGround(d,o.tree.x,o.tree.y):'forest');paintCemeteryProp(ctx,o.tree,playerLighting,graveSky,cemeteryMist,pen=>{
  if(o.tree.kind===COTTAGE)return drawLodge(pen,t.time,dark);
  if(o.canopyFade){drawNativeForestFade(pen,o.tree,t.time,propWorld(biome),o.canopyFade);if(o.tree.harvest&&detailZoom>=.3)drawTreeHarvestProgress(pen,o.tree,t.time);return;}
  if(o.tree.kind!=='grave_briar'&&!(o.tree.kind==='pumpkin_crop'&&t.time-o.tree.pickWiggleAt>=0&&t.time-o.tree.pickWiggleAt<.52)&&(detailZoom<.3||detailZoom<.6&&!['tree','snow_tree','palm','leafless_tree','grave_forest_tree','rock','ice_rock','forest_ruin'].includes(o.tree.kind)))drawDistantProp(pen,t,o.tree,g,biome);else drawNativePropCached(pen,t,o.tree,g,biome,false,propWorld,opticalFar(o.tree));
 },canopyFocus?null:bounds,()=>drawNativePropCached(null,t,o.tree,g,biome,false,undefined,opticalFar(o.tree)),
    !editView&&detailZoom>.85&&!g.spriteLibrary?.[o.tree.kind]&&underLoad(g)?t.time:undefined);
 dreamTreeGuard?.skip();
 if(o.tree.votive&&graveSky)drawVotive(ctx,o.tree,t.time,dark);
 if(o.canopyFade)ctx.globalAlpha*=Math.min(o.canopyFade.lower,o.canopyFade.upper);
 if(o.tree.forestSilk&&detailZoom>=.4)drawForbiddenSilkCanopy(ctx,o.tree,t.time,g,bounds);
 else if(nests.length&&/tree|palm|gravestone|mausoleum|cemetery_fence/.test(o.tree.kind)){
  let opacity=0;
  for(const web of nests){
   const distance=webDistance(web,o.tree.x,o.tree.y),reach=webReach(web)+(o.tree.size||0)*.32;
   if(distance<reach)opacity=Math.max(opacity,webSilkOpacity(web.clearProgress,distance/reach));
  }
  if(opacity>0){ctx.save();ctx.globalAlpha*=opacity;drawTreeWeb(ctx,{...o.tree,webbed:true},t.time,g);ctx.restore();}
 }
 if(renderer.dynamicShadows&&canopyShadows)drawLeafShade(ctx,o.tree,g.time,g.sky?.elapsed,canopyFocus?null:bounds);
 ctx.restore();continue;}if(o.player){const p=o.player;if(firstPerson?.id===p.id&&camera.zoom>1.5)continue;if(mireheartCaptive(g.players.find(q=>q.id===p.id)||p))continue;if(p.vehicleId||p.brinebellBoat||drawBedSleeper(ctx,p,g.time,renderer.animator))continue;const studentSize=expeditionPartyRenderSize(p,p.trainPuppy?36:p.trainStudent?TRAIN_STUDENT_RENDER_SIZE:PLAYER_RENDER_SIZE),r=p.trainRide,seat=r?.seat;
 if(neighborhood&&p.stun>0&&p.wireShockUntil>g.time){paintShock(ctx,p,g.time);continue;}
 if(o.toilet){drawToiletUser(ctx,p,o.toilet,g,renderer.animator,studentSize);continue;}
 if((neighborhood||t.finalGame?.homeRides?.length)&&drawYardPlayer(ctx,g,p,renderer.animator,studentSize))continue;
 if(neighborhood&&p.courtSeat){
  renderer.animator.draw(ctx,courtSeatPose(g,p,studentSize),g.time,studentSize);
  continue;
 }
 if(o.houseSeat){
  const actor=houseSeatPose(p,o.houseSeat,studentSize);
  drawActorGameplayFx(ctx,g,actor,studentSize,'back');
  renderer.animator.draw(ctx,actor,g.time,studentSize);
  drawActorGameplayFx(ctx,g,actor,studentSize,'front');
  continue;
 }
 if(drawMapleRider(ctx,g,p,renderer.animator))continue;
 if((showCastle||p.stableHorseId)&&drawGreyhavenRider(ctx,g,p,renderer.animator))continue;
 if(isAstralSteed(p)){
  const paintMount=pose=>{
  const flightHeight=p.jumpHeight||0;
  const flying=isAstralSteedFlying(p);
  const mount={...pose,y:pose.y-surfaceLift(d,p)-(p.groundHeight||0),coat:'astral',winged:true,flightHeight,
   flightBlend:flying?Math.min(1,flightHeight/48):0,
   animationAction:flying?(p.jumpHeld?'fly':'glide'):flightHeight>0?'jump':p.moving?horseUrgeGait(p.moveSpeed||0):'idle',
   poseTime:flightHeight>0&&!flying?Math.min(1,(p.jumpAge||0)/.38):undefined};
  drawGreyhavenHorse(ctx,mount,g.time,'pinto',{...p,broomMount:null,broomPet:null,horseUrgeCue:Math.max(0,(p.broomMount.spurCueUntil||0)-p.broomMount.time)},renderer.animator);
  };
  if(p.sink>0)drawSinking(ctx,p,paintMount);else paintMount(p);
  continue;
 }
 const boardPull=boardPortal&&homesteadBoardSuction(g,p.id);
 if(boardPull){drawHomesteadSuctionActor(ctx,renderer,p,boardPull,g.time,studentSize);continue;}
 if(p.boardArrivalAt!=null&&t.time>=p.boardArrivalAt&&t.time-p.boardArrivalAt<.55){
  const u=1-(t.time-p.boardArrivalAt)/.55;
  drawHomesteadSuctionActor(ctx,renderer,p,{u,x:p.x,y:p.y,actorX:p.x,actorY:p.y,table:{surfaceHeight:0}},g.time,studentSize);continue;
 }
 const ownCars=carsFor(p);
 const rideAnchor=r?(p.trainRenderAnchor||trainRiderWorld(ownCars,r)):null;
 const maskPoint=p.trainMaskPoint||(seat?rideAnchor:p);
 // Keep the matte at the physical seat while lifting the native seated pose onto its cushion.
 const lift=r?20+rideAnchor.z+(seat&&!p.trainMaskPoint?PLAYER_SEAT_LIFT:0):surfaceLift(d,p);
 const departed=t.departureBeatByService?.[(t.railServiceState&&r?railServiceOfRide(t,r):t.railService)||'main'];
 const beatAge=t.time-departed;
 const recoil=r&&beatAge>=0&&beatAge<.4?Math.sin(beatAge*25)*Math.exp(-beatAge*8)*2.5:0;
 const shownPlayer=presentedActor(g,p);
 const actor={...p,x:shownPlayer.x,y:shownPlayer.y-lift-recoil,animationAction:p.rvLoftClimb?'walk':seat||p.rvRest&&p.rvRest!=='bed'?'train_sit':p.animationAction};
 ctx.save();clipPearlwaterTrain(ctx,t,bounds,actor);
 if(r)paintSwordCharge(ctx,p,g.time);for(const fx of g.effects||[])if(fx.owner===p.id&&fx.trainCar!=null&&fx.swordPolish&&fx.swordPolish!=='impact'){const car=ownCars[fx.trainCar];if(car){const q=trainWorld(car,fx.trainX,fx.trainY);drawSwordCombatEffect(ctx,{...fx,x:q.x,y:q.y-20-(car.z||0)});}}paintSwordAfterimages(ctx,actor,g.time,studentSize,(c,a,time,size)=>renderer.animator.draw(c,a,time,size),lift);
 const foreground=detailZoom<.18?[]:(r?ownCars:nearbyCars).filter(car=>paintedCars.has(car)&&Math.abs(maskPoint.x-car.x)<Math.abs(Math.cos(car.a))*car.length/2+Math.abs(Math.sin(car.a))*car.width/2+100&&Math.abs(maskPoint.y-car.y)<Math.abs(Math.sin(car.a))*car.length/2+Math.abs(Math.cos(car.a))*car.width/2+150).sort((a,b)=>trainCarDepth(a)-trainCarDepth(b)).map(car=>({car,rider:{...trainLocal(car,maskPoint),height:p.jumpHeight||p.groundHeight||0,floor:r?20:(p.trainGround||0)-car.z,seatCushionId:r?.car===car.index&&seat?.startsWith(car.id+':')?seat.slice(car.id.length+1):null},options:{...carOptions(car),design:d}}));
 actor.characterSurfaceLift=lift;
 drawMountainForegroundActor(ctx,mountainForeground,actor,lift,mountainPen=>drawTrainRiderLayer(mountainPen,renderer,actor,foreground,pen=>{
  if(editView?.shadows!==false&&visibleGrounding&&!p.rvCabin&&!o.trainPet&&!wheatGrounded.has(p.id))drawRailPlayerContact(pen,d,actor,studentSize,renderer,g);
  drawActorGameplayFx(pen,g,actor,studentSize,'back');
  if(!o.trainPet&&fishingPole(p))drawFishingSchool(pen,g,p);
  if(!o.trainPet&&p.waterFishing)drawFishingLine(pen,p,g.time,{layer:'back',size:studentSize});
  if(o.trainPet){
   const owner=g.players.find(q=>q.id===p.owner)||{};
   const pose=actor.owlVariant&&actor.jumpHeight?{...actor,owlHeight:(actor.owlHeight||0)+actor.jumpHeight}:actor;
   if(renderer.dynamicShadows&&editView?.shadows!==false)drawRailPlayerContact(pen,d,pose,studentSize,renderer,g);
   drawHunterPet(pen,pose,owner,g.time,studentSize,{dynamicShadow:renderer.dynamicShadows,rainHalo:renderer.animator});
  }else if(p.trainPuppy)drawNorthernTrainPuppy(pen,actor,g.time,studentSize);
  else if(p.sink>0)drawSinking(pen,actor,pose=>renderer.animator.draw(pen,pose,g.time,studentSize));
  else{
   const fade=mistOpacity(cemeteryMist,p);
   if(fade){pen.save();pen.globalAlpha*=1-fade*.92;}
   if(p.rvRest==='bed'){
    const rv=g.house.vehicles.find(v=>v.id===p.rvCabin);
    drawRvSleepingActor(pen,rv,actor,g.time,studentSize,renderer.animator);
   }else{
    if(p.rvRest){
     const rv=g.house.vehicles.find(v=>v.id===p.rvCabin),a=rv?.heading||0;
     renderer.animator.draw(pen,{...actor,faceX:-Math.cos(a),faceY:-Math.sin(a),
      y:actor.y-34+TRAIN_SEATED_PELVIS_HEIGHT*studentSize/48,groundHeight:0,step:0},g.time,studentSize);
    }else paintWaterActor(pen,actor,studentSize,{elevated:lift>0});
   }
   if(fade)pen.restore();
  }
  if(!o.trainPet&&p.waterFishing)drawFishingLine(pen,p,g.time,{layer:'front',size:studentSize});
  if(!o.trainPet)drawFishingPrompt(pen,g,p);
  if(showCoastalSites&&!r&&!o.trainPet)drawRedwoodActorDapple(pen,actor,p,studentSize,1-dark,g.time);
  drawActorGameplayFx(pen,g,actor,studentSize,'front');drawResurrectionPrompt(pen,g,actor,actor.x,actor.y);drawHappySparkles(pen,actor,g.time);
 },timing));ctx.restore();continue;}const car=o.car,service=car.service||viewService,state=carState(car);if(state.derailed&&car.sink>=1)continue;ctx.save();if(state.derailed){ctx.globalAlpha=Math.max(0,1-car.sink*.85);const waterY=car.y+12;ctx.beginPath();ctx.rect(car.x-car.length-200,waterY-car.length-400,car.length*2+400,car.length+400);ctx.clip();}
  if(!state.derailed)clipPearlwaterTrain(ctx,t,bounds);
  if(detailZoom<.18){const roofAlpha=roofForCar(car,state);withRailService(t,service,()=>drawDistantTrain(ctx,t,d,car,roofAlpha));ctx.restore();paintedCars.add(car);continue;}
  const items=coachLoot.get(carKey(car)),options=carOptions(car);
  const paintLoot=items?.length&&options.roofAlpha<.995?()=>{
   ctx.save();ctx.translate(-car.x,-car.y+car.z);
   renderer.drawAttachedLoot(g,w,h,items,trainLootPose||undefined);
   ctx.restore();
  }:undefined;
  const inside=exteriorPassengers.get(car);
  const paintInterior=inside?roof=>{
    timing?.switchTo('npcMs');
   ctx.save();ctx.translate(-car.x,-car.y+car.z);
   for(const {actor,size} of inside.sort((a,b)=>a.depth-b.depth)){
    timing?.count('npcSubjects');
    drawExteriorPassenger(ctx,renderer,actor,size,g.time,roof,car,pen=>{
     if(actor.trainPuppy)drawNorthernTrainPuppy(pen,actor,g.time,size);
     else renderer.animator.draw(pen,actor,g.time,size);
    },timing);
   }
   ctx.restore();
   timing?.switchTo('trainBodyMs');
  }:paintLoot;
  drawTrainCar(ctx,d,car,options,paintInterior);ctx.restore();paintedCars.add(car);
 }

 dreamTreeGuard?.foreground();
 timing?.switchTo('npcMs');
 flushHorde(ctx,stamps,g.crowdStats);
 if(d.wildLands&&!d.activeRoom)drawOceanWhale(ctx,g,{layer:'surface'});
 renderer.animator.lighting=priorLighting;
 timing?.switchTo('environmentMs');
 if(!redwoodDepthFocus)drawFlocks(ctx,g,true,playerLighting);
 const grassOccluders=t.shaderGrass&&!neighborhood?forest.filter(p=>['bush','frost_shrub','grave_briar'].includes(p.kind)&&visible(p,84)&&!p.depleted&&!p.destroyed):[];
 if(!neighborhood&&drawWheatLayers)renderer.railwayGrass.draw(ctx,g,camera,w,h,'wheat',renderer.canvas,grassOccluders);
 if(grassOccluders.length)renderer.railwayGrass.draw(ctx,g,camera,w,h,'meadow-props',renderer.canvas,grassOccluders);
 timing?.switchTo(null);
 if(editView?.enemies!==false)drawNightEnemyEffects(ctx,g);
 if(editView?.enemies!==false)for(const enemy of g.enemies){
  if((enemy.reedPounce||enemy.speciesCombat?.channel||enemy.kind==='dragon'&&enemy.dragonAttack)&&enemy.state==='windup'&&visible(enemy,300))drawEnemyTelegraph(ctx,enemy,g,renderer.cameraOwnerIds);
 }

 drawKnownHearthRunes(ctx,g,RUNE_SHOP,renderer.cameraOwnerIds);
 mark('subjects');if(!neighborhood&&showRailway)drawTrainBridgeWater(ctx,t,visible);drawNightEquipment(ctx,g);renderer.drawCombatProjectiles(g,w,h,shot=>!shot.pirateRide||showShip&&visibleShipLevel(shot,shipView));drawBoardBananas(ctx,g,visible);drawImpBombs(ctx,g);renderer.drawCombatEffects(g);if(d.wildLands&&!d.activeRoom&&!t.wildLandsOverview){drawElementalFireballs(ctx,g);drawWetDrips(ctx,g,null,renderer.cameraOwnerIds);}drawDestruction(ctx,g,p=>visible(p,100),{airOnly:true});
 if(!neighborhood&&d.wildLands&&!d.activeRoom&&!starting&&!t.wildLandsOverview)drawTwilightForeground(ctx,bounds,t.time);
 if(d.wildLands&&!d.activeRoom&&!starting&&detailZoom>=.6)drawFallingLeaves(ctx,g,p=>visible(p,30),forest);
 if(!hollow&&detailZoom>=.3)drawWildHomesteadDetails(ctx,g,visible);
 if(showShip){
  drawPirateShipEffects(ctx,ship,shipView);
  const line=pirateCrewSpeech(g),speaker=line&&shipCrew.find(actor=>actor.id===line.actorId&&actor.hp>0);
  if(speaker&&visible({...speaker,y:speaker.y-(speaker.pirateVisualLift||0)},30)){
   const speech=drawPirateCrewSpeech(ctx,speaker,line.text,bounds);
   if(speech){
    const {x,y,w:width,h:height}=speech;
    recordPlayHud(renderer,w/2+(x-camera.x)*camera.zoom-2,h/2+(y-camera.y)*camera.zoom-2,
     width*camera.zoom+4,height*camera.zoom+8);
   }
  }
 }
 if(!starting&&detailZoom>=.36)drawWildCoastalCritters(ctx,g,visible,renderer.animator);
 }finally{dreamTreeGuard?.finish();}
 if(showCoastalSites&&detailZoom>=.26)preserveDiagnosticLighting(ctx,()=>drawRedwoodLight(ctx,bounds,g.time,1-dark));
 timing?.switchTo('environmentMs');
 if(editView?.weather!==false&&editView?.shadows!==false&&!starting&&detailZoom>=.42)drawWildCloudShadows(ctx,g,bounds,(x,y)=>localWaterSurface(x,y)==='water');
 if(showRailway)for(const [service] of railGroups)for(const p of railStateFor(t,service).particles||[]){
  const cloud=p.kind==='smoke'||p.kind==='steam',x=Math.round(p.x/2)*2,y=Math.round(p.y/2)*2;
  if(!trainExhaustInView(bounds,x,y,p.size,cloud?trainCloudExtent(p):0))continue;
  const remaining=p.life/p.max;
  ctx.save();clipPearlwaterTrain(ctx,t,bounds);ctx.globalAlpha=(p.kind==='smoke'?.52:.8)*Math.min(1,remaining*2,(1-remaining)*9);
  if(cloud)drawPixelTrainCloud(ctx,p,x,y);
  else{ctx.fillStyle=p.kind==='spark'?'#ffe79d':'#f5aa4f';ctx.fillRect(x,y,p.size,p.size);}
  ctx.restore();
 }
 timing?.switchTo('lightsMs');
 // The same cached pools add warm reflected color to low scenery and
 // characters, not just the terrain underneath them. Keep shadows and
 // the night-veil mask in the shared native light pipeline.
 if(harborLamps?.sources.length&&playerLighting&&editView?.shadows!==false)preserveDiagnosticLighting(ctx,()=>{
  ctx.save();ctx.globalAlpha*=.44;
  renderer.worldLights.drawGround(ctx,playerLighting,isBrinebellLamp);
  ctx.restore();
 });
 if(cottage&&dark>0)preserveDiagnosticLighting(ctx,()=>renderer.worldLights.drawNightVeil(ctx,playerLighting,bounds,w,h,dark*.72));
 else if(!den&&!hollow&&!caverns&&dark>0)preserveDiagnosticLighting(ctx,()=>renderer.worldLights.drawNightVeil(ctx,d.activeRoom?null:playerLighting,bounds,w,h,dark,forestShade,forestWispHalos));
 if(forbiddenForestMist){
  // Pale suspended moisture catches moonlight after the night veil, preserving
  // depth and trail visibility without lifting every pixel of the scene.
  ctx.save();ctx.globalAlpha*=.13+.12*dark;drawCemeteryMist(ctx,forbiddenForestMist);ctx.restore();
  drawForestLampCores(ctx,bounds,dark,forest);
 }
 if(harborLamps?.sources.length)preserveDiagnosticLighting(ctx,()=>drawBrinebellLampCores(ctx,harborLamps.sources));
 if(arrivals)paintArrivalSteam(false);
 drawCemeteryDust(ctx,cemeteryMist,bounds,t.time);if(forbiddenForestMist&&detailZoom>=.45)drawCemeteryDust(ctx,forbiddenForestMist,bounds,t.time);
 if(hollow||d.wildLands&&!d.activeRoom)preserveDiagnosticLighting(ctx,()=>drawMountainLights(ctx,bounds,t.time,hollow,dark));
 if(neighborhood&&dark>0)neighborhoodLights(ctx,bounds,g,dark);
 if(showTideglass)drawTideglassLights(ctx,t,bounds,dark);
 if(showCastle)drawCastleLights(ctx,bounds,dark,g.time);
 if(showCoastalSites)drawHogwartsLights(ctx,bounds,dark,d);
 if(showCoastalSites)drawMermaidLagoonMoonlight(ctx,bounds,t.time,dark);
 if(showRailway)drawStationLights(ctx,d,t.time,dark,'bulb',opticalBulbs?(l)=>{
  if(opticalBulbs.length<24&&l.raise&&dark>.04)opticalBulbs.push({x:l.glass?.x??l.x+1,y:l.glass?.y??l.y-l.raise,radius:l.r,intensity:Math.min(1,(l.gain??.65)*dark*1.3),color:l.glow||'#ffd493'});
 }:undefined);
 if(!t.wildLandsOverview)drawBayouGoblinHutLamp(ctx,d,visible,dark);
 if(showCoastalSites)drawReedwatchLights(ctx,g,bounds,dark);
 timing?.switchTo(null);
 if(!hollow&&detailZoom>=.3)drawWildHomesteadDetails(ctx,g,visible,true);
 if(!t.wildLandsOverview)for(const p of worldParty)if(p.breathVisible>0&&visibleShipLevel(p,shipView)){
  const {offset,alpha,falling}=twilightSwimPresentation(g.players.find(player=>player.id===p.id)??p);
  if(alpha>0&&!falling)drawBreath(ctx,offset||alpha<1?{...p,y:p.y+offset,breathVisible:p.breathVisible*alpha}:p);
 }
 drawDepartedHeroes(ctx,g,renderer.animator);
 const mistTransform=t.finalGame&&!t.finalGame.opened?ctx.getTransform():null;
 drawHouseMist(ctx,t,bounds,mistDepth===null?'all':'foreground');
 ctx.restore();
 if(!starting&&!d.activeRoom&&!t.wildLandsOverview&&!t.activeTwilightReality&&shipView.level==='shore')preserveDiagnosticLighting(ctx,()=>drawSunriseLight(ctx,g,renderer,w,h));
 if(!neighborhood)preserveDiagnosticLighting(ctx,()=>drawTwilightWorld(renderer,g,w,h));
 if(mistTransform){ctx.save();ctx.setTransform(mistTransform);drawMistDepth(ctx,t,bounds,mistDepth===null?'all':'foreground');ctx.restore();}
 if(playerLighting?.quality.atmosphere&&!starting&&!t.wildLandsOverview&&!t.activeTwilightReality&&shipView.level==='shore')preserveDiagnosticLighting(ctx,()=>paintTransportAtmosphere(ctx,g,renderer,{w,h,camera,scenery:lightProps,sources:playerLighting.sources,sun:playerLighting.sun,ambient:playerLighting.ambient,dt,outdoors:!d.activeRoom,rain:rainFrame?.value?.rain||0,quality:playerLighting.quality}));
 if(opticalActive)applyCinematicWorldBlur(renderer,g,w,h,party,camera,()=>{
  // Reuse this view's existing actual character-light field and the exact
  // visible bulbs reported by the station paint; do not scan the world again.
  return {primary:playerLighting?.sources,field:playerLighting?.field,extra:playerLighting?opticalBulbs:[...extraLights,...opticalBulbs]};
 });
 if(firstPerson){const amount=clamp((camera.zoom-1.4)/.8,0,1);renderer.firstPersonProjection=guardedFirstPersonProjection(renderer,firstPerson,w,h,amount,reduceFx);paintFirstPersonCamera(ctx,w,h,firstPerson,amount);}
 // Native HUD boundary: the optional low-resolution world target is
 // composited before all existing screen-space typography and map UI.
 ctx=finishAdaptiveWorld(renderer);
 if(showCoastalSites){
  const residentLine=g.players.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id))
   .map(p=>redwoodSpeech(g,p)).find(Boolean);
  const speech=drawRedwoodSpeech(ctx,residentLine,w,h,camera,t.time);
  if(speech)recordPlayHud(renderer,speech.x-2,speech.y-2,speech.w+4,speech.h+8);
 }
 timing?.switchTo('environmentMs');
 if(editView?.weather!==false&&d.wildLands&&!d.activeRoom&&!t.wildLandsOverview)drawWildWeather(ctx,g,renderer,camera,w,h,dt,rainFrame);
 timing?.switchTo(null);
 // The retreat crosses the top HUD. Keep the wall clear until she disappears.
 if(den&&t.spiderDen?.phase!=='flee'&&t.spiderDen?.phase!=='climb'){
  const queen=t.spiderDen?.climber||g.enemies.find(e=>e.denQueen&&e.hp>0);
  if(queen&&focusParty.some(p=>Math.hypot(p.x-8030,p.y-3660)<470)){
   const name='Silk Queen  Â·  '+(queen.wave+1)+'/3';
   const health=drawMireheartHealth(ctx,{name,hp:queen.hp,maxHp:queen.maxHp},w,h);
   recordPlayHud(renderer,health.x,health.y,health.w,health.h);
  }
 }
 if(mireheart&&party.some(p=>(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id))&&wildSlimeInArena(p,wildSlimeSite(mireheart)))){
  const health=drawMireheartHealth(ctx,mireheart,w,h);
  recordPlayHud(renderer,health.x,health.y,health.w,health.h);
 }
 if(ship&&t.wildLandsOverview)drawShipMapMarker(ctx,w/2+(ship.x-camera.x)*camera.zoom,h/2+(ship.y-camera.y)*camera.zoom,1.2);
 if(d.wildLands&&t.wildLandsOverview)drawWildRailKey(ctx,t,w,h,camera);
 const localStaff=trainStaff.find(entry=>entry.service===viewService);
 let guideSpeaking=false;
 if(!hollow&&!t.wildLandsOverview&&localRider&&localStaff)withRailService(t,viewService,()=>{
  const {cars,students,tailor,conductor}=localStaff,actors=[...students,tailor,conductor].filter(Boolean).map(n=>n.actor);
  const student=drawStudentSpeech(ctx,g,cars,camera,w,h,actors,students);
  const guide=drawConductorSpeech(ctx,g,cars,camera,w,h,actors,conductor);
  guideSpeaking=!!guide;
  for(const speech of [student,guide])if(speech)recordPlayHud(renderer,speech.x-2,speech.y-2,speech.w+4,speech.h+8);
 });
 // The same outlined, display-resolution typography as the lobby prop captions.
 const speakers=[];
 for(const p of party){
  if(t.wildLandsOverview||p.ui||!visibleShipLevel(p,shipView))continue;
  if(renderer.splitChild&&renderer.cameraOwnerIds?.length&&!renderer.cameraOwnerIds.includes(p.id))continue;
  if(!renderer.cameraOwnerIds?.includes(p.id)&&!visible({x:p.x,y:p.y-(p.trainVisualLift||0)},180))continue;
  const houseSeat=houseSeats.get(p.id);
  const excursion=desktopPlayers?.has(p.id)?g.players.find(player=>player.id===p.id)?.nothingDesktop:null;
  const below=excursion?.mode==='below'?excursion:null;
  let text=below?actionInputLabel(g,p,'interact')+' Â· RETURN TO THE SURFACE':trainPrompt(g,houseSeat?.player||p);
  if(guideSpeaking&&p.trainRide&&text?.endsWith('TALK TO CONDUCTOR'))continue;
  if(!text)continue;
  const redwoodLine=showCoastalSites&&redwoodSpeech(g,p);
  if(redwoodLine&&text.endsWith('TALK TO '+redwoodLine.person.toUpperCase()))continue;
  if(!p.trainRide?.driving){
   const anchor=below||(houseSeat?houseSeatPose(p,houseSeat.chair,PLAYER_RENDER_SIZE):p);
   speakers.push({player:anchor===p?p:{...p,x:anchor.x,y:anchor.y},prompt:text,lift:surfaceLift(d,p)});
   continue;
  }
  const legend=drawTrainCabLegend(ctx,text,w,h,renderer.dynamicCell?renderer.cell:null);
  if(legend)recordPlayHud(renderer,legend.x,legend.y,legend.w,legend.h);
 }
 drawCastlePrompts(ctx,renderer,w,h,speakers);
 const fishOwners=g.players.filter(p=>!p.room&&(!renderer.cameraOwnerIds||renderer.cameraOwnerIds.includes(p.id)));
 fishOwners.forEach((p,slot)=>preserveDiagnosticLighting(ctx,()=>drawFishingHud(ctx,g,p,w,h,{slot,count:fishOwners.length,camera:renderer.camera})));
 drawWhaleTransition(ctx,g,w,h,renderer.cameraOwnerIds);
 // A compact map makes the large dev world navigable without adding a normal destination.
 if(!renderer.splitChild&&!starting)drawTrainTestMap(renderer,g,w,h);
 const boardTarget=homeBoard||((caverns||d.activeRoom==='shadow')&&{...WILD_LANDS_EXIT,w:0,h:0,surfaceHeight:0});
 if(boardTarget&&!starting&&!t.wildLandsOverview&&!editView?.expand)
  drawBoardDirection(renderer,boardTarget,w,h);
 if(!renderer.splitChild){
  const message=visibleTrainNotice(g)||visibleTrainArrivalNotice(g,renderer.cameraOwnerIds);
  drawTrainToast(renderer,w,h,message);
  const siege=!starting&&!t.wildLandsOverview&&!editView?.expand&&!d.activeRoom&&t.homesteadBoard?.quests?.find(q=>q.horde&&!q.done);
  if(siege&&w>=230&&h>=170){
   const {sent,total,wave,size,next}=siege.horde;
   const alive=g.enemies.reduce((n,e)=>n+Number(e.group===siege.group&&e.hp>0),0);
   const label=(total>size?'Wave '+wave+'/'+Math.ceil(total/size):'Homestead')+'  Â·  '+(sent-alive)+'/'+total+' defeated'+
    (sent<total?'  Â·  '+Math.max(0,Math.ceil(next-siege.time))+'s':'');
   const width=Math.min(218,w-12),x=Math.round((w-width)/2),y=h>300?42:28;
   ctx.save();ctx.fillStyle='#132420ed';ctx.fillRect(x,y,width,22);
   ctx.fillStyle='#80694a';ctx.fillRect(x,y+20,width,2);
   ctx.fillStyle='#f6bf65';ctx.fillRect(x,y+20,Math.round(width*(sent-alive)/total),2);
   ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe8b6';
   ctx.fillText(label,x+width/2,y+10,width-8);ctx.restore();
   recordPlayHud(renderer,x,y,width,22);
  }
 }
 mark('effects-hud');t.drawCosts=costs;preserveDiagnosticLighting(ctx,()=>drawPortalFlash(ctx,g,w,h,renderer.cameraOwnerIds));preserveDiagnosticLighting(ctx,()=>drawNorthernVeilFlash(ctx,g,w,h,renderer.cameraOwnerIds));
 if(timing){
  const {groundPending,propPending,grassHoles,grassPending}=t.streamCoverage;
  Object.assign(costs,{groundPending,propPending,grassHoles,grassPending});
 }
 if(railwayStarting(t,t.streamCoverage.groundReady||t.wildLandsOverview)&&!renderer.splitChild){
  ctx.save();ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#12261e';ctx.fillStyle='#ead7a6';
  const message='Loading nearby terrainâ€¦',textWidth=ctx.measureText(message).width;
  recordPlayHud(renderer,(w-textWidth)/2-2,h-32,textWidth+4,18);
  ctx.strokeText(message,w/2,h-18);ctx.fillText(message,w/2,h-18);ctx.restore();
 }
}


import {flooZone, FLOO_ZONES} from './floo-garden-zones.mjs';
import {MOONBLOSSOM_ZONE} from './moonblossom-sanctum-scene.mjs';
import {VERDANT_ZONE} from './verdant-glasshouse.mjs';
