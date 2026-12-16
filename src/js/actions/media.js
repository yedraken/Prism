/* ---------- Actions. Images, videos and pins ---------- */
Object.assign(actions, {
  "vis-del": el => { const v = S.visuals.splice(+el.dataset.i, 1)[0]; if (S.pinIdx === +el.dataset.i) S.pinIdx = null; if (v && v.type !== "image") { $("video").hidden = true; $("video").innerHTML = ""; } renderGallery(); packRefresh(); },
  "vis-type": el => { S.visType = el.dataset.t; document.querySelectorAll("#visType button").forEach(b => b.setAttribute("aria-pressed", b === el)); const q = $("visQ").value.trim(); if (q) return busy($("visBtn"), "Searching…", () => searchVisuals(q, S.visType)); },
  "vis-more": el => busy(el, "Loading…", () => searchVisuals($("visQ").value, S.visType || "all", true)),
  "sec-visuals": async el => {
    const x = S.lecture.sections[+el.dataset.i], q = `${S.lecture.topic} ${x.heading}`.slice(0, 80);
    setPane("sources"); $("visQ").value = q; $("visForm").scrollIntoView({ behavior:"smooth", block:"center" });
    return busy($("visBtn"), "Searching…", () => searchVisuals(q, S.visType || "all"));
  },
  "vis-all": el => { S.visuals.forEach(v => { v.sel = el.dataset.v === "1"; }); renderGallery(); packRefresh(); },
  "drop-card": el => { S.cards.splice(+el.dataset.i, 1); renderCards(); },
  "toggle-url": () => { $("urlForm").hidden = !$("urlForm").hidden; if (!$("urlForm").hidden) $("mediaUrl").focus(); },
  yt: el => playVideo(S.visuals[+el.dataset.i]),
  "close-video": () => { $("video").hidden = true; $("video").innerHTML = ""; },
  pinboard: el => {
    S.pinIdx = +el.dataset.i; S.pinHide = false; S.pinPending = null; const m = S.visuals[S.pinIdx];
    $("pinImg").src = m.url; $("pinTitle").textContent = m.title; $("pinDlg").showModal(); renderPins();
  },
  "pin-hide": () => { S.pinHide = !S.pinHide; renderPins(); },
  "pin-clear": () => { S.visuals[S.pinIdx].pins = []; S.pinPending = null; renderPins(); },
  "pin-cancel": () => { S.pinPending = null; renderPins(); },
  "pin-del": el => { S.visuals[S.pinIdx].pins.splice(+el.dataset.i, 1); renderPins(); },
});
