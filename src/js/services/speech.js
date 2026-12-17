/* ---------- Speech ---------- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const speech = { rec:null, on:false, walk:false, step:0 };
if (Rec || NATIVE) {
  speech.rec = NATIVE ? { start: () => NATIVE.listen(true), stop: () => NATIVE.listen(false) } : new Rec();
  speech.rec.continuous = true; speech.rec.interimResults = false; speech.rec.lang = navigator.language || "en-GB";
  speech.rec.onresult = e => {
    const t = e.results[e.results.length - 1][0].transcript.trim();
    if (speech.handle) return speech.handle(t);
    if (speech.walk) {
      if (/^(next|next step|done)\W*$/i.test(t)) { setMic(false); return walkStep(speech.step + 1); }
      if (/^(submit|grade|grade my answers)\W*$/i.test(t)) { setMic(false); return actions.evaluate(); }
    }
    const box = $(S.lastBox); if (!box) return;
    box.value += (box.value ? " " : "") + t; box.dispatchEvent(new Event("input", { bubbles:true }));
  };
  speech.rec.onend = () => { if (speech.on) setTimeout(() => { if (speech.on) try { speech.rec.start(); } catch {} }, NATIVE ? 350 : 0); };
  speech.rec.onerror = e => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") { setMic(false); toast(NATIVE ? "Microphone access is off. Allow it for PRISM in Android settings." : "Microphone access is blocked. Allow it in your browser's site settings.", true); }
    if (e.error === "no-service") { setMic(false); toast("This device has no speech recognition service. Install the Google app to dictate.", true); }
  };
  if (NATIVE) {
    window.__prismHeard = t => speech.rec.onresult({ results:[[{ transcript:t }]] });
    window.__prismMicEnd = () => speech.rec.onend();
    window.__prismMicErr = error => speech.rec.onerror({ error });
  }
}
function setMic(on) {
  if (!speech.rec) return toast("Dictation needs Chrome, Edge or Safari.", true);
  if (on === speech.on) return;
  speech.on = on;
  try { on ? speech.rec.start() : speech.rec.stop(); } catch {}
  $("micBtn").classList.toggle("rec", on); $("micLabel").textContent = on ? "Stop dictating" : "Dictate";
}
const stopSpeech = () => NATIVE ? NATIVE.stopSpeaking() : window.speechSynthesis?.cancel();
function speak(text, done, voice) {
  if (NATIVE) {
    const parts = (text.replace(/[*#_]/g, "").match(/[^.!?]+[.!?]*\s*/g) || [text]);
    // The second voice reads higher and a little faster, as in the browser. Older app versions only have one voice.
    const say = p => voice === "challenger" && NATIVE.speakAs ? NATIVE.speakAs(p, 1.35, 1.05) : NATIVE.speakAs ? NATIVE.speakAs(p, 1, 1) : NATIVE.speak(p);
    const next = () => { const p = parts.shift(); if (p) say(p); else { window.__prismSpoke = null; done?.(); } };
    window.__prismSpoke = next; return next();
  }
  if (!window.speechSynthesis) { toast("This browser can't read aloud.", true); return; }
  speechSynthesis.cancel();
  // Short pieces, because Chrome stops long utterances partway through.
  const parts = text.replace(/[*#_]/g, "").match(/[^.!?]+[.!?]*\s*/g) || [text];
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); if (voice === "challenger") { u.pitch = 1.35; u.rate = 1.05; } if (i === parts.length - 1 && done) u.onend = done; speechSynthesis.speak(u); }); // A second voice reads mistakes and disagreements.
}
/* Listening mode: reads the lecture, asks each check question, hears your answer and tells you how close it was. Free. */
function stopVoice() { speech.viva = false; speech.cards = false; speech.soc = false; speech.handle = null; speech.heard = ""; setMic(false); try { window.speechSynthesis?.cancel(); NATIVE?.stopSpeaking?.(); } catch {} }
function lectureViva(i) {
  const l = S.lecture; if (!l) return;
  if (i < 0) { speech.viva = true; return speak(`${l.title || l.topic}. ${l.overview || ""}`, () => lectureViva(0)); }
  if (!speech.viva) return;
  const x = l.sections[i]; if (!x) { speech.viva = false; return speak("That's the end of the lecture. Open the workout when you're ready."); }
  $("teach-" + i)?.scrollIntoView({ behavior:"smooth", block:"center" });
  const ask = () => x.check?.question && speech.rec ? speak(`Check your understanding. ${x.check.question} Say your answer, then say next.`, () => { speech.handle = t => vivaAnswer(i, t); setMic(true); }) : x.check?.question ? speak(`Check your understanding. ${x.check.question} The answer is: ${x.check.answer}`, () => lectureViva(i + 1)) : lectureViva(i + 1);
  const dispute = (l.conflicts || []).find(c => +c.section === i + 1);
  speak(`${x.heading}. ${x.teaching}`, () => x.pitfall?.mistake || dispute ? speak(dispute ? `But the sources disagree. ${dispute.issue}. ${dispute.why || ""}` : `A common mistake: ${x.pitfall.mistake}. ${x.pitfall.correct || ""}`, ask, "challenger") : ask());
}
function vivaAnswer(i, t) {
  if (/^(stop|end)\W*$/i.test(t)) return stopVoice();
  speech.heard = `${speech.heard || ""} ${t}`; if (!/\bnext\W*$/i.test(t)) return;
  setMic(false); speech.handle = null;
  const x = S.lecture.sections[i], said = speech.heard.replace(/\bnext\W*$/i, ""), want = stemsOf([x.check.answer]), got = new Set(stemsOf([said])), share = want.length ? want.filter(w => got.has(w)).length / want.length : 0; speech.heard = "";
  const box = $("chk-in-" + i); if (box) box.value = said.trim();
  speak(`${share >= .5 ? "That covers it." : share >= .25 ? "Partly." : "Not quite."} The answer is: ${x.check.answer}`, () => lectureViva(i + 1));
}
/* Hands-free flashcards: hears your answer, reads the back, then takes your grade by voice. */
function voiceCard() {
  if (!speech.cards) return;
  const c = queue().find(x => x.id === S.deck?.[0]); if (!c) { speech.cards = false; return speak("That's all your flashcards for now."); }
  speak(recallPair(c).front, () => { if (!speech.rec) return; speech.handle = t => {
    if (/^(stop|end)\W*$/i.test(t)) return stopVoice();
    const g = /^again\W*$/i.test(t) ? 1 : /^hard\W*$/i.test(t) ? 2 : /^(good|okay|ok)\W*$/i.test(t) ? 3 : /^easy\W*$/i.test(t) ? 4 : 0;
    if (S.voiceAsked && g) { S.voiceAsked = false; setMic(false); speech.handle = null; actions["flash-grade"]({ dataset:{ id:String(c.id), g:String(g) } }); return setTimeout(voiceCard, 300); }
    if (S.voiceAsked) return;
    S.voiceAsked = true; setMic(false); S.flip = true; renderQueue();
    speak(`The answer is: ${recallPair(c).back}. Say again, hard, good or easy.`, () => setMic(true));
  }; setMic(true); });
}
function walkStep(i) {
  if (!speech.walk) return;
  if (!S.cartridge) return speak("Generate a workout first.");
  if (i >= S.cartridge.length) return speak("That was the last step. Say submit to grade your answers.", () => { if (speech.walk) setMic(true); });
  speech.step = i; const c = S.cartridge[i];
  if (typeOf(c) !== "text") return walkStep(i + 1);
  S.lastBox = "ans-" + i;
  $(S.lastBox)?.scrollIntoView({ behavior:"smooth", block:"center" });
  speak(`Step ${i + 1}. ${c.stepTitle}. ${c.scenarioOrFlawedText || ""} ${c.question} Answer now, and say next when you finish.`, () => { if (speech.walk) setMic(true); });
}

