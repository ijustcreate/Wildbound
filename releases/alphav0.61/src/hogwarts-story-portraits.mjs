import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {SANTA_APPEARANCE} from './christmas.mjs';
import {SANTA_EQUIPMENT} from './christmas-items.mjs';
import {BUCKBEAK,DIAGON_VISITING_ADVENTURERS,DIAGON_VISITING_CREATURES,FAWKES} from './diagon-visiting-adventurers.mjs';
import {DIAGON_VISITING_WIZARDS} from './diagon-visiting-wizards.mjs';
import {greyhavenCastLook} from './greyhaven-cast-art.mjs';
import {HOGWARTS_CAST} from './hogwarts-cast-schedule.mjs';
import {LAGOON_MERMAID_PROFILES} from './lagoon-mermaids.mjs';
import {MYSTERY_INC_PROFILES} from './mystery-inc.mjs';
import {PIRATE_CREW} from './pirate-crew-data.mjs';
import {GREYHAVEN_RESIDENT_PROFILES} from './wild-castle-residents.mjs';
import {WIZARD_CARDS} from './wizard-cards.mjs';

const story=(title,greeting,question,answer,second,reply)=>({title,greeting,question,answer,second,reply});
const subjects={
  peter:story('Neverland scout','The smallest star in this picture is the first one I look for. It’s the only one the painter put in the right place.',
    'What is beyond the lagoon?','The wind changes past the reef. When it comes from the trees you can smell rain before the water gets a single dimple.',
    'Do you visit the ship?','On a good night I tip the ship’s bell with my heel. Smee has begun polishing it with one hand over the clapper.'),
  hook:story('Captain of the ship','Someone has rung this bell twice since dusk. The tide does not have hands, so I am looking at the boy across the way.',
    'What are you watching for?','The lantern will go under if the reef catches the rudder. I can judge the turn by its reflection in the water.',
    'What happens when Peter visits?','I am quite capable of defending this deck with a painting knife. Smee insists it is the dinner knife.'),
  smee:story('Boatswain','I tied the bell rope in a reef knot. Either the boy knows knots or it was never tied to begin with.',
    'Can pictures share a sound?','I hear the splash from Peter’s lagoon when he lands badly. I cannot hear him when he thinks he has landed well.',
    'Are you staying aboard?','Someone has to keep an eye on the lantern. The captain would put it to bed with a blanket if I let him.'),
  robin:story('Greenwood archer','There’s a loose fleck of paint on that far oak. If it’s still there tomorrow I’ll have a mark to shoot at.',
    'How do you aim between the trees?','I watch the bracken at the height of the arrow. The leaves at my boots tell me a different story.',
    'Why visit Marian’s frame?','Her north road continues past the edge of mine. We take turns looking down the last bend.'),
  marian:story('Greenwood guide','I’ve been marking the cottages that leave a light in the window. It’s an easy road to lose in the rain.',
    'What is on your map?','The dry paths. The painter made the brook too blue, but she got the spring flood exactly where I remember it.',
    'Does Robin help with the map?','If I show him a road he shows me the one that somebody trying to avoid a road would actually take.'),
  merlin:story('Astronomer of Greyhaven','The stars in this study move once a night. I’m trying to make my pen do the same without missing the inkwell.',
    'What is Wart learning?','How to measure a shadow without stepping on it. We started with the owl, who took this personally.',
    'What are you tracing?','An old transit line. When the painted hour meets the castle hour, I can run the wand along the whole line.'),
  wart:story('Page of Greyhaven','The sword’s new. The nick in the table is painted in. I’m under strict orders to keep those two facts separate.',
    'How do you practice in a painting?','Short steps and a wooden blade. Kay made me repeat the same turn until I stopped scraping the stones.',
    'Could you ask Merlin about the chart?','If you see him drawing with the wand, wait until he puts the point down. His last constellation ended up on my sleeve.'),
  fred:story('Mystery Inc.','I’ve been measuring where this room’s floorboards squeak. The noise moves, but it always comes back to that corner.',
    'Have you built a trap?','There’s thread across the bottom of the back arch. It shakes the bell before anything can get to our frame.',
    'What if the clue moves paintings?','Daphne is watching the neighbor scene. I’d give her the first word on where it went.'),
  velma:story('Mystery Inc.','The painter put five windows on the outside and four on the inside. This is the first time that kind of oversight has helped me.',
    'What did you notice?','There’s a painted mirror in the last window. Walk right, then look left. The reflection skips a pane.',
    'What’s Scooby following?','Oil on the staircase and a biscuit in Shaggy’s pocket. So far he has investigated both with equal seriousness.'),
  shaggy:story('Mystery Inc.','Every time I turn my back on that picnic basket the lid moves. Scoob says it’s a clue.',
    'Do you know what happened?','I know that I left two sandwiches, there’s one now, and the suspected party is sitting on my left.',
    'What are you looking out for?','More sandwiches, for one thing. Oh, and anyone with the nerve to come through that dark doorway.'),
  scooby:story('Mystery Inc.','Rhello! You smell like the real side of the frame.',
    'Find anything behind you?','Rruff! A loose floorboard. And a crumb!',
    'Who took the sandwich?','Ruh-roh. Rask the basket.'),
  daphne:story('Mystery Inc.','One curtain stays absolutely still whenever the sea turns rough. That’s the one I keep an eye on.',
    'Did you find a secret passage?','Look for a little strip of lamp gold on the bottom of the wall. It only appears when something opens on the other side.',
    'Does the team visit this frame?','Fred checks the latch. Velma checks the shadows. I check whether both have started arguing about the same thing.'),
};

const greyhavenNames={
  'greyhaven-mim':'Madam Mim','greyhaven-ector':'Sir Ector','greyhaven-kay':'Kay',
  'greyhaven-robin':'Robin Hood','greyhaven-little-john':'Little John','greyhaven-marian':'Maid Marian',
};
const motions=['scan','pace','signal','ponder','reach','study'];
const wizardActivities={
  harry_potter:['cast','The ink has started dodging my wand. Hermione says I ought to stop trying to catch it.','What are you practising?','A shield small enough to keep the ink from spilling over the edges. It only needs to hold for one second.'],
  hermione_granger:['study','The right-hand margin keeps narrowing when somebody turns a page. I’m saving it for the last calculation.','What is wrong with the ink?','It follows the grain of the canvas. If you add a margin there, the letters will settle instead of running downhill.'],
  ron_weasley:['ponder','Someone painted both kings with the same face. Now neither of them will answer when I call check.','How are you going to finish the game?','The rook knows which side it’s on. I’m trying to make the king follow it.'],
  albus_dumbledore:['reach','I am waiting for the tea to decide whether it wants to be painted with steam.','Is it warm in the painting?','Only when Minerva points out that I have forgotten to pour her a cup.'],
  minerva_mcgonagall:['scan','The drapery moves whenever somebody tells a fib. It has been moving most of the afternoon.','Can you transfigure paint?','I can make the thread behave itself for a minute. The shape it started in has a rather determined memory.'],
  severus_snape:['study','Keep that sleeve away from the low shelf. Its contents have already been mislabeled once.','What are you checking?','The bottom of the label. Dried asphodel can be distinguished from licorice by the root fibers, if you bother to look.'],
  rubeus_hagrid:['tend','The little fellow in the far corner has started collecting my buttons. I’ve got two left.','Is the niffler up to something?','He’s making a nest out of the brass ones. The wooden one I gave him is still right where he dropped it.'],
  sirius_black:['pace','I walk the perimeter after dusk. The far wall always has one more step than I count in daylight.','What are you looking for?','A loose stone. Remus is convinced the painter put one in to see whether any of us would notice.'],
  remus_lupin:['study','I keep an index to the things we hear through this wall. “Footstep” has seven different entries.','What sound is easiest to miss?','The pause before someone changes their mind. Sirius says I ought to put that one under silence.'],
  neville_longbottom:['tend','The leaves on this side turn first. I think the terracotta warms unevenly.','Will they grow farther?','I’ve left a little soil by the outer edge. If the stem gets there before the paint dries, we may find out.'],
  luna_lovegood:['scan','There is a star in the lower left that goes out whenever a real person looks directly at it.','How do I see it?','Watch the next one over. The corner star comes back as soon as you give it a little privacy.'],
  ginny_weasley:['signal','I tossed a ribbon high enough to catch on the painted gutter. Now I’m trying to get it down without telling anyone.','Does anything ever fall out?','A ribbon will if you let it catch the draft. Ours always seems to blow back into the scene.'],
  draco_malfoy:['reach','I set the bottles in order of usefulness. Professor Snape set them back in order of danger.','Which one is really the most dangerous?','The unmarked one. That is why I am writing a label before touching it again.'],
  fred_weasley:['cast','That little spark was the trial version. I put the label on this one myself.','What happens next?','It climbs the curtains and sets off the bell. It used to do those in the other order.'],
  george_weasley:['tend','If you find an unmarked parcel in the hall, I’ve already told Fred he should pick it up.','What is in your parcel?','A firework that thinks it is a doorbell. We are working on persuading it to ring only once.'],
  molly_weasley:['salute','I put the kettle on again. Arthur can take anything apart except the cupboard latch that needs fixing.','Who is coming for tea?','Anybody who has the time to sit before the water boils. We always have another cup.'],
  arthur_weasley:['ponder','I watched a hinge on the real side of the frame for a week. The pin is smaller than I remembered.','Are you mending the latch?','Molly has asked three times. I intend to get it exactly right, so that is likely to become four.'],
  bellatrix_lestrange:['cast','Everything looks better when the lamplight reaches it from below. Certainly your shadow does.','What are you watching?','See how he never looks at the corner of the frame. There’s a scrap of something bright tucked beneath the paint.'],
  lord_voldemort:['guard','The castle changes its arrangement every time I look out here. I still recognize the direction of the lake.','Why watch the lake?','A reflection can retain a shape that the builder has erased. Sometimes that is the only place to find it.'],
  garrick_ollivander:['study','There is a wand box behind the third book. The painter put it there so the shade along the grain would look right.','What would you put in it?','Pear with a fine spring. A wand listens differently after it has spent a night inside a box that fits.'],
};

function painted(id,spec,routine,topic){
  return {id,name:spec.name,appearance:{...DEFAULT_APPEARANCE,...(spec.appearance??spec.look)},equipment:spec.equipment??spec.gear??{},
    ...spec.paint,activity:routine,topic};
}

function scenery(spec){
  return story(spec.title??spec.role??'Painted guest',
    spec.social??spec.line??spec.greeting??`I take my turn minding this frame. Someone always has to keep an eye on the edges.`,
    spec.question??'What brings you to this frame?',
    spec.story??spec.answer??spec.reply??spec.clue??spec.description??spec.shifts?.[0]?.answer??'Wait until someone moves, then you can see the path behind us.',
    'Can you show me what you do here?',
    spec.topic?.text??spec.shifts?.[1]?.answer??'Watch for a moment. If you stand still, you can see much farther into the picture.');
}

// Built lazily because the original encounter definitions also participate in the world import graph.
export function makeHogwartsStoryPortraits(picture){
  const cast=new Map();
  const add=(id,spec,routine,topic=subjects[id]??scenery(spec))=>{
    cast.set(id,painted(id,spec,routine,topic));
  };
  add('peter',{
    name:'Peter Pan',appearance:{build:'slim',skin:'#d8a87a',hair:'shag',hairColor:'#a34d35',eyeColor:'#5f886f',
      shirt:'#4f794e',pants:'#656849',shoes:'#55403d',face:'freckles'},
    equipment:{back:'hogwarts_scarf_green'},
  },'hover');
  for(const crew of PIRATE_CREW){
    const routine={hook:'salute',smee:'tend',nell:'scan',bram:'reach',orla:'study',rook:'tend',lazy:'doze'}[crew.key];
    add(crew.key==='orla'?'orla-vane':crew.key,{...crew,paint:crew.dye?{field:{cosmetics:{dye:crew.dye}}}:{}},routine);
  }
  for(const [baseId,name] of Object.entries(greyhavenNames)){
    const id=baseId.slice(10),look=greyhavenCastLook({},baseId);
    const routine={mim:'cast',ector:'salute',kay:'pace',robin:'aim','little-john':'guard',marian:'study'}[id];
    add(id,{name,...look,paint:{greyhavenCostume:look.greyhavenCostume,greyhavenScale:look.greyhavenScale}},routine);
  }
  for(const resident of GREYHAVEN_RESIDENT_PROFILES){
    const id=resident.id.slice(10);
    add(id,resident,id==='merlin'?'cast':'practice');
  }
  for(const person of MYSTERY_INC_PROFILES) {
    add(person.id,{...person,paint:person.dog?{portraitForm:'dog',kind:person.kind,sprite:person.sprite}:{}},
      {fred:'tend',velma:'ponder',daphne:'scan',shaggy:'reach',scooby:'sniff'}[person.id]);
  }
  for(const mermaid of LAGOON_MERMAID_PROFILES){
    const {mermaidPose,mermaidStyle,mermaidPhase}=mermaid;
    add(mermaid.id,{...mermaid,paint:{portraitForm:'mermaid',mermaidPose,mermaidStyle,mermaidPhase}},mermaidPose==='swim'?'swim':'study');
  }
  add('archimedes',{name:'Archimedes',paint:{portraitForm:'owl',owlVariant:'archimedes',visualSeed:41}},'scan',
    story('Owl of Greyhaven','I watched you count the steps. You walked past three that I would have skipped.',
      'What have you seen tonight?','The rain cleared before the bells, and the study window creaked half a minute early.',
      'What do you look for from your perch?','A reader who turns the page without tugging at the corner. I have not found one yet.'));
  add('santa',{name:'Santa',appearance:SANTA_APPEARANCE,equipment:SANTA_EQUIPMENT},'salute',
    story('Winter traveler','There’s a painted post road beyond the trees. The wagon ruts vanish when the snow in this picture starts falling.',
      'Do letters reach a painting?','If you read one nearby, I can still hear it. Give the quiet words a moment to get here.',
      'How do you know it’s time to leave?','When the winter moon touches the roof, the reindeer give me the look that says I’ve stayed one story too long.'));
  for(const wizard of WIZARD_CARDS){
    const id=wizard.id;
    const [activity,greeting,question,answer]=wizardActivities[id]??['scan','I’ve been watching the hall from this frame.','What are you watching?','The people who stop long enough for the picture to move.'];
    add(id,wizard,activity,story('Wizard card sitter',greeting,question,answer,'What does your card say?',wizard.description));
  }
  for(const [i,visitor] of [...DIAGON_VISITING_WIZARDS,...DIAGON_VISITING_ADVENTURERS,...DIAGON_VISITING_CREATURES,FAWKES,BUCKBEAK].entries()){
    const id=visitor.id.replaceAll('-','_');
    if(cast.has(id))continue;
    const form=visitor.visitorCreature?'creature':visitor.visitorForm;
    add(id,{...visitor,paint:form?{portraitForm:form,visitorForm:visitor.visitorForm,visitorCreature:visitor.visitorCreature,npcId:visitor.id}:{}},
      visitor.visitorForm==='poltergeist'?'hover':motions[i%motions.length],visitor.silent?null:undefined);
  }
  for(const [i,member] of HOGWARTS_CAST.entries()){
    if(cast.has(member.id))continue;
    add(member.id,member,motions[i%motions.length]);
  }

  const F1='hogwarts-floor-1',F2='hogwarts-floor-2',F3='hogwarts-floor-3',B1='hogwarts-b1',B2='hogwarts-b2';
  const display=[
    ['peter-lagoon',F1,648,614,52,36,'verdigris','neverland','scene','peter','nell'],
    ['hook-quarterdeck',F1,683,614,58,38,'brass','ship','scene','hook','smee'],
    ['greenwood-robin',F1,402,672,34,32,'oak','greenwood','bust','robin','little-john'],
    ['greenwood-marian',F1,452,672,47,35,'silver','greenwood','scene','marian'],
    ['hogwarts-student-study',F1,803,495,58,34,'brass','library','scene','harry_potter','hermione_granger','ron_weasley'],
    ['hogwarts-garden-watch',F1,463,437,47,30,'verdigris','garden','scene','pomona_sprout','neville_longbottom'],
    ['wizard-teachers',F1,661,548,45,31,'oak','drape','scene','minerva_mcgonagall','albus_dumbledore'],
    ['wandwright-ollivander',F1,431,206,33,31,'oak','library','bust','garrick_ollivander'],
    ['santa-winter-road',F1,190,750,34,32,'brass','stars','bust','santa'],
    ['weasley-home',F1,390,895,50,31,'oak','drape','scene','arthur_weasley','molly_weasley'],
    ['herbarium-oddities',F1,297,852,58,34,'verdigris','garden','scene','rubeus_hagrid','newt_scamander','newts_niffler'],
    ['mystery-reading',F2,859,424,53,36,'oak','mystery','scene','fred','velma'],
    ['daphne-hidden-door',F2,902,424,33,30,'brass','mystery','bust','daphne'],
    ['mystery-picnic',F2,981,419,53,33,'verdigris','greenwood','scene','shaggy','scooby'],
    ['greyhaven-merlin',F2,635,438,34,32,'brass','stars','bust','merlin'],
    ['greyhaven-wart',F2,665,438,52,35,'oak','stair','scene','wart','kay','ector'],
    ['greyhaven-mim',F2,352,431,33,30,'verdigris','drape','bust','mim'],
    ['three-champions',F2,309,702,58,32,'brass','drape','scene','cedric_diggory','viktor_krum','fleur_delacour'],
    ['hogwarts-twins',F2,271,748,46,31,'brass','library','scene','fred_weasley','george_weasley'],
    ['gilderoy-lockhart',F2,285,843,32,30,'brass','drape','bust','gilderoy_lockhart'],
    ['rita-skeeter',F2,463,748,32,28,'silver','library','bust','rita_skeeter'],
    ['hogwarts-caretakers',F2,820,424,55,34,'oak','library','scene','madam_pince','argus_filch','dobby'],
    ['night-sky-watch',F3,629,483,56,33,'brass','stars','scene','aurora_sinistra','luna_lovegood','ginny_weasley'],
    ['greyhaven-owl',F3,889,438,34,29,'oak','stars','scene','archimedes'],
    ['tower-dawn-watch',F3,253,454,51,31,'oak','stars','scene','fawkes','buckbeak'],
    ['pirates-hold',B1,849,611,56,33,'oak','ship','scene','bram','orla-vane','rook'],
    ['pirate-crows-nest',B1,895,611,35,32,'brass','ship','bust','lazy'],
    ['hogwarts-aurors',B1,475,202,55,33,'silver','library','scene','mad_eye_moody','sirius_black','remus_lupin'],
    ['hogwarts-hauntings',B1,700,483,53,33,'silver','stair','scene','peeves','nearly_headless_nick'],
    ['hogwarts-charms',B1,581,622,33,30,'oak','library','bust','filius_flitwick'],
    ['hogwarts-potions',B2,548,696,39,27,'verdigris','library','scene','severus_snape','draco_malfoy'],
    ['vault-of-shadows',B2,406,198,47,31,'silver','drape','scene','bellatrix_lestrange','lord_voldemort'],
    ['mermaid-lagoon-music',B2,498,291,52,32,'verdigris','neverland','scene','luma','vespera'],
    ['mermaid-lagoon-reef',B2,550,291,51,32,'silver','shore','scene','coralie','neri'],
  ];
  return display.map(([id,floor,x,y,width,height,material,setting,composition,...ids])=>{
    const frame=picture(id,floor,x,y,width,height,material,composition==='bust'?'arched':'carved',setting,...ids.map(id=>cast.get(id)));
    return {...frame,composition};
  });
}

export const storyPortraitVisits=[
  ['peter-lagoon','hook-quarterdeck','peter',12],
  ['greenwood-robin','greenwood-marian','robin',53],
  ['mystery-reading','daphne-hidden-door','velma',23],
  ['greyhaven-wart','greyhaven-merlin','wart',37,-1],
  ['pirates-hold','pirate-crows-nest','rook',5],
];

export const storyPortraitExchanges=[
  {a:'peter',b:'hook',lines:['The bell still works.','Smee, bolt the dusk.']},
  {a:'hook',b:'smee',lines:['Who moved my chart?','The wind, if you ask me.']},
  {a:'robin',b:'marian',lines:['Is the north road dry?','Only as far as the oak.']},
  {a:'merlin',b:'wart',lines:['Keep your blade level.','I am watching the tip.']},
  {a:'fred',b:'velma',lines:['One window too many.','Check the reflection.']},
  {a:'velma',b:'daphne',lines:['Try the left curtain.','There’s a light behind it.']},
  {a:'shaggy',b:'scooby',lines:['Where’s the sandwich?','Ruh… what sandwich?']},
  {a:'bram',b:'orla-vane',lines:['Lamp oil, port rack?','One shelf below it.']},
  {a:'harry_potter',b:'hermione_granger',lines:['The ink’s moving.','Leave the margin blank.']},
  {a:'fred_weasley',b:'george_weasley',lines:['Did you label that?','Depends what it does.']},
  {a:'argus_filch',b:'madam_pince',lines:['Paint footprints again.','Were they red this time?']},
  {a:'severus_snape',b:'draco_malfoy',lines:['Read the second label.','That’s the dried root.']},
  {a:'luma',b:'coralie',lines:['Can you hear the harp?','I could, until she splashed.']},
];
