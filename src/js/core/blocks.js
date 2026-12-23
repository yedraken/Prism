/* Lesson text in pieces: paragraphs, lists, tables, formulas on their own line, code, and diagrams. A diagram is written in the text
   itself, between fences, so it sits exactly where the words need it and survives saving, syncing and editing like any other text:
   ```cycle: The water cycle
   Evaporation | the sun lifts water from the sea
   ``` */
const keepBars = line => line.replace(/\$[^$\n]+\$/g, m => m.replace(/(?<!\\)\|/g, "\\|")); // |x| inside a formula is not a cell edge
const tableCells = line => keepBars(line.trim()).replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(x => x.trim().replace(/\\\|/g, "|"));
const isTableRule = line => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line || "") && /-/.test(line) && line.includes("|");
function readTable(lines) {
  const rows = lines.filter(l => l.trim() && !isTableRule(l)).map(tableCells);
  if (rows.length < 2 || rows[0].length < 2) return null;
  const n = Math.min(8, rows[0].length);
  const rule = lines.find(isTableRule), sides = rule ? tableCells(rule).map(x => /^:-+:$/.test(x) ? "center" : /-:$/.test(x) ? "right" : "") : [];
  return { head:rows[0].slice(0, n), rows:rows.slice(1, 41).map(r => Array.from({ length:n }, (_, i) => r[i] ?? "")), sides:Array.from({ length:n }, (_, i) => sides[i] || (rows.slice(1).every(r => /^[−–+\-£$€]?[\d.,\s]+(%|[a-zA-Z°]{0,3})?$/.test(r[i] || "0") && /\d/.test(r[i] || "")) ? "right" : "")) };
}
function splitBlocks(text) {
  const lines = String(text ?? "").replace(/\r/g, "").split("\n"), out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], fence = /^\s*(```+|~~~+)\s*(.*)$/.exec(line);
    if (fence) {
      const mark = fence[1].slice(0, 3), body = []; let shut = false;
      while (++i < lines.length) { if (lines[i].trim().startsWith(mark) && !/^\s*(```+|~~~+)\s*\w/.test(lines[i])) { shut = true; break; } body.push(lines[i]); }
      const m = /^([\w-]+)\s*[:\-–]?\s*(.*)$/.exec(fence[2].trim());
      out.push({ type:"fence", form:(m?.[1] || "").toLowerCase(), title:(m?.[2] || "").trim(), body:body.join("\n"), open:!shut });
      continue;
    }
    if (!line.trim()) continue;
    const math = /^\s*(\$\$|\\\[)/.exec(line);
    if (math) {
      const end = math[1] === "$$" ? "$$" : "\\]"; let s = line.trim(), j = i;
      while (s.indexOf(end, 2) < 0 && j + 1 < lines.length && j - i < 30) s += "\n" + lines[++j];
      const at = s.indexOf(end, 2);
      if (at > 0) { out.push({ type:"math", text:s.slice(0, at + 2).replace(/\n/g, " ") }); i = j; const rest = s.slice(at + 2).trim(); if (rest) out.push({ type:"text", text:rest }); continue; }
    }
    if (line.includes("|") && isTableRule(lines[i + 1])) {
      let j = i; while (j < lines.length && lines[j].includes("|") && lines[j].trim()) j++;
      const table = readTable(lines.slice(i, j));
      if (table) { out.push({ type:"table", ...table }); i = j - 1; continue; }
    }
    const head = /^\s*#{1,6}\s+(.+)$/.exec(line);
    if (head) { out.push({ type:"head", text:head[1].replace(/\s*#+$/, "") }); continue; }
    const mark = /^(\s*)([-*•]|\d{1,2}[.)])\s+(\S.*)$/;
    if (mark.test(line)) {
      const items = [], first = mark.exec(line), numbered = /\d/.test(first[2]); let j = i;
      for (; j < lines.length; j++) {
        const m = mark.exec(lines[j]);
        if (m) items.push({ text:m[3], deep:m[1].length >= first[1].length + 2 });
        else if (/^\s{2,}\S/.test(lines[j]) && items.length) items[items.length - 1].text += " " + lines[j].trim();
        else if (!lines[j].trim() && mark.test(lines[j + 1] || "") && /\d/.test(mark.exec(lines[j + 1])[2]) === numbered) continue;
        else break;
      }
      if (items.length > 1 || !numbered) { out.push({ type:"list", numbered, start:numbered ? parseInt(first[2]) : 1, items }); i = j - 1; continue; }
    }
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) { const all = [quote[1]]; while (/^\s*>/.test(lines[i + 1] || "")) all.push(lines[++i].replace(/^\s*>\s?/, "")); out.push({ type:"quote", text:all.join(" ") }); continue; }
    out.push({ type:"text", text:line.trim() });
  }
  return out;
}
/* The words alone, for reading aloud, counting and quick excerpts. */
function proseOf(text) {
  return splitBlocks(text).filter(b => b.type !== "fence" && b.type !== "table").map(b => b.type === "list" ? b.items.map(x => x.text).join("\n") : b.text).join("\n").replace(/\*\*([^*\n]+)\*\*/g, "$1").trim();
}
/* Simple formulas as characters, for labels inside a drawing, where typeset maths can't go. */
const TEX_CHARS = { alpha:"α", beta:"β", gamma:"γ", delta:"δ", epsilon:"ε", theta:"θ", lambda:"λ", mu:"μ", pi:"π", rho:"ρ", sigma:"σ", tau:"τ", phi:"φ", omega:"ω", Delta:"Δ", Sigma:"Σ", Omega:"Ω", times:"×", cdot:"·", div:"÷", pm:"±", leq:"≤", le:"≤", geq:"≥", ge:"≥", neq:"≠", ne:"≠", approx:"≈", infty:"∞", to:"→", rightarrow:"→", Rightarrow:"⇒", implies:"⇒", iff:"⇔", leftrightarrow:"↔", rightleftharpoons:"⇌", neg:"¬", lnot:"¬", land:"∧", wedge:"∧", lor:"∨", vee:"∨", forall:"∀", exists:"∃", in:"∈", subset:"⊂", cup:"∪", cap:"∩", sum:"∑", int:"∫", sqrt:"√", circ:"°", partial:"∂", nabla:"∇", therefore:"∴", because:"∵", quad:" ", qquad:" ", eta:"η", zeta:"ζ", kappa:"κ", nu:"ν", xi:"ξ", chi:"χ", psi:"ψ", varepsilon:"ε", varphi:"φ", vartheta:"θ", Gamma:"Γ", Theta:"Θ", Lambda:"Λ", Pi:"Π", Phi:"Φ", Psi:"Ψ", Xi:"Ξ", propto:"∝", sim:"∼", simeq:"≃", cong:"≅", equiv:"≡", ll:"≪", gg:"≫", mp:"∓", ast:"∗", star:"⋆", bullet:"•", ldots:"…", dots:"…", cdots:"⋯", notin:"∉", ni:"∋", subseteq:"⊆", supset:"⊃", supseteq:"⊇", emptyset:"∅", varnothing:"∅", setminus:"∖", prod:"∏", oint:"∮", angle:"∠", perp:"⊥", parallel:"∥", degree:"°", prime:"′", hbar:"ℏ", ell:"ℓ", oplus:"⊕", otimes:"⊗", vdash:"⊢", models:"⊨", top:"⊤", bot:"⊥", Box:"□", Diamond:"◇", mid:"|", vert:"|", lvert:"|", rvert:"|", langle:"⟨", rangle:"⟩", lfloor:"⌊", rfloor:"⌋", lceil:"⌈", rceil:"⌉", leftarrow:"←", gets:"←", uparrow:"↑", downarrow:"↓", longrightarrow:"→", mapsto:"↦", Leftarrow:"⇐", Leftrightarrow:"⇔", longleftrightarrow:"↔" };
const UPPER = { 0:"⁰", 1:"¹", 2:"²", 3:"³", 4:"⁴", 5:"⁵", 6:"⁶", 7:"⁷", 8:"⁸", 9:"⁹", "+":"⁺", "-":"⁻", "−":"⁻", n:"ⁿ", "(":"⁽", ")":"⁾" };
const LOWER = { 0:"₀", 1:"₁", 2:"₂", 3:"₃", 4:"₄", 5:"₅", 6:"₆", 7:"₇", 8:"₈", 9:"₉", "+":"₊", "-":"₋" };
function plainMath(text, powers = true) {
  const swap = map => (all, a, b) => { const s = a ?? b; return [...s].every(c => map[c]) ? [...s].map(c => map[c]).join("") : all[0] === "^" ? "^" + s : "_" + s; };
  let out = String(text ?? "").replace(/\\ce\{([^{}]*)\}/g, (_, x) => x.replace(/([A-Za-z)\]])(\d+)/g, (_, a, d) => a + [...d].map(c => LOWER[c]).join("")).replace(/<=>/g, "⇌").replace(/->/g, "→"))
    .replace(/\\(?:text|mathrm|mathbf|textbf|operatorname)\{([^{}]*)\}/g, "$1").replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\sqrt\{([^{}]*)\}/g, "√($1)").replace(/\\(?:vec|hat|bar|overline|underline|tilde|dot|mathbb|mathcal|mathit|boldsymbol)\{([^{}]*)\}/g, "$1").replace(/\\(?:left|right|big|Big|bigg|displaystyle|limits)(?![A-Za-z])\.?/g, "")
    .replace(/\\([A-Za-z]+)/g, (all, k) => TEX_CHARS[k] ?? k).replace(/\\[,;: !]/g, " ")
    .replace(/_(?:\{([^{}]*)\}|([0-9+\-]))/g, swap(LOWER)).replace(/\$\$?|\\[()[\]]/g, "");
  if (powers) out = out.replace(/\*\*/g, "").replace(/\^(?:\{([^{}]*)\}|([−-]?\d+|[n+\-−]))/g, swap(UPPER)); else out = out.replace(/\^\{([^{}]*)\}/g, "^($1)");
  return out.replace(/[{}]/g, "").trim();
}
