import {paidArcadeStart} from './felix-arcade-credit.mjs';
// Only games with a tested same-run recovery adapter are eligible for a
// new paid credit; physical, competitive and score-only cabinets keep their
// own result/credit flow. This list is intentionally explicit.
export const ARCADE_RESULT_GAMES=Object.freeze(['sky-squadron','ember-vanguard','star-runner','ironwood-siege','bubble-burrow','burrow-blitz','midnight-hunt','ghost-maze','frog-crossing']);
export const ARCADE_CONTINUE_SECONDS=10;
const terminal=m=>m==='won'||m==='lost';
export function observeArcadeResult(owner,gameId,model,engine){
 if(!ARCADE_RESULT_GAMES.includes(gameId)||!terminal(model.mode)){owner.result=null;return null;}
 if(owner.result?.mode===model.mode)return owner.result;
 return owner.result={mode:model.mode,payable:model.mode==='lost'&&typeof engine.continueRun==='function',remaining:ARCADE_CONTINUE_SECONDS,ending:false,busy:false,model:{...model}};
}
export function arcadeResultPending(owner){return !!owner.result?.payable&&!owner.result.ending&&owner.result.remaining>0;}
export function expireArcadeResult(owner,dt,finish){
 const r=owner.result;if(!r?.payable||r.busy||r.ending)return false;
 r.remaining=Math.max(0,r.remaining-Math.min(.10,Math.max(0,Number(dt)||0)));
 if(r.remaining>0){refreshArcadeResult(owner);return false;}
 r.ending=true;finish();return true;
}
export function payArcadeContinuation(owner,world,player,onDenied=()=>{},onPaid=()=>{}){
 const r=owner.result,engine=owner.engine;if(!arcadeResultPending(owner)||r.busy||engine?.getState()?.mode!=='lost'||typeof engine.continueRun!=='function')return false;
 r.busy=true;
 try{return paidArcadeStart(world,player,()=>{
  // Do not allocate a new run ID or save slot; all persistent stats remain
  // with the same started run. Engine continuation must be synchronous.
  return engine.continueRun()!==false&&engine.getState().mode==='playing';
 },{onDenied,onPaid});}finally{r.busy=false;}
}
export function arcadeResultStats(m){
 const out=[],num=(label,n)=>{if(Number.isFinite(n)&&n>=0)out.push([label,Math.floor(n).toLocaleString('en-US')]);};
 num('Score',m.score);num('Best',Math.max(m.score||0,m.highScore||0));
 const stage=m.stage??m.level??m.wave;if(Number.isFinite(stage)&&stage>0)out.push([m.wave!==undefined&&m.stage===undefined&&m.level===undefined?'Wave':'Stage',String(stage)+(m.totalStages?'/'+m.totalStages:'')]);
 num('Defeated',m.kills);
 if(Number.isFinite(m.time)&&m.time>=0){const t=Math.floor(m.time);out.push(['Time',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')]);}
 if(Number.isFinite(m.groundKills))num('Ground',m.groundKills);else if(Number.isFinite(m.lives))num('Lives',m.lives);if(Number.isFinite(m.relics))num('Relics',m.relics);
 return out.slice(0,6);
}
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
export function mountArcadeResult(owner,menu,{ack,insert,end,device}){
 const r=owner.result;if(!r)return false;
 menu.classList.add('cab-results-visible');menu.style.pointerEvents='auto';menu.hidden=false;
 const card=el('section','cab-results-card');card.dataset.result=r.mode;
 card.append(el('h2','cab-results-heading',r.mode==='won'?'VICTORY':'GAME OVER'));
 const stats=el('dl','cab-results-stats');
 for(const [k,v] of arcadeResultStats(r.model)){const item=el('div','cab-results-stat');item.append(el('dt','',k),el('dd','',v));stats.append(item);}
 card.append(stats);
 const action=el('div','cab-results-actions');
 const b=(cls,label,cb)=>{const x=el('button',cls,label);x.type='button';x.addEventListener('click',cb);return x;};
 if(r.payable){
  const clock=el('div','cab-results-clock',String(Math.ceil(r.remaining)));clock.setAttribute('role','timer');clock.setAttribute('aria-label','Seconds remaining to continue');owner.resultClock=clock;
  const credit=el('div','cab-results-credit','INSERT 1 GOLD');credit.setAttribute('aria-live','polite');owner.resultNotice=credit;
  card.append(clock,credit);action.append(b('cab-result-primary','CONTINUE · 1 GOLD',insert),b('cab-result-end','END RUN',end));
  card.append(el('p','cab-results-hint',device?.startsWith('pad:')?'SELECT / START · INSERT CREDIT':'P / COIN · INSERT CREDIT'));
 }else action.append(b('cab-result-primary',r.mode==='won'?'CONTINUE':'RETURN TO TITLE',ack));
 card.append(action);menu.append(card);return true;
}
export function refreshArcadeResult(owner){
 if(owner.resultClock?.isConnected&&owner.result){const next=String(Math.ceil(owner.result.remaining));if(owner.resultClock.textContent!==next)owner.resultClock.textContent=next;}
}
