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

Each kind is a shape knowledge comes in, not a subject, so a small set covers most topics.

| What you want to show | Kinds |
|---|---|
| What happens, in what order | `flow` (with decisions), `cycle`, `timeline` |
| What something consists of | `tree`, `nested`, `layers`, `share` |
| How things affect each other | `network`, with + and − |
| Where things stand | `spectrum`, `quadrant`, `sets`, `compare` |
| How we know | `argument`, `worked`, `annotate` |
| Amounts | `bars`, `line`, `scatter` |
| A law or formula | `graph`, with sliders you can move |
| Position itself | `sketch`, for geometry, forces, light and layout |

`graph` replaces a shelf of separate models. It takes any formula, so the same tool shows interest, half-life, Ohm's law or a heart's output. Formulas are read by a small calculator in `core/formula.js`. They are never run as code.

What something looks like, such as an organ or a building, is left to the real pictures PRISM finds.

## Adding a tool for one subject

`src/js/features/visuals/special.js` holds tools for particular topics: supply and demand, price controls, probability trees, the normal curve, tax, forces, payoffs and others. Each one says which topics it suits, and is offered to the writer, and to you, only there. To add another:

1. Register it: `visualForm("name", { name, for, when:/topic words/i, how:"example lines", read:lines => data or null })`.
2. Draw it: `visualDraw.name = data => html`.

Nothing else needs changing. A general kind is the same without `when`, plus a line in `prompts/visuals.js` so the writer knows it.

## Under a lesson

**Add a diagram or model** lets you choose a kind, or leave PRISM to choose, and draws it with one AI call. **Write it yourself** shows an example and draws as you type, with no call. Diagrams in the lesson can be edited or removed there. **Hide the labels** turns a diagram into a quick test: tap a label to check it.

A diagram that can't be read is shown as its lines, so nothing is lost. Diagrams saved by earlier versions still open.
