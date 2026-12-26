// Visual outfits are independent from the existing Moonbound stat bonus.
export const outfits = [
 {head:'reedwatch_klothow_hood', chest:'reedwatch_klothow_robe', gloves:'spire_gloves', pants:'spire_skirt', feet:'spire_boots'},
 {head:'reedwatch_lakesis_hood', chest:'reedwatch_lakesis_robe', gloves:'canopy_gloves', pants:'canopy_leggings', feet:'canopy_boots'},
 {head:'moon_helm', chest:'moonsteel_plate', gloves:'moonsteel_gauntlets', pants:'moonsteel_greaves', feet:'moon_steps'},
];
export const outfitNames=['Klothow’s Spire','Lakesis’s Canopy','Moonsteel'];
export const pieces=Object.fromEntries(outfits.flatMap((set,index)=>
 Object.entries(set).map(([slot,id])=>[id,{index,slot}])));
export const moonsteelItems=Object.fromEntries([
 ['chest','Moonsteel breastplate','armor',5],
 ['gloves','Moonsteel gauntlets','gloves',2],
 ['pants','Moonsteel greaves','pants',3],
].map(([slot,name,base,armor])=>[outfits[2][slot],{
 name,base,slot,armor,rarity:'unique',stack:1,style:'moon',color:'#c58bfa',artColor:'#607eb0',
 description:'Fluted Moonsteel with gold edging and a garnet clasp.'
}]));
