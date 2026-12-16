# Prism 3.3 preview

Open `app/src/main/assets/index.html`. In **Learn**, enter a topic, choose the subject, then choose **Plan a course** or **One lesson**. Both actions always use the selected provider, including for logic. To revisit a topic from an older version, open it in **Library** and choose **Generate a new course on this topic**. This creates a separate course without changing your saved attempts. The six existing offline samples are available under **Offline examples**.

## Settings → Study

Choose prior knowledge independently of the amount covered and tested. Auto uses existing subject scores, starting at intermediate without a history. The prior knowledge setting also updates the level in the original manual workspace.

| Choice | Effect on a new guided course |
| --- | --- |
| Focused / University / Accelerated | One, two or three connected concepts per lesson |
| One / two / three questions | Independent problem alone, guided then independent, or guided followed by error analysis and independent practice |
| Application / Analysis / Synthesis | Use a method, justify an inference, or integrate ideas under a changed constraint |

The default is University with two questions and Analysis. Each required question must be passed before advancing. A single integrated problem can cover multiple concepts. Lesson coverage shows the model's mapping and the number of matching questions passed. It cannot independently certify mastery. Prior plans and saved lessons remain available. To change the pace of an existing course use Generate a new course on this topic. Offline examples keep their original tasks.

## How the examples guide generation

The planner sees six sequences of five goals each. It chooses the kind of reasoning needed for each lesson. The researcher sees an opening question, worked case and boundary case for that kind of reasoning. The lecturer and editor also see an example explanation, guided practice and independent transfer. Generated course exams receive examples of transfer and marking criteria. These references are prompt context. They do not change the underlying model.

| Reasoning | Example course | What to transfer |
| --- | --- | --- |
| Formal | Working with remainders | Build notation from a concrete case, then test a boundary. |
| Mechanism | How queues grow | Track inflow and outflow before predicting the effect of a change. |
| Argument | Evaluating arguments by analogy | Find the relevant similarity and ask what a counterargument actually refutes. |
| History | Explaining a turning point | Distinguish dated evidence of pressure from the immediate trigger. |
| Interpretation | Reading a narrator closely | Compare two readings against the same words. |
| Application | Choosing a useful average | Work the method, vary one input, then choose a measure for a purpose. |

## Further reading and watching

Generated lessons search OpenAlex and Crossref using the topic and lesson keywords. With a configured YouTube key, Prism queries the YouTube API. With the existing reader setting or Android app it can also look up public YouTube results without a key. Browser reader lookups use the existing Jina reader. Search results depend on network availability and provider settings. Titles and links come from search responses. Abstracts and video suggestions can still be tangential.

Every lesson includes direct search links even if those lookups fail. A legacy reading title without a saved URL links to a Scholar search for that title. Use **Find related resources** to refresh suggestions for older and offline lessons. This action uses the network. Practice on offline examples still works offline.

## Model use and saved work

The selected AI provider receives the course request, objectives, relevant examples, available abstracts and submitted answers for the respective tasks. One plan normally uses one call, a lesson three, feedback one and a paper four to seven before marking. A plan or lesson can take one extra repair call. Provider retries may also add calls. Independent solving uses a separate request that omits the answer key. It may still use the same model as the writer. AI logging, daily limits, optional sync and backups still apply.

## Test the AI tutor

Under Today, choose Test the AI tutor. Select one or more of 13 topics across 12 subject areas. The mixed sample selects history, life sciences, literature and mathematics. Budget around four calls per topic for a plan and first lesson, plus repairs. Optional marking brings the estimate to seven per topic. It generates a proposed correct response and a plausible error without the key, then checks both independently. The same model may handle every stage, so review the responses yourself.

Each result includes an outline, a lesson, draft and final quality flags, search result titles, timing and a subject-specific review question. Use Stop after this topic to finish the current run early. Download the report before refreshing or starting another run. No course, marks or review cards are saved by the test. Normal provider usage and logging apply.

## Browser regression test

Run `node tests/guided-smoke.cjs` from the repo root. Set the BROWSER environment variable to a Chromium executable if Edge is not at the default Windows path. The runner uses a temporary profile, serves the test page on loopback and prints PASS on success. It leaves the temporary profile in the operating system temp directory. No API key is needed. AI responses and search results in this test are simulated.

## Quality benchmark for live generation

Use fresh sessions, record provider, model, elapsed time and call count. Generate three lessons per row with the same level and subject on each candidate version. Hide version labels before scoring. The offline references show the expected reasoning. Keep these assessment cases out of the generation prompt.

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
6. The exam is solvable from the teaching and stated data.
7. The key and partial credit rules accept legitimate alternatives.
8. Feedback locates the first consequential mistake and offers a useful next move.

Report scores by subject, including failed generations. Flag any incorrect solution, ambiguous closed question, fabricated source or unjust rejection separately. A high average cannot compensate for those failures. Run the live benchmark before deciding to release this preview.
