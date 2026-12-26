export const wildBoardPortal={followSeconds:20,revealSeconds:2.4,suctionSeconds:.76,travelTotals:[5,8],sound:'portal'};
export const boardSites={
 home:{name:'Homestead',color:'#82e6b4',closing:'sparks'},
 bayou:{name:'Reedwatch Camp',x:13200,y:2400,color:'#83df84',closing:'frogs'},
 jungle:{name:'Jade Courtyard',x:3300,y:2900,color:'#e7ad59',closing:'birds'},
 desert:{name:'Buried Pyramid',x:9070,y:-1580,color:'#edbd67',closing:'sand'},
 shadow:{name:'Veil Reliquary',room:'shadow',x:8000,y:4450,color:'#bc90ec',closing:'shadows'},
 ice:{name:'Frozen Explorer Cache',x:8100,y:5200,color:'#a0dff5',closing:'snow'},
 beach:{name:'Driftwood Cove',x:11300,y:8550,color:'#71dacc',closing:'brine'},
 cemetery:{name:'Forgotten Burial Ground',x:3700,y:6350,color:'#b19ed5',closing:'bats'},
 caverns:{name:'Crystal Grotto',room:'caverns',x:8272,y:4424,color:'#91d9ed',closing:'crystals'},
 well:{name:'Fern Glade',x:6500,y:3650,color:'#9ed8ac',closing:'sparks'},
 mossbell:{name:'Mossbell Hollow',x:12624,y:4922,color:'#97e366',closing:'slimes'},
};
export const wildBoardCards=[
  {"id":"wild-1","name":"The Dreadmane at the Door","classic":"The Dreadmane wakes","site":"home","actors":["dreadmane_lion"],"mode":"defeat","steps":["Defeat the Dreadmane"],"verse":"A golden mane darkens the door.\nBring Dreadmane down before the roar.","prop":"tracks"},
  {"id":"wild-2","name":"The Hunter Counts to 120","classic":"The longest two minutes","site":"home","actors":["hunter"],"mode":"survive","steps":["Survive the Hunter for 120 seconds"],"verse":"The hunter marks the hour in red.\nLast two minutes. Stay ahead.","prop":"trap","limit":120},
  {"id":"wild-3","name":"The Pond Has a War Drum","classic":"The kelpguard shore goblins","site":"home","actors":["shore_goblin","shore_goblin","shore_goblin"],"mode":"defeat","steps":["Break the pond raid"],"verse":"Three raiders rise where lilies sway.\nDefend the pond. Drive them away.","prop":"drum","formation":"pond"},
  {"id":"wild-4","name":"Someone Knocked from Underground","classic":"The graves answer","site":"home","actors":["zombie","zombie","zombie"],"mode":"defeat","steps":["Defend the board — 20 zombies"],"houseRaid":true,"verse":"Three cold hands knock beneath the floor.\nLay them to rest and bar the door.","prop":"seal","tip":"Zombies emerge inside and outside. Defend the board, then face the Bellkeeper and four runners."},
  {"id":"wild-5","name":"The Horned King Wants His Chair","classic":"The horned king","site":"home","actors":["skeleton_boss"],"mode":"defeat","steps":["Defeat the Horned King"],"verse":"A crown of horns has claimed a throne.\nStrike down the king of hollow bone.","prop":"throne"},
  {"id":"wild-6","weather":"rain","name":"Rain on the Supplies","classic":"The roof remembers rain","site":"home","actors":[],"mode":"carry","steps":["Bring the three crates indoors","Open the sheltered crates"],"verse":"The clouds let loose a hungry tide.\nCarry three dry crates safe inside.","prop":"crate","mechanic":"dry-supplies"},
  {"id":"wild-8","weather":"thunder","name":"Count Between the Flashes","classic":"A knock from the sky","site":"home","actors":[],"mode":"trail","steps":["Carry the rod outside and place it in the yard"],"verse":"The sky takes aim with forks of white.\nTake one rod outside to ground its bite.","prop":"rod","hazard":"lightning"},
  {"id":"wild-9","name":"The House Takes Root","classic":"The room takes root","site":"home","actors":["vine","vine","vine"],"mode":"defeat","steps":["Cut the three flowering knots"],"verse":"Three knotted blooms have split the floor.\nCut every vine to free the door.","prop":"vine"},
  {"id":"wild-10","name":"Don't Pick the Red Ones","classic":"A bristling garden","site":"home","actors":["poison_pod","poison_pod","poison_pod"],"mode":"defeat","steps":["Clear a lane through the pods"],"verse":"Red pods swell with poison breath.\nClear a path through seeds of death.","prop":"pod","hazard":"poison"},
  {"id":"wild-11","name":"A Mouth in the Flower Bed","classic":"A hungry bloom","site":"home","actors":["carnivorous_flower","carnivorous_flower"],"mode":"defeat","steps":["Uproot the invading blooms (0/5)"],"verse":"Two hungry blooms creep through the hall.\nA greater root may break the wall.","prop":"flower"},
  {"id":"wild-12","name":"The Kitchen Owes Bananas","classic":"A debt of bananas","site":"home","actors":["monkey","monkey","monkey","monkey","monkey","monkey","monkey","monkey"],"mode":"trail","steps":["Find the kitchen banana","Find the study banana","Find the living room banana"],"verse":"Eight monkeys raid the kitchen floor.\nFind three bananas; they raid no more.","prop":"banana","mechanic":"kitchen-monkeys"},
  {"id":"wild-13","name":"A Thousand Guests for Supper","classic":"A thousand little wings","site":"home","actors":["bee","bee","bee"],"mode":"defeat","steps":["Drive off the swarm"],"verse":"The hive has sent its golden storm.\nStand your ground and break the swarm.","prop":"hive"},
  {"id":"wild-14","name":"Twenty Thunders Down the Drive","classic":"Twenty thunders","site":"home","actors":[],"mode":"survive","steps":["Stand clear of the piano. Only animals you hit will fight back."],"verse":"Hooves will thunder through the hall.\nStep aside and strike none at all.","hazard":"stampede"},
  {"id":"wild-15","name":"The Spring Lamb Is a Wolf","classic":"The wolf pack","site":"home","actors":["wolf","wolf"],"mode":"defeat","steps":["Defeat the wolves"],"verse":"Two fleeces hide two sets of teeth.\nDefeat the wolves that lurk beneath.","prop":"sheep"},
  {"id":"wild-16","name":"The Scarecrow's Last Harvest","classic":"The last harvest","site":"home","actors":["squashling","grim_reaper"],"mode":"defeat","steps":["Stop the harvest"],"verse":"The reaper seeks a feast tonight.\nTake his crop and win the fight.","prop":"pumpkin","mechanic":"harvest"},
  {"id":"wild-18","name":"The Merchant Under the Hedge","classic":"A bargain with the bushes","site":"home","actors":[],"mode":"rest","steps":["Visit the merchant's hedge"],"verse":"A striped roof stirs behind the hedge.\nSeek the trader at its edge.","prop":"shop","mechanic":"trade"},
  {"id":"wild-19","name":"Eyes in the Bayou","classic":"Eyes in the water","site":"bayou","actors":["crocodile"],"mode":"defeat","steps":["Defeat the crocodile"],"verse":"Two eyes float where lilies grow.\nSlay the jaws that wait below.","prop":"lantern","hazard":"ripples"},
  {"id":"wild-20","name":"The Lamps That Walk","classic":"Lanterns in the reeds","site":"bayou","actors":[],"mode":"trail","steps":["Find the reflected light","Follow the second reflection","Light the real lantern"],"verse":"Two false flames dance on the stream.\nLight the lamp beyond their gleam.","prop":"lantern","mechanic":"reflection"},
  {"id":"wild-21","name":"The Emerald Ferry","classic":"The emerald river coils","site":"bayou","actors":["anaconda"],"mode":"defeat","steps":["Defeat the anaconda"],"verse":"A living rope coils round the boat.\nDefeat the snake and stay afloat.","prop":"rope"},
  {"id":"wild-22","name":"Keeper of the Jade Stair","classic":"Keeper of the jade stair","site":"jungle","actors":["gorilla"],"mode":"defeat","steps":["Defeat the gorilla"],"verse":"A silver back guards steps of jade.\nDefeat the ape beneath the shade.","prop":"fruit"},
  {"id":"wild-23","name":"The Hanging-Root Heist","classic":"Raiders of the hanging roots","site":"jungle","actors":["monkey","monkey"],"mode":"trail","steps":["Find the colored strap","Lower the pack","Collect the charm"],"verse":"Trace the strap where branches sway.\nLower the pack. Take the charm away.","prop":"pack","mechanic":"straps"},
  {"id":"wild-24","name":"The Jungle Looks Back","classic":"The Jade Watcher’s Court","site":"jungle","actors":["watcher"],"mode":"trail","steps":["Turn the western eye","Turn the eastern eye","Turn the center eye"],"verse":"Three stone eyes stare through the vines.\nTurn each eye until it shines.","prop":"eye","hazard":"gaze"},
  {"id":"wild-25","name":"A Door in the Dunes","classic":"The dunes take flight","site":"desert","actors":[],"mode":"trail","steps":["Find the red pennant","Reach the windbreak","Open the buried door"],"verse":"A red flag whips above the sand.\nFind the door beneath the land.","prop":"flag","hazard":"sandstorm"},
  {"id":"wild-26","name":"The Ground Has Teeth","classic":"Sand jaws","site":"desert","actors":["burrower","burrower"],"mode":"defeat","steps":["Stop the burrowers"],"verse":"Two mouths stir beneath your feet.\nDrive them back below the heat.","prop":"stone"},
  {"id":"wild-27","name":"The Dune Matriarch's Crown","classic":"The dune matriarch","site":"desert","actors":["scorpion_boss"],"mode":"defeat","steps":["Defeat the scorpion king"],"verse":"A crown of salt, a sting unseen.\nBring down the armored desert queen.","prop":"crown"},
  {"id":"wild-28","name":"Keep the Last Lights","classic":"Keep the last lights","site":"shadow","actors":[],"mode":"carry","steps":["Take the spark","Light the near ward","Light the high ward","Light the last ward"],"verse":"One spark must cross the land of night.\nGive all three wards a tongue of light.","prop":"ward","mechanic":"wards"},
  {"id":"wild-29","name":"Hounds Beyond the Veil","classic":"Hounds beyond the veil","site":"shadow","actors":["murk_wolf","murk_wolf"],"mode":"defeat","steps":["Defeat the murk wolves"],"verse":"Two howls escape the looking glass.\nSlay both hounds before you pass.","prop":"mirror"},
  {"id":"wild-30","name":"When the Smoke Knows Your Name","classic":"When the Smoke Walks","site":"shadow","actors":["smoke_monster"],"mode":"trail","steps":["Reach the stone shelter","Ring the signal bell"],"verse":"When smoke calls out, seek walls of stone.\nRing the bell and drown its tone.","prop":"bell","hazard":"smoke"},
  {"id":"wild-31","name":"Ghosts of Frostmere","classic":"Ghosts of the glacier","site":"ice","actors":["snow_leopard"],"mode":"defeat","steps":["Defeat the snow leopard"],"verse":"A spotted ghost stalks through the snow.\nLay the silent hunter low.","prop":"tracks"},
  {"id":"wild-32","name":"Winter on Blue Wings","classic":"Winter on blue wings","site":"ice","actors":["dragon"],"mode":"defeat","steps":["Defeat the dragon"],"verse":"Blue wings eclipse the frozen lake.\nBring down the dragon in their wake.","prop":"sled","hazard":"frost"},
  {"id":"wild-33","name":"The Frost Throne Demands Tribute","classic":"The frost throne","site":"ice","actors":["skeleton_wizard"],"mode":"defeat","steps":["Defeat the wizard"],"verse":"The frost throne hides a wizard’s face.\nDefeat the mage who rules this place.","prop":"bridge"},
  {"id":"wild-34","name":"The Bay Rings Eight Bells","classic":"The drowned crew returns","site":"beach","actors":["skeleton_deckhand","skeleton_deckhand"],"mode":"defeat","steps":["Repel the deckhands"],"verse":"Two dead sailors haunt the bay.\nSend both deckhands on their way.","prop":"bell"},
  {"id":"wild-35","name":"A Low Sweep over South Beach","classic":"A low sweep","site":"beach","actors":["pelican"],"mode":"trail","steps":["Follow the shadow","Catch the falling charm"],"verse":"A long beak skims the breaking wave.\nCatch the charm the seabird gave.","prop":"feather","mechanic":"toss"},
  {"id":"wild-36","name":"The Bell beneath the Cemetery","classic":"The bell tower stirs","site":"cemetery","actors":["bat","bat","bat"],"mode":"defeat","steps":["Clear the bats"],"verse":"Three shadows hang above the dead.\nStrike the bats that wheel overhead.","prop":"crypt"},
  {"id":"wild-37","name":"The Banshee at the Crossing","classic":"The mourning keeper","site":"cemetery","actors":["banshee_queen"],"mode":"defeat","steps":["Defeat the banshee queen"],"verse":"A queen’s cry chills the burial ground.\nSilence her to still the sound.","prop":"lantern","hazard":"wail"},
  {"id":"wild-38","name":"The Bone Carver's Missing Piece","classic":"The Bone Carver","site":"cemetery","actors":["bone_carver"],"mode":"trail","steps":["Find the crooked shadow","Return the missing bone"],"verse":"A crooked shadow walks alone.\nTrack it down. Return the bone.","prop":"bone","mechanic":"shadow"},
  {"id":"wild-39","name":"The Mountain Sings Back","classic":"The singing geodes","site":"caverns","actors":["bat","bat"],"mode":"trail","steps":["Ring the low crystal","Ring the high crystal","Ring the middle crystal"],"verse":"Three notes unlock the mountain’s heart.\nLow, high, then middle. Play your part.","prop":"crystal","mechanic":"melody","pattern":[0,2,1]},
  {"id":"wild-40","name":"The Crystal Sentries Change Guard","classic":"The crystal sentries","site":"caverns","actors":["crystal_golem","crystal_golem"],"mode":"defeat","steps":["Break the crystal golems"],"verse":"Two crystal guards stand side by side.\nShatter both where echoes hide.","prop":"stone"},
  {"id":"wild-41","name":"The Ivory King's Footprints","classic":"The ivory king","site":"desert","actors":["white_lion"],"mode":"defeat","steps":["Defeat the white lion"],"verse":"White paws cross the burning sand.\nBring the pale king down by hand.","prop":"tracks"},
  {"id":"wild-42","name":"The Old Well Has Two Ends","classic":"The old well","site":"well","actors":[],"mode":"trail","steps":["Find the traveler","Turn the far crank","Raise the traveler"],"verse":"A voice calls up from far below.\nTurn the crank and raise them slow.","prop":"winch","mechanic":"winch"},
  {id:'mireheart',prop:'mireheart',name:'The Hollow Rings Once',classic:'The green that moved',site:'mossbell',actors:[],mode:'mireheart',steps:['Defeat Mireheart in Mossbell Hollow'],verse:'One bell wakes the roots below.\nDefeat Mireheart where mosses grow.'},
  {id:'jade-tiger',prop:'tracks',name:'Stripes across the Stair',classic:'Stripes in the sanctum',site:'jungle',actors:['tiger'],mode:'trail',steps:['Find the tiger tracks','Reach the ruined stair'],verse:'Follow stripes through jungle air.\nFind the prints, then climb the stair.'},
];
// Retired incomplete home lantern objective, not ordinary lantern art or
// the separate Bayou lantern quest. Older custom packs may still contain it.
export const isRetiredLanternCard=card=>card?.id==='wild-7';
export function retireLanternBoardState(s){
 if(!s)return false;
 let changed=false;
 if(s.quests?.some(q=>isRetiredLanternCard(q.card))){
  s.quests=s.quests.filter(q=>!isRetiredLanternCard(q.card));changed=true;
 }
 if(isRetiredLanternCard(s.forecast)){delete s.forecast;changed=true;}
 if(isRetiredLanternCard(s.roll?.homeCard?.card)){delete s.roll.homeCard;changed=true;}
 if(s.event?.cardId==='wild-7'||s.event?.name==='The White Hush Comes Home'){
  s.event=null;changed=true;
 }
 if(s.cardHistory?.includes('wild-7')){s.cardHistory=s.cardHistory.filter(id=>id!=='wild-7');changed=true;}
 return changed;
}
export function canStampede(t){
 return !!t.finalGame&&!t.finalGame.opened&&!t.design?.activeRoom;
}
export function drawWildBoardCard(g,s,travel){
 const eligible=wildBoardCards.filter(c=>!isRetiredLanternCard(c)&&c.id!=='wild-17'&&!(c.id==='wild-4'&&s.quests?.some(q=>q.card.id==='wild-4'&&!q.done))&&(travel||c.hazard!=='stampede'||canStampede(g.trainTest))&&(c.site!=='home')===travel&&!(c.mode==='mireheart'&&g.trainTest.wildSlimeHollow?.cleared));
 const used=s.cardHistory??=[];
 let deck=eligible.filter(c=>!used.includes(c.id));
 if(!deck.length){const ids=new Set(eligible.map(c=>c.id));s.cardHistory=used.filter(id=>!ids.has(id));deck=eligible;}
 if(!deck.length)return null;
 const card=deck[Math.min(deck.length-1,Math.floor(g.random()*deck.length))];
 s.cardHistory.push(card.id);
 return structuredClone(card);
}

export function applyWildBoardPack(pack){
 if(!pack||!Array.isArray(pack.cards)||!pack.sites?.home)throw Error('A board pack needs cards and a Homestead site.');
 const ids=new Set();
 for(const [id,s] of Object.entries(pack.sites)){
  if(!s.name||!/^#[a-fA-F0-9]{6}$/.test(s.color)||id!=='home'&&(!Number.isFinite(s.x)||!Number.isFinite(s.y)))throw Error('Invalid destination '+id);
 }
 for(const c of pack.cards){
  if(typeof c.id!=='string'||!c.id||ids.has(c.id)||typeof c.name!=='string'||!c.name||!Object.hasOwn(pack.sites,c.site)||!['trail','carry','challenge','defeat','survive','rest','mireheart'].includes(c.mode)||!Array.isArray(c.actors)||!c.actors.every(k=>typeof k==='string')||!Array.isArray(c.steps)||!c.steps.length||!c.steps.every(v=>typeof v==='string'&&v.trim()))throw Error('Invalid card '+(c?.id||''));
  ids.add(c.id);
 }
 if(!pack.cards.some(c=>c.site==='home'&&!isRetiredLanternCard(c))||!pack.cards.some(c=>c.site!=='home'&&c.mode!=='mireheart'))throw Error('Include Homestead and travel cards.');
 if(pack.portal){
  for(const k of ['followSeconds','revealSeconds','suctionSeconds'])if(!Number.isFinite(pack.portal[k])||pack.portal[k]<=0||pack.portal[k]>180)throw Error('Invalid portal timing '+k);
  if(!Array.isArray(pack.portal.travelTotals)||!pack.portal.travelTotals.length||!pack.portal.travelTotals.every(v=>Number.isInteger(v)&&v>=1&&v<=12))throw Error('Use die totals from 1 through 12.');
 }
 const copy=structuredClone(pack);
 if(copy.portal)Object.assign(wildBoardPortal,copy.portal);
 wildBoardCards.splice(0,wildBoardCards.length,...copy.cards.filter(c=>!isRetiredLanternCard(c)));
 for(const id of Object.keys(boardSites))delete boardSites[id];
 Object.assign(boardSites,copy.sites);
}
