// Profile packaged gameplay without activating a window. Never use these
// numbers to accept a build. The foreground gate is run-desktop.cjs.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const inspect=require('./hidden-diagnostic.cjs');
const scenes=[...require('./desktop-report.cjs').scenes,['House combat','home-combat','home']];
const [version,...selected]=process.argv.slice(2);
if(!/^alphav\d+\.\d+$/.test(version))throw Error('Pass a numbered build and optional scene names');
const dir=path.resolve(__dirname,'../../dist',version,'Wildbound-win32-x64');
const app=path.join(dir,'resources/app');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const script=fs.readFileSync(path.join(app,'scripts/gameplay-fps.cjs'),'utf8');
if(read(path.join(dir,'wildbound-build.json')).version!==version||
   !script.includes("includes('--diagnostic-hidden')")||!script.includes("report.diagnosticHidden=true")||
   !script.includes('window.setContentSize(1762,938)')||!script.includes('r.canvas.style.setProperty')||
   !fs.readFileSync(path.join(app,'main.cjs'),'utf8').includes("gameplayFps && process.argv.includes('--diagnostic-hidden')"))
 throw Error('No verified offscreen harness in this build');
if(selected.some(s=>!scenes.some(([,id])=>id===s)))throw Error('Unknown diagnostic scene');
const archive=path.resolve(__dirname,'../../test-output/runs',version);
fs.mkdirSync(archive,{recursive:true});
const snapshot=fs.mkdtempSync(path.join(archive,'hidden-'));
console.log('Diagnostic reports',snapshot);
const rows=[];
for(const [name,id,flag] of scenes){
 if(selected.length&&!selected.includes(id))continue;
 const regional=id.endsWith('-regional');
 const file=path.join(dir,'test-output','hidden','gameplay-fps-'+id+'-actors.json');
 const before=fs.existsSync(file)?fs.statSync(file).mtimeMs:null;
 if(before!==null)fs.copyFileSync(file,path.join(snapshot,'prior-'+path.basename(file)));
 console.log('Probing',name);
 const run=spawnSync(path.join(dir,'Wildbound.exe'),['--mute-audio','--gameplay-fps-test',
  '--diagnostic-hidden','--actor-probe','--'+id.replace(/-regional$/,''),...(regional?['--regional']:[])],
  {cwd:dir,stdio:'inherit',timeout:240000});
 if(run.error)throw run.error;
 try{
  if(!fs.existsSync(file)||fs.statSync(file).mtimeMs===before)throw Error('No fresh report');
  fs.copyFileSync(file,path.join(snapshot,path.basename(file)));
  const r=read(file),d=inspect(r);
  if(run.status!==0||!d.offscreen||r.version!==version||r.zoom!==1||!r.scenario?.[flag]||r.scenario.regional!==regional||
     (flag!=='home'&&r.frames!==48)||((regional||flag==='split')&&(r.minViews!==2||r.minDistance<=(regional?10000:24000)))||
     (flag==='home'&&(r.route?.length!==2||!r.route.every(v=>v.damage>0&&v.defeat>v.encounter)||
       !r.samples.some(s=>s.views===2)||!(r.maxDistance>1900)||r.samples.at(-1).routeTicks<810))||
     (flag==='train'&&(!r.ride?.aboard||r.ride.travel<=32||r.ride.seats[0].car!==0||
       r.ride.seats[1].car!==r.ride.cars-1)))throw Error('Incomplete route');
  const stage=k=>d.stages.find(s=>s.stage===k);
  const row={name,frames:d.frames,updated:d.phases.find(p=>p.phase==='updated')?.frames??0,
    views:r.minViews,zoom:+r.zoom.toFixed(2),draw:stage('draw').median,
    draw95:stage('draw').p95,subjects:stage('subjects').median,terrain:stage('terrain').median,
    sim95:stage('sim').p95,peakSim:stage('sim').peak,gap:stage('gap').median,
    stop:d.streamStop?.reason??null,top:d.actors[0]?.actor};
  rows.push(row);
  console.log('Hidden diagnostic, ms',JSON.stringify(row));
  if(r.outlineCopies)console.table(Object.entries(r.outlineCopies).map(([stage,v])=>({
    stage,calls:v.calls,pixels:v.pixels,meanPerDraw:+(v.ms/r.samples.length).toFixed(2),
    peakCopy:+v.peak.toFixed(2)
  })));
 }catch(e){console.error(name,e.message);process.exitCode=1;}
}
console.table(rows);
