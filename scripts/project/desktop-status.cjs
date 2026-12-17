// Show every valid measurement even if a neighboring route failed. Never
// count an incomplete, unfocused, wrong-build or hidden run as gameplay.
const fs=require('node:fs'),path=require('node:path');
const inspect=require('./desktop-report.cjs'),budget=require('./frame-budget.cjs');
function status(version,includeHouse=false,root=path.resolve(__dirname,'../../dist')){
  if(!/^alphav\d+\.\d+$/.test(version))throw Error('Expected a desktop version');
  const dir=path.join(root,version,'Wildbound-win32-x64');
  const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  if(read('wildbound-build.json').version!==version)throw Error('Incorrect manifest');
  const scenes=inspect.scenes.slice();
  if(includeHouse)scenes.push(['House','home-combat']);
  return scenes.map(row=>{
    const [scene,id]=row;
    try{
      const r=read('test-output/gameplay-fps-'+id+'.json');
      if(r.error){
        const p=r.lastProgress;
        return {scene,error:r.error,...(p&&{warm:p.warm,draws:p.draws,measured:p.measured,props:p.propsPending,queue:p.queue})};
      }
      if(r.version!==version)throw Error('Incorrect build');
      if(id==='home-combat'){
        if(!r.scenario?.home||r.positions?.length!==2)throw Error('Incomplete house route');
      }else inspect(dir,[row]);
      const result=budget(r),a=result.all;
      return {scene,fps:a.fps,late:a.late,
        frames:a.frames,median:+r.median.toFixed(1),p95:a.p95,worst:+r.worst.toFixed(1),
        actors:a.actors,ground:a.ground,sim:a.sim,map:a.map,gap:a.gap,
        before:a.beforeDraw,after:a.afterDraw,between:a.betweenCallbacks,
        residualLate:a.lateWithoutSubjects,thirds:result.thirds.map(t=>t.fps).join(' / ')};
    }catch(e){return {scene,error:e.code==='ENOENT'?'Missing report':e.message};}
  });
}
module.exports=status;
if(require.main===module){
  const rows=status(process.argv[2],process.argv.includes('--house'));
  const invalid=rows.filter(r=>r.error),valid=rows.filter(r=>!r.error);
  if(valid.length)console.table(valid);
  if(invalid.length)console.table(invalid);
  if(invalid.length||valid.some(r=>r.late))process.exitCode=1;
}
