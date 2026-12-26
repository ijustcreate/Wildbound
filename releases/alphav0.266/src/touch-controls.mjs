const preference = 'wildbound-touch-controls';
const thumbActions = {interact: 'Interact', attack: 'Attack', jump: 'Jump', dodge: 'Dash', block: 'Guard'};
const utilityActions = {pause: 'Pause', potion: 'Potion', inventory: 'Pack'};
const actionButtons = actions => Object.entries(actions).map(([action, label]) =>
  `<button type="button" data-touch-action="${action}">${label}</button>`).join('');

export function portraitTouchCanvas(canvas) {
  const doc = canvas?.ownerDocument;
  const view = doc?.defaultView;
  return canvas?.id === 'game-canvas' && !!view && !view.desktop &&
    doc.body.classList.contains('touch-input-enabled') && view.innerHeight >= view.innerWidth;
}

export function mountTouchControls({option, join, pause, settings}) {
  if (window.desktop) return null;
  const coarse = matchMedia('(pointer: coarse)');
  const select = option.querySelector('select');
  select.value = localStorage.getItem(preference) || 'auto';
  if (!select.value) select.value = 'auto';
  option.hidden = false;

  const overlay = document.createElement('aside');
  overlay.className = 'touch-controls';
  overlay.setAttribute('aria-label', 'On-screen controls');
  overlay.hidden = true;
  overlay.innerHTML = `
    <button class="touch-join" type="button">Join by touch</button>
    <div class="touch-pad" aria-label="Movement joystick"><span></span></div>
    <div class="touch-arcade" role="group" aria-label="Arcade D-pad" inert aria-hidden="true">
      ${Object.entries({up:'▲',left:'◀',right:'▶',down:'▼'}).map(([direction, arrow]) => `<button type="button" data-touch-action="tv${direction}" aria-label="Arcade ${direction}">${arrow}</button>`).join('')}
    </div>
    <div class="touch-actions" role="group" aria-label="Adventure actions">${actionButtons(thumbActions)}</div>
    <div class="touch-utilities" role="group" aria-label="Utility actions">${actionButtons(utilityActions)}</div>`;
  document.body.append(overlay);
  const joinButton = overlay.querySelector('.touch-join');
  const pad = overlay.querySelector('.touch-pad');
  const thumb = pad.firstElementChild;
  const arcadePad = overlay.querySelector('.touch-arcade');
  const actions = overlay.querySelector('.touch-actions');
  const utilities = overlay.querySelector('.touch-utilities');
  const buttons = overlay.querySelectorAll('[data-touch-action]:not([data-touch-action="pause"])');
  const guardButton = actions.querySelector('[data-touch-action="block"]');
  const attackButton = actions.querySelector('[data-touch-action="attack"]');
  const pressed = new Map();
  const pulses = new Map();
  let stick = null;
  let aim = null;
  let guardOrigin = null;
  let guardAttack = false;
  let context = '';
  let arcadeActive = false;

  const enabled = () => select.value === 'on' || (select.value === 'auto' && coarse.matches);
  const resetGuardDrag = () => {
    guardOrigin = null;
    guardButton.style.transform = '';
    attackButton.removeAttribute('data-guard-target');
  };
  const reset = () => {
    stick = aim = null;
    guardAttack = false;
    resetGuardDrag();
    pressed.clear();
    pulses.clear();
    thumb.style.transform = '';
    for (const button of buttons) button.removeAttribute('data-held');
  };
  select.addEventListener('change', () => {
    localStorage.setItem(preference, select.value);
    reset();
  });
  // Re-read the live viewport on rotation; some mobile WebKit versions retain
  // the previous dynamic viewport unit until browser chrome changes.
  const resizeViewport = () => {
    document.documentElement.style.setProperty('--mobile-viewport-height', `${window.innerHeight}px`);
    reset();
  };
  resizeViewport();
  window.addEventListener('resize', resizeViewport);
  window.visualViewport?.addEventListener('resize', resizeViewport);
  window.addEventListener('orientationchange', () => requestAnimationFrame(resizeViewport));
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  joinButton.onclick = join;
  utilities.querySelector('[data-touch-action="pause"]').onclick = pause;
  overlay.addEventListener('contextmenu', event => event.preventDefault());

  const drag = (event, origin, radius) => {
    const x = (event.clientX - origin.left - origin.width / 2) / radius;
    const y = (event.clientY - origin.top - origin.height / 2) / radius;
    const length = Math.hypot(x, y);
    if (length < .12) return {x: 0, y: 0};
    return {x: x / Math.max(1, length), y: y / Math.max(1, length)};
  };
  const overAttack = event => {
    const {left, top, width, height} = attackButton.getBoundingClientRect();
    return Math.hypot((event.clientX - left) * 2 / width - 1, (event.clientY - top) * 2 / height - 1) <= 1;
  };
  const moveGuard = event => {
    const x = event.clientX - guardOrigin.left - guardOrigin.width / 2;
    const y = event.clientY - guardOrigin.top - guardOrigin.height / 2;
    guardButton.style.transform = `translate(${x}px, ${y}px)`;
    attackButton.toggleAttribute('data-guard-target', overAttack(event));
  };
  const moveStick = event => {
    if (event.pointerId !== stick?.id) return;
    Object.assign(stick, drag(event, stick.origin, stick.radius));
    thumb.style.transform = `translate(${stick.x * stick.radius}px, ${stick.y * stick.radius}px)`;
  };
  pad.onpointerdown = event => {
    if (stick || event.button !== 0) return;
    event.preventDefault();
    const origin = pad.getBoundingClientRect();
    stick = {id: event.pointerId, origin, radius: origin.width * .32};
    pad.setPointerCapture(event.pointerId);
    moveStick(event);
  };
  pad.onpointermove = moveStick;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = event => {
    if (event.pointerId !== stick?.id) return;
    stick = null;
    thumb.style.transform = '';
  };

  for (const button of buttons) {
    const action = button.dataset.touchAction;
    button.onpointerdown = event => {
      if (action.startsWith('tv') && !arcadeActive) return;
      if (event.button !== 0 || pressed.has(action)) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.setAttribute('data-held', '');
      pressed.set(action, {id: event.pointerId, since: performance.now()});
      if (action === 'attack') aim = {origin: button.getBoundingClientRect(), x: 0, y: 0};
      if (action === 'block') {
        guardOrigin = button.getBoundingClientRect();
        moveGuard(event);
      }
    };
    button.onpointermove = event => {
      if (event.pointerId !== pressed.get(action)?.id) return;
      if (action === 'attack' && aim) {
        Object.assign(aim, drag(event, aim.origin, 42));
      }
      if (action === 'block' && guardOrigin) moveGuard(event);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
      const press = pressed.get(action);
      if (event.pointerId !== press?.id) return;
      if (event.type === 'pointerup') {
        if (action === 'block' && overAttack(event)) guardAttack = true;
        else pulses.set(action, press.since + 100);
      }
      pressed.delete(action);
      button.removeAttribute('data-held');
      if (action === 'attack') aim = null;
      if (action === 'block') resetGuardDrag();
    };
    button.onclick = event => {
      if (event.detail === 0) pulses.set(action, performance.now() + 100);
    };
  }

  return {
    enabled,
    settings,
    read({screen, playing, canJoin, arcade = false}, now) {
      const next = enabled() ? playing ? screen : canJoin ? 'join' : '' : '';
      if (next !== context) {
        reset();
        context = next;
        overlay.hidden = !next;
        joinButton.hidden = next !== 'join';
        pad.hidden = actions.hidden = utilities.hidden = next === 'join';
      }
      document.body.classList.toggle('touch-input-enabled', enabled());
      document.body.classList.toggle('touch-input-playing', next === 'play' || next === 'lobby');
      const nextArcade = !!(playing && next === 'lobby' && arcade);
      if (nextArcade !== arcadeActive) {
        arcadeActive = nextArcade;
        overlay.classList.toggle('touch-arcade-active', arcadeActive);
        arcadePad.inert = !arcadeActive;
        arcadePad.setAttribute('aria-hidden', String(!arcadeActive));
        for (const button of arcadePad.querySelectorAll('button')) {
          pressed.delete(button.dataset.touchAction);
          pulses.delete(button.dataset.touchAction);
          button.removeAttribute('data-held');
        }
      }
      if (!playing || !next) return null;
      const held = action => pressed.has(action) || (pulses.get(action) ?? 0) > now;
      const triggeredGuardAttack = guardAttack; guardAttack = false;
      const x = stick?.x ?? 0, y = stick?.y ?? 0;
      return {
        touchArcade: arcadeActive,
        x, y, walkX: x, walkY: y, aimX: aim?.x ?? 0, aimY: aim?.y ?? 0,
        interact: held('interact'), lobbyInteract: held('interact'), resurrect: held('interact'),
        attack: held('attack') || triggeredGuardAttack, jump: held('jump'), dodge: held('dodge'), block: held('block') || triggeredGuardAttack,
        potion: held('potion'), inventory: held('inventory'),
        tvLeft: arcadeActive ? held('tvleft') : x < -.3,
        tvRight: arcadeActive ? held('tvright') : x > .3,
        tvUp: arcadeActive ? held('tvup') : y < -.3,
        tvDown: arcadeActive ? held('tvdown') : y > .3,
        tvA: held('jump'), tvX: held('attack'),
      };
    },
    reset,
  };
}
