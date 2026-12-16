import {voiceAssignmentReference} from './voice-assignment.mjs';
import {makeHandler} from './handler.mjs';
import {readAssignmentContext,assignmentContextMessage} from './assignment-context.mjs';
import {makeLocalIpEligibility} from './region-ip.mjs';
import {loadRanges,versionExpiresAt} from './region-data.mjs';
const trustedEdge = Deno.env.get('FLUENVIA_AI_TRUST_EDGE_COUNTRY') !== 'false';
const ipAllowed = makeLocalIpEligibility({loadRanges,versionExpiresAt});
// The hosted edge was verified to overwrite this header on our function URL.
// Missing/unknown countries fail closed; either switch can be disabled for rollback.
// When the managed gateway drops the country header, use its canonical client IP locally.
// Never trust arbitrary country/IP headers or allow a denied explicit country to fall through.
Deno.serve(makeHandler({
  get:(key:string)=>Deno.env.get(key),
  closeAfter: typeof EdgeRuntime === 'undefined' ? null : (hangup:()=>Promise<void>,ms:number) => {
    EdgeRuntime.waitUntil(new Promise<void>(resolve=>setTimeout(resolve,ms)).then(hangup).catch(()=>{}));
  },
  loadLearnerContext: async (args: Parameters<typeof readAssignmentContext>[0] & {summaryOnly?:boolean,levelOnly?:boolean,lastUserText?:string}) => {
    const context=await readAssignmentContext({...args,lessonOnly:args.levelOnly});
    if(!args.summaryOnly) return {level:context.status==='current'?context.lesson?.level:null,
      reference:args.levelOnly?'':assignmentContextMessage(context,args.lastUserText)};
    if(context.status!=='current') return {status:context.status};
    const summarize=(value?:{title:string,hasMaterial:boolean}|null)=>value?{
      title:value.title,status:value.hasMaterial?'available':'unavailable',
    }:null;
    return {status:'current',lesson:summarize(context.lesson),homework:summarize(context.homework)};
  },
  loadVoiceLesson: async ({includeMaterials,...args}: Parameters<typeof readAssignmentContext>[0] & {includeMaterials?:boolean}) => {
    const context=await readAssignmentContext({...args,lessonOnly:!includeMaterials});
    const level=context.status==='current' ? context.lesson?.level : undefined;
    return {level,...(includeMaterials?{reference:voiceAssignmentReference(context)}:{})};
  },
  pilotDigest:Deno.env.get('FLUENVIA_AI_PILOT_DIGEST') || '',
  studentRollout:Deno.env.get('FLUENVIA_AI_STUDENT_ROLLOUT') !== 'false',
  edgeCountry:(request:Request) => trustedEdge ? request.headers.get('cf-ipcountry') : null,
  edgeIpAllowed:(request:Request) => trustedEdge
    ? ipAllowed(request.headers.get('cf-connecting-ip')) : false,
}));
