import {trainWorld} from './train-track.mjs';
import {trainInterior} from './train-design.mjs';
import {TRAIN_SEAT_HEIGHT} from './train-surfaces.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {NORTHERN_AQUARIUM,NORTHERN_RAIL_SUSPENSION} from './northern-rail-layout.mjs';

export const NORTHERN_CABOOSE_PASSENGERS=Object.freeze([
 {id:'jasper',name:'Dimitri',style:'jasper',seat:0,
  appearance:{skin:'#d9a879',hair:'waves',hairColor:'#70452d',shirt:'#eee1c9',pants:'#514237',shoes:'#403831',eyeColor:'#596b60'},
  lines:{rolling:['The rails sing a different note through every woodland.','I saved you the window seat with the best view.'],bridge:['That bridge is longer than it looked from the platform.','The cables sway, but the track feels steady beneath us.'],reef:['There—silver fish just under the glass!','I have never seen a whole reef pass by from a train.'],stop:['I could sit here all afternoon and watch the travelers.','A little stop is welcome. My legs needed a stretch.']}},
 {id:'anya',name:'Anya',style:'anya',seat:0,
  appearance:{skin:'#f0c29a',hair:'waves',hairColor:'#a34224',shirt:'#e8b83d',pants:'#7c542c',shoes:'#70452e',eyeColor:'#638070'},
  lines:{rolling:['Pooka, stay close while the train is moving.','The next station looks lovely through these windows.'],bridge:['Look how the bridge cables frame the mountains.','Pooka, sit. We are guests aboard.'],reef:['The whole sea is glowing blue down here.','Stay beside me, Pooka. The fish are not toys.'],stop:['Let us wait until the train is still before we move.','I think Pooka has made a friend of everyone in this caboose.']}},
 {id:'pip',name:'Pooka',kind:'puppy',seat:null,
  lines:{rolling:['Yip! I can smell the woods!','Woof! Is that our next stop?'],bridge:['Ruff! The bridge goes all the way across!','Yip-yip! I like the wind up here!'],reef:['Arf! Fish! So many fish!','Ruff? They are on the other side of the glass!'],stop:['Sniff, sniff. New platform!','Woof! Are we going for a walk?']}},
 {id:'brindle',name:'Vlad',style:'brindle',seat:1,
  appearance:{skin:'#d4a477',hair:'crop',hairColor:'#665044',shirt:'#bd8a35',pants:'#534052',shoes:'#41372f',eyeColor:'#526c65'},
  lines:{rolling:['A proper caboose makes every mile feel civilized.','I wonder which mainland station is our next call.'],bridge:['The old stone piers are beautifully made.','A fine bridge should be admired from a comfortable seat.'],reef:['I shall never get used to a railway under the sea.','Those lanterns make the glass tunnel look like a ballroom.'],stop:['Time for tea before we set off again.','A short pause, then onward through the Wild Lands.']}}
]);

export function northernTrainBehavior(t,car){
 if(car?.x>=NORTHERN_AQUARIUM.left-40&&car.x<=NORTHERN_AQUARIUM.right+40&&car.y>=NORTHERN_AQUARIUM.top-40&&car.y<=NORTHERN_AQUARIUM.bottom+40)return 'reef';
 if(car?.x>=NORTHERN_RAIL_SUSPENSION.bounds.left&&car.x<=NORTHERN_RAIL_SUSPENSION.bounds.right&&car.y>=NORTHERN_RAIL_SUSPENSION.bounds.top&&car.y<=NORTHERN_RAIL_SUSPENSION.bounds.bottom)return 'bridge';
 return (t.speed||0)<3?'stop':'rolling';
}

export function northernCabooseCast(g,cs){
 const t=g.trainTest,car=cs.find(c=>c.kind==='caboose');if(!car)return [];
 const seats=trainInterior(t.design,car).filter(o=>o.kind==='seat'),stage=northernTrainBehavior(t,car);
 const localById={
  jasper:{x:(seats[0]?.x??-25)-22,y:(seats[0]?.y??-28)+2},
  anya:{x:(seats[0]?.x??-25)+22,y:(seats[0]?.y??-28)+2},
  brindle:{x:seats[1]?.x??-25,y:seats[1]?.y??28},
  pip:{x:stage==='stop'?63:stage==='reef'?72:67,y:stage==='bridge'?-2:stage==='reef'?10:20},
 };
 const seatHeight=TRAIN_SEAT_HEIGHT+2-TRAIN_SEATED_PELVIS_HEIGHT*52/48;
 return NORTHERN_CABOOSE_PASSENGERS.map((person,index)=>{
  const local=localById[person.id],seat=person.seat==null?null:seats[person.seat];
  const q=trainWorld(car,local.x,local.y,seat?seatHeight:0),facing=(seat?.facing||0)*Math.PI/2+(stage==='stop'?Math.PI/2:0);
  const actor=person.kind==='puppy'?
   {id:'train-student:pip',name:person.name,kind:'train_puppy',hp:1,maxHp:1,isPlayer:true,neutral:true,
    x:q.x,y:q.y-20-q.z,faceX:Math.cos(car.a+facing),faceY:Math.sin(car.a+facing),trainPuppy:true,behavior:stage,
    animationAction:'idle',step:t.time*2,moving:stage==='rolling'||stage==='bridge'||stage==='reef'}:
   {id:'train-student:'+person.id,name:person.name,kind:'player',sprite:'player',hp:1,maxHp:1,isPlayer:true,
    faction:'neutral',invincible:true,unattackable:true,x:q.x,y:q.y-20-q.z,faceX:Math.cos(car.a+facing),faceY:Math.sin(car.a+facing),
    animationAction:'train_sit',moving:false,step:t.time*2+index*1.7,equipment:{},appearance:person.appearance,
    trainPassengerStyle:person.style,trainPassengerBehavior:stage};
  const seatId=seat?car.id+':'+seat.id:undefined;
  return {...person,local,seatHeight:seat?seatHeight:0,car,room:{left:-car.length/2+8,right:car.length/2-8,roomEdgeY:car.width/2-8},seatId,
   ride:{car:car.index,x:local.x,y:local.y,...(seat?{seat:seatId,facing}: {})},actor,
   lines:person.lines[stage]||person.lines.rolling};
 });
}

const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
export function drawNorthernTrainPuppy(c,actor,time,size=34){
 const scale=size/48,wag=Math.round(Math.sin(time*11)*2),step=actor.behavior==='rolling'||actor.behavior==='bridge'?Math.round(Math.sin(time*12)*1):0;
 c.save();c.translate(Math.round(actor.x),Math.round(actor.y));c.scale(scale,scale);
 pixel(c,-10,-1,20,3,'#192b294e');
 pixel(c,-8,-15,13,8,'#5b534e');pixel(c,-6,-16,10,7,'#766a61');pixel(c,-4,-12,8,4,'#d7c7a9');
 pixel(c,3,-21,10,9,'#71675f');pixel(c,5,-22,6,2,'#88796d');pixel(c,5,-19,6,5,'#ded0b4');
 pixel(c,2,-19,3,7,'#514943');pixel(c,10,-19,3,7,'#514943');pixel(c,7,-17,1,1,'#282b2c');pixel(c,11,-17,1,1,'#282b2c');
 pixel(c,12,-16,2,2,'#282b2c');pixel(c,8,-14,4,1,'#654d48');
 pixel(c,-12,-17,4,2,'#766a61');pixel(c,-15,-19+wag,3,3,'#8b7867');pixel(c,-17,-22+wag,3,3,'#a18b72');
 pixel(c,-7,-8,3,7+step,'#675c53');pixel(c,-1,-8,3,7-step,'#675c53');pixel(c,4,-8,3,7-step,'#675c53');pixel(c,9,-8,3,7+step,'#675c53');
 pixel(c,-5,-12,7,2,'#a64d42');pixel(c,0,-12,2,2,'#d4ae60');
 c.restore();
}
