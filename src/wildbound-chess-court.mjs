import {directionVector,poseAt} from './player-motion.mjs';
import {drawSlime,slimeMotion} from './slime-motion.mjs';
import {drawSpider,defaultSpiderMotion} from './spider-motion.mjs';
import {drawMurkWolf,murkWolfMotion} from './murk-wolf-motion.mjs';
import {drawDreadmaneLion,dreadmaneLionMotion} from './dreadmane-lion-motion.mjs';
import {drawBat,batMotion} from './bat-motion.mjs';
import {beastMotions,drawBeast} from './beast-motion.mjs';


// Keep the native creatures' feet on the same ground plane as the soldiers.
const rigs={
  p:[slimeMotion,drawSlime,'attack',.94,6],
  n:[murkWolfMotion,drawMurkWolf,'bite',1.1,6],
  b:[batMotion,drawBat,'fly',.83,4],
  r:[defaultSpiderMotion('tarantula'),drawSpider,'bite',.9,7],
  q:[beastMotions.panther,drawBeast,'swipe_left',.87,5],
  k:[dreadmaneLionMotion,drawDreadmaneLion,'claw',.86,7]
};
const crown=[
  '........#........',
  '.##....#H#....##.',
  '.#H#..#HGH#..#H#.',
  '.#HG#..#G#..#HG#.',
  '..#GH##GHG##HG#..',
  '..#HHGGGTGGGGG#..',
  '..#GBGGTFTGGBG#..',
  '..#HHGGGTGGGGB#..',
  '...#BBBBBBBBB#...',
  '....#########....'
];
// A swept gold band with one high, team-colored stone, narrower than
// the lion king's crown. The brow follows the panther's animated head.
const tiara=[
  '.....###.....',
  '....#GHG#....',
  '.#..#HTG#..#.',
  '#H##GTFTG##H#',
  '#GHHGTTTGHGG#',
  '.#BGHHGHGGB#.',
  '..##BBBBB##..',
  '....#####....'
];
const tiaraRight=[
  '......##...',
  '.....#HG#..',
  '.....#TFG#.',
  '.#..#HTTG#.',
  '#HG#HGGHG#.',
  '.#GHHGGB#..',
  '..#BBBB#...',
  '...####....'
];
const tiaraLeft=tiaraRight.map(row=>[...row].reverse().join(''));
const mantle=[
  '.#########.',
  '#HGGGTGGGB#',
  '#DTTTFTTTD#',
  '.#DTTTTTD#.',
  '..#DTTTD#..',
  '...#DTD#...',
  '....#D#....',
  '.....#.....'
];
function stamp(c,x,y,rows,[dark,dye,light]){
  const ink={'#':'#38212b',G:'#f4af27',B:'#ae531b',H:'#fff699',T:dye,F:light,D:dark};
  rows.forEach((row,j)=>[...row].forEach((key,i)=>{
    if(key!=='.'){c.fillStyle=ink[key];c.fillRect(Math.round(x)+i-(row.length>>1),Math.round(y)+j,1,1);}
  }));
}
// Court creatures have a richer, distinctly lit material palette. These are
// per-creature pigments: never tint another army, the board, or live wildlife.
// Keep the six team dyes on their existing role emblems and on slime gel.
const courtMaterials={
  n:{body:'#7696cb',shade:'#3b4f84',head:'#c1defa',legs:'#5775a8',tail:'#829ddd',cream:'#dfe9ef',outline:'#202b45'},
  b:{body:'#70459c',bodyShade:'#3f235e',head:'#a368c9',wing:'#db63af',wingShade:'#823873',bone:'#f2afd0',ears:'#ed8dc9',outline:'#332143',eyes:'#ffef85'},
  r:{body:'#ce7134',shade:'#6c343d',light:'#ffc763',face:'#ef923f',eye:'#fff0a0',outline:'#39273c',fur:'#ffdc88',fang:'#fff3dd'},
  q:{body:'#584d9c',bodyShade:'#2d285e',head:'#7866b7',headShade:'#3b346e',mane:'#584d9c',maneShade:'#3b346e',legs:'#695caa',legShade:'#332c67',tail:'#4a407f',outline:'#241931',muzzle:'#b39ae1',highlight:'#c0adf6',rosette:'#443477',claw:'#efdeb7',eye:'#deff91'},
  k:{body:'#d79a38',shade:'#9d502b',head:'#ffd072',legs:'#ca812e',tail:'#d99a3a',cream:'#fff0bc',eyes:'#ffe57e',outline:'#452b30',mane:'#8c3d35',maneShade:'#502738',maneLight:'#c66d3f',maneHighlight:'#f99f50'}
};
function tint(color,other,amount){
  const a=parseInt(color.slice(1),16),b=parseInt(other.slice(1),16);
  return '#'+[16,8,0].map(shift=>Math.round(((a>>shift)&255)*(1-amount)+((b>>shift)&255)*amount).toString(16).padStart(2,'0')).join('');
}
export function drawCourt(c,unit,colors,monsterWolf=false,shadow=false,paintRider=null){
  const role=unit.piece.toLowerCase(),[base,draw,attack,scale,lift]=rigs[role];
  const [dark,dye,light]=colors;
  let action=unit.clip||'idle';
  if(action==='attack')action=attack;
  if(action==='block')action=base.clips.windup?'windup':'idle';
  if((action==='walk'||action==='run'||action==='idle')&&role==='b')action='fly';
  if(!base.clips[action])action='hurt';
  const clip=base.clips[action],phase=unit.phase??unit.idle??0;
  const frame=phase*(clip.length-Number(!clip.loop));
  const [faceX,faceY]=directionVector(unit.direction??0);
  const actor={faceX,faceY,hp:1,animationAction:action,playerFrame:frame,kind:base.type,
    appearance:{shirt:dye,pants:dark,eyeColor:light},moving:action==='walk'||action==='run',step:phase*9};
  const palette=monsterWolf
    ? {eyes:'#ff9a40',body:'#514253',legs:'#312635'}
    : role==='p'
      ? {body:tint(dye,light,.16),shade:tint(dark,dye,.25),light:tint(dye,light,.72),highlight:'#ffffdf',outline:tint(dark,'#25152f',.42),eyes:'#fff4bf',mouth:dark,accent:light}
      : {...courtMaterials[role],...(role==='r'?{band:dye}:role==='n'?{eyes:light}:{})};
  const model=palette?{...base,palette:{...base.palette,...palette}}:base;
  const pose=poseAt(model,action,frame);
  c.save();
  if(role==='p')c.scale(.89,1.28);
  c.translate(0,shadow&&role==='p'?0:-lift);
  c.scale(scale,scale);
  const p=draw(c,actor,phase,model,pose)??{};
  // The creature rigs have different scales. Place the emblems back on
  // the integer pose grid so a one-pixel highlight stays one pixel wide.
  c.scale(1/scale,1/scale);
  const emblem=(anchor,drop,rows)=>stamp(c,anchor.x*scale,(anchor.y+drop)*scale,rows,colors);
  if(role==='k'||role==='n'){
    // A front collar sits below the jaw. In profile it lies on the shoulder.
    const front=faceY>.95;
    const anchor=front?p.head:p.chest;
    const drop=front?(role==='k'?7:4):faceY<-.95?-6:-3;
    emblem(anchor,drop,mantle);
    if(role==='k')emblem(p.head,-20,crown);
  }
  if(role==='r')emblem(p.chest,-7,['..#..','.#T#.','#TFT#','.#D#.','..#..']);
  if(role==='q'){
    const front=faceY>.95;
    emblem(front?p.head:p.chest,front?6:-3,mantle);
    const band=Math.abs(faceX)<.95?tiara:faceX<0?tiaraLeft:tiaraRight;
    stamp(c,(p.head.x+faceX)*scale,(p.head.y-(front?12:10))*scale-1,band,colors);
  }
  // Rank-specific creature barding: follow the moving native joints.
  // Slime and imp retain their creature silhouettes instead of human armor.
  if(role==='p')emblem(p.core,-2,['..HH..','.GFFG.','#GTTG#','.BGGB.','..DD..']);
  if(role==='b')emblem(p.chest,1,['..HGGH..','.#GTTG#.','.#BFFB#.','..GTTG..','...DD...']);
  if(role==='r')emblem(p.pelvis,-4,['..HGH..','.#GTFG#.','#GTTTTG#','.BGFFGB.','..BDB..']);
  if(role==='q'||role==='k')emblem(p.pelvis,-2,role==='k'?['.HGGGH.','#GTTTFG#','.GBDBG.']:['.HG.','#GFG#','.GFG.','..D..']);
  if(role==='n'){
    emblem(p.spine,-2,monsterWolf?['.HGGH.','#GTFTG#','.GBDBG.']:['..HGGH..','.#GTTG#.','#GTTFTG#','.GBFFBG.','..BDB...']);
    if(monsterWolf&&paintRider){
      // Seat is the actual animated wolf spine. A saddle remains attached
      // to the wolf across every facing, bite, walk and fall.
      const seat={x:p.spine.x*scale,y:(p.spine.y-4)*scale};
      paintRider(seat);
    }
  }
  // The bat's rank insignia rides on its animated chest; do not leave a
  // second unattached stamp floating below the creature.
  c.restore();
  if(role==='b')return {x:faceX*6,y:-lift-11};
}
