import {SKY_SKIN_CUES,SKY_SKIN_RATE,skySkinCue,skySkinSoundBuffer} from './felix-arcade-sky-audio.mjs';
import {ARCADE_FOLEY_GAMES,ARCADE_FOLEY_CUES,ARCADE_FOLEY_RATE} from './felix-arcade-foley.mjs';
import {bubbleSoundBuffer} from './felix-arcade-bubble-audio.mjs';
// Process the local Wildbound soundtrack and original Air Hockey groove.
// No third-party samples or network sources are used by this module.
import {musicTrack} from './music.mjs';
import {HockeySlide} from './felix-arcade-hockey-audio.mjs';
import {GHOST_CUES,GHOST_SOUND_IDS,ghostSoundBuffer} from './felix-arcade-ghost-audio.mjs';
export {ARCADE_FOLEY_GAMES,ARCADE_FOLEY_CUES};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number(x)||0));
const safe=f=>{try{return f()}catch{return null}};
const disconnect=n=>safe(()=>n?.disconnect?.());
const profiles={
 'midnight-hunt':['the-altar-of-bone',120,2700,48,1.10],
 'star-runner':['worlds-edge',170,4100,72,1.20],
 'sky-squadron':['worlds-edge',110,2900,40,1.11,.88],
 'crystal-stack':['crystal-stack-glassworks',70,4900,192,1.01,1],
 'ironwood-siege':['under-the-conductors-blade',135,3100,58,1.15],
 'underhold':['ancient-gate',95,2100,48,1.14],
 'burrow-blitz':['tiptoe-through-the-canopy',180,3200,48,1.15],
 'bubble-burrow':['bubble-burrow-pearl-skip',88,6200,192,1.01,1],
 'frog-crossing':['swinging-vines',185,3700,58,1.12],
 'wilds-duel':['wilds-duel-after-hours-showdown',55,8700,192,1.01,1],
 'wildbound-rally':['the-forgotten-map',145,4200,72,1.25],
 'ghost-maze':['beneath-the-timber-rafters',210,2700,36,1.12],
 'prize-claw':['curious-groove',300,2400,32,1.04,.93],
 'air-hockey':['air-hockey-groove',48,6800,192,1.01,1],
};
export const ARCADE_MUSIC_PROFILES=Object.freeze(Object.fromEntries(Object.entries(profiles).map(([id,[track,high,low,steps,drive,rate=1]])=>[id,Object.freeze({track,high,low,steps,drive,rate})])));
export function arcadeTrackFile(profile){return profile.track==='wilds-duel-after-hours-showdown'?'assets/music/arcade-wilds-duel.wav':profile.track==='air-hockey-groove'?'assets/music/arcade-air-hockey.wav':profile.track==='crystal-stack-glassworks'?'assets/music/arcade-crystal-stack.wav':profile.track==='bubble-burrow-pearl-skip'?'assets/music/arcade-bubble-burrow.wav':musicTrack(profile.track).file;}
export function retroTransfer({steps,drive}){
 const curve=new Float32Array(4097);
 for(let i=0;i<curve.length;i++){
  const x=i/(curve.length-1)*2-1;
  const v=Math.tanh(x*drive)/Math.tanh(drive);
  // Mild quantization/distortion, not catastrophic low-bit clipping.
  curve[i]=Math.round(v*steps)/steps*.84;
 }
 return curve;
}
function ramp(p,x,c,rate=.035){if(!p)return;safe(()=>p.setTargetAtTime(x,c.currentTime,rate));}
// Internal arcade music trim: approximately -5.8 dB relative to prior mix.
// User music/master/SFX preferences and world crossfade are not changed.
export const ARCADE_MUSIC_MIX=.38;
export class ArcadeMusic {
 constructor({audio,createMedia=file=>new Audio(file)}={}){this.audio=audio;this.createMedia=createMedia;this.voice=null;this.blend=0;this.serial=0;this.blocked=null;}
 release(){const v=this.voice;if(!v)return;this.voice=null;this.serial++;v.media.pause();v.media.removeAttribute?.('src');v.media.load?.();for(const n of v.nodes)disconnect(n);}
 suspend(){this.release();this.blocked=null;this.blend=0;}
 build(id){
  const c=this.audio?.ctx,profile=ARCADE_MUSIC_PROFILES[id],dest=this.audio?.master;
  if(!c||!dest||!profile||c.state==='closed'||(this.blocked?.id===id&&this.blocked.context===c))return;
  let v,media;const nodes=[];try{
   media=this.createMedia(arcadeTrackFile(profile));media.loop=true;media.preload='auto';media.volume=1;media.playbackRate=profile.rate;if('preservesPitch' in media)media.preservesPitch=false;
   const src=c.createMediaElementSource(media);nodes.push(src);const hp=c.createBiquadFilter();nodes.push(hp);const lp=c.createBiquadFilter();nodes.push(lp);const shape=c.createWaveShaper();nodes.push(shape);const gain=c.createGain();nodes.push(gain);
   hp.type='highpass';hp.frequency.value=profile.high;hp.Q.value=.6;lp.type='lowpass';lp.frequency.value=profile.low;lp.Q.value=.65;
   shape.curve=retroTransfer(profile);shape.oversample='none';gain.gain.value=0;
   src.connect(hp);hp.connect(shape);shape.connect(lp);lp.connect(gain);gain.connect(dest);
   v={id,media,gain,nodes,ready:false,pending:false,failed:false,context:c};this.voice=v;this.blocked=null;
  }catch{this.blocked={id,context:c};if(v)this.release();else{safe(()=>media?.pause());safe(()=>media?.removeAttribute?.('src'));safe(()=>media?.load?.());for(const n of nodes)disconnect(n);}return;}
 }
 play(v){
  if(v.pending||v.ready||v.failed)return;
  const serial=++this.serial;v.pending=true;
  let p;try{p=v.media.play();}catch{v.failed=true;v.pending=false;return;}
  Promise.resolve(p).then(()=>{if(v!==this.voice||serial!==this.serial){v.media.pause();return;}v.pending=false;v.ready=true;},()=>{if(v===this.voice&&serial===this.serial){v.pending=false;v.failed=true;}});
 }
 retry(){this.blocked=null;if(this.voice?.failed){this.voice.failed=false;this.play(this.voice);}}
 // Return the attenuation factor for the existing adaptive world bus. It
 // continues advancing silently, in place, and returns at its old position.
 update({id=null,mode='playing',enabled=true,volume=0,active=true,preview=false,duck=1}={},dt=.016){
  dt=clamp(dt,0,.25);
  if(!active||!enabled||volume<=0||!this.audio?.enabled||!this.audio?.settings?.master){this.suspend();return 1;}
  const wanted=ARCADE_MUSIC_PROFILES[id]?id:null;
  if(this.voice&&this.voice.context!==this.audio.ctx){this.release();this.blend=0;}
  if(this.voice&&this.voice.id!==wanted){
   this.blend+=(0-this.blend)*(1-Math.exp(-dt/.18));
   ramp(this.voice.gain.gain,preview?0:clamp(volume)*this.blend*ARCADE_MUSIC_MIX*clamp(duck),this.voice.context);
   if(this.blend<.012){this.blend=0;this.release();}
   return 1-this.blend;
  }
  if(wanted&&!this.voice)this.build(wanted);
  const v=this.voice;
  if(!v){this.blend=0;return 1;}
  this.play(v);
  const ready=v.ready&&!v.failed;
  this.blend+=((ready?1:0)-this.blend)*(1-Math.exp(-dt/.23));
  if(this.blend>.997)this.blend=1;
  const modeGain=mode==='paused'||mode==='obscured'?.20:mode==='upgrade'?.50:mode==='title'||mode==='lobby'?.70:mode==='won'||mode==='lost'?.55:1;
  ramp(v.gain.gain,preview?0:clamp(volume)*this.blend*ARCADE_MUSIC_MIX*modeGain*clamp(duck),v.context);
  return 1-this.blend;
 }
 inspect(){return {id:this.voice?.id||null,ready:!!this.voice?.ready,blend:this.blend,voiceCount:this.voice?1:0,failed:!!this.voice?.failed};}
}
// Original nonmusical, short synthesized arcade sound effects. Bounded and
// rate-limited by event category, through existing SFX/UI bus and master.
// Original short fighting-game foley recipes. Envelopes differentiate air,
// flesh/cloth, metal guard, magic and ground impacts; no speech or music.
const DUEL_CUES=Object.freeze({
 'duel-punch':[.105,185,82,.66,.14,'impact'], 'duel-heavy-punch':[.165,140,49,.58,.18,'impact'],
 'duel-kick':[.132,260,106,.75,.145,'impact'], 'duel-heavy-kick':[.194,185,63,.70,.175,'impact'],
 'duel-whiff':[.095,0,0,1,.09,'air'], 'duel-kick-whiff':[.148,0,0,1,.11,'air'],
 'duel-block':[.078,950,750,.44,.115,'metal'], 'duel-parry':[.175,1540,1190,.28,.13,'metal'],
 'duel-throw':[.218,100,42,.78,.15,'impact'], 'duel-projectile':[.182,600,1360,.58,.12,'magic'],
 'duel-special-hit':[.205,275,64,.60,.17,'magic'], 'duel-clash':[.142,1250,420,.67,.13,'metal'],
 'duel-knockdown':[.235,110,41,.79,.16,'impact'], 'duel-ko-impact':[.305,88,37,.74,.19,'impact'],
 'duel-round-start':[.247,660,610,.16,.11,'metal'], 'duel-round-win':[.367,530,475,.22,.13,'metal'],
 'duel-match-win':[.427,760,530,.26,.14,'metal'],
});
export const DUEL_SOUND_IDS=Object.freeze(Object.keys(DUEL_CUES));
// Original short machinery/beam foley, not melodies or franchise samples.
// Different envelopes correspond to the actual capture/reserve/link stages.
const STAR_CUES=Object.freeze({
 'star-beam':[.32,170,510,.26,.115,12],
 'star-capture':[.43,840,190,.38,.145,24],
 'star-capture-lock':[.15,220,70,.64,.13,3],
 'star-reserve':[.34,105,390,.71,.12,5],
 'star-rescue':[.30,660,1250,.42,.135,18],
 'star-link':[.16,450,710,.25,.13,7],
 // Original gameplay foley (short, non-musical transients). Different
 // envelopes and noise bands give readable, non-fatiguing combat contrast.
 'star-fire':[.095,1270,510,.10,.235,18,'laser'],
 'star-enemy-fire':[.13,470,180,.24,.18,31,'laser'],
 'star-hit':[.12,260,120,.76,.24,15,'impact'],
 'star-explosion':[.25,138,42,.78,.29,13,'explosion'],
 'star-boss-explosion':[.63,106,25,.85,.33,9,'explosion'],
 'star-player-hit':[.38,195,43,.65,.30,12,'explosion'],
 'star-warning':[.19,560,795,.23,.15,24,'warning'],
 'star-dive':[.24,330,145,.72,.18,5,'air'],
 'star-pulse':[.28,1450,240,.31,.27,20,'pulse'],
 'star-stage':[.29,135,620,.30,.22,8,'engine'],
 'star-boss-entry':[.41,80,130,.58,.26,12,'engine'],
 'star-bonus-start':[.33,540,1175,.20,.20,14,'spark'],
 'star-bonus-formation':[.17,690,1050,.26,.20,17,'spark'],
 'star-stage-clear':[.35,470,840,.18,.25,11,'spark'],
 'star-bonus-clear':[.47,720,1380,.15,.24,10,'spark'],
 'star-extra-life':[.26,535,1245,.13,.20,22,'spark'],
 'star-respawn':[.22,115,440,.41,.20,9,'engine'],
 'star-win':[.49,340,920,.23,.27,8,'spark'],
 'star-loss':[.52,360,65,.43,.26,8,'impact'],

});
export const STAR_SOUND_IDS=Object.freeze(Object.keys(STAR_CUES));
// Original short, dry mechanical/mineral foley. No external recordings.
const BURROW_CUES=Object.freeze({
 'burrow-oof':[.23,155,56,.80,.16],
 'burrow-wave':[.18,140,250,.16,.10],
 'burrow-tap':[.075,310,100,.83,.075],
 'burrow-break':[.14,180,55,.92,.10],
 'burrow-ladder':[.075,250,185,.64,.075],
 'burrow-pump':[.08,160,330,.62,.07],
 'burrow-latch':[.11,240,440,.35,.09],
 'burrow-pressure':[.09,360,560,.33,.07],
 'burrow-silk':[.12,450,105,.62,.08],
 'burrow-pop':[.14,210,65,.82,.11],
 'burrow-warning':[.115,95,150,.44,.065],
 'burrow-rumble':[.26,68,45,.92,.095],
 'burrow-fall':[.24,85,35,.93,.13],
 'burrow-crush':[.19,95,38,.96,.14],
 'burrow-ore':[.12,650,1050,.18,.10],
 'burrow-treasure':[.25,460,1020,.13,.13],
 'burrow-respawn':[.19,100,340,.25,.09],
 'burrow-clear':[.25,280,590,.12,.1],
 'burrow-win':[.34,350,900,.12,.12],
});
export const BURROW_SOUND_IDS=Object.freeze(Object.keys(BURROW_CUES));
// Original short aircraft foley; no song or external sample.
const SKY_CUES=Object.freeze({'sky-fire':[.065,160,58,.88,.07],'sky-bomb':[.18,280,85,.55,.08],'sky-bomb-impact':[.22,110,35,.88,.12],'sky-ground-fire':[.09,280,100,.72,.06],'sky-surface-down':[.32,120,32,.9,.13],'sky-explosion':[.24,120,39,.86,.15],'sky-crash':[.45,165,35,.91,.16],'sky-hit':[.17,190,65,.7,.12],'sky-roll':[.24,255,110,.77,.09],'sky-power':[.17,440,730,.18,.10],'sky-launch':[.36,55,188,.6,.12],'sky-boss':[.4,80,55,.7,.14],'sky-boss-down':[.68,120,25,.86,.19],'sky-clear':[.28,290,490,.24,.12]});
export const SKY_SOUND_IDS=Object.freeze(Object.keys(SKY_CUES));
const PINBALL_CUES=Object.freeze({
 'pinball-flipper':[.065,340,104,.7,.10],'pinball-flip-contact':[.07,830,640,.65,.10],'pinball-launch':[.14,115,550,.7,.12],
 'pinball-ready':[.14,360,530,.2,.07],'pinball-wall':[.035,980,710,.68,.045],'pinball-bumper':[.12,760,330,.38,.13],
 'pinball-sling':[.09,470,930,.52,.11],'pinball-target':[.13,530,890,.38,.10],'pinball-rollover':[.09,1100,1350,.1,.08],
 'pinball-route':[.23,390,790,.22,.11],'pinball-bonus':[.43,400,1220,.12,.14],'pinball-drain':[.28,330,66,.45,.12],
 'pinball-multiball-end':[.16,640,170,.30,.09],
});
const CUES=Object.freeze({
 ...ARCADE_FOLEY_CUES,
 ...PINBALL_CUES,
 ...DUEL_CUES,...STAR_CUES,...GHOST_CUES,...SKY_CUES,...SKY_SKIN_CUES,...BURROW_CUES,
 'hockey-dash':[.15,210,75,.64,.105],'hockey-dash-hit':[.12,790,230,.51,.14],
 'hockey-tap':[.065,1280,680,.67,.125], 'hockey-strike':[.12,830,320,.72,.175], 'hockey-wall':[.09,460,180,.78,.14],
 'hockey-target':[.16,560,190,.56,.14], 'hockey-goal':[.28,560,1050,.12,.16], 'hockey-win':[.44,410,1120,.09,.15], 'hockey-loss':[.42,370,98,.36,.14],
 'wand':[.13,620,180,.14,.11], 'sword':[.13,180,70,.72,.15], 'magic':[.21,390,105,.25,.12],
 'enemy-shot':[.11,290,100,.35,.08], 'enemy-hit':[.07,135,76,.66,.075], 'enemy-death':[.18,150,56,.55,.14],
 'boss-arrive':[.38,100,52,.38,.16], 'boss-hit':[.10,85,50,.65,.11], 'boss-death':[.65,145,35,.52,.19],
 'hurt':[.20,220,48,.48,.19], 'pickup':[.085,790,1300,.08,.13], 'heal':[.22,400,960,.12,.13],
 'level-up':[.38,330,1200,.05,.15], 'upgrade':[.24,470,870,.07,.15],
 'dash':[.20,320,65,.55,.10], 'sigil':[.42,570,1300,.08,.15], 'treasure':[.35,350,1100,.10,.15],
 'wave':[.27,125,285,.16,.12], 'win':[.52,260,700,.10,.16], 'lose':[.52,220,40,.25,.16],
 'start':[.17,230,740,.10,.14], 'menu':[.07,370,410,.10,.09], 'water':[.15,185,70,.8,.09],
 'frog-start':[.16,220,650,.22,.09],'frog-hop':[.115,190,380,.48,.055],'frog-land':[.105,100,50,.92,.035],'frog-tongue':[.14,650,110,.73,.095],'frog-bug':[.14,580,1120,.21,.10],'frog-friend':[.175,450,870,.24,.10],'frog-car-hit':[.20,150,35,.88,.125],'frog-timeout':[.17,350,105,.52,.095],'frog-stage':[.24,410,970,.24,.11],'car-near':[.20,110,65,.22,.085], 'splash':[.34,0,0,1,.15], 'home-arrive':[.25,420,980,.09,.14], 'frog-win':[.52,300,1260,.08,.17], 'frog-loss':[.27,230,62,.32,.13],
 'interact':[.12,330,180,.28,.10], 'key-pickup':[.18,650,1010,.09,.13], 'chest-open':[.24,430,750,.26,.15], 'chest-locked':[.10,110,74,.52,.09],
});
export const FROG_SOUND_IDS=Object.freeze(['car-near','splash','home-arrive','frog-win','frog-loss','frog-start','frog-hop','frog-land','frog-tongue','frog-bug','frog-friend','frog-car-hit','frog-timeout','frog-stage']);
export const MIDNIGHT_SOUND_IDS=Object.freeze(Object.keys(CUES).filter(id=>!FROG_SOUND_IDS.includes(id)&&!DUEL_SOUND_IDS.includes(id)&&!STAR_SOUND_IDS.includes(id)&&!BURROW_SOUND_IDS.includes(id)&&!GHOST_SOUND_IDS.includes(id)&&!SKY_SOUND_IDS.includes(id)&&!Object.hasOwn(SKY_SKIN_CUES,id)&&!Object.hasOwn(PINBALL_CUES,id)&&!Object.hasOwn(ARCADE_FOLEY_CUES,id)));
// Original nonmusical water foley: noisy initial water sheet, then irregular
// small splatter impacts and a gently thinning runoff tail. No oscillators or
// pitched drum envelope, no external recordings, no runtime audio graph cost.
export function frogSplashBuffer(ctx){
 const duration=.34,rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 const coef=hz=>1-Math.exp(-2*Math.PI*hz/rate),fast=coef(6800),mid=coef(1900),slow=coef(330);
 const drops=[[.047,.015,.65],[.079,.013,.54],[.109,.019,.40],[.148,.014,.36],[.181,.020,.28],[.219,.015,.22],[.262,.019,.14]];
 let seed=0x753ac941,f=0,m=0,l=0,peak=0;
 const env=(t,attack,decay)=>t<=0?0:clamp(t/attack)*Math.exp(-t/decay);
 for(let i=0;i<a.length;i++){
  const t=i/rate;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;
  f+=fast*(n-f);m+=mid*(n-m);l+=slow*(n-l);
  // The wet body is broad, not a descending sinusoid. Brighter droplets
  // bloom asynchronously after the impact and are never equally spaced.
  const slap=env(t,.007,.057),wash=env(t-.012,.026,.105);
  let scatter=0;for(const [at,decay,volume] of drops)scatter+=volume*env(t-at,.0025,decay);
  const body=m-l,air=f-m,crisp=n-f;
  const fade=clamp((duration-t)/.028);
  a[i]=fade*(slap*(body*1.00+air*.66+crisp*.13)+wash*(body*.22+air*.17)+scatter*(body*.43+air*.86+crisp*.22));peak=Math.max(peak,Math.abs(a[i]));
 }
 // Match the previous cue's peak while leaving the existing SFX gain intact.
 const normal=.64/Math.max(.001,peak);for(let i=0;i<a.length;i++)a[i]*=normal;
 return b;
}
export function duelSoundBuffer(ctx,id){
 const [duration,start,end,noise,,,]=DUEL_CUES[id]||DUEL_CUES['duel-punch'],kind=DUEL_CUES[id]?.[5]||'impact',rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let seed=0x6eacd213,phase=0,slow=0,fast=0,peak=0;const filter=f=>1-Math.exp(-2*Math.PI*f/rate),s=filter(kind==='impact'?250:1100),f=filter(kind==='air'?4200:6800);
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;slow+=s*(n-slow);fast+=f*(n-fast);
  const hiss=fast-slow,snap=n-fast,fade=clamp((duration-t)/.022),on=clamp(t/.0035);
  let v;
  if(kind==='air')v=(hiss*.90+snap*.14)*Math.sin(Math.PI*q)**1.45;
  else{
   const hz=start*Math.pow(end/start,q);phase+=2*Math.PI*hz/rate;
   const tone=kind==='metal'?(Math.sin(phase)+.26*Math.sin(phase*1.69)+.14*Math.sin(phase*2.41))*.70:Math.sin(phase)*.78+.14*Math.sin(3*phase);
   const attack=kind==='impact'?Math.exp(-q*4.8):Math.exp(-q*2.7),grain=kind==='impact'?(slow*.86+hiss*.67+snap*.14):hiss*.78+snap*.32;
   const tail=kind==='impact'&&duration>.19?.13*Math.exp(-Math.max(0,t-.06)/.065)*clamp((t-.06)/.012):0;
   v=on*(attack*((1-noise)*tone+noise*grain)+tail*hiss);
  }
  a[i]=fade*v;peak=Math.max(peak,Math.abs(a[i]));
 }
 const gain=.72/Math.max(.001,peak);for(let i=0;i<a.length;i++)a[i]*=gain;return b;
}
export function starSoundBuffer(ctx,id){
 const recipe=STAR_CUES[id];if(!recipe)return null;
 const [duration,start,end,noise,,rattle,kind]=recipe,rate=ctx.sampleRate||44100,TAU_LOCAL=Math.PI*2,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let seed=0x278b619a,phase=0,slow=0,fast=0,peak=0;const filter=hz=>1-Math.exp(-2*Math.PI*hz/rate),low=filter(250),high=filter(5200);
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;slow+=low*(n-slow);fast+=high*(n-fast);
  const hz=start*Math.pow(end/start,q);phase+=2*Math.PI*hz/rate;
  const grit=(fast-slow)*.82+(n-fast)*.16+slow*.38;
  const tremble=.70+.30*Math.sin(t*Math.PI*2*rattle),tone=.67*Math.sin(phase)+.14*Math.sin(phase*2.03)+.10*Math.sin(phase*3.21);
  const shape=id==='star-reserve'?Math.sin(Math.PI*q)**.62:id==='star-capture-lock'?Math.exp(-q*4.5):Math.sin(Math.PI*q)**.45;
  const env=clamp(t/.006)*clamp((duration-t)/.024)*shape;
  let sample=env*(tone*(1-noise)*tremble+noise*grit);if(id==='star-link')sample+=env*grit*.15;
  // Common transient ingredients, but distinct contextual textures:
  // short oscillator discharge, filtered impact, rocket air, power-up spark.
  const attack=clamp(t/.003),fade=clamp((duration-t)/.018),on=attack*fade;
  if(kind==='laser')sample=on*Math.exp(-q*3.6)*(.74*tone+.12*Math.sin(phase*4.09)+noise*(fast-slow)*1.5);
  else if(kind==='impact')sample=on*Math.exp(-q*5.1)*(.24*tone+slow*1.2+(fast-slow)*1.8+(n-fast)*.27);
  else if(kind==='explosion'){
   const crack=Math.exp(-q*11),body=Math.exp(-q*3.25),tail=Math.exp(-q*1.9);
   sample=on*(crack*((n-fast)*.65+(fast-slow)*.9)+body*(tone*.40+slow*1.6)+tail*(fast-slow)*.82)*(1-.14*Math.sin(t*TAU_LOCAL*rattle));
  }else if(kind==='air')sample=on*Math.sin(Math.PI*q)**1.20*((fast-slow)*1.8+slow*.60+.10*tone);
  else if(kind==='warning')sample=on*Math.sin(Math.PI*q)**.75*tone*(.55+.45*Math.sin(t*TAU_LOCAL*rattle)**2);
  else if(kind==='pulse')sample=on*Math.exp(-q*1.75)*(.35*tone+.19*Math.sin(phase*.5)+.27*Math.sin(phase*1.83)+.24*grit);
  else if(kind==='engine')sample=on*Math.sin(Math.PI*q)**.85*(tone*.62+slow*1.4+(fast-slow)*.4);
  else if(kind==='spark')sample=on*Math.sin(Math.PI*q)**.58*(tone*.76+Math.sin(phase*2.37)*.13+grit*.22)*tremble;
  a[i]=sample;peak=Math.max(peak,Math.abs(sample));
 }
 const gain=.68/Math.max(.001,peak);for(let i=0;i<a.length;i++)a[i]*=gain;return b;
}
// Original short nonmusical compressed-air/cloth impact. A muted chesty
// thump and quick breath-like noise make the 'oof' readable without speech.
export function burrowOofBuffer(ctx){
 const duration=.23,rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let seed=0x53b78f01,phase=0,lo=0,mid=0,peak=0;
 const low=1-Math.exp(-2*Math.PI*170/rate),m=1-Math.exp(-2*Math.PI*1500/rate);
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;lo+=low*(n-lo);mid+=m*(n-mid);phase+=2*Math.PI*(125*Math.pow(.43,q))/rate;
  const onset=clamp(t/.004),fade=clamp((duration-t)/.022),thump=Math.exp(-t/.044),breath=clamp(t/.014)*Math.exp(-t/.079);
  a[i]=onset*fade*(thump*(.27*Math.sin(phase)+.38*lo)+breath*(.62*(mid-lo)+.14*(n-mid)));peak=Math.max(peak,Math.abs(a[i]));
 }
 const g=.68/Math.max(.001,peak);for(let i=0;i<a.length;i++)a[i]*=g;return b;
}
export function midnightSoundBuffer(ctx,id){
 if(id.startsWith('bubble-burrow:'))return bubbleSoundBuffer(ctx,id);
 if(SKY_SKIN_CUES[id])return skySkinSoundBuffer(ctx,id);
 if(GHOST_CUES[id])return ghostSoundBuffer(ctx,id);
 if(id==='burrow-oof')return burrowOofBuffer(ctx);
 if(STAR_CUES[id])return starSoundBuffer(ctx,id);
 if(DUEL_CUES[id])return duelSoundBuffer(ctx,id);
 if(id==='splash')return frogSplashBuffer(ctx);
 const [duration,start,end,noise]=CUES[id],rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let phase=0,seed=0x42e7b8fd,sm=0;
 for(let j=0;j<a.length;j++){
  const t=j/rate,q=t/duration;
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;sm=sm*.66+n*.34;
  const hz=start*Math.pow(end/start,q);phase+=hz*2*Math.PI/rate;
  const synth=.76*Math.sin(phase)+.24*Math.sin(phase*3)*.75;
  const env=clamp(t/.004)*clamp((duration-t)/.026)*Math.exp(-q*2.6);
  a[j]=env*((1-noise)*synth+noise*(sm*.72+n*.28));
 }
 return b;
}
export class MidnightSfx{
 constructor(audio){this.audio=audio;this.voices=new Set();this.cache=new Map();this.last=new Map();this.context=null;}
 play(id){
  const a=this.audio,c=a?.ctx;if(!CUES[id]||!a?.enabled||a.pageActive===false||!a.settings?.master||!a.settings?.sfx||!c||c.state!=='running'||!a.buses?.sfx)return false;
  if(c!==this.context){this.stop();this.cache.clear();this.last.clear();this.context=c;}
  const now=c.currentTime,prior=this.last.get(id)??-Infinity,throttle=id==='enemy-hit'?.09:id==='enemy-death'?.12:id==='pickup'?.065:id==='enemy-shot'?.12:id==='car-near'?.60:id==='splash'?.16:id.startsWith('maze-dot')?.10:id==='star-fire'?.10:id==='star-enemy-fire'?.11:id==='star-explosion'?.075:id==='star-dive'?.16:id==='star-warning'?.20:.09;
  if(now-prior<(SKY_SKIN_RATE[id]??ARCADE_FOLEY_RATE[id]??throttle))return false;
  if(this.voices.size>=7){if(!/boss|hurt|level-up|upgrade|win|lose|duel-ko|duel-round|maze-caught|maze-clear|bubble-burrow:(?:chain|stage-clear|relic|extra-life|win|lose)|burrow-(?:oof|clear|respawn|win|treasure)|star-(?:player-hit|loss|stage-clear|bonus-clear|capture|rescue|link|reserve|extra-life)/.test(id))return false;const old=this.voices.values().next().value;this.release(old);}
  let source,gain,v;
  try{if(!this.cache.has(id))this.cache.set(id,midnightSoundBuffer(c,id));
   source=c.createBufferSource();gain=c.createGain();source.buffer=this.cache.get(id);gain.gain.value=CUES[id][4];
   source.connect(gain);gain.connect(a.buses.sfx);v={source,gain};this.voices.add(v);
   source.onended=()=>this.release(v,false);source.start();this.last.set(id,now);return true;
  }catch{if(v)this.release(v);else{disconnect(source);disconnect(gain);}return false;}
 }
 release(v,stop=true){if(!v||!this.voices.delete(v))return;v.source.onended=null;if(stop)safe(()=>v.source.stop());disconnect(v.source);disconnect(v.gain);}
 stop(){for(const v of [...this.voices])this.release(v);}
}
// Seeded noise only. Crossfade the tail into the first 140 ms of the
// loop and start at that overlap boundary to avoid a discontinuity.
export function frogRiverBuffer(ctx){
 const rate=ctx.sampleRate||44100,n=Math.round(2.8*rate),fade=Math.round(.14*rate);
 const b=ctx.createBuffer(1,n,rate),a=b.getChannelData(0);let seed=0x54a428de,l=0,m=0;
 for(let i=0;i<n;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const q=(seed>>>0)/2147483648-1;
  l=l*.982+q*.018;m=m*.80+q*.20;
  const phase=i/n*Math.PI*2,swell=.82+.09*Math.sin(phase*2)+.06*Math.sin(phase*5+.9);
  a[i]=swell*(l*1.5+m*.56+(q-m)*.065);
 }
 for(let i=0;i<fade;i++){const x=i/(fade-1),w=.5-.5*Math.cos(x*Math.PI);a[n-fade+i]=a[n-fade+i]*(1-w)+a[i]*w;}
 return b;
}
export class FrogAmbience{
 constructor(audio){this.audio=audio;this.graph=null;this.context=null;this.buffer=null;this.level=0;this.quietAt=null;this.failed=null;}
 release(){const g=this.graph;this.graph=null;this.level=0;this.quietAt=null;if(g){g.source.onended=null;safe(()=>g.source.stop());disconnect(g.source);disconnect(g.filter);disconnect(g.gain);}}
 update(level){
  const a=this.audio,c=a?.ctx;level=clamp(level);
  if(!a?.enabled||a.pageActive===false||!a.settings?.master||!a.settings?.ambience||!c||c.state!=='running'||!a.buses?.ambience){this.release();return;}
  if(c!==this.context){this.release();this.context=c;this.buffer=null;this.failed=null;}
  if(level<=.012)this.failed=null;
  else if(this.quietAt!==null)this.release();
  if(!this.graph&&level>.012&&this.failed!==c){
   const nodes=[];try{const source=c.createBufferSource();nodes.push(source);const filter=c.createBiquadFilter();nodes.push(filter);const gain=c.createGain();nodes.push(gain);
    this.buffer??=frogRiverBuffer(c);source.buffer=this.buffer;source.loop=true;source.loopStart=.14;filter.type='lowpass';filter.frequency.value=1050;filter.Q.value=.52;gain.gain.value=0;
    source.connect(filter);filter.connect(gain);gain.connect(a.buses.ambience);source.start(0,.14);this.graph={source,filter,gain};
   }catch{this.failed=c;for(const node of nodes)disconnect(node);return;}
  }
  if(!this.graph)return;
  this.level=level;const g=this.graph;ramp(g.gain.gain,level*.18,c,.09);ramp(g.filter.frequency,620+level*800,c,.12);
  if(level<=.012){if(this.quietAt===null){this.quietAt=c.currentTime;g.source.onended=()=>{if(this.graph===g)this.release()};safe(()=>g.source.stop(c.currentTime+.42));}else if(c.currentTime-this.quietAt>.43)this.release();}else this.quietAt=null;
 }
 inspect(){return {active:!!this.graph,level:this.level,voiceCount:this.graph?1:0};}
}
let mixer=null,midnight=null,frogSfx=null,frogAmbience=null,duelSfx=null,starSfx=null,burrowSfx=null,hockeySlide=null,hockeySfx=null;
export function bindArcadeEffectsMixer(audio){stopBubbleBurrowEffects();midnight?.stop();frogSfx?.stop();frogAmbience?.release();duelSfx?.stop();starSfx?.stop();burrowSfx?.stop();hockeySlide?.release();hockeySfx?.stop();mixer=audio;hockeySlide=new HockeySlide(mixer);hockeySfx=new MidnightSfx(mixer);midnight=new MidnightSfx(mixer);frogSfx=new MidnightSfx(mixer);frogAmbience=new FrogAmbience(mixer);duelSfx=new MidnightSfx(mixer);starSfx=new MidnightSfx(mixer);burrowSfx=new MidnightSfx(mixer);}
export function playMidnightEffect(id){return midnight?.play(id)||false;}
export function stopMidnightEffects(){midnight?.stop();}

export function playFrogEffect(id){return FROG_SOUND_IDS.includes(id)&&frogSfx?.play(id)||false;}
export function updateFrogAmbience(level){frogAmbience?.update(level);}
export function stopFrogEffects(){frogSfx?.stop();frogAmbience?.release();}

export function playDuelEffect(id){return DUEL_SOUND_IDS.includes(id)&&duelSfx?.play(id)||false;}
export function stopDuelEffects(){duelSfx?.stop();}

export function playStarEffect(id){return STAR_SOUND_IDS.includes(id)&&starSfx?.play(id)||false;}
export function stopStarEffects(){starSfx?.stop();}

export function createPinballEffects(){const effects=new MidnightSfx(mixer);return id=>id==='pinball-stop'?(effects.stop(),true):Object.hasOwn(PINBALL_CUES,id)&&effects.play(id);}
export function createSkyEffects(){const effects=new MidnightSfx(mixer);let prior='';return (id,theme='dragons')=>{if(id==='sky-stop'){effects.stop();return true;}const cue=skySkinCue(id,theme);if(!cue)return false;if(prior!==theme){effects.stop();prior=theme;}return effects.play(cue);};}
export function createGhostEffects(){const effects=new MidnightSfx(mixer);return id=>id==='maze-stop'?(effects.stop(),true):GHOST_SOUND_IDS.includes(id)&&effects.play(id);}
export function playBurrowEffect(id){return BURROW_SOUND_IDS.includes(id)&&burrowSfx?.play(id)||false;}
export function stopBurrowEffects(){burrowSfx?.stop();}

export function updateHockeySlide(state){hockeySlide?.update(state);}

export function playHockeyEffect(id){return typeof id==='string'&&id.startsWith('hockey-')&&CUES[id]&&hockeySfx?.play(id)||false;}
export function stopHockeyEffects(){hockeySfx?.stop();}

// Each cabinet/party seat owns its voices and can stop them independently.
const bubbleEffects=new Set();
export function stopBubbleBurrowEffects(){for(const effects of bubbleEffects)effects.stop();bubbleEffects.clear();}
export function createArcadeFoley(gameId){const effects=new MidnightSfx(mixer);return id=>{if(id==='stop'){effects.stop();bubbleEffects.delete(effects);return true;}if(!ARCADE_FOLEY_GAMES.includes(gameId)||!Object.hasOwn(ARCADE_FOLEY_CUES,gameId+':'+id))return false;const played=effects.play(gameId+':'+id);if(played&&gameId==='bubble-burrow')bubbleEffects.add(effects);return played;};}

export const getArcadeEffectsMixer=()=>mixer;
