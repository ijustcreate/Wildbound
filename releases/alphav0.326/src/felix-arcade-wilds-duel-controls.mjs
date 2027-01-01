// Original Wilds Duel modern input: fewer dedicated buttons and directional
// move selection, based on general fighting-game accessibility concepts.
// Reference: Capcom SF6 Official manual, Modern Controls; UMVC3 basic moves.
// No copied character commands, movesets, art or audio.
const button=(id,pad,key,label,name)=>Object.freeze({id,pad,key,label,name});
export const WILDS_DUEL_MODERN=Object.freeze([
 button('modernLight',2,'KeyZ','X L','Light attack'),
 button('modernMedium',0,'KeyX','A M','Medium attack'),
 button('modernHeavy',3,'KeyC','Y H','Heavy attack'),
 button('modernSpecial',5,'KeyV','RB S','Special; down + S rising'),
 button('modernDash',4,'KeyJ','LB DASH','Dash in held direction'),
 button('modernThrow',7,'KeyK','RT THROW','Close throw')
]);
export const normalizeDuelScheme=v=>v==='classic'?'classic':'modern';
export function duelControlButtons(scheme,classic,mapping){const base=scheme==='classic'?classic:WILDS_DUEL_MODERN;
 return mapping&&Number.isInteger(mapping.confirm)&&mapping.confirm!==0?base.map(a=>a.pad===0?{...a,pad:mapping.confirm}:a):base;
}
const ranks={light:1,lightKick:1,crouchJab:1,low:1,air:1,medium:2,mediumKick:2,crouchCross:2,sweep:2,airKick:2,heavy:3,heavyKick:3,lowRoundhouse:3,uppercut:3,airHeavy:3,airHeavyKick:3};
export const modernDuelChain=(from,to)=>ranks[from]!==undefined&&ranks[to]===ranks[from]+1;
export const isModernDuelCommand=v=>WILDS_DUEL_MODERN.some(a=>a.id===v);
export function modernDuelMove(f,command,v){
 const id=f.cfg.id,down=v.y>.45,kick=id==='skeleton';
 if(command==='modernDash')return command;
 if(command==='modernThrow')return f.grounded?'throw':null;
 if(command==='modernSpecial')return down&&f.grounded?'rising':'special';
 const level=command==='modernLight'?1:command==='modernMedium'?2:3;
 // Bone Guard's kicks and Embers' aerial footwork are actual existing moves,
 // not just new labels. Explicit commands never secretly choose a throw.
 if(!f.grounded)return level===1?'air':level===2?'airKick':kick||id==='imp'?'airHeavyKick':'airHeavy';
 if(down)return level===1?(kick?'low':'crouchJab'):level===2?(kick?'sweep':'crouchCross'):kick?'lowRoundhouse':'uppercut';
 if(kick)return ['lightKick','mediumKick','heavyKick'][level-1];
 return ['light','medium','heavy'][level-1];
}
