# Prism 3.6.1

Open `app/src/main/assets/index.html`. In **Learn**, enter a topic, check the suggested subject, then choose **Plan a course** or **One lesson**. Changing the subject manually overrides the suggestion. Both routes use the configured AI provider. In Library, choose **Generate a new course on this topic** to keep your earlier course and try a new plan. The old example lectures are retired. Clear their saved progress separately in Library if needed. The original manual workspace is under **Sources & lectures**.

## Removing a lecture

Choose **Delete lecture** under a lecture or in the course outline. Unwritten entries use **Remove lesson**. Use **Delete course** in Library to remove a whole course. The confirmation opens with Cancel selected. Removing the final lesson removes its course. Review cards, notes, saved offline packs and exam history remain separate.

## Settings → Study

Choose prior knowledge separately from pace, depth and assessment. Auto uses subject scores, beginning at intermediate without a history. Prior knowledge also sets the level in the manual workspace. New plans retain a snapshot of study settings.

| Control | Effect |
| --- | --- |
| Focused / Standard / Accelerated | Narrow the scope, connect related ideas or cover more ground. No fixed concept count. |
| Concise / University lecture / Extended discussion | Approximate writing guides of 250–350, 500–700 and 850–1200 words. Length alone never triggers a rewrite. |
| Adaptive progression | A first-time pass on every question encourages faster progression. Two or more misses add support. One miss holds the planned pace. Revisits do not affect this count. |
| Diagrams | Use them where they help, as often as possible, or only when you add them. Tables and formulas are always used. See [diagrams](diagrams.md). |
| One / two / three questions | Independent, guided then independent, or guided followed by error analysis and independent application. |
| Application / Analysis / Synthesis | Change what the questions require independently of the reading level. |

## Starting point

Before each unwritten lesson, optionally ask for three multiple choice questions (one AI call). Answers are scored locally. One question appears at a time, with an unsure option. Review the proposed starting level and gaps or choose the usual settings. The result applies only to this lecture and overrides the previous lesson’s pacing signal. It never affects marks.

## Reading a lecture

The plan normally costs one AI call. Each lecture takes one writing call and a separate consistency review. The writer receives the November teaching voice, subject, focus, previous lesson titles and research, without a practice template. The opening uses a short everyday example or observation at every level. The first section develops the reasoning and introduces technical language in context. Research uses available subject references, Wikipedia, open abstracts and journals. Search terms go to external services. Up to seven filtered extracts go to the model. Connectivity and reader permissions affect coverage. Without sources the app labels background-only lectures.

Expand **Sources for this part** to see quotations that match the retrieved text after spacing normalization. A matching excerpt does not prove the interpretation. Check the reading links, uncertainties and review notes. Related readings and YouTube links remain below the lesson. **Ask about this lesson** sends the question, lecture and recent exchange to the provider. The last twelve exchanges are saved per lesson.

Lessons can hold tables, formulas and 37 general kinds of diagram, and tools for particular subjects. **Add a diagram or model** under a lesson adds, changes or removes them. See [diagrams](diagrams.md).

## Assessment

Starting practice normally costs three calls. The question writer receives the saved lecture. An independent solver sees the questions without their keys, then an auditor compares solutions. One retry can regenerate just the practice. Answer checks cost one call per attempt. Coverage shows which questions test each idea. A material review concern blocks practice until a replacement passes review. If review is unavailable the reader displays a warning. The course paper uses the lecture text and retains independent solution and marking checks.

## Settings → Developer → Compare lecture writing

Choose one of seven November topics. Three shuffled drafts use the same source packet and selected writing model. The older prompts are reconstructions. They do not reproduce historical model versions, planning or review passes. Optional visuals cost three additional calls. Importing the original November AI log adds a matching fourth lecture locally. Its historical sources and settings can differ. Imported log contents are never used as prompts. Ratings and imported lectures are held in memory. Download the scored comparison after revealing labels.

Rate depth, clarity and engagement at 20% each, accuracy at 15%, breadth and examples at 10% each and visual usefulness at 5%. Scores are normalized over rated dimensions. Flag factual errors separately. Compare writing alone first.

## Settings → Developer → Test the AI tutor

Select from thirteen topics. A first-lecture test normally costs three calls per topic. Including practice and two sample attempts brings this to nine before retries. The report records review concerns, source counts and generated material. Tests use provider and logging settings and leave the course library unchanged. Automated checks do not measure teaching quality.

## Browser regression test

Run `node tests/guided-smoke.cjs` from the repo root. Set the BROWSER environment variable to a Chromium executable if Edge is not at the default Windows path. The runner uses a temporary profile, serves the test page on loopback and prints PASS on success. It leaves the temporary profile in the operating system temp directory. No API key is needed. AI responses and search results in this test are simulated.

## Quality benchmark for live generation

Use fresh sessions, record provider, model, elapsed time and call count. Generate three lessons per row with the same level and subject on each candidate version. Hide version labels before scoring. Keep these assessment cases out of the generation prompt.

| Subject and goal | Unseen task | Minimum acceptable solution |
| --- | --- | --- |
| Formal logic, recognise incomplete truth functions | P ★ Q is false whenever P is false. Must Q matter? | No. Both P and P ∧ Q meet the rule. Show the two remaining cases. |
| Probability, update from frequencies | A classifier flags 18 correct matches and 42 false matches. What fraction of flags are genuine? | 18 / 60 = 30%. Explain why all flags are the reference group. |
| History, distinguish triggers from enabling conditions | An essay claims that the Bastille's fall caused the Estates-General to convene in 1789. Repair its causal argument. | Reject the reversed May and July sequence. Connect earlier revenue pressures to the need for consent and explain the later event separately. |
| Ethics, universalise a maxim | Would universal exaggeration of qualifications to secure employment undermine its own means? | Specify the maxim and explain when reliance on claims breaks down. Credit a reasoned qualification about independent verification. |
| Economics, identify a single shift | Price falls and sales rise under ordinary slopes. What changed if only one curve shifted? | Supply shifted right. Trace the surplus at the original price and the movement along demand. |

Score each dimension 0 for missing or wrong, 1 for partial and 2 for clear and correct.

1. The objective describes a demonstrable skill and prerequisites come first.
2. The explanation connects an intuitive problem to a precise rule.
3. Every essential step in the worked example is visible.
4. A contrast explains a plausible misconception.
5. Independent work changes the input and requires transfer.
6. A problem from **Go deeper** is solvable from the teaching and stated data.
7. The key and partial credit rules accept legitimate alternatives.
8. Feedback locates the first consequential mistake and offers a useful next move.

Report scores by subject, including failed generations. Flag any incorrect solution, ambiguous closed question, fabricated source or unjust rejection separately. A high average cannot compensate for those failures. Run the live benchmark before deciding to release this preview.


## Building

Run `node build.js` to assemble both HTML files from src. The preview branch uploads a PRISM-apk artifact under Actions. Only main or master can publish the latest release. The runner uses preinstalled Android command line tools and installs missing API 35 components.

## How a new course is made

1. The first request settles the whole course: its order, every title and goal, and lesson one in full.
2. Lesson one is researched and written straight away. At the same time, a second request works out the skills, uses and prerequisites of the other lessons. Both requests carry the same guidance.
3. The plan is saved once both parts are in. If the second part fails twice, lesson one is kept and the remaining lessons are taught from their titles and goals.

The plan is asked for in one piece when you choose the three starting questions, a single lesson, the fast mode on DeepSeek, or a model on your own computer.

## How the lessons connect

`core/course-map.js` places the lessons in rows, at most two across, with every arrow pointing down to a lesson that builds on the one above. An arrow that only repeats a longer way round is left out of the drawing, and the full list shows when you tap a lesson.

## Reading in cards

**Cards** takes a lesson one idea at a time: the idea in brief, something to predict or put right, then one quick question you judge yourself. After each question you can stop.

- The full explanation, terms, quotes and the written question are folded away on the card they belong to.
- Finishing an idea marks it read, so Today's session carries on from the next one. A miss goes to your reviews.
- Swipe, use the arrow keys, or tap the bar to jump to an idea. PRISM keeps your place, and opens your next lesson the way you last read.

Code: `src/js/features/guided/bites.js`.
