import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
const {PGlite}=await import(process.env.FLUENVIA_PGLITE_PATH+'/dist/index.js');
test('database saves only valid preset; unauthenticated and student roles cannot access the service RPC',async()=>{
  const db=new PGlite();
  const A='8a3e383d-fa0a-4e34-a2ad-ac5e412ecf28',B='41f5c14e-dd5c-4310-a562-c85e43ae42ad';
  try{
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);");
    const migration=await readFile(new URL('../supabase/migrations/20261211223000_fluenvia_ai_voice_preferences.sql',import.meta.url),'utf8');
    await db.exec(migration);
    await db.query('insert into auth.users values ($1),($2)',[A,B]);
    const call=async (actor,voice)=> (await db.query('select public.fluenvia_ai_voice_preference($1,$2) as voice',[actor,voice])).rows[0].voice;
    for(const role of ['anon','authenticated']){
      await db.exec('set role '+role);
      await assert.rejects(call(A,'sage'),{code:'42501'});
      await assert.rejects(db.query('select voice from fluenvia_ai_voice_settings_private.preference'),{code:'42501'});
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    assert.equal(await call(A,null),'marin');
    assert.equal(await call(A,'sage'),'sage');
    assert.equal(await call(A,'cedar'),'cedar');
    assert.equal(await call(B,null),'marin');
    await assert.rejects(call(B,'other'),{code:'23514'});
    assert.equal(await call(A,null),'cedar');
    await db.exec('reset role');
    await db.query('delete from auth.users where id=$1',[A]);
    assert.equal((await db.query('select count(*)::int as n from fluenvia_ai_voice_settings_private.preference')).rows[0].n,0);
  }finally{await db.close();}
});
