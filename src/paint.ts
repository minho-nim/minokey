import { boards, sets, layout, stem, boardWidth, H, type Design } from "./data";
const image = new Image();
image.src = import.meta.env.BASE_URL + "tray.png";
export const ready = image.decode();
type C = CanvasRenderingContext2D;
function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
function shade(hex: string, n: number) {
  let v = parseInt(hex.slice(1), 16);
  return (
    "rgb(" +
    [v >> 16, (v >> 8) & 255, v & 255]
      .map((x) => Math.min(255, Math.max(0, x + n)))
      .join(",") +
    ")"
  );
}
function grad(c: C, y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function box(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function shadow(c: C, amount = 0, blur = 0, offset = 0) {
  c.shadowColor = "rgba(0,0,0," + amount + ")";
  c.shadowBlur = blur;
  c.shadowOffsetY = offset;
}
export function mat() {
  const c = canvas(320, 320);
  for (let y = 0; y < 320; y++)
    for (let x = 0; x < 320; x++) {
      const t = Math.PI / 4;
      const v =
        36 +
        Math.sin(x * t * 2 + 0.6 * Math.cos(y * t)) * 4 +
        Math.cos(y * t * 2) * 3 +
        Math.sin((x + y) * t) * 4 +
        Math.random() * 17 -
        8;
      c.fillStyle = "rgb(" + v + "," + v + "," + (v + 4) + ")";
      c.fillRect(x, y, 1, 1);
    }
  return c.canvas.toDataURL();
}
const rects = [
  [120, 202],
  [341, 202],
  [556, 202],
  [800, 201],
  [1016, 197],
  [1231, 199],
  [115, 419],
  [339, 419],
  [555, 419],
  [803, 418],
  [1021, 420],
  [1242, 421],
  [108, 645],
  [335, 645],
  [550, 645],
  [802, 647],
  [1022, 647],
  [1249, 647],
];
export function point(c: C, i: number, w: number, h: number) {
  if (!image.naturalWidth) return;
  const n = (i % 3) + Math.floor((i % 9) / 3) * 6 + (i >= 9 ? 3 : 0);
  const [x, y] = rects[n];
  c.save();
  c.beginPath();
  c.roundRect(0, 0, w, h, 10);
  c.clip();
  c.drawImage(image, x, y, 191, 199, 0, 0, w, h);
  c.restore();
}
export function drawCap(c: C, i: number) {
  point(c, i, c.canvas.width, c.canvas.height);
}
export function paint(index: number, design: Design, sw: number) {
  const board = boards[index],
    shell = board.shell,
    colors = sets[design.set]?.cap || board.cap;
  const W = boardWidth(index);
  const base = canvas(W, H),
    caps = canvas(W, H);
  const radius = [37, 24, 30, 33, 30, 41, 36, 32][index];
  box(
    base,
    0,
    0,
    W,
    H,
    radius,
    grad(base, 0, H, shade(shell, 8), shade(shell, -42), shade(shell, -76)),
  );
  box(
    base,
    1,
    1,
    W - 2,
    H - 14,
    radius,
    grad(base, 0, H, shade(shell, 39), shell, shade(shell, -14)),
  );
  box(
    base,
    5,
    6,
    W - 10,
    H - 26,
    radius - 4,
    grad(base, 0, H, shade(shell, 6), shade(shell, -4)),
  );
  if (index === 1) box(base, 28, H - 11, W - 56, 5, 2, "#8dcaff");
  if (!index) {
    shadow(base, 0.8, 12, 6);
    box(base, 1385, 30, 105, 105, 53, "#141416");
    shadow(base);
    box(base, 1389, 31, 96, 96, 50, grad(base, 25, 96, "#53535a", "#19191b"));
    box(base, 1435, 37, 4, 15, 2, "#ddddda");
    for (let i = 0; i < 3; i++)
      box(base, 1544 + i * 44, 380, 14, 9, 4, i ? "#191919" : "#fd784f");
  }
  if (index === 6) {
    box(base, 178, 48, 9, 70, 4, "#b8d6fe");
    shadow(base, 0.48, 9, 5);
    box(
      base,
      1473,
      24,
      119,
      119,
      60,
      grad(base, 24, 119, "#fefefe", "#77797e"),
    );
    shadow(base);
    box(
      base,
      1480,
      31,
      105,
      105,
      53,
      grad(base, 31, 105, "#c4c5c7", "#fafaf8"),
    );
    box(base, 1530, 34, 5, 16, 2, "#727885");
  }
  if (index === 7) box(base, 1503, 96, 9, 145, 4, "#272627");
  if (index === 5)
    box(base, 1514, 380, 277, 7, 3, grad(base, 380, 7, "#9aa1ab", "#dcefff"));
  for (const k of layout(index)) {
    const { x, y, w, h, code, label } = k;
    const rainbow = index === 4 || index === 6;
    shadow(base, 0.3, 5, 3);
    box(
      base,
      x - 1,
      y - 1,
      w + 2,
      h + 2,
      10,
      rainbow ? "hsl(" + ((x / 6 + y / 4) % 360) + " 80% 76%)" : "#28262a",
    );
    shadow(base);
    const center = x + w / 2;
    base.save();
    base.translate(0, (h - 96) / 2);
    box(base, center - 33, y + 14, 66, 69, 9, "#999995");
    box(
      base,
      center - 29,
      y + 17,
      58,
      58,
      6,
      grad(base, y + 17, 58, "#e9e7e1", "#767478"),
    );
    box(base, center - 22, y + 23, 44, 46, 5, "#37353b");
    shadow(base, 0.8, 4, 4);
    box(base, center - 6, y + 28, 12, 34, 1, stem[sw]);
    box(base, center - 17, y + 39, 34, 12, 1, stem[sw]);
    shadow(base);
    if (w >= 192)
      for (const dx of [27, w - 27])
        box(base, x + dx - 9, y + 30, 18, 30, 4, "#79767a");
    base.restore();
    const p = design.points[code];
    if (p === -1) continue;
    const pop =
      code === "Escape" ||
      (index >= 6 && code.startsWith("Arrow")) ||
      ((index >= 5 || design.set >= 0) && ["Enter", "Space"].includes(code));
    const color =
      colors[
        pop
          ? 2
          : k.mod && !(y === 36 && x < 1508 && (x < 608 || x >= 1100))
            ? 1
            : 0
      ];
    const dark =
      parseInt(color.slice(1, 3), 16) + parseInt(color.slice(3, 5), 16) < 258;
    caps.save();
    caps.translate(x, y);
    const bg = grad(
      caps,
      0,
      94,
      shade(color, 15),
      shade(color, -20),
      shade(color, -54),
    );
    box(caps, 2, 2, w - 4, h - 4, 12, bg);
    let side = caps.createLinearGradient(1, 0, w - 1, 0);
    side.addColorStop(0, "#fff3");
    side.addColorStop(10 / w, "#ffffff06");
    side.addColorStop(1 - 10 / w, "#00000003");
    side.addColorStop(1, "#0004");
    box(caps, 2, 2, w - 4, h - 4, 12, side);
    shadow(caps, 0.19, 4, 3);
    box(
      caps,
      8,
      3,
      w - 16,
      h - 18,
      10,
      grad(caps, 3, 78, shade(color, 46), shade(color, 5), shade(color, -6)),
    );
    shadow(caps);
    box(
      caps,
      9.5,
      5,
      w - 19,
      h - 22,
      9,
      grad(caps, 5, 74, shade(color, -5), color, shade(color, 7)),
    );
    caps.translate(0, (h - 96) / 2);
    if (p >= 0) {
      const s = Math.min(w - 6, 90);
      caps.translate((w - s) / 2, 2);
      point(caps, p, s, 90);
    } else {
      caps.fillStyle = dark || color === "#dc4336" ? "#fafafa" : "#27262a";
      caps.textBaseline = "middle";
      function txt(
        str: string,
        left: number,
        top: number,
        size: number,
        align: CanvasTextAlign = "center",
      ) {
        caps.textAlign = align;
        caps.font = "600 " + size + "px Arial, sans-serif";
        caps.fillText(str, left, top);
      }
      if (label.includes("\n")) {
        const [a, b] = label.split("\n");
        txt(a, 31, 29, 29);
        txt(b, 62, 57, 20);
      } else if (!k.mod && code !== "Space") {
        txt(label.replace("：", ":"), w / 2, 42, 26);
      } else
        txt(
          label,
          w / 2,
          43,
          code.startsWith("Arrow")
            ? 38
            : code.startsWith("F") || label.length < 4
              ? 23
              : 21,
        );
    }
    caps.restore();
  }
  return { base: base.canvas, caps: caps.canvas };
}
const previews = new Map<number, HTMLCanvasElement>();
export function thumb(el: HTMLCanvasElement, index: number, design: Design) {
  const stock = design.set < 0 && !Object.keys(design.points).length;
  const cached = previews.get(index);
  if (cached && stock) {
    el.getContext("2d")!.drawImage(cached, 0, 0);
    return;
  }
  const a = paint(index, design, boards[index].sw);
  const ctx = el.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, el.width, el.height);
  for (const part of [a.base, a.caps])
    ctx.drawImage(part, 0, 0, el.width, el.height);
  if (stock) {
    const c = canvas(el.width, el.height);
    c.drawImage(el, 0, 0);
    previews.set(index, c.canvas);
  }
}
