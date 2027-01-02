// Monster allegiance is independent of the player-facing enemy/ally flag.
const factions=new Map();
for(const [name,kinds] of Object.entries({
 undead:'skeleton skeleton_unarmed skeleton_deckhand skeleton_wizard frost_skeleton_mage zombie ghost evil_hand',
 humanoid:'shore_goblin bullywug imp',
 beast:'wolf boar snake beetle spider tiger monkey tarantula white_lion crab crocodile bat cave_monster anaconda scorpion slime spore vine carnivorous_flower eye_tentacle',
}))for(const kind of kinds.split(' '))factions.set(kind,name);

export function monsterFaction(e){
 if(e.tikiEncounter||!e.wildSpawnKey||e.wildSpawnKey==='homestead-board-encounter'||e.hp<=0||
    e.faction!=='enemy'||e.pet||e.controlledBy||e.practiceTarget||e.boss||e.unattackable||e.invincible)return;
 return factions.get(e.kind);
}

export function rival(e,other,faction){
 if(e===other||e.wildSpawnRoom!==other.wildSpawnRoom||(e.redwoodTier||0)!==(other.redwoodTier||0)||
    Math.abs((e.groundHeight||0)-(other.groundHeight||0))>12)return false;
 const side=monsterFaction(other);
 return side&&side!==faction;
}

// Bend the intended step away from a rival ahead, retaining collision and speed.
export function avoidRivals(g,e,dx,dy){
 const side=monsterFaction(e),step=Math.hypot(dx,dy);
 if(!side||!step||e.wildAwareOf?.some(id=>g.players.some(p=>p.id===id&&Math.hypot(p.x-e.x,p.y-e.y)<90)))return {x:dx,y:dy};
 let nearest=116**2,turn=0;
 for(const other of g.enemies){
  const x=other.x-e.x,y=other.y-e.y,d2=x*x+y*y;
  if(d2>=nearest||x*dx+y*dy<=0||!rival(e,other,side))continue;
  const lateral=(dx*y-dy*x)/step;
  if(Math.abs(lateral)>=76)continue;
  nearest=d2;
  turn=(lateral<0?1:-1)*Math.min(1.4,(76-Math.abs(lateral))/38);
 }
 const scale=1/Math.hypot(1,turn);
 return {x:(dx-dy*turn)*scale,y:(dy+dx*turn)*scale};
}
