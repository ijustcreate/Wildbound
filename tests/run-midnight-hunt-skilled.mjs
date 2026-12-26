import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {huntPilot,huntUpgrade,huntPressureUpgrade,huntFlameUpgrade} from './felix-arcade-survivor-skilled-pilot.mjs';
const seed=process.argv[2]===undefined?undefined:Number(process.argv[2]);
const g=createSurvivorGame({seed});g.start();
let last=-1,late=[],mid=0,dashes=0,seen=new Set(),levels=[],minHp=100;
for(let i=0;i<24000;i++){
 const s=g.inspect();for(const e of s.enemies)seen.add(e.id);
 if(s.state.mode==='upgrade'){let choice=(process.argv[3]==='pressure'?huntPressureUpgrade:process.argv[3]==='flame'?huntFlameUpgrade:huntUpgrade)(s);levels.push(s.state.choices[choice].id);g.chooseUpgrade(choice);continue;}
 if(s.state.mode!=='playing'||(process.argv[3]==='pressure'&&s.state.time>480.1))break;
 if(Math.floor(s.state.time)!==last){
  last=Math.floor(s.state.time);const cx=Math.max(0,Math.min(736,s.player.x-192)),cy=Math.max(0,Math.min(488,s.player.y-108));
  const n=s.enemies.filter(e=>e.x>=cx&&e.x<=cx+384&&e.y>=cy&&e.y<=cy+216).length;
  if(s.state.wave>=10)late.push(n);else if(s.state.wave>=3)mid=Math.max(mid,n);
  if(last%40===0)console.log(JSON.stringify({time:last,wave:s.state.wave,hp:s.state.hp,max:s.state.maxHp,kills:s.state.kills,weapons:s.state.weapons,visible:n}));
 }
 const m=huntPilot(s,s.state.time);if(m.secondary)dashes++;g.update(1/30,m);minHp=Math.min(minHp,s.state.hp);
}
console.log(JSON.stringify({state:g.getState(),seen:[...seen],dashes,mid,lateMax:Math.max(...late),lateAvg:late.reduce((a,b)=>a+b,0)/late.length,levels,minHp}));
