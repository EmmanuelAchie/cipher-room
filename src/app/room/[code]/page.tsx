'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useRoom } from '@/lib/useRoom';
import { usePuzzleProgress } from '@/lib/usePuzzleProgress';
import { useHints } from '@/lib/useHints';
import { PUZZLES, type Role } from '@/lib/puzzles';
import { formatDuration, secondsBetween } from '@/lib/format';
import { adjustedSeconds, HINT_PENALTY_SECONDS } from '@/lib/scoring';
import Brand from '@/components/Brand';
import Timer from '@/components/Timer';
import PuzzleCard from '@/components/PuzzleCard';

function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const room = useRoom(code);
  const solved = usePuzzleProgress(room?.id);
  const hints = useHints(room?.id);
  const [role, setRole] = useState<Role | null>(null);

  const showPuzzles = room?.status === 'playing' || room?.status === 'won';

  useEffect(() => {
    if (!showPuzzles) return;
    const playerId = sessionStorage.getItem(`player-${code}`);
    if (!playerId) return;
    supabase
      .from('players')
      .select('clue_role')
      .eq('id', playerId)
      .maybeSingle()
      .then(({ data }) => setRole((data?.clue_role as Role) ?? null));
  }, [showPuzzles, code]);

  function expire() {
    supabase.rpc('end_if_expired', { room_code: code });
  }

  // The puzzle the team is currently working on
  const current = PUZZLES.find(
    (p) =>
      !solved.includes(p.id) && (!p.requires || solved.includes(p.requires))
  );
  const pending = hints.some(
    (h) => h.status === 'requested' && h.puzzle_id === current?.id
  );
  const sentHints = hints.filter((h) => h.status === 'sent');

  async function requestHint() {
    if (!current) return;
    await supabase.rpc('request_hint', {
      room_code: code,
      p_puzzle_id: current.id,
    });
  }

  if (!room) {
    return (
      <main className="shell stack">
        <Brand />
        <p className="muted">Loading...</p>
      </main>
    );
  }

  const elapsed = secondsBetween(room.started_at, room.finished_at);

  return (
    <main className="shell stack">
      <div className="topbar">
        <Brand />
        <span className="pill">Room {code}</span>
      </div>

      {showPuzzles && role && (
        <div>
          <span className={`pill ${role === 'A' ? 'role-a' : 'role-b'}`}>
            You are Player {role}
          </span>
        </div>
      )}

      {room.status === 'lobby' && (
        <div className="card">
          <p className="card-title">You&apos;re in! 🎉</p>
          <p className="muted">Waiting for the host to start the game...</p>
        </div>
      )}

      {room.status === 'won' && (
        <div className="alert alert-win">
          <h1 className="alert-title">You escaped! 🎉</h1>
          <p style={{ marginTop: '0.5rem' }}>Time: {formatDuration(elapsed)}</p>
          <p>
            Hints used: {room.hints_used} (+
            {formatDuration(room.hints_used * HINT_PENALTY_SECONDS)})
          </p>
          <p className="final">
            Final time:{' '}
            {formatDuration(adjustedSeconds(elapsed, room.hints_used))}
          </p>
          <Link href="/leaderboard" className="btn btn-light">
            🏆 View leaderboard
          </Link>
        </div>
      )}

      {room.status === 'lost' && (
        <div className="alert alert-lose">
          <h1 className="alert-title">Time&apos;s up! ⏰</h1>
          <p style={{ marginTop: '0.5rem' }}>
            You solved {solved.length} of {PUZZLES.length} puzzles.
          </p>
        </div>
      )}

      {room.status === 'playing' && room.started_at && (
        <div className="card stack">
          <div>
            <p className="label">Time remaining</p>
            <Timer
              startedAt={room.started_at}
              durationSeconds={room.duration_seconds}
              onExpire={expire}
            />
          </div>

          {sentHints.map((h) => {
            const title =
              PUZZLES.find((p) => p.id === h.puzzle_id)?.title ?? h.puzzle_id;
            return (
              <div key={h.id} className="alert alert-hint">
                <p className="label">💡 Hint from the host · {title}</p>
                <p className="hint-text">{h.message}</p>
              </div>
            );
          })}

          {current && (
            <button
              onClick={requestHint}
              disabled={pending}
              className="btn btn-light btn-block"
            >
              {pending
                ? 'Hint requested. Waiting for the host...'
                : '💡 Request a hint (+1 min penalty)'}
            </button>
          )}
        </div>
      )}

      {showPuzzles && (
        <div className="stack">
          {!role && <p className="muted">Loading your clues...</p>}
          {role &&
            PUZZLES.map((p, i) => (
              <PuzzleCard
                key={p.id}
                puzzle={p}
                role={role}
                index={i}
                solved={solved.includes(p.id)}
                locked={!!p.requires && !solved.includes(p.requires)}
                roomCode={code}
              />
            ))}
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="shell">
          <p className="muted">Loading...</p>
        </main>
      }
    >
      <RoomPage />
    </Suspense>
  );
}