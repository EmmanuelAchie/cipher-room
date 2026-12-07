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
  index: number;
};

export default function PuzzleCard({
  puzzle,
  role,
  solved,
  locked,
  roomCode,
  index,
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
      <section className="card puzzle-locked">
        <p className="label">Puzzle {index + 1}</p>
        <h2 className="puzzle-title">🔒 {puzzle.title}</h2>
        <p>Locked. Solve the previous puzzle first.</p>
      </section>
    );
  }

  return (
    <section className={`card puzzle accent-${index % 4}`}>
      <div className="row-between">
        <span className="puzzle-num">Puzzle {index + 1}</span>
        {solved && <span className="pill pill-green">✓ Solved</span>}
      </div>
      <h2 className="puzzle-title">{puzzle.title}</h2>
      <p className="muted" style={{ marginTop: '0.3rem' }}>
        {puzzle.story}
      </p>

      <div className="clue">
        <p className="label">{clue.heading}</p>
        <pre className="clue-body">{clue.body}</pre>
      </div>

      {!solved && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Your answer"
            autoCapitalize="characters"
            autoComplete="off"
            className="input"
            style={{ textTransform: 'uppercase' }}
          />
          <button onClick={submit} className="btn btn-yellow">
            Try
          </button>
        </div>
      )}
      {message && (
        <p className="error" style={{ marginTop: '0.6rem' }}>
          {message}
        </p>
      )}
    </section>
  );
}