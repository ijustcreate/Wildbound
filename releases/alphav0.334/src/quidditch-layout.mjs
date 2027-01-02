export const QUIDDITCH_ROOM='quidditch-pitch';
export const QUIDDITCH_PITCH={left:7000,right:9000,top:4400,bottom:5820,cx:8000,cy:5110};
export const QUIDDITCH_TRUNK={x:8000,y:5110};
export const QUIDDITCH_RETURN={x:8060,y:5792};
export const QUIDDITCH_RACK={x:7900,y:5762};
export const QUIDDITCH_BOARD={x:8240,y:5768};
export const QUIDDITCH_SCOREBOARD={x:8000,y:4434};
export const QUIDDITCH_ARRIVAL={x:8000,y:5710};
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
// Existing field rectangle and flight bounds are unchanged. Continuous
// bays fit into the old verge; corners shear in plan, not tilted in height.
const section=(team,side,offset,y,width,index,south=false,slope=0)=>Object.freeze({team,x:cx+side*offset,y,width,index,south,slope});
export const QUIDDITCH_BLEACHERS=Object.freeze(teamEntries.flatMap(([team,{side}])=>[
 section(team,side,295,top+25,320,0),section(team,side,654,top+25,388,1),
 section(team,side,915,top+58,126,2,false,side*.43),
 section(team,side,345,bottom+89,370,3,true),
 section(team,side,708,bottom+89,357,4,true),
 section(team,side,945,bottom+55,117,5,true,-side*.42)
]));
// Ready teams face each other within the marked midfield ring.
export function quidditchLineupPoint(team,index,count){
 const side=QUIDDITCH_TEAMS[team].side,offset=index-(count-1)/2;
 return {x:cx+side*(108+Math.max(0,Math.floor(index/4))*32),y:cy+offset*53,faceX:-side,faceY:0};
}
export const QUIDDITCH_RAILS=Object.freeze([{y:top+67,width:1800},{y:bottom-9,width:1986}].map(Object.freeze));
export function quidditchRailSegments(){return QUIDDITCH_RAILS.flatMap(({y,width})=>[
 {left:cx-width/2,right:cx-103,y},{left:cx+103,right:cx+width/2,y}]);}
const railSegments=quidditchRailSegments();
export function quidditchBleacherFootprint(f){
 const min=-f.width/2-7,max=f.width/2+9,slope=f.slope||0,lo=-83,hi=22;
 const points=[[min,lo],[max,lo],[max,hi],[min,hi]].map(([x,y])=>[f.x+x,f.y+y+slope*x]);
 return {left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),
  top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1])),points,
  x:f.x,y:f.y,slope,min,max,lo,hi};
}
const seats=QUIDDITCH_BLEACHERS.map(quidditchBleacherFootprint);
export const QUIDDITCH_ARRIVAL_PAVING=Object.freeze([[-106,-105],[106,-105],[120,-68],[280,-68],[280,bottom-QUIDDITCH_RETURN.y],[-186,bottom-QUIDDITCH_RETURN.y],[-186,-68],[-120,-68]]);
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
 for(const f of QUIDDITCH_BLEACHERS){const z=quidditchBleacherFootprint(f);polygon(z.points,0,0,1,'#56463f');}
 c.fillStyle='#bda071';c.fillRect(QUIDDITCH_SCOREBOARD.x-70,QUIDDITCH_SCOREBOARD.y-8,140,12);
 c.fillStyle='#b89a6d';for(const s of railSegments)c.fillRect(s.left,s.y-3,s.right-s.left,6);
 for(const q of QUIDDITCH_HOOPS){c.fillStyle=QUIDDITCH_TEAMS[q.team].color;c.beginPath();c.arc(q.x,q.y,16,0,Math.PI*2);c.fill();}
}
function circleRect(x,y,r,b){return Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom))<Math.max(.001,r);}
function circleStand(x,y,r,b){
 if(!circleRect(x,y,r,b))return false;
 if(insidePolygon(x,y,b.points,0,0))return true;
 const reach=Math.max(.001,r)**2;
 for(let i=0;i<4;i++){
  const [ax,ay]=b.points[i],[bx,by]=b.points[(i+1)%4],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  if((x-ax-dx*t)**2+(y-ay-dy*t)**2<reach)return true;
 }
 return false;
}


// The chest remains the physical center hand-in during an active match.
export const quidditchTrunkVisible=()=>true;
const trunkFootprint={...QUIDDITCH_TRUNK,w:23,h:10};
const pitchFixtures=[{...QUIDDITCH_RETURN,w:13,h:8},{...QUIDDITCH_RACK,w:25,h:9},{...QUIDDITCH_BOARD,w:48,h:12},
 {...QUIDDITCH_SCOREBOARD,w:72,h:8}];

export function quidditchFieldBlocked(x,y,r=0,height=0,match=null){
 const b=QUIDDITCH_PITCH;
 if(x<b.left+r||x>b.right-r||y<b.top+r||y>b.bottom-r)return true;
 // Seating decks occupy their painted base, not their extended shadow.
 // A broom at normal match altitude can clear a low rail, but cannot fly
 // through a grandstand pavilion (the roof is above maximum practice height).
 if(height<150&&seats.some(b=>circleStand(x,y,r,b)))return true;
 if(height<=18&&railSegments.some(s=>circleRect(x,y,r,{left:s.left-3,right:s.right+3,top:s.y-2,bottom:s.y+3})))return true;
 if(height>35)return false;
 const overlaps=p=>Math.abs(x-p.x)<p.w+r&&Math.abs(y-p.y)<p.h+r;
 return (quidditchTrunkVisible(match)&&overlaps(trunkFootprint))||pitchFixtures.some(overlaps)||
  QUIDDITCH_HOOPS.some(p=>Math.hypot(x-p.x,y-p.y)<4+r);
}
