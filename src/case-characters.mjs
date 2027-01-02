import {outfits} from './atelier-sets.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';

// Visual equipment only. Never equip these on the combat actor or touch its drops.
const costumes={
 museum:{sprite:'player',scoobyCaseCostume:'knight',equipment:{...outfits.find(set=>set.head==='moon_helm'),shoulders:'moon_shoulders',cape:'night_cape'},
  appearance:{build:'broad',hair:'none',shirt:'#34445e',pants:'#393752',shoes:'#313344',skin:'#bd947f'}},
 harbor:{sprite:'player',scoobyCaseCostume:'diver',
  equipment:{chest:'sun_plate',shoulders:'sun_shoulders',gloves:'sun_grips',pants:'scale_pants',feet:'volcano_boots'},
  appearance:{build:'broad',hair:'none',shirt:'#594739',pants:'#453735',shoes:'#382a2b',skin:'#a87853'}},
 keep:{sprite:'ghost'},
};

const suspects={
 museum:{
  appearance:{hair:'crop',hairColor:'#bdb2a0',face:'glasses',skin:'#cf9c80',shirt:'#88434c',pants:'#423441',shoes:'#40272a'},
  equipment:{chest:'arena_house_waistcoat',pants:'hogwarts_trousers',feet:'hogwarts_shoes'},
 },
 harbor:{
  appearance:{build:'broad',hair:'waves',hairColor:'#49342f',skin:'#ae7857',shirt:'#3d6371',pants:'#384354',shoes:'#423632'},
  equipment:{head:'linen_cap',chest:'hunter_coat',pants:'ranger_pants',feet:'ranger_boots'},
 },
 keep:{
  appearance:{hair:'long',hairColor:'#302435',skin:'#e4ac8c',shirt:'#724263',pants:'#3c3647',shoes:'#392d44'},
  equipment:{head:'arcanist_circlet',chest:'arcanist_robe',gloves:'arcanist_gloves',cape:'nightcourt_cloak'},
 },
};

export function revealedSuspect(room,time){
 return {...suspects[room.theme],sprite:'player',kind:'player',idleSeconds:time};
}

export function costumedActor(room,actor){
 return {...actor,...costumes[room.theme]};
}

export function drawCostumeDisplay(c,animator,room,time,id){
 const actor=costumedActor(room,{id:id+'-'+room.id,kind:room.theme==='keep'?'ghost':'player',
  x:0,y:0,faceX:0,faceY:1,hp:1,maxHp:1,step:0,animationAction:'idle'});
 animator.draw(c,actor,time,PLAYER_RENDER_SIZE);
}
