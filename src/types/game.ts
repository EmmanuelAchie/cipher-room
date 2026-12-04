export type Room = {
  id: string;
  code: string;
  status: 'lobby' | 'playing' | 'won' | 'lost';
  duration_seconds: number;
  started_at: string | null;
  finished_at: string | null;
  hints_used: number;
};