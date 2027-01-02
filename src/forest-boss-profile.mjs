// Named encounter-only timings and movement rates; no rendering dependencies.
export const FOREST_BOSS_PROFILES=Object.freeze({
 'ancient-tarantula':Object.freeze({walk:43,run:92,windup:.88,active:.48,contact:.16,recover:1.12,range:76,arc:.15,leapWindup:.56,leapDuration:.57,land:.35,leapStart:162,leapSpeed:175,leapReach:67,leapCooldown:4.5,damage:1.15}),
 widow:Object.freeze({walk:51,run:108,windup:.72,active:.43,contact:.14,recover:.97,range:73,arc:.13,leapWindup:.49,leapDuration:.48,land:.29,leapStart:168,leapSpeed:210,leapReach:64,leapCooldown:3.8,damage:1.28})
});
export const forestBossProfile=a=>FOREST_BOSS_PROFILES[a?.forestBossSkin]||null;
