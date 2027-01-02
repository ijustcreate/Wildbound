// Ordinary cars retain their existing physical conversion; the time car's
// special crossing follows the new displayed instrument calibration.
export const CAR_SPEED_PER_MPH=2.5;
export const DISPLAY_SPEED_PER_MPH=CAR_SPEED_PER_MPH*2;
export const TIME_CROSSING_SPEED=88*DISPLAY_SPEED_PER_MPH;
export const TIME_CAR_MAX_SPEED=112*DISPLAY_SPEED_PER_MPH;
// Progressively smaller tractive reserve, not a timed lock or fake speed readout.
// The closely spaced final mph take sustained power while leaving real 88 reachable.
const knots=[[0,1],[60,1],[66,.87],[74,.63],[79,.47],[82,.35],[84,.27],[85,.22],[86,.19],[87,.155],[88,.135],[90,.50],[92,1]];
export function timeBarrierForce(speed){
 const mph=speed/DISPLAY_SPEED_PER_MPH;
 if(mph<=60)return 1;
 for(let i=1;i<knots.length;i++){
  const [end,limit]=knots[i];if(mph>end)continue;
  const [start,base]=knots[i-1],t=(mph-start)/(end-start);
  return base+(limit-base)*t;
 }
 return knots.at(-1)[1];
}
const blank=Object.freeze({flux:0,heat:0,phase:0});
const visuals=new WeakMap();
const clamp01=x=>Math.max(0,Math.min(1,x));
export const timeBarrierVisual=v=>visuals.get(v)||blank;
export function tickTimeBarrierVisual(v,dt){
 if(v.kind!=='time-machine')return;
 const mph=(v.speed||0)/DISPLAY_SPEED_PER_MPH;
 const pushing=!v.submerging&&!(v.sink>0)&&!v.braking&&v.throttle>0;
 const flux=pushing&&mph>=84?.24+.76*clamp01((mph-84)/4):0;
 const heat=pushing&&mph>=86?.28+.72*clamp01((mph-86)/2):0;
 let state=visuals.get(v);
 // Nothing is allocated or animated on ordinary trips or parked cars.
 if(!state){if(!flux)return;state={flux:0,heat:0,phase:0};visuals.set(v,state);}
 const ease=(from,target)=>target+(from-target)*Math.exp(-dt/(target>from?.095:.18));
 state.flux=ease(state.flux,flux);state.heat=ease(state.heat,heat);
 state.phase=(state.phase+dt*(1.7+state.flux*2.3))%1;
 if(!flux&&!heat&&state.flux<.008&&state.heat<.008)visuals.delete(v);
}
