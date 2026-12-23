// The play control of the royal gate (ZURIEL 23.12.2026). Nothing of the video is asked for before it is pressed; then the poster leaves, the gate takes the video's own
// shape and it plays. The function is self-contained: the first document carries this very function (postGatePlayerScript2029), so the reader plays the video before the
// application has started, and the page then takes over the same player, still playing (adoptGatePlayer2029).
export function playGateVideo2029(control) {
  var gate = control && control.closest(".sod29-reading-cover"), player = gate && gate.querySelector(".sod29-gate-player video,.sod29-gate-player iframe");
  if (!player || gate.getAttribute("data-playing")) return null;
  var shape = function (ratio) { if (ratio > 0) gate.style.setProperty("--gate-ratio", String(Math.round(Math.min(2, Math.max(0.56, ratio)) * 1000) / 1000)); };
  if (player.localName === "iframe") {
    var sides = (player.style.aspectRatio || "16 / 9").split("/").map(Number);
    shape(sides[0] / (sides[1] || 1));
    var address = new URL(player.getAttribute("src"), location.href);
    address.searchParams.set("autoplay", "1");
    player.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    player.setAttribute("allowfullscreen", "");
    player.src = address.href; // before the deferred frame is released, so the player is asked for once
    player.setAttribute("loading", "eager");
  } else {
    var poster = control.querySelector("img");
    player.addEventListener("loadedmetadata", function () { shape(player.videoWidth / player.videoHeight); }, { once: true });
    player.controls = true;
    if (!player.getAttribute("poster") && poster) player.poster = poster.currentSrc || poster.src;
  }
  gate.setAttribute("data-playing", "true");
  gate.querySelector(".sod29-gate-player").removeAttribute("inert");
  player.focus({ preventScroll: true });
  if (player.play) { var started = player.play(); if (started && started.catch) started.catch(function () { /* the player's own controls stay for the reader */ }); }
  return player;
}

export function postGatePlayerScript2029(articleId) {
  return `<script data-sod-article-first-gate>(function(){var p=${playGateVideo2029.toString()};var a=document.getElementById(${JSON.stringify(String(articleId))}),b=a&&a.querySelector(".sod29-gate-play");if(b)b.addEventListener("click",function(){p(b)})})()</script>`;
}

// The document's player was started before the page arrived: the page's gate takes the very same nodes, so it does not start again. Where the browser can move a live node
// (moveBefore) it keeps playing without a stop; elsewhere the video continues from its place.
export function adoptGatePlayer2029(documentArticle, pageArticle) {
  const from = documentArticle?.querySelector(".sod29-reading-cover[data-playing]"), to = pageArticle?.querySelector(".sod29-reading-cover"), stand = to?.querySelector(".sod29-gate-player");
  if (!from || !stand) return false;
  const nodes = [...from.querySelector(".sod29-gate-player").childNodes], video = from.querySelector(".sod29-gate-player video"), playing = Boolean(video && !video.paused);
  stand.replaceChildren();
  for (const node of nodes) { if (stand.moveBefore) { try { stand.moveBefore(node, null); continue; } catch { /* a detached or refused move: the plain one */ } } stand.append(node); }
  to.style.setProperty("--gate-ratio", from.style.getPropertyValue("--gate-ratio"));
  to.dataset.playing = "true"; stand.removeAttribute("inert");
  if (playing && video.paused) video.play()?.catch(() => {});
  return true;
}

// A picture whose size nobody told the page (a Post opened from inside the site): its place is kept from the start and it is shown when it arrives, whole and in its own shape,
// so its thin line of gold is around the picture itself and nothing beside it moves. A picture that could not be read shows its own words in the window.
export function showGatePicture2029(gate, image) {
  if (gate?.dataset.gateFit !== "arriving") return;
  const ratio = image?.naturalWidth / image?.naturalHeight;
  if (ratio > 0 && Number.isFinite(ratio)) gate.style.setProperty("--gate-shown", String(Math.round(ratio * 1000) / 1000));
  gate.dataset.gateFit = ratio > 0 && Number.isFinite(ratio) ? "shown" : "within";
}
