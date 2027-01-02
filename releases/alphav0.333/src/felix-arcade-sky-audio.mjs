const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
// Original short non-musical foley. Planes use a mechanical crack, propeller
// flutter, metallic impacts and combustion. Dragons use noisy breath,
// leathery wings, bow-like twangs, ash, crystal and throaty creature calls.
const plane={
 fire:[.075,170,72,.09,'crack'], 'secondary-fire':[.065,320,96,.065,'crack'], 'wing-fire':[.105,120,57,.08,'crack'],
 bomb:[.18,240,75,.07,'air'], 'bomb-impact':[.31,98,30,.13,'blast'], 'ground-fire':[.105,180,62,.06,'crack'],
 'surface-down':[.38,115,35,.12,'blast'], explosion:[.27,133,38,.13,'blast'], crash:[.46,155,29,.14,'blast'],
 hit:[.125,720,185,.105,'metal'], roll:[.26,125,63,.08,'prop'], power:[.18,550,750,.08,'metal'],
 launch:[.38,62,156,.10,'prop'], boss:[.44,71,45,.095,'prop'], 'boss-phase':[.41,88,135,.11,'prop'], 'boss-down':[.68,104,27,.16,'blast'],clear:[.31,350,565,.09,'metal'],
 flight:[.42,69,88,.038,'prop'], 'water-splash':[.32,100,38,.11,'water'], 'bomb-dry':[.15,120,45,.07,'dust'], 'shield-block':[.12,810,340,.075,'metal'], 'shield-break':[.32,440,85,.12,'blast'], 'carrier-launch':[.28,55,175,.09,'prop'], 'carrier-warning':[.24,320,175,.08,'metal'], 'carrier-open':[.29,160,48,.09,'metal']
};
const dragon={
 fire:[.12,110,58,.09,'breath'], 'secondary-fire':[.095,460,130,.075,'bow'], 'wing-fire':[.135,180,72,.08,'magic'],
 bomb:[.19,220,85,.07,'wing'], 'bomb-impact':[.30,95,38,.12,'ash'], 'ground-fire':[.13,290,100,.065,'bow'],
 'surface-down':[.35,160,39,.12,'ash'], explosion:[.27,105,52,.125,'roar'], crash:[.45,155,31,.14,'roar'],
 hit:[.14,250,80,.10,'thud'], roll:[.30,90,51,.08,'wing'], power:[.22,630,920,.085,'magic'],
 launch:[.39,104,72,.09,'wing'], boss:[.5,92,45,.11,'roar'], 'boss-phase':[.43,73,122,.12,'roar'], 'boss-down':[.67,115,30,.15,'roar'],clear:[.32,420,780,.09,'magic'],
 flight:[.30,80,50,.038,'wing'], 'water-splash':[.35,92,35,.11,'water'], 'bomb-dry':[.18,96,43,.07,'dust'], 'shield-block':[.13,700,325,.075,'magic'], 'shield-break':[.32,505,105,.12,'magic'], 'carrier-launch':[.32,100,61,.09,'wing'], 'carrier-warning':[.25,95,140,.08,'roar'], 'carrier-open':[.28,200,72,.09,'thud']
};
export const SKY_SKIN_CUES=Object.freeze(Object.fromEntries(Object.entries({plane,dragon}).flatMap(([skin,dict])=>Object.entries(dict).map(([id,[dur,from,to,gain,kind]])=>['sky-'+skin+'-'+id,Object.freeze([dur,from,to,.5,gain,kind])]))));
export const SKY_SKIN_RATE=Object.freeze(Object.fromEntries(Object.keys(SKY_SKIN_CUES).map(id=>[id,id.endsWith('-flight')?1.35:id.endsWith('-fire')?.085:id.endsWith('-hit')?.115:.10])));
export function skySkinCue(id,theme='dragons'){
 if(typeof id!=='string'||!id.startsWith('sky-'))return null;
 const mapped='sky-'+(theme==='planes'?'plane':'dragon')+'-'+id.slice(4);
 return Object.hasOwn(SKY_SKIN_CUES,mapped)?mapped:null;
}
export function skySkinSoundBuffer(ctx,id){
 const recipe=SKY_SKIN_CUES[id];if(!recipe)return null;
 const [duration,start,end,,,kind]=recipe,rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 const coef=hz=>1-Math.exp(-TAU*hz/rate),low=coef(190),mid=coef(1550),high=coef(5600);
 let seed=id.startsWith('sky-plane')?0x752617ad:0x4a973bc1,lo=0,mi=0,hi=0,phase=0,peak=0;
 for(const ch of id)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;
  lo+=low*(n-lo);mi+=mid*(n-mi);hi+=high*(n-hi);
  const body=mi-lo,hiss=hi-mi,edge=n-hi,hz=start*Math.pow(end/start,q);phase+=TAU*hz/rate;
  const tone=Math.sin(phase),fade=clamp((duration-t)/.018),on=clamp(t/.003),burst=Math.exp(-q*5.1),swell=Math.sin(Math.PI*q)**.83;let v=0;
  switch(kind){
   case 'crack':v=burst*(.34*tone+.28*lo+1.8*body+.90*hiss+.30*edge);break;
   case 'prop':{const blade=.53+.47*Math.sin(phase*.48)**2;v=swell*blade*(.51*tone+.22*Math.sin(phase*2)+lo*1.1+body*.42);break;}
   case 'metal':v=Math.exp(-q*3.3)*(.52*tone+.26*Math.sin(phase*1.71)+.15*Math.sin(phase*2.69)+body*.25+hiss*.48);break;
   case 'air':v=swell*(.11*tone+body*.75+hiss*1.1);break;
   case 'blast':v=Math.exp(-q*10)*(hiss*.9+edge*.35)+Math.exp(-q*2.6)*(lo*1.7+tone*.26+body*.9);break;
   case 'wing':{const stroke=Math.sin(Math.PI*q)**(id.endsWith('-roll')?.65:1.15);v=stroke*(lo*.95+body*.90+hiss*(id.endsWith('-roll')?.75:.43))+Math.exp(-q*7)*lo*.9;break;}
   case 'breath':v=swell*(.18*tone+body*1.55+hiss*.87+lo*.5)*( .76+.24*Math.sin(TAU*t*29));break;
   case 'bow':v=burst*(.44*tone+.2*Math.sin(phase*2.83)+hiss*.68)+swell*body*.4;break;
   case 'magic':v=swell*(tone*.48+Math.sin(phase*2.21)*.16+Math.sin(phase*.71)*.21+hiss*.23);break;
   case 'thud':v=burst*(.26*tone+lo*1.35+body*.72);break;
   case 'ash':v=burst*(lo*1.1+body*.92)+Math.exp(-q*2.5)*(hiss*.71+edge*.18)*(.55+.45*Math.sin(TAU*t*31)**2);break;
   case 'water':{const slap=Math.exp(-q*7),wash=Math.exp(-q*2.8)*clamp(t/.025);let drops=0;for(const at of [.048,.092,.153,.217])if(t>=at)drops+=Math.exp(-(t-at)/.019)*clamp((t-at)/.003);v=slap*(body*.9+hiss*.7)+wash*(body*.4+hiss*.5)+drops*(hiss*.65+edge*.12);break;}
   case 'dust':v=burst*(lo*.75+body*.7)+Math.exp(-q*2.7)*hiss*.38;break;
   case 'roar':v=swell*(.22*tone+.14*Math.sin(phase*2.08)+lo*.80+body*1.20+hiss*.32)*(.72+.28*Math.sin(phase*.39));break;
  }
  a[i]=v*on*fade;peak=Math.max(peak,Math.abs(a[i]));
 }
 const gain=.69/Math.max(.001,peak);for(let i=0;i<a.length;i++)a[i]*=gain;return b;
}
