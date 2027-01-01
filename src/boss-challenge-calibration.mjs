// Optional, boss-local calibration. No global difficulty, enemy definitions or
// player stats are changed. A challenger owns their preference; encounter
// engines opt in with a base config and boss-specific skill thresholds.
export const BOSS_CHALLENGE_PROFILES=Object.freeze(Array.from({length:12},(_,i)=>{
 const tier=i-3;return Object.freeze({tier,health:tier<0?1+tier*.15:1+tier*.16,speed:1+tier*.065,damage:1+tier*.085,
  tell:1/(1+tier*.045),recovery:1/(1+tier*.055),skill:Math.max(-2,Math.min(3,Math.floor(tier/2)))});
}));
const min=BOSS_CHALLENGE_PROFILES[0].tier,max=BOSS_CHALLENGE_PROFILES.at(-1).tier;
export function normalizeBossChallengeTier(value){const n=Number(value);return Math.max(min,Math.min(max,Number.isFinite(n)?Math.trunc(n):0));}
export const bossChallengeProfile=tier=>BOSS_CHALLENGE_PROFILES[normalizeBossChallengeTier(tier)-min];
export const bossChallengeTier=(p,key)=>normalizeBossChallengeTier(p?.field?.bossChallengeTiers?.[key]);
export const bossChallengeLabel=tier=>tier===0?'Standard':`Challenge ${tier>0?'+':''}${tier}`;
export function recordBossChallengeFeedback(p,key,choice){
 const tier=bossChallengeTier(p,key),delta=choice==='easy'?1:choice==='hard'?-1:choice==='right'?0:null;
 if(delta===null||!p)return null;const next=normalizeBossChallengeTier(tier+delta);
 const field=p.field??={};if(!field.bossChallengeTiers||typeof field.bossChallengeTiers!=='object'||Array.isArray(field.bossChallengeTiers))field.bossChallengeTiers={};field.bossChallengeTiers[key]=next;return {tier:next,changed:next!==tier,atLimit:next===tier&&delta!==0};
}
export function calibratedBossConfig(base,tier,{skills}={}){
 const p=bossChallengeProfile(tier),scale=(map,f,floor=0)=>Object.fromEntries(Object.entries(map).map(([k,v])=>[k,Math.max(v?floor:0,v*f)]));
 return {...base,tier:p.tier,phaseHp:base.phaseHp.map(v=>Math.max(1,Math.round(v*p.health))),walkSpeed:base.walkSpeed*p.speed,lungeSpeed:base.lungeSpeed*p.speed,
  damage:scale(base.damage,p.damage),windup:scale(base.windup,p.tell,.28),recovery:scale(base.recovery,p.recovery,.2),
  patterns:base.patterns.map((moves,i)=>skills?.(moves.slice(),i,p.skill)||moves.slice()),skillTier:p.skill};
}
