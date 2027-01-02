export const MYSTERY_MACHINE_KEY='mystery_machine_key';

export const MYSTERY_MACHINE_ITEMS={
  [MYSTERY_MACHINE_KEY]:{
    name:'Mystery Machine Key',stack:1,rarity:'unique',sellPrice:0,supplyOnly:true,
    color:'#8fc6a0',description:'Call the Mystery Machine on open ground. Seats four and travels on land. Use the key again beside the empty van to park it away.',
  },
};

export function drawMysteryMachineKey(c){
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const ink='#243a3d',gold='#c29b58',light='#f1d590',green='#8fb75b',teal='#4d9a9b',orange='#e49650';
  r(4,3,9,11,ink);r(2,5,13,7,ink);r(3,6,11,5,teal);r(5,4,7,9,teal);
  r(5,4,7,3,green);r(3,6,3,4,green);r(5,7,3,3,ink);
  r(10,7,2,4,orange);r(9,8,4,2,orange);r(10,8,2,2,light);
  r(10,13,5,4,ink);r(13,15,5,4,ink);r(16,17,5,4,ink);r(18,19,4,3,ink);
  r(11,13,3,3,gold);r(13,16,4,2,gold);r(16,18,4,2,gold);r(19,19,2,2,gold);
  r(11,13,3,1,light);r(13,15,3,1,light);r(16,17,2,1,light);r(18,19,2,1,light);
}
