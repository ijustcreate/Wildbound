import {persona,ranks} from './wildbound-chess-roster.mjs';
import {drawSoldier,teamColors} from './wildbound-chess-armies.mjs';

const roles={p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'};
const coven={p:'Spirit',r:'Sentry',b:'Archer',n:'Duelist',q:'Matriarch',k:'Elder'};
const covenLines={
 w:['My watch ends at dawn.','Two blades. One last dance.','I fletch my arrows with thorns.','Swear your oath under the moon.','I remember the first stars.','I aim by starlight.','I cut only what binds us.','My armor bears the old seal.',
    'I tend the ghost orchids.','I scout through the mist.','Do spirits dream of crowns?','I stir the midnight brew.',
    'Race you to the veil!','A ghost, a rhyme, a borrowed time.','Even shadows make a sound.','I collect lost wishes.'],
 b:['I stood guard here a century.','My blades know your scent.','I saw where this arrow lands.','Every secret has its price.','The oldest spell is mine.','A drop of venom on each tip.','I can parry in my sleep.','I forged this plate in duskfire.',
    'I drum for the departed.','A lantern calls me home.','I bet my last breath once.','I haunt their shoelaces.',
    'I write names in the fog.','I refuse to fade.','Boo. Did you hear that? Boo.','One spark can wake the dead.']
};
const court={p:'Slime',n:'Wolf',b:'Imp',r:'Tarantula',q:'Panther',k:'Lion'};
const christmas={p:'Elf',n:'Elf rider',b:'Nutcracker',r:'Snowman',q:'Mrs. Claus',k:'Santa'};
const christmasLines={
  k:['I checked this list twice.','Where did I park the sleigh?'],
  q:['I saved you a gingerbread star.','Mind the hot tray!'],
  r:['I can hold this fort until spring.','Not the carrot!'],
  n:['My reindeer can clear that roof.','Up and over, quick!'],
  b:['One last patrol before midnight.','Form ranks!']
};
// Keep the same personality when a rider becomes a wolf or a mason spins silk.
const courtVoices={
  w:[
    ['Eight legs. One way through.','Stay behind my web!'],
    ['I can clear that hedge in one leap!','Bet I can jump that too.'],
    ['I grow fireflowers in the ash.','Thorns, catch fire!'],
    ['One little kiss for a truce?','My offer just expired.'],
    ['No cub gets left behind.','Pride, to me!'],
    ['My sparks follow the stars.','Was that my lucky star?'],
    ['Soft paws. Mind the flowers.','Keep away from my pack!'],
    ['I spun this bridge myself.','That silk is still wet!'],
    ['I leave a little moss behind.'],
    ['A trail of bubbles. Follow me!'],
    ['Could a slime wear a crown?',null,'Resting my royal jelly.'],
    ['Just a pinch of pond mint.'],
    ['Last blob there is a puddle!'],
    ['A hop, a rhyme, a blob of lime.'],
    ['I feel footsteps through the mud.'],
    ['I swallowed a lucky button.']
  ],
  b:[
    ['I spun webs through six sieges.'],
    ['I know that scent.','Ambush. Upwind.'],
    ['I read the future in the embers.'],
    ['Even shadows fall for me.'],
    ['Every roar here echoes mine.'],
    ['One spark in the right flask…'],
    ['I outran my own howl!','Watch me leap!'],
    ['My fangs can pierce steel.'],
    ['Bounce to the beat!'],
    ['I glow when the moon is out.'],
    ['Two coins inside me. Both lucky.'],
    ['I glued their boots together.','They found the slime!','More glue, please.'],
    ['I write with my own trail.'],
    ['I stick where I please.'],
    ['Blub blub. Blub blub.'],
    ['I fizz when I get excited.']
  ]
};
const creatures={p:'Goblin',n:'Orc rider',b:'Spore seer',r:'Golem',q:'Harpy',k:'Minotaur'};
const glyphs={
  rifle:['.........gy','........gyg','.......gyg.','......gwg..','....ggyg...','...gyggg...','.ggyg.g....','gyyg.......','.gg........'],
  bow:['..yy.......','..g.yy.....','..g...y.w..','..g....y.w.','ggyyyyyyyyw','..g....y.w.','..g...y.w..','..g.yy.....','..yy.......'],
  p:['......ggg..','.....gyg...','....gyg....','...gyggggg.','..gyyyyyg..','.gggggyg...','....gyg....','...gyg.....','..ggg......'],
  n:['.....g..g..','....gyggg..','...gyygygg.','..gyyyyyyg.','.gygggyyyg.','.gg..gyyyg.','....gyyyyg.','...gyyyyyg.','..gggggggg.'],
  b:['.......y...','......yyy..','.....yywyy.','......yyy..','.....g.y...','....g......','...g.......','..g........','.g.........'],
  r:['.ggggggggg.','.gyyygyyyg.','.gyyygyyyg.','.ggggwgggg.','.gyyygyyyg.','..gyygyyg..','...gygyg...','....gyg....','.....g.....'],
  q:['.....y.....','.y..gyg..y.','.gg.gyg.gg.','.gyggyggyg.','..gyyyyyg..','..gggwggg..','..gyyyyyg..','..ggggggg..','...........'],
  k:['.....g.....','...ggwgg...','.....g.....','.gg..y..gg.','.gygggggyg.','..gyyyyyg..','..gggwggg..','..gyyyyyg..','..ggggggg..']
};
const abilities={n:'Leap',b:'Wand',r:'Charge',q:'All lines',k:'Guard'};
export function unitProfile(piece,undead,endless,row,cooldown=0,slot,wave=0){
  const role=piece.toLowerCase(),white=piece===piece.toUpperCase();
  const person=persona(white?'w':'b',slot??ranks.indexOf(role),wave);
  let ability=abilities[role],unavailable=false;
  if(role==='p'){
    const used=!endless&&row!==(white?6:1);
    unavailable=used||cooldown>0;
    ability=used?'Used':cooldown?cooldown+' turn'+(cooldown===1?'':'s'):'Boost';
  }
  const range=endless?({q:10,b:7,r:7})[role]:null;
  const move={p:endless?'Move straight, capture diagonally in any direction':'Move forward, capture diagonally forward',
    n:'Jump two squares and one across',b:'Move diagonally',r:'Move straight',k:'One square in any direction',q:'Move straight or diagonally'}[role];
  return {...person,role,label:roles[role],quote:cooldown?person.tired:person.quote,ability,unavailable,range,white,endless,move};
}

// Patterns describe the movement rule. Board highlights handle blockers and check.
export function movementMark(info,x,y){
  const a=Math.abs(x),b=Math.abs(y),d=Math.max(a,b);
  if(!d)return 'unit';
  switch(info.role){
    case 'p':
      if(!info.endless&&Math.sign(y)!==(info.white?-1:1))return;
      if(a===1&&b===1)return 'take';
      if(a&&b)return;
      return d===1?'step':info.unavailable?'spent':'boost';
    case 'n':return a*b===2?'step':undefined;
    case 'k':return d===1?'step':undefined;
    case 'b':return a===b?'step':undefined;
    case 'r':return !a||!b?'step':undefined;
    case 'q':return !a||!b||a===b?'step':undefined;
  }
}
function pattern(canvas,info,turn){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,60,60);
  ctx.save();ctx.translate(30,30);ctx.rotate(turn*Math.PI/4);
  const stride=turn%2?8:11;
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
    const mark=movementMark(info,x,y);
    ctx.fillStyle=(x+y)&1?'#294742':'#365750';
    ctx.fillRect(x*stride-stride/2,y*stride-stride/2,stride-1,stride-1);
    if(!mark)continue;
    ctx.fillStyle={step:'#9adcff',take:'#ff9081',boost:'#ffcf52',spent:'#81918f',unit:'#fff3bc'}[mark];
    const r=mark==='unit'?stride*.39:stride*.26;
    ctx.fillRect(x*stride-r,y*stride-r,2*r,2*r);
  }
  ctx.restore();
}
function node(tag,cls,parent){
  const el=document.createElement(tag);
  el.className=cls;parent.append(el);return el;
}
export function unitCard(parent,endless=false){
  const slot=node('div','wb-unit-slot',parent);
  const card=node('div','wb-unit-card',slot);
  const portrait=node('canvas','wb-unit-face',card);
  portrait.width=portrait.height=96;
  const ctx=portrait.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const bio=node('div','wb-unit-bio',card),line=node('div','wb-unit-line',bio);
  const name=node('strong','',line),role=node('span','',line),quote=node('div','wb-unit-quote',bio);
  const diagram=node('canvas','wb-unit-map',card);
  diagram.width=diagram.height=60;
  const skill=node('div','wb-unit-skill',card),icon=node('canvas','',skill),label=node('span','',skill);
  icon.width=11;icon.height=9;
  const ink=icon.getContext('2d');
  card.hidden=true;
  let previous,frame;
  function show(piece,team,row,cooldown,turn,now,danger=false,slot,wave=0){
    if(!piece){card.hidden=true;return;}
    card.hidden=false;
    const key=[piece,team.color,team.regular,team.dyed,team.undead,team.monster,team.court,team.coven,team.christmas,row,cooldown,turn,danger,slot,wave].join('/');
    if(key!==previous){
      previous=key;frame=null;
      const info=unitProfile(piece,team.undead,endless,row,cooldown,slot,wave);
      const [dark,,light]=teamColors[team.color];
      card.style.setProperty('--unit-dark',dark);card.style.setProperty('--unit-light',light);
      const holiday=team.christmas&&christmas[info.role];
      const royal=holiday&&'kq'.includes(info.role);
      name.textContent=royal?holiday:info.name;
      const title=holiday||(team.coven?coven[info.role]:team.court?court[info.role]:team.monster?creatures[info.role]:info.trait);
      role.textContent=royal?info.label:info.label+' · '+title;
      role.title=holiday||info.trait;
      name.title=name.textContent+' · '+(royal?info.label:role.title);
      const voice=holiday?christmasLines[info.role]:team.court&&courtVoices[info.white?'w':'b'][slot??ranks.indexOf(info.role)];
      const covenLine=team.coven&&!danger&&!cooldown&&covenLines[info.white?'w':'b'][slot??ranks.indexOf(info.role)];
      const line=covenLine||voice?.[danger?1:cooldown?2:0]||(danger?info.danger:info.quote);
      quote.textContent='“'+line+'”';
      const shade=team.regular&&!team.dyed?'Original':team.color;
      const style=team.regular?'Regular set':holiday||team.coven||team.court||team.monster?title:team.undead?'Undead':'Medieval';
      portrait.setAttribute('aria-label',shade+' '+style+' '+info.label);
      pattern(diagram,info,turn);
      diagram.title=info.move+(info.role==='p'?'. Blue moves, red captures, gold boost.':'');
      diagram.setAttribute('aria-label',diagram.title);
      const ranged=info.role==='b'&&(holiday?'rifle':team.coven?'bow':null);
      label.textContent=info.range?'Range '+info.range:ranged==='rifle'?'Rifle':ranged?'Bow':info.ability;
      skill.classList.toggle('spent',info.unavailable);
      skill.title=info.role==='p'?(endless?'Boost two squares. Three turns to recharge.':'Two squares on the first move only.')+' '+info.ability:info.move;
      ink.clearRect(0,0,11,9);
      glyphs[ranged||info.role].forEach((line,y)=>[...line].forEach((pixel,x)=>{
        const color={g:'#f2a33b',y:'#ffe47c',w:'#fffcdf'}[pixel];
        if(color){ink.fillStyle=color;ink.fillRect(x,y,1,1);}
      }));
    }
    const idle=team.regular?0:Math.floor(now/145)%16;
    if(frame===idle)return;
    frame=idle;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,96,96);
    if(team.regular){
      ctx.translate(48,80);
      const scale=piece.toLowerCase()==='p'?4:3.5;
      ctx.scale(scale,scale);
      drawSoldier(ctx,{piece,x:0,y:0},team);
      return;
    }
    const knight=piece.toLowerCase()==='n';
    const roleId=piece.toLowerCase();
    const size=team.christmas?(knight?3:4):team.coven?4.5:team.court?({p:4,n:5.3,b:4,r:3.5,q:5.4,k:4.4})[roleId]:knight?3.8:team.monster?4.6:5.2;
    const feet=team.christmas?({p:101,n:88,b:110,r:106,q:112,k:118})[roleId]:team.coven?({p:105,n:104,b:109,r:107,q:132,k:130})[roleId]:team.court?({p:85,n:91,b:104,r:68,q:97,k:85})[roleId]:team.monster?({p:111,n:114,b:124,r:117,k:129,q:128})[roleId]:
      knight?114:'kq'.includes(roleId)?145:123;
    ctx.translate(48,feet);
    ctx.scale(size,size);
    drawSoldier(ctx,{piece,x:0,y:0,direction:knight&&!team.court&&!team.coven?7:0,idle:idle/16},team);
  }
  return {show};
}
