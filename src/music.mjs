import {hogwartsMap,HOGWARTS_TUNNEL_ROOM} from './hogwarts-layout.mjs';
import {hogwartsEstateAt} from './wild-north-geography.mjs';

export const MUSIC_TRACKS = [
  { id: "curious-groove", name: "Curious Groove", file: "assets/music/curious-groove.mp3" },
  { id: "village-gate", name: "Beyond the Village Gate", file: "assets/music/beyond-the-village-gate.mp3" },
  { id: "worlds-edge", name: "Triumph at the World’s Edge", file: "assets/music/triumph-at-the-worlds-edge.mp3" },
  { id: "swinging-vines", name: "Beyond the Swinging Vines", file: "assets/music/beyond-the-swinging-vines.mp3" },
  { id: "ancient-gate", name: "Beyond the Ancient Gate", file: "assets/music/beyond-the-ancient-gate.mp3" },
  { id: "under-the-conductors-blade", name: "Under the Conductor's Blade", file: "assets/music/under-the-conductors-blade.mp3" },
  { id: "lanterns-in-the-glade", name: "Lanterns in the Glade", file: "assets/music/lanterns-in-the-glade.mp3" },
  { id: "the-forgotten-map", name: "The Forgotten Map", file: "assets/music/the-forgotten-map.mp3" },
  { id: "beneath-the-timber-rafters", name: "Beneath the Timber Rafters", file: "assets/music/beneath-the-timber-rafters.mp3" },
  { id: "tiptoe-through-the-canopy", name: "Tiptoe Through the Canopy", file: "assets/music/tiptoe-through-the-canopy.mp3" },
  { id: "the-altar-of-bone", name: "The Altar of Bone", file: "assets/music/the-altar-of-bone.mp3" },
];
export const FELIX_ARCADE_MUSIC=Object.freeze({id:'felix-arcade-after-hours',name:'Pixel After Hours',file:'assets/music/felix-arcade-after-hours.wav'});
export const musicTrack = id => MUSIC_TRACKS.find(track => track.id === id) || MUSIC_TRACKS[0];

// Provisional title-based companions, not stems or verified matched arrangements.
// Audit and replacement brief: docs/SUNO_TRACK_BRIEF.md.
export const LEVEL_MUSIC_PAIRS = Object.freeze({
  forest: {calm:'lanterns-in-the-glade',combat:'swinging-vines'},
  desert: {calm:'the-forgotten-map',combat:'under-the-conductors-blade'},
  ice: {calm:'tiptoe-through-the-canopy',combat:'worlds-edge'},
  temple: {calm:'ancient-gate',combat:'the-altar-of-bone'},
  house: {calm:'beneath-the-timber-rafters',combat:'village-gate'},
  tv: {calm:'village-gate',combat:'swinging-vines'},
  lobby: {calm:'curious-groove',combat:'under-the-conductors-blade'},
  beach: {calm:'village-gate',combat:'worlds-edge'},
  graveyard: {calm:'ancient-gate',combat:'the-altar-of-bone'},
  swamp: {calm:'village-gate',combat:'worlds-edge'},
  caverns: {calm:'ancient-gate',combat:'the-altar-of-bone'},
  shadow: {calm:'ancient-gate',combat:'the-altar-of-bone'},
});
const THANKSGIVING_TRACKS={calm:'curious-groove',combat:'curious-groove'};
const HOGWARTS_MUSIC_PAIRS = {
  'hogwarts-grounds':{calm:'the-forgotten-map',combat:'swinging-vines'},
  'hogwarts-castle':{calm:'beneath-the-timber-rafters',combat:'under-the-conductors-blade'},
  'hogwarts-underground':{calm:'ancient-gate',combat:'the-altar-of-bone'},
};

export function expeditionMusicLevel(game, previous){
  const fallback=game.generatedEnvironment||game.environment||'forest';
  const design=game.trainTest?.design;
  if(design?.activeRoom==='felix-arcade')return 'felix-arcade';
  if(design?.activeRoom==='holiday-thanksgiving')return 'holiday-thanksgiving';
  if(design?.activeRoom===HOGWARTS_TUNNEL_ROOM||['hogwarts-b1','hogwarts-b2'].includes(design?.activeRoom))return 'hogwarts-underground';
  if(hogwartsMap(design?.activeRoom))return 'hogwarts-castle';
  if(design?.wildLands&&!design.activeRoom){
    const padding=previous==='hogwarts-grounds'?300:175;
    if(game.players?.some(p=>p.hp>0&&!p.room&&!p.swimming&&hogwartsEstateAt(p.x,p.y,padding)))return 'hogwarts-grounds';
  }
  return fallback;
}

export function levelMusicPair(level='lobby',choice='adaptive',random=Math.random){
  if(level==='felix-arcade'&&choice==='adaptive')return {calm:FELIX_ARCADE_MUSIC,combat:FELIX_ARCADE_MUSIC,approximate:false};
  const assigned=(level==='holiday-thanksgiving'?THANKSGIVING_TRACKS:HOGWARTS_MUSIC_PAIRS[level])||LEVEL_MUSIC_PAIRS[level]||LEVEL_MUSIC_PAIRS.forest;
  const calm=choice==='random'?MUSIC_TRACKS[Math.floor(random()*MUSIC_TRACKS.length)%MUSIC_TRACKS.length]
    :choice==='adaptive'?musicTrack(assigned.calm):musicTrack(choice);
  const combat=level==='holiday-thanksgiving'?calm:musicTrack(assigned.combat===calm.id?'under-the-conductors-blade':assigned.combat);
  return {calm,combat,approximate:true};
}
