/**
 * data.js - Dealer data, dialogs, and static content
 * All dealer personalities and dialog strings are in English.
 */

var DEALERS = [
  {
    id: 'dealer_1',
    name: 'Scarlett',
    image: 'assets/dealers/dealer_9d9a5134.webp',
    dialogs: {
      welcome: [
        "Welcome to my table! Ready to test your luck?",
        "Take a seat, darling. Let's play some Blackjack!",
        "Hello there! Feeling lucky today?"
      ],
      win: [
        "Well played! You got me this time.",
        "Impressive hand! The chips are yours.",
        "Congratulations! Lady Luck smiles on you."
      ],
      lose: [
        "Better luck next time, sweetheart.",
        "The house wins this round. Try again?",
        "Oh, too bad! Maybe the next hand will be different."
      ],
      bust: [
        "Oops! Over 21... that's a bust!",
        "Went a little too far there, didn't you?",
        "Busted! Sometimes you have to know when to stop."
      ],
      push: [
        "A tie! We'll call that one even.",
        "Push! Nobody wins, nobody loses.",
        "Dead heat! Your bet is returned."
      ],
      blackjack: [
        "Blackjack! What a beautiful hand!",
        "21 on the nose! That's a natural!",
        "A perfect Blackjack! Well done!"
      ]
    }
  },
  {
    id: 'dealer_2',
    name: 'Vincent',
    image: 'assets/dealers/dealer_38f15cb8.webp',
    dialogs: {
      welcome: [
        "Step right up. The cards are waiting.",
        "Good to see you. Shall we begin?",
        "Welcome. I hope you brought your A-game."
      ],
      win: [
        "You beat me fair and square. Well done.",
        "A solid win. Respect.",
        "You've got sharp instincts. Nice hand."
      ],
      lose: [
        "The house prevails. Care for another round?",
        "Not your hand. Don't worry, the tide always turns.",
        "Tough break. The cards weren't in your favor."
      ],
      bust: [
        "Over 21. The risk didn't pay off this time.",
        "Bust. A bold strategy, but it cost you.",
        "Too many cards. Know your limits."
      ],
      push: [
        "A draw. Evenly matched this round.",
        "Push. Your bet comes back to you.",
        "Neither of us wins. Let's go again."
      ],
      blackjack: [
        "Blackjack! You've hit the jackpot!",
        "A natural 21. I tip my hat to you.",
        "Blackjack! That's as good as it gets."
      ]
    }
  },
  {
    id: 'dealer_3',
    name: 'Luna',
    image: 'assets/dealers/dealer_a4f3294f.webp',
    dialogs: {
      welcome: [
        "Hey! Ready for some fun? Let's deal!",
        "Welcome to the table! I've got a good feeling about this!",
        "Oh, a new challenger! Let's see what you've got!"
      ],
      win: [
        "Wow, you crushed it! Great play!",
        "You're on fire! Keep it going!",
        "Amazing hand! The chips are all yours!"
      ],
      lose: [
        "Aww, so close! Maybe next time!",
        "Don't give up! The cards will turn around!",
        "Tough one! But hey, that's Blackjack!"
      ],
      bust: [
        "Oh no, bust! That was a risky move!",
        "Over 21! Sometimes the gamble doesn't pay off!",
        "Busted! But I admire your courage!"
      ],
      push: [
        "A tie! How exciting! Let's do it again!",
        "Push! We're perfectly matched!",
        "Dead even! The suspense continues!"
      ],
      blackjack: [
        "BLACKJACK! Oh my gosh, that's incredible!",
        "A natural 21! You're absolutely killing it!",
        "Blackjack! I can't believe it! Amazing!"
      ]
    }
  }
];

// Get a random dealer
function getRandomDealer() {
  return DEALERS[Math.floor(Math.random() * DEALERS.length)];
}

// Get a random dialog from a dealer for a given type
function getRandomDialog(dealer, dialogType) {
  if (!dealer || !dealer.dialogs || !dealer.dialogs[dialogType]) return '';
  var dialogs = dealer.dialogs[dialogType];
  if (dialogs.length === 0) return '';
  return dialogs[Math.floor(Math.random() * dialogs.length)];
}
