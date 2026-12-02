"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

const ALL_SOURCES = ["Trendyol", "Hepsiburada", "Amazon TR", "Akakçe", "MediaMarkt", "Vatan", "Yorumlar", "Soru-Cevap"];
const CORE = new THREE.Vector3(0, 0, 0);

/** Even spread of n points on a slightly flattened sphere (fibonacci lattice). */
function spread(n: number, r: number) {
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i + 0.6;
    pts.push(new THREE.Vector3(Math.cos(th) * rad * r, y * r * 0.62, Math.sin(th) * rad * r));
  }
  return pts;
}

function Core({ animate }: { animate: boolean }) {
  const gem = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!animate) return;
    if (gem.current) {
      gem.current.rotation.y += dt * 0.22;
      gem.current.rotation.x += dt * 0.06;
    }
    if (ring.current) ring.current.rotation.z += dt * 0.1;
  });
  return (
    <group>
      <mesh ref={gem}>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshPhysicalMaterial color="#d9b65e" emissive="#8a6e1e" emissiveIntensity={0.35} metalness={0.45} roughness={0.28} clearcoat={1} clearcoatRoughness={0.2} flatShading />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.22, 48, 48]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.16} roughness={0.1} metalness={0} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[1.55, 0.014, 8, 160]} />
        <meshStandardMaterial color="#1e3a8a" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh rotation={[Math.PI / 1.8, -0.5, 0]}>
        <torusGeometry args={[1.85, 0.008, 8, 160]} />
        <meshStandardMaterial color="#8a6e1e" metalness={0.6} roughness={0.3} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function Pulse({ from, offset, speed, animate }: { from: THREE.Vector3; offset: number; speed: number; animate: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = animate ? (clock.elapsedTime * speed + offset) % 1 : 0.55;
    // ease-out toward the core: signals slow down as they arrive
    const e = 1 - Math.pow(1 - t, 2);
    tmp.copy(from).lerp(CORE, e * 0.86);
    ref.current.position.copy(tmp);
    const s = 0.045 + 0.03 * Math.sin(t * Math.PI);
    ref.current.scale.setScalar(s / 0.06);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.06, 16, 16]} />
      <meshStandardMaterial color="#d4b567" emissive="#d4b567" emissiveIntensity={0.9} />
    </mesh>
  );
}

function Nodes({ count, animate, labelEls }: { count: number; animate: boolean; labelEls: MutableRefObject<(HTMLSpanElement | null)[]> }) {
  const labels = ALL_SOURCES.slice(0, count);
  const v = useMemo(() => new THREE.Vector3(), []);
  const points = useMemo(() => spread(labels.length, 2.5), [labels.length]);
  const group = useRef<THREE.Group>(null);
  useFrame(({ pointer, camera, size }, dt) => {
    if (!group.current) return;
    if (animate) {
      // gentle pointer parallax on top of the orbit auto-rotation
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, pointer.y * 0.18, 3, dt);
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, -pointer.x * 0.08, 3, dt);
    }
    group.current.updateMatrixWorld();
    // project node positions to screen and move the DOM labels (no extra React roots)
    points.forEach((p, i) => {
      const el = labelEls.current[i];
      if (!el) return;
      v.set(p.x, p.y + 0.34, p.z).applyMatrix4(group.current!.matrixWorld);
      const depth = v.distanceTo(camera.position);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = String(THREE.MathUtils.clamp(1.6 - (depth - 4.5) * 0.35, 0.35, 1));
      el.style.zIndex = String(Math.round(100 - depth * 10));
    });
  });
  return (
    <group ref={group}>
      <Core animate={animate} />
      {points.map((p, i) => (
        <group key={labels[i]}>
          <Line points={[p, CORE]} color={i % 2 ? "#8a6e1e" : "#1e3a8a"} lineWidth={1} transparent opacity={0.32} />
          <mesh position={p}>
            <sphereGeometry args={[0.13, 24, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.35} />
          </mesh>
          <mesh position={p}>
            <torusGeometry args={[0.19, 0.012, 8, 48]} />
            <meshStandardMaterial color="#d4b567" metalness={0.7} roughness={0.25} />
          </mesh>
          <Pulse from={p} offset={i / labels.length} speed={0.22 + (i % 3) * 0.04} animate={animate} />
          <Pulse from={p} offset={(i / labels.length + 0.5) % 1} speed={0.22 + (i % 3) * 0.04} animate={animate} />
        </group>
      ))}
    </group>
  );
}

export default function SignalScene({ compact = false, reduceMotion = false }: { compact?: boolean; reduceMotion?: boolean }) {
  const animate = !reduceMotion;
  const count = compact ? 4 : 8; // fewer, smaller labels on phones (no overlap)
  const labelEls = useRef<(HTMLSpanElement | null)[]>([]);
  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.7, 7.6], fov: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        frameloop={animate ? "always" : "demand"}
        style={{ background: "transparent", touchAction: "pan-y" }}
      >
        <ambientLight intensity={0.9} />
        <hemisphereLight args={["#fff8e7", "#c7d2fe", 0.6]} />
        <directionalLight position={[4, 6, 5]} intensity={1.8} color="#fff7e6" />
        <directionalLight position={[-5, -2, -4]} intensity={0.7} color="#c7d2fe" />
        <pointLight position={[0, 0, 0]} intensity={1.4} color="#d4b567" distance={4} />
        <Nodes count={count} animate={animate} labelEls={labelEls} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={animate}
          autoRotateSpeed={0.55}
          rotateSpeed={0.5}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={(2 * Math.PI) / 3}
        />
      </Canvas>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {ALL_SOURCES.slice(0, count).map((l, i) => (
          <span
            key={l}
            ref={(el) => {
              labelEls.current[i] = el;
            }}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-full border border-line bg-white/95 font-semibold text-navy shadow-sm will-change-transform ${compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"}`}
            style={{ transform: "translate(-200px,-200px)" }}
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
