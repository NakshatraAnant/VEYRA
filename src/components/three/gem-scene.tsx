"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

function brilliantGeometry(segments = 16) {
  const pts = [
    new THREE.Vector2(0.0001, -1.05),
    new THREE.Vector2(0.5, -0.55),
    new THREE.Vector2(1.0, -0.02),
    new THREE.Vector2(1.0, 0.04),
    new THREE.Vector2(0.78, 0.26),
    new THREE.Vector2(0.56, 0.4),
    new THREE.Vector2(0.0001, 0.4),
  ];
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function Gem({ color }: { color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => brilliantGeometry(16), []);
  const { pointer } = useThree();
  useFrame((state, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.18;
    const tx = 0.35 + pointer.y * 0.12, tz = pointer.x * 0.12;
    ref.current.rotation.x += (tx - ref.current.rotation.x) * 0.04;
    ref.current.rotation.z += (tz - ref.current.rotation.z) * 0.04;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.06;
  });
  return (
    <mesh ref={ref} geometry={geo} scale={1.55} rotation={[0.35, 0, 0]}>
      <meshPhysicalMaterial color={color} transmission={1} thickness={1.4} roughness={0.02} ior={1.6} attenuationColor={color} attenuationDistance={0.9} specularIntensity={1} clearcoat={1} clearcoatRoughness={0} envMapIntensity={2.4} flatShading />
    </mesh>
  );
}

function Halo() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * 0.05; });
  return (
    <mesh ref={ref} rotation={[Math.PI / 2.25, 0.2, 0]} position={[0, -0.05, -0.2]}>
      <torusGeometry args={[2.25, 0.012, 16, 200]} />
      <meshStandardMaterial color="#c9a96e" metalness={1} roughness={0.25} />
    </mesh>
  );
}

export default function GemScene({ color = "#1f8a5b", onReady }: { color?: string; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0.4, 6.2], fov: 35 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} onCreated={() => onReady?.()}>
        <ambientLight intensity={0.25} />
        <spotLight position={[4, 6, 4]} angle={0.4} penumbra={1} intensity={60} color="#fff4dc" />
        <pointLight position={[-4, -2, 2]} intensity={12} color="#c9a96e" />
        <Gem color={color} />
        <Halo />
        <Sparkles count={40} scale={[7, 4, 3]} size={2.2} speed={0.25} color="#e0c894" opacity={0.6} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 1.5, 1]} />
          <Lightformer form="rect" intensity={2} color="#ffe9c2" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
          <Lightformer form="rect" intensity={2.5} position={[5, -1, 0]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
          <Lightformer form="ring" intensity={3} color="#c9a96e" position={[0, 0, -6]} scale={4} />
        </Environment>
      </Canvas>
    </div>
  );
}
