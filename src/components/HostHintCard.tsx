'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Hint } from '@/types/game';
import type { Puzzle } from '@/lib/puzzles';

type Props = {
  hint: Hint;
  puzzle: Puzzle | undefined;
  sentCount: number; // hints already sent for this puzzle
  hostKey: string;
};

export default function HostHintCard({
  hint,
  puzzle,
  sentCount,
  hostKey,
}: Props) {
  const suggestions = puzzle?.hints ?? [];
  const [text, setText] = useState(
    suggestions[Math.min(sentCount, suggestions.length - 1)] ?? ''
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!text.trim()) return;
    setSending(true);
    setError('');
    const { error: rpcError } = await supabase.rpc('send_hint', {
      p_hint_id: hint.id,
      hint_message: text.trim(),
      p_host_key: hostKey,
    });
    if (rpcError) setError(rpcError.message);
    setSending(false);
  }

  return (
    <div className="alert alert-hint">
      <p className="card-title">
        💡 Hint requested: {puzzle?.title ?? hint.puzzle_id}
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {suggestions.map((_, i) => (
          <button
            key={i}
            onClick={() => setText(suggestions[i])}
            className="btn btn-light btn-small"
          >
            Suggestion {i + 1}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="input"
        style={{ marginTop: '0.75rem' }}
      />
      <button
        onClick={send}
        disabled={sending || !text.trim()}
        className="btn btn-yellow btn-block"
        style={{ marginTop: '0.75rem' }}
      >
        Send hint (+1 min penalty)
      </button>
      {error && (
        <p className="error" style={{ marginTop: '0.5rem' }}>
          {error}
        </p>
      )}
    </div>
  );
}