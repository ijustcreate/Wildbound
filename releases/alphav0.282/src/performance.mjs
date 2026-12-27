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
    // Smooth occasional long frames with at most one extra 50 ms update
    // per draw. Never carry input across a suspension.
    const delay=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    const repay=delay<.45?Math.min(.05,this.pending):0;
    this.pending-=repay;
    elapsed=delay+repay;
    const total=this.remainder+elapsed;
    const due=Math.floor((total+1e-9)/this.step);
    if(due<=3)return this.advance(elapsed,update);
    const seconds=Math.min(.5,due*this.step);
    const steps=Math.ceil(seconds/.05-1e-9);
    const excess=due*this.step-seconds;
    if(delay>=1){
      this.dropped+=this.pending+excess;this.pending=0;
    }else{
      const keep=Math.min(.25-this.pending,excess);
      this.pending+=keep;this.dropped+=excess-keep;
    }
    this.remainder=Math.max(0,total-due*this.step);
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
