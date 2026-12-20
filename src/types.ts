/** Types are modelled on observed responses (see API_FINDINGS.md). Unlisted fields are allowed. */

export type SeasonType = 1 | 2 | 3;
/** 1 = preseason, 2 = regular season, 3 = postseason (wk 1-3 rounds, 4 = Pro Bowl, 5 = Super Bowl). */

export interface Link {
  href: string;
  rel?: string[];
  text?: string;
  [k: string]: unknown;
}

export interface Logo {
  href: string;
  width?: number;
  height?: number;
  rel?: string[];
}

export interface TeamRef {
  id: string;
  uid?: string;
  slug?: string;
  abbreviation: string;
  displayName: string;
  shortDisplayName?: string;
  name?: string;
  location?: string;
  color?: string;
  alternateColor?: string;
  isActive?: boolean;
  logos?: Logo[];
  logo?: string;
  links?: Link[];
  [k: string]: unknown;
}

export interface StatusType {
  id: string;
  name: string; // STATUS_SCHEDULED | STATUS_IN_PROGRESS | STATUS_FINAL ...
  state: 'pre' | 'in' | 'post';
  completed: boolean;
  description: string;
  detail: string;
  shortDetail: string;
}

export interface EventStatus {
  clock: number;
  displayClock: string;
  period: number;
  type: StatusType;
}

export interface Competitor {
  id: string;
  homeAway: 'home' | 'away';
  winner?: boolean;
  score?: string;
  team: TeamRef;
  records?: { name: string; abbreviation?: string; type: string; summary: string }[];
  linescores?: { value: number }[];
  [k: string]: unknown;
}

export interface Competition {
  id: string;
  date: string;
  neutralSite?: boolean;
  venue?: { id?: string; fullName: string; address?: { city?: string; state?: string }; indoor?: boolean };
  competitors: Competitor[];
  status: EventStatus;
  odds?: { details?: string; overUnder?: number; [k: string]: unknown }[];
  broadcasts?: unknown[];
  [k: string]: unknown;
}

export interface ScoreboardEvent {
  id: string;
  uid: string;
  date: string;
  name: string;
  shortName: string;
  season: { year: number; type: number; slug?: string };
  week: { number: number };
  competitions: Competition[];
  status: EventStatus;
  links: Link[];
  weather?: Record<string, unknown>;
  [k: string]: unknown;
}

export interface Scoreboard {
  leagues: { id: string; name: string; abbreviation: string; calendar: unknown[]; [k: string]: unknown }[];
  season: { type: number; year: number };
  week: { number: number; teamsOnBye?: TeamRef[] };
  events: ScoreboardEvent[];
  [k: string]: unknown;
}

export interface Article {
  id: number;
  headline: string;
  description?: string;
  published: string;
  lastModified?: string;
  type?: string;
  images?: { url: string; caption?: string; [k: string]: unknown }[];
  links?: Record<string, unknown>;
  [k: string]: unknown;
}

export interface News {
  header: string;
  link: Link;
  articles: Article[];
}

export interface TeamsResponse {
  sports: { leagues: { teams: { team: TeamRef }[]; [k: string]: unknown }[] }[];
}

export interface TeamResponse {
  team: TeamRef & {
    record?: { items: { description?: string; type: string; summary: string; stats: { name: string; value: number }[] }[] };
    nextEvent?: unknown[];
    standingSummary?: string;
  };
}

export interface Athlete {
  id: string;
  uid?: string;
  guid?: string;
  fullName: string;
  displayName: string;
  shortName?: string;
  firstName?: string;
  lastName?: string;
  jersey?: string;
  age?: number;
  displayHeight?: string;
  displayWeight?: string;
  dateOfBirth?: string;
  debutYear?: number;
  headshot?: { href: string; alt?: string };
  position?: { id?: string; name: string; abbreviation: string; displayName?: string };
  team?: TeamRef;
  status?: { id: string; name: string; type: string; abbreviation: string };
  injuries?: { status: string; date?: string; [k: string]: unknown }[];
  [k: string]: unknown;
}

export interface RosterResponse {
  timestamp: string;
  status: string;
  season: { year: number; displayName: string; type: number; name: string };
  athletes: {
    /** offense | defense | specialTeam | injuredReserveOrOut | suspended | practiceSquad */
    position: string;
    items: Athlete[];
  }[];
  coach: { id: string; firstName: string; lastName: string; experience?: number }[];
  team: TeamRef;
}

export interface StatEntry {
  name: string;
  displayName: string;
  shortDisplayName?: string;
  description?: string;
  abbreviation: string;
  value: number;
  displayValue: string;
  rank?: number;
  rankDisplayValue?: string;
  [k: string]: unknown;
}

export interface StatCategory {
  name: string;
  displayName?: string;
  stats: StatEntry[];
}

export interface TeamStatisticsResponse {
  status: string;
  season: { year: number; type: number; name: string; displayName: string };
  requestedSeason: { year: number; type: number; name: string; displayName: string };
  team: TeamRef;
  results: { stats: { id: string; name: string; abbreviation: string; categories: StatCategory[] }; opponent: unknown };
}

export interface TeamScheduleResponse {
  timestamp: string;
  status: string;
  season: { year: number; type: number };
  requestedSeason: { year: number; type: number };
  team: TeamRef;
  byeWeek?: number;
  events: {
    id: string;
    date: string;
    name: string;
    shortName: string;
    week: { number: number };
    seasonType: { id: string; name: string };
    competitions: Competition[];
    [k: string]: unknown;
  }[];
}

export interface DepthChartResponse {
  depthchart: {
    id: string;
    name: string; // e.g. "Base 4-3 D", "Special Teams", "3WR 1TE"
    positions: Record<string, { position?: unknown; athletes: Athlete[] }>;
  }[];
}

export interface InjuriesResponse {
  timestamp: string;
  status: string;
  injuries: {
    id: string;
    displayName: string;
    injuries: {
      id: string;
      status: string;
      date: string;
      shortComment?: string;
      longComment?: string;
      type?: unknown;
      athlete: Athlete;
    }[];
  }[];
}

export interface TransactionsResponse {
  count: number;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  transactions: Record<string, unknown>[];
}

export interface GroupsResponse {
  status: string;
  groups: { name: string; abbreviation: string; children?: { name: string; abbreviation: string; teams: Record<string, unknown>[] }[] }[];
}

export interface StandingStat {
  name: string;
  displayName: string;
  abbreviation: string;
  type: string;
  value?: number;
  displayValue: string;
  [k: string]: unknown;
}

export interface StandingsGroup {
  id: string;
  name: string;
  abbreviation: string;
  isConference?: boolean;
  standings?: {
    id: string;
    name: string;
    seasonDisplayName: string;
    entries: { team: TeamRef; stats: StandingStat[] }[];
  };
  children?: StandingsGroup[];
}

export interface StandingsResponse {
  id: string;
  name: string;
  children: StandingsGroup[];
  [k: string]: unknown;
}

export interface WinProbability {
  homeWinPercentage: number;
  tiePercentage: number;
  playId: string;
}

export interface GameSummary {
  boxscore: { teams: { team: TeamRef; statistics: { name: string; label: string; displayValue: string }[] }[]; players: unknown[] };
  gameInfo: { venue?: unknown; attendance?: number; officials?: unknown[] };
  drives: { previous: unknown[]; current?: unknown };
  leaders: unknown[];
  injuries: unknown[];
  scoringPlays: unknown[];
  winprobability: WinProbability[];
  header: { id: string; competitions: Competition[]; [k: string]: unknown };
  pickcenter: unknown[];
  odds: unknown[];
  againstTheSpread: unknown[];
  news: unknown;
  standings: unknown;
  [k: string]: unknown;
}

export interface AthleteResponse {
  athlete: Athlete & { statsSummary?: unknown; displayDraft?: string; displayExperience?: string };
  [k: string]: unknown;
}

export interface AthleteStatsResponse {
  filters: unknown[];
  teams: Record<string, unknown>;
  categories: {
    name: string;
    displayName: string;
    labels: string[];
    names: string[];
    statistics: { season: { year: number; displayName: string }; teamId?: string; stats: string[] }[];
    totals: string[];
  }[];
  glossary: unknown[];
}

export interface AthleteGameLogResponse {
  labels: string[];
  names: string[];
  displayNames: string[];
  events: Record<string, { week: number; atVs: string; gameDate: string; score: string; gameResult: 'W' | 'L' | 'T'; opponent: TeamRef; [k: string]: unknown }>;
  seasonTypes: { displayName: string; categories: { events: { eventId: string; stats: string[] }[] }[] }[];
  [k: string]: unknown;
}

export interface AthleteSplitsResponse {
  names: string[];
  labels: string[];
  splitCategories: { name: string; displayName: string; splits: { displayName: string; stats: string[] }[] }[];
  [k: string]: unknown;
}

export interface AthleteBioResponse {
  teamHistory: { id: string; displayName: string; logo: string; seasons: string }[];
}

export interface AthleteOverviewResponse {
  statistics: unknown;
  news: Article[];
  nextGame?: unknown;
  gameLog?: unknown;
  rotowire?: { headline: string; story: string; published: string };
}

export interface ByAthleteResponse {
  pagination: { count: number; limit: number; page: number; pages: number; first?: string; next?: string; last?: string };
  athletes: { athlete: Athlete; categories: { name: string; values: number[]; totals: string[] }[] }[];
  categories: unknown[];
  glossary: unknown[];
  [k: string]: unknown;
}

export interface SearchResponse {
  count: number;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  items: { id: string; displayName: string; type: string; uid: string; [k: string]: unknown }[];
}

/** Core API hypermedia list. */
export interface Ref {
  $ref: string;
}
export interface CoreList<T = Ref> {
  count: number;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  items: T[];
}

export interface CorePlay {
  id: string;
  sequenceNumber: string;
  type: { id: string; text: string };
  text: string;
  shortText?: string;
  awayScore: number;
  homeScore: number;
  [k: string]: unknown;
}
