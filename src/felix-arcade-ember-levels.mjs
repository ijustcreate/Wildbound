// Original Wildbound campaign geometry; no reproduced commercial maps.
// Each region has different hazards, roster, boss behavior and camera rules.
const defs = [
 {name:'REDWOOD OUTPOST',theme:'forest',mode:'side',len:1160,foes:['skeleton','slime','wolf','skeleton_wizard'],boss:'Briar Sentinel',actor:'tree_ent',pattern:'roots',hint:'Cross the ruined outpost. Break its sentinel.'},
 {name:'HOLLOW GATE',theme:'stone',mode:'corridor',rooms:3,foes:['skeleton','imp','golem'],boss:'The Tollkeeper',actor:'golem',pattern:'gates',hint:'Clear the glowing seals; advance through three chambers.'},
 {name:'SILKFALL ASCENT',theme:'water',mode:'climb',height:1000,foes:['spider','bat','imp'],boss:'Silkfall Matriarch',actor:'spider',pattern:'web',hint:'Climb the ledges; beware descending web spores.'},
 {name:'THE SUNKEN VAULT',theme:'cavern',mode:'corridor',rooms:4,foes:['skeleton_wizard','beholder','golem'],boss:'Mirror Warden',actor:'beholder',pattern:'mirror',hint:'Shield seals protect the warden. Destroy each seal.'},
 {name:'FROSTMERE RIDGE',theme:'snow',mode:'side',len:1280,foes:['wolf','werewolf','slime','golem'],boss:'Frostfang',actor:'werewolf',pattern:'charge',hint:'Slippery ice, drifting snow and frost beasts.'},
 {name:'THE EMBER WORKS',theme:'ember',mode:'side',len:1340,foes:['imp','skeleton_wizard','golem'],boss:'Forgeheart',actor:'golem',pattern:'vent',hint:'Time your jumps over glowing vents.'},
 {name:'IRONWOOD DOCKS',theme:'hangar',mode:'side',len:1400,foes:['skeleton','skeleton_wizard','bat','golem'],boss:'Ironwing',actor:'beholder',pattern:'sweep',hint:'Leap cargo ledges and pursue a flying fortress.'},
 {name:'HEART OF TWILIGHT',theme:'void',mode:'side',len:1460,foes:['ghost','bat','imp','beholder','spider'],boss:'The Hollow Crown',actor:'beholder',pattern:'crown',hint:'The crown summons shadows. Break the final ward.'},
];
export const EMBER_STAGES=Object.freeze(defs.map(Object.freeze));
export const EMBER_WEAPONS=Object.freeze({
 pulse:{name:'PULSE',mark:'P',color:'#f5dfa1',rate:.20,damage:1,spread:[0],speed:258},
 rapid:{name:'RAPID',mark:'R',color:'#9fe6bc',rate:.12,damage:1,spread:[0],speed:286},
 scatter:{name:'SCATTER',mark:'S',color:'#f9b56e',rate:.30,damage:1,spread:[-.32,-.16,0,.16,.32],speed:248},
 flare:{name:'FLARE',mark:'F',color:'#f29c8e',rate:.33,damage:3,spread:[0],speed:190},
 beam:{name:'BEAM',mark:'L',color:'#8ee8f5',rate:.29,damage:3,spread:[0],speed:340},
});
export const EMBER_DROPS=Object.freeze(['rapid','scatter','flare','beam','shield','heart']);
const ledge=(x,y,w)=>({x,y,w});
export function emberLevel(stage){
 const s=EMBER_STAGES[stage-1];if(!s)return null;
 const platforms=[],enemies=[],pods=[],hazards=[];
 if(s.mode==='corridor')return {...s,platforms,enemies,pods,hazards};
 if(s.mode==='climb'){
  const floor=s.height-25;platforms.push(ledge(8,floor,368));
  for(let n=1;n<=19;n++){const y=floor-n*44,x=n%2?30:174;platforms.push(ledge(x,y,172));if(n%2)enemies.push({x:x+100,y,id:s.foes[n%s.foes.length],at:n});if(n%3===1)pods.push({x:x+55,y:y-32,type:EMBER_DROPS[n%EMBER_DROPS.length]});}
  platforms.push(ledge(8,132,368));return {...s,platforms,enemies,pods,hazards,floor};
 }
 const floor=192, len=s.len;let start=0;
 // Four clearly signposted jump gaps plus upper bypass ledges; no blind leaps.
 for(let n=0;n<3;n++){const a=245+n*280+(stage%3)*16, gap=32+stage*2;platforms.push(ledge(start,floor,a-start));platforms.push(ledge(a-36,floor-38,gap+72));start=a+gap;}
 platforms.push(ledge(start,floor,len-start));
 for(let x=130,i=0;x<len-180;x+=112,i++){const y=i%3===1?floor-52:floor;if(y<floor)platforms.push(ledge(x-32,y,82));enemies.push({x,y,id:s.foes[i%s.foes.length],at:i});if(i%2===0)pods.push({x:x+28,y:y-30,type:EMBER_DROPS[(i+stage)%EMBER_DROPS.length]});}
 if(s.theme==='ember'||s.theme==='void')for(let x=180;x<len-190;x+=250)hazards.push({x,y:floor,w:18,phase:x%7});
 if(s.theme==='hangar')for(let x=310;x<len-200;x+=280)platforms.push(ledge(x-22,floor-78,90));
 // Original static ward emplacements keyed to actual terrain. Select an
 // uninterrupted ground site away from gaps, hazard vents or roaming foes,
 // and a real elevated platform with enough width to support the base.
 if(['forest','ember','hangar','void'].includes(s.theme)){
  for(const desired of [190,Math.floor(len*.54)]){
   const sites=platforms.filter(a=>a.w>=54&&a.x+18<len-320&&a.x+a.w-18>100)
    .map(a=>({a,x:Math.max(a.x+18,Math.min(a.x+a.w-18,desired))}))
    .filter(({a,x})=>x>100&&x<len-320&&!hazards.some(h=>a.y===floor&&Math.abs(h.x-x)<h.w+18)&&!enemies.some(e=>Math.abs(e.x-x)<24&&Math.abs(e.y-a.y)<12))
    .sort((u,v)=>Math.abs(u.x-desired)-Math.abs(v.x-desired)||u.a.y-v.a.y);
   const site=sites.find(({a,x})=>!enemies.some(e=>e.id==='ward_mount'&&Math.abs(e.x-x)<90));
   if(site)enemies.push({x:site.x,y:site.a.y,id:'ward_mount',w:24,h:20,at:enemies.length});
  }
 }
 return {...s,platforms,enemies,pods,hazards,floor};
}
