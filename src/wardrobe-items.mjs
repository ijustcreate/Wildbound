// The four real wardrobe chest-slot items match the removable hanging coats.
// Supply-only prevents these unique room finds from leaking into random loot.
const coat=(name,color,trim,armor,description)=>({
 name,base:'armor',slot:'chest',style:'coat',wardrobeJacket:true,stack:1,
 supplyOnly:true,questReward:true,rarity:armor>=4?'rare':'uncommon',
 armor,color,artColor:color,trimColor:trim,sellPrice:armor*3,description:description+' Armor +'+armor+'.',
});
export const WARDROBE_ITEMS=Object.freeze({
 wardrobe_tan_travel_coat:coat('Tan travel coat','#a37a4d','#d1a36b',2,'A weathered tan coat with a notched collar and deep travel pockets.'),
 wardrobe_charcoal_coat:coat('Charcoal winter coat','#5b5e65','#949599',3,'A dark double-breasted winter jacket with close cuffs and a sturdy woven lining.'),
 wardrobe_fur_coat:coat('Cream fur coat','#bc9f77','#e5d5b3',4,'A plush cream fur coat, with a thick collar and fur-trimmed cuffs.'),
 wardrobe_green_wool_coat:coat('Green wool coat','#65745b','#a4a480',3,'A moss-green wool coat fastened with little wooden toggles.'),
 mothball:{name:'Mothball',stack:20,material:true,supplyOnly:true,rarity:'common',sellPrice:1,color:'#e2e3ce',
 description:'A little round mothball found beside the old wardrobe. A traditional way to protect stored clothing from moths.'},
});
export const WARDROBE_COAT_TYPES=Object.freeze(Object.keys(WARDROBE_ITEMS).filter(id=>WARDROBE_ITEMS[id].wardrobeJacket));
const ramps={
 wardrobe_tan_travel_coat:{ink:'#372c29',dark:'#6e4f35',body:'#a37a4d',light:'#c29a62',trim:'#d1a36b',lining:'#674b36',fur:false,long:false},
 wardrobe_charcoal_coat:{ink:'#292831',dark:'#3e414c',body:'#5b5e65',light:'#858793',trim:'#acaeac',lining:'#363741',fur:false,long:false},
 wardrobe_fur_coat:{ink:'#4b392f',dark:'#8d7354',body:'#bc9f77',light:'#d8c199',trim:'#f0dfbb',lining:'#836b52',fur:true,long:true},
 wardrobe_green_wool_coat:{ink:'#27352c',dark:'#45543e',body:'#65745b',light:'#879778',trim:'#b5ae87',lining:'#394738',fur:false,long:false},
};
export const wardrobeCoatColors=id=>ramps[id]||null;

// Native 48px inventory work: subtle stepped cloth silhouette, shadow panel,
// seam and the identifying garment fastener, not an enlarged 24px placeholder.
export function paintWardrobeItem(c,id,size=48){
 if(!Object.hasOwn(WARDROBE_ITEMS,id))return false;
 const s=size/48;
 const r=(x,y,w,h,color)=>{
  const xx=Math.round(x*s),yy=Math.round(y*s),ww=Math.round((x+w)*s)-xx,hh=Math.round((y+h)*s)-yy;
  if(ww>0&&hh>0){c.fillStyle=color;c.fillRect(xx,yy,ww,hh);}
 };
 function poly(points,color){
  const ys=points.map(p=>p[1]),top=Math.min(...ys),bottom=Math.max(...ys);
  for(let y=top;y<bottom;y++){
   const hits=[];
   for(let k=0;k<points.length;k++){const a=points[k],b=points[(k+1)%points.length];
    if((a[1]>y+.5)!==(b[1]>y+.5))hits.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
   hits.sort((a,b)=>a-b);
   for(let k=0;k<hits.length;k+=2){const left=Math.ceil(hits[k]),right=Math.floor(hits[k+1]);r(left,y,right-left+1,1,color);}
  }
 }
 if(id==='mothball'){
  const body=[[19,9],[29,9],[35,13],[39,19],[39,29],[34,37],[27,40],[20,40],[12,35],[9,28],[9,20],[13,13]];
  poly(body,'#766f61');
  poly([[20,11],[28,11],[33,14],[37,20],[37,28],[32,35],[25,38],[20,38],[14,33],[11,27],[11,20],[15,15]],'#d1d2bd');
  poly([[18,13],[26,12],[31,15],[31,22],[26,28],[18,29],[14,25],[14,20]],'#e8ead6');
  poly([[31,17],[36,21],[36,29],[32,34],[25,37],[23,34],[30,28]],'#a7aa97');
  r(17,16,6,3,'#faf8e6');r(15,20,4,3,'#f4f2df');r(24,33,5,2,'#b7baa6');return true;
 }
 const a=ramps[id],hem=a.long?43:40;
 poly([[17,4],[21,6],[27,6],[31,4],[35,7],[39,10],[42,18],[41,30],[35,32],[35,hem-1],[31,hem],[17,hem],[13,hem-1],[13,32],[7,31],[6,18],[9,10],[13,7]],a.ink);
 poly([[17,6],[21,8],[27,8],[31,6],[35,9],[37,13],[40,19],[39,29],[34,30],[33,hem-2],[15,hem-2],[15,30],[8,29],[8,19],[11,12],[14,9]],a.body);
 // lit left sleeve and the connected torso light plane
 poly([[14,9],[17,8],[18,13],[16,22],[16,hem-3],[18,hem-3],[18,18],[15,11],[12,14],[11,27],[9,27],[9,18]],a.light);
 // shadow right sleeve and side panel
 poly([[31,9],[35,10],[37,14],[39,21],[38,28],[34,29],[33,hem-3],[29,hem-3],[31,23],[31,13]],a.dark);
 // underarm seams shape the coat rather than floating shoulder armor
 r(13,17,1,13,a.dark);r(34,17,1,13,a.ink);
 poly([[18,7],[24,11],[30,7],[29,14],[24,18],[19,14]],a.lining);
 poly([[17,6],[21,8],[24,13],[20,19],[16,15],[17,11]],a.trim);
 poly([[31,6],[27,8],[24,13],[28,18],[32,15],[31,11]],a.fur?a.trim:a.light);
 r(23,17,2,hem-19,a.dark);r(23,hem-6,1,5,a.ink);
 if(a.fur){
  // Fur is a broad irregular collar/cuff/hem plane, with sparse highlight tips.
  for(const [x,y,w,h] of [[15,6,3,4],[13,9,5,3],[16,11,5,4],[20,13,2,4],[30,8,3,4],[28,11,5,4],[8,27,5,3],[35,27,5,3],[15,hem-4,18,2],[16,hem-2,5,1],[27,hem-2,5,1]])r(x,y,w,h,a.trim);
  for(const [x,y,w] of [[14,10,2],[18,12,2],[29,10,2],[8,28,2],[35,27,2],[16,hem-4,4],[28,hem-4,3]])r(x,y,w,1,'#f8edcd');
 }else if(id==='wardrobe_charcoal_coat'){
  for(const [x,y] of [[20,20],[28,20],[20,25],[28,25],[20,30],[28,30]]){r(x,y,2,2,a.dark);r(x,y,1,1,a.trim);}
  r(18,34,5,2,a.light);r(27,34,5,2,a.dark);
 }else if(id==='wardrobe_green_wool_coat'){
  for(const y of [20,25,31]){r(21,y,7,2,a.dark);r(22,y,5,1,a.trim);r(26,y,2,2,a.trim);}
  r(17,33,4,1,a.light);r(27,33,4,1,a.light);
 }else{
  r(16,28,6,5,a.dark);r(17,28,5,1,a.trim);r(27,28,5,5,a.dark);r(27,28,5,1,a.light);
  r(23,20,2,2,a.trim);r(23,25,2,2,a.trim);r(23,32,2,2,a.trim);
  r(8,27,5,2,a.dark);r(35,27,5,2,a.dark);
 }
 r(16,hem-2,7,1,a.light);r(26,hem-2,6,1,a.dark);
 return true;
}
