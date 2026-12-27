// The source sheets supply just the fitted head artwork. Locomotion, garments,
 // fingers and carried gear are independently posed by the native player skeleton.
export const CAST_SHEETS={village:['fenna','pell','iri','orra','jory'],harbor:['dessa','nella','bram','ada','veska'],outskirts:['tavin','ena','tam','pip','siv']};
const location=new Map(Object.entries(CAST_SHEETS).flatMap(([group,keys])=>keys.map((key,row)=>[key,{group,row}])));
const sheets=new Map(),heads=new Map();
function sheet(group){
 if(!sheets.has(group)){const source=new Image();source.src=new URL('../assets/brinebell/cast-'+group+'.png',import.meta.url).href;sheets.set(group,source);}
 return sheets.get(group);
}
export const readyBrinebellCast=group=>sheet(group).decode();
export function harborHeadReady(key){
 const entry=location.get(key);
 return !!(entry&&typeof Image!=='undefined'&&sheet(entry.group).naturalWidth);
}
const centers={tam:[57,55,55,67,69,71,72,57],bram:[67,67,60,58,58,68,69,67],pip:[58,57,58,69,69,69,65,57],jory:[60,61,68,67,66,63,59,58]};
const widths={tam:22,pip:23,bram:22,jory:27,iri:32,orra:27,nella:27};
const chins={tam:60,tavin:59,bram:57,iri:54,nella:56,fenna:53,pell:52,jory:52,orra:52,ena:52};
export function drawFittedHarborHead(c,key,h,d){
 const spec=location.get(key);if(!spec||typeof Image==='undefined')return false;
 const src=sheet(spec.group);if(!src.naturalWidth)return false;
 const id=key+d;let tile=heads.get(id);
 if(!tile){
  const center=centers[key]?.[d]??64,half=widths[key]||27,bottom=chins[key]||52;
  tile=document.createElement('canvas');tile.width=half*2;tile.height=bottom;
  const pen=tile.getContext('2d',{willReadFrequently:true});
  pen.drawImage(src,d*128+center-half,spec.row*160,tile.width,bottom,0,0,tile.width,bottom);
  const pixels=pen.getImageData(0,0,tile.width,bottom);
  for(let y=0;y<bottom;y++)for(let x=0;x<tile.width;x++){
   const u=Math.abs((x-half+.5)/half),v=Math.max(0,(y-bottom*.62)/(bottom*.40));
   if(u*u+v*v>1.05)pixels.data[(y*tile.width+x)*4+3]=0;
  }
  pen.putImageData(pixels,0,0);heads.set(id,tile);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x-tile.width*.134,h.y-8.4,tile.width*.268,tile.height*.268);c.restore();return true;
}

