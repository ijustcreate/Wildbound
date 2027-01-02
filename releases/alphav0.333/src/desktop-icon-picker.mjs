import { dialogNeighbour } from './dialog-navigation.mjs';

const directions = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

export function mountDesktopIconPicker(settings, api) {
  if (!api) return;
  const trigger = settings.querySelector('#desktop-icon-open');
  const picker = settings.querySelector('#desktop-icon-picker');
  const grid = picker.querySelector('.desktop-icon-grid');
  const status = picker.querySelector('.desktop-icon-status');
  const done = picker.querySelector('footer button');
  let saving = false;
  let load = 0;
  trigger.hidden = false;

  function select(id) {
    for (const option of grid.children) {
      option.setAttribute('aria-pressed', String(option.dataset.icon === id));
    }
  }

  trigger.addEventListener('click', async () => {
    picker.dataset.ownerDevice = settings.dataset.ownerDevice || '';
    grid.replaceChildren();
    status.textContent = 'Loading shortcut icons…';
    picker.showModal();
    const request = ++load;
    try {
      const { value, error } = await api.list();
      if (!picker.open || request !== load) return;
      if (error) throw Error(error);
      for (const { id, label } of value.icons) {
        const option = document.createElement('button');
        option.type = 'button';
        option.dataset.icon = id;
        option.setAttribute('aria-label', id === value.defaultIcon ? `${label} (default)` : label);
        option.title = option.getAttribute('aria-label');
        const preview = document.createElement('img');
        preview.src = new URL(`../assets/desktop-icons/${id}.png`, import.meta.url);
        preview.alt = '';
        option.append(preview);
        option.addEventListener('click', async () => {
          if (saving) return;
          saving = true;
          try {
            const result = await api.apply(id);
            if (result.error) throw Error(result.error);
            if (picker.open) {
              select(result.value);
              status.textContent = `${label} applied to the desktop shortcut.`;
            }
          } catch (error) {
            if (picker.open) status.textContent = error.message;
          } finally {
            saving = false;
          }
        });
        grid.append(option);
      }
      select(value.active);
      const current = grid.querySelector('[aria-pressed="true"]');
      status.textContent = current ? `Current icon: ${current.title}` : 'Choose an icon for this shortcut.';
      (current || grid.firstElementChild)?.focus();
    } catch (error) {
      if (picker.open && request === load) status.textContent = error.message;
    }
  });

  done.addEventListener('click', () => picker.close());
  picker.addEventListener('close', () => { if (settings.open && !picker.open) trigger.focus(); });
  settings.addEventListener('close', () => { if (!settings.open && picker.open) picker.close(); });
  picker.addEventListener('keydown', event => {
    const direction = directions[event.key];
    if (!direction || !picker.contains(event.target)) return;
    event.preventDefault();
    const next = dialogNeighbour([...grid.children, done], event.target, ...direction);
    next.focus();
  });
}
