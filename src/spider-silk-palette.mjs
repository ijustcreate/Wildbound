const twilightColors=new Map();
// Keep every native silk thread's alpha/geometry, only shift its material
// toward cool blue. The existing world grade still handles ambient lighting.
export function webSilkColor(color,twilight=false){
 if(!twilight)return color;
 if(twilightColors.has(color))return twilightColors.get(color);
 const r=Math.max(0,parseInt(color.slice(1,3),16)-35);
 const g=Math.min(255,parseInt(color.slice(3,5),16)+3);
 const b=Math.min(255,parseInt(color.slice(5,7),16)+16);
 const hex=n=>n.toString(16).padStart(2,'0');
 const result='#'+hex(r)+hex(g)+hex(b)+color.slice(7);
 twilightColors.set(color,result);return result;
}
