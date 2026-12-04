export const wildBoardPortal={followSeconds:20,revealSeconds:1.4,suctionSeconds:.76,travelTotals:[5,8],sound:'portal'};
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
  {"id":"wild-1","name":"The Dreadmane at the Door","classic":"The Dreadmane wakes","site":"home","actors":["dreadmane_lion"],"mode":"defeat","steps":["Defeat the Dreadmane"],"verse":"The steps creak twice. The latch turns red. A golden mane ducks down its head.","prop":"tracks"},
  {"id":"wild-2","name":"The Hunter Counts to 120","classic":"The longest two minutes","site":"home","actors":["hunter"],"mode":"survive","steps":["Survive the Hunter for 120 seconds"],"verse":"A trap snaps shut. The birds take flight. Two minutes till you're out of sight.","prop":"trap","limit":120},
  {"id":"wild-3","name":"The Pond Has a War Drum","classic":"The kelpguard shore goblins","site":"home","actors":["shore_goblin","shore_goblin","shore_goblin"],"mode":"defeat","steps":["Break the pond raid"],"verse":"Down in the pond, a drummer grins. The water fills with marching fins.","prop":"drum","formation":"pond"},
  {"id":"wild-4","name":"Someone Knocked from Underground","classic":"The graves answer","site":"home","actors":["zombie","zombie","zombie"],"mode":"trail","steps":["Recover the corner piece","Recover the rim piece","Recover the center seal"],"verse":"Three muddy hands, three hollow knocks. Who took the corners from the box?","prop":"seal","mechanic":"carriers"},
  {"id":"wild-5","name":"The Horned King Wants His Chair","classic":"The horned king","site":"home","actors":["skeleton_boss"],"mode":"challenge","steps":["Sit on the throne","Defeat the Horned King"],"verse":"Four bearers stoop beneath a chair. Sit down and see who meets you there.","prop":"throne","mechanic":"throne"},
  {"id":"wild-6","weather":"rain","name":"Rain Inside the House","classic":"The roof remembers rain","site":"home","actors":[],"mode":"carry","steps":["Pick up dry supplies","Shelter the supplies","Collect the second crate","Shelter the second crate","Collect the last crate","Shelter the last crate"],"verse":"The sky is blue, the shingles dry. Then who's been raining from inside?","prop":"crate","hazard":"leaks"},
  {"id":"wild-7","weather":"snow","name":"The White Hush Comes Home","classic":"The white hush","site":"home","actors":[],"mode":"trail","steps":["Relight the path lantern","Relight the porch lantern","Relight the door lantern"],"verse":"The path goes white. The gate goes gray. Three little flames will show the way.","prop":"lantern","hazard":"whiteout"},
  {"id":"wild-8","weather":"thunder","name":"Count Between the Flashes","classic":"A knock from the sky","site":"home","actors":[],"mode":"trail","steps":["Ground the first strike","Ground the second strike","Ground the last strike"],"verse":"Count the flashes. Mind the rod. Thunder walks the garden sod.","prop":"rod","hazard":"lightning"},
  {"id":"wild-9","name":"The House Takes Root","classic":"The room takes root","site":"home","actors":["vine","vine","vine"],"mode":"defeat","steps":["Cut the three flowering knots"],"verse":"A tendril threads the old keyhole. Three yellow blooms have barred the stroll.","prop":"vine"},
  {"id":"wild-10","name":"Don't Pick the Red Ones","classic":"A bristling garden","site":"home","actors":["poison_pod","poison_pod","poison_pod"],"mode":"defeat","steps":["Clear a lane through the pods"],"verse":"The red ones tremble in their beds. Stand upwind when they shed their heads.","prop":"pod","hazard":"poison"},
  {"id":"wild-11","name":"A Mouth in the Flower Bed","classic":"A hungry bloom","site":"home","actors":["carnivorous_flower"],"mode":"defeat","steps":["Recover the stolen die"],"verse":"A flower leaned across the sill. One die is in its belly still.","prop":"flower"},
  {"id":"wild-12","name":"The Porch Owes Bananas","classic":"A debt of bananas","site":"home","actors":["monkey","monkey"],"mode":"trail","steps":["Find the first throw","Follow the dice cup","Catch the cup"],"verse":"The dice cup rattles overhead. Watch which branch has bowed and fled.","prop":"banana","mechanic":"toss"},
  {"id":"wild-13","name":"A Thousand Guests for Supper","classic":"A thousand little wings","site":"home","actors":["bee","bee","bee"],"mode":"carry","steps":["Lift the hive","Set the hive in the hollow tree"],"verse":"Carry the hive beneath the eaves. The buzzing stops among the leaves.","prop":"hive","mechanic":"hive"},
  {"id":"wild-14","name":"Twenty Thunders Down the Drive","classic":"Twenty thunders","site":"home","actors":["rhino","rhino"],"mode":"trail","steps":["Open the pasture gate","Guide the last calf through"],"verse":"A teacup skips across its tray. Open the gate and clear the way.","prop":"gate","hazard":"stampede"},
  {"id":"wild-15","name":"The Spring Lamb Is a Wolf","classic":"The wolf pack","site":"home","actors":["wolf","wolf"],"mode":"challenge","steps":["Reveal the wolf by lantern light","Defend the pen"],"verse":"One lamb walks softly through the fold. Its shadow has a muzzle bold.","prop":"sheep","mechanic":"impostor"},
  {"id":"wild-16","name":"The Scarecrow's Last Harvest","classic":"The last harvest","site":"home","actors":["squashling","grim_reaper"],"mode":"defeat","steps":["Stop the harvest"],"verse":"Who rolls the pumpkins down the lane? The last rides home upon a cane.","prop":"pumpkin","mechanic":"harvest"},
  {"id":"wild-17","name":"The Board Takes a Breath","classic":"The board takes a breath","site":"home","actors":[],"mode":"rest","steps":["Gather supplies","Ring the supper bell"],"verse":"The wood is warm, the dice lie still. Rest by the fire until your fill.","prop":"bell","mechanic":"rest"},
  {"id":"wild-18","name":"The Merchant Under the Hedge","classic":"A bargain with the bushes","site":"home","actors":[],"mode":"rest","steps":["Visit the merchant's hedge"],"verse":"A striped awning parts the hedge. A merchant clears a tiny ledge.","prop":"shop","mechanic":"trade"},
  {"id":"wild-19","name":"Eyes in the Bayou","classic":"Eyes in the water","site":"bayou","actors":["crocodile"],"mode":"trail","steps":["Reach the far-bank lantern"],"verse":"Two eyes float where lilies grew. The third ripple's coming straight for you.","prop":"lantern","hazard":"ripples"},
  {"id":"wild-20","name":"The Lamps That Walk","classic":"Lanterns in the reeds","site":"bayou","actors":[],"mode":"trail","steps":["Find the reflected light","Follow the second reflection","Light the real lantern"],"verse":"Three lamps bow low to kiss the fen. Just one comes up with light again.","prop":"lantern","mechanic":"reflection"},
  {"id":"wild-21","name":"The Emerald Ferry","classic":"The emerald river coils","site":"bayou","actors":["anaconda"],"mode":"carry","steps":["Loose the ferry rope","Reach the downstream landing"],"verse":"A ferryman tied up his boat. The mooring blinked and cleared its throat.","prop":"rope","mechanic":"ferry"},
  {"id":"wild-22","name":"Keeper of the Jade Stair","classic":"Keeper of the jade stair","site":"jungle","actors":["gorilla"],"mode":"carry","steps":["Lift the golden fruit","Deliver it to the shrine"],"verse":"The keeper drums the stair of jade. Climb with the fruit, or stand and trade.","prop":"fruit","mechanic":"offering"},
  {"id":"wild-23","name":"The Hanging-Root Heist","classic":"Raiders of the hanging roots","site":"jungle","actors":["monkey","monkey"],"mode":"trail","steps":["Find the colored strap","Lower the pack","Collect the charm"],"verse":"Three packs swing high on braided twine. Keep the colored strap in line.","prop":"pack","mechanic":"straps"},
  {"id":"wild-24","name":"The Jungle Looks Back","classic":"The Jade Watcher’s Court","site":"jungle","actors":["watcher"],"mode":"trail","steps":["Turn the western eye","Turn the eastern eye","Turn the center eye"],"verse":"An eye of stone looks down the stair. It turns to find you standing there.","prop":"eye","hazard":"gaze"},
  {"id":"wild-25","name":"A Door in the Dunes","classic":"The dunes take flight","site":"desert","actors":[],"mode":"trail","steps":["Find the red pennant","Reach the windbreak","Open the buried door"],"verse":"A weathered flag, a buried door. The wind will cover both once more.","prop":"flag","hazard":"sandstorm"},
  {"id":"wild-26","name":"The Ground Has Teeth","classic":"Sand jaws","site":"desert","actors":["burrower","burrower"],"mode":"trail","steps":["Reach the first outcrop","Cross to the second shelf"],"verse":"Step stone to stone above the sand. The dunes can hear where boots will land.","prop":"stone","mechanic":"decoy"},
  {"id":"wild-27","name":"The Dune Matriarch's Crown","classic":"The dune matriarch","site":"desert","actors":["scorpion_boss"],"mode":"challenge","steps":["Lift the salt crown","Defeat the matriarch"],"verse":"A crown of salt, a curling tail. Let one strike stone and one prevail.","prop":"crown","mechanic":"crown"},
  {"id":"wild-28","name":"Keep the Last Lights","classic":"Keep the last lights","site":"shadow","actors":[],"mode":"carry","steps":["Take the spark","Light the near ward","Light the high ward","Light the last ward"],"verse":"One wick remains beside the stairs. Share out its spark. The dark is theirs.","prop":"ward","mechanic":"wards"},
  {"id":"wild-29","name":"Hounds Beyond the Veil","classic":"Hounds beyond the veil","site":"shadow","actors":["murk_wolf","murk_wolf"],"mode":"trail","steps":["Turn the first mirror","Turn the second mirror","Light the beacon"],"verse":"Two shadows pace the lantern beam. Turn glass and break the hunting team.","prop":"mirror","mechanic":"mirrors"},
  {"id":"wild-30","name":"When the Smoke Knows Your Name","classic":"When the Smoke Walks","site":"shadow","actors":["smoke_monster"],"mode":"trail","steps":["Reach the stone shelter","Ring the signal bell"],"verse":"You hear your name across the track. Ring once. Let daylight answer back.","prop":"bell","hazard":"smoke"},
  {"id":"wild-31","name":"Ghosts of Frostmere","classic":"Ghosts of the glacier","site":"ice","actors":["snow_leopard"],"mode":"trail","steps":["Find the sled","Follow the boot prints","Find the lost explorer"],"verse":"One boot print leads beyond the sled. Four padded feet have gone ahead.","prop":"tracks","mechanic":"tracks"},
  {"id":"wild-32","name":"Winter on Blue Wings","classic":"Winter on blue wings","site":"ice","actors":["dragon"],"mode":"carry","steps":["Free the supply sledge","Bring the sledge to shelter"],"verse":"Blue wings pass high above the sleigh. Count to three, then haul away.","prop":"sled","hazard":"frost"},
  {"id":"wild-33","name":"The Frost Throne Demands Tribute","classic":"The frost throne","site":"ice","actors":["skeleton_wizard"],"mode":"challenge","steps":["Break the frost seal","Challenge the frost throne"],"verse":"The ferryman once charged a toll. His frozen king still keeps the roll.","prop":"bridge","mechanic":"tribute"},
  {"id":"wild-34","name":"The Bay Rings Eight Bells","classic":"The drowned crew returns","site":"beach","actors":["skeleton_deckhand","skeleton_deckhand"],"mode":"trail","steps":["Climb aboard","Ring the deck bell"],"verse":"A ladder knocks against the swell. Eight fathoms down, they ring the bell.","prop":"bell","mechanic":"deck"},
  {"id":"wild-35","name":"A Low Sweep over South Beach","classic":"A low sweep","site":"beach","actors":["pelican"],"mode":"trail","steps":["Follow the shadow","Catch the falling charm"],"verse":"A silver charm, a yellow beak. Look where the fish disturb the creek.","prop":"feather","mechanic":"toss"},
  {"id":"wild-36","name":"The Bell beneath the Cemetery","classic":"The bell tower stirs","site":"cemetery","actors":["bat","bat","bat"],"mode":"trail","steps":["Listen at the headstone","Open the crypt","Free the bell rope"],"verse":"Beneath the yew, a bell rings twice. The bats know where they keep the dice.","prop":"crypt","mechanic":"tolls"},
  {"id":"wild-37","name":"The Banshee at the Crossing","classic":"The mourning keeper","site":"cemetery","actors":["banshee_queen"],"mode":"carry","steps":["Lift the funeral lantern","Light the unmarked grave"],"verse":"The lamp burns low; the mourners sigh. Take shelter when she draws breath nigh.","prop":"lantern","hazard":"wail"},
  {"id":"wild-38","name":"The Bone Carver's Missing Piece","classic":"The Bone Carver","site":"cemetery","actors":["bone_carver"],"mode":"trail","steps":["Find the crooked shadow","Return the missing bone"],"verse":"One bone casts shade the crooked way. Its missing piece will name the day.","prop":"bone","mechanic":"shadow"},
  {"id":"wild-39","name":"The Mountain Sings Back","classic":"The singing geodes","site":"caverns","actors":["bat","bat"],"mode":"trail","steps":["Ring the low crystal","Ring the high crystal","Ring the middle crystal"],"verse":"Three crystals hum beneath your feet. Flash, listen, then the song repeat.","prop":"crystal","mechanic":"melody","pattern":[0,2,1]},
  {"id":"wild-40","name":"The Crystal Sentries Change Guard","classic":"The crystal sentries","site":"caverns","actors":["crystal_golem","crystal_golem"],"mode":"trail","steps":["Cross the guard post","Reach the cracked wall"],"verse":"Two stone guards change beneath the hill. The crack between them widens still.","prop":"stone","mechanic":"patrol"},
  {"id":"wild-41","name":"The Ivory King's Footprints","classic":"The ivory king","site":"desert","actors":["white_lion"],"mode":"trail","steps":["Find the first paw print","Follow the track","Refill the flask"],"verse":"Wind licks the last print from the dune. A shaded spring lies just past noon.","prop":"tracks","mechanic":"tracks"},
  {"id":"wild-42","name":"The Old Well Has Two Ends","classic":"The old well","site":"well","actors":[],"mode":"trail","steps":["Find the traveler","Turn the far crank","Raise the traveler"],"verse":"A voice below, a crank of brass. The rope runs through like hourglass sand.","prop":"winch","mechanic":"winch"},
  {id:'mireheart',name:'The Hollow Rings Once',classic:'The green that moved',site:'mossbell',actors:[],mode:'mireheart',steps:['Defeat Mireheart in Mossbell Hollow'],verse:'One bell rings and the green earth rolls.'},
  {id:'jade-tiger',name:'Stripes across the Stair',classic:'Stripes in the sanctum',site:'jungle',actors:['tiger'],mode:'trail',steps:['Find the tiger tracks','Reach the ruined stair'],verse:'The stripes cross first. The forest follows.'},
];
export function drawWildBoardCard(g,s,travel){
 const eligible=wildBoardCards.filter(c=>(c.site!=='home')===travel&&!(c.mode==='mireheart'&&g.trainTest.wildSlimeHollow?.cleared));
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
 if(!pack.cards.some(c=>c.site==='home')||!pack.cards.some(c=>c.site!=='home'&&c.mode!=='mireheart'))throw Error('Include Homestead and travel cards.');
 if(pack.portal){
  for(const k of ['followSeconds','revealSeconds','suctionSeconds'])if(!Number.isFinite(pack.portal[k])||pack.portal[k]<=0||pack.portal[k]>180)throw Error('Invalid portal timing '+k);
  if(!Array.isArray(pack.portal.travelTotals)||!pack.portal.travelTotals.length||!pack.portal.travelTotals.every(v=>Number.isInteger(v)&&v>=1&&v<=12))throw Error('Use die totals from 1 through 12.');
 }
 const copy=structuredClone(pack);
 if(copy.portal)Object.assign(wildBoardPortal,copy.portal);
 wildBoardCards.splice(0,wildBoardCards.length,...copy.cards);
 for(const id of Object.keys(boardSites))delete boardSites[id];
 Object.assign(boardSites,copy.sites);
}
