import { capShape } from "./keycaps";
import { Canvas, useThree } from "@react-three/fiber";
import { useMemo, useLayoutEffect } from "react";
import * as T from "three";
import { H, layout, type Design } from "./data";
import type { RenderProps } from "./stage";
function texture(source: HTMLCanvasElement) {
  const tex = new T.CanvasTexture(source);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
// One shared grid per cap. Per-instance rectangles select the atlas region.
function surfaces(index: number, design: Design) {
  const ls = layout(index);
  const geo = new T.InstancedBufferGeometry();
  const grid = new T.PlaneGeometry(1, 1, 20, 20);
  geo.setIndex(grid.index);
  geo.setAttribute("position", grid.attributes.position);
  geo.setAttribute("uv", grid.attributes.uv);
  const rects: number[] = [],
    heights: number[] = [];
  for (const k of ls) {
    const p = design.points[k.code];
    rects.push(k.x, H - k.y - k.h, k.w, k.h);
    heights.push(p === -1 ? 0 : capShape(index, k, p).depth);
  }
  geo.setAttribute(
    "rect",
    new T.InstancedBufferAttribute(new Float32Array(rects), 4),
  );
  geo.setAttribute(
    "heightKey",
    new T.InstancedBufferAttribute(new Float32Array(heights), 1),
  );
  geo.setAttribute(
    "travel",
    new T.InstancedBufferAttribute(new Float32Array(ls.length), 1).setUsage(
      T.DynamicDrawUsage,
    ),
  );
  geo.instanceCount = ls.length;
  return geo;
}
function Model({ index, design, layers, bus }: RenderProps) {
  const W = layers.base.width;
  const invalidate = useThree((s) => s.invalidate);
  const scene = useMemo(() => {
    const geometry = surfaces(index, design);
    const top = texture(layers.caps),
      base = texture(layers.base);
    const material = new T.ShaderMaterial({
      uniforms: { atlas: { value: top }, size: { value: new T.Vector2(W, H) } },
      vertexShader: `
 attribute vec4 rect; attribute float heightKey; attribute float travel;
 uniform vec2 size;
 varying vec2 sampleUV; varying float lighting;
 void main(){
 vec2 p=rect.xy+uv*rect.zw;
 sampleUV=p/size;
 vec2 edge=min(uv,1.-uv)*rect.zw;
 float bevel=smoothstep(0.,12.,min(edge.x,edge.y));
 float dome=max(0.,1.-length(uv-.5)*2.);
 float z=heightKey*bevel;
 lighting=1.-max(travel,0.)*.5+(.48-uv.x)*.04*dome;
 // Keep the lower edge anchored while the front face sinks into the case.
 p.y+=z*.08-uv.y*rect.w*.14*travel;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p-size*.5,z-20.*travel,1.);
 }`,
      fragmentShader: `
 varying vec2 sampleUV; varying float lighting;
 uniform sampler2D atlas;
 void main(){
 vec4 c=texture2D(atlas,sampleUV);
 if(c.a<.1)discard;
 gl_FragColor=vec4(c.rgb*lighting,c.a);
 #include <colorspace_fragment>
 }`,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    });
    return { geometry, material, base, top };
  }, [layers]);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    if (camera instanceof T.OrthographicCamera) {
      camera.zoom = size.width / W;
      camera.updateProjectionMatrix();
    }
    const attr = scene.geometry.getAttribute(
      "travel",
    ) as T.InstancedBufferAttribute;
    const list = layout(index);
    bus.render = () => {
      list.forEach((k, i) => attr.setX(i, bus.travel.get(k.code)?.v || 0));
      attr.needsUpdate = true;
      invalidate();
    };
    bus.render();
    return () => {
      bus.render = () => {};
    };
  }, [scene, size, camera]);
  useLayoutEffect(
    () => () => {
      scene.geometry.dispose();
      scene.material.dispose();
      scene.base.dispose();
      scene.top.dispose();
    },
    [scene],
  );
  return (
    <>
      <mesh position={[0, 0, -25]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={scene.base} transparent />
      </mesh>
      <mesh
        frustumCulled={false}
        geometry={scene.geometry}
        material={scene.material}
        renderOrder={1}
      />
    </>
  );
}
export default function Mesh(props: RenderProps) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 800], near: 1, far: 1600 }}
      gl={{ alpha: true, antialias: true }}
      dpr={[1, 1.75]}
      frameloop="demand"
    >
      <Model {...props} />
    </Canvas>
  );
}
