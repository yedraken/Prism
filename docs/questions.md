# Questions, and using what you learn

The short way to learn in PRISM. You ask something you're curious about, and one step takes a few minutes:

1. **Guess.** You say what you think before reading anything. PRISM looks up sources meanwhile.
2. **Learn.** One AI call writes a short answer that starts from your guess, with a new case to try.
3. **Try it.** You choose an answer to the case and say why. The result shows at once, with no AI call.
4. **Think again.** You say what you think now. A second call works the case out without being told the answer, replies to your reasoning and suggests what to ask next. If it disagrees with the case's answer, PRISM tells you not to count it.

## Going deeper

Each step has a depth: the gist, how it works, how we know, where it breaks, the open edge. Only choosing **Go deeper** adds a level. After any finished step you can plan a course that starts from what you've worked out.

## Reviews

Questions make no review cards unless you choose **Keep this one**. That adds one card, first due after 7 days, asking whether you can still explain it.

## Where it lives

- `src/js/core/question-loop.js`: depths, reading replies, and merging two devices' copies step by step.
- `src/js/prompts/question.js`: the two prompts.
- `src/js/features/ask/ask.js`: the screens and buttons.
- Saved under `prism_questions`, which is included in sync and backups.
- Tests: `tests/questions.js` and `tests/unit/question-loop.test.js`.

Quotations are checked against the source text in code. That shows a passage exists, not that the whole answer is right.

# Use it

Structured courses have the same aim. Each new plan gives every lesson a use: a real situation it changes. The lecture teaches towards it, and the lesson page then offers **Use it**:

- **Find me something real.** One call writes three cases from everyday life, work or public life, and an unrelated field. In one of them the obvious use of the idea goes wrong or only partly fits.
- **Use something of my own.** Paste an argument, a rule or a problem you've met.

You work on it, and one call replies. A miss gives you one step to look at again, not the answer. When it works, you see what using it shows about the theory. A first try counts as unaided use in that skill's record, and later tries count as helped. If the written solution looks wrong, nothing is counted.

The material is invented and realistic. It isn't quoted from real people or organisations.

Code: `src/js/core/use-it.js`, `src/js/prompts/use-it.js`, `src/js/features/guided/use.js`. Tests: `tests/use-it.js`, `tests/unit/use-it.test.js`.
