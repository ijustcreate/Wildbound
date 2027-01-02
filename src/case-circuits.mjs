import {museumExtras} from './museum-plan.mjs';

// Clockwise from the original entrance. Each letter marks both ends of a crossing.
export const circuits={
 harbor:{
  name:'FOG HARBOR',caption:'PILOT CHART',layers:['scooby-case-2','fog-freight','fog-beacon','fog-berth'],
  titles:['Old quay','Freight yard','Beacon station','Hidden berth'],
  passages:['Freight gate','Lamp pier','Tide steps','Ferry'],
  labels:[[[190,338,'Customs'],[452,186,'Oil line'],[643,131,'Winch'],[561,349,'East quay']],
   [[220,240,'Weigh house'],[440,333,'Bonded cargo'],[663,242,'Dispatch']],
   [[220,300,'Oil store'],[440,246,'Beacon'],[653,302,'Signal deck']],
   [[191,240,'Slipway'],[442,329,'Dry dock'],[666,240,'Ferry stop']]],
  beats:[
   ['rope','Sniff out the salt rope','Rope · west','Red cleat','White cleat',1,'Pip · tally clerk',
    'Crate 47 just sneezed. I tried to open it, but a rope under the west pile pulled it shut again.',
    'A wet loop slips out from under the pile. One strand of white wool is caught in the knot. Which cleat was it tied to?',
    'The lid jumps. Two crates marked 47 slide apart! A copper line runs from the false bottom to the beacon.',
    'The red rope rings the lunch bell. A gull answers. Try the white one.'],
   ['wick','Follow the lamp oil','Wick · east','Green shutter','Amber shutter',0,'Sal · lamplighter',
    'They say the diver comes when I turn my back. Help me check the oil by the east railing.',
    'The wick stains a paw green. Match the stain to a shutter and watch the water beneath the tower.',
    'The beacon goes dark. A green helmet rises in its place, still attached to the oil pipe. A ferry whistle sounds below.',
    'Amber lights up a flock of very annoyed gulls. Try the green shutter.'],
   ['hawser','Fetch the loose towline','Towline · west','Let it run','Haul in',1,'Kit · ferryman',
    'Nobody docks here anymore. Yet the west towline goes tight every night at twelve.',
    'A tug from the other end! Three sharp pulls, then two. Someone out in the fog wants a tow.',
    'An unlit boat glides out of the fog. Under its sail is a second cargo ticket stamped GULLWATCH. Take the ferry back.',
    'The rope starts slipping away! Your companion catches it again. Haul in.']
  ]
 },
 keep:{
  name:'GULLWATCH KEEP',caption:'STAGE PLAN',layers:['scooby-case-3','gull-costumes','gull-glass','gull-loft'],
  titles:['Auditorium','Costume rooms','Mirror gallery','Fly loft'],
  passages:['Wing door','Glass stair','Hoist','Stage lift'],
  labels:[[[438,183,'Main stage'],[212,316,'Wings'],[460,391,'Stalls'],[661,295,'Booth']],
   [[216,209,'Wardrobe'],[440,324,'Quick change'],[667,205,'Masks']],
   [[219,245,'Left glass'],[439,320,'Sight line'],[661,245,'Right glass']],
   [[205,247,'Counterweights'],[442,305,'Fly rail'],[652,247,'Lift house']]],
  beats:[
   ['chalk','Track the chalk dust','Chalk · east','Pull velvet','Pull silk',0,'Dot · dresser',
    'A cape walked in without an actor. I locked the door. Then somebody knocked from inside the costume rack.',
    'Velvet fuzz on a chalky paw. Somebody behind the drape taps three times. Which cord matches the fuzz?',
    'The curtain parts. A missing prompter steps out clutching two identical masks. “I only ordered one!”',
    'A silk scarf unrolls. And another. And another. Try velvet.'],
   ['echo','Listen for the hollow pane','Echo · west','Cover left','Cover right',1,'Ivo · glass cutter',
    'The phantom never casts a shadow. Ask your dog to listen at the west pane. Glass sings. Canvas thumps.',
    'A bark echoes on the left. On the right it lands with a dull thud. Which image is painted on cloth?',
    'The right phantom goes flat against the cloth. Its twin keeps bowing. A strip of canvas runs up to the fly loft.',
    'Your own reflection disappears. A phantom applauds politely. Cover the right pane.'],
   ['pedal','Pin the slipping foot pedal','Pedal · east','Lower scenery','Raise scenery',0,'Bess · fly captain',
    'I heard the deed box being dragged overhead. The east pedal keeps slipping. I need one more foot. A paw will do.',
    'The paw locks the ratchet. A wet signature drifts down from the rafters. How do we get a look at the rest?',
    'A whole wall descends. The island deeds are pinned to its back, every signature still wet. Ride the lift to the stage.',
    'The pulley knocks against the ceiling. The paper is up there already. Lower the scenery.']
  ]
 }
};
const plans=[
 [[85,175,219,287],[576,175,219,287],[280,263,320,150],[351,185,178,110],[155,414,565,54]],
 [[103,213,210,245],[566,213,211,245],[296,282,290,110],[346,143,187,174],[363,364,153,105]],
 [[80,180,242,279],[556,180,244,279],[298,264,282,182],[349,206,182,62]],
 [[92,133,232,328],[554,133,234,328],[304,235,275,142],[318,140,244,122],[304,401,271,60]],
 [[98,156,684,236],[100,369,203,96],[578,369,203,96],[361,370,157,98]],
 [[94,171,226,285],[560,171,226,285],[303,224,275,128],[292,380,292,76],[344,141,192,102]]
];
const id=k=>'museum-'+k;
export function sideRooms(base){
 const route=circuits[base.theme],port=base.theme==='harbor',zones={};
 const {layers,titles,labels,passages}=route;
 layers.forEach((layer,i)=>{
  const link=(forward,x,y)=>{
   const dest=(i+(forward?1:3))%4,index=forward?i:dest;
   return {id:id(forward?'next':'prev'),label:titles[dest],x,y,to:layers[dest],landing:forward?'prev':'next',letter:'ABCD'[index],sign:passages[index]};
  };
  const plan={id:id('plan'),label:'Read the '+route.caption.toLowerCase(),x:i?211:409,y:i?401:port?443:408};
  const spec=zones[layer]={title:titles[i],labels:labels[i],sites:[plan]};
  if(!i){spec.sites.push(link(true,105,342),link(false,765,port?379:299));return;}
  const [key,label,,,,,name]=route.beats[i-1],left=(i===2)!==port;
  spec.walk=plans[i-1+(port?0:3)];
  spec.sites.push(link(false,140,407),link(true,737,407),
   {id:id(key),x:left?202:670,y:321,label,pet:{dx:left?30:-30,dy:-7}},
   {id:id('staff'+i),label:name,x:608,y:378,staff:true},
   ...[0,1].map(n=>({id:id('cue'+n),x:389+n*102,y:307,label:route.beats[i-1][3+n],cue:n})));
  if(!port&&i===1)spec.sites.push({id:id('prompter'),label:'May · prompter',x:440,y:244,staff:true});
  const props=[];
  for(const x of [143,736]){
   const y=spec.walk[0][1]+36;
   props.push([port?i===2?'barrel':'crate':i===3?'winch':'keep-shelf',x,y,44,24],
    ['lantern',x===143?278:597,259,13,14]);
   if(!port)props.push(['ivy',x===143?135:743,325,33,17]);
  }
  props.push(...(port?[
   [['harbor-shed',233,213,71,40],['barrel',662,215,23,20],['crate',718,331,40,21]],
   [['winch',237,255,35,20],['barrel',697,265,22,20]],
   [['crate',238,221,43,30],['winch',651,229,37,20],['barrel',711,260,24,23]]
  ]:[
   [['wardrobe',223,161,55,25],['wardrobe',658,161,55,25],['keep-seat',325,345,52,21]],
   [['projector',264,217,38,25],['projector',619,217,38,25],['keep-seat',440,409,72,21]],
   [['crate',248,207,40,22],['crate',658,213,40,22],['winch',448,411,38,21]]
  ])[i-1]);
  if(port){
   if(i===1)props.push(['crate',312,407,46,28],['barrel',349,414,20,18],['crate',551,430,44,23],['crate',509,426,38,22],['backdrop',442,211,68,26]);
   if(i===2)props.push(['backdrop',440,177,111,39],['barrel',151,324,22,20],['barrel',178,335,21,17]);
   if(i===3)props.push(['winch',440,232,41,23],['barrel',541,401,26,19]);
  }else{
   props.push(['backdrop',440,202,172,38]);
   if(i===1)props.push(['wardrobe',709,220,54,25],['wardrobe',170,220,54,25]);
  }
  spec.props=props;
 });
 const rooms=museumExtras(base,zones);
 for(const [i,room] of Object.values(rooms).entries()){
  room.route=route;room.stop=i;room.beat=route.beats[i-1];
  if(i)for(const f of room.walk)f.material=port?'dock':'stone';
 }
 return rooms;
}
export const completed=(room,state)=>room.route?!!state.rescue?.[room.route.beats[2][0]+'Done']:!!state.rescue?.bell;
export function routeGoal(room,state){
 const {route,stop,beat}=room,r=state?.rescue||{};
 if(!stop&&state?.stage!=='theory')return '';
 if(['briefing','ready','solved'].includes(state?.stage))return 'Return to '+route.titles[0];
 const target=route.beats.findIndex(([key])=>!r[key+'Done'])+1;
 if(!target)return stop?'Return to '+route.titles[0]: 'Plan the trap with Fred';
 if(stop===target)return r[beat[0]]?'Try the controls · Center':beat[2]+' · Call your companion';
 const forward=(target-stop+4)%4<=2;
 return route.titles[target]+' · '+route.passages[forward?stop:(stop+3)%4];
}
const animations=new WeakMap(),mistakes=new WeakMap();
export function falseCue(room,r,t){
 const event=mistakes.get(r);
 if(!event||event.layer!==room.layer)return 0;
 const age=(t-event.at)/1.8;
 return age>=0&&age<1?Math.sin(Math.PI*age):0;
}
export function revealMotion(r,t){
 const start=animations.get(r);
 return start==null?1:Math.min(1,Math.max(0,(t-start)/1.65));
}
export function tryCue(g,room,r,target,tell){
 const [key,,,,,correct,,,,reveal,miss]=room.beat;
 if(r[key+'Done']){tell(reveal);return;}
 if(!r[key]){tell(room.beat[7]);return;}
 if(target.cue!==correct){
  mistakes.set(r,{layer:room.layer,at:g.trainTest.time});tell(miss);return;
 }
 mistakes.delete(r);
 r[key+'Done']=true;
 animations.set(r,g.trainTest.time);
 tell(reveal);g.onSound?.('magic',target);g.persist?.();
}
