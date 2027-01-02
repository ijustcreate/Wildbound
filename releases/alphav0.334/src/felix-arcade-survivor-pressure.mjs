// Authored 13-wave threat curve; the engine's entity caps and visible windups
// remain independent. Difficulty comes from endurance, pursuit and cadence,
// not larger invisible hitboxes or shortened telegraph times.
const rows=[
// HP multiplier / speed / damage / spawn sec / extra admission / pack count / pack sec / elite rest
 [1.0, 1.0, 1.0, 0.67, 0, 5, 13.5, 1.0],
 [1.07, 1.01, 1.0, 0.61, 0, 7, 12.0, 1.0],
 [1.13, 1.02, 1.02, 0.54, 0.38, 9, 11.5, 0.96],
 [1.19, 1.03, 1.03, 0.49, 0.4, 11, 10.8, 0.94],
 [1.25, 1.04, 1.04, 0.43, 0.42, 12, 10.2, 0.92],
 [1.3, 1.05, 1.05, 0.39, 0.44, 14, 9.8, 0.9],
 [1.34, 1.06, 1.06, 0.35, 0.46, 16, 9.4, 0.89],
 [1.38, 1.065, 1.07, 0.31, 0.48, 17, 9.1, 0.88],
 [1.42, 1.07, 1.08, 0.28, 0.51, 19, 8.6, 0.87],
 [1.46, 1.075, 1.09, 0.25, 0.54, 20, 8.2, 0.86],
 [1.5, 1.08, 1.1, 0.22, 0.56, 22, 7.8, 0.85],
 [1.54, 1.085, 1.11, 0.19, 0.58, 23, 7.4, 0.84],
 [1.58, 1.09, 1.12, 0.32, 0.4, 18, 6.9, 0.83],
];
export const HUNT_PRESSURE=Object.freeze(rows.map(([hp,speed,damage,spawn,extra,pack,packTime,rest])=>Object.freeze({hp,speed,damage,spawn,extra,pack,packTime,rest})));
export const huntPressure=wave=>HUNT_PRESSURE[Math.max(0,Math.min(12,Math.floor(Number(wave)||1)-1))];
