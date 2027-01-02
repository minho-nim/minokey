import { useLayoutEffect, useRef, useState } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RotateCcw, Minus, Plus, Move3d } from "lucide-react";
import { hasLocator, capShape } from "./keycaps";
import { boards, layout, type Design, type Key } from "./data";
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
// A gridded top shares its perimeter with the rounded lip and tapered skirt.
// Coordinates use +Y toward the function row and +Z out of the switch plate.
function sculpt(
  key: Key,
  index: number,
  id: number | undefined,
  w: number,
  h: number,
) {
  const { depth, tilt, corner, inset, dish, spherical, front } = capShape(
    index,
    key,
    id,
  );
  const locator = hasLocator(key) && id === undefined;
  const nx = locator ? 24 : Math.ceil(key.w / 96) * 12,
    ny = locator ? 48 : Math.ceil(key.h / 96) * 12;
  const positions: number[] = [],
    uvs: number[] = [],
    faces: number[] = [];
  const topWidth = key.w / 2 - inset,
    topHeight = key.h / 2 - inset;
  const art = id !== undefined && id >= 0;
  const perimeter: number[] = [];
  function surface(u: number, v: number, edge = 0, drop = 0) {
    const hw = topWidth + edge,
      hh = topHeight + edge;
    // Round off each corner by mapping its little square to a quarter disk.
    const a = u * hw,
      b = v * hh;
    const du = Math.max(0, Math.abs(a) - hw + corner),
      dv = Math.max(0, Math.abs(b) - hh + corner);
    const x =
      a - Math.sign(a) * du * (1 - Math.sqrt(1 - 0.5 * (dv / corner) ** 2));
    const y =
      b - Math.sign(b) * dv * (1 - Math.sqrt(1 - 0.5 * (du / corner) ** 2));
    const bowl =
      key.code === "Space"
        ? 1 - v * v
        : (1 - u * u) * (spherical ? 1 - v * v : 1);
    const bump = locator
      ? 2.6 *
        Math.exp(-(((v + 0.85) * 19) ** 2)) *
        T.MathUtils.smoothstep(12 - Math.abs(x), 0, 4)
      : 0;
    const z = depth + tilt * v - dish * bowl + bump;
    positions.push(x, y, z * (1 - drop));
    const tx = key.x + key.w / 2 + (x / hw) * (art ? key.w / 2 - 5 : topWidth);
    const ty =
      key.y +
      (art ? key.h / 2 : 6 + (key.h - 9 - front) / 2) -
      (y / hh) * (art ? key.h / 2 - 5 : (key.h - 9 - front) / 2);
    uvs.push(tx / w, 1 - ty / h);
  }
  const stride = nx + 1;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      surface((2 * i) / nx - 1, (2 * j) / ny - 1);
      const n = j * stride + i;
      if (i < nx && j < ny)
        faces.push(n, n + 1, n + stride, n + 1, n + stride + 1, n + stride);
    }
  for (let i = 0; i < nx; i++) perimeter.push(i);
  for (let j = 0; j < ny; j++) perimeter.push(j * stride + nx);
  for (let i = nx; i > 0; i--) perimeter.push(ny * stride + i);
  for (let j = ny; j > 0; j--) perimeter.push(j * stride);
  let last = perimeter;
  for (const [edge, drop] of [
    [1.6, 0.018],
    [3, 0.07],
    [inset - 3, 0.93],
    [inset - 3, 1],
  ]) {
    const ring = perimeter.map((n) => {
      const offset = positions.length / 3;
      surface(
        (2 * (n % stride)) / nx - 1,
        (2 * Math.floor(n / stride)) / ny - 1,
        edge,
        drop,
      );
      return offset;
    });
    ring.forEach((a, i) => {
      const j = (i + 1) % ring.length;
      faces.push(last[i], a, ring[j], last[i], ring[j], last[j]);
    });
    last = ring;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  geometry.translate(
    key.x + key.w / 2 - w / 2,
    h / 2 - key.y - key.h / 2,
    46.4,
  );
  return geometry;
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
  const exposed: T.Vector3[] = [];

  for (const key of layout(index)) {
    const id = design.points[key.code];
    if (id !== -1) pieces.push(sculpt(key, index, id, w, h));
    else
      exposed.push(
        new T.Vector3(key.x + key.w / 2 - w / 2, h / 2 - key.y - key.h / 2, 0),
      );
  }
  // Keep even a fully stripped plate to four instanced switch draw calls.
  if (exposed.length) {
    function switches(
      width: number,
      height: number,
      z: number,
      depth: number,
      color: string,
    ) {
      const instances = new T.InstancedMesh(
        new RoundedBoxGeometry(width, height, depth, 1, 2),
        new T.MeshStandardMaterial({ color, roughness: 0.6 }),
        exposed.length,
      );
      const placement = new T.Matrix4();
      exposed.forEach(({ x, y }, i) =>
        instances.setMatrixAt(i, placement.makeTranslation(x, y, z)),
      );
      group.add(instances);
    }
    switches(65, 65, 51, 10, "#a8acaa");
    switches(44, 44, 57, 4, "#444346");
    switches(12, 34, 65, 14, layers.switchColor);
    switches(34, 12, 65, 14, layers.switchColor);
  }
  const geometry = pieces.length ? mergeGeometries(pieces) : null;
  pieces.forEach((piece) => piece.dispose());
  if (geometry)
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
    const light = new T.DirectionalLight(0xfff8ee, 1.55);
    light.position.set(-2, 4, 6);
    scene.add(board, light, new T.HemisphereLight(0xffffff, 0xe9e6ee, 1.78));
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
          if (obj instanceof T.InstancedMesh) obj.dispose();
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
