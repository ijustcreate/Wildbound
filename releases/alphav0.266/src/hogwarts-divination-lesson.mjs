import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {DIVINATION_CLASSROOM,HOGWARTS_DIVINATION_ROOM} from './hogwarts-divination-room.mjs';

export const TRELAWNEY_ID='sybill_trelawney';

const location=(x,y)=>({floor:HOGWARTS_DIVINATION_ROOM,room:DIVINATION_CLASSROOM,x:x/CASTLE_SCALE,y:y/CASTLE_SCALE});
const shift=(x,y,activity,greeting,question,answer)=>({...location(x,y),activity,greeting,question,answer});
const studentGear={chest:'hogwarts_student_robes',feet:'hogwarts_shoes'};

export const HOGWARTS_DIVINATION_CAST=[
  {id:TRELAWNEY_ID,name:'Professor Sybill Trelawney',title:'Professor · Divination',startAt:0,changeAt:270,size:54,speed:49,divinationCostume:true,
    look:{skin:'#d2a182',hair:'curls',hairDesign:{volume:2,length:9},hairColor:'#9a765d',shirt:'#6c4a5d',pants:'#59455a',shoes:'#483544',build:'slim'},
    shifts:[
      shift(280,175,'look','Pull up a pouffe, dear. If your cup turns itself round, let it finish before you touch it.','How do I read the leaves?',
        'Leave one sip in the cup. Give it three little turns, tip it into the saucer, and read from the handle. A broken circle means something has been interrupted. A wet sleeve generally means you tipped too quickly.'),
      shift(304,171,'look','I am checking the last class’s omens. Four students foresaw their own funerals. Two of them have already been back for biscuits.','How do you read the cards?',
        'Read the card beside the frightening one before you put on your black clothes. A closed door beside the raven could mean a visitor. It could also mean the raven has the manners to knock.'),
    ]},
  {id:'lavender_brown',name:'Lavender Brown',title:'Student · Tea-leaf reading',startAt:0,changeAt:253,
    look:{skin:'#dca987',hair:'waves',hairColor:'#b88d65',shirt:'#8a516e',pants:'#594557',eyeColor:'#7f6a4b'},
    gear:{...studentGear,back:'hogwarts_scarf_red'},shifts:[
      shift(204,168,'listen','I had a perfect crescent in mine until someone asked me to hold it up.','What did it look like?',
        'A moon at first. Now it looks like a frog wearing slippers. I’m putting both in my notes.'),
      shift(217,158,'read','I have a whole page of things the professor has told me never to do on a Thursday.','Are you still taking notes?',
        'Of course. I’m just putting stars by the ones that can happen indoors.'),
    ]},
  {id:'parvati_patil',name:'Parvati Patil',title:'Student · Crystal gazing',startAt:0,changeAt:253,
    look:{skin:'#ac7654',hair:'braids',hairColor:'#302534',shirt:'#a06668',pants:'#4b3a50',eyeColor:'#4e3a38'},
    gear:{...studentGear,back:'hogwarts_scarf_red'},shifts:[
      shift(359,168,'listen','The ball has stopped showing the fireplace. I’ve been waiting to see what takes its place.','What did you see last?',
        'A pale square with a crack in it. I would call it a door, but Lavender swears it was a biscuit.'),
      shift(346,158,'look','I’m trying the later hour. The things in the crystal look sharper when the curtains have been shut all day.','Does it make a difference?',
        'On the bright side, I can finally tell the things in the crystal apart from the things reflected in it.'),
    ]},
  {id:'padma_patil',name:'Padma Patil',title:'Student · Symbol notes',startAt:0,changeAt:253,
    look:{skin:'#ac7654',hair:'long',hairColor:'#302534',shirt:'#77648c',pants:'#44394f',eyeColor:'#4e3a38'},
    gear:{...studentGear,back:'hogwarts_scarf_blue'},shifts:[
      shift(220,323,'read','I have written down what she actually said. We can check it against what happens tomorrow.','Are any predictions right?',
        'She said a cup would break. There were twenty cups at the time and Neville was carrying five of them.'),
      shift(230,329,'read','I’m trying the cards again. I have spread my notes out far enough that none of them can influence each other.','What does a good result look like?',
        'A prediction with a date, a place, and absolutely no room to decide afterward that it meant something else.'),
    ]},
];

// Stops are in the center aisle on the near side of six different tea tables.
export const DIVINATION_LESSON_STOPS=[
  {...location(229,183),student:'lavender_brown',readings:[
    ['Oooh… um. Oh no. Lavender, your shadow just slipped beneath a tombstone.','Could it be going back for its hat, Professor?'],
    ['Lavender. The fourth stair will swallow you whole. The fifth looks perfectly respectable.','I can jump the fourth one. I’ll write that down.'],
    ['Your cup sees you drowning, dear. How very odd. That looks like a teaspoon of water.','I can use the little spoon until Friday.'],
  ]},
  {...location(330,183),student:'parvati_patil',readings:[
    ['Parvati, three candles. One for you, one for the coffin, and one for the very late hearse.','The hearse can be late as often as it likes, Professor.'],
    ['A dragon is about to ask for directions, Parvati. By all means point. Do keep your mouth closed.','I will draw it a map in advance.'],
    ['Oh, dear. Parvati, I see your hat being eaten. Mercy. Are you still in it?','I can leave the hat in the dormitory tomorrow.'],
  ]},
  {...location(334,265),readings:[
    ['If your crystal shows a coffin twice, cover it. One funeral at a time, please.'],
    ['I see a hooded figure. No, wait. Someone left an umbrella in the crystal.'],
    ['An omen at the bottom of a cup is urgent. The saucer can generally wait till after lunch.'],
  ]},
  {...location(311,345),readings:[
    ['Someone here is destined to spill a whole pot of tea. Kindly wait until I have moved my rug.'],
    ['A deathly chill approaches from the west. Has someone pulled back the curtain?'],
    ['The crystal shows a long line of mourners. It might be the queue for pudding. Hard to tell.'],
  ]},
  {...location(249,345),student:'padma_patil',readings:[
    ['Padma, beware a wardrobe. There is a ghoul inside, and it has written you in for Tuesday.','Tuesday at what time? I’d like the prediction to be testable.'],
    ['That is a very small grave, Padma. It might only be your left shoe. Ah, such a pity.','I can bring the right one as a control.'],
    ['Padma, I see every book in a library falling on you. Pages first. How unfortunate.','I’ll record the order and take them one at a time.'],
  ]},
  {...location(226,265),readings:[
    ['The cards say one of you will be devoured before supper. They don’t say how much of you.'],
    ['A teacup with two handles in your future. Very ominous. The second handle isn’t attached.'],
    ['Someone will knock three times. If the fourth knock comes from inside your pocket, sit down.'],
  ]},
];

export const DIVINATION_WALK_UP_OMENS=[
  'Oooh… um. Oh no. There’s a coffin on your path. With your initials. And such small wheels.',
  'Your shadow has three legs. I can’t say which of you it intends to keep.',
  'Beware a purple umbrella. The last person who opened it was never heard from above ground.',
  'I see a raven pecking at a pie. Your lunch may be a greater loss than you presently understand.',
];

export const DIVINATION_READINGS={
  tea:{choice:'Read my tea leaves',title:'Tea-leaf reading',omens:[
    'Oooh… um. Oh no. A little boat, a single boot, and a gravestone. You may want to make your next crossing by bridge, dear.',
    'A key has washed up by the handle. It opens a door you were never meant to find. The little mark beside it is either a mouse or the person that door last turned into a mouse.',
    'See that crown? Turn the cup a hair clockwise. There it goes. I’m afraid you will shortly lose an argument to something wearing your own hat.',
  ]},
  crystal:{choice:'Look into the crystal ball',title:'Crystal gazing',omens:[
    'A bell is tolling under black water. Someone is rowing toward it. Wait… You really must learn to say no to people offering free boat rides.',
    'I see you walking beside a mirror. It keeps going after you stop. If it comes back alone, let it go past.',
    'An open coffin. A fluttering shape. Oh! It is full of moths, dear. Though someone with your measurements will have a dreadful morning in their wardrobe.',
  ]},
  cards:{choice:'Draw me a card',title:'Card reading',omens:[
    'The Lantern, crossed by the Empty Chair. When somebody offers you a seat tomorrow, inspect the floor under it first.',
    'The Hare beneath the Falling Tower. A narrow escape, dear, if you start running before your hats begin to fall upward.',
    'The Black Cup reversed. A witness will hear your last words, but only in a dream. Tell them how to spell your name while you still have the opportunity.',
  ]},
};
