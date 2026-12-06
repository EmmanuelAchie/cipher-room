'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

// Letters only, no easily confused characters (no O/0, I/1)
function makeCode(length = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function createRoom() {
    setLoading(true);
    setError('');
    const code = makeCode();
    const { error } = await supabase.from('rooms').insert({ code });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push(`/host/${code}`);
  }

  async function joinRoom() {
    setLoading(true);
    setError('');
    const code = joinCode.trim().toUpperCase();

    if (!name.trim()) {
      setError('Enter your name first.');
      setLoading(false);
      return;
    }

    const { data: room } = await supabase
      .from('rooms')
      .select('id, status')
      .eq('code', code)
      .maybeSingle();

    if (!room) {
      setError('No room found with that code.');
      setLoading(false);
      return;
    }

    const { data: player, error: joinError } = await supabase
      .from('players')
      .insert({ room_id: room.id, name: name.trim() })
      .select('id')
      .single();

    if (joinError || !player) {
      setError(joinError?.message ?? 'Could not join the room.');
      setLoading(false);
      return;
    }

    sessionStorage.setItem(`player-${code}`, player.id);
    router.push(`/room/${code}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 p-6">
      <h1 className="text-4xl font-bold">Cipher Room</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Host a game</h2>
        <button
          onClick={createRoom}
          disabled={loading}
          className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
        >
          Create room
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Join a game</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="rounded border px-3 py-2"
        />
        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="Room code"
          maxLength={4}
          className="rounded border px-3 py-2 uppercase"
        />
        <button
          onClick={joinRoom}
          disabled={loading}
          className="rounded border border-black px-4 py-3 disabled:opacity-50"
        >
          Join room
        </button>
      </section>

      <Link href="/leaderboard" className="underline">
        View leaderboard
      </Link>

      {error && <p className="text-red-600">{error}</p>}
    </main>
  );
}









// import Image from "next/image";

// export default function Home() {
//   return (
//     <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//       <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//         <Image
//           className="dark:invert h-5 w-[100px]"
//           src="/next.svg"
//           alt="Next.js logo"
//           width={100}
//           height={20}
//           priority
//         />
//         <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
//           <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
//             To get started, edit the{" "}
//             <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[.08]">
//               page.tsx
//             </code>{" "}
//             file.
//           </h1>
//           <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
//             Looking for a starting point or more instructions? Head over to{" "}
//             <a
//               href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Templates
//             </a>{" "}
//             or the{" "}
//             <a
//               href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Learning
//             </a>{" "}
//             center.
//           </p>
//         </div>
//         <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
//           <a
//             className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] md:w-[158px]"
//             href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             <Image
//               className="dark:invert h-[14px] w-4"
//               src="/vercel.svg"
//               alt="Vercel logomark"
//               width={16}
//               height={14}
//             />
//             Deploy Now
//           </a>
//           <a
//             className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
//             href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             Documentation
//           </a>
//         </div>
//       </main>
//     </div>
//   );
// }

