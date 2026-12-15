/* Synthetic Postgres exercise; no credentials or remote traffic. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
// Development workspaces may provide the package outside the repository.
const {PGlite} = require(process.env.FLUENVIA_PGLITE_PATH || '@electric-sql/pglite');
const path = new URL('../supabase/migrations/20261211143000_fluenvia_ai_account_history.sql',import.meta.url);
const identities = [1,2,3,4,5,6].map(n => '00000000-0000-0000-0000-'+String(n).padStart(12,'0'));
const [a,b,teacher,other,spoof,anonymous] = identities;
const turn = (n,body='text '+n) => ({id:identities[0].slice(0,24)+String(100+n).padStart(12,'0'),user:body,assistant:'reply '+n});
const SQL = await readFile(path,'utf8');

test('private history contract: tenant isolation, deduplication, clear epochs, bounds, retention and cohort eligibility',async()=>{
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; create schema cron;
      create table auth.users(id uuid primary key, role text, deleted_at timestamptz, is_anonymous boolean,
        raw_app_meta_data jsonb, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      create table public.test_roster (id uuid, course text);
      create function public.gostudy_my_destinations() returns table(course text)
        language sql security definer set search_path='' as $$
        select r.course from public.test_roster r where r.id = auth.uid()
      $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
      create table cron.test_jobs(name text primary key, rule text, query text);
      create function cron.schedule(text,text,text) returns integer language plpgsql as $$
        begin insert into cron.test_jobs values ($1,$2,$3); return 1; end
      $$;
    `);
    for (const [i,id] of identities.entries()) {
      await db.query("insert into auth.users values ($1,'authenticated',null,$2,$3,$4)",
        [id,id===anonymous,{},{fluenvia_ai_history_pilot:true}]);
      await db.query('insert into public.test_roster values ($1,$2)',[id,id===other?'archived-course':id===b?'general-english-a1':'sweden-a2']);
    }
    await db.query("insert into public.test_roster values ($1,'teacher-assigned')",[teacher]);
    await db.exec(SQL.replace(/^create extension if not exists pg_cron;$/m,''));
    await db.exec(await readFile(new URL('../supabase/migrations/20261215092100_fluenvia_ai_account_history_rollout.sql',import.meta.url),'utf8'));
    const as = async(actor,f,role='authenticated') => {
      await db.exec('set role '+role);
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[actor||'']);
      try { return await f(); } finally { await db.exec('reset role'); }
    };
    const call = (actor,action,epoch=null,turns=null,role) => as(actor,async() => (
      await db.query('select public.fluenvia_ai_history($1,$2,$3::jsonb) as result',
        [action,epoch,turns===null?null:JSON.stringify(turns)])
    ).rows[0].result,role);
    for (const id of [teacher,other,anonymous]) assert.deepEqual(await call(id,'get'),{enabled:false});
    assert.equal((await call(spoof,'get')).enabled,true);
    await assert.rejects(call(a,'get',null,null,'anon'),/permission denied/);
    await assert.rejects(call(a,'get',null,null,'service_role'),/permission denied/);
    await assert.rejects(as(a,()=>db.query('select * from fluenvia_ai_history_private.history')),/permission denied/);
    assert.equal((await call(a,'get')).epoch,0);
    const first = await call(a,'append',0,[turn(1)]);
    assert.equal(first.turns.length,1);
    assert.deepEqual(await call(a,'append',0,[turn(1)]),first);
    assert.deepEqual((await call(b,'get')).turns,[]);
    assert.deepEqual((await call(a,'append',0,[turn(2)])).turns.map(t=>t.user),['text 1','text 2']);
    assert.deepEqual((await call(a,'import',0,[turn(3),turn(4,'text 1'),turn(1)])).turns.map(t=>t.user),['text 3','text 1','text 1','text 2']);
    await assert.rejects(call(a,'append',0,[{...turn(90),user:'x'.repeat(801)}]),/Invalid history turn/);

    const cleared = await call(a,'clear',0);
    assert.equal(cleared.epoch,1);
    assert.equal(cleared.turns.length,0);
    for (const action of ['append','import']) {
      const stale = await call(a,action,0,[turn(1)]);
      assert.equal(stale.status,'changed');
      assert.equal(stale.turns.length,0);
    }
    assert.equal((await call(a,'import',1,[turn(100)])).status,'import_closed');
    assert.equal((await call(a,'append',1,[turn(100)])).turns.length,1);
    const imported = Array.from({length:30},(_,i)=>turn(i+100));
    await call(b,'import',0,imported);
    const bounded = await call(b,'append',0,[turn(130)]);
    assert.equal(bounded.turns.length,30);
    assert.equal(bounded.turns[0].user,'text 101');

    await db.query("update fluenvia_ai_history_private.history set turns=jsonb_set(turns,'{0,at}',to_jsonb(now()-interval '92 days')) where owner_id=$1",[b]);
    const job = (await db.query("select query from cron.test_jobs where name='fluenvia-ai-history-retention'")).rows[0];
    assert.ok(job.query);
    await db.exec(job.query);
    const expired = await call(b,'get');
    assert.equal(expired.turns.length,29);
    assert.equal(expired.epoch,1);
    await db.query('delete from auth.users where id=$1',[a]);
    assert.equal((await db.query('select count(*)::int n from fluenvia_ai_history_private.history where owner_id=$1',[a])).rows[0].n,0);
  } finally { await db.close(); }
});
