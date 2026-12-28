// Independent enumerator: try all row patterns, pruning by vertical and local counts.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const source = (name) =>
  fs.readFileSync(path.resolve(__dirname, "..", name), "utf8");
const puzzles = vm.runInNewContext(source("moonbuoy/levels.js") + "\npuzzles");
function verify({ b, r }, n) {
  const board = Array(n * n).fill(0),
    blocked = new Set(r),
    target = new Set(b);
  const rows = Array(n).fill(0),
    cols = Array(n).fill(0);
  for (let i of b) {
    rows[Math.floor(i / n)]++;
    cols[i % n]++;
    assert(!blocked.has(i));
  }
  const groups = r.map((i) => {
    const neighbors = [];
    for (let j = 0; j < n * n; j++) {
      if (
        Math.abs(Math.floor(j / n) - Math.floor(i / n)) +
          Math.abs((i % n) - (j % n)) ===
          1 &&
        !blocked.has(j)
      )
        neighbors.push(j);
    }
    return [neighbors, neighbors.filter((j) => target.has(j)).length];
  });
  let count = 0;
  const choices = rows.map((quota, i) => {
    const options = [];
    for (let k = 0; k < 2 ** n; k++) {
      const marks = [];
      for (let j = 0; j < n; j++) if (k & (1 << j)) marks.push(j);
      if (marks.length === quota && !marks.some((j) => blocked.has(i * n + j)))
        options.push(marks);
    }
    return options;
  });
  function walk(row) {
    if (row === n) {
      count++;
      return;
    }
    for (let marks of choices[row]) {
      if (marks.some((j) => cols[j] === 0)) continue;
      for (let j of marks) {
        cols[j]--;
        board[row * n + j] = 1;
      }
      const valid = groups.every(([indices, total]) => {
        let remain = total,
          open = 0;
        for (let i of indices) {
          if (i < (row + 1) * n) remain -= board[i];
          else open++;
        }
        return remain >= 0 && remain <= open;
      });
      if (valid && cols.every((c) => c < n - row)) walk(row + 1);
      for (let j of marks) {
        cols[j]++;
        board[row * n + j] = 0;
      }
    }
  }
  walk(0);
  assert.equal(count, 1);
}
test("Moonbuoy: 180 unique layouts, each with exactly one solution", () => {
  const seen = new Set();
  for (const [size, series] of puzzles.entries())
    for (const puzzle of series) {
      seen.add(JSON.stringify(puzzle));
      verify(puzzle, 5 + size);
    }
  assert.equal(seen.size, 180);
});
test("Postpile: 3,000 seeded deals have a move and every redeal can finish", () => {
  const mock = {
    document: { body: { className: "postpile" } },
    location: { search: "" },
    URLSearchParams,
    $: () => ({}),
  };
  const deal = vm.runInNewContext(
    source("assets/game.js") +
      "\n" +
      source("postpile/play.js").replace(/start\(\);?\s*$/, "") +
      "\n;deal",
    mock,
  );
  for (const total of [12, 18, 24])
    for (let seed = 1; seed <= 1000; seed++) {
      let p = deal(
        Array.from({ length: total * 2 }, (_, i) => Math.floor(i / 2) % 8),
        seed,
      );
      for (let left = total; left; left--) {
        let i = p.findIndex(
          (s, k) =>
            s.length && p.some((a, l) => l > k && s.at(-1) === a.at(-1)),
        );
        assert(i >= 0);
        const j = p.findIndex((s, k) => k > i && s.at(-1) === p[i].at(-1));
        p[i].pop();
        p[j].pop();
        if (
          left > 1 &&
          !p.some(
            (s, k) =>
              s.length && p.some((a, l) => l > k && s.at(-1) === a.at(-1)),
          )
        )
          p = deal(p.flat(), seed + left);
      }
      assert.equal(p.flat().length, 0);
    }
});
