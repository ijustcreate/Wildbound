export const HOCKEY_STICKS=Object.freeze(['hockey_stick_pink','hockey_stick_wood','hockey_stick_blue','hockey_stick_gray']);
export const HOCKEY_SKATES=Object.freeze(['hockey_skates_pink','hockey_skates_teal']);
export const HOCKEY_PUCK='hockey_puck',PUCK_SUMMONER='puck_summoner';
export const isHockeyStick=id=>HOCKEY_STICKS.includes(id);
export const isHockeySkates=id=>HOCKEY_SKATES.includes(id);
export const hockeyPuckUse=id=>id===HOCKEY_PUCK||id===PUCK_SUMMONER;
const stick=(name,color,description)=>({name,base:'scythe',slot:'hand1',twoHanded:true,hockeyStick:true,damage:14,reach:54,stack:1,supplyOnly:true,rarity:'rare',color,artColor:color,sellPrice:15,description});
const skates=(name,color)=>({name,base:'boots',slot:'feet',stack:1,supplyOnly:true,hockeySkates:true,rarity:'rare',color,artColor:color,sellPrice:20,description:'Hockey skates with curved steel runners. Skate faster and carve twin tracks on ice; slower movement off ice.'});
export const HOCKEY_ITEMS={
 hockey_stick_pink:stick('Pink hockey stick','#d987ad','A pink composite hockey stick. Catch a puck on the blade as you skate; swing to shoot or steal it from an opponent.'),
 hockey_stick_wood:stick('Wooden hockey stick','#bc9463','A wooden shaft with a wrapped grip and black taped blade. Catch a puck on the blade as you skate; swing to shoot or steal it from an opponent.'),
 hockey_stick_blue:stick('Blue hockey stick','#669fce','A blue composite hockey stick. Catch a puck on the blade as you skate; swing to shoot or steal it from an opponent.'),
 hockey_stick_gray:stick('Gray hockey stick','#949da7','A gray composite hockey stick. Catch a puck on the blade as you skate; swing to shoot or steal it from an opponent.'),
 hockey_skates_pink:skates('Pink hockey skates','#df83ab'),
 hockey_skates_teal:skates('Teal hockey skates','#44b3ad'),
 hockey_puck:{name:'Hockey puck',stack:1,supplyOnly:true,utility:true,rarity:'common',color:'#343c43',sellPrice:2,description:'A black rubber puck. Use on intact ice to put your puck into play.'},
 puck_summoner:{name:'Puck charm',stack:1,supplyOnly:true,utility:true,rarity:'rare',color:'#e7c187',sellPrice:15,description:'A small magical trinket that calls one hockey puck onto intact ice. Using it again returns the same single puck to play.'},
};

