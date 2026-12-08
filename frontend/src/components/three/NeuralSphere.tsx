"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";

const BASE_CAM_Z = 3.4;

function makeUniforms() {
  return {
    uPointer: { value: new THREE.Vector2() },
    uAspect: { value: 1 },
    uStrength: { value: 0 },
    uTint: { value: new THREE.Color(sceneState.tint) },
    uTintMix: { value: 0.18 },
    uOpacity: { value: 1 },
  };
}

interface Props {
  nodeCount: number;
  neighbours: number;
  animate: boolean;
}

const PALETTE = [new THREE.Color("#3b82f6"), new THREE.Color("#8b5cf6"), new THREE.Color("#22d3ee")];

function gradientColor(t: number, out: THREE.Color) {
  const x = Math.min(Math.max(t, 0), 1) * 2;
  const i = Math.min(Math.floor(x), 1);
  return out.copy(PALETTE[i]).lerp(PALETTE[i + 1], x - i);
}

/** Seeded PRNG so geometry is deterministic (no SSR/hydration drift). */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGraph(nodeCount: number, k: number) {
  const rand = mulberry32(42);
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nodeCount; i++) {
    const y = 1 - (i / (nodeCount - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const jitter = 1 + (rand() - 0.5) * 0.08;
    pts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(jitter));
  }

  // nearest-neighbour edges (deduplicated)
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const dists = pts
      .map((p, j) => ({ j, d: i === j ? Infinity : p.distanceToSquared(pts[i]) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, k);
    for (const { j } of dists) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  }

  const nodePos = new Float32Array(pts.length * 3);
  const nodeCol = new Float32Array(pts.length * 3);
  const nodeSize = new Float32Array(pts.length);
  const c = new THREE.Color();
  pts.forEach((p, i) => {
    p.toArray(nodePos, i * 3);
    gradientColor((p.y + 1) / 2, c).toArray(nodeCol, i * 3);
    nodeSize[i] = 0.6 + rand() * 1.1;
  });

  const linePos = new Float32Array(edges.length * 6);
  const lineCol = new Float32Array(edges.length * 6);
  const lineEnd = new Float32Array(edges.length * 2);
  const lineSeed = new Float32Array(edges.length * 2);
  edges.forEach(([a, b], e) => {
    pts[a].toArray(linePos, e * 6);
    pts[b].toArray(linePos, e * 6 + 3);
    gradientColor((pts[a].y + 1) / 2, c).toArray(lineCol, e * 6);
    gradientColor((pts[b].y + 1) / 2, c).toArray(lineCol, e * 6 + 3);
    lineEnd[e * 2] = 0;
    lineEnd[e * 2 + 1] = 1;
    // only ~35% of edges carry pulses; seed >1 means "never"
    const s = rand() < 0.35 ? rand() : 2;
    lineSeed[e * 2] = s;
    lineSeed[e * 2 + 1] = s;
  });

  return { nodePos, nodeCol, nodeSize, linePos, lineCol, lineEnd, lineSeed };
}

/**
 * Pointer influence, evaluated per vertex in screen space (so it keeps working while the
 * sphere is scaled / moved by scroll). Cheap: one extra matrix multiply per vertex.
 */
const INFLUENCE = /* glsl */ `
  uniform vec2 uPointer;
  uniform float uAspect;
  uniform float uStrength;
  float influence(vec3 p) {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 d = clip.xy / clip.w - uPointer;
    d.x *= uAspect;
    return smoothstep(0.5, 0.0, length(d)) * uStrength;
  }
`;

const NODE_VERT = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uTint;
  uniform float uTintMix;
  ${INFLUENCE}
  varying vec3 vColor;
  varying float vInf;
  void main() {
    vColor = mix(aColor, uTint, uTintMix);
    float breathe = 1.0 + 0.12 * sin(uTime * 1.4 + position.x * 5.0 + position.y * 3.0);
    vec3 p = position * breathe;
    vInf = influence(p);
    p *= 1.0 + vInf * 0.16;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * 9.0 * uPixelRatio * (1.0 + vInf * 0.8) * (3.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const NODE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vInf;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (0.6 + core + vInf * 0.9), (core * core + 0.15) * uOpacity);
  }
`;

const LINE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aEnd;
  attribute float aSeed;
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uTintMix;
  ${INFLUENCE}
  varying vec3 vColor;
  varying float vPulse;
  varying float vInf;
  void main() {
    vColor = mix(aColor, uTint, uTintMix);
    float p = fract(uTime * 0.35 + aSeed);
    float w = (aEnd - p) * 7.0;
    vPulse = aSeed > 1.5 ? 0.0 : exp(-w * w);
    vInf = influence(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1.0 + vInf * 0.16), 1.0);
  }
`;

const LINE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPulse;
  varying float vInf;
  void main() {
    gl_FragColor = vec4(vColor + vPulse * 1.2 + vInf * 0.5, (0.18 + vPulse * 0.8 + vInf * 0.35) * uOpacity);
  }
`;

export function NeuralSphere({ nodeCount, neighbours, animate }: Props) {
  const group = useRef<THREE.Group>(null);
  const nodeMat = useRef<THREE.ShaderMaterial>(null);
  const lineMat = useRef<THREE.ShaderMaterial>(null);

  const { nodes, lines } = useMemo(() => {
    const g = buildGraph(nodeCount, neighbours);
    const nodes = new THREE.BufferGeometry();
    nodes.setAttribute("position", new THREE.BufferAttribute(g.nodePos, 3));
    nodes.setAttribute("aColor", new THREE.BufferAttribute(g.nodeCol, 3));
    nodes.setAttribute("aSize", new THREE.BufferAttribute(g.nodeSize, 1));
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.BufferAttribute(g.linePos, 3));
    lines.setAttribute("aColor", new THREE.BufferAttribute(g.lineCol, 3));
    lines.setAttribute("aEnd", new THREE.BufferAttribute(g.lineEnd, 1));
    lines.setAttribute("aSeed", new THREE.BufferAttribute(g.lineSeed, 1));
    return { nodes, lines };
  }, [nodeCount, neighbours]);

  const core = useMemo(() => new THREE.IcosahedronGeometry(0.82, 2), []);

  useEffect(
    () => () => {
      nodes.dispose();
      lines.dispose();
      core.dispose();
    },
    [nodes, lines, core],
  );

  const nodeUniforms = useMemo(() => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 }, ...makeUniforms() }), []);
  const lineUniforms = useMemo(() => ({ uTime: { value: 0 }, ...makeUniforms() }), []);
  const tintTarget = useRef(new THREE.Color(sceneState.tint));
  const tintNow = useRef(new THREE.Color(sceneState.tint));
  const pointerNow = useRef(new THREE.Vector2());
  const strength = useRef(0);
  const camZ = useRef(BASE_CAM_Z);

  useFrame((state, delta) => {
    const t = animate ? state.clock.elapsedTime : 0;
    const nm = nodeMat.current;
    const lm = lineMat.current;
    const mats = [nm, lm];
    if (nm) {
      nm.uniforms.uTime.value = t;
      nm.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    }
    if (lm) lm.uniforms.uTime.value = t;

    // ---- scroll progress: 0 at top of the hero, 1 once the hero is gone ----
    const vh = window.innerHeight || 1;
    const raw = Math.min(Math.max(window.scrollY / (vh * 0.9), 0), 1);
    const s = raw * raw * (3 - 2 * raw); // smoothstep
    const narrow = state.size.width < 768;

    // Frame-rate independent easing. Reduced motion: snap, no easing.
    const k = animate ? 1 - Math.pow(0.001, delta) : 1;

    // camera distance
    camZ.current += (BASE_CAM_Z + s * 0.9 - camZ.current) * k;
    state.camera.position.z = camZ.current;
    const cam = state.camera as THREE.PerspectiveCamera;
    const viewH = 2 * camZ.current * Math.tan((cam.fov * Math.PI) / 360);
    const viewW = viewH * (state.size.width / state.size.height);

    const g = group.current;
    if (g) {
      const scale = 1 - s * (narrow ? 0.6 : 0.62);
      const tx = viewW * (narrow ? 0.3 : 0.34) * s;
      const ty = -viewH * (narrow ? 0.3 : 0.3) * s;
      g.scale.x += (scale - g.scale.x) * k;
      g.scale.setScalar(g.scale.x);
      g.position.x += (tx - g.position.x) * k;
      g.position.y += (ty - g.position.y) * k;

      if (animate) {
        // pointer-following rotation (smooth) + slow idle spin
        const targetY = state.pointer.x * 0.6 + t * 0.12;
        const targetX = -state.pointer.y * 0.4;
        g.rotation.y += (targetY - g.rotation.y) * k;
        g.rotation.x += (targetX - g.rotation.x) * k;
      }
    }

    // ---- pointer uniforms (screen space) ----
    const px = state.pointer.x;
    const py = state.pointer.y;
    const moved = animate && (px !== 0 || py !== 0);
    strength.current += ((moved ? 1 : 0) - strength.current) * k;
    pointerNow.current.x += (px - pointerNow.current.x) * Math.min(k * 1.5, 1);
    pointerNow.current.y += (py - pointerNow.current.y) * Math.min(k * 1.5, 1);

    // ---- section tint ----
    tintTarget.current.set(sceneState.tint);
    tintNow.current.lerp(tintTarget.current, animate ? Math.min(k * 0.6, 1) : 1);

    const opacity = 1 - s * 0.5;
    for (const m of mats) {
      if (!m) continue;
      m.uniforms.uPointer.value.copy(pointerNow.current);
      m.uniforms.uAspect.value = state.size.width / state.size.height;
      m.uniforms.uStrength.value = strength.current;
      m.uniforms.uTint.value.copy(tintNow.current);
      m.uniforms.uTintMix.value = 0.18 + 0.2 * s;
      m.uniforms.uOpacity.value = opacity;
    }
  });

  return (
    <group ref={group}>
      <points geometry={nodes}>
        <shaderMaterial
          ref={nodeMat}
          vertexShader={NODE_VERT}
          fragmentShader={NODE_FRAG}
          uniforms={nodeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <lineSegments geometry={lines}>
        <shaderMaterial
          ref={lineMat}
          vertexShader={LINE_VERT}
          fragmentShader={LINE_FRAG}
          uniforms={lineUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <mesh geometry={core}>
        <meshBasicMaterial color="#6d5df6" wireframe transparent opacity={0.06} />
      </mesh>
    </group>
  );
}
