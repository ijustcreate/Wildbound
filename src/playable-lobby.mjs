import {registerCrtSurface} from './crt-filter.mjs';
import {cameraZoomMultiplier} from './graphics-camera-zoom.mjs';
import {handheldPerformanceProfile} from './handheld-profile.mjs';
import {paintHandheldLobbyProp,LOBBY_CACHED_PROP_BOUNDS} from './handheld-lobby-prop-cache.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {dispatchDialogueInput} from './dialogue-input.mjs';
import {FELIX_ARCADE_ROOM} from './felix-arcade-layout.mjs';
import {lootScavengerPresentation,lootScavengerSubjects} from './loot-scavengers.mjs';
import {drawLootScavengerRat,drawLootScavengerHoles,drawScavengerLootTwinkle} from './loot-scavenger-art.mjs';
import {mountUniversalDialogue,dialogueFooter,dialogueDimensions,universalDialoguePanel,captureDialogueRead,restoreDialogueRead,revealDialogueChoice} from './universal-dialogue.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {LOBBY_VICTORY_CHEST,LOBBY_VICTORY_FOOTPRINT} from './classic-victory-lobby.mjs';
import {paintVictoryChest} from './victory-chest-art.mjs';
import {drawWizardMouse} from './wizard-mouse-motion.mjs';
import {createAshwickPortrait,tickAshwickPortrait} from './hearth-mouse-portrait.mjs';
import {FLOO_WITCH,witchView,witchAction} from './lobby-floo-witch.mjs';
import {tickFrodoBall} from './lobby-frodo-ball.mjs';
import {tickLobbyFriendship} from './lobby-frodo-friendship.mjs';
import {tickFrodoFurniture,interruptFrodoFurniture} from './lobby-frodo-furniture.mjs';
import {FRODO,newFrodo,tickFrodo,frodoVisible,frodoVisiting,frodoInteraction,frodoCanSpeak,frodoEmote,frodoView,offerFrodoTreat,drawFrodo,drawFrodoShadow,makeFrodoPortrait,tickFrodoPortrait} from './lobby-board-cat.mjs';
import {newFlooMouse,tickFlooMouse,flooMouseVisible,flooMouseInteraction,drawFlooMouse,drawFlooMouseHole,setMouseEmote} from './lobby-floo-mouse.mjs';
import {discoverFloo,knowsFloo,drawFlooRune} from './floo-knowledge.mjs';
import {getGamepads} from './gamepads.mjs';
import {drawZombie} from './zombie-motion.mjs';
import {difficultyUnlocked,drawHardcorePedestal,drawFateAura} from './hardcore-characters.mjs';
import {buildExpeditionMenu,lobbyWildsChoice,wildsUnlocked,wildsRequirement} from './expedition-menu.mjs';
import {classicRequirement,canStartClassic,partyClassicAreas} from './classic-discovery.mjs';
import {drawDeathSteps} from './death-steps.mjs';
import {drawTracks} from './environment.mjs';
import {drawRealmSprite,REALM_COLORS} from './realm-art.mjs';
import { buildCreationMenu } from './creation-menu.mjs';
import {drawLobbyBackdrop} from './lobby-backdrop.mjs';
import {paintAORoomRim,ambientOcclusionStrength} from './ambient-occlusion.mjs';
import {drawLobbyCeilingWash,drawLobbyCastShadow,drawLobbyActorShadow,drawLobbyHearthEmission} from './lobby-lighting.mjs';
import {LOBBY_CHESS_TABLE,LOBBY_TARGET_LEVER,LOBBY_DESK_BELL,LOBBY_FLOOR} from './lobby-geometry.mjs';
import {LOBBY_OUTSIDE,LOBBY_ROOM_ART_BOUNDS} from './lobby-room-art.mjs';
import { Animator } from './animation.mjs';
import {characterLightingFrame} from './character-lighting.mjs';
import {resizeGameSurface,LOBBY_PLAYER_SIZE,LOBBY_WORLD_SCALE,graphicsCameraZoom} from './render-settings.mjs';
import {drawLobbyBoard} from './lobby-board.mjs';
import {openWildboundChess} from './wildbound-chess-ui.mjs';
import {drawLobbyChessTable,drawLobbyMapTable,drawLobbyDifficultyTotem,drawLobbyDiceTray,drawLobbyExplorerStation,drawLobbyTarget,drawLobbyTargetLever,drawLobbyDeskBell,drawLobbyFireplace,drawLobbyHopFurniture,drawLobbyHopFurnitureShadow,drawLobbyPlayBall} from './lobby-prop-art.mjs';
import {applyCelShading} from './cel-shading.mjs';
import {drawBansheeSteps} from './banshee-steps.mjs';
import {drawEmbeddedArrow,groupLodgedArrows,drawFlyingArrow,arrowVisualAngle,drawArrowTrail} from './embedded-arrow.mjs';
import {drawBoomerang} from './boomerang.mjs';
import {drawMagicBolt} from './magic-bolt-render.mjs';
import {playerInput} from './inventory-input.mjs';
import {drawMagicBurst} from './magic-bolt-effects.mjs';
import {take} from './items.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {LobbyPractice} from './lobby-practice.mjs';
import {lobbyPracticeInput} from './lobby-input-release.mjs';
import { drawPlayer } from './player-motion.mjs';
import {drawBowAim} from './bow-aim.mjs';
import {paintSwordCharge} from './sword-feel.mjs';
import { controllerButtonNames, controllerFamily, controllerMenuButtons } from './controls.mjs';
import { controllerGlyph } from './controller-glyphs.mjs';
import { ARROW_TYPES } from './quiver.mjs';
import {DAMAGE_COLORS} from './enemy-damage.mjs';
import {LobbyTelevision,drawLobbyTelevision,drawLobbyControllers} from './lobby-tv.mjs';
import {lobbyObjectInReach,lobbyObjectNearby,lobbyLabelY,lobbyPropDepth,lobbyActorDepth,targetReportAlpha,drawSeatedLobbyPlayer,canUseLobbyTV} from './lobby-scene.mjs';
import {TvWildbound} from './tv-wildbound.mjs';
import {deliverTvRecovery} from './tv-recovery.mjs';
import {tickSalvage} from './salvage.mjs';
import {tickLobbyStorage} from './lobby-storage.mjs';
import {drawToys} from './miniature-railway.mjs';
import {spatialMenuNeighbor} from './menu-navigation.mjs';
import {planPlayerPanels,anchoredPopupBox} from './player-panel-layout.mjs';
import {drawPortal} from './portal-art.mjs';
import {drawStarterChest,restockStarterChests} from './starter-chest.mjs';
import {freshCharacter} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {explorerIdleBeat} from './explorer-idle.mjs';
import {blankExplorerPreview} from './blank-explorer.mjs';
import {EXPLORER_PRESET} from './appearance.mjs';
import {drawResurrectionLight} from './level-up.mjs';
import {LOBBY_FIREPLACE_GOAL,LOBBY_BALL_SPAWN,LobbyFireplaceBall} from './lobby-fireplace-ball.mjs';
import {LOBBY_HOP_FURNITURE,LobbyFurnitureStreaks,lobbyHopSeatAt} from './lobby-furniture-streak.mjs';
import {hasLobbyFlooPowder,lobbyFlooDestinations,lobbyFlooUnlocked,lobbyFlooRequirement} from './lobby-floo.mjs';

// All layers share the boot pivot, including when the chooser scales down.
function drawExplorerStand(c){
  c.save();c.scale(2,2);
  const disk=(y,radii,color)=>{
    c.fillStyle=color;
    radii.forEach((r,i)=>c.fillRect(-r,y-i,r*2,i*2+1));
  };
  const rim=[29,28,26,23,19,13];
  disk(4,rim,'#091713');
  disk(3,rim,'#795033');
  disk(2,rim,'#392b21');
  disk(1,rim,'#956336');
  disk(0,rim,'#e4bf76');
  disk(0,[27,26,23,18,11],'#34473c');
  disk(0,[25,24,21,15],'#70816a');
  disk(0,[23,21,17,10],'#526754');
  disk(0,[13,11,7],'#283c32');
  c.fillStyle='#ffe3a0';c.fillRect(-2,6,4,2);c.fillRect(-1,5,2,4);
  c.fillStyle='#42887a';c.fillRect(-1,6,2,2);
  c.restore();
}

export const LOBBY_OBJECTS = [
  {id:'environment',name:'Map table',x:625,y:548},
  {id:'difficulty',name:'Difficulty totem',x:955,y:165},
  {id:'dice-count',name:'Dice tray',x:780,y:548},
  {id:'board',name:'Gameboard',x:770,y:375},
  LOBBY_TARGET_LEVER,
  {id:'character-station',name:'Explorer station',x:635,y:165},
  {id:'television',name:'Arcade TV',x:785,y:165},
  {id:'starter-chest',name:'Starter chest',x:950,y:548},
  LOBBY_DESK_BELL,
  LOBBY_CHESS_TABLE,
];
const HOP_PROPS=LOBBY_HOP_FURNITURE.map(f=>({id:f.id,depth:f.y+f.h,furniture:f}));
const FIREPLACE_PROP={id:'fireplace',depth:LOBBY_FIREPLACE_GOAL.y+2};
const LOBBY_SCENE_PROPS=[...LOBBY_OBJECTS,...HOP_PROPS,FIREPLACE_PROP];
const FLOO_HEARTH={id:'floo-destinations',x:LOBBY_FIREPLACE_GOAL.x,y:LOBBY_FIREPLACE_GOAL.y+15,reach:38};
const LOOK_PRESETS = [
  EXPLORER_PRESET,
  { skin:'#865437', shirt:'#d3b562', pants:'#49372d', shoes:'#272c35', hair:'curls', hairColor:'#272c35' },
  { skin:'#f2d6b3', shirt:'#46799e', pants:'#272c35', shoes:'#593923', hair:'ponytail', hairColor:'#a94955' },
  { skin:'#b97850', shirt:'#a94955', pants:'#3f5e58', shoes:'#49372d', hair:'bob', hairColor:'#d3b562' },
  { skin:'#54372c', shirt:'#d49c3d', pants:'#272c35', shoes:'#593923', hair:'long', hairColor:'#d9d4ba' },
  { skin:'#d9ab76', shirt:'#9a638c', pants:'#49372d', shoes:'#272c35', hair:'mohawk', hairColor:'#d9d4ba' },
];
const DIFFICULTY_DETAILS={
  gentle:['You lose just 1 HP per hit','Zombie bite −6 HP over 30s'],
  adventure:['Hits deal 35% less than on Hard','Zombie bite −15 HP over 3s'],
  wild:['Enemies hit at full strength','Zombie bite −30 HP over 30s'],
};
const MAP_DETAILS={
  swamp:'Old-growth bayou islands, winding rivers, boardwalks, and fireflies.',
  caverns:'Connected limestone chambers, glowing crystals, underground pools, and falling stone.',
  shadow:'Twisted woodland, pale wildlife, luminous wards, and murk wolves.',
  random:'A changing expedition every time.',
  forest:'Lush trails, rivers, and wild creatures.',
  desert:'Dry dunes, mesas, and scarce water.',
  ice:'Frozen ground, snow, and blizzards.',
  house:'A lived-in house with gardens and doors.',
  temple:'Jungle ruins with dangerous encounters.',
  beach:'Turquoise surf, tide pools, sea arches, and a coastal pier.',
  graveyard:'A fenced cemetery, restless graves, black wings, and candlelit crypts.',
};
const MAP_MODE_DETAILS={
  bounded:'The current board-sized expedition, with a clear edge and finale.',
  boundless:'Explore an endless version of your selected map, with connected regions and landmarks. The board clearing stays safe; danger waits beyond it.',
};
export function moveLobbyCharacter(s,input,dt){
  const x=Number.isFinite(input.x)?input.x:0,y=Number.isFinite(input.y)?input.y:0;
  const length=Math.hypot(x,y),scale=180*dt/Math.max(1,length),beforeX=s.x,beforeY=s.y;
  s.x=Math.max(LOBBY_FLOOR.left+8,Math.min(LOBBY_FLOOR.right-8,s.x+x*scale));s.y=Math.max(LOBBY_FLOOR.top+8,Math.min(LOBBY_FLOOR.bottom-8,s.y+y*scale));
  const moved=Math.hypot(s.x-beforeX,s.y-beforeY);
  s.moving=moved>.001;
  if(length>.1){s.faceX=x;s.faceY=y;}
  // Use the same distance-to-gait conversion as Game.move in core.mjs.
  s.step+=moved*.13;
}
export function lobbyCamera(width,height,players=[],multiplier){
  const {left,top,right,bottom}=LOBBY_ROOM_ART_BOUNDS;
  if(players.length){
    const xs=players.map(p=>p.x),ys=players.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const fit=Math.min(width/(maxX-minX+180),height/(maxY-minY+180));
    const zoom=graphicsCameraZoom(players,fit*LOBBY_WORLD_SCALE/2,false,multiplier)*2/LOBBY_WORLD_SCALE;
    const center=(min,max,start,end,half)=>half*2>=end-start?(start+end)/2:Math.max(start+half,Math.min(end-half,(min+max)/2));
    return {x:center(minX,maxX,left,right,width/(2*zoom)),y:center(minY,maxY,top,bottom,height/(2*zoom)),zoom};
  }
  const gutter=Math.min(10,Math.round(Math.min(width,height)*.012));
  const zoom=Math.min(Math.max(1,width-2*gutter)/(right-left),Math.max(1,height-2*gutter)/(bottom-top));
  return {x:(left+right)/2,y:(top+bottom)/2,zoom};
}
export class LobbyState {
  constructor(){
    this.members=new Map();this.countdown=null;this.started=false;this.frodoFarewell=null;
    this.fireplaceBall=new LobbyFireplaceBall();
    this.flooMouse=newFlooMouse();this.frodo=newFrodo();this.frodoFriendship={};
    this.furnitureStreaks=new LobbyFurnitureStreaks();
    this.bellRangAt=-Infinity;
  }
  sync(players){
    const ids=new Set(players.map(p=>p.id));
    let changed=false;
    for(const id of this.members.keys())if(!ids.has(id)){this.members.delete(id);changed=true;}
    for(const [i,p] of players.entries())if(!this.members.has(p.id)){
      this.members.set(p.id,{x:300+i*60,y:480,faceX:0,faceY:-1,step:0,spawned:false,panel:'choose',choice:0,focus:null,held:{},attack:0,creationLook:null,customLook:false,creationColorKey:null,recentColors:[]});changed=true;
    }
    if(changed)this.invalidate(players);
  }
  invalidate(players){for(const p of players)p.ready=false;this.countdown=null;}
  nearest(p,controllers,extra=[]){const s=this.members.get(p.id);return s?.spawned?[...LOBBY_OBJECTS,...extra].filter(o=>lobbyObjectInReach(o,s,controllers)).sort((a,b)=>Math.hypot(s.x-a.x,s.y-a.y)-Math.hypot(s.x-b.x,s.y-b.y))[0]:null;}
  tick(dt,players){
    const ready=players.length>0&&players.every(p=>p.ready&&p.profileId&&this.members.get(p.id)?.spawned&&!this.members.get(p.id)?.panel&&!p.ui&&!p.room&&!p.lobbyDisconnected);
    if(!ready){this.countdown=null;this.frodoFarewell=null;return false;}
    if(this.started)return false;
    if(this.countdown===null)this.frodoFarewell=null;
    this.countdown=(this.countdown??3)-dt;
    // A single short world bubble during the existing countdown. A hidden
    // cat can emerge naturally; never delay a launch or summon him through
    // the room just for this farewell.
    if(this.frodoFarewell===null&&frodoVisible(this.frodo)&&this.frodo.stage!=='emerging'&&players.some(p=>{
      const member=this.members.get(p.id);
      return Math.hypot(member.x-this.frodo.x,member.y-this.frodo.y)<220;
    }))this.frodoFarewell=this.countdown;
    if(this.countdown<=0){this.started=true;return true;}
    return false;
  }
}

export class PlayableLobby {
  constructor({root,game,profiles,start,sound,startWilds=()=>{},onTrainEnter=()=>{},onExplorerSelected=()=>{}}){
    Object.assign(this,{root,getGame:game,profiles,start,sound,startWilds,onTrainEnter,onExplorerSelected});this.state=new LobbyState();this.nodes=new Map();this.practice=new LobbyPractice();this.practice.onSound=sound;this.television=new LobbyTelevision();
    this.boardReadyMenuOpen=false;this.boardReadyNode=null;
    this.animator=new Animator();this.labels=[];
    this.configurePractice();
    this.difficultyArt=new Image();this.difficultyArt.src=new URL('../assets/difficulty-icons.png',import.meta.url).href;
    this.mapArt=new Image();this.mapArt.src=new URL('../assets/map-icons.png',import.meta.url).href;
    this.beachArt=new Image();this.beachArt.src=new URL('../assets/beach-background-v1.png',import.meta.url).href;
    this.cemeteryArt=new Image();this.cemeteryArt.src=new URL('../assets/map-cemetery-v1.png',import.meta.url).href;
    this.realmMapArt=Object.fromEntries(['swamp','caverns','shadow'].map(env=>{const image=new Image();image.src=new URL(`../assets/inventory-environment-${env}-v1.png`,import.meta.url).href;return [env,image];}));
    root.classList.add('playable-lobby');
    const area=document.createElement('div');area.className='lobby-world';
    area.innerHTML='<canvas width="1024" height="620" aria-label="Playable lobby: move with WASD or left stick. E or the primary controller button interacts with nearby objects."></canvas><div class="world-crt-surface" data-crt-surface="lobby" aria-hidden="true" hidden></div><div class="lobby-panels"></div><div class="lobby-countdown" aria-live="polite"></div>';
    root.querySelector('#player-slots').before(area);this.area=area;this.canvas=area.querySelector('canvas');this.panels=area.querySelector('.lobby-panels');registerCrtSurface(area.querySelector('[data-crt-surface=lobby]'));
    root.querySelector('.party-heading h1').textContent='Gather around the board';
    this.defaultHelp='Enter / A: join · WASD / left stick: move · E / Y (X on Switch): interact · F / X (Y on Switch): attack · J / A (B on Switch): jump · RT / ZR / Space: dash · LT / ZL: hold position / aim · D-pad Up / P: storage portal · LB / L / H: potion · TV: D-pad / arrows move; A (Z key) jumps twice; X runs (X key); down enters pipes; walk away to leave';
    root.querySelector('.party-help').textContent=this.defaultHelp;
    this.canvas.onclick=e=>{
      const p=this.getGame().players.find(p=>p.device==='keyboard');if(!p)return;
      const r=this.canvas.getBoundingClientRect(),view=this.playView(r.width,r.height);
      const x=view.x+(e.clientX-r.left-r.width/2)/view.zoom,y=view.y+(e.clientY-r.top-r.height/2)/view.zoom;
      if(this.boardReadyMenuOpen||this.tvWildbound||this.television.players.has(p.id)||this.state.members.get(p.id)?.panel||p.room||p.lobbyDisconnected)return;
      const o=this.interactionFor(p);
      if(o&&Math.hypot(o.x-x,o.y-y)<(o.id==='fireplace-ball'?24:65))this.open(p,o.id);
    };
    for(const id of ['map-mode','environment','difficulty','dice-count'])document.getElementById(id).addEventListener('change',()=>this.state.invalidate(this.getGame().players));
  }
  configurePractice(){
    this.practice.onSound=this.sound;
    this.practice.bindBallTarget(this.state.fireplaceBall);
    this.practice.persist=()=>{
      const game=this.getGame();
      for(const a of this.practice.players){
        const p=game.players.find(p=>p.id===a.id);
        if(!p)continue;
        p.hunterPet=a.hunterPet;
        if(a.npcQuests?.owl_emporium)(p.npcQuests??={}).owl_emporium=a.npcQuests.owl_emporium;
      }
      game.persist();
    };
    this.practice.onLobbyPickup=actor=>{const p=this.getGame().players.find(p=>p.id===actor.id);if(p){p.inventory=structuredClone(actor.inventory);p.field=structuredClone(actor.field);this.getGame().persist();}};
    this.practice.onPetFeed=(a,food)=>{const p=this.getGame().players.find(p=>p.id===a.id);return !!p&&take(p.inventory,food);};
    this.getGame().companionCareTarget=p=>{
      if(this.getGame().phase!=='lobby')return null;
      const player=this.practice.players.find(actor=>actor.id===p.id);
      return player?{game:this.practice,player}:null;
    };
    this.getGame().lobbyToyTrainTarget=p=>{
      const game=this.getGame(),s=this.state.members.get(p.id);
      if(game.phase!=='lobby'||!s?.spawned||s.panel||p.room||p.lobbyDisconnected||this.tvWildbound)return null;
      // Owned inventory stays on the real explorer; the temporary train and
      // collision coordinates belong only to the separate lobby simulation.
      return {game:this.practice,player:{...p,x:s.x,y:s.y,faceX:s.faceX,faceY:s.faceY}};
    };
    this.getGame().canDropLobbyItem=p=>!!this.state.members.get(p.id)?.spawned;
    this.getGame().dropLobbyItem=(p,type,qty,metadata)=>this.dropItem(p,type,qty,metadata);
  }
  reset(){delete this.getGame().tvWorld;this.practice=new LobbyPractice();this.state=new LobbyState();this.configurePractice();this.television.reset();this.tvWildbound=null;this.starterChestArt=null;this.lobbyVictoryArt=null;this.nodes.clear();this.panels.replaceChildren();const help=this.root?.querySelector('.party-help');if(help){help.classList.remove('tv-guide');help.textContent=this.defaultHelp;}}
  interactionFor(p){
    const s=this.state.members.get(p.id);
    const station=this.state.nearest(p,this.television?.controllers,this.getGame().lobbyVictoryChest?[LOBBY_VICTORY_CHEST]:[]),ball=this.state.fireplaceBall;
    const mouse=flooMouseInteraction(this.state.flooMouse);
    if(s?.spawned&&mouse&&lobbyObjectInReach(mouse,s))return mouse;
    if(frodoCanSpeak(this.state.frodo,s,station))return frodoInteraction(this.state.frodo);
    if(s?.spawned&&lobbyObjectInReach(FLOO_HEARTH,s)){discoverFloo(this.getGame(),p,'lobby');if(!this.canUseFloo(p))return {...FLOO_HEARTH,id:'tend-lobby-fire'};}
    if(this.canUseFloo(p))return FLOO_HEARTH;
    if(!s?.spawned||!ball.canKick(s))return station;
    const {x,y}=ball;
    if(station&&Math.hypot(s.x-station.x,s.y-station.y)<=Math.hypot(s.x-x,s.y-y))return station;
    return {id:'fireplace-ball',x,y};
  }
  canUseFloo(p){
    const member=this.state.members.get(p.id);
    return member?.spawned&&!this.state.flooTrip&&this.state.fireplaceBall.lit&&hasLobbyFlooPowder(p)&&
      lobbyObjectInReach(FLOO_HEARTH,member);
  }
  showFlooPanel(p,panel,focus=0){
    const member=this.state.members.get(p.id);
    member.panel=panel;member.focus=focus;
    this.renderPanel(p);
  }
  requestFlooTrip(player,destination){
    if(!this.canUseFloo(player))return this.close(player);
    const players=this.getGame().players;
    const current=lobbyFlooDestinations(player,players).find(h=>h.id===destination?.id);
    if(!current||current.disabled){this.showFlooError(player,current?.detail||'That destination is no longer linked.');return;}
    destination=current;
    if(!lobbyFlooUnlocked(this.getGame()))return this.showFlooError(player,lobbyFlooRequirement);
    if(players.some(p=>!p.profileId||!this.state.members.get(p.id)?.spawned||p.lobbyDisconnected||p.device?.startsWith('net:'))){
      this.showFlooError(player,'Every local explorer needs a selected character and an active controller or keyboard.');
      return;
    }
    this.state.invalidate(players);
    this.state.flooTrip={game:this.getGame(),player,destination,voters:players.map(p=>({player:p,device:p.device,accepted:p===player}))};
    this.showFlooPanel(player,'floo-wait');
    this.advanceFlooTrip();
  }
  showFlooError(player,message){
    const member=this.state.members.get(player.id);
    if(!member)return;
    member.flooError=message;
    this.showFlooPanel(player,'floo-destinations');
  }
  closeFlooTrip(trip,message){
    if(this.state.flooTrip!==trip)return;
    delete this.state.flooTrip;
    for(const {player} of trip.voters){
      if(this.state.members.get(player.id)?.panel?.startsWith('floo-'))this.close(player);
    }
    if(message&&this.canUseFloo(trip.player))this.showFlooError(trip.player,message);
  }
  voteFlooTrip(player,accepted){
    const trip=this.state.flooTrip;
    const vote=trip?.voters.find(voter=>voter.player===player&&voter.device===player.device);
    if(!vote||trip.starting)return;
    if(!accepted){this.closeFlooTrip(trip,'Floo trip canceled.');return;}
    vote.accepted=true;
    this.showFlooPanel(player,'floo-wait');
    this.advanceFlooTrip();
  }
  advanceFlooTrip(){
    const trip=this.state.flooTrip;
    if(!trip||trip.starting)return;
    const game=this.getGame();
    if(game!==trip.game||game.players.length!==trip.voters.length||trip.voters.some(({player,device})=>
      !game.players.includes(player)||player.device!==device||player.lobbyDisconnected||!this.state.members.get(player.id)?.spawned)){
      this.closeFlooTrip(trip,'The party changed. Choose a destination again.');
      return;
    }
    for(const {player,accepted} of trip.voters){
      const member=this.state.members.get(player.id);
      if(!accepted&&!member.panel&&!player.ui&&!player.room)this.showFlooPanel(player,'floo-vote',1);
    }
    if(trip.voters.some(voter=>!voter.accepted))return;
    trip.starting=true;
    this.startWilds(trip.player,()=>this.closeFlooTrip(trip),{flooDestinationId:trip.destination.id}).then(result=>{
      if(this.state.flooTrip===trip)this.closeFlooTrip(trip,result?.reason||'The fireplace could not open a route.');
    });
  }
  dropItem(player,type,qty,metadata={}){const member=this.state.members.get(player.id);if(!member?.spawned)return false;return this.practice.dropLoot(member.x,member.y,type,qty,player.name+' dropped',true,{...metadata,playerDropped:true});}
  returnFromTv(){
    const game=this.getGame();
    this.tvWildbound?.releaseOwnedDrops();
    for(const p of game.players)if(this.tvWildbound?.players.has(p.id))p.ui=null;
    game.persist();this.reset();this.keepSelectedPlayers();this.draw();
  }
  keepSelectedPlayers(players=this.getGame().players){
    this.state.sync(players);
    for(const [i,p] of players.entries()){
      const s=this.state.members.get(p.id);
      if(!s||!p.profileId)continue;
      Object.assign(s,{spawned:true,panel:null,x:300+i*60,y:480,faceX:0,faceY:-1,step:0});
      const heroes=this.available(p),index=heroes.findIndex(h=>h.id===p.profileId);
      s.choice=index>=0?index:0;
      p.ready=false;
    }
  }
  sync(){
    const game=this.getGame(),players=game.players;this.state.sync(players);
    const walls=this.practice.house.walls,index=walls.findIndex(w=>w.id==='victory-chest');
    if(game.lobbyVictoryChest&&index<0)walls.push({...LOBBY_VICTORY_FOOTPRINT});
    else if(!game.lobbyVictoryChest&&index>=0)walls.splice(index,1);
    for(const [id,node] of this.nodes)if(!players.some(p=>p.id===id)){node.remove();this.nodes.delete(id);}
    for(const p of players){
      const {panel}=this.state.members.get(p.id),node=this.nodes.get(p.id);
      if(panel&&(!node||(panel==='choose'&&!!node._idlePreview?.soloPortrait!==(globalThis.wildboundHandheld?.enabled===true&&this.getGame().players.length===1))||(panel==='environment'&&(node.wildsLocked!==!wildsUnlocked(this.getGame())||node.classicKey!==partyClassicAreas(this.getGame().players).join(',')))))this.renderPanel(p);
    }
    if(this.boardReadyMenuOpen&&!this.boardReadyNode)this.renderBoardReadyMenu();
    if(this.boardReadyMenuOpen)this.syncBoardReadyMenu();
    this.positionPanels();
    const count=players.filter(p=>p.ready).length;
    this.root.querySelector('#party-status').textContent=players.length?`${count} / ${players.length} ready · Walk to an object to interact`:'Press Enter or a controller button to join';
  }
  playView(width,height){
    const members=this.getGame().players.filter(p=>!p.room&&!p.lobbyDisconnected).map(p=>this.state.members.get(p.id)).filter(s=>s?.spawned);
    const now=globalThis.performance?.now?.()??0,target=cameraZoomMultiplier();
    if(this.graphicsZoomAt===undefined||!members.length)this.graphicsZoom=target;
    else this.graphicsZoom+=(target-this.graphicsZoom)*(1-Math.exp(-Math.min(.1,Math.max(0,(now-this.graphicsZoomAt)/1000))*8));
    if(Math.abs(target-this.graphicsZoom)<.0001)this.graphicsZoom=target;
    this.graphicsZoomAt=now;
    return lobbyCamera(width,height,members,this.graphicsZoom);
  }
  positionPanels(){
    if(!this.panels)return;
    const players=this.getGame().players,open=players.filter(p=>this.nodes.has(p.id));
    const bounds=this.panels.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    const canvasBounds=this.canvas.getBoundingClientRect(),view=this.playView(canvasBounds.width,canvasBounds.height);
    const viewportKey=[bounds.width,bounds.height,canvasBounds.left-bounds.left,canvasBounds.top-bounds.top,canvasBounds.width,canvasBounds.height].join('|');
    const resized=viewportKey!==this.panelViewportKey;
    const shortExpedition=p=>this.nodes.get(p.id)?.matches('.expedition-menu:not(.is-classic)');
    const mouse=open.some(p=>this.state.members.get(p.id)?.panel==='floo-witch')?flooMouseInteraction(this.state.flooMouse):null;
    const cat=open.some(p=>this.state.members.get(p.id)?.panel==='board-cat')?frodoInteraction(this.state.frodo):null;
    const key=[viewportKey,players.length,view.x,view.y,view.zoom,mouse?.x,mouse?.y,cat?.x,cat?.y,...open.map(p=>`${p.id}:${this.state.members.get(p.id)?.panel}:${shortExpedition(p)}`)].join('|');
    if(key===this.panelLayoutKey)return;
    this.panelViewportKey=viewportKey;
    const expeditionGrid=open.length>1&&open.every(p=>this.state.members.get(p.id)?.panel==='environment');
    const pairedCreators=open.length===2&&open.every(p=>this.state.members.get(p.id)?.panel==='create');
    const emptyChooserSize={width:284,height:300},savedChooserSize={width:340,height:520};
    const chooserSize=p=>this.nodes.get(p.id).classList.contains('empty-chooser')?emptyChooserSize:savedChooserSize;
    this.panels.classList.toggle('expedition-grid',expeditionGrid);
    const layout=planPlayerPanels(players,open,bounds.width,bounds.height,{
      width:p=>universalDialoguePanel(this.nodes.get(p.id))?(this.nodes.get(p.id).classList.contains('ud-rich')?400:330):this.state.members.get(p.id)?.panel==='environment'?440:this.state.members.get(p.id)?.panel==='board'?300:['choose','confirm-delete'].includes(this.state.members.get(p.id)?.panel)?chooserSize(p).width:this.state.members.get(p.id)?.panel==='create'?540:280,
      height:p=>universalDialoguePanel(this.nodes.get(p.id))?440:this.state.members.get(p.id)?.panel==='dice-count'?280:this.state.members.get(p.id)?.panel==='difficulty'?430:this.state.members.get(p.id)?.panel==='environment'?780:this.state.members.get(p.id)?.panel==='board'?310:this.state.members.get(p.id)?.panel==='create'?560:['choose','confirm-delete'].includes(this.state.members.get(p.id)?.panel)?chooserSize(p).height:390,
    });
    if(expeditionGrid){
      const columns=bounds.width>=720?2:1,rows=Math.ceil(open.length/columns),gap=10,rosterHeight=78;
      const width=Math.min(540,(bounds.width-(columns+1)*gap)/columns);
      const height=Math.max(160,(bounds.height-rosterHeight-(rows+1)*gap)/rows);
      const left=(bounds.width-columns*width-(columns-1)*gap)/2;
      open.forEach((p,i)=>layout.set(p.id,{width,height,x:left+(i%columns)*(width+gap),y:rosterHeight+gap+Math.floor(i/columns)*(height+gap)}));
    }
    if(pairedCreators){
      const gap=8,width=Math.min(540,(bounds.width-3*gap)/2),height=Math.min(560,bounds.height-2*gap);
      open.forEach((p,index)=>layout.set(p.id,{width,height,x:index===0?gap:bounds.width-gap-width,y:gap}));
    }
    for(const p of open){
      const box=layout.get(p.id),panel=this.nodes.get(p.id);
      if(shortExpedition(p))box.height=Math.round(box.height*2/3);
      const chooser=['choose','confirm-delete'].includes(this.state.members.get(p.id)?.panel);
      const {width:cardWidth,height:cardHeight}=chooserSize(p);
      // Compact the card in small windows without letting its text become tiny.
      const scale=chooser?Math.max(.8,Math.min(1,bounds.width/960,bounds.height/640,box.width/cardWidth,box.height/cardHeight)):1;
      if(chooser){
        const width=Math.min(box.width,cardWidth*scale),height=Math.min(box.height,cardHeight*scale);
        if(box.side==='right')box.x+=box.width-width;
        if([2,3].includes(players.indexOf(p)%4))box.y+=box.height-height;
        box.width=width;box.height=height;
      }
      if(players.length===1&&open.length===1&&['choose','confirm-delete'].includes(this.state.members.get(p.id)?.panel)){
        box.x=(bounds.width-box.width)/2;box.y=(bounds.height-box.height)/2;
      }
      if(this.state.members.get(p.id)?.panel==='environment'&&players.length===1){box.x=(bounds.width-box.width)/2;box.y=(bounds.height-box.height)/2;}
      const isDialogue=universalDialoguePanel(panel),dialogueKind=this.state.members.get(p.id)?.panel,mouseDialogue=dialogueKind==='floo-witch'?mouse:dialogueKind==='board-cat'?cat:null;
      const phoneDialogue=isDialogue&&open.length===1&&bounds.width<500&&bounds.height>bounds.width;
      if(isDialogue){
        const maxWidth=open.length===1?bounds.width-16:box.width;
        const maxHeight=open.length===1?bounds.height-32:box.height;
        const size=dialogueDimensions(panel,{width:maxWidth,height:maxHeight,portrait:phoneDialogue,touch:p.device==='keyboard'&&document.body.classList.contains('touch-input-enabled')||phoneDialogue});
        if(box.side==='right')box.x+=box.width-size.width;
        box.width=size.width;box.height=size.height;
        if(phoneDialogue){box.x=(bounds.width-box.width)/2;box.y=Math.max(8,bounds.height-box.height-18);}
      }
      if(mouseDialogue&&open.length===1&&!phoneDialogue){
        // Project the live tutor's position (not its original fireplace spawn) through the lobby camera.
        const x=canvasBounds.left-bounds.left+canvasBounds.width/2+(mouseDialogue.x-view.x)*view.zoom;
        const y=canvasBounds.top-bounds.top+canvasBounds.height/2+(mouseDialogue.y-16-view.y)*view.zoom;
        Object.assign(box,anchoredPopupBox(bounds.width,bounds.height,box.width,box.height,x,y));
        // Prefer an unobstructed side of the tiny NPC rather than covering it at the left edge.
        if(x+12+box.width<=bounds.width-8)box.x=x+12;
      }
      if(isDialogue&&!mouseDialogue&&open.length===1&&!phoneDialogue){
        const x=canvasBounds.left-bounds.left+canvasBounds.width/2+(LOBBY_FIREPLACE_GOAL.x-view.x)*view.zoom;
        const y=canvasBounds.top-bounds.top+canvasBounds.height/2+(LOBBY_FIREPLACE_GOAL.y-28-view.y)*view.zoom;
        Object.assign(box,anchoredPopupBox(bounds.width,bounds.height,box.width,box.height,x,y));
        if(x+12+box.width<=bounds.width-8)box.x=x+12;
      }
      if(['difficulty','dice-count'].includes(this.state.members.get(p.id)?.panel)){
        panel.style.transition='none';
        const menu=this.state.members.get(p.id)?.panel;
        const totem=LOBBY_OBJECTS.find(o=>o.id===menu);
        const x=canvasBounds.left-bounds.left+canvasBounds.width/2+(totem.x-view.x)*view.zoom;
        const y=canvasBounds.top-bounds.top+canvasBounds.height/2+(totem.y-view.y)*view.zoom;
        Object.assign(box,anchoredPopupBox(bounds.width,bounds.height,box.width,box.height,x,y));
        if(menu==='dice-count'){
          box.x=Math.max(8,Math.min(bounds.width-box.width-8,x-box.width/2));
          box.y=Math.max(8,Math.min(bounds.height-box.height-8,y-box.height-35*view.zoom));
        }
      }
      panel.style.position='absolute';panel.style.boxSizing='border-box';
      // A viewport resize must be immediate; party joins may still animate docks.
      if(resized||expeditionGrid||pairedCreators||isDialogue)panel.style.transition='none';else panel.style.removeProperty('transition');
      panel.style.zoom=String(scale);
      panel.style.left=box.x/scale+'px';panel.style.top=box.y/scale+'px';
      panel.style.width=box.width/scale+'px';panel.style.height=box.height/scale+'px';panel.style.maxHeight=box.height/scale+'px';
    }
    this.panelLayoutKey=key;
  }
  open(p,panel){
    const s=this.state.members.get(p.id);if(!s?.spawned||p.ui)return;
    if(['board','television','chess-table','environment','dice-count','character-station','starter-chest','hop-stool','hop-ottoman','hop-bench'].includes(panel)&&!(panel==='television'&&this.state.frodo.furniturePlay?.scene==='television'))interruptFrodoFurniture(this.state.frodo);
    if(panel==='board-cat'){if(!frodoCanSpeak(this.state.frodo,s,this.state.nearest(p,this.television?.controllers)))return;s.frodoTopic='hello';delete s.frodoNotice;frodoEmote(this.state.frodo);}
    if(panel==='floo-witch'){const mouse=flooMouseInteraction(this.state.flooMouse);if(!mouse||!lobbyObjectInReach(mouse,s))return;setMouseEmote(this.state.flooMouse,'!');delete s.witchNotice;delete s.mouseTradeMenu;}
    if(panel==='floo-destinations'){
      if(!this.canUseFloo(p))return;
      delete s.flooError;
      this.showFlooPanel(p,panel);
      this.sound?.('ui');
      return;
    }
    if(panel==='desk-bell'){
      if(this.practice.time-this.state.bellRangAt<.65)return;
      this.state.bellRangAt=this.practice.time;
      this.sound?.('lobbyBell',LOBBY_DESK_BELL);
      return;
    }
    if(panel==='fireplace-ball'){
      const ball=this.state.fireplaceBall;
      if(ball.kick({...s,id:p.id}))this.sound?.('lobbyKick',ball);
      return;
    }
    if(panel==='chess-table'){
      if(p.room||p.lobbyDisconnected||!lobbyObjectInReach(LOBBY_CHESS_TABLE,s))return;
      const sessions=this.chessPractice??=new WeakMap();
      // Practice chess is isolated from character saves, but every actual lobby
      // explorer can be offered a seat. Unassigned controllers can join as
      // temporary chess guests without creating a new adventure character.
      const guests=this.getGame().players.filter(q=>q.id===p.id||(!q.room&&!q.lobbyDisconnected&&this.state.members.get(q.id)?.spawned)).map(q=>{
        let guest=sessions.get(q);
        if(!guest){guest={id:q.id,hp:100,field:{chessArmies:{wizard:true}}};sessions.set(q,guest);}
        const member=this.state.members.get(q.id);
        Object.assign(guest,{name:q.name,device:q.device,controllerFamily:q.controllerFamily,x:member?.x,y:member?.y,inventory:q.inventory,equipment:q.equipment});
        return guest;
      });
      const guest=guests.find(q=>q.id===p.id);
      if(openWildboundChess({players:guests,phase:'lobby',chessGuestControllers:true,trainAudio:this.getGame()?.trainAudio},guest,'lobby:chess')){
        this.state.invalidate(this.getGame().players);this.sound?.('ui');
      }
      return;
    }
    if(panel==='board'){this.openBoardReadyMenu(p);return;}
    if(panel==='target-lever'){this.practice.toggleTargets();this.sound?.('ui');return;}
    if(panel==='television'){
      if(!canUseLobbyTV(s,this.practice.players.find(a=>a.id===p.id)||s,this.television.controllers))return;
      const requestedSlot=s.x<785?0:1;
      if(this.television.join(p.id,requestedSlot)){const slot=this.television.players.get(p.id).slot;Object.assign(s,{x:785+(slot?62:-62),y:234,faceX:0,faceY:-1});const actor=this.practice.players.find(a=>a.id===p.id);if(actor)Object.assign(actor,{x:s.x,y:s.y,faceX:0,faceY:-1,jumpHeight:0,groundHeight:0,jumpVelocity:0,wingHover:false,dashTime:0,slideX:0,slideY:0,attack:0,charge:0,queuedAttack:null,bowAiming:false,blocking:false});this.sound?.('ui');}return;
    }
    if(panel==='character-station'){this.openCharacterStation(p);return;}
    if(panel==='victory-chest'&&this.getGame().lobbyVictoryChest){
      this.getGame().openInventory(p,'victory');
      s.inventoryRelease=true;this.state.invalidate(this.getGame().players);return;
    }
    if(panel==='starter-chest'){
      this.getGame().openInventory(p,'starter');
      s.inventoryRelease=true;this.state.invalidate(this.getGame().players);return;
    }
    if(panel==='environment')delete s.expeditionDraft;
    s.panel=panel;s.focus=0;this.renderPanel(p);this.sound?.('ui');
  }
  openCharacterStation(p){
    const s=this.state.members.get(p.id);if(!s||p.ui)return;
    const heroes=this.available(p),index=heroes.findIndex(h=>h.id===p.profileId);
    s.panel='choose';s.focus=null;s.choice=index>=0?index:0;s.characterHold=0;
    p.ready=false;this.state.countdown=null;this.renderPanel(p);this.sound?.('ui');
  }
  close(p){const s=this.state.members.get(p.id);delete s.expeditionDraft;s.panel=null;s.panelInputRelease=true;s.practiceClosing=true;this.nodes.get(p.id)?.remove();this.nodes.delete(p.id);this.panelLayoutKey=null;this.positionPanels();this.sound?.('close');}
  leave(p){
    const game=this.getGame();
    this.close(p);
    game.players=game.players.filter(player=>player!==p);
    this.state.members.delete(p.id);
    this.state.invalidate(game.players);
    this.refreshChoosers();
  }
  closeCharacterPicker(p){
    if(this.state.members.get(p.id)?.spawned)this.close(p);
    else this.leave(p);
  }
  isPlayingTelevision(device){const player=this.getGame().players.find(p=>p.device===device);return !!player&&!!this.television?.players.has(player.id);}
  openBoardReadyMenu(player){
    if(this.state.flooTrip)return;
    if(!this.boardReadyMenuOpen)this.state.invalidate(this.getGame().players);
    else if(player)player.ready=false;
    this.state.countdown=null;this.boardReadyMenuOpen=true;
    if(!this.boardReadyNode){
      this.renderBoardReadyMenu();this.ballotNonce=crypto.randomUUID();this.inviteRoom?.(this.ballotNonce,lobbyWildsChoice(this.getGame()));
    }
    this.syncBoardReadyMenu();
  }
  closeBoardReadyMenu(){
    // Closing ready/back owns this press until release, just like player panels.
    for(const s of this.state.members.values())s.practiceClosing=true;
    this.boardReadyMenuOpen=false;this.state.countdown=null;
    this.boardReadyNode?.remove();this.boardReadyNode=null;
    this.sync();
  }
  toggleBoardPlayerReady(player){
    if(!this.boardReadyMenuOpen||!player||!player.profileId||player.lobbyDisconnected)return;
    player.ready=!player.ready;this.sound?.(player.ready?'ready':'ui');
    this.syncBoardReadyMenu();
    const players=this.getGame().players;
    if(players.length&&players.every(p=>p.ready&&p.profileId&&this.state.members.get(p.id)?.spawned&&!p.lobbyDisconnected))this.closeBoardReadyMenu();
  }
  renderBoardReadyMenu(){
    this.boardReadyNode?.remove();this.boardReadyNode=null;
    const game=this.getGame(),panel=document.createElement('section');
    panel.className='lobby-player-panel board-menu board-ready-menu';
    panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Shared board setup and ready check');
    const heading=document.createElement('h2');heading.textContent='Ready to begin?';panel.append(heading);
    const levelSelect=document.getElementById('environment'),difficultySelect=document.getElementById('difficulty'),modeSelect=document.getElementById('map-mode'),diceSelect=document.getElementById('dice-count');
    const settings=document.createElement('div');settings.className='board-ready-settings';
    const addSetting=(kind,label,value,detail,drawIcon)=>{
      const card=document.createElement('div');card.className='board-ready-setting board-ready-'+kind;
      const icon=document.createElement('canvas');icon.width=icon.height=56;icon.className='board-ready-setting-icon';
      drawIcon?.(icon.getContext('2d'));
      const copy=document.createElement('span');copy.className='board-ready-setting-copy';
      const eyebrow=document.createElement('small');eyebrow.textContent=label;
      const name=document.createElement('strong');name.textContent=value;
      const description=document.createElement('span');description.textContent=detail;
      copy.append(eyebrow,name,description);card.append(icon,copy);settings.append(card);
    };
    const difficulty=difficultySelect?.value||game.difficulty||'adventure';
    addSetting('difficulty','DIFFICULTY',difficultySelect?.selectedOptions?.[0]?.text||'Adventure',(DIFFICULTY_DETAILS[difficulty]||DIFFICULTY_DETAILS.adventure).join('\n'),c=>this.drawDifficulty(c,difficulty,0,0,56));
    const choice=lobbyWildsChoice(game),wildbound=!!game.houseWorldsEnabled;
    const level=choice?(choice==='final'?'Wildbound':'The Wilds'):wildbound?'Wildbound worlds':levelSelect?.selectedOptions?.[0]?.text||'Forest';
    const levelKey=choice?'forest':wildbound?'house':levelSelect?.value||'forest';
    addSetting('level','LEVEL',level,choice?(choice==='final'?'The first portal opens the mist in the garden.':'Start together at the Homestead and explore on foot or by rail.'):wildbound?'Travel from home to nine worlds.':MAP_DETAILS[levelKey]||'Explore this destination.',c=>this.drawMapIcon(c,levelKey,0,0,56));
    const badges=document.createElement('div');badges.className='board-ready-badges';
    for(const [label,value,cls] of [
      ['MAP MODE',choice?'Shared Wilds':modeSelect?.value==='boundless'?'Boundless':'Bounded','map-mode'],
      ['DICE',diceSelect?.selectedOptions?.[0]?.text||'Two dice','dice-count'],
    ]){const badge=document.createElement('span');badge.className='board-ready-badge '+cls;badge.append(document.createElement('small'),document.createElement('strong'));badge.firstChild.textContent=label;badge.lastChild.textContent=value;badges.append(badge);}
    const summary=document.createElement('div');summary.className='board-ready-summary';
    summary.append(settings,badges);panel.append(summary);
    const help=document.createElement('div');help.className='board-ready-help';
    const readyCount=document.createElement('span');readyCount.className='board-ready-count';
    help.append('Party',readyCount);panel.append(help);
    const roster=document.createElement('div');roster.className='board-ready-roster';roster.setAttribute('aria-live','polite');panel.append(roster);
    const actions=document.createElement('div');actions.className='board-ready-actions';
    const keyboard=game.players.find(p=>p.device==='keyboard'),pad=game.players.find(p=>p.device?.startsWith('pad:'));
    const device=pad&&getGamepads()?.[Number(pad.device.slice(4))];
    const family=device?controllerFamily(device):pad?.controllerFamily||'xbox';
    const menuButtons=controllerMenuButtons(device||family);
    const menuGlyph=action=>controllerGlyph(document.createElement('canvas'),family,'button',{action,index:menuButtons[action]});
    const menuNames=controllerButtonNames(family);
    const keyHint=(direction,label)=>{
      const hint=document.createDocumentFragment();
      if(keyboard){const key=document.createElement('span');key.className='board-ready-keyboard-key';key.textContent=label;hint.append(key);}
      if(pad||!keyboard){if(keyboard)hint.append(document.createTextNode(' / '));hint.append(menuGlyph(direction));}
      return hint;
    };
    const ready=panel.ownerDocument.createElement('button');
    ready.className='board-ready-confirm';ready.onclick=()=>this.toggleBoardPlayerReady(keyboard||game.players.find(p=>!p.ready)||game.players[0]);
    ready.dataset.controllerKey=menuNames[menuButtons.confirm];
    ready.append(keyHint('confirm','Enter'));const readyText=document.createElement('span');readyText.className='board-ready-action-label';ready.append(readyText);
    const back=panel.ownerDocument.createElement('button');back.className='board-ready-back';back.onclick=()=>this.closeBoardReadyMenu();
    back.dataset.controllerKey=menuNames[menuButtons.back];
    back.append(keyHint('back','Esc'));const backText=document.createElement('span');backText.className='board-ready-action-label';back.append(backText);
    actions.append(ready,back);panel.append(actions);

    this.boardReadyNode=panel;this.panels.append(panel);this.syncBoardReadyMenu();
    const dismissInvalidIcons=()=>{if(this.boardReadyMenuOpen&&this.boardReadyNode===panel)this.renderBoardReadyMenu();};
    if(!this.difficultyArt.complete)this.difficultyArt.addEventListener('load',dismissInvalidIcons,{once:true});
    if(!this.mapArt.complete)this.mapArt.addEventListener('load',dismissInvalidIcons,{once:true});
  }
  syncBoardReadyMenu(){
    const panel=this.boardReadyNode;if(!panel)return;
    const game=this.getGame(),roster=panel.querySelector('.board-ready-roster');
    roster.replaceChildren();
    for(const [i,p] of game.players.entries()){
      const row=document.createElement('div');row.className='board-ready-player';row.classList.toggle('is-ready',!!p.ready&&!p.lobbyDisconnected);row.style.setProperty('--player-color',p.color||'#8fcdb3');
      const marker=document.createElement('i');marker.setAttribute('aria-hidden','true');
      const copy=document.createElement('span'),name=document.createElement('strong'),device=document.createElement('small');
      name.textContent=p.name||'Player '+(i+1);
      device.textContent=p.device==='keyboard'?'Keyboard':p.device?.startsWith('pad:')?'Controller '+(Number(p.device.slice(4))+1):'Online';
      copy.append(name,device);const status=document.createElement('b');status.textContent=p.lobbyDisconnected?'OFFLINE':p.ready?'READY':'WAITING';row.append(marker,copy,status);roster.append(row);
    }
    const keyboard=game.players.find(p=>p.device==='keyboard'),pad=game.players.find(p=>p.device?.startsWith('pad:')),ready=panel.querySelector('.board-ready-confirm');
    const choice=lobbyWildsChoice(game);
    const action=game.players.length>1&&pad?'Toggle ready':keyboard?.ready?'Cancel ready':
      game.players.length>1?'Ready up':choice==='final'?'Play Wildbound':choice?'Explore The Wilds':'Start expedition';
    ready.querySelector('.board-ready-action-label').textContent=action;
    ready.setAttribute('aria-label',`${[keyboard?'Enter':'',pad||!keyboard?ready.dataset.controllerKey:''].filter(Boolean).join(' or ')} · ${action}`);
    ready.disabled=!game.players.some(p=>p.profileId&&!p.lobbyDisconnected);
    const back=panel.querySelector('.board-ready-back');
    back.setAttribute('aria-label',`${[keyboard?'Escape':'',pad||!keyboard?back.dataset.controllerKey:''].filter(Boolean).join(' or ')} · Back to lobby`);
    back.querySelector('.board-ready-action-label').textContent='Back to lobby';
    const help=panel.querySelector('.board-ready-help');
    help.querySelector('.board-ready-count').textContent=game.players.length?`${game.players.filter(p=>p.ready&&!p.lobbyDisconnected).length} / ${game.players.length} ready`:'Join with a controller or press Enter. ';
  }
  setWildboundMode(enabled){
    const g=this.getGame();g.houseWorldsEnabled=enabled;localStorage.setItem('wildbound-mode',enabled?'on':'off');
    if(enabled){const env=document.getElementById('environment'),mode=document.getElementById('map-mode');env.value='house';env.dispatchEvent(new Event('change'));mode.value='bounded';mode.dispatchEvent(new Event('change'));}
    if(g.phase==='lobby'){g.environment=enabled?'house':document.getElementById('environment').value;g.mapMode=enabled?'bounded':document.getElementById('map-mode').value;}
    this.state.invalidate(g.players);
  }
  mapPreviewEnvironment(){return [...this.nodes.values()].find(panel=>panel.classList.contains('expedition-menu'))?.dataset.mapPreview||(this.getGame().houseWorldsEnabled?'house':document.getElementById('environment').value);}
  refreshMapMenus(){for(const p of this.getGame().players)if(this.state.members.get(p.id)?.panel==='environment')this.renderPanel(p);}
  available(p){return this.profiles.data.heroes.filter(h=>!this.getGame().players.some(q=>q!==p&&q.profileId===h.id));}
  renderPanel(p){
    const s=this.state.members.get(p.id),previousPanel=this.nodes.get(p.id);
    const readState=captureDialogueRead(previousPanel);
    const panel=document.createElement('section');panel.className='lobby-player-panel';panel.classList.toggle('board-menu',s.panel==='board');panel.classList.toggle('character-select',s.panel==='choose');panel.classList.toggle('delete-confirmation',s.panel==='confirm-delete');panel.dataset.ownerDevice=p.device;panel.style.setProperty('--player-color',p.color);panel.setAttribute('aria-label',p.name+' lobby controls');
    panel.classList.toggle('map-menu',s.panel==='environment');
    panel.classList.toggle('dice-menu',s.panel==='dice-count');
    const tag=document.createElement('small');tag.textContent='PLAYER '+(this.getGame().players.indexOf(p)+1);panel.append(tag);
    const heading=document.createElement('h2');panel.append(heading);
    const button=(label,fn,parent=panel)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();this.sync();};parent.append(b);return b;};
    const error=document.createElement('p');error.className='lobby-error';error.setAttribute('role','alert');
    if(s.panel==='choose'){
      heading.textContent='Choose your explorer';
      const heroes=this.available(p);s.choice=((s.choice%Math.max(1,heroes.length))+heroes.length)%Math.max(1,heroes.length);
      const h=heroes[s.choice];
      panel.classList.toggle('empty-chooser',!h);
      const stage=document.createElement('div');stage.className='lobby-character-stage';
      const preview=document.createElement('canvas'),handheld=globalThis.wildboundHandheld?.enabled===true;
      const soloPortrait=handheld&&this.getGame().players.length===1;
      panel.classList.toggle('handheld-large-portrait',soloPortrait);
      preview.width=soloPortrait?360:handheld?300:260;preview.height=soloPortrait?400:handheld?280:208;stage.append(preview);panel.append(stage);
      panel._idlePreview={canvas:preview,hero:h||blankExplorerPreview(),direction:s.previewDirection||0,soloPortrait};
      this.paintIdlePreview(panel);
      const turns=[-1,1].map(rotate=>{
        const control=button(rotate<0?'↶':'↷',()=>this.navigate(p,{rotate}),stage);
        control.dataset.turn=String(rotate);
        control.setAttribute('aria-label','Rotate explorer '+(rotate<0?'left':'right'));
        return control;
      });
      panel.updateControllerFamily=family=>{
        const names=controllerButtonNames(family||'generic');
        turns.forEach((b,i)=>{
          const key=p.device==='keyboard'?(i?'E':'Q'):names[4+i];
          if(b.dataset.key!==key)b.dataset.key=key;
        });
      };
      panel.updateControllerFamily(p.controllerFamily);
      if(h){
        const row=document.createElement('div');row.className='lobby-explorer-cycle';panel.append(row);
        const arrow=(label,direction)=>{
          const control=button(label,()=>{s.choice+=direction;this.renderPanel(p);},row);
          control.dataset.cycle='character';
          control.setAttribute('aria-label',direction<0?'Previous explorer':'Next explorer');
        };
        if(heroes.length>1)arrow('‹',-1);
        const summary=document.createElement('span');summary.textContent=h.name+(h.fate==='zombie'?' · Zombie':h.fate==='ghost'?' · Ghost':'');summary.setAttribute('aria-live','polite');
        const level=document.createElement('span');level.className='lobby-level';level.textContent='LEVEL '+(h.level||1);
        summary.append(level);row.append(summary);
        if(heroes.length>1)arrow('›',1);
      }
      if(s.focus===null)s.focus=panel.querySelectorAll('button').length;
      const actions=soloPortrait?document.createElement('nav'):panel;
      if(soloPortrait){actions.className='handheld-explorer-actions';actions.setAttribute('aria-label','Explorer actions');panel.append(actions);}
      if(h)button('Choose',()=>{
        if(!this.available(p).some(q=>q.id===h.id)){this.renderPanel(p);return;}
        this.profiles.assign(p,h);s.spawned=true;this.state.invalidate(this.getGame().players);this.close(p);this.refreshChoosers();this.onExplorerSelected(p);
      },actions).dataset.confirmExplorer='';
      button('+ New character',()=>{s.panel='create';s.focus=0;this.renderPanel(p);},actions).classList.add('choice-new');
      button(s.spawned?'Close':'Back',()=>this.closeCharacterPicker(p),actions).classList.add('choice-close');
      if(h)button('Delete',()=>{s.panel='confirm-delete';s.deleteHeroId=h.id;s.focus=0;this.renderPanel(p);},actions);
      if(h&&s.spawned)button('Drop from game',()=>this.leave(p),actions);
    }else if(s.panel==='confirm-delete'){
      const hero=this.profiles.data.heroes.find(h=>h.id===s.deleteHeroId);
      if(!hero||!this.available(p).some(h=>h.id===hero.id)){s.panel='choose';s.focus=null;this.renderPanel(p);return;}
      heading.textContent='Delete '+hero.name+'?';
      const warning=document.createElement('p');warning.textContent='This permanently removes the character, their gear and personal storage. Shared storage stays.';panel.append(warning);
      button('Cancel',()=>{s.panel='choose';s.focus=null;this.renderPanel(p);});
      const confirm=button('Delete character',async()=>{
        if(s.deletePending)return;s.deletePending=true;
        for(const b of panel.querySelectorAll('button'))b.disabled=true;
        try{
          if(!this.available(p).some(h=>h.id===hero.id))throw Error('Another player is using this character.');
          await this.profiles.remove(hero.id);
          if(p.profileId===hero.id){this.profiles.assign(p,freshCharacter(null,'Scout'));s.spawned=false;}
          this.state.invalidate(this.getGame().players);s.panel='choose';s.choice=0;s.focus=null;this.renderPanel(p);this.refreshChoosers();
        }catch(e){error.textContent=e.message;for(const b of panel.querySelectorAll('button'))b.disabled=false;s.focus=0;this.highlight(p);}
        finally{s.deletePending=false;}
      });confirm.classList.add('danger');
    }else if(s.panel==='create'){
      heading.textContent='New explorer';
      buildCreationMenu({panel,state:s,profiles:this.profiles,presets:LOOK_PRESETS,player:p,
        onCreate:(name,look,hardcore)=>{this.profiles.assign(p,this.profiles.create(name,look,hardcore));s.creationName=null;s.spawned=true;this.state.invalidate(this.getGame().players);this.close(p);this.refreshChoosers();this.onExplorerSelected(p);},
        onBack:()=>{s.panel='choose';s.focus=null;this.renderPanel(p);}});
    }else if(s.panel==='board'){
      heading.textContent='Ready to begin?';
      const info=document.createElement('div');info.className='board-menu-summary';
    for(const id of ['map-mode','environment','difficulty','dice-count']){const e=document.getElementById(id),setting=document.createElement('span');setting.className='board-setting';setting.textContent=id==='environment'&&this.getGame().houseWorldsEnabled?'Wildbound · Home and nine worlds':e.selectedOptions[0].text;info.append(setting);}
      panel.append(info);
      button(p.ready?'Cancel readiness':'Ready',()=>{p.ready=!p.ready;this.close(p);});
      button('Not yet',()=>this.close(p));
    }else if(s.panel==='board-cat'){
      panel.classList.add('hearth-mouse-dialogue','frodo-dialogue');
      tag.remove();heading.remove();
      const portrait=document.createElement('div');portrait.className='hearth-mouse-portrait';
      const art=makeFrodoPortrait();art.style.cssText='width:100%;height:auto;image-rendering:pixelated;display:block';portrait.append(art);
      const title=document.createElement('small');title.textContent='BOARD CAT';portrait.append(title);
      const content=document.createElement('div');content.className='hearth-mouse-content';heading.textContent='Frodo';content.append(heading);
      const view=frodoView(p,s.frodoTopic,this.state.frodo),line=document.createElement('p');line.className='hearth-mouse-line';line.textContent=s.frodoNotice||view.text;content.append(line);
      const choices=document.createElement('div');choices.className='hearth-mouse-choices is-chat';content.append(choices);
      for(const choice of view.choices){const b=button(choice.label,()=>{
        delete s.frodoNotice;
        if(choice.action==='treat'){
          if(s.panel==='board-cat'&&offerFrodoTreat(this.state.frodo,p,this.getGame(),a=>this.sound?.('hogwartsCat',a)))s.frodoTopic='treat';
          else s.frodoNotice='Mrrp? No treat just now. That is quite all right!';
        }else s.frodoTopic=choice.action;
        s.focus=0;this.renderPanel(p);
      },choices);b.dataset.frodoChoice=choice.action;}
      button('Goodbye',()=>{delete s.frodoTopic;delete s.frodoNotice;this.close(p);},choices).dataset.frodoChoice='goodbye';
      panel.append(portrait,content);
    }else if(s.panel==='floo-witch'){
      panel.classList.add('hearth-mouse-dialogue');
      tag.remove();heading.remove();
      const portrait=document.createElement('div');portrait.className='hearth-mouse-portrait';
      const view=witchView(p,!!s.mouseTradeMenu),spoken=s.witchNotice||view.text;
      portrait.append(createAshwickPortrait(spoken));
      const title=document.createElement('small');title.textContent='HEARTH MOUSE';portrait.append(title);
      const content=document.createElement('div');content.className='hearth-mouse-content';
      heading.textContent='Professor Ashwick';content.append(heading);
      const text=document.createElement('p');text.className='hearth-mouse-line';text.textContent=spoken;content.append(text);
      const choices=document.createElement('div');choices.className='hearth-mouse-choices'+(s.mouseTradeMenu?' is-trade':' is-chat');content.append(choices);
      for(const choice of view.choices){const b=button(choice.label,()=>{if(choice.action==='trade-menu'||choice.action==='trade-back'){s.mouseTradeMenu=choice.action==='trade-menu';delete s.witchNotice;s.focus=0;}else{s.witchNotice=witchAction(this.getGame(),p,choice.action);if(choice.action==='teach'&&p.field?.debugFlooAll===true){this.state.fireplaceBall.lit=true;this.state.hearthPokeUntil=this.practice.time+1.4;s.witchNotice+=' I have lit this hearth for testing.';}setMouseEmote(this.state.flooMouse,choice.action==='teach'?'?':'♥');}this.renderPanel(p);},choices);b.dataset.mouseChoice=choice.action;}
      button('Goodbye',()=>{delete s.witchNotice;delete s.mouseTradeMenu;this.close(p);},choices).dataset.mouseChoice='goodbye';
      panel.append(portrait,content);
    }else if(s.panel==='tend-lobby-fire'){
      heading.textContent='Lobby fireplace';
      const text=document.createElement('p');text.textContent=s.fireNotice||'Warm your hands, or light the hearth with a stick and a torch.';panel.append(text);
      button(this.state.fireplaceBall.lit?'Poke the fire':'Light fire',()=>{
        const torch=p.inventory?.some(i=>i?.type==='torch'&&i.qty>0)||Object.values(p.equipment||{}).includes('torch');
        if(this.state.fireplaceBall.lit){this.state.hearthPokeUntil=this.practice.time+1.4;s.fireNotice='You turn the coals. The flame leaps.';}
        else if(torch&&take(p.inventory,'stick',1)){this.state.fireplaceBall.lit=true;this.state.hearthPokeUntil=this.practice.time+1.4;s.fireNotice='The kindling catches.';this.getGame().persist();}
        else s.fireNotice='You need one stick and a torch in your inventory or equipped.';
        this.renderPanel(p);
      });
      button('Leave',()=>this.close(p));
    }else if(s.panel==='floo-destinations'){
      heading.textContent='Floo Powder';
      button('Tend the fireplace',()=>{s.panel='tend-lobby-fire';this.renderPanel(p);});
      const text=document.createElement('p');
      const locked=!lobbyFlooUnlocked(this.getGame());
      text.textContent=locked?lobbyFlooRequirement:'Choose a fireplace to start a fresh expedition in The Wilds. The trip uses one pinch of your Floo Powder.';
      panel.append(text);
      for(const destination of lobbyFlooDestinations(p,this.getGame().players)){
        const option=button(destination.label,()=>this.requestFlooTrip(p,destination));
        option.dataset.flooDestination=destination.id;
        option.disabled=locked||!!destination.disabled;
        if(destination.detail)option.title=destination.detail;
      }
      button('Stay here',()=>this.close(p));
      error.textContent=s.flooError||'';
    }else if(s.panel==='floo-vote'||s.panel==='floo-wait'){
      const trip=this.state.flooTrip;
      heading.textContent=s.panel==='floo-vote'?'Start The Wilds?':'Floo Powder';
      const text=document.createElement('p');
      text.textContent=s.panel==='floo-vote'?
        `${trip.player.name} is going to ${trip.destination.label}. Do you want to start The Wilds here?`:
        `Waiting for the party to agree to start at ${trip.destination.label}.`;
      panel.append(text);
      if(s.panel==='floo-vote'){
        button('Yes',()=>this.voteFlooTrip(p,true)).dataset.flooVote='yes';
        button('No',()=>this.voteFlooTrip(p,false)).dataset.flooVote='no';
      }else button('Cancel',()=>this.voteFlooTrip(p,false));
    }else if(s.panel==='environment'){
      buildExpeditionMenu({panel,member:s,player:p,game:this.getGame(),select:document.getElementById('environment'),mode:document.getElementById('map-mode'),details:MAP_DETAILS,drawIcon:(...args)=>this.drawMapIcon(...args),highlight:()=>{if(panel.isConnected)this.highlight(p);},close:()=>this.close(p),accept:draft=>{
        const game=this.getGame();
        const {adventureMode}=draft;
        const choice=adventureMode==='final'||adventureMode==='wilds'?adventureMode:null;
        if(choice==='wilds'&&!wildsUnlocked(game))return {ok:false,reason:wildsRequirement};
        if(!choice&&!canStartClassic(game.players,draft.map))return {ok:false,reason:classicRequirement};
        if(game.wildsChoice!==choice)this.state.invalidate(game.players);
        game.wildsChoice=choice;
        if(choice){
          game.houseWorldsEnabled=false;this.close(p);this.refreshMapMenus();this.sync();return;
        }
        const env=document.getElementById('environment'),mode=document.getElementById('map-mode');
        const environment=draft.map,mapMode=draft.boundless?'boundless':'bounded';
        const modeChanged=game.houseWorldsEnabled;
        const environmentChanged=env.value!==environment, mapModeChanged=mode.value!==mapMode;
        const hadLegacyDaily=!!game.dailyExpedition;
        if(hadLegacyDaily){
          game.seed=Math.floor(game.random()*1000000);
          delete game.dailyExpedition;
          game.generatedEnvironment=null;
        }
        game.houseWorldsEnabled=false;
        game.environment=env.value=environment;
        game.mapMode=mode.value=mapMode;
        localStorage.setItem('wildbound-mode','off');
        if(environmentChanged)env.dispatchEvent(new Event('change'));
        if(mapModeChanged)mode.dispatchEvent(new Event('change'));
        if((modeChanged||hadLegacyDaily)&&!environmentChanged&&!mapModeChanged)this.state.invalidate(game.players);
        this.close(p);this.refreshMapMenus();this.sync();
      }});
    }else{
      const o=LOBBY_OBJECTS.find(o=>o.id===s.panel);heading.textContent=o.name;
      const select=document.getElementById(s.panel);
      let mapChoices;
      if(s.panel==='environment'){
        const mode=document.getElementById('map-mode');
        const wild=!!this.getGame().houseWorldsEnabled,wildChoice=button('',()=>{this.setWildboundMode(true);this.refreshMapMenus();});
        wildChoice.classList.add('map-choice','wildbound-mode-choice');wildChoice.setAttribute('aria-pressed',String(wild));
        wildChoice.setAttribute('aria-label','Wildbound mode. Start at home and travel between worlds on a five or eight.');
        const wildIcon=document.createElement('canvas');wildIcon.width=wildIcon.height=40;wildIcon.className='map-choice-icon';this.drawMapIcon(wildIcon.getContext('2d'),'house',0,0,40);
        const wildCopy=document.createElement('span');wildCopy.className='difficulty-choice-copy';
        const wildName=document.createElement('strong');wildName.textContent=(wild?'✓ ':'')+'Wildbound mode';
        const wildHint=document.createElement('small');wildHint.textContent='Begin at home. Roll 5 or 8 to enter another world — then roll 5 or 8 to return.';
        wildCopy.append(wildName,wildHint);wildChoice.append(wildIcon,wildCopy);
        if(!['bounded','boundless'].includes(mode.value))mode.value='bounded';
        const enabled=mode.value==='boundless',toggle=button('',()=>{
          this.setWildboundMode(false);
          mode.value=mode.value==='boundless'?'bounded':'boundless';mode.dispatchEvent(new Event('change'));this.refreshMapMenus();
        });toggle.classList.add('map-mode-toggle');toggle.setAttribute('aria-pressed',String(enabled));
        const name=document.createElement('strong');name.textContent='Boundless';
        const hint=document.createElement('small');hint.textContent=enabled?'Explore beyond the board into streamed regions.':'Bounded expedition · clear edges and a finale.';
        const mark=document.createElement('i');mark.setAttribute('aria-hidden','true');
        toggle.append(name,mark,hint);toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(enabled));toggle.setAttribute('aria-label','Boundless '+(enabled?'on':'off'));toggle.title=MAP_MODE_DETAILS[mode.value];
        mapChoices=document.createElement('div');mapChoices.className='map-choices';panel.append(mapChoices);
      }
      for(const option of select.options){const b=button('',()=>{
        if(s.panel==='environment')this.setWildboundMode(false);
        select.value=option.value;select.dispatchEvent(new Event('change'));
        if(select.id==='environment')this.refreshMapMenus();else this.close(p);
      });if(s.panel==='difficulty'){
        b.classList.add('difficulty-choice');
        b.disabled=!difficultyUnlocked(this.profiles,option.value);
        b.setAttribute('aria-pressed',String(select.value===option.value));
        const icon=document.createElement('canvas');icon.width=40;icon.height=40;icon.className='difficulty-choice-icon';this.drawDifficulty(icon.getContext('2d'),option.value,0,0,40);
        icon.setAttribute('aria-hidden','true');
        const copy=document.createElement('span');copy.className='difficulty-choice-copy';
        const name=document.createElement('strong');name.textContent=(select.value===option.value?'✓ ':'')+option.text;
        const details=DIFFICULTY_DETAILS[option.value];
        const points=document.createElement('span');points.className='difficulty-points';
        for(const detail of details){
          const line=document.createElement('span');line.textContent=detail;points.append(line);
        }
        copy.append(name,points);
        const unlock=b.disabled?'Unlocks after 1 hour of Adventure.':'';
        if(unlock){
          const hint=document.createElement('span');hint.className='difficulty-unlock';hint.textContent=unlock;copy.append(hint);
        }
        b.setAttribute('aria-label',[option.text,...details,unlock].filter(Boolean).join('. '));
        b.append(icon,copy);
      }else if(s.panel==='environment'){
        b.classList.add('map-choice');
        b.classList.toggle('map-choice-all',option.value==='random');
        b.setAttribute('aria-pressed',String(!this.getGame().houseWorldsEnabled&&select.value===option.value));
        b.title=MAP_DETAILS[option.value];
        if(option.value==='random')panel.insertBefore(b,mapChoices);else mapChoices.append(b);
        b.setAttribute('aria-label',`${option.text}. ${MAP_DETAILS[option.value]}`);
        const icon=document.createElement('canvas');icon.width=64;icon.height=64;icon.className='map-choice-icon';this.drawMapIcon(icon.getContext('2d'),option.value,0,0,64);
        const copy=document.createElement('span');copy.className='difficulty-choice-copy';
        const name=document.createElement('strong');name.textContent=(!this.getGame().houseWorldsEnabled&&select.value===option.value?'✓ ':'')+option.text;
        const detail=document.createElement('small');detail.textContent=MAP_DETAILS[option.value];
        copy.append(name,detail);b.append(icon,copy);
        b.dataset.mapDetail=MAP_DETAILS[option.value];b.removeAttribute('title');
        b.addEventListener('pointerenter',()=>this.mapTooltip(panel,b));
        b.addEventListener('pointerleave',()=>this.mapTooltip(panel,null));
        b.addEventListener('focus',()=>this.mapTooltip(panel,b));
      }else if(s.panel==='dice-count'){
        b.classList.add('dice-choice');b.dataset.dice=option.value;
        b.setAttribute('aria-pressed',String(select.value===option.value));
        b.setAttribute('aria-label',option.text);
        const art=document.createElement('canvas');art.width=90;art.height=66;art.setAttribute('aria-hidden','true');
        drawLobbyDiceTray(art.getContext('2d'),{x:45,y:35},option.value);
        const copy=document.createElement('span');copy.className='dice-choice-copy';
        const title=document.createElement('strong');title.textContent=option.value==='1'?'One die':'Two dice';
        const hint=document.createElement('span');hint.textContent=option.value==='1'?'Longer game':'Faster game';
        const mark=document.createElement('span');mark.className='dice-selected';mark.textContent=select.value===option.value?'✓':'';mark.setAttribute('aria-hidden','true');
        copy.append(title,hint);b.append(art,copy,mark);
      }else b.textContent=(select.value===option.value?'✓ ':'')+option.text;}
      button('Close',()=>this.close(p)).classList.toggle('map-menu-close',s.panel==='environment');
    }
    const isDialogue=['board-cat','floo-witch','tend-lobby-fire','floo-destinations','floo-vote','floo-wait'].includes(s.panel);
    if(isDialogue){
      const mouse=s.panel==='floo-witch'||s.panel==='board-cat';
      const cast=mouse?panel.querySelector('.hearth-mouse-portrait'):document.createElement('div');
      if(!mouse){
        const canvas=document.createElement('canvas');canvas.width=60;canvas.height=60;canvas.setAttribute('aria-label','Fireplace');
        const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.translate(30,52);drawFlooHearth(c,0,this.state.flooTrip?.destination.id===FELIX_ARCADE_ROOM?'blue':s.panel!=='tend-lobby-fire',false,this.state.fireplaceBall.lit);cast.append(canvas);
      }
      const line=mouse?panel.querySelector('.hearth-mouse-line'):panel.querySelector(':scope>p');
      const choices=mouse?panel.querySelector('.hearth-mouse-choices'):document.createElement('nav');
      if(!mouse)for(const b of [...panel.querySelectorAll(':scope>button')]){
        if(b.title){const detail=document.createElement('small');detail.textContent=b.title;b.append(detail);}
        choices.append(b);
      }
      const body=document.createElement('div');
      // Existing buttons and their handlers are preserved exactly.
      const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','End conversation');
      close.onclick=()=>{if(s.panel==='floo-vote'||s.panel==='floo-wait')this.voteFlooTrip(p,false);else this.close(p);};
      const names=controllerButtonNames(p.controllerFamily||'generic'),controls=p.device==='keyboard'?{accept:'Enter',close:'Esc',select:'Arrows'}:{accept:names[0],close:names[1],select:'D-pad'};
      tag.remove();heading.remove();for(const child of [...panel.children])child.remove();
      panel.append(close);
      mountUniversalDialogue(panel,{portrait:cast,heading,line,body,choices,notice:error.textContent?error:null,close,footer:dialogueFooter(controls,s.panel==='floo-vote'?'Confirm':'Reply',s.panel==='floo-vote'?'Decline':'Close'),theme:mouse?'':'travel',rich:s.panel==='floo-destinations'||(mouse&&s.mouseTradeMenu&&choices.children.length>5)});
    }else panel.append(error);
    if(previousPanel?.isConnected)previousPanel.replaceWith(panel);
    else this.panels.append(panel);
    this.nodes.set(p.id,panel);this.panelLayoutKey=null;this.positionPanels();restoreDialogueRead(panel,readState);this.highlight(p);
  }
  refreshChoosers(){for(const p of this.getGame().players)if(this.state.members.get(p.id)?.panel==='choose')this.renderPanel(p);}
  mapTooltip(panel,button){
    let tip=panel.querySelector('.map-choice-tooltip');
    if(!button?.dataset.mapDetail){if(tip?.matches(':popover-open'))tip.hidePopover();return;}
    if(!tip){tip=document.createElement('div');tip.className='map-choice-tooltip';tip.setAttribute('popover','manual');tip.setAttribute('role','tooltip');tip.id='map-tooltip-'+panel.dataset.ownerDevice;panel.append(tip);}
    tip.replaceChildren();const name=document.createElement('strong'),detail=document.createElement('span');name.textContent=button.dataset.mapName||'Map';detail.textContent=button.dataset.mapDetail;tip.append(name,detail);button.setAttribute('aria-describedby',tip.id);
    if(!tip.matches(':popover-open'))tip.showPopover();
    const r=button.getBoundingClientRect(),box=tip.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(innerWidth-box.width-8,r.left))+'px';
    tip.style.top=Math.max(8,r.bottom+box.height+8<innerHeight?r.bottom+6:r.top-box.height-6)+'px';
  }
  highlight(p){
    const s=this.state.members.get(p.id),panel=this.nodes.get(p.id);
    if(panel?.highlightCreation){panel.highlightCreation();return;}
    const buttons=[...panel?.querySelectorAll('button:not(.ud-close)')||[]];
    s.focus=Math.max(0,Math.min(s.focus,buttons.length-1));
    if(universalDialoguePanel(panel)&&buttons[s.focus]?.disabled){const i=buttons.findIndex(b=>!b.disabled);if(i>=0)s.focus=i;}buttons.forEach((b,i)=>b.classList.toggle('lobby-focus',i===s.focus));
    // Reveal the owner's current choice without scrolling or moving another
    // player's panel. Native scrollbar chrome is hidden throughout the UI.
    const selected=buttons[s.focus];
    if(universalDialoguePanel(panel)){revealDialogueChoice(panel,selected);return;}
    if(s.panel==='environment'&&!panel?.classList.contains('expedition-menu'))this.mapTooltip(panel,selected);
    const scroller=selected?.closest('.ud-content,.map-choices,.hearth-mouse-choices')||panel;
    if(selected&&scroller.scrollHeight>scroller.clientHeight){
      const box=scroller.getBoundingClientRect(),choice=selected.getBoundingClientRect();
      const scale=scroller.offsetHeight?box.height/scroller.offsetHeight:1;
      const top=box.top+(scroller.clientTop+4)*scale,bottom=box.top+(scroller.clientTop+scroller.clientHeight-4)*scale;
      if(choice.bottom>bottom)scroller.scrollTop+=(choice.bottom-bottom)/scale;
      else if(choice.top<top)scroller.scrollTop-=(top-choice.top)/scale;
    }
  }
  navigate(p,{x=0,y=0,accept=false,back=false,adjust=false,rotate=0},device=p.device){
    const s=this.state.members.get(p.id),panel=this.nodes.get(p.id);if(!panel)return;
    if(device!==p.device||panel.dataset.ownerDevice!==device)return;
    if(rotate&&panel._idlePreview){
      s.previewDirection=(panel._idlePreview.direction+rotate+8)%8;
      panel._idlePreview.direction=s.previewDirection;
      this.paintIdlePreview(panel);return;
    }
    if(panel.expeditionNavigate){panel.expeditionNavigate({x,y,accept,back});return;}
    if(panel.creationNavigate){panel.creationNavigate({x,y,accept,back,adjust,rotate});return;}
    if(back){
      this.sound?.('cancel');
      if(s.panel==='floo-vote'||s.panel==='floo-wait')this.voteFlooTrip(p,false);
      else if(s.panel==='confirm-delete'||s.panel==='create'){s.panel='choose';s.focus=null;this.renderPanel(p);}
      else if(s.panel==='choose')this.closeCharacterPicker(p);
      else this.close(p);
      return;
    }
    const buttons=[...panel.querySelectorAll('button:not(.ud-close)')];
    const focused=buttons[s.focus];
    if(x&&s.panel==='choose'&&focused?.matches('[data-cycle="character"],[data-confirm-explorer]')){s.choice+=x;this.renderPanel(p);return;}
    if(x||y){
      const oldFocus=s.focus;
      if(s.panel==='environment'||universalDialoguePanel(panel)){
        const next=spatialMenuNeighbor(universalDialoguePanel(panel)?buttons.filter(b=>!b.disabled):buttons,buttons[s.focus],x,y);
        s.focus=Math.max(0,buttons.indexOf(next));
      }else s.focus=(s.focus+(y||x)+buttons.length)%buttons.length;
      this.highlight(p);if(s.focus!==oldFocus)this.sound?.('focus');
    }
    if(accept)buttons[s.focus]?.click();
  }
  key(e){
    const owner=e.target.closest?.('[data-owner-device]')?.dataset.ownerDevice;
    if(owner&&owner!=='keyboard'){e.preventDefault();return true;}
    const p=this.getGame().players.find(p=>p.device==='keyboard');if(!p)return false;
    const s=this.state.members.get(p.id);if(!s)return false;
    if(this.boardReadyMenuOpen){
      if(e.key==='Enter'){e.preventDefault();this.toggleBoardPlayerReady(p);}
      else if(e.key==='Escape'){e.preventDefault();this.closeBoardReadyMenu();}
      else e.preventDefault();
      return true;
    }
    if(p.ui){
      if(owner&&owner!=='keyboard'){e.preventDefault();return true;}
      if(e.target.matches?.('input,select,textarea')&&e.key!=='Escape')return true;
      if(e.key==='Escape'){e.preventDefault();this.getGame().inventoryAction(p,'close');return true;}
      return false;
    }
    if(s.panel){
      if(owner==='keyboard'&&e.target.matches('input')&&!['Escape','Enter'].includes(e.key))return true;
      if(e.key==='Tab'&&s.panel==='create')return true;
      if(s.panel==='choose'&&(e.code==='KeyQ'||e.code==='KeyE')){
        e.preventDefault();if(!e.repeat)this.navigate(p,{rotate:e.code==='KeyQ'?-1:1});return true;
      }
      const action={x:e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,y:e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0,accept:e.key==='Enter',back:e.key==='Escape',adjust:e.code==='Space'};
      e.preventDefault();
      if(action.x||action.y||action.accept||action.back||action.adjust){if(!e.repeat||s.panel==='create')this.navigate(p,action);}return true;
    }
    if(e.key==='Enter'){e.preventDefault();if(!s.spawned)this.openCharacterStation(p);return true;}
    if(e.key==='Escape'){e.preventDefault();p.ready=false;this.state.countdown=null;return true;}
    return false;
  }
  controller(pad,previous){
    const p=this.getGame().players.find(p=>p.device==='pad:'+pad.index);if(!p)return;
    const s=this.state.members.get(p.id);if(!s)return;
    const family=controllerFamily(pad);
    // The Expedition picker uses the labeled A and B buttons on Nintendo pads.
    const {confirm:confirmButton,back:backButton}=!this.boardReadyMenuOpen&&s.panel==='environment'&&family==='switch'
      ?{confirm:1,back:0}:controllerMenuButtons(pad);
    if(this.boardReadyMenuOpen){
      if(pad.buttons[confirmButton]?.pressed&&!previous[confirmButton])this.toggleBoardPlayerReady(p);
      else if(pad.buttons[backButton]?.pressed&&!previous[backButton])this.closeBoardReadyMenu();
      return;
    }
    const confirm=pad.buttons[confirmButton]?.pressed&&!previous[confirmButton];
    if(!s.panel&&!s.spawned&&(confirm||(pad.buttons[3]?.pressed&&!previous[3]))){this.openCharacterStation(p);return;}
    this.nodes.get(p.id)?.updateControllerFamily?.(family,{confirm:confirmButton,back:backButton});
    if(s.panel)s.held.lobbyInteract=!!pad.buttons[3]?.pressed;
    const x=Math.abs(pad.axes[0]||0)>.6?Math.sign(pad.axes[0]):0,y=Math.abs(pad.axes[1]||0)>.6?Math.sign(pad.axes[1]):0;
    if(s.panel==='choose'){
      const rotate=pad.buttons[4]?.pressed&&!previous[4]?-1:pad.buttons[5]?.pressed&&!previous[5]?1:0;
      if(rotate)this.navigate(p,{rotate});
    }
    const repeat=s.panel==='create'&&performance.now()>(s.nextCreationMove||0);
    const dx=pad.buttons[14]?.pressed?-1:pad.buttons[15]?.pressed?1:x,dy=pad.buttons[12]?.pressed?-1:pad.buttons[13]?.pressed?1:y;
    if(s.panel==='create'){
      if(dx||dy){if(repeat||dx!==s.creationDX||dy!==s.creationDY){this.navigate(p,{x:dx,y:dy});s.nextCreationMove=performance.now()+(dx!==s.creationDX||dy!==s.creationDY?300:65);}}
      this.navigate(p,{accept:pad.buttons[confirmButton]?.pressed&&!previous[confirmButton],back:pad.buttons[backButton]?.pressed&&!previous[backButton],adjust:pad.buttons[2]?.pressed&&!previous[2],rotate:pad.buttons[4]?.pressed&&!previous[4]?-1:pad.buttons[5]?.pressed&&!previous[5]?1:0});
      s.creationDX=dx;s.creationDY=dy;
    }else if(s.panel)this.navigate(p,{x:pad.buttons[14]?.pressed&&!previous[14]?-1:pad.buttons[15]?.pressed&&!previous[15]?1:x!==s.axisX?x:0,y:pad.buttons[12]?.pressed&&!previous[12]?-1:pad.buttons[13]?.pressed&&!previous[13]?1:y!==s.axisY?y:0,accept:confirm,back:pad.buttons[backButton]?.pressed&&!previous[backButton]});
    s.axisX=x;s.axisY=y;
  }
  update(dt,inputs,blocked=false){
    this.sync();blocked=blocked||this.boardReadyMenuOpen;const players=this.getGame().players;
    if(!blocked)this.advanceFlooTrip();
    if(this.tvWildbound){
      const game=this.getGame();
      // Runtime link is deliberately non-enumerable: never save the TV simulation.
      if(game.tvWorld!==this.tvWildbound)Object.defineProperty(game,'tvWorld',{value:this.tvWildbound,writable:true,configurable:true});
      const commands={};
      for(const [id] of this.tvWildbound.players){
        const hero=players.find(p=>p.id===id);if(!hero){commands[id]={disconnected:true,paused:true};continue;}
        const s=this.state.members.get(id),input=playerInput(players,hero,inputs),edge=key=>!!input[key]&&!s.held[key];
        if(!blocked&&!hero.lobbyDisconnected){
          if(edge('inventory')){if(hero.ui)hero.ui=null;else game.openInventory(hero);s.inventoryRelease=true;}
          if(hero.ui){
            const dialogueInput=dispatchDialogueInput(game,hero,input,s.held);
            if(!dialogueInput)for(const action of ['next','prev','up','down','panel','use','offhand','sockets','store','pick','close','drop','dropOne'])if(edge(action))game.inventoryAction(hero,action);
            const direction=['next','prev','up','down'].find(key=>input[key]);s.menuRepeat=direction?(s.menuRepeat||0)+dt:0;
            if(!dialogueInput&&direction&&s.menuRepeat>.35){game.inventoryAction(hero,direction);s.menuRepeat=.24;}
            s.inventoryRelease=true;
          }
          tickSalvage(game,hero,!!hero.ui&&(!!input.salvage||!!hero.ui.salvagePointer),dt);
        }
        if(!hero.ui&&!['inventory','use','close','interact','lobbyInteract','attack','tvA','tvX','block','salvage'].some(key=>input[key]))s.inventoryRelease=false;
        // TV jump and attack are distinct. The normal game's bottom-face attack
        // binding must not leak into the TV's bottom-face jump binding.
        commands[id]={left:!!input.tvLeft,right:!!input.tvRight,down:!!input.tvDown,up:!!input.tvUp,jump:!!input.tvA,dash:!!input.dodge,attack:!!input.tvX||(hero.device==='keyboard'&&!!input.attack),run:!!input.block,loot:!!input.interact,paused:blocked||!!hero.ui||!!s.inventoryRelease||!!hero.lobbyDisconnected};
        if(!blocked&&!hero.lobbyDisconnected&&this.tvWildbound.won&&!hero.ui&&!s.inventoryRelease&&(edge('lobbyInteract')||edge('interact'))){
          if(this.tvWildbound.victoryRewards.some(Boolean))game.openInventory(hero,'tv-victory');
          else {this.returnFromTv();return;}
        }
        s.held={...input};
      }
      if(this.tvWildbound.requestLobbyReturn&&!this.tvWildbound.victoryRewards.some(Boolean)){this.returnFromTv();return;}
      if(!blocked)this.tvWildbound.step(dt,commands);
      this.draw();return;
    }
    deliverTvRecovery(this.getGame());
    if(!blocked){
      // The TV minigame owns directional input while a hero is playing. Keep
      // their mapped lobby portal/bait actions from firing through the shared
      // storage simulation while still letting TV-specific controls through.
      const storageInputs={...inputs};
      for(const p of players)if(this.television?.players.has(p.id)){
        storageInputs[p.device]={...(inputs[p.device]||{}),portal:false,bait:false};
      }
      tickLobbyStorage(this.getGame(),this.practice,this.state,storageInputs,dt);
    }
    const joinedTv=new Set();
    for(const p of players){
      const s=this.state.members.get(p.id),input=playerInput(players,p,inputs);
      const hadUI=!!p.ui;
      if(this.television?.players.has(p.id)&&((!input.touchArcade&&Math.hypot(input.walkX||0,input.walkY||0)>.15)||s.panel||blocked||!s.spawned||p.lobbyDisconnected||Math.hypot(s.x-785,s.y-165)>103||p.ui))this.television.leave(p.id,s);
      if(!blocked&&s.spawned&&!s.panel&&!p.lobbyDisconnected){
        const game=this.getGame(),edge=key=>input[key]&&!s.held[key];
        if(p.ui)s.inventoryRelease=true;
        if(edge('inventory')){if(p.ui){p.ui=null;s.practiceClosing=true;}else{game.openInventory(p);this.state.invalidate(players);}}
        if(p.ui){
          s.inventoryRelease=true;
          const dialogueInput=!!s.storageUiOpened||dispatchDialogueInput(game,p,input,s.held);
          if(!dialogueInput)for(const action of ['next','prev','up','down','panel','use','offhand','sockets','store','pick','close'])if(edge(action))game.inventoryAction(p,action);
          const direction=['next','prev','up','down'].find(key=>input[key]);
          s.menuRepeat=direction?(s.menuRepeat||0)+dt:0;
          if(!dialogueInput&&direction&&s.menuRepeat>.35){game.inventoryAction(p,direction);s.menuRepeat=.24;}
        }else if(!p.room&&!s.inventoryRelease){
          const o=this.interactionFor(p);
          if(o?.id==='character-station'&&edge('lobbyInteract'))this.openCharacterStation(p);
          if(this.television?.players.has(p.id)){
            if(edge('interact'))this.television.leave(p.id,s);
          }else if(o?.id==='television'){
            if(edge('lobbyInteract')&&!input.jump&&!input.tvA){this.open(p,'television');if(this.television.players.has(p.id))joinedTv.add(p.id);}
          }
          else if(edge('lobbyInteract')&&o?.id!=='character-station'){
            if(o)this.open(p,o.id);
          }
          if(o&&input.lobbyInteract)s.stationPress=true;
          if(!input.lobbyInteract)s.stationPress=false;
        }
      }else s.moving=false;
      if(hadUI&&!p.ui)s.practiceClosing=true;
      p.salvageFinish=Math.max(0,(p.salvageFinish||0)-dt);
      tickSalvage(this.getGame(),p,!blocked&&s.spawned&&!s.panel&&!p.lobbyDisconnected&&!!p.ui&&(!!input.salvage||!!p.ui.salvagePointer),dt);
      if(!p.ui&&!['inventory','use','close','interact','lobbyInteract','attack','jump','dodge','block','trap','potion','bait','offhand','panel','portal'].some(key=>input[key]))s.inventoryRelease=false;
      s.held={...input};
      delete s.storageUiOpened;
    }
    const practiceInputs={...inputs},tvCommands={};
    // A lobby panel owns controller input. Without this guard, the same
    // button used to select/back out of a panel could also make the explorer
    // jump in the practice scene underneath it.
    for(const p of players){
      const s=this.state.members.get(p.id);
      if(s?.panel||this.boardReadyMenuOpen)s.panelInputRelease=true;
      const input=inputs[p.device]||{};
      if(s?.panelInputRelease&&!s.panel&&!['jump','tvA','attack','dodge','close','use','lobbyInteract','interact','block'].some(key=>input[key]))s.panelInputRelease=false;
      practiceInputs[p.device]=lobbyPracticeInput(s,input,this.boardReadyMenuOpen||!!s.panel||!!p.ui);
    }
    for(const p of players){const s=this.state.members.get(p.id);if(s?.stationPress&&!s.panel&&!p.ui)practiceInputs[p.device]={...practiceInputs[p.device],attack:false};}
    for(const p of players)if(this.television?.players.has(p.id)){
      const input=inputs[p.device]||{};
      tvCommands[p.id]={left:!!input.tvLeft,right:!!input.tvRight,jump:!!input.tvA&&!joinedTv.has(p.id),joinHeld:joinedTv.has(p.id),run:!!input.tvX,attack:!!input.tvX,dash:!!input.dodge,down:!!input.tvDown,up:!!input.tvUp};
      practiceInputs[p.device]={x:input.walkX||0,y:input.walkY||0};
    }
    this.practice.stepPractice(dt,players,this.state.members,practiceInputs,blocked);
    if(!blocked||this.state.frodo.stage==='furniture-play'){
      const cat=this.state.frodo,mouse=this.state.flooMouse,friend=this.state.frodoFriendship;
      const party=players.filter(p=>!p.room&&!p.lobbyDisconnected&&this.state.members.get(p.id)?.spawned).map(p=>({...this.state.members.get(p.id),id:p.id,ui:!!p.ui||blocked,ready:!!p.ready}));
      const busy=party.some(p=>p.panel||p.ui||p.ready),near=party.some(p=>Math.hypot(p.x-FRODO.x,p.y-FRODO.y)<170||Math.hypot(p.x-335,p.y-139)<145);
      const clear=(x,y,r)=>this.practice.blocked(x,y,r),purr=a=>this.sound?.('hogwartsCat',a);
      const ball=this.state.fireplaceBall,bat=(a,b)=>this.sound?.('lobbyKick',b||ball);
      const furniture={furniture:this.practice.house?.furniture||[],blocked:clear,tvPlaying:!!this.television?.players.size};
      if(blocked){interruptFrodoFurniture(cat);tickFrodoFurniture(cat,dt,party,furniture);}
      else if(!tickLobbyFriendship(friend,dt,party,{cat,mouse,ball,blocked:clear,onBat:bat})){
        tickFlooMouse(mouse,dt,party,{visitorTarget:{x:664,y:390},visitingAllowed:!busy&&!near&&!friend.wake&&!frodoVisiting(cat),guest:cat.stage==='visit-wait'||friend.wake});
        const playingBall=tickFrodoBall(cat,dt,party,{ball,blocked:clear,onBat:bat});
        // Let an airborne perch finish descending even after human activity;
        // otherwise human ball, follower and talking always take priority.
        if(playingBall){}
        else if((cat.stage==='furniture-play'||(!friend.wake&&cat.followOwner==null))&&tickFrodoFurniture(cat,dt,party,furniture)){}
        else tickFrodo(cat,dt,party,{visitingAllowed:!busy&&!near&&!friend.wake&&!mouse.stage.startsWith('visit'),guest:mouse.stage==='visit-wait'||friend.wake,watchTV:!!cat.furniturePlay?.tvPending&&furniture.tvPlaying,blocked:clear,onPurr:purr});
      }
    }
    if(!blocked){
      const ball=this.state.fireplaceBall,wasScored=ball.goalTime>0;
      const scorer=ball.step(dt,(x,y,radius)=>this.practice.blocked(x,y,radius));
      if(wasScored&&ball.goalTime===0)this.sound?.('lobbyBallReturn',LOBBY_BALL_SPAWN);
      if(scorer!==null)this.sound?.('win',LOBBY_FIREPLACE_GOAL);
      for(const event of this.state.furnitureStreaks.update(this.practice.players,this.practice.house?.furniture||[])){
        if(event.kind!=='end')continue;
        const member=this.state.members.get(event.playerId);
        if(member)member.hopResult={...event,until:this.practice.time+2.5};
      }
    }
    // The real hero owns the inventory hold while the practice actor is paused
    // behind the inventory UI. Mirror salvage timing so its world sprite can
    // play the same hand/tool animation during the hold and brief finish burst.
    for(const p of players){
      const actor=this.practice.players?.find(a=>a.id===p.id);if(!actor)continue;
      actor.salvageHold=p.salvageHold&&!p.salvageHold.latched
        ?{elapsed:p.salvageHold.elapsed||0,latched:false}
        :undefined;
      actor.salvageFinish=p.salvageFinish||0;
    }
    for(const p of players)if(this.television?.players.has(p.id)){
      const s=this.state.members.get(p.id);if(Math.hypot(s.x-785,s.y-165)>103)this.television.leave(p.id,s);
    }
    if(!blocked)this.television?.step(dt,tvCommands);
    if(this.television?.completed){
      const party=players.filter(p=>this.television.players.has(p.id));
      const game=this.getGame();
      restockStarterChests(game);
      // Arena geometry is authored; each visit gets a fresh dice/spawn seed.
      this.tvWorldRun=(this.tvWorldRun||0)+1;
      const worldSeed=(this.television.seed+Math.imul(this.tvWorldRun,0x9e3779b9))>>>0;
      this.tvWildbound=new TvWildbound(party,worldSeed);
      this.tvWildbound.interactButton=game.mapping?.interact??3;
      this.tvWildbound.onLand=(id,weight)=>this.sound?.(weight>.7?'arenaLandingHeavy':'arenaLandingSoft',party.find(p=>p.id===id));
      this.tvWildbound.onLoot=()=>this.getGame().persist();
      this.panels?.replaceChildren();
      this.showTvGuide(party);
    }
    if(!this.tvWildbound&&!blocked&&this.state.tick(dt,players)){
      const mode=lobbyWildsChoice(this.getGame());
      if(mode)this.startWilds(players[0],()=>{},{finalGame:mode==='final'}).then(result=>{
        if(result?.ok===false){this.state.started=false;this.state.invalidate(players);this.getGame().message?.(result.reason);}
      });
      else this.start();
    }
    this.draw();
    this.area.querySelector('.lobby-countdown').textContent=this.state.countdown!==null?`The board opens in ${Math.max(1,Math.ceil(this.state.countdown))}…`:'';
  }
  showTvGuide(party){
    const help=this.root?.querySelector('.party-help');
    const document=help?.ownerDocument;
    if(!document)return;
    const names=(index,key)=>[...new Set(party.map(hero=>hero.device==='keyboard'?key:controllerButtonNames(hero.controllerFamily)[index]))].filter(Boolean).join(' / ');
    const controls={jump:names(0,'Z'),strike:names(2,'X'),use:names(this.tvWildbound.interactButton??3,'E')};
    help.classList.add('tv-guide');
    const title=document.createElement('strong');title.textContent='Mossroot Coliseum';
    const steps=document.createElement('div');steps.className='tv-guide-steps';
    for(const [key,task] of [[controls.jump,'Jump'],[controls.strike,'Strike the board to roll'],[controls.use,'Use linked tubes']]){
      const step=document.createElement('span'),kbd=document.createElement('kbd');kbd.textContent=key;step.append(kbd,document.createTextNode(task));steps.append(step);
    }
    help.replaceChildren(title,steps);
  }
  drawPracticeGround(c){
    c.save();
    for(const t of this.practice.traps){c.strokeStyle='#dbbd76';c.lineWidth=3;c.beginPath();c.ellipse(t.x,t.y,15,8,0,0,Math.PI*2);c.stroke();}
    for(const b of this.practice.baits){c.fillStyle='#dc9880';c.fillRect(b.x-4,b.y-3,8,6);}
    drawLootScavengerHoles(c,this.practice);
    for(const drop of this.practice.loot){const look=lootScavengerPresentation(this.practice,drop);if(look?.hidden)continue;const a=look?{...drop,x:look.x,y:look.y+(look.sink||0)}:drop;c.save();if(look)c.globalAlpha*=look.alpha;if(a.embedded&&ARROW_TYPES.includes(a.type))drawEmbeddedArrow(c,a,this.practice.time,this.showLootDetails?.());else{drawItem(c,a.type,a.x,a.y-(a.z||0),26);if(a.qty>1){c.fillStyle='#fff2c4';c.font='bold 10px system-ui';c.textAlign='right';c.fillText(String(a.qty),a.x+14,a.y+13);}}if(look?.twinkle)drawScavengerLootTwinkle(c,a.x,a.y-5,this.practice.time,a.id);c.restore();}
    for(const rat of lootScavengerSubjects(this.practice))drawLootScavengerRat(c,rat,this.practice.time);
    c.restore();
  }
  drawPractice(c){
    for(const b of this.practice.boomerangs||[])drawBoomerang(c,b,this.practice.time);
    c.save();
    for(const a of groupLodgedArrows(this.practice.arrows)){drawArrowTrail(c,a,this.practice.time);if(a.stuck){drawEmbeddedArrow(c,a,this.practice.time,this.showLootDetails?.());continue;}c.save();c.translate(a.x,a.y-(a.z||0));c.rotate(arrowVisualAngle(a));drawFlyingArrow(c,a,this.practice.time);c.restore();}
    for(const b of this.practice.spells)drawMagicBolt(c,b);
    for(const f of this.practice.effects){if(f.magicBolt){drawMagicBurst(c,f);continue;}if(!f.text)continue;c.fillStyle=f.color||'#fff';c.font='12px system-ui';this.label(f.text,f.x,f.y,14,f.color||'#fff');}
    c.restore();
  }
  drawDifficulty(c,value,x,y,size){
    if(!this.difficultyArt.complete||!this.difficultyArt.naturalWidth)return;
    const index={gentle:0,adventure:1,wild:2}[value]??1,w=this.difficultyArt.naturalWidth/3;
    c.drawImage(this.difficultyArt,index*w,0,w,this.difficultyArt.naturalHeight,x,y,size,size);
  }
  drawMapIcon(c,value,x,y,size){
    if(REALM_COLORS[value]){const image=this.realmMapArt?.[value];if(image?.complete&&image.naturalWidth){c.save();c.imageSmoothingEnabled=false;c.drawImage(image,0,0,image.naturalWidth,image.naturalHeight,x,y,size,size);c.restore();return;}image?.addEventListener('load',()=>this.drawMapIcon(c,value,x,y,size),{once:true});c.fillStyle=Object.values(REALM_COLORS[value])[0];c.fillRect(x,y,size,size);drawRealmSprite(c,{swamp:'mangrove',caverns:'cave_crystal',shadow:'wither_tree'}[value],x+size/2,y+size*.94,size*.95);return;}
    if(value==='graveyard'){
      if(this.cemeteryArt?.complete&&this.cemeteryArt.naturalWidth){c.drawImage(this.cemeteryArt,0,0,this.cemeteryArt.naturalWidth,this.cemeteryArt.naturalHeight,x,y,size,size);return;}
      // Menu icons are painted once, so repaint if the player opens the menu before loading finishes.
      this.cemeteryArt?.addEventListener('load',()=>this.drawMapIcon(c,value,x,y,size),{once:true});
      c.fillStyle='#172226';c.fillRect(x,y,size,size);c.fillStyle='#354247';c.fillRect(x+size*.1,y+size*.67,size*.8,size*.23);
      c.fillStyle='#7d9091';c.fillRect(x+size*.24,y+size*.27,size*.32,size*.44);c.fillRect(x+size*.3,y+size*.2,size*.2,size*.08);
      c.fillStyle='#344146';c.fillRect(x+size*.37,y+size*.31,size*.06,size*.28);c.fillRect(x+size*.29,y+size*.39,size*.22,size*.06);
      c.fillStyle='#bdbba0';c.fillRect(x+size*.77,y+size*.16,size*.1,size*.12);return;
    }
    if(value==='beach'){if(this.beachArt.complete&&this.beachArt.naturalWidth)c.drawImage(this.beachArt,0,0,this.beachArt.naturalWidth,this.beachArt.naturalHeight,x,y,size,size);return;}
    if(!this.mapArt.complete||!this.mapArt.naturalWidth)return;
    const index={random:0,forest:1,desert:2,ice:3,house:4,temple:5}[value]??0,w=this.mapArt.naturalWidth/6;
    c.drawImage(this.mapArt,index*w,0,w,this.mapArt.naturalHeight,x,y,size,size);
  }
  drawBackdrop(c){
    drawLobbyBackdrop(c,{warm:true,pack:false});
  }
  paintIdlePreview(panel,time=performance.now()/1000){
    const view=panel._idlePreview;if(!view)return;
    const {canvas,hero}=view,c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
    const angle=view.direction*Math.PI/4;
    const handheld=globalThis.wildboundHandheld?.enabled===true;
    // Use one fixed portrait composition for all eight facings. Gear/undead
    // have more generous bounds; never resize the world/player model itself.
    const soloPortrait=handheld&&view.soloPortrait;
    const largeGear=!!(hero.fate==='zombie'||hero.equipment?.head||hero.equipment?.hand1||hero.equipment?.hand2||hero.equipment?.back||hero.equipment?.cape);
    const previewScale=soloPortrait?Math.min((canvas.height-22)/(largeGear?64:50),(canvas.width-22)/(largeGear?58:48)):handheld?Math.min(4.5,(canvas.height-30)/56):3.5;
    c.save();c.translate(handheld?canvas.width/2:130,soloPortrait?canvas.height-52:handheld?canvas.height-28:178);
    c.save();if(soloPortrait)c.scale(1.25,1.25);
    if(hero.hardcore)drawHardcorePedestal(c,0,0,104);
    else drawExplorerStand(c);
    c.restore();c.scale(previewScale,previewScale);
    if(hero.fate==='ghost')c.globalAlpha=.52;
    if(hero.fate==='zombie')drawFateAura(c,{...hero,x:0,y:0},time,48);
    (hero.fate==='zombie'?drawZombie:drawPlayer)(c,{...hero,stockExplorerPreview:true,faceX:Math.sin(angle),faceY:Math.cos(angle),bowVisualAngle:undefined,animationAction:'idle',moving:false,playerFrame:undefined,poseTime:undefined,charge:0,explorerIdle:explorerIdleBeat(time)},time);c.restore();
  }
  draw(){
    const portraitNow=performance.now();for(const node of this.nodes.values()){const art=node.querySelector?.('.ashwick-portrait-image');if(art)tickAshwickPortrait(art,portraitNow);const cat=node.querySelector?.('.frodo-portrait-image');if(cat)tickFrodoPortrait(cat,portraitNow);}
    for(const panel of this.nodes.values())this.paintIdlePreview(panel);
    this.animator.lighting=characterLightingFrame(this.practice);
    this.root?.classList.toggle('lobby-exploring',this.getGame().players.some(p=>this.state.members.get(p.id)?.spawned));
    const c=this.canvas.getContext('2d'),{w,h,scale}=resizeGameSurface(this.canvas,c);
    if(this.tvWildbound){this.tvWildbound.draw(c,w,h,this.animator);return;}
    // A moving hero casts a shadow before the furniture and player pass.
    // Both draws can use the same unlit pose for this frame.
    const animator=this.animator;
    animator.beginCrowd(this.practice,this);
    animator.scenePass=true;
    animator.poseHits=0;
    try{this.drawLobbyScene(c,w,h,scale);}
    finally{
      animator.scenePass=false;
      animator.localPose=null;
      animator.scenePoses.clear();
    }
  }
  drawLobbyScene(c,w,h,scale){
    // Fit the walls and interactive floor to the lobby canvas with a narrow outer gutter.
    this.view=this.playView(w*2,h*2);
    const view=this.view;this.labels=[];
    c.fillStyle=LOBBY_OUTSIDE;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(view.zoom/2,view.zoom/2);c.translate(-view.x,-view.y);
    this.drawBackdrop(c);
    paintAORoomRim(c,LOBBY_FLOOR,{depth:16,material:'stone'});
    drawFlooMouseHole(c);
    drawLobbyCeilingWash(c,LOBBY_FLOOR);
    drawTracks(c,this.practice);
    drawToys(c,this.practice);
    drawBansheeSteps(c,this.practice,{spacing:20});drawDeathSteps(c,this.practice,{spacing:20});
    c.textAlign='center';
    for(const t of this.practice.targets){
      c.save();c.translate(t.homeX,t.homeY-18);c.rotate(t.angle);
      const travel=(t.x-t.homeX)*Math.cos(t.angle)+(t.y-t.homeY)*Math.sin(t.angle);
      c.fillStyle='#3b3832';c.fillRect(-65,-22,130,5);c.fillStyle='#96958b';c.fillRect(-61,-21,122,1);
      c.fillStyle='#74604a';c.fillRect(travel-3,-18,6,19);
      c.restore();const alpha=targetReportAlpha(t);if(alpha)this.label(t.hits+' hits · '+Math.round(t.score)+' damage',t.x+(t.angle<-1?54:0),t.y+(t.angle===Math.PI?-55:t.angle<-1?14:30),12,'#f4efdc',500,alpha);
    }
    this.drawPracticeGround(c);
    const actors=this.getGame().players.filter(p=>this.state.members.get(p.id)?.spawned&&!p.room).map(p=>this.practice.players.find(a=>a.id===p.id)||{...p,...this.state.members.get(p.id)});
    const furniture=this.practice.house.furniture;
    const chairShadows=new Map();
    for(const {furniture:chair} of HOP_PROPS)drawLobbyHopFurnitureShadow(c,chair);
    const actorEntries=actors.map(actor=>{
      const seat=lobbyHopSeatAt(furniture,actor);
      const elevation=(actor.groundHeight||0)+(actor.jumpHeight||0);
      const shadowSeat=seat&&elevation>=seat.surfaceHeight?seat.id:null;
      if(shadowSeat){
        if(!chairShadows.has(shadowSeat))chairShadows.set(shadowSeat,[]);
        chairShadows.get(shadowSeat).push(actor);
      }else{
        drawLobbyActorShadow(c,actor,this.animator,this.practice.time,LOBBY_PLAYER_SIZE);
      }
      return {actor,shadowSeat,depth:lobbyActorDepth(actor,furniture,LOBBY_SCENE_PROPS)};
    });
    drawFrodoShadow(c,this.state.frodo,this.practice.time,this.animator.lighting);
    const scene=[
      ...LOBBY_SCENE_PROPS.map(o=>({depth:lobbyPropDepth(o),object:o})),
      ...(this.getGame().lobbyVictoryChest?[{depth:LOBBY_VICTORY_CHEST.depth,object:LOBBY_VICTORY_CHEST}]:[]),
      ...actorEntries,
      ...(flooMouseVisible(this.state.flooMouse)?[{depth:this.state.flooMouse.y,witch:true}]:[]),
      ...(frodoVisible(this.state.frodo)?[{depth:this.state.frodo.depthFloor??this.state.frodo.y,frodo:true}]:[]),
      ...this.practice.targets.map(target=>({depth:target.y,target})),
      ...(this.state.fireplaceBall.respawnAge===null?[]:['back','front'].map((layer,i)=>({depth:LOBBY_BALL_SPAWN.y+3+2*i,ballLight:layer}))),
      {depth:this.state.fireplaceBall.y+4,ball:this.state.fireplaceBall},
    ].sort((a,b)=>a.depth-b.depth);
    for(const entry of scene){
      if(entry.target){drawLobbyTarget(c,entry.target);continue;}
      if(entry.ballLight){
        c.save();c.translate(LOBBY_BALL_SPAWN.x,LOBBY_BALL_SPAWN.y);c.scale(.32,.32);
        drawResurrectionLight(c,{resurrectionLightAt:0},this.state.fireplaceBall.respawnAge*2,0,0,entry.ballLight);
        c.restore();continue;
      }
      if(entry.ball){drawLobbyPlayBall(c,entry.ball);continue;}
      if(entry.frodo){const cat=this.state.frodo,talking=[...this.state.members.values()].some(p=>p.spawned&&p.panel==='board-cat');drawFrodo(c,cat,this.practice.time,talking,this.animator.lighting);continue;}
      if(entry.witch){const mouse=this.state.flooMouse,talking=[...this.state.members.values()].some(p=>p.spawned&&p.panel==='floo-witch');drawFlooMouse(c,mouse,this.practice.time,talking);continue;}
      if(entry.actor){
        const actor=entry.actor,slot=this.television.players.get(actor.id)?.slot;
        if(slot!==undefined)drawSeatedLobbyPlayer(c,actor,slot);
        else {paintSwordCharge(c,actor,this.practice.time);this.animator.draw(c,{...actor,kind:'player'},this.practice.time,LOBBY_PLAYER_SIZE);drawBowAim(c,actor,LOBBY_PLAYER_SIZE/48,this.practice.time,this.practice);}
        continue;
      }
      const o=entry.object;
      const staticProp=(parts,paint)=>handheldPerformanceProfile()?paintHandheldLobbyProp(this,c,o.id,o,LOBBY_CACHED_PROP_BOUNDS[o.id],[ambientOcclusionStrength(),...parts],paint):paint(c);
      if(o.furniture){drawLobbyHopFurniture(c,o.furniture,chairShadows.get(o.id)||[],this.practice.time,LOBBY_PLAYER_SIZE,this.animator);continue;}
      if(o.id==='fireplace'){
        const hearth=this.state.fireplaceBall;
        drawLobbyFireplace(c,LOBBY_FIREPLACE_GOAL,hearth.goalTime,hearth.lit,this.practice.time,Math.max(0,(this.state.hearthPokeUntil||0)-this.practice.time),this.state.flooTrip?.destination.id===FELIX_ARCADE_ROOM?'blue':false);
        const known=this.getGame().players.some(p=>this.state.members.get(p.id)?.spawned&&knowsFloo(p,'lobby'));
        drawFlooRune(c,LOBBY_FIREPLACE_GOAL.x+28,LOBBY_FIREPLACE_GOAL.y-43,known);
        continue;
      }
      if(o.id==='victory-chest'){
        const game=this.getGame(),art=this.lobbyVictoryArt||={lid:0,last:this.practice.time},open=game.players.some(p=>p.ui?.storage==='victory');
        art.lid+=(Number(open)-art.lid)*(1-Math.exp(-10*Math.max(0,this.practice.time-art.last)));art.last=this.practice.time;
        c.save();c.translate(o.x,o.y);c.scale(1.4,1.4);paintVictoryChest(c,art.lid,game.lobbyVictoryRewards.some(Boolean),this.practice.time,!game.lobbyVictoryChestOpened);c.restore();
        if(lobbyObjectNearby(o,game.players,this.state.members,this.television.controllers))this.label(o.name,o.x,lobbyLabelY(o),15,'#f4efdc',650);
        continue;
      }
      if(o.id==='starter-chest')drawLobbyCastShadow(c,o.x,o.y+12,112,22);
      if(o.id==='environment'){
        const value=this.mapPreviewEnvironment();staticProp([value],pen=>drawLobbyMapTable(pen,o,value));
      }else if(o.id==='difficulty'){
        const value=document.getElementById('difficulty').value;staticProp([value],pen=>drawLobbyDifficultyTotem(pen,o,value));
      }else if(o.id==='chess-table'){
        staticProp([],pen=>drawLobbyChessTable(pen,o));
      }else if(o.id==='dice-count'){
        const value=document.getElementById('dice-count').value;staticProp([value],pen=>drawLobbyDiceTray(pen,o,value));
      }else if(o.id==='starter-chest'){
        const art=this.starterChestArt||={lid:0,last:this.practice.time},open=this.getGame().players.some(p=>p.ui?.storage==='starter');
        art.lid+=(Number(open)-art.lid)*(1-Math.exp(-10*Math.max(0,this.practice.time-art.last)));art.last=this.practice.time;
        drawStarterChest(c,o,art.lid);
      }else if(o.id==='target-lever'){
        drawLobbyTargetLever(c,o,this.practice.targetsMoving);
      }else if(o.id==='television'){
        drawLobbyTelevision(c,this.television,o);drawLobbyControllers(c,this.television,actors);
      }else if(o.id==='character-station'){
        staticProp([],pen=>drawLobbyExplorerStation(pen,o));
      }else if(o.id==='desk-bell'){
        drawLobbyDeskBell(c,o,this.practice.time-this.state.bellRangAt);
      }else{
        drawLobbyBoard(c,this.practice.time,this.mapPreviewEnvironment());
      }
      if(lobbyObjectNearby(o,this.getGame().players,this.state.members,this.television.controllers)){
        const y=lobbyLabelY(o);this.label(o.name,o.x,y,15,'#f4efdc',650);
      }
    }
    for(const a of this.practice.players)if(a.hunterPet&&!this.getGame().players.find(p=>p.id===a.id)?.room)drawHunterPet(c,a.hunterPet,a,this.practice.time,48);
    this.drawPractice(c);
    const hearth=this.state.fireplaceBall;
    drawLobbyHearthEmission(c,LOBBY_FIREPLACE_GOAL,hearth.lit,this.practice.time,Math.max(0,(this.state.hearthPokeUntil||0)-this.practice.time),this.state.flooTrip?.destination.id===FELIX_ARCADE_ROOM);
    for(const door of this.getGame().portals.filter(d=>d.lobby))drawPortal(c,door,this.practice.time,this.getGame().players.some(p=>{const s=this.state.members.get(p.id);return s?.spawned&&Math.hypot(s.x-door.x,s.y-door.y)<100;})?'STORAGE · WALK IN':'');
    const ball=this.state.fireplaceBall;
    for(const target of [...this.practice.targets,ball])for(const hit of [...target.combatText].reverse()){
      const above=target===ball?22:42;
      const alpha=Math.min(1,hit.life/.12);
      this.label(String(Math.round(hit.amount)),target.x,target.y-above-hit.age*34-hit.offset,18,DAMAGE_COLORS[hit.type]||DAMAGE_COLORS.physical,700,alpha);
    }
    const victoryPrompts=[];
    for(const p of this.getGame().players){
      const s=this.state.members.get(p.id);if(!s.spawned||p.room||s.panel||p.ui||p.lobbyDisconnected)continue;
      const o=this.interactionFor(p);if(!o)continue;
      const names=controllerButtonNames(p.controllerFamily||'generic'),interact=p.device==='keyboard'?'E':names[this.getGame().mapping?.interact??3];
      if(o.id==='victory-chest'){victoryPrompts.push(interact);continue;}
      const action=o.id==='board-cat'?'talk to Frodo':o.id==='floo-witch'?'talk to Professor Ashwick':o.id==='tend-lobby-fire'?'tend fireplace':o.id==='chess-table'?'play chess':o.id==='fireplace-ball'?'kick':o.id==='desk-bell'?'ring':o===FLOO_HEARTH?'use Floo Powder':'interact';
      const y=o.id==='fireplace-ball'?o.y-25:o===FLOO_HEARTH?o.y+22:o.id==='board-cat'?o.y-38:o.id==='floo-witch'?o.y-44:lobbyLabelY(o)-18;
      this.label(this.television.players.has(p.id)?'Walk away · leave':`${interact} · ${action}`,o.x,y,12,p.color,650);
    }
    if(victoryPrompts.length)this.label([...new Set(victoryPrompts)].join(' / ')+' - interact',LOBBY_VICTORY_CHEST.x,lobbyLabelY(LOBBY_VICTORY_CHEST)-18,12,'#ffedba',650);
    this.drawToyLabels(actors);
    // Native world speech bubbles, with each returned box excluded from the
    // friend's next layout. They remain small and do not become UI panels.
    const speechBounds={left:view.x-w/view.zoom,top:view.y-h/view.zoom,right:view.x+w/view.zoom,bottom:view.y+h/view.zoom},avoid=[];
    for(const resident of [{actor:this.state.frodo,visible:frodoVisible(this.state.frodo),lift:29},{actor:this.state.flooMouse,visible:flooMouseVisible(this.state.flooMouse),lift:31}]){
      const a=resident.actor,goodLuck=a===this.state.frodo&&this.state.countdown!==null&&Number.isFinite(this.state.frodoFarewell)&&this.state.frodoFarewell-this.state.countdown<1.6;
      const text=goodLuck?'Good luck!':a.emoteTime>0?a.emote:'';
      if(!resident.visible||!text)continue;
      const speech=drawWorldSpeech(c,{text,anchorX:a.x,anchorY:a.y-(a.elevation||0)-resident.lift,bounds:speechBounds,maxWidth:110,maxLines:2,avoid});
      if(speech)avoid.push(speech);
    }
    applyCelShading(c);
    // Typography is drawn at display resolution after scene shading, never pixel-scaled.
    c.setTransform(scale/2,0,0,scale/2,0,0);c.textAlign='center';c.textBaseline='middle';
    for(const label of this.labels){
      const x=Math.round(w+(label.x-view.x)*view.zoom),y=Math.round(h+(label.y-view.y)*view.zoom);
      c.globalAlpha=label.alpha??1;c.font=`${label.weight||500} ${label.size}px system-ui`;c.lineWidth=3;c.strokeStyle='#10231fe8';
      c.strokeText(label.text,x,y);c.fillStyle=label.color;c.fillText(label.text,x,y);
    }
    c.globalAlpha=1;
  }
  drawToyLabels(actors){
    const {x,y}=LOBBY_FIREPLACE_GOAL;
    const {fireplaceBall:ball,furnitureStreaks}=this.state;
    if(ball.goalTime>0){
      const scorer=actors.find(a=>a.id===ball.scorer);
      this.label(scorer?`${scorer.name} scored!`:'Goal!',x,y-63,16,scorer?.color||'#ffda83',750);
    }else if(actors.some(a=>a.x<400&&a.y<330)){
      this.label(ball.goals?`Fireplace goals · ${ball.goals}`:'Kick the ball into the grate',x,y-63,13,'#f4efdc',650);
    }
    const active=actors.filter(a=>{
      const member=this.state.members.get(a.id);
      return !member.panel&&!this.television.players.has(a.id);
    });
    const middleSeat=LOBBY_HOP_FURNITURE[1];
    const routeX=middleSeat.x+middleSeat.w/2,routeY=middleSeat.y+middleSeat.h/2;
    if(active.some(a=>Math.hypot(a.x-routeX,a.y-routeY)<106)&&!active.some(a=>furnitureStreaks.players.get(a.id)?.count)){
      this.label('Jump from seat to seat',routeX-78,routeY+26,13,'#f4efdc',650);
    }
    for(const actor of active){
      const streak=furnitureStreaks.players.get(actor.id);
      const result=this.state.members.get(actor.id).hopResult;
      const count=streak?.count||(result?.until>this.practice.time?result.finished:0);
      if(!count)continue;
      const aboveHead=actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)-53;
      const labelY=ball.canKick(actor)?Math.min(aboveHead,ball.y-43):aboveHead;
      this.label(`${count} ${count===1?'hop':'hops'} · Best ${streak?.best??result.best}`,Math.min(actor.x,LOBBY_FLOOR.right-71),labelY,13,actor.color,700);
    }
  }
  label(text,x,y,size=14,color='#f4efdc',weight=500,alpha=1){this.labels.push({text,x,y,size,color,weight,alpha});}
}
