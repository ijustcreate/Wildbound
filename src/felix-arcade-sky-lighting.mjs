// Original low-cost sortie lighting: one cached ambient gradient for the world,
// and a palette-only tint cached on each existing compiled aircraft recipe.
// No canvas readbacks, framebuffers, or filtering per pixel.
export const SKY_DAYLIGHT=Object.freeze([
 {label:'DAWN',stops:['#ffc39032','#dab38212','#536f8e18'],sprite:[1.055,1.015,.92]},
 {label:'MIDDAY',stops:['#fff4b91c','#b7dfbd08','#2d715a12'],sprite:[1.035,1.025,.98]},
 {label:'DUSK',stops:['#f99b583e','#b06d7830','#4a3c6930'],sprite:[1.08,.96,.91]},
 {label:'MOONLIT',stops:['#acc9fb20','#41669118','#263e672c'],sprite:[.90,.99,1.065]},
 {label:'NIGHT',stops:['#7794d42b','#30476830','#162b503e'],sprite:[.83,.91,1.025]},
].map(v=>Object.freeze({...v,stops:Object.freeze(v.stops),sprite:Object.freeze(v.sprite)})));
const states=new WeakMap(),gradients=new WeakMap(),recipes=new WeakMap();
export function skyDaylight(stage){return SKY_DAYLIGHT[Math.max(0,Math.min(4,Math.floor(Number(stage)||1)-1))];}
export function drawSkyAmbientGround(c,stage,left=83,right=300){const light=skyDaylight(stage);states.set(c,light);if(typeof c.createLinearGradient!=='function')return;let byContext=gradients.get(c);if(!byContext){byContext=new Map();gradients.set(c,byContext);}const key=`${light.label}:${left}:${right}`;let gradient=byContext.get(key);if(!gradient){gradient=c.createLinearGradient(left,0,right,216);light.stops.forEach((v,i)=>gradient.addColorStop(i/2,v));byContext.set(key,gradient);}c.save();c.fillStyle=gradient;c.fillRect(left,0,right-left,216);c.restore();}
export function clearSkyAmbient(c){states.delete(c);}
const tint=(v,m)=>{if(!/^#[0-9a-f]{6}$/i.test(v))return v;const a=[1,3,5].map((at,i)=>Math.min(255,Math.round(parseInt(v.slice(at,at+2),16)*m[i])).toString(16).padStart(2,'0'));return '#'+a.join('');};
export function skyTintRecipe(c,recipe,flash=false){const light=states.get(c);if(!light||flash||!recipe?.sprite?.palette)return recipe;let byLight=recipes.get(recipe);if(!byLight){byLight=new Map();recipes.set(recipe,byLight);}let r=byLight.get(light);if(!r){r={...recipe,sprite:{...recipe.sprite,palette:recipe.sprite.palette.map(v=>tint(v,light.sprite))}};byLight.set(light,r);}return r;}
