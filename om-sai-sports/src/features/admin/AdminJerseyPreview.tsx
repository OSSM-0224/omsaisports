"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import TemplateJersey from "../../components/TemplateJersey";
import type { JerseyDesign } from "../../lib/designs";
import type { SpinState } from "../../lib/spin";

type Props = {
  imageUrl?: string;
  model?: "collar" | "round";
  collarColor?: string;
  sleeveColor?: string;
  title?: string;
};

function Loading() {
  return (
    <mesh>
      <sphereGeometry args={[0.18, 16, 16]} />
      <meshBasicMaterial color="#ff6a13" wireframe />
    </mesh>
  );
}

export default function AdminJerseyPreview({
  imageUrl,
  model = "collar",
  collarColor = "#ffffff",
  sleeveColor = "#ffffff",
  title = "Preview",
}: Props) {
  const spinRef = useRef<SpinState>({
    yaw: 0,
    pitch: 0,
    velocity: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
  });
  const introRef = useRef(1);

  const design: JerseyDesign = useMemo(
    () => ({
      id: "admin-preview",
      title: title || "Preview",
      category: "custom",
      thumb: imageUrl || "",
      image: imageUrl || undefined,
      accent: collarColor,
      collarColor,
      sleeveColor,
      model,
    }),
    [imageUrl, model, collarColor, sleeveColor, title],
  );

  if (!imageUrl) {
    return (
      <div className="admin-preview-empty">
        <p>Upload a design image to see the 3D preview here.</p>
      </div>
    );
  }

  return (
    <Canvas
      camera={{ position: [0, 0.1, 6.2], fov: 32 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} color="#fff6ee" />
      <directionalLight position={[-4, 2, -3]} intensity={0.7} color="#ffd7bf" />
      <Suspense fallback={<Loading />}>
        <Environment preset="studio" />
        <TemplateJersey
          design={design}
          start
          autoRotate
          spinRef={spinRef}
          introRef={introRef}
          reducedMotion={false}
          baseX={0}
          baseY={-0.2}
          onLoaded={() => {}}
        />
      </Suspense>
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI / 2.4} maxPolarAngle={Math.PI / 1.8} />
    </Canvas>
  );
}
