/** Original Hogwarts corridor wayfinding: authored plan coordinates only.
 * Signs are mounted beside (not across) existing traversal centerlines, and
 * directions are tested against the original navigable route to the named place. */
const sign=(id,floor,x,y,ax,ay,lines)=>Object.freeze({id,floor,x,y,approach:Object.freeze({x:ax,y:ay}),lines:Object.freeze(lines.map(([arrow,label,tx,ty])=>Object.freeze({arrow,label,target:Object.freeze({x:tx,y:ty})})))});
export const HOGWARTS_WAYFINDING=Object.freeze([
 sign('entry-library','hogwarts-floor-1',750,557,750,578,[['up','LIBRARY',750,410],['down','ENTRY',749,643]]),
 sign('training-bridge','hogwarts-floor-1',401,550,433,560,[['up','DORMS',433,544],['down','TRAINING',432,705]]),
 sign('gallery-research','hogwarts-floor-2',752,514,752,534,[['left','RESEARCH',451,526],['right','READING',870,527]]),
 sign('academic-classrooms','hogwarts-floor-2',345,733,375,732,[['left','CLOCK',249,727],['down','CLASSES',465,804]]),
 sign('service-stacks','hogwarts-b1',724,502,749,502,[['up','STACKS',749,391],['down','SERVICE',749,670]]),
 sign('potions-laundry','hogwarts-b2',410,735,433,711,[['up','LAUNDRY',433,542],['down','POTIONS',518,756]])
]);
const b=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
function arrow(c,x,y,dir){const col='#ffdfa1';
 if(dir==='up'||dir==='down'){
  const s=dir==='up'?-1:1;b(c,x-.5,Math.min(y,y-s*3),1,3,col);for(let i=0;i<3;i++)b(c,x-i-.5,y+s*(2-i),2*i+1,1,col);
 }else{const s=dir==='left'?-1:1;b(c,Math.min(x,x-s*3),y-.5,3,1,col);for(let i=0;i<3;i++)b(c,x+s*(2-i),y-i-.5,1,2*i+1,col);}
}
/** Native plan-unit wood frame with individually drawn pixel arrow heads. */
export function paintHogwartsWayfinding(c,floor){
 for(const {x,y,lines} of HOGWARTS_WAYFINDING.filter(s=>s.floor===floor)){
  c.save();c.translate(x,y);c.scale(.82,.82);c.translate(-x,-y);b(c,x-11,y+8,22,2,'#231f246e');
  for(const dx of [-9,7]){b(c,x+dx,y+3,2,6,'#523927');b(c,x+dx,y+3,1,5,'#9c7148');}
  b(c,x-22,y-10,44,18,'#382824');b(c,x-21,y-9,42,16,'#845234');b(c,x-21,y-9,42,1,'#dca368');b(c,x-21,y+6,42,1,'#523025');
  b(c,x-20,y-8,40,1,'#a66e40');b(c,x-20,y,40,.6,'#66402d');
  for(const dx of [-19,18])for(const dy of [-7,4])b(c,x+dx,y+dy,1,1,'#d6a364');
  c.font='bold 5px monospace';c.textAlign='center';c.textBaseline='middle';
  lines.forEach(({arrow:dir,label},i)=>{const yy=y-5+i*7,ax=dir==='right'?x+17:x-17,tx=dir==='right'?x-2:x+2;c.fillStyle='#38271f';c.fillText(label,tx+.45,yy+.65);c.fillStyle='#ffdfa1';c.fillText(label,tx,yy);arrow(c,ax,yy,dir);});c.restore();
 }
}
