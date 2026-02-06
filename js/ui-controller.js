/**
 * ui-controller.js - DOM manipulation, events, animations
 * Manages the entire game UI: betting, playing, dealer reveal, results.
 */

var UI = (function () {
  // ============================================================
  // State
  // ============================================================
  var currentDealer = null;
  var currentBet = 0;
  var displayedDealerCards = 0;
  var revealedDealerCards = 0;
  var isRevealing = false;
  var flipKey = 0;
  var gamePhase = 'betting'; // 'betting' | 'playing' | 'result'
  var isSplitMode = false;
  var splitHandsData = [];
  var splitCurrentHand = 0;

  // ============================================================
  // DOM References
  // ============================================================
  var els = {};

  function cacheDOMRefs() {
    els.pointsDisplay = document.getElementById('points-display');
    els.dealerImage = document.getElementById('dealer-image');
    els.dealerName = document.getElementById('dealer-name');
    els.dialogBubble = document.getElementById('dialog-bubble');
    els.dialogText = document.getElementById('dialog-text');
    els.dealerScoreSection = document.getElementById('dealer-score-section');
    els.dealerScoreValue = document.getElementById('dealer-score-value');
    els.dealerCardsContainer = document.getElementById('dealer-cards');
    els.resultDisplay = document.getElementById('result-display');
    els.resultText = document.getElementById('result-text');
    els.resultPayout = document.getElementById('result-payout');
    els.vsDivider = document.getElementById('vs-divider');
    els.playerSection = document.getElementById('player-section');
    els.playerCardsNormal = document.getElementById('player-cards-normal');
    els.playerScoreSection = document.getElementById('player-score-section');
    els.playerScoreValue = document.getElementById('player-score-value');
    els.splitSection = document.getElementById('split-section');
    els.controlPanel = document.getElementById('control-panel');
    els.bettingPanel = document.getElementById('betting-panel');
    els.playingPanel = document.getElementById('playing-panel');
    els.resultPanel = document.getElementById('result-panel');
    els.betAmountDisplay = document.getElementById('bet-amount-display');
    els.chipsContainer = document.getElementById('chips-container');
    els.betInfo = document.getElementById('bet-info');
    els.playingBetDisplay = document.getElementById('playing-bet-display');
    els.splitHandInfo = document.getElementById('split-hand-info');
    els.btnHit = document.getElementById('btn-hit');
    els.btnStand = document.getElementById('btn-stand');
    els.btnDouble = document.getElementById('btn-double');
    els.btnSplit = document.getElementById('btn-split');
    els.btnStartGame = document.getElementById('btn-start-game');
    els.btnClearBet = document.getElementById('btn-clear-bet');
    els.btnAllIn = document.getElementById('btn-all-in');
    els.statsBtn = document.getElementById('stats-btn');
    els.statsModal = document.getElementById('stats-modal');
    els.statsContent = document.getElementById('stats-content');
    els.statsClose = document.getElementById('stats-close');
  }

  // ============================================================
  // Initialization
  // ============================================================
  function init() {
    cacheDOMRefs();
    setupDealer();
    setupEventListeners();
    updatePointsDisplay();
    showBettingPhase();
    renderChips();
  }

  function setupDealer() {
    // Try to restore saved dealer, otherwise pick random
    var savedId = Storage.getSavedDealerId();
    currentDealer = null;
    if (savedId) {
      for (var i = 0; i < DEALERS.length; i++) {
        if (DEALERS[i].id === savedId) {
          currentDealer = DEALERS[i];
          break;
        }
      }
    }
    if (!currentDealer) {
      currentDealer = getRandomDealer();
      Storage.saveDealerId(currentDealer.id);
    }

    // Set dealer image
    els.dealerImage.src = currentDealer.image;
    els.dealerImage.alt = currentDealer.name;
    els.dealerName.textContent = currentDealer.name;

    // Show welcome dialog
    showDialog('welcome');
  }

  function setupEventListeners() {
    els.btnStartGame.addEventListener('click', onStartGame);
    els.btnClearBet.addEventListener('click', onClearBet);
    els.btnAllIn.addEventListener('click', onAllIn);
    els.btnHit.addEventListener('click', onHit);
    els.btnStand.addEventListener('click', onStand);
    els.btnDouble.addEventListener('click', onDouble);
    els.btnSplit.addEventListener('click', onSplit);

    // Stats modal
    els.statsBtn.addEventListener('click', function () {
      showStatsModal();
    });
    els.statsClose.addEventListener('click', function () {
      els.statsModal.classList.add('hidden');
    });
    els.statsModal.addEventListener('click', function (e) {
      if (e.target === els.statsModal) {
        els.statsModal.classList.add('hidden');
      }
    });

    // Dealer change on click
    els.dealerImage.addEventListener('click', function () {
      if (gamePhase !== 'betting') return;
      var idx = DEALERS.indexOf(currentDealer);
      currentDealer = DEALERS[(idx + 1) % DEALERS.length];
      Storage.saveDealerId(currentDealer.id);
      els.dealerImage.src = currentDealer.image;
      els.dealerImage.alt = currentDealer.name;
      els.dealerName.textContent = currentDealer.name;
      showDialog('welcome');
    });
  }

  // ============================================================
  // Points & Chips
  // ============================================================
  function updatePointsDisplay() {
    els.pointsDisplay.textContent = formatNumber(Storage.getPoints()) + ' P';
  }

  function renderChips() {
    var points = Storage.getPoints();
    var chipValues = generateChipValues(points);
    els.chipsContainer.innerHTML = '';

    var chipColors = [
      'chip-red', 'chip-blue', 'chip-green',
      'chip-purple', 'chip-gold', 'chip-pink'
    ];

    for (var i = 0; i < chipValues.length; i++) {
      var btn = document.createElement('button');
      btn.className = 'chip ' + chipColors[i % chipColors.length];
      btn.textContent = formatChipLabel(chipValues[i]);
      btn.dataset.value = chipValues[i];
      btn.addEventListener('click', (function (val) {
        return function () {
          addChip(val);
        };
      })(chipValues[i]));
      els.chipsContainer.appendChild(btn);
    }

    // Update bet info
    var minBet = chipValues.length > 0 ? chipValues[0] : CONFIG.MIN_BET;
    els.betInfo.textContent = 'Min ' + formatNumber(minBet) + ' | Balance ' + formatNumber(points) + ' P';

    // Set initial bet to min chip
    if (currentBet === 0 || currentBet < minBet) {
      currentBet = minBet;
    }
    if (currentBet > points) {
      currentBet = points;
    }
    updateBetDisplay();
  }

  function addChip(value) {
    var points = Storage.getPoints();
    var newBet = currentBet + value;
    if (newBet <= points) {
      currentBet = newBet;
      updateBetDisplay();
    }
  }

  function updateBetDisplay() {
    els.betAmountDisplay.textContent = formatNumber(currentBet);
    // Enable/disable start button
    var points = Storage.getPoints();
    els.btnStartGame.disabled = (currentBet < CONFIG.MIN_BET || currentBet > points);
  }

  // ============================================================
  // Dialog
  // ============================================================
  function showDialog(type) {
    var text = getRandomDialog(currentDealer, type);
    if (text) {
      els.dialogText.textContent = text;
      els.dialogBubble.classList.remove('hidden');
    }
  }

  // ============================================================
  // Phase management
  // ============================================================
  function showBettingPhase() {
    gamePhase = 'betting';
    isSplitMode = false;
    splitHandsData = [];
    splitCurrentHand = 0;

    els.bettingPanel.classList.remove('hidden');
    els.playingPanel.classList.add('hidden');
    els.resultPanel.classList.add('hidden');

    // Reset card areas
    els.dealerCardsContainer.innerHTML = '';
    els.playerCardsNormal.innerHTML = '';
    els.splitSection.classList.add('hidden');
    els.splitSection.innerHTML = '';
    els.playerCardsNormal.classList.remove('hidden');
    els.playerScoreSection.classList.add('hidden');
    els.dealerScoreSection.classList.add('hidden');
    els.resultDisplay.classList.add('hidden');
    els.vsDivider.classList.add('hidden');

    displayedDealerCards = 0;
    revealedDealerCards = 0;
    isRevealing = false;
    flipKey = 0;

    updatePointsDisplay();
    renderChips();
    showDialog('welcome');
  }

  function showPlayingPhase(gameResult) {
    gamePhase = 'playing';

    els.bettingPanel.classList.add('hidden');
    els.playingPanel.classList.remove('hidden');
    els.resultPanel.classList.add('hidden');
    els.vsDivider.classList.remove('hidden');

    els.playingBetDisplay.textContent = formatNumber(gameResult.betAmount);
    els.splitHandInfo.textContent = '';

    // Show player cards
    if (gameResult.isSplit) {
      showSplitHands(gameResult);
    } else {
      els.splitSection.classList.add('hidden');
      els.playerCardsNormal.classList.remove('hidden');
      renderPlayerCards(gameResult.playerCards);
      els.playerScoreSection.classList.remove('hidden');
      els.playerScoreValue.textContent = gameResult.playerScore;
    }

    // Show dealer cards (2 cards, first revealed)
    displayedDealerCards = 2;
    revealedDealerCards = 1;
    renderDealerCards(gameResult.dealerCards, displayedDealerCards, revealedDealerCards);

    // Update buttons
    updatePlayingButtons(gameResult);
  }

  function showResultPhase() {
    gamePhase = 'result';

    els.bettingPanel.classList.add('hidden');
    els.playingPanel.classList.add('hidden');
    els.resultPanel.classList.remove('hidden');
  }

  // ============================================================
  // Card rendering
  // ============================================================
  function renderPlayerCards(cards) {
    els.playerCardsNormal.innerHTML = '';
    for (var i = 0; i < cards.length; i++) {
      var cardEl = createCardElement(cards[i], false, i);
      cardEl.style.animation = 'dealCard 0.3s ease-out ' + (i * 0.1) + 's both';
      els.playerCardsNormal.appendChild(cardEl);
    }
  }

  function renderDealerCards(allCards, displayCount, revealCount) {
    els.dealerCardsContainer.innerHTML = '';
    var count = Math.min(displayCount, allCards.length);
    for (var i = 0; i < count; i++) {
      var isRevealed = i < revealCount;
      var card = allCards[i];
      var cardEl = createCardElement(card, !isRevealed, i);

      // Initial deal animation for first 2 cards
      if (i < 2) {
        cardEl.style.animation = 'dealCard 0.3s ease-out ' + (i * 0.1) + 's both';
      }

      els.dealerCardsContainer.appendChild(cardEl);
    }
  }

  function createCardElement(card, faceDown, index) {
    var div = document.createElement('div');
    div.className = 'game-card';
    div.dataset.index = index;

    var img = document.createElement('img');
    if (faceDown) {
      img.src = CONFIG.ASSETS.CARD_BACK;
      img.alt = 'Hidden card';
    } else {
      img.src = getCardImagePath(card);
      img.alt = card.suit + ' ' + card.value;
    }
    img.className = 'card-img';

    div.appendChild(img);
    return div;
  }

  // ============================================================
  // Split hand rendering
  // ============================================================
  function showSplitHands(gameResult) {
    isSplitMode = true;
    splitHandsData = gameResult.hands;
    splitCurrentHand = gameResult.currentHand !== undefined ? gameResult.currentHand : 0;

    els.playerCardsNormal.classList.add('hidden');
    els.playerScoreSection.classList.add('hidden');
    els.splitSection.classList.remove('hidden');
    els.splitSection.innerHTML = '';

    for (var h = 0; h < gameResult.hands.length; h++) {
      var hand = gameResult.hands[h];
      var handDiv = document.createElement('div');
      handDiv.className = 'split-hand' + (!gameResult.finished && splitCurrentHand === h ? ' active-hand' : '');

      // Hand label
      var label = document.createElement('div');
      label.className = 'split-hand-label';
      label.textContent = 'Hand ' + (h + 1);
      if (!gameResult.finished && splitCurrentHand === h) {
        var arrow = document.createElement('span');
        arrow.className = 'active-arrow';
        arrow.textContent = ' \u25C0';
        label.appendChild(arrow);
      }
      handDiv.appendChild(label);

      // Cards
      var cardsDiv = document.createElement('div');
      cardsDiv.className = 'split-cards';
      for (var c = 0; c < hand.cards.length; c++) {
        var cardEl = createCardElement(hand.cards[c], false, c);
        cardEl.classList.add('split-card');
        cardsDiv.appendChild(cardEl);
      }
      handDiv.appendChild(cardsDiv);

      // Score
      var scoreDiv = document.createElement('div');
      scoreDiv.className = 'split-score';
      scoreDiv.textContent = hand.score;
      handDiv.appendChild(scoreDiv);

      // Result (if finished)
      if (gameResult.finished && hand.result) {
        var resultDiv = document.createElement('div');
        resultDiv.className = 'split-result ' + getResultClass(hand.result);
        resultDiv.textContent = getResultLabel(hand.result);
        if (hand.payout > 0) {
          resultDiv.textContent += ' +' + formatNumber(hand.payout);
        }
        handDiv.appendChild(resultDiv);
      }

      els.splitSection.appendChild(handDiv);
    }

    // Update split hand info
    if (!gameResult.finished) {
      els.splitHandInfo.textContent = '(Hand ' + (splitCurrentHand + 1) + '/' + gameResult.hands.length + ')';
    } else {
      els.splitHandInfo.textContent = '';
    }
  }

  // ============================================================
  // Playing buttons state
  // ============================================================
  function updatePlayingButtons(gameResult) {
    var canDouble = gameResult.canDouble !== undefined ? gameResult.canDouble : false;
    var canSplitAction = gameResult.canSplit !== undefined ? gameResult.canSplit : false;

    // In split mode, check current hand for double eligibility
    if (gameResult.isSplit && gameResult.hands) {
      var currentHandObj = gameResult.hands[gameResult.currentHand || 0];
      if (currentHandObj) {
        canDouble = !currentHandObj.stood && currentHandObj.cards.length === 2;
        // Check points for double
        var originalBet = Math.floor(gameResult.betAmount / gameResult.hands.length);
        if (Storage.getPoints() < originalBet) canDouble = false;
      }
    } else if (!gameResult.isSplit) {
      // Normal mode: can double only on first 2 cards
      if (gameResult.playerCards && gameResult.playerCards.length === 2) {
        canDouble = Storage.getPoints() >= gameResult.betAmount;
      } else {
        canDouble = false;
      }
    }

    els.btnDouble.classList.toggle('hidden', !canDouble);
    els.btnSplit.classList.toggle('hidden', !canSplitAction);

    // Check points for split
    if (canSplitAction && Storage.getPoints() < gameResult.betAmount) {
      els.btnSplit.disabled = true;
    } else {
      els.btnSplit.disabled = false;
    }

    els.btnHit.disabled = false;
    els.btnStand.disabled = false;
  }

  // ============================================================
  // Dealer card reveal animation
  // Ported from the React startDealerReveal callback
  // ============================================================
  function startDealerReveal(dealerCards, gameResult) {
    isRevealing = true;
    els.resultDisplay.classList.add('hidden');
    els.dealerScoreSection.classList.add('hidden');

    // Current state: 2 displayed, 1 revealed
    var displayed = 2;
    var revealed = 1;
    var sequence = [];

    // Step 1: Flip the second card (reveal it)
    sequence.push(function () {
      revealed = 2;
      revealedDealerCards = 2;
      renderDealerCards(dealerCards, displayed, revealed);
      // Add flip animation to second card
      var cards = els.dealerCardsContainer.querySelectorAll('.game-card');
      if (cards[1]) {
        cards[1].classList.add('animate-flip');
      }
    });

    // Step 2+: For each additional card (index 2+), place face-down then flip
    for (var i = 2; i < dealerCards.length; i++) {
      // Place card face-down
      (function (idx) {
        sequence.push(function () {
          displayed = idx + 1;
          displayedDealerCards = idx + 1;
          renderDealerCards(dealerCards, displayed, revealed);
          // New card animation
          var cards = els.dealerCardsContainer.querySelectorAll('.game-card');
          if (cards[idx]) {
            cards[idx].classList.add('animate-deal-new');
          }
        });
      })(i);

      // Flip that card
      (function (idx) {
        sequence.push(function () {
          revealed = idx + 1;
          revealedDealerCards = idx + 1;
          renderDealerCards(dealerCards, displayed, revealed);
          var cards = els.dealerCardsContainer.querySelectorAll('.game-card');
          if (cards[idx]) {
            cards[idx].classList.add('animate-flip');
          }
        });
      })(i);
    }

    // Execute sequence with delays
    var step = 0;
    function runNext() {
      if (step < sequence.length) {
        sequence[step]();
        step++;
        setTimeout(runNext, CONFIG.ANIMATION.REVEAL_STEP);
      } else {
        // All cards revealed - show result
        setTimeout(function () {
          isRevealing = false;
          showFinalResult(gameResult);
        }, CONFIG.ANIMATION.REVEAL_FINAL_DELAY);
      }
    }

    setTimeout(runNext, 300);
  }

  function showFinalResult(gameResult) {
    // Show dealer score
    els.dealerScoreSection.classList.remove('hidden');
    els.dealerScoreValue.textContent = gameResult.dealerScore;

    // Show result banner
    if (gameResult.isSplit) {
      showSplitResult(gameResult);
    } else {
      els.resultDisplay.classList.remove('hidden');
      els.resultText.className = 'result-text ' + getResultClass(gameResult.result);
      els.resultText.textContent = getResultLabel(gameResult.result);

      if (gameResult.payout > 0) {
        els.resultPayout.classList.remove('hidden');
        els.resultPayout.textContent = '+' + formatNumber(gameResult.payout) + ' P';
      } else {
        els.resultPayout.classList.add('hidden');
      }
    }

    // Show dialog
    if (gameResult.result) {
      showDialog(gameResult.result);
    }

    // Update points
    updatePointsDisplay();

    // Show result panel
    showResultPhase();

    // Auto-transition to betting after 2s
    setTimeout(function () {
      showBettingPhase();
    }, CONFIG.ANIMATION.RESULT_DISPLAY);
  }

  function showSplitResult(gameResult) {
    // Update split hands display with results
    showSplitHands(gameResult);

    els.resultDisplay.classList.remove('hidden');
    els.resultText.className = 'result-text result-split';
    els.resultText.textContent = 'Split Result';

    if (gameResult.totalPayout > 0) {
      els.resultPayout.classList.remove('hidden');
      els.resultPayout.textContent = 'Total +' + formatNumber(gameResult.totalPayout) + ' P';
    } else {
      els.resultPayout.classList.add('hidden');
    }

    // Determine dialog type
    var dialogType = (gameResult.totalProfit > 0) ? 'win' : 'lose';
    showDialog(dialogType);
  }

  // ============================================================
  // Result helpers
  // ============================================================
  function getResultLabel(result) {
    switch (result) {
      case 'win': return 'WIN!';
      case 'blackjack': return 'BLACKJACK!';
      case 'lose': return 'LOSE';
      case 'bust': return 'BUST!';
      case 'push': return 'PUSH';
      default: return result;
    }
  }

  function getResultClass(result) {
    switch (result) {
      case 'win':
      case 'blackjack':
        return 'result-win';
      case 'lose':
      case 'bust':
        return 'result-lose';
      case 'push':
        return 'result-push';
      default:
        return '';
    }
  }

  // ============================================================
  // Event handlers
  // ============================================================
  function disableActions() {
    els.btnHit.disabled = true;
    els.btnStand.disabled = true;
    els.btnDouble.disabled = true;
    els.btnSplit.disabled = true;
  }

  function onStartGame() {
    if (currentBet < CONFIG.MIN_BET) return;
    if (currentBet > Storage.getPoints()) return;

    var result = GameEngine.startGame(currentBet);
    if (result.error) {
      showToast(result.error);
      return;
    }

    updatePointsDisplay();

    if (result.finished) {
      // Natural blackjack: show cards then reveal
      showPlayingPhase(result);
      // Immediately start dealer reveal
      startDealerReveal(result.dealerCards, result);
    } else {
      showPlayingPhase(result);
    }
  }

  function onClearBet() {
    var points = Storage.getPoints();
    var chipValues = generateChipValues(points);
    currentBet = chipValues.length > 0 ? chipValues[0] : CONFIG.MIN_BET;
    if (currentBet > points) currentBet = points;
    updateBetDisplay();
  }

  function onAllIn() {
    currentBet = Storage.getPoints();
    updateBetDisplay();
  }

  function onHit() {
    disableActions();
    var result = GameEngine.hit();
    if (result.error) {
      showToast(result.error);
      enableActionsFromResult(result);
      return;
    }

    if (result.isSplit) {
      handleSplitResult(result);
    } else {
      // Update player cards
      renderPlayerCards(result.playerCards);
      els.playerScoreValue.textContent = result.playerScore;

      if (result.finished) {
        updatePointsDisplay();
        if (result.result === 'bust') {
          // Show bust immediately (no dealer reveal needed)
          showDialog('bust');
          showBustResult(result);
        } else {
          startDealerReveal(result.dealerCards, result);
        }
      } else {
        updatePlayingButtons(result);
      }
    }
  }

  function onStand() {
    disableActions();
    var result = GameEngine.stand();
    if (result.error) {
      showToast(result.error);
      return;
    }

    if (result.isSplit) {
      handleSplitResult(result);
    } else {
      // Dealer turn result - reveal cards
      startDealerReveal(result.dealerCards, result);
    }
  }

  function onDouble() {
    disableActions();
    var result = GameEngine.doubleDown();
    if (result.error) {
      showToast(result.error);
      enableActionsFromResult(GameEngine.getState());
      return;
    }

    updatePointsDisplay();

    if (result.isSplit) {
      handleSplitResult(result);
    } else {
      // Update player cards
      renderPlayerCards(result.playerCards);
      els.playerScoreValue.textContent = result.playerScore;
      els.playingBetDisplay.textContent = formatNumber(result.betAmount || GameEngine.getState().betAmount);

      if (result.finished) {
        if (result.result === 'bust') {
          showDialog('bust');
          showBustResult(result);
        } else {
          startDealerReveal(result.dealerCards, result);
        }
      }
    }
  }

  function onSplit() {
    disableActions();
    var result = GameEngine.split();
    if (result.error) {
      showToast(result.error);
      enableActionsFromResult(GameEngine.getState());
      return;
    }

    updatePointsDisplay();
    showSplitHands(result);
    els.playingBetDisplay.textContent = formatNumber(result.betAmount);
    updatePlayingButtons(result);
  }

  // ============================================================
  // Split result handling
  // ============================================================
  function handleSplitResult(result) {
    if (result.finished) {
      // All hands done, dealer has played
      updatePointsDisplay();
      // Show all dealer cards
      displayedDealerCards = result.dealerCards.length;
      revealedDealerCards = result.dealerCards.length;
      renderDealerCards(result.dealerCards, displayedDealerCards, revealedDealerCards);

      // Show dealer score
      els.dealerScoreSection.classList.remove('hidden');
      els.dealerScoreValue.textContent = result.dealerScore;

      showFinalResult(result);
    } else {
      // Still playing split hands
      showSplitHands(result);
      els.playingBetDisplay.textContent = formatNumber(result.betAmount);
      updatePlayingButtons(result);
    }
  }

  // ============================================================
  // Bust display (no dealer reveal needed)
  // ============================================================
  function showBustResult(gameResult) {
    els.resultDisplay.classList.remove('hidden');
    els.resultText.className = 'result-text result-lose';
    els.resultText.textContent = 'BUST!';
    els.resultPayout.classList.add('hidden');

    updatePointsDisplay();
    showResultPhase();

    setTimeout(function () {
      showBettingPhase();
    }, CONFIG.ANIMATION.RESULT_DISPLAY);
  }

  function enableActionsFromResult(result) {
    if (result && !result.finished) {
      els.btnHit.disabled = false;
      els.btnStand.disabled = false;
    }
  }

  // ============================================================
  // Toast notification
  // ============================================================
  function showToast(message) {
    var toast = document.getElementById('toast');
    var toastText = document.getElementById('toast-text');
    toastText.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.add('toast-show');
    setTimeout(function () {
      toast.classList.remove('toast-show');
      toast.classList.add('hidden');
    }, 3000);
  }

  // ============================================================
  // Stats modal
  // ============================================================
  function showStatsModal() {
    var stats = Storage.getStats();
    var winRate = Storage.getCurrentWinRate();
    var totalGames = stats.totalGames || 0;
    var netProfit = stats.totalPayout - stats.totalBet;

    var html = '<div class="stats-grid">'
      + '<div class="stat-item"><span class="stat-label">Total Games</span><span class="stat-value">' + totalGames + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Wins</span><span class="stat-value stat-win">' + stats.wins + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Losses</span><span class="stat-value stat-lose">' + stats.losses + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Pushes</span><span class="stat-value">' + stats.pushes + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Blackjacks</span><span class="stat-value stat-bj">' + stats.blackjacks + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Win Rate</span><span class="stat-value">' + winRate + '%</span></div>'
      + '<div class="stat-item"><span class="stat-label">Total Bet</span><span class="stat-value">' + formatNumber(stats.totalBet) + '</span></div>'
      + '<div class="stat-item"><span class="stat-label">Net Profit</span><span class="stat-value ' + (netProfit >= 0 ? 'stat-win' : 'stat-lose') + '">' + (netProfit >= 0 ? '+' : '') + formatNumber(netProfit) + '</span></div>'
      + '</div>';

    els.statsContent.innerHTML = html;
    els.statsModal.classList.remove('hidden');
  }

  // Public API
  return {
    init: init
  };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
  UI.init();
});
