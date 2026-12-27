// Vendored geometry subset from Turbo Circuit (MIT), James Barclay (2026), commit 1af73beec3ae179500792bb958b09d93da7deeeb. Full notice docs/licenses/FELIX-ARCADE-RALLY-MIT.txt.
export const TAU = Math.PI * 2;

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;

export function normalizeAngle(angle) {
  return mod(angle + Math.PI, TAU) - Math.PI;
}

export function lerpAngle(from, to, t) {
  return from + normalizeAngle(to - from) * t;
}

export function wrappedDelta(previous, next, length) {
  let delta = next - previous;
  if (delta > length / 2) delta -= length;
  if (delta < -length / 2) delta += length;
  return delta;
}

export function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildTrack(config, samplesPerSegment = config.samplesPerSegment || 44) {
  const points = config.points.map(([x, y]) => ({ x, y }));
  const samples = [];

  for (let segment = 0; segment < points.length; segment += 1) {
    const p0 = points[mod(segment - 1, points.length)];
    const p1 = points[segment];
    const p2 = points[mod(segment + 1, points.length)];
    const p3 = points[mod(segment + 2, points.length)];

    for (let step = 0; step < samplesPerSegment; step += 1) {
      samples.push(catmullRom(p0, p1, p2, p3, step / samplesPerSegment));
    }
  }

  let distance = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const current = samples[index];
    const previous = samples[mod(index - 1, samples.length)];
    const next = samples[mod(index + 1, samples.length)];
    const tangentLength = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
    const tangentX = (next.x - previous.x) / tangentLength;
    const tangentY = (next.y - previous.y) / tangentLength;
    if (index > 0) distance += Math.hypot(current.x - samples[index - 1].x, current.y - samples[index - 1].y);
    Object.assign(current, {
      index,
      tangentX,
      tangentY,
      normalX: -tangentY,
      normalY: tangentX,
      distance,
      angle: Math.atan2(tangentY, tangentX),
    });
  }

  const closingLength = Math.hypot(
    samples[0].x - samples.at(-1).x,
    samples[0].y - samples.at(-1).y,
  );

  const xs = samples.map((sample) => sample.x);
  const ys = samples.map((sample) => sample.y);
  const bounds = {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
  bounds.width = bounds.maxX - bounds.minX;
  bounds.height = bounds.maxY - bounds.minY;
  bounds.centerX = (bounds.minX + bounds.maxX) / 2;
  bounds.centerY = (bounds.minY + bounds.maxY) / 2;

  for (let index = 0; index < samples.length; index += 1) {
    const before = samples[mod(index - 2, samples.length)];
    const after = samples[mod(index + 2, samples.length)];
    samples[index].curvature = Math.abs(normalizeAngle(after.angle - before.angle));
  }

  return {
    ...config,
    samples,
    totalLength: distance + closingLength,
    bounds,
  };
}

export function nearestSample(track, position, hint = null, searchRadius = 32) {
  const { samples } = track;
  let bestIndex = 0;
  let bestDistanceSquared = Infinity;

  if (hint === null || hint === undefined) {
    for (let index = 0; index < samples.length; index += 1) {
      const candidateDistance = distanceSquared(position, samples[index]);
      if (candidateDistance < bestDistanceSquared) {
        bestDistanceSquared = candidateDistance;
        bestIndex = index;
      }
    }
  } else {
    for (let offset = -searchRadius; offset <= searchRadius; offset += 1) {
      const index = mod(hint + offset, samples.length);
      const candidateDistance = distanceSquared(position, samples[index]);
      if (candidateDistance < bestDistanceSquared) {
        bestDistanceSquared = candidateDistance;
        bestIndex = index;
      }
    }
  }

  return {
    index: bestIndex,
    sample: samples[bestIndex],
    distance: Math.sqrt(bestDistanceSquared),
  };
}

export function formatTime(seconds, includeMinutes = true) {
  if (!Number.isFinite(seconds) || seconds < 0) return includeMinutes ? "--:--.---" : "--.---";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  if (!includeMinutes && minutes === 0) return remainder.toFixed(3).padStart(6, "0");
  return `${String(minutes).padStart(2, "0")}:${remainder.toFixed(3).padStart(6, "0")}`;
}

export function ordinal(value) {
  const remainder100 = value % 100;
  if (remainder100 >= 11 && remainder100 <= 13) return `${value}th`;
  if (value % 10 === 1) return `${value}st`;
  if (value % 10 === 2) return `${value}nd`;
  if (value % 10 === 3) return `${value}rd`;
  return `${value}th`;
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

