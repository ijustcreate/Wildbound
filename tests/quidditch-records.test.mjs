import test from 'node:test';
import assert from 'node:assert/strict';
import {
 QUIDDITCH_CUP_TIERS,addQuidditchFlight,carriedQuidditchCupBonuses,earnedQuidditchCups,
 hasHeldQuidditchCup,quidditchBoardAction,quidditchCupReaction,recordQuidditchEvent,
} from '../src/quidditch-records.mjs';

test('pitch records track unique match starts, finishes, player events and flight distance',()=>{
 const player={id:7,team:'gold'},opponent={id:8,team:'violet'},game={players:[player,opponent]};
 const match={sessionId:3,round:1,teamAssignments:{7:'gold',8:'violet'},winner:'gold'};
 recordQuidditchEvent(game,match,{type:'open'});recordQuidditchEvent(game,match,{type:'open'});
 recordQuidditchEvent(game,match,{type:'goal',playerId:'7'});
 recordQuidditchEvent(game,match,{type:'snitch-caught',playerId:'7'});
 recordQuidditchEvent(game,match,{type:'snitch-stolen',playerId:'7'});
 recordQuidditchEvent(game,match,{type:'stagger',playerId:'7'});
 addQuidditchFlight(player,18.5);addQuidditchFlight(player,11.5);
 recordQuidditchEvent(game,match,{type:'finish'});recordQuidditchEvent(game,match,{type:'finish'});
 assert.deepEqual(player.quidditchRecord,{gamesWon:1,gamesLost:0,gamesStarted:1,gamesCompleted:1,snitchesCaught:1,
  bludgerHits:1,goals:1,snitchesStolen:1,matchDistance:30,distanceFlown:30,lastStartedRound:'3:1',lastFinishedRound:'3:1'});
 addQuidditchFlight(player,12,false);
 assert.equal(player.quidditchRecord.distanceFlown,42);
 assert.equal(player.quidditchRecord.matchDistance,30);
 assert.equal(opponent.quidditchRecord.gamesLost,1);
});

test('each trophy tier unlocks once and carried or held cups apply their listed benefits',()=>{
 const player={quidditchRecord:{gamesWon:25},inventory:[],equipment:{}};
 assert.deepEqual(earnedQuidditchCups(player).map(cup=>cup.wins),[3,10,25]);
 player.inventory=QUIDDITCH_CUP_TIERS.slice(0,3).map(cup=>({type:cup.id,qty:1}));
 const expected=QUIDDITCH_CUP_TIERS.slice(0,3).reduce((sum,cup)=>({speed:sum.speed+cup.speed,dash:sum.dash+cup.dash}),{speed:0,dash:0});
 assert.deepEqual(carriedQuidditchCupBonuses(player),expected);
 player.equipment.hand1=QUIDDITCH_CUP_TIERS[0].id;
 assert.equal(hasHeldQuidditchCup(player),true);
 assert.deepEqual(earnedQuidditchCups({...player,quidditchCupsClaimed:[...QUIDDITCH_CUP_TIERS.slice(0,3).map(cup=>cup.id)]}),[]);
});

test('board tabs respond to controller actions and held cups add character-specific dialogue',()=>{
 const player={ui:{quidditchBoard:true,tab:'record',selection:0},equipment:{hand1:'quidditch_cup_3'}};
 assert.equal(quidditchBoardAction(player,'down'),true);
 assert.equal(player.ui.tab,'posts');
 const view={text:'Hello.',choices:[{label:'Goodbye',action:'close'}]};
 assert.equal(quidditchCupReaction({...player,ui:{hogwartsResident:'draco_malfoy'}},view).choices[0].action,'quidditch-cup:reaction');
 const jealous=quidditchCupReaction({...player,ui:{hogwartsResident:'draco_malfoy',quidditchCupReaction:true}},{text:'',choices:[]});
 assert.match(jealous.text,/challenge/);
});
