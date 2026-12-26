import {X,Y,unit,bridge} from './maple-court.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawGardenBed,drawGardenLamp} from './diagon-mage-garden.mjs';
import {forestHash} from './forest-landscape.mjs';

const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const leaf=[
 '       r       ',
 '      rrR      ',
 '    r rrR R    ',
 '    rrrrRRR    ',
 ' e   rrrRR   R ',
 ' ere rrrRR RRR ',
 ' eerrrrrRRRRRR ',
 '  ererrrRRRRR  ',
 ' errerrrRRRRRR ',
 '   rrrrrRRRR   ',
 '     rrrRR     ',
 '    rrrrRRR    ',
 '       s       ',
 '       s       '
];
export function maple(c,x,y,size){
 const palette={e:'#f6bb4c',r:'#ce582f',R:'#983938',s:'#734036'};
 leaf.forEach((row,j)=>[...row].forEach((id,i)=>{
  if(palette[id])box(c,x+(i-7)*size,y+(j-7)*size,size,size,palette[id]);
 }));
}
// Inlaid tile, flush with the five park walks. Paint into the cached terrain.
export function square(c){
 c.save();c.translate(100,126);c.scale(1/unit,1/unit);
 for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
  const edge=Math.abs(i)+Math.abs(j);
  if(edge>10)continue;
  const x=i*8-4,y=j*8-4;
  box(c,x,y,8,8,'#645448');
  box(c,x,y,7,7,edge===10?'#455853':edge===9?'#deaa60':edge===8?'#596963':
   ['#eacda0','#d9bd8e','#f3d7a8'][Math.floor(forestHash(i,j)*3)%3]);
  box(c,x,y,6,1,'#ffeab385');
 }
 // Round the narrow southern street junctions with inset kerbstones.
 for(let y=0;y<27;y+=4){
  box(c,-22-Math.floor(y*.55),120+y,8+Math.floor(y*.55),4,'#c99874');
  box(c,48,95+y,7+Math.floor(y*.75),4,'#c99874');
 }
 for(const [x,y] of [[-61,34],[-57,38],[-56,45],[-59,52],[65,17],[63,22],[66,27],[71,32],[75,37],[79,42],
  [-17,116],[-17,122],[-18,128],[-21,134],[-25,140],[-31,145],[-36,149],[-42,153],[-45,159],
  [51,95],[51,101],[52,107],[54,113],[59,117],[65,120],[71,123],[76,127],[80,132]]){
  box(c,x-4,y,9,7,'#72594a');box(c,x-3,y,7,5,'#c39973');box(c,x-3,y,6,1,'#ffe3b8');
 }
 maple(c,-2,2,4);c.restore();
}
export function crossings(c){
 for(const [x,y,vertical] of [[95,64,false],[174,111,true],[62,297,true]]){
  c.save();c.translate(x,y);if(vertical)c.rotate(Math.PI/2);c.scale(1/unit,1/unit);
  box(c,-48,-9,96,18,'#484754');
  for(let i=-5;i<=5;i++){
   const v=i*16;
   box(c,-31,v-4,62,8,'#cdc9b5');
   box(c,-31,v-4,60,2,'#ebe7cc');
   box(c,(i*37)%25,v-2,4,4,'#aaa89b');
  }
  for(const s of [-1,1]){
   box(c,-33,s*101-10,66,20,'#baa887');
   box(c,-32,s*101-7,64,14,'#edc171');
   for(let i=-28;i<32;i+=8)for(const j of [-4,2])box(c,i,s*101+j,3,3,'#b4854d');
  }
  c.restore();
 }
}
// Low plantings frame the paths without introducing new solid obstacles.
const beds=[
 [51,87,5],[73,89,4],[81,102,5],[104,90,4],[119,88,5],[145,101,5],
 [55,139,6],[72,151,4],[83,172,5],[111,188,6],[131,140,4],[151,152,5],
 [185,278,4],[202,280,4],[219,259,5],[238,277,4],[210,289,4],[221,319,6],[192,311,5],
 [47,80,5],[57,81,4],[73,82,4],[87,93,3],[106,90,4],[116,98,3],
 [44,110,3],[52,112,3],[75,108,3],[81,114,3],[105,109,3],[119,117,3],
 [125,131,4],[139,116,4],[149,118,4],[144,149,4],[136,158,3],[113,167,4],
 [94,171,3],[66,173,4],[76,188,5],[92,193,4],[105,187,4],[59,145,5],
 [65,149,3],[50,130,3],[43,40,2],[109,51,2],[153,49,3],[186,86,2],
 [154,219,3],[120,290,4],[133,305,3],[176,287,3],[183,303,4],
 [14,296,4],[42,300,3],[12,306,4],[92,287,3],[211,232,3],[200,273,4]
];
export const plantings=beds.flatMap(([u,v,count],i)=>Array.from({length:count},(_,j)=>{
 const x=X(u)+(j-(count-1)/2)*26,y=Y(v)+Math.round(18*forestHash(i,j));
 return {x,y,rootY:y,size:65+Math.round(forestHash(j,i)*21),seed:400+i*31+j,
  kind:i<19&&j%3===1?'forest_round_shrub_large':j%2?'forest_round_shrub_medium':'forest_round_shrub_small',
  bloom:['heather','daisy','catmint','iris'][i%4]};
}));
export const lanterns=[[91,78],[100,78],[98,103],[106,103],[124,168],[132,168],
 [89,122],[108,130],[16,306],[41,306],
 ...[-1,1].flatMap(s=>[-1,1].map(t=>[bridge[0]+s*12.6,bridge[1]+t*4.25]))].map(([x,y])=>({x:X(x),y:Y(y)}));
import {drawGrassProp} from './tall-grass.mjs';
export function squareProps(c,bounds,g,objects,grass){
 const visible=p=>p.x>bounds.left-80&&p.x<bounds.right+80&&p.y>bounds.top-70&&p.y<bounds.bottom+120;
 for(const p of plantings)if(visible(p)&&grass(p.x,p.y,19)){
  objects.push({depth:p.y,courtPaint:pen=>{
   if(g.trainTest?.finalGame?.western){drawGrassProp(pen,{...p,kind:'short_grass',rootY:p.y,size:30,grassPalette:'autumn',tuftSeed:p.seed},g.time,'autumn',g);return;}
   drawForestAsset(pen,p,g.time,g);
   if(p.seed%3!==0)drawGardenBed(pen,{...p,x:p.x+8,y:p.y+4,kind:p.bloom},g);
  }});
 }
 for(const p of lanterns)if(visible(p))
  objects.push({depth:p.y,courtPaint:pen=>drawGardenLamp(pen,p,g.time)});
}