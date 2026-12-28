/* Wildbound offline package worker. Owns ONLY stable /alpha/ launch and a
 * player-selected immutable release's exact publisher-generated file list. */
'use strict';
const scope=new URL(self.registration.scope);
const prefix='wildbound-offline-v1:'+scope.pathname+':';
const metadataCache=prefix+'metadata';
const markerUrl=new URL('offline-ready.json',scope).href; // storage key only
const alpha=new URL('alpha/',scope);
const stableShell=alpha.href, stableInfo=new URL('web-build.json',alpha).href, stableManifest=new URL('wildbound.webmanifest',alpha).href;
const versionPattern=/^alphav0\.[1-9]\d{0,4}$/;
const manifestPath='offline-files.json';
let activeJob=null, readyMemo;
const releaseRoot=version=>new URL('releases/'+version+'/',scope);
const urlFor=(version,rel)=>new URL(rel.split('/').map(encodeURIComponent).join('/'),releaseRoot(version)).href;
const cacheFor=version=>prefix+'build:'+version;
const ok=(port,result)=>port.postMessage({ok:true,result});
const fail=(port,error)=>port.postMessage({ok:false,error:error?.message||String(error)});
function assert(value,message){if(!value)throw Error(message);}
function validVersion(version){assert(versionPattern.test(version),'Invalid offline build.');return version;}
function validPath(path) {
  return typeof path==='string' && path.length>0 && path.length<512 && path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!/[\\\x00-\x1f]/.test(s));
}
function validateManifest(value,version) {
  assert(value?.schema===1&&value.version===version&&Array.isArray(value.files)&&value.files.length>0&&value.files.length<=20000,'Offline file list is missing or invalid.');
  const seen=new Set();let bytes=0;
  for(const file of value.files) {
    assert(validPath(file?.path)&&!seen.has(file.path)&&file.path!==manifestPath&&!file.path.startsWith('assets/sfx/dragon2/')&&Number.isSafeInteger(file.bytes)&&file.bytes>=0&&/^[a-f0-9]{64}$/.test(file.sha256),'Invalid file in offline package.');
    seen.add(file.path);bytes+=file.bytes;
  }
  assert(bytes===value.bytes&&bytes>0&&Number.isSafeInteger(bytes),'Offline package size is invalid.');
  for(const name of ['index.html','offline-shell.html','offline.webmanifest','web-build.json','app.mjs'])assert(seen.has(name),'Offline package is incomplete.');
  return value;
}
async function cachedManifest(cache,version) {
  const response=await cache.match(urlFor(version,manifestPath));
  return response?validateManifest(await response.json(),version):null;
}
async function getReady(force=false) {
  if(!force&&readyMemo!==undefined)return readyMemo;
  const meta=await caches.open(metadataCache), response=await meta.match(markerUrl);
  let r=response?await response.json().catch(()=>null):null;
  if(r&&versionPattern.test(r.version)&&r.cache===cacheFor(r.version)&&Number.isSafeInteger(r.entries)&&await caches.has(r.cache)){
    const cache=await caches.open(r.cache);
    const [keys,shell,manifest,info]=await Promise.all([cache.keys(),cache.match(stableShell),cache.match(stableManifest),cache.match(stableInfo)]);
    if(keys.length!==r.entries||!shell||!manifest||!info)r=null;
  }else r=null;
  readyMemo=r;return r;
}
async function networkManifest(version,signal) {
  validVersion(version);
  const response=await fetch(urlFor(version,manifestPath),{cache:'no-store',credentials:'same-origin',signal});
  assert(response.ok,'Offline download is not available for this web build yet.');
  return validateManifest(await response.json(),version);
}
async function previousFiles(ready) {
  if(!ready)return {cache:null,files:new Map()};
  const cache=await caches.open(ready.cache), manifest=await cachedManifest(cache,ready.version);
  return {cache,files:new Map((manifest?.files||[]).map(f=>[f.path,f]))};
}
function sameFile(a,b) {return !!b&&a.sha256===b.sha256&&a.bytes===b.bytes;}
async function plan(version,clientVersion) {
  const ready=await getReady(true);
  if(ready?.version===version)return {version,bytes:ready.bytes,transferBytes:0,remainingBytes:0};
  const manifest=await networkManifest(version), old=await previousFiles(ready);
  const stage=await caches.has(cacheFor(version))?await caches.open(cacheFor(version)):null;
  const keys=new Set(stage?(await stage.keys()).map(r=>r.url):[]);
  let transferBytes=0,remainingBytes=0;
  for(const file of manifest.files) {
    if(keys.has(urlFor(version,file.path)))continue;
    remainingBytes+=file.bytes;
    if(!sameFile(file,old.files.get(file.path)))transferBytes+=file.bytes;
  }
  const reclaimBytes=ready?.previous&&ready.previous.version!==clientVersion&&await caches.has(ready.previous.cache)?ready.previous.bytes:0;
  return {version,bytes:manifest.bytes,transferBytes,remainingBytes,reclaimBytes,files:manifest.files.length};
}
// Reconstruct Response to avoid inheriting old immutable URL when reusing
// unchanged stylesheet/JS/worker bytes. The Cache API key is the new URL.
function neutralHeaders(response) {
  const headers=new Headers(response.headers);
  headers.delete('Content-Encoding');headers.delete('Content-Length');
  headers.delete('Content-Range');headers.delete('Transfer-Encoding');
  return headers;
}
function rekey(response) {return new Response(response.body,{status:200,headers:neutralHeaders(response)});}
async function checkedFetch(file,version,signal) {
  const response=await fetch(urlFor(version,file.path),{cache:'no-store',credentials:'same-origin',signal});
  assert(response.ok&&response.type!=='opaque','Could not download '+file.path+' (HTTP '+response.status+').');
  const data=await response.arrayBuffer();
  assert(data.byteLength===file.bytes,'Wrong size for '+file.path+'.');
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('');
  assert(digest===file.sha256,'Offline integrity check failed for '+file.path+'.');
  return new Response(data,{status:200,headers:neutralHeaders(response)});
}
async function download(version,port,clientVersion) {
  validVersion(version);
  assert(!activeJob,'A download is already running in another window.');
  const controller=new AbortController(),job={version,controller,cancelled:false};
  activeJob=job;
  let original=null, stage=null, bytes=0, files=0, manifest=null, heartbeat;
  const progress=()=>{if(manifest)port.postMessage({type:'progress',bytes,files,totalBytes:manifest.bytes,totalFiles:manifest.files.length});else port.postMessage({type:'progress',bytes:0,files:0,totalBytes:1,totalFiles:0});};
  try {
    original=await getReady(true);
    if(original?.version===version)return original;
    assert(!original||Number(version.slice(8))>=Number(original.version.slice(8)),'A newer offline build is already downloaded.');
    heartbeat=setInterval(progress,4000);
    manifest=await networkManifest(version,controller.signal);
    // A later explicit update may reclaim the version older than the current
    // complete download. Do not reclaim it when this actual client is still
    // running that old version; it may need assets before safe relaunch.
    if(original?.previous&&original.previous.version!==clientVersion&&original.previous.cache===cacheFor(original.previous.version))await caches.delete(original.previous.cache).catch(()=>{});
    const old=await previousFiles(original);
    stage=await caches.open(cacheFor(version));
    const present=new Set((await stage.keys()).map(r=>r.url));
    const needed=manifest.files.filter(file=>{
      if(present.has(urlFor(version,file.path))){bytes+=file.bytes;files++;return false;}
      return true;
    });
    progress();
    // Parallel small resources, one large asset at a time. Avoid loading
    // two large images/audio files into iPhone memory simultaneously.
    const small=needed.filter(f=>f.bytes<8e6),large=needed.filter(f=>f.bytes>=8e6);
    let last=0;
    async function processFile(file) {
      if(controller.signal.aborted)throw controller.signal.reason||Error('Cancelled');
      const key=urlFor(version,file.path);
      let response=null;
      if(old.cache&&sameFile(file,old.files.get(file.path))) {
        const cached=await old.cache.match(urlFor(original.version,file.path));
        if(cached)response=rekey(cached);
      }
      if(!response)response=await checkedFetch(file,version,controller.signal);
      if(controller.signal.aborted)throw controller.signal.reason||Error('Cancelled');
      await stage.put(key,response);
      bytes+=file.bytes;files++;
      if(Date.now()-last>180){progress();last=Date.now();}
    }
    let next=0;
    const results=await Promise.allSettled(Array.from({length:3},async()=>{
      try{for(;;){const i=next++;if(i>=small.length)return;await processFile(small[i]);}}
      catch(e){controller.abort(e);throw e;}
    }));
    const rejected=results.find(r=>r.status==='rejected');
    if(rejected)throw rejected.reason;
    for(const file of large)await processFile(file);
    assert(bytes===manifest.bytes&&files===manifest.files.length,'Offline file count did not match the package.');
    if(controller.signal.aborted)throw Error('Cancelled');
    // The stable shell and install manifest are exactly what the publishing
    // script writes to /alpha. Store them behind stable routes for offline use.
    const aliases=[[stableShell,'offline-shell.html'],[stableManifest,'offline.webmanifest'],[stableInfo,'web-build.json']];
    for(const [key,file] of aliases) {
      const response=await stage.match(urlFor(version,file));
      assert(response,'Offline package missing '+file);
      await stage.put(key,rekey(response));
    }
    await stage.put(urlFor(version,manifestPath),new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/json'}}));
    const entries=manifest.files.length+4;
    const keys=await stage.keys();
    assert(keys.length===entries,'Offline package verification failed.');
    if(controller.signal.aborted)throw Error('Cancelled');
    // Atomic commit: keep the old ready pointer/cache until every new
    // resource verifies and the new pointer has been durably written.
    const result={version,cache:cacheFor(version),entries,bytes:manifest.bytes,completedAt:new Date().toISOString(),previous:original?{version:original.version,cache:original.cache,entries:original.entries,bytes:original.bytes}:null};
    const meta=await caches.open(metadataCache);
    await meta.put(markerUrl,new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json'}}));
    readyMemo=result;
    progress();
    // Keep exactly the previous complete download too. An already-running
    // old game can keep fetching its own immutable assets while offline,
    // until the player safely saves/relaunches or a later update completes.
    for(const name of await caches.keys())if(name.startsWith(prefix+'build:')&&name!==result.cache&&name!==result.previous?.cache)await caches.delete(name).catch(()=>{});
    return result;
  } catch(error) {
    const quota=error?.name==='QuotaExceededError'||/quota|storage full/i.test(error?.message||'');
    // Keep valid partial files across transient network failures for retry;
    // cancel/quota error explicitly frees only the incomplete candidate.
    if((job.cancelled||quota)&&(!original||original.cache!==cacheFor(version)))await caches.delete(cacheFor(version)).catch(()=>{});
    if(job.cancelled)throw Error('Download cancelled.');
    if(quota)throw Error('Not enough browser storage. Free device storage and retry.');
    throw error;
  }finally{clearInterval(heartbeat);activeJob=null;}
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
  const port=event.ports?.[0];
  if(!port)return;
  event.waitUntil((async()=>{
    try {
      const source=event.source?.url&&new URL(event.source.url);
      assert(source&&source.origin===scope.origin&&source.pathname.startsWith(scope.pathname),'Invalid download request.');
      const {command,version,clientVersion}=event.data||{};
      if(command==='status')ok(port,await getReady(true));
      else if(command==='plan')ok(port,await plan(validVersion(version),clientVersion));
      else if(command==='cancel'){if(activeJob){activeJob.cancelled=true;activeJob.controller.abort(Error('Cancelled'));}ok(port,true);}
      else if(command==='download')ok(port,await download(version,port,clientVersion));
      else throw Error('Unknown offline command.');
    }catch(error){fail(port,error);}
  })());
});
async function networkOrOffline(request,key) {
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
  try {
    const response=await fetch(request,{cache:'no-store',signal:controller.signal});
    if(response.ok)return response;
    const r=await getReady(), cached=r&&await (await caches.open(r.cache)).match(key);
    return cached||response;
  }catch{
    const r=await getReady(),cached=r&&await (await caches.open(r.cache)).match(key);
    return cached||(request.mode==='navigate'?new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Wildbound offline</title><body style="background:#142820;color:#e5d5a3;font:18px Georgia;padding:2em"><h1>Wildbound offline</h1><p>No complete download is available. Reconnect and download in Gameplay Settings.</p></body>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}}):Response.error());
  }finally{clearTimeout(timer);}
}
async function rangeResponse(response,request) {
  const range=request.headers.get('Range');
  if(!range)return response;
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return null;
  const data=await response.arrayBuffer(),length=data.byteLength;
  let start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
  let end=match[1]&&match[2]?Math.min(length-1,Number(match[2])):length-1;
  if(start>=length||start>end||start<0)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  const headers=neutralHeaders(response);
  headers.set('Accept-Ranges','bytes');headers.set('Content-Range','bytes '+start+'-'+end+'/'+length);headers.set('Content-Length',String(end-start+1));
  return new Response(data.slice(start,end+1),{status:206,headers});
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(req.mode==='navigate'&&(url.pathname===alpha.pathname||url.pathname===alpha.pathname+'index.html')){
    // A downloaded installation launches its completed version online or
    // offline. The stable metadata remains network-first, so discovery can
    // offer a newer download without mixing incomplete new code into play.
    event.respondWith((async()=>{const r=await getReady(),cached=r&&await (await caches.open(r.cache)).match(stableShell);return cached||networkOrOffline(req,stableShell);})());return;
  }
  if(url.pathname===new URL(stableInfo).pathname){event.respondWith(networkOrOffline(req,stableInfo));return;}
  if(url.pathname===new URL(stableManifest).pathname){event.respondWith(networkOrOffline(req,stableManifest));return;}
  if(!url.pathname.startsWith(new URL('releases/',scope).pathname))return;
  event.respondWith((async()=>{
    const ready=await getReady();
    const record=ready&&(url.pathname.startsWith(releaseRoot(ready.version).pathname)?ready:ready.previous&&versionPattern.test(ready.previous.version)&&ready.previous.cache===cacheFor(ready.previous.version)&&url.pathname.startsWith(releaseRoot(ready.previous.version).pathname)?ready.previous:null);
    if(record&&await caches.has(record.cache)){
      const cache=await caches.open(record.cache),cached=await cache.match(req,{ignoreSearch:true});
      if(cached){const result=await rangeResponse(cached,req);if(result)return result;}
    }
    return fetch(req);
  })());
});
