// Only an explicit join claims a device. Pointer motion and stick drift are ignored.
export function landingPadActive(pad) {
  return pad?.connected !== false && !!pad?.buttons?.some(button => button?.pressed || button?.value > .5);
}

export class LobbyLanding {
  constructor({area, available, join, touch}) {
    // The native handheld has a built-in controller and no touch or keyboard UI.
    const handheld = globalThis.wildboundHandheld?.enabled === true;
    if (handheld) touch = null;
    const prompt = handheld
      ? '<div class="landing-join" role="note" aria-label="Press any button to start Wildbound"><span>Press any button to start</span><small>HANDHELD EDITION</small></div>'
      : '<div class="landing-join" role="note" aria-label="Press a keyboard key or controller button to start Wildbound"><span>Press any key or controller button to start</span><small>Keyboard · Controller</small></div>';
    Object.assign(this, {available, join});
    this.releasePads = new Set();
    this.node = document.createElement('section');
    this.node.className = 'lobby-landing' + (touch ? ' has-touch-landing' : '');
    this.node.setAttribute('aria-label', 'Welcome to Wildbound');
    this.node.innerHTML = `<div class="landing-scene"><picture>${touch ? '<source media="(orientation: portrait) and (max-width: 1024px)" srcset="assets/wildbound-landing-mobile-v1.png">' : ''}<img src="assets/wildbound-landing-v1.png" alt="Wildbound: two explorers around an open magical board, with a lion and skeleton warriors in the jungle." fetchpriority="high"></picture>${prompt}</div>`;
    if (touch) {
      const entry = document.createElement('div');
      entry.className = 'landing-touch';
      entry.innerHTML = '<p class="landing-invitation">Your adventure awaits</p><button type="button" data-start-touch><span aria-hidden="true">✦</span> Play with touch <span aria-hidden="true">→</span></button><button type="button" data-input-settings>Input settings</button><small>Playing with a controller? <br>Press any button to join.</small>';
      const play = entry.querySelector('[data-start-touch]');
      play.onclick = () => this.activate('keyboard');
      entry.querySelector('[data-input-settings]').onclick = touch.settings;
      this.node.querySelector('.landing-join').after(entry);
      this.touchPlay = play;
      this.touch = touch;
    }
    area.append(this.node);
    this.lastResize=-Infinity;
    window.addEventListener('resize',()=>{this.lastResize=performance.now();});
    this.sync();
  }
  get active() { return this.available() && !document.querySelector('dialog[open]'); }
  sync() {
    const hidden = !this.available();
    this.node.hidden = hidden;
    if (this.touch && !hidden) this.touchPlay.hidden = !this.touch.enabled();
  }
  activate(device, pad) {
    if (!this.active) return false;
    const player = this.join(device, pad);
    if (!player) return false;
    if (pad && landingPadActive(pad)) this.suppressUntilRelease(pad);
    this.sync();return true;
  }
  handleKey(event) {
    if (!this.active || event.repeat || event.isComposing || event.key==='Tab'||event.ctrlKey||event.metaKey||event.altKey || (event.target.closest?.('#party-menu, .landing-touch') && ['Enter','Space'].includes(event.code))) return false;
    if (!this.activate('keyboard')) return false;
    event.preventDefault();event.stopImmediatePropagation();return true;
  }
  suppressUntilRelease(pad) { this.releasePads.add(pad.index); }
  waitingForRelease(pad) {
    if (!this.releasePads.has(pad.index)) return false;
    if (!landingPadActive(pad)) this.releasePads.delete(pad.index);
    return true;
  }
}
