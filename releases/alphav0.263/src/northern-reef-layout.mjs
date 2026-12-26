export const NORTHERN_REEF_ORIGIN={x:6020,y:-4970};
const origin=NORTHERN_REEF_ORIGIN;

// Each group is an authored outcrop. Empty water between the groups makes the
// depth changes and the train's route readable at the normal play scale.
const outcrops=[
 [198,241,[['shelf',-34,-13,1.15],['boulder',39,4,.86],['kelp',-43,10,1.1],['kelp',23,-21,.82],['seagrass',63,14,.98]]],
 [480,334,[['shelf',-27,-8,1.22],['shelf',49,-23,.76],['kelp',-43,-12,1.1],['kelp',31,8,.87],['fan',63,0,.75],['seagrass',-75,22,.87]]],
 [681,304,[['shelf',-4,2,1.12],['boulder',36,17,.88],['kelp',9,-11,1.22],['kelp',-45,2,.85]]],
 [811,398,[['shelf',-39,-17,1.33],['shelf',51,-28,1.14],['kelp',-24,-11,1.22],['kelp',-75,14,.96],['boulder',49,10,.85],['anemone',40,9,.7],['seagrass',73,30,.91]]],
 [968,352,[['shelf',-45,7,1.38],['boulder',13,-8,1.1],['kelp',52,-15,1.35],['kelp',87,-21,1.1],['fan',-35,6,.75],['anemone',27,10,.92]]],
 [1033,454,[['shelf',-37,-1,.95],['boulder',15,-2,.72],['seagrass',-25,15,.94],['seagrass',34,11,.69]]],
 [885,526,[['shelf',-45,11,1.22],['boulder',32,3,.88],['kelp',-43,1,1.5],['kelp',19,-14,1.08],['fan',45,18,.76],['seagrass',-5,19,.95]]],
 [1114,529,[['shelf',-28,-7,1.06],['shelf',50,-19,.91],['anemone',22,5,.9],['boulder',63,17,.72],['seagrass',-37,11,.82]]],
 [1212,467,[['shelf',-29,-18,1.1],['boulder',36,-9,.74],['kelp',1,-17,1.18],['fan',42,2,.98],['anemone',29,12,.72],['seagrass',-46,15,.88]]],
 [1400,501,[['shelf',-23,-12,1.41],['shelf',54,-8,1.04],['kelp',-49,-9,1.5],['kelp',12,-8,1.18],['kelp',72,-27,.95],['boulder',-63,19,.8],['anemone',17,7,1.05],['fan',58,20,.85],['seagrass',-90,24,.95]]],
 [1560,479,[['shelf',41,-40,1.28],['kelp',21,-27,1.1],['fan',60,-10,.78],['boulder',-37,-3,.8],['seagrass',-49,20,.95]]],
 [1778,497,[['shelf',-50,-24,1.42],['shelf',88,-16,1.13],['kelp',-26,-36,1.22],['kelp',28,-7,1.3],['kelp',95,-5,1.15],['fan',-18,12,.82],['anemone',31,16,.87]]],
 [1877,533,[['shelf',33,-25,.98],['boulder',-15,0,.88],['kelp',-7,-35,.95],['seagrass',4,11,1.05]]],
 [650,733,[['shelf',-56,-9,1.24],['boulder',38,10,.9],['kelp',-30,4,1.33],['kelp',11,12,.98],['fan',35,19,.78],['seagrass',-89,29,.94]]],
 [806,733,[['shelf',-22,9,1.03],['kelp',16,10,1.03],['seagrass',51,19,.85],['anemone',-28,14,.67]]],
 [628,839,[['shelf',-52,8,1.34],['shelf',19,-16,1.46],['boulder',97,13,1.08],['kelp',-37,3,1.63],['kelp',19,-16,1.36],['anemone',40,3,1.06],['fan',77,20,.94],['seagrass',14,26,1.19]]],
 [825,910,[['shelf',-46,-24,1.24],['shelf',38,4,1.42],['boulder',-32,8,.88],['kelp',9,21,1.62],['anemone',59,11,1.06],['seagrass',-13,27,1.07]]],
 [1037,834,[['shelf',-44,20,1.28],['boulder',48,4,1.1],['kelp',-33,4,1.15],['kelp',68,1,1.13],['fan',13,16,.8],['anemone',13,26,.75],['seagrass',17,38,.87]]],
 [1242,877,[['shelf',-31,-17,1.37],['shelf',59,-7,1.03],['kelp',-71,6,1.38],['kelp',24,14,1.27],['anemone',56,9,.95],['boulder',-25,22,.82],['seagrass',9,30,1.13]]],
 [1445,847,[['shelf',-46,5,.94],['boulder',4,6,.76],['kelp',37,2,1],['kelp',-18,-9,.81],['fan',10,24,.9]]],
 [1604,911,[['shelf',-4,-19,1.35],['shelf',77,-46,.97],['kelp',-55,-7,1.14],['kelp',46,-6,1.24],['kelp',95,-43,1.05],['anemone',-33,21,.95],['fan',-3,16,.91],['seagrass',67,22,1.16]]],
 [1841,857,[['shelf',-35,-19,1.23],['kelp',-59,11,1.27],['kelp',-6,11,1.18],['fan',20,10,1.08],['seagrass',64,11,.88]]],
];
export const NORTHERN_REEF_SCENERY=outcrops.flatMap(([x,y,assets],group)=>assets.map(([kind,dx,dy,scale],variant)=>({
 kind,x:origin.x+x+dx,y:origin.y+y+dy,scale,variant:variant+group,seed:group*17+variant,
}))).sort((a,b)=>a.y-b.y);

