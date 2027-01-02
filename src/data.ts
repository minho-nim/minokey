export const boards = [
  {
    brand: "키크론_Keychron",
    model: "V3 Max",
    shell: "#26272b",
    cap: ["#64758c", "#394759", "#d94d49"],
    sw: 0,
  },
  {
    brand: "드롭_DROP",
    model: "CTRL",
    shell: "#555962",
    cap: ["#a6aebc", "#414752", "#7f8897"],
    sw: 1,
  },
  {
    brand: "몬스긱_MonsGeek",
    model: "M3",
    shell: "#c5c6c9",
    cap: ["#eeece7", "#333439", "#25262a"],
    sw: 2,
  },
  {
    brand: "루민키_LUMINKEY",
    model: "80 V1",
    shell: "#e2d7bd",
    cap: ["#ede7dd", "#c0b6a7", "#dca3a7"],
    sw: 0,
  },
  {
    brand: "더키_Ducky",
    model: "One 3 TKL",
    shell: "#f8f7f5",
    cap: ["#fefeff", "#f5f6fc", "#ffffff"],
    sw: 3,
  },
  {
    brand: "독거미_AULA",
    model: "F87 Pro",
    shell: "#eeeae2",
    cap: ["#f6f6fa", "#363e4b", "#708bb0"],
    sw: 4,
  },
  {
    brand: "독거미_AULA",
    model: "F75",
    shell: "#e2dfd8",
    cap: ["#f7f4ec", "#b5c2ce", "#262835"],
    sw: 4,
    width: 1624,
  },
  {
    brand: "독거미_AULA",
    model: "F99",
    shell: "#b5b2ac",
    cap: ["#dfddd7", "#aba9a4", "#363638"],
    sw: 4,
    width: 1960,
  },
].map((board) => ({ ...board, name: board.brand + " " + board.model }));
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
  h: number;
  mod: boolean;
};
export const W = 1840,
  H = 674;
export const keys: Key[] = [];
function row(y: number, items: string, x = 44, target = keys) {
  for (const item of items.split(" ")) {
    const [code, a, b, height] = item.split(":");
    const w = Number(b || 1) * 96;
    if (code !== "_")
      target.push({
        h: Number(height || 1) * 96,
        code,
        label: (a || code).replaceAll("~s", " ").replaceAll("^n", "\n"),
        x,
        y,
        w,
        mod: !/^(Numpad(?!Enter)|Key|Digit|Space|Backquote|Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash)/.test(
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

// Both compact boards share the ANSI letter block through the slash key.
const lettersBlock = keys.filter(
  (k) => k.y >= 153 && k.y < 537 && k.x < 1484 && k.code !== "ShiftRight",
);
const f75 = [...lettersBlock];
row(
  36,
  "Escape:Esc _:x:1 F1 F2 F3 F4 _:x:0.375 F5 F6 F7 F8 _:x:0.375 F9 F10 F11 F12",
  44,
  f75,
);
row(153, "Delete:Del", 1484, f75);
row(249, "PageUp:PgUp", 1484, f75);
row(345, "PageDown:PgDn", 1484, f75);
row(441, "ShiftRight:Shift:1.75 ArrowUp:↑ End", 1220, f75);
row(
  537,
  "ControlLeft:Ctrl:1.25 MetaLeft:Win:1.25 AltLeft:Alt:1.25 Space:~s:6.25 Fn::1.25 ControlRight:Ctrl:1.25 _:x:0.5 ArrowLeft:← ArrowDown:↓ ArrowRight:→",
  44,
  f75,
);
const f99 = [...lettersBlock];
row(
  36,
  "Escape:Esc _:x:0.25 F1 F2 F3 F4 _:x:0.25 F5 F6 F7 F8 _:x:0.25 F9 F10 F11 F12 _:x:0.25 Delete:Del _:x:0.5 Home End PageUp:PgUp PageDown:PgDn",
  44,
  f99,
);
row(441, "ShiftRight:Shift:1.75", 1220, f99);
row(
  537,
  "ControlLeft:Ctrl:1.25 MetaLeft:Win:1.25 AltLeft:Alt:1.25 Space:~s:6.25 AltRight:Alt Fn ControlRight:Ctrl",
  44,
  f99,
);
row(453, "ArrowUp:↑", 1412, f99);
row(549, "ArrowLeft:← ArrowDown:↓ ArrowRight:→", 1316, f99);
row(
  153,
  "NumLock:Lock NumpadDivide:/ NumpadMultiply:* NumpadSubtract:-",
  1532,
  f99,
);
row(249, "Numpad7:7 Numpad8:8 Numpad9:9 NumpadAdd:+:1:2", 1532, f99);
row(345, "Numpad4:4 Numpad5:5 Numpad6:6", 1532, f99);
row(441, "Numpad1:1 Numpad2:2 Numpad3:3 NumpadEnter:Enter:1:2", 1532, f99);
row(537, "Numpad0:0 NumpadDecimal:.", 1628, f99);
export function layout(i: number) {
  return i === 0 ? knobLayout : i === 6 ? f75 : i === 7 ? f99 : keys;
}
export function boardWidth(i: number) {
  return boards[i]?.width ?? W;
}
