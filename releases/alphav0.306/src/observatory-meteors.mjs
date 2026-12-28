import {showerTreeTop} from './observatory-horizon-art.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {clipUnitLensSegment} from './observatory-raster-clip.mjs';

// The expedition clock survives saves and stops when the game is not running.
const duration=300, interval=1080;
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
export function observatoryWeather(t){
 if(!t)return null;
 const q=t.observatoryMeteors??={epoch:t.time+8,seed:Math.floor(Math.random()*100000),observers:{}};
 const elapsed=t.time-q.epoch,cycle=Math.floor(elapsed/interval),age=elapsed-cycle*interval;
 return {q,age,cycle,active:elapsed>=0&&age<duration,az:Math.round(350+noise(q.seed+cycle)*20)%360};
}
export function meteorStage(t,p){return t?.observatoryMeteors?.observers?.[p.id]||'';}
export function witnessMeteor(g,p){
 const w=observatoryWeather(g.trainTest);
 if(!w?.active||w.age<duration-.55||meteorStage(g.trainTest,p))return false;
 w.q.observers[p.id]='witness';w.q.impact=true;
 g.message?.('A gold streak struck the beach below Hogwarts. Tell Professor Sinistra.');g.persist?.();return true;
}
export function meteorFrame(t,sky){
 const w=observatoryWeather(t);if(!w)return null;
 const {q,age,az,cycle,active}=w;
 if(active&&age>=duration-3){
  const progress=Math.min(1,(age-duration+3)/2.45),tree=showerTreeTop(sky,az);
  return {az:tree.az-12*(1-progress),alt:tree.alt+.35+32*(1-progress),dx:2.6,dy:-7,final:true,impact:progress===1};
 }
 const clock=active?age:t.time,spacing=active?2.4:12;
 const slot=Math.floor(clock/spacing),seed=q.seed+slot*19+cycle*309;
 const u=(clock%spacing-noise(seed)*spacing*.45)/(.5+noise(seed+1)*.55);
 if(u<0||u>1)return null;
 const bearing=active?az-14+noise(seed+2)*28:noise(seed+2)*360;
 const elevation=active?18+noise(seed+3)*22:17+noise(seed+3)*58;
 const drift=(noise(seed+4)-.5)*22;
 return {az:bearing+drift*u,alt:elevation-u*10,dx:drift*.24,dy:-2.4,final:false};
}
export function drawMeteor(c,meteor,camera,m,r){
 if(!meteor)return false;
 const tip=camera.project(meteor),tail=camera.project({az:meteor.az-meteor.dx,alt:meteor.alt-meteor.dy});
 if(!tip||!tail||Math.hypot(tip.x,tip.y)>.985)return false;
 const b={x:m+r*tip.x,y:m+r*tip.y},outer=clipUnitLensSegment(tail,tip),core=clipUnitLensSegment({x:tail.x*.36+tip.x*.64,y:tail.y*.36+tip.y*.64},tip);
 const screen=p=>({x:m+r*p.x,y:m+r*p.y});
 if(outer)pixelLine(c,...outer.map(screen),meteor.final?'#b97d68':'#809ab6',meteor.final?3:1);
 if(core)pixelLine(c,...core.map(screen),meteor.final?'#ffe7a1':'#e6f5ff',meteor.final?3:1);
 c.fillStyle='#fff8da';c.fillRect(Math.round(b.x)-1,Math.round(b.y)-1,meteor.final?4:2,meteor.final?4:2);
 if(meteor.impact){
  const x=Math.round(b.x),y=Math.round(b.y);
  c.fillStyle='#ffe8b1';c.fillRect(x-5,y,11,1);c.fillRect(x,y-5,1,9);
 }
 return !!meteor.impact;
}

