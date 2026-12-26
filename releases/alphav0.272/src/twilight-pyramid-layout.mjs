import { NORTH_PYRAMID } from './wildbound-north-desert.mjs';

const { x, y } = NORTH_PYRAMID;
export const TWILIGHT_PYRAMID_ROOM = 'twilight-pyramid';
export const TWILIGHT_PYRAMID_RING = Object.freeze({ x, y, outerX: 340, outerY: 240, innerX: 185, innerY: 112 });
export const TWILIGHT_PYRAMID_RETURN = Object.freeze({ x, y: y + 258 });
export const TWILIGHT_PYRAMID_CHAMBER = Object.freeze({ x: 8000, y: 5100, halfWidth: 195, halfDepth: 153 });
export const TWILIGHT_PYRAMID_EXIT = Object.freeze({ x: 8000, y: 5235 });
export const TWILIGHT_PYRAMID_ARRIVAL = Object.freeze({ x: 8000, y: 5180 });
export const TWILIGHT_PYRAMID_FLOOR = Object.freeze([
  [-152, -153], [152, -153], [195, -110], [195, 110],
  [152, 153], [-152, 153], [-195, 110], [-195, -110],
]);
export const VOID_PYRAMID_DOOR_SILL = .34;
export const VOID_PYRAMID_DOOR_CROWN = .9;

const equatorX = 136, equatorY = 82, base = 8, middle = 112, peak = 215;
const rotation = time => Math.PI / 4 + (time % (2 * Math.PI / .22)) * .22;
const bob = time => Math.round(Math.sin(time * 1.09) * 4);

const equatorPoint = angle => [Math.cos(angle) * equatorX, Math.sin(angle) * equatorY];
const project = (point, height) => [point[0], point[1] - height];
const faceArea = (a, b, tip) => (b[0] - a[0]) * (tip[1] - a[1]) - (b[1] - a[1]) * (tip[0] - a[0]);

function doorOnFace(a, b, lift) {
  const tx = b[0] - a[0], ty = b[1] - a[1], span = Math.hypot(tx, ty);
  const sideX = (a[0] + b[0]) / 2, sideY = (a[1] + b[1]) / 2;
  const elevation = base + lift + (middle - base) * VOID_PYRAMID_DOOR_SILL;
  return {
    x: x + sideX * VOID_PYRAMID_DOOR_SILL, y: y + sideY * VOID_PYRAMID_DOOR_SILL, elevation,
    crownElevation: base + lift + (middle - base) * VOID_PYRAMID_DOOR_CROWN,
    normalX: ty / span, normalY: -tx / span, tangentX: tx / span, tangentY: ty / span,
    visible: faceArea(project(a, middle + lift), project(b, middle + lift), [0, -base - lift]) < -1,
  };
}

export function voidPyramidDoorAt(time = 0) {
  const angle = rotation(time);
  return doorOnFace(equatorPoint(angle), equatorPoint(angle + Math.PI / 2), bob(time));
}

export function voidPyramidPose(time = 0) {
  const angle = rotation(time), lift = bob(time);
  const equator = Array.from({ length: 4 }, (_, index) => equatorPoint(angle + index * Math.PI / 2));
  const top = [0, -peak - lift], bottom = [0, -base - lift];
  const rim = equator.map(point => project(point, middle + lift));
  const faces = rim.flatMap((a, index) => {
    const next = (index + 1) % rim.length, b = rim[next];
    const depth = (equator[index][1] + equator[next][1]) / 3;
    return [
      { a, b, tip: top, index, lower: false, depth, visible: faceArea(a, b, top) > 1 },
      { a, b, tip: bottom, index, lower: true, depth, visible: faceArea(a, b, bottom) < -1 },
    ];
  });
  return { top, bottom, faces, door: doorOnFace(equator[0], equator[1], lift) };
}

function withinEllipse(wx, wy, rx, ry) {
  const dx = Math.abs(wx - x), dy = Math.abs(wy - y);
  return dx < rx && dy < ry && (dx / rx) ** 2 + (dy / ry) ** 2 < 1;
}

export function voidPyramidQuicksandAt(wx, wy) {
  const { outerX, outerY, innerX, innerY } = TWILIGHT_PYRAMID_RING;
  return withinEllipse(wx, wy, outerX, outerY) && !withinEllipse(wx, wy, innerX, innerY);
}

export function voidPyramidClearsScenery(wx, wy) {
  const { outerX, outerY } = TWILIGHT_PYRAMID_RING;
  return withinEllipse(wx, wy, outerX + 24, outerY + 24);
}

export function voidPyramidInnerRimAt(wx, wy, radius = 0) {
  const { innerX, innerY } = TWILIGHT_PYRAMID_RING;
  return withinEllipse(wx, wy, innerX + radius, innerY + radius);
}

export function voidPyramidBodyBlocked(wx, wy, radius, height, time = 0, from = null) {
  const elevation = height - bob(time);
  if (elevation <= base || elevation >= peak || Math.abs(wx - x) > equatorX + radius || Math.abs(wy - y) > equatorY + radius) return false;
  const slice = elevation < middle ? (elevation - base) / (middle - base) : (peak - elevation) / (peak - middle);
  const limit = slice + radius * Math.SQRT2 / equatorY;
  const angle = rotation(time), c = Math.cos(angle), s = Math.sin(angle);
  const distance = (px, py) => {
    const dx = (px - x) / equatorX, dy = (py - y) / equatorY;
    return Math.abs(dx * c + dy * s) + Math.abs(dy * c - dx * s);
  };
  const target = distance(wx, wy);
  // A face can rotate or descend into a visitor between frames. Allow an outward step from overlap.
  return target < limit && (!from || target <= distance(from.x, from.y));
}

export function voidPyramidChamberBlocked(wx, wy, radius = 0) {
  const chamber = TWILIGHT_PYRAMID_CHAMBER;
  const dx = Math.abs(wx - chamber.x), dy = Math.abs(wy - chamber.y);
  return dx > chamber.halfWidth - radius || dy > chamber.halfDepth - radius || dx + dy > 305 - radius * Math.SQRT2;
}
