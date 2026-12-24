# Guided teaching and evaluation

The guided course is the unit of progress. Existing courses acquire skills from their concepts on the next save. Existing completion records remain intact and do not imply mastery. New plans can link earlier lessons through stable skill ids. Removed prerequisites are ignored. The outline shows which skills a lesson depends on.

## Reading and correction

Use Learn to create a course. Select the starting check or skip it. The lecture displays how the level was chosen. The reviewer can supply anchored edits in its existing call. Unique, non-overlapping replacements and deletions are applied locally. There is no automatic second review. Advisory notes do not prevent practice. Material concerns or an unavailable review can be acknowledged locally. Acknowledging keeps the concerns on record and does not establish correctness. Source ranking is heuristic and cannot establish truth. Excerpts are checked for exact matches, not entailment.

Read, Cards and Quiz use the same saved text. Scroll position is device-local. Earlier lectures without retrieval checks provide recall prompts. Change diagrams under **Add a diagram or model**. Polynomial graphs use x from −4 to 4. The normal chart shows the cumulative standard normal probability. Probability trees show two branches at each step. The paired market model varies one schedule in each panel.

## Interpreting evidence

The 0–5 estimate uses up to 24 recent observations per skill, decaying earlier weights by 15% per subsequent observation. A diagnostic or self-rating has weight 0.5, supported practice 1, independent practice 2, delayed recall 3 and transfer, which includes going deeper, 4. Evidence without independent success is capped at 2. This is a study heuristic, not a calibrated grade. Skills are scoped to their course. A missed question can include a short intervention with a simpler check and transfer before the original retry. These follow-ups come from the marking call and do not replace independently verified practice. A paper part under 70% adds a recovery target. Exam distribution percentages guide the planner, while total marks, taught skill references and coverage are validated separately.

## Regression procedure

Run node build.js --check, node tests/unit.js and node tests/guided-smoke.cjs. On Windows the smoke test uses an isolated Edge profile. It simulates provider responses. It cannot measure live teaching quality.

Before release use Settings → Developer → Test the AI tutor. Run the mixed sample at beginner, intermediate and advanced levels with the same provider, then all subjects. Include marking checks and export each report. Compare with the same November archive using the blind comparison tool. Record provider, settings, source availability, failures, calls and edits.

For supply and demand check an introductory contrast between a demand increase and a supply decrease. Expect an intuitive bridge, separate price and quantity predictions, a worked calculation and a resolution of the opening case. Reject an incidental price control taking over the figure. For maths check derivations and alternative solutions. For history and philosophy check attribution, evidence and plausible alternative interpretations. Inspect any unsupported claims directly. Verify a wrong answer, successful remediation, delayed review and a cumulative paper on a test course before publishing.

## 3.7.1 assessment and costs

The review and written task request run concurrently. Tasks from changed sections are discarded. A normal lecture uses four AI calls after planning, excluding provider retries. A failed quiz or unverified passage leaves a free written reflection. Acknowledging a flagged lecture costs zero calls and does not regenerate the lecture. Graded question generation is instructed to avoid disputed claims.

New section tasks request worked answers, an exact supporting phrase, and observable criteria specific to the discipline. Compare locally or request one AI mark before revealing the answer. Only first attempts affect skill evidence. Self-assessment is lower weight than independent work. Existing multiple-choice checks remain readable. Add written tasks can update them in one request. A short starting diagnostic and the initial remedial discrimination can use plausible multiple-choice distractors. The transfer follow-up calls for a written response.

Each guided lecture keeps its own responses and graded practice progress. Completing the last question advances to the next lesson. Separate series lectures offer a 15-minute paper limited to the selected lecture and show the latest retained mark by lecture id. The cumulative paper remains separate. Save terms or questions for spaced repetition and key insights in Library.
## 4.0.0 adaptive courses

Open Learn → New topic → More options. Paste an outline or import a plain-text, Markdown or CSV syllabus of at most 16,000 characters. Its contents go to the provider with the plan. The resulting course is limited to ten initial lectures. Inspect the plan before relying on its coverage.

Fast uses a short lecture, up to three references, an editorial check and local reflections. Balanced adds written section checks. Academic selects the configured strong provider where available, with extended depth and explicit cross-checking. Time and cost estimates use recent requests and a user-supplied blended token price. Streaming is a draft preview on supported providers. Exact prompt cache hits and a one-hour in-memory cache for successful research can reduce repeat work.

Prepare while I read is opt-in per job and runs only in the open app. Preparing practice uses three calls per round, at most two rounds. Preparing the next lecture uses course settings without its starting check. Earlier teaching or later answers can change after preparation. Section checks support batch marking of two or more written responses with a single request. Invalid partial results are rejected.

Previously verified questions are interleaved before the final current-lecture task. The adaptive earlier share rises from 20 to 40 percent, limited by rounding and question availability. Repeated material is recall evidence for original skills. The highest demonstrated level is separate from the rolling score. Skill levels, classifications and predicted review needs are heuristics. Independent application, transfer and evaluation can resolve a recorded gap. Delayed misses can reopen it. Knowledge map shows dependencies and results. Suggested refreshers and combined lectures can be undone before starting. Preparing ahead means an already written lecture is no longer eligible for restructuring.

Scroll includes model-generated short explanations, predictions, worked steps and error analysis when supplied. Earlier lectures fall back to reading segments. The twelve local interactive models are constrained illustrations. The city grid and timeline are hypothetical. The heart traces circulation schematically. These are not general geographic, historical or anatomy datasets.

Settings → Developer → Test the AI tutor → Benchmark runs the twelve fixed topics at three levels. The full live run is optional and requires explicit confirmation. Expect roughly 144 calls without marking or 360 with marking plus retries. Runtime checks and simulated responses test software behaviour. The weighted educational score requires a human rating in all nine categories. Download the full report before starting another batch. Eight recent summaries are stored locally. November comparisons use reconstructed prompts or the user's own imported archives.

## 4.0.1 delivery and measurement

In Balanced and Academic, checking starts while the lesson is still being written. Once two parts are finished they are checked line by line against the sources. When the rest arrives, a second check covers it line by line and reads the whole for consistency, so every part still gets one close reading and the wait afterwards is about half as long. This adds one call. If the early check is lost, the whole lesson is checked at the end instead. Searches for the first lesson's readings start as soon as its name appears in the plan, and searches on the topic start when you leave the topic box.

Fast uses two lecture calls after planning. On DeepSeek the Fast planner and writer disable thinking, while review keeps the check setting. Balanced and Academic start written checks in parallel with review. The reader can show an unverified preview while drafting. Review gates assessed work. Untouched local questions can be upgraded in the background. At most one extra targeted question batch can run after review. Search wait budgets are 850 ms, 2 s and 7 s respectively. A slow source can be omitted.

The teaching test defaults to two parallel topics. Set parallel topics to one for serial comparisons. The per-run call limit covers AI stages, including repairs and marking. A checkpoint stores the latest test locally. Resume skips finished topics and restarts unfinished topics with a fresh run budget. A rate limit reduces scheduling to one worker and triggers a cooldown. Counts are attempts and token estimates, not provider billing. Compare draft and ready times separately from full run times. Review the generated answers and source relevance manually.

## 4.1.0 short sessions and parallel preparation

Today offers 5, 10 or 20 minute estimates for up to 2, 4 or 8 distinct questions. Only larger sets that add questions appear. The session uses saved written checks and due course cards, spreading them across lessons. Blocked, acknowledged and active assessment material is excluded. Session state stores references and the current draft locally. Changed questions can be skipped, and exiting clears the session.

Self-assessment records first attempts separately from immediate retests. Due cards use the existing spaced scheduler. A missed section check returns once in the session and is added to spaced review if new. Supported recovery does not clear the original mark. Generated written feedback can include a different example and open transfer question within the same marking call.

On an existing course, select Generation speed before writing, or inside Prepare while I read for subsequent lessons. Changing this preference does not rewrite saved work. The displayed typical wait uses up to nine foreground lecture timings for that course, mode and provider. Prepare both runs independent practice verification and next lecture preparation concurrently on request. It skips the next starting assessment and may use 5–8 calls in Fast or 6–9 otherwise. Each successful result is saved independently. On opening a lecture, a prerequisite warm-up uses the latest skill evidence, even for material prepared ahead.

## 4.2.0 lecture authoring and flashcards

Start with my own lecture is available in the new course form. Append my own lecture appears after the current lecture in an open course. Paste plain text or import a UTF-8 .txt or .md file with up to 40,000 characters. Markdown headings delimit up to 40 sections. Optional cards use one Question :: Answer line each. Saving opens the new lecture. Import does not call a provider. Generated practice, suggested cards and other AI features send relevant content to the configured provider on request.

Select Flashcards at the top of a lecture to edit drafts before saving to spaced repetition or downloading Anki TSV. Draft edits last until the view changes. Existing flashcards retain their scheduling data. The review view can shorten older assessment answers and show the explanation separately. Review automatically condensed wording before relying on it. Suggested cards require a source quote match, which cannot guarantee a correct answer.

KaTeX 0.16.47 (MIT, license included in src/js/features/guided/katex.js) produces native MathML offline. Use $...$ for inline expressions or $$...$$ for display. Common bare commands, powers and subscripts are detected automatically. Unsupported input stays readable as text. The Anki exporter uses MathJax delimiters.

## 4.2.1 saved flashcards

Open Library → Browse saved flashcards or use the topic shortcut in a lecture's Flashcards panel. Search fronts, backs, topics and lecture names. Filter by topic and review status. This list includes future and flagged flashcards. Longer reviews and unsaved lecture drafts remain separate.

Edit flashcard displays a live formula preview and keeps the existing review schedule. Future Anki exports use the edited question and answer. Delete flashcard requires confirmation and removes the selected saved card and its schedule, leaving the source lecture intact. Existing external exports are unaffected.

## 4.3.0 Stats and linked Drive files

Open Today → Stats to compare 7, 30 or 90 calendar days. Active time is an interaction-based estimate. Each device records its own daily totals. Completion timestamps and time tracking start with this release. Review logs supply historical card counts. Delayed recall uses Good or Easy grades at least 24 hours after a prior review. Skill outcomes are limited to retained skill histories. One question can assess multiple skills.

Open Settings → Backup & reset → Google Drive. On desktop Chrome or Edge choose Create new file and select a private Google Drive for desktop folder. On the updated Android app choose Link existing file and pick that document in Drive. A provider must allow persistent read and write access. Keep the browser version at the same location and in the same browser profile. Re-link if access expires. No Google developer credentials or API keys are required.

Sync is manual. Sync and wait for Drive to upload before switching devices. Sync the second device before studying. Avoid simultaneous edits, especially within a course. Per-record revisions take priority, then timestamps. Courses merge lesson by lesson, so finished lessons, skill results and answers from both devices are kept. If two devices write different lectures for the same lesson, the finished one is kept, otherwise the newer one. Deletion records persist for 90 days. Keep only one sync method active. Prism checks for file changes before writing, but cannot detect pending uploads from another device.

The file is plain JSON with a 12 MiB limit. Use a private folder. It contains study data and notes, excluding provider settings, keys and local diagram copies. Before a merge Prism saves a local snapshot available for download in the same panel. Unlink removes this device's connection, leaving the document in Drive. Backups are still separate.
