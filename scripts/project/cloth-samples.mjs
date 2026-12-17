// Compare every cloth draw in order, with exact coordinates and inks. The
// timing here excludes Canvas raster, GPU work and the outline compositor.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
if(args.length<2)throw Error('Pass two builds or source');
const modules=await Promise.all(args.map(async v=>{
  if(v!=='source'&&!/^alphav\d+\.\d+$/.test(v))throw Error('Expected desktop version');
  const base='../../'+(v==='source'?'':'dist/'+v+'/Wildbound-win32-x64/resources/app/')+'src/';
  return {...await import(base+'reedwatch-costume-art.mjs'),...await import(base+'explorer-kit-art.mjs')};
}));
const costumes=['sentry_coat','archer_coat','duel_coat','elder_lakesis_robe','spirit_robe','daka_robe','trooper_plate','merrin_jacket','talzin_robe'];
const cases=Array.from({length:288},(_,i)=>{
  const d=i%8,t=i/17,cycle=Math.sin(t*6),lift=Math.cos(t*2);
  const p={shoulderL:{x:-6+lift,y:-18+cycle},shoulderR:{x:6,y:-19},
    hipL:{x:-2+lift,y:-8+cycle},hipR:{x:2+lift,y:-8},
    kneeL:{x:-3+cycle*5,y:-1+lift*5},kneeR:{x:3-cycle*4,y:-1-lift*5},
    footL:{x:-3,y:5+cycle},footR:{x:3,y:4-cycle},pelvis:{x:lift,y:-8+cycle}};
  const chest='reedwatch_'+costumes[i%9];
  const kit={chest,spirit:i%9===4,shoulders:i%9===8?'reedwatch_talzin_mantle':i%9===6?'reedwatch_trooper_pauldrons':null};
  return {p,d,t,kit,id:[5,7,14][i%3],motion:{action:['idle','run','walk','dash'][i>>3&3],phase:t}};
});
function batch(m,part,verify){
  let writes=0,styles=0,ink,hash=verify&&createHash('sha256');
  const track=(...a)=>{if(hash)hash.update(JSON.stringify(a))};
  const pen={set fillStyle(value){ink=value;styles++},
    translate(x,y){track('move',x,y)},rotate(a){track('rotate',a)},scale(x,y){track('scale',x,y)},
    save(){track('save')},restore(){track('restore')},
    fillRect(x,y,w,h){writes++;if(hash)track(x,y,w,h,ink)}};
  const start=performance.now();
  for(const {p,d,t,kit,id,motion} of cases){
    pen.__kit=id;pen.__motion=motion;pen.__unlined=d%3!==0;
    if(part==='robe')m.robePanels(pen,p,d);
    else{
      m.drawReedwatchCloth(pen,p,d,kit,t);
      if(kit.spirit){m.drawSpiritHem(pen,p,t);m.drawSpiritCape(pen,p,d,t);}
    }
  }
  assert.ok(writes>0);
  return {writes,styles,ms:performance.now()-start,hash:hash&&hash.digest('hex')};
}
for(const part of ['cloth','robe']){
 const series=modules.map(()=>[]),rows=modules.map(m=>batch(m,part,true));
 for(const row of rows)assert.equal(row.hash,rows[0].hash);
 for(let run=-3;run<11;run++)for(let j=0;j<modules.length;j++){
   const k=(run+3+j)%modules.length;
   const row=batch(modules[k],part,false);
   if(run>=0)series[k].push(row.ms);
 }
 for(const [i,a] of series.entries()){
   const {writes,styles}=rows[i];
   console.log(part,args[i],writes,'rects',styles,'styles',a.sort((x,y)=>x-y)[5].toFixed(2),'median ms');
 }
}
