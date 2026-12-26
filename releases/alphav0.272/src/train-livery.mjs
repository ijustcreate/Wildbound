export const DEFAULT_TRAIN_PAINT=Object.freeze({
 body:'#9b3546',lining:'#d8b66e',roof:'#34424b',wood:'#ad8055',seats:'#a44250',glass:'#9dc7c6',
});

export const BLUE_TRAIN_SERVICE='A';
export const SCARLET_TRAIN_SERVICE='B';
const BLUE_TRAIN_BODY='#314d72';

function trainBodyPaint(design,car){
 const {body}=design.paint;
 // The two Wild Lands services share an authored palette, including in older saves.
 return design.wildLands&&car.service===BLUE_TRAIN_SERVICE&&body.toLowerCase()===DEFAULT_TRAIN_PAINT.body?BLUE_TRAIN_BODY:body;
}

export function trainLiveryPaint(design,car){
 const paint=design.paint,body=trainBodyPaint(design,car);
 return paint.body===body?paint:{...paint,body};
}

export function trainLiveryKey(design,car){
 const {lining,roof,wood,seats,glass}=design.paint;
 return [trainBodyPaint(design,car),lining,roof,wood,seats,glass].join(',');
}
