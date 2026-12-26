const EMPTY=Object.freeze({gamesWon:0,gamesLost:0,gamesStarted:0,gamesCompleted:0,snitchesCaught:0,
 bludgerHits:0,goals:0,snitchesStolen:0,distanceFlown:0,lastStartedRound:0,lastFinishedRound:0});

export const QUIDDITCH_CUP_TIERS=Object.freeze([
 {id:'quidditch_cup_3',wins:3,name:'First Quidditch Cup',speed:.05,dash:.30,ink:'#c99b45',
  line:'Madam Hooch saved this first cup for a player who kept coming back to the pitch.'},
 {id:'quidditch_cup_10',wins:10,name:'Silver Snitch Cup',speed:.02,dash:.10,ink:'#c6d0d1',
  line:'Its silver Snitch seems to lean toward open sky. A patient hand makes a quicker flight.'},
 {id:'quidditch_cup_25',wins:25,name:'Emerald Keeper Cup',speed:.03,dash:.10,ink:'#70a47a',
  line:'A green enamel shield honours the fliers who hold their nerve around the hoops.'},
 {id:'quidditch_cup_50',wins:50,name:'Star Seeker Cup',speed:.03,dash:.10,ink:'#d4b970',
  line:'Tiny stars wheel around its stem whenever a Seeker turns toward the Snitch.'},
 {id:'quidditch_cup_100',wins:100,name:'Grand Champion’s Cup',speed:.05,dash:.20,ink:'#dbb663',
  line:'A hundred wins have left a warm gleam in the gold. Even the wind seems to give it room.'},
]);

export function quidditchRecord(player){
 return player?.quidditchRecord||EMPTY;
}

export function carriedQuidditchCupBonuses(player){
 const types=[...(player?.inventory||[]).map(item=>item?.type),player?.equipment?.hand1,player?.equipment?.hand2];
 return types.reduce((bonus,type)=>{
  const cup=QUIDDITCH_CUP_TIERS.find(tier=>tier.id===type);
  if(cup){bonus.speed+=cup.speed;bonus.dash+=cup.dash;}
  return bonus;
 },{speed:0,dash:0});
}

export function hasHeldQuidditchCup(player){
 return [player?.equipment?.hand1,player?.equipment?.hand2].some(type=>QUIDDITCH_CUP_TIERS.some(cup=>cup.id===type));
}

export function quidditchCupReaction(player,view){
 const id=player?.ui?.hogwartsResident||player?.ui?.alleyResidentId||player?.ui?.alleyResident;
 if(!view||!hasHeldQuidditchCup(player))return view;
 const eligible=new Set(['harry_potter','hermione_granger','ron_weasley','neville_longbottom','luna_lovegood','ginny_weasley',
  'draco_malfoy','minerva_mcgonagall','filius_flitwick','pomona_sprout','remus_lupin','albus_dumbledore','rubeus_hagrid',
  'fred','george','lee']);
 const resident=String(id||player?.ui?.npcId||'').replace(/^hogwarts:/,'');
 if(!eligible.has(resident))return view;
 if(player.ui.quidditchCupReaction){
  view.text=({
   harry_potter:'That’s a fine record. Catching the Snitch is one thing; flying it home with everyone after you is another.',
   hermione_granger:'An excellent record. I wonder whether the old cup remembers every match, or only the winning moment.',
   ron_weasley:'Blimey, that’s a lot of wins! I knew Quidditch trophies were heavy, but yours looks properly earned.',
   neville_longbottom:'You won all those matches? I’d like to see how you turn around the hoops sometime.',
   luna_lovegood:'The little Snitch on that cup looks as if it remembers the chase. I think it likes you.',
   ginny_weasley:'Brilliant flying. You must have kept your head even when the Bludgers came close.',
   draco_malfoy:'A fine collection, I suppose. Let’s see whether you can keep winning when someone actually gives you a challenge.',
   minerva_mcgonagall:'A commendable record. Do remember that good sportsmanship is part of every match.',
   filius_flitwick:'Splendid flying! The little glimmer in the engraving is a charm of quite admirable precision.',
   pomona_sprout:'You’ve been busy on that broom. I hope the pitch grass survived all those landings.',
   remus_lupin:'You’ve learned to keep your balance under pressure. That serves a flier well.',
   albus_dumbledore:'A remarkable run of matches. The best prize is often the company one finds along the way.',
   rubeus_hagrid:'Yeh won all those games? That broom must be proud of yeh. Mind the gold don’t get muddy.',
   fred:'That cup’s got a nice shine. We could make one that squeaks when the other team scores.',
   george:'Or one that congratulates you loudly enough to wake the whole stand.',
   lee:'That’s a proper record! I’d have called half those wins from the commentary box myself.',
  })[resident]||'That is an impressive Quidditch record. You have earned every gleaming edge of that cup.';
  view.choices=[{label:'Put the cup away.',action:'quidditch-cup:reaction-back'}];
  return view;
 }
 view.choices=[...(view.choices||[])];
 view.choices.unshift({label:'Show them your Quidditch Cup.',action:'quidditch-cup:reaction'});
 return view;
}

export function earnedQuidditchCups(player){
 const won=quidditchRecord(player).gamesWon||0,claimed=new Set(player?.quidditchCupsClaimed||[]);
 return QUIDDITCH_CUP_TIERS.filter(cup=>won>=cup.wins&&!claimed.has(cup.id));
}

export function addQuidditchFlight(player,distance,inMatch=true){
 if(!(distance>0)||!Number.isFinite(distance))return;
 const stats=player.quidditchRecord??={...EMPTY};
 // Older records stored only a total. Exclude practice from the average going forward.
 stats.matchDistance??=stats.gamesStarted?stats.distanceFlown:0;
 if(inMatch)stats.matchDistance+=distance;
 stats.distanceFlown+=distance;
}

export function recordQuidditchEvent(game,match,event){
 const players=game.players||[];
 if(event.type==='open')for(const player of players){
  const stats=player.quidditchRecord??={...EMPTY};
  const roundKey=`${match.sessionId??match.seed}:${match.round}`;
  if(stats.lastStartedRound===roundKey)continue;
  stats.lastStartedRound=roundKey;
  stats.gamesStarted++;
 }
 const player=players.find(p=>String(p.id)===String(event.playerId));
 if(player){
  const stats=player.quidditchRecord??={...EMPTY};
  if(event.type==='snitch-caught')stats.snitchesCaught++;
  else if(event.type==='snitch-stolen')stats.snitchesStolen++;
  else if(event.type==='stagger')stats.bludgerHits++;
  else if(event.type==='goal')stats.goals++;
 }
 if(event.type==='finish')for(const participant of players){
  const stats=participant.quidditchRecord??={...EMPTY};
  const roundKey=`${match.sessionId??match.seed}:${match.round}`;
  if(stats.lastFinishedRound===roundKey)continue;
  stats.lastFinishedRound=roundKey;
  stats.gamesCompleted++;
  const team=match.teamAssignments?.[String(participant.id)]||participant.team;
  if(match.winner==='tie')continue;
  else if(team===match.winner)stats.gamesWon++;
  else stats.gamesLost++;
 }
}

export function quidditchBoardAction(player,action){
 const ui=player.ui;
 if(!ui?.quidditchBoard)return false;
 if(action==='close'){player.ui=null;return true;}
 if(action==='panel:record'){ui.tab='record';ui.selection=0;return true;}
 if(action==='panel:posts'){ui.tab='posts';ui.selection=1;return true;}
 if(['next','down','prev','up'].includes(action)){
  ui.selection=(ui.selection===1?0:1);
  ui.tab=ui.selection?'posts':'record';
  return true;
 }
 if(action==='panel'||action==='use'){
  ui.tab=ui.selection?'posts':'record';
  return true;
 }
 return true;
}
