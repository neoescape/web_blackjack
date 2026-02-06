/**
 * game-engine.js - Core blackjack game logic
 * Faithfully ported from Python backend: blackjack.py + base.py
 *
 * This engine manages:
 *  - Game state (deck, hands, scores, bets)
 *  - Start, Hit, Stand, Double Down, Split actions
 *  - Dealer AI (draw to 17+)
 *  - Win rate adjustment (favorable card selection)
 *  - Result determination and payout calculation
 */

var GameEngine = (function () {
  // ============================================================
  // Game state object
  // ============================================================
  var state = {
    phase: 'betting',        // 'betting' | 'playing' | 'dealer' | 'result'
    deck: null,              // Deck instance
    playerCards: [],          // Array of card dicts
    dealerCards: [],          // Array of card dicts
    playerScore: 0,
    dealerScore: 0,
    betAmount: 0,
    payout: 0,
    result: null,            // 'win' | 'lose' | 'push' | 'blackjack' | 'bust'

    // Split state
    isSplit: false,
    hands: [],               // Array of hand objects for split
    currentHand: 0,          // Index of the active hand in split mode

    // Flag to ensure win rate adjustment is applied at most once per game
    adjustmentUsed: false
  };

  // ============================================================
  // Win rate adjustment system
  // Ported from Python: _get_adjustment_factor(), _should_adjust(), _find_favorable_card()
  // ============================================================

  /**
   * Calculate adjustment factor from recent win rate.
   * Returns: -1.0 to 1.0
   *   Positive = player winning too much, favor dealer
   *   Negative = player losing too much, favor player
   */
  function getAdjustmentFactor() {
    var targetRate = CONFIG.TARGET_WIN_RATE;
    var currentRate = Storage.getCurrentWinRate();
    var rateDiff = currentRate - targetRate;
    // Normalize to [-1.0, 1.0] range, max adjustment at 20% difference
    return Math.max(-1.0, Math.min(1.0, rateDiff / 20.0));
  }

  /**
   * Probabilistically decide whether to apply adjustment.
   * Higher |factor| = higher probability of adjustment.
   * Ported from Python: _should_adjust()
   */
  function shouldAdjust(adjustmentFactor) {
    if (Math.abs(adjustmentFactor) < 0.1) return false;
    // Adjustment probability = |factor| * 0.7 (max 70%)
    var adjustProbability = Math.abs(adjustmentFactor) * 0.7;
    return (secureRandBelow(100) < adjustProbability * 100);
  }

  /**
   * Find a favorable card in the deck.
   * Ported from Python: _find_favorable_card()
   *
   * favorDealer=true: find card that gives dealer 17-21 beating player
   * favorDealer=false: find card that causes dealer to bust (>21)
   *
   * Returns: index in deckCards array, or -1 if not found
   */
  function findFavorableCard(deckCards, dealerScore, playerScore, favorDealer) {
    for (var i = 0; i < deckCards.length; i++) {
      var cardValue = deckCards[i].value;
      var addScore;

      if (cardValue === 'j' || cardValue === 'q' || cardValue === 'k') {
        addScore = 10;
      } else if (cardValue === '1') {
        addScore = (dealerScore + 11 <= 21) ? 11 : 1;
      } else {
        addScore = parseInt(cardValue, 10);
      }

      var newDealerScore = dealerScore + addScore;

      if (favorDealer) {
        // Dealer lands 17-21 and beats or ties player
        if (newDealerScore >= 17 && newDealerScore <= 21 && newDealerScore >= playerScore) {
          return i;
        }
      } else {
        // Dealer busts (over 21)
        if (newDealerScore > 21) {
          return i;
        }
      }
    }
    return -1;
  }

  // ============================================================
  // Core game actions
  // ============================================================

  /**
   * Start a new game: create deck, shuffle, deal initial cards.
   * Ported from Python: BlackjackService.start_game()
   *
   * Returns: state snapshot for the UI
   */
  function startGame(betAmount) {
    var points = Storage.getPoints();

    // Validate bet
    if (betAmount < CONFIG.MIN_BET) {
      return { error: 'Minimum bet is ' + formatNumber(CONFIG.MIN_BET) + '.' };
    }
    if (betAmount > points) {
      return { error: 'Not enough points.' };
    }

    // Deduct bet
    Storage.deductPoints(betAmount);

    // Create and shuffle deck
    var deck = new Deck(CONFIG.NUM_DECKS);
    deck.shuffle();

    // Deal initial cards: player 2, dealer 2
    var playerCards = [deck.draw().toDict(), deck.draw().toDict()];
    var dealerCards = [deck.draw().toDict(), deck.draw().toDict()];

    var playerResult = calculateBlackjackScore(playerCards);
    var dealerResult = calculateBlackjackScore(dealerCards);

    // Set state
    state.deck = deck;
    state.playerCards = playerCards;
    state.dealerCards = dealerCards;
    state.playerScore = playerResult.score;
    state.dealerScore = dealerResult.score;
    state.betAmount = betAmount;
    state.payout = 0;
    state.result = null;
    state.isSplit = false;
    state.hands = [];
    state.currentHand = 0;
    state.adjustmentUsed = false;

    // Check for natural blackjack
    var playerBJ = isBlackjack(playerCards);
    var dealerBJ = isBlackjack(dealerCards);

    if (playerBJ || dealerBJ) {
      return finishBlackjack(playerBJ, dealerBJ);
    }

    // Check if split is possible
    var canSplit = false;
    if (playerCards.length === 2) {
      var v1 = getCardValueForSplit(playerCards[0]);
      var v2 = getCardValueForSplit(playerCards[1]);
      canSplit = (v1 === v2) && (points - betAmount >= betAmount); // need points for split bet
    }

    state.phase = 'playing';

    return {
      phase: 'playing',
      playerCards: playerCards,
      dealerCards: dealerCards,
      playerScore: playerResult.score,
      dealerScore: dealerResult.score,
      betAmount: betAmount,
      canSplit: canSplit,
      finished: false
    };
  }

  /**
   * Handle natural blackjack (immediate finish).
   * Ported from Python: _finish_game_blackjack()
   */
  function finishBlackjack(playerBJ, dealerBJ) {
    var result, payout;

    if (playerBJ && dealerBJ) {
      result = 'push';
      payout = state.betAmount; // refund
    } else if (playerBJ) {
      result = 'blackjack';
      payout = Math.floor(state.betAmount * CONFIG.PAYOUTS.blackjack);
    } else {
      // dealer blackjack
      result = 'lose';
      payout = 0;
    }

    // Pay out
    if (payout > 0) {
      Storage.addPoints(payout);
    }

    // Record history
    var profit = payout - state.betAmount;
    Storage.addHistory({
      result: result,
      betAmount: state.betAmount,
      payout: payout,
      profit: profit
    });
    Storage.updateStats(result, state.betAmount, payout);

    state.result = result;
    state.payout = payout;
    state.phase = 'result';

    // Recalculate dealer score for display
    var ds = calculateBlackjackScore(state.dealerCards);
    state.dealerScore = ds.score;

    return {
      phase: 'result',
      playerCards: state.playerCards,
      dealerCards: state.dealerCards,
      playerScore: state.playerScore,
      dealerScore: state.dealerScore,
      result: result,
      payout: payout,
      finished: true,
      isSplit: false
    };
  }

  /**
   * Hit - draw one card for the player.
   * Ported from Python: BlackjackService.hit()
   */
  function hit() {
    if (state.phase !== 'playing') {
      return { error: 'Not in playing phase.' };
    }

    // Split mode
    if (state.isSplit) {
      return hitSplit();
    }

    // Normal mode: draw card
    var newCard = state.deck.draw().toDict();
    state.playerCards.push(newCard);

    var result = calculateBlackjackScore(state.playerCards);
    state.playerScore = result.score;

    // Bust check
    if (state.playerScore > 21) {
      return finishGame('bust');
    }

    // Check can still double (only with 2 cards, so after hit => no)
    return {
      phase: 'playing',
      playerCards: state.playerCards,
      dealerCards: state.dealerCards,
      playerScore: state.playerScore,
      betAmount: state.betAmount,
      canDouble: false,
      canSplit: false,
      finished: false
    };
  }

  /**
   * Hit in split mode
   */
  function hitSplit() {
    var hand = state.hands[state.currentHand];
    if (hand.stood) {
      return { error: 'This hand has already stood.' };
    }

    var newCard = state.deck.draw().toDict();
    hand.cards.push(newCard);

    var result = calculateBlackjackScore(hand.cards);
    hand.score = result.score;

    // Bust check
    if (hand.score > 21) {
      hand.stood = true;
      hand.result = 'bust';
      return nextHandOrDealer();
    }

    return getSplitClientState();
  }

  /**
   * Stand - end player turn, begin dealer turn.
   * Ported from Python: BlackjackService.stand()
   */
  function stand() {
    if (state.phase !== 'playing') {
      return { error: 'Not in playing phase.' };
    }

    // Split mode
    if (state.isSplit) {
      return standSplit();
    }

    // Normal mode: dealer turn
    return dealerTurn();
  }

  /**
   * Stand in split mode
   */
  function standSplit() {
    var hand = state.hands[state.currentHand];
    hand.stood = true;
    return nextHandOrDealer();
  }

  /**
   * Dealer turn: draw until 17+, with win rate adjustment.
   * Ported from Python: BlackjackService.stand() dealer logic
   */
  function dealerTurn() {
    var adjustmentFactor = getAdjustmentFactor();
    var doAdjust = shouldAdjust(adjustmentFactor) && !state.adjustmentUsed;
    var favorDealer = adjustmentFactor > 0;

    var dealerResult = calculateBlackjackScore(state.dealerCards);
    var dealerScore = dealerResult.score;

    while (dealerScore < CONFIG.DEALER_STAND_ON) {
      if (doAdjust && state.deck.cards.length > 5) {
        // Win rate adjustment: find favorable card
        var deckList = state.deck.toList();
        var favorableIdx = findFavorableCard(deckList, dealerScore, state.playerScore, favorDealer);

        if (favorableIdx > 0) {
          // Move favorable card to end (draw() pops from end)
          var favorableCard = deckList.splice(favorableIdx, 1)[0];
          deckList.push(favorableCard);
          state.deck = Deck.fromList(deckList, CONFIG.NUM_DECKS);
          doAdjust = false;
          state.adjustmentUsed = true;
        }
      }

      var newCard = state.deck.draw().toDict();
      state.dealerCards.push(newCard);
      dealerResult = calculateBlackjackScore(state.dealerCards);
      dealerScore = dealerResult.score;
    }

    state.dealerScore = dealerScore;

    // Determine result
    var result;
    if (dealerScore > 21) {
      result = 'win';
    } else if (state.playerScore > dealerScore) {
      result = 'win';
    } else if (state.playerScore < dealerScore) {
      result = 'lose';
    } else {
      result = 'push';
    }

    return finishGame(result);
  }

  /**
   * Double down: double bet, draw one card, auto-stand.
   * Ported from Python: BlackjackService.double_down()
   */
  function doubleDown() {
    if (state.phase !== 'playing') {
      return { error: 'Not in playing phase.' };
    }

    // Split mode
    if (state.isSplit) {
      return doubleDownSplit();
    }

    // Normal mode
    if (state.playerCards.length !== 2) {
      return { error: 'Double down is only available on first 2 cards.' };
    }

    var points = Storage.getPoints();
    if (points < state.betAmount) {
      return { error: 'Not enough points to double down.' };
    }

    // Deduct additional bet
    Storage.deductPoints(state.betAmount);
    state.betAmount *= 2;

    // Draw one card
    var newCard = state.deck.draw().toDict();
    state.playerCards.push(newCard);

    var result = calculateBlackjackScore(state.playerCards);
    state.playerScore = result.score;

    // Bust check
    if (state.playerScore > 21) {
      return finishGame('bust');
    }

    // Auto-stand (dealer turn)
    return dealerTurn();
  }

  /**
   * Double down in split mode
   */
  function doubleDownSplit() {
    var hand = state.hands[state.currentHand];
    if (hand.cards.length !== 2) {
      return { error: 'Double down is only available on first 2 cards.' };
    }

    var originalBet = Math.floor(state.betAmount / state.hands.length);
    var points = Storage.getPoints();
    if (points < originalBet) {
      return { error: 'Not enough points to double down.' };
    }

    // Deduct additional bet
    Storage.deductPoints(originalBet);
    hand.bet *= 2;
    state.betAmount += originalBet;

    // Draw one card
    var newCard = state.deck.draw().toDict();
    hand.cards.push(newCard);

    var result = calculateBlackjackScore(hand.cards);
    hand.score = result.score;
    hand.stood = true; // auto-stand after double

    return nextHandOrDealer();
  }

  /**
   * Split: divide matching cards into two hands.
   * Ported from Python: BlackjackService.split()
   */
  function split() {
    if (state.phase !== 'playing') {
      return { error: 'Not in playing phase.' };
    }
    if (state.isSplit) {
      return { error: 'Already split.' };
    }
    if (state.playerCards.length !== 2) {
      return { error: 'Split is only available on first 2 cards.' };
    }

    var v1 = getCardValueForSplit(state.playerCards[0]);
    var v2 = getCardValueForSplit(state.playerCards[1]);
    if (v1 !== v2) {
      return { error: 'Can only split cards of equal value.' };
    }

    var points = Storage.getPoints();
    var originalBet = state.betAmount;
    if (points < originalBet) {
      return { error: 'Not enough points to split.' };
    }

    // Deduct additional bet
    Storage.deductPoints(originalBet);

    // Create two hands, each getting one additional card
    var hand1Cards = [state.playerCards[0], state.deck.draw().toDict()];
    var hand2Cards = [state.playerCards[1], state.deck.draw().toDict()];

    var hand1Result = calculateBlackjackScore(hand1Cards);
    var hand2Result = calculateBlackjackScore(hand2Cards);

    state.isSplit = true;
    state.hands = [
      {
        cards: hand1Cards,
        score: hand1Result.score,
        bet: originalBet,
        stood: false,
        result: null
      },
      {
        cards: hand2Cards,
        score: hand2Result.score,
        bet: originalBet,
        stood: false,
        result: null
      }
    ];
    state.currentHand = 0;
    state.betAmount = originalBet * 2;

    return getSplitClientState();
  }

  /**
   * Get client state for split mode.
   * Ported from Python: _get_split_client_state()
   */
  function getSplitClientState() {
    var handsData = state.hands.map(function (h) {
      return {
        cards: h.cards,
        score: h.score,
        bet: h.bet,
        stood: h.stood,
        result: h.result
      };
    });

    // Determine if current hand can double
    var currentHandObj = state.hands[state.currentHand];
    var canDouble = currentHandObj && !currentHandObj.stood && currentHandObj.cards.length === 2;

    return {
      phase: 'playing',
      isSplit: true,
      hands: handsData,
      currentHand: state.currentHand,
      dealerCards: [state.dealerCards[0]], // only show first dealer card
      betAmount: state.betAmount,
      canDouble: canDouble,
      canSplit: false,
      finished: false
    };
  }

  /**
   * Move to next hand or start dealer turn.
   * Ported from Python: _next_hand_or_dealer()
   */
  function nextHandOrDealer() {
    var currentHand = state.currentHand;

    // Skip completed hands
    while (currentHand < state.hands.length) {
      var hand = state.hands[currentHand];
      if (hand.score > 21) {
        hand.stood = true;
        hand.result = 'bust';
      }
      if (!hand.stood) {
        break;
      }
      currentHand++;
    }

    state.currentHand = currentHand;

    // All hands done? Dealer turn.
    if (currentHand >= state.hands.length) {
      return dealerTurnSplit();
    }

    return getSplitClientState();
  }

  /**
   * Dealer turn for split games.
   * Ported from Python: _dealer_turn_split()
   */
  function dealerTurnSplit() {
    // Check if any valid hands remain (not busted)
    var validScores = [];
    for (var i = 0; i < state.hands.length; i++) {
      if (state.hands[i].score <= 21) {
        validScores.push(state.hands[i].score);
      }
    }

    // All hands busted: skip dealer draw
    if (validScores.length === 0) {
      return finishSplitGame();
    }

    var adjustmentFactor = getAdjustmentFactor();
    var doAdjust = shouldAdjust(adjustmentFactor) && !state.adjustmentUsed;
    var favorDealer = adjustmentFactor > 0;

    // Dealer target: highest valid player score
    var targetPlayerScore = Math.max.apply(null, validScores);

    var dealerResult = calculateBlackjackScore(state.dealerCards);
    var dealerScore = dealerResult.score;

    while (dealerScore < CONFIG.DEALER_STAND_ON) {
      if (doAdjust && state.deck.cards.length > 5) {
        var deckList = state.deck.toList();
        var favorableIdx = findFavorableCard(deckList, dealerScore, targetPlayerScore, favorDealer);

        if (favorableIdx > 0) {
          var favorableCard = deckList.splice(favorableIdx, 1)[0];
          deckList.push(favorableCard);
          state.deck = Deck.fromList(deckList, CONFIG.NUM_DECKS);
          doAdjust = false;
          state.adjustmentUsed = true;
        }
      }

      var newCard = state.deck.draw().toDict();
      state.dealerCards.push(newCard);
      dealerResult = calculateBlackjackScore(state.dealerCards);
      dealerScore = dealerResult.score;
    }

    state.dealerScore = dealerScore;

    // Determine result for each hand
    for (var j = 0; j < state.hands.length; j++) {
      var hand = state.hands[j];
      if (hand.result === 'bust') continue; // already busted

      if (dealerScore > 21) {
        hand.result = 'win';
      } else if (hand.score > dealerScore) {
        hand.result = 'win';
      } else if (hand.score < dealerScore) {
        hand.result = 'lose';
      } else {
        hand.result = 'push';
      }
    }

    return finishSplitGame();
  }

  /**
   * Finish a split game: calculate payouts per hand.
   * Ported from Python: _finish_split_game()
   */
  function finishSplitGame() {
    var totalPayout = 0;
    var totalProfit = 0;
    var results = [];

    for (var i = 0; i < state.hands.length; i++) {
      var hand = state.hands[i];
      var bet = hand.bet;
      var payout;

      if (hand.result === 'win') {
        payout = bet * 2;
      } else if (hand.result === 'push') {
        payout = bet;
      } else {
        payout = 0;
      }

      hand.payout = payout;
      totalPayout += payout;
      totalProfit += (payout - bet);
      results.push(hand.result);
    }

    // Pay out total
    if (totalPayout > 0) {
      Storage.addPoints(totalPayout);
    }

    // Determine overall result for history
    var overallResult;
    if (results.indexOf('win') !== -1) {
      overallResult = 'win';
    } else if (results.indexOf('push') !== -1) {
      overallResult = 'push';
    } else {
      overallResult = 'lose';
    }

    // Record history
    Storage.addHistory({
      result: overallResult,
      betAmount: state.betAmount,
      payout: totalPayout,
      profit: totalProfit
    });
    Storage.updateStats(overallResult, state.betAmount, totalPayout);

    state.result = overallResult;
    state.payout = totalPayout;
    state.phase = 'result';

    var handsData = state.hands.map(function (h) {
      return {
        cards: h.cards,
        score: h.score,
        bet: h.bet,
        result: h.result,
        payout: h.payout || 0
      };
    });

    return {
      phase: 'result',
      isSplit: true,
      hands: handsData,
      dealerCards: state.dealerCards,
      dealerScore: state.dealerScore,
      totalPayout: totalPayout,
      totalProfit: totalProfit,
      result: overallResult,
      finished: true
    };
  }

  /**
   * Finish a normal (non-split) game.
   * Ported from Python: _finish_game()
   */
  function finishGame(result) {
    var payout;
    if (result === 'win') {
      payout = state.betAmount * CONFIG.PAYOUTS.win;
    } else if (result === 'blackjack') {
      payout = Math.floor(state.betAmount * CONFIG.PAYOUTS.blackjack);
    } else if (result === 'push') {
      payout = state.betAmount * CONFIG.PAYOUTS.push;
    } else {
      payout = 0;
    }

    payout = Math.floor(payout);

    // Pay out
    if (payout > 0) {
      Storage.addPoints(payout);
    }

    // Record history
    var profit = payout - state.betAmount;
    Storage.addHistory({
      result: result,
      betAmount: state.betAmount,
      payout: payout,
      profit: profit
    });
    Storage.updateStats(result, state.betAmount, payout);

    state.result = result;
    state.payout = payout;
    state.phase = 'result';

    // Calculate final dealer score
    var ds = calculateBlackjackScore(state.dealerCards);
    state.dealerScore = ds.score;

    return {
      phase: 'result',
      playerCards: state.playerCards,
      dealerCards: state.dealerCards,
      playerScore: state.playerScore,
      dealerScore: state.dealerScore,
      result: result,
      payout: payout,
      finished: true,
      isSplit: false
    };
  }

  /**
   * Get current state (read-only snapshot)
   */
  function getState() {
    return {
      phase: state.phase,
      playerCards: state.playerCards.slice(),
      dealerCards: state.dealerCards.slice(),
      playerScore: state.playerScore,
      dealerScore: state.dealerScore,
      betAmount: state.betAmount,
      payout: state.payout,
      result: state.result,
      isSplit: state.isSplit,
      hands: state.hands.slice(),
      currentHand: state.currentHand
    };
  }

  /**
   * Reset state back to betting phase
   */
  function resetState() {
    state.phase = 'betting';
    state.deck = null;
    state.playerCards = [];
    state.dealerCards = [];
    state.playerScore = 0;
    state.dealerScore = 0;
    state.betAmount = 0;
    state.payout = 0;
    state.result = null;
    state.isSplit = false;
    state.hands = [];
    state.currentHand = 0;
    state.adjustmentUsed = false;
  }

  // Public API
  return {
    startGame: startGame,
    hit: hit,
    stand: stand,
    doubleDown: doubleDown,
    split: split,
    getState: getState,
    resetState: resetState
  };
})();
