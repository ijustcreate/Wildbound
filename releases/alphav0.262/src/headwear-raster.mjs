// Rasterize adjacent cells together before the camera or equipment fit applies
// a fractional transform. Keep recording pens on the original rectangle path.
const images = new Map();
const limit = 256;

export function paintHeadwear(c, x, y, key, paint) {
  if (!c.canvas || !c.drawImage || typeof document === 'undefined') {
    return paint(c, x, y);
  }
  let entry = images.get(key);
  if (!entry) {
    const cells = [];
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    const pen = {
      fillStyle: '#000',
      fillRect(dx, dy, w, h) {
        if (!w || !h) return;
        left = Math.min(left, dx);
        top = Math.min(top, dy);
        right = Math.max(right, dx + w);
        bottom = Math.max(bottom, dy + h);
        cells.push([dx, dy, w, h, this.fillStyle]);
      }
    };
    if (!paint(pen, 0, 0)) return false;
    if (!cells.length) return true;
    const image = document.createElement('canvas');
    image.width = right - left;
    image.height = bottom - top;
    const ctx = image.getContext('2d');
    for (const [dx, dy, w, h, color] of cells) {
      ctx.fillStyle = color;
      ctx.fillRect(dx - left, dy - top, w, h);
    }
    entry = {image, left, top};
    if (images.size >= limit) images.delete(images.keys().next().value);
    images.set(key, entry);
  }
  const smoothing = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  try {
    c.drawImage(entry.image, x + entry.left, y + entry.top);
  } finally {
    c.imageSmoothingEnabled = smoothing;
  }
  return true;
}
