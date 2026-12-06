export type Room = {
  id: string;
  code: string;
  status: 'lobby' | 'playing' | 'won' | 'lost';
  duration_seconds: number;
  started_at: string | null;
  finished_at: string | null;
  hints_used: number;
};

export type Hint = {
  id: string;
  room_id: string;
  puzzle_id: string;
  status: 'requested' | 'sent';
  message: string | null;
  requested_at: string;
  sent_at: string | null;
};