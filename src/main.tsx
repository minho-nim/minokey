import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  Bookmark,
  Box,
  Check,
  ChevronDown,
  CornerUpLeft,
  Grid2X2,
  Keyboard,
  Volume2,
  VolumeX,
  X,
  Trash2,
  Type,
  RotateCcw,
  Info,
} from "lucide-react";
import { get, set } from "idb-keyval";
import {
  boards,
  layout,
  boardWidth,
  H,
  empty,
  switches,
  sets,
  stem,
  art,
  type Saved,
  type Design,
  type Key,
} from "./data";
import { ready, paint, drawCap, mat, thumb } from "./paint";
import { sound, unlock, loadRecordings, recording, audioLabel } from "./audio";
import { profileName } from "./keycaps";
import { Stage, Bus } from "./stage";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
document.body.style.setProperty("--mat", "url(" + mat() + ")");
const Inspect = React.lazy(() => import("./Inspect"));
const factory = empty();
function Preview({ i, d = factory }: { i: number; d?: Design }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    thumb(ref.current!, i, d);
  }, [i, d]);
  return (
    <canvas
      className="preview"
      ref={ref}
      width={Math.round(boardWidth(i) * 0.6)}
      height={405}
    />
  );
}
function Cap({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => drawCap(ref.current!.getContext("2d")!, id), [id]);
  return <canvas width={160} height={160} ref={ref} />;
}
function Brand() {
  return (
    <span className="brand">
      {" "}
      <svg
        viewBox="0 0 46 36"
        width="42"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <path d="M10 6Q11 3 15 3H31Q35 3 36 6L43 27Q44 33 38 33H8Q2 33 3 27Z" />
        <path d="M10 6Q10 10 15 10H31Q36 10 36 6" />
      </svg>
      미노키
    </span>
  );
}
function SwitchIcon({ id }: { id: number }) {
  return (
    <svg className="mechanism" viewBox="0 0 52 50" aria-hidden="true">
      <path d="M13 34v9m23-8v10" stroke="#d2aa63" strokeWidth="4" />
      <path
        fill="#879096"
        stroke="#d1d4da"
        d="M4 19 26 9 48 19V33L26 43 4 33Z"
      />
      <path fill="#45484e" d="M26 29 48 19V33L26 43Z" />
      <path fill="#dce0e6" d="M4 19 26 9 48 19 26 29Z" />
      <path fill="#66686c" d="M10 19 26 12 42 19 26 26Z" />
      <path fill={stem[id]} d="M14 11 26 6 38 11V19L26 24 14 19Z" />
      <path fill="#0003" d="M26 16 38 11V19L26 24Z" />
      <path fill={stem[id]} stroke="#fff6" d="M14 11 26 6 38 11 26 16Z" />
      <path stroke="#351f24" d="m20 8 12 6m0-6-12 6" />
    </svg>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="sheet">
        <div className="sheetHeader">
          <h2>{title}</h2>
          <button aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function wire() {
  return (
    <svg className="wire" viewBox="0 0 200 240" aria-hidden="true">
      <defs>
        <linearGradient id="steel">
          <stop stopColor="#555" />
          <stop offset=".4" stopColor="white" />
          <stop offset="1" stopColor="#888" />
        </linearGradient>
        <linearGradient id="grip">
          <stop stopColor="#141414" />
          <stop offset=".3" stopColor="#575759" />
          <stop offset=".7" stopColor="#27272a" />
          <stop offset="1" stopColor="#101010" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#steel)" strokeWidth="4">
        <path d="M55 69L91 150V205Q91 215 110 215" />
        <path d="M66 57L181 150V204Q181 215 167 215" />
      </g>
      <rect
        x="81"
        y="-25"
        width="44"
        height="104"
        rx="12"
        transform="rotate(-42 103 79) translate(-40 -36)"
        fill="url(#grip)"
        stroke="#111"
      />
    </svg>
  );
}
const storageKey = "keyroom-saved-1";
async function readLibrary(): Promise<Saved[]> {
  try {
    return (await get(storageKey)) || [];
  } catch {
    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  }
}
async function writeLibrary(values: Saved[]) {
  try {
    await set(storageKey, values);
  } catch {
    localStorage.setItem(storageKey, JSON.stringify(values));
  }
}
function current() {
  return boards.findIndex((_, i) => location.hash === "#/keyboard/" + i);
}
const desks = {
  fabric: "패브릭 매트",
  oak: "원목 책상",
  white: "화이트 데스크",
} as const;
type Desk = keyof typeof desks;
const deskKey = "minokey-desk";
function initialDesk(): Desk {
  try {
    const stored = localStorage.getItem(deskKey);
    if (stored === "white" || stored === "oak") return stored;
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return "fabric";
}
function App() {
  const [desk, setDesk] = useState(initialDesk);
  function switchDesk(value: Desk) {
    setDesk(value);
    open("");
    try {
      localStorage.setItem(deskKey, value);
    } catch {
      tell("이 창에서만 배경을 유지해요");
    }
  }

  const [picker, expand] = useState(false);
  const [category, tab] = useState(1);
  const samples = useRef<number[]>([]);
  function stopSample() {
    samples.current.forEach(clearTimeout);
    samples.current = [];
  }
  function sample(i: number) {
    unlock();
    stopSample();
    samples.current = ["KeyA", "KeyS", "Space"].flatMap((code, n) =>
      [false, true].map((up) =>
        window.setTimeout(
          () => sound(i, boards[i].sw, vol || previous.current, code, up),
          n * 145 + (up ? 75 : 0),
        ),
      ),
    );
  }

  const [, refreshAudio] = React.useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    void loadRecordings(refreshAudio);
  }, []);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    ready
      .then(() => setLoaded(true))
      .catch(() => tell("키캡 이미지를 불러오지 못했어요. 새로고침해 주세요."));
  }, []);
  const [index, setIndex] = useState(current);
  const [editing, edit] = useState(false),
    [batch, multi] = useState(false);
  const [design, change] = useState<Design>(factory),
    [choice, choose] = useState(-1);
  const [sw, switchTo] = useState(boards[index]?.sw || 0),
    [vol, volume] = useState(58);
  const [hist, historyList] = useState<Design[]>([]),
    [selected, select] = useState<string[]>([]);
  const [panel, open] = useState(""),
    [keep, preserve] = useState(true);
  const [library, store] = useState<Saved[]>([]),
    [pending, remove] = useState("");
  const [input, show] = useState(false),
    [notice, notify] = useState("");
  const [tool, setTool] = useState<{
    key: Key;
    dy: number;
    cap: number;
    kind: string;
  } | null>(null);
  const timer = useRef(0),
    motion = useRef(0),
    previous = useRef(58);
  const wireRef = useRef<HTMLDivElement>(null);
  const entry = useRef<HTMLInputElement>(null);
  const drag = useRef<{ key: Key; start: number; id: number } | null>(null);
  const cache = useRef(
    new Map<number, { design: Design; sw: number; hist: Design[] }>(),
  );
  const bus = useMemo(() => new Bus(), [index]);
  const layers = useMemo(
    () => (index < 0 ? null : paint(index, design, sw)),
    [index, design, sw, loaded],
  );
  const getPlain = useMemo(() => {
    let plain: ReturnType<typeof paint> | undefined;
    return () => (plain ??= paint(index, { set: design.set, points: {} }, sw));
  }, [index, design.set, sw]);
  const pressIds = useRef(new Map<string, string>());
  const list = useMemo(() => layout(index), [index]);
  function tell(msg: string) {
    clearTimeout(timer.current);
    notify(msg);
    timer.current = window.setTimeout(() => notify(""), 2200);
  }
  function showBoard(i: number, saved?: Design) {
    clearTimeout(motion.current);
    stopSample();
    expand(false);
    tab(1);
    const prev = cache.current.get(i);
    change(saved || prev?.design || factory);
    historyList(saved ? [] : prev?.hist || []);
    switchTo(prev?.sw ?? boards[i]?.sw ?? 0);
    setIndex(i);
    open("");
    show(false);
    edit(false);
    multi(false);
    select([]);
    choose(-1);
    setTool(null);
    notify("");
    drag.current = null;
    pressIds.current.clear();
  }
  useLayoutEffect(() => {
    if (index >= 0) cache.current.set(index, { design, sw, hist });
  }, [index, design, sw, hist]);
  useEffect(() => {
    readLibrary()
      .then(store)
      .catch(() => tell("브라우저 저장 공간을 확인해 주세요"));
    const pop = () => showBoard(current());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  function visit(i: number, d?: Design) {
    unlock();
    window.history.pushState({ fromHome: true }, "", "#/keyboard/" + i);
    showBoard(i, d);
  }
  function back() {
    if (window.history.state?.fromHome) window.history.back();
    else {
      window.history.replaceState(null, "", "#/");
      showBoard(-1);
    }
  }
  const board = boards[index];
  const source = recording(sw);
  const W = boardWidth(index);
  const vacant = Object.keys(design.points).filter(
    (code) => design.points[code] === -1,
  );
  function hit(id: string, code: string) {
    if (pressIds.current.has(id)) return;
    pressIds.current.set(id, code);
    bus.press(code, true);
    sound(index, sw, vol, code);
  }
  function lift(id: string) {
    const code = pressIds.current.get(id);
    if (!code) return;
    pressIds.current.delete(id);
    if (!Array.from(pressIds.current.values()).includes(code)) {
      bus.press(code, false);
      sound(index, sw, vol, code, true);
    }
  }
  useLayoutEffect(() => {
    if (panel) return;
    if (index < 0) {
      const chooseBoard = (e: KeyboardEvent) => {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.shiftKey ||
          e.isComposing
        )
          return;
        if (/^[1-9]$/.test(e.key) && Number(e.key) <= boards.length) {
          e.preventDefault();
          visit(Number(e.key) - 1);
        }
      };
      window.addEventListener("keydown", chooseBoard);
      return () => window.removeEventListener("keydown", chooseBoard);
    }
    const down = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.altKey || e.metaKey) &&
        ![
          "ControlLeft",
          "ControlRight",
          "AltLeft",
          "AltRight",
          "MetaLeft",
        ].includes(e.code)
      )
        return;
      if (
        e.target instanceof HTMLButtonElement &&
        ["Enter", " "].includes(e.key)
      )
        return;
      if (
        e.target instanceof HTMLInputElement &&
        e.target.type === "range" &&
        /^(Arrow|Home|End|Page)/.test(e.code)
      )
        return;
      const key = list.find((k) => k.code === e.code);
      if (!key) return;
      if (editing) {
        if (
          e.code === "Tab" ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.code.startsWith("Shift") ||
          e.isComposing
        )
          return;
        e.preventDefault();
        if (e.repeat || drag.current) return;
        if (batch) toggleSelection(key.code);
        else swapCap(key);
        return;
      }
      if (
        input &&
        entry.current &&
        document.activeElement !== entry.current &&
        e.key.length === 1
      ) {
        entry.current.focus({ preventScroll: true });
      }
      if (
        e.key !== "Tab" &&
        e.code !== "NumLock" &&
        (!input || /^F[0-9]+$/.test(e.code) || e.key === "ContextMenu")
      )
        e.preventDefault();
      if (input && e.key === "Enter" && !e.isComposing && entry.current)
        entry.current.value = "";
      if (!e.repeat) hit(e.code, e.code);
    };
    const up = (e: KeyboardEvent) => lift(e.code);
    const clear = () => {
      for (const id of pressIds.current.keys()) lift(id);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      clear();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [sw, index, vol, editing, input, panel, batch, choice, design, list]);
  useEffect(() => {
    if (input && !panel && !editing) entry.current?.focus();
  }, [input, panel, editing]);
  function apply(d: Design) {
    historyList((old) => [...old.slice(-39), design]);
    change(d);
    select([]);
    setTool(null);
  }
  function undo() {
    if (hist.length) {
      change(hist[hist.length - 1]);
      historyList(hist.slice(0, -1));
      select([]);
      setTool(null);
      sound(index, 6, vol, "");
    }
  }
  function pick(id: number) {
    choose(id);
    setTool(null);
  }
  function replace(codes: string[], cap: number) {
    const points = { ...design.points };
    for (const code of codes)
      if (cap === -2) delete points[code];
      else points[code] = cap;
    apply({ ...design, points });
    sound(index, cap === -1 ? 5 : 6, vol, "");
  }
  function start(e: React.PointerEvent<HTMLButtonElement>, k: Key) {
    if (e.button !== 0) return;
    e.preventDefault();
    if (!editing) {
      e.currentTarget.setPointerCapture(e.pointerId);
      hit("p" + e.pointerId, k.code);
      if (input && entry.current) {
        const el = entry.current;
        el.focus();
        if (k.code === "Backspace")
          el.value = Array.from(el.value).slice(0, -1).join("");
        else if (k.code === "Enter" || k.code === "NumpadEnter") el.value = "";
        else if (!k.mod)
          el.value = (el.value + k.label[0].toLowerCase()).slice(-250);
        el.scrollLeft = el.scrollWidth;
      }
      return;
    }
    if (batch) {
      toggleSelection(k.code);
      return;
    }
    if (drag.current) return;
    clearTimeout(motion.current);
    const prev = design.points[k.code];
    const place = prev === -1;
    if (place && choice === -1) {
      setTool(null);
      tell("아래에서 새 키캡이나 기본 키캡을 골라 주세요");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { key: k, start: e.clientY, id: e.pointerId };
    setTool({
      key: k,
      dy: 0,
      cap: place ? choice : prev,
      kind: place ? "fit" : "pull",
    });
  }
  function finish(e: React.PointerEvent, ok: boolean) {
    lift("p" + e.pointerId);
    const a = drag.current;
    if (!a || a.id !== e.pointerId) return;
    drag.current = null;
    if (!ok) {
      setTool(null);
      return;
    }
    swapCap(a.key);
  }
  function toggleSelection(code: string) {
    select((a) =>
      a.includes(code) ? a.filter((x) => x !== code) : [...a, code],
    );
  }
  function swapCap(key: Key) {
    clearTimeout(motion.current);
    const code = key.code,
      cap = design.points[code];
    const place = cap === -1;
    if (place && choice === -1) {
      setTool(null);
      tell("아래에서 새 키캡이나 기본 키캡을 골라 주세요");
      return;
    }
    replace([code], place ? choice : -1);
    if (place) {
      setTool({ key, dy: 0, cap: choice, kind: "insert" });
      motion.current = window.setTimeout(() => setTool(null), 150);
    } else {
      setTool({ key, dy: 0, cap, kind: "out" });
      motion.current = window.setTimeout(() => setTool(null), 360);
    }
  }
  function mode(value: boolean) {
    clearTimeout(motion.current);
    expand(false);
    edit(value);
    select([]);
    setTool(null);
    drag.current = null;
    choose(-1);
    multi(false);
  }
  function saveLibrary(next: Saved[], msg: string) {
    writeLibrary(next)
      .then(() => {
        store(next);
        remove("");
        tell(msg);
      })
      .catch(() => tell("저장 공간이 부족하거나 차단됐어요"));
  }
  const volumeButton = (
    <button
      className="icon"
      aria-label={vol ? "음소거" : "소리 켜기"}
      onClick={() => {
        if (vol) previous.current = vol;
        volume(vol ? 0 : previous.current);
      }}
    >
      {vol ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const deskButton = (
    <button
      className="deskButton"
      aria-label="배경 선택"
      title={"배경 선택 · " + desks[desk]}
      onClick={() => open("배경 선택")}
    >
      <i data-desk={desk} />
      배경
    </button>
  );
  const libraryButton = (
    <button
      aria-label="보관함"
      className="library"
      onClick={() => {
        remove("");
        open("보관함");
      }}
    >
      <Bookmark />
      <span>보관함</span>
      {library.length > 0 && <small>{library.length}</small>}
    </button>
  );
  return (
    <div
      onClick={(e) => {
        if (e.detail && e.target instanceof Element) {
          const button = e.target.closest("button");
          if (button) button.blur();
          if (input && !editing && !panel && button)
            entry.current?.focus({ preventScroll: true });
        }
      }}
      data-desk={desk}
      className={"app " + (board ? "detail" : "home")}
    >
      {!board ? (
        <>
          <header>
            <Brand />
            <div className="group actions">
              {deskButton}
              {libraryButton}
            </div>
          </header>
          <main className="gallery">
            <div className="intro">
              <h1>키보드 선택</h1>
              <p>취향대로 꾸미고, 마음껏 두드려요.</p>
            </div>
            {boards.map((b, i) => (
              <article key={b.name}>
                <button
                  className="product"
                  aria-label={b.name}
                  aria-keyshortcuts={String(i + 1)}
                  onClick={() => visit(i)}
                >
                  <Preview i={i} />
                  <small className="brandName">{b.brand}</small>
                  <strong>
                    <kbd className="shortcut">{i + 1}</kbd>
                    {b.model}
                  </strong>
                  <span>
                    <i style={{ background: stem[b.sw] }} />
                    {switches[b.sw]} <small>· {audioLabel(b.sw)}</small>
                  </span>
                </button>
                <button
                  className="sample"
                  aria-label={b.name + " " + audioLabel(b.sw) + " 미리 듣기"}
                  title={audioLabel(b.sw) + " 미리 듣기"}
                  onClick={() => sample(i)}
                >
                  <Volume2 />
                </button>
              </article>
            ))}
          </main>
        </>
      ) : (
        <>
          <header>
            <div className="group title">
              <Brand />
              <button className="icon" aria-label="목록으로" onClick={back}>
                <ArrowLeft />
              </button>
              <h1>
                <small>{board.brand}</small> {board.model}
              </h1>
            </div>
            <div className="segment modes">
              {["타건", "키캡 교체"].map((s, i) => (
                <button
                  key={s}
                  aria-pressed={editing === !!i}
                  onClick={() => mode(!!i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="mobileDesks">{deskButton}</div>
            <div className="group actions">
              {deskButton}
              <button
                className="inspectButton"
                aria-label="3D 보기"
                onClick={() => open("3D 보기")}
              >
                <Box />
                3D
              </button>
              {libraryButton}
              <button className="light save" onClick={() => open("조합 저장")}>
                저장
              </button>
            </div>
          </header>
          <main className={"work " + (editing ? "editing" : "")}>
            {!editing && input && (
              <div className="writing">
                <input
                  className="entry"
                  inputMode="none"
                  placeholder="자유롭게 입력하세요"
                  aria-label="자유 입력"
                  ref={entry}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  aria-label="입력 지우기"
                  onClick={() => {
                    if (entry.current) entry.current.value = "";
                  }}
                >
                  <X />
                </button>
              </div>
            )}
            <div className="desk">
              <div
                className="keyboard"
                style={{ aspectRatio: W / H }}
                key={index}
                onPointerMove={(e) => {
                  const a = drag.current;
                  if (a && a.id === e.pointerId && wireRef.current)
                    wireRef.current.style.marginTop =
                      -Math.min(40, Math.max(0, a.start - e.clientY)) + "px";
                }}
                onPointerUp={(e) => finish(e, true)}
                onPointerCancel={(e) => finish(e, false)}
                onLostPointerCapture={(e) => finish(e, false)}
              >
                <Stage
                  layers={layers!}
                  index={index}
                  design={design}
                  bus={bus}
                />
                {(index === 0 || index === 6) && (
                  <button
                    className="target"
                    aria-label="볼륨 노브"
                    title="클릭으로 음소거 · 휠로 음량 변경"
                    style={{
                      left: index === 6 ? "90.7%" : "75.3%",
                      top: "4.5%",
                      width: index === 6 ? "7.3%" : "5.7%",
                      height: "15.6%",
                      borderRadius: "50%",
                    }}
                    onClick={() => {
                      if (vol) previous.current = vol;
                      volume(vol ? 0 : previous.current);
                      tell(vol ? "음소거" : "소리 켜짐");
                    }}
                    onWheel={(e) => {
                      const v = Math.min(
                        100,
                        Math.max(0, vol - Math.sign(e.deltaY) * 5),
                      );
                      volume(v);
                      tell("음량 " + v + "%");
                    }}
                  />
                )}
                {list.map((k) => (
                  <button
                    className={
                      "target " + (selected.includes(k.code) ? "selected" : "")
                    }
                    tabIndex={-1}
                    aria-label={k.code}
                    key={k.code}
                    style={{
                      left: (k.x / W) * 100 + "%",
                      top: (k.y / H) * 100 + "%",
                      width: (k.w / W) * 100 + "%",
                      height: (k.h / H) * 100 + "%",
                    }}
                    onPointerDown={(e) => start(e, k)}
                  />
                ))}
                {tool && (
                  <div
                    ref={wireRef}
                    key={tool.kind}
                    className={"tool " + tool.kind}
                    style={{
                      left: ((tool.key.x + tool.key.w / 2) / W) * 100 + "%",
                      width: (96 / W) * 100 + "%",
                      top: ((tool.key.y + tool.key.h / 2) / H) * 100 + "%",
                      marginTop: -tool.dy + "px",
                    }}
                  >
                    {["out", "pull"].includes(tool.kind) && wire()}
                    {tool.cap >= 0 ? (
                      <Cap id={tool.cap} />
                    ) : (
                      <canvas
                        className="lifted"
                        style={{
                          width: (tool.key.w / 96) * 100 + "%",
                          height: (tool.key.h / 96) * 100 + "%",
                          top: ((96 - tool.key.h) / 192) * 100 + "%",
                        }}
                        width={tool.key.w}
                        height={tool.key.h}
                        ref={(el) => {
                          if (el) {
                            const { x, y, w } = tool.key;
                            const bitmap =
                              tool.kind === "out" || tool.kind === "fit"
                                ? getPlain()
                                : layers!;
                            el.getContext("2d")!.drawImage(
                              bitmap.caps,
                              x,
                              y,
                              w,
                              tool.key.h,
                              0,
                              0,
                              w,
                              tool.key.h,
                            );
                          }
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
            {editing ? (
              <section className="editor dock">
                <div className="tools">
                  <div className="segment">
                    <button
                      aria-pressed={!batch}
                      onClick={() => {
                        multi(false);
                        select([]);
                      }}
                    >
                      하나씩
                    </button>
                    <button aria-pressed={batch} onClick={() => multi(true)}>
                      <Grid2X2 />한 번에
                    </button>
                  </div>
                  <button onClick={() => pick(-1)} aria-pressed={choice === -1}>
                    {wire()}리무버
                  </button>
                  <button onClick={() => pick(-2)} aria-pressed={choice === -2}>
                    <RotateCcw />
                    기본 키캡
                  </button>
                  <button
                    aria-label="되돌리기"
                    onClick={undo}
                    disabled={!hist.length}
                  >
                    <CornerUpLeft />
                    <span>되돌리기</span>
                  </button>
                </div>
                <div className="tray">
                  <div className="tabs">
                    <button onClick={() => open("기본 키캡 세트")}>
                      기본 세트
                    </button>
                    {["그림 각인", "입체 장식"].map((name, i) => (
                      <button
                        key={name}
                        aria-pressed={category === i}
                        onClick={() => {
                          tab(i);
                          pick(-1);
                        }}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <div className="caps" key={category}>
                    {loaded
                      ? art.map(
                          (name, id) =>
                            Math.floor(id / 9) === category && (
                              <button
                                key={name}
                                aria-label={name}
                                title={name}
                                aria-pressed={choice === id}
                                onClick={() => pick(choice === id ? -1 : id)}
                              >
                                <Cap id={id} />
                              </button>
                            ),
                        )
                      : "키캡 준비 중…"}
                  </div>
                </div>
                <div className="guide">
                  {batch ? (
                    <>
                      <button
                        onClick={() =>
                          select(
                            selected.length === list.length
                              ? []
                              : list.map((k) => k.code),
                          )
                        }
                      >
                        {selected.length === list.length
                          ? "선택 해제"
                          : "전체 선택"}
                      </button>
                      <button
                        className="light"
                        disabled={!selected.length}
                        onClick={() => replace(selected, choice)}
                      >
                        {selected.length}개 {choice === -1 ? "뽑기" : "교체"}
                      </button>
                    </>
                  ) : vacant.length === 1 && choice !== -1 ? (
                    <button
                      className="light"
                      onClick={() => replace(vacant, choice)}
                    >
                      키캡 끼우기
                    </button>
                  ) : (
                    <span>
                      {choice === -1
                        ? "화면이나 실제 키보드에서 교체할 키를 눌러 주세요"
                        : (art[choice] || "기본 키캡") +
                          (vacant.length
                            ? " 선택 · 빈 스위치를 눌러 끼우세요"
                            : " 선택 · 교체할 키캡을 눌러 뽑으세요")}
                    </span>
                  )}
                </div>
              </section>
            ) : (
              <section className="dock audio">
                {picker && (
                  <div className="picker">
                    {(board.sw === 4 ? [4, 0, 1, 2, 3] : [0, 1, 2, 3]).map(
                      (i) => (
                        <button
                          key={i}
                          aria-pressed={i === sw}
                          onClick={() => {
                            switchTo(i);
                            sound(index, i, vol, "KeyA");
                            expand(false);
                          }}
                        >
                          <SwitchIcon id={i} />
                          {switches[i]}
                          {i === sw && <Check />}
                        </button>
                      ),
                    )}
                  </div>
                )}
                <div className="controls">
                  <div className="switchRow">
                    <button
                      className="choose"
                      aria-label="스위치"
                      aria-expanded={picker}
                      onClick={() => expand(!picker)}
                    >
                      <SwitchIcon id={sw} />
                      스위치 <b>{switches[sw]}</b>
                      <ChevronDown />
                    </button>
                    <button className="info" onClick={() => open("타건 안내")}>
                      <Info />
                      {audioLabel(sw)}
                    </button>
                  </div>
                  <div className="volume">
                    {volumeButton}음량
                    <input
                      aria-label="음량"
                      type="range"
                      value={vol}
                      onChange={(e) => volume(+e.target.value)}
                      onPointerUp={(e) => {
                        e.currentTarget.blur();
                        entry.current?.focus();
                      }}
                    />
                    <output>{vol}%</output>
                  </div>
                  <button
                    className="toggle"
                    aria-pressed={input}
                    onClick={() => show(!input)}
                  >
                    <Type />
                    입력창
                    <i />
                  </button>
                </div>
              </section>
            )}
          </main>
        </>
      )}
      {panel && (
        <Modal title={panel} close={() => open("")}>
          {panel === "배경 선택" && (
            <div className="deskChoices">
              {(Object.keys(desks) as Desk[]).map((value) => (
                <button
                  key={value}
                  aria-pressed={desk === value}
                  onClick={() => switchDesk(value)}
                >
                  <span data-desk={value}>
                    <Preview
                      i={board ? index : 5}
                      d={board ? design : factory}
                    />
                  </span>
                  {desks[value]}
                  {desk === value && <Check />}
                </button>
              ))}
            </div>
          )}
          {panel === "3D 보기" && layers && (
            <React.Suspense fallback={<p>3D 키보드 준비 중…</p>}>
              <Inspect index={index} layers={layers} design={design} />
            </React.Suspense>
          )}
          {panel === "타건 안내" && (
            <>
              <p>
                실제 키보드로 바로 타건하거나 화면의 키를 눌러 보세요. Tab으로
                메뉴를 이동하고 Enter로 선택할 수 있어요. 스위치를 고르면 키보드
                전체의 소리가 바뀌어요.
              </p>
              {source ? (
                <p>
                  {switches[sw]} 소리는 다른 키보드에서 녹음한 타건을 편집한
                  예시예요. 선택한 {board.model}의 실측 녹음은 아니에요.
                  <br />
                  {source.board} ·{" "}
                  <a
                    href={"https://freesound.org/s/" + source.id + "/"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.credit} ↗
                  </a>{" "}
                  ·{" "}
                  <a
                    href="https://creativecommons.org/publicdomain/zero/1.0/deed.ko"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    CC0 1.0
                  </a>
                </p>
              ) : (
                <p>
                  지금 듣는 {switches[sw]} 소리는 Web Audio로 만든 합성음이에요.
                </p>
              )}
              <p>
                적축·갈축·청축은 스위치별 녹음을 사용해요. 녹음을 불러오기
                전이나 불러오지 못한 경우, 저소음 적축·회목축과 키캡 교체에는
                합성음이 나요.
              </p>
              <p>
                {board.name} · {profileName(index)} 형태의 키캡
                {index === 2 ? " 예시 세트" : ""}
                {index === 2 &&
                  " (M3는 키캡이 포함되지 않은 베어본 모델이에요.)"}
                <br />
                제품 사진을 참고해 높이와 곡면을 표현했어요. 색상과 한글 각인은
                판매 사양에 따라 다를 수 있어요.
              </p>
              <p>
                한글은 기기의 한글 입력기를 사용하세요. 입력 내용은 저장하지
                않아요.
              </p>
            </>
          )}
          {panel === "기본 키캡 세트" && (
            <>
              <div className="sets">
                {[
                  {
                    name: index === 2 ? "예시 세트" : "제품 기본",
                    cap: board.cap,
                  },
                  ...sets,
                ].map(({ name, cap }, i) => (
                  <button
                    key={name}
                    onClick={() => {
                      const points = keep
                        ? Object.fromEntries(
                            Object.entries(design.points).filter(
                              ([, id]) => id >= 0,
                            ),
                          )
                        : {};
                      apply({ set: i - 1, points });
                      open("");
                      sound(index, 6, vol, "");
                    }}
                  >
                    <span>
                      {cap.map((color, j) => (
                        <i key={j} style={{ background: color }} />
                      ))}
                    </span>
                    {name}
                    {design.set === i - 1 && <Check />}
                  </button>
                ))}
              </div>
              <label className="keep">
                <input
                  type="checkbox"
                  checked={keep}
                  onChange={(e) => preserve(e.target.checked)}
                />
                포인트 키캡 유지
              </label>
            </>
          )}
          {panel === "조합 저장" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("name"),
                ).trim();
                if (!name) return;
                saveLibrary(
                  [
                    { id: Date.now().toString(), name, board: index, design },
                    ...library,
                  ],
                  "보관함에 저장했어요",
                );
                open("");
              }}
            >
              <Preview i={index} d={design} />
              <input
                aria-label="조합 이름"
                name="name"
                autoFocus
                required
                pattern=".*\S.*"
                placeholder="조합 이름"
                maxLength={40}
              />
              <button className="light">저장</button>
            </form>
          )}
          {panel === "보관함" && (
            <>
              {!library.length ? (
                <div className="blank">
                  <Keyboard />
                  <h3>저장한 조합이 없어요</h3>키보드를 꾸민 뒤 저장을 눌러
                  보세요.
                </div>
              ) : (
                <>
                  <p>
                    {board
                      ? "조합을 선택하면 지금 키보드에 적용돼요."
                      : "이 브라우저에 저장한 조합이에요."}
                  </p>
                  {library.map((v) => (
                    <div className="item" key={v.id}>
                      <button
                        onClick={() => {
                          if (board) {
                            apply(v.design);
                            open("");
                            tell("키캡 조합을 불러왔어요");
                          } else visit(v.board, v.design);
                        }}
                      >
                        <Preview i={v.board} d={v.design} />
                        <span>
                          {v.name}
                          <small>{boards[v.board].name}</small>
                        </span>
                      </button>
                      {pending === v.id ? (
                        <>
                          <button
                            onClick={() =>
                              saveLibrary(
                                library.filter((a) => a !== v),
                                "삭제했어요",
                              )
                            }
                          >
                            삭제
                          </button>
                          <button onClick={() => remove("")}>취소</button>
                        </>
                      ) : (
                        <button aria-label="삭제" onClick={() => remove(v.id)}>
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </Modal>
      )}
      {notice && <div role="status">{notice}</div>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
