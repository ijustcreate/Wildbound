export const TICK_TOCK_CLOCK='tick_tock_clock';
export const HOOK_SHRIVELED_HAND='hook_shriveled_hand';

const clocks=new WeakMap();
const ownsClock=p=>p.inventory?.some(item=>item?.type===TICK_TOCK_CLOCK&&item.qty>0);

export function windTickTockClock(g,p,now=Date.now()){
 if(!ownsClock(p))return false;
 clocks.set(p,{ends:now+60000,next:now});
 if(p.ui)p.ui.notice='Tick-Tock clock wound for 1 minute.';
 return true;
}

export function activeTickTockClock(p,now=Date.now()){
 return clocks.get(p)?.ends>now&&ownsClock(p);
}

export function tickPocketClocks(g,now=Date.now()){
 for(const p of g.players){
  const clock=clocks.get(p);
  if(!clock)continue;
  if(!ownsClock(p)){clocks.delete(p);continue;}
  if(now>=clock.ends){
   clocks.delete(p);
   g.onSound?.('tickTockAlarm',p);
   continue;
  }
  if(now<clock.next)continue;
  const beat=Math.floor((now-(clock.ends-60000))/500);
  g.onSound?.(beat%2?'pocketClockTock':'pocketClockTick',p);
  clock.next=clock.ends-60000+(beat+1)*500;
 }
}
