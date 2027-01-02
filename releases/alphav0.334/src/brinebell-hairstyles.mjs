const cuts=['orchard_braid','fiddler_curls','salt_ringlets','pilot_coil','netmaker_plait','marsh_sweep'];
const cache=new Map();
let masks=null,expressions=null;
function source(){
 if(!masks&&typeof Image!=='undefined'){
  masks=new Image();const url=new URL('../assets/brinebell/hair-masks.png',import.meta.url);if(/^https?:$/.test(url.protocol)&&url.origin!==globalThis.location?.origin)masks.crossOrigin='anonymous';masks.src=url.href;
 }
 return masks;
}
function faces(){
 if(!expressions&&typeof Image!=='undefined'){
  expressions=new Image();const url=new URL('../assets/brinebell/face-planes.png',import.meta.url);if(/^https?:$/.test(url.protocol)&&url.origin!==globalThis.location?.origin)expressions.crossOrigin='anonymous';expressions.src=url.href;
 }
 return expressions;
}
export function readyHarborHair(){return Promise.all([source().decode(),faces().decode()]);}
export function drawHarborExpression(c,h,look,d,skin){
 const row=['brinebell_soft','brinebell_broad','brinebell_high'].indexOf(look.face);
 if(row<0||!faces()?.naturalWidth||look.eyesClosed||look.laughing||look.curseEyeColor||look.eyeColor)return false;
 const key=['face',row,d,skin].join(',');
 let tile=cache.get(key);
 if(!tile){
  tile=document.createElement('canvas');tile.width=96;tile.height=64;
  const pen=tile.getContext('2d',{willReadFrequently:true});
  let pixels;try{pen.drawImage(expressions,d*96,row*64,96,64,0,0,96,64);pixels=pen.getImageData(0,0,96,64);}catch{return false;}const data=pixels.data;
  const rgb=skin.slice(1).match(/../g).map(v=>parseInt(v,16));
  for(let i=0;i<data.length;i+=4){
   // The broad-jaw expression atlas has partially transparent fringe pixels.
   // Resolve those to the actual native pixel lattice before dyeing.
   if(row===1)data[i+3]=data[i+3]>=128?255:0;
   if(data[i+3]!==255)continue;
   const shade=(data[i]-128)/184;
   for(let j=0;j<3;j++)data[i+j]=Math.round(shade>=0?rgb[j]+(255-rgb[j])*shade:rgb[j]*(1+shade*.84));
  }
  pen.putImageData(pixels,0,0);
  if(cache.size>=112)cache.delete(cache.keys().next().value);
  cache.set(key,tile);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x-12,h.y-8.25,24,16);c.restore();return true;
}
function dyedHair(row,d,color){
 const key=[row,d,color].join(',');
 if(cache.has(key))return cache.get(key);
 const tile=document.createElement('canvas');tile.width=tile.height=96;
 const pen=tile.getContext('2d',{willReadFrequently:true});
 let pixels;try{pen.drawImage(masks,d*96,row*96,96,96,0,0,96,96);pixels=pen.getImageData(0,0,96,96);}catch{return null;}const data=pixels.data;
 const rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16));
 const ink=rgb.map((v,i)=>Math.round(v*.23+[19,15,18][i]));
 const light=rgb.map((v,i)=>Math.min(255,v*.78+[65,48,38][i]));
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]!==255)continue;
  const value=data[i]/255,low=value<.61?ink:rgb,high=value<.61?rgb:light;
  const t=value<.61?value/.61:(value-.61)/.39;
  for(let channel=0;channel<3;channel++)data[i+channel]=Math.round(low[channel]+(high[channel]-low[channel])*t);
 }
 pen.putImageData(pixels,0,0);
 if(cache.size>=112)cache.delete(cache.keys().next().value);
 cache.set(key,tile);return tile;
}
export function drawHarborHair(c,head,look,d,pass){
 const row=cuts.indexOf(look?.hair);
 if(row<0||!source()?.naturalWidth)return false;
 const tile=dyedHair(row,d,look.hairColor||'#654333'),k=.25;if(!tile)return false;
 const back=d>=3&&d<=5,split=back?96:51;
 const top=pass==='rear'?split:0,bottom=pass==='rear'?96:split;
 if(bottom>top){
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(tile,0,top,96,bottom-top,head.x-48*k,head.y+(top-33)*k,96*k,(bottom-top)*k);
  c.restore();
 }
 return true;
}
