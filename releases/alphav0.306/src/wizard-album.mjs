import {WIZARD_CARDS as school} from './wizard-cards.mjs';
import {albumEquipment} from './album-gear.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';

// Album lore only. Ratings are power, wit and nerve on a ten-point scale.
function profile(role,ratings,first,second){
 return {role,stats:{Power:ratings[0],Wit:ratings[1],Nerve:ratings[2]},lines:[first,second]};
}
const originals={
 harry_potter:profile('Defender',[9,7,10],'On three. Stay close.','Did you hear wings?'),
 hermione_granger:profile('Scholar',[9,10,8],'I marked the page for you.','Mind the footnotes.'),
 ron_weasley:profile('Tactician',[7,9,9],'Let the knight through.','Any frogs left?'),
 albus_dumbledore:profile('Headmaster',[10,10,9],'Tea before riddles?','A fine evening for a secret.'),
 minerva_mcgonagall:profile('Transfiguration',[9,10,9],'Paws off the desk.','An excellent second attempt.'),
 severus_snape:profile('Potions',[9,10,8],'One drop will suffice.','Your cauldron is smoking.'),
 rubeus_hagrid:profile('Gamekeeper',[8,7,10],'Easy now. Let her sniff you.','That egg just sneezed!'),
 sirius_black:profile('Shapeshifter',[8,8,10],'I know a shorter way.','A walk would do us good.'),
 remus_lupin:profile('Mentor',[8,9,9],'Try a happier memory.','Save some chocolate.'),
 neville_longbottom:profile('Herbalist',[7,8,10],'Those roots tickle.','She blooms at midnight.'),
 luna_lovegood:profile('Seeker',[8,9,9],'The margins are humming.','I think it likes your hat.'),
 ginny_weasley:profile('Chaser',[9,8,10],'Pass it high!','Watch the left hoop.'),
 draco_malfoy:profile('Rival',[8,8,6],'My best side, naturally.','Try to keep up.'),
 fred_weasley:profile('Inventor',[8,9,9],'Pull the blue string.','George tested it. Mostly.'),
 george_weasley:profile('Inventor',[8,9,9],'Never pull the blue one.','Fred owes me eyebrows.'),
 molly_weasley:profile('Protector',[9,8,10],'One more place at the table.','I saved you the corner piece.'),
 arthur_weasley:profile('Tinkerer',[7,9,8],'Where does the plug go?','What a clever little switch!'),
 bellatrix_lestrange:profile('Duellist',[9,7,10],'Steady hands, darling.','I do enjoy a chase.'),
 lord_voldemort:profile('Dark arts',[10,9,6],'Even ink can betray you.','The lock remembers me.'),
 garrick_ollivander:profile('Wandmaker',[8,10,7],'A curious grain.','Try the willow next.'),
};
function guest(id,name,description,role,ratings,a,b,skin,hair,hairColor,shirt,equipment,extra={}){
 return {id,name,description,...profile(role,ratings,a,b),appearance:{...DEFAULT_APPEARANCE,skin,hair,hairColor,shirt,...extra},
  equipment:{...albumEquipment[id],...equipment},pose:equipment.gloves||['wizard_of_oz','baba_yaga','sun_wukong','dot_dash'].includes(id)?'idle':'cast'};
}
// Keep these actors out of the school cast and story portrait registry.
export const WIZARD_CARDS=Object.freeze([
 ...school.map(card=>({...card,...originals[card.id]})),
 guest('merlin','Merlin','Arthur’s adviser reads the fate of a kingdom in a pair of sleeping dragons.','Prophecy',[10,10,8],'The red dragon stirs.','I remember tomorrow.','#bc8965','long','#d5d4dc','#384f92',{head:'greyhaven_starwatch_hat'},{facialHair:'wizardbeard',facialHairColor:'#ede4cb'}),
 guest('morgan_le_fay','Morgan le Fay','A healer of Avalon who knows the secret ways between islands.','Enchantment',[9,10,8],'The mist knows my boat.','An apple for the crossing?','#a76346','waves','#291d34','#207967',{}),
 guest('nimue','Nimue','The Lady of the Lake keeps her court beneath a mirror of still water.','Lake magic',[9,9,8],'Listen below the waves.','A sword for a promise.','#78422f','long','#b7dfea','#457ba1',{}),
 guest('circe','Circe','On Aeaea, a cup of herbs can turn a sailor into a pig.','Transformation',[10,9,8],'Another sip, sailor?','The pigs prefer pears.','#bc7653','curls','#b64823','#cf8236',{}),
 guest('medea','Medea','Her sleeping potion helped Jason slip past the dragon guarding the Golden Fleece.','Alchemy',[9,10,9],'Even dragons dream.','Crush the leaves gently.','#985537','topknot','#291b24','#83394a',{}),
 guest('baba_yaga','Baba Yaga','Deep in the birch forest, her hut walks on chicken legs.','Forest witch',[10,9,10],'My house is out for a walk.','Mind the fence. It bites.','#be8864','shag','#beb39c','#62523a',{},{face:'scar'}),
 guest('snow_queen','The Snow Queen','In Andersen’s tale she sets a puzzle of ice on a frozen lake.','Frost',[10,8,9],'Find the last shard.','Snow remembers every step.','#ad795d','topknot','#f3f6fc','#87afcf',{}),
 guest('prospero','Prospero','An exiled duke conjures a storm to bring his enemies ashore.','Tempests',[9,10,7],'The tide turns on cue.','Where is my book?','#91563a','waves','#836356','#553578',{},{facialHair:'shortbeard'}),
 guest('puck','Puck','A woodland trickster with a flower that makes sleepers fall in love.','Mischief',[7,10,9],'Wrong eyelids again!','Quick, pretend to sleep.','#85462e','crop','#bd5526','#88a342',{},{face:'freckles'}),
 guest('titania','Titania','Shakespeare’s fairy queen sleeps under a canopy of wild thyme.','Fairy court',[9,8,9],'A tune, little moth.','Dew for the dancers!','#633424','curls','#ebb255','#a84980',{shoulders:'fairy_wings'}),
 guest('oberon','Oberon','King of the fairies, he sends Puck to fetch a flower struck by Cupid’s arrow.','Glamour',[9,9,8],'Follow that firefly.','The moon is our witness.','#925639','long','#302429','#42614a',{shoulders:'fairy_wings'},{facialHair:'shortbeard'}),
 guest('wizard_of_oz','The Wizard of Oz','A balloonist from Omaha dazzles the Emerald City with stage tricks.','Illusion',[4,10,7],'More steam, please!','Hold that rope!','#d69970','sidepart','#bab4ae','#278563',{},{face:'glasses',facialHair:'stubble'}),
 guest('glinda','Glinda','Baum’s Good Witch of the South rules the red country of the Quadlings.','Protection',[10,9,9],'Your road runs south.','Let me mend that thread.','#e1a781','long','#a43828','#bd4652',{}),
 guest('west_witch','Wicked Witch of the West','With a golden cap she commands the winged monkeys of Oz.','Command',[9,9,7],'Keep the bucket outside.','One wish left in this cap.','#b1774f','crop','#45333b','#673a78',{},{face:'scar'}),
 guest('sun_wukong','Sun Wukong','The Monkey King can cross vast distances in a single cloud somersault.','Cloud rider',[10,9,10],'Race you to the horizon!','Who took my peach?','#cc8042','shag','#884022','#e8a535',{},{facialHair:'fullbeard',facialHairColor:'#894221'}),
 guest('faust','Faust','A restless scholar risks his soul for knowledge beyond his books.','Invocation',[8,10,6],'Read the fine print.','That shadow moved first.','#c08563','sidepart','#342a39','#652f42',{},{facialHair:'shortbeard',face:'glasses'}),
 guest('godmother','Fairy Godmother','Perrault’s fairy turns a pumpkin into a coach for Cinderella.','Wishcraft',[9,9,8],'Home before twelve!','Six mice should do.','#74422d','topknot','#ded1bd','#9361a7',{},{face:'glasses'}),
 guest('kit_volt','Kit Volt','The youngest arcade wizard bends lightning with a flick of the wrist.','Arcade ace',[9,7,10],'One credit. Watch this.','I can catch the sparks!','#9b5739','shag','#291e34','#e2503b',{gloves:'power_glove'},{heightLevel:'1',face:'freckles'}),
 guest('dot_dash','Dot Dash','Kit’s sister maps secret routes through haunted pinball tables.','Arcade scout',[6,10,9],'Bank it off the moon!','I found a bonus room.','#ac6247','sideponytail','#412540','#1baeb2',{},{heightLevel:'1',face:'glasses'}),
 guest('medivh','Medivh','A raven keeps watch on the Guardian’s staff. Its call warns of danger beyond the Dark Portal.','Guardian',[10,10,9],'My raven has seen it.','Stay clear of the portal.','#b77b59','short','#372429','#6b2833',{},{facialHair:'fullbeard',facialHairColor:'#473135'}),
]);
