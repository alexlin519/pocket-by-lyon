const motifs = [
  "Alpine",
  "Tulip",
  "Orbit",
  "Citrus",
  "Sail",
  "Moth",
  "Coast",
  "Brew",
];
const rules =
  "<p>Tap two identical stamps to collect them and reveal what’s underneath. The small number is the stack depth. The strip below a stamp previews the color underneath.</p><p>Look ahead by clearing deeper stacks first. If no matches remain, the desk automatically redeals the remaining stamps for 3 extra moves. A mismatch costs one move.</p><p>Try to collect every design without a redeal. You can undo a match, even after the desk rearranges.</p>";
let chosen = -1,
  highlight = [],
  total;
function deal(pool, seed) {
  const rand = random(seed),
    piles = Array.from({ length: 12 }, () => []);
  const pairs = [];
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < pool.filter((p) => p === i).length / 2; j++)
      pairs.push(i);
  while (pairs.length) {
    let face = pairs.splice(rand(pairs.length), 1)[0];
    // Place pairs in reverse play order. A winning route always exists.
    const order = piles
      .map((p, i) => [i, p.length ? p.length * 28 + rand(90) : 0, rand(10000)])
      .sort((a, b) => a[1] - b[1] || a[2] - b[2]);
    piles[order[0][0]].push(face);
    piles[order[1][0]].push(face);
  }
  return piles;
}
function init(saved) {
  total = [18, 12, 18, 24][mode];
  state = saved || {
    piles: deal(
      Array.from(
        { length: total * 2 },
        (_, i) => (Math.floor(i / 2) + serial) % 8,
      ),
      serial * 2143 + 1586,
    ),
    moves: 0,
    hints: 0,
    history: [],
    won: false,
  };
  chosen = -1;
  highlight = [];
}
function match() {
  let seen = new Map();
  for (const [i, p] of state.piles.entries())
    if (p.length) {
      let a = p.at(-1);
      if (seen.has(a)) return [seen.get(a), i];
      seen.set(a, i);
    }
  return [];
}
function tap(i) {
  const p = state.piles;
  if (state.won || !p[i].length) return;
  highlight = [];
  if (chosen < 0 || chosen === i) {
    chosen = chosen === i ? -1 : i;
    return render();
  }
  state.moves++;
  if (p[chosen].at(-1) !== p[i].at(-1)) {
    chosen = i;
    return render("Different stamps. Match the one you just picked.");
  }
  state.history.push(p.map((a) => a.slice()));
  p[chosen].pop();
  p[i].pop();
  chosen = -1;
  if (!p.flat().length) return win();
  if (!match().length) {
    state.piles = deal(p.flat(), serial * 4291 + state.history.length);
    state.moves += 3;
    return render("No pair left. Stamps redealt (+3 moves).");
  }
  render("Pair collected!");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const previous = state.history.at(-1);
    for (let [j, pile] of p.entries()) {
      if (pile.length === previous[j].length) continue;
      const ghost = document.createElement("img");
      ghost.alt = "";
      ghost.src =
        "../assets/" + motifs[previous[j].at(-1)].toLowerCase() + ".svg";
      const box = $("board").children[j].getBoundingClientRect();
      Object.assign(ghost.style, {
        position: "fixed",
        pointerEvents: "none",
        left: box.left + "px",
        top: box.top + "px",
        width: box.width + "px",
      });
      document.body.append(ghost);
      ghost.animate(
        [
          { transform: "scale(1)" },
          {
            transform: "translateY(-32px) scale(.56) rotate(12deg)",
            opacity: 0,
          },
        ],
        { duration: 285, easing: "ease-out" },
      ).onfinish = () => ghost.remove();
    }
  }
}
function render(message) {
  let count = state.history.length;
  $("board").innerHTML = state.piles
    .map((p, i) => {
      const a = motifs[p.at(-1)];
      const transform = ((i * 11 + p.length * 23) % 9) - 4;
      return (
        '<button class="pile ' +
        (chosen === i ? "chosen" : "") +
        (highlight.includes(i) ? " suggest" : "") +
        '" style="--tilt:' +
        transform +
        'deg" aria-pressed="' +
        (chosen === i) +
        '" ' +
        (!a
          ? 'disabled aria-label="Empty">'
          : 'aria-label="' +
            a +
            ", " +
            p.length +
            ' remaining">' +
            p
              .slice(1, 4)
              .map(
                (_, j) =>
                  '<i style="transform:translateY(' +
                  (j + 1) * 2 +
                  "px) rotate(" +
                  (-transform + j * 2) +
                  'deg)"></i>',
              )
              .join("") +
            (p.length > 1
              ? '<i class="peek" style="background:' +
                [
                  "#17675b",
                  "#df462e",
                  "#49419a",
                  "#ed9a16",
                  "#2378ba",
                  "#a9335a",
                  "#087e89",
                  "#9f5334",
                ][p.at(-2)] +
                '"></i>'
              : "") +
            '<img alt="" draggable="false" src="../assets/' +
            a.toLowerCase() +
            '.svg"><span>' +
            p.length +
            "</span>") +
        "</button>"
      );
    })
    .join("");
  for (const [i, b] of [...$("board").children].entries())
    b.onclick = () => {
      const kb = b.matches(":focus-visible");
      tap(i);
      if (kb) {
        let btn = $("board").children[i];
        (btn.disabled ? $("board").querySelector(":enabled") : btn)?.focus();
      }
    };
  const remaining = state.piles.flat();
  $("album").innerHTML = motifs
    .map(
      (m, i) =>
        '<img alt="' +
        m +
        '" src="../assets/' +
        m.toLowerCase() +
        '.svg" class="' +
        (!remaining.includes(i) ? "found" : "") +
        '">',
    )
    .join("");
  $("progress").textContent = count + " / " + total + " pairs";
  $("note").textContent =
    message ||
    (state.won
      ? "Collection complete! Try the next deal."
      : chosen === -1
        ? "Tap any stamp to begin a pair."
        : "Find another " + motifs[state.piles[chosen].at(-1)] + " stamp.");
  refresh();
}
$("undo").onclick = () => {
  chosen = -1;
  highlight = [];
  state.piles = state.history.pop();
  state.won = false;
  render("Last match undone.");
};
$("hint").onclick = () => {
  chosen = -1;
  highlight = match();
  state.hints++;
  render("Match the two outlined stamps.");
};
start();
