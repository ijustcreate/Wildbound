import {onCourt} from './maple-court.mjs';
import {REGIONAL_FINDS} from './regional-exploration-rewards.mjs';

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

// Each center and the existing five monarch patrol offsets were checked on
// the live surface for open, diggable terrain, not merely map coordinates.
const landmarkTreasures=Object.freeze([
 ['buried-pirate-purse',14780,8290,'buried_pirates_purse','Buried near Hook’s ship'],
 ['buried-royal-signet',17750,2180,'buried_royal_signet','Buried near Castle Greyhaven'],
 ['buried-mermaid-pearl',17080,5440,'buried_mermaids_pearl','Buried near Mermaid Lagoon'],
 ['buried-jeweled-scarab',9190,-1820,'buried_jeweled_scarab','Buried near the northern pyramid'],
 ['buried-wedding-ring',3830,6395,'buried_wedding_ring','Buried in the cemetery'],
].map(([id,x,y,item,source])=>Object.freeze({id,x,y,item,source,rx:58,ry:52})));
// Pick one of several checked natural-ground pockets using the expedition's
// serialized seed. No frame-dependent RNG calls or new save mutations.
const pennySites=Object.freeze([[800,3330],[5810,5670],[11200,1080],[13670,3440],[16290,5660],[7520,5680],[1260,7980]]
 .map(([x,y])=>Object.freeze({id:'buried-wishing-penny',x,y,item:'buried_wishing_penny',rx:58,ry:52,source:'Buried wishing penny'})));
function wishingPennySite(g){
 const seed=Number.isFinite(g.seed)?g.seed>>>0:0;
 const choice=(Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0)%pennySites.length;
 return pennySites[choice];
}

export function treasureSites(g){
 const floor=g.house?.name==='The Garden Villa'&&g.house.floors[0];
 const sites=floor?digSites.map(s=>({...s,x:floor.x+s.x,y:floor.y+s.y})):[];
 const t=g.trainTest;
 if(t?.design.wildLands&&!t.design.activeRoom&&!onCourt(t))sites.push(...wildSites,...landmarkTreasures,...REGIONAL_FINDS,wishingPennySite(g));
 return sites;
}
