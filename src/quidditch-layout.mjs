export const QUIDDITCH_ROOM='quidditch-pitch';
export const QUIDDITCH_PITCH={left:7000,right:9000,top:4400,bottom:5820,cx:8000,cy:5110};
export const QUIDDITCH_TRUNK={x:8000,y:5110};
export const QUIDDITCH_RETURN={x:8000,y:5670};
export const QUIDDITCH_RACK={x:7790,y:5630};
export const QUIDDITCH_BOARD={x:8060,y:5773};
export const QUIDDITCH_SCOREBOARD={x:9104,y:5750};
export const QUIDDITCH_ARRIVAL={x:8000,y:5575};
export const QUIDDITCH_SHOP_PORTKEY_LOCAL={x:76,y:-28};
export const QUIDDITCH_TEAMS={
 gold:{name:'Gold',color:'#e6b36a',dark:'#936441',side:-1,home:{x:7275,y:5410},spawn:{x:7560,y:5210}},
 violet:{name:'Violet',color:'#c09cee',dark:'#6a5389',side:1,home:{x:8725,y:5410},spawn:{x:8440,y:5210}},
};
export const QUIDDITCH_HOOPS=Object.entries(QUIDDITCH_TEAMS).flatMap(([team,{side}])=>[
 {team,x:8000+side*710,y:4966,z:64,radius:30},
 {team,x:8000+side*710,y:5110,z:98,radius:32},
 {team,x:8000+side*710,y:5254,z:74,radius:30},
]);
export const SNITCH_POINTS=3;
export const PITCH_FLIGHT_MIN=25;
export const PITCH_FLIGHT_MAX=128;

// One authored geometry source serves native art, collision and dry surface
// cues, independent of the outdoor terrain at the same world coordinates.
const {left,right,top,bottom,cx,cy}=QUIDDITCH_PITCH;
const teamEntries=Object.entries(QUIDDITCH_TEAMS);
export const QUIDDITCH_ARENA_EDGE=Object.freeze([[-722,-553],[-422,-583],[422,-583],[722,-553],[857,-436],[919,-228],[919,224],
 [857,437],[722,541],[422,573],[-422,573],[-722,541],[-857,437],[-919,224],[-919,-228],[-857,-436]]);
export const QUIDDITCH_BLEACHERS=Object.freeze(teamEntries.flatMap(([team,info])=>[338,644,875].map((offset,i)=>({team,
 x:cx+info.side*offset,y:top+2,width:[242,234,210][i],index:i,
}))).concat(teamEntries.map(([team,info])=>({team,x:cx+info.side*660,y:bottom+65,width:282,index:3,south:true}))).map(Object.freeze));
export const QUIDDITCH_RAILS=Object.freeze([{y:top+67,width:1800},{y:bottom-9,width:1986}].map(Object.freeze));
export function quidditchRailSegments(){return QUIDDITCH_RAILS.flatMap(({y,width})=>[
 {left:cx-width/2,right:cx-103,y},{left:cx+103,right:cx+width/2,y}]);}
const railSegments=quidditchRailSegments();
export function quidditchBleacherFootprint(f){return {left:f.x-f.width/2-7,right:f.x+f.width/2+9,top:f.y-83,bottom:f.y+22};}
const seats=QUIDDITCH_BLEACHERS.map(quidditchBleacherFootprint);
export const QUIDDITCH_ARRIVAL_PAVING=Object.freeze([[-113,-92],[-64,-116],[67,-116],[112,-89],[105,bottom-QUIDDITCH_RETURN.y],[-106,bottom-QUIDDITCH_RETURN.y]]);
function insidePolygon(x,y,points,ox,oy,scale=1){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const ax=ox+points[i][0]*scale,ay=oy+points[i][1]*scale,bx=ox+points[j][0]*scale,by=oy+points[j][1]*scale;
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}
export function quidditchSurfaceMaterial(x,y){
 if(insidePolygon(x,y,QUIDDITCH_ARRIVAL_PAVING,cx,QUIDDITCH_RETURN.y))return 'stone';
 if(insidePolygon(x,y,QUIDDITCH_ARENA_EDGE,cx,cy,1.068)&&!insidePolygon(x,y,QUIDDITCH_ARENA_EDGE,cx,cy,1.016))return 'stone';
 return 'grass';
}
// Simplified dry, authored arena captured by the local radar instead of
// leaking outdoor water/ice from the coincident world coordinates.
export function drawQuidditchMap(c){
 const polygon=(points,ox,oy,scale,color)=>{
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(ox+x*scale,oy+y*scale):c.moveTo(ox+x*scale,oy+y*scale));c.closePath();c.fillStyle=color;c.fill();
 };
 c.fillStyle='#344c3e';c.fillRect(left,top,right-left,bottom-top);
 polygon(QUIDDITCH_ARENA_EDGE,cx,cy,1.068,'#928671');
 polygon(QUIDDITCH_ARENA_EDGE,cx,cy,1.016,'#5d794c');
 polygon(QUIDDITCH_ARRIVAL_PAVING,cx,QUIDDITCH_RETURN.y,1,'#9a8a72');
 c.strokeStyle='#d0c99f';c.lineWidth=7;c.beginPath();c.moveTo(cx,cy-555);c.lineTo(cx,cy+553);c.stroke();
 c.beginPath();c.ellipse(cx,cy,180,126,0,0,Math.PI*2);c.stroke();
 for(const f of QUIDDITCH_BLEACHERS){const z=quidditchBleacherFootprint(f);c.fillStyle='#56463f';c.fillRect(z.left,z.top,z.right-z.left,z.bottom-z.top);}
 c.fillStyle='#b89a6d';for(const s of railSegments)c.fillRect(s.left,s.y-3,s.right-s.left,6);
 for(const q of QUIDDITCH_HOOPS){c.fillStyle=QUIDDITCH_TEAMS[q.team].color;c.beginPath();c.arc(q.x,q.y,16,0,Math.PI*2);c.fill();}
}
function circleRect(x,y,r,b){return Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom))<Math.max(.001,r);}

export const quidditchTrunkVisible=match=>match?.phase!=='playing';
const trunkFootprint={...QUIDDITCH_TRUNK,w:23,h:10};
const pitchFixtures=[{...QUIDDITCH_RETURN,w:13,h:8},{...QUIDDITCH_RACK,w:25,h:9},{...QUIDDITCH_BOARD,w:48,h:12},
 ...Object.values(QUIDDITCH_TEAMS).map(team=>({...team.home,w:19,h:11}))];

export function quidditchFieldBlocked(x,y,r=0,height=0,match=null){
 const b=QUIDDITCH_PITCH;
 if(x<b.left+r||x>b.right-r||y<b.top+r||y>b.bottom-r)return true;
 // Seating decks occupy their painted base, not their extended shadow.
 // A broom at normal match altitude can clear a low rail, but cannot fly
 // through a grandstand pavilion (the roof is above maximum practice height).
 if(height<150&&seats.some(b=>circleRect(x,y,r,b)))return true;
 if(height<=18&&railSegments.some(s=>circleRect(x,y,r,{left:s.left-3,right:s.right+3,top:s.y-2,bottom:s.y+3})))return true;
 if(height>35)return false;
 const overlaps=p=>Math.abs(x-p.x)<p.w+r&&Math.abs(y-p.y)<p.h+r;
 return (quidditchTrunkVisible(match)&&overlaps(trunkFootprint))||pitchFixtures.some(overlaps)||
  QUIDDITCH_HOOPS.some(p=>Math.hypot(x-p.x,y-p.y)<4+r);
}
