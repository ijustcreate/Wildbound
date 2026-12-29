// Thin-client host owns profiles and creates a player only after a validated
// selection. No inventory, private saved data, or full profile leaves the host.
export function linkCharacterOptions(heroes,players,{eligible=()=>true,allowNew=true,suggestedName='Explorer'}={}){
 const claimed=new Set(players.map(p=>p.profileId));
 return {heroes:heroes.filter(h=>!claimed.has(h.id)).map(h=>({id:h.id,name:h.name,level:h.level||1,allowed:!!eligible(h)})),allowNew,suggestedName};
}
export function resolveLinkCharacter(heroes,players,selection,{eligible=()=>true,allowNew=true,nameError=()=>''}={}){
 if(selection?.kind==='saved'){
  const hero=heroes.find(h=>h.id===selection.id);
  if(!hero||players.some(p=>p.profileId===hero.id)||!eligible(hero))return {error:'That explorer is unavailable. Choose another.'};
  return {hero};
 }
 if(selection?.kind==='new'){
  if(!allowNew)return {error:'This expedition requires an explorer who has unlocked the Wilds.'};
  const name=typeof selection.name==='string'?selection.name.trim():'',error=nameError(name,heroes);
  if(error||name.length<2||name.length>20||/[\u0000-\u001f]/.test(name))return {error:error||'Choose a name between 2 and 20 characters.'};
  return {name};
 }
 return {error:'Choose an explorer first.'};
}
