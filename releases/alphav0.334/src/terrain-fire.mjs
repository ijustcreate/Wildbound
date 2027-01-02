import {meltSnowAt} from './snow-surface.mjs';
import {scorchGrassAt} from './tall-grass.mjs';
import {igniteBushAt} from './bush-fire.mjs';

export function heatGround(g,x,y,{trail=false,radius=trail?9:20,room=null,vegetationOnly=false,igniteBush=!trail}={}){
 if(!vegetationOnly){meltSnowAt(g,x,y,trail?7:14);if(igniteBush)igniteBushAt(g,x,y);}
 return scorchGrassAt(g,x,y,{trail,radius,room});
}
