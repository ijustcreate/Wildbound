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
function legacyEmberLevel(stage){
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

// Authored encounter routes. Every surface has a physical ledge; decorative
// backdrop artwork remains in the independent environment renderer.
const routes={
 1:{gaps:[[225,32],[474,42],[707,40]],ledges:[[166,154,104],[198,150,91],[330,145,103],[448,152,103],[568,150,103],[682,148,100],[787,143,62],[1025,148,74]],
    enemies:[['skeleton',105],['slime',172],['ward_mount',215,154],['wolf',306],['skeleton_wizard',378,145],['skeleton',441],['wolf',558],['ward_mount',620,150],['slime',670],['skeleton_wizard',818,143],['wolf',840]],pods:[[132,162,'rapid'],[357,115,'scatter'],[617,122,'heart'],[805,115,'shield']]},
 5:{gaps:[[184,45],[395,52],[640,46],[823,50]],ledges:[[147,154,115],[285,147,81],[368,150,110],[500,139,92],[615,148,114],[756,148,127],[909,147,68],[1120,151,84]],
    enemies:[['wolf',112],['werewolf',157,154],['slime',271],['golem',323,147],['wolf',367],['werewolf',510],['ward_mount',554,139],['wolf',610],['slime',744],['werewolf',789,148],['golem',929,147]],pods:[[141,124,'flare'],[320,117,'heart'],[573,109,'rapid'],[788,116,'shield'],[924,115,'beam']]},
 6:{gaps:[[234,38],[449,47],[716,48],[889,45]],ledges:[[185,150,115],[331,150,85],[423,151,104],[575,151,83],[686,144,114],[849,148,117],[980,147,73],[1160,148,75]],
    enemies:[['imp',118],['ward_mount',206,150],['skeleton_wizard',308],['golem',371,150],['imp',446,151],['skeleton_wizard',537],['golem',617,151],['ward_mount',738,144],['imp',822],['golem',945,148],['skeleton_wizard',1025]],pods:[[200,120,'scatter'],[349,121,'beam'],[617,119,'heart'],[734,114,'shield'],[1000,117,'flare']],
    hazards:[[155,192,13,0,'vent'],[402,192,14,1.3,'vent'],[635,192,13,2.1,'vent'],[813,192,12,.7,'vent']]},
 7:{gaps:[[190,44],[386,53],[655,47],[914,56]],ledges:[[142,154,121],[285,147,82],[360,146,109],[500,148,116],[620,140,121],[746,145,101],[875,152,129],[1033,147,88],[1220,138,90]],
    enemies:[['skeleton',110],['ward_mount',175,154],['bat',266,162],['skeleton_wizard',322,147],['golem',504],['bat',557,148],['ward_mount',680,140],['skeleton',775],['golem',801,145],['bat',880,152],['skeleton_wizard',1048,147]],pods:[[157,124,'rapid'],[322,117,'scatter'],[553,119,'heart'],[696,111,'flare'],[932,123,'shield'],[1058,118,'beam']]},
 8:{gaps:[[205,48],[435,54],[675,52],[944,50]],ledges:[[163,146,123],[311,147,88],[405,151,118],[557,141,89],[633,145,124],[779,148,105],[913,146,120],[1050,141,82],[1284,151,86]],
    enemies:[['ghost',105],['imp',175,146],['ward_mount',251,146],['beholder',350,147],['spider',408],['ghost',540],['imp',586,141],['beholder',700,145],['ward_mount',822,148],['spider',867],['ghost',1010],['beholder',1093,141]],pods:[[180,116,'beam'],[335,117,'rapid'],[585,112,'heart'],[713,115,'flare'],[835,118,'shield'],[1080,110,'scatter']],
    hazards:[[145,192,12,.5,'rift'],[385,192,12,1.5,'rift'],[599,192,13,2.2,'rift'],[902,192,13,.2,'rift']]},
};
const climbSteps=[
 [46,20,188],[44,101,186],[42,188,176],[46,98,168],[42,16,180],
 [44,67,180],[42,164,190],[46,107,166],[44,28,172],[44,89,164],
 [42,184,180],[44,105,178],[46,20,172],[42,68,186],[44,158,204],
 [42,91,180],[44,24,182],[44,118,178],[45,165,194],
];
const chapters={
 2:[[[76,81,'skeleton'],[192,92,'imp'],[308,81,'golem']],[[52,84,'imp'],[142,71,'skeleton'],[242,71,'golem'],[332,84,'imp']],[[88,78,'golem'],[192,95,'skeleton'],[296,78,'imp']]],
 4:[[[64,84,'skeleton_wizard'],[192,68,'beholder'],[320,84,'golem']],[[52,82,'golem'],[140,66,'beholder'],[244,66,'beholder'],[332,82,'skeleton_wizard']],[[90,68,'beholder'],[180,94,'golem'],[290,71,'skeleton_wizard']],[[62,92,'skeleton_wizard'],[148,73,'golem'],[236,73,'beholder'],[322,92,'skeleton_wizard']]],
};
export const emberChamber=(stage,room)=>chapters[stage]?.[room-1]?.map(([x,y,id],at)=>({x,y,id,at}))||[];
export function emberHazardState(h,time){
 if(!h.kind)return Math.sin(time*2+h.phase)>.7?'active':'idle';
 const cycle=h.kind==='rift'?3.5:3.2,phase=((time+h.phase)%cycle+cycle)%cycle;
 return phase<1.5?'idle':phase<2.15?'warning':phase<2.8?'active':'recover';
}
export function emberLevel(stage,version=2){
 if(version===1)return legacyEmberLevel(stage);
 const s=EMBER_STAGES[stage-1];if(!s)return null;
 const platforms=[],enemies=[],pods=[],hazards=[];
 if(s.mode==='corridor')return {...s,platforms,enemies,pods,hazards};
 const floor=s.mode==='climb'?s.height-25:192;
 const platform=(x,y,w,style='ground')=>platforms.push({x,y,w,style});
 const spawn=(id,x,y=floor,at=enemies.length)=>enemies.push({id,x,y,at,...(id==='ward_mount'?{w:24,h:20}:{})});
 if(s.mode==='climb'){
  platform(8,floor,368);let y=floor;
  for(let i=0;i<climbSteps.length;i++){
   const [rise,x,w]=climbSteps[i];y-=rise;platform(x,y,w,'bridge');
   if(i%3!==1)spawn(s.foes[(i+1)%s.foes.length],x+w*.65,y);
   if(i===5||i===12)spawn('ward_mount',x+26,y);
   if(i%3===1)pods.push({x:x+w*.55,y:y-28,type:EMBER_DROPS[(i+2)%EMBER_DROPS.length]});
  }
  platform(8,132,368,'boss');return {...s,platforms,enemies,pods,hazards,floor};
 }
 const r=routes[stage];let start=0;
 for(const [x,gap] of r.gaps){platform(start,floor,x-start);start=x+gap;}
 platform(start,floor,s.len-start);
 for(const [x,y,w] of r.ledges)platform(x,y,w,'bridge');
 for(const [id,x,y] of r.enemies)spawn(id,x,y??floor);
 for(const [x,y,type] of r.pods)pods.push({x,y,type});
 for(const [x,y,w,phase,kind] of r.hazards||[])hazards.push({x,y,w,phase,kind});
 return {...s,platforms,enemies,pods,hazards,floor};
}
