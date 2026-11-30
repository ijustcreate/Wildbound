import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// Original travelers for the northern service. Each has a readable hat or
// neckline and a different cloth ramp at the native train passenger scale.
export const FRONTIER_PASSENGERS=Object.freeze([
 {id:'frontier-cal',name:'Cal Rook',frontier:'cal',
  appearance:{skin:'#b78460',hair:'crop',hairColor:'#433532',shirt:'#a48668',pants:'#62574e',shoes:'#40352e',face:'stubble',eyeColor:'#749487'},
  lines:[
   'I give the same trail directions every morning. Today I took the left fork myself.',
   'Everybody in my old town knew my name. I spent years wondering how they learned it.',
   'Listen for the bridge bolts. One taps twice. I count it so I know this trip is real.',
  ]},
 {id:'frontier-mae',name:'Mae Calder',frontier:'mae',
  appearance:{skin:'#9d664c',hair:'braids',hairColor:'#3d272b',shirt:'#8e4a50',pants:'#54434e',shoes:'#432f32',eyeColor:'#80625c'},
  lines:[
   'I kept a saloon ledger. Some guests would swear they had never been in before. The ledger knew better.',
   'Last town, they gave me the same farewell three mornings running. I left before they could try a fourth.',
   'A window seat and a town I chose myself. That is a good day’s work.',
  ]},
 {id:'frontier-amos',name:'Amos Coil',frontier:'amos',
  appearance:{skin:'#d2aa86',hair:'shag',hairColor:'#ccc6b5',shirt:'#42706a',pants:'#67534a',shoes:'#503d34',face:'classic',eyeColor:'#526b6e'},
  lines:[
   'I can get an engine to arrive yesterday. Getting it to arrive on the correct platform is the hard part.',
   'The pressure valve is the small brass one. Please leave the extra brass one alone.',
   'The first trial melted my pocket watch. The second gave it back. It was running five minutes fast.',
  ]},
 {id:'frontier-kit',name:'Kit Mercer',frontier:'kit',
  appearance:{skin:'#dbab85',hair:'waves',hairColor:'#654235',shirt:'#a36c48',pants:'#4f545e',shoes:'#50372c',face:'freckles',eyeColor:'#6c7772'},
  lines:[
   'Amos says to dress for the year. These boots took me three days to break in.',
   'My watch has two hands for the hour and a third for “ask Amos.”',
   'Somebody challenged me to a duel at dawn. I showed them my timetable. We settled on breakfast.',
  ]},
]);

const looks={
 cal:{shade:'#59483e',cloth:'#8a7057',light:'#b19a76',trim:'#7d8d89',hat:['#4f3c33','#785948','#ab8060'],buckle:'#ba996d'},
 mae:{shade:'#553139',cloth:'#7d464e',light:'#aa6869',trim:'#d5aa84',hat:null,buckle:'#d4ab70'},
 amos:{shade:'#304f50',cloth:'#46706b',light:'#71948a',trim:'#d2a871',hat:['#523a31','#93654a','#bc956b'],buckle:'#c29a64'},
 kit:{shade:'#694837',cloth:'#976649',light:'#bc8b5f',trim:'#b45d51',hat:['#4f3d39','#75604f','#aa8863'],buckle:'#d9ad78'},
};
const ink='#382d30';
const side=d=>d>=5?1:d>=1&&d<=3?-1:0;
const back=d=>d>=3&&d<=5;
const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const shape=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,ex,ey,color,width=1)=>pixelLine(c,{x,y},{x:ex,y:ey},color,width);

export function drawFrontierHeadwear(c,h,d,key){
 const {x,y}=h,look=looks[key],turned=side(d),profile=d===2||d===6;
 if(!look.hat){
  const a=x+(turned||1)*(profile?4:6);
  pixel(c,a-1,y-6,3,2,'#5d3938');
  pixel(c,a,y-6,2,1,'#c48262');
  pixel(c,a-1,y-5,1,1,'#e7be85');
  return;
 }
 const [shade,cloth,edge]=look.hat,crown=profile?5:6,brim=profile?8:10;
 const rise=key==='cal'?13:key==='amos'?12:10,center=x+turned*(profile?2:1);
 shape(c,[[center-crown-1,y-6],[center-crown,y-rise+2],[center-3,y-rise],[center+1,y-rise+1],
  [center+4,y-rise],[center+crown,y-rise+2],[center+crown+1,y-6]],ink);
 shape(c,[[center-crown,y-7],[center-crown+1,y-rise+2],[center-3,y-rise+1],[center+1,y-rise+2],
  [center+4,y-rise+1],[center+crown-1,y-rise+3],[center+crown,y-7]],cloth);
 line(c,center-crown+1,y-rise+2,center+2,y-rise+2,edge);
 pixel(c,center-crown+1,y-8,crown*2-1,2,key==='kit'?look.trim:shade);
 shape(c,[[center-brim,y-8],[center-brim+3,y-6],[center+brim-2,y-6],[center+brim,y-8],
  [center+brim,y-5],[center+brim-3,y-3],[center-brim+3,y-3],[center-brim,y-5]],ink);
 line(c,center-brim+1,y-6,center-2,y-4,edge);
 line(c,center-1,y-4,center+brim-2,y-5,shade);
 if(key==='amos'&&!back(d)){
  const g=center+turned*2;
  for(const a of profile?[g]:[g-3,g+2]){
   pixel(c,a-2,y-11,4,4,'#574235');
   pixel(c,a-1,y-10,2,2,'#98bcc1');
   pixel(c,a-1,y-10,1,1,'#d4d9be');
  }
 }
}

export function drawFrontierCoat(c,p,d,key){
 const look=looks[key],{x,y}=p.chest,waist=p.pelvis.y;
 const half=Math.max(4,Math.abs(p.shoulderL.x-p.shoulderR.x)*.49),shoulder=y-3;
 const center=x+side(d)*(d===2||d===6?2:1);
 if(key==='kit'){
  shape(c,[[x-half-1,shoulder],[x-1,shoulder-2],[x+half+1,shoulder],[x+half+2,y+3],
   [x+1,waist+2],[x-half-2,y+4]],look.shade);
  shape(c,[[x-half,shoulder],[x-1,shoulder-1],[x+half,shoulder],[x+half+1,y+3],
   [x+1,waist],[x-half-1,y+3]],look.cloth);
  line(c,x-half,y,x+1,y+4,look.light);
  line(c,x+1,y+4,x+half,y,look.trim);
  line(c,x-half,y+2,x+1,y+6,look.trim);
  line(c,x+1,y+6,x+half,y+2,look.light);
  return;
 }
 shape(c,[[x-half,shoulder],[x-2,shoulder-2],[x+2,shoulder-2],[x+half,shoulder],
  [x+half-1,waist],[x-half+1,waist]],look.shade);
 shape(c,[[x-half+1,shoulder],[x-2,shoulder-1],[x+2,shoulder-1],[x+half-1,shoulder],
  [x+half-2,waist-1],[x-half+2,waist-1]],look.cloth);
 if(back(d)){
  line(c,x-half+1,y,x,y+2,look.light);
  line(c,x,y+2,x+half-1,y,look.light);
  line(c,x,y+2,x,waist-1,look.shade);
  return;
 }
 line(c,x-half+1,shoulder,center,y+2,look.trim);
 line(c,x+half-1,shoulder,center,y+2,look.light);
 line(c,center,y+2,center,waist-1,look.shade);
 pixel(c,center,waist-2,2,1,look.buckle);
 if(key==='mae'){
  pixel(c,center-2,y-4,4,2,'#d8a47d');
  pixel(c,center,y-2,2,1,'#c99255');
 }else{
  const offset=side(d)<0?-3:3;
  pixel(c,center+offset-1,y+2,3,2,look.shade);
  pixel(c,center+offset-1,y+2,2,1,look.light);
 }
}
