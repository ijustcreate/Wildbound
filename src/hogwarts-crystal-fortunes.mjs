export const HOGWARTS_CRYSTAL_FORTUNES=Object.freeze([
  'Your coffin will be blue. You will rise at once to complain that you specifically asked for green.',
  'At moonrise a pond will mistake you for the moon. Dispose of anything shiny before you go near the bank.',
  'Beware the pumpkin that knows your birthday. It has already started counting backward.',
  'A bell tolls for you next Wednesday. The bell ringer is terribly sorry about the mix-up.',
  'A haunted hairbrush will grant you three wishes. All three will be about your hair.',
  'An undertaker will have your name on his list. He owes you a biscuit and keeps forgetting to bring it.',
  'Your boots will flee before you do. Follow them. They have seen the inside of the cupboard.',
  'Oooh… um. Oh no. That is your gravestone. Why does it say “Back in five minutes”?',
  'At the next full moon you will lose a duel to an empty suit of armor. Challenge the breastplate alone.',
  'A staircase means to take a terrible shortcut with you on it. Bring a parachute or take the lift.',

  'Your reflection will begin waving at strangers. One of them will wave back from inside the glass.',
  'You will inherit a fortune in dragon gold. The dragon intends to inherit it back.',
  'The dead will whisper your name from a teapot. They want you to take the cosy off.',
  'A moth will steal a very important letter. Light another candle and you may get the corner back.',
  'A cat with snow on its tail will warn you of a great disaster. You will mistake it for a request for fish.',
  'The midnight train will arrive with no doors. If the conductor asks you to knock, run.',
  'You will hear your final words spoken by a parrot. It will add something dreadful at the end.',
  'A hat will sort you into a room with no exits. Try taking it off before it finishes the rhyme.',
  'There is a skull at the bottom of your soup. Be polite. It waited a century for a seat at that table.',
  'A kindly witch will lend you a silver spoon. It will be the last spoon any of your enemies ever see.',

  'The next owl to bring you a letter will insist on watching you open it. Check for crumbs on the seal.',
  'A dangerous secret lies under your pillow. It will be much easier to keep after you stop dreaming it aloud.',
  'You will outlive a century-old curse by refusing to hold the door for it.',
  'Something with teeth is hiding in a wedding cake. Do not accept the corner piece.',
  'Your greatest enemy will turn out to be the chest of drawers nearest your bed.',
  'The floor will open under your favorite chair. The room below will be impressed by your entrance.',
  'You will find a buried treasure marked with a large X. The rest of the alphabet wants its share.',
  'A dragon will steal your umbrella and leave a receipt. It is signed with an extremely hot paw print.',
  'Your next spell will work perfectly. That is the part you should worry about.',
  'A teaspoon will save your life. The fork will never forgive you for being its second choice.',

  'At dusk you will walk with a shadow that does not belong to you. Offer to show it the way home.',
  'You will meet a ghost who knows how you die. Ask about the weather. He is trying to change the subject.',
  'A clock will strike thirteen and leave you with the bill for the extra hour.',
  'A pumpkin carriage will leave without you. Do not pursue it after it has taken root.',
  'The book you are looking for will be looking for you. Let the librarian introduce you.',
  'Your umbrella will keep you dry through a historic flood. Do find a good place to open it before that.',
  'A widow in a violet bonnet will insist you look familiar. You may want to ask whose widow she is.',
  'A rabbit will vanish into your sleeve. More rabbits will follow unless you learn the way to close it.',
  'There is a wolf in the shape of a door. A knock will wake it. A key will annoy it.',
  'One of your pockets will learn to whistle. Listen carefully if it ever stops in the middle of a tune.',

  'You will lose your way in a familiar corridor. Ask the portrait at the end which one of you moved.',
  'Someone will offer you a second helping of nothing. It is unwise to eat the first helping after midnight.',
  'Tomorrow you will be frightened to death. By a very small frog. I would tell you which one, but frogs listen.',
  'You will cast no shadow next Sunday. Bring one from home in case anybody asks.',
  'I see a box with your initials. If it says “open in the event of your death,” leave it for later.',
  'The wind will turn your words into birds. Do not tell your worst secret in front of a hungry cat.',
  'Your lucky charm will get a lucky charm of its own. The three of you should never board the same broom.',
  'A damp pair of gloves will point out the murderer. You will spend the afternoon asking whose murder.',
  'The next person to read your palm will find a map. It leads all the way to the other hand.',
  'A chair will tip your fate in your favor. Thank it before you ask which way it tipped.',
]);

export function drawHogwartsCrystalFortune(random=Math.random,previous) {
  const last=HOGWARTS_CRYSTAL_FORTUNES.indexOf(previous);
  const count=HOGWARTS_CRYSTAL_FORTUNES.length-(last>=0?1:0);
  const index=Math.min(count-1,Math.floor(random()*count));
  return HOGWARTS_CRYSTAL_FORTUNES[last>=0&&index>=last?index+1:index];
}
