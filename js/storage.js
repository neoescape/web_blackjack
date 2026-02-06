/**
 * storage.js - localStorage persistence for points, history, and stats
 * Stores: points, game history (last 100 games), and aggregate stats.
 */

var STORAGE_KEYS = {
  POINTS: 'blackjack_points',
  HISTORY: 'blackjack_history',
  STATS: 'blackjack_stats',
  DEALER_ID: 'blackjack_dealer_id'
};

var Storage = {
  // ============================================================
  // Points management
  // ============================================================
  getPoints: function () {
    var stored = localStorage.getItem(STORAGE_KEYS.POINTS);
    if (stored === null) {
      // First visit: initialize with default points
      this.setPoints(CONFIG.INITIAL_POINTS);
      return CONFIG.INITIAL_POINTS;
    }
    return parseInt(stored, 10);
  },

  setPoints: function (points) {
    localStorage.setItem(STORAGE_KEYS.POINTS, String(points));
  },

  addPoints: function (amount) {
    var current = this.getPoints();
    var newTotal = current + amount;
    this.setPoints(newTotal);
    return newTotal;
  },

  deductPoints: function (amount) {
    var current = this.getPoints();
    var newTotal = Math.max(0, current - amount);
    this.setPoints(newTotal);
    return newTotal;
  },

  // ============================================================
  // Game history (last 100 games)
  // Each entry: { result, betAmount, payout, profit, timestamp }
  // ============================================================
  getHistory: function () {
    var stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!stored) return [];
    try {
      return JSON.parse(stored);
    } catch (e) {
      return [];
    }
  },

  addHistory: function (entry) {
    var history = this.getHistory();
    history.push({
      result: entry.result,
      betAmount: entry.betAmount,
      payout: entry.payout,
      profit: entry.profit,
      timestamp: Date.now()
    });
    // Keep only the last 100 entries
    if (history.length > CONFIG.RECENT_GAMES_FOR_ADJUSTMENT) {
      history = history.slice(history.length - CONFIG.RECENT_GAMES_FOR_ADJUSTMENT);
    }
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  },

  // ============================================================
  // Aggregate stats
  // ============================================================
  getStats: function () {
    var stored = localStorage.getItem(STORAGE_KEYS.STATS);
    if (!stored) {
      return {
        totalGames: 0,
        wins: 0,
        losses: 0,
        pushes: 0,
        blackjacks: 0,
        busts: 0,
        totalBet: 0,
        totalPayout: 0
      };
    }
    try {
      return JSON.parse(stored);
    } catch (e) {
      return {
        totalGames: 0,
        wins: 0,
        losses: 0,
        pushes: 0,
        blackjacks: 0,
        busts: 0,
        totalBet: 0,
        totalPayout: 0
      };
    }
  },

  updateStats: function (result, betAmount, payout) {
    var stats = this.getStats();
    stats.totalGames++;
    stats.totalBet += betAmount;
    stats.totalPayout += payout;

    switch (result) {
      case 'win':
        stats.wins++;
        break;
      case 'blackjack':
        stats.blackjacks++;
        stats.wins++; // blackjack counts as a win for win rate
        break;
      case 'lose':
        stats.losses++;
        break;
      case 'bust':
        stats.busts++;
        stats.losses++; // bust counts as a loss
        break;
      case 'push':
        stats.pushes++;
        break;
    }

    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  },

  // ============================================================
  // Current win rate from recent games (for adjustment system)
  // Ported from Python: get_current_win_rate()
  // ============================================================
  getCurrentWinRate: function () {
    var history = this.getHistory();
    if (history.length === 0) return 50.0;

    var wins = 0;
    for (var i = 0; i < history.length; i++) {
      if (history[i].result === 'win' || history[i].result === 'blackjack') {
        wins++;
      }
    }
    return Math.round((wins / history.length) * 1000) / 10; // 1 decimal
  },

  // ============================================================
  // Dealer preference
  // ============================================================
  getSavedDealerId: function () {
    return localStorage.getItem(STORAGE_KEYS.DEALER_ID);
  },

  saveDealerId: function (id) {
    localStorage.setItem(STORAGE_KEYS.DEALER_ID, id);
  },

  // ============================================================
  // Reset all data
  // ============================================================
  resetAll: function () {
    localStorage.removeItem(STORAGE_KEYS.POINTS);
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
    localStorage.removeItem(STORAGE_KEYS.STATS);
    localStorage.removeItem(STORAGE_KEYS.DEALER_ID);
  }
};
