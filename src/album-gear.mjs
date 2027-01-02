/** Card costumes stay out of loot, shops, and the world cast. */
export const albumKits={
 // Clothing, silhouette, shadow, cloth, edging, hand piece, painter
 merlin:['Rowan pilgrim habit','robe','#243456','#405991','#b8d7ff','North star crook','crook'],
 morgan_le_fay:['Avalon girdle','gown','#222338','#24514a','#c7d86e','Isle apple','apple'],
 nimue:['Mist veil','veil','#265375','#5e9ba9','#d6fcff','Lake blade','blade'],
 circe:['Aeaean peplos','drape','#853e2f','#cf7134','#ffdb76','Enchanted cup','cup'],
 medea:['Colchian mantle','drape','#542238','#9b3653','#ddad5b','Sleep draught','phial'],
 baba_yaga:['Birchwood patches','patch','#4a3231','#816545','#bbab77','Mortar pestle','pestle'],
 snow_queen:['Sleet mantle','gown','#476293','#92c1e6','#edffff','Winter shard','ice'],
 prospero:['Shipwreck coat','coat','#1c3043','#304e72','#ce9c63','Book of tides','book'],
 puck:['Burr tunic','leaf','#38462c','#658238','#c5de61','Love-in-idleness','flower'],
 titania:['Thyme blossom dress','petal','#62285e','#b44678','#ffd199','Dewdrop bell','bell'],
 oberon:['Blackthorn mantle','leaf','#183835','#2e6348','#d4b670','Firefly lamp','lamp'],
 wizard_of_oz:['Balloonist tails','tails','#15403a','#237257','#eee0a4','Brass cane','cane'],
 glinda:['Quadling train','gown','#761e38','#bd3447','#ffdf92','Sundial sceptre','sun'],
 west_witch:['Winkie wrap','patch','#321f44','#634075','#b79ac8','Thorn broom','broom'],
 sun_wukong:['Cloud mail','mail','#88351d','#db9237','#ffda77','Wishing rod','rod'],
 faust:['Ink velvet coat','coat','#201e30','#403849','#de5040','Sealed pact','scroll'],
 godmother:['Midnight shawl','gown','#4a4179','#8f73b6','#ffe2ad','Pumpkin wand','pumpkin'],
 kit_volt:['High score jacket','jacket','#842a2a','#da4638','#f9e1b0',null,null],
 dot_dash:['Pinball windbreaker','jacket','#104359','#159994','#ff88b9','Tilt stick','stick'],
 medivh:['Raven mantle','robe','#401c2d','#812f40','#d6a55d','Staff of Atiesh','atiesh'],
};
export const albumItems={};
export const albumEquipment={};
for(const [id,[name,cut,dark,color,trim,prop,tool]] of Object.entries(albumKits)){
 const chest='album_'+id,hand1=chest+'_relic';
 const common={stack:1,npcOnly:true,rarity:'unique',color,artColor:color,trimColor:trim,albumKit:id};
 albumItems[chest]={...common,name,slot:'chest',base:'armor',style:cut,description:name+' with hand-sewn edging.'};
 albumEquipment[id]={chest};
 if(prop){
  albumItems[hand1]={...common,name:prop,slot:'hand1',base:'relic',albumTool:tool,description:prop+' from the Chocolate Card Collection.'};
  albumEquipment[id].hand1=hand1;
 }
}
