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
