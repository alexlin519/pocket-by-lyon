const rules =
  "<p>Tap a water tile to place a beacon. Tap again to mark it empty (×), and once more to clear it. Right-click also marks empty.</p><p>The numbers outside the board tell you how many beacons each row or column needs. A circle counts the beacons directly above, below, left and right of it. Diagonals never count.</p><p>Start with a zero. Mark those waters empty. If a line needs two more beacons and only two spaces are available, both must be beacons. Filled totals turn mint. Red means the count is impossible.</p>";
let n, solution, rocks, constraints, advice;
function init(saved) {
  n = [5, 5, 6, 7][mode];
  const entry = puzzles[n - 5][mode ? num - 1 : serial % 60];
  solution = new Set(entry.b);
  rocks = new Set(entry.r);
  state = saved || {
    cells: Array(n * n).fill(0),
    moves: 0,
    hints: 0,
    history: [],
    won: false,
  };
  advice = -1;
  const all = state.cells.map((_, i) => i).filter((i) => !rocks.has(i));
  function count(id, items, name) {
    return {
      id,
      items,
      name,
      target: items.filter((i) => solution.has(i)).length,
    };
  }
  constraints = [];
  for (let i = 0; i < n; i++) {
    constraints.push(
      count(
        "c" + i,
        all.filter((k) => k % n === i),
        "Column " + (i + 1),
      ),
    );
    constraints.push(
      count(
        "r" + i,
        all.filter((k) => Math.floor(k / n) === i),
        "Row " + (i + 1),
      ),
    );
  }
  for (let r of rocks)
    constraints.push(
      count(
        "b" + r,
        all.filter(
          (k) =>
            Math.abs((r % n) - (k % n)) +
              Math.abs(Math.floor(r / n) - Math.floor(k / n)) ===
            1,
        ),
        "Circle at " + place(r),
      ),
    );
}
function place(i) {
  return "R" + (Math.floor(i / n) + 1) + " C" + ((i % n) + 1);
}
function info(c) {
  const unmarked = c.items.filter((i) => !state.cells[i]);
  const need = c.target - c.items.filter((i) => state.cells[i] === 1).length;
  return {
    unmarked,
    need,
    cls:
      need < 0 || need > unmarked.length ? "wrong" : need === 0 ? "done" : "",
  };
}
function choose(i, mark = false) {
  if (rocks.has(i) || state.won) return;
  state.history.push([i, state.cells[i]]);
  state.cells[i] = mark
    ? state.cells[i] === 2
      ? 0
      : 2
    : (state.cells[i] + 1) % 3;
  state.moves++;
  advice = -1;
  if (state.cells.every((v, j) => (v === 1) === solution.has(j))) return win();
  render();
}
function render(message) {
  const board = $("board");
  board.style.setProperty("--n", n);
  let html = "<span></span>";
  function label(id) {
    const c = constraints.find((c) => c.id === id);
    return (
      '<div class="' +
      (id[0] === "b" ? "cell clue " : "count ") +
      info(c).cls +
      '" aria-label="' +
      c.name +
      " needs " +
      c.target +
      '"><span>' +
      c.target +
      "</span></div>"
    );
  }
  for (let j = 0; j < n; j++) html += label("c" + j);
  state.cells.forEach((v, i) => {
    if (i % n === 0) html += label("r" + Math.floor(i / n));
    if (rocks.has(i)) {
      html += label("b" + i);
      return;
    }
    html +=
      '<button data-i="' +
      i +
      '" class="cell ' +
      ["", "lit", "empty"][v] +
      (advice === i ? " advice" : "") +
      '" aria-label="' +
      place(i) +
      " " +
      ["water", "beacon", "marked empty"][v] +
      '">' +
      ["", '<img src="../assets/buoy.svg" alt="">', "×"][v] +
      "</button>";
  });
  board.innerHTML = html;
  board.querySelectorAll("button").forEach((b) => {
    const i = +b.dataset.i;
    b.onclick = () => {
      let kb = b.matches(":focus-visible");
      choose(i);
      if (kb) board.querySelector('[data-i="' + i + '"]').focus();
    };
    b.oncontextmenu = (e) => {
      e.preventDefault();
      choose(i, true);
    };
  });
  let problem = constraints.find((c) => info(c).cls === "wrong");
  $("progress").textContent =
    state.cells.filter((v) => v === 1).length +
    " / " +
    solution.size +
    " beacons";
  $("note").textContent =
    message ||
    (state.won
      ? "Every beacon is in place."
      : problem
        ? problem.name + " can’t meet its total."
        : "Tap to cycle · Beacon → Empty × → Clear");
  refresh();
}
$("undo").onclick = () => {
  let [i, v] = state.history.pop();
  state.cells[i] = v;
  advice = -1;
  state.won = false;
  render();
};
$("hint").onclick = () => {
  const wrong = state.cells.findIndex(
    (v, i) => v && (v === 1) !== solution.has(i),
  );
  state.hints++;
  if (wrong !== -1) {
    advice = wrong;
    return render(place(wrong) + " is incorrect. Try clearing it.");
  }
  for (let c of constraints) {
    let { need, unmarked } = info(c);
    if (unmarked.length && (need === 0 || need === unmarked.length)) {
      advice = unmarked[0];
      return render(
        c.name +
          (need
            ? " needs all remaining spaces. Place a beacon."
            : " is full. Mark this space empty."),
      );
    }
  }
};
start();
