'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { formatDuration } from '@/lib/format';

type Row = {
  code: string;
  team: string | null;
  elapsed_seconds: number;
  hints_used: number;
  adjusted_seconds: number;
};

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
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-1 text-4xl font-bold">Leaderboard</h1>
      <p className="mb-6 text-gray-500">
        Final time = time taken + 1 minute per hint. Lower is better.
      </p>

      {error && <p className="text-red-600">{error}</p>}
      {!rows && !error && <p className="text-gray-500">Loading...</p>}
      {rows && rows.length === 0 && (
        <p className="text-gray-500">No escapes yet. Be the first!</p>
      )}

      {rows && rows.length > 0 && (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-sm text-gray-500">
              <th className="py-2">#</th>
              <th>Team</th>
              <th>Time</th>
              <th>Hints</th>
              <th>Final</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.code + i} className="border-b">
                <td className="py-2">{i + 1}</td>
                <td>{r.team ?? r.code}</td>
                <td>{formatDuration(r.elapsed_seconds)}</td>
                <td>{r.hints_used}</td>
                <td className="font-semibold">
                  {formatDuration(r.adjusted_seconds)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Link href="/" className="mt-6 inline-block underline">
        Back to home
      </Link>
    </main>
  );
}