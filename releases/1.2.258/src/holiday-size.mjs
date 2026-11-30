export const HOLIDAY_SCENE_ORIGIN=Object.freeze({x:7900,y:5260});
const townScale={
 'holiday-easter':2.24,
 'holiday-christmas':2.24,
 'holiday-halloween':2.24,
 'holiday-thanksgiving':2.24,
};

export const holidaySceneScale=id=>townScale[id]??1;

export function holidayWorldPoint(id,p){
 const scale=holidaySceneScale(id),origin=HOLIDAY_SCENE_ORIGIN;
 return {...p,x:origin.x+(p.x-origin.x)*scale,y:origin.y+(p.y-origin.y)*scale};
}

export function holidayLayoutPoint(id,p){
 const scale=holidaySceneScale(id),origin=HOLIDAY_SCENE_ORIGIN;
 return {...p,x:origin.x+(p.x-origin.x)/scale,y:origin.y+(p.y-origin.y)/scale};
}

export function holidayLayoutView(id,bounds){
 const near=holidayLayoutPoint(id,{x:bounds.left,y:bounds.top});
 const far=holidayLayoutPoint(id,{x:bounds.right,y:bounds.bottom});
 return {left:near.x,top:near.y,right:far.x,bottom:far.y};
}

export function paintHolidayLayout(c,id,paint){
 const scale=holidaySceneScale(id),{x,y}=HOLIDAY_SCENE_ORIGIN;
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y);
 try{paint();}finally{c.restore();}
}
