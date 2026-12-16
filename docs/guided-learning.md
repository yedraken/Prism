# Prism 3 preview

Open `app/src/main/assets/index.html` in a browser. Choose **Today → Try propositional logic** on a new profile. From an existing course choose **Learn → New topic**. The eight logic lessons and four short reference lessons need no provider. Each has guided practice, an independent check and a final question. Only the truth-table column in the logic final is randomised. Retakes of the other items measure recall.

**Learn** creates an AI plan for other topics. Choose the subject, then **Plan a course** or **One lesson**. The exact course name “Propositional logic” opens the offline course. For an AI alternative use a more specific goal. **Sources & lectures** opens the previous manual workspace for your own sources. **Library** holds saved courses. **Review** includes missed questions. Existing sync and backups include guided course content and saved answer drafts.

## What leaves the device

Offline practice uses local scoring. Existing optional sync still applies. Preparing a generated lesson searches OpenAlex and Crossref with the course and lesson titles. The selected provider receives topic, objectives, available abstracts and submitted answers for their respective tasks. The app labels missing evidence and permits background knowledge. Abstracts are context, not proof of individual claims. Existing AI logging and daily limits apply.

A plan uses one model call, a lesson normally three, an answer one and a paper four to seven before marking. Provider retries may add calls. The stronger configured model handles planning, editing, feedback and exams. The blind solve uses a separate request without the key. It can use the same model as the writer, so correlated errors remain possible.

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
