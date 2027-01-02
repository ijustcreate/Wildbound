import {WILD_DESERT_QUICKSAND,wildQuicksandRadius} from './wild-desert-quicksand.mjs';
// Four stable desert mud-golem homes. Choose dry rim ring, not the pit
// itself; original scorpion/snake group seeds and spawn budgets remain intact.
export const MUD_GOLEM_PLANS=Object.freeze(WILD_DESERT_QUICKSAND.map((pit,index)=>{
 const key='mud-golem:'+pit.id,positions=[1.34,1.53,1.70].flatMap(rad=>Array.from({length:8},(_,i)=>{
  const a=(i+index*.31)*Math.PI/4;
  return {x:Math.round(pit.x+Math.cos(a)*pit.rx*rad),y:Math.round(pit.y+Math.sin(a)*pit.ry*rad)};
 })).filter(p=>wildQuicksandRadius(pit,p.x,p.y)>1.12);
 return {key,biome:'desert',members:[{kind:'mud_golem',key:key+':0',positions,newArrival:true}]};
}));
