import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import { H } from "./data";
import type { paint } from "./paint";

export function useZoom() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem("minokey-zoom") !== "off";
    } catch {
      return true;
    }
  });
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width: 760px)").matches,
  );
  useLayoutEffect(() => {
    const query = matchMedia("(max-width: 760px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return {
    zoom: mobile && enabled,
    toggle: () => {
      setEnabled(!enabled);
      try {
        localStorage.setItem("minokey-zoom", enabled ? "off" : "on");
      } catch {
        /* session only */
      }
    },
  };
}
const width = 620,
  height = 300;
export function Zoom({
  active,
  layers,
  children,
}: {
  active: boolean;
  layers: ReturnType<typeof paint>;
  children: ReactNode;
}) {
  const W = layers.base.width;
  const ref = useRef<HTMLCanvasElement>(null);
  const [pos, move] = useState({ x: 350, y: 236 });
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (const image of [layers.base, layers.caps])
      ctx.drawImage(image, 0, 0, W, H);
  }, [layers, active]);
  function pan(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    move({
      x: Math.min(
        W - width,
        Math.max(0, ((e.clientX - box.left) * W) / box.width - width / 2),
      ),
      y: Math.min(
        H - height,
        Math.max(0, ((e.clientY - box.top) * H) / box.height - height / 2),
      ),
    });
  }
  return (
    <div className={active ? "desk zoomed" : "desk"}>
      {active && (
        <div
          className="overview"
          aria-label="확대할 위치 선택"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pan(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) pan(e);
          }}
        >
          <canvas ref={ref} width={W} height={H} />
          <i
            style={{
              left: (pos.x / W) * 100 + "%",
              top: (pos.y / H) * 100 + "%",
              width: (width / W) * 100 + "%",
              height: (height / H) * 100 + "%",
            }}
          />
        </div>
      )}
      <div
        className="viewport"
        style={active ? { aspectRatio: width / height } : undefined}
      >
        <div
          className="space"
          style={
            active
              ? {
                  width: (W / width) * 100 + "%",
                  transform:
                    "translate(" +
                    (-pos.x / W) * 100 +
                    "%," +
                    (-pos.y / H) * 100 +
                    "%)",
                }
              : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
