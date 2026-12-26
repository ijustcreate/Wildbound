// Authored Hollowdeep additions. Exactly eleven silhouettes; only the stable
// world placements below are used by the Wilds cavern stream (never random).
export const HOLLOWDEEP_PROPS=Object.freeze({
 hollowdeep_crystal_arch:{label:'Crystal Rib Arch',class:'large',size:126,collisionWidth:88,collisionDepth:38},
 hollowdeep_broken_monolith:{label:'Broken Survey Monolith',class:'large',size:126,collisionWidth:48,collisionDepth:36},
 hollowdeep_fungal_chimney:{label:'Fungal Chimney',class:'large',size:118,collisionWidth:48,collisionDepth:44},
 hollowdeep_split_geode:{label:'Split Geode',class:'medium',size:70,collisionWidth:48,collisionDepth:28},
 hollowdeep_flowstone_fan:{label:'Flowstone Fan',class:'medium',size:76,collisionWidth:52,collisionDepth:28},
 hollowdeep_glowcap_nest:{label:'Glowcap Nest',class:'medium',size:58,collisionWidth:40,collisionDepth:24},
 hollowdeep_silver_flakes:{label:'Silver Flakes',class:'small',size:28,collisionWidth:0,collisionDepth:0},
 hollowdeep_fallen_pick:{label:'Fallen Miner Pick',class:'small',size:30,collisionWidth:0,collisionDepth:0},
 hollowdeep_fossil:{label:'Cave Fossil',class:'small',size:28,collisionWidth:0,collisionDepth:0},
 hollowdeep_glowcap_pair:{label:'Tiny Glowcaps',class:'small',size:26,collisionWidth:0,collisionDepth:0},
 hollowdeep_cairn:{label:'Pebble Cairn',class:'small',size:24,collisionWidth:0,collisionDepth:0},
});
export const HOLLOWDEEP_REALM_ASSETS=Object.freeze(Object.fromEntries(Object.entries(HOLLOWDEEP_PROPS).map(([id,d])=>[id,{size:d.size,type:'cavern_decor',authoredOnly:true}])));
export const HOLLOWDEEP_PROP_SITES=Object.freeze([
 ['hollowdeep_crystal_arch',7620,4050,1],
 ['hollowdeep_broken_monolith',8290,3995,7],
 ['hollowdeep_fungal_chimney',7515,5500,2],
 ['hollowdeep_split_geode',7780,4110,0],
 ['hollowdeep_flowstone_fan',8380,4110,7],
 ['hollowdeep_glowcap_nest',6740,4730,3],
 ['hollowdeep_silver_flakes',7665,4168,1],
 ['hollowdeep_fallen_pick',8240,4135,5],
 ['hollowdeep_fossil',6830,4818,2],
 ['hollowdeep_glowcap_pair',7675,5500,6],
 ['hollowdeep_cairn',8500,5490,7],
]);
export function hollowdeepAuthoredProps(cx,cy){
 return HOLLOWDEEP_PROP_SITES.filter(([,x,y])=>Math.floor(x/1600)===cx&&Math.floor(y/1600)===cy).map(([kind,x,y,heading])=>{
  const {size,collisionWidth,collisionDepth}=HOLLOWDEEP_PROPS[kind];
  return {id:'wild-native:caverns:hollowdeep-authored:'+kind,kind,x,y:y-size*.19,rootY:y,size,heading,collisionWidth,collisionDepth,realm:true,procedural:true,_biome:'caverns',nativeSource:'caverns',hollowdeepAuthored:true};
 });
}

