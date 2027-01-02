import {give,ITEMS} from './items.mjs';

export const HOGWARTS_DUELLING_RANKS=Object.freeze([
 Object.freeze({id:'initiate',label:'Initiate',tier:1}),
 Object.freeze({id:'adept',label:'Adept',tier:2}),
 Object.freeze({id:'contender',label:'Contender',tier:3}),
 Object.freeze({id:'warden',label:'Warden',tier:4}),
 Object.freeze({id:'master',label:'Master',tier:5}),
]);

export const HOGWARTS_DUELLING_EVENTS=Object.freeze([
 Object.freeze({id:'ward-pressure',label:'Ward Under Pressure',mode:'practice',tier:2,
  description:'Win while the arena ward pulses every five seconds.',wardPulseSeconds:5}),
 Object.freeze({id:'sixth-bell',label:'Sixty-Second Circuit',mode:'practice',tier:2,
  description:'Defeat your opponent within 60 seconds.',limitSeconds:60}),
 Object.freeze({id:'daily-rival',label:'Rival of the Day',mode:'rival',
  description:'Face the club’s featured rival. The opponent and bonus refresh at midnight UTC.',daily:true}),
]);

const reward=(id,label,item,quantity,coins,requires)=>Object.freeze({
 id,label,item,quantity,coins,requires:Object.freeze(requires),
});

export const HOGWARTS_DUELLING_REWARDS=Object.freeze([
 reward('initiate-kit','Initiate’s Recovery Kit','alley_moonmint_tonic',3,10,{practiceTier:1}),
 reward('adept-kit','Adept’s Focus','alley_lodestone_brooch',1,15,{practiceTier:2}),
 reward('contender-kit','Contender’s Circlet','arcanist_circlet',1,18,{practiceTier:3}),
 reward('warden-kit','Warden’s Charm','bogglass_charm',1,21,{practiceTier:4}),
 reward('master-kit','Master’s Stormglass Wand','storm_wand',1,24,{practiceTier:5}),
 reward('rival-win','Rival’s Moonstitch Robe','alley_moonstitch_robe',1,18,{mode:'rival'}),
 reward('pvp-win','Sparring Laurels','alley_lantern_mantle',1,12,{mode:'pvp'}),
 reward('ward-win','Wardkeeper’s Gloves','alley_copperweave_gloves',1,11,{eventId:'ward-pressure'}),
 reward('circuit-win','Circuit Runner’s Stash','floo_powder',4,10,{eventId:'sixth-bell'}),
]);

const modes=new Set(['practice','rival','pvp']);
const practiceCount=HOGWARTS_DUELLING_RANKS.length;
const blank=()=>({version:1,matches:0,practiceWins:Array(practiceCount).fill(0),unlockedTier:1,rivalWins:0,pvpWins:0,
 opponentWins:{},eventWins:{},claimed:{},resultIds:[],dailyWin:null});

export function hogwartsDuelProgress(player){
 const quests=player.npcQuests??={};
 if(quests.hogwartsDuelling?.version!==1)quests.hogwartsDuelling=blank();
 const progress=quests.hogwartsDuelling;
 if(progress.practiceWins?.length!==practiceCount){
  progress.practiceWins=Array.from({length:practiceCount},(_,index)=>progress.practiceWins?.[index]||0);
 }
 progress.resultIds??=progress.recentResults??[];
 const next=progress.practiceWins.findIndex(wins=>!wins);
 progress.unlockedTier=next<0?practiceCount:next+1;
 return progress;
}

export function hogwartsDuelDay(date=new Date()){
 const valid=date instanceof Date&&Number.isFinite(date.getTime())?date:new Date();
 return valid.toISOString().slice(0,10);
}

export function dailyHogwartsDuelRival(opponentIds,date=new Date()){
 if(!opponentIds.length)return null;
 const day=Math.floor(date.getTime()/86400000);
 return opponentIds[((day%opponentIds.length)+opponentIds.length)%opponentIds.length];
}

function practiceTier(value){
 const tier=typeof value==='string'?HOGWARTS_DUELLING_RANKS.find(rank=>rank.id===value)?.tier:value;
 return Number.isInteger(tier)&&tier>=1&&tier<=practiceCount?tier:null;
}

function addWin(wins,id){
 if(typeof id==='string'&&id.length&&id.length<90&&id!=='__proto__'){
  wins[id]=(Object.hasOwn(wins,id)?wins[id]:0)+1;
 }
}

export function hogwartsDuelRewardStatus(player,rewardId){
 const reward=HOGWARTS_DUELLING_REWARDS.find(item=>item.id===rewardId);
 if(!reward)return 'unavailable';
 const progress=hogwartsDuelProgress(player);
 if(progress.claimed[reward.id])return 'claimed';
 const {practiceTier,mode,eventId}=reward.requires;
 const wins=practiceTier!=null?progress.practiceWins[practiceTier-1]:eventId?progress.eventWins[eventId]:progress[mode+'Wins'];
 return wins>0?'ready':'locked';
}

export function recordHogwartsDuelResult(player,{id,won,mode,tier=1,opponentId,eventId,date=new Date()}={}){
 const level=practiceTier(tier);
 if(!modes.has(mode)||typeof won!=='boolean'||(mode==='practice'&&level==null)||
  !((typeof id==='string'&&id.length>0&&id.length<=100)||Number.isSafeInteger(id)))return {ok:false,reason:'invalid'};
 const progress=hogwartsDuelProgress(player),matchId=String(id);
 if(progress.resultIds.includes(matchId))return {ok:false,reason:'recorded'};
 const event=HOGWARTS_DUELLING_EVENTS.find(candidate=>candidate.id===eventId&&candidate.mode===mode&&
  (candidate.tier==null||candidate.tier===level));
 if(eventId&&!event)return {ok:false,reason:'event'};
 if(mode==='practice'&&!event&&level>progress.unlockedTier)return {ok:false,reason:'tier-locked'};
 progress.resultIds.push(matchId);
 progress.matches++;
 if(!won)return {ok:true,won:false,coins:0};
 if(mode==='practice'){
  if(!event){
   progress.practiceWins[level-1]++;
   if(level===progress.unlockedTier&&level<practiceCount)progress.unlockedTier++;
  }
 }
 else progress[mode+'Wins']++;
 addWin(progress.opponentWins,opponentId);

 let coins=mode==='practice'?2+level*2:mode==='rival'?8:0;
 let dailyBonus=0;
 if(event?.daily){
  const day=hogwartsDuelDay(date);
  if(!progress.dailyWin||progress.dailyWin<day){
   progress.dailyWin=day;
   addWin(progress.eventWins,event.id);
   dailyBonus=6;
  }
 }else if(event){
  addWin(progress.eventWins,event.id);
 }
 coins+=dailyBonus;
 if(coins)player.coins=(player.coins||0)+coins;
 return {ok:true,won:true,coins,dailyBonus};
}

export function claimHogwartsDuelReward(game,player,rewardId){
 const reward=HOGWARTS_DUELLING_REWARDS.find(item=>item.id===rewardId);
 const status=hogwartsDuelRewardStatus(player,rewardId);
 if(status!=='ready')return {ok:false,reason:status,message:status==='claimed'?'You already collected this award.':'This award is still locked.'};
 if(!give(player.inventory??=[],reward.item,reward.quantity))return {ok:false,reason:'backpack-full',message:'Make room in your backpack to collect this award.'};
 hogwartsDuelProgress(player).claimed[rewardId]=true;
 player.coins=(player.coins||0)+reward.coins;
 game?.persist?.();
 const item=ITEMS[reward.item].name;
 return {ok:true,reward,message:`Received ${quantityLabel(reward.quantity,item)} and ${reward.coins} coins.`};
}

const quantityLabel=(quantity,name)=>quantity===1?name:`${name} ×${quantity}`;
