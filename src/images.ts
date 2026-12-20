import type { Athlete } from './types.js';

export type TeamKey = string | number;

/** ESPN uses `wsh` for Washington; `was` returns an empty object from the teams API. */
export function normalizeTeam(team: TeamKey): string {
  const t = String(team).trim().toLowerCase();
  if (!t) throw new Error('Team id or abbreviation required');
  return t === 'was' ? 'wsh' : t;
}

export function headshotUrl(playerId: string | number): string {
  return `https://a.espncdn.com/i/headshots/nfl/players/full/${playerId}.png`;
}

export function teamLogoUrl(abbreviation: string): string {
  return `https://a.espncdn.com/i/teamlogos/nfl/500/${normalizeTeam(abbreviation)}.png`;
}

/** Resized image via ESPN's combiner proxy. */
export function resizedImageUrl(path: string, width: number, height: number): string {
  return `https://a.espncdn.com/combiner/i?img=${path}&w=${width}&h=${height}`;
}

export const athleteHeadshot = (a: Pick<Athlete, 'id'>): string => headshotUrl(a.id);
