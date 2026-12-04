'use client';

import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export function usePuzzleProgress(roomId?: string) {
  const [solved, setSolved] = useState<string[]>([]);

  useEffect(() => {
    if (!roomId) return;

    supabase
      .from('puzzle_progress')
      .select('puzzle_id')
      .eq('room_id', roomId)
      .eq('solved', true)
      .then(({ data }) => setSolved((data ?? []).map((r) => r.puzzle_id)));

    const channel = supabase
      .channel(`progress-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'puzzle_progress',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new as { puzzle_id: string; solved: boolean };
          if (row.solved) {
            setSolved((prev) =>
              prev.includes(row.puzzle_id) ? prev : [...prev, row.puzzle_id]
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  return solved;
}