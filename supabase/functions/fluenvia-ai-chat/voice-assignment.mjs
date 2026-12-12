// Use the already projected student-visible fields only. Preserve the section
// index first, then share the remaining budget fairly across both materials.
export function voiceAssignmentReference(context, budget=10800) {
  if(context?.status!=='current') return {status:'unavailable'};
  const pending=[];
  const material=(value,kind)=>{
    if(!value)return null;
    if(!value.hasMaterial)return {title:value.title,status:'unavailable'};
    return {title:value.title,status:'available',sections:value.sections.slice(0,24).map(s=>{
      const entry={number:s.number,title:s.title.slice(0,68)};
      pending.push({entry,s,kind});
      return entry;
    })};
  };
  const result={status:'current',lesson:material(context.lesson,'lesson'),homework:material(context.homework,'homework')};
  const fits=()=>JSON.stringify(result).length<=budget-900;
  // Provide instructions and the first prompt before adding long reading extracts.
  for(const [key,read] of [
    ['instruction',s=>s.instruction.slice(0,145)],
    ['prompts',s=>s.prompts.slice(0,3).map(p=>p.slice(0,120))],
    ['source',s=>s.source.slice(0,850)],
  ]) {
    const sides=['lesson','homework'].map(kind=>pending.filter(x=>x.kind===kind));
    for(let i=0;i<Math.max(...sides.map(side=>side.length));i++)for(const side of sides){
      if(!side[i]) continue;
      const {entry,s}=side[i], value=read(s);
      if(value.length){entry[key]=value;if(!fits()){delete entry[key];entry.partial=true;}}
      if((key==='source'&&s.source.length>850)||(key==='prompts'&&(s.prompts.length>3||s.prompts.slice(0,3).some(p=>p.length>120)))||(key==='instruction'&&s.instruction.length>145))entry.partial=true;
    }
  }
  return result;
}
