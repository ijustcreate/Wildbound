/* Startup progress counts actual completed milestones, not seconds or bytes. */
(function(scope){
 const STEPS=Object.freeze([
  ['module graph ready','Preparing world rules'],
  ['definitions ready','Loading character animations'],
  ['rigs ready','Restoring explorers and layouts'],
  ['layouts and profiles ready','Building the first world'],
  ['initial world ready','Loading game artwork'],
  ['assets ready','Preparing your lobby'],
  ['lobby ready','Finishing the first view'],
  ['loading cover removed','Ready']
 ]);
 function createLoadingProgress(update=()=>{}){
  const completed=new Set();let mode='startup',failed=false;
  const report=()=>{
   const count=completed.size,ready=count===STEPS.length;
   const state={mode,failed,count,total:STEPS.length,ratio:count/STEPS.length,
    label:failed?'Loading could not finish':mode==='warmup'?'Preparing your next view':
     mode==='warmup-ready'||ready?'Ready':count===0?'Starting game engine':STEPS[count-1][1]};
   update(state);return state;
  };
  return{
   mark(phase){if(mode!=='startup'||failed)return report();const idx=STEPS.findIndex(([key])=>key===phase);
    // Actual milestones arrive in order. Ignore unknown, duplicate, or premature
    // future reports rather than inventing missing stages.
    if(idx===completed.size)completed.add(phase);
    return report();
   },
   warmup(){if(failed)return report();mode='warmup';return report();},
   finish(){if(mode==='warmup'&&!failed)mode='warmup-ready';return report();},
   fail(){failed=true;return report();},
   state:report,
  };
 }
 scope.WildboundLoadingProgress={createLoadingProgress,STEPS};
})(globalThis);
