import { Http, qs, type ClientOptions } from './http.js';
import { normalizeTeam, type TeamKey } from './images.js';
import type * as T from './types.js';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl';
const SITE_V2 = 'https://site.api.espn.com/apis/v2/sports/football/nfl';
const WEB = 'https://site.web.api.espn.com/apis/common/v3/sports/football/nfl';
const CORE = 'https://sports.core.api.espn.com/v2/sports/football/leagues/nfl';
const NOW = 'https://now.core.api.espn.com/v1/sports/news';
const CDN = 'https://cdn.espn.com/core/nfl';

export interface ScoreboardOptions {
  /** 1 preseason, 2 regular, 3 postseason. */
  seasonType?: T.SeasonType;
  week?: number;
  /**
   * Year (2024), month ("202409"), day ("20240908" or a Date). A year is required to read a past season.
   * Ranges ("20240901-20240915") are rejected by ESPN and by this client.
   */
  dates?: string | number | Date;
  limit?: number;
}

export interface SeasonOptions {
  season?: number;
  seasonType?: T.SeasonType;
}

function formatDates(d: string | number | Date): string {
  if (d instanceof Date) {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`;
  }
  const s = String(d);
  if (!/^\d{4}(\d{2}(\d{2})?)?$/.test(s)) {
    throw new Error(`Invalid dates "${s}": use YYYY, YYYYMM or YYYYMMDD (ranges are not supported by ESPN)`);
  }
  return s;
}

export class EspnNfl {
  private readonly http: Http;

  constructor(options: ClientOptions = {}) {
    this.http = new Http(options);
  }

  // ---- games ---------------------------------------------------------

  async scoreboard(o: ScoreboardOptions = {}): Promise<T.Scoreboard> {
    return this.http.getJson(
      `${SITE}/scoreboard` +
        qs({
          dates: o.dates === undefined ? undefined : formatDates(o.dates),
          seasontype: o.seasonType,
          week: o.week,
          limit: o.limit,
        }),
    );
  }

  /** A single event (works for finished games too). */
  game(gameId: string | number): Promise<T.ScoreboardEvent> {
    return this.http.getJson(`${SITE}/scoreboard/${gameId}`);
  }

  /** Boxscore, drives, scoring plays, win probability, odds, injuries... */
  summary(gameId: string | number): Promise<T.GameSummary> {
    return this.http.getJson(`${SITE}/summary${qs({ event: gameId })}`);
  }

  // ---- league --------------------------------------------------------

  news(o: { limit?: number; page?: number; teamId?: string | number } = {}): Promise<T.News> {
    return this.http.getJson(`${SITE}/news` + qs({ limit: o.limit, page: o.page, team: o.teamId }));
  }

  article(articleId: string | number): Promise<{ headlines: T.Article[]; [k: string]: unknown }> {
    return this.http.getJson(`${NOW}/${articleId}`);
  }

  /** Cross-sport headline feed filtered to NFL. */
  headlines(limit = 10): Promise<{ headlines: T.Article[]; [k: string]: unknown }> {
    return this.http.getJson(`${NOW}${qs({ leagues: 'nfl', limit })}`);
  }

  injuries(): Promise<T.InjuriesResponse> {
    return this.http.getJson(`${SITE}/injuries`);
  }

  transactions(page?: number): Promise<T.TransactionsResponse> {
    return this.http.getJson(`${SITE}/transactions${qs({ page })}`);
  }

  groups(): Promise<T.GroupsResponse> {
    return this.http.getJson(`${SITE}/groups`);
  }

  draft(): Promise<Record<string, unknown> & { positions: unknown[]; picks: unknown[] }> {
    return this.http.getJson(`${SITE}/draft`);
  }

  /** @param level 3 = division level; default is conference level */
  standings(o: { season?: number; sort?: string; level?: number } = {}): Promise<T.StandingsResponse> {
    return this.http.getJson(`${SITE_V2}/standings` + qs({ season: o.season, sort: o.sort, level: o.level }));
  }

  /** Football Power Index for every team. */
  powerIndex(): Promise<{ teams: { team: T.TeamRef; categories: unknown[] }[]; [k: string]: unknown }> {
    return this.http.getJson('https://site.web.api.espn.com/apis/fitt/v3/sports/football/nfl/powerindex');
  }

  // ---- teams ---------------------------------------------------------

  teams(): Promise<T.TeamsResponse> {
    return this.http.getJson(`${SITE}/teams?limit=32`);
  }

  team(team: TeamKey): Promise<T.TeamResponse> {
    return this.http.getJson(`${SITE}/teams/${normalizeTeam(team)}`, { rejectEmpty: true });
  }

  /** Current roster only; ESPN ignores `season` for rosters. */
  roster(team: TeamKey): Promise<T.RosterResponse> {
    return this.http.getJson(`${SITE}/teams/${normalizeTeam(team)}/roster`, { rejectEmpty: true });
  }

  teamStatistics(team: TeamKey, o: SeasonOptions = {}): Promise<T.TeamStatisticsResponse> {
    return this.http.getJson(
      `${SITE}/teams/${normalizeTeam(team)}/statistics` + qs({ season: o.season, seasontype: o.seasonType }),
      { rejectEmpty: true },
    );
  }

  schedule(team: TeamKey, o: SeasonOptions = {}): Promise<T.TeamScheduleResponse> {
    return this.http.getJson(
      `${SITE}/teams/${normalizeTeam(team)}/schedule` + qs({ season: o.season, seasontype: o.seasonType }),
      { rejectEmpty: true },
    );
  }

  depthChart(team: TeamKey): Promise<T.DepthChartResponse> {
    return this.http.getJson(`${SITE}/teams/${normalizeTeam(team)}/depthcharts`, { rejectEmpty: true });
  }

  // ---- athletes ------------------------------------------------------

  athlete(id: string | number): Promise<T.AthleteResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}`);
  }

  /** Per-year stats plus career totals. */
  athleteStats(id: string | number, season?: number): Promise<T.AthleteStatsResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}/stats${qs({ season })}`);
  }

  athleteGameLog(id: string | number, season?: number): Promise<T.AthleteGameLogResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}/gamelog${qs({ season })}`);
  }

  athleteSplits(id: string | number): Promise<T.AthleteSplitsResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}/splits`);
  }

  athleteBio(id: string | number): Promise<T.AthleteBioResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}/bio`);
  }

  athleteOverview(id: string | number): Promise<T.AthleteOverviewResponse> {
    return this.http.getJson(`${WEB}/athletes/${id}/overview`);
  }

  /**
   * League-wide player leaderboard. `sort` e.g. "passing.passingYards:desc".
   * (`category` / `position` filters are rejected by ESPN.)
   */
  statsByAthlete(o: { season?: number; seasonType?: 2 | 3; limit?: number; page?: number; sort?: string } = {}): Promise<T.ByAthleteResponse> {
    return this.http.getJson(
      `${WEB}/statistics/byathlete` +
        qs({ season: o.season, seasontype: o.seasonType, limit: o.limit, page: o.page, sort: o.sort }),
    );
  }

  statsByTeam(): Promise<{ teams: { team: T.TeamRef; categories: unknown[] }[]; [k: string]: unknown }> {
    return this.http.getJson(`${WEB}/statistics/byteam`);
  }

  search(query: string, o: { limit?: number; type?: 'player' | 'team' | 'article' } = {}): Promise<T.SearchResponse> {
    return this.http.getJson(
      'https://site.web.api.espn.com/apis/common/v3/search' +
        qs({ query, limit: o.limit, type: o.type, sport: 'football', league: 'nfl' }),
    );
  }

  /** Fantasy news feed for one player. */
  playerNews(playerId: string | number): Promise<{ feed: T.Article[]; resultsCount: number; [k: string]: unknown }> {
    return this.http.getJson(
      `https://site.web.api.espn.com/apis/fantasy/v2/games/ffl/news/players${qs({ playerId })}`,
    );
  }

  // ---- cdn game pages -------------------------------------------------

  /** `page` JSON from cdn.espn.com (`?xhr=1`). Game pages need `gameId`. */
  gamePackage(
    page: 'game' | 'boxscore' | 'playbyplay' | 'matchup' | 'recap',
    gameId: string | number,
  ): Promise<{ gameId: string; gamepackageJSON: Record<string, unknown>; [k: string]: unknown }> {
    return this.http.getJson(`${CDN}/${page}${qs({ xhr: 1, gameId })}`);
  }

  // ---- core API (hypermedia) -----------------------------------------

  readonly core = {
    /** GET any core path relative to the NFL league root, e.g. `/seasons/2024`. */
    get: <R = unknown>(path: string, params: Record<string, string | number | undefined> = {}): Promise<R> =>
      this.http.getJson<R>(`${CORE}${path.startsWith('/') || path === '' ? path : '/' + path}${qs(params)}`),

    /** Follow a `$ref` link (http is upgraded to https). */
    resolve: <R = unknown>(ref: T.Ref | string): Promise<R> =>
      this.http.getJson<R>((typeof ref === 'string' ? ref : ref.$ref).replace(/^http:/, 'https:')),

    /** Fetch a paged list and resolve every item's `$ref` (sequentially paged, parallel resolve). */
    list: async <R = unknown>(path: string, params: { limit?: number; page?: number } = {}): Promise<R[]> => {
      const page = await this.core.get<T.CoreList>(path, { limit: params.limit ?? 100, page: params.page });
      return Promise.all(page.items.map((i) => this.core.resolve<R>(i)));
    },

    /** Event ids for a week. */
    weekEventIds: async (season: number, seasonType: T.SeasonType, week: number): Promise<string[]> => {
      const l = await this.core.get<T.CoreList>(`/seasons/${season}/types/${seasonType}/weeks/${week}/events`);
      return l.items.map((i) => /events\/(\d+)/.exec(i.$ref)?.[1] ?? '').filter(Boolean);
    },

    plays: (gameId: string | number, o: { limit?: number; page?: number } = {}): Promise<T.CoreList<T.CorePlay>> =>
      this.core.get(`/events/${gameId}/competitions/${gameId}/plays`, { limit: o.limit ?? 300, page: o.page }),

    odds: (gameId: string | number): Promise<T.CoreList<Record<string, unknown>>> =>
      this.core.get(`/events/${gameId}/competitions/${gameId}/odds`),

    probabilities: (gameId: string | number): Promise<T.CoreList<Record<string, unknown>>> =>
      this.core.get(`/events/${gameId}/competitions/${gameId}/probabilities`, { limit: 300 }),

    predictor: (gameId: string | number): Promise<Record<string, unknown>> =>
      this.core.get(`/events/${gameId}/competitions/${gameId}/predictor`),

    athletes: (o: { limit?: number; page?: number } = {}): Promise<T.CoreList> =>
      this.core.get('/athletes', { limit: o.limit, page: o.page }),

    athleteSeasonStats: (athleteId: string | number, season: number, seasonType: T.SeasonType = 2): Promise<Record<string, unknown>> =>
      this.core.get(`/seasons/${season}/types/${seasonType}/athletes/${athleteId}/statistics/0`),

    leaders: (season: number, seasonType: T.SeasonType = 2): Promise<Record<string, unknown>> =>
      this.core.get(`/seasons/${season}/types/${seasonType}/leaders`),

    /** Weekly QBR. */
    qbr: (season: number, seasonType: T.SeasonType, week: number): Promise<T.CoreList<Record<string, unknown>>> =>
      this.core.get(`/seasons/${season}/types/${seasonType}/weeks/${week}/qbr/0`),
  };
}
