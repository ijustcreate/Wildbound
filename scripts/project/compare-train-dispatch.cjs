// Keep these matched-distance comparisons separate from scored FPS runs.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
function coverage(r,limit){
 if(r.error)throw Error(r.error);
 if(!r.diagnosticHidden||!r.offscreen||!r.muted||!r.shadows||r.canvas.join('x')!=='1762x938'||
    r.propLimit!==limit||!r.ride?.aboard||r.ride.travel<4000||r.ride.seats[0].car!==0||
    r.ride.seats[1].car!==r.ride.cars-1||r.screen!=='play'||r.errors.length)throw Error('Invalid train comparison');
 let travelled=0,pending=0,ready=0,worst=0;
 for(const s of r.samples){
   const at=Math.min(4000,s.railTravel??0);
   const distance=at-travelled;
   if(distance<0||!Number.isFinite(s.props)||s.streamStop)throw Error('Missing coverage or stream stopped');
   if(s.groundReady&&s.props===0)ready+=distance;
   pending+=distance*s.props;
   worst=Math.max(worst,distance);
   travelled=at;
 }
 if(travelled!==4000)throw Error('Incomplete coverage');
 return {limit,start:r.ride.start,frames:r.frames,readyPercent:+(ready/40).toFixed(2),
   meanPending:+(pending/4000).toFixed(2),longestStep:+worst.toFixed(1)};
}
module.exports=coverage;
if(require.main===module){
 const v=process.argv[2];
 if(!/^alphav\d+\.\d+$/.test(v))throw Error('Pass a numbered build');
 const root=path.resolve(__dirname,'../..'),dir=path.join(root,'dist',v,'Wildbound-win32-x64');
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
 if(read(path.join(dir,'wildbound-build.json')).version!==v)throw Error('Wrong build');
 const out=path.join(root,'test-output','runs',v);
 fs.mkdirSync(out,{recursive:true});
 const archive=fs.mkdtempSync(path.join(out,'train-props-'));
 const report=path.join(dir,'test-output','hidden','gameplay-fps-train.json');
 console.log(archive);
 let start;
 for(const limit of process.argv.includes('--reverse')?[6,1]:[1,6]){
   const prior=fs.existsSync(report)?fs.statSync(report).mtimeMs:null;
   const run=spawnSync(path.join(dir,'Wildbound.exe'),['--mute-audio','--gameplay-fps-test','--train',
     '--diagnostic-hidden','--train-props='+limit],{cwd:dir,stdio:'inherit',timeout:330000});
   if(run.error)throw run.error;
   if(!fs.existsSync(report)||fs.statSync(report).mtimeMs===prior)throw Error('Missing fresh train report');
   fs.copyFileSync(report,path.join(archive,limit+'.json'));
   const r=read(report),row=coverage(r,limit);
   if(run.status||r.version!==v||!Number.isFinite(row.start))throw Error('Invalid process or train start');
   start??=row.start;
   if(start!==row.start)throw Error('Train start changed');
   console.log(row);
 }
}
