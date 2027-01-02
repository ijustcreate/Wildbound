import {createPinballPhysics,PINBALL_TABLES} from './felix-arcade-pinball-physics.mjs';
import {drawPinballTitle,drawPinballPlay} from './felix-arcade-pinball-art.mjs';
const STEP=1/120,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createPinballGame({theme='west',canvas=null,highScore=0,onStateChange=()=>{},onSound=()=>{}}={}){
 const layout=PINBALL_TABLES[theme];if(!layout)throw Error('Unknown pinball theme');
 let ctx=canvas?.getContext?.('2d')||null,mode='title',physics=null,best=Math.max(0,Math.floor(highScore)||0),ballsLeft=3,t=0,acc=0,charge=0,priorDown=false,notice='',noticeUntil=0,disposed=false,lastScore=0,nudgeCd=0,oldNudge=0,drainDelay=0,pendingLeft=false,pendingRight=false,controllerLayout=false;
 if(canvas){canvas.width=384;canvas.height=216;}
 const sound=id=>{try{onSound(id)}catch{}};
 function event(e){sound('pinball-'+e.type);
  if(e.type==='bonus'){notice=layout.bonus+'!';noticeUntil=t+2;}
  else if(e.type==='route'){notice=layout.ramp+' +1000';noticeUntil=t+1.7;}
 }
 function getState(){const score=physics?.getScore()||0;return {mode,score,highScore:Math.max(best,score),title:layout.title,balls:ballsLeft,startLabel:'NEW GAME',resultTitle:'BALLS LOST',resultAction:'PLAY AGAIN',stage:1,level:1};}
 function notify(){let state=getState();try{onStateChange(state)}catch{}return state;}
 function restart(){if(disposed)return false;best=Math.max(best,getState().score);physics=createPinballPhysics(theme,{onEvent:event});physics.serve();mode='playing';ballsLeft=3;t=0;acc=0;charge=0;priorDown=false;notice='HOLD DOWN TO LAUNCH';noticeUntil=3;lastScore=0;drainDelay=0;nudgeCd=0;oldNudge=0;pendingLeft=false;pendingRight=false;sound('pinball-ready');notify();return true}
 function start(){return mode==='title'&&restart()}
 function setPaused(v){if(disposed)return false;if(v&&mode==='playing'){mode='paused';priorDown=false;charge=0;pendingLeft=false;pendingRight=false;sound('pinball-stop')}else if(!v&&mode==='paused')mode='playing';return notify()}
 function update(dt=0,input={}){
  if(disposed)return getState();dt=clamp(Number(dt)||0,0,.10);
  if(mode==='title'){t+=dt;return getState()}if(mode!=='playing')return getState();
  t+=dt;const down=Number(input.y)>.48;const left=!!(input.fire||input.action)||Number(input.x)<-.48,right=!!input.secondary||Number(input.x)>.48;
  if(physics.hasWaiting()){if(down)charge=clamp(charge+dt/.85,.12,1);else if(priorDown){physics.launch(Math.max(.35,charge));charge=0;notice='';}}
  priorDown=down;nudgeCd=Math.max(0,nudgeCd-dt);const nudge=Number(input.y)<-.65?1:0;const kick=nudge&&!oldNudge&&nudgeCd<=0;if(kick){nudgeCd=.8;sound('pinball-sling')}oldNudge=nudge;
  // A press arriving during a substep-sized update must not vanish. The
  // physics coil then completes its minimum stroke even on a one-frame tap.
  pendingLeft||=left;pendingRight||=right;
  acc+=dt;let first=true;while(acc+1e-8>=STEP){physics.step({left:left||pendingLeft,right:right||pendingRight,nudge:kick&&first?1:0});pendingLeft=false;pendingRight=false;first=false;acc-=STEP}
  const score=physics.getScore();if(score!==lastScore){lastScore=score;best=Math.max(best,score);notify();}
  if(!physics.ballCount()){
   if(!drainDelay){ballsLeft--;drainDelay=.65;charge=0;priorDown=false;notice='BALL LOST';noticeUntil=t+.65}
   drainDelay=Math.max(.00001,drainDelay-dt);if(drainDelay<=.00001){if(!ballsLeft){mode='lost';notice='';notify();return getState()}physics.serve();drainDelay=0;notice='HOLD DOWN TO LAUNCH';noticeUntil=t+3;notify();}
  }else drainDelay=0;
  return getState()
 }
 function draw(){if(!ctx||disposed)return false;ctx.imageSmoothingEnabled=false;if(mode==='title')drawPinballTitle(ctx,theme,t);else if(physics)drawPinballPlay(ctx,theme,{mode,t,physics:physics.inspect(),score:getState().score,best,ballsLeft,charge,controllerLayout,notice:t<noticeUntil?notice:''});return true}
 function dispose(){disposed=true;ctx=null;physics=null;sound('pinball-stop');return true}
 return Object.freeze({getState,start,restart,setPaused,update,draw,dispose,setControlLayout:device=>{controllerLayout=String(device).startsWith('pad:');},inspect:()=>({mode,theme,ballsLeft,charge,physics:physics?.inspect()??null})});
}
export const createWildWestPinballGame=options=>createPinballGame({...options,theme:'west'});
export const createJungleTemplePinballGame=options=>createPinballGame({...options,theme:'jungle'});
