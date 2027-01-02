import {hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {ARTHUR_CROWN,ASTRAL_BRIDLE,HOVER_BRIEFCASE,EVENTIDE_WAND} from './museum-relic-items.mjs';

import {activateHunterCompanion,restoreHunterPet} from './hunter-pets.mjs';

export const EYE_JEWEL='beholder_jewel';
export const MUSEUM_FLOOR='hogwarts-b2';
const location=(x,y)=>hogwartsWorldPoint({x:x*2,y:y*2});
export const MUSEUM_EXHIBITS=[
  {type:ARTHUR_CROWN,label:'King Arthur’s Crown',...location(494,955),
    text:'Crown of King Arthur. The crown is golden. The waters remember their king.'},
  {type:HOVER_BRIEFCASE,label:'Unknown artifact',...location(530,955),
    text:'Unknown artifact. Found beside an unidentified skeleton a thousand years ago. Leading experts have been unable to determine its purpose.'},
  {type:ASTRAL_BRIDLE,label:'Astral Bridle',...location(566,955),
    text:'A star-set bridle kept by the old skyward riders. Mara Vell offers you a matched bridle to keep. Use it outside to call a Celestial Steed.'},
  {type:EYE_JEWEL,label:'Jewel of Many Eyes',...location(494,1005),
    text:'A tiny eye blinks inside the amethyst. Touch the jewel to welcome a Beholder. Your current companion will wait in reserve.'},
  {type:EVENTIDE_WAND,label:'Eventide Wand',...location(530,1005),
    text:'An ember-black wand from a starless night. Borrow the relic: tap to fire; aim and hold to open a black hole. Experience swallowed by the aperture cannot be recovered.'},
];
// Display-only stands: do not append these to the saved relic inventory.
export const MUSEUM_EMPTY_PEDESTALS=[
  {empty:true,label:'Empty pedestal',...location(566,1005),text:'Reserved for a future relic.'},
];
const galleryDisplays=[...MUSEUM_EXHIBITS,...MUSEUM_EMPTY_PEDESTALS];
const auditRoute=[location(530,989),location(494,968),location(530,968),location(566,968),location(548,989),location(548,1008),location(548,989)];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const owner=p=>String(p.profileId||p.id);
const inMuseum=g=>g.trainTest?.design.activeRoom===MUSEUM_FLOOR;
const within=(p,anchor,radius=34)=>distance(p,anchor)<=radius;
const has=(p,type)=>(p.inventory||[]).some(item=>item?.type===type)||Object.values(p.equipment||{}).includes(type);
const hasBridle=p=>p.npcQuests?.museumGifts?.astralBridle===true||has(p,ASTRAL_BRIDLE);

function museum(g){
  const gallery=g.museumExhibits??={
    exhibits:[],
    staff:{...auditRoute[0],index:1,step:0,faceX:0,faceY:1},
  };
  while(gallery.exhibits.length<MUSEUM_EXHIBITS.length)gallery.exhibits.push({holder:null,labeled:false});
  return gallery;
}

function nearbyExhibit(p){
  let nearest=-1,gap=Infinity;
  for(const [i,exhibit] of galleryDisplays.entries()){
    const step=distance(p,exhibit);
    if(step<=34&&step<gap){nearest=i;gap=step;}
  }
  return nearest;
}

export function museumBlocked(room,x,y,radius){
  return room===MUSEUM_FLOOR&&galleryDisplays.some(exhibit=>Math.abs(x-exhibit.x)<15+radius&&Math.abs(y-exhibit.y)<7+radius);
}

function eligible(g,p){
  return inMuseum(g)&&p.hp>0&&!p.room&&!p.ui&&!p.trainRide&&!p.vehicleId&&!(p.jumpHeight>0);
}

export function museumPrompt(g,p){
  if(!eligible(g,p))return '';
  const gallery=museum(g);
  const display=nearbyExhibit(p);
  if(display>=0&&galleryDisplays[display].empty)return 'EXAMINE EMPTY PEDESTAL';
  if(display>=0)return gallery.exhibits[display].holder?'READ MUSEUM LABEL':'EXAMINE '+MUSEUM_EXHIBITS[display].label.toUpperCase();
  return within(p,gallery.staff,43)?'TALK TO THE MUSEUM ATTENDANT':'';
}

export function interactMuseum(g,p){
  if(!museumPrompt(g,p))return false;
  p.ui={shop:'npc-dialogue',ownerDevice:p.device,museumExhibit:nearbyExhibit(p),index:0};
  p.consumeInput=true;
  return true;
}

export function museumDialogue(g,p){
  const ui=p.ui,gallery=museum(g),index=ui?.museumExhibit,exhibit=galleryDisplays[index],close={label:'Leave',action:'close'};
  if(!inMuseum(g)||ui?.ownerDevice!==p.device||p.hp<=0||!within(p,exhibit||gallery.staff,62)){
    return {text:'Too far from the gallery.',choices:[close]};
  }
  if(exhibit){
    if(exhibit.empty)return {npc:{name:exhibit.label,title:'Museum of Lost Relics'},text:exhibit.text,choices:[close]};
    if(exhibit.type===EYE_JEWEL){
      const claimed=p.npcQuests?.museumGifts?.beholder;
      return {npc:{name:exhibit.label,title:'Museum of Lost Relics'},
        text:claimed?'The stone is quiet. Your Beholder has already hatched.':exhibit.text,
        choices:claimed?[close]:[{label:'Touch the jewel',action:'hatch-beholder'},close]};
    }
    if(exhibit.type===ASTRAL_BRIDLE){
      const owned=hasBridle(p);
      return {npc:{name:exhibit.label,title:'Museum of Lost Relics'},
        text:owned?'The gallery keeps the original. Your own Astral Bridle calls a Celestial Steed when used outdoors.':exhibit.text,
        choices:owned?[close]:[{label:'Accept the Astral Bridle',action:'claim-astral-bridle'},close],notice:ui.notice};
    }
    const status=gallery.exhibits[index];
    return {npc:{name:exhibit.label,title:'Museum of Lost Relics'},text:exhibit.text+(status.labeled?' Temporarily removed.':''),
      choices:status.holder?[close]:[{label:'Borrow from the exhibit',action:'borrow'},close],notice:ui.notice};
  }
  const choices=MUSEUM_EXHIBITS.flatMap((entry,i)=>gallery.exhibits[i].holder===owner(p)&&has(p,entry.type)?
    [{label:'I borrowed this, but I’d like to give it back · '+entry.label,action:'return:'+i}]:[]);
  return {npc:{...gallery.staff,name:'Mara Vell',title:'Museum attendant',sprite:'player',hp:1,appearance:{
    skin:'#aa7557',hair:'short',hairColor:'#392c2e',shirt:'#596677',pants:'#5f463b',shoes:'#422f30',
  }},text:'Mind the cases, please. Some of these things have taken a very long way home.',choices:[...choices,close],notice:ui.notice};
}

export function museumAction(g,p,action,{give,take,refreshVitals}){
  const ui=p.ui,view=museumDialogue(g,p),gallery=museum(g),index=ui.museumExhibit;
  if(!view.npc||action==='close'){p.ui=null;return true;}
  if(['next','prev','up','down'].includes(action)){
    const count=view.choices.length;
    ui.index=((ui.index||0)+(['next','down'].includes(action)?1:count-1))%count;
    return true;
  }
  if(action==='use')action=view.choices[ui.index||0]?.action;
  if(action?.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
  if(!view.choices.some(choice=>choice.action===action))return true;
  if(action==='close'){p.ui=null;return true;}
  if(action==='hatch-beholder'){
    const pet=restoreHunterPet({kind:'beholder',name:'Beholder',collar:p.color});
    activateHunterCompanion(p,Object.assign(pet,{x:p.x,y:p.y}));
    ((p.npcQuests??={}).museumGifts??={}).beholder=true;
    g.onSound?.('loot',p);
  }else if(action==='claim-astral-bridle'){
    if(hasBridle(p))return true;
    if(!give(p.inventory,ASTRAL_BRIDLE,1,32)){
      ui.notice='Make room in your backpack for the Astral Bridle.';
      return true;
    }
    ((p.npcQuests??={}).museumGifts??={}).astralBridle=true;
    g.onSound?.('loot',p);
  }else if(action==='borrow'){
    const status=gallery.exhibits[index],exhibit=MUSEUM_EXHIBITS[index];
    if(status.holder||!give(p.inventory,exhibit.type,1,32)){
      ui.notice='Make room in your backpack before taking the exhibit.';return true;
    }
    status.holder=owner(p);g.onSound?.('loot',p);
  }else if(action.startsWith('return:')){
    const i=Number(action.slice(7)),type=MUSEUM_EXHIBITS[i].type,status=gallery.exhibits[i];
    if(gallery.staff.returning!=null){ui.notice='Please wait until I have put the other relic back.';return true;}
    const slot=Object.keys(p.equipment||{}).find(key=>p.equipment[key]===type);
    if(slot){
      p.equipment[slot]=null;
      if(p.equipmentSockets)delete p.equipmentSockets[slot];
      refreshVitals(p);
    }else if(!take(p.inventory,type,1))return true;
    status.holder='attendant';gallery.staff.returning=i;
  }
  p.ui=null;
  g.uiRevision=(g.uiRevision||0)+1;
  g.persist?.();
  return true;
}

export function tickMuseum(g,dt){
  if(!inMuseum(g))return;
  const {staff,exhibits}=museum(g);
  const target=staff.returning==null?auditRoute[staff.index]:{
    x:MUSEUM_EXHIBITS[staff.returning].x,y:MUSEUM_EXHIBITS[staff.returning].y+22,
  };
  staff.moving=false;
  if(g.players.some(p=>p.ui?.museumExhibit===-1&&within(p,staff,58)))return;
  const gap=distance(staff,target);
  if(gap>2){
    const step=Math.min(gap,32*dt);
    staff.faceX=(target.x-staff.x)/gap;staff.faceY=(target.y-staff.y)/gap;
    staff.x+=staff.faceX*step;staff.y+=staff.faceY*step;
    staff.step+=step*.13;staff.moving=true;
  }else if(staff.returning!=null){
    Object.assign(exhibits[staff.returning],{holder:null,labeled:false});
    delete staff.returning;g.persist?.();
  }else staff.index=(staff.index+1)%auditRoute.length;
  for(const [i,exhibit] of MUSEUM_EXHIBITS.entries()){
    const status=exhibits[i];
    if(status.holder&&status.holder!=='attendant'&&!status.labeled&&within(staff,exhibit,32)){
      status.labeled=true;g.persist?.();
    }
  }
}

export function museumPresentation(g){
  if(!inMuseum(g))return null;
  return {
    exhibits:[...MUSEUM_EXHIBITS.map((item,index)=>({...item,...museum(g).exhibits[index]})),...MUSEUM_EMPTY_PEDESTALS],
    attendant:{...museum(g).staff,id:'museum-attendant',sprite:'player',hp:100,maxHp:100,
      appearance:{skin:'#aa7557',hair:'short',hairColor:'#392c2e',shirt:'#596677',pants:'#5f463b',shoes:'#422f30'}},
  };
}
