import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readActionRoutes } from '../scripts/lib/siteActionRoutes2029.mjs';
import { PUBLIC_HISTORICAL_LECTURE_PATHS } from '../src/lib/publicReadingRelease2029.js';

test('multiline and conditional JSX keeps both destinations, the guard and the following route separate', () => {
  const fixture = `
    import Old from './Old.jsx';
    import Guest from './Guest.jsx';
    import Next from './Next.jsx';
    const getHome = () => import('./Home.jsx');
    const Home = lazy(getHome);
    function First() { return preview ? <Old/> : <Home/> }
    const render = <Routes>
      {/* <Route path="/retired" element={<Old/>} /> */}
      <Route key="root"
        element={guest ? <Guest/> : <Locked flag="lock_world" requireFlag allowAdminView={false}><First/></Locked>}
        path="/"
      /><Route path="/next" element={<Next/>}/>
    </Routes>`;
  const [home, next, ...others] = readActionRoutes(fixture, {});
  assert.equal(home.path, '/');
  assert.deepEqual(new Set(home.sources), new Set(['./Old.jsx', './Home.jsx', './Guest.jsx']));
  assert.deepEqual(home.guards, [{guard: 'Locked', flag: 'lock_world', requireFlag: true, adminView: false}]);
  assert.deepEqual(next.sources, ['./Next.jsx']);
  assert.deepEqual(others, []);
});

test('a route inside a route carries on its address, with the guard and the page of the outer one', () => {
  const [book, inside, ...others] = readActionRoutes(`import Book from './Book.jsx';
    const r = <Route path="/book/:slug" element={<Locked flag="lock_books"><Book/></Locked>}><Route path="*" /></Route>`, {});
  assert.deepEqual([book.path, inside.path], ['/book/:slug', '/book/:slug/*']);
  assert.deepEqual([inside.sources, inside.guards], [book.sources, book.guards]);
  assert.deepEqual(others, []);
});

test('mapped paths expand from the authoritative list; unknown expressions fail instead of disappearing', () => {
  const fixture = 'const routes = <>{pages.map(page => <Route path={page} element={<Page/>}/>)}'
    + '{["privacy","map"].map(kind => <Route path={`/${kind}`} element={<Info/>}/>)}</>';
  assert.deepEqual(readActionRoutes(fixture, {pages: ['/one', '/two']}).map(route => route.path),
    ['/one', '/two', '/privacy', '/map']);
  assert.throws(() => readActionRoutes(fixture, {}), /Unresolved Route path/);
  assert.throws(() => readActionRoutes('const r=<Route path="/" />', {}), /Missing element/);
  assert.throws(() => readActionRoutes('const r=<Route path=",', {}));
});

test('the generated index preserves existing public entries and identifies the actual route modules', () => {
  const map = JSON.parse(readFileSync(new URL('../docs/site-action-map-2029.json', import.meta.url)));
  const routes = new Map(map.routes.map(route => [route.path, route]));
  assert.equal(routes.size, map.routes.length);
  for (const path of [...PUBLIC_HISTORICAL_LECTURE_PATHS, '/privacy', '/updates', '/unsubscribe', '/map', '/beit-midrash/:method']) {
    assert.ok(routes.has(path), path);
  }
  const home = routes.get('/');
  for (const page of ['Home2029Page', 'FollowCenterPreview2029Page']) {
    assert.ok(home.files.includes('src/pages/' + page + '.jsx'), page);
  }
  assert.ok(routes.get('/gematria').files.includes('src/pages/CalculatorPro2029Page.jsx'));
  assert.ok(routes.get('/beit-midrash').files.includes('src/pages/BeitMidrash2029Page.jsx'));
  assert.ok(routes.get('/world').guards.some(g => g.flag === 'lock_world'));
});
