'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useRoom } from '@/lib/useRoom';
import { usePuzzleProgress } from '@/lib/usePuzzleProgress';
import { PUZZLES, type Role } from '@/lib/puzzles';
import { formatDuration, secondsBetween } from '@/lib/format';
import Timer from '@/components/Timer';
import PuzzleCard from '@/components/PuzzleCard';

export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const room = useRoom(code);
  const solved = usePuzzleProgress(room?.id);
  const [role, setRole] = useState<Role | null>(null);

  const inGame = room?.status === 'playing' || room?.status === 'won';

  useEffect(() => {
    if (!inGame) return;
    const playerId = sessionStorage.getItem(`player-${code}`);
    if (!playerId) return;
    supabase
      .from('players')
      .select('clue_role')
      .eq('id', playerId)
      .maybeSingle()
      .then(({ data }) => setRole((data?.clue_role as Role) ?? null));
  }, [inGame, code]);

  if (!room) return <main className="p-8">Loading...</main>;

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
          <p className="mt-2 text-lg">
            Time:{' '}
            {formatDuration(secondsBetween(room.started_at, room.finished_at))}
          </p>
        </div>
      )}

      {room.status === 'playing' && room.started_at && (
        <div className="mt-4">
          <p className="text-sm text-gray-500">Time remaining</p>
          <Timer
            startedAt={room.started_at}
            durationSeconds={room.duration_seconds}
          />
        </div>
      )}

      {inGame && (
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