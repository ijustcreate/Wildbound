// The source sheets supply just the fitted head artwork. Locomotion, garments,
 // fingers and carried gear are independently posed by the native player skeleton.
export const CAST_SHEETS={village:['fenna','pell','iri','orra','jory'],harbor:['dessa','nella','bram','ada','veska'],outskirts:['tavin','ena','tam','pip','siv']};
const location=new Map(Object.entries(CAST_SHEETS).flatMap(([group,keys])=>keys.map((key,row)=>[key,{group,row}])));
const sheets=new Map(),heads=new Map(),failedHeads=new Set();
function sheet(group){
 if(!sheets.has(group)){const source=new Image(),url=new URL('../assets/brinebell/cast-'+group+'.png',import.meta.url);if(/^https?:$/.test(url.protocol)&&url.origin!==globalThis.location?.origin)source.crossOrigin='anonymous';source.src=url.href;sheets.set(group,source);}
 return sheets.get(group);
}
export const readyBrinebellCast=group=>sheet(group).decode();
export function harborHeadReady(key,d){return !!fittedHarborTile(key,d??0);}
const centers={tam:[57,55,55,67,69,71,72,57],bram:[67,67,60,58,58,68,69,67],pip:[58,57,58,69,69,69,65,57],jory:[60,61,68,67,66,63,59,58]};
const widths={tam:22,pip:23,bram:22,jory:27,iri:32,orra:27,nella:27};
const chins={tam:60,tavin:59,bram:51,iri:54,nella:56,fenna:53,pell:52,jory:51,orra:52,ena:52,pip:49,veska:61};
// Explicit source head masks exclude the cast-sheet's baked trade objects.
// The native independent articulated gear is the only rendered tool.
const bramHeadRanges=[[45,89],[43,91],[32,80],[30,79],[35,82],[45,92],[46,91],[41,89]];
const pipHeadRanges=[[32,79],[36,80],[32,77],[43,91],[44,95],[44,91],[36,81],[42,89]];
const joryHeadRanges=[[47,78],[45,83],[38,76],[41,91],[43,90],[48,90],[50,84],[49,81]];
function croppedAccessory(key,d,sx,y,data,i){
 if(key==='bram'&&y>=27){const [lo,hi]=bramHeadRanges[d];if(sx<lo||sx>hi)return true;}
 if(key==='pip'&&y>=31){const [lo,hi]=pipHeadRanges[d];if(sx<lo||sx>hi)return true;}
 if(key==='jory'&&y>=42){const [lo,hi]=joryHeadRanges[d];if(sx<lo||sx>hi)return true;}
 if(key==='iri'&&y>=43){const r=data[i],g=data[i+1],b=data[i+2];if((b>g*1.24&&r>g*1.1)||(g>r*1.13&&g>b*1.17))return true;}
 // Veska's scarf cap and dark tied nape remain attached. Below the chin,
 // exclude source clothing/skin; only the actual nape's dark hair survives.
 if(key==='veska'&&y>=51){const r=data[i],g=data[i+1],b=data[i+2];if(!(r<115&&g<100&&b<106&&Math.abs(r-g)<45))return true;}
 return false;
}
function fittedHarborTile(key,d){
 const spec=location.get(key);if(!spec||typeof Image==='undefined')return false;
 const src=sheet(spec.group);if(!src.naturalWidth||!src.naturalHeight)return false;
 const id=key+d;if(failedHeads.has(id))return null;let tile=heads.get(id);
 if(!tile){
  const center=centers[key]?.[d]??64,half=widths[key]||27,bottom=chins[key]||52;
  tile=document.createElement('canvas');tile.width=half*2;tile.height=bottom;
  const pen=tile.getContext('2d',{willReadFrequently:true});
  try{pen.drawImage(src,d*128+center-half,spec.row*160,tile.width,bottom,0,0,tile.width,bottom);}catch{failedHeads.add(id);return null;}
  let pixels;try{pixels=pen.getImageData(0,0,tile.width,bottom);}catch{failedHeads.add(id);return null;}
  let opaque=0;
  for(let y=0;y<bottom;y++)for(let x=0;x<tile.width;x++){
   const i=(y*tile.width+x)*4,u=Math.abs((x-half+.5)/half),v=Math.max(0,(y-bottom*.62)/(bottom*.40));
   if(u*u+v*v>1.05||croppedAccessory(key,d,center-half+x,y,pixels.data,i))pixels.data[i+3]=0;
   if(pixels.data[i+3]>128)opaque++;
  }
  if(opaque<Math.max(100,tile.width*bottom*.08)){failedHeads.add(id);return null;}
  pen.putImageData(pixels,0,0);heads.set(id,tile);
 }
 return tile;
}
export function drawFittedHarborHead(c,key,h,d){
 const tile=fittedHarborTile(key,d);if(!tile)return false;
 const offset=key==='veska'?-Math.sin(d*Math.PI/4)*.9:0;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x+offset-tile.width*.134,h.y-8.4,tile.width*.268,tile.height*.268);c.restore();return true;
}

