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

  if (!room) return <main className="p-8">Loading...</main>;

  const elapsed = secondsBetween(room.started_at, room.finished_at);

  return (
    <main className="mx-auto max-w-md p-6">
      <p className="text-sm text-gray-500">Room {code}</p>

      {room.status === 'lobby' && (
        <p className="mt-4 text-xl">
          You're in! Waiting for the host to start...
        </p>
      )}

      {room.status === 'won' && (
        <div className="mt-4 rounded border border-green-600 bg-green-50 p-4">
          <h1 className="text-3xl font-bold text-green-800">You escaped!</h1>
          <p className="mt-2">Time: {formatDuration(elapsed)}</p>
          <p>
            Hints used: {room.hints_used} (+
            {formatDuration(room.hints_used * HINT_PENALTY_SECONDS)})
          </p>
          <p className="mt-1 text-xl font-semibold">
            Final time: {formatDuration(adjustedSeconds(elapsed, room.hints_used))}
          </p>
          <Link href="/leaderboard" className="mt-3 inline-block underline">
            View leaderboard
          </Link>
        </div>
      )}

      {room.status === 'lost' && (
        <div className="mt-4 rounded border border-red-600 bg-red-50 p-4">
          <h1 className="text-3xl font-bold text-red-800">Time's up!</h1>
          <p className="mt-2 text-lg">
            You solved {solved.length} of {PUZZLES.length} puzzles.
          </p>
        </div>
      )}

      {room.status === 'playing' && room.started_at && (
        <div className="mt-4">
          <p className="text-sm text-gray-500">Time remaining</p>
          <Timer
            startedAt={room.started_at}
            durationSeconds={room.duration_seconds}
            onExpire={expire}
          />

          <div className="mt-4 flex flex-col gap-2">
            {sentHints.map((h) => {
              const title =
                PUZZLES.find((p) => p.id === h.puzzle_id)?.title ?? h.puzzle_id;
              return (
                <div
                  key={h.id}
                  className="rounded border border-amber-500 bg-amber-50 p-3"
                >
                  <p className="text-sm font-semibold">
                    Hint from the host ({title})
                  </p>
                  <p>{h.message}</p>
                </div>
              );
            })}

            {current && (
              <button
                onClick={requestHint}
                disabled={pending}
                className="rounded border border-black px-4 py-2 disabled:opacity-50"
              >
                {pending
                  ? 'Hint requested. Waiting for the host...'
                  : 'Request a hint (+1 min penalty)'}
              </button>
            )}
          </div>
        </div>
      )}

      {showPuzzles && (
        <div className="mt-6 flex flex-col gap-6">
          {!role && <p className="text-gray-500">Loading your clues...</p>}
          {role &&
            PUZZLES.map((p) => (
              <PuzzleCard
                key={p.id}
                puzzle={p}
                role={role}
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
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <RoomPage />
    </Suspense>
  );
}