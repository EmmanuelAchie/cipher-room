'use client';

import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Hint } from '@/types/game';

export function useHints(roomId?: string) {
  const [hints, setHints] = useState<Hint[]>([]);

  useEffect(() => {
    if (!roomId) return;

    supabase
      .from('hints')
      .select('*')
      .eq('room_id', roomId)
      .order('requested_at', { ascending: true })
      .then(({ data }) => setHints((data ?? []) as Hint[]));

    const channel = supabase
      .channel(`hints-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hints',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') return;
          const row = payload.new as Hint;
          setHints((prev) =>
            prev.some((h) => h.id === row.id)
              ? prev.map((h) => (h.id === row.id ? row : h))
              : [...prev, row]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  return hints;
}