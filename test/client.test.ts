import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EspnNfl, EspnApiError, EspnEmptyResponseError, teamLogoUrl, headshotUrl, type FetchLike } from '../src/index.js';

function mock(routes: (url: string) => { status?: number; body: unknown } | undefined) {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    const r = routes(url) ?? { status: 404, body: { code: 404 } };
    const status = r.status ?? 200;
    return { ok: status < 400, status, text: async () => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) };
  };
  return { fetch, calls };
}

test('scoreboard builds query and validates dates', async () => {
  const m = mock(() => ({ body: { events: [] } }));
  const api = new EspnNfl({ fetch: m.fetch });
  await api.scoreboard({ dates: 2024, seasonType: 3, week: 5 });
  assert.equal(
    m.calls[0],
    'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2024&seasontype=3&week=5',
  );
  await api.scoreboard({ dates: new Date(Date.UTC(2024, 8, 8)) });
  assert.match(m.calls[1]!, /dates=20240908$/);
  await assert.rejects(api.scoreboard({ dates: '20240901-20240915' }), /ranges are not supported/);
});

test('team normalizes was -> wsh and rejects empty {}', async () => {
  const m = mock((u) => (u.endsWith('/teams/wsh') ? { body: { team: { id: '28' } } } : { body: {} }));
  const api = new EspnNfl({ fetch: m.fetch });
  assert.deepEqual(await api.team('WAS'), { team: { id: '28' } });
  await assert.rejects(api.team('zzz'), EspnEmptyResponseError);
});

test('4xx raises EspnApiError without retry; 5xx retries', async () => {
  const m = mock(() => ({ status: 404, body: { code: 404 } }));
  await assert.rejects(new EspnNfl({ fetch: m.fetch }).summary(1), (e: unknown) => e instanceof EspnApiError && e.status === 404);
  assert.equal(m.calls.length, 1);

  let n = 0;
  const f: FetchLike = async () => (++n < 3 ? { ok: false, status: 503, text: async () => '' } : { ok: true, status: 200, text: async () => '{"ok":1}' });
  assert.deepEqual(await new EspnNfl({ fetch: f }).groups(), { ok: 1 });
  assert.equal(n, 3);
});

test('core.list resolves refs and upgrades http', async () => {
  const m = mock((u) =>
    u.includes('/teams?')
      ? { body: { items: [{ $ref: 'http://sports.core.api.espn.com/x/1' }, { $ref: 'http://sports.core.api.espn.com/x/2' }] } }
      : { body: { id: u.slice(-1) } },
  );
  const api = new EspnNfl({ fetch: m.fetch });
  assert.deepEqual(await api.core.list('/seasons/2024/teams'), [{ id: '1' }, { id: '2' }]);
  assert.ok(m.calls.slice(1).every((c) => c.startsWith('https://')));
});

test('core.weekEventIds extracts ids', async () => {
  const m = mock(() => ({ body: { items: [{ $ref: 'http://x/events/401671789?lang=en' }] } }));
  assert.deepEqual(await new EspnNfl({ fetch: m.fetch }).core.weekEventIds(2024, 2, 1), ['401671789']);
});

test('image helpers', () => {
  assert.equal(teamLogoUrl('WAS'), 'https://a.espncdn.com/i/teamlogos/nfl/500/wsh.png');
  assert.equal(headshotUrl(3128720), 'https://a.espncdn.com/i/headshots/nfl/players/full/3128720.png');
});
