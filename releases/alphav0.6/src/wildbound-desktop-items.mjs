export const MOONWALKER_SHOES = 'moonwalker_shoes';
export const EMPRESS_PEARL = 'childlike_empress_pearl';
export const REAL_WORLD_PIXEL = 'real_world_pixel';

function indexedIcon(rows, palette) {
  const pixels = Array(24 * 24).fill(null);
  rows.forEach((line, y) => [...line].forEach((ink, x) => { pixels[(y + 4) * 24 + x + 4] = palette[ink] || null; }));
  return pixels;
}

const shoeIcon = indexedIcon([
  '................','...dddd.........','..dssssdd.......','..dsLssd.dddd...','..dsvvsddssssd..','..dsvvlsdsLssd..',
  '..dsvvsssdsvvd..','..dsvvsssdsvvd..','..dsvddssdsLvd..','..dsvddsddssvvd.','..dssssssddsvdd.','...dssssssdssvvd',
  '....dddddddssssd','.........ddddddd','................','................',
], { d: '#362d48', s: '#675979', v: '#8e79a9', L: '#d5c4dc', l: '#a591bf' });
const pearlIcon = indexedIcon([
  '................','.......G........','.......G........','....dddGdd......','...dsHGHssd.....','..dsHHHHHvsd....',
  '..dsHLHHvvsd....','..dsHHHvvsvd....','..dsvvsVvvvd....','...dvssvVsd.....','...dsvVsdd......','...ddvd.........',
  '....dd......g...','............g...','...........ggg..','............g...',
], { d: '#554763', s: '#8b78a7', v: '#b29dc9', V: '#c3add2', H: '#dccfe3', L: '#fbebdf', G: '#f7e1ed', g: '#acbad4' });

export const realWorldPixelIcon = indexedIcon([
  '................','......*.........','.....b..........','.......dd.......','.....ddHbdd.....','....dHHLHbbd....',
  '...dHHLbbppsd...','...dLbbbppssd...','...dbbpppsvsd...','....dppsvvdd....','.....dsvdd......','......dd....*...',
  '...........pb...','............*...','................','................',
], { d: '#342958', s: '#685ca6', v: '#907ad8', p: '#a592e8', b: '#7edcde', H: '#aff6e8', L: '#fff1cc', '*': '#dff9ed' });

export const NOTHING_ITEMS = {
  [MOONWALKER_SHOES]: {
    name: 'Moonwalker Shoes', base: 'boots', slot: 'feet', stack: 1, rarity: 'unique',
    color: '#76648d', artColor: '#a994c4', artPixels: shoeIcon, style: 'violet_silk', armor: 1, supplyOnly: true,
    description: 'Swim beyond the ocean lip to the Twilight Veil. Dive until your air runs out to cross between realities. Removing the shoes in Twilight is dangerous. On solid ground, use to Moonwalk eight steps backward.',
  },
  [EMPRESS_PEARL]: {
    name: "Childlike Empress's Pearl", base: 'charm', style: 'moon_pearl', stack: 1, rarity: 'unique',
    color: '#ded2ea', artColor: '#c1afdb', artPixels: pearlIcon, supplyOnly: true,
    description: 'Use to return to the Childlike Empress and her island in the Nothing.',
  },
  [REAL_WORLD_PIXEL]: {
    name: 'Real-world pixels', stack: 999, rarity: 'uncommon', supplyOnly: true,
    color: '#a592e8', artColor: '#7edcde', artPixels: realWorldPixelIcon,
    description: 'Crystallized fragments left by ghosts on the desktop beyond the Nothing.',
  },
};
