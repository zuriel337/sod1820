"""D14 local acceptance. PG_BIN, psycopg 3, and a directory of pinned pg_get_functiondef files.
Creates its own private Unix socket and disposable cluster. Never accepts a database URL.
"""
import hashlib
import os
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import time
from datetime import datetime

import psycopg
from psycopg.types.json import Jsonb

HERE = Path(__file__).resolve().parent
PREPARE = (HERE / 'PROPOSAL.sql').read_text()
ACTIVATE = (HERE / 'ACTIVATE.sql').read_text()
PINS = {
    'ingest_event': 'a37c4cb1e3c5a0ea59bf771be7f645173ee8bfb403a3ecd5478fe9f0ef46f96f',
    'admin_2029_analytics': '2c13f619ac3940cb28af7cacb28d8d68bd3b1fe6458fe69eda1ab4c2af6b7e43',
    'admin_realtime_now': '1dd5f0d1652886b4a5b5c8665d7689d9b3d619d03fede91ce3984d39976c4ba1',
    '_analytics_cache_on': '5e57f97e1c53536c25968ab5d349afbf4ee379afa1cb8fe995dab9e7f4bbfa3f',
    'analytics_cache_contract_write_guard_v1': '3c3bbbdf69f777102ea626f3680302f6f05e6267ef6af8abfdc1b847516a6cf4',
    'analytics_cache_get_v1': '2a73801d49f5c03b0a99aa59b7555aa7d4a7ad3fa29558531035cea2fee42850',
    'analytics_cache_producer_version_v1': 'f72ecef403edace3f51c02b2548ff4cdb71c3abac13ab91d06c76280a96a2c2d',
}
ADMIN = '00000000-0000-4000-8000-000000000001'
MEMBER = '00000000-0000-4000-8000-000000000002'
ROUTE = '/number/:value'
META = dict(version=2, visitor_id='browser-1', page_path=ROUTE)
STEPS = ['open', 'root_change', 'return_focus', 'root_change', 'full_page_intent', 'close']
EVENT = 'number_research_step'


def run(c, directory):
    def val(q, args=None):
        return c.execute(q, args).fetchone()[0]

    def refused(action, reason):
        try:
            with c.transaction():
                action()
        except psycopg.errors.RaiseException as exc:
            assert reason in str(exc), str(exc)
        else:
            raise AssertionError('should refuse: ' + reason)

    def role(uid):
        val("select set_config('test.uid',%s,false)", (uid,))

    def report(hours=1, prefix=None):
        return val("select admin_2029_analytics(%s,%s)->'site_activity'", (hours, prefix))

    def live():
        return val('select admin_realtime_now(5)')

    def send(step='open', sid='fixture-human', event=EVENT, surface='nav_2029',
             path=ROUTE, props=None, bot=False):
        if props is None:
            props = dict(action_version=1, measurement=META, step=step)
        c.execute("""select ingest_event('browser-1',%s,%s,p_path=>%s,p_app_context=>'chrome',
                     p_session_id=>%s,p_props=>%s,p_is_bot=>%s)""",
                  (surface, event, path, sid, Jsonb(props), bot))

    def acl():
        return c.execute("""select oid,proowner,proacl::text,prosecdef,proconfig from pg_proc
            where proname=any(%s) order by oid""", (list(PINS),)).fetchall()

    def hashes():
        return dict(c.execute("""select proname,encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')
            from pg_proc where proname=any(%s)""", (list(PINS),)).fetchall())

    def benchmark(stage):
        for name, query in [('5m', live), ('24h', lambda: report(24))]:
            query()
            ms = []
            for _ in range(5):
                before = time.perf_counter()
                query()
                ms.append(round(1000 * (time.perf_counter() - before), 2))
            print(stage, name, 'median ms', statistics.median(ms), ms)

    print(val('select version()'))
    assert val('show listen_addresses') == '' and val('select inet_server_addr() is null')
    c.execute((HERE / 'fixture.sql').read_text())
    originals = {}
    for name, digest in PINS.items():
        raw = (directory / (name + '.sql')).read_bytes()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError('wrong export: ' + name)
        originals[name] = raw.decode()
        c.execute(originals[name])
    c.execute("""create trigger trg_analytics_cache_contract_write_v1
        before insert or update of cache_key,payload,computed_at on analytics_cache
        for each row execute function analytics_cache_contract_write_guard_v1()""")
    c.execute('revoke all on function admin_2029_analytics(integer,text),admin_realtime_now(integer) from public')
    rights = acl()
    assert hashes() == PINS and val('select _analytics_cache_on()')
    print('PASS exact 3 RPCs and 4 cache functions')
    refused(lambda: c.execute(ACTIVATE), 'expected inactive')
    refused(send, 'unknown measurement event')
    for surface, event, fields in [
        ('nav_2029', 'number_link_open', {'target_surface': 'number'}),
        ('entry_2029', 'post_number_open', {'entry_surface': 'post'}),
        ('nav_2029', 'panel_open', {'panel': 'number'}),
    ]:
        send(event=event, surface=surface, props=dict(measurement=META, action_version=1, **fields))
    send(surface='page', event='view', props=dict(measurement=META, page_views_version=6))
    c.execute("update events set ts=now()-interval '1 minute'")
    role(ADMIN)
    original = live()
    assert original['now_views'] == 1 and original['now_events'] == 4
    assert 'number_research' not in original and 'number_research' not in report()
    assert all(original[k] == 1 for k in ('panel_opens', 'number_link_opens', 'post_number_opens'))
    with c.transaction(force_rollback=True):
        c.execute(originals['admin_realtime_now'].replace('admin_realtime_now_v4:', 'unexpected:'))
        drift = hashes()
        refused(lambda: c.execute(PREPARE), 'baseline changed')
        assert hashes() == drift
    c.execute(PREPARE)
    assert acl() == rights
    prepared = hashes()
    assert all(prepared[k] in ACTIVATE for k in list(PINS)[:3])
    refused(lambda: c.execute(PREPARE), 'baseline changed')
    before = live()
    assert before.pop('number_research') == report()['number_research'] == dict(counts=None, measured_from=None)
    assert before == original
    print('PASS baseline, preactivation, 18 original realtime keys, ACL, order and repeat guards')

    role('')
    refused(live, 'not authorized')
    refused(report, 'not authorized')
    valid = dict(action_version=1, measurement=META, step='open')
    for change in [dict(step='bad'), dict(step=9), dict(step=None), dict(step=['open']),
                   dict(panel='number'), dict(expression='private'), dict(count=7), dict(method='test'),
                   dict(_measurement_account=MEMBER), dict(action_version=2),
                   dict(measurement=dict(META, page_path='/number/private'))]:
        refused(lambda: send(props=valid | change), 'invalid number research step')
    refused(lambda: send(props={'action_version': 1, 'step': 'open'}), 'invalid number research step')
    refused(lambda: send(props=dict(action_version=1, measurement=META)), 'invalid number research step')
    refused(lambda: send(path='/world'), 'invalid number research step')
    refused(lambda: send(event='panel_open'), 'unknown action field')
    refused(lambda: send(props=valid | {'measurement': dict(META, term='private')}), 'invalid measurement envelope')
    send(bot=True)
    assert val('select count(*) from events') == 4
    for step in STEPS:
        send(step)
    assert val('select count(*) from events where person_id is not null') == 0
    role(MEMBER)
    refused(live, 'not authorized')
    refused(report, 'not authorized')
    send(sid='fixture-member')
    assert val("select props->>'_measurement_account' from events where session_id='fixture-member'") == MEMBER
    send(sid='fixture-bot')
    assert val("select count(*) from events where event_type=%s", (EVENT,)) == 8
    shapes = c.execute("select path,props from events where event_type=%s", (EVENT,)).fetchall()
    for path, props in shapes:
        assert path == ROUTE and props['measurement'] == META and props['_measurement_verified'] == 2
        assert set(props) == set(valid) | {'_measurement_verified', '_measurement_account'}
    print('PASS 16 malformed requests, bot suppression, guest/member separation, admin guards')
    role(ADMIN)
    c.execute("update events set ts=now()-interval '1 minute'")
    assert live()['number_research']['counts'] is None
    with c.transaction(force_rollback=True):
        c.execute("set local timezone='Asia/Jerusalem'")
        lower = val('select clock_timestamp()')
        c.execute(ACTIVATE)
        upper = val('select clock_timestamp()')
        a = report()['number_research']
        assert a == live()['number_research'] and a['counts'] is None
        assert lower <= datetime.fromisoformat(a['measured_from']) <= upper
        assert a == live()['number_research']
        print('cache keys and hits', c.execute('select cache_key,hit_count from analytics_cache order by 1').fetchall())
        assert acl() == rights
        refused(lambda: c.execute(ACTIVATE), 'expected inactive')
        assert report()['number_research'] == a
        print('PASS exact activation, one instant, mixed windows, no reset', a)
    assert hashes() == prepared

    # No sleeping or changing the server clock. Simulate older activations ONLY
    # in disposable test copies. The original two files above ran byte-for-byte.
    def elapsed(delta):
        assert ACTIVATE.count('statement_timestamp()') == 1
        c.execute(ACTIVATE.replace('statement_timestamp()', "(now() - interval '" + delta + "')"))

    with c.transaction(force_rollback=True):
        elapsed('10 minutes')
        assert report()['number_research']['counts'] is None
        assert live()['number_research']['counts']['open'] == 2
    with c.transaction(force_rollback=True):
        elapsed('1 hour')
        assert report(2)['number_research']['counts'] is None
        assert report(1, '/number/:value/')['number_research']['counts'] is None
        assert report(1, '/post')['number_research']['counts'] is None
        assert report(1, '/number/710')['number_research']['counts'] is None
        counts = dict(open=2, root_change=2, return_focus=1, full_page_intent=1,
                      close=1, sessions=2, root_change_sessions=1)
        assert report()['number_research']['counts'] == report(1,'/number')['number_research']['counts'] == counts
        assert report(1, ROUTE)['number_research']['counts'] == counts
        real = live()
        assert real['number_research']['counts'] == counts
        assert real['now_events'] == original['now_events'] + 7
        for k in original.keys() - {'now_events'}:
            assert real[k] == original[k], k
        c.execute("delete from events where event_type=%s", (EVENT,))
        assert set(live()['number_research']['counts'].values()) == {0}
        assert set(report()['number_research']['counts'].values()) == {0}
        print('PASS full window, exact boundary, mixed, unsupported path, real zeros and historical counters')

    def restore():
        for k in list(PINS)[:3]:
            c.execute(originals[k])
        assert hashes() == PINS and acl() == rights
    restore()
    assert original['now_views'] == live()['now_views']
    c.execute("""insert into events(event_id,ts,sod_id,session_id,surface,event_type,path,is_bot,props)
        select gen_random_uuid(), now()-interval '1 second'*(1+n%7200), 'browser-'||(n%40),
        'session-'||(n%100), 'nav_2029','number_link_open','/number/:value',false,
        '{"action_version":1,"_measurement_verified":2,"measurement":{"version":2,"page_path":"/number/:value"}}'
        from generate_series(1,10000) n""")
    c.execute('analyze events')
    benchmark('base')
    c.execute(PREPARE)
    elapsed('25 hours')
    benchmark('active')
    restore()
    assert 'number_research' not in live() and 'number_research' not in report()
    assert val('select count(*) from events') == 10012
    print('PASS rollback: original hashes, ACL and 10012 rows retained')


if __name__ == '__main__':
    # Do not inherit connection defaults that could redirect or alter the local run.
    for key in list(os.environ):
        if key.startswith('PG') and key != 'PG_BIN':
            del os.environ[key]
    if not __debug__:
        raise SystemExit('Assertions required')
    pg = Path(os.environ['PG_BIN'])
    with tempfile.TemporaryDirectory(prefix='d14-') as tmp:
        def command(name, *args):
            subprocess.run([pg / name, '-D', tmp + '/data', *args], check=True, stdout=subprocess.DEVNULL)
        command('initdb', '-U', 'postgres', '-A', 'trust', '--no-locale', '-E', 'UTF8')
        command('pg_ctl', '-o', f"-k {tmp} -c listen_addresses='' -c jit=off", '-l', tmp + '/server.log', '-w', 'start')
        try:
            with psycopg.connect(host=tmp, dbname='postgres', user='postgres', autocommit=True) as db:
                run(db, Path(sys.argv[1]))
        finally:
            command('pg_ctl', '-m', 'immediate', '-w', 'stop')
