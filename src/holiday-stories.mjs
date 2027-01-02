import {holidayLayoutPoint} from './holiday-size.mjs';

// The saved value is a named scene or ending, never an index into dialogue.
// Only the player who followed a clue advances, even at shared props.
const stories={
 halloween:{
  title:'The lantern that knocked',
  start:{
   speaker:'ember-keeper',hint:'Ask Cinder by the western workshop about the knocking.',
   rumor:'Cinder took the clapper out of every bell on the lane. The knocking kept right on.',
   text:'Every year I light the north road for the dead. Last night a lantern knocked from the inside. Three taps. That was my sister’s knock. I haven’t heard it in forty years.',
   label:'How do I answer her?',reply:'Tap twice on either lantern in the northern woods, west or east of the chapel. If she answers, listen closely. Nell always whispers the important bit.',next:'lantern',
  },
  lantern:{
   hint:'Tap twice on a lantern beside the road northwest or northeast of the chapel.',
   rumor:'They say the bats go quiet when the dead speak. Take it from me, you’ll still want to watch your hair.',
   spots:[[7683,4870],[8151,4874]],prompt:'Tap twice on the lantern',
   reply:'Three taps. A tiny voice hisses, “Nettle! Tell her the bottoms are burning!”',next:'oven',
  },
  oven:{
   speaker:'cobweb-baker',hint:'Find Nettle at the bakery east of the square.',
   rumor:'Nettle still uses her grandmother’s oven. Even the recipe for getting the door unstuck is a family secret.',
   text:'Burning? Oh, crumbs. My grandmother Nell used to rap on the oven when I forgot the bottom tray. I still bake her a mooncake every year. I’ve never known where to leave it.',
   label:'Did Nell have a favorite spot?',reply:'The watch steps with her brother Cinder. Unless it rained. Then she’d squeeze the whole watch into my kitchen. Ask him where we should meet tonight.',next:'supper',
  },
  supper:{
   speaker:'ember-keeper',hint:'Go back to Cinder at the western workshop.',
   rumor:'Cinder sets out two cups of tea every night. One of them always goes cold.',
   text:'Nell worked forty winters on those steps. I thought she came back to take my place. Turns out she came back to keep a cake from burning. Where shall we set her plate?',
   endings:[['steps','Keep watch together on the steps.'],['kitchen','Bring the night watch to the bakery.']],
  },
  steps:{
   'ember-keeper':'We sat on the steps until dawn. Every time I nodded off, three taps. And look at that plate. Just a crescent of crumbs.',
   'cobweb-baker':'I sent up two cakes. Cinder sent back three plates. He says the watchman who trained them both came by for a slice.',
  },
  kitchen:{
   'ember-keeper':'I hung my lantern over Nettle’s stove. Now the whole watch eats here. Sometimes a chair pulls itself up to the fire.',
   'cobweb-baker':'Three taps for the bottom tray. Two for the top. One means I’m going light on the butter. She’s been knocking all night.',
  },
 },
 christmas:{
  title:'The midnight local',
  start:{
   speaker:'ribbon-elf',hint:'Find Ribbon in the west, outside Holly Cottage.',
   rumor:'Ribbon’s been up all night counting wheels. Four short, by the look of it.',
   text:'My little wooden train came back without its last carriage. Now I hear its crooked whistle under the frozen pond. The funny thing is, I never gave it a whistle.',
   label:'I’ll follow the sound.',reply:'Walk to the middle of the frozen pond northeast of town. Put your ear to the ice. It goes high, low, then rather embarrassingly high again.',next:'ice',
  },
  ice:{
   hint:'Listen at the center of the frozen pond northeast of town.',
   rumor:'Last night a whistle came up through the ice. A second later my boots started humming.',
   spots:[[8101,4847]],prompt:'Put your ear to the ice',
   reply:'High, low, high. A deep humming answers from the bank. A trail of huge paw prints leads southwest.',next:'bear',
  },
  bear:{
   speaker:'snowcap',hint:'Talk to Snowcap on the southwest bank of the pond.',
   rumor:'Snowcap’s been asking how many mice fit in a mitten. I was afraid to ask why.',
   text:'That whistle? Me. The ice makes a fine tunnel. I borrowed the carriage to take a field mouse home. By midnight I had sixteen passengers and a timetable.',
   label:'Who’s still waiting for a ride?',reply:'The mice who wrap the presents. And the elves who stay late to check every bow. Tell Ribbon I can pull one more train before dawn.',next:'route',
  },
  route:{
   speaker:'ribbon-elf',hint:'Take Snowcap’s news back to Ribbon by Holly Cottage.',
   rumor:'Ribbon’s already measuring the distance around the pond with a ball of string.',
   text:'I’ve spent all December making things that go away in boxes. I’d quite like to make something that comes back. Who gets the first ride on our new night train?',
   endings:[['mice','Run a sleeper for the little mice.'],['elves','Pick up the last shift of elves.']],
  },
  mice:{
   'ribbon-elf':'Sixteen walnut bunks, sixteen little quilts. We made it halfway round the pond before the snoring drowned out Snowcap.',
   snowcap:'They tipped me a single sunflower seed. I’ve put it somewhere safe. Inside me.',
   'fir-elf':'The mice asked for curtains. I’ve never cut a ribbon into quite so many pieces.',
   'holiday-santa':'A mouse left me a ticket for the midnight local. I’ll have to go down a few chimney sizes to fit.',
  },
  elves:{
   'ribbon-elf':'We picked up Fir at two. Halfway home she asked if we could go round again. First time she’d seen the lights from outside the workshop.',
   snowcap:'I do the whistle. The elves do the wheels. Chugga chugga all the way home.',
   'fir-elf':'I saw every tree I decorated this winter, all lit at once across the pond. I missed my stop on purpose.',
   'holiday-santa':'The workshop’s empty by midnight now. I rode home on the last train with a lap full of sleepy elves.',
  },
 },
 thanksgiving:{
  title:'The place with no name',
  start:{
   speaker:'rosemary',hint:'Ask Rosemary the cook about the extra place.',
   rumor:'There’s a plate by the door with a little pot of gravy all to itself. Rosemary won’t let anyone touch it.',
   text:'Count the plates. One too many, every year. I set that place for whoever’s keeping watch. By the time they come in, the gravy’s grown a skin and we’ve all gone home.',
   label:'Who’s out there tonight?',reply:'Chestnut. He says he likes cold gravy. Nobody likes cold gravy. Find him near the north trail and ask what it would take to bring him in.',next:'watch',
  },
  watch:{
   speaker:'scout',hint:'Find Chestnut, the trail watch, north of Rosemary.',
   rumor:'Chestnut can tell a wolf from a falling pinecone by ear. He can’t tell when his dinner’s getting cold.',
   text:'I said I liked cold gravy once, to be polite. That was six years ago. Bramble’s been working on a way to hear the wolves from indoors.',
   label:'What’s Bramble making?',reply:'A runner for the path, with bells sewn into the hem. Help the flock and report to Bramble in the east. He’ll know when it’s safe.',next:'runner',
  },
  runner:{
   speaker:'tailor',hint:'Help the flock, then speak to Bramble in the east.',
   rumor:'Bramble bought every bell in town yesterday. He even took the one off the bakery door.',
   text:'The runner’s down. I tested it with a pinecone and woke three cottages. Chestnut can come in now. Just one thing. He’s forgotten how to be a guest.',
   label:'I’ll save him a seat.',reply:'Ask Rosemary how to welcome him. He loves a good fuss, except when it’s about him.',next:'welcome',
  },
  welcome:{
   speaker:'rosemary',hint:'Return to Rosemary before the gravy cools.',
   rumor:'Rosemary’s reheated that gravy twice. I think she’s waiting for a signal.',
   text:'There he is at the door, wiping his feet for the fifth time. The gravy’s hot. He’s got his good feathers on. How do we get him to sit down?',
   endings:[['toast','Raise a toast to six years of watch.'],['quiet','Pass him the gravy without a word.']],
  },
  toast:{
   rosemary:'He stood up to make a speech, took one bite and sat straight back down. Best review I’ve ever had.',
   scout:'Six cheers. One for each winter. I only got misty because of the onions. Yes, I know there weren’t any onions.',
   tailor:'The cheering set the bells off. For a moment we had the entire village under the table.',
  },
  quiet:{
   rosemary:'He ate three helpings. Then he took the pot and went round serving everyone else. That empty chair finally has a name.',
   scout:'Thank you for letting me just sit there. I’d forgotten how loud a table gets when nobody’s listening for wolves.',
   tailor:'I stitched his name into the seat cushion. Underneath, of course. Just between us.',
  },
 },
 easter:{
  title:'The first egg hunt',
  start:{
   speaker:'easter-butterfly-ranger',hint:'Find Linnet across the creek, near the butterfly bell.',
   rumor:'Linnet found a photograph tucked behind the bell. She keeps turning it upside down.',
   text:'Every spring a butterfly flies the same little loop around my bell. I found that loop painted on an egg in an old photograph. The picture’s older than the bridge.',
   label:'Let’s trace the loop.',reply:'Ring the butterfly bell just east of me. Watch where the wings turn. I think somebody left us a map.',next:'bell',
  },
  bell:{
   hint:'Ring the butterfly bell east of Linnet, across the creek.',prop:'easter-butterfly-bell',
   rumor:'When the bell rings, watch the shape the butterfly draws. It took me three tries to see it.',
   reply:'The butterfly draws a loop with a little stem. A pear! Ask Ada in the orchard.',next:'pear',
  },
  pear:{
   speaker:'easter-orchard-keeper',hint:'Ask Ada by the pear basket west of the Bunny.',
   rumor:'There’s a tree in Ada’s orchard with a tiny ladder carved into the bark. Three rungs, each a paw’s width apart.',
   text:'That’s my egg! I was too small to cross the creek that year. Someone hid a whole hunt beneath one pear tree. I thought I’d walked miles.',
   label:'Who made a hunt that small?',reply:'I caught a pink ear sticking out of the basket. Go ask the Bunny why there was a pear painted on every egg.',next:'hunt',
  },
  hunt:{
   speaker:'easter-bunny',hint:'Show the pear pattern to the Easter Bunny south of the creek.',
   rumor:'Someone still leaves a little basket under that tree every spring. Once I found a tuft of pink fur in it.',
   text:'Ada couldn’t read yet, so I painted her a map she could hold. Every pear meant “you’re close to home.” Now she hides eggs for me. Shall we give next spring’s little ones a clue?',
   endings:[['pears','Paint a little pear on every egg.'],['wings','Let the butterflies lead the way.']],
  },
  pears:{
   'easter-bunny':'Ada’s teaching me to paint the stems. Mine still look like tadpoles. We may be starting a second hunt by accident.',
   'easter-orchard-keeper':'We’re hiding the first egg under the lowest branch. I can still reach it sitting down.',
   'easter-butterfly-ranger':'I found the same pear on the back of the photograph. In tiny letters underneath it says “For Ada, explorer.”',
   'easter-chocolatier':'I made a chocolate stamp for the pears. The first six prints disappeared during testing.',
  },
  wings:{
   'easter-bunny':'Linnet planted a trail of clover to the orchard. I followed it on my hands and knees to make sure the view was good down there.',
   'easter-orchard-keeper':'The first little explorer came back with a butterfly on her sleeve. She’d forgotten all about the egg.',
   'easter-butterfly-ranger':'The bell rings, the wings turn, the children run. I’ve got the easiest job in town.',
   'easter-chocolatier':'I tried to follow a butterfly with a tray of cocoa. I owe Ada a clean apron.',
  },
 },
};

function scene(room,player){
 const book=stories[room.theme],progress=player.field?.holidayProgress;
 const key=progress?.stories?.[room.theme]||'start';
 const page=book[key]||book.start;
 return {book,page,key,waiting:room.theme==='thanksgiving'&&key==='runner'&&!progress?.rewards?.includes('flock')};
}

export function holidayStoryView(room,player,npc){
 const {book,page,key,waiting}=scene(room,player);
 if(!page.hint)return {text:page[npc.id]||npc.line,choices:[]};
 if(page.speaker!==npc.id||waiting){
  const previous=Object.values(book).find(step=>step.speaker===npc.id&&step.next===key);
  const text=waiting&&npc.id==='tailor'?'I can sew bells into a rug, but I can’t lay it with wolves on the trail. Help the flock first, then we’ll get Chestnut to dinner.':previous?.reply||npc.line;
  return {text,choices:[{label:book.title,detail:page.hint,action:'story-hint'}]};
 }
 const choices=page.endings?page.endings.map(([key,label])=>({label,action:'story-'+key})):
  [{label:page.label,action:'story-'+page.next,detail:book.title}];
 return {text:page.text,choices,decision:!!page.endings};
}

export function nearbyStoryClue(room,player){
 const {page}=scene(room,player);
 if(!page.spots)return;
 const point=holidayLayoutPoint(room.id,player);
 if(page.spots.some(([x,y])=>Math.hypot(point.x-x,point.y-y)<37))return page;
}

function advance(game,room,player,key){
 const progress=player.field.holidayProgress;
 (progress.stories??={})[room.theme]=key;
 game.uiRevision=(game.uiRevision||0)+1;
 game.persist?.();
}

export function discoverHolidayClue(game,room,player,prop){
 const {page}=scene(room,player);
 if(prop?prop!==page.prop:!nearbyStoryClue(room,player))return;
 advance(game,room,player,page.next);
 player.consumeInput=true;
 player.interactUsed=true;
 game.message?.(page.reply);
 if(!prop)game.onSound?.('ui',player);
}

// The dialogue dispatcher has already checked distance and the offered actions.
export function holidayStoryAction(game,room,player,key){
 const {page}=scene(room,player);
 const ui=player.ui;
 ui.index=0;
 if(key==='story-hint'){
  ui.notice=page.rumor;
  game.uiRevision=(game.uiRevision||0)+1;
  return;
 }
 ui.notice='';
 ui.node=key;
 advance(game,room,player,key.slice('story-'.length));
}
