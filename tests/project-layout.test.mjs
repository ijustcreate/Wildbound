import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import project from '../scripts/project/areas.cjs';

test('project areas have entry points and runnable tests',()=>{
  for(const name of Object.keys(project.areas)){
    const {paths,tests}=project.select(name);
    for(const file of [...paths,...tests])assert.ok(fs.existsSync(path.join(project.root,file)),file);
    assert.ok(tests.length);
  }
  assert.throws(()=>project.select('../'),/Choose an area/);
});

test('release index lists every archived report once and keeps local links valid',()=>{
  const dir=path.join(project.root,'docs/releases');
  const reports=fs.readdirSync(dir).filter(name=>name.startsWith('RELEASE_REPORT_')).sort();
  const links=file=>[...fs.readFileSync(path.join(dir,file),'utf8').matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]);
  assert.ok(reports.length>=32);
  assert.deepEqual(links('README.md').filter(v=>v.startsWith('RELEASE_REPORT_')).sort(),reports);
  for(const file of ['README.md',...reports])for(const url of links(file)){
    if(!/^(#|\w+:)/.test(url))assert.ok(fs.existsSync(path.resolve(dir,url.split('#')[0])),file+' '+url);
  }
});
