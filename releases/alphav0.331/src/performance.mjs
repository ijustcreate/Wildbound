// Small bounded diagnostics: measurements are opt-in and never saved with a game.
export class FrameMetrics {
  constructor() {
    this.enabled = false;
    this.samples = {};
    this.last = 0;
  }
  record(name, ms) {
    if (!this.enabled) return;
    const list = (this.samples[name] ||= []);
    list.push(ms);
    if (list.length > 240) list.shift();
  }
  measure(name, fn) {
    if (!this.enabled) return fn();
    const t = performance.now();
    try {
      return fn();
    } finally {
      this.record(name, performance.now() - t);
    }
  }
  summary() {
    return Object.entries(this.samples)
      .map(([name, list]) => {
        const s = [...list].sort((a, b) => a - b);
        return `${name}: ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} / ${s[Math.floor((s.length - 1) * 0.95)].toFixed(1)} ms`;
      })
      .join(" · ");
  }
  stats(name) {
    const list = this.samples[name] || [];
    if (!list.length) return null;
    const sorted = [...list].sort((a,b)=>a-b);
    return {count:list.length,mean:list.reduce((a,b)=>a+b,0)/list.length,
      p95:sorted[Math.ceil(sorted.length*.95)-1],max:sorted.at(-1),
      over33:list.filter(ms=>ms>33.34).length};
  }
  reset() { this.samples = {}; }
}
export class FixedClock {
  constructor(step = 1 / 60) {
    this.step = step;
    this.remainder = 0;
    this.dropped = 0;
    this.pending = 0;
  }
  // Keep 60 Hz under normal load. When behind, combine whole time slices
  // into evenly sized updates within the world's 50 ms movement limit.
  // A long suspension must not replay seconds of stale input.
  advancePlay(elapsed,update) {
    // A missed paint must not synchronously repay up to ten 50ms updates
    // and cause another missed paint. Retain accepted game time as bounded
    // debt; ordinary 60Hz fixed slices stay exactly as before.
    const delay=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    const suspended=delay>=1;
    const oldDebt=this.pending;
    if(suspended)this.dropped+=oldDebt;
    const total=this.remainder+delay+(suspended?0:oldDebt);
    const due=Math.max(0,Math.floor((total+1e-9)/this.step));
    // Preserve the previous accepted time ceiling (500ms following an
    // actual suspension; otherwise 500ms plus 250ms deferred). Unlike the
    // old clock, pay it across draws instead of all on the animation thread.
    const accepted=Math.min(due,Math.floor(((suspended?.5:.75)+1e-9)/this.step));
    const cap=Math.max(1,Math.floor((.1+1e-9)/this.step));
    const active=Math.min(accepted,cap);
    this.pending=(accepted-active)*this.step;
    this.dropped+=(due-accepted)*this.step;
    this.remainder=Math.max(0,total-due*this.step);
    if(active<=3){
      for(let i=0;i<active;i++)update(this.step,i===active-1);
      return active;
    }
    const seconds=active*this.step,steps=Math.ceil(seconds/.05-1e-9);
    for(let i=0;i<steps;i++)update(seconds/steps,i===steps-1);
    return steps;
  }
  advance(elapsed, update) {
    const total=this.remainder+(Number.isFinite(elapsed)?Math.max(0,elapsed):0);
    const due=Math.floor((total+1e-9)/this.step),steps=Math.min(due,3);
    // Never repay an old stall on later frames or integrate a huge physics
    // step through a wall. Keep the fractional phase for presentation.
    this.dropped+=(due-steps)*this.step;
    this.remainder=Math.max(0,total-due*this.step);
    for(let i=0;i<steps;i++)update(this.step,i===steps-1);
    return steps;
  }
  reset() {
    this.remainder = 0;
    this.dropped = 0;
    this.pending = 0;
  }
}
const indices = new WeakMap();
export function nearbyScenery(list, x, y, radius = 0) {
  let index = indices.get(list);
  if (!index || index.length !== list.length) {
    index = { length: list.length, cells: new Map(), margin: 0 };
    for (const p of list) {
      const key = `${Math.floor(p.x / 128)},${Math.floor(p.y / 128)}`;
      if (!index.cells.has(key)) index.cells.set(key, []);
      index.cells.get(key).push(p);
      index.margin = Math.max(index.margin, p.size || 128,p.width||0,p.depth||0);
    }
    indices.set(list, index);
  }
  const range = radius + index.margin,
    result = [];
  for (
    let cy = Math.floor((y - range) / 128);
    cy <= Math.floor((y + range) / 128);
    cy++
  )
    for (
      let cx = Math.floor((x - range) / 128);
      cx <= Math.floor((x + range) / 128);
      cx++
    )
      for (const p of index.cells.get(`${cx},${cy}`) || []) result.push(p);
  return result;
}
