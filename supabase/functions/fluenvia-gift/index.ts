const ownerDigest="294a3496e8cf37c053e140da8294f389d91babb6aac0d800ddfe6c41fac4951f";
const allowed=new Set(["https://fluenvia.ru","https://www.fluenvia.ru"]);
const base=Deno.env.get("SUPABASE_URL")||"";
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const table="fluenvia_gift_certificates";
const consentVersion="gift-contact-v1";
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");
const tokenNew=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const field=(x:unknown,max:number)=>typeof x==="string"?x.trim().slice(0,max):"";
const validId=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const rest=async(q:string,method="GET",body?:unknown)=>{
 const r=await fetch(base+"/rest/v1/"+table+q,{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok)throw Error("database");return await r.json();
};
const recordIntent=async(tokenHash:string)=>{
 const r=await fetch(base+"/rest/v1/rpc/fluenvia_record_gift_intent",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_token_hash:tokenHash})});
 if(!r.ok)throw Error("database");return await r.json();
};
const isOwner=async(req:Request)=>{
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer ")||auth.length>10000)return false;
 const r=await fetch(base+"/auth/v1/user",{headers:{apikey:key,Authorization:auth}});
 if(!r.ok)return false;const user=await r.json();
 return typeof user.id==="string"&&(await hash("fluenvia-trial-owner:"+user.id.toLowerCase()))===ownerDigest;
};
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Origin":allowed.has(origin)?origin:"https://fluenvia.ru","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type, authorization, apikey, x-client-info"};
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!allowed.has(origin))return reply({message:"Forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({message:"Method not allowed"},405);
 if(!base||!key)return reply({message:"Сервис временно недоступен."},503);
 try{
  if(Number(req.headers.get("content-length")||0)>8192)return reply({message:"Слишком длинный запрос."},413);
  const raw=await req.text();if(raw.length>8192)return reply({message:"Слишком длинный запрос."},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({message:"Некорректный запрос."},400)}
  if(!b||typeof b!=="object")return reply({message:"Некорректный запрос."},400);
  const action=b.action;
  if(["issue","list","seen","revoke"].includes(action)){
   if(!await isOwner(req))return reply({message:"Нет доступа."},403);
   if(action==="issue"){
    const n=b.lessons==null||b.lessons===""?null:Number(b.lessons);
    if(n!==null&&(!Number.isInteger(n)||n<1||n>100))return reply({message:"Укажите от 1 до 100 занятий."},400);
    const token=tokenNew(),rows=await rest("?select=id,created_at","POST",{token_hash:await hash(token),recipient:field(b.recipient,80),lesson_count:n,wish:field(b.wish,1000)});
    return reply({id:rows[0].id,url:"https://fluenvia.ru/gift/#"+token});
   }
   if(action==="list"){
    const rows=await rest("?select=id,created_at,recipient,lesson_count,opened_at,intent_at,last_intent_at,intent_count,activated_at,contact_name,whatsapp,telegram,seen_at,notified_at,revoked_at&order=created_at.desc&limit=200");
    return reply({rows});
   }
   if(!validId(b.id))return reply({message:"Некорректный номер."},400);
   const q="?id=eq."+b.id;
   if(action==="revoke"){await rest(q+"&activated_at=is.null&intent_at=is.null","PATCH",{revoked_at:new Date().toISOString()});return reply({ok:true});}
   await rest(q+"&or=(intent_at.not.is.null,activated_at.not.is.null)&seen_at=is.null","PATCH",{seen_at:new Date().toISOString()});return reply({ok:true});
  }
  if(!["read","opened","intent","activate"].includes(action))return reply({message:"Неизвестное действие."},400);
  if(typeof b.token!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(b.token))return reply({message:"Ссылка сертификата некорректна."},404);
  const tokenHash=await hash(b.token);const q="?token_hash=eq."+tokenHash+"&revoked_at=is.null";
  const rows=await rest(q+"&select=id,recipient,lesson_count,wish,intent_at,activated_at,last_intent_at,intent_count,teacher_contact_whatsapp,teacher_contact_telegram");
  if(rows.length!==1)return reply({message:"Сертификат не найден. Свяжитесь с дарителем."},404);
  const g=rows[0],now=new Date().toISOString();
  const contacts={
   whatsapp:typeof g.teacher_contact_whatsapp==="string"&&/^[1-9][0-9]{6,14}$/.test(g.teacher_contact_whatsapp)?g.teacher_contact_whatsapp:undefined,
   telegram:typeof g.teacher_contact_telegram==="string"&&/^[A-Za-z0-9_]{5,32}$/.test(g.teacher_contact_telegram)?g.teacher_contact_telegram:undefined
  };
  if(action==="read"){
   const activated=!!(g.activated_at||g.intent_at);
   return reply({recipient:g.recipient,lessons:g.lesson_count,wish:g.wish,activated,clickCount:Number(g.intent_count||0),lastIntentAt:g.last_intent_at||g.intent_at||null,...(activated?{contacts}:{})});
  }
  if(action==="opened"){
   await rest(q+"&opened_at=is.null","PATCH",{opened_at:now});return reply({ok:true});
  }
  if(action==="intent"){
   const events=await recordIntent(tokenHash);
   if(!Array.isArray(events)||events.length!==1)return reply({message:"Сертификат недоступен."},409);
   return reply({activated:true,contacts,clickCount:Number(events[0].click_count),lastIntentAt:events[0].clicked_at});
  }
  if(g.activated_at)return reply({activated:true,contacts});
  const name=field(b.name,80),whatsapp=field(b.whatsapp,32),telegram=field(b.telegram,33);
  if(!name||(!whatsapp&&!telegram)||b.consent!==true)return reply({message:"Укажите имя, контакт и согласие."},400);
  if(whatsapp&&!/^\+?[\d\s().-]{7,32}$/.test(whatsapp))return reply({message:"Проверьте номер WhatsApp."},400);
  if(telegram&&!/^@?[A-Za-z0-9_]{5,32}$/.test(telegram))return reply({message:"Проверьте ник Telegram."},400);
  const changed=await rest(q+"&activated_at=is.null&select=id","PATCH",{activated_at:now,contact_name:name,whatsapp:whatsapp||null,telegram:telegram||null,consent_at:now,consent_version:consentVersion});
  if(changed.length!==1){const fresh=await rest(q+"&select=activated_at");if(fresh.length!==1||!fresh[0].activated_at)return reply({message:"Сертификат недоступен."},409);}
  return reply({activated:true});
 }catch{return reply({message:"Сервис временно недоступен. Попробуйте ещё раз."},503);}
});
