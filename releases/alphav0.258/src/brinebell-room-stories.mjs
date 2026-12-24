// Optional small talk preserves the quest prompt and each resident's
// night greeting. Re-read the player's record so returning visits change.
export function householdStory(key,q){
 return {
  rowan_native:'My window at the Copper Gull looks out over the bell. I can tell which way the wind’s blowing by the swing of the rope.',
  rowan:'I rent a room at the Copper Gull. Jory knocks twice on the ceiling with the end of his bow when the tide turns. Saves me buying a clock.',
  fenna:q.crush==='done'?'Pip left a red scarf on my chest. I told him I liked the wool. I hope he heard what I meant.':'Those are pears on the drying frame. Apples go in the press, except the red ones with no bruises. I put those by for Pip.',
  pell:'See the little iron weight on my scales? One ship’s biscuit. I chalk up the tally till the crew brings in a catch.',
  iri:'Siv cuts tide lavender at the new moon. A whole basket through the copper still makes one blue bottle. Even Tam drinks a drop on a rough crossing.',
  orra:'Those brass pins mark the storm soundings. The pilots want the shoal cut away. The net families say half our young fish shelter there. I keep both petitions.',
  jory:'There’s a scrap of sail in my fiddle case. Dad wrote the tune on it the night the harbour froze. Want to hear it?',
  dessa:'The hoop gauge is cut to the old ferry’s hatch. A cask made in this room fits aboard any boat in the bay.',
  nella:'See the red and white floats? My mother’s crew. They’d sooner lose a whole tide than drag a net across the nursery shoal.',
  bram:'I hauled that chain up when the old pier went down. It still lifts an anchor. Salt gets its teeth into every link.',
  ada:q.ship==='owned'?'I rigged the model just like yours. Look close. That little pennant is a scrap of your first sail.':'That model stays bare until the wreck can float. I’ve saved a scrap of canvas for her.',
  veska:'Our first salt pan cracked one winter. You can still taste the sea in the floorboards underneath it.',
  tavin:'Each year I write the missing in black ink. See the one name crossed out in gold? Her boat came in last winter.',
  ena:'Two flags together mean a late arrival. I set the glass on the shoal and keep the light up until I see a hand wave.',
  pip:q.lost==='done'?'Count the sheep in my stitching now. I put the little one back beside her mum the day you brought her home.':'There’s space beside the ewe in my stitching. I’ve saved the last bit of white yarn for the little one.',
  siv:'Lift a page of my press and you’d see how much reed bed we lost last winter. That green patch on the chart used to reach all the way to the bridge.',
  tam:'That glass runs the length of the slack tide. You try getting a full ferry past the shoal once the sand runs out. I signed the pilots’ petition.'
 }[key];
}
