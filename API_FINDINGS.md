# ESPN hidden NFL API — probe log

Probed on 2026-12-20 with `curl` (no auth, no API key, no special headers). Every URL below was actually requested.
Sample ids: team CLE = `5`, player Nick Chubb = `3128720`, game `401671617` (ARI @ BUF, 2024 wk 1),
game `401772510` and `401326509` (older games). "Current season" at probe time was 2026 week 15.

Tip: use `curl --compressed`; some hosts gzip even without being asked, and error bodies come back gzipped otherwise.

The TypeScript client in `src/` (see README) wraps every endpoint marked 200 below that is useful for NFL data;
its unit tests use a mocked fetch, and it was smoke-tested live against the same URLs.

## Hosts

| Host | Style | Notes |
|---|---|---|
| `site.api.espn.com/apis/site/v2/...` | Flat JSON, presentation-oriented | Scoreboard, summary, teams, news, injuries |
| `site.api.espn.com/apis/v2/...` | Flat JSON | Standings only |
| `site.web.api.espn.com/apis/common/v3/...` | Flat JSON | Athletes, league stat leaderboards, search |
| `site.web.api.espn.com/apis/fitt/v3/...` | Flat JSON | Power index (FPI) |
| `sports.core.api.espn.com/v2/...` | Hypermedia (`$ref` links, paged) | Most complete; see Core section |
| `sports.core.api.espn.com/v3/...` | Flat, paged | Athlete list/details only |
| `now.core.api.espn.com/v1/...` | Headlines feed | |
| `cdn.espn.com/core/nfl/...?xhr=1` | Page-JSON (what espn.com renders) | Game package pages |
| `a.espncdn.com` | Static images | Logos, headshots, resizer |

Error shapes seen: `{"code":400,"message":"Failed to get events endpoint."}` (bad scoreboard `dates`),
`{"code":1,"detail":"general error: invalid URI"}` (missing/invalid required param), `{"code":404,"message":"...pvt/..."}`
(unknown id; leaks internal host names), `{"error":{"message":"application error","code":404}}` (core API),
and bare `{}` with HTTP 200 for unknown teams/unsupported sub-resources.

## 1. Previously documented endpoints — re-verified (all HTTP 200)

| Endpoint | Result |
|---|---|
| `site/v2/.../nfl/scoreboard` | keys `leagues, season, week, events, provider`; 16 events; `leagues[0].calendar` holds all 4 season types with per-week start/end dates |
| `scoreboard?seasontype=2&week=1` | works; `season={type,year}`, `week={number}`. `seasontype=4` is ignored (falls back to current) |
| `scoreboard/{gameId}` | single event object (`id,uid,date,name,shortName,season,week,competitions,links,status`) |
| `summary?event={id}` | 18 top-level sections (see below). Works for old games (401326509) |
| `news` | `{header, link, articles[]}` |
| `now.core.api.espn.com/v1/sports/news/{articleId}` | `{headlines[], resultsCount, ...}` with full `story` HTML |
| `teams?limit=32` | `{sports:[{leagues:[{teams:[{team}]}]}]}` – 32 teams |
| `teams/{id or abbr}` | `{team}` with record, nextEvent, standingSummary, logos |
| `teams/{id}/roster` | `{athletes:[{position:"offense"/"defense"/"specialTeam"/"injuredReserveOrOut"/"suspended"/"practiceSquad", items[]}], coach[], season}` |
| `teams/{id}/statistics` | `{results:{stats:{categories[passing,rushing,receiving,miscellaneous,defensive,defensiveInterceptions,general,returning,kicking,punting,scoring]}, opponent}}` |
| `teams/{id}/schedule` | `{events[], byeWeek, season, requestedSeason}` |
| `common/v3/.../athletes/{id}` | `{athlete{...}, season, league, news, playerSwitcher, quicklinks}` |
| `common/v3/.../athletes/{id}/stats` | `{filters, teams, categories[rushing,receiving,passing,defensive,scoring], glossary}`; each category has per-year `statistics[]` plus `totals` |
| `apis/v2/.../standings` | `{children:[AFC, NFC]}` each with `standings.entries[].stats[]` (wins, losses, playoffSeed, clincher, pointDifferential, streak, divisionRecord, Home/Road splits ...) |
| `standings?season=2019` | works; entries are 2019 teams (`seasonDisplayName: "2019"`) |
| headshot / team logo PNGs | headshot is 600×436 RGBA; logo 500×500 |

### `summary` sections (game id 401772510)
`boxscore{teams,players}`, `format`, `gameInfo{venue,attendance,officials}`, `drives{previous}`, `leaders`, `injuries`,
`broadcasts`, `pickcenter`, `odds`, `againstTheSpread`, `scoringPlays`, `news`, `header`, `winprobability[]`, `article`,
`videos`, `wallclockAvailable`, `meta`, `standings`.
`boxscore.players[i].statistics` categories: passing, rushing, receiving, fumbles, defensive, interceptions,
kickReturns, puntReturns, kicking, punting. `winprobability` = one `{homeWinPercentage, tiePercentage, playId}` per play.
`pickcenter`/`odds` are empty for games that no longer carry lines.

## 2. New endpoints on `site.api.espn.com/apis/site/v2/sports/football/nfl`

| Endpoint | Status | Notes |
|---|---|---|
| `scoreboard?dates=20240908` | 200 | single day (YYYYMMDD) → 13 games |
| `scoreboard?dates=202409` | 200 | whole month → 64 events |
| `scoreboard?dates=2023&seasontype=2&week=5` | 200 | historical week; `week.teamsOnBye` lists bye teams |
| `scoreboard?dates=2024&seasontype=3&week=1..5` | 200 | 6 / 4 / 2 / 1 / 1 games. **Wk4 = Pro Bowl (AFC VS NFC), wk5 = Super Bowl** in 2024 |
| `scoreboard?dates=2024&seasontype=1&week=1` | 200 | preseason (HOF game) |
| `scoreboard?dates=20240901-20240915` | **400** | day ranges are rejected (also `20240908-20240909`) |
| `scoreboard?limit=2` | 200 | limits events |
| `scoreboard?tz=America/New_York`, `?lang=es&region=us` | 200 | accepted; dates stay UTC |
| `scoreboard?week=3` | 200 | week only → current season type |
| `scoreboard?groups=80` | 200 | 0 events (80 is an FBS group id, not NFL) |
| `summary` (no `event`) | 400 | `invalid URI` |
| `summary?event=1` | 404 | error leaks internal core URL |
| `injuries` | 200 | league-wide: 32 teams × `injuries[{athlete,status,date,type,shortComment,longComment}]` |
| `transactions` | 200 | paged (25/page, 2,633 total, 106 pages): signings, cuts, trades |
| `groups` | 200 | conference → division → teams tree |
| `draft` | 200 | `{displayName, picks[], positions[], rounds[], teams[], status}`; `picks` empty before the order is set |
| `teams?limit=5&page=2` | 200 | paging works; `teams?groups=8` is ignored (still 32) |
| `teams/CLE`, `teams/wsh`, `teams/31`, `33`, `34` | 200 | case-insensitive; 31 = AFC, 32 = NFC (all-star teams), 33 = BAL, 34 = HOU |
| `teams/was`, `teams/cleveland-browns`, `teams/zzz` | 200 | body is `{}` – ESPN uses `wsh`; slugs unsupported |
| `teams/cle?enable=roster,stats` | 200 | adds `athletes` to the team object |
| `teams/cle/depthcharts` | 200 | formations "Base 4-3 D", "Special Teams", "3WR 1TE"; `positions.{qb,lde,...}.athletes[]` |
| `teams/cle/schedule?season=2023&seasontype=2` | 200 | 17 games; `requestedSeason.year = 2023` |
| `teams/cle/statistics?season=2023&seasontype=2` | 200 | `requestedSeason` reflects the query |
| `teams/cle/roster?season=2023` | 200 | **empty** position groups – only the current roster is served |
| `teams/cle/injuries`, `/transactions`, `/leaders` | 200 | empty `{}` – not implemented here |
| `news?team=5` | 200 | team-filtered, 6 articles |
| `news?limit=3`, `news?limit=2&page=2`, `news?type=headline` | 200 | limit/page/type accepted |
| `/apis/site/v2/sports`, `/sports/football`, `/sports/football/nfl` | 404 | no discovery/index endpoints |
| `football/college-football/scoreboard`, `.../college-football/teams?limit=2` | 200 | same API shape works for other leagues |

## 3. Standings (`site.api.espn.com/apis/v2/sports/football/nfl/standings`)
| Query | Status | Notes |
|---|---|---|
| `?season=2023` | 200 | historical |
| `?sort=winpercent:desc` | 200 | changes ordering of entries |
| `?level=3` | 200 | 2 conference nodes, each with 4 division `children` (default is conference-level only) |
| `?type=0` | 200 | ignored |
| `/apis/v2/sports/football/nfl/scoreboard` | 404 | v2 is standings-only |

## 4. `site.web.api.espn.com/apis/common/v3/sports/football/nfl`
| Endpoint | Status | Notes |
|---|---|---|
| `athletes/{id}/overview` | 200 | `{statistics, news[13], nextGame, gameLog, rotowire{headline,story,published}}` |
| `athletes/{id}/gamelog` (+`?season=2023`) | 200 | `{names, labels, events{gameId:{week,atVs,gameDate,score,gameResult,opponent,stats}}, seasonTypes[]}` |
| `athletes/{id}/splits` | 200 | situational splits: Outcome, Location, Weather, Opponent, Quarter, Down, … |
| `athletes/{id}/bio` | 200 | `{teamHistory:[{id,displayName,logo,seasons}]}` |
| `athletes/{id}/stats?season=2023` | 200 | `season` accepted (response shrinks) |
| `athletes/{id}/news` | 404 | not routed |
| `athletes?limit=3` | 400 | no list endpoint (use core `athletes`) |
| `teams/5`, `leaders` | 404 | not on this host |
| `statistics/byathlete?limit=3&season=2024&seasontype=2` | 200 | paged leaderboard (`pagination.count/limit/page/pages/next`), `athletes[{athlete,categories}]` |
| `statistics/byathlete?...&page=2`, `&sort=passing.passingYards:desc` | 200 | paging and sort accepted |
| `statistics/byathlete?category=passing` / `?position=qb` | 400 | rejected |
| `statistics/byteam` | 200 | 32 teams × categories |
| `search?query=chubb&limit=3&type=player&sport=football` | 200 | `{items:[{displayName,type,uid,leagueRelationships,...}]}` |
| `…/apis/search/v2?query=browns&limit=2` | 200 | grouped by `player, team, article, replay, clips` with `resultTypes[].totalFound` |
| `…/apis/fitt/v3/sports/football/nfl/powerindex` | 200 | FPI: per-team `categories[fpi, projections, efficiencies]`; `limit` defaults to 1000 |
| `…/apis/fantasy/v2/games/ffl/news/players?playerId=3128720` | 200 | `{feed[43]}` Rotowire-style items |
| `fantasy.espn.com/apis/v3/games/ffl/seasons/2024/players` | 302 | redirects to www.espn.com/fantasy/ |
| `…/apis/v2/scoreboard/header?sport=football&league=nfl` | 400 | needs other params |
| `…/apis/v2/sports/football/nfl/qbr?season=2024` | 404 | use core `qbr` |

## 5. `now.core.api.espn.com`
| Endpoint | Status | Notes |
|---|---|---|
| `/v1/sports/news?limit=2&sport=football` | 200 | `{headlines[], resultsCount, breakingNews}` |
| `/v1/sports/news?leagues=nfl&limit=2` | 200 | NFL only |
| `/v2/sports/news` | 404 | v1 only |

## 6. `cdn.espn.com/core/nfl/*?xhr=1`
Returns the JSON behind the espn.com page.
| Page | Status | Notes |
|---|---|---|
| `scoreboard?xhr=1` | 200 | `content.sbData` plus nav/ads metadata |
| `standings?xhr=1` | 200 | large (470 KB) |
| `schedule?xhr=1&year=2024&week=1` | 200 | |
| `game|boxscore|playbyplay|matchup|recap?xhr=1&gameId={id}` | 200 | `{gameId, gamepackageJSON, content, ...}`; `gamepackageJSON` ≈ `/summary` |
| `lineups?xhr=1&gameId=…` | 302 | redirects to `/nfl/scoreboard` |

## 7. Core API — `https://sports.core.api.espn.com/v2/sports/football/leagues/nfl`
Paged hypermedia: `{count, pageIndex, pageSize, pageCount, items:[{"$ref"}]}`; `?limit=` and `?page=` work (default 25).
`$ref` URLs are `http://` – they also work over `https://`.

| Path (relative) | Status | Notes |
|---|---|---|
| `` | 200 | league: id 28, `season`, links to every sub-resource |
| `/seasons` | 200 | 105 seasons |
| `/seasons/2024`, `/types`, `/types/2/weeks`, `/types/2/weeks/1` | 200 | 4 types (1 pre, 2 reg, 3 post, 4 off); week has `startDate/endDate/events/qbr/talentpicks/rankings` refs |
| `/seasons/2024/types/2/weeks/1/events` | 200 | 16 game refs |
| `/events/{id}` | 200 | event with refs to season, week, venue, competitions |
| `/events/{id}/competitions/{id}` | 200 | |
| `…/status` | 200 | `{clock, displayClock, period, type}` |
| `…/odds`, `…/odds/{providerId}` | 200 | one item per book (e.g. 2000 = Bet 365, 58 = ESPN BET) |
| `…/probabilities` | 200 | 172 items, one per play |
| `…/plays?limit=3` | 200 | 172 plays; `text, shortText, awayScore, homeScore, type, ...` |
| `…/drives` | 200 | |
| `…/predictor` | 200 | BPI pre-game win probabilities per side |
| `…/situation` | 200 | down, distance, yardLine, lastPlay |
| `…/officials`, `…/broadcasts` | 200 | |
| `…/competitors/{teamId}/roster` | 200 | `entries[{playerId,starter,jersey,athlete}]` |
| `…/competitors/{teamId}/statistics` | 200 | 11 KB team game stats |
| `…/competitors/{teamId}/leaders`, `/linescores`, `/score` | 200 | |
| `…/powerindex/{teamId}` | 404 | `no instance found` |
| `/seasons/2024/teams?limit=40`, `/seasons/2024/teams/5` | 200 | 32 teams |
| `/seasons/2024/teams/5/athletes?limit=100` | 200 | 80 athletes as refs |
| `/seasons/2024/teams/5/coaches`, `/depthcharts`, `/events` | 200 | |
| `/seasons/2024/types/2/teams/5/statistics` | 200 | splits categories: general, passing, rushing, receiving, defensive, defensiveInterceptions, kicking, returning, punting, scoring, miscellaneous |
| `/seasons/2024/types/2/teams/5/record` | 200 | overall, Home, Road, vs. Div., vs. Conf. |
| `/seasons/2024/types/2/teams/5/leaders` | 200 | passingLeader, rushingLeader, receivingLeader, passingYards, … |
| `/seasons/2024/types/2/teams/5/ats`, `/odds/58/records` | 200 / 404 | `ats` empty; `odds/.../records` 404 |
| `/seasons/2024/teams/5/attendance`, `/teams/5/ats`, `/teams/5/injuries` | 404 / 404 / 200 | `injuries` returns refs |
| `/athletes?limit=5` | 200 | 20,337 athletes (all-time) |
| `/athletes/3128720` | 200 | bio, positions, contracts refs |
| `/athletes/3128720/contracts` | 200 | one ref per year (2018–2025) |
| `/athletes/3128720/statistics/0` | 200 | career stats |
| `/seasons/2024/athletes/3128720` | 200 | |
| `/seasons/2024/types/2/athletes/3128720/statistics/0` | 200 | splits: general, passing, rushing, receiving, defensive, defensiveInterceptions, scoring |
| `/seasons/2024/athletes/3128720/status`, `/eventlog`, `/notes`, `/injuries`, `/projections` | 404 | not available (eventlog also 404 under `types/2`) |
| `/seasons/2024/types/2/leaders` | 200 | league leaders: passingYards, rushingYards, … |
| `/seasons/2024/types/2/groups` | 200 | group 8 = AFC, 7 = NFC |
| `/seasons/2024/types/2/groups/8/standings`, `/standings/0` | 200 | 4 standings types (overall, playoff, …); `0` has per-team `records[{name,stats[]}]` |
| `/seasons/2024/types/2/weeks/1/qbr/0` | 200 | 32 QBR rows, paged |
| `/seasons/2024/types/2/weeks/1/talentpicks` | 200 | |
| `/seasons/2024/types/2/qbr/0` | 404 | only weekly QBR |
| `/seasons/2024/draft`, `/draft/rounds`, `/draft/athletes?limit=3` | 200 | 668 draft prospects, 7 rounds |
| `/seasons/2024/futures` | 200 | e.g. "Total Regular Season Passing Yards" |
| `/seasons/2024/coaches`, `/coaches/3017859` | 200 | |
| `/seasons/2024/rankings` | 200 | empty (no polls in NFL) |
| `/positions`, `/positions/8` | 200 | 74 positions; 8 = QB |
| `/venues`, `/venues/3883` | 200 | 681 venues |
| `/franchises` | 200 | 32 |
| `/awards`, `/providers`, `/calendar` | 200 | 20 awards; calendar has ondays/offdays/blacklist/whitelist |
| `https://sports.core.api.espn.com/v3/sports/football/nfl/athletes?limit=3&active=true` | 200 | flat paged athlete objects (not refs); the first rows are junk (`" [35]"`) so filter on `active` |
| `…/v3/sports/football/nfl/athletes/{id}` | 200 | flat athlete |

## 8. Images
| URL | Result |
|---|---|
| `a.espncdn.com/i/headshots/nfl/players/full/{id}.png` | 600×436 PNG |
| `a.espncdn.com/i/teamlogos/nfl/500/{abbr}.png` | 500×500 PNG; `wsh` for Washington |
| `…/teamlogos/nfl/500-dark/{abbr}.png`, `…/500/scoreboard/{abbr}.png` | 200 but byte-identical to the plain 500 logo (the NFL dark variant isn't served here; the `bio` endpoint advertises a `logoDark` URL) |
| `a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/{id}.png&w=200&h=146` | 200, resized to 200×146 |

## Corrections to the earlier docs
* Postseason week 4 is the **Pro Bowl** and week 5 is the **Super Bowl** (verified for 2024), not week 4.
* Use `wsh` (not `was`) for the Washington abbreviation in `/teams/{abbr}`.
* `teams/{id}/roster` ignores `season` — historical rosters are not available.
* `scoreboard?dates=` accepts `YYYY`, `YYYYMM`, `YYYYMMDD`, but not a range.

## Not probed
Write endpoints, authenticated fantasy (`fantasy.espn.com`) APIs, and anything requiring cookies. Rate limits were not hit during ~190 requests, but none were stress-tested.
