# Game Rules Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Sprint Simulator's time, deferred-consequence, ending, rank, and early-release mechanics match the rules shown to players.

**Architecture:** Keep content in `data/game.js` and behavior in the existing `scripts/game.js` IIFE. Add two small deck helpers inside the engine so late random days are debt-safe, render a localized consequence badge from the current entry kind, and exercise the real data and engine through a dependency-free Node VM harness.

**Tech Stack:** Browser JavaScript, CSS, Node.js built-ins (`node:test`, `node:assert/strict`, `node:fs`, `node:vm`).

---

### Task 1: Add failing invariant and engine regression tests

**Files:**
- Create: `tests/game.test.js`
- Read: `data/game.js`
- Read: `scripts/game.js`

- [ ] **Step 1: Create a dependency-free loader for the real game data**

Use `fs.readFileSync` and `vm.runInNewContext` with a `{ window: {} }` context, then return `context.window.GAME`. Add a `cards(game)` helper that flattens all scripted variants, regular cards, and debt cards.

- [ ] **Step 2: Write the positive-time regression test**

Add a `node:test` case named `every answer spends time` that walks every option and asserts `Number.isFinite(option.c.t)` and `option.c.t < 0`, including the card id and option label in failure messages.

- [ ] **Step 3: Run the test and verify RED**

Run: `node --test tests/game.test.js`

Expected: exactly the time invariant fails on `nightrelease` because its first option has `t: 4`.

- [ ] **Step 4: Add the remaining tests before production changes**

Add tests for:

- each scripted scope variant having exactly one `scope: true` option;
- localized rule strings describing end-of-answer loss checks;
- early-release copy naming day five and the focus/trust cost in both languages;
- localized debt-return badge copy;
- real engine behavior through a VM harness that injects a test API before the closing `})();`, stubs the minimum DOM/localStorage/window surface, and exposes `newRun`, `choose`, `finish`, `entryForDay`, `cardOf`, and a state getter;
- new runs placing cards with `debt: true` options only in deck indexes 0–4 (days 2–6);
- choosing a ↯ option inserting a `kind: 'debt'` entry at a later deck index;
- `finish(true)` setting `ending.total` to the post-penalty visible `t + f + r` sum.

Tests for unimplemented behavior must fail for the intended assertion, not due to harness errors.

### Task 2: Align content and mechanics

**Files:**
- Modify: `data/game.js`
- Modify: `scripts/game.js`
- Modify: `styles.css`
- Test: `tests/game.test.js`

- [ ] **Step 1: Fix time and localized rule copy**

In `data/game.js`:

- change `nightrelease` option 0 from `t: 4` to `t: -4`;
- rewrite the first rule in RU/EN to say a sprint ends when any meter remains at zero after all effects of an answer;
- rewrite the ↯ rule in RU/EN to promise a deferred consequence, not guaranteed immediate savings;
- add `debtReturnBadge` in RU/EN with “Последствие быстрого решения” / “Quick-fix consequence”;
- rewrite `shipNowHint` in RU/EN to state availability from day five and per-skipped-day focus/trust loss;
- leave the top-rank “last day” ending unchanged.

- [ ] **Step 2: Build a debt-safe random deck**

In `scripts/game.js`, add:

```js
function hasDebtOption(card) {
    return card.options.some(function (option) { return !!option.debt; });
}

function buildDeck() {
    const safe = shuffle(GAME.cards.filter(function (card) { return !hasDebtOption(card); }));
    const late = safe.slice(0, 2);
    const lateIds = late.map(function (card) { return card.id; });
    const early = shuffle(GAME.cards.filter(function (card) {
        return lateIds.indexOf(card.id) === -1;
    })).slice(0, DECK_CARDS - late.length);
    return early.concat(late).map(function (card) { return { kind: 'card', id: card.id }; });
}
```

Use `buildDeck()` in `newRun`. The data invariant guarantees at least two safe cards; do not add a fallback that silently weakens the guarantee.

- [ ] **Step 3: Render returned debt explicitly**

In `renderPlay`, keep the current `entryForDay` result, derive the card from it, and insert a localized `.game-debt-return` badge before the card heading only when `entry.kind === 'debt'`. Add a small amber badge style next to the existing game-card/debt styles without changing unrelated selectors.

- [ ] **Step 4: Make rank equal visible meters**

Remove `DAY_BUDGET` and the hidden `banked` subtraction in `finish`. Calculate:

```js
const total = state.m.t + state.m.f + state.m.r;
```

Keep current thresholds, scope gate, visible meters, and early focus/trust penalties.

- [ ] **Step 5: Run the focused suite and verify GREEN**

Run: `node --test tests/game.test.js`

Expected: all game tests pass with zero failures.

### Task 3: Full verification and review

**Files:**
- Verify: `data/game.js`
- Verify: `scripts/game.js`
- Verify: `styles.css`
- Verify: `tests/game.test.js`

- [ ] **Step 1: Check JavaScript syntax**

Run: `for file in data/*.js scripts/*.js tests/*.js; do node --check "$file" || exit 1; done`

Expected: exit 0 with no syntax errors.

- [ ] **Step 2: Run all automated tests**

Run: `node --test tests/*.test.js`

Expected: all tests pass, zero failures.

- [ ] **Step 3: Inspect the complete diff**

Run: `git diff --check` and `git diff -- data/game.js scripts/game.js styles.css tests/game.test.js docs/superpowers/specs/2026-07-29-game-rules-alignment-design.md docs/superpowers/plans/2026-07-29-game-rules-alignment.md`

Expected: no whitespace errors; every production change traces to the approved design.

- [ ] **Step 4: Perform browser smoke checks**

Serve the repository over local HTTP and verify `game.html` in Russian and English: the revised rules render, a normal choice lowers time, a debt return carries the new badge, the early-release hint names day five, and the ending score/rank reflects the displayed meters. Do not publish or commit.

- [ ] **Step 5: Run independent reviews**

Dispatch a spec-compliance reviewer first. After it passes, dispatch a code-quality reviewer. Resolve all Critical and Important findings and rerun Steps 1–4 after any fix.

## Plan self-review

- Every approved requirement is mapped to an implementation and a test.
- The plan leaves AI availability, fixed days 9–10, balance thresholds, and the “last day” ending outside the changes.
- No commits, pushes, dependency installations, or unrelated refactors are included.
