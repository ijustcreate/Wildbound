import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
const caches = new WeakMap();
const LIMIT = 36;

// Paint a low-resolution ground color layer for the current view while the
// worker prepares the full biome raster. A 512-unit tile needs 256 samples.
export function drawRailwayFloorFallback(context, design, x, y, span, sample, color, layer = 'surface', bounds, texture = false) {
  let cache = caches.get(design);
  if (!cache) caches.set(design, cache = new Map());
  const key = `${layer}:${span}:${sample}:${x}:${y}:${texture?1:0}`;
  const size = Math.ceil(span / sample), density=texture?4:1;
  let entry = cache.get(key);
  if (entry&&railwayRasterReady(entry.canvas)) cache.delete(key);
  else {
    const {canvas}=railwayRaster(size*density,size*density,'floor-preview');
    entry = {canvas, filled: new Uint8Array(size * size), remaining: size * size};
  }
  const {canvas, filled} = entry;
  if (entry.remaining) {
    // Keep the original world-aligned sample grid and full-tile blit. One
    // cell of overscan covers camera snapping and fractional zoom. A second
    // pane can reveal a disjoint corner without filling the space between.
    const left = bounds ? Math.max(0, Math.floor((bounds.left - x) / sample) - 1) : 0;
    const right = bounds ? Math.min(size, Math.ceil((bounds.right - x) / sample) + 1) : size;
    const top = bounds ? Math.max(0, Math.floor((bounds.top - y) / sample) - 1) : 0;
    const bottom = bounds ? Math.min(size, Math.ceil((bounds.bottom - y) / sample) + 1) : size;
    const paint = canvas.getContext('2d',{willReadFrequently:true});
    for (let row = top; row < bottom; row++) for (let column = left; column < right; column++) {
      const index = row * size + column;
      if (filled[index]) continue;
      paint.fillStyle = color(x + (column + .5) * sample, y + (row + .5) * sample);
      paint.fillRect(column*density, row*density, density, density);
      if(texture){
        // A dry, low-cost preview retains world-aligned pixel grain while the
        // worker's full native terrain/grass raster is still in transit.
        const wx=x+column*sample,wy=y+row*sample;
        const n=Math.imul(wx+23,374761393)^Math.imul(wy+71,668265263);
        paint.fillStyle='rgba(205,220,155,.12)';paint.fillRect(column*density+((n>>>4)&3),row*density+(n&3),1,1);
        paint.fillStyle='rgba(25,45,34,.12)';paint.fillRect(column*density+((n>>>9)&3),row*density+((n>>>14)&3),1,1);
      }
      filled[index] = 1;
      entry.remaining--;
    }
  }
  cache.set(key, entry);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value);
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, x, y, span, span);
}
