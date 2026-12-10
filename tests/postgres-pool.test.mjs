import { test } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { createChatbot } from '../packages/core/dist/index.js';

const base={provider:{baseUrl:'https://mock.test/v1/',apiKey:'test',model:'test'},identity:()=>({userId:'u'})};

test('storage.max must be a whole number of at least 1', () => {
  for (const max of [0, -1, 1.5]) {
    assert.throws(() => createChatbot({...base,storage:{type:'postgres',connectionString:'postgres://x/y',max}}), /storage\.max/);
  }
});

// Needs a throwaway PostgreSQL: TEST_DATABASE_URL=postgresql://... npm test
test('the pool never opens more than storage.max connections', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const url=process.env.TEST_DATABASE_URL;
  const bot=createChatbot({...base,storage:{type:'postgres',connectionString:url,max:2}});
  await bot.ready;
  const call=(path,init={})=>bot.handle(new Request(`http://app.test${path}`,init));
  // Ten requests at once: each needs a connection, so an uncapped pool would open up to 10.
  const watcher=new pg.Client({connectionString:url});await watcher.connect();
  let peak=0;
  const sample=setInterval(async()=>{const r=await watcher.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name='metanoia-chatbot'");peak=Math.max(peak,r.rows[0].n);},5);
  await Promise.all(Array.from({length:10},()=>call('/conversations',{method:'POST'})));
  await new Promise(r=>setTimeout(r,50));
  clearInterval(sample);await watcher.end();await bot.close();
  assert.ok(peak>0&&peak<=2,`peak connections ${peak}`);
});
