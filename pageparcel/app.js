const images = [];
const hasInput = () => !!images.length;
function clearInput() {
  images.length = 0;
  $("pages").replaceChildren();
  $("filename").textContent = "";
}
$("add").onclick = () => $("file").click();
async function loadFiles(files) {
  if (files.length + images.length > 24)
    throw Error("Choose up to 24 images in total.");
  const pending = [];
  for (let i = 0; i < files.length; i++) {
    say("Preparing image " + (i + 1) + " of " + files.length + "…");
    const img = await picture(files[i]);
    const scale = Math.min(
      1,
      2400 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const w = Math.max(1, Math.round(img.naturalWidth * scale)),
      h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = canvas(w, h);
    context(c).drawImage(img, 0, 0, w, h);
    const source = await jpeg(c, 0.95);
    c.width = 70;
    c.height = 86;
    const ratio = Math.min(70 / w, 86 / h);
    context(c).drawImage(
      img,
      (70 - w * ratio) / 2,
      (86 - h * ratio) / 2,
      w * ratio,
      h * ratio,
    );
    const thumb = c.toDataURL("image/jpeg", 0.82);
    c.width = 1;
    img.removeAttribute("src");
    pending.push({ source, thumb, w, h, name: files[i].name, turn: 0 });
  }
  images.push(...pending);
  say();
}
function paint() {
  $("pages").replaceChildren();
  $("filename").textContent = "Page order";
  $("count").textContent = images.length + " / 24";
  images.forEach((img, i) => {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
      "<span>" +
      (i + 1) +
      '</span><img alt=""><span class="filename"></span><div class="actions"></div>';
    row.querySelector("img").src = img.thumb;
    row.querySelector("img").style.transform =
      "rotate(" + img.turn * 90 + "deg)";
    const label = row.querySelector(".filename");
    const name = document.createElement("span");
    name.textContent = img.name;
    const favor = document.createElement("button");
    favor.setAttribute("aria-pressed", String(!!img.priority));
    favor.setAttribute(
      "aria-label",
      "Prioritize fine print on page " + (i + 1),
    );
    favor.textContent = img.priority ? "★ Priority" : "☆ Priority";
    favor.onclick = () => {
      img.priority = !img.priority;
      favor.setAttribute("aria-pressed", String(img.priority));
      favor.textContent = img.priority ? "★ Priority" : "☆ Priority";
      dirty();
    };
    label.append(name, favor);
    for (let [key, label, disabled] of [
      ["up", "Move up", i === 0],
      ["down", "Move down", i === images.length - 1],
      ["redo", "Rotate", false],
      ["remove", "Remove", false],
    ]) {
      const b = document.createElement("button");
      b.disabled = disabled;
      b.innerHTML = icon(key);
      b.title = label;
      b.setAttribute("aria-label", label + " page " + (i + 1));
      b.onclick = () => {
        if (key === "remove") images.splice(i, 1);
        else if (key === "redo") img.turn = (img.turn + 1) % 4;
        else
          images.splice(i + (key === "up" ? -1 : 1), 0, images.splice(i, 1)[0]);
        dirty();
        show();
      };
      row.lastElementChild.append(b);
    }
    $("pages").append(row);
  });
}
// PDF 1.4, one JPEG XObject per page. Only constant ASCII and numeric fields
// enter PDF syntax. Filenames and image metadata never become PDF objects.
function pack(pages, paper) {
  const chunks = [],
    offsets = [0];
  let bytes = 0;
  function add(s) {
    chunks.push(s);
    bytes += typeof s === "string" ? s.length : s.size;
  }
  function object(id) {
    offsets[id] = bytes;
    add(id + " 0 obj\n");
  }
  add("%PDF-1.4\n%");
  add(new Blob([new Uint8Array([226, 227, 207, 211])]));
  add("\n");
  object(1);
  add("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  object(2);
  add(
    "<< /Type /Pages /Count " +
      pages.length +
      " /Kids [" +
      pages.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "] >>\nendobj\n",
  );
  pages.forEach(({ blob, w, h }, i) => {
    const id = 3 + 3 * i;
    let [pw, ph] =
      paper === "a4"
        ? [595, 842]
        : paper === "letter"
          ? [612, 792]
          : [(w * 792) / Math.max(w, h), (h * 792) / Math.max(w, h)];
    if (paper !== "auto" && w > h) [pw, ph] = [ph, pw];
    const pad = paper === "auto" ? 0 : 16,
      k = Math.min((pw - 2 * pad) / w, (ph - 2 * pad) / h);
    const fmt = (n) => n.toFixed(3);
    const cmd =
      "q\n" +
      [w * k, 0, 0, h * k, (pw - w * k) / 2, (ph - h * k) / 2]
        .map(fmt)
        .join(" ") +
      " cm\n/Im Do\nQ\n";
    object(id);
    add(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
        fmt(pw) +
        " " +
        fmt(ph) +
        "] /Resources << /XObject << /Im " +
        (id + 2) +
        " 0 R >> >> /Contents " +
        (id + 1) +
        " 0 R >>\nendobj\n",
    );
    object(id + 1);
    add(
      "<< /Length " +
        cmd.length +
        " >>\nstream\n" +
        cmd +
        "endstream\nendobj\n",
    );
    object(id + 2);
    add(
      "<< /Type /XObject /Subtype /Image /Width " +
        w +
        " /Height " +
        h +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        blob.size +
        " >>\nstream\n",
    );
    add(blob);
    add("\nendstream\nendobj\n");
  });
  const xref = bytes;
  add("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  offsets
    .slice(1)
    .forEach((off) => add(String(off).padStart(10, "0") + " 00000 n \n"));
  add(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      xref +
      "\n%%EOF\n",
  );
  return new Blob(chunks, { type: "application/pdf" });
}
async function convert(cap) {
  const paper = $("paper").value;
  const settings = [
    [2400, 0.95],
    [2200, 0.82],
    [1800, 0.72],
    [1500, 0.65],
    [1230, 0.58],
    [990, 0.52],
    [780, 0.46],
    [600, 0.4],
  ];
  // Try giving starred pages a two-step head start, then taper it off at
  // the smallest available setting so a priority cannot make a job fail.
  const extra =
    images.some((img) => img.priority) && images.some((img) => !img.priority)
      ? 2
      : 0;
  for (let step = 0; step < settings.length + extra; step++) {
    const pages = [];
    let sum = 0;
    for (let img of images) {
      const index = Math.max(
        0,
        Math.min(settings.length - 1, step - (img.priority ? extra : 0)),
      );
      const [length, q] = settings[index];
      say(
        "Fitting pages · " +
          length +
          " px · " +
          (pages.length + 1) +
          " of " +
          images.length,
      );
      const scale = Math.min(1, length / Math.max(img.w, img.h)),
        w = Math.max(1, Math.round(img.w * scale)),
        h = Math.max(1, Math.round(img.h * scale));
      const [width, height] = img.turn % 2 ? [h, w] : [w, h];
      let blob = img.source;
      if (scale !== 1 || img.turn || q !== 0.95) {
        const pic = await picture(img.source),
          c = canvas(width, height),
          g = context(c);
        g.translate(width / 2, height / 2);
        g.rotate((img.turn * Math.PI) / 2);
        g.drawImage(pic, -w / 2, -h / 2, w, h);
        blob = await jpeg(c, q);
        c.width = 1;
        pic.removeAttribute("src");
      }
      sum += blob.size;
      if (sum >= cap) break;
      pages.push({ blob, w: width, h: height });
    }
    if (pages.length !== images.length) continue;
    const blob = pack(pages, paper);
    if (blob.size < cap) {
      document.querySelectorAll("#pages .filename").forEach((el, i) => {
        const b = document.createElement("small");
        b.textContent =
          pages[i].w + " × " + pages[i].h + " · " + fmt(pages[i].blob.size);
        b.title = b.textContent;
        el.append(b);
      });
      return {
        blob,
        pages: pages.map((p) => p.blob),
        name: "pageparcel-" + pages.length + ".pdf",
        details: pages.length + (pages.length === 1 ? " page" : " pages"),
        note:
          (step >= 4 ? "Strong compression. " : "") +
          "Preview each scan for clarity. Check paper layout in the downloaded PDF.",
      };
    }
  }
  throw Error(
    "Cannot fit without losing more detail. Remove pages or increase the limit.",
  );
}
dirty();
