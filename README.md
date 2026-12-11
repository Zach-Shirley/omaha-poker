# Pot-Limit Omaha

Pot-Limit Omaha for 2 to 6 seats, against bots or friends passing one screen. You get four private cards, your hand must use exactly two of them plus exactly three of the five board cards, and no raise can be bigger than the pot.

**Play:** https://omaha-poker.vercel.app

**Status:** Playable and play-tested (December 2026). Installs as an app and plays offline. Desktop browser is the target; phones work.

![A hand mid-way: four hole cards and a pot-limit raise range](docs/table.jpg)

## How to play

1. **Sit down.** "Vs bots" (you plus up to five bots, three skill levels) or "Hot-seat" (friends share one screen, cards hide between turns). 1,000 chips each, blinds 5/10 that rise every 10 hands.
2. **Four cards, use two.** Betting rounds happen before the flop and after the flop, turn and river, as in Hold'em. At showdown you play exactly two of your four cards and exactly three board cards. You can't play the board, and you can't use three of your own cards.
3. **Pot-limit.** The biggest raise is the call plus the size of the pot after the call; the "Pot" button bets exactly that (and "Max" is the same cap). Short stacks can still go all-in.

Examples of the two-plus-three rule: four spades in your hand and one spade on the board is no flush (you need two spades from your hand and three from the board); aces on the board four times is only three of a kind for you, because you must use two of your own cards; a board of 5-6-7-8-9 is a straight only if you hold two cards that fit.

Hand ranking is standard poker, best first: royal flush, straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card.

Keys: F fold, C/K/Space check or call, R/B/Enter bet or raise, A max, 1/2/3 size to half/two-thirds/pot, N or Enter next hand. On a phone the action bar sticks to the bottom with thumb-sized buttons. ![Phone layout](docs/mobile.jpg)

## How it works

`src/variant/omaha-eval.ts` tries every combination of two hole cards and three board cards (up to 60) and keeps the best, using the starter's five-card evaluator. The engine got two optional rule fields, `holeCards` and `betting: 'pot-limit'`, plus `evaluateHole(hole, board)` on the ranking; plain Hold'em ignores them. Bots use Monte Carlo equity with four-card hands (the Chen formula only knows two-card starts), drawing opponents' four cards from the real deck.

```powershell
npm ci
npm run dev        # http://127.0.0.1:5396
npm test
npm run build      # or: $env:BASE_PATH='/play/omaha-poker/'; npm run build
```

## Verification

- **Automated tests** (`npm test`, 116): the Omaha evaluator (exactly-two-plus-three on flop, turn and river; no flush from four suited hole cards plus one board card; board quads are only trips; a straight needing two hole cards; royal flush; ties; agreement with brute force over every 2+3 subset on random hands); engine showdowns with stacked four-card decks; pot-limit caps (heads-up preflop max raise 30, growth after a raise, postflop bet capped at the pot, short stacks, no-limit unchanged); equity ordering of four-card hands; 120 bot hands with chips conserved and the pot-limit cap never exceeded; plus the starter's own engine, deck, bot and host tests.
- **Browser play-test:** a Haiku agent drove the live site in headless Chromium (2026-12-03): 37 hands over 2 games against 5 bots. Stacks plus pot summed to 6,000 at every hand boundary sampled, with no page or console errors. Every seat had four hole cards. Pot-limit maximums matched current bet + pot + call in all 6 spots it could check (for example pot 15, call 10: max 35; pot 40, call 8: max 64), and typing an amount above the max clamped it to the max. At 8 showdowns the winner's highlighted cards were exactly two hole cards and three board cards, and the named hand matched them. Reload and Resume worked. One reading looked odd (no bet to face, pot 32, max 48) but fits the formula when the player has already matched a bet of 16 (16 + 32). The agent did not get to check the Rules tab, so that was not covered in the browser.
- **Not tested:** real phones and tablets, iOS install, screen readers, real people playing hot-seat.

## Known limitations

- No online multiplayer; hot-seat only.
- Bots are heuristic and the three levels play differently. **Easy** plays too many hands, mostly calls, bets small and rarely bluffs. **Medium** raises its good hands and eases off against big bets. **Hard** raises or folds before the flop, bets its strong hands and draws, and takes big bets more seriously. None of them model your tendencies, so a patient player can still beat them. Measured bot against bot by simulation (2026-12-11, heads-up, same deals played from both sides, postflop equity at a fifth of the in-game sample count to keep it fast): over 600 hands Hard won 203 ±130 big blinds per 100 from Easy and 126 ±117 from Medium; Medium's edge over Easy (49 ±67) is too small to separate from luck at that sample size.
- Omaha is usually dealt hi-only here; there is no Hi-Lo (8-or-better) version.
- No rebuys; busted players are out. Reloading the page during the first hand of a game starts over (nothing is saved yet); after that the next deck is saved so a reload cannot re-deal.

## Story

Zach builds lots of small games under Foundry and wanted a proper Pot-Limit Omaha to play against bots. This repo is a copy of his Poker Starter with Omaha plugged in: four hole cards, the two-plus-three rule and pot-limit betting.

The starter reuses the engine of Zach's [Poker Simulator](https://github.com/Zach-Shirley/poker-simulator) (the pure hand engine, evaluator, deck, bots, chip and card UI), without that project's coaching layer, and adds variant hooks, hot-seat play and offline install. Omaha needed two small engine additions of its own (hole-card count and pot-limit betting), both off by default.

## AI assistance and Zach's role

Built with heavy AI assistance: Claude (Anthropic) wrote the code, tests and docs in a Claude Code session, reusing code from the Poker Simulator, which was also AI-built. Zach chose the game and set the requirements (publication standard, Arcade hosting, offline install). AI agents ran the browser play-test.

## Attribution

- Fonts: [Inter](https://rsms.me/inter/) and [Unbounded](https://github.com/googlefonts/unbounded), both SIL Open Font License 1.1, bundled via Fontsource.
- Card faces, chips, icon and sounds are drawn or synthesized in code; no third-party art or audio.

## License

No license. All rights reserved; source is public to read.
