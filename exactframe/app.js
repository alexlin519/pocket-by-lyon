let image,
  offsetX = 0,
  offsetY = 0,
  turn = 0,
  drag;
const preview = $("preview");
const hasInput = () => !!image;
function center() {
  offsetX = offsetY = 0;
  $("zoom").value = 1;
}
function clearInput() {
  image = null;
  turn = 0;
  center();
  preview.width = 1;
  preview.height = 1;
}
async function loadFiles(files) {
  const next = await picture(files[0]);
  clearInput();
  image = next;
  $("filename").textContent =
    files[0].name + " · " + image.naturalWidth + " × " + image.naturalHeight;
  if (files.length > 1) say("Using the first image only.");
}
function draw(c) {
  const w = c.width,
    h = c.height,
    g = context(c);
  const iw = turn % 2 ? image.naturalHeight : image.naturalWidth,
    ih = turn % 2 ? image.naturalWidth : image.naturalHeight;
  const scale = Math.max(w / iw, h / ih) * Number($("zoom").value);
  const x = Math.max(0, ((iw * scale) / w - 1) / 2),
    y = Math.max(0, ((ih * scale) / h - 1) / 2);
  offsetX = Math.max(-x, Math.min(x, offsetX));
  offsetY = Math.max(-y, Math.min(y, offsetY));
  g.save();
  g.translate(w * (0.5 + offsetX), h * (0.5 + offsetY));
  g.rotate((turn * Math.PI) / 2);
  g.scale(scale, scale);
  g.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  g.restore();
  return scale;
}
function paint() {
  const w = +$("w").value,
    h = +$("h").value;
  if (!w || !h || w > 6000 || h > 6000) return;
  const scale = 960 / Math.max(w, h);
  preview.width = Math.max(1, Math.round(w * scale));
  preview.height = Math.max(1, Math.round(h * scale));
  draw(preview);
}
preview.onpointerdown = (e) => {
  if (active) return;
  preview.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, offsetX, offsetY];
};
preview.onpointermove = (e) => {
  if (active || !drag) return;
  offsetX = drag[2] + (e.clientX - drag[0]) / preview.clientWidth;
  offsetY = drag[3] + (e.clientY - drag[1]) / preview.clientHeight;
  changed();
};
preview.onlostpointercapture = () => (drag = null);
preview.onkeydown = (e) => {
  if (active || !e.key.startsWith("Arrow")) return;
  e.preventDefault();
  offsetX += 0.02 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
  offsetY += 0.02 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
  changed();
};
$("zoom").oninput = changed;
$("rotate").onclick = () => {
  turn = (turn + 1) % 4;
  center();
  changed();
};
async function convert(cap) {
  let w = +$("w").value,
    h = +$("h").value;
  if (w * h > 16000000) throw Error("Keep the output below 16 megapixels.");
  say("Finding the best fit…");
  const c = canvas(w, h),
    scale = draw(c);
  let top = 0.99,
    low = 0.05,
    blob = await jpeg(c, top);
  if (blob.size >= cap) {
    blob = await jpeg(c, low);
    if (blob.size >= cap)
      throw Error(
        "Cannot fit at these dimensions. Raise the KB limit or reduce the pixels.",
      );
    for (let i = 0; i < 8; i++) {
      let mid = (low + top) / 2,
        b = await jpeg(c, mid);
      if (b.size < cap) {
        blob = b;
        low = mid;
      } else top = mid;
    }
  } else low = top;
  c.width = 1;
  const note =
    (scale > 1.01 ? "Enlarged from the original. " : "") +
    (low < 0.5 ? "Strong compression. " : "") +
    "Check sharpness before submitting.";
  return {
    blob,
    name: "exactframe-" + w + "x" + h + ".jpg",
    pages: [blob],
    details: w + " × " + h,
    note,
  };
}
dirty();
