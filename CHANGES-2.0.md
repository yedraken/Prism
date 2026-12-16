# PRISM 2.0

Changes made from the PRISM 2.0 audit.

## Diagrams
- Lectures can now carry up to 3 diagrams: causal maps, processes and argument maps. The AI writes a small spec in the same lecture call, and the app draws it as SVG with no library (`src/js/20e-diagrams.js`).
- `checkDiagram()` runs free checks first: at most 14 boxes and 22 links, loose boxes removed, no three-box chains, no loops in an argument, boxes named in your lecture or sources (otherwise dashed, and refused if more than 40% aren't), and link direction compared with source sentences (refused if 2 or more contradict them).
- Causal maps: tap a box to block or raise it, predict what happens downstream, then check. Effects follow the signed links, and feedback loops are shown as compensation (⟲).
- "Draw a diagram" adds one to any section for 1 AI call.
- Source images you already found (Wikipedia, Commons, Art Institute of Chicago) are placed beside the sections they show.
- Diagram links that a source sentence states can become review cards.

## Reading surface
- Verification no longer sits in the prose. Each section shows one "◐ N to check" mark that opens its details. "Show them in the lecture" opens all of them at once.

## Free accuracy checks
- Units: 450 ms now matches a source's 0.45 s.
- Small counts: "12 ATP" is flagged when the source gives two ATP in the same context.
- Direction and negation: a sentence that closely matches a source sentence but reverses its direction, or adds or drops a "not", is flagged.

## Study flow
- Drill: a right answer counts even when you said you were guessing, and you're shown the strong answer instead of being made to explain why. Confidence is optional.
- Drill: a defence that fails the Level 5 audit becomes feedback plus a review card. You're no longer sent back to Level 4.
- Workout: no 5-second lockout after a wrong tap (`lockSeconds` in Thresholds can bring it back).
- Red team: d′ is pooled over your last 10 passages once they hold 20 flaws. It syncs with your other progress.
- Every topic mode gets worked examples, labelled change/chain/outcome for mechanisms and case/move/so for debates.
- The default source budget rises from 12,000 to 24,000 characters (Thorough: 48,000), with a new 80,000 option.

# PRISM 2.1

## Lecture series
- The related-titles call PRISM already makes also judges a topic's scope: one lecture, a series, or a whole field. It costs no extra call.
- A series topic isn't crammed into one lecture. A syllabus card in Sources lists 3 to 6 lectures in order. You can rename, reorder, remove or add lectures. A free placement check skips what you already know, stopping at the first miss. You can also choose one overview lecture instead.
- Each lecture is told its place in the series, what came before (so it isn't re-taught) and what comes later (so it isn't taught early). It also gets the series ledger: notation to keep, terms already defined, and running examples to reuse. Each lecture adds to the ledger in the same call.
- Lectures reuse the series' own sources, sliced by their title, alongside a search for that lecture.
- Earlier lectures count as prerequisites, so passing a later one credits them. Passing a lecture's workout or drill marks it done.
- Each lecture shows a series bar and a "Next lecture" button. Today offers the next lecture, and once every lecture is done, a 30-minute exam across the whole series.
- A whole field is pointed to "Plan a route". "Too big for one lecture? Split it into a series" asks for a syllabus on demand.
- Series sync with the rest of your study (`prism_series`).

## Storage: IndexedDB instead of localStorage
- Study data now lives in IndexedDB, with no 5 MB limit. A copy held in memory keeps `load()` and `save()` instant and synchronous, and writes are batched to the database straight after.
- On the first start, everything is copied from localStorage and a snapshot is kept as `backup_v1_snapshot`. Only then is the old copy removed.
- Small settings stay in localStorage: AI settings, theme, usage, schema and the error log.
- If a browser refuses IndexedDB, PRISM falls back to localStorage as before.
- The app starts once storage is ready and sets `window.prismReady`. Tests wait for it.

## Prompts built for provider caching
- Every call about a lecture now opens with the same text: house style, then the sources, then the lecture, then the task. DeepSeek, OpenAI and Gemini cache a repeated opening on their own. Anthropic gets explicit cache breakpoints.
- The lecture call opens with house style and sources, so it shares that opening with every call after it.
- The claim check shares only the sources part, so sections written from the AI's knowledge are never judged against sources.
- Calls that used to send trimmed sources now send the lecture's full sources. On providers that cache, the repeat costs a fraction of the normal price. Local and uncached providers send more text than before, so lower the source budget in Settings if that matters.
- The usage line shows how much of the text sent was read from the provider's cache.

# PRISM 2.2

Fixes from testing on a phone (diagnostics of 4 December 2026).

## Building a lecture
- The stuck build had two causes, and caching was not one of them. The lecture call itself took 61 s (42 s before the first word, then about 5,700 tokens of reply), and 97% of its prompt came from the cache. Then the free checks found two unexplained abbreviations and started a whole second lecture call that Cancel couldn't stop. When that call's connection dropped, the panel stayed on "Fixing problems" and the first lecture was thrown away.
- A full lecture is now never rewritten automatically. It is shown at once with a note listing what the checks found, plus "Rewrite to fix (1 call)" and "Fine as it is". Only a lecture with fewer than 3 sections is still sent back automatically.
- Every call in a build can be cancelled. A rewrite that fails or is cancelled keeps the first lecture, and the build panel always finishes.
- A dropped connection is retried once. That second try is quicker, because the sources part of the prompt is cached by then.
- On Android the screen stays on while a lecture builds (`PrismNative.keepAwake`). The "Software caused connection abort" in the log is what happens when the phone sleeps mid-call.
- The lecture is shown as soon as it arrives. The disagreement check runs while you read, and its panel offers Hide instead of Cancel.
- AI replies are recorded by default, so problems can be traced. You can turn this off in Settings > Diagnostics.

## Lecture series
- A planned syllabus is saved for that topic, so it comes back after a reload or when you type the topic again.
- A started series shows every lecture with its status (passed, built, skipped, not built) and a Continue button, whenever you type the series topic or any lecture title.
- The Library has a Lecture series section: started series with their tracker, and planned ones with "Look at the plan". You can delete a series there.
- Today always shows the next lecture of each series, and reminds you of a plan you haven't started for up to three weeks.

## Your own figures and data
- An uploaded image asks what it shows. It becomes a source of its own, and the lecture places it in the section it fits.
- New "Add data" button for CSV/TSV files. The lecture reads the columns, ranges and first rows, and can draw the table as a line, bar or scatter chart. The chart is drawn on your device from your own numbers, never by the AI.
- Anything of yours the lecture doesn't place is put beside the section it matches best.

## Study switcher
- The Exam button is gone from Lecture / Drill / Workout. A lecture ends with "Sit a timed exam on this lecture" instead. The Exam tab in the bottom bar stays.

# PRISM 2.3

## The code, split into small files
- The 750 KB app is now built from 88 files in folders: `data/`, `core/`, `prompts/`, `services/`, `ui/`, `features/<name>/`, `actions/` and `start.js`. The largest is 25 KB, where six used to be 34 to 76 KB. `src/js/README.md` says what goes where.
- `src/js/order.txt` lists the load order. The build refuses a file that is missing from it, a file that doesn't parse on its own, and any page, storage or network use in `core/`. It also lists files over 32 KB.
- The split changed no code. A parser compared every statement and every button action before and after (1,005 of each), and all 507 original comments were kept. Moving prompts into builders then changed only where their text lives, and the browser tests check that text.
- Pure logic is in `core/`, with 55 unit tests that run in Node in about 30 ms (`node tests/unit.js`), including GitHub Actions on every push. They cover the free fact checks, abbreviation checks, exam marking, truth tables, FSRS, d′, tables and charts, diagram checks and perturbation, source ids (with the stack overflow that broke 2.2 builds), and Quick Fire.
- Every prompt is in `prompts/`, as builder functions, so the wording can be changed without touching the code that calls the AI.
- Not done: TypeScript and a bundler. A bundler would add an install step to every build and the code would need weeks of rewriting. The split gets most of the benefit with none of that.

## Practice: four short ways to study
- A new Practice tab replaces Exam in the bottom bar.
- ⚡ **Quick Fire** (2–3 minutes, free): due flashcards, most overdue first, with a one-step application every third item. Applications are due longer cards first, then check questions from your last five lectures. A miss comes back three items later. Grades go to your FSRS schedule, and nothing is reviewed early. It keeps a day streak and resumes if you leave. Today now offers Quick Fire for due cards.
- 💬 **Socratic Tutor** (about 5 minutes): three drill questions on the open lecture, weakest ideas first and marked as you go. Then you teach it back to a confused student. The teach-back is marked free against the key points of each idea you were asked about, and anything left out goes to Review. Progress belongs to the drill, so the next session carries on, and the full drill is one tap away.
- 🔧 **Bug Hunt**: one link in a cause-and-effect map from your lectures is flipped, and you find it in two tries, free. The answer shows the source sentence, and the map is redrawn correctly. The red-team passage (1 AI call) is offered here too.
- 🎓 **Exam**, at milestones only: once you've applied a topic in its workout or reached Level 4 of the drill, or finished a series. The exam screen still opens from a lecture's last link, from Today, and from Practice.
