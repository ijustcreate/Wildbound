// Composite horizontal pixel slices once and keep the pivot at ground height.
const stacks = new WeakMap();

function stackSpans(layers, squash, lift, angle) {
 const spans = [], cos = Math.cos(angle), sin = Math.sin(angle);
 const pixel = value => Math.ceil(value - .5);
 for (const [index, layer] of layers.entries()) {
  const rise = index * lift;
  for (const [x, y, width, depth, color] of layer) {
   if (width <= 0 || depth <= 0) continue;
   if (angle === 0) {
    const left = pixel(x), top = pixel(y * squash - rise);
    const right = pixel(x + width), bottom = pixel((y + depth) * squash - rise);
    if (right > left && bottom > top) spans.push([left, top, right, bottom, color]);
    continue;
   }
   const corners = [[x, y], [x + width, y], [x + width, y + depth], [x, y + depth]]
    .map(([u, v]) => [u * cos - v * sin, (u * sin + v * cos) * squash - rise]);
   const rows = corners.map(corner => corner[1]);
   for (let row = pixel(Math.min(...rows)); row < pixel(Math.max(...rows)); row++) {
    const scanY = row + .5, edges = [];
    for (let edge = 0; edge < 4; edge++) {
     const [ax, ay] = corners[edge], [bx, by] = corners[(edge + 1) % 4];
     if (scanY < Math.min(ay, by) || scanY >= Math.max(ay, by)) continue;
     edges.push(ax + (bx - ax) * (scanY - ay) / (by - ay));
    }
    const left = pixel(Math.min(...edges)), right = pixel(Math.max(...edges));
    if (right > left) spans.push([left, row, right, row + 1, color]);
   }
  }
 }
 return spans;
}

function paint(c, spans, x, y) {
 for (const [left, top, right, bottom, color] of spans) {
  c.fillStyle = color;
  c.fillRect(x + left, y + top, right - left, bottom - top);
 }
}

function measure(spans) {
 let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
 for (const [x, y, edgeX, edgeY] of spans) {
  left = Math.min(left, x);
  top = Math.min(top, y);
  right = Math.max(right, edgeX);
  bottom = Math.max(bottom, edgeY);
 }
 return {left, top, width:right-left, height:bottom-top};
}

function bake(spans, {left, top, width, height}) {
 const image = document.createElement('canvas');
 image.width = width;
 image.height = height;
 paint(image.getContext('2d'), spans, -left, -top);
 return image;
}

// Layers run from the ground up. Each rectangle is [left, top, width, depth, color].
// Reuse a layers array to share a bake across placements with the same projection.
function stackProjection(layers, {squash = 1, lift = 1, angle = 0, maxProjections = 12} = {}) {
 const key = `${squash},${lift},${angle}`;
 let projections = stacks.get(layers);
 if (!projections) stacks.set(layers, projections = new Map());
 if (!projections.has(key)) {
  const spans = stackSpans(layers, squash, lift, angle);
  const bounds = spans.length ? measure(spans) : {left:0,top:0,width:0,height:0};
  const projection = {bounds,spans};
  if (projections.size >= maxProjections) projections.delete(projections.keys().next().value);
  projections.set(key, projection);
 }
 return projections.get(key);
}

export function castleStackBounds(layers,options) {
 return stackProjection(layers,options).bounds;
}

export function drawCastleStack(c,x,y,layers,options) {
 const projection = stackProjection(layers,options);
 const {bounds} = projection;
 if (!projection.image && bounds.width && typeof document !== 'undefined') {
  projection.image = bake(projection.spans,bounds);
  delete projection.spans;
 }
 const {image,spans} = projection, {left,top} = bounds;
 const px = Math.round(x), py = Math.round(y);
 if (image) {
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(image, px + left, py + top);
  c.restore();
 } else {
  paint(c, spans, px, py);
 }
}
