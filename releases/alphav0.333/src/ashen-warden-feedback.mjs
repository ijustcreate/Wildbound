import {calibratedBossConfig,bossChallengeTier,bossChallengeLabel,recordBossChallengeFeedback} from './boss-challenge-calibration.mjs';
export const ASHEN_FEEDBACK_KEY='ashen-warden';
export const ASHEN_COMPONENTS=Object.freeze({
 steel:{label:'Sword attacks',moves:['lunge','combo','sweep']},
 ground:{label:'Ground shockwaves',moves:['slam','ring','cross']},
 magic:{label:'Spells and hazards',moves:['rain','smoke']}
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const localTier=v=>clamp(Number.isFinite(Number(v))?Math.trunc(Number(v)):0,-2,2);
const delta=c=>c==='easy'?1:c==='hard'?-1:c==='right'?0:null;
const valid=key=>/^phase:[1-8]$/.test(key)||Object.hasOwn(ASHEN_COMPONENTS,key);
const category=move=>Object.keys(ASHEN_COMPONENTS).find(k=>ASHEN_COMPONENTS[k].moves.includes(move));
export function ashenPreferences(p){
 const raw=p?.field?.ashenWardenCalibration?.levels;
 return Object.fromEntries(Object.entries(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}).filter(([k])=>valid(k)).map(([k,v])=>[k,localTier(v)]));
}
export function recordAshenComponent(p,key,choice){
 if(!p||!valid(key)||delta(choice)===null)return null;
 const levels=ashenPreferences(p),old=levels[key]||0,next=localTier(old+delta(choice));levels[key]=next;
 (p.field??={}).ashenWardenCalibration={version:1,levels};
 return {tier:next,changed:next!==old,atLimit:next===old&&delta(choice)!==0};
}
export function resetAshenPreferences(p){
 const field=p.field??={};if(field.bossChallengeTiers&&typeof field.bossChallengeTiers==='object')delete field.bossChallengeTiers[ASHEN_FEEDBACK_KEY];
 delete field.ashenWardenCalibration;
}
export function ashenRoundConfig(base,global,tuning,skills){
 const cfg=calibratedBossConfig(base,global,{skills});
 cfg.phaseHp=cfg.phaseHp.map((hp,i)=>Math.max(1,Math.round(hp*(1+.10*localTier(tuning['phase:'+(i+1)])))));
 cfg.phaseTuning=cfg.phaseHp.map((_,i)=>localTier(tuning['phase:'+(i+1)]));
 cfg.componentTuning=Object.fromEntries(Object.keys(ASHEN_COMPONENTS).map(k=>[k,localTier(tuning[k])]));
 return cfg;
}
export function ashenPhaseConfig(round,phase){
 const p=round.phaseTuning[phase-1]||0,scale=(name)=>round.componentTuning[category(name)]||0;
 const damage={},windup={},recovery={};
 for(const name of Object.keys(round.windup)){
  const c=scale(name),t=clamp(p+c,-3,3);
  damage[name]=round.damage[name]*clamp(1+.055*t,.8,1.2);
  windup[name]=Math.max(name==='retreat'?.18:.38,round.windup[name]/(1+.055*t));
  recovery[name]=Math.max(name==='retreat'?.15:.38,round.recovery[name]/(1+.065*t));
 }
 return {...round,damage,windup,recovery,walkSpeed:round.walkSpeed*(1+.035*p),lungeSpeed:round.lungeSpeed*(1+.035*p),comboTellScale:1/(1+.055*clamp(p+scale('combo'),-3,3))};
}
export function ashenTelemetry(){return {phases:{},components:{},seconds:0,attempts:0,hits:0,evaded:0,damageTaken:0,counters:0,damageDealt:0,lowestHpRatio:1};}
const record=(container,key)=>container[key]??={seconds:0,attempts:0,hits:0,evaded:0,damageTaken:0,counters:0,damageDealt:0};
export function ashenObserve(s,event,amount=0,move=s.move?.name){
 const t=s.telemetry;if(!t)return;const a=record(t.phases,'phase:'+s.phase),key=category(move),b=key?record(t.components,key):null;
 for(const x of [a,b,t])if(x&&Object.hasOwn(x,event))x[event]+=amount;
}
const rateChoices=prefix=>[{label:'Just right · keep',action:prefix+'right'},{label:'Too easy · harder',action:prefix+'easy'},{label:'Too hard · gentler',action:prefix+'hard'}];
export function ashenFeedbackView(ui,pending,npc,p,names){
 const t=pending.telemetry||ashenTelemetry(),levels=ashenPreferences(p),page=ui.ashenFeedbackPage||'overall';
 const phaseKeys=Object.keys(t.phases).filter(k=>t.phases[k].seconds>0||t.phases[k].attempts>0);
 const componentKeys=Object.keys(t.components).filter(k=>t.components[k].attempts>0);
 const label=k=>k.startsWith('phase:')?names[Number(k.slice(6))-1]||k:ASHEN_COMPONENTS[k]?.label||k;
 const stats=k=>t.phases[k]||t.components[k]||{};
 if(page==='reset')return {npc,text:'Reset only this explorer’s Ashen Warden calibration? No other boss or progress changes.',choices:[{label:'Keep my settings',action:'ashen-detail:overall'},{label:'Reset to Standard',action:'ashen-detail:reset-confirm'}]};
 if(page==='parts'){
  const keys=[...phaseKeys,...componentKeys],offset=clamp(ui.ashenFeedbackOffset||0,0,Math.max(0,keys.length-1));
  return {npc,text:'Choose any part you actually faced. Changes affect your NEXT duel only. You can rate more than one, or finish.',choices:[...keys.slice(offset,offset+3).map(k=>({label:label(k)+(levels[k]?' ('+(levels[k]>0?'+':'')+levels[k]+')':''),action:'ashen-detail:part:'+k})),...(offset+3<keys.length?[{label:'More parts',action:'ashen-detail:more'}]:offset>0?[{label:'First parts',action:'ashen-detail:first'}]:[]),{label:'Done',action:'ashen-detail:done'}]};
 }
 if(page==='part'){
  const k=ui.ashenFeedbackPart,st=stats(k);
  return {npc,text:label(k)+': '+Math.round(st.seconds||0)+'s, '+(st.attempts||0)+' patterns, '+(st.hits||0)+' hits taken, '+(st.evaded||0)+' evasions, '+(st.counters||0)+' counters. Rate what felt fair; this is not an automatic score.',choices:[...rateChoices('ashen-part:'),{label:'Back to parts',action:'ashen-detail:parts'}]};
 }
 const verdict=pending.won?'All stances cleared':'Defeated at '+(names[pending.phase-1]||'stance '+pending.phase);
 const toughest=componentKeys.slice().sort((a,b)=>(t.components[b].hits||0)-(t.components[a].hits||0))[0];
 const hint=toughest&&t.components[toughest].hits>=2?'Most hits: '+label(toughest)+'. You can tune just that part.':pending.won?'Keep this if it felt demanding but fair.':'Tune the phase or attack that felt unfair.';
 return {npc,text:verdict+'. '+Math.round(t.seconds)+'s active · '+t.hits+' hits · '+t.counters+' counters · lowest '+Math.round((t.lowestHpRatio??1)*100)+'% health. '+hint+' Next duel is '+bossChallengeLabel(bossChallengeTier(p,ASHEN_FEEDBACK_KEY))+'.',choices:[...rateChoices('ashen-feedback:'),{label:'Tune individual parts',action:'ashen-detail:parts'},{label:'Skip / keep settings',action:'ashen-detail:done'},{label:'Reset calibration',action:'ashen-detail:reset'}]};
}
export function ashenFeedbackAction(ui,pending,p,action,names){
 const page=ui.ashenFeedbackPage||'overall',t=pending.telemetry||ashenTelemetry();
 const key=ui.ashenFeedbackPart;
 if(action==='close'||action==='ashen-detail:done')return {done:true};
 if(action?.startsWith('ashen-feedback:')&&page==='overall'){
  const choice=action.slice(15);if(delta(choice)===null)return null;return {done:true,changed:recordBossChallengeFeedback(p,ASHEN_FEEDBACK_KEY,choice)};
 }
 if(action?.startsWith('ashen-part:')&&page==='part'&&valid(key)){
  const choice=action.slice(11);if(delta(choice)===null)return null;
  const changed=recordAshenComponent(p,key,choice);Object.assign(ui,{ashenFeedbackPage:'parts',index:0});return {changed};
 }
 if(!action?.startsWith('ashen-detail:'))return null;
 const cmd=action.slice(13);
 if(cmd==='reset-confirm'&&page==='reset'){resetAshenPreferences(p);return {done:true,changed:true};}
 if(['overall','parts','reset'].includes(cmd)){Object.assign(ui,{ashenFeedbackPage:cmd,index:0});return {};}
 if(page==='parts'&&cmd==='more'){ui.ashenFeedbackOffset=(ui.ashenFeedbackOffset||0)+3;ui.index=0;return {};}
 if(page==='parts'&&cmd==='first'){ui.ashenFeedbackOffset=0;ui.index=0;return {};}
 if(page==='parts'&&cmd.startsWith('part:')){
  const k=cmd.slice(5),st=t.phases[k]||t.components[k];if(!valid(k)||!st||!(st.seconds||st.attempts))return null;
  Object.assign(ui,{ashenFeedbackPage:'part',ashenFeedbackPart:k,index:0});return {};
 }
 return null;
}
