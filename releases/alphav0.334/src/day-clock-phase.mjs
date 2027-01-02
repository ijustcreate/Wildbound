// Shared leaf module keeps native ecology and render-clock consumers free of
// each other's larger dependency graphs. Menus/pause do not advance time.
export const DAY_LENGTH = 480;
export function timeOfDay(g) {
  const t = ((g.sky?.elapsed || 0) % DAY_LENGTH + DAY_LENGTH) % DAY_LENGTH;
  return t < 240 ? 'day' : t < 300 ? 'dusk' : t < 450 ? 'night' : 'dawn';
}
