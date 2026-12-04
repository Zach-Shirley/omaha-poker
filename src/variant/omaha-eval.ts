import type { Card } from '../engine/cards';
import { describeHand, evaluate, shortHandName, type HandValue } from '../engine/evaluator';
import { STANDARD_LADDER, type HandRanking } from '../engine/rules';

/**
 * Omaha: your hand is exactly two of your hole cards plus exactly three board cards.
 * Tries every such combination (6 hole pairs x up to 10 board triples) and keeps the best.
 * Needs at least three board cards; `best` holds the five cards used.
 */
export function evaluateOmaha(hole: readonly Card[], board: readonly Card[]): HandValue {
  if (hole.length < 2 || board.length < 3) throw new Error('Omaha needs 2+ hole cards and 3+ board cards');
  let best: HandValue | null = null;
  for (let a = 0; a < hole.length - 1; a++) {
    for (let b = a + 1; b < hole.length; b++) {
      for (let i = 0; i < board.length - 2; i++) {
        for (let j = i + 1; j < board.length - 1; j++) {
          for (let k = j + 1; k < board.length; k++) {
            const v = evaluate([hole[a], hole[b], board[i], board[j], board[k]]);
            if (!best || v.score > best.score) best = v;
          }
        }
      }
    }
  }
  return best!;
}

export const omahaRanking: HandRanking = {
  // Flat form: the first four cards are the hole cards, the rest the board.
  evaluate: (cards) => evaluateOmaha(cards.slice(0, 4), cards.slice(4)),
  evaluateHole: evaluateOmaha,
  describe: describeHand,
  short: shortHandName,
  ladder: STANDARD_LADDER,
};
