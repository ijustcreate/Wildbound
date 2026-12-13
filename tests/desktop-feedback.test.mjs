import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {store}=require('../feedback/tasks.cjs')
const {start}=require('../feedback/server.cjs')
function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-feedback-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 return dir
}
const report=summary=>({summary,status:'open',tags:[],attachments:[]})
test('catalogue starts empty, protects concurrent work and never recycles IDs',t=>{
 const dir=setup(t),db=store(dir)
 assert.deepEqual(db.read().bugs,[])
 const first=db.save({create:report('A')})
 const second=store(dir).save({create:report('B')})
 assert.throws(()=>db.save(first),/changed/)
 assert.equal(second.bugs[1].summary,'A')
 db.save({revision:second.revision,bugs:[]})
 assert.equal(db.save({create:report('C')}).bugs[0].bugId,'BUG-00003')
 assert.throws(()=>db.save({create:report(' ')}),/Invalid/)
 assert.equal(db.read().bugs.length,1)
})
test('two loopback site instances share updates and reject foreign origins',async t=>{
 const dir=setup(t),a=await start(dir,0),b=await start(dir,0)
 t.after(()=>{a.server.close();b.server.close()})
 const headers={'X-Wildbound':'catalogue',Origin:a.origin}
 const post={method:'POST',headers,body:JSON.stringify({create:report('test')})}
 assert.equal((await fetch(b.origin+'/catalogue',post)).status,403)
 assert.equal((await fetch(a.origin+'/catalogue')).status,404)
 assert.equal((await fetch(a.origin+'/catalogue',post)).status,200)
 assert.equal((await (await fetch(b.origin+'/catalogue',{headers:{'X-Wildbound':'catalogue'}})).json()).bugs[0].summary,'test')
 assert.equal(await (await fetch(b.origin+'/revision')).text(),'1')
})
