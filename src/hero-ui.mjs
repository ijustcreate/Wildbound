import {openControllerKeyboard} from './controller-keyboard.mjs';
import {mountUniversalDialogue,dialogueFooter,dialoguePanelBox,dialogueDimensions,universalDialoguePanel,captureDialogueRead,restoreDialogueRead,revealDialogueChoice} from './universal-dialogue.mjs';
import {multiplayerViewMode} from './multiplayer-view-setting.mjs';
import {isVictoryStorage,victoryGridPage} from './victory-chest-ui.mjs';
import {outfitTabs,outfitPreview,drawOutfitDialogue,drawOutfitEditor} from './outfit-ui.mjs';
import {drawWhaleRoom} from './whale-art.mjs';
import {gazettePrint} from './quidditch-gazette.mjs';
import {drawTreasurePanel} from './treasure-panel.mjs';
import {rollText,tierName} from './items.mjs';
import {installInventoryPointerDrag} from './inventory-pointer-drag.mjs';
import {getGamepads} from './gamepads.mjs';
import {tooltipPlacement} from './inventory-tooltip-layout.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {beginParticleFrame} from './particles.mjs';
import {drawRoomVending} from './vending-art.mjs';
import {drawOutfitKeeper} from './outfit-keeper-art.mjs';
import {OUTFIT_BENCH} from './outfit-keeper-station.mjs';
import {locationMarker} from './location-designs.mjs';
import {drawRoomVillagerFollowers} from './villager-followers-render.mjs';
import {drawDeathSteps} from './death-steps.mjs';
import {drawTempleRoom} from './temple.mjs';
import {isSharedWorldRoom} from './room-windows.mjs';
import {drawWetDrips} from './wet-weather.mjs';
import {drawBansheeSteps} from './banshee-steps.mjs';
import {merchantPanel} from './merchant-ui.mjs';
import {npcDialoguePanel,drawNpcDialoguePortraits} from './npc-dialogue-ui.mjs';
import {createPortableLibraryReader,handheldReaderChrome} from './portable-library-reader.mjs';
import {libraryPage,libraryBookmark,libraryReadingMode,closeLibraryReader,libraryState} from './library-loans.mjs';
import {measureForgeRows} from './saber-forge-navigation.mjs';
import {getNpcQuestRevision} from './npc-quest-data.mjs';
import {quiverType} from './quiver.mjs';
import { bagAccepts, storeInBag, takeFromBag } from './inventory-containers.mjs';
import {GEAR_SETS,setProgress,socketCount,gearStat,RARITIES,relicBagBonuses,refreshVitals} from './items.mjs';
import {drawSocketWorkshop} from './socket-workshop.mjs';
import {salvageYield,salvageReason,salvageProgress} from './salvage.mjs';
import {inventoryToolbar} from './inventory-toolbar.mjs';
import {guardInventoryKeys,inventoryPetCareAvailable} from './inventory-input.mjs';
import {storagePortalsInScene} from './storage-portals.mjs';
import {companionMenuIcon,openPetCare} from './hunter-pet-ui.mjs';
import {planPlayerPanels,openPlayArea,centeredPopupBox,fitPanePanel} from './player-panel-layout.mjs';
import {Animator} from './animation.mjs';
import {drawOldWellRoom,wellForPlayer,WELL_TITLE} from './old-well.mjs';
import {fitUndergroundCanvas} from './underground-view.mjs';
import {drawRoomSpellEffects} from './room-spell-effects.mjs';
import { compareItem, itemStatDelta, canAccess, protectedItem } from "./field-systems.mjs";
import { controllerButtonNames, controllerFamily, CONTROLLER_NAMES } from "./controls.mjs";
import { chestName } from "./items.mjs";
import { ROOM_STATIONS,storageChestPoints } from "./shops.mjs";
import { drawStorageRobot, drawRobotPortrait } from "./robot-art.mjs";
import {controlledUnit} from './controlled-unit.mjs';
import {creatureRenderSize} from './render-settings.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {drawWizardCardPortrait,wizardCardCollectionPopup} from './wizard-card-ui.mjs';
import {wizardCardCount} from './wizard-card-collection.mjs';
import {WIZARD_CARDS} from './wizard-album.mjs';
import {quidditchRecord,QUIDDITCH_CUP_TIERS,earnedQuidditchCups} from './quidditch-records.mjs';
import {paintActorAO,paintAmbientContact,paintAORoomRim} from './ambient-occlusion.mjs';
import {drawStorageBackdrop,drawStorageChest,drawStorageLight,drawStorageDust} from './storage-art.mjs';
import {storageVisualActor,nearbyStorageChest} from './storage-room.mjs';
import {storageRoomLoot} from './room-loot-data.mjs';
import {roomScavengerView} from './room-loot-scavengers.mjs';
import {drawRoomLootItem,drawRoomScavengers,nearbyRoomLoot,roomLootPrompt} from './room-loot.mjs';
import {privateStorageRoom,storageRoomRepresentative,storagePanelBox,storageRoomCamera,STORAGE_VIEW} from './storage-view.mjs';
import {robotOnline,nearStorageRobot,ROBOT_REPAIR_SECONDS} from './storage-repair.mjs';
import { drawPortal } from "./portal-art.mjs";
import { shopPanel, drawVending } from "./shop-ui.mjs";
import {robotBuybackIndices,robotStockPage} from "./robot-shop.mjs";
import { defaultPlayerMotion, drawPlayer } from "./player-motion.mjs";
import { ITEMS, SLOTS, count, itemKind, itemStats, sellValue } from "./items.mjs";
import { drawItem } from "./item-art.mjs";
import {HOVER_BRIEFCASE,hasHoverFuel,paintMuseumRelic} from './museum-relic-items.mjs';
import {stolenHeartName} from './stolen-heart.mjs';
import {cleanSaberName} from './saber-forge-data.mjs';
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function itemDisplayName(item,def){
 if(item?.type==='gold')return 'Gold';
 if(def?.wizardCardCollection)return `${def.name} · ${wizardCardCount(item)} / ${WIZARD_CARDS.length}`;
 return (item?.type?.startsWith('sister_saber_')&&cleanSaberName(item.roll?.customName))||stolenHeartName(item)||def?.name||'Empty slot';
}
function drawQuidditchBoardPortrait(canvas,game,player,animator){
 if(!canvas||!animator)return;
 const frame=gazettePrint(player,animator,performance.now()/1000);
 canvas.getContext('2d').drawImage(frame,0,0);
}
function liveControllerFamily(player) {
  if (player?.device?.startsWith('pad:')) {
    const index = Number(player.device.slice(4));
    const pad = Array.from(getGamepads() || []).find(item => item?.index === index);
    if (pad) return controllerFamily(pad);
  }
  return player?.controllerFamily || 'generic';
}
// The SCRAP-9 merchant uses its own six-column slot grid rather than the
// inventory storage sheet. Its selected item is an inspection target even in
// the private storage scene, and scrolled-away items must not leave stale tips.
const robotSelectedItem=panel=>panel.querySelector('.robot-item-slot.selected');
function hideRobotTooltip(panel){
  const tip=panel.querySelector('.item-tooltip');if(tip)tip.hidden=true;
  panel.tooltipAnchor?.removeAttribute('aria-describedby');panel.tooltipAnchor=null;
}
function robotTooltipSlotVisible(panel,button){
  if(!panel.contains(button))return false;
  const r=button.getBoundingClientRect(),p=panel.getBoundingClientRect();
  const grid=button.closest('.robot-backpack-slots,.robot-buyback-slots');
  const q=grid?.getBoundingClientRect()||p;
  return Math.min(r.right,p.right,q.right)>Math.max(r.left,p.left,q.left)&&
    Math.min(r.bottom,p.bottom,q.bottom)>Math.max(r.top,p.top,q.top);
}
// Ordinary loot is a short, owned task. On the solo native 3:2 display
// let that modal use the viewport instead of the desktop HUD's short rail.
// Keep reusable storage, starter, victory and party panes on their own paths.
export function handheldSoloLoot(game,p){
  if(globalThis.wildboundHandheld?.enabled!==true||game.players.length!==1||!p?.ui)return false;
  const storage=p.ui.storage;
  return storage!=null&&!Number.isInteger(storage)&&!['shared','starter','bank-lockbox'].includes(storage)&&!isVictoryStorage(storage)&&!!game.storageFor(p);
}
export class HeroUI {
  constructor(root) {
    this.root = root;
    installInventoryPointerDrag(root);
    this.panels = new Map();
    this.panelAnchors = new Map();
    this.splitPanes = new Map();
    const refreshTips=()=>{for(const panel of this.panels.values()){const anchor=panel.tooltipAnchor||panel.lastTooltipAnchor;if(panel.contains(anchor))anchor.showItemTooltip?.();}};
    globalThis.addEventListener?.('keydown',event=>{
      if(document.querySelector('dialog[open]'))return;
      if(!root.isConnected)return;
      const panels=[...this.panels.values()].filter(panel=>panel.hero?.ui);
      if(event.key==='Alt'&&!event.repeat){
        const panel=panels.find(panel=>panel.contains(panel.tooltipHover))||panels.find(panel=>panel.contains(panel.tooltipFocus))||
          panels.find(panel=>panel.classList.contains('scrap-shop')&&panel.contains(panel.tooltipAnchor));
        if(!panel)return;
        event.preventDefault();event.stopImmediatePropagation();this.tooltipAlt=true;this.tooltipAltOwner=panel.hero.id;refreshTips();
      }
      if(event.key==='Escape'&&(this.tooltipAlt||panels.some(panel=>panel.tooltipExpanded))){
        event.preventDefault();event.stopImmediatePropagation();this.tooltipAlt=false;for(const panel of panels)panel.tooltipExpanded=false;refreshTips();
      }
    },true);
    globalThis.addEventListener?.('keyup',event=>{if(event.key==='Alt'){this.tooltipAlt=false;refreshTips();}},true);
    globalThis.addEventListener?.('blur',()=>{this.tooltipAlt=false;refreshTips();});
    root.addEventListener('keydown',guardInventoryKeys,true);
    // Storage slots can be replaced when selection changes while the pointer
    // remains over the same screen position. Reconcile on movement so the new
    // slot still gets its hover details even if pointerenter had no new target.
    root.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch')return;
      const button=event.target.closest?.('.hero-panel.chest-redesign .storage-slots button[data-mode],.hero-panel.inventory-workbench button[data-mode],.hero-panel.scrap-shop .robot-item-slot[data-mode]');
      if(!button?.showItemTooltip)return;
      const panel=button.closest('.hero-panel');
      if(panel.tooltipHover===button&&!panel.querySelector('.item-tooltip')?.hidden)return;
      panel.tooltipHover=button;
      button.showItemTooltip?.();
    },{passive:true});
    // A compact robot backpack can scroll independently of the shop. Track the
    // visible slot rather than keeping a detached tooltip at its old position.
    root.addEventListener('scroll',event=>{
      const target=event.target;if(target.closest?.('.item-tooltip'))return;
      const phone=target.closest?.('.hero-panel.portrait-inventory');
      if(phone&&target.matches('.storage-layout')){
        const anchor=phone.tooltipAnchor,tip=phone.querySelector('.item-tooltip');
        if(anchor&&tip&&!tip.hidden&&phone.contains(anchor)){const r=anchor.getBoundingClientRect(),v=target.getBoundingClientRect();if(r.top<v.top||r.bottom>v.bottom)tip.hidden=true;else anchor.showItemTooltip?.();}
        return;
      }
      const panel=target.closest?.('.hero-panel.scrap-shop');
      if(!panel||!panel.hero?.ui||panel.hero.ui.split)return;
      const anchor=[panel.tooltipHover,panel.tooltipFocus,robotSelectedItem(panel)]
        .find(slot=>slot?.showItemTooltip&&robotTooltipSlotVisible(panel,slot));
      if(anchor)anchor.showItemTooltip();else hideRobotTooltip(panel);
    },{capture:true,passive:true});
  }
  controllerText(game, p) {
    if (p.device === 'keyboard') return { accept:'Enter', collect:'2', close:'Esc', select:'Arrows', tabs:'Tab' };
    const names = controllerButtonNames(liveControllerFamily(p));
    return { accept:names[0], collect:names[3], close:names[1], select:'D-pad', tabs:`${names[4]} / ${names[5]}` };
  }
  itemTooltip(panel, button, game, p, item) {
    const def = ITEMS[item?.type];
    if (!def) return;
    const show = () => {
      const robot=panel.classList.contains('scrap-shop');
      if(robot&&!robotTooltipSlotVisible(panel,button)){
        panel.tooltipOffscreen=button;hideRobotTooltip(panel);return;
      }
      if(robot)panel.tooltipOffscreen=null;
      let tip = panel.querySelector('.item-tooltip');
      if (!tip) { tip = el('div', null, 'item-tooltip'); panel.append(tip); }
      if(p.ui?.carry||(p.ui?.socket||p.ui?.bag||p.ui?.split||p.ui?.wizardCards)&&!button.closest('.inventory-popover')){tip.hidden=true;panel.tooltipExpanded=false;if(this.tooltipAltOwner===p.id)this.tooltipAlt=false;return;}
      panel.tooltipAnchor?.removeAttribute('aria-describedby');
      panel.tooltipAnchor=button;panel.lastTooltipAnchor=button;
      const expanded=!!(panel.tooltipExpanded||(this.tooltipAlt&&this.tooltipAltOwner===p.id));
      tip.classList.toggle('tooltip-compact',!expanded);tip.classList.toggle('tooltip-expanded',expanded);
      const toggle=panel.querySelector('.inventory-details-toggle');if(toggle){toggle.disabled=false;toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'Less':'Details';}
      tip.id=`item-tooltip-${p.id}`;
      tip.setAttribute('role','tooltip');
      button.setAttribute('aria-describedby',tip.id);
      const name=el('strong',itemDisplayName(item,def),'item-name');
      name.style.color=RARITIES[def.rarity]||RARITIES.common;
      tip.replaceChildren(name);
      if(def.slot)tip.append(el('p',[tierName(def.rarity),rollText(item)].filter(Boolean).join(' · '),'item-tooltip-base'));
      if (def.description) tip.append(el('p', def.description,item.type==='toy_train'?'placement-rule':''));
      if (button.dataset.tooltipExtra) tip.append(el('p',button.dataset.tooltipExtra,'item-tooltip-price'));
      const stats = el('div', null, 'item-tooltip-stats');
      const base = itemStats(item.type);
      if(item.type==='relic_bag'){
        stats.append(el('strong',p.inventory.includes(item)?'Active reliquary bonuses':'Bonuses when carried'));
        const labels={armor:'Armor',punch:'Fists',magnet:'Loot reach',rootResist:'Root resistance',poisonResist:'Poison resistance',maxHp:'Health',maxMana:'Mana',manaRegen:'Mana regen',hpRegen:'Health regen',speedBonus:'Move speed'},bonuses=Object.entries(relicBagBonuses(item));
        for(const [key,value]of bonuses)stats.append(el('span',(labels[key]||key.replace(/[A-Z]/g,c=>' '+c.toLowerCase()))+(/Resist$/.test(key)?'':(value>0?' +':' ')+(key==='speedBonus'?Math.round(value*100)+'%':Number(value.toFixed(4)))),'item-tooltip-base'));
        if(!bonuses.length)stats.append(el('span','No relic bonuses yet.','item-tooltip-muted'));
        stats.append(el('span',(item.contents||[]).filter(Boolean).length+' / '+def.bag.slots+' slots · Use a relic to store it; Use a bag item to take it out.','item-tooltip-muted'));
      }
      if (base) stats.append(el('span', base, 'item-tooltip-base'));
      for (const delta of itemStatDelta(p, item.type,item.sockets,item.roll)) {
        const sign = delta.value > 0 ? '+' : '';
        stats.append(el('span', `${delta.label} ${sign}${delta.value}  (${delta.current} → ${delta.next})`, delta.value > 0 ? 'stat-up' : 'stat-down'));
      }
      if (!stats.children.length) stats.append(el('span', 'No equipment stat change', 'item-tooltip-muted'));
      tip.append(stats);
      if(button.dataset.mode==='pack'&&salvageYield(item.type,item).length){
        tip.append(el('p','Hold '+(p.device==='keyboard'?'V':controllerButtonNames(liveControllerFamily(p))[7])+' for 1.25 seconds to salvage.','item-tooltip-salvage'));
      }
      if (def.set && GEAR_SETS[def.set]) {
        const set = setProgress(p, def.set), checklist = el('section', null, 'item-tooltip-set');
        checklist.append(el('strong', `${set.name} · ${set.count}/${set.checks.length}`));
        for (const part of set.checks)
          checklist.append(el('div', (part.equipped ? '✓ ' : '○ ') + part.ids.map(id => ITEMS[id].name).join(' / '), part.equipped ? 'set-active' : 'set-missing'));
        if (set.threeText) checklist.append(el('p', '3 pieces · ' + set.threeText, set.count >= 3 ? 'set-active' : 'set-missing'));
        if(set.twoText)checklist.append(el('p','2 pieces · '+set.twoText,set.count>=2?'set-active':'set-missing'));
        checklist.append(el('p', 'Complete · ' + set.fullText, set.complete ? 'set-active' : 'set-missing'));
        tip.append(checklist);tip.append(el('small',set.name+' · '+set.count+'/'+set.checks.length+' pieces','item-tooltip-set-summary'));
      }
      // SCRAP-9 has no inventory Details toggle. Keep the keyboard hold-Alt
      // hint, but don't advertise a non-existent action on touch/controller.
      if(!robot||expanded||p.device==='keyboard'&&!document.body.classList.contains('touch-input-enabled'))
        tip.append(el('small',expanded?(robot?'Escape: compact view':'Escape / Less: compact view'):robot?'Hold Alt for details':'Details'+(p.device==='keyboard'?' · hold Alt':''),'item-tooltip-hint'));
      tip.hidden = false;
      const r = button.getBoundingClientRect(), pr = panel.getBoundingClientRect();
      const scale=pr.width/panel.offsetWidth||1;
      const panelWidth=panel.clientWidth,panelHeight=panel.clientHeight;
      const local=rect=>({x:(rect.left-pr.left)/scale-panel.clientLeft,y:(rect.top-pr.top)/scale-panel.clientTop,w:rect.width/scale,h:rect.height/scale});
      const anchor=local(r);
      const protectedSelector=robot
        ?'.robot-actions,:scope>header,.shop-wallet,.robot-intro,.robot-backpack>button,.robot-buyback>header,.robot-item-slot:not(.empty-slot),button[data-action="close"]'
        :panel.classList.contains('inventory-workbench')
          ?'.inventory-progress-row,.inventory-selection,.current-inventory-actions,.inventory-help'
          :'.item-grid,.paper-doll,.inventory-character,.current-inventory-actions,.storage-popup-actions';
      const protectedAreas=[...panel.querySelectorAll(protectedSelector)].map(node=>({
        ...local(node.getBoundingClientRect()),weight:robot?(node.matches('.robot-actions,button[data-action="close"]')?16:node.matches(':scope>header,.shop-wallet,header')&&!node.closest('.robot-buyback')?12:node.matches('.robot-backpack>button,.robot-buyback>header')?6:node.matches('.robot-item-slot')?3:1):node.matches('.current-inventory-actions,.inventory-progress-row')?4:1,
      }));
      // Keep the merchant's title and balance available even when the
      // backpack is crowded. Score positions in the space beneath the header.
      const topReserve=robot?Math.max(0,...[...panel.querySelectorAll(':scope>header,.shop-wallet')].map(node=>{const box=local(node.getBoundingClientRect());return box.y+box.h+4;})):0;
      const reserved=topReserve<panelHeight-80?topReserve:0;
      const placement=tooltipPlacement({width:panelWidth,height:panelHeight-reserved,tipWidth:tip.offsetWidth,tipHeight:tip.offsetHeight,anchor:{...anchor,y:anchor.y-reserved},protectedAreas:protectedAreas.map(box=>({...box,y:box.y-reserved}))});
      placement.y+=reserved;
      tip.style.left=(placement.x+(robot?panel.scrollLeft:0))+'px';
      tip.style.top=(placement.y+(robot?panel.scrollTop:0))+'px';
      tip.classList.toggle('tooltip-above',placement.side==='top');
      tip.dataset.side=placement.side;
      tip.style.setProperty('--tether-x',Math.max(4,Math.min(placement.w-4,anchor.x+anchor.w/2-placement.x))+'px');
      tip.style.setProperty('--tether-y',Math.max(4,Math.min(placement.h-4,anchor.y+anchor.h/2-placement.y))+'px');
    };
    const reconcile = () => {
      const selected=panel.classList.contains('scrap-shop')?robotSelectedItem(panel):p.device!=='keyboard'&&panel.querySelector('.storage-sheet.active .selected');
      const anchor=panel.contains(panel.tooltipHover)?panel.tooltipHover:panel.contains(panel.tooltipFocus)?panel.tooltipFocus:(panel.tooltipExpanded||(this.tooltipAlt&&this.tooltipAltOwner===panel.hero?.id))&&panel.contains(panel.lastTooltipAnchor)?panel.lastTooltipAnchor:selected;
      if(anchor?.showItemTooltip)anchor.showItemTooltip();
      else {const tip=panel.querySelector('.item-tooltip');if(tip)tip.hidden=true;panel.tooltipAnchor?.removeAttribute('aria-describedby');panel.tooltipAnchor=null;}
    };
    button.addEventListener('pointerenter', () => {panel.tooltipHover=button;show();}, { passive:true });
    button.addEventListener('pointerleave', () => {if(panel.tooltipHover===button)panel.tooltipHover=null;reconcile();}, { passive:true });
    button.addEventListener('focus', () => {panel.tooltipFocus=button;show();});
    button.addEventListener('blur', () => {if(panel.tooltipFocus===button)panel.tooltipFocus=null;reconcile();});
    button.showItemTooltip=show;
  }
  draw(game, renderer, onlyId = null) {
    const wanted = new Set();
    // Physical reading is a hand-held object, not an inventory rail. Use the entire safe viewport only for the solo reader.
    const soloReader=game.players.length===1&&game.players[0]?.ui?.shop==='library-read';
    const soloPhysical=soloReader&&game.players[0]?.ui?.libraryMode!=='ereader';
    const soloHandheldReader=soloReader&&handheldReaderChrome(globalThis.innerWidth,globalThis.innerHeight);
    this.root.classList.toggle('physical-reader-expanded',soloPhysical||soloHandheldReader);
    this.root.classList.toggle('h700-reader-expanded',soloHandheldReader);
    this.root.classList.toggle('handheld-loot-expanded',handheldSoloLoot(game,game.players[0]));
    this.drawStorageBackdrops(game,renderer,onlyId);
    // Rooms are rendered by the main game canvas now. HeroUI only owns actual
    // inventory/shop panels, so underground spaces no longer become a small
    // secondary map card.
    // Room-only overlays (notably the lobby's private storage portal) must
    // participate in layout just like inventory dialogs. Otherwise they are
    // created but never receive `place()`, leaving the panel at its tiny CSS
    // fallback dock on the left edge.
    const open = game.players.filter((p) => (onlyId === null || p.id === onlyId) && (p.ui || p.room&&p.room!=='whale-stomach'&&!isSharedWorldRoom(game,p)&&(onlyId!==null||storageRoomRepresentative(game,p))));
    let layoutChanged = false;
    for (const p of game.players) {
      if (onlyId !== null && p.id !== onlyId) continue;
      if (!p.ui && (!p.room||p.room==='whale-stomach'||isSharedWorldRoom(game,p))) continue;
      if(onlyId===null&&!p.ui&&!storageRoomRepresentative(game,p))continue;
      wanted.add(p.id);
      if(p.ui)p.ui.ownerDevice??=p.device;
      let panel = this.panels.get(p.id);
      if (!panel) {
        panel = el("section", null, "hero-panel");
        panel.dataset.ownerDevice=p.device;
        this.root.append(panel);
        this.panels.set(p.id, panel);
      }
      panel.dataset.ownerDevice=p.ui?.ownerDevice??p.device;
      panel.classList.toggle('twilight-reality-panel',inTwilightReality(game,p));
      if(p.ui?.petCareRequested&&!p.device.startsWith('net:')&&!document.querySelector('dialog[open]')){
        delete p.ui.petCareRequested;
        openPetCare(game,p,{ownerDevice:panel.dataset.ownerDevice,returnFocus:()=>panel.querySelector('.inventory-pet-launch')});
      }
      const focus = panel.contains(document.activeElement)
        ? document.activeElement.dataset.action
        : null;
      const portal = game.portals.find((door) => door.id === p.room);
      const touchStorage=!!p.ui&&!p.room&&p.device==='keyboard'&&document.body.classList.contains('touch-input-enabled');
      const lobbyStorage=document.body.dataset.screen==='lobby';
      const ownStorage=touchStorage&&(lobbyStorage?game.portals.filter(door=>door.lobby):storagePortalsInScene(game)).some(door=>door.owner===p.id&&door.closing==null);
      panel.classList.toggle('private-storage-room',!!(p.room&&!p.ui&&portal&&!portal.oldWell&&!portal.temple&&!portal.whale));
      const owner = game.players.find((q) => q.id === portal?.owner);
      const controlled=p.ui?.shop==='outfit'?null:controlledUnit(game,p);
      if(p.ui&&game.storageFor(p)&&!p.ui.loot){
        const first=game.storageFor(p).findIndex(Boolean);
        const carried=p.ui.storage==='shared'&&first<0?p.inventory.findIndex(Boolean):-1;
        Object.assign(p.ui,{loot:true,panel:carried>=0?'pack':'chest',index:Math.max(0,first,carried)});
      }
      const signature = [
        game.uiRevision || 0,
        p.name,
        p.device,
        controlled?.id,controlled?.name,controlled?.kind,
        liveControllerFamily(p),
        p.level,
        p.xp,
        count(p,'arrow'),
        p.coins,
        p.room,
        owner?.robotRepaired,
        p.ui?.panel,
        p.ui?.index,
        !!p.ui?.petCareSelected,
        touchStorage,ownStorage,
        p.ui?.storage,p.ui?.chestTitle,JSON.stringify(p.ui?.worldChest||null),owner?.chestNames?.join('|'),!!p.ui?.chestRename,p.ui?.chestRenameFocus,p.ui?.chestRename?.focus,
        p.ui&&game.storageFor(p)?JSON.stringify([p.inventory,game.storageFor(p),canAccess(game,p,true),canAccess(game,p,false)]):'',
        p.activeOutfit,p.outfits?.map(o=>[o.name,o.unlocked]).flat().join("|"),p.ui?.outfitIndex,p.ui?.outfitFocus,p.ui?.outfitGearIndex,p.ui?.outfitPackIndex,p.ui?.outfitActionIndex,p.ui?.outfitConfirm,p.ui?.outfitRenaming,p.ui?.outfitSwitchFocus,p.ui?.outfitSwitchIndex,p.outfitVisualRevision,
        p.ui?.shop,
        p.ui?.shop==='treasure'?JSON.stringify([p.ui.mode,p.ui.confirm,p.ui.slot,p.ui.gearKey,p.inventory,p.field?.favorites,game.trainTest?.homeChest,game.trainTest?.wildExploration?.opened?.size,game.trainTest?.treasureHistory?.wins]):'',
        p.ui?.shop==='npc-dialogue'?JSON.stringify([getNpcQuestRevision(),p.ui.npcId,p.ui.node,p.ui.offerBranch,p.ui.revision,p.ui.libraryShelf,p.ui.librarySelected,p.ui.libraryLore,p.npcQuests,p.inventory,p.equipment,p.appearance]):'',
        p.ui?.robotView,p.ui?.robotIndex,
        p.ui?.vendingView,p.ui?.vendingOrderId,
        p.ui?.shop==='robot'?JSON.stringify([p.inventory,owner?.robotStock]):'',
        p.ui?.shop==='merchant'?JSON.stringify([p.inventory,p.field?.favorites]):'',
        p.ui?.quidditchBoard?JSON.stringify([p.ui.tab,p.ui.selection,quidditchRecord(p)]):'',
        p.ui?.notice,
        p.ui&&!p.ui.shop?salvageReason(p):'',
        p.ui?.tab,
        p.ui?.page,game.merchant?.revision,
        JSON.stringify(p.ui?.carry||null),
        JSON.stringify(p.ui?.split || null),
        JSON.stringify(p.ui?.bag || null),
        JSON.stringify(p.ui?.wizardCards || null),
        p.ui?JSON.stringify((p.inventory||[]).filter(i=>i?.type==='relic_bag')):'',
        game.phase, game.environment,
        JSON.stringify(p.ui?.socket||null),
        (p.vendingOrders || []).map((o) => o.ready).join(","),
        portal?.closing == null ? "" : Math.ceil(portal.closing),
        portal?.oldWell?Math.hypot(p.roomX-portal.well.exit.x,p.roomY-portal.well.exit.y)<36:'',
      ].join("|");
      this.preview(panel, p, game.time,game);
      if(p.ui?.wizardCards)drawWizardCardPortrait(panel.querySelector('.wizard-card-portrait'),performance.now()/1000);
      const repairProgress=panel.querySelector('.robot-repair-progress');
      if(repairProgress){const progress=(p.robotRepair?.progress||0)/ROBOT_REPAIR_SECONDS;repairProgress.style.setProperty('--repair-progress',progress*100+'%');repairProgress.setAttribute('aria-valuenow',String(Math.round(progress*100)));}
      panel.querySelectorAll('.salvage-ring').forEach(r=>{const progress=salvageProgress(p);r.style.setProperty('--salvage-fill',progress*360+'deg');r.setAttribute('aria-valuenow',String(Math.round(progress*100)));});
      // Keep interactive nodes alive between pointerdown and pointerup.
      // Recreating buttons every animation frame prevents native clicks.
      if ((p.ui?.shop==='library-read'?panel.portableReaderUi===p.ui&&panel.portableReader?.active:panel.uiSignature===signature) && panel.hero === p) {
        const canvas = panel.querySelector("canvas.room-view");
        if (canvas) this.room(canvas, game, p, portal, renderer);
        if (p.ui?.shop === "vending")
          drawVending(panel.querySelector(".vending-canvas"), game, p);
        drawRobotPortrait(panel.querySelector(".robot-portrait"), game.time);
        if(p.ui?.quidditchBoard)drawQuidditchBoardPortrait(panel.querySelector('.quidditch-board-portrait'),game,p,renderer?.animator||(this.roomAnimator||=new Animator()));
        if(p.ui?.shop==='npc-dialogue')drawNpcDialoguePortraits(panel,game,p,renderer?.animator||(this.roomAnimator||=new Animator()));
        continue;
      }
      if(panel.portableReader&&panel.portableReaderUi!==p.ui){panel.portableReader.destroy();delete panel.portableReader;delete panel.portableReaderUi;}
      panel.uiSignature = signature;
      const robotSelection=p.ui?.shop==='robot'?':'+p.ui.robotView+':'+p.ui.robotIndex:'';
      const selectionKey=p.ui?`${p.ui.panel}:${p.ui.index}:${p.ui.vendingView}:${p.ui.vendingOrderId}:${!!p.ui.petCareSelected}${robotSelection}:${p.ui.outfitFocus}:${p.ui.outfitIndex}:${p.ui.outfitGearIndex}:${p.ui.outfitPackIndex}:${p.ui.outfitActionIndex}:${p.ui.outfitSwitchFocus}:${p.ui.outfitSwitchIndex}`:'';
      panel.revealSelection=panel.selectionKey!==undefined&&panel.selectionKey!==selectionKey;
      panel.selectionKey=selectionKey;
      layoutChanged = true;
      panel.hero = p;panel.inventoryGame=game;
      panel.dataset.environment = game.phase === 'lobby' ? 'lobby' : p.room ? 'temple' : game.generatedEnvironment || game.environment || 'forest';
      panel.classList.toggle(
        "storage-session",
        !!(p.ui && p.ui.shop !== "vending" && p.ui.shop !== 'npc-dialogue'),
      );
      panel.classList.toggle("vending-panel", p.ui?.shop === "vending");
      panel.classList.toggle('treasure-window',p.ui?.shop==='treasure');
      panel.classList.toggle("merchant-session", p.ui?.shop === "merchant");
      panel.dialogueReadRestore=captureDialogueRead(panel);
      panel.classList.remove('universal-dialogue-panel','ud-rich','ud-travel','ud-twilight','ud-narrow','ud-touch','ud-measuring');
      panel.classList.toggle('npc-dialogue-session',p.ui?.shop==='npc-dialogue');
      panel.classList.toggle('portable-library-session',p.ui?.shop==='library-read');
      panel.classList.toggle('physical-library-session',p.ui?.shop==='library-read'&&p.ui.libraryMode!=='ereader');
      panel.classList.toggle('tarot-session',p.ui?.shop==='npc-dialogue'&&!!p.ui.tarot);
      panel.classList.toggle('saber-forge-session',p.ui?.shop==='npc-dialogue'&&!!p.ui.forge);
      panel.classList.toggle('inventory-redesign', !!p.ui && !p.ui.quidditchBoard && !p.ui.shop);
      panel.classList.toggle('victory-loot-session', p.ui?.storage === 'victory');
      panel.classList.toggle('victory-chest-ui',isVictoryStorage(p.ui?.storage));
      panel.classList.toggle('victory-prize-ui',p.ui?.shop==='treasure'&&p.ui?.mode==='prizes');
      panel.classList.toggle('tv-victory-loot',p.ui?.storage==='tv-victory');
      panel.classList.toggle('shared-stash-session',p.ui?.storage==='shared');
      panel.classList.toggle('starter-chest-session',p.ui?.storage==='starter');
      panel.classList.toggle('loot-popup',!!game.storageFor(p));
      panel.classList.toggle('chest-redesign',!!game.storageFor(p));
      panel.classList.toggle('handheld-loot-only',handheldSoloLoot(game,p));
      panel.classList.toggle('socket-session',!!p.ui?.socket);
      panel.classList.toggle('inventory-workbench',!!p.ui&&!p.ui.quidditchBoard&&!p.ui.shop&&!p.ui.socket&&!game.storageFor(p));
      panel.classList.toggle('scrap-shop',p.ui?.shop==='robot');
      panel.classList.toggle('storage-shop',!!(privateStorageRoom(game,p)&&['robot','robot-intro','vending'].includes(p.ui?.shop)));
      panel.classList.toggle('robot-intro-session',p.ui?.shop==='robot-intro');
      panel.classList.toggle('outfit-keeper',p.ui?.shop==='outfit'||p.ui?.shop==='outfit-intro');
      panel.classList.toggle('outfit-dialogue-stage',p.ui?.shop==='outfit-intro');
      panel.classList.toggle('vending-refresh',p.ui?.shop==='vending');
      panel.classList.toggle('quidditch-board-session',!!p.ui?.quidditchBoard);
      // Selection changes rebuild the inventory contents. Keep the close
      // control attached so a touch in progress still reaches the same button.
      const existingClose=panel.closeButton;
      const oldInventoryScroll=panel.classList.contains('portrait-inventory')?(panel.querySelector('.storage-layout')?.scrollTop||0):0;
      for(const child of Array.from(panel.childNodes))if(child!==existingClose)child.remove();
      const addHeader=(...nodes)=>existingClose?existingClose.before(...nodes):panel.append(...nodes);
      panel.style.borderColor = p.color;
      const head = el(
        "header",
        controlled?`${controlled.name||controlled.kind} · CONTROLLED UNIT`:panel.classList.contains('inventory-workbench')?`${p.name} · LV ${p.level}`:p.name +
          " · " +
          (p.ui?.shop === "merchant" ? "TRADING POST" : p.ui?.storage === "victory" ? "VICTORY SPOILS" : wellForPlayer(game,p)?(wellForPlayer(game,p).mausoleum?'MAUSOLEUM CRYPT':WELL_TITLE.toUpperCase()):p.room === "whale-stomach" ? "INSIDE THE WHALE" : p.room === "temple-rain-crown" ? "RAIN CROWN" : p.room === "temple-upper" ? "ECHO ARCHIVE" : p.room ? "THE BETWEEN" : "BACKPACK") +
          " · LV " +
          p.level,
      );
      const progressRow=el('div','','inventory-progress-row');
      const xp=el('div','','inventory-xp'),needed=Math.max(1,p.level||1)*50;
      xp.setAttribute('role','progressbar');xp.setAttribute('aria-label','Experience to next level');
      xp.setAttribute('aria-valuemin','0');xp.setAttribute('aria-valuemax',String(needed));
      xp.setAttribute('aria-valuenow',String(p.xp||0));
      const fill=el('span','','inventory-xp-fill');fill.style.width=Math.min(100,Math.max(0,(p.xp||0)/needed*100))+'%';
      xp.append(fill,el('span',`${p.xp||0} / ${needed} XP`, 'inventory-xp-label'));
      progressRow.append(el('span',(p.coins||0)+' GOLD','coin-balance'),xp);
      if(panel.classList.contains('private-storage-room')){head.textContent=p.name+' · STORAGE';addHeader(head);}
      else if(['robot','robot-intro','vending'].includes(p.ui?.shop)){head.textContent=p.ui.shop==='vending'?'BETWEEN-MART':'SCRAP-9';addHeader(head);if(p.ui.shop!=='robot-intro')addHeader(el('span',(p.coins||0)+' GOLD','shop-wallet'));}
      else if(p.ui?.shop==='outfit'||p.ui?.shop==='outfit-intro'){head.textContent='HEMMING · OUTFIT KEEPER';addHeader(head);}
      else if(p.ui?.quidditchBoard){head.textContent='HOGWARTS  ✦  SPORT';addHeader(head);}
      else if(p.ui?.shop!=='merchant')addHeader(head,progressRow);
      const button = (text, action, fn) => {
        const b = el("button", text);
        b.dataset.action = action;
        if (action === 'close') b.setAttribute('aria-label', 'Close inventory');
        b.onclick = fn;
        return b;
      };
      if(panel.classList.contains('inventory-workbench')){
        head.classList.add('inventory-header');
        const title=el('span',head.textContent,'inventory-heading-text');title.title=title.textContent;
        const pets=button('','pet-care',()=>game.inventoryAction(p,'pet-care'));
        pets.type='button';pets.className='inventory-pet-launch';pets.setAttribute('aria-label','Open Companion care');
        pets.setAttribute('aria-haspopup','dialog');pets.disabled=!inventoryPetCareAvailable(p.ui);
        pets.classList.toggle('selected',!!p.ui.petCareSelected);
        pets.append(companionMenuIcon(),el('span','Pets','pet-launch-label'));
        head.replaceChildren(title,pets);
        if(touchStorage){
          const action=ownStorage?'Close':'Open';
          const storage=button(action+' storage','storage-portal',()=>{
            p.ui=null;
            if(lobbyStorage)this.onLobbyStorage?.(p);
            else game.portal(p);
          });
          storage.type='button';storage.className='inventory-pet-launch inventory-storage-launch';
          storage.setAttribute('aria-label',action+' storage portal');
          head.append(storage);
        }
      }
      const close=existingClose||button('','close');
      close.textContent=p.ui ? "\u00d7" : wellForPlayer(game,p)?(wellForPlayer(game,p).mausoleum?'Climb stairs':'Climb rope'):p.room === "temple-upper" ? "Return downstairs" : p.room ? "Return through portal" : "Close";
      close.disabled=false;
      close.removeAttribute('title');
      close.onclick=()=>{
        if (p.ui?.shop==='outfit'||p.ui?.shop==='outfit-intro')game.inventoryAction(p,'outfitBack');
        else if(p.ui?.shop==='library-read')closeLibraryReader(p);
        else if (p.ui?.socket||p.ui?.chestRename)game.inventoryAction(p,'close');
        else if (p.ui) p.ui = null;
        else if (p.room) game.leaveRoom(p);
      };
      if(!existingClose){panel.closeButton=close;panel.append(close);}
      const d = game.portals.find((d) => d.id === p.room);
      if(d?.whale&&!p.ui){close.disabled=true;close.title='Find Marlow aboard the boat to escape.';}
      if(d?.oldWell&&!p.ui){const close=panel.querySelector('[data-action="close"]');close.disabled=p.wellExitArmed===false||Math.hypot(p.roomX-d.well.exit.x,p.roomY-d.well.exit.y)>=36;close.title=d.mausoleum?'Use the stairs in the crypt entrance hall.':'Return at the rope and circle of daylight.';}
      if (d?.closing !== null && d?.closing !== undefined)
        panel.append(
          el(
            "strong",
            "PORTAL COLLAPSES IN " +
              Math.ceil(d.closing) +
              "s · EJECTION COSTS 50% MAX HP",
            "portal-warning",
          ),
        );
      if (p.room && !p.ui) {
        panel.classList.toggle('underground-panel',!!(d?.oldWell||d?.whale));
        const canvas = el("canvas");
        canvas.className = "room-view";
        canvas.width = d?.oldWell||d?.whale?640:320;
        canvas.height = d?.oldWell||d?.whale?400:240;
        canvas.setAttribute('aria-label', d?.mausoleum ? 'Mausoleum crypt map' : 'Underground room map');
        panel.append(canvas);
        this.room(canvas, game, p, d, renderer);
        if(d.whale){panel.append(el('p','Climb the ladder on the right of the boat. The cabin is safe during surges.','well-help'));}
        else if(d.oldWell){panel.append(el('p',d.mausoleum?'Explore the candlelit crypt. Interact with the lantern chest and the final coffin. Use the entrance stairs to return to the cemetery.':'Explore the tunnels. Interact at the treasure chest, or at the rope in the circle of daylight to climb out.','well-help'));}
        else if(d.temple){panel.append(el("p","Upper Sanctum · walk to the ritual chest and press Interact. The south doorway returns downstairs."),button("Open ritual chest","temple-chest",()=>game.openInventory(p,"temple")));}
        else {
        const owner = game.players.find((q) => q.id === d.owner);
        panel.append(
          el(
            "p",
            owner.name +
              "’s private storage · chests are north. Move to a chest and press Interact. P / D-pad up returns.",
          ),
        );
        }
      } else if(p.ui?.shop==='treasure'){
        drawTreasurePanel(panel,game,p,el,button,this.controllerText(game,p));
      } else if(p.ui?.quidditchBoard){
        const ui=p.ui,stats=quidditchRecord(p),root=el('section','','quidditch-board-ui');
        root.setAttribute('role','region');root.setAttribute('aria-label','Quidditch bulletin board and personal record');
        const tabs=el('nav','','quidditch-board-tabs');
        for(const [id,label] of [['record','PLAYER RECORD'],['posts','PITCH NOTICES']]){
          const tab=button(label,'panel:'+id,()=>game.inventoryAction(p,'panel:'+id));
          tab.classList.toggle('selected',ui.tab===id);tab.setAttribute('aria-pressed',String(ui.tab===id));tabs.append(tab);
        }
        root.append(tabs);
        if(ui.tab==='posts'){
          const posts=el('div','','quidditch-postings');
          for(const [tag,title,body,ink] of [
            ['MATCH DAY','OPEN PRACTICE','Borrow a broom at the rack. Keep your eyes up and mind the Bludgers.','#bd8b50'],
            ['SEEKER WANTED','GOLD IN THE AIR','Fly close to the Snitch at any height and use the ball button. Return it to your stand for three points.','#d8b356'],
            ['FLIGHT','BROOM CONTACT','A dash into another rider slows them for five seconds. A hard hit can knock them off.','#974329'],
            ['DEFENCE','BLUDGER WATCH','One chases you. The other cuts ahead. Change course or swat one away with the ball button.','#68567d'],
            ['TEAM NOTICE','KEEPER TRIALS','Watch the incoming throw. Get close and use the ball button to intercept.','#9a7abe'],
            ['PITCH RULES','THROUGH THE RINGS','Grab the Quaffle, aim at an opposing hoop and press the ball button again. A goal earns one point.','#718a65'],
          ]){const note=el('article','','quidditch-post');note.style.setProperty('--post-ink',ink);note.append(el('small',tag),el('strong',title),el('p',body.replace('the ball button',p.device==='keyboard'?'X':controllerButtonNames(liveControllerFamily(p))[2])));posts.append(note);}
          root.append(posts);
        }else{
          const flyer=el('div','','quidditch-flyer');
          const portrait=el('canvas','','quidditch-board-portrait');portrait.width=300;portrait.height=124;portrait.setAttribute('aria-label',p.name+' riding a broom in the player newspaper portrait');
          flyer.append(portrait,el('div','The Pitch Gazette','quidditch-flyer-kicker'),el('strong',p.name,'quidditch-flyer-name'),el('span',`${stats.gamesWon} won · ${stats.gamesLost} lost`,'quidditch-flyer-record'));
          root.append(flyer);
          const ready=earnedQuidditchCups(p)[0],next=QUIDDITCH_CUP_TIERS.find(cup=>cup.wins>stats.gamesWon);
          const cupText=ready?'Collect your '+ready.name+' from Madam Hooch':next?next.name+'  ·  '+stats.gamesWon+' / '+next.wins+' wins':'All five cups collected';
          const rows=[
            ['Games won',stats.gamesWon],['Games lost',stats.gamesLost],['Snitches caught',stats.snitchesCaught],['Bludger hits',stats.bludgerHits],
            ['Quaffle goals',stats.goals],['Snitches stolen',stats.snitchesStolen],['Pitch flight',`${Math.round(stats.distanceFlown)} px`],
            ['Flight per game',`${Math.round((stats.matchDistance??stats.distanceFlown)/Math.max(1,stats.gamesStarted))} px`],
          ];
          const grid=el('div','','quidditch-stat-grid');
          rows.forEach(([label,value],index)=>{const row=el('div','','quidditch-stat');row.classList.toggle('selected',ui.selection===0&&index===ui.row);row.append(el('span',label),el('strong',String(value)));grid.append(row);});
          root.append(grid,el('p',cupText,'quidditch-board-footnote'));
        }
        const names=controllerButtonNames(liveControllerFamily(p));
        root.append(el('p',`${p.device==='keyboard'?'↑ / ↓ switch page · Enter select · Esc close':'D-pad ↑ / ↓ switch page · '+names[0]+' select · '+names[1]+' close'}`,'quidditch-board-help'));
        panel.append(root);
      } else if(p.ui?.shop==='library-read'){
        const ui=p.ui;head.textContent=p.name+' · READING';
        const mount=el('div','','portable-library-mount');panel.append(mount);
        panel.portableReaderUi=ui;
        panel.portableReader=createPortableLibraryReader({container:mount,focusOnOpen:p.device==='keyboard'});
        ui.libraryMode=libraryReadingMode(p);const readingState=libraryState(p);readingState.readingLeaves??={};readingState.bookmarkLeaves??={};readingState.readingHighwaterLeaves??={};
        panel.portableReader.open(ui.libraryBook,{mode:ui.libraryMode,page:libraryPage(p,ui.libraryBook),bookmark:libraryBookmark(p,ui.libraryBook),leaf:readingState.readingLeaves[ui.libraryBook],bookmarkLeaf:readingState.bookmarkLeaves[ui.libraryBook],onBookmarkChange:(page,book,where)=>{if(p.ui===ui&&Number.isInteger(page)){libraryBookmark(p,ui.libraryBook,page);readingState.bookmarkLeaves[ui.libraryBook]=where?.leaf;game.persist?.();}},onPageChange:(page,book,where)=>{if(p.ui===ui&&Number.isInteger(page)&&(page!==libraryPage(p,ui.libraryBook)||readingState.readingLeaves[ui.libraryBook]!==where?.leaf)){const id=ui.libraryBook;const prior=libraryPage(p,id);libraryPage(p,id,page);readingState.readingLeaves[id]=where?.leaf;if(Number.isInteger(where?.visible))readingState.readingHighwaterLeaves[id]=Math.max(readingState.readingHighwaterLeaves[id]??-1,where.visible);if(Number.isInteger(where?.seenSource))readingState.readHighwater[id]=Math.max(readingState.readHighwater[id]??prior,where.seenSource);game.persist?.();}},onModeChange:mode=>{if(p.ui===ui&&(mode==='book'||mode==='ereader')){const old=libraryReadingMode(p);ui.libraryMode=libraryReadingMode(p,mode);panel.classList.toggle('physical-library-session',mode==='book');this.layoutKey=null;for(const pane of this.splitPanes.values())pane.layoutKey=null;if(old!==mode)game.persist?.();}},onClose:()=>{if(p.ui===ui)closeLibraryReader(p);}});
      } else if(p.ui?.shop==='npc-dialogue'){
        panel.npcDialogueControls=this.controllerText(game,p);
        npcDialoguePanel(panel,game,p,button);
      } else if(p.ui?.shop==='outfit-intro'){
        drawOutfitDialogue(panel,game,p,button,this.controllerText(game,p));
      } else if(p.ui?.shop==='outfit'){
        drawOutfitEditor(panel,game,p,button,this.controllerText(game,p),(node,item)=>this.itemTooltip(panel,node,game,p,item));
      } else if(p.ui?.shop==='robot-intro'){
        const portrait=el('canvas','','robot-portrait');portrait.width=96;portrait.height=80;drawRobotPortrait(portrait,game.time);
        const cast=el('div','','robot-first-meeting-portrait');cast.append(portrait);
        const heading=el('h2','SCRAP-9'),line=el('p',p.ui.robotIntroBroken?'"Bzzzt. SCRAP-9, at your service. My circuits need a hand. Hold Interact beside me to repair them-no parts needed. Once fixed, I stay fixed for this character."':'"SCRAP-9, at your service. Welcome to the storeroom!"');
        const body=el('div'),choices=el('nav');body.append(el('p','"I buy unwanted items for gold. My Buy back shelf keeps sold items at the same price. Your chests keep gear safe between expeditions."'));
        const next=button('Got it','robotContinue',()=>game.inventoryAction(p,'robotContinue'));next.classList.add('selected');choices.append(next);
        mountUniversalDialogue(panel,{portrait:cast,heading,line,body,choices,footer:dialogueFooter(this.controllerText(game,p)),close:panel.querySelector('[data-action="close"]')});
      } else if(p.ui?.shop==='merchant'){
        merchantPanel(panel,game,p,button,renderer?.animator||(this.roomAnimator||=new Animator()),this.controllerText(game,p));
      } else if (p.ui?.shop) {
        shopPanel(panel, game, p, button,(node,item)=>this.itemTooltip(panel,node,game,p,item));
      } else if (p.ui && !p.ui.shop) {
        if(panel.classList.contains("inventory-workbench")&&!controlled)panel.append(outfitTabs(game,p,button));
        this.storagePanels(panel, game, p, button);
        if(oldInventoryScroll&&panel.classList.contains('inventory-workbench')){const scroll=panel.querySelector('.storage-layout');if(scroll)scroll.scrollTop=oldInventoryScroll;}
      }
      this.preview(panel, p, game.time,game);
      if(p.ui?.quidditchBoard)drawQuidditchBoardPortrait(panel.querySelector('.quidditch-board-portrait'),game,p,renderer?.animator||(this.roomAnimator||=new Animator()));
      if(p.ui?.shop==='npc-dialogue')drawNpcDialoguePortraits(panel,game,p,renderer?.animator||(this.roomAnimator||=new Animator()));
      if (focus&&(!p.ui?.wizardCards||focus.startsWith('wizard-card-')))
        panel
          .querySelector('[data-action="' + (p.ui?.forge&&p.device!=='keyboard'?'npc-choice-'+p.ui.index:focus) + '"]')
          ?.focus({ preventScroll: true });
    }
    for (const [id, panel] of this.panels)
      if (!wanted.has(id)) {
        panel.portableReader?.destroy();panel.remove();
        this.panels.delete(id);
      }
    // Content caching must not freeze a neighbour's position when a panel opens,
    // closes, changes chest mode, or the game window is resized.
    this.root.classList.toggle('handheld-dialogue-expanded',globalThis.wildboundHandheld?.enabled===true&&game.players.length===1&&universalDialoguePanel(this.panels.get(game.players[0]?.id)));
    const bounds = this.root.getBoundingClientRect();
    const split = this.placeSplitPanes(game, renderer, open, bounds, layoutChanged);
    const docked = split ? open.filter(p => !split.has(p.id)) : open;
    const layout = planPlayerPanels(game.players, docked, bounds.width, bounds.height);
    const touch = !window.desktop && document.body.classList.contains('touch-input-enabled');
    const layoutKey = [bounds.width, bounds.height, touch, document.body.classList.contains('portrait-web-game'), multiplayerViewMode(), ...docked.map(p => p.id+':'+(p.ui?.shop==='library-read'?p.ui.libraryMode||'book':'')), ...game.players.map(p => p.id + ':' + p.room)].join('|');
    layoutChanged ||= layoutKey !== this.layoutKey;
    if (layoutChanged) {
      for (const p of docked) this.place(this.panels.get(p.id), p, game, bounds, layout, touch);
      this.layoutKey = layoutKey;
    }
    if(renderer) {
      const playLayout=new Map(layout);
      // Reading is an object layered over play, not a side inventory rail: don't shove the world camera aside.
      for(const p of docked)if(p.ui?.shop==='library-read')playLayout.delete(p.id);
      // Fit the remaining world view around the actual enlarged room, not the
      // generic (often oversized) side-rail placeholder.
      if(game.players.length===2)for(const p of docked)if(!p.ui&&privateStorageRoom(game,p)&&game.players.some(q=>q.room!==p.room)){
        playLayout.set(p.id,storagePanelBox(game,p,bounds,layout.get(p.id)));
      }
      const area=openPlayArea(playLayout,bounds.width,bounds.height);
      renderer.uiPlayArea={x:area.x/Math.max(1,bounds.width),y:area.y/Math.max(1,bounds.height),width:area.width/Math.max(1,bounds.width)};
      const invites = open.filter(p => p.ui?.flooInvite);
      if (layoutChanged || invites.length !== renderer.flooPanelBounds?.length ||
          invites.some(p => this.panels.get(p.id)?.splitLayoutChanged)) {
        renderer.flooPanelBounds = invites.map(p => {
          const box = this.panels.get(p.id).getBoundingClientRect();
          return {x:(box.left-bounds.left)/bounds.width,y:(box.top-bounds.top)/bounds.height,
            width:box.width/bounds.width,height:box.height/bounds.height};
        });
      }
    }
    for(const panel of this.panels.values()){
      if(layoutChanged||panel.splitLayoutChanged)panel.querySelector('.inventory-popover')?.reposition?.();
      if(panel.hero?.ui&&(panel.hero.ui.carry||(panel.hero.ui.socket||panel.hero.ui.bag||panel.hero.ui.split)&&!panel.tooltipAnchor?.closest('.inventory-popover'))){
        panel.tooltipExpanded=false;if(this.tooltipAltOwner===panel.hero.id)this.tooltipAlt=false;const tip=panel.querySelector('.item-tooltip');if(tip)tip.hidden=true;
      }
      const selected=panel.querySelector('.storage-sheet.active .selected,.robot-item-slot.selected,.npc-dialogue-choice.selected,.merchant-row.selected,.vending-slots .selected,.vending-tray .selected,.vending-collect-all.selected,.outfit-item.selected,.outfit-tab.selected,.outfit-actions .selected');
      if((layoutChanged||panel.splitLayoutChanged)&&selected&&(panel.classList.contains('starter-chest-session')||(panel.classList.contains('handheld-photo-layout')&&panel.classList.contains('chest-redesign'))||panel.classList.contains('handheld-loot-only'))){
        const scroll=panel.querySelector('.storage-containers');
        if(scroll.scrollHeight>scroll.clientHeight){
          const viewport=scroll.getBoundingClientRect(),slot=selected.getBoundingClientRect();
          const scale=panel.menuScale||1;
          if(slot.bottom>viewport.bottom)scroll.scrollTop+=(slot.bottom-viewport.bottom)/scale+2;
          else if(slot.top<viewport.top)scroll.scrollTop+=(slot.top-viewport.top)/scale-2;
        }
      }
      if(universalDialoguePanel(panel)){
        const restored=restoreDialogueRead(panel,panel.dialogueReadRestore),rebuilt=panel.dialogueReadRestore!==undefined;
        delete panel.dialogueReadRestore;
        if(panel.revealSelection||panel.splitLayoutChanged||rebuilt&&!restored)
          revealDialogueChoice(panel,panel.querySelector('.ud-choices .selected,.ud-choices .controller-focus'));
      }
      if(panel.hero?.ui?.forge){
        if(layoutChanged||panel.splitLayoutChanged||panel.revealSelection){
          measureForgeRows(panel,panel.hero.ui);
          selected?.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
        }
      }else if(!universalDialoguePanel(panel)&&panel.revealSelection&&(!panel.classList.contains('inventory-redesign')||panel.classList.contains('npc-dialogue-session')))selected?.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
      if(panel.revealSelection&&panel.classList.contains('inventory-workbench')){
        const grid=selected?.closest('.item-grid');
        if(grid&&panel.classList.contains('portrait-inventory')){
          const scroll=grid.closest('.storage-layout'),slot=selected.getBoundingClientRect(),view=scroll?.getBoundingClientRect();
          if(view&&slot.bottom>view.bottom-3)scroll.scrollTop+=slot.bottom-view.bottom+3;
          else if(view&&slot.top<view.top+3)scroll.scrollTop+=slot.top-view.top-3;
        }else if(grid&&grid.scrollHeight>grid.clientHeight+1)selected.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
      }
      if(!panel.hero?.ui?.socket&&!panel.hero?.ui?.bag&&!panel.hero?.ui?.split){
        const robot=panel.classList.contains('scrap-shop');
        if(panel.revealSelection){panel.tooltipHover=null;panel.tooltipFocus=null;panel.tooltipOffscreen=null;}
        // A hovered/focused item can differ from the controller's selected
        // slot. Keep its tooltip until the pointer/focus leaves that item.
        const hovered=panel.contains(panel.tooltipHover)?panel.tooltipHover:null;
        const focused=panel.contains(panel.tooltipFocus)?panel.tooltipFocus:null;
        const anchor=hovered||focused||((panel.tooltipExpanded||(this.tooltipAlt&&this.tooltipAltOwner===panel.hero?.id))&&panel.contains(panel.lastTooltipAnchor)?panel.lastTooltipAnchor:null)||(robot?robotSelectedItem(panel):!panel.classList.contains('storage-shop')&&(panel.hero?.device!=='keyboard'||panel.revealSelection)?selected:null);
        if(anchor?.showItemTooltip){
          if((!robot||panel.tooltipOffscreen!==anchor||layoutChanged||panel.splitLayoutChanged)&&
            (panel.tooltipAnchor!==anchor||layoutChanged||panel.splitLayoutChanged||panel.querySelector('.item-tooltip')?.hidden))anchor.showItemTooltip();
        }
        else if(robot){hideRobotTooltip(panel);panel.tooltipOffscreen=null;}
        else if(panel.classList.contains('chest-redesign')||panel.hero?.device!=='keyboard'||panel.revealSelection){const tip=panel.querySelector('.item-tooltip');if(tip)tip.hidden=true;}
      }
      panel.revealSelection=false;
      panel.splitLayoutChanged=false;
    }
  }
  storagePopup(panel,game,p,button){
    const u=p.ui,storage=game.storageFor(p),reusable=Number.isInteger(u.storage)||u.storage==='shared'||u.storage==='starter'||u.storage==='bank-lockbox';
    const starter=u.storage==='starter',victory=isVictoryStorage(u.storage);
    u.loot=true;
    panel.classList.add('loot-popup');panel.classList.toggle('chest-transfer',reusable);
    const door=game.portals.find(d=>d.id===p.room),owner=game.players.find(q=>q.id===door?.owner);
    const title=u.chestTitle|| (victory?'Victory chest':reusable?(u.storage==='starter'?'Starter chest':u.storage==='shared'?'Shared stash':u.storage==='bank-lockbox'?'Gringotts lockbox':chestName(owner||p,u.storage)):u.storage==='old-well'?(wellForPlayer(game,p)?.mausoleum?'Crypt lantern chest':'Buried well treasure'):u.storage==='temple'?'Ritual chest':'Victory spoils');
    const controls=this.controllerText(game,p);
    const header=panel.querySelector('header');header.replaceChildren(
      ...(starter?[]:[el('strong',title,'chest-menu-title')]),
      el('small',p.name+' · LV '+p.level,'chest-menu-owner'),
      ...(reusable&&!starter?[el('small',u.storage==='shared'?'Switch inventories · '+controls.tabs:'Both inventories · move between grids with ↑ / ↓','storage-switch-hint')]:[]),
    );
    const canRename=Number.isInteger(u.storage)&&u.storage>=0&&u.storage<3&&owner?.id===p.id;
    if(canRename){
      const titleNode=header.querySelector('.chest-menu-title'),row=el('div',null,'chest-title-row');
      titleNode.before(row);row.append(titleNode);
      const rename=button('Rename','rename-chest',()=>game.inventoryAction(p,'chestRenameOpen'));rename.type='button';rename.className='chest-rename-button';
      rename.classList.toggle('selected',!!u.chestRenameFocus);rename.title='Rename this chest (controller: Up from chest grid, then select)';row.append(rename);
      if(u.chestRename){
        const state=u.chestRename,overlay=el('div',null,'chest-rename-overlay'),form=el('form',null,'chest-rename-modal');
        form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');form.setAttribute('aria-label','Rename chest');
        const label=el('label','Chest name'),input=el('input');input.type='text';input.maxLength=24;input.value=state.draft;input.setAttribute('aria-label','Chest name');label.append(input);
        input.oninput=()=>{state.draft=input.value;};
        const save=button('Save','chestRenameSave',()=>game.inventoryAction(p,'chestRenameSave'));save.type='submit';save.classList.toggle('selected',state.focus===0);
        const cancel=button('Cancel','chestRenameCancel',()=>game.inventoryAction(p,'chestRenameCancel'));cancel.type='button';cancel.classList.toggle('selected',state.focus===1);
        const keyboard=button('On-screen keyboard','chestRenameKeyboard',()=>openControllerKeyboard(input,{title:'Rename chest',returnFocus:save}));keyboard.type='button';
        form.append(label,keyboard,save,cancel);form.onsubmit=e=>{e.preventDefault();game.inventoryAction(p,'chestRenameSave');};
        form.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();game.inventoryAction(p,'chestRenameCancel');}};
        overlay.append(form);panel.append(overlay);
        // Open the native owned controller keyboard once; once Done is pressed, Save or Cancel remain explicit.
        if(state.openKeyboard){delete state.openKeyboard;queueMicrotask(()=>{if(input.isConnected&&p.ui===u)openControllerKeyboard(input,{title:'Rename chest',returnFocus:save});});}
        else if(p.device==='keyboard'&&!state.focused){state.focused=true;queueMicrotask(()=>{if(input.isConnected){input.focus();input.select();}});}
      }
    }
    const switchTo=(mode,index)=>{game.inventoryAction(p,'panel:'+mode);if(index!==undefined)game.inventoryAction(p,'select:'+index);};
    const surface=el('div',null,'storage-containers');
    for(const mode of ['chest','pack']){
      const list=mode==='pack'?p.inventory:storage,deposit=mode==='pack',active=u.panel===mode;
      const section=el('section',null,'storage-container storage-sheet');section.classList.toggle('active',active);section.dataset.container=mode;
      const heading=deposit?'Your inventory':title;
      const head=button(heading,'storage-'+mode,()=>switchTo(mode));
      head.className='storage-container-heading';head.append(el('span',list.filter(Boolean).length+(deposit?' / 32':victory?' items':' / '+Math.max(24,Math.ceil(list.length/24)*24)),'storage-capacity'));head.setAttribute('aria-pressed',String(active));section.append(head);
      const grid=el('div',null,'storage-slots');grid.dataset.container=mode;
      const fullPack=deposit;
      const currentIndex=active?u.index:(u.storagePages?.[mode]||0)*24;
      const compact=victory&&!deposit?victoryGridPage(list,currentIndex):null;
      const page=fullPack?0:compact?compact.page:active?Math.floor(u.index/24):(u.storagePages?.[mode]||0);(u.storagePages||={})[mode]=page;
      const end=fullPack?32:compact?compact.end:Math.min(page*24+24,deposit?32:Infinity);
      if(compact)grid.style.setProperty('--victory-rows',compact.rows);
      for(let index=page*24;index<end;index++){
        const item=list[index],def=ITEMS[item?.type],b=button('',mode+'-slot-'+index,()=>switchTo(mode,index));
        b.dataset.index=index;b.dataset.mode=mode;b.dataset.rarity=def?.rarity||'common';
        b.classList.toggle('selected',active&&u.index===index&&!u.chestRenameFocus&&!u.chestRename);b.classList.toggle('empty-slot',!item);
        b.setAttribute('aria-label',(deposit?(starter?'Inventory':'Backpack'):'Chest')+' slot '+(index+1)+': '+itemDisplayName(item,def)+(item?' ×'+item.qty:''));
        b.style.setProperty('--rarity',RARITIES[def?.rarity]||RARITIES.common);
        if(item){
          const icon=el('canvas');icon.width=icon.height=48;icon.className='item-icon';drawItem(icon.getContext('2d'),item.type,24,24,48);b.append(icon);
          if(item.qty>1||item.type==='gold')b.append(el('span',String(item.qty),'inventory-quantity'));
          if(def)this.itemTooltip(panel,b,game,p,item);else b.title=item.type==='gold'?item.qty+' gold · adds to wallet':item.type;
          b.ondblclick=()=>{switchTo(mode,index);game.inventoryAction(p,'use');};
          if(!canAccess(game,p,!deposit)||(deposit&&protectedItem(p,item.type)))b.classList.add('locked-item');
        }
        grid.append(b);
      }
      section.append(grid);
      if(victory&&active&&!deposit){
        const selectedItem=list[u.index],selectedDef=ITEMS[selectedItem?.type];
        section.append(el('p',selectedItem?.type==='gold'?selectedItem.qty+' gold · adds to wallet':selectedItem&&selectedDef?`${selectedDef.name}${selectedItem.qty>1?' ×'+selectedItem.qty:''} · ${selectedDef.description||'Reward item'}`:'Select a reward to see its details.','victory-item-detail'));
      }
      if(!fullPack&&(deposit||list.length>24)){
        const pages=compact?compact.pages:Math.ceil((deposit?32:list.length)/24),nav=el('nav',null,'storage-pages');
        const previous=button('‹','storage-page-'+mode+'-prev',()=>switchTo(mode,Math.max(0,page-1)*24));previous.disabled=page===0;
        const next=button('›','storage-page-'+mode+'-next',()=>switchTo(mode,Math.min(pages-1,page+1)*24));next.disabled=page>=pages-1;
        nav.append(previous,el('span',(page+1)+' / '+pages),next);section.append(nav);
      }
      surface.append(section);
    }
    panel.append(surface);
    const deposit=u.panel==='pack',list=deposit?p.inventory:storage,item=list[u.index],allowed=canAccess(game,p,!deposit)&&!(deposit&&protectedItem(p,item?.type));
    const actions=el('nav',null,'storage-popup-actions');
    if(deposit&&u.storage==='home-victory'){
      actions.append(button(controls.accept+' · Back to treasure','storage-prizes',()=>switchTo('chest')));
    }else{
      const primary=button(controls.accept+' · '+(deposit?'↑ Deposit selected':reusable?'↓ Withdraw selected':'Take selected'),'storage-transfer',()=>game.inventoryAction(p,'use'));
      primary.disabled=!item||!allowed;actions.append(primary);
      const all=button(deposit?'Deposit all':reusable?'Withdraw all':'Loot all','lootAll',()=>game.inventoryAction(p,'lootAll'));all.disabled=!list.some(Boolean)||!canAccess(game,p,!deposit);actions.append(all);
    }
    const notice=u.notice?el('p',u.notice,'loot-notice'):null;
    const footer=el('footer',null,'chest-menu-footer');footer.append(actions);
    if(notice)footer.append(notice);
    const help=reusable?`${controls.select}: select · ${controls.accept}: transfer · ${controls.close}: close`:`${controls.select}: select · ${controls.accept}: take · ${controls.close}: close`;
    footer.append(el('small',help+(panel.classList.contains('handheld-loot-only')?` · ${controls.tabs}: chest / bag`:''),'storage-help'));
    panel.append(footer);
    if(u.storage==='victory'&&game.phase!=='lobby'&&game.expeditionDebrief){const d=game.expeditionDebrief;footer.append(el('p',`${d.cleared} trials cleared · ${d.skipped} unresolved · ${d.score} reward marks`,'expedition-debrief'));}
    if(u.storage==='victory'&&game.phase!=='lobby'){const nav=el('nav',null,'victory-loot-actions');for(const [text,action]of [['Restart this level','restart'],['Return to lobby','lobby']])nav.append(button(text,'victory-'+action,()=>panel.dispatchEvent(new CustomEvent('victory-action',{bubbles:true,detail:action}))));footer.append(nav);}
    if(u.storage==='tv-victory'){
      const nav=el('nav',null,'victory-loot-actions'),back=button(controls.accept+' · Return to lobby','tvReturn',()=>game.inventoryAction(p,'tvReturn'));
      back.disabled=storage.some(Boolean);nav.append(back);footer.append(nav);
      footer.append(el('small',storage.some(Boolean)?'Shared party treasure · loot before leaving. Backpack full? Close this chest and open your inventory to make room.':'Treasure collected. Confirm to return to the lobby.','storage-help'));
    }
  }
  storagePanels(panel, game, p, button) {
    if(p.ui.socket){drawSocketWorkshop(panel,game,p,button,el);return;}
    if(game.storageFor(p)){
      this.storagePopup(panel,game,p,button);return;
    }
    const u = p.ui,
      storage = game.storageFor(p),
      layout = el("div", null, "storage-layout");
    const victoryStorage=u.storage==='victory';
    layout.classList.toggle("has-chest", !!storage);
    const select = (mode, index) => {
      game.inventoryAction(p, "panel:" + mode);
      if (index !== undefined) game.inventoryAction(p, "select:" + index);
    };
    const door = game.portals.find((d) => d.id === p.room),
      owner = game.players.find((q) => q.id === door?.owner);
    const title =
      u.storage === "temple" ? "Ritual chest" : u.storage === "victory"
        ? "Victory chest"
        : u.storage === "shared"
          ? "Shared table stash"
          : (owner?.name || p.name) +
            " · " +
            chestName(owner, Number(u.storage));
    for (const mode of [...(victoryStorage ? [] : ["gear"]), "pack", ...(storage ? ["chest"] : [])]) {
      const active = u.panel === mode,
        gear = mode === "gear";
      const sheet = el(
        "section",
        null,
        "storage-sheet " +
          (gear
            ? "equipment-window"
            : mode === "pack"
              ? "inventory-window"
              : "chest-window"),
      );
      sheet.classList.toggle("active", active);
      sheet.setAttribute(
        "aria-label",
        gear ? "Equipped gear" : mode === "pack" ? "Backpack" : title,
      );
      sheet.append(
        el(
          "header",
          gear ? "Equipped gear" : mode === "pack" ? "Inventory" : title,
        ),
      );
      let previewFrame;
      if (gear) {
        const portrait = el("canvas");
        portrait.width = 180;
        portrait.height = 220;
        portrait.className = "equipment-preview";
        portrait.setAttribute('aria-label',p.name+' · live equipped character');
        previewFrame=el('div',null,'inventory-character');
        const scene=el('canvas',null,'inventory-scene');scene.setAttribute('aria-hidden','true');previewFrame.append(scene);
        const rotate=delta=>{u.previewDirection=((u.previewDirection||0)+delta+8)%8;};
        const previous=button('↶','preview-left',()=>rotate(-1));
        const next=button('↷','preview-right',()=>rotate(1));
        previous.setAttribute('aria-label','Rotate character left');next.setAttribute('aria-label','Rotate character right');
        previous.className='preview-turn preview-turn-left';next.className='preview-turn preview-turn-right';
        previewFrame.append(portrait,previous,next);
        const previewColumn=el('div',null,'inventory-preview-column');previewColumn.append(previewFrame);sheet.append(previewColumn);
      }
      const controls = el("nav");
      controls.append(
        button(
          gear
            ? "Select equipment"
            : mode === "pack"
              ? "Select backpack"
              : "Select chest",
          mode,
          () => select(mode),
        ),
      );
      if (mode === "chest")
        controls.append(
          button("Close chest", "close-chest", () =>
            game.inventoryAction(p, "closeStorage"),
          ),
        );
      if (
        mode === "chest" &&
        typeof u.storage === "number" &&
        owner?.id === p.id
      ) {
        controls.append(
          button("Rename", "rename-chest", () => {
            if (sheet.querySelector(".chest-rename")) return;
            const form = el("form", null, "chest-rename"),
              label = el("label", "Chest name "),
              input = el("input");
            input.maxLength = 24;
            input.value = chestName(owner, u.storage);
            input.setAttribute("aria-label", "Chest name");
            label.append(input);
            form.append(label);
            const save = el("button", "Save");
            save.type = "submit";
            const cancel = el("button", "Cancel");
            cancel.type = "button";
            cancel.onclick = () => form.remove();
            form.append(save, cancel);
            form.onsubmit = (e) => {
              e.preventDefault();
              game.inventoryAction(p, "rename:" + input.value);
              form.remove();
            };
            form.onkeydown = (e) => e.stopPropagation();
            controls.after(form);
            input.focus();
            input.select();
          }),
        );
      }
      sheet.append(controls);
      if (mode === 'pack') {
        sheet.querySelector('header').append(el('span', `${p.inventory.filter(Boolean).length} / 32`, 'pack-capacity'));
      }
      const list = gear
        ? SLOTS.map((slot) => ({ slot, type: p.equipment[slot]==='occupied'?p.equipment.hand1:p.equipment[slot], qty: 1,roll:p.equipmentRolls?.[slot],sockets:p.equipmentSockets?.[slot]||[] }))
        : mode === "pack"
          ? p.inventory
          : storage;
      const index = active ? u.index : u.selections?.[mode] || 0;
      const page = mode === "chest" ? Math.floor(index / 24) : 0;
      if (mode === "chest" && list.length > 24) {
        const pages = Math.ceil(list.length / 24);
        controls.append(
          button("Previous page", "chest-prev", () =>
            select(mode, Math.max(0, page - 1) * 24),
          ),
          el("span", `${page + 1} / ${pages}`),
          button("Next page", "chest-next", () =>
            select(mode, Math.min(pages - 1, page + 1) * 24),
          ),
        );
      }
      const grid = el("div", null, "item-grid " + (gear ? "paper-doll" : ""));
      grid.dataset.container = mode;
      const dropTarget = (node, to) => {
        node.ondragover = (e) => {
          if (this.dragItem?.player === p) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            node.classList.add("drop-target");
          }
        };
        node.ondragleave = () => node.classList.remove("drop-target");
        node.ondrop = (e) => {
          e.preventDefault();
          e.stopPropagation();
          node.classList.remove("drop-target");
          const source = this.dragItem;
          this.dragItem = null;
          if (source?.player !== p) return;
          const current =
            source.from.mode === "gear"
              ? p.equipment[source.from.slot]
              : (source.from.mode === "pack"
                  ? p.inventory
                  : game.storageFor(p))?.[source.from.index];
          if (current !== source.ref) {
            u.notice = "Item changed while dragging. Try again.";
            return;
          }
          game.moveInventoryItem(p, source.from, to);
        };
      };
      if (!gear) dropTarget(grid, { mode, index: list.length });
      // Keep the familiar 8×4 visual inventory board. Backpack capacity is
      // shared with the gameplay backpack capacity (32).
      const pageSize = mode === 'chest' ? 24 : 32;
      const indices = Array.from({length:gear ? SLOTS.length : pageSize}, (_, i) => page * pageSize + i);
      for (const n of indices) {
        const item = list[n],
          displayItem = gear && item?.type === 'occupied' ? {...item,type:p.equipment.hand1} : item,
          def = ITEMS[displayItem?.type];
        const action = storage
          ? "storage-" + mode + "-" + n
          : active
            ? "item" + n
            : mode + "-item" + n;
        const b = button(
          (gear ? item.slot.toUpperCase().replace('HAND', 'HAND ') : (item?.type === "occupied" ? "BOTH" : "")) +
            (item?.qty > 1 ? " ×" + item.qty : ""),
          action,
          () => { select(mode, n); if (def?.bag&&!def.wizardCardCollection) u.bag = {mode, index:n, selected:0}; },
        );
        b.classList.toggle("selected", active && n === index && !u.petCareSelected && !u.outfitSwitchFocus);
        b.classList.toggle('carried-source',!!u.carry&&u.carry.from.mode===mode&&(gear?u.carry.from.slot===item.slot:u.carry.from.index===n));
        b.classList.toggle('carry-target',!!u.carry&&active&&n===index);
        b.dataset.index = n;
        b.dataset.mode = mode;
        if (def?.bag&&!def.wizardCardCollection) b.ondblclick = () => { select(mode, n); u.bag = {mode, index:n}; };
        b.setAttribute('aria-label',(gear?item.slot+': ':'')+itemDisplayName(item,def)+(item?.qty>1?' ×'+item.qty:''));
        b.style.setProperty("--item", def?.color || "#405047");
        if (gear) {
          b.dataset.slot=item.slot;b.textContent='';
          const name=item.slot==='back'&&itemKind(item.type)==='quiver'?'QUIVER':item.slot==='hand1'?'Right hand':item.slot==='hand2'?'Left hand':item.slot.toUpperCase();
          const label=el('span',null,'equipment-slot-label');label.append(el('span',name,'equipment-label-full'),el('span',name,'equipment-label-compact'));b.append(label);
          b.setAttribute('aria-label',(item.slot==='hand1'?'Right hand (Hand 1)':item.slot==='hand2'?'Left hand (Hand 2)':item.slot==='back'?'Back / quiver':item.slot)+': '+itemDisplayName(item,def));
        }
        b.classList.toggle('empty-slot',!def);
        b.classList.toggle('two-hand-linked',gear && item?.type === 'occupied');
        b.dataset.rarity=def?.rarity||'common';
        b.style.setProperty('--rarity',RARITIES[def?.rarity]||RARITIES.common);
        b.title = def
          ? itemDisplayName(displayItem,def) +
            " · " +
            itemStats(displayItem.type) +
            " · " +
            compareItem(p, displayItem.type) +
            (def.relic && mode === "chest"
              ? " · Stored relics give no bonuses"
              : "") +
            (gear
              ? " · Drag to backpack to unequip"
              : " · Drag onto an equipment slot")
          : "Empty slot";
        if (def) this.itemTooltip(panel, b, game, p, displayItem);
        if (def) b.removeAttribute('title');
        if (def?.slot) b.style.color = def.color;
        if(!gear&&(item?.qty>1||def?.wizardCardCollection)){
          b.textContent='';b.append(el('span',String(def?.wizardCardCollection?wizardCardCount(item):item.qty),'inventory-quantity'));
        }
        if (def) {
          const icon = el("canvas");
          icon.width = icon.height = 48;
          icon.className = "item-icon";
          const surface=icon.getContext("2d");
          if(displayItem.type===HOVER_BRIEFCASE&&hasHoverFuel(p)){
            surface.save();surface.scale(2,2);paintMuseumRelic(surface,HOVER_BRIEFCASE,true);surface.restore();
          }else drawItem(surface, displayItem.type, 24, 24, 48);
          b.prepend(icon);
        }
        if(gear&&itemKind(item.type)==='quiver'){
          const ammo=el('span',null,'quiver-ammo-indicator'),loaded=Math.min(3,count(p,quiverType(p)));
          ammo.setAttribute('aria-label',`${count(p,quiverType(p))} arrows loaded`);
          for(let arrow=0;arrow<loaded;arrow++)ammo.append(el('i','➶'));
          b.append(ammo);
        }
        b.draggable = !!def || item?.type === "occupied";
        b.ondragstart = (e) => {
          this.dragItem = {
            player: p,
            from: gear ? { mode, slot: item.slot } : { mode, index: n },
            ref: gear ? item.type : list[n],
          };
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData(
            "text/plain",
            def ? itemDisplayName(displayItem,def) : 'Two-handed weapon',
          );
        };
        b.ondragend = () => {
          this.dragItem = null;
          panel
            .querySelectorAll(".drop-target")
            .forEach((e) => e.classList.remove("drop-target"));
        };
        dropTarget(b, gear ? { mode, slot: item.slot } : { mode, index: n });
        grid.append(b);
      }
      if (mode === 'pack') for (let n = indices.length; n < 32; n++) {
        const b = el('button', '', 'reserved-slot'); b.disabled = true;
        b.setAttribute('aria-label', 'Space occupied in another tab'); grid.append(b);
      }
      sheet.append(grid);
      const item = list[index],
        def = ITEMS[item?.type];
      sheet.append(
        el(
          "p",
          def
            ? itemDisplayName(item,def) +
                " · " +
                itemStats(item.type) +
                " · " +
                compareItem(p, item.type) +
                (def.relic && mode === "chest"
                  ? " · Stored relics give no bonuses"
                  : "")
            : gear
              ? "Drag an item onto its slot."
              : "Select or drag an item.",
          "storage-detail",
        ),
      );
      layout.append(sheet);
    }
    panel.append(layout);
    this.inventoryToolbar(panel,game,p,button);
    if(victoryStorage&&game.phase!=='lobby'){
      const endActions=el('nav',null,'victory-loot-actions');
      const restart=button('Restart this level','victory-restart',()=>panel.dispatchEvent(new CustomEvent('victory-action',{bubbles:true,detail:'restart'})));
      const lobby=button('Return to lobby','victory-lobby',()=>panel.dispatchEvent(new CustomEvent('victory-action',{bubbles:true,detail:'lobby'})));
      endActions.append(restart,lobby);panel.append(endActions);
    }
    const controls = this.controllerText(game, p);
    const detectedFamily = liveControllerFamily(p);
    const family = p.device === 'keyboard' ? 'Keyboard + mouse' : CONTROLLER_NAMES[detectedFamily] || 'Game controller';
    const help=u.carry?`Moving ${u.carry.name} · ${p.device==='keyboard'?'M / Enter':'LS / A'}: place · ${controls.close}: cancel`:
      u.outfitSwitchFocus?`${controls.select}: choose outfit · ${controls.accept}: equip · ↑: Pets · ↓: equipment`:
      u.petCareSelected?`${controls.accept}: open Pets · ↓: outfit sets · ${controls.close}: close`:
      `${controls.select}: select · ${controls.tabs}: equipment / bag · ↑ above Head: outfit sets · ${controls.close}: close`;
    panel.append(el('small',help,'inventory-help'));
    this.inventoryPopovers(panel, game, p, button);
  }

  inventoryToolbar(panel,game,p,button){
    const pad=controllerButtonNames(liveControllerFamily(p)),{item,def,gear,options}=inventoryToolbar(game,p,pad);
    // Item names, stats and descriptions belong in the selected slot's tooltip.
    // This small live region is only for transaction feedback and move guidance.
    const summary=el('div',null,'inventory-selection');summary.setAttribute('role','status');
    const detail=p.ui.notice||(p.ui.carry?'Choose a destination, then Place. Close cancels the move.':'');
    summary.classList.toggle('status-empty',!detail);
    const notice=el('small',detail,'storage-notice');summary.append(notice);
    const details=el('button','Details','inventory-details-toggle');details.type='button';details.disabled=true;details.setAttribute('aria-label','Toggle full item details');details.setAttribute('aria-keyshortcuts','Alt');details.setAttribute('aria-expanded',String(!!panel.tooltipExpanded));
    details.title=p.device==='keyboard'?'Inspect selected item · hold Alt':'Inspect selected item · press the right stick';
    details.onclick=()=>{panel.tooltipExpanded=!panel.tooltipExpanded;const anchor=panel.tooltipAnchor||panel.lastTooltipAnchor;if(panel.contains(anchor))anchor.showItemTooltip?.();};
    const detailControls=panel.classList.contains('inventory-workbench')&&panel.querySelector('.inventory-progress-row');
    if(detailControls)detailControls.insertBefore(details,detailControls.querySelector('.inventory-xp'));
    else summary.append(details);
    panel.append(summary);
    const actions=el('nav',null,'inventory-actions current-inventory-actions');actions.setAttribute('aria-label','Selected item actions');
    for(const option of options){
      const b=button('',option.id,()=>game.inventoryAction(p,option.action));
      b.classList.toggle('drop-stack',option.label==='Drop stack');
      b.disabled=!!option.reason;b.setAttribute('aria-label',option.label+' · '+option.key+(option.reason?' · '+option.reason:''));b.title=option.reason||option.label+' · '+option.key;
      const badge=option.key.replace(/Triangle/g,'△').replace(/Square/g,'□').replace(/Circle/g,'○').replace(/Cross/g,'×').replace(/Shift\+Del/g,'⇧Del');
      const compactLabel={'Learn recipe':'Learn','Ask the crystal ball':'Ask','Eat magic mushroom':'Eat','Eat Chocolate Frog':'Eat','Open card collection':'Open'}[option.label]||option.label;
      b.append(el('span',badge,'inventory-key'),el('span',compactLabel,'inventory-action-label'));
      if(option.id==='salvage-hold'){
        const ring=el('span',null,'salvage-ring');ring.setAttribute('role','progressbar');ring.setAttribute('aria-label','Salvage hold progress');ring.setAttribute('aria-valuemin','0');ring.setAttribute('aria-valuemax','100');
        b.className='salvage-button';b.append(ring);b.onclick=()=>{};
        b.title=option.reason||'Hold '+option.key+' for 1.25 seconds to salvage one item.';
        b.setAttribute('aria-label',b.title);
        b.onpointerdown=e=>{if(b.disabled||e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);if(p.ui)p.ui.salvagePointer=true;};
        const stop=()=>{if(p.ui)p.ui.salvagePointer=false;};b.onpointerup=stop;b.onpointercancel=stop;b.onlostpointercapture=stop;b.onblur=stop;
        b.onkeydown=e=>{if(!b.disabled&&['Space','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation();if(p.ui)p.ui.salvagePointer=true;}};b.onkeyup=stop;
      }
      actions.append(b);
    }
    panel.append(actions);
  }

  inventoryPopovers(panel, game, p, button) {
    const u = p.ui;
    if(u.wizardCards){wizardCardCollectionPopup(panel,game,p,button);return;}
    const anchorPopup = (popup, mode, index) => {
      panel.querySelector('.item-tooltip')?.remove();
      panel.append(popup);
      popup.setAttribute('role', 'dialog');
      popup.reposition=()=>{
        const anchor = panel.querySelector(`[data-mode="${mode}"][data-index="${index}"]`);
        const r = anchor?.getBoundingClientRect(), pr = panel.getBoundingClientRect();
        const scale = panel.menuScale || 1;
        popup.style.left = Math.max(6, Math.min(panel.clientWidth - popup.offsetWidth - 6, ((r?.left ?? pr.left) - pr.left) / scale)) + 'px';
        popup.style.top = Math.max(6, Math.min(panel.clientHeight - popup.offsetHeight - 6, ((r?.top ?? pr.top) - pr.top) / scale - popup.offsetHeight - 6)) + 'px';
      };
      popup.reposition();
      popup.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { delete u.split; delete u.bag; panel.uiSignature = null; } };
    };
    if (u.split) {
      const s = u.split, list = s.panel === 'chest' ? game.storageFor(p) : p.inventory;
      const item = list?.[s.index];
      if (!item || item.qty < 2) { delete u.split; return; }
      const popup = el('form', null, 'inventory-popover split-popover');
      popup.setAttribute('aria-label', 'Split stack');
      const splitName=el('strong','Split '+ITEMS[item.type].name);
      splitName.style.color=RARITIES[ITEMS[item.type].rarity]||RARITIES.common;
      popup.append(splitName);
      const row = el('div', null, 'split-stepper'), amount = el('input');
      amount.type = 'number'; amount.min = 1; amount.max = item.qty - 1; amount.value = s.amount;
      amount.setAttribute('aria-label', 'Amount to split');
      amount.oninput = () => { s.amount = Math.max(1, Math.min(item.qty - 1, Number(amount.value) || 1)); };
      const step = (label, delta) => { const b = button(label, 'split-step-' + delta, () => { amount.value = Math.max(1, Math.min(item.qty - 1, Number(amount.value) + delta)); amount.oninput(); }); b.type = 'button'; return b; };
      row.append(step('\u2212', -1), amount, step('+', 1)); popup.append(row);
      const confirm = el('button', 'Split'); confirm.type = 'submit';
      const cancel = button('Cancel', 'split-cancel', () => { delete u.split; panel.uiSignature = null; }); cancel.type = 'button';
      popup.append(confirm, cancel);
      popup.onsubmit = e => { e.preventDefault(); u.panel = s.panel; u.index = s.index; game.inventoryAction(p, 'split:' + s.amount); };
      anchorPopup(popup, s.panel, s.index);
    }
    if (u.bag) {
      const s = u.bag, list = s.mode === 'chest' ? game.storageFor(p) : p.inventory, bag = list?.[s.index], rule = ITEMS[bag?.type]?.bag;
      if (!rule) { delete u.bag; return; }
      const popup = el('section', null, 'inventory-popover bag-popover');
      popup.setAttribute('aria-label', ITEMS[bag.type].name);
      const bagName=el('strong',ITEMS[bag.type].name);
      bagName.style.color=RARITIES[ITEMS[bag.type].rarity]||RARITIES.common;
      popup.append(bagName, button('\u00d7', 'bag-close', () => { if(game.remoteAuthoritative)game.bagTransfer(p,'close');else delete u.bag; panel.uiSignature = null; }));
      const grid = el('div', null, 'bag-grid');
      const changed = ok => { refreshVitals(p);u.notice = ok ? 'Item moved.' : 'No room, or this bag cannot hold that item.'; game.persist(); panel.uiSignature = null; };
      const canStore = item => !protectedItem(p, item?.type) && (s.mode !== 'chest' || canAccess(game, p, false));
      for (let n = 0; n < rule.slots; n++) {
        const item = bag.contents?.[n], b = button(item ? String(item.qty) : '+', 'bag-slot-' + n, () => { if (item) {if(game.remoteAuthoritative)game.bagTransfer(p,'take',n);else changed((s.mode !== 'chest' || canAccess(game,p,true)) && takeFromBag(bag, n, p.inventory));} });
        b.classList.toggle('selected', n === (s.selected || 0));
        b.setAttribute('aria-label', item ? 'Take ' + ITEMS[item.type].name : 'Empty bag slot');
        if (item) { const icon = el('canvas'); icon.width = icon.height = 24; drawItem(icon.getContext('2d'), item.type, 12, 12, 24); b.prepend(icon); this.itemTooltip(panel, b, game, p, item); }
        grid.append(b);
      }
      grid.ondragover = e => { if (this.dragItem?.player === p) e.preventDefault(); };
      grid.ondrop = e => { e.preventDefault(); const source = this.dragItem; this.dragItem = null; if (source?.player !== p || source.from.mode === 'gear') return; const from = source.from.mode === 'pack' ? p.inventory : game.storageFor(p); if (from?.[source.from.index] !== source.ref) return; if(game.remoteAuthoritative)game.bagTransfer(p,'store',source.from.index,source.from.mode);else changed(canStore(source.ref) && (source.from.mode !== 'chest' || canAccess(game,p,true)) && storeInBag(from, bag, source.from.index)); };
      popup.append(grid, el('small', `${(bag.contents || []).filter(Boolean).length} / ${rule.slots}`));
      const eligible = p.inventory.map((item, index) => ({item, index})).filter(({item}) => bagAccepts(bag, item));
      if (eligible.length) {
        const choices = el('select'); choices.setAttribute('aria-label', 'Item to store');
        for (const {item, index} of eligible) { const o = el('option', ITEMS[item.type].name + ' x' + item.qty); o.value = index; choices.append(o); }
        popup.append(choices, button('Store', 'bag-store', () => {if(game.remoteAuthoritative)game.bagTransfer(p,'store',Number(choices.value));else changed(canStore(p.inventory[Number(choices.value)]) && storeInBag(p.inventory, bag, Number(choices.value)));}));
      }
      anchorPopup(popup, s.mode, s.index);
    }
  }

  preview(panel, p, time,game) {
    const canvas = panel.querySelector(".equipment-preview");
    if (!canvas) return;
    // Preview keeps breathing even while the lobby/game simulation is paused.
    time=performance.now()/1000;
    // Crop a single atlas tile to the live frame. Scaling the whole atlas to
    // 300% × 200% distorted rooms whenever the inventory aspect ratio changed.
    const scene=panel.querySelector('.inventory-scene');
    if(scene){
      this.inventorySceneArt??=new Image();
      if(!this.inventorySceneArt.src)this.inventorySceneArt.src=new URL('../assets/inventory-environments.png',import.meta.url).href;
      this.inventoryBeachArt??=new Image();
      if(!this.inventoryBeachArt.src)this.inventoryBeachArt.src=new URL('../assets/beach-background-v1.png',import.meta.url).href;
      // Sample one backdrop pixel per character pixel, then let CSS enlarge both layers.
      const frame=scene.parentElement;
      const pitch=Math.max(1,4.1*Math.min(frame.clientWidth/canvas.width,frame.clientHeight/canvas.height));
      const width=Math.max(1,Math.round(frame.clientWidth/pitch)),height=Math.max(1,Math.round(frame.clientHeight/pitch));
      if(scene.width!==width||scene.height!==height){scene.width=width;scene.height=height;}
      const ctx=scene.getContext('2d'),env=panel.dataset.environment,beach=env==='beach',art=beach?this.inventoryBeachArt:this.inventorySceneArt;
      const key=env+'-'+width+'-'+height;
      if(scene.dataset.sceneKey!==key){
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.fillStyle='#20382c';ctx.fillRect(0,0,width,height);
        if(art.complete&&art.naturalWidth){
          const tile=({lobby:0,forest:1,desert:2,ice:3,temple:4,house:5})[env]??0,sw=art.naturalWidth/(beach?1:3),sh=art.naturalHeight/(beach?1:2),scale=Math.max(width/sw,height/sh),cw=width/scale,ch=height/scale;
          ctx.drawImage(art,(beach?0:tile%3*sw)+(sw-cw)/2,(beach?0:Math.floor(tile/3)*sh)+(sh-ch)/2,cw,ch,0,0,width,height);
          ctx.fillStyle='rgba(24,22,29,.36)';
          ctx.fillRect(0,0,width,height);
          scene.dataset.sceneKey=key;
        }
      }
    }
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.translate(canvas.width / 2, canvas.height-14);
    c.scale(4.1, 4.1);
    const controlled=p.ui?.shop==='outfit'?null:controlledUnit(game,p);
    if(controlled){
      const unit={...controlled,x:0,y:0,faceX:Math.sin((p.ui?.previewDirection||0)*Math.PI/4),faceY:Math.cos((p.ui?.previewDirection||0)*Math.PI/4),animationAction:'idle',moving:false,attack:0,charge:0,flash:0,hit:0,playerFrame:undefined,poseTime:undefined};
      (this.roomAnimator||=new Animator()).draw(c,unit,time,creatureRenderSize(unit.kind));
      canvas.setAttribute('aria-label',(controlled.name||controlled.kind)+' · controlled-unit preview');
    }else {canvas.setAttribute('aria-label',p.name+' · live equipped character');drawPlayer(
      c,
      {
        ...p,
        ...(p.ui?.shop==='outfit'?outfitPreview(p):{}),
        faceX: Math.sin((p.ui?.previewDirection||0)*Math.PI/4),
        faceY: Math.cos((p.ui?.previewDirection||0)*Math.PI/4),
        animationAction: 'idle',
        attack:0,spin:0,charge:0,bowAiming:false,bowAimBlend:0,gatherTime:0,
        moving: false,
        playerFrame: undefined,
      },
      time,
    );}
    c.restore();
  }
  drawStorageBackdrops(game,renderer,onlyId){
    this.storageBackdrops??=new Map();const wanted=new Set(),bounds=this.root.getBoundingClientRect();
    for(const p of game.players){
      if(onlyId!==null&&p.id!==onlyId||!p.ui||!privateStorageRoom(game,p))continue;
      if(game.players.some(q=>q.room===p.room&&!q.ui))continue;
      if(wanted.has(p.room))continue;wanted.add(p.room);
      let panel=this.storageBackdrops.get(p.room);
      if(!panel){panel=el('section',null,'hero-panel private-storage-room storage-room-backdrop');const canvas=el('canvas',null,'room-view');canvas.setAttribute('aria-label','Storage room behind shop');panel.append(el('header','STORAGE'),canvas,el('p','Storage remains open'));this.root.prepend(panel);this.storageBackdrops.set(p.room,panel);}
      panel.classList.toggle('twilight-reality-panel',inTwilightReality(game,p));
      const hemming=p.ui?.shop==='outfit'||p.ui?.shop==='outfit-intro';
      // Hemming is a modal over the same storage-room view, not a second dock.
      // Calculate the room exactly as if its owner had no modal open.
      let box;
      if(hemming){
        const roomPlayer={...p,ui:null};
        const party=game.players.map(q=>q===p?roomPlayer:q);
        const stationary=party.filter(q=>q.ui||q.room&&!isSharedWorldRoom(game,q));
        const rail=planPlayerPanels(party,stationary,bounds.width,bounds.height).get(p.id);
        box=storagePanelBox({...game,players:party},roomPlayer,bounds,rail);
      }else box=storagePanelBox(game,p,bounds,{width:420,height:bounds.height-36,side:'left'});
      Object.assign(panel.style,{position:'absolute',left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px',zIndex:'0',pointerEvents:'none'});
      this.room(panel.querySelector('canvas'),game,p,game.portals.find(d=>d.id===p.room),renderer);
    }
    for(const [id,panel]of this.storageBackdrops)if(!wanted.has(id)){panel.remove();this.storageBackdrops.delete(id);}
  }
  placeSplitPanes(game, renderer, open, bounds, contentChanged) {
    const canvas = renderer?.canvas;
    const views = game.phase === 'play' && canvas?.parentElement === this.root.parentElement && renderer?.splitViews;
    const hasMenus = views?.length && open.some(p => p.ui);
    if (!hasMenus && !this.splitPanes.size) return null;
    const keep = new Set(), placed = new Set();
    if (hasMenus) {
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width / renderer.viewport.w, sy = rect.height / renderer.viewport.h;
      for (const view of views) {
        const owners = open.filter(p => p.ui && view.players.some(q => q.id === p.id));
        if (!owners.length) continue;
        keep.add(view.key);
        let pane = this.splitPanes.get(view.key);
        if (!pane) {
          pane = el('div', null, 'split-player-pane');
          this.splitPanes.set(view.key, pane);
        }
        if (pane.parentElement !== this.root) this.root.append(pane);
        for (const p of owners) {
          placed.add(p.id);
          this.movePanel(this.panels.get(p.id), pane);
        }
        const x = rect.left - bounds.left + view.x * sx, y = rect.top - bounds.top + view.y * sy;
        const width = view.w * sx, height = view.h * sy;
        const polygon = view.poly.map(p => ({x: (p.x - view.x) * sx, y: (p.y - view.y) * sy}));
        const points = polygon.map(p => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(', ');
        const key = [...[x, y, width, height, bounds.width, bounds.height].map(n => n.toFixed(2)), points, ...owners.map(p=>p.id+':'+(p.ui?.shop==='library-read'?p.ui.libraryMode||'book':''))].join('|');
        if (!contentChanged && key === pane.layoutKey) continue;
        pane.layoutKey = key;
        Object.assign(pane.style, {left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`, clipPath: `polygon(${points})`});
        const menus = owners.map(p => {
          const panel = this.panels.get(p.id);
          const layout = planPlayerPanels(game.players, [p], bounds.width, bounds.height);
          return {p, panel, box: this.panelBox(panel, p, game, bounds, layout)};
        });
        let box = fitPanePanel(polygon, width, height, menus.length === 1 ? menus[0].box : null);
        const columns = Math.min(box.width >= 760 ? 2 : 1, menus.length);
        const rows = Math.ceil(menus.length / columns);
        if (menus.length > 1) {
          box = fitPanePanel(polygon, width, height, {
            width: Math.max(...menus.map(menu => menu.box.width)) * columns,
            height: Math.max(...menus.map(menu => menu.box.height)) * rows,
          });
        }
        const menuWidth = box.width / columns, menuHeight = box.height / rows;
        menus.forEach(({p, panel, box: native}, i) => {
          const gap = Math.min(8, menuWidth / 4, menuHeight / 4);
          if(p.ui?.shop==='library-read'){
            const width=Math.max(1,menuWidth-2*gap),height=Math.max(1,menuHeight-2*gap),x=box.x+i%columns*menuWidth+gap,y=box.y+Math.floor(i/columns)*menuHeight+gap;
            this.applyPanelBox(panel,p,game,{...native,width,height,x,y,side:'center'},true,false);panel.splitLayoutChanged=true;return;
          }
          if(universalDialoguePanel(panel)){
            const width=Math.max(1,menuWidth-2*gap),height=Math.max(1,menuHeight-2*gap),portrait=width<500&&height>width;
            const size=dialogueDimensions(panel,{width,height,portrait,touch:p.device==='keyboard'&&document.body.classList.contains('touch-input-enabled')});
            const x=box.x+i%columns*menuWidth+(menuWidth-size.width)/2;
            const y=box.y+Math.floor(i/columns)*menuHeight+menuHeight-size.height-gap;
            this.applyPanelBox(panel,p,game,{...native,...size,x,y,side:'bottom'},true,false);
            panel.splitLayoutChanged=true;return;
          }
          const scale = Math.min(1, (menuWidth - 2 * gap) / native.width, (menuHeight - 2 * gap) / native.height);
          const x = box.x + i % columns * menuWidth + (menuWidth - native.width * scale) / 2;
          const spareHeight = menuHeight - native.height * scale;
          const y = box.y + Math.floor(i / columns) * menuHeight + (native.side === 'bottom' ? spareHeight - gap : spareHeight / 2);
          this.applyPanelBox(panel, p, game, {...native, x, y, side: 'center'}, false, false, scale);
          panel.splitLayoutChanged = true;
        });
      }
    }
    for (const p of open) if (!placed.has(p.id)) this.movePanel(this.panels.get(p.id), this.root);
    for (const [key, pane] of this.splitPanes) {
      if (keep.has(key)) continue;
      pane.remove();
      this.splitPanes.delete(key);
    }
    return placed;
  }
  movePanel(panel, parent) {
    if (panel.parentElement === parent) return;
    if (parent.moveBefore) parent.moveBefore(panel, null);
    else {
      const active = panel.contains(document.activeElement) ? document.activeElement : null;
      parent.append(panel);
      active?.focus({preventScroll: true});
    }
  }
  panelBox(panel, p, game, bounds, layout) {
    let box = layout.get(p.id);
    if(panel.classList.contains('handheld-loot-only')&&layout.size===1)
      return {...centeredPopupBox(bounds.width,bounds.height,520,384,8),side:'center'};
    // Explicit panel area for the H700's solo 720x480 landscape display.
    if(globalThis.wildboundHandheld?.enabled===true&&layout.size===1&&bounds.width>=700&&bounds.height>=460){
      if(panel.classList.contains('vending-refresh')||panel.classList.contains('scrap-shop'))
        return {...centeredPopupBox(bounds.width,bounds.height,676,464,8),side:'center'};
      if(panel.classList.contains('chest-redesign')&&!panel.classList.contains('starter-chest-session')&&!panel.classList.contains('victory-chest-ui'))
        return {...centeredPopupBox(bounds.width,bounds.height,520,464,8),side:'center'};
      if(panel.classList.contains('outfit-keeper')&&p.ui?.shop==='outfit'&&!panel.querySelector('.outfit-locked-body'))
        return {...centeredPopupBox(bounds.width,bounds.height,560,464,8),side:'center'};
    }
    if(p.ui?.shop==='library-read'){
      const physical=p.ui.libraryMode!=='ereader',solo=game.players.length===1,handheld=solo&&handheldReaderChrome(globalThis.innerWidth,globalThis.innerHeight),maxW=physical?Infinity:975,maxH=physical?Infinity:735,margin=physical||handheld?0:28;
      const width=Math.max(1,Math.min(maxW,solo?bounds.width-margin:box.width)),height=Math.max(1,Math.min(maxH,solo?bounds.height-margin:box.height));
      return {...box,width,height,x:solo?(bounds.width-width)/2:box.x+(box.width-width)/2,y:solo?(bounds.height-height)/2:box.y+(box.height-height)/2,side:'center'};
    }
    if(universalDialoguePanel(panel)){
      const touch=p.device==='keyboard'&&document.body.classList.contains('touch-input-enabled');
      return dialoguePanelBox(panel,bounds,box,{solo:layout.size===1,touch,dock:p.ui?.shop==='outfit-intro'?'right':'bottom'});
    }
    // Storage is a focused task, not a side rail. Give chest transfers and the
    // private storeroom map a stable centered dialog footprint, even in lobby.
    if(panel.classList.contains('outfit-keeper')){
      const intro=p.ui.shop==='outfit-intro',locked=!!panel.querySelector('.outfit-locked-body'),compact=intro||locked;
      // Hemming's bench is on the right of private storage. On a solo display
      // dock beside it; with multiple players retain their existing owning rail.
      const side=layout.size===1?'center':box.side;
      if(compact){
        const maxWidth=intro?430:470, narrow=bounds.width<500;
        const wanted=intro?(narrow?268:218):(narrow?350:310);
        if(layout.size===1){
          const width=Math.max(1,Math.min(maxWidth,bounds.width-24)),height=Math.max(1,Math.min(wanted,bounds.height-24));
          box={x:(bounds.width-width)/2,y:Math.max(12,bounds.height-height-70),width,height,side:'center'};
        }else{
          const width=Math.min(maxWidth,box.width),height=Math.min(wanted,box.height);
          box={...box,width,height,x:box.x+(box.width-width)/2,y:box.y+box.height-height};
        }
      }else if(layout.size===1){
        const portrait=bounds.width<720,width=Math.max(1,Math.min(640,portrait?bounds.width-16:bounds.width*.52)),height=Math.max(1,Math.min(bounds.height-(portrait?44:20),900));
        box={x:(bounds.width-width)/2,y:portrait?Math.max(36,(bounds.height-height)/2):(bounds.height-height)/2,width,height,side:'center'};
      }
    }
    else if(layout?.size===1&&panel.classList.contains('quidditch-board-session'))
      box={...centeredPopupBox(bounds.width,bounds.height,600,665,12),side:'center'};
    else if(layout?.size===1&&panel.classList.contains('scrap-shop')){
      const {rows}=robotStockPage(robotBuybackIndices(game.shopOwner(p)),p.ui.robotIndex);
      const width=Math.min(520,bounds.width-28),cell=Math.min(56,Math.floor((width-38)/8));
      box={...centeredPopupBox(bounds.width,bounds.height,520,Math.max(350,180+(rows+4)*(cell+3)),14),side:'center'};
    }
    else if(layout?.size===1&&panel.classList.contains('victory-chest-ui')){
      const rows=victoryGridPage(game.storageFor(p),p.ui.panel==='chest'?p.ui.index:(p.ui.storagePages?.chest||0)*24).rows;
      box={...centeredPopupBox(bounds.width,bounds.height,440,480+(rows-1)*42,14),side:'center'};
    }else if(layout?.size===1&&panel.classList.contains('victory-prize-ui'))
      box={...centeredPopupBox(bounds.width,bounds.height,450,510,14),side:'center'};
    else if(panel.classList.contains('starter-chest-session')){
      if(layout?.size===1)box={...centeredPopupBox(bounds.width,bounds.height,382,520,18),side:'center'};
      else{
        const width=Math.min(382,box.width),height=Math.min(520,box.height);
        box={...box,width,height,x:box.x+(box.width-width)/2,y:box.y+(box.height-height)/2};
      }
    }
    else if(layout?.size===1&&panel.classList.contains('chest-redesign'))
      box={...centeredPopupBox(bounds.width,bounds.height,520,620,18),side:'center'};
    if(panel.classList.contains('treasure-window')&&!panel.classList.contains('victory-prize-ui')&&layout.size===1){
      const sections=['.bench-header','.bench-materials','.bench-body','.bench-footer'].map(selector=>panel.querySelector(selector));
        const measured=sections.reduce((n,node,i)=>n+(node?(i===2?node.scrollHeight:node.offsetHeight):0),0);
        // Fit the actual panel contents instead of leaving an empty 535px
        // slab when there is only one recipe or upgrade. Long lists scroll.
        const wanted=Math.max(260,Math.min(535,measured+58));
        box={...centeredPopupBox(bounds.width,bounds.height,560,wanted,12),side:'center'};
    }
    if(panel.classList.contains('npc-dialogue-session')&&p.ui?.tarot){
      if(layout.size===1)box={...centeredPopupBox(bounds.width,bounds.height,850,bounds.height-24,10),side:'center'};
      else box={...box,height:Math.max(200,Math.min(bounds.height-20,box.height*1.7)),y:Math.max(6,box.y-box.height*.7)};
    }else if(panel.classList.contains('npc-dialogue-session')&&p.ui?.forge){
      if(layout.size===1)box={...centeredPopupBox(bounds.width,bounds.height,820,bounds.width<480?bounds.height-24:640,12),side:'center'};
      else if(layout.size===2&&new Set([...layout.values()].map(b=>b.side)).size===2){
        const height=Math.min(780,bounds.height-24);box={...box,height,y:(bounds.height-height)/2};
      }
    }else if(panel.classList.contains('npc-dialogue-session')){
      const essenceAdvice=!!panel.npcDialogueView?.essenceAdvice;
      if(layout.size===1){
        const width=Math.min(680,bounds.width-24);
        const height=essenceAdvice?Math.min(width<=420?380:280,bounds.height-24):
          Math.min(224,Math.max(150,bounds.height*.42),bounds.height-24);
        box={x:(bounds.width-width)/2,y:bounds.height-height-12,width,height,side:'bottom'};
      }else{
        const height=Math.min(box.height,essenceAdvice?380:250);
        box={...box,y:box.y+box.height-height,height};
      }
    }
    if(panel.classList.contains('private-storage-room'))box=storagePanelBox(game,p,bounds,box);
    return box;
  }
  place(panel, p, game, bounds, layout, touch = false) {
    let box = this.panelBox(panel, p, game, bounds, layout);
    const touchPanel=touch&&layout?.size===1&&p.device==='keyboard'&&!!p.ui;
    const portraitInventory=panel.classList.contains('inventory-workbench')&&game.players.length===1&&layout?.size===1&&!window.desktop&&document.body.classList.contains('portrait-web-game')&&bounds.width<=520;
    if(portraitInventory){
      box={...centeredPopupBox(bounds.width,bounds.height,480,bounds.height,6),side:'center'};
    }else if(touchPanel){
      const landscape=bounds.width>bounds.height;
      const wide=landscape&&panel.matches('.inventory-workbench,.chest-redesign,.storage-shop');
      if(!universalDialoguePanel(panel)&&!panel.classList.contains('npc-dialogue-session')&&!panel.classList.contains('outfit-keeper')&&!panel.classList.contains('portable-library-session')){
        const maxWidth=wide?(panel.classList.contains('inventory-workbench')?800:700):box.width;
        box={...centeredPopupBox(bounds.width,bounds.height,maxWidth,box.height+16,8),side:'center'};
      }
    }
    this.applyPanelBox(panel, p, game, box, layout.size > 1, touchPanel);
  }
  applyPanelBox(panel, p, game, box, partyPanel, touchPanel, scale = 1) {
    // One phone portrait inventory has fixed chrome and a vertically scrollable
    // contents pane. This also covers a paired controller, not just touch input.
    const portraitInventory=panel.classList.contains('inventory-workbench')&&!partyPanel&&game.players.length===1&&!window.desktop&&document.body.classList.contains('portrait-web-game')&&box.width<=520;
    panel.classList.toggle('portrait-inventory',portraitInventory);
    if(panel.classList.contains('inventory-workbench')&&p.ui)p.ui.inventoryColumns=portraitInventory?6:8;
    // Keep the entire bag and portrait together in shallow desktop panes.
    if(panel.classList.contains('inventory-workbench') && !touchPanel && !portraitInventory && box.height < 560){
      const fit=box.height/560;
      const width=Math.min(600,box.width/fit);
      const spare=(box.width-width*fit)*scale;
      box={...box,height:560,width,x:box.x+(box.side==='right'?spare:box.side==='center'?spare/2:0)};
      scale*=fit;
    }
    const {x, y, width, height, side} = box;
    panel.dataset.anchor = side;
    panel.classList.toggle('party-panel', partyPanel);
    panel.classList.toggle('touch-hero-panel', touchPanel);
    panel.classList.toggle('inventory-compact', height <= 580);
    panel.classList.toggle('inventory-tight', height <= 460);
    panel.classList.toggle('inventory-narrow', width <= 380);
    panel.classList.toggle('loot-compact', height <= 460);
    panel.classList.toggle('loot-tight', height <= 360);
    panel.classList.toggle('npc-dialogue-compact', height <= 580);
    panel.classList.toggle('compact-robot-shop', p.ui?.shop === 'robot' && height < 760);
    const chestWide=width>=610||(height<=460&&width>=460);
    panel.classList.toggle('chest-wide',chestWide);panel.classList.remove('chest-tabs');
    if(panel.classList.contains('chest-redesign')){
      const starter=panel.classList.contains('starter-chest-session');
      const columns=8;
      p.ui.storageColumns=columns;panel.style.setProperty('--chest-columns',columns);panel.style.setProperty('--chest-rows',24/columns);
      // Starter slots size against the actual grid area left by the footer.
      if(!starter){
        const overflow=game.storageFor(p)?.length>24?25:0;
        const notice=p.ui.notice?16:0;
        const victory=panel.classList.contains('victory-chest-ui');
        const rows=victory?victoryGridPage(game.storageFor(p),p.ui.panel==='chest'?p.ui.index:(p.ui.storagePages?.chest||0)*24).rows+4:7;
        const size=victory?Math.min(43,Math.max(18,Math.floor(Math.min((width-66)/8,(height-270-overflow-notice)/rows)))):Math.max(32,Math.floor(Math.min((width-58)/8,(height-185-overflow-notice)/7)));
        panel.style.setProperty('--starter-cell',`${size}px`);
      }
    }
    panel.style.boxSizing = 'border-box';
    panel.style.zIndex=p.ui?'2':'1';
    panel.style.width = width + 'px';
    panel.style.height = height + 'px';
    panel.style.maxHeight = height + 'px';
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
    panel.menuScale = scale;
    panel.style.transformOrigin = scale < 1 ? 'top left' : '';
    panel.style.transform = scale < 1 ? `scale(${scale})` : '';
    if(p.ui?.shop==='library-read'&&handheldReaderChrome(globalThis.innerWidth,globalThis.innerHeight))panel.portableReader?.refreshSize();
    if (p.ui?.shop === 'vending') {
      const machine = panel.querySelector('.vending-machine');
      if (machine) {
        const chrome = panel.scrollHeight - machine.offsetHeight;
        machine.style.width = Math.min(360, width - 32, Math.max(100, height - 55 - chrome) * 360 / 520) + 'px';
      }
    }
  }
  room(canvas, g, p, d, renderer) {
    const c = canvas.getContext("2d");
    canvas.dataset.roomFit = "true";
    if(privateStorageRoom(g,p)){
      const width=Math.max(1,(canvas.clientWidth||640)/2),height=Math.max(1,(canvas.clientHeight||480)/2),density=2*Math.min(2,globalThis.devicePixelRatio||1);
      const w=Math.round(width*density),h=Math.round(height*density);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const camera=storageRoomCamera(g,p,width,height,Math.min(width/STORAGE_VIEW.width,height/STORAGE_VIEW.height)),zoom=camera.zoom;
      canvas.dataset.worldZoom=String(zoom);c.setTransform(density,0,0,density,0,0);c.fillStyle='#171426';c.fillRect(0,0,width,height);
      c.save();c.translate(width/2-camera.x*zoom,height/2-camera.y*zoom);c.scale(zoom,zoom);this.paintRoom(c,g,p,d,renderer);c.restore();return;
    }
    const view=d?.oldWell||d?.whale?fitUndergroundCanvas(canvas,renderer):undefined;
    return this.paintRoom(c,g,p,d,renderer,view);
  }
  paintRoom(c,g,p,d,renderer,view){
    beginParticleFrame(c,{budget:256,maxPixelFx:12});
    // Lobby storage can open before the main expedition renderer exists.
    const animator=renderer?.animator||(this.roomAnimator||=new Animator());
    if(d?.whale){drawWhaleRoom(c,g,p,animator,view);return;}
    if(d?.oldWell){drawOldWellRoom(c,g,p,animator,view);return;}
    if(d?.temple){drawTempleRoom(c,g,p,animator);drawRoomSpellEffects(c,g,p.room);drawWetDrips(c,g,p.room);return;}
    c.imageSmoothingEnabled = false;
    drawStorageBackdrop(c);
    if(g.liveEditView?.shadows!==false)paintAORoomRim(c,{left:21,top:73,right:299,bottom:219},{depth:8,material:'stone'});
    drawRoomSpellEffects(c,g,p.room);
    const roomTime=g.phase==='lobby'?performance.now()/1000:g.time,owner=g.players.find(q=>q.id===d.owner),online=robotOnline(owner);
    drawBansheeSteps(c,g,{room:p.room,time:roomTime,spacing:10});drawDeathSteps(c,g,{room:p.room,time:roomTime,spacing:10});
    // Fixed room coordinates show every chest, shop and exit at once.
    c.save();
    drawStorageLight(c,roomTime,d.owner||0);
    c.fillStyle = "#b487db";
    drawPortal(
      c,
      {
        ...locationMarker('storage','exit',{x:160,y:214}),
        closing: d.closing,
        color: g.players.find((p) => p.id === d.owner)?.color || d.color,
      },
      roomTime,
      "RETURN",
    );
    storageChestPoints().forEach(({x,y}, i) => {
      const active=g.players.some(q=>q.room===d.id&&q.ui?.storage===i),near=Math.hypot(x-p.roomX,y-p.roomY)<=50;
      if(g.liveEditView?.shadows!==false)paintAmbientContact(c,{x,y,rx:24,ry:9,material:'stone',box:true});
      drawStorageChest(c,x,y,i,active,near);c.fillStyle=near?'#edcd83':'#d4bd80';
      c.font = "8px monospace";
      c.textAlign = "center";
      c.fillText(
        chestName(
          g.players.find((q) => q.id === d.owner),
          i,
        ).toUpperCase(),
        x,
        y-24,
        86,
      );
    });
    // SCRAP-9 uses the same humanoid pose evaluator, joint anchors and renderer.
    const robot = ROOM_STATIONS.robot;
    let robotPainted=false;
    const paintRobot=()=>{if(!robotPainted){drawStorageRobot(c,robot,p,roomTime,online);paintRobotLabel();robotPainted=true;}};
    const paintRobotLabel=()=>{
    const nearRobot = nearStorageRobot(p);
    c.fillStyle = nearRobot ? "#f0d383" : "#bed7d6";
    c.fillRect(robot.x - 10, robot.y - 76, 20, 12);
    c.fillRect(robot.x - 3, robot.y - 64, 4, 3);
    c.fillStyle = "#20343c";
    c.font = "bold 7px monospace";
    c.textAlign = "center";
    c.fillText(
      nearRobot ? online?g.controlLabels?.interact || "E / Y":"HOLD" : online?"···":"FIX",
      robot.x,
      robot.y - 67,
    );
    if(!online){c.fillStyle='#d5bd7a';c.font='6px monospace';c.fillText('OFFLINE · REPAIR',robot.x,robot.y+19);}
    if(p.robotRepair?.progress>0){c.fillStyle='#263d35';c.fillRect(robot.x-23,robot.y-54,46,5);c.fillStyle='#d9c081';c.fillRect(robot.x-22,robot.y-53,Math.max(1,Math.round(44*p.robotRepair.progress/ROBOT_REPAIR_SECONDS)),3);}
    c.font = "7px monospace";c.textAlign="center";c.fillStyle="#ebd9b3";c.fillText("SCRAP-9",robot.x,robot.y+10);
    };
    c.save();
    c.translate(ROOM_STATIONS.vending.x-255,ROOM_STATIONS.vending.y-141);
    drawRoomVending(c,255,141,roomTime);
    const nearMachine = Math.hypot(p.roomX - ROOM_STATIONS.vending.x, p.roomY - ROOM_STATIONS.vending.y) < 35;
    c.fillStyle = nearMachine ? "#f0d383" : "#bed7d6";
    c.fillRect(239, 82, 32, 12);
    c.fillRect(253, 94, 4, 3);
    c.fillStyle = "#20343c";
    c.font = "bold 6px monospace";
    c.fillText(
      nearMachine ? g.controlLabels?.interact || "E / Y" : "SHOP",
      255,
      90,
    );
    c.restore();
    let keeperPainted=false;const paintKeeper=()=>{if(!keeperPainted){drawOutfitKeeper(c,owner,owner===p?p:null,performance.now()/1000,p.device==='keyboard'?'E':controllerButtonNames(liveControllerFamily(p))[3]);keeperPainted=true;}};
    const floorItems=storageRoomLoot(g,d);
    const scavengerView=roomScavengerView(g,p);for(const item of floorItems)drawRoomLootItem(c,item,12,g.time,scavengerView);drawRoomScavengers(c,scavengerView);
    for (const q of g.players
      .filter((q) => q.room === d.id)
      .sort((a, b) => a.roomY - b.roomY)) {
      if(q.roomY>=OUTFIT_BENCH.y)paintKeeper();
      if(q.roomY>=robot.y)paintRobot();
      if(g.liveEditView?.shadows!==false)paintActorAO(c,{...q,x:q.roomX,y:q.roomY,jumpHeight:q.roomJumpHeight},43,{},'stone');
      c.fillStyle = "#091c1680";
      c.beginPath();
      c.ellipse(q.roomX, q.roomY + 1, 43 * 0.31, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = q.color;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(q.roomX, q.roomY + 1, 18, 8, 0, 0, Math.PI * 2);
      c.stroke();
      drawActorGameplayFx(c,g,q,43,'back');
      animator.draw(
        c,
        {
          ...q,
          ...storageVisualActor(q),
        },
        roomTime,
        43,
      );
      drawActorGameplayFx(c,g,q,43,'front');
      c.fillStyle = q.color;
      c.textAlign = "center";
      c.font = "8px monospace";
      c.fillText(q.name, q.roomX, q.roomY + 12);
      for(const pet of [q.hunterPet,q.ritualPet].filter(pet=>pet?.room===d.id))
        drawHunterPet(c,{...pet,x:pet.roomX??q.roomX+24,y:pet.roomY??q.roomY+12},q,roomTime,43);
    }
    paintKeeper();paintRobot();
    drawRoomVillagerFollowers(c,g,d.id,animator);
    for(const q of g.players.filter(q=>q.room===d.id)){
      const item=nearbyRoomLoot(floorItems,q);
      if(item&&!q.roomJumpHeight){
        const prompt=roomLootPrompt(g,q,item);
        if(prompt){c.fillStyle='#fff0c4';c.textAlign='center';c.font='bold 7px monospace';c.fillText(prompt,q.roomX,q.roomY+23);}
        continue;
      }
      const index=nearbyStorageChest(q);if(index<0)continue;
      const x=storageChestPoints()[index].x,key=q.device==='keyboard'?'E':controllerButtonNames(liveControllerFamily(q))[3];
      c.fillStyle='#122b23';c.fillRect(x-36,22,72,17);c.strokeStyle='#d7bc78';c.lineWidth=1;c.strokeRect(x-36,22,72,17);
      c.fillStyle='#fff0c4';c.textAlign='center';c.font='bold 7px monospace';c.fillText(key+' · INTERACT',x,33);
    }
    drawStorageDust(c,roomTime,d.owner||0);
    drawRoomSpellEffects(c,g,p.room);
    drawWetDrips(c,g,p.room);
    c.restore();
  }
}

// The main renderer uses the same room art and animation path as the legacy
// overlay while it is being retired. Keeping this adapter here avoids a second
// copy of storage-room drawing code and lets inventory remain an ordinary DOM
// overlay on top of the full game canvas.
export function drawRoomScene(c, game, player, portal, renderer,view) {
  return HeroUI.prototype.paintRoom.call({ roomAnimator: renderer?.animator }, c, game, player, portal, renderer,view);
}
