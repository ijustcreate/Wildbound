const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {store}=require('./tasks.cjs')
async function start(dir,port=48376){
 const db=store(dir)
 let lastStamp,lastRevision=0
 function revision(){
   const stamp=fs.statSync(db.file,{throwIfNoEntry:false})?.mtimeMs
   if(stamp!==lastStamp){lastRevision=db.read().revision;lastStamp=stamp}
   return lastRevision
 }
 let origin
 const server=http.createServer(async(req,res)=>{
   const send=(status,data,type='application/json')=>{
     res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'})
     res.end(data)
   }
   if('http://'+req.headers.host!==origin || (req.headers.origin&&req.headers.origin!==origin))return send(403,'{}')
   try{
     if(req.method==='GET'){
       if(req.url==='/')return send(200,fs.readFileSync(path.join(__dirname,'index.html')),'text/html; charset=utf-8')
       if(req.url==='/revision')return send(200,String(revision()),'text/plain')
       if(req.url==='/identity')return send(200,'Wildbound-feedback-v1','text/plain')
       if(req.url==='/ready.gif')return send(200,Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64'),'image/gif')
     }
     if(req.url!=='/catalogue'||req.headers['x-wildbound']!=='catalogue')return send(404,'{}')
     if(req.method==='GET')return send(200,JSON.stringify(db.read()))
     if(req.method!=='POST'||req.headers.origin!==origin)return send(403,'{}')
     const chunks=[]
     let size=0
     for await(const chunk of req){if((size+=chunk.length)>64*1024*1024)return send(413,JSON.stringify({error:'Catalogue exceeds 64 MB. Remove large attachments.'}));chunks.push(chunk)}
     send(200,JSON.stringify(db.save(JSON.parse(Buffer.concat(chunks).toString()))))
   }catch(e){send(409,JSON.stringify({error:e.message}))}
 })
 try{
   await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',resolve))
   origin='http://127.0.0.1:'+server.address().port
   return {origin,server}
 }catch(e){
   if(e.code!=='EADDRINUSE'||!port||dir)throw e
   origin='http://127.0.0.1:'+port
   if(await (await fetch(origin+'/identity',{signal:AbortSignal.timeout(2000)})).text()!=='Wildbound-feedback-v1')throw e
   return {origin}
 }
}
module.exports={start}
if(require.main===module)start().then(({origin})=>console.log('Wildbound feedback at '+origin))


