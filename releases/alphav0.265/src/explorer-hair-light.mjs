// Half-unit pixels, relative to the skull. Place the bright part of each
// lock separately from its lower shadow. The mask clips both at the rim.
const sweep=[
 '        33322',
 '     3334432',
 '   2344332  3',
 '  34432   332',
 ' 332   2332',
 '32  223321',
 '  232211',
 ' 2211',
];
const part=[
 '    2332 1 23',
 '  23432 11 2332',
 ' 34432 21   3432',
 '3432  21 2   333',
 '32  321  12    23',
 '  3321    122',
 ' 321        11',
 '21',
];
const roll=[
 '  3332',
 ' 344332',
 '342  231',
 '32 33121',
 '2 321111',
 '  2110',
 ' 110',
];
const crest=[
 '    32',
 '   342',
 '  3421',
 '  4321',
 ' 3321',
 ' 32 12',
 '22 32',
 '  21',
];
const flick=[
 '    3',
 '   43',
 '  332',
 '  321',
 ' 32 1',
 '21 1',
 '1',
];
const comb=[
 '   23332',
 '  34432  32',
 ' 3432 2332',
 '332 2321  22',
 '32 221  221',
 ' 211  211',
 ' 1   11',
];
// A part moves around the skull as the head turns. Each cut has its own
// front crown, side sweep and nape, in screen-space light.
const cuts={
 crop:[sweep,-10,-13],bob:[part,-8,-13],long:[part,-10,-13],
 ponytail:[comb,-9,-13],mohawk:[crest,-3,-17],sidepart:[sweep,-9,-13],
 undercut:[sweep,-8,-13],pixie:[flick,-6,-13],waves:[part,-9,-13],
 braids:[part,-8,-13],locs:[part,-8,-13],topknot:[comb,-9,-13],
 twinbraids:[part,-8,-13],sideponytail:[sweep,-11,-13],shag:[flick,-6,-13],
 spikes:[crest,-3,-15],orchard_braid:[comb,-10,-13],pilot_coil:[comb,-7,-13],
 netmaker_plait:[part,-11,-13],marsh_sweep:[sweep,-9,-14],
};
const curls={
 curls:[[-9,-10],[-4,-13],[3,-11],[-12,-13],[-7,-15],[0,-14]],
 afro:[[-12,-5],[-6,-6],[2,-5],[-13,-11],[-6,-12],[2,-11],[-9,-16],[-1,-16]],
 fiddler_curls:[[-10,-9],[-3,-10],[4,-9],[-13,-14],[-6,-15],[1,-14]],
 salt_ringlets:[[-11,-9],[3,-9],[-7,-14],[0,-13]],
};
// The approved crop reference uses four coherent planes, not isolated
// highlight dabs: a small swept ridge, broad body and a shadowed rear
// volume. Apply that volume only to brushed caps in the profile/back
// views. Curly, spiky, and mohawk crowns retain their existing motifs;
// separately rigged locks still own their own shading in the renderer.
const roundedCaps=new Set(['bob','long','ponytail','sidepart','undercut','pixie',
 'waves','braids','locs','topknot','twinbraids','sideponytail','shag',
 'orchard_braid','pilot_coil','netmaker_plait','marsh_sweep']);
const fallingCaps=new Set(['bob','long','waves','locs','shag','netmaker_plait','marsh_sweep']);
function roundedCapTone(style,d,x,y){
 const u=x,profile=d===2||d===6;
 // Darken the far side progressively toward the nape. Pixel-aligned
 // stepped contour follows the round skull instead of a flat vertical band.
 const split=Math.round((profile?3.5:4)-.48*(y+9)+.055*(y+9)*(y+9)*(y< -9?1:0));
 const shadow=u>=split;
 if(fallingCaps.has(style)&&y>=1){
  const curl=style==='waves'||style==='marsh_sweep';
  const pitch=style==='locs'?4:6;
  const bend=curl?1.35*Math.sin((y+u*.17)*.50):.75*Math.sin(y*.28+u*.16);
  const t=u+bend+.07*y,lock=Math.round(t/pitch),edge=t-lock*pitch;
  // Fine grooves belong to the falling ends; don't stripe the cranial cap.
  if(edge<-pitch*.5+.85)return 1;
  if(shadow){
   const secondary=(style==='locs'||Math.abs(lock)%2===1)&&y>=2+Math.abs(lock%3)&&y<17;
   return secondary&&edge>=-1.15&&edge<(y>11?.4:1.05)?2:1;
  }
  if(edge<-.4&&y<8&&u<-2)return 3;
  return edge<1.7?2:1;
 }
 if(shadow)return 1;
 const ridge=-11+Math.round(Math.abs(u+5)*.30);
 if(u>=-12&&u<=1&&y>=ridge&&y<=ridge+1)return 3;
 if(u>=-7&&u<=-1&&y===ridge-1&&(style==='sidepart'||style==='ponytail'||style==='braids'||style==='bob'))return 3;
 const short=style==='pixie'||style==='shag'||style==='undercut';
 const lowerRidge=-8+Math.round((u+10)*.3);
 if(u>=-11&&u<=(short?-8:-6)&&y>=lowerRidge&&y<=lowerRidge+1)return 3;
 return 2;
}

export function hairLighting(style,d){
 const width=40,marks=new Uint8Array(width*56);
 const stamp=(pattern,left,top,flip=false,dim=false)=>{
  for(let j=0;j<pattern.length;j++)for(let i=0;i<pattern[j].length;i++){
   const value=pattern[j][i];
   if(value===' ')continue;
   const x=left+(flip?pattern[j].length-1-i:i),y=top+j;
   marks[(y+24)*width+x+20]=1+(dim?Math.min(2,Number(value)):Number(value));
  }
 };
 const back=d>=3&&d<=5,side=d===2||d===6;
 const shift=[0,-3,-5,-2,0,2,5,3][d];
 if(curls[style]){
  for(const [x,y] of curls[style]){
   const left=x+Math.round(shift*.32);
   stamp(roll,left,y,left>0,left>2||y> -8);
  }
  if(back)for(const x of [-10,-3,4])stamp(roll,x,-4+(x===-3?2:0),x>0,true);
 }else{
  const [pattern,x,y]=cuts[style]||cuts.crop;
  const split=pattern===part;
  if(back&&style!=='mohawk'&&style!=='spikes'){
   stamp(comb,-9+Math.round(shift*.5),-13);
   stamp(flick,1,-12,true,true);
  }else{
   stamp(pattern,x+(split?shift:Math.round(shift*.35)),y);
   if(split&&side)stamp(flick,d===2?0:-10,-12,d===2,d===2);
  }
  if(pattern===flick||style==='spikes'){
   stamp(flick,-10,-11);
   stamp(flick,-2,-12);
   stamp(flick,4,-10,true,true);
  }
  if(style==='topknot')stamp(roll,-4,-21);
  if(style==='mohawk'&&d!==0&&d!==4)stamp(flick,d>4?0:-8,-15,d>4,true);
 }
 const long=['long','locs','bob','shag','waves','salt_ringlets','marsh_sweep','netmaker_plait'].includes(style);
 const curl=style==='waves'||style==='salt_ringlets';
 const pitch=style==='locs'?4:6;
 return (x,y,under)=>{
  const mark=marks[(y+24)*width+x+20];
  if(under)return 1;
  // Preserve high buns, lifted tips and the untouched front-view art.
  if(roundedCaps.has(style)&&d>=2&&d<=6&&y>=-16)return roundedCapTone(style,d,x,y);
  if(mark)return mark-1;
  if(long&&y>=-5){
   // Stagger the crests down the length instead of repeating a horizontal band.
   const bow=curl?1.65*Math.sin((y+x*.17)*.52):.9*Math.sin(y*.28+x*.16);
   const t=x+bow+.09*y,lock=Math.round(t/pitch),edge=t-lock*pitch;
   const gleam=y+Math.sin(lock*2)*2;
   if(edge< -pitch*.5+.85)return 1;
   if(edge<-.3&&gleam>0&&gleam<5&&x<3)return 3;
   if(edge<.55&&gleam<15)return 2;
   if(edge<1.6&&gleam<11&&x<3)return 2;
   return 1;
  }
  if(style==='mohawk')return x<0&&y<-2?2:1;
  const sweepX=x+.48*y;
  if(back&&y> -6&&y<3&&x<5){
   const fold=Math.round(x+.25*y);
   if(fold===-6||fold===1)return 1;
   if(fold< -1&&y<0)return 2;
  }
  return sweepX>1.4||y>1+.22*x?1:2;
 };
}
