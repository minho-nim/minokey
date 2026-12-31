export const boards = [
  {
    name: "Keychron V3 Max",
    shell: "#26272b",
    cap: ["#474b53", "#24252b", "#dc4336"],
    sw: 0,
  },
  {
    name: "DROP CTRL",
    shell: "#555962",
    cap: ["#a6aebc", "#414752", "#7f8897"],
    sw: 1,
  },
  {
    name: "MonsGeek M3",
    shell: "#c5c6c9",
    cap: ["#eeece7", "#333439", "#25262a"],
    sw: 2,
  },
  {
    name: "LUMINKEY80 V1",
    shell: "#e2d7bd",
    cap: ["#f4ead5", "#b8ad98", "#dfa949"],
    sw: 0,
  },
  {
    name: "Ducky One 3 TKL",
    shell: "#f8f7f5",
    cap: ["#fefeff", "#f5f6fc", "#ffffff"],
    sw: 3,
  },
  {
    name: "AULA F87 Pro",
    shell: "#eeeae2",
    cap: ["#faf6eb", "#c4c4c6", "#a6c7e5"],
    sw: 4,
  },
];
export const switches = ["적축", "갈축", "청축", "저소음 적축", "회목축"];
export const stem = ["#d44d46", "#a16645", "#418eda", "#ce8286", "#777578"];
export const sets = [
  { name: "흑백", cap: ["#faf9f5", "#292932", "#3a3a41"] },
  { name: "레트로 베이지", cap: ["#f1e4cf", "#bda88f", "#d97d4c"] },
  { name: "말차 크림", cap: ["#fcf4da", "#b0bf91", "#749667"] },
  { name: "딸기우유", cap: ["#fff1f0", "#f6b6ca", "#e67b98"] },
];
export const art = [
  "초승달",
  "리본",
  "새싹",
  "발자국",
  "카세트",
  "구름",
  "찻잔",
  "딸기",
  "별",
  "검은 고양이",
  "딸기 케이크",
  "미니 컴퓨터",
  "말차 푸딩",
  "설산",
  "달걀 프라이",
  "버섯",
  "크루아상",
  "고양이 발바닥",
];
export type Design = { set: number; points: Record<string, number> };
export type Saved = { id: string; board: number; name: string; design: Design };
export const empty = (): Design => ({ set: -1, points: {} });
export type Key = {
  code: string;
  label: string;
  x: number;
  y: number;
  w: number;
  mod: boolean;
};
export const W = 1840,
  H = 674;
export const keys: Key[] = [];
function row(y: number, items: string, x = 44) {
  for (const item of items.split(" ")) {
    const [code, a, b] = item.split(":");
    const w = Number(b || 1) * 96;
    if (code !== "_")
      keys.push({
        code,
        label: (a || code).replaceAll("~s", " ").replaceAll("^n", "\n"),
        x,
        y,
        w,
        mod: !/^(Key|Digit|Space|Backquote|Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash)/.test(
          code,
        ),
      });
    x += w;
  }
}
function letters(s: string, k: string) {
  return [...s].map((c, i) => "Key" + c + ":" + c + "^n" + k[i]).join(" ");
}
row(
  36,
  "Escape:Esc _:x:1 F1 F2 F3 F4 _:x:0.5 F5 F6 F7 F8 _:x:0.5 F9 F10 F11 F12",
);
row(36, "PrintScreen:PrtSc ScrollLock:ScrLk Pause", 1508);
row(
  153,
  "Backquote:`~ " +
    [..."1234567890"]
      .map((d, i) => "Digit" + d + ":" + d + "!@#$%^&*()"[i])
      .join(" ") +
    " Minus:-_ Equal:=+ Backspace::2",
);
row(
  249,
  "Tab::1.5 " +
    letters("QWERTYUIOP", "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ") +
    " BracketLeft:[{ BracketRight:]} Backslash:\\|:1.5",
);
row(
  345,
  "CapsLock:Caps~sLock:1.75 " +
    letters("ASDFGHJKL", "ㅁㄴㅇㄹㅎㅗㅓㅏㅣ") +
    " Semicolon:;： Quote:'\u0022 Enter::2.25",
);
row(
  441,
  "ShiftLeft:Shift:2.25 " +
    letters("ZXCVBNM", "ㅋㅌㅊㅍㅠㅜㅡ") +
    " Comma:,< Period:.> Slash:/? ShiftRight:Shift:2.75",
);
row(
  537,
  "ControlLeft:Ctrl:1.25 MetaLeft:Win:1.25 AltLeft:Alt:1.25 Space:~s:6.25 AltRight:Alt:1.25 Fn::1.25 ContextMenu:☰:1.25 ControlRight:Ctrl:1.25",
);
row(153, "Insert:Ins Home PageUp:PgUp", 1508);
row(249, "Delete:Del End PageDown:PgDn", 1508);
row(441, "ArrowUp:↑", 1604);
row(537, "ArrowLeft:← ArrowDown:↓ ArrowRight:→", 1508);
const knobLayout = keys.map((k) => {
  if (k.y !== 36 || !/^F[0-9]+$/.test(k.code)) return k;
  const n = Number(k.code.slice(1)) - 1;
  return { ...k, x: 188 + n * 96 + Math.floor(n / 4) * 24 };
});
export function layout(i: number) {
  return i === 0 ? knobLayout : keys;
}
