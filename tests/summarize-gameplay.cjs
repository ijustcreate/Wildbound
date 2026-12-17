/** Read one or more gameplay-fps JSON files. No game launch or profile access. */
const fs=require('node:fs'),path=require('node:path');
function analyze(r){
 if(r.error)throw Error(r.error);
 if(r.diagnosticHidden)throw Error('Hidden diagnostic cannot establish foreground FPS');
 if(r.scenario){
   const {regional,train,split}=r.scenario;
   if(r.scenario.home&&(!r.shadows||r.canvas?.join('x')!=='1762x938'||Math.abs(r.zoom-1)>1e-6||
      !(r.maxDistance>1900)||!r.samples.some(s=>s.views===2)||!(r.samples.at(-1)?.routeTicks>=810)||
      r.route?.length!==2||!r.route.every((v,i)=>v.areas[0]==='house'&&v.areas.includes(i?'backyard':'front yard')&&
      v.areas.includes(i?'north wilderness':'south wilderness')&&v.commands>0&&v.attacks>0&&v.damage>0&&v.defeat>v.encounter)))
      throw Error('Incomplete homestead journey, split or combat');
   if(train ? !r.ride?.aboard || !(r.ride.travel>32) : !(r.travel>32))throw Error('Insufficient gameplay movement');
   if((regional||split)&&(r.minViews!==2||!(r.minDistance>(split?24000:10000))||(split&&!(r.otherTravel>32))))
     throw Error('Invalid distant co-op coverage');
 }
 if(!r.muted||r.unfocused||r.screen!=='play'||r.errors.length)throw Error('Invalid test window or renderer errors');
 const frames=r.samples.slice(1).map((s,i)=>{
   const frame=s.end-r.samples[i].end;
   return {...s,frame,index:i+1,other:frame-s.sim-s.draw};
 });
 if(!frames.length||frames.length!==r.frames||frames.some(s=>!Number.isFinite(s.frame)||s.frame<=0))throw Error('Incomplete draw intervals');
 const slow=frames.filter(s=>s.frame>1000/60);
 const stages=['subjects','ground-stations-track','terrain','sim','other','setup','props','effects-hud'];
 const samples=stages.map(name=>{
   const a=frames.map(s=>s[name]||0).sort((a,b)=>a-b);
   return {name,mean:a.reduce((x,y)=>x+y,0)/a.length,p95:a[Math.ceil(a.length*.95)-1],peak:a.at(-1)};
 }).sort((a,b)=>b.mean-a.mean);
 const worst=frames.reduce((a,b)=>a.frame>b.frame?a:b);
 const leader=stages.reduce((a,b)=>worst[a]>worst[b]?a:b);
 return {frames:frames.length,fps:frames.length*1000/frames.reduce((n,s)=>n+s.frame,0),missed:slow.length,
   p95:r.p95,worst:worst.frame,at:worst.index,largestStage:leader,stageMs:worst[leader],
   samples,views:Math.min(...frames.map(s=>s.views)),distance:r.maxDistance,travel:r.ride?.travel};
}
module.exports=analyze;
if(require.main===module){
 for(const file of process.argv.slice(2)){
   try{
     const data=JSON.parse(fs.readFileSync(file,'utf8')),s=analyze(data);
     console.log(path.basename(file),data.version,data.canvas.join('x'),s.views+' views',
       s.fps.toFixed(2)+' fps',s.missed+'/'+s.frames+' late','p95 '+s.p95.toFixed(1)+'ms',
       'peak '+s.worst.toFixed(1)+'ms #'+s.at,s.largestStage+' '+s.stageMs.toFixed(1)+'ms',
       'top mean costs',s.samples.slice(0,3).map(v=>v.name+' '+v.mean.toFixed(1)).join(', '),
       'startup peak',data.startup?.worstInterval?.toFixed(1)??'unknown');
   }catch(e){console.error(file,e.message);process.exitCode=1;}
 }
}
