import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const preflight = await readFile(new URL("./history-preservation-preflight.sql", import.meta.url), 'utf8');
try {
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create table events(id bigint primary key, surface text, event_type text, props jsonb);
    insert into events values
      (1,'issue_report','issue_report',jsonb_build_object('message',repeat('אב🙂',500))),
      (2,'issue_report','legacy',jsonb_build_object('message',jsonb_build_object('original','full'))),
      (3,'issue_report',null,jsonb_build_object('message',null)),
      (4,'issue_report','issue_report','{}'),
      (5,'other','issue_report','{"message":"unrelated"}');
    create table feedback(id bigint primary key, detail text);
    insert into feedback values (1,'existing feedback');
  `);
  const snapshot = async () => (await db.exec('select * from events order by id; select * from feedback order by id')).map(result => result.rows);
  const before = await snapshot();
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = (await db.exec(preflight)).find(entry => entry.rows.length);
    assert.deepEqual(Object.values(result.rows[0]).map(Number), [4,3,1,2]);
    assert.deepEqual(await snapshot(), before);
  }
  await db.exec('grant select(props) on events to authenticated');
  await assert.rejects(db.exec(preflight), /Historical event data must be private/);
  await db.exec('rollback; revoke select(props) on events from authenticated; grant select on events to anon');
  await assert.rejects(db.exec(preflight), /Historical event data must be private/);
  await db.exec('rollback');
  assert.deepEqual(await snapshot(), before);
  console.log('PASS PostgreSQL: full Unicode and JSON preserved, repeat safe, counts only, direct grants fail closed');
} finally {
  await db.close();
}
