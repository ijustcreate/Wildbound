// Measurements are world pixels from the north-west floor corner to the
// centre of the feet. The first three objects belong to this trade alone.
// All pieces use the regular house inventory so edits survive a reload.
const rooms={
 orchard:{
  goods:[['honeySkep',43,124],['pearTrellis',223,45],['scarfChest',307,187]],
  rug:[183,113,149,108],stock:[['chair',34,181],['plant',341,53],['dresser',130,82]],
  move:{ciderpress:[193,100],graftingKit:[239,121],roundtable:[88,169],fruitbaskets:[299,148]}},
 bakery:{
  goods:[['flourMill',119,68],['bunScales',289,113],['braidRack',363,54]],
  rug:[178,148,139,100],stock:[['redbed',43,83],['dresser',51,144],['chair',94,170],['table',133,179]],
  move:{breadrack:[201,58],doughtable:[210,130],oven:[359,151],peel:[338,186]}},
 herbs:{
  goods:[['copperStill',49,54],['moonDial',118,46],['birchBroom',40,190]],
  rug:[129,118,132,108],stock:[['chair',101,186],['plant',29,93]],
  move:{bottles:[85,103],hangingherbs:[190,48],lavenderRunner:[225,144],mortar:[76,156]}},
 hall:{
  goods:[['reliefMap',157,62],['petitionChest',53,135],['pilotsClock',318,155]],
  rug:[189,156,169,135],stock:[['bluebed',48,86],['chair',85,175],['chair',310,185],['chair',260,119],['plant',35,229],['plant',315,227]],
  move:{counciltable:[248,179],banner:[225,54],bookcase:[297,60],writingdesk:[91,211]}},
 inn:{
  goods:[['fiddleCase',285,66],['caskPyramid',45,218],['gullBoard',459,54]],
  rug:[282,77,233,75],stock:[['redbed',514,84],['dresser',465,97],['bookcase',37,155],['plant',33,323],['chair',412,65],['table',378,76],['chair',89,176],['bottles',61,270],['bunks',126,87]],
  move:{bunks:[50,87],hearth:[213,60],musicStand:[328,65],bar:[62,303]}},
 cooper:{
  goods:[['soakingVat',52,188],['hoopGauge',195,46],['coopAdze',261,179]],
  rug:[148,120,99,120],stock:[['chair',177,178],['plant',283,130]],
  move:{staves:[55,137],opencask:[125,53],shavingbench:[214,136],yellowbed:[269,75]}},
 nets:{
  goods:[['netLoom',250,149],['corkFloats',146,47],['lobsterPot',366,156]],
  rug:[184,113,185,105],stock:[['bluebed',367,80],['chair',296,154],['dresser',314,78],['plant',393,188]],
  move:{nettable:[73,169],ropeshelf:[64,56],twine:[227,58]}},
 forge:{
  goods:[['quenchTub',109,122],['coalCart',254,211],['chainWinch',106,60]],
  rug:[138,185,90,67],stock:[['chair',49,211],['dresser',50,132]],
  move:{forgefire:[185,85],toolrack:[57,183],bellows:[263,137],redbed:[40,79],shackles:[268,56]}},
 boats:{
  goods:[['shipModel',327,58],['keelCompass',158,157],['sailRolls',441,161]],
  rug:[231,119,203,115],stock:[['bluebed',462,81],['chair',347,148],['bookcase',51,61],['dresser',407,61],['table',60,145],['chair',96,155],['plant',39,191]],
  move:{caulkingBox:[370,176],planebench:[294,136]}},
 fish:{
  goods:[['saltPan',52,174],['fishBoard',146,54],['pickleJars',251,153]],
  rug:[165,125,139,103],stock:[['redbed',282,77],['chair',202,85],['dresser',220,48],['table',166,100],['plant',296,174]],
  move:{smoker:[63,100]}},
 chapel:{
  goods:[['nameBook',55,95],['shellFont',201,202],['votiveFan',62,211]],
  rug:[128,160,56,129],stock:[['bluebed',221,79],['pews',196,155],['plant',27,57]],
  move:{pews:[60,155],altar:[129,91],stainedglass:[129,35]}},
 beacon:{
  goods:[['starScope',105,60],['oilCans',49,150],['signalFlags',54,55]],
  rug:[97,104,85,83],stock:[['chair',67,124]],move:{logdesk:[40,98],bluebed:[164,103],beaconlamp:[148,157]}},
 croft:{
  goods:[['spindleWheel',45,103],['fleeceBasket',162,99],['lambSampler',103,39]],
  rug:[104,78,60,68],stock:[['chair',78,68]]},
 marsh:{
  goods:[['reedCreel',39,96],['fieldPress',149,99],['marshMap',90,40]],
  rug:[90,71,51,71],stock:[['chair',111,74]]},
 ferry:{
  goods:[['oarRack',91,40],['tideGlass',42,105],['fareBox',145,108]],
  rug:[91,80,54,76],stock:[['chair',110,79]]}
};
const sizes={chair:[20,20],dresser:[43,22],plant:[19,19],table:[42,25],bookcase:[42,21]};
const extras={redbed:[37,40,17],bluebed:[37,40,17],pews:[76,28,27],bunks:[66,42,17],bottles:[80,17,30]};
export function fitHarborRoom(h){
 const spec=rooms[h.key],base=h.base;
 function anchor(item,x,y){item.x=base.x+x-item.w/2;item.y=base.y+y-item.h;}
 for(const item of h.furniture){
  const pos=spec.move?.[item.brinebellPart];
  if(pos&&item.brinebellHouse)anchor(item,...pos);
 }
 const pad={boats:[-4,8,516,137],fish:[2,8,318,119],forge:[-18,8,348,99],inn:[188,-213,359,236]}[h.key];
 if(pad){
  const [u,v,w,d]=pad,k='flagstones_'+h.key;
  h.furniture.unshift({id:h.id+'-yard',kind:'brinebell_'+k,brinebellPart:k,x:base.x+u,y:h.y+v,w,h:d,artLift:0,solid:false,ground:true});
 }
 const counts={};
 function add(kind,x,y,w,depth,lift,ground=false,custom=false){
  const num=counts[kind]=(counts[kind]||0)+1;
  const item={id:h.id+'-room-'+kind+'-'+num,kind:lift==null?kind:'brinebell_'+kind,
   brinebellPart:lift==null?undefined:kind,brinebellHouse:h.id,w,h:depth,artLift:lift||0,ground,solid:!ground};
  if(custom)item.harborTrade=h.key;
  anchor(item,x,y);h.furniture.push(item);return item;
 }
 for(const [kind,x,y] of spec.goods){
  const wall=/Trellis|Sampler|Map|Flags|Floats|Rack|Board|Dial|Gauge/.test(kind);
  const f=add(kind,x,y,50,wall?5:18,wall?51:38,false,true);
  if(wall){anchor(f,x,25);f.solid=false;f.wallMounted=true;}
 }
 const bedside={orchard:[272,86],bakery:[77,67],herbs:[209,182],hall:[81,63],
  inn:[486,44],cooper:[238,59],nets:[393,82],forge:[68,66],boats:[491,75],
  fish:[250,67],chapel:[191,76],beacon:[136,88],croft:[68,45],marsh:[64,48],ferry:[64,54]};
 const lamp=add('lamp',...bedside[h.key],12,10);
 Object.assign(lamp,{lightHeight:23,lightRadius:200});
 const [x,y,w,d]=spec.rug;
 add('weave_'+h.key,x,y+d/2,w,d,0,true,true);
 for(const [kind,x,y] of spec.stock)add(kind,x,y,...(extras[kind]||sizes[kind]));
}
