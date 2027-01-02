// Clothing and hand props share the native 50px character grid.
const outfits={
 innkeeper:['#613c46','#a75b43','ledger'],cook:['#476566','#b77c47','bowl'],
 page:['#565278','#ba8052','keys'],runner:['#71623e','#b58048','satchel'],
 merchant:['#365c56','#9c6440','parcel'],outfitter:['#41646a','#ab7946','thread'],
 sheriff:['#354d66','#a87948','badge'],postmaster:['#654158','#ae7947','mail'],
 assayer:['#41594e','#b27945','scale'],gleaner:['#6e583d','#a8753d','bundle'],
 'seed keeper':['#664e61','#b1834c','bundle'],barber:['#385b66','#a56747','comb'],
 banker:['#4d4358','#a47949','ledger'],fiddler:['#5a476b','#af7446','fiddle']
};
export function pioneerOutfit(a){return outfits[a.job]||outfits.runner;}
export function drawPioneerGear(c,a,dir){
 const [cloth,trim,tool]=pioneerOutfit(a);
 const back=Math.abs(dir)>2,side=Math.abs(dir)===2,s=Math.sign(dir)||1;
 const r=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const ink='#39282b',shade='#68402e',leather='#a2683e',gold='#e7b76b',cream='#e7c99a';
 // Coat tails and boots remain attached to the body in each facing.
 if(back){
  r(ink,-7,-22,14,10);r(cloth,-6,-22,12,9);
  r(trim,-1,-18,2,6);r(shade,-6,-26,12,3);
 }else if(!side){
  r(cloth,-6,-27,4,11);r(cloth,3,-27,4,11);
  r(trim,-5,-26,2,7);r(gold,3,-23,2,2);
 }
 if(['cook','merchant','barber','assayer'].includes(a.job)&&!back){
  r(ink,-4,-22,9,12);r(cream,-3,-22,7,10);r(trim,-3,-14,7,2);
 }
 if(tool==='badge'){
  if(!back){r(ink,2,-26,5,6);r(gold,3,-25,3,4);}
  r(shade,5*s-2,-16,5,7);r(leather,5*s-1,-15,3,4);
  return;
 }
 // A side pouch reads from behind and in profile.
 const x=back?-5:side?s*5:-7;
 r(ink,x-3,-18,7,9);r(shade,x-2,-17,5,7);r(leather,x-2,-17,5,3);
 r(gold,x,-14,2,2);
 if(back){
  if(tool==='satchel'||tool==='mail'||tool==='fiddle'){
   r(shade,-5,-27,3,10);r(leather,-4,-26,2,8);
   r(ink,0,-21,9,10);r(leather,1,-20,7,8);r(gold,2,-19,5,2);
  }
  return;
 }
 const u=side?s*7:7;
 if(tool==='ledger'||tool==='parcel'||tool==='mail'){
  r(ink,u-2,-23,8,10);r(tool==='ledger'?cloth:cream,u-1,-22,6,8);
  r(gold,u-1,-21,6,2);r(shade,u+2,-19,2,3);
 }else if(tool==='bundle'||tool==='thread'){
  r(ink,u-2,-23,7,12);r(gold,u-1,-22,5,9);r(shade,u-1,-18,5,2);
 }else if(tool==='bowl'||tool==='scale'){
  r(ink,u-3,-20,9,6);r(leather,u-2,-19,7,4);r(gold,u-2,-20,7,2);
 }else if(tool==='keys'){
  r(gold,u,-17,2,6);r(gold,u,-12,4,2);
 }else if(tool==='comb'){
  r(ink,u-1,-21,5,9);r(gold,u,-20,2,7);
 }else if(tool==='fiddle'){
  r(ink,u-2,-23,8,10);r(leather,u-1,-22,6,8);r(gold,u+1,-26,2,7);
 }
}
