import {onCourt} from './maple-court.mjs';

// Keep IDs independent of location so tuning a patrol never resets a discovery.
export const digSites=[
 {id:'garden-oaks',x:-36,y:-224,rx:67,ry:48,item:'sapphire',source:'Under the garden oaks'},
];
const wildSites=[
 ['west-tide',782,3220,'moon_prism'],
 ['south-strand',1254,7820,'alley_lodestone_brooch'],
 ['north-grove',2296,920,'sapphire'],
 ['west-green',3004,5630,'void_sigil'],
 ['high-sands',4046,920,'moon_prism'],
 ['south-green',4282,7930,'sapphire'],
 ['old-path',5796,3220,'alley_lodestone_brooch'],
 ['west-glade',5796,5520,'starheart'],
 ['north-path',7546,920,'void_sigil'],
 ['home-trail',7546,5520,'moon_prism'],
 ['south-path',9414,7930,'void_sigil'],
 ['north-mud',11164,920,'astral_heart'],
 ['east-green',11400,5520,'sapphire'],
 ['east-trail',13504,3440,'moon_prism'],
 ['east-strand',14664,8260,'starheart'],
 ['far-grove',16296,5520,'astral_heart'],
].map(([id,x,y,item])=>({id,x,y,item,rx:58,ry:52,source:'Buried monarch treasure'}));

export function treasureSites(g){
 const floor=g.house?.name==='The Garden Villa'&&g.house.floors[0];
 const sites=floor?digSites.map(s=>({...s,x:floor.x+s.x,y:floor.y+s.y})):[];
 const t=g.trainTest;
 if(t?.design.wildLands&&!t.design.activeRoom&&!onCourt(t))sites.push(...wildSites);
 return sites;
}
