# Web Blackjack

A standalone, browser-based Blackjack card game with animated card dealing, multiple dealers, and persistent statistics. No server, no build tools, no dependencies — just open `index.html` and play.

## Quick Start

```bash
# Clone the repository
git clone git@github.com:neoescape/web_blackjack.git
cd web_blackjack

# Open in browser (any of the following)
open index.html          # macOS
xdg-open index.html      # Linux
start index.html         # Windows
```

Or simply drag `index.html` into any modern browser. Works offline via `file://` protocol.

## Features

- **Standard Blackjack Rules** — 6-deck shoe, dealer stands on 17+, natural blackjack detection
- **Four Player Actions** — Hit, Stand, Double Down (first two cards only), Split (matching cards)
- **Animated Card Dealing** — Sequential deal animation with card flip effects
- **Multiple Dealers** — Randomly selected dealer with unique personality and dialog lines
- **Dynamic Chip System** — Chip values auto-scale based on current balance
- **Statistics Tracking** — Win rate, streaks, biggest win/loss, total wagered
- **Persistent State** — Balance, history, and stats saved to `localStorage`
- **Responsive Design** — Mobile-first layout with iOS safe area support
- **Split Mode** — Split matching cards into two independent hands with separate bets and results
- **Zero Dependencies** — Pure HTML, CSS, and vanilla JavaScript (ES5 compatible)

## Project Structure

```
web_blackjack/
├── index.html              # Entry point — game layout and UI structure
├── css/
│   └── style.css           # Dark casino theme, responsive breakpoints
├── js/
│   ├── config.js           # Game settings, payouts, timing, asset paths
│   ├── data.js             # Dealer profiles and dialog definitions
│   ├── utils.js            # Deck creation, shuffle, score calculation, helpers
│   ├── storage.js          # localStorage wrapper for points, history, stats
│   ├── game-engine.js      # Core blackjack logic and win-rate adjustment
│   └── ui-controller.js    # DOM manipulation, events, animations
├── assets/
│   ├── cards/              # 52 card face PNGs + card back
│   ├── chips/              # Chip images (fiche_0..5)
│   ├── dealers/            # Dealer portrait images (.webp)
│   └── backgrounds/        # Table background image
└── docs/                   # Documentation
    ├── API_SPEC.md
    └── BACKEND_REFERENCE.md
```

## Architecture

The app uses the **IIFE module pattern** with global variables (no ES modules) for `file://` compatibility.

### Script Load Order (dependency chain)

```
config.js → data.js → utils.js → storage.js → game-engine.js → ui-controller.js
```

| Module | Responsibility |
|---|---|
| `config.js` | All constants: deck count, payouts, bet limits, timing, asset paths |
| `data.js` | Dealer array with name, image, personality, and categorized dialog strings |
| `utils.js` | Pure functions: `createDeck`, `shuffleDeck`, `calculateScore`, `generateChipValues`, `calculateBetLimits`, number formatting |
| `storage.js` | `Storage` singleton — read/write `localStorage` for points, game history, and statistics |
| `game-engine.js` | `GameEngine` singleton — `startGame()` orchestrates deck creation, hand play, hit/stand/double/split logic, win-rate adjustment, and payout calculation |
| `ui-controller.js` | `UI` singleton — DOM caching, event binding, card dealing animation, phase management (betting → dealing → result), stats modal |

### Game Flow

```
[Betting Phase]
  User sets bet amount with chips → clicks START GAME
        ↓
[Engine: startGame()]
  Deduct bet → Create & shuffle 6-deck shoe
  → Deal initial 4 cards (P1 → D1 → P2 → D2, dealer's first card face-down)
        ↓
[Playing Phase]
  Player chooses: Hit / Stand / Double Down / Split
  → Actions update hand and score in real-time
  → On Stand or Bust, dealer reveals and draws to 17+
        ↓
[Dealer Phase]
  Dealer reveals hidden card → draws until 17+
  → Win-rate adjustment (probabilistic, max 70%)
        ↓
[Result Phase]
  Show scores, result overlay, dealer dialog
  → Calculate payout → Update storage
  → Auto-transition to next round after 2s
```

### Blackjack Rules Implemented

- **Natural Blackjack**: Player or Dealer gets 21 on initial two cards — pays 3:2
- **Hit**: Draw a card; bust if total exceeds 21
- **Stand**: End turn, dealer draws to 17+
- **Double Down**: Double the bet, draw exactly one card, then stand (first two cards only)
- **Split**: Matching cards split into two independent hands with equal bets; each hand plays separately
- **Dealer stands** on 17 or above (hard or soft)
- **Push**: Equal scores return the bet

## Configuration

All tunable parameters are in `js/config.js`:

```javascript
CONFIG.INITIAL_POINTS            // 10000 — starting balance
CONFIG.NUM_DECKS                 // 6 — standard blackjack shoe
CONFIG.PAYOUTS.win               // 2.0 (1:1)
CONFIG.PAYOUTS.blackjack         // 2.5 (3:2)
CONFIG.PAYOUTS.push              // 1.0 (refund)
CONFIG.DEALER_STAND_ON           // 17 — dealer stands on 17+
CONFIG.MIN_BET                   // 100
CONFIG.TARGET_WIN_RATE           // 45 — target win rate for adjustment system
CONFIG.ANIMATION.DEAL_CARD       // 300ms — time between each card animation
CONFIG.ANIMATION.FLIP_CARD       // 400ms — card flip duration
CONFIG.ANIMATION.RESULT_DISPLAY  // 2000ms — delay before next round
```

## Browser Compatibility

- Chrome 49+, Firefox 52+, Safari 10+, Edge 14+
- Works via `file://` protocol (no server required)
- Uses `crypto.getRandomValues()` for secure shuffle when available, falls back to `Math.random()`
- iOS safe area insets supported via `env(safe-area-inset-bottom)`

## Development

No build step required. Edit any file and refresh the browser.

```bash
# Optional: serve with a local HTTP server for development
python3 -m http.server 8080
# Then open http://localhost:8080
```

### Adding a New Dealer

1. Add a dealer portrait image to `assets/dealers/`
2. Append a new entry to the `DEALERS` array in `js/data.js`:

```javascript
{
  id: 'dealer_new',
  name: 'Alex',
  image: 'assets/dealers/dealer_new.webp',
  dialogs: {
    welcome: ["..."],
    win: ["..."],
    lose: ["..."],
    bust: ["..."],
    push: ["..."],
    blackjack: ["..."]
  }
}
```

### Customizing Card Assets

Card images follow the naming convention:

```
assets/cards/card-{suit}-{value}.png
```

Where `suit` is `spade`, `heart`, `diamond`, or `club`, and `value` is `1`–`10`, `j`, `q`, or `k`.

## License

All rights reserved. Internal use only.
