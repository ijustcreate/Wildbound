// Read reports beside a single packaged executable. Never touch a save profile.
const fs = require('node:fs');
const path = require('node:path');
const analyze = require('../../tests/summarize-gameplay.cjs');
const scenes = [
  ['Reedwatch','near','nearby'],
  ['Cemetery','cemetery-pair','cemeteryPair'],
  ['Moving train','train','train'],
  ['Reedwatch distant','near-regional','nearby'],
  ['Cemetery distant','cemetery-pair-regional','cemeteryPair'],
  ['World ends','far','split']
];
const read = file=>JSON.parse(fs.readFileSync(file,'utf8'));
function inspect(directory,selected=scenes) {
  const build = read(path.join(directory,'wildbound-build.json'));
  return selected.map(([scene,suffix,flag])=>{
    const file = path.join(directory,'test-output','gameplay-fps-'+suffix+'.json');
    const data = read(file);
    const metrics = analyze(data);
    const regional = suffix.endsWith('-regional');
    if (data.version!==build.version || !data.scenario?.[flag] ||
        data.scenario.regional!==regional || data.positions?.length!==2 ||
        !data.shadows || data.zoom!==1 || data.canvas.join('x')!=='1762x938' ||
        data.frames<(suffix==='near'?360:120) || !data.startup?.draws)
      throw Error('Incomplete or mismatched scene in '+file);
    if (flag==='train' && (data.ride.seats[0].car!==0 ||
        data.ride.seats[1].car!==data.ride.cars-1)) throw Error('Check train seating in '+file);
    const hot = metrics.samples[0];
    const lost=data.samples.findIndex((s,i,a)=>i>0&&Number.isFinite(a[i-1].memory?.readyBytes)&&
      !Number.isFinite(s.memory?.readyBytes));
    return {scene,version:data.version,frames:metrics.frames,fps:+metrics.fps.toFixed(2),
      late:metrics.missed,median:data.median.toFixed(1),p95:metrics.p95.toFixed(1),
      peak:metrics.worst.toFixed(1),coldDraw:data.startup.worstDraw.toFixed(1),
      warmupGap:data.startup.worstInterval.toFixed(1),
      distance:Math.round(data.maxDistance),top:hot.name,meanMs:hot.mean.toFixed(1),
      mapPeakMs:data.samples.some(s=>Number.isFinite(s.mapMs))?
        Math.max(...data.samples.map(s=>s.mapMs||0)).toFixed(1):null,
      streamLostAt:lost>0?lost:null,
      streamStop:data.samples.find(s=>s.streamStop)?.streamStop.reason??null,
      maxRecordsPerTick:data.maxRecordsPerTick??null,
      streamMiB:Number.isFinite(data.final.readyBytes)?(data.final.readyBytes/1048576).toFixed(1):null};
  });
}
if (require.main===module) {
  if (!process.argv[2]) throw Error('Pass the numbered Wildbound-win32-x64 directory');
  const rows=inspect(process.argv[2]);
  console.table(rows);
  const sum=k=>rows.reduce((n,r)=>n+r[k],0);
  console.log(sum('late')+' of '+sum('frames')+' measured intervals exceeded 1000/60 ms after warmup.');
  if (sum('late') && process.argv.includes('--require-60')) process.exitCode=1;
}
module.exports=inspect;
module.exports.scenes=scenes;
