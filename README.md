# espn-nfl-api

Typed, zero-dependency TypeScript client for ESPN's undocumented NFL API, plus the notes it was built from.

### *I am not affiliated with ESPN.* The API is unofficial and can change without notice.

## Docs
* [endpoints.txt](endpoints.txt) – quick reference of URLs and query parameters
* [API_FINDINGS.md](API_FINDINGS.md) – log of every endpoint probed (status, shape, quirks)
* [team_id.csv](team_id.csv), [player_id .csv](<player_id .csv>) – id lookups

## Library

Requires Node 18+ (global `fetch`). Install with `npm install espn-nfl-api`, or build locally:

```sh
npm install
npm run build   # -> dist/ (ESM + .d.ts)
npm test        # unit tests with a mocked fetch
```

```ts
import { EspnNfl, teamLogoUrl } from 'espn-nfl-api';

const nfl = new EspnNfl();                      // options: { fetch, timeoutMs, retries }

const board = await nfl.scoreboard();           // current week
const sb = await nfl.scoreboard({ dates: 2024, seasonType: 3, week: 5 }); // Super Bowl LIX
const game = await nfl.summary(401671617);      // boxscore, drives, win probability...

const roster = await nfl.roster('cle');         // id or abbreviation; 'was' is mapped to 'wsh'
const sched = await nfl.schedule(5, { season: 2023 });
const depth = await nfl.depthChart('cle');

const log = await nfl.athleteGameLog(3128720);  // also athlete, athleteStats, athleteSplits, athleteBio, athleteOverview
const top = await nfl.statsByAthlete({ season: 2024, seasonType: 2, sort: 'passing.passingYards:desc' });

const east = await nfl.standings({ season: 2023, level: 3 });
const hits = await nfl.search('mahomes', { type: 'player' });

// Core (hypermedia) API
const ids = await nfl.core.weekEventIds(2024, 2, 1);
const plays = await nfl.core.plays(ids[0]!, { limit: 50 });
const teams = await nfl.core.list('/seasons/2024/teams'); // follows every $ref

teamLogoUrl('wsh');
```

Behaviour worth knowing:
* HTTP 4xx throws `EspnApiError` (with `status`, `url`, `body`); 5xx and network errors are retried.
* ESPN answers `200 {}` for unknown teams. Team endpoints throw `EspnEmptyResponseError` instead of returning `{}`.
* `scoreboard({ dates })` accepts `YYYY`, `YYYYMM`, `YYYYMMDD` or a `Date`; ranges are rejected locally because ESPN returns 400.
* Responses are typed for the commonly used fields; every type also allows extra properties, so unmodelled fields stay reachable.
* Rosters are current-only, and `statsByAthlete` does not support `category`/`position` filters (see API_FINDINGS.md).

## Releasing
1. Add an npm token as the repo secret `NPM_TOKEN` (Settings > Secrets and variables > Actions).
2. Bump `version` in package.json, commit, then create a GitHub Release tagged `v<version>`.
3. [publish.yml](.github/workflows/publish.yml) runs typecheck + tests, checks the tag matches the version, and runs `npm publish --provenance`.
   Run it manually (Actions > Publish to npm > Run workflow) with `dry_run` to rehearse.
