// One WAV per switch, with four alternating press/release pairs at 80 ms each.
// See public/sounds/SOURCES.md for original recordings and edit points.
export const sources = [
  { file: "red", credit: "handygaber", board: "Corsair K95", id: 499773 },
  { file: "brown", credit: "majod", board: "모델 미공개", id: 400167 },
  {
    file: "blue",
    credit: "EricsSoundschmiede",
    board: "Cherry 키보드 · 모델 미공개",
    id: 382057,
  },
];
const recordings = new Map<number, AudioBuffer>();
const slot = 0.08;
export function recording(sw: number) {
  return recordings.has(sw) ? sources[sw] : undefined;
}
export function audioLabel(sw: number) {
  return recording(sw) ? "스위치 녹음" : "합성음";
}
export async function loadRecordings(onReady: () => void) {
  if (!window.OfflineAudioContext || !window.AudioContext) return;
  const decoder = new OfflineAudioContext(1, 1, 48000);
  await Promise.all(
    sources.map(async ({ file }, sw) => {
      try {
        const response = await fetch(
          import.meta.env.BASE_URL + "sounds/" + file + ".wav",
        );
        if (!response.ok) return;
        const pack = await decoder.decodeAudioData(
          await response.arrayBuffer(),
        );
        if (pack.length !== 30720) return;
        recordings.set(sw, pack);
        onReady();
      } catch {
        // Maintain the labelled synthesized preset if this download fails.
      }
    }),
  );
}
let ctx: AudioContext | undefined,
  out: GainNode,
  bank: AudioBuffer[] = [];
export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    out = ctx.createGain();
    out.connect(ctx.destination);
    for (let i = 0; i < 8; i++) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.14, ctx.sampleRate);
      const data = b.getChannelData(0);
      let brown = 0;
      for (let n = 0; n < data.length; n++) {
        const t = n / ctx.sampleRate;
        const noise = Math.random() * 2 - 1;
        brown = 0.72 * brown + 0.28 * noise;
        const ring = (f: number, r: number) =>
          Math.sin(Math.PI * 2 * f * t) * Math.exp(-r * t);
        const tone = [1, 0.96, 1.1, 0.8, 0.88, 1.21, 0.76, 1][i];
        let sample =
          0.24 * ring(326 * tone, 63) +
          0.17 * ring(662 * tone, 90) +
          0.1 * ring(1337 * tone, 140) +
          brown * 0.65 * Math.exp(-142 * t);
        if (i !== 3) sample += noise * 0.27 * Math.exp(-295 * t);
        if (i === 2 || i === 1 || i === 5 || i === 6) {
          const dt = t - (i === 5 ? 0.024 : 0.008);
          if (dt > 0)
            sample +=
              (i === 1 ? 0.26 : 0.65) *
              (noise +
                0.65 * Math.sin(2 * Math.PI * dt * (i === 1 ? 1800 : 4300))) *
              Math.exp(-dt * 310);
        }
        if (i === 4) sample += 0.16 * ring(510, 70) + 0.11 * ring(204, 45);
        if (i === 3) sample *= 0.45;
        if (i === 5) sample += brown * 0.18 * Math.exp(-50 * t);
        data[n] = sample;
      }
      bank.push(b);
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
}
export function sound(
  board: number,
  sw: number,
  vol: number,
  code: string,
  up = false,
) {
  if (!vol) return;
  unlock();
  if (!ctx) return;
  const s = ctx.createBufferSource(),
    g = ctx.createGain();
  const big =
    code === "Space" ||
    code === "Enter" ||
    code === "NumpadEnter" ||
    code === "Backspace" ||
    code.startsWith("Shift");
  const pack = recordings.get(sw);
  if (pack) {
    const variant =
      code === "Space" ? 3 : big ? 2 : code.charCodeAt(code.length - 1) % 2;
    s.buffer = pack;
    g.gain.value = (vol / 100) * (sw === 1 ? 0.58 : 0.8);
    s.connect(g).connect(out);
    s.start(0, slot * (variant * 2 + Number(up)), slot);
    return;
  }
  s.buffer = bank[up ? 7 : sw];
  s.playbackRate.value =
    [1.02, 1.14, 0.88, 0.93, 1.09, 0.97, 1.06, 0.91][board] *
    (up ? 1.3 : 1) *
    (code === "Space" ? 0.65 : big ? 0.82 : 1) *
    (0.97 + Math.random() * 0.06);
  g.gain.value = (vol / 100) * (up ? (sw === 3 ? 0.1 : 0.29) : 0.8);
  s.connect(g).connect(out);
  s.start();
}
