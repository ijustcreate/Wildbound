import { Game, CENTER, EVENTS, FINISH, cameraTarget } from "./src/core.mjs";
import {trainPrompt} from './src/train-test.mjs';
import {SkillWheel,worldSkillButtons} from './src/player-skill-wheel.mjs';
import {playerSkillContext,canUsePlayerSkill,requestPlayerSkill} from './src/player-skills.mjs';
import {PointClickOrders,POINT_CLICK_KEY} from './src/point-click.mjs';
import {bindAdaptiveBacking,observeAdaptiveBacking,adaptiveBackingEnabled} from './src/adaptive-render-backing.mjs';
import {LOBBY_VISIT_ROOM,nearLobbyVisitBoard} from './src/lobby-floo-visit-layout.mjs';
import {archiveFreeRoamCheckpoint,listFreeRoamCheckpoints,loadFreeRoamCheckpoint} from './src/lobby-free-roam-checkpoint.mjs';
import {bindGraphicsCameraZoom,stepGraphicsCameraZoom} from './src/graphics-camera-zoom.mjs';
import {bindCinematicDepthBlur,cinematicDepthBlurEnabled} from './src/cinematic-depth-blur.mjs';
import {blockingArcadeDialog,arcadeDeviceDialog} from './src/felix-arcade-session-view.mjs';
import {createLiveDiagnosticReporter} from './src/live-diagnostic-reporter.mjs';
import {eventTestPopup} from './src/event-test-board.mjs';
import {multiplayerViewMode,setMultiplayerViewMode} from './src/multiplayer-view-setting.mjs';
import {reservesResurrectionButton} from './src/resurrection.mjs';
import {getGamepads} from './src/gamepads.mjs';
import {VoidMazeHaptics} from './src/void-maze-haptics.mjs';
const voidMazeHaptics=new VoidMazeHaptics();
import {drawCampSleep} from './src/camp-sleep.mjs';
import {createSaveCoordinator,saveStatusText} from './src/save-coordinator.mjs';
import {spawnParticleEffect} from './src/particles.mjs';
import {rememberSafePositions,recoverToSafety,recoveryReason} from './src/safe-recovery.mjs';
import {updateTrainAudio} from './src/train-audio.mjs';
import {routeLootController} from './src/loot-controller.mjs';
import {npcPanelPadInput,npcPanelReleasePad} from './src/inventory-input.mjs';
import {seatOpeningParty} from './src/opening-board.mjs';
import {mountCampSettings,shapeCampStick} from './src/settings-camp.mjs';
import {mountFeedback} from './src/desktop-feedback.mjs';
import {mountWebFeedback} from './src/web-feedback.mjs';
import {isClassicVictory,startClassicVictoryRecord,restoreClassicLobbyChest,placeClassicVictoryParty} from './src/classic-victory-lobby.mjs';
import {renderVictoryReport,scrollVictoryReport} from './src/victory-ui.mjs';
import {continueAfterDefeat} from './src/defeat-flow.mjs';
import {createDefeatNavigation} from './src/defeat-navigation.mjs';
import {wildsUnlocked,wildsRequirement} from './src/expedition-menu.mjs';
import {classicDestination,classicRequirement,unlockClassicParty,characterWildsUnlocked} from './src/classic-discovery.mjs';
import {enterWildLands} from './src/wild-lands.mjs';
import {enterWildLandsByFloo,lobbyFlooUnlocked,lobbyFlooRequirement} from './src/lobby-floo.mjs';
import {leaveTrainTest} from './src/train-test.mjs';
import {shackTrapdoorClick} from './src/hogsmeade-boggart.mjs';
import {libraryTargetAtWorld,openLibraryTarget} from './src/hogwarts-library.mjs';
import {pointInCell} from './src/split-screen-renderer.mjs';
import {stopRailwayStream} from './src/railway-stream.mjs';
import {captureTrainRenderStep,prepareTrainRenderFrame} from './src/train-render-motion.mjs';
import {celShadingEnabled,setCelShading} from './src/cel-shading.mjs';
import {bindCrtFilter,syncCrtSplitState} from './src/crt-filter.mjs';
import {worldGridSettings,setWorldGridSettings} from './src/world-grid.mjs';
import {radarMinimapEnabled,setRadarMinimapEnabled} from './src/radar-minimap-setting.mjs';
import {boardMarkerEnabled,setBoardMarkerEnabled} from './src/board-marker-setting.mjs';
import {dynamicShadowsEnabled,setDynamicShadowsEnabled} from './src/shadow-settings.mjs';
import {pixelLightTier,setPixelLightTier} from './src/pixel-light-quality.mjs';
import {ambientOcclusionSettings,setAmbientOcclusionSettings} from './src/ambient-occlusion.mjs';
import {diagnosticLightingViewEnabled,setDiagnosticLightingView} from './src/ao-lighting-view.mjs';
import {adaptiveEffectsEnabled,setAdaptiveEffects} from './src/simulation-cadence.mjs';
import {hudIcon} from './src/hud-icons.mjs';
import {playControlIcon,syncPlayPvpBadge} from './src/play-chrome-icons.mjs';
import {tickMeltingIce} from './src/ice-crafting.mjs';
import {petCard} from './src/hunter-pet-ui.mjs';
import {RosterPortraits} from './src/roster-portrait.mjs';
import {gardenManaWardRemaining} from './src/garden-mana-state.mjs';
import { PlayableLobby } from './src/playable-lobby.mjs';
import {BellglassScreenEffect} from './src/bellglass-screen-effect.mjs';
import {loadHouseStorage} from './src/house-design.mjs';
import {loadLocationStorage,activeLocationDesign,applyDungeonDesign} from './src/location-designs.mjs';
import {applyActiveHouse,applyChangedHouse} from './src/apply-house.mjs';
import { GameAudio } from './src/audio.mjs';
import { bindRallyAudioMixer } from './src/felix-arcade-rally-audio.mjs';
import {ArcadeMusic,bindArcadeEffectsMixer,stopMidnightEffects,stopFrogEffects,stopBubbleBurrowEffects} from './src/felix-arcade-audio.mjs';
import { creatureCue } from './src/sound-bank.mjs';
import { openCharacterGallery } from "./src/character-gallery.mjs";
import {canChangeActiveExplorer,createExplorerChangeConfirmation} from "./src/explorer-change-confirm.mjs";
import { controlLabels, KEYS, PAD_NAMES, DEFAULT_MAPPING, KEYBOARD_ACTION_CODES, normalizeMapping, serializeMapping, renderPlayerMappings, controllerFamily, controllerMenuButtons, controllerButtonNames, CONTROLLER_NAMES, vehiclePadInput, lobbyPadInput, createWorldShoulderRouter, worldShoulderEligible, isDpadButton, trainCabButtons, trainCabOwnsControls, trainCabThrottleY, trainCabSignalInput } from "./src/controls.mjs";
import { mountTouchControls } from "./src/touch-controls.mjs";
import { mountWebUpdate } from "./src/web-update.mjs";
import {observatoryPartnerCanMove,placeObservatoryOverlay} from './src/observatory-ui.mjs';
import {minimapTravelPoint,syncPlayMapOffset,syncMapHudButtons,toggleMapHud} from './src/play-map-layout.mjs';
import {inTwilightReality} from './src/twilight-reality.mjs';
import {travelFromDevMinimap} from './src/dev-minimap-travel.mjs';
import {placeWildboundChessOverlay,chessTablePartner,chessWorldCanSleep} from './src/wildbound-chess-ui.mjs';
import {ChessBackdrop} from './src/chess-suspension.mjs';
import {joinPocketConsole,openPocketGame,placePocketConsole,pocketArcadeActive,pocketGamePrompt,releasePocketController,startReadyPocketGame} from './src/holiday-pocket-game.mjs';
import {closeFelixArcadeCabinet,handleFelixArcadePadDisconnect,felixArcadeOwnsPad,felixArcadePartnerCanMove,felixArcadeWorldCanSleep,tickFelixArcadeCabinet} from './src/felix-arcade-cabinet.mjs';
import {arcadeSkeeBallOwnsPlayer,arcadeSkeeBallPadInput,syncArcadeSkeeBallQuestions} from './src/felix-arcade-skeeball.mjs';
import {syncNothingDesktopFrame} from './src/wildbound-desktop-portal.mjs';
import { controllerGlyph } from './src/controller-glyphs.mjs';
import { openControllerKeyboard, navigateControllerKeyboard } from "./src/controller-keyboard.mjs";
import {drawCreationPreview,creationFamily,creationHelp,creationButtonLabels,creationMenuButtons} from './src/creation-preview.mjs';
import { dialogNeighbour,focusDialogControl as focusMenuControl } from './src/dialog-navigation.mjs';
import { createLobbySettingsControllerRouter } from './src/lobby-settings-controller.mjs';
import { FieldKit } from "./src/field-kit.mjs";
import { FrameMetrics, FixedClock } from "./src/performance.mjs";
import {observeRailwayFrame} from "./src/railway-stream-budget.mjs";
import {frameLoad,resetCadence,captureMotion,motionPhase} from './src/simulation-cadence.mjs';
import { createPerformanceOverlay,withPerformanceTravelDetail } from './src/performance-overlay.mjs';
import { createLiveEditor } from './src/live-edit-runtime.mjs';
import { DEFAULT_APPEARANCE, appearanceControls } from "./src/appearance.mjs";
import { drawPlayer } from "./src/player-motion.mjs";
import { generateWorld } from "./src/world.mjs";
import { restoreForestLandscape } from './src/forest-landscape.mjs';
import { MUSIC_TRACKS, musicTrack, levelMusicPair, expeditionMusicLevel } from "./src/music.mjs";
import { AdaptiveMusic } from './src/adaptive-music.mjs';
import { CombatMusicThreat } from './src/adaptive-music-threat.mjs';
import { mountMusicPicker } from './src/music-picker.mjs';
import {canSee} from './src/adventure.mjs';
import { Assets } from "./src/assets.mjs";
import { Renderer, drawMenu,drawDie } from "./src/render.mjs";
import {warmSealVortex} from './src/seal-vortex.mjs';
const houseTravelNames={swamp:'Bayou Marsh',caverns:'Hollowdeep Caverns',shadow:'Shadow Realm',forest:'Forest',ice:'Ice',desert:'Desert',temple:'Jungle Temple',beach:'Beach',graveyard:'Cemetery',house:'Home'};
import {boardLetterPhase,styleBoardLetters} from "./src/board-magic.mjs";
import {eventDuration as boardRevealDuration} from "./src/board-sequence.mjs";
import {boardSettings as boardMagicSettings} from "./src/board-settings.mjs";
import {BoardPanelZoom,boardZoomExperimentEnabled,BOARD_ZOOM_PREF} from './src/board-panel-zoom.mjs';
import {boardEmblem,drawBoardEmblem} from "./src/board-emblem.mjs";
import { drawBoard } from "./src/board.mjs";
import {drawBoardInvitation,boardInvitationPointer} from './src/board-invitation.mjs';
import {boardEventDisplayName} from './src/board-art.mjs';
import { dismissHomesteadBoardResult, homesteadBoardView } from "./src/homestead-board.mjs";
import { Animator } from "./src/animation.mjs";
import { ITEM_ART_TYPES, drawItem } from "./src/item-art.mjs";
import {
  lionMotion,
  replaceLionMotion,
  defaultLionMotion,
} from "./src/lion-motion.mjs";
import {
  playerMotion,
  replacePlayerMotion,
  defaultPlayerMotion,
  poseAt,
  projectPoint,
  DIRECTIONS,
  directionVector,
} from "./src/player-motion.mjs";
import {loadAnimations} from "./src/frame-playback.mjs";
import { convertRegion, validateSprite } from "./src/pixels.mjs";
import { HeroUI } from "./src/hero-ui.mjs";
if(window.desktop?.version)document.title=`Wildbound ${window.desktop.preview?'· Night Hunt Preview · ': '• The Living Board · '}v${window.desktop.version}`;
import { RIG_SUBJECTS } from "./src/rig-subjects.mjs";
let framesWorkshop;
import {
  Profiles,
  characterNameError,
  cleanCharacterName,
  suggestCharacterName,
} from "./src/profiles.mjs";
import { count, give, equip, ITEMS } from "./src/items.mjs";
import { loadDefinitions, creatures } from "./src/definitions.mjs";
import { loadAdventureCreatureMotions } from './src/creature-packs/index.mjs';
import {advanceScenes,drawBossTitle} from './src/field-scenes.mjs';
import {recordJournal} from './src/adventure-journal.mjs';
import { createGameDebug } from './src/game-debug.mjs';
import { createDebugCodeTracker, createPauseCheatTracker } from './src/debug-code.mjs';
const reportStartupPhase=phase=>window.wildboundBoot?.reportPhase?.(phase);
reportStartupPhase('module graph ready');
loadDefinitions(EVENTS, ITEMS);
reportStartupPhase('definitions ready');
await (await import('./src/project-rigs.mjs')).loadProjectRigs(EVENTS, ITEMS);
reportStartupPhase('rigs ready');
let designer;
import { Rooms, cleanInput, applyWildsRoomState } from "./src/rooms.mjs";
import { saveSession, restoreSession } from "./src/session.mjs";
import {createLocalWorld,saveLocalWorld,restoreLocalWorld,worldAction} from './src/world-instances.mjs';
import {mountWorldsUI} from './src/worlds-ui.mjs';
let studioPreviewOwnsPad=()=>false;
import {loadWorldPackAssets,packMusicPair} from './src/world-pack-assets.mjs';
const rooms = new Rooms(onRoomEvent);
const layoutStorage = await Promise.allSettled([loadHouseStorage(), loadLocationStorage()]);
const layoutRecoveryNotices = layoutStorage.flatMap((result, index) => result.status === 'rejected'
  ? [`${index === 0 ? 'House' : 'Location'} library unavailable. Wildbound will use an intact local layout or the built-in design.`] : []);
const profiles = await new Profiles().load();
reportStartupPhase('layouts and profiles ready');
const heroRoot = document.createElement("div");
heroRoot.id = "hero-overlays";
document.getElementById("play").append(heroRoot);
const heroUI = new HeroUI(heroRoot);
heroUI.onLobbyStorage=p=>{
  const member=playableLobby?.state.members.get(p.id);
  if(member)member.storagePortalRequested=true;
};
const $ = (id) => document.getElementById(id);
let defeatDeparting=false;
const defeatNavigation=createDefeatNavigation($('defeat-dialog'),{back:()=>{if(!defeatDeparting&&!$('defeat-confirm').hidden)setDefeatConfirmation(false);},busy:()=>defeatDeparting});
const assets = new Assets();
const lobbyAnimator = new Animator(assets);
const rosterPortraits = new RosterPortraits(lobbyAnimator);
const playRoster=$('roster');
new ResizeObserver(([{contentRect}])=>{
  if(playRoster.parentElement?.id==='play')$('play').style.setProperty('--game-roster-height',`${contentRect.height}px`);
}).observe(playRoster);
let playableLobby;
let lobbyLanding;
import {LobbyLanding,landingPadActive} from './src/lobby-landing.mjs';
let gameDebug;

let game = new Game(),
  screen = "home",
  paused = false,
  workshop,
  renderer,
  ready = false;
reportStartupPhase('initial world ready');
let boardPinned = false,
  boardDismissedRoll = null,
  lootDetailsVisible = false;
// Source-QA opt-in only; normal desktop/web/handheld startup is untouched.
let boardPanelZoom=boardZoomExperimentEnabled()?new BoardPanelZoom($('board-panel'),$('board-closeup')):null;
let mapping = { ...DEFAULT_MAPPING };
try {
  const stored = JSON.parse(localStorage.getItem('wildbound-mapping') || 'null');
  if (stored) {
    Object.assign(mapping, normalizeMapping(stored));
    if (!stored.mappingVersion) localStorage.setItem('wildbound-mapping', serializeMapping(mapping));
  }
} catch {}
const keys = new Set(),
  arcadeKeyboardRelease = new Set(),
  mouse = { x: 0, y: 0, down: false, active: false },
  previousPads = new Map(),
  cabDpadRelease = new Map(),
  controllerClaims = new Map(),
  pendingControllerJoins = new Set(),
  pendingControllerSettings = new Set(),
  pendingControllerClaims = new Map(),
  controllerLastSeen = new Map();
const controllerClaimKey = (pad) =>
  pad.nativeKey || `${pad.index}|${pad.id || "unknown"}|${pad.mapping || ""}`;
const controllerSettingsRouter = createLobbySettingsControllerRouter();
const trackDebugCode = createDebugCodeTracker();
const pauseCheat = createPauseCheatTracker();
let minimapCheatUnlocked=false,minimapTravelHeld=false;
const campPauseOpen = () => $('settings-dialog').open && $('settings-dialog').dataset.pauseMenu==='true';
const pauseMenuHost = () => campPauseOpen() ? $('settings-dialog') : $('pause-dialog');
const pauseCheatActive = () => screen==='play' && game.phase==='play' && paused && $('pause-dialog').open && blockingArcadeDialog()===pauseMenuHost();
function pressPauseCheat(device='keyboard'){
  if(pauseCheat.press(pauseCheatActive())){
    const owner=game.players.find(p=>p.device===device);
    if(owner)$('pause-dialog').dataset.debugOwnerId=String(owner.id);
    $('pause-dev').click();
  }
}
function feedDebugCode(token,device='keyboard'){
  if(trackDebugCode(token)){
    pause(undefined,device);
    $('pause-dev').click();
  }
}
function requestControllerClaim(pad, key, joinRequested = false, settingsRequested = false, afterClaim = null) {
  if (!window.desktop?.claimController) return;
  const pending = pendingControllerClaims.get(key);
  if (pending) {
    if(afterClaim)pending.afterClaim=afterClaim;
    if (settingsRequested) Object.assign(pending, { settingsRequested: true, joinRequested: false, requestedScreen: screen });
    return;
  }
  const request = { joinRequested, settingsRequested, requestedScreen: screen, afterClaim };
  pendingControllerClaims.set(key, request);
  window.desktop.claimController(key).then((claimed) => {
    if (claimed) {
      controllerClaims.set(pad.index, key);
      request.afterClaim?.();
      if(request.joinRequested && screen==='lobby')pendingControllerJoins.add(key);
      if(request.settingsRequested && screen===request.requestedScreen && !blockingArcadeDialog())
        pendingControllerSettings.add(key);
    }
  }).catch(() => {}).finally(() => pendingControllerClaims.delete(key));
}
function releaseControllerClaim(key) {
  if (window.desktop?.releaseController) window.desktop.releaseController(key).catch(() => {});
  for (const [index, owned] of controllerClaims)
    if (owned === key) controllerClaims.delete(index);
  controllerLastSeen.delete(key);
  pendingControllerJoins.delete(key);
  pendingControllerSettings.delete(key);
  controllerSettingsRouter.release(key);
}
let soundEnabled = localStorage.getItem('wildbound-sound') !== 'off';
let musicVolume = Number(localStorage.getItem('wildbound-music-volume') ?? .45);
const audio = new GameAudio(); audio.enabled=soundEnabled; bindRallyAudioMixer(audio);bindArcadeEffectsMixer(audio);
const arcadeMusic=new ArcadeMusic({audio});
let selectedMusic = musicTrack('curious-groove'), levelMusicKey=null, sceneMusicLevel=null, musicIntensity=0;
const music = new AdaptiveMusic(),musicThreat=new CombatMusicThreat();
music.setPair(levelMusicPair('lobby'));
const musicPreview = new Audio();musicPreview.loop=true;musicPreview.volume=0;
let previewTrack=null,previewRequest=0;
function stopMusicPreview(){previewRequest++;previewTrack=null;musicPreview.pause();musicPreview.volume=0;const status=$('music-status');if(status)status.textContent=(screen==='play'?'Expedition: ':'Menu: ')+selectedMusic.name;}
function previewMusic(track){
 if(!track){stopMusicPreview();return;}
 if(previewTrack===track.id)return;
 const request=++previewRequest;previewTrack=track.id;
 musicPreview.pause();musicPreview.volume=0;musicPreview.src=track.file;
 $('music-status').textContent='Preview: '+track.name;
 audio.unlock();
 music.update({enabled:soundEnabled,volume:musicVolume*audio.settings.master,intensity:musicIntensity,preview:true},0);
 if(soundEnabled&&musicVolume>0)musicPreview.play().then(()=>{if(!soundEnabled||musicVolume<=0||!previewTrack)musicPreview.pause();}).catch(()=>{if(request===previewRequest){stopMusicPreview();$('music-status').textContent='Preview unavailable. Choose another track.';}});
}
function startMusic(){audio.unlock();arcadeMusic.retry();music.enabled=soundEnabled;if(soundEnabled&&musicVolume>0){music.resume();if(previewTrack&&musicPreview.paused)musicPreview.play().then(()=>{if(!soundEnabled||musicVolume<=0||!previewTrack)musicPreview.pause();}).catch(()=>{});}}
let pageAudioActive=document.visibilityState!=='hidden';
function setPageAudioActive(active){
 pageAudioActive=active;
 if(!active){music.pause();musicPreview.pause();musicPreview.volume=0;arcadeMusic.suspend();stopMidnightEffects();stopFrogEffects();stopBubbleBurrowEffects();audio.suspend();return;}
 audio.resume();if(music.activated&&soundEnabled&&musicVolume>0)music.resume();
}
window.addEventListener('pointerdown',startMusic);window.addEventListener('keydown',startMusic);
document.addEventListener('focusin',e=>{if(e.target.matches('button,input,select'))audio.play('focus');});
document.addEventListener('click',e=>{if(e.target.closest('button'))audio.play('click');});
document.addEventListener('change',()=>audio.play('click'));
function sound(type,actor){audio.play(type,actor);}
window.wildboundSound=sound;
function routeMusic(dt=.016){
 const active=screen==='play',television=screen==='lobby'&&playableLobby?.television?.players.size>0;
 const tv=screen==='lobby'&&(playableLobby?.tvWildbound||(television?playableLobby.television:null));
 const choice=active||tv?localStorage.getItem('wildbound-level-music')||'adaptive':'adaptive';
 const level=active?(choice==='adaptive'?expeditionMusicLevel(game,sceneMusicLevel):game.generatedEnvironment||game.environment||'forest'):tv?'tv':'lobby';
 sceneMusicLevel=level;
 const key=level+':'+(active?game.seed:tv?.landscapeSeed||(television?'platformer':'menu'))+':'+choice;
 if(key!==levelMusicKey){levelMusicKey=key;const pair=packMusicPair(game,levelMusicPair(level,choice));selectedMusic=pair.calm;music.setPair(pair);if(audio.unlocked)startMusic();if(!previewTrack&&$('music-status'))$('music-status').textContent=(active?'Expedition: ':tv?'TV: ':'Menu: ')+selectedMusic.name+' · adaptive mix';}
 musicIntensity=musicThreat.update(tv||game,dt,!paused&&(active||!!tv),{tv:!!tv});
}
// Audio fades must continue even when rendering is paused or the window is hidden.
let musicFadeTime=performance.now();
setInterval(()=>{
 const now=performance.now(),dt=(now-musicFadeTime)/1000;musicFadeTime=now;
 if(!pageAudioActive){music.pause();musicPreview.pause();musicPreview.volume=0;arcadeMusic.suspend();stopMidnightEffects();stopFrogEffects();stopBubbleBurrowEffects();return;}
  if(designer?.dialog.open){musicPreview.pause();musicPreview.volume=0;arcadeMusic.suspend();stopMidnightEffects();stopFrogEffects();stopBubbleBurrowEffects();return;}
 const target=soundEnabled?musicVolume*audio.settings.master*(performance.now()<(audio.duckUntil||0)?.4:1):0;
 const openCabinets=[...document.querySelectorAll('dialog[data-arcade-window][open]')],cab=openCabinets[0];
 const cabActive=!!cab?.open,top=blockingArcadeDialog()||cab;
 const duck=performance.now()<(audio.duckUntil||0)?.4:1;
 const cabMode=top!==cab?'obscured':cab?.dataset.phase||'playing';
 const worldShare=arcadeMusic.update({id:cabActive?cab.dataset.game:null,mode:cabMode,enabled:soundEnabled,volume:musicVolume,active:pageAudioActive,preview:!!previewTrack,duck},dt);
 if(!soundEnabled||!audio.settings.master||!audio.settings.sfx||!openCabinets.some(d=>d.dataset.game==='midnight-hunt'&&d.dataset.phase!=='paused')||top&&top!==cab)stopMidnightEffects();
 if(!soundEnabled||!audio.settings.master||!openCabinets.some(d=>d.dataset.game==='frog-crossing'&&d.dataset.phase!=='paused')||top&&top!==cab)stopFrogEffects();
 if(!soundEnabled||!audio.settings.master||!audio.settings.sfx||!openCabinets.some(d=>d.dataset.game==='bubble-burrow'&&d.dataset.phase!=='paused')||top&&top!==cab)stopBubbleBurrowEffects();
 music.update({enabled:soundEnabled,volume:musicVolume*audio.settings.master,intensity:musicIntensity,preview:!!previewTrack,duck:duck*worldShare},dt);
 if(!soundEnabled||musicVolume<=0){musicPreview.pause();musicPreview.volume=0;return;}
 musicPreview.volume+=(Math.max(0,Math.min(1,previewTrack?target:0))-musicPreview.volume)*.12;
}, 16);
window.addEventListener('wildbound-house-applied',e=>{
  if(rooms.role==='client'){e.detail.message='Saved locally. The host controls the current map.';return;}
  e.detail.message=applyActiveHouse(game)?'Saved and applied to the current House expedition.':'Saved and active. Your next House expedition will use this layout.';
});
window.addEventListener('wildbound-location-applied',e=>{
 if(rooms.role==='client')return;
 const id=e.detail.id,design=activeLocationDesign(id);if(!design)return;
 if(id==='temple'&&game.generatedEnvironment==='temple'){game.house=structuredClone(design.house);game.house.temple=true;game.terrain=game.terrain.map((kind,i)=>{const x=i%50*32,y=Math.floor(i/50)*32;return game.house.floors.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)?'temple_stone':kind==='temple_stone'?'grass':kind;});if(Array.isArray(design.house.scenery)){const old=new Map(game.scenery.map(p=>[p.id,p]));game.scenery=[...structuredClone(design.house.scenery),...structuredClone(design.house.trees||[])].map(p=>{const previous=old.get(p.id);if(previous)for(const key of ['depleted','fallen','falling','fallX','fallY','harvest','hitAt'])if(previous[key]!==undefined)p[key]=previous[key];return p;});}}
 for(const portal of game.portals||[])if(portal.well&&((id==='mausoleum'&&portal.mausoleum)||(id==='old-well'&&portal.oldWell&&!portal.mausoleum))){
  applyDungeonDesign(portal.well,id,{preserveProgress:true});
  for(const p of game.players.filter(p=>p.room===portal.id)){p.roomX=portal.well.exit.x;p.roomY=portal.well.exit.y;p.wellExitArmed=false;}
 }
 game.uiRevision=(game.uiRevision||0)+1;game.persist?.();
});
function wireGame() {
  game.onSound = sound;
  game.onTimeRumble = index => {
    if(!campSettings.inputSettings.vibration)return;
    try {
      navigator.getGamepads?.()[index]?.vibrationActuator?.playEffect('dual-rumble',{
        duration:240,strongMagnitude:.75,weakMagnitude:.55
      })?.catch(()=>{});
    } catch { /* Optional hardware can disconnect between frames. */ }
  };
  const pocketWorld = game;
  const playPocket = () => openPocketGame(pocketWorld, renderer?.animator, () => newLobby({keepParty:true}));
  game.onPlacePocketConsole = player => placePocketConsole(pocketWorld,player);
  game.onPocketController = player => joinPocketConsole(pocketWorld,player,playPocket);
  game.onPocketPrompt = player => pocketGamePrompt(pocketWorld,player);
  game.onPocketReady = () => startReadyPocketGame(pocketWorld,playPocket);
  game.trainAudio = audio;
  game.onVictoryBoard = () => openNextGamePrompt();
  game.onChangeExplorer = player => game===pocketWorld&&requestActiveExplorerChange(player);
  game.onStartLobbyBoard = player => game===pocketWorld&&startBoardAfterFreeRoam(pocketWorld,player);
  game.mapping = mapping;
  game.pvp=localStorage.getItem("wildbound-pvp")==="on";
  game.controlLabels = controlLabels(mapping);
  game.spriteLibrary = assets.library;
  if(game.phase==='lobby'){
    game.environment = game.houseWorldsEnabled?'house':$("environment").value;
    game.mapMode = game.houseWorldsEnabled?'bounded':$("map-mode").value || game.mapMode || 'bounded';
  }
  game.sharedStash = structuredClone(profiles.data.sharedStash || []);
  game.eventDuration = Number(
    localStorage.getItem("wildbound-event-duration") || 5,
  );
  game.persist = () => {
    game.uiRevision = (game.uiRevision || 0) + 1;
    profiles.capture(game);
    persistSession().catch(()=>{});
  };
}
const gameSaves = new WeakMap();
function gameSaveQueue(target) {
  let queue = gameSaves.get(target);
  if (!queue) {
    queue = createSaveCoordinator(async (body, mode) => {
      const started = performance.now();
      try {
        await metrics.measure('saveSubmit', () => {
          if (mode === 'local-world') {
            const data = JSON.parse(body);
            if (window.desktop?.saveWorld) return window.desktop.saveWorld(data);
            localStorage.setItem('wildbound-world-'+data.id, body);
            const index=JSON.parse(localStorage.getItem('wildbound-world-index')||'[]').filter(w=>w.id!==data.id);
            index.unshift({id:data.id,name:data.session.state.localWorld.name,pack:data.session.state.localWorld.pack.name,seed:data.session.state.seed,savedAt:data.savedAt,regions:Object.keys(data.session.state.localWorld.regions).length});
            localStorage.setItem('wildbound-world-index',JSON.stringify(index));
            return;
          }
          if (window.desktop?.saveSessionJson) return window.desktop.saveSessionJson(body, mode);
          if (window.desktop) return window.desktop.saveSession(JSON.parse(body), mode);
          localStorage.setItem(mode ? 'wildbound-session-'+mode : 'wildbound-session', body);
        });
      } finally { metrics.record('save',performance.now()-started); }
    }, {writeEncoded: true, onChange: state => {
      target.saving = state.saving;
      target.saveError = state.error;
      refreshSaveStatus();
    }});
    gameSaves.set(target,queue);
  }
  return queue;
}
function persistSession(target=game) {
  if ((target.trainTest&&!target.trainTest.persistent) || rooms.role === 'client' || !target.players.length || target.phase === 'lobby') return Promise.resolve();
  const queue = gameSaveQueue(target);
  return metrics.measure('saveCapture', () => {
    try {
      if (target.localWorld) return queue.save(saveLocalWorld(target), 'local-world');
      const data = saveSession(target);
      const mode = data.wilds?.progress?.homeStart ? 'wilds-fresh' : data.wilds ? 'wilds' : undefined;
      return queue.save(data, mode);
    } catch (error) { return queue.fail(error); }
  });
}

wireGame();
function persistLocalGame(target=game){
  return target.localWorld ? persistSession(target) : Promise.resolve();
}
let lastProfileFlush=null;
const railwayPreview=()=>!!game.trainTest&&!game.trainTest.persistent;
async function flushProgress({allowProfileLoadFailure=false,leaveRailwayPreview=false}={}) {
  if (rooms.role === 'client') return;
  if(railwayPreview()){
    if(leaveRailwayPreview)leaveTrainTest(game);
    else{await profiles.savePromise;await gameSaves.get(game)?.flush();if(profiles.error&&!(profiles.loadError&&allowProfileLoadFailure))throw Error(profiles.error);return;}
  }
  const target=game;
  // Capture both stores before awaiting either; the active session stays open
  // if either record fails. No transition may discard a failed checkpoint.
  const profileTask=profiles.capture(target);
  const results=await Promise.allSettled([persistSession(target),profileTask || profiles.save()]);
  refreshSaveStatus();
  const failed=results.find(result=>result.status==='rejected');
  if(failed)throw failed.reason;
  if(profiles.error&&!(profiles.loadError&&allowProfileLoadFailure))throw Error(profiles.error);
  lastProfileFlush=Date.now();refreshSaveStatus();
}
window.wildboundFlushLocalWorld=()=>flushProgress({allowProfileLoadFailure:true,leaveRailwayPreview:true});
const continueExpedition=document.createElement('button');continueExpedition.id='continue-expedition';continueExpedition.className='text-button';continueExpedition.textContent='Continue saved expedition';
const continueNotice=document.createElement('p');continueNotice.id='continue-expedition-notice';continueNotice.setAttribute('role','status');
const continueWilds=document.createElement('button');continueWilds.id='continue-wilds';continueWilds.className='text-button';continueWilds.textContent='Start The Wilds';
continueWilds.onclick=()=>launchFreshWildsFromLobby(continueWilds);
$('party-menu').append(continueExpedition,continueWilds,continueNotice);
if(layoutRecoveryNotices.length||profiles.loadError){
  const storageNotice=document.createElement('p');storageNotice.setAttribute('role','status');
  storageNotice.textContent=[...layoutRecoveryNotices,profiles.loadError?'The character library could not be read. The original file is preserved. Recover a backup or import characters through Field Kit.':''].filter(Boolean).join(' ');
  $('party-menu').append(storageNotice);
}
continueExpedition.onclick=()=>continueSavedExpedition();
const freeRoamSelect=document.createElement('select');freeRoamSelect.id='saved-free-roam-select';freeRoamSelect.setAttribute('aria-label','Saved free roam expedition');freeRoamSelect.hidden=true;
const continueFreeRoam=document.createElement('button');continueFreeRoam.id='continue-free-roam';continueFreeRoam.className='text-button';continueFreeRoam.textContent='Continue saved free roam';continueFreeRoam.hidden=true;
let freeRoamArchiveListKey=null;
function refreshFreeRoamArchives(){
 try{const entries=listFreeRoamCheckpoints(),key=JSON.stringify(entries);if(key===freeRoamArchiveListKey)return;freeRoamArchiveListKey=key;const current=freeRoamSelect.value;
  freeRoamSelect.replaceChildren(...entries.map(entry=>{const o=document.createElement('option');o.value=entry.id;o.textContent=entry.label+' · '+new Date(entry.savedAt).toLocaleString();return o;}));
  if(entries.some(entry=>entry.id===current))freeRoamSelect.value=current;
  continueFreeRoam.hidden=!entries.length;freeRoamSelect.hidden=entries.length<2;
 }catch(error){freeRoamArchiveListKey=null;continueFreeRoam.hidden=true;freeRoamSelect.hidden=true;continueNotice.textContent='Saved free roam could not be read. Its storage was not changed.';}
}
continueFreeRoam.onclick=()=>continueSavedExpedition('wilds-free-roam',{button:continueFreeRoam,notice:continueNotice});
$('party-menu').append(freeRoamSelect,continueFreeRoam);refreshFreeRoamArchives();

async function loadExpeditionCheckpoint(mode) {
  if(mode==='wilds-free-roam')return loadFreeRoamCheckpoint(freeRoamSelect.value);
  if(window.desktop?.loadSession)return window.desktop.loadSession(mode);
  const storageKey=mode==='wilds'?'wildbound-session-wilds':'wildbound-session';
  return JSON.parse(localStorage.getItem(storageKey)||'null');
}
async function openExpeditionCheckpoint(saved,mode,{isCurrent,onOpen}={}) {
  // Validate the checkpoint before replacing the current party or world.
  if(Boolean(saved.wilds)!==(mode==='wilds'))throw Error('The checkpoint belongs to a different adventure mode.');
  prepareAdventureMotion();
  const next=restoreSession(structuredClone(saved));
  if(next.localWorld)throw Error('Open this named world through Your living worlds.');
  profiles.reconcileCheckpoint(next);
  await rooms.stop();
  if(isCurrent&&!isCurrent())return;
  onOpen?.();
  const stash=next.sharedStash;game=next;wireGame();game.sharedStash=stash;
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  delete $('settings-dialog').dataset.pauseMenu;
  renderer=new Renderer($('game-canvas'),assets);renderer.showLootDetails=lootDetailsVisible;
  keys.clear();mouse.down=false;mouse.dash=false;paused=false;resetPlayClock();show('play');renderRoster();
  if(game.phase==='lost')showDefeatMenu();
  else if(disconnected().length)pause('Saved party restored. Reconnect its controllers or assign keyboard control.');
}
async function continueSavedExpedition(mode, {button=continueExpedition, notice=continueNotice}={}) {
  if(button.disabled)return;
  const target=game;
  button.disabled=true;notice.textContent='Loading saved expedition…';
  try {
    const saved=await loadExpeditionCheckpoint(mode);
    if(game!==target)return;
    if(!saved){notice.textContent='No expedition checkpoint yet. Start an adventure or open a saved local world.';if($('pause-dialog').open)$('pause-text').textContent=notice.textContent;return;}
    await openExpeditionCheckpoint(saved,mode==='wilds-free-roam'?'wilds':mode,{isCurrent:()=>game===target});
    notice.textContent='';
  } catch(error){notice.textContent='Could not continue: '+error.message+'. Existing saves and your party are unchanged.';if($('pause-dialog').open)$('pause-text').textContent=notice.textContent;}
  finally{button.disabled=false;}
}
function refreshSaveStatus() {
  const node=$('progress-save-status');
  if(!node)return;
  const state={...gameSaves.get(game)?.state,error:game.saveError||gameSaves.get(game)?.state.error};
  if(game.phase==='lobby'&&!state.savedAt)state.savedAt=lastProfileFlush;
  const preview=railwayPreview();
  const text=rooms.role==='client'?'The host saves this expedition.':preview?'Preview gear and loot are temporary. Shop purchases carry back when you leave. Start The Wilds from the lobby for a fresh expedition.':saveStatusText(state,{profileError:profiles.error,profileSaving:profiles.saving});
  if(node.textContent!==text)node.textContent=text;
  node.dataset.failed=String(!!(state?.error||profiles.error||game.saveError));
}
let worldsWasPaused=false;
function activateLocalGame(next){
  for(const dialog of document.querySelectorAll('dialog[open]:not(#worlds-dialog)'))dialog.close();
  delete $('settings-dialog').dataset.pauseMenu;
  if(game.trainTest)stopRailwayStream(game.trainTest);
  game=next;const stash=game.sharedStash;wireGame();game.sharedStash=stash;
  renderer=new Renderer($('game-canvas'),assets);renderer.showLootDetails=lootDetailsVisible;
  $('world-status-button').hidden=false;$('world-status-button').textContent=game.localWorld.name+' · WORLD';
  show('play');paused=true;worldsWasPaused=false;resetPlayClock();renderRoster();
}
const worldsUI=mountWorldsUI({getGame:()=>game,
  create:async options=>{
    if(!ready)throw Error('The game is still loading.');
    if(!game.players.length)throw Error('Choose explorers in the lobby first, then open Worlds again.');
    if(railwayPreview())await flushProgress({leaveRailwayPreview:true});
    else await persistSession();
    if(game.saveError)throw Error(game.saveError);
    await rooms.stop();
    const next=createLocalWorld({...options,id:crypto.randomUUID(),party:game.players,
      sharedStash:game.sharedStash,profileRevisions:game.profileRevisions||profiles.revisions});
    await loadWorldPackAssets(next);
    await persistLocalGame(next);activateLocalGame(next);
  },
  load:async id=>{
    await flushProgress({allowProfileLoadFailure:true,leaveRailwayPreview:true});
    const loadRecord=()=>window.desktop?.loadWorld?window.desktop.loadWorld(id):JSON.parse(localStorage.getItem('wildbound-world-'+id)||'null');
    let next;
    try{next=restoreLocalWorld(await loadRecord());}
    catch(error){
      if(!window.desktop?.loadWorld)throw error;
      try{next=restoreLocalWorld(await window.desktop.loadWorld(id,true));}
      catch{throw error;}
      next.message('An older checkpoint was recovered. The newest world save could not be loaded.');
    }
    profiles.reconcileCheckpoint(next);
    await loadWorldPackAssets(next);
    await rooms.stop();activateLocalGame(next);
  },
  save:()=>persistLocalGame(),
  action:async id=>{const message=worldAction(game,id,give);await persistLocalGame();return message;},
  onOpen:()=>{worldsWasPaused=paused;paused=true;keys.clear();mouse.down=false;},
  onClose:()=>{paused=worldsWasPaused;keys.clear();mouse.down=false;resetPlayClock();},
  chooseParty:()=>newLobby({keepParty:true}),
});
$('worlds-button').onclick=()=>worldsUI.open();
$('world-status-button').onclick=()=>worldsUI.open();
const homeWorlds=document.createElement('button');
homeWorlds.id='home-worlds';homeWorlds.textContent='EXPLORE LOCAL WORLDS';homeWorlds.className='text-button';
homeWorlds.onclick=()=>worldsUI.open();
$('local-button').after(homeWorlds);
const metrics = new FrameMetrics(),
  fixedClock = new FixedClock();
let previousTrainRenderStep=null;
function resetPlayClock(){
  fixedClock.reset();
  resetCadence(game);
  previousTrainRenderStep=null;
}
const performanceOverlay = createPerformanceOverlay(metrics);
const liveEditor = createLiveEditor({
  root:$("play"),
  canvas:$("game-canvas"),
  authoring:!!window.desktop,
  getContext:()=>({game,renderer,available:screen==="play"&&!rooms.role,
    label:game.trainTest?.design.activeRoom?.replaceAll('_',' ')||game.trainTest?.design.name||game.generatedEnvironment||'Expedition'}),
  toggleProfiler:()=>{metrics.enabled=!metrics.enabled;metrics.reset();return metrics.enabled;},
  clearMouse:()=>{mouse.down=false;mouse.dash=false;mouse.active=false;mouse.shackInteract=false;},
});
let fieldWasPaused = false;
const fieldKit = new FieldKit({
  game: () => game,
  profiles,
  metrics,
  mapping,
  onPause: () => {
    fieldWasPaused = paused;
    paused = true;
    keys.clear();
    mouse.down = false;
  },
  onResume: () => {
    paused = fieldWasPaused;
    keys.clear();
    mouse.down = false;
    resetPlayClock();
  },
});
const backupButton = document.createElement('button');
backupButton.type='button';backupButton.className='text-button';backupButton.textContent='Save backups';
backupButton.onclick=()=>fieldKit.openBackups();
$('party-menu').append(backupButton);
document.documentElement.style.setProperty(
  "--ui-scale",
  localStorage.getItem("wildbound-ui-scale") || "1",
);
document.body.dataset.boardSize =
  localStorage.getItem("wildbound-board-size") || "compact";
let adventureMotionRequest = null;
function prepareAdventureMotion() {
  if (adventureMotionRequest) return;
  const request = loadAdventureCreatureMotions();
  if (!request) return;
  adventureMotionRequest = request;
  const loading = $('creature-motion-loading');
  loading.hidden = false;
  request.then(results => {
    for (const result of results) if (result.status === 'rejected') {
      console.warn('Creature motion failed to load. Using the native animation.', result.reason);
    }
  }).finally(() => {
    adventureMotionRequest = null;
    loading.hidden = true;
    resetPlayClock();
    last = performance.now();
  });
}
function show(next) {
  if(next!=='play'){boardPanelZoom?.reset();closeFelixArcadeCabinet('screen-changed');}
  if (warming && warming.screen !== next) finishWarmup();
  if (next === 'play' && screen !== 'play' && game.trainTest?.design?.wildLands &&
      !wildsWarmed && !rooms.role) beginWarmup('play');
  if(next==='home'){newLobby();return;}
  if(next==='workshop'&&!window.desktop)return;
  if(next==='play')prepareAdventureMotion();
  screen = next;
  (next === 'lobby' ? $('lobby') : $('play')).append(heroRoot);
  (next==='lobby'?(playableLobby?.area||$('lobby')):$('play')).append($('roster'));
  document.body.dataset.screen = next;
  touchControls?.reset();
  if(next!=='play')document.body.classList.remove('twilight-reality-ui');
  keys.clear();
  mouse.down = false;
  for (const el of document.querySelectorAll(".screen"))
    el.classList.toggle("active", el.id === next);
  $("nav-play").classList.toggle("active", next !== "workshop");
  $("nav-workshop")?.classList.toggle("active", next === "workshop");
  if (next === "workshop") workshop?.render();
}
function newLobby({ keepParty = false, progressFlushed = false } = {}) {
  if(game.trainTest&&!progressFlushed){
    const target=game;
    return flushProgress({leaveRailwayPreview:true}).then(()=>{if(game===target)newLobby({keepParty,progressFlushed:true});}).catch(error=>pause('Could not save progress. '+error.message));
  }
  if(game.localWorld&&!progressFlushed){const target=game;return persistLocalGame(target).then(()=>{if(game===target)newLobby({keepParty,progressFlushed:true});}).catch(()=>worldsUI.open());}
  $('world-status-button').hidden=true;
  const returning = keepParty ? game.players.map(p=>({
    device:p.device,
    name:p.name,
    profileId:p.profileId,
    controllerFamily:p.controllerFamily,
    controllerName:p.controllerName,
  })) : [];
  if (!progressFlushed && game.phase !== "lobby" && game.phase !== "lost") profiles.capture(game);
  if(game.trainTest)stopRailwayStream(game.trainTest);
  boardPinned = false;
  boardDismissedRoll = null;
  boardPanelZoom?.reset();
  game = new Game();
  restoreClassicLobbyChest(profiles.data,game);
  // Each fresh game session starts in the connected Wildbound mode. Players
  // can still choose Classic for the current session from the expedition menu.
  game.houseWorldsEnabled=true;
  localStorage.setItem('wildbound-mode','on');
  playableLobby?.reset();
  wireGame();
  for(const saved of returning){
    const p=game.addPlayer(saved.device,saved.name);
    if(!p)continue;
    const hero=profiles.data.heroes.find(h=>h.id===saved.profileId);
    if(hero)profiles.assign(p,hero);
    p.controllerFamily=saved.controllerFamily;
    p.controllerName=saved.controllerName;
  }
  paused = false;
  show("lobby");
  if(returning.length)playableLobby?.keepSelectedPlayers(game.players);
  renderLobby();
  lobbyLanding?.sync();
}
function onRoomEvent(data) {
  if (rooms.role === "host") {
    if (data.type === "hello") {
      let p = game.players.find((p) => p.device === "net:" + data.peer);
      if (!p) {
        p = game.players.find((p) => p.netDisconnected && p.name === data.name);
        if (p) {
          p.device = "net:" + data.peer;
          p.netDisconnected = false;
        }
      }
      if (!p) {
        p = game.addPlayer("net:" + data.peer, data.name);
        if (p) {
          const h = profiles.data.heroes.find(
            (h) =>
              h.name === data.name &&
              !game.players.some((q) => q !== p && q.profileId === h.id),
          );
          if (h) profiles.assign(p, h);
        }
      }
      if(p&&screen==='lobby'&&playableLobby){
        p.profileId??='guest:'+p.id;
        playableLobby.state.sync(game.players);
        const member=playableLobby.state.members.get(p.id);member.spawned=true;member.panel=null;
        playableLobby.state.invalidate(game.players);
      }
      rooms.send({ type: "welcome", peer: data.peer, playerId: p?.id });
      if (screen === "lobby") renderLobby();
    }
    if(data.type==='board-vote'&&playableLobby?.boardReadyMenuOpen&&data.nonce===playableLobby.ballotNonce){
      const voter=game.players.find(p=>p.device==='net:'+data.peer);
      if(voter&&!!data.ready!==!!voter.ready)playableLobby.toggleBoardPlayerReady(voter);
    }
    if (data.type === "input")
      rooms.inputs["net:" + data.peer] = cleanInput(data.input);
    if (data.type === "action") {
      const p = game.players.find((p) => p.device === "net:" + data.peer);
      if (
        p &&
        [
          "portal",
          "usePotion",
          "openInventory",
          "leaveRoom",
          "inventoryAction",
        ].includes(data.action)
      )
        game[data.action](p, data.arg);
    }
    if (data.type === "left") {
      delete rooms.inputs["net:" + data.peer];
      const left = game.players.find((p) => p.device === "net:" + data.peer);
      if (left) left.netDisconnected = true;
      if (screen === "play")
        pause(
          "A room player disconnected. Rejoin with the same character name before continuing.",
        );
      else {
        game.players = game.players.filter(
          (p) => p.device !== "net:" + data.peer,
        );
        renderLobby();
      }
    }
  } else if (rooms.role === "client") {
    if(data.type==='board-invite'){
      let dialog=document.getElementById('room-board-invite');
      if(!dialog){dialog=document.createElement('dialog');dialog.id='room-board-invite';document.body.append(dialog);}
      dialog.replaceChildren();
      const heading=document.createElement('h2');heading.textContent=data.mode==='final'?'Wildbound':'The Wilds';dialog.append(heading);
      const copy=document.createElement('p');copy.textContent='Start this expedition with the party?';dialog.append(copy);
      for(const [label,ready] of [['OK',true],['Wait',false]]){
        const button=document.createElement('button');button.textContent=label;button.onclick=()=>{rooms.send({type:'board-vote',nonce:data.nonce,ready});dialog.close();};dialog.append(button);
      }
      if(!dialog.open)dialog.showModal();
    }
    if (data.type === "welcome" && !rooms.peer) {
      rooms.peer = data.peer;
      rooms.playerId = data.playerId;
    }
    if (data.type === "disconnected") {
      rooms.role = null;
      pause("Room connection lost. Return home and rejoin the host.");
    }
    if (data.type === "state") {
      const oldSeed = game.seed;
      const {wildsRoomState,...incoming}=data.state;
      Object.assign(game,incoming);if(wildsRoomState)applyWildsRoomState(game,wildsRoomState);
      restoreForestLandscape(game,data.state.forestLandscapeVersion??0);
      if (game.phase === "won") game.scenery = [];
      else if (!data.state.scenery && oldSeed !== game.seed)
        game.scenery = generateWorld(game.seed).scenery;
      game.explored = new Set(data.state.explored);
      game.spriteLibrary = assets.library;
      for (const action of [
        "portal",
        "usePotion",
        "openInventory",
        "leaveRoom",
        "inventoryAction",
      ])
        game[action] = (p, arg) => {
          if (p.id === rooms.playerId)
            rooms.send({ type: "action", action, arg });
        };
      game.persist = () => {};
      if (game.phase === "lobby") {
        if (screen !== "lobby") show("lobby");
        renderLobby();
        $("begin-button").disabled = true;
      } else if (screen !== "play") {
        renderer = new Renderer($("game-canvas"), assets);
        renderer.showLootDetails = lootDetailsVisible;
        show("play");
        paused = false;
      }
    }
  }
}
const roomDialog = document.createElement("dialog");
roomDialog.innerHTML =
  '<h2>Play in a room</h2><p>Direct connection on your local network. Host shares the full room address. No public matchmaking server is used.</p><label>Your character name <input id="room-name" maxlength="16" value="Explorer"></label><label>Host address <input id="room-address" placeholder="192.168.1.10:port/code"></label><p id="room-status"></p><button id="room-host">Host room</button><button id="room-join">Join room</button><button id="room-close">Close</button>';
document.body.append(roomDialog);
const roomButton = document.createElement("button");
roomButton.textContent = "HOST / JOIN ROOM";
roomButton.className = "text-button";
$("local-button").after(roomButton);
roomButton.hidden=true; // Multiplayer remains a dormant adapter for a future edition.
roomButton.onclick = () => roomDialog.showModal();
$("room-close").onclick = () => roomDialog.close();
$("room-host").onclick = async () => {
  try {
    if (!window.desktop) throw Error("Rooms require the desktop app.");
    newLobby();
    const address = await rooms.host();
    $("room-address").value = address;
    $("room-status").textContent =
      "Room open. Share: " +
      address +
      " — close this panel to select characters and start.";
  } catch (e) {
    $("room-status").textContent = e.message;
  }
};
$("room-join").onclick = async () => {
  try {
    if (!window.desktop) throw Error("Rooms require the desktop app.");
    rooms.peer = null;
    await rooms.join($("room-address").value.trim(), $("room-name").value);
    roomDialog.close();
  } catch (e) {
    $("room-status").textContent = e.message;
  }
};
function renderLobby() { playableLobby?.sync();renderRoster(); }
function joinLobbyDevice(device, pad) {
  if (screen !== 'lobby' || blockingArcadeDialog()) return null;
  const player = game.addPlayer(device);
  if (!player) return null;
  if (pad) {
    player.controllerFamily = controllerFamily(pad);
    player.controllerName = CONTROLLER_NAMES[player.controllerFamily];
  }
  renderLobby();
  sound('join');
  return player;
}
function nameNewCharacter(p, done = () => {}) {
  const wasPaused = paused;
  if (screen === "play") paused = true;
  if (document.querySelector("#character-name-dialog")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "character-name-dialog";
  dialog.dataset.ownerDevice=p.device;
  dialog.innerHTML =
    '<form><h2>Create your character</h2><p>D-pad / stick: move · Left/right: change options · A: choose · B: back. You can type with the mouse/keyboard or use the on-screen keyboard.</p><label>Character name <input name="characterName" minlength="2" maxlength="20" required autocomplete="off"></label><canvas class="creation-preview" width="240" height="180"></canvas><details class="creation-details"><summary>Customize appearance</summary><div class="creation-appearance"></div></details><p class="name-error" role="alert"></p><footer class="creation-footer"><button type="submit">Create character</button><button type="button" class="name-cancel">Cancel</button></footer></form>';
  document.body.append(dialog);
  dialog.updateControllerFamily=(family,buttons)=>{dialog.dataset.controllerFamily=family;dialog.querySelector('form>p').textContent=creationHelp(family,false,buttons)+' · Left/right: change options · '+creationButtonLabels(family,buttons).rotate+': rotate preview';};
  dialog.updateControllerFamily(creationFamily(p),creationMenuButtons(p));
  const input = dialog.querySelector("input");
  input.value = p.name;
  const appearance = structuredClone(DEFAULT_APPEARANCE);
  let creationDirection = 0,
    creationMode = 'full',
    starterKit = "classic";
  const preview = () => {
    const c = dialog.querySelector("canvas").getContext("2d");
    const canvas=dialog.querySelector('canvas');canvas.dataset.previewMode=creationMode;
    drawCreationPreview(c,appearance,{width:canvas.width,height:canvas.height,mode:creationMode,direction:creationDirection,time:performance.now()/1000});
  };
  dialog.rotatePreview=delta=>{creationDirection=(creationDirection+delta+8)%8;preview();};
  const views=document.createElement('div');views.className='creation-preview-views';
  for(const [label,delta] of [['↶ View',-1],['View ↷',1]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>dialog.rotatePreview(delta);views.append(b);}
  dialog.querySelector('canvas').after(views);
  dialog.refreshPreviewFocus=target=>{if(!target)return;const label=target.getAttribute?.('aria-label');if(label==='Face details')creationMode='face';else if(label==='Hair style'||label==='Hair color')creationMode='hair';else if(!views.contains(target))creationMode='full';dialog.querySelectorAll('.creator-selected').forEach(q=>q.classList.remove('creator-selected'));target.classList.add('creator-selected');preview();};
  dialog.addEventListener('focusin',e=>dialog.refreshPreviewFocus(e.target));
  const kitLabel = document.createElement("label");
  kitLabel.className = "creation-choice creation-starting-gear";
  kitLabel.textContent = "Starting gear";
  const kit = document.createElement("select");
  kit.setAttribute("aria-label", "Starting gear");
  for (const [v, t] of [
    ["classic", "Classic · three traps"],
    ["melee", "Blade · sword and one trap"],
    ["ranged", "Archer · bow, eight arrows and one trap"],
    ["trapper", "Trapper · five traps"],
  ]) kit.append(new Option(t, v));
  kit.onchange = () => {
    starterKit = kit.value;
    preview();
  };
  kitLabel.append(kit);
  dialog.querySelector(".creation-preview").after(kitLabel);
  const nameTools = document.createElement("div");
  nameTools.className = "appearance-toolbar";
  const nameButton = document.createElement("button");
  nameButton.type = "button";
  nameButton.textContent = "Suggest unique name";
  nameButton.onclick = () => {
    input.value = suggestCharacterName(profiles.data.heroes);
  };
  const editName=document.createElement('button');editName.type='button';editName.textContent='Edit name · on-screen keyboard';editName.onclick=()=>openControllerKeyboard(input);
  nameTools.append(editName,nameButton);
  input.parentElement.after(nameTools);
  const hardcoreBox=document.createElement('input');hardcoreBox.type='checkbox';hardcoreBox.disabled=(profiles.data.playtime?.wild||0)<3600;
  const hardcoreLabel=document.createElement('label');hardcoreLabel.title='Unlock after one hour on Hard';
  hardcoreLabel.append(hardcoreBox,' Hardcore characters become ghosts');nameTools.after(hardcoreLabel);
  appearanceControls(
    dialog.querySelector(".creation-appearance"),
    appearance,
    preview,
    { compact: true },
  );
  kit.focus({ preventScroll: true });
  const animateCreation = () => {
    if (!dialog.isConnected) return;
    preview();
    requestAnimationFrame(animateCreation);
  };
  animateCreation();
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const error = characterNameError(input.value, profiles.data.heroes);
    if (error) {
      dialog.querySelector(".name-error").textContent = error;
      input.focus();
      return;
    }
    profiles.assign(p, profiles.create(input.value, appearance,hardcoreBox.checked));
    if (starterKit !== "classic") {
      p.inventory = [];
      give(p.inventory, "trap", starterKit === "trapper" ? 5 : 1);
      if (starterKit === "melee") p.equipment.hand1 = "sword";
      if (starterKit === "ranged") {
        p.equipment.hand1 = "bow";
        p.equipment.hand2 = "occupied";
        give(p.inventory, "arrow", 8);
      }
      profiles.capture(game);
    }
    paused = wasPaused;
    dialog.close();
    dialog.remove();
    renderLobby();
    done();
  };
  const cancel = () => {
    paused = wasPaused;
    if (
      screen === "play" &&
      !profiles.data.heroes.some((h) => h.id === p.profileId)
    )
      game.players = game.players.filter((q) => q !== p);
    dialog.close();
    dialog.remove();
    renderLobby();
  };
  dialog.querySelector(".name-cancel").onclick = cancel;
  dialog.oncancel = (e) => {
    e.preventDefault();
    cancel();
  };
  dialog.showModal();
  editName.focus();
}
function startGame() {
  if(game.localWorld){worldsUI.open();return;}
  const unnamed = game.players.find(
    (p) => !profiles.data.heroes.some((h) => h.id === p.profileId),
  );
  if (unnamed) {
    nameNewCharacter(unnamed, startGame);
    return;
  }
  prepareAdventureMotion();
  game.spriteLibrary = assets.library;
  const choice=game.houseWorldsEnabled?'house':classicDestination(game.players,$("environment").value,game.seed);
  if(!choice){game.wildsChoice='final';playableLobby.state.started=false;playableLobby.state.invalidate(game.players);game.message(classicRequirement);return;}
  game.environment = choice;
  game.mapMode = game.houseWorldsEnabled?'bounded':$("map-mode").value || 'bounded';
  if(game.openingBoard)seatOpeningParty(game.players);
  if (!game.start()) return;
  startClassicVictoryRecord(game);
  if(!game.houseWorldsEnabled)unlockClassicParty(game,game.generatedEnvironment);
  game.difficulty = $("difficulty").value;
  game.diceCount = Number($("dice-count").value);
  profiles.capture(game);
  renderer = new Renderer($("game-canvas"), assets);
  renderer.showLootDetails = lootDetailsVisible;
  paused = false;
  show("play");
  renderRoster();
}
function renderRoster() {
  if(screen==='lobby'){
    refreshFreeRoamArchives();
    continueWilds.disabled=!wildsUnlocked(game);
    continueWilds.title=continueWilds.disabled?wildsRequirement:'';
  }
  const rosterPlayers = screen === 'lobby'
    ? game.players.filter(p => p.profileId && playableLobby?.state.members.get(p.id)?.spawned)
    : game.players;
  const elements = rosterPlayers.map((p, i) => {
    const el = document.createElement("div");
    const wardSeconds=Math.ceil(gardenManaWardRemaining(p));
    const hasMana = wardSeconds>0||Boolean(ITEMS[p.equipment?.hand1]?.magic);
    el.className = "roster-card" + (p === game.current ? " current" : "") + (hasMana ? " has-mana" : "") + (wardSeconds?" mana-ward":"");
    el.classList.toggle('twilight-reality-card',screen==='play'&&inTwilightReality(game,p));
    el.style.setProperty("--player", p.color);
    const name = document.createElement("div");
    name.className = "roster-name";
    const b = document.createElement("b");
    b.textContent = p.name;
    const span = document.createElement("span");
    if(p.hp>0){
      const value=document.createElement('strong');value.className='roster-hp-value';value.textContent=String(Math.ceil(p.hp));
      span.append(value,document.createTextNode(' HP'));
      if(p.stun>0)span.append(document.createTextNode(' · STUN '+p.stun.toFixed(1)+'s'));
      if(p.scaredTime>0)span.append(document.createTextNode(' · SCARED '+Math.ceil(p.scaredTime)+'s'));
    }else span.textContent='DOWN';
    name.append(b, span);
    const health = document.createElement("div");
    health.className = "health-track";
    health.setAttribute("role", "meter");
    health.setAttribute("aria-label", "Health");
    health.setAttribute("aria-valuemin", "0");
    health.setAttribute("aria-valuemax", String(p.maxHp || 100));
    health.setAttribute("aria-valuenow", String(Math.max(0, Math.ceil(p.hp))));
    const fill = document.createElement("i");
    fill.style.width = Math.max(0, Math.min(100, (p.hp / (p.maxHp || 100)) * 100)) + "%";
    health.append(fill);
    const info = document.createElement("div");
    info.className = "roster-info";
    const progress = document.createElement("span");
    progress.textContent =
      p.progress >= FINISH
        ? "CENTER REACHED"
        : p.progress + " / " + FINISH + " SPACES";
    const supplies = document.createElement("span");
    supplies.className = "roster-supplies";
    const addSupply = (kind, label, value, symbol) => {
      const item = document.createElement("span");
      item.className = "roster-supply roster-supply-" + kind;
      item.title = label;
      item.setAttribute("aria-label", `${value} ${label.toLowerCase()}`);
      const icon = document.createElement("i");
      icon.className = "supply-icon";
      icon.setAttribute("aria-hidden", "true");
      const amount = document.createElement("b");
      amount.textContent = value;
      item.append(icon, amount);
      supplies.append(item);
    };
    addSupply("traps", "Traps", p.traps, "✣");
    addSupply("potions", "Potions", count(p, "potion"), "⚗");
    addSupply("arrows", "Arrows", count(p, "arrow"), "➶");
    const dashCooldown=screen==='lobby'?(playableLobby?.practice.players.find(a=>a.id===p.id)?.dodge||0):(p.dodge||0);
    const dash = document.createElement("span");
    dash.className = "roster-dash" + (dashCooldown > 0 ? "" : " ready");
    dash.title=dashCooldown>0?'Dash ready in '+dashCooldown.toFixed(1)+'s':'Dash ready';
    if(p.staminaBoost>0)dash.title+=' · Stamina '+Math.ceil(p.staminaBoost)+'s';
    dash.setAttribute('aria-label',dash.title);dash.setAttribute('role','img');
    if(dashCooldown>0){const timer=document.createElement('small');timer.textContent=dashCooldown.toFixed(1);dash.append(timer);}
    supplies.append(dash);
    info.append(progress, supplies);
    const mana = document.createElement("div");
    mana.className = "mana-meter";
    if (hasMana) {
      const label = document.createElement("small");
      label.className='mana-value';
      label.textContent =
        Math.floor(p.mana ?? 100) + " / " + (p.maxMana || 100) + " MANA";
      const track = document.createElement("div");
      track.className = "health-track mana-track";
      track.setAttribute("role", "meter");
      track.setAttribute("aria-label", "Mana");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", String(p.maxMana || 100));
      track.setAttribute("aria-valuenow", String(Math.floor(p.mana ?? 100)));
      if(wardSeconds){
        const time=Math.floor(wardSeconds/60)+':'+String(wardSeconds%60).padStart(2,'0');
        track.title='Mage Garden ward · '+time+' remaining';
        track.setAttribute('aria-valuetext',label.textContent+' · '+track.title);
      }
      const bar = document.createElement("i");
      bar.style.width = Math.max(0,Math.min(100,((p.mana ?? 100) / (p.maxMana || 100))*100)) + "%";
      track.append(bar,label);
      mana.append(track);
    }
    const existing=[...$('roster').children].find(card=>card.hero===p);
    const touchPortrait=p.device==='keyboard'&&touchControls?.enabled()&&(screen==='play'||screen==='lobby');
    const portraitTag=touchPortrait?'button':'div';
    const oldPortrait=existing?.querySelector('.roster-portrait-wrap');
    const portraitWrap=oldPortrait?.localName===portraitTag?oldPortrait:document.createElement(portraitTag);
    portraitWrap.className='roster-portrait-wrap';
    let portrait=portraitWrap.querySelector('canvas');
    if(!portrait){
      portrait=document.createElement('canvas');
      portrait.width=96;portrait.height=112;portrait.className='roster-portrait';
      const glow=document.createElement('span');glow.className='roster-portrait-glow';glow.setAttribute('aria-hidden','true');
      portraitWrap.append(glow,portrait);
    }
    portrait.setAttribute('aria-label',p.name+' portrait');
    rosterPortraits.draw(portrait,game,p);
    const minions=document.createElement('div');minions.className='roster-minions';
    for(const minion of (game.ghosts||[]).filter(a=>a.owner===p.id&&a.hp>0&&!a.pet).slice(0,3)){
      const dot=document.createElement('span');dot.className='minion-dot';dot.style.setProperty('--cooldown',Math.max(0,1-minion.cooldown)*360+'deg');dot.title=minion.cooldown>0?'Ghost attack ready in '+minion.cooldown.toFixed(1)+'s':'Ghost attack ready';dot.setAttribute('aria-label',dot.title);minions.append(dot);
    }
    if(touchPortrait){
      portraitWrap.type='button';
      portraitWrap.setAttribute('aria-label','Open '+p.name+'’s inventory');
      portraitWrap.onclick=()=>{
        if(paused||p.ui||p.lobbyDisconnected||liveEditor.active||blockingArcadeDialog())return;
        if(screen==='lobby'){
          const member=playableLobby?.state.members.get(p.id);
          if(!member?.spawned||member.panel||playableLobby.boardReadyMenuOpen)return;
        }
        game.openInventory(p);
        touchControls.reset();
      };
    }
    const companion=petCard(p);if(companion)minions.append(companion);
    if (existing) {
      existing.className = el.className;
      existing.style.cssText = el.style.cssText;
      if(oldPortrait!==portraitWrap)oldPortrait?.replaceWith(portraitWrap);
      for(const child of [...existing.children])if(child!==portraitWrap)child.remove();
      existing.append(name,health,info,mana,minions);
      return existing;
    }
    el.append(portraitWrap,name,health,info,mana,minions);
    el.hero = p;
    return el;
  });
  for (const card of [...$("roster").children])
    if (!elements.includes(card)) card.remove();
  elements.forEach((card, index) => {
    if ($("roster").children[index] !== card)
      $("roster").insertBefore(card, $("roster").children[index] || null);
  });
}
let controlGuideSignature='', encounterGuideGame;
function setHudText(id,value){
  const element=$(id);
  if(element.textContent!==value)element.textContent=value;
}
function updateControlGuide(message){
  setHudText('game-help-context',message);
  if(encounterGuideGame!==game){
    encounterGuideGame=game;
    $('last-encounter').hidden=true;
    $('pause-last-encounter').hidden=true;
    $('pause-last-encounter').open=false;
  }
  const families=[...new Set(game.players.map(player=>player.device==='keyboard'?'keyboard':player.controllerFamily||'generic'))];
  if(!families.length)families.push('keyboard');
  const signature=[...families,...Object.values(mapping)].join(':');
  if(controlGuideSignature===signature)return;
  controlGuideSignature=signature;
  const actions=[['move','Move'],['attack','Attack'],['interact','Interact'],['jump','Jump'],['dodge','Dodge'],['inventory','Inventory'],['field','Field Kit'],['map','Map']];
  const groups=families.map(family=>{
    const keyboard=family==='keyboard',section=document.createElement('section'),name=document.createElement('h3'),list=document.createElement('dl');
    name.textContent=keyboard?'Keyboard & mouse':CONTROLLER_NAMES[family]||'Controller';
    const names=controllerButtonNames(family);
    for(const [action,label]of actions){
      const term=document.createElement('dt'),binding=document.createElement('dd');
      term.textContent=label;
      binding.textContent=action==='move'?(keyboard?'WASD / arrows':'Left stick'):keyboard?KEYS[action]:names[mapping[action]]||`Button ${mapping[action]}`;
      list.append(term,binding);
    }
    section.append(name,list);
    return section;
  });
  $('game-control-groups').replaceChildren(...groups);
}
function renderEncounterCard(event,remaining=0,duration=5,hidden=false){
  $("event-card").classList.toggle(
    "hidden",
    hidden || !event || remaining <= 0,
  );
  if (event) {
    $("event-card").style.opacity=duration<=3?'1':String(Math.max(0,Math.min(1,(duration-remaining)/.3,remaining/.4)));
    setHudText('event-name',event.name||'');
    setHudText('event-verse',event.verse||'');
    setHudText('event-tip',event.tip||'');
    if(remaining>0){
      for(const entry of ['last-encounter','pause-last-encounter']){
        setHudText(entry+'-name',event.name||'');
        setHudText(entry+'-tip',event.tip||'');
        $(entry).hidden=false;
      }
    }
    $('event-progress').style.transform='scaleX('+Math.max(0,remaining/duration)+')';
    const portraitKey=[event.name,event.kind,event.count].join('|');
    if($('event-portrait').dataset.event!==portraitKey){
      const canvas=$('event-portrait'),c=canvas.getContext('2d');canvas.dataset.event=portraitKey;c.clearRect(0,0,144,144);c.imageSmoothingEnabled=false;
      c.strokeStyle='#c6ad6560';c.lineWidth=1;c.beginPath();c.arc(72,72,62,0,Math.PI*2);c.stroke();
      if(creatures[event.kind])lobbyAnimator.draw(c,{kind:event.kind,x:72,y:83,faceX:-1,faceY:1,state:'idle',hp:100,step:0},0,82);
      else {c.fillStyle='#dbc48a';c.font='64px Georgia';c.textAlign='center';c.fillText('✦',72,96);}
      $('event-count').textContent=event.count?event.count+' CREATURE'+(event.count===1?'':'S'):'WORLD EVENT';
    }
  }
}
function updateHud() {
  const localPlayers=game.players.filter(player=>!player.device?.startsWith('net:'));
  document.body.classList.toggle('twilight-reality-ui',screen==='play'&&localPlayers.length>0&&localPlayers.every(player=>inTwilightReality(game,player)));
  if(game.trainTest){
    const t=game.trainTest,closeup=homesteadBoardView(game,true),home=closeup||(boardPinned&&homesteadBoardView(game));
    if(home){
      const id=closeup?.roll.playerId??home.repeatTurnPlayerId??home.turnOrder?.[home.turn];
      const player=game.players.find(p=>p.id===id);
      const confirm=player?.device==='keyboard'?'Enter':controllerButtonNames(player?.controllerFamily||'generic')[0];
      $('turn-label').textContent=player?`${player.name}’s turn`:'Homestead Wildbound';
      $('turn-caption').textContent=closeup?.roll.resolved&&!closeup.portal&&!closeup.finale?`${confirm} to continue`:'';
      $('turn-dot').style.background=player?.color||'#d5ad64';
      $('turn-dot').style.color=player?.color||'#d5ad64';
    }else{
      $('turn-label').textContent=t.design.name;
      $('turn-caption').textContent='J: JUMP · E: INTERACT · CAB W/S: THROTTLE · F: WHISTLE';
    }
    $('round-label').textContent=t.design.wildLands?'THE WILD LANDS':'DEV RAILWAY';$('threat-label').textContent=Math.round(t.speed)+' px/s';
    updateControlGuide(t.persistent?'Jump at a raised door to board. Camp preserves your Wilds checkpoint.':'Jump at a raised door to board. Use Developer tools to return to your expedition.');
    const debugPopup=eventTestPopup(game);
    renderEncounterCard(debugPopup?.event,debugPopup?.remaining,debugPopup?.duration,!!closeup);
    for(const id of ['dice-result','game-toast'])$(id)?.classList.add('hidden');renderRoster();return;
  }
  game.controlLabels = controlLabels(mapping);
  updateControlGuide(game.realm
    ? 'Meet the Keeper east of camp. Return Home keeps your forest progress.'
    : game.openingBoard
      ? 'Strike the board to roll. Movement unlocks when the first encounter appears.'
      : game.locked ? '' : 'An additional player can join during the first round.');
  const p = game.current;
  $("round-label").textContent = "ROUND " + String(game.round).padStart(2, "0");
  $("turn-label").textContent = game.realm?'Explore the persistent forest':p
    ? p.name + "'s turn"
    : game.players.length&&game.players.every(p=>p.progress>=FINISH)
    ? "The center awaits your call"
    : "First hits set turn order";
  $("turn-dot").style.background = p?.color || "#d5ad64";
  $("turn-dot").style.color = p?.color || "#d5ad64";
  $("turn-caption").textContent =
    game.phase === "won"
      ? "INTERACT: VICTORY CHEST · STRIKE BOARD: PLAY AGAIN?"
      : game.players.some((p) => p.progress >= FINISH)
        ? "FINISHER: HOLD INTERACT AT TABLE TO CALL WILDBOUND"
        : game.roll
          ? "THE DICE HAVE SPOKEN"
          : game.players.every((p) => p.progress >= FINISH)
            ? "CLEAR THE JUNGLE & SEAL THE BOARD"
            : "HIT THE TABLE TO ROLL";
  $("threat-label").textContent =
    game.enemies.length + " CREATURE" + (game.enemies.length === 1 ? "" : "S");
  const toast=$("game-toast");
  if(game.phase==='play'&&game.openingBoard&&!profiles.error){
    const controller=game.players.find(p=>p.device?.startsWith('pad:'));
    const family=controller?.controllerFamily||'generic',signature=controller?family+':'+mapping.attack:'keyboard';
    if(toast.dataset.openingPrompt!==signature){
      const label=document.createElement('span');label.textContent='Press';
      const action=document.createElement('span');action.textContent='to roll';
      const keyboard=document.createElement('small');keyboard.textContent='F / click';keyboard.setAttribute('aria-label','Keyboard: F or click');
      if(controller){
        const glyph=controllerGlyph(document.createElement('canvas'),family,'binding',mapping.attack);
        glyph.removeAttribute('aria-hidden');glyph.setAttribute('role','img');glyph.setAttribute('aria-label',controllerButtonNames(family)[mapping.attack]||`Button ${mapping.attack}`);
        toast.replaceChildren(label,glyph,action,keyboard);
      }else toast.replaceChildren(label,keyboard,action);
      toast.dataset.openingPrompt=signature;
    }
    toast.classList.add('opening-board-prompt');
    toast.classList.remove('hidden');
  }else{
    toast.classList.remove('opening-board-prompt');toast.dataset.openingPrompt='';
    const toastMessage=game.log[0]||'';
    if(toast.textContent!==toastMessage)toast.textContent=toastMessage;
    const victoryLootOpen=game.players.some(p=>p.ui?.storage==='victory'||p.ui?.storage==='tv-victory');
    toast.classList.toggle('hidden',victoryLootOpen||!!(game.event&&game.eventTime>0&&!profiles.error&&(game.log[0]||'').startsWith(game.event.name)));
    if(profiles.error||game.saveError){toast.textContent='Save failed · '+(game.saveError||profiles.error)+' · Open pause to retry';toast.classList.remove('hidden');}
  }
  const debugPopup=eventTestPopup(game);
  if(debugPopup)renderEncounterCard(debugPopup.event,debugPopup.remaining,debugPopup.duration,!!game.roll);
  else renderEncounterCard(game.event,game.eventTime,game.eventDuration||5,!!game.roll||!!game.eventOnBoard);
  $("dice-result").classList.toggle(
    "hidden",
    !game.roll || game.roll.elapsed < 1.6,
  );
  if (game.roll && game.roll.elapsed >= 1.6)
    $("dice-result").textContent =
      game.roll.dice.join(" + ") + " = " + game.roll.total;
  renderRoster();
}
function disconnected() {
  const pads = getGamepads() || [];
  if(!audio.unlocked&&Array.from(pads).some(p=>p?.buttons.some(b=>b.pressed)))startMusic();
  return game.players.filter(
    (p) => p.device.startsWith("pad:") && !pads[Number(p.device.split(":")[1])],
  );
}
function showVictoryResults(completed=game) {
  keys.clear();mouse.down=false;
  const dialog = $("victory-results");
  renderVictoryReport(dialog,completed);
  if (!dialog.open) dialog.showModal();
  $("victory-continue").focus({preventScroll:true});
}
$("victory-results").addEventListener("cancel", (event) => event.preventDefault());
$("victory-results").addEventListener("keydown", (event) => {
  if(['ArrowUp','ArrowDown','PageUp','PageDown'].includes(event.key)){
    event.preventDefault();scrollVictoryReport($("victory-results"),['ArrowUp','PageUp'].includes(event.key)?-1:1);return;
  }
  if (["Enter", " ", "Escape"].includes(event.key)) {
    event.preventDefault();
    $("victory-results").close();
  }
});
$("victory-continue").addEventListener("click", () => $("victory-results").close());
function restartSameLevel() {
  const wilds=game.trainTest?.persistent;
  const finalGame=!!game.trainTest?.finalGame;
  if(game.trainTest)stopRailwayStream(game.trainTest);
  const level = { seed: game.seed, environment: game.environment, mapMode:game.mapMode||'bounded', difficulty: game.difficulty, diceCount: game.diceCount };
  const party = game.players.map((p) => ({
    device: p.device, name: p.name, profileId: p.profileId,
    controllerFamily: p.controllerFamily, controllerName: p.controllerName,
  }));
  $("victory-results").close();
  $("next-game-dialog").close();
  if($('defeat-dialog').open)$('defeat-dialog').close();
  if($('pause-dialog').open)$('pause-dialog').close();
  heroRoot.replaceChildren();
  heroUI.panels.clear();
  game = new Game();
  game.seed = level.seed;
  game.environment = level.environment;
  game.mapMode = level.mapMode;
  game.generatedEnvironment = "";
  game.difficulty = level.difficulty;
  game.diceCount = level.diceCount;
  for (const saved of party) {
    const p = game.addPlayer(saved.device, saved.name);
    if (!p) continue;
    const hero = profiles.data.heroes.find((entry) => entry.id === saved.profileId);
    if (hero) profiles.assign(p, hero);
    p.controllerFamily = saved.controllerFamily;
    p.controllerName = saved.controllerName;
  }
  wireGame();
  if(wilds){
    const result=enterWildLands(game,{persistent:true,homeStart:true,finalGame:finalGame||!wildsUnlocked(game)});
    if(result.ok){enterTrainScreen();game.persist();return;}
    $('continue-expedition-notice').textContent=result.message;
    newLobby({keepParty:true});return;
  }
  $("environment").value = level.environment;
  $("map-mode").value = level.mapMode;
  $("difficulty").value = level.difficulty;
  $("dice-count").value = String(level.diceCount);
  startGame();
}
function openNextGamePrompt() {
  keys.clear();mouse.down=false;
  const dialog = $("next-game-dialog");
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("#next-game-no").focus();
}
$("next-game-yes").onclick = restartSameLevel;
$("next-game-no").onclick = () => $("next-game-dialog").close();
$("next-game-lobby").onclick = () => {
  $("next-game-dialog").close();
  newLobby({ keepParty: true });
};
heroRoot.addEventListener('victory-action', (event) => {
  if(event.detail==='restart') restartSameLevel();
  else if(event.detail==='lobby') newLobby({keepParty:true});
});
function showDefeatMenu(){
  if(screen!=='play'||$('defeat-dialog').open)return;
  paused=true;persistSession().catch(()=>{});if(rooms.role!=='client')profiles.capture(game);keys.clear();mouse.down=false;
  $('pause-dialog').close();
  const dialog=$('defeat-dialog');
  setDefeatConfirmation(false);
  $('defeat-status').textContent='';
  $('defeat-restart').hidden=!!game.localWorld;
  const reset=game.trainTest?.persistent?'Start beside the train again. Reset Wilds exploration and train progress.':'Start from the opening with the same settings and explorers. Reset board and encounter progress.';
  $('defeat-restart-detail').textContent=reset;
  $('defeat-confirm-detail').textContent=reset;
  dialog.showModal();defeatNavigation.reset(getGamepads()||[]);
}
function spawnPresenceBurst(x,y,room,color='#8ce7db'){
  game.effects||=[];
  const ring={x,y,room:room||null,color,radius:26,life:.8};game.effects.push(ring);
  spawnParticleEffect(game,'portal-runes',x,y,Math.floor((game.time||0)*997)+Math.round(x+y));
  if(room){ring.room=room;if(game.effects.at(-1)!==ring)game.effects.at(-1).room=room;}
}
function pushEnemiesFrom(x,y,room){
  for(const enemy of [...(game.enemies||[]),...(game.ghosts||[])]){
    if((enemy.room||null)!==(room||null)||enemy.hp<=0)continue;
    const dx=(room?enemy.roomX??enemy.x:enemy.x)-x,dy=(room?enemy.roomY??enemy.y:enemy.y)-y,d=Math.hypot(dx,dy);
    if(d>132)continue;
    const force=(132-d)*.72,n=d||1;
    game.moveActor(enemy,dx/n*force,dy/n*force,!!enemy.flying);
    enemy.stun=Math.max(enemy.stun||0,.45);
  }
}
function placeDroppedInPlayer(player){
  const party=game.players.filter(p=>p!==player&&p.hp>0&&!p.spectator&&!p.disconnected);
  if(!party.length)return;
  // The third and later explorer rotates the anchor, so arrivals spread among
  // the party instead of collecting around the first player.
  const anchor=party[(party.length-1)%party.length],angle=(player.id*2.399963)+Math.PI/4;
  let x=anchor.x,y=anchor.y,room=anchor.room||null,roomX=anchor.roomX,roomY=anchor.roomY;
  const origin=room?{x:roomX??anchor.x,y:roomY??anchor.y}:anchor;
  const offsets=[0,1,2,3,4,5,6,7].map(i=>angle+i*Math.PI/4);
  for(const a of offsets){
    const candidate={x:origin.x+Math.cos(a)*54,y:origin.y+Math.sin(a)*54};
    if(room||!game.blocked(candidate.x,candidate.y,18,false,false,false,0)){x=candidate.x;y=candidate.y;break;}
  }
  player.room=room;
  player.x=room?anchor.x:x;player.y=room?anchor.y:y;player.roomX=room?x:null;player.roomY=room?y:null;
  player.hp=Math.max(1,player.hp||player.maxHp||100);
  player.invuln=10;player.hit=0;player.jumpHeight=0;player.jumpVelocity=0;
  spawnPresenceBurst(x,y,room,'#8ce7db');
  // A short radial shove gives the arriving explorer breathing room.
  pushEnemiesFrom(x,y,room);
}
function removeLocalPlayer(player,{burst=true}={}){
  if(!player||!game.players.includes(player))return false;
  if(burst){const x=player.room?(player.roomX??player.x):player.x,y=player.room?(player.roomY??player.y):player.y;spawnPresenceBurst(x,y,player.room,'#ffca78');pushEnemiesFrom(x,y,player.room);}
  player.ui=null;
  const panel=heroUI.panels.get(player.id);panel?.remove();heroUI.panels.delete(player.id);
  if(game.house?.vehicles)for(const vehicle of game.house.vehicles)for(const [seat,id]of Object.entries(vehicle.seats||{}))if(id===player.id)delete vehicle.seats[seat];
  profiles.capture(game);
  game.players=game.players.filter(p=>p!==player);
  playableLobby?.state.members.delete(player.id);
  playableLobby?.state.invalidate(game.players);
  profiles.capture(game);game.persist?.();renderRoster();
  return true;
}
function dropOutPlayer(id){
  const player=game.players.find(p=>p.id===id);if(!player)return;
  $('settings-dialog').close();$('pause-dialog').close();paused=false;
  removeLocalPlayer(player);
  if(!game.players.length){newLobby();return;}
  if(screen==='lobby'){renderLobby();return;}
  if(!game.players.some(p=>p.device===player.device))previousPads.delete(Number(String(player.device).slice(4)));
  $('pause-text').textContent=player.name+' left the expedition.';
  persistSession().catch(()=>{});
}
function openDropInCharacterSelect(player){
  const dialog=document.createElement('dialog');dialog.id='drop-in-character-dialog';dialog.className='camp-dialog';
  dialog.dataset.dropIn='true';dialog.dataset.ownerDevice=player.device;dialog.innerHTML='<form method="dialog"><h2>Join the expedition</h2><p>Choose an available explorer. Any active player can press their controller’s back face button to cancel.</p><div class="drop-in-choices"></div><footer><button type="button" class="drop-in-cancel">Cancel</button></footer></form>';
  document.body.append(dialog);
  const choices=dialog.querySelector('.drop-in-choices');
  const available=profiles.data.heroes.filter(hero=>!game.players.some(p=>p!==player&&p.profileId===hero.id));
  const finish=()=>{
    if(!dialog.isConnected)return;
    paused=false;dialog.close();dialog.remove();placeDroppedInPlayer(player);
    profiles.capture(game);game.persist?.();persistSession().catch(()=>{});renderRoster();
  };
  const freeExplore=game.trainTest?.persistent&&!game.trainTest.finalGame;
  for(const hero of available){const button=document.createElement('button');button.type='button';button.disabled=freeExplore&&!characterWildsUnlocked(hero);if(button.disabled)button.title=wildsRequirement;button.textContent=hero.name+' · Level '+(hero.level||1);button.onclick=()=>{profiles.assign(player,hero);finish();};choices.append(button);}
  const create=document.createElement('button');create.type='button';create.disabled=!!freeExplore;create.textContent=freeExplore?wildsRequirement:'Create a new character';create.onclick=()=>{dialog.close();dialog.remove();nameNewCharacter(player,finish);};choices.append(create);
  const cancel=()=>{if(!dialog.isConnected)return;dialog.close();dialog.remove();paused=false;removeLocalPlayer(player);};
  dialog.querySelector('.drop-in-cancel').onclick=cancel;
  dialog.oncancel=e=>{e.preventDefault();cancel();};
  dialog.cancelDropIn=cancel;
  dialog.showModal();choices.querySelector('button')?.focus();
}
function beginDropIn(device,pad){
  if(rooms.role==='client'||game.players.length>=6)return false;
  const player=game.addPlayer(device,undefined,true);if(!player)return false;
  player.controllerFamily=controllerFamily(pad);player.controllerName=CONTROLLER_NAMES[player.controllerFamily];
  paused=true;openDropInCharacterSelect(player);sound('join');return true;
}
function pause(reason,device) {
  // The adventure pause supersedes the physical cabinet. Its own Pause button
  // does not use this route, and must never expose gameplay input underneath.
  closeFelixArcadeCabinet('adventure-pause');
  // A completed expedition still leaves the player in the house/world so the
  // normal pause menu must remain available for restart/lobby actions.
  // Defeat has its own modal and should continue to block the pause dialog.
  if (screen==='play'&&game.phase === 'lost') return;
  refreshPauseOptions();
  if (!['play','lobby'].includes(screen)) return;
  const owner=game.players.find(p=>p.device===(device||'keyboard'))||game.current||game.players[0];
  const dialog=$('pause-dialog');
  dialog.classList.toggle('twilight-reality-dialog',screen==='play'&&inTwilightReality(game,owner));
  if(owner)$('pause-dialog').dataset.debugOwnerId=String(owner.id);
  if(device?.startsWith('pad:'))dialog.dataset.ownerDevice=device;
  else delete dialog.dataset.ownerDevice;
  pauseCheat.reset();
  paused = true;
  persistSession().catch(()=>{});
  if (rooms.role !== "client") profiles.capture(game);
  keys.clear();
  mouse.down = false;
  const ended = game.phase === "won";
  const inLobby=screen==='lobby';
  $('recover-ground').hidden=inLobby;
  $('pause-dialog').dataset.context=inLobby?'lobby':'expedition';
  $('pause-dialog').dataset.ended=String(ended);
  $("pause-eyebrow").textContent =
    game.phase === "won"
      ? "THE JUNGLE REMEMBERS YOUR NAMES"
      : "TAKE A BREATH";
  $("pause-title").textContent =
    game.phase === "won"
      ? "You sealed the board."
      : inLobby ? "Lobby menu" : "Expedition paused";
  $("pause-text").textContent =
    reason ||
    (game.phase === "won"
      ? game.cleared + " creatures cleared. Everyone made it home."
      : inLobby ? "Your party is waiting. Ready when you are." : "Take a breath. Your expedition is paused.");
  $("resume-button").classList.toggle("hidden", ended);
  $("resume-button").textContent = inLobby ? "Back to lobby" : "Resume expedition";
  const pauseOwner=owner||game.players[0];
  changeExplorerButton.hidden=!canChangeActiveExplorer(game,pauseOwner,{screen,role:rooms.role});
  changeExplorerButton.dataset.playerId=pauseOwner?String(pauseOwner.id):'';
  $('pause-drop-out').hidden=inLobby||!pauseOwner||game.players.length<2||rooms.role==='client';
  $('pause-drop-out').textContent=pauseOwner?'Drop '+pauseOwner.name+' from game':'Drop out of game';
  $('pause-drop-out').dataset.playerId=pauseOwner?String(pauseOwner.id):'';
  exitHelp.hidden=inLobby;
  $("restart-button").textContent = inLobby ? "New party" : "New expedition";
  $("quit-button").hidden = inLobby || rooms.role==='client';
  refreshSaveStatus();
  $("reassign-button").classList.toggle(
    "hidden",
    !disconnected().length || game.players.some((p) => p.device === "keyboard"),
  );
  const pad=Array.from(getGamepads()||[]).find(candidate=>candidate&&device==='pad:'+candidate.index);
  const buttonLabels=pad?controllerButtonNames(controllerFamily(pad)):null;
  document.querySelector('.pause-control-help').textContent=pad?`${buttonLabels[controllerMenuButtons(pad).confirm]} confirm · ${buttonLabels[controllerMenuButtons(pad).back]} back · D-pad select`:'Enter confirm · Esc back';
  dialog.dataset.campMenu='true';
  if(!dialog.open)dialog.showModal();
  if(!campPauseOpen())openSettings(device||'keyboard',true);
  if(reason){playerActions.open=true;selectSettingsTab('camp',true);}
}
function transitionTrainScreen(next){
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  delete $('settings-dialog').dataset.pauseMenu;
  document.querySelectorAll('.game-debug-console').forEach(el=>el.remove());
  if(next==='play'&&!renderer)renderer=new Renderer($('game-canvas'),assets);
  if(renderer)renderer.trainScene=null;
  show(next);paused=false;keys.clear();mouse.down=false;mouse.dash=false;pauseCheat.reset();resetPlayClock();
  if(next==='lobby'){playableLobby?.sync();renderLobby();}else updateHud();
}
let pendingFreshWilds=null;
async function launchFreshWildsFromLobby(button){
 if(button.disabled||screen!=='lobby')return;
 button.disabled=true;
 try{
  const device=controllerDialogDevice||'keyboard';
  const player=game.players.find(p=>p.device===device)||game.players[0]||game.addPlayer(device);
  if(!player)return;
  if(!wildsUnlocked(game)){continueNotice.textContent=wildsRequirement;return;}
  game.wildsChoice='wilds';playableLobby.state.invalidate(game.players);
  playableLobby.openBoardReadyMenu(player);
  continueNotice.textContent='Each explorer must confirm at the board.';
 }finally{button.disabled=false;}
}
function continueFreshWildsAfterSelection(player){
 const pending=pendingFreshWilds;
 if(pending?.game!==game||pending.playerId!==player.id)return;
 pendingFreshWilds=null;
 startWildsExpedition(player,pending.done,pending.options).then(result=>{
  if(result?.ok===false)continueNotice.textContent=result.reason;
 });
}
async function startWildsExpedition(player,done=()=>{},{flooDestinationId,finalGame=false}={}){
 if(startWildsExpedition.pending)return;
 const target=game;
 const isCurrent=()=>game===target&&screen==='lobby';
 startWildsExpedition.pending=true;
 try {
  if(!isCurrent())return;
  const unfinished=target.players.find(p=>!p.device.startsWith('net:')&&!profiles.data.heroes.some(hero=>hero.id===p.profileId));
  if(unfinished){
   if(flooDestinationId)return {ok:false,reason:'Every explorer must select a character before traveling by Floo Powder.'};
   pendingFreshWilds={game:target,playerId:unfinished.id,done,options:{finalGame}};
   transitionTrainScreen('lobby');playableLobby.openCharacterStation(unfinished);
   return;
  }
  pendingFreshWilds=null;
  if(!finalGame&&!(flooDestinationId?lobbyFlooUnlocked(target):wildsUnlocked(target)))return {ok:false,reason:flooDestinationId?lobbyFlooRequirement:wildsRequirement};
  prepareAdventureMotion();
  target.difficulty=$('difficulty').value||'adventure';
  const result=flooDestinationId?enterWildLandsByFloo(target,player,flooDestinationId,target.players):
   enterWildLands(target,{persistent:true,homeStart:true,finalGame});
  if(!result.ok)return {ok:false,reason:result.message};
  done();
  enterTrainScreen();
  target.persist();
  return {ok:true};
 }catch(error){
  return {ok:false,reason:'Could not open The Wilds. '+error.message};
 }finally{startWildsExpedition.pending=false;}
}
function enterTrainScreen(){if(!game.trainTest)return;audio.unlock();game.trainTest.returnScreen??=screen;transitionTrainScreen('play');}
function resume() {
  if (disconnected().length) {
    $("pause-text").textContent =
      "Reconnect the missing controller and press a button, or assign keyboard control.";
    return;
  }
  $("settings-dialog").close();
  delete $("settings-dialog").dataset.pauseMenu;
  $('settings-dialog').querySelector('.game-debug-console')?.remove();
  $("pause-dialog").close();
  delete $('pause-dialog').dataset.campMenu;
  pauseCheat.reset();
  $('pause-dialog').querySelector('.game-debug-console')?.remove();
  paused = false;
  keys.clear();
}
$("local-button").onclick = newLobby;
$("begin-button").onclick = startGame;
for(const button of document.querySelectorAll('[data-option-target]')){
  const select=$(button.dataset.optionTarget);
  const label={'map-mode':'Mode',environment:'Map','dice-count':'Dice',difficulty:'Difficulty'}[button.dataset.optionTarget];
  const update=()=>{if(select.id==='difficulty')$('difficulty-description').textContent={gentle:'Gentle · Each hit deals only 1 damage. A relaxed expedition.',adventure:'Adventure · Take 35% less damage. The balanced adventure.',wild:'Wild · Full enemy damage. For a tougher expedition.'}[select.value];button.textContent=label+'   ‹  '+select.options[select.selectedIndex].text+'  ›';button.setAttribute('aria-label',label+': '+select.options[select.selectedIndex].text);};
  button.onclick=()=>{select.selectedIndex=(select.selectedIndex+1)%select.options.length;select.dispatchEvent(new Event('change'));update();};
  button.changeOption=delta=>{select.selectedIndex=(select.selectedIndex+delta+select.options.length)%select.options.length;select.dispatchEvent(new Event('change',{bubbles:true}));update();};update();
}
$("back-home").onclick = () => show("home");
$("how-button").onclick = () => $("info-dialog").showModal();
$("close-info").onclick = () => $("info-dialog").close();
$("nav-play").onclick = () => {
  if (screen === "play") {
    pause();
    return;
  }
  show("home");
};
$("home-link").onclick = (e) => {
  e.preventDefault();
  if (screen === "play") pause();
  else show("home");
};
if(!window.desktop)$("nav-workshop").remove();
else $("nav-workshop").onclick = async () => {
  if (screen === "play") {
    pause("Return to the landing screen before editing sprites.");
    return;
  }
  await loadAuthoring();
  if(screen!=="play")show("workshop");
};
$("pause-button").onclick = () => pause();
function refreshPauseOptions(){
 $('pause-pvp').textContent='PvP: '+(game.pvp?'ON':'OFF');
 $('pause-difficulty').textContent='Difficulty: '+(game.difficulty||'adventure');
 $('pause-pvp').disabled=$('pause-difficulty').disabled=rooms.role==='client';
 $('pause-music-value').textContent=Math.round(musicVolume*100)+'%';
 $('pause-sfx-value').textContent=Math.round(audio.settings.sfx*100)+'%';
 $('pause-mute').textContent=soundEnabled?'Mute all audio':'Unmute audio';
}
$('pause-fullscreen').onclick=()=>$('fullscreen-button').click();
$('pause-pvp').onclick=()=>{game.pvp=!game.pvp;localStorage.setItem('wildbound-pvp',game.pvp?'on':'off');game.persist();refreshPauseOptions();};
$('pause-difficulty').onclick=()=>{const modes=(profiles.data.playtime?.adventure||0)>=3600?['gentle','adventure','wild']:['gentle','adventure'];game.difficulty=modes[(modes.indexOf(game.difficulty)+1)%modes.length];$('difficulty').value=game.difficulty;game.persist();refreshPauseOptions();};
$('pause-mute').onclick=()=>{$('sound-toggle').checked=!soundEnabled;$('sound-toggle').dispatchEvent(new Event('change'));refreshPauseOptions();};
for(const sign of ['down','up']){
 $('pause-music-'+sign).onclick=()=>{$('music-volume').value=Math.max(0,Math.min(1,musicVolume+(sign==='up'?.1:-.1)));$('music-volume').dispatchEvent(new Event('input'));refreshPauseOptions();};
 $('pause-sfx-'+sign).onclick=()=>{audio.set('sfx',audio.settings.sfx+(sign==='up'?.1:-.1));$('sfx-volume').value=audio.settings.sfx;refreshPauseOptions();};
}
$('pause-settings').onclick=()=>openSettings(controllerDialogDevice||'keyboard',true);
$('pause-drop-out').onclick=()=>dropOutPlayer(Number($('pause-drop-out').dataset.playerId));
$('pause-dev').onclick=()=>{gameDebug ||= createGameDebug({getGame:()=>game,events:EVENTS,items:ITEMS,metrics,onTrainEnter:enterTrainScreen,onPerformanceChange:enabled=>performanceOverlay.panel.hidden=!enabled});gameDebug.open(pauseMenuHost(),$('pause-dialog').dataset.debugOwnerId);if(rooms.role!=='client')minimapCheatUnlocked=true;};
$("board-button").onclick = () => (boardPinned = !boardPinned);
$('board-button').append(playControlIcon('board'));
$("close-board").onclick = () => {
  if(homesteadBoardView(game,true)?.roll){
    if(rooms.role!=='client'&&dismissHomesteadBoardResult(game)&&!boardPanelZoom)boardPinned=false;
    return;
  }
  if(game.roll)return;
  boardPinned = false;
  boardDismissedRoll = game.roll;
};
$("resume-button").onclick = resume;
// Gamepads focus controls programmatically; :focus-visible is not guaranteed.
$('pause-dialog').addEventListener('focusin', e => {
  for (const el of $('pause-dialog').querySelectorAll('.menu-focus')) el.classList.remove('menu-focus');
  e.target.closest('button,input,select,summary')?.classList.add('menu-focus');
});
$('pause-dialog').addEventListener('focusout', e => e.target.classList.remove('menu-focus'));
$('pause-dialog').addEventListener('close', () => {
  if(!$('pause-dialog').open)delete $('pause-dialog').dataset.campMenu;
});
$("pause-dialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  if($('pause-dialog').querySelector('.game-debug-console')){
    $('pause-dialog').querySelector('.game-debug-console').remove();
    $('pause-dev').focus();
    return;
  }
  resume();
});
$("restart-button").onclick = () => {
  $("settings-dialog").close();delete $("settings-dialog").dataset.pauseMenu;
  $("pause-dialog").close();
  newLobby({keepParty:["won","lost"].includes(game.phase)});
};
function setDefeatConfirmation(confirming){
 const dialog=$('defeat-dialog');
 dialog.querySelector('.defeat-actions').hidden=confirming;
 $('defeat-confirm').hidden=!confirming;
 if(dialog.open)defeatNavigation.select($(confirming?'defeat-keep-going':'defeat-restart'));
}
async function departDefeat(button,action){
 if(defeatDeparting)return;
 defeatDeparting=true;button.disabled=true;
 try{await flushProgress({leaveRailwayPreview:true});await action();}
 catch(error){$('defeat-status').textContent='Could not save the expedition. '+error.message;}
 finally{button.disabled=false;defeatDeparting=false;}
}
$('defeat-dialog').addEventListener('cancel',event=>{event.preventDefault();if(!defeatDeparting&&!$('defeat-confirm').hidden)setDefeatConfirmation(false);});
$('defeat-lobby').onclick=()=>departDefeat($('defeat-lobby'),()=>{
 $('defeat-dialog').close();return newLobby({keepParty:true,progressFlushed:true});
});
$('defeat-restart').onclick=()=>{if(!defeatDeparting)setDefeatConfirmation(true);};
$('defeat-keep-going').onclick=()=>{if(!defeatDeparting)setDefeatConfirmation(false);};
$('defeat-confirm-restart').onclick=()=>departDefeat($('defeat-confirm-restart'),restartSameLevel);
$('defeat-continue').onclick=()=>{
  if(defeatDeparting||!continueAfterDefeat(game))return;
  $('defeat-dialog').close();paused=false;keys.clear();
};
let leavingGame=false;
async function saveAndReturnToLobby(target){
  await flushProgress({leaveRailwayPreview:true});
  if(game!==target)return false;
  $("settings-dialog").close();delete $("settings-dialog").dataset.pauseMenu;
  $("pause-dialog").close();delete $("pause-dialog").dataset.campMenu;
  pauseCheat.reset();
  await newLobby({keepParty:true,progressFlushed:true});
  return true;
}
// The callback runs only after the in-world Gameboard confirmation and,
// for co-op, unanimous party permission. Save first; never reset on a failed
// checkpoint. The existing normal board menu still requires its own ready vote.
async function startBoardAfterFreeRoam(target,player){
 if(leavingGame||game!==target||screen!=='play'||rooms.role==='client'||!target.trainTest?.persistent||target.trainTest.finalGame||target.trainTest.design.activeRoom!==LOBBY_VISIT_ROOM||!nearLobbyVisitBoard(player)||!target.players.includes(player))return false;
 leavingGame=true;const wasPaused=paused;paused=true;keys.clear();mouse.down=false;
 const device=player.device,profileId=player.profileId;
 try{
  await flushProgress({leaveRailwayPreview:true});
  if(game!==target)return false;
  archiveFreeRoamCheckpoint(target);
  if(!await saveAndReturnToLobby(target))return false;
  if(screen!=='lobby')return false;
  const next=game.players.find(p=>p.device===device&&p.profileId===profileId)||game.players.find(p=>p.device===device);
  game.wildsChoice='final';playableLobby?.state.invalidate(game.players);playableLobby?.openBoardReadyMenu(next);
  refreshFreeRoamArchives();return true;
 }catch(error){if(game===target){paused=wasPaused;keys.clear();mouse.down=false;target.message?.('Could not save free roam. Your current game is still active. '+error.message);}return false;}
 finally{leavingGame=false;}
}
const changeExplorerButton=document.createElement('button');
changeExplorerButton.type='button';changeExplorerButton.id='pause-change-explorer';changeExplorerButton.className='small-button full';changeExplorerButton.textContent='Change explorer';changeExplorerButton.hidden=true;
$('quit-button').before(changeExplorerButton);
const explorerChange=createExplorerChangeConfirmation({
  canRequest:(target,player)=>game===target&&!leavingGame&&canChangeActiveExplorer(game,player,{screen,role:rooms.role}),
  hold:context=>{context.wasPaused=paused;paused=true;keys.clear();mouse.down=false;},
  release:context=>{if(game===context.game){paused=context.wasPaused;keys.clear();mouse.down=false;if(context.wasPaused&&($('settings-dialog').open||$('pause-dialog').open))focusDialogControl(pauseMenuHost(),changeExplorerButton);}},
  saveAndReturn:async target=>{
    if(leavingGame||game!==target)return false;
    leavingGame=true;
    try{return await saveAndReturnToLobby(target);}
    finally{leavingGame=false;}
  },
  afterReturn:context=>{
    if(screen!=='lobby')return;
    const next=game.players.find(p=>p.device===context.device&&p.profileId===context.profileId)||game.players.find(p=>p.device===context.device);
    if(next)playableLobby?.openCharacterStation(next);
  }
});
function requestActiveExplorerChange(player){
  const top=blockingArcadeDialog();
  if(top&&top!==$('settings-dialog')&&top!==$('pause-dialog'))return false;
  return explorerChange.request(game,player);
}
changeExplorerButton.onclick=()=>{
  const owner=game.players.find(p=>String(p.id)===changeExplorerButton.dataset.playerId);
  requestActiveExplorerChange(owner);
};
$("quit-button").onclick = async () => {
  if(leavingGame||rooms.role==='client')return;
  leavingGame=true;
  const button=$('quit-button');button.disabled=true;
  const target=game;
  try {
    await saveAndReturnToLobby(target);
  } catch(error) {
    const node=$('progress-save-status');node.textContent='Could not save: '+error.message+'. Choose Save and return to lobby to retry, or return to play.';node.dataset.failed='true';
    button.disabled=false;
    focusDialogControl(pauseMenuHost(),button);
  } finally {leavingGame=false;button.disabled=false;}
};
const savePanel=document.createElement('div');savePanel.className='progress-save-panel';
const saveStatus=document.createElement('p');saveStatus.id='progress-save-status';saveStatus.setAttribute('role','status');saveStatus.setAttribute('aria-live','polite');
const campBackups=document.createElement('button');
campBackups.id='camp-backups';campBackups.textContent='Save backups';
campBackups.onclick=()=>fieldKit.openBackups($('settings-dialog').dataset.ownerDevice);
savePanel.append(saveStatus,campBackups);document.querySelector('.pause-actions').prepend(savePanel);
const recoveryButton=document.createElement('button');recoveryButton.id='recover-ground';recoveryButton.type='button';recoveryButton.textContent='Help · Nearby clear ground';
document.querySelector('.pause-actions').append(recoveryButton);
const recoveryDialog=document.createElement('dialog');recoveryDialog.id='recovery-dialog';recoveryDialog.setAttribute('aria-labelledby','recovery-title');
recoveryDialog.innerHTML='<h2 id="recovery-title">Move to safe ground</h2><p data-recovery-copy></p><p>Health, inventory and world progress stay unchanged. The recorded position option may return you farther back.</p><div class="recovery-actions"><button data-recovery-near>Move to nearby clear ground</button><button data-recovery-entrance>Return to recorded safe position</button><button data-recovery-cancel>Cancel</button></div><p data-recovery-result role="status" aria-live="polite"></p>';
document.body.append(recoveryDialog);
let recoveryOwner=null;
recoveryButton.onclick=()=>{
  const device=$('pause-dialog').dataset.ownerDevice;
  recoveryOwner=game.players.find(p=>p.device===device)||game.players.find(p=>String(p.id)===$('pause-dialog').dataset.debugOwnerId)||game.players[0];
  const reason=recoveryReason(game,recoveryOwner);
  recoveryDialog.querySelector('[data-recovery-copy]').textContent=(recoveryOwner?.name||'Explorer')+' · '+(reason||'Move to the nearest clear ground or return to your first safe spot in this area.');
  recoveryDialog.querySelector('[data-recovery-result]').textContent='';
  for(const button of recoveryDialog.querySelectorAll('[data-recovery-near],[data-recovery-entrance]'))button.disabled=!!reason;
  if(device)recoveryDialog.dataset.ownerDevice=device;else delete recoveryDialog.dataset.ownerDevice;
  recoveryDialog.showModal();recoveryDialog.querySelector('[data-recovery-cancel]').focus();
};
for(const [selector,entrance]of [['near',false],['entrance',true]])recoveryDialog.querySelector('[data-recovery-'+selector+']').onclick=()=>{
  const result=recoverToSafety(game,recoveryOwner,{entrance});
  recoveryDialog.querySelector('[data-recovery-result]').textContent=result.message;
  if(result.ok){keys.clear();mouse.down=false;mouse.dash=false;resetPlayClock();}
};
recoveryDialog.querySelector('[data-recovery-cancel]').onclick=()=>recoveryDialog.close();
$("reassign-button").onclick = () => {
  const p = disconnected()[0];
  if (p && !game.players.some((q) => q.device === "keyboard")){
    p.device = "keyboard";
    if(p.ui)p.ui.ownerDevice='keyboard';
  }
  pause("Keyboard assigned. Press Back to the Jungle to continue.");
};
const settingsTabs = [...$('settings-dialog').querySelectorAll('[data-settings-tab]')];
const visibleSettingsTabs=()=>settingsTabs.filter(tab=>!tab.hidden);
let settingsTab = 'interface';
const campActions=$('camp-session-actions'), playerActions=$('camp-players');
const exits=document.querySelector('.pause-actions');
playerActions.append($('reassign-button'),$('pause-drop-out'));
campActions.prepend($('resume-button'),$('pause-text'),$('pause-difficulty'),$('pause-pvp'));
playerActions.after($('pause-last-encounter'),recoveryButton);
const exitHelp=document.createElement('small');
exitHelp.id='restart-help';
exitHelp.textContent='New expedition ends this run and returns you to party setup.';
$('restart-button').after(exitHelp);
campActions.append(exits);
$('settings-dialog').querySelector('.settings-heading').append($('pause-dev'));
$('pause-dev').textContent='Dev';
$('pause-dev').title='Developer console';
const campHints={
 'resume-button':'Continue with your current party.',
 'music-volume':'Adjust the soundtrack volume.',
 'master-volume':'Adjust every audio channel together.',
 'sfx-volume':'Adjust the volume of game effects.',
 'ui-volume':'Adjust menu and interface sounds.',
 'ambience-volume':'Adjust background sounds in the world.',
 'audio-night':'Reduce the loudest sounds.',
 'audio-test':'Play a sample at the current levels.',
 'invert-aim-x':'Reverse horizontal aiming.',
 'invert-aim-y':'Reverse vertical aiming.',
 'pause-difficulty':'Change the challenge for the whole party.',
 'pause-pvp':'Allow players to damage each other.',
 'restart-button':'Leave this run and return to party setup.',
 'quit-button':'Save this checkpoint and return together.',
 'pause-change-explorer':'Save the current game and return to character selection. You will be asked before ending the expedition.',
 'ui-scale':'Resize menus and on-screen prompts.',
 'board-size':'Choose how much of the board to show.',
 'board-zoom-test':'Experimental: move the existing board into the center on a roll, then return it. Dice and event timing are unchanged.',
 'multiplayer-view-mode':'Dynamic split, fixed left/right or top/bottom for two players, or a shared screen that keeps the party together.',
 'event-duration':'Set how long messages stay on screen.',
 'board-marker-toggle':'Point toward the board while exploring.',
 'radar-minimap-toggle':'Saved for the selected character. Show nearby enemies, friends, doors and portals on a north-up circular radar when the full map is hidden.',
 'radar-minimap-character':'Choose the character whose radar preference to change. A shared radar follows its camera character.',
 'controller-prompts':'Choose which button symbols to show.',
 'fullscreen-button':'Switch between windowed and full screen.',
 'cel-shading-toggle':'Angular cutout shapes, flat painted tones and sharper silhouettes.',
 'crt-filter-toggle':'Choose the original retro filter or a mathematical monitor/TV phosphor profile. Off skips the display mask.',
 'cinematic-depth-blur-toggle':'Strong miniature tilt-shift with defocused real lights. Explorers and controls remain sharp; adaptive effects may pause it.',
 'graphics-camera-zoom':'Eight world zoom levels plus experimental first person. The near-eye 2.5D view is solo outdoor only; other contexts use Near automatically. Under frame pressure the experimental perspective safely degrades to near-eye.',
 'dynamic-shadows-toggle':'Use real-time shadows in the world.',
 'pixel-lighting-tier':'Choose cached material depth and local effects; Classic preserves original appearance.',
 'ambient-occlusion-toggle':'Add subtle contact depth around grounded objects and walls.',
 'ambient-occlusion-strength':'Adjust contact depth without changing the sun shadows.',
 'ao-lighting-view-toggle':'Experimental clay-style view of the world with neutral materials and existing illumination.',
 'adaptive-effects-toggle':'Temporarily simplify shadows and particles below 30 FPS.',
 'adaptive-world-backing-toggle':'Experimental: after persistent low frame rate, draw only the outdoor world at a lower integer pixel density. Screen-space HUD, camera and controls remain native.',
 'sound-toggle':'Turn music and all sound effects on or off.',
 'controller-layout':'Choose a preset or your own bindings.',
 'stick-response':'Adjust how quickly the stick responds.',
 'aim-deadzone':'Ignore small stick movements near center.',
 'controller-vibration':'Allow rumble on supported controllers.',
 'camp-backups':'Export or restore characters and shared stash.',
 'pause-dev':'Open the developer console.'
};
function updateCampHelp(target){
 if(!target || target.closest('.game-debug-console'))return;
 const hint=campHints[target.id];
 const copy=hint||document.querySelector('.pause-control-help').textContent;
 if($('camp-help').textContent!==copy)$('camp-help').textContent=copy;
}
$('settings-dialog').addEventListener('focusin',event=>updateCampHelp(event.target));
function focusDialogControl(dialog,control){
 focusMenuControl(dialog,control);
 if(dialog.id==='settings-dialog')updateCampHelp(control);
}
function focusSettingsPanel(){
  const panel=document.querySelector(`[data-settings-panel="${settingsTab}"]`);
  const control=[...panel.querySelectorAll('button,select,input,summary')].find(el=>{
    if(el.disabled||el.dataset.campArrow||!el.getClientRects().length)return false;
    for(let node=el.parentElement;node&&node!==panel;node=node.parentElement)if(node.tagName==='DETAILS'&&!node.open&&!(el.tagName==='SUMMARY'&&el.parentElement===node))return false;
    return true;
  });if(control)focusDialogControl($('settings-dialog'),control);
}
function selectSettingsTab(name, focus = false) {
  musicPicker.close();
  document.querySelector('.settings-panels').scrollTop=0;
  settingsTab = visibleSettingsTabs().some(tab=>tab.dataset.settingsTab===name) ? name : 'interface';
  settingsTabs.forEach(button => {
    const selected = button.dataset.settingsTab === settingsTab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  document.querySelectorAll('[data-settings-panel]').forEach(panel => {
    const selected = panel.dataset.settingsPanel === settingsTab;
    panel.hidden = !selected;
    panel.setAttribute('aria-hidden', String(!selected));
  });
  if(focus)focusSettingsPanel();
}
settingsTabs.forEach(button => {
  button.onclick = () => selectSettingsTab(button.dataset.settingsTab, true);
});
function updateCampBumperHints(family) {
  const hint=$('settings-tab-hint'), names=controllerButtonNames(family);
  hint.querySelector('[data-previous-tab]').textContent=names[4];
  hint.querySelector('[data-next-tab]').textContent=names[5];
}
let controllerDialogDevice = null;
function openSettings(device = controllerDialogDevice || 'keyboard', fromPause = false) {
  const dialog = $("settings-dialog");
  if (dialog.open&&!fromPause) return;
  if (screen === "play"&&!paused){pause(undefined,device);return;}
  const owner=game.players.find(p=>p.device===device)||game.current;
  dialog.classList.toggle('twilight-reality-dialog',screen==='play'&&inTwilightReality(game,owner));
  $('camp-tab-camp').hidden=!fromPause;
  $('pause-dev').hidden=!fromPause;
  $('camp-extras').hidden=fromPause;
  if(fromPause){
    dialog.dataset.pauseMenu='true';
    playerActions.hidden=$('pause-drop-out').hidden && $('reassign-button').classList.contains('hidden');
    playerActions.open=disconnected().length>0;
  }else delete dialog.dataset.pauseMenu;
  $('close-settings').textContent=fromPause?'✓  BACK':'✓  DONE';
  dialog.dataset.ownerDevice = device;
  refreshRadarCharacterSettings(owner);
  refreshMultiplayerViewMode();
  const pad = Array.from(getGamepads() || []).find(pad => pad && device === 'pad:' + pad.index);
  dialog.dataset.controllerFamily = pad ? controllerFamily(pad) : 'keyboard';
  updateCampBumperHints(dialog.dataset.controllerFamily);
  if(!dialog.open)dialog.showModal();
  selectSettingsTab(fromPause?'camp':'interface');
  renderPlayerMappings($("player-mappings"), game, mapping);
  focusSettingsPanel();
}
function closeSettings() {
  const dialog=$('settings-dialog');
  musicPicker.close();
  if(dialog.dataset.pauseMenu&&paused){
    if(disconnected().length){
      resume();
      selectSettingsTab('camp');
      playerActions.open=true;
      focusDialogControl(dialog,$('reassign-button'));
    }else resume();
    return;
  }
  dialog.close();
  delete dialog.dataset.pauseMenu;
  delete dialog.dataset.ownerDevice;
  delete dialog.dataset.controllerFamily;
}
$("settings-button").onclick = () => openSettings();
$("close-settings").onclick = closeSettings;
for (const type of ['keydown', 'cancel']) $("settings-dialog").addEventListener(type, event => {
  if ($("settings-dialog").dataset.ownerDevice?.startsWith('pad:')) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
$("settings-dialog").addEventListener('cancel',event=>{
  event.preventDefault();
  const debug=$('settings-dialog').querySelector('.game-debug-console');
  if(debug)gameDebug.close();
  else if(musicPicker.picker.open){musicPicker.close();musicPicker.picker.querySelector("summary").focus();}
  else closeSettings();
});
$("settings-dialog").addEventListener('close', () => {
  if (!$("settings-dialog").open) {
    delete $("settings-dialog").dataset.ownerDevice;
    delete $("settings-dialog").dataset.controllerFamily;
  }
});
$("ui-scale").value = localStorage.getItem("wildbound-ui-scale") || "1";
$("ui-scale").onchange = e => { localStorage.setItem("wildbound-ui-scale", e.target.value); document.documentElement.style.setProperty("--ui-scale", e.target.value); };
$("board-size").value = localStorage.getItem("wildbound-board-size") || "compact";
$("board-size").onchange = e => { localStorage.setItem("wildbound-board-size", e.target.value); document.body.dataset.boardSize = e.target.value; };
// Explicit QA preference, default off and stored separately from board size.
const boardZoomLabel=document.createElement('label'),boardZoomToggle=document.createElement('input');
boardZoomLabel.className='check-row';boardZoomToggle.id='board-zoom-test';boardZoomToggle.type='checkbox';boardZoomToggle.checked=!!boardPanelZoom;
boardZoomLabel.append(boardZoomToggle,document.createTextNode(' Zoom board on roll (QA)'));$('board-size').after(boardZoomLabel);
boardZoomToggle.onchange=()=>{
  if(boardZoomToggle.checked){boardPanelZoom??=new BoardPanelZoom($('board-panel'),$('board-closeup'));}
  else{boardPanelZoom?.reset();boardPanelZoom=null;}
  try{localStorage.setItem(BOARD_ZOOM_PREF,boardZoomToggle.checked?'on':'off');}catch{}
};
const multiplayerViewSelect=$('multiplayer-view-mode');
const multiplayerViewDescriptions={dynamic:'Dynamic: split and merge as players move apart and come together.',vertical:'Two players: Player 1 left, Player 2 right. Always split.',horizontal:'Two players: Player 1 top, Player 2 bottom. Always split.',together:'Stay together on one screen. Movement stops at the edge; party travel requires everyone to agree.'};
function refreshMultiplayerViewMode(){const mode=multiplayerViewMode();multiplayerViewSelect.value=mode;$('multiplayer-view-help').textContent=multiplayerViewDescriptions[mode];}
multiplayerViewSelect.onchange=()=>{const next=multiplayerViewSelect.value;if(next==='together'&&game.players.length>1){const scene=p=>[p.room||'',p.wildLandsRoom||'',!!p.twilightReality,!!p.mapleWest,!!p.trainRide,p.pirateRide?.level||'',!!p.whaleCabin,!!p.northernAquarium,!!p.northernTunnel].join('|');if(new Set(game.players.filter(p=>p.hp>0).map(scene)).size>1){refreshMultiplayerViewMode();$('multiplayer-view-help').textContent='Reunite your party in the same area before switching to Shared screen only.';return;}}setMultiplayerViewMode(next);refreshMultiplayerViewMode();};
refreshMultiplayerViewMode();
const radarCharacterSelect=$('radar-minimap-character'),radarToggle=$('radar-minimap-toggle');
function refreshRadarCharacterSettings(owner){
 const active=game.players.map(p=>profiles.data.heroes.find(h=>h.id===p.profileId)).filter(Boolean);
 const choices=active.length?[...new Set(active)]:profiles.data.heroes;
 radarCharacterSelect.replaceChildren(...choices.map(hero=>new Option(hero.name,hero.id)));
 if(choices.some(hero=>hero.id===owner?.profileId))radarCharacterSelect.value=owner.profileId;
 if(!choices.length)radarCharacterSelect.add(new Option('Select a character first',''));
 radarCharacterSelect.disabled=choices.length<2;
 refreshRadarToggle();
}
function refreshRadarToggle(){
 const hero=profiles.data.heroes.find(h=>h.id===radarCharacterSelect.value);
 radarToggle.disabled=!hero;
 radarToggle.checked=radarMinimapEnabled(hero);
}
radarCharacterSelect.onchange=refreshRadarToggle;
radarToggle.onchange=async e=>{
 const hero=profiles.data.heroes.find(h=>h.id===radarCharacterSelect.value);
 if(!hero){refreshRadarToggle();return;}
 const prior=hero.radarMinimapEnabled;
 setRadarMinimapEnabled(hero,e.target.checked);
 for(const p of game.players)if(p.profileId===hero.id)setRadarMinimapEnabled(p,e.target.checked);
 await profiles.save();
 if(profiles.error&&hero.radarMinimapEnabled===e.target.checked){
   if(prior===undefined)delete hero.radarMinimapEnabled;else hero.radarMinimapEnabled=prior;
   for(const p of game.players)if(p.profileId===hero.id)p.radarMinimapEnabled=radarMinimapEnabled(hero);
   refreshRadarToggle();
 }
};
$("board-marker-toggle").checked = boardMarkerEnabled;
$("board-marker-toggle").onchange = e => setBoardMarkerEnabled(e.target.checked);
$("event-duration").value = localStorage.getItem("wildbound-event-duration") || "5";
$("event-duration").onchange = e => { localStorage.setItem("wildbound-event-duration", e.target.value); game.eventDuration = Number(e.target.value); };
$("cel-shading-toggle").checked = celShadingEnabled();
$("cel-shading-toggle").onchange = e => setCelShading(e.target.checked);
bindCrtFilter($("crt-filter-toggle"),$("crt-screen-effect"));
bindCinematicDepthBlur($("cinematic-depth-blur-toggle"));
bindGraphicsCameraZoom($("graphics-camera-zoom"));
bindAdaptiveBacking($("adaptive-world-backing-toggle"));
const initialGrid=worldGridSettings();
$('world-grid-toggle').checked=initialGrid.enabled;$('world-grid-style').value=initialGrid.style;$('world-grid-opacity').value=initialGrid.opacity;
$('world-grid-toggle').onchange=e=>setWorldGridSettings({enabled:e.target.checked});
$('world-grid-style').onchange=e=>setWorldGridSettings({style:e.target.value});
$('world-grid-opacity').addEventListener('input',e=>setWorldGridSettings({opacity:Number(e.target.value)}));
$('pixel-lighting-tier').value=pixelLightTier();
$('pixel-lighting-tier').onchange=e=>setPixelLightTier(e.target.value);
$("dynamic-shadows-toggle").checked=dynamicShadowsEnabled();
const ao=ambientOcclusionSettings();
$('ambient-occlusion-toggle').checked=ao.enabled;
$('ambient-occlusion-strength').value=String(ao.strength);
$('ambient-occlusion-toggle').onchange=e=>setAmbientOcclusionSettings({enabled:e.target.checked});
$('ambient-occlusion-strength').addEventListener('input',e=>setAmbientOcclusionSettings({strength:Number(e.target.value)}));
$('ao-lighting-view-toggle').checked=diagnosticLightingViewEnabled();
$('ao-lighting-view-toggle').onchange=e=>setDiagnosticLightingView(e.target.checked);

$("adaptive-effects-toggle").checked=adaptiveEffectsEnabled();
$("adaptive-effects-toggle").onchange=e=>setAdaptiveEffects(e.target.checked);
$("dynamic-shadows-toggle").onchange=e=>{const enabled=setDynamicShadowsEnabled(e.target.checked);renderer?.setDynamicShadows(enabled);};
$("sound-toggle").checked = soundEnabled;
$("sound-toggle").onchange = (e) => {
  soundEnabled = e.target.checked; audio.enabled=soundEnabled; audio.apply();
  localStorage.setItem("wildbound-sound", soundEnabled ? "on" : "off");
  if (soundEnabled) startMusic();
  else music.pause();
};
$("music-volume").value = String(musicVolume);
$('music-track').append(new Option('Adaptive soundtrack for each level','adaptive'),new Option('Random expedition soundtrack','random'), ...MUSIC_TRACKS.map(t=>new Option(t.name,t.id)));
$('music-track').value=localStorage.getItem('wildbound-level-music') || 'adaptive';
$('music-track').onchange=e=>{localStorage.setItem('wildbound-level-music',e.target.value);levelMusicKey=null;routeMusic();};
const musicPicker=mountMusicPicker($('music-track'),MUSIC_TRACKS,{preview:previewMusic,stop:stopMusicPreview});
$('settings-dialog').addEventListener('close',()=>musicPicker.close());
$('settings-dialog').addEventListener('cancel',e=>{if(musicPicker.picker.open){e.preventDefault();musicPicker.close();musicPicker.picker.querySelector('summary').focus();}});
window.addEventListener('blur',()=>musicPicker.close());
$('music-status').textContent='Menu: Curious Groove';
$('music-volume').oninput=e=>{musicVolume=Number(e.target.value);localStorage.setItem('wildbound-music-volume',String(musicVolume));if(musicVolume>0)startMusic();};
for(const key of ['master','sfx','ui','ambience']){const label=document.createElement('label');label.className='field-label';label.textContent=(key==='ambience'?'AMBIENT LEVEL ':key.toUpperCase()+' ')+'VOLUME';const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.id=key+'-volume';input.value=audio.settings[key];input.setAttribute('aria-label',label.textContent);input.oninput=()=>audio.set(key,input.value);label.append(input);$(key==='master'?'master-mixer':'audio-mixer').append(label);}
$('audio-night').checked=audio.settings.night;$('audio-night').onchange=e=>audio.set('night',e.target.checked);
let soundTestReset;
$('audio-test').onclick=()=>{
 startMusic();audio.play('loot');
 const button=$('audio-test');
 button.textContent=soundEnabled&&audio.settings.master>0&&audio.settings.sfx>0?'✓ TEST PLAYED':'✓ TEST MUTED';
 clearTimeout(soundTestReset);
 soundTestReset=setTimeout(()=>{button.textContent='TEST SOUND';},1600);
};
$("fullscreen-button").onclick = async () => {
  let enabled;
  if (window.desktop) enabled=await window.desktop.fullscreen();
  else if (document.fullscreenElement){await document.exitFullscreen();enabled=false;}
  else if(document.fullscreenEnabled){await document.documentElement.requestFullscreen();enabled=true;}
  $('fullscreen-button').setAttribute('aria-checked',String(!!enabled));
};
if (!window.desktop && !document.fullscreenEnabled) {
  $('fullscreen-button').hidden = true;
  $('pause-fullscreen').hidden = true;
}
for (const [action, value] of Object.entries(mapping)) {
  const label = document.createElement("label");
  label.textContent = action==='controlCycle'?'Control creature':action[0].toUpperCase() + action.slice(1);
  const input = document.createElement("select");
  input.dataset.mapping = action;
  for(let n=0;n<32;n++) {if(n===13&&action!=='map'||action==='map'&&n!==13)continue;input.append(new Option(`${PAD_NAMES[n] || 'Button'} · ${n}`, n));}
  input.value = value;
  if(action==='map')input.disabled=true;
  input.onchange = () => {
    const old = mapping[action], next = Number(input.value);
    const other = Object.keys(mapping).find(k=>k!==action && mapping[k]===next);
    if(other) { mapping[other]=old; document.querySelector(`[data-mapping="${other}"]`).value=old; }
    mapping[action] = Math.max(
      0,
      Math.min(31, Math.floor(Number(input.value) || 0)),
    );
    localStorage.setItem("wildbound-mapping", serializeMapping(mapping));
    renderPlayerMappings($("player-mappings"), game, mapping);
  };
  label.append(input);
  $("mapping-fields").append(label);
}
const campSettings=mountCampSettings($('settings-dialog'),{mapping,defaults:DEFAULT_MAPPING,
  onMapping:()=>{localStorage.setItem('wildbound-mapping',serializeMapping(mapping));for(const input of document.querySelectorAll('[data-mapping]'))input.value=mapping[input.dataset.mapping];renderPlayerMappings($('player-mappings'),game,mapping);},
  promptsChanged:()=>renderPlayerMappings($('player-mappings'),game,mapping)});
mountWebFeedback(() => screen);
mountFeedback(()=>screen);
mountWebUpdate({ panel: $("web-update"), save: () => flushProgress() });
const touchControls = mountTouchControls({
  option: $('touch-input-option'),
  join: () => joinLobbyDevice('keyboard'),
  pause: () => pause(undefined, 'keyboard'),
  settings: () => { openSettings('keyboard'); selectSettingsTab('controls'); focusSettingsPanel(); },
});
const webLandscape=window.desktop?null:matchMedia('(orientation: landscape)');
if(webLandscape){
  const map=$('web-map-dialog'),rotate=$('web-rotate');
  document.body.classList.toggle('portrait-web-game',!webLandscape.matches);
  $('web-map-button').hidden=true;
  const syncOrientation=()=>{
    rotate.hidden=true;
    document.body.classList.toggle('portrait-web-game',!webLandscape.matches);
    document.body.classList.remove('web-landscape-blocked');
    if(webLandscape.matches&&map.open)map.close();
    keys.clear();
    touchControls?.reset();
  };
  webLandscape.addEventListener('change',syncOrientation);
  syncOrientation();
}
// Capture the visitor's keys before the dialog routes arrows and E to the board.
window.addEventListener('keydown',e=>{
  if (warming) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(screen!=='play'||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyE'].includes(e.code))return;
  if(!chessTablePartner(game,blockingArcadeDialog(),'keyboard'))return;
  e.preventDefault();e.stopPropagation();keys.add(e.code);
},true);
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(screen!=='play'||blockingArcadeDialog())return;
  const owner=arcadeDeviceDialog(game,'keyboard');
  if(owner){
    if(type==='keydown'){arcadeKeyboardRelease.add(e.code);keys.delete(e.code);}else{arcadeKeyboardRelease.delete(e.code);keys.delete(e.code);}
    if(!owner.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();owner.dispatchEvent(new KeyboardEvent(type,{key:e.key,code:e.code,repeat:e.repeat,bubbles:true,cancelable:true,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey}));}
    return;
  }
  if(e.target.closest?.('[data-arcade-managed]')&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF','KeyJ','KeyI','Space'].includes(e.code)){e.preventDefault();e.stopPropagation();if(type==='keydown')keys.add(e.code);else keys.delete(e.code);}
},true);
window.addEventListener("keydown", (e) => {
  if(screen==='play'&&arcadeDeviceDialog(game,'keyboard')&&!blockingArcadeDialog())return;
  const modal = blockingArcadeDialog();
  if(modal?.id==='felix-arcade-cabinet'){
    const arcadeVisitor=felixArcadePartnerCanMove(game,modal,'keyboard');
    const direction=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code);
    if(!arcadeVisitor||!direction){arcadeKeyboardRelease.add(e.code);keys.delete(e.code);}
  }else if(arcadeKeyboardRelease.has(e.code)){
    // A held cabinet button cannot become a hotkey or movement on exit.
    e.preventDefault();return;
  }
  if(screen==='play'&&!paused&&!modal&&arcadeSkeeBallOwnsPlayer(game,game.players.find(p=>p.device==='keyboard'))&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF','KeyJ','KeyI','Space','Escape','Enter'].includes(e.code)){keys.add(e.code);e.preventDefault();e.stopPropagation();return;}
  if(screen==='play'&&!paused&&!modal&&game.trainTest?.boardInvitation&&['Enter','Escape'].includes(e.code)){keys.add(e.code);e.preventDefault();return;}
  if(screen==='play'&&!paused&&!modal&&!liveEditor.active&&e.code===KEYBOARD_ACTION_CODES.map&&!e.repeat){const hero=game.players.find(p=>rooms.role==='client'?p.id===rooms.playerId:p.device==='keyboard');if(hero&&!hero.ui){toggleMapHud(renderer,game,hero.id);e.preventDefault();return;}}
  if(minimapCheatUnlocked&&screen==='play'&&!paused&&!modal&&!liveEditor.active&&rooms.role!=='client'&&
     e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey&&(e.code==='KeyA'||keys.has('KeyA')||minimapTravelHeld)){
    minimapTravelHeld=true;keys.delete('KeyA');e.preventDefault();return;
  }
  if(screen==='lobby'&&!modal&&e.key==='Escape'&&!e.repeat){
    const hero=game.players.find(player=>player.device==='keyboard');
    const member=hero&&playableLobby?.state.members.get(hero.id);
    const owner=e.target.closest?.('[data-owner-device]')?.dataset.ownerDevice;
    const idle=member?.spawned&&!member.panel&&!hero.ui&&!hero.room&&!hero.ready&&
      playableLobby.state.countdown==null&&!playableLobby.boardReadyMenuOpen&&
      !playableLobby.tvWildbound&&!playableLobby.isPlayingTelevision('keyboard');
    if(lobbyLanding?.active||(idle&&(!owner||owner==='keyboard'))){
      e.preventDefault();pause();return;
    }
  }
  if(lobbyLanding?.handleKey(e))return;
  if(!modal&&liveEditor.keyboard(e)){e.preventDefault();return;}
  if(e.code==='KeyY' && pauseCheatActive()){
    e.preventDefault();
    if(!e.repeat)pressPauseCheat();
    return;
  }
  if(screen==='play'&&!blockingArcadeDialog()){
    const token={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyA:'a',KeyB:'b',Backspace:'select',Enter:'start'}[e.code];
    if(token&&!e.repeat)feedDebugCode(token);
  }
  if (
    screen === "play" &&
    !playableLobby?.isPlayingTelevision('keyboard') &&
    (e.code === "AltLeft" || e.code === "AltRight") &&
    !e.repeat &&
    !blockingArcadeDialog()
  ) {
    e.preventDefault();
    lootDetailsVisible = !lootDetailsVisible;
    if (renderer) renderer.showLootDetails = lootDetailsVisible;
    return;
  }
  if(modal){
    if(screen==='play'&&(observatoryPartnerCanMove(game,modal,'keyboard')||felixArcadePartnerCanMove(game,modal,'keyboard'))&&
      ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code)&&
      !e.target.matches?.('input,textarea,select,[contenteditable=true]')){
      e.preventDefault();e.stopPropagation();keys.add(e.code);
    }
    return;
  }
  const nativeControl=e.target.closest?.('button, a[href], summary, input, select, textarea, [contenteditable=true]');
  // Gameplay dialogue owns keyboard confirmation; native focused buttons must
  // not turn a held Enter or the movement/Space key into extra replies.
  if(['play','lobby'].includes(screen)&&game.players.some(p=>p.device==='keyboard'&&p.ui?.shop==='npc-dialogue')&&['Enter','Space'].includes(e.code)&&!nativeControl?.matches('input,select,textarea,[contenteditable=true]')){
    e.preventDefault();e.stopPropagation();if(e.code==='Enter')keys.add(e.code);else keys.delete(e.code);return;
  }
  if (e.key==='Tab' && (nativeControl||screen==='lobby')) return;
  if (nativeControl && ['Enter',' '].includes(e.key)) {
    const owner=nativeControl.closest('[data-owner-device]')?.dataset.ownerDevice;
    if(owner&&owner!=='keyboard')e.preventDefault();
    return;
  }
  if(screen==='lobby') {
    if(playableLobby?.key(e)) return;
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF','KeyJ','KeyZ','KeyX','Space','KeyC','KeyQ','KeyH','KeyT','KeyI','Tab','Digit2','KeyR'].includes(e.code)||(e.code==='Enter'&&game.players.some(p=>p.device==='keyboard'&&p.ui))) {
      e.preventDefault();keys.add(e.code);return;
    }
  }

  const editing = ["INPUT", "SELECT", "TEXTAREA"].includes(
    document.activeElement.tagName,
  );
  if (editing) return;
  if (
    screen === "play" &&
    ["Tab", "Enter"].includes(e.key) &&
    game.players.some((p) => p.device === "keyboard" && p.ui)
  )
    e.preventDefault();
  const hero = game.players.find((p) => p.device === "keyboard");
  if (
    screen === "play" &&
    e.code === "KeyG" &&
    !e.repeat
  ) {
    e.preventDefault();
    fieldKit.open(hero);
    return;
  }
  if (screen === "play" && hero?.ui && e.key === "Escape") {
    e.preventDefault();
    game.inventoryAction(hero,'close');
    return;
  }
  if (
    e.code === "KeyB" &&
    screen === "play" &&
    !blockingArcadeDialog() &&
    !e.repeat
  ) {
    boardPinned = !boardPinned;
    return;
  }
  if (
    e.key === "Escape" &&
    screen === "play" &&
    !blockingArcadeDialog()
  ) {
    e.preventDefault();
    if(!e.repeat)pause();
    return;
  }
  if (
    e.code === "Enter" &&
    rooms.role !== "client" &&
    (screen === "lobby" || (screen === "play" && !paused)) &&
    !e.repeat
  ) {
    const joined = game.addPlayer("keyboard");
    if (joined) {
      if (screen === "play") nameNewCharacter(joined);
      sound("heal");
      if (screen === "lobby") renderLobby();
    }
  }
  if (screen === "play") {
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
  }
}, true);
window.addEventListener("keydown",e=>{if(e.code==="Escape"&&pointClickEnabled){pointClickOrders.cancel(pointClickPlayer());drawPointClickOverlay();}},true);
const skillWheel=new SkillWheel();
const skillWorld=p=>screen==='play'&&!paused&&!warming&&!liveEditor.active&&rooms.role!=='client'&&!blockingArcadeDialog()&&!document.querySelector('dialog[open]')&&playerSkillContext(game,p);
const keyboardSkillPlayer=()=>game.players.find(p=>p.device==='keyboard');
window.addEventListener('keydown',e=>{if(e.code==='Escape')skillWheel.cancelAll();},true);
window.addEventListener('pointercancel',()=>skillWheel.cancel('mouse'));
window.addEventListener('pointermove',e=>{if(skillWheel.active.has('mouse')){mouse.x=e.clientX;mouse.y=e.clientY;}});
window.addEventListener("keyup", (e) => {
  arcadeKeyboardRelease.delete(e.code);
  if(e.code==='KeyA'||!e.ctrlKey||!e.shiftKey)minimapTravelHeld=false;
  keys.delete(e.code);
},true);
window.addEventListener("blur", () => {
  skillWheel.cancelAll();
  keys.clear();
  arcadeKeyboardRelease.clear();
  minimapTravelHeld=false;
  mouse.down = false;
  mouse.dash = false;
  mouse.active = false;
  mouse.shackInteract = false;
});
const pointClickOrders=new PointClickOrders();
const keyboardScheme=$('keyboard-control-scheme');
let pointClickEnabled=localStorage.getItem(POINT_CLICK_KEY)==='point-click';
if(keyboardScheme){keyboardScheme.value=pointClickEnabled?'point-click':'direct';keyboardScheme.addEventListener('change',()=>{pointClickEnabled=keyboardScheme.value==='point-click';localStorage.setItem(POINT_CLICK_KEY,pointClickEnabled?'point-click':'direct');pointClickOrders.cancel(game.players.find(p=>p.device==='keyboard'));mouse.down=false;mouse.dash=false;});}
const pointClickPlayer=()=>game.players.find(p=>p.device==='keyboard');
const pointClickOwns=(x,y)=>{const p=pointClickPlayer();if(!renderer?.viewport||!p)return false;if(!renderer.splitViews?.length)return true;const rect=renderer.canvas.getBoundingClientRect(),sx=(x-rect.left)/rect.width*renderer.viewport.w,sy=(y-rect.top)/rect.height*renderer.viewport.h;const view=renderer.splitViews.find(v=>v.poly?pointInCell(sx,sy,v.poly):sx>=v.x&&sx<=v.x+v.w&&sy>=v.y&&sy<=v.y+v.h);return !!view?.players.some(a=>a.id===p.id);};
const pointClickReference=()=>{const p=pointClickPlayer(),view=renderer?.splitViews?.find(v=>v.players.some(a=>a.id===p?.id));if(!view)return undefined;const r=renderer.canvas.getBoundingClientRect();return {x:r.left+(view.x+view.w/2)/renderer.viewport.w*r.width,y:r.top+(view.y+view.h/2)/renderer.viewport.h*r.height};};
const pointClickActive=()=>pointClickEnabled&&screen==='play'&&rooms.role!=='client'&&!paused&&!liveEditor.active&&!blockingArcadeDialog()&&!game.trainTest?.boardInvitation&&!!pointClickPlayer()&&!pointClickPlayer().ui;
const pointMark=document.createElement('div'),pointMarquee=document.createElement('div'),pointSelections=[document.createElement('div'),document.createElement('div')];
for(const node of [pointMark,pointMarquee,...pointSelections]){Object.assign(node.style,{position:'fixed',pointerEvents:'none',zIndex:8,display:'none',boxSizing:'border-box'});document.body.append(node);}
Object.assign(pointMark.style,{width:'26px',height:'26px',border:'2px solid #f5de9b',borderRadius:'50%',transform:'translate(-50%, -50%)',boxShadow:'0 0 0 1px #24170a'});
for(const n of pointSelections)Object.assign(n.style,{width:'28px',height:'14px',border:'1px solid #a6d884',borderRadius:'50%',transform:'translate(-50%,-50%)'});
Object.assign(pointMarquee.style,{border:'1px solid #e6d99c',background:'#e5d99c20'});
function drawPointClickOverlay(){
 const p=pointClickPlayer(),command=pointClickOrders.command,drag=pointClickOrders.drag;
 if(!pointClickActive()){pointMark.style.display=pointMarquee.style.display='none';for(const n of pointSelections)n.style.display='none';return;}
 const selected=[p,p.hunterPet].filter(a=>a&&pointClickOrders.selected.has(a.id));pointSelections.forEach((n,i)=>{const a=selected[i];if(!a){n.style.display='none';return;}const q=renderer.worldToClient(a,pointClickReference());if(!q){n.style.display='none';return;}Object.assign(n.style,{display:'block',left:q.x+'px',top:q.y+'px'});});
 const target=command?.kind==='attack'?command.enemy:command?.goal;
 if(target){const c=renderer.worldToClient(target,pointClickReference());if(c)Object.assign(pointMark.style,{display:'block',left:c.x+'px',top:c.y+'px',borderColor:command.kind==='attack'?'#ef725f':'#e8dc9e'});}else pointMark.style.display='none';
 if(drag&&Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>=6)Object.assign(pointMarquee.style,{display:'block',left:Math.min(drag.x,drag.startX)+'px',top:Math.min(drag.y,drag.startY)+'px',width:Math.abs(drag.x-drag.startX)+'px',height:Math.abs(drag.y-drag.startY)+'px'});else pointMarquee.style.display='none';
}
$("game-canvas").addEventListener("pointermove", (e) => {
  if (e.pointerType === 'touch' && touchControls?.enabled()) return;
  if(liveEditor.active)return;
  if(pointClickOrders.drag){pointClickOrders.drag.x=e.clientX;pointClickOrders.drag.y=e.clientY;drawPointClickOverlay();}
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.active = true;
});
$("game-canvas").addEventListener("pointerdown", (e) => {
  if(screen==="play"&&!paused&&!liveEditor.active&&game.trainTest?.boardInvitation){if(e.button===0)boardInvitationPointer(renderer,game,e.clientX,e.clientY);e.preventDefault();return;}
  if(e.button===2&&e.pointerType!=='touch'&&skillWorld(keyboardSkillPlayer())&&pointClickOwns(e.clientX,e.clientY)){
    const attackHeld=mouse.down;mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;mouse.dash=false;
    if(!attackHeld&&canUsePlayerSkill(game,keyboardSkillPlayer()))skillWheel.start('mouse',game,keyboardSkillPlayer(),{x:e.clientX,y:e.clientY});e.preventDefault();return;
  }
  if(pointClickEnabled&&screen==='play'&&rooms.role!=='client'&&!liveEditor.active&&e.pointerType!=='touch'&&!(minimapTravelHeld&&e.ctrlKey&&e.shiftKey)){
    if(!pointClickActive()||!pointClickOwns(e.clientX,e.clientY)){e.preventDefault();return;}
    if(e.button===2){pointClickOrders.cancel(pointClickPlayer());mouse.down=false;mouse.dash=false;drawPointClickOverlay();e.preventDefault();return;}
    if(e.button===0){pointClickOrders.drag={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY};mouse.down=false;mouse.dash=false;e.preventDefault();return;}
  }
  if(e.button===0&&screen==='play'&&!paused&&!liveEditor.active&&renderer?.viewport&&!blockingArcadeDialog()){
    const point=renderer.screenToWorld(e.clientX,e.clientY);
    const rect=renderer.canvas.getBoundingClientRect(),sx=(e.clientX-rect.left)/rect.width*renderer.viewport.w,sy=(e.clientY-rect.top)/rect.height*renderer.viewport.h;
    const view=renderer.splitViews?.find(v=>v.poly?pointInCell(sx,sy,v.poly):sx>=v.x&&sx<=v.x+v.w&&sy>=v.y&&sy<=v.y+v.h);
    const owners=view?new Set(view.players.map(p=>p.id)):null;
    const candidates=game.players.filter(p=>!p.ui&&(!owners||owners.has(p.id))).sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y));
    for(const p of candidates){const target=libraryTargetAtWorld(game,p,point.x,point.y);if(target&&openLibraryTarget(game,p,target)){e.preventDefault();mouse.down=false;return;}}
  }
  if (e.pointerType === 'touch' && touchControls?.enabled() && !liveEditor.active) return;
  if(liveEditor.pointerDown(e)){e.preventDefault();return;}
  if(e.button===0&&minimapTravelHeld&&e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey&&screen==='play'&&!paused&&!liveEditor.active&&
     rooms.role!=='client'&&!blockingArcadeDialog()){
    const target=minimapTravelPoint(renderer,e.clientX,e.clientY);
    if(target)travelFromDevMinimap(game,target);
    e.preventDefault();return;
  }
  if (e.button === 2) mouse.dash = true;
  if (e.button === 0) {
    if(screen==='play'&&!paused&&renderer?.viewport&&game?.trainTest?.design?.wildLands&&!blockingArcadeDialog()){
      const explorer=game.players.find(p=>rooms.role==='client'?p.id===rooms.playerId:p.device==='keyboard');
      if(shackTrapdoorClick(game,explorer,renderer.screenToWorld(e.clientX,e.clientY))){
        mouse.shackInteract=true;
        return;
      }
    }
    mouse.down = true;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }
});
$("game-canvas").addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("pointerup", (e) => {
  if(e.button===2&&skillWheel.active.has('mouse')){const s=skillWheel.active.get('mouse');skillWheel.update('mouse',(e.clientX-s.point.x)/55,(e.clientY-s.point.y)/55);skillWheel.end('mouse',{valid:skillWorld(s.p)&&s.g===game,tap:'cast',aim:renderer?.viewport?renderer.screenToWorld(e.clientX,e.clientY):null});e.preventDefault();}

  const d=pointClickOrders.drag,p=pointClickPlayer();
  if(d){pointClickOrders.drag=null;if(pointClickActive()&&pointClickOwns(e.clientX,e.clientY)&&e.button===0){
    if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>=6){
     pointClickOrders.cancel(p);pointClickOrders.select(game,p,a=>{const q=renderer.worldToClient(a,pointClickReference());return q&&q.x>=Math.min(d.startX,e.clientX)&&q.x<=Math.max(d.startX,e.clientX)&&q.y>=Math.min(d.startY,e.clientY)&&q.y<=Math.max(d.startY,e.clientY);});
    }else pointClickOrders.click(game,p,renderer.screenToWorld(e.clientX,e.clientY));
  }drawPointClickOverlay();}
  mouse.down = false;
  mouse.dash = false;
});
function handleControllerDisconnect(index) {
  if(getGamepads()?.[index])return;
  previousPads.delete(index);
  lobbyLanding?.releasePads.delete(index);
  modalControllerHeld.delete(index);
  chessExitHeld.delete(index);
  handleFelixArcadePadDisconnect(index);
  const player=game.players.find(p=>p.device==='pad:'+index);
  if (screen === "play" && player) {
    releasePocketController(game,player.id);
    pause(
      "Controller disconnected. Reconnect it and press a button to reclaim your explorer.",
    );
  }
}
// Browser Gamepad API exposure begins with an actual controller gesture. Its
// connection event can carry that first press even when the next animation
// frame sees a neutral pad. This applies to desktop Chrome as well as mobile.
// Electron must still use its multi-window controller claim path.
let pendingBrowserLandingGesture=null;
const browserLandingVisible=()=>!window.desktop&&document.visibilityState!=='hidden';
function acceptBrowserLandingGesture(pad){
  return browserLandingVisible()&&!!lobbyLanding?.active&&
    lobbyLanding.activate("pad:"+pad.index,pad);
}
window.addEventListener("gamepadconnected", ({gamepad})=>{
  if(!browserLandingVisible()||!landingPadActive(gamepad))return;
  if(acceptBrowserLandingGesture(gamepad))return;
  // Before the title is constructed, remember the button gesture, not a
  // mutable browser Gamepad object. Validate the connected pad at title entry.
  if(!ready)pendingBrowserLandingGesture={index:gamepad.index,id:gamepad.id};
});
function pollBrowserLandingWarmup(){
  if(!browserLandingVisible()){pendingBrowserLandingGesture=null;return;}
  if(!lobbyLanding?.active){if(ready)pendingBrowserLandingGesture=null;return;}
  if(!warming&&!pendingBrowserLandingGesture)return;
  const pads=Array.from(getGamepads()||[]).filter(Boolean);
  const remembered=pendingBrowserLandingGesture;
  pendingBrowserLandingGesture=null;
  const pad=pads.find(p=>remembered&&p.index===remembered.index&&p.id===remembered.id)||
    pads.find(landingPadActive);
  if(pad)acceptBrowserLandingGesture(pad);
}
window.addEventListener("gamepaddisconnected", e=>{if(pendingBrowserLandingGesture?.index===e.gamepad.index)pendingBrowserLandingGesture=null;handleControllerDisconnect(e.gamepad.index);});
window.addEventListener("wildbound-native-gamepad-disconnected", e=>handleControllerDisconnect(e.detail));
function lobbyController(pad, previous) { playableLobby?.controller(pad, previous); }
const previousDialogAxes = new Map();
const settingsDirectionRepeat = new Map();
const modalControllerHeld = new Set();
// Chess is a shared modal. Release only the buttons held when it closes,
// not the entire controller (sticks can be already moving or drifting).
const chessExitHeld = new Map();
function dialogController(pad, previous) {
  const dialog = blockingArcadeDialog();
  if (!dialog) return;
  const menuButtons=controllerMenuButtons(pad);
  if(dialog.id==='defeat-dialog'){defeatNavigation.step(pad,previous,menuButtons,controllerButtonNames(pad));return;}
  if(dialog.dataset.ownerDevice && dialog.dataset.ownerDevice!=='pad:'+pad.index&&!dialog.acceptsFelixArcadePad?.(pad.index)){
    if(!dialog.stepWildboundChessExit?.(pad,previous,menuButtons))dialog.stepWildboundChessJoin?.(pad,previous,menuButtons);
    return;
  }
  dialog.updateControllerFamily?.(controllerFamily(pad),menuButtons);
  if(dialog.id==='settings-dialog'){
    const family=controllerFamily(pad);
    if(dialog.dataset.controllerFamily!==family){dialog.dataset.controllerFamily=family;updateCampBumperHints(family);}
  }
  if(dialog.stepExplorerChangeController){dialog.stepExplorerChangeController(pad,previous,menuButtons);return;}
  if(dialog.stepObservatoryController){dialog.stepObservatoryController(pad,previous,menuButtons);return;}
  if(dialog.stepWildboundChessController){dialog.stepWildboundChessController(pad,previous,menuButtons);return;}
  if(dialog.stepPocketArcadeController){dialog.stepPocketArcadeController(pad,previous,menuButtons);return;}
  if(dialog.stepFelixArcadeController){dialog.stepFelixArcadeController(pad,previous,menuButtons);return;}
  if(dialog===pauseMenuHost()&&pad.buttons[mapping.pause]?.pressed&&!previous[mapping.pause]){
    if(campPauseOpen())closeSettings();else resume();
    return;
  }
  if(dialog.id==='victory-results'){
    if((pad.buttons[0]?.pressed&&!previous[0])||(pad.buttons[1]?.pressed&&!previous[1]))dialog.close();
    else if(pad.buttons[12]?.pressed&&!previous[12])scrollVictoryReport(dialog,-1);
    else if(pad.buttons[13]?.pressed&&!previous[13])scrollVictoryReport(dialog,1);
    return;
  }
  if(dialog.id==='character-name-dialog'&&((pad.buttons[4]?.pressed&&!previous[4])||(pad.buttons[5]?.pressed&&!previous[5]))){dialog.rotatePreview(pad.buttons[4]?.pressed?-1:1);return;}
  const controls = Array.from(
    (dialog.querySelector('.game-debug-console')||dialog).querySelectorAll(
      "button:not(:disabled), select:not(:disabled), input:not(:disabled), summary",
    ),
  ).filter((el) => {
    if (el.dataset.controllerSkip === "true" || el.matches('[data-debug-tab][aria-selected=false]')) return false;
    if(!el.getClientRects().length||el.dataset.campArrow)return false;
    for(let node=el.parentElement;node&&node!==dialog;node=node.parentElement)
      if(node.tagName==='DETAILS'&&!node.open && !(el.tagName==='SUMMARY'&&el.parentElement===node))return false;
    return true;
  });
  if (!controls.length) return;
  if (
    dialog.id === "field-kit-dialog" &&
    ((pad.buttons[4]?.pressed && !previous[4]) ||
      (pad.buttons[5]?.pressed && !previous[5]))
  ) {
    fieldKit.cycleTab(pad.buttons[5]?.pressed ? 1 : -1);
    return;
  }
  if (dialog.id === "settings-dialog" && !dialog.querySelector('.game-debug-console') &&
    ((pad.buttons[4]?.pressed && !previous[4]) ||
      (pad.buttons[5]?.pressed && !previous[5]))) {
    const settingsTabNames=visibleSettingsTabs().map(tab=>tab.dataset.settingsTab);
    const index = settingsTabNames.indexOf(settingsTab);
    const next = (index + (pad.buttons[5]?.pressed ? 1 : settingsTabNames.length - 1)) % settingsTabNames.length;
    selectSettingsTab(settingsTabNames[next], true);
    return;
  }
  const active = controls.indexOf(document.activeElement),
    axis = previousDialogAxes.get(pad.index) || [0, 0],
    x = Math.abs(pad.axes[0] || 0) > 0.65 ? Math.sign(pad.axes[0]) : 0,
    y = Math.abs(pad.axes[1] || 0) > 0.65 ? Math.sign(pad.axes[1]) : 0;
  let left =
      (!!pad.buttons[14]?.pressed && !previous[14]) || (x < 0 && axis[0] >= 0),
    right =
      (!!pad.buttons[15]?.pressed && !previous[15]) || (x > 0 && axis[0] <= 0),
    up =
      (!!pad.buttons[12]?.pressed && !previous[12]) || (y < 0 && axis[1] >= 0),
    down =
      (!!pad.buttons[13]?.pressed && !previous[13]) || (y > 0 && axis[1] <= 0),
    accept = !!pad.buttons[menuButtons.confirm]?.pressed && !previous[menuButtons.confirm],
    back = !!pad.buttons[menuButtons.back]?.pressed && !previous[menuButtons.back];
  previousDialogAxes.set(pad.index, [x, y]);
  if(dialog.id==='settings-dialog'){
    const dx=pad.buttons[14]?.pressed?-1:pad.buttons[15]?.pressed?1:x,dy=pad.buttons[12]?.pressed?-1:pad.buttons[13]?.pressed?1:y;
    const key=dy?'y'+dy:dx?'x'+dx:'',now=performance.now(),repeat=settingsDirectionRepeat.get(pad.index);
    if(!key)settingsDirectionRepeat.delete(pad.index);
    else if(!repeat||repeat.key!==key)settingsDirectionRepeat.set(pad.index,{key,next:now+330});
    else if(now>=repeat.next){left=dx<0&&!dy;right=dx>0&&!dy;up=dy<0;down=dy>0;repeat.next=now+120;}
  }
  const consoleMenu=dialog.querySelector('.game-debug-console');
  if(consoleMenu && !consoleMenu.querySelector('.journal-reader')){
    const tabs=[...consoleMenu.querySelectorAll('[data-debug-tab]')];
    const current=controls[active],tab=tabs.find(t=>t.getAttribute('aria-selected')==='true');
    const bump=(pad.buttons[5]?.pressed&&!previous[5]?1:0)-(pad.buttons[4]?.pressed&&!previous[4]?1:0);
    if(bump || (current===tab&&(left||right))){
      const next=tabs[(tabs.indexOf(tab)+(bump||(right?1:-1))+tabs.length)%tabs.length];
      next.click();focusDialogControl(dialog,next);return;
    }
    if(current===tab&&(down||accept)){
      focusDialogControl(dialog,controls.find(el=>el.closest('.debug-group'))||tab);return;
    }
    if(current?.type==='number'&&(left||right)){if(right)current.stepUp();else current.stepDown();return;}
    if(current?.type==='color'&&(left||right||accept)){
      const paints=['#aa3829','#da922e','#307850','#356490','#783d79','#423635','#f5e7c4'];
      const index=paints.indexOf(current.value);
      current.value=paints[(Math.max(0,index)+(left?-1:1)+paints.length)%paints.length];
      return;
    }
  }
  if(dialog.id==='settings-dialog'&&!consoleMenu){
    const current=controls[active],tabs=visibleSettingsTabs();
    if(current?.dataset.settingsTab){
      if(left||right){const next=tabs[(tabs.indexOf(current)+(right?1:tabs.length-1))%tabs.length];selectSettingsTab(next.dataset.settingsTab);focusDialogControl(dialog,next);return;}
      if(down||accept){selectSettingsTab(current.dataset.settingsTab,true);return;}
      if(up){focusDialogControl(dialog,$('pause-dev').hidden?$('close-settings'):$('pause-dev'));return;}
    }
    if(current===$('pause-dev')&&(up||down)){
      focusDialogControl(dialog,up?$('close-settings'):tabs.find(t=>t.dataset.settingsTab===settingsTab));return;
    }
    const first=controls.find(el=>el.closest('[data-settings-panel]'));
    if((up&&current===first)||(down&&current===$('close-settings'))){focusDialogControl(dialog,tabs.find(t=>t.dataset.settingsTab===settingsTab));return;}
  }
  if(dialog.id==='controller-keyboard') {navigateControllerKeyboard(dialog,{left,right,up,down,accept,back},pad,previous);return;}
  if(dialog.id==='character-gallery') {
    if(back){dialog.dispatchEvent(new Event('cancel',{cancelable:true}));return;}
    if(pad.buttons[2]?.pressed&&!previous[2]){dialog.deleteSelected();return;}
    const cards=[...dialog.querySelectorAll('.character-card:not(:disabled)')],index=cards.indexOf(document.activeElement);
    if(index>=0&&(left||right||up||down)){
      const cols=getComputedStyle(dialog.querySelector('.character-gallery-grid')).gridTemplateColumns.split(' ').length;
      const next=index+(left?-1:right?1:up?-cols:cols);
      if(next>=cards.length)dialog.querySelector('.gallery-footer button').focus();else cards[Math.max(0,next)]?.focus();
      document.activeElement.scrollIntoView({block:'nearest'});return;
    }
    if(index<0&&(left||right)){const buttons=[...dialog.querySelectorAll('.gallery-footer button:not(:disabled)')],i=buttons.indexOf(document.activeElement);buttons[(i+(right?1:buttons.length-1))%buttons.length]?.focus();return;}
  }
  if(['delete-character-dialog','rename-character-dialog'].includes(dialog.id)&&(left||right)){controls[(Math.max(0,active)+1)%controls.length]?.focus();return;}
  let selected = controls[active];
  if (active < 0 && (left || right || up || down || accept)) {
    selected = controls[0];
    selected.focus();
  } else if (active >= 0 && (dialog.id==='pause-dialog'||dialog.id==='desktop-icon-picker') && (left||right||up||down) && !(selected instanceof HTMLSelectElement) && !dialog.querySelector('.game-debug-console')) {
    selected = dialogNeighbour(controls,selected,left?-1:right?1:0,up?-1:down?1:0);
    selected.focus();
  } else if (active >= 0 && dialog.classList.contains('pet-care-dialog') && (left||right) && !(selected instanceof HTMLSelectElement)) {
    selected=dialogNeighbour(controls,selected,left?-1:1,0);
    selected.focus();
  } else if (active >= 0 && (up || down)) {
    selected =
      controls[(active + (down ? 1 : controls.length - 1)) % controls.length];
    selected.focus();
  }
  if ((left || right) && selected instanceof HTMLSelectElement) {
    selected.selectedIndex =
      (selected.selectedIndex + (right ? 1 : selected.options.length - 1)) %
      selected.options.length;
    selected.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if(dialog.id==='settings-dialog'&&(left||right)&&selected?.matches('input[type=range]'))campSettings.step(selected,right?1:-1);
  if(dialog.id==='settings-dialog'&&(left||right)&&selected?.matches('input[type=checkbox]')){selected.checked=right;selected.dispatchEvent(new Event('change',{bubbles:true}));}
  if(dialog.id==='settings-dialog'&&(left||right)&&selected?.matches('[role=switch]')&&selected.getAttribute('aria-checked')!==String(right))selected.click();
  if((dialog.id==='pause-dialog'||dialog.id==='settings-dialog')&&selected)focusDialogControl(dialog,selected);
  if(dialog.id==='character-name-dialog')dialog.refreshPreviewFocus?.(selected);
  selected?.scrollIntoView({block:'nearest'});
  if (accept) {
    if(selected?.id==='pause-dev'){
      const owner=game.players.find(p=>p.device==='pad:'+pad.index);
      if(owner)$('pause-dialog').dataset.debugOwnerId=String(owner.id);
    }
    if(selected.matches?.('input[name="characterName"]')) openControllerKeyboard(selected);
    else if(selected instanceof HTMLSelectElement){selected.selectedIndex=(selected.selectedIndex+1)%selected.options.length;selected.dispatchEvent(new Event('change',{bubbles:true}));}
    else selected?.click();
  }
  if (back) {
    if(dialog.id==='defeat-dialog'){if(!$('defeat-confirm').hidden)setDefeatConfirmation(false);return;}
    if(dialog.id==='recovery-dialog'){dialog.close();recoveryButton.focus();return;}
    if(dialog.querySelector('.game-debug-console')){gameDebug.close();return;}
    if (dialog.id === "pause-dialog") {
      resume();
    } else if (dialog.id === "settings-dialog") {
      if(musicPicker.picker.open){musicPicker.close();musicPicker.picker.querySelector('summary').focus();}
      else $("close-settings").click();
    }
    else if (dialog.id === "desktop-icon-picker") dialog.close();
    else if (dialog.id === "info-dialog") $("close-info").click();
    else if (dialog.id === "field-kit-dialog") fieldKit.close();
    else if (dialog.id === "character-name-dialog")
      dialog.querySelector(".name-cancel").click();
    else if(['delete-character-dialog','rename-character-dialog'].includes(dialog.id))dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
    else dialog.requestClose?.();
  }
}
const npcPanelPads=new Map();
const worldShoulders=createWorldShoulderRouter();
function inputFrame() {
  worldShoulders.beginFrame();let worldZoomDelta=0;
  if(!pauseCheatActive())pauseCheat.reset();
  if(!window.desktop&&document.visibilityState==='hidden'&&lobbyLanding?.active)return {};
  const inputs = {},
    pads = Array.from(getGamepads() || []).filter(Boolean);
  const pointerSkill=skillWheel.active.get('mouse');if(pointerSkill){if(!skillWorld(pointerSkill.p)||pointerSkill.g!==game)skillWheel.cancel('mouse');else skillWheel.update('mouse',(mouse.x-pointerSkill.point.x)/55,(mouse.y-pointerSkill.point.y)/55);}
  for(const [key,s] of skillWheel.active)if(key!=='mouse'&&(!skillWorld(s.p)||s.g!==game||!pads.some(p=>'pad:'+p.index===key)))skillWheel.cancel(key);

  // Offscreen smoke tests supply synthetic pads, not real shared controllers.
  const now = performance.now(), claimSupported = !!window.desktop?.claimController && !window.desktop?.testMode;
  const seenControllerClaims = new Set();
  // Snapshot every pad before dispatch: player one can close chess while player
  // two is still waiting to be processed in this same input frame.
  const chessWasOpen = document.querySelector('#wildbound-chess[open]');
  const arcadeWasOpen = document.querySelector('#felix-arcade-cabinet[open]:not([data-arcade-managed])');
  if(arcadeWasOpen&&!felixArcadePartnerCanMove(game,arcadeWasOpen,'keyboard')){
    for(const key of keys)arcadeKeyboardRelease.add(key);
    keys.clear();mouse.down=false;mouse.dash=false;
  }
  if(chessWasOpen||arcadeWasOpen)for(const pad of pads){
    chessExitHeld.set(pad.index,new Set(Array.from(pad.buttons).flatMap((b,i)=>b.pressed?[i]:[])));
    // Midnight Hunt is played with continuous stick movement. Like chess,
    // let the analog direction return to the explorer when the cabinet closes;
    // the held-button snapshot still suppresses B, A, shoulders and D-pad
    // actions until individually released. Other cabinets retain their policy.
    if(chessWasOpen||arcadeWasOpen.dataset.game==='midnight-hunt'||arcadeWasOpen.dataset.game!=='air-hockey'&&!felixArcadeOwnsPad(pad.index))modalControllerHeld.delete(pad.index);
  }
  for (const rawPad of pads) {
    let pad=rawPad;
    let previous = previousPads.get(pad.index) || [];
    const openDialog = blockingArcadeDialog(),
      modal = !!openDialog;
    const held=chessExitHeld.get(pad.index);
    if(!modal&&held&&!arcadeDeviceDialog(game,'pad:'+pad.index)){
      for(const index of held)if(!pad.buttons[index]?.pressed)held.delete(index);
      if(!held.size)chessExitHeld.delete(pad.index);
      else pad={...pad,index:pad.index,id:pad.id,mapping:pad.mapping,connected:pad.connected,axes:pad.axes,
        buttons:Array.from(pad.buttons,(button,index)=>held.has(index)?{pressed:false,value:0}:button)};
    }
    if(!modal){
      const panelOwner=game.players.find(p=>p.device==='pad:'+pad.index);
      const panelOpen=panelOwner?.ui?.shop==='library-read'||screen==='play'&&!!panelOwner?.ui?.shop;
      pad=npcPanelReleasePad(npcPanelPads,pad,panelOpen);
    }
    const rising = pad.buttons.some((b, i) => b.pressed && !previous[i]);
    let joinedNow = false;
    // Reclaim an existing explorer before considering drop-in character creation.
    // Solo mouse-started expeditions should work as soon as a controller is used.
    const device = "pad:" + pad.index;
    const playerForPad = game.players.find((p) => p.device === device);
    const inCab=screen==='play'&&trainCabOwnsControls(game.trainTest,playerForPad)&&!playerForPad.ui;
    const cabBindings=inCab?trainCabButtons(mapping,controllerFamily(pad)):null;
    const cabDirections=cabDpadRelease.get(pad.index)||(inCab?new Set():null);
    if(cabDirections){
      for(const index of [12,13,14,15]){
        if(!pad.buttons[index]?.pressed)cabDirections.delete(index);
        else if(inCab)cabDirections.add(index);
      }
      if(cabDirections.size)cabDpadRelease.set(pad.index,cabDirections);
      else cabDpadRelease.delete(pad.index);
    }
    const blockedDirection=index=>isDpadButton(index)&&(inCab||cabDirections?.has(index));
    const cabActionButtons=cabBindings&&Object.values(cabBindings);
    const buttonFor=action=>cabBindings?.[action]??mapping[action];
    const rescueButton=3, rescueHeld=screen==='play'&&!inCab&&!modal&&!!pad.buttons[rescueButton]?.pressed;
    const pressed=action=>{
      const index=buttonFor(action);
      return !joinedNow&&!blockedDirection(index)&&
        !(rescueHeld&&index===rescueButton&&reservesResurrectionButton(game,playerForPad))&&
        (cabBindings?.[action]!==undefined||!cabActionButtons?.includes(index))&&(inCab&&action==='dodge'?trainCabSignalInput(pad).trainBellModifier:!!pad.buttons[index]?.pressed);
    };
    const directionPressed=index=>!blockedDirection(index)&&!!pad.buttons[index]?.pressed;
    const lobbyMember = screen==='lobby'&&playableLobby?.state.members.get(playerForPad?.id);
    if (playerForPad) {
      playerForPad.controllerFamily = controllerFamily(pad);
      playerForPad.controllerName = CONTROLLER_NAMES[playerForPad.controllerFamily];
    }
    const active = rising || (lobbyLanding?.active ? landingPadActive(pad) : pad.axes.slice(0, 2).some(v=>Math.abs(v)>.35));
    const claimKey = controllerClaimKey(pad), ownedKey = controllerClaims.get(pad.index);
    controllerLastSeen.set(claimKey, now);
    if (ownedKey === claimKey) {
      seenControllerClaims.add(claimKey);
    } else if (claimSupported) {
      if (active && document.hasFocus()) {
        const chessTap=openDialog?.wildboundChessJoinGesture?.(pad,previous,controllerMenuButtons(pad))||openDialog?.felixAirHockeyJoinGesture?.(pad,previous,controllerMenuButtons(pad))||(openDialog?.acceptsFelixArcadePad?.(pad.index)&&!!pad.buttons[controllerMenuButtons(pad).confirm]?.pressed);
        const snapshot=chessTap?{...pad,index:pad.index,id:pad.id,connected:pad.connected,axes:Array.from(pad.axes),buttons:Array.from(pad.buttons,b=>({pressed:b.pressed,value:b.value}))}:null;
        requestControllerClaim(pad, claimKey,
          screen==='lobby' && !modal && (lobbyLanding?.active ? active : rising && !pad.buttons[9]?.pressed),
          !lobbyLanding?.active && !!pad.buttons[9]?.pressed && !previous[9] && ['home','lobby'].includes(screen) && !modal,
          snapshot?()=>{if(openDialog.open&&blockingArcadeDialog()===openDialog)dialogController(snapshot,previous);}:null);
      }
      previousPads.set(pad.index, pad.buttons.map((b) => b.pressed));
      continue;
    }
    if(lobbyLanding?.waitingForRelease(pad)){inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;}
    if(lobbyLanding?.active&&!modal&&(active||pendingControllerJoins.has(claimKey))&&lobbyLanding.activate(device,pad)){pendingControllerJoins.delete(claimKey);pendingControllerSettings.delete(claimKey);inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;}
    if(modal&&openDialog.id!=='wildbound-chess'&&
      !(openDialog.id==='felix-arcade-cabinet'&&openDialog.dataset.game==='midnight-hunt')&&
      (openDialog.id!=='felix-arcade-cabinet'||openDialog.dataset.game==='air-hockey'||felixArcadeOwnsPad(pad.index)))modalControllerHeld.add(pad.index);
    if(!modal&&modalControllerHeld.has(pad.index)){
      if(pad.buttons.some(b=>b.pressed)||pad.axes.some(v=>Math.abs(v)>.35)){inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;}
      modalControllerHeld.delete(pad.index);
    }
    // Start/+ switches the solo touch explorer. Other buttons still join co-op.
    const soloTouch = !modal && !playerForPad && pad.buttons[9]?.pressed && !previous[9] &&
      touchControls?.enabled() && rooms.role !== 'client' && game.players.length === 1 &&
      game.players[0].device === 'keyboard' && !game.players[0].ui && game.players[0];
    const member = soloTouch && screen === 'lobby' && playableLobby?.state.members.get(soloTouch.id);
    if (soloTouch && ((screen === 'play' && game.phase === 'play') ||
        (member && (!member.panel || member.panel === 'choose') && !playableLobby.boardReadyMenuOpen))) {
      touchControls.reset();
      soloTouch.device = device;
      soloTouch.controllerFamily = controllerFamily(pad);
      soloTouch.controllerName = CONTROLLER_NAMES[soloTouch.controllerFamily];
      if (member?.panel) playableLobby.renderPanel(soloTouch);
      lobbyLanding.suppressUntilRelease(pad);
      previousPads.set(pad.index, pad.buttons.map(button=>button.pressed));
      inputs[device] = {};
      continue;
    }
    const settingsAction = controllerSettingsRouter.route({
      pad, previous, screen, dialog: openDialog, pendingOpen: pendingControllerSettings.has(claimKey),
      explorerSelected:!!lobbyMember?.spawned,
    });
    pendingControllerSettings.delete(claimKey);
    if (settingsAction) {
      if (settingsAction === 'open') openSettings(device);
      else if (settingsAction === 'close') closeSettings();
      else if (settingsAction === 'navigate') dialogController(pad, previous);
      pendingControllerJoins.delete(claimKey);
      inputs[device] = {};
      previousPads.set(pad.index, pad.buttons.map(button => button.pressed));
      continue;
    }
    if (active && screen === "play" && rooms.role !== "client" &&
        !game.players.some((p) => p.device === device)) {
      const connected = new Set(pads.map((p) => "pad:" + p.index));
      const missing = game.players.find((p) => p.device.startsWith("pad:") && !connected.has(p.device)&&!p.ui);
      const solo = !touchControls?.enabled() && !modal && game.players.length === 1 && !game.players[0].ui && game.players[0].device === "keyboard" &&
        !!pad.buttons[9]?.pressed ? game.players[0] : null;
      const reclaim = (!modal || $("pause-dialog").open) && (missing || solo);
      if (reclaim) {
        reclaim.device = device;
        modalControllerHeld.add(pad.index);
        joinedNow = true;
        previous = pad.buttons.map((b) => b.pressed);
        if ($("pause-dialog").open) $("pause-text").textContent =
          "Controller reconnected. Resume when everyone is ready.";
      }
    }
    const managedCabinet=!modal&&!paused&&screen==='play'&&arcadeDeviceDialog(game,device);
    if(managedCabinet){
      chessExitHeld.set(pad.index,new Set(Array.from(pad.buttons).flatMap((b,i)=>b.pressed?[i]:[])));
      managedCabinet.stepFelixArcadeController?.(pad,previous,controllerMenuButtons(pad));
      inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;
    }
    if (modal) {
      if(studioPreviewOwnsPad(pad.index)){previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));inputs[device]={};continue;}
      if(openDialog.cancelDropIn&&game.players.some(p=>p.device===device)&&pad.buttons[controllerMenuButtons(pad).back]?.pressed&&!previous[controllerMenuButtons(pad).back]){
        openDialog.cancelDropIn();inputs[device]={};previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));continue;
      }
      if(screen==='play'&&chessTablePartner(game,openDialog,device)){
        const [x=0,y=0]=pad.axes;
        inputs[device]={x:Math.abs(x)>.18?x:0,y:Math.abs(y)>.18?y:0,interact:pressed('interact')};
      }else if(screen==='play'&&(observatoryPartnerCanMove(game,openDialog,device)||felixArcadePartnerCanMove(game,openDialog,device))){
        const [x=0,y=0]=pad.axes;
        inputs[device]={x:Math.abs(x)>.18?x:0,y:Math.abs(y)>.18?y:0};
      }else{
        controllerDialogDevice = device;
        try { dialogController(pad, previous); }
        finally { controllerDialogDevice = null; }
        inputs[device]={};
      }
      previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));
      continue;
    }
    if(screen==='play'&&!paused&&!joinedNow&&arcadeSkeeBallOwnsPlayer(game,playerForPad)){
      inputs[device]=arcadeSkeeBallPadInput(pad);previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;
    }
    if(playerForPad?.ui?.shop==='library-read'){
      heroUI.panels.get(playerForPad.id)?.portableReader?.controller(pad,previous);
      inputs[device]={};previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));continue;
    }
    if(screen==='play'&&playerForPad?.ui?.shop){
      // Reserve controller directions before gameplay bindings and shortcuts.
      inputs[device]=npcPanelPadInput(pad);
      previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));
      continue;
    }
    // Physical L3 owns the wheel only during normal world gameplay.
    if(skillWorld(playerForPad)&&!modal&&!joinedNow){
      const held=!!pad.buttons[10]?.pressed,active=skillWheel.active.has(device);
      if(held&&!active&&!previous[10]&&!pressed('attack')&&canUsePlayerSkill(game,playerForPad)){
        const point=renderer?.worldToClient(playerForPad)||{x:innerWidth/2,y:innerHeight/2};skillWheel.start(device,game,playerForPad,point);
      }
      if(skillWheel.active.has(device)){
        if(held)skillWheel.update(device,pad.axes[0]||0,pad.axes[1]||0);
        else skillWheel.end(device,{valid:skillWorld(playerForPad),tap:null});
        inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));continue;
      }
    }
    if (
      !modal &&
      screen === "play" &&
      game.players.some((p) => p.device === device) &&
      pressed('field') &&
      !playerForPad?.ui &&
      !previous[mapping.field]
    ) {
      fieldKit.open(game.players.find((p) => p.device === "pad:" + pad.index));
      previousPads.set(
        pad.index,
        pad.buttons.map((b) => b.pressed),
      );
      continue;
    }
    if (
      (rising || pendingControllerJoins.has(claimKey)) &&
      !joinedNow &&
      rooms.role !== "client" &&
      (screen === "lobby" || (screen === "play" && game.phase==='play')) &&
      !modal
    ) {
      const joined = screen==='play'?null:game.addPlayer("pad:" + pad.index);
      pendingControllerJoins.delete(claimKey);
      if(screen==='play'){
        if(beginDropIn(device,pad)){
          inputs[device]={};previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));continue;
        }
      }else if (joined) {
        joined.controllerFamily=controllerFamily(pad);
        joined.controllerName=CONTROLLER_NAMES[joined.controllerFamily];
        joinedNow = true;
        if (screen === "play") nameNewCharacter(joined);
        sound("heal");
        if (screen === "lobby") {renderLobby();document.querySelector(`[data-device="pad:${pad.index}"] [data-lobby-focus$="-saved"]`)?.focus();}
      }
    }
    const lootOwner=game.players.find(p=>p.device===device);
    const inventoryPanel=lootOwner?.ui&&heroUI.panels.get(lootOwner.id);
    const detailsButton=inventoryPanel?.querySelector('.inventory-details-toggle:not(:disabled)');
    const detailsPressed=pad.buttons[11]?.pressed&&!previous[11];
    const closeDetails=inventoryPanel?.tooltipExpanded&&pad.buttons[1]?.pressed&&!previous[1];
    if(!modal&&detailsButton&&(detailsPressed||closeDetails)){
      detailsButton.click();
      modalControllerHeld.add(pad.index);
      inputs[device]={};previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));continue;
    }
    if(!modal&&lootOwner&&routeLootController(heroUI.panels.get(lootOwner.id),game,lootOwner,pad,previous)){
      inputs[device]={};previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));
      if(!lootOwner.ui)modalControllerHeld.add(pad.index);
      continue;
    }
    if(!joinedNow&&lobbyMember?.spawned&&!lobbyMember.panel&&pressed('pause')&&!previous[mapping.pause]){
      if(paused&&$('pause-dialog').open)resume();
      else if(!modal)pause(undefined,device);
      inputs[device]={};
      previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));
      continue;
    }
    if(!joinedNow && pad.buttons[3]?.pressed && !previous[3] && pauseCheatActive())pressPauseCheat(device);
    if (screen === 'play' && !modal && !joinedNow) {
      const debugButtons = [[12,'up'],[13,'down'],[14,'left'],[15,'right'],[0,'a'],[1,'b'],[8,'select'],[9,'start']];
      for (const [index,token] of debugButtons) if (!blockedDirection(index)&&pad.buttons[index]?.pressed && !previous[index]) feedDebugCode(token,device);
    }
    if (screen === "lobby") {
      if(!modal && !joinedNow) lobbyController(pad, previous);
      if(playerForPad&&!game.players.includes(playerForPad)){
        lobbyLanding?.suppressUntilRelease(pad);
        inputs[device]={};
        previousPads.set(pad.index,pad.buttons.map(button=>button.pressed));
        continue;
      }
      inputs[device] = joinedNow || modal ? {} : {x:Math.abs(pad.axes[0]||0)>.18?pad.axes[0]:0,y:Math.abs(pad.axes[1]||0)>.18?pad.axes[1]:0,walkX:Math.abs(pad.axes[0]||0)>.18?pad.axes[0]:0,walkY:Math.abs(pad.axes[1]||0)>.18?pad.axes[1]:0,tvLeft:!!pad.buttons[14]?.pressed,tvRight:!!pad.buttons[15]?.pressed,tvA:!!pad.buttons[0]?.pressed,tvX:!!pad.buttons[2]?.pressed,lobbyInteract:pressed('interact'),summon:false,interact:pressed('interact'),attack:pressed('attack'),jump:pressed('jump'),dodge:pressed('dodge'),block:pressed('block'),trap:pressed('trap'),potion:pressed('potion'),bait:false,aimX:pad.axes[2]||0,aimY:pad.axes[3]||0,inventory:pressed('inventory'),next:!!pad.buttons[15]?.pressed||(pad.axes[0]||0)>.5,prev:!!pad.buttons[14]?.pressed||(pad.axes[0]||0)<-.5,up:!!pad.buttons[12]?.pressed||(pad.axes[1]||0)<-.5,down:!!pad.buttons[13]?.pressed||(pad.axes[1]||0)>.5,panel:!!pad.buttons[4]?.pressed||!!pad.buttons[5]?.pressed,use:!!pad.buttons[0]?.pressed,offhand:!!pad.buttons[3]?.pressed&&!pad.buttons[6]?.pressed,sockets:!!pad.buttons[3]?.pressed&&!!pad.buttons[6]?.pressed,close:!!pad.buttons[1]?.pressed};
      inputs[device].tvDown=!!pad.buttons[13]?.pressed;
      inputs[device].tvUp=!!pad.buttons[12]?.pressed;
      Object.assign(inputs[device],joinedNow||modal?{dodge:false,portal:false,potion:false}:lobbyPadInput(pad));
      inputs[device].controlCycle=!joinedNow&&!modal&&pressed('controlCycle')&&!previous[mapping.controlCycle]&&!game.players.find(p=>p.device===device)?.ui;
      inputs[device].pick=!!pad.buttons[10]?.pressed;
      inputs[device].dropOne=!!pad.buttons[2]?.pressed&&!!pad.buttons[6]?.pressed;
      inputs[device].salvage=!!pad.buttons[7]?.pressed;
      inputs[device].store=!!pad.buttons[2]?.pressed&&!pad.buttons[6]?.pressed;
      previousPads.set(pad.index,pad.buttons.map(b=>b.pressed));
      continue;
    }
    if (
      pressed("board") &&
      !previous[mapping.board] &&
      screen === "play" &&
      game.players.some((p) => p.device === device) &&
      !game.players.find((p) => p.device === "pad:" + pad.index)?.ui &&
      !modal
    )
      boardPinned = !boardPinned;
    const controllerPlayer = game.players.find((p) => p.device === device);
    const lootTogglePressed = directionPressed(15) && !previous[15];
    if(screen==='play'&&!paused&&!modal&&!joinedNow&&controllerPlayer&&!controllerPlayer.ui&&!controllerPlayer.broomMount&&directionPressed(13)&&!previous[13])toggleMapHud(renderer,game,controllerPlayer.id);
    if (
      screen === "play" &&
      !playableLobby?.isPlayingTelevision(device) &&
      controllerPlayer &&
      !controllerPlayer.ui &&
      !modal &&
      lootTogglePressed
    ) {
      lootDetailsVisible = !lootDetailsVisible;
      if (renderer) renderer.showLootDetails = lootDetailsVisible;
    }
    if (pressed("pause") && !previous[buttonFor('pause')] && screen === "play" && game.players.some((p) => p.device === device)) {
      if (paused && $("pause-dialog").open && game.phase === "play") resume();
      else if (!modal) pause(undefined,device);
    }
    const dead = (v) => (Math.abs(v || 0) < 0.18 ? 0 : v);
    const campInput=campSettings.inputSettings;
    const continuousAim=shapeCampStick(pad.axes[2]||0,pad.axes[3]||0,campInput);
    if(campInput.vibration&&!modal&&pressed('attack')&&!previous[buttonFor('attack')]){
      try{pad.vibrationActuator?.playEffect('dual-rumble',{duration:65,strongMagnitude:.12,weakMagnitude:.2})?.catch(()=>{});}catch{}
    }
    const shoulderEligible=worldShoulderEligible(game,controllerPlayer,{screen,paused,modal,joinedNow,inCab,rescuing:rescueHeld&&reservesResurrectionButton(game,controllerPlayer)});
    const holdInteract=shoulderEligible&&!game.trainTest&&!!pad.buttons[3]?.pressed&&!previous[3]&&!!(controllerPlayer.sealHold||controllerPlayer.progress>=48&&Math.hypot(controllerPlayer.x-800,controllerPlayer.y-800)<120||game.nearbyLoot?.(controllerPlayer)||game.nearbyArrow?.(controllerPlayer));
    const shoulder=worldShoulders.route(pad,previous,mapping,shoulderEligible,{holdInteract,base:{
      interact:pressed('interact'),resurrect:!joinedNow&&rescueHeld,potion:pressed('potion'),
      controlCycle:pressed('controlCycle')&&!previous[mapping.controlCycle]&&!controllerPlayer?.ui&&!modal,
      block:pressed('block'),holdPosition:pressed('block')
    }});
    worldZoomDelta+=shoulder.zoom;
    const skillCastButton=skillWorld(controllerPlayer)&&!modal&&!joinedNow&&mapping.loot===1;
    const hasLoot=skillCastButton&&shoulder.interact&&!!game.trainTest&&!!(game.nearbyLoot?.(controllerPlayer)||game.nearbyArrow?.(controllerPlayer));
    const skillButtons=worldSkillButtons({eligible:skillCastButton,mapping,pad,previous,shoulder,hasLoot,hasPrompt:hasLoot&&!!trainPrompt(game,controllerPlayer),train:!!game.trainTest,baseLoot:pressed('loot')});
    if(skillButtons.cast){
      const aim=Math.hypot(continuousAim.x,continuousAim.y)>.25?{x:controllerPlayer.x+continuousAim.x,y:controllerPlayer.y+continuousAim.y}:null;
      requestPlayerSkill(game,controllerPlayer,aim);
    }
    inputs["pad:" + pad.index] = {
      ...(!joinedNow?vehiclePadInput(pad):{vehicleGas:0,vehicleBrake:0,vehicleReverse:false}),
      x: lootTogglePressed ? 0 : dead(pad.axes[0]),
      y: inCab?trainCabThrottleY(pad,dead(pad.axes[1])):dead(pad.axes[1]),
      ...(inCab&&!joinedNow?trainCabSignalInput(pad):{}),
      aimX: continuousAim.x,
      aimY: continuousAim.y,
      horseSpur: !joinedNow && !!pad.buttons[2]?.pressed,
      quidditchBall: !!pad.buttons[2]?.pressed,
      broomDescend: directionPressed(13),
      attack: pressed("attack"),
      loot: skillButtons.loot,
      jump: pressed("jump"),
      dodge: pressed("dodge"),
      trap: mapping.trap!==10&&pressed("trap"),
      interact: skillButtons.interact,
      resurrect: shoulder.resurrect,
      controlCycle: shoulder.controlCycle,
      controlCycleReverse: shoulder.controlCycleReverse,
      summon: false,
      potion: shoulder.potion,
      block: shoulder.block,
      holdPosition: shoulder.holdPosition,
      inventory: pressed("inventory"),
      portal: pressed("portal"),
      bait: false,
      next: !inCab&&(directionPressed(15)||dead(pad.axes[0])>.5),
      prev: !inCab&&!(lootTogglePressed&&!controllerPlayer?.ui)&&(directionPressed(14)||dead(pad.axes[0])<-.5),
      up: !inCab&&(directionPressed(12)||dead(pad.axes[1])<-.5),
      down: !inCab&&(directionPressed(13)||dead(pad.axes[1])>.5),
      panel: !!pad.buttons[4]?.pressed || !!pad.buttons[5]?.pressed,
      use: !!pad.buttons[0]?.pressed,
      store: !!pad.buttons[2]?.pressed && !pad.buttons[6]?.pressed,
      dropOne: !!pad.buttons[2]?.pressed && !!pad.buttons[6]?.pressed,
      offhand: !!pad.buttons[3]?.pressed&&!pad.buttons[6]?.pressed, sockets: !!pad.buttons[3]?.pressed&&!!pad.buttons[6]?.pressed,
      salvage: !!pad.buttons[7]?.pressed,
      pick: !!pad.buttons[10]?.pressed,
      close: !!pad.buttons[1]?.pressed,
    };
    previousPads.set(
      pad.index,
      pad.buttons.map((b) => b.pressed),
    );
  }
  if(worldZoomDelta&&screen==='play'&&!paused&&game.phase==='play'&&!blockingArcadeDialog())stepGraphicsCameraZoom(Math.sign(worldZoomDelta));
  if (claimSupported) {
    for (const [index, key] of controllerClaims) {
      if (!seenControllerClaims.has(key) && now - (controllerLastSeen.get(key) || 0) > 1500)
        releaseControllerClaim(key);
    }
  }
  if (screen === "lobby") {
    $("device-status").textContent = pads.length
      ? pads
          .map(
            (p) =>
              p.id +
              " · sticks " +
              p.axes
                .slice(0, 2)
                .map((v) => v.toFixed(1))
                .join(", ") +
              " · buttons " +
              (p.buttons
                .map((b, i) => (b.pressed ? i : null))
                .filter((i) => i !== null)
                .join(", ") || "—"),
          )
          .join(" | ")
      : "No active controllers yet. Connect them, then press a button. Enter joins with keyboard & mouse.";
  }
  const p = game.players.find((p) =>
      rooms.role === "client"
        ? p.id === rooms.playerId
        : p.device === "keyboard",
    ),
    aim =
      screen === "play" && mouse.active && renderer && p
        ? renderer.screenToWorld(mouse.x, mouse.y)
        : null;
  const walkScale=screen==='play'&&!p?.ui&&(keys.has("ShiftLeft")||keys.has("ShiftRight")) ? .47 : 1;
  inputs.keyboard = {
    walkX:(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0),
    walkY:(keys.has("KeyS")?1:0)-(keys.has("KeyW")?1:0),
    tvLeft:keys.has("ArrowLeft"),
    tvRight:keys.has("ArrowRight"),
    tvDown:keys.has("ArrowDown"),
    tvUp:keys.has("ArrowUp"),
    tvA:keys.has("KeyZ"),
    tvX:keys.has("KeyX"),
    quidditchBall:keys.has("KeyX"),
    broomDescend:keys.has("KeyK"),
    x:
      walkScale*((keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0)),
    y:
      walkScale*((keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) -
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0)),
    aimX: aim ? aim.x - p.x : 0,
    aimY: aim ? aim.y - p.y : 0,
    attack: !skillWheel.active.has("mouse")&&(mouse.down || keys.has("KeyF")),
    jump: keys.has("KeyJ"),
    dodge: keys.has("Space") || mouse.dash,
    trap: keys.has("KeyQ"),
    lobbyInteract: keys.has("KeyE"),
    interact: keys.has("KeyE")||!!mouse.shackInteract,
    resurrect: keys.has("KeyE"),
    potion: keys.has("KeyH"),
    summon: keys.has("KeyR"),
    block: keys.has("KeyC"),
    inventory: keys.has("KeyI"),
    portal: keys.has("KeyP"),
    bait: keys.has(KEYBOARD_ACTION_CODES.bait),
    next: keys.has("ArrowRight"),
    prev: keys.has("ArrowLeft"),
    up: keys.has("ArrowUp"),
    down: keys.has("ArrowDown"),
    panel: keys.has("Tab"),
    use: keys.has("Enter"),
    close: (!!game.trainTest?.boardInvitation||arcadeSkeeBallOwnsPlayer(game,p))&&keys.has("Escape"),
    store: keys.has("KeyR"),
    offhand: keys.has("Digit2"), sockets: keys.has("KeyT"),
    salvage: keys.has('KeyV'),
    pick: keys.has('KeyM'),
    drop: keys.has("Delete") && !keys.has("ShiftLeft") && !keys.has("ShiftRight"),
    dropOne: keys.has("Delete") && (keys.has("ShiftLeft") || keys.has("ShiftRight")),
  };
  if(pointClickEnabled&&screen==='play'&&rooms.role!=='client'){
    if(skillWheel.active.has("mouse"))inputs.keyboard={};else if(pointClickActive())inputs.keyboard=pointClickOrders.input(game,p,inputs.keyboard);
    else pointClickOrders.cancel(p);
  }
  const lobbyPanel = screen === 'lobby' && playableLobby?.state.members.get(p?.id)?.panel;
  const touchAvailable = !paused && !liveEditor.active && !blockingArcadeDialog() &&
    !(screen === 'lobby' && playableLobby?.boardReadyMenuOpen);
  const touch = touchControls?.read({
    screen,
    arcade: screen === 'lobby' && !playableLobby?.tvWildbound && !!playableLobby?.television.players.has(p?.id),
    playing: touchAvailable && !!p && !p.ui && !lobbyPanel && (screen === 'lobby' || screen === 'play'),
    canJoin: touchAvailable && screen === 'lobby' && !p && game.players.length > 0,
  }, now);
  if (touch) {
    for (const [key, value] of Object.entries(touch)) {
      if (value === true) inputs.keyboard[key] = true;
    }
    const {x, y, aimX, aimY} = touch;
    if (x || y) Object.assign(inputs.keyboard, {x, y, walkX: x, walkY: y});
    if (aimX || aimY) Object.assign(inputs.keyboard, {aimX, aimY});
  }
  if(document.querySelector('#observatory-dialog[open],#felix-arcade-cabinet[open]:not([data-arcade-managed])')){
    const modal=blockingArcadeDialog();
    const keyboard=inputs.keyboard;
    // Keep button values for the modal release latch. Only the partner's movement can pass through.
    Object.assign(keyboard,{walkX:0,walkY:0,aimX:0,aimY:0});
    if(screen!=='play'||(!observatoryPartnerCanMove(game,modal,'keyboard')&&!felixArcadePartnerCanMove(game,modal,'keyboard')))Object.assign(keyboard,{x:0,y:0});
  }
  if(arcadeDeviceDialog(game,'keyboard')){for(const key of keys)arcadeKeyboardRelease.add(key);keys.clear();mouse.down=false;mouse.dash=false;inputs.keyboard={};}
  mouse.shackInteract=false;
  return inputs;
}
let last = performance.now(),
  hudAge = 0;
let saveAge = 0;
let diagnosticAge=0;
let studioSuspended = false;
const liveDiagnosticReporter=createLiveDiagnosticReporter(data=>window.desktop?.reportDiagnostics?.(data));
const diagnosticErrors=liveDiagnosticReporter.errors;
window.addEventListener('error',e=>liveDiagnosticReporter.error(e.message));
window.addEventListener('unhandledrejection',e=>liveDiagnosticReporter.error(e.reason?.message||e.reason));
const menuHeldInputs = new Map();
let warming = null, wildsWarmed = false;
function beginWarmup(screen) {
  warming = {screen, frames:0, steady:0, started:0, deadline:performance.now()+8000};
  const loader = $('loading');
  if (loader.classList.contains('done')) {
    loader.classList.remove('done');
    window.wildboundBoot?.beginWarmup?.();
    window.wildboundBoot?.startAnimation?.();
  }
}
function finishWarmup() {
  warming = null;
  $('loading').classList.add('done');
  if(ready)reportStartupPhase('loading cover removed');
  window.wildboundBoot?.finishWarmup?.();
  resetPlayClock();
  last = performance.now();
}
function checkWarmup(now, elapsed) {
  // Never let the cover hide the game's own recovery UI if a worker stalls.
  if (now >= warming.deadline) return finishWarmup();
  if (warming.screen === 'play' && (adventureMotionRequest || game.trainTest?.preparing)) return;
  // Start the settling budget after the first real draw, excluding asset loads.
  warming.started ||= performance.now();
  warming.frames++;
  warming.steady = elapsed < .05 ? warming.steady + 1 : 0;
  // Allow deferred paints to run. Slow devices must still reach the game.
  if (warming.frames < 2 || (now - warming.started < 800 &&
      (warming.frames < 6 || warming.steady < 2))) return;
  if (warming.screen === 'play') wildsWarmed = true;
  finishWarmup();
}
const chessBackdrop = new ChessBackdrop();
let chessSuspended = false;
function frame(now) {
  const wasChessSuspended = chessSuspended;
  const cpuStart = metrics.enabled ? performance.now() : 0;
  const interval = Math.max(0, (now - last) / 1000);
  if(ready&&screen==='play'&&!warming&&!paused&&!liveEditor.active&&!chessSuspended&&document.visibilityState!=='hidden')observeRailwayFrame(game?.trainTest,interval,now);
  const elapsed = warming ? Math.min(interval, fixedClock.step) : interval;
  const dt = Math.min(elapsed, 0.05);
  if(document.visibilityState!=='hidden') metrics.record("frame", interval * 1000);
  last = now;

  if (ready) {
    // Studio owns this frame while it is open. Keep its local preview alive,
    // but suspend the normal game/lobby/render path underneath it.
    if (designer?.dialog.open) {
      if (!studioSuspended) {
        studioSuspended = true;
        resetPlayClock();
      }
      designer.animate(dt);
      requestAnimationFrame(frame);
      return;
    }
    if (studioSuspended) {
      studioSuspended = false;
      resetPlayClock();
    }
    if(paused)refreshSaveStatus();
    lobbyLanding?.sync();
    pollBrowserLandingWarmup();
    liveEditor.tick();
    const preparingMotion = screen === 'play' && !!adventureMotionRequest;
    const wasBlocked = paused || preparingMotion || liveEditor.holding || !!blockingArcadeDialog();
    const inputs = warming ? {} : inputFrame();
    if(screen==='play')tickFelixArcadeCabinet(game,renderer,dt,elapsed);
    else syncArcadeSkeeBallQuestions(null,null);
    diagnosticAge+=dt;
    if(diagnosticAge>=.5&&window.desktop?.reportDiagnostics){
      diagnosticAge=0;
      liveDiagnosticReporter.publish({screen,phase:game.phase,paused,focused:document.hasFocus(),
        focusedPanelOwner:document.activeElement?.closest('[data-owner-device]')?.dataset.ownerDevice,
        countdown:playableLobby?.state.countdown,
        players:game.players.map(p=>{const s=screen==='lobby'?playableLobby?.state.members.get(p.id):p;return {id:p.id,name:p.name,device:p.device,profileSelected:screen==='lobby'?!!s?.spawned:!!p.profileId,x:s?.x,y:s?.y,ready:p.ready,disconnected:p.lobbyDisconnected,panel:s?.panel,input:inputs[p.device]};}),
        controllers:Array.from(getGamepads()||[]).filter(Boolean).map(p=>({index:p.index,id:p.id,claimed:controllerClaims.has(p.index),axes:p.axes,buttons:p.buttons.map((b,i)=>b.pressed?i:-1).filter(i=>i>=0)})),
        settings:{map:$('environment').value,difficulty:$('difficulty').value,dice:Number($('dice-count').value)},errors:diagnosticErrors});
    }
    const modal=blockingArcadeDialog();
    if(adaptiveBackingEnabled()||renderer?.adaptiveBackingPolicy)
      observeAdaptiveBacking(renderer,game,interval,now,{active:screen==='play'&&!warming&&!paused&&!liveEditor.active&&!preparingMotion&&!modal&&!chessSuspended&&!pocketArcadeActive(game)&&!rooms.role&&document.visibilityState!=='hidden',
        effectsCompatible:!celShadingEnabled()&&!cinematicDepthBlurEnabled()&&!diagnosticLightingViewEnabled()});
    // A stationary local solo cabinet owns the same retained backdrop and
    // world clock as chess. Co-op partners keep their own simulation.
    const sleepMinigame = screen==='play' && !warming && !preparingMotion && !paused &&
      !liveEditor.active && !rooms.role && (chessWorldCanSleep(game,modal)||felixArcadeWorldCanSleep(game,modal));
    if (sleepMinigame !== chessSuspended) resetPlayClock();
    chessSuspended = sleepMinigame;
    const paintChessBackground = chessBackdrop.update(sleepMinigame,game,game.players[0],
      innerWidth,innerHeight,window.devicePixelRatio,now);
    const blocked = !!warming || wasBlocked || paused || !!modal;
    for(const [device,input] of Object.entries(inputs)) {
      const visitor=screen==='play'&&!paused&&!preparingMotion&&!liveEditor.holding&&chessTablePartner(game,modal,device);
      if(modal?.id==='wildbound-chess'&&!visitor||
         modal?.id==='felix-arcade-cabinet'&&!felixArcadePartnerCanMove(game,modal,device))
        Object.assign(input,{x:0,y:0,walkX:0,walkY:0,aimX:0,aimY:0});
      const held=menuHeldInputs.get(device)||new Set();
      for(const [key,value] of Object.entries(input)) if(typeof value==='boolean') {
        const suppress=blocked&&!(visitor&&key==='interact');
        if(suppress && value) held.add(key);
        if(!value) held.delete(key);
        if(suppress || held.has(key)) input[key]=false;
      }
      menuHeldInputs.set(device,held);
    }
    if(blocked) for(const p of game.players){p.charge=0;p.previousInput={};p.interactTime=0;p.interactUsed=false;}
    if (screen === 'lobby' && playableLobby) {
      const connected = new Set(Array.from(getGamepads()||[]).filter(Boolean).map(p=>'pad:'+p.index));
      for(const p of game.players) {p.lobbyDisconnected=p.device.startsWith('pad:')&&!connected.has(p.device);if(p.lobbyDisconnected)p.ready=false;}
      const countdown = playableLobby.state.countdown;
      playableLobby.update(dt,inputs,blocked);
      if (countdown === null && playableLobby.state.countdown !== null) prepareAdventureMotion();
      hudAge+=dt;if(hudAge>.12){renderRoster();hudAge=0;}
      heroUI.draw(game,renderer);
    }
    if (screen === "home") drawMenu($("menu-art"), assets, now / 1000);
    if (screen === "workshop") {
      workshop.animate(now / 1000);
      framesWorkshop?.animate(now / 1000);
    }
    if (screen === "play" && renderer && !adventureMotionRequest) {
      game.onPocketReady?.();
      const effective = rooms.tick(game, dt, inputs);
      const simulating=!chessSuspended&&!paused&&!liveEditor.holding&&!pocketArcadeActive(game)&&rooms.role!=='client';
      const entrance=simulating&&advanceScenes(game,dt,boardMagicSettings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (simulating&&!entrance){
        const playElapsed=wasChessSuspended?Math.min(elapsed,fixedClock.step):elapsed;
        frameLoad(game,playElapsed);
        metrics.measure("simulation", () =>
          fixedClock.advancePlay(playElapsed, (step,lastStep) => {
            if(lastStep)previousTrainRenderStep=captureTrainRenderStep(game);
            game.update(step, effective);
            captureMotion(game,step);
            recordJournal(game,step);
          }),
        );
      }else resetPlayClock();
      if(!chessSuspended&&!paused&&rooms.role!=='client')rememberSafePositions(game,dt);
      saveAge += dt;
      if (saveAge > 5 && !paused && rooms.role !== "client") {
        profiles.capture(game);
        persistSession().catch(()=>{});
        saveAge = 0;
      }
      // The victory report belongs over the actual lobby. Handle restored won
      // Classic checkpoints too, even if their old report was already dismissed.
      if(isClassicVictory(game)&&rooms.role!=='client'&&!profiles.loadError){
        const completed=game;
        completed.victoryShown=true;boardPinned=false;
        newLobby({keepParty:true});
        placeClassicVictoryParty(playableLobby,game.players);
        playableLobby.draw();
        showVictoryResults({...completed,victoryRewards:game.lobbyVictoryRewards});
        requestAnimationFrame(frame);
        return;
      }
      renderer.animator.metrics = metrics;
      if (paintChessBackground) {
        metrics.measure("world", () => {
          renderer.playHudMap=null;
          motionPhase(game,fixedClock.remainder/fixedClock.step);
          renderer.trainMotionFrame=prepareTrainRenderFrame(game,previousTrainRenderStep,fixedClock.remainder/fixedClock.step);
          if(metrics.enabled)withPerformanceTravelDetail(game,()=>renderer.draw(game,dt));
          else renderer.draw(game, dt);
          drawPointClickOverlay();
          syncCrtSplitState(renderer);
          syncPlayMapOffset($('play'),renderer);
          syncMapHudButtons($('play'),renderer);
          placeObservatoryOverlay(game,renderer);
          placeWildboundChessOverlay(game,renderer);
          if(liveEditor.active)metrics.measure('liveEdit',()=>liveEditor.draw(renderer));
          (renderer.bellglassEffect??=new BellglassScreenEffect()).draw(renderer.ctx,game);
          drawCampSleep(renderer,game);
          drawBossTitle(renderer,game);
        });
        metrics.measure("inventory", () =>
          heroUI.draw(
            game,
            renderer,
            rooms.role === "client" ? rooms.playerId : null,
          ),
        );
        fieldKit.tick(now / 1000);
      }
      // Chess owns its animated canvas and input. Keep placement/validity checks
      // alive while retaining the world canvas between resize events.
      if (!paintChessBackground) placeWildboundChessOverlay(game,renderer);
      syncArcadeSkeeBallQuestions(game,renderer);
      if(game.trainTest?.boardInvitation)drawBoardInvitation(renderer,game);
      const homeBoard=homesteadBoardView(game,true),roll=homeBoard?.roll||game.roll;
      const boardBlocked=!!game.trainTest?.boardInvitation;
      const boardVisible=boardPanelZoom?boardPanelZoom.sync({rolling:!!roll,pinned:boardPinned,blocked:boardBlocked,now,
        reducedMotion:boardMagicSettings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches,
        viewport:innerWidth+'x'+innerHeight}):!boardBlocked&&(boardPinned||!!roll);
      const pinnedHome=(boardPanelZoom?boardVisible:boardPinned)&&!roll&&homesteadBoardView(game);
      const boardGame=homeBoard||pinnedHome||game;
      if(roll){if(!boardPanelZoom)boardPinned=false;$('event-card').classList.add('hidden');}
      if(!boardPanelZoom){
        $("board-panel").classList.toggle("hidden",!boardVisible);
        $("board-panel").classList.toggle('board-sequence',!!roll);
      }
      $('close-board').disabled=!!roll&&!(homeBoard?.roll.resolved&&!homeBoard.portal&&rooms.role!=='client');
      if (boardVisible && paintChessBackground) {
        const boardCanvas=$('board-closeup'),layoutWidth=boardPanelZoom?(boardCanvas.clientWidth||boardCanvas.getBoundingClientRect().width):boardCanvas.getBoundingClientRect().width,
          targetWidth=Math.max(560,Math.round(layoutWidth*Math.min(2,window.devicePixelRatio||1))),
          boardWidth=boardPanelZoom?.motion?Math.max(boardCanvas.width,targetWidth):targetWidth,boardHeight=Math.round(boardWidth*380/560);
        if(boardCanvas.width!==boardWidth||boardCanvas.height!==boardHeight){boardCanvas.width=boardWidth;boardCanvas.height=boardHeight;}
        const c = boardCanvas.getContext("2d");c.setTransform(boardCanvas.width/560,0,0,boardCanvas.height/380,0,0);
        c.imageSmoothingEnabled = false;
        c.clearRect(0, 0, 560, 380);
        c.save();
        c.translate(280, 185);
        const reveal=roll?.resolved?Math.min(1,Math.max(0,(roll.elapsed-roll.landingAt)/.45)):0;
        const naturalScale=1.9+5.9*(reveal*reveal*(3-2*reveal));
        const boardScale=boardPanelZoom?boardPanelZoom.sceneScale(naturalScale,now):naturalScale;
        c.scale(boardScale, boardScale);
        const travel=roll?.resolved&&boardGame.event?.kind==='world_travel'?boardGame.event:null;
        const card=travel||(homeBoard?.roll?.resolved&&homeBoard.event?.cardId?homeBoard.event:null);
        const placard=$('wild-board-reveal');placard.hidden=!card;
        const portal=card&&homeBoard?.portal;
        const destination=portal?.name||travel&&houseTravelNames[travel.destination];
        const duration=portal?portal.timing.revealSeconds:boardRevealDuration(game.eventDuration);
        const letterAge=portal?duration-(portal.startsAt-game.trainTest.time):roll?.elapsed-roll?.landingAt;
        if(card){
          const phase=boardLetterPhase(letterAge,duration,boardMagicSettings.gatherTime);
          styleBoardLetters(placard,phase,boardMagicSettings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches);
          const icon=placard.querySelector('canvas'),type=destination?"portal":boardEmblem(card);
          if(icon.dataset.emblem!==type){
            icon.dataset.emblem=type;
            const pen=icon.getContext('2d');pen.clearRect(0,0,36,36);drawBoardEmblem(pen,type,14.4,14.4,7.2);
          }
          placard.querySelector('em').textContent=destination?'Teleporting to':card.emblem==='danger'?'Danger':'Objective';
          placard.querySelector('strong').textContent=destination||card.tip;
          placard.querySelector('small').textContent=travel?'Whole party':portal?card.tip:'';
          placard.querySelector('span').textContent=card.verse||'';
        }
        drawBoard(c, boardGame, portal?roll.landingAt+letterAge:roll?.elapsed??game.time, { closeup: true,drawDie,revealDuration:duration,...(card?{previewTitle:boardEventDisplayName(card),previewWarning:card.verse,previewAge:letterAge,externalLetters:true}:{}) });
        c.restore();
        $("board-caption").textContent = roll
          ? roll.resolved&&!card ? [boardEventDisplayName(boardGame.event),boardGame.event?.tip].filter(Boolean).join(" — ") : ""
          : pinnedHome ? "Interact at the Homestead table to roll." : "Figures walk every space. The jungle keeps moving.";
      }
      hudAge += dt;
      if (hudAge > 0.12 && paintChessBackground) {
        updateHud();
        hudAge = 0;
      }
      if (game.phase === "won" && !game.victoryShown) {
        game.victoryShown = true;
        boardPinned = false;
        showVictoryResults();
      }
      if (game.phase === "lost" && !paused) showDefeatMenu();
    }
  }
  syncNothingDesktopFrame(game,renderer,ready&&screen==='play'&&!chessSuspended&&!paused&&!liveEditor.active&&!adventureMotionRequest&&rooms.role!=='client',drawItem);
  if (ready && screen === "lobby") {rooms.tick(game, dt, {});if(rooms.role!=='client')tickMeltingIce(game,dt,'lobby');}
  if(!audio.unlocked&&Array.from(getGamepads()||[]).some(p=>p?.buttons.some(b=>b.pressed)))startMusic();
  voidMazeHaptics.update(game,{active:ready&&pageAudioActive&&screen==="play"&&!chessSuspended&&!paused&&!liveEditor.active,enabled:campSettings.inputSettings.vibration,pads:getGamepads(),touch:touchControls?.enabled(),now});
  syncPlayPvpBadge($('pvp-safe-indicator'),game.pvp,screen==='play');
  if(!chessSuspended)routeMusic(elapsed);
  if(!chessSuspended || !wasChessSuspended){
    audio.update(game,pageAudioActive&&screen==="play"&&!chessSuspended&&!paused,pageAudioActive&&(screen==="play"||screen==="lobby")&&!chessSuspended&&!paused);
    updateTrainAudio(audio,game,pageAudioActive&&screen==="play"&&!chessSuspended&&!paused);
  }
  if (warming) checkWarmup(now, interval);
  if(metrics.enabled&&cpuStart)metrics.record('cpu',performance.now()-cpuStart);
  performanceOverlay.tick(now,{game,screen,paused:paused||liveEditor.holding,renderer,canvas:renderer?.canvas,views:renderer?.splitViews?.length||1,memory:performance.memory,errors:diagnosticErrors,version:window.desktop?.version,isVisible:canSee});
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pendingBrowserLandingGesture=null;last=performance.now();resetPlayClock();metrics.reset();setPageAudioActive(document.visibilityState!=='hidden');});
window.addEventListener('pagehide',()=>setPageAudioActive(false));
window.addEventListener('pageshow',()=>setPageAudioActive(true));
requestAnimationFrame(frame);
let authoringPromise;
function loadAuthoring(){
  if(!window.desktop)return;
  return authoringPromise??=Promise.all([
    import('./src/workshop.mjs'),import('./src/frame-workshop.mjs'),
    import('./src/designer.mjs'),import('./src/rig-live-preview.mjs')
  ]).then(([{Workshop},{FrameWorkshop},{Designer},preview])=>{
    studioPreviewOwnsPad=preview.studioPreviewOwnsPad;
    workshop = new Workshop(assets);
    framesWorkshop = new FrameWorkshop(assets);
    designer = new Designer(assets, EVENTS, ITEMS, () => {
      for (const e of game.enemies) game.configureCreature(e);
      game.persist();
    });
    designer.dialog.addEventListener("close", () => {
      if (screen === "play" && !$("pause-dialog").open && !$("defeat-dialog").open && !$('drop-in-character-dialog')?.open) paused = false;
    });
  }).catch(error=>{authoringPromise=null;throw error;});
}
async function openStudio(tab){
  await loadAuthoring();
  designer.tab=tab;
  designer.open();
  if(screen==='play')paused=true;
}

try {
  await assets.load();
  reportStartupPhase('assets ready');
  warmSealVortex();
  if(window.desktop){
    Object.assign(assets.animationBank,loadAnimations());
    window.addEventListener('rig-sprite-edit', ({detail})=>{
      const priorScreen=screen, priorPaused=paused;
      const original={sprite:workshop.sprite,name:workshop.name,history:workshop.history,future:workshop.future};
      designer.dialog.close();show('workshop');paused=true;
      const finish=()=>{workshop.attachmentSave=null;Object.assign(workshop,original);back.remove();$('save-sprite').textContent='SAVE SPRITE';show(priorScreen);paused=priorPaused;designer.dialog.showModal();designer.playerStudio.animate(0);};
      const back=document.createElement('button');back.textContent='Cancel and return to rig';back.className='full';back.onclick=finish;$('save-sprite').after(back);
      workshop.name=detail.name;workshop.sprite=structuredClone(detail.sprite);workshop.history=[];workshop.future=[];workshop.layer='art';$('sprite-layer').value='art';$('sprite-name').value=detail.name;
      workshop.attachmentSave=async(sprite)=>{await detail.apply(sprite);finish();};$('save-sprite').textContent='SAVE TO BONE & RETURN';workshop.render();
    });
    const studioButton = document.createElement("button");
    studioButton.textContent = "Studio";
    studioButton.className = "text-button";
    studioButton.id='lobby-studio';
    $('party-menu').append(studioButton);
    studioButton.onclick = async () => {
      studioButton.disabled=true;
      try {await openStudio("Players");}
      catch(error){console.error(error);studioButton.textContent='Retry Studio';}
      finally{studioButton.disabled=false;}
    };
  }
  playableLobby = new PlayableLobby({root:$('lobby'),game:()=>game,profiles,start:startGame,sound,onTrainEnter:enterTrainScreen,startWilds:startWildsExpedition,onExplorerSelected:continueFreshWildsAfterSelection});
  playableLobby.inviteRoom=(nonce,mode)=>{if(rooms.role==='host'&&mode)rooms.send({type:'board-invite',nonce,mode});};
  playableLobby.showLootDetails=()=>lootDetailsVisible;
  lobbyLanding=new LobbyLanding({area:playableLobby.area,touch:touchControls,available:()=>screen==='lobby'&&game.players.length===0,join:joinLobbyDevice});
  ready = true;
  if(window.desktop?.testMode)window.wildboundWorldsTest={
    inspect:()=>({ready,screen,world:game.localWorld?.id,errors:[...diagnosticErrors]}),
    open:()=>worldsUI.open(),
    get game(){return game;},
    get studio(){return designer?.playerStudio;},
    openStudio:()=>openStudio('Players'),
    openShadowEditor:()=>openStudio('Worlds'),
  };
  newLobby();
  reportStartupPhase('lobby ready');
  beginWarmup('lobby');
} catch (e) {
  $("loading").querySelector("p").textContent =
    "Could not load game assets. Restart the app.";
  window.wildboundBoot?.failLoading?.();
  console.error(e);
}

if (
  window.desktop?.testMode ||
  new URLSearchParams(location.search).has("tools")
) {
  const { installDebugTools } = await import("./src/debug-tools.mjs");
  window.wildboundPolishTest={
    get game(){return game;},set game(value){game=value;wireGame();},
    get profiles(){return profiles;},get assets(){return assets;},get renderer(){return renderer;},set renderer(value){renderer=value;},
    get playableLobby(){return playableLobby;},
    get screen(){return screen;},get paused(){return paused;},
    show,pause,resume,inputFrame,updateHud,persistSession,flushProgress,
    get heroUI(){return heroUI;},rememberSafePositions,recoverToSafety,
    saveState:()=>gameSaves.get(game)?.state,
  };
  installDebugTools({
    loadAuthoring,
    get drawPlayer() {
      return drawPlayer;
    },
    get fieldKit() {
      return fieldKit;
    },
    get metrics() {
      return metrics;
    },
    get Animator() {
      return Animator;
    },
    get assets() {
      return assets;
    },
    get RIG_SUBJECTS() {
      return RIG_SUBJECTS;
    },
    get DIRECTIONS() {
      return DIRECTIONS;
    },
    get directionVector() {
      return directionVector;
    },
    get game() {
      return game;
    },
    set game(value) {
      game = value;
    },
    get updateHud() {
      return updateHud;
    },
    get $() {
      return $;
    },
    get designer() {
      return designer;
    },
    set designer(value) {
      designer = value;
    },
    get Game() {
      return Game;
    },
    get wireGame() {
      return wireGame;
    },
    get renderer() {
      return renderer;
    },
    set renderer(value) {
      renderer = value;
    },
    get Renderer() {
      return Renderer;
    },
    get show() {
      return show;
    },
    get paused() {
      return paused;
    },
    set paused(value) {
      paused = value;
    },
    get boardPinned() {
      return boardPinned;
    },
    set boardPinned(value) {
      boardPinned = value;
    },
    get ITEM_ART_TYPES() {
      return ITEM_ART_TYPES;
    },
    get FINISH() {
      return FINISH;
    },
    get CENTER() {
      return CENTER;
    },
    get give() {
      return give;
    },
    get equip() {
      return equip;
    },
    get heroUI() {
      return heroUI;
    },
    get newLobby() {
      return newLobby;
    },
    get playableLobby() { return playableLobby; },
    get lobbyController() { return lobbyController; },
    get renderLobby() {
      return renderLobby;
    },
    get workshop() {
      return workshop;
    },
    set workshop(value) {
      workshop = value;
    },
    get replaceLionMotion() {
      return replaceLionMotion;
    },
    get defaultLionMotion() {
      return defaultLionMotion;
    },
    get MUSIC_TRACKS() {
      return MUSIC_TRACKS;
    },
    get selectedMusic() {
      return selectedMusic;
    },
    set selectedMusic(value) {
      selectedMusic = value;
    },
    get music() {
      return music;
    },
    get EVENTS() {
      return EVENTS;
    },
    get validateSprite() {
      return validateSprite;
    },
    get nameNewCharacter() {
      return nameNewCharacter;
    },
    get profiles() {
      return profiles;
    },
    get screen() {
      return screen;
    },
    set screen(value) {
      screen = value;
    },
    get keys() {
      return keys;
    },
    get mouse() {
      return mouse;
    },
    get convertRegion() {
      return convertRegion;
    },
    get previousPads() {
      return previousPads;
    },
    get inputFrame() {
      return inputFrame;
    },
    get startGame() {
      return startGame;
    },
    get Assets() {
      return Assets;
    },
    get renderRoster() {
      return renderRoster;
    },
    get heroRoot() {
      return heroRoot;
    },
    get count() {
      return count;
    },
    get Profiles() {
      return Profiles;
    },
    get saveSession() {
      return saveSession;
    },
    get restoreSession() {
      return restoreSession;
    },
    get creatures() {
      return creatures;
    },
    get playerMotion() {
      return playerMotion;
    },
    get replacePlayerMotion() {
      return replacePlayerMotion;
    },
    get projectPoint() {
      return projectPoint;
    },
    get poseAt() {
      return poseAt;
    },
    get lionMotion() {
      return lionMotion;
    },
  });
}

