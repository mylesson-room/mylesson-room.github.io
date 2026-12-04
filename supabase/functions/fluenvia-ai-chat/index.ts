import {makeHandler} from './handler.mjs';
// Configure the expected account digest when deploying; without it this function stays off.
Deno.serve(makeHandler({get:(key:string)=>Deno.env.get(key),pilotDigest:Deno.env.get('FLUENVIA_AI_PILOT_DIGEST')||''}));
