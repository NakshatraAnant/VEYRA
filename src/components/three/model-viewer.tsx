"use client";
import { Canvas } from "@react-three/fiber";
import { Bounds, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense } from "react";

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/** Product-specific GLB/glTF viewer (self-hosted files only; CSP blocks remote hosts). */
export default function ModelViewer({ url }: { url: string }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.6, 3], fov: 35 }}>
      <ambientLight intensity={0.4} />
      <Suspense fallback={null}><Bounds fit clip observe margin={1.2}><Model url={url} /></Bounds></Suspense>
      <OrbitControls enablePan={false} makeDefault />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 1.5, 1]} />
        <Lightformer form="rect" intensity={2} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
      </Environment>
    </Canvas>
  );
}
