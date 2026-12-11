let wallpaper, requested, pending = false;

const boundsKey = bounds => JSON.stringify([bounds?.x, bounds?.y, bounds?.width, bounds?.height]);

export function prepareNothingBackdrop(platform, content, displays) {
  if (!platform?.backdrop || !content || pending) return;
  const contentKey = boundsKey(content);
  const requestKey = JSON.stringify([contentKey, (displays || []).map(boundsKey)]);
  if (requestKey === requested) return;
  requested = requestKey;
  pending = true;
  platform.backdrop().then(sample => {
    if (!sample || boundsKey(sample.bounds) !== contentKey || !sample.width || !sample.height) return;
    const bytes = Uint8ClampedArray.from(atob(sample.data), value => value.charCodeAt(0));
    if (bytes.length !== sample.width * sample.height * 4) return;
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(sample.width, sample.height) : document.createElement('canvas');
    canvas.width = sample.width;
    canvas.height = sample.height;
    canvas.getContext('2d').putImageData(new ImageData(bytes, canvas.width, canvas.height), 0, 0);
    wallpaper = { canvas, bounds: sample.bounds };
  }).catch(() => {}).finally(() => { pending = false; });
}

function contentViewport(renderer) {
  const screen = renderer.nothingScreen;
  const canvas = (screen?.canvas || renderer.canvas).getBoundingClientRect();
  if (!screen || !renderer.cell) return canvas;
  const { x, y, w, h } = renderer.cell;
  return { left: canvas.left + x * canvas.width / screen.w, top: canvas.top + y * canvas.height / screen.h,
    width: w * canvas.width / screen.w, height: h * canvas.height / screen.h };
}

export function drawNothingBackdrop(ctx, bounds, renderer) {
  if (!wallpaper || !renderer) return;
  const view = contentViewport(renderer);
  if (!(view.width > 0 && view.height > 0)) return;
  const sx = (bounds.right - bounds.left) / view.width, sy = (bounds.bottom - bounds.top) / view.height;
  const width = globalThis.innerWidth || wallpaper.bounds.width;
  const height = globalThis.innerHeight || wallpaper.bounds.height;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha *= .88;
  // The desktop stays in window coordinates as the world-space rim moves over it.
  ctx.drawImage(wallpaper.canvas, bounds.left - view.left * sx, bounds.top - view.top * sy, width * sx, height * sy);
  ctx.restore();
}
