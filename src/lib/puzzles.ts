export type Role = 'A' | 'B';

export type Puzzle = {
  id: string;
  title: string;
  story: string;
  requires?: string; // id of the puzzle that must be solved first
  hints: string[]; // suggestions for the host, gentlest first
  clues: Record<Role, { heading: string; body: string }>;
};

export const PUZZLES: Puzzle[] = [
  {
    id: 'raven-key',
    title: 'The Raven Lock',
    story:
      'A brass lock sits on the vault door. It wants a five-letter word. One of you can read the symbols, and the other holds the key.',
    hints: [
      'You each have half of the puzzle. Read your clues out loud to each other.',
      'Match each symbol on the lock plate to its letter on the decoder card, in order.',
      'Some symbols on the decoder card are decoys. The word is a dark, clever bird.',
    ],
    clues: {
      A: {
        heading: 'The lock plate',
        body: '▲  ●  ■  ◆  ★',
      },
      B: {
        heading: 'The decoder card',
        body: '★ = N\n✿ = M\n◆ = E\n☂ = T\n▲ = R\n■ = V\n● = A',
      },
    },
  },
  {
    id: 'candle-dial',
    title: 'The Candle Dial',
    story:
      'The door swings open onto a dusty study. A four-digit dial guards the inner safe. One of you has counted the room, and the other knows how the dial is read.',
    requires: 'raven-key',
    hints: [
      'One of you counted things in the room, and the other knows the order to read them in.',
      'Write down only the numbers, then put them in the order the scratched message gives.',
      'The first digit of the code is the number of windows.',
    ],
    clues: {
      A: {
        heading: 'Your count of the room',
        body: 'Candles: 3\nWindows: 7\nBooks: 1\nDoors: 4',
      },
      B: {
        heading: 'Scratched into the safe',
        body: 'Read the dial in the order of the ceiling stars:\nWindows, Candles, Doors, Books',
      },
    },
  },
];