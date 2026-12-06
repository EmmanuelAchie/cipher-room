// Keep in sync with the 60 in the leaderboard view in supabase/schema.sql
export const HINT_PENALTY_SECONDS = 60;

export function adjustedSeconds(elapsedSeconds: number, hintsUsed: number) {
  return elapsedSeconds + hintsUsed * HINT_PENALTY_SECONDS;
}