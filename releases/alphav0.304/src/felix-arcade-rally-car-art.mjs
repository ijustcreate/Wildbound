/** All built-in road-car models and paint variants from exact Wildbound Alpha264.
 * Art atlas baked from native drawCar/drawMuseumHovercar at 32 headings; no
 * independent artist reinterpretation of the cars. See docs/FELIX-ARCADE-RALLY.md.
 * Chassis stats below are purpose-balanced arcade translations, not claims
 * that the five native sedan paint colors have unequal real-world mechanics.
 */
const p=(id,name,type,native,stats,color,visualScale=1)=>Object.freeze({id,name,type,native:Object.freeze(native),stats:Object.freeze(stats),color,visualScale});
export const RALLY_CARS=Object.freeze([
 p('villa-car','VILLA SEDAN','Balanced street sedan',{id:'villa-car',kind:'car',w:80,h:128}, {speed:187,accel:104,grip:8.8,turn:2.85,brake:178},'#89ad92'),
 p('court-car-0','MAPLE RED','Responsive street sedan',{id:'court-car-0',courtCar:true,w:72,h:144}, {speed:193,accel:107,grip:8.4,turn:2.82,brake:175},'#d65b4d'),
 p('court-car-1','MAPLE BLUE','Steady track sedan',{id:'court-car-1',courtCar:true,w:72,h:144}, {speed:188,accel:102,grip:9.3,turn:2.92,brake:186},'#72a9d5'),
 p('court-car-2','MAPLE GOLD','Quick launch sedan',{id:'court-car-2',courtCar:true,w:72,h:144}, {speed:191,accel:116,grip:8.2,turn:2.83,brake:172},'#e6b45a'),
 p('court-car-3','MAPLE VIOLET','Grip tuned sedan',{id:'court-car-3',courtCar:true,w:72,h:144}, {speed:182,accel:103,grip:10.2,turn:3.02,brake:194},'#bd8ac5'),
 p('court-car-4','MAPLE TEAL','Agile city sedan',{id:'court-car-4',courtCar:true,w:72,h:144}, {speed:185,accel:110,grip:9.5,turn:3.12,brake:182},'#76bcb0'),
 p('pickup','BLACK PICKUP','Heavy off-road torque',{id:'court-pickup',kind:'pickup',courtCar:true,w:80,h:160}, {speed:178,accel:96,grip:7.3,turn:2.48,brake:161,offroad:1.18,mass:1.2},'#888d85'),
 p('pickup-red','RED PICKUP','Trail tuned pickup',{id:'court-pickup-red',kind:'pickup-red',courtCar:true,w:80,h:160}, {speed:181,accel:99,grip:7.5,turn:2.52,brake:164,offroad:1.22,mass:1.2},'#c46e59'),
 p('time-machine','TIME MACHINE','High speed coupe',{id:'court-time-machine',kind:'time-machine',courtCar:true,w:80,h:144}, {speed:216,accel:128,grip:8.5,turn:2.66,brake:194},'#ced2d5'),
 p('rv','MOTORHOME RV','Heavy touring coach',{id:'court-rv',kind:'rv',courtCar:true,w:96,h:208}, {speed:184,accel:53,grip:6.15,turn:2.18,brake:140,mass:1.9},'#e1c9a6'),
 p('maple-sundae','SUNDAE TRUCK','Ice cream delivery',{id:'maple-sundae',iceCream:true,courtCar:true,w:96,h:208}, {speed:164,accel:85,grip:7.0,turn:2.36,brake:150,mass:1.55},'#6cb6be'),
 p('mystery-machine','MYSTERY MACHINE','Portable adventure van',{id:'mystery-machine-arcade',carryItem:'mystery_machine_key',w:65,h:102}, {speed:177,accel:97,grip:7.7,turn:2.63,brake:161,offroad:1.13,mass:1.12},'#80bfa0',1.32),
 p('hover-car','MUSEUM HOVER CAR','Fast futuristic hovercar',{id:'hover-arcade',hover:true,carryItem:'futuristic_briefcase',w:60,h:84,engineOn:false}, {speed:210,accel:136,grip:6.8,turn:3.00,brake:195,offroad:1.25},'#d6c8a7'),
]);
/** The native van is a portable world-scale prop; in the arcade its
 * short bake made it narrower and much shorter than the sedan silhouettes.
 * A shared ground-anchor multiplier brings it to real van proportions.
 * Keep the native bake inputs unmodified for future atlas regeneration. */
export const rallyVehicleScale=id=>RALLY_CARS.find(car=>car.id===id)?.visualScale||1;
export const RALLY_CAR_ATLAS=Object.freeze({cell:80,headings:32,anchor:Object.freeze([40,50]),width:2560,height:1040});
export const rallyCarAtlasURL=new URL('../assets/felix-arcade/rally-native-cars.png',import.meta.url);
export function loadRallyCarAtlas(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=rallyCarAtlasURL.href;});
}
export function drawRallyCar(ctx,atlas,{id,x,y,heading=0,scale=1}={}){
 const row=RALLY_CARS.findIndex(c=>c.id===id),{cell,headings,anchor,width,height}=RALLY_CAR_ATLAS;
 if(row<0||!ctx||!atlas||(atlas.naturalWidth||atlas.width)<width||(atlas.naturalHeight||atlas.height)<height||![x,y,heading,scale].every(Number.isFinite)||scale<=0)return false;
 scale*=RALLY_CARS[row].visualScale;
 const frame=((Math.round(heading/(Math.PI*2)*headings)%headings)+headings)%headings;
 const size=Math.max(1,Math.round(cell*scale));ctx.save();ctx.imageSmoothingEnabled=false;
 try{ctx.drawImage(atlas,frame*cell,row*cell,cell,cell,Math.round(x-anchor[0]*scale),Math.round(y-anchor[1]*scale),size,size);}finally{ctx.restore();}
 return true;
}
