const variants = Object.freeze({
  amber: { glass: [251, 193, 103], pale: [255, 230, 165], metal: [52, 35, 27], polished: [161, 115, 71] },
  mist: { glass: [126, 193, 214], pale: [205, 238, 240], metal: [30, 39, 51], polished: [110, 138, 158] },
  jade: { glass: [121, 199, 151], pale: [201, 239, 169], metal: [29, 48, 35], polished: [101, 138, 91] },
  rose: { glass: [227, 143, 132], pale: [255, 219, 182], metal: [53, 31, 38], polished: [153, 95, 92] },
});

const stationPalettes = {
  jungle: ['amber', 'jade', 'amber', 'rose'],
  ice: ['mist', 'amber', 'mist', 'jade'],
  swamp: ['jade', 'amber', 'jade', 'mist'],
  east: ['amber', 'jade', 'rose', 'jade'],
  beach: ['amber', 'mist', 'jade', 'amber'],
  house: ['amber', 'jade', 'rose', 'amber'],
  graveyard: ['mist', 'rose', 'amber', 'mist'],
  west: ['mist', 'amber', 'jade', 'rose'],
};

export const STATION_LANTERN_EXTEND = 18;
export const STATION_LANTERN_PITCH = .72;
const PANE_X = 12.5, PANE_HEIGHT = 25 + STATION_LANTERN_EXTEND;

export function stationLanternStyle(stationId, index, from, toward) {
  const palette = stationPalettes[stationId] || stationPalettes.house;
  const color = palette[index % palette.length];
  const octant = Math.PI / 4;
  const heading = Math.round(Math.atan2(toward.y - from.y, toward.x - from.x) / octant) * octant;
  return { heading, color };
}

export const stationLanternPalette = color => variants[color] || variants.amber;

export function stationLanternGlass(style) {
  const heading = style?.heading ?? Math.PI / 6;
  return { x: Math.round(Math.cos(heading) * PANE_X),
    y: Math.round(Math.sin(heading) * PANE_X * STATION_LANTERN_PITCH) - PANE_HEIGHT };
}
