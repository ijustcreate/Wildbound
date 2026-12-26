// Small cached mono samples; dispatched and mixed by GameAudio's normal SFX bus.
const specs={
  slide:[.14,105,0],set:[.16,152,0],take:[.18,114,0],
  march:[.19,69,0],charge:[.24,82,0],cast:[.27,268,1],
  spellHit:[.3,340,1],clash:[.24,110,0],rise:[.36,379,1],
  greet:[.32,431,1],formation:[.29,128,0],check:[.26,390,1]
};
const cues=Object.fromEntries(Object.keys(specs).map(key=>[key,Object.freeze({
  key:'chess-'+key,synthesis:'chess-'+key,group:'chess',bus:'sfx',spatial:false,
  gain:key==='march'?.16:.24,polyphony:3,cooldown:95,priority:38,maxDuration:.4
})]));
export function synthesizeChess(context,name){
  const key=name.slice(6),spec=specs[key];
  if(!spec)return null;
  const [length,hz,magic]=spec, rate=context.sampleRate;
  const buffer=context.createBuffer(1,Math.ceil(rate*length),rate), out=buffer.getChannelData(0);
  let seed=439807|0,low=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate,p=t/length;
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const noise=(seed>>>0)/2147483648-1;
    low+=(noise-low)*.19;
    const phase=2*Math.PI*t*hz;
    const shape=Math.sin(phase)+.23*Math.sin(phase*(magic?1.503:2.87))+.12*Math.sin(phase*(magic?2.011:4.24));
    const soft=Math.min(1,t*(magic?130:450),(length-t)*60)*Math.exp(-p*(magic?3.4:5.2));
    let sound=shape*(magic?.34:.44);
    if(magic)sound+=.23*Math.sin(phase*(1.994+p*.17))*Math.sin(Math.PI*p);
    else sound+=(key==='slide'?.48:.23)*low+.07*noise*Math.exp(-t*60);
    if(key==='formation'||key==='charge')sound*=.65+.35*Math.cos(p*Math.PI*6);
    if(key==='take')sound+=.21*Math.sin(phase*.64)*Math.exp(-Math.abs(t-.044)*49);
    out[i]=soft*sound;
  }
  return buffer;
}

export function chessMoveCues(m){
  if(!m.wizard)return [[0,'slide'],[m.duration,m.capture?'take':'set']];
  const out=[[0,m.cast?'cast':m.charge?'charge':'march']];
  if(m.capture){
    out.push([m.hit,m.cast?'spellHit':'clash']);
    out.push([m.occupy,'rise']);
  }
  out.push([m.duration,/[\x2b#]$/.test(m.notation??'')?'check':'set']);
  return out;
}

const introCues=[[0,'march'],[580,'greet'],[1370,'formation']];
const sequences=new WeakMap();
export function tickChessAudio(audio,motion,ceremony,now){
  if(!audio?.play)return;
  const source=motion??ceremony;
  if(!source)return;
  const age=now-source.started;
  let seq=sequences.get(source);
  if(!seq){
    seq={at:0,marks:motion?chessMoveCues(motion):introCues};
    sequences.set(source,seq);
  }
  // Consume stale steps without replaying them if a device stalls or tab resumes.
  for(;seq.at<seq.marks.length;seq.at++){
    const [at,key]=seq.marks[seq.at];
    if(age<at)break;
    if(age-at<165)audio.play(cues[key]);
  }
}
