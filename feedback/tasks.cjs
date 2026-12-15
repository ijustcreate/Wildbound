const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.join(process.env.APPDATA||require('node:os').homedir(),'Wildbound Feedback')
const statuses=['open','assigned-to-codex','in-progress','ready-for-test','verified','closed']
const kinds=['bug','feature','feedback','task']
function kindOf(entry){
  return entry.kind ?? kinds.find(k=>entry.tags.includes(k)) ?? 'bug'
}
function store(dir=root){
 const file=path.join(dir,'catalogue.json')
 function read(){
   try{return JSON.parse(fs.readFileSync(file,'utf8'))}
   catch(e){if(e.code==='ENOENT')return {revision:0,next:1,bugs:[]};throw e}
 }
 function change(fn){
   fs.mkdirSync(dir,{recursive:true})
   const lock=file+'.lock',fd=fs.openSync(lock,'wx')
   try{
     const data=read()
     fn(data)
     data.revision++
     const tmp=file+'.'+crypto.randomUUID()+'.tmp'
     fs.writeFileSync(tmp,JSON.stringify(data))
     fs.renameSync(tmp,file)
     return data
   } finally {fs.closeSync(fd);fs.unlinkSync(lock)}
 }
 function save({revision,bugs,create}){
   return change(data=>{
     if(create){
       create.bugId='BUG-'+String(data.next).padStart(5,'0')
       create.folder='local/'+create.bugId
       bugs=[create,...data.bugs]
     }else if(revision!==data.revision)throw Error('Catalogue changed. Reload before saving again.')
     if(!Array.isArray(bugs)||new Set(bugs.map(b=>b.bugId)).size!==bugs.length)throw Error('Invalid reports')
     for(const b of bugs){
       if(b.kind!==undefined&&!kinds.includes(b.kind))throw Error('Unknown feedback type')
       if(!/^BUG-\d+$/.test(b.bugId)||!statuses.includes(b.status)||!b.summary?.trim()||!Array.isArray(b.tags)||!Array.isArray(b.attachments))throw Error('Invalid report')
       data.next=Math.max(data.next,Number(b.bugId.slice(4))+1)
     }
     data.bugs=bugs
   })
 }
 return {read,save,change,file}
}
module.exports={store,statuses,kindOf}
if(require.main===module){
 const [cmd,id,status,note]=process.argv.slice(2),db=store()
 if(cmd==='guide')console.log(fs.readFileSync(path.join(__dirname,'AI-GUIDE.txt'),'utf8'))
 else if(cmd==='list'){
   console.log('AI assistants: read feedback/AI-GUIDE.txt (node feedback/tasks.cjs guide). Choose bug, feature, feedback or task for each entry.')
   console.table(db.read().bugs.map(b=>({bugId:b.bugId,kind:kindOf(b),status:b.status,summary:b.summary})))
 }
 else if(cmd==='show')console.log(JSON.stringify(db.read().bugs.find(b=>b.bugId===id),(key,value)=>key==='dataUrl'?undefined:value,2))
 else db.change(data=>{
   const at=new Date().toISOString(),author='Codex'
   if(cmd==='add'&&id?.trim()){
     const kind=note||'task'
     if(!kinds.includes(kind))throw Error('Choose bug, feature, feedback or task')
     const bugId='BUG-'+String(data.next++).padStart(5,'0')
     data.bugs.unshift({bugId,kind,summary:id,details:status||'',tags:[],enteredBy:author,createdAt:at,updatedAt:at,status:'open',fixTips:'',attachments:[],agentWork:[],statusHistory:[{at,author,to:'open'}]})
     console.log(bugId,id);return
   }
   const b=data.bugs.find(b=>b.bugId===id)
   if(cmd!=='update'||!b||!statuses.includes(status)||!note)throw Error('Use guide | list | show ID | add "title" "details" TYPE | update ID status "note"')
   if(status!==b.status)(b.statusHistory??=[]).push({at,author,from:b.status,to:status,note})
   b.status=status;b.updatedAt=at
   ;(b.agentWork??=[]).push({at,author,kind:status==='ready-for-test'?'test':'change',note})
 })
}
