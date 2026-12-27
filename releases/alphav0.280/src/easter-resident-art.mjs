const residentLooks={
 'easter-orchard-keeper':{
  costume:'orchard',scale:.99,faceX:.44,faceY:.89,
  appearance:{skin:'#c99370',hair:'topknot',hairColor:'#784d3d',shirt:'#b77b57',pants:'#73664f',shoes:'#594234',face:'freckles',eyeColor:'#72553d'},
 },
 'easter-chocolatier':{
  costume:'chocolate',scale:1.02,faceX:.18,faceY:.98,
  appearance:{skin:'#bd865c',hair:'spikes',hairColor:'#4c3832',shirt:'#ccb58b',pants:'#5f5148',shoes:'#49372e',face:'classic',eyeColor:'#6c5039'},
 },
 'easter-butterfly-ranger':{
  costume:'ranger',scale:.97,faceX:.31,faceY:.95,
  appearance:{skin:'#d6ae87',hair:'sideponytail',hairColor:'#8b7482',shirt:'#cbbb94',pants:'#72624f',shoes:'#51483b',face:'glasses',eyeColor:'#5f6a60'},
 },
};

export const isEasterResident=id=>Object.hasOwn(residentLooks,id);

export function easterResidentLook(actor){
 const look=residentLooks[actor.npcId??actor.id];
 if(!look)return actor;
 return {...actor,kind:'player',sprite:'player',easterCostume:look.costume,appearance:look.appearance,
  faceX:actor.easterTalking?actor.faceX:look.faceX,faceY:actor.easterTalking?actor.faceY:look.faceY};
}

export function drawEasterResident(c,actor,time,animator){
 const look=residentLooks[actor.npcId??actor.id];
 if(!look)return false;
 animator.draw(c,easterResidentLook(actor),time,71*look.scale);
 return true;
}
