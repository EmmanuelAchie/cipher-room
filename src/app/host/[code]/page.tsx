'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useRoom } from '@/lib/useRoom';
import { usePuzzleProgress } from '@/lib/usePuzzleProgress';
import { useHints } from '@/lib/useHints';
import { PUZZLES } from '@/lib/puzzles';
import { formatDuration, secondsBetween } from '@/lib/format';
import { adjustedSeconds, HINT_PENALTY_SECONDS } from '@/lib/scoring';
import Timer from '@/components/Timer';
import HostHintCard from '@/components/HostHintCard';

type Player = { id: string; name: string };

function HostPage() {
  const { code } = useParams<{ code: string }>();
  const room = useRoom(code);
  const [players, setPlayers] = useState<Player[]>([]);
  const roomId = room?.id;
  const solved = usePuzzleProgress(roomId);
  const hints = useHints(roomId);

  // undefined = not checked yet, null = this device has no key
  const [hostKey, setHostKey] = useState<string | null | undefined>(undefined);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setHostKey(localStorage.getItem(`host-${code}`));
  }, [code]);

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
    if (!hostKey) return;
    setActionError('');
    const { error } = await supabase.rpc('start_game', {
      room_code: code,
      p_host_key: hostKey,
    });
    if (error) setActionError(error.message);
  }

  function expire() {
    supabase.rpc('end_if_expired', { room_code: code });
  }

  const isHost = !!hostKey;
  const showProgress =
    room?.status === 'playing' ||
    room?.status === 'won' ||
    room?.status === 'lost';

  const pendingHints = hints.filter((h) => h.status === 'requested');
  const elapsed = room ? secondsBetween(room.started_at, room.finished_at) : 0;

  return (
    <main className="mx-auto max-w-md p-6">
      <p className="text-sm text-gray-500">Room code</p>
      <h1 className="mb-6 text-6xl font-bold tracking-widest">{code}</h1>

      {!room && <p className="text-gray-500">Loading room...</p>}

      {room && hostKey === null && (
        <p className="mb-6 rounded border border-gray-400 bg-gray-50 p-3 text-sm">
          View only. This device didn't create this room, so host controls are
          turned off.
        </p>
      )}

      {room?.status === 'lobby' && isHost && (
        <button
          onClick={startGame}
          disabled={players.length < 2}
          className="mb-6 w-full rounded bg-black px-4 py-3 text-white disabled:opacity-40"
        >
          Start game
        </button>
      )}

      {actionError && <p className="mb-4 text-red-600">{actionError}</p>}

      {room?.status === 'playing' && room.started_at && (
        <div className="mb-6">
          <p className="text-sm text-gray-500">Time remaining</p>
          <Timer
            startedAt={room.started_at}
            durationSeconds={room.duration_seconds}
            onExpire={expire}
          />
          <p className="mt-2 text-sm text-gray-500">
            Hints used: {room.hints_used}
          </p>
        </div>
      )}

      {room?.status === 'playing' && isHost && pendingHints.length > 0 && (
        <div className="mb-6 flex flex-col gap-3">
          {pendingHints.map((h) => (
            <HostHintCard
              key={h.id}
              hint={h}
              hostKey={hostKey!}
              puzzle={PUZZLES.find((p) => p.id === h.puzzle_id)}
              sentCount={
                hints.filter(
                  (x) => x.status === 'sent' && x.puzzle_id === h.puzzle_id
                ).length
              }
            />
          ))}
        </div>
      )}

      {room?.status === 'won' && (
        <div className="mb-6 rounded border border-green-600 bg-green-50 p-4">
          <p className="text-2xl font-bold text-green-800">Team escaped!</p>
          <p className="mt-1">Time: {formatDuration(elapsed)}</p>
          <p>
            Hints used: {room.hints_used} (+
            {formatDuration(room.hints_used * HINT_PENALTY_SECONDS)})
          </p>
          <p className="mt-1 text-xl font-semibold">
            Final time:{' '}
            {formatDuration(adjustedSeconds(elapsed, room.hints_used))}
          </p>
          <Link href="/leaderboard" className="mt-3 inline-block underline">
            View leaderboard
          </Link>
        </div>
      )}

      {room?.status === 'lost' && (
        <div className="mb-6 rounded border border-red-600 bg-red-50 p-4">
          <p className="text-2xl font-bold text-red-800">Time ran out</p>
          <p className="mt-1">
            The team solved {solved.length} of {PUZZLES.length} puzzles.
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

export default function Page() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <HostPage />
    </Suspense>
  );
}