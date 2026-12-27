const floor1='hogwarts-floor-1', floor2='hogwarts-floor-2', floor3='hogwarts-floor-3';
const basement='hogwarts-b1', lower='hogwarts-b2';

// [Name, model, material, size, animation]. Size describes the object's plan footprint.
const sets=[
  [floor1,'Main Entry',[-.28,-.15],['Ring the arrivals bell','A bronze note rolls through the foyer. The entry lanterns answer in turn.','bell',3.2],[
    ['Arrivals bell','bell','brass',12,'ring'],['Burgundy welcome standard','banner','ruby',13,'billow'],['Wayfinder lantern','lantern','amber',9,'flicker'],
    ['Oak visitors ledger','book','oak',10],['Bronze direction rose','dial','brass',10],['Visitor quill stand','quill','ruby',7,null,[845,633,8]],
    ['Alder walking-stick rack','walkingRack','oak',11],['Green umbrella urn','urn','green',9,null,[834,621,0]],['Coatroom key board','panel','brass',11],
    ['Stone house crest','crest','stone',11],['Ivory notice slate','panel','parchment',9,null,[768,622,9]],
    ['Red velvet rope stanchion','post','ruby',7,null,[799,634,0]],['Travel trunk of black oak','trunk','iron',13],
  ]],
  [floor1,'Library',[.36,-.33],['Open the revolving atlas','A folded map rises from the page and turns until its tiny north star finds you.','page',4.5],[
    ['Revolving atlas','book','blue',13,'pages'],['Suspended vellum index','panel','parchment',11,'float'],['Green-shaded catalogue lamp','lantern','green',10,'flicker'],
    ['Silver-margined folio','book','iron',10],['Chained collection clasp','clasp','iron',9],['Library hourglass','glass','amber',8],['Returning-books basket','basket','oak',11],
    ['Blue spine index case','rack','blue',12],['Rolling ladder hook','instrument','iron',11],['Librarian’s brass stamp','post','brass',7],
    ['Star-chart scroll tube','chartTube','blue',9],['Parchment repair kit','box','parchment',10],['Worn library bookend','bookend','stone',9],
  ]],
  [floor1,'Training Chamber',[.21,-.24],['Wind the duelling dummy','The dummy salutes, spins through one practice parry, and returns to its mark.','ratchet',4],[
    ['Clockwork duelling dummy','dummy','oak',13,'turn'],['Floating practice hoop','dial','blue',11,'float'],['Scoring timer','glass','amber',8,'sands'],
    ['Blue-ring target','target','blue',12],['Red practice buckler','crest','ruby',10],['Wand safety rack','rack','oak',12],['Plaited rope coil','coil','parchment',11],
    ['Footwork marker','target','stone',8],['Padded arm guard stand','post','ruby',9],['Practice baton case','box','oak',13],
    ['Pair of iron practice weights','weight','iron',9],['Training score slate','panel','green',10],['Water break pitcher','urn','blue',9],
  ]],
  [floor1,'Courtyard',[.28,-.25],['Wake the moonmint','The leaves lean into the light and a drift of mint-scented sparks circles the pot.','shimmer',4.2],[
    ['Potted moonmint','plant','teal',11,'sway'],['Glass dew cloche','cloche','blue',12,'dew'],['Sun bloom wind wheel','wheel','amber',11,'turn'],
    ['Copper rose watering can','watering','brass',9],['Striped terracotta planter','plant','ruby',12],['Seed packet tray','rack','parchment',10],
    ['Slate herb marker','panel','stone',7],['Dibber and hand fork','instrument','iron',8],['Gardener’s kneeling cushion','pillow','green',11],
    ['Drying basket of petals','basket','ruby',11],['Trailing silver fern','plant','iron',10],['Rainwater beaker','glass','teal',8],['Stone bee skep','hive','amber',12],
  ]],
  [floor2,'Reading Room',[-.30,.25],['Wake the whisper-shell','The shell reads the first line of an old voyage. Somewhere in the room, a page turns.','shimmer',4.5],[
    ['Whisper-shell on its cradle','shell','teal',11,'pulse'],['Self-turning anthology','book','ruby',10,'pages'],['Floating glass book light','lantern','amber',8,'float'],
    ['Blue ink and blotter','quill','blue',8],['Stack of lent periodicals','bookstack','green',10],['Ceramic tea service','teaset','parchment',10],
    ['Reading glasses rest','dial','iron',7],['Velvet foot cushion','pillow','ruby',11],['Walnut book cradle','cradle','oak',10],
    ['Framed river engraving','panel','teal',12],['Scroll weight of grey marble','weight','stone',8],['Hazel bookmark jar','vial','oak',7],['Library returns box','box','blue',10],
  ]],
  [floor2,'Study Carrels',[.21,.26],['Start the focus timer','Gold sand tumbles upward for a moment before it remembers which way is down.','ratchet',4],[
    ['Focus hourglass','glass','amber',9,'sands'],['Copying quill','quill','blue',9,'write'],['Folded paper bird','bird','parchment',9,'flutter'],
    ['Green-shaded carrel lamp','lantern','green',8],['Elm pencil tray','rack','oak',9],['Blue study folio','book','blue',10],
    ['Practice wax tablet','panel','iron',8],['Ivory paper ruler','instrument','parchment',7],['Red binding spool','coil','ruby',8],
    ['Ink-sand shaker','vial','stone',7],['Carrel seat cushion','pillow','teal',11],['Pigeonhole cubby','cubby','oak',11],['Brass page pointer','pointer','brass',7],
  ]],
  [floor2,'Art Studio',[.13,-.22],['Let the portrait choose a color','A line of paint curls across the portrait. The sitter quietly changes their mind about blue.','shimmer',4.2],[
    ['Opinionated portrait easel','easel','blue',13,'paint'],['Airborne palette brush','quill','ruby',8,'float'],['Glaze mixing bowl','bowl','teal',10,'ripple'],
    ['Vermilion pigment grinder','weight','ruby',9],['Willow charcoal tin','tin','iron',10],['Indigo ink cake','crest','blue',7],
    ['Linen canvas roll','scroll','parchment',10],['Stone figure maquette','figure','stone',10],['Copper brush jug','brushjug','brass',9],
    ['Carved printing block','panel','oak',10],['Oak painting stool','post','oak',9],['Stack of ceramic glaze tiles','rack','teal',11,null,[501,659,6]],['Yellow paint mixing palette','target','amber',9],
  ]],
  [floor2,'Music Room',[.20,-.19],['Play the small chimes','The chimes answer in three voices. The last note hums just long enough to hear the others fade.','bell',4.8],[
    ['Belfry practice chimes','chimes','brass',12,'ring'],['Copper pendulum metronome','pendulum','ruby',9,'tick'],['Self-playing lap harp','harp','oak',12,'pluck'],
    ['Reed flute rest','instrument','teal',9],['Vellum score book','book','parchment',10],['Ceremonial side drum','coil','ruby',11],
    ['Eight-note brass tuning wheel','wheel','brass',10],['Horn practice mouthpiece','shell','amber',8],['Music conductor’s lectern','easel','oak',12],
    ['Black violin case','violin','iron',12],['Amber rosin dish','bowl','amber',8],['Quiet-room door banner','banner','blue',11],['Pair of tuning forks','rack','iron',8],
  ]],
  [floor2,'Classroom A',[.04,-.18],['Try the matchstick exercise','The match becomes a bright needle. Its little spark puts itself back to bed.','shimmer',4.4],[
    ['Matchstick exercise pedestal','pedestal','ruby',11,'change'],['Unfolding paper teapot','urn','parchment',10,'morph'],['Spinning silver thimble','vial','iron',8,'turn'],
    ['Clockwork beetle model','figure','brass',9],['Mahogany conversion block','box','oak',9],['Porcelain animal figurine','bird','blue',9],
    ['Green reference folio','reference','green',9],['Transformation sequence slate','panel','stone',10],['Needle and thread tray','rack','ruby',8],
    ['Enamel control wand rest','instrument','teal',8],['Glazed practice button','crest','amber',7],['Silver specimen cloche','cloche','iron',9],['Surplus exercise satchel','satchel','oak',10],
  ]],
  [floor2,'Classroom B',[-.18,-.23],['Test the practice ward','The little shield catches the spark. The target behind it remains untouched.','shimmer',4.2],[
    ['Ward calibration dial','dial','blue',13,'pulse'],['Defensive posture mannequin','dummy','oak',12,'turn'],
    ['Copper warning chime','bell','brass',8,'ring'],['Reinforced ward buckler','crest','iron',10],
    ['Counter-curse case','case','ruby',10],['Pocket field manual','book','green',9],
  ]],
  [floor2,'Classroom C',[-.03,-.16],['Levitate the study feather','The feather floats to eye level and turns over before settling without a sound.','shimmer',4.4],[
    ['Levitation feather stand','feather','parchment',10,'float'],['Charm resonance prism','prism','blue',10,'pulse'],['Self-knotting spell ribbon','ribbon','ruby',10,'billow'],
    ['Oak wand grip tray','rack','oak',10],['Brass spell resonance bell','bell','brass',8],['Practice charm disk','dial','teal',9],
    ['Green incantation folio','book','green',10],['Mirror focus tile','mirror','iron',9],['Weighted charm anchor','anchor','stone',8],
    ['Blue scroll of pronunciation','openScroll','blue',10],['Alder telekinesis token','target','oak',8],['Suspension safety cloche','cloche','amber',9],['Soft landing cushion','landingCushion','ruby',10],
  ]],
  [floor2,'Classroom D',[.24,-.26],['Turn the counting wheel','The brass pointer lands on seven, turns once more, and lands on seven again.','ratchet',4.4],[
    ['Arithmancy counting wheel','wheel','brass',13,'turn'],['Upward sand counter','glass','teal',9,'sands'],
    ['Walking sequence quill','quill','iron',8,'write'],['Pigeonholes of number tiles','cubby','oak',10],
    ['Prime-number practice slate','panel','green',9],['Bound problems in probability','book','blue',9],
  ]],
  [floor3,'Astronomy Tower',[.03,-.29],['Look through the telescope','The brass eyepiece pivots into place.','ratchet',4.8],[
    ['Brass meridian telescope','telescope','brass',17,'turn'],['Lunar phase clock','dial','blue',10,'phase'],['Floating comet fragment','prism','teal',10,'float'],
    ['Copper quadrant compass','compass','brass',9],['Celestial chart roll','scroll','blue',11],['Storm-glass barometer','glass','teal',9],
    ['Midnight observation journal','book','blue',11],['Keplerian lens tin','box','iron',10],['Latitude pointer arm','pointer','brass',9],
    ['Brass counterweight set','weight','brass',10],['Padded astronomer’s stool','stool','ruby',9],['Eclipse observation screen','screen','iron',11],['Labeled meteorite specimen','specimen','stone',10],
  ]],
  [basement,'Kitchen',[-.08,-.19],['Lift the soup kettle lid','The kettle lets out a cloud of rosemary steam. An unseen cook taps the lid back into place.','steam',4.6],[
    ['Rosemary soup kettle','kettle','iron',12,'steam'],['Copper mixing automaton','bowl','brass',11,'stir'],['Turning spice carousel','rack','green',10,'turn'],
    ['Blue flour sack','basket','blue',12],['Cast-iron bread mold','box','iron',12],['Glazed salt pig','urn','parchment',9],
    ['Beech chopping board','board','oak',10],['Long-stemmed ladle','ladle','brass',9],['Basket of red shallots','basket','ruby',10],
    ['Tied garden herb bundle','plant','green',8],['Copper cooling rack','coil','brass',9],['Glass vinegar cruet','cruet','amber',8],['Stoneware butter crock','butter','teal',10],
  ]],
];

const slug=value=>value.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');

export const HOGWARTS_THEMED_ROOMS=Object.freeze(sets.map(([floor,room,focus,cue,fixtures])=>{
  const [label,response,sound,duration]=cue;
  return Object.freeze({floor,room,focus,props:Object.freeze(fixtures.map(([name,model,material,size,animation,mount],index)=>{
    const id=`${floor}-${slug(room)}-${slug(name)}`;
    return Object.freeze({id,name,floor,room,asset:Object.freeze({id,model,material,size,index}),animation:animation||null,mount,
      interaction:index===0?Object.freeze({label,response,sound,duration}):null});
  }))});
}));
