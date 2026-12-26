export function loadAnimations() {
  try {
    return JSON.parse(localStorage.getItem("wildbound-animations") || "{}");
  } catch {
    return {};
  }
}
export function animationFrame(bank, name, actor, time) {
  const kit = bank?.[name];
  if (!kit) return null;
  const action =
    actor.hit > 0
      ? "hurt"
      : actor.attack > 0
        ? "attack"
        : actor.moving
          ? "walk"
          : "idle";
  const clip = kit[action] || kit.idle || kit.walk;
  if (!clip?.rows?.length) return null;
  const x = actor.faceX || 0,
    y = actor.faceY ?? 1,
    row = Math.abs(x) > Math.abs(y) ? (x < 0 ? 1 : 2) : y < 0 ? 3 : 0;
  const frames = clip.rows[row];
  const t = action === "attack" ? 0.34 - actor.attack : time;
  return frames[Math.max(0, Math.floor(t * clip.fps)) % frames.length];
}
