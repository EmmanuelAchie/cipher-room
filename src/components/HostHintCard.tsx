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
    <div className="rounded border border-amber-500 bg-amber-50 p-3">
      <p className="font-semibold">
        Hint requested: {puzzle?.title ?? hint.puzzle_id}
      </p>

      <div className="mt-2 flex gap-2">
        {suggestions.map((_, i) => (
          <button
            key={i}
            onClick={() => setText(suggestions[i])}
            className="rounded border px-2 py-1 text-sm"
          >
            Suggestion {i + 1}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="mt-2 w-full rounded border px-3 py-2"
      />
      <button
        onClick={send}
        disabled={sending || !text.trim()}
        className="mt-2 w-full rounded bg-black px-4 py-2 text-white disabled:opacity-40"
      >
        Send hint (+1 min penalty)
      </button>
      {error && <p className="mt-2 text-red-600">{error}</p>}
    </div>
  );
}