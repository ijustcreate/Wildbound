// Preserve the last ordinary diagnostic snapshot: an uncaught frame error may
// prevent any future animation frame and otherwise leave an empty error list.
export function createLiveDiagnosticReporter(send){
 let last=null;
 const errors=[];
 function publish(data){last={...data,errors:[...errors]};send(last);}
 function error(value){errors.push(String(value).slice(0,500));if(errors.length>8)errors.shift();if(last)publish(last);}
 return {errors,publish,error};
}
