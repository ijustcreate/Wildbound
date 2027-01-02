export {HOLIDAY_BOX as CHRISTMAS_TOWN_BOUNDS} from './holiday-size.mjs';

const houses=[
 {id:'holly-cottage',title:'Holly Cottage',sign:'HOLLY COTTAGE',x:7700,y:5036,w:120,h:64,wall:'#75625d',roof:'#6c4e5a',accent:'#b76b6b',gable:-22,chimney:37},
 {id:'ribbon-house',title:'Ribbon House',sign:'RIBBON WOODSHOP',x:8080,y:5038,w:130,h:68,wall:'#52716b',roof:'#3d626b',accent:'#6f9a84',gable:10,chimney:-47},
 {id:'winter-lodge',title:'Winter Lodge',sign:'WINTER LODGE',x:7900,y:4862,w:150,h:80,wall:'#685b58',roof:'#4c6375',accent:'#b78a5b',gable:-29,chimney:42},
 {id:'bell-cottage',title:'Bell Cottage',sign:'BELL COTTAGE',x:7705,y:4764,w:116,h:76,wall:'#686b80',roof:'#4c526b',accent:'#a68f7c',gable:15,chimney:-37},
];
const furnishings={
 'holly-cottage':['stockings','fir','armchair','parcels'],
 'ribbon-house':['toy-shelf','train-bench','parcels','drum'],
 'winter-lodge':['fir','stockings','feast','armchair'],
 'bell-cottage':['organ','bells','drum','music'],
};
export const CHRISTMAS_BUILDINGS=Object.freeze(houses.map(house=>{
 const front=house.y+house.h/2;
 const furniture=furnishings[house.id].map((kind,i)=>Object.freeze({
  kind,x:(i%2?1:-1)*(house.w/2-23),y:i<2?16-house.h/2:house.h/2-8,w:i<2?32:26,d:i<2?11:12,
 }));
 return Object.freeze({...house,front,depth:front+2,doorHalf:15,furniture:Object.freeze(furniture),
  door:Object.freeze({x:house.x,y:front+8,id:house.id,title:house.title})});
}));
export function christmasBuildingAt(x,y){
 return CHRISTMAS_BUILDINGS.find(b=>Math.abs(x-b.x)<b.w/2&&y>b.y-b.h/2&&
  (y<b.front||y<=b.front+3&&Math.abs(x-b.x)<b.doorHalf));
}
const doors=Object.fromEntries(CHRISTMAS_BUILDINGS.map(house=>[house.id,house.door]));
const point=(x,y)=>({x,y});
export const CHRISTMAS_CAROL_PATH=Object.freeze([
 point(7900,5140),point(7820,5113),point(7700,5113),doors['holly-cottage'],point(7700,5113),point(7812,5113),
 point(7845,5014),point(7900,4940),doors['winter-lodge'],point(7850,4917),point(7800,4944),point(7789,4855),point(7705,4836),
 doors['bell-cottage'],point(7705,4836),point(7789,4855),point(7800,4944),point(7835,4947),point(7859,5013),point(7905,5058),
 point(8000,5112),point(8080,5112),doors['ribbon-house'],point(8080,5112),point(8000,5112),point(7960,5130),
]);

const makeProps=(kind,entries)=>entries.map(([x,y,size,variant],index)=>Object.freeze({
 id:`christmas:${kind}:${index}`,kind,x,y,size,variant,depth:y,index,
}));
export const CHRISTMAS_YARD_PROPS=Object.freeze([
 ...makeProps('snow_tree',[[7549,4769,108],[7574,4815,96],[7622,4750,105],[7650,4849,76],[7729,4713,108],[7761,4735,84],
  [7804,4779,112],[7860,4584,101],[7952,4628,104],[8046,4667,112],[8102,4741,85],[8206,4744,116],[8241,4784,99],
  [8260,4841,104],[8268,4915,103],[8327,4993,111],[8358,5028,71],[8240,5145,95],[8252,5201,85],[8191,5256,100],
  [8127,5350,82],[8063,5372,98],[8032,5283,96],[7993,5255,66],[7807,5394,100],[7756,5372,84],[7746,5288,102],
  [7690,5241,92],[7604,5272,103],[7557,5222,100],[7564,5153,72],[7495,5148,102],[7454,5066,89],
  [7488,4976,92],[7614,4911,76],[7717,4889,77],[7763,4952,65],[7977,4839,78],[8108,4991,66],[8145,5195,67]]),
 ...makeProps('winter_lantern',[[7877,5221,36],[7919,5157,41],[7755,5093,38],[7673,5076,36],[7830,4981,34],[7927,4919,39],
  [7802,4845,36],[7677,4815,36],[8009,4957,36],[8145,4954,40],[8109,5086,42],[8160,5128,36],[7939,5231,36]]),
 ...makeProps('snowman',[[7829,5192,41,'berry'],[8014,5175,38,'pine'],[8047,5186,24,'oat'],[8156,4887,43,'berry'],[7637,4874,30,'pine']]),
 ...makeProps('town-tree',[[7972,5057,64]]),
 ...makeProps('presents',[[7954,5067,30],[7991,5070,34],[8123,5091,31],[7666,4830,24]]),
 ...makeProps('frozen_log',[[7621,5158,38],[7754,5229,34],[8218,5187,43],[8222,4869,38]]),
 ...makeProps('ice_spire',[[8177,4821,35],[8021,4804,24],[8242,4891,28],[7563,4852,31]]),
 ...makeProps('frost_shrub',[[7638,5040,26],[7700,5174,25],[7810,5169,23],[7937,5272,24],[8153,5100,28],[8096,4927,25],
  [7780,4767,29],[7619,4815,26],[8232,5089,23],[7702,4929,25],[7801,5005,22],[8199,4768,28]]),
 ...makeProps('snow_drift',[[7575,4891,37],[7675,4932,30],[7787,5176,30],[7852,4732,47],[8110,4781,43],
  [8153,4921,38],[8238,5229,44],[8068,5294,33],[7670,5210,42],[7765,4720,38]]),
]);

const collision={snow_tree:[.11,.78],winter_lantern:[.13,.75],snowman:[.24,.70],'town-tree':[.22,.55],presents:[.31,.70],
 frozen_log:[.49,.43],ice_spire:[.37,.48]};
export function christmasTownBlocked(x,y,r=0){
 for(const b of CHRISTMAS_BUILDINGS){
  const dx=Math.abs(x-b.x),dy=y-b.y;
  if(dx>=b.w/2+r||dy<=-b.h/2-r||dy>=b.h/2+2+r)continue;
  if(dx>b.w/2-4-r||dy<-b.h/2+4+r||dy>b.h/2-4-r&&dx>b.doorHalf-r)return true;
  if(b.furniture.some(f=>Math.abs(x-b.x-f.x)<f.w/2+r&&dy>f.y-f.d-r&&dy<f.y+r))return true;
 }
 return CHRISTMAS_YARD_PROPS.some(p=>{
  const footprint=collision[p.kind];
  if(!footprint)return false;
  const [s,d]=footprint,a=p.size*s;
  return ((x-p.x)/(a+r))**2+((y-p.y)/(a*d+r))**2<1;
 });
}
