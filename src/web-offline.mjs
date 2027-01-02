// Web builds only. No downloads until a player requests one from Interface Settings.
(() => {
  const root=document.getElementById('web-offline');
  const config=document.querySelector('meta[name="wildbound-web-build"]');
  if (!root || window.desktop || !/^alphav0\.[1-9]\d{0,4}$/.test(config?.content||'')) return;
  const current=config.content;
  const alpha=new URL(config.dataset.alphaUrl,location.href), project=new URL('../',alpha);
  const summary=root.querySelector('[data-offline-summary]'), status=root.querySelector('[data-offline-status]');
  const download=root.querySelector('[data-offline-download]'), cancel=root.querySelector('[data-offline-cancel]');
  const progress=root.querySelector('progress');
  const size=bytes=>new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(bytes/1e6)+' MB';
  let registration=null, ready=null, candidate=null, plan=null, busy=false, refreshing=false, errorText='', cancelRequested=false, workerDownloadStarted=false;
  function line(message) { status.textContent=message; }
  function render() {
    const installed=ready ? 'Downloaded: '+ready.version+' ('+size(ready.bytes)+').' : 'Not downloaded.';
    const target=candidate||current;
    const update=ready && candidate && Number(candidate.slice(8))>Number(ready.version.slice(8));
    summary.textContent=installed+(update?' Newer version '+candidate+' available.':ready&&ready.version===current?' This build is ready for offline play.':ready?' Offline launch uses '+ready.version+'.':'')+(plan?' Full package '+size(plan.bytes)+(plan.transferBytes<plan.bytes?' · about '+size(plan.transferBytes)+' new data':'')+'.':'');
    download.textContent=ready&&ready.version===target?'Offline download complete':update?'Download offline update':'Download for offline play';
    download.disabled=busy||refreshing||!registration||!plan||ready?.version===target||!navigator.onLine;
    cancel.hidden=!busy;
    cancel.disabled=!busy;
    if (!busy && errorText) line(errorText);
  }
  function request(command, extra={}, onProgress=null) {
    return new Promise((resolve,reject)=>{
      const worker=registration?.active;
      if(!worker) return reject(Error('Offline helper is not ready yet.'));
      const channel=new MessageChannel();
      let timer;
      const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();reject(Error('The offline helper stopped responding. Reopen Settings and retry.'));},45000);};
      reset();
      channel.port1.onmessage=({data})=>{
        if(data?.type==='progress'){reset();onProgress?.(data);return;}
        clearTimeout(timer);channel.port1.close();
        data?.ok?resolve(data.result):reject(Error(data?.error||'Offline operation failed.'));
      };
      worker.postMessage({command,clientVersion:current,...extra},[channel.port2]);
    });
  }
  async function start() {
    if (!('serviceWorker' in navigator) || !('caches' in window) || !window.isSecureContext) {
      line('Offline downloads require a secure supported browser (Safari or Chrome).'); return;
    }
    try {
      // The installed worker remains reachable offline; do not depend on a
      // successful network script update during offline launch.
      registration=await navigator.serviceWorker.getRegistration(project.href);
      if(!registration?.active)registration=await navigator.serviceWorker.register(new URL('offline-worker.js',project),{scope:project.pathname});
      if (!registration.active) await navigator.serviceWorker.ready;
      if (!registration.active) throw Error('Offline helper could not start.');
      render();
      if(document.getElementById('settings-dialog')?.open) await refresh();
    } catch(error){line('Offline setup unavailable: '+error.message);}
  }
  async function refresh() {
    if(!registration || busy || refreshing)return;
    refreshing=true;errorText='';line('Checking offline availability…');render();
    try {
      ready=await request('status');
      candidate=current;plan=null;
      if(navigator.onLine) {
        const check=new AbortController(), timeout=setTimeout(()=>check.abort(),12000);
        try {
          const r=await fetch(new URL('web-build.json?offlineCheck='+Date.now(),alpha),{cache:'no-store',signal:check.signal});
          if(r.ok){const d=await r.json();if(/^alphav0\.[1-9]\d{0,4}$/.test(d.version)&&Number(d.version.slice(8))>=Number(current.slice(8)))candidate=d.version;}
        } catch {} finally {clearTimeout(timeout);}
        plan=await request('plan',{version:candidate});
      }
      let hint=ready?'Ready for offline launch. Your characters stay on this device.':'Keep Wildbound open on Wi-Fi until downloaded.';
      if(!navigator.onLine)hint=ready?'Offline mode — your completed download is available.':'Connect to the internet to download.';
      if(ready&&candidate!==ready.version&&Number(candidate.slice(8))>Number(ready.version.slice(8)))hint='Download the update when convenient; the current offline copy stays usable until the new one is complete.';
      line(hint);
    }catch(error){errorText=error.message;line(errorText);}
    finally{refreshing=false;render();}
  }
  download.onclick=async()=>{
    if(busy||!plan)return;
    busy=true;cancelRequested=false;workerDownloadStarted=false;errorText='';progress.hidden=false;progress.value=0;progress.max=plan.bytes||1;line('Preparing download. Keep Wildbound open.');render();
    // Best-effort persistent storage; Safari may not implement or grant it.
    try{await navigator.storage?.persist?.();}catch{}
    try {
      const estimate=await navigator.storage?.estimate?.().catch(()=>null);
      if(cancelRequested)throw Error('Download cancelled.');
      // A retry can resume previous staging; the active complete version is never deleted for space.
      if(estimate?.quota && estimate.quota-estimate.usage+(plan.reclaimBytes||0) < Math.max(0,plan.remainingBytes)) throw Error('Not enough available browser storage for this download. Free device storage and retry; any completed offline copy was kept.');
      workerDownloadStarted=true;
      ready=await request('download',{version:candidate},p=>{
        progress.max=p.totalBytes||1;progress.value=p.bytes;
        line(Math.round(100*p.bytes/(p.totalBytes||1))+'% · '+size(p.bytes)+' of '+size(p.totalBytes)+' · '+p.files+' / '+p.totalFiles+' files. Keep Wildbound open.');
      });
      line('Offline download complete. '+(ready.version!==current?'Use Check for updates above, then Save and update Wildbound, or relaunch to switch safely.':'You can now close and reopen the game without an internet connection.'));
      plan=await request('plan',{version:ready.version}).catch(()=>plan);
    }catch(error){errorText=error.message+' Open Settings to retry. Any completed download was kept.';line(errorText);}
    finally{busy=false;workerDownloadStarted=false;cancel.disabled=true;progress.hidden=true;render();}
  };
  cancel.onclick=async()=>{
    if(!busy)return;cancelRequested=true;cancel.disabled=true;line('Cancelling safely…');
    if(workerDownloadStarted)try{await request('cancel');}catch(error){line(error.message);}
  };
  const dialog=document.getElementById('settings-dialog'), interfacePanel=document.getElementById('settings-interface');
  const observe=new MutationObserver(()=>{if(dialog?.open&&!interfacePanel?.hidden)refresh();});
  if(dialog)observe.observe(dialog,{attributes:true,attributeFilter:['open']});
  if(interfacePanel)observe.observe(interfacePanel,{attributes:true,attributeFilter:['hidden']});
  addEventListener('wildbound-web-update-found',()=>refresh());
  addEventListener('online',()=>refresh());
  addEventListener('offline',()=>{if(!busy)refresh();});
  window.wildboundOfflineStatus=async()=>registration?.active?request('status'):null;
  start();
})();
