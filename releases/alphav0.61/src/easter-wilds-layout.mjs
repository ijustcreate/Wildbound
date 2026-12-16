export const EASTER_NPC_ANCHORS=Object.freeze({
 'easter-orchard-keeper':{x:7749,y:5068},
 'easter-chocolatier':{x:8043,y:5074},
 'easter-butterfly-ranger':{x:7900,y:4900},
});

export const EASTER_INTERACTIVE_PROPS=Object.freeze([
 {id:'easter-orchard-basket',x:7727,y:5081},
 {id:'easter-chocolate-churn',x:8060,y:5079},
 {id:'easter-butterfly-bell',x:7971,y:4885},
]);
export const EASTER_CROSSINGS=Object.freeze([7898,8131]);
export const EASTER_CREATIVE_TREES=Object.freeze([
 [7558,4820,'blossom-apple',.96],[7614,4770,'golden-pear',.94],[7693,4752,'willow-lilac',1.17],
 [7783,4735,'golden-pear',1.08],[7884,4742,'blossom-apple',.96],[8036,4734,'willow-lilac',1.1],
 [8147,4762,'golden-pear',1],[8231,4808,'willow-lilac',1.1],[7560,4903,'willow-lilac',1.03],
 [7580,5050,'golden-pear',.92],[7555,5172,'willow-lilac',1.18],[7637,5228,'blossom-apple',1.07],
 [7708,5258,'willow-lilac',1.04],[7801,5246,'golden-pear',.94],[8016,5260,'blossom-apple',1.12],
 [8166,5251,'willow-lilac',.92],[8252,5187,'blossom-apple',1.04],[8232,5092,'golden-pear',.91],
 [8258,4978,'willow-lilac',1.01],[8218,4884,'blossom-apple',.92],[7762,4859,'golden-pear',1.01],
 [8010,4851,'blossom-apple',.99],[8149,4921,'golden-pear',.91],[7820,5004,'blossom-apple',1.03],
]);
const sceneProps=[
 ['orchard-cottage',7700,5036,1],['cocoa-workshop',8080,5038,1],['butterfly-glasshouse',7900,4862,1],
 ['painted-wood-arch',7900,5260,1],['flower-market-stall',7984,5173,1],
 ['well-spring',7717,5167,.9],['moss-fence',7762,4755,1.1],['moss-fence',8149,5216,1.15],
 ['rosette-windmill',8190,4786,1],
 ...EASTER_INTERACTIVE_PROPS.map(({id,x,y})=>[id,x,y,1]),
];
const detailProps=[
 ['egg-basket',7798,5156,1.03],['egg-basket',7916,5224,1.1],['egg-hamper',7947,5183,1],
 ['egg-hamper',7726,5107,.75],['painted-eggs',7918,5181,.83],['painted-eggs',7967,5209,.9],
 ['apple-crate',7731,5065,.85],['apple-crate',7671,5069,1],['pear-crate',7683,5079,1],
 ['carrot-bin',7981,5181,.96],['jam-tray',8047,5058,.94],['clay-jugs',8109,5072,.89],
 ['painted-pot',7935,4890,1.05],['painted-pot',8053,5176,.8],['tulip-bed',7926,5231,1.2],
 ['tulip-bed',7828,5152,1.03],['tulip-bed',7830,4905,.96],['daffodil-bed',7857,5211,1.15],
 ['daffodil-bed',7958,4887,.89],['daffodil-bed',8055,4968,1.13],
 ['seedling-planter',7863,4893,.98],['seedling-planter',7951,4888,.95],
 ['spring-lantern',7878,5233,.9],['spring-lantern',7924,5233,.9],['spring-lantern',7904,4964,.84],
 ['spring-lantern',8003,5186,.8],['ribbon-waypost',7884,5203,1.02],['ribbon-waypost',7905,5050,.96],
 ['pinwheel',7977,5198,1.09],['pinwheel',7838,5012,.98],['pinwheel',8186,4833,1.07],
];

export const EASTER_PATHS=Object.freeze([
 [[7900,5312],[7900,5260],[7893,5207],[7892,5153],[7900,5107],[7901,5034],[7888,4990],[7898,4934],[7907,4887]],
 [[7900,5107],[7828,5101],[7762,5080],[7700,5070],[7639,5105],[7591,5131]],
 [[7892,5153],[7977,5191],[8046,5156],[8082,5095],[8112,5034],[8131,4938],[8187,4868],[8190,4818]],
 [[7907,4887],[7847,4853],[7784,4852],[7708,4833],[7662,4807]],
 [[8046,5156],[8112,5189],[8191,5213]],
]);

export function easterCreekY(x){
 const t=x-7500;
 return 4929+Math.sin(t*.011)*18+Math.sin(t*.032)*5;
}

export function easterCreekHalfWidth(x){
 return 13+Math.sin(x*.043)*3.1+Math.sin(x*.017)*2.2;
}

export function easterCreekDistance(x,y){
 return Math.abs(y-easterCreekY(x))-easterCreekHalfWidth(x);
}

export function easterWaterBlocked(x,y,radius=0){
 if(easterCreekDistance(x,y)>radius*.8)return false;
 return !EASTER_CROSSINGS.some(center=>Math.abs(x-center)<=27-radius);
}

export const EASTER_MAIN_PROPS=Object.freeze([
 ...EASTER_CREATIVE_TREES,...sceneProps.map(([kind,x,y,scale])=>[x,y,kind,scale]),
 ...EASTER_CROSSINGS.map(x=>[x,easterCreekY(x)+19,'spring-creek-bridge',1]),
].map(([x,y,kind,scale],i)=>({x,y,kind,scale,variant:i%5})));
export const EASTER_DETAIL_PROPS=Object.freeze(detailProps.map(([kind,x,y,scale],i)=>({x,y,kind,scale,variant:i%4})));
