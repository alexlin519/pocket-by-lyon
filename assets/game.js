const game = document.body.className;
const now = new Date(),
  day = now.toISOString().slice(0, 10),
  dayIndex = Math.floor(now.getTime() / 86400000);
const qs = new URLSearchParams(location.search);
let daily = Number(qs.get("d"));
if (!Number.isInteger(daily) || daily < 20000 || daily > dayIndex)
  daily = dayIndex;
const valid = (v, max) =>
  Number.isInteger(+v) && +v > 0 && +v <= max ? +v : 0;
let mode = valid(qs.get("mode"), 3),
  num = valid(qs.get("n"), game === "moonbuoy" ? 60 : 9999) || 1,
  state,
  key,
  best,
  serial;
function random(seed) {
  let v = seed >>> 0;
  return function (max) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    return Math.floor((v / 4294967296) * max);
  };
}
function start(reset = false) {
  $("modal").close();
  $("mode").value = String(mode);
  serial = mode ? num : daily;
  key = game + "-v1-" + mode + "-" + serial;
  best = recall(key + "-best", null);
  $("number").textContent = mode
    ? "No. " + String(num).padStart(2, "0")
    : "Daily • " +
      new Date(daily * 86400000).toISOString().slice(0, 10) +
      " UTC";
  const url = new URL(location.href);
  url.search = mode
    ? "?mode=" + mode + "&n=" + num
    : daily === dayIndex
      ? ""
      : "?d=" + daily;
  try {
    history.replaceState(null, "", url);
  } catch {}
  init(reset ? null : recall(key, null));
  render();
}
function refresh() {
  $("undo").disabled = !state.history.length;
  $("record").textContent =
    state.moves +
    " moves" +
    (state.hints ? " · " + state.hints + " hints" : "") +
    (best !== null ? " · Best " + best : "");
  $("hint").disabled = state.won;
  remember(key, state);
}
function win() {
  state.won = true;
  let score = state.moves + state.hints * 3;
  best = best === null ? score : Math.min(best, score);
  remember(key + "-best", best);
  render();
  modal(
    '<div class="eyebrow">Edition complete</div><h2>' +
      (game === "moonbuoy" ? "Safe harbor!" : "Desk cleared!") +
      "</h2><p>" +
      state.moves +
      " moves · " +
      state.hints +
      " hints</p><p>Score " +
      score +
      " · Personal best " +
      best +
      '<br>Lower is better. Each hint adds 3.</p><div class="row"><button class="btn" id="again">Next puzzle ' +
      icon("arrow") +
      '</button><button id="send" class="btn outline">Share</button><button class="smallLink" data-close>View board</button></div>',
  );
  $("again").onclick = advance;
  $("send").onclick = share;
}
function advance() {
  if (!mode) {
    mode = game === "moonbuoy" ? 1 : 2;
    num = 1;
  } else num = (num % (game === "moonbuoy" ? 60 : 9999)) + 1;
  start();
}
async function share() {
  const here =
    location.protocol === "file:"
      ? document.querySelector("link[rel=canonical]").href + location.search
      : location.href;
  const link = new URL(here);
  if (!mode) link.searchParams.set("d", daily);
  const url = link.href;
  const text =
    document.querySelector("h1").textContent +
    " • " +
    $("number").textContent +
    (state.won
      ? " • Solved in " + state.moves + " moves with " + state.hints + " hints."
      : " • Try this puzzle!");
  const data = text + " " + url;
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(data);
    if ($("modal").open) {
      $("send").textContent = "Copied!";
    } else toast("Puzzle link copied");
  } catch {
    window.prompt("Copy this challenge", data);
  }
}
$("share").onclick = share;
$("next").onclick = advance;
$("mode").onchange = (e) => {
  mode = Number(e.target.value);
  daily = dayIndex;
  num = 1;
  start();
};
$("reset").onclick = () => {
  if (!state.moves || state.won) return start(true);
  modal(
    '<h2>Restart?</h2><p>This resets your moves for the current puzzle.</p><div class="row"><button class="btn" id="confirm">Restart</button><button class="btn outline" data-close>Cancel</button></div>',
  );
  $("confirm").onclick = () => start(true);
};
$("help").onclick = () =>
  modal(
    '<div class="eyebrow">How to play</div><h2>' +
      document.querySelector("h1").textContent +
      "</h2>" +
      rules +
      '<p>Daily puzzles change at midnight UTC. A hint adds 3 to your score. Undo keeps your move count.</p><div class="row"><button class="btn" data-close>Got it</button></div>',
  );
