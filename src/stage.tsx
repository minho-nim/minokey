import {
  Component,
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { layout, H, type Design } from "./data";
import type { paint } from "./paint";
import gsap from "gsap";
const Mesh = lazy(() => import("./mesh"));
let hardware: boolean | undefined;
function useGPU() {
  if (hardware !== undefined) return hardware;
  const gl = document.createElement("canvas").getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  const cpu =
    ext &&
    /swiftshader|llvmpipe|software/i.test(
      gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    );
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  hardware = !!gl && (!cpu || location.search.includes("gpu"));
  return hardware;
}
export class Bus {
  travel = new Map<string, { v: number }>();
  direct?: (code: string, down: boolean) => void;
  render = () => {};
  press(code: string, down: boolean) {
    if (this.direct) {
      this.direct(code, down);
      return;
    }
    let t = this.travel.get(code);
    if (!t) {
      t = { v: 0 };
      this.travel.set(code, t);
    }
    gsap.killTweensOf(t);
    if (down) {
      t.v = 1;
      this.render();
    } else
      gsap.to(t, {
        v: 0,
        delay: 0.03,
        duration: 0.09,
        ease: "power2.out",
        onUpdate: () => this.render(),
      });
  }
}
export type RenderProps = {
  layers: ReturnType<typeof paint>;
  index: number;
  bus: Bus;
  design: Design;
};
function Flat({ layers, bus, index }: RenderProps) {
  const W = layers.base.width;
  const ref = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const base = ref.current!.getContext("2d")!;
    base.clearRect(0, 0, W, H);
    base.drawImage(layers.base, 0, 0);
    const elements = new Map<string, HTMLElement>();
    const group = holder.current!;
    group.replaceChildren();
    for (const { x, y, w, h, code } of layout(index)) {
      const key = document.createElement("canvas");
      key.width = w;
      key.height = h;
      key.getContext("2d")!.drawImage(layers.caps, x, y, w, h, 0, 0, w, h);
      key.style.cssText =
        "position:absolute;top:" +
        (y / H) * 100 +
        "%;left:" +
        (x / W) * 100 +
        "%;width:" +
        (w / W) * 100 +
        "%;height:" +
        (h / H) * 100 +
        "%";
      group.append(key);
      elements.set(code, key);
    }
    bus.direct = (code, down) => {
      const key = elements.get(code);
      if (key) key.className = down ? "down" : "released";
    };
    return () => {
      bus.direct = undefined;
    };
  }, [layers, bus, index]);
  return (
    <>
      <canvas width={W} height={H} ref={ref} />
      <div className="individual" ref={holder} />
    </>
  );
}
class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export function Stage(props: RenderProps) {
  const flat = <Flat {...props} />;
  return useGPU() ? (
    <Boundary fallback={flat}>
      <Suspense fallback={flat}>
        <Mesh {...props} />
      </Suspense>
    </Boundary>
  ) : (
    flat
  );
}
