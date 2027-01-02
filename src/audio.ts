// Four pairs of 80 ms press and release excerpts per WAV.
// Recording provenance and edit points are listed in public/sounds/SOURCES.md.
export const sources = [
  {
    file: "red",
    name: "적축",
    color: "#d44d46",
    credit: "handygaber",
    board: "Corsair K95",
    id: 499773,
  },
  {
    file: "brown",
    name: "갈축",
    color: "#a16645",
    credit: "majod",
    board: "모델 미공개",
    id: 400167,
  },
  {
    file: "blue",
    name: "청축",
    color: "#418eda",
    credit: "EricsSoundschmiede",
    board: "Cherry 키보드 · 모델 미공개",
    id: 382057,
  },
  {
    file: "black",
    name: "흑축",
    color: "#242428",
    credit: "ujonathan",
    board: "Leopold FC980M PD · Cherry MX Black",
    id: 628325,
  },
  {
    file: "gateron-red",
    name: "게이트론 적축",
    color: "#ed6452",
    credit: "IRF1010N",
    board: "GMMK TKL · Gateron Red",
    id: 583085,
  },
  {
    file: "violet",
    name: "하코 바이올렛",
    color: "#9963bd",
    credit: "grcekh",
    board: "WhiteFox · Hako Violet",
    id: 546167,
  },
  {
    file: "yellow-mod",
    name: "개조 황축",
    color: "#ebbd48",
    credit: "zrrion",
    board: "Technics · Gateron Yellow (MX 상부 하우징 교체 및 윤활)",
    id: 665075,
  },
  {
    file: "fc660m",
    name: "갈축 FC660M",
    color: "#8f5737",
    credit: "stu556",
    board: "Leopold FC660M · Cherry MX Brown",
    id: 450282,
  },
];
const recordings = new Map<number, AudioBuffer>();
const failed = new Set<number>();
const slot = 0.08;
export function recording(sw: number) {
  return recordings.has(sw) ? sources[sw] : undefined;
}
export function audioLabel(sw: number) {
  return recording(sw)
    ? "스위치 녹음"
    : failed.has(sw)
      ? "녹음 오류"
      : "로딩 중";
}
export async function loadRecordings(refresh: () => void) {
  let decoder: OfflineAudioContext;
  try {
    if (!window.AudioContext) throw new Error("Web Audio unavailable");
    decoder = new OfflineAudioContext(1, 1, 48000);
  } catch {
    sources.forEach((_, i) => failed.add(i));
    refresh();
    return;
  }
  await Promise.all(
    sources.map(async ({ file }, sw) => {
      try {
        const response = await fetch(
          import.meta.env.BASE_URL + "sounds/" + file + ".wav",
        );
        if (!response.ok) throw new Error("Missing recording");
        const pack = await decoder.decodeAudioData(
          await response.arrayBuffer(),
        );
        if (pack.length !== 30720) throw new Error("Invalid recording");
        recordings.set(sw, pack);
      } catch {
        failed.add(sw);
      }
      refresh();
    }),
  );
}
let ctx: AudioContext | undefined;
export function unlock() {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext({ latencyHint: "interactive" });
  if (ctx.state === "suspended") void ctx.resume();
}
export function sound(sw: number, vol: number, code: string, up = false) {
  const pack = recordings.get(sw);
  if (!vol || !pack || !code) return;
  unlock();
  if (!ctx) return;
  const big =
    code === "Enter" ||
    code === "NumpadEnter" ||
    code === "Backspace" ||
    code.startsWith("Shift");
  const variant =
    code === "Space" ? 3 : big ? 2 : code.charCodeAt(code.length - 1) % 2;
  const s = ctx.createBufferSource(),
    g = ctx.createGain();
  s.buffer = pack;
  g.gain.value = (vol / 100) * (sw === 1 ? 0.58 : 0.8);
  s.connect(g).connect(ctx.destination);
  s.start(0, slot * (variant * 2 + Number(up)), slot);
}
