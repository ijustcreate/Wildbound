// Four authored wall mouths. Sills are carved into impassable masonry;
// approach feet remain on the actual playable floor, never beyond collision.
export const STALKER_HOLES=Object.freeze([
 {id:'northwest',x:213,y:101,landing:{x:213,y:125},faceX:0,faceY:1,foot:{left:188,right:238,top:71,bottom:105}},
 {id:'northeast',x:347,y:101,landing:{x:347,y:125},faceX:0,faceY:1,foot:{left:322,right:372,top:71,bottom:105}},
 {id:'west',x:60,y:330,landing:{x:90,y:330},faceX:1,faceY:0,foot:{left:33,right:72,top:307,bottom:337}},
 {id:'east',x:500,y:330,landing:{x:470,y:330},faceX:-1,faceY:0,foot:{left:488,right:527,top:307,bottom:337}},
].map(h=>Object.freeze({...h,landing:Object.freeze(h.landing),foot:Object.freeze(h.foot)})));
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const ellipse=(c,color,x,y,rx,ry)=>{for(let a=-ry;a<=ry;a++){let half=Math.sqrt(Math.max(0,1-a*a/(ry*ry)))*rx;box(c,color,x-half,y+a,Math.max(1,half*2),1);}};
export function stalkerWallBlocked(x,y,r=0){return STALKER_HOLES.some(h=>{
 const b=h.foot;return Math.hypot(x-Math.max(b.left,Math.min(b.right,x)),y-Math.max(b.top,Math.min(b.bottom,y)))<Math.max(.001,r);
});}
let cache;
const canvas=()=>{const s=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(68,78):document.createElement('canvas');s.width=68;s.height=78;return s;};
function holeArt(){
 if(cache)return cache;
 const s=canvas(),c=s.getContext('2d');c.imageSmoothingEnabled=false;
 // Crumbling violet ashlar ties the tear to the sanctum's native wall art.
 ellipse(c,'#16162e9b',34,69,32,8);
 box(c,'#222239',5,26,58,43);box(c,'#504668',7,28,54,40);
 for(let row=0;row<5;row++)for(let x=7+(row%2)*8;x<62;x+=14){const w=Math.min(13,62-x);box(c,row%3?'#63557e':'#796a90',x,29+row*8,w,7);box(c,'#9b88ad',x,29+row*8,w,1);}
 ellipse(c,'#27243e',34,40,29,29);ellipse(c,'#7a6290',34,40,27,27);ellipse(c,'#413153',34,41,24,24);
 ellipse(c,'#271d3b',34,42,22,24);ellipse(c,'#130d23',34,43,19,21);ellipse(c,'#0c0a18',34,44,16,18);
 // Irregular roots from the rift itself; cracked edges, not a rectangular door.
 for(const [x,y,dx,dy] of [[14,35,-5,-12],[22,23,-3,-10],[45,25,6,-10],[55,41,6,4],[17,58,-6,7],[49,58,5,8],[32,19,0,-9]]){
  for(let k=0;k<6;k++){const X=x+dx*k/5,Y=y+dy*k/5;box(c,'#423047',X,Y,3,3);box(c,'#775167',X,Y,1,2);}
 }
 box(c,'#321f3a',14,62,40,5);box(c,'#8b779b',13,61,42,3);box(c,'#504568',11,65,46,4);box(c,'#9b83ab',14,65,35,1);
 for(let i=0;i<11;i++){const x=10+(i*17)%48,y=26+(i*29)%40;box(c,'#b990b7',x,y,2,1);}
 return cache=s;
}
export function drawMoonblossomStalkerHoles(c,g,time=0){
 const layer=g?.trainTest,record=layer?.moonblossomWallStalker;
 const actor=(g?.enemies||[]).find(e=>e.kind==='moonblossom_stalker'&&e.hp>0);
 for(const h of STALKER_HOLES){
  const moving=actor?.stalkerHole===h.id&&['emerge','climb','retreat'].includes(actor.stalkerPhase);
  const waiting=record?.mode==='hidden'&&record.hole===h.id&&record.cooldown<=0;
  c.drawImage(holeArt(),h.x-34,h.y-68);
  // A small flutter in the aperture precedes a real climb; no gimmick marker
  // while defeated. Held hidden cooldown uses a dim, dormant black aperture.
  if(moving||waiting){const t=Math.floor(time*8),alpha=moving?.75:.38;c.save();c.globalAlpha=alpha;
   for(let i=0;i<8;i++){const phase=((t+i*5)%17)/17,x=h.x+Math.sin(i*3.1+phase*4)*(6+phase*14),y=h.y-17-phase*31;
    box(c,i%3?'#74548e':'#c79ee4',x,y,1+(i%3===0),2);}
   c.restore();
  }
 }
}
