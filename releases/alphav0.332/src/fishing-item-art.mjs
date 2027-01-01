import {pixelPolygon} from './pixel-shapes.mjs';

export function paintFishingItem(c,type){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const shape=(color,pts)=>pixelPolygon(c,pts.map(([x,y])=>({x,y})),color);
 const ink='#292a30';
 if(type==='castaway_boot'){
  shape(ink,[[15,5],[32,5],[35,9],[32,24],[35,29],[42,33],[43,39],[38,43],[10,43],[6,39],[8,32],[15,25]]);
  shape('#805a39',[[17,9],[30,8],[30,22],[27,27],[34,31],[39,34],[39,38],[12,39],[10,35],[18,25]]);
  shape('#b68b55',[[18,10],[24,10],[22,25],[17,31],[12,34],[17,23]]);
  shape('#493e32',[[13,6],[31,5],[34,9],[30,13],[15,13]]);
  r(16,7,14,2,'#d1a466');r(17,14,14,2,'#553e2c');
  r(22,15,6,7,'#342e28');r(23,16,4,5,'#c5a366');r(24,17,2,3,'#65513a');
  r(9,38,32,3,'#514538');r(12,38,25,1,'#ab8d5c');
  r(32,32,4,2,'#d1a56b');r(17,29,3,1,'#d5b37b');
  return;
 }
 if(Object.hasOwn(SPECIES,type)){paintSpecies(c,type);return;}
 const [base,shade,light,shine]={
  silverfin:['#94aba6','#536f72','#c0d5ca','#edf0d5'],
  amber_perch:['#c18b3f','#80562d','#e4b765','#f4d998'],
  blue_darter:['#388eae','#345a81','#73c7d0','#c3eff0']
 }[type]||[];
 if(!base)return;
 shape(ink,[[4,12],[15,17],[23,11],[32,10],[40,14],[45,20],[40,26],[29,31],[18,28],[13,25],[4,31],[7,22]]);
 shape(shade,[[6,15],[15,19],[24,13],[33,13],[41,18],[42,22],[32,27],[20,26],[14,23],[6,28],[9,21]]);
 shape(base,[[15,20],[24,14],[34,14],[41,19],[36,24],[24,26],[17,23]]);
 shape(light,[[17,19],[25,15],[34,15],[39,18],[29,18],[21,21]]);
 shape(shine,[[20,18],[26,15],[31,15],[25,17]]);
 shape(shade,[[21,13],[24,7],[32,8],[36,12]]);
 r(24,9,7,2,light);r(36,17,4,4,ink);r(37,17,2,2,shine);
 if(type==='amber_perch')for(const x of [22,27,32])r(x,19,2,5,shade);
 else {r(19,21,15,2,light);r(23,23,8,1,shine);}
 shape(shade,[[23,26],[30,25],[26,30],[21,30]]);
}

// Each entry is a unique 48px species drawing plan: body profile, tail shape,
// dorsal signature, marks and individually authored water-colored ramp.
// The original three fish and forgotten boot above remain byte-for-byte art.
const SPECIES=Object.freeze({
 reed_pike:['pike','fork','backfin','spots','#6e8850','#3b5e45','#beda87','#eddfad'],
 moss_carp:['carp','round','long','scales','#768c4c','#425939','#bbbf7a','#e6dfa1'],
 copper_bream:['bream','fan','spines','scales','#be734d','#764b42','#e5ac73','#f6d6a4'],
 brook_trout:['trout','fork','small','speckles','#b69674','#5c7471','#e6b591','#f9e1be'],
 moon_tench:['tench','round','small','moons','#677c9f','#3d486f','#a8bed0','#e9e7cf'],
 lantern_catfish:['catfish','fan','small','barbels','#686778','#3e4656','#a7aaa1','#f4d58e'],
 stone_loach:['loach','round','backfin','bars','#8b8274','#58534c','#c4b39b','#e6d4af'],
 sand_flounder:['flat','fan','ribbon','speckles','#b7a181','#7d685b','#e2cda7','#f7edcf'],
 tide_mullet:['mullet','fork','double','stripe','#90aaa1','#486779','#cad7af','#f0edd1'],
 kelp_wrasse:['wrasse','round','long','wave','#39866c','#275b59','#80c093','#e2d7a1'],
 coral_goby:['goby','fan','double','patches','#ce8063','#824c50','#f4bd8b','#f6e7b4'],
 rose_snapper:['snapper','fork','spines','stripe','#ce6e70','#884b60','#f0b395','#f7e6d1'],
 glass_anchovy:['anchovy','fork','small','glass','#82bac7','#48788e','#cbe9df','#f6fbe0'],
 pearl_herring:['herring','fork','small','pearls','#8290c0','#464f82','#d1d2e7','#fff4d7'],
 striped_bass:['bass','fork','double','stripes','#7390a1','#40586b','#b9d0c5','#edeacb'],
 reef_triggerfish:['trigger','fan','trigger','mask','#4e8ca1','#3c466e','#e8c15f','#f1ddbc'],
 sun_mackerel:['mackerel','fork','double','zigzag','#b5bd73','#426e81','#e5cd69','#f3eed1'],
 indigo_tuna:['tuna','fork','tuna','finlets','#426999','#31436d','#8fa8c8','#e0e9d1'],
 emerald_mahi:['mahi','fork','ribbon','spots','#259c7f','#326e77','#b2d47d','#f8dc91'],
 sailfish:['bill','fork','sail','glass','#5479a1','#324969','#a6bfd1','#e6ebd8'],
 lantern_angler:['angler','round','lure','spots','#777158','#483b42','#ac9770','#ffe8a6'],
 midnight_eel:['eel','eel','ribbon','stripe','#5c547d','#35334c','#9a8ab0','#e0c9df'],
 opal_puffer:['puffer','fan','small','spikes','#b5a6bc','#75647e','#d9d0b4','#f8f3d9'],
 ruby_lionfish:['lion','fan','lion','stripes','#c56d55','#8b4145','#eec7a0','#fff0cf'],
 ghost_ray:['ray','ray','none','moons','#8296a8','#4e657e','#bfcdd3','#eff7e8'],
 star_salmon:['salmon','fork','small','stars','#b98499','#655d83','#dda3b4','#f5dcbf'],
 crown_marlin:['marlin','fork','crest','finlets','#5578a6','#2d4767','#ccb26d','#f8e4a1'],
});
export const FISH_ART_IDS=Object.freeze(['silverfin','amber_perch','blue_darter',...Object.keys(SPECIES)]);

// Individual profiles are expressed as ordered polygons in integer texels;
// very different body silhouettes read at the 24px ground-loot size too.
const bodies={
 pike:[[12,22],[19,17],[29,17],[35,20],[44,20],[46,23],[45,26],[36,27],[28,29],[18,28],[12,25]],
 carp:[[12,23],[17,16],[24,11],[34,12],[42,18],[44,23],[41,28],[34,34],[24,35],[17,30],[12,26]],
 bream:[[12,23],[17,16],[25,9],[34,10],[42,18],[44,24],[40,30],[33,36],[25,36],[17,31],[12,26]],
 trout:[[12,23],[18,18],[27,14],[36,16],[42,20],[44,24],[40,28],[33,31],[25,31],[17,28],[12,26]],
 tench:[[12,23],[17,17],[25,13],[35,14],[43,20],[44,25],[39,31],[30,33],[21,31],[15,28],[12,26]],
 catfish:[[12,23],[21,18],[30,15],[38,16],[45,20],[46,26],[42,31],[33,32],[22,30],[12,26]],
 loach:[[12,23],[18,20],[28,18],[38,18],[43,21],[45,25],[41,28],[31,30],[21,29],[12,26]],
 flat:[[12,24],[18,18],[26,15],[36,16],[44,21],[45,25],[39,29],[32,33],[22,32],[16,28],[12,26]],
 mullet:[[12,23],[18,18],[27,13],[36,16],[43,20],[44,25],[38,29],[29,30],[19,28],[12,26]],
 wrasse:[[12,24],[17,17],[28,13],[37,15],[44,23],[43,27],[37,32],[27,33],[17,28],[12,27]],
 goby:[[13,23],[18,19],[26,16],[37,15],[44,20],[44,26],[39,31],[30,31],[19,28],[13,26]],
 snapper:[[12,23],[18,15],[25,12],[35,15],[43,21],[45,25],[39,30],[31,32],[21,31],[12,26]],
 anchovy:[[12,23],[20,20],[29,18],[40,19],[45,23],[44,26],[34,28],[24,28],[12,26]],
 herring:[[12,23],[18,20],[27,15],[37,18],[44,23],[42,27],[33,30],[24,30],[12,26]],
 bass:[[12,23],[19,16],[28,13],[36,15],[44,20],[46,24],[42,27],[35,31],[25,32],[17,29],[12,26]],
 trigger:[[12,23],[22,12],[32,9],[41,16],[45,22],[42,28],[32,37],[22,34],[12,26]],
 mackerel:[[12,23],[20,17],[30,14],[39,17],[45,22],[44,26],[36,30],[27,31],[18,28],[12,26]],
 tuna:[[11,23],[17,17],[25,12],[35,14],[43,20],[46,24],[43,28],[35,33],[26,34],[17,28],[11,26]],
 mahi:[[12,22],[18,17],[30,12],[37,9],[42,15],[44,24],[39,29],[31,32],[20,29],[12,25]],
 bill:[[11,23],[20,18],[30,17],[36,19],[46,22],[46,24],[38,25],[30,30],[20,29],[11,26]],
 angler:[[12,23],[19,16],[28,12],[39,14],[44,20],[46,27],[40,34],[30,36],[19,30],[12,26]],
 puffer:[[12,23],[17,14],[27,9],[36,11],[43,18],[45,26],[41,34],[32,39],[23,38],[16,32],[12,27]],
 lion:[[12,23],[19,16],[28,14],[39,18],[44,24],[43,28],[35,32],[24,33],[17,29],[12,26]],
 salmon:[[12,23],[18,18],[27,13],[34,14],[42,19],[44,25],[40,29],[32,33],[24,31],[16,28],[12,26]],
 marlin:[[10,23],[19,17],[27,14],[35,18],[38,20],[46,21],[46,23],[37,25],[33,29],[24,31],[16,28],[10,26]],
};
function paintSpecies(c,type){
 const [body,tail,dorsal,marks,base,shadow,light,shine]=SPECIES[type];
 const ink='#2c3039';
 const p=(color,pts)=>pixelPolygon(c,pts.map(([x,y])=>({x,y})),color);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const eye=(x,y)=>{r(x,y,4,4,ink);r(x+1,y,2,2,shine);};
 if(body==='eel'){
  p(ink,[[3,28],[8,35],[17,37],[24,31],[27,21],[31,15],[38,13],[45,16],[46,21],[42,25],[36,25],[32,29],[27,38],[20,42],[10,41],[4,36],[1,30]]);
  p(shadow,[[4,30],[10,36],[17,39],[24,34],[29,23],[30,19],[37,15],[44,17],[44,21],[40,23],[35,23],[29,29],[25,37],[19,40],[11,39]]);
  p(base,[[6,30],[11,35],[18,36],[24,31],[29,20],[35,16],[42,17],[44,19],[40,21],[34,21],[29,26],[24,34],[18,38],[11,37]]);
  p(light,[[10,35],[17,36],[22,32],[28,21],[35,16],[41,17],[35,18],[30,23],[23,35],[18,37]]);
  eye(39,17);r(42,22,3,1,ink);r(12,37,5,1,light);return;
 }
 if(body==='ray'){
  p(ink,[[1,40],[8,35],[15,31],[10,27],[4,25],[7,17],[19,10],[27,7],[35,10],[44,16],[47,25],[38,30],[28,37],[20,34],[11,38],[3,42]]);
  p(shadow,[[3,39],[11,35],[18,31],[12,24],[8,23],[10,18],[20,12],[27,9],[34,12],[43,18],[45,24],[36,28],[28,34],[20,32],[11,36]]);
  p(base,[[9,22],[13,18],[21,13],[27,10],[35,14],[42,20],[43,24],[34,26],[27,31],[20,29],[14,24]]);
  p(light,[[13,19],[22,13],[27,11],[34,15],[38,20],[29,16],[25,19],[19,19]]);
  r(24,17,3,3,shadow);r(34,19,3,3,ink);r(25,17,1,1,shine);r(35,19,1,1,shine);
  for(const [x,y] of [[16,21],[20,25],[29,23],[34,25]]){r(x,y,3,2,light);r(x+1,y,1,1,shine);}return;
 }
 const outline=bodies[body],left=outline[0][0],minY=Math.min(...outline.map(q=>q[1])),maxY=Math.max(...outline.map(q=>q[1]));
 const tailEnd=body==='tuna'||body==='bill'||body==='marlin'?2:3;
 // Tail is behind the face; individually shaped fins break up the outline.
 const tails={
  fork:[[tailEnd,14],[left+3,23],[tailEnd,34],[tailEnd+2,25],[tailEnd+2,22]],
  round:[[3,16],[8,16],[left+3,22],[left+3,27],[8,33],[3,33],[2,29],[2,20]],
  fan:[[3,12],[left+4,22],[left+4,27],[3,37],[2,31],[5,24],[2,18]]
 };
 const t=tails[tail];p(ink,t);p(shadow,t.map(([x,y])=>[Math.round(9+(x-9)*.72),Math.round(24+(y-24)*.8)]));
 r(tailEnd+3,19,2,3,light);r(tailEnd+3,28,2,2,base);
 const fin=(points,inner)=>{p(ink,points);p(shadow,inner);};
 if(dorsal==='sail')fin([[13,23],[14,4],[20,3],[25,4],[31,10],[36,20]],[[15,19],[16,6],[21,5],[26,8],[32,18]]);
 else if(dorsal==='lion'){
  for(let i=0;i<7;i++){let x=12+i*4;fin([[x-2,19],[x+1,4+i%3*2],[x+4,20]],[[x,18],[x+1,7+i%3*2],[x+2,18]]);}
  fin([[15,25],[16,39],[23,43],[30,33],[36,25]],[[18,28],[19,38],[23,40],[29,32]]);
 }else if(dorsal==='crest')fin([[15,19],[18,5],[22,8],[25,12],[34,18]],[[18,17],[20,8],[24,13],[30,17]]);
 else if(dorsal==='lure'){
  p(ink,[[27,16],[28,7],[31,3],[38,3],[42,7],[40,10],[35,6],[32,8],[31,16]]);
  p(light,[[28,13],[29,7],[32,5],[36,5],[38,7],[35,7],[31,7],[30,13]]);r(38,6,4,4,shine);r(39,7,2,2,'#fff8d2');
 }else if(dorsal==='trigger'){
  fin([[20,14],[25,3],[31,12],[34,14]],[[23,13],[26,6],[29,12]]);
  fin([[19,32],[25,40],[32,34]],[[23,34],[25,37],[28,34]]);
 }else if(dorsal==='spines')fin([[17,minY+5],[20,minY-3],[23,minY+1],[26,minY-4],[29,minY],[33,minY-2],[36,minY+5]],[[20,minY+3],[21,minY],[24,minY+2],[27,minY-1],[31,minY+3],[33,minY+1],[34,minY+5]]);
 else if(dorsal==='long'||dorsal==='ribbon')fin([[14,minY+8],[18,minY-2],[28,minY-4],[38,minY-1],[41,minY+8]],[[17,minY+5],[20,minY],[28,minY-2],[37,minY+1],[38,minY+5]]);
 else if(dorsal==='double') {
  fin([[17,minY+7],[20,minY-4],[25,minY+1],[28,minY+7]],[[19,minY+4],[21,minY-1],[25,minY+4]]);
  fin([[30,minY+5],[33,minY-1],[38,minY+5]],[[32,minY+4],[34,minY+1],[36,minY+4]]);
 }else if(dorsal==='backfin')fin([[16,minY+5],[18,minY-3],[24,minY-2],[28,minY+4]],[[18,minY+3],[19,minY-1],[24,minY],[26,minY+4]]);
 else fin([[22,minY+4],[25,minY-3],[30,minY-2],[34,minY+5]],[[25,minY+3],[26,minY-1],[30,minY],[32,minY+4]]);
 if(marks==='spikes'){
  for(const [[x,y],[a,b]] of [[[18,14],[-3,-4]],[[24,10],[-1,-5]],[[32,11],[2,-5]],[[40,15],[4,-4]],[[43,21],[4,-2]],[[43,31],[4,3]],[[37,36],[3,5]],[[29,38],[0,7]],[[20,35],[-3,5]],[[16,30],[-4,3]]]){const dx=Math.round(-b*.35),dy=Math.round(a*.35);p(ink,[[x-dx,y-dy],[x+a,y+b],[x+dx,y+dy]]);p(shadow,[[x-Math.sign(dx),y-Math.sign(dy)],[x+Math.round(a*.8),y+Math.round(b*.8)],[x+Math.sign(dx),y+Math.sign(dy)]]);}
 }
 p(ink,outline);
 // Two material planes: dark belly at lower edge, broad body, upper glint.
 const inset=(scaleX,scaleY,cx=29,cy=24)=>outline.map(([x,y])=>[Math.round(cx+(x-cx)*scaleX),Math.round(cy+(y-cy)*scaleY)]);
 p(shadow,inset(.93,.9));
 p(base,inset(.88,.78,29,22));
 p(light,[[17,Math.min(23,minY+5)],[25,minY+3],[33,minY+4],[39,Math.min(23,minY+7)],[34,Math.min(24,minY+8)],[25,Math.min(24,minY+8)],[18,24]]);
 r(23,minY+4,6,1,shine);
 // Marks are authored as center-body clusters, away from transparent edges.
 if(marks==='speckles'||marks==='spots'||marks==='stars'||marks==='pearls'||marks==='moons'){
  for(const [i,[x,y]] of [[19,23],[23,20],[27,25],[31,20],[34,24],[24,27]].entries()){
   if(marks==='stars'){r(x,y,3,1,shine);r(x+1,y-1,1,3,shine);}
   else if(marks==='moons'){r(x,y,3,3,light);r(x+1,y-1,2,2,base);}
   else if(marks==='pearls'){r(x,y,2,2,shine);}
   else{r(x,y,2,2,(i%2===0||marks==='speckles')?shadow:light);if(marks==='spots'&&i%2===0)r(x+1,y,1,1,shine);}
  }
 }else if(marks==='bars'||marks==='stripes'){
  for(const x of [20,25,30,35]){r(x,20,2,7,shadow);r(x+2,21,1,3,light);}
 }else if(marks==='scales'){
  for(const y of [20,24,28])for(const x of [19,24,29,34]){r(x+(y%3),y,3,1,shadow);r(x+(y%3)+1,y-1,2,1,light);}
 }else if(marks==='wave'||marks==='zigzag'){
  for(const [i,x] of [17,21,25,29,33].entries()){r(x,20+i%2*2,4,2,shadow);r(x+1,22+i%2*2,2,1,light);}
 }else if(marks==='patches'||marks==='mask'){
  p(shadow,[[18,22],[22,17],[26,20],[27,24],[23,27],[18,25]]);p(light,[[29,18],[33,16],[37,19],[36,24],[31,24]]);
 }else{
  r(18,23,19,2,marks==='glass'?shine:light);r(22,26,10,1,shine);
 }
 if(marks==='finlets'){r(17,20,3,2,light);r(20,18,3,2,light);r(17,27,3,2,light);}
 if(body==='angler'){
  p(ink,[[35,25],[45,24],[44,31],[40,33],[36,30]]);
  r(38,25,2,3,shine);r(42,25,2,2,shine);r(40,30,2,1,shine);
 }
 if(body==='catfish'){
  p(shadow,[[39,25],[44,26],[47,35],[45,35],[43,29],[39,27]]);
  p(light,[[39,27],[42,28],[39,34],[36,35],[39,30]]);
 }
 if(body==='flat'){eye(34,19);eye(39,21);r(18,27,14,1,light);r(23,29,10,1,light);}else eye(body==='bill'||body==='marlin'?34:37,body==='puffer'?21:20);
 if(body!=='angler')r(body==='bill'||body==='marlin'?41:42,26,3,1,shadow);
 // Front fin and gill add solid depth without high-frequency speckling.
 p(shadow,[[31,26],[28,29],[26,33],[29,33],[34,28]]);r(29,27,3,1,light);
 if(body!=='flat')r(35,25,1,3,shadow);
}
