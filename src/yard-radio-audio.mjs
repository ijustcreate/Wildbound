import {CUES} from './sound-bank.mjs';
import {yardRadioSources} from './maple-yard-play.mjs';
import {mapleWestActive} from './car-time.mjs';

const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
function musicLevel(audio,now){
 if(audio.yardRadioVolumeAt===undefined||now>=audio.yardRadioVolumeAt){
  let level=.45;
  try{const saved=globalThis.localStorage?.getItem('wildbound-music-volume');if(saved!=null)level=clamp(saved);}catch{}
  audio.yardRadioMusicLevel=level;audio.yardRadioVolumeAt=now+.25;
 }
 return audio.yardRadioMusicLevel;
}
function audibleRadio(game,listeners){
 let target=null;
 const cue=CUES.yardRadio;
 for(const radio of yardRadioSources(game))for(const p of listeners){
  if(p.hp<=0||p.room||p.nothingDesktop||p.wildLandsRoom||mapleWestActive(game,p))continue;
  const d=Math.hypot(p.x-radio.x,p.y-radio.y);
  if(d>=cue.distance||target&&d>=target.distance)continue;
  const attenuation=(1-clamp((d-45)/(cue.distance-45)))**2;
  target={...radio,distance:d,attenuation,pan:Math.max(-.8,Math.min(.8,(radio.x-p.x)/450))};
 }
 return target;
}
export function releaseYardRadio(audio,immediate=false){
 audio.yardRadioTarget=null;audio.yardRadioPending=null;
 const loop=audio.yardRadioLoop;if(!loop)return;
 audio.yardRadioLoop=null;
 const now=audio.ctx?.currentTime||0;
 try{
  loop.gain.gain.cancelScheduledValues(now);loop.gain.gain.setTargetAtTime(0,now,.035);
  loop.source.stop(immediate?now:now+.14);
 }catch{}
}
function adjust(audio,loop,target,level){
 const now=audio.ctx.currentTime,cue=CUES.yardRadio;
 loop.gain.gain.setTargetAtTime(cue.gain*target.attenuation*level,now,.075);
 loop.pan.pan.setTargetAtTime(target.pan,now,.1);
 // A tiny radio loudspeaker becomes increasingly muffled with distance.
 loop.low.frequency.setTargetAtTime(1750+1700*Math.sqrt(target.attenuation),now,.12);
}
// A single bounded positional native AudioBuffer loop, not a stream of
// individual chimes. Reuses existing SFX/master and soundtrack volume.
export function updateYardRadio(audio,game,active){
 if(!audio.ctx)return;
 const now=audio.ctx.currentTime,level=musicLevel(audio,now);
 const target=active&&audio.enabled&&audio.settings.master>0&&audio.settings.sfx>0&&level>0?audibleRadio(game,audio.listeners):null;
 if(!target||target.attenuation<.001){releaseYardRadio(audio);return;}
 if(audio.yardRadioTarget?.activity!==target.activity)releaseYardRadio(audio);
 audio.yardRadioTarget=target;
 if(audio.yardRadioLoop){adjust(audio,audio.yardRadioLoop,target,level);return;}
 if(audio.yardRadioPending||now<(audio.yardRadioFailedUntil||0))return;
 const token={activity:target.activity};audio.yardRadioPending=token;
 audio.buffer(CUES.yardRadio.files[0]).then(buffer=>{
  if(audio.yardRadioPending!==token)return;
  audio.yardRadioPending=null;const current=audio.yardRadioTarget;
  if(!buffer){audio.yardRadioFailedUntil=audio.ctx.currentTime+5;return;}
  if(!current||current.activity!==token.activity||!audio.enabled||!audio.settings.master||!audio.settings.sfx)return;
  const ctx=audio.ctx,source=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
  source.buffer=buffer;source.loop=true;high.type='highpass';high.frequency.value=110;low.type='lowpass';low.frequency.value=3450;
  gain.gain.value=0;source.connect(high);high.connect(low);low.connect(gain);gain.connect(pan);pan.connect(audio.buses.sfx);
  const loop={source,high,low,gain,pan};audio.yardRadioLoop=loop;
  source.onended=()=>{for(const n of [source,high,low,gain,pan])n.disconnect();if(audio.yardRadioLoop===loop)audio.yardRadioLoop=null;};
  source.start(0,Math.max(0,current.activity.age||0)%buffer.duration);
  adjust(audio,loop,current,musicLevel(audio,ctx.currentTime));
 }).catch(()=>{if(audio.yardRadioPending===token){audio.yardRadioPending=null;audio.yardRadioFailedUntil=audio.ctx.currentTime+5;}});
}
