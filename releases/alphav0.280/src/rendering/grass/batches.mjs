// A patch overlaps at most two cells per axis. Keep the original strict
// tests and patch order, including negative chunks and roots on a seam.
export function indexPatches(patches, previous) {
  if (previous && previous.positions.length === patches.length &&
      patches.every((p,i) => {
        const last = previous.positions[i];
        return p === last.patch && p.x === last.x && (p.rootY ?? p.y) === last.y;
      })) return previous;
  const cells = new Map();
  const positions = patches.map(p => {
    const x = p.x, y = p.rootY ?? p.y;
    const cx = Math.floor(x / 256), cy = Math.floor(y / 256);
    for (let dy = -1; dy <= 1; dy++) {
      const j = cy+dy;
      if (!(Math.abs(y-j*256-128) < 160)) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const i = cx+dx;
        if (!(Math.abs(x-i*256-128) < 180)) continue;
        const key = i+','+j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(p);
      }
    }
    return {patch:p, x, y};
  });
  return {positions, cells};
}

// Merge stable back layers on the GPU. Never read instances back to JS.
// The shader consumes attributes, not gl_InstanceID. Preserve draw order.
// During travel or streaming, use the original individual buffers.
export function backLayer(gl, buffer, batches, prior) {
  const bytes = batches.reduce((n,b) => n + b.bytes, 0);
  if (batches.length < 2 || !bytes || bytes > 4*1024*1024) return null;
  if (!prior || prior.batches.length !== batches.length ||
      batches.some((b,i) => prior.batches[i] !== b)) return {batches};
  if (prior.merged) return prior;
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer);
  gl.bufferData(gl.COPY_WRITE_BUFFER, bytes, gl.STATIC_DRAW);
  let offset = 0;
  for (const b of batches) {
    if (!b.bytes) continue;
    gl.bindBuffer(gl.COPY_READ_BUFFER, b.buffer);
    gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, offset, b.bytes);
    offset += b.bytes;
  }
  gl.bindBuffer(gl.COPY_READ_BUFFER, null);
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
  return {batches, merged:[{buffer, count:bytes/32}], bytes};
}
