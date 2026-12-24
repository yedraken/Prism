# Flashcards, stats and points (4.10.0)

## Flashcards of different kinds

A card is one of: what happens in a case, spot the slip, which is it, fill the gap, why, what changes, or name it. `core/flash.js` checks every card the AI writes. It refuses cards that leak marking notes, choices without one right answer, and gaps with a long filling. A yes or no question has "Why?" added when the answer gives a reason. Choices are shuffled by their text, so the right one isn't always first and doesn't move between views.

Answering a choice is a tap. PRISM marks it, says why, and suggests Again if you were wrong, but you still grade yourself.

**Make plain cards livelier** rewrites older cards, up to a batch at a time, in two AI calls. The second answers each new card without seeing its answer, and any that disagree keep their old wording. The schedule never changes, and each card can go back to its old wording. A card missed three times offers a rewrite by itself.

The instructions in `prompts/flash.js` were tuned in 4.10.1 by blind trials, with a smaller model standing in for DeepSeek: one set of agents wrote cards from the real prompts, others answered them without the keys, and others compared old and new cards without knowing which was which. A version that told the writer to aim at the tempting wrong answer, with a yes or no example, did no better and made cards whose answer was always no. If you change the wording, compare blind before keeping it.

A quote that supports a card is found by its words (`quoteHome`), even if the AI wrote "Section 2:" in front of it or gave the wrong section number.

## Stats

The page opens with one sentence and one thing to do. Below that: your study days (tap a day), how your cards would fade without reviews (drag along the line), what stuck, your longest memory, how often you're right when you say you're certain, skills to work on, cards due this week, courses and badges. "Remember right now" and the fading line are estimates from the same memory model that schedules your cards. They leave out cards you haven't reviewed yet.

## Points, streaks and badges

- Opening PRISM earns 10 points the first time each day, plus 2 for each day of your streak, up to 30.
- A daily surprise is worth 10, 20, 40 or 100 points. It's fixed for the day, so reopening doesn't change it.
- Remembering earns more than opening, and remembering something you'd nearly lost earns more again. A miss still earns a little, so there's no reason to grade yourself kindly.
- Three goals are picked each day from what you have to do.
- One missed day a week doesn't break a streak.
- What you did before 4.10.0 was counted once.

Everything is worked out on the device in `core/rewards.js`, with no AI calls. Each device keeps its own row for each day in `prism_rewards`, and rows add up when you sync. Switch it off in Settings, under Study.
