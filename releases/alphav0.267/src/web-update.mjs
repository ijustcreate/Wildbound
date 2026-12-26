const releaseVersion = /^(?:alphav0\.[1-9]\d{0,4}|\d{1,5}\.\d{1,5}\.\d{1,5})$/;

function newerVersion(candidate, current) {
  const rank=value=>value.startsWith('alphav0.')?Number(value.slice(8)):0;
  if(rank(candidate)||rank(current))return rank(candidate)>rank(current);
  const next = candidate.split('.').map(Number);
  const previous = current.split('.').map(Number);
  const change = next.findIndex((part, index) => part !== previous[index]);
  return change !== -1 && next[change] > previous[change];
}

export function mountWebUpdate({panel, save}) {
  const config = document.querySelector('meta[name="wildbound-web-build"]');
  if (window.desktop || !panel || !releaseVersion.test(config?.content ?? '')) return;
  const current = config.content;
  const alpha = new URL(config.dataset.alphaUrl, location.href);
  const button = panel.querySelector('[data-web-update-check]');
  const versionLabel = panel.querySelector('[data-web-update-version]');
  const status = panel.querySelector('[data-web-update-status]');
  let available = null, busy = false;
  // Keep the focused button in the controller's navigation order while a
  // network request is pending. The busy guard prevents duplicate actions.
  const setBusy = value => {
    busy = value;
    button.setAttribute('aria-disabled', String(value));
    button.setAttribute('aria-busy', String(value));
  };

  versionLabel.textContent = 'Web build ' + current;
  panel.hidden = false;
  const announce = message => {
    status.textContent = message;
    status.hidden = false;
  };

  button.onclick = async () => {
    if (busy) return;
    setBusy(true);
    if (available) {
      try {
        const offline=await window.wildboundOfflineStatus?.();
        if(offline&&newerVersion(available,offline.version)){
          announce('Offline '+offline.version+' is installed. Download '+available+' using Offline Play below before switching.');
          available=null;button.textContent='Check for updates';window.dispatchEvent(new Event('wildbound-web-update-found'));setBusy(false);return;
        }
      }catch{announce('Could not check the offline installation. Reopen Gameplay Settings and retry.');setBusy(false);return;}
      announce('Saving before loading the new build…');
      try {
        await save();
        const launch = new URL(alpha);
        launch.searchParams.set('build', available);
        launch.searchParams.set('reload', Date.now());
        location.replace(launch.href);
      } catch {
        announce('Could not save progress. Wildbound is still open. Try again.');
        setBusy(false);
      }
      return;
    }

    announce('Checking for a newer Alpha build…');
    const request = new URL('web-build.json', alpha);
    request.searchParams.set('check', Date.now());
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(request, {cache: 'no-store', signal: controller.signal});
      if (!response.ok) throw Error('Release information unavailable');
      const {version} = await response.json();
      if (typeof version !== 'string' || !releaseVersion.test(version)) throw Error('Invalid release version');
      if (newerVersion(version, current)) {
        const offline=await window.wildboundOfflineStatus?.();
        if(offline&&newerVersion(version,offline.version)){
          announce('Offline '+offline.version+' is installed. Download '+version+' using Offline Play below before switching.');
          available=null;button.textContent='Check for updates';window.dispatchEvent(new Event('wildbound-web-update-found'));return;
        }
        available = version;
        button.textContent = 'Save and update Wildbound';
        announce('Alpha ' + version + ' is available.');
      } else if (version === current) {
        announce('You have the latest Alpha build.');
      } else {
        announce('You are running a newer build than Alpha.');
      }
    } catch {
      announce('Could not check for updates. Try again.');
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  };
}
