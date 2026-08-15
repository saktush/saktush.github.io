# Game Rules Alignment Design

## Goal

Bring the Sprint Simulator mechanics back into agreement with the rules shown at the start of the game, while preserving the fixed day-nine scope choice and day-ten release choice.

## Scope

- Time must never increase after a player action.
- A run ends when any meter is still at zero after all effects of the chosen answer, including the AI outcome, have been applied.
- Every option marked with ↯ must produce a later debt card during the same run.
- A returned debt card must be visibly identified as the consequence of an earlier quick decision.
- The final rank must use the visible sum of time, focus, and trust, with no hidden early-release deduction.
- Early release copy must state that it is available from day five and that skipped days cost focus and trust.
- The existing “last day” wording in the top-rank ending remains unchanged.
- The availability of AI advice is outside this change.

## Design

### Time invariant

Change the `nightrelease` quick-release option from a positive time delta to a negative time delta. Add a data-level invariant test requiring every option in scripted, regular, and debt cards to contain a finite, strictly negative `t` cost. The engine continues to clamp meters to their valid ranges.

### End-of-answer loss rule

Keep the current atomic answer resolution: the option cost and any completed AI-advice outcome are both applied before the next-day transition checks for a zero meter. Rewrite the start rule in Russian and English so it explicitly says that a sprint ends when a meter is at zero after all effects of the answer have been applied.

### Guaranteed quick-fix consequences

Each card carries a `stakes` weight (1 routine, 2 pressure, 3 crisis). The seven-card deck is dealt as:

- Days 2–7: six cards drawn from the pool and sorted by ascending `stakes`, so a sprint escalates rather than arriving in an arbitrary order. The sort is stable, so equal-stakes cards keep their shuffled order.
- Day 8: one card drawn separately from those with no ↯ option and `stakes >= 2`. A quick fix taken on the last drawn day would have nowhere left to return, and the stakes floor keeps the deck from trailing off.

`insertDebt` replaces one later random card with a unique debt card, preserving the ten-day sprint and the fixed day-nine/day-ten cards. It lands two days out so the cause is out of sight by the time it returns; on day seven the next day is the only room left, so it lands there instead. Debt cards render a localized badge (“↯ Вернулось быстрое решение” / “↯ The quick fix came back”).

Because two existing ↯ choices are not numerically the cheapest options on their cards, the rule copy describes ↯ as a decision that comes back rather than promising that it always saves the most time immediately.

### Rank and early release

Remove the hidden deduction for unplayed days from `finish`. A successful run's score is exactly `time + focus + trust`, matching both the visible meters and the start rule.

Skipped days are instead charged to the time meter *visibly*, at roughly a day's share of the budget, so the score stays the plain sum the rules promise while unplayed days stop being free points. Order matters in `finish`: the focus and trust penalties are applied first and can end the run, then the loss check runs, and only then is time charged — so an early release can never report that the deadline arrived first when the player just shipped.

Early release remains unavailable before day five. Its copy states what the move means rather than restating the unlock day or the penalty numbers, both of which the engine owns and the button's cost chips already display.

## Tests

Add a permanent test suite using only Node's built-in `node:test`, `assert`, `fs`, and `vm` modules. It will load the real game data and engine without adding package dependencies.

The suite will verify:

- every option has a finite, strictly negative time cost;
- all scripted variants have the required structure and exactly one scope choice;
- every drawn card carries a `stakes` weight;
- the dealt deck never steps down in stakes across days 2–7, and day 8 is a ↯-free card with `stakes >= 2` drawn from more than one candidate;
- ↯ cards are scheduled only where a later consequence can be inserted;
- choosing ↯ inserts a uniquely marked debt entry later in the same run, including on day seven;
- the final score equals the visible meter sum, including early release;
- an early release charges time for skipped days, can still be lost on focus or trust, and never reports running out of time;
- player-facing copy is localized in both languages and does not restate numbers the engine owns.

Copy tests assert no phrasing. An earlier revision pinned exact wording, which made the copy un-editable without a test change; what has to hold is localization plus the single-source-of-truth rule for engine constants.

The seeded PRNG in the harness is advanced a few steps after seeding. Consecutive seeds otherwise leave the LCG correlated for its first outputs, which surfaces as a deck draw that looks stuck when a test sweeps seed 0..N.

The regression test for positive time will be run before the production change to prove that it fails on `nightrelease`, then rerun after the fix. The complete suite will be run again after all changes and before review.

## Non-goals

- Adding AI advice to cards that currently do not have it.
- Changing the fixed day-nine scope or day-ten release structure.
- Rebalancing focus, trust, rank thresholds, or unrelated card costs.
- Committing, pushing, or publishing the changes.

## Revision — 2026-07-30

The first implementation was reviewed after play-testing and three of its decisions were changed. Recorded here because the sections above now describe the second design.

- **Deck order.** Reserving days 7–8 for ↯-free cards stratified the deck: ↯ cards clustered into days 2–6 and the last two days always came from the same six-card pool, so a sprint reliably de-escalated at the end. Replaced with the `stakes` arc above, which reserves only day 8. Measured over 20,000 runs: 11,740 distinct seven-day orders, zero stakes step-downs.
- **Early release.** Dropping the hidden `banked` deduction without a compensating change made walking out the safe play. Over 800 random-play runs, bailing on day 8 reached the middle rank 86% of the time against 70% for finishing. Charging skipped days to the visible time meter restores the intended shape: finishing now reaches rank 1+ 83% of the time, against 61% for a day-8 bail and 3% for a day-5 bail.
- **Copy register.** The rewritten Russian strings had drifted into engine vocabulary (“после применения всех эффектов ответа”, “имеют отложенное последствие”) and the early-release hint had replaced its explanation with penalty numbers the cost chips already render. Rewritten in the game's own voice; the tests that pinned the phrasing were replaced with behavioral ones.
- **Dark-theme contrast.** `--amber` had no dark override, so the new consequence badge and blocked-release notice rendered at 3.0:1 on the dark card. Added a lifted dark value; measured 5.35:1 and 6.15:1.
