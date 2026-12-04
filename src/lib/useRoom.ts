'use client';

import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Room } from '@/types/game';

export function useRoom(code: string) {
  const [room, setRoom] = useState<Room | null>(null);

  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      const { data } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .maybeSingle();
      if (cancelled || !data) return;
      setRoom(data as Room);

      channel = supabase
        .channel(`room-${data.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'rooms',
            filter: `id=eq.${data.id}`,
          },
          (payload) => setRoom(payload.new as Room)
        )
        .subscribe();
    }

    load();
    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [code]);

  return room;
}