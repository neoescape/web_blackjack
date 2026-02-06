/**
 * config.js - Game settings, constants, and payout tables
 * All game configuration is centralized here for easy tuning.
 */

var CONFIG = {
  // Starting points for a new player
  INITIAL_POINTS: 10000,

  // Number of standard 52-card decks to use
  NUM_DECKS: 6,

  // Payout multipliers (applied to bet amount)
  // win: 2x means player gets back 2x their bet (net +1x)
  // blackjack: 2.5x means player gets back 2.5x (net +1.5x)
  // push: 1x means refund
  // lose/bust: 0 means total loss
  PAYOUTS: {
    win: 2.0,
    blackjack: 2.5,
    push: 1.0,
    lose: 0,
    bust: 0
  },

  // Dealer must stand on 17 or above
  DEALER_STAND_ON: 17,

  // Target win rate for the house (percentage)
  // Win rate adjustment tries to push toward this value
  TARGET_WIN_RATE: 45,

  // Number of recent games to consider for win rate adjustment
  RECENT_GAMES_FOR_ADJUSTMENT: 100,

  // Minimum bet amount
  MIN_BET: 100,

  // Chip denominations for the betting UI
  CHIP_VALUES: [100, 500, 1000, 5000, 10000, 50000],

  // Animation timing (milliseconds)
  ANIMATION: {
    DEAL_CARD: 300,
    FLIP_CARD: 400,
    REVEAL_STEP: 500,
    REVEAL_FINAL_DELAY: 400,
    RESULT_DISPLAY: 2000,
    DEAL_INITIAL_STAGGER: 100
  },

  // Card suits and values
  SUITS: ['spade', 'heart', 'diamond', 'club'],
  VALUES: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'j', 'q', 'k'],

  // Asset paths
  ASSETS: {
    CARD_PATH: 'assets/cards/',
    CARD_BACK: 'assets/cards/card-back.png',
    TABLE_BG: 'assets/backgrounds/table-bg.jpg',
    DEALER_PATH: 'assets/dealers/',
    CHIP_PATH: 'assets/chips/'
  }
};
