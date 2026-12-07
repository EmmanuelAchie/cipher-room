'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatDuration } from '@/lib/format';
import Brand from '@/components/Brand';

type Row = {
  code: string;
  team: string | null;
  elapsed_seconds: number;
  hints_used: number;
  adjusted_seconds: number;
};

const MEDALS = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    function load() {
      supabase
        .from('leaderboard')
        .select('*')
        .order('adjusted_seconds', { ascending: true })
        .limit(20)
        .then(({ data, error }) => {
          if (error) setError(error.message);
          else setRows((data ?? []) as Row[]);
        });
    }

    load();

    // Refresh whenever any room changes (for example, a team finishing)
    const channel = supabase
      .channel('leaderboard-refresh')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms' },
        () => load()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main className="shell shell-wide stack">
      <Brand />

      <div>
        <h1 className="hero-title" style={{ fontSize: '2.5rem' }}>
          🏆 Leaderboard
        </h1>
        <p className="hero-sub" style={{ marginTop: '0.4rem' }}>
          Final time = time taken + 1 minute per hint. Lower is better.
        </p>
      </div>

      {error && <p className="error">{error}</p>}
      {!rows && !error && <p className="muted">Loading...</p>}
      {rows && rows.length === 0 && (
        <div className="card">
          <p className="card-title">No escapes yet</p>
          <p className="muted">Be the first team to make it out!</p>
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th>Time</th>
                <th>Hints</th>
                <th>Final</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.code + i}>
                  <td>{MEDALS[i] ?? i + 1}</td>
                  <td>{r.team ?? r.code}</td>
                  <td>{formatDuration(r.elapsed_seconds)}</td>
                  <td>{r.hints_used}</td>
                  <td>
                    <span className="pill pill-yellow">
                      {formatDuration(r.adjusted_seconds)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}