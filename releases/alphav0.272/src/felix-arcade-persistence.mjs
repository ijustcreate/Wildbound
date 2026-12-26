// Local arcade records are scoped to this installation/browser and the selected
// Wildbound character (not a controller index, which can change mid-session).
// Arcade saves never contain the expedition save or grant any real inventory.
export const ARCADE_GAMES=Object.freeze([
 ['midnight-hunt','Midnight Hunt'],['star-runner','Star Runner'],['crystal-stack','Crystal Stack'],
 ['air-hockey','Air Hockey'],['ironwood-siege','Ironwood Siege'],['underhold','Underhold'],
 ['burrow-blitz','Burrow Blitz'],['bubble-burrow','Bubble Burrow'],['frog-crossing','Frog Crossing'],
 ['wilds-duel','Wilds Duel'],['wildbound-rally','Wildbound Rally'],['prize-claw','Prize Claw'],['ghost-maze','Ghost Maze'],
].map(([gameId,title])=>Object.freeze({gameId,title})));
const known=new Set(ARCADE_GAMES.map(g=>g.gameId));
const PREFIX='wildbound-felix-arcade-v2:';
const SCORES=PREFIX+'scores';
const MAX_SAVE_LENGTH=460000;
const scoreNumber=v=>Number.isFinite(Number(v))?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(Number(v)))):0;
const cleanName=v=>String(v||'Guest').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,36)||'Guest';
export function arcadeProfileKey(hero){
 if(!hero)return null;
 if(typeof hero.profileId==='string'&&hero.profileId&&!hero.profileId.startsWith('guest:'))return 'profile:'+hero.profileId;
 // Guests have no permanent character ID: keep separate device-local slots by
 // name and input slot, never silently attribute their scores to a real profile.
 return 'guest:'+String(hero.device||hero.id||'local')+':'+cleanName(hero.name);
}
function safeGet(key){try{return globalThis.localStorage?.getItem(key)??null;}catch{return null;}}
function safeSet(key,value){try{const storage=globalThis.localStorage;if(!storage)return false;value===null?storage.removeItem(key):storage.setItem(key,value);return true;}catch{return false;}}
function safeParse(raw){try{return raw?JSON.parse(raw):null;}catch{return null;}}
function idFor(gameId,hero){const profile=arcadeProfileKey(hero);return known.has(gameId)&&profile?PREFIX+'save:'+gameId+':'+encodeURIComponent(profile):null;}
export function readArcadeSave(gameId,hero){
 const key=idFor(gameId,hero);if(!key)return null;
 const s=safeParse(safeGet(key));
 return s?.v===1&&s.gameId===gameId&&s.profile===arcadeProfileKey(hero)&&s.snapshot&&typeof s.snapshot==='object'?s.snapshot:null;
}
export function writeArcadeSave(gameId,hero,snapshot){
 const key=idFor(gameId,hero);if(!key)return false;
 if(snapshot==null)return safeSet(key,null);
 try{
  const raw=JSON.stringify({v:1,gameId,profile:arcadeProfileKey(hero),savedAt:Date.now(),snapshot});
  // Protect the other games from an unbounded particle list or storage quota
  // error. A failed replacement leaves the last successful save in place.
  if(raw.length>MAX_SAVE_LENGTH)return false;
  return safeSet(key,raw);
 }catch{return false;}
}
let cacheRaw,cacheRecords=[];
function readRecords(){
 const raw=safeGet(SCORES);if(raw===cacheRaw)return cacheRecords;
 const data=safeParse(raw);cacheRaw=raw;
 cacheRecords=Array.isArray(data?.records)?data.records.filter(r=>known.has(r.gameId)&&typeof r.profile==='string'&&typeof r.playerName==='string'&&Number.isFinite(r.score)&&r.score>=0).slice(0,600):[];
 return cacheRecords;
}
export function readArcadeBest(gameId,hero){
 const profile=arcadeProfileKey(hero);if(!profile)return 0;
 return Math.max(0,...readRecords().filter(r=>r.gameId===gameId&&r.profile===profile).map(r=>r.score));
}
export function recordArcadeScore(gameId,hero,value){
 const profile=arcadeProfileKey(hero),score=scoreNumber(value);if(!known.has(gameId)||!profile)return 0;
 const records=readRecords(),old=records.find(r=>r.gameId===gameId&&r.profile===profile);
 if(!score&&!old)return 0;
 const best=Math.max(old?.score||0,score),name=cleanName(hero.name);
 if(old&&best===old.score&&name===old.playerName)return best;
 const next=records.filter(r=>!(r.gameId===gameId&&r.profile===profile));
 next.push({gameId,profile,playerName:name,score:best,achievedAt:best>(old?.score||0)?Date.now():old?.achievedAt||Date.now()});
 next.sort((a,b)=>b.achievedAt-a.achievedAt);
 if(safeSet(SCORES,JSON.stringify({v:1,records:next.slice(0,600)}))){cacheRaw=undefined;readRecords();}
 return best;
}
const sortRank=(a,b)=>b.score-a.score||(a.achievedAt||0)-(b.achievedAt||0)||a.playerName.localeCompare(b.playerName);
export function readArcadeRankings(gameId){
 if(!known.has(gameId))return [];
 const ranks=readRecords().filter(r=>r.gameId===gameId).map(({playerName,score,achievedAt})=>({playerName,score,achievedAt}));
 // Legacy shared-device score did not have an owner. Keep it visible without
 // pretending it belonged to the currently selected character.
 const legacy=scoreNumber(safeGet('wildbound-felix-arcade-'+gameId+'-high-score-v1'));
 if(legacy>0)ranks.push({playerName:'Legacy',score:legacy,achievedAt:0,legacy:true});
 return ranks.sort(sortRank);
}
export function readArcadeLeaderboard(){
 return ARCADE_GAMES.map(g=>{const best=readArcadeRankings(g.gameId)[0];return {...g,playerName:best?.playerName||'—',score:best?.score??null};});
}
