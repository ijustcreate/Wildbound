const variants = Object.freeze({
  amber: { glass: [251, 193, 103], pale: [255, 230, 165], metal: [39, 47, 44], polished: [135, 143, 121] },
  mist: { glass: [126, 193, 214], pale: [205, 238, 240], metal: [30, 39, 51], polished: [110, 138, 158] },
  jade: { glass: [121, 199, 151], pale: [201, 239, 169], metal: [29, 48, 35], polished: [101, 138, 91] },
  rose: { glass: [227, 143, 132], pale: [255, 219, 182], metal: [53, 31, 38], polished: [153, 95, 92] },
});

export const STATION_LANTERN_EXTEND = 14;
export const STATION_LANTERN_PITCH = .72;
const PANE_X = 12.5, PANE_HEIGHT = 25 + STATION_LANTERN_EXTEND;

export function stationLanternStyle(from, toward) {
  const octant = Math.PI / 4;
  const heading = Math.round(Math.atan2(toward.y - from.y, toward.x - from.x) / octant) * octant;
  return { heading, color:'amber' };
}

export const stationLanternPalette = color => variants[color] || variants.amber;

export function stationLanternGlass(style) {
  const heading = style?.heading ?? Math.PI / 6;
  return { x: Math.round(Math.cos(heading) * PANE_X),
    y: Math.round(Math.sin(heading) * PANE_X * STATION_LANTERN_PITCH) - PANE_HEIGHT };
}

export function stationLanternFootlight(style) {
  const glass = stationLanternGlass(style);
  return { x: glass.x, y: glass.y + PANE_HEIGHT };
}
