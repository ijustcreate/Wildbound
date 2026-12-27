import {classicRequirement,canStartClassic,classicAreaStatus,partyClassicAreas,characterWildsUnlocked} from './classic-discovery.mjs';

const MODE_LABELS = [
  ['final', 'Wildbound', 'Begin together at the Homestead', 'Start together at the Homestead and let the board open the Wilds.'],
  ['classic', 'Classic', 'A single destination', 'Start at the board in one destination.'],
  ['wilds', 'The Wilds', 'Explore on foot or by rail', 'Start a fresh expedition in the Homestead and explore on foot or by train.'],
];

export const wildsRequirement = 'Each explorer must complete Wildbound or travel through its board portal first.';
export function wildsUnlocked(game) {
  return game.players.length > 0 && game.players.every(p => p.profileId && characterWildsUnlocked(p));
}

export function lobbyWildsChoice(game) {
  if (game.wildsChoice === 'wilds' && !wildsUnlocked(game)) return 'final';
  if (game.wildsChoice === null && !game.houseWorldsEnabled && !canStartClassic(game.players,game.environment)) return 'final';
  // Null is a saved Classic or Wildbound choice. Only an unset choice defaults.
  return game.wildsChoice === undefined ? 'final' : game.wildsChoice;
}

function paintRailwayCrest(canvas) {
  const context = canvas.getContext('2d');
  canvas.width = canvas.height = 32;
  const rectangle = (color, x, y, width, height) => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };
  rectangle('#86755e', 4, 22, 24, 3);
  rectangle('#c6c2a2', 6, 26, 20, 2);
  rectangle('#577fa1', 7, 8, 10, 15);
  rectangle('#a1c7d4', 9, 10, 5, 5);
  rectangle('#376485', 17, 12, 8, 11);
  rectangle('#99b0ba', 22, 8, 3, 5);
  rectangle('#f5bf68', 25, 15, 3, 4);
  rectangle('#262e35', 9, 21, 6, 6);
  rectangle('#262e35', 20, 21, 6, 6);
}

function paintFinalGameCrest(canvas) {
  const context = canvas.getContext('2d');
  canvas.width = canvas.height = 32;
  // The Homestead board is lit from the upper left, with a gold pawn at its center.
  for (const [color, x, y, width, height] of [
    ['#182b25', 3, 16, 26, 13],
    ['#51301c', 4, 14, 24, 12],
    ['#9c5c30', 4, 13, 24, 10],
    ['#df9e4e', 5, 12, 22, 10],
    ['#345548', 8, 14, 16, 6],
    ['#7cb19b', 8, 14, 16, 1],
    ['#426e58', 8, 18, 16, 2],
    ['#f1bf69', 5, 22, 22, 1],
    ['#704022', 7, 25, 3, 3],
    ['#704022', 22, 25, 3, 3],
    ['#203b32', 11, 18, 11, 2],
    ['#905526', 11, 16, 10, 2],
    ['#d48f36', 12, 14, 8, 2],
    ['#f1bd50', 14, 8, 4, 7],
    ['#f1bd50', 13, 7, 6, 4],
    ['#fff0aa', 14, 6, 4, 2],
    ['#fff0aa', 14, 8, 1, 2],
    ['#d6aa58', 23, 7, 3, 1],
    ['#d6aa58', 24, 6, 1, 3],
  ]) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }
}

export function buildExpeditionMenu({panel, member, player, game, select, mode, drawIcon, accept, close, highlight, details}) {
  const options = [...select.options].filter(option => option.value !== 'house').sort((a,b) => a.value === 'random' ? 1 : b.value === 'random' ? -1 : 0);
  const committedMap = options.find(option => option.value === select.value)?.value || 'forest';
  const continuingDraft = !!member.expeditionDraft;
  const draft = member.expeditionDraft ||= {
    adventureMode: lobbyWildsChoice(game) ?? (game.houseWorldsEnabled ? 'final' : 'classic'),
    boundless: mode.value === 'boundless',
    map: committedMap,
  };
  const locked = !wildsUnlocked(game);
  panel.wildsLocked = locked;
  panel.classicKey=partyClassicAreas(game.players).join(',');
  if (locked && draft.adventureMode === 'wilds') draft.adventureMode = 'final';
  panel.replaceChildren();
  panel.classList.add('expedition-menu');
  panel.setAttribute('aria-label', `Expedition choices for ${player.name}`);
  const node = (tag, cls, text, parent = panel) => {
    const element = document.createElement(tag);
    element.className = cls;
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  };
  const button = (cls, label, action, parent) => {
    const control = node('button', cls, '', parent);
    control.type = 'button';
    control.setAttribute('aria-label', label);
    control.onclick = () => {
      member.focus = controls().indexOf(control);
      action();
    };
    return control;
  };
  const copy = (control, title, description) => {
    const wrapper = node('span', 'expedition-copy', '', control);
    node('strong', '', title, wrapper);
    if (description) node('small', '', description, wrapper);
  };
  for (const [variant, file] of [
    ['unrolled', 'frame-unrolled-v1.png'],
    ['rolled', 'frame-rolled-v2.png'],
    ['rolled-footer', 'frame-rolled-v2.png'],
  ]) {
    const art = node('img', `expedition-skin ${variant}`);
    art.src = new URL(`../assets/ui/expedition/${file}`, import.meta.url).href;
    art.alt = '';
    art.draggable = false;
  }
  const header = node('header', 'expedition-header');
  const heading = node('div', 'expedition-title', '', header);
  node('h2', 'expedition-heading', 'Choose Your Adventure', heading);
  node('p', 'expedition-owner', player.name, heading);
  const exit = button('expedition-close', 'Cancel expedition choices', close, header);
  exit.textContent = '×';

  const body = node('div', 'expedition-body');
  node('div', 'expedition-adventure-label', 'Adventure Mode', body).setAttribute('aria-hidden', 'true');
  const modeGroup = node('div', 'expedition-modes', '', body);
  modeGroup.setAttribute('role', 'group');
  modeGroup.setAttribute('aria-label', 'Adventure mode');
  const modeOptions = new Map(MODE_LABELS.map(([kind, label, description, accessibleDetails]) => {
    const control = button(`expedition-mode expedition-${kind}`, `${label}. ${accessibleDetails}`, () => {
      draft.adventureMode = kind;
      update();
    }, modeGroup);
    if (kind === 'classic') {
      const art = node('img', 'expedition-crest expedition-sign', '', control);
      art.alt = '';
      art.src = new URL('../assets/ui/expedition/classic-sign-v1.png', import.meta.url).href;
    } else {
      const art = node('canvas', 'expedition-crest', '', control);
      art.setAttribute('aria-hidden', 'true');
      if (kind === 'wilds') paintRailwayCrest(art);
      else paintFinalGameCrest(art);
    }
    if (kind === 'wilds' && locked) {
      control.disabled = true;
      description = 'Play Wildbound first';
      control.title = wildsRequirement;
      control.setAttribute('aria-label', label + '. Locked. ' + wildsRequirement);
    }
    copy(control, label, description);
    node('span', 'expedition-check', '✓', control).setAttribute('aria-hidden', 'true');
    return [kind, control];
  }));
  const toggle = button('expedition-boundless map-mode-toggle', 'Boundless World', () => { draft.boundless = !draft.boundless; update(); }, body);
  toggle.setAttribute('role', 'switch');
  copy(toggle, 'Boundless World', 'Explore without world boundaries.');
  node('i', 'expedition-switch', '', toggle).setAttribute('aria-hidden', 'true');
  const toggleState = node('span', 'expedition-switch-state', 'Off', toggle);
  const starting = node('section', 'expedition-starting', '', body);
  node('h3', 'expedition-map-heading', 'Starting Map', starting);
  const list = node('div', 'expedition-map-list', '', starting);
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Choose starting map');
  const preview = node('p', 'expedition-map-preview', '', starting);
  const optionName = option => option.value === 'random' ? 'Random' : option.text;
  const describe = option => classicAreaStatus(game.players,player,option.value) || details?.[option.value] || `Explore ${optionName(option)}.`;
  const selectedOption = () => options.find(option => option.value === draft.map);
  const showPreview = option => {
    previewName.textContent = option ? optionName(option) : '';
    previewDetail.textContent = option ? describe(option) : '';
  };
  const previewName = node('strong', 'expedition-map-name', '', preview);
  const previewDetail = node('span', 'expedition-map-detail', '', preview);
  for (const option of options) {
    const label = optionName(option);
    const control = button('expedition-map map-choice', `${label}. ${describe(option)}`, () => {
      draft.map = option.value;
      update();
    }, list);
    control.dataset.map = option.value;
    control.disabled=!canStartClassic(game.players,option.value);
    if(control.disabled){control.title=classicRequirement;control.setAttribute('aria-label',label+'. Locked. '+classicRequirement);}
    else if(classicAreaStatus(game.players,player,option.value))control.title=classicAreaStatus(game.players,player,option.value);
    control.dataset.mapName = label;
    control.dataset.mapDetail = describe(option);
    const art = node('canvas', 'expedition-icon', '', control);
    art.width = art.height = 64;
    art.setAttribute('aria-hidden', 'true');
    drawIcon(art.getContext('2d'), option.value, 0, 0, 64);
    copy(control, label);
    node('span', 'expedition-map-selected', '✓', control).setAttribute('aria-hidden', 'true');
    control.addEventListener('pointerenter', () => showPreview(option));
    control.addEventListener('pointerleave', () => showPreview(selectedOption()));
    control.addEventListener('focus', () => {
      member.focus = controls().indexOf(control);
      highlight();
      showPreview(option);
    });
    control.addEventListener('blur', () => showPreview(selectedOption()));
  }

  const footer = node('footer', 'expedition-footer');
  const status = node('p', 'expedition-status', '', footer);
  status.setAttribute('role', 'status');
  const done = button('expedition-accept', 'Save expedition choices', async () => {
    done.disabled = true;
    status.textContent = '';
    try {
      const result = await accept({...draft, boundless: draft.adventureMode === 'classic' && draft.boundless});
      if (result?.ok === false) status.textContent = result.reason || 'Unable to save expedition choices.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      if (panel.isConnected) done.disabled = draft.adventureMode==='classic'&&!canStartClassic(game.players,draft.map);
    }
  }, footer);
  done.textContent = '✓ OK';
  const controls = () => [...panel.querySelectorAll('button')];
  const focusable = () => controls().filter(control => !control.disabled && !control.closest('[hidden]'));
  const currentMode = () => modeOptions.get(draft.adventureMode);
  function update() {
    const chosen = currentMode();
    const classic = draft.adventureMode === 'classic';
    if(classic&&!canStartClassic(game.players,draft.map)){
      draft.map=options.find(option=>canStartClassic(game.players,option.value))?.value||'';
    }
    done.disabled=classic&&!canStartClassic(game.players,draft.map);
    status.textContent=done.disabled?classicRequirement:'';
    panel.classList.toggle('is-classic', classic);
    modeOptions.forEach(control => control.setAttribute('aria-pressed', String(control === chosen)));
    toggle.hidden = starting.hidden = !classic;
    toggle.setAttribute('aria-checked', String(draft.boundless));
    toggleState.textContent = draft.boundless ? 'On' : 'Off';
    panel.dataset.mapPreview = classic ? draft.map : 'forest';
    list.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(draft.map === control.dataset.map)));
    showPreview(selectedOption());
    if (!focusable().includes(controls()[member.focus])) member.focus = controls().indexOf(chosen);
    highlight();
  }
  panel.expeditionButtons = focusable;
  panel.expeditionNavigate = ({x = 0, y = 0, accept = false, back = false}) => {
    if (back) { if(done.disabled)close();else done.click(); return; }
    const visible = focusable(), all = controls();
    let current = visible.includes(all[member.focus]) ? all[member.focus] : currentMode();
    if (x || y) {
      const next = x && list.contains(current) ? horizontalMapNeighbor(visible, current, x) : y ? verticalNeighbor(visible, current, y) : null;
      if (next) {
        current = next;
        member.focus = all.indexOf(current);
        current.scrollIntoView({block:'nearest', inline:'nearest', container:'nearest'});
        if (list.contains(current)) showPreview(options.find(option => option.value === current.dataset.map));
        else showPreview(selectedOption());
        highlight();
      }
    }
    if (accept) current.click();
  };
  if (!continuingDraft) member.focus = controls().indexOf(currentMode());
  update();
}

function horizontalMapNeighbor(controls, current, direction) {
  const box = current.getBoundingClientRect();
  let next, nearest = Infinity;
  for (const control of controls) {
    if (!control.dataset.map || control === current) continue;
    const candidate = control.getBoundingClientRect();
    const distance = direction * (candidate.left - box.left);
    if (Math.abs(candidate.top - box.top) < 4 && distance > 0 && distance < nearest) {
      next = control;
      nearest = distance;
    }
  }
  return next;
}

function verticalNeighbor(controls, current, direction) {
  const box = current.getBoundingClientRect();
  let next, best = Infinity;
  for (const control of controls) {
    const candidate = control.getBoundingClientRect();
    const progress = (candidate.top - box.top) * direction;
    if (control === current || progress < 4) continue;
    const distance = progress * 4 + Math.abs(candidate.left - box.left);
    if (distance < best) { next = control; best = distance; }
  }
  return next;
}
