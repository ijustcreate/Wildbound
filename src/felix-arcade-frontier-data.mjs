export const FRONTIER_UNITS=Object.freeze({
 scout:Object.freeze({name:'Vanguard',cost:25,hp:65,speed:29,reach:13,damage:10,cd:.72,art:'hero',color:'#86bd83',role:'FAST'}),
 guard:Object.freeze({name:'Shieldguard',cost:42,hp:145,speed:17,reach:12,damage:14,cd:.95,art:'hero',color:'#91bacf',role:'TANK'}),
 archer:Object.freeze({name:'Longbow',cost:38,hp:47,speed:22,reach:67,damage:15,cd:1.1,art:'hero',color:'#d9c47e',role:'RANGED'}),
 mage:Object.freeze({name:'Runecaster',cost:65,hp:52,speed:18,reach:58,damage:25,cd:1.55,art:'skeleton_wizard',color:'#c5a0ed',role:'SPLASH'}),
 miner:Object.freeze({name:'Miner',cost:24,hp:42,speed:31,reach:0,damage:0,cd:1,art:'hero',color:'#e2a96e',role:'ORE'}),
 skeleton:Object.freeze({hp:48,speed:21,reach:13,damage:9,cd:.92,art:'skeleton',color:'#ceb8a1'}),
 wolf:Object.freeze({hp:53,speed:35,reach:13,damage:11,cd:.85,art:'werewolf',color:'#d7a080'}),
 zombie:Object.freeze({hp:96,speed:14,reach:13,damage:13,cd:1.25,art:'zombie',color:'#a2b584'}),
 imp:Object.freeze({hp:43,speed:22,reach:57,damage:12,cd:1.3,art:'imp',color:'#d27c60'}),
 spider:Object.freeze({hp:39,speed:32,reach:12,damage:10,cd:.75,art:'spider',color:'#bc95c5'}),
 golem:Object.freeze({hp:140,speed:10,reach:13,damage:19,cd:1.4,art:'golem',color:'#929a8f'}),
 mageEnemy:Object.freeze({hp:60,speed:16,reach:72,damage:16,cd:1.6,art:'skeleton_wizard',color:'#b98dcf'}),
 boneBoss:Object.freeze({name:'Cairn King',hp:360,speed:13,reach:17,damage:27,cd:1.1,art:'skeleton',color:'#f2ce98',boss:true}),
 wildBoss:Object.freeze({name:'Thorn Titan',hp:440,speed:11,reach:17,damage:31,cd:1.35,art:'tree_ent',color:'#adcf79',boss:true}),
 moonBoss:Object.freeze({name:'Moonfang',hp:475,speed:24,reach:18,damage:32,cd:1.0,art:'werewolf',color:'#d8a080',boss:true}),
 runeBoss:Object.freeze({name:'Vesper Oracle',hp:520,speed:12,reach:80,damage:36,cd:1.5,art:'skeleton_wizard',color:'#cdb0e5',boss:true}),
 eyeBoss:Object.freeze({name:'The Hollow Eye',hp:690,speed:10,reach:79,damage:38,cd:1.25,art:'beholder',color:'#efa2a1',boss:true})
});
export const FRONTIER_CARDS=Object.freeze(['scout','guard','archer','mage','miner']);
export const FRONTIER_STAGES=Object.freeze([
 {name:'MEADOW WATCH',theme:'meadow',foes:['skeleton','wolf'],keep:265,wave:4.8,scale:1,boss:null},
 {name:'CAIRN GATE',theme:'meadow',foes:['skeleton','zombie'],keep:325,wave:4.4,scale:1.02,boss:'boneBoss'},
 {name:'THORN HOLLOW',theme:'forest',foes:['wolf','spider','zombie'],keep:350,wave:4.15,scale:1.12,boss:null},
 {name:'ROOTBOUND KEEP',theme:'forest',foes:['spider','zombie','imp'],keep:405,wave:3.95,scale:1.15,boss:'wildBoss'},
 {name:'FROST PASS',theme:'snow',foes:['skeleton','golem','wolf'],keep:440,wave:3.8,scale:1.22,boss:null},
 {name:'MOONSTONE FORT',theme:'snow',foes:['wolf','golem','imp'],keep:485,wave:3.65,scale:1.26,boss:'moonBoss'},
 {name:'ASHEN CROSSING',theme:'ash',foes:['imp','mageEnemy','zombie'],keep:520,wave:3.5,scale:1.30,boss:null},
 {name:'VESPER SPIRE',theme:'ash',foes:['mageEnemy','golem','wolf'],keep:570,wave:3.35,scale:1.34,boss:'runeBoss'},
 {name:'HOLLOW APPROACH',theme:'void',foes:['golem','mageEnemy','spider'],keep:615,wave:3.2,scale:1.39,boss:null},
 {name:'THE HOLLOW THRONE',theme:'void',foes:['golem','mageEnemy','imp','wolf'],keep:690,wave:3.05,scale:1.45,boss:'eyeBoss'}
].map(Object.freeze));
export const FRONTIER_LANES=Object.freeze([67,109,151]);
