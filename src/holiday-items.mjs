export const CHESS_SET = 'canopy_chess_set';
export const POCKET_CONSOLE = 'pocket_game_console';

export const HOLIDAY_ITEMS = Object.freeze({
  easter_egg: {name: 'Painted Easter egg', stack: 40, color: '#d69ab4', sellPrice: 0, description: 'A pastel egg hidden in the woods around Easter Town. The Easter Bunny trades chocolate and games for these.'},
  easter_chocolate: {name: 'Easter chocolate', stack: 25, color: '#ad7058', heal: 12, sellPrice: 0, description: 'Personally quality-tested by the Easter Bunny. Restores 12 health.'},
  canopy_chess_set: {name: 'Canopy Chess set', stack: 1, color: '#d3a872', sellPrice: 0, description: 'Unfold a carved chessboard, challenge three rivals, and return to the same match any time.'},
  pocket_game_console: {name: 'Pocket game console', stack: 1, color: '#81acc3', sellPrice: 0, description: 'Places the lobby console and its controllers. Beat the Wildbound game to return to your starting spot.'},
  bunny_costume: {name: 'Pink bunny costume', base: 'hat', style: 'bunny-costume', slot: 'head', stack: 1, armor: 1, color: '#d98caa', sellPrice: 0, description: 'A soft pink bunny hood with long ears and a quilted lining.'},
  turkey_costume: {name: 'Turkey costume', base: 'cape', style: 'turkey-costume', slot: 'cape', stack: 1, armor: 1, color: '#a57145', sellPrice: 0, description: 'A wearable fan of russet and bronze tail feathers.'},
  tofurkey: {name: 'Tofurkey', stack: 12, color: '#c99462', heal: 18, sellPrice: 0, description: 'A savory vegetarian roast made by the turkey villagers. Restores 18 health.'},
  herb_stuffing: {name: 'Herb stuffing', stack: 12, color: '#d0b475', heal: 9, sellPrice: 0, description: 'A serving of bread, onions and rosemary. Restores 9 health.'},
  mushroom_gravy: {name: 'Mushroom gravy', stack: 12, color: '#b39376', heal: 8, sellPrice: 0, description: 'The turkey village’s vegetarian gravy. Restores 8 health.'},
  thanksgiving_wolf_pelt: {name: 'Thanksgiving wolf pelt', stack: 20, color: '#97977d', sellPrice: 6, description: 'A pelt from a wolf beyond Thanksgiving Town. The village rugmaker buys them.'},
});

export const HOLIDAY_ITEM_USE = Object.freeze({
  [CHESS_SET]: 'Open chess set',
  [POCKET_CONSOLE]: 'Set up console',
  easter_chocolate: 'Eat chocolate',
  tofurkey: 'Eat tofurkey',
  herb_stuffing: 'Eat stuffing',
  mushroom_gravy: 'Eat gravy',
});

const ICONS = {
  easter_egg: ['...dd...', '..dhhd..', '.dhhhhd.', '.dmmmmd.', 'dmmmmmm d'.replace(' ',''), 'dhmhhmhd', 'dmmmmssd', '.dssss d.'.replace(' ',''), '..dddd..'],
  easter_chocolate: ['..ddd...', '.ddddd..', 'dmmmmd..', 'dmhmdsd.', 'dmmmdssd', '.dddsmsd', '..dshmsd', '...dddd.'],
  canopy_chess_set: ['......ddd...', '....ddmsmdd.', '..ddhdhdhmd.', '.dhdmdmdhhd.', 'dmdmdmdhhhd.', 'dhmdmdhhhdd.', 'dmmddhhddsd.', '.ddhhddssdd.', '...ddssd d..'.replace(' ',''), '.....ddd....'],
  pocket_game_console: ['...ddddddd..', '..dhhhhhhd..', '.dhddddddhd.', '.dhdmmmmdhd.', '.mdshhsdmdm.', 'dmdsmmmdmdmd', 'dmdssssdmhmd', 'dmmddddmmhmd', '.dmmmmmmmmd.', '..dddddddd..'],
  bunny_costume: ['.ddd.ddd.', '.dhddhhd.', '.dhmdhhd.', '..dmdmd..', '..dmmmd..', '.dmhhmmd.', 'dmhdhdmmd', 'dmhmhmmmd', '.dmhmmmd.', '..ddddd..'],
  turkey_costume: ['..d.d.d..', '.dhdddh d.'.replace(' ',''), 'dhmh mhdhd'.replace(' ',''), 'dmmhmhmmd', 'dmsmmsmmd', '.dsmmsmd.', '..ds sd..'.replaceAll(' ',''), '...ddd...'],
  tofurkey: ['...dddd...', '..dhhssd..', '.dhmmsmsd.', 'dhmmmmmsdd', 'dmmmmsssdd', '.dsssssdd.', '..dddddd..'],
  herb_stuffing: ['..........', '..dddddd..', '.dhmhhmd..', 'dhmmhmmhdd', 'ddmmmmmmdd', '.dssssssd.', '..dddddd..'],
  mushroom_gravy: ['...........', '...ddddd...', '..dhhmmmd..', '.dhmmsmmddd', 'dmmmmmm dssd'.replace(' ',''), 'dssssssmdsd', '.dssssddddd', '..dddd.....'],
  thanksgiving_wolf_pelt: ['..dd..dd..', '..dhd dhd..'.replace(' ',''), '.dhmmmmsd.', 'dmmmmmmssd', 'dmhmhmmsdd', '.dmmsmsd..', '.dmsmsmd..', '..dssdd...', '...dd.....'],
};
const COLORS = {
  easter_egg: ['#5f4058','#a27a9d','#db96b0','#fae0ae'],
  easter_chocolate: ['#422c42','#725055','#ac6a54','#e2b082'],
  canopy_chess_set: ['#4a3840','#7e5846','#ac7751','#e5c493'],
  pocket_game_console: ['#273443','#526579','#7695ac','#ffd0a7'],
  bunny_costume: ['#593a57','#996580','#de9eb9','#f8d5d7'],
  turkey_costume: ['#4d382f','#96623d','#b87b4a','#dfac61'],
  tofurkey: ['#573831','#946147','#c28d5d','#f3c58e'],
  herb_stuffing: ['#554331','#9c744f','#c6a270','#d9c198'],
  mushroom_gravy: ['#514044','#9a7562','#bb9b83','#e5c0a8'],
  thanksgiving_wolf_pelt: ['#3b3d3d','#6f7270','#9e9e8a','#cfc6ad'],
};

export function paintHolidayItem(c, type) {
  const icon = ICONS[type];
  if (!icon) return false;
  const scale = 2, height = icon.length;
  for (const [y, row] of icon.entries()) {
    const left = 12 - row.length;
    for (const [x, pixel] of [...row].entries()) {
      const value = 'dsmh'.indexOf(pixel);
      if (value < 0) continue;
      c.fillStyle = COLORS[type][value];
      c.fillRect(left + x * scale, 12 - height + y * scale, scale, scale);
    }
  }
  return true;
}
