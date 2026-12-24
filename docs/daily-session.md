# Today's session

One Start button gives you about five minutes: one thing to **remember**, one real situation to **use** an idea on, and one **new** idea. Then PRISM says you can stop, and offers ways to go deeper.

- **Remember** is the review card that has waited longest, or a check question from a lesson you've read.
- **Use** is a new situation that needs something you learned earlier. It never says which idea.
- **New** is the next section of your current lesson, or a question to be curious about.

**Just one · about a minute** does a single part: something to remember, or else the next short idea. The rest stays on offer.

## Ideas that come back

A lesson can come back once you've read it, used it or practised it. A question can come back if you kept it.

- After you use an idea well, it returns in a new situation 3 days later, then 10, 30, 90 and 180.
- A miss brings it back in 2 days. A hint or a second try keeps the same wait.
- Once an idea has gone well twice, a situation may also need an idea from a different course. The AI combines them only if both are really needed.
- The first unaided success counts as real use in your skill record. Success with help counts as supported. If the written solution looks wrong, nothing is counted.

The schedule is worked out from what you've done, so there is no separate list to sync. Situations are saved under `prism_cases`, which syncs. The long text of older ones is dropped after 40.

With **Prepare ahead** on, today's situation is written when you open PRISM: one call, at most once a day, and only if something is due.

## Reminder and widget (Android)

Both are optional, and the reminder is off by default. Settings, Study, One question a day.

PRISM hands the app two weeks of lines whenever it's open. If you've done today's session, the reminder stays quiet. If you stop opening PRISM, the lines run out and it stops. There are no streaks. The time isn't exact, so Android may show it a little late.

Code: `src/js/core/again.js`, `src/js/prompts/again.js`, `src/js/features/today/session.js`, `src/js/features/today/reminder.js`, `Daily.java`, `DailyWidget.java`. Tests: `tests/daily.js`, `tests/reminder.js`, `tests/unit/again.test.js`.

# Faster courses

- The first lesson is researched and written while the rest of the plan is still arriving. It gets exactly the same instructions as before.
- You can read a lesson while it's being written and checked. Corrections are made in place, and you stay where you were reading.
- Readings on the whole topic are fetched once per course, starting when you press the button.
- Small slips in the form of a plan are put right locally instead of asking for the whole plan again.
- With **Prepare ahead** on, practice is written while you read, and the next lesson during your last practice question, so it still takes account of how you did. If that last question goes badly, a version with more support is offered.

`BENCH=1 node tests/course-speed.js` prints how long each stage takes with a stand-in AI that writes 60 tokens a second. Set `PRISM_URL` to an older copy of the app to compare.
