'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function createRoom() {
    setLoading(true);
    setError('');

    const { data, error: rpcError } = await supabase.rpc('create_room');
    if (rpcError || !data) {
      setError(rpcError?.message ?? 'Could not create a room.');
      setLoading(false);
      return;
    }

    const { code, host_key } = data as { code: string; host_key: string };
    localStorage.setItem(`host-${code}`, host_key);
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
    if (!code) {
      setError('Enter a room code.');
      setLoading(false);
      return;
    }

    const { data: playerId, error: joinError } = await supabase.rpc(
      'join_room',
      { room_code: code, player_name: name.trim() }
    );

    if (joinError || !playerId) {
      setError(joinError?.message ?? 'Could not join the room.');
      setLoading(false);
      return;
    }

    sessionStorage.setItem(`player-${code}`, playerId as string);
    router.push(`/room/${code}`);
  }

  return (
    <main className="shell stack" style={{ paddingTop: '2rem' }}>
      <div>
        <h1 className="hero-title">🔐 Cipher Room</h1>
        <p className="hero-sub" style={{ marginTop: '0.5rem' }}>
          Everyone holds half the clues. Solve it together before time runs out.
        </p>
      </div>

      <section className="card stack">
        <h2 className="card-title" style={{ marginBottom: 0 }}>
          Host a game
        </h2>
        <p className="muted">
          Create a room, share the code, and run the game from your screen.
        </p>
        <button
          onClick={createRoom}
          disabled={loading}
          className="btn btn-yellow btn-block"
        >
          Create room
        </button>
      </section>

      <section className="card stack">
        <h2 className="card-title" style={{ marginBottom: 0 }}>
          Join a game
        </h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          autoComplete="off"
          className="input"
        />
        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="CODE"
          maxLength={4}
          autoCapitalize="characters"
          autoComplete="off"
          className="input code-input"
        />
        <button
          onClick={joinRoom}
          disabled={loading}
          className="btn btn-blue btn-block"
        >
          Join room
        </button>
      </section>

      {error && <p className="error">{error}</p>}

      <Link href="/leaderboard" className="btn btn-light btn-block">
        🏆 View leaderboard
      </Link>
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

