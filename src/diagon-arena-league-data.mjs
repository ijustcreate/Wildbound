// Original selection, bounded stats and clearly stated rules for every
// interactive resident of the Lamplit Vault. No mutable NPC defaults.
const config=(hp,damage,speed,range,windup,recover,weapon,rule,style,guard=0)=>Object.freeze({hp,damage,speed,range,windup,recover,weapon,rule,style,guard});
export const LEAGUE_RULES=Object.freeze({
 any:{label:'Open weapons',detail:'Any ordinary direct weapon or unarmed attack. No outside help.',allowed:null},
 fists:{label:'Bare-knuckle',detail:'Both hands empty. Punches only.',allowed:[]},
 blade:{label:'Sword duel',detail:'Sword only; no shield or second weapon.',allowed:['sword'],required:'sword'},
 knife:{label:'Knife duel',detail:'Dagger only (either hand).',allowed:['dagger'],required:'dagger'},
 shield:{label:'Sword and shield',detail:'Sword and shield allowed; sword required.',allowed:['sword','shield'],required:'sword'},
 bow:{label:'Archery duel',detail:'Bow only; bring your own arrows.',allowed:['bow'],required:'bow'},
 spell:{label:'Wand duel',detail:'Wand only; ordinary direct spells.',allowed:['wand'],required:'wand'},
 staff:{label:'Staff duel',detail:'Staff only; ordinary direct attacks.',allowed:['staff'],required:'staff'},
});
export const LEAGUE_FIGHTERS=Object.freeze({
 'arena-bartender':config(92,13,53,35,.77,.88,null,'fists','brawler',.12),
 'arena-guest:night-clerk':config(83,10,59,144,.72,.88,'starter_bow','bow','ranged',.14),
 'arena-guest:red-jacket':config(114,14,76,35,.54,.66,null,'fists','rush',.14),
 'arena-guest:robert':config(104,12,64,48,.72,.73,'starter_sword','shield','guard',.38),
 'arena-guest:marla':config(78,10,82,35,.46,.72,'starter_dagger','knife','skirmish',.12),
 'arena-guest:angel-face':config(94,13,84,49,.50,.65,'starter_sword','any','skirmish',.16),
 'arena-guest:lou':config(140,17,53,43,.84,.87,'staff','staff','heavy',.29),
 'arena-guest:mr-t':config(155,18,58,38,.80,.83,null,'fists','heavy',.25),
 'arena-guest:bruce':config(105,12,98,35,.38,.48,null,'fists','counter',.24),
 'arena-guest:hercules':config(165,19,57,65,.92,.97,'starter_sword','blade','heavy',.20),
 'arena-guest:leeloo':config(92,12,90,145,.63,.75,'starter_wand','spell','ranged',.10),
});
export const LEAGUE_ROSTER_IDS=Object.freeze(Object.keys(LEAGUE_FIGHTERS));
export const LEAGUE_ADAPT_MIN=-3,LEAGUE_ADAPT_MAX=3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function leagueTuning(id,rating=0){
 const f=LEAGUE_FIGHTERS[id];if(!f)return null;
 const r=clamp(Math.round(Number(rating)||0),LEAGUE_ADAPT_MIN,LEAGUE_ADAPT_MAX);
 return {...f,rating:r,hp:Math.round(f.hp*(1+r*.075)),damage:Math.max(4,Math.round(f.damage*(1+r*.09))),
  speed:f.speed*(1+r*.05),windup:Math.max(.26,f.windup*(1-r*.055)),recover:Math.max(.31,f.recover*(1-r*.075)),guard:clamp(f.guard+r*.045,0,.55)};
}
