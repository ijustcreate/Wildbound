import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import release from '../desktop-release.cjs';

test('numbered Alpha builds default to Golden Spiral and respect a valid picker override',t=>{
 const dir=mkdtempSync(join(tmpdir(),'wildbound-icon-'));
 const pref=release.iconPreferenceFile(dir);
 t.after(()=>{unlinkSync(pref);rmdirSync(dir);});
 const selected=()=>release.selectedBuildIcon(join(import.meta.dirname,'..'),dir);
 assert.equal(release.desktopRelease('alphav0.21').icon,'desktop-icons/golden-spiral.ico');
 assert.equal(selected(),'desktop-icons/golden-spiral.ico');
 writeFileSync(pref,'moss-spiral');
 assert.equal(release.desktopRelease('alphav0.21',selected()).icon,'desktop-icons/moss-spiral.ico');
 writeFileSync(pref,'missing');
 assert.equal(selected(),'desktop-icons/golden-spiral.ico');
});
