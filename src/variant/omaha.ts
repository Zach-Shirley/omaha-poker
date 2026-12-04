import { STANDARD_RULES } from '../engine/rules';
import { omahaRanking } from './omaha-eval';
import type { Variant } from './types';

export const omaha: Variant = {
  rules: { ...STANDARD_RULES, id: 'omaha-poker', holeCards: 4, betting: 'pot-limit', ranking: omahaRanking },
  name: 'Pot-Limit Omaha',
  tagline: 'Four hole cards. Use exactly two. Raise up to the size of the pot.',
  howToPlay: [
    'You get four private cards instead of two.',
    'Your hand must use exactly two of your four cards and exactly three of the five board cards. You can never play the board alone or use three hole cards.',
    'Pot-limit: the biggest raise is the size of the pot after you call. The "Pot" button bets exactly that. You can still go all-in when your stack is smaller than that.',
    'Four of one suit in your hand needs two more of that suit on the board for a flush: one suited card on the board is not enough.',
  ],
  feltLabel: 'POT-LIMIT OMAHA',
  seats: { min: 2, max: 6 },
};
