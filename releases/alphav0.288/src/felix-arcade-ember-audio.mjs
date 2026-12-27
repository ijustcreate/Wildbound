// Existing original, nonmusical arcade foley through the game's actual SFX bus.
import {createSkyEffects} from './felix-arcade-audio.mjs';
const cues={entry:'sky-launch',fire:'sky-fire',hit:'sky-hit',enemy:'sky-fire',enemyDown:'sky-explosion',pickup:'sky-power',jump:'sky-roll',boss:'sky-boss',clear:'sky-clear',stop:'sky-stop'};
export const createEmberEffects=()=>{const play=createSkyEffects();return event=>play(cues[event]||'sky-stop');};
