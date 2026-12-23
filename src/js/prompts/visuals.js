/* How a model may lay out teaching: formulas, tables and diagrams inside the text (core/blocks.js reads them). The wording never
   changes between lessons, so it sits at the start of a prompt, where providers can reuse it instead of reading it again. */
const TEXT_GUIDE = `Set the text out where it helps:
- **Bold** for a term at the point you define it. Lines starting "- " or "1. " when items are truly parallel. Otherwise plain paragraphs.
- Put every formula, variable and logical or mathematical symbol in LaTeX between single $ signs, and one that matters on its own line between $$. Write reactions as $\\ce{2H2 + O2 -> 2H2O}$. This is JSON, so double every backslash: "$\\\\frac{a}{b}$".
- Use a table when two or more things are compared on the same points, or for a truth table, conjugation, set of cases or data. Header row, then |---|---|, then rows. At most 4 columns and a few words in each cell.`;
/* The short form, for questions, answers and situations. */
const TEXT_SHORT = `Write formulas and symbols in LaTeX between $ signs, with every backslash doubled because this is JSON. Set data, cases or a truth table as a table: | a | b | rows with a |---|---| line under the header, each row on its own line.`;
const VISUAL_LINES = {
  flow:"steps, a chain of causes, or a decision. Step | note ⏎ and, indented under a question, ⏎ yes -> Outcome | note",
  cycle:"anything that returns to its start. Stage | note",
  tree:"kinds and sub-kinds. Indent to nest. Thing | note",
  nested:"what contains what. Indent to nest. Thing | note",
  timeline:"1871 | Event | why it matters",
  layers:"things stacked or ranked, top or outermost first. Layer | note",
  network:"what affects or relates to what. A -> B | + raises it ⏎ Start the note with + or - when one raises or lowers the other",
  spectrum:"where things sit between two ends. from: Low end ⏎ to: High end ⏎ 30 | Item | note ⏎ Positions run 0 to 100, or use real values with unit: and, if they span many powers of ten, scale: log",
  quadrant:"two qualities at once. x: Low -> High ⏎ y: Low -> High ⏎ 80, 20 | Item | note",
  sets:"what groups share. A | only in A ⏎ B | only in B ⏎ A + B | in both",
  argument:"claim: ... ⏎ because: ... ⏎ assumes: ... ⏎ but: ... ⏎ reply: ... ⏎ One per line",
  worked:"a calculation, proof, translation, case or method, line by line. $2x = 8$ | take 3 from both sides",
  annotate:"close reading of a passage, sentence, formula or code. The text with [key words] in brackets, then one line each: key words | note",
  share:"parts of a whole. Part | 78%",
  bars:"amounts given in the lecture. Label | 12 ⏎ Optional: series: A | B ⏎ y: what is measured",
  line:"change over time, from figures given in the lecture. 1950 | 2.5 ⏎ x: Year ⏎ y: Billions",
  scatter:"whether two amounts go together. 160 | 5 ⏎ x: Height ⏎ y: Shoe size",
  graph:"a law or formula the reader can move, for any quantity that depends on others. slider: r = 5 | 0 to 20 | Interest rate (%) ⏎ curve: y = 100*(1+r/100)^x | Savings ⏎ x: 0 to 40 | Years ⏎ y: Value (£) ⏎ out: T = 72/r | Years to double | years ⏎ A curve uses x. Leave curves out if only results matter. Write formulas here plainly, not in LaTeX",
  sketch:"only when position itself is the point: geometry, forces, light, layout. 100 wide, 70 high, 0 0 at top left. line 10 60 90 60 | ground ⏎ arrow 50 20 50 45 red | weight ⏎ circle 50 30 12 | Sun ⏎ rect 10 10 30 20 | box ⏎ dot 5 5 | P ⏎ arc 50 50 20 0 90 | θ ⏎ poly 20 60 80 60 80 20 fill | area"
};
/* Special tools are only mentioned to a lesson they suit, so adding more never makes other prompts longer. */
const specialVisuals = topic => [...visualForms].filter(([, x]) => x.when?.test(topic || ""));
function visualGuide(topic = "", most = "one or two") {
  return `${TEXT_GUIDE}
- Draw a diagram where seeing the shape of an idea beats reading it. Put it in the text at that exact point, inside a fence that opens with its kind and a title saying what to notice, one item per line, like this:
\`\`\`cycle: Why prices keep climbing
Prices rise | shopping costs more
Workers ask for more pay
Costs go up | so firms raise prices again
\`\`\`
Kinds, chosen by the shape of the idea and not by the subject. Here ⏎ means start a new line:
${Object.entries(VISUAL_LINES).map(([k, x]) => `${k} · ${x}`).join("\n")}
Labels up to 5 words, notes up to 12. Indent with two spaces. Usually ${most} tables or diagrams in all, and none where words do it better. Lead into each one in the sentence before it, and never repeat it in prose afterwards. Everything in it must be taught in the lecture. Label invented numbers as an example. Don't draw what something looks like, such as a face, an organ, a building or a map: real photographs and labelled pictures are found separately.`;
}
const specialGuide = topic => { const list = specialVisuals(topic).slice(0, 4); return list.length ? `\nThis topic also has ready-made interactive tools you can place the same way: ${list.map(([k, x]) => `\`\`\`${k}: title\n${x.how || ""}\`\`\` · ${x.for}`).join("\n")}` : ""; };
