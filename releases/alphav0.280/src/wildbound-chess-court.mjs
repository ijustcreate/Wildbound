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
export function drawCourt(c,unit,colors,monsterWolf=false,shadow=false){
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
  const palette={p:{body:dye,shade:dark,light,highlight:'#ffffff'},r:{band:dye},n:monsterWolf?{eyes:'#ff9a40',body:'#514253',legs:'#312635'}:{eyes:light,body:'#778793',legs:'#52616d'},q:{outline:'#1c1428',eye:'#abf580'}}[role];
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
  if(role==='b')stamp(c,0,-8,['.#.#.','#TLT#','.###.'],colors);
  c.restore();
  if(role==='b')return {x:faceX*6,y:-lift-11};
}
