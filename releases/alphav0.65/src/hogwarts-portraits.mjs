import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {hogwartsCastleBlocked,hogwartsPortraitWallFaces} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint} from './hogwarts-layout.mjs';
import {movingStairsWalkable} from './hogwarts-moving-stairs.mjs';
import {paintHogwartsPortrait,paintPortraitAside} from './hogwarts-portrait-art.mjs';
import {makeHogwartsStoryPortraits,storyPortraitExchanges,storyPortraitVisits} from './hogwarts-story-portraits.mjs';
import {hogwartsDirectionDestinations,hogwartsDirectionGroups,startHogwartsDirections} from './hogwarts-portrait-directions.mjs';

const F1='hogwarts-floor-1',F2='hogwarts-floor-2',F3='hogwarts-floor-3',B1='hogwarts-b1',B2='hogwarts-b2';
const GALLERY='hogwarts-moving-gallery',LOFT='hogwarts-bellkeepers-loft';
const movingFloor=floor=>floor===GALLERY||floor===LOFT;
const closeness=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mod=(v,n)=>((v%n)+n)%n;
const bound=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

const elder={hair:'sidepart',hairColor:'#b7a293',facialHair:'goatee',skin:'#bc8969',shirt:'#6c525f'};
const curator={hair:'topknot',hairColor:'#513d42',skin:'#d9a380',shirt:'#824b5d',pants:'#494355'};
const scholar={hair:'long',hairColor:'#7b5b48',skin:'#a46e50',shirt:'#64745d',face:'glasses'};
const grounds={hair:'braids',hairColor:'#552e2d',skin:'#895c44',shirt:'#8b7953',pants:'#685548'};
const steward={hair:'crop',hairColor:'#37282b',skin:'#b67b64',shirt:'#665170',pants:'#3d4153'};
const traveler={hair:'waves',hairColor:'#b77748',skin:'#d09b6d',shirt:'#4f7681',pants:'#4a4b63'};

function sitter(id,name,look,topic,equipment={}){
  return {id,name,appearance:{...DEFAULT_APPEARANCE,...look},equipment,topic};
}
const mara=sitter('mara','Mara Morningside',curator,{
  title:'Portrait curator',greeting:'Hold there a moment. The painter never got the green of your coat right when I was alive.',
  question:'Do the sitters move between frames?',answer:'Occasionally. We leave a friend behind to watch the scene. My rounds take me from these stairs to Alder’s frame and back.',
  second:'How do these stairs work?',reply:'Stand on a landing until the staircase comes to it. Wait for the steps to line up with the stones before you step across.',
},{back:'hogwarts_scarf_red'});
const alder=sitter('alder','Alder March',elder,{
  title:'Castle surveyor',greeting:'I measured this landing seventeen times. The staircase moved on the eighteenth.',
  question:'Where does this route lead?',answer:'The high landing has the door to the Bellkeeper’s Loft. Wait at the middle landing if the deck doesn’t reach the east side yet.',
  second:'What are you drawing?',reply:'The edge of the stairwell as it looks from the middle landing. I use a dotted line for whichever side the stairs leave behind.',
});
const roen=sitter('roen','Roen Westmere',traveler,{
  title:'Former bellkeeper',greeting:'Lower your voice by a whisker. Those floorboards remember every bell I ever rang.',
  question:'Why is there a loft here?',answer:'The bells once marked the hours for the moving stair. From this ledge you could tell whether you were hearing your own hour or the one below it.',
  second:'What do you do in this painting?',reply:'I try to remember the last three notes of the old noon bell. Elis thinks I have them backward.',
});
const iris=sitter('iris','Iris Quill',scholar,{
  title:'Library indexer',greeting:'If you’re looking for the index, the book with the crooked green spine is a better place to begin than I am.',
  question:'What are you indexing?',answer:'Unfinished books. Some are abandoned stories. Others are stories whose final page is still deciding to happen.',
  second:'Do the other portraits visit?',reply:'Maude brings me the names of cliffs she paints. I find their earlier names and give them back before the next tide.',
});
const vesta=sitter('vesta','Vesta Fenwick',grounds,{
  title:'Herbarium keeper',greeting:'There’s fresh rain in the painted garden. You can tell by how deeply the moss has gone green.',
  question:'What do you grow back there?',answer:'Shade mint, mostly. The picture gets the sun in the morning if someone has remembered to open the shutters.',
  second:'Why are you looking out at the hall?',reply:'I’m waiting for the light to change. The floor looks silver right before a storm crosses the castle.',
});
const orrin=sitter('orrin','Orrin Bell',steward,{
  title:'Stair gallery watch',greeting:'You came up while I was looking east. Excuse me if I missed your first step.',
  question:'What do you watch from here?',answer:'Mostly the railings. I’ve seen a staircase find its landing a beat after the people expected it.',
  second:'Does your friend travel often?',reply:'When the view from the other landing is better. We trade a seat by the window so there’s always a face here to greet you.',
});
const orla=sitter('orla','Orla Northam',traveler,{
  title:'Painter of the western coast',greeting:'The tide behind me goes out whenever I stop looking at it. It makes the shoreline very hard to finish.',
  question:'Have you been to the observatory?',answer:'There’s a brass telescope in the Astronomy Tower upstairs. Professor Sinistra can tell you what stars are above your horizon before you look.',
  second:'What are the white lines in your picture?',reply:'Little waves on shingle. I put in the pale flecks last so the water looks as if it’s changing.',
});

const extras=[
  sitter('beatrice','Beatrice Cork',{...curator,hair:'bob',hairColor:'#b8a67e',shirt:'#677463'}),
  sitter('kestrel','Kestrel Wood',elder),sitter('mabel','Mabel Bligh',traveler),
  sitter('melwin','Melwin Page',{...scholar,hair:'sidepart',hairColor:'#292c35',shirt:'#526b80',face:'classic'}),
  sitter('esme','Esme Hill',steward),sitter('elis','Elis Ferrant',grounds),
  sitter('gwen','Gwen Wick',curator),sitter('niles','Niles Pepper',elder),
  sitter('maude','Maude Fen',{...grounds,hair:'waves',hairColor:'#aa8873',shirt:'#516d79'}),
  sitter('osric','Osric Pell',scholar),sitter('ada','Ada Reed',traveler),sitter('wynn','Wynn Sharp',steward),
  sitter('violet','Violet Gorse',grounds),sitter('hollis','Hollis Brook',scholar),sitter('magda','Magda Dale',curator),
  sitter('tarn','Tarn Quince',elder),sitter('ivo','Ivo Slate',steward),sitter('lark','Lark Underhill',traveler),
  sitter('selwyn','Selwyn Strait',grounds),sitter('mair','Mair Fox',traveler),
];
const [beatrice,kestrel,mabel,melwin,esme,elis,gwen,niles,maude,osric,ada,wynn,violet,hollis,magda,tarn,ivo,lark,selwyn,mair]=extras;

function picture(id,floor,x,y,width,height,material,style,setting,...home){
  const seed=[...id].reduce((n,v)=>n+v.charCodeAt(0),0);
  return {id,floor,x,y,width,height,material,style,setting,seed,home};
}
const hangings=[
  picture('entry-tide',F1,790,615,30,18,'brass','carved','shore',orla),
  picture('library-indexers',F1,651,123,30,20,'oak','carved','library',iris,melwin),
  picture('chamber-green',F1,432,674,26,18,'verdigris','arched','garden',violet),
  picture('upper-vesta',F2,615,440,29,20,'brass','carved','garden',vesta,maude),
  picture('art-studio-hollis',F2,519,561,22,18,'oak','arched','drape',hollis),
  picture('music-ada',F2,932,561,26,19,'silver','arched','drape',ada),
  picture('research-page',F2,308,433,28,19,'oak','carved','library',wynn),
  picture('west-tower-osric',F3,399,443,31,20,'brass','carved','stars',osric),
  picture('east-tower-keeper',F3,863,440,25,18,'silver','arched','stair',kestrel),
  picture('archive-grey',B1,445,204,25,18,'verdigris','carved','library',magda),
  picture('kitchen-fen',B1,371,614,24,18,'oak','square','garden',niles),
  picture('potions-witness',B2,480,704,24,17,'silver','arched','drape',tarn),
  picture('lower-archive',B2,427,200,28,20,'oak','carved','library',ivo),
  picture('gallery-mara',GALLERY,120,424,48,36,'brass','carved','drape',mara,beatrice),
  picture('gallery-west-window',GALLERY,201,424,39,33,'silver','arched','shore',mabel),
  picture('gallery-alder',GALLERY,488,286,44,35,'oak','carved','stair',alder,lark),
  picture('gallery-starlight',GALLERY,556,286,40,33,'verdigris','arched','stars',esme),
  picture('gallery-east-watch',GALLERY,850,94,47,36,'brass','carved','stair',orrin,selwyn),
  picture('loft-roen',LOFT,149,139,43,36,'oak','carved','shore',roen,elis),
  picture('loft-window',LOFT,385,139,40,34,'silver','arched','garden',gwen,mair),
];
const calls=[
  ['gallery-mara','gallery-alder',mara.id],['gallery-alder','gallery-east-watch',alder.id],
  ['gallery-east-watch','gallery-west-window',orrin.id],['library-indexers','upper-vesta',iris.id],
  ['loft-roen','loft-window',roen.id],['upper-vesta','library-indexers',maude.id],
];
const wallPlacements=new Map();
const occupancyCache=new WeakMap();
const goodBye={label:'Step away.',action:'close'};
let collection;

function portraits(){
  if(!collection){
    const frames=[...hangings,...makeHogwartsStoryPortraits(picture)];
    const cast=new Map();
    const homes=new Map();
    for(const frame of frames)for(const profile of frame.home){
      cast.set(profile.id,profile);
      homes.set(profile.id,frame.id);
    }
    collection={frames,cast,homes};
  }
  return collection;
}

function wallMounted(definition){
  const x=definition.x*CASTLE_SCALE,y=definition.y*CASTLE_SCALE;
  const candidates=hogwartsPortraitWallFaces(definition.floor).flatMap(wall=>{
    const left=wall.x*CASTLE_SCALE+definition.width/2+2, right=wall.x*CASTLE_SCALE+wall.length-definition.width/2-2;
    if(right<left)return [];
    const mount={x:bound(x,left,right),y:wall.y*CASTLE_SCALE+1,depth:wall.depth*CASTLE_SCALE+.12};
    return closeness({x,y},mount)<84?[mount]:[];
  }).sort((a,b)=>closeness({x,y},a)-closeness({x,y},b));
  const mount=candidates[0];
  return mount?{...definition,...mount}:null;
}

export function hogwartsPortraitFrames(floor){
  if(!wallPlacements.has(floor)){
    const mounted=portraits().frames.filter(frame=>frame.floor===floor).map(frame=>movingFloor(floor)?{...frame,depth:frame.y-.1}:wallMounted(frame));
    wallPlacements.set(floor,mounted.filter(Boolean));
  }
  return wallPlacements.get(floor);
}

function visitAt(at,from,to,id,direction){
  if(at<0||at>=21)return null;
  if(at<2)return {frame:from,id,progress:at/2,enter:false,direction};
  if(at<19){
    const progress=at<4?(at-2)/2:at>=17?(at-17)/2:null;
    return {frame:to,id,progress,enter:at<4,direction:at<4?direction:-direction};
  }
  return {frame:from,id,progress:(at-19)/2,enter:true,direction:-direction};
}

function portraitOccupancy(g){
  const time=g.time??0;
  const cached=occupancyCache.get(g);
  const pinned=g.players?.filter(p=>p.ui?.hogwartsPortrait).map(p=>p.ui)||[];
  const pinKey=pinned.map(ui=>`${ui.sitterId}:${ui.hogwartsPortrait}`).join('|');
  if(cached?.time===time&&cached.pinKey===pinKey)return cached;
  const {cast,homes}=portraits();
  const stage=mod(time,64)-24;
  const oldCall=calls[Math.floor(mod(time,64*calls.length)/64)];
  const visits=[visitAt(stage,...oldCall,1)];
  for(const [from,to,id,offset,direction=1] of storyPortraitVisits)visits.push(visitAt(mod(time-offset,76),from,to,id,direction));
  const traveling=new Map(visits.filter(Boolean).map(visit=>[visit.id,visit]));
  const talking=new Map();
  for(const ui of pinned)if(!talking.has(ui.sitterId))talking.set(ui.sitterId,ui);
  const frames=new Map(),locations=new Map();
  for(const [id,home] of homes){
    const talk=talking.get(id),motion=talk?null:traveling.get(id);
    const at=talk?.hogwartsPortrait??motion?.frame??home;
    const group=frames.get(at)??[];
    group.push({profile:cast.get(id),motion,talking:Boolean(talk)});
    frames.set(at,group);
    locations.set(id,at);
  }
  const occupancy={time,pinKey,frames,locations};
  occupancyCache.set(g,occupancy);
  return occupancy;
}

export function hogwartsPortraitOccupancy(g,frame){
  return portraitOccupancy(g).frames.get(frame.id)??[];
}

export function hogwartsPortraitExchange(g,frame){
  if(g.players?.some(p=>p.ui?.hogwartsPortrait===frame.id))return null;
  const {locations,time}=portraitOccupancy(g);
  const frames=hogwartsPortraitFrames(frame.floor);
  for(const {a,b,lines} of storyPortraitExchanges){
    const first=locations.get(a),second=locations.get(b);
    if(first!==frame.id&&second!==frame.id)continue;
    const partner=frames.find(candidate=>candidate.id===(first===frame.id?second:first));
    if(!partner||closeness(partner,frame)>172||g.players?.some(p=>p.ui?.hogwartsPortrait===partner.id))continue;
    const phase=mod(time+(a.charCodeAt(0)%4)*1.6,14);
    if(phase>=5.2)continue;
    const [id,location,line]=phase<2.6?[a,first,lines[0]]:[b,second,lines[1]];
    if(location===frame.id)return {id,line,phase:phase%2.6};
  }
  return null;
}

const activities={
  hover:{period:8,hold:2.3,action:'interact',pace:.09,rise:4},
  salute:{period:12,hold:1.6,action:'interact'},
  tend:{period:8,hold:1.1,action:'interact',pace:.06},
  scan:{period:10,hold:1.4,action:'idle',glance:1},
  reach:{period:12,hold:.9,action:'interact'},
  study:{period:14,hold:2.3,action:'interact',glance:-1},
  doze:{period:16,hold:2.6,action:'idle',rise:-1.8},
  cast:{period:13,hold:1.7,action:'cast'},
  pace:{period:11,hold:2.6,action:'walk',pace:.13},
  aim:{period:12,hold:1.8,action:'bow',glance:1},
  guard:{period:16,hold:2,action:'idle',glance:-1},
  practice:{period:10,hold:1.6,action:'slash',pace:.09},
  ponder:{period:15,hold:1.2,action:'interact',glance:-1},
  signal:{period:11,hold:1.4,action:'interact',glance:1},
  sniff:{period:9,hold:1.2,action:'walk',pace:.09},
  swim:{period:7,hold:4.2,action:'walk',pace:.11,rise:2},
};
const ease=t=>t*t*(3-2*t);

export function hogwartsPortraitStage(g,frame,viewer,exchange){
  const time=g.time??0,characters=hogwartsPortraitOccupancy(g,frame);
  const bust=frame.composition==='bust';
  return characters.map(({profile,motion,talking},i)=>{
    const offset=characters.length>1?(i-(characters.length-1)/2)*(bust?.36:.28):0;
    const center=.5+offset;
    const routine=activities[profile.activity]??{period:13.8,hold:.86,action:'interact'};
    const profileSeed=profile.name.charCodeAt(profile.name.length-1);
    const phase=mod(time+i*6+frame.seed+profileSeed,routine.period);
    const beat=phase<routine.hold?bound(phase/routine.hold,.01,1):0;
    const speaking=exchange?.id===profile.id;
    const idleGlance=Math.sin(time*.61+i*2+frame.seed)*.87;
    const looking=viewer?bound((viewer.x-frame.x)/32,-.93,.93):idleGlance;
    const greeting=talking||speaking;
    const gesture=greeting?(Math.sin(time*4)+1)*.26:beat;
    const direction=motion?.direction??1;
    const progress=motion?.progress;
    const edge=(motion?.enter?-direction:direction)>0?1.22:-.22;
    const pace=progress==null?0:ease(motion.enter?1-progress:progress);
    const ownMovement=gesture&&!greeting&&!pace;
    const shift=ownMovement?(routine.pace??0)*Math.sin(beat*Math.PI*2):0;
    const rise=ownMovement?(routine.rise??0)*Math.sin(beat*Math.PI):0;
    const action=pace?'walk':greeting?'interact':ownMovement?routine.action:'idle';
    const facing=pace?direction:ownMovement?(routine.glance??looking):looking;
    const faceY=pace?.2:viewer?1:Math.cos(time*.38+i+frame.seed)<-.84?-.6:1;
    return {profile,facing,faceY,position:center+shift+(edge-center)*pace,gesture,action,rise,
      step:action==='walk'?time*5.2:0,alpha:pace?1-pace*.47:1};
  });
}

function stagedSitters(g,frame){
  const viewer=(g.players||[]).filter(p=>p.hp>0&&!p.room).map(hogwartsLocalPoint)
    .filter(p=>closeness(p,frame)<100).sort((a,b)=>closeness(a,frame)-closeness(b,frame))[0];
  const exchange=viewer&&closeness(viewer,frame)<74?hogwartsPortraitExchange(g,frame):null;
  return {sitters:hogwartsPortraitStage(g,frame,viewer,exchange),exchange};
}

export function hogwartsPortraitSubjects(g,floor,view,animator){
  return hogwartsPortraitFrames(floor).filter(frame=>!view||frame.x+frame.width/2>=view.left&&frame.x-frame.width/2<=view.right&&
    frame.y>=view.top&&frame.y-frame.height<=view.bottom).map(frame=>({depth:frame.depth,
      paint:c=>{
        const {sitters,exchange}=stagedSitters(g,frame);
        paintHogwartsPortrait(c,frame,sitters,g,animator);
        if(exchange)paintPortraitAside(c,frame,exchange,sitters,view);
      }}));
}

function walkBlock(g,floor,x,y,radius){
  if(!movingFloor(floor))return hogwartsCastleBlocked(floor,x,y,radius,g.trainTest?.design);
  return !movingStairsWalkable(floor,x,y,radius,g.trainTest?.time??0);
}

export function hogwartsPortraitStand(g,frame){
  for(const y of [19,27,35,43])for(const x of [0,-8,8,-16,16]){
    const at={x:frame.x+x,y:frame.y+y};
    if(!walkBlock(g,frame.floor,at.x,at.y,8))return at;
  }
  return null;
}

function reachable(g,p,frame,reach){
  if(!p||p.hp<=0||p.room||p.trainRide||g.trainTest?.design.activeRoom!==frame.floor)return null;
  const stand=hogwartsPortraitStand(g,frame),at=hogwartsLocalPoint(p);
  if(!stand)return null;
  const distance=closeness(stand,at);
  if(distance>reach)return null;
  const steps=Math.ceil(distance/5);
  for(let i=1;i<steps;i++){
    const t=i/steps;
    if(walkBlock(g,frame.floor,at.x+t*(stand.x-at.x),at.y+t*(stand.y-at.y),1))return null;
  }
  return distance;
}

export function nearbyHogwartsPortrait(g,p){
  const floor=g.trainTest?.design.activeRoom;
  let nearest=null,best=40;
  for(const frame of hogwartsPortraitFrames(floor)){
    const distance=reachable(g,p,frame,best);
    if(distance===null)continue;
    const people=hogwartsPortraitOccupancy(g,frame);
    const profile=people.find(sitter=>sitter.profile.topic&&sitter.motion?.progress==null)?.profile;
    if(!profile)continue;
    nearest={frame,profile,label:`Talk to ${profile.name}`,distance};best=distance;
  }
  return nearest;
}

export function openHogwartsPortrait(g,p,{frame,profile}){
  if(p.ui||reachable(g,p,frame,40)===null||!profile.topic||
    !hogwartsPortraitOccupancy(g,frame).some(sitter=>sitter.profile===profile))return false;
  p.ui={shop:'npc-dialogue',ownerDevice:p.device,hogwartsPortrait:frame.id,sitterId:profile.id,npcId:`portrait:${profile.id}`,node:'greeting',index:0};
  p.consumeInput=true;
  g.onSound?.('ui',p);
  return true;
}

function activePortraitTalk(g,p){
  const ui=p.ui, profile=portraits().cast.get(ui.sitterId);
  const frame=hogwartsPortraitFrames(g.trainTest?.design.activeRoom).find(picture=>picture.id===ui.hogwartsPortrait);
  return frame&&profile?.topic&&reachable(g,p,frame,56)!==null?{frame,profile}:null;
}

export function hogwartsPortraitDialogue(g,p){
  const active=activePortraitTalk(g,p);
  if(!active)return {choices:[goodBye]};
  const {frame,profile}=active;
  const {title,greeting,question,answer,second,reply}=profile.topic;
  const node=p.ui.node;
  const guest=portraits().homes.get(profile.id)!==frame.id;
  const visitingGreeting={
    peter:'Quiet, now. I’ve come looking for the bell rope. Tell the captain I’ve been admiring the paint.',
    robin:'I came for news of Marian’s road. The soil is already drier on this side of the frame.',
    velma:'Daphne let me in to check the window. Try looking from where I’m standing.',
    wart:'I stepped over to show Merlin the new turn. I’m trying to remember which end of the evening I promised him.',
    rook:'I came up to see how the flag is hanging. I need a little more slack in that stitch.',
  };
  const alternatives=hogwartsPortraitOccupancy(g,frame)
    .filter(({profile:person,motion})=>person!==profile&&person.topic&&motion?.progress==null)
    .map(({profile:person})=>({label:`Speak to ${person.name}.`,action:`sitter:${person.id}`}));
  const back={label:'Back to the conversation.',action:'greeting'};
  const groups=hogwartsDirectionGroups();
  const group=groups.find(floor=>node===`directions:${floor.id}`);
  let choices,text;
  if(group){
    const page=p.ui.directionsPage||0,rooms=hogwartsDirectionDestinations(group.id),perPage=5;
    choices=rooms.slice(page*perPage,(page+1)*perPage).map(room=>({label:room.name,action:`guide:${room.id}`}));
    if(page)choices.push({label:'Previous rooms',action:'directions-prev'});
    if((page+1)*perPage<rooms.length)choices.push({label:'More rooms',action:'directions-next'});
    choices.push({label:'Choose another floor',action:'directions'},goodBye);
    text=p.ui.directionsNotice||`Which room on ${group.name} are you looking for?`;
  }else if(node==='directions'){
    choices=[...groups.map(floor=>({label:floor.name,action:`directions:${floor.id}`})),back,goodBye];
    text='Which floor do you need? I can leave a trail on the stone for you.';
  }else{
    choices=node==='greeting'?[{label:question,action:'first'},{label:second,action:'second'},
      {label:'Can you show me to a room?',action:'directions'},...alternatives,goodBye]:[back,goodBye];
    text=node==='first'?answer:node==='second'?reply:(guest?visitingGreeting[profile.id]??greeting:greeting);
  }
  return {npc:{kind:'player',sprite:'player',...profile,title,hp:100},title,text,choices};
}

export function hogwartsPortraitDialogueAction(g,p,action){
  const ui=p.ui;
  if(ui.ownerDevice!==p.device)return true;
  if(!activePortraitTalk(g,p)||action==='close'){p.ui=null;p.consumeInput=true;return true;}
  const {choices}=hogwartsPortraitDialogue(g,p);
  if(['up','down','next','prev'].includes(action)){
    ui.index=mod(ui.index+(['down','next'].includes(action)?1:-1),choices.length);
    return true;
  }
  const selected=action==='use'?choices[ui.index]?.action:
    action?.startsWith('choice:')?choices[Number(action.slice(7))]?.action:action;
  if(selected==='close'){p.ui=null;p.consumeInput=true;}
  else if(choices.some(choice=>choice.action===selected)){
    if(selected.startsWith('guide:')){
      const destination=startHogwartsDirections(g,p,selected.slice(6));
      if(!destination){ui.directionsNotice='I can’t find an open passage from here. Try a portrait near another landing.';return true;}
      p.ui=null;p.consumeInput=true;g.message?.(`Follow the dots to ${destination.name}.`);
    }else if(selected==='directions-next'||selected==='directions-prev'){
      ui.directionsPage=(ui.directionsPage||0)+(selected==='directions-next'?1:-1);ui.index=0;delete ui.directionsNotice;
    }else if(selected.startsWith('sitter:')){
      const id=selected.slice(7);
      Object.assign(ui,{sitterId:id,npcId:`portrait:${id}`,node:'greeting',index:0});
    }else Object.assign(ui,{node:selected,index:0,directionsPage:0,directionsNotice:''});
  }
  return true;
}
