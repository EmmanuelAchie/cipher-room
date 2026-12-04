'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useRoom } from '@/lib/useRoom';
import { usePuzzleProgress } from '@/lib/usePuzzleProgress';
import { PUZZLES } from '@/lib/puzzles';
import { formatDuration, secondsBetween } from '@/lib/format';
import Timer from '@/components/Timer';

type Player = { id: string; name: string };

export default function HostPage() {
  const { code } = useParams<{ code: string }>();
  const room = useRoom(code);
  const [players, setPlayers] = useState<Player[]>([]);
  const roomId = room?.id;
  const solved = usePuzzleProgress(roomId);

  useEffect(() => {
    if (!roomId) return;

    supabase
      .from('players')
      .select('id, name')
      .eq('room_id', roomId)
      .then(({ data }) => setPlayers(data ?? []));

    const channel = supabase
      .channel(`players-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const p = payload.new as Player;
          setPlayers((prev) =>
            prev.some((x) => x.id === p.id) ? prev : [...prev, p]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  async function startGame() {
    await supabase.rpc('start_game', { room_code: code });
  }

  const showProgress = room?.status === 'playing' || room?.status === 'won';

  return (
    <main className="mx-auto max-w-md p-6">
      <p className="text-sm text-gray-500">Room code</p>
      <h1 className="mb-6 text-6xl font-bold tracking-widest">{code}</h1>

      {!room && <p className="text-gray-500">Loading room...</p>}

      {room?.status === 'lobby' && (
        <button
          onClick={startGame}
          disabled={players.length < 2}
          className="mb-6 w-full rounded bg-black px-4 py-3 text-white disabled:opacity-40"
        >
          Start game
        </button>
      )}

      {room?.status === 'playing' && room.started_at && (
        <div className="mb-6">
          <p className="text-sm text-gray-500">Time remaining</p>
          <Timer
            startedAt={room.started_at}
            durationSeconds={room.duration_seconds}
          />
        </div>
      )}

      {room?.status === 'won' && (
        <div className="mb-6 rounded border border-green-600 bg-green-50 p-4">
          <p className="text-2xl font-bold text-green-800">Team escaped!</p>
          <p className="mt-1">
            Time:{' '}
            {formatDuration(secondsBetween(room.started_at, room.finished_at))}
          </p>
        </div>
      )}

      {showProgress && (
        <div className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Puzzle progress</h2>
          <ul className="flex flex-col gap-2">
            {PUZZLES.map((p) => {
              const isSolved = solved.includes(p.id);
              const isLocked = !!p.requires && !solved.includes(p.requires);
              return (
                <li
                  key={p.id}
                  className="flex justify-between rounded border px-3 py-2"
                >
                  <span>{p.title}</span>
                  <span>
                    {isSolved ? 'Solved' : isLocked ? 'Locked' : 'In progress'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <h2 className="mb-2 text-lg font-semibold">
        Players ({players.length})
      </h2>
      <ul className="flex flex-col gap-2">
        {players.map((p) => (
          <li key={p.id} className="rounded border px-3 py-2">
            {p.name}
          </li>
        ))}
      </ul>
    </main>
  );
}