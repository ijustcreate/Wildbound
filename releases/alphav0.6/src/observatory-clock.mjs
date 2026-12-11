const formatters=new Map();
const HOUR=3600000;

export function observatoryLocalDate(date,timeZone){
 let formatter=formatters.get(timeZone);
 if(!formatter){
  formatter=new Intl.DateTimeFormat('en-CA-u-ca-gregory-nu-latn',{timeZone,
   year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  formatters.set(timeZone,formatter);
 }
 const parts=Object.fromEntries(formatter.formatToParts(date).map(({type,value})=>[type,value]));
 return `${parts.year.padStart(4,'0')}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

export function observatoryPreviewInstant(value,timeZone){
 const local=value.trim().replace('T',' ');
 if(!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(local))return null;
 const utc=Date.parse(local.replace(' ','T')+':00Z');
 if(!Number.isFinite(utc)||observatoryLocalDate(new Date(utc),'UTC')!==local)return null;
 // Compare the UTC offsets on both sides of this clock reading. A skipped
 // DST time has no match, and a repeated time selects its earlier occurrence.
 for(const sample of [utc-36*HOUR,utc,utc+36*HOUR]){
  const reading=observatoryLocalDate(new Date(sample),timeZone);
  const offset=Date.parse(reading.replace(' ','T')+':00Z')-sample;
  const candidate=utc-offset;
  if(observatoryLocalDate(new Date(candidate),timeZone)===local)return candidate;
 }
 return null;
}
