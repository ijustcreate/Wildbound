export const mysteries={
 museum:{
  epilogue:'I spent thirty years looking after that armor. Nobody ever asked who polished it. Then one day a buyer asked me what it was worth.',
  challenge:'Show him the Tuesday label',
  confession:'I made the copy. The historian saw the crate and followed me inside. I locked the door. Look under the address label on crate 47. There are TWO buyers.',
  title:'The Midnight Knight',kind:'skeleton',hp:102,damage:10,speed:68,culprit:'The night curator',snacks:2,
  briefing:'At midnight the knight bowed. Our historian bowed back. When the lights came on, the knight was on its stand and the historian was gone. Now the wall is knocking.',
  clues:{
   plate:'Two labels, one screw. Under “Iron, 1420” is “Plaster copy, Tuesday”. Both have the night curator’s initials.',
   grease:'Twin grease lines run from the pedestal into the records room. There are no boot prints between them.',
   thread:'The dog pulls a padded sleeve out of the lining. In its cuff is a brass key stamped RECORDS.'
  },
  hints:['Read the little sign just west of the armor.','Check the floor in the east gallery.','Try the southwest gallery. Something snagged by the vase.'],
  witness:'I knocked twice on the records room door. Someone knocked twice back. Then I tried a little drum solo. They asked me to stop.',
  question:'How did the knight cross a dusty floor without leaving a single footprint?',
  options:[
   ['Someone wore it and walked','The sleeve fits a person. The dust would still show every step.'],
   ['It rode the pedestal rails'],
   ['It was a projected image','A picture can bow, but it can’t drag two greasy lines across a floor.']
  ],
  theory:'A man in a plaster shell rode the stand straight through the wall. Find the historian before we spring the trap.',
  trap:'Ring the gallery bell',plan:'Ring the bell at the armor, then head left to the placard. Keep the knight near that sign and I can drop the display case over him.',
  steps:[['plate','Lure the knight to the placard · NW']],
  caught:'Clunk! The glass case drops. The knight tries to bow and bumps his head.',
  reveal:'The night curator had packed the real armor for Fog Harbor. Dr Vale made one last label. “Plaster fraud, caught Tuesday.”'
 },
 harbor:{
  epilogue:'You caught me in a net I ordered myself. I should have taken the cheaper one.',
  challenge:'Who paid twice for crate 47?',
  confession:'The theater paid for armor. The illusionist paid me to hide a second parcel in the lining. Blank deeds, a seal and a playbill. He only wanted the seal.',
  title:'The Fog Harbor Diver',kind:'skeleton_wizard',hp:138,damage:12,speed:64,culprit:'The dock superintendent',snacks:3,
  briefing:'We followed the armor’s shipping label here. Three nights, three missing cargoes. Each time a green light rose from the sea and the crew ran. Tonight we watched the light come up through a crack in the dock.',
  clues:{
   manifest:'The superintendent signed for the same cargo twice. Once at noon by freighter, again at midnight by skiff. The skiff has no lights.',
   hose:'Both ends of the short hose are dry. One is threaded for a helmet. The other smells of lamp oil.',
   brass:'A sneeze, then two black paw prints! The warm valve bears the same little lighthouse stamp as the lamps along the pier.'
  },
  hints:['There’s a sodden page by the west crates.','Look below the crates on the east quay.','Follow the narrow pier north. Check around the lamp.'],
  witness:'I counted the lights along the pier. Every time the diver glows, the last lamp goes dark. I counted six times. Seven if you count with your eyes shut.',
  question:'The pier lamp goes dark just as the helmet glows. What feeds that green light?',
  options:[
   ['A lantern on the skiff','Check the second delivery. That boat runs dark.'],
   ['Glowing seawater','Both ends of the hose are dry. Something oily went through it.'],
   ['Oil diverted from the pier lamp']
  ],
  theory:'A dry suit and a borrowed flame. The diver scares off the crew so the same shipment can leave on a second boat.',
  trap:'Start the salvage winch',plan:'Start the winch on the northeast pier. Shut the oil valve to the west, then pull the hose on the southeast quay. The winch will reel in our diver.',
  steps:[['brass','Close the oil valve · N pier'],['hose','Hook the hose to the line · SE quay']],
  caught:'The green light winks out. Up comes the net with one very dry diver and three wet shipping receipts.',
  reveal:'The dock superintendent was selling every load twice. The patrol followed the unlit skiff straight to the missing cargo. One crate was addressed to Gullwatch Keep.'
 },
 keep:{
  epilogue:'I kept this theater alive for fifty years. Every name on that playbill got a curtain call. Mine was printed on the back.',
  challenge:'Hold the deed up to the footlights',
  confession:'Yes, I forged the deed. I wanted my name on the doors. Now look at them. The usher has opened both and let the whole island in for free.',
  title:'The Gullwatch Phantom',kind:'ghost',hp:172,damage:15,speed:78,culprit:'The keeper’s illusionist',snacks:4,
  briefing:'The crate held a playbill for a show that closed fifty years ago. Tonight the phantom took a curtain call. Behind it, one more page vanished from the island deeds.',
  clues:{
   wire:'The wire raises a curtain painted to look like stone. A cue tag says “Last, lift the wall.”',
   lens:'Through this split lens one flame becomes two. A cue scratched into the rim reads “First light.”',
   mask:'The dog sneezes chalk all over a white mask. A note inside says “Face the light before the wall goes up.”'
  },
  hints:['Check the winch in the west wing.','Look by the southeast seats, near the projector.','Try the shelves east of the stage. Bring a good nose.'],
  witness:'Both phantoms sneezed together. Only one blew the chalk off the ledge. I think the other one was waiting for applause.',
  question:'Both figures sneeze. Only one disturbs the chalk. How does the other pass through stone?',
  options:[
   ['A split image on a painted curtain'],
   ['A second actor on the wire','The wire lifts scenery. It doesn’t carry a harness. What does the lens do to a single flame?'],
   ['A tunnel behind the shelves','A passage might hide one actor. It wouldn’t double every movement at the same instant.']
  ],
  theory:'One performer, two images. Run the cues in order and the curtain will rise before the performer can slip away.',
  trap:'Turn the stage mirror',plan:'Turn the mirror upstage. The wire, lens and mask are your cues. Use the notes to put them in order. A missed cue only costs a little time.',
  steps:[['lens','First cue · light'],['mask','Second cue · face'],['wire','Final cue · lift the wall']],
  caught:'The stone wall rolls up mid-bow. Behind it stands a very surprised phantom with a pen and a pot of ink.',
  reveal:'The keeper’s illusionist was writing himself into the island deeds. We held the pages to the light. Under every new signature was the same old word. “Public.”'
 }
};
