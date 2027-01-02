// Local arcade records are scoped to this installation/browser and the selected
// Wildbound character (not a controller index, which can change mid-session).
// Arcade saves never contain the expedition save or grant any real inventory.
export const ARCADE_GAMES=Object.freeze([
 ['midnight-hunt','Midnight Hunt'],['star-runner','Star Runner'],['crystal-stack','Crystal Stack'],
 ['air-hockey','Air Hockey'],['ironwood-siege','Ironwood Siege'],['underhold','Underhold'],
 ['burrow-blitz','Burrow Blitz'],['bubble-burrow','Bubble Burrow'],['frog-crossing','Frog Crossing'],
 ['wilds-duel','Wilds Duel'],['wildbound-rally','Wildbound Rally'],['prize-claw','Prize Claw'],['ghost-maze','Ghost Maze'],['sky-squadron','Dragon Riders'],['ember-vanguard','Ember Vanguard'],
 ['wildwest-pinball','Wild West Pinball'],['jungle-temple-pinball','Jungle Temple Pinball'],['skee-ball','Skee-Ball'],['legendary-frontier','Legendary Frontier'],['arcade-chess','Chess'],
].map(([gameId,title])=>Object.freeze({gameId,title})));
const known=new Set(ARCADE_GAMES.map(g=>g.gameId));
const PREFIX='wildbound-felix-arcade-v2:';
const SCORES=PREFIX+'scores';
const RUNS=PREFIX+'completed-runs';
const HUNT_TIMES=PREFIX+'midnight-survival-times';
// Authored fictional resident records, never a local save or an earned player score.
export const FELIX_HOUSE_RECORDS=Object.freeze({'star-runner':30000,'arcade-chess':3});
export const FELIX_HOUSE_HUNT_TIME=83;
const houseRow=score=>({playerName:'Felix',initials:'FLX',score,achievedAt:0,house:true});
// Keep historical attempts separate from the established personal-best store.
const MAX_RUNS_PER_GAME=150,saveRuns=new WeakMap();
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
export const arcadeInitialsOK=slot=>typeof slot==='string'&&/^[A-Z]{3}$/.test(slot);
export const IRONWOOD_SAVE_WORDS=Object.freeze(['ASH','BARK','BIRCH','BLADE','BOAR','BONE','BRIAR','CAVE','CROW','DAWN','ELK','EMBER','FERN','FLINT','FOX','FROST','GATE','HART','IRON','IVY','KEEP','MOSS','OAK','OWL','PINE','RAVEN','ROOT','RUNE','SAGE','STAR','STONE','WOLF']);
const wordSet=new Set(IRONWOOD_SAVE_WORDS);
const initialsGame=gameId=>known.has(gameId)&&gameId!=='prize-claw';
const wordCode=slot=>typeof slot==='string'&&slot.split('-').length===3&&slot.split('-').every(w=>wordSet.has(w));
const validSlot=(gameId,slot)=>arcadeInitialsOK(slot)||(gameId==='ironwood-siege'&&wordCode(slot));
export const displayArcadeSlot=slot=>slot==='legacy'?'LEGACY':String(slot||'').replaceAll('-',' ');
function saveBase(gameId,hero){const profile=arcadeProfileKey(hero);return known.has(gameId)&&profile?PREFIX+'save:'+gameId+':'+encodeURIComponent(profile):null;}
function rawSlot(base,slot){return slot==='legacy'||slot==null?base:base+':initials:'+slot;}
function getLetterAliases(gameId,hero){const base=saveBase(gameId,hero);if(!base)return {};const raw=safeParse(safeGet(base+':letter-aliases'));return raw&&typeof raw==='object'&&!Array.isArray(raw)?Object.fromEntries(Object.entries(raw).filter(([k,v])=>arcadeInitialsOK(k)&&(gameId==='ironwood-siege'&&wordCode(v)||v==='legacy'))):{};}
function physicalSlots(base){try{const storage=globalThis.localStorage;if(!storage||!base)return [];const prefix=base+':initials:';return Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length));}catch{return [];}}
// Existing snapshots remain byte-for-byte in their original keys. The letter
// alias map is per character, so old exact word-code reads remain possible;
// a collision with a genuine three-letter slot allocates another free alias.
function migrateLetterCodes(gameId,hero){
 const base=saveBase(gameId,hero);if(!base)return {};
 const aliases=getLetterAliases(gameId,hero),slots=physicalSlots(base);let dirty=false;
 for(const [code,slot] of Object.entries(aliases))if(!safeParse(safeGet(rawSlot(base,slot)))?.snapshot){delete aliases[code];dirty=true;}
 for(const code of slots.filter(arcadeInitialsOK))if(Object.hasOwn(aliases,code)){delete aliases[code];dirty=true;}
 const used=new Set([...slots.filter(arcadeInitialsOK),...Object.keys(aliases)]),values=new Set(Object.values(aliases));
 const sources=gameId==='ironwood-siege'?slots.filter(wordCode).filter(slot=>safeParse(safeGet(rawSlot(base,slot)))?.snapshot).sort():[];if(safeParse(safeGet(base))?.snapshot)sources.unshift('legacy');
 for(const slot of sources){if(values.has(slot))continue;
   let code=slot==='legacy'?'AAA':slot.split('-').map(w=>w[0]).join('');
   if(used.has(code)){for(let i=0;i<17576;i++){const candidate=String.fromCharCode(65+Math.floor(i/676),65+Math.floor(i/26)%26,65+i%26);if(!used.has(candidate)){code=candidate;break;}}}
   if(used.has(code))continue;aliases[code]=slot;used.add(code);values.add(slot);dirty=true;
 }
 if(dirty&&!safeSet(base+':letter-aliases',JSON.stringify(aliases)))return getLetterAliases(gameId,hero);
 return aliases;
}
export const migrateIronwoodCodes=hero=>migrateLetterCodes('ironwood-siege',hero);
export const migrateMidnightInitials=hero=>migrateLetterCodes('midnight-hunt',hero);
const usesLetterAliases=initialsGame;
function idFor(gameId,hero,slot='legacy'){const base=saveBase(gameId,hero);if(!base)return null;if(slot==='legacy'||slot==null)return base;if(!initialsGame(gameId)||!validSlot(gameId,slot))return null;
 // A real letter-key takes precedence over legacy aliases, even if another
 // version imported a save after aliases were created.
 if(usesLetterAliases(gameId)&&arcadeInitialsOK(slot)){const raw=rawSlot(base,slot);if(safeGet(raw)!=null)return raw;const alias=getLetterAliases(gameId,hero)[slot];if(alias)return rawSlot(base,alias);}
 return rawSlot(base,slot);
}
export function arcadeInitialsSlots(gameId,hero){const base=saveBase(gameId,hero);if(!base||!initialsGame(gameId))return [];const slots=physicalSlots(base);if(usesLetterAliases(gameId)){const aliases=migrateLetterCodes(gameId,hero);return [...new Set([...slots.filter(arcadeInitialsOK),...Object.keys(aliases)])].filter(slot=>readArcadeSave(gameId,hero,slot)).sort();}return slots.filter(slot=>validSlot(gameId,slot)&&readArcadeSave(gameId,hero,slot)).sort();}
const lastKey=(gameId,hero)=>{const p=arcadeProfileKey(hero);return p&&initialsGame(gameId)?PREFIX+'initials-selected:'+gameId+':'+encodeURIComponent(p):null;};
export function arcadeLastInitials(gameId,hero){const key=lastKey(gameId,hero),slot=key?safeGet(key):null;if(usesLetterAliases(gameId)){
 const aliases=migrateLetterCodes(gameId,hero),alias=Object.keys(aliases).find(k=>aliases[k]===slot);if(alias){safeSet(key,alias);return alias;}
 if(arcadeInitialsOK(slot))return slot;return ['ironwood-siege','midnight-hunt'].includes(gameId)?arcadeInitialsSlots(gameId,hero)[0]||null:null;
 }return validSlot(gameId,slot)||slot==='legacy'?slot:null;}
export function rememberArcadeInitials(gameId,hero,slot){const key=lastKey(gameId,hero);return !!key&&(slot==='legacy'||validSlot(gameId,slot))&&safeSet(key,slot);}
export function readArcadeSave(gameId,hero,slot='legacy'){
 const key=idFor(gameId,hero,slot);if(!key)return null;
 const s=safeParse(safeGet(key));
 if(s?.v!==1||s.gameId!==gameId||s.profile!==arcadeProfileKey(hero)||!s.snapshot||typeof s.snapshot!=='object')return null;
 if(validRunId(s.runId))saveRuns.set(s.snapshot,s.runId);return s.snapshot;
}
export function writeArcadeSave(gameId,hero,snapshot,slot='legacy',runId=null){
 const key=idFor(gameId,hero,slot);if(!key)return false;
 if(snapshot==null)return safeSet(key,null);
 if(initialsGame(gameId)&&validSlot(gameId,slot)&&!readArcadeSave(gameId,hero,slot)&&arcadeInitialsSlots(gameId,hero).length>=8)return false;
 try{
  const raw=JSON.stringify({v:1,gameId,profile:arcadeProfileKey(hero),savedAt:Date.now(),snapshot,...(validRunId(runId)?{runId}:{})});
  // Protect the other games from an unbounded particle list or storage quota
  // error. A failed replacement leaves the last successful save in place.
  if(raw.length>MAX_SAVE_LENGTH)return false;
  return safeSet(key,raw);
 }catch{return false;}
}
// Only a genuine resumable game is offered on the attract screen. The stock
// ledger of Prize Claw is expedition state, not a resumable arcade run.
export function arcadeResumable(gameId,snapshot,validate=null){
 if(!snapshot||gameId==='prize-claw'||typeof snapshot!=='object')return false;
 if(snapshot.game&&snapshot.game!==gameId&&(gameId!=='arcade-chess'||typeof snapshot.game!=='object')||snapshot.kind&&snapshot.kind!==gameId)return false;
 const mode=snapshot.mode??snapshot.state?.mode;
 let valid=['playing','paused','map','upgrade'].includes(mode);
 if(gameId==='crystal-stack')valid=Array.isArray(snapshot.board)&&Array.isArray(snapshot.queue);
 if(gameId==='underhold')valid=Number.isInteger(snapshot.nextDepth)||Number.isInteger(snapshot.depth)&&Array.isArray(snapshot.tiles);
 if(gameId==='ironwood-siege'&&mode==='won'&&snapshot.campaignWon)valid=true;
 if(gameId==='wildbound-rally'&&['won','lost'].includes(mode)&&snapshot.cup&&snapshot.cup.results?.length<snapshot.cup.total)valid=true;
 if(gameId==='air-hockey')valid=valid&&snapshot.state?.match==='solo';
 if(!valid)return false;
 try{return !validate||validate(snapshot)!==false;}catch{return false}
}
export function arcadeDisplayedSaveCode(gameId,hero,slot){
 if(slot==='legacy'&&initialsGame(gameId)){const aliases=migrateLetterCodes(gameId,hero);return Object.keys(aliases).find(k=>aliases[k]==='legacy')||'LEGACY';}
 return slot?displayArcadeSlot(slot):'';
}
export function arcadeContinuationSlots(gameId,hero,validate=null){
 if(!initialsGame(gameId))return [];
 return arcadeInitialsSlots(gameId,hero).filter(slot=>arcadeResumable(gameId,readArcadeSave(gameId,hero,slot),validate));
}
// New Game doesn't silently overwrite another adventure, including migrated
// legacy data. First run retains the established legacy slot for compatibility;
// later runs get an unused code. At the eight-slot cap a fresh run remains
// playable but unsaved until a slot frees. No existing record is deleted.
export function freshArcadeSaveSlot(gameId,hero,{preferLegacy=false}={}){
 if(!initialsGame(gameId))return 'legacy';
 const base=saveBase(gameId,hero);if(!base)return null;
 const slots=arcadeInitialsSlots(gameId,hero),physical=physicalSlots(base);
 if(slots.length>=8)return null;
 const occupied=new Set([...physical,...slots,...Object.keys(getLetterAliases(gameId,hero))]);
 if(preferLegacy&&!safeGet(base)&&!occupied.size)return 'legacy';
 const last=arcadeLastInitials(gameId,hero);
 if(arcadeInitialsOK(last)&&!occupied.has(last))return last;
 for(let i=0;i<17576;i++){const code=String.fromCharCode(65+Math.floor(i/676),65+Math.floor(i/26)%26,65+i%26);if(!occupied.has(code))return code;}
 return null;
}
// Historical entries without an owner ID can only be reconciled by name when
// precisely one known profile carried that name in this game. Never fold two
// distinct profile IDs into one row just because their display names match.
const knownProfile=r=>typeof r?.profile==='string'&&r.profile.trim()?r.profile:null;
const nameKey=r=>cleanName(r.playerName).toLocaleLowerCase('en-US');
const sortRank=(a,b)=>b.score-a.score||(a.achievedAt||0)-(b.achievedAt||0)||a.playerName.localeCompare(b.playerName);
function mergeBestRows(rows,{resolveNames=false}={}){
 const byName=new Map(),best=new Map();
 for(const r of rows){const profile=knownProfile(r);if(!profile)continue;
  const k=r.gameId+':'+nameKey(r),ids=byName.get(k)||new Set();ids.add(profile);byName.set(k,ids);
 }
 for(const r of rows){
  const legacyIds=byName.get(r.gameId+':'+nameKey(r));
  const profile=knownProfile(r)||(resolveNames&&legacyIds?.size===1?[...legacyIds][0]:null);
  const k=JSON.stringify([r.gameId,profile?'id':'name',profile||nameKey(r)]),old=best.get(k);
  if(!old||r.score>old.score||(r.score===old.score&&(!!r.completed!==!!old.completed?!!r.completed:sortRank(r,old)<0)))best.set(k,r);
 }
 return [...best.values()];
}
let cacheRaw,cacheRecords=[];
function readRecords(){
 const raw=safeGet(SCORES);if(raw===cacheRaw)return cacheRecords;
 const data=safeParse(raw);cacheRaw=raw;
 cacheRecords=Array.isArray(data?.records)?mergeBestRows(data.records.filter(r=>r&&known.has(r.gameId)&&typeof r.playerName==='string'&&Number.isFinite(r.score)&&r.score>=0)).sort((a,b)=>(b.achievedAt||0)-(a.achievedAt||0)).slice(0,600):[];
 return cacheRecords;
}
export function readArcadeBest(gameId,hero){
 const profile=arcadeProfileKey(hero);if(!profile)return 0;
 const rows=[...readRecords(),...readRuns()].filter(r=>r.gameId===gameId);
 const ids=new Set([profile,...rows.filter(r=>nameKey(r)===nameKey({playerName:hero.name})).map(knownProfile).filter(Boolean)]);
 return Math.max(0,...rows.filter(r=>r.profile===profile||(!knownProfile(r)&&ids.size===1&&nameKey(r)===nameKey({playerName:hero.name}))).map(r=>r.score));
}
export function recordArcadeScore(gameId,hero,value){
 const profile=arcadeProfileKey(hero),score=scoreNumber(value);if(!known.has(gameId)||!profile)return 0;
 const records=readRecords(),old=records.find(r=>r.gameId===gameId&&r.profile===profile);
 // Rewrite older duplicate personal-best rows even on a lower repeat score.
 const original=safeParse(safeGet(SCORES))?.records;
 const needsRepair=Array.isArray(original)&&original.length!==records.length;
 if(!score&&!old)return 0;
 const best=Math.max(old?.score||0,score),name=cleanName(hero.name);
 if(old&&best===old.score&&name===old.playerName&&!needsRepair)return best;
 const next=records.filter(r=>!(r.gameId===gameId&&r.profile===profile));
 next.push({gameId,profile,playerName:name,score:best,achievedAt:best>(old?.score||0)?Date.now():old?.achievedAt||Date.now()});
 next.sort((a,b)=>b.achievedAt-a.achievedAt);
 if(safeSet(SCORES,JSON.stringify({v:1,records:next.slice(0,600)}))){cacheRaw=undefined;readRecords();}
 return best;
}
const validRunId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{6,80}$/.test(id);
let runCounter=0;
const newRunId=()=>globalThis.crypto?.randomUUID?.()||('run-'+Date.now().toString(36)+'-'+(++runCounter).toString(36)+'-'+Math.floor(Math.random()*1e9).toString(36));
// Host state owns the token, not the player's profile. A successful paid
// restart creates a new token before engine callbacks; denied starts do not.
export function beginArcadeRecordRun(state,begin){const old=state.recordRunId;state.recordRunId=newRunId();try{const result=begin();if(result===false)state.recordRunId=old;return result;}catch(error){state.recordRunId=old;throw error;}}
export function restoreArcadeRecordRun(state,snapshot,restore){const old=state.recordRunId;state.recordRunId=saveRuns.get(snapshot)||null;try{const result=restore();if(result===false)state.recordRunId=old;return result;}catch(error){state.recordRunId=old;throw error;}}
export function arcadeRecordRun(state,mode){if(!state.recordRunId&&['playing','paused','upgrade','map'].includes(mode))state.recordRunId=newRunId();return state.recordRunId||null;}
let runCacheRaw,runCache=[];
function readRuns(){const raw=safeGet(RUNS);if(raw===runCacheRaw)return runCache;runCacheRaw=raw;const value=safeParse(raw);return runCache=Array.isArray(value?.runs)?value.runs.filter(r=>r&&known.has(r.gameId)&&typeof r.playerName==='string'&&validRunId(r.runId)&&Number.isFinite(r.score)&&r.score>0&&Number.isFinite(r.achievedAt)&&r.achievedAt>0):[];}
export function recordArcadeCompletedRun(gameId,hero,value,runId,slot='legacy'){
 const profile=arcadeProfileKey(hero),score=scoreNumber(value);
 if(!known.has(gameId)||!profile||!validRunId(runId)||score<=0)return false;
 const runs=readRuns();if(runs.some(r=>r.gameId===gameId&&r.profile===profile&&r.runId===runId))return true;
 const next=[{gameId,profile,playerName:cleanName(hero.name),score,achievedAt:Date.now(),runId,...(validSlot(gameId,slot)?{initials:displayArcadeSlot(slot)}:{})},...runs];
 // Keep most recent completed attempts for each game; historical personal
 // bests remain independently in SCORES, even if a run ages out here.
 const counts=new Map(),retained=next.filter(r=>{const n=(counts.get(r.gameId)||0)+1;counts.set(r.gameId,n);return n<=MAX_RUNS_PER_GAME;});
 const saved=safeSet(RUNS,JSON.stringify({v:1,runs:retained}));
 // Preserve the completed character's best independently of the bounded run
 // receipt history, even for older callers that only record completion.
 if(saved)recordArcadeScore(gameId,hero,score);
 return saved;
}
// Progress is elapsed simulation time, not wall-clock or old score inference.
export function recordMidnightSurvival(hero,time,runId,slot='legacy',completed=false){
 const profile=arcadeProfileKey(hero),seconds=scoreNumber(time);
 if(!profile||!validRunId(runId)||seconds<=0)return false;
 const rows=readMidnightTimes(),old=rows.find(r=>r.profile===profile&&r.runId===runId);
 if(old&&old.seconds>=seconds&&(!completed||old.completed)&&old.playerName===cleanName(hero.name))return true;
 const row={profile,runId,playerName:cleanName(hero.name),seconds:Math.max(seconds,old?.seconds||0),achievedAt:Date.now(),completed:!!(completed||old?.completed),...(validSlot('midnight-hunt',slot)?{initials:displayArcadeSlot(slot)}:{})};
 const next=[row,...rows.filter(r=>r!==old)];const best=new Map();
 for(const r of next)if(!best.has(r.profile)||best.get(r.profile).seconds<r.seconds)best.set(r.profile,r);
 // Preserve every profile's personal best, while limiting additional run history.
 const retained=new Set([...best.values(),...next.slice(0,MAX_RUNS_PER_GAME)]);
 return safeSet(HUNT_TIMES,JSON.stringify({v:1,runs:[...retained]}));
}
let timeCacheRaw,timeCache=[];
function readMidnightTimes(){
 const raw=safeGet(HUNT_TIMES);if(raw===timeCacheRaw)return timeCache;timeCacheRaw=raw;const d=safeParse(raw);
 return timeCache=Array.isArray(d?.runs)?d.runs.filter(r=>r&&knownProfile(r)&&validRunId(r.runId)&&typeof r.playerName==='string'&&Number.isSafeInteger(r.seconds)&&r.seconds>0&&Number.isFinite(r.achievedAt)): [];
}
export const formatArcadeSurvival=seconds=>{const n=scoreNumber(seconds);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
export function readMidnightSurvivalRankings(){
 const rows=readMidnightTimes().map(r=>({...r,gameId:'midnight-hunt',score:r.seconds}));
 const ranks=mergeBestRows(rows,{resolveNames:true}).map(({playerName,score,achievedAt,initials,completed})=>({playerName,score,achievedAt,...(initials?{initials}:{}),...(completed?{completed:true}:{})}));
 if(FELIX_HOUSE_HUNT_TIME>0)ranks.push(houseRow(FELIX_HOUSE_HUNT_TIME));
 return ranks.sort((a,b)=>b.score-a.score||Number(!!a.house)-Number(!!b.house)||sortRank(a,b));
}
export function readArcadeRankings(gameId){
 if(!known.has(gameId))return [];
 const rows=[
  ...readRuns().filter(r=>r.gameId===gameId).map(r=>({...r,completed:true})),
  ...readRecords().filter(r=>r.gameId===gameId),
 ];
 const ranks=mergeBestRows(rows,{resolveNames:true}).map(({playerName,score,achievedAt,initials,completed})=>({playerName,score,achievedAt,...(initials?{initials}:{}),...(completed?{completed:true}:{})}));
 // Legacy shared-device score did not have an owner. Keep it visible without
 // pretending it belonged to the currently selected character.
 const legacy=scoreNumber(safeGet('wildbound-felix-arcade-'+gameId+'-high-score-v1'));
 if(legacy>0)ranks.push({playerName:'Legacy',score:legacy,achievedAt:0,legacy:true});
 if(FELIX_HOUSE_RECORDS[gameId]>0)ranks.push(houseRow(FELIX_HOUSE_RECORDS[gameId]));
 return ranks.sort((a,b)=>b.score-a.score||Number(!!a.house)-Number(!!b.house)||sortRank(a,b));
}
export function readArcadeLeaderboard(){
 return ARCADE_GAMES.filter(g=>g.gameId!=='prize-claw').map(g=>{const best=readArcadeRankings(g.gameId)[0];return {...g,playerName:best?.playerName||'—',score:best?.score??null,...(best?.house?{house:true,initials:best.initials}:{}),...(g.gameId==='midnight-hunt'?{survival:readMidnightSurvivalRankings()[0]||null}:{})};});
}
