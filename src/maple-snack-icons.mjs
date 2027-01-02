const flavors={
  maple_ice_cream_vanilla:['#f4e5bd','#d6a575','#fff9de'],
  maple_ice_cream_chocolate:['#976950','#663e36','#d19a73'],
  maple_ice_cream_strawberry:['#ce9da3','#ac5864','#ffd1bc'],
};
export const snackPainters={
  maple_hamburger:burger,
  maple_lemonade:lemonade,
  ...Object.fromEntries(Object.entries(flavors).map(([id,palette])=>[id,c=>scoop(c,palette)])),
};
const ink='#412730',gold='#efb358',light='#ffdf91',crust='#a35533';
function brush(c){
  return (color,x,y,w,h=1)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
}
function burger(c){
  const r=brush(c);
  r(ink,6,17,36,19);r(ink,8,14,32,24);r(ink,11,11,26,29);r(ink,16,9,16,3);
  r(crust,8,17,32,5);r(crust,10,15,28,4);r(gold,11,15,25,5);r(gold,13,13,21,4);
  r(gold,16,11,15,4);r(light,14,14,6,2);r(light,18,12,7);r(light,11,17,3);
  for(const [x,y] of [[17,17],[25,15],[29,17],[31,14],[21,13]])r('#ffecc1',x,y,2);
  r('#628342',7,22,34,3);r('#628342',5,23,5,3);r('#628342',37,24,6,2);
  for(const x of [8,17,29,37]){r('#bdd468',x,22,4,2);r('#94b74b',x+2,24,3,2);}
  r('#ab3e27',11,25,25,3);r('#f27136',14,25,7);r('#f27136',24,26,8);
  r('#70372d',9,29,30,4);r('#9c4930',12,30,4,2);r('#9c4930',30,29,6,2);
  r('#ffd450',9,27,20,2);r('#ffd450',15,29,9);r(gold,17,30,5);r(gold,19,31,2);
  r(crust,10,34,28,3);r(crust,13,37,21);r(gold,11,34,21,2);r(light,12,34,8);
}
function lemonade(c){
  const r=brush(c),rim='#91bcc8',glass='#e1f6e9';
  r('#446273',10,14,28,8);r('#446273',12,22,24,11);r('#446273',14,33,20,11);
  r(rim,12,16,24,6);r(rim,13,22,22,10);r(rim,15,32,18,10);
  r('#e9ad2d',15,20,18,11);r('#d68e2e',16,31,16,9);
  r('#ffe15d',15,20,16,9);r('#ffca42',17,29,13,8);
  r('#b34742',27,7,4,16);r('#b34742',29,4,10,4);r('#f18b63',28,7,1,13);r('#f18b63',30,4,9);
  r(glass,27,10,4,2);r(glass,33,4,2,4);r(glass,11,14,26,2);
  r(glass,14,19,2,10);r(glass,16,30,2,5);r(glass,18,40,10,1);
  r('#fff3b2',20,21,5,4);r('#fff3b2',19,22,7);r('#fff3b2',26,28,4,4);
  r('#eca42d',6,11,14,6);r('#eca42d',8,9,10,10);r('#ffe450',9,8,8,11);r('#ffe450',7,11,12,5);
  r('#fff6ba',9,11,7,5);r('#fff6ba',11,10,4,7);r('#edb327',12,10,1,4);r('#edb327',13,14,4);
}
function scoop(c,[color,shade,shine]){
  const r=brush(c);
  r('#627e94',30,10,5,11);r('#8facb9',33,7,4,7);r('#8facb9',35,4,5,6);r('#e1f6e9',36,4,3,4);
  r(ink,9,18,30,13);r(ink,12,13,24,23);r(ink,16,10,16,4);r(ink,20,9,8);r(ink,14,36,20,6);
  r(shade,11,19,26,8);r(shade,14,14,20,9);r(color,16,12,15,10);r(color,20,11,8);
  r(color,14,15,17,7);r(color,12,19,16,5);r(color,29,18,5,4);r(color,31,20,4,3);
  r(shine,15,16,7,2);r(shine,18,14,5,2);r(shine,22,13,4);r(shine,14,19,2);
  r('#dfb282',10,26,28,4);r('#f9e5bf',10,26,25,2);r('#fff3d0',11,26,13);
  r('#bc4b45',14,30,20,6);r('#94353b',16,36,16,4);r('#d8654e',16,31,12,5);
  r('#f9e5bf',18,30,4,9);r('#e8b284',27,30,3,9);r('#f9e5bf',27,31,2,5);
}
export function paintSmallSnack(c,type){
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  if(type==='maple_hamburger'){
    r(3,9,18,9,ink);r(5,6,14,14,ink);r(8,4,8,2,ink);
    r(4,9,16,2,crust);r(6,7,12,3,gold);r(8,5,8,4,gold);
    r(7,7,5,1,light);r(10,6,2,1,light);r(14,7,1,1,light);
    r(4,11,16,2,'#648241');r(5,11,5,1,'#bdd468');r(12,11,4,1,'#bdd468');
    r(7,13,11,1,'#ce4a2e');r(5,14,10,1,'#ffd450');r(8,15,3,1,gold);
    r(5,15,2,1,'#81402c');r(13,15,5,1,'#81402c');
    r(5,17,14,2,crust);r(5,17,12,1,gold);r(6,18,7,1,'#d78841');
    return;
  }
  if(type==='maple_lemonade'){
    const rim='#99cbd1',glass='#e1f6e9';
    r(5,7,14,4,rim);r(6,11,12,6,rim);r(7,17,10,5,rim);
    r(6,8,12,2,'#62818e');r(7,10,10,6,'#ffe15d');r(8,16,8,4,'#e4a936');
    r(5,7,14,1,glass);r(7,10,1,5,glass);r(8,15,1,3,glass);r(8,20,8,1,glass);
    r(14,3,2,9,'#bc4b45');r(15,2,5,2,'#e87658');r(14,5,2,1,glass);
    r(3,5,7,4,'#e79827');r(4,4,5,6,'#ffdc3e');r(5,5,3,3,'#fff5a8');
    r(6,5,1,2,'#f6bc32');r(7,7,2,1,'#e89822');r(4,8,1,1,'#fff5a8');
    r(12,18,4,2,'#c58531');r(16,10,1,6,'#e4a936');r(9,20,4,1,'#fff5a8');
    r(10,11,3,2,'#fff3b2');r(14,14,2,2,'#fff3b2');
    return;
  }
  // Apple Town serves plain scoops in striped paper cups.
  const [color,shade,shine]=flavors[type];
  r(16,5,2,5,'#8198ab');r(17,3,2,4,'#b9d5d1');r(18,2,2,2,'#e7edde');
  r(4,9,16,6,ink);r(6,6,12,12,ink);r(9,4,6,2,ink);r(7,18,10,3,ink);
  r(5,10,14,3,shade);r(7,7,10,5,color);r(9,5,6,4,color);r(6,9,8,3,color);
  r(8,8,4,1,shine);r(10,6,3,1,shine);r(16,9,1,3,shade);
  r(5,13,14,2,'#f9e5bf');r(7,15,10,3,'#bc4b45');r(8,18,8,2,'#94353b');
  r(9,15,2,4,'#f9e5bf');r(14,15,1,4,'#e8b284');
}
