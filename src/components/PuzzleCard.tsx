'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Puzzle, Role } from '@/lib/puzzles';

type Props = {
  puzzle: Puzzle;
  role: Role;
  solved: boolean;
  locked: boolean;
  roomCode: string;
};

export default function PuzzleCard({
  puzzle,
  role,
  solved,
  locked,
  roomCode,
}: Props) {
  const [guess, setGuess] = useState('');
  const [message, setMessage] = useState('');
  const clue = puzzle.clues[role];

  async function submit() {
    if (!guess.trim()) return;
    const { data, error } = await supabase.rpc('submit_answer', {
      room_code: roomCode,
      p_puzzle_id: puzzle.id,
      guess,
    });
    if (error) setMessage(error.message);
    else if (data) setMessage('');
    else setMessage('Not quite. Talk it over with your team.');
    setGuess('');
  }

  if (locked) {
    return (
      <section className="rounded border border-dashed p-4 text-gray-400">
        <h2 className="text-xl font-bold">{puzzle.title}</h2>
        <p className="mt-1">Locked. Solve the previous puzzle first.</p>
      </section>
    );
  }

  return (
    <section className="rounded border p-4">
      <h2 className="text-xl font-bold">{puzzle.title}</h2>
      <p className="mt-1 text-gray-600">{puzzle.story}</p>

      <div className="mt-4 rounded bg-gray-100 p-3">
        <p className="text-sm font-semibold">{clue.heading}</p>
        <pre className="mt-1 text-xl whitespace-pre-wrap">{clue.body}</pre>
      </div>

      {solved ? (
        <p className="mt-4 font-semibold text-green-700">Solved!</p>
      ) : (
        <div className="mt-4 flex gap-2">
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Your answer"
            className="flex-1 rounded border px-3 py-2 uppercase"
          />
          <button
            onClick={submit}
            className="rounded bg-black px-4 py-2 text-white"
          >
            Try
          </button>
        </div>
      )}
      {message && <p className="mt-2 text-red-600">{message}</p>}
    </section>
  );
}