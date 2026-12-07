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
import Brand from '@/components/Brand';
import Timer from '@/components/Timer';
import HostHintCard from '@/components/HostHintCard';

type Player = { id: string; name: string };

const STATUS_LABEL: Record<string, string> = {
  lobby: 'Lobby',
  playing: 'In progress',
  won: 'Escaped',
  lost: 'Time up',
};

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
    <main className="shell stack">
      <div className="topbar">
        <Brand />
        {room && (
          <span className="pill pill-yellow">
            {STATUS_LABEL[room.status] ?? room.status}
          </span>
        )}
      </div>

      <div className="card stack">
        <p className="label">Room code</p>
        <div className="code-tiles">
          {code.split('').map((ch, i) => (
            <div key={i} className={`code-tile tile-${i % 4}`}>
              {ch}
            </div>
          ))}
        </div>
        <p className="muted">
          Players open the site, tap &quot;Join a game&quot;, and enter this
          code.
        </p>
      </div>

      {!room && <p className="muted">Loading room...</p>}

      {room && hostKey === null && (
        <div className="alert alert-info">
          <strong>View only.</strong> This device didn&apos;t create this room,
          so host controls are turned off.
        </div>
      )}

      {room?.status === 'lobby' && isHost && (
        <div className="stack">
          <button
            onClick={startGame}
            disabled={players.length < 2}
            className="btn btn-green btn-block"
          >
            ▶ Start game
          </button>
          {players.length < 2 && (
            <p className="muted">Waiting for at least 2 players to join.</p>
          )}
        </div>
      )}

      {actionError && <p className="error">{actionError}</p>}

      {room?.status === 'playing' && room.started_at && (
        <div className="card">
          <p className="label">Time remaining</p>
          <Timer
            startedAt={room.started_at}
            durationSeconds={room.duration_seconds}
            onExpire={expire}
          />
          <p className="muted" style={{ marginTop: '0.5rem' }}>
            Hints used: {room.hints_used}
          </p>
        </div>
      )}

      {room?.status === 'playing' && isHost && pendingHints.length > 0 && (
        <div className="stack">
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
        <div className="alert alert-win">
          <h1 className="alert-title">Team escaped! 🎉</h1>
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

      {room?.status === 'lost' && (
        <div className="alert alert-lose">
          <h1 className="alert-title">Time ran out ⏰</h1>
          <p style={{ marginTop: '0.5rem' }}>
            The team solved {solved.length} of {PUZZLES.length} puzzles.
          </p>
        </div>
      )}

      {showProgress && (
        <div className="card">
          <h2 className="card-title">Puzzle progress</h2>
          <div className="list">
            {PUZZLES.map((p, i) => {
              const isSolved = solved.includes(p.id);
              const isLocked = !!p.requires && !solved.includes(p.requires);
              return (
                <div key={p.id} className="row">
                  <span>
                    {i + 1}. {p.title}
                  </span>
                  <span
                    className={`pill ${
                      isSolved
                        ? 'pill-green'
                        : isLocked
                        ? 'pill-gray'
                        : 'pill-yellow'
                    }`}
                  >
                    {isSolved ? '✓ Solved' : isLocked ? 'Locked' : 'In progress'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Players ({players.length})</h2>
        {players.length === 0 && (
          <p className="muted">No one has joined yet.</p>
        )}
        <div className="list">
          {players.map((p) => (
            <div key={p.id} className="row">
              {p.name}
            </div>
          ))}
        </div>
      </div>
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
      <HostPage />
    </Suspense>
  );
}