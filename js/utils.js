/**
 * utils.js - Card, Deck, shuffle, and blackjack score calculation
 * Ported faithfully from Python backend (base.py).
 */

// ============================================================
// Card class
// ============================================================
function Card(suit, value) {
  this.suit = suit;
  this.value = value;
}

Card.prototype.toDict = function () {
  return { suit: this.suit, value: this.value };
};

Card.fromDict = function (data) {
  return new Card(data.suit, data.value);
};

Card.prototype.toString = function () {
  return this.suit + '-' + this.value;
};

// ============================================================
// Deck class - uses Fisher-Yates shuffle with crypto.getRandomValues
// ============================================================
function Deck(numDecks) {
  this.numDecks = numDecks || 1;
  this.cards = [];
  this._createDeck();
}

Deck.prototype._createDeck = function () {
  this.cards = [];
  for (var d = 0; d < this.numDecks; d++) {
    for (var s = 0; s < CONFIG.SUITS.length; s++) {
      for (var v = 0; v < CONFIG.VALUES.length; v++) {
        this.cards.push(new Card(CONFIG.SUITS[s], CONFIG.VALUES[v]));
      }
    }
  }
};

// Cryptographically secure random integer in [0, max)
function secureRandBelow(max) {
  if (max <= 0) return 0;
  var arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] % max;
}

// Fisher-Yates shuffle using secure randomness
Deck.prototype.shuffle = function () {
  for (var i = this.cards.length - 1; i > 0; i--) {
    var j = secureRandBelow(i + 1);
    var temp = this.cards[i];
    this.cards[i] = this.cards[j];
    this.cards[j] = temp;
  }
};

// Draw a card from the top (end) of the deck
Deck.prototype.draw = function () {
  if (this.cards.length === 0) {
    throw new Error('Deck is empty');
  }
  return this.cards.pop();
};

// Serialize deck to array of plain objects
Deck.prototype.toList = function () {
  return this.cards.map(function (c) {
    return c.toDict();
  });
};

// Deserialize deck from array of plain objects
Deck.fromList = function (cardsData, numDecks) {
  var deck = new Deck(0); // create empty
  deck.numDecks = numDecks || 1;
  deck.cards = cardsData.map(function (d) {
    return Card.fromDict(d);
  });
  return deck;
};

Deck.prototype.length = function () {
  return this.cards.length;
};

// ============================================================
// Blackjack score calculation
// Ported from Python: calculate_blackjack_score()
// Returns: { score: number, soft: boolean }
// ============================================================
function calculateBlackjackScore(cards) {
  var score = 0;
  var aces = 0;

  for (var i = 0; i < cards.length; i++) {
    var value = cards[i].value;
    if (value === 'j' || value === 'q' || value === 'k') {
      score += 10;
    } else if (value === '1') {
      // Ace
      aces++;
      score += 11;
    } else {
      score += parseInt(value, 10);
    }
  }

  // Ace adjustment to prevent bust
  var soft = aces > 0 && score <= 21;
  while (score > 21 && aces > 0) {
    score -= 10;
    aces--;
  }

  return { score: score, soft: soft };
}

// ============================================================
// Check for natural blackjack (first 2 cards = 21)
// Ported from Python: is_blackjack()
// ============================================================
function isBlackjack(cards) {
  if (cards.length !== 2) return false;
  return calculateBlackjackScore(cards).score === 21;
}

// ============================================================
// Get card value for split comparison
// 10, J, Q, K all count as 10
// Ported from Python: _get_card_value_for_split()
// ============================================================
function getCardValueForSplit(card) {
  var value = card.value;
  if (value === 'j' || value === 'q' || value === 'k' || value === '10') {
    return 10;
  } else if (value === '1') {
    return 1;
  } else {
    return parseInt(value, 10);
  }
}

// ============================================================
// Format number with commas
// ============================================================
function formatNumber(n) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// ============================================================
// Get card image path
// ============================================================
function getCardImagePath(card) {
  return CONFIG.ASSETS.CARD_PATH + 'card-' + card.suit + '-' + card.value + '.png';
}

// ============================================================
// Generate dynamic chip values based on points
// Ported from the frontend generateChipValues function
// ============================================================
function generateChipValues(points) {
  // Minimum chip: 1% of points, floored to significant digit, min 100
  var minChip = Math.floor(points / 100);
  minChip = floorToSignificant(minChip);
  minChip = Math.max(minChip, 100);

  // Maximum chip: 50% of points, floored to significant digit
  var maxChip = Math.floor(points / 2);
  maxChip = floorToSignificant(maxChip);
  if (maxChip < minChip) maxChip = minChip;

  var chips = [];
  var current = minChip;
  while (current <= maxChip) {
    chips.push(current);
    var magnitude = Math.pow(10, Math.floor(Math.log10(current)));
    var firstDigit = Math.floor(current / magnitude);
    var next;
    if (firstDigit === 1) {
      next = 2 * magnitude;
    } else if (firstDigit === 2) {
      next = 5 * magnitude;
    } else {
      next = 10 * magnitude;
    }
    current = next;
  }
  return chips.slice(0, 6);
}

// Floor to significant digit (keep only first digit)
// e.g., 2341 -> 2000, 567 -> 500, 89 -> 80
function floorToSignificant(value) {
  if (value < 10) return value;
  var magnitude = Math.pow(10, String(value).length - 1);
  return Math.floor(value / magnitude) * magnitude;
}

// ============================================================
// Format chip label for display
// ============================================================
function formatChipLabel(val) {
  if (val >= 1000000) return (val / 1000000) + 'M';
  if (val >= 1000) return (val / 1000) + 'K';
  return val.toString();
}
