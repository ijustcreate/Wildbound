import {chessShieldView} from './wildbound-chess-shield-view.mjs';
// One cell is one pixel in the soldier pose cache. Draw contiguous runs at
// integer joints so the facets stay crisp as the character walks and turns.
const steel = {
  p: [
    '.....#####.....',
    '...##hhhmm##...',
    '..#hhhmmtmmv#..',
    '.#hhmmmmtmmvv#.',
    '.#hmmmmmtmmvv#.',
    '#hmmmmmmTmmvvv#',
    '#mmvvvvvTvvvvv#',
    '#gGggggggggggu#',
    '.#############.',
  ],
  n: [
    '.......#####.....',
    '.....##LLLtt##...',
    '....#LLttttttt#..',
    '....#tttddd#dt#..',
    '....#td##...#dd#.',
    '....#d#......#d#.',
    '...##Gg####...##.',
    '..#hhmmggmm##....',
    '.#hhmmmgmmmv##...',
    '#hhmmmggmmmvvS#..',
    '#mmmmgggmmvvvS#..',
    '#vvvgGgggvvvSS#..',
    '#hmmmmggmmmmvv#..',
    '.#############...',
  ],
  b: [
    '.......#.......',
    '......#G#......',
    '.....#Ghg#.....',
    '.....#hgm#.....',
    '....#hhgmm#....',
    '...#hhgggmv#...',
    '...#hggLggv#...',
    '..#hmgLtTgmv#..',
    '..#mmggTggmv#..',
    '.#hmvvgggvvmv#.',
    '.#Ggggggggggu#.',
    '..###########..',
  ],
  r: [
    '.####..#####..####.',
    '#hhmv##hhmmv##hmmv#',
    '#hmmS##hmmmv##mmvv#',
    '#hmmvvvvvvvvvvvmvS#',
    '#hmGGggggggggguuvS#',
    '#mmgggtLttTgggugvS#',
    '#vvvvgggtggguuvvvS#',
    '.#hmvvgggggvmvvvS#.',
    '..###############..',
  ],
  q: [
    '........#........',
    '.......#G#.......',
    '.##....#g#....##.',
    '.#G#..#Ghg#..#G#.',
    '.#gg##ghLgg##gg#.',
    '..#gGggLtTggGg#..',
    '..#hggGgtggggg#..',
    '..#ggTgggggTgu#..',
    '..#Guuggggguug#..',
    '..#hhGGggggggu#..',
    '...###########...',
  ],
  k: [
    '........#........',
    '.......#G#.......',
    '.....##ghg##.....',
    '.....#Ghhgg#.....',
    '..#...#ugu#...#..',
    '.#G#..#Ggg#..#G#.',
    '.#gg##gtttg##gg#.',
    '.#gGggtLttTgggg#.',
    '.#guuggtTTgguug#.',
    '.#hGGgggggggggu#.',
    '.#hhmmhhmmmvmvv#.',
    '..#############..',
  ]
};
const relic = {
  p: [
    '....##...##....',
    '...#mv###mv#...',
    '..#hmSmvvvvS#..',
    '.#mvvmSSvvvvv#.',
    '.#vvSSvvvvvSS#.',
    '#SvdddtttddSvS#',
    '.#tttLLLLtttd#.',
    '..#ddtttttdd#..',
    '...#########...',
  ],
  n: [
    '.....######....',
    '...##LLLttt##..',
    '..#ttttdddddd#.',
    '..#dd###..###..',
    '#..##.......#.#',
    '#m#...###..#mv#',
    '#mv###mvm##mvS#',
    '.#mvvmvSvvvvS#.',
    '.#SvvSSvSSvvS#.',
    '..#vvttLttvv#..',
    '..#SvvtttvvS#..',
    '...#########...',
  ],
  b: [
    '.......#.......',
    '......#L#......',
    '.....#LtT#.....',
    '......#t#......',
    '.....#mvT#.....',
    '....#mvtvS#....',
    '...#mvtLtvS#...',
    '...#vvtTSvS#...',
    '..#vSvvTvvSS#..',
    '..#ttddTddtt#..',
    '...#########...',
  ],
  r: [
    '.###...#####...###.',
    '.#mv#..#hmm#..#mv#.',
    '.#mv####mvv####vv#.',
    '.#vvmmvvSmmvvvmvv#.',
    '.#vSSvvSSvSSvSSvS#.',
    '.#vtttdtLLtdtttvS#.',
    '.#mvSSvSttSvSSvvS#.',
    '..#S#..#vS#..#SS#..',
    '..##....##....##...',
  ],
  q: [
    '........#........',
    '.##....#L#....##.',
    '.#L#..#Ltt#..#L#.',
    '.#td#..#t#..#dt#.',
    '.#mt#.#mgv#.#tm#.',
    '..#tv#vgggv#vt#..',
    '..#mvvgtLtgvmv#..',
    '..#vmvgtTtgvvS#..',
    '...#vvgggggvv#...',
    '...#tttdtdttt#...',
    '....#########....',
  ],
  k: [
    '........#........',
    '##.....#L#.....##',
    '#m#...#LtT#...#m#',
    '#hv#...#t#...#mv#',
    '.#mv#.#gtg#.#mv#.',
    '.#vv##vgGgv##vv#.',
    '..#SvvgggggvvS#..',
    '..#mvggtLtggmv#..',
    '..#vvgttTttgvv#..',
    '..#SvvgggggvvS#..',
    '..#mvttddtttvS#..',
    '...###########...',
  ]
};
const monster = {
  p: [
    '.....#####.....',
    '....#Ltttd#....',
    '...#LLttttd#...',
    '..#tttttttTd#..',
    '.#tdTTTttTTdd#.',
    '.#gggugGguggu#.',
    '..##ddgggdd##..',
  ],
  // Stacked, squared flagstones instead of a cluster of rounded boulders.
  r: [
    '.####..########..####.',
    '.#hhv..#hhhmmv#..#hmv.',
    '.#mmv###mmmvvmv###mvv.',
    '.#hmmmmmmmmmmmmmmmvS.',
    '.#vvvvvvvvvvvvvvvvvS.',
    '.#mmhmmm#hmmm#hmvvvS.',
    '.#mmmvmm#mmmv#mmvvvS.',
    '.###################.',
  ],
  n: [
    '.....######.....',
    '...##hhmmvv##...',
    '..#hmmgggmmvv#..',
    '.#hmmgLtTgmvvS#.',
    '.#mmvvvTvvvSS#.',
    '..#gggGgggug#...',
    '...#########....',
  ],
  // Narrow bone-and-bronze shaman mitre, not the red mushroom cap.
  b: [
    '........#........',
    '.......#g#.......',
    '......#Gh#.......',
    '.....#hmmv#......',
    '.....#hmgv#......',
    '....#hmLtTv#.....',
    '...#hmmLtTmv#....',
    '...#mvvgggvv#....',
    '..#gGgggGgggu#...',
    '...##vvvvv##.....',
  ],
  q: [
    '....#....#....#....',
    '...#G#..#L#..#G#...',
    '...#hg##gTg##hg#...',
    '.#..#gggGLGggg#..#.',
    '.#g##gGgLtTgGg##g#.',
    '..#ggtgggtgggtgg#..',
    '..#ugggggggggggu#..',
    '...#mmvgggggvvm#...',
    '....###########....',
  ],
  k: [
    '........#........',
    '.......#G#.......',
    '...#..#ghg#..#...',
    '..#G##ghggg##G#..',
    '..#ggggLtTgggg#..',
    '..#uggttTttggu#..',
    '..#Ggggggggggu#..',
    '...#uuugguguu#...',
    '....#########....',
  ]
};

const shield = [
  '....#####....',
  '..##hGGgg##..',
  '.#hGggggggg#.',
  '#GgLttttttug#',
  '#GgtttLttTug#',
  '#ggttLhLtTug#',
  '#gutLhhhLTug#',
  '#gutThhhTTug#',
  '#gutTThTTdug#',
  '.#gtTTTTdug#.',
  '.#ggTTTduug#.',
  '..#ugTTdug#..',
  '...#ugdug#...',
  '....#ugu#....',
  '.....###.....',
];
const skullShield = [
  '...#######...',
  '..#hmmmvvv#..',
  '.#mvtttttdv#.',
  '#mvttLLtttdv#',
  '#mttGhhhGtdv#',
  '#mtGhGGGGGdv#',
  '#mtG##G##Gdv#',
  '#vtGGGuGGGdv#',
  '#vTtGGGGGddv#',
  '.#vtdGuGddv#.',
  '.#vttdddTSv#.',
  '..#vTTTTSv#..',
  '...#vddSS#...',
  '....#vvS#....',
  '.....###.....',
];
const towerShield = [
  '....#########....',
  '..##hhGGggggg##..',
  '.#hGGgggggggggg#.',
  '#GGgLttttttttugg#',
  '#GgLtthhthhttdug#',
  '#GgLttmmTmmtTdug#',
  '#GgtthhhhhhhTdug#',
  '#Ggthhhhhhhhhdug#',
  '#ggtthmmmmmhTdug#',
  '#ggtthmvvvmhTdug#',
  '#ggtthm###mhTdug#',
  '#gutthm###mhTdug#',
  '#guTmmmmvmmmmdug#',
  '#guTTTTTTTTTddug#',
  '.#gTTTTgTTTddgg#.',
  '.#ugTTTgTTddguu#.',
  '..#ugTTgTddguu#..',
  '...#ugTgddguu#...',
  '....#uggguuu#....',
  '.....#uuguu#.....',
  '......#####......',
];
const cryptShield = [
  '......#####......',
  '....##GGggg##....',
  '..##hhmmmmmvv##..',
  '.#mmvtttttttvvm#.',
  '#mmvttttLttttvvm#',
  '#mvttthhhhhTTdSv#',
  '#mvTthhGGGGhTtdv#',
  '#mvTthGGGGGhTtdv#',
  '#mvTth##G##hTtdv#',
  '#mvTth##G##hTtdv#',
  '#mvTtGGGuGGGTtdv#',
  '#vvTttGGGGGTttdv#',
  '#vvTttGuGuGTttdv#',
  '#vSTttTgggTTttSv#',
  '.#vTTTTTgTTTdSS#.',
  '.#vSTTTgggTddSS#.',
  '..#vSTtTgTddSS#..',
  '...#vSTtgddSS#...',
  '....#vSTgdSS#....',
  '.....#vSgSS#.....',
  '......#vSS#......',
  '.......###.......',
];
const orcShield = [
  '......#####......',
  '...###hmmmv###...',
  '..#hhmmmvvvvvv#..',
  '.#hmmvvvmmvvvvS#.',
  '.#mvSSvtttvSSvS#.',
  '#mvSvTttLttTSvvS#',
  '#mvvTttLhLttTvSS#',
  '#hvTttgLhLgttTSv#',
  '#mvTtgggggggtTSS#',
  '#vvTttuggguttTSS#',
  '#vvvTttuguTTdSvS#',
  '.#SvvTttgTTdSvS#.',
  '.#SvvTttTddSvvS#.',
  '..#SvvTdddSvvS#..',
  '...#SvvmvSvvS#...',
  '....#SvvmvSS#....',
  '.....#SvvSS#.....',
  '......#####......',
];

const shoulder = [
  '...#####...',
  '..#hhGmv#..',
  '.#hhmmvvS#.',
  '#hmvvvvvvS#',
  '#GGggGgggu#',
  '.#LtttTdS#.',
  '..#TTTdS#..',
  '...#####...',
];
const heavyShoulder = [
  '....#######....',
  '..##hhGmmvv##..',
  '.#hhhmmmvvvvS#.',
  '#hmhmmmmvvvvvS#',
  '#mmvvvvvvvvvSS#',
  '#GGggGggGggguu#',
  '#gLtttttttTtdg#',
  '.#gtTTTTTTddg#.',
  '..#uuuuuuuuu#..',
  '...#########...',
];
const orcShoulder = [
  '...##....##....',
  '...#h#..#m#....',
  '..#hm###hm##...',
  '.#hmvSvvmvvS#..',
  '#hvmmmvmmvvSS#.',
  '#mvvvvvvvSvvSS#',
  '#vSgttttttdSSv#',
  '.#mvTtttTdSvv#.',
  '..#mvtttdSvv#..',
  '...#########...',
];
const visor = [
  '#mvvvvvvvvvvvvS#',
  '#v###########vS#',
  '#S#hL####Lh##Sv#',
  '.#mmmvvvvvvvvS#.',
  '.#hmmvmvmvmvvS#.',
  '..#mmvmvmvmvS#..',
  '...#mmvvvvvS#...',
  '....#######.....',
];
const visorSide = [
  'mvvvvvvvvvv#',
  'vv#######Sv#',
  'vS###Lh##Sv#',
  'hmvvvvvvmv#.',
  'mmvvmvmvvS#.',
  'mmvvmvmvS#..',
  '#mvvmvvS#...',
  '.######.....',
];
const skull = [
  '.hGGGGGGGGG.',
  'hGGGGGGGGGou',
  'G###GGG###ou',
  'G#tL#G#Lt#ou',
  'G###GGG###ou',
  '.GGGG#GGGGu.',
  '..GoGGGGoG..',
  '..G#G#G#G...',
];
const skullSide = [
  'hGGGGGGGG.',
  'GGGGGGGGGo',
  'GGGGG###Go',
  'oGGG#tL##o',
  'ooGGG###Go',
  '.oGGGGG#GG',
  '...GoGGGG.',
  '....G#G#G.',
];

export function drawChessCrest(stamp,head,role,team) {
  const original=(team.monster?monster:team.undead?relic:steel)[role];
  // Screen-space bevel glints are deliberately on existing solid cells:
  // every turning angle retains a polished outer rim without silhouette drift.
  const rows=original.map((row,y)=>{
    if(team.monster&&'nbr'.includes(role))return y<original.length-2&&y%2===1?row.replace(/[mgv]/,key=>key==='g'?'G':'h'):row;
    // Left-facing bevel, middle metal facets, dark edge. Team enamel remains.
    return [...row].map((key,x)=>key==='m'&&x<row.length*.38?'h':key==='g'&&x<row.length*.45?'G':key==='m'&&x>row.length*.76?'v':key).join('');
  });
  stamp(rows,head.x-(rows[0].length>>1),head.y-rows.length-1,1);
}

const rankPlate={
 p:['.hmmmv.','mmgtTmv','vmgLgvv','.vgggv.','..vvv..'],
 n:['.hmmmmmvv.','hmgggggmvS','mvgLtTgvvS','vvmgggmvSS','.vvmmmvvS.','..ggGgg...'],
 b:['..hGg..','.mgLgv.','mgtLtTv','vggGggv','.vgtgv.','..v.v..'],
 r:['.hmmmmmmmmvv.','hmghmhmhmgmvS','mvgmggGggmgvS','mvvgtLtTgvvvS','mhmvggggvmhvS','.vvmmmmmmvvS.','..ggggGgggg..'],
 q:['..hgGgh..','.ggLtTgg.','vgtLhLtgv','.vggGggv.','..g.T.g..'],
 k:['.hggGggmv.','hgLtTLtgmv','gttLhLtTgv','.gggGgggv.','..hgGgv...']
};
const rankBack={
 p:['.m...m.','..g.g..','...G...','..g.g..','.v...v.'],
 n:['.m.....m.','..g...g..','...gGg...','..g...g..','.v.....v.'],
 b:['..gLg..','..gtg..','...g...','..ggg..'],
 r:['.hmmmmmmmvv.','mmvgmmmgvvS','mvvgtLtgvvS','mvvggGggvvS','.vvvvvvvvS.'],
 q:['..ggg..','.gLtg..','..gtg..','...g...'],
 k:['.gggGggg.','..gLtTg..','..ggGgg..','...g.g...']
};
// Each rank now has a full material plane instead of a tiny decorative brooch.
// These are authored pixel plates attached to the animated torso and clipped
// to a narrower profile; the original Monster rider/seer/golem work is untouched.
const rankPlateMajor={
 p:['..hhhhhhh..','.hmmmmmmmv.','hmmggggmmvS','hmggtTggmvS','vmgtLLtgmvS','vmgttTtgmvS','.vmgggmvvS.','..vvmmvvS..','...ggggg...'],
 n:['..hhhhhhhhh..','.hmmmmmmmmvv.','hmmmgGGgmmmvv','hmmggtttggmvv','vmggtLtTggmvS','vmggttttggmvS','vmhmmggmmvmvS','.vmhmhmmvmvS.','..vvvvvvvvS..','....ggggg....'],
 b:['..gGGGGGg..','.gghHHhggg.','ggtLLLLTggg','gttgLLgtTgg','gtttggttTgg','.gtttTtTgg.','.vgtttTgvv.','..ggGgggv..','...g.L.g...'],
 r:['..hhhhhhhhhhh..','.hmmmmmmmmmmvv.','hmmGgggggggmmvS','hmgttLLtttggmvS','vmgtLLhLtTggmvS','vmgttLttTTggmvS','vmhggggggghmmvS','.vmhmmhmhmmvvS.','..vmvvvvvvvS...','...gggGgggg....'],
 q:['..gGGGGGg..','.gGhhhhhgg.','ggttLLTtggg','gttgLLgTTgg','gttttLtTTgg','.gttLtTtgg.','.ggggGgggv.','..gttTTgv..','...g.L.g...'],
 k:['..gGGGGGgg..','.gGhhhHhggg.','gGgtLttTgggv','ggtLgGGtTggv','ggtLghgtTggv','.ggtLtTTggv.','.ggggGgggvv.','..ghggghgv..','...gggggg...']
};
const rankBackMajor={
 p:['..hhhhhhh..','.hmmmmmmvv.','hmmvvvvmmvS','hmvvvvvvmvS','vmhggggmmvS','vmgtTtgmvvS','.vmgggmvvS.','..vvvvvvS..'],
 n:['..hhhhhhhhh..','.hmmmmmmmmvv.','hmvggggggmvvS','vmgttLLtgmvvS','vmgttttTgmvvS','vmgttttTgmvvS','.vmggggggvvS.','..vvvvvvvvS..'],
 b:['..gGGGGGg..','.gttttttgg.','gtttLLttTgg','gttLggLtTgg','gtttggttTgg','.gtttTtTgg.','..ggGgggv..','...g..g....'],
 r:['..hhhhhhhhhhh..','.hmmmmmmmmmmvv.','hmmggggggggmmvS','hmmgtLLtgggmvvS','vmgtLhLtTggmvvS','vmgtLLtTTggmvvS','vmhggggggghmvvS','.vmhmmhmhmmvvS.','..vvvvvvvvvvS..'],
 q:['..gGGGGGg..','.gttttttgg.','gtttLLTTggg','gttLgLgTTgg','gttLgLgTTgg','.gtttTtTgg.','..ggGgggv..','...g..g....'],
 k:['..gGGGGGgg..','.gtttttttgg.','gtttLLtTTggv','gttLgLgTTggv','gttLgLgTTggv','.gtttLtTTgv.','.ggggGggggv.','..gggggggv..']
};
const undeadChest={
 p:['..mmmvmmv..','.mvvgggvvS.','mvG...GvvS','vG.hh.GvSS','vG.hG.GvSS','.vG...GvS.','..ggggg...'],
 n:['..hmmmmmvv..','.mvGgggGvvS.','mvG.hG.GvvSS','vG..hG..GvSS','vG..hG..GvSS','.vG.hG.GvvS.','..ggggggg...'],
 b:['..ggGGGgg..','.gttLLLLgg.','gtttggTTggv','gttLggLTggv','gttttltTggv','.gtttTTTgv.','..gGGGggv..'],
 q:['..ggGGGgg..','.gttLLLLgg.','gttgtgTTggv','gttLggLTggv','gttttLtTggv','.gtttTTTgv.','..gGGGggv..'],
 k:['..mmGGGmm..','.mggLttggm.','mgLgggLtgmv','mgLgGGgTgmv','mgLgGGgTgmv','.mggLttggv.','..gGGGggv..']
};
export function drawChessRankArmor(stamp,chest,role,team,direction){
 const back=direction>=3&&direction<=5,profile=direction===2||direction===6;
 let rows=team.monster&&'nbr'.includes(role)
   ?(back?rankBack:rankPlate)[role]
   :team.undead&&!back&&role!=='r'?undeadChest[role]:(back?rankBackMajor:rankPlateMajor)[role];
 if(!rows)return;
 // An exposed skeleton keeps its ribcage visible; aged bronze stays a trim,
 // not a new opaque torso over the bone guard.
 if(team.undead&&role==='r'&&!back)rows=['.h...h...h.','..g..G..g..','...g...g...'];
 if(profile){const n=team.monster&&'nbr'.includes(role)?(role==='r'?7:5):role==='r'?10:7;rows=rows.map(row=>row.slice(Math.max(0,(row.length-n)>>1),Math.max(0,(row.length-n)>>1)+n));}
 stamp(rows,chest.x-(rows[0].length>>1)+(profile?(direction===2?-1:1):0),chest.y+(team.monster&&'nbr'.includes(role)?1:0),1);
}

export function drawChessFaceplate(stamp,face,side,profile,undead){
  const rows=undead?(profile?skullSide:skull):(profile?visorSide:visor);
  const x=face.x-(rows[0].length>>1);
  stamp(rows,x,face.y-3,1,profile&&side<0);
}

export function drawChessShield(stamp,hand,role,team,direction){
  const heavy=role==='r';
  const front=heavy?(team.monster?orcShield:team.undead?cryptShield:towerShield):
    team.undead?skullShield:shield;
  const {rows,face}=chessShieldView(front,direction,team.undead||team.monster?['m','v']:['G','g']);
  // Heavy shields still sit outside the same gauntlet; turn that offset with
  // the actual rig rather than popping between two offsets on camera turns.
  const shift=heavy?Math.round(-3*Math.cos(direction*Math.PI/4)):0;
  stamp(rows,hand.x-(rows[0].length>>1)+shift,hand.y-(rows.length>>1),1);
}

export function drawChessPauldron(stamp,joint,heavy,monster){
  const rows=heavy?(monster?orcShoulder:heavyShoulder):shoulder;
  stamp(rows,joint.x-(rows[0].length>>1),joint.y-(rows.length>>1),1);
}
