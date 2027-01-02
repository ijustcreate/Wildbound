// The quest id stays fixed across all four locations. The layer is the physical
// room used for travel, collision, rendering and checkpoint restoration.
export const GALLERY='scooby-case-1',COURT='museum-court',ARCHIVE='museum-archive',ROOF='museum-roof';
const site=(id,label,x,y,extra={})=>({id:'museum-'+id,label,x,y,...extra});
const stairs=(id,label,x,y,to,landing)=>site(id,label,x,y,{to,landing});
const plan=(x,y)=>site('plan','Read the museum blueprint',x,y);
const staff=(id,name,x,y)=>site(id,name,x,y,{staff:true});
const search=(id,label,x,y,dx,dy)=>site(id,label,x,y,{pet:{dx,dy}});
const zones={
 [GALLERY]:{
  title:'01   Grand gallery',labels:[[435,280,'Grand gallery'],[208,232,'Antiquities'],[622,227,'East wing'],[421,475,'Lobby']],
  sites:[stairs('outside','West door · Courtyard',89,324,COURT,'inside'),stairs('up','East stairs · Level 2',779,315,ARCHIVE,'down'),plan(300,419)],
 },
 [COURT]:{
  title:'01   Sculpture court',labels:[[220,274,'Rose walk'],[445,202,'Portico'],[647,268,'Coach yard'],[431,425,'South lawn']],
  sites:[stairs('inside','Enter Level 1',431,154,GALLERY,'outside'),plan(366,199),staff('gardener','Nell · groundskeeper',523,214),
   search('trail','Track the lost satchel',201,377,47,-12)],
  walk:[[117,186,644,274],[349,118,172,98],[181,424,510,68],[82,264,81,112],[711,260,94,125]],
  props:[['basin',438,335,98,55],['bench',240,219,78,21],['bench',640,219,78,21],['lamp',320,211,14,15],['lamp',563,211,14,15],
   ['lamp',304,439,14,15],['lamp',572,439,14,15],['statue',153,252,34,31],['statue',718,252,34,31],['cargo',663,390,51,29],['cargo',709,409,37,25]],
 },
 [ARCHIVE]:{
  title:'02   Collections',labels:[[222,240,'Costume store'],[448,190,'Reading room'],[656,246,'Records'],[444,406,'Upper landing']],
  sites:[stairs('down','Return to Level 1',749,403,GALLERY,'up'),stairs('roof','Climb to the roof',134,409,ROOF,'hatch'),plan(656,421),
   staff('clerk','Otis · archivist',571,352),search('closet','Search the coat closet',164,187,34,5),
   site('false','Open the rattling wardrobe',281,187),site('mirror','Examine the mirror',686,175),
   staff('historian','Dr Vale · missing historian',212,250)],
  walk:[[84,108,250,207],[353,78,174,219],[546,108,250,207],[84,334,712,138],[170,293,78,65],[404,279,72,78],[627,292,77,70],[312,163,58,69],[509,163,59,69]],
  props:[['closet',164,142,52,26],['closet',281,142,52,26],['shelf',113,284,45,20],['shelf',301,284,46,19],
   ['shelf',392,104,50,21],['shelf',484,104,50,21],['desk',443,239,81,32],['shelf',590,134,62,23],['mirror',686,133,45,20],['shelf',754,134,50,21],
   ['desk',724,275,68,32],['shelf',314,368,61,20],['shelf',510,370,59,21],['bench',312,448,54,20],['bench',533,448,54,20]],
 },
 [ROOF]:{
  title:'R   Clock terrace',labels:[[224,292,'West terrace'],[440,162,'Bell tower'],[649,280,'East terrace'],[439,411,'Skywalk']],
  sites:[stairs('hatch','Return to Level 2',158,407,ARCHIVE,'roof'),plan(249,398),staff('keeper','Mira · clock keeper',543,369),
   search('brake','Ask your companion to hold the brake',655,323,-7,-5),site('bell','Reverse the midnight bell',439,192),
   {...stairs('ride','Ride the carriage to Level 1',521,257,GALLERY,'plan'),express:true,letter:'D'}],
  walk:[[116,213,195,243],[569,213,195,243],[274,364,332,92],[340,102,200,205],[277,230,331,60]],
  props:[['bell',438,134,62,36],['armillary',171,249,43,26],['armillary',706,247,42,26],['lamp',306,434,14,14],['lamp',566,434,14,14],['cargo',711,419,42,29],['cargo',663,418,44,30]],
 },
};
export const museumSpecs=zones;
export function museumExtras(gallery,specs=zones){
 const result={};
 for(const [i,[layer,spec]] of Object.entries(specs).entries()){
  const origin={x:gallery.origin.x,y:gallery.origin.y+i*1100};
  const point=({x,y,...other})=>({...other,x:origin.x+x,y:origin.y+y});
  const sites=spec.sites.map(point);
  const floor=layer===gallery.id?gallery:{
   id:gallery.id,theme:gallery.theme,width:880,height:580,origin,name:spec.title,
   bounds:{left:origin.x,top:origin.y,right:origin.x+880,bottom:origin.y+580},
   walk:spec.walk.map(([x,y,w,h])=>({x,y,w,h})),props:spec.props.map(([kind,x,y,w,d])=>({kind,x,y,w,d})),
   arrival:sites[0],exit:sites[0],trap:sites[0],friends:{},clues:[],
  };
  result[layer]={...floor,layer,sites,labels:spec.labels,title:spec.title,annex:layer!==gallery.id};
 }
 return result;
}
