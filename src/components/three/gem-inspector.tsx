"use client";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

export type Cut = "brilliant" | "step" | "cabochon";

function geometryFor(cut: Cut) {
  const pts =
    cut === "cabochon"
      ? Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * (Math.PI / 2); return new THREE.Vector2(Math.max(0.0001, Math.cos(a)), Math.sin(a) * 0.62 - 0.2); }).concat([new THREE.Vector2(0.0001, -0.2)]).reverse()
      : cut === "step"
        ? [new THREE.Vector2(0.0001, -0.8), new THREE.Vector2(0.6, -0.45), new THREE.Vector2(0.95, -0.12), new THREE.Vector2(1, 0), new THREE.Vector2(0.88, 0.16), new THREE.Vector2(0.72, 0.3), new THREE.Vector2(0.0001, 0.3)]
        : [new THREE.Vector2(0.0001, -1.05), new THREE.Vector2(0.5, -0.55), new THREE.Vector2(1, -0.02), new THREE.Vector2(1, 0.04), new THREE.Vector2(0.78, 0.26), new THREE.Vector2(0.56, 0.4), new THREE.Vector2(0.0001, 0.4)];
  const g = new THREE.LatheGeometry(pts, cut === "step" ? 4 : cut === "cabochon" ? 48 : 16);
  if (cut === "step") g.rotateY(Math.PI / 4);
  g.computeVertexNormals();
  return cut === "cabochon" ? g : g.toNonIndexed();
}

/** Interactive gem viewer: drag to rotate, scroll or pinch to zoom. Material IOR comes from the gem's typical refractive index (capped at three.js's 2.333 limit). */
export default function GemInspector({ colour, ior, cut = "brilliant", autoRotate = true, metal }: { colour: string; ior: number; cut?: Cut; autoRotate?: boolean; metal?: string }) {
  const geo = useMemo(() => geometryFor(cut), [cut]);
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.4, 4.6], fov: 35 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.3} />
      <spotLight position={[4, 6, 4]} angle={0.4} penumbra={1} intensity={60} color="#fff6e6" />
      <mesh geometry={geo} scale={1.25} rotation={[0.1, 0, 0]}>
        <meshPhysicalMaterial color={colour} transmission={cut === "cabochon" ? 0.55 : 1} thickness={1.3} roughness={cut === "cabochon" ? 0.12 : 0.02} ior={Math.min(ior, 2.333)} attenuationColor={colour} attenuationDistance={0.9} clearcoat={1} envMapIntensity={2.2} flatShading={cut !== "cabochon"} />
      </mesh>
      {metal && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.95, 0]}>
          <torusGeometry args={[1.05, 0.09, 24, 96]} />
          <meshStandardMaterial color={metal} metalness={1} roughness={0.22} />
        </mesh>
      )}
      <OrbitControls enablePan={false} minDistance={2.6} maxDistance={8} autoRotate={autoRotate} autoRotateSpeed={0.8} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 1.5, 1]} />
        <Lightformer form="rect" intensity={2} color="#f1eee7" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[5, -1, 0]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={2.5} color="#b4a48a" position={[0, 0, -6]} scale={4} />
      </Environment>
    </Canvas>
  );
}
