import {hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

const left=144,scale=1.5;
const point=(x,y)=>{
 const local=Object.freeze({x:(x-left)*scale,y:y*scale});
 return Object.freeze({plan:Object.freeze({x,y}),local,world:Object.freeze(hogwartsWorldPoint(local))});
};

const door=(id,x,y,rise,width,stone)=>Object.freeze({
 id,
 art:Object.freeze({x,y,rise,width,stone}),
 threshold:point(x,y+5),
 approach:point(x,y+13),
 arrival:point(x,y+19),
 reach:35,
});

export const SCOOBY_PAW_LAYOUT=Object.freeze({
 room:'hogwarts-tunnel',
 platform:Object.freeze({...point(614,222),radius:65,
  hit:Object.freeze({rx:25*scale,ry:21*scale})}),
 doors:Object.freeze([
  door('west',554,180,36,38,'#292138'),
  door('center',608,152,44,44,'#3c3051'),
  door('east',669,181,35,37,'#322842'),
 ]),
 returnStand:point(613,253),
});

export function scoobyPawContains(x,y){
 const {world,hit}=SCOOBY_PAW_LAYOUT.platform;
 return ((x-world.x)/hit.rx)**2+((y-world.y)/hit.ry)**2<=1;
}
