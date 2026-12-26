// Lower only the visual refresh rate of non-interactive background idles.
// The actor's real position, collision, state, speech and combat are untouched.
// The three sisters collide in the fallback hash. Give each stationary
// resident an equal share of the half-second refresh cycle.
const cast=['talia','archer','ventress','daka','talzin','merrin','aktropaw','klothow','lakesis'];
const phases=new Map(cast.map((id,i)=>[id,i/cast.length]));
function fallbackPhase(id){
 let hash=0;
 for(const ch of String(id))hash=(hash*31+ch.charCodeAt(0))>>>0;
 return (hash%23)/23;
}
export function idleResidentTime(time,id,reduce){
 if(!reduce||!Number.isFinite(time)||time<0)return time;
 const period=.5;
 const offset=(phases.get(id)??fallbackPhase(id))*period;
 return Math.max(0,Math.floor((time+offset)/period)*period-offset);
}
