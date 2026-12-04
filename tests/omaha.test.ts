import { describe, expect, it } from 'vitest';
import { decide, PERSONALITIES } from '../src/bots/bot';
import { estimateEquity } from '../src/bots/equity';
import { parseCards } from '../src/engine/cards';
import { seededRandomInt } from '../src/engine/deck';
import { evaluate } from '../src/engine/evaluator';
import { advanceStreet, applyAction, legalActions, startHand } from '../src/engine/hand';
import { viewFor } from '../src/engine/view';
import { evaluateOmaha, omahaRanking } from '../src/variant/omaha-eval';
import { omaha } from '../src/variant/omaha';
import { CFG, chipsAfter, play, start } from './helpers';

const rules = omaha.rules;
const ev = (hole: string, board: string) => evaluateOmaha(parseCards(hole), parseCards(board));
const name = (hole: string, board: string) => omahaRanking.short(ev(hole, board));

describe('Omaha evaluator: exactly two hole cards and three board cards', () => {
  it('four suited hole cards plus one suited board card is not a flush', () => {
    expect(name('As Ks Qs Js', '2s 3d 4c 5h 9d')).toBe('High Card');
  });
  it('two suited hole cards plus three suited board cards is a flush', () => {
    expect(name('As 2s 3d 9h', '4s 7s Ks 5d 6h')).toBe('Flush');
  });
  it('three suited hole cards and two on the board is NOT a flush (you may use only two hole cards)', () => {
    expect(name('As Ks Qs 2d', '7s 8s 3c 4h 9d')).not.toBe('Flush');
  });
  it('the board alone is never played: quads on the board are only trips', () => {
    const v = ev('2c 3d 4h 6s', 'Ac Ad Ah As Kc');
    expect(omahaRanking.short(v)).toBe('Three of a Kind');
  });
  it('a board straight does not play without two hole cards fitting', () => {
    expect(name('Kc Kd 2h 2s', '5c 6d 7h 8s 9c')).not.toBe('Straight');
  });
  it('a straight needs exactly two hole cards: hole 8 9 + board 5 6 7', () => {
    expect(name('8c 9d Kh 2s', '5c 6d 7h Ks Kc')).toBe('Straight');
  });
  it('one hole card + four board cards cannot make a straight', () => {
    expect(name('9c Kd Kh 2s', '5c 6d 7h 8s 2c')).not.toBe('Straight');
  });
  it('makes a royal flush with two hole cards and three on the board', () => {
    expect(name('As Ks 2c 3d', 'Qs Js Ts 4d 5h')).toBe('Royal Flush');
  });
  it('three aces in the hole and one on the board is trips, not quads', () => {
    expect(name('Ac Ad Ah 2s', 'As 7c 8d 9h Kc')).toBe('Three of a Kind');
  });
  it('a pair in the hole plus two matching board cards is quads', () => {
    expect(name('Ac Ad 2s 3s', 'Ah As 8d 9h Kc')).toBe('Four of a Kind');
  });
  it('full house: pocket pair + a board pair needs the right cards', () => {
    expect(name('Kc Kd 2s 3s', 'Kh 7c 7d 9h Qc')).toBe('Full House');
  });
  it('best uses exactly two hole cards and three board cards', () => {
    const hole = parseCards('As Ks 2c 3d');
    const board = parseCards('Qs Js Ts 4d 5h');
    const v = evaluateOmaha(hole, board);
    expect(v.best.filter((c) => hole.includes(c))).toHaveLength(2);
    expect(v.best.filter((c) => board.includes(c))).toHaveLength(3);
  });
  it('works on the flop (three board cards) and the turn (four)', () => {
    expect(name('As Ks 2c 3d', 'Qs Js Ts')).toBe('Royal Flush');
    expect(omahaRanking.short(ev('As Kd 2c 3d', 'Qs Js 7h 7c'))).toBe('One Pair');
  });
  it('agrees with brute force over every 5-card subset restricted to 2+3 (random)', () => {
    const r = seededRandomInt(9);
    for (let t = 0; t < 200; t++) {
      const pool = Array.from({ length: 52 }, (_, i) => i);
      const take = () => pool.splice(r(pool.length), 1)[0];
      const hole = [take(), take(), take(), take()];
      const board = [take(), take(), take(), take(), take()];
      const got = evaluateOmaha(hole, board).score;
      let want = 0;
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) {
          want = Math.max(want, evaluate([hole[a], hole[b], board[i], board[j], board[k]]).score);
        }
      }
      expect(got).toBe(want);
    }
  });
  it('ties on the same best hand', () => {
    expect(ev('Ac Kd 2s 3s', 'Qh Jh Th 4c 5d').score).toBe(ev('Ad Kc 2c 3c', 'Qh Jh Th 4c 5d').score);
  });
});

describe('Omaha engine', () => {
  it('deals four hole cards to each player', () => {
    const s = start([1000, 1000, 1000], 0, [], '', CFG, rules);
    expect(s.players.every((p) => p.hole.length === 4)).toBe(true);
    expect(s.deck.length).toBe(52 - 12);
  });
  it('showdown uses the Omaha rule: a royal flush beats big pairs', () => {
    let s = start([1000, 1000], 0, ['As Ks 2c 3d', 'Ah Ad Kd Kh'], 'Qs Js Ts 4d 5h', CFG, rules);
    s = play(s, 'call', 'check');
    for (let k = 0; k < 3; k++) s = play(s, 'check', 'check');
    expect(s.results![0].winners).toEqual(['p0']);
    expect(s.results![0].description).toBe('Royal Flush');
    expect(chipsAfter(s)).toBe(2000);
  });
  it('showdown: three hole spades + two board spades is no flush, so the pair wins', () => {
    let s = start([1000, 1000], 0, ['As Ks Qs 2d', '9c 9d 4h 3h'], '7s 8s Jc Td 2c', CFG, rules);
    s = play(s, 'call', 'check');
    for (let k = 0; k < 3; k++) s = play(s, 'check', 'check');
    expect(s.results![0].winners).toEqual(['p1']);
  });
});

describe('pot-limit betting', () => {
  it('heads-up preflop: the small blind may raise to 30 (call 5 + pot 15 + 10)', () => {
    const s = start([1000, 1000], 0, [], '', CFG, rules);
    const la = legalActions(s)!;
    expect(la.callAmount).toBe(5);
    expect(la.minRaiseTo).toBe(20);
    expect(la.maxRaiseTo).toBe(30);
    expect(() => applyAction(s, { type: 'raise', to: 31 })).toThrow();
    expect(() => applyAction(s, { type: 'raise', to: 30 })).not.toThrow();
  });
  it('the cap grows with the pot: after 30 and a re-raise the max follows the pot size', () => {
    let s = start([1000, 1000], 0, [], '', CFG, rules);
    s = applyAction(s, { type: 'raise', to: 30 });
    // pot 40 (30+10); BB faces 20 more; max raise to = 30 + (40 + 20) = 90
    const la = legalActions(s)!;
    expect(la.callAmount).toBe(20);
    expect(la.maxRaiseTo).toBe(90);
  });
  it('postflop the first bet is capped at the pot', () => {
    let s = start([1000, 1000], 0, [], '', CFG, rules);
    s = play(s, 'call', 'check');
    if (s.phase === 'between-streets') s = advanceStreet(s);
    const la = legalActions(s)!;
    expect(la.raiseKind).toBe('bet');
    expect(la.maxRaiseTo).toBe(20);
  });
  it('a short stack can still go all-in below the cap', () => {
    const s = start([1000, 25], 0, [], '', CFG, rules);
    const la = legalActions(s)!;
    expect(la.maxRaiseTo).toBeLessThanOrEqual(30);
  });
  it('no-limit rules are unchanged (cap = all-in)', () => {
    const s = start([1000, 1000], 0, [], '', { ...CFG });
    expect(legalActions(s)!.maxRaiseTo).toBe(1000);
  });
});

describe('Omaha bots', () => {
  it('equity prefers a strong four-card hand', () => {
    const r = seededRandomInt(3);
    const rand = () => r(1 << 30) / (1 << 30);
    const good = estimateEquity(parseCards('As Ah Ks Kh'), [], 2, 300, rand, rules).equity;
    const bad = estimateEquity(parseCards('2c 7d 9h Js'), [], 2, 300, rand, rules).equity;
    expect(good).toBeGreaterThan(bad + 0.1);
  });
  it('120 bot hands: legal moves only, chips conserved, pot-limit never exceeded', () => {
    const r = seededRandomInt(21);
    const rand = () => r(1 << 30) / (1 << 30);
    let stacks = [800, 800, 800, 800];
    for (let h = 0; h < 120; h++) {
      const ids = stacks.map((st, i) => (st > 0 ? i : -1)).filter((i) => i >= 0);
      if (ids.length < 2) { stacks = [800, 800, 800, 800]; continue; }
      const dealt = ids.map((i) => ({ id: `p${i}`, name: `P${i}`, seat: i, stack: stacks[i] }));
      let s = startHand(CFG, dealt, h % dealt.length, { rules, rand: r });
      while (s.phase !== 'complete') {
        if (s.phase === 'between-streets') s = advanceStreet(s);
        else {
          const id = s.players[s.toAct!].id;
          const la = legalActions(s)!;
          const pot = s.players.reduce((a, p) => a + p.total, 0);
          expect(la.maxRaiseTo).toBeLessThanOrEqual(Math.max(la.committed + la.stack, 0));
          expect(la.maxRaiseTo - s.currentBet).toBeLessThanOrEqual(Math.max(pot + la.callAmount, la.stack));
          s = applyAction(s, decide({ view: viewFor(s, id), personality: PERSONALITIES[h % PERSONALITIES.length], difficulty: 'easy', rand, rules }));
        }
      }
      expect(chipsAfter(s)).toBe(3200);
      for (const p of s.players) stacks[Number(p.id.slice(1))] = p.stack;
    }
  });
});
