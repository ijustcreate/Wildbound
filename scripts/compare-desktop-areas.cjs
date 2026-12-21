// node scripts/compare-desktop-areas.cjs 158 159
// Writes a new comparison only. Never overwrite earlier raw samples.
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const {compare}=require('./performance-report.cjs');
const root=path.resolve(__dirname,'..'),versions=process.argv.slice(2);
if(versions.length!==2||versions[0]===versions[1]||versions.some(v=>!/^\d{1,5}$/.test(v)))throw Error('Supply two distinct alpha numbers');
const batch='compare-'+Date.now(),groups=versions.map(()=>[]);
for(const v of versions){
 const base=path.join(root,'dist','alphav0.'+v,'Wildbound-win32-x64','resources','app');
 if(require(path.join(base,'package.json')).version!=='alphav0.'+v)throw Error('Wrong build identity');
}
for(let pass=1;pass<=3;pass++)for(const index of pass===2?[1,0]:[0,1]){
 const v=versions[index],label=batch+'-'+v+'-'+pass;
 const env={...process.env,WILDBOUND_VERIFY_APP:path.join(root,'dist','alphav0.'+v,'Wildbound-win32-x64','resources','app'),WILDBOUND_AREA_LABEL:label};
 const result=spawnSync(process.execPath,['scripts/verify-direct-areas.cjs'],{cwd:root,env,stdio:'inherit',windowsHide:true});
 if(result.status!==0)throw result.error||Error('Area benchmark failed for '+label);
 const r=require(path.join(root,'test-output','direct-areas',label,'report.json'));
 if(!r.muted||r.errors.length||r.areas.length!==4)throw Error('Invalid measurements');
 groups[index].push(r);
}
const rows=compare(...groups);
const file=path.join(root,'test-output','direct-areas',batch+'.json');
fs.writeFileSync(file,JSON.stringify({versions,rows},null,2));
console.log(file);
console.table(rows.map(({name,gain,regression,before,after})=>({name,gain,beforeP95:before.draw.p95,afterP95:after.draw.p95,regression})));
if(rows.some(r=>r.regression))process.exitCode=2;
