import {normalizeForestSpiderBosses} from './forest-spider-boss-migration.mjs';
import {snapshotLeaguePlayer,snapshotLeagueActors} from './diagon-arena-league.mjs';
import {arenaPracticeSnapshotPlayer} from './diagon-arena-practice.mjs';
import {normalizeOlthoiSaves} from './olthoi-save-migration.mjs';
import {retireReedSharks} from './reed-shark-data.mjs';
import {normalizeVixenQueenSaves} from './forest-fox-habitat.mjs';
import {ensureOutfits} from './outfit-keeper.mjs';
import {hydrateHockeyChestLegacy} from './hockey-rink.mjs';
import {restoreWildLands, snapshotWildLands} from './wild-lands-session.mjs';
import {restoreCompartmentRiders} from './train-test.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
import {initializeBoundlessWorld,checkpointBoundlessWorld} from './boundless-world.mjs';
import {restoreFollowerControl} from './follower-control.mjs';
import { migrateEquipment, migrateLegacySupplies, refreshVitals } from "./items.mjs";
import { Game } from "./core.mjs";
import { snapshot } from "./rooms.mjs";
import { generateWorld } from "./world.mjs";
import { initHero } from "./adventure.mjs";
import {upgradeHouseFeatures} from './house-design.mjs';
import {alignOverlookGate,removeOverlookBorderTrees} from './overlook-maze-layout.mjs';
import {initLivingEcosystem} from './living-ecosystem.mjs';
import {restoreForestLandscape} from './forest-landscape.mjs';
import {cancelRobotRepair} from './storage-repair.mjs';
import {tickCharmStatuses} from './succubus-charm.mjs';
import {ensureOldWells} from './old-well.mjs';
import {houseKeepsWorld} from './house-victory.mjs';
import {upgradeCemeteryFeatures} from './graveyard-world.mjs';
import {trialState} from './expedition-trials.mjs';
import {migrateStationOwl,migrateEmporiumOwl} from './hunter-pets.mjs';
import {restoreMoonveilSanctuary} from './wild-runic-sanctuary.mjs';
import {restoreRelocatedMerlockCamps} from './wild-merlock-camps.mjs';
import {redwoodCheckpointPlayer,restoreRedwoodFooting} from './redwood-traversal.mjs';
import {expeditionPlayers,focusExpeditionLayer} from './expedition-player-layers.mjs';
import {retireLegacyBackyardSpawns} from './wild-biome-spawns.mjs';
import {discardStalledWildLandsLobs} from './imps.mjs';
import {ashenSnapshotPlayer,ashenSnapshotActors} from './ashen-duel.mjs';
import {hogwartsDuelMatch,hogwartsDuelSnapshotActors,hogwartsDuelSnapshotPlayer,inHogwartsDuellingFloor} from './hogwarts-duelling-rules.mjs';
// Tarot answers are transient conversation data; never persist an unfinished reading.
const omitTarotReading=p=>p.ui?.hogsmeadeNpc==='tavern-tarot-witch'?{...p,ui:null}:p;
export function saveSession(game) {
  if(game.trainTest?.persistent){
    const duel=inHogwartsDuellingFloor(game)&&hogwartsDuelMatch(game);
    const snapshotGame={...game,...snapshotLeagueActors(game),...hogwartsDuelSnapshotActors(game,duel),...ashenSnapshotActors(game,game.trainTest),
      players:expeditionPlayers(game).map(p=>redwoodCheckpointPlayer(game.trainTest,ashenSnapshotPlayer(hogwartsDuelSnapshotPlayer(snapshotLeaguePlayer(arenaPracticeSnapshotPlayer(p))),game.trainTest)))};
    const state=snapshot(snapshotGame);
    state.players=state.players.map(omitTarotReading);
    delete state.trainTest;
    state.house=null;
    return {version:1,state,wilds:snapshotWildLands(game.trainTest)};
  }
  checkpointBoundlessWorld(game);
  return { version: 1, state: snapshot({...game,...snapshotLeagueActors(game),players:(game.players||[]).map(p=>omitTarotReading(snapshotLeaguePlayer(arenaPracticeSnapshotPlayer(p))))}) };
}
function hydrateEncounterState(state) {
  if (state.eventActionRun instanceof Set) return;
  if (Array.isArray(state.eventActionRun)) {
    state.eventActionRun = new Set(state.eventActionRun.filter(Number.isInteger));
    return;
  }
  if (!state.eventActionRun && !state.event?.chain?.length) return;
  // Older JSON saves discarded Set entries. Actions already due on the
  // saved timeline must never grant their reward a second time.
  const chain = state.event?.chain ?? [];
  state.eventActionRun = new Set(chain.flatMap((action, index) => {
    const trigger = action.trigger || "start";
    return trigger === "start" ||
      trigger === "delay" && (Number(action.delay) || 0) <= (state.event.chainRuntime || 0)
      ? [index] : [];
  }));
}

export function restoreSession(saved) {
  if (
    saved?.version !== 1 ||
    !Array.isArray(saved.state?.players) ||
    saved.state.players.length < 1 ||
    saved.state.players.length > 6
  )
    throw Error("Invalid expedition save");
  const g = new Game(Math.random,{deferWorld:Boolean(saved.wilds)});
  Object.assign(g, saved.state);
  if (g.pocketConsole) {
    const { players, readyAt, ...placement } = g.pocketConsole;
    g.pocketConsole = { ...placement, players: new Map() };
  }
  hydrateEncounterState(g);
  for (const world of Object.values(g.houseWorlds?.worlds ?? {})) {
    delete world.trainAudio;
    hydrateEncounterState(world);
  }
  g.effects=(g.effects||[]).filter(f=>!f.swordPolish);
  g.portals=(g.portals||[]).filter(d=>!d.forestTravel);
  delete g.forestJourney;
  if(!saved.state.expeditionTrials){delete g.expeditionTrials;trialState(g);}
  migrateLegacySupplies(g.sharedStash);
  // World drops retain their original anchors; do not merge distant arrows.
  for(const item of g.loot||[])migrateLegacySupplies([item]);
  for(const a of g.arrows||[])a.ammoType='arrow';
  for(const e of g.enemies||[])delete e.iceArrowsLeft;
  g.arrowIcePatches=[];
  // Old automatic lion->tiger cosmetic rolls were mislabeled encounters.
  // True tiger actors and explicit authored sprite/rig overrides are untouched.
  for(const e of g.enemies||[])if(e.kind==='lion'&&e.skin==='tiger'&&!e.sprite&&!e.rigOverride)e.skin='lion';
  g.forestLandscape=null;
  if(g.house&&!g.house.temple)upgradeHouseFeatures(g.house);
  if (!saved.state.turnOrder) {
    g.turnOrder = g.players.map((p) => p.id);
    g.locked = true;
  }
  if (saved.state.openingBoard === undefined)
    g.openingBoard = !g.event && !g.players.some((p) => p.rolls > 0);
  g.explored = new Set(saved.state.explored || []);
  g.boundlessLoadedChunks=[];
  g.scenery =
    g.phase === "won"&&!houseKeepsWorld(g)
      ? []
      : saved.state.scenery || generateWorld(g.seed).scenery;
  if(!saved.wilds&&g.house&&!g.house.temple){
    alignOverlookGate(g.house);
    const oldTrees=g.house.trees?.slice()||[],removed=removeOverlookBorderTrees(g.house);
    if(removed.length){
      const gone=new Set(removed.map(t=>'yard:'+oldTrees.indexOf(t)));
      g.scenery=g.scenery.filter(t=>!gone.has(t.id)||!removed.some(r=>r.x===t.x&&r.y===t.y&&r.size===t.size));
    }
  }
  if(!saved.wilds&&(g.phase!=='won'||houseKeepsWorld(g)))restoreForestLandscape(g,saved.state.forestLandscapeVersion??0);
  for (const p of g.players) {
    const data = structuredClone(p);
    initHero(p);
    Object.assign(p, data);
    // Older saves carry the original 125 impulse and no gravity setting.
    // Restore the quick-rise, quick-fall player arc without changing custom
    // jump values on newer saves.
    if (p.jumpImpulse === undefined || p.jumpImpulse === 125 || p.jumpImpulse === 180 || p.jumpImpulse === 205) p.jumpImpulse = 230;
    if (p.jumpGravity === undefined || p.jumpGravity === 360 || p.jumpGravity === 720) p.jumpGravity = 1200;
    migrateEquipment(p);ensureOutfits(p);
    migrateEmporiumOwl(p);migrateStationOwl(p);
    if(p.field?.gardenManaWard!==undefined)refreshVitals(p);
    p.previousInput = {};
    p.charge = 0;clearSwordPolish(p);
    delete p.swordStrike;delete p.swordFacing;delete p.meleeFacing;delete p.queuedAttack;delete p.swordDash;delete p.swordDashRequested;p.swordChargeAim=false;p.swordHitPause=0;p.attack=0;
    p.ui = null;
    cancelRobotRepair(p);
    p.dashHeld = false;
  }
  if(saved.wilds){
    g.trainTest=restoreWildLands(saved.wilds);hydrateHockeyChestLegacy(g);
    focusExpeditionLayer(g);
    discardStalledWildLandsLobs(g);
    retireLegacyBackyardSpawns(g);
    restoreMoonveilSanctuary(g);
    restoreRelocatedMerlockCamps(g);
    restoreCompartmentRiders(g.trainTest,g.players);
    for(const p of g.players)if(p.redwoodTier||p.redwoodFall)restoreRedwoodFooting(g.trainTest,p);
  }
  else initializeBoundlessWorld(g);
  normalizeOlthoiSaves(g);
  normalizeForestSpiderBosses(g);
  for(const p of g.players)restoreFollowerControl(g,p);
  initLivingEcosystem(g);
  tickCharmStatuses(g,0);
  if(!saved.wilds){ensureOldWells(g);upgradeCemeteryFeatures(g);}
  retireReedSharks(g,true);
  if(g.stationOwls?.length)g.stationOwls=g.stationOwls.filter(a=>a.kind!=='snowy_owl'||a.owlVariant);
  normalizeVixenQueenSaves(g);
  return g;
}
