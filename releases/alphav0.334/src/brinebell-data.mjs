import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {surveyPoint,brinebellSite,BRINEBELL_GATE,BRINEBELL_DOCKS} from './brinebell-layout.mjs';

// Palette and clothing follow the three approved Brinebell concept lineups.
const people=[
 ['fenna','Fenna Rusk','Orchard grower','orchard','#c88f69','orchard_braid','#7b3e26','#657146','#79553c','basket'],
 ['pell','Pell Crumb','Baker','bakery','#ddb18a','curls','#915b34','#a25139','#725940','bread'],
 ['iri','Iri Sedge','Village witch and herbalist','herbs','#865735','salt_ringlets','#d6c7c1','#67794b','#725374','herbs'],
 ['orra','Mayor Orra Venn','Mayor and former harbor pilot','hall','#946342','pilot_coil','#d7cac3','#344759','#51483e','petition'],
 ['jory','Jory Gull','Innkeeper and fiddler','inn','#b8815f','fiddler_curls','#483226','#995c35','#68634a','fiddle'],
 ['dessa','Dessa Hoop','Cooper','cooper','#cd976b','fiddler_curls','#584231','#aa813e','#81663c','hoop'],
 ['nella','Nella Kett','Netmaker','nets','#d2ab88','netmaker_plait','#d7cbc6','#705169','#4e4c4a','net'],
 ['bram','Bram Tern','Smith','forge','#79503c','crop','#302b27','#a44d37','#534136','hammer'],
 ['ada','Ada Skell','Shipwright','boats','#bc865c','ponytail','#854627','#4c7287','#4b5965','plane'],
 ['veska','Veska Reed','Fish curer','fish','#d2a180','sideponytail','#382d31','#99513e','#615342','fish'],
 ['tavin','Brother Tavin','Tide priest','chapel','#80533a','fiddler_curls','#392d28','#547c71','#536658','book'],
 ['ena','Ena Wick','Beacon keeper','beacon','#c59c7b','pilot_coil','#d2caba','#487376','#6a644f','lantern'],
 ['tam','Tam Arlo','Ferryman','ferry','#bf8b66','shag','#a05a30','#4d667d','#5c554a','oar'],
 ['pip','Pip Rill','Shepherd','croft','#d3a37b','waves','#74442a','#c1b38f','#7d7956','crook'],
 ['siv','Siv Vale','Marsh forager','marsh','#b18a62','marsh_sweep','#352f2b','#637447','#62523c','reeds'],
 ['rowan','Rowan Tide','Harbor chartmaker','inn','#f6c8bf','shag','#8fa19a','#998268','#312933',null],
 ['rowan_native','Rowan Tide (Wildbound)','Harbor chartmaker','inn','#f6c8bf','shag','#8fa19a','#998268','#312933',null],
];
export const BRINEBELL_CAST=people.map(([key,name,title,site,skin,hair,hairColor,shirt,pants,prop])=>{
  const home=brinebellSite(site);
  const chartmaker=key==='rowan'||key==='rowan_native',offset=key==='rowan'?0:35;
  const work=chartmaker?surveyPoint(key==='rowan'?514:526,276):
    key==='pip'?{x:BRINEBELL_GATE.x,y:BRINEBELL_GATE.y+18}:
    key==='tam'?{x:BRINEBELL_DOCKS[0].x+30,y:BRINEBELL_DOCKS[0].y-14}:{x:home.x+25,y:home.y+36};
  return {id:'brinebell_'+key,key,name,title,site,prop,
    home:chartmaker?{x:home.x+10+offset,y:home.y-75}:{x:home.x,y:home.y-55},
    work,
    appearance:{...DEFAULT_APPEARANCE,skin,hair,hairColor,shirt,pants,shoes:'#4a3a2c',
      build:['pell','dessa','bram','veska'].includes(key)?'broad':'slim',face:['bram','tam','tavin'].includes(key)?'brinebell_broad':['orra','iri','nella','ena'].includes(key)?'brinebell_high':'brinebell_soft',
      facialHair:['tam','bram','tavin'].includes(key)?'fullbeard':'none',facialHairColor:hairColor},
    scale:key==='bram'?1.12:key==='rowan'?.89:key==='pip'?.93:1,
  };
});
export const BRINEBELL_ITEMS={
  brinebell_deed:{name:'Brinebell Schooner Deed',base:'scroll',stack:1,supplyOnly:true,color:'#bc9d67',description:'Ada’s signed deed to your repaired coastal schooner. Board at the pier where you last tied up.'},
  brinebell_shears:{name:'Pip’s Sheep Shears',base:'dagger',slot:'hand1',damage:1,reach:35,stack:1,supplyOnly:true,color:'#a0b5ae',description:'Hold in either hand and interact with a fully woolly sheep to shear it gently.'},
  brinebell_wool:{name:'White Fleece',base:'cloth',material:true,stack:40,color:'#eee6cf',sellPrice:3,description:'Soft Brinebell wool. Nella can make sailcloth from it.'},
  brinebell_black_wool:{name:'Black Fleece',base:'cloth',material:true,stack:40,color:'#57575c',sellPrice:4,description:'Charcoal fleece from Pip’s one black sheep.'},
  brinebell_timber:{name:'Seasoned Hull Timber',material:true,stack:10,color:'#ad8052',description:'Prepared by Dessa for Ada’s skiff repairs.'},
  brinebell_fittings:{name:'Brass Hull Fittings',material:true,stack:10,color:'#c5a15c',description:'Bram’s watertight hooks, hinges, and shackles.'},
  brinebell_canvas:{name:'Woven Sailcloth',base:'cloth',material:true,stack:10,color:'#e5d9b8',description:'Nella’s strong wool sailcloth for Ada’s skiff.'},
  brinebell_biscuit:{name:'Emberloaf Biscuit',base:'apple',food:true,stack:20,color:'#cca05b',description:'Pell’s sturdy sailor’s biscuit.'},
};
export const BRINEBELL_ERRANDS={
  pell:{name:'Breakfast on the quay',text:'Bring me three orchard apples. I’ll pack biscuits for the early crews.',item:'apple',qty:3,reward:'brinebell_biscuit',amount:4},
  iri:{name:'A forager’s remedy',text:'Siv has been working the reed beds. Visit her, then tell me how the marsh is faring.',visit:'siv',reward:'potion',amount:2},
  orra:{name:'First names in Brinebell',text:'Meet Fenna, Pip, and Tam. A harbor works best when its people know one another.',visits:['fenna','pip','tam'],reward:'gold',amount:20},
  jory:{name:'A song for the night shift',text:'Bring two Emberloaf biscuits for Ena. The keeper misses supper when fog rolls in.',item:'brinebell_biscuit',qty:2,reward:'gold',amount:12},
  dessa:{name:'Timber for a first boat',text:'Meet Ada at the boatworks. Then I’ll prepare seasoned timber for your hull.',visit:'ada',reward:'brinebell_timber',amount:1},
  nella:{name:'A sail from the flock',text:'Bring three white fleeces. I’ll weave a sail that will carry you out of this bay.',item:'brinebell_wool',qty:3,reward:'brinebell_canvas',amount:1},
  bram:{name:'Fittings that hold',text:'Fetch two Emberloaf biscuits for my lunch and I’ll forge your hull fittings.',item:'brinebell_biscuit',qty:2,reward:'brinebell_fittings',amount:1},
  veska:{name:'Casks for the catch',text:'Speak to Dessa about her casks, then come back. I’ll pay for the errand.',visit:'dessa',reward:'gold',amount:12},
  tavin:{name:'Names by the lantern',text:'Visit Ena at the beacon. Every late arrival has a name worth remembering.',visit:'ena',reward:'potion',amount:2},
  ena:{name:'Keeper’s supper',text:'Two biscuits would see me through the watch. I’ll mark the safe ferry landings for you.',item:'brinebell_biscuit',qty:2,reward:'gold',amount:15},
  siv:{name:'Warm wool for the marsh',text:'Bring one fleece and I’ll show Iri which reeds survived the tide.',item:'brinebell_wool',qty:1,reward:'potion',amount:2},
};

export const BRINEBELL_SETTINGS={woolDays:3,followSeconds:180};
export function brinebellConfig(){return structuredClone({version:3,cast:BRINEBELL_CAST,errands:BRINEBELL_ERRANDS,settings:BRINEBELL_SETTINGS});}
export function validateBrinebellConfig(c){
  const count=c?.version===1?15:c?.version===2?16:c?.version===3?BRINEBELL_CAST.length:0;
  return count>0&&c.cast?.length===count&&
    c.cast.every(n=>BRINEBELL_CAST.some((a,i)=>i<count&&a.id===n.id)&&
    typeof n.name==='string'&&n.name.length>0&&n.name.length<80&&Number.isFinite(n.work?.x+n.work?.y+n.home?.x+n.home?.y)&&
    ['skin','hairColor','shirt','pants','shoes'].every(k=>/^#[0-9a-f]{6}$/i.test(n.appearance?.[k])))&&
    new Set(c.cast.map(n=>n.id)).size===c.cast.length&&c.settings?.woolDays>=1&&c.settings.woolDays<=30&&
    c.settings.followSeconds>=30&&c.settings.followSeconds<=900&&c.errands&&
    Object.keys(c.errands).length===Object.keys(BRINEBELL_ERRANDS).length&&Object.entries(c.errands).every(([key,q])=>
      Object.hasOwn(BRINEBELL_ERRANDS,key)&&typeof q.name==='string'&&typeof q.text==='string'&&typeof q.reward==='string'&&
      Number.isInteger(q.amount)&&q.amount>0&&q.amount<=99&&(!q.item||Number.isInteger(q.qty)&&q.qty>0&&q.qty<=99));
}
export function replaceBrinebellConfig(c){
  if(!validateBrinebellConfig(c))throw Error('Invalid Brinebell town definitions');
  for(const n of c.cast)Object.assign(BRINEBELL_CAST.find(a=>a.id===n.id),structuredClone(n));
  for(const [key,q] of Object.entries(c.errands))Object.assign(BRINEBELL_ERRANDS[key],structuredClone(q));
  Object.assign(BRINEBELL_SETTINGS,c.settings);
}
