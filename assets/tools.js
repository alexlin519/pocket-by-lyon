const isPhoto = document.body.className === "exactframe";
let active = false,
  output = "",
  previewURLs = [];
const fields = [...document.querySelectorAll("fieldset input,fieldset select")];
function say(text = "", error = false) {
  $("status").textContent = text;
  $("status").className = error ? "error" : "";
}
function dirty() {
  document.querySelectorAll("#pages small").forEach((b) => b.remove());
  if (output) URL.revokeObjectURL(output);
  output = "";
  previewURLs.forEach((s) => URL.revokeObjectURL(s));
  previewURLs = [];
  $("save").removeAttribute("href");
  $("ready").hidden = true;
  $("build").hidden = false;
  say();
  $("build").disabled = active || !hasInput();
  for (let b of document.querySelectorAll(".presets button"))
    b.classList.toggle(
      "active",
      b.dataset.size.split(",").every((n, i) => +n === +fields[i].value),
    );
}
function busy(flag) {
  active = flag;
  document.querySelectorAll("button,input,select").forEach((e) => {
    if (flag) {
      e.dataset.disabled = String(e.disabled);
      e.disabled = true;
    } else e.disabled = e.dataset.disabled === "true";
  });
  $("build").disabled = flag || !hasInput();
}
function picture(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Use JPG, PNG or WebP images only.");
  if (file.size > 32000000) throw Error("Choose images under 32 MB each.");
  return new Promise((resolve, reject) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.naturalWidth * img.naturalHeight > 50000000)
        reject(Error("This image is too large. Try one below 50 megapixels."));
      else resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(Error("Could not read this image. Try a different file."));
    };
    img.src = url;
  });
}
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function context(c) {
  const g = c.getContext("2d", { alpha: false });
  if (!g) throw Error("Not enough memory for this size. Try smaller images.");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  return g;
}
const jpeg = (c, q) =>
  new Promise((res, rej) =>
    c.toBlob(
      (b) =>
        b && b.type === "image/jpeg"
          ? res(b)
          : rej(Error("Image encoding failed. Try a smaller size.")),
      "image/jpeg",
      q,
    ),
  );
function fmt(size) {
  return size < 1000000
    ? (size / 1000).toFixed(2) + " KB"
    : (size / 1000000).toFixed(3) + " MB";
}
async function take(files) {
  if (active || !files.length) return;
  dirty();
  busy(true);
  try {
    await loadFiles(files);
  } catch (e) {
    say(e.message, true);
  } finally {
    busy(false);
    $("file").value = "";
    show();
  }
}
function show() {
  let on = hasInput();
  $("drop").hidden = on;
  $("loaded").hidden = !on;
  $("build").disabled = active || !on;
  if (on) paint();
}
$("choose").onclick = () => $("file").click();
$("file").onchange = (e) => take([...e.target.files]);
$("remove").onclick = () => {
  clearInput();
  dirty();
  show();
};
document.ondragover = (e) => {
  e.preventDefault();
  document.body.classList.add("drag");
};
document.ondragleave = (e) => {
  if (!e.relatedTarget) document.body.classList.remove("drag");
};
document.ondrop = (e) => {
  e.preventDefault();
  document.body.classList.remove("drag");
  take([...e.dataTransfer.files]);
};
document.onpaste = (e) => {
  if (e.clipboardData.files.length) take([...e.clipboardData.files]);
};
function changed() {
  dirty();
  if (hasInput() && isPhoto) paint();
}
fields.forEach((el) => (el.oninput = changed));
document.querySelectorAll(".presets button").forEach(
  (b) =>
    (b.onclick = () => {
      b.dataset.size.split(",").forEach((v, i) => (fields[i].value = v));
      changed();
    }),
);
$("build").onclick = async () => {
  if (!hasInput() || active) return;
  if (!fields.every((e) => e.value && e.checkValidity()))
    return say(
      isPhoto
        ? "Enter whole pixels from 1 to 6000 and a limit of 1–50,000 KB."
        : "Use a limit from 0.05 to 50 MB.",
      true,
    );
  dirty();
  busy(true);
  try {
    const cap = Math.round(+$("limit").value * (isPhoto ? 1000 : 1000000));
    const { blob, name, pages, details, note } = await convert(cap);
    if (blob.size >= cap)
      throw Error("Cannot fit these settings. Raise the file limit.");
    output = URL.createObjectURL(blob);
    previewURLs = pages.map((p) => URL.createObjectURL(p));
    $("save").href = output;
    $("save").download = name;
    $("size").textContent = fmt(blob.size) + " · " + details;
    $("size").title = blob.size.toLocaleString() + " bytes";
    $("build").hidden = true;
    $("ready").hidden = false;
    say(note);
  } catch (e) {
    say(e.message, true);
  } finally {
    busy(false);
  }
};
$("inspect").onclick = () => {
  let index = 0;
  modal(
    '<div class="row spread"><button class="smallLink" id="viewZoom">Actual size</button><button class="smallLink" data-close>Close ×</button></div><div id="viewer"><img id="actual" alt="Export preview"></div><div id="pager" class="row spread"><button id="prev">← Previous</button><span id="position"></span><button id="next">Next →</button></div>',
  );
  $("pager").hidden = isPhoto;
  function page() {
    $("actual").src = previewURLs[index];
    $("viewer").scrollTo(0, 0);
    $("prev").disabled = index === 0;
    $("next").disabled = index === previewURLs.length - 1;
    $("position").textContent = index + 1 + " / " + previewURLs.length;
  }
  $("viewZoom").onclick = () => {
    $("viewZoom").textContent = $("actual").classList.toggle("actual")
      ? "Fit to view"
      : "Actual size";
  };
  $("prev").onclick = () => {
    index--;
    page();
  };
  $("next").onclick = () => {
    index++;
    page();
  };
  page();
};
