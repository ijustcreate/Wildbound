import {chessShieldView,chessShieldWoodPalette} from './wildbound-chess-shield-view.mjs';
import {ellipse,limb} from './player-motion.mjs';

// Dusk Coven. All equipment follows the chess rig, including its death pose.
// Native single-pixel silhouettes. The narrow top of each hood leaves a
// distinct crest visible above the next soldier in a straight-on view.
const hats={
  p:[
    '........#........',
    '.......#w#.......',
    '......#wLL#......',
    '.....#HLLxt#.....',
    '....#HLLxttd#....',
    '...#HLLxtttdd#...',
    '..#HLxtttttddd#..',
    '..#Lxtddgggddd#..',
    '.#xtdddgHLggddd#.',
    '.#tddd##gx##ddd#.',
    '#tdd###.##..##dd#',
    '#dd##.........###'
  ],
  n:[
    '.....#.....#.....',
    '....#L#...#L#....',
    '....#wL#.#LL#....',
    '...#dtLL#LLtd#...',
    '..#dtttLLLttdd#..',
    '.#dtHHtgHgtttdd#.',
    '.#tgHgggLgggggd#.',
    '#dg#xxxgLgxxx##d#',
    '#x#HHHH#g#HHHxx##',
    '##HH###...###Hx##'
  ],
  b:[
    '.......###.......',
    '......#HHt##.....',
    '.....#HLtttt#....',
    '....#HLtttdxd#...',
    '...#Lttttdxxdd#..',
    '..#Lttttdxgddd#..',
    '.#tttdddgHgxxdd#.',
    '.#tdd##ggg####d#.',
    '#td##.........###',
    '###..............'
  ],
  r:[
    '..###..###..###..',
    '.#HHm##HgH##Hmm#.',
    '.#Hmmv#HgH#Hmmm#.',
    '.#mvmv#HgH#mvmv#.',
    '.#vmmmgHLHgmvmv#.',
    '#HhhmmmgHgmmmmvv#',
    '#Hmmmvvvgvvvvvmm#',
    '#mmv####g####vvm#',
    '#mv#LL##g##LL#vv#',
    '#mv####vgv####vv#',
    '.#mvvm#vgv#mvvv#.',
    '.#Hmmv#vLv#mmvv#.',
    '..#mv#.#g#.#vv#..',
    '...##...#...##...'
  ],
  q:[
    '........#........',
    '.......#H#.......',
    '.#.....#w#.....#.',
    '#H#...#HLg#...#g#',
    '#Hg#..#HLg#..#gg#',
    '.#Hg##gLLxg##gg#.',
    '.#Hggg#LLL#gggg#.',
    '..#Hggg#L#gggg#..',
    '..#gtttgHgttdg#..',
    '..#gHHgggggggg#..',
    '..#x###gxg###x#..',
    '..##...###...##..'
  ],
  k:[
    '.......####......',
    '.....##HHg#......',
    '....#HHg##.......',
    '....#Hg#....#....',
    '....#Hg#...#L#...',
    '....#Hgg#..#x#...',
    '.....#ggg##gg#...',
    '...###gggggg###..',
    '..#Hggg#ggg#ggg#.',
    '.#Hggtg#HLg#ttgg#',
    '.#gttddgLLxgdddg#',
    '#gHHHHgggxgggggg#',
    '#x###...###...#x#',
    '##.............##'
  ]
};
const guardShield=[
  '....#########....',
  '..##HHHHggggg##..',
  '.#HgttttHttttgg#.',
  '#HgttddgLgdddtxg#',
  '#HttddgHLxgdddtx#',
  '#gtdddgLLxgdddtg#',
  '#gtdddgLLxgdddtg#',
  '#gttgggLLxgggdtg#',
  '#gttHLwwLLLxxdtg#',
  '.#gttggLLxggdtg#.',
  '.#gttdgLLxgddtg#.',
  '..#gtdgLLxgdtg#..',
  '...#gtgLLxgtg#...',
  '....#gtgLxgg#....',
  '.....#ggxgg#.....',
  '......#ggg#......',
  '.......###.......'
];
export function drawCoven(c,unit,[dark,dye,light],{points:p,direction}){
  const role=unit.piece.toLowerCase(),ghost=role==='p',guard=role==='r',royal='qk'.includes(role);
  const back=direction>=3&&direction<=5,side=direction===0||direction===4?0:direction>4?1:-1;
  const wave=Math.sin((unit.phase??unit.idle??0)*Math.PI*2),hit=unit.strike||0;
  const ink='#20152d',cloth='#641d35',mint='#ff615d',ivory='#fff1ca',gold='#e9ab4e';
  const colors={...chessShieldWoodPalette,'#':ink,x:cloth,g:gold,H:ivory,h:'#ffffff',w:'#ffd6b4',m:'#b6adc4',v:'#645477',d:dark,t:dye,L:mint};
  const at=(a,x,y)=>({x:a.x+x,y:a.y+y});
  const dot=(a,w,h,color)=>ellipse(c,a.x,a.y,w,h,color);
  const bar=(a,b,w,color)=>{limb(c,a,b,w+2,ink);limb(c,a,b,w,color);};
  const stamp=(rows,a)=>rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(colors[key]){c.fillStyle=colors[key];c.fillRect(Math.round(a.x)+x-8,Math.round(a.y)+y,1,1);}
  }));
  const {head,chest,pelvis}=p;
  if(ghost){
    c.translate(0,-2+wave*2);
    c.globalAlpha*=.89;
    for(let i=0;i<9;i++){
      const curl=at(pelvis,Math.sin(i*.54+wave)*i*.85,i*1.4);
      dot(curl,7-i*.7,3,i<5?dark:mint);
      dot(curl,5-i*.55,2,i<5?dye:light);
    }
  }else for(const id of ['L','R']){
    const knee=p['knee'+id],foot=p['foot'+id];
    bar(p['hip'+id],knee,guard?6:4,guard?'#b6adc4':cloth);
    bar(knee,foot,guard?5:3,guard?ivory:dark);
    bar(foot,at(foot,side*3,0),3,ink);
  }
  const bow=p.handL;
  if(role==='b'&&!unit.spell){
    bow.x+=Math.sign(bow.x-chest.x||1)*4;
    bow.y+=2+wave*1.5;
  }
  const arm=id=>{
    const shoulder=p['shoulder'+id],elbow=p['elbow'+id],hand=p['hand'+id];
    const sign=hand.x<chest.x?-1:1;
    bar(shoulder,elbow,guard?7:4,guard?ivory:dark);
    bar(elbow,hand,guard?5:3,ghost?mint:guard?'#b6adc4':dye);
    dot(at(shoulder,0,2),guard?5:4,guard?4:3,ink);
    dot(at(shoulder,0,2),guard?4:3,guard?3:2,guard?ivory:dye);
    if(role==='n'){
      const angle=sign*(.48+(id==='L'?hit*1.65:-hit*1.45));
      const tip=at(hand,Math.sin(angle)*16,-Math.cos(angle)*16);
      const mid=at(hand,(tip.x-hand.x)*.26,(tip.y-hand.y)*.26);
      bar(hand,mid,3,'#746775');limb(c,mid,tip,5,'#7b132c');limb(c,mid,tip,3,'#ff362c');limb(c,mid,tip,1,'#fff5d9');dot(mid,3,1,gold);
    }else if(role==='b'&&id==='L'){
      const s=side||-sign;
      const top=at(hand,-6*s,-13),bottom=at(hand,-6*s,13);
      const string=unit.spell?at(hand,-s*(6+7*(1-unit.spell.flight)),0):at(hand,-6*s,0);
      for(const end of [top,bottom]){
        const bend=at(hand,s,(end.y-hand.y)*.63);
        limb(c,end,string,1,ivory);
        bar(end,bend,1,gold);bar(bend,hand,2,dye);
        dot(end,2,2,mint);
      }
    }else if(royal&&id==='R'){
      const tip=at(hand,sign*(3+hit*6),-19+hit*5);
      bar(at(hand,-sign*2,9),tip,2,gold);
      if(role==='k'){
        dot(tip,6,6,ink);dot(tip,5,5,gold);
        dot(at(tip,sign*2,-1),4,4,cloth);dot(at(tip,sign*2,-1),2,2,mint);
      }else{
        dot(tip,5,5,ink);dot(tip,4,4,dye);dot(tip,2,3,mint);
      }
      dot(at(tip,0,-6-wave),1,1,ivory);
    }else if(guard&&id==='L'){
      const face=at(hand,sign*3,-2);
      const {rows}=chessShieldView(guardShield,direction,['H','g']);
      // Coven stamp uses a fixed native -8 pivot; compensate for the turned width.
      stamp(rows,at(face,8-(rows[0].length>>1),-(rows.length>>1)));
    }else if(guard){
      const end=at(hand,sign*(5+hit*5),-4);
      bar(hand,end,5,ink);
      bar(end,at(end,sign*4,-1),2,gold);
      dot(end,2,2,mint);
    }else if(ghost)dot(at(hand,0,-3+wave),2,3,mint);
    if(!guard||id!=='L')dot(hand,2,2,guard?ivory:ghost?light:gold);
  };
  const arms=['L','R'].sort((a,b)=>p['hand'+a].depth-p['hand'+b].depth);
  const near=id=>p['hand'+id].depth>=chest.depth-1;
  for(const id of arms)if(!near(id))arm(id);
  bar(pelvis,chest,guard?15:11,guard?ivory:cloth);
  if(royal||role==='b'){
    const hem=at(pelvis,-side*2+wave,royal?8:3);
    bar(pelvis,hem,royal?14:11,dark);
    bar(at(hem,-7,0),at(hem,7,0),2,gold);
  }
  bar(at(chest,0,-2),at(pelvis,0,2),guard?6:7,dye);
  dot(chest,3,3,ink);dot(chest,2,2,ghost?mint:light);
  for(const id of arms)if(near(id))arm(id);
  if(role==='k'){
    for(const sign of [-1,1]){
      const hair=at(head,sign*6-side*3,0);
      bar(hair,at(hair,wave*2,16),4,'#b2a5cd');
      for(let i=0;i<4;i++)dot(at(hair,wave*i*.5,i*4+3),2,2,i===3?gold:ivory);
    }
  }
  dot(head,9,9,ink);dot(head,8,8,guard?ivory:ghost?dark:cloth);
  if(!guard&&!back){
    const face=at(head,side*3,1);
    dot(face,5,5,ghost?ink:'#996782');
    dot(at(face,0,2),4,3,ghost?dark:'#e8bda5');
    for(const sign of [-1,1])if(!side||side===sign){
      const eye=at(face,sign*3,0);
      dot(eye,2,2,ink);
      c.fillStyle=mint;
      c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,ghost?3:2,2);
    }
  }
  const hat=hats[role];
  stamp(hat,at(head,0,guard? -9: -hat.length-1));
  if(back){
    dot(head,7,6,guard?'#b6adc4':ghost?dye:role==='k'?'#b2a5cd':cloth);
    bar(at(head,0,-4),at(head,0,5),2,guard?dark:role==='k'?ivory:dye);
    dot(head,2,2,mint);
  }
  if(role==='b'&&back){
    const a=at(pelvis,4,0),b=at(chest,-6,-2);
    for(const shift of [-2,2]){
      const end=at(b,-4+shift,-6);
      limb(c,b,end,1,ivory);
      dot(end,2,2,mint);
    }
    bar(a,b,4,cloth);dot(b,3,2,gold);
  }
  return bow;
}
