const caches = new WeakMap();
const LIMIT = 36;

// Paint a low-resolution ground color layer for the current view while the
// worker prepares the full biome raster. A 512-unit tile needs 256 samples.
export function drawRailwayFloorFallback(context, design, x, y, span, sample, color, layer = 'surface', bounds) {
  let cache = caches.get(design);
  if (!cache) caches.set(design, cache = new Map());
  const key = `${layer}:${span}:${sample}:${x}:${y}`;
  const size = Math.ceil(span / sample);
  let entry = cache.get(key);
  if (entry) cache.delete(key);
  else {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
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
    const paint = canvas.getContext('2d');
    for (let row = top; row < bottom; row++) for (let column = left; column < right; column++) {
      const index = row * size + column;
      if (filled[index]) continue;
      paint.fillStyle = color(x + (column + .5) * sample, y + (row + .5) * sample);
      paint.fillRect(column, row, 1, 1);
      filled[index] = 1;
      entry.remaining--;
    }
  }
  cache.set(key, entry);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value);
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, x, y, span, span);
}
