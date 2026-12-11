CREATE OR REPLACE FUNCTION public.fluenvia_ai_take_voice_call(p_actor uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  with slot as (
    insert into fluenvia_ai_private.voice_quota(actor,utc_day,calls,last_call)
    values (p_actor,(pg_catalog.now() at time zone 'UTC')::date,1,pg_catalog.now())
    on conflict (actor,utc_day) do update
    set calls=fluenvia_ai_private.voice_quota.calls+1,last_call=pg_catalog.now()
    where fluenvia_ai_private.voice_quota.calls<3
      and fluenvia_ai_private.voice_quota.last_call <= pg_catalog.now()-case when exists (
        select 1 from auth.users u where u.id=p_actor and u.deleted_at is null
          and u.raw_app_meta_data->'fluenvia_ai_voice_pilot'='true'::jsonb
      ) then interval '145 seconds' else interval '80 seconds' end
    returning 1
  ) select exists(select 1 from slot)
$function$;
