import {STAR_GLOBE} from './starglobe-layout.mjs';
import {armillary} from './hogwarts-astronomy-tower-art.mjs';
import {tunnelTrail} from './tunnel-secrets.mjs';
import {glow,star,line} from './case-pixels.mjs';

const constellation=[[-34,3],[-25,-11],[-10,-7],[-4,6],[6,11],[18,1],[30,6]];
function trail(g,party,owners){
 const players=party.filter(p=>!p.room&&(!owners?.length||owners.includes(p.id)));
 return tunnelTrail(g,players.find(p=>p.npcQuests?.keeperTrail?.stars)||players[0]);
}
const visible=(view,x,y,r)=>x+r>=view.left&&x-r<=view.right&&y+r>=view.top&&y-r<=view.bottom;
export function drawStarGlobeFloor(c,g,room,view,party,owners){
 if(room!==STAR_GLOBE.room||!visible(view,STAR_GLOBE.floorX,STAR_GLOBE.floorY,65))return;
 const t=trail(g,party,owners);
 if(!t.state.stars)return;
 const elapsed=t.event?.id==='stars'?t.age:Infinity;
 c.save();c.translate(STAR_GLOBE.floorX,STAR_GLOBE.floorY);c.scale(1.15,1.15);c.rotate(Math.PI/2);
 for(const [i,[x,y]] of constellation.entries()){
  if(elapsed<i*.2)continue;
  if(i)line(c,x,y,...constellation[i-1],'#9be6ff');
  glow(c,x,y,15,'#53baffbb');star(c,x,y,3,'#edffff');
 }
 c.restore();
}
export function starGlobeSubjects(g,room,view,party,owners){
 const {x,y}=STAR_GLOBE;
 if(room!==STAR_GLOBE.room||!visible(view,x,y,75))return [];
 const t=trail(g,party,owners),elapsed=t.event?.id==='stars'?t.age:Infinity;
 return [{depth:y,paint(c){
  c.save();c.translate(x,y);c.scale(1.5,1.5);
  if(!t.state.stars){glow(c,0,0,40,'#ffac4155');star(c,12,-28+Math.round(Math.sin(g.time*3)*3),3,'#fff4a2');}
  armillary(c,true,elapsed<3?g.time*10:g.time);c.restore();
 }}];
}
