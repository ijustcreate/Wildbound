export const HOGWARTS_OBSERVATORY_FLOOR='hogwarts-floor-3';
export const HOGWARTS_OBSERVATORY_TELESCOPE='hogwarts-floor-3-astronomy-tower-brass-meridian-telescope';
export const HOGWARTS_OBSERVATORY_TEACHER='aurora_sinistra';

// Blueprint coordinates. The hearth faces south into the room, like the other Floo hearths.
export const HOGWARTS_OBSERVATORY_HEARTH=Object.freeze({
  id:'hogwarts-observatory',name:'Hogwarts Observatory',area:'Astronomy Tower',x:525,y:427,
  approach:{x:525,y:436},landing:{x:528,y:466},
});

const directions=['north','northeast','east','southeast','south','southwest','west','northwest'];

export function observatoryLessonText(state,entry) {
  if (!state) return 'Set your observing location at the telescope and I can tell you what is above your horizon.';
  if (entry) {
    const bearing=Math.round(entry.azimuth)%360;
    const direction=directions[Math.round(bearing/45)%directions.length];
    const altitude=Math.round(entry.altitude);
    const lesson=entry.lesson||'Find the brightest point, then trace the lines to learn the rest of the pattern.';
    if (entry.kind==='sun') return `The simulated Sun is ${altitude}° above the ${direction} horizon, at bearing ${bearing}°. ${lesson}`;
    return `Look ${direction}, toward ${bearing}°, then raise the telescope ${altitude}° above the horizon. ${lesson}`;
  }
  const where=state.locationLabel?` over ${state.locationLabel}`:'';
  if (!state.constellations?.length&&!state.bodies?.length) return `The brighter objects are below the horizon${where} right now. Try again as the sky turns.`;
  if (state.daylight) return `Sunlight washes out most stars${where}. Let’s start with the brightest objects visible above the horizon.`;
  return `These patterns and bright objects are above the horizon${where}. Choose one and I’ll show you where to aim the telescope.`;
}
