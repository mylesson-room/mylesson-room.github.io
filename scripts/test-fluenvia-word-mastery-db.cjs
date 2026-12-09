'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
(async () => {
  const db = new PGlite();
  const student = '10000000-0000-4000-8000-000000000001';
  const other = '10000000-0000-4000-8000-000000000002';
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('app.uid',true),'')::uuid
      $$;
      grant usage on schema auth to anon,authenticated;
      create table public.gostudy_finance_word_progress (
        student_id uuid not null, word_key text not null, successful_count integer not null default 0,
        studied_at timestamptz, updated_at timestamptz not null default now(), primary key(student_id,word_key)
      );
      alter table public.gostudy_finance_word_progress enable row level security;
      grant select,insert,update on public.gostudy_finance_word_progress to authenticated;
      create policy select_own on public.gostudy_finance_word_progress for select to authenticated using (student_id=auth.uid());
      create policy insert_own on public.gostudy_finance_word_progress for insert to authenticated with check (student_id=auth.uid());
      create policy update_own on public.gostudy_finance_word_progress for update to authenticated using (student_id=auth.uid()) with check (student_id=auth.uid());
      insert into public.gostudy_finance_word_progress values ('${student}','old',1,now(),now());
    `);
    await db.exec(fs.readFileSync(path.resolve(__dirname,'../supabase/migrations/20261207095000_fluenvia_two_mode_word_mastery.sql'),'utf8'));
    const attempt = async (mode, right, word='pursue') => (await db.query('select public.fluenvia_record_word_mastery($1,$2,$3) as result',[word,mode,right])).rows[0].result.studied_at;
    await db.exec(`set role anon`);
    await assert.rejects(attempt('choice',true),error=>error.code==='42501');
    await db.exec(`reset role; set role authenticated; set app.uid='${student}'`);
    assert.equal(await attempt('choice',true),null);
    assert.equal(await attempt('choice',true),null,'same mode twice does not count');
    assert.ok(await attempt('type',true),'second different mode promotes');
    assert.ok(await attempt('cards',true),'third correct mode stays learned');
    assert.equal(await attempt('listen',false),null,'fourth wrong mode demotes');
    assert.equal(await attempt('type',true),null,'old correct modes were cleared');
    assert.ok(await attempt('listen',true),'word can be relearned');
    assert.ok(await attempt('choice',true,'old'),'existing learned status survives');
    assert.equal(await attempt('choice',false,'old'),null,'existing status can be cleared by a real miss');
    await assert.rejects(attempt('speech',true),error=>error.code==='22023');
    await db.exec(`set app.uid='${other}'`);
    assert.equal(await attempt('choice',true),null,'a different account does not inherit state');
    assert.deepEqual((await db.query('select student_id from public.gostudy_finance_word_progress')).rows,[{student_id:other}]);
    await db.exec('reset role');
    await db.exec(fs.readFileSync(path.resolve(__dirname,'../supabase/migrations/20261209074500_fluenvia_word_archive.sql'),'utf8'));
    const review = async (mode, correct, word='pursue') =>
      (await db.query('select public.fluenvia_record_word_mastery($1,$2,$3,true) as result',[word,mode,correct])).rows[0].result;
    const restore = async (word='pursue') =>
      (await db.query('select public.fluenvia_restore_archived_word($1) as result',[word])).rows[0].result;
    await db.exec('set role anon');
    await assert.rejects(review('choice', true), error=>error.code==='42501');
    await assert.rejects(restore(), error=>error.code==='42501');
    await db.exec(`reset role; set role authenticated; set app.uid='${student}'`);
    assert.ok(await attempt('choice',true), 'studied words survive rollout');
    assert.equal((await review('choice',true)).archived_at,null);
    assert.equal((await review('choice',true)).archived_at,null, 'repeat mode does not archive');
    assert.equal((await review('listen',false)).studied_at,null, 'miss in a review returns to Learning');
    assert.equal((await review('type',true)).studied_at,null,'stale review cannot add Learning credit');
    assert.equal(await attempt('choice',true),null);
    assert.ok(await attempt('listen',true), 'normal two-mode promotion still works');
    assert.ok(await attempt('cards',true), 'extra success in a Learning round does not count for archive');
    assert.equal((await review('listen',true)).archived_at,null, 'old mode credit was reset');
    assert.ok((await review('type',true)).archived_at, 'two fresh, distinct review modes archive');
    const archived = await review('cards',false);
    assert.ok(archived.archived_at,'cached practice cannot change an archived word');
    await db.exec(`set app.uid='${other}'`);
    assert.equal(await restore(),null,'cannot restore another account’s archive');
    await db.exec(`set app.uid='${student}'`);
    assert.deepEqual(await restore(),{word_key:'pursue',studied_at:null,archived_at:null});
    assert.equal(await attempt('type',true),null,'restore resets both rounds');
    assert.equal(await restore(),null,'nonarchived words are not touched');
    console.log('PASS PostgreSQL mastery modes, retries, demotion, legacy, validation, and RLS isolation');
  } finally { await db.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
