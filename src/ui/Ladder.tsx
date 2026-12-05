import { useEffect, useRef } from 'react';
import type { Difficulty } from '../bots/bot';
import { loadJSON, saveJSON, type GameSettings } from '../host/settings';
import type { Snapshot } from '../host/table';

export interface Rung { name: string; level: Difficulty; label: string }

export const RUNGS: Rung[] = [
  { name: 'Rookie', level: 'easy', label: 'Easy' },
  { name: 'Regular', level: 'medium', label: 'Medium' },
  { name: 'Shark', level: 'hard', label: 'Hard' },
];

export interface LadderBest { rungs: number; clears: number }

export const loadBest = (): LadderBest => loadJSON<LadderBest>('ladder', { rungs: 0, clears: 0 });

export const bestText = (b: LadderBest) => `Best: ${b.rungs}/${RUNGS.length} · Cleared ${b.clears} ${b.clears === 1 ? 'time' : 'times'}`;

/** Heads-up match settings for one rung of the ladder. */
export function ladderSettings(rung: number): GameSettings {
  const r = RUNGS[rung];
  return {
    seats: [
      { kind: 'human', name: 'You', level: 'medium' },
      { kind: 'bot', name: r.name, level: r.level },
    ],
    startingStack: 1000,
    smallBlind: 10,
    bigBlind: 20,
    blindsUp: true,
    handsPerLevel: 6,
  };
}

export function LadderStrip({ rung }: { rung: number }) {
  const r = RUNGS[rung];
  return (
    <div className="ladder-strip" role="status" aria-label={`Challenge ladder, match ${rung + 1} of ${RUNGS.length}`}>
      <div className="ladder-pips">
        {RUNGS.map((x, i) => (
          <span key={x.name} className={`ladder-pip ${i < rung ? 'done' : i === rung ? 'now' : ''}`} title={x.name} />
        ))}
      </div>
      <span className="ladder-text">Match {rung + 1}/{RUNGS.length} · vs <b>{r.name}</b> · {r.label}</span>
    </div>
  );
}

export function LadderResult({ snap, rung, onNext, onAgain, onMenu }: {
  snap: Snapshot; rung: number; onNext: () => void; onAgain: () => void; onMenu: () => void;
}) {
  const won = snap.players.find((p) => p.id === snap.winnerId)?.isHuman ?? false;
  const last = rung === RUNGS.length - 1;
  const cleared = won ? rung + 1 : rung;
  const final = !won || last;
  const saved = useRef(false);
  useEffect(() => {
    if (!final || saved.current) return;
    saved.current = true;
    const b = loadBest();
    saveJSON('ladder', { rungs: Math.max(b.rungs, cleared), clears: b.clears + (won && last ? 1 : 0) });
  }, [final, cleared, won, last]);

  if (!final) {
    return (
      <div className="modal-back">
        <div className="modal gameover ladder-result">
          <div className="eyebrow">Match {rung + 1} won</div>
          <h2>{RUNGS[rung].name} beaten</h2>
          <p className="ladder-sub">Next up: <b>{RUNGS[rung + 1].name}</b> ({RUNGS[rung + 1].label})</p>
          <div className="modal-foot">
            <button className="btn ghost" onClick={onMenu}>Menu</button>
            <button className="btn primary" onClick={onNext}>Next match</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="modal-back">
      <div className="modal gameover ladder-result">
        <div className="eyebrow">Challenge ladder</div>
        <h2>{won ? 'Ladder cleared!' : `Knocked out by ${RUNGS[rung].name}`}</h2>
        <p className="ladder-sub">Rungs cleared: <b>{cleared}/{RUNGS.length}</b></p>
        <div className="ladder-pips big">
          {RUNGS.map((x, i) => <span key={x.name} className={`ladder-pip ${i < cleared ? 'done' : ''}`} title={x.name} />)}
        </div>
        <div className="modal-foot">
          <button className="btn ghost" onClick={onMenu}>Menu</button>
          <button className="btn primary" onClick={onAgain}>Play again</button>
        </div>
      </div>
    </div>
  );
}
