'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Props = {
  startedAt: string;
  durationSeconds: number;
  onExpire?: () => void;
};

export default function Timer({ startedAt, durationSeconds, onExpire }: Props) {
  const [offset, setOffset] = useState(0); // server time minus local time
  const [now, setNow] = useState(Date.now());
  const expireRef = useRef(onExpire);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  useEffect(() => {
    const before = Date.now();
    supabase.rpc('server_now').then(({ data }) => {
      if (!data) return;
      const after = Date.now();
      setOffset(new Date(data).getTime() - (before + after) / 2);
    });
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const endMs = new Date(startedAt).getTime() + durationSeconds * 1000;
  const remaining = Math.max(0, Math.ceil((endMs - (now + offset)) / 1000));
  const expired = remaining === 0;

  useEffect(() => {
    if (!expired) return;
    const call = () => expireRef.current?.();
    call();
    const id = setInterval(call, 2000);
    return () => clearInterval(id);
  }, [expired]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div
      className={`text-6xl font-mono font-bold ${
        remaining <= 60 ? 'text-red-600' : ''
      }`}
    >
      {mm}:{ss}
    </div>
  );
}