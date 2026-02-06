# Backend Reference

## Source Files
- `backend/apps/games/services/blackjack.py` - Main game service (991 lines)
- `backend/apps/games/services/base.py` - Card/Deck/Score utilities (110 lines)

## Key Classes and Functions

### base.py

#### Card
- `SUITS = ['spade', 'heart', 'diamond', 'club']`
- `VALUES = ['1', '2', ..., '10', 'j', 'q', 'k']`
- Note: Ace is represented as `'1'`, not `'A'`

#### Deck
- Multi-deck support (default 6 decks = 312 cards)
- Fisher-Yates shuffle using `secrets` module
- `draw()` pops from end of list

#### calculate_blackjack_score(cards)
- J/Q/K = 10 points
- Ace = 11 (reduced to 1 if bust)
- Returns `(score, soft_hand_boolean)`

#### is_blackjack(cards)
- True if exactly 2 cards totaling 21

### blackjack.py

#### BlackjackService.start_game()
1. Validate bet amount
2. Deduct points
3. Create 6-deck shuffle
4. Deal 2 cards each
5. Check natural blackjack (immediate finish)
6. Return game state

#### BlackjackService.hit()
- Draw one card
- Check bust (>21)
- Supports split mode

#### BlackjackService.stand()
- Trigger dealer turn
- Dealer draws until >= 17
- Win rate adjustment applied during dealer draw
- Determine result: win/lose/push

#### BlackjackService.double_down()
- Double the bet
- Draw exactly one card
- Auto-stand (triggers dealer turn)
- Available only on first 2 cards

#### BlackjackService.split()
- Split matching cards into 2 hands
- Each hand gets one additional card
- Requires additional bet equal to original
- Play hand 1 fully, then hand 2

#### Win Rate Adjustment System
- `_get_adjustment_factor()`: Compare current win rate to target (45%)
- `_should_adjust()`: Probabilistic decision (max 70% probability)
- `_find_favorable_card()`: Search deck for advantageous card
  - favor_dealer=true: find card giving dealer 17-21 beating player
  - favor_dealer=false: find card causing dealer bust
- Applied at most once per game during dealer draw phase

## Payouts
| Result | Multiplier |
|--------|-----------|
| Win | 2.0x |
| Blackjack | 2.5x |
| Push | 1.0x (refund) |
| Lose | 0 |
| Bust | 0 |
