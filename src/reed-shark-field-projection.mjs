export {projectPoint} from './actor-projection.mjs';
export {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {pixelVolume as volume} from './pixel-shapes.mjs';
export function pixelVolume(c,center,rx,ry,rz,d,pal){c.save();c.scale(.25,.25);volume(c,center.map(v=>v*4),rx*4,ry*4,rz*4,d,pal);c.restore();}
