import {createInterface} from 'node:readline/promises';
import {spawnSync} from 'node:child_process';
import {readFileSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {arenaKinds,arenaRoster} from './horde.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const electron=createRequire(import.meta.url)('electron');
const input=createInterface({input:process.stdin,output:process.stdout});
console.log('Wildbound   /   100-enemy benchmark');
console.log('Try skeleton, wolf:60,archer:40 or list for all registered kinds.');
console.log('Press Enter for 25 each of wolf, spider, archer and beetle.');
let roster;
try{
 for(;;){
  roster=(await input.question('Enemy roster > ')).trim().toLowerCase()||'wolf,spider,archer,beetle';
  if(roster==='list'){console.log(arenaKinds().sort().join(', '));continue;}
  try{arenaRoster(roster,100);break;}catch(error){console.log(error.message);}
 }
}finally{input.close();}
console.log('Keep the game focused. This muted test replenishes living combatants and uses a temporary profile.');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const start=Date.now();
const run=spawnSync(electron,['.','--mute-audio','--gameplay-fps-test','--wide','--frames=60','--roster='+roster],
 {cwd:root,env,stdio:'inherit'});
if(run.error)throw run.error;
const file=new URL('../test-output/gameplay-fps-horde-100-hunt-custom-wide.json',import.meta.url);
if(statSync(file).mtimeMs<start)throw Error('No current benchmark report.');
const report=JSON.parse(readFileSync(file,'utf8'));
if(report.error)throw Error(report.error);
if(report.roster!==roster)throw Error('Report belongs to another test.');
console.log('Average FPS',report.fps.toFixed(1),'   95th percentile frame time',report.p95.toFixed(1),'ms');
console.log('Minimum alive',report.minAlive,'   Minimum in camera bounds',report.minVisible);
console.log('Simulation speed',Math.round(report.simulationRate*100)+'%','   Peak ticks per frame',report.peakTicks);
if(run.status!==0||report.unfocused)console.log('Incomplete run. Check focus, counts and renderer errors in',fileURLToPath(file));
else if(report.p95>1000/60)console.log('Below the sustained 60 FPS target.');
process.exitCode=run.status??1;
