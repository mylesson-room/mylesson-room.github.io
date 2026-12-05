import {makeHandler} from './handler.mjs';
// The hosted edge was verified to overwrite this header on our function URL.
// Missing/unknown countries fail closed; either switch can be disabled for rollback.
// No alternate country header or app-provided locale is accepted.
Deno.serve(makeHandler({
  get:(key:string)=>Deno.env.get(key),
  pilotDigest:Deno.env.get('FLUENVIA_AI_PILOT_DIGEST') || '',
  studentRollout:Deno.env.get('FLUENVIA_AI_STUDENT_ROLLOUT') !== 'false',
  edgeCountry:(request:Request) => Deno.env.get('FLUENVIA_AI_TRUST_EDGE_COUNTRY') !== 'false'
    ? request.headers.get('cf-ipcountry') : null,
}));
