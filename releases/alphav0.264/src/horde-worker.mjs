import {buildField} from './horde-field.mjs';
self.onmessage=({data})=>{
 const next=buildField(data);
 self.postMessage({id:data.id,next},[next.buffer]);
};
