/* Models often write LaTeX in JSON with one backslash where JSON needs two. "\alpha" makes the whole reply unreadable, and
   "\frac" quietly becomes a form feed followed by "rac". Doubling just those backslashes saves the reply and the formula. */
const TEX_ESCAPES = new Set(("begin beta bar big bigg bigl bigr bigcup bigcap binom bmod boldsymbol bot bowtie bullet backslash because boxed " +
  "frac forall flat " + "nabla neq neg nmid not notin nolimits nonumber nsubseteq nparallel " +
  "rangle rceil rfloor rho right rightarrow rightharpoonup rightleftharpoons rm rtimes " +
  "tan tanh tau text textbf textit textrm tfrac theta therefore tilde times to top triangle triangleq trianglelefteq").split(" "));
function fixEscapes(json) {
  return String(json).replace(/\\(\\|["\/]|u[0-9a-fA-F]{4}|[a-zA-Z]+|[\s\S])/g, (all, x) => {
    if (x === "\\" || x === '"' || x === "/" || /^u[0-9a-fA-F]{4}$/.test(x)) return all;
    if ("bfnrt".includes(x[0]) && !TEX_ESCAPES.has(x)) return all;
    return "\\\\" + x;
  });
}
/* The object in a reply. Only a fence around the whole reply is dropped: one inside a string is a diagram or some code. */
function readJson(text) {
  const t = String(text), a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b < a) return null;
  const body = t.slice(a, b + 1), fixed = fixEscapes(body);
  for (const s of fixed === body ? [body] : [fixed, body]) { try { return JSON.parse(s); } catch {} }
  // Line breaks typed straight into a string, which some models do inside a table or a diagram.
  try { let inside = false, out = ""; for (let i = 0; i < fixed.length; i++) { const c = fixed[i]; if (c === "\\") { out += c + (fixed[++i] ?? ""); continue; } if (c === '"') inside = !inside; out += inside && c === "\n" ? "\\n" : inside && c === "\r" ? "" : inside && c === "\t" ? "\\t" : c; } return JSON.parse(out); } catch { return null; }
}
/* The finished objects of a list inside a reply that is still arriving. */
function jsonList(text, key) {
  const at = text.indexOf(`"${key}"`), open = at < 0 ? -1 : text.indexOf("[", at), out = []; if (open < 0) return { items:out, more:false };
  let start = -1, deep = 0, str = false, i = open + 1;
  for (; i < text.length; i++) {
    const c = text[i];
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") { if (!deep++) start = i; } else if (c === "}" && deep && !--deep) { const x = readJson(text.slice(start, i + 1)); if (x) out.push(x); start = -1; } else if (c === "]" && !deep) return { items:out, more:false };
  }
  return { items:out, more:start >= 0 };
}
/* A lesson's text in pieces of about a hundred words for reading as cards. A table or a diagram is never cut. */
function textPieces(text, small = 80, big = 145) {
  const out = []; let block = "", count = 0;
  const add = (part, sep, n) => { if (count >= small && count + n > big) { out.push(block); block = ""; count = 0; } block += (block ? sep : "") + part; count += n; };
  let sep = "\n\n";
  for (const piece of String(text).split(/(```[^\n]*\n[\s\S]*?\n[ \t]*```|(?:^[ \t]*\|.*(?:\n|$)){2,})/m)) {
    if (!piece?.trim()) continue;
    if (/^\s*(```|\|)/.test(piece)) { add(piece.trim(), "\n", 45); sep = "\n"; continue; }
    const bits = piece.trim().split(/((?<=[.!?])\s+(?=[A-Z0-9“‘])|\n\n+)/);
    for (let i = 0; i < bits.length; i += 2) if (bits[i].trim()) add(bits[i].trim(), i ? bits[i - 1] : sep, bits[i].trim().split(/\s+/).length);
    sep = "\n";
  }
  if (block) out.push(block);
  return out;
}
