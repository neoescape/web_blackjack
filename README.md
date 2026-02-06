# Blackjack

A standalone browser-based Blackjack card game. No server, no frameworks, no build step required. Open `index.html` in any modern browser to play.

## How to Play

1. Open `index.html` directly in a browser (file:// protocol supported)
2. Set your bet using the chip buttons
3. Click "Start Game" to begin
4. Use Hit, Stand, Double, or Split to play your hand
5. The dealer reveals cards and draws to 17+
6. Results are shown automatically, and the next game starts after 2 seconds

## Features

- Full Blackjack rules with Hit, Stand, Double Down, and Split
- 6-deck shoe with cryptographic shuffle
- Dealer personalities with dialog bubbles
- Card dealing and flip animations
- Split mode with independent hands
- Win rate adjustment system (ported from server backend)
- Persistent stats and points via localStorage
- Responsive design (mobile and desktop)

## File Structure

```
game-blackjack/
├── index.html          # Entry point
├── css/style.css       # All styles
├── js/
│   ├── config.js       # Game settings and constants
│   ├── data.js         # Dealer data and dialogs
│   ├── utils.js        # Card, Deck, score calculation
│   ├── storage.js      # localStorage persistence
│   ├── game-engine.js  # Core game logic
│   └── ui-controller.js# DOM and event handling
├── assets/
│   ├── cards/          # Card face images
│   ├── dealers/        # Dealer portrait images
│   ├── backgrounds/    # Table background
│   └── chips/          # Chip images
└── docs/
    ├── BACKEND_REFERENCE.md
    └── API_SPEC.md
```

## Technical Notes

- Pure HTML/CSS/JS with no dependencies
- No ES modules (uses plain script tags for file:// compatibility)
- Cryptographic randomness via `crypto.getRandomValues()`
- Game logic faithfully ported from Python Django backend
- Points start at 10,000 on first visit
