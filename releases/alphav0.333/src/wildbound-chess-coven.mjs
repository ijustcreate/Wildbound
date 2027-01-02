import {chessShieldView,chessShieldWoodPalette} from './wildbound-chess-shield-view.mjs';
import {ellipse,limb} from './player-motion.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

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
  const ink='#271737',cloth=ghost?'#7040a1':role==='q'?'#a1293b':role==='k'?'#782e38':'#a83a62',mint='#ff9776',ivory='#fff0d5',gold='#ffcc5f';
  const colors={...chessShieldWoodPalette,'#':ink,x:cloth,g:gold,H:ivory,h:'#ffffff',w:'#ffd6b4',m:'#d0c4f8',v:'#8761b8',d:dark,t:dye,L:mint,...(royal?{R:'#d95652',r:'#9d3445',a:'#542139',s:'#f6f5fd',c:'#c8b8c5',A:'#765866',B:'#dfd4c5',E:'#aa8a70',F:'#ffebbd',e:'#9dd9a3'}:{})};
  const at=(a,x,y)=>({x:a.x+x,y:a.y+y});
  const dot=(a,w,h,color)=>ellipse(c,a.x,a.y,w,h,color);
  const bar=(a,b,w,color)=>{limb(c,a,b,w+2,ink);limb(c,a,b,w,color);};
  const stamp=(rows,a)=>rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(colors[key]){c.fillStyle=colors[key];c.fillRect(Math.round(a.x)+x-8,Math.round(a.y)+y,1,1);}
  }));
  const {head,chest,pelvis}=p;
  const centerStamp=(rows,a,dy)=>stamp(rows,at(a,8-(rows[0].length>>1),dy));
  const poly=(a,points,color)=>pixelPolygon(c,points.map(([x,y])=>at(a,x,y)),color);
  // Existing Wildbound Reedwatch character designs adapted to native chess
  // dimensions. Queen: Mother Talzin's two-thorn hood and ritual mantle.
  // King: Old Daka's white waves, aged face, bone fan and reliquary robe.
  function royalHead(){
    const profile=direction===2||direction===6;
    if(role==='q'){
      dot(head,9,9,ink);dot(head,8,8,'#6b2038');
      centerStamp(profile?[
        '...#......','..#R#.....','..#Rr#....','..#rrr#...','.#Rrrrr#..','#Rrrrrra#.','#rrrraaa#.'
      ]:[
        '..##.......##..','..#R#.....#r#..','..#Rr#...#rr#..','...#Rr###rr#...','..#RRrrrrrra#..','.#RRrrrrrrrra#.','#Rrrrrrrrrraaa#'
      ],head,-14);
      if(back){
        centerStamp(['.rrrrrrrrr.','Rrrrrrrrrra','RrrrRRrrraa','.rrrRrrraa.','..rrRraaa..','...Raaa....'],head,-2);
        bar(at(head,0,-5),at(head,0,5),1,'#e3544e');
      }else{
        const face=at(head,side*(profile?4:2),1);
        dot(face,profile?4:5,6,ink);
        dot(at(face,0,1),profile?3:5,5,'#f6f5fd');
        centerStamp(profile?['.Ass.','A#ss.','A#Rss','.csA.','..AA.']:['A.s.s.A','A#s.s#A','A#RsR#A','.AsssA.','..AsA..'],face,-3);
        dot(at(face,side||0,4),1,1,'#9e405a');
        for(const k of profile?[side||1]:[-1,1])bar(at(head,k*6,-1),at(head,k*6,7),2,'#9d3445');
      }
    }else{
      for(const k of profile?[side||1]:[-1,1]){
        const hair=at(head,k*6-side*2,0),tip=at(hair,wave*k,12);
        bar(hair,tip,4,'#a199a5');
        bar(at(hair,-1,0),at(tip,-1,0),2,'#dfd4c5');
        dot(at(tip,0,-1),2,1,'#fff0d5');
      }
      dot(head,9,8,ink);dot(head,8,7,'#dfd4c5');
      if(back){
        centerStamp(['BBBBBBBBBBB','BFBFBBFBBBE','BBBFBBFBBEE','.BBBFBFBEE.','..BEBBBEE..','...BBBBE...'],head,-3);
      }else{
        const face=at(head,side*(profile?3:2),2);
        dot(face,profile?4:5,6,'#765866');
        dot(at(face,0,-1),profile?3:4,5,'#f6f5fd');
        centerStamp(profile?['.css.','.#ss.','.Ass.','..Ac.','..AA.']:['.ccccc.','c#sss#c','.AsssA.','.csssc.','..AAA..'],face,-2);
        dot(at(face,side||0,3),1,1,'#765866');
      }
      const spread=profile?7:10,fanBase=at(head,side,-7);
      const ribs=Array.from({length:profile?5:7},(_,i)=>{
        const n=profile?5:7,angle=(i/(n-1)-.5)*2.5;
        return {root:at(fanBase,Math.sin(angle)*spread*.35,0),tip:at(fanBase,Math.round(Math.sin(angle)*spread),-Math.round(Math.cos(angle)*11)-1)};
      });
      for(const {root,tip} of ribs)bar(root,tip,2,'#d8bb90');
      for(let i=1;i<ribs.length;i++)bar(ribs[i-1].tip,ribs[i].tip,1,'#d8bb90');
      for(const {tip} of ribs)dot(tip,1,1,'#fff4d6');
      bar(at(fanBase,-spread*.55,1),at(fanBase,spread*.55,1),3,'#9b765a');
      limb(c,at(fanBase,-spread*.52,0),at(fanBase,spread*.55,0),1,'#ffebbd');
    }
  }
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
    dot(at(shoulder,-1,1),guard?2:1,1,guard?gold:light);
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
        bar(at(tip,-3,3),at(tip,-2,-4),2,ivory);bar(at(tip,3,3),at(tip,2,-4),2,ivory);
        dot(tip,4,4,ink);dot(tip,3,3,gold);dot(tip,2,2,'#f9c980');
      }else{
        centerStamp(['..g.gg...','.ggggggg.','#gtetetg#','#gteetg.#','#gtetett#','.ggggggg.','..ggggg..'],tip,-4);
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
    bar(pelvis,hem,royal?15:11,dark);
    if(royal){
      poly(pelvis,[[-5,-1],[4,-1],[7,hem.y-pelvis.y],[1,hem.y-pelvis.y],[-6,hem.y-pelvis.y]],cloth);
      limb(c,at(pelvis,-3,0),at(hem,-5,-1),2,'#df5752');
      limb(c,at(pelvis,3,1),at(hem,5,-1),2,dye);
    }
    limb(c,at(pelvis,-3,0),at(hem,-4,-1),royal?5:3,dye);
    limb(c,at(pelvis,-4,1),at(hem,-5,-1),1,light);
    bar(at(hem,-7,0),at(hem,7,0),2,gold);
  }
  bar(at(chest,0,-2),at(pelvis,0,2),guard?6:7,dye);
  dot(chest,3,3,ink);dot(chest,2,2,ghost?mint:light);
  const plating=ghost?
    ['..HHHHH..','.gttLLtgg.','gtLHLTtgg','gtLLLttgg','.gtttTTg.','..ggGgg..','...g.g...']:
    guard?['..HmmmmmmH..','.Hmmmmmmmmv.','HmgLtTgtgmvS','mvgLhLgttgvS','mvgLtTgggmvS','mvggGgggmvvS','.vmmmmmmmvS.','..vgggggv..']:
    role==='n'?['..HH...HH..','.ggg...ggg.','#gttLLtggg#','gtggHLggTgg','gtgttttgTgg','.gttTTTTgg.','..ggGggg...']:
    role==='b'?['..gHHHHg..','.gttLLtTgg','gttgHLgTgg','gtgttttgTg','.gttTTTgg.','..ggGggg..','...g.g....']:
    role==='q'?['..gHHHHg..','.gGttLtggg','ggtLHLTggg','gttLgLtTgg','gttttLtTgg','.gttTTTgg.','..ggGggg..']:
    ['..gHHHHHHg..','.gGgggggggg.','ggtLLhLTTggg','gttLgLgTTTgg','gttLHLgTTTgg','.gggtLTTggg.','..gggGgggg..'];
  // Native stamp palette uses letters already present in this painter.
  const trim=plating.map(row=>row.replaceAll('T','t').replaceAll('G','g').replaceAll('S','v'));
  const plates=back?trim.map(row=>row.replace(/[HL]/g,'g')):trim;
  const visiblePlates=(direction===2||direction===6)?plates.map(row=>row.slice(2,-2)):plates;
  stamp(visiblePlates,at(chest,8-(visiblePlates[0].length>>1),0));

  if(royal){
    for(const k of [-1,1]){
      const joint=p[k<0?'shoulderL':'shoulderR'];
      if(role==='q'){
        poly(joint,[[k*-3,1],[k*4,-6],[k*9,-9],[k*7,-1],[k*2,4]],ink);
        poly(joint,[[k*-2,1],[k*4,-5],[k*8,-7],[k*6,-1],[k*2,2]],'#a1293b');
        limb(c,at(joint,k*2,-3),at(joint,k*6,-6),1,'#e3544e');
      }else{
        for(let i=0;i<3;i++)dot(at(joint,k*(i+1),2+i*3),1,1,'#ffebbd');
      }
    }
    if(!back&&role==='k'){
      dot(at(chest,0,3),3,3,ink);dot(at(chest,0,3),2,2,'#eda747');dot(at(chest,0,3),1,1,'#782e38');
    }
  }
  for(const id of arms)if(near(id))arm(id);
  if(royal){royalHead();return bow;}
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
  const hat=hats[role].map((row,y)=>[...row].map((key,x)=>key==='m'&&x<row.length*.4?'H':key==='g'&&x<row.length*.4?'H':key==='t'&&x<row.length*.3&&y<7?'L':key).join(''));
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
