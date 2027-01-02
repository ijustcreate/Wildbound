import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {HOGWARTS_FLOORS,hogwartsAcousticBlocked} from './hogwarts-castle.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsHearths,hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-layout.mjs';
import {hogwartsTunnelAcousticBlocked} from './hogwarts-tunnel.mjs';
import {movingStairsMap} from './hogwarts-moving-stairs.mjs';
import {DIVINATION_CLASSROOM,DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerAcousticBlocked} from './hogwarts-divination-room.mjs';

const F1=HOGWARTS_GROUND_FLOOR,F2=HOGWARTS_SECOND_FLOOR,F3='hogwarts-floor-3';
const B1='hogwarts-b1',B2='hogwarts-b2';
const TUNNEL=HOGWARTS_TUNNEL_ROOM;
const at=(floor,area,x,y,description)=>({floor,area,...hogwartsWorldPoint({x:x*CASTLE_SCALE,y:y*CASTLE_SCALE}),...description});
const loop=(floor,area,x,y,kind,radius,gain,near)=>at(floor,area,x,y,{key:`${floor}:${kind}:${area}`,kind,radius,gain,near});
const foley=(floor,area,x,y,cue,interval)=>at(floor,area,x,y,{cue,interval,hogwartsRoom:floor});
const tunnel=(key,x,y,radius,gain)=>({floor:TUNNEL,key,kind:'cascade',...hogwartsWorldPoint({x,y}),radius,gain,near:35});
const inDivination=({x,y})=>at(HOGWARTS_DIVINATION_ROOM,DIVINATION_CLASSROOM,x/CASTLE_SCALE,y/CASTLE_SCALE);

// Resolve after module graph evaluation: railway workers import tunnel art first.
let ambience,foleySources;
export function hogwartsAmbience(){
 if(ambience)return ambience;
 const {hearth,sideboard}=DIVINATION_TOWER_MAP.furniture;
 return ambience=[
  ...hogwartsHearths().map(({id,name,room,approach,area})=>({key:id,floor:room,area:area||name.slice('Hogwarts '.length),...approach,kind:'hearth',radius:152,gain:.145,near:30})),
  loop(F1,'Courtyard',546,367,'cascade',190,.19,36),
  loop(F2,'Music Room',906,581,'harpsichord',170,.115,30),
  loop(B1,'Kitchen',428,693,'steam',128,.053,28),
  loop(B2,'Potions Classroom',512,740,'bubbles',126,.091,24),
  {...inDivination(hearth),key:'divination-fire',kind:'hearth',radius:148,gain:.13,near:23},
  {...inDivination(sideboard),key:'divination-tea',kind:'steam',radius:75,gain:.055,near:16},
  tunnel('hogwarts-tunnel:bridge-falls',1240,832,270,.175),
  tunnel('hogwarts-tunnel:grotto-water',1405,312,172,.108),
];
}

export function hogwartsFoley(){
 if(foleySources)return foleySources;
 const {sideboard,readingTable}=DIVINATION_TOWER_MAP.furniture;
 return foleySources=[
  foley(F1,'Main Entry',811,638,'hogwartsMechanism',24),
  foley(F1,'Library',688,271,'hogwartsPage',11),
  foley(F1,'Training Chamber',443,748,'hogwartsTraining',16),
  foley(F2,'Reading Room',832,541,'hogwartsPage',14),
  foley(F2,'Study Carrels',966,490,'hogwartsPage',18),
  foley(F2,'Art Studio',548,628,'hogwartsBrush',15),
  foley(F2,'Classroom A',301,774,'hogwartsPage',17),
  foley(F2,'Classroom C',476,786,'hogwartsChime',19),
  foley(F3,'Astronomy Tower',570,446,'hogwartsMechanism',15),
  foley(B1,'Kitchen',395,670,'hogwartsKettle',9),
  foley(B2,'Potions Classroom',488,819,'hogwartsVial',12),
  {...inDivination(sideboard),cue:'hogwartsKettle',interval:24,hogwartsRoom:HOGWARTS_DIVINATION_ROOM},
  {...inDivination(readingTable),cue:'hogwartsPage',interval:19,hogwartsRoom:HOGWARTS_DIVINATION_ROOM},
];
}

export const isHogwartsAudioRoom = floor=>floor===TUNNEL||floor===HOGWARTS_DIVINATION_ROOM||Object.hasOwn(HOGWARTS_FLOORS,floor)||Boolean(movingStairsMap(floor));

export function hogwartsSpatial(floor,source,listeners,radius,near=Math.min(40,radius*.22)){
  let listener=null,closest=radius;
  const a=hogwartsLocalPoint(source);
  for(const p of listeners){
    if(p.room||p.hp<=0)continue;
    const distance=Math.hypot(p.x-source.x,p.y-source.y);
    if(distance>=closest)continue;
    const b=hogwartsLocalPoint(p);
    // The side maps are open stairwell chambers. Sound carries across the
    // well even where an explorer must wait for the moving stairs.
    const blocked=floor===TUNNEL?hogwartsTunnelAcousticBlocked(a.x,a.y,b.x,b.y):
      floor===HOGWARTS_DIVINATION_ROOM?divinationTowerAcousticBlocked(a.x,a.y,b.x,b.y):
      !movingStairsMap(floor)&&hogwartsAcousticBlocked(floor,a.x,a.y,b.x,b.y);
    if(blocked)continue;
    listener=p;closest=distance;
  }
  if(!listener)return {attenuation:0,pan:0};
  const fade=(radius-Math.max(near,closest))/(radius-near);
  return {attenuation:fade*fade,pan:Math.max(-.84,Math.min(.84,(source.x-listener.x)/(radius*.85)))};
}

export const HARP_DURATION=12.8;
// An original, sparse practice phrase with a held left hand and plucked, short notes.
const HARP_PHRASE=[
  [0,50,.22],[0,69,.31],[2,72,.26],[4,76,.24],[6,74,.23],
  [8,46,.22],[8,69,.3],[11,77,.25],[12,76,.26],[14,72,.25],
  [16,53,.22],[16,67,.28],[18,69,.24],[20,72,.25],[22,74,.24],
  [24,48,.23],[24,76,.29],[27,74,.25],[28,71,.25],[30,67,.23],
  [32,50,.24],[32,69,.28],[35,65,.24],[36,62,.25],
];

export function fillHogwartsHarpsichord(samples,sampleRate){
  for(const [beat,note,volume] of HARP_PHRASE){
    const start=Math.round(beat*.32*sampleRate),hz=440*2**((note-69)/12)*Math.PI*2;
    for(let i=0;i<sampleRate*.93&&start+i<samples.length;i++){
      const t=i/sampleRate,p=t*hz;
      const envelope=Math.min(1,t*540)*(1-t/.93)**2;
      samples[start+i]+=volume*envelope*(Math.sin(p)+Math.sin(p*2.003)*.33+Math.sin(p*3.005)*.19+Math.sin(p*4.011)*.12)*.72;
    }
  }
}

export function fillHogwartsHearth(samples,sampleRate){
  let body=0,ember=0,phase=0,rate=0;
  for(let i=0;i<samples.length;i++){
    const noise=Math.random()*2-1;
    body+=(noise-body)*.055;
    if(Math.random()<28/sampleRate){ember=Math.random()*.36;rate=(320+Math.random()*1200)*Math.PI*2/sampleRate;}
    phase+=rate;
    ember*=.994;
    samples[i]=body*.48+ember*(noise*.65+Math.sin(phase)*.35);
  }
}

export function hogwartsPurrBuffer(context){
  const {sampleRate}=context,duration=.78;
  const buffer=context.createBuffer(1,Math.round(sampleRate*duration),sampleRate);
  const samples=buffer.getChannelData(0);
  let rumble=0,phase=0;
  for(let i=0;i<samples.length;i++){
    const t=i/sampleRate,breath=Math.sin(Math.PI*t/duration)**1.7;
    rumble+=(Math.random()*2-1-rumble)*.13;
    phase+=2*Math.PI*(27-8*t)/sampleRate;
    const pulse=(1+Math.sin(phase))*.5;
    samples[i]=breath*(.11*Math.sin(phase*2)+.076*Math.sin(phase*4)+rumble*.37)*pulse;
  }
  return buffer;
}
