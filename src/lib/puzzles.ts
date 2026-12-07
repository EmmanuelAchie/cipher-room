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
  {
    id: 'cipher-wheel',
    title: 'The Cipher Wheel',
    story:
      'Behind the safe is a brass wheel and a strip of scrambled letters. The word was disguised before it was written down. One of you knows how, and the other holds the scrambled word. Something you saw in the study will matter.',
    requires: 'candle-dial',
    hints: [
      'One of you has the scrambled word, and the other knows how it was scrambled.',
      'The shift number comes from the Candle Dial clue. Count the candles, then move each letter backward by that many.',
      'Shifting back by 3, H becomes E. The word is what glows after a fire.',
    ],
    clues: {
      A: {
        heading: "The wheel's inscription",
        body: 'Every letter was pushed forward in the alphabet by the number of candles in the study.\nPush each letter back by that many to reveal the word.',
      },
      B: {
        heading: 'The scrambled strip',
        body: 'HPEHU',
      },
    },
  },
  {
    id: 'keys-logic',
    title: 'The Three Keys',
    story:
      'Three guests, Ada, Bram, and Cleo, each took one key from the hall: red, blue, or green. Work out who took which. The lock wants the name of whoever holds the red key.',
    requires: 'cipher-wheel',
    hints: [
      'Each guest holds exactly one key. Combine both of your lists of who does NOT hold what.',
      'Cleo is ruled out of two colors between you. Start there.',
      'Cleo holds green, which leaves red and blue for Ada and Bram.',
    ],
    clues: {
      A: {
        heading: 'What the butler saw',
        body: 'Cleo does not hold the blue key.\nAda does not hold the red key.',
      },
      B: {
        heading: 'What the maid saw',
        body: 'Cleo does not hold the red key.\nBram does not hold the green key.',
      },
    },
  },
  {
    id: 'mirror-grid',
    title: 'The Mirror Grid',
    story:
      'A wall of lettered tiles faces a tall mirror. One of you can see the tiles. The other knows which squares matter and how the mirror twists the message.',
    requires: 'keys-logic',
    hints: [
      'Squares are named column letter first, then row number, like A4.',
      'Write down the letters in the order given, then reverse the whole string.',
      'The squares give M, S, I, R, P. Read them backwards. Think of what splits light.',
    ],
    clues: {
      A: {
        heading: 'The tile wall',
        body: '  A B C D\n1 K T O S\n2 P L A N\n3 R E I D\n4 M C U H',
      },
      B: {
        heading: "The mirror's instructions",
        body: 'Collect the letters on these squares, in this order:\nA4, D1, C3, A3, A2\nThen read what you collected backwards, as a mirror would.',
      },
    },
  },
  {
    id: 'master-lock',
    title: 'The Master Lock',
    story:
      'The final door has one four-letter lock. It takes a single letter from each of four earlier answers. Each of you knows two of the four rules, so keep track of what you found.',
    requires: 'mirror-grid',
    hints: [
      'You need four letters in total, two rules per player. Each rule points at an earlier puzzle by name.',
      'Look back at the answers you typed in earlier. Count letters carefully.',
      'The four letters spell something a lighthouse sends out.',
    ],
    clues: {
      A: {
        heading: 'Your two letters',
        body: 'Letter 1: the first letter of the answer to The Three Keys.\nLetter 2: the first letter of the answer to The Cipher Wheel.',
      },
      B: {
        heading: 'Your two letters',
        body: 'Letter 3: the second letter of the answer to The Raven Lock.\nLetter 4: the last letter of the answer to The Mirror Grid.',
      },
    },
  },
];