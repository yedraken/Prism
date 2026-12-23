# Tables, formulas and diagrams

Lesson text can hold more than paragraphs. The writer sets it out like this, and so can you in your own lectures.

- `**bold**`, lists, and tables written with `|`.
- Formulas between `$` signs, or `$$` for one on its own line. Reactions as `\ce{2H2 + O2 -> 2H2O}`.
- Diagrams, written in the text between fences, so each one sits where the words need it:

      ```cycle: Why prices keep climbing
      Prices rise | shopping costs more
      Workers ask for more pay
      Costs go up | so firms raise prices again
      ```

They work wherever lesson text does: lessons, cards, drafts still being written, answers to your questions, practice and real situations.

## The general kinds

Each kind is a shape knowledge comes in, not a subject, so the same set covers most topics. The writer is asked which question the hard part of the lesson answers, then picks the kind that fits it.

| Question | Kinds |
|---|---|
| What happens | `flowchart` (branches that meet again and loops, laid out by itself), `flow`, `cycle`, `timeline`, `exchange` (who does what to whom), `ranges` (overlapping spans), `change` (before and after), `arc` (a rise and fall) |
| What it's made of | `tree`, `nested`, `layers`, `pyramid`, `hub` (one thing, several sides), `share`, `formula` (what each symbol means), `gloss` (a line read piece by piece) |
| How things relate | `network` with + and −, `split` (where an amount goes), `funnel`, `analogy`, `sets`, `grid` (every combination) |
| Where things stand | `spectrum`, `quadrant`, `compare`, `balance` (weighing two sides) |
| How we know | `argument`, `worked`, `annotate`, `voices` (who says what) |
| How much | `bars`, `line`, `scatter`, `spread`, `outof` (a chance as dots), `graph` with sliders, `sketch` |

`graph` takes any formula, so the same tool shows interest, half-life, Ohm's law or a heart's output. Formulas are read by a small calculator in `core/formula.js`. They are never run as code. `spread` works out its own medians and quartiles, and `outof` its own dots.

What something looks like, such as an organ or a building, is left to the real pictures PRISM finds.

## Tools for one subject

These are offered, to the writer and to you, only where a lesson's title suits them. Several work out their own answer from a short description, so it can't be miscopied.

| Subject | Tools |
|---|---|
| Logic | `truth` fills in a truth table and says whether an argument is valid. `circuit` |
| Biology | `cross` fills in a genetic cross. `codons` reads DNA into protein and names a mutation |
| Chemistry and physics | `atom` fills the electron shells, ions included. `forces`, `gain` |
| Maths and statistics | `circle` for sine and cosine. `normal`, `chance`, `interval`, `slope`, `triangle` |
| Geography | `climate` graphs, population `ages`, `heatmap` |
| Economics | `market`, `ceiling`, `floor`, `frontier`, `tax`, `payoff` |
| Literature, music and art | `scansion` names a metre. `keys` spells chords and scales. `colours` names how colours relate |

To add another:

1. Register it: `subjectForm("name", "What people see", "what it's for", /topic words/i, "example lines", lines => data or null)` in `core/subject-tools.js`.
2. Draw it: `visualDraw.name = data => html` in `features/visuals/subjects.js`.

Nothing else needs changing. A general kind uses `visualForm` with a `group` instead of topic words, plus a line in `prompts/visuals.js` so the writer knows it, and an example in `features/visuals/panel.js`.

## Drawing your own

Open it from **I'll draw it** under a lesson's **Add a diagram or model**, from **Draw it from memory** under a lesson, from **Start drawing** in Library, or from **Add a drawing** under any box you answer in.

| Mode | What you do |
|---|---|
| **Boxes** | Tap to add a box. Drag one to move it. Drag from a dot to another box to join them, or tap the dot to grow the next box. A question mark makes a decision. **Tidy up** lays it all out, and arrows bend round boxes in their way. |
| **Graph** | Type a formula. Every loose letter gets a slider. Drag to move, pinch to zoom, tap to mark a point, which lands on the line if it is near. Or paste your own numbers as lines, bars, dots or parts of a whole. |
| **Shapes** | A pen, lines, arrows, circles, boxes, triangles and words. **Change** picks something up to move, name or recolour it. |

Every change can be undone. A drawing you close by accident is there next time, and so are changes to one you had already saved. Drawings are saved as the same text as the lesson's own diagrams (`core/flowchart.js` turns them into text and back), so they sync, come back in review, and open again to be changed.

In a flowchart's text, a name in quotes is exactly those words, so `"Go (red)" -> "A -> B"` joins two boxes that say `Go (red)` and `A -> B`. `Boil #2` is a second box that also says Boil. A drawing holds 40 boxes. A graph can use up to four letters besides `x`, and understands `|x|` and `x!`.

A model with worked-out results (`out:`), or points that move with a slider, has more in it than the drawing tool can show, so it opens as text instead.

**Check it** compares a drawing with the lesson: what is right, what contradicts it, and what it can't do without. It takes one AI call.

In an answer, a drawing shows as a short marker such as `[drawing 1]` with the picture under the box. When the answer is saved or marked, the marker becomes the drawing's own lines, which the AI can read.

## Under a lesson

**Add a diagram or model** lets you choose a kind, or leave PRISM to choose, and draws it with one AI call. **Type it yourself** shows an example and draws as you type, with no call. Diagrams in the lesson can be edited or removed there.

Under each diagram:

- **Hide labels** blurs them. Tap one to check it.
- **Put in order** takes a sequence apart so you can rebuild it from memory. It uses no AI.
- **Save** keeps it in Library with your pictures and videos, where it can be searched, annotated, asked about and saved as a picture. It is kept as text, so it works offline and syncs.
- **Ask** starts a question about it.

A saved diagram comes back in review and in Today's session. A sequence comes back in pieces, and any other kind with its labels hidden. After a real situation, PRISM shows the lesson's picture, or its diagram if it has no picture.

In Settings, Study, choose how often lessons use diagrams. The writer is told which kinds earlier lessons in the course used, so they vary.

A diagram that can't be read is shown as its lines, so nothing is lost. Diagrams saved by earlier versions still open.
