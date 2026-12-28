const $ = (id) => document.getElementById(id);
const glyphs = {
  arrow: "M4 12H20m-7-7 7 7-7 7",
  external: "M6 18 18 6M7 6h11v11",
  back: "M20 12H4m7-7-7 7 7 7",
  undo: "m8 4-6 6 6 6M3 10h11a6 6 0 0 1 0 12h-2",
  redo: "M3 11a9 9 0 1 1 2.6 7M3 4v7h7",
  hint: "M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4",
  share: "M12 15V2M7 7l5-5 5 5M5 11H3v10h18V11h-2",
  download: "M12 3v13m-5-5 5 5 5-5M3 17v4h18v-4",
  add: "M5 12h14M12 5v14",
  remove: "M6 6l12 12M18 6 6 18",
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  lock: "M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3M12 15v2",
  check: "M4 13l5 5L20 6",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5M12 7v.2",
};
function icon(i) {
  return (
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    glyphs[i] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
let toastTimer;
function toast(t) {
  let e = $("toast");
  e.hidden = false;
  e.textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (e.hidden = true), 2900);
}
function modal(content) {
  let el = $("modal");
  el.innerHTML = content;
  if (!el.open) el.showModal();
  el.querySelectorAll("[data-close]").forEach(
    (b) => (b.onclick = () => el.close()),
  );
}
function remember(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}
function recall(k, f) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
}
