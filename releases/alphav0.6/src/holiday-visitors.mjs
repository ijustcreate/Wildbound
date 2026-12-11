import {holidaySceneScale,holidayWorldPoint} from './holiday-size.mjs';
import {CHRISTMAS_CAROL_PATH} from './christmas-town-layout.mjs';

const christmas='holiday-christmas',halloween='holiday-halloween';
const visitor=(id,name,title,x,y,look,line,topic,reply,stops)=>({
 id,name,title,x,y,look,line,topics:[{label:topic,action:'visitor-story',reply}],stops,
});

export const CHRISTMAS_VISITORS=[
 visitor('buddy','Buddy','Gift courier',7700,5076,'buddy','We brought a song and one emergency present. We had two, but the first one was for an emergency.',
  'Can I come caroling?','Of course! Walk with us. Jovie sings the melody, I sing everything I know, and the door decides when we stop.'),
 visitor('jovie','Jovie','Choir leader',7714,5076,'jovie','Buddy counts us in on three. Sometimes he counts to three twice. It’s surprisingly useful.',
  'Who chooses the songs?','The house chooses the last verse. There’s one cottage that only ever requests the one about pie. I think the pie lives there.'),
 visitor('kevin','Kevin','Bell keeper',7870,5172,'kevin','I test the bells. If you hear one ring, that’s the door. If you hear six, that’s a very confident squirrel.',
  'Can I try the bell?','One ring means hello. Two means you brought cookies. Three means I’d better go check on the cookies.',[[7844,5156],[7863,5110]]),
 visitor('kate','Kate','Traveler',7940,5167,'kate','I found a map that labels every shortcut “Are you sure?” It’s the most honest map I’ve ever owned.',
  'Have you found your way?','Yes. I walked past Kevin four times. He was being helpful by ringing a different bell each time.',[[7958,5109],[7977,5160]]),
 visitor('harry','Harry','Lock inspector',8044,5130,'harry','I have six keys. One opens a gate. The other five are here to make me sound employed.',
  'How’s the inspection going?','Marv tested the lock by knocking. Someone opened the door. I am told we are counting that as a successful repair.',[[8027,5166],[8067,5174]]),
 visitor('marv','Marv','Snow shoveler',8105,5155,'marv','I cleared a perfectly good path. The snow came back. We’ve agreed to see other paths.',
  'Why the little shovel?','It’s a professional snow shovel for extremely localized weather.',[[8122,5174],[8096,5203]]),
 visitor('rudolph','Rudolph','Night trail guide',7802,4930,'rudolph','I can light the trail, but I’m not shining into the baker’s window again. Last time she thought the oven was on.',
  'What do you do in fog?','I walk slowly. It turns out a bright light and a bad plan are just a brightly lit bad plan.',[[7820,4958],[7796,4991]]),
 visitor('hermey','Hermey','Workshop apprentice',7799,5002,'hermey','My checklist has a checklist. We’re both hoping to take Sunday off.',
  'What are you fixing?','A nutcracker with a squeaky hinge. I’m going to start with oil and work up to a consultation.',[[7779,4987],[7783,4951]]),
 visitor('yukon','Yukon Cornelius','Trail surveyor',8001,4860,'yukon','I came looking for treasure and found a mitten. A good mitten, mind you. Now I’m looking for its partner.',
  'How do you follow a trail?','First I check for footprints. Then I check if they’re mine. I added that second step this morning.',[[7995,4891],[8015,4901]]),
 visitor('moss-hermit','Moss Hermit','Letter writer',8179,5058,'hermit','I wrote an apology to the whole town. Max ate the first draft, which is the warmest response I’ve had so far.',
  'Are you coming to the carols?','I’ll be the one in back, quietly erasing the notes I was wrong about.',[[8189,5087],[8186,5124]]),
 visitor('holly-lou','Holly Lou','Lantern bearer',8155,5100,'holly','I promised to keep an eye on Max. Would you tell him that means less running, please?',
  'Can Max sing?','In his own key. Nobody has ever found it on a piano.',[[8139,5116],[8139,5147]]),
 visitor('max','Max','Very good dog',8178,5143,'max','Max presents a snowy twig. He has clearly decided it is a ceremonial twig.',
  'Admire the twig.','Max wags his tail. Your review has been added to the official twig record.',[[8169,5141],[8163,5159],[8190,5152]]),
];

export const HALLOWEEN_VISITORS=[
 visitor('jack','Jack Skellington','Festival director',7914,4970,'jack','I’m rehearsing a grand entrance. Currently it’s mostly an entrance. The grandeur is stuck behind the bakery.',
  'What’s on the program?','The skeleton chorus, a very brief silence, and a five-minute apology for scheduling it directly after the skeleton chorus.',[[7937,4973],[7926,5016]]),
 visitor('sally','Sally','Seamstress',7952,4919,'sally','I put a pocket in Jack’s coat where he can keep his good ideas. It’s holding up much better than the other eleven pockets.',
  'What are you sewing?','A second hem. One for standing still, one for running after whatever the Mayor just announced.',[[7977,4936],[7986,4911]]),
 visitor('zero','Zero','Ghost pup',7951,5011,'zero','Zero lights the way, then looks over his shoulder to see if the way is following.',
  'Say hello to Zero.','He loops once through the air. His pumpkin nose flashes like a tiny porch light.',[[7958,4993],[7926,4983],[7938,5022]]),
 visitor('mayor','Mayor','Town clerk',7913,5154,'mayor','The festival is officially ahead of schedule! Unless I turn around, in which case we’re already late.',
  'Can I see the schedule?','Certainly. It’s written on both sides. The side with the good news is, legally, the front.',[[7860,5130],[7878,5098],[7875,5133]]),
 visitor('oogie','Oogie Boogie','Burlap trickster',7820,4825,'oogie','Pick a number on this die. I recommend whatever number you can live with finding on all six sides.',
  'Roll the die.','It lands on the edge. Oogie studies it. “I was afraid you’d pick that.” He puts it back in his pocket.',[[7835,4836],[7836,4871]]),
 visitor('finkelstein','Dr. Finkelstein','Inventor',7865,4910,'doctor','I’ve built a machine that predicts the weather. The small umbrella is for when it guesses correctly.',
  'What’s in the notebook?','A wheel with brakes, a brake with wheels, and three pages marked “Do not combine.”',[[7882,4944],[7841,4946]]),
 visitor('lock','Lock','Lantern runner',7769,5046,'lock','I’m in charge of the lantern because I’m the only one who can be trusted with a light. Shock said a light object.',
  'Where are you headed?','Wherever she points, as long as Barrel didn’t just come back eating something.',[[7772,5016],[7754,4991],[7766,5018]]),
 visitor('shock','Shock','Route planner',7788,5077,'shock','My map shows three ways into the wood. It shows four ways out, because I’m optimistic about Barrel.',
  'What’s the safest route?','Follow the path. If Lock says it’s shorter through the bushes, let him confirm that separately.',[[7801,5059],[7818,5087]]),
 visitor('barrel','Barrel','Treat inspector',7753,5109,'barrel','I saved you the best candy. Then I thought about how much pressure that put on you, so I helped.',
  'What did you find?','A wrapped sweet, an unwrapped sweet, and a very small piece of evidence.',[[7771,5131],[7793,5119]]),
 visitor('behemoth','Behemoth','Caretaker',8015,5113,'behemoth','I swept the leaves into a pile. The pile looked cold, so I lent it my broom.',
  'Nice pumpkin.','Thank you. He’s very good at holding a spot for someone. Mostly because he’s a pumpkin.',[[8018,5148],[7994,5180]]),
];

export function tickHolidayVisitors(g,room,dt,blocked){
 const visitors=room===christmas?CHRISTMAS_VISITORS:room===halloween?HALLOWEEN_VISITORS:null;
 if(!visitors)return;
 const all=g.trainTest.holidayVisitors??={};
 const scale=holidaySceneScale(room);
 const state=all[room]??={walkers:{},carol:{index:0,wait:0},sceneScale:scale};
 if(state.sceneScale!==scale){
  for(const actor of [...Object.values(state.walkers),state.carol.lead].filter(Boolean)){
   Object.assign(actor,holidayWorldPoint(room,{x:actor.x,y:actor.y},state.sceneScale??2.24));
  }
  state.sceneScale=scale;
 }
 for(const npc of visitors){
  if(!npc.stops)continue;
  const actor=state.walkers[npc.id]??={...holidayWorldPoint(room,npc),index:0,wait:6,faceY:1,step:0};
  actor.moving=false;
  if(talking(g,actor,npc.id))continue;
  if(actor.wait>0){actor.wait-=dt;continue;}
  const [x,y]=[...npc.stops,[npc.x,npc.y]][actor.index];
  const status=walk(actor,holidayWorldPoint(room,{x,y}),npc.id==='finkelstein'?27:34,dt,blocked);
  if(status!=='walking'){
   actor.index=(actor.index+1)%(npc.stops.length+1);
   actor.wait=status==='arrived'?5:1;
  }
 }
 if(room===christmas)tickCarol(g,state.carol,dt,blocked);
}

function talking(g,actor,id){
 return g.players.some(p=>p.ui?.holidayNpc===id&&Math.hypot(p.x-actor.x,p.y-actor.y)<96);
}

function walk(actor,target,speed,dt,blocked){
 const dx=target.x-actor.x,dy=target.y-actor.y,d=Math.hypot(dx,dy);
 if(d<.8)return 'arrived';
 if(!dt)return 'walking';
 const length=Math.min(speed*dt,d),vx=dx/d,vy=dy/d;
 const x=actor.x+vx*length,y=actor.y+vy*length;
 if(blocked?.(x,y,4))return 'blocked';
 Object.assign(actor,{x,y,faceX:vx,faceY:vy,moving:true,step:(actor.step??0)+length*.21});
 return 'walking';
}

function tickCarol(g,carol,dt,blocked){
 const route=CHRISTMAS_CAROL_PATH;
 const point=route[carol.index];
 const lead=carol.lead??={...holidayWorldPoint(christmas,route[0]),faceX:0,faceY:-1,step:0};
 lead.moving=false;
 if(talking(g,lead,'jovie')||talking(g,lead,'buddy'))return;
 if(carol.wait>0){
  carol.wait=Math.max(0,carol.wait-dt);
  if(carol.wait===0){carol.stop=null;carol.index=(carol.index+1)%route.length;}
  return;
 }
 const status=walk(lead,holidayWorldPoint(christmas,point),69,dt,blocked);
 if(status==='walking')return;
 if(status==='arrived'&&point.id){
  carol.stop=point.id;
  carol.wait=8;
  lead.faceX=0;
  lead.faceY=-1;
  const singer={x:lead.x,y:lead.y,wildLandsRoom:christmas};
  g.onSound?.('holidayCarol',singer);
 }else carol.index=(carol.index+1)%route.length;
}

export const activeCarolStop=g=>g.trainTest?.holidayVisitors?.[christmas]?.carol?.stop;
export function holidayVisitorPose(g,room,npc){
 const state=g.trainTest?.holidayVisitors?.[room];
 if(room===christmas&&(npc.id==='buddy'||npc.id==='jovie')&&state?.carol.lead){
  const {lead,stop}=state.carol,side=npc.id==='buddy'?-1:1;
  return {...lead,x:lead.x+side*16,y:lead.y+Math.abs(lead.faceX||0)*side*5,
   caroling:!!stop,step:lead.step+side*.9};
 }
 return state?.walkers[npc.id];
}
