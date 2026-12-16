/* The second half of a split lecture. The cards arrive behind the lecture, so it can open first. */
function backgroundCards(l) {
  S.cardsJob = (async () => {
    try {
      const r = await ai(cardsPrompt({ l }), { job:"lecture", background:true });
      l.reviewCards = r.reviewCards || []; l.flashcards = r.flashcards || [];
      scrubIds(l); if (S.lecture?.id === l.id) saveSession(); packRefresh();
    } catch (e) { if (!e.capped) noteError("background cards", e); } // Cards can still be made from Choose review cards.
    S.cardsJob = null;
  })();
}
