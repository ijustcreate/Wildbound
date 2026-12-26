// Slots are the original back rank followed by the pawn rank, from file a to h.
// Keep this order stable. A slot stays with its owner through promotion and revival.
export const ranks='rnbqkbnrpppppppp';
const cast={
  w:[
    ['Bastion','Sentinel','Shields up. Clear the lane.','Stand behind me!'],
    ['Dame Rowan','Daredevil','Over the hedge, Bramble!','Bet we can jump that too.'],
    ['Briar','Herbalist','I grew this wand from seed.','Thorns, weave me a wall!'],
    ['Elowen','Diplomat','Shall we discuss surrender?','My offer just expired.'],
    ['Alder','Guardian','Every pawn comes home.','To me, my guard!'],
    ['Finch','Stargazer','The stars line up this way.','That omen was for me?'],
    ['Sir Moss','Gentle soul','Easy, Fern. Mind the flowers.','Leave my horse out of it!'],
    ['Flint','Mason','Built this wall myself.','Mortar’s still wet!'],
    ['Tansy','Gardener','I plant a seed at every stop.','Mind my seedlings!','Time to water the beans.'],
    ['Kit','Scout','I saw tracks two tiles over.','Fresh tracks. Very fresh.','I’ll check the map.'],
    ['Pip','Dreamer','Think a crown would suit me?','I haven’t been knighted yet!','Just resting my royal feet.'],
    ['Nell','Cook','Soup’s on when we get back.','That pot lid’s my shield!','Time for a taste test.'],
    ['Dash','Racer','Last one there feeds the horses!','Catch me if you can!','One lap. Then I’m back.'],
    ['Bram','Poet','A step, a rhyme, a little time.','What rhymes with duck?','Still working on verse two.'],
    ['Wren','Lookout','I can hear a buckle creak.','Left flank! I heard it!','Quiet. I’m listening.'],
    ['Otis','Collector','Found a lucky button here.','Button, do your thing!','Where did that button go?']
  ],
  b:[
    ['Grimwall','Veteran','I remember every siege.','I’ve held worse odds.'],
    ['Sir Ash','Tracker','My mare remembers the way.','She smells an ambush.'],
    ['Morrow','Oracle','I saw this move last winter.','So this is how it starts.'],
    ['Vesper','Schemer','Even shadows take my orders.','Right into my trap.'],
    ['Hollowthorn','Tyrant','This whole field owes me rent.','Who dares touch my crown?'],
    ['Sable','Alchemist','One drop should be enough.','Make that two drops.'],
    ['Rooke','Boaster','We cleared a river once!','Watch this. No reins!'],
    ['Anvil','Smith','I forge my own battering rams.','Come test the temper!'],
    ['Rattle','Drummer','Hear that? Marching time.','Double time!','Give me four beats.'],
    ['Moth','Night owl','I follow the lanterns.','Who put out the light?','Wake me at dusk.'],
    ['Clink','Gambler','Two coins says I get through.','I’ll double the stakes.','Counting my winnings.'],
    ['Thistle','Prankster','I tied their laces together.','They’ve found the knot!','I need more string.'],
    ['Nib','Scribe','I’m keeping score in ink.','Who spilled my ink?','Let this page dry.'],
    ['Grit','Stubborn','I liked this square. It’s mine.','Try and move me.','I’m staying right here.'],
    ['Echo','Mimic','Your move. Your move.','Help! Help!','Wait for it. Wait for it.'],
    ['Cinder','Firebug','Got a spark to spare?','Now we’re cooking!','Just embers for a turn.']
  ]
};

export function persona(side,slot,wave=0){
  const [name,trait,quote,danger,tired]=cast[side][slot];
  return {name:side==='b'&&wave?name+' '+(wave+1):name,trait,quote,danger,tired};
}

export function originalSlot(game,square){
  // Reverse only the inspected piece's path, including the rook's castle.
  for(let i=game.cursor-1;i>=0;i--){
    const move=game.moves[i];
    if(move.to===square)square=move.from;
    else if(move.towerTo===square)square=move.tower;
  }
  return (square&7)+([1,6].includes(square>>3)?8:0);
}
