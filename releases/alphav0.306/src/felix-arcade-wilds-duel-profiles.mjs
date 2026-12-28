export const DUEL_PROFILES=Object.freeze({
 hero:Object.freeze({style:'ALL-ROUNDER',hint:'Quick counters',jump:240,air:4,accel:22,dash:2,guard:.58,walk:.10,idle:.115,stance:[1,0,0],breath:1.5,load:1,follow:1,kickLean:1}),
 skeleton:Object.freeze({style:'KICK ARTIST',hint:'Long leg reach',jump:250,air:4.4,accel:23,dash:1.9,guard:.61,walk:.092,idle:.13,stance:[-1,-2,0],breath:.9,load:.85,follow:1.05,kickLean:1.32}),
 werewolf:Object.freeze({style:'GRAPPLER',hint:'Close pressure',jump:226,air:3.7,accel:19,dash:2.2,guard:.54,walk:.115,idle:.14,stance:[4,3,3],breath:1.8,load:1.22,follow:1.28,kickLean:1.1}),
 skeleton_wizard:Object.freeze({style:'ZONER',hint:'Keep distance',jump:246,air:5.1,accel:20,dash:1.85,guard:.67,walk:.12,idle:.16,stance:[-3,0,1],breath:1.2,load:1.05,follow:.85,kickLean:.9}),
 imp:Object.freeze({style:'RUSHDOWN',hint:'Quick combos',jump:266,air:5.5,accel:28,dash:2.12,guard:.63,walk:.072,idle:.085,stance:[2,0,2],breath:2.4,load:.64,follow:1.15,kickLean:1.04}),
 golem:Object.freeze({style:'HEAVYWEIGHT',hint:'Armor & force',jump:211,air:2.6,accel:15,dash:1.75,guard:.48,walk:.145,idle:.19,stance:[-1,4,2],breath:.7,load:1.48,follow:1.38,kickLean:1.08})
});
export const duelFighterProfile=id=>DUEL_PROFILES[id]||DUEL_PROFILES.hero;
