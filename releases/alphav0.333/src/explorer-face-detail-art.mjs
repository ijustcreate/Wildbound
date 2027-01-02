// Keep this small raster helper independent of the game/gear graph.
const mixGearColor=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join('');
// Native half-unit clusters. Never paint through eye or lip anchors; rear
// views naturally conceal markings. These are screen-local near-side views.
export function paintExplorerMarks(stamp,head,d,look,tones,{front,profile,turn}){
 if(d>=3&&d<=5)return;
 const {x,y}=head,mark=(a,b,w,h,color)=>stamp(x+a,y+b,w,h,color);
 const cheeks=front?[-3.5,2.5]:profile?[turn*2.5-.5]:[-turn*(look.referenceCrop?2.25:1.5)-.5];
 const darkSkin=parseInt(tones.base.slice(1,3),16)<150;
 const freckles=mixGearColor(tones.base,darkSkin?'#2f211e':'#6d3825',darkSkin?.62:.62),soft=mixGearColor(tones.base,darkSkin?'#412821':'#8c4a2c',darkSkin?.48:.43);
 if(look.face==='freckles')for(const cx of cheeks){
  const a=Math.round(cx*2)/2;
  // One dominant and two small staggered freckles form a clear cheek cluster.
  mark(a-.5,2,.5,.5,soft);mark(a+.25,1.75,.5,.5,freckles);mark(a+.75,2.5,.5,.5,soft);
 }
 if(look.face==='scar'&&(front||d===1||d===2)){
  // One fixed cheek, not a mirrored second scar. A stepped salmon ridge with
  // a narrow warm highlight reads as healed tissue rather than blood.
  const a=front?3.25:profile?-2.5:2;
  const shade=mixGearColor(tones.base,'#8a4444',.68),light=mixGearColor(tones.base,'#f2bd94',.55);
  mark(a,1,.5,.75,shade);mark(a-.5,1.75,.5,.75,shade);mark(a-1,2.5,.5,.75,shade);
  mark(a+.5,1.25,.25,.5,light);mark(a,2,.25,.5,light);
 }
 if(look.face==='warpaint')for(const cx of cheeks){
  const a=Math.round(cx*2)/2,sign=front?(cx<0?-1:1):profile?-turn:-turn;
  const at=(u,v,w,h,color)=>mark(a+(sign<0?-u-w:u),v,w,h,color);
  // A bold tapered stripe and one offset smaller stroke, with an opaque
  // pigment highlight. Flat colors remain legible across skin tones.
  at(-.5,1.75,1.5,.75,'#34586b');at(.75,1.5,.5,.75,'#34586b');
  at(-.25,2.75,1,.5,'#416e7b');at(.5,2.5,.5,.5,'#416e7b');
  at(-.25,1.75,.75,.25,'#8ab5b3');
 }
 if(look.face==='brinebell_broad'){
  // Keep the unmistakably broad cheek and squared jaw as skin, not beard.
  const shade=mixGearColor(tones.base,'#895744',.30),light=mixGearColor(tones.base,'#f4cba1',.24);
  if(front){mark(-4,2.25,.5,1.25,shade);mark(3.5,2.25,.5,1.25,shade);mark(-2.25,3.75,4.5,.5,shade);mark(-1.5,3.75,2,.5,light);}
  else{const side=-turn;mark(side*3-.5,2,.5,1.5,shade);mark(turn*1.25-1.5,3.75,2.5,.5,shade);mark(turn*1.25-1,3.75,1.5,.5,light);}
 }
}
export function paintExplorerStubble(bar,tones,palette,front,profile,jaw){
 const dim=mixGearColor(tones.base,palette.shade,.32),accent=mixGearColor(tones.base,palette.ink,.43);
 if(front){
  // Sideburn planes and a low U-shaped beard shadow, with sparse irregular
  // one/two-cell whisker clusters. Leave the mouth untouched.
  bar(-3.5,2.5,.75,1.25,dim);bar(2.75,2.5,.75,1.25,dim);
  bar(-2.75,3.5,1.25,.75,dim);bar(1.5,3.5,1.25,.75,dim);
  bar(-1.75,4,3.5,.5,dim);
  for(const [x,y,w]of [[-3,2.75,.5],[2.75,3,.5],[-2.25,3.5,.5],[1.75,3.75,.5],[-.75,4,.5],[.5,4,.5]])bar(x,y,w,.5,accent);
 }else{
  bar(jaw-1.75,2.75,1,1,dim);bar(jaw-.75,3.5,2.5,.75,dim);
  bar(jaw+.75,2.75,.75,.75,dim);
  for(const [x,y]of [[jaw-1.5,3],[jaw-.75,3.75],[jaw+.25,3.75],[jaw+1,3]])bar(x,y,.5,.5,accent);
 }
}
