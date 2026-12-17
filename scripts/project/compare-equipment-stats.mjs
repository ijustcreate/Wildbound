// Time full stat() queries including sockets, carried relics and set bonuses.
import {strict as assert} from 'node:assert';
async function load(version){
 const root=version==='source'?'../../':'../../dist/'+version+'/Wildbound-win32-x64/resources/app/';
 const {stat}=await import(root+'src/items.mjs');
 return {version,stat,times:[]};
}
const [before='alphav0.88',after='source']=process.argv.slice(2);
const builds=[await load(before),await load(after)];
const {GEAR_SETS,SLOTS}=await import('../../src/items.mjs');
const players=[[],...Object.values(GEAR_SETS).map(s=>s.groups.map(group=>group[0]))].map(types=>({
 equipment:Object.fromEntries(SLOTS.map((s,i)=>[s,types[i]??null])),
 equipmentSockets:{head:['azure_bead']},inventory:[{type:'relic_bag',contents:[{type:'starheart',qty:2}]}]
}));
const keys=['maxMana','maxHp','hpRegen','manaRegen','speedBonus','damageBonus','armor','manaDiscount','icySteps','arrowFreezeChance'];
for(const p of players)for(const k of keys)assert.equal(builds[0].stat(p,k),builds[1].stat(p,k));
for(let r=0;r<8;r++){
 const answers=[];
 for(const {stat,times} of builds){
  let sum=0;
  const start=performance.now();
  for(let i=0;i<100;i++)for(const p of players)for(const k of keys)sum+=stat(p,k);
  const elapsed=performance.now()-start;
  answers.push(sum);
  if(r)times.push(+elapsed.toFixed(2));
 }
 assert.equal(answers[0],answers[1]);builds.reverse();
}
for(const {version,times} of builds)console.log(JSON.stringify({version,queries:players.length*keys.length*100,times,median:[...times].sort((a,b)=>a-b)[3]}));
