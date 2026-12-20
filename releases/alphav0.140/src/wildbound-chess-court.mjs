import {directionVector,poseAt} from './player-motion.mjs';
import {drawSlime,slimeMotion} from './slime-motion.mjs';
import {drawSpider,defaultSpiderMotion} from './spider-motion.mjs';
import {drawMurkWolf,murkWolfMotion} from './murk-wolf-motion.mjs';
import {drawDreadmaneLion,dreadmaneLionMotion} from './dreadmane-lion-motion.mjs';
import {drawBat,batMotion} from './bat-motion.mjs';


// Keep the native creatures' feet on the same ground plane as the soldiers.
const rigs={
  p:[slimeMotion,drawSlime,'attack',.94,6],
  n:[murkWolfMotion,drawMurkWolf,'bite',1.1,6],
  b:[batMotion,drawBat,'fly',.83,4],
  r:[defaultSpiderMotion('tarantula'),drawSpider,'bite',.9,7],
  q:[dreadmaneLionMotion,drawDreadmaneLion,'claw_left',.87,5],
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
  const palette={p:{body:dye,shade:dark,light,highlight:'#ffffff'},r:{band:dye},n:monsterWolf?{eyes:'#ff9a40',body:'#514253',legs:'#312635'}:{eyes:light,body:'#778793',legs:'#52616d'},q:{body:'#393044',shade:'#231c32',head:'#443854',legs:'#2f273c',tail:'#3d324a',cream:'#6e6079',mane:'#302739',outline:'#1c1428',eyes:'#abf580'}}[role];
  const model=palette?{...base,palette:{...base.palette,...palette}}:base;
  const pose=poseAt(model,action,frame);
  c.save();
  if(role==='p')c.scale(.89,1.28);
  c.translate(0,shadow&&role==='p'?0:-lift);
  c.scale(scale,scale);
  const p=draw(c,actor,phase,model,pose)??{};
  if(role==='k'||role==='n'){
    // A front collar sits below the jaw. In profile it lies on the shoulder.
    const front=faceY>.95;
    const anchor=front?p.head:p.chest;
    const drop=front?(role==='k'?7:4):faceY<-.95?-6:-3;
    stamp(c,anchor.x,anchor.y+drop,mantle,colors);
    if(role==='k')stamp(c,p.head.x,p.head.y-19,crown,colors);
  }
  if(role==='r')stamp(c,p.chest.x,p.chest.y-7,['..#..','.#T#.','#TFT#','.#D#.','..#..'],colors);
  if(role==='q'&&p.chest)stamp(c,p.chest.x,p.chest.y-3,mantle,colors);
  if(role==='b')stamp(c,0,-9,['.#.#.','#TLT#','.###.'],colors);
  c.restore();
  if(role==='b')return {x:faceX*6,y:-lift-11};
}
