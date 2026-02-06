# API Specification

This standalone game does not use an API. All logic runs client-side in the browser.

## Architecture

### Data Flow
```
User Input -> ui-controller.js -> game-engine.js -> utils.js
                                      |
                                      v
                                  storage.js (localStorage)
```

### Module Responsibilities

| File | Role |
|------|------|
| config.js | Constants, settings, payout tables |
| data.js | Dealer personalities, dialog strings |
| utils.js | Card, Deck, shuffle, score calculation |
| storage.js | localStorage persistence |
| game-engine.js | Core game logic (ported from Python) |
| ui-controller.js | DOM manipulation, events, animations |

### localStorage Keys

| Key | Type | Description |
|-----|------|-------------|
| `blackjack_points` | number | Current point balance |
| `blackjack_history` | JSON array | Last 100 game records |
| `blackjack_stats` | JSON object | Aggregate statistics |
| `blackjack_dealer_id` | string | Preferred dealer ID |

### Game State Object (internal)

```javascript
{
  phase: 'betting' | 'playing' | 'dealer' | 'result',
  deck: Deck,
  playerCards: [{suit, value}, ...],
  dealerCards: [{suit, value}, ...],
  playerScore: number,
  dealerScore: number,
  betAmount: number,
  payout: number,
  result: 'win' | 'lose' | 'push' | 'blackjack' | 'bust',
  isSplit: boolean,
  hands: [{cards, score, bet, stood, result}, ...],
  currentHand: number
}
```

### GameEngine Public Methods

| Method | Parameters | Returns |
|--------|-----------|---------|
| startGame | betAmount: number | Game result object |
| hit | (none) | Game result object |
| stand | (none) | Game result object |
| doubleDown | (none) | Game result object |
| split | (none) | Game result object |
| getState | (none) | State snapshot |
| resetState | (none) | void |

### Result Object Shape

```javascript
// Normal game
{
  phase: 'playing' | 'result',
  playerCards: [...],
  dealerCards: [...],
  playerScore: number,
  dealerScore: number,
  betAmount: number,
  canSplit: boolean,
  canDouble: boolean,
  result: string | null,
  payout: number,
  finished: boolean,
  isSplit: false
}

// Split game
{
  phase: 'playing' | 'result',
  isSplit: true,
  hands: [{cards, score, bet, stood, result, payout}, ...],
  currentHand: number,
  dealerCards: [...],
  dealerScore: number,
  betAmount: number,
  totalPayout: number,
  totalProfit: number,
  finished: boolean
}
```
