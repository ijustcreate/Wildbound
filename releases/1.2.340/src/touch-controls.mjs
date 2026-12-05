const preference = 'wildbound-touch-controls';
const thumbActions = {interact: 'Interact', attack: 'Attack', jump: 'Jump', dodge: 'Dash', block: 'Guard'};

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
  const preventZoom = event => {
    if (coarse.matches) event.preventDefault();
  };
  // Safari sends these for pinch gestures in Safari tabs and Home Screen web apps.
  window.addEventListener('gesturestart', preventZoom, {passive: false});
  window.addEventListener('gesturechange', preventZoom, {passive: false});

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
    <div class="touch-actions" role="group" aria-label="Adventure actions">${actionButtons(thumbActions)}</div>
    <button class="touch-pause" type="button" data-touch-action="pause">Pause</button>`;
  document.body.append(overlay);
  const joinButton = overlay.querySelector('.touch-join');
  const pad = overlay.querySelector('.touch-pad');
  const thumb = pad.firstElementChild;
  const actions = overlay.querySelector('.touch-actions');
  const pauseButton = overlay.querySelector('.touch-pause');
  const buttons = actions.querySelectorAll('[data-touch-action]');
  const pressed = new Map();
  const pulses = new Map();
  let stick = null;
  let aim = null;
  let context = '';

  const enabled = () => select.value === 'on' || (select.value === 'auto' && coarse.matches);
  const reset = () => {
    stick = aim = null;
    pressed.clear();
    pulses.clear();
    thumb.style.transform = '';
    for (const button of buttons) button.removeAttribute('data-held');
  };
  select.addEventListener('change', () => {
    localStorage.setItem(preference, select.value);
    reset();
  });
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  joinButton.onclick = join;
  pauseButton.onclick = pause;
  overlay.addEventListener('contextmenu', event => event.preventDefault());

  const drag = (event, origin, radius) => {
    const x = (event.clientX - origin.left - origin.width / 2) / radius;
    const y = (event.clientY - origin.top - origin.height / 2) / radius;
    const length = Math.hypot(x, y);
    if (length < .12) return {x: 0, y: 0};
    return {x: x / Math.max(1, length), y: y / Math.max(1, length)};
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
      if (event.button !== 0 || pressed.has(action)) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.setAttribute('data-held', '');
      pressed.set(action, {id: event.pointerId, since: performance.now()});
      if (action === 'attack') aim = {origin: button.getBoundingClientRect(), x: 0, y: 0};
    };
    button.onpointermove = event => {
      if (action === 'attack' && aim && event.pointerId === pressed.get(action)?.id) {
        Object.assign(aim, drag(event, aim.origin, 42));
      }
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
      const press = pressed.get(action);
      if (event.pointerId !== press?.id) return;
      if (event.type === 'pointerup') pulses.set(action, press.since + 100);
      pressed.delete(action);
      button.removeAttribute('data-held');
      if (action === 'attack') aim = null;
    };
    button.onclick = event => {
      if (event.detail === 0) pulses.set(action, performance.now() + 100);
    };
  }

  return {
    enabled,
    settings,
    read({screen, playing, canJoin}, now) {
      const next = enabled() ? playing ? screen : canJoin ? 'join' : '' : '';
      if (next !== context) {
        reset();
        context = next;
        overlay.hidden = !next;
        joinButton.hidden = next !== 'join';
        pad.hidden = actions.hidden = pauseButton.hidden = next === 'join';
      }
      document.body.classList.toggle('touch-input-enabled', enabled());
      document.body.classList.toggle('touch-input-playing', next === 'play' || next === 'lobby');
      if (!playing || !next) return null;
      const held = action => pressed.has(action) || (pulses.get(action) ?? 0) > now;
      const x = stick?.x ?? 0, y = stick?.y ?? 0;
      return {
        x, y, walkX: x, walkY: y, aimX: aim?.x ?? 0, aimY: aim?.y ?? 0,
        interact: held('interact'), lobbyInteract: held('interact'), resurrect: held('interact'),
        attack: held('attack'), jump: held('jump'), dodge: held('dodge'), block: held('block'),
        tvLeft: x < -.3, tvRight: x > .3, tvUp: y < -.3, tvDown: y > .3,
        tvA: held('jump'), tvX: held('attack'),
      };
    },
    reset,
  };
}
