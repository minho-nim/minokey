import { boards, sets, type Key } from "./data";

// Illustrative dimensions, in the same units as the 96-unit key pitch.
// Rows run from the function keys to the space bar.
const profiles = {
  OSA: {
    height: [60, 60, 53, 48, 49, 49],
    tilt: [-5, -5, -2, 1, 5, 5],
    dish: 5.2,
    corner: 15,
    inset: 13,
  },
  OEM: {
    height: [59, 59, 50, 45, 47, 47],
    tilt: [-6, -6, -3, 1, 5, 5],
    dish: 4,
    corner: 8,
    inset: 12,
  },
  Cherry: {
    height: [48, 48, 42, 37, 38, 38],
    tilt: [-4, -4, -2, 1, 4, 4],
    dish: 3.4,
    corner: 7,
    inset: 10,
  },
};
export function profileName(index: number) {
  return index === 0
    ? "OSA"
    : index === 1 || index === 3 || index === 4
      ? "OEM"
      : "Cherry";
}
export function hasLocator(key: Key) {
  return ["KeyF", "KeyJ", "Numpad5"].includes(key.code);
}
export function capShape(index: number, key: Key, point?: number) {
  const profile = profileName(index),
    spec = profiles[profile];
  const row = Math.max(0, Math.round((key.y - 57) / 96));
  const space = key.code === "Space";
  const artisan = point !== undefined && point >= 9;
  const depth = spec.height[row] + (artisan ? 18 : 0);
  return {
    depth,
    tilt: space || artisan ? 0 : spec.tilt[row],
    inset: spec.inset,
    corner: spec.corner,
    dish: artisan ? 0 : space ? -4 : spec.dish,
    spherical: profile === "OSA",
    front: Math.round(depth * 0.19 + spec.tilt[row] * 0.6),
  };
}

export function capColor(index: number, set: number, k: Key) {
  const { code } = k;
  const colors = sets[set]?.cap ?? boards[index].cap;
  const arrow = code.startsWith("Arrow");
  const f = /^F(\d+)$/.exec(code);
  const modifier = f ? +f[1] >= 5 && +f[1] <= 8 : k.mod;
  if (set >= 0)
    return colors[
      ["Escape", "Enter", "Space"].includes(code) ? 2 : modifier ? 1 : 0
    ];
  switch (index) {
    case 0:
      if (code === "Enter") return colors[2];
      break;
    case 3:
      if (code === "Enter") return "#a6bdae";
      if (code === "Space") return colors[2];
      break;
    case 5:
    case 6:
      if (arrow || code === "Enter" || code === "Space") return colors[2];
      break;
    case 7:
      if (
        code === "Space" ||
        code === "Enter" ||
        code === "NumpadEnter" ||
        arrow
      )
        return colors[2];
      if (
        k.y === 36 ||
        code === "NumLock" ||
        /^Numpad(Divide|Multiply|Subtract)/.test(code)
      )
        return code === "Escape" ? colors[2] : colors[1];
      break;
  }
  return colors[code === "Escape" ? 2 : modifier ? 1 : 0];
}
