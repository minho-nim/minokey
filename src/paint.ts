import { hasLocator, capShape, capColor } from "./keycaps";
import { boards, layout, stem, boardWidth, H, type Design } from "./data";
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
    shell = board.shell;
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
    if (h >= 192)
      for (const dy of [-60, 60])
        box(base, center - 14, y + dy + 37, 28, 18, 4, "#79767a");
    base.restore();
    const p = design.points[code];
    if (p === -1) continue;
    const color = capColor(index, design.set, k);
    const { corner, inset, front, spherical } = capShape(index, k, p);
    const top = 6,
      faceH = h - top - front - 3,
      faceW = w - 2 * inset;
    const middle = top + faceH / 2;
    const dark =
      parseInt(color.slice(1, 3), 16) + parseInt(color.slice(3, 5), 16) < 258;
    caps.save();
    caps.translate(x, y);
    // Sloped skirt, rounded lip and dished typing surface.
    const bottom = shade(
      color,
      -Math.min(62, (parseInt(color.slice(1, 3), 16) * 0.36) | 0),
    );
    box(
      caps,
      2,
      2,
      w - 4,
      h - 4,
      corner + 1,
      grad(caps, 0, h, shade(color, 13), shade(color, -19), bottom),
    );
    const side = caps.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, "#ffffff23");
    side.addColorStop(inset / w, "#ffffff06");
    side.addColorStop(1 - inset / w, "#00000006");
    side.addColorStop(1, "#0004");
    box(caps, 2, 2, w - 4, h - 4, corner + 1, side);
    shadow(caps, 0.22, 4, 3);
    box(
      caps,
      inset - 2,
      top - 2,
      faceW + 4,
      faceH + 4,
      corner + 2,
      grad(
        caps,
        top,
        faceH,
        shade(color, 28),
        shade(color, 10),
        shade(color, -10),
      ),
    );
    shadow(caps);
    const space = code === "Space";
    const face = space
      ? grad(
          caps,
          top,
          faceH,
          shade(color, -9),
          shade(color, 11),
          color,
          shade(color, -15),
        )
      : spherical
        ? caps.createRadialGradient(
            w / 2,
            middle,
            1,
            w / 2,
            middle,
            Math.max(38, faceW * 0.54),
          )
        : caps.createLinearGradient(inset, 0, w - inset, 0);
    if (!space) {
      if (spherical) {
        face.addColorStop(0, shade(color, -10));
        face.addColorStop(0.75, color);
        face.addColorStop(1, shade(color, 10));
      } else {
        face.addColorStop(0, shade(color, 10));
        face.addColorStop(0.36, shade(color, -5));
        face.addColorStop(0.74, color);
        face.addColorStop(1, shade(color, 7));
      }
    }
    box(caps, inset, top, faceW, faceH, corner, face);
    box(
      caps,
      inset,
      top,
      faceW,
      faceH,
      corner,
      grad(caps, top, faceH, "#0000000b", "#ffffff00", "#ffffff14"),
    );
    caps.translate(0, middle - 42);
    if (p >= 0) {
      const s = Math.min(w - 6, 90);
      caps.translate((w - s) / 2, 45 - middle);
      point(caps, p, s, 90);
    } else {
      caps.fillStyle =
        dark || (index === 0 && design.set < 0) ? "#fafafa" : "#27262a";
      caps.textBaseline = "middle";
      function txt(
        str: string,
        left: number,
        top: number,
        size: number,
        align: CanvasTextAlign = "center",
      ) {
        caps.textAlign = align;
        caps.font =
          (index === 0 ? "600 " : "500 ") + size + "px Arial, sans-serif";
        caps.fillText(str, left, top, faceW - 5);
      }
      const centered = index === 0 || index === 1 || index === 4;
      if (label.includes("\n")) {
        const [latin, hangul] = label.split("\n");
        txt(latin, centered ? 48 : 29, centered ? 35 : 26, centered ? 30 : 26);
        caps.globalAlpha = 0.78;
        txt(hangul, centered ? 48 : 65, centered ? 60 : 57, 18);
        caps.globalAlpha = 1;
      } else if (!k.mod && label.length === 2) {
        const [normal, shifted] = label.replace("：", ":");
        txt(shifted, centered ? 48 : 29, 25, 21);
        txt(normal, centered ? 48 : 29, 56, 23);
      } else if (/^Numpad[0-9]$/.test(code)) {
        const sub = [
          "Ins",
          "End",
          "↓",
          "PgDn",
          "←",
          "",
          "→",
          "Home",
          "↑",
          "PgUp",
        ];
        txt(label, 28, 26, 24);
        txt(sub[+label], 51, 57, 16);
      } else if (code.startsWith("Arrow")) {
        txt(label, w / 2, 42, 34);
      } else if (!space) {
        const text =
          code === "ShiftLeft" || code === "ShiftRight"
            ? "⇧ Shift"
            : code === "Backspace"
              ? "← Backspace"
              : code === "Enter"
                ? "↵ Enter"
                : label;
        const left = !centered && w >= 144;
        txt(
          text,
          left ? inset + 9 : w / 2,
          42,
          code.startsWith("Numpad") && label.length === 1
            ? 29
            : label.length < 4
              ? 21
              : 18,
          left ? "left" : "center",
        );
      }
      if (hasLocator(k)) {
        box(caps, w / 2 - 11, 42 + faceH / 2 - 6, 22, 3, 1.5, "#0005");
        box(caps, w / 2 - 11, 42 + faceH / 2 - 7, 22, 2, 1, "#fff9");
      }
    }
    caps.restore();
  }
  return { base: base.canvas, caps: caps.canvas, switchColor: stem[sw] };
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
