import { useLayoutEffect, useRef, useState } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RotateCcw, Minus, Plus, Move3d } from "lucide-react";
import { boards, layout, type Design } from "./data";
import type { paint } from "./paint";

type Props = {
  index: number;
  design: Design;
  layers: ReturnType<typeof paint>;
};
function texture(image: HTMLCanvasElement) {
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function build({ index, design, layers }: Props) {
  const group = new T.Group();
  const { width: w, height: h } = layers.base;
  const shell = boards[index].shell;
  function box(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    radius: number,
    color: string,
  ) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(width, height, depth, 3, radius),
      new T.MeshStandardMaterial({ color, roughness: 0.65 }),
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  box(0, 0, -25, w - 12, h - 12, 58, 21, shell);
  box(0, 0, 4, w - 18, h - 18, 5, 2, "#353437");
  box(0, 0, 26, w, h, 40, 18, shell);
  const deck = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture(layers.base), alphaTest: 0.7 }),
  );
  deck.position.z = 46.2;
  group.add(deck);
  // Project each cap's atlas rectangle onto its rounded top. The sides sample
  // the outside rim, so the legends stay on the upper surface.
  const pieces: T.BufferGeometry[] = [];
  for (const key of layout(index)) {
    const id = design.points[key.code];
    const x = key.x + key.w / 2 - w / 2,
      y = h / 2 - key.y - key.h / 2;
    if (id === -1) continue;
    const depth = id >= 9 ? 63 : 39;
    const shape = new RoundedBoxGeometry(key.w - 5, key.h - 5, depth, 2, 9);
    const { position, uv } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      const a = position.getX(i),
        b = position.getY(i),
        z = position.getZ(i);
      const taper = (z / depth + 0.5) * 8;
      position.setXYZ(i, a * (1 - taper / key.w), b * (1 - taper / key.h), z);
      const u = key.x + key.w / 2 + a * (1 - 9 / key.w);
      const v = key.y + key.h / 2 - b * (1 - 11 / key.h);
      uv.setXY(i, u / w, 1 - v / h);
    }
    shape.translate(x, y, 46 + depth / 2);
    pieces.push(shape);
  }
  const geometry = pieces.length ? mergeGeometries(pieces) : null;
  pieces.forEach((piece) => piece.dispose());
  if (geometry && pieces.length)
    group.add(
      new T.Mesh(
        geometry,
        new T.MeshStandardMaterial({
          map: texture(layers.caps),
          roughness: 0.72,
        }),
      ),
    );
  if (index === 0 || index === 6) {
    const bright = index === 6;
    const knob = new T.Mesh(
      new T.CylinderGeometry(49, 50, 44, 48),
      new T.MeshStandardMaterial({
        color: bright ? "#d1d1d4" : "#36363a",
        metalness: 0.25,
      }),
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set((bright ? 1532 : 1437) - w / 2, h / 2 - 81, 68);
    group.add(knob);
    box(
      knob.position.x,
      knob.position.y + 34,
      91,
      5,
      19,
      2,
      1,
      bright ? "#53555b" : "#ffffff",
    );
  }
  // Generic underside and connector details, not a reproduction of a PCB.
  for (const dx of [-1, 1])
    for (const dy of [-1, 1]) {
      box(
        dx * (w / 2 - 146),
        dy * (h / 2 - 77),
        -58,
        164,
        42,
        12,
        6,
        "#303034",
      );
      box(dx * (w / 2 - 285), dy * (h / 2 - 82), -54, 16, 16, 3, 2, "#59585a");
    }
  box(-w * 0.32, h / 2, 25, 60, 2, 20, 1, "#18191c");
  box(-w * 0.32, h / 2 + 1, 25, 34, 2, 4, 1, "#79797d");
  const label = document.createElement("canvas");
  label.width = 640;
  label.height = 176;
  const c = label.getContext("2d")!;
  c.fillStyle = "#28292c";
  c.fillRect(0, 0, 640, 176);
  c.textAlign = "center";
  c.fillStyle = "#ffbd55";
  c.font = "bold 28px sans-serif";
  c.fillText("M I N O K E Y", 320, 56);
  c.fillStyle = "white";
  c.font = "bold 48px sans-serif";
  c.fillText(boards[index].model, 320, 124);
  const badge = new T.Mesh(
    new T.PlaneGeometry(368, 101),
    new T.MeshBasicMaterial({ map: texture(label) }),
  );
  badge.rotation.y = Math.PI;
  badge.position.z = -55;
  group.add(badge);
  return group;
}

type Command = "front" | "back" | "reset" | "in" | "out";
export default function Inspect(props: Props) {
  const el = useRef<HTMLCanvasElement>(null);
  const command = useRef<(name: Command) => void>(() => {});
  const [failed, fail] = useState(false);
  useLayoutEffect(() => {
    const canvas = el.current!;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) {
      fail(true);
      return;
    }
    const renderer = new T.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    const scene = new T.Scene();
    const board = build(props);
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
    camera.position.z = 3000;
    const light = new T.DirectionalLight(0xfff8ee, 1.65);
    light.position.set(-2, 4, 6);
    scene.add(board, light, new T.HemisphereLight(0xffffff, 0xe9e6ee, 2.12));
    const startX = -0.54,
      startY = -0.31;
    let pitch = startX,
      yaw = startY,
      zoom = 1,
      frame = 0;
    function draw() {
      frame = 0;
      board.rotation.set(pitch, yaw, 0, "YXZ");
      renderer.render(scene, camera);
    }
    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const scale = Math.min(w / (props.layers.base.width * 1.11), h / 840);
      camera.left = -w / 2 / scale;
      camera.right = -camera.left;
      camera.top = h / 2 / scale;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      requestDraw();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    function adjust(factor: number) {
      zoom = T.MathUtils.clamp(zoom * factor, 0.6, 2.25);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      requestDraw();
    }
    command.current = (name) => {
      if (name === "in" || name === "out") {
        adjust(name === "in" ? 1.2 : 1 / 1.2);
        return;
      }
      pitch = name === "reset" ? startX : 0;
      yaw = name === "reset" ? startY : name === "back" ? Math.PI : 0;
      zoom = 1;
      adjust(1);
    };
    let drag: { x: number; y: number; id: number } | undefined;
    canvas.onpointerdown = (e) => {
      if (e.button !== 0 || drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    canvas.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      yaw +=
        ((e.clientX - drag.x) * Math.PI) /
        Math.min(canvas.clientWidth * 0.74, 580);
      pitch +=
        ((e.clientY - drag.y) * Math.PI) /
        Math.min(canvas.clientHeight * 0.8, 480);
      drag.x = e.clientX;
      drag.y = e.clientY;
      requestDraw();
    };
    canvas.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) drag = undefined;
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      adjust(Math.exp(-e.deltaY * 0.001));
    };
    function key(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      switch (e.key) {
        case "ArrowLeft":
          yaw -= Math.PI / 12;
          break;
        case "ArrowRight":
          yaw += Math.PI / 12;
          break;
        case "ArrowUp":
          pitch -= Math.PI / 12;
          break;
        case "ArrowDown":
          pitch += Math.PI / 12;
          break;
        case "0":
          command.current("reset");
          break;
        case "+":
          adjust(1.2);
          break;
        case "-":
          adjust(1 / 1.2);
          break;
        default:
          return;
      }
      e.preventDefault();
      requestDraw();
    }
    window.addEventListener("keydown", key);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key);
      canvas.onwheel =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onlostpointercapture =
          null;
      board.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [props.layers]);
  if (failed)
    return (
      <p>
        3D 보기를 사용하려면 WebGL 2를 지원하는 브라우저에서 하드웨어 가속을 켜
        주세요.
      </p>
    );
  return (
    <div className="inspect">
      <canvas
        ref={el}
        aria-label="드래그 또는 방향키로 키보드 회전"
        tabIndex={0}
      />
      <div className="orbitHelp">
        <Move3d />
        드래그 또는 방향키로 돌려보세요
      </div>
      <div className="orbitActions">
        <button onClick={() => command.current("front")}>윗면</button>
        <button onClick={() => command.current("back")}>밑면</button>
        <button aria-label="축소" onClick={() => command.current("out")}>
          <Minus />
        </button>
        <button aria-label="확대" onClick={() => command.current("in")}>
          <Plus />
        </button>
        <button className="light" onClick={() => command.current("reset")}>
          <RotateCcw />
          초기화
        </button>
      </div>
    </div>
  );
}
