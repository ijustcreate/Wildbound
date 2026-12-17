// One command, sequential foreground runs. Give every scene a fresh
// Electron process and disposable profile so warm caches never cross scenes.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const inspect = require('./desktop-report.cjs');
const analyze = require('../../tests/summarize-gameplay.cjs');
const root = path.resolve(__dirname,'../..');
const read = file=>JSON.parse(fs.readFileSync(file,'utf8'));

function run(version,scene,repeat,resume=false){
  if(!/^alphav\d+\.\d+$/.test(version))throw Error('Pass a numbered desktop version such as alphav0.75');
  const dir=path.join(root,'dist',version,'Wildbound-win32-x64');
  const exe=path.join(dir,'Wildbound.exe');
  if(read(path.join(dir,'wildbound-build.json')).version!==version)throw Error('Wrong build');
  const archive=path.join(root,'test-output','runs',version);
  fs.mkdirSync(archive,{recursive:true});
  const home=scene==='home-combat';
  const probe=scene&&!repeat&&!home;
  const snapshot=fs.mkdtempSync(path.join(archive,probe?'probe-':scene?'repeat-':resume?'resume-':'six-'));
  console.log('Reports',snapshot);
  if(process.platform==='win32'){
    const tasks=spawnSync('tasklist.exe',['/FI','IMAGENAME eq Wildbound.exe','/FO','CSV','/NH'],{encoding:'utf8',windowsHide:true});
    const existing=(tasks.stdout||'').match(/^"Wildbound\.exe"/gmi)?.length||0;
    const context={started:new Date().toISOString(),existingGameProcesses:tasks.status===0?existing:null};
    fs.writeFileSync(path.join(snapshot,'context.json'),JSON.stringify(context,null,2));
    if(existing)console.warn('Another Wildbound session is running. Record this as a shared-load test.');
  }
  const problems=[];
  const cases=home?[['House split combat',scene]]:scene?inspect.scenes.filter(row=>row[1]===scene):inspect.scenes;
  if(!cases.length)throw Error('Unknown scene. Choose '+inspect.scenes.map(r=>r[1]).join(', '));
  for(const [name,suffix] of cases){
    const base='gameplay-fps-'+suffix+(probe?'-actors':'')+'.json';
    const report=path.join(dir,'test-output',base);
    if(resume&&fs.existsSync(report)){
      let previous;
      try{
        const scene=inspect.scenes.find(row=>row[1]===suffix);
        [previous]=inspect(dir,[scene]);
      }catch(error){console.log('Retrying',name,error.message);}
      if(previous?.frames===(suffix==='near'?360:120)){
        const sourceTime=fs.statSync(report).mtime.toISOString();
        console.log('Retained',name,previous.fps+' FPS from',sourceTime);
        fs.copyFileSync(report,path.join(snapshot,base));
        fs.appendFileSync(path.join(snapshot,'retained.jsonl'),JSON.stringify({base,sourceTime})+'\n');
        continue;
      }
    }
    const args=['--mute-audio','--gameplay-fps-test','--'+suffix.replace(/-regional$/,'')];
    if(suffix.endsWith('-regional'))args.push('--regional');
    if(probe)args.push('--actor-probe');
    else if(!home&&suffix!=='near')args.push('--quick');
    const before=fs.existsSync(report)?fs.statSync(report).mtimeMs:null;
    if(before!=null)fs.copyFileSync(report,path.join(snapshot,'prior-'+base));
    const start=Date.now();
    console.log('Testing',name);
    const child=spawnSync(exe,args,{cwd:dir,stdio:'inherit',timeout:330000});
    if(child.error)throw child.error;
    try{
      if(!fs.existsSync(report)||fs.statSync(report).mtimeMs===before)throw Error('No fresh report');
      fs.copyFileSync(report,path.join(snapshot,base));
      const data=read(report),s=analyze(data);
      if(child.status!==0||data.version!==version||(home?!data.scenario?.home:data.frames!==(probe?48:suffix==='near'?360:120)))
        throw Error('Invalid exit, build or sample count');
      // A single route must satisfy the same zoom, viewport, seating and
      // shadow checks as the full suite before being counted as valid.
      if(!probe&&!home){
        try{inspect(dir,[inspect.scenes.find(row=>row[1]===suffix)]);}
        catch(error){
          console.warn(name,'Excluded measurement',s.fps.toFixed(2)+' FPS','zoom',data.zoom,'canvas',data.canvas);
          throw error;
        }
      }
      console.log(name,s.fps.toFixed(2)+' FPS',s.missed+'/'+s.frames+' late',
        'p95 '+s.p95.toFixed(1)+' ms','peak '+s.worst.toFixed(1)+' ms',
        'largest spike cost',s.largestStage,s.stageMs.toFixed(1)+' ms',
        'elapsed '+((Date.now()-start)/1000).toFixed(1)+'s');
      if((repeat||home)&&s.missed)process.exitCode=1;
      if(probe){
        console.table(Object.entries(data.actors).sort((a,b)=>b[1].ms-a[1].ms).slice(0,12)
          .map(([actor,v])=>({actor,...v,ms:+v.ms.toFixed(1)})));
      }
    }catch(e){console.error(name,e.message);problems.push(name);}
  }
  if(problems.length)throw Error('Invalid results for '+problems.join(', '));
  if(!scene){
    const rows=inspect(dir);
    fs.writeFileSync(path.join(snapshot,'summary.json'),JSON.stringify(rows,null,2));
    const missed=rows.reduce((n,row)=>n+row.late,0);
    console.log(missed+' of '+rows.reduce((n,row)=>n+row.frames,0)+' intervals late');
    if(missed)process.exitCode=1;
  }
}
if(process.argv[4]&&process.argv[4]!=='--repeat')throw Error('Use --repeat for a matched-length scene');
const resume=process.argv[3]==='--resume';
run(process.argv[2],resume?undefined:process.argv[3],process.argv[4]==='--repeat',resume);
